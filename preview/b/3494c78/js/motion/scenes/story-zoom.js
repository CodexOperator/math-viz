// js/motion/scenes/story-zoom.js — the story "The microscope, the direction circle, and no mirror". One scene per
// chapter. Every number is computed from the function itself: steps, quotients and partial derivatives are taken
// numerically, never typed.
import { TAU, seg, ramp, lerp, add, sub, mul, div, scl, conj, abs, arg, polar, sample, clamp } from '../util.js';
import { exact, exactC, deg } from '../story-num.js';
import { storyScene, card } from './story-kit.js';

const PI = Math.PI;
export const FUNCS = {
  sqz: { label: 'z² + z', f: (z) => add(mul(z, z), z) },
  conj: { label: 'z̄', f: (z) => conj(z) },
  re: { label: 'Re z', f: (z) => [z[0], 0] },
  abs2: { label: '|z|²', f: (z) => [z[0] * z[0] + z[1] * z[1], 0] },
};
export const Z0 = [0.5, 0.5];
const H = 1e-5;
// The partial derivatives and the two Wirtinger parts: f ≈ f(z₀) + A Δz + B Δz̄. A is the move, B the mirror.
export function parts(fn, z0) {
  const f = FUNCS[fn].f;
  const fx = scl(sub(f(add(z0, [H, 0])), f(sub(z0, [H, 0]))), 1 / (2 * H));
  const fy = scl(sub(f(add(z0, [0, H])), f(sub(z0, [0, H]))), 1 / (2 * H));
  const A = scl(sub(fx, mul([0, 1], fy)), 0.5);
  const B = scl(add(fx, mul([0, 1], fy)), 0.5);
  const r = (x) => Math.round(x * 1e6) / 1e6;   // the step error is far below what is printed
  return { ux: r(fx[0]), vx: r(fx[1]), uy: r(fy[0]), vy: r(fy[1]), A: [r(A[0]), r(A[1])], B: [r(B[0]), r(B[1])] };
}
// The difference quotient in the direction φ at step size ρ.
export function quotient(fn, z0, phi, rho) {
  const f = FUNCS[fn].f;
  const dz = polar(rho, phi);
  return div(sub(f(add(z0, dz)), f(z0)), dz);
}
const fnChips = (keys, extra = []) => ({ key: 'fn', label: 'Function', options: [...extra, ...keys.map((k) => ({ label: FUNCS[k].label, value: k }))] });
const dragZ0 = { key: 'z0', panel: 0, at: (p) => p.z0, set: (p, z) => ({ z0: [clamp(z[0], -1.3, 1.3), clamp(z[1], -1.3, 1.3)] }), label: 'z₀' };
const N = 24;
const fmtC = (z) => exactC([Number(z[0].toFixed(3)), Number(z[1].toFixed(3))]);

// ---------------------------------------------------------------- 1 zoom in
export const zoomAt = (t) => Math.pow(20, seg(t, 3, 12));
const zoom = storyScene({
  id: 'cr-zoom', title: 'Zoom in', duration: 16.7, still: 14,
  defaults: { z0: Z0, fn: 'sqz' },
  live: (p) => { const P = parts(p.fn, p.z0); return `f(z) = z² + z at z₀ = ${exactC(p.z0)}: up close, multiply by f′(z₀) = ${fmtC(P.A)}`; },
  draw(g, t, p) {
    const f = FUNCS[p.fn].f;
    const k = zoomAt(t);
    const R = 1.1 / k;
    const w0 = f(p.z0);
    const P = parts(p.fn, p.z0);
    g.panel(0, 2, { c: p.z0, r: R }, 'z').axes({ ticks: false, grid: false });
    const lines = [];
    for (let j = -4; j <= 4; j++) {
      const s = (j / 4) * R;
      lines.push(sample((u) => add(p.z0, [s, lerp(-1.2 * R, 1.2 * R, u)]), 0, 1, 40));
      lines.push(sample((u) => add(p.z0, [lerp(-1.2 * R, 1.2 * R, u), s]), 0, 1, 40));
    }
    lines.forEach((L, i) => g.path(L, { color: 'cart', width: i === 8 || i === 9 ? 2.4 : 1.2, alpha: i === 8 || i === 9 ? 1 : 0.6 }));
    g.dot(p.z0, { color: 'input', r: 5 });
    g.label(p.z0, 'z₀', { color: 'input', size: 14 });
    g.note(0.02, 0.98, `zoom ×${k < 10 ? k.toFixed(1) : Math.round(k)}`, { size: 14, align: 'left' });
    g.panel(1, 2, { c: w0, r: R * abs(P.A) }, 'w = f(z)').axes({ ticks: false, grid: false });
    lines.forEach((L, i) => g.path(L.map(f), { color: 'cart', width: i === 8 || i === 9 ? 2.4 : 1.2, alpha: i === 8 || i === 9 ? 1 : 0.6 }));
    g.dot(w0, { color: 'output', r: 5 });
    g.label(w0, 'f(z₀)', { color: 'output', size: 14 });
    g.note(0.02, 0.98, k > 15 ? 'turned and stretched' : 'f(z) = z² + z', { size: 14, color: k > 15 ? 'polar' : 'text', align: 'left' });
  },
});

