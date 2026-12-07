// js/motion/scenes/real.js — the real-number groundwork (level 0 of the mind map) and a few real pictures the
// Riemann Hypothesis ladder leans on. Graph boxes: each axis has its own scale.
import { defScene } from '../scene.js';
import { TAU, seg, ramp, ease, lerp, clamp, num, piNum } from '../util.js';

const PI = Math.PI;

// ---------------------------------------------------------------- slide-rule: on a log scale, adding lengths multiplies
const slideRule = defScene({
  id: 'slide-rule', title: 'A log scale turns products into sums', duration: 6,
  beats: [[0, 'a log scale: the mark x sits at distance ln x'], [1, 'the length ln a'], [2, 'slide the length ln b onto its tip'], [4, 'the tip reads ab'], [5, 'read it upward: e^(p + q) = e^p e^q']],
  defaults: { a: 2, b: 3 },
  presets: { plain: {}, powers: { a: 2, b: 4 }, half: { a: 6, b: 0.5 } },
  draw(g, t, p) {
    const { a, b } = p;
    const top = Math.max(a * b, a, 8) * 1.3;
    g.frame({ x: [-0.15, Math.log(top)], y: [-1.6, 1.6] });
    g.line([0, 0], [Math.log(top), 0], { color: 'strong', width: 1.4 });
    for (let k = 1; k <= top; k++) {
      g.line([Math.log(k), -0.12], [Math.log(k), 0.12], { color: 'strong', width: 1.2 });
      if (k <= 10 || k % 2 === 0) g.label([Math.log(k), -0.12], String(k), { color: 'muted', align: 'center', dx: 0, dy: 16, size: 11 });
    }
    const la = Math.log(a), lb = Math.log(b);
    const u = ease(ramp(t, 1, 1.8));
    g.line([0, 0.45], [la * u, 0.45], { color: 'cart', width: 6, cap: 'butt' });
    if (u >= 1) g.label([la / 2, 0.45], `ln ${a}`, { color: 'cart', align: 'center', dx: 0, dy: -9 });
    const v = ease(ramp(t, 2, 4));
    const x0 = la * v, y0 = lerp(1.1, 0.45, v);
    if (t >= 1.8) {
      g.line([x0, y0], [x0 + lb, y0], { color: 'polar', width: 6, cap: 'butt' });
      g.label([x0 + lb / 2, y0], `ln ${b}`, { color: 'polar', align: 'center', dx: 0, dy: -9 });
    }
    if (t >= 4) {
      g.line([la + lb, 0.45], [la + lb, 0], { color: 'output', width: 2, dash: [3, 3] });
      g.dot([la + lb, 0], { color: 'output', r: 5 });
      g.note(0, 0, `ln ${a} + ln ${b} = ln ${num(a * b)}`, { color: 'output', size: 14 });
    }
    if (t >= 5) g.note(0, 0.14, `e^(${num(la)} + ${num(lb)}) = ${a} × ${b}`, { color: 'text' });
  },
});

// ---------------------------------------------------------------- monotone: e^t keeps order, so the step runs both ways
const monotone = defScene({
  id: 'monotone', title: 'e^t and ln t keep the order', duration: 7,
  beats: [[0, 'two inputs, a to the left of b'], [1, 'go up to the curve: e^a and e^b'], [3, 'move a and b: the heights never swap'], [6, 'so a < b exactly when e^a < e^b']],
  defaults: {},
  presets: { plain: {} },
  ab(t) { const s = seg(t, 3, 6); return [lerp(-1, 0.2, s) + 0.25 * Math.sin(TAU * s), lerp(0.4, 1.45, s)]; },
  draw(g, t) {
    const [a, b] = this.ab(t);
    g.frame({ x: [-1.8, 1.8], y: [-0.4, 5] }).axes();
    g.graph(Math.exp, -1.8, 1.8, { color: 'seam', width: 2 });
    const u = ease(ramp(t, 1, 2)), v = ease(ramp(t, 2, 3));
    [[a, 'cart', 'a'], [b, 'polar', 'b']].forEach(([x, col, name]) => {
      g.dot([x, 0], { color: col, r: 5 });
      g.label([x, 0], name, { color: col, dy: 16, dx: -3 });
      if (u > 0) g.line([x, 0], [x, Math.exp(x) * u], { color: col, width: 2, dash: [4, 3] });
      if (v > 0) { g.line([x, Math.exp(x)], [lerp(x, 0, v), Math.exp(x)], { color: col, width: 2, dash: [4, 3] }); g.dot([lerp(x, 0, v), Math.exp(x)], { color: col, r: 4.5 }); }
      if (u >= 1) g.dot([x, Math.exp(x)], { color: col, r: 4 });
    });
    if (t >= 3) g.note(0, 0, `a = ${num(a)} < b = ${num(b)}   and   e^a = ${num(Math.exp(a))} < e^b = ${num(Math.exp(b))}`, { color: 'text' });
  },
});

