// js/motion/scenes/steps-series.js — step pictures for sequences, series and power series, drawn from the step's own
// terms: the terms of a named sequence and an ε-disk (seq-terms), the ratio or root test number against n beside the
// disk it decides (ratio-test), and distances from a centre compared with a radius (disc-points).
// Why these pictures: docs/research/step-pictures.md.
import { defScene } from '../scene.js';
import { seg, ramp, lerp, add, sub, div, scl, abs, polar, mix, num, cnum, memo, fit } from '../util.js';
import { lfact } from './steps-lib.js';

const PI = Math.PI;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub10 = (n) => String(n).split('').map((d) => SUB[+d]).join('');

// ---------------------------------------------------------------- the sequences of the course problems
// z(n, p) is the n-th term; lim is its limit, or null; clusters are the points a divergent bounded sequence keeps visiting.
export const SEQ = {
  // 1 + 2^(−n) + i/n → 1
  rev1: { z: (n) => [1 + Math.pow(2, -n), 1 / n], tex: '1 + 2⁻ⁿ + i/n', lim: [1, 0], n0: 1 },
  // e^(πin) = (−1)ⁿ: no limit
  flip: { z: (n) => [n % 2 ? -1 : 1, 0], tex: 'e^(πin) = (−1)ⁿ', lim: null, clusters: [[-1, 0], [1, 0]], n0: 1 },
  // e^(πi/n) → 1
  eOverN: { z: (n) => polar(1, PI / n), tex: 'e^(πi/n)', lim: [1, 0], n0: 1 },
  // 2in/(n − 2 + i) → 2i (the terms of a series: they do not tend to 0)
  ser1: { z: (n) => div([0, 2 * n], [n - 2, 1]), tex: '2in/(n − 2 + i)', lim: [0, 2], n0: 0 },
  // (√n + i(n + 1))/n → i
  rootOverN: { z: (n) => [1 / Math.sqrt(n), 1 + 1 / n], tex: '(√n + i(n + 1))/n', lim: [0, 1], n0: 1 },
  // zⁿ for the point z of the preset: → 0 when |z| < 1
  power: { z: (n, p) => polar(Math.pow(abs(p.z), n), Math.atan2(p.z[1], p.z[0]) * n), tex: 'zⁿ', lim: [0, 0], n0: 1 },
  // (n² + i2ⁿ)/2ⁿ → i
  n2Over2n: { z: (n) => [n * n * Math.pow(2, -n), 1], tex: '(n² + i2ⁿ)/2ⁿ', lim: [0, 1], n0: 1 },
  // ((1 + i)/√2)ⁿ = e^(inπ/4): cycles through the eight 8th roots of unity
  eighth: { z: (n) => polar(1, (PI / 4) * (n % 8)), tex: '((1 + i)/√2)ⁿ', lim: null, clusters: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => polar(1, (PI / 4) * k)), n0: 1 },
  // (n + i)/n → 1
  nPlusI: { z: (n) => [1, 1 / n], tex: '(n + i)/n', lim: [1, 0], n0: 1 },
  // the iterates of z ↦ z² from the point z of the preset: |z_k| = |z₀|^(2^k)
  squaring: { z: (n, p) => polar(Math.pow(abs(p.z), Math.pow(2, n)), Math.atan2(p.z[1], p.z[0]) * Math.pow(2, n)), tex: 'z ↦ z², from z₀', lim: [0, 0], n0: 0 },
  // the same iterates from a point outside the unit circle: they run off
  squaringOut: { z: (n, p) => polar(Math.pow(abs(p.z), Math.pow(2, n)), Math.atan2(p.z[1], p.z[0]) * Math.pow(2, n)), tex: 'z ↦ z², from z₀', lim: null, n0: 0 },
  // the same iterates from a point on the unit circle: they stay on it
  squaringOn: { z: (n, p) => polar(1, Math.atan2(p.z[1], p.z[0]) * Math.pow(2, n)), tex: 'z ↦ z², from z₀ with |z₀| = 1', lim: null, n0: 0, note: 'every term stays on the unit circle: |z_k| = 1' },
  // the orbit of 0 under z ↦ z² + 2: 0, 2, 6, 38, …
  orbitP2: { z: (n) => { let z = 0; for (let i = 0; i < n && z < 1e150; i++) z = z * z + 2; return [z, 0]; }, tex: 'orbit of 0 under z² + 2', lim: null, n0: 0 },
  // the orbit of 0 under z ↦ z² − 2: 0, −2, 2, 2, 2, …
  orbitM2: { z: (n) => [n === 0 ? 0 : n === 1 ? -2 : 2, 0], tex: 'orbit of 0 under z² − 2', lim: [2, 0], n0: 0 },
  // the partial sums of Σ (1/(n + 1 + i) − 1/(n + i)): S_N = 1/(N + 1 + i) + i → i
  telescope: { z: (n) => add(div([1, 0], [n + 1, 1]), [0, 1]), tex: 'S_N = i + 1/(N + 1 + i)', lim: [0, 1], n0: 0 },
};

