// js/viz/eps-disk.js — a sequence trapped in the ε-disk (ARCHITECTURE 7.2).
// Points zₙ in ramp colour, a candidate limit ζ you can drag, an ε-disk you can resize. N = the last index outside.
import { h, texBlock } from '../core/rich.js';
import { rampColor } from '../core/plane.js';
import { cx, C, fmt, fmtReal, uid, slider, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';

const COUNT = 400;
export const PRESETS = {
  'rev-seq-1': { tex: String.raw`z_n = 1 + 2^{-n} + \frac{i}{n} \ \to\ 1`, term: (n) => C(1 + 2 ** -n, 1 / n), zeta: C(1, 0), view: [0.4, 2, -0.5, 1.1], eps: 0.3,
    note: 'Real part 1 + 2⁻ⁿ → 1, imaginary part 1/n → 0. However small you make the disk, only finitely many points are left outside.' },
  'rev-seq-2': { tex: String.raw`z_n = e^{\pi i n} = (-1)^n`, term: (n) => C(n % 2 === 0 ? 1 : -1, 0), zeta: C(1, 0), view: [-2, 2, -2, 2], eps: 0.6, diverges: true,
    note: 'The points hop between −1 and 1 for ever. Drag ζ anywhere: a disk of radius less than 1 can never hold both, so no ζ works. The sequence diverges.' },
  'rev-seq-3': { tex: String.raw`z_n = e^{\pi i/n} \ \to\ e^0 = 1`, term: (n) => cx.fromPolar(1, Math.PI / n), zeta: C(1, 0), view: [-1.5, 1.5, -1, 2], eps: 0.4,
    note: 'Every point is on the unit circle at angle π/n. The angle shrinks to 0, so the points slide round to e⁰ = 1.' },
  'lec-seq-limit': { tex: String.raw`z_n = \frac{\sqrt n + i(n+1)}{n} \ \to\ i`, term: (n) => C(1 / Math.sqrt(n), (n + 1) / n), zeta: C(0, 1), view: [-0.6, 1.4, 0.4, 2.4], eps: 0.3,
    note: 'Real part 1/√n → 0, imaginary part 1 + 1/n → 1.' },
};

export function mount(host, { preset } = {}) {
  const key = PRESETS[preset] ? preset : 'rev-seq-1';
  const P = PRESETS[key];
  const id = uid('eps');
  let zeta = { ...P.zeta };
  let eps = P.eps;
  let pick = 3;
  let legs = false;
  const pts = [];
  for (let n = 1; n <= COUNT; n++) pts.push(P.term(n));
  const root = h('div', { class: 'viz eps-disk', id, 'data-preset': key });
  host.append(root);
  const planeHost = h('div', null);
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const sE = slider({ id: `${id}-eps`, label: 'Radius ε', min: 0.02, max: 1.2, step: 0.01, value: eps, tone: 'polar', format: (v) => `ε = ${v.toFixed(2)}`, onInput: (v) => { eps = v; update(); } });
  const sK = slider({ id: `${id}-pick`, label: 'Look at term n', min: 1, max: 40, value: pick, tone: 'input', format: (v) => `n = ${v}`, onInput: (v) => { pick = v; update(); } });
  const legsBox = h('input', { type: 'checkbox', id: `${id}-legs` });
  legsBox.addEventListener('change', () => { legs = legsBox.checked; update(); });
  root.append(...[texBlock(P.tex), planeHost, sE.el, sK.el, h('label', { class: 'check', for: `${id}-legs` }, legsBox, h('span', null, 'Show the legs: |xₙ − u| and |yₙ − v| against the hypotenuse |zₙ − ζ|')), verdict, readout, prose(h('p', { class: 'viz-caption' }), P.note)].filter(Boolean));
  const v = P.view;
  const plane = mkPlane(planeHost, { id: `${id}-plane`, xRange: [v[0], v[1]], yRange: [v[2], v[3]], grid: 'cart', maxWidth: 560, ariaLabel: 'The sequence and the ε-disk', wheel: 'ctrl' });

  plane.addLayer((c, p) => {
    drawCircle(c, p, zeta, eps, { color: '--polar', fill: '--polar', fillAlpha: 0.1, width: 2, dash: [6, 4] });
    for (let n = Math.min(COUNT, 120); n >= 1; n--) {
      const q = pts[n - 1];
      const inside = cx.abs(cx.sub(q, zeta)) < eps;
      c.save(); c.globalAlpha = inside ? 1 : 0.9;
      drawDot(c, p, q, { color: rampColor('--input', Math.min(1, n / 30), 0.5), radius: n <= 12 ? 4.5 : 3, halo: false });
      c.restore();
      if (n <= 5 && n !== pick) drawLabel(c, p, q, `z${'₀₁₂₃₄₅'[n]}`, { color: '--text', dx: 6, dy: -7 });
    }
    const q = pts[pick - 1];
    drawSegment(c, p, zeta, q, { color: '--output', width: 2.5 });
    if (legs) {
      const corner = C(q.re, zeta.im);
      drawSegment(c, p, zeta, corner, { color: '--cart', width: 2.5 });
      drawSegment(c, p, corner, q, { color: '--cart', width: 2.5, dash: [5, 3] });
      drawLabel(c, p, C((zeta.re + q.re) / 2, zeta.im), '|xₙ − u|', { color: '--cart', dx: -18, dy: 16 });
      drawLabel(c, p, C(q.re, (zeta.im + q.im) / 2), '|yₙ − v|', { color: '--cart', dx: 8, dy: 4 });
    }
    c.save(); c.lineWidth = 2; drawDot(c, p, q, { color: '--output', radius: 6, label: `z${pick <= 9 ? '₀₁₂₃₄₅₆₇₈₉'[pick] : 'ₙ'}` }); c.restore();
  }, { order: 5 });
  plane.addPoint({ id: 'zeta', z: zeta, color: '--polar', label: 'ζ', name: 'the candidate limit ζ', step: 0.05, onDrag: (nz) => { zeta = { re: nz.re, im: nz.im }; update(); } });

  function update() {
    let last = 0;
    for (let n = 1; n <= COUNT; n++) if (cx.abs(cx.sub(pts[n - 1], zeta)) >= eps) last = n;
    const q = pts[pick - 1];
    const d = cx.abs(cx.sub(q, zeta));
    const lines = [`ζ = ${fmt(zeta)}    ε = ${eps.toFixed(2)}`, `z_${pick} = ${fmt(q, 4)}    |z_${pick} − ζ| = ${fmtReal(d, 4)} ${d < eps ? '< ε (inside)' : '≥ ε (outside)'}`];
    if (legs) lines.push(`legs: |x − u| = ${fmtReal(Math.abs(q.re - zeta.re), 4)}, |y − v| = ${fmtReal(Math.abs(q.im - zeta.im), 4)}; each leg ≤ hypotenuse ${fmtReal(d, 4)} ≤ sum of legs ${fmtReal(Math.abs(q.re - zeta.re) + Math.abs(q.im - zeta.im), 4)}`);
    prose(readout, lines.join('\n'));
    if (last >= COUNT - 2) { prose(verdict, 'Points keep landing outside this disk for ever. This ζ with this ε fails: no N works.'); verdict.dataset.tone = 'bad'; }
    else if (last === 0) { prose(verdict, 'Every term is inside the disk: N = 0 works for this ε.'); verdict.dataset.tone = 'ok'; }
    else { prose(verdict, `The last term outside is z${String(last).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d])}. So N = ${last} works: for n > ${last}, |zₙ − ζ| < ε. Trapped from n = ${last + 1} on.`); verdict.dataset.tone = 'ok'; }
    plane.requestDraw();
  }
  update();
  return () => { plane.destroy(); root.remove(); };
}
