// js/motion/scenes/story-motion.js — the story "A function is a motion with a clock". One scene per chapter.
// Left the z-plane (input, green), right the w-plane (output, purple). A stroke is coloured by its clock: dark early,
// bright late, and its image keeps the same shades.
import { TAU, seg, ramp, lerp, add, sub, mul, div, abs, arg, polar, sample, mix, clamp } from '../util.js';
import { rampColor } from '../paint.js';
import { exact, exactC, deg } from '../story-num.js';
import { storyScene, card } from './story-kit.js';

const PI = Math.PI;
export const FNS = {
  sq: { label: 'z²', f: (z) => mul(z, z) },
  lin: { label: 'iz − 2i', f: (z) => sub(mul([0, 1], z), [0, 2]) },
  inv: { label: '1/z', f: (z) => div([1, 0], z) },
};
const fnChip = { key: 'fn', label: 'Function', options: Object.entries(FNS).map(([k, v]) => ({ label: `f(z) = ${v.label}`, value: k })) };
const fit = (pts, min = 2.2) => {
  let r = min, cx = 0, cy = 0;
  const ok = pts.filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]) && abs(q) < 40);
  for (const q of ok) r = Math.max(r, Math.abs(q[0] - cx) * 1.15 + 0.3, Math.abs(q[1] - cy) * 1.15 + 0.3);
  return { c: [cx, cy], r };
};
// A stroke drawn in clock colours: piece i of n gets the shade of its time.
function clockPath(g, pts, base, width = 3) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[i + 1];
    if (!a || !b || abs(sub(a, b)) > 5) continue;
    g.line(a, b, { color: rampColor(base, i / n), width });
  }
}

// ---------------------------------------------------------------- 1 a function is a motion
export const DOTS = [];
for (const x of [0.6, 1.1, 1.6]) for (const y of [-1.6, -0.8, 0, 0.8, 1.6]) DOTS.push([x, y]);
const motion = storyScene({
  id: 'mt-motion', title: 'A function is a motion', duration: 18.1, still: 14,
  defaults: { fn: 'sq' },
  chips: [fnChip],
  live: (p) => `f(z) = ${FNS[p.fn].label}: ${DOTS.length} points z land on ${DOTS.length} points w`,
  draw(g, t, p) {
    const F = FNS[p.fn].f;
    const W = DOTS.map(F);
    const u = (i) => seg(t, 3 + i * 0.45, 4.5 + i * 0.45);
    g.panel(0, 2, { c: [0.8, 0], r: 2.4 }, 'z = x + iy (input)').axes();
    DOTS.forEach((z, i) => g.dot(z, { color: 'input', r: 4.5, alpha: 1 - 0.6 * u(i) }));
    g.note(0.98, 0.02, 'every point is picked up', { color: 'input', size: 13, align: 'right' });
    g.panel(1, 2, fit(W, 2.2), `w = f(z) = ${FNS[p.fn].label} (output)`).axes();
    DOTS.forEach((z, i) => { if (u(i) > 0) g.dot(W[i], { color: 'output', r: 4.5, alpha: u(i) }); });
    g.note(0.98, 0.02, 'and put down somewhere else', { color: 'output', size: 13, align: 'right', alpha: seg(t, 6, 7) });
  },
});

