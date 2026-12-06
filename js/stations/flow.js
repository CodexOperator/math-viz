// js/stations/flow.js — station "The Function as a Fluid".
//
// One window on the plane, two pictures of the same function laid over each other:
//   colour   the domain colouring of f (the house colours of js/core/domaincolor.js), and
//   flow     particles carried by a field made from f: the Polya field conj f(z), the flow z' = f(z), or the Newton
//            flow z' = -f(z)/f'(z).
// A probe can be dragged; the readout gives f at the probe and the integral of f around a loop centred on it, and with
// sound on the probe sings toneOf(f(z)) (js/core/sound.js).
//
// Two renderers draw the same window:
//   rich      js/gpu/view.js: full-resolution colouring and 40,000 to 300,000 particles on the GPU (WebGPU, else
//             WebGL2). Used while "Rich graphics" is on in the header and the browser has a GPU path.
//   standard  the CPU: js/core/domaincolor.js for the colour and a few thousand particles on a 2D canvas.
// The header switch swaps them live. If the GPU fails or is lost the station falls back to the CPU renderer, so there is
// always a picture.
//
// Routes: #flow, and #flow-<id> to open on a function (sq, recip, exp, sin, mobius, lorentz, zeta). zeta is offered in
// the Riemann focus, with the critical line and the first zeros marked.
import { h, addStyle } from '../core/rich.js';
import { cssVar, onThemeChange, prefersReducedMotion } from '../core/theme.js';
import { fmtCart, fmtNum } from '../core/complex.js';
import { compile, ParseError } from '../core/parse.js';
import { createDomainColoring, colorXY } from '../core/domaincolor.js';
import { richActive, onRenderModeChange, setRenderMode, gpuSupport } from '../core/render-mode.js';
import { isSoundOn, onSoundChange, cue, voice, toneOf } from '../core/sound.js';
import { zeta, ZEROS } from '../viz/zeta-lib.js';
import { compileExpr } from '../gpu/expr.js';
import { fieldValue, typicalSpeed } from '../gpu/view.js';
import { getBackend, pixelSize } from '../gpu/device.js';

const TAU = 2 * Math.PI;
const I = (im) => ({ re: 0, im });
const R = (re) => ({ re, im: 0 });

export const FLOW_FUNCTIONS = Object.freeze([
  { id: 'sq', label: 'z²', src: 'z^2', half: 2.2, zeros: [R(0)], poles: [],
    note: 'One zero at 0, counted twice: every colour meets there twice around. No poles, so every loop collects 0.' },
  { id: 'recip', label: '1/z', src: '1/z', half: 2.2, zeros: [], poles: [R(0)],
    note: 'One pole at 0: the colours run the other way round it. A loop around 0 collects 2πi × 1; a loop that misses it collects 0.' },
  { id: 'exp', label: 'e^z', src: 'exp(z)', half: 4.2, zeros: [], poles: [],
    note: 'No zeros and no poles. The colours repeat every 2πi up the plane, and the picture brightens to the right.' },
  { id: 'sin', label: 'sin z', src: 'sin(z)', half: 4.6, zeros: [-3, -2, -1, 0, 1, 2, 3].map((k) => R(k * Math.PI)), poles: [],
    note: 'Zeros at the whole multiples of π, all on the real axis. Away from the axis sin z grows like e^|y|/2.' },
  { id: 'mobius', label: '(z − 1)/(z + 1)', src: '(z - 1)/(z + 1)', half: 3.2, zeros: [R(1)], poles: [R(-1)],
    note: 'A zero at 1 and a pole at −1. The residue at −1 is −2, so a loop around −1 collects 2πi × (−2).' },
  { id: 'lorentz', label: '1/(z² + 1)', src: '1/(z^2 + 1)', half: 2.6, zeros: [], poles: [I(1), I(-1)],
    note: 'Poles at i and −i with residues 1/(2i) and −1/(2i). A loop around one collects ±π; a loop around both collects 0.' },
  { id: 'zeta', label: 'ζ(s)', src: 'zeta(z)', half: 9, center: { re: 0.5, im: 18 }, zeros: [], poles: [R(1)], rh: true,
    note: 'The dashed line is Re s = 1/2. Every ring on it is a zero of ζ. The Riemann Hypothesis says no zero of the strip lies off that line. s = 1 is the one pole. The rich picture computes ζ in single precision and is good to about four digits up to |Im s| = 60; far beyond that it drifts.' },
]);

const FIELDS = Object.freeze([
  { id: 'polya', label: 'Pólya field', math: 'conj f(z)',
    line: 'Pólya field: the arrow at z is the mirror image of f(z). Around a loop, how far the flow carries you along it, plus i times how much flows out through it, is ∮ f dz. Where f is analytic the flow neither swirls nor piles up, so only poles make a loop collect anything.' },
  { id: 'flow', label: 'Flow', math: 'z′ = f(z)',
    line: 'Flow z′ = f(z): every particle moves with velocity f(z). The zeros of f are the points where the flow stands still.' },
  { id: 'newton', label: 'Newton flow', math: 'z′ = −f/f′',
    line: 'Newton flow z′ = −f(z)/f′(z): every particle keeps one colour (one angle of f) and slides towards the dark, into a zero. Poles push particles away.' },
]);
const COLOUR_LINE = 'Colour is the angle of f(z), brightness is its size. A zero is a dark point where every colour meets; a pole is a bright point where the colours run the other way round.';

