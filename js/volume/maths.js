// js/volume/maths.js: the pure maths of "Two Planes, One Volume".
//
// No DOM and no three.js: the file imports in Node, and tools/check-volume.mjs checks it against known values.
//
// The picture: the z-plane lies at height 0 and the w-plane at height 1, both drawn to the same scale. The ray of a
// point z is the straight segment from (z, 0) to (f(z), 1). A path on the z-plane sweeps a ruled surface (the "ray
// curtain") whose top edge is the image path.
//
//   VFUNCS, vfuncById(id), customFunc(src)   the functions the view offers, each with its values (all of them, for a
//                                            multi-valued map), its window, its seam and its poles
//   samplePath(kind, p, R, n)                a path on the z-plane as one polyline with pen-up flags
//   imageOf(fn, path, R)                     the image path of every value, with the breaks where the map jumps
//   isJump(f, z0, z1)                        does f jump (or blow up) between two nearby points?
//   rayPoint(z, w, s)                        the point of the ray at clock s
//   winding(w, brk)                          how many times a closed image path goes around 0
//   stretchAt / fastestOf                    how fast the image moves
//   findSeams(f, R, n)                       the cuts and poles of an unknown function, found numerically
//   parseToken(token)                        '#volume-<fnId>[-<input>][~<formula>]' deep links
//   sampleRegion / regionOutline             a whole region as input: a patch of the plane, a disk, an annulus
//   derivAt / sliceDeriv / frameAt           f'(z), and the spin and stretch of the in-between slice (1 - t) z + t f(z)
//   classifySingularity / singularPoints     pole (with its order), essential singularity or branch point
//   findCritical(f, R)                       the points where f' = 0
//   encodeFormula / decodeFormula            a typed formula in the alphabet a route may use

import { exp, log, sqrt, sin, inv, mul, add, sub, div, Arg } from '../core/complex.js';
import { compile, toTex } from '../core/parse.js';
import { fnById } from '../data/functions.js';

const PI = Math.PI;
const TAU = 2 * PI;
const T = String.raw;

export const BIG = 1e6;                       // a value beyond this is "off every map"
export const finiteC = (w) => !!w && Number.isFinite(w.re) && Number.isFinite(w.im) && Math.abs(w.re) < BIG && Math.abs(w.im) < BIG;
const isNumC = (w) => !!w && Number.isFinite(w.re) && Number.isFinite(w.im);   // a number at all, however big
const C = (re, im = 0) => ({ re, im });
const NANC = Object.freeze({ re: NaN, im: NaN });
const dist = (a, b) => Math.hypot(a.re - b.re, a.im - b.im);
const mid = (a, b) => ({ re: (a.re + b.re) / 2, im: (a.im + b.im) / 2 });
const safe = (f) => (z) => { try { const w = f(z); return w && typeof w === 'object' ? w : NANC; } catch { return NANC; } };

// ---------------------------------------------------------------- the functions
//
// values(z) -> every value the view draws, the principal one first. R is the half-width of the window on BOTH planes
// (same scale, so an upright ray is a fixed point). seam: { from, angle } is a cut on the z-plane, a ray from `from` in
// direction `angle`. poles: points with no image. bands: horizontal lines v = const drawn on the w-plane (the edges of
// the strip that Log fills). path: the path the function opens with. grid: the half-width of the grid that flies (small
// enough for most of its image to land inside the window).

const mk = (o) => Object.freeze({ poles: [], seam: null, bands: [], names: ['f(z)'], grid: 1.5, ...o });

export const VFUNCS = Object.freeze([
  mk({ id: 'sq', grid: 1, label: 'z²', tex: 'z^2', R: 2, values: (z) => [mul(z, z)], probe: C(0.6, 0.8), path: { kind: 'circle', p: 1.2 } }),
  mk({ id: 'cube', grid: 1, label: 'z³', tex: 'z^3', R: 2, values: (z) => [mul(z, mul(z, z))], probe: C(0.9, 0.5), path: { kind: 'circle', p: 1.1 } }),
  mk({ id: 'recip', grid: 2, label: '1/z', tex: T`\dfrac{1}{z}`, R: 2, values: (z) => [inv(z)], poles: [C(0, 0)], probe: C(0.5, 0.5), path: { kind: 'vline', p: 1 } }),
  mk({ id: 'exp', grid: 1.2, label: 'e^z', tex: 'e^{z}', R: 3.5, values: (z) => [exp(z)], probe: C(0.5, 1), path: { kind: 'vline', p: 0.5 } }),
  mk({ id: 'log', grid: 3, label: 'Log z', tex: T`\operatorname{Log} z`, R: 3.5, values: (z) => [log(z)], seam: { from: C(0, 0), angle: PI }, poles: [C(0, 0)],
    bands: [PI, -PI], probe: C(-1, 1), path: { kind: 'circle', p: 1.5 } }),
  mk({ id: 'sqrt', grid: 2, label: '√z', tex: T`\sqrt{z}`, R: 2, values: (z) => { const s = sqrt(z); return [s, C(-s.re, -s.im)]; },
    names: ['√z', '−√z'], seam: { from: C(0, 0), angle: PI }, probe: C(-1, 1), path: { kind: 'circle', p: 1.5 } }),
  mk({ id: 'sin', grid: 1.5, label: 'sin z', tex: T`\sin z`, R: 3.5, values: (z) => [sin(z)], probe: C(1, 1), path: { kind: 'hline', p: 1 } }),
  mk({ id: 'mobius', grid: 2, label: '(z − 1)/(z + 1)', tex: T`\dfrac{z-1}{z+1}`, R: 3, values: (z) => [div(sub(z, C(1)), add(z, C(1)))], poles: [C(-1, 0)],
    probe: C(1, 1), path: { kind: 'vline', p: 0 } }),
  mk({ id: 'jouk', grid: 2, label: 'z + 1/z', tex: T`z + \dfrac{1}{z}`, R: 2.5, values: (z) => [add(z, inv(z))], poles: [C(0, 0)], probe: C(1, 1), path: { kind: 'circle', p: 1.3 } }),
]);

