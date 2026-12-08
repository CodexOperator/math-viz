// js/motion/scenes/story-addresses.js — the story "One point, two addresses": one scene per chapter.
// The dot is z = −1 + i√3. Blue is Cartesian, orange is polar, green is the input, purple the output.
import { TAU, seg, ramp, lerp, add, mul, abs, arg, polar, sample, mix, wrapPi } from '../util.js';
import { exact, exactC, deg } from '../story-num.js';
import { storyScene, card } from './story-kit.js';

const PI = Math.PI;
const Z0 = [-1, Math.sqrt(3)];

// "1 step left", "√3 steps up": the Cartesian slide to z, in words.
export function moves(z) {
  const [x, y] = z;
  const n = (v) => exact(Math.abs(v));
  const steps = (v) => (Math.abs(Math.abs(v) - 1) < 1e-9 ? 'step' : 'steps');
  return {
    xmove: Math.abs(x) < 1e-9 ? 'no step sideways' : `${n(x)} ${steps(x)} ${x < 0 ? 'left' : 'right'}`,
    ymove: Math.abs(y) < 1e-9 ? 'no step up' : `${n(y)} ${steps(y)} ${y < 0 ? 'down' : 'up'}`,
  };
}
// The angle as a multiple of π where it is one: "2π/3".
export function piName(th) {
  for (const q of [1, 2, 3, 4, 6, 12]) {
    const p = (th / PI) * q;
    if (Math.abs(p - Math.round(p)) < 1e-9) {
      const k = Math.round(p);
      if (k === 0) return '0';
      const top = `${k < 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}π`;
      return q === 1 ? top : `${top}/${q}`;
    }
  }
  return exact(th);
}
// ' + 2' or ' − 2': a sum term with its own sign, so no '+ −' is ever shown.
const plus = (v, f = exact) => (v < -1e-12 ? ` − ${f(-v)}` : ` + ${f(v)}`);

const frameFor = (pts, min = 2.4) => {
  let r = min;
  for (const z of pts) r = Math.max(r, Math.abs(z[0]) * 1.2 + 0.3, Math.abs(z[1]) * 1.2 + 0.3);
  return { c: [0, 0], r };
};
const dragZ = { key: 'z', panel: 0, at: (p) => p.z, set: (p, z) => ({ z: abs(z) < 0.15 ? polar(0.15, arg(z)) : z }), label: 'z' };

function cartDrawing(g, z, u1, u2, o = {}) {
  const [x, y] = z;
  if (u1 > 0) {
    g.arrow([0, 0], [x * u1, 0], { color: 'cart', width: 3.2 });
    if (u1 > 0.6 && !o.quiet) g.label([x / 2, 0], `${x < 0 ? 'left' : 'right'} ${exact(Math.abs(x))}`, { color: 'cart', align: 'center', dy: y >= 0 ? 22 : -10, size: 14 });
  }
  if (u2 > 0) {
    g.arrow([x, 0], [x, y * u2], { color: 'cart', width: 3.2 });
    if (u2 > 0.6 && !o.quiet) g.label([x, y / 2], `${y < 0 ? 'down' : 'up'} ${exact(Math.abs(y))}`, { color: 'cart', align: x < 0 ? 'right' : 'left', dx: x < 0 ? -10 : 10, size: 14 });
  }
  if (u2 >= 1) {
    g.line([0, y], z, { color: 'cart', dash: [4, 4], width: 1.4, alpha: 0.8 });
    g.label([0, y], `y = ${exact(y)}`, { color: 'cart', align: x < 0 ? 'left' : 'right', dx: x < 0 ? 6 : -6, size: 13 });
    g.label([x, 0], `x = ${exact(x)}`, { color: 'cart', align: x < 0 ? 'right' : 'left', dx: x < 0 ? -6 : 6, dy: y >= 0 ? -6 : 16, size: 13 });
  }
}
function polarDrawing(g, z, u1, u2, o = {}) {
  const r = abs(z), th = arg(z);
  const a = th * u1;
  const len = lerp(1, r, u2);
  if (o.circle !== false) g.circle([0, 0], r, { color: 'polar', width: 1.2, alpha: 0.35 });
  if (u1 > 0) g.arc([0, 0], Math.min(0.55, r * 0.4), 0, a, { color: 'polar', width: 2.6, arrow: true });
  g.arrow([0, 0], polar(len, a), { color: 'polar', width: 3.2 });
  if (u1 > 0.6) g.label(polar(Math.min(0.55, r * 0.4) + 0.15, a / 2), `θ = ${piName(th)} = ${deg(th)}°`, { color: 'polar', size: 13, dx: 4 });
  if (u2 > 0.6) g.label(polar(len / 2, a), `r = ${exact(r)}`, { color: 'polar', size: 13, align: 'right', dx: -10, dy: -4 });
}

