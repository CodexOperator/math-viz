// js/field/integral.js — the integral of f dz along a contour of js/field/contour.js. Pure module, runs in Node.
//
//   integrate(f, contour)            the integral of f(z) dz along the contour: { re, im }, or null when the contour
//                                    passes through a point where f is not finite. Gauss-Legendre on every smooth
//                                    piece, with the panels doubled until two passes agree.
//   walkSteps(f, contour, n)         the same integral cut into about n small steps, for drawing:
//                                      [{ z, dz, term, sum, t0, t1 }]
//                                    z is the middle of the step, dz the step itself, term the integral of f dz over
//                                    the step (very nearly f(z)·dz), sum the running total after it, and t0..t1 the
//                                    fractions of the arc length the step covers. null if f is not finite on the way.
//   residueAt(f, p, r)               the residue of f at p: (1/2πi) × the integral around the circle |z - p| = r.
//   residueTotal(f, contour, poles)  { sum, inside: [{ p, res, wind }] }: the sum over the poles of
//                                    winding number × residue. 2πi × sum is what the residue theorem predicts.
//
// The Pólya field of f is the vector field conj f(z). Write T for the unit tangent of the contour and N for the unit
// normal on the right of the direction of travel (outward for a counter-clockwise loop). Then, exactly,
//     ∫ f dz = ∫ (conj f)·T ds  +  i ∫ (conj f)·N ds
// so the real part of the integral is the circulation of the Pólya field along the contour and the imaginary part is
// its flux across the contour.
import { GL4 } from './contour.js';

const TAU = 2 * Math.PI;
const fin = (w) => !!w && Number.isFinite(w.re) && Number.isFinite(w.im);

// The integral of f(z(u)) z'(u) du over [u0, u1] of one piece, 4-point Gauss-Legendre. null if f is not finite.
function panel(f, g, u0, u1) {
  let re = 0;
  let im = 0;
  const h = u1 - u0;
  for (let q = 0; q < 4; q++) {
    const u = u0 + h * GL4.x[q];
    let w;
    try { w = f(g.z(u)); } catch { return null; }
    if (!fin(w)) return null;
    const d = g.dz(u);
    re += GL4.w[q] * (w.re * d.re - w.im * d.im);
    im += GL4.w[q] * (w.re * d.im + w.im * d.re);
  }
  return { re: re * h, im: im * h };
}

function pieceIntegral(f, g, panels) {
  let re = 0;
  let im = 0;
  for (let k = 0; k < panels; k++) {
    const v = panel(f, g, k / panels, (k + 1) / panels);
    if (!v) return null;
    re += v.re;
    im += v.im;
  }
  return { re, im };
}

export function integrate(f, contour, { panels = 16, tol = 1e-10, doublings = 5 } = {}) {
  let re = 0;
  let im = 0;
  for (let i = 0; i < contour.count; i++) {
    const g = contour.piece(i);
    if (!(g.len > 0)) continue;
    let n = panels;
    let prev = pieceIntegral(f, g, n);
    if (!prev) return null;
    for (let d = 0; d < doublings; d++) {
      n *= 2;
      const next = pieceIntegral(f, g, n);
      if (!next) return null;
      const err = Math.hypot(next.re - prev.re, next.im - prev.im);
      prev = next;
      if (err <= tol * (1 + Math.hypot(next.re, next.im))) break;
    }
    re += prev.re;
    im += prev.im;
  }
  return { re, im };
}

export function walkSteps(f, contour, n = 72) {
  const total = contour.length();
  if (!(total > 0)) return [];
  const out = [];
  let sum = { re: 0, im: 0 };
  let done = 0;
  for (let i = 0; i < contour.count; i++) {
    const g = contour.piece(i);
    if (!(g.len > 0)) continue;
    const m = Math.max(g.kind === 'line' ? 2 : 6, Math.round(n * g.len / total));
    for (let k = 0; k < m; k++) {
      const u0 = k / m;
      const u1 = (k + 1) / m;
      const term = panel(f, g, u0, u1);
      if (!term) return null;
      const a = g.z(u0);
      const b = g.z(u1);
      sum = { re: sum.re + term.re, im: sum.im + term.im };
      out.push({
        z: g.z((u0 + u1) / 2), dz: { re: b.re - a.re, im: b.im - a.im }, term, sum,
        t0: (done + g.lenAt(u0)) / total, t1: (done + g.lenAt(u1)) / total,
      });
    }
    done += g.len;
  }
  return out;
}

export function residueAt(f, p, r, n = 96) {
  let re = 0;
  let im = 0;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n * TAU;
    const c = Math.cos(t);
    const s = Math.sin(t);
    let w;
    try { w = f({ re: p.re + r * c, im: p.im + r * s }); } catch { return null; }
    if (!fin(w)) return null;
    // f(z) (z - p) averaged over the circle: (1/2πi) ∮ f dz with dz = i (z - p) dt
    re += w.re * c - w.im * s;
    im += w.re * s + w.im * c;
  }
  return { re: re * r / n, im: im * r / n };
}

export function residueTotal(f, contour, poles) {
  const inside = [];
  let sum = { re: 0, im: 0 };
  for (const p of poles) {
    const wind = contour.winding(p);
    if (!wind) continue;
    // a circle small enough to hold no other marked pole
    let r = Infinity;
    for (const q of poles) if (q !== p) r = Math.min(r, Math.hypot(q.re - p.re, q.im - p.im));
    r = Number.isFinite(r) ? Math.min(0.25, r * 0.3) : 0.25;
    const res = residueAt(f, p, r);
    if (!res) return null;
    inside.push({ p, res, wind });
    sum = { re: sum.re + wind * res.re, im: sum.im + wind * res.im };
  }
  return { sum, inside };
}
