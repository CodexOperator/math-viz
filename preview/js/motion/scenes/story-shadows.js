// js/motion/scenes/story-shadows.js — the story "The picture behind every picture": five shadows of the graph of
// w = f(z). One scene per chapter. The 3D pictures are drawn on the plain 2D painter: a mesh of small four-sided pieces,
// turned, tipped and painted back to front. The painted plane uses the site's own domain colours (js/core/domaincolor.js).
import { TAU, seg, ramp, lerp, add, sub, mul, div, scl, abs, arg, polar, sample, clamp } from '../util.js';
import { rampColor, color } from '../paint.js';
import { colorXY } from '../../core/domaincolor.js';
import { exact, exactC, deg } from '../story-num.js';
import { storyScene, card, rectOf } from './story-kit.js';

const PI = Math.PI;
const sq = (z) => mul(z, z);

// ---------------------------------------------------------------- 3D helpers
// A point (x, y, h) seen from the side: turned by yaw about the vertical, tipped by pitch. Returns [screen x, screen y,
// depth]; larger depth is farther away.
export function view(p3, yaw, pitch) {
  const [x, y, h] = p3;
  const X = x * Math.cos(yaw) - y * Math.sin(yaw);
  const Y = x * Math.sin(yaw) + y * Math.cos(yaw);
  return [X, h * Math.cos(pitch) + Y * Math.sin(pitch), Y * Math.cos(pitch) - h * Math.sin(pitch)];
}
// Paint quads back to front. quads: [{ pts: [p3 x4], fill: 'rgb(..)', alpha }]
function paintQuads(g, quads, yaw, pitch, o = {}) {
  const seen = quads.map((q) => { const v = q.pts.map((p) => view(p, yaw, pitch)); return { v, d: v.reduce((s, a) => s + a[2], 0) / 4, q }; });
  seen.sort((a, b) => b.d - a.d);
  for (const s of seen) g.path(s.v.map((a) => [a[0], a[1]]), { close: true, fill: s.q.fill, fillAlpha: s.q.alpha == null ? 1 : s.q.alpha, color: o.edge || 'surface', width: 0.6, alpha: 0.35 * (s.q.alpha == null ? 1 : s.q.alpha) });
}
// The hidden-number ramp (the site's viridis stops, js/core/three-view.js), t in [0, 1].
const STOPS = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
export function ramp5(t) {
  const s = 4 * clamp(t, 0, 1), i = Math.min(3, Math.floor(s)), f = s - i;
  const a = STOPS[i], b = STOPS[i + 1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
}
const rgbOf = (w) => { const c = colorXY(w[0], w[1]); return `rgb(${c[0]},${c[1]},${c[2]})`; };

// ---------------------------------------------------------------- the painted plane (pixels, browser only)
export const FNS = {
  sq: { label: 'z²', f: sq },
  id: { label: 'z', f: (z) => z },
  inv: { label: '1/z', f: (z) => div([1, 0], z) },
  cube: { label: 'z³', f: (z) => mul(z, sq(z)) },
};
const CACHE = new Map();
function paintPlane(g, f, key, R) {
  if (g.mini || typeof document === 'undefined') return;
  const cell = 2;
  const W = Math.max(1, Math.round(R.w / cell)), Hh = Math.max(1, Math.round(R.h / cell));
  const b = g.bounds();
  const k = `${key}|${W}x${Hh}|${b.x0.toFixed(3)},${b.x1.toFixed(3)},${b.y0.toFixed(3)},${b.y1.toFixed(3)}`;
  let cnv = CACHE.get(k);
  if (!cnv) {
    cnv = document.createElement('canvas');
    cnv.width = W; cnv.height = Hh;
    const c = cnv.getContext('2d');
    const img = c.createImageData(W, Hh);
    const out = [0, 0, 0];
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
      const z = [b.x0 + ((i + 0.5) / W) * (b.x1 - b.x0), b.y1 - ((j + 0.5) / Hh) * (b.y1 - b.y0)];
      const w = f(z);
      colorXY(w[0], w[1], out);
      const o = 4 * (j * W + i);
      img.data[o] = out[0]; img.data[o + 1] = out[1]; img.data[o + 2] = out[2]; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    if (CACHE.size > 12) CACHE.delete(CACHE.keys().next().value);
    CACHE.set(k, cnv);
  }
  g.ctx.imageSmoothingEnabled = true;
  g.ctx.drawImage(cnv, R.x, R.y, R.w, R.h);
}

// ---------------------------------------------------------------- 1 four numbers
const dragZ = (panel) => ({ key: 'z', panel, at: (p) => p.z, set: (p, z) => ({ z: [clamp(z[0], -1.8, 1.8), clamp(z[1], -1.8, 1.8)] }), label: 'z' });
const four = storyScene({
  id: 'sh-four', title: 'Four numbers', duration: 19.5, still: 16,
  defaults: { z: [1, 1] },
  drag: [dragZ(0)],
  live: (p) => { const w = sq(p.z); return `w = z²: x = ${exact(p.z[0])}, y = ${exact(p.z[1])}, u = ${exact(w[0])}, v = ${exact(w[1])}`; },
  draw(g, t, p) {
    const w = sq(p.z);
    g.panel(0, 2, { c: [0, 0], r: 2.2 }, 'z = x + iy').axes();
    const a = seg(t, 1, 3);
    g.line([p.z[0], 0], p.z, { color: 'cart', dash: [4, 4], width: 1.2, alpha: a });
    g.line([0, p.z[1]], p.z, { color: 'cart', dash: [4, 4], width: 1.2, alpha: a });
    g.dot(p.z, { color: 'input', r: 6 });
    g.label(p.z, `x = ${exact(p.z[0])}, y = ${exact(p.z[1])}`, { color: 'input', size: 14, alpha: a });
    g.panel(1, 2, { c: [0, 0], r: Math.max(2.6, abs(w) * 1.2) }, 'w = f(z) = z² = u + iv').axes();
    const b = seg(t, 4, 6);
    if (b > 0) {
      g.line([w[0], 0], w, { color: 'cart', dash: [4, 4], width: 1.2, alpha: b });
      g.line([0, w[1]], w, { color: 'cart', dash: [4, 4], width: 1.2, alpha: b });
      g.dot(w, { color: 'output', r: 6, alpha: b });
      g.label(w, `u = ${exact(w[0])}, v = ${exact(w[1])}`, { color: 'output', size: 14, alpha: b });
    }
    g.note(0.5, 0.98, 'four numbers: x, y, u, v', { size: 14, align: 'center', alpha: seg(t, 8, 9) });
  },
});

// ---------------------------------------------------------------- 2 two planes tied by a clock
export const segZ = (s) => [1, 2 * s - 1];
const side = storyScene({
  id: 'sh-side', title: 'First shadow: side by side', duration: 24.1, still: 21,
  defaults: { s: 0.25 },
  drag: [{ key: 's', panel: 0, at: (p) => segZ(p.s), set: (p, z) => ({ s: clamp((z[1] + 1) / 2, 0, 1) }), label: 'the dot' }],
  live: (p) => { const z = segZ(p.s), w = sq(z), d = scl(z, 2); return `t = ${p.s.toFixed(2)}: z = ${exactC(z)} → w = ${exactC(w)} · up close: turn ${deg(arg(d))}°, stretch ${abs(d).toFixed(2)}`; },
  draw(g, t, p) {
    const zs = sample(segZ, 0, 1, 60), ws = zs.map(sq);
    const u = seg(t, 2, 8);
    const s = t < 14 ? seg(t, 2, 8) : p.s;
    const z = segZ(s), w = sq(z);
    const clock = (pts, base) => { for (let i = 0; i < Math.round(60 * u); i++) g.line(pts[i], pts[i + 1], { color: rampColor(base, i / 60), width: 3.4 }); };
    g.panel(0, 2, { c: [0.4, 0], r: 1.6 }, 'z-plane').axes();
    clock(zs, 'input');
    g.dot(z, { color: 'input', r: 6 });
    // Up close: a tiny square at z, magnified.
    const zoomIn = seg(t, 14, 16);
    const eps = 1e-3, big = 0.35 / eps;
    const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => scl(q, eps / 2));
    const anchorZ = [-0.65, -0.8], anchorW = [-1.5, -1.3];
    if (zoomIn > 0) {
      g.circle(anchorZ, 0.45, { color: 'strong', width: 1, alpha: zoomIn });
      g.path(box.map((q) => add(anchorZ, scl(q, big))), { close: true, color: 'input', width: 2, fill: 'input', fillAlpha: 0.2, alpha: zoomIn });
      g.line(z, anchorZ, { color: 'muted', dash: [2, 4], width: 1, alpha: zoomIn });
    }
    g.panel(1, 2, { c: [0, 0], r: 2.4 }, 'w = z²').axes();
    clock(ws, 'output');
    g.dot(w, { color: 'output', r: 6 });
    if (zoomIn > 0) {
      g.circle(anchorW, 0.85, { color: 'strong', width: 1, alpha: zoomIn });
      g.path(box.map((q) => add(anchorW, scl(sub(sq(add(z, q)), w), big))), { close: true, color: 'output', width: 2, fill: 'output', fillAlpha: 0.2, alpha: zoomIn });
      g.line(w, anchorW, { color: 'muted', dash: [2, 4], width: 1, alpha: zoomIn });
      g.label(anchorW, 'up close: turned and stretched', { size: 12, align: 'center', dy: -32, alpha: zoomIn });
    }
    g.note(0.02, 0.98, 'dark = early, bright = late', { size: 12, color: 'muted', align: 'left' });
  },
});

