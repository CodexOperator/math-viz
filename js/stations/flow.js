// js/stations/flow.js — station "The Function as a Fluid".
//
// One window on the plane, with everything in the picture:
//   colour    the domain colouring of f (the house colours of js/core/domaincolor.js)
//   flow      particles carried by a field made from f: the Pólya field conj f(z), the flow z' = f(z), or the Newton
//             flow z' = -f(z)/f'(z)
//   contour   a path the reader draws from lines, bends, arcs and circles (js/field/contour.js). The integral of f dz
//             along it is shown as a walk: small arrows f(z)·Δz added tip to tail (js/field/integral.js), next to
//             what the residue theorem predicts and the circulation and flux of the Pólya field.
//   pulse     a burst of particles released from a point, a circle, the contour or a filled region, carried by the
//             flow, sent from z to f(z), or turned and stretched by f'(z) (js/field/pulse.js)
//   probe     a point that reads f(z): an arrow shows the field there, and with sound on it sings toneOf(f(z))
//             (js/core/sound.js)
//   verdict   a closed path is filled by what its integral does (js/field/verdict.js, drawn by js/field/loop.js):
//             green ✓ comes home (0), white ◎ does not (rings round the singular points inside, each with its share),
//             red hatched ✕ not defined (the path runs through a singular point). An open path gets no fill.
//   ribbon    with the Pólya field, the path behind the walker carries a blue band (the push along it) and a pink
//             band (the flow across it), and two bars in the walk's box fill with the running circulation (Re) and
//             flux (Im). At the walker the Pólya vector is drawn with its two parts. Flow and Newton grey these out.
//   feel      an opt-in Listen button: the walker's pitch follows the push along, its pan the flow across; a chord
//             when a loop comes home; a tone and a tick when a loop first holds a singular point; a pulse on closing
//             (js/xlab/haptics-out.js, loaded when first switched on)
//
// The controls live in the picture: three tools on the left edge (Look, Draw, Pulse), a dock along the bottom for the
// tool in use, zoom on the right edge, handles on the contour and the pulse, and a dial for the walk.
//
// Two renderers draw the same window:
//   rich      js/gpu/view.js: full-resolution colouring and 40,000 to 300,000 particles on the GPU (WebGPU, else
//             WebGL2). Used while "Rich graphics" is on in the header and the browser has a GPU path.
//   standard  the CPU: js/core/domaincolor.js for the colour and a few thousand particles on a 2D canvas.
// The header switch swaps them live. If the GPU fails or is lost the station falls back to the CPU renderer, so there is
// always a picture. The contour, the walk and the pulse are drawn on 2D canvases above whichever renderer is active.
//
// Routes: #flow, and #flow-<id> to open on a function (sq, recip, exp, sin, mobius, lorentz, zeta). zeta is offered in
// the Riemann focus, with the critical line and the first zeros marked. #flow-<id>~<contour> also opens a contour,
// written as contour.encode() gives it (the picture's data-contour attribute holds the current one). The router
// takes at most 120 characters, which is room for about eight pieces.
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
import { createContour, decodeContour, circleContour } from '../field/contour.js';
import { createContourEditor } from '../field/contour-editor.js';
import { loopReport, loopLines, drawWalkArrows, drawWalkBox, drawVerdict, drawRibbon, drawLegend, drawMark, verdictInk } from '../field/loop.js';
import { polyaAt } from '../field/verdict.js';
import { createDrift } from '../field/drift.js';
import { icon } from '../field/icons.js';
import { encodeFormula } from '../volume/maths.js';
import { createPulse, pulseShape } from '../field/pulse.js';
import { createDial } from '../field/dial.js';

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
  { id: 'polya', label: 'Pólya field', short: 'Pólya', math: 'conj f(z)', icon: 'polya', what: 'reads ∮', title: 'Pólya field conj f(z): the one that reads the integral along a path',
    line: 'Pólya field: the arrow at z is the mirror image of f(z). Along a path, how far the field carries you along it (its circulation) plus i times how much of it crosses the path (its flux) is exactly ∫ f dz. Where f is analytic the field neither swirls nor piles up, so only singular points inside a loop can make it collect anything.' },
  { id: 'flow', label: 'Flow', short: 'Flow', math: 'z′ = f(z)', icon: 'flowf', what: 'where f points', title: 'Flow z′ = f(z): shows where f points',
    line: 'Flow z′ = f(z): every particle moves with velocity f(z). The zeros of f are the points where the flow stands still.' },
  { id: 'newton', label: 'Newton flow', short: 'Newton', math: 'z′ = −f/f′', icon: 'newton', what: 'finds zeros', title: 'Newton flow z′ = −f/f′: slides into the zeros of f',
    line: 'Newton flow z′ = −f(z)/f′(z): every particle keeps one colour (one angle of f) and slides towards the dark, into a zero. Poles push particles away.' },
]);
const COLOUR_LINE = 'Colour is the angle of f(z), brightness is its size. A zero is a dark point where every colour meets; a pole is a bright point where the colours run the other way round.';
const WALK_LINE = 'The path: cut it into small steps Δz. At each step take f(z)·Δz, a small arrow. Laid tip to tail the arrows walk to the integral ∫ f dz; the small box shows the walk. Around a closed loop the walk ends at 2πi times the sum of the residues inside.';