// ---------------------------------------------------------------- 2 a ring of directions
// The ring is drawn at radius 0.3 around z₀ (the microscope's magnification); the steps are taken at ρ = 0.001.
const SHOW = 0.3, RHO = 1e-3;
export function ringData(p) {
  const f = FUNCS[p.fn].f;
  const w0 = f(p.z0);
  return Array.from({ length: N }, (_, k) => {
    const phi = (k * TAU) / N;
    const dw = sub(f(add(p.z0, polar(RHO, phi))), w0);
    return { phi, dz: polar(SHOW, phi), dw: scl(dw, SHOW / RHO) };
  });
}
function ringPanels(g, t, p, phi, o = {}) {
  const R = ringData(p);
  const P = parts(p.fn, p.z0);
  g.panel(0, 2, { c: [0, 0], r: 1.6 }, 'z = z₀ + Δz').axes();
  R.forEach((d) => g.arrow(p.z0, add(p.z0, d.dz), { color: 'input', width: 1.4, head: 5, alpha: 0.75 }));
  g.arrow(p.z0, add(p.z0, polar(SHOW, phi)), { color: 'text', width: 3 });
  g.arc(p.z0, SHOW * 0.45, 0, phi, { color: 'polar', width: 2 });
  g.dot(p.z0, { color: 'input', r: 4 });
  g.label(p.z0, 'z₀', { color: 'input', size: 14, dx: -22, dy: 20 });
  g.note(0.02, 0.98, `Δz = ρe^iφ, φ = ${deg(phi)}°`.replace('^iφ', 'ⁱᵠ'), { size: 13, align: 'left' });
  const big = SHOW * abs(P.A) * 1.35 + 0.1;
  g.panel(1, 2, { c: [0, 0], r: big }, 'the image steps, f(z₀ + Δz) − f(z₀)').axes({ ticks: false });
  if (o.circle) g.circle([0, 0], SHOW * abs(P.A), { color: 'polar', width: 1.2, dash: [4, 4], alpha: 0.7 });
  R.forEach((d) => g.arrow([0, 0], d.dw, { color: 'output', width: 1.4, head: 5, alpha: 0.75 * (o.fade == null ? 1 : o.fade) }));
  const f = FUNCS[p.fn].f;
  const one = scl(sub(f(add(p.z0, polar(RHO, phi))), f(p.z0)), SHOW / RHO);
  if (o.fade == null || o.fade > 0) g.arrow([0, 0], one, { color: 'text', width: 3 });
  return { P, R };
}
const ring = storyScene({
  id: 'cr-ring', title: 'A ring of directions', duration: 17.9, still: 15,
  defaults: { z0: Z0, fn: 'sqz', phi: 0.5 },
  drag: [{ key: 'phi', panel: 0, at: (p) => add(p.z0, polar(SHOW, p.phi)), set: (p, z) => ({ phi: Math.atan2(z[1] - p.z0[1], z[0] - p.z0[0]) }), label: 'the white step' }],
  live: (p) => { const f = FUNCS[p.fn].f; const dz = polar(RHO, p.phi); const dw = sub(f(add(p.z0, dz)), f(p.z0)); return `φ = ${deg(p.phi)}°: the step has length ρ, its image has length ${(abs(dw) / RHO).toFixed(3)} ρ`; },
  draw(g, t, p) {
    const phi = t < 15 ? TAU * seg(t, 5, 14) : p.phi;
    ringPanels(g, t, p, phi, { fade: seg(t, 8, 10) });
  },
});