const BY_ID = new Map(VFUNCS.map((f) => [f.id, f]));
export const vfuncById = (id) => BY_ID.get(id) || null;

/** A typed expression as a function of the view: { ok, fn } or { ok: false, error }. Its seams are found numerically. */
export function customFunc(src, label) {
  const text = String(src == null ? '' : src).trim();
  if (!text) return { ok: false, error: 'Type a formula in z, for example z^2 + 1.' };
  let f;
  try { f = safe(compile(text).f); } catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
  let tex = text;
  try { tex = toTex(text); } catch { /* keep the typed text */ }
  let R = 2.5;
  // A window that holds most of what the function does to the square |x|, |y| <= 2: the median size of the image, rounded.
  const sizes = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    const w = f(C(-2 + 4 * (i + 0.5) / 12, -2 + 4 * (j + 0.5) / 12));
    if (finiteC(w)) sizes.push(Math.hypot(w.re, w.im));
  }
  if (sizes.length) {
    sizes.sort((a, b) => a - b);
    const m = sizes[Math.floor(sizes.length * 0.6)];
    R = Math.min(4, Math.max(2, Math.ceil(m * 2) / 2));
  }
  return { ok: true, fn: mk({ id: 'custom', label: label || text, tex, src: text, R, values: (z) => [f(z)], probe: C(0.6, 0.8), path: { kind: 'circle', p: 1.2 }, numericSeams: true }) };
}

// ---------------------------------------------------------------- paths on the z-plane

export const PATH_KINDS = Object.freeze(['circle', 'vline', 'hline', 'ray', 'spiral', 'square', 'grid']);

/** The slider of a path kind in a window of half-width R: { min, max, step, value, label, fmt }. */
export function pathParam(kind, R) {
  switch (kind) {
    case 'circle': return { min: 0.1, max: R, step: 0.05, value: 1, label: 'radius r' };
    case 'vline': return { min: -R, max: R, step: 0.05, value: 1, label: 'x = ' };
    case 'hline': return { min: -R, max: R, step: 0.05, value: 1, label: 'y = ' };
    case 'ray': return { min: -180, max: 180, step: 1, value: 45, label: 'angle θ', unit: '°' };
    case 'spiral': return { min: 1, max: 4, step: 0.25, value: 2, label: 'turns' };
    case 'square': return { min: 0.25, max: R, step: 0.05, value: 1, label: 'side' };
    case 'grid': return { min: 0.5, max: R, step: 0.05, value: Math.min(R, 2), label: 'half-width' };
    default: return null;
  }
}

/**
 * A path as ONE polyline: { z: [{re, im}], pen: Uint8Array, closed, kind }. pen[i] = 1 means the pen is up between
 * sample i and i + 1 (two separate curves, as between the lines of a grid). The samples are evenly spaced in the path's
 * own clock t, which is evenly spaced in arc length for every preset but the spiral. A closed path repeats its first
 * point at the end.
 */
export function samplePath(kind, p, R = 2, n = 240, c = null) {
  n = Math.max(8, Math.floor(n));
  const cx = c && Number.isFinite(c.re) ? c.re : 0, cy = c && Number.isFinite(c.im) ? c.im : 0;   // the centre of a circle
  const z = [];
  let closed = false;
  const pens = [];
  switch (kind) {
    case 'circle': {
      const r = Math.abs(+p) || 1;
      for (let k = 0; k <= n; k++) { const a = TAU * k / n; z.push(k === n ? C(cx + r, cy) : C(cx + r * Math.cos(a), cy + r * Math.sin(a))); }
      closed = true;
      break;
    }
    case 'vline': for (let k = 0; k <= n; k++) z.push(C(+p, -R + 2 * R * k / n)); break;
    case 'hline': for (let k = 0; k <= n; k++) z.push(C(-R + 2 * R * k / n, +p)); break;
    case 'ray': {
      const a = (+p) * PI / 180, c = Math.cos(a), s = Math.sin(a);
      // out to the edge of the square window, starting just off the origin (0 itself is a pole or a branch point for half the menu)
      const L = R / Math.max(Math.abs(c), Math.abs(s));
      for (let k = 0; k <= n; k++) { const r = L * (0.01 + 0.99 * k / n); z.push(C(r * c, r * s)); }
      break;
    }
    case 'spiral': {
      const turns = +p || 2;
      for (let k = 0; k <= n; k++) { const u = k / n, r = R * (0.08 + 0.82 * u), a = TAU * turns * u; z.push(C(r * Math.cos(a), r * Math.sin(a))); }
      break;
    }
    case 'square': {
      const s = Math.abs(+p) || 1;                          // corners 0, s, s + is, is: the unit square when s = 1
      const V = [C(0, 0), C(s, 0), C(s, s), C(0, s), C(0, 0)];
      const m = Math.max(2, Math.round(n / 4));
      for (let e = 0; e < 4; e++) for (let j = e === 0 ? 0 : 1; j <= m; j++) z.push(C(V[e].re + (V[e + 1].re - V[e].re) * j / m, V[e].im + (V[e + 1].im - V[e].im) * j / m));
      closed = true;
      break;
    }
    case 'grid': {
      const a = Math.abs(+p) || 1, lines = 9, m = Math.max(8, Math.round(n / 6));
      for (let dir = 0; dir < 2; dir++) for (let i = 0; i < lines; i++) {
        const c = -a + 2 * a * i / (lines - 1);
        for (let j = 0; j <= m; j++) { const u = -a + 2 * a * j / m; z.push(dir === 0 ? C(u, c) : C(c, u)); }
        pens.push(z.length - 1);
      }
      break;
    }
    default: return { z: [], pen: new Uint8Array(0), closed: false, kind };
  }
  const pen = new Uint8Array(z.length);
  for (const i of pens) if (i < z.length) pen[i] = 1;
  return { z, pen, closed, kind };
}

