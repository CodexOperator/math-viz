// js/motion/scenes/numbers.js — Chapter 1: the point and its two addresses. Every picture is computed from the numbers.
import { defScene } from '../scene.js';
import { TAU, seg, ramp, ease, lerp, add, sub, mul, abs, arg, polar, mix, wrapPi, num, cnum, piNum, fit } from '../util.js';

const PI = Math.PI;

// ---------------------------------------------------------------- add: slide tip to tail, then compare lengths
const addScene = defScene({
  id: 'add', title: 'Add: slide tip to tail', duration: 6,
  beats: [[0, 'a'], [1, 'b'], [2, 'slide b to the tip of a'], [3.5, 'a + b'], [4.2, 'compare the lengths']],
  defaults: { a: [2.4, 0.6], b: [0.7, 1.9], mode: 'tri' },
  presets: {
    tri: {},
    reverse: { a: [2.6, 0.5], b: [-1.5, 0.9], mode: 'reverse' },
    straight: { a: [1.6, 0.8], b: [1.2, 0.6], mode: 'tri' },
    distance: { a: [2.2, 1.6], b: [-0.8, 0.5], mode: 'dist' },
    bound: { a: [2, 0], b: [0.9, 0.44], mode: 'tri' },
  },
  frameOf(p) { return fit([[0, 0], p.a, p.b, p.mode === 'dist' ? sub(p.a, p.b) : add(p.a, p.b)], 1.5); },
  draw(g, t, p) {
    const { a, b } = p;
    const dist = p.mode === 'dist';
    const s = dist ? sub(a, b) : add(a, b);
    g.frame(this.frameOf(p)).axes();
    if (dist) {
      // |a − b| is the length of the slide from b to a; carried to the origin it is the arrow a − b.
      const u = seg(t, 2, 3.5);
      g.arrow([0, 0], a, { color: 'cart', alpha: 0.9 }).arrow([0, 0], b, { color: 'polar', alpha: 0.9 * ramp(t, 0.6, 1.2) });
      g.label(a, 'z₁', { color: 'cart' });
      if (t > 1) g.label(b, 'z₂', { color: 'polar', dx: -18 });
      if (t > 1.2) g.arrow(b, a, { color: 'output', alpha: ramp(t, 1.2, 2) * (1 - 0.6 * u), dash: u > 0.5 ? [4, 4] : null });
      if (u > 0) { const o = mix(b, [0, 0], u); g.arrow(o, add(o, s), { color: 'output', width: 2.6 }); }
      if (t > 3.5) g.label(s, 'z₁ − z₂', { color: 'output' });
      if (t > 4.2) {
        const k = ease(ramp(t, 4.2, 5.4));
        g.note(0, 1, `|z₁ − z₂| = ${num(abs(s))}`, { color: 'output' });
        g.arc([0, 0], abs(s), arg(s), arg(s) - arg(s) * k, { color: 'output', alpha: 0.5, dash: [3, 4], width: 1.5 });
      }
      return;
    }
    const u = seg(t, 2, 3.5);
    g.arrow([0, 0], a, { color: 'cart', width: 2.6 });
    g.label(mix([0, 0], a, 0.55), 'a', { color: 'cart', dy: 16 });
    const from = mix([0, 0], a, u);
    if (t >= 0.6) {
      if (u > 0) g.arrow([0, 0], b, { color: 'polar', alpha: 0.3, dash: [4, 4], width: 1.6 });
      g.arrow(from, add(from, b), { color: 'polar', width: 2.6, alpha: ramp(t, 0.6, 1.2) });
      g.label(add(from, mix([0, 0], b, 0.5)), 'b', { color: 'polar', dx: 10, dy: 4 });
    }
    if (t > 3.2) {
      const v = ramp(t, 3.2, 4);
      g.arrow([0, 0], s, { color: 'output', width: 3, alpha: v });
      g.dot(s, { color: 'output', alpha: v });
      g.label(s, 'a + b', { color: 'output' });
    }
    if (t > 4.2) {
      const k = ease(ramp(t, 4.2, 5.4));
      const total = abs(a) + abs(b);
      const sc = 0.62 / Math.max(total, abs(s));
      if (p.mode === 'reverse') {
        const d = Math.abs(abs(a) - abs(b));
        g.bar(0, 0.9, abs(s) * sc * k, { color: 'output' }).bar(0, 0.97, d * sc * k, { color: 'seam' });
        g.note(1, 0.86, `|a + b| = ${num(abs(s))}`, { color: 'output' }).note(1, 1, `| |a| − |b| | = ${num(d)}`, { color: 'muted' });
      } else {
        g.bar(0, 0.9, abs(a) * sc * k, { color: 'cart' }).bar(abs(a) * sc * k, 0.9, abs(b) * sc * k, { color: 'polar' });
        g.bar(0, 0.97, abs(s) * sc * k, { color: 'output' });
        g.note(1, 0.86, `|a| + |b| = ${num(total)}`, { color: 'text' }).note(1, 1, `|a + b| = ${num(abs(s))}`, { color: 'output' });
      }
    }
  },
  focusAt(t, p) {
    const r = this.frameOf(p).r;
    if (p.mode === 'dist') return { at: mix(p.b, [0, 0], seg(t, 2, 3.5)), r: r * 0.8 };
    return { at: add(mix([0, 0], p.a, seg(t, 2, 3.5)), mix([0, 0], p.b, 0.5)), r: r * 0.62 };
  },
});