// ---------------------------------------------------------------- 1 one dot
const dot = storyScene({
  id: 'ta-dot', title: 'One dot', duration: 18.4, still: 15,
  defaults: { z: Z0 },
  facts: (p) => ({ z: exactC(p.z) }),
  draw(g, t, p) {
    g.panel(0, 2, frameFor([p.z]), 'z-plane').axes();
    const a = seg(t, 0.5, 2);
    if (a > 0) g.dot(p.z, { color: 'input', r: 6 * a + 0.5 });
    if (a > 0.5) g.label(p.z, 'z', { color: 'input', size: 15 });
    card(g, 1, 2, [
      { t: 'One dot', weight: 700, size: 1.15 },
      { t: `z = ${exactC(p.z)}`, c: 'input', a: seg(t, 1.5, 3) },
      { t: 'Where is it?', gap: 0.6, a: seg(t, 9, 10) },
      { t: 'Cartesian address', c: 'cart', weight: 700, a: seg(t, 10, 11) },
      { t: 'polar address', c: 'polar', weight: 700, a: seg(t, 11, 12) },
    ]);
  },
});

// ---------------------------------------------------------------- 2 the Cartesian address
const cart = storyScene({
  id: 'ta-cart', title: 'The Cartesian address', duration: 21.1, still: 16,
  defaults: { z: Z0 },
  drag: [dragZ],
  facts: (p) => ({ ...moves(p.z), x: exact(p.z[0]), y: exact(p.z[1]) }),
  live: (p) => `z = ${exactC(p.z)}: x = ${exact(p.z[0])}, y = ${exact(p.z[1])}`,
  draw(g, t, p) {
    g.panel(0, 2, frameFor([p.z]), 'z-plane').axes();
    const grid = seg(t, 15, 17);
    if (grid > 0) {
      const b = g.bounds();
      for (let x = Math.ceil(b.x0); x <= b.x1; x++) g.line([x, b.y0], [x, b.y1], { color: 'cart', width: 1, alpha: 0.25 * grid });
      for (let y = Math.ceil(b.y0); y <= b.y1; y++) g.line([b.x0, y], [b.x1, y], { color: 'cart', width: 1, alpha: 0.25 * grid });
    }
    g.dot([0, 0], { color: 'cart', r: 3.5 });
    cartDrawing(g, p.z, seg(t, 2, 5), seg(t, 5.5, 8.5));
    g.dot(p.z, { color: 'input', r: 6 });
    g.label(p.z, 'z', { color: 'input', size: 15 });
    card(g, 1, 2, [
      { t: 'Cartesian address', c: 'cart', weight: 700, size: 1.15 },
      { t: `(x, y) = (${exact(p.z[0])}, ${exact(p.z[1])})`, c: 'cart', a: seg(t, 9, 10.5) },
      { t: `z = x + iy = ${exactC(p.z)}`, c: 'cart', a: seg(t, 11, 12.5) },
      { t: `a slide: ${moves(p.z).xmove}, then ${moves(p.z).ymove}`, a: seg(t, 12.5, 13.5) },
      { t: 'blue = Cartesian: drop lines, axes, grid', c: 'cart', size: 0.8, gap: 0.5, a: seg(t, 15, 16.5) },
    ]);
  },
});

