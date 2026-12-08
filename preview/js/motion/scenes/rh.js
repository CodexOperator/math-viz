// js/motion/scenes/rh.js — the Riemann Hypothesis focus: the arrows n^(−s), the strip and its mirror, loops that count
// zeros, and the waves in the primes. ζ comes from js/viz/zeta-lib.js (checked by tools/check-rh.mjs).
import { defScene } from '../scene.js';
import { zeta, npow, ZEROS } from '../../viz/zeta-lib.js';
import { TAU, seg, ramp, ease, lerp, clamp, add, sub, mul, div, scl, abs, arg, polar, mix, sample, num, cnum, memo } from '../util.js';

const PI = Math.PI;
const Z = (s) => { const z = zeta({ re: s[0], im: s[1] }); return [z.re, z.im]; };
const term = (n, s) => { const z = npow(n, { re: s[0], im: s[1] }); return [z.re, z.im]; };
const CHI4 = (n) => (n % 2 === 0 ? 0 : n % 4 === 1 ? 1 : -1);
function lChi4(s) {
  // Σ χ(n) n^(−s), summed in pairs (1 − 3^(−s)) + (5^(−s) − 7^(−s)) + …; converges for Re s > 0.
  let sum = [0, 0];
  for (let n = 1; n < 40001; n += 4) sum = add(sum, sub(term(n, s), term(n + 2, s)));
  return sum;
}

