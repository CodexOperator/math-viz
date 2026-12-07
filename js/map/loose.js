// js/map/loose.js — soft bodies in the plane of the map: the solver behind Loose and behind the float of the other
// circles round an expanded one. Pure maths, no DOM.
//
// A field is a set of circles in map units inside a convex boundary (the part of the map the frame shows). They never
// start anywhere new: every body begins exactly where it is drawn. Two uses:
//   loose   no body has a place to go to. They repel each other and the boundary like charges (softly, over a short
//           range) and touch softly, so they burst apart from the packing, jiggle for about half a second and come to
//           rest spread evenly over the whole boundary, like released balls of wool.
//   float   every body has a target place and size (the expanded bubble in the middle, the ones related to it round
//           its rim, the rest further out). A spring takes it there; soft contact keeps them from passing through each
//           other; sizes ease to their targets.
// The same start always gives the same rest: there is no Math.random here.
//
//   createField({ bodies, planes, unit, px, area, charge })
//       bodies: [{ x, y, r, tx?, ty?, tr?, kh?, fixed?, box?: { hw, hh, rr, thw, thh, trr } }]
//               fixed: an obstacle that never moves. box: this body is a rounded box (the expanded bubble), easing
//               from its circle to half-width thw, half-height thh, corner radius trr. At most one box.
//       planes: [{ nx, ny, c }] the boundary as half-planes nx*x + ny*y >= c (inward unit normals)
//       unit:   a typical radius, in map units (caps and gaps are measured in it)
//       px:     one screen pixel in map units (rest is judged in pixels per second)
//       area:   the area of the boundary (for the range of the charge); charge: true for loose
//     -> F with F.x, F.y, F.r (where and how big each body is now), F.bx (the box: { i, hw, hh, rr } or null),
//        F.awake, F.maxStep (the furthest any body moved in the last step), F.steps, F.time
//   step(F) · advance(F, ms) -> awake · settle(F, max) -> steps      one fixed step of H seconds; as many steps as
//       `ms` of real time holds (at most 50 ms worth), the same motion at any frame rate; run to rest at once
//   pin(F, i, x, y) / unpin(F)   body i is held by a finger: it goes there (no faster than the cap) and shoves the rest
//   wake(F)                      something changed: move again
//   worstOverlap(F)              the deepest overlap of two bodies, as a fraction of the smaller radius (<= 0: none)
//   spread(F)                    { gap, cover }: the mean distance from a moving body's rim to its nearest neighbour's
//                                rim, in units; the share of the boundary that lies within one range of some body
//   outside(F)                   how far the worst moving body pokes out of the boundary, in units (<= 0: all inside)
//   backFactor(t)                how much of its displacement a body still has t seconds after being sent home:
//                                1 at first, easing to 0 (a critically damped spring: it never swings past)
//
// Every step moves a body by at most CAP units, so nothing ever jumps. When every body is slower than SLEEP pixels a
// second for CALM steps in a row the field stops and costs nothing until something wakes it. Pairs are found with a
// spatial hash, so a step costs about n, not n squared.
export const LOOSE = {
  H: 1 / 240,        // seconds per step
  GAP: 0.1,          // bodies rest this many units apart at least
  KC: 2200,          // contact spring (1/s^2)
  KQ: 230,           // charge: acceleration per range at zero gap (1/s^2)
  KH: 150,           // spring to a target place
  KW: 1400,          // wall spring
  DAMP: 9.5,         // velocity decay (1/s): light enough for a short jiggle
  DAMP_T: 15,        // the same for bodies that have places to go to: they arrive, with one soft overshoot
  THICK: 7,          // how fast the damping grows after the first 0.6 s (1/s)
  CAP: 0.25,         // the most a body moves in one step, in units ...
  CAPPX: 3.5,        // ... and in screen pixels (whichever is less)
  SLEEP: 10,         // pixels per second
  CALM: 40,          // steps
  GROW: 9,           // how briskly a size eases to its target (1/s)
  MAXT: 2.4,         // seconds: a field that is still creeping by then is stopped where it is
  BACK: 11,          // how briskly a body goes home (1/s)
  RANGE: 1.25,       // the reach of the charge, in mean spacings
};

