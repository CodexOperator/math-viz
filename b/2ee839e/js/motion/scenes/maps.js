// js/motion/scenes/maps.js — functions as motions: e^z, Log, limits, the derivative under a microscope, Cauchy-Riemann.
import { defScene } from '../scene.js';
import { TAU, seg, ramp, ease, lerp, add, sub, mul, div, scl, conj, abs, arg, polar, cexp, clog, mix, sample, wrapPi, num, cnum, piNum } from '../util.js';

const PI = Math.PI;

// ---------------------------------------------------------------- exp-map: e^z wraps a rectangle onto a piece of annulus
const expMap = defScene({
  id: 'exp-map', title: 'e^z: vertical lines to circles, horizontal lines to rays', duration: 9, panels: 2,
  beats: [[0, 'a rectangle in the z-plane'], [1, 'a vertical side becomes an arc: |w| = e^x'], [3, 'a horizontal side becomes part of a ray: arg w = y'], [5, 'the whole rectangle'], [6.5, 'slide it up by 2πi: the same image']],
  defaults: { x: [-0.8, 0.8], y: [0, PI / 2] },
  presets: {
    quarter: {},
    strip: { x: [-1, 0.9], y: [-PI, PI] },
    // 0 ≤ x ≤ 1, 0 ≤ y ≤ π: the upper half of the annulus 1 ≤ |w| ≤ e.
    half: { x: [0, 1], y: [0, PI] },
    thin: { x: [-0.5, 0.5], y: [PI / 6, PI / 3] },
  },
  draw(g, t, p) {
    const [a0, a1] = p.x;
    const shiftU = seg(t, 6.5, 8.6);
    const sh = TAU * shiftU;
    const [c, d] = [p.y[0] + sh, p.y[1] + sh];
    const lr = Math.max(a1 - a0, p.y[1] - p.y[0]) * 0.62 + 0.3;
    const lc = [(a0 + a1) / 2, (p.y[0] + p.y[1]) / 2];
    const z = seg(t, 6.3, 6.9) * (1 - seg(t, 8.6, 9));
    g.panel(0, 2, { c: [lc[0], lc[1] + PI * z], r: lerp(lr, Math.max(lr, PI + (p.y[1] - p.y[0]) / 2 + 0.4), z) }, 'z').axes({ yfmt: (v) => `${num(v, 1)}i` });
    const R = Math.exp(a1) * 1.25;
    const sides = [
      { k: 'v', x: a0, from: 1, to: 2, col: 'cart' }, { k: 'v', x: a1, from: 2, to: 3, col: 'cart' },
      { k: 'h', y: c, from: 3, to: 4, col: 'polar' }, { k: 'h', y: d, from: 4, to: 5, col: 'polar' },
    ];
    const pt = (s, u) => (s.k === 'v' ? [s.x, lerp(c, d, u)] : [lerp(a0, a1, u), s.y]);
    if (shiftU > 0 && shiftU < 1) g.path([[a0, p.y[0]], [a1, p.y[0]], [a1, p.y[1]], [a0, p.y[1]]], { close: true, color: 'seam', dash: [3, 4], width: 1.2 });
    const fill = ease(ramp(t, 5, 6.2));
    if (fill > 0) g.path([[a0, c], [a1, c], [a1, d], [a0, d]], { close: true, fill: 'input', fillAlpha: 0.14 * fill, width: 0 });
    for (const s of sides) {
      const u = ease(ramp(t, s.from, s.to));
      g.path([pt(s, 0), pt(s, 1)], { color: s.col, width: 1.2, alpha: 0.35 });
      if (u > 0) g.path([pt(s, 0), pt(s, u)], { color: s.col, width: 3 });
      if (u > 0 && u < 1) g.dot(pt(s, u), { color: 'input', r: 4.5 });
    }
    g.note(0, 1, shiftU > 0 ? `moved up by ${num(sh / TAU, 2)} × 2πi` : `x from ${num(a0)} to ${num(a1)},  y from ${piNum(p.y[0])} to ${piNum(p.y[1])}`, { color: 'text' });
    g.panel(1, 2, { c: [0, 0], r: R }, 'w = e^z').axes();
    if (fill > 0) {
      const ring = [...sample((v) => polar(Math.exp(a0), lerp(c, d, v)), 0, 1, 60), ...sample((v) => polar(Math.exp(a1), lerp(d, c, v)), 0, 1, 60)];
      g.path(ring, { close: true, fill: 'output', fillAlpha: 0.16 * fill, width: 0 });
    }
    for (const s of sides) {
      const u = ease(ramp(t, s.from, s.to));
      if (u <= 0) continue;
      g.path(sample((v) => cexp(pt(s, v * u)), 0, 1, 80), { color: s.col, width: 3 });
      if (u < 1) g.dot(cexp(pt(s, u)), { color: 'output', r: 4.5 });
    }
    if (t >= 1 && t < 3) g.note(0, 1, `radius e^x = ${num(Math.exp(t < 2 ? a0 : a1))}`, { color: 'cart' });
    else if (t >= 3 && t < 5) g.note(0, 1, `angle y = ${piNum(t < 4 ? p.y[0] : p.y[1])}`, { color: 'polar' });
    else if (t >= 5) g.note(0, 1, `${num(Math.exp(a0))} ≤ |w| ≤ ${num(Math.exp(a1))}`, { color: 'text' });
  },
  focusAt(t, p) {
    const [a0, a1] = p.x;
    const R = Math.exp(a1);
    if (t < 3) { const x = t < 2 ? a0 : a1; return { at: polar(Math.exp(x), lerp(p.y[0], p.y[1], ease(ramp(t, t < 2 ? 1 : 2, t < 2 ? 2 : 3)))), r: R * 0.75, panel: 1 }; }
    if (t < 5) { const y = t < 4 ? p.y[0] : p.y[1]; return { at: polar(Math.exp(lerp(a0, a1, ease(ramp(t, t < 4 ? 3 : 4, t < 4 ? 4 : 5)))), y), r: R * 0.75, panel: 1 }; }
    return { at: polar(Math.exp((a0 + a1) / 2), (p.y[0] + p.y[1]) / 2 + TAU * seg(t, 6.5, 8.6)), r: R * 0.9, panel: 1 };
  },
});

