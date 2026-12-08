// js/motion/scenes/integrals.js — Chapter 6: paths, integrals as walks, ML, loops, Cauchy's formula, Liouville.
import { defScene } from '../scene.js';
import { TAU, seg, ramp, ease, lerp, clamp, add, sub, mul, div, scl, conj, abs, arg, polar, cexp, mix, sample, num, cnum, memo, fit } from '../util.js';

const PI = Math.PI;

// ---------------------------------------------------------------- param: a point moves along γ(t)
const param = defScene({
  id: 'param', title: 'A curve is a moving point γ(t)', duration: 7,
  beats: [[0, 'the start point γ(a)'], [0.8, 't runs: the point moves'], [5, 'the end point γ(b)'], [5.6, 'closed? which way round? how long?']],
  defaults: { kind: 'circle', c: [0.5, 0.3], r: 1.5, a0: 0, a1: TAU, z0: [-1.5, -0.8], z1: [1.8, 1.2], bad: null },
  presets: {
    circle: {},
    clockwise: { a0: 0, a1: -TAU },
    arc: { a0: 0, a1: PI },
    twice: { a0: 0, a1: 2 * TAU },
    // γ(t) = 1 − e^(it) = 1 + e^(i(t + π)): the minus sign is absorbed into the angle.
    shifted: { c: [1, 0], r: 1, a0: PI, a1: 3 * PI },
    segment: { kind: 'segment' },
    // |z − 1| = 2 with the singular points of 1/(z² + 4)... here ±2i-style test: one inside, one outside.
    inside: { c: [1, 0], r: 2, bad: [[0, 0], [0, 2.4], [3.4, 0.4]] },
  },
  at(u, p) { return p.kind === 'segment' ? mix(p.z0, p.z1, u) : add(p.c, polar(p.r, lerp(p.a0, p.a1, u))); },
  vel(u, p) { return p.kind === 'segment' ? sub(p.z1, p.z0) : scl(polar(p.r, lerp(p.a0, p.a1, u) + PI / 2), p.a1 - p.a0); },
  length(p) { return p.kind === 'segment' ? abs(sub(p.z1, p.z0)) : p.r * Math.abs(p.a1 - p.a0); },
  frameOf(p) {
    if (p.kind === 'segment') return { c: mix(p.z0, p.z1, 0.5), r: abs(sub(p.z1, p.z0)) * 0.75 };
    const far = p.bad ? Math.max(...p.bad.map((b) => abs(sub(b, p.c)))) : 0;
    return { c: p.c, r: Math.max(p.r * 1.45, far * 1.15) };
  },
  draw(g, t, p) {
    const u = ease(ramp(t, 0.8, 5));
    g.frame(this.frameOf(p)).axes();
    const full = sample((s) => this.at(s, p), 0, 1, 160);
    g.path(full, { color: 'seam', width: 1.3, dash: [3, 4] });
    if (p.kind !== 'segment') { g.cross(p.c, { color: 'seam', size: 4, width: 1.6 }); g.line(p.c, this.at(u, p), { color: 'polar', width: 1.4, alpha: 0.7 }); g.label(mix(p.c, this.at(u, p), 0.5), `r = ${num(p.r)}`, { color: 'polar', size: 11 }); }
    const n = Math.max(2, Math.round(160 * u));
    for (let i = 0; i < n; i++) g.path([this.at((u * i) / n, p), this.at((u * (i + 1)) / n, p)], { color: 'input', width: 3, alpha: 0.35 + 0.65 * (i / n) });
    const z = this.at(u, p);
    if (u > 0 && u < 1) { const v = this.vel(u, p); g.arrow(z, add(z, scl(v, (0.45 * this.frameOf(p).r) / Math.max(abs(v), 1e-9))), { color: 'output', width: 2.2 }); }
    g.dot(this.at(0, p), { color: 'input', r: 4, alpha: 0.6 });
    g.label(this.at(0, p), 'γ(a)', { color: 'input', dy: 16 });
    g.dot(z, { color: 'input', r: 5.5 });
    if (p.bad) for (const b of p.bad) { const inside = abs(sub(b, p.c)) < p.r; g.cross(b, { color: inside ? 'bad' : 'seam' }); if (t >= 5.6) g.label(b, inside ? 'inside' : 'outside', { color: inside ? 'bad' : 'muted', size: 11 }); }
    g.bar(0, 0.985, 0.999 * u, { color: 'input', th: 4 });
    if (t >= 5.6) {
      const closed = abs(sub(this.at(1, p), this.at(0, p))) < 1e-9;
      const turns = p.kind === 'segment' ? 0 : (p.a1 - p.a0) / TAU;
      g.note(0, 0, closed ? `closed · ${turns > 0 ? 'counterclockwise' : 'clockwise'}${Math.abs(turns) > 1 ? ` · ${num(Math.abs(turns), 1)} times round` : ''}` : 'not closed: the ends differ', { color: 'text' });
      g.note(0, 0.1, `length ${num(this.length(p))}`, { color: 'output' });
    } else g.note(0, 0, `length so far ${num(this.length(p) * u)}`, { color: 'output' });
  },
  focusAt(t, p) { return { at: this.at(ease(ramp(t, 0.8, 5)), p), r: this.frameOf(p).r * 0.6 }; },
});