// ---------------------------------------------------------------- zeta-walk: add the arrows n^(−s)
const zetaWalk = defScene({
  id: 'zeta-walk', title: 'The zeta walk: add the arrows n^(−s)', duration: 8,
  beats: [[0, 'the first arrow is 1'], [0.6, 'arrow n has length n^(−σ) and turn −t ln n'], [5.6, 'where the walk is heading'], [6.4, 'look closer']],
  defaults: { s: [2, 3], N: 40, mode: 'sum', chi: null },
  presets: {
    converge: {},
    real2: { s: [2, 0], N: 24 },
    edge: { s: [1.15, 6], N: 60 },
    // On the critical line at the first zero: the walk never settles, but the centre of its last spiral is ζ(s) = 0.
    firstZero: { s: [0.5, ZEROS[0]], N: 70, mode: 'centre' },
    half: { s: [0.5, 9], N: 60, mode: 'centre' },
    lengths: { s: [1.5, 7], N: 40, mode: 'lengths' },
    lengthsLow: { s: [0.8, 7], N: 40, mode: 'lengths' },
    chi4: { s: [1, 0], N: 40, chi: 'chi4' },
    chi4c: { s: [1, 4], N: 60, chi: 'chi4' },
  },
  data(p) { return memo('zeta-walk', p, () => this.compute(p)); },
  compute(p) {
    const steps = [];
    for (let n = 1; n <= p.N; n++) steps.push(p.chi === 'chi4' ? scl(term(n, p.s), CHI4(n)) : term(n, p.s));
    const sums = [];
    let at = [0, 0];
    for (const a of steps) { at = add(at, a); sums.push(at); }
    // The centre of the spiral after N arrows (Euler-Maclaurin): S_N + N^(1−s)/(s − 1) − N^(−s)/2.
    const centres = sums.map((S, i) => {
      const N = i + 1;
      const tail = div(scl(term(N, p.s), N), [p.s[0] - 1, p.s[1]]);
      return sub(add(S, tail), scl(term(N, p.s), 0.5));
    });
    const target = p.chi === 'chi4' ? lChi4(p.s) : Z(p.s);
    return { steps, sums, centres, target };
  },
  frameOf(p) {
    const d = this.data(p);
    const pts = [[0, 0], ...d.sums, d.target];
    const xs = pts.map((z) => z[0]), ys = pts.map((z) => z[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { c: [(x0 + x1) / 2, (y0 + y1) / 2], r: Math.max(x1 - x0, y1 - y0, 0.5) * 0.6 + 0.1 };
  },
  draw(g, t, p) {
    const d = this.data(p);
    const fr = this.frameOf(p);
    g.frame(fr).axes();
    const prog = p.N * ramp(t, 0, 5.6);
    const full = Math.min(p.N, Math.floor(prog + 1e-6));
    const pos = (i) => (i < 0 ? [0, 0] : d.sums[i]);
    const straight = p.mode === 'lengths' ? ease(ramp(t, 5.6, 7.6)) : 0;
    if (straight > 0) {
      g.path([[0, 0], ...d.sums], { color: 'seam', width: 1.2, alpha: 0.6 });
      let at = [0, 0];
      const total = d.steps.reduce((x, a) => x + abs(a), 0);
      const fit = Math.min(1, (fr.r * 1.7) / total);
      for (let i = 0; i < p.N; i++) {
        const a = d.steps[i];
        const next = add(at, polar(abs(a) * lerp(1, fit, straight), arg(a) * (1 - straight)));
        g.path([add(at, [fr.c[0] * straight - fr.r * 0.85 * straight, fr.c[1] * straight]), add(next, [fr.c[0] * straight - fr.r * 0.85 * straight, fr.c[1] * straight])], { color: i % 2 ? 'polar' : 'cart', width: 3.2, cap: 'butt' });
        at = next;
      }
      g.note(0, 1, `lengths n^(−σ) added: ${num(total)} for ${p.N} arrows${p.s[0] > 1 ? ' (stays finite for ever)' : ' (grows without bound)'}`, { color: 'polar' });
    } else {
      for (let i = 0; i < full; i++) {
        if (abs(d.steps[i]) === 0) continue;
        g.arrow(pos(i - 1), pos(i), { color: i % 2 ? 'polar' : 'cart', width: 2, head: 6, alpha: 0.9 });
      }
      if (full < p.N && prog > full) g.arrow(pos(full - 1), mix(pos(full - 1), pos(full), ease(prog - full)), { color: 'input', width: 2.6, head: 7 });
      g.dot(pos(full - 1), { color: 'output', r: 4.5 });
    }
    if (p.mode === 'centre') {
      const from = Math.min(8, p.N - 1);
      if (full > from) g.path(d.centres.slice(from, full), { color: 'output', width: 1.6, alpha: 0.7 });
      if (full > from) g.dot(d.centres[full - 1], { color: 'output', r: 3.5 });
      g.cross(d.target, { color: 'output', size: 7, width: 2 });
      if (t >= 5.6) g.label(d.target, `centre of the spiral = ζ(s) = ${cnum(d.target, 3)}`, { color: 'output', dy: -12 });
    } else {
      g.ring(d.target, { color: 'output', r: 8, alpha: 0.4 + 0.6 * ramp(t, 5.6, 6.2) });
      if (t >= 5.6 && !straight) g.label(d.target, `${p.chi ? 'L(s, χ)' : 'ζ(s)'} = ${cnum(d.target, 3)}`, { color: 'output', dy: -12 });
    }
    g.note(0, 0, `s = ${cnum(p.s, 3)}   n = ${Math.max(1, full)}   length ${num(Math.pow(Math.max(1, full), -p.s[0]), 3)}`, { color: 'text' });
  },
  focusAt(t, p) {
    const d = this.data(p);
    const fr = this.frameOf(p);
    if (t >= 6.4) return { at: d.target, r: fr.r * 0.35 };
    return { at: d.sums[clamp(Math.floor(p.N * ramp(t, 0, 5.6)), 0, p.N - 1)], r: fr.r * 0.6 };
  },
});

// ---------------------------------------------------------------- zeta-real: positive terms cannot cancel
const zetaReal = defScene({
  id: 'zeta-real', title: 'On the real axis every arrow points the same way', duration: 7,
  beats: [[0, 'σ = 2: every arrow n^(−σ) points right'], [1, 'slide σ down toward 1'], [6, 'nothing cancels: the total runs off as σ reaches 1']],
  defaults: { N: 60 },
  presets: { plain: {} },
  sigma(t) { return lerp(2, 1.04, seg(t, 1, 6)); },
  draw(g, t, p) {
    const sg = this.sigma(t);
    g.frame({ x: [0, 5.2], y: [-1.2, 1.6] });
    g.line([0, 0], [5.2, 0], { color: 'strong', width: 1.4 });
    for (let k = 0; k <= 5; k++) { g.line([k, -0.08], [k, 0.08], { color: 'strong', width: 1.2 }); g.label([k, -0.08], String(k), { color: 'muted', align: 'center', dx: 0, dy: 16, size: 11 }); }
    let x = 0;
    for (let n = 1; n <= p.N; n++) {
      const len = Math.pow(n, -sg);
      g.line([x, 0.35], [x + len, 0.35], { color: n % 2 ? 'cart' : 'polar', width: 9, cap: 'butt' });
      x += len;
    }
    const total = Z([sg, 0])[0];
    g.dot([Math.min(total, 5.15), 0.35], { color: 'output', r: 5 });
    g.label([Math.min(total, 5.15), 0.35], total > 5.15 ? `ζ(σ) = ${num(total, 1)} →` : `ζ(σ) = ${num(total, 2)}`, { color: 'output', dy: -14, align: 'right', dx: 6 });
    g.note(0, 0, `σ = ${num(sg, 2)}:  first ${p.N} arrows reach ${num(x)},  all of them ${num(total, 1)}`, { color: 'text' });
    if (t >= 6) g.note(0, 1, 'with terms ≥ 0 the first singular point is on the real axis', { color: 'polar' });
  },
});

// ---------------------------------------------------------------- euler-product: one factor per prime
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71];
const eulerProduct = defScene({
  id: 'euler-product', title: 'The Euler product: one turn and stretch per prime', duration: 8,
  beats: [[0, 'start at 1'], [0.6, 'multiply by 1/(1 − p^(−s)) for each prime'], [5.6, 'the product lands on ζ(s)'], [6.4, 'the same point the sum reaches']],
  defaults: { s: [2, 1.5] },
  presets: { plain: {}, real: { s: [2, 0] } },
  data(p) { return memo('euler-product', p, () => this.compute(p)); },
  compute(p) {
    const pts = [[1, 0]];
    let w = [1, 0];
    for (const q of PRIMES) { w = div(w, sub([1, 0], term(q, p.s))); pts.push(w); }
    return { pts, target: Z(p.s) };
  },
  draw(g, t, p) {
    const d = this.data(p);
    const xs = [...d.pts, d.target, [0, 0]].map((z) => z[0]), ys = [...d.pts, d.target, [0, 0]].map((z) => z[1]);
    const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    g.frame({ c, r: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 0.62 + 0.1 }).axes();
    const prog = PRIMES.length * ramp(t, 0.6, 5.6);
    const full = Math.min(PRIMES.length, Math.floor(prog + 1e-6));
    g.path(d.pts.slice(0, full + 1), { color: 'cart', width: 1.6 });
    for (let i = 0; i <= full; i++) { g.dot(d.pts[i], { color: i === full ? 'output' : 'cart', r: i === full ? 5 : 3 }); if (i > 0 && i < 4) g.label(d.pts[i], `p = ${PRIMES[i - 1]}`, { color: 'cart', size: 11, dy: 14 }); }
    const cur = full < PRIMES.length ? mix(d.pts[full], d.pts[full + 1], ease(prog - full)) : d.pts[full];
    g.arrow([0, 0], cur, { color: 'output', width: 2.2 });
    g.ring(d.target, { color: 'output', r: 9, alpha: 0.4 + 0.6 * ramp(t, 5.6, 6.2) });
    if (t >= 5.6) g.label(d.target, `ζ(s) = ${cnum(d.target, 3)}`, { color: 'output', dy: -14 });
    if (t >= 6.4) {
      let s = [0, 0];
      const walkPts = [[0, 0]];
      for (let n = 1; n <= 60; n++) { s = add(s, term(n, p.s)); walkPts.push(s); }
      g.path(walkPts, { color: 'polar', width: 1.4, alpha: ease(ramp(t, 6.4, 7.2)) });
    }
    g.note(0, 0, `s = ${cnum(p.s)}   primes used: ${full}`, { color: 'text' });
  },
});

// ---------------------------------------------------------------- rh-strip: the half-plane, the mirror, the strip, the zeros
const BOX = { x: [-2.2, 3.2], y: [-3, 36] };
const rect = (x0, x1) => [[x0, BOX.y[0]], [x1, BOX.y[0]], [x1, BOX.y[1]], [x0, BOX.y[1]]];
function stripBase(g) {
  g.frame(BOX).axes({ step: 1, yfmt: (v) => `${num(v, 0)}i`, grid: false });
  g.line([0, BOX.y[0]], [0, BOX.y[1]], { color: 'strong', width: 1.2 }).line([1, BOX.y[0]], [1, BOX.y[1]], { color: 'strong', width: 1.2 });
}
const rhStrip = defScene({
  id: 'rh-strip', title: 'The critical strip and its middle line', duration: 8, aspect: 1.25,
  beats: [[0, 'the series works for Re s > 1'], [1.5, 'the mirror s ↔ 1 − s carries that to Re s < 0'], [3.5, 'left over: the strip 0 < Re s < 1'], [4.5, 'the zeros in the strip appear'], [6.5, 'every one on the middle line Re s = 1/2']],
  defaults: {},
  presets: { plain: {} },
  draw(g, t) {
    stripBase(g);
    g.path(rect(1, BOX.x[1]), { close: true, fill: 'input', fillAlpha: 0.16, width: 0 });
    const u = ease(ramp(t, 1.5, 3.2));
    if (u > 0) {
      // s ↦ 1 − s is a half turn about 1/2: here the region is carried across.
      const x0 = lerp(1, 0, u), x1 = lerp(BOX.x[1], BOX.x[0], u);
      g.path(rect(Math.min(x0, x1), Math.max(x0, x1)), { close: true, fill: 'cart', fillAlpha: 0.16, width: 0 });
      const s = [2.4, 22];
      const m = [lerp(s[0], 1 - s[0], u), s[1]];
      g.dot(s, { color: 'input', r: 4 }).dot(m, { color: 'cart', r: 4 });
      g.line(s, m, { color: 'seam', width: 1, dash: [3, 3] });
    }
    if (t >= 3.5) g.path(rect(0, 1), { close: true, fill: 'polar', fillAlpha: 0.16 * ease(ramp(t, 3.5, 4.2)), width: 0 });
    g.cross([1, 0], { color: 'bad' });
    g.label([1, 0], 'pole at s = 1', { color: 'bad', size: 11 });
    if (t >= 4.5) {
      const shown = ZEROS.filter((z) => z < BOX.y[1]);
      shown.forEach((z, i) => { const a = ease(ramp(t, 4.5 + 0.3 * i, 4.9 + 0.3 * i)); if (a > 0) g.dot([0.5, z], { color: 'output', r: 2 + 3.5 * a }); });
    }
    if (t >= 6.5) g.line([0.5, BOX.y[0]], [0.5, BOX.y[1]], { color: 'output', width: 2, dash: [6, 4], alpha: ease(ramp(t, 6.5, 7.2)) });
    g.note(1, 0, t < 1.5 ? 'Re s > 1' : t < 3.5 ? 'mirror about s = 1/2' : t < 4.5 ? 'the critical strip' : t < 6.5 ? 'zeros of ζ' : 'Re s = 1/2', { color: 'text' });
  },
  focusAt(t) { return t >= 4.5 ? { at: [0.5, 20], r: 1 } : null; },
});

const rhClear = defScene({
  id: 'rh-clear', title: 'Clear the right half; the mirror clears the left', duration: 7, aspect: 1.25,
  beats: [[0, 'the critical strip and its middle line'], [1, 'show there is no zero to the right of the line'], [3, 'the mirror s ↔ 1 − s carries that to the left half'], [5, 'all that is left is the line itself']],
  defaults: {},
  presets: { plain: {} },
  draw(g, t) {
    stripBase(g);
    g.path(rect(0, 1), { close: true, fill: 'polar', fillAlpha: 0.1, width: 0 });
    g.line([0.5, BOX.y[0]], [0.5, BOX.y[1]], { color: 'output', width: 2, dash: [6, 4] });
    const a = ease(ramp(t, 1, 2.6));
    if (a > 0) g.path([[0.5, BOX.y[0]], [1, BOX.y[0]], [1, lerp(BOX.y[0], BOX.y[1], a)], [0.5, lerp(BOX.y[0], BOX.y[1], a)]], { close: true, fill: 'input', fillAlpha: 0.3, width: 0 });
    const b = ease(ramp(t, 3, 4.6));
    if (b > 0) {
      const x0 = lerp(0.5, 0.5, b), x1 = lerp(1, 0, b);
      g.path(rect(Math.min(x0, x1), Math.max(x0, x1)), { close: true, fill: 'cart', fillAlpha: 0.3, width: 0 });
    }
    for (const z of ZEROS.filter((v) => v < BOX.y[1])) g.dot([0.5, z], { color: 'output', r: 4 });
    g.cross([1, 0], { color: 'bad' });
    g.note(1, 0, t < 1 ? 'the strip' : t < 3 ? 'no zeros here' : t < 5 ? 'mirrored: none here either' : 'only the line is left', { color: 'text' });
  },
});

// ---------------------------------------------------------------- count-zeros: turns of f around 0 = zeros − poles inside
const countZeros = defScene({
  id: 'count-zeros', title: 'A loop counts zeros: turns of f around 0', duration: 8, panels: 2,
  beats: [[0, 'a loop, with zeros and poles of f inside'], [1, 'carry f around the loop'], [6, 'count the turns of f around 0'], [7, 'turns = zeros inside − poles inside']],
  defaults: { zeros: [[0.5, 0.3], [-0.4, -0.5], [2.3, 1]], poles: [], c: [0, 0], R: 1.3, perturb: null },
  presets: {
    two: {},
    one: { zeros: [[0.3, 0.2], [2.1, -1.2]] },
    pole: { zeros: [[0.5, 0.3], [-0.4, -0.5]], poles: [[-0.2, 0.6]] },
    // Rouché: add a small g with |g| < |f| on the loop; the image wobbles but winds the same number of times.
    rouche: { zeros: [[0, 0], [0.2, 0.3], [-0.3, 0.1]], perturb: [0.35, 0.25] },
    simplePole: { zeros: [], poles: [[0.2, 0.1]] },
  },
  f(z, p) {
    let w = [1, 0];
    for (const a of p.zeros) w = mul(w, sub(z, a));
    for (const b of p.poles) w = div(w, sub(z, b));
    return w;
  },
  draw(g, t, p) {
    const th = TAU * ease(ramp(t, 1, 6));
    const zOf = (a) => add(p.c, polar(p.R, a));
    const far = Math.max(p.R, ...[...p.zeros, ...p.poles].map((a) => abs(sub(a, p.c))));
    g.panel(0, 2, { c: p.c, r: far * 1.25 }, 'z').axes();
    g.circle(p.c, p.R, { color: 'seam', width: 1.3, dash: [3, 4] });
    g.arc(p.c, p.R, 0, th, { color: 'input', width: 3, arrow: th > 0.1 && th < TAU - 0.01 });
    for (const a of p.zeros) g.dot(a, { color: abs(sub(a, p.c)) < p.R ? 'output' : 'seam', r: 5 });
    for (const b of p.poles) g.cross(b);
    g.dot(zOf(th), { color: 'input', r: 5 });
    const inside = (list) => list.filter((a) => abs(sub(a, p.c)) < p.R).length;
    g.note(0, 1, `inside: ${inside(p.zeros)} zero${inside(p.zeros) === 1 ? '' : 's'}, ${inside(p.poles)} pole${inside(p.poles) === 1 ? '' : 's'}`, { color: 'text' });
    const img = sample((a) => this.f(zOf(a), p), 0, TAU, 240);
    const m = Math.max(...img.map(abs));
    // Compress the radius so near and far turns both show: w ↦ w · |w|^(−1/2) keeps every angle.
    const sq = (w) => { const r = abs(w); return r < 1e-12 ? [0, 0] : scl(w, Math.pow(r, -0.5)); };
    g.panel(1, 2, { c: [0, 0], r: Math.sqrt(m) * 1.2 }, 'f(z), radius squeezed').axes({ ticks: false });
    g.path(img.map(sq), { color: 'seam', width: 1.2, dash: [3, 4] });
    const part = sample((a) => this.f(zOf(a), p), 0, Math.max(th, 1e-4), 200);
    g.path(part.map(sq), { color: 'output', width: 2.6 });
    if (p.perturb) g.path(sample((a) => add(this.f(zOf(a), p), p.perturb), 0, Math.max(th, 1e-4), 200).map(sq), { color: 'polar', width: 2 });
    const w = this.f(zOf(th), p);
    g.arrow([0, 0], sq(w), { color: 'output', width: 2 });
    g.cross([0, 0], { color: 'text', size: 4, width: 1.6 });
    let turn = 0;
    for (let i = 1; i < part.length; i++) { const a = part[i - 1], b = part[i]; turn += Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); }
    g.note(0, 1, `turns around 0 so far: ${num(turn / TAU, 2)}`, { color: 'output' });
    if (t >= 7) g.note(0, 0.12, `${inside(p.zeros)} − ${inside(p.poles)} = ${inside(p.zeros) - inside(p.poles)}`, { color: 'input', size: 14 });
  },
});

