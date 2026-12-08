// js/stations/volume.js: station "Two Planes, One Volume".
//
// The z-plane lies at the bottom of one 3D box and the w-plane at the top, drawn to the same scale. A point z sends a
// straight ray up to f(z). The input can be one point, a path (its rays sweep a curtain) or a whole region (a patch, a
// disk, an annulus: every sample point sends a ray). A pulse releases the input's points, which fly up their rays; each
// carries a small disc with a spoke that turns by arg f'(z) and grows by |f'(z)| on the way, so the picture shows both
// where f sends a point and what f does around it.
//
// The controls live in the picture: handles on the input shape (drag to move or resize, tap for the numbers), a row of
// projections (Orbit, Side, Front, Top, Flat), a height slider on the right edge and the pulse button at the bottom.
//
// This is also where "The Function as a Fluid" lives in 3D. Fluid paints the z-plane as that page does (the colour of
// f(z) and dots carried by the Pólya field, js/volume/fluid.js), so Top with Fluid on is the fluid page and Orbit shows
// it as the floor of the sandwich. The input "Draw a path" is the fluid page's contour builder (js/field/contour.js and
// contour-editor.js) working on the z-plane: its image is traced on the w-plane and the integral of f dz adds up along
// it (js/field/loop.js, the same readout as the fluid page). One pulse: it starts clean every time, and goes either up
// the rays (z to f(z)) or along the flow (js/field/pulse.js).
//
// Routes: #<focus>/volume, #<focus>/volume-<fn>, #<focus>/volume-<fn>-<input>, #<focus>/volume-custom[-<input>]~<formula>
//   fn:    sq cube recip exp log sqrt sin mobius jouk custom, or any id of js/data/functions.js (opened as a formula)
//   input: circle line hline ray spiral square grid point flight (the grid, pulsing) patch disk annulus draw (a path
//          built from pieces; the last one drawn here or on the fluid page). A last part -fluid turns the fluid floor on.
//   formula: the typed formula, coded by encodeFormula of js/volume/maths.js ('z^2 + 1' is z.5e2.2b1)
//
// The maths is in js/volume/maths.js (pure, checked by tools/check-volume.mjs), the three.js objects in
// js/volume/stage.js, the sentences in js/volume/words.js. This file is the page: controls, pointer and keyboard, clocks.

import { h, addStyle, rich } from '../core/rich.js';
import { prose } from '../core/katex.js';
import { THREE, createView3D, hiddenRampCss } from '../core/three-view.js';
import { fmtCart, fmtNum } from '../core/complex.js';
import { specToCurves } from '../core/shapes.js';
import { richActive, gpuSupport, onRenderModeChange } from '../core/render-mode.js';
import { cue, voice, toneOf } from '../core/sound.js';
import {
  VFUNCS, vfuncById, customFunc, PATH_KINDS, REGION_KINDS, isRegion, pathParam, samplePath, pathFromCurves, resampleArc, imageOf, winding, stretchAt,
  fastestOf, locate, pointAt, parseToken, finiteC, sampleRegion, regionOutline, regionSpacing, derivAt, encodeFormula,
} from '../volume/maths.js';
import { createStage, fitDistance, H, argColor, timeColor, stretchColor, isDark } from '../volume/stage.js';
import { createFluid } from '../volume/fluid.js';
import { cssVar } from '../core/theme.js';
import { createContour, circleContour } from '../field/contour.js';
import { createContourEditor } from '../field/contour-editor.js';
import { loopReport, loopLines, drawWalkArrows, drawWalkBox, drawRibbon } from '../field/loop.js';
import { createPulse, pulseShape } from '../field/pulse.js';
import { icon } from '../field/icons.js';
import { ABOUT, describe, describeMarks, frameWords, RAY_LINE } from '../volume/words.js';

const PI = Math.PI;
const CENTER = [0, H / 2, 0];
// A projection: where the camera stands (theta around the vertical, phi down from it) and how wide it looks. Side, Front
// and Top use a narrow lens from far away, which flattens perspective: the rays read as on paper. Top sees the z-plane
// only; Flat lays the two planes side by side.
const VIEWS = Object.freeze({
  three: { theta: 0.6, phi: 1.12, fov: 34, margin: 0.9, label: 'Orbit', name: 'Orbit: the box in 3D, free to turn' },
  side: { theta: 0, phi: 1.42, fov: 12, margin: 0.86, label: 'Side', name: 'Side: the sandwich, seen along the imaginary axis' },
  front: { theta: PI / 2, phi: 1.42, fov: 12, margin: 0.86, label: 'Front', name: 'Front: the sandwich, seen along the real axis' },
  top: { theta: 0, phi: 0.002, fov: 2.5, margin: 0.8, label: 'Top', name: 'Top: the input plane only, from straight above', layout: 'top' },
  flat: { label: 'Flat', name: 'Flat: the two planes side by side', layout: 'flat' },
});
const INPUT_ORDER = Object.freeze(['none', 'circle', 'disk', 'annulus', 'patch', 'contour', 'grid', 'vline', 'hline', 'ray', 'spiral', 'square', 'sketch']);
const INPUT_LABELS = Object.freeze({ none: 'Point', circle: 'Circle', disk: 'Disk', annulus: 'Annulus', patch: 'Patch', grid: 'Grid', vline: 'Vertical line', hline: 'Horizontal line', ray: 'Ray from 0', spiral: 'Spiral', square: 'Square', sketch: 'Sketch', lab: 'From the Lab', contour: 'Draw a path' });
const INPUT_NAMES = Object.freeze({ none: 'point', circle: 'circle', disk: 'disk', annulus: 'annulus', patch: 'patch', grid: 'grid', vline: 'line', hline: 'line', ray: 'ray', spiral: 'spiral', square: 'square', sketch: 'sketch', lab: 'drawing', contour: 'path' });
const WAVE_SECONDS = 2.8;
const REST_SECONDS = 0.6;        // Repeat: the pause after a pulse has landed, before the next one starts from zero
const FLOW_REPEAT = 4.5;         // Repeat with the pulse sent along the flow: seconds between pulses
const WALK_SECONDS = 7;          // the walk along a path, start to end
const CONTOUR_KEY = 'field.contour';   // the last path drawn, shared with the fluid page
const DEFAULT_CUSTOM = 'z^2 + 1';
const GREY = [0.22, 0.22, 0.22];
const NANC = Object.freeze({ re: NaN, im: NaN });

const STYLE = `
.vol-rows { display: grid; gap: var(--space-1); margin: 0 0 var(--space-2); }
.vol-row { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.vol-row-name { flex: none; min-width: 3.4rem; font-weight: 700; font-size: 0.9rem; color: var(--text-muted); }
.vol-scroll { display: flex; flex: 1 1 auto; gap: var(--space-2); min-width: 0; overflow-x: auto; padding: 3px 3px 6px; scrollbar-width: thin; -webkit-overflow-scrolling: touch; }
.vol-scroll .chip { flex: none; min-width: var(--tap); justify-content: center; white-space: nowrap; }
.vol-scroll .chip sup { font-size: 0.8em; line-height: 0; }
.vol-chip-label { display: inline-block; }
.vol-custom { display: flex; flex-wrap: wrap; align-items: end; gap: var(--space-2); margin: 0 0 var(--space-2); }
.vol-custom .field { flex: 1 1 12rem; }
.vol-custom input { width: 100%; min-height: var(--tap); font-family: var(--font-mono); }
.vol-error { margin: 0 0 var(--space-2); color: var(--bad); font-size: 0.9rem; }
.vol-stage { margin: 0; }
.vol-wrap { position: relative; }
.vol-stage .three-view { aspect-ratio: 16 / 10; max-height: 46rem; touch-action: pan-y; }
.vol-flat .vol-stage .three-view { aspect-ratio: 2 / 1.04; }
@media (max-width: 47.99rem) {
  .vol-stage .three-view { aspect-ratio: 1 / 1.16; }
  .vol-flat .vol-stage .three-view { aspect-ratio: 1 / 1.9; }
}
#volume-view .three-reset { display: none; }
.vol-labels { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.vol-labels[data-flat="side"]::before { content: ""; position: absolute; left: var(--vol-split, 50%); top: 0; bottom: 0; border-left: 1px solid var(--border); }
.vol-labels[data-flat="stack"]::before { content: ""; position: absolute; top: var(--vol-split, 50%); left: 0; right: 0; border-top: 1px solid var(--border); }
.vol-label { position: absolute; left: 0; top: 0; font: 600 12px/1 var(--font); white-space: nowrap; color: var(--text);
  text-shadow: 0 0 2px var(--surface), 0 0 3px var(--surface), 0 0 4px var(--surface), 0 0 5px var(--surface); }
.vol-label.vol-in { color: var(--input); }
.vol-label.vol-out { color: var(--output); }
.vol-label.vol-seam { color: var(--seam); }
.vol-label.vol-bad { color: var(--bad); }
.vol-label.vol-warn { color: var(--warn); }
.vol-label.vol-title { font-size: 13px; }
.vol-label.vol-point { font: italic 700 15px/1 var(--font-display); }
.vol-label.vol-faint { opacity: 0.75; }
.vol-label.vol-small { font-size: 11px; }
.vol-label.vol-tick { font-weight: 500; opacity: 0.9; }
.vol-handles { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.vol-handle { position: absolute; left: 0; top: 0; width: 44px; height: 44px; margin: -22px 0 0 -22px; padding: 0; border: 0; border-radius: 50%;
  background: transparent; pointer-events: auto; cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; }
.vol-handle:active { cursor: grabbing; }
.vol-handle::before { content: ""; position: absolute; left: 50%; top: 50%; width: 15px; height: 15px; margin: -10px 0 0 -10px; border-radius: 50%;
  border: 2.5px solid var(--input); background: var(--surface); box-shadow: 0 0 0 1.5px var(--surface); }
.vol-handle[data-kind="size"]::before { border-radius: 3px; }
.vol-handle[data-kind="probe"]::before { width: 26px; height: 26px; margin: -15.5px 0 0 -15.5px; background: transparent; box-shadow: none; border-color: transparent; }
.vol-handle:hover::before { border-color: var(--text); }
.vol-handle[data-kind="probe"]:hover::before { border-color: var(--input); }
.vol-handle:focus-visible { outline: 2px solid var(--focus); outline-offset: -8px; }
.vol-top { position: absolute; left: 8px; top: 8px; right: 8px; display: flex; pointer-events: none; }
.vol-top > * { pointer-events: auto; }
.vol-views.seg { grid-auto-columns: auto; background: color-mix(in srgb, var(--surface-2) 92%, transparent); }
.vol-views.seg > button { min-height: 2.5rem; padding: 0 0.8rem; }
@media (max-width: 47.99rem) { .vol-views.seg > button { min-height: var(--tap); min-width: var(--tap); padding: 0 0.55rem; font-size: 0.92rem; } }
.vol-height { position: absolute; right: 2px; top: 62px; bottom: 62px; width: 44px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.vol-height span { padding: 1px 4px; border-radius: 4px; font: 600 11px/1.3 var(--font); color: var(--text-muted); background: color-mix(in srgb, var(--surface) 85%, transparent); white-space: nowrap; }
.vol-height input { flex: 1 1 auto; width: 44px; min-height: 0; margin: 0; writing-mode: vertical-lr; direction: rtl; accent-color: var(--output); touch-action: none; cursor: ns-resize; }
.vol-dock { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; align-items: center; gap: 8px; pointer-events: none; }
.vol-dock > * { pointer-events: auto; flex: none; }
.vol-dock .btn, .vol-dock .chip { min-height: var(--tap); }
.vol-dock .chip { background: color-mix(in srgb, var(--surface) 92%, transparent); }
.vol-dock .vol-t { flex: 1 1 4rem; min-width: 0; height: var(--tap); margin: 0; accent-color: var(--input); }
.vol-dock .vol-gap { flex: 1 1 0; pointer-events: none; }
.vol-pop { position: absolute; left: 8px; top: 60px; z-index: 5; box-sizing: border-box; width: min(18rem, calc(100% - 64px)); max-height: calc(100% - 128px); overflow: auto;
  padding: var(--space-1) var(--space-3) var(--space-3); border: 1px solid var(--border-strong); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
.vol-pop:focus { outline: none; }
.vol-pop-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
.vol-pop-head h2 { margin: 0; font-size: 0.95rem; }
.vol-pop-close { min-width: var(--tap); min-height: var(--tap); margin-right: -0.6rem; border: 0; background: transparent; color: var(--text); font-size: 1.4rem; line-height: 1; cursor: pointer; }
.vol-pop-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
.vol-pop-fields .field { display: flex; }
.vol-pop-fields input { width: 100%; min-height: var(--tap); box-sizing: border-box; font: inherit; }
.vol-pop p { margin: var(--space-2) 0 0; font-size: 0.88rem; color: var(--text-muted); }
.vol-pop .chips { margin-top: var(--space-2); }
.vol-pop .vol-seg { margin: var(--space-1) 0 0; }
.vol-pop .vol-seg > button { min-height: var(--tap); padding: 0 0.7rem; }
.vol-legend-row { display: flex; align-items: center; gap: var(--space-2); margin-top: var(--space-2); font-size: 0.82rem; color: var(--text-muted); }
.vol-legend { flex: 1 1 4rem; height: 10px; border-radius: 5px; border: 1px solid var(--border-strong); }
@media (max-width: 47.99rem) { .vol-pop { top: auto; bottom: 60px; right: 52px; width: auto; max-height: calc(100% - 124px); } }
.vol-over { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
.vol-top { gap: 8px; align-items: center; }
.vol-top .chip { min-height: 2.5rem; background: color-mix(in srgb, var(--surface) 92%, transparent); }
.vol-caption { position: absolute; left: 8px; top: 58px; right: 56px; margin: 0; pointer-events: none; }
.vol-caption span { display: inline; padding: 0.15rem 0.45rem; border-radius: 0.5rem; -webkit-box-decoration-break: clone; box-decoration-break: clone;
  background: color-mix(in srgb, var(--surface) 86%, transparent); color: var(--text); font-size: 0.8rem; font-weight: 600; line-height: 1.75; }
.vol-caption #volume-doing { color: var(--output); }
.vol-caption #volume-doing:empty { display: none; }
.vol-draw { position: absolute; left: 8px; top: 8.2rem; display: grid; gap: 4px; }
.vol-tool { display: inline-flex; align-items: center; justify-content: center; min-width: var(--tap); min-height: var(--tap); padding: 0 0.4rem; border: 1.5px solid var(--border-strong); border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--surface) 90%, transparent); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 700; cursor: pointer; touch-action: manipulation; }
.vol-tool[aria-pressed="true"] { border-color: var(--accent); background: var(--accent); color: var(--on-accent); }
.vol-tool[disabled] { opacity: 0.5; cursor: not-allowed; }
.vol-dock { flex-wrap: wrap-reverse; }
.vol-loop { display: grid; gap: 0.2rem; margin-top: var(--space-2); font-size: 0.92rem; }
.vol-loop > div:empty { display: none; }
@media (max-width: 47.99rem) { .vol-caption { top: 60px; } .vol-caption span { font-size: 0.76rem; } .vol-draw { top: 8.6rem; gap: 2px; } }
.vol-hint { margin: var(--space-2) 0 0; font-size: 0.9rem; color: var(--text-muted); }
.vol-under { display: grid; gap: var(--space-3); grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); align-items: start; margin-top: var(--space-3); }
@media (max-width: 60rem) { .vol-under { grid-template-columns: minmax(0, 1fr); } }
.vol-explain { margin: 0; }
.vol-explain p { margin: 0 0 var(--space-2); }
.vol-explain p:last-child { margin-bottom: 0; }
.vol-readout { margin: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px var(--space-2); }
.vol-readout dt { font-weight: 700; }
.vol-readout dd { margin: 0; overflow-wrap: anywhere; }
.vol-readout .vol-k-in { color: var(--input); }
.vol-readout .vol-k-out { color: var(--output); }
.vol-readout .vol-sub { display: block; color: var(--text-muted); font-size: 0.85rem; }
.vol-small { margin: var(--space-2) 0 0; font-size: 0.88rem; color: var(--text-muted); }
.vol-armed .three-view > canvas { cursor: crosshair; }
.vol-stage [hidden], .vol-rows [hidden], [hidden].vol-custom, [hidden].vol-error, .vol-under [hidden] { display: none !important; }
`;