const CSS = `
.flow-stage { display: grid; gap: var(--space-3); }
.flow-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.flow-row .kicker { margin-right: var(--space-1); }
.flow-wrap { position: relative; width: 100%; aspect-ratio: 16 / 10; max-height: 78vh; overflow: hidden; border: 1px solid var(--border-strong); border-radius: var(--radius); background: var(--bg); touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.flow-wrap.is-dragging { cursor: grabbing; }
.flow-wrap[data-mode="draw"], .flow-wrap[data-mode="pulse"] { cursor: crosshair; }
.flow-wrap:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.flow-wrap canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
.flow-ui { cursor: default; touch-action: manipulation; }
.flow-caption { position: absolute; left: 0.5rem; top: 0.5rem; right: 3.6rem; margin: 0; pointer-events: none; }
.flow-caption span { display: inline; padding: 0.2rem 0.5rem; border-radius: 0.5rem; -webkit-box-decoration-break: clone; box-decoration-break: clone; background: color-mix(in srgb, var(--surface) 86%, transparent); color: var(--text); font-size: 0.86rem; font-weight: 600; line-height: 1.75; }
.flow-tool { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: var(--tap); min-height: var(--tap); padding: 0 0.45rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: color-mix(in srgb, var(--surface) 90%, transparent); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 700; line-height: 1.05; cursor: pointer; touch-action: manipulation; white-space: nowrap; }
.flow-tool:hover { background: var(--surface-2); }
.flow-tool[aria-pressed="true"], .flow-tool[aria-expanded="true"] { border-color: var(--accent); background: var(--accent); color: var(--on-accent); }
.flow-tool[disabled] { opacity: 0.5; cursor: not-allowed; }
.flow-tool small { font-size: 0.64rem; font-weight: 700; letter-spacing: 0.01em; }
.flow-ico { display: inline-flex; }
.flow-modes { position: absolute; left: 0.5rem; top: 4.4rem; display: grid; gap: 0.3rem; }
.flow-modes .flow-tool { min-width: 3rem; min-height: 3rem; padding: 0 0.2rem; }
.flow-side { position: absolute; top: 0.5rem; right: 0.5rem; display: grid; gap: 0.3rem; }
.flow-dock { position: absolute; left: 0.5rem; right: 0.5rem; bottom: 0.5rem; display: flex; flex-wrap: wrap-reverse; align-items: center; gap: 0.3rem; pointer-events: none; }
.flow-dock > * { pointer-events: auto; }
.flow-dock [data-for] { display: none; }
.flow-wrap[data-mode="look"] .flow-dock [data-for~="look"], .flow-wrap[data-mode="draw"] .flow-dock [data-for~="draw"], .flow-wrap[data-mode="pulse"] .flow-dock [data-for~="pulse"] { display: inline-flex; }
.flow-dock .fd-dial { align-items: center; justify-content: center; }
.flow-dock .fd-field { min-width: 3.4rem; padding: 0 0.3rem; }
.flow-dock .fd-field small + small { font-weight: 500; font-size: 0.6rem; opacity: 0.9; }
@media (max-width: 34.99rem) { .flow-dock .fd-field small + small { display: none; } }
.flow-dock .fd-field[aria-pressed="false"] { opacity: 0.88; }
.flow-dock .flow-sep { width: 1px; align-self: stretch; margin: 0.3rem 0.1rem; background: var(--border-strong); opacity: 0.6; }
.flow-menu { position: absolute; z-index: 5; display: grid; gap: 0.25rem; padding: 0.35rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); max-width: calc(100% - 1rem); }
.flow-menu .flow-tool { flex-direction: row; justify-content: flex-start; gap: 0.5rem; padding: 0 0.7rem; font-size: 0.86rem; background: var(--surface); }
.flow-menu .flow-tool[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); }
.flow-menu .flow-tool small { font-size: 0.74rem; font-weight: 500; color: inherit; opacity: 0.85; white-space: normal; text-align: left; }
.flow-opts { position: absolute; z-index: 5; top: 0.5rem; right: 3.7rem; display: grid; gap: 0.4rem; padding: 0.55rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); max-width: calc(100% - 4.4rem); max-height: calc(100% - 1rem); overflow: auto; }
.flow-opts .kicker { display: block; margin-bottom: 0.15rem; }
.flow-opts .seg > button { padding: 0 0.7rem; min-height: var(--tap); }
.flow-fx { font-family: var(--font-mono); }
.flow-custom { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
.flow-custom input { flex: 1 1 12rem; min-width: 0; max-width: 24rem; min-height: var(--tap); padding: 0 0.7rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: 1rem var(--font-mono); }
.flow-error { margin: 0; color: var(--danger); font-size: 0.92rem; }
.flow-readout { display: grid; gap: 0.2rem; font-size: 0.92rem; }
.flow-readout > div:empty { display: none; }
.flow-lines { display: grid; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.flow-lines li { padding-left: 0.8rem; border-left: 3px solid var(--border-strong); max-width: 78ch; }
.flow-lines li[data-kind="colour"] { border-left-color: var(--output); }
.flow-lines li[data-kind="field"] { border-left-color: var(--cart); }
.flow-lines li[data-kind="walk"] { border-left-color: var(--input); }
.flow-lines li[data-kind="fn"] { border-left-color: var(--polar); }
.flow-hint { margin: 0; color: var(--text-muted); font-size: 0.9rem; }
@media (max-width: 34.99rem) {
  .flow-wrap { aspect-ratio: 4 / 5; max-height: 80vh; }
  .flow-caption span { font-size: 0.8rem; }
  .flow-modes { top: 6rem; }
  .flow-dock, .flow-modes { left: 0.3rem; }
  .flow-dock { right: 0.3rem; bottom: 0.3rem; }
  .flow-side { right: 0.3rem; }
  .flow-dock { gap: 0; }
  .flow-dock > * + * { margin-left: -1.5px; }
  .flow-dock .fd-dial { margin-left: 0.2rem; }
  .flow-dock .flow-tool { padding: 0 0.18rem; position: relative; }
  .flow-dock .fd-field { min-width: 3.1rem; }
  .flow-dock .flow-tool[aria-pressed="true"], .flow-dock .flow-tool:focus-visible { z-index: 1; }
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

export function mount(el, ctx) {
  const off = [];
  off.push(addStyle('flow', CSS));
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); off.push(() => target.removeEventListener(type, fn, opts)); };
  const reduced = () => { try { return prefersReducedMotion(); } catch { return false; } };
  const isRh = ctx && ctx.focus === 'rh';
  const fns = FLOW_FUNCTIONS.filter((f) => !f.rh || isRh);
  const rawToken = ctx && ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  const plus = rawToken.indexOf('~');
  const token = (plus < 0 ? rawToken : rawToken.slice(0, plus)).toLowerCase();
  const routeContour = plus < 0 ? null : decodeContour(rawToken.slice(plus + 1));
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
    mode: 'look',                    // 'look' | 'draw' | 'pulse': what a touch on the empty picture does
    tool: 'line',                    // the piece the Draw tool adds
    pulse: { shape: 'circle', carry: 'flow', border: 'closed', auto: false, every: 2.5, c: { re: 0, im: 0 }, r: 0.5 },
  };
  const march = { t: reduced() ? 1 : 0, auto: !reduced() };     // how far along the contour the walk has come
  let compiled = null;               // compileExpr(state.fn.src): the shaders and the same steps in JS
  let cpuF = null;                   // f on the CPU, double precision
  let unmounted = false;
  // The clock runs only while something moves or waits to be drawn; wake() starts it again.
  let raf = 0;
  const wake = () => { if (!raf && !unmounted) raf = requestAnimationFrame(tick); };
  const contour = createContour();
  let prevContour = null;            // the contour before the last "New", for Undo
  const pulse = createPulse({ max: coarse ? 6000 : 12000 });

  // ----- the page ---------------------------------------------------------------------------------------------
  const chipRow = h('div', { class: 'flow-row', role: 'group', 'aria-label': 'Function' });
  const customInput = h('input', { type: 'text', id: 'flow-custom-input', value: 'z^3 - 1', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Your own f(z)' });
  const customBtn = h('button', { type: 'button', class: 'btn', id: 'flow-custom-draw' }, 'Draw it');
  const customErr = h('p', { class: 'flow-error', id: 'flow-custom-error', role: 'alert', hidden: '' });
  const customRow = h('div', { class: 'flow-custom', id: 'flow-custom-row', hidden: '' }, h('label', { class: 'kicker', for: 'flow-custom-input' }, 'f(z) ='), customInput, customBtn);
  const customChip = h('button', { type: 'button', class: 'chip flow-fx', id: 'flow-fn-custom', 'aria-expanded': 'false', 'aria-controls': 'flow-custom-row', 'aria-pressed': 'false' }, 'your own…');

  const wrap = h('div', { class: 'flow-wrap', id: 'flow-wrap', tabindex: '0', role: 'application', 'aria-roledescription': 'picture of a function', 'aria-describedby': 'flow-keys', 'data-mode': 'look',
    'aria-label': 'The function as colour and as a flow, with a path to integrate along.' });
  const keysHelp = h('p', { class: 'sr-only', id: 'flow-keys' }, 'Keys: arrow keys move the selected point, Shift for bigger steps. Left and right square brackets choose the point: the probe, a corner or handle of the path, or the pulse. Alt with arrows moves the window, plus and minus zoom, 0 resets. In Draw: A adds a piece, C closes the loop, E opens the numbers of a piece, Backspace removes the last piece. In Pulse: Space sends a pulse. Escape closes a panel.');
  const status = h('p', { class: 'sr-only', id: 'flow-status', role: 'status', 'aria-live': 'polite' });
  const pulseCanvas = h('canvas', { class: 'flow-pulse', 'aria-hidden': 'true' });
  const overlay = h('canvas', { class: 'flow-overlay', 'aria-hidden': 'true' });
  const captionText = h('span', { id: 'flow-caption-text' });
  const caption = h('p', { class: 'flow-caption', id: 'flow-caption' }, captionText);
  const badge = h('span', { class: 'flow-hint', id: 'flow-badge' }, '');
  const say = (text) => { status.textContent = ''; status.textContent = text; };

  const tool = (id, label, kids, attrs) => h('button', Object.assign({ type: 'button', class: 'flow-tool', id, 'aria-label': label, title: label }, attrs || {}), ...kids);
  // the three tools on the left edge
  const modeBtns = {
    look: tool('flow-mode-look', 'Look: drag to move the window', [icon('look'), h('small', null, 'Look')], { 'aria-pressed': 'true' }),
    draw: tool('flow-mode-draw', 'Draw a path to integrate along', [icon('draw'), h('small', null, 'Draw')], { 'aria-pressed': 'false' }),
    pulse: tool('flow-mode-pulse', 'Pulse: send a burst of dots', [icon('pulse'), h('small', null, 'Pulse')], { 'aria-pressed': 'false' }),
  };
  const modeBox = h('div', { class: 'flow-modes flow-ui', role: 'group', 'aria-label': 'Tool' }, modeBtns.look, modeBtns.draw, modeBtns.pulse);
  // zoom and options on the right edge
  const zoomIn = tool('flow-zoom-in', 'Zoom in', ['+']);
  const zoomOut = tool('flow-zoom-out', 'Zoom out', ['−']);
  const resetBtn = tool('flow-reset', 'Reset the window', [icon('home')]);
  const optsBtn = tool('flow-opts-btn', 'Picture options', [icon('gear')], { 'aria-expanded': 'false', 'aria-controls': 'flow-opts' });
  const sideBox = h('div', { class: 'flow-side flow-ui', role: 'group', 'aria-label': 'Window' }, zoomIn, zoomOut, resetBtn, optsBtn);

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
  const colorSeg = seg('flow-colorby', 'Colour the particles by', [['speed', 'Speed'], ['arg', 'Direction']], () => state.colorBy, (v) => { state.colorBy = v; cue('tick'); applyOptions(); });
  const densitySeg = seg('flow-density', 'How many particles', [['0', 'Fewer'], ['1', 'Normal'], ['2', 'Many']], () => state.density, (v) => { state.density = +v; cue('tick'); applyOptions(); });
  const optsBox = h('div', { class: 'flow-opts flow-ui', id: 'flow-opts', role: 'group', 'aria-label': 'Picture options', hidden: '' },
    h('div', null, h('span', { class: 'kicker' }, 'Draw'), layerSeg.box),
    h('div', null, h('span', { class: 'kicker' }, 'Colour the dots by'), colorSeg.box),
    h('div', null, h('span', { class: 'kicker' }, 'How many dots'), densitySeg.box));

  // A dock button that opens a small menu of choices above itself.
  const menus = [];
  function picker(id, label, items, get, set, forModes) {
    const text = h('span', null, '');
    const btn = tool(id, label, [text], { 'aria-haspopup': 'true', 'aria-expanded': 'false', 'data-for': forModes });
    const menu = h('div', { class: 'flow-menu flow-ui', role: 'group', 'aria-label': label, hidden: '' });
    const sync = () => {
      const cur = items.find((it) => it[0] === get()) || items[0];
      text.textContent = cur[1];
      btn.setAttribute('aria-label', `${label}: ${cur[1]}`);
      btn.title = `${label}: ${cur[1]}`;
      for (const b of menu.children) b.setAttribute('aria-pressed', String(b.dataset.v === get()));
    };
    for (const [v, short, long] of items) {
      const b = h('button', { type: 'button', class: 'flow-tool', 'data-v': v, id: `${id}-${v}`, 'aria-pressed': 'false' }, h('span', null, short), long ? h('small', null, long) : null);
      listen(b, 'click', () => { set(v); sync(); close(true); });
      menu.append(b);
    }
    const close = (refocus) => { if (menu.hidden) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus({ preventScroll: true }); };
    const open = () => {
      closeMenus();
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      const r = btn.getBoundingClientRect();
      const w = wrap.getBoundingClientRect();
      menu.style.left = `${Math.max(4, Math.min(w.width - menu.offsetWidth - 4, r.left - w.left))}px`;
      menu.style.bottom = `${w.bottom - r.top + 6}px`;
      const cur = menu.querySelector('[aria-pressed="true"]') || menu.firstElementChild;
      if (cur) cur.focus({ preventScroll: true });
    };
    listen(btn, 'click', () => { if (menu.hidden) open(); else close(false); });
    listen(menu, 'keydown', (e) => {
      const list = [...menu.children];
      const at = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { close(true); e.preventDefault(); e.stopPropagation(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus(); e.preventDefault(); e.stopPropagation(); }
    });
    menus.push({ close, menu, btn });
    sync();
    return { btn, menu, sync };
  }
  function closeMenus() {
    for (const m of menus) m.close(false);
    if (!optsBox.hidden) { optsBox.hidden = true; optsBtn.setAttribute('aria-expanded', 'false'); }
  }

  // the dock along the bottom: what it holds depends on the tool
  const playBtn = tool('flow-play', 'Pause', [icon('pause')], { 'data-for': 'look' });
  const marchDial = createDial({
    label: 'Place along the path', min: 0, max: 1, step: 0.005, value: march.t, size: 50,
    text: (v) => `${Math.round(v * 100)}%`, say: (v) => `${Math.round(v * 100)} percent of the way along the path`,
    // the walk stands still while the dial is held and goes on from the new place when it is let go
    onInput: (v, info) => { march.t = v; march.auto = !!(info && info.final) && !reduced(); needOverlay(); },
  });
  marchDial.el.id = 'flow-march';
  marchDial.el.dataset.for = 'look';
  off.push(() => marchDial.destroy());
  // the same function, three fields: one chip each, its icon, its name and what it shows
  const fieldBtns = {};
  for (const f of FIELDS) {
    fieldBtns[f.id] = tool(`flow-field-${f.id}`, f.title, [icon(f.icon), h('small', null, f.short), h('small', null, f.what)], { 'aria-pressed': String(f.id === state.field), 'data-for': 'look' });
    fieldBtns[f.id].classList.add('fd-field');
  }
  const fieldBox = h('div', { class: 'seg-fields', role: 'group', 'aria-label': 'Which field the dots follow', 'data-for': 'look', style: 'display: contents' }, ...Object.values(fieldBtns));
  const syncFields = () => { for (const f of FIELDS) fieldBtns[f.id].setAttribute('aria-pressed', String(f.id === state.field)); wrap.dataset.field = state.field; };
  for (const f of FIELDS) listen(fieldBtns[f.id], 'click', () => { if (state.field === f.id) return; state.field = f.id; syncFields(); cue('flip'); applyOptions(); explain(); });
  // Listen: the walk heard and felt. Off until pressed; the sound follows the site's sound switch as well.
  const feelBtn = tool('flow-feel', 'Listen and feel the walk: off', [icon('ear'), h('small', null, 'Listen')], { 'aria-pressed': 'false', 'data-for': 'look' });

  const toolBtns = {};
  for (const [id, label] of [['line', 'Straight line'], ['bend', 'Bendy curve'], ['arc', 'Arc of a circle'], ['circle', 'Full circle']]) {
    toolBtns[id] = tool(`flow-tool-${id}`, label, [icon(id)], { 'aria-pressed': String(id === state.tool), 'data-for': 'draw' });
  }
  const undoBtn = tool('flow-undo', 'Undo the last piece', [icon('undo')], { 'data-for': 'draw' });
  const numsBtn = tool('flow-nums', 'Numbers of the selected piece', [icon('nums')], { 'data-for': 'draw' });
  const newBtn = tool('flow-new', 'Clear the path and start a new one', ['New'], { 'data-for': 'draw' });

  const shapePick = picker('flow-pulse-shape', 'Pulse from', [
    ['point', 'Point', 'a small drop'], ['circle', 'Circle', 'a ring of dots'], ['contour', 'Path', 'the path you drew'],
    ['disk', 'Disk', 'a filled circle'], ['inside', 'Inside', 'everything inside your closed path']], () => state.pulse.shape, (v) => { state.pulse.shape = v; syncPulseUi(); cue('tick'); explain(); needOverlay(); }, 'pulse');
  const carryPick = picker('flow-pulse-carry', 'Send it', [
    ['flow', 'Flow', 'carried by the flow'], ['map', 'z → f(z)', 'each dot goes to its value'], ['deriv', 'f′(z)', 'the local turn and stretch']], () => state.pulse.carry, (v) => { state.pulse.carry = v; cue('tick'); explain(); }, 'pulse');
  const borderBtn = tool('flow-pulse-border', 'Border: closed', ['Closed'], { 'data-for': 'pulse', 'aria-pressed': 'true' });
  const fireBtn = tool('flow-pulse-fire', 'Send a pulse', [icon('pulse'), h('small', null, 'Send')], { 'data-for': 'pulse' });
  const autoBtn = tool('flow-pulse-auto', 'Pulse again and again', ['Auto'], { 'data-for': 'pulse', 'aria-pressed': 'false' });
  const rateDial = createDial({
    label: 'Seconds between pulses', min: 0.5, max: 6, step: 0.25, value: state.pulse.every, size: 50,
    text: (v) => `${v.toFixed(v % 1 ? 2 : 0).replace(/0$/, '')}s`, say: (v) => `${v} seconds`,
    onInput: (v) => { state.pulse.every = v; },
  });
  rateDial.el.id = 'flow-pulse-rate';
  rateDial.el.dataset.for = 'pulse';
  off.push(() => rateDial.destroy());

  const dock = h('div', { class: 'flow-dock flow-ui', id: 'flow-dock', role: 'toolbar', 'aria-label': 'Controls for the tool in use' },
    playBtn, marchDial.el, fieldBox, feelBtn,
    toolBtns.line, toolBtns.bend, toolBtns.arc, toolBtns.circle, undoBtn, numsBtn, newBtn,
    shapePick.btn, carryPick.btn, borderBtn, fireBtn, autoBtn, rateDial.el);

  wrap.append(pulseCanvas, overlay, caption, modeBox, sideBox, dock, optsBox, shapePick.menu, carryPick.menu);

  const richBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'flow-rich-on', hidden: '' }, 'Turn on rich graphics');
  const outZ = h('div', { id: 'flow-out-z' });
  const outLoop = h('div', { id: 'flow-out-loop' });
  const outRes = h('div', { id: 'flow-out-res' });
  const outPolya = h('div', { id: 'flow-out-polya' });
  const outVerdict = h('div', { id: 'flow-out-verdict' });
  const readout = h('div', { class: 'readout flow-readout', id: 'flow-readout' }, outZ, outLoop, outVerdict, outRes, outPolya);
  const lineColour = h('li', { 'data-kind': 'colour', id: 'flow-line-colour' });
  const lineField = h('li', { 'data-kind': 'field', id: 'flow-line-field' });
  const lineWalk = h('li', { 'data-kind': 'walk', id: 'flow-line-walk' }, WALK_LINE);
  const lineFn = h('li', { 'data-kind': 'fn', id: 'flow-line-fn' });
  const modeHint = h('p', { class: 'flow-hint', id: 'flow-mode-hint' });
  const planesLink = h('a', { class: 'station-link', id: 'flow-link-volume', href: '#volume' }, 'This function and path in 3D: Two Planes, One Volume');

  el.append(
    h('header', { class: 'station-header' },
      h('h1', null, 'The Function as a Fluid'),
      h('p', { class: 'station-lede' }, 'Paint a function with colour, then let it move things. Draw a path and watch the integral add up along it. Send a pulse and see where the function takes it.')),
    h('section', { class: 'panel flow-stage', 'aria-label': 'The picture' },
      chipRow, customRow, customErr, wrap, keysHelp, status,
      readout,
      h('div', { class: 'flow-row' }, badge),
      h('div', { class: 'flow-row' }, modeHint, richBtn)),
    h('section', { class: 'panel', 'aria-label': 'What the picture means' },
      h('h2', { class: 'panel-title' }, 'What you are looking at'),
      h('ul', { class: 'flow-lines' }, lineColour, lineField, lineWalk, lineFn)),
    h('nav', { class: 'station-links', 'aria-label': 'Related places' }, planesLink));

  const chips = new Map();
  for (const f of fns) {
    const b = h('button', { type: 'button', class: 'chip', id: `flow-fn-${f.id}`, 'aria-pressed': 'false' }, f.label);
    listen(b, 'click', () => { if (state.fn !== f) { cue('step'); setFn(f, true); } });
    chips.set(f.id, b);
    chipRow.append(b);
  }
  chipRow.append(customChip);
  listen(customChip, 'click', () => {
    const open = customRow.hidden;
    customRow.hidden = !open;
    customChip.setAttribute('aria-expanded', String(open));
    if (open) { customInput.focus(); customInput.select(); }
  });

  // ----- the window -------------------------------------------------------------------------------------------
  let cssW = 1;
  let cssH = 1;
  const aspect = () => cssW / Math.max(1, cssH);
  const win = () => ({ cx: state.view.cx, cy: state.view.cy, hx: state.view.hy * aspect(), hy: state.view.hy });
  const toPx = (z) => ({ x: (z.re - state.view.cx) / state.view.hy * (cssH / 2) + cssW / 2, y: cssH / 2 - (z.im - state.view.cy) / state.view.hy * (cssH / 2) });
  const toZ = (x, y) => ({ re: state.view.cx + (x - cssW / 2) / (cssH / 2) * state.view.hy, im: state.view.cy - (y - cssH / 2) / (cssH / 2) * state.view.hy });
  const unit = () => state.view.hy / (cssH / 2);                    // one CSS pixel in units of z
  // the home window shows f.half each way from its centre, in the narrower direction
  const homeView = (f) => ({ cx: f.center ? f.center.re : 0, cy: f.center ? f.center.im : 0, hy: (f.half || 2.5) / Math.min(1, aspect()) });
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
  function panBy(dxPx, dyPx) {
    const k = unit();
    state.view.cx -= dxPx * k;
    state.view.cy += dyPx * k;
    clampView();
    viewChanged();
  }

  // ----- the renderers ----------------------------------------------------------------------------------------
  // Both have: canvasEls, resize(), setFunction(), options(), viewChanged(), frame(time, dt), destroy(), label().
  let stage = null;
  let stageToken = 0;
  let gpuFailures = 0;
  const refused = new Set();         // the formulas (by their shader text) the GPU would not draw
  const isRefused = () => !!compiled && refused.has(compiled.key);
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
          refused.add(c.key);        // this formula stays on the CPU; the next function tries the GPU again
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
    let drift = null;          // the dots (js/field/drift.js)
    let ref = 1;
    let refKey = '';
    let dpr = 1;
    const heavy = () => state.fn.id === 'zeta';
    const tmp = [0, 0, 0];
    function ensureParts() {
      const n = CPU_COUNTS[state.density] >> (heavy() ? 1 : 0);
      if (drift && drift.count === n) return n;
      drift = createDrift(n);
      drift.reset(win());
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
        drift = null;
        refKey = '';
        dctx.clearRect(0, 0, dots.width, dots.height);
        paintColour('drag');
      },
      options() {
        colour.style.display = state.layers === 'flow' ? 'none' : '';
        colour.style.opacity = state.layers === 'both' ? '0.45' : '1';
        dots.style.display = state.layers === 'colour' ? 'none' : '';
        if (drift && drift.count !== (CPU_COUNTS[state.density] >> (heavy() ? 1 : 0))) drift = null;
        refKey = '';
        dctx.clearRect(0, 0, dots.width, dots.height);
      },
      viewChanged() {
        dctx.clearRect(0, 0, dots.width, dots.height);
        paintColour('drag');
      },
      frame(time, dt) {
        if (state.layers === 'colour' || dt <= 0) return true;
        ensureParts();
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
        const hstep = w.hx * 2e-3;
        const sx = W / (2 * w.hx);
        const sy = H / (2 * w.hy);
        const byArg = state.colorBy === 'arg';
        drift.step(dt, w, (z) => fieldValue(compiled, state.field, z, hstep), ref, (x0, y0, x1, y1, sp, vx, vy) => {
          const b = byArg ? Math.min(B - 1, Math.floor(((Math.atan2(vy, vx) / TAU + 1) % 1) * B)) : Math.min(B - 1, Math.floor(sp * B));
          buckets[b].push((x0 - w.cx + w.hx) * sx, (w.cy + w.hy - y0) * sy, (x1 - w.cx + w.hx) * sx, (w.cy + w.hy - y1) * sy);
        });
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
    if (richActive() && gpuFailures < 5 && !isRefused()) {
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
    for (const c of stage.els) wrap.insertBefore(c, pulseCanvas);
    wrap.dataset.renderer = stage.kind;
    stage.resize();
    stage.options();
    stage.setFunction();
    dirty = true;
    wake();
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
      modeHint.textContent = isRefused()
        ? 'Rich graphics are on, but the graphics card cannot draw this function, so this one is the lighter picture drawn on the CPU.'
        : 'Rich graphics are on, but the graphics card did not start, so this is the lighter picture drawn on the CPU.';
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
    wake();
    speedKey = '';
    needOverlay();
  }
  function viewChanged() {
    if (stage) stage.viewChanged();
    dirty = true;
    wake();
    wrap.dataset.view = `${state.view.cx.toPrecision(6)},${state.view.cy.toPrecision(6)},${state.view.hy.toPrecision(6)}`;
    readProbe(false);
    needOverlay();
  }

  // ----- the function -----------------------------------------------------------------------------------------
  function defaultContour(f) {
    const v = homeView(f);
    const half = f.half || 2.5;
    if (f.id === 'zeta') return circleContour({ re: 0.5, im: ZEROS[0] }, 2);
    return circleContour({ re: v.cx + 0.3 * half, im: v.cy + 0.25 * half }, 0.5 * half);
  }
  function setFn(f, resetView, keepContour) {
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
    customChip.setAttribute('aria-pressed', String(f.id === 'custom'));
    customChip.textContent = f.id === 'custom' ? `f(z) = ${f.src}` : 'your own…';
    if (resetView) {
      state.view = homeView(f);
      const v = state.view;
      const half = f.half || 2.5;
      state.probe = f.id === 'zeta' ? { re: 0.5, im: ZEROS[1] } : { re: v.cx - 0.45 * half, im: v.cy + 0.42 * half };
      state.pulse.c = { re: v.cx - 0.3 * half, im: v.cy - 0.3 * half };
      state.pulse.r = 0.28 * half;
      pulse.clear();
      if (!keepContour) { editor.closePopover(); editor.clearActive(); contour.load(defaultContour(f).toJSON()); prevContour = null; }
    }
    lastLoop = null;
    speedKey = '';
    integKey = '';
    // a function the GPU refused was drawn on the CPU: the next one goes back to the GPU
    if (stage && stage.kind === 'cpu' && refused.size && richActive() && !isRefused()) rebuild();
    else if (stage) stage.setFunction();
    explain();
    viewChanged();
    contourChanged();
    readLoop();
    return true;
  }
  listen(customBtn, 'click', drawCustom);
  listen(customInput, 'keydown', (e) => { if (e.key === 'Enter') drawCustom(); });
  function drawCustom() {
    const src = customInput.value.trim();
    if (!src) return;
    if (setFn({ id: 'custom', label: src, src, half: 2.6, zeros: [], poles: [], note: 'Your own formula. Dark points are its zeros and bright points its poles; put the loop around one to read 2πi times its residue.' }, true)) cue('arrive');
  }

  // The one sentence in the picture: what the colours and the dots mean right now.
  function captionNow() {
    if (state.mode === 'draw') {
      if (contour.closed) return 'A closed loop. Drag its points, or tap a piece for its numbers.';
      if (!contour.count) return 'Tap or drag to start a path. Each piece starts where the last one ended.';
      return 'Tap or drag to add a piece. Bring the end back to the start to close the loop.';
    }
    if (state.mode === 'pulse') {
      const from = { point: 'in a drop', circle: 'on a ring', contour: 'on your path', disk: 'in a disk', inside: 'inside your loop' }[pulseKind()];
      if (state.pulse.carry === 'map') return `The bright dots start ${from}. Each one travels from z to f(z).`;
      if (state.pulse.carry === 'deriv') {
        const d = fprime(pulseCentre());
        const turn = finite(d) && (d.re || d.im) ? `Here: turn ${fmtNum(Math.atan2(d.im, d.re) * 180 / Math.PI, 1)}°, stretch × ${fmtNum(Math.hypot(d.re, d.im), 2)}.` : 'Here f′ is 0 or not defined.';
        return `Near c, f acts like f′(c): one turn and one stretch. ${turn}`;
      }
      return `The bright dots start ${from}. The ${state.field === 'polya' ? 'Pólya field' : state.field === 'flow' ? 'flow z′ = f(z)' : 'Newton flow'} carries them.`;
    }
    const colour = 'Colour is the direction of f(z); brighter means bigger.';
    const dots = { polya: 'The dots follow the Pólya field: it reads the integral.', flow: 'The dots move with velocity f(z): where f points.', newton: 'The dots slide into the zeros of f.' }[state.field];
    if (state.layers === 'colour') return colour;
    if (state.layers === 'flow') return { polya: 'The dots follow the Pólya field, the mirror image of f(z). It reads the integral.', flow: 'The dots move with velocity f(z). They stand still at its zeros.', newton: 'The dots slide into the zeros of f, each keeping one colour.' }[state.field];
    return `Colour is the direction of f(z). ${dots}`;
  }
  function explain() {
    captionText.textContent = captionNow();
    lineColour.textContent = COLOUR_LINE;
    lineColour.hidden = state.layers === 'flow';
    lineField.textContent = FIELDS.find((f) => f.id === state.field).line;
    lineField.hidden = state.layers === 'colour';
    lineFn.textContent = `${state.fn.label}: ${state.fn.note}`;
  }

  // ----- the probe and the sound -------------------------------------------------------------------------------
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

  const zName = () => (state.fn.id === 'zeta' ? 's' : 'z');
  const fName = () => (state.fn.id === 'zeta' ? 'ζ(s)' : 'f(z)');
  function readProbe(audible) {
    if (!cpuF) return;
    const p = state.probe;
    let w = null;
    try { w = cpuF(p); } catch { w = null; }
    const name = zName();
    const fname = fName();
    outZ.textContent = finite(w)
      ? `probe: ${name} = ${fmtCart(p, 3)}    ${fname} = ${fmtCart(w, 3)}    |${fname}| = ${fmtNum(Math.hypot(w.re, w.im), 3)}    angle = ${fmtNum(Math.atan2(w.im, w.re), 3)}`
      : `probe: ${name} = ${fmtCart(p, 3)}    ${fname} is not defined here`;
    if (audible) sing(w);
  }
  function fprime(z) {
    if (!cpuF) return null;
    const hh = state.view.hy * 1e-5;
    try {
      const a = cpuF({ re: z.re + hh, im: z.im });
      const b = cpuF({ re: z.re - hh, im: z.im });
      return { re: (a.re - b.re) / (2 * hh), im: (a.im - b.im) / (2 * hh) };
    } catch { return null; }
  }

  // ----- feel: the walk heard and felt (opt-in), the one calm pulse, and the labels that fade -----------------------
  // Everything here is off until the Listen button is pressed. Sound also needs the site's sound switch. Touch needs a
  // device that can vibrate (Android Chrome); elsewhere js/xlab/haptics-out.js gives a soft click instead.
  const feel = { on: false, hap: null, walker: null, lastEvent: 0, lastGlow: -1e9, glowAt: -1e9, enclosed: '' };
  const loadHaptics = () => { if (!feel.hap) import('../xlab/haptics-out.js').then((m) => { if (!unmounted) feel.hap = m; }).catch(() => { /* no touch feedback */ }); };
  const tickHaptic = (strength) => { try { if (feel.on && feel.hap) feel.hap.hapticTick(strength); } catch { /* none */ } };
  function pulseHaptic() {
    if (!feel.on || !feel.hap) return;
    try { feel.hap.hapticPulse(0.7, 9); setTimeout(() => { try { feel.hap.hapticStop(); } catch { /* none */ } }, 240); } catch { /* none */ }
  }
  // An event sound or tick at most every quarter second, so nothing piles up.
  function feelEvent(fn) {
    const now = performance.now();
    if (!feel.on || now - feel.lastEvent < 250) return;
    feel.lastEvent = now;
    fn();
  }
  function walkerHush() { if (feel.walker) feel.walker.set({ gain: 0 }); }
  function walkerStop() { if (feel.walker) { feel.walker.stop(); feel.walker = null; } }
  function syncFeel() {
    feelBtn.setAttribute('aria-pressed', String(feel.on));
    const label = feel.on ? `Listen and feel the walk: on.${isSoundOn() ? '' : ' Turn on sound in the header to hear it.'}` : 'Listen and feel the walk: off';
    feelBtn.setAttribute('aria-label', label);
    feelBtn.title = feel.on ? 'Pitch follows the push along the path, left and right follow the flow across. A chord when a loop comes home.' : label;
  }
  listen(feelBtn, 'click', () => {
    feel.on = !feel.on;
    if (feel.on) loadHaptics(); else { walkerStop(); try { if (feel.hap) feel.hap.hapticStop(); } catch { /* none */ } }
    syncFeel();
    cue(feel.on ? 'open' : 'close');
    say(feel.on ? `Listen is on. Higher pitch: the field pushes along the path. Right ear: it crosses to the right.${isSoundOn() ? '' : ' Sound is off in the header.'}` : 'Listen is off.');
  });
  off.push(onSoundChange((on) => { if (!on) walkerStop(); syncFeel(); }));
  // One soft brightening of the fill, about 180 ms, at most once a second; none with reduced motion.
  const GLOW_MS = 180;
  function glow() {
    const now = performance.now();
    if (reduced() || now - feel.lastGlow < 1000) return;
    feel.lastGlow = now;
    feel.glowAt = now;
    needOverlay();
  }
  const glowing = () => performance.now() - feel.glowAt < GLOW_MS;
  // A singular point newly inside the loop: a tone and a tick.
  function noticeEnclosed(audible) {
    const poles = knownPoles() || [];
    const inside = contour.closed ? poles.filter((p) => contour.winding(p) !== 0).map((p) => `${p.re},${p.im}`) : [];
    const key = inside.join('|');
    const before = feel.enclosed ? feel.enclosed.split('|') : [];
    const fresh = inside.some((k) => !before.includes(k));
    feel.enclosed = key;
    if (audible && fresh) feelEvent(() => { cue('flip', { pitch: 7 }); tickHaptic(0.9); });
  }
  // Labels that explain a mark the first time it is drawn, then fade (gone after HINT_HOLD + HINT_FADE).
  const HINT_HOLD = 6000;
  const HINT_FADE = 1200;
  const hints = new Map();
  let hintsLive = false;
  function hintAlpha(name) {
    const now = performance.now();
    if (!hints.has(name)) {
      hints.set(name, now);
      const tm = setTimeout(() => { if (!unmounted) needOverlay(); }, HINT_HOLD + 20);
      off.push(() => clearTimeout(tm));
    }
    const age = now - hints.get(name);
    if (age < HINT_HOLD) return 1;
    if (reduced()) return 0;
    const a = Math.max(0, 1 - (age - HINT_HOLD) / HINT_FADE);
    if (a > 0) hintsLive = true;
    return a;
  }

  // ----- the contour and its integral --------------------------------------------------------------------------
  let integ = null;
  let integKey = '';
  const TOUCH_PX = 4;
  // the residues are only worked out where the singular points are known: not for a typed formula
  const knownPoles = () => (state.fn.id !== 'custom' ? (state.fn.poles || []) : null);
  let loopDirty = true;
  function integral() {
    const key = `${contour.version}|${state.fn.src}`;
    if (key === integKey) return integ;
    integKey = key;
    // the residues are only worked out where the poles are known: not for a typed formula
    // A path that comes within a few pixels of a marked singular point counts as running through it: on the screen the
    // two cannot be told apart. (js/field/verdict.js keeps the exact test when no touch distance is given.)
    integ = cpuF ? loopReport(cpuF, contour, { poles: knownPoles(), steps: coarse ? 56 : 84, touch: TOUCH_PX * unit() }) : null;
    return integ;
  }
  function readLoop(audible) {
    loopDirty = false;
    wrap.dataset.contour = contour.encode();
    syncPlanesLink();
    const it = integral();
    const lines = loopLines(it, contour, { fname: fName(), name: zName() });
    outLoop.textContent = lines.loop;
    outRes.textContent = lines.res;
    outPolya.textContent = lines.polya ? `${lines.polya}${state.field === 'polya' ? '' : '   (the dots now show another field; the bars and the ribbon read the Pólya field)'}` : '';
    outVerdict.textContent = lines.verdict ? `verdict:  ${lines.verdict}` : '';
    const v = it && it.verdict;
    wrap.dataset.verdict = v ? v.state : '';
    outLoop.dataset.verdict = v ? v.state : '';
    noticeEnclosed(audible);
    delete outLoop.dataset.re;
    delete outLoop.dataset.im;
    delete outRes.dataset.re;
    delete outRes.dataset.im;
    outLoop.dataset.closed = String(contour.closed);
    if (!lines.val) return;
    const val = lines.val;
    outLoop.dataset.re = String(it.total.re);
    outLoop.dataset.im = String(it.total.im);
    if (it.pred) { outRes.dataset.re = String(it.pred.re); outRes.dataset.im = String(it.pred.im); }
    // The total around a loop changes only when a pole crosses it: mark the moment.
    if (audible && contour.closed && lastLoop && Math.hypot(val.re - lastLoop.re, val.im - lastLoop.im) > 1e-3 * (1 + Math.hypot(val.re, val.im))) cue('snap');
    lastLoop = contour.closed ? val : null;
  }
  // The same function and path in Two Planes: the path travels in the shared store, the function in the route.
  const PLANES_IDS = { sq: 'sq', recip: 'recip', exp: 'exp', sin: 'sin', mobius: 'mobius' };
  function syncPlanesLink() {
    try { if (contour.count && ctx && ctx.store) ctx.store.set('field.contour', contour.toJSON()); } catch { /* not saved */ }
    const id = PLANES_IDS[state.fn.id];
    const code = id || state.fn.id === 'zeta' ? '' : encodeFormula(state.fn.src);
    const route = id ? `volume-${id}-draw-fluid` : code ? `volume-custom-draw-fluid~${code}` : '';
    planesLink.hidden = !route;
    if (route) planesLink.setAttribute('href', ctx && ctx.href ? ctx.href(route) : `#${route}`);
  }
  function syncDrawUi() {
    undoBtn.disabled = contour.empty && !prevContour;
    numsBtn.disabled = !contour.count;
    newBtn.disabled = contour.empty;
  }
  function contourChanged(why) {
    loopDirty = true;
    syncDrawUi();
    if (why !== 'drag' && why !== 'select') explain();
    needOverlay();
  }
  const editor = createContourEditor({
    contour, host: wrap, toPx, toZ, snapPx: 22,
    onChange: (why) => { if (why === 'close') { cue('snap'); pulseHaptic(); glow(); } else if (why === 'add') cue('tick'); contourChanged(why); },
    announce: say,
  });
  off.push(() => editor.destroy());

  // ----- the pulse ---------------------------------------------------------------------------------------------
  // The shape in use: the path shapes fall back when there is no path to use.
  const pulseKind = () => {
    const s = state.pulse.shape;
    if (s === 'contour' && !contour.count) return 'circle';
    if (s === 'inside' && !contour.closed) return 'disk';
    return s;
  };
  const pulseCentre = () => { const k = pulseKind(); return k === 'contour' || k === 'inside' ? contour.centroid() : state.pulse.c; };
  let speedRef = 1;
  let speedKey = '';
  function velocity(z) {
    let v = null;
    try { v = fieldValue(compiled, state.field, z, state.view.hy * 2e-3); } catch { return null; }
    const sp = v ? Math.hypot(v.re, v.im) : NaN;
    if (!Number.isFinite(sp)) return null;
    if (sp === 0) return { re: 0, im: 0 };
    // the same law as the background particles: sqrt(s / (s + typical)) half-widths of the window per 1/0.3 s
    const k = Math.sqrt(sp / (sp + speedRef)) * state.view.hy * aspect() * 0.3 / sp;
    return { re: v.re * k, im: v.im * k };
  }
  // One pulse at a time: a new pulse wipes the dots of the one before, so every pulse starts from a clean picture.
  // stream is the pulse that follows a held pointer: it adds to itself.
  function firePulse(small, stream = false) {
    if (!cpuF) return;
    if (!stream) pulse.clear();
    const w = win();
    const key = `${state.fn.src}|${state.field}|${w.cx.toFixed(3)}|${w.cy.toFixed(3)}|${w.hy.toPrecision(3)}`;
    if (key !== speedKey) { speedKey = key; try { speedRef = typicalSpeed(compiled, state.field, w); } catch { speedRef = 1; } }
    const kind = pulseKind();
    const base = (coarse ? 800 : 1400) * (small ? 0.3 : 1);
    const points = pulseShape(kind, { centre: state.pulse.c, radius: state.pulse.r, drop: 9 * unit(), contour, border: state.pulse.border, n: Math.round(base) });
    const made = pulse.emit({ points, mode: state.pulse.carry, centre: pulseCentre(), f: cpuF, fprime, still: reduced() });
    wake();
    if (!small) {
      cue('tick');
      say(made ? `Pulse sent: ${made} dots.` : 'No pulse: f′ is 0 or not defined at the centre.');
      if (state.pulse.carry === 'deriv') explain();
    }
  }
  function syncPulseUi() {
    const region = state.pulse.shape === 'disk' || state.pulse.shape === 'inside';
    borderBtn.hidden = !region;
    borderBtn.style.display = region ? '' : 'none';
    const closed = state.pulse.border === 'closed';
    borderBtn.textContent = closed ? 'Closed' : 'Open';
    borderBtn.setAttribute('aria-pressed', String(closed));
    const label = closed ? 'Border: closed. The edge of the region is part of the pulse.' : 'Border: open. The edge of the region is left out.';
    borderBtn.setAttribute('aria-label', label);
    borderBtn.title = label;
    autoBtn.setAttribute('aria-pressed', String(state.pulse.auto));
    autoBtn.disabled = reduced();
    if (reduced()) autoBtn.title = 'Off while your system asks for reduced motion';
    rateDial.el.style.opacity = state.pulse.auto ? '1' : '0.55';
  }

  // ----- the overlay: axes, marks, the contour, the walk, the probe and the pulse shape -------------------------
  const octx = overlay.getContext('2d');
  const pctx = pulseCanvas.getContext('2d');
  let overlayDirty = true;
  function needOverlay() { overlayDirty = true; wake(); }
  function insetBox() {
    const S = Math.round(Math.max(118, Math.min(150, cssW * 0.24)));
    const dockH = dock.offsetHeight || 48;
    return { x: cssW - S - 8, y: cssH - dockH - S - 18, S };
  }
  function drawOverlay() {
    overlayDirty = false;
    const dpr = overlay.width / Math.max(1, cssW);
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, cssW, cssH);
    const c = colours();
    const lightInk = c.dark || state.layers === 'colour';     // paper with a pale picture on it takes dark ink
    const ink = lightInk ? 'rgba(255,255,255,0.92)' : css255(rgbOf('--text', [0.1, 0.13, 0.19]), 0.9);
    const halo = lightInk ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.7)';
    const warm = lightInk ? '#ffb057' : css255(rgbOf('--polar', [0.66, 0.26, 0]));
    const stroke2 = (draw, width = 1.5, dash = null, colour = ink) => {
      octx.setLineDash(dash || []);
      octx.lineWidth = width + 2.2; octx.strokeStyle = halo; draw(); octx.stroke();
      octx.lineWidth = width; octx.strokeStyle = colour; draw(); octx.stroke();
      octx.setLineDash([]);
    };
    const text2 = (s, x, y, align = 'left', weight = 600, colour = ink) => {
      octx.font = `${weight} 12px system-ui, sans-serif`;
      octx.textAlign = align;
      octx.textBaseline = 'middle';
      octx.lineWidth = 3; octx.strokeStyle = halo; octx.lineJoin = 'round'; octx.strokeText(s, x, y);
      octx.fillStyle = colour; octx.fillText(s, x, y);
    };
    const arrow = (x0, y0, x1, y1, colour, width = 2, head = 6) => {
      const a = Math.atan2(y1 - y0, x1 - x0);
      const len = Math.hypot(x1 - x0, y1 - y0);
      const hd = Math.min(head, len * 0.6);
      const path = () => { octx.beginPath(); octx.moveTo(x0, y0); octx.lineTo(x1, y1); octx.moveTo(x1 - hd * Math.cos(a - 0.5), y1 - hd * Math.sin(a - 0.5)); octx.lineTo(x1, y1); octx.lineTo(x1 - hd * Math.cos(a + 0.5), y1 - hd * Math.sin(a + 0.5)); };
      octx.lineCap = 'round'; octx.lineJoin = 'round';
      stroke2(path, width, null, colour);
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
        text2('Re s = ½', x + 8, cssH * 0.3);
      }
    }
    for (const z of marks.zeros) {
      const p = toPx(z);
      if (p.x < -8 || p.x > cssW + 8 || p.y < -8 || p.y > cssH + 8) continue;
      stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, 6, 0, TAU); }, 1.5);
    }
    // a singular point: a red cross, as in the footer's colour key
    const VK = verdictInk(lightInk);
    for (const z of marks.poles) {
      const p = toPx(z);
      if (p.x < -8 || p.x > cssW + 8 || p.y < -8 || p.y > cssH + 8) continue;
      stroke2(() => { octx.beginPath(); octx.moveTo(p.x - 5.5, p.y - 5.5); octx.lineTo(p.x + 5.5, p.y + 5.5); octx.moveTo(p.x + 5.5, p.y - 5.5); octx.lineTo(p.x - 5.5, p.y + 5.5); }, 2.2, null, VK.bad);
    }

    // the verdict's fill under the path, then the path, its handles and the closing cue, then the verdict's marks
    hintsLive = false;
    const it = integral();
    const v = it && it.verdict;
    const polya = state.field === 'polya';
    const pulseP = glowing() ? Math.sin(Math.PI * (performance.now() - feel.glowAt) / GLOW_MS) : 0;
    const vStyle = { light: lightInk, halo, boost: pulseP, w: cssW - 54, left: 62, h: cssH, top: 64, bottom: (dock.offsetHeight || 48) + 30 };
    if (it) drawVerdict(octx, it, toPx, Object.assign({}, vStyle, { marks: false, badge: false }));
    const pathInk = !v || v.state === 'open' ? ink : v.state === 'home' ? VK.home : v.state === 'away' ? '#ffffff' : VK.bad;
    const pathHalo = v && v.state === 'away' ? 'rgba(0,0,0,0.7)' : halo;
    editor.draw(octx, {
      ink: pathInk, halo: pathHalo,
      handle: css255(rgbOf('--cart', [0.04, 0.39, 0.68])), handle2: warm,
      tint: null, tintStrong: lightInk ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.18)',
    });

    // the walk of the integral. With the Pólya field: the ribbon behind the walker and the vector at it. With the
    // other fields: the small arrows f(z)·Δz. Either way the box adds them up.
    const box = insetBox();
    if (it && it.path) {
      const hitT = v && v.state === 'undefined' && v.hits.length ? Math.min(...v.hits.map((q) => q.t)) : 1;
      const t = Math.min(1, march.t, hitT);
      const busy = editor.dragging;      // keep the path clear while it is being drawn
      let at = -1;
      if (polya) drawRibbon(octx, it, t, toPx, { light: lightInk, max: cssW < 560 ? 12 : 16 });
      else at = drawWalkArrows(octx, it, t, toPx, { warm, halo, verdict: false });
      if (it) drawVerdict(octx, it, toPx, Object.assign({}, vStyle, { fill: false }));
      // the walker: where the walk has come to
      const mk = contour.at(t);
      const mp = toPx(mk);
      const pa = polya && !busy && cpuF && (!v || v.state !== 'undefined') ? polyaAt(cpuF, mk, mk) : null;
      if (pa) {
        // the Pólya vector V at the walker, and its two parts: along the path (blue) and across it (pink)
        const ref = it.rib && it.rib.ref > 0 ? it.rib.ref : Math.hypot(pa.v.re, pa.v.im) || 1;
        const k = (cssW < 560 ? 52 : 70) / ref;
        const sv = Math.min(1, 80 / Math.max(1e-9, Math.hypot(pa.v.re, pa.v.im) * k));
        const ax = mk.tx * pa.along * k * sv;
        const ay = -mk.ty * pa.along * k * sv;
        const cx = pa.nx * pa.across * k * sv;
        const cy = -pa.ny * pa.across * k * sv;
        octx.globalAlpha = 0.9;
        stroke2(() => { octx.beginPath(); octx.moveTo(mp.x + ax, mp.y + ay); octx.lineTo(mp.x + ax + cx, mp.y + ay + cy); octx.lineTo(mp.x + cx, mp.y + cy); }, 1, [3, 3], lightInk ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.5)');
        octx.globalAlpha = 1;
        if (Math.hypot(ax, ay) > 2) arrow(mp.x, mp.y, mp.x + ax, mp.y + ay, VK.along, 3.2, 8);
        if (Math.hypot(cx, cy) > 2) arrow(mp.x, mp.y, mp.x + cx, mp.y + cy, VK.across, 3.2, 8);
        if (Math.hypot(ax + cx, ay + cy) > 2) arrow(mp.x, mp.y, mp.x + ax + cx, mp.y + ay + cy, ink, 2, 7);
        const ha = hintAlpha('walker');
        if (ha > 0 && t < 1) {
          octx.globalAlpha = ha;
          // each word just past the tip of its arrow
          const tag = (word, dx, dy, colour) => {
            const l = Math.hypot(dx, dy);
            if (l < 3) return;
            const ux = dx / l;
            const uy = dy / l;
            text2(word, mp.x + dx + ux * 8, mp.y + dy + uy * 10, Math.abs(ux) < 0.35 ? 'center' : ux > 0 ? 'left' : 'right', 700, colour);
          };
          tag('along', ax, ay, VK.along);
          tag('across', cx, cy, VK.across);
          tag('V = conj f', ax + cx, ay + cy, ink);
          octx.globalAlpha = 1;
        }
      } else if (!busy && !polya) arrow(mp.x, mp.y, mp.x + mk.tx * 26, mp.y - mk.ty * 26, ink, 2.6, 7);
      octx.beginPath(); octx.arc(mp.x, mp.y, 7.5, 0, TAU); octx.fillStyle = halo; octx.fill();
      octx.beginPath(); octx.arc(mp.x, mp.y, 5.2, 0, TAU); octx.fillStyle = warm; octx.fill(); octx.lineWidth = 1.6; octx.strokeStyle = '#fff'; octx.stroke();
      if (!polya && at >= 0 && t < 1 && !busy) text2('f(z)·Δz', mp.x + 12, mp.y + (mk.ty > 0 ? 16 : -16), 'left', 700, warm);
      // the box: the same steps tip to tail, from 0, and the two bars
      drawWalkBox(octx, box, it, t, {
        dark: c.dark, off: !polya,
        boxInk: c.dark ? 'rgba(255,255,255,0.92)' : css255(rgbOf('--text', [0.1, 0.13, 0.19])),
        boxWarm: c.dark ? '#ffb057' : css255(rgbOf('--polar', [0.66, 0.26, 0])),
      });
      // the legend, left of the box; the reason the bars are grey, above it
      // with Flow or Newton the bars are grey: the legend says why, in five words
      if (v) drawLegend(octx, box.x - 6, box.y + box.S, v.state, { light: c.dark, compact: cssW < 560, note: polya ? '' : 'Bars read the Pólya field' });
    }

    // the shape the pulse starts from
    if (state.mode === 'pulse') {
      const out = lightInk ? '#ff8fe6' : css255(rgbOf('--output', [0.62, 0.23, 0.54]));
      const kind = pulseKind();
      const p = toPx(state.pulse.c);
      if (kind === 'circle' || kind === 'disk') {
        const rp = state.pulse.r / unit();
        const open = kind === 'disk' && state.pulse.border === 'open';
        if (kind === 'disk') { octx.beginPath(); octx.arc(p.x, p.y, rp, 0, TAU); octx.fillStyle = lightInk ? 'rgba(255,143,230,0.13)' : 'rgba(157,58,138,0.12)'; octx.fill(); }
        stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, rp, 0, TAU); }, 1.8, open ? [5, 5] : null, out);
        // the handle that sets the radius
        octx.beginPath(); octx.rect(p.x + rp - 5.5, p.y - 5.5, 11, 11); octx.fillStyle = out; octx.fill(); octx.lineWidth = 1.6; octx.strokeStyle = '#fff'; octx.stroke();
      }
      if (kind === 'point' || kind === 'circle' || kind === 'disk') {
        stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, 9, 0, TAU); octx.moveTo(p.x - 13, p.y); octx.lineTo(p.x + 13, p.y); octx.moveTo(p.x, p.y - 13); octx.lineTo(p.x, p.y + 13); }, 1.6, null, out);
        if (kbTarget === 'emitter') stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, 16, 0, TAU); }, 1.4, [3, 3]);
      } else {
        const q = toPx(contour.centroid());
        if (state.pulse.carry === 'deriv') { stroke2(() => { octx.beginPath(); octx.arc(q.x, q.y, 5, 0, TAU); }, 1.6, null, out); text2('c', q.x + 9, q.y - 9, 'left', 700, out); }
      }
    }

    // the probe
    const p = toPx(state.probe);
    if (state.mode === 'draw') octx.globalAlpha = 0.45;      // the probe rests while a path is drawn
    octx.beginPath(); octx.arc(p.x, p.y, 8.5, 0, TAU); octx.fillStyle = halo; octx.fill();
    octx.beginPath(); octx.arc(p.x, p.y, 6, 0, TAU); octx.fillStyle = css255(rgbOf('--input', [0, 0.43, 0.33])); octx.fill();
    octx.lineWidth = 2; octx.strokeStyle = '#fff'; octx.stroke();
    // the probe's arrow: which way the dots go at this point (the field in use), always the same length
    if (state.mode !== 'draw' && cpuF) {
      let fv = null;
      try { fv = fieldValue(compiled, state.field, state.probe, state.view.hy * 2e-3); } catch { fv = null; }
      const m = fv ? Math.hypot(fv.re, fv.im) : NaN;
      if (m > 0 && Number.isFinite(m)) arrow(p.x + fv.re / m * 9, p.y - fv.im / m * 9, p.x + fv.re / m * 30, p.y - fv.im / m * 30, css255(rgbOf('--input', [0, 0.43, 0.33])), 2.2, 6);
      const ha = hintAlpha('probe');
      if (ha > 0) { octx.globalAlpha = ha; text2('probe: drag me to read f here', p.x > cssW * 0.6 ? p.x - 14 : p.x + 14, p.y + 20, p.x > cssW * 0.6 ? 'right' : 'left', 700, ink); octx.globalAlpha = 1; }
    }
    octx.globalAlpha = 1;
    if (kbTarget === 'probe' && document.activeElement === wrap) stroke2(() => { octx.beginPath(); octx.arc(p.x, p.y, 13, 0, TAU); }, 1.4, [3, 3]);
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
    pulseCanvas.width = Math.round(cssW * dpr);
    pulseCanvas.height = Math.round(cssH * dpr);
    if (stage) stage.resize();
    dirty = true;
    wake();
    drawOverlay();
  }
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    off.push(() => ro.disconnect());
  } else listen(window, 'resize', resize);

  // ----- tools and buttons --------------------------------------------------------------------------------------
  let kbTarget = 'probe';     // what the arrow keys move: 'probe' | 'contour' (the editor's active handle) | 'emitter'
  function setMode(m) {
    if (state.mode === m) return;
    state.mode = m;
    closeMenus();
    live = null;
    wrap.dataset.mode = m;
    for (const k of Object.keys(modeBtns)) modeBtns[k].setAttribute('aria-pressed', String(k === m));
    editor.tool = m === 'draw' ? state.tool : null;
    if (m === 'pulse') kbTarget = 'emitter'; else if (kbTarget === 'emitter') kbTarget = 'probe';
    if (m === 'draw' && contour.count) { kbTarget = 'contour'; if (!editor.active) editor.cycle(1); }
    cue('step');
    explain();
    needOverlay();
  }
  for (const k of Object.keys(modeBtns)) listen(modeBtns[k], 'click', () => setMode(k));
  for (const k of Object.keys(toolBtns)) {
    listen(toolBtns[k], 'click', () => {
      state.tool = k;
      editor.tool = k;
      for (const j of Object.keys(toolBtns)) toolBtns[j].setAttribute('aria-pressed', String(j === k));
      cue('tick');
    });
  }
  function newContour() {
    if (contour.count) prevContour = contour.toJSON();
    editor.closePopover();
    editor.clearActive();
    contour.clear();
    march.t = reduced() ? 1 : 0;
    contourChanged('remove');
  }
  function undo() {
    editor.closePopover();
    if (contour.empty && prevContour) { contour.load(prevContour); prevContour = null; say('The earlier path is back.'); } else { contour.removeLast(); say(contour.count ? `Piece removed. ${contour.count} left.` : 'The path is empty.'); }
    editor.clearActive();
    contourChanged('remove');
  }
  function closeLoop() {
    if (contour.close({ line: true })) { cue('snap'); pulseHaptic(); glow(); say('The contour is closed.'); contourChanged('close'); }
  }
  listen(undoBtn, 'click', () => { undo(); cue('tick'); });
  listen(newBtn, 'click', () => { newContour(); cue('step'); say('The path is cleared. Tap the picture to start a new one.'); });
  listen(numsBtn, 'click', () => { if (contour.count) editor.openPopover(editor.activePiece()); });
  listen(borderBtn, 'click', () => { state.pulse.border = state.pulse.border === 'closed' ? 'open' : 'closed'; syncPulseUi(); cue('tick'); needOverlay(); });
  listen(fireBtn, 'click', () => firePulse(false));
  listen(autoBtn, 'click', () => { state.pulse.auto = !state.pulse.auto; autoAcc = state.pulse.every; syncPulseUi(); cue(state.pulse.auto ? 'open' : 'close'); wake(); });
  listen(optsBtn, 'click', () => {
    const open = optsBox.hidden;
    closeMenus();
    optsBox.hidden = !open;
    optsBtn.setAttribute('aria-expanded', String(open));
    if (open) layerSeg.box.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
  listen(optsBox, 'keydown', (e) => { if (e.key === 'Escape') { closeMenus(); optsBtn.focus({ preventScroll: true }); e.stopPropagation(); } });
  listen(zoomIn, 'click', () => { zoomAt(0.7); cue('tick'); });
  listen(zoomOut, 'click', () => { zoomAt(1 / 0.7); cue('tick'); });
  listen(resetBtn, 'click', () => { state.view = homeView(state.fn); cue('step'); viewChanged(); });
  const syncPlay = () => {      // the word is the state: no aria-pressed as well
    playBtn.replaceChildren(icon(state.playing ? 'pause' : 'play'));
    playBtn.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
    playBtn.title = state.playing ? 'Pause' : 'Play';
  };
  listen(playBtn, 'click', () => {
    state.playing = !state.playing;
    if (state.playing) { march.auto = true; if (march.t >= 1) march.t = 0; }
    cue(state.playing ? 'open' : 'close');
    syncPlay();
    dirty = true;
    wake();
  });
  syncPlay();
  listen(richBtn, 'click', () => { setRenderMode('rich'); cue('arrive'); });
  // keys pressed on a control in the picture belong to that control, not to the picture
  for (const box of [modeBox, sideBox, dock, optsBox, shapePick.menu, carryPick.menu]) {
    listen(box, 'keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  }

  // ----- pointer, wheel and keys ------------------------------------------------------------------------------
  const pointers = new Map();
  let drag = null;        // { kind: 'probe' | 'pan' | 'pinch' | 'editor' | 'march' | 'emitter' | 'radius' | 'live', ... }
  let live = null;        // a pulse that follows the pointer while it is held: { acc }
  let autoAcc = 0;
  const local = (e) => { const r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const nearestT = (q) => {
    // the place on the contour nearest a pixel
    const pts = contour.points(240);
    let best = 0;
    let bd = Infinity;
    for (const p of pts) { const a = toPx(p); const d = Math.hypot(a.x - q.x, a.y - q.y); if (d < bd) { bd = d; best = p.t; } }
    return { t: best, d: bd };
  };
  // the pinch as it stands now: the distance and the middle of the first two fingers
  const pinchFrom = () => {
    const [a, b] = [...pointers.values()];
    return { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  // the held-back start of a new path over a closed loop (see the press below)
  const startFresh = () => {
    const { q0, pointerType } = drag;
    newContour();
    say('New path started. Undo brings the earlier one back.');
    drag = editor.pointerDown(q0, { pointerType }) ? { kind: 'editor' } : { kind: 'pan', x: q0.x, y: q0.y };
    if (drag.kind === 'editor') kbTarget = 'contour';
  };
  listen(wrap, 'pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest('.flow-ui, .fc-pop')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    closeMenus();
    const q = local(e);
    pointers.set(e.pointerId, q);
    try { wrap.setPointerCapture(e.pointerId); } catch { /* an old browser */ }
    const tol = e.pointerType === 'mouse' ? 14 : 24;
    if (pointers.size === 1) {
      const pp = toPx(state.probe);
      const it = integral();
      const mk = it && it.ok && it.steps.length ? toPx(contour.at(Math.min(1, march.t))) : null;
      const em = toPx(state.pulse.c);
      const kind = pulseKind();
      const hasCentre = state.mode === 'pulse' && (kind === 'point' || kind === 'circle' || kind === 'disk');
      const hasRadius = state.mode === 'pulse' && (kind === 'circle' || kind === 'disk');
      if (mk && state.mode !== 'draw' && Math.hypot(q.x - mk.x, q.y - mk.y) < tol * 0.8) {
        drag = { kind: 'march' };
        march.auto = false;
      } else if (hasRadius && Math.hypot(q.x - (em.x + state.pulse.r / unit()), q.y - em.y) < tol) {
        drag = { kind: 'radius' };
      } else if (hasCentre && Math.hypot(q.x - em.x, q.y - em.y) < tol) {
        drag = { kind: 'emitter', dx: em.x - q.x, dy: em.y - q.y };
        kbTarget = 'emitter';
      } else if (state.mode !== 'draw' && Math.hypot(q.x - pp.x, q.y - pp.y) < tol) {
        drag = { kind: 'probe', dx: pp.x - q.x, dy: pp.y - q.y };
        kbTarget = 'probe';
        editor.clearActive();
        readProbe(true);
      } else if (editor.pointerDown(q, e)) {
        drag = { kind: 'editor' };
        kbTarget = 'contour';
      } else if (state.mode === 'draw' && contour.closed && state.tool) {
        // A closed loop is finished: a touch on the empty plane starts a new path (Undo brings the old one back).
        // Not yet, though: this may be the first finger of a pinch. The loop is cleared when the finger moves or lifts.
        drag = { kind: 'fresh', q0: q, pointerType: e.pointerType };
      } else if (state.mode === 'pulse') {
        if (hasCentre) state.pulse.c = toZ(q.x, q.y);
        firePulse(false);
        live = { acc: 0 };
        drag = { kind: 'live' };
      } else drag = { kind: 'pan', x: q.x, y: q.y };
      needOverlay();
    } else if (pointers.size === 2) {
      // a second finger: whatever the first was doing, this is now a pan and a pinch
      if (drag && drag.kind === 'editor') editor.cancel();
      if (drag && drag.kind === 'probe') hush();
      if (drag && drag.kind === 'march') march.auto = !reduced();
      live = null;
      drag = pinchFrom();
    }
    wrap.classList.add('is-dragging');
    e.preventDefault();
    wrap.focus({ preventScroll: true });
  });
  listen(wrap, 'pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !drag) return;
    const q = local(e);
    pointers.set(e.pointerId, q);
    if (drag.kind === 'fresh') {
      if (Math.hypot(q.x - drag.q0.x, q.y - drag.q0.y) < 5) return;
      startFresh();
    }
    if (drag.kind === 'probe') {
      state.probe = toZ(q.x + drag.dx, q.y + drag.dy);
      readProbe(true);
      needOverlay();
    } else if (drag.kind === 'editor') {
      editor.pointerMove(q);
    } else if (drag.kind === 'march') {
      march.t = nearestT(q).t;
      marchDial.value = march.t;
      needOverlay();
    } else if (drag.kind === 'emitter') {
      state.pulse.c = toZ(q.x + drag.dx, q.y + drag.dy);
      if (state.pulse.carry === 'deriv') explain();
      needOverlay();
    } else if (drag.kind === 'radius') {
      const em = toPx(state.pulse.c);
      state.pulse.r = Math.max(6, Math.hypot(q.x - em.x, q.y - em.y)) * unit();
      needOverlay();
    } else if (drag.kind === 'live') {
      const kind = pulseKind();
      if (kind === 'point' || kind === 'circle' || kind === 'disk') state.pulse.c = toZ(q.x, q.y);
      needOverlay();
    } else if (drag.kind === 'pan' && pointers.size === 1) {
      panBy(q.x - drag.x, q.y - drag.y);
      drag.x = q.x;
      drag.y = q.y;
    } else if (drag.kind === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const k = unit();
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
    const q = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (pointers.size >= 2) {
      // three fingers, now two: measure the pinch again from the pair that is left
      drag = pinchFrom();
    } else if (pointers.size === 1) {
      const [a] = [...pointers.values()];
      drag = { kind: 'pan', x: a.x, y: a.y };
    } else if (pointers.size === 0) {
      if (drag && drag.kind === 'fresh' && e.type === 'pointerup') startFresh();
      if (drag && drag.kind === 'march') march.auto = !reduced();      // the walk goes on from where it was put
      if (drag && drag.kind === 'probe') hush();
      if (drag && drag.kind === 'editor') { if (e.type !== 'pointerup') editor.cancel(); else editor.pointerUp(q); }
      if (drag && drag.kind === 'live') { live = null; if (state.pulse.carry === 'deriv') explain(); }
      drag = null;
      wrap.classList.remove('is-dragging');
      needOverlay();
    }
  };
  listen(wrap, 'pointerup', release);
  listen(wrap, 'pointercancel', release);
  listen(wrap, 'lostpointercapture', release);     // a touch that ends with no up and no cancel
  listen(wrap, 'wheel', (e) => {
    if (e.target instanceof Element && e.target.closest('.flow-opts, .fc-pop, .flow-menu')) return;
    // A plain wheel scrolls the page until the picture has the keyboard focus (click it once). A pinch on a
    // trackpad arrives as Ctrl + wheel and always zooms. With the focus in the picture, two fingers on a trackpad
    // move the window and a mouse wheel zooms.
    const pinch = e.ctrlKey || e.metaKey;
    if (!pinch && document.activeElement !== wrap) return;
    e.preventDefault();
    const q = local(e);
    // a mouse wheel turns in whole notches (multiples of 120 in wheelDelta) and only up and down
    const notched = e.deltaMode !== 0 || (e.deltaX === 0 && Number.isFinite(e.wheelDeltaY) && e.wheelDeltaY !== 0 && Math.abs(e.wheelDeltaY) % 120 === 0);
    if (pinch) zoomAt(Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * 0.01))), q.x, q.y);
    else if (notched) zoomAt(Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * (e.deltaMode ? 0.05 : 0.0018)))), q.x, q.y);
    else panBy(-e.deltaX, -e.deltaY);
  }, { passive: false });
  // Safari on a Mac sends its own events for a trackpad pinch.
  let gestureScale = 1;
  listen(wrap, 'gesturestart', (e) => { gestureScale = e.scale || 1; e.preventDefault(); });
  listen(wrap, 'gesturechange', (e) => {
    e.preventDefault();
    if (pointers.size) return;       // on a touch screen the pointer events already pinch
    const s = e.scale || 1;
    const q = local(e);
    zoomAt(gestureScale / s, Number.isFinite(q.x) ? q.x : cssW / 2, Number.isFinite(q.y) ? q.y : cssH / 2);
    gestureScale = s;
  });
  listen(wrap, 'gestureend', (e) => { e.preventDefault(); });

  function cycleTarget(step) {
    const list = ['probe', ...editor.handleKeys(), ...(state.mode === 'pulse' ? ['emitter'] : [])];
    const cur = kbTarget === 'contour' ? editor.active : kbTarget;
    const at = Math.max(0, list.indexOf(cur));
    const next = list[(at + step + list.length) % list.length];
    if (next === 'probe' || next === 'emitter') { kbTarget = next; editor.clearActive(); say(next === 'probe' ? 'The probe.' : 'The centre of the pulse.'); } else { kbTarget = 'contour'; say(`${editor.setActive(next)}.`); }
    needOverlay();
  }
  listen(wrap, 'keydown', (e) => {
    if (e.target !== wrap) return;
    const stepZ = state.view.hy * (e.shiftKey ? 0.2 : 0.04);
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (move) {
      if (e.altKey) { state.view.cx += move[0] * stepZ; state.view.cy += move[1] * stepZ; clampView(); viewChanged(); } else if (kbTarget === 'contour' && editor.active) {
        editor.nudge(move[0] * stepZ, move[1] * stepZ);
      } else if (kbTarget === 'emitter') {
        state.pulse.c = { re: state.pulse.c.re + move[0] * stepZ, im: state.pulse.c.im + move[1] * stepZ };
        if (state.pulse.carry === 'deriv') explain();
        needOverlay();
      } else {
        kbTarget = 'probe';
        state.probe = { re: state.probe.re + move[0] * stepZ, im: state.probe.im + move[1] * stepZ };
        readProbe(true);
        needOverlay();
      }
    } else if (k === '+' || k === '=') zoomAt(0.8);
    else if (k === '-' || k === '_') zoomAt(1.25);
    else if (k === '0') { state.view = homeView(state.fn); viewChanged(); } else if (k === ']') cycleTarget(1);
    else if (k === '[') cycleTarget(-1);
    else if (k === 'Escape') { closeMenus(); editor.closePopover(); } else if (state.mode === 'draw' && (k === 'a' || k === 'Enter')) {
      if (contour.closed) { newContour(); say('New path started.'); }
      if (editor.addByKey()) kbTarget = 'contour';
    } else if (state.mode === 'draw' && k === 'c') closeLoop();
    else if (state.mode === 'draw' && k === 'e') { if (contour.count) editor.openPopover(editor.activePiece()); } else if (state.mode === 'draw' && (k === 'Backspace' || k === 'Delete')) undo();
    else if (state.mode === 'pulse' && (k === ' ' || k === 'Enter')) firePulse(false);
    else return;
    e.preventDefault();
  });
  listen(wrap, 'focus', needOverlay);
  listen(wrap, 'blur', needOverlay);

  // ----- the walk heard: pitch follows the push along, pan the flow across ------------------------------------------
  function hitT() {
    const v = integ && integ.verdict;
    return v && v.state === 'undefined' && v.hits.length ? Math.min(...v.hits.map((q) => q.t)) : Infinity;
  }
  function walkEvents(before, after) {
    const v = integ && integ.verdict;
    if (!v) return;
    const h = hitT();
    if (before < h && after >= h && h <= 1) { feelEvent(() => { cue('cancel'); tickHaptic(1); }); return; }
    if (before < 1 && after >= 1 && contour.closed) {
      glow();
      if (v.state === 'home') feelEvent(() => { cue('arrive', { gain: 0.6 }); pulseHaptic(); });
    }
  }
  function walkSound(walking) {
    const it = integ;
    const v = it && it.verdict;
    const t = march.t;
    const can = walking && feel.on && isSoundOn() && state.field === 'polya' && it && it.ok && v && v.state !== 'undefined' && t < 1 && cpuF;
    if (!can) { walkerHush(); return; }
    const mk = contour.at(Math.max(0, Math.min(1, t)));
    const pa = polyaAt(cpuF, mk, mk);
    const ref = it.rib && it.rib.ref > 0 ? it.rib.ref : 0;
    if (!pa || !(ref > 0)) { walkerHush(); return; }
    const soft = (x) => Math.sign(x) * Math.sqrt(Math.min(1, Math.abs(x) / ref));
    const freq = 330 * Math.pow(2, soft(pa.along));          // one octave up for a full push along, one down against
    const pan = soft(pa.across);                              // right: the field crosses to the right of the walk
    if (!feel.walker) feel.walker = voice({ freq, pan, gain: 0 });
    feel.walker.set({ freq, pan, gain: 0.4 });
  }

  // ----- the clock --------------------------------------------------------------------------------------------
  let last = 0;
  let clock = 0;
  let dirty = true;
  let seen = true;
  let frames = 0;
  let frameMs = 0;
  let pulseShown = false;
  const WALK_SECONDS = 9;
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((entries) => { for (const en of entries) seen = en.isIntersecting; if (seen) wake(); });
    io.observe(wrap);
    off.push(() => io.disconnect());
  }
  listen(document, 'visibilitychange', () => { if (!document.hidden) wake(); });
  // any touch or key in the station gets one frame, so nothing set by a handler waits for the next animation
  for (const type of ['pointerdown', 'keydown', 'input', 'click']) listen(el, type, wake, true);
  // Is there anything a next frame would change? If not the clock stops: no frames while paused and still, off
  // screen, or in a hidden tab.
  function busy() {
    if (!stage || !seen || document.hidden) return false;
    if (dirty || loopDirty || overlayDirty || live || pulse.count || pulseShown || hintsLive || glowing() || feel.wasGlowing) return true;
    if (state.playing && (state.layers !== 'colour' || stage.kind !== 'cpu' || (march.auto && contour.count))) return true;
    return state.pulse.auto && state.mode === 'pulse' && !reduced();
  }
  function tick(t) {
    raf = 0;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!stage || !seen || document.hidden) { last = 0; walkerHush(); return; }
    const moving = state.playing && state.layers !== 'colour';
    const drifting = state.playing && stage.kind !== 'cpu' && state.layers !== 'flow';
    if (moving || drifting || dirty) {
      const step = state.playing ? dt : 0;
      clock += step;
      const t0 = performance.now();
      if (stage.frame(clock, step)) dirty = false;
      frameMs += (performance.now() - t0 - frameMs) * 0.1;
      frames += 1;
      wrap.dataset.frames = String(frames);
      wrap.dataset.frameMs = frameMs.toFixed(2);
    }
    if (loopDirty) readLoop(true);
    // the walk: the marker moves along the contour, rests at the end, and starts again
    const walking = state.playing && march.auto && contour.count && !(drag && (drag.kind === 'march' || drag.kind === 'editor'));
    if (walking) {
      const before = march.t;
      march.t += dt / WALK_SECONDS;
      walkEvents(before, march.t);
      if (march.t > 1.22) march.t = 0;
      marchDial.value = Math.min(1, march.t);
      needOverlay();
    }
    walkSound(walking);
    const g = glowing();
    if (g || feel.wasGlowing || hintsLive) needOverlay();
    feel.wasGlowing = g;
    // pulses: a live one while the pointer is held, and the automatic one
    if (live) { live.acc += dt; if (live.acc >= 0.17) { live.acc = 0; firePulse(true, true); } }
    if (state.pulse.auto && state.mode === 'pulse' && !reduced() && !live) { autoAcc += dt; if (autoAcc >= state.pulse.every) { autoAcc = 0; firePulse(true); } }
    if (pulse.count || pulseShown) {
      pulse.step(dt, { velocity });
      const dpr = pulseCanvas.width / Math.max(1, cssW);
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pctx.clearRect(0, 0, cssW, cssH);
      pulse.draw(pctx, toPx, { dark: colours().dark || state.layers === 'colour' });
      pulseShown = pulse.count > 0;
      wrap.dataset.pulse = String(pulse.count);
    }
    if (overlayDirty) drawOverlay();
    if (busy()) wake(); else last = 0;
  }

  // Reduced motion switched on while the page is open: the flow and the walk stop, and Auto pulse is turned off.
  try {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    listen(mq, 'change', () => {
      if (mq.matches) { state.playing = false; march.auto = false; state.pulse.auto = false; syncPlay(); }
      syncPulseUi();
      autoBtn.title = mq.matches ? 'Off while your system asks for reduced motion' : 'Pulse again and again';
      needOverlay();
    });
  } catch { /* no media queries: the setting is read when it is needed */ }
  off.push(onRenderModeChange(() => { rebuild(); }));
  off.push(onThemeChange(() => { applyOptions(); if (stage && stage.kind === 'cpu') stage.viewChanged(); }));

  // ----- start ------------------------------------------------------------------------------------------------
  { const r = wrap.getBoundingClientRect(); if (r.width > 2 && r.height > 2) { cssW = r.width; cssH = r.height; } }
  setFn(first, true);
  if (routeContour && !routeContour.empty) { contour.load(routeContour.toJSON()); contourChanged('add'); readLoop(); }
  syncPulseUi();
  syncDrawUi();
  syncFields();
  syncFeel();
  resize();
  rebuild();
  wake();

  return () => {
    unmounted = true;
    stageToken += 1;
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(hushTimer);
    if (singer) { singer.stop(); singer = null; }
    walkerStop();
    try { if (feel.hap) feel.hap.hapticStop(); } catch { /* none */ }
    if (stage) { stage.destroy(); stage = null; }
    for (const fn of off.splice(0)) { try { fn(); } catch { /* gone */ } }
    el.replaceChildren();
  };
}