// ---------------------------------------------------------------- 3 the painted plane
const paint = storyScene({
  id: 'sh-paint', title: 'Second shadow: the painted plane', duration: 23.5, still: 20,
  defaults: { z: [1, 0.5], fn: 'sq' },
  chips: [{ key: 'fn', label: 'Function', options: Object.entries(FNS).map(([k, v]) => ({ label: `f(z) = ${v.label}`, value: k })) }],
  drag: [dragZ(0)],
  live: (p) => { const w = FNS[p.fn].f(p.z); return `z = ${exactC(p.z)} (x = ${exact(p.z[0])}, y = ${exact(p.z[1])}) · w = ${exactC([Number(w[0].toFixed(2)), Number(w[1].toFixed(2))])}: r = ${abs(w).toFixed(2)}, θ = ${deg(arg(w))}°`; },
  draw(g, t, p) {
    const F = FNS[p.fn].f;
    const w = F(p.z);
    g.panel(0, 2, { c: [0, 0], r: 1.6 }, `z-plane, painted with w = ${FNS[p.fn].label}`);
    const R = rectOf(g);
    const a = seg(t, 1, 4);
    if (a > 0) { g.ctx.globalAlpha = a; paintPlane(g, F, p.fn, R); g.ctx.globalAlpha = 1; }
    g.axes({ grid: false });
    g.line([p.z[0], 0], p.z, { color: 'cart', dash: [4, 4], width: 1.4 });
    g.line([0, p.z[1]], p.z, { color: 'cart', dash: [4, 4], width: 1.4 });
    g.ring(p.z, { color: 'text', r: 8 });
    g.dot(p.z, { color: 'surface', r: 4 });
    const textEnd = card(g, 1, 2, [
      { t: 'where you stand: the Cartesian address of z', c: 'cart', size: 0.85, a: seg(t, 5, 6) },
      { t: `z = ${exactC(p.z)}: x = ${exact(p.z[0])}, y = ${exact(p.z[1])}`, c: 'cart', a: seg(t, 5, 6) },
      { t: 'the colour there: the polar address of w', c: 'polar', size: 0.85, gap: 0.4, a: seg(t, 8, 9) },
      { t: `w = ${exactC([Number(w[0].toFixed(2)), Number(w[1].toFixed(2))])}: r = ${abs(w).toFixed(2)}, θ = ${deg(arg(w))}°`, c: 'polar', a: seg(t, 8, 9) },
      { t: 'hue: its angle · brightness: its length', a: seg(t, 10, 11), gap: 0.4 },
      { t: 'red: w on the positive real axis · black: w = 0', size: 0.85, a: seg(t, 12, 13) },
    ]);
    // The colour wheel: hue is the angle of w.
    if (!g.mini && seg(t, 10, 11) > 0) {
      const RR = rectOf(g);
      // Below the words, as big as the room left allows, so it never covers a line.
      const room = RR.y + RR.h - textEnd - 12;
      const rad = Math.max(12, Math.min(Math.min(RR.w, RR.h) * 0.16, room / 2));
      const cx = RR.x + RR.w - rad - 16, cy = Math.max(textEnd + 6 + rad, RR.y + RR.h - rad - 6);
      for (let k = 0; k < 72; k++) {
        const a0 = (k / 72) * TAU, a1 = ((k + 1.2) / 72) * TAU;
        g.ctx.fillStyle = rgbOf(polar(1, a0));
        g.ctx.beginPath(); g.ctx.moveTo(cx, cy); g.ctx.arc(cx, cy, rad, -a1, -a0); g.ctx.closePath(); g.ctx.fill();
      }
      const wa = arg(w);
      g.ctx.strokeStyle = color('text'); g.ctx.lineWidth = 2.5;
      g.ctx.beginPath(); g.ctx.moveTo(cx, cy); g.ctx.lineTo(cx + rad * Math.cos(wa), cy - rad * Math.sin(wa)); g.ctx.stroke();
    }
  },
});