// ---------------------------------------------------------------- 2 a stroke carries a clock
export const stroke = (s) => [0.5 + 2 * s, 1.4 * Math.sin(2.5 * PI * s)];
const strokeS = storyScene({
  id: 'mt-stroke', title: 'A stroke carries a clock', duration: 20.5, still: 16,
  defaults: { fn: 'sq', s: 0.52 },
  chips: [fnChip],
  drag: [{ key: 's', panel: 0, at: (p) => stroke(p.s), set: (p, z) => { let best = 0, bd = Infinity; for (let i = 0; i <= 200; i++) { const d = abs(sub(stroke(i / 200), z)); if (d < bd) { bd = d; best = i / 200; } } return { s: best }; }, label: 'the clock dot' }],
  live: (p) => { const z = stroke(p.s), w = FNS[p.fn].f(z); return `t = ${p.s.toFixed(2)}: z(t) = ${exactC(z)} → f(z(t)) = ${exactC(w)}`; },
  draw(g, t, p) {
    const F = FNS[p.fn].f;
    const zs = sample(stroke, 0, 1, 120), ws = zs.map(F);
    const draw = seg(t, 1.5, 6);
    // While it plays the clock runs once; at rest it sits where the student put it.
    const s = t < 16 ? seg(t, 8, 15) : p.s;
    g.panel(0, 2, { c: [1.4, 0], r: 2.2 }, 'z = x + iy').axes();
    clockPath(g, zs.slice(0, Math.max(2, Math.round(120 * draw) + 1)), 'input', 3.4);
    const zAt = stroke(s), wAt = F(zAt);
    if (t >= 8) { g.dot(zAt, { color: 'input', r: 6 }); g.label(zAt, `t = ${s.toFixed(2)}`, { color: 'input', size: 13 }); }
    g.panel(1, 2, fit(ws, 2.2), `w = ${FNS[p.fn].label}`).axes();
    const push = seg(t, 5, 8);
    if (push > 0) clockPath(g, ws.slice(0, Math.max(2, Math.round(120 * push) + 1)), 'output', 3.4);
    if (t >= 8) { g.dot(wAt, { color: 'output', r: 6 }); g.label(wAt, `t = ${s.toFixed(2)}`, { color: 'output', size: 13 }); }
    g.note(0.02, 0.98, 'dark = early, bright = late', { size: 12, color: 'muted', align: 'left' });
  },
});

// ---------------------------------------------------------------- 3 linear: one turn, one slide
export const linImage = (a, y, turn = 1, slide = 1) => add(mul(polar(1, (PI / 2) * turn), [a, y]), [0, -2 * slide]);
const linear = storyScene({
  id: 'mt-linear', title: 'Linear: one turn, one slide', duration: 22.4, still: 18,
  defaults: { a: 2 },
  drag: [{ key: 'a', panel: 0, at: (p) => [p.a, 0], set: (p, z) => ({ a: clamp(Math.round(z[0] * 4) / 4, -2.5, 2.5) }), label: 'the line' }],
  live: (p) => `the line x = ${exact(p.a)} lands on the line v = ${exact(p.a - 2)}: w = i(${exact(p.a)} + iy) − 2i = −y${Math.abs(p.a - 2) < 1e-12 ? '' : `${p.a - 2 < 0 ? ' − ' : ' + '}${exactC([0, Math.abs(p.a - 2)])}`}`,
  draw(g, t, p) {
    const ys = sample((u) => lerp(-2.2, 2.2, u), 0, 1, 40);
    const zs = ys.map((y) => [p.a, y]);
    g.panel(0, 2, { c: [0, 0], r: 2.8 }, 'z = x + iy').axes();
    clockPath(g, zs, 'input', 3.4);
    for (let k = 0; k <= 4; k++) g.dot(zs[k * 10], { color: rampColor('input', k / 4), r: 4 });
    g.label([p.a, 2.2], `x = ${exact(p.a)}`, { color: 'input', size: 14, dy: 14 });
    const turn = seg(t, 3, 8), slide = seg(t, 9, 13);
    g.panel(1, 2, { c: [0, 0], r: 2.8 }, 'w = iz − 2i = i(z − 2)').axes();
    const ws = ys.map((y) => linImage(p.a, y, turn, slide));
    clockPath(g, ws, 'output', 3.4);
    for (let k = 0; k <= 4; k++) g.dot(ws[k * 10], { color: rampColor('output', k / 4), r: 4 });
    // The two moves, as arrows from 0: a quarter turn, then a slide down 2.
    if (turn > 0 && slide === 0) g.arc([0, 0], 0.6, 0, (PI / 2) * turn, { color: 'polar', width: 2.6, arrow: true });
    if (slide > 0) g.arrow([0, 0], [0, -2 * slide], { color: 'cart', width: 2.6 });
    g.note(0.02, 0.98, slide > 0 ? 'slide: −2i' : turn > 0 ? 'turn: × i' : '', { color: slide > 0 ? 'cart' : 'polar', size: 13, align: 'left' });
  },
});

