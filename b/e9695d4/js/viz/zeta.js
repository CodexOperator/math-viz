// js/viz/zeta.js — three simple pictures for the Riemann focus, all built from the course's walk of arrows:
//   arrows    the arrows n^(−s): length n^(−σ), turn −t·ln n (place rh-arrows)
//   spiral    the walk of partial sums of Σ n^(−s): settles for σ > 1, spirals around ζ(s) for σ ≤ 1 (rh-series, rh-zeta, rh-wall)
//   critical  |ζ(σ + it)| along a vertical line, with the first zeros marked, and the curve t ↦ ζ(σ + it) (rh-zeros)
// Contract: mount(host, { ctx, place, preset }) -> unmount ; PRESETS. Owner: UI agent.
import { h, sv, texBlock, prefersReduced } from '../core/rich.js';
import { rampColor } from '../core/plane.js';
import { cx, C, fmt, fmtReal, uid, slider, clock, drawChain, drawRing, drawCross, fitPoints, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';
import { npow, zeta, ZEROS } from './zeta-lib.js';

export const PRESETS = {
  arrows: { mode: 'arrows', sigma: 0.5, t: 3, tex: String.raw`n^{-s} = n^{-\sigma}\,e^{-it\ln n},\qquad s = \sigma + it`,
    note: 'Slide σ: every arrow changes length and none turns. Slide t: every arrow turns and none changes length, and arrow n turns at speed ln n. That is e^(x+iy) = e^x·e^(iy) with x = −σ ln n and y = −t ln n.' },
  'arrows-zero': { mode: 'arrows', sigma: 0.5, t: ZEROS[0], tex: String.raw`s = \tfrac12 + 14.1347\,i:\quad 2^{-s} = 2^{-1/2}\,e^{-14.1347\,i\ln 2}`,
    note: 'The first zero of ζ. The arrow 2^(−s) has length 2^(−1/2) ≈ 0.707 and angle −14.1347·ln 2 ≈ −9.797, the same direction as 2.769.' },
  settles: { mode: 'spiral', sigma: 2, t: 3, N: 40, tex: String.raw`\zeta(s) = \sum_{n=1}^{\infty} n^{-s}\qquad (\operatorname{Re} s > 1)`,
    note: 'For σ > 1 the lengths n^(−σ) add up to a finite total, so the walk settles. Where it settles is ζ(s). Slide σ down towards 1 and watch the walk take longer and longer.' },
  'half-plane': { mode: 'spiral', sigma: 1.3, t: 6, N: 120, tex: String.raw`\Bigl|\sum n^{-s}\Bigr| \le \sum n^{-\sigma}:\quad \text{converges for } \sigma > 1`,
    note: 'Modulus first: the length of arrow n is n^(−σ), and t never enters. So the region of convergence is a half-plane σ > 1, where a power series has a disk. Cross σ = 1 with the slider.' },
  wall: { mode: 'spiral', sigma: 0.5, t: ZEROS[0], N: 200, tex: String.raw`S_N = \sum_{n \le N} n^{-s} \approx \zeta(s) + \frac{N^{1-s}}{1-s} + \frac{N^{-s}}{2}`,
    note: 'Here σ = 1/2 and t = 14.1347, the first zero. The walk never settles: it spirals outwards. The centre of the spiral is the continued ζ(s), and at a zero that centre is home, the origin. Slide t away and the centre leaves 0.' },
  spiral: { mode: 'spiral', sigma: 0.5, t: 10, N: 200, tex: String.raw`S_N = \sum_{n \le N} n^{-s} \approx \zeta(s) + \frac{N^{1-s}}{1-s} + \frac{N^{-s}}{2}`,
    note: 'Left of σ = 1 the arrows shrink too slowly. The walk spirals around a centre and never closes. A better formula names the centre: it is ζ(s), continued past the wall.' },
  critical: { mode: 'critical', sigma: 0.5, t: 14.13, tex: String.raw`|\zeta(\tfrac12 + it)|,\qquad 0 \le t \le 50`,
    note: 'On the line σ = 1/2 the graph touches 0 at t ≈ 14.13, 21.02, 25.01, … Each touch is a zero. Move σ off 1/2 and the dips lift off the axis. The Riemann Hypothesis says the dips reach 0 only on this line.' },
};

const CSS = `
.zeta-chart { display: block; width: 100%; height: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); }
.zeta-chart .axis { stroke: var(--border-strong); stroke-width: 1; }
.zeta-chart .grid { stroke: var(--border); stroke-width: 1; }
.zeta-chart .curve { fill: none; stroke: var(--output); stroke-width: 2; stroke-linejoin: round; }
.zeta-chart .zero { stroke: var(--bad); stroke-width: 2; stroke-linecap: round; }
.zeta-chart .cursor { stroke: var(--input); stroke-width: 2; }
.zeta-chart .cursor-dot { fill: var(--input); stroke: var(--surface); stroke-width: 1.5; }
.zeta-chart text { fill: var(--text-muted); font: 11px var(--font-mono); }
.zeta-chart .ttl { fill: var(--text); font: 600 12px var(--font); }
.zeta-sliders { display: grid; gap: var(--space-2); }
`;
function ensureCss() {
  if (document.head.querySelector('style[data-for="viz-zeta"]')) return;
  const st = document.createElement('style');
  st.setAttribute('data-for', 'viz-zeta');
  st.textContent = CSS;
  document.head.appendChild(st);
}
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n) => String(n).split('').map((d) => SUB[d] || d).join('');