// ---------------------------------------------------------------- 3 the polar address
const pol = storyScene({
  id: 'ta-polar', title: 'The polar address', duration: 19.9, still: 15,
  defaults: { z: Z0 },
  drag: [dragZ],
  facts: (p) => ({ deg: deg(arg(p.z)), r: exact(abs(p.z)), thetaPi: piName(arg(p.z)) }),
  live: (p) => `z = ${exactC(p.z)}: r = ${exact(abs(p.z))}, θ = ${piName(arg(p.z))} = ${deg(arg(p.z))}°`,
  draw(g, t, p) {
    g.panel(0, 2, frameFor([p.z]), 'z-plane').axes();
    const u1 = seg(t, 1.5, 5.5), u2 = seg(t, 6, 9);
    g.dot([1, 0], { color: 'polar', r: 3.5 });
    if (t < 2) g.label([1, 0], '1', { color: 'polar', size: 14, dy: 16 });
    polarDrawing(g, p.z, u1, u2);
    const fin = seg(t, 9, 10);
    g.dot(p.z, { color: 'input', r: 6, alpha: 0.35 + 0.65 * fin });
    g.label(p.z, 'z', { color: 'input', size: 15 });
    card(g, 1, 2, [
      { t: 'polar address', c: 'polar', weight: 700, size: 1.15 },
      { t: `(r, θ) = (${exact(abs(p.z))}, ${piName(arg(p.z))})`, c: 'polar', a: seg(t, 9.5, 11) },
      { t: `turn θ = ${deg(arg(p.z))}°`, c: 'polar', a: seg(t, 2, 3) },
      { t: `stretch to r = ${exact(abs(p.z))}`, c: 'polar', a: seg(t, 6, 7) },
      { t: 'orange = polar: ray, arc, circles', c: 'polar', size: 0.8, gap: 0.5, a: seg(t, 13, 14.5) },
    ]);
  },
});

// ---------------------------------------------------------------- 4 both at once
const both = storyScene({
  id: 'ta-both', title: 'Both at once', duration: 21.9, still: 16,
  defaults: { z: Z0 },
  drag: [dragZ],
  facts: (p) => ({ ...moves(p.z), deg: deg(arg(p.z)), r: exact(abs(p.z)) }),
  live: (p) => `x = r cos θ: ${exact(p.z[0])} = ${exact(abs(p.z))} cos ${deg(arg(p.z))}° · y = r sin θ: ${exact(p.z[1])} = ${exact(abs(p.z))} sin ${deg(arg(p.z))}°`,
  draw(g, t, p) {
    g.panel(0, 2, frameFor([p.z]), 'z-plane').axes();
    cartDrawing(g, p.z, seg(t, 2, 4), seg(t, 4, 6), { quiet: true });
    polarDrawing(g, p.z, seg(t, 7, 9.5), seg(t, 7, 9.5));
    g.dot(p.z, { color: 'input', r: 6 });
    g.label(p.z, 'z', { color: 'input', size: 15 });
    const r = abs(p.z), th = arg(p.z);
    card(g, 1, 2, [
      { t: 'Same dot', weight: 700, size: 1.15 },
      { t: `(x, y) = (${exact(p.z[0])}, ${exact(p.z[1])})`, c: 'cart', a: seg(t, 2, 3) },
      { t: `(r, θ) = (${exact(r)}, ${piName(th)})`, c: 'polar', a: seg(t, 7, 8) },
      { t: `${exact(p.z[0])} = ${exact(r)} cos ${deg(th)}°`, gap: 0.4, a: seg(t, 11, 12) },
      { t: `${exact(p.z[1])} = ${exact(r)} sin ${deg(th)}°`, a: seg(t, 12.5, 13.5) },
      { t: 'one dot, two addresses: they agree', c: 'input', size: 0.85, gap: 0.4, a: seg(t, 16, 17) },
    ]);
  },
});