export function seqData(p) {
  return memo('seq-terms', p, () => {
    const S = SEQ[p.seq];
    if (!S) throw new Error(`no sequence "${p.seq}"`);
    const terms = [];
    for (let n = S.n0; n < S.n0 + 400; n++) terms.push(S.z(n, p));
    // The first index from which every computed term stays within eps of the limit.
    const firstN = (eps) => {
      if (!S.lim) return null;
      let N = 0;
      for (let i = 0; i < terms.length; i++) if (!(abs(sub(terms[i], S.lim)) < eps)) N = i + 1;
      return N < terms.length ? N : null;
    };
    return { S, terms, firstN };
  });
}

const seqTerms = defScene({
  id: 'seq-terms', title: 'The terms of a sequence, one at a time', duration: 8,
  beats: [[0, 'the first terms, one at a time'], [3, 'the shadows of the terms on the two axes'], [4.6, 'an ε-disk: do the terms stay inside?'], [6.2, 'a smaller ε']],
  defaults: { seq: 'rev1', z: [0.6, 0.6], eps: 0.3, show: 12, zero: false, mirror: false },
  presets: { rev1: {}, flip: { seq: 'flip', show: 8 }, eOverN: { seq: 'eOverN' } },
  draw(g, t, p) {
    const D = seqData(p);
    const { S, terms } = D;
    const shown = terms.slice(0, p.show).filter((z) => Number.isFinite(z[0]) && Number.isFinite(z[1]) && abs(z) < 1e3);
    const frame = fit([...shown, ...(p.mirror ? shown.map((z) => [z[0], -z[1]]) : []), [0, 0], ...(S.lim ? [S.lim] : [])], 1.3, 0.6);
    g.frame(frame).axes();
    const count = Math.min(shown.length, Math.floor(1 + ramp(t, 0, 2.8) * (shown.length - 1) + 1e-9));
    const eps = t >= 6.2 ? lerp(p.eps, p.eps / 2, seg(t, 6.2, 7)) : p.eps;
    const N = S.lim && t >= 4.6 ? D.firstN(eps) : null;
    if (p.mirror) g.line([frame.c[0] - frame.r * 2, 0], [frame.c[0] + frame.r * 2, 0], { color: 'seam', width: 1.6, dash: [5, 4] });
    g.path(shown.slice(0, count), { color: 'seam', width: 1, alpha: 0.7 });
    for (let i = 0; i < count; i++) {
      const z = shown[i];
      const inTail = N != null && i >= N;
      g.dot(z, { color: inTail ? 'output' : 'input', r: i === count - 1 && t < 3 ? 5 : 3.6 });
      if (p.mirror) g.dot([z[0], -z[1]], { color: 'polar', r: 3.2 });
      if (i < 4 && !(t >= 4.6 && S.lim && abs(sub(z, S.lim)) < eps * 1.2)) g.label(z, `z${sub10(i + S.n0)}`, { color: 'input', size: 11 });
    }
    // Shadows: x_n on the real axis, y_n on the imaginary axis.
    const sh = seg(t, 3, 3.8);
    if (sh > 0) {
      for (let i = 0; i < count; i++) {
        const z = shown[i];
        g.dot([z[0], 0], { color: 'polar', r: 2.6, alpha: sh, halo: false });
        g.dot([0, z[1]], { color: 'cart', r: 2.6, alpha: sh, halo: false });
      }
      const z = shown[Math.min(count - 1, 1)];
      g.line(z, [z[0], 0], { color: 'polar', width: 1, dash: [3, 3], alpha: sh }).line(z, [0, z[1]], { color: 'cart', width: 1, dash: [3, 3], alpha: sh });
      if (t < 4.6) g.note(0, 1, 'on the real axis: the real parts.  On the imaginary axis: the imaginary parts.', { color: 'text', size: 11 });
    }
    g.note(0, 0, `zₙ = ${S.tex}`, { color: 'text' });
    if (t >= 4.6) {
      const a = seg(t, 4.6, 5.2);
      if (S.lim) {
        g.circle(S.lim, eps, { color: 'output', width: 2, fill: 'output', fillAlpha: 0.1 * a, alpha: a });
        g.dot(S.lim, { color: 'output', r: 3 });
        g.label(S.lim, `limit ${cnum(S.lim)}`, { color: 'output', dy: 18 });
        if (p.mirror) { g.circle([S.lim[0], -S.lim[1]], eps, { color: 'polar', width: 2, alpha: a }); }
        if (!p.zero) g.note(0, 1, N != null ? `ε = ${num(eps, 3)}: from n = ${N + S.n0} on, every term is inside` : `ε = ${num(eps, 3)}`, { color: 'output' });
        if (p.zero) {
          const r0 = abs(S.lim) / 2;
          g.circle([0, 0], r0, { color: 'bad', width: 1.8, dash: [4, 4], alpha: a });
          g.note(0, 1, `the limit is ${cnum(S.lim)}, not 0: the later terms stay out of the dashed disk round 0`, { color: 'bad' });
        }
      } else if (S.clusters) {
        const r = Math.min(p.eps, 0.3);
        for (const c of S.clusters) g.circle(c, r, { color: 'bad', width: 1.8, alpha: a, fill: 'bad', fillAlpha: 0.08 * a });
        g.note(0, 1, `the terms keep coming back to ${S.clusters.length} different places: no limit`, { color: 'bad' });
      } else g.note(0, 1, S.note || 'the terms leave every disk: no limit', { color: 'bad' });
    }
  },
});

