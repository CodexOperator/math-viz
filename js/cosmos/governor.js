// js/cosmos/governor.js — the flash governor of "Inside the Map". Pure logic, no DOM, no GPU. Tested in Node.
//
// ====================================================================================================================
// SAFETY RULES of Vertigo mode. They are enforced here and in js/cosmos/scene.js, not left to taste.
//
//   1. No flashing. A "general flash" is a pair of opposing changes in relative luminance of 10% or more of full
//      scale, where the darker state is below 0.80 (WCAG 2.3.1, the Harding-style threshold). The standard allows up
//      to 3 a second over at most a quarter of the view. This code allows far less:
//        - in the trail buffer every pixel may brighten by at most 0.10 per 350 ms (the rise limit in the trail
//          shader of scene.js, with room left for the gain of the last pass), so no pixel can flash three times
//          in a second;
//        - the mean luminance of the whole frame may RISE by at most 0.10 per 350 ms (RISE_PER_S). A flash needs a
//          rise of 0.10, so the whole view cannot flash more than 2.86 times a second however the effects behave;
//        - every tile of an 8 x 6 grid is watched for flashes. When tiles covering GUARD_AREA of the view (half of
//          the quarter the rule allows) have flashed in the last second, or any one tile has flashed more than
//          MAX_FLASHES - 1 times, the governor clamps: effects are calmed and the picture is dimmed until swings
//          fall under the 10% step.
//   2. No saturated red flashing at all. The picture is drained of saturated red in the last shader (deRed), and the
//      governor watches for red tiles anyway: one red transition and it clamps to calm.
//   3. Luminance changes are eased over at least 350 ms (EASE_MS): the rise limit above, plus a fade of the same
//      length on entering and leaving the mode.
//   4. No fast full-field stripes or checkerboards: the effect limits (LIMITS, clampEffects) cap the fold count, the
//      spatial frequency and contrast of the colour field, and every rate of turning.
//   5. Global brightness is capped: the frame mean is held at or below MEAN_CAP, and no pixel leaves the shader
//      above PIXEL_CAP.
//
// The governor sees every frame BEFORE it is shown: the scene composes the frame into a small buffer with gain 1,
// reads it back, asks step() for the gain, and only then draws to the screen with that gain applied in linear
// light, where luminance scales exactly with the gain.
// ====================================================================================================================
//
//   relLum(r, g, b)                    relative luminance of an sRGB colour, channels 0..1
//   tilesFromRGBA(px, w, h, cols, rows) -> { lum: Float32Array, red: Uint8Array, mean }   from a readback
//   createGovernor(opts)               -> { step(tiles, dt, red?) -> { gain, calm, mean, shown, flashArea, maxFlashes, clamped }, reset(), state() }
//   countFlashes(series, dt)           an independent counter for a luminance series -> { flashes, worstPerSecond }
//   LIMITS, clampEffects(intensity)    the effect limits, and the effect settings for an intensity dial 0..1

export const FLASH_STEP = 0.10;        // a change this large (of full scale) is half of a flash
export const DARK_BELOW = 0.80;        // a change only counts when the darker state is below this
export const EASE_MS = 350;            // the shortest time a luminance change of FLASH_STEP may take
export const RISE_PER_S = FLASH_STEP / (EASE_MS / 1000);
export const MEAN_CAP = 0.30;          // the frame's mean relative luminance never goes above this
export const PIXEL_CAP = 0.85;         // no pixel channel leaves the last shader above this
export const WINDOW_S = 1;
export const MAX_FLASHES = 3;          // the standard's limit; the governor clamps at one fewer
export const MAX_AREA = 0.25;          // the standard's area limit
export const GUARD_AREA = 0.125;       // the governor clamps at half of it
export const RED_RATIO = 0.8;          // R / (R + G + B) at or above this is "saturated red"

const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const relLum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

// px: Uint8Array RGBA rows (any vertical order), w x h. Returns per-tile mean luminance and a red flag per tile.
export function tilesFromRGBA(px, w, h, cols = 8, rows = 6) {
  const lum = new Float32Array(cols * rows);
  const red = new Uint8Array(cols * rows);
  const cnt = new Uint32Array(cols * rows);
  const rs = new Float32Array(cols * rows);
  const ss = new Float32Array(cols * rows);
  let total = 0;
  for (let y = 0; y < h; y++) {
    const ty = Math.min(rows - 1, Math.floor((y * rows) / h));
    for (let x = 0; x < w; x++) {
      const tx = Math.min(cols - 1, Math.floor((x * cols) / w));
      const i = (y * w + x) * 4;
      const r = px[i] / 255;
      const g = px[i + 1] / 255;
      const b = px[i + 2] / 255;
      const L = relLum(r, g, b);
      const k = ty * cols + tx;
      lum[k] += L;
      rs[k] += r;
      ss[k] += r + g + b;
      cnt[k]++;
      total += L;
    }
  }
  for (let k = 0; k < lum.length; k++) {
    if (cnt[k]) lum[k] /= cnt[k];
    red[k] = ss[k] > 0.15 * cnt[k] && rs[k] / ss[k] >= RED_RATIO ? 1 : 0;
  }
  return { lum, red, mean: total / Math.max(1, w * h) };
}