// ---------------------------------------------------------------- multiply: turn, then stretch
const multiply = defScene({
  id: 'multiply', title: 'Multiply: turn, then stretch', duration: 6,
  beats: [[0, 'z and w'], [1, 'turn by the angle of w'], [3, 'stretch by the length of w'], [5, 'zw']],
  defaults: { z: [Math.sqrt(3), 1], w: [1, 1] },
  presets: {
    film: {},
    byI: { z: [2, 0.8], w: [0, 1] },
    shrink: { z: [1.9, 0.6], w: [0.35, 0.5] },
    modulus: { z: [1.3, 0.9], w: [-0.9, 1.3] },
    peel: { z: [Math.exp(0.6), 0], w: polar(1, 2.2) },
    conjPair: { z: [1.6, 1.1], w: [1.6, -1.1] },
  },
  frameOf(p) { return fit([[0, 0], [1, 0], p.z, p.w, mul(p.z, p.w), polar(abs(p.z), arg(p.z) + arg(p.w) / 2)], 1.35); },
  state(t, p) {
    const tz = arg(p.z), tw = arg(p.w), rz = abs(p.z), rw = abs(p.w);
    const u1 = seg(t, 1, 3), u2 = seg(t, 3, 5);
    return { tz, tw, rz, rw, u1, u2, tip: polar(rz * lerp(1, rw, u2), tz + tw * u1) };
  },
  draw(g, t, p) {
    const s = this.state(t, p);
    g.frame(this.frameOf(p)).axes();
    g.circle([0, 0], 1, { color: 'seam', width: 1, dash: [3, 4], alpha: 0.7 });
    g.arrow([0, 0], p.w, { color: 'polar', width: 2 });
    g.arc([0, 0], 0, 0, s.tw, { color: 'polar', pxr: 20, width: 1.6, alpha: 0.8 });
    g.label(p.w, 'w', { color: 'polar' });
    g.arrow([0, 0], p.z, { color: 'cart', width: 2, alpha: s.u1 > 0 ? 0.35 : 1 });
    g.label(p.z, 'z', { color: 'cart', alpha: s.u1 > 0 ? 0.6 : 1 });
    if (s.u1 > 0) {
      g.arc([0, 0], s.rz, s.tz, s.tz + s.tw * s.u1, { color: 'polar', width: 2, arrow: true });
      if (s.u2 > 0) g.line(polar(s.rz, s.tz + s.tw), s.tip, { color: 'output', width: 5, alpha: 0.28, cap: 'butt' });
      g.arrow([0, 0], s.tip, { color: 'output', width: 3 });
      g.dot(s.tip, { color: 'output' });
    }
    if (t >= 5) g.label(s.tip, `zw = ${cnum(mul(p.z, p.w))}`, { color: 'output' });
    if (t >= 1 && t < 3) g.note(0, 0, `turn ${num(s.tw * s.u1)} of ${num(s.tw)}`, { color: 'polar' });
    if (t >= 3) g.note(0, 0, `length ${num(s.rz)} × ${num(lerp(1, s.rw, s.u2))} = ${num(s.rz * lerp(1, s.rw, s.u2))}`, { color: 'output' });
  },
  focusAt(t, p) { return { at: this.state(t, p).tip, r: this.frameOf(p).r * 0.6 }; },
});

