// js/viz/log-mapper.js — Log: polar in, Cartesian out (ARCHITECTURE 7.5).
// Left: the z-plane with the branch cut. Right: the w-plane, where log z is a whole column of values and Log z is the
// one inside the shaded strip. Drag z around 0: the column slides smoothly, and Log jumps when z crosses the cut.
import { h, texBlock } from '../core/rich.js';
import { drawRay, drawSeam, drawPolygonFill } from '../core/plane.js';
import { cx, C, TAU, fmt, fmtReal, fmtPi, uid, slider, drawRing, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';

export const PRESETS = {
  staircase: {
    z: C(1.2, 1.2), tex: String.raw`\log z = \ln|z| + i\arg z,\qquad \operatorname{Log} z = \ln|z| + i\operatorname{Arg} z`,
    note: 'Drag z once around 0. Its column of log values slides up by exactly 2πi: every value moves to the next one. Log z is the value in the shaded strip, so it has to jump back down when z crosses the cut.',
  },
  'rev-el-2': {
    z: C(-Math.sqrt(3), 1), tex: String.raw`\operatorname{Log}(-\sqrt3 + i) = \ln 2 + i\,\tfrac{5\pi}{6}`,
    note: 'Modulus: |z| = √(3 + 1) = 2. Quadrant II, reference angle π/6, so Arg z = π − π/6 = 5π/6. A calculator arctan(1/(−√3)) gives −π/6, which is the wrong quadrant.',
  },
  'rev-map-2': {
    z: C(1.5, 0.8), region: 'right', tex: String.raw`\{\operatorname{Re} z > 0\}\ \longmapsto\ \{-\tfrac{\pi}{2} < \operatorname{Im} w < \tfrac{\pi}{2}\}`,
    note: 'In the right half-plane the modulus can be anything positive, so ln|z| is any real number. The angle stays between −π/2 and π/2. The image is the horizontal strip |Im w| < π/2.',
  },
  'hw-5-2-12a': {
    z: C(1, Math.sqrt(3)), ray: Math.PI / 3, tex: String.raw`\{r e^{i\pi/3}: r > 0\}\ \longmapsto\ \{u + i\tfrac{\pi}{3}: u \in \mathbb{R}\}`,
    note: 'z is held on the ray at angle π/3. Into: every point has Log z = ln r + iπ/3, on the line v = π/3. One-to-one: different r give different ln r. Onto: any u is ln r for r = e^u.',
  },
  'ex-log-product': {
    mode: 'product', z: C(-Math.sqrt(3), 1), z2: C(-1, Math.sqrt(3)), tex: String.raw`\operatorname{Log}(z_1z_2) \ne \operatorname{Log} z_1 + \operatorname{Log} z_2 \ \text{ when } \operatorname{Arg} z_1 + \operatorname{Arg} z_2 \notin (-\pi, \pi]`,
    note: 'Howell Example 5.5. The angles 5π/6 and 2π/3 add to 3π/2, which is outside (−π, π]. Log of the product uses −π/2 instead, so the two sides differ by 2πi. Drag z₁ and z₂ until the angles add to something inside the window: then they agree.',
  },
};

export function mount(host, { preset } = {}) {
  const key = PRESETS[preset] ? preset : 'staircase';
  const P = PRESETS[key];
  const id = uid('logmap');
  let z = { ...P.z };
  let z2 = P.z2 ? { ...P.z2 } : null;
  let cut = -Math.PI;            // arg lives in (cut, cut + 2π]; the cut ray points at angle cut (≡ cut + 2π)
  let cont = cx.Arg(z);          // the angle followed continuously
  const product = P.mode === 'product';
  const root = h('div', { class: 'viz log-mapper', id, 'data-preset': key });
  host.append(root);
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'z-plane: read the polar address (r, θ)'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'w-plane: w = log z, a Cartesian address'));
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const sCut = slider({ id: `${id}-cut`, label: 'Turn the branch cut', min: -180, max: 180, step: 5, value: -180, tone: 'polar',
    format: (v) => `cut at ${v}°`, onInput: (v) => { cut = (v * Math.PI) / 180; if (cut >= Math.PI) cut = -Math.PI; update(); } });
  root.append(...[texBlock(P.tex), h('div', { class: 'two-planes' }, leftHost, rightHost), product || P.region || P.ray ? null : sCut.el, verdict, readout, prose(h('p', { class: 'viz-caption' }), P.note)].filter(Boolean));

  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [-3.5, 3.5], yRange: [-3.5, 3.5], grid: 'polar', maxWidth: 440, ariaLabel: 'z-plane', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-w`, xRange: [-3, 3], yRange: [-8.5, 8.5], grid: 'cart', maxWidth: 440, aspect: 1, ariaLabel: 'w-plane', wheel: 'ctrl' });

  const branchArg = (w) => { let t = cx.Arg(w); while (t <= cut) t += TAU; while (t > cut + TAU) t -= TAU; return t; };
  const LogB = (w) => C(Math.log(cx.abs(w)), branchArg(w));

  left.addLayer((c, p) => {
    if (P.region === 'right') drawPolygonFill(c, p, [C(0, -50), C(50, -50), C(50, 50), C(0, 50)], { color: '--input', alpha: 0.12 });
    drawSeam(c, p, cut, { label: cut === -Math.PI ? 'cut' : 'cut' });
    if (!product) { drawCircle(c, p, C(0), cx.abs(z), { color: '--polar', width: 2 }); drawRay(c, p, cx.Arg(z), { color: '--polar', width: 2, dash: [6, 4] }); }
    if (P.ray != null) drawRay(c, p, P.ray, { color: '--input', width: 3.5 });
    if (product) {
      const pr = cx.mul(z, z2);
      drawSegment(c, p, C(0), z, { color: '--cart', width: 2 }); drawSegment(c, p, C(0), z2, { color: '--polar', width: 2 });
      drawSegment(c, p, C(0), pr, { color: '--output', width: 2 }); drawDot(c, p, pr, { color: '--output', radius: 5.5, label: 'z₁z₂' });
    }
  }, { order: 5 });
  const snap = P.ray != null ? (q) => { const r = Math.max(0.15, q.re * Math.cos(P.ray) + q.im * Math.sin(P.ray)); return cx.fromPolar(r, P.ray); } : (q) => (cx.abs(q) < 0.12 ? cx.fromPolar(0.12, cx.Arg(q)) : q);
  left.addPoint({ id: 'z', z, color: product ? '--cart' : '--input', label: product ? 'z₁' : 'z', step: 0.05, snap,
    onDrag: (nz) => { const a = cx.Arg(nz); let d = a - cx.Arg(z); if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; cont += d; z = { re: nz.re, im: nz.im }; update(); } });
  if (product) left.addPoint({ id: 'z2', z: z2, color: '--polar', label: 'z₂', step: 0.05, snap, onDrag: (nz) => { z2 = { re: nz.re, im: nz.im }; update(); } });

  right.addLayer((c, p) => {
    // the home strip of this branch
    drawPolygonFill(c, p, [C(-50, cut), C(50, cut), C(50, cut + TAU), C(-50, cut + TAU)], { color: '--cart', alpha: 0.07 });
    drawSegment(c, p, C(-50, cut + TAU), C(50, cut + TAU), { color: '--seam', width: 1.2 });
    drawSegment(c, p, C(-50, cut), C(50, cut), { color: '--seam', width: 1.2, dash: [5, 4] });
    if (P.region === 'right') drawPolygonFill(c, p, [C(-50, -Math.PI / 2), C(50, -Math.PI / 2), C(50, Math.PI / 2), C(-50, Math.PI / 2)], { color: '--input', alpha: 0.16 });
    if (P.ray != null) drawSegment(c, p, C(-50, P.ray), C(50, P.ray), { color: '--input', width: 3.5 });
    if (product) {
      const a = LogB(z), b = LogB(z2), sum = cx.add(a, b), lp = LogB(cx.mul(z, z2));
      drawSegment(c, p, C(0), a, { color: '--cart', width: 2.5, arrow: true });
      drawSegment(c, p, a, sum, { color: '--polar', width: 2.5, arrow: true });
      drawRing(c, p, sum, { color: '--text', r: 8 }); drawLabel(c, p, sum, 'Log z₁ + Log z₂', { color: '--text', dx: 12, dy: 4 });
      drawDot(c, p, lp, { color: '--output', radius: 6, label: 'Log(z₁z₂)' });
      return;
    }
    const w = LogB(z);
    drawSegment(c, p, C(w.re, -60), C(w.re, 60), { color: '--cart', width: 2 });
    drawSegment(c, p, C(-60, w.im), C(60, w.im), { color: '--cart', width: 2, dash: [6, 4] });
    for (let k = -3; k <= 3; k++) {
      if (k === 0) continue;
      c.save(); c.globalAlpha = 0.4; drawDot(c, p, C(w.re, w.im + TAU * k), { color: '--output', radius: 5 }); c.restore();
    }
    drawRing(c, p, C(w.re, cont), { color: '--polar', r: 10 });
    if (Math.abs(cont - w.im) > 1e-6) drawLabel(c, p, C(w.re, cont), 'the value you followed', { color: '--polar', dx: 14, dy: 20 });
    drawDot(c, p, w, { color: '--output', radius: 6.5, label: cut === -Math.PI ? 'Log z' : 'this branch' });
  }, { order: 5 });

  function update() {
    if (product) {
      const a = LogB(z), b = LogB(z2), sum = cx.add(a, b), lp = LogB(cx.mul(z, z2));
      const same = cx.abs(cx.sub(sum, lp)) < 1e-6;
      prose(readout, `Arg z₁ = ${fmtPi(a.im)}    Arg z₂ = ${fmtPi(b.im)}    sum of angles = ${fmtPi(a.im + b.im)}\nLog z₁ + Log z₂ = ${fmt(sum)}\nLog(z₁z₂)       = ${fmt(lp)}`);
      prose(verdict, same ? 'The angles add to something in (−π, π]: the two sides agree.' : `The angles add to ${fmtPi(a.im + b.im)}, outside (−π, π]. The two sides differ by 2πi.`);
      verdict.dataset.tone = same ? 'ok' : 'bad';
    } else {
      const w = LogB(z);
      const k = Math.round((cont - w.im) / TAU);
      prose(readout, `z = ${fmt(z)}    |z| = ${fmtReal(cx.abs(z))}    Arg z = ${fmtPi(cx.Arg(z))}\n${cut === -Math.PI ? 'Log z' : 'branch value'} = ln|z| + i·arg = ${fmtReal(w.re)} + i·${fmtPi(w.im)}\nlog z = ${fmtReal(w.re)} + i(${fmtPi(w.im)} + 2kπ), every integer k`);
      prose(verdict, k === 0 ? 'The value you followed is the one in the strip. Keep going around 0 to push it out.' : `You have gone around 0 ${Math.abs(k)} time${Math.abs(k) === 1 ? '' : 's'} ${k > 0 ? 'counterclockwise' : 'clockwise'}: the value you followed is now ${k > 0 ? '+' : '−'}${Math.abs(k) === 1 ? '' : Math.abs(k) + '·'}2πi away from the one in the strip.`);
      verdict.dataset.tone = k === 0 ? 'ok' : 'polar';
    }
    left.requestDraw(); right.requestDraw();
  }
  update();
  return () => { left.destroy(); right.destroy(); root.remove(); };
}
