// js/field/verdict.js — does a path "come home"? The verdict on ∫ f dz along a contour, and the Pólya pieces that
// show where the integral is earned. Pure module: no DOM, runs in Node. tools/check-flow.mjs checks every number here.
// Shared by "The Function as a Fluid" (js/stations/flow.js) and, through js/field/loop.js, "Two Planes, One Volume".
//
// THE MATHS. The Pólya field of f is V = conj f. Walk the path with unit tangent T and the unit normal N on the right
// of the direction of travel (outward for a counter-clockwise loop). Then
//     ∫ f dz = ∫ V·T ds + i ∫ V·N ds
// The real part (circulation) is how much the field pushes along the walk. The imaginary part (flux) is how much
// of it crosses the path. Around a closed loop with no singular point inside, both are 0 (Cauchy-Goursat). A pole
// inside makes the field swirl or pour through the loop, and the total is 2πi times the sum of the residues inside.
//
//   VERDICTS                          the four states, with their words and marks (see STATES below)
//   REL_TOL                           1e-7: a closed loop "comes home" when |∮ f dz| <= REL_TOL × ∮ |f| |dz|
//   distanceToPath(contour, p)        { d, t, z }: the nearest point of the path to p, and how far it is
//   polyaQuad(f, contour)             { circ, flux, abs, length } by quadrature of V·T and V·N, or null when f is not
//                                     finite on the way. abs is ∫ |f| |dz|, the size of the walk.
//   loopVerdict(f, contour, opts)     the verdict (null with no path). opts: { poles, touch }
//                                       poles  the known singular points, or null when they are not known
//                                       touch  how near a singular point counts as "on the path" (in units of z).
//                                              Default 1e-9 × max(1, length): only an exact pass.
//                                     -> { state: 'home' | 'away' | 'undefined' | 'open', closed, total, abs, tol,
//                                          hits: [{ p, t, d }], inside: [{ p, res, wind, share }], pred, cancel }
//                                     share = 2πi × wind × res: what that point adds to the loop. cancel is true
//                                     when singular points are inside but their shares add to 0.
//   polyaAt(f, z, tangent)            { v, along, across, nx, ny }: V = conj f(z) at one point, split along the unit
//                                     tangent (tx, ty) and across it (along the right-hand normal (nx, ny) = (ty, -tx))
//   ribbonOf(report)                  the ribbon along a walk of js/field/loop.js: [{ z, tx, ty, ds, along, across }]
//                                     per step (densities per unit length), and ref, the largest of them
//   barsAt(report, t)                 { along, across }: the running circulation and flux at the fraction t
//
// TOLERANCE. js/field/integral.js integrates to about 1e-10 of the size of the answer. For a loop with nothing inside,
// the measured |∮ f dz| / ∮ |f| |dz| stays below about 1e-12 on the test loops. A loop around a pole gives a ratio of
// order 1 for a loop of moderate size; a big analytic part shrinks it (e^z / z on a circle of radius 10 gives 3.5e-4).
// So 1e-7 sits several orders of magnitude from both. And when the singular points inside are known, their shares
// are checked too, so a tiny residue is not lost in a big walk: the loop comes home only when both are below the bar.
import { GL4 } from './contour.js';
import { residueTotal } from './integral.js';

const TAU = 2 * Math.PI;
const fin = (w) => !!w && Number.isFinite(w.re) && Number.isFinite(w.im);
const hyp = (w) => Math.hypot(w.re, w.im);
export const REL_TOL = 1e-7;

export const VERDICTS = Object.freeze({
  home: Object.freeze({ id: 'home', mark: '✓', word: 'comes home', short: '∮ = 0' }),
  away: Object.freeze({ id: 'away', mark: '◎', word: 'does not come home', short: '∮ ≠ 0' }),
  undefined: Object.freeze({ id: 'undefined', mark: '✕', word: 'not defined', short: 'hits a singular point' }),
  open: Object.freeze({ id: 'open', mark: '→', word: 'open path', short: 'no verdict, only a running total' }),
});