// ---------------------------------------------------------------- conjugate: the mirror
const conjugate = defScene({
  id: 'conjugate', title: 'Conjugate: mirror in the real axis', duration: 6,
  beats: [[0, 'z'], [1, 'fold over the real axis'], [3, 'the conjugate'], [3.5, 'z + z̄ lands on the real axis'], [4.8, 'z times z̄ is |z|²']],
  defaults: { z: [1.6, 1.1] },
  presets: { plain: {}, steep: { z: [0.8, 1.7] }, left: { z: [-1.4, 1.2] } },
  // fold: true keeps the frame on z and its mirror image, for moments that stop before the product z z̄ is shown.
  frameOf(p) { return fit([[0, 0], p.z, [p.z[0], -p.z[1]], ...(p.fold ? [] : [[abs(p.z) ** 2, 0]]), [2 * p.z[0], 0]], 1.3); },
  draw(g, t, p) {
    const z = p.z;
    const u = seg(t, 1, 3);
    const zb = [z[0], -z[1]];
    const fold = [z[0], z[1] * Math.cos(PI * u)];
    g.frame(this.frameOf(p)).axes();
    g.line([z[0], 0], z, { color: 'cart', dash: [3, 4], width: 1.4, alpha: 0.7 });
    g.arrow([0, 0], z, { color: 'cart', width: 2.6 });
    g.label(z, 'z', { color: 'cart' });
    if (u > 0) {
      g.line([z[0], 0], fold, { color: 'polar', dash: [3, 4], width: 1.4, alpha: 0.7 });
      g.arrow([0, 0], fold, { color: 'polar', width: 2.6, alpha: 0.35 + 0.65 * Math.abs(Math.cos(PI * u)) });
      g.dot(fold, { color: 'polar' });
      if (u >= 1) g.label(zb, 'z̄', { color: 'polar', dy: 16 });
    }
    if (t > 3.5 && t < 4.8) {
      const v = seg(t, 3.5, 4.4);
      const o = mix([0, 0], z, v);
      g.arrow(o, add(o, zb), { color: 'polar', width: 2, alpha: 0.8 });
      if (v >= 1) { g.dot([2 * z[0], 0], { color: 'output' }); g.label([2 * z[0], 0], `z + z̄ = 2 Re z = ${num(2 * z[0])}`, { color: 'output', dy: -12 }); }
    }
    if (t >= 4.8) {
      // z · z̄: turn z by the angle of z̄ (that is −θ), then stretch by |z|.
      const v1 = seg(t, 4.8, 5.4), v2 = seg(t, 5.4, 6);
      const th = arg(z), r = abs(z);
      const tip = polar(r * lerp(1, r, v2), th - th * v1);
      g.arc([0, 0], r, th, th - th * v1, { color: 'polar', width: 1.8, arrow: true });
      g.arrow([0, 0], tip, { color: 'output', width: 3 });
      g.dot(tip, { color: 'output' });
      if (v2 >= 1) g.label(tip, `z z̄ = |z|² = ${num(r * r)}`, { color: 'output', dy: -12, align: 'right', dx: 0 });
    }
  },
  focusAt(t, p) {
    const z = p.z;
    if (t < 3.5) return { at: [z[0], z[1] * Math.cos(PI * seg(t, 1, 3)) * 0.5], r: abs(z) * 1.3 };
    return { at: [z[0], 0], r: this.frameOf(p).r * 0.75 };
  },
});