// ---------------------------------------------------------------- the ratio test (or the root test) for a named series
// la(n) = ln |c_n| for a power series Σ c_n (z − α)^(kn); L0 = lim |c_(n+1)/c_n| (or lim |c_n|^(1/n) when root is set);
// rho is the radius of convergence that follows. term(n) gives the complex terms of a plain series (mode 'series').
export const COEF = {
  invFact: { la: (n) => -lfact(n), tex: '(z − α)ⁿ/n!', L0: 0, rho: Infinity },
  geo3: { la: (n) => -n * Math.log(3), tex: '(z − α)ⁿ/3ⁿ', L0: 1 / 3, rho: 3 },
  linear: { la: (n) => Math.log(Math.max(n, 1e-300)), tex: 'n zⁿ', L0: 1, rho: 1, n0: 1 },
  inv2nFact: { la: (n) => -lfact(2 * n), tex: '(−1)ⁿ zⁿ/(2n)!', L0: 0, rho: Infinity },
  fact: { la: (n) => lfact(n), tex: 'n! zⁿ', L0: Infinity, rho: 0 },
  centralBinom: { la: (n) => 2 * lfact(n) - lfact(2 * n), tex: '(n!)² zⁿ/(2n)!', L0: 1 / 4, rho: 4 },
  rootFrac: { la: (n) => n * Math.log((3 * n + 7) / (4 * n + 2)), tex: '((3n + 7)/(4n + 2))ⁿ zⁿ', L0: 3 / 4, rho: 4 / 3, root: true, n0: 1 },
  nnOverFact: { la: (n) => (n ? n * Math.log(n) : 0) - lfact(n), tex: 'nⁿ zⁿ/n!', L0: Math.E, rho: 1 / Math.E },
  geo34i: { la: (n) => -n * Math.log(5), tex: '(z − i)ⁿ/(3 + 4i)ⁿ', L0: 1 / 5, rho: 5 },
  geo2: { la: (n) => -n * Math.log(2), tex: '(z + i)ⁿ/2ⁿ', L0: 1 / 2, rho: 2 },
  // c_n z^(2n) with c_n = 1/Rⁿ, R = 4: the radius is √R = 2
  evenPowers: { la: (n) => -n * Math.log(4), tex: 'cₙ z²ⁿ with radius R = 4 for Σ cₙ wⁿ', L0: 1 / 4, rho: 2, k: 2 },
  // plain series
  ser2: { la: (n) => Math.log(Math.max(n, 1e-300)) - lfact(n) - n * Math.log(3), tex: 'n/(n! (3i)ⁿ)', L0: 0, rho: Infinity, n0: 1, sum: [-Math.sin(1 / 3) / 3, -Math.cos(1 / 3) / 3], term: (n) => scl(polar(1, -(PI / 2) * n), Math.exp(Math.log(Math.max(n, 1e-300)) - lfact(n) - n * Math.log(3)) * (n ? 1 : 0)) },
  fourI: { la: (n) => n * Math.log(4) - lfact(n), tex: '(4i)ⁿ/n!', L0: 0, rho: Infinity, sum: [Math.cos(4), Math.sin(4)], term: (n) => polar(Math.exp(n * Math.log(4) - lfact(n)), (PI / 2) * n) },
};
// The test number at index n for a point at distance d from the centre.
export function testNumber(C, n, d) {
  const k = C.k || 1;
  if (C.root) return Math.exp(C.la(n) / n) * Math.pow(d, k);
  return Math.exp(C.la(n + 1) - C.la(n)) * Math.pow(d, k);
}