export const backFactor = (t) => { const w = LOOSE.BACK * Math.max(0, t); return w > 9 ? 0 : (1 + w) * Math.exp(-w); };

export function createField({ bodies, planes = [], unit = 1, px = 1, area = 0, charge = false }) {
  const n = bodies.length;
  const A = () => new Float64Array(n);
  const F = { n, planes, unit, px, charge: !!charge, x: A(), y: A(), r: A(), vx: A(), vy: A(), ax: A(), ay: A(), tx: A(), ty: A(), tr: A(), kh: A(), has: new Uint8Array(n), fixed: new Uint8Array(n),
    bx: null, range: 0, awake: n > 0, calm: 0, acc: 0, pinI: -1, pinX: 0, pinY: 0, maxStep: 0, steps: 0, time: 0,
    cx: new Int32Array(n), cy: new Int32Array(n), next: new Int32Array(n), head: null, mask: 0 };
  let size = 16;
  while (size < 2 * n) size *= 2;
  F.head = new Int32Array(size);
  F.mask = size - 1;
  let disc = 0;
  let moving = 0;
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    F.x[i] = b.x; F.y[i] = b.y; F.r[i] = b.r;
    F.tr[i] = b.tr == null ? b.r : b.tr;
    F.fixed[i] = b.fixed ? 1 : 0;
    if (b.tx != null) { F.has[i] = 1; F.tx[i] = b.tx; F.ty[i] = b.ty; F.kh[i] = b.kh == null ? 1 : b.kh; }
    if (b.box && !F.bx) F.bx = { i, hw: b.box.hw, hh: b.box.hh, rr: b.box.rr, thw: b.box.thw, thh: b.box.thh, trr: b.box.trr };
    if (!b.fixed) { disc += Math.PI * b.r * b.r; moving++; }
  }
  // The charge reaches a little past the spacing the bodies would have if they shared the free room evenly.
  if (F.charge && moving) F.range = LOOSE.RANGE * Math.sqrt(Math.max(area - disc, 0.12 * area, unit * unit) / moving);
  return F;
}

export function wake(F) { if (F.n) { F.awake = true; F.calm = 0; F.time = 0; } }
export function pin(F, i, x, y) { F.pinI = i; F.pinX = x; F.pinY = y; wake(F); }
export function unpin(F) { F.pinI = -1; wake(F); }

// The signed distance from a point to the rounded box, and the direction away from it.
function boxDist(B, cx, cy, px, py, out) {
  const dx = px - cx; const dy = py - cy;
  const qx = Math.abs(dx) - (B.hw - B.rr); const qy = Math.abs(dy) - (B.hh - B.rr);
  const sx = dx < 0 ? -1 : 1; const sy = dy < 0 ? -1 : 1;
  if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1e-12; out.d = l - B.rr; out.nx = (sx * qx) / l; out.ny = (sy * qy) / l; }
  else if (qx > qy) { out.d = qx - B.rr; out.nx = sx; out.ny = 0; }
  else { out.d = qy - B.rr; out.nx = 0; out.ny = sy; }
  return out;
}
const tmp = { d: 0, nx: 0, ny: 0 };

function pairs(F, reach, each) {
  const { n, x, y, r, cx, cy, next, head, mask } = F;
  const skip = F.bx ? F.bx.i : -1;
  let big = 0;
  for (let i = 0; i < n; i++) if (i !== skip && r[i] > big) big = r[i];
  const cell = Math.max(1e-9, 2 * big + reach);
  head.fill(-1);
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    cx[i] = Math.floor(x[i] / cell); cy[i] = Math.floor(y[i] / cell);
    const k = (Math.imul(cx[i], 73856093) ^ Math.imul(cy[i], 19349663)) & mask;
    next[i] = head[k]; head[k] = i;
  }
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const qx = cx[i] + dx; const qy = cy[i] + dy;
      const k = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663)) & mask;
      for (let j = head[k]; j >= 0; j = next[j]) {
        if (j <= i || cx[j] !== qx || cy[j] !== qy) continue;      // each pair once; another cell may share the slot
        const ex = x[j] - x[i]; const ey = y[j] - y[i];
        const d = Math.sqrt(ex * ex + ey * ey);
        const gap = d - r[i] - r[j];
        if (gap < reach) each(i, j, ex, ey, d, gap);
      }
    }
  }
}