// ---------------------------------------------------------------- log-map: Log unwraps a piece of annulus; the jump at the cut
const logMap = defScene({
  id: 'log-map', title: 'Log: circles to vertical segments, rays to horizontal lines', duration: 9, panels: 2,
  beats: [[0, 'a piece of annulus in the z-plane'], [1, 'an arc becomes a vertical segment: u = ln r'], [3, 'a ray piece becomes a horizontal segment: v = θ'], [5, 'the whole piece'], [6, 'walk z across the negative real axis'], [7.5, 'Log jumps by 2πi at the cut']],
  defaults: { r: [0.6, 1.8], th: [-PI / 3, (2 * PI) / 3] },
  presets: {
    sector: {},
    upper: { r: [1, 2.4], th: [0, PI] },
    cutPlane: { r: [0.5, 2], th: [-PI * 0.98, PI * 0.98] },
    quarter: { r: [1, Math.E], th: [0, PI / 2] },
  },
  walker(t, p) { const rm = Math.sqrt(p.r[0] * p.r[1]); return polar(rm, lerp(0.72 * PI, 1.28 * PI, seg(t, 6, 9))); },
  draw(g, t, p) {
    const [r1, r2] = p.r;
    const [c, d] = p.th;
    const zOf = (r, th) => polar(r, th);
    const sides = [
      { k: 'arc', r: r1, from: 1, to: 2, col: 'polar' }, { k: 'arc', r: r2, from: 2, to: 3, col: 'polar' },
      { k: 'ray', th: c, from: 3, to: 4, col: 'cart' }, { k: 'ray', th: d, from: 4, to: 5, col: 'cart' },
    ];
    const pt = (s, u) => (s.k === 'arc' ? zOf(s.r, lerp(c, d, u)) : zOf(lerp(r1, r2, u), s.th));
    const fill = ease(ramp(t, 5, 6));
    g.panel(0, 2, { c: [0, 0], r: r2 * 1.25 }, 'z').axes();
    g.seam(PI);
    if (fill > 0) g.path([...sample((v) => zOf(r1, lerp(c, d, v)), 0, 1, 60), ...sample((v) => zOf(r2, lerp(d, c, v)), 0, 1, 60)], { close: true, fill: 'input', fillAlpha: 0.14 * fill, width: 0 });
    for (const s of sides) {
      const u = ease(ramp(t, s.from, s.to));
      g.path(sample((v) => pt(s, v), 0, 1, 60), { color: s.col, width: 1.2, alpha: 0.35 });
      if (u > 0) g.path(sample((v) => pt(s, v * u), 0, 1, 60), { color: s.col, width: 3 });
      if (u > 0 && u < 1) g.dot(pt(s, u), { color: 'input', r: 4.5 });
    }
    const walking = t >= 6;
    const z = this.walker(t, p);
    if (walking) {
      g.path(sample((v) => this.walker(lerp(6, t, v), p), 0, 1, 40), { color: 'input', width: 2 });
      g.dot(z, { color: 'input', r: 5 });
      g.label(z, 'z', { color: 'input' });
    }
    g.panel(1, 2, { c: [(Math.log(r1) + Math.log(r2)) / 2, 0], r: PI * 1.3 }, 'w = Log z').axes({ yfmt: (v) => `${num(v, 1)}i` });
    const b = g.bounds();
    g.line([b.x0, PI], [b.x1, PI], { color: 'seam', dash: [6, 5], width: 1.6 }).line([b.x0, -PI], [b.x1, -PI], { color: 'seam', dash: [6, 5], width: 1.6 });
    g.label([b.x1, PI], 'v = π', { color: 'muted', align: 'right', dx: -6, dy: -5, size: 11 }).label([b.x1, -PI], 'v = −π', { color: 'muted', align: 'right', dx: -6, dy: 14, size: 11 });
    if (fill > 0) g.path([[Math.log(r1), c], [Math.log(r2), c], [Math.log(r2), d], [Math.log(r1), d]], { close: true, fill: 'output', fillAlpha: 0.16 * fill, width: 0 });
    for (const s of sides) {
      const u = ease(ramp(t, s.from, s.to));
      if (u <= 0) continue;
      const a = s.k === 'arc' ? [Math.log(s.r), c] : [Math.log(r1), s.th];
      const e = s.k === 'arc' ? [Math.log(s.r), lerp(c, d, u)] : [lerp(Math.log(r1), Math.log(r2), u) , s.th];
      // ln r is not linear in r along a ray: place the moving end by the real formula.
      const end = s.k === 'ray' ? clog(pt(s, u)) : e;
      g.line(a, s.k === 'ray' ? [end[0], s.th] : e, { color: s.col, width: 3 });
      if (u < 1) g.dot(s.k === 'ray' ? [end[0], s.th] : e, { color: 'output', r: 4.5 });
    }
    if (walking) {
      const w = clog(z);
      const tr = [];
      for (let i = 0; i <= 60; i++) {
        const wi = clog(this.walker(lerp(6, t, i / 60), p));
        if (tr.length && tr[tr.length - 1] && Math.abs(tr[tr.length - 1][1] - wi[1]) > PI) tr.push(null);
        tr.push(wi);
      }
      g.path(tr, { color: 'output', width: 2.4 });
      for (const k of [-1, 1]) g.dot([w[0], w[1] + TAU * k], { color: 'output', alpha: 0.35, r: 4 });
      g.dot(w, { color: 'output', r: 5 });
      g.note(0, 1, `Log z = ${num(w[0])} + ${num(w[1])}i`, { color: 'output' });
    } else if (t >= 1 && t < 3) g.note(0, 1, `u = ln r = ${num(Math.log(t < 2 ? r1 : r2))}`, { color: 'polar' });
    else if (t >= 3 && t < 5) g.note(0, 1, `v = θ = ${piNum(t < 4 ? c : d)}`, { color: 'cart' });
    else if (t >= 5) g.note(0, 1, `${num(Math.log(r1))} ≤ u ≤ ${num(Math.log(r2))}`, { color: 'text' });
  },
  focusAt(t, p) {
    if (t >= 6) return { at: this.walker(t, p), r: p.r[1] * 0.6, panel: 0 };
    return { at: polar(Math.sqrt(p.r[0] * p.r[1]), (p.th[0] + p.th[1]) / 2), r: p.r[1] * 0.9, panel: 0 };
  },
});