/** Several curves (each a list of {re, im}) as one path with the pen up between them. */
export function pathFromCurves(curves, kind = 'sketch') {
  const z = [], pens = [];
  for (const c of curves || []) {
    const pts = (c || []).filter((q) => q && Number.isFinite(q.re) && Number.isFinite(q.im));
    if (pts.length < 2) continue;
    for (const q of pts) z.push(C(q.re, q.im));
    pens.push(z.length - 1);
  }
  const pen = new Uint8Array(z.length);
  for (const i of pens) pen[i] = 1;
  return { z, pen, closed: false, kind };
}

/** n + 1 points evenly spaced in arc length along a polyline of {re, im}. Fewer than two distinct points: []. */
export function resampleArc(pts, n = 200) {
  const P = [];
  for (const q of pts || []) {
    if (!q || !Number.isFinite(q.re) || !Number.isFinite(q.im)) continue;
    if (P.length && dist(P[P.length - 1], q) < 1e-9) continue;
    P.push(C(q.re, q.im));
  }
  if (P.length < 2) return [];
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i]));
  const total = cum[cum.length - 1];
  const out = [];
  let j = 0;
  for (let k = 0; k <= n; k++) {
    const s = total * k / n;
    while (j + 2 < P.length && cum[j + 1] < s) j++;
    const seg = cum[j + 1] - cum[j];
    const u = seg > 0 ? (s - cum[j]) / seg : 0;
    out.push(C(P[j].re + (P[j + 1].re - P[j].re) * u, P[j].im + (P[j + 1].im - P[j].im) * u));
  }
  return out;
}

// ---------------------------------------------------------------- images and jumps

/**
 * Does f jump between z0 and z1 (a branch cut), or blow up (a pole)? -> false | 'cut' | 'pole'.
 * A continuous f brings the images together as the two points close in; a jump keeps them apart. So halve the segment
 * twelve times, always keeping the half whose ends are further apart: if the gap is still a good part of what it was,
 * the function jumps there. Small gaps are never tested (tol), so smooth paths cost nothing. onMap says which values
 * count as values: by default the ones a picture can show (finiteC), so a value off every map reads as a pole.
 */
export function isJump(f, z0, z1, tol = 0.2, onMap = finiteC) {
  let w0 = f(z0), w1 = f(z1);
  if (!onMap(w0) || !onMap(w1)) return 'pole';
  const d0 = dist(w0, w1);
  if (d0 <= tol) return false;
  let a = z0, b = z1, d = d0, peak = Math.max(Math.hypot(w0.re, w0.im), Math.hypot(w1.re, w1.im));
  for (let k = 0; k < 12; k++) {
    const m = mid(a, b), wm = f(m);
    if (!onMap(wm)) return 'pole';
    peak = Math.max(peak, Math.hypot(wm.re, wm.im));
    const da = dist(w0, wm), db = dist(wm, w1);
    if (da >= db) { b = m; w1 = wm; d = da; } else { a = m; w0 = wm; d = db; }
    if (d < 0.05 * d0) return false;
  }
  if (d > 4 * d0 || peak > 1e3 * (1 + d0)) return 'pole';
  return d > 0.4 * d0 ? 'cut' : false;
}

/**
 * The image of a path under every value of fn: [{ w: [{re, im}], brk: Uint8Array }], one entry per value.
 * brk[i] = 1 when the image is NOT joined between sample i and i + 1: the pen was up on the input, a value is off the
 * map, or the value jumps there.
 */
export function imageOf(fn, path) {
  const n = path.z.length;
  const first = n ? fn.values(path.z[0]) : [];
  const count = Math.max(1, first.length);
  const out = [];
  for (let b = 0; b < count; b++) {
    const fb = (z) => { const v = fn.values(z)[b]; return v || NANC; };
    const w = new Array(n);
    for (let i = 0; i < n; i++) w[i] = fb(path.z[i]);
    const brk = new Uint8Array(n);
    for (let i = 0; i + 1 < n; i++) {
      if (path.pen[i]) { brk[i] = 1; continue; }
      if (!finiteC(w[i]) || !finiteC(w[i + 1])) { brk[i] = 1; continue; }
      const dz = dist(path.z[i], path.z[i + 1]);
      if (isJump(fb, path.z[i], path.z[i + 1], Math.max(0.12, 3 * dz))) brk[i] = 1;
    }
    if (n) brk[n - 1] = 1;
    out.push({ w, brk });
  }
  return out;
}