// One zigzag detector: counts transitions (a move of FLASH_STEP or more against the last counted move).
function makeTrack() {
  return { ref: NaN, dir: 0, times: [] };
}
function feedTrack(tr, L, t) {
  if (Number.isNaN(tr.ref)) { tr.ref = L; return false; }
  const d = L - tr.ref;
  let hit = false;
  if (tr.dir >= 0 && d <= -FLASH_STEP && Math.min(L, tr.ref) < DARK_BELOW) { tr.dir = -1; tr.ref = L; tr.times.push(t); hit = true; }
  else if (tr.dir <= 0 && d >= FLASH_STEP && Math.min(L, tr.ref) < DARK_BELOW) { tr.dir = 1; tr.ref = L; tr.times.push(t); hit = true; }
  else if ((tr.dir > 0 && d > 0) || (tr.dir < 0 && d < 0)) tr.ref = L;              // keep following the same move to its extreme
  else if (tr.dir === 0 && Math.abs(d) < FLASH_STEP) { /* still waiting for a first move; keep the first value */ }
  while (tr.times.length && t - tr.times[0] > WINDOW_S) tr.times.shift();
  return hit;
}
// Flashes in the window: a flash is a pair of opposing transitions.
const flashesOf = (tr) => Math.floor(tr.times.length / 2);

export function createGovernor(opts = {}) {
  const n = opts.tiles || 48;
  const meanCap = opts.meanCap ?? MEAN_CAP;
  const risePerS = opts.risePerS ?? RISE_PER_S;
  let tracks; let would; let hi; let lo; let t; let shown; let gain; let calm; let clampUntil; let dim;
  function reset() {
    tracks = Array.from({ length: n }, makeTrack);     // the frame as shown
    would = Array.from({ length: n }, makeTrack);      // the frame as it would be shown with no dimming
    hi = new Float32Array(n);                          // each tile's recent highest and lowest undimmed value
    lo = new Float32Array(n).fill(1);
    t = 0;
    shown = NaN;       // the mean luminance of the last frame shown
    gain = 0;          // start dark and rise under the limit
    calm = 1;          // 1 = effects as the dial asks; towards 0 = calmed
    dim = 1;           // an extra dimming used only while clamped
    clampUntil = -1;
  }
  reset();

  // tiles: per-tile raw luminance (gain 1). red: optional per-tile red flags. dt in seconds.
  function step(tiles, dt, red) {
    dt = Math.min(0.1, Math.max(1 / 240, dt || 1 / 60));
    t += dt;
    let raw = 0;
    for (let i = 0; i < n; i++) raw += tiles[i] || 0;
    raw /= n;
    // 1. the cap, and the dimming of a clamp
    const cap = raw > 1e-6 ? Math.min(1, meanCap / raw) : 1;
    let g = cap * dim;
    // 2. the rise limit on what is shown
    const prev = Number.isNaN(shown) ? 0 : shown;
    const maxShown = prev + risePerS * dt;
    if (g * raw > maxShown) g = raw > 1e-6 ? maxShown / raw : g;
    // the gain itself also may not jump up: a dark frame followed by a bright one must not arrive at full gain
    g = Math.min(g, gain + (dt * 1000) / EASE_MS);
    gain = Math.max(0, Math.min(1, g));
    shown = gain * raw;
    // 3. watch every tile: as it will be shown, and as it would be shown undimmed (so a clamp holds while the cause lasts)
    let area = 0;
    let wouldArea = 0;
    let worst = 0;
    let redHit = false;
    let swing = 0;
    const und = cap;                                          // undimmed, and not slowed by the rise limit
    for (let i = 0; i < n; i++) {
      const hit = feedTrack(tracks[i], (tiles[i] || 0) * gain, t);
      const w = (tiles[i] || 0) * und;
      const hitW = feedTrack(would[i], w, t);
      hi[i] = Math.max(w, hi[i] - dt * 0.5);
      lo[i] = Math.min(w, lo[i] + dt * 0.5);
      const f = flashesOf(tracks[i]);
      const fw = flashesOf(would[i]);
      if (f >= 1) area++;
      if (fw >= 1) { wouldArea++; swing = Math.max(swing, hi[i] - lo[i]); }
      if (f > worst) worst = f;
      if (fw > worst) worst = fw;
      if ((hit || hitW) && red && red[i]) redHit = true;
    }
    area /= n;
    wouldArea /= n;
    const trouble = area >= GUARD_AREA || wouldArea >= GUARD_AREA || worst >= MAX_FLASHES - 1 || redHit;
    if (trouble) clampUntil = t + 2;                          // stay calm for two seconds after the last sign of trouble
    if (t < clampUntil) {
      calm = Math.max(0, calm - dt / 0.2);                    // effects wind down within 200 ms
      // dim until the largest swing left is well under one flash step; a fall in light is not eased, only a rise is
      const want = Math.max(0.05, Math.min(1, (0.6 * FLASH_STEP) / Math.max(swing, 1e-6)));
      dim = Math.min(dim, Math.max(want, dim - dt / 0.2));
    } else {
      calm = Math.min(1, calm + dt / 4);                      // and come back over four seconds
      dim = Math.min(1, dim + dt / 4);
    }
    return { gain, calm, mean: raw, shown, flashArea: Math.max(area, wouldArea), maxFlashes: worst, clamped: t < clampUntil };
  }
  return { step, reset, state: () => ({ t, gain, calm, dim, shown }) };
}