// ---------------------------------------------------------------- 4 z squared: a line bends
export const sqLine = (y) => mul([2, y], [2, y]);
const square = storyScene({
  id: 'mt-square', title: 'z²: a line bends', duration: 22.3, still: 18,
  defaults: { y: 1.25 },
  drag: [{ key: 'y', panel: 0, at: (p) => [2, p.y], set: (p, z) => ({ y: clamp(z[1], -2.4, 2.4) }), label: 'the point' }],
  live: (p) => { const z = [2, p.y], w = sqLine(p.y); return `z = ${exactC(z)}: r = ${abs(z).toFixed(2)}, θ = ${deg(arg(z))}° → w = ${exactC(w)}: r² = ${abs(w).toFixed(2)}, 2θ = ${deg(arg(w))}°`; },
  draw(g, t, p) {
    const ys = sample((u) => lerp(-2.4, 2.4, u), 0, 1, 60);
    const push = seg(t, 2, 7);
    const y = t < 18 ? lerp(-2.4, 2.4, seg(t, 8, 15)) : p.y;
    const z = [2, y], w = sqLine(y);
    g.panel(0, 2, { c: [1, 0], r: 2.8 }, 'z = x + iy').axes();
    clockPath(g, ys.map((v) => [2, v]), 'input', 3.4);
    g.label([2, 2.4], 'x = 2', { color: 'input', size: 14, dy: 14 });
    const pol = seg(t, 9, 10);
    if (pol > 0) {
      g.line([0, 0], z, { color: 'polar', width: 2.2, alpha: pol });
      g.arc([0, 0], 0.5, 0, arg(z), { color: 'polar', width: 2, alpha: pol });
      g.circle([0, 0], abs(z), { color: 'polar', width: 1, alpha: 0.35 * pol });
    }
    g.dot(z, { color: 'input', r: 6 });
    g.label(z, `r = ${abs(z).toFixed(2)}, θ = ${deg(arg(z))}°`, { color: 'polar', size: 13 });
    g.panel(1, 2, { c: [-1, 0], r: 10.5 }, 'w = z²').axes();
    const ws = ys.map(sqLine);
    clockPath(g, ws.slice(0, Math.max(2, Math.round(60 * push) + 1)), 'output', 3.4);
    g.ring([0, 0], { color: 'text', r: 5 });
    g.label([0, 0], 'focus 0', { size: 13, dx: -60, dy: 18 });
    if (pol > 0) {
      g.line([0, 0], w, { color: 'polar', width: 2.2, alpha: pol });
      g.arc([0, 0], 1.6, 0, arg(w), { color: 'polar', width: 2, alpha: pol });
      g.circle([0, 0], abs(w), { color: 'polar', width: 1, alpha: 0.35 * pol });
    }
    g.dot(w, { color: 'output', r: 6 });
    g.label(w, `r² = ${abs(w).toFixed(2)}, 2θ = ${deg(arg(w))}°`, { color: 'polar', size: 13 });
    if (push >= 1) g.note(0.98, 0.02, 'u = 4 − v²/16', { color: 'output', size: 14, align: 'right' });
  },
});

