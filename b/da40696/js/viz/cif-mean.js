// js/viz/cif-mean.js — Cauchy's integral formula as an average: on the circle z = z₀ + re^{iθ}, dz/(z − z₀) = i dθ,
// so (1/2πi)∮ f(z)/(z − z₀) dz is the plain average of f around the circle, and it equals f(z₀).
// Left: the circle and its sample points. Right: the walk of f(z_k)/n, tip to tail, ending at the average.
// Contract: mount(host, { ctx, place, preset }) -> unmount ; PRESETS. Owner: UI agent.
import { h, texBlock } from '../core/rich.js';
import { rampColor } from '../core/plane.js';
import { cx, C, TAU, fmt, fmtReal, uid, slider, choice, drawChain, drawRing, drawCross, fitPoints, mkPlane, drawCircle, drawDot, drawLabel, prose } from './kit.js';

const FUNCS = {
  exp: { label: 'f(z) = e^z', f: (z) => cx.exp(z), bad: [], name: 'e^z' },
  quad: { label: 'f(z) = z² + 1', f: (z) => cx.add(cx.mul(z, z), C(1)), bad: [], name: 'z² + 1' },
  pole: { label: 'f(z) = 1/(z − 2)', f: (z) => cx.inv(cx.sub(z, C(2))), bad: [C(2)], name: '1/(z − 2)' },
};
export const PRESETS = {
  mean: { fn: 'exp', z0: C(0.5, 0.5), r: 1 },
  'mean-pole': { fn: 'pole', z0: C(0, 0), r: 1 },
};

