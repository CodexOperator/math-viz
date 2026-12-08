// js/motion/scenes/steps-maps.js — step pictures for mappings and limits, drawn from the step's own map and curve:
// a point moving along a curve and its image tracing the image curve (curve-image), and the value of a quotient as
// the variable comes in to a point along several named paths (approach).
// Why these pictures: docs/research/step-pictures.md.
import { defScene } from '../scene.js';
import { seg, ramp, ease, add, sub, mul, div, scl, conj, abs, polar, cnum, memo, fit, upTo } from '../util.js';
import { fnOf, makePath } from './steps-lib.js';

// ---------------------------------------------------------------- curve-image
// A claim is the curve the image is said to lie on: ['re', a] the line Re w = a, ['im', b], ['abs', r] the circle
// |w| = r, ['arg', θ] the ray, ['parab', a, k] the parabola u = a − v²/k. gap(w) is 0 exactly on it.
export const CLAIMS = {
  re: (w, a) => w[0] - a,
  im: (w, b) => w[1] - b,
  abs: (w, r) => abs(w) - r,
  arg: (w, th) => Math.atan2(w[1], w[0]) - th,
  parab: (w, a, k) => w[0] - (a - (w[1] * w[1]) / k),
  // ['circle', c, r] the circle |w − c| = r; ['lin', [a, b], c] the line au + bv = c
  circle: (w, c, r) => abs(sub(w, c)) - r,
  lin: (w, n, c) => n[0] * w[0] + n[1] * w[1] - c,
};
export function curveImageData(p) {
  return memo('curve-image', p, () => {
    const F = fnOf(p.map);
    const path = makePath(p.curve);
    const zs = [], ws = [];
    for (let i = 0; i <= 240; i++) { const z = path.at(i / 240); zs.push(z); ws.push(F.f(z)); }
    const gap = p.claim ? Math.max(...ws.map((w) => Math.abs(CLAIMS[p.claim[0]](w, p.claim[1], p.claim[2])))) : 0;
    return { F, path, zs, ws, gap };
  });
}
const curveImage = defScene({
  id: 'curve-image', title: 'Move z along a curve: w = f(z) traces the image', duration: 8, panels: 2,
  beats: [[0, 'the curve in the z-plane'], [1, 'move z along it: w = f(z) moves too'], [5.5, 'the track of w'], [6.5, 'the curve the image lies on']],
  defaults: { map: 'rotSlide', curve: [['seg', [2, -3], [2, 3]]], claim: ['im', 0], say: 'the real axis', zname: '', marks: [] },
  presets: { rotSlide: { zname: 'x = 2' } },
  draw(g, t, p) {
    const D = curveImageData(p);
    const u = ease(ramp(t, 1, 5.5));
    const z = D.path.at(u), w = D.F.f(z);
    g.panel(0, 2, fit([...D.zs, [0, 0]], 1.3, 0.6), 'z').axes();
    g.path(D.zs, { color: 'input', width: 1.6, alpha: 0.5 });
    g.path(upTo(D.zs, u), { color: 'input', width: 3.2 });
    for (const m of p.marks) g.dot(m, { color: 'text', r: 3 });
    g.dot(z, { color: 'input', r: 5 });
    g.label(z, `z = ${cnum(z)}`, { color: 'input', size: 11 });
    if (p.zname) g.note(0, 1, p.zname, { color: 'text' });
    const fr = fit([...D.ws, [0, 0]], 1.3, 0.6);
    g.panel(1, 2, fr, `w = ${D.F.tex}`).axes();
    const a = seg(t, 6.5, 7.3);
    if (a > 0 && p.claim) {
      const [kind, v, k] = p.claim;
      const o = { color: 'polar', width: 5, alpha: 0.35 * a };
      const R = fr.r * 3;
      if (kind === 're') g.line([v, fr.c[1] - R], [v, fr.c[1] + R], o);
      else if (kind === 'im') g.line([fr.c[0] - R, v], [fr.c[0] + R, v], o);
      else if (kind === 'abs') g.circle([0, 0], v, o);
      else if (kind === 'arg') g.line([0, 0], polar(R, v), o);
      else if (kind === 'circle') g.circle(v, k, o);
      else if (kind === 'lin') { const d = [-v[1], v[0]], n2 = v[0] * v[0] + v[1] * v[1], b = [(v[0] * k) / n2, (v[1] * k) / n2]; g.line(sub(b, scl(d, R)), add(b, scl(d, R)), o); }
      else if (kind === 'parab') { const pts = []; for (let i = -60; i <= 60; i++) { const y = (R * i) / 60; pts.push([v - (y * y) / k, y]); } g.path(pts, o); }
      g.note(0, 1, p.say, { color: 'polar' });
    }
    for (const m of p.marks) g.dot(D.F.f(m), { color: 'text', r: 3 });
    g.path(upTo(D.ws, u), { color: 'output', width: 3 });
    g.dot(w, { color: 'output', r: 5 });
    g.label(w, `w = ${cnum(w)}`, { color: 'output', size: 11 });
  },
  focusAt(t, p) { const D = curveImageData(p); return { at: D.path.at(ease(ramp(t, 1, 5.5))), r: fit(D.zs, 1.3, 0.6).r * 0.6, panel: 0 }; },
});