// ---------------------------------------------------------------- 4 the real and imaginary surfaces
// Turning by a in the u–v plane: height = u cos a + v sin a, colour = v cos a − u sin a.
export const surf = (z, a) => { const w = sq(z); return { h: w[0] * Math.cos(a) + w[1] * Math.sin(a), c: w[1] * Math.cos(a) - w[0] * Math.sin(a) }; };
const SURF_N = 14;
const surfaces = storyScene({
  id: 'sh-surf', title: 'Third shadow: the real and imaginary surfaces', duration: 18.3, still: 15,
  panels: 1,
  defaults: { q: 1 },
  chips: [{ key: 'q', label: 'Turned in the u–v plane', options: [{ label: '0° (height u)', value: 0 }, { label: '45°', value: 0.5 }, { label: '90° (height v)', value: 1 }] }],
  live: (p) => `turned ${Math.round(p.q * 90)}°: height = ${p.q === 0 ? 'u' : p.q === 1 ? 'v' : 'u cos 45° + v sin 45°'}, colour = ${p.q === 0 ? 'v' : p.q === 1 ? '−u' : 'v cos 45° − u sin 45°'}`,
  draw(g, t, p) {
    const q = t < 13 ? seg(t, 6, 12) : p.q;
    const a = (q * PI) / 2;
    const yaw = -0.6 + 0.25 * Math.sin((t / 18.3) * TAU) * 0, pitch = 0.42;
    g.panel(0, 1, { c: [0, -0.25], r: 2.0 });
    const quads = [];
    for (let i = 0; i < SURF_N; i++) for (let j = 0; j < SURF_N; j++) {
      const x0 = -1 + (2 * i) / SURF_N, x1 = x0 + 2 / SURF_N, y0 = -1 + (2 * j) / SURF_N, y1 = y0 + 2 / SURF_N;
      const P3 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((z) => [z[0], z[1], surf(z, a).h * 0.45]);
      const mid = surf([(x0 + x1) / 2, (y0 + y1) / 2], a);
      quads.push({ pts: P3, fill: ramp5((mid.c + 1) / 2) });
    }
    // The floor grid: the z-plane.
    for (let k = -1; k <= 1; k += 0.5) {
      g.path([[-1, k, -1.25], [1, k, -1.25]].map((v) => view(v, yaw, pitch)).map((v) => [v[0], v[1]]), { color: 'strong', width: 1, alpha: 0.5 });
      g.path([[k, -1, -1.25], [k, 1, -1.25]].map((v) => view(v, yaw, pitch)).map((v) => [v[0], v[1]]), { color: 'strong', width: 1, alpha: 0.5 });
    }
    paintQuads(g, quads, yaw, pitch);
    g.note(0.02, 0.02, q < 0.02 ? 'real surface: height u, colour v' : q > 0.98 ? 'imaginary surface: height v, colour −u' : `turning in the u–v plane: ${Math.round(q * 90)}°`, { size: 14, align: 'left' });
    g.note(0.02, 0.98, 'colour: the number left out (dark low, bright high)', { size: 12, color: 'muted', align: 'left' });
  },
});