// ---------------------------------------------------------------- tintegral: ∫ f(t) dt, and its two shadows
const TF = {
  eit: { f: (t) => polar(1, t), a: 0, b: PI / 2, name: 'e^(it)', exact: [1, 1] },
  poly: { f: (t) => [1 - t * t, 2 * t], a: 0, b: 1, name: '(1 + it)²', exact: [2 / 3, 1] },
  // (t + i)² = t² − 1 + 2it on [0, 2]: 2/3 + 4i.
  poly2: { f: (t) => [t * t - 1, 2 * t], a: 0, b: 2, name: '(t + i)²', exact: [2 / 3, 4] },
  e2it: { f: (t) => polar(1, 2 * t), a: 0, b: PI / 2, name: 'e^(2it)', exact: [0, 1] },
  // e^(it) on [0, π]: 0 + 2i.
  eitPi: { f: (t) => polar(1, t), a: 0, b: PI, name: 'e^(it)', exact: [0, 2] },
  // (t − i)³ = t³ − 3t + i(1 − 3t²) on [0, 1]: −5/4 + 0i.
  cubeMinusI: { f: (t) => [t * t * t - 3 * t, 1 - 3 * t * t], a: 0, b: 1, name: '(t − i)³', exact: [-5 / 4, 0] },
  // (t + 2i)³ = t³ − 12t + i(6t² − 8) on [0, 1]: −23/4 − 6i.
  cubePlus2I: { f: (t) => [t * t * t - 12 * t, 6 * t * t - 8], a: 0, b: 1, name: '(t + 2i)³', exact: [-23 / 4, -6] },
  // (3t − i)² = 9t² − 1 − 6it on [0, 1]: 2 − 3i.
  sq3tMinusI: { f: (t) => [9 * t * t - 1, -6 * t], a: 0, b: 1, name: '(3t − i)²', exact: [2, -3] },
};
export const T_INTEGRANDS = TF;
const tintegral = defScene({
  id: 'tintegral', title: 'Integrate f(t) = u + iv: two real integrals', duration: 8, panels: 2,
  beats: [[0, 'the value f(t) at the start'], [0.8, 'each small step of the total points along f(t)'], [5.5, 'the total'], [6.2, 'its two shadows are ∫u dt and ∫v dt']],
  defaults: { kind: 'eit' },
  presets: { eit: {}, poly: { kind: 'poly' }, poly2: { kind: 'poly2' }, e2it: { kind: 'e2it' }, eitPi: { kind: 'eitPi' }, cubeMinusI: { kind: 'cubeMinusI' }, cubePlus2I: { kind: 'cubePlus2I' }, sq3tMinusI: { kind: 'sq3tMinusI' } },
  total(u, p) {
    const F = TF[p.kind] || TF.eit;
    const n = 200;
    const pts = [[0, 0]];
    let s = [0, 0];
    const dt = (F.b - F.a) / n;
    for (let i = 0; i < n; i++) { s = add(s, scl(F.f(F.a + (i + 0.5) * dt), dt)); pts.push(s); }
    const k = clamp(u, 0, 1) * n;
    const i = Math.floor(k);
    return { pts, cut: [...pts.slice(0, i + 1), ...(i < n ? [mix(pts[i], pts[i + 1], k - i)] : [])] };
  },
  draw(g, t, p) {
    const F = TF[p.kind] || TF.eit;
    const u = ease(ramp(t, 0.8, 5.5));
    const tt = lerp(F.a, F.b, u);
    const vals = sample(F.f, F.a, F.b, 80);
    const m = Math.max(...vals.map(abs));
    g.panel(0, 2, { c: [0, 0], r: m * 1.25 }, `f(t) = ${F.name}`).axes();
    g.path(vals, { color: 'seam', width: 1.4, dash: [3, 4] });
    g.path(sample(F.f, F.a, tt, 60), { color: 'cart', width: 2.4 });
    const f = F.f(tt);
    g.arrow([0, 0], f, { color: 'cart', width: 2.6 });
    g.line([0, 0], [f[0], 0], { color: 'polar', width: 3, alpha: 0.7 }).line([f[0], 0], f, { color: 'input', width: 3, alpha: 0.7 });
    g.note(0, 1, `t = ${num(tt)}:  u = ${num(f[0])}, v = ${num(f[1])}`, { color: 'text' });
    const { pts, cut } = this.total(u, p);
    const xs = pts.map((z) => z[0]), ys = pts.map((z) => z[1]);
    const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    g.panel(1, 2, { c, r: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.7 + 0.1 }, 'the total so far').axes();
    const end = cut[cut.length - 1];
    g.path(cut, { color: 'output', width: 2.6 });
    if (u < 1) g.arrow(end, add(end, scl(f, (0.3 * m) / Math.max(abs(f), 1e-9) * 0.5)), { color: 'cart', width: 2 });
    const sh = ease(ramp(t, 6.2, 7.2));
    const show = Math.max(sh, 0.35);
    g.line([0, 0], [end[0], 0], { color: 'polar', width: 5, alpha: show }).line([0, 0], [0, end[1]], { color: 'input', width: 5, alpha: show });
    g.line(end, [end[0], 0], { color: 'polar', dash: [3, 3], width: 1 }).line(end, [0, end[1]], { color: 'input', dash: [3, 3], width: 1 });
    g.dot(end, { color: 'output', r: 5 });
    g.note(0, 1, t >= 5.5 ? `∫u dt + i∫v dt = ${cnum(end)}` : `total = ${cnum(end)}`, { color: 'output' });
  },
});