// ---------------------------------------------------------------- prime-waves: each zero adds a wave; the waves find the primes
const LIMIT = 2200;
let PSI = null;
function psiTable() {
  if (PSI) return PSI;
  const lam = new Float64Array(LIMIT + 1);
  const comp = new Uint8Array(LIMIT + 1);
  for (let q = 2; q <= LIMIT; q++) {
    if (comp[q]) continue;
    for (let m = q * 2; m <= LIMIT; m += q) comp[m] = 1;
    for (let pk = q; pk <= LIMIT; pk *= q) lam[pk] = Math.log(q);
  }
  PSI = new Float64Array(LIMIT + 1);
  for (let n = 1; n <= LIMIT; n++) PSI[n] = PSI[n - 1] + lam[n];
  return PSI;
}
const psi = (x) => psiTable()[Math.max(0, Math.min(LIMIT, Math.floor(x)))];
// x − Σ over the first K zero pairs of 2 Re(x^ρ / ρ) − ln 2π − ½ ln(1 − x^(−2)); K may be fractional (the newest wave fades in).
function explicit(x, K) {
  let v = x - Math.log(TAU) - 0.5 * Math.log(1 - 1 / (x * x));
  const lx = Math.log(x), rx = Math.sqrt(x);
  for (let k = 0; k < ZEROS.length && k < K; k++) {
    const g = ZEROS[k];
    const w = Math.min(1, K - k);
    // x^ρ/ρ with ρ = 1/2 + iγ: √x e^(iγ ln x) / (1/2 + iγ).
    const num2 = [rx * Math.cos(g * lx), rx * Math.sin(g * lx)];
    v -= 2 * w * div(num2, [0.5, g])[0];
  }
  return v;
}
const primeWaves = defScene({
  id: 'prime-waves', title: 'Each zero adds a wave to the prime count', duration: 8,
  beats: [[0, 'the prime staircase ψ(x) and the line x'], [1, 'add one wave for each zero of ζ'], [6, 'ten zeros in: the waves find the jumps at the prime powers'], [7, 'more zeros, sharper steps']],
  defaults: { x: [2, 50] },
  presets: { plain: {}, near: { x: [2, 24] } },
  draw(g, t, p) {
    const [a, b] = p.x;
    const K = ZEROS.length * ease(ramp(t, 1, 6));
    g.frame({ x: [a, b], y: [0, b * 1.02] }).axes({ imag: false });
    g.line([a, a], [b, b], { color: 'seam', width: 1.2, dash: [3, 4] });
    const steps = [];
    for (let n = Math.ceil(a); n <= b; n++) { steps.push([n, psi(n - 1)], [n, psi(n)]); }
    g.path([[a, psi(a)], ...steps, [b, psi(b)]], { color: 'cart', width: 2 });
    g.graph((x) => explicit(x, K), a + 0.05, b, { color: 'output', width: 2.4, n: 500 });
    g.note(0, 0, `zeros used: ${Math.floor(K + 1e-6)} of ${ZEROS.length}`, { color: 'output' });
  },
});

