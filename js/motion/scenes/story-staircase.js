// js/motion/scenes/story-staircase.js — the story "The staircase: many names for one turn". One scene per chapter.
// The staircase is drawn in an oblique view: the plane is a flattened ellipse and the height over a point is its angle
// name, one full turn per step (HELIX below). Orange is polar, green the input, purple the output.
import { TAU, seg, ramp, lerp, mul, abs, arg, polar, sample, wrapPi } from '../util.js';
import { exact, exactC, deg } from '../story-num.js';
import { storyScene, card } from './story-kit.js';

const PI = Math.PI;
const Z0 = [-1, Math.sqrt(3)];
const HELIX = 0.9;                      // height per full turn
const FLAT = 0.38;                      // how much the floor is squashed
const D2R = PI / 180;
// A floor point at height h, as drawn.
const lift = (z, h) => [z[0], z[1] * FLAT + h];
const hOf = (theta) => (theta / TAU) * HELIX;

// The angle names of z: Arg z + 360° k.
export const names = (z, ks = [-1, 0, 1]) => ks.map((k) => wrapPi(arg(z)) + TAU * k);
// The name in (−180°, 180°].
export const home = (z) => { const a = Math.atan2(z[1], z[0]); return a === -PI ? PI : a; };
const dragZ = { key: 'z', panel: 0, at: (p) => p.z, set: (p, z) => ({ z: abs(z) < 0.2 ? polar(0.2, arg(z)) : z }), label: 'z' };
const D = (x) => `${deg(x)}`;

function floor(g, R, o = {}) {
  g.path(sample((s) => lift(polar(R, s), 0), 0, TAU, 80), { color: 'polar', width: 1.2, alpha: 0.5, close: true });
  g.line(lift([-R * 1.25, 0], 0), lift([R * 1.25, 0], 0), { color: 'strong', width: 1 });
  g.line(lift([0, -R * 1.25], 0), lift([0, R * 1.25], 0), { color: 'strong', width: 1 });
  if (o.home) {
    // The home band: heights for angles in (−180°, 180°].
    const lo = hOf(-PI), hi = hOf(PI);
    g.path([[-R * 1.3, lo], [R * 1.3, lo], [R * 1.3, hi], [-R * 1.3, hi]], { close: true, fill: 'polar', fillAlpha: 0.1 * o.home, width: 0 });
    g.line([-R * 1.3, hi], [R * 1.3, hi], { color: 'polar', width: 1, dash: [5, 4], alpha: 0.6 * o.home });
    g.line([-R * 1.3, lo], [R * 1.3, lo], { color: 'polar', width: 1, dash: [5, 4], alpha: 0.6 * o.home });
    g.label([R * 1.3, hi], '180°', { color: 'polar', align: 'right', dx: -4, size: 12, alpha: o.home });
    g.label([R * 1.3, lo], '−180°', { color: 'polar', align: 'right', dx: -4, dy: 14, size: 12, alpha: o.home });
  }
}
// The staircase over z: the helix of heights hOf(θ) for θ from a to b, and the steps (names) as dots.
function stairs(g, z, a, b, u, ks, o = {}) {
  const R = abs(z);
  const from = a, to = lerp(a, b, u);
  if (to > from) g.path(sample((s) => lift(polar(R, s), hOf(s)), from, to, Math.max(20, Math.ceil((to - from) * 18))), { color: 'polar', width: 1.6, alpha: 0.75 });
  const zA = wrapPi(arg(z));
  for (const k of ks) {
    const th = zA + TAU * k;
    if (th > to + 1e-9 || th < from - 1e-9) continue;
    const at = lift(z, hOf(th));
    g.line(lift(z, 0), at, { color: 'polar', width: 1, dash: [2, 4], alpha: 0.5 });
    const isHome = o.home && Math.abs(th - home(z)) < 1e-9;
    g.dot(at, { color: isHome ? 'output' : 'polar', r: isHome ? 6 : 4.5 });
    if (isHome) g.ring(at, { color: 'output', r: 10 });
    g.label(at, `${D(th)}°`, { color: isHome ? 'output' : 'polar', size: 13, align: 'right', dx: -10, dy: 4 });
  }
}