// ---------------------------------------------------------------- address: Cartesian and polar, Euler's legs
const address = defScene({
  id: 'address', title: 'One point, two addresses', duration: 8,
  beats: [[0, 'the point'], [0.5, 'Cartesian: across x, up y'], [2, 'polar: turn by θ, stretch by r'], [4, 'the legs are r cos θ and r sin θ'], [5, 'once around the circle']],
  defaults: { r: 2, theta: PI / 3 },
  presets: {
    third: {},
    sixth: { r: 1, theta: PI / 6 },
    quarter: { r: 1, theta: PI / 4 },
    unit: { r: 1, theta: PI / 3 },
    second: { r: 2, theta: (3 * PI) / 4 },
    third3: { r: 2.2, theta: -(2 * PI) / 3 },
  },
  angle(t, p) { return p.theta + TAU * seg(t, 5, 8); },
  draw(g, t, p) {
    const th = this.angle(t, p);
    const z = polar(p.r, th);
    g.frame({ c: [0, 0], r: p.r * 1.35 }).axes();
    g.circle([0, 0], p.r, { color: 'polar', width: 1.2, alpha: 0.3 + 0.4 * ramp(t, 4.6, 5.2), dash: [3, 4] });
    if (t >= 5 && p.r === 1) for (const a of [PI / 6, PI / 4, PI / 3]) g.dot(polar(1, a), { color: 'seam', r: 2.5, halo: false });
    const u = seg(t, 0.5, 1.2), v = seg(t, 1.2, 2);
    if (u > 0) g.line([0, 0], [z[0] * u, 0], { color: 'cart', width: 3 });
    if (v > 0) g.line([z[0], 0], [z[0], z[1] * v], { color: 'cart', width: 3 });
    if (v >= 1) { g.label([z[0] / 2, 0], 'x', { color: 'cart', dy: 15, dx: -3 }); g.label([z[0], z[1] / 2], 'y', { color: 'cart' }); }
    const a = seg(t, 2, 3), b = seg(t, 3, 4);
    if (a > 0) {
      const done = t >= 4;
      g.arc([0, 0], 0, 0, done ? wrapPi(th) : th * a, { color: 'polar', pxr: 24, arrow: true, width: 2 });
      g.arrow([0, 0], polar(p.r * (done ? 1 : Math.max(0.12, b)), done ? th : th * a), { color: 'polar', width: 2.6 });
      if (b >= 1) { g.label(polar(p.r * 0.55, th), 'r', { color: 'polar', dx: -14, dy: -8 }); g.label(polar(0, 0), 'θ', { color: 'polar', dx: 28, dy: -10 }); }
    }
    g.dot(z, { color: 'text' });
    g.label(z, 'z', { color: 'text' });
    if (t >= 4) {
      const k = ease(ramp(t, 4, 4.8));
      const sc = 0.3 / p.r;
      g.bar(0, 0.84, Math.abs(z[0]) * sc * k, { color: 'cart' }).bar(0, 0.91, Math.abs(z[1]) * sc * k, { color: 'cart', alpha: 0.6 }).bar(0, 0.98, p.r * sc * k, { color: 'polar' });
      g.note(1, 0, `θ = ${piNum(wrapPi(th))}`, { color: 'polar' });
      g.note(1, 0.1, `x = r cos θ = ${num(z[0])}`, { color: 'cart' }).note(1, 0.2, `y = r sin θ = ${num(z[1])}`, { color: 'cart' });
    }
  },
  focusAt(t, p) { return { at: mix([0, 0], polar(p.r, this.angle(t, p)), 0.6), r: p.r * 0.95 }; },
});