// ---------------------------------------------------------------- 3 one move up close
const move = storyScene({
  id: 'cr-move', title: 'One move up close', duration: 21.4, still: 17,
  defaults: { z0: Z0, fn: 'sqz' },
  drag: [dragZ0],
  facts: (p) => ({}),
  live: (p) => { const P = parts(p.fn, p.z0); return `z₀ = ${exactC(p.z0)}: f′(z₀) = u_x + i v_x = ${fmtC(P.A)} · stretch ${exact(abs(P.A))}, turn ${deg(arg(P.A))}°`; },
  draw(g, t, p) {
    const phi = TAU * seg(t, 1, 10);
    const { P } = ringPanels(g, t, p, phi, { circle: t > 10 });
    const a = seg(t, 11, 13);
    if (a > 0) {
      g.note(0.02, 0.08, `Cartesian: f′(z₀) = uₓ + i vₓ = ${fmtC(P.A)}`, { color: 'cart', size: 13, align: 'left', alpha: a });
      g.note(0.02, 0.2, `polar: stretch ${exact(abs(P.A))}, turn ${deg(arg(P.A))}°`, { color: 'polar', size: 13, align: 'left', alpha: seg(t, 14, 16) });
    }
  },
});

// ---------------------------------------------------------------- 4 one dot per direction
const dots = storyScene({
  id: 'cr-dots', title: 'One dot per direction', duration: 23.7, still: 20,
  defaults: { z0: Z0, fn: 'abs2', rho: 0.02 },
  chips: [fnChips(['abs2', 'conj', 're', 'sqz'])],
  drag: [dragZ0],
  live: (p) => { const P = parts(p.fn, p.z0); return `f = ${FUNCS[p.fn].label} at z₀ = ${exactC(p.z0)}: centre A = ${fmtC(P.A)}, radius |B| = ${exact(abs(P.B))}`; },
  draw(g, t, p) {
    const phi = t < 20 ? TAU * seg(t, 3, 17) : 0.6;
    const P = parts(p.fn, p.z0);
    const f = FUNCS[p.fn].f;
    g.panel(0, 2, { c: [0, 0], r: 1.6 }, `z, f(z) = ${FUNCS[p.fn].label}`).axes();
    for (let k = 0; k < N; k++) g.arrow(p.z0, add(p.z0, polar(SHOW, (k * TAU) / N)), { color: 'input', width: 1.2, head: 4, alpha: 0.5 });
    g.arrow(p.z0, add(p.z0, polar(SHOW, phi)), { color: 'text', width: 3 });
    g.arrow(p.z0, add(p.z0, polar(SHOW, phi + PI)), { color: 'text', width: 3, alpha: 0.6 });
    g.dot(p.z0, { color: 'input', r: 4 });
    g.label(p.z0, 'z₀', { color: 'input', size: 14, dx: -22, dy: 20 });
    g.note(0.02, 0.98, 'opposite arrows, same dot', { size: 13, align: 'left', alpha: seg(t, 12, 13) });
    const rad = abs(P.B);
    g.panel(1, 2, { c: P.A, r: Math.max(0.6, rad * 1.5 + 0.2) }, 'Δw/Δz').axes();
    g.circle(P.A, rad, { color: 'polar', dash: [5, 4], width: 1.4, alpha: seg(t, 10, 12) });
    const u = t < 20 ? seg(t, 3, 17) : 1;
    for (let k = 0; k < N; k++) { if (k / N > u + 1e-9) continue; g.dot(quotient(p.fn, p.z0, (k * TAU) / N, p.rho), { color: 'output', r: 3.4 }); }
    g.dot(quotient(p.fn, p.z0, phi, p.rho), { color: 'text', r: 6 });
    g.dot(P.A, { color: 'polar', r: 4 });
    g.label(P.A, 'A', { color: 'polar', size: 14, dy: 18 });
    if (rad > 1e-6) { g.line(P.A, add(P.A, [rad, 0]), { color: 'bad', width: 2 }); g.label(add(P.A, [rad / 2, 0]), '|B|', { color: 'bad', size: 13, align: 'center' }); }
    g.note(0.02, 0.98, 'Δw/Δz → A + B e⁻²ⁱᵠ', { size: 14, align: 'left' });
  },
});