/** The point of the ray from (z, 0) to (w, 1) at clock s, as [x, y, s]. The ray is straight: (1 - s) z + s w. */
export function rayPoint(z, w, s) {
  return [z.re + (w.re - z.re) * s, z.im + (w.im - z.im) * s, s];
}

/**
 * How many times an image path goes around 0, counterclockwise positive. null when the count means nothing: the path
 * is open or broken, or it passes through 0.
 */
export function winding(w, brk, closed = true) {
  if (!closed || !w || w.length < 3) return null;
  let total = 0;
  for (let i = 0; i + 1 < w.length; i++) {
    if (brk && brk[i]) return null;
    const a = w[i], b = w[i + 1];
    if (!finiteC(a) || !finiteC(b)) return null;
    if (Math.hypot(a.re, a.im) < 1e-9 || Math.hypot(b.re, b.im) < 1e-9) return null;
    // the angle from a to b, in (-pi, pi]: Arg(b / a)
    total += Math.atan2(a.re * b.im - a.im * b.re, a.re * b.re + a.im * b.im);
  }
  if (dist(w[0], w[w.length - 1]) > 1e-6 * (1 + Math.hypot(w[0].re, w[0].im))) return null;
  return Math.round(total / TAU);
}

/** |dw| / |dz| at sample i of a path: the factor by which the image runs faster than the point, about |f'(z)|. */
export function stretchAt(path, img, i) {
  const n = path.z.length;
  if (n < 2) return NaN;
  i = Math.max(0, Math.min(n - 1, i));
  let a = i > 0 && !img.brk[i - 1] ? i - 1 : i;
  let b = i + 1 < n && !img.brk[i] ? i + 1 : i;
  if (a === b) return NaN;
  const dz = dist(path.z[a], path.z[b]);
  return dz > 0 ? dist(img.w[a], img.w[b]) / dz : NaN;
}

/** Where the image moves fastest along the path: { i, stretch } over the joined samples whose image is inside |w| <= cap, or null. */
export function fastestOf(path, img, cap = Infinity) {
  let best = null;
  for (let i = 0; i < path.z.length; i++) {
    const w = img.w[i];
    if (!finiteC(w) || Math.abs(w.re) > cap || Math.abs(w.im) > cap) continue;
    const s = stretchAt(path, img, i);
    if (Number.isFinite(s) && (!best || s > best.stretch)) best = { i, stretch: s };
  }
  return best;
}

/** The sample position of clock t in [0, 1] along a path: { i, u } with the point between samples i and i + 1 at fraction u. */
export function locate(path, t) {
  const n = path.z.length;
  if (n < 2) return { i: 0, u: 0 };
  const x = Math.max(0, Math.min(1, t)) * (n - 1);
  const i = Math.min(n - 2, Math.floor(x));
  return { i, u: x - i };
}

/** The point of a path at clock t. Across a pen-up gap it stays on the nearer side. */
export function pointAt(path, t) {
  const { i, u } = locate(path, t);
  const a = path.z[i], b = path.z[i + 1] || a;
  if (path.pen[i]) return u < 0.5 ? C(a.re, a.im) : C(b.re, b.im);
  return C(a.re + (b.re - a.re) * u, a.im + (b.im - a.im) * u);
}

// ---------------------------------------------------------------- seams found numerically

/**
 * The cuts and poles of f in the window |x|, |y| <= R, found on an n x n lattice whose nodes avoid the axes: every
 * lattice edge across which f jumps gives one point of a cut (refined by bisection to where the jump is); an edge
 * across which f blows up gives a pole. -> { cuts: [{re, im}], poles: [{re, im}] } (poles merged when they are close).
 * A value that is only big (z^10 in the corners of the window, e^(5z) on its right) is not a pole: f has to grow without
 * bound towards one point.
 */