// ---------------------------------------------------------------- contour-sum: ∫ f dz is a sum of small arrows f(c)Δz
const CF = {
  inv: { f: (z) => div([1, 0], z), path: (s) => polar(1, TAU * s), name: '1/z', exact: [0, TAU], fr: [[0, 0], 1.5], wr: [[0, PI], 4.2] },
  z: { f: (z) => z, path: (s) => polar(1, TAU * s), name: 'z', exact: [0, 0], fr: [[0, 0], 1.5], wr: [[-0.5, 0], 0.9] },
  conj: { f: conj, path: (s) => polar(1, TAU * s), name: 'z̄', exact: [0, TAU], fr: [[0, 0], 1.5], wr: [[0, PI], 4.2] },
  sqSeg: { f: (z) => mul(z, z), path: (s) => [s, s], name: 'z²', exact: div(mul([1, 1], mul([1, 1], [1, 1])), [3, 0]), fr: [[0.5, 0.5], 0.85], wr: [[-0.33, 0.33], 0.6] },
  // ∫ z̄ dz along the segment from 0 to 1 + i: z = (1 + i)t, dz = (1 + i)dt, so ∫ (1 − i)(1 + i) t dt = 1.
  conjSeg: { f: conj, path: (s) => [s, s], name: 'z̄', exact: [1, 0], fr: [[0.5, 0.5], 0.85], wr: [[0.5, 0], 0.75] },
  // ∫ dz/(z − 1) around |z − 1| = 2.
  invShift: { f: (z) => div([1, 0], sub(z, [1, 0])), path: (s) => add([1, 0], polar(2, TAU * s)), name: '1/(z − 1)', exact: [0, TAU], fr: [[1, 0], 2.8], wr: [[0, PI], 4.2] },
  // ∫ e^z dz over the upper half of the unit circle from 1 to −1: e^(−1) − e.
  expArc: { f: cexp, path: (s) => polar(1, PI * s), name: 'e^z', exact: [Math.exp(-1) - Math.E, 0], fr: [[0, 0.4], 1.4], wr: [[-1.2, 0.6], 1.7] },
};
function riemannWalk(F, n) {
  const pts = [[0, 0]];
  let s = [0, 0];
  for (let k = 0; k < n; k++) {
    const a = F.path(k / n), b = F.path((k + 1) / n);
    s = add(s, mul(F.f(F.path((k + 0.5) / n)), sub(b, a)));
    pts.push(s);
  }
  return pts;
}
const contourSum = defScene({
  id: 'contour-sum', title: 'A contour integral is a sum of small arrows', duration: 9, panels: 2,
  beats: [[0, 'cut the path into small steps Δz'], [1, 'each step is turned and stretched by f, then added'], [6, 'the total'], [6.8, 'finer steps: the same total']],
  defaults: { kind: 'inv', n: 24 },
  presets: { inv: {}, z: { kind: 'z' }, conj: { kind: 'conj' }, sqSeg: { kind: 'sqSeg', n: 16 }, conjSeg: { kind: 'conjSeg', n: 16 }, invShift: { kind: 'invShift' }, expArc: { kind: 'expArc', n: 18 } },
  draw(g, t, p) {
    const F = CF[p.kind] || CF.inv;
    const fine = t >= 6.8;
    const n = fine ? Math.round(p.n * Math.pow(2, 2 * ease(ramp(t, 6.8, 8.6)))) : p.n;
    const prog = fine ? n : n * ramp(t, 1, 6);
    const k = Math.min(n - 1, Math.floor(prog));
    g.panel(0, 2, { c: F.fr[0], r: F.fr[1] }, 'z').axes();
    g.path(sample(F.path, 0, 1, 160), { color: 'seam', width: 1.2 });
    for (let i = 0; i < n; i++) {
      const a = F.path(i / n), b = F.path((i + 1) / n);
      const done = i < prog;
      g.path([a, b], { color: done ? 'input' : 'seam', width: done ? 3 : 2, alpha: done ? 0.45 + 0.4 * (i % 2) : 0.5 });
      if (n <= 32) g.dot(a, { color: 'seam', r: 1.8, halo: false });
    }
    if (!fine && t >= 1 && prog < n) {
      const a = F.path(k / n), b = F.path((k + 1) / n), c = F.path((k + 0.5) / n);
      g.arrow(a, b, { color: 'input', width: 3.4 });
      g.dot(c, { color: 'cart', r: 3 });
      g.label(c, 'Δz', { color: 'input' });
    }
    if (/inv|Shift/.test(p.kind)) g.cross(p.kind === 'invShift' ? [1, 0] : [0, 0]);
    g.note(0, 1, `f(z) = ${F.name},  ${n} steps`, { color: 'text' });
    g.panel(1, 2, { c: F.wr[0], r: F.wr[1] }, 'sum of f(z)Δz').axes();
    const pts = riemannWalk(F, n);
    const upto = Math.min(n, Math.floor(prog));
    if (n <= 40) for (let i = 0; i < upto; i++) g.arrow(pts[i], pts[i + 1], { color: 'output', width: 2, head: 6, alpha: 0.55 + 0.4 * (i % 2) });
    else g.path(pts.slice(0, upto + 1), { color: 'output', width: 2.4 });
    let end = pts[upto];
    if (!fine && upto < n) { end = mix(pts[upto], pts[upto + 1], ease(prog - upto)); g.arrow(pts[upto], end, { color: 'output', width: 3, head: 7 }); }
    g.dot([0, 0], { color: 'seam', r: 3 });
    g.dot(end, { color: 'output', r: 5 });
    if (t >= 6) g.ring(F.exact, { color: 'input', r: 9 });
    g.note(0, 1, t >= 6 ? `total ${cnum(pts[n])}   exact ${cnum(F.exact)}` : `total so far ${cnum(end)}`, { color: 'output' });
  },
  focusAt(t, p) {
    const F = CF[p.kind] || CF.inv;
    return { at: F.path(ramp(t, 1, 6)), r: F.fr[1] * 0.6, panel: 0 };
  },
});