// ---------------------------------------------------------------- 1 same dot, harder question
const sdot = storyScene({
  id: 'sr-dot', title: 'Same dot, harder question', duration: 17, still: 14,
  defaults: { z: Z0 },
  drag: [dragZ],
  facts: (p) => ({ r: exact(abs(p.z)) }),
  live: (p) => `z = ${exactC(p.z)}: length ${exact(abs(p.z))}, angle ${names(p.z).map((x) => `${D(x)}°`).join(', ')}, …`,
  draw(g, t, p) {
    const R = abs(p.z), a = wrapPi(arg(p.z));
    g.panel(0, 2, { c: [0, 0], r: Math.max(2.6, R * 1.3) }, 'z-plane').axes();
    g.circle([0, 0], R, { color: 'polar', width: 1.2, alpha: 0.45 });
    g.line([0, 0], p.z, { color: 'polar', width: 2.6 });
    const u = seg(t, 6, 11);
    if (u > 0) {
      g.arc([0, 0], 0.45, 0, a * u, { color: 'polar', width: 2, alpha: 0.9 });
      g.arc([0, 0], 0.65, 0, (a + TAU) * u, { color: 'polar', width: 2, alpha: 0.7, spiral: 0.6 });
      g.arc([0, 0], 0.85, 0, (a - TAU) * u, { color: 'polar', width: 2, alpha: 0.5 });
    }
    g.dot(p.z, { color: 'input', r: 6 });
    g.label(p.z, 'z', { color: 'input', size: 15 });
    card(g, 1, 2, [
      { t: 'One dot', weight: 700, size: 1.15 },
      { t: `Cartesian: (${exact(p.z[0])}, ${exact(p.z[1])})`, c: 'cart', a: seg(t, 1, 2) },
      { t: `polar: length ${exact(R)}, angle ?`, c: 'polar', a: seg(t, 4, 5) },
      { t: `${names(p.z, [0, 1, -1]).map((x) => `${D(x)}°`).join(',  ')},  …`, c: 'polar', a: seg(t, 9, 10) },
      { t: 'roots, branches, half the test', size: 0.85, gap: 0.5, a: seg(t, 12, 13) },
    ]);
  },
});

// ---------------------------------------------------------------- 2 three turns, one dot
const turns = storyScene({
  id: 'sr-turns', title: 'Three names for one move', duration: 19, still: 16.5,
  defaults: { z: Z0 },
  drag: [dragZ],
  facts: (p) => { const [m, a, b] = names(p.z); return { a: D(a), a2: D(b), a3: D(m) }; },
  live: (p) => { const [m, a, b] = names(p.z); return `${D(a)}°, ${D(a)}° + 360° = ${D(b)}°, ${D(a)}° − 360° = ${D(m)}°`; },
  draw(g, t, p) {
    const R = abs(p.z), a = wrapPi(arg(p.z));
    g.panel(0, 2, { c: [0, 0], r: Math.max(2.6, R * 1.3) }, 'z-plane').axes();
    g.circle([0, 0], R, { color: 'polar', width: 1.2, alpha: 0.4 });
    const u1 = seg(t, 1, 4), u2 = seg(t, 5, 10), u3 = seg(t, 11, 15);
    const ray = (th, al) => g.line([0, 0], polar(R, th), { color: 'polar', width: 2.4, alpha: al });
    if (u1 > 0) { g.arc([0, 0], 0.45, 0, a * u1, { color: 'polar', width: 2.6, arrow: true }); if (u2 === 0) ray(a * u1, 1); }
    if (u2 > 0) { g.arc([0, 0], 0.62, 0, (a + TAU) * u2, { color: 'polar', width: 2.6, arrow: true, spiral: 9 }); if (u3 === 0) ray((a + TAU) * u2, 1); }
    if (u3 > 0) { g.arc([0, 0], 0.9, 0, (a - TAU) * u3, { color: 'polar', width: 2.6, arrow: true }); ray((a - TAU) * u3, 1); }
    const pulse = Math.max(seg(t, 3.6, 4), seg(t, 9.6, 10), seg(t, 14.6, 15)) * (t > 15.5 ? 0 : 1);
    g.dot(p.z, { color: 'input', r: 6 + 0 * pulse });
    g.label(p.z, 'z', { color: 'input', size: 15 });
    const [m, , b] = names(p.z);
    card(g, 1, 2, [
      { t: 'Three names, one dot', c: 'polar', weight: 700, size: 1.15 },
      { t: `θ = ${D(a)}°`, c: 'polar', a: seg(t, 3, 4) },
      { t: `θ = ${D(b)}° = ${D(a)}° + 360°`, c: 'polar', a: seg(t, 9, 10) },
      { t: `θ = ${D(m)}° = ${D(a)}° − 360°`, c: 'polar', a: seg(t, 14, 15) },
      { t: 'the same dot every time', size: 0.85, gap: 0.5, a: seg(t, 15.5, 16.5) },
    ]);
  },
});