// ---------------------------------------------------------------- 5 adding is a slide
export function addData(p) {
  const sum = add(p.z, p.w);
  return { sum, r: abs(sum), th: arg(sum) };
}
const addS = storyScene({
  id: 'ta-add', title: 'Adding is a slide', duration: 19.6, still: 14,
  defaults: { z: Z0, w: [2, -1] },
  drag: [{ key: 'w', panel: 0, at: (p) => add(p.z, p.w), set: (p, s) => ({ w: [s[0] - p.z[0], s[1] - p.z[1]] }), label: 'z + w' }],
  facts: (p) => ({ w: exactC(p.w) }),
  live: (p) => { const D = addData(p); return `(${exactC(p.z)}) + (${exactC(p.w)}) = ${exactC(D.sum)} · polar: r = ${exact(D.r)}, θ = ${deg(D.th)}°`; },
  draw(g, t, p) {
    const D = addData(p);
    const u = seg(t, 2, 6);
    const shift = mix([0, 0], p.w, u);
    g.panel(0, 2, frameFor([p.z, D.sum]), 'z-plane').axes();
    const b = g.bounds();
    // The lattice of the plane rides along with the slide.
    for (let x = Math.floor(b.x0) - 3; x <= b.x1 + 3; x++) for (let y = Math.floor(b.y0) - 3; y <= b.y1 + 3; y++) {
      g.dot(add([x, y], shift), { color: 'cart', r: 1.8, halo: false, alpha: 0.55 });
    }
    g.dot(p.z, { color: 'input', r: 4, alpha: 0.4 });
    if (u > 0) g.arrow(p.z, add(p.z, shift), { color: 'cart', width: 3 });
    const at = add(p.z, shift);
    g.dot(at, { color: u >= 1 ? 'output' : 'input', r: 6 });
    g.label(at, u >= 1 ? `z + (${exactC(p.w)})` : 'z', { color: u >= 1 ? 'output' : 'input', size: 14 });
    card(g, 1, 2, [
      { t: 'Add: a slide', c: 'cart', weight: 700, size: 1.15 },
      { t: `(${exactC(p.z)}) + (${exactC(p.w)})`, c: 'cart', a: seg(t, 1, 2) },
      { t: `= (${exact(p.z[0])}${plus(p.w[0])}) + (${exact(p.z[1])}${plus(p.w[1])})i`, c: 'cart', a: seg(t, 7, 8) },
      { t: `≈ ${exactC([Number(D.sum[0].toFixed(2)), Number(D.sum[1].toFixed(2))])}`, c: 'cart', a: seg(t, 8.5, 9.5) },
      { t: `in polar: r = ${D.r.toFixed(2)}, θ = ${deg(D.th)}°, no tidy rule`, c: 'polar', size: 0.85, gap: 0.5, a: seg(t, 11, 12.5) },
    ]);
  },
});