// ---------------------------------------------------------------- limit-paths: every direction must agree
const LIMF = {
  conj: { f: (z) => div(conj(z), z), name: 'z̄ / z', r: 1.5 },
  sq: { f: (z) => mul(z, z), name: 'z²', r: 1.5 },
  rez: { f: (z) => [z[0] / abs(z), 0], name: 'Re z / |z|', r: 1.5 },
  conjSq: { f: (z) => { const q = div(conj(z), z); return mul(q, q); }, name: '(z̄ / z)²', r: 1.5 },
};
const PATH_COLS = ['cart', 'polar', 'input', 'output', 'bad'];
const limitPaths = defScene({
  id: 'limit-paths', title: 'A limit: every path must give the same value', duration: 8, panels: 2,
  beats: [[0, 'come in to 0 along one line'], [1.8, 'a second line'], [3.1, 'a third'], [4.4, 'a fourth'], [5.7, 'a curved path'], [7, 'compare where the values went']],
  defaults: { kind: 'conj', angles: [0, PI / 5, PI / 2, (3 * PI) / 4] },
  presets: { conj: {}, sq: { kind: 'sq' }, rez: { kind: 'rez' }, conjSq: { kind: 'conjSq' } },
  pathPoint(k, u, p) {
    const r = 1.5 * (1 - u) + 0.004;
    if (k < p.angles.length) return polar(r, p.angles[k]);
    return polar(r, -0.5 - 2.2 * r);                      // a spiral in
  },
  draw(g, t, p) {
    const F = LIMF[p.kind] || LIMF.conj;
    const n = p.angles.length + 1;
    const prog = (k) => ease(ramp(t, 0.5 + 1.3 * k, 0.5 + 1.3 * k + 1.15));
    g.panel(0, 2, { c: [0, 0], r: 1.8 }, 'z').axes();
    for (let k = 0; k < n; k++) {
      const u = prog(k);
      g.path(sample((v) => this.pathPoint(k, v, p), 0, 1, 50), { color: PATH_COLS[k], width: 1.2, alpha: 0.3 });
      if (u <= 0) continue;
      g.path(sample((v) => this.pathPoint(k, v * u, p), 0, 1, 50), { color: PATH_COLS[k], width: 2.6, arrow: u < 1 });
      if (u < 1) g.dot(this.pathPoint(k, u, p), { color: PATH_COLS[k], r: 5 });
    }
    g.ring([0, 0], { color: 'text', r: 5, width: 1.6 });
    g.panel(1, 2, { c: [0, 0], r: 1.5 }, `w = ${F.name}`).axes();
    g.circle([0, 0], 1, { color: 'seam', width: 1, dash: [3, 4], alpha: 0.6 });
    const ends = [];
    for (let k = 0; k < n; k++) {
      const u = prog(k);
      if (u <= 0) continue;
      const tr = sample((v) => F.f(this.pathPoint(k, v * u, p)), 0, 1, 60);
      g.path(tr, { color: PATH_COLS[k], width: 2.2 });
      const w = F.f(this.pathPoint(k, u, p));
      g.dot(w, { color: PATH_COLS[k], r: u < 1 ? 5 : 6 });
      if (u >= 1) ends.push(w);
    }
    if (t >= 7 && ends.length > 1) {
      const spread = Math.max(...ends.map((a) => Math.max(...ends.map((b) => abs(sub(a, b))))));
      g.note(0, 1, spread < 0.02 ? 'every path ends at the same value: the limit exists' : 'the paths end at different values: no limit', { color: spread < 0.02 ? 'input' : 'bad' });
    }
  },
  focusAt(t, p) {
    const k = Math.min(p.angles.length, Math.max(0, Math.floor((t - 0.5) / 1.3)));
    return { at: this.pathPoint(k, ease(ramp(t, 0.5 + 1.3 * k, 0.5 + 1.3 * k + 1.15)), p), r: 1, panel: 0 };
  },
});