// ---------------------------------------------------------------- flip-line: multiplying by a negative number flips an inequality
const flipLine = defScene({
  id: 'flip-line', title: 'Multiply by a negative: the inequality flips', duration: 6,
  beats: [[0, 'a < b on the number line'], [1, 'multiply both by c, and let c shrink'], [3, 'at c = 0 they meet'], [3.4, 'c is negative: b is now on the left'], [5, 'c = −1: the order has flipped']],
  defaults: { a: 1, b: 2.5 },
  presets: { plain: {} },
  c(t) { return lerp(1, -1, seg(t, 1, 5)); },
  draw(g, t, p) {
    const c = this.c(t);
    g.frame({ x: [-3.2, 3.2], y: [-1.5, 1.5] });
    g.line([-3.2, 0], [3.2, 0], { color: 'strong', width: 1.4 });
    for (let k = -3; k <= 3; k++) { g.line([k, -0.1], [k, 0.1], { color: 'strong', width: 1.2 }); g.label([k, -0.1], String(k).replace('-', '−'), { color: 'muted', align: 'center', dx: 0, dy: 16, size: 11 }); }
    g.dot([p.a, 0], { color: 'cart', r: 3, alpha: 0.35 }).dot([p.b, 0], { color: 'polar', r: 3, alpha: 0.35 });
    const A = c * p.a, B = c * p.b;
    g.line([A, 0.4], [B, 0.4], { color: A < B ? 'input' : 'output', width: 3 });
    g.dot([A, 0], { color: 'cart', r: 6 }).dot([B, 0], { color: 'polar', r: 6 });
    g.label([A, 0], 'ca', { color: 'cart', dy: -14, dx: -6 }).label([B, 0], 'cb', { color: 'polar', dy: -14, dx: -6 });
    g.note(0, 0, `c = ${num(c)}:   ca = ${num(A)} ${A < B ? '<' : A > B ? '>' : '='} cb = ${num(B)}`, { color: A <= B ? 'input' : 'output', size: 14 });
  },
});

// ---------------------------------------------------------------- partial-fractions: two simple pieces add up to the quotient
const partialFractions = defScene({
  id: 'partial-fractions', title: 'Partial fractions: one simple piece per pole', duration: 6,
  beats: [[0, '1/((x − a)(x − b)): two poles'], [1, 'one piece for each pole'], [3, 'add the heights'], [5, 'the pieces rebuild it exactly']],
  defaults: { a: -1, b: 1 },
  presets: { plain: {} },
  draw(g, t, p) {
    const { a, b } = p;
    const A = 1 / (a - b), B = 1 / (b - a);
    const f = (x) => 1 / ((x - a) * (x - b));
    const f1 = (x) => A / (x - a), f2 = (x) => B / (x - b);
    g.frame({ x: [-3, 3], y: [-3, 3] }).axes();
    const cut = (fn) => (x) => { const y = fn(x); return Math.abs(y) > 3.4 ? NaN : y; };
    g.line([a, -3], [a, 3], { color: 'bad', width: 1, dash: [3, 4] }).line([b, -3], [b, 3], { color: 'bad', width: 1, dash: [3, 4] });
    g.graph(cut(f), -3, 3, { color: 'seam', width: t < 1 ? 2.6 : 1.4, n: 300, dash: t < 1 ? null : [4, 4] });
    const u = ease(ramp(t, 1, 2)), v = ease(ramp(t, 3, 5));
    if (u > 0) {
      g.graph(cut(f1), -3, 3, { color: 'cart', width: 2, n: 300, alpha: u * (1 - 0.6 * v) });
      g.graph(cut(f2), -3, 3, { color: 'polar', width: 2, n: 300, alpha: u * (1 - 0.6 * v) });
    }
    if (v > 0) g.graph(cut((x) => f1(x) + v * f2(x)), -3, 3, { color: 'output', width: 3, n: 300 });
    g.note(0, 0, t < 1 ? `1/((x − ${num(a)})(x − ${num(b)}))` : `${num(A)}/(x − ${num(a)})  +  ${num(B)}/(x − ${num(b)})`.replace(/− −/g, '+ '), { color: 'text' });
  },
});