// ---------------------------------------------------------------- 5 B is the mirror part
export const mirrorRho = (t) => Math.pow(0.03, seg(t, 1, 6));
const SEQ = ['conj', 're', 'sqz'];
const mirror = storyScene({
  id: 'cr-mirror', title: 'B is the mirror part', duration: 23.1, still: 21,
  defaults: { z0: Z0, fn: 'seq' },
  chips: [fnChips(SEQ, [{ label: 'In turn', value: 'seq' }])],
  live: (p) => SEQ.map((k) => { const P = parts(k, p.z0); return `${FUNCS[k].label}: A = ${fmtC(P.A)}, B = ${fmtC(P.B)}`; }).join(' · '),
  draw(g, t, p) {
    const k = p.fn === 'seq' ? (t < 7 ? 0 : t < 14 ? 1 : 2) : SEQ.indexOf(p.fn);
    const fn = SEQ[k];
    const local = p.fn === 'seq' ? (t < 7 ? t : t < 14 ? t - 7 : t - 14) : t;
    const rho = mirrorRho(local);
    const P = parts(fn, p.z0);
    const rad = abs(P.B);
    g.panel(0, 2, { c: P.A, r: 1.35 }, `${FUNCS[fn].label}: Δw/Δz`).axes();
    if (rad > 1e-6) g.circle(P.A, rad, { color: 'polar', dash: [5, 4], width: 1.2 });
    for (let j = 0; j < N; j++) g.dot(quotient(fn, p.z0, (j * TAU) / N, rho), { color: 'output', r: 3.4 });
    if (rad > 1e-6) g.line(P.A, add(P.A, [rad, 0]), { color: 'bad', width: 2 });
    g.dot(P.A, { color: 'polar', r: 3.5 });
    g.note(0.02, 0.98, `ρ = ${rho.toFixed(2)}`, { size: 14, align: 'left' });
    card(g, 1, 2, [
      { t: `f(z) = ${FUNCS[fn].label}`, weight: 700, size: 1.15 },
      { t: `A = ${fmtC(P.A)},  B = ${fmtC(P.B)}`, c: 'polar' },
      { t: `radius |B| = ${exact(rad)}`, c: 'bad' },
      { t: rad > 1e-6 ? 'never shrinks' : `shrinks to f′ = 2z₀ + 1 = ${fmtC(P.A)}`, c: rad > 1e-6 ? 'bad' : 'input', gap: 0.4, a: seg(local, 4, 5.5) },
    ]);
  },
});