// ---------------------------------------------------------------- staircase: arg z is the whole ladder, Arg z jumps
const staircase = defScene({
  id: 'staircase', title: 'The staircase: arg z and Arg z', duration: 8, panels: 2,
  beats: [[0, 'z starts'], [1.5, 'Arg jumps at the seam'], [4, 'one full turn: same point, angle + 2π'], [5.5, 'the second jump'], [7.6, 'two turns: angle + 4π']],
  defaults: { theta0: PI / 4, r: 1.5 },
  presets: { plain: {} },
  turn(t) { return (4 * PI * t) / 8; },
  draw(g, t, p) {
    const phi = this.turn(t);
    const th = p.theta0 + phi;
    const z = polar(p.r, th);
    const A = wrapPi(th);
    g.panel(0, 2, { c: [0, 0], r: p.r * 1.45 }, 'z').axes({ ticks: false });
    g.seam(PI);
    g.circle([0, 0], p.r, { color: 'seam', width: 1, alpha: 0.5 });
    g.arc([0, 0], 0, 0, th, { color: 'polar', pxr: 12, spiral: 1.6, width: 1.4, alpha: 0.45 });
    g.arc([0, 0], p.r * 0.62, 0, A, { color: 'polar', width: 3, arrow: true });
    g.arrow([0, 0], z, { color: 'text', width: 2 });
    g.dot(z, { color: 'input', r: 5.5 });
    g.label(z, 'z', { color: 'input' });
    g.note(0, 1, `Arg z = ${num(A)}`, { color: 'polar' });
    // The ladder: every member of arg z against the total turn; Arg is the one line that stays in (−π, π].
    g.panel(1, 2, { x: [0, 4 * PI], y: [-2.2 * PI, 5.4 * PI] }, 'angle');
    g.line([0, PI], [4 * PI, PI], { color: 'seam', dash: [5, 4], width: 1.4 }).line([0, -PI], [4 * PI, -PI], { color: 'seam', dash: [5, 4], width: 1.4 });
    g.label([0, PI], 'π', { color: 'muted', dx: -22, dy: 4, size: 11 }).label([0, -PI], '−π', { color: 'muted', dx: -26, dy: 4, size: 11 });
    g.path([[0, -PI], [4 * PI, -PI], [4 * PI, PI], [0, PI]], { close: true, fill: 'polar', fillAlpha: 0.07, width: 0 });
    for (let k = -3; k <= 1; k++) g.line([0, p.theta0 + TAU * k], [4 * PI, p.theta0 + 4 * PI + TAU * k], { color: 'polar', alpha: 0.28, width: 1.5 });
    const saw = [];
    for (let i = 0; i <= 400; i++) {
      const f = (phi * i) / 400;
      const y = wrapPi(p.theta0 + f);
      if (saw.length && saw[saw.length - 1] && Math.abs(saw[saw.length - 1][1] - y) > PI) saw.push(null);
      saw.push([f, y]);
    }
    g.path(saw, { color: 'polar', width: 3 });
    g.line([phi, -2.2 * PI], [phi, 5.4 * PI], { color: 'text', alpha: 0.35, width: 1 });
    for (let k = -3; k <= 1; k++) g.dot([phi, th + TAU * k], { color: 'polar', alpha: 0.45, r: 3, halo: false });
    g.dot([phi, th], { color: 'input', r: 4 });
    g.dot([phi, A], { color: 'polar', r: 5 });
    g.label([phi, A], 'Arg z', { color: 'polar', dy: 16 });
    g.label([phi, th], `total angle ${num(th)}`, { color: 'input' });
  },
  focusAt(t, p) {
    const z = polar(p.r, p.theta0 + this.turn(t));
    return { at: mix([0, 0], z, 0.7), r: p.r * 0.9, panel: 0 };
  },
});

// ---------------------------------------------------------------- powers: De Moivre's spiral
const powers = defScene({
  id: 'powers', title: 'Powers: turn and stretch, n times', duration: 6,
  beats: [[0, 'z'], [0.8, 'each power: turn by θ again, stretch by r again'], [5.2, 'the n-th power']],
  defaults: { r: 1.12, theta: PI / 5, n: 6 },
  presets: {
    grow: {},
    powersOfI: { r: 1, theta: PI / 2, n: 4 },
    shrink: { r: 0.82, theta: 0.75, n: 8 },
    unit: { r: 1, theta: TAU / 7, n: 7 },
    moduli: { r: 1.25, theta: 0.5, n: 5 },
  },
  exponent(t, p) { return 1 + (p.n - 1) * ramp(t, 0.8, 5.2); },
  draw(g, t, p) {
    const s = this.exponent(t, p);
    const at = (k) => polar(Math.pow(p.r, k), p.theta * k);
    const R = Math.max(1, Math.pow(p.r, p.n), p.r) * 1.25;
    g.frame({ c: [0, 0], r: R }).axes();
    g.circle([0, 0], 1, { color: 'seam', width: 1, dash: [3, 4], alpha: 0.7 });
    const curve = [];
    for (let i = 0; i <= 160; i++) curve.push(at(1 + ((s - 1) * i) / 160));
    g.path(curve, { color: 'polar', width: 1.6, alpha: 0.7 });
    for (let k = 1; k <= Math.floor(s + 1e-6); k++) {
      const z = at(k);
      g.line([0, 0], z, { color: 'cart', width: 1.2, alpha: 0.35 });
      g.dot(z, { color: k === 1 ? 'cart' : 'output', r: 4 });
      g.label(z, k === 1 ? 'z' : `z${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k] || '^' + k}`, { color: k === 1 ? 'cart' : 'output' });
    }
    g.arrow([0, 0], at(s), { color: 'output', width: 2.6 });
    const k = Math.floor(s + 1e-6);
    g.note(0, 1, `|z${k > 1 ? '^' + k : ''}| = ${num(Math.pow(p.r, k), 3)}   angle = ${k} × ${piNum(p.theta)}`, { color: 'text' });
  },
  focusAt(t, p) {
    const s = this.exponent(t, p);
    return { at: polar(Math.pow(p.r, s) * 0.75, p.theta * s), r: Math.max(1, Math.pow(p.r, p.n)) * 0.8 };
  },
});