// ---------------------------------------------------------------- approach
// A quotient Q(h) near h = 0 (z0 is the base point of a difference quotient). Paths into 0, by name.
const X = (h) => h[0];
export const QUOT = {
  // (f(z + h) − f(z))/h for f(z) = z² + z: 2z + 1 + h
  dqPoly: { q: (h, z0) => add(add(scl(z0, 2), [1, 0]), h), tex: '((z + h)² + (z + h) − z² − z)/h' },
  // for f(z) = |z|²: z̄ + z h̄/h + h̄
  dqAbs2: { q: (h, z0) => add(add(conj(z0), mul(z0, div(conj(h), h))), conj(h)), tex: '(|z + h|² − |z|²)/h' },
  // for f(z) = Re z: Re h / h
  dqRe: { q: (h) => div([X(h), 0], h), tex: '(Re(z + h) − Re z)/h = Re h / h' },
  // (x² − y² + 2ixy)/(x² + y²) = z²/|z|²
  zOverConj: { q: (h) => scl(mul(h, h), 1 / (h[0] * h[0] + h[1] * h[1])), tex: '(x² − y² + 2ixy)/(x² + y²)' },
  // (Re(1 + z) − 1)/z = x/z
  // z̄/z
  conjOverZ: { q: (h) => div(conj(h), h), tex: 'z̄/z' },
  xOverZ: { q: (h) => div([X(h), 0], h), tex: '(Re(1 + z) − 1)/z = x/z' },
};
export const WAYS = {
  real: { at: (s) => [s, 0], name: 'along the real axis' },
  imag: { at: (s) => [0, s], name: 'along the imaginary axis' },
  diag: { at: (s) => [s * Math.SQRT1_2, s * Math.SQRT1_2], name: 'along y = x' },
  parab: { at: (s) => [s, s * s], name: 'along y = x²' },
  slope2: { at: (s) => [s / Math.sqrt(5), (2 * s) / Math.sqrt(5)], name: 'along y = 2x' },
  spiral: { at: (s) => polar(s, 6 * s + 0.9), name: 'along a spiral' },
};
// The value at the end of a path: Q at a very small step.
export const approachLimit = (p, way) => QUOT[p.q].q(WAYS[way].at(1e-7), p.z0);
const WCOL = ['input', 'polar', 'cart'];
const approach = defScene({
  id: 'approach', title: 'Come in along a path: where does the value go?', duration: 8, panels: 2,
  beats: [[0, 'come in to the point along one path'], [2.2, 'a second path'], [4.4, 'a third path'], [6.4, 'compare where the values end']],
  defaults: { q: 'dqRe', z0: [0, 0], ways: ['real', 'imag'], lims: [[1, 0], [0, 0]], hname: 'h' },
  presets: { re: {}, },
  draw(g, t, p) {
    const Q = QUOT[p.q];
    if (!Q) throw new Error(`no quotient "${p.q}"`);
    const R = 1;
    const n = p.ways.length;
    const prog = p.ways.map((_, i) => ease(ramp(t, 2.2 * i, 2.2 * i + 2)));
    const tracks = p.ways.map((w) => { const W = WAYS[w]; const hs = [], qs = []; for (let i = 0; i <= 120; i++) { const s = R * (1 - i / 120) + 1e-6; const h = W.at(s); hs.push(h); qs.push(Q.q(h, p.z0)); } return { W, hs, qs }; });
    g.panel(0, 2, { c: [0, 0], r: R * 1.25 }, `${p.hname} → 0`).axes();
    tracks.forEach((T, i) => {
      if (prog[i] <= 0) return;
      g.path(upTo(T.hs, prog[i]), { color: WCOL[i], width: 2.6, arrow: prog[i] < 1 });
      g.label(T.hs[20], T.W.name, { color: WCOL[i], size: 11 });
    });
    g.dot([0, 0], { color: 'text', r: 4 });
    g.note(0, 1, Q.tex, { color: 'text', size: 11 });
    const allq = tracks.flatMap((T) => T.qs);
    g.panel(1, 2, fit([...allq, ...p.lims], 1.35, 0.4), 'the value').axes();
    tracks.forEach((T, i) => {
      if (prog[i] <= 0) return;
      const cut = upTo(T.qs, prog[i]);
      g.path(cut, { color: WCOL[i], width: 2.6 });
      g.dot(cut[cut.length - 1], { color: WCOL[i], r: 5 });
      if (prog[i] >= 1) { g.ring(p.lims[i], { color: WCOL[i], r: 9 }); if (!p.lims.slice(0, i).some((l) => abs(sub(l, p.lims[i])) < 1e-9)) g.label(p.lims[i], `→ ${cnum(p.lims[i])}`, { color: WCOL[i], size: 12, dy: -10 - 14 * i }); }
    });
    if (t >= 6.4 || (n < 3 && t >= 2.2 * n)) {
      const same = p.lims.every((l) => abs(sub(l, p.lims[0])) < 1e-9);
      g.note(0, 1, same ? `every path ends at ${cnum(p.lims[0])}` : 'different paths, different ends: no limit', { color: same ? 'output' : 'bad' });
    }
  },
});

export const SCENES = [curveImage, approach];