// ---------------------------------------------------------------- 3 little arg z: the staircase
const stair = storyScene({
  id: 'sr-stairs', title: 'Little arg z: the staircase', duration: 17.3, still: 14,
  defaults: { z: Z0 },
  drag: [{ ...dragZ, at: (p) => lift(p.z, 0), set: (p, q) => { const z = [q[0], q[1] / FLAT]; return { z: abs(z) < 0.2 ? polar(0.2, arg(z)) : z }; } }],
  facts: (p) => { const [m, a, b] = names(p.z); return { a: D(a), a2: D(b), a3: D(m) }; },
  live: (p) => `arg z = { ${D(home(p.z))}° + 360° k }: …, ${names(p.z, [-2, -1, 0, 1, 2]).map((x) => `${D(x)}°`).join(', ')}, …`,
  draw(g, t, p) {
    const R = abs(p.z), a = wrapPi(arg(p.z));
    g.panel(0, 2, { c: [0, 0.3], r: Math.max(2.4, R * 1.25) }, 'the floor is the z-plane; height is the angle').axes({ grid: false, ticks: false, x: false, y: false });
    floor(g, R);
    stairs(g, p.z, a - TAU * 1.15, a + TAU * 1.15, seg(t, 1, 8), [-1, 0, 1]);
    g.dot(lift(p.z, 0), { color: 'input', r: 6 });
    g.label(lift(p.z, 0), 'z', { color: 'input', size: 15, dy: 16 });
    card(g, 1, 2, [
      { t: 'arg z: the whole set', c: 'polar', weight: 700, size: 1.15 },
      { t: `arg z = { ${D(a)}° + 360° k }`, c: 'polar', a: seg(t, 8, 9) },
      { t: 'k = …, −2, −1, 0, 1, 2, …', c: 'polar', a: seg(t, 9.5, 10.5) },
      { t: 'one step for every full turn', size: 0.85, gap: 0.5, a: seg(t, 11, 12) },
    ]);
  },
});

// ---------------------------------------------------------------- 4 capital Arg z: the home step
const homeS = storyScene({
  id: 'sr-home', title: 'Capital Arg z: the home step', duration: 18.5, still: 15,
  defaults: { z: Z0 },
  drag: [{ ...stair.drag[0] }],
  facts: (p) => ({ home: D(home(p.z)) }),
  live: (p) => `Arg z = ${D(home(p.z))}° · arg z = { ${D(home(p.z))}° + 360° k }`,
  draw(g, t, p) {
    const R = abs(p.z), a = wrapPi(arg(p.z));
    g.panel(0, 2, { c: [0, 0.3], r: Math.max(2.4, R * 1.25) }, 'the floor is the z-plane; height is the angle').axes({ grid: false, ticks: false, x: false, y: false });
    floor(g, R, { home: seg(t, 2, 5) });
    stairs(g, p.z, a - TAU * 1.15, a + TAU * 1.15, 1, [-1, 0, 1], { home: t > 5 });
    g.dot(lift(p.z, 0), { color: 'input', r: 6 });
    g.label(lift(p.z, 0), 'z', { color: 'input', size: 15, dy: 16 });
    card(g, 1, 2, [
      { t: 'Arg z: the home step', c: 'output', weight: 700, size: 1.15 },
      { t: '−180° < Arg z ≤ 180°', c: 'polar', a: seg(t, 2, 3) },
      { t: `Arg z = ${D(home(p.z))}°`, c: 'output', a: seg(t, 6, 7) },
      { t: 'Arg z: one number', gap: 0.5, a: seg(t, 10, 11) },
      { t: 'arg z: all of them', a: seg(t, 11, 12) },
      { t: 'the dot: neither', c: 'input', a: seg(t, 12, 13) },
    ]);
  },
});

