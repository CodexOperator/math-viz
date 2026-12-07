// js/viz/walk.js — THE WALK: arrows tip to tail. A series is a walk of terms; a contour integral is a walk of
// f(z)·Δz steps; ML is how far such a walk can get. Used by home, series, tintegral, contour, ml (ARCHITECTURE 7.1).
// Contract: mount(host, { ctx, place, preset }) -> unmount ; PRESETS.
import { h, texBlock, prefersReduced } from '../core/rich.js';
import { cx, C, TAU, fmt, fmtReal, uid, slider, choice, clock, drawChain, drawRing, riemann, integrate, circlePath, segPath, fitPoints, notePath, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';

const fact = (n) => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
const I = C(0, 1);

export const PRESETS = {
  // ---- series
  geometric: {
    mode: 'series', tex: String.raw`\sum_{n=0}^{\infty} z^n = 1 + z + z^2 + \cdots`, from: 0, maxN: 60, startN: 14,
    drag: C(0.55, 0.55), term: (n, z) => cx.pow(z, n),
    limit: (z) => (cx.abs(z) < 1 ? cx.inv(cx.sub(C(1), z)) : null), limitName: '1/(1 − z)',
    ratio: (z) => cx.abs(z), view: { x: [-1.5, 2.5], y: [-1.6, 2.0] },
    note: 'Drag z. Inside the unit circle every step is shorter than the last by the factor |z|, so the walk spirals in to 1/(1 − z). On or outside the circle the steps never shrink and the walk never settles.',
  },
  'rev-ser-1': {
    mode: 'series', tex: String.raw`\sum_{n=0}^{\infty} \frac{2in}{n - 2 + i}`, from: 0, maxN: 24, startN: 8,
    term: (n) => cx.div(C(0, 2 * n), C(n - 2, 1)), stepLimit: C(0, 2), stepLimitName: '2i',
    note: 'The steps do not shrink to 0. They tend to 2i, so the walk marches straight up for ever: the series diverges (divergence test).',
  },
  'rev-ser-2': {
    mode: 'series', tex: String.raw`\sum_{n=0}^{\infty} \frac{n}{n!\,(3i)^n}`, from: 0, maxN: 12, startN: 4,
    term: (n) => cx.div(C(n), cx.scale(cx.pow(C(0, 3), n), fact(n))), ratioSeq: (n) => 1 / (3 * Math.max(n, 1)),
    note: 'Each step is shorter than the one before by about 1/(3n). The ratio tends to 0 < 1, so the steps collapse and the walk settles: the series converges absolutely.',
  },
  // ---- integrals in t (the path is the interval on the real axis)
  'hw-6-1-1b': {
    mode: 'integral', tex: String.raw`\int_0^1 (t + 2i)^3\,dt`, f: (z) => cx.pow(cx.add(z, C(0, 2)), 3), paths: [{ label: 't from 0 to 1', path: (t) => C(t, 0), a: 0, b: 1 }],
    exact: C(-23 / 4, -6), exactName: '−23/4 − 6i', tAxis: true,
    note: 'Here the path is just the interval 0 ≤ t ≤ 1, so every Δt is real. Each step is f(t)·Δt: the value f(t), shrunk. Adding the steps adds the real parts and the imaginary parts separately.',
  },
  'lec-int-eit': {
    mode: 'integral', tex: String.raw`\int_0^{\pi} e^{it}\,dt = 2i`, f: (z) => cx.exp(C(0, z.re)), paths: [{ label: 't from 0 to π', path: (t) => C(t, 0), a: 0, b: Math.PI }],
    exact: C(0, 2), exactName: '2i', tAxis: true,
    note: 'The steps e^{it}·Δt turn through half a circle. Their real parts cancel in pairs and their imaginary parts add up to 2.',
  },
  'lec-int-t-cubed': {
    mode: 'integral', tex: String.raw`\int_0^1 (t - i)^3\,dt = -\tfrac54`, f: (z) => cx.pow(cx.sub(z, I), 3), paths: [{ label: 't from 0 to 1', path: (t) => C(t, 0), a: 0, b: 1 }],
    exact: C(-5 / 4, 0), exactName: '−5/4', tAxis: true,
    note: 'Expand, split into real and imaginary parts, integrate each. The imaginary parts cancel exactly.',
  },
  // ---- contour integrals
  'one-over-z': {
    mode: 'integral', tex: String.raw`\oint_{|z|=1} \frac{dz}{z} = 2\pi i`, f: (z) => cx.inv(z), paths: [{ label: 'unit circle, counterclockwise', path: circlePath(C(0), 1), a: 0, b: TAU, closed: true }],
    exact: C(0, TAU), exactName: '2πi', bad: [C(0)],
    note: 'On the unit circle 1/z = e^{−iθ} and Δz ≈ i e^{iθ} Δθ, so every step f·Δz = i·Δθ points straight up. The walk climbs the imaginary axis to 2πi: one step of the staircase of log z.',
  },
  'z-dz': {
    mode: 'integral', tex: String.raw`\oint_{|z|=1} z\,dz = 0`, f: (z) => z, paths: [{ label: 'unit circle, counterclockwise', path: circlePath(C(0), 1), a: 0, b: TAU, closed: true }],
    exact: C(0), exactName: '0',
    note: 'z has no singular point, so the steps z·Δz turn twice as fast as the path and the walk curls round and comes home: the integral is 0 (Cauchy-Goursat).',
  },
  'hw-6-2-7b': {
    mode: 'integral', tex: String.raw`\oint_{|z|=4} \bar z\,dz = 32\pi i`, f: (z) => cx.conj(z), paths: [{ label: 'circle of radius 4, counterclockwise', path: circlePath(C(0), 4), a: 0, b: TAU, closed: true }],
    exact: C(0, 32 * Math.PI), exactName: '32πi',
    note: 'z̄ is analytic nowhere, so the loop does not come home. On |z| = 4, z̄·Δz = 4e^{−iθ}·4i e^{iθ}Δθ = 16i·Δθ: every step points straight up, and 16·2π = 32π.',
  },
  'hw-6-2-13': {
    mode: 'integral', tex: String.raw`\int_C e^z\,dz,\quad C:\ 1 \to 1 + i\pi`, f: (z) => cx.exp(z), paths: [{ label: 'segment from 1 to 1 + iπ', path: segPath(C(1), C(1, Math.PI)), a: 0, b: 1 }],
    exact: C(-2 * Math.E, 0), exactName: '−2e',
    note: 'Parameterize z(t) = 1 + iπt, dz = iπ dt. The answer matches the antiderivative: e^z at the end minus e^z at the start.',
  },
  'lec-z-circle': {
    mode: 'integral', tex: String.raw`\oint_{|z|=1} z\,dz = 0`, f: (z) => z, paths: [{ label: 'z(t) = e^{it}, 0 ≤ t ≤ 2π', path: circlePath(C(0), 1), a: 0, b: TAU, closed: true }, { label: 'z(t) = e^{2πit}, 0 ≤ t ≤ 1', path: (t) => cx.fromPolar(1, TAU * t), a: 0, b: 1, closed: true }],
    exact: C(0), exactName: '0',
    note: 'Two parameterizations of the same circle give the same walk. The value belongs to the contour, not to the formula for z(t).',
  },
  'lec-zbar-line': {
    mode: 'integral', tex: String.raw`\int_C \bar z\,dz,\quad C:\ 1 + i \to 2 - i`, f: (z) => cx.conj(z), paths: [{ label: 'segment from 1 + i to 2 − i', path: segPath(C(1, 1), C(2, -1)), a: 0, b: 1 }],
    exact: C(1.5, -3), exactName: '3/2 − 3i',
    note: 'Segment: z(t) = z₀ + t(z₁ − z₀), so dz = (z₁ − z₀) dt = (1 − 2i) dt.',
  },
  'lec-z2-two-paths': {
    mode: 'integral', tex: String.raw`\int_C z^2\,dz \ \text{from } 1 \text{ to } i`, f: (z) => cx.mul(z, z),
    paths: [{ label: 'straight segment', path: segPath(C(1), I), a: 0, b: 1 }, { label: 'quarter circle', path: circlePath(C(0), 1), a: 0, b: Math.PI / 2 }],
    exact: C(-1 / 3, -1 / 3), exactName: '−1/3 − i/3',
    note: 'Two different paths, two different walks, one end point. z² has the antiderivative z³/3, so only the endpoints matter.',
  },
  // ---- ML
  'rev-pf-1': {
    mode: 'ml', tex: String.raw`\left|\oint_{|z|=1} (z + 1)\,dz\right| \le ML = 2\cdot 2\pi = 4\pi`, f: (z) => cx.add(z, C(1)),
    paths: [{ label: 'unit circle', path: circlePath(C(0), 1), a: 0, b: TAU, closed: true }], exact: C(0), exactName: '0', M: 2, Mname: '2', L: TAU, Lname: '2π', MLname: '4π',
    note: 'Each step f·Δz is at most M·|Δz| long, with M = 2 (reached at z = 1). The steps’ lengths add up to at most M·L = 4π, so the walk cannot leave the dashed circle. It actually comes home to 0: a bound does not have to be tight.',
  },
  'lec-ml-segment': {
    mode: 'ml', tex: String.raw`\left|\int_C \frac{dz}{z^2 + 1}\right| \le \frac{1}{2\sqrt5},\quad C:\ 2 \to 2 + i`, f: (z) => cx.inv(cx.add(cx.mul(z, z), C(1))),
    paths: [{ label: 'segment from 2 to 2 + i', path: segPath(C(2), C(2, 1)), a: 0, b: 1 }], exact: null, M: 1 / (2 * Math.sqrt(5)), Mname: '1/(2√5)', L: 1, Lname: '1', MLname: '1/(2√5) ≈ 0.224',
    note: 'On the segment |z² + 1| = |z − i||z + i| ≥ 2·√5, so |f| ≤ 1/(2√5) = M. The length is L = 1.',
  },
  'lec-ml-circle': {
    mode: 'ml', tex: String.raw`\left|\oint_{|z|=2} (z^2 + 1)\,dz\right| \le 5\cdot 4\pi = 20\pi`, f: (z) => cx.add(cx.mul(z, z), C(1)),
    paths: [{ label: 'circle of radius 2', path: circlePath(C(0), 2), a: 0, b: TAU, closed: true }], exact: C(0), exactName: '0', M: 5, Mname: '5', L: 2 * TAU, Lname: '4π', MLname: '20π',
    note: '|z² + 1| ≤ |z|² + 1 = 5 on the circle, and L = 4π. The true value is 0.',
  },
};
const FALLBACK = { series: 'geometric', integral: 'one-over-z', ml: 'rev-pf-1' };

const CSS = `
.walk-budget { display: grid; gap: 0.25rem; font-size: 0.9rem; }
.walk-budget-bar { position: relative; height: 0.9rem; border: 1px solid var(--border-strong); border-radius: 999px; background: var(--surface-2); overflow: hidden; }
.walk-budget-bar > i { position: absolute; inset: 0 auto 0 0; width: var(--pct, 0%); background: var(--output); }
.walk-formula .katex-display { margin: 0; }
`;
function ensureCss() {
  if (document.head.querySelector('style[data-for="viz-walk"]')) return;
  const st = document.createElement('style');
  st.setAttribute('data-for', 'viz-walk');
  st.textContent = CSS;
  document.head.appendChild(st);
}

export function mount(host, { ctx, place, preset } = {}) {
  ensureCss();
  const dflt = place && place.id === 'ml' ? FALLBACK.ml : place && (place.id === 'series') ? FALLBACK.series : FALLBACK.integral;
  const P = PRESETS[preset] || PRESETS[dflt];
  const id = uid('walk');
  const root = h('div', { class: 'viz walk', id, 'data-preset': PRESETS[preset] ? preset : dflt, 'data-mode': P.mode });
  host.append(root);
  const reduced = prefersReduced(ctx);
  const off = P.mode === 'series' ? mountSeries(root, P, id) : mountIntegral(root, P, id, reduced);
  return () => { try { off(); } catch { /* already gone */ } root.remove(); };
}

// ------------------------------------------------------------------------------------------------ series
function mountSeries(root, P, id) {
  let z = P.drag ? { ...P.drag } : null;
  let N = P.startN;
  const formula = h('div', { class: 'walk-formula' }, texBlock(P.tex));
  const planeHost = h('div', null);
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const sN = slider({ id: `${id}-n`, label: 'Steps taken', min: 1, max: P.maxN, value: N, tone: 'output', format: (v) => `N = ${v}`, onInput: (v) => { N = v; update(); } });
  root.append(formula, h('div', { class: 'viz-split' }, planeHost, h('div', { class: 'viz-side' }, sN.el, verdict, readout, prose(h('p', { class: 'viz-caption' }), P.note))));

  const sums = () => {
    const pts = [C(0)];
    const terms = [];
    let s = C(0);
    for (let k = 0; k < P.maxN; k++) {
      const t = P.term(P.from + k, z);
      terms.push(t);
      s = cx.add(s, t);
      pts.push(s);
    }
    return { pts, terms };
  };
  let data = sums();
  const view = P.view || null;
  const plane = mkPlane(planeHost, { id: `${id}-plane`, xRange: view ? view.x : [-3, 3], yRange: view ? view.y : [-3, 3], grid: 'cart', maxWidth: 560,
    ariaLabel: 'The walk of partial sums', wheel: 'ctrl' });
  if (!view) fitPoints(plane, data.pts.filter((p) => cx.abs(p) < 1e3), 0.25);
  plane.addLayer((c, p) => {
    if (P.drag) drawCircle(c, p, C(0), 1, { color: '--polar', dash: [6, 5], width: 1.5 });
    const pts = data.pts.slice(0, N + 1).filter((q) => Number.isFinite(q.re) && Number.isFinite(q.im) && cx.abs(q) < 1e6);
    drawChain(c, p, pts, { color: '--output', heads: pts.length <= 30 });
    for (let k = 1; k < pts.length; k++) drawDot(c, p, pts[k], { color: '--output', radius: k === pts.length - 1 ? 5 : 2.5, halo: k === pts.length - 1 });
    drawDot(c, p, C(0), { color: '--text', radius: 3.5, label: 'start' });
    const lim = P.limit ? P.limit(z) : null;
    if (lim) { drawRing(c, p, lim, { color: '--output', r: 9 }); drawLabel(c, p, lim, P.limitName || 'limit', { color: '--output', dx: 12, dy: 14 }); }
    if (pts.length > 1) drawLabel(c, p, pts[pts.length - 1], `S${N <= 9 ? '₀₁₂₃₄₅₆₇₈₉'[N] : ''}`, { color: '--output', dx: 8, dy: -10 });
  }, { order: 10 });
  if (P.drag) {
    plane.addPoint({ id: 'z', z, color: '--input', label: 'z', step: 0.05, name: 'the ratio z',
      onDrag: (nz) => { z = { re: nz.re, im: nz.im }; data = sums(); update(); } });
  }

  function update() {
    const S = data.pts[N];
    const term = data.terms[N - 1];
    const lines = [];
    lines.push(`step ${N}: ${fmt(term)}    length ${fmtReal(cx.abs(term), 4)}`);
    lines.push(`you stand at S = ${fmt(S)}`);
    let tone = 'ok';
    let text;
    if (P.drag) {
      const r = P.ratio(z);
      lines.push(`z = ${fmt(z)}    ratio of step lengths |z| = ${fmtReal(r)}`);
      const lim = P.limit(z);
      if (lim) { lines.push(`target ${P.limitName} = ${fmt(lim)}    distance left ${fmtReal(cx.abs(cx.sub(lim, S)), 4)}`); text = `|z| = ${fmtReal(r)} < 1: each step is shorter by that factor. The walk settles on ${P.limitName}.`; }
      else { tone = 'bad'; text = Math.abs(r - 1) < 1e-9 ? '|z| = 1: the steps keep length 1. They never shrink to 0, so the walk never settles.' : `|z| = ${fmtReal(r)} ≥ 1: the steps do not shrink to 0. The walk never settles: the series diverges.`; }
    } else if (P.stepLimit) {
      tone = 'bad';
      lines.push(`steps tend to ${P.stepLimitName}, not to 0`);
      text = `The steps tend to ${P.stepLimitName} ≠ 0. A walk whose steps do not shrink cannot settle: diverges.`;
    } else {
      const prev = data.terms[N - 2];
      const ratio = prev && cx.abs(prev) > 0 ? cx.abs(term) / cx.abs(prev) : NaN;
      if (Number.isFinite(ratio)) lines.push(`ratio |step ${N}| / |step ${N - 1}| = ${fmtReal(ratio, 4)}`);
      text = 'The ratio of consecutive steps tends to 0 < 1. The steps collapse and the walk settles: converges absolutely.';
    }
    prose(readout, lines.join('\n'));
    prose(verdict, text);
    verdict.dataset.tone = tone;
    plane.requestDraw();
  }
  update();
  return () => plane.destroy();
}

// ------------------------------------------------------------------------------------------------ integral, ML
function mountIntegral(root, P, id, reduced) {
  let n = P.mode === 'ml' ? 60 : 24;
  let u = 1;
  let which = 0;
  const isML = P.mode === 'ml';
  const formula = h('div', { class: 'walk-formula' }, texBlock(P.tex));
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), P.tAxis ? 'The interval, cut into steps Δt' : 'The path C, cut into steps Δz'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), P.tAxis ? 'The walk: add up f(t)·Δt' : 'The walk: add up f(z)·Δz'));
  const planes = h('div', { class: 'two-planes' }, leftHost, rightHost);
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const sN = slider({ id: `${id}-n`, label: 'Number of steps', min: 4, max: 200, value: n, tone: 'input', format: (v) => `n = ${v}`, onInput: (v) => { n = v; recompute(); } });
  const sU = slider({ id: `${id}-u`, label: 'Walk so far', min: 0, max: 100, value: 100, tone: 'output', format: (v) => `${v}%`, onInput: (v) => { u = v / 100; play.stop(); play.setU(u); draw(); } });
  const play = clock({ id: `${id}-play`, label: 'Walk it', seconds: 5, reduced, onTick: (v) => { u = v; sU.set(Math.round(v * 100)); draw(); } });
  const controls = h('div', { class: 'viz-controls' }, play.el);
  if (P.paths.length > 1) {
    controls.append(choice({ id: `${id}-path`, label: 'Which path', value: '0', options: P.paths.map((p, i) => ({ id: String(i), label: p.label })), onChange: (v) => { which = Number(v); recompute(); } }).el);
  }
  const budget = isML ? h('div', { class: 'walk-budget', id: `${id}-budget` }) : null;
  root.append(...[formula, planes, controls, sN.el, sU.el, verdict, budget, readout, prose(h('p', { class: 'viz-caption' }), P.note)].filter(Boolean));

  const all = () => P.paths.map((p) => riemann(P.f, p.path, p.a, p.b, n));
  let R = all();
  const exactOf = () => P.exact || integrate(P.f, P.paths[which].path, P.paths[which].a, P.paths[which].b, 4000);

  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [-2, 2], yRange: [-2, 2], grid: 'cart', maxWidth: 440, ariaLabel: 'The path in the z-plane', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-w`, xRange: [-2, 2], yRange: [-2, 2], grid: 'cart', maxWidth: 440, ariaLabel: 'The running sum', wheel: 'ctrl' });

  function fit() {
    const zs = P.paths.flatMap((p) => { const o = []; for (let k = 0; k <= 40; k++) o.push(p.path(p.a + ((p.b - p.a) * k) / 40)); return o; });
    fitPoints(left, [...zs, ...(P.bad || []), C(0)], 0.3);
    const fine = P.paths.flatMap((p) => riemann(P.f, p.path, p.a, p.b, 200).points);
    const extra = isML ? [C(P.M * P.L, 0), C(-P.M * P.L, 0), C(0, P.M * P.L), C(0, -P.M * P.L)] : [];
    fitPoints(right, [...fine, ...extra, C(0)], 0.3);
    left.setHome(); right.setHome();
  }
  fit();

  left.addLayer((c, p) => {
    P.paths.forEach((pp, i) => {
      const zs = R[i].zs;
      const on = i === which;
      for (let k = 0; k < zs.length - 1; k++) drawSegment(c, p, zs[k], zs[k + 1], { color: '--input', width: on ? 2.5 : 1.5, alpha: on ? 1 : 0.35, arrow: on && n <= 40, obstacle: false });
      notePath(p, zs);
      if (on && n <= 80) for (const q of zs) drawDot(c, p, q, { color: '--input', radius: 2, halo: false });
    });
    const zs = R[which].zs;
    const k = Math.min(n - 1, Math.floor(u * n));
    if (u < 1) { drawSegment(c, p, zs[k], zs[k + 1], { color: '--text', width: 4 }); drawLabel(c, p, zs[k + 1], P.tAxis ? 'Δt' : 'Δz', { color: '--text', dx: 8, dy: -8 }); }
    drawDot(c, p, zs[0], { color: '--input', radius: 4.5, label: 'start' });
    if (!P.paths[which].closed) drawDot(c, p, zs[zs.length - 1], { color: '--input', radius: 4.5, label: 'end' });
    for (const b of P.bad || []) { c.save(); const q = p.toPixel(b); c.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--bad'); c.lineWidth = 2.5; c.beginPath(); c.moveTo(q.x - 6, q.y - 6); c.lineTo(q.x + 6, q.y + 6); c.moveTo(q.x - 6, q.y + 6); c.lineTo(q.x + 6, q.y - 6); c.stroke(); c.restore(); }
    if (isML) { drawRing(c, p, R[which].maxAt, { color: '--polar', r: 9 }); drawLabel(c, p, R[which].maxAt, '|f| is largest here', { color: '--polar', dx: 12, dy: 22 }); }
  }, { order: 10 });

  right.addLayer((c, p) => {
    if (isML) { drawCircle(c, p, C(0), P.M * P.L, { color: '--warn', dash: [7, 5], width: 2, fill: '--warn', fillAlpha: 0.05 }); drawLabel(c, p, C(0, P.M * P.L), `radius ML = ${P.MLname}`, { color: '--warn', dx: 6, dy: 16 }); }
    P.paths.forEach((pp, i) => {
      if (i === which) return;
      c.save(); c.globalAlpha = 0.35; drawChain(c, p, R[i].points, { color: '--output', heads: false, width: 1.5 }); c.restore();
    });
    const pts = R[which].points;
    const upTo = Math.round(u * n);
    drawChain(c, p, pts.slice(0, upTo + 1), { color: '--output', heads: n <= 40 });
    drawDot(c, p, C(0), { color: '--text', radius: 3.5, label: 'start' });
    const ex = exactOf();
    drawRing(c, p, ex, { color: '--output', r: 9 });
    drawLabel(c, p, ex, P.exactName ? `exact: ${P.exactName}` : 'exact value', { color: '--output', dx: 12, dy: 16 });
    drawDot(c, p, pts[upTo], { color: '--output', radius: 5 });
  }, { order: 10 });

  function recompute() { R = all(); draw(); }
  function draw() {
    const r = R[which];
    const upTo = Math.round(u * n);
    const ex = exactOf();
    const lines = [
      `${upTo} of ${n} steps taken: running sum = ${fmt(r.points[upTo], 4)}`,
      `all ${n} steps: Riemann sum = ${fmt(r.total, 4)}`,
      `exact value${P.exactName ? ` ${P.exactName}` : ''} = ${fmt(ex, 4)}    gap ${fmtReal(cx.abs(cx.sub(ex, r.total)), 4)}`,
    ];
    if (isML) {
      const pct = Math.min(100, (100 * r.absSum) / (P.M * P.L));
      lines.push(`largest |f| on C ≈ ${fmtReal(r.maxF, 4)} (M = ${P.Mname})    length of C ≈ ${fmtReal(r.length, 4)} (L = ${P.Lname})`);
      budget.replaceChildren(
        h('span', null, `Total length of the steps, Σ|f|·|Δz| ≈ ${fmtReal(r.absSum, 3)}. Budget ML = ${P.MLname} ≈ ${fmtReal(P.M * P.L, 3)}.`),
        h('div', { class: 'walk-budget-bar', style: `--pct:${pct.toFixed(1)}%`, role: 'img', 'aria-label': `The steps use ${pct.toFixed(0)} percent of the budget ML` }, h('i')));
      prose(verdict, `|∫| = ${fmtReal(cx.abs(ex), 3)} ≤ ML = ${P.MLname}. The walk ends inside the dashed circle.`);
      verdict.dataset.tone = 'ok';
    } else if (P.paths[which].closed) {
      const home = cx.abs(ex) < 1e-9;
      prose(verdict, home ? 'The walk comes home: the loop integral is 0.' : `The walk does not come home. It ends at ${P.exactName || fmt(ex)}.`);
      verdict.dataset.tone = home ? 'ok' : 'bad';
    } else {
      prose(verdict, P.paths.length > 1 ? `Both paths end at ${P.exactName || fmt(ex)}.` : `The walk ends at ${P.exactName || fmt(ex)}. More steps bring the sum closer.`);
      verdict.dataset.tone = 'ok';
    }
    prose(readout, lines.join('\n'));
    left.requestDraw(); right.requestDraw();
  }
  draw();
  return () => { play.stop(); left.destroy(); right.destroy(); };
}