export function step(F) {
  const { n, x, y, r, vx, vy, ax, ay, fixed } = F;
  const h = LOOSE.H;
  const u = F.unit;
  const cap = Math.min(LOOSE.CAP * u, LOOSE.CAPPX * F.px);
  const rest = LOOSE.GAP * u;
  const R = F.range;
  F.steps++;
  F.time += h;
  // Sizes ease to their targets.
  const g = 1 - Math.exp(-LOOSE.GROW * h);
  let growing = false;
  const skip = F.bx ? F.bx.i : -1;
  for (let i = 0; i < n; i++) { const d = i === skip ? 0 : F.tr[i] - r[i]; if (d !== 0) { if (Math.abs(d) < 1e-3 * u) r[i] = F.tr[i]; else { r[i] += d * g; growing = true; } } }
  const B = F.bx;
  if (B) {
    for (const [k, t] of [['hw', 'thw'], ['hh', 'thh'], ['rr', 'trr']]) { const d = B[t] - B[k]; if (d !== 0) { if (Math.abs(d) < 1e-3 * u) B[k] = B[t]; else { B[k] += d * g; growing = true; } } }
    r[B.i] = Math.max(B.hw, B.hh);
  }
  for (let i = 0; i < n; i++) {
    ax[i] = 0; ay[i] = 0;
    if (fixed[i]) continue;
    if (F.has[i]) { const k = LOOSE.KH * F.kh[i]; ax[i] = k * (F.tx[i] - x[i]); ay[i] = k * (F.ty[i] - y[i]); }
    if (B && i === B.i) continue;
    for (const p of F.planes) {
      const gap = p.nx * x[i] + p.ny * y[i] - p.c - r[i];
      let f = 0;
      if (gap < 0) f = -LOOSE.KW * gap;
      if (R > 0 && gap < R / 2) { const s = 1 - Math.max(gap, 0) / (R / 2); f += LOOSE.KQ * R * s * s; }
      if (f) { ax[i] += f * p.nx; ay[i] += f * p.ny; }
    }
    if (B) {
      const o = boxDist(B, x[B.i], y[B.i], x[i], y[i], tmp);
      const over = r[i] + rest - o.d;
      if (over > 0) { const f = LOOSE.KC * over; ax[i] += f * o.nx; ay[i] += f * o.ny; }
    }
  }
  pairs(F, Math.max(rest, R), (i, j, ex, ey, d, gap) => {
    if (d < 1e-12) { const a = 2.399963229728653 * (i + 1); ex = Math.cos(a); ey = Math.sin(a); d = 1; }      // dead centre: a fixed direction
    let f = 0;
    if (gap < rest) f = LOOSE.KC * (rest - gap);
    if (R > 0 && gap < R) { const s = 1 - Math.max(gap, 0) / R; f += LOOSE.KQ * R * s * s; }
    f /= d;
    ax[i] -= f * ex; ay[i] -= f * ey;
    ax[j] += f * ex; ay[j] += f * ey;
  });
  // Lively at first; then the damping thickens, so the slow shuffling at the end dies down instead of dragging on.
  const keep = Math.exp(-(F.charge ? LOOSE.DAMP : LOOSE.DAMP_T) * (1 + LOOSE.THICK * Math.max(0, F.time - 0.6)) * h);
  let far = 0;
  let fast = 0;
  for (let i = 0; i < n; i++) {
    if (fixed[i]) continue;
    let sx; let sy;
    if (i === F.pinI) {
      // Held: it goes to the finger, no faster than the cap, and nothing pushes it.
      sx = F.pinX - x[i]; sy = F.pinY - y[i];
      vx[i] = vy[i] = 0;
      const s = Math.hypot(sx, sy);
      if (s > cap) { sx *= cap / s; sy *= cap / s; }
    } else {
      vx[i] = (vx[i] + ax[i] * h) * keep; vy[i] = (vy[i] + ay[i] * h) * keep;
      sx = vx[i] * h; sy = vy[i] * h;
      const s = Math.hypot(sx, sy);
      if (s > cap) { const f = cap / s; sx *= f; sy *= f; vx[i] *= f; vy[i] *= f; }
    }
    x[i] += sx; y[i] += sy;
    const s = Math.hypot(sx, sy);
    if (s > far) far = s;
    if (i !== F.pinI && s > fast) fast = s;
  }
  F.maxStep = far;
  const slow = (F.charge ? 1 : 2.4) * LOOSE.SLEEP * F.px * h;
  if (F.time >= LOOSE.MAXT && F.pinI < 0) { stop(F); return; }
  if (!growing && fast < slow && far < Math.max(slow, 1e-9)) { if (++F.calm >= LOOSE.CALM) stop(F); } else F.calm = 0;
}