// ---------------------------------------------------------------- 5 the home step jumps
// The walk: one lap counter-clockwise, starting at 90°.
export const lapAngle = (t) => PI / 2 + TAU * seg(t, 1, 15);
const jump = storyScene({
  id: 'sr-jump', title: 'The home step jumps', duration: 18.7, still: 15.5,
  defaults: { r: 2 },
  live: () => '',
  draw(g, t, p) {
    const th = lapAngle(t);
    const z = polar(p.r, th);
    g.panel(0, 2, { c: [0, 0], r: 2.7 }, 'z-plane').axes();
    g.seam(PI);
    g.circle([0, 0], p.r, { color: 'polar', width: 1.2, alpha: 0.4 });
    g.path(sample((s) => polar(p.r, s), PI / 2, th, 80), { color: 'input', width: 2.4 });
    g.dot(z, { color: 'input', r: 6 });
    const A = home(z);
    g.label(z, `Arg z = ${D(A)}°`, { color: 'output', size: 14 });
    g.panel(1, 2, { x: [0, 1], y: [-220, 470] }, 'angle (°) along the lap').axes({ stepX: 0.25, stepY: 90, imag: false, xfmt: (x) => `${Math.round(x * 100)}%` });
    const u = seg(t, 1, 15);
    const grid = (v) => g.line([0, v], [1, v], { color: 'polar', width: 1, dash: [4, 4], alpha: 0.5 });
    grid(180); grid(-180);
    // The staircase name climbs smoothly; the home name jumps where the walk crosses the seam.
    g.path(sample((s) => [s, (lapAngle(1 + 14 * s) * 180) / PI], 0, u, 80), { color: 'polar', width: 2, dash: [6, 4] });
    const pts = sample((s) => [s, (home(polar(1, lapAngle(1 + 14 * s))) * 180) / PI], 0, u, 160);
    const cut = [];
    for (let i = 0; i < pts.length; i++) { if (i && Math.abs(pts[i][1] - pts[i - 1][1]) > 180) cut.push(null); cut.push(pts[i]); }
    g.path(cut, { color: 'output', width: 3 });
    g.dot([u, (A * 180) / PI], { color: 'output', r: 5 });
    g.note(0.02, 0.98, 'solid: Arg z (home) · dashed: the staircase name', { size: 12, color: 'muted', align: 'left' });
  },
});