// ---------------------------------------------------------------- 6 multiplying is a move
export function mulData(p) {
  const prod = mul(p.z, p.w);
  return { prod, rw: abs(p.w), aw: arg(p.w), sum: arg(p.z) + arg(p.w), len: abs(p.z) * abs(p.w) };
}
const mulS = storyScene({
  id: 'ta-mul', title: 'Multiplying is a move', duration: 23.3, still: 16,
  defaults: { z: Z0, w: [1, 1] },
  drag: [{ key: 'w', panel: 0, at: (p) => p.w, set: (p, w) => ({ w: abs(w) < 0.2 ? polar(0.2, arg(w)) : w }), label: 'w' }],
  facts: (p) => { const D = mulData(p); return { w: exactC(p.w), rw: exact(D.rw), aw: deg(D.aw), az: deg(arg(p.z)), sum: deg(D.sum) }; },
  live: (p) => { const D = mulData(p); return `z · (${exactC(p.w)}) = ${exactC([Number(D.prod[0].toFixed(2)), Number(D.prod[1].toFixed(2))])} · length ${exact(abs(p.z))} × ${exact(D.rw)} = ${exact(D.len)} · angle ${deg(arg(p.z))}°${plus(D.aw, deg)}° = ${deg(D.sum)}°`; },
  draw(g, t, p) {
    const D = mulData(p);
    const u1 = seg(t, 3, 7), u2 = seg(t, 7.5, 10.5);
    const k = lerp(1, D.rw, u2), a = D.aw * u1;
    const move = (q) => mul(q, polar(k, a));
    g.panel(0, 2, frameFor([p.z, D.prod, p.w], 2.6), 'z-plane').axes();
    // The polar grid turns and stretches with the plane.
    for (const R of [1, 2, 3]) g.path(sample((s) => move(polar(R, s)), 0, TAU, 72), { color: 'polar', width: 1, alpha: 0.3, dash: [4, 5] });
    for (let j = 0; j < 12; j++) g.line([0, 0], move(polar(3.2, (j * TAU) / 12)), { color: 'polar', width: 1, alpha: 0.18 });
    // A small square near z shows the turn as well as the stretch.
    const sq = [[0, 0], [0.4, 0], [0.4, 0.4], [0, 0.4]].map((q) => move(add(p.z, [q[0] - 0.2, q[1] - 0.2])));
    g.path(sq, { close: true, color: 'polar', width: 2, fill: 'polar', fillAlpha: 0.18 });
    g.dot(p.z, { color: 'input', r: 4, alpha: 0.4 });
    g.arc([0, 0], 0.5, 0, arg(p.z), { color: 'polar', width: 2, alpha: 0.6 });
    if (u1 > 0) g.arc([0, 0], 0.75, arg(p.z), arg(p.z) + a, { color: 'polar', width: 2.6, arrow: true });
    const at = move(p.z);
    g.dot(at, { color: u2 >= 1 ? 'output' : 'input', r: 6 });
    g.label(at, u2 >= 1 ? `z(${exactC(p.w)})` : 'z', { color: u2 >= 1 ? 'output' : 'input', size: 14 });
    g.dot(p.w, { color: 'polar', r: 5 });
    g.label(p.w, 'w', { color: 'polar', size: 14 });
    card(g, 1, 2, [
      { t: 'Multiply: a move', c: 'polar', weight: 700, size: 1.15 },
      { t: `× (${exactC(p.w)}) = ${exact(D.rw)} at ${deg(D.aw)}°`, c: 'polar', a: seg(t, 1, 2) },
      { t: `${deg(arg(p.z))}°${plus(D.aw, deg)}° = ${deg(D.sum)}°`, c: 'polar', a: seg(t, 11, 12) },
      { t: `${exact(abs(p.z))} · ${exact(D.rw)} = ${exact(D.len)}`, c: 'polar', a: seg(t, 12.5, 13.5) },
      { t: `z(${exactC(p.w)}) ≈ ${exactC([Number(D.prod[0].toFixed(2)), Number(D.prod[1].toFixed(2))])}`, c: 'cart', a: seg(t, 14, 15) },
    ]);
  },
});