// ---------------------------------------------------------------- ml: straighten the walk, then make every step as long as the longest
const MLF = {
  // z² + 1 on the upper half of the unit circle: |f| = 2|cos θ| ≤ 2, L = π.
  quad: { f: (z) => add(mul(z, z), [1, 0]), path: (s) => polar(1, PI * s), name: 'z² + 1', L: PI, fr: [[0, 0.4], 1.45] },
  // e^z on the segment from 0 to iπ: |e^z| = 1, L = π.
  exp: { f: cexp, path: (s) => [0, PI * s], name: 'e^z', L: PI, fr: [[0, PI / 2], 2.1] },
  // 1/(z² + 4)... on |z| = 1: |z² + 4| ≥ 3, so M = 1/3 and L = 2π.
  rational: { f: (z) => div([1, 0], add(mul(z, z), [4, 0])), path: (s) => polar(1, TAU * s), name: '1/(z² + 4)', L: TAU, fr: [[0, 0], 1.5], M: 1 / 3 },
  // e^z / z on |z| = 1: |e^z| ≤ e, so M = e and L = 2π.
  expOverZ: { f: (z) => div(cexp(z), z), path: (s) => polar(1, TAU * s), name: 'e^z / z', L: TAU, fr: [[0, 0], 1.5], M: Math.E },
};
const NML = 36;
const ml = defScene({
  id: 'ml', title: 'ML: a walk cannot end farther than its length', duration: 8, panels: 2,
  beats: [[0, 'the steps f(z)Δz of the integral'], [3, 'straighten the walk: its length is the sum of |f||Δz|'], [5, 'make every step as long as the longest: M times L'], [7, 'three lengths, in order']],
  defaults: { kind: 'quad' },
  presets: { quad: {}, exp: { kind: 'exp' }, rational: { kind: 'rational' }, expOverZ: { kind: 'expOverZ' } },
  data(p) { return memo('ml', p, () => this.compute(p)); },
  compute(p) {
    const F = MLF[p.kind] || MLF.quad;
    const steps = [];
    let M = 0;
    for (let k = 0; k < NML; k++) {
      const a = F.path(k / NML), b = F.path((k + 1) / NML);
      const fv = F.f(F.path((k + 0.5) / NML));
      steps.push({ v: mul(fv, sub(b, a)), dz: abs(sub(b, a)), f: abs(fv) });
    }
    for (let i = 0; i <= 400; i++) M = Math.max(M, abs(F.f(F.path(i / 400))));
    if (F.M) M = F.M;
    return { F, steps, M, L: F.L };
  },
  draw(g, t, p) {
    const { F, steps, M, L } = this.data(p);
    const a = ease(ramp(t, 3, 5)), b = ease(ramp(t, 5, 7));
    const prog = NML * ramp(t, 0, 2.6);
    g.panel(0, 2, { c: F.fr[0], r: F.fr[1] }, 'z').axes();
    g.path(sample(F.path, 0, 1, 120), { color: 'input', width: 2.4 });
    const k = Math.min(NML - 1, Math.floor(prog));
    const zc = F.path((k + 0.5) / NML);
    if (t < 3) { g.dot(zc, { color: 'input', r: 5 }); g.label(zc, `|f| = ${num(steps[k].f)}`, { color: 'cart' }); }
    g.note(0, 1, `f = ${F.name}:  |f| ≤ M = ${num(M)},  L = ${num(L)}`, { color: 'text' });
    const ML = M * L;
    // The original walk and its chord.
    const orig = [[0, 0]];
    let s = [0, 0];
    for (const st of steps) { s = add(s, st.v); orig.push(s); }
    g.panel(1, 2, fit([...orig, [ML, 0]], 1.12), 'the walk').axes({ ticks: false });
    const upto = Math.min(NML, Math.floor(prog) + 1);
    g.path(orig.slice(0, upto + 1), { color: 'output', width: a > 0 ? 1.4 : 2.4, alpha: a > 0 ? 0.45 : 1 });
    if (t >= 2.6) { g.arrow([0, 0], orig[NML], { color: 'output', width: 3 }); }
    if (a > 0) {
      // Each step keeps its length and turns to point right; then each length grows to M|Δz|.
      let at = [0, 0];
      for (let i = 0; i < NML; i++) {
        const st = steps[i];
        const len = lerp(abs(st.v), M * st.dz, b);
        const next = add(at, polar(len, arg(st.v) * (1 - a)));
        g.path([at, next], { color: i % 2 ? 'polar' : 'cart', width: 3.4, cap: 'butt' });
        at = next;
      }
    }
    const sumAbs = steps.reduce((x, st) => x + abs(st.v), 0);
    if (t >= 2.6) g.note(0, 0.72, `|∫ f dz| = ${num(abs(orig[NML]))}`, { color: 'output' });
    if (t >= 5) g.note(0, 0.86, `sum of |f||Δz| = ${num(sumAbs)}`, { color: 'cart' });
    if (t >= 7) g.note(0, 1, `ML = ${num(ML)}`, { color: 'polar' });
  },
});