// ---------------------------------------------------------------- derivative: under the microscope a map is a turn and a stretch
const DF = {
  sq: { f: (z) => mul(z, z), d: (z) => scl(z, 2), z0: [1, 0.5], name: 'z²' },
  exp: { f: cexp, d: cexp, z0: [0.3, 0.8], name: 'e^z' },
  inv: { f: (z) => div([1, 0], z), d: (z) => scl(div([1, 0], mul(z, z)), -1), z0: [0.9, 0.5], name: '1/z' },
  log: { f: clog, d: (z) => div([1, 0], z), z0: [1, 1], name: 'Log z' },
  cube: { f: (z) => mul(z, mul(z, z)), d: (z) => scl(mul(z, z), 3), z0: [0.8, 0.4], name: 'z³' },
  conj: { f: conj, d: null, z0: [1, 0.5], name: 'z̄' },
};
const SPOKES = 12;
const derivative = defScene({
  id: 'derivative', title: 'The derivative under a microscope', duration: 8, panels: 2,
  beats: [[0, 'a ring around z₀ and its image'], [1, 'zoom in on both'], [6, 'up close: one turn and one stretch'], [7, 'f′(z₀) is that turn and that stretch']],
  defaults: { kind: 'sq' },
  presets: { sq: {}, exp: { kind: 'exp' }, inv: { kind: 'inv' }, log: { kind: 'log' }, cube: { kind: 'cube' }, conj: { kind: 'conj' } },
  rho(t) { return 0.7 * Math.pow(0.06 / 0.7, ease(ramp(t, 1, 6))); },
  draw(g, t, p) {
    const F = DF[p.kind] || DF.sq;
    const z0 = F.z0, w0 = F.f(z0);
    const rho = this.rho(t);
    const fp = F.d ? F.d(z0) : [1, 0];
    const scale = F.d ? abs(fp) : 1;
    g.panel(0, 2, { c: z0, r: rho * 1.7 }, `z   ×${num(0.7 / rho, 1)}`).axes({ ticks: rho > 0.3 });
    const col = (k) => ['cart', 'polar', 'input', 'output'][k % 4];
    g.circle(z0, rho, { color: 'input', width: 2 });
    for (let k = 0; k < SPOKES; k++) g.line(z0, add(z0, polar(rho, (TAU * k) / SPOKES)), { color: col(k), width: k === 0 ? 3.4 : 1.6, alpha: k === 0 ? 1 : 0.75 });
    g.arc(z0, rho * 1.18, 0, PI / 2, { color: 'text', width: 1.6, arrow: true });
    g.dot(z0, { color: 'input', r: 4 });
    g.label(z0, 'z₀', { color: 'input', dy: 16 });
    g.panel(1, 2, { c: w0, r: rho * scale * 1.7 }, `w = ${F.name}`).axes({ ticks: rho > 0.3 });
    if (F.d) g.circle(w0, rho * scale, { color: 'seam', dash: [4, 4], width: 1.2 });
    g.path(sample((a) => F.f(add(z0, polar(rho, a))), 0, TAU, 96), { color: 'output', width: 2, close: true });
    for (let k = 0; k < SPOKES; k++) g.path(sample((s) => F.f(add(z0, polar(rho * s, (TAU * k) / SPOKES))), 0, 1, 16), { color: col(k), width: k === 0 ? 3.4 : 1.6, alpha: k === 0 ? 1 : 0.75 });
    g.path(sample((a) => F.f(add(z0, polar(rho * 1.18, a))), 0, PI / 2, 24), { color: 'text', width: 1.6, arrow: true });
    g.dot(w0, { color: 'output', r: 4 });
    g.label(w0, 'f(z₀)', { color: 'output', dy: 16 });
    if (F.d) {
      if (t >= 6) g.note(0, 1, `f′(z₀) = ${cnum(fp)}: turn ${num(arg(fp))}, stretch ${num(abs(fp))}`, { color: 'output' });
      else g.note(0, 1, 'the image ring gets rounder as you zoom', { color: 'muted' });
    } else g.note(0, 1, 'mirrored: the small arrow runs the other way round', { color: 'bad' });
  },
});