const HUES = 'linear-gradient(90deg, hsl(0 85% 50%), hsl(60 85% 50%), hsl(120 85% 50%), hsl(180 85% 50%), hsl(240 85% 50%), hsl(300 85% 50%), hsl(360 85% 50%))';
const deg = (a) => fmtNum(a * 180 / PI, 1) + '°';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const round3 = (x) => Math.round(x * 1000) / 1000;

export function mount(el, ctx) {
  const removeStyle = addStyle('volume', STYLE);
  const theme = ctx.theme || {};
  const reduced = () => { try { return !!(theme.prefersReducedMotion && theme.prefersReducedMotion()); } catch { return false; } };
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } })();
  const store = ctx.store;
  const cleanups = [];
  let disposed = false;

  // ---------------------------------------------------------------- opening state (the route may name it)
  // a last part -fluid on the route turns the fluid floor on; the rest names the function and the input
  let wantFluid = false;
  const want = (() => {
    if (!(ctx.preset && ctx.preset.kind === 'token')) return { fn: null, path: null, src: null };
    const raw = String(ctx.preset.token), cut = raw.indexOf('~');
    let head = cut < 0 ? raw : raw.slice(0, cut);
    if (/(^|-)fluid$/i.test(head)) { wantFluid = true; head = head.replace(/-?fluid$/i, ''); }
    return parseToken(head + (cut < 0 ? '' : raw.slice(cut)));
  })();
  let storedSrc = DEFAULT_CUSTOM;
  try { const s = store && store.get('volume.custom', null); if (typeof s === 'string' && s.trim()) storedSrc = s; } catch { /* no store */ }
  // path: the input shape. kind, with p its one number (radius, x, angle...), c its centre, a and b the half-sides of a
  // patch and r0 the inner radius of an annulus.
  const state = {
    fn: VFUNCS[0], probe: { re: 0.6, im: 0.8 }, path: { kind: 'circle', p: 1.2, c: { re: 0, im: 0 }, a: 0.5, b: 0.5, r0: 0.5 }, sketch: null, shade: 'arg',
    t: 0, lift: 0, view: 'three', orbit: false, paint: false, rays: true, flow: !reduced(), rich: false, repeat: false,
    customSrc: want.src || storedSrc, armed: false,
    fluid: false,                    // the z-plane drawn as a fluid: its colour, and dots carried by the Pólya field
    carry: 'up',                     // where a pulse goes: 'up' the rays from z to f(z), or along the 'flow' on the z-plane
    tool: 'line',                    // the piece the Draw input adds
  };

  // ---------------------------------------------------------------- DOM
  const header = h('header', { class: 'station-header' },
    h('h1', null, ctx.station.title),
    h('p', { class: 'station-lede' }, 'The input plane lies below and the output plane above. Every point z sends a ray up to f(z). Send up a point, a path or a whole region.'));

  // function and input: two rows of chips above the picture
  const fnChips = h('div', { class: 'vol-scroll', role: 'group', 'aria-label': 'Function' });
  const fnBtns = new Map();
  for (const f of [...VFUNCS, { id: 'custom', label: 'Your own' }]) {
    const lab = h('span', { class: 'vol-chip-label' });
    prose(lab, f.label);
    const b = h('button', { type: 'button', class: 'chip', id: 'volume-fn-' + f.id, 'aria-pressed': 'false', onclick: () => chooseFn(f.id) }, lab);
    fnBtns.set(f.id, b);
    fnChips.append(b);
  }
  const labCurves = readLab();
  const inputChips = h('div', { class: 'vol-scroll', role: 'group', 'aria-label': 'Input on the z-plane' });
  const pathBtns = new Map();
  for (const kind of [...INPUT_ORDER, ...(labCurves.length ? ['lab'] : [])]) {
    const b = h('button', { type: 'button', class: 'chip', id: 'volume-path-' + kind, 'aria-pressed': 'false', onclick: () => chooseInput(kind, { fromChip: true }) }, INPUT_LABELS[kind]);
    pathBtns.set(kind, b);
    inputChips.append(b);
  }
  const rows = h('div', { class: 'vol-rows' },
    h('div', { class: 'vol-row' }, h('span', { class: 'vol-row-name', 'aria-hidden': 'true' }, 'f(z)'), fnChips),
    h('div', { class: 'vol-row' }, h('span', { class: 'vol-row-name', 'aria-hidden': 'true' }, 'Input'), inputChips));
  const customInput = h('input', { type: 'text', id: 'volume-custom-src', value: state.customSrc, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: 'text' });
  const customError = h('p', { class: 'vol-error', id: 'volume-custom-error', role: 'alert', hidden: true });
  const customForm = h('form', { class: 'vol-custom', id: 'volume-custom', hidden: true, onsubmit: (e) => { e.preventDefault(); applyCustom(true); } },
    h('div', { class: 'field' }, h('label', { for: 'volume-custom-src' }, 'f(z) ='), customInput),
    h('button', { type: 'submit', class: 'btn', id: 'volume-custom-go' }, 'Show'));

  // the picture and what is docked on it
  const viewHost = h('div', { id: 'volume-view' });
  const handleHost = h('div', { class: 'vol-handles', id: 'volume-handles' });
  const viewSeg = h('div', { class: 'seg vol-views', id: 'volume-views', role: 'group', 'aria-label': 'Projection' });
  const viewBtns = new Map();
  for (const id of Object.keys(VIEWS)) {
    const b = h('button', { type: 'button', id: 'volume-view-' + id, 'aria-pressed': String(id === state.view), 'aria-label': VIEWS[id].name, onclick: () => goView(id) }, VIEWS[id].label);
    viewBtns.set(id, b);
    viewSeg.append(b);
  }
  const liftIn = h('input', { type: 'range', id: 'volume-lift', min: '0', max: '1', step: '0.01', value: '0', orient: 'vertical', 'aria-label': 'Height t of the slice: 0 is the z-plane, 1 is the w-plane', 'aria-orientation': 'vertical' });
  const heightBox = h('label', { class: 'vol-height', id: 'volume-height' }, h('span', { id: 'volume-lift-value' }, 't = 0'), liftIn);
  const pulseBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'volume-pulse', onclick: () => pulse(true) }, 'Pulse');
  const repeatBtn = h('button', { type: 'button', class: 'chip', id: 'volume-repeat', 'aria-pressed': 'false', onclick: () => setRepeat(!state.repeat) }, 'Repeat');
  const tIn = h('input', { type: 'range', class: 'vol-t', id: 'volume-t', min: '0', max: '1', step: '0.001', value: '0', 'aria-label': 'One point along the path: its place t' });
  const dockGap = h('span', { class: 'vol-gap' });
  const showBtn = h('button', { type: 'button', class: 'chip', id: 'volume-show', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: () => (pop && pop.kind === 'show' ? closePop() : openPop('show', showBtn)) }, 'Show');
  const carryBtn = h('button', { type: 'button', class: 'chip', id: 'volume-carry', onclick: () => setCarry(state.carry === 'up' ? 'flow' : 'up') }, 'Up the rays');
  const walkBtn = h('button', { type: 'button', class: 'chip', id: 'volume-walk', hidden: true, 'aria-label': 'Walk along the path and add up the integral', onclick: () => startWalk(true) }, 'Walk');
  const dock = h('div', { class: 'vol-dock', id: 'volume-dock' }, pulseBtn, repeatBtn, walkBtn, carryBtn, tIn, dockGap, showBtn);
  const fluidBtn = h('button', { type: 'button', class: 'chip', id: 'volume-fluid', 'aria-pressed': 'false', 'aria-label': 'Fluid: paint the lower plane with the colour of f(z) and let dots follow its flow', onclick: () => setFluid(!state.fluid) }, 'Fluid');
  const topBar = h('div', { class: 'vol-top' }, viewSeg, fluidBtn);
  // the one legend of the picture, and one sentence about what is moving
  const legendText = h('span', { id: 'volume-legend-text' }), doingText = h('span', { id: 'volume-doing', role: 'status' });
  const captionEl = h('p', { class: 'vol-caption', id: 'volume-caption' }, legendText, ' ', doingText);
  // the tools of "Draw a path": the pieces of the fluid page's contour builder
  const toolBtns = {};
  const drawBox = h('div', { class: 'vol-draw', id: 'volume-draw', role: 'group', 'aria-label': 'Pieces of the path', hidden: true });
  for (const [id, label] of [['line', 'Straight line'], ['bend', 'Bendy curve'], ['arc', 'Arc of a circle'], ['circle', 'Full circle']]) {
    toolBtns[id] = h('button', { type: 'button', class: 'vol-tool', id: 'volume-tool-' + id, 'aria-label': label, title: label, 'aria-pressed': 'false', onclick: () => setTool(drawing() && state.tool === id ? null : id) }, icon(id));
    drawBox.append(toolBtns[id]);
  }
  const undoBtn = h('button', { type: 'button', class: 'vol-tool', id: 'volume-undo', 'aria-label': 'Undo the last piece', title: 'Undo the last piece', onclick: () => { if (contour.removeLast()) { if (editor) editor.clearActive(); contourChanged('remove'); } } }, icon('undo'));
  const newBtn = h('button', { type: 'button', class: 'vol-tool', id: 'volume-new', 'aria-label': 'Clear the path and draw a new one', title: 'Clear the path and draw a new one', onclick: () => { if (editor) { editor.closePopover(); editor.clearActive(); } contour.clear(); contourChanged('remove'); setTool(state.tool); } }, 'New');
  drawBox.append(undoBtn, newBtn);
  const over = h('canvas', { class: 'vol-over', 'aria-hidden': 'true' });
  const wrap = h('div', { class: 'vol-wrap' }, viewHost, over, handleHost, topBar, captionEl, drawBox, heightBox, dock);
  const hint = h('p', { class: 'vol-hint', id: 'volume-hint' });
  const stageFig = h('figure', { class: 'panel vol-stage' }, wrap, hint);

  // under the picture: the numbers at z, and what to look at
  const readout = h('dl', { class: 'readout vol-readout', id: 'volume-readout' });
  const travelLine = h('p', { class: 'vol-small', id: 'volume-travel-line' });
  const outLoop = h('div', { id: 'volume-out-loop' }), outRes = h('div', { id: 'volume-out-res' }), outPolya = h('div', { id: 'volume-out-polya' });
  const loopBox = h('div', { class: 'readout vol-loop', id: 'volume-loop', hidden: true }, outLoop, outRes, outPolya);
  const readPanel = h('section', { class: 'panel', 'aria-label': 'The point z' }, readout, travelLine, loopBox);
  const explain = h('div', { class: 'callout vol-explain', id: 'volume-explain' });
  const under = h('div', { class: 'vol-under' }, readPanel, h('div', null, explain, h('p', { class: 'vol-hint vol-ray-line' }, RAY_LINE)));

  const href = (r) => (ctx.href ? ctx.href(r) : '#' + r);
  // the fluid page on the same function, with the drawn path when there is one
  const FLOW_IDS = { sq: 'sq', recip: 'recip', exp: 'exp', sin: 'sin', mobius: 'mobius' };
  function flowRoute() {
    const id = FLOW_IDS[state.fn.id] || (state.fn.id === 'custom' && String(state.fn.src || '').replace(/\s+/g, '') === '1/(z^2+1)' ? 'lorentz' : '');
    if (!id) return 'flow';
    const code = state.path.kind === 'contour' && contour.count ? contour.encode() : '';
    return 'flow-' + id + (code && code.length < 100 ? '~' + code : '');
  }
  const flowLink = h('a', { class: 'station-link', id: 'volume-link-flow', href: href('flow') }, 'The same function as a flat fluid, with more flows');
  const links = h('nav', { class: 'station-links', 'aria-label': 'Related places' },
    flowLink,
    h('a', { class: 'station-link', id: 'volume-link-graph4d', href: href('graph4d') }, 'The same function as a 4D graph'),
    h('a', { class: 'station-link', id: 'volume-link-mappings', href: href('mappings') }, 'Two planes side by side'),
    h('a', { class: 'station-link', id: 'volume-link-lab', href: href('lab') }, 'Draw shapes in the Mapping Lab'));
  el.append(header, rows, customForm, customError, stageFig, under, links);

  // ---------------------------------------------------------------- the 3D view
  const view = createView3D(viewHost, { grid: false, axes: false, autoFrame: false, hint: false, cameraPosition: [4, 5, 8], target: CENTER,
    label: 'The z-plane below and the w-plane above, with rays from z to f(z)' });
  viewHost.setAttribute('aria-describedby', 'volume-hint');
  const live = !view.unavailable;
  const stage = live ? createStage(view, { coarse }) : null;
  // The frame clock (frame(), further down) is registered with the view only while something moves: the view keeps
  // asking for animation frames for as long as it has a frame callback. wake() starts the clock for at least one
  // frame; render() also asks for a drawing. With nothing moving the page asks for no frames at all.
  let stopFrame = null, fresh = false;
  function wake() { fresh = true; if (!stopFrame && live && !disposed) stopFrame = view.onFrame(frame); }
  const render = () => { wake(); view.requestRender(); };
  if (live) {
    // A drawing the view starts by itself (a resize, a theme change, coming back on screen) has not had its layout
    // and labels placed by frame(): give it one more frame that has.
    const before = view.scene.onBeforeRender;
    view.scene.onBeforeRender = function onBefore(...args) { if (!stopFrame) wake(); return before.apply(this, args); };
    view.controls.addEventListener('change', wake);          // a turn by hand, its glide to rest, Slow orbit
    const types = ['pointerdown', 'keydown', 'input', 'change', 'click'];
    for (const t of types) el.addEventListener(t, wake, true);
    cleanups.push(() => { view.controls.removeEventListener('change', wake); for (const t of types) el.removeEventListener(t, wake, true); if (stopFrame) { stopFrame(); stopFrame = null; } });
  }
  if (stage) stage.setGutter(46, 56, 58);                          // the height slider is docked on the right edge
  const fluid = stage ? createFluid(stage, { coarse }) : null;
  const contour = createContour();                         // the path of "Draw a path" (empty until that input is chosen)
  const flowPulse = createPulse({ max: coarse ? 3000 : 6000 });   // the dots of a pulse sent along the flow
  const octx = over.getContext('2d');
  let overShown = false, lastPick = { re: 0, im: 0 }, walking = false, pulseAge = 0, pulsing = false;
  const toPx = (z) => stage.screenOf(z);
  const toZ = (x, y) => { const z = stage.pickZ(x, y, true); if (z) lastPick = z; return z || lastPick; };
  const drawing = () => state.path.kind === 'contour' && !!editor && !!editor.tool;
  const editor = live ? createContourEditor({ contour, host: wrap, toPx, toZ, snapPx: 22, onChange: (why) => contourChanged(why) }) : null;
  if (editor) cleanups.push(() => editor.destroy());
  if (stage) {
    const themed = stage.root.userData.themeRefresh;
    stage.root.userData.themeRefresh = () => { themed(); fluid.refreshTheme(); wake(); };
    cleanups.push(() => fluid.dispose());
  }
  hint.textContent = live
    ? (coarse ? 'Drag a handle to move or resize the input; tap it for its numbers. Tap the lower plane to put z there. One finger turns the view, two fingers pan and zoom.'
      : 'Drag a handle to move or resize the input; click it for its numbers. Click the lower plane to put z there. Drag elsewhere to turn the view. Pinch, or hold Ctrl and scroll, to zoom.')
    : 'The 3D picture needs WebGL. The numbers and the sentences below still follow every control.';
  if (!live) { heightBox.hidden = true; pulseBtn.disabled = true; repeatBtn.disabled = true; topBar.hidden = true; carryBtn.hidden = true; captionEl.hidden = true; }
  else if (reduced()) { repeatBtn.disabled = true; repeatBtn.title = 'Off while your system asks for reduced motion'; }

  // ---- camera
  const cam = { theta: VIEWS.three.theta, phi: VIEWS.three.phi, fov: VIEWS.three.fov, margin: VIEWS.three.margin, zoom: 1, pan: new THREE.Vector3(), tween: null };
  const sph = new THREE.Spherical(), off = new THREE.Vector3(), vRight = new THREE.Vector3(), vUp = new THREE.Vector3();
  const aspect = () => (viewHost.clientHeight > 2 ? viewHost.clientWidth / viewHost.clientHeight : 1.25);
  const dirOf = (theta, phi) => [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)];
  const isFlat = () => state.view === 'flat';
  function setClip(d) {
    const c = view.camera;
    c.near = Math.max(0.05, d / 60);
    c.far = d * 6 + 20;
    c.updateProjectionMatrix();
  }
  function applyCam() {
    if (!live || isFlat()) return;
    const c = view.camera, k = view.controls;
    const d = fitDistance(dirOf(cam.theta, cam.phi), cam.fov, aspect(), cam.margin) * cam.zoom;
    c.fov = cam.fov;
    c.aspect = aspect();
    setClip(d);
    k.target.set(...CENTER).add(cam.pan);
    k.minDistance = 0; k.maxDistance = Infinity;
    sph.set(d, clamp(cam.phi, 0.002, PI - 0.002), cam.theta);
    c.position.setFromSpherical(sph).add(k.target);
    k.minDistance = d / cam.zoom * 0.3;
    k.maxDistance = d / cam.zoom * 2.4;
    k.update();
    render();
  }
  function readCam() {                                      // after the reader turned, panned or zoomed: take the pose back from the camera
    if (isFlat()) return;
    off.copy(view.camera.position).sub(view.controls.target);
    sph.setFromVector3(off);
    cam.theta = sph.theta; cam.phi = sph.phi;
    cam.pan.copy(view.controls.target).sub(off.set(...CENTER));
    const fit = fitDistance(dirOf(cam.theta, cam.phi), cam.fov, aspect(), cam.margin);
    cam.zoom = clamp(sph.radius / fit, 0.3, 2.4);
    densitySoon();
  }
  function pressView(id) {
    state.view = id;
    for (const [k, b] of viewBtns) b.setAttribute('aria-pressed', String(k === id));
  }
  function goView(id, instant = false) {
    const v = VIEWS[id];
    if (!v) return;
    const wasFlat = isFlat();
    pressView(id);
    el.classList.toggle('vol-flat', id === 'flat');
    if (!live) return;
    const k = view.controls;
    if (id !== 'three' && state.orbit) setOrbit(false);       // a fixed view stands still
    if (id === 'flat') {                                    // two fixed cameras, straight above: the stage sets them every frame
      cam.tween = null;
      k.enabled = false;
      k.minDistance = 0; k.maxDistance = Infinity; k.minPolarAngle = 0;
      stage.setFlatWindow(1, 0, 0);
      stage.setFlatInsets(62, 46, 60);                       // room for the projection row, the height slider and the dock
      stage.setLayout('flat');
      densitySoon();
      return;
    }
    k.enabled = true;
    k.minPolarAngle = 0.002;
    stage.setLayout('volume');
    if (instant || reduced() || wasFlat) {
      cam.tween = null;
      Object.assign(cam, { theta: v.theta, phi: v.phi, fov: v.fov, margin: v.margin, zoom: 1 });
      cam.pan.set(0, 0, 0);
      applyCam();
      if (v.layout) stage.setLayout(v.layout);
      densitySoon();
      return;
    }
    readCam();
    let dTheta = v.theta - cam.theta;
    dTheta -= 2 * PI * Math.round(dTheta / (2 * PI));       // the short way round
    cam.tween = { u: 0, layout: v.layout || 'volume', pan: cam.pan.clone(), from: { theta: cam.theta, phi: cam.phi, fov: cam.fov, margin: cam.margin, zoom: cam.zoom }, to: { theta: cam.theta + dTheta, phi: v.phi, fov: v.fov, margin: v.margin, zoom: 1 } };
    wake();
  }
  function setOrbit(on) {
    state.orbit = !!on;
    if (!live) return;
    if (state.orbit && (state.view === 'top' || isFlat())) goView('three', true);
    else if (state.orbit) pressView('three');                // the orbit turns away from Side or Front: that is free orbit
    view.controls.autoRotate = state.orbit;
    view.controls.autoRotateSpeed = 0.7;
    render();
  }
  // A move to a view that is cut short. The camera cannot stop part of the way under a chip that names a pose it
  // never reached: a zoom or a pan finishes the move first; a press that needs the picture to hold still (a handle, a
  // sketch) stops it where it is, and that is free orbit.
  const finishTween = () => { if (cam.tween) goView(state.view, true); };
  const cancelTween = () => { if (cam.tween) { cam.tween = null; pressView('three'); } };
  // Zoom and pan from the wheel, the trackpad and the keys. factor < 1 comes closer.
  function zoomBy(factor) {
    if (!live) return;
    finishTween();
    if (isFlat()) { const f = stage.flat; stage.setFlatWindow(f.zoom * factor, f.cx, f.cy); } else { readCam(); cam.zoom = clamp(cam.zoom * factor, 0.3, 2.4); applyCam(); }
    densitySoon();
    render();
  }
  function panBy(px, py) {                                  // move the picture by (px, py) pixels on screen
    if (!live) return;
    finishTween();
    if (isFlat()) {
      const f = stage.flat, paneH = f.side ? viewHost.clientHeight : viewHost.clientHeight / 2, paneW = f.side ? viewHost.clientWidth / 2 : viewHost.clientWidth;
      const unit = 2 * 2 * 1.14 * f.zoom / Math.min(1, paneW / paneH) / paneH / stage.scale;      // z units per pixel
      stage.setFlatWindow(f.zoom, f.cx - px * unit, f.cy + py * unit);
    } else {
      const c = view.camera, k = view.controls;
      const unit = 2 * c.position.distanceTo(k.target) * Math.tan(c.fov * PI / 360) / Math.max(2, viewHost.clientHeight);
      vRight.setFromMatrixColumn(c.matrix, 0); vUp.setFromMatrixColumn(c.matrix, 1);
      off.set(0, 0, 0).addScaledVector(vRight, -px * unit).addScaledVector(vUp, py * unit);
      k.target.add(off); c.position.add(off);
      k.update();
      readCam();
    }
    render();
  }
  if (live) {
    const k = view.controls;
    k.enablePan = true;                                      // two fingers (or the right button) pan; one finger turns
    k.minPolarAngle = 0.002;
    k.maxPolarAngle = PI * 0.6;
    const onStart = () => {
      cam.tween = null;
      if (state.view === 'top') { stage.setLayout('volume'); setClip(view.camera.position.distanceTo(k.target)); }
      if (!isFlat()) pressView('three');                     // turning by hand is free orbit
    };
    const onEnd = () => readCam();
    k.addEventListener('start', onStart);
    k.addEventListener('end', onEnd);
    cleanups.push(() => { k.removeEventListener('start', onStart); k.removeEventListener('end', onEnd); });
    const onKey = (e) => {
      if (e.target !== viewHost || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '0' || e.key === 'Home') goView(isFlat() ? 'flat' : 'three', true);
      else if (isFlat()) {
        const d = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
        if (d) panBy(d[0], d[1]); else if ('+='.includes(e.key)) zoomBy(0.88); else if ('-_'.includes(e.key)) zoomBy(1.14);
      } else if (e.key.startsWith('Arrow') || '+=-_'.includes(e.key)) { cam.tween = null; onStart(); readCam(); }
    };
    viewHost.addEventListener('keydown', onKey);
    // The wheel: a pinch on a trackpad arrives as Ctrl + wheel and zooms. Without Ctrl the page scrolls, unless the
    // picture has the focus: then two fingers on a trackpad pan it and a mouse wheel zooms it.
    const onWheel = (e) => {
      const pinch = e.ctrlKey || e.metaKey;
      if (!pinch && !wrap.contains(document.activeElement)) return;
      e.preventDefault();
      e.stopPropagation();
      const trackpad = !pinch && e.deltaMode === 0 && (e.deltaX !== 0 || Math.abs(e.deltaY) < 50);
      if (trackpad) panBy(-e.deltaX, -e.deltaY);
      else zoomBy(Math.exp(clamp(e.deltaY * (pinch ? 0.01 : 0.0018), -0.4, 0.4)));
    };
    viewHost.addEventListener('wheel', onWheel, { capture: true, passive: false });
    cleanups.push(() => { viewHost.removeEventListener('keydown', onKey); viewHost.removeEventListener('wheel', onWheel, { capture: true }); });
    if (typeof ResizeObserver === 'function') {
      // Slow orbit turns the camera inside the controls: take the pose back first, or the resize would snap the view
      // to where the orbit began.
      const ro = new ResizeObserver(() => { if (disposed) return; wake(); if (!cam.tween) { if (k.autoRotate) readCam(); applyCam(); } });
      ro.observe(viewHost);
      cleanups.push(() => ro.disconnect());
    }
  }

  // ---------------------------------------------------------------- the picture
  let path = null, images = null, facts = {}, sampleCount = 0, lastTarget = 0;
  const dens = () => (state.rich ? { n: 480, rays: 120, sparks: coarse ? 2600 : 7000 } : { n: 240, rays: 48, sparks: 0 });
  // How many sample points a region shows: more when the reader comes closer, fewer on a phone.
  function regionTarget() {
    const zoom = live ? (isFlat() ? stage.flat.zoom : cam.zoom) : 1;
    const base = coarse ? 240 : state.rich ? 1100 : 620;
    return Math.round(clamp(base / (zoom * zoom), base * 0.5, coarse ? 640 : state.rich ? 3600 : 2200));
  }
  let densityTimer = 0;
  function densitySoon() {
    if (!isRegion(state.path.kind) || densityTimer) return;
    densityTimer = setTimeout(() => {
      densityTimer = 0;
      if (disposed || !isRegion(state.path.kind)) return;
      const t = regionTarget();
      if (Math.abs(t - lastTarget) > 0.15 * lastTarget) inputDirty = true;
      if (live) render();
    }, 220);
  }
  cleanups.push(() => clearTimeout(densityTimer));

  function readLab() {
    const out = [];
    try {
      const specs = store && store.get('lab.strokes', null);
      let points = 0;
      for (const spec of Array.isArray(specs) ? specs : []) {
        for (const c of specToCurves(spec)) {
          const pts = (c && c.points) || [];
          if (pts.length < 2 || points + pts.length > 4000) continue;
          const stride = Math.ceil(pts.length / 200);
          out.push(pts.filter((q, i) => i % stride === 0 || i === pts.length - 1));
          points += pts.length;
        }
      }
    } catch { /* an unreadable drawing is no drawing */ }
    return out;
  }

  const regionOf = () => {
    const q = state.path;
    if (q.kind === 'patch') return { kind: 'patch', c: q.c, a: q.a, b: q.b };
    if (q.kind === 'disk') return { kind: 'disk', c: q.c, r: q.p };
    return { kind: 'annulus', c: q.c, r0: q.r0, r: q.p };
  };
  function buildPath() {
    const d = dens(), kind = state.path.kind, R = state.fn.R;
    if (kind === 'none') return null;
    if (kind === 'sketch') return state.sketch && state.sketch.length > 1 ? pathFromCurves([state.sketch], 'sketch') : null;
    if (kind === 'lab') return pathFromCurves(labCurves, 'lab');
    if (kind === 'contour') return contourPath();
    if (isRegion(kind)) return regionOutline(regionOf(), 96);
    return samplePath(kind, state.path.p, R, d.n, state.path.c);
  }
  // The drawn path as the picture's path: points evenly spaced by arc length, so the clock t of the traveller is the
  // fraction of the length walked, the same t as the running sum of the integral.
  function contourPath() {
    if (!contour.count || !(contour.length() > 0)) return null;
    const pts = contour.points(dens().n).map((q) => ({ re: q.re, im: q.im }));
    if (contour.closed) pts.push({ re: pts[0].re, im: pts[0].im });
    const made = pathFromCurves([pts], 'contour');
    made.closed = contour.closed;
    return made;
  }
  const valueFn = (b) => (z) => { let v; try { v = state.fn.values(z)[b]; } catch { v = null; } return v || NANC; };
  const derivOf = (b, z) => { const d = derivAt(valueFn(b), z); return d && d.ok ? { re: d.re, im: d.im } : null; };
  const colourOf = (w, d, i, n) => (state.shade === 'stretch' ? (d ? stretchColor(Math.hypot(d.re, d.im)) : GREY) : state.shade === 't' ? timeColor(n > 1 ? i / (n - 1) : 0) : argColor(w));

  // The points that carry a disc: the lattice of a region, the crossings of a grid, or beads along a path.
  function buildItems() {
    const kind = state.path.kind, R = state.fn.R, region = isRegion(kind);
    let pts = [], eps = 0.05 * R, ends = false;
    if (region) {
      const g = regionOf();
      lastTarget = regionTarget();
      const hh = regionSpacing(g, lastTarget / Math.max(1, state.fn.names.length));
      pts = sampleRegion(g, hh);
      eps = 0.42 * hh; ends = true;
    } else if (kind === 'grid') {
      const a = state.path.p;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) pts.push({ re: -a + 2 * a * i / 8, im: -a + 2 * a * j / 8 });
      eps = 0.3 * (2 * a / 8); ends = true;
    } else if (path && kind !== 'none') {
      const n = path.z.length, N = Math.min(n - 1, coarse ? 36 : 60);
      let len = 0;
      for (let i = 0; i + 1 < n; i++) if (!path.pen[i]) len += Math.hypot(path.z[i + 1].re - path.z[i].re, path.z[i + 1].im - path.z[i].im);
      for (let q = 0; q < N; q++) pts.push(path.z[Math.round(q * (n - 1) / N)]);
      eps = clamp(0.4 * len / Math.max(1, N), 0.012 * R, 0.06 * R);
    } else return null;
    const items = [];
    let outside = false;
    pts.forEach((z, i) => {
      let vals; try { vals = state.fn.values(z); } catch { vals = []; }
      vals.forEach((w, b) => {
        if (!finiteC(w)) return;
        if (Math.abs(w.re) > R || Math.abs(w.im) > R) outside = true;
        const d = derivOf(b, z);
        items.push({ z, w, d, col: colourOf(w, d, i, pts.length), pale: b > 0 });
      });
    });
    return { items, eps, ends, rays: region, count: pts.length, outside };
  }

  function rebuildInput() {
    const kind = state.path.kind, R = state.fn.R, region = isRegion(kind);
    path = buildPath();
    images = path && path.z.length > 1 ? imageOf(state.fn, path) : null;
    if (!images) { path = null; facts = { kind: kind === 'sketch' || kind === 'contour' ? 'none' : kind }; if (stage) stage.clearPath(); }
    else if (region) {
      if (stage) stage.setPath(path, images, { curtain: false, rays: 0, thin: true });
      facts = { kind, region: true, multi: state.fn.names.length > 1 };
    } else {
      const img = images[0];
      const many = kind === 'grid' || kind === 'lab';
      const fast = many ? null : fastestOf(path, img, R);
      let breaks = 0, offWin = false;
      for (let i = 0; i + 1 < path.z.length; i++) if (img.brk[i] && !path.pen[i]) breaks += 1;
      for (const w of img.w) if (finiteC(w) && (Math.abs(w.re) > R || Math.abs(w.im) > R)) { offWin = true; break; }
      const flatSpeed = fast && Math.abs(fast.stretch - stretchAt(path, img, Math.floor(path.z.length / 3))) < 1e-3 * (1 + fast.stretch)
        && Math.abs(fast.stretch - stretchAt(path, img, Math.floor(path.z.length * 0.77))) < 1e-3 * (1 + fast.stretch);
      facts = {
        kind, p: state.path.p, closed: path.closed, breaks, off: offWin, offCentre: kind === 'circle' && Math.hypot(state.path.c.re, state.path.c.im) > 1e-9,
        winds: path.closed ? winding(img.w, img.brk.subarray(0, img.brk.length - 1), true) : null,
        fastest: fast && !flatSpeed ? { z: path.z[fast.i], stretch: fast.stretch, i: fast.i } : null,
      };
      // a grid shows rays from its crossings only: a line of the grid has 9 crossings, evenly spaced along its samples
      const perLine = kind === 'grid' ? path.pen.indexOf(1) + 1 : 0;
      let colorOf = null;
      if (state.shade === 'stretch') { const ds = path.z.map((z) => derivOf(0, z)); colorOf = (i) => (ds[i] ? stretchColor(Math.hypot(ds[i].re, ds[i].im)) : GREY); }
      if (stage) stage.setPath(path, images, { shade: state.shade === 'arg' ? 'arg' : 't', colorOf, rays: dens().rays, curtain: !many, thin: many, fastest: fast && !flatSpeed ? fast : null, nodes: perLine > 8 ? (perLine - 1) / 8 : 0, perLine });
    }
    const made = buildItems();
    sampleCount = made ? made.count : 0;
    if (made && region) facts.off = made.outside;
    if (stage) { stage.setDiscs(made ? made.items : null, made || {}); stage.setRays(state.rays); }
    syncSparks();
    showTraveller();
    renderExplain();
    showLoop();
    syncDock();
    refreshHandleNames();
    if (live) render();
  }

  function syncSparks() {
    if (!stage) return;
    const d = dens();
    const on = state.rich && state.flow && d.sparks > 0;
    stage.setSparks(on ? d.sparks : 0, { path, images, everywhere: false });
  }

  function renderExplain() {
    explain.replaceChildren();
    const lines = [ABOUT[state.fn.id] || ABOUT.custom, ...describe(state.fn.id, facts), ...(stage ? describeMarks(stage.marks) : [])];
    if (state.paint) lines.push('With both planes coloured, the $z$-plane is painted with the colour of $f(z)$ and the $w$-plane with the colour of $w$ itself, so every ray joins two points of the same colour.');
    for (const line of lines) explain.append(rich(h('p', null), line));
  }

  // ---- the probe, and the frame that rides its ray
  const probeEps = () => 0.09 * state.fn.R;
  const fmtPolar = (w) => `|·| = ${fmtNum(Math.hypot(w.re, w.im), 3)}, Arg = ${deg(Math.atan2(w.im, w.re))}`;
  let probeVals = [], probeD = null;
  function showFrame() {
    if (!stage) return;
    const w = probeVals[0];
    stage.setFrame(state.probe, finiteC(w) ? w : null, probeD && probeD.ok ? probeD : null, state.lift, probeEps());
  }
  function showProbe() {
    const z = state.probe;
    if (stage) probeVals = stage.setProbe(z); else { try { probeVals = state.fn.values(z); } catch { probeVals = []; } }
    probeD = finiteC(probeVals[0]) ? derivAt(valueFn(0), z) : null;
    showFrame();
    readout.replaceChildren();
    const row = (k, cls, main, sub) => readout.append(h('dt', { class: cls }, k), h('dd', null, main, sub ? h('span', { class: 'vol-sub' }, sub) : null));
    row('z', 'vol-k-in', fmtCart(z, 3), fmtPolar(z));
    probeVals.forEach((w, b) => {
      const name = b === 0 ? (state.fn.names[0] === 'f(z)' ? 'f(z)' : state.fn.names[0]) : state.fn.names[b];
      if (finiteC(w)) row(name, 'vol-k-out', fmtCart(w, 3), fmtPolar(w) + (Math.abs(w.re) > state.fn.R || Math.abs(w.im) > state.fn.R ? ' (off the window)' : ''));
      else row(name, 'vol-k-out', 'no value here', 'the ray has nowhere to land');
    });
    const fw = frameWords(probeD);
    row('f′(z)', 'vol-k-out', fw.main || fmtCart(probeD, 3), fw.sub);
    syncPopValues();
    if (live) render();
    return probeVals;
  }
  function moveProbe(z) {
    const R = state.fn.R;
    state.probe = { re: clamp(z.re, -R, R), im: clamp(z.im, -R, R) };
    const vals = showProbe();
    if (tone && finiteC(vals[0])) tone.set(toneOf(vals[0]));
  }

  // ---- one point along the path
  let tone = null;
  const toneOn = () => { if (!tone) { try { tone = voice({}); } catch { tone = null; } } };
  const toneOff = () => { if (tone) { try { tone.stop(); } catch { /* silent */ } tone = null; } };
  const travels = () => !!path && !isRegion(state.path.kind) && state.path.kind !== 'grid' && state.path.kind !== 'lab';
  function showTraveller() {
    if (!travels() || state.t <= 0) { if (stage) stage.setTraveller(null); travelLine.textContent = ''; travelLine.hidden = true; return; }
    const z = pointAt(path, state.t);
    let vals = [];
    try { vals = state.fn.values(z); } catch { vals = []; }
    if (stage) stage.setTraveller(z, vals);
    const { i } = locate(path, state.t);
    const s = stretchAt(path, images[0], i);
    const w = vals[0];
    travelLine.hidden = false;
    travelLine.textContent = `On the path at t = ${fmtNum(state.t, 2)}: z = ${fmtCart(z, 2)}, f(z) = ${finiteC(w) ? fmtCart(w, 2) : 'no value'}`
      + (Number.isFinite(s) ? `. The image moves ${fmtNum(s, 2)} times as fast as z.` : '.');
    if (tone && finiteC(w)) tone.set(toneOf(w));
  }
  function syncDock() {
    const on = travels();
    tIn.hidden = !on;
    dockGap.hidden = on;
    walkBtn.hidden = !(on && state.path.kind === 'contour') || !live;
    repeatBtn.hidden = state.path.kind === 'contour';         // a drawn path has Walk in the place of Repeat
    drawBox.hidden = state.path.kind !== 'contour' || !live;
    undoBtn.disabled = !contour.count;
    newBtn.disabled = contour.empty;
    tIn.value = String(state.t);
    liftIn.value = String(state.lift);
    const kind = state.path.kind;
    pulseBtn.setAttribute('aria-label', kind === 'none' ? 'Pulse: send the point z up its ray' : `Pulse: send the points of the ${INPUT_NAMES[kind]} up their rays`);
  }

  // ---- the height of the slice, and the pulse
  const waves = [-1, -1, -1];                                // the clock of each wave: below 0 it is not flying, 1 is landed
  let repeatClock = 0, byWave = false;
  function setLift(s) {
    state.lift = clamp(s, 0, 1);
    if (stage) stage.setLift(state.lift);
    showFrame();
    const txt = 't = ' + fmtNum(state.lift, 2);
    const out = heightBox.firstChild;
    if (out.textContent !== txt) out.textContent = txt;
    liftIn.setAttribute('aria-valuetext', `t = ${fmtNum(state.lift, 2)}: ${state.lift <= 0 ? 'on the z-plane' : state.lift >= 1 ? 'on the w-plane' : 'between the planes'}`);
    if (live) render();
  }
  function stopWaves() {
    waves.fill(-1);
    byWave = false;
    flowPulse.clear();
    pulsing = false;
    if (stage) stage.setWaves(-1, -1, -1, state.lift > 0.001 ? state.lift : -1);
    syncCaption();
  }
  // The points a pulse sent along the flow starts from: the input on show.
  function pulsePoints() {
    const kind = state.path.kind, R = state.fn.R;
    if (isRegion(kind)) {
      const g = regionOf(), c = g.c;
      return sampleRegion(g, regionSpacing(g, coarse ? 500 : 1100)).map((z) => ({ re: z.re, im: z.im, hue: ((Math.atan2(z.im - c.im, z.re - c.re) / (2 * PI)) % 1 + 1) % 1 }));
    }
    if (kind === 'contour' && contour.count) return pulseShape('contour', { contour, n: coarse ? 600 : 1100 });
    if (path && kind !== 'none') {
      const n = path.z.length, m = Math.min(n, coarse ? 400 : 700), out = [];
      for (let q = 0; q < m; q++) { const z = path.z[Math.round(q * (n - 1) / Math.max(1, m - 1))]; out.push({ re: z.re, im: z.im, hue: (q / m) % 1 }); }
      return out;
    }
    return pulseShape('point', { centre: state.probe, drop: 0.03 * R, n: 900 });
  }
  const flowVelocity = (z) => (Math.abs(z.re) > 1.05 * state.fn.R || Math.abs(z.im) > 1.05 * state.fn.R ? null : fluid.velocity(z));
  // One pulse at a time. Every pulse starts clean: the dots and discs of the one before are cleared and the slice goes
  // back to the z-plane, whether it was pressed or came from Repeat.
  function pulse() {
    if (!live) return;
    walking = false;
    waves.fill(-1);
    flowPulse.clear();
    repeatClock = 0;
    pulseAge = 0;
    pulsing = true;
    if (state.carry === 'flow') {
      byWave = false;
      setLift(0);
      liftIn.value = '0';
      stage.setWaves(-1, -1, -1, -1);
      flowPulse.emit({ points: pulsePoints(), mode: 'flow', still: reduced() });
    } else if (reduced()) {                                  // no flight: step the slice up instead
      byWave = false;
      setLift(state.lift < 0.25 ? 0.5 : state.lift < 0.75 ? 1 : 0);
      liftIn.value = String(state.lift);
      stage.setWaves(-1, -1, -1, state.lift > 0.001 ? state.lift : -1);
      pulsing = false;
    } else {
      setLift(0);
      waves[0] = 0;
      byWave = true;
    }
    syncCaption();
    render();
  }
  function setRepeat(on) {
    state.repeat = !!on && live && !reduced();
    repeatBtn.setAttribute('aria-pressed', String(state.repeat));
    if (live) { repeatBtn.disabled = reduced(); repeatBtn.title = reduced() ? 'Off while your system asks for reduced motion' : ''; }
    repeatClock = 0;
    if (state.repeat) pulse();
  }
  function setCarry(c, quiet = false) {
    state.carry = c === 'flow' ? 'flow' : 'up';
    carryBtn.textContent = state.carry === 'up' ? 'Up the rays' : 'Along the flow';
    carryBtn.setAttribute('aria-label', state.carry === 'up' ? 'A pulse goes up the rays, from z to f(z). Press to send it along the flow instead.' : 'A pulse is carried along the flow on the lower plane. Press to send it up the rays instead.');
    stopWaves();
    if (quiet) return;
    if (live && !reduced()) pulse(); else if (live) render();
  }

  // ---------------------------------------------------------------- the fluid floor, the legend and the sentence
  function setFluid(on, quiet = false) {
    state.fluid = !!on && live;
    fluidBtn.setAttribute('aria-pressed', String(state.fluid));
    if (!live) return;
    setPaint(state.fluid);                                   // the floor takes the colour of f(z) with the dots
    fluid.setOn(state.fluid);
    if (state.fluid && reduced()) fluid.still();
    syncCaption();
    if (!quiet) syncUrl();
    render();
  }
  const FROM = { none: 'at z', circle: 'on the circle', disk: 'in the disk', annulus: 'in the ring', patch: 'in the patch', contour: 'on your path', sketch: 'on your sketch', lab: 'on your drawing', grid: 'on the grid' };
  function syncCaption() {
    const shade = { arg: 'direction of f(z)', stretch: 'the stretch |f′(z)|', t: 'place along the path' }[state.shade];
    const legend = state.fluid ? 'Colour: direction of f(z). Dots: follow its mirror image, the Pólya field. Height: z rises to f(z).'
      : state.paint ? 'Colour: direction of f(z). Height: z rises to f(z).'
        : `Height: z rises to f(z). Ray colour: ${shade}.`;
    let doing = '';
    const kind = state.path.kind;
    if (pulsing) {
      const from = FROM[kind] || 'on the ' + INPUT_NAMES[kind];
      doing = state.carry === 'flow' ? `Pulse: the dots start ${from}. The Pólya field carries them across the lower plane.`
        : `Pulse: the points start ${from}. Each one flies up its ray from z to f(z).`;
    } else if (kind === 'contour' && live) {
      doing = drawing() ? (contour.count ? 'Tap or drag to add a piece. Bring the end back to the start to close the loop.' : 'Tap or drag on the lower plane to start a path.')
        : contour.closed ? 'A closed loop: drag its points, or press New. The box adds up f(z)·Δz.'
          : contour.count ? 'Drag the points, or pick a piece on the left to add more. The box adds up f(z)·Δz.' : 'Pick a piece on the left, then tap the lower plane.';
    }
    if (legendText.textContent !== legend) legendText.textContent = legend;
    if (doingText.textContent !== doing) doingText.textContent = doing;
  }

  // ---------------------------------------------------------------- Draw a path: the contour, its integral and the walk
  let report = null, reportKey = '';
  // The poles the residue theorem may use: only where every marked point is a pole (no cut, no essential point).
  function polesOf() {
    if (state.fn.seam) return null;
    if (stage) { const sing = stage.marks.singular || []; return sing.some((q) => q.kind !== 'pole' && q.kind !== 'removable') ? null : sing.filter((q) => q.kind === 'pole').map((q) => q.at); }
    return state.fn.numericSeams ? null : state.fn.poles;
  }
  function loopNow() {
    const key = `${contour.version}|${state.fn.id}|${state.fn.src || ''}`;
    if (key !== reportKey) { reportKey = key; report = loopReport(valueFn(0), contour, { poles: polesOf(), steps: coarse ? 56 : 84 }); }
    return report;
  }
  function showLoop() {
    const on = state.path.kind === 'contour';
    loopBox.hidden = !on;
    if (!on) return;
    const rep = loopNow(), lines = loopLines(rep, contour);
    outLoop.textContent = lines.loop; outRes.textContent = lines.res; outPolya.textContent = lines.polya;
    delete outLoop.dataset.re; delete outLoop.dataset.im;
    outLoop.dataset.closed = String(contour.closed);
    if (lines.val) { outLoop.dataset.re = String(rep.total.re); outLoop.dataset.im = String(rep.total.im); }
    wrap.dataset.contour = contour.encode();
  }
  function setTool(id) {
    if (id) state.tool = id;
    if (editor) editor.tool = state.path.kind === 'contour' ? id : null;
    for (const k of Object.keys(toolBtns)) toolBtns[k].setAttribute('aria-pressed', String(drawing() && k === state.tool));
    el.classList.toggle('vol-armed', state.armed || drawing());
    if (live) view.canvas.style.touchAction = state.armed || drawing() ? 'none' : (coarse ? 'pan-y' : 'none');
    syncCaption();
    wake();
  }
  function contourChanged(why) {
    if (why === 'close') { cue('snap'); setTool(null); } else if (why === 'add') cue('tick');
    if (why !== 'select') {
      inputDirty = true;
      walking = false;
      if (why !== 'drag') { try { if (store) store.set(CONTOUR_KEY, contour.toJSON()); } catch { /* not saved */ } }
    }
    syncCaption();
    wake();
  }
  // The path that "Draw a path" opens with: the last one drawn (here or on the fluid page), else a circle.
  function openContour() {
    if (!contour.empty) return;
    let saved = null;
    try { saved = store && store.get(CONTOUR_KEY, null); } catch { saved = null; }
    const R = state.fn.R;
    try { if (saved && Array.isArray(saved.segs) && saved.segs.length) contour.load(saved); } catch { contour.clear(); }
    const b = contour.count ? contour.bbox() : null;
    if (!b || Math.max(Math.abs(b.x0), Math.abs(b.x1), Math.abs(b.y0), Math.abs(b.y1)) > R) contour.load(circleContour({ re: round3(0.25 * R), im: round3(0.2 * R) }, round3(0.4 * R)).toJSON());
  }
  function startWalk(fromUser = false) {
    if (!travels() || !live) return;
    if (reduced()) { state.t = 1; tIn.value = '1'; showTraveller(); render(); return; }
    if (fromUser) stopWaves();
    state.t = 0;
    walking = true;
    wake();
  }
  // What is drawn flat over the picture: the dots of a pulse on the flow, the handles of the drawn path, the small
  // arrows f(z)·Δz along it and the box where they add up.
  function drawOver() {
    const W = viewHost.clientWidth, Hh = viewHost.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (over.width !== Math.round(W * dpr) || over.height !== Math.round(Hh * dpr)) { over.width = Math.round(W * dpr); over.height = Math.round(Hh * dpr); }
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, W, Hh);
    overShown = false;
    const dark = isDark();
    if (flowPulse.count) { flowPulse.draw(octx, toPx, { dark: dark || state.paint }); overShown = true; }
    if (state.path.kind !== 'contour' || !editor) return;
    overShown = true;
    const lightInk = dark || state.paint;
    const ink = lightInk ? 'rgba(255,255,255,0.92)' : 'rgba(26,34,48,0.9)', halo = lightInk ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.7)';
    const warm = lightInk ? '#ffb057' : (cssVar('--polar') || '#a84300');
    editor.draw(octx, { ink, halo, handle: cssVar('--cart') || '#0b63ad', handle2: warm, tint: lightInk ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.07)', tintStrong: lightInk ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.18)' });
    const rep = loopNow();
    if (!rep || !rep.ok || !rep.steps.length) return;
    const t = state.t > 0 ? state.t : 1, e = 0.02 * state.fn.R;
    // an arrow lies on the tilted plane: its direction on screen comes from two projected points
    const dirPx = (z, d) => { const a = toPx(z), b = toPx({ re: z.re + d.re * e, im: z.im + d.im * e }), m = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / m, y: (b.y - a.y) / m }; };
    if (state.fluid) drawRibbon(octx, rep, t, toPx, { light: lightInk });      // where the integral is earned: along and across the Pólya field
    drawWalkArrows(octx, rep, t, toPx, { warm, halo }, dirPx);
    const size = Math.round(clamp(W * 0.24, 118, 150));
    drawWalkBox(octx, { x: W - size - 52, y: Hh - size - 64, S: size }, rep, t, { dark, boxInk: dark ? 'rgba(255,255,255,0.92)' : (cssVar('--text') || '#1a2230'), boxWarm: dark ? '#ffb057' : (cssVar('--polar') || '#a84300') });
  }

  // ---------------------------------------------------------------- handles on the input shape
  // A handle is a button over the picture: drag it, or move it with the arrow keys; a tap (or Enter) opens the numbers.
  const R_ = () => state.fn.R;
  function handleDefs() {
    const q = state.path, R = R_(), out = [];
    const C = (re, im) => ({ re, im });
    const dist = (z) => Math.hypot(z.re - q.c.re, z.im - q.c.im);
    const centre = { id: 'centre', kind: 'move', pop: 'shape', name: `Centre of the ${INPUT_NAMES[q.kind]}`, get: () => q.c, set: (z) => { q.c = C(clamp(z.re, -R, R), clamp(z.im, -R, R)); } };
    switch (q.kind) {
      case 'circle': case 'disk':
        out.push(centre, { id: 'rim', kind: 'size', pop: 'shape', name: `Radius of the ${INPUT_NAMES[q.kind]}`, get: () => C(q.c.re + q.p, q.c.im), set: (z) => { q.p = clamp(dist(z), 0.1, 2 * R); } });
        break;
      case 'annulus':
        out.push(centre,
          { id: 'rim', kind: 'size', pop: 'shape', name: 'Outer radius of the annulus', get: () => C(q.c.re + q.p, q.c.im), set: (z) => { q.p = clamp(dist(z), q.r0 + 0.05, 2 * R); } },
          { id: 'inner', kind: 'size', pop: 'shape', name: 'Inner radius of the annulus', get: () => C(q.c.re - q.r0, q.c.im), set: (z) => { q.r0 = clamp(dist(z), 0.05, q.p - 0.05); } });
        break;
      case 'patch':
        out.push(centre,
          { id: 'corner', kind: 'size', pop: 'shape', name: 'Upper right corner of the patch', get: () => C(q.c.re + q.a, q.c.im + q.b),
            set: (z) => { const x0 = q.c.re - q.a, y0 = q.c.im - q.b, x1 = Math.max(x0 + 0.1, z.re), y1 = Math.max(y0 + 0.1, z.im); q.c = C((x0 + x1) / 2, (y0 + y1) / 2); q.a = (x1 - x0) / 2; q.b = (y1 - y0) / 2; } },
          { id: 'corner2', kind: 'size', pop: 'shape', name: 'Lower left corner of the patch', get: () => C(q.c.re - q.a, q.c.im - q.b),
            set: (z) => { const x1 = q.c.re + q.a, y1 = q.c.im + q.b, x0 = Math.min(x1 - 0.1, z.re), y0 = Math.min(y1 - 0.1, z.im); q.c = C((x0 + x1) / 2, (y0 + y1) / 2); q.a = (x1 - x0) / 2; q.b = (y1 - y0) / 2; } });
        break;
      case 'vline': out.push({ id: 'line', kind: 'move', pop: 'shape', name: 'The vertical line', get: () => C(q.p, -0.6 * R), set: (z) => { q.p = clamp(z.re, -R, R); } }); break;
      case 'hline': out.push({ id: 'line', kind: 'move', pop: 'shape', name: 'The horizontal line', get: () => C(-0.6 * R, q.p), set: (z) => { q.p = clamp(z.im, -R, R); } }); break;
      case 'ray': out.push({ id: 'tip', kind: 'size', pop: 'shape', name: 'Direction of the ray', get: () => C(0.7 * R * Math.cos(q.p * PI / 180), 0.7 * R * Math.sin(q.p * PI / 180)),
        set: (z) => { if (Math.hypot(z.re, z.im) > 1e-6) q.p = Math.round(Math.atan2(z.im, z.re) * 180 / PI); } }); break;
      case 'square': out.push({ id: 'corner', kind: 'size', pop: 'shape', name: 'Corner of the square', get: () => C(q.p, q.p), set: (z) => { q.p = clamp(Math.max(z.re, z.im), 0.25, R); } }); break;
      case 'grid': out.push({ id: 'corner', kind: 'size', pop: 'shape', name: 'Corner of the grid', get: () => C(q.p, q.p), set: (z) => { q.p = clamp(Math.max(Math.abs(z.re), Math.abs(z.im)), 0.5, R); } }); break;
      default: break;
    }
    out.push({ id: 'probe', kind: 'probe', pop: 'probe', name: 'The point z', get: () => state.probe, set: (z) => moveProbe(z) });
    return out;
  }
  let handles = [], inputDirty = false, hDrag = null, suppressClick = false;
  const local = (e) => { const r = viewHost.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function buildHandles() {
    handleHost.replaceChildren();
    handles = [];
    if (!live) return;
    for (const def of handleDefs()) {
      const b = h('button', { type: 'button', class: 'vol-handle', id: 'volume-handle-' + def.id, 'data-kind': def.kind });
      const hd = { def, el: b, x: NaN, y: NaN, shown: true };
      b.addEventListener('click', () => { if (suppressClick) { suppressClick = false; return; } openPop((clickFor || hd).def.pop, (clickFor || hd).el); clickFor = null; });
      b.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d) return;
        e.preventDefault();
        const step = (e.shiftKey ? 0.01 : 0.1) * (R_() > 2.6 ? 2 : 1), z = def.get();
        def.set({ re: round3(z.re + d[0] * step), im: round3(z.im + d[1] * step) });
        handleMoved(def);
        if (def.kind !== 'probe') { rebuildInput(); inputDirty = false; }
      });
      handleHost.append(b);
      handles.push(hd);
    }
    refreshHandleNames();
  }
  const handleMoved = (def) => { if (def.kind === 'probe') return; inputDirty = true; syncPopValues(); render(); };
  // Handles can sit close together (a small disk on a phone), and their tap areas then overlap. So the press goes to the
  // handle whose centre is nearest to the finger, whichever button it landed on; the shape's own handles win a tie.
  let clickFor = null;
  if (live) {
    const nearest = (p) => {
      let best = null, bd = Infinity;
      for (const hd of handles) {
        if (!hd.shown) continue;
        const d = Math.hypot(hd.x - p.x, hd.y - p.y) + (hd.def.kind === 'probe' ? 4 : 0);
        if (d < bd) { bd = d; best = hd; }
      }
      return best;
    };
    const down = (e) => {
      if (!e.target.classList || !e.target.classList.contains('vol-handle') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = local(e), hd = nearest(p);
      if (!hd) return;
      const at = stage.screenOf(hd.def.get());
      hDrag = { hd, id: e.pointerId, x: e.clientX, y: e.clientY, dx: at.x - p.x, dy: at.y - p.y, moved: false };
      clickFor = hd;
      cancelTween();
      try { e.target.setPointerCapture(e.pointerId); } catch { /* an old browser keeps going without capture */ }
      if (hd.def.kind === 'probe') toneOn();
      e.preventDefault();
      hd.el.focus({ preventScroll: true });
    };
    const move = (e) => {
      if (!hDrag || e.pointerId !== hDrag.id) return;
      if (!hDrag.moved && Math.hypot(e.clientX - hDrag.x, e.clientY - hDrag.y) < 5) return;
      hDrag.moved = true;
      const p = local(e), z = stage.pickZ(p.x + hDrag.dx, p.y + hDrag.dy, true);
      if (!z) return;
      hDrag.hd.def.set(z);
      handleMoved(hDrag.hd.def);
    };
    const up = (e) => {
      if (!hDrag || e.pointerId !== hDrag.id) return;
      suppressClick = hDrag.moved;
      if (hDrag.moved) { cue('arrive'); syncUrl(); refreshHandleNames(); }
      if (hDrag.hd.def.kind === 'probe') toneOff();
      hDrag = null;
      setTimeout(() => { suppressClick = false; }, 0);
    };
    handleHost.addEventListener('pointerdown', down);
    handleHost.addEventListener('pointermove', move);
    handleHost.addEventListener('pointerup', up);
    handleHost.addEventListener('pointercancel', up);
  }
  function refreshHandleNames() {
    for (const hd of handles) hd.el.setAttribute('aria-label', `${hd.def.name}, at ${fmtCart(hd.def.get(), 2)}. Arrow keys move it. Enter opens its numbers.`);
  }
  function placeHandles() {
    for (const hd of handles) {
      const o = stage.screenOf(hd.def.get());
      const show = o.ok && !state.armed && !drawing();
      if (show !== hd.shown) { hd.shown = show; hd.el.style.display = show ? '' : 'none'; }
      if (!show) continue;
      const x = Math.round(o.x), y = Math.round(o.y);
      if (x !== hd.x || y !== hd.y) { hd.x = x; hd.y = y; hd.el.style.transform = `translate(${x}px, ${y}px)`; }
    }
  }

  // ---------------------------------------------------------------- popovers: the numbers of a shape, and what to show
  let pop = null;
  function shapeFields() {
    const q = state.path, R = R_();
    const num = (label, get, set, min, max, step = 0.05) => ({ label, get, set, min, max, step });
    const cRe = num('centre Re', () => q.c.re, (v) => { q.c = { re: v, im: q.c.im }; }, -R, R), cIm = num('centre Im', () => q.c.im, (v) => { q.c = { re: q.c.re, im: v }; }, -R, R);
    const cfg = pathParam(q.kind, R);
    switch (q.kind) {
      case 'circle': case 'disk': return [cRe, cIm, num('radius', () => q.p, (v) => { q.p = v; }, 0.1, 2 * R)];
      case 'annulus': return [cRe, cIm, num('inner radius', () => q.r0, (v) => { q.r0 = Math.min(v, q.p - 0.05); }, 0.05, 2 * R), num('outer radius', () => q.p, (v) => { q.p = Math.max(v, q.r0 + 0.05); }, 0.1, 2 * R)];
      case 'patch': return [cRe, cIm, num('half width', () => q.a, (v) => { q.a = v; }, 0.05, R), num('half height', () => q.b, (v) => { q.b = v; }, 0.05, R)];
      default: return cfg ? [num(cfg.label.replace(/\s*=\s*$/, '') + (cfg.unit ? ' (' + cfg.unit + ')' : ''), () => q.p, (v) => { q.p = v; }, cfg.min, cfg.max, cfg.step)] : [];
    }
  }
  const probeFields = () => [
    { label: 'Re z', get: () => state.probe.re, set: (v) => moveProbe({ re: v, im: state.probe.im }), min: -R_(), max: R_(), step: 0.05, probe: true },
    { label: 'Im z', get: () => state.probe.im, set: (v) => moveProbe({ re: state.probe.re, im: v }), min: -R_(), max: R_(), step: 0.05, probe: true },
  ];
  function closePop(refocus = false) {
    if (!pop) return;
    const opener = pop.opener;
    pop.el.remove();
    showBtn.setAttribute('aria-expanded', 'false');
    pop = null;
    if (refocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
  }
  function openPop(kind, opener) {
    closePop();
    const title = kind === 'show' ? 'Show' : kind === 'probe' ? 'The point z' : 'The ' + INPUT_NAMES[state.path.kind];
    const body = h('div', null);
    const box = h('div', { class: 'vol-pop', id: 'volume-pop', role: 'dialog', 'aria-label': title, tabindex: '-1' },
      h('div', { class: 'vol-pop-head' }, h('h2', null, title), h('button', { type: 'button', class: 'vol-pop-close', id: 'volume-pop-close', 'aria-label': 'Close', onclick: () => closePop(true) }, '×')), body);
    pop = { kind, el: box, opener, inputs: [] };
    if (kind === 'show') buildShow(body);
    else {
      const fields = kind === 'probe' ? probeFields() : shapeFields();
      const grid = h('div', { class: 'vol-pop-fields' });
      fields.forEach((f, i) => {
        const id = 'volume-num-' + i;
        const input = h('input', { type: 'number', id, step: String(f.step), min: String(f.min), max: String(f.max), value: String(round3(f.get())), inputmode: 'decimal' });
        input.addEventListener('input', () => {
          const v = Number(input.value);
          if (input.value === '' || !Number.isFinite(v)) return;
          f.set(clamp(v, f.min, f.max));
          if (!f.probe) { rebuildInput(); syncUrl(); }
        });
        pop.inputs.push({ f, input });
        grid.append(h('div', { class: 'field' }, h('label', { for: id }, f.label), input));
      });
      body.append(grid);
      if (!fields.length) body.append(h('p', null, state.path.kind === 'sketch' ? 'Press Sketch again, then draw a new path on the lower plane.' : 'This input has no numbers to set.'));
      else body.append(h('p', null, kind === 'probe' ? 'Or drag the green point, or move it with the arrow keys.' : 'Or drag the handles on the shape.'));
    }
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closePop(true); } });
    wrap.append(box);
    if (kind === 'show') showBtn.setAttribute('aria-expanded', 'true');
    box.focus({ preventScroll: true });
  }
  function syncPopValues() {
    if (!pop || !pop.inputs) return;
    for (const { f, input } of pop.inputs) if (document.activeElement !== input) input.value = String(round3(f.get()));
  }
  function buildShow(body) {
    const segBtn = (id, label, name) => h('button', { type: 'button', id: 'volume-shade-' + id, 'aria-pressed': String(state.shade === id), 'aria-label': name, onclick: () => { setShade(id); openPop('show', showBtn); } }, label);
    const legend = h('span', { class: 'vol-legend', id: 'volume-legend', 'aria-hidden': 'true' });
    legend.style.background = state.shade === 'arg' ? HUES : hiddenRampCss();
    const ends = state.shade === 'arg' ? ['Arg f = −180°', '180°'] : state.shade === 'stretch' ? ['|f′| = 1/8', '8'] : ['start', 'end'];
    const chip = (id, label, on, fn, hidden = false) => h('button', { type: 'button', class: 'chip', id, 'aria-pressed': String(on), hidden, onclick: (e) => { fn(e.currentTarget.getAttribute('aria-pressed') !== 'true'); openPop('show', showBtn); } }, label);
    body.append(
      h('span', { class: 'field-label', id: 'volume-shade-label' }, 'Colour by'),
      h('div', { class: 'seg vol-seg', role: 'group', 'aria-labelledby': 'volume-shade-label' },
        segBtn('arg', 'arg f', 'Colour by the direction of f(z)'), segBtn('stretch', '|f′|', 'Colour by the stretch, the size of the derivative'), segBtn('t', 'place', 'Colour by the place along the path')),
      h('div', { class: 'vol-legend-row' }, h('span', null, ends[0]), legend, h('span', null, ends[1])),
      h('div', { class: 'chips' },
        chip('volume-rays', 'Rays', state.rays, setRays),
        chip('volume-paint', 'Colour both planes', state.paint, setPaint),
        chip('volume-flow', 'Light along the rays', state.flow, (on) => { flowAsked = on; setFlow(on); }, !state.rich),
        chip('volume-orbit', 'Slow orbit', state.orbit, setOrbit)),
      h('p', { id: 'volume-show-note' }, state.shade === 'arg' ? 'The colour of a ray or a disc is the direction of f(z): red points along the positive real axis.'
        : state.shade === 'stretch' ? 'The colour is the size of f′(z) on a log scale: how much the map stretches there.'
          : 'The colour runs from the start of the path to its end. A region has no start, so it keeps the direction of f(z).'));
  }
  const onEscape = (e) => { if (e.key !== 'Escape' || pop) return; if (state.armed) arm(false); else if (drawing()) setTool(null); };   // Escape puts the pencil down
  el.addEventListener('keydown', onEscape);
  cleanups.push(() => el.removeEventListener('keydown', onEscape));
  const onDocDown = (e) => { if (pop && !pop.el.contains(e.target) && !(pop.opener && pop.opener.contains(e.target))) closePop(); };
  document.addEventListener('pointerdown', onDocDown, true);
  cleanups.push(() => document.removeEventListener('pointerdown', onDocDown, true));

  // ---------------------------------------------------------------- choices
  function arm(on) {
    state.armed = !!on && live;
    if (live) view.canvas.style.touchAction = state.armed || drawing() ? 'none' : (coarse ? 'pan-y' : 'none');
    el.classList.toggle('vol-armed', state.armed || drawing());
    wake();                                                  // the handles hide while Sketch is armed
  }
  function defaultsFor(kind) {
    const fn = state.fn, R = fn.R, cfg = pathParam(kind, R), q = { kind, p: 0, c: { re: 0, im: 0 }, a: 0.5, b: 0.5, r0: 0.5 };
    if (kind === 'disk') { q.c = { re: round3(0.3 * R), im: round3(0.2 * R) }; q.p = round3(0.3 * R); }
    else if (kind === 'annulus') { q.r0 = round3(0.2 * R); q.p = round3(0.5 * R); }
    else if (kind === 'patch') { q.c = { re: round3(0.3 * R), im: round3(0.3 * R) }; q.a = q.b = round3(0.25 * R); }
    else q.p = kind === fn.path.kind ? fn.path.p : kind === 'grid' ? fn.grid : cfg ? cfg.value : 0;
    return q;
  }
  function chooseInput(kind, { p, quiet = false, fromChip = false } = {}) {
    if (!pathBtns.has(kind) && kind !== 'none') kind = state.fn.path.kind;
    if (fromChip && kind === 'contour' && state.path.kind === 'contour') { setTool(drawing() ? null : state.tool); return; }   // the chip of the path on show picks the pencil up or puts it down
    if (fromChip && kind === state.path.kind && kind !== 'sketch' && kind !== 'none' && kind !== 'lab') { openPop('shape', pathBtns.get(kind)); return; }   // the chip of the shape on show opens its numbers
    closePop();
    arm(kind === 'sketch');
    state.path = defaultsFor(kind);
    walking = false;
    if (editor) { editor.closePopover(); editor.clearActive(); }
    if (kind === 'contour') { if (state.repeat) setRepeat(false); openContour(); if (live && (state.view === 'side' || state.view === 'front')) goView('three'); }
    setTool(kind === 'contour' && !contour.closed ? state.tool : null);
    if (p !== undefined) state.path.p = p;
    state.t = 0;
    stopWaves();
    setLift(0);
    toneOff();
    for (const [k, b] of pathBtns) b.setAttribute('aria-pressed', String(k === kind));
    hint.hidden = false;
    buildHandles();
    rebuildInput();
    if (!quiet) syncUrl();
    if (!quiet && live && !reduced() && kind !== 'sketch' && kind !== 'contour') pulse();
    if (!quiet && kind === 'contour') startWalk();
  }
  function setShade(s) {
    state.shade = s === 'stretch' || s === 't' ? s : 'arg';
    rebuildInput();
    syncCaption();
  }
  function setFn(fn, { path: wantPath = null, quiet = false } = {}) {
    state.fn = fn;
    customError.hidden = true;                               // an error belongs to the formula that was typed, not to this function
    customInput.removeAttribute('aria-invalid');
    state.probe = { re: fn.probe.re, im: fn.probe.im };
    for (const [k, b] of fnBtns) b.setAttribute('aria-pressed', String(k === fn.id));
    customForm.hidden = fn.id !== 'custom';
    if (stage) stage.setFunction(fn);
    if (fluid) { fluid.setFunction(fn); if (state.fluid && reduced()) fluid.still(); }
    reportKey = '';
    showProbe();
    const keep = state.path.kind === 'sketch' || state.path.kind === 'lab' || state.path.kind === 'contour' || isRegion(state.path.kind);
    const kind = wantPath || (keep && started ? state.path.kind : fn.path.kind);
    chooseInput(kind, { quiet: true, p: kind === fn.path.kind ? fn.path.p : undefined });
    arm(false);
    if (!quiet) { syncUrl(); if (live && !reduced()) pulse(); }
  }
  function chooseFn(id) {
    if (id === 'custom') { customForm.hidden = false; applyCustom(false); customInput.focus(); return; }
    const fn = vfuncById(id);
    if (fn) setFn(fn);
  }
  function applyCustom(fromForm, label) {
    const res = customFunc(customInput.value, label);
    customError.hidden = res.ok;
    // a formula that cannot be read changes nothing: the function on show keeps its chip
    if (!res.ok) { customError.textContent = res.error; customInput.setAttribute('aria-invalid', 'true'); return false; }
    state.customSrc = res.fn.src;
    try { if (store && fromForm) store.set('volume.custom', res.fn.src); } catch { /* not saved */ }
    setFn(res.fn);
    return true;
  }
  function setRays(on) {
    state.rays = !!on;
    if (stage) stage.setRays(state.rays);
    if (live) render();
  }
  function setPaint(on) {
    state.paint = !!on;
    if (stage) stage.setPaint(state.paint, state.fluid ? 0.58 : 0.86);   // under the dots the colour is dimmed, as on the fluid page
    renderExplain();
    syncCaption();
    if (live) render();
  }
  function setFlow(on) {
    state.flow = !!on;
    syncSparks();
    if (live) render();
  }
  function syncUrl() {
    try {
      const kind = state.path.kind;
      const tail = kind === state.fn.path.kind || kind === 'sketch' || kind === 'lab' ? '' : '-' + (kind === 'none' ? 'point' : kind === 'vline' ? 'line' : kind === 'contour' ? 'draw' : kind);
      let route = 'volume-' + state.fn.id + tail + (state.fluid ? '-fluid' : '');
      flowLink.setAttribute('href', href(flowRoute()));
      if (state.fn.id === 'custom') {                        // a typed formula travels in the address, when it fits a route
        const code = encodeFormula(state.fn.src);
        if (code && route.length + code.length < 100) route += '~' + code;
      }
      history.replaceState(history.state, '', href(route));
    } catch { /* a sandboxed history keeps its address */ }
  }

  // ---------------------------------------------------------------- controls wiring
  tIn.addEventListener('input', () => { walking = false; state.t = Number(tIn.value); showTraveller(); if (live) render(); });
  liftIn.addEventListener('input', () => {
    if (state.repeat) setRepeat(false);
    waves.fill(-1); byWave = false;
    setLift(Number(liftIn.value));
    if (stage) stage.setWaves(-1, -1, -1, state.lift > 0.001 ? state.lift : -1);
  });

  // ---------------------------------------------------------------- pointer on the picture: tap to place z, sketch a path, move the flat drawing
  let drag = null, tap = null, sketchDirty = false;
  const touches = new Map();
  if (live) {
    const canvas = view.canvas;
    const onDown = (e) => {
      if (e.target !== canvas || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = local(e);
      if (state.path.kind === 'contour' && !state.armed && editor.pointerDown(p, e)) {   // a handle, a piece, or a new piece of the drawn path
        drag = { kind: 'contour', id: e.pointerId };
        view.controls.enabled = false;
        cancelTween();
        try { canvas.setPointerCapture(e.pointerId); } catch { /* an old browser keeps going without capture */ }
        e.preventDefault();
        wake();
        return;
      }
      if (state.armed) {
        const z = stage.pickZ(p.x, p.y, true);
        if (!z) return;
        drag = { kind: 'sketch', id: e.pointerId, pts: [z] };
        view.controls.enabled = false;                       // this drag is ours: the camera stays still
        cancelTween();
        try { canvas.setPointerCapture(e.pointerId); } catch { /* an old browser keeps going without capture */ }
        e.preventDefault();
        return;
      }
      if (isFlat()) {                                        // one finger pans the drawing, two fingers pinch it
        touches.set(e.pointerId, p);
        try { canvas.setPointerCapture(e.pointerId); } catch { /* keep going */ }
      }
      tap = { x: p.x, y: p.y, t: performance.now(), id: e.pointerId };
    };
    const onMove = (e) => {
      if (drag && e.pointerId === drag.id && drag.kind === 'contour') { editor.pointerMove(local(e)); wake(); return; }
      if (drag && e.pointerId === drag.id) {
        const p = local(e), z = stage.pickZ(p.x, p.y, true);
        if (!z) return;
        const last = drag.pts[drag.pts.length - 1];
        if (Math.hypot(z.re - last.re, z.im - last.im) > state.fn.R / 150) { drag.pts.push(z); sketchDirty = true; wake(); }
        return;
      }
      if (!isFlat() || !touches.has(e.pointerId)) return;
      const p = local(e), before = touches.get(e.pointerId);
      if (touches.size === 1) panBy(p.x - before.x, p.y - before.y);
      else if (touches.size === 2) {
        const other = [...touches.entries()].find(([id]) => id !== e.pointerId)[1];
        const d0 = Math.hypot(before.x - other.x, before.y - other.y), d1 = Math.hypot(p.x - other.x, p.y - other.y);
        if (d0 > 4 && d1 > 4) zoomBy(d0 / d1);
        panBy((p.x - before.x) / 2, (p.y - before.y) / 2);
      }
      touches.set(e.pointerId, p);
    };
    const onUp = (e) => {
      touches.delete(e.pointerId);
      if (drag && e.pointerId === drag.id && drag.kind === 'contour') {
        if (e.type === 'pointerup') editor.pointerUp(local(e)); else editor.cancel();
        drag = null;
        view.controls.enabled = !isFlat();
        try { if (store) store.set(CONTOUR_KEY, contour.toJSON()); } catch { /* not saved */ }
        if (contour.count && !editor.popoverOpen) startWalk();
        wake();
        return;
      }
      if (drag && e.pointerId === drag.id) {
        finishSketch(drag.pts);
        drag = null;
        view.controls.enabled = !isFlat();
        return;
      }
      if (tap && e.pointerId === tap.id && e.type === 'pointerup') {
        const p = local(e);
        if (Math.hypot(p.x - tap.x, p.y - tap.y) < 6 && performance.now() - tap.t < 400) {
          const z = stage.pickZ(p.x, p.y, false);
          if (z) { moveProbe(z); cue('arrive'); if (state.path.kind === 'none') pulse(true); }
        }
      }
      tap = null;
    };
    // A finger that is sketching must not scroll the page.
    const onTouch = (e) => { if (state.armed || drawing()) e.preventDefault(); };
    viewHost.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    canvas.addEventListener('touchstart', onTouch, { passive: false });
    cleanups.push(() => {
      viewHost.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('touchstart', onTouch);
    });
  }
  function finishSketch(pts) {
    const even = resampleArc(pts, dens().n);
    arm(false);
    if (even.length > 1) { state.sketch = even; state.t = 0; }
    rebuildInput();
    if (even.length > 1 && !reduced()) pulse();
  }

  // ---------------------------------------------------------------- the frame clock
  let flowAsked = false;
  function frame(dt) {
    if (disposed) return;
    let dirty = fresh;
    fresh = false;
    if (cam.tween) {
      const tw = cam.tween;
      tw.u = Math.min(1, tw.u + dt / 0.8);
      const e = ease(tw.u), mix = (a, b) => a + (b - a) * e;
      // the lens is mixed through its tangent, so the picture keeps its size while the perspective flattens
      const ta = Math.tan(tw.from.fov * PI / 360), tb = Math.tan(tw.to.fov * PI / 360);
      cam.theta = mix(tw.from.theta, tw.to.theta); cam.phi = mix(tw.from.phi, tw.to.phi);
      cam.fov = Math.atan(1 / mix(1 / ta, 1 / tb)) * 360 / PI;
      cam.margin = mix(tw.from.margin, tw.to.margin); cam.zoom = mix(tw.from.zoom, tw.to.zoom);
      cam.pan.copy(tw.pan).multiplyScalar(1 - e);
      applyCam();
      if (tw.u >= 1) { cam.tween = null; stage.setLayout(tw.layout); densitySoon(); }
      dirty = true;
    }
    if (inputDirty) { inputDirty = false; rebuildInput(); dirty = true; }
    // the waves: every one runs its own clock; the slice (and its slider) follows the youngest wave that is still rising
    let flying = false, young = -1;
    for (let i = 0; i < 3; i++) {
      if (waves[i] < 0) continue;
      const before = waves[i];
      waves[i] += dt / WAVE_SECONDS;
      if (before < 1 && waves[i] >= 1) cue('arrive');
      if (waves[i] > 1.3) { waves[i] = -1; continue; }
      flying = true;
      if (waves[i] <= 1 && (young < 0 || waves[i] < young)) young = waves[i];
    }
    if (flying || byWave) {
      if (young >= 0) setLift(ease(young)); else setLift(0);
      liftIn.value = String(state.lift);
      if (!flying) byWave = false;
      stage.setWaves(waves[0], waves[1], waves[2], -1);
      dirty = true;
    }
    // a pulse on the flow: its dots ride the Pólya field until they fade
    if (flowPulse.count) { flowPulse.step(dt, { velocity: flowVelocity }); pulseAge += dt; dirty = true; }
    const busy = flying || flowPulse.count > 0;
    if (pulsing && !busy) { pulsing = false; syncCaption(); }
    // Repeat: the next pulse starts from zero once this one has landed and rested (on the flow: every few seconds)
    if (state.repeat) {
      if (!busy) repeatClock += dt;
      if ((!busy && repeatClock >= REST_SECONDS) || (flowPulse.count > 0 && pulseAge >= FLOW_REPEAT)) pulse();
    }
    // the walk along a path: the traveller goes from the start to the end once, and the sum in the box follows
    if (walking) {
      state.t = Math.min(1, state.t + dt / WALK_SECONDS);
      tIn.value = String(state.t);
      showTraveller();
      if (state.t >= 1) walking = false;
      dirty = true;
    }
    if (state.fluid && !reduced() && fluid.tick(dt)) dirty = true;
    if (sketchDirty && drag && drag.kind === 'sketch') {
      sketchDirty = false;
      state.sketch = drag.pts.slice();
      path = pathFromCurves([state.sketch], 'sketch');
      images = imageOf(state.fn, path);
      stage.setPath(path, images, { shade: state.shade === 'arg' ? 'arg' : 't', rays: dens().rays });
      dirty = true;
    }
    if (state.rich && state.flow && stage.hasSparks && (!reduced() || flowAsked)) { stage.tickSparks(dt); dirty = true; }
    if (dirty) view.requestRender();
    stage.applyLayout();
    view.camera.updateMatrixWorld();
    stage.placeLabels();
    placeHandles();
    if (state.path.kind === 'contour' || flowPulse.count || overShown) drawOver();
    // Nothing moved in this frame and nothing is counting: the clock stops until wake().
    if (!dirty && !fresh && !state.repeat && stopFrame) { stopFrame(); stopFrame = null; }
  }
  wake();

  // ---------------------------------------------------------------- rich drawing
  let richSeq = 0;
  async function syncRich() {
    const seq = ++richSeq;
    let on = false;
    if (richActive() && live) {
      try { const s = await gpuSupport(); on = !!(s && (s.webgl2 || s.webgpu)); } catch { on = false; }
    }
    if (disposed || seq !== richSeq || on === state.rich) return;
    state.rich = on;
    rebuildInput();
  }
  cleanups.push(onRenderModeChange(() => { syncRich(); }));
  // Reduced motion switched on or off while the page is open: Repeat and Slow orbit stop, and the Repeat button follows.
  try {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => { if (mq.matches && state.orbit) setOrbit(false); setRepeat(state.repeat); };
    mq.addEventListener('change', onMotion);
    cleanups.push(() => mq.removeEventListener('change', onMotion));
  } catch { /* no media queries: the setting is read when it is needed */ }

  // ---------------------------------------------------------------- start
  let started = false;
  let badLink = '';
  let fn0 = want.fn && want.fn !== 'custom' ? vfuncById(want.fn) : null;
  if (!fn0 && want.fn === 'custom') {
    customInput.value = state.customSrc;
    const res = customFunc(state.customSrc, want.label);
    if (res.ok) fn0 = res.fn; else badLink = res.error;
  }
  const flight = want.path === 'flight';
  setFn(fn0 || VFUNCS[0], { quiet: true, path: flight ? 'grid' : want.path });
  started = true;
  // a link with a formula that cannot be read opens the first function, and says why
  if (badLink) { customForm.hidden = false; customError.textContent = badLink; customError.hidden = false; customInput.setAttribute('aria-invalid', 'true'); }
  goView(wantFluid && live ? 'top' : 'three', true);
  if (live) view.controls.saveState();
  syncRich();
  setCarry('up', true);
  if (wantFluid) setFluid(true, true);
  syncCaption();
  if (state.path.kind === 'contour') startWalk(); else if (live && !reduced()) pulse();

  const mv = (window.__mv = window.__mv || {});
  mv.volume = {
    state, stage, view, waves, get path() { return path; }, get images() { return images; }, get facts() { return facts; }, get samples() { return sampleCount; },
    get handles() { return handles.map((hd) => ({ id: hd.def.id, x: hd.x, y: hd.y, shown: hd.shown })); },
    setFn, chooseInput, choosePath: chooseInput, moveProbe, goView, pulse, setRepeat, setShade, zoomBy, panBy, setFluid, setCarry, setTool, startWalk,
    contour, editor, fluid, flowPulse, get report() { return loopNow(); },
  };

  return () => {
    if (disposed) return;
    disposed = true;
    toneOff();
    closePop();
    for (const c of cleanups.splice(0)) { try { c(); } catch { /* keep unmounting */ } }
    if (stage) stage.dispose();
    view.dispose();
    removeStyle();
    if (mv.volume && mv.volume.view === view) delete mv.volume;
    over.remove(); captionEl.remove(); drawBox.remove();
    header.remove(); rows.remove(); customForm.remove(); customError.remove(); stageFig.remove(); under.remove(); links.remove();
    el.classList.remove('vol-armed', 'vol-flat');
  };
}