// ---------------------------------------------------------------- deform: slide a loop without crossing a singular point
function rayDisc(th, c, r) {
  // Far intersection of the ray from 0 in direction th with the disc centre c radius r; −1 if it misses.
  const b = c[0] * Math.cos(th) + c[1] * Math.sin(th);
  const disc = b * b - (c[0] * c[0] + c[1] * c[1] - r * r);
  return disc < 0 ? -1 : b + Math.sqrt(disc);
}
function winding(loop, z) {
  let w = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = sub(loop[i], z), b = sub(loop[(i + 1) % loop.length], z);
    w += Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
  }
  return Math.round(w / TAU);
}
const deform = defScene({
  id: 'deform', title: 'Deform a loop: the integral does not change', duration: 8,
  beats: [[0, 'a loop and the singular points'], [1, 'shrink the loop without crossing a singular point'], [5.5, 'what is left of the loop'], [6.5, 'the value never changed']],
  defaults: { kind: 'around', bad: [[0.3, 0.2]], res: [1], ctr: [0.3, 0.2] },
  presets: {
    around: {},
    free: { kind: 'free', bad: [[2.6, 1.5]], ctr: [0, 0] },
    two: { kind: 'two', bad: [[-0.9, 0], [0.9, 0]], res: [1, 1], ctr: [0, 0] },
    // 1/(z² + 1) = (1/2i)(1/(z − i) − 1/(z + i)): the two residues cancel.
    twoCancel: { kind: 'two', bad: [[0, 1], [0, -1]], res: [0.5, -0.5], resI: true, ctr: [0, 0], turn: PI / 2 },
    cross: { kind: 'cross', bad: [[0.4, 0]], ctr: [0, 0] },
    oneOfTwo: { kind: 'around', bad: [[0.3, 0.2], [2.7, -1.2]], res: [1, 1], ctr: [0.3, 0.2] },
  },
  loop(t, p) {
    const u = ease(ramp(t, 1, 5.5));
    const n = 240;
    const out = [];
    for (let i = 0; i < n; i++) {
      const th = (TAU * i) / n;
      const big = 2.1 + 0.25 * Math.cos(3 * th) + 0.15 * Math.sin(2 * th);
      let r;
      if (p.kind === 'two') {
        const d = abs(sub(p.bad[0], p.ctr));
        const a = (p.turn || 0);
        const loc = th - a;
        const small = Math.max(rayDisc(loc, [d, 0], 0.32), rayDisc(loc, [-d, 0], 0.32), Math.min(d, 0.05 / Math.max(Math.abs(Math.sin(loc)), 1e-3)));
        r = lerp(big, small, u);
      } else if (p.kind === 'cross') r = 1.1;
      else r = lerp(big, p.kind === 'free' ? 0.04 : 0.32, u);
      const c = p.kind === 'cross' ? [lerp(0, 2.4, ease(ramp(t, 1, 5.5))), 0] : p.ctr;
      out.push(add(c, polar(r, th)));
    }
    return out;
  },
  draw(g, t, p) {
    g.frame({ c: p.kind === 'cross' ? [1.2, 0] : p.ctr, r: 2.9 }).axes();
    const loop = this.loop(t, p);
    if (t > 1) g.path(this.loop(0, p), { color: 'seam', width: 1.2, dash: [3, 4], close: true });
    g.path(loop, { color: 'input', width: 2.6, close: true, fill: 'input', fillAlpha: 0.1 });
    const q = Math.floor(loop.length * 0.12);
    g.path([loop[q], loop[q + 3]], { color: 'input', width: 2.6, arrow: true, head: 10 });
    let total = [0, 0];
    p.bad.forEach((b, j) => {
      const w = winding(loop, b);
      const res = (p.res || [])[j] == null ? 1 : p.res[j];
      g.cross(b, { color: w ? 'bad' : 'seam' });
      total = add(total, scl(p.resI ? mul([0, TAU], [0, -res]) : [0, TAU * res], w));
    });
    const col = abs(total) < 1e-9 ? 'input' : 'output';
    g.note(0, 0, `∮ f dz = ${cnum(total)}`, { color: col, size: 14 });
    if (p.kind === 'cross') g.note(0, 1, winding(loop, p.bad[0]) ? 'the singular point is inside' : 'the loop crossed it: the value changed', { color: winding(loop, p.bad[0]) ? 'text' : 'bad' });
    else if (t >= 5.5) g.note(0, 1, p.kind === 'free' ? 'nothing inside: the loop shrinks to a point, and the value is 0' : p.kind === 'two' ? 'one small circle around each singular point' : 'a small circle around the singular point', { color: 'text' });
  },
  focusAt(t, p) {
    if (p.kind === 'cross') return { at: [lerp(0, 2.4, ease(ramp(t, 1, 5.5))) - 0.7, 0], r: 1.6 };
    return { at: p.ctr, r: lerp(2.8, p.kind === 'two' ? 1.5 : 0.8, ease(ramp(t, 1, 5.5))) };
  },
});