// ---------------------------------------------------------------- cr-square: is the step up the step across turned by 90°?
const CRF = {
  sq: { f: (z) => mul(z, z), z0: [0.9, 0.5], name: 'z²' },
  exp: { f: cexp, z0: [0.2, 0.7], name: 'e^z' },
  conj: { f: conj, z0: [0.9, 0.5], name: 'z̄' },
  stretch: { f: (z) => [z[0], 2 * z[1]], z0: [0.9, 0.5], name: 'x + 2iy' },
  modsq: { f: (z) => [z[0] * z[0] + z[1] * z[1], 0], z0: [0.9, 0.5], name: '|z|²' },
};
const crSquare = defScene({
  id: 'cr-square', title: 'Cauchy-Riemann: a small square stays a square', duration: 7, panels: 2,
  beats: [[0, 'a small square: one step across, one step up'], [1, 'the image of the step across'], [2.5, 'the image of the step up'], [4, 'turn the first image by 90°'], [5.5, 'does it land on the second?']],
  defaults: { kind: 'sq', h: 0.22 },
  presets: { sq: {}, exp: { kind: 'exp' }, conj: { kind: 'conj' }, stretch: { kind: 'stretch' }, modsq: { kind: 'modsq' } },
  draw(g, t, p) {
    const F = CRF[p.kind] || CRF.sq;
    const z0 = F.z0, h = p.h;
    const w0 = F.f(z0);
    // The two arrows are the true partial derivatives times h: where the two steps go, to first order.
    const e = 1e-5;
    const fx = scl(sub(F.f(add(z0, [e, 0])), F.f(sub(z0, [e, 0]))), h / (2 * e)), fy = scl(sub(F.f(add(z0, [0, e])), F.f(sub(z0, [0, e]))), h / (2 * e));
    const corners = [z0, add(z0, [h, 0]), add(z0, [h, h]), add(z0, [0, h])];
    g.panel(0, 2, { c: add(z0, [h / 2, h / 2]), r: h * 1.5 }, 'z').axes({ ticks: false });
    g.path(corners, { close: true, color: 'input', fill: 'input', fillAlpha: 0.12, width: 1.4 });
    g.arrow(z0, corners[1], { color: 'cart', width: 3 }).arrow(z0, corners[3], { color: 'polar', width: 3 });
    g.label(mix(z0, corners[1], 0.5), 'step across', { color: 'cart', dy: 16, dx: -24 }).label(mix(z0, corners[3], 0.5), 'step up', { color: 'polar', align: 'right', dx: -8 });
    g.dot(z0, { color: 'input', r: 4 });
    const m = Math.max(abs(fx), abs(fy), 1e-6);
    g.panel(1, 2, { c: add(w0, scl(add(fx, fy), 0.5)), r: m * 1.6 }, `w = ${F.name}`).axes({ ticks: false });
    const edge = (a, b) => sample((s) => F.f(mix(a, b, s)), 0, 1, 12);
    g.path([...edge(corners[0], corners[1]), ...edge(corners[1], corners[2]), ...edge(corners[2], corners[3]), ...edge(corners[3], corners[0])], { close: true, color: 'output', fill: 'output', fillAlpha: 0.12, width: 1.4 });
    const a = ease(ramp(t, 1, 2.2)), b = ease(ramp(t, 2.5, 3.7));
    if (a > 0) g.arrow(w0, add(w0, scl(fx, a)), { color: 'cart', width: 3 });
    if (b > 0) g.arrow(w0, add(w0, scl(fy, b)), { color: 'polar', width: 3 });
    const rot = ease(ramp(t, 4, 5.4));
    if (t >= 4) {
      const ghost = mul(fx, polar(1, (PI / 2) * rot));
      g.arc(w0, abs(fx) * 0.6, arg(fx), arg(fx) + (PI / 2) * rot, { color: 'seam', width: 1.6, arrow: true });
      g.arrow(w0, add(w0, ghost), { color: 'cart', width: 2.2, dash: [5, 4] });
    }
    g.dot(w0, { color: 'output', r: 4 });
    const ok = abs(sub(mul(fx, [0, 1]), fy)) < 1e-4 * m;
    const ux = fx[0] / h, vx = fx[1] / h, uy = fy[0] / h, vy = fy[1] / h;
    if (t >= 5.5) g.note(0, 1, ok ? 'yes: f_y = i f_x. The square stays a square.' : 'no: the map bends or mirrors the square.', { color: ok ? 'input' : 'bad' });
    else if (t >= 2.5) g.note(0, 1, `u_x ≈ ${num(ux, 1)}, v_y ≈ ${num(vy, 1)};  u_y ≈ ${num(uy, 1)}, −v_x ≈ ${num(-vx, 1)}`, { color: 'text' });
  },
});