export function findSeams(f, R = 2, n = 48) {
  const g = safe(f);
  const h = 2 * R / n;
  const node = (i, j) => C(-R + (i + 0.5) * h + 1e-4 * h, -R + (j + 0.5) * h + 1.7e-4 * h);
  const cuts = [], poles = [];
  const refine = (a, b) => {                               // the jump is inside [a, b]: close in on it
    let wa = g(a);
    for (let k = 0; k < 16; k++) {
      const m = mid(a, b), wm = g(m);
      if (!isNumC(wm)) return m;
      if (dist(wa, wm) > dist(wm, g(b))) b = m; else { a = m; wa = wm; }
    }
    return mid(a, b);
  };
  const test = (a, b) => {
    const kind = isJump(g, a, b, 0.25, isNumC);
    if (!kind) return;
    const at = refine(a, b);
    if (kind === 'pole') { if (!poles.some((q) => dist(q, at) < 1.5 * h)) poles.push(at); } else cuts.push(at);
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i + 1 < n) test(node(i, j), node(i + 1, j));
    if (j + 1 < n) test(node(i, j), node(i, j + 1));
  }
  // A pole between the lattice lines crosses no edge. Look for it from every node where |f| is above the usual size and
  // larger than at its neighbours: Newton's method on 1/f walks to the pole when there is one. The walk is the test (a
  // small residue, 0.1/z, is still a pole); the size only saves work.
  const size = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const w = g(node(i, j)); size[i + j * n] = isNumC(w) ? Math.hypot(w.re, w.im) : Infinity; }
  const sorted = Array.from(size).filter(Number.isFinite).sort((a, b) => a - b);
  const typical = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const at = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? -Infinity : size[i + j * n]);
  const recip = (z) => { const w = g(z); if (!isNumC(w)) return C(0, 0); const m = w.re * w.re + w.im * w.im; return m > 0 ? C(w.re / m, -w.im / m) : NANC; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const m = at(i, j);
    if (!(m > 3 * typical) || m < at(i - 1, j) || m < at(i + 1, j) || m < at(i, j - 1) || m < at(i, j + 1)) continue;
    let z = node(i, j), good = false;
    for (let k = 0; k < 12; k++) {
      const q = recip(z);
      if (!Number.isFinite(q.re)) break;
      const d = 1e-4 * h, a = recip(C(z.re + d, z.im)), b = recip(C(z.re - d, z.im));
      const dq = C((a.re - b.re) / (2 * d), (a.im - b.im) / (2 * d));
      const den = dq.re * dq.re + dq.im * dq.im;
      if (!(den > 0)) break;
      const step = C((q.re * dq.re + q.im * dq.im) / den, (q.im * dq.re - q.re * dq.im) / den);   // q / q'
      // at a pole 1/f is 0 and Newton has stopped moving; where f is merely huge, 1/f is tiny but the zero is still far off
      if (Math.hypot(q.re, q.im) < 1e-7 && Math.hypot(step.re, step.im) < 0.05 * h) { good = true; break; }
      if (Math.hypot(step.re, step.im) > 2 * h) break;       // not a pole of this cell
      z = C(z.re - step.re, z.im - step.im);
    }
    if (good && Math.abs(z.re) <= R && Math.abs(z.im) <= R && !poles.some((q) => dist(q, z) < 1.5 * h)) poles.push(z);
  }
  return { cuts: cuts.filter((c) => !poles.some((q) => dist(q, c) < 1.5 * h)), poles };
}

// ---------------------------------------------------------------- deep links

const PATH_ALIASES = Object.freeze({ __proto__: null, circle: 'circle', line: 'vline', vline: 'vline', hline: 'hline', ray: 'ray', spiral: 'spiral', square: 'square', grid: 'grid', flight: 'flight', point: 'none', none: 'none',
  patch: 'patch', disk: 'disk', disc: 'disk', annulus: 'annulus', ring: 'annulus', draw: 'contour', contour: 'contour' });

/**
 * A typed formula in the alphabet of a route ([A-Za-z0-9._~-]): letters and digits stay, every other character becomes
 * '.' and its two hex digits, and spaces are dropped. 'z^2 + 1' -> 'z.5e2.2b1'. decodeFormula undoes it (null when the
 * code is not one).
 */