// ---------------------------------------------------------------- area: swept area on the left, the same number on the right
const AREA = {
  // The fundamental theorem: the area under F′ from a to x is the rise F(x) − F(a).
  ftc: { lf: (x) => 1 + Math.cos(x), lx: [0, 5], ly: [0, 2.3], rf: (x) => x + Math.sin(x), rx: [0, 5], ry: [0, 5.2], map: (x) => x, lt: 'F′(t) = 1 + cos t: area so far', rt: 'F(t) = t + sin t: rise so far', mode: 'rise' },
  // ∫ 2t cos(t²) dt with u = t²: the same area over a stretched axis.
  usub: { lf: (x) => 2 * x * Math.cos(x * x), lx: [0, 1.25], ly: [-0.3, 1.8], rf: Math.cos, rx: [0, 1.5625], ry: [-0.3, 1.8], map: (x) => x * x, lt: '2t cos(t²) over t', rt: 'cos u over u = t²', mode: 'area' },
  // The Mellin integral ∫ y^(−s−1) dy becomes a Laplace integral after y = e^u (here s = 1).
  mellin: { lf: (y) => 1 / (y * y), lx: [1, 6], ly: [0, 1.1], rf: (u) => Math.exp(-u), rx: [0, Math.log(6)], ry: [0, 1.1], map: Math.log, lt: 'y^(−2) over y', rt: 'e^(−u) over u = ln y', mode: 'area' },
  // Growth of g decides where the transform converges: y^(−1.5) has a finite tail, y^(−0.7) does not.
  growth: { lf: (y) => Math.pow(y, -1.5), lx: [1, 40], ly: [0, 1.1], rf: (y) => Math.pow(y, -0.7), rx: [1, 40], ry: [0, 1.1], map: (x) => x, lt: 'σ above the growth rate: y^(−1.5)', rt: 'σ below it: y^(−0.7)', mode: 'two' },
};
function integral(f, a, b, n = 200) { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h) * h; return s; }
const area = defScene({
  id: 'area', title: 'Area swept under a graph', duration: 7, panels: 2,
  beats: [[0, 'two graphs'], [1, 'sweep to the right: area builds up'], [5.5, 'compare the two numbers']],
  defaults: { kind: 'ftc' },
  presets: { ftc: {}, usub: { kind: 'usub' }, mellin: { kind: 'mellin' }, growth: { kind: 'growth' } },
  draw(g, t, p) {
    const A = AREA[p.kind] || AREA.ftc;
    const u = ease(ramp(t, 1, 5.5));
    const x = lerp(A.lx[0], A.lx[1], u);
    const xr = A.mode === 'two' ? x : A.map(x);
    g.panel(0, 2, { x: A.lx, y: A.ly }, A.lt).axes();
    g.area(A.lf, A.lx[0], x, { color: 'cart' });
    g.graph(A.lf, A.lx[0], A.lx[1], { color: 'cart', width: 2.4 });
    g.line([x, A.ly[0]], [x, A.ly[1]], { color: 'text', width: 1, alpha: 0.4 });
    const aL = integral(A.lf, A.lx[0], x);
    g.note(1, 0.12, `area ${num(aL, 3)}`, { color: 'cart' });
    g.panel(1, 2, { x: A.rx, y: A.ry }, A.rt).axes();
    if (A.mode === 'rise') {
      g.graph(A.rf, A.rx[0], A.rx[1], { color: 'seam', width: 1.4, dash: [3, 4] });
      g.graph(A.rf, A.rx[0], Math.max(xr, A.rx[0] + 1e-3), { color: 'output', width: 2.6 });
      g.line([xr, A.rf(A.rx[0])], [xr, A.rf(xr)], { color: 'output', width: 5, cap: 'butt' });
      g.dot([xr, A.rf(xr)], { color: 'output', r: 5 });
      g.note(1, 0.12, `rise ${num(A.rf(xr) - A.rf(A.rx[0]), 3)}`, { color: 'output' });
    } else {
      g.area(A.rf, A.rx[0], xr, { color: 'polar' });
      g.graph(A.rf, A.rx[0], A.rx[1], { color: 'polar', width: 2.4 });
      g.line([xr, A.ry[0]], [xr, A.ry[1]], { color: 'text', width: 1, alpha: 0.4 });
      g.note(1, 0.12, `area ${num(integral(A.rf, A.rx[0], xr), 3)}`, { color: 'polar' });
    }
    if (t >= 5.5) g.note(1, 0.24, A.mode === 'two' ? 'left settles (under 2); right keeps growing' : 'the same number', { color: 'text' });
  },
});