// ---------------------------------------------------------------- 5 the root staircase
export const cubeRoot = (r, th) => polar(Math.cbrt(r), th / 3);
const rootH = (r, th) => cubeRoot(r, th)[1] * 0.9;
export const lapsAt = (t) => 6 * PI * seg(t, 4, 15);
const root = storyScene({
  id: 'sh-root', title: 'Fourth shadow: a root', duration: 21.4, still: 19,
  panels: 1,
  defaults: { show: 'branch' },
  chips: [{ key: 'show', label: 'Show', options: [{ label: 'all three sheets', value: 'all' }, { label: 'one branch', value: 'branch' }] }],
  live: (p) => (p.show === 'branch' ? 'one branch: f(z) = r^(1/3) e^(iθ/3), 0 < θ < 2π, cut along the positive real axis' : 'three sheets: θ from 0 to 6π, three laps bring you home'),
  draw(g, t, p) {
    const yaw = -0.5, pitch = 0.35;
    const branch = t < 15 ? seg(t, 15, 16) : p.show === 'branch' ? 1 : 0;
    g.panel(0, 1, { c: [0, 0], r: 1.9 });
    const quads = [];
    const NR = 6, NT = 90;
    for (let i = 0; i < NR; i++) for (let j = 0; j < NT; j++) {
      const r0 = 0.12 + (1.5 * i) / NR, r1 = r0 + 1.5 / NR;
      const t0 = (6 * PI * j) / NT, t1 = (6 * PI * (j + 1)) / NT;
      const pts = [[r0, t0], [r1, t0], [r1, t1], [r0, t1]].map(([r, th]) => [r * Math.cos(th), r * Math.sin(th), rootH(r, th)]);
      const onBranch = t1 <= 2 * PI + 1e-9;
      quads.push({ pts, fill: rgbOf(cubeRoot((r0 + r1) / 2, (t0 + t1) / 2)), alpha: onBranch ? 1 : 1 - 0.85 * branch });
    }
    paintQuads(g, quads, yaw, pitch);
    // The walk: once round the origin moves you to the next sheet.
    if (t >= 4 && t < 16) {
      const th = lapsAt(t), rr = 1.1;
      const trail = sample((s) => { const v = view([rr * Math.cos(s), rr * Math.sin(s), rootH(rr, s)], yaw, pitch); return [v[0], v[1]]; }, 0, Math.max(0.01, th), 120);
      g.path(trail, { color: 'text', width: 2.4 });
      const v = view([rr * Math.cos(th), rr * Math.sin(th), rootH(rr, th)], yaw, pitch);
      g.dot([v[0], v[1]], { color: 'text', r: 6 });
      g.note(0.98, 0.02, `lap ${Math.min(3, Math.floor(th / TAU) + 1)} of 3`, { size: 14, align: 'right' });
    }
    if (branch > 0) {
      const edge = sample((r) => { const v = view([r, 0, rootH(r, 0)], yaw, pitch); return [v[0], v[1]]; }, 0.12, 1.62, 10);
      const edge2 = sample((r) => { const v = view([r, 0, rootH(r, 2 * PI)], yaw, pitch); return [v[0], v[1]]; }, 0.12, 1.62, 10);
      g.path(edge, { color: 'bad', width: 3, alpha: branch });
      g.path(edge2, { color: 'bad', width: 3, alpha: branch });
      g.note(0.98, 0.02, 'the cut: positive real axis · smooth across the negative one', { size: 13, align: 'right', color: 'bad', alpha: branch });
    }
    g.note(0.02, 0.98, 'height: Im of the cube root · colour: angle of the root', { size: 12, color: 'muted', align: 'left' });
  },
});