// ---------------------------------------------------------------- 6 Cauchy-Riemann
const crS = storyScene({
  id: 'cr-cr', title: 'Cauchy-Riemann', duration: 24.7, still: 20,
  defaults: { z0: Z0, fn: 'sqz' },
  chips: [fnChips(['sqz', 'conj', 're', 'abs2'])],
  live: (p) => { const P = parts(p.fn, p.z0); const ok = Math.abs(P.ux - P.vy) < 1e-6 && Math.abs(P.uy + P.vx) < 1e-6; return `${FUNCS[p.fn].label} at z₀ = ${exactC(p.z0)}: u_x = ${exact(P.ux)}, u_y = ${exact(P.uy)}, v_x = ${exact(P.vx)}, v_y = ${exact(P.vy)} · ${ok ? `no mirror: f′(z₀) = ${fmtC([P.ux, P.vx])}` : 'Cauchy-Riemann fails here'}`; },
  draw(g, t, p) {
    const P = parts(p.fn, p.z0);
    const ok = Math.abs(P.ux - P.vy) < 1e-6 && Math.abs(P.uy + P.vx) < 1e-6;
    const u = seg(t, 9, 15);
    const M = (q) => [lerp(q[0], P.ux * q[0] + P.uy * q[1], u), lerp(q[1], P.vx * q[0] + P.vy * q[1], u)];
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const ext = Math.max(2.2, ...sq.map((q) => abs([P.ux * q[0] + P.uy * q[1], P.vx * q[0] + P.vy * q[1]]) * 0.9));
    card(g, 0, 2, [
      { t: '∂u/∂x = ∂v/∂y,   ∂u/∂y = −∂v/∂x', c: 'cart', weight: 700, size: 1.05 },
      { t: `∂u/∂x = ${exact(P.ux)}    ∂u/∂y = ${exact(P.uy)}`, a: seg(t, 3, 4) },
      { t: `∂v/∂x = ${exact(P.vx)}    ∂v/∂y = ${exact(P.vy)}`, a: seg(t, 3.5, 4.5) },
      { t: ok ? `matrix (a, −b; b, a) with a = ${exact(P.ux)}, b = ${exact(P.vx)}` : 'not of the form (a, −b; b, a)', c: ok ? 'input' : 'bad', gap: 0.4, a: seg(t, 6, 7) },
      { t: ok ? 'no mirror part: a turn and a stretch' : 'a mirror part: not one turn and stretch', c: ok ? 'input' : 'bad', a: seg(t, 8, 9) },
      { t: ok ? `f′(z₀) = ∂u/∂x + i ∂v/∂x = ${fmtC([P.ux, P.vx])}` : '', c: 'cart', gap: 0.4, a: seg(t, 17, 18) },
    ]);
    g.panel(1, 2, { c: [0.5, 0.8], r: ext }, 'a tiny square, through the partials').axes();
    g.path(sq, { close: true, color: 'input', width: 2, fill: 'input', fillAlpha: 0.1 });
    g.path(sq.map(M), { close: true, color: 'output', width: 2.4, fill: 'output', fillAlpha: 0.18 });
    g.arrow([0, 0], M([1, 0]), { color: 'output', width: 2 });
  },
});

// ---------------------------------------------------------------- 7 the absolute value squared
export const absPath = (t) => scl([1.1, 0.55], 1 - seg(t, 2, 14));
const absS = storyScene({
  id: 'cr-abs', title: 'Absolute value squared', duration: 20.9, still: 18,
  defaults: { z0: [0, 0], fn: 'abs2' },
  drag: [dragZ0],
  live: (p) => { const P = parts('abs2', p.z0); return `z₀ = ${exactC(p.z0)}: centre z̄₀ = ${fmtC(P.A)}, radius |z₀| = ${exact(abs(P.B))}`; },
  draw(g, t, p) {
    // The walk to 0 plays first; it ends where the story's z₀ is (0), and from there the student can move z₀.
    const z0 = t < 14 ? absPath(t) : p.z0;
    const P = parts('abs2', z0);
    const rad = abs(P.B);
    g.panel(0, 2, { c: [0.5, 0], r: 1.6 }, 'z').axes();
    g.line([0, 0], scl([1.1, 0.55], 1.3), { color: 'muted', dash: [3, 4], width: 1 });
    g.ring([0, 0], { color: 'text', r: 6 });
    g.dot(z0, { color: 'input', r: 6 });
    g.label(z0, 'z₀', { color: 'input', size: 14 });
    g.note(0.02, 0.98, 'f(z) = |z|²', { size: 14, align: 'left' });
    g.panel(1, 2, { c: [0.5, 0], r: Math.max(1.8, abs(sub(P.A, [0.5, 0])) + rad + 0.3) }, 'Δw/Δz').axes();
    if (rad > 1e-3) {
      g.circle(P.A, rad, { color: 'polar', dash: [5, 4], width: 1.4 });
      for (let j = 0; j < N; j++) g.dot(quotient('abs2', z0, (j * TAU) / N, 0.01), { color: 'output', r: 3 });
      g.dot(P.A, { color: 'polar', r: 4 });
      g.label(P.A, 'A = z̄₀', { color: 'polar', size: 13 });
    } else {
      g.dot([0, 0], { color: 'input', r: 5 });
      g.label([0, 0], 'f′(0) = 0', { color: 'input', size: 14 });
    }
    g.note(0.02, 0.98, `|B| = |z₀| = ${rad.toFixed(2)}`, { color: 'bad', size: 14, align: 'left' });
  },
});

export const SCENES = [zoom, ring, move, dots, mirror, crS, absS];