// ---------------------------------------------------------------- taylor: polynomials built from the derivatives at the centre
const TAY = {
  geo: { f: (x) => 1 / (1 - x), c: () => 1, x: [-1.7, 1.7], y: [-1.5, 6], cut: (x) => x < 0.97, name: '1/(1 − x)', radius: 1 },
  exp: { f: Math.exp, c: (k) => 1 / [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880][k], x: [-3, 3], y: [-1.5, 9], cut: () => true, name: 'e^x', radius: null },
  log: { f: (x) => Math.log(1 + x), c: (k) => (k === 0 ? 0 : (k % 2 ? 1 : -1) / k), x: [-1.6, 2.2], y: [-3, 2], cut: (x) => x > -0.97, name: 'ln(1 + x)', radius: 1 },
};
const taylor = defScene({
  id: 'taylor', title: 'Taylor polynomials: built from the derivatives at the centre', duration: 8,
  beats: [[0, 'the function and its tangent line at the centre'], [1, 'add one more term each time'], [6, 'near the centre the polynomials hug the curve'], [7, 'past the radius they peel away']],
  defaults: { kind: 'geo', N: 8 },
  presets: { geo: {}, exp: { kind: 'exp' }, log: { kind: 'log' } },
  draw(g, t, p) {
    const T = TAY[p.kind] || TAY.geo;
    const deg = 1 + (p.N - 1) * ramp(t, 1, 6);
    const full = Math.floor(deg + 1e-6), part = ease(deg - full);
    const P = (x) => { let s = 0; for (let k = 0; k <= full; k++) s += T.c(k) * Math.pow(x, k); if (full < p.N) s += part * T.c(full + 1) * Math.pow(x, full + 1); return s; };
    g.frame({ x: T.x, y: T.y }).axes();
    if (T.radius) {
      g.path([[-T.radius, T.y[0]], [T.radius, T.y[0]], [T.radius, T.y[1]], [-T.radius, T.y[1]]], { close: true, fill: 'input', fillAlpha: 0.07, width: 0 });
      g.line([T.radius, T.y[0]], [T.radius, T.y[1]], { color: 'input', dash: [4, 4], width: 1.2 }).line([-T.radius, T.y[0]], [-T.radius, T.y[1]], { color: 'input', dash: [4, 4], width: 1.2 });
    }
    g.graph((x) => (T.cut(x) ? T.f(x) : NaN), T.x[0], T.x[1], { color: 'text', width: 2.4, n: 300 });
    g.graph((x) => { const y = P(x); return y > T.y[1] * 1.5 || y < T.y[0] * 1.5 - 1 ? NaN : y; }, T.x[0], T.x[1], { color: 'output', width: 2.6, n: 300 });
    g.dot([0, T.f(0)], { color: 'input', r: 5 });
    g.note(0, 0, `${T.name}:  terms up to x^${full + (part > 0 && full < p.N ? 1 : 0)}`, { color: 'output' });
    if (t >= 7) g.note(0, 0.1, T.radius ? 'outside |x| < 1 more terms make it worse' : 'this one works for every x', { color: 'muted' });
  },
});