export function mount(host, { preset } = {}) {
  const P = PRESETS[preset] || PRESETS.mean;
  const id = uid('cifmean');
  let fn = P.fn;
  let z0 = { ...P.z0 };
  let r = P.r;
  let n = 24;
  const root = h('div', { class: 'viz cif-mean', id, 'data-preset': PRESETS[preset] ? preset : 'mean' });
  host.append(root);
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'z-plane: n points on the circle around z₀'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'w-plane: add up f(z_k)/n, tip to tail'));
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict` });
  const readout = h('div', { class: 'readout', id: `${id}-readout`, role: 'status' });
  const pick = choice({ id: `${id}-fn`, label: 'Which function', value: fn, options: Object.entries(FUNCS).map(([k, v]) => ({ id: k, label: v.label })), onChange: (v) => { fn = v; refit(); update(); } });
  const sR = slider({ id: `${id}-r`, label: 'Radius r', min: 0.2, max: 3, step: 0.05, value: r, tone: 'input', format: (v) => `r = ${v.toFixed(2)}`, onInput: (v) => { r = v; update(); } });
  const sN = slider({ id: `${id}-n`, label: 'Points on the circle', min: 3, max: 120, value: n, tone: 'output', format: (v) => `n = ${v}`, onInput: (v) => { n = v; update(); } });
  root.append(texBlock(String.raw`f(z_0) = \frac{1}{2\pi i}\oint_{|z - z_0| = r} \frac{f(z)}{z - z_0}\,dz = \frac{1}{2\pi}\int_0^{2\pi} f\bigl(z_0 + re^{i\theta}\bigr)\,d\theta`),
    h('div', { class: 'two-planes' }, leftHost, rightHost), h('div', { class: 'viz-controls' }, pick.el), sR.el, sN.el, verdict, readout,
    prose(h('p', { class: 'viz-caption' }), 'On the circle, z − z₀ = re^{iθ} and dz = i·re^{iθ} dθ, so dz/(z − z₀) = i dθ. The 2πi cancels and Cauchy’s formula becomes: the value at the centre is the average of the values around the loop. Drag z₀ or change r: the walk always ends on f(z₀), as long as no singular point is inside.'));

  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [-3.5, 3.5], yRange: [-3.5, 3.5], grid: 'cart', maxWidth: 440, ariaLabel: 'The circle around z0', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-w`, xRange: [-3, 5], yRange: [-4, 4], grid: 'cart', maxWidth: 440, ariaLabel: 'The average of f around the circle', wheel: 'ctrl' });
  const samples = () => { const o = []; for (let k = 0; k < n; k++) o.push(cx.add(z0, cx.fromPolar(r, (TAU * (k + 0.5)) / n))); return o; };
  const inside = () => FUNCS[fn].bad.some((b) => cx.abs(cx.sub(b, z0)) <= r + 1e-9);

  left.addLayer((c, p) => {
    drawCircle(c, p, z0, r, { color: '--input', width: 2, fill: '--input', fillAlpha: 0.06 });
    const zs = samples();
    zs.forEach((z, k) => drawDot(c, p, z, { color: rampColor('--input', n > 1 ? k / (n - 1) : 1, 0.35), radius: n > 60 ? 2 : 3.5, halo: false }));
    for (const b of FUNCS[fn].bad) drawCross(c, p, b, { label: 'singular point' });
  }, { order: 10 });
  left.addPoint({ id: 'z0', z: z0, color: '--input', label: 'z₀', step: 0.05, name: 'the centre z0', onDrag: (nz) => { z0 = { re: nz.re, im: nz.im }; update(); } });

  right.addLayer((c, p) => {
    const f = FUNCS[fn].f;
    const zs = samples();
    const pts = [C(0)];
    zs.forEach((z, k) => {
      const v = f(z);
      if (n <= 60 && Number.isFinite(v.re) && cx.abs(v) < 50) drawDot(c, p, v, { color: rampColor('--input', n > 1 ? k / (n - 1) : 1, 0.35), radius: 2.5, halo: false });
      pts.push(cx.add(pts[pts.length - 1], cx.scale(v, 1 / n)));
    });
    drawChain(c, p, pts.filter((q) => Number.isFinite(q.re) && cx.abs(q) < 1e3), { color: '--output', heads: n <= 30 });
    drawDot(c, p, C(0), { color: '--text', radius: 3.5, label: 'start' });
    const target = f(z0);
    if (Number.isFinite(target.re)) { drawRing(c, p, target, { color: '--output', r: 10 }); drawLabel(c, p, target, 'f(z₀)', { color: '--output', dx: 14, dy: 16 }); }
    drawDot(c, p, pts[pts.length - 1], { color: '--output', radius: 5, label: 'average' });
  }, { order: 10 });

  function refit() {
    const f = FUNCS[fn].f;
    const vals = [C(0)];
    for (let k = 0; k < 48; k++) { const v = f(cx.add(z0, cx.fromPolar(r, (TAU * k) / 48))); if (Number.isFinite(v.re) && cx.abs(v) < 12) vals.push(v); }
    fitPoints(right, vals, 0.2);
  }
  function update() {
    const f = FUNCS[fn].f;
    let avg = C(0);
    for (const z of samples()) avg = cx.add(avg, cx.scale(f(z), 1 / n));
    const target = f(z0);
    const gap = cx.abs(cx.sub(avg, target));
    const bad = inside();
    prose(readout, [`z₀ = ${fmt(z0)}    r = ${fmtReal(r, 2)}    n = ${n}`, `average of ${FUNCS[fn].name} at the ${n} points = ${fmt(avg, 4)}`, `f(z₀) = ${fmt(target, 4)}    gap ${fmtReal(gap, 4)}`].join('\n'));
    if (bad) { prose(verdict, 'The singular point is inside the loop. f is not analytic there, so the average is no longer f(z₀).'); verdict.dataset.tone = 'bad'; }
    else if (gap < 5e-3) { prose(verdict, `The average around the loop is f(z₀) = ${fmt(target)}. The loop reads the centre.`); verdict.dataset.tone = 'ok'; }
    else { prose(verdict, `With ${n} points the average is close to f(z₀). More points close the gap.`); verdict.dataset.tone = 'warn'; }
    left.requestDraw(); right.requestDraw();
  }
  refit();
  update();
  return () => { left.destroy(); right.destroy(); root.remove(); };
}