// ---------------------------------------------------------------- 6 the sphere
// Stereographic projection from the north pole onto the unit sphere: 0 goes to the south pole, ∞ to the north pole.
export const stereo = (z) => { const m = z[0] * z[0] + z[1] * z[1]; return [(2 * z[0]) / (m + 1), (2 * z[1]) / (m + 1), (m - 1) / (m + 1)]; };
// The half-turn about the real axis (through 1 and −1), by angle b.
export const turnX = (P, b) => [P[0], P[1] * Math.cos(b) - P[2] * Math.sin(b), P[1] * Math.sin(b) + P[2] * Math.cos(b)];
export const circleZ = (s) => add([1, 0], polar(1, s));
const sphere = storyScene({
  id: 'sh-sphere', title: 'Fifth shadow: the sphere', duration: 23.6, still: 21,
  defaults: { turn: 1 },
  chips: [{ key: 'turn', label: 'Half-turn about the axis through 1 and −1', options: [{ label: 'before', value: 0 }, { label: 'halfway', value: 0.5 }, { label: 'after: 1/z', value: 1 }] }],
  live: (p) => (p.turn === 1 ? 'after the half-turn: 0 and ∞ have swapped; the circle |z − 1| = 1 is now the line Re w = 1/2' : p.turn === 0 ? 'before: the circle |z − 1| = 1 passes through 0, the south pole' : 'halfway through the half-turn'),
  draw(g, t, p) {
    const yaw = -0.45, pitch = 0.3;
    const V = (P) => { const v = view([P[0], P[1], P[2]], yaw, pitch); return [v[0], v[1], v[2]]; };
    const b = PI * (t < 21 ? seg(t, 13, 19) : p.turn);
    g.panel(0, 2, { c: [0, 0], r: 1.35 }, 'the sphere').axes({ grid: false, ticks: false, x: false, y: false });
    // Wire: the outline, the equator and a few meridians; the far half faint.
    const wire = (pts, al) => {
      for (let i = 0; i < pts.length - 1; i++) { const a = V(pts[i]), c = V(pts[i + 1]); g.line([a[0], a[1]], [c[0], c[1]], { color: 'strong', width: 1, alpha: (a[2] + c[2]) / 2 > 0 ? al * 0.35 : al }); }
    };
    g.circle([0, 0], 1, { color: 'strong', width: 1.4 });
    wire(sample((s) => [Math.cos(s), Math.sin(s), 0], 0, TAU, 72), 0.8);
    for (let k = 0; k < 6; k++) wire(sample((s) => [Math.cos(s) * Math.cos((k * PI) / 6), Math.cos(s) * Math.sin((k * PI) / 6), Math.sin(s)], 0, TAU, 72), 0.5);
    const N = V([0, 0, 1]), S = V([0, 0, -1]);
    const N2 = V(turnX([0, 0, 1], b)), S2 = V(turnX([0, 0, -1], b));
    g.dot([N2[0], N2[1]], { color: 'text', r: 5 }); g.label([N2[0], N2[1]], '∞', { size: 16 });
    g.dot([S2[0], S2[1]], { color: 'text', r: 5 }); g.label([S2[0], S2[1]], '0', { size: 15, dy: 18 });
    const one = V([1, 0, 0]), m1 = V([-1, 0, 0]);
    g.line([m1[0], m1[1]], [one[0], one[1]], { color: 'polar', width: 1.4, dash: [4, 4], alpha: seg(t, 12, 13) });
    g.label([one[0], one[1]], '1', { color: 'polar', size: 13 });
    g.label([m1[0], m1[1]], '−1', { color: 'polar', size: 13, dx: -22 });
    // A point running out along the real axis climbs to the north pole.
    if (t >= 3 && t < 9) {
      const x = Math.tan(lerp(0, PI / 2 - 0.05, seg(t, 3, 8)));
      const P = V(stereo([x, 0]));
      g.dot([P[0], P[1]], { color: 'input', r: 5 });
      g.label([P[0], P[1]], `z = ${x.toFixed(1)}`, { color: 'input', size: 13 });
    }
    const circ = seg(t, 9, 12);
    if (circ > 0) {
      const pts = sample((s) => V(turnX(stereo(circleZ(s)), b)), -PI, -PI + TAU * circ, 120);
      for (let i = 0; i < pts.length - 1; i++) g.line([pts[i][0], pts[i][1]], [pts[i + 1][0], pts[i + 1][1]], { color: b > PI / 2 ? 'output' : 'input', width: 2.6, alpha: (pts[i][2] + pts[i + 1][2]) / 2 > 0.15 ? 0.4 : 1 });
    }
    g.panel(1, 2, { c: [0.6, 0], r: 1.8 }, 'the plane').axes();
    g.path(sample(circleZ, 0, TAU, 80), { color: 'input', width: 2.4, alpha: circ });
    const line = seg(b / PI, 0.8, 1);
    if (line > 0) {
      g.line([0.5, -3], [0.5, 3], { color: 'output', width: 2.6, alpha: line });
      g.label([0.5, 1.4], 'Re w = 1/2', { color: 'output', size: 14, alpha: line });
    }
    g.note(0.02, 0.98, b > 0.01 ? '1/z: a half-turn, 0 and ∞ swap' : '|z − 1| = 1', { size: 13, align: 'left', alpha: circ });
  },
});