// ---------------------------------------------------------------- dominoes: induction
const dominoes = defScene({
  id: 'dominoes', title: 'Induction: the first falls, and each knocks over the next', duration: 7,
  beats: [[0, 'a row of statements, one for each n'], [1, 'the base case falls'], [1.6, 'each one knocks over the next'], [6, 'so every one falls']],
  defaults: { n: 10 },
  presets: { plain: {}, chain: { n: 8 } },
  angle(k, t) { return 1.15 * ease(ramp(t, 1 + 0.5 * k, 1.9 + 0.5 * k)); },
  draw(g, t, p) {
    g.frame({ x: [-0.6, p.n + 0.6], y: [-0.6, 2.6] });
    g.line([-0.6, 0], [p.n + 0.6, 0], { color: 'strong', width: 1.6 });
    for (let k = 0; k < p.n; k++) {
      const a = this.angle(k, t);
      const px = k + 0.32, w = 0.2, h = 1.7;
      const rot = ([x, y]) => [px + x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
      const fallen = a > 0.05;
      g.path([[-w, 0], [0, 0], [0, h], [-w, h]].map(rot), { close: true, color: fallen ? 'output' : 'cart', fill: fallen ? 'output' : 'cart', fillAlpha: 0.3, width: 1.8 });
      g.label([k + 0.22, 0], k === 0 ? 'n = 1' : k === 1 ? '2' : k === 2 ? '3' : k === p.n - 1 ? '…' : '', { color: 'muted', align: 'center', dx: 0, dy: 16, size: 11 });
    }
    const fell = Array.from({ length: p.n }, (_, k) => this.angle(k, t) > 0.6).filter(Boolean).length;
    g.note(0, 0, t < 1 ? 'nothing has fallen yet' : `fallen: ${fell} of ${p.n}`, { color: 'text' });
  },
});

// ---------------------------------------------------------------- venn: A inside B, so outside B means outside A
const venn = defScene({
  id: 'venn', title: 'If A then B, read backwards', duration: 6,
  beats: [[0, 'everything in A is in B'], [1, 'a point in A: it is in B'], [3, 'now take a point outside B'], [4.5, 'it cannot be in A']],
  defaults: { a: 'A', b: 'B' },
  presets: { plain: {} },
  point(t) {
    const u = seg(t, 1, 3), v = seg(t, 3, 4.5);
    const inA = [-0.3 + 0.35 * Math.cos(TAU * u), 0.1 + 0.3 * Math.sin(TAU * u)];
    return [lerp(inA[0], 2.75, v), lerp(inA[1], 1.25, v)];
  },
  draw(g, t, p) {
    g.frame({ c: [0.4, 0], r: 3 });
    const ell = (cx, cy, rx, ry) => Array.from({ length: 73 }, (_, i) => [cx + rx * Math.cos((TAU * i) / 72), cy + ry * Math.sin((TAU * i) / 72)]);
    g.path(ell(0.4, 0, 2.5, 1.7), { close: true, color: 'polar', fill: 'polar', fillAlpha: 0.1, width: 2.2 });
    g.path(ell(-0.2, 0.05, 1.05, 0.8), { close: true, color: 'cart', fill: 'cart', fillAlpha: 0.18, width: 2.2 });
    g.label([-0.2, 0.9], p.a, { color: 'cart', align: 'center', dx: 0, dy: -4 }).label([1.9, -1.1], p.b, { color: 'polar', align: 'center', dx: 0 });
    const z = this.point(t);
    const inA = ((z[0] + 0.2) / 1.05) ** 2 + ((z[1] - 0.05) / 0.8) ** 2 < 1;
    const inB = ((z[0] - 0.4) / 2.5) ** 2 + (z[1] / 1.7) ** 2 < 1;
    g.dot(z, { color: inB ? 'input' : 'bad', r: 6 });
    g.note(0, 0, `${inA ? 'in' : 'not in'} ${p.a} · ${inB ? 'in' : 'not in'} ${p.b}`, { color: inB ? 'input' : 'bad', size: 14 });
    if (t >= 4.5) g.note(0, 1, `not ${p.b}  ⇒  not ${p.a}`, { color: 'text', size: 14 });
  },
  focusAt(t) { return { at: this.point(t), r: 1.8 }; },
});

// ---------------------------------------------------------------- gamma: one step right multiplies the height by s
function gammaFn(x) {
  if (x < 0.5) return PI / (Math.sin(PI * x) * gammaFn(1 - x));
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const z = x - 1;
  let a = c[0];
  for (let i = 1; i < 9; i++) a += c[i] / (z + i);
  const tt = z + 7.5;
  return Math.sqrt(TAU) * Math.pow(tt, z + 0.5) * Math.exp(-tt) * a;
}
const gamma = defScene({
  id: 'gamma', title: 'Gamma: step right by 1, multiply by s', duration: 7,
  beats: [[0, 'the Gamma curve passes through the factorials'], [1, 'pick a point s on the curve'], [2, 'step right by 1: the height is multiplied by s'], [3.6, 'again'], [5.2, 'and again']],
  defaults: { s: 1.5 },
  presets: { plain: {}, integer: { s: 1 } },
  draw(g, t, p) {
    g.frame({ x: [0, 4.9], y: [0, 13] }).axes();
    g.graph(gammaFn, 0.08, 4.6, { color: 'seam', width: 2.2, n: 240 });
    for (let n = 1; n <= 4; n++) { g.dot([n, gammaFn(n)], { color: 'polar', r: 3.5 }); g.label([n, gammaFn(n)], `${n - 1}!`, { color: 'polar', size: 11, dy: 16, dx: -4 }); }
    if (t < 1) return;
    const hops = [ease(ramp(t, 2, 3.4)), ease(ramp(t, 3.6, 5)), ease(ramp(t, 5.2, 6.6))];
    let s = p.s;
    let last = hops.filter((u) => u >= 1).length;
    g.dot([s, gammaFn(s)], { color: 'input', r: 5 });
    if (last === 0) g.label([s, gammaFn(s)], `Γ(${num(s)}) = ${num(gammaFn(s), 3)}`, { color: 'input', dy: -12 });
    hops.forEach((u, i) => {
      if (u <= 0) return;
      const a = [s, gammaFn(s)], b = [s + 1, gammaFn(s + 1)];
      const hop = Array.from({ length: 25 }, (_, k) => { const v = (u * k) / 24; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v) + 1.6 * Math.sin(PI * v)]; });
      g.path(hop, { color: 'output', width: 2, arrow: true });
      if (u >= 1) { g.dot(b, { color: 'output', r: 5 }); if (i === last - 1) g.label(b, `Γ(${num(s + 1)}) = ${num(s)} × ${num(a[1], 3)} = ${num(b[1], 3)}`, { color: 'output', dy: -12, align: 'right', dx: -8 }); }
      s += 1;
    });
  },
});