// ---------------------------------------------------------------- ftc: two paths, one answer (or not, around a hole)
const FT = {
  z: { f: (z) => z, F: (z) => scl(mul(z, z), 0.5), z1: [-1, -0.5], z2: [1.5, 1], name: 'z', Fname: 'z²/2' },
  exp: { f: cexp, F: cexp, z1: [-0.5, 0], z2: [0.5, 2], name: 'e^z', Fname: 'e^z' },
  // z e^(z²): F = e^(z²)/2 (substitute u = z²).
  zexp: { f: (z) => mul(z, cexp(mul(z, z))), F: (z) => scl(cexp(mul(z, z)), 0.5), z1: [0, 0], z2: [0.9, 0.9], name: 'z e^(z²)', Fname: 'e^(z²)/2' },
  hole: { f: (z) => div([1, 0], z), F: null, z1: [1, 0], z2: [-1, 0], name: '1/z', Fname: null },
};
const ftc = defScene({
  id: 'ftc', title: 'With an antiderivative, only the endpoints matter', duration: 8, panels: 2,
  beats: [[0, 'two paths with the same ends'], [0.8, 'walk the integral along both'], [5.5, 'where each total lands'], [6.5, 'compare with F(end) − F(start)']],
  defaults: { kind: 'z' },
  presets: { z: {}, exp: { kind: 'exp' }, zexp: { kind: 'zexp' }, hole: { kind: 'hole' } },
  paths(p) {
    const F = FT[p.kind] || FT.z;
    if (p.kind === 'hole') return [(s) => polar(1, PI * s), (s) => polar(1, -PI * s)];
    const d = sub(F.z2, F.z1);
    const nrm = scl([-d[1], d[0]], 0.45);
    return [(s) => mix(F.z1, F.z2, s), (s) => add(mix(F.z1, F.z2, s), scl(nrm, Math.sin(PI * s) * (1 + 0.5 * Math.sin(TAU * s))))];
  },
  running(path, F, n = 200) {
    const pts = [[0, 0]];
    let s = [0, 0];
    for (let k = 0; k < n; k++) { s = add(s, mul(F.f(path((k + 0.5) / n)), sub(path((k + 1) / n), path(k / n)))); pts.push(s); }
    return pts;
  },
  draw(g, t, p) {
    const F = FT[p.kind] || FT.z;
    const paths = this.paths(p);
    const u = ease(ramp(t, 0.8, 5.5));
    const all = paths.flatMap((f) => sample(f, 0, 1, 40));
    const xs = all.map((z) => z[0]), ys = all.map((z) => z[1]);
    g.panel(0, 2, { c: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], r: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.68 }, 'z').axes();
    const cols = ['cart', 'polar'];
    paths.forEach((f, i) => {
      g.path(sample(f, 0, 1, 80), { color: cols[i], width: 1.3, alpha: 0.4 });
      g.path(sample((s) => f(s * u), 0, 1, 80), { color: cols[i], width: 3, arrow: u > 0.02 && u < 1 });
      g.dot(f(u), { color: cols[i], r: 5 });
    });
    if (p.kind === 'hole') g.cross([0, 0]);
    g.dot(F.z1, { color: 'text', r: 4 }).dot(F.z2, { color: 'text', r: 4 });
    g.label(F.z1, 'start', { color: 'text', dy: 16 }).label(F.z2, 'end', { color: 'text' });
    const runs = memo('ftc-runs', p, () => paths.map((f) => this.running(f, F)));
    const pts = runs.flat();
    const wx = pts.map((z) => z[0]), wy = pts.map((z) => z[1]);
    g.panel(1, 2, { c: [(Math.min(...wx) + Math.max(...wx)) / 2, (Math.min(...wy) + Math.max(...wy)) / 2], r: Math.max(Math.max(...wx) - Math.min(...wx), Math.max(...wy) - Math.min(...wy)) * 0.68 + 0.1 }, `∫ ${F.name} dz so far`).axes();
    runs.forEach((r, i) => {
      const k = u * 200;
      const cut = r.slice(0, Math.floor(k) + 1);
      g.path(cut, { color: cols[i], width: 2.6 });
      g.dot(cut[cut.length - 1], { color: cols[i], r: 5 });
    });
    g.dot([0, 0], { color: 'seam', r: 3 });
    if (t >= 5.5) {
      if (F.F) { const ans = sub(F.F(F.z2), F.F(F.z1)); g.ring(ans, { color: 'output', r: 10 }); g.note(0, 1, `both land on F(end) − F(start) = ${cnum(ans)}`, { color: 'output' }); }
      else g.note(0, 1, `the totals differ by ${cnum(sub(runs[0][200], runs[1][200]))}: the paths go round a singular point`, { color: 'bad' });
    } else g.note(0, 1, F.F ? `F = ${F.Fname}` : 'no single antiderivative around the hole', { color: 'muted' });
  },
});

