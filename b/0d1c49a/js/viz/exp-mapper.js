// js/viz/exp-mapper.js — e^z: Cartesian in, polar out (ARCHITECTURE 7.4).
// Left: the z-plane with the period strip. Right: the w-plane. The vertical line through z goes to a circle of radius
// e^x; the horizontal line goes to a ray at angle y. The ghosts z ± 2πi land on the same w.
import { h, texBlock, prefersReduced } from '../core/rich.js';
import { drawRay, drawPolygonFill, cssColor } from '../core/plane.js';
import { cx, C, TAU, fmt, fmtReal, fmtPi, uid, clock, drawRing, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';

const LN2 = Math.log(2);
export const PRESETS = {
  strip: {
    z: C(0.5, 1), tex: String.raw`e^{x+iy} = e^x\,e^{iy}:\qquad |w| = e^x,\quad \arg w = y`,
    note: 'Drag z. Moving it sideways (x) only changes the stretch |w| = e^x. Moving it up (y) only turns w. The faint copies z ± 2πi sit one full turn away and land on the same w, so the shaded strip −π < y ≤ π already covers the whole w-plane (except 0).',
  },
  'rev-map-1': {
    z: C(LN2 / 2, Math.PI / 4), rect: { x0: 0, x1: LN2, y0: 0, y1: Math.PI / 2 }, zView: [-1.2, 1.8, -1, 2.4], wView: [-0.8, 2.6, -0.8, 2.6],
    tex: String.raw`\{0 \le x \le \ln 2,\ 0 \le y \le \tfrac{\pi}{2}\}\ \longmapsto\ \{1 \le |w| \le 2,\ 0 \le \operatorname{Arg} w \le \tfrac{\pi}{2}\}`,
    note: 'Each edge keeps its colour. The vertical edges x = 0 and x = ln 2 become the arcs |w| = 1 and |w| = 2. The horizontal edges y = 0 and y = π/2 become the rays along the positive real and imaginary axes. The rectangle becomes a quarter annulus.',
  },
  'hw-5-1-5b': {
    z: C(0.4, -0.6), target: C(2, 2), solve: true, zView: [-3, 4, -8.5, 8.5], wView: [-4, 4, -4, 4],
    tex: String.raw`e^z = 2 + 2i = 2\sqrt2\,e^{i\pi/4}\ \Longrightarrow\ z = \tfrac32\ln 2 + i\left(\tfrac{\pi}{4} + 2k\pi\right)`,
    note: 'Drag z until w lands on 2 + 2i. Match modulus: e^x = 2√2, so x = (3/2) ln 2. Match angle: y = π/4 + 2kπ. The solutions (the rings) are a whole column of points, one in every period strip, all landing on 2 + 2i.',
  },
};
const EDGE = ['--cart', '--polar', '--input', '--output'];
// Is the plane point z on the canvas (pad px inside its edge)? A word whose point is off the canvas would be pulled back
// to the edge, where it names nothing and can end up under the zoom buttons.
function onCanvas(p, z, pad = 4) {
  const q = p.toPixel(z), { w, h } = p.getSize();
  return Number.isFinite(q.x) && Number.isFinite(q.y) && q.x >= pad && q.x <= w - pad && q.y >= pad && q.y <= h - pad;
}

export function mount(host, { ctx, preset } = {}) {
  const key = PRESETS[preset] ? preset : 'strip';
  const P = PRESETS[key];
  const id = uid('expmap');
  let z = { ...P.z };
  const SOL = P.solve ? C(Math.log(cx.abs(P.target)), cx.Arg(P.target)) : null;
  const root = h('div', { class: 'viz exp-mapper', id, 'data-preset': key });
  host.append(root);
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'z-plane: read the Cartesian address (x, y)'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'w-plane: w = e^z, written in polar (r, θ)'));
  const table = h('div', { class: 'table-scroll' });
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const reduced = prefersReduced(ctx);
  const startY = { v: 0 };
  const sweep = clock({ id: `${id}-sweep`, label: 'Slide y up one full period', seconds: 5, reduced,
    onTick: (u) => { z = C(z.re, startY.v + TAU * u); hz.set(z); update(); } });
  sweep.el.addEventListener('click', () => { if (!sweep.running) startY.v = z.im; }, true);
  root.append(...[texBlock(P.tex), h('div', { class: 'two-planes' }, leftHost, rightHost), verdict, P.solve ? null : h('div', { class: 'viz-controls' }, sweep.el), table, readout, prose(h('p', { class: 'viz-caption' }), P.note)].filter(Boolean));

  const zv = P.zView || [-3.2, 3.2, -8, 8];
  const wv = P.wView || [-4.5, 4.5, -4.5, 4.5];
  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [zv[0], zv[1]], yRange: [zv[2], zv[3]], grid: 'cart', maxWidth: 440, aspect: 1, ariaLabel: 'z-plane', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-w`, xRange: [wv[0], wv[1]], yRange: [wv[2], wv[3]], grid: 'polar', maxWidth: 440, ariaLabel: 'w-plane', wheel: 'ctrl' });

  left.addLayer((c, p) => {
    // the period strip
    drawPolygonFill(c, p, [C(-50, -Math.PI), C(50, -Math.PI), C(50, Math.PI), C(-50, Math.PI)], { color: '--cart', alpha: 0.07 });
    drawSegment(c, p, C(-50, Math.PI), C(50, Math.PI), { color: '--seam', width: 1.2 });
    drawSegment(c, p, C(-50, -Math.PI), C(50, -Math.PI), { color: '--seam', width: 1.2, dash: [5, 4] });
    const edgeX = p.getView().center.re - p.getView().unitsAcross * 0.45;
    if (onCanvas(p, C(edgeX, Math.PI))) drawLabel(c, p, C(edgeX, Math.PI), 'y = π', { color: '--seam', dx: 4, dy: -5 });
    if (onCanvas(p, C(edgeX, -Math.PI))) drawLabel(c, p, C(edgeX, -Math.PI), 'y = −π', { color: '--seam', dx: 4, dy: 14 });
    if (P.rect) {
      const r = P.rect;
      const pts = [C(r.x0, r.y0), C(r.x1, r.y0), C(r.x1, r.y1), C(r.x0, r.y1)];
      drawPolygonFill(c, p, pts, { color: '--input', alpha: 0.12 });
      // left, right, bottom, top
      drawSegment(c, p, pts[0], pts[3], { color: EDGE[0], width: 3.5 });
      drawSegment(c, p, pts[1], pts[2], { color: EDGE[1], width: 3.5 });
      drawSegment(c, p, pts[0], pts[1], { color: EDGE[2], width: 3.5 });
      drawSegment(c, p, pts[3], pts[2], { color: EDGE[3], width: 3.5 });
      drawLabel(c, p, C(r.x0, (r.y0 + r.y1) / 2), 'x = 0', { color: EDGE[0], dx: -42, dy: 4 });
      drawLabel(c, p, C(r.x1, (r.y0 + r.y1) / 2), 'x = ln 2', { color: EDGE[1], dx: 8, dy: 4 });
      drawLabel(c, p, C((r.x0 + r.x1) / 2, r.y0), 'y = 0', { color: EDGE[2], dx: -14, dy: 16 });
      drawLabel(c, p, C((r.x0 + r.x1) / 2, r.y1), 'y = π/2', { color: EDGE[3], dx: -18, dy: -8 });
    }
    drawSegment(c, p, C(z.re, -60), C(z.re, 60), { color: '--cart', width: 2 });
    drawSegment(c, p, C(-60, z.im), C(60, z.im), { color: '--cart', width: 2, dash: [6, 4] });
    for (const k of [-2, -1, 1, 2]) {
      const g = C(z.re, z.im + TAU * k);
      if (!onCanvas(p, g)) continue;        // a copy outside the view gets no dot and no name
      c.save(); c.globalAlpha = 0.4;
      drawDot(c, p, g, { color: '--input', radius: 5, label: `z ${k > 0 ? '+' : '−'} ${2 * Math.abs(k)}πi` });
      c.restore();
    }
    if (P.solve) for (const k of [-1, 0, 1]) { const q = C(SOL.re, SOL.im + TAU * k); drawRing(c, p, q, { color: '--output', r: 9, width: 2.5 }); if (k === 0) drawLabel(c, p, q, 'k = 0', { color: '--output', dx: 14, dy: 4 }); }
  }, { order: 5 });
  const hz = left.addPoint({ id: 'z', z, color: '--input', label: 'z', step: 0.05, onDrag: (nz) => {
    sweep.stop();
    z = { re: nz.re, im: nz.im };
    if (SOL) {                              // within reach of a solution: land on it exactly
      const k = Math.round((z.im - SOL.im) / TAU);
      const q = C(SOL.re, SOL.im + TAU * k);
      if (Math.hypot(z.re - q.re, z.im - q.im) < 0.09) { z = q; hz.set(z); }
    }
    update();
  } });

  right.addLayer((c, p) => {
    const w = cx.exp(z);
    if (P.rect) {
      const r = P.rect;
      const poly = [];
      for (let k = 0; k <= 24; k++) poly.push(cx.exp(C(r.x1, r.y0 + ((r.y1 - r.y0) * k) / 24)));
      for (let k = 24; k >= 0; k--) poly.push(cx.exp(C(r.x0, r.y0 + ((r.y1 - r.y0) * k) / 24)));
      drawPolygonFill(c, p, poly, { color: '--input', alpha: 0.12 });
      const arc = (x, col) => { for (let k = 0; k < 24; k++) drawSegment(c, p, cx.exp(C(x, r.y0 + ((r.y1 - r.y0) * k) / 24)), cx.exp(C(x, r.y0 + ((r.y1 - r.y0) * (k + 1)) / 24)), { color: col, width: 3.5, obstacle: false }); };
      arc(r.x0, EDGE[0]); arc(r.x1, EDGE[1]);
      drawSegment(c, p, cx.exp(C(r.x0, r.y0)), cx.exp(C(r.x1, r.y0)), { color: EDGE[2], width: 3.5 });
      drawSegment(c, p, cx.exp(C(r.x0, r.y1)), cx.exp(C(r.x1, r.y1)), { color: EDGE[3], width: 3.5 });
      drawLabel(c, p, cx.exp(C(r.x0, (r.y0 + r.y1) / 2)), '|w| = 1', { color: EDGE[0], dx: -52, dy: 14 });
      drawLabel(c, p, cx.exp(C(r.x1, (r.y0 + r.y1) / 2)), '|w| = 2', { color: EDGE[1], dx: 8, dy: -6 });
    }
    drawCircle(c, p, C(0), cx.abs(w), { color: '--polar', width: 2 });
    drawRay(c, p, z.im, { color: '--polar', width: 2, dash: [6, 4] });
    c.save(); c.strokeStyle = cssColor('--bad'); c.lineWidth = 2; const o = p.toPixel(C(0)); c.beginPath(); c.arc(o.x, o.y, 4, 0, TAU); c.stroke(); c.restore();
    drawLabel(c, p, C(0), 'never 0', { color: '--bad', dx: 8, dy: 16 });
    if (P.target) drawDot(c, p, P.target, { color: '--text', radius: 4, label: '2 + 2i' });
    drawDot(c, p, w, { color: '--output', radius: 6.5, label: 'w = e^z' });
  }, { order: 5 });

  function row(a, b, c2, d) { return h('tr', null, h('th', { scope: 'row' }, a), prose(h('td', { class: 'tone-cart' }), b), h('td', null, c2), prose(h('td', { class: 'tone-polar' }), d)); }
  function update() {
    const w = cx.exp(z);
    const t = h('table', { class: 'data-table' },
      h('thead', null, h('tr', null, h('td', null, ''), h('th', { scope: 'col' }, 'input (Cartesian)'), h('td', null, ''), h('th', { scope: 'col' }, 'output (polar)'))),
      h('tbody', null,
        row('stretch', `x = ${fmtReal(z.re)}`, '→', `|w| = e^x = ${fmtReal(cx.abs(w))}`),
        row('turn', `y = ${fmtReal(z.im)} (${fmtPi(z.im)})`, '→', `arg w = y + 2kπ;  Arg w = ${fmtPi(cx.Arg(w))}`)));
    table.replaceChildren(t);
    prose(readout, `z = ${fmt(z)}    w = e^z = ${fmt(w)}\nz + 2πi = ${fmt(C(z.re, z.im + TAU))} gives the same w`);
    if (SOL) {
      const gap = cx.abs(cx.sub(w, P.target));
      const k = Math.round((z.im - SOL.im) / TAU);
      const hit = gap < 1e-6;
      verdict.dataset.tone = hit ? 'ok' : 'warn';
      prose(verdict, hit ? `Solved: z = (3/2) ln 2 + i(π/4${k ? ` ${k > 0 ? '+' : '−'} ${2 * Math.abs(k)}π` : ''}), the solution with k = ${String(k).replace('-', '−')}. Every ring works.`
        : `e^z = ${fmt(w, 2)} is ${fmtReal(gap, 2)} away from 2 + 2i. ${Math.abs(cx.abs(w) - cx.abs(P.target)) > 0.15 ? `Slide x to fix the modulus: you need e^x = 2√2 ≈ 2.828, you have ${fmtReal(cx.abs(w), 2)}.` : 'The modulus is right. Slide y to turn w onto the ray at π/4.'}`);
    } else {
      verdict.dataset.tone = 'ok';
      prose(verdict, `x = ${fmtReal(z.re, 2)} sets the modulus: |w| = ${fmtReal(cx.abs(w), 2)}. y = ${fmtReal(z.im, 2)} sets the angle: Arg w = ${fmtPi(cx.Arg(w), 2)}.`);
    }
    left.requestDraw(); right.requestDraw();
  }
  update();
  return () => { sweep.stop(); left.destroy(); right.destroy(); root.remove(); };
}