// ---------------------------------------------------------------- mapping: z^n opens the fan; z and −z land together
const mapping = defScene({
  id: 'mapping', title: 'A function moves the plane: w = zⁿ', duration: 7,
  beats: [[0, 'the z-plane with two marked points'], [1, 'every angle is multiplied by n, every length raised to the n'], [5, 'the marked points land on the same w'], [6, 'every w gets hit']],
  defaults: { n: 2, th: [-PI, PI], marks: [[1.1, 0.75]] },
  presets: {
    square: {},
    cube: { n: 3, marks: [[1.2, 0.5]] },
    // On the right half-plane z² is one-to-one: no two points meet.
    half: { n: 2, th: [-PI / 2, PI / 2], marks: [[1.1, 0.75]], single: true },
    sector: { n: 2, th: [0, PI / 4], marks: [[1.2, 0.3]], single: true },
  },
  power(t, p) { return 1 + (p.n - 1) * ease(ramp(t, 1, 5)); },
  draw(g, t, p) {
    const s = this.power(t, p);
    const M = (r, th) => polar(Math.pow(r, s), th * s);
    const R = 1.5;
    g.frame({ c: [0, 0], r: Math.pow(R, p.n) * 1.1 }).axes();
    const [c, d] = p.th;
    for (const r of [0.5, 1, 1.5]) g.path(sample((th) => M(r, th), c, d, 120), { color: 'polar', width: r === 1 ? 2 : 1.3, alpha: 0.8 });
    const rays = Math.max(2, Math.round((d - c) / (PI / 6)));
    for (let k = 0; k <= rays; k++) {
      const th = lerp(c, d, k / rays);
      const edge = k === 0 || k === rays;
      g.path(sample((r) => M(r, th), 0, R, 24), { color: edge ? 'seam' : 'cart', width: edge ? 2.2 : 1.2, alpha: edge ? 1 : 0.7, dash: edge ? [5, 4] : null });
    }
    g.path([...sample((th) => M(R, th), c, d, 120), [0, 0]], { close: true, fill: 'input', fillAlpha: 0.08, width: 0 });
    p.marks.forEach((z) => {
      const r = abs(z), th = arg(z);
      const twins = p.single ? [th] : Array.from({ length: p.n }, (_, k) => wrapPi(th + (TAU * k) / p.n));
      twins.forEach((a, k) => { const w = M(r, a); g.dot(w, { color: k ? 'output' : 'input', r: 5 }); if (t < 1) g.label(w, k ? (p.n === 2 ? '−z' : `z·ω${k > 1 ? '²' : ''}`) : 'z', { color: k ? 'output' : 'input' }); });
      if (t >= 5) g.label(M(r, th), p.single ? 'one z for this w' : `${p.n} points, one w`, { color: 'output' });
    });
    g.note(0, 1, `w = z^${num(s, 2)}`, { color: 'text' });
  },
  focusAt(t, p) {
    const s = this.power(t, p);
    const z = p.marks[0];
    return { at: polar(Math.pow(abs(z), s), arg(z) * s), r: Math.pow(1.5, p.n) * 0.6 };
  },
});

