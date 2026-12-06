// js/motion/scenes/sequences.js — Chapter 4: sequences, series as walks, the disk of convergence.
import { defScene } from '../scene.js';
import { TAU, seg, ramp, ease, lerp, clamp, add, sub, mul, div, scl, abs, arg, polar, cexp, mix, num, cnum, memo, fit } from '../util.js';

const PI = Math.PI;

// ---------------------------------------------------------------- eps-disk: a sequence trapped in every disk
const SEQ = {
  spiral: { f: (n) => add([0.4, 0.3], polar(1.7 * Math.pow(0.8, n), 0.9 * n)), L: [0.4, 0.3] },
  inverse: { f: (n) => [1 / n, 0], L: [0, 0] },
  geo: { f: (n) => polar(Math.pow(0.78, n), 0.7 * n), L: [0, 0] },
  parts: { f: (n) => [1 + 1.2 / n, 0.8 - 1.5 / (n * n) + 0.9 * Math.pow(-0.7, n)], L: [1, 0.8] },
  // (2n + i) / (n + 1 − i) → 2: divide top and bottom by n.
  quotient: { f: (n) => div([2 * n, 1], [n + 1, -1]), L: [2, 0] },
  euler: { f: (n) => add([0, 0], scl(polar(1, (PI * n) / 4), 1 / n)), L: [0, 0] },
  powersOfI: { f: (n) => scl(polar(1, (PI / 2) * n), 1 + 1 / n), L: null, near: [1, 0] },
  alternate: { f: (n) => [(n % 2 ? -1 : 1) * (1 + 0.6 / n), 0.5 / n], L: null, near: [1, 0] },
  unbounded: { f: (n) => polar(0.22 * n, 0.55 * n), L: null, near: null },
};
const NTERMS = 26;
const epsDisk = defScene({
  id: 'eps-disk', title: 'A sequence settles into every ε-disk', duration: 8,
  beats: [[0, 'the first terms'], [0.5, 'more terms'], [4.5, 'an ε-disk around the limit'], [5.5, 'halve ε: a later N still works'], [6.5, 'halve it again']],
  defaults: { kind: 'spiral', shadows: false, bound: false },
  presets: {
    spiral: {}, inverse: { kind: 'inverse' }, geo: { kind: 'geo' }, parts: { kind: 'parts', shadows: true }, quotient: { kind: 'quotient', shadows: true },
    euler: { kind: 'euler', shadows: true }, powersOfI: { kind: 'powersOfI' }, alternate: { kind: 'alternate' }, unbounded: { kind: 'unbounded' },
    bounded: { kind: 'spiral', bound: true },
  },
  terms(p) { const s = SEQ[p.kind] || SEQ.spiral; const out = []; for (let n = 1; n <= NTERMS; n++) out.push(s.f(n)); return out; },
  frameOf(p) {
    const pts = this.terms(p);
    const xs = pts.map((z) => z[0]), ys = pts.map((z) => z[1]);
    const x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
    return { c: [(x0 + x1) / 2, (y0 + y1) / 2], r: Math.max(x1 - x0, y1 - y0) * 0.6 + 0.15 };
  },
  eps(t, p) {
    const base = this.frameOf(p).r * 0.42;
    return base * lerp(1, 0.5, seg(t, 5.5, 6.1)) * lerp(1, 0.5, seg(t, 6.5, 7.1));
  },
  draw(g, t, p) {
    const s = SEQ[p.kind] || SEQ.spiral;
    const pts = this.terms(p);
    const fr = this.frameOf(p);
    g.frame(fr).axes();
    const shown = 1 + (NTERMS - 1) * ramp(t, 0.5, 4.5);
    const count = Math.floor(shown + 1e-6);
    const centre = s.L || s.near;
    const eps = this.eps(t, p);
    const disk = t >= 4.5 && centre;
    let N = 0;
    if (disk) {
      for (let n = 1; n <= 400; n++) if (abs(sub(s.f(n), centre)) >= eps) N = n;
      const a = ease(ramp(t, 4.5, 5));
      g.circle(centre, eps, { color: s.L ? 'input' : 'bad', fill: true, fillAlpha: 0.12 * a, alpha: a, width: 2, dash: [5, 4] });
      g.cross(centre, { color: s.L ? 'input' : 'seam', size: 4, width: 1.6 });
    }
    if (p.bound && t >= 4.5) {
      const R = Math.max(...pts.map(abs)) * 1.06;
      g.circle([0, 0], R, { color: 'seam', width: 1.6, alpha: ease(ramp(t, 4.5, 5.2)) });
      g.note(1, 0, `every term has |zₙ| < ${num(R)}`, { color: 'muted' });
    }
    g.path(pts.slice(0, count), { color: 'seam', width: 1, alpha: 0.35 });
    for (let i = 0; i < count; i++) {
      const z = pts[i];
      const inside = disk && abs(sub(z, centre)) < eps;
      const fresh = i === count - 1 && t < 4.5;
      if (p.shadows) { g.dot([z[0], 0], { color: 'cart', r: 2.2, halo: false, alpha: 0.7 }); g.dot([0, z[1]], { color: 'cart', r: 2.2, halo: false, alpha: 0.7 }); }
      g.dot(z, { color: disk ? (inside ? 'input' : 'output') : 'output', r: fresh ? 5 : 3.4, alpha: fresh ? 1 : 0.85 });
      if (i < 3 || fresh) g.label(z, `z${i + 1 < 10 ? '₀₁₂₃₄₅₆₇₈₉'[i + 1] : '₍' + (i + 1) + '₎'}`, { color: 'output', size: 11 });
    }
    if (p.shadows && count > 0) {
      const z = pts[count - 1];
      g.line(z, [z[0], 0], { color: 'cart', dash: [3, 3], width: 1, alpha: 0.6 }).line(z, [0, z[1]], { color: 'cart', dash: [3, 3], width: 1, alpha: 0.6 });
    }
    if (disk) {
      if (s.L) g.note(0, 1, N < 400 ? `ε = ${num(eps, 3)}: every term after n = ${N} is inside` : `ε = ${num(eps, 3)}`, { color: 'input' });
      else g.note(0, 1, 'terms keep leaving this disk: no N works', { color: 'bad' });
    } else if (!centre && t >= 4.5) g.note(0, 1, '|zₙ| grows without bound: it diverges', { color: 'bad' });
    else g.note(0, 1, `n = ${count}`, { color: 'muted' });
  },
  focusAt(t, p) {
    const s = SEQ[p.kind] || SEQ.spiral;
    const centre = s.L || s.near;
    const fr = this.frameOf(p);
    if (t >= 4.5 && centre) return { at: centre, r: Math.max(this.eps(t, p) * 2.4, fr.r * 0.25) };
    const pts = this.terms(p);
    return { at: pts[Math.min(NTERMS - 1, Math.floor((NTERMS - 1) * ramp(t, 0.5, 4.5)))], r: fr.r * 0.6 };
  },
});