// An independent count, used by the tests and the browser check: flashes in a series of luminance samples.
export function countFlashes(series, dt) {
  const tr = makeTrack();
  let total = 0;
  let worst = 0;
  let maxStep = 0;
  for (let i = 0; i < series.length; i++) {
    if (i) maxStep = Math.max(maxStep, Math.abs(series[i] - series[i - 1]));
    if (feedTrack(tr, series[i], i * dt)) total++;
    worst = Math.max(worst, flashesOf(tr));
  }
  return { transitions: total, flashes: Math.floor(total / 2), worstPerSecond: worst, maxStep };
}

// ---------------------------------------------------------------------------------------------------------------------
// The effect limits. Every moving thing in Vertigo mode takes its amount from clampEffects(), and clampEffects()
// never returns a value outside LIMITS, whatever the dial or the caller says.
export const LIMITS = Object.freeze({
  folds: 8,              // most mirror sectors in the kaleidoscope (a sector is at least 45 degrees wide)
  foldTurnHz: 0.08,      // the fold pattern turns at most this many times a second
  rollHz: 0.06,          // the camera rolls at most this many times a second
  rollAmp: 0.6,          // radians
  fieldCycles: 2.5,      // the colour field has at most this many light-dark cycles across the view
  fieldContrast: 0.22,   // and at most this much contrast
  fieldDriftHz: 0.12,    // and drifts at most this fast (cycles a second at one point)
  breathHz: 0.35,        // the graph breathes at most this fast
  breathAmp: 0.3,        // and by at most this fraction of a body's size
  trailKeep: 0.965,      // most of a trail kept per 1/60 s (a longer trail is a slower change)
  trailKeepMin: 0.9,    // and the least: the picture always fades, never cuts
  warp: 0.02,            // the trail zooms by at most this fraction per frame
  fovSwing: 22,          // degrees the field of view may swing
  fovHz: 0.07,
  hueHz: 0.05,           // colour wheel turns a second
  speed: 1.6,            // octaves of zoom a second
});

const cl = (v, a, b) => Math.min(b, Math.max(a, v));

// intensity 0..1 ("less dizzying" to "more dizzying"), calm 0..1 from the governor. The low end is gentle.
export function clampEffects(intensity, calm = 1) {
  const k = cl(Number.isFinite(intensity) ? intensity : 0, 0, 1);
  const c = cl(Number.isFinite(calm) ? calm : 0, 0, 1);
  const a = k * c;                                   // motion amount
  return {
    folds: Math.round(cl(2 + 6 * k, 2, LIMITS.folds)),
    foldMix: cl(0.15 + 0.6 * k, 0, 0.75) * c,
    foldTurnHz: cl(0.01 + 0.07 * a, 0, LIMITS.foldTurnHz),
    rollHz: cl(0.012 + 0.048 * a, 0, LIMITS.rollHz),
    rollAmp: cl(0.05 + 0.55 * a, 0, LIMITS.rollAmp),
    fieldCycles: cl(1 + 1.5 * k, 0, LIMITS.fieldCycles),
    fieldContrast: cl(0.08 + 0.14 * k, 0, LIMITS.fieldContrast) * c,
    fieldDriftHz: cl(0.02 + 0.1 * a, 0, LIMITS.fieldDriftHz),
    breathHz: cl(0.1 + 0.25 * a, 0, LIMITS.breathHz),
    breathAmp: cl(0.06 + 0.24 * a, 0, LIMITS.breathAmp),
    trailKeep: cl(0.925 + 0.04 * k, LIMITS.trailKeepMin, LIMITS.trailKeep),
    warp: cl(0.002 + 0.018 * a, 0, LIMITS.warp),
    fovSwing: cl(3 + 19 * a, 0, LIMITS.fovSwing),
    fovHz: cl(0.02 + 0.05 * a, 0, LIMITS.fovHz),
    hueHz: cl(0.01 + 0.04 * a, 0, LIMITS.hueHz),
    speed: cl(0.12 + 1.2 * a, 0.05, LIMITS.speed),
  };
}