// ---------------------------------------------------------------- theta: θ(1/t) = √t θ(t)
const thetaFn = (x) => { let s = 1; for (let n = 1; n < 12; n++) s += 2 * Math.exp(-PI * n * n * x); return s; };
const theta = defScene({
  id: 'theta', title: 'The theta function trades t for 1/t', duration: 7,
  beats: [[0, 'the theta function'], [1, 'mark t and its partner 1/t'], [2, 'slide t: the two marks cross at 1'], [6, 'θ(1/t) always equals √t θ(t)']],
  defaults: {},
  presets: { plain: {} },
  tt(t) { return lerp(0.45, 2.4, seg(t, 2, 6)); },
  draw(g, t) {
    const x = this.tt(t);
    g.frame({ x: [0.2, 3], y: [0.8, 2.4] }).axes();
    g.graph(thetaFn, 0.2, 3, { color: 'seam', width: 2.2 });
    g.line([1, 0.8], [1, 2.4], { color: 'seam', dash: [3, 4], width: 1 });
    if (t >= 1) {
      g.line([x, 0.8], [x, thetaFn(x)], { color: 'cart', width: 2, dash: [4, 3] }).line([1 / x, 0.8], [1 / x, thetaFn(1 / x)], { color: 'polar', width: 2, dash: [4, 3] });
      g.dot([x, thetaFn(x)], { color: 'cart', r: 5 }).dot([1 / x, thetaFn(1 / x)], { color: 'polar', r: 5 });
      g.label([x, thetaFn(x)], 't', { color: 'cart' }).label([1 / x, thetaFn(1 / x)], '1/t', { color: 'polar' });
      g.note(1, 0, `θ(1/t) = ${num(thetaFn(1 / x), 4)}`, { color: 'polar' }).note(1, 0.1, `√t θ(t) = ${num(Math.sqrt(x) * thetaFn(x), 4)}`, { color: 'cart' });
    }
  },
});