// ---------------------------------------------------------------- 7 which address makes this easy?
const choose = storyScene({
  id: 'ta-choose', title: 'Which address?', duration: 20.3, still: 16,
  defaults: {},
  draw(g, t) {
    card(g, 0, 2, [
      { t: 'Cartesian: a slide', c: 'cart', weight: 700, size: 1.15 },
      { t: 'z₁ + z₂', c: 'cart', a: seg(t, 3, 4) },
      { t: 'z₁ − z₂', c: 'cart', a: seg(t, 3.5, 4.5) },
      { t: '|z₁ − z₂|  (distance)', c: 'cart', a: seg(t, 4, 5) },
      { t: 'do the work here, then translate back', size: 0.8, gap: 0.6, a: seg(t, 10, 11) },
    ]);
    card(g, 1, 2, [
      { t: 'polar: a move', c: 'polar', weight: 700, size: 1.15 },
      { t: 'z₁z₂,  z₁/z₂', c: 'polar', a: seg(t, 6, 7) },
      { t: 'zⁿ', c: 'polar', a: seg(t, 6.5, 7.5) },
      { t: 'ⁿ√z', c: 'polar', a: seg(t, 7, 8) },
      { t: 'do the work here, then translate back', size: 0.8, gap: 0.6, a: seg(t, 10, 11) },
    ]);
  },
});

// ---------------------------------------------------------------- 8 Euler's formula
export function eulerData(p) {
  return { e: polar(1, p.th), z: polar(p.r, p.th) };
}
const euler = storyScene({
  id: 'ta-euler', title: "Euler's formula", duration: 20.4, still: 16,
  defaults: { th: (2 * PI) / 3, r: 2 },
  drag: [{ key: 'th', panel: 0, at: (p) => polar(1, p.th), set: (p, z) => ({ th: arg(z) }), label: 'eⁱᶿ' }],
  facts: () => ({}),
  live: (p) => { const D = eulerData(p); return `θ = ${deg(p.th)}°: e^{iθ} = (${exact(D.e[0])}, ${exact(D.e[1])}) · ${exact(p.r)}e^{iθ} = ${exactC(D.z)}`; },
  draw(g, t, p) {
    const th = p.th * seg(t, 1.5, 7);
    const e = polar(1, th);
    const k = lerp(1, p.r, seg(t, 11, 14));
    g.panel(0, 2, { c: [0, 0.4], r: Math.max(2.4, p.r * 1.2) }, 'z-plane').axes();
    g.circle([0, 0], 1, { color: 'polar', width: 1.6, alpha: 0.6 });
    g.arc([0, 0], 0.35, 0, th, { color: 'polar', width: 2.4, arrow: true });
    g.line([e[0], 0], e, { color: 'cart', dash: [4, 4], width: 1.6 });
    g.line([0, 0], [e[0], 0], { color: 'cart', width: 3 });
    g.label([e[0] / 2, 0], 'cos θ', { color: 'cart', align: 'center', dy: 16, size: 13 });
    g.label([e[0], e[1] / 2], 'sin θ', { color: 'cart', align: e[0] < 0 ? 'right' : 'left', dx: e[0] < 0 ? -8 : 8, size: 13 });
    if (k > 1.001) g.arrow([0, 0], polar(k, th), { color: 'polar', width: 3 });
    g.dot(e, { color: 'polar', r: 5 });
    g.label(e, 'eⁱᶿ',{ color: 'polar', size: 14 });
    if (k > 1.001) { g.dot(polar(k, th), { color: 'input', r: 6 }); g.label(polar(k, th), k >= p.r - 1e-6 ? 'z' : '', { color: 'input', size: 15 }); }
    const D = eulerData(p);
    card(g, 1, 2, [
      { t: "Euler's formula", weight: 700, size: 1.15 },
      { t: 'eⁱᶿ = cos θ + i sin θ', a: seg(t, 1, 2) },
      { t: `θ = ${deg(p.th)}°: (cos θ, sin θ) = (${exact(D.e[0])}, ${exact(D.e[1])})`, c: 'cart', a: seg(t, 7, 8.5) },
      { t: `${exact(p.r)} eⁱᶿ = ${exactC(D.z)}`, c: 'input', a: seg(t, 14, 15) },
      { t: 'same dot', c: 'input', size: 0.85, gap: 0.4, a: seg(t, 16, 17) },
    ]);
  },
});

export const SCENES = [dot, cart, pol, both, addS, mulS, choose, euler];
