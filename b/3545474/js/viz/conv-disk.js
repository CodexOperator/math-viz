// js/viz/conv-disk.js — the disk of convergence and the nearest singular point (ARCHITECTURE 7.3).
// Drag the centre α and the test point z. The disk reaches from α to the nearest singular point; inside it the series
// converges, outside it diverges, on the circle there is no verdict. A live ratio-test line and the walk of partial sums.
import { h, texBlock } from '../core/rich.js';
import { cx, C, fmt, fmtReal, uid, slider, drawChain, drawCross, drawRing, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';

const fact = (n) => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };

export const PRESETS = {
  'rev-ps-3': {
    mode: 'disk', tex: String.raw`\frac{1}{z - i} = -\sum_{n=0}^{\infty} \frac{(z + i)^n}{(2i)^{n+1}}`, alpha: C(0, -1), bad: [C(0, 1)], z: C(0.8, -0.4), drag: true,
    fname: '1/(z − i)', scale: -1, view: [-4, 4, -4, 4],
    note: 'The only singular point of 1/(z − i) is z = i. From the centre −i it is 2 away, so ρ = 2: the same number the ratio test gives. Drag the centre: the disk always stretches until it touches the singular point.',
  },
  'rev-ps-2': {
    mode: 'disk', tex: String.raw`\sum_{n=0}^{\infty} \frac{(z - 1)^n}{3^n}`, alpha: C(1), bad: [C(4)], z: C(2, 1.5), drag: false,
    fname: '3/(4 − z)', scale: 3, view: [-3.5, 5.5, -4.5, 4.5],
    note: 'This is a geometric series with ratio (z − 1)/3, so it converges when |z − 1| < 3: ρ = 3. Its sum is 3/(4 − z), whose singular point z = 4 sits exactly on the edge of the disk.',
  },
  'rev-ps-1': {
    mode: 'disk', tex: String.raw`\sum_{n=0}^{\infty} \frac{(z - 2i)^n}{n!}`, alpha: C(0, 2), bad: [], z: C(2.5, 0.5), drag: false,
    fname: 'exp(z − 2i)', view: [-5, 5, -4, 6], factorial: true,
    note: 'The ratio is |z − 2i|/(n + 1), which tends to 0 for every z. There is no singular point to stop the disk: ρ = ∞ and the series converges everywhere.',
  },
  'rev-pf-4': {
    mode: 'disk', tex: String.raw`\frac{1}{z - (2 + i)} = \sum_{n=0}^{\infty} c_n z^n,\qquad \sum c_n 3^n\ ?`, alpha: C(0), bad: [C(2, 1)], z: C(3, 0), drag: false,
    fname: '1/(z − (2 + i))', scale: -1, view: [-4, 4, -4, 4],
    note: 'Centre 0, singular point 2 + i, so ρ = |2 + i| = √5 ≈ 2.236. The point z = 3 is outside the disk, so Σ cₙ3ⁿ diverges.',
  },
  'hw-4-4-6': {
    mode: 'compare', tex: String.raw`\sum c_n z^n:\ \text{converge at } 4 - i \text{ and diverge at } 2 + 3i\,?`, alpha: C(0),
    marks: [{ z: C(4, -1), label: '4 − i', want: 'converges', dist: '√17 ≈ 4.123' }, { z: C(2, 3), label: '2 + 3i', want: 'diverges', dist: '√13 ≈ 3.606' }],
    note: 'Convergence depends only on the distance from the centre. 2 + 3i is closer to 0 than 4 − i. Any disk big enough to hold 4 − i already holds 2 + 3i, so no radius gives both.',
  },
  'rev-pf-3': {
    mode: 'square', tex: String.raw`\sum c_n z^{2n} = \sum c_n w^n \ \text{with}\ w = z^2:\qquad |z^2| < R \iff |z| < \sqrt{R}`,
    note: 'Rename w = z². The w-series converges for |w| < R and diverges for |w| > R. Since |w| = |z|², that is |z| < √R and |z| > √R. Drag z and watch w = z² cross its circle at the same moment.',
  },
};