// ---------------------------------------------------------------- sets: the ε-disk probe on an annulus
const sets = defScene({
  id: 'sets', title: 'Open, boundary, bounded, connected', duration: 9,
  beats: [[0, 'the set: 1 < |z| ≤ 2.2'], [1, 'an interior point: a small disk fits inside'], [3, 'a boundary point: every disk pokes out'], [5, 'bounded: one big disk holds all of it'], [6, 'connected: a path inside joins any two points'], [7.5, 'a loop around the hole cannot shrink to a point']],
  defaults: {},
  presets: { plain: {} },
  probe(t) {
    const r = lerp(1.6, 2.2, seg(t, 3, 3.8));
    return { z: polar(r, lerp(0.7, 1.2, seg(t, 1, 5))), eps: t < 3 ? lerp(0.15, 0.5, seg(t, 1, 2.6)) : lerp(0.55, 0.14, seg(t, 3.6, 5)) };
  },
  draw(g, t) {
    g.frame({ c: [0, 0], r: 3 }).axes();
    const ring = [...sample((a) => polar(2.2, a), 0, TAU, 96), ...sample((a) => polar(1, -a), 0, TAU, 96)];
    g.ctx.save();
    g.path(ring, { fill: 'input', fillAlpha: 0.14, width: 0 });
    g.ctx.restore();
    g.circle([0, 0], 2.2, { color: 'input', width: 2.4 });
    g.circle([0, 0], 1, { color: 'input', width: 2, dash: [5, 5] });
    if (t >= 1 && t < 5.4) {
      const pr = this.probe(t);
      const pr0 = abs(pr.z);
      const onEdge = pr0 + pr.eps > 2.2 || pr0 - pr.eps <= 1;
      g.circle(pr.z, pr.eps, { color: onEdge ? 'bad' : 'output', fill: true, fillAlpha: 0.2, width: 2, alpha: 1 - seg(t, 5, 5.4) });
      g.dot(pr.z, { color: onEdge ? 'bad' : 'output', r: 4 });
      g.note(0, 1, onEdge ? `ε = ${num(pr.eps)}: part inside the set, part outside` : `ε = ${num(pr.eps)}: the whole disk is inside the set`, { color: onEdge ? 'bad' : 'output' });
    }
    if (t >= 5) {
      const a = ease(ramp(t, 5, 5.8));
      g.circle([0, 0], 2.7, { color: 'seam', width: 2, dash: [8, 5], alpha: a });
      if (t < 6) g.note(0, 1, 'every point has |z| ≤ 2.7', { color: 'muted' });
    }
    if (t >= 6 && t < 7.5) {
      const A = polar(1.5, 0.3), u = ease(ramp(t, 6, 7.3));
      g.path(sample((v) => polar(lerp(1.5, 1.9, v * u), 0.3 + 2.9 * v * u), 0, 1, 60), { color: 'output', width: 2.6, arrow: true });
      g.dot(A, { color: 'output', r: 4 }).dot(polar(1.9, 3.2), { color: 'output', r: 4 });
      g.note(0, 1, 'the path never leaves the set', { color: 'output' });
    }
    if (t >= 7.5) {
      const r = lerp(1.9, 1.04, ease(ramp(t, 7.5, 8.6)));
      g.circle([0, 0], r, { color: 'polar', width: 2.6 });
      g.note(0, 1, 'stuck on the hole: the annulus is not simply connected', { color: 'polar' });
    }
  },
  focusAt(t) {
    if (t >= 1 && t < 5) return { at: this.probe(t).z, r: 1.3 };
    return { at: [0, 0], r: 2.9 };
  },
});

export const SCENES = [expMap, logMap, limitPaths, derivative, crSquare, mapping, sets];
