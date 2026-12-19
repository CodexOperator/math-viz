// js/viz/loop.js — loops and singular points (ARCHITECTURE 7.6): Cauchy-Goursat, deformation, Cauchy's formula, and
// path independence. Drag the loop's centre and radius. The verdict strip names the singular points inside and the value;
// the number beside it is computed live. "Slide the loop" shrinks it onto a singular point without changing the value.
import { h, texBlock, prefersReduced } from '../core/rich.js';
import { cssColor, drawArc } from '../core/plane.js';
import { cx, C, TAU, fmt, fmtReal, uid, slider, choice, clock, drawCross, drawChain, riemann, circlePath, segPath, notePath, mkPlane, drawCircle, drawSegment, drawDot, drawLabel, prose } from './kit.js';

const PI = Math.PI;
const E = cx.exp;
const sq = (z) => cx.mul(z, z);
// bad: [{ z, name, order, rule }]  rule = the words for the value when only that point is inside
export const PRESETS = {
  'rev-ct-1': { tex: String.raw`\oint_\gamma z\,e^{2z-1}\,dz,\qquad \gamma:\ |z - 1| = 1`, f: (z) => cx.mul(z, E(cx.sub(cx.scale(z, 2), C(1)))), bad: [], c: C(1), r: 1, view: [-2.5, 4.5],
    note: 'z·e^{2z−1} is a product of entire functions, so it has no singular point at all. Move or resize the loop as much as you like: the integral stays 0.' },
  deform: { tex: String.raw`\oint_\gamma \frac{e^z}{z - 1}\,dz`, f: (z) => cx.div(E(z), cx.sub(z, C(1))), bad: [{ z: C(1), name: '1', order: 1, rule: '2πi·e¹ = 2πe·i' }], c: C(0), r: 2, view: [-3.5, 3.5],
    note: 'Press "Slide the loop". The loop shrinks to a small circle around the singular point and the number never changes, because the function is analytic in the region the loop sweeps through. Drag the loop off the singular point and the value drops to 0.' },
  'one-over-z': { tex: String.raw`\oint_\gamma \frac{dz}{z} = 2\pi i \quad (\text{0 inside, counterclockwise})`, f: (z) => cx.inv(z), bad: [{ z: C(0), name: '0', order: 1, rule: '2πi·1 = 2πi' }], c: C(0), r: 1, view: [-3, 3], around: true,
    note: '1/z has the antiderivative log z, but log z is a staircase: go once around 0 and it gains 2πi. That gain is the integral. A loop that does not go around 0 gains nothing.' },
  'rev-cif-1': { tex: String.raw`\oint_\gamma \frac{z - iz^2}{z - 1}\,dz,\qquad \gamma:\ |z - 1| = 1`, f: (z) => cx.div(cx.sub(z, cx.mul(C(0, 1), sq(z))), cx.sub(z, C(1))), bad: [{ z: C(1), name: '1', order: 1, rule: '2πi·f(1) = 2πi(1 − i) = 2π + 2πi' }], c: C(1), r: 1, view: [-2.5, 4.5],
    note: 'z₀ = 1 is the centre of the loop, so it is inside. With f(z) = z − iz² on top, Cauchy’s formula gives 2πi·f(1).' },
  'rev-cif-2': { tex: String.raw`\oint_\gamma \frac{e^{2z}}{(z - \pi i)^3}\,dz,\qquad \gamma:\ |z| = 2\pi`, f: (z) => cx.div(E(cx.scale(z, 2)), cx.pow(cx.sub(z, C(0, PI)), 3)), bad: [{ z: C(0, PI), name: 'πi', order: 3, rule: '2πi·f″(πi)/2! = πi·4e^{2πi} = 4πi' }], c: C(0), r: 2 * PI, view: [-9, 9],
    note: '|πi| = π < 2π, so the singular point is inside. The power is 3 = n + 1, so n = 2: differentiate f(z) = e^{2z} twice.' },
  'rev-cif-3': { tex: String.raw`\oint_\gamma \frac{e^{2z}}{(z - \pi i)^3}\,dz,\qquad \gamma:\ |z| = 1`, f: (z) => cx.div(E(cx.scale(z, 2)), cx.pow(cx.sub(z, C(0, PI)), 3)), bad: [{ z: C(0, PI), name: 'πi', order: 3, rule: '2πi·f″(πi)/2! = 4πi' }], c: C(0), r: 1, view: [-5, 5],
    note: 'The same integrand, a smaller loop. |πi| = π > 1, so the singular point is outside and the integrand is analytic on and inside the loop: the integral is 0. Check inside or outside before reaching for the formula.' },
  'lec-cif-ez': { tex: String.raw`\oint_{|z|=2} \frac{e^z}{z - 1}\,dz = 2\pi i\,e`, f: (z) => cx.div(E(z), cx.sub(z, C(1))), bad: [{ z: C(1), name: '1', order: 1, rule: '2πi·e¹' }], c: C(0), r: 2, view: [-3.5, 3.5], note: 'z₀ = 1 is inside |z| = 2, f(z) = e^z.' },
  'lec-cif-outside': { tex: String.raw`\oint_{|z+1|=1} \frac{e^z}{z - 1}\,dz = 0`, f: (z) => cx.div(E(z), cx.sub(z, C(1))), bad: [{ z: C(1), name: '1', order: 1, rule: '2πi·e¹' }], c: C(-1), r: 1, view: [-3.5, 3.5], note: 'The singular point z = 1 is 2 away from the centre −1, outside the loop of radius 1. Cauchy-Goursat: 0.' },
  'lec-cif-poly': { tex: String.raw`\oint_{|z|=3} \frac{z^2 - 2z}{z - i}\,dz = 2\pi i(-1 - 2i)`, f: (z) => cx.div(cx.sub(sq(z), cx.scale(z, 2)), cx.sub(z, C(0, 1))), bad: [{ z: C(0, 1), name: 'i', order: 1, rule: '2πi·f(i) = 2πi(−1 − 2i) = 4π − 2πi' }], c: C(0), r: 3, view: [-4.5, 4.5], note: 'f(z) = z² − 2z, z₀ = i, f(i) = −1 − 2i.' },
  'lec-cif-deriv': { tex: String.raw`\oint_{|z|=3} \frac{e^{z^2-1}}{(z - 2)^3}\,dz = 18e^3\pi i`, f: (z) => cx.div(E(cx.sub(sq(z), C(1))), cx.pow(cx.sub(z, C(2)), 3)), bad: [{ z: C(2), name: '2', order: 3, rule: '2πi·f″(2)/2! = 18e³πi' }], c: C(0), r: 3, view: [-4.5, 4.5], note: 'Power 3 means n = 2. f(z) = e^{z²−1}, f″(z) = (2 + 4z²)e^{z²−1}, f″(2) = 18e³.' },
  'rev-ftc-1': { mode: 'open', tex: String.raw`\int_C z\,e^{z^2}\,dz = \Big[\tfrac12 e^{z^2}\Big]_{0}^{2+4i} = \tfrac12\left(e^{-12+16i} - 1\right)`, f: (z) => cx.mul(z, E(sq(z))), a: C(0), b: C(2, 4),
    given: { label: 'the given path t + it²', path: (t) => C(t, t * t), a: 0, b: 2 }, F: (z) => cx.scale(E(sq(z)), 0.5), view: [-2, 4, -1, 5],
    note: 'z·e^{z²} is entire and has the antiderivative ½e^{z²}. Drag the grey handle to bend your own path from 0 to 2 + 4i: the total never changes. Only the endpoints matter.' },
};