const NR = 14;
const ratioTest = defScene({
  id: 'ratio-test', title: 'The ratio test: where the ratios settle', duration: 8, panels: 2,
  beats: [[0, 'the series, and one test point z'], [1.2, 'compare each term with the one before (or take its n-th root)'], [4, 'the numbers settle at L'], [5.5, 'L < 1: converges. L > 1: diverges. Move z and watch L']],
  defaults: { coef: 'geo3', alpha: [0, 0], z: [1.5, 1], mode: 'power', out: 1.7 },
  presets: {
    geo3: { alpha: [1, 0], z: [2.6, 1.2] },
    series: { coef: 'ser2', mode: 'series' },
  },
  draw(g, t, p) {
    const C = COEF[p.coef];
    if (!C) throw new Error(`no series "${p.coef}"`);
    const k = C.k || 1;
    const n0 = C.n0 || 0;
    const power = p.mode !== 'series';
    const d0 = power ? abs(sub(p.z, p.alpha)) : 1;
    // In the last beat the test point moves straight out from the centre, to `out` times the radius (or 3 times as far).
    const far = Number.isFinite(C.rho) && C.rho > 0 ? (C.rho * p.out) / d0 : 3;
    const s = power ? lerp(1, far, seg(t, 5.5, 7.4)) : 1;
    const d = d0 * s;
    const z = power ? add(p.alpha, scl(sub(p.z, p.alpha), s)) : null;
    const L = C.L0 === Infinity ? (d > 0 ? Infinity : 0) : C.L0 * Math.pow(d, k);
    if (power) {
      const R = Number.isFinite(C.rho) ? Math.max(C.rho * p.out, d0) * 1.25 : d0 * 3.4;
      g.panel(0, 2, { c: p.alpha, r: Math.max(R, 0.8) }, 'z').axes();
      if (Number.isFinite(C.rho) && C.rho > 0) {
        g.circle(p.alpha, C.rho, { color: 'output', width: 2, dash: [5, 4], fill: 'output', fillAlpha: 0.1 });
        g.label(add(p.alpha, polar(C.rho, -PI / 2)), `radius ${num(C.rho, 3)}`, { color: 'output', size: 11, dy: 16, dx: 0, align: 'center' });
      } else g.note(0, 1, C.rho === 0 ? 'no disk: the series converges only at the centre' : 'no edge: the series converges for every z', { color: 'output' });
      g.cross(p.alpha, { color: 'seam', size: 4, width: 1.8 });
      g.label(p.alpha, `α = ${cnum(p.alpha)}`, { color: 'muted', size: 11, dy: 16 });
      g.line(p.alpha, z, { color: 'cart', width: 2 });
      g.label(mix(p.alpha, z, 0.5), `|z − α| = ${num(d, 3)}`, { color: 'cart', size: 11 });
      g.dot(z, { color: L < 1 ? 'input' : 'bad', r: 5 });
      g.label(z, 'z', { color: L < 1 ? 'input' : 'bad' });
    } else {
      // A plain series: the walk of its partial sums.
      const pts = [[0, 0]];
      let at = [0, 0];
      for (let n = 0; n < 30; n++) { at = add(at, C.term(n)); pts.push(at); }
      g.panel(0, 2, fit(pts, 1.35, 0.05), 'the partial sums').axes();
      const upto = Math.min(pts.length - 1, 1 + Math.floor(ramp(t, 0, 4) * 12));
      for (let i = 0; i < upto; i++) g.arrow(pts[i], pts[i + 1], { color: 'output', width: 2, head: 6, alpha: 0.55 + 0.4 * (i % 2) });
      g.dot(pts[upto], { color: 'output', r: 4.5 });
      if (t >= 5.5) { g.ring(pts[pts.length - 1], { color: 'input', r: 9 }); g.note(0, 1, `the walk settles at ${cnum(pts[pts.length - 1], 3)}`, { color: 'output' }); }
    }
    g.note(0, 0, `Σ ${C.tex}`, { color: 'text' });
    // The test numbers against n.
    const vals = [];
    for (let n = Math.max(n0, C.root ? 1 : 0); n <= NR; n++) vals.push([n, testNumber(C, n, d)]);
    const finite = vals.map((v) => v[1]).filter(Number.isFinite);
    const top = Math.min(Math.max(2, Number.isFinite(L) ? L * 1.25 : 2, ...finite.slice(0, 4).map((v) => v * 1.1)), 6);
    g.panel(1, 2, { x: [0, NR + 0.5], y: [0, top] }, C.root ? 'n-th root of |term n|, against n' : '|term n + 1| / |term n|, against n').axes({ imag: false, stepX: 2 });
    g.line([0, 1], [NR + 0.5, 1], { color: 'bad', width: 1.6, dash: [5, 4] });
    g.label([NR + 0.5, 1], '1', { color: 'bad', align: 'right', dx: -4, dy: -5 });
    const shownN = t >= 4 ? vals.length : Math.floor(ramp(t, 1.2, 3.8) * vals.length + 1e-9);
    for (let i = 0; i < shownN; i++) {
      const [n, v] = vals[i];
      const y = Math.min(v, top);
      g.line([n, 0], [n, y], { color: 'cart', width: 2, alpha: 0.5 });
      if (v <= top) g.dot([n, v], { color: 'cart', r: 3.6 });
    }
    if (t >= 4) {
      if (Number.isFinite(L) && L <= top) { g.line([0, L], [NR + 0.5, L], { color: L < 1 ? 'output' : 'bad', width: 2.2 }); }
      g.note(1, 0.02, `L = ${Number.isFinite(L) ? num(L, 3) : '∞'}${L < 1 ? ' < 1' : L > 1 ? ' > 1' : ''}`, { color: L < 1 ? 'output' : 'bad' });
    }
  },
});