// ---------------------------------------------------------------- 7 five pictures, one object
const five = storyScene({
  id: 'sh-five', title: 'Five pictures, one object', duration: 19.4, still: 16,
  panels: 1,
  defaults: {},
  draw(g, t) {
    const wide = g.w >= g.h * 1.15;
    g.panel(0, 1, wide ? { c: [0, 0], r: 3.2 } : { c: [0, 0], r: 3.2 });
    const spots = wide ? [-4, -2, 0, 2, 4].map((x) => [x, -0.4]) : [[-1.6, 1.2], [1.6, 1.2], [-1.6, -1.3], [1.6, -1.3], [0, -3.6]];
    const k = wide ? 0.85 : 1.1;
    const names = ['side by side', 'painted plane', 'real and imaginary', 'root staircase', 'sphere'];
    g.note(0.5, 0.02, '{ (x, y, u, v) : w = f(z) }', { size: 16, align: 'center' });
    const top = wide ? [0, 2.2] : [0, 3.3];
    spots.forEach((c, i) => {
      const a = seg(t, 1 + i * 0.8, 2 + i * 0.8);
      if (a <= 0) return;
      const L = (q) => add(c, scl(q, k));
      g.line(top, add(c, [0, k]), { color: 'strong', width: 1, alpha: 0.6 * a });
      g.path([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(L), { close: true, color: 'text', width: 1.4, alpha: a });
      if (i === 0) {
        g.path(sample((s) => L([-0.6, lerp(-0.7, 0.7, s)]), 0, 1, 10), { color: 'input', width: 2, alpha: a });
        g.path(sample((s) => { const w = sq([1, lerp(-1, 1, s)]); return L([0.15 + w[0] * 0.35, w[1] * 0.35]); }, 0, 1, 30), { color: 'output', width: 2, alpha: a });
      } else if (i === 1) {
        for (let m = 0; m < 12; m++) for (let n = 0; n < 12; n++) {
          const z = [-1 + (m + 0.5) / 6, -1 + (n + 0.5) / 6];
          g.path([[z[0] - 1 / 12, z[1] - 1 / 12], [z[0] + 1 / 12, z[1] - 1 / 12], [z[0] + 1 / 12, z[1] + 1 / 12], [z[0] - 1 / 12, z[1] + 1 / 12]].map((q) => L(scl(q, 0.95))), { close: true, fill: rgbOf(sq(z)), fillAlpha: a, width: 0 });
        }
      } else if (i === 2) {
        for (let m = 0; m < 6; m++) g.path(sample((s) => { const x = -0.8 + 0.32 * m; const y = lerp(-0.8, 0.8, s); const v = view([x, y, (x * x - y * y) * 0.4], -0.6, 0.42); return L([v[0], v[1]]); }, 0, 1, 16), { color: rampColor('output', m / 5), width: 1.6, alpha: a });
      } else if (i === 3) {
        g.path(sample((s) => { const v = view([0.75 * Math.cos(s), 0.75 * Math.sin(s), 0.9 * Math.sin(s / 3) * 0.75], -0.5, 0.35); return L([v[0], v[1]]); }, 0, 6 * PI, 160), { color: 'polar', width: 1.6, alpha: a });
      } else {
        g.circle(L([0, 0]), 0.75 * k, { color: 'strong', width: 1.4, alpha: a });
        g.path(sample((s) => { const v = view([0.75 * Math.cos(s), 0.75 * Math.sin(s), 0], -0.45, 0.3); return L([v[0], v[1]]); }, 0, TAU, 50), { color: 'strong', width: 1, alpha: a });
        g.path(sample((s) => { const P = stereo(circleZ(s)); const v = view(P.map((x) => x * 0.75), -0.45, 0.3); return L([v[0], v[1]]); }, 0, TAU, 60), { color: 'input', width: 1.8, alpha: a });
      }
      g.label(add(c, [0, -k]), names[i], { size: 13, align: 'center', dy: 16, alpha: a });
    });
    g.note(0.5, 0.98, 'turn the object, and you can see the others', { size: 14, align: 'center', alpha: seg(t, 12, 13) });
  },
});

export const SCENES = [four, side, paint, surfaces, root, sphere, five];