// ---------------------------------------------------------------- three41: 3 + 4cos θ + cos 2θ never goes below 0
const three41 = defScene({
  id: 'three41', title: '3 + 4cos θ + cos 2θ ≥ 0', duration: 7,
  beats: [[0, 'three pieces: 3, 4cos θ and cos 2θ'], [1, 'add them as θ sweeps'], [4, 'at θ = π the sum touches 0'], [6, 'it equals 2(1 + cos θ)², a square']],
  defaults: {},
  presets: { plain: {} },
  draw(g, t) {
    const f = (x) => 3 + 4 * Math.cos(x) + Math.cos(2 * x);
    const x = TAU * ease(ramp(t, 1, 6)) * (t < 6 ? 1 : 1);
    g.frame({ x: [0, TAU], y: [-4.5, 8.5] }).axes({ xfmt: (v) => piNum(v), stepX: PI / 2, stepY: 2 });
    g.graph(() => 3, 0, TAU, { color: 'seam', width: 1.2, dash: [3, 4] });
    g.graph((v) => 4 * Math.cos(v), 0, TAU, { color: 'cart', width: 1.6, alpha: 0.7 });
    g.graph((v) => Math.cos(2 * v), 0, TAU, { color: 'polar', width: 1.6, alpha: 0.7 });
    g.area(f, 0, Math.max(x, 1e-3), { color: 'output', alpha: 0.18 });
    g.graph(f, 0, Math.max(x, 1e-3), { color: 'output', width: 3 });
    g.dot([x, f(x)], { color: 'output', r: 5 });
    if (t >= 4) g.ring([PI, 0], { color: 'bad', r: 9 });
    g.note(0, 0, `θ = ${num(x)}:  sum = ${num(f(x), 3)}`, { color: 'output' });
    if (t >= 6) g.note(0, 0.1, '= 2(1 + cos θ)²: never negative', { color: 'text' });
  },
});

// ---------------------------------------------------------------- balance: x/m falls, m rises, the total is lowest where they meet
const balance = defScene({
  id: 'balance', title: 'Balance two errors', duration: 7,
  beats: [[0, 'one error falls as m grows: x/m'], [1, 'the other rises: m'], [2, 'their total'], [3, 'slide m and watch the total'], [6, 'lowest where the two are equal: m = √x']],
  defaults: { x: 16 },
  presets: { plain: {}, big: { x: 36 } },
  m(t, p) { const r = Math.sqrt(p.x); return lerp(1.2, r, seg(t, 3, 6)) + (t >= 3 && t < 6 ? 0 : 0); },
  draw(g, t, p) {
    const r = Math.sqrt(p.x);
    const X = [0.8, r * 3], Y = [0, p.x * 1.15];
    g.frame({ x: X, y: Y }).axes();
    g.graph((m) => p.x / m, X[0], X[1], { color: 'cart', width: 2.4 });
    if (t >= 1) g.graph((m) => m, X[0], X[1], { color: 'polar', width: 2.4, alpha: ease(ramp(t, 1, 1.8)) });
    if (t >= 2) g.graph((m) => p.x / m + m, X[0], X[1], { color: 'output', width: 3, alpha: ease(ramp(t, 2, 2.8)) });
    if (t >= 3) {
      const m = this.m(t, p);
      g.line([m, 0], [m, p.x / m + m], { color: 'text', width: 1, alpha: 0.5 });
      g.dot([m, p.x / m], { color: 'cart', r: 4.5 }).dot([m, m], { color: 'polar', r: 4.5 }).dot([m, p.x / m + m], { color: 'output', r: 5.5 });
      g.note(1, 0, `m = ${num(m)}:  x/m = ${num(p.x / m)},  total = ${num(p.x / m + m)}`, { color: 'output' });
    }
    if (t >= 6) g.note(1, 0.1, `m = √x = ${num(r)}, total 2√x = ${num(2 * r)}`, { color: 'text' });
  },
});

export const SCENES = [slideRule, monotone, flipLine, partialFractions, area, taylor, dominoes, venn, gamma, theta, three41, balance];
