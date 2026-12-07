// js/viz/balance.js — "balance two errors" (trick 23), the one part of step 4 a MAT 412 student can check:
// E(m) = x/m + m. One error falls as m grows, the other rises; the total is smallest where they are equal, at
// m = √x, and the smallest total is 2√x. That is where the exponent 1/2 comes from. Drawn on log-log axes, where
// x/m and m are straight lines of slope −1 and +1 that cross at √x.
// Contract: mount(host, { ctx, place, preset }) -> unmount ; PRESETS. Owner: UI agent.
import { h, sv, texBlock } from '../core/rich.js';
import { uid, slider, choice, fmtReal, prose } from './kit.js';

export const PRESETS = {
  balance: { x: 1e6 },
  'balance-small': { x: 1e4 },
};

const CSS = `
.balance-chart { display: block; width: 100%; height: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); touch-action: pan-y; cursor: ew-resize; }
.balance-chart .axis { stroke: var(--border-strong); stroke-width: 1; }
.balance-chart .grid { stroke: var(--border); stroke-width: 1; }
.balance-chart .fall { fill: none; stroke: var(--cart); stroke-width: 2; stroke-dasharray: 6 4; }
.balance-chart .rise { fill: none; stroke: var(--polar); stroke-width: 2; stroke-dasharray: 2 4; stroke-linecap: round; }
.balance-chart .sum { fill: none; stroke: var(--output); stroke-width: 3; stroke-linejoin: round; }
.balance-chart .min-line { stroke: var(--text-muted); stroke-width: 1.5; stroke-dasharray: 4 4; }
.balance-chart .min-dot { fill: var(--surface); stroke: var(--text); stroke-width: 2.5; }
.balance-chart .cur-line { stroke: var(--input); stroke-width: 2; }
.balance-chart .cur-dot { fill: var(--input); stroke: var(--surface); stroke-width: 2; }
.balance-chart text { fill: var(--text-muted); font: 12px var(--font-mono); }
.balance-legend { display: flex; flex-wrap: wrap; gap: 0.2rem var(--space-3); margin: 0; padding: 0; list-style: none; font-size: 0.88rem; }
.balance-legend li { display: inline-flex; align-items: center; gap: 0.4rem; }
.balance-legend svg { flex: none; width: 28px; height: 12px; overflow: visible; }
.balance-legend .fall, .balance-legend .rise, .balance-legend .sum { fill: none; }
.balance-legend .fall { stroke: var(--cart); stroke-width: 2; stroke-dasharray: 6 4; }
.balance-legend .rise { stroke: var(--polar); stroke-width: 2; stroke-dasharray: 2 4; stroke-linecap: round; }
.balance-legend .sum { stroke: var(--output); stroke-width: 3; }
.balance-legend .min-dot { fill: var(--surface); stroke: var(--text); stroke-width: 2.5; }
.balance-legend .cur-dot { fill: var(--input); stroke: var(--surface); stroke-width: 2; }
.balance-bars { display: grid; gap: 4px; margin: 0; }
.balance-bar { display: grid; grid-template-columns: 4.2rem minmax(0, 1fr) 5.5rem; gap: var(--space-2); align-items: center; font-size: 0.9rem; }
.balance-bar > span:first-child { font-weight: 600; }
.balance-bar > span:last-child { font-family: var(--font-mono); text-align: right; font-variant-numeric: tabular-nums; }
.balance-bar i { display: block; height: 0.7rem; border-radius: 999px; background: var(--tone); min-width: 2px; }
.balance-bar[data-k="fall"] { --tone: var(--cart); } .balance-bar[data-k="rise"] { --tone: var(--polar); } .balance-bar[data-k="sum"] { --tone: var(--output); }
`;
function ensureCss() {
  if (document.head.querySelector('style[data-for="viz-balance"]')) return;
  const st = document.createElement('style');
  st.setAttribute('data-for', 'viz-balance');
  st.textContent = CSS;
  document.head.appendChild(st);
}
const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = (k) => (k === 0 ? '1' : k === 1 ? '10' : `10${String(k).split('').map((d) => SUPD[d]).join('')}`);
const big = (v) => (v >= 1e5 ? Math.round(v).toLocaleString('en-US') : fmtReal(v, v < 100 ? 2 : 0));