export function encodeFormula(src) {
  let out = '';
  for (const ch of String(src == null ? '' : src).replace(/\s+/g, '')) {
    if (/[A-Za-z0-9]/.test(ch)) out += ch;
    else { const n = ch.codePointAt(0); if (n > 255) return ''; out += '.' + n.toString(16).padStart(2, '0'); }
  }
  return out;
}
export function decodeFormula(code) {
  const text = String(code == null ? '' : code);
  if (!text || !/^(?:[A-Za-z0-9]|\.[0-9a-fA-F]{2})+$/.test(text)) return null;
  return text.replace(/\.([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * '#volume-<fn>[-<input>][~<formula>]' -> { fn, path, src }. fn is a VFUNCS id, or 'custom' with src when the token
 * names a function of js/data/functions.js that the view has no preset for (volume-linear-i, volume-conj) or carries a
 * typed formula (volume-custom-disk~z.5e2.2b1). path is a path kind, a region kind, 'flight' (the grid, lifting) or
 * null. An unknown token gives { fn: null, path: null }.
 */
export function parseToken(token) {
  const whole = String(token == null ? '' : token).trim();
  const cut = whole.indexOf('~');
  const typed = cut >= 0 ? decodeFormula(whole.slice(cut + 1)) : null;
  const raw = (cut >= 0 ? whole.slice(0, cut) : whole).toLowerCase();
  const none = { fn: null, path: null, src: null };
  if (!raw) return none;
  const parts = raw.split('-');
  for (let k = parts.length; k >= 1; k--) {
    const head = parts.slice(0, k).join('-');
    const tail = parts.slice(k).join('-');
    const path = tail === '' ? null : PATH_ALIASES[tail];
    if (tail !== '' && !path) continue;
    if (head === 'custom') return { fn: 'custom', path: path || null, src: typed };
    if (BY_ID.has(head)) return { fn: head, path: path || null, src: null };
    const cat = fnById(head);
    if (cat) return { fn: 'custom', path: path || null, src: cat.src, label: cat.label };
  }
  if (PATH_ALIASES[raw]) return { fn: null, path: PATH_ALIASES[raw], src: null };
  return none;
}

// ---------------------------------------------------------------- a whole region as input
//
// A region is { kind, c: {re, im}, ... }: 'patch' has half-widths a and b, 'disk' a radius r, 'annulus' radii r0 < r.
// Its sample points are a lattice with spacing about h, so the count is about area / h^2: a square lattice for a patch,
// rings of evenly spaced points for a disk and an annulus (the rings are h apart, the points on a ring about h apart).

export const REGION_KINDS = Object.freeze(['patch', 'disk', 'annulus']);
export const isRegion = (kind) => REGION_KINDS.includes(kind);

export function regionArea(g) {
  if (!g) return 0;
  if (g.kind === 'patch') return 4 * Math.abs(g.a) * Math.abs(g.b);
  if (g.kind === 'disk') return PI * g.r * g.r;
  if (g.kind === 'annulus') return PI * Math.abs(g.r * g.r - g.r0 * g.r0);
  return 0;
}
export function inRegion(g, z, eps = 1e-9) {
  const dx = z.re - g.c.re, dy = z.im - g.c.im, d = Math.hypot(dx, dy);
  if (g.kind === 'patch') return Math.abs(dx) <= Math.abs(g.a) + eps && Math.abs(dy) <= Math.abs(g.b) + eps;
  if (g.kind === 'disk') return d <= g.r + eps;
  if (g.kind === 'annulus') return d <= g.r + eps && d >= g.r0 - eps;
  return false;
}
/** The spacing that gives about `target` sample points. */
export const regionSpacing = (g, target) => Math.sqrt(regionArea(g) / Math.max(1, target));

/** The sample points of a region, about h apart: [{re, im}]. Every point lies in the region (its edge included). */
export function sampleRegion(g, h) {
  const out = [];
  if (!g || !(h > 0)) return out;
  const { re: cx, im: cy } = g.c;
  if (g.kind === 'patch') {
    const a = Math.abs(g.a), b = Math.abs(g.b);
    const nx = Math.max(2, Math.round(2 * a / h) + 1), ny = Math.max(2, Math.round(2 * b / h) + 1);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push(C(cx - a + 2 * a * i / (nx - 1), cy - b + 2 * b * j / (ny - 1)));
    return out;
  }
  const r1 = Math.abs(g.r), r0 = g.kind === 'annulus' ? Math.min(Math.abs(g.r0), r1) : 0;
  const m = Math.max(1, Math.round((r1 - r0) / h));
  for (let j = 0; j <= m; j++) {
    const r = r0 + (r1 - r0) * j / m;
    if (r < 1e-12) { out.push(C(cx, cy)); continue; }
    const n = Math.max(6, Math.round(TAU * r / h));
    const turn = (j % 2) * PI / n;                          // every other ring is turned half a step, so no spokes line up
    for (let i = 0; i < n; i++) { const t = turn + TAU * i / n; out.push(C(cx + r * Math.cos(t), cy + r * Math.sin(t))); }
  }
  return out;
}

/** The edge of a region as a path (pen up between the two circles of an annulus), n samples per closed curve. */
export function regionOutline(g, n = 120) {
  const z = [], pens = [];
  const { re: cx, im: cy } = g.c;
  const ring = (r) => { for (let k = 0; k <= n; k++) { const t = TAU * k / n; z.push(k === n ? C(cx + r, cy) : C(cx + r * Math.cos(t), cy + r * Math.sin(t))); } pens.push(z.length - 1); };
  if (g.kind === 'patch') {
    const a = Math.abs(g.a), b = Math.abs(g.b), V = [C(cx - a, cy - b), C(cx + a, cy - b), C(cx + a, cy + b), C(cx - a, cy + b), C(cx - a, cy - b)];
    const m = Math.max(2, Math.round(n / 4));
    for (let e = 0; e < 4; e++) for (let j = e === 0 ? 0 : 1; j <= m; j++) z.push(C(V[e].re + (V[e + 1].re - V[e].re) * j / m, V[e].im + (V[e + 1].im - V[e].im) * j / m));
    pens.push(z.length - 1);
  } else {
    ring(Math.abs(g.r));
    if (g.kind === 'annulus' && g.r0 > 1e-9) ring(Math.abs(g.r0));
  }
  const pen = new Uint8Array(z.length);
  for (const i of pens) pen[i] = 1;
  return { z, pen, closed: g.kind !== 'annulus', kind: g.kind };
}

// ---------------------------------------------------------------- the derivative: the local spin and stretch

/**
 * f'(z) by central differences, taken along the real and along the imaginary direction: { re, im, ok }. ok is false
 * when the two disagree, which means f is not complex-differentiable at z (a seam passes here, or f is like conj z).
 * null when f has no value around z.
 */
export function derivAt(f, z, h = 1e-4) {
  let a, b, c, d;
  try { a = f(C(z.re + h, z.im)); b = f(C(z.re - h, z.im)); c = f(C(z.re, z.im + h)); d = f(C(z.re, z.im - h)); } catch { return null; }
  if (!isNumC(a) || !isNumC(b) || !isNumC(c) || !isNumC(d)) return null;
  const xr = (a.re - b.re) / (2 * h), xi = (a.im - b.im) / (2 * h);           // df/dx
  const yr = (c.im - d.im) / (2 * h), yi = -(c.re - d.re) / (2 * h);          // (df/dy) / i
  if (![xr, xi, yr, yi].every(Number.isFinite)) return null;
  const size = Math.hypot(xr, xi) + Math.hypot(yr, yi);
  return { re: (xr + yr) / 2, im: (xi + yi) / 2, ok: Math.hypot(xr - yr, xi - yi) <= 1e-4 * (1 + size) };
}

/**
 * The slice of the volume at height t holds the map g_t(z) = (1 - t) z + t f(z). Its derivative is (1 - t) + t f'(z):
 * 1 at the bottom (nothing has happened yet) and f'(z) at the top.
 */
export const sliceDeriv = (d, t) => C(1 - t + t * d.re, t * d.im);
/** The frame riding a ray at height t: it has turned by `turn` (radians) and grown by the factor `scale`. */
export function frameAt(d, t = 1) {
  const s = sliceDeriv(d, t);
  return { turn: Math.atan2(s.im, s.re), scale: Math.hypot(s.re, s.im) };
}

// ---------------------------------------------------------------- singular points and critical points

const sizeOf = (w) => (isNumC(w) ? Math.hypot(w.re, w.im) : Infinity);

/**
 * Newton's method for a zero of F near z0, where F(z) -> { v, dv } (the value and its derivative). A zero of order m
 * makes plain Newton crawl (every step covers 1/m of the way), so after two steps the order is read off the ratio of
 * the steps and each later step is taken m times as long. -> the zero, or null when the walk leaves (a step longer
 * than maxStep) or does not settle.
 */
export function newtonZero(F, z0, maxStep = 0.2, iters = 60) {
  let z = C(z0.re, z0.im), m = 1, prev = null, plain = 0;
  for (let k = 0; k < iters; k++) {
    let o;
    try { o = F(z); } catch { return null; }
    if (!o || !isNumC(o.v) || !isNumC(o.dv)) return null;
    const size = Math.hypot(o.v.re, o.v.im), den = o.dv.re * o.dv.re + o.dv.im * o.dv.im;
    if (size === 0) return z;
    if (!(den > 0)) return size < 1e-12 ? z : null;
    const step = C((o.v.re * o.dv.re + o.v.im * o.dv.im) / den, (o.v.im * o.dv.re - o.v.re * o.dv.im) / den);
    const len = Math.hypot(step.re, step.im);
    if (!(len < maxStep)) return null;
    if (m === 1 && prev && plain >= 2) {
      const ratio = len / prev.len, cos = (step.re * prev.step.re + step.im * prev.step.im) / (len * prev.len);
      if (cos > 0.9 && ratio > 0.4 && ratio < 0.97) m = Math.max(1, Math.round(1 / (1 - ratio)));
    } else if (m > 1 && prev && len > 2 * prev.len) m = 1;      // the guess made things worse: back to plain steps
    if (m === 1) plain += 1;
    prev = { step, len };
    z = C(z.re - m * step.re, z.im - m * step.im);
    if (len < 1e-10) return z;
  }
  return prev && prev.len < 1e-6 ? z : null;                // crawling over the last millionth: close enough
}

/**
 * What kind of point is z0 for f? -> { kind, order, at }.
 *   'branch'     f does not come back to its value around a small circle: a branch point (sqrt z, Log z at 0)
 *   'pole'       |f| grows like 1 / r^order on small circles, evenly in every direction
 *   'essential'  |f| is huge in some directions and not in others, and no power of r keeps up (exp(1/z) at 0)
 *   'removable'  f stays bounded but has no value at z0 itself; 'regular' when it has one
 * A pole is first re-centred by Newton's method on 1/f, so a rough z0 is enough.
 */
export function classifySingularity(f, z0, rho = 0.06) {
  const g = safe(f);
  let at = C(z0.re, z0.im);
  // 1. climb to where |f| is largest: the biggest value on a tiny circle around the point, by compass search
  {
    const peak = (c) => { let m = 0; for (let i = 0; i < 12; i++) { const t = TAU * (i + 0.29) / 12; m = Math.max(m, sizeOf(g(C(c.re + 0.004 * Math.cos(t), c.im + 0.004 * Math.sin(t))))); } return m; };
    let best = peak(at);
    for (let step = rho / 2; step > 5e-5 && Number.isFinite(best); step /= 2) {
      for (let moved = true, guard = 0; moved && guard < 24 && Number.isFinite(best); guard++) {
        moved = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c = C(at.re + dx * step, at.im + dy * step);
          if (dist(c, z0) > 2 * rho) continue;
          const m = peak(c);
          if (m > best) { best = m; at = c; moved = true; }
        }
      }
    }
    // only a real blow-up moves the point: the peak has to tower over the values a little further out
    const ring = Array.from({ length: 16 }, (_, i) => sizeOf(g(C(at.re + 2 * rho * Math.cos(TAU * (i + 0.4) / 16), at.im + 2 * rho * Math.sin(TAU * (i + 0.4) / 16))))).sort((a, b) => a - b);
    if (!(best > 20 * ring[8])) at = C(z0.re, z0.im);
  }
  // 1b. near an essential singularity the values overflow in whole lobes, and the climb stops at the first of them:
  // the lobes meet at the point itself, so take the middle of every lattice point around here where |f| is beyond 1e100
  {
    let sx = 0, sy = 0, count = 0;
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
      const c = C(at.re + 0.001 * i, at.im + 0.001 * j);
      if (sizeOf(g(c)) > 1e100) { sx += c.re; sy += c.im; count += 1; }
    }
    if (count > 2) at = C(sx / count, sy / count);
  }
  // 2. a pole is a zero of 1/f: Newton's method lands on it exactly
  {
    const q = (z) => { const w = g(z); if (!isNumC(w)) return C(0, 0); const m = w.re * w.re + w.im * w.im; return m > 0 ? C(w.re / m, -w.im / m) : NANC; };
    const z = newtonZero((x) => { const h = 1e-6, a = q(C(x.re + h, x.im)), b = q(C(x.re - h, x.im)); return { v: q(x), dv: C((a.re - b.re) / (2 * h), (a.im - b.im) / (2 * h)) }; }, at, rho / 2);
    if (z && dist(z, at) <= rho / 2) at = z;
  }
  const N = 48, radii = [rho, rho / 2, rho / 4];
  const circle = (r) => Array.from({ length: N }, (_, i) => C(at.re + r * Math.cos(TAU * (i + 0.37) / N), at.im + r * Math.sin(TAU * (i + 0.37) / N)));
  const jumps = () => {                                     // does the value jump somewhere on a small circle?
    for (const r of [rho, rho / 2]) {
      const pts = circle(r);
      for (let i = 0; i < N; i++) if (isJump(g, pts[i], pts[(i + 1) % N], 1e-6, isNumC) === 'cut') return true;
    }
    return false;
  };
  const hi = [], lo = [];
  for (const r of radii) {
    let mx = 0, mn = Infinity;
    for (const z of circle(r)) { const m = sizeOf(g(z)); if (m > mx) mx = m; if (m < mn) mn = m; }
    hi.push(mx); lo.push(mn);
  }
  if (!Number.isFinite(hi[2])) return { kind: 'essential', order: Infinity, at };
  const s1 = Math.log(hi[1] / hi[0]) / Math.LN2, s2 = Math.log(hi[2] / hi[1]) / Math.LN2;
  if (s1 < 0.3 && s2 < 0.3) return { kind: jumps() ? 'branch' : isNumC(g(at)) ? 'regular' : 'removable', order: 0, at };
  const even = hi[2] / lo[2] < 50;                          // about the same size in every direction
  const m = Math.round(s2);
  if (m >= 1 && Math.abs(s2 - m) < 0.3 && Math.abs(s1 - s2) < 0.4 && even && !jumps()) return { kind: 'pole', order: m, at };
  if (even && jumps()) return { kind: 'branch', order: 0, at };   // 1 / sqrt z: it grows, but it also jumps
  return { kind: 'essential', order: Infinity, at };
}

/**
 * The marked points of f in the window: findSeams, with every pole it found classified. -> { cuts, points: [{ at, kind,
 * order }] }. A point that turns out to be regular is dropped. known: a list of points to classify instead of searching.
 */
export function singularPoints(f, R = 2, n = 56, known = null) {
  const found = known ? { cuts: [], poles: known } : findSeams(f, R, n);
  const points = [];
  for (const p of found.poles) {
    const c = classifySingularity(f, p);
    if (c.kind === 'regular') continue;
    // an essential singularity is only located to within its overflow lobes: two finds a lobe apart are one point
    const twin = c.kind === 'essential' ? points.find((q) => q.kind === 'essential' && dist(q.at, c.at) < 0.04 * R) : null;
    if (twin) { twin.at = mid(twin.at, c.at); continue; }
    if (!points.some((q) => dist(q.at, c.at) < 0.01 * R)) points.push(c);
  }
  return { cuts: found.cuts, points };
}

/**
 * The critical points of f in the window |x|, |y| <= R: where f'(z) = 0, so the map keeps no angle and a small disc is
 * squashed to nothing. Found from the lattice nodes where |f'| is a local minimum, by Newton's method on f'.
 */
export function findCritical(f, R = 2, n = 36, avoid = []) {
  const g = safe(f);
  const h = 2 * R / n;
  const node = (i, j) => C(-R + (i + 0.5) * h + 1.3e-4 * h, -R + (j + 0.5) * h + 2.1e-4 * h);
  const size = new Float64Array(n * n).fill(Infinity);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d = derivAt(g, node(i, j)); if (d && d.ok) size[i + j * n] = Math.hypot(d.re, d.im); }
  const finite = Array.from(size).filter(Number.isFinite).sort((a, b) => a - b);
  if (!finite.length) return [];
  const typical = finite[Math.floor(finite.length / 2)];
  const at = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? Infinity : size[i + j * n]);
  const F = (z) => {
    const d = derivAt(g, z), e = 1e-3, a = derivAt(g, C(z.re + e, z.im)), b = derivAt(g, C(z.re - e, z.im));
    if (!d || !d.ok || !a || !b) return null;
    return { v: C(d.re, d.im), dv: C((a.re - b.re) / (2 * e), (a.im - b.im) / (2 * e)) };
  };
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const m = at(i, j);
    if (!Number.isFinite(m) || m > at(i - 1, j) || m > at(i + 1, j) || m > at(i, j - 1) || m > at(i, j + 1)) continue;
    const z = newtonZero(F, node(i, j), 3 * h);
    if (!z || Math.abs(z.re) > R || Math.abs(z.im) > R || dist(z, node(i, j)) > 4 * h) continue;
    const d = derivAt(g, z);
    if (!d || !d.ok || !(Math.hypot(d.re, d.im) < 1e-5 * (1 + typical)) || !isNumC(g(C(z.re + 1e-7, z.im)))) continue;
    if ((avoid || []).some((q) => dist(q, z) < 0.08 * R)) continue;
    if (!out.some((q) => dist(q, z) < 0.02 * R)) out.push(C(Math.abs(z.re) < 1e-6 ? 0 : z.re, Math.abs(z.im) < 1e-6 ? 0 : z.im));
  }
  return out;
}

export { Arg };