// ---------------------------------------------------------------- 6 powers ignore the name
export function powerData(p) {
  const z = [Math.sqrt(3), 1];
  let w = [1, 0];
  for (let k = 0; k < p.n; k++) w = mul(w, z);
  return { z, w, len: abs(w), n30: p.n * 30, n390: p.n * 390, home: home(w) };
}
const ORD = { 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th', 8: '8th', 10: '10th', 12: '12th' };
const powers = storyScene({
  id: 'sr-powers', title: 'Powers ignore the name', duration: 25, still: 22,
  defaults: { n: 10 },
  chips: [{ key: 'n', label: 'Power n', options: [2, 3, 4, 6, 10, 12].map((n) => ({ label: `n = ${n}`, value: n })) }],
  facts: (p) => { const P = powerData(p); return { n: String(p.n), n30: String(P.n30), n390: String(P.n390), nth: ORD[p.n] || `${p.n}th`, len: exact(P.len), home: D(P.home) }; },
  live: (p) => { const P = powerData(p); return `(√3 + i)^${p.n} = ${exactC([Math.round(P.w[0]), Math.round(P.w[1])])}: length ${exact(P.len)}, angle ${D(P.home)}°`; },
  draw(g, t, p) {
    const P = powerData(p);
    g.panel(0, 2, { c: [0, 0], r: 2.6 }, 'directions only (the lengths are in the words)').axes({ ticks: false });
    g.circle([0, 0], 1.8, { color: 'polar', width: 1, alpha: 0.35 });
    g.line([0, 0], polar(2, PI / 6), { color: 'input', width: 2.6 });
    g.label(polar(2, PI / 6), 'z: 30°', { color: 'input', size: 13 });
    const u1 = seg(t, 2, 7), u2 = seg(t, 9, 16);
    if (u1 > 0) g.arc([0, 0], 0.5, 0, (P.n30 * D2R) * u1, { color: 'polar', width: 2.6, arrow: true, spiral: 2 });
    // The name 390: n times it winds n more turns. Drawn tight so the turns can be counted.
    if (u2 > 0) g.arc([0, 0], 0.9, 0, (P.n390 * D2R) * u2, { color: 'polar', width: 1.6, arrow: true, spiral: 1.6, alpha: 0.8 });
    const fin = seg(t, 17, 18.5);
    if (fin > 0) {
      g.line([0, 0], polar(2.2, P.home), { color: 'output', width: 3, alpha: fin });
      g.dot(polar(2.2, P.home), { color: 'output', r: 6, alpha: fin });
      g.label(polar(2.2, P.home), `z^${p.n}: ${D(P.home)}°`.replace(`^${p.n}`, sup(p.n)), { color: 'output', size: 13 });
    }
    card(g, 1, 2, [
      { t: 'Powers ignore the name', c: 'polar', weight: 700, size: 1.15 },
      { t: 'z = √3 + i = 2 at 30°', c: 'input', a: seg(t, 1, 2) },
      { t: `30° · ${p.n} = ${P.n30}°`, c: 'polar', a: seg(t, 5, 6) },
      { t: `390° · ${p.n} = ${P.n390}° = ${P.n30}° + ${P.n390 - P.n30}°`, c: 'polar', a: seg(t, 13, 14) },
      { t: `z${sup(p.n)} : length ${exact(P.len)}, angle ${D(P.home)}°`, c: 'output', gap: 0.4, a: seg(t, 18, 19) },
    ]);
  },
});
function sup(n) { return String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join(''); }

// ---------------------------------------------------------------- 7 roots need every name
export function rootsData(p) {
  const step = 360 / p.n;
  const list = Array.from({ length: p.n }, (_, k) => k * step);
  return { step, list, pts: list.map((d) => polar(1, d * D2R)) };
}
export const ROOTS16 = [0, 1, 2, 3].map((k) => polar(2, (45 + 90 * k) * D2R));
const ORDW = { 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 8: 'eighth' };
const roots = storyScene({
  id: 'sr-roots', title: 'Roots need every name', duration: 27.8, still: 25,
  defaults: { n: 5 },
  chips: [{ key: 'n', label: 'Roots of one, n', options: [3, 4, 5, 6, 8].map((n) => ({ label: `n = ${n}`, value: n })) }],
  facts: (p) => { const R = rootsData(p); return { n: String(p.n), nth: ORDW[p.n] || `${p.n}th`, list: R.list.map((d) => exact(d)).join(', '), step: exact(R.step) }; },
  live: (p) => { const R = rootsData(p); return `${p.n} roots of 1 at ${R.list.map((d) => `${exact(d)}°`).join(', ')} · the 4th roots of −16: 2 at 45°, 135°, 225°, 315°`; },
  draw(g, t, p) {
    const R = rootsData(p);
    g.panel(0, 2, { c: [0, 0], r: 1.5 }, `the ${ORDW[p.n] || `${p.n}th`} roots of 1`).axes();
    g.circle([0, 0], 1, { color: 'polar', width: 1.2, alpha: 0.5 });
    const k = Math.min(p.n, Math.floor(seg(t, 4, 11) * p.n + 1e-9));
    for (let i = 0; i < p.n; i++) {
      if (i >= k && t < 11) continue;
      g.line([0, 0], R.pts[i], { color: 'polar', width: 1.6, alpha: 0.7 });
      g.dot(R.pts[i], { color: 'output', r: 5.5 });
      g.label(R.pts[i], `${exact(R.list[i])}°`, { color: 'polar', size: 13, dx: R.pts[i][0] < -0.1 ? -40 : 8 });
    }
    const back = seg(t, 13, 16);
    if (back > 0) g.arc([0, 0], 1.18, -R.step * D2R, 0, { color: 'input', width: 2.6, arrow: true, alpha: back });
    if (back > 0.6) g.label(polar(1.25, (-R.step * D2R) / 2), `step ${p.n} = step 0`, { color: 'input', size: 13 });
    g.note(0.02, 0.98, `÷ ${p.n}: ${R.list.map((d) => exact(d)).join(', ')} (°)`, { color: 'polar', size: 13, align: 'left' });
    const B = seg(t, 18.5, 21);
    g.panel(1, 2, { c: [0, 0], r: 2.7 }, 'the fourth roots of −16').axes();
    if (B > 0) {
      g.circle([0, 0], 2, { color: 'polar', width: 1.2, alpha: 0.5 * B });
      ROOTS16.forEach((q, i) => { g.line([0, 0], q, { color: 'polar', width: 1.4, alpha: 0.6 * B }); g.dot(q, { color: 'output', r: 5.5, alpha: B }); g.label(q, `${45 + 90 * i}°`, { color: 'polar', size: 13, alpha: B, dx: q[0] < 0 ? -40 : 8 }); });
      g.note(0.02, 0.98, '2 at 45° + 90° k = ±√2 ± √2 i', { color: 'output', size: 13, align: 'left', alpha: seg(t, 21, 22) });
    }
  },
});

// ---------------------------------------------------------------- 8 the principal root
export function sqrtData(p) {
  const r = abs(p.w), h = home(p.w);
  const root = polar(Math.sqrt(r), h / 2);
  return { r, h, root, other: polar(Math.sqrt(r), h / 2 + PI), rr: Math.sqrt(r) };
}
const principal = storyScene({
  id: 'sr-principal', title: 'The principal root', duration: 21.5, still: 18,
  defaults: { w: [0, 2] },
  drag: [{ key: 'w', panel: 0, at: (p) => p.w, set: (p, w) => ({ w: abs(w) < 0.2 ? polar(0.2, arg(w)) : w }), label: 'w' }],
  facts: (p) => { const S = sqrtData(p); return { w: exactC(p.w), rr: exact(S.rr), home: D(S.h), half: D(S.h / 2), root: exactC(S.root), other: exactC(S.other) }; },
  live: (p) => { const S = sqrtData(p); return `w = ${exactC(p.w)}: |w| = ${exact(S.r)}, Arg w = ${D(S.h)}° · principal root ${exactC(S.root)} · other root ${exactC(S.other)}`; },
  draw(g, t, p) {
    const S = sqrtData(p);
    g.panel(0, 2, { c: [0, 0], r: Math.max(2.6, S.r * 1.25) }, 'z-plane').axes();
    g.circle([0, 0], S.r, { color: 'polar', width: 1.2, alpha: 0.45 });
    g.circle([0, 0], S.rr, { color: 'polar', width: 1.2, alpha: 0.45, dash: [4, 4] });
    g.arc([0, 0], 0.5, 0, S.h * seg(t, 2, 5), { color: 'polar', width: 2.4 });
    g.dot(p.w, { color: 'cart', r: 6 });
    g.label(p.w, `w = ${exactC(p.w)}`, { color: 'cart', size: 14 });
    const u = seg(t, 7, 11);
    if (u > 0) {
      g.arc([0, 0], 0.75, 0, (S.h / 2) * u, { color: 'output', width: 2.6, arrow: true });
      g.dot(polar(S.rr, (S.h / 2) * u), { color: 'output', r: 6 });
    }
    if (u >= 1) g.label(S.root, exactC(S.root), { color: 'output', size: 14 });
    const v = seg(t, 14, 17);
    if (v > 0) { g.dot(S.other, { color: 'input', r: 5, alpha: v }); g.label(S.other, exactC(S.other), { color: 'input', size: 14, alpha: v }); }
    card(g, 1, 2, [
      { t: 'The principal root', c: 'output', weight: 700, size: 1.15 },
      { t: `w = ${exactC(p.w)}: |w| = ${exact(S.r)}, Arg w = ${D(S.h)}°`, c: 'cart', a: seg(t, 1, 2) },
      { t: `${exact(S.rr)} at ${D(S.h)}°/2 = ${D(S.h / 2)}°`, c: 'polar', a: seg(t, 7, 8) },
      { t: `= ${exactC(S.root)}`, c: 'output', a: seg(t, 11, 12) },
      { t: `other root: ${D(S.h + TAU)}°/2 = ${D(S.h / 2 + PI)}°: ${exactC(S.other)}`, c: 'input', size: 0.9, gap: 0.4, a: seg(t, 15, 16) },
    ]);
  },
});

// ---------------------------------------------------------------- 9 a branch
// The angle with the seam on the positive real axis: in [0°, 360°).
export const angle360 = (z) => { const a = Math.atan2(z[1], z[0]); return a < 0 ? a + TAU : a; };
export const branchWalk = (t) => polar(1.6, lerp(0.12, TAU - 0.12, seg(t, 8, 15)));
const branch = storyScene({
  id: 'sr-branch', title: 'A branch', duration: 22.1, still: 20,
  defaults: { z: [-1, 0] },
  drag: [{ key: 'z', panel: 0, at: (p) => p.z, set: (p, z) => ({ z: abs(z) < 0.2 ? polar(0.2, arg(z)) : z }), label: 'z' }],
  facts: (p) => ({ zname: exactC(p.z), ang: D(angle360(p.z)), cube: D(angle360(p.z) / 3) }),
  live: (p) => `z = ${exactC(p.z)}: angle in [0°, 360°) = ${D(angle360(p.z))}° · cube root at ${D(angle360(p.z) / 3)}°, length ${exact(Math.cbrt(abs(p.z)))}`,
  draw(g, t, p) {
    const seamA = lerp(PI, 0, seg(t, 4, 7));
    const z = t < 16 ? branchWalk(t) : p.z;
    const walking = t >= 8 && t < 16;
    g.panel(0, 2, { c: [0, 0], r: 2.4 }, 'z-plane').axes();
    if (t < 7.5) g.seam(PI, { alpha: 1 - seg(t, 4, 7) });
    g.seam(seamA, { color: 'bad', alpha: t < 4 ? 0.0 : 1 });
    if (t < 4) g.seam(PI);
    if (walking) g.path(sample((s) => branchWalk(s), 8, t, 60), { color: 'input', width: 2.2 });
    g.dot(z, { color: 'input', r: 6 });
    const A = angle360(z);
    g.arc([0, 0], 0.45, 0, A, { color: 'polar', width: 2.2 });
    g.label(z, `${D(A)}°`, { color: 'polar', size: 14 });
    g.label([1.9, 0], 'seam', { color: 'bad', size: 12, dy: -8, alpha: seg(t, 6, 7) });
    g.panel(1, 2, { c: [0, 0], r: 1.8 }, 'w = cube root, this branch').axes();
    g.arc([0, 0], 1.25, 0, TAU / 3, { color: 'output', width: 1, alpha: 0.35 });
    const w = polar(Math.cbrt(abs(z)), A / 3);
    if (walking) g.path(sample((s) => { const q = branchWalk(s); return polar(Math.cbrt(abs(q)), angle360(q) / 3); }, 8, t, 60), { color: 'output', width: 2.2 });
    g.line([0, 0], w, { color: 'output', width: 2 });
    g.dot(w, { color: 'output', r: 6 });
    g.label(w, `${D(A / 3)}°`, { color: 'output', size: 14 });
  },
});

export const SCENES = [sdot, turns, stair, homeS, jump, powers, roots, principal, branch];