// ---------------------------------------------------------------- cif-mean: the average of f round the circle is f(z₀)
const MF = {
  exp: { f: cexp, z0: [0.3, 0.2], R: 1, name: 'e^z' },
  sq: { f: (z) => add(mul(z, z), [1, 0]), z0: [0.5, 0.4], R: 0.9, name: 'z² + 1' },
  cos: { f: (z) => scl(add(cexp(mul([0, 1], z)), cexp(mul([0, -1], z))), 0.5), z0: [0, 0], R: 1.2, name: 'cos z' },
  cube: { f: (z) => mul(z, mul(z, z)), z0: [0.6, 0.3], R: 0.8, name: 'z³' },
};
const cifMean = defScene({
  id: 'cif-mean', title: 'Cauchy’s formula: the circle’s average is the centre value', duration: 8, panels: 2,
  beats: [[0, 'a circle around z₀'], [1, 'carry f around the circle'], [6, 'the average of f over the whole circle'], [7, 'it is exactly f(z₀)']],
  defaults: { kind: 'exp' },
  presets: { exp: {}, sq: { kind: 'sq' }, cos: { kind: 'cos' }, cube: { kind: 'cube' } },
  draw(g, t, p) {
    const F = MF[p.kind] || MF.exp;
    const th = TAU * ease(ramp(t, 1, 6));
    const zOf = (a) => add(F.z0, polar(F.R, a));
    g.panel(0, 2, { c: F.z0, r: F.R * 1.5 }, 'z').axes();
    g.circle(F.z0, F.R, { color: 'seam', width: 1.3, dash: [3, 4] });
    g.arc(F.z0, F.R, 0, th, { color: 'input', width: 3 });
    g.line(F.z0, zOf(th), { color: 'polar', width: 1.4, alpha: 0.7 });
    g.dot(zOf(th), { color: 'input', r: 5 });
    g.dot(F.z0, { color: 'output', r: 4.5 });
    g.label(F.z0, 'z₀', { color: 'output', dy: 16 });
    const img = sample((a) => F.f(zOf(a)), 0, TAU, 160);
    const w0 = F.f(F.z0);
    const m = Math.max(...img.map((w) => abs(sub(w, w0))));
    g.panel(1, 2, { c: w0, r: m * 1.3 }, `w = ${F.name}`).axes();
    g.path(img, { color: 'seam', width: 1.2, dash: [3, 4] });
    g.path(sample((a) => F.f(zOf(a)), 0, th, 160), { color: 'cart', width: 2.6 });
    // The average of f over the part of the circle swept so far.
    const n = 240;
    const trail = [];
    let s = [0, 0];
    for (let i = 1; i <= n; i++) {
      const a = (th * (i - 0.5)) / n;
      s = add(s, F.f(zOf(a)));
      if (i % 4 === 0) trail.push(scl(s, 1 / i));
    }
    const mean = th > 0 ? scl(s, 1 / n) : F.f(zOf(0));
    g.path(trail, { color: 'output', width: 1.6, alpha: 0.6 });
    g.line(mean, F.f(zOf(th)), { color: 'cart', width: 1, alpha: 0.5 });
    g.dot(F.f(zOf(th)), { color: 'cart', r: 4.5 });
    g.ring(w0, { color: 'output', r: 9, alpha: 0.4 + 0.6 * ramp(t, 6, 7) });
    g.dot(mean, { color: 'output', r: 5 });
    if (t >= 7) {
      const max = Math.max(...img.map(abs));
      g.note(0, 1, `average = f(z₀) = ${cnum(w0)};  |f(z₀)| = ${num(abs(w0))} ≤ max on the circle ${num(max)}`, { color: 'output' });
    } else g.note(0, 1, `average so far ${cnum(mean)}`, { color: 'output' });
  },
  focusAt(t, p) {
    const F = MF[p.kind] || MF.exp;
    return { at: F.f(F.z0), r: 0.6 * F.R * Math.max(1, abs(F.f(F.z0))), panel: 1 };
  },
});

