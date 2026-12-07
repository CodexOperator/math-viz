// js/viz/liouville.js — Liouville: bounded and entire means constant (ARCHITECTURE 7.7).
// A modulus map of f (brighter = larger |f|) with a circle of radius R about z₀. M(R) is the largest |f| on the
// circle. For an entire function, Cauchy's inequality says |f′(z₀)| ≤ M(R)/R for EVERY R.
import { h, texBlock } from '../core/rich.js';
import { cssColor } from '../core/plane.js';
import { cx, C, TAU, fmt, fmtReal, uid, slider, drawRing, mkPlane, drawCircle, drawDot, drawLabel, prose } from './kit.js';

export const PRESETS = {
  'rev-pf-2': { tex: String.raw`f(x + iy) = \frac{1}{x^2 + y^2 + 1} + 2i`, f: (z) => C(1 / (z.re * z.re + z.im * z.im + 1), 2), bound: 3, boundName: '1 + 2 = 3', lo: 2, hi: Math.sqrt(5), entire: false,
    facts: ['|f| ≤ 1 + 2 = 3 everywhere: bounded.', 'f(0) = 1 + 2i but f(1) = ½ + 2i: not constant.', 'If f were entire, Liouville would force it to be constant. So f is not entire.', 'Direct check: u_x = −2x/(x² + y² + 1)² but v_y = 0, so Cauchy-Riemann fails wherever x ≠ 0.'],
    note: '|f| never exceeds 3 (the strongest colour here is |f(0)| = √5 ≈ 2.24), yet the map is not one flat colour. Bounded and not constant: by Liouville it cannot be entire.' },
  sin: { tex: String.raw`f(z) = \sin z`, f: (z) => cx.sin(z), bound: null, lo: 0, hi: 200, log: true, entire: true,
    facts: ['sin z is entire and not constant.', 'So by Liouville it cannot be bounded on ℂ.', 'On the imaginary axis |sin(iy)| = sinh|y|, which grows without limit.', 'On the real axis it stays between −1 and 1: bounded on ℝ is not bounded on ℂ.'],
    note: 'Grow R: the largest value on the circle is found near the imaginary axis and explodes like e^R/2. M(R)/R does not go to 0, so there is no contradiction with sin z being entire.' },
  constant: { tex: String.raw`f(z) = 2i`, f: () => C(0, 2), bound: 2, boundName: '2', lo: 0, hi: 4, entire: true,
    facts: ['Entire and bounded.', 'M(R) = 2 for every R, so |f′(z₀)| ≤ 2/R → 0.', 'f′(z₀) = 0 at every point: constant. This is the only kind of bounded entire function.'],
    note: 'One flat colour. This is what Liouville says every bounded entire function looks like.' },
};

export function mount(host, { preset } = {}) {
  const key = PRESETS[preset] ? preset : 'rev-pf-2';
  const P = PRESETS[key];
  const id = uid('liou');
  let z0 = C(-2.5, 2);
  let R = 1.5;
  const root = h('div', { class: 'viz liouville', id, 'data-preset': key });
  host.append(root);
  const planeHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'Modulus map: stronger colour means larger |f(z)|'));
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const sR = slider({ id: `${id}-R`, label: 'Radius R', min: 0.5, max: 6, step: 0.1, value: R, tone: 'input', format: (v) => `R = ${v.toFixed(1)}`, onInput: (v) => { R = v; update(); } });
  const facts = h('ol', { class: 'viz-facts' }, P.facts.map((t) => h('li', null, t)));
  root.append(...[texBlock(P.tex), planeHost, sR.el, verdict, readout, facts, prose(h('p', { class: 'viz-caption' }), P.note)].filter(Boolean));
  const plane = mkPlane(planeHost, { id: `${id}-plane`, xRange: [-6, 6], yRange: [-6, 6], grid: 'cart', maxWidth: 560, ariaLabel: 'Modulus map of f', wheel: 'ctrl' });

  plane.addLayer((c, p) => {
    const s = p.getSize();
    const cell = Math.max(5, Math.round(s.w / 90));
    const hi = cssColor('--output');
    c.save();
    c.fillStyle = hi;
    for (let py = 0; py < s.h; py += cell) for (let px = 0; px < s.w; px += cell) {
      const z = p.fromPixel({ x: px + cell / 2, y: py + cell / 2 });
      const m = cx.abs(P.f(z));
      const mm = Number.isFinite(m) ? m : P.hi;
      // A function that explodes (sin z) is shaded on a log scale, and no cell goes past 60% so the axis numbers stay readable.
      const u = P.log ? Math.max(0, Math.min(1, Math.log1p(mm) / Math.log1p(P.hi))) : Math.max(0, Math.min(1, (mm - P.lo) / (P.hi - P.lo)));
      c.globalAlpha = P.log ? 0.04 + 0.56 * u : 0.05 + 0.55 * Math.sqrt(u);
      c.fillRect(px, py, cell, cell);
    }
    c.restore();
  }, { order: -5 });
  let maxAt = C(R, 0);
  plane.addLayer((c, p) => {
    drawCircle(c, p, z0, R, { color: '--input', width: 3 });
    drawRing(c, p, maxAt, { color: '--polar', r: 9 });
    drawLabel(c, p, maxAt, 'largest |f|', { color: '--polar', dx: 12, dy: -8 });
    if (key === 'rev-pf-2') { drawDot(c, p, C(0), { color: '--text', radius: 4, label: 'f(0) = 1 + 2i', labelOffset: { dx: -10, dy: -12 } }); drawDot(c, p, C(1), { color: '--text', radius: 4, label: 'f(1) = ½ + 2i', labelOffset: { dx: 8, dy: 18 } }); }
  }, { order: 5 });
  plane.addPoint({ id: 'z0', z: z0, color: '--input', label: 'z₀', step: 0.1, onDrag: (nz) => { z0 = { re: nz.re, im: nz.im }; update(); } });

  function update() {
    let M = 0;
    for (let k = 0; k < 360; k++) {
      const z = cx.add(z0, cx.fromPolar(R, (TAU * k) / 360));
      const m = cx.abs(P.f(z));
      if (m > M) { M = m; maxAt = z; }
    }
    const hstep = 1e-4;
    const d = cx.scale(cx.sub(P.f(cx.add(z0, C(hstep))), P.f(cx.sub(z0, C(hstep)))), 1 / (2 * hstep));
    prose(readout, `z₀ = ${fmt(z0, 2)}    f(z₀) = ${fmt(P.f(z0))}\nM(R) = largest |f| on the circle = ${fmtReal(M)}\nM(R)/R = ${fmtReal(M / R, 4)}${P.entire ? `    |f′(z₀)| = ${fmtReal(cx.abs(d), 4)} ≤ M(R)/R` : ''}`);
    if (P.bound != null && !P.entire) { prose(verdict, `|f| ≤ ${P.bound}, so M(R)/R ≤ ${P.bound}/R → 0. An entire f would then be constant. This f is not constant, so it is not entire.`); verdict.dataset.tone = 'bad'; }
    else if (P.bound != null) { prose(verdict, `M(R)/R = ${fmtReal(M / R, 3)} → 0 as R grows, so f′(z₀) = 0 at every z₀: constant.`); verdict.dataset.tone = 'ok'; }
    else { prose(verdict, `M(R) grows faster than R: M(R)/R = ${fmtReal(M / R, 3)} does not shrink. Not bounded, so Liouville does not apply.`); verdict.dataset.tone = 'warn'; }
    plane.requestDraw();
  }
  update();
  return () => { plane.destroy(); root.remove(); };
}