// ---------------------------------------------------------------- 5 1/z: a circle opens into a line
// The circle |z − 1| = 1 through 0: z = 1 + e^{iφ} = 2 cos θ e^{iθ} with θ = φ/2.
export const onCircle = (phi) => add([1, 0], polar(1, phi));
const inverse = storyScene({
  id: 'mt-inverse', title: '1/z: a circle opens into a line', duration: 24.8, still: 20,
  defaults: { phi: 1.2 },
  drag: [{ key: 'phi', panel: 0, at: (p) => onCircle(p.phi), set: (p, z) => ({ phi: clamp(arg(sub(z, [1, 0])), -3.0, 3.0) }), label: 'the point' }],
  live: (p) => { const z = onCircle(p.phi), w = div([1, 0], z); return `z = ${exactC(z)}: r = ${abs(z).toFixed(2)} → 1/r = ${(1 / abs(z)).toFixed(2)}, θ = ${deg(arg(z))}° → −θ = ${deg(-arg(z))}° · 1/z = ${exactC(w)}, Re w = ${exact(w[0])}`; },
  draw(g, t, p) {
    const phi = t < 20 ? lerp(-2.9, 2.9, seg(t, 3, 18)) : p.phi;
    const z = onCircle(phi), w = div([1, 0], z);
    g.panel(0, 2, { c: [1, 0], r: 1.7 }, 'z: |z − 1| = 1').axes();
    const zs = sample(onCircle, -PI, PI, 120);
    clockPath(g, zs, 'input', 3.2);
    g.dot([0, 0], { color: 'text', r: 4 });
    g.label([0, 0], '0', { size: 13, dx: -14 });
    g.dot(z, { color: 'input', r: 6 });
    g.label(z, `r = ${abs(z).toFixed(2)}, θ = ${deg(arg(z))}°`, { color: 'polar', size: 13 });
    g.panel(1, 2, { c: [0.5, 0], r: 2.2 }, 'w = 1/z').axes();
    const ws = sample((u) => div([1, 0], onCircle(u)), -PI + 0.02, PI - 0.02, 120);
    const show = seg(t, 2, 6);
    clockPath(g, ws.slice(0, Math.max(2, Math.round(120 * show) + 1)), 'output', 3.2);
    g.arrow([0.5, 1.2], [0.5, 2.1], { color: 'output', width: 2 });
    g.arrow([0.5, -1.2], [0.5, -2.1], { color: 'output', width: 2 });
    g.label([0.5, 1.9], 'to infinity', { color: 'output', size: 13 });
    g.label([0.5, -1.9], 'to infinity', { color: 'output', size: 13, dy: 16 });
    g.dot(w, { color: 'output', r: 6 });
    g.label(w, `1/r = ${(1 / abs(z)).toFixed(2)}, −θ = ${deg(-arg(z))}°`, { color: 'polar', size: 13 });
    g.note(0.98, 0.2, 'Re w = 1/2', { color: 'output', size: 14, align: 'right', alpha: seg(t, 8, 9) });
  },
});

// ---------------------------------------------------------------- 6 on paper: three steps
export const paper = (y) => ({ u: 4 - y * y, v: 4 * y, back: 4 - (4 * y) ** 2 / 16 });
const onPaper = storyScene({
  id: 'mt-paper', title: 'On paper: three steps', duration: 29, still: 25,
  defaults: { y: 1 },
  drag: [{ key: 'y', panel: 0, at: (p) => [2, p.y], set: (p, z) => ({ y: clamp(Math.round(z[1] * 4) / 4, -2.5, 2.5) }), label: 'z' }],
  live: (p) => { const P = paper(p.y); return `y = ${exact(p.y)}: u = 4 − y² = ${exact(P.u)}, v = 4y = ${exact(P.v)}; 4 − v²/16 = ${exact(P.back)}`; },
  draw(g, t, p) {
    const P = paper(p.y);
    g.panel(0, 2, { c: [0, 0], r: 10.5 }, 'z (green) and w = z² (purple)').axes();
    const ys = sample((u) => lerp(-2.6, 2.6, u), 0, 1, 60);
    clockPath(g, ys.map((y) => [2, y]), 'input', 3);
    clockPath(g, ys.map((y) => [4 - y * y, 4 * y]), 'output', 3);
    g.dot([2, p.y], { color: 'input', r: 6 });
    g.dot([P.u, P.v], { color: 'output', r: 6 });
    g.label([P.u, P.v], `(${exact(P.u)}, ${exact(P.v)})`, { color: 'output', size: 13 });
    const k = t < 4 ? 0 : t < 10 ? 1 : t < 17 ? 2 : 3;
    const hi = (j) => (k === j ? 1 : k > j ? 0.75 : 0.25);
    card(g, 1, 2, [
      { t: '1  Parametrize', weight: 700, a: hi(1), c: k === 1 ? 'polar' : 'text' },
      { t: `z = 2 + iy   (y = ${exact(p.y)})`, c: 'input', a: hi(1) },
      { t: '2  Push forward', weight: 700, gap: 0.3, a: hi(2), c: k === 2 ? 'polar' : 'text' },
      { t: `u = 4 − y² = ${exact(P.u)},  v = 4y = ${exact(P.v)}`, c: 'output', a: hi(2) },
      { t: '3  Eliminate y', weight: 700, gap: 0.3, a: hi(3), c: k === 3 ? 'polar' : 'text' },
      { t: `y = v/4,  u = 4 − v²/16 = ${exact(P.back)}`, c: 'output', a: hi(3) },
    ]);
  },
});

export const SCENES = [motion, strokeS, linear, square, inverse, onPaper];