// ---------------------------------------------------------------- disc-points: distances from a centre against a radius
const discPoints = defScene({
  id: 'disc-points', title: 'Inside or outside: compare a distance with the radius', duration: 7.5,
  beats: [[0, 'the centre, the circle and the points'], [1.5, 'the distance from the centre to each point'], [4, 'compare each distance with the radius'], [5.8, 'inside or outside']],
  defaults: { c: [0, 0], r: 1, sweep: null, pts: [{ z: [0, Math.PI], label: 'πi', bad: true }], cname: '', rsay: '' },
  presets: { piOutside: { cname: '0' } },
  radius(t, p) { return p.sweep ? lerp(p.sweep[0], p.sweep[1], seg(t, 4, 6.6)) : p.r; },
  draw(g, t, p) {
    const r = this.radius(t, p);
    const far = Math.max(p.sweep ? Math.max(...p.sweep) : p.r || 0, ...p.pts.map((q) => abs(sub(q.z, p.c))));
    g.frame({ c: p.c, r: far * 1.3 }).axes();
    if (r > 0) {
      g.circle(p.c, r, { color: 'input', width: 2.4, fill: 'input', fillAlpha: 0.08 });
      g.line(p.c, add(p.c, polar(r, -PI * 0.75)), { color: 'input', width: 1.4, alpha: 0.7 });
      g.label(add(p.c, polar(r / 2, -PI * 0.75)), `radius ${p.rsay && !p.sweep ? `${p.rsay} = ` : ''}${num(r, 3)}`, { color: 'input', size: 11 });
    }
    g.cross(p.c, { color: 'seam', size: 4, width: 1.8 });
    if (p.cname) g.label(p.c, `centre ${p.cname}`, { color: 'muted', size: 11, dy: 16 });
    p.pts.forEach((q, i) => {
      const d = abs(sub(q.z, p.c));
      const a = seg(t, 1.5 + (i * 2.2) / p.pts.length, 1.5 + ((i + 1) * 2.2) / p.pts.length);
      const inside = d < r - 1e-12;
      const verdict = t >= 4 && r > 0;
      if (a > 0) {
        g.line(p.c, mix(p.c, q.z, a), { color: 'cart', width: 2 });
        if (a >= 1) g.label(mix(p.c, q.z, 0.55), `${q.dsay ? `${q.dsay} = ` : ''}${num(d, 3)}`, { color: 'cart', size: 11 });
      }
      if (q.bad) g.cross(q.z, { color: 'bad' }); else g.dot(q.z, { color: verdict ? (inside ? 'output' : 'polar') : 'text', r: 4.5 });
      g.label(q.z, `${q.label}${verdict ? (Math.abs(d - r) < 1e-9 ? ': on the circle' : inside ? ': inside' : ': outside') : ''}`, { color: q.bad ? 'bad' : 'text', size: 12 });
    });
  },
});

export const SCENES = [seqTerms, ratioTest, discPoints];