// ----- the nearest point of the path -------------------------------------------------------------------------------
export function distanceToPath(contour, p) {
  let best = { d: Infinity, t: 0, z: null };
  if (!contour || !contour.count) return best;
  const L = contour.length();
  let done = 0;
  for (let i = 0; i < contour.count; i++) {
    const g = contour.piece(i);
    if (!(g.len > 0)) continue;
    const dist = (u) => { const z = g.z(u); return Math.hypot(z.re - p.re, z.im - p.im); };
    let u = 0;
    if (g.kind === 'line') {
      const dx = g.b.re - g.a.re;
      const dy = g.b.im - g.a.im;
      const l2 = dx * dx + dy * dy;
      u = l2 > 0 ? Math.max(0, Math.min(1, ((p.re - g.a.re) * dx + (p.im - g.a.im) * dy) / l2)) : 0;
    } else {
      // coarse samples, then a golden-section search around the best one
      const n = 128;
      let bu = 0;
      let bd = Infinity;
      for (let k = 0; k <= n; k++) { const d = dist(k / n); if (d < bd) { bd = d; bu = k / n; } }
      let lo = Math.max(0, bu - 1 / n);
      let hi = Math.min(1, bu + 1 / n);
      const gr = (Math.sqrt(5) - 1) / 2;
      let x1 = hi - gr * (hi - lo);
      let x2 = lo + gr * (hi - lo);
      let f1 = dist(x1);
      let f2 = dist(x2);
      for (let k = 0; k < 80; k++) {
        if (f1 < f2) { hi = x2; x2 = x1; f2 = f1; x1 = hi - gr * (hi - lo); f1 = dist(x1); } else { lo = x1; x1 = x2; f1 = f2; x2 = lo + gr * (hi - lo); f2 = dist(x2); }
      }
      u = f1 < f2 ? x1 : x2;
      if (dist(bu) < dist(u)) u = bu;
    }
    const d = dist(u);
    if (d < best.d) best = { d, t: L > 0 ? (done + g.lenAt(u)) / L : 0, z: g.z(u) };
    done += g.len;
  }
  return best;
}

// ----- circulation and flux, from V·T and V·N ------------------------------------------------------------------------
// One piece, panels of 4-point Gauss-Legendre: ∫ (V·T, V·N, |f|) |z'(u)| du. null if f is not finite.
function piecePolya(f, g, panels) {
  let circ = 0;
  let flux = 0;
  let abs = 0;
  for (let k = 0; k < panels; k++) {
    const u0 = k / panels;
    const h = 1 / panels;
    for (let q = 0; q < 4; q++) {
      const u = u0 + h * GL4.x[q];
      let w;
      try { w = f(g.z(u)); } catch { return null; }
      if (!fin(w)) return null;
      const d = g.dz(u);
      const speed = Math.hypot(d.re, d.im);
      if (!(speed > 0)) continue;
      const tx = d.re / speed;
      const ty = d.im / speed;
      const vx = w.re;               // V = conj f = (Re f, -Im f)
      const vy = -w.im;
      const wt = GL4.w[q] * h * speed;
      circ += wt * (vx * tx + vy * ty);        // V·T
      flux += wt * (vx * ty - vy * tx);        // V·N with N = (ty, -tx), the right-hand normal
      abs += wt * Math.hypot(w.re, w.im);
    }
  }
  return { circ, flux, abs };
}

export function polyaQuad(f, contour, { panels = 16, tol = 1e-11, doublings = 6 } = {}) {
  if (!contour || !contour.count) return null;
  let circ = 0;
  let flux = 0;
  let abs = 0;
  for (let i = 0; i < contour.count; i++) {
    const g = contour.piece(i);
    if (!(g.len > 0)) continue;
    let n = panels;
    let prev = piecePolya(f, g, n);
    if (!prev) return null;
    for (let k = 0; k < doublings; k++) {
      n *= 2;
      const next = piecePolya(f, g, n);
      if (!next) return null;
      const err = Math.hypot(next.circ - prev.circ, next.flux - prev.flux);
      prev = next;
      if (err <= tol * (1 + next.abs)) break;
    }
    circ += prev.circ;
    flux += prev.flux;
    abs += prev.abs;
  }
  return { circ, flux, abs, length: contour.length() };
}