const CSS = `
.flow-stage { display: grid; gap: var(--space-3); }
.flow-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.flow-row .kicker { margin-right: var(--space-1); }
.flow-wrap { position: relative; width: 100%; aspect-ratio: 16 / 10; max-height: 76vh; overflow: hidden; border: 1px solid var(--border-strong); border-radius: var(--radius); background: var(--bg); touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.flow-wrap.is-dragging { cursor: grabbing; }
.flow-wrap:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.flow-wrap canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.flow-wrap .flow-overlay { pointer-events: none; }
.flow-badge { position: absolute; left: 0.5rem; bottom: 0.5rem; max-width: calc(100% - 1rem); padding: 0.15rem 0.55rem; border-radius: 999px; background: color-mix(in srgb, var(--surface) 82%, transparent); color: var(--text); font-size: 0.78rem; font-weight: 600; pointer-events: none; }
.flow-zoom { position: absolute; top: 0.5rem; right: 0.5rem; display: flex; gap: 0.35rem; }
.flow-zoom button { min-width: var(--tap); min-height: var(--tap); padding: 0 0.6rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: color-mix(in srgb, var(--surface) 88%, transparent); color: var(--text); font: inherit; font-weight: 700; cursor: pointer; touch-action: manipulation; }
.flow-zoom button:hover { background: var(--surface-2); }
.flow-custom { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.flow-custom input { flex: 1 1 12rem; min-width: 0; max-width: 24rem; min-height: var(--tap); padding: 0 0.7rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: 1rem var(--font-mono); }
.flow-error { margin: 0; color: var(--danger); font-size: 0.92rem; }
.flow-readout { display: grid; gap: 0.15rem; }
.flow-lines { display: grid; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.flow-lines li { padding-left: 0.8rem; border-left: 3px solid var(--border-strong); max-width: 78ch; }
.flow-lines li[data-kind="colour"] { border-left-color: var(--output); }
.flow-lines li[data-kind="field"] { border-left-color: var(--cart); }
.flow-lines li[data-kind="fn"] { border-left-color: var(--polar); }
.flow-hint { margin: 0; color: var(--text-muted); font-size: 0.9rem; }
.flow-range { display: inline-flex; align-items: center; gap: var(--space-2); min-height: var(--tap); color: var(--text-muted); font-size: 0.9rem; font-weight: 600; }
.flow-range input { width: 8rem; height: var(--tap); margin: 0; }
@media (max-width: 34.99rem) {
  .flow-wrap { aspect-ratio: 1 / 1; max-height: 68vh; }
  .flow-row .seg { width: 100%; }
}
`;