export function mount(host, { ctx, preset } = {}) {
  const key = PRESETS[preset] ? preset : 'deform';
  const P = PRESETS[key];
  const id = uid('loop');
  const root = h('div', { class: 'viz loop', id, 'data-preset': key });
  host.append(root);
  root.append(texBlock(P.tex));
  const off = P.mode === 'open' ? openPath(root, P, id) : loop(root, P, id, prefersReduced(ctx));
  root.append(prose(h('p', { class: 'viz-caption' }), P.note));
  return () => { try { off(); } catch { /* gone */ } root.remove(); };
}

function loop(root, P, id, reduced) {
  let c0 = { ...P.c };
  let r = P.r;
  let dir = 1;
  let around = 1;                      // fraction of the loop walked (one-over-z)
  const planeHost = h('div', null);
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const dirChoice = choice({ id: `${id}-dir`, label: 'Direction', value: 'ccw', options: [{ id: 'ccw', label: 'Counterclockwise (+)' }, { id: 'cw', label: 'Clockwise (−)' }], onChange: (v) => { dir = v === 'ccw' ? 1 : -1; update(); } });
  let slideFrom = null;
  const slide = clock({ id: `${id}-slide`, label: 'Slide the loop', seconds: 3, reduced, onTick: (u) => {
    if (!slideFrom) return;
    const e = u * u * (3 - 2 * u);
    c0 = cx.add(slideFrom.c, cx.scale(cx.sub(slideFrom.to, slideFrom.c), e));
    r = slideFrom.r + (slideFrom.rTo - slideFrom.r) * e;
    hc.set(c0); hr.set(cx.add(c0, C(r, 0)));
    update();
  } });
  slide.el.addEventListener('click', () => {
    if (slide.running) return;
    const inside = P.bad.filter((b) => cx.abs(cx.sub(b.z, c0)) < r);
    const target = inside[0];
    slideFrom = target ? { c: c0, r, to: target.z, rTo: Math.min(r, 0.35) } : { c: c0, r, to: c0, rTo: Math.max(0.2, r * 0.3) };
    slide.setU(0);
  }, true);
  const reset = h('button', { type: 'button', class: 'btn btn-quiet', id: `${id}-reset` }, 'Reset the loop');
  reset.addEventListener('click', () => { slide.stop(); c0 = { ...P.c }; r = P.r; hc.set(c0); hr.set(cx.add(c0, C(r, 0))); update(); });
  const sA = P.around ? slider({ id: `${id}-around`, label: 'Walk around the loop', min: 0, max: 100, value: 100, tone: 'output', format: (v) => `${v}%`, onInput: (v) => { around = v / 100; update(); } }) : null;
  root.append(...[planeHost, h('div', { class: 'viz-controls' }, slide.el, reset, dirChoice.el), sA ? sA.el : null, verdict, readout].filter(Boolean));
  const v = P.view;
  const plane = mkPlane(planeHost, { id: `${id}-plane`, xRange: [v[0], v[1]], yRange: [v[0], v[1]], grid: 'cart', maxWidth: 560, ariaLabel: 'The loop and the singular points', wheel: 'ctrl' });

  plane.addLayer((c, p) => {
    drawCircle(c, p, c0, r, { color: '--input', fill: '--input', fillAlpha: 0.08, width: 3 });
    // direction arrows
    for (const a of [0.25, 0.75]) {
      const t0 = TAU * a;
      drawArc(c, p, c0, r, t0, t0 + dir * 0.35, { color: '--input', arrow: true, width: 3 });
    }
    for (const b of P.bad) {
      const inside = cx.abs(cx.sub(b.z, c0)) < r;
      drawCross(c, p, b.z, { size: 7 });
      // under the cross, so it never sits on the handle labels beside it
      const q = p.toPixel(b.z);
      c.save(); c.font = '600 12px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = cssColor('--bad');
      const below = inside ? p.toPixel(C(c0.re, c0.im - r)).y + 18 : q.y + 24;       // inside: under the loop, clear of the handles
      c.fillText(`singular point ${b.name}: ${inside ? 'inside' : 'outside'}`, Math.max(70, Math.min(p.getSize().w - 70, q.x)), Math.min(p.getSize().h - 6, below)); c.restore();
    }
    if (P.around) {
      const z = cx.add(c0, cx.fromPolar(r, dir * TAU * around));
      drawArc(c, p, c0, r, 0, dir * TAU * around, { color: '--output', width: 5 });
      drawDot(c, p, z, { color: '--output', radius: 6, label: 'z' });
    }
  }, { order: 5 });
  const hc = plane.addPoint({ id: 'centre', z: c0, color: '--input', label: 'centre', labelSide: 'above-left', step: 0.1, onDrag: (nz) => { slide.stop(); c0 = { re: nz.re, im: nz.im }; hr.set(cx.add(c0, C(r, 0))); update(); } });
  const hr = plane.addPoint({ id: 'radius', z: cx.add(c0, C(r, 0)), color: '--text', label: 'r', name: 'the radius', step: 0.1, radius: 6,
    snap: (q) => C(Math.max(c0.re + 0.15, q.re), c0.im), onDrag: (nz) => { slide.stop(); r = Math.max(0.15, nz.re - c0.re); update(); } });

  function update() {
    const near = P.bad.find((b) => Math.abs(cx.abs(cx.sub(b.z, c0)) - r) < 0.04);
    const inside = P.bad.filter((b) => cx.abs(cx.sub(b.z, c0)) < r);
    const val = near ? null : riemann(P.f, circlePath(c0, r, dir), 0, TAU, 1500).total;
    const lines = [`loop: |z − (${fmt(c0, 2)})| = ${fmtReal(r, 2)}, ${dir > 0 ? 'counterclockwise' : 'clockwise'}`];
    if (near) { prose(verdict, `The loop runs through the singular point ${near.name}. The integral is not defined there: move the loop.`); verdict.dataset.tone = 'warn'; }
    else if (!inside.length) { prose(verdict, P.bad.length ? 'Singular points inside: none. The integrand is analytic on and inside the loop, so the integral is 0 (Cauchy-Goursat).' : 'No singular points anywhere: the integrand is entire. Every loop gives 0 (Cauchy-Goursat).'); verdict.dataset.tone = 'ok'; }
    else {
      const b = inside[0];
      const pow = b.order === 1 ? 'power 1' : `power ${b.order} = n + 1, so n = ${b.order - 1}`;
      prose(verdict, `Singular point ${b.name} is inside, ${pow}. Cauchy’s formula: ${b.rule}${dir > 0 ? '' : ' for a counterclockwise loop. This loop runs clockwise, so the integral is the negative of that'}.`);
      verdict.dataset.tone = 'bad';
    }
    if (val) lines.push(`integral, computed numerically = ${fmt(val, 4)}`);
    if (P.around && !near) {
      const part = riemann(P.f, circlePath(c0, r, dir), 0, TAU * around, 800).total;
      lines.push(`walked ${Math.round(around * 100)}% of the loop: integral so far = log z − log z(start) = ${fmt(part, 4)}`);
      lines.push(inside.length ? (dir > 0 ? 'the angle of z has gained a full turn at 100%: log z gains 2πi' : 'the angle of z has lost a full turn at 100%: log z changes by −2πi') : 'the angle of z comes back to where it started: log z gains nothing');
    }
    prose(readout, lines.join('\n'));
    plane.requestDraw();
  }
  update();
  return () => { slide.stop(); plane.destroy(); };
}