// ----- the verdict -------------------------------------------------------------------------------------------------
// Where along the path f stops being finite (a singular point nobody marked, as in a typed formula).
function firstBadPoint(f, contour) {
  const pts = contour.points(720);
  for (const z of pts) {
    let w;
    try { w = f(z); } catch { w = null; }
    if (!fin(w)) return { p: { re: z.re, im: z.im }, t: z.t, d: 0 };
  }
  // the quadrature hit a point the samples missed: report the sample where |f| is largest
  let best = null;
  let big = -1;
  for (const z of pts) {
    let w;
    try { w = f(z); } catch { w = null; }
    const m = fin(w) ? hyp(w) : Infinity;
    if (m > big) { big = m; best = z; }
  }
  return best ? { p: { re: best.re, im: best.im }, t: best.t, d: 0 } : null;
}

export function loopVerdict(f, contour, { poles = null, touch = null } = {}) {
  if (!f || !contour || !contour.count) return null;
  const L = contour.length();
  if (!(L > 0)) return null;
  const closed = !!contour.closed;
  const near = touch != null && touch >= 0 ? Math.max(touch, 1e-9 * Math.max(1, L)) : 1e-9 * Math.max(1, L);
  const hits = [];
  for (const p of poles || []) {
    const q = distanceToPath(contour, p);
    if (q.d <= near) hits.push({ p, t: q.t, d: q.d });
  }
  const q = hits.length ? null : polyaQuad(f, contour);
  if (!hits.length && !q) { const bad = firstBadPoint(f, contour); if (bad) hits.push(bad); }
  const base = { closed, hits, inside: [], pred: null, cancel: false };
  if (hits.length) return Object.assign(base, { state: 'undefined', total: null, abs: Infinity, tol: 0 });
  const total = { re: q.circ, im: q.flux };
  const tol = REL_TOL * q.abs;
  if (!closed) return Object.assign(base, { state: 'open', total, abs: q.abs, tol });
  let res = null;
  if (poles && poles.length) { try { res = residueTotal(f, contour, poles); } catch { res = null; } }
  const inside = res ? res.inside.map((s) => ({ p: s.p, res: s.res, wind: s.wind, share: { re: -TAU * s.wind * s.res.im, im: TAU * s.wind * s.res.re } })) : [];
  const pred = res ? { re: -TAU * res.sum.im, im: TAU * res.sum.re } : null;
  const home = hyp(total) <= tol && (!pred || hyp(pred) <= tol);
  return Object.assign(base, { state: home ? 'home' : 'away', total, abs: q.abs, tol, inside, pred, cancel: home && inside.length > 0 });
}

// ----- the pieces drawn at the walker and along the path ---------------------------------------------------------------
export function polyaAt(f, z, tangent) {
  let w;
  try { w = f(z); } catch { w = null; }
  if (!fin(w)) return null;
  const tx = tangent.tx;
  const ty = tangent.ty;
  const v = { re: w.re, im: -w.im };
  return { v, along: v.re * tx + v.im * ty, across: v.re * ty - v.im * tx, tx, ty, nx: ty, ny: -tx };
}

// Each step of a walk (js/field/integral.js walkSteps) carries term = ∫ f dz over the step. Its real part is that
// step's circulation and its imaginary part its flux, so dividing by the step's length gives the local densities.
export function ribbonOf(report) {
  const items = [];
  let ref = 0;
  if (!report || !report.ok || !report.steps) return { items, ref };
  for (const s of report.steps) {
    const ds = Math.hypot(s.dz.re, s.dz.im);
    if (!(ds > 0)) { items.push(null); continue; }
    const it = { z: s.z, tx: s.dz.re / ds, ty: s.dz.im / ds, ds, along: s.term.re / ds, across: s.term.im / ds, t0: s.t0, t1: s.t1 };
    ref = Math.max(ref, Math.abs(it.along), Math.abs(it.across));
    items.push(it);
  }
  return { items, ref };
}

export function barsAt(report, t) {
  if (!report || !report.ok || !report.steps || !report.steps.length) return { along: 0, across: 0 };
  const steps = report.steps;
  let at = -1;
  if (t >= 1) at = steps.length - 1;
  else for (let k = 0; k < steps.length; k++) if (steps[k].t0 <= t) at = k;
  const s = at >= 0 ? steps[at].sum : { re: 0, im: 0 };
  return { along: s.re, across: s.im };
}