// ---------------------------------------------------------------- series-walk: partial sums walk to the sum
const fact = (n) => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
const cpowi = (z, n) => polar(Math.pow(abs(z), n), arg(z) * n);
const SERIES = {
  geo: { term: (n, z) => cpowi(z, n), sum: (z) => (abs(z) < 1 ? div([1, 0], sub([1, 0], z)) : null), name: 'Σ zⁿ' },
  exp: { term: (n, z) => scl(cpowi(z, n), 1 / fact(n)), sum: (z) => cexp(z), name: 'Σ zⁿ/n!' },
  // Σ n zⁿ (ratio → |z|): sum z/(1 − z)².
  nz: { term: (n, z) => scl(cpowi(z, n), n), sum: (z) => (abs(z) < 1 ? div(z, mul(sub([1, 0], z), sub([1, 0], z))) : null), name: 'Σ n zⁿ' },
  // Σ zⁿ/n from n = 1: −Log(1 − z), also on the circle away from z = 1.
  overn: { term: (n, z) => (n === 0 ? [0, 0] : scl(cpowi(z, n), 1 / n)), sum: (z) => (abs(z) <= 1 && abs(sub(z, [1, 0])) > 1e-9 ? scl([Math.log(abs(sub([1, 0], z))), arg(sub([1, 0], z))], -1) : null), name: 'Σ zⁿ/n' },
};
const seriesWalk = defScene({
  id: 'series-walk', title: 'A series is a walk of partial sums', duration: 8,
  beats: [[0, 'the first term'], [0.6, 'each term is one more step'], [5.6, 'where the walk ends up'], [6.4, 'look closer']],
  defaults: { kind: 'geo', z: [0.5, 0.5], N: 14, show: 'sum', scale: null },
  presets: {
    geo: {},
    geoReal: { z: [0.6, 0] },
    geoThird: { z: [0, 0.5] },
    exp: { kind: 'exp', z: [1, 2], N: 12 },
    expI: { kind: 'exp', z: [0, PI], N: 14 },
    ratio: { kind: 'nz', z: [0.45, 0.45], N: 18, show: 'ratio' },
    ratioExp: { kind: 'exp', z: [2, 1.5], N: 14, show: 'ratio' },
    abs: { kind: 'geo', z: [-0.3, 0.65], show: 'abs' },
    conditional: { kind: 'overn', z: [0, 1], N: 26, show: 'abs' },
    parts: { kind: 'geo', z: [0.45, 0.55], show: 'shadows' },
    noDecay: { kind: 'geo', z: polar(1, 0.8), N: 16 },
    blowUp: { kind: 'geo', z: polar(1.12, 0.7), N: 14 },
    linear: { kind: 'geo', z: [0.4, 0.5], scale: [0, 1.5] },
    reciprocal: { kind: 'geo', z: [0.35, 0.45], N: 14 },
  },
  data(p) { return memo('series-walk', p, () => this.compute(p)); },
  compute(p) {
    const s = SERIES[p.kind] || SERIES.geo;
    const terms = [];
    for (let n = 0; n <= p.N; n++) terms.push(s.term(n, p.z));
    const sums = [];
    let at = [0, 0];
    for (const a of terms) { at = add(at, a); sums.push(at); }
    return { s, terms, sums, limit: s.sum(p.z) };
  },
  frameOf(p) {
    const d = this.data(p);
    const pts = [[0, 0], ...d.sums, ...(d.limit ? [d.limit] : [])];
    if (p.scale) for (const z of [...pts]) pts.push(mul(z, p.scale));
    const xs = pts.map((z) => z[0]), ys = pts.map((z) => z[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { c: [(x0 + x1) / 2, (y0 + y1) / 2], r: Math.max(x1 - x0, y1 - y0, 0.4) * 0.6 + 0.1 };
  },
  progress(t, p) { return (p.N + 1) * ramp(t, 0, 5.6); },
  draw(g, t, p) {
    const d = this.data(p);
    const fr = this.frameOf(p);
    g.frame(fr).axes();
    const prog = this.progress(t, p);
    const full = Math.min(p.N + 1, Math.floor(prog + 1e-6));
    const part = prog - full;
    const pos = (i) => (i < 0 ? [0, 0] : d.sums[i]);
    const drawWalk = (map, col, alpha) => {
      for (let i = 0; i < full; i++) g.arrow(map(pos(i - 1)), map(pos(i)), { color: col, width: 2.2, alpha, head: 7 });
      if (full <= p.N && part > 0) g.arrow(map(pos(full - 1)), map(mix(pos(full - 1), pos(full), ease(part))), { color: col, width: 2.6, alpha, head: 7 });
    };
    if (p.scale) drawWalk((z) => mul(z, p.scale), 'polar', 0.8);
    if (p.show === 'shadows') {
      for (let i = 0; i < full; i++) {
        const a = pos(i - 1), b = pos(i);
        g.line([a[0], 0], [b[0], 0], { color: 'cart', width: 4, alpha: 0.25 + 0.5 * (i % 2) }).line([0, a[1]], [0, b[1]], { color: 'cart', width: 4, alpha: 0.25 + 0.5 * (i % 2) });
      }
      const cur = full <= p.N && part > 0 ? mix(pos(full - 1), pos(full), ease(part)) : pos(full - 1);
      g.line(cur, [cur[0], 0], { color: 'cart', dash: [3, 3], width: 1 }).line(cur, [0, cur[1]], { color: 'cart', dash: [3, 3], width: 1 });
    }
    drawWalk((z) => z, 'cart', 1);
    for (let i = 0; i < full; i++) g.dot(pos(i), { color: 'output', r: i === full - 1 ? 4.5 : 2.6, halo: false });
    if (d.limit) {
      const a = 0.35 + 0.65 * ease(ramp(t, 5.6, 6.2));
      g.ring(d.limit, { color: 'output', r: 8, alpha: a, width: 2 });
      if (t >= 5.6) g.label(d.limit, `sum = ${cnum(d.limit)}`, { color: 'output', dy: -12 });
      if (p.scale && t >= 5.6) g.ring(mul(d.limit, p.scale), { color: 'polar', r: 8 });
    } else if (t >= 5.6) g.note(1, 0, abs(d.terms[d.terms.length - 1]) > 0.5 ? 'the steps do not shrink: it diverges' : 'no sum', { color: 'bad' });
    const k = Math.min(full, p.N);
    if (p.show === 'ratio' && k >= 1 && abs(d.terms[k - 1]) > 0) g.note(0, 0, `|step ${k}| / |step ${k - 1}| = ${num(abs(d.terms[k]) / abs(d.terms[k - 1]), 3)}`, { color: 'polar' });
    else g.note(0, 0, `${d.s.name}   n = ${Math.max(0, k - (full > p.N ? 0 : 0))}`, { color: 'muted' });
    if (p.show === 'abs' && t >= 5.6) {
      // The same steps laid end to end in one direction: the total length Σ|zₙ|.
      const v = ease(ramp(t, 5.6, 7.4));
      const lens = d.terms.map(abs);
      const total = lens.reduce((a, b) => a + b, 0);
      const sc = 0.92 / Math.max(total, 1e-9);
      let x = 0;
      const upto = Math.floor(lens.length * v);
      for (let i = 0; i < upto; i++) { g.bar(x * sc, 0.95, lens[i] * sc, { color: i % 2 ? 'polar' : 'cart', th: 8 }); x += lens[i]; }
      g.note(0, 0.86, `lengths added: ${num(x)}${p.kind === 'overn' ? ' and still growing' : ''}`, { color: 'text' });
    }
  },
  focusAt(t, p) {
    const d = this.data(p);
    const fr = this.frameOf(p);
    if (t >= 6.4 && d.limit) return { at: d.limit, r: fr.r * 0.3 };
    const prog = this.progress(t, p);
    const i = clamp(Math.floor(prog), 0, p.N);
    return { at: d.sums[i], r: fr.r * 0.55 };
  },
});

// ---------------------------------------------------------------- conv-disk: the disk grows until it hits a singular point
const convDisk = defScene({
  id: 'conv-disk', title: 'The disk of convergence stops at the nearest singular point', duration: 8, panels: 2,
  beats: [[0, 'the centre and the singular points'], [0.8, 'the disk grows from the centre'], [3.2, 'it stops at the nearest singular point'], [4, 'inside: the partial sums settle'], [5.5, 'move the point out of the disk'], [7, 'outside: the partial sums run away']],
  defaults: { alpha: [0, 0], bad: [[1.4, 0.9]], deriv: false, dir: -0.6 },
  presets: {
    one: {},
    two: { alpha: [0.3, 0], bad: [[2, 0], [-0.3, 1.5]] },
    // 1/(z − 2) about α = i: the radius is |2 − i| = √5.
    reciprocal: { alpha: [0, 1], bad: [[2, 0]], dir: 2.4 },
    quotient: { alpha: [1, 0], bad: [[0, 1.5], [0, -1.5], [3.4, 0]], dir: 0.5 },
    deriv: { deriv: true },
  },
  rho(p) { return Math.min(...p.bad.map((a) => abs(sub(a, p.alpha)))); },
  test(t, p) { return add(p.alpha, polar(this.rho(p) * lerp(0.6, 1.22, seg(t, 5.5, 7)), p.dir)); },
  // Partial sums of the series of Σ_j 1/(z − a_j) about α (or of its derivative).
  sums(z, p, N) {
    const out = [];
    let s = [0, 0];
    for (let n = p.deriv ? 1 : 0; n <= N; n++) {
      for (const a of p.bad) {
        const u = div(sub(z, p.alpha), sub(a, p.alpha));
        const un = polar(Math.pow(abs(u), p.deriv ? n - 1 : n), arg(u) * (p.deriv ? n - 1 : n));
        const k = div([-1, 0], sub(a, p.alpha));
        const term = p.deriv ? scl(mul(mul(k, k), un), -n) : mul(k, un);
        s = add(s, p.deriv ? scl(term, 1) : term);
      }
      out.push(s);
    }
    return out;
  },
  value(z, p) {
    let s = [0, 0];
    for (const a of p.bad) { const d = sub(z, a); s = add(s, p.deriv ? scl(div([1, 0], mul(d, d)), -1) : div([1, 0], d)); }
    return s;
  },
  draw(g, t, p) {
    const rho = this.rho(p);
    const far = Math.max(...p.bad.map((a) => abs(sub(a, p.alpha))), rho * 1.3);
    g.panel(0, 2, { c: p.alpha, r: far * 1.2 }, 'z').axes();
    const R = rho * ease(ramp(t, 0.8, 3.2));
    g.circle(p.alpha, R, { color: 'input', fill: true, fillAlpha: 0.13, width: 2.2 });
    if (t >= 3.2) g.line(p.alpha, p.bad.reduce((b, a) => (abs(sub(a, p.alpha)) < abs(sub(b, p.alpha)) ? a : b)), { color: 'polar', width: 1.6, dash: [4, 4] });
    for (const a of p.bad) g.cross(a);
    g.dot(p.alpha, { color: 'input', r: 4 });
    g.label(p.alpha, 'α', { color: 'input', dy: 16 });
    if (t >= 3.2) g.note(0, 1, `radius = distance to the nearest ✕ = ${num(rho)}`, { color: 'polar' });
    const z = this.test(t, p);
    const inside = abs(sub(z, p.alpha)) < rho;
    if (t >= 4) { g.dot(z, { color: inside ? 'output' : 'bad', r: 5 }); g.label(z, 'z', { color: inside ? 'output' : 'bad' }); }
    const z0 = this.test(0, p);
    const target0 = this.value(z0, p);
    g.panel(1, 2, { c: target0, r: Math.max(abs(target0) * 1.6, 0.6) }, p.deriv ? 'partial sums of the derived series' : 'partial sums at z').axes({ ticks: false });
    if (t >= 4) {
      const N = 40;
      const sums = this.sums(z, p, N);
      const shown = t < 5.5 ? Math.floor(1 + (N - 1) * ramp(t, 4, 5.4)) : N;
      g.path([[0, 0], ...sums.slice(0, shown)], { color: 'cart', width: 1.8 });
      for (let i = 0; i < shown; i++) g.dot(sums[i], { color: 'output', r: 2.2, halo: false, alpha: 0.8 });
      const target = this.value(z, p);
      g.ring(target, { color: inside ? 'output' : 'bad', r: 8 });
      g.note(0, 1, inside ? `settles at ${cnum(target)}` : 'no longer settles', { color: inside ? 'output' : 'bad' });
    } else g.note(0.5, 0.5, 'pick a point z', { color: 'muted' });
  },
  focusAt(t, p) {
    const rho = this.rho(p);
    if (t < 4) { const a = p.bad.reduce((b, x) => (abs(sub(x, p.alpha)) < abs(sub(b, p.alpha)) ? x : b)); return { at: mix(p.alpha, a, ease(ramp(t, 0.8, 3.2))), r: rho * 0.8, panel: 0 }; }
    return { at: this.test(t, p), r: rho * 0.7, panel: 0 };
  },
});

// ---------------------------------------------------------------- affine: a linear change of variable as slide, turn and stretch
const flag = [[0, 0], [0, 1.2], [0.7, 0.95], [0, 0.7]];
const affine = defScene({
  id: 'affine', title: 'A linear map: slide, then turn and stretch', duration: 6,
  beats: [[0, 'before'], [1, 'first move'], [3, 'second move'], [5, 'after']],
  defaults: { A: [0, 1], B: [-1, 0.5], order: 'scale', disk: null },
  presets: {
    // w = iz − 2i-style map: turn and stretch, then slide.
    linear: { A: [1, 1], B: [-1, 0.5] },
    // u = (z − α)/(a − α) with α = i, a = 2: slide α to 0, then turn and shrink so a lands on 1.
    rename: { order: 'slide', B: [0, -1], A: div([1, 0], [2, -1]), disk: { c: [0, 1], a: [2, 0] } },
    renameReal: { order: 'slide', B: [-1, 0], A: [0.5, 0], disk: { c: [1, 0], a: [3, 0] } },
    oneToOne: { A: [0.8, 0.9], B: [0.6, -0.4] },
  },
  map(z, t, p) {
    const u = seg(t, 1, 3), v = seg(t, 3, 5);
    const A = (w) => polar(Math.pow(abs(p.A), w), arg(p.A) * w);
    if (p.order === 'slide') return mul(add(z, scl(p.B, u)), A(v));
    return add(mul(z, A(u)), scl(p.B, v));
  },
  frameOf(p) {
    const pts = [[0, 0]];
    const base = p.disk ? [p.disk.c, p.disk.a, add(p.disk.c, sub(p.disk.c, p.disk.a)), add(p.disk.c, mul(sub(p.disk.a, p.disk.c), [0, 1])), add(p.disk.c, mul(sub(p.disk.a, p.disk.c), [0, -1]))] : flag.concat([[1, 0], [1, 1], [0, 0]]);
    for (const z of base) for (const tt of [0, 2, 3, 4, 6]) pts.push(this.map(z, tt, p));
    return fit(pts, 1.3);
  },
  draw(g, t, p) {
    g.frame(this.frameOf(p)).axes();
    const M = (z) => this.map(z, t, p);
    if (p.disk) {
      const { c, a } = p.disk;
      const R = abs(sub(a, c));
      const ring = [];
      for (let i = 0; i <= 72; i++) ring.push(add(c, polar(R, (TAU * i) / 72)));
      g.path(ring, { color: 'seam', width: 1.2, dash: [3, 4], close: true, alpha: 0.6 });
      g.path(ring.map(M), { color: 'input', width: 2.2, close: true, fill: 'input', fillAlpha: 0.12 });
      g.dot(M(c), { color: 'input', r: 4 });
      g.label(M(c), t < 1 ? 'α' : t >= 5 ? 'u = 0' : '', { color: 'input', dy: 16 });
      g.cross(M(a));
      g.label(M(a), t < 1 ? 'a' : t >= 5 ? 'u = 1' : '', { color: 'bad' });
      const zt = add(c, polar(R * 0.55, 2.2));
      g.dot(zt, { color: 'seam', r: 3 });
      g.dot(M(zt), { color: 'output', r: 4.5 });
      g.label(M(zt), t < 1 ? 'z' : t >= 5 ? 'u' : '', { color: 'output' });
      if (t >= 5) g.circle([0, 0], 1, { color: 'polar', width: 1.4, dash: [4, 4] });
      g.note(0, 1, t < 1 ? 'the disk |z − α| < |a − α|' : t < 3 ? 'slide: z − α' : t < 5 ? 'turn and shrink: divide by a − α' : 'the unit disk |u| < 1', { color: 'text' });
      return;
    }
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.path(sq, { color: 'seam', close: true, width: 1.2, dash: [3, 4], alpha: 0.7 }).path(flag, { color: 'seam', close: true, width: 1.2, alpha: 0.5 });
    g.path(sq.map(M), { color: 'input', close: true, width: 2, fill: 'input', fillAlpha: 0.1 });
    g.path(flag.map(M), { color: 'output', close: true, width: 2.2, fill: 'output', fillAlpha: 0.2 });
    g.dot(M([0, 0]), { color: 'output', r: 4 });
    const first = p.order === 'slide' ? 'slide by b' : `turn by ${num(arg(p.A))}, stretch by ${num(abs(p.A))}`;
    const second = p.order === 'slide' ? `turn by ${num(arg(p.A))}, stretch by ${num(abs(p.A))}` : 'slide by b';
    g.note(0, 1, t < 1 ? 'z' : t < 3 ? first : t < 5 ? second : 'w = az + b', { color: 'text' });
  },
  focusAt(t, p) { return { at: this.map(p.disk ? p.disk.c : [0.4, 0.6], t, p), r: this.frameOf(p).r * 0.6 }; },
});

export const SCENES = [epsDisk, seriesWalk, convDisk, affine];