// ---------------------------------------------------------------- roots: wind c once more, the root moves 1/n of a turn
const roots = defScene({
  id: 'roots', title: 'n-th roots: divide the staircase by n', duration: 8, panels: 2,
  beats: [[0, 'c and its first root'], [1, 'wind c once more: the root moves 2π/n'], [7, 'step n lands on step 0']],
  defaults: { n: 3, c: [0, 8] },
  presets: {
    cube: {},
    unity5: { n: 5, c: [1, 0] },
    unity6: { n: 6, c: [1, 0] },
    square: { n: 2, c: [0, 4] },
    fourth: { n: 4, c: [-4, 0] },
  },
  wind(t, p) { return TAU * p.n * ramp(t, 1, 7); },
  draw(g, t, p) {
    const phi = this.wind(t, p);
    const th = arg(p.c), R = abs(p.c), rho = Math.pow(R, 1 / p.n);
    g.panel(0, 2, { c: [0, 0], r: R * 1.4 }, 'c').axes({ ticks: false });
    g.circle([0, 0], R, { color: 'seam', width: 1, alpha: 0.5 });
    g.arc([0, 0], 0, 0, th + phi, { color: 'polar', pxr: 10, spiral: 22 / (TAU * p.n), width: 2 });
    g.arrow([0, 0], p.c, { color: 'cart', width: 2.4 });
    g.dot(polar(R, th + phi), { color: 'input', r: 4 });
    g.label(p.c, 'c', { color: 'cart' });
    g.note(0, 1, `angle of c: ${num(th)} + ${num(phi / TAU, 1)} turns`, { color: 'polar' });
    g.panel(1, 2, { c: [0, 0], r: rho * 1.45 }, 'the roots').axes({ ticks: false });
    g.circle([0, 0], rho, { color: 'polar', width: 1.4, alpha: 0.6 });
    const done = Math.floor(phi / TAU + 1e-6);
    for (let k = 0; k <= Math.min(done, p.n - 1); k++) {
      const w = polar(rho, (th + TAU * k) / p.n);
      g.line([0, 0], w, { color: 'output', width: 1.2, alpha: 0.4 });
      g.dot(w, { color: 'output', r: 4.5 });
      g.label(w, `k = ${k}`, { color: 'output', size: 11 });
    }
    const cur = polar(rho, (th + phi) / p.n);
    g.arc([0, 0], rho * 0.5, th / p.n, (th + phi) / p.n, { color: 'polar', width: 1.6, alpha: 0.7, arrow: true });
    g.arrow([0, 0], cur, { color: 'input', width: 2.4 });
    g.dot(cur, { color: 'input', r: 5 });
    if (done >= p.n) g.ring(polar(rho, th / p.n), { color: 'input', r: 10 });
    g.note(0, 1, `|root| = ${num(rho)}   step = 2π/${p.n}`, { color: 'text' });
  },
  focusAt(t, p) {
    const rho = Math.pow(abs(p.c), 1 / p.n);
    return { at: polar(rho * 0.7, (arg(p.c) + this.wind(t, p)) / p.n), r: rho * 0.95, panel: 1 };
  },
});