function rgbOf(token, fallback) {
  const s = String(cssVar(token) || '').trim();
  const m = /^#([0-9a-f]{6})$/i.exec(s) || (/^#([0-9a-f]{3})$/i.test(s) ? [null, s.slice(1).replace(/./g, '$&$&')] : null);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const css255 = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const finite = (w) => !!w && Number.isFinite(w.re) && Number.isFinite(w.im);

function niceStep(span) {
  const raw = span / 5;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** The integral of f once counter-clockwise around the circle |z - c| = r (trapezoid rule, exact enough to read). */
export function loopIntegral(f, c, r, n = 480) {
  let re = 0;
  let im = 0;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n * TAU;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const w = f({ re: c.re + r * ct, im: c.im + r * st });
    if (!finite(w)) return null;
    // dz = i r e^(it) dt
    const dre = -r * st;
    const dim = r * ct;
    re += w.re * dre - w.im * dim;
    im += w.re * dim + w.im * dre;
  }
  return { re: re * TAU / n, im: im * TAU / n };
}

export function mount(el, ctx) {
  const off = [];
  off.push(addStyle('flow', CSS));
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); off.push(() => target.removeEventListener(type, fn, opts)); };
  const reduced = () => { try { return prefersReducedMotion(); } catch { return false; } };
  const isRh = ctx && ctx.focus === 'rh';
  const fns = FLOW_FUNCTIONS.filter((f) => !f.rh || isRh);
  const token = ctx && ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token).toLowerCase() : '';
  const first = FLOW_FUNCTIONS.find((f) => f.id === token) || (isRh ? FLOW_FUNCTIONS.find((f) => f.id === 'zeta') : fns.find((f) => f.id === 'lorentz'));
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } })();

  const state = {
    fn: first,                       // a FLOW_FUNCTIONS entry, or { id: 'custom', label, src, zeros: [], poles: [] }
    layers: 'both',                  // 'colour' | 'flow' | 'both'
    field: 'polya',
    colorBy: 'speed',
    density: 1,                      // 0 fewer, 1 normal, 2 many
    playing: !reduced(),
    view: { cx: 0, cy: 0, hy: 2 },   // the centre and the half-height of the window, in units of z
    probe: { re: 0.6, im: 0.5 },
    loopR: 0.5,                      // as a fraction of the half-height
  };
  let compiled = null;               // compileExpr(state.fn.src): the shaders and the same steps in JS
  let cpuF = null;                   // f on the CPU, double precision
  let unmounted = false;

  // ----- the page ---------------------------------------------------------------------------------------------
  const chipRow = h('div', { class: 'flow-row', role: 'group', 'aria-label': 'Function' });
  const customInput = h('input', { type: 'text', id: 'flow-custom-input', value: 'z^3 - 1', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Your own f(z)' });
  const customBtn = h('button', { type: 'button', class: 'btn', id: 'flow-custom-draw' }, 'Draw it');
  const customErr = h('p', { class: 'flow-error', id: 'flow-custom-error', role: 'alert', hidden: '' });
  const customRow = h('div', { class: 'flow-custom' }, h('label', { class: 'kicker', for: 'flow-custom-input' }, 'Your own f(z) ='), customInput, customBtn);

  const wrap = h('div', { class: 'flow-wrap', id: 'flow-wrap', tabindex: '0', role: 'application', 'aria-roledescription': 'picture of a function',
    'aria-label': 'The function as colour and as a flow. Drag to move the window, pinch or use plus and minus to zoom, arrow keys move the probe.' });
  const overlay = h('canvas', { class: 'flow-overlay', 'aria-hidden': 'true' });
  const badge = h('span', { class: 'flow-badge', id: 'flow-badge' }, '');
  const zoomBox = h('div', { class: 'flow-zoom' },
    h('button', { type: 'button', id: 'flow-zoom-in', 'aria-label': 'Zoom in' }, '+'),
    h('button', { type: 'button', id: 'flow-zoom-out', 'aria-label': 'Zoom out' }, '−'),
    h('button', { type: 'button', id: 'flow-reset', 'aria-label': 'Reset the window' }, 'Reset'));
  wrap.append(overlay, badge, zoomBox);

  const seg = (id, label, items, get, set) => {
    const box = h('div', { class: 'seg', role: 'group', 'aria-label': label, id });
    const sync = () => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(get()))); };
    for (const [v, text, title] of items) {
      const b = h('button', { type: 'button', 'data-v': v, title: title || null, id: `${id}-${v}` }, text);
      listen(b, 'click', () => { if (String(get()) !== String(v)) { set(v); sync(); } });
      box.append(b);
    }
    sync();
    return { box, sync };
  };
  const layerSeg = seg('flow-layers', 'What to draw', [['colour', 'Colour'], ['flow', 'Flow'], ['both', 'Both']], () => state.layers, (v) => { state.layers = v; cue('step'); applyOptions(); explain(); });
  const fieldSeg = seg('flow-field', 'Which flow', FIELDS.map((f) => [f.id, f.label, f.math]), () => state.field, (v) => { state.field = v; cue('flip'); applyOptions(); explain(); });
  const colorSeg = seg('flow-colorby', 'Colour the particles by', [['speed', 'Speed'], ['arg', 'Direction']], () => state.colorBy, (v) => { state.colorBy = v; cue('tick'); applyOptions(); });
  const densitySeg = seg('flow-density', 'How many particles', [['0', 'Fewer'], ['1', 'Normal'], ['2', 'Many']], () => state.density, (v) => { state.density = +v; cue('tick'); applyOptions(); });
  const playBtn = h('button', { type: 'button', class: 'btn', id: 'flow-play', 'aria-pressed': 'false' }, 'Pause');
  const loopRange = h('input', { type: 'range', id: 'flow-loop', min: '0.08', max: '0.95', step: '0.01', value: String(state.loopR) });
  const richBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'flow-rich-on', hidden: '' }, 'Turn on rich graphics');

  const outZ = h('div', { id: 'flow-out-z' });
  const outLoop = h('div', { id: 'flow-out-loop' });
  const readout = h('div', { class: 'readout flow-readout', id: 'flow-readout' }, outZ, outLoop);
  const lineColour = h('li', { 'data-kind': 'colour', id: 'flow-line-colour' });
  const lineField = h('li', { 'data-kind': 'field', id: 'flow-line-field' });
  const lineFn = h('li', { 'data-kind': 'fn', id: 'flow-line-fn' });
  const modeHint = h('p', { class: 'flow-hint', id: 'flow-mode-hint' });

  el.append(
    h('header', { class: 'station-header' },
      h('h1', null, 'The Function as a Fluid'),
      h('p', { class: 'station-lede' }, 'Paint a function with colour, then let it move things. The same zeros and poles show up in both pictures. Drag the window, pinch to zoom, and drag the probe to read f and the integral of f around a loop.')),
    h('section', { class: 'panel flow-stage', 'aria-label': 'The picture' },
      chipRow, customRow, customErr, wrap,
      h('div', { class: 'flow-row' }, h('span', { class: 'kicker' }, 'Draw'), layerSeg.box, playBtn),
      h('div', { class: 'flow-row' }, h('span', { class: 'kicker' }, 'Flow'), fieldSeg.box),
      h('div', { class: 'flow-row' }, h('span', { class: 'kicker' }, 'Particles'), colorSeg.box, densitySeg.box),
      h('div', { class: 'flow-row' }, h('label', { class: 'flow-range', for: 'flow-loop' }, 'Loop size', loopRange)),
      readout,
      h('div', { class: 'flow-row' }, modeHint, richBtn)),
    h('section', { class: 'panel', 'aria-label': 'What the picture means' },
      h('h2', { class: 'panel-title' }, 'What you are looking at'),
      h('ul', { class: 'flow-lines' }, lineColour, lineField, lineFn)));

  const chips = new Map();
  for (const f of fns) {
    const b = h('button', { type: 'button', class: 'chip', id: `flow-fn-${f.id}`, 'aria-pressed': 'false' }, f.label);
    listen(b, 'click', () => { if (state.fn !== f) { cue('step'); setFn(f, true); } });
    chips.set(f.id, b);
    chipRow.append(b);
  }

  // ----- the window -------------------------------------------------------------------------------------------
  let cssW = 1;
  let cssH = 1;
  const aspect = () => cssW / Math.max(1, cssH);
  const win = () => ({ cx: state.view.cx, cy: state.view.cy, hx: state.view.hy * aspect(), hy: state.view.hy });
  const toPx = (z) => ({ x: (z.re - state.view.cx) / state.view.hy * (cssH / 2) + cssW / 2, y: cssH / 2 - (z.im - state.view.cy) / state.view.hy * (cssH / 2) });
  const toZ = (x, y) => ({ re: state.view.cx + (x - cssW / 2) / (cssH / 2) * state.view.hy, im: state.view.cy - (y - cssH / 2) / (cssH / 2) * state.view.hy });
  const homeView = (f) => ({ cx: f.center ? f.center.re : 0, cy: f.center ? f.center.im : 0, hy: f.half || 2.5 });
  const clampView = () => {
    const v = state.view;
    v.hy = Math.min(200, Math.max(2e-3, v.hy));
    v.cx = Math.min(500, Math.max(-500, v.cx));
    v.cy = Math.min(500, Math.max(-500, v.cy));
  };
  function zoomAt(factor, x = cssW / 2, y = cssH / 2) {
    const before = toZ(x, y);
    state.view.hy *= factor;
    clampView();
    const after = toZ(x, y);
    state.view.cx += before.re - after.re;
    state.view.cy += before.im - after.im;
    clampView();
    viewChanged();
  }

  // ----- the renderers ----------------------------------------------------------------------------------------
  // Both have: canvasEls, resize(), setFunction(), options(), viewChanged(), frame(time, dt), destroy(), label().
  let stage = null;
  let stageToken = 0;
  let gpuFailures = 0;
  const colours = () => {
    const bg = rgbOf('--bg', [0.05, 0.07, 0.11]);
    const dark = lum(bg) < 0.4;
    const overColour = state.layers === 'both';
    // On a dark page (or over the dimmed colouring of a dark page) the particles are light; on paper they are ink.
    const light = dark;
    return {
      bg, dark,
      slow: light ? [0.42, 0.62, 1.0] : rgbOf('--cart', [0.04, 0.39, 0.68]),
      fast: light ? [1.0, 0.97, 0.88] : (overColour ? [0.1, 0.16, 0.34] : rgbOf('--text', [0.1, 0.13, 0.19])),
    };
  };
  const COUNTS = coarse ? [40000, 100000, 200000] : [40000, 120000, 300000];
  const CPU_COUNTS = coarse ? [700, 1600, 3000] : [1200, 3000, 6000];

  async function makeGpuStage() {
    const { createFieldView } = await import('../gpu/view.js');
    const canvas = h('canvas', { class: 'flow-gpu', 'aria-hidden': 'true' });
    const mine = { dead: false };
    const view = await createFieldView(canvas, { flow: true, maxCount: COUNTS[2], onLost: () => { if (!mine.dead) { mine.dead = true; gpuFailures += 1; rebuild(); } } });
    if (!view) return null;
    let fnToken = 0;
    return {
      kind: view.kind,
      els: [canvas],
      resize() {
        const s = pixelSize(cssW, cssH, coarse ? 1.5e6 : 2.6e6);
        if (canvas.width !== s.w) canvas.width = s.w;
        if (canvas.height !== s.h) canvas.height = s.h;
      },
      async setFunction() {
        const t = ++fnToken;
        const c = compiled;
        try {
          await view.setFunction(c);
        } catch (err) {
          if (t !== fnToken || mine.dead || unmounted) return;
          console.warn('[mv] the GPU would not draw this function; using the CPU for it.', err && err.message ? err.message : err);
          mine.dead = true;
          gpuFailures = 99;          // stay on the CPU for this visit of the station
          rebuild();
        }
      },
      options() {
        const c = colours();
        const dpr = canvas.width / Math.max(1, cssW);
        view.set({
          rings: true, contour: state.layers === 'flow' ? 0 : 0.9, aa: true,
          colorOn: state.layers !== 'flow', dim: state.layers === 'both' ? 0.55 : 0, flowOn: state.layers !== 'colour',
          field: state.field, colorBy: state.colorBy, count: COUNTS[state.density],
          width: Math.max(1.2, 1.25 * dpr), alpha: 1, coverage: (state.layers === 'both' ? 1.05 : 1.2) * (c.dark ? 1 : 0.75), speed: 0.3, trail: 0.8, life: 5,
          bg: c.bg, slow: c.slow, fast: c.fast,
        });
      },
      viewChanged() {},
      frame(time, dt) {
        view.setView(win());
        return view.render(time, dt);
      },
      label: () => `Rich · ${view.kind === 'webgpu' ? 'WebGPU' : 'WebGL2'} · ${state.layers === 'colour' ? 'live colour' : `${COUNTS[state.density].toLocaleString('en-US')} particles`}`,
      destroy() { mine.dead = true; view.destroy(); canvas.remove(); },
    };
  }

  function makeCpuStage() {
    const colour = h('canvas', { class: 'flow-cpu-colour', 'aria-hidden': 'true' });
    const dots = h('canvas', { class: 'flow-cpu-dots', 'aria-hidden': 'true' });
    const dctx = dots.getContext('2d');
    let dc = null;
    let parts = null;          // Float64Array: x, y, age, life per particle
    let ref = 1;
    let refKey = '';
    let dpr = 1;
    const heavy = () => state.fn.id === 'zeta';
    const tmp = [0, 0, 0];
    function seed(i) {
      const w = win();
      parts[i * 4] = w.cx + (Math.random() * 2 - 1) * w.hx * 1.04;
      parts[i * 4 + 1] = w.cy + (Math.random() * 2 - 1) * w.hy * 1.04;
      parts[i * 4 + 2] = 0;
      parts[i * 4 + 3] = 5 * (0.35 + 0.9 * Math.random());
    }
    function ensureParts() {
      const n = CPU_COUNTS[state.density] >> (heavy() ? 1 : 0);
      if (parts && parts.length === n * 4) return n;
      parts = new Float64Array(n * 4);
      for (let i = 0; i < n; i++) { seed(i); parts[i * 4 + 2] = Math.random() * parts[i * 4 + 3]; }
      return n;
    }
    const paintColour = (mode) => {
      if (!dc) return;
      const w = win();
      dc.setView({ xRange: [w.cx - w.hx, w.cx + w.hx], yRange: [w.cy - w.hy, w.cy + w.hy] });
      dc.render(mode);
    };
    return {
      kind: 'cpu',
      els: [colour, dots],
      resize() {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        const cw = Math.max(1, Math.round(cssW * Math.min(dpr, 1.5)));
        const ch = Math.max(1, Math.round(cssH * Math.min(dpr, 1.5)));
        if (colour.width !== cw) colour.width = cw;
        if (colour.height !== ch) colour.height = ch;
        const dw = Math.max(1, Math.round(cssW * dpr));
        const dh = Math.max(1, Math.round(cssH * dpr));
        if (dots.width !== dw) dots.width = dw;
        if (dots.height !== dh) dots.height = dh;
        paintColour('drag');
      },
      setFunction() {
        if (dc) dc.destroy();
        // zeta costs dozens of terms a pixel: a coarser picture keeps the page responsive.
        dc = createDomainColoring(colour, { f: cpuF, maxPixels: heavy() ? { idle: 1.6e5, drag: 1.2e4 } : { idle: 7e5, drag: 6e4 } });
        parts = null;
        refKey = '';
        dctx.clearRect(0, 0, dots.width, dots.height);
        paintColour('drag');
      },
      options() {
        colour.style.display = state.layers === 'flow' ? 'none' : '';
        colour.style.opacity = state.layers === 'both' ? '0.45' : '1';
        dots.style.display = state.layers === 'colour' ? 'none' : '';
        parts = parts && parts.length === (CPU_COUNTS[state.density] >> (heavy() ? 1 : 0)) * 4 ? parts : null;
        refKey = '';
        dctx.clearRect(0, 0, dots.width, dots.height);
      },
      viewChanged() {
        dctx.clearRect(0, 0, dots.width, dots.height);
        paintColour('drag');
      },
      frame(time, dt) {
        if (state.layers === 'colour' || dt <= 0) return true;
        const n = ensureParts();
        const w = win();
        const key = `${state.field}|${w.cx.toFixed(3)}|${w.cy.toFixed(3)}|${w.hy.toPrecision(3)}`;
        if (key !== refKey) { refKey = key; try { ref = typicalSpeed(compiled, state.field, w); } catch { ref = 1; } }
        const c = colours();
        const W = dots.width;
        const H = dots.height;
        // fade what is there
        dctx.globalCompositeOperation = 'destination-out';
        dctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, 1 - Math.exp(-dt / 0.9)).toFixed(3)})`;
        dctx.fillRect(0, 0, W, H);
        dctx.globalCompositeOperation = 'source-over';
        dctx.lineCap = 'round';
        dctx.lineWidth = Math.max(1, 1.1 * dpr);
        const B = 8;
        const buckets = Array.from({ length: B }, () => []);
        const adv = w.hx * 0.3 * dt;
        const hstep = w.hx * 2e-3;
        const sx = W / (2 * w.hx);
        const sy = H / (2 * w.hy);
        const z = { re: 0, im: 0 };
        for (let i = 0; i < n; i++) {
          const o = i * 4;
          z.re = parts[o];
          z.im = parts[o + 1];
          let v = null;
          try { v = fieldValue(compiled, state.field, z, hstep); } catch { v = null; }
          const sp = v ? Math.hypot(v.re, v.im) : NaN;
          if (!(parts[o + 2] < parts[o + 3]) || !Number.isFinite(sp) || Math.abs(z.re - w.cx) > w.hx * 1.06 || Math.abs(z.im - w.cy) > w.hy * 1.06) { seed(i); continue; }
          const s = sp / (sp + ref);
          const k = sp > 0 ? Math.sqrt(s) * adv / sp : 0;
          const nx = z.re + v.re * k;
          const ny = z.im + v.im * k;
          parts[o] = nx;
          parts[o + 1] = ny;
          parts[o + 2] += dt;
          const b = state.colorBy === 'arg' ? Math.min(B - 1, Math.floor(((Math.atan2(v.im, v.re) / TAU + 1) % 1) * B)) : Math.min(B - 1, Math.floor(s * B));
          buckets[b].push((z.re - w.cx + w.hx) * sx, (w.cy + w.hy - z.im) * sy, (nx - w.cx + w.hx) * sx, (w.cy + w.hy - ny) * sy);
        }
        for (let b = 0; b < B; b++) {
          const list = buckets[b];
          if (!list.length) continue;
          if (state.colorBy === 'arg') {
            const a = (b + 0.5) / B * TAU;
            colorXY(Math.cos(a), Math.sin(a), tmp, false);
            dctx.strokeStyle = `rgba(${tmp[0]},${tmp[1]},${tmp[2]},0.75)`;
          } else {
            const t = Math.min(1, Math.max(0, ((b + 0.5) / B - 0.05) / 0.8));
            dctx.strokeStyle = css255(mix3(c.slow, c.fast, t), 0.3 + 0.45 * Math.sqrt((b + 0.5) / B));
          }
          dctx.beginPath();
          for (let q = 0; q < list.length; q += 4) { dctx.moveTo(list[q], list[q + 1]); dctx.lineTo(list[q + 2], list[q + 3]); }
          dctx.stroke();
        }
        return true;
      },
      label: () => `Standard · ${state.layers === 'colour' ? 'colour on the CPU' : `${(CPU_COUNTS[state.density] >> (heavy() ? 1 : 0)).toLocaleString('en-US')} particles on the CPU`}`,
      destroy() { if (dc) dc.destroy(); colour.remove(); dots.remove(); },
    };
  }

  async function rebuild() {
    const token = ++stageToken;
    let next = null;
    let gpu = false;
    if (richActive() && gpuFailures < 5) {
      try { gpu = !!(await getBackend()); } catch { gpu = false; }
      if (token !== stageToken || unmounted) return;
      if (gpu) {
        for (let attempt = 0; attempt < 2 && !next; attempt++) {
          try { next = await makeGpuStage(); } catch (err) { console.warn('[mv] the GPU picture did not start.', err && err.message ? err.message : err); next = null; }
          if (token !== stageToken || unmounted) { if (next) next.destroy(); return; }
        }
        if (!next) gpuFailures += 1;
      }
    }
    if (!next) next = makeCpuStage();
    if (token !== stageToken || unmounted) { next.destroy(); return; }
    if (stage) stage.destroy();
    stage = next;
    for (const c of stage.els) wrap.insertBefore(c, overlay);
    wrap.dataset.renderer = stage.kind;
    stage.resize();
    stage.options();
    stage.setFunction();
    dirty = true;
    syncHint();
  }

  function syncHint() {
    if (!stage) return;
    badge.textContent = stage.label();
    const rich = stage.kind !== 'cpu';
    richBtn.hidden = true;
    if (rich) {
      modeHint.textContent = 'Rich graphics are on: the colour and every particle are computed on the graphics card.';
    } else if (richActive()) {
      modeHint.textContent = 'Rich graphics are on, but the graphics card did not start, so this is the lighter picture drawn on the CPU.';
    } else {
      modeHint.textContent = 'This is the lighter picture, drawn on the CPU.';
      gpuSupport().then((s) => {
        if (unmounted || richActive()) return;
        if (s.webgpu || s.webgl2) { modeHint.textContent = 'This is the lighter picture, drawn on the CPU. Rich graphics draw about a hundred times as many particles.'; richBtn.hidden = false; } else modeHint.textContent = 'This is the lighter picture, drawn on the CPU. Your browser has no WebGPU or WebGL2, so rich graphics are not available here.';
      });
    }
  }

  function applyOptions() {
    if (stage) { stage.options(); badge.textContent = stage.label(); }
    dirty = true;
    drawOverlay();
  }
  function viewChanged() {
    if (stage) stage.viewChanged();
    dirty = true;
    readProbe(false);
    drawOverlay();
  }

  // ----- the function -----------------------------------------------------------------------------------------
  function setFn(f, resetView) {
    let c;
    let g;
    try {
      c = compileExpr(f.src);
      g = f.id === 'zeta' ? zeta : compile(f.src).f;
    } catch (err) {
      customErr.textContent = err instanceof ParseError ? err.message : 'That formula cannot be drawn.';
      customErr.hidden = false;
      return false;
    }
    customErr.hidden = true;
    state.fn = f;
    compiled = c;
    cpuF = g;
    for (const [id, b] of chips) b.setAttribute('aria-pressed', String(id === f.id));
    if (resetView) {
      state.view = homeView(f);
      state.probe = f.id === 'zeta' ? { re: 0.5, im: ZEROS[0] } : { re: state.view.cx + 0.3 * state.view.hy, im: state.view.cy + 0.25 * state.view.hy };
    }
    lastLoop = null;
    if (stage) stage.setFunction();
    explain();
    viewChanged();
    return true;
  }
  listen(customBtn, 'click', drawCustom);
  listen(customInput, 'keydown', (e) => { if (e.key === 'Enter') drawCustom(); });
  function drawCustom() {
    const src = customInput.value.trim();
    if (!src) return;
    if (setFn({ id: 'custom', label: src, src, half: 2.6, zeros: [], poles: [], note: 'Your own formula. Dark points are its zeros and bright points its poles; move the loop over one to read its residue.' }, true)) cue('arrive');
  }

  function explain() {
    lineColour.textContent = COLOUR_LINE;
    lineColour.hidden = state.layers === 'flow';
    lineField.textContent = FIELDS.find((f) => f.id === state.field).line;
    lineField.hidden = state.layers === 'colour';
    lineFn.textContent = `${state.fn.label}: ${state.fn.note}`;
  }

  // ----- the probe, the loop and the sound ---------------------------------------------------------------------
  let lastLoop = null;
  let singer = null;
  let hushTimer = 0;
  function sing(w) {
    if (!isSoundOn() || !finite(w)) { hush(); return; }
    const t = toneOf(w);
    if (!singer) singer = voice({ freq: t.freq, pan: t.pan, gain: 0 });
    singer.set({ freq: t.freq, pan: t.pan, gain: 0.55 });
    clearTimeout(hushTimer);
    hushTimer = setTimeout(hush, 900);
  }
  function hush() {
    clearTimeout(hushTimer);
    if (singer) singer.set({ gain: 0 });
  }
  off.push(onSoundChange((on) => { if (!on && singer) { singer.stop(); singer = null; } }));

  function readProbe(audible) {
    if (!cpuF) return;
    const p = state.probe;
    let w = null;
    try { w = cpuF(p); } catch { w = null; }
    const name = state.fn.id === 'zeta' ? 's' : 'z';
    const fname = state.fn.id === 'zeta' ? 'ζ(s)' : 'f(z)';
    outZ.textContent = finite(w)
      ? `${name} = ${fmtCart(p, 3)}    ${fname} = ${fmtCart(w, 3)}    |${fname}| = ${fmtNum(Math.hypot(w.re, w.im), 3)}    angle = ${fmtNum(Math.atan2(w.im, w.re), 3)}`
      : `${name} = ${fmtCart(p, 3)}    ${fname} is not defined here`;
    const r = state.loopR * state.view.hy;
    const integral = loopIntegral(cpuF, p, r);
    if (!integral) {
      outLoop.textContent = `loop of radius ${fmtNum(r, 3)}: it passes through a point where ${fname} is not defined`;
    } else {
      const snap = (x) => (Math.abs(x) < 5e-7 ? 0 : x);
      const val = { re: snap(integral.re), im: snap(integral.im) };
      const res = { re: snap(integral.im / TAU), im: snap(-integral.re / TAU) };
      outLoop.textContent = `loop of radius ${fmtNum(r, 3)}:  ∮ ${fname} d${name} = ${fmtCart(val, 3)} = 2πi × (${fmtCart(res, 3)})`;
      // The total changes only when a pole crosses the loop: mark the moment.
      if (audible && lastLoop && Math.hypot(val.re - lastLoop.re, val.im - lastLoop.im) > 1e-3 * (1 + Math.hypot(val.re, val.im))) cue('snap', { pan: toneOf(R(p.re - state.view.cx)).pan });
      lastLoop = val;
    }
    if (audible) sing(w);
  }

  // ----- the overlay: axes, marks, the probe and its loop ------------------------------------------------------
  const octx = overlay.getContext('2d');
  function drawOverlay() {
    const dpr = overlay.width / Math.max(1, cssW);
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, cssW, cssH);
    const c = colours();
    const lightInk = c.dark || state.layers === 'colour';     // paper with a pale picture on it takes dark ink
    const ink = lightInk ? 'rgba(255,255,255,0.92)' : css255(rgbOf('--text', [0.1, 0.13, 0.19]), 0.9);
    const halo = lightInk ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.7)';
    const stroke2 = (draw, width = 1.5, dash = null) => {
      octx.setLineDash(dash || []);
      octx.lineWidth = width + 2.2; octx.strokeStyle = halo; draw(); octx.stroke();
      octx.lineWidth = width; octx.strokeStyle = ink; draw(); octx.stroke();
      octx.setLineDash([]);
    };
    const text2 = (s, x, y, align = 'left') => {
      octx.font = '600 12px system-ui, sans-serif';
      octx.textAlign = align;
      octx.textBaseline = 'middle';
      octx.lineWidth = 3; octx.strokeStyle = halo; octx.lineJoin = 'round'; octx.strokeText(s, x, y);
      octx.fillStyle = ink; octx.fillText(s, x, y);
    };
    const w = win();
    const o = toPx({ re: 0, im: 0 });
    // the zeros and poles to mark (worked out first, so the tick labels can keep clear of them)
    const marks = { zeros: state.fn.zeros || [], poles: state.fn.poles || [] };
    if (state.fn.id === 'zeta') marks.zeros = [...ZEROS.map((t) => ({ re: 0.5, im: t })), ...ZEROS.map((t) => ({ re: 0.5, im: -t })), ...[-2, -4, -6, -8].map(R)];
    const markPx = [...marks.zeros, ...marks.poles].map(toPx);
    const clear = (x, y) => markPx.every((m) => Math.hypot(m.x - x, m.y - y) > 20);
    octx.globalAlpha = 0.6;
    if (o.y > -1 && o.y < cssH + 1) stroke2(() => { octx.beginPath(); octx.moveTo(0, o.y); octx.lineTo(cssW, o.y); }, 1);
    if (o.x > -1 && o.x < cssW + 1) stroke2(() => { octx.beginPath(); octx.moveTo(o.x, 0); octx.lineTo(o.x, cssH); }, 1);
    octx.globalAlpha = 1;
    const step = niceStep(2 * w.hy);
    const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    const ty = Math.min(cssH - 12, Math.max(12, o.y + 11));
    const tx = Math.min(cssW - 6, Math.max(6, o.x - 6));
    for (let k = Math.ceil((w.cx - w.hx) / step); k <= Math.floor((w.cx + w.hx) / step); k++) {
      if (k === 0) continue;
      const x = toPx({ re: k * step, im: 0 }).x;
      if (x < 16 || x > cssW - 16) continue;
      if (clear(x, ty)) text2((k * step).toFixed(digits), x, ty, 'center');
    }
    for (let k = Math.ceil((w.cy - w.hy) / step); k <= Math.floor((w.cy + w.hy) / step); k++) {
      if (k === 0) continue;
      const y = toPx({ re: 0, im: k * step }).y;
      if (y < 12 || y > cssH - 12) continue;
      if (clear(tx, y)) text2(`${(k * step).toFixed(digits)}i`, tx, y, o.x < 40 ? 'left' : 'right');
    }
    // the critical line of zeta
    if (state.fn.id === 'zeta') {
      const x = toPx({ re: 0.5, im: 0 }).x;
      if (x > 0 && x < cssW) {
        stroke2(() => { octx.beginPath(); octx.moveTo(x, 0); octx.lineTo(x, cssH); }, 1.5, [7, 6]);
        text2('Re s = ½', x + 8, 16);
      }
    }
    for (const z of marks.zeros) {
      const p = toPx(z);
      if (p.x < -8 || p.x > cssW + 8 || p.y < -8 || p.y > cssH + 8) continue;
      stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, 6, 0, TAU); }, 1.5);
    }
    for (const z of marks.poles) {
      const p = toPx(z);
      if (p.x < -8 || p.x > cssW + 8 || p.y < -8 || p.y > cssH + 8) continue;
      stroke2(() => { octx.beginPath(); octx.moveTo(p.x - 5, p.y - 5); octx.lineTo(p.x + 5, p.y + 5); octx.moveTo(p.x + 5, p.y - 5); octx.lineTo(p.x - 5, p.y + 5); }, 1.8);
    }
    // the loop and the probe
    const p = toPx(state.probe);
    const rpx = state.loopR * cssH / 2;
    stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, rpx, 0, TAU); }, 1.6, [6, 5]);
    // an arrowhead at the top of the loop, pointing left: the loop runs counter-clockwise
    octx.beginPath(); octx.moveTo(p.x + 6, p.y - rpx - 6.5); octx.lineTo(p.x - 7, p.y - rpx); octx.lineTo(p.x + 6, p.y - rpx + 6.5); octx.closePath();
    octx.lineWidth = 2; octx.strokeStyle = halo; octx.stroke(); octx.fillStyle = ink; octx.fill();
    octx.beginPath(); octx.arc(p.x, p.y, 8.5, 0, TAU); octx.fillStyle = halo; octx.fill();
    octx.beginPath(); octx.arc(p.x, p.y, 6, 0, TAU); octx.fillStyle = css255(rgbOf('--input', [0, 0.43, 0.33])); octx.fill();
    octx.lineWidth = 2; octx.strokeStyle = '#fff'; octx.stroke();
  }

  // ----- sizes ------------------------------------------------------------------------------------------------
  function resize() {
    const r = wrap.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    cssW = r.width;
    cssH = r.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    overlay.width = Math.round(cssW * dpr);
    overlay.height = Math.round(cssH * dpr);
    if (stage) stage.resize();
    dirty = true;
    drawOverlay();
  }
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    off.push(() => ro.disconnect());
  } else listen(window, 'resize', resize);

  // ----- pointer, wheel and keys ------------------------------------------------------------------------------
  const pointers = new Map();
  let drag = null;        // { kind: 'probe' | 'pan' | 'pinch', ... }
  const local = (e) => { const r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  listen(wrap, 'pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest('.flow-zoom')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const q = local(e);
    pointers.set(e.pointerId, q);
    try { wrap.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
    if (pointers.size === 1) {
      const p = toPx(state.probe);
      const near = Math.hypot(q.x - p.x, q.y - p.y) < (e.pointerType === 'mouse' ? 16 : 28);
      drag = near ? { kind: 'probe', dx: p.x - q.x, dy: p.y - q.y } : { kind: 'pan', x: q.x, y: q.y };
      if (near) readProbe(true);
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      drag = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    }
    wrap.classList.add('is-dragging');
    e.preventDefault();
    wrap.focus({ preventScroll: true });
  });
  listen(wrap, 'pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !drag) return;
    const q = local(e);
    pointers.set(e.pointerId, q);
    if (drag.kind === 'probe') {
      state.probe = toZ(q.x + drag.dx, q.y + drag.dy);
      readProbe(true);
      drawOverlay();
    } else if (drag.kind === 'pan' && pointers.size === 1) {
      const k = state.view.hy / (cssH / 2);
      state.view.cx -= (q.x - drag.x) * k;
      state.view.cy += (q.y - drag.y) * k;
      drag.x = q.x;
      drag.y = q.y;
      clampView();
      viewChanged();
    } else if (drag.kind === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const k = state.view.hy / (cssH / 2);
      state.view.cx -= (mx - drag.mx) * k;
      state.view.cy += (my - drag.my) * k;
      drag.mx = mx;
      drag.my = my;
      zoomAt(drag.d / d, mx, my);
      drag.d = d;
    }
  });
  const release = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const [a] = [...pointers.values()];
      drag = { kind: 'pan', x: a.x, y: a.y };
    } else if (pointers.size === 0) {
      if (drag && drag.kind === 'probe') hush();
      drag = null;
      wrap.classList.remove('is-dragging');
    }
  };
  listen(wrap, 'pointerup', release);
  listen(wrap, 'pointercancel', release);
  listen(wrap, 'wheel', (e) => {
    // A plain wheel scrolls the page. Zoom with a pinch on a trackpad (it arrives as Ctrl + wheel), with Ctrl or
    // Cmd held, or once the picture has the keyboard focus.
    if (!(e.ctrlKey || e.metaKey || document.activeElement === wrap)) return;
    e.preventDefault();
    const q = local(e);
    zoomAt(Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)))), q.x, q.y);
  }, { passive: false });
  listen(wrap, 'keydown', (e) => {
    const stepZ = state.view.hy * (e.shiftKey ? 0.2 : 0.04);
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (move) {
      if (e.altKey) { state.view.cx += move[0] * stepZ; state.view.cy += move[1] * stepZ; clampView(); viewChanged(); } else {
        state.probe = { re: state.probe.re + move[0] * stepZ, im: state.probe.im + move[1] * stepZ };
        readProbe(true);
        drawOverlay();
      }
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=') { zoomAt(0.8); e.preventDefault(); } else if (e.key === '-' || e.key === '_') { zoomAt(1.25); e.preventDefault(); } else if (e.key === '0') { state.view = homeView(state.fn); viewChanged(); e.preventDefault(); }
  });
  listen(zoomBox.children[0], 'click', () => { zoomAt(0.7); cue('tick'); });
  listen(zoomBox.children[1], 'click', () => { zoomAt(1 / 0.7); cue('tick'); });
  listen(zoomBox.children[2], 'click', () => { state.view = homeView(state.fn); cue('step'); viewChanged(); });
  listen(loopRange, 'input', () => { state.loopR = parseFloat(loopRange.value) || 0.5; cue('tick'); readProbe(false); drawOverlay(); });
  const syncPlay = () => { playBtn.textContent = state.playing ? 'Pause' : 'Play'; playBtn.setAttribute('aria-pressed', String(!state.playing)); };
  listen(playBtn, 'click', () => { state.playing = !state.playing; cue(state.playing ? 'open' : 'close'); syncPlay(); dirty = true; });
  syncPlay();
  listen(richBtn, 'click', () => { setRenderMode('rich'); cue('arrive'); });

  // ----- the clock --------------------------------------------------------------------------------------------
  let raf = 0;
  let last = 0;
  let clock = 0;
  let dirty = true;
  let seen = true;
  let frames = 0;
  let frameMs = 0;
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((entries) => { for (const en of entries) seen = en.isIntersecting; });
    io.observe(wrap);
    off.push(() => io.disconnect());
  }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!stage || !seen || document.hidden) return;
    const moving = state.playing && state.layers !== 'colour';
    const drifting = state.playing && stage.kind !== 'cpu' && state.layers !== 'flow';
    if (!moving && !drifting && !dirty) return;
    const step = state.playing ? dt : 0;
    clock += step;
    const t0 = performance.now();
    if (stage.frame(clock, step)) dirty = false;
    frameMs += (performance.now() - t0 - frameMs) * 0.1;
    frames += 1;
    wrap.dataset.frames = String(frames);
    wrap.dataset.frameMs = frameMs.toFixed(2);
  }

  off.push(onRenderModeChange(() => { rebuild(); }));
  off.push(onThemeChange(() => { applyOptions(); if (stage && stage.kind === 'cpu') stage.viewChanged(); }));

  // ----- start ------------------------------------------------------------------------------------------------
  setFn(first, true);
  resize();
  rebuild();
  raf = requestAnimationFrame(tick);

  return () => {
    unmounted = true;
    stageToken += 1;
    cancelAnimationFrame(raf);
    clearTimeout(hushTimer);
    if (singer) { singer.stop(); singer = null; }
    if (stage) { stage.destroy(); stage = null; }
    for (const fn of off.splice(0)) { try { fn(); } catch { /* gone */ } }
    el.replaceChildren();
  };
}