function stop(F) {
  for (let i = 0; i < F.n; i++) { F.vx[i] = F.vy[i] = 0; F.r[i] = F.tr[i]; }
  if (F.bx) { F.bx.hw = F.bx.thw; F.bx.hh = F.bx.thh; F.bx.rr = F.bx.trr; F.r[F.bx.i] = Math.max(F.bx.hw, F.bx.hh); }
  F.awake = false; F.acc = 0;
}

export function advance(F, ms) {
  if (!F.awake) return false;
  // At most five steps a frame: when frames are slow the motion slows down with them instead of piling work on.
  F.acc = Math.min(F.acc + Math.min(50, Math.max(0, ms)) / 1000, LOOSE.H * 5.5);
  while (F.acc >= LOOSE.H && F.awake) { step(F); F.acc -= LOOSE.H; }
  return F.awake;
}

export function settle(F, max = 6000) {
  let k = 0;
  while (F.awake && k < max) { step(F); k++; }
  if (F.awake) stop(F);
  return k;
}

export function worstOverlap(F) {
  let worst = -Infinity;
  const B = F.bx;
  for (let i = 0; i < F.n; i++) {
    if (B && i === B.i) continue;
    if (B) { const o = boxDist(B, F.x[B.i], F.y[B.i], F.x[i], F.y[i], tmp); worst = Math.max(worst, (F.r[i] - o.d) / F.r[i]); }
    for (let j = i + 1; j < F.n; j++) {
      if ((B && j === B.i) || (F.fixed[i] && F.fixed[j])) continue;
      const d = Math.hypot(F.x[i] - F.x[j], F.y[i] - F.y[j]);
      worst = Math.max(worst, (F.r[i] + F.r[j] - d) / Math.min(F.r[i], F.r[j]));
    }
  }
  return worst;
}

export function outside(F) {
  let worst = -Infinity;
  for (let i = 0; i < F.n; i++) { if (F.fixed[i]) continue; for (const p of F.planes) worst = Math.max(worst, -(p.nx * F.x[i] + p.ny * F.y[i] - p.c - F.r[i])); }
  return worst / F.unit;
}

export function spread(F, grid = 24) {
  let sum = 0; let m = 0;
  for (let i = 0; i < F.n; i++) {
    if (F.fixed[i]) continue;
    let best = Infinity;
    for (let j = 0; j < F.n; j++) if (j !== i) best = Math.min(best, Math.hypot(F.x[i] - F.x[j], F.y[i] - F.y[j]) - F.r[i] - F.r[j]);
    if (best < Infinity) { sum += best; m++; }
  }
  // Coverage: sample the box round the bodies and the boundary; a sample inside the boundary counts as covered when
  // some body's rim is within one spacing of it.
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (let i = 0; i < F.n; i++) { x0 = Math.min(x0, F.x[i] - F.r[i]); x1 = Math.max(x1, F.x[i] + F.r[i]); y0 = Math.min(y0, F.y[i] - F.r[i]); y1 = Math.max(y1, F.y[i] + F.r[i]); }
  const pad = Math.max(x1 - x0, y1 - y0);
  x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
  let disc = 0; let moving = 0;
  for (let i = 0; i < F.n; i++) if (!F.fixed[i]) { disc += Math.PI * F.r[i] * F.r[i]; moving++; }
  let inside = 0; let covered = 0; let cellArea = 0;
  const pts = [];
  for (let a = 0; a < grid * 4; a++) for (let b = 0; b < grid * 4; b++) {
    const px = x0 + ((a + 0.5) / (grid * 4)) * (x1 - x0); const py = y0 + ((b + 0.5) / (grid * 4)) * (y1 - y0);
    let ok = F.planes.length > 0;
    for (const p of F.planes) if (p.nx * px + p.ny * py < p.c) { ok = false; break; }
    if (ok) pts.push(px, py);
  }
  cellArea = ((x1 - x0) * (y1 - y0)) / (grid * grid * 16);
  inside = pts.length / 2;
  const reach = 0.6 * Math.sqrt(Math.max(inside * cellArea - disc, 0) / Math.max(1, moving));
  for (let k = 0; k < pts.length; k += 2) {
    for (let i = 0; i < F.n; i++) if (Math.hypot(pts[k] - F.x[i], pts[k + 1] - F.y[i]) - F.r[i] <= reach) { covered++; break; }
  }
  return { gap: m ? sum / m / F.unit : 0, cover: inside ? covered / inside : 0 };
}