// ---------------------------------------------------------------- exp-point: e^(a + ib) = e^a e^(ib), then Euler
const expPoint = defScene({
  id: 'exp-point', title: 'e^(a + ib): stretch by e^a, turn by b', duration: 7, panels: 2,
  beats: [[0, 'z = a + ib'], [1, 'a sets the length: stretch to e^a'], [3, 'b sets the angle: turn by b'], [5, 'read off x + iy with Euler'], [6, 'every z + 2πik lands on the same point']],
  defaults: { a: 0.6, b: 2.2, ghosts: false },
  presets: {
    plain: {},
    solve: { a: Math.log(2), b: PI / 3, ghosts: true },
    quarter: { a: 1, b: PI / 2 },
    negative: { a: 0.5, b: -PI / 4 },
    period: { a: 0.3, b: 1, ghosts: true },
  },
  state(t, p) {
    const u = seg(t, 1, 3), v = seg(t, 3, 5);
    return { u, v, w: polar(Math.exp(p.a * u), p.b * v) };
  },
  draw(g, t, p) {
    const { a, b } = p;
    const s = this.state(t, p);
    const gh = p.ghosts ? seg(t, 6, 6.8) : 0;
    const lr = Math.max(Math.abs(a), Math.abs(b), 1) * 0.75 + 0.5;
    g.panel(0, 2, { c: [a / 2, b / 2], r: lerp(lr, Math.abs(b) + TAU + 0.6, gh) }, 'z').axes({ ticks: gh < 0.5 });
    g.line([0, 0], [a, 0], { color: 'cart', width: 3 }).line([a, 0], [a, b], { color: 'polar', width: 3 });
    g.label([a / 2, 0], `a = ${num(a)}`, { color: 'cart', dy: b >= 0 ? 16 : -12, dx: -12 }).label([a, b / 2], `b = ${num(b)}`, { color: 'polar', dy: b >= 0 ? -4 : 12 });
    if (gh > 0) for (const k of [-1, 1]) { g.dot([a, b + TAU * k], { color: 'input', alpha: 0.5 * gh }); g.label([a, b + TAU * k], `z ${k > 0 ? '+' : '−'} 2πi`, { color: 'input', alpha: gh }); }
    g.dot([a, b], { color: 'input', r: 5 });
    g.label([a, b], 'z', { color: 'input', dy: b >= 0 ? -8 : 18 });
    const R = Math.max(Math.exp(a), 1) * 1.35;
    g.panel(1, 2, { c: [0, 0], r: R }, 'w = e^z').axes();
    g.circle([0, 0], 1, { color: 'seam', width: 1, dash: [3, 4], alpha: 0.7 });
    g.dot([1, 0], { color: 'seam', r: 3 });
    g.line([0, 0], [Math.exp(a * s.u), 0], { color: 'cart', width: 3, alpha: s.v > 0 ? 0.35 : 1 });
    if (s.v > 0) {
      g.circle([0, 0], Math.exp(a), { color: 'cart', width: 1, alpha: 0.35 });
      g.arc([0, 0], Math.exp(a) * 0.45, 0, b * s.v, { color: 'polar', width: 2.4, arrow: true });
      g.arrow([0, 0], s.w, { color: 'output', width: 2.6 });
    }
    g.dot(s.w, { color: 'output', r: 5 });
    if (t >= 1 && t < 3) g.note(0, 1, `length e^a = ${num(Math.exp(a * s.u))}`, { color: 'cart' });
    if (t >= 3 && t < 5) g.note(0, 1, `angle ${num(b * s.v)} of ${num(b)}`, { color: 'polar' });
    if (t >= 5) {
      const k = seg(t, 5, 5.8);
      const w = s.w;
      g.line([0, 0], [w[0] * k, 0], { color: 'cart', width: 2, dash: [4, 3] }).line([w[0], 0], [w[0], w[1] * k], { color: 'cart', width: 2, dash: [4, 3] });
      g.note(0, 1, `e^a cos b + i e^a sin b = ${cnum(w)}`, { color: 'output' });
    }
  },
  focusAt(t, p) { return { at: mix([0, 0], this.state(t, p).w, 0.6), r: Math.max(Math.exp(p.a), 1) * 0.95, panel: 1 }; },
});

export const SCENES = [addScene, multiply, conjugate, address, staircase, powers, roots, expPoint];