// ---------------------------------------------------------------- liouville: |f′(z₀)| ≤ M/R, and R can be as large as you like
const LV = {
  bounded: { M: () => 1, name: 'any entire f with |f| ≤ 1', note: 'M stays 1' },
  sin: { M: (R) => Math.sinh(R), name: 'sin z', note: 'max |sin z| on the circle is sinh R' },
  square: { M: (R) => R * R, name: 'z²', note: 'max |z²| on the circle is R²' },
};
const liouville = defScene({
  id: 'liouville', title: 'Liouville: the bound M/R is squeezed to 0', duration: 8, panels: 2,
  beats: [[0, 'Cauchy’s inequality on a circle of radius R'], [1, 'let R grow: an entire function allows any R'], [6, 'the bound M/R'], [7, 'squeezed to 0: f′ = 0 everywhere, so f is constant']],
  defaults: { kind: 'bounded' },
  presets: { bounded: {}, sin: { kind: 'sin' }, square: { kind: 'square' } },
  R(t) { return 0.5 * Math.pow(12, ease(ramp(t, 1, 6))); },
  draw(g, t, p) {
    const F = LV[p.kind] || LV.bounded;
    const R = this.R(t);
    g.panel(0, 2, { c: [0, 0], r: 6.6 }, 'z').axes();
    g.circle([0, 0], R, { color: 'input', width: 2.6, fill: true, fillAlpha: 0.08 });
    g.line([0, 0], polar(R, 0.6), { color: 'polar', width: 2 });
    g.label(polar(R / 2, 0.6), `R = ${num(R, 1)}`, { color: 'polar' });
    g.dot([0, 0], { color: 'output', r: 4.5 });
    g.label([0, 0], 'z₀', { color: 'output', dy: 16 });
    g.note(0, 1, F.name, { color: 'text' });
    const bound = (r) => F.M(r) / r;
    const top = p.kind === 'bounded' ? 2.2 : Math.min(bound(6), 34);
    g.panel(1, 2, { x: [0, 6.2], y: [0, top] }, 'the bound M/R on |f′(z₀)|').axes({ imag: false });
    g.graph(bound, 0.5, 6, { color: 'seam', width: 1.3, dash: [3, 4] });
    g.graph(bound, 0.5, Math.max(0.5001, R), { color: 'output', width: 3 });
    g.line([R, 0], [R, bound(R)], { color: 'polar', width: 1.4, dash: [3, 3] });
    g.dot([R, bound(R)], { color: 'output', r: 5 });
    g.label([R, bound(R)], `M/R = ${num(bound(R), 2)}`, { color: 'output' });
    if (t >= 7) g.note(1, 0.08, p.kind === 'bounded' ? '|f′(z₀)| ≤ M/R → 0' : 'not bounded: M grows too, no squeeze', { color: p.kind === 'bounded' ? 'input' : 'bad' });
    else g.note(1, 0.08, F.note, { color: 'muted' });
  },
});

export const SCENES = [param, tintegral, contourSum, ml, deform, ftc, cifMean, liouville];