// ---- Loose: a hive. No solver: every circle has a loose place a little way from its packed one, worked out from its
// own numbers, so the same map always loosens the same way and nothing ever travels far.
//   HIVE                          the numbers: how far each depth spreads, how much a circle shrinks, the timing
//   breath(T, on, base)           the state of the whole map T seconds after Loose was pressed (on) or released:
//       -> { L, J, busy }         L: how loose, 0 (packed) to 1; J: how strong the jiggle still is; busy: still moving.
//                                 base is L at the moment of the press. L starts at base exactly: no first-frame jump.
//   hive(depth, hz, L, J, T, overlap, out)   one circle: hz = three steady numbers in [0, 1) of its own.
//       -> out { s, q, jx, jy }   its distance from the middle of its group is multiplied by s, its radius by q, and it
//                                 sits (jx, jy) of its packed radius off that place. At rest (L = 1, J = 0) two
//                                 neighbours of a packing whose circles overlap by `overlap` never touch: each stays
//                                 within its share of the gap the spread and its own shrinking open up.
export const HIVE = {
  SPREAD: [0, 0.03, 0.05, 0.05, 0.04],      // by depth: how much further from the middle of its group
  SHRINK: 0.05, VARY: 0.05,                 // every circle is this much smaller, and up to this much more (its own)
  SHARE: 0.85,                              // how much of its gap a circle may wander into
  RISE: 7,                                  // how briskly the breath comes (1/s)
  JIG: 0.45, FADE: 3.2, HZ: 2.2, HZ_VARY: 1.6,      // the jiggle: its strength, its decay (1/s), its pitch
  TIME: 1.7,                                // seconds until the hive sleeps
};

export function breath(T, on, base = 0) {
  if (on) {
    if (T >= HIVE.TIME) return { L: 1, J: 0, busy: false };
    const w = HIVE.RISE * T;
    return { L: base + (1 - base) * (1 - (1 + w) * Math.exp(-w)), J: HIVE.JIG * (1 - base) * Math.exp(-HIVE.FADE * T), busy: true };
  }
  const L = base * backFactor(T);
  return { L, J: 0, busy: L > 0 };
}

export function hive(depth, hz, L, J, T, overlap = 0.06, out = {}) {
  const sp = HIVE.SPREAD[Math.min(depth, HIVE.SPREAD.length - 1)];
  const shrink = HIVE.SHRINK + HIVE.VARY * hz[0];
  const room = Math.max(0, (1 - overlap) * (1 + sp) - (1 - shrink)) * HIVE.SHARE;
  let a = L;
  let turn = 2 * Math.PI * hz[1];
  if (J > 0) { const ph = 2 * Math.PI * (HIVE.HZ + HIVE.HZ_VARY * hz[2]) * T; a += J * Math.sin(ph); turn += 1.6 * J * Math.sin(ph * 0.83); }
  out.s = 1 + sp * L;
  out.q = 1 - shrink * a;
  out.jx = room * L * Math.cos(turn);
  out.jy = room * L * Math.sin(turn);
  return out;
}