export function mount(host, { preset } = {}) {
  ensureCss();
  const P = PRESETS[preset] || PRESETS.balance;
  const id = uid('balance');
  let X = P.x;                    // the size x of the problem
  let u = 0.3;                    // m = x^u, 0.1 ≤ u ≤ 0.9 (the slider works on the exponent)
  const root = h('div', { class: 'viz balance', id, 'data-preset': preset || 'balance' });
  host.append(root);
  const W = Math.max(320, Math.min(720, Math.round(host.clientWidth || 640)));
  const H = W < 500 ? 240 : 290, L = 46, R = 14, TOP = 14, BOT = 34;
  const chart = sv('svg', { class: 'balance-chart', id: `${id}-chart`, viewBox: `0 0 ${W} ${H}`, role: 'img' });
  const verdict = h('div', { class: 'viz-verdict', id: `${id}-verdict`, role: 'status' });
  const bars = h('div', { class: 'balance-bars', id: `${id}-bars`, 'aria-hidden': 'true' });
  const readout = h('div', { class: 'readout', id: `${id}-readout` });
  const sM = slider({ id: `${id}-m`, label: 'm (where you cut)', min: 0.1, max: 0.9, step: 0.005, value: u, tone: 'input', format: () => '', onInput: (v) => { u = v; update(); } });
  const pick = choice({ id: `${id}-x`, label: 'The size x', value: String(Math.round(Math.log10(X))), onChange: (k) => { X = Math.pow(10, Number(k)); frame(); update(); },
    options: [4, 6, 8].map((k) => ({ id: String(k), label: `x = ${pow10(k)}` })) });
  const toMin = h('button', { type: 'button', class: 'btn', id: `${id}-min` }, 'Balance them');
  toMin.addEventListener('click', () => { u = 0.5; sM.set(u); update(); });
  const key = (cls, word, shape = 'line') => h('li', null, sv('svg', { viewBox: '0 0 28 12', 'aria-hidden': 'true', focusable: 'false' }, shape === 'dot' ? sv('circle', { class: cls, cx: 14, cy: 6, r: 5 }) : sv('path', { class: cls, d: 'M1 6H27' })), word);
  const legend = h('ul', { class: 'balance-legend', id: `${id}-legend` }, key('fall', 'x/m falls (m runs left to right)'), key('rise', 'm rises'), key('sum', 'their sum x/m + m'), key('min-dot', 'least sum: 2√x, at m = √x', 'dot'), key('cur-dot', 'your m', 'dot'));
  root.append(texBlock(String.raw`E(m) = \frac{x}{m} + m \;\ge\; 2\sqrt{x},\qquad \text{equal at } m = \sqrt{x}`), chart, legend, verdict,
    h('div', { class: 'viz-controls' }, pick.el, toMin), sM.el, bars, readout,
    prose(h('p', { class: 'viz-caption' }), 'x/m is the error that falls as m grows; m is the error that rises. Both axes are logarithmic, so the two errors are straight lines and they cross at m = √x. Left of the crossing x/m is the larger error, right of it m is; the sum is smallest where neither wins. The write-ups list more error terms; this pair is the one that sets the exponent 1/2.'));

  const g = sv('g');
  chart.append(g);
  let lx = 0;      // log10 x
  const px = (lm) => L + ((W - L - R) * lm) / lx;                       // log10 m in [0, lx]
  const py = (lv) => H - BOT - ((H - TOP - BOT) * lv) / (lx + 0.35);    // log10 value in [0, lx + 0.35]
  const E = (m) => X / m + m;
  function frame() {
    lx = Math.log10(X);
    g.replaceChildren();
    for (let k = 0; k <= lx; k += lx > 6 ? 2 : 1) {
      g.append(sv('line', { class: k === 0 ? 'axis' : 'grid', x1: L, x2: W - R, y1: py(k), y2: py(k) }), sv('text', { x: L - 6, y: py(k) + 4, 'text-anchor': 'end' }, pow10(k)));
      g.append(sv('text', { x: px(k), y: H - 12, 'text-anchor': k === 0 ? 'start' : k >= lx ? 'end' : 'middle' }, k === 0 ? (W < 500 ? '1' : 'm = 1') : pow10(k)));
    }
    g.append(sv('line', { class: 'axis', x1: L, x2: L, y1: TOP, y2: H - BOT }));
    let d = '';
    for (let i = 0; i <= 200; i++) { const lm = (lx * i) / 200; d += `${i ? 'L' : 'M'}${px(lm).toFixed(1)} ${py(Math.log10(E(Math.pow(10, lm)))).toFixed(1)}`; }
    g.append(sv('path', { class: 'fall', d: `M${px(0)} ${py(lx)}L${px(lx)} ${py(0)}` }), sv('path', { class: 'rise', d: `M${px(0)} ${py(0)}L${px(lx)} ${py(lx)}` }), sv('path', { class: 'sum', d }));
    const half = lx / 2, lmin = Math.log10(2) + half;
    g.append(sv('line', { class: 'min-line', x1: px(half), x2: px(half), y1: py(lmin), y2: H - BOT }), sv('circle', { class: 'min-dot', cx: px(half), cy: py(lmin), r: 6 }));
    g.append(cur, dot);
  }
  const cur = sv('line', { class: 'cur-line', y2: H - BOT });
  const dot = sv('circle', { class: 'cur-dot', r: 7 });
  const bar = (k, name) => { const fill = h('i'); const val = h('span'); bars.append(h('div', { class: 'balance-bar', 'data-k': k }, h('span', null, name), h('span', null, fill), val)); return { fill, val }; };
  const bFall = bar('fall', 'x/m'), bRise = bar('rise', 'm'), bSum = bar('sum', 'sum');
  function update() {
    const m = Math.pow(X, u);
    const a = X / m, total = a + m, least = 2 * Math.sqrt(X);
    const lm = Math.log10(m);
    cur.setAttribute('x1', px(lm)); cur.setAttribute('x2', px(lm)); cur.setAttribute('y1', py(Math.log10(total)));
    dot.setAttribute('cx', px(lm)); dot.setAttribute('cy', py(Math.log10(total)));
    sM.input.setAttribute('aria-valuetext', `m = ${big(m)}`);
    sM.el.querySelector('output').textContent = `m = ${big(m)}`;
    const top = Math.max(a, m, total);
    for (const [b, v] of [[bFall, a], [bRise, m], [bSum, total]]) { b.fill.style.width = `${Math.max(0.5, (100 * v) / top)}%`; b.val.textContent = big(v); }
    prose(readout, [`x = ${big(X)}    m = ${big(m)} = x^(${u.toFixed(2)})`, `x/m = ${big(a)}    m = ${big(m)}    sum = ${big(total)}`, `least possible: 2√x = ${big(least)}    you are at ${fmtReal(total / least, 2)} times the least`].join('\n'));
    const ratio = total / least;
    if (ratio < 1.01) { prose(verdict, `Balanced: x/m = m = √x = ${big(Math.sqrt(X))}. The sum is 2√x = ${big(least)}, a power x^(1/2). This is the 1/2 of the critical line.`); verdict.dataset.tone = 'ok'; }
    else if (a > m) { prose(verdict, `m is too small: x/m = ${big(a)} is the larger error. The sum is ${fmtReal(ratio, 2)} times the least. Slide m up.`); verdict.dataset.tone = 'warn'; }
    else { prose(verdict, `m is too large: m = ${big(m)} is the larger error. The sum is ${fmtReal(ratio, 2)} times the least. Slide m down.`); verdict.dataset.tone = 'warn'; }
    chart.setAttribute('aria-label', `Graph of x over m, of m, and of their sum, on logarithmic axes, for x = ${big(X)}. The sum is smallest at m = square root of x. Now m = ${big(m)} and the sum is ${big(total)}.`);
  }
  // drag on the chart to move m
  const scrub = (e) => {
    const r = chart.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    u = Math.max(0.1, Math.min(0.9, (x - L) / (W - L - R)));
    sM.set(u);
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
  frame();
  update();
  return () => { root.remove(); };
}