export function mount(host, { preset } = {}) {
  const key = PRESETS[preset] ? preset : 'rev-ps-3';
  const P = PRESETS[key];
  const id = uid('disk');
  const root = h('div', { class: 'viz conv-disk', id, 'data-preset': key });
  host.append(root);
  root.append(texBlock(P.tex));
  const off = P.mode === 'compare' ? compare(root, P, id) : P.mode === 'square' ? square(root, P, id) : disk(root, P, id);
  root.append(prose(h('p', { class: 'viz-caption' }), P.note));
  return () => { try { off(); } catch { /* gone */ } root.remove(); };
}

function disk(root, P, id) {
  let alpha = { ...P.alpha };
  let z = { ...P.z };
  let N = 12;
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'The z-plane: centre, disk, singular point'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'The walk of partial sums at your z'));
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const sN = slider({ id: `${id}-n`, label: 'Terms', min: 1, max: 40, value: N, tone: 'output', format: (v) => `N = ${v}`, onInput: (v) => { N = v; update(); } });
  root.append(h('div', { class: 'two-planes' }, leftHost, rightHost), sN.el, verdict, readout);
  const v = P.view;
  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [v[0], v[1]], yRange: [v[2], v[3]], grid: 'cart', maxWidth: 460, ariaLabel: 'Disk of convergence', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-s`, xRange: [-3, 3], yRange: [-3, 3], grid: 'cart', maxWidth: 460, ariaLabel: 'Partial sums', wheel: 'ctrl' });

  const rho = () => (P.bad.length ? Math.min(...P.bad.map((b) => cx.abs(cx.sub(b, alpha)))) : Infinity);
  const nearest = () => P.bad.slice().sort((a, b) => cx.abs(cx.sub(a, alpha)) - cx.abs(cx.sub(b, alpha)))[0] || null;
  // Terms of the series at z. Model: 1/(b − z) expanded about α (geometric), or the exponential series.
  function walk() {
    const pts = [C(0)];
    let s = C(0);
    const d = cx.sub(z, alpha);
    const b = nearest();
    const k = P.scale || 1;
    for (let n = 0; n < 40; n++) {
      let term;
      if (P.factorial) term = cx.scale(cx.pow(d, n), 1 / fact(n));
      else { const q = cx.div(d, cx.sub(b, alpha)); term = cx.scale(cx.div(cx.pow(q, n), cx.sub(b, alpha)), k); }
      s = cx.add(s, term);
      pts.push(s);
    }
    const target = P.factorial ? cx.exp(d) : cx.scale(cx.inv(cx.sub(b, z)), k);
    return { pts, target };
  }
  let W = walk();

  left.addLayer((c, p) => {
    const r = rho();
    const dist = cx.abs(cx.sub(z, alpha));
    if (Number.isFinite(r)) drawCircle(c, p, alpha, r, { color: '--ok', fill: '--ok', fillAlpha: 0.1, width: 2.5 });
    else { const s = p.getSize(); c.save(); c.globalAlpha = 0.08; c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ok'); c.fillRect(0, 0, s.w, s.h); c.restore(); }
    const b = nearest();
    if (b) { drawSegment(c, p, alpha, b, { color: '--bad', dash: [5, 4], width: 1.5 }); drawLabel(c, p, cx.scale(cx.add(alpha, b), 0.5), `ρ = ${fmtReal(r)}`, { color: '--bad', dx: 8, dy: -6 }); }
    for (const q of P.bad) drawCross(c, p, q, { label: 'singular point' });
    drawSegment(c, p, alpha, z, { color: '--input', width: 2 });
    drawLabel(c, p, cx.scale(cx.add(alpha, z), 0.5), `|z − α| = ${fmtReal(dist)}`, { color: '--input', dx: 8, dy: 14 });
    if (!P.drag) drawDot(c, p, alpha, { color: '--text', radius: 4, label: 'α' });
  }, { order: 5 });
  if (P.drag) left.addPoint({ id: 'alpha', z: alpha, color: '--text', label: 'α', name: 'the centre α', step: 0.1, onDrag: (nz) => { alpha = { re: nz.re, im: nz.im }; W = walk(); update(); } });
  left.addPoint({ id: 'z', z, color: '--input', label: 'z', name: 'the test point z', step: 0.1, onDrag: (nz) => { z = { re: nz.re, im: nz.im }; W = walk(); update(); } });

  right.addLayer((c, p) => {
    const pts = W.pts.slice(0, N + 1).filter((q) => Number.isFinite(q.re) && cx.abs(q) < 1e5);
    drawChain(c, p, pts, { color: '--output', heads: pts.length <= 24 });
    drawDot(c, p, C(0), { color: '--text', radius: 3.5, label: 'start' });
    if (pts.length) drawDot(c, p, pts[pts.length - 1], { color: '--output', radius: 5 });
    if (inside()) { drawRing(c, p, W.target, { color: '--output', r: 9 }); drawLabel(c, p, W.target, `f(z) = ${P.fname}`, { color: '--output', dx: 12, dy: 14 }); }
  }, { order: 5 });
  const inside = () => cx.abs(cx.sub(z, alpha)) < rho() - 1e-9;

  function update() {
    const r = rho();
    const dist = cx.abs(cx.sub(z, alpha));
    const L = P.factorial ? dist / (N + 1) : dist / r;
    const lines = [`centre α = ${fmt(alpha)}    test point z = ${fmt(z)}`];
    if (P.factorial) lines.push(`ratio test: |term N+1| / |term N| = |z − α| / (N + 1) = ${fmtReal(L, 4)}  →  0 as N grows`);
    else lines.push(`ratio test: L = |c_(n+1)/c_n| · |z − α| = |z − α| / ρ = ${fmtReal(dist)} / ${fmtReal(r)} = ${fmtReal(L, 4)}`);
    lines.push(`partial sum S_${N} = ${fmt(W.pts[N], 4)}` + (inside() ? `    f(z) = ${fmt(W.target, 4)}` : ''));
    prose(readout, lines.join('\n'));
    if (!Number.isFinite(r)) { prose(verdict, 'No singular point anywhere: ρ = ∞. The series converges at every z.'); verdict.dataset.tone = 'ok'; }
    else if (Math.abs(dist - r) < 0.03) { prose(verdict, `|z − α| = ρ: on the circle the ratio test gives L = 1 and says nothing.`); verdict.dataset.tone = 'warn'; }
    else if (dist < r) { prose(verdict, `|z − α| = ${fmtReal(dist)} < ρ = ${fmtReal(r)}: L < 1, the series converges (absolutely) at z.`); verdict.dataset.tone = 'ok'; }
    else { prose(verdict, `|z − α| = ${fmtReal(dist)} > ρ = ${fmtReal(r)}: L > 1, the terms grow and the series diverges at z.`); verdict.dataset.tone = 'bad'; }
    const shown = W.pts.slice(0, N + 1).filter((q) => Number.isFinite(q.re) && cx.abs(q) < 50);
    try { right.fitTo(inside() ? [...shown, W.target] : shown, 0.3); } catch { /* keep view */ }
    left.requestDraw(); right.requestDraw();
  }
  update();
  return () => { left.destroy(); right.destroy(); };
}

function compare(root, P, id) {
  let rho = 3.9;
  const hostEl = h('div', null);
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const s = slider({ id: `${id}-rho`, label: 'Try a radius ρ', min: 0.5, max: 6, step: 0.05, value: rho, tone: 'ok', format: (v) => `ρ = ${v.toFixed(2)}`, onInput: (v) => { rho = v; update(); } });
  root.append(hostEl, s.el, verdict, readout);
  const plane = mkPlane(hostEl, { id: `${id}-z`, xRange: [-6.5, 6.5], yRange: [-6.5, 6.5], grid: 'cart', maxWidth: 520, ariaLabel: 'Two points and a disk about 0', wheel: 'ctrl' });
  plane.addLayer((c, p) => {
    drawCircle(c, p, P.alpha, rho, { color: '--ok', fill: '--ok', fillAlpha: 0.1, width: 2.5 });
    for (const m of P.marks) {
      const d = cx.abs(cx.sub(m.z, P.alpha));
      drawCircle(c, p, P.alpha, d, { color: '--seam', dash: [4, 4], width: 1.2 });
      drawSegment(c, p, P.alpha, m.z, { color: d < rho ? '--ok' : '--bad', width: 2 });
      drawDot(c, p, m.z, { color: d < rho ? '--ok' : '--bad', radius: 5.5, label: `${m.label}  (|z| = ${m.dist})` });
    }
    drawDot(c, p, P.alpha, { color: '--text', radius: 4, label: 'centre 0' });
  });
  function update() {
    const fate = P.marks.map((m) => { const d = cx.abs(cx.sub(m.z, P.alpha)); return Math.abs(d - rho) < 0.02 ? 'no verdict' : d < rho ? 'converges' : 'diverges'; });
    prose(readout, P.marks.map((m, i) => `${m.label}: wanted "${m.want}", with this ρ it ${fate[i] === 'no verdict' ? 'is on the circle (no verdict)' : fate[i]}`).join('\n'));
    const ok = P.marks.every((m, i) => fate[i] === m.want);
    prose(verdict, ok ? 'Both wishes hold.' : `Not both. To make ${P.marks[0].label} converge you need ρ ≥ ${P.marks[0].dist}, and then ${P.marks[1].label} (only ${P.marks[1].dist} from 0) is inside the disk too. Contradiction.`);
    verdict.dataset.tone = ok ? 'ok' : 'bad';
    plane.requestDraw();
  }
  update();
  return () => plane.destroy();
}

function square(root, P, id) {
  let R = 2.25;
  let z = C(1.1, 0.6);
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'z-plane: Σ cₙ z²ⁿ, disk of radius √R'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'w-plane: Σ cₙ wⁿ, disk of radius R'));
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const s = slider({ id: `${id}-R`, label: 'Known radius R', min: 0.25, max: 4, step: 0.05, value: R, tone: 'ok', format: (v) => `R = ${v.toFixed(2)}`, onInput: (v) => { R = v; update(); } });
  root.append(h('div', { class: 'two-planes' }, leftHost, rightHost), s.el, verdict, readout);
  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [-3, 3], yRange: [-3, 3], grid: 'cart', maxWidth: 440, ariaLabel: 'z-plane', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-w`, xRange: [-5, 5], yRange: [-5, 5], grid: 'cart', maxWidth: 440, ariaLabel: 'w-plane', wheel: 'ctrl' });
  const tone = () => (cx.abs(z) < Math.sqrt(R) ? '--ok' : '--bad');
  left.addLayer((c, p) => { drawCircle(c, p, C(0), Math.sqrt(R), { color: '--ok', fill: '--ok', fillAlpha: 0.1, width: 2.5 }); drawSegment(c, p, C(0), z, { color: tone(), width: 2 }); });
  right.addLayer((c, p) => { const w = cx.mul(z, z); drawCircle(c, p, C(0), R, { color: '--ok', fill: '--ok', fillAlpha: 0.1, width: 2.5 }); drawSegment(c, p, C(0), w, { color: tone(), width: 2 }); drawDot(c, p, w, { color: '--output', radius: 6, label: 'w = z²' }); });
  left.addPoint({ id: 'z', z, color: '--input', label: 'z', step: 0.05, onDrag: (nz) => { z = { re: nz.re, im: nz.im }; update(); } });
  function update() {
    const a = cx.abs(z);
    const inside = a < Math.sqrt(R);
    prose(readout, `|z| = ${fmtReal(a)}    √R = ${fmtReal(Math.sqrt(R))}\n|w| = |z|² = ${fmtReal(a * a)}    R = ${fmtReal(R)}`);
    prose(verdict, inside ? `|z| < √R and |w| < R at the same time: both series converge.` : `|z| > √R and |w| > R at the same time: both series diverge.`);
    verdict.dataset.tone = inside ? 'ok' : 'bad';
    left.requestDraw(); right.requestDraw();
  }
  update();
  return () => { left.destroy(); right.destroy(); };
}