function openPath(root, P, id) {
  let ctrl = C(2.6, 0.6);
  const leftHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'Three paths from 0 to 2 + 4i'));
  const rightHost = h('div', null, prose(h('p', { class: 'viz-plane-title' }), 'Their walks end at the same point'));
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  root.append(h('div', { class: 'two-planes' }, leftHost, rightHost), verdict, readout);
  const v = P.view;
  const left = mkPlane(leftHost, { id: `${id}-z`, xRange: [v[0], v[1]], yRange: [v[2], v[3]], grid: 'cart', maxWidth: 440, ariaLabel: 'Paths', wheel: 'ctrl' });
  const right = mkPlane(rightHost, { id: `${id}-w`, xRange: [-1, 1], yRange: [-1, 1], grid: 'cart', maxWidth: 440, ariaLabel: 'Running sums', wheel: 'ctrl' });
  const bez = (t) => { const u = 1 - t; return C(u * u * P.a.re + 2 * u * t * ctrl.re + t * t * P.b.re, u * u * P.a.im + 2 * u * t * ctrl.im + t * t * P.b.im); };
  const paths = () => [
    { label: P.given.label, path: P.given.path, a: P.given.a, b: P.given.b, color: '--input' },
    { label: 'the straight segment', path: segPath(P.a, P.b), a: 0, b: 1, color: '--cart' },
    { label: 'your path', path: bez, a: 0, b: 1, color: '--seam' },
  ];
  let R = [];
  const exact = cx.sub(P.F(P.b), P.F(P.a));
  left.addLayer((c, p) => {
    for (const q of R) { for (let k = 0; k < q.r.zs.length - 1; k += 1) drawSegment(c, p, q.r.zs[k], q.r.zs[k + 1], { color: q.color, width: 2.5, obstacle: false }); notePath(p, q.r.zs); }
    drawDot(c, p, P.a, { color: '--text', radius: 5, label: 'start 0' });
    drawDot(c, p, P.b, { color: '--text', radius: 5, label: 'end 2 + 4i' });
  });
  left.addPoint({ id: 'bend', z: ctrl, color: '--seam', label: 'bend', name: 'bend your path', step: 0.1, onDrag: (nz) => { ctrl = { re: nz.re, im: nz.im }; update(); } });
  right.addLayer((c, p) => {
    for (const q of R) { c.save(); c.globalAlpha = 0.85; for (let k = 0; k < q.r.points.length - 1; k++) drawSegment(c, p, q.r.points[k], q.r.points[k + 1], { color: q.color, width: 2, obstacle: false }); c.restore(); notePath(p, q.r.points); }
    drawDot(c, p, C(0), { color: '--text', radius: 4, label: 'start' });
    drawDot(c, p, exact, { color: '--output', radius: 7, label: 'F(end) − F(start)', labelOffset: { dx: 12, dy: 18 } });
  });
  function update() {
    R = paths().map((q) => ({ ...q, r: riemann(P.f, q.path, q.a, q.b, 600) }));
    const mine = R[2].r;
    prose(readout, R.map((q, i) => `${q.label}${i === 2 ? ` (bend at ${fmt(ctrl, 1)})` : ''}: length ${fmtReal(q.r.length, 2)}, integral ${fmt(q.r.total, 2)}`).join('\n') + `\nF(2 + 4i) − F(0) = ${fmt(exact, 2)}`);
    prose(verdict, `Your path: ${fmtReal(mine.length, 1)} long. The given path: ${fmtReal(R[0].r.length, 1)}. Same answer: only the endpoints matter.`);
    verdict.dataset.tone = 'ok';
    try { right.fitTo([...R.flatMap((q) => q.r.points.filter((_, i) => i % 6 === 0)), exact, C(0)], 0.2); } catch { /* keep */ }
    left.requestDraw(); right.requestDraw();
  }
  update();
  return () => { left.destroy(); right.destroy(); };
}