export function mount(host, { ctx, place, preset } = {}) {
  ensureCss();
  const dflt = { 'rh-arrows': 'arrows', 'rh-series': 'half-plane', 'rh-zeta': 'settles', 'rh-wall': 'wall', 'rh-zeros': 'critical' }[place && place.id] || 'spiral';
  const key = PRESETS[preset] ? preset : dflt;
  const P = PRESETS[key];
  const id = uid('zeta');
  const root = h('div', { class: 'viz zeta', id, 'data-preset': key, 'data-mode': P.mode });
  host.append(root);
  const reduced = prefersReduced(ctx);
  const off = P.mode === 'arrows' ? mountArrows(root, P, id, reduced) : P.mode === 'critical' ? mountCritical(root, P, id, reduced) : mountSpiral(root, P, id, reduced);
  return () => { try { off(); } catch { /* gone */ } root.remove(); };
}

// ------------------------------------------------------------------------------------------------ arrows
function mountArrows(root, P, id, reduced) {
  let sigma = P.sigma;
  let t = P.t;
  const COUNT = 12;
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'Each arrow, drawn from the origin'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'The same arrows, tip to tail'));
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const sS = slider({ id: `${id}-sigma`, label: 'σ = Re s (sets the lengths)', min: 0, max: 2, step: 0.01, value: sigma, tone: 'cart', format: (v) => `σ = ${v.toFixed(2)}`, onInput: (v) => { sigma = v; update(); } });
  const sT = slider({ id: `${id}-t`, label: 't = Im s (sets the turns)', min: 0, max: 40, step: 0.01, value: t, tone: 'polar', format: (v) => `t = ${v.toFixed(2)}`, onInput: (v) => { t = v; play.stop(); update(); } });
  let t0 = t;
  const play = clock({ id: `${id}-play`, label: 'Spin t', seconds: 8, reduced, onTick: (u) => { t = Math.min(40, t0 + 9.06 * u); sT.set(t); update(); }, onDone: () => { t0 = t >= 40 ? 0 : t; play.setU(0); } });
  play.el.addEventListener('click', () => { if (!play.running) { t0 = t >= 40 ? 0 : t; play.setU(0); } }, true);
  root.append(texBlock(P.tex), h('div', { class: 'two-planes' }, leftHost, rightHost), h('div', { class: 'viz-controls' }, play.el), h('div', { class: 'zeta-sliders' }, sS.el, sT.el), verdict, readout, prose(h('p', { class: 'viz-caption' }), P.note));

  const left = mkPlane(leftHost, { id: `${id}-fan`, xRange: [-1.25, 1.25], yRange: [-1.25, 1.25], grid: 'polar', maxWidth: 440, ariaLabel: 'The arrows n to the minus s', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-walk`, xRange: [-1.5, 3.5], yRange: [-2.5, 2.5], grid: 'cart', maxWidth: 440, ariaLabel: 'The arrows added tip to tail', wheel: 'ctrl' });
  const arrows = () => { const o = []; for (let n = 1; n <= COUNT; n++) o.push(npow(n, C(sigma, t))); return o; };
  left.addLayer((c, p) => {
    drawCircle(c, p, C(0), 1, { color: '--polar', dash: [5, 5], width: 1 });
    const A = arrows();
    for (let n = COUNT; n >= 1; n--) {
      const col = rampColor('--output', (n - 1) / (COUNT - 1), 0.35);
      drawSegment(c, p, C(0), A[n - 1], { color: col, width: n <= 3 ? 2.5 : 1.8, arrow: true });
      if (n <= 4) drawLabel(c, p, A[n - 1], `${n}^(−s)`, { color: '--text', dx: 6, dy: -6 });
    }
  }, { order: 10 });
  right.addLayer((c, p) => {
    const A = arrows();
    const pts = [C(0)];
    for (const a of A) pts.push(cx.add(pts[pts.length - 1], a));
    drawChain(c, p, pts, { color: '--output', heads: true });
    drawDot(c, p, C(0), { color: '--text', radius: 3.5, label: 'start' });
    drawDot(c, p, pts[pts.length - 1], { color: '--output', radius: 5, label: `S${sub(COUNT)}` });
  }, { order: 10 });
  function update() {
    const s = C(sigma, t);
    const lines = [`s = ${fmt(s, 4)}`];
    for (const n of [2, 3, 4]) {
      const a = npow(n, s);
      lines.push(`${n}^(−s): length ${n}^(−σ) = ${fmtReal(Math.pow(n, -sigma), 4)}    angle −t·ln ${n} = ${fmtReal(-t * Math.log(n), 4)}    = ${fmt(a, 4)}`);
    }
    prose(readout, lines.join('\n'));
    prose(verdict, 'σ only stretches. t only turns. One arrow, two addresses.');
    verdict.dataset.tone = 'ok';
    left.requestDraw(); right.requestDraw();
  }
  update();
  return () => { play.stop(); left.destroy(); right.destroy(); };
}

// ------------------------------------------------------------------------------------------------ spiral
function mountSpiral(root, P, id, reduced) {
  let sigma = P.sigma;
  let t = P.t;
  let N = P.N;
  const MAXN = 400;
  const planeHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'The walk of partial sums'));
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const sN = slider({ id: `${id}-n`, label: 'Steps taken', min: 1, max: MAXN, value: N, tone: 'output', format: (v) => `N = ${v}`, onInput: (v) => { N = v; play.stop(); update(false); } });
  const sS = slider({ id: `${id}-sigma`, label: 'σ = Re s', min: 0.1, max: 2.5, step: 0.01, value: sigma, tone: 'cart', format: (v) => `σ = ${v.toFixed(2)}`, onInput: (v) => { sigma = v; recompute(); } });
  const sT = slider({ id: `${id}-t`, label: 't = Im s', min: 0, max: 50, step: 0.001, value: t, tone: 'polar', format: (v) => `t = ${v.toFixed(3)}`, onInput: (v) => { t = v; recompute(); } });
  const play = clock({ id: `${id}-play`, label: 'Walk it', seconds: 6, reduced, onTick: (u) => { N = Math.max(1, Math.round(1 + (MAXN - 1) * u * u)); sN.set(N); update(false); } });
  const zeroBtns = h('div', { class: 'chips', role: 'group', 'aria-label': 'Jump to a zero' }, h('span', { class: 'kicker' }, 'Jump to a zero:'));
  ZEROS.slice(0, 4).forEach((z, i) => {
    const b = h('button', { type: 'button', class: 'chip', id: `${id}-zero-${i + 1}` }, `t = ${z.toFixed(4)}`);
    b.addEventListener('click', () => { sigma = 0.5; t = z; sS.set(sigma); sT.set(t); recompute(); });
    zeroBtns.append(b);
  });
  const side = h('div', { class: 'viz-side' }, h('div', { class: 'viz-controls' }, play.el), h('div', { class: 'zeta-sliders' }, sN.el, sS.el, sT.el), zeroBtns, verdict, readout, prose(h('p', { class: 'viz-caption' }), P.note));
  root.append(texBlock(P.tex), h('div', { class: 'viz-split' }, planeHost, side));

  const plane = mkPlane(planeHost, { id: `${id}-plane`, xRange: [-3, 3], yRange: [-3, 3], grid: 'cart', maxWidth: 560, ariaLabel: 'The walk of partial sums of zeta', wheel: 'ctrl' });
  let pts = [];
  let centre = C(0);
  function recompute() {
    play.stop();
    const s = C(sigma, t);
    pts = [C(0)];
    for (let n = 1; n <= MAXN; n++) pts.push(cx.add(pts[n - 1], npow(n, s)));
    centre = Math.abs(sigma - 1) < 1e-9 && Math.abs(t) < 1e-9 ? null : zeta(s);
    const show = pts.filter((q) => cx.abs(q) < 60);
    fitPoints(plane, [...show, C(0), ...(centre && cx.abs(centre) < 60 ? [centre] : [])], 0.18);
    update(true);
  }
  plane.addLayer((c, p) => {
    const upTo = pts.slice(0, N + 1);
    drawChain(c, p, upTo, { color: '--output', heads: N <= 30, width: N > 150 ? 1.4 : 2 });
    drawDot(c, p, C(0), { color: '--text', radius: 3.5, label: 'start (home)' });
    if (centre) {
      if (sigma <= 1) drawCross(c, p, centre, { color: '--output', size: 5, width: 2 });
      drawRing(c, p, centre, { color: '--output', r: 10 });
      drawLabel(c, p, centre, sigma > 1 ? 'ζ(s): where it settles' : 'ζ(s): the centre', { color: '--output', dx: 14, dy: 18 });
    }
    drawDot(c, p, upTo[upTo.length - 1], { color: '--output', radius: 5, label: `S${sub(N)}` });
  }, { order: 10 });
  function update() {
    const s = C(sigma, t);
    const S = pts[N];
    const lines = [`s = ${fmt(s, 4)}    arrow ${N}: length ${N}^(−σ) = ${fmtReal(Math.pow(N, -sigma), 4)}`, `S_${N} = ${fmt(S, 4)}`];
    if (centre) {
      const gap = cx.abs(cx.sub(S, centre));
      // At a rounded height the value is small, not exactly zero: say so (critic r2-rh, P2-10).
      lines.push(cx.abs(centre) < 5e-4 ? 'ζ(s) ≈ 0    |ζ(s)| < 0.0005 (t is rounded, so not exactly 0)' : `ζ(s) = ${fmt(centre, 4)}    |ζ(s)| = ${fmtReal(cx.abs(centre), 4)}`);
      lines.push(`distance from S_${N} to ζ(s) = ${fmtReal(gap, 4)}` + (sigma <= 1 ? `    spiral radius N^(1−σ)/|1 − s| = ${fmtReal(Math.pow(N, 1 - sigma) / Math.hypot(1 - sigma, t), 4)}` : ''));
    }
    prose(readout, lines.join('\n'));
    const atZero = centre && cx.abs(centre) < 2e-3 && sigma < 1;
    if (sigma > 1) { prose(verdict, `σ = ${sigma.toFixed(2)} > 1: the lengths n^(−σ) have a finite total. The walk settles on ζ(s).`); verdict.dataset.tone = 'ok'; }
    else if (atZero) { prose(verdict, 'A zero of ζ: the walk still never settles, but the centre of its spiral is home (0).'); verdict.dataset.tone = 'bad'; }
    else { prose(verdict, `σ = ${sigma.toFixed(2)} ≤ 1: the walk never settles. It spirals around a centre, and the centre is the continued ζ(s).`); verdict.dataset.tone = 'warn'; }
    plane.requestDraw();
  }
  recompute();
  return () => { play.stop(); plane.destroy(); };
}

// ------------------------------------------------------------------------------------------------ critical line
function mountCritical(root, P, id) {
  let sigma = P.sigma;
  let t = P.t;
  const TMAX = 50;
  const STEPS = 1000;
  // Sized to the host once, so the labels stay readable on a phone (the SVG still scales if the window changes).
  const W = Math.max(320, Math.min(900, Math.round(root.clientWidth || 720)));
  const H = W < 500 ? 210 : 250, L = 30, R = 10, TOP = 22, BOT = 30;
  const YMAX = 4;
  const chart = sv('svg', { class: 'zeta-chart', id: `${id}-chart`, viewBox: `0 0 ${W} ${H}`, role: 'img' });
  const planeHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'The value of zeta, as a point, while t climbs'));
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const sT = slider({ id: `${id}-t`, label: 't = Im s (height on the line)', min: 0, max: TMAX, step: 0.01, value: t, tone: 'input', format: (v) => `t = ${v.toFixed(2)}`, onInput: (v) => { t = v; update(); } });
  const sS = slider({ id: `${id}-sigma`, label: 'σ = Re s (which vertical line)', min: 0.2, max: 1.5, step: 0.01, value: sigma, tone: 'cart', format: (v) => `σ = ${v.toFixed(2)}`, onInput: (v) => { sigma = v; sample(); update(); } });
  const zeroBtns = h('div', { class: 'chips', role: 'group', 'aria-label': 'Jump to a zero' }, h('span', { class: 'kicker' }, 'Zeros:'));
  ZEROS.slice(0, 6).forEach((z, i) => {
    const b = h('button', { type: 'button', class: 'chip', id: `${id}-zero-${i + 1}` }, z.toFixed(2));
    b.addEventListener('click', () => { sigma = 0.5; sS.set(0.5); t = z; sT.set(z); sample(); update(); });
    zeroBtns.append(b);
  });
  const side = h('div', { class: 'viz-side' }, h('div', { class: 'zeta-sliders' }, sT.el, sS.el), zeroBtns, verdict, readout, prose(h('p', { class: 'viz-caption' }), P.note));
  root.append(texBlock(P.tex), chart, h('div', { class: 'viz-split' }, planeHost, side));

  const X = (tt) => L + ((W - L - R) * tt) / TMAX;
  const Y = (v) => H - BOT - ((H - TOP - BOT) * Math.min(v, YMAX)) / YMAX;
  let vals = [];
  const curve = sv('path', { class: 'curve' });
  const cursor = sv('line', { class: 'cursor', y1: TOP, y2: H - BOT });
  const dot = sv('circle', { class: 'cursor-dot', r: 5 });
  const title = sv('text', { class: 'ttl', x: L, y: 14 });
  const zerosG = sv('g');
  (function frame() {
    for (let v = 0; v <= YMAX; v++) { chart.append(sv('line', { class: v === 0 ? 'axis' : 'grid', x1: L, x2: W - R, y1: Y(v), y2: Y(v) })); chart.append(sv('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end' }, String(v))); }
    for (let tt = 0; tt <= TMAX; tt += 10) chart.append(sv('text', { x: X(tt), y: H - 10, 'text-anchor': tt === TMAX ? 'end' : tt === 0 ? 'start' : 'middle' }, W < 500 && tt % 20 ? '' : `t = ${tt}`));
    chart.append(zerosG, curve, cursor, dot, title);
  })();
  function sample() {
    vals = [];
    for (let k = 0; k <= STEPS; k++) vals.push(zeta(C(sigma, (TMAX * k) / STEPS)));
    let d = '';
    vals.forEach((v, k) => { d += `${k ? 'L' : 'M'}${X((TMAX * k) / STEPS).toFixed(1)} ${Y(cx.abs(v)).toFixed(1)}`; });
    curve.setAttribute('d', d);
    zerosG.replaceChildren();
    for (const z of ZEROS) {
      const x = X(z);
      const on = Math.abs(sigma - 0.5) < 0.005;
      zerosG.append(sv('path', { class: 'zero', d: `M${x - 4} ${Y(0) - 4}L${x + 4} ${Y(0) + 4}M${x - 4} ${Y(0) + 4}L${x + 4} ${Y(0) - 4}`, opacity: on ? 1 : 0.3 }));
    }
    title.textContent = `|ζ(${sigma.toFixed(2)} + it)|${Math.abs(sigma - 0.5) < 0.005 ? '   × marks a zero' : '   (× marks where the zeros were on σ = 1/2)'}`;
    chart.setAttribute('aria-label', `Graph of the modulus of zeta on the line Re s = ${sigma.toFixed(2)}, for t from 0 to 50`);
    const pts = vals.filter((v) => cx.abs(v) < 8);
    fitPoints(plane, [...pts, C(0)], 0.12);
  }
  const plane = mkPlane(planeHost, { id: `${id}-plane`, xRange: [-2, 4], yRange: [-3, 3], grid: 'cart', maxWidth: 440, ariaLabel: 'The value of zeta as a point', wheel: 'ctrl' });
  plane.addLayer((c, p) => {
    const upTo = Math.round((t / TMAX) * STEPS);
    for (let k = 0; k < upTo; k++) {
      drawSegment(c, p, vals[k], vals[k + 1], { color: rampColor('--output', k / STEPS, 0.35), width: 1.6 });
    }
    drawCross(c, p, C(0), { color: '--bad', size: 5, width: 2, label: '0' });
    if (vals[upTo]) drawDot(c, p, zeta(C(sigma, t)), { color: '--input', radius: 5, label: 'ζ(s)' });
  }, { order: 10 });
  // drag on the chart to scrub t
  const scrub = (e) => {
    const r = chart.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    t = Math.max(0, Math.min(TMAX, ((x - L) / (W - L - R)) * TMAX));
    sT.set(t);
    update();
  };
  let down = false;
  const onDown = (e) => { down = true; try { chart.setPointerCapture(e.pointerId); } catch { /* fine */ } scrub(e); };
  const onMove = (e) => { if (down) scrub(e); };
  const onUp = () => { down = false; };
  chart.addEventListener('pointerdown', onDown);
  chart.addEventListener('pointermove', onMove);
  chart.addEventListener('pointerup', onUp);
  chart.addEventListener('pointercancel', onUp);
  chart.style.touchAction = 'pan-y';
  chart.style.cursor = 'ew-resize';

  function update() {
    const z = zeta(C(sigma, t));
    const m = cx.abs(z);
    cursor.setAttribute('x1', X(t)); cursor.setAttribute('x2', X(t));
    dot.setAttribute('cx', X(t)); dot.setAttribute('cy', Y(m));
    const near = ZEROS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
    prose(readout, [`s = ${fmt(C(sigma, t), 4)}`, m < 5e-4 ? 'ζ(s) ≈ 0    |ζ(s)| < 0.0005 (t is rounded, so not exactly 0)' : `ζ(s) = ${fmt(z, 4)}    |ζ(s)| = ${fmtReal(m, 4)}`, `nearest zero on σ = 1/2: t = ${near.toFixed(6)}`].join('\n'));
    if (Math.abs(sigma - 0.5) < 0.005 && m < 0.02) { prose(verdict, `t ≈ ${near.toFixed(4)}: the curve passes through 0. This is a zero on the critical line.`); verdict.dataset.tone = 'bad'; }
    else if (Math.abs(sigma - 0.5) < 0.005) { prose(verdict, 'On the line σ = 1/2. Slide t to a × and the point lands on 0.'); verdict.dataset.tone = 'ok'; }
    else { prose(verdict, `Off the line (σ = ${sigma.toFixed(2)}): the dips do not reach 0 in this range. RH says they never do.`); verdict.dataset.tone = 'warn'; }
    plane.requestDraw();
  }
  sample();
  update();
  return () => { plane.destroy(); };
}