const primeError = defScene({
  id: 'prime-error', title: 'How far the prime count strays from the line', duration: 7,
  beats: [[0, 'ψ(x) − x: the distance of the prime count from the straight line'], [1, 'sweep x up to 2000'], [5.5, 'the band of size √x (ln x)² / 8π'], [6.5, 'RH is the claim that the error never leaves a band like this']],
  defaults: {},
  presets: { plain: {} },
  draw(g, t) {
    const X = 2000 * lerp(0.04, 1, ease(ramp(t, 1, 5.5)));
    const band = (x) => (Math.sqrt(x) * Math.log(x) ** 2) / (8 * PI);
    g.frame({ x: [0, 2000], y: [-110, 110] }).axes({ imag: false });
    const a = ease(ramp(t, 5.5, 6.3));
    if (a > 0) {
      const top = sample((x) => [x, band(x)], 2, 2000, 100), bot = sample((x) => [x, -band(x)], 2000, 2, 100);
      g.path([...top, ...bot], { close: true, fill: 'input', fillAlpha: 0.13 * a, width: 0 });
      g.path(top, { color: 'input', width: 1.6, alpha: a }).path(bot, { color: 'input', width: 1.6, alpha: a });
    }
    const pts = [];
    for (let n = 2; n <= X; n++) pts.push([n, psi(n) - n]);
    g.path(pts, { color: 'output', width: 1.6 });
    g.graph((x) => Math.sqrt(x), 2, 2000, { color: 'polar', width: 1.2, dash: [4, 4] }).graph((x) => -Math.sqrt(x), 2, 2000, { color: 'polar', width: 1.2, dash: [4, 4] });
    g.label([1500, Math.sqrt(1500)], '√x', { color: 'polar', size: 11 });
    const n = Math.floor(X);
    g.note(0, 0, `x = ${n}:  ψ(x) − x = ${num(psi(n) - n, 1)}`, { color: 'output' });
  },
});

export const SCENES = [zetaWalk, zetaReal, eulerProduct, rhStrip, rhClear, countZeros, primeWaves, primeError];
