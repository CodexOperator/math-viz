// js/stations/volume.js: station "Two Planes, One Volume".
//
// The z-plane lies at the bottom of one 3D box and the w-plane at the top, drawn to the same scale. A point z sends a
// straight ray up to f(z); a path sends up a curtain of rays whose top edge is the image path; the whole grid can lift
// along its rays and land as the deformed grid. Nothing is hidden in colour: the picture is the map itself.
//
// Routes: #<focus>/volume, #<focus>/volume-<fn>, #<focus>/volume-<fn>-<path>
//   fn:   sq cube recip exp log sqrt sin mobius jouk custom, or any id of js/data/functions.js (opened as a formula)
//   path: circle line hline ray spiral square grid point flight (flight = the grid, lifting)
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
  VFUNCS, vfuncById, customFunc, PATH_KINDS, pathParam, samplePath, pathFromCurves, resampleArc, imageOf, winding, stretchAt, fastestOf,
  locate, pointAt, parseToken, finiteC,
} from '../volume/maths.js';
import { createStage, fitDistance, H } from '../volume/stage.js';
import { ABOUT, describe, RAY_LINE } from '../volume/words.js';

const PI = Math.PI;
const CENTER = [0, H / 2, 0];
// A view: where the camera stands (theta around the vertical, phi down from it) and how wide it looks. Side and top
// use a narrow lens from far away, which flattens perspective: the rays read as on paper.
const VIEWS = Object.freeze({
  three: { theta: 0.6, phi: 1.12, fov: 34, margin: 0.9, label: '3D' },
  side: { theta: 0, phi: 1.47, fov: 12, margin: 0.86, label: 'Side' },
  top: { theta: 0, phi: 0.002, fov: 2.5, margin: 0.8, label: 'Top' },
});
const PATH_LABELS = Object.freeze({ none: 'Point only', circle: 'Circle', vline: 'Vertical line', hline: 'Horizontal line', ray: 'Ray from 0', spiral: 'Spiral', square: 'Square', grid: 'Grid', sketch: 'Sketch', lab: 'From the Lab' });
const TRAVEL_SECONDS = 7;
const LIFT_SECONDS = 3.6;
const DEFAULT_CUSTOM = 'z^2 + 1';

const STYLE = `
.vol-grid { display: grid; gap: var(--space-3); grid-template-columns: minmax(0, 1.5fr) minmax(19rem, 1fr); align-items: start; }
.vol-grid > * { min-width: 0; }
.vol-stage { margin: 0; }
.vol-stage .three-view { aspect-ratio: 5 / 4; touch-action: pan-y; }
@media (min-width: 60.01rem) { .vol-stage { position: sticky; top: calc(var(--header-h) + var(--space-2)); } }
@media (max-width: 60rem) {
  .vol-grid { grid-template-columns: minmax(0, 1fr); }
  .vol-stage .three-view { aspect-ratio: 1 / 1.06; }
}
.vol-labels { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.vol-label { position: absolute; left: 0; top: 0; font: 600 12px/1 var(--font); white-space: nowrap; color: var(--text);
  text-shadow: 0 0 2px var(--surface), 0 0 3px var(--surface), 0 0 4px var(--surface), 0 0 5px var(--surface); }
.vol-label.vol-in { color: var(--input); }
.vol-label.vol-out { color: var(--output); }
.vol-label.vol-seam { color: var(--seam); }
.vol-label.vol-bad { color: var(--bad); }
.vol-label.vol-title { font-size: 13px; }
.vol-label.vol-point { font: italic 700 15px/1 var(--font-display); }
.vol-label.vol-faint { opacity: 0.75; }
.vol-label.vol-small { font-size: 11px; }
.vol-label.vol-tick { font-weight: 500; opacity: 0.9; }
.vol-bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin: var(--space-2) 0 0; }
.vol-bar .chip { min-height: 2.4rem; }
@media (max-width: 47.99rem) { .vol-bar .chip { min-height: var(--tap); } }
.vol-hint { margin: var(--space-2) 0 0; font-size: 0.9rem; color: var(--text-muted); }
.vol-explain { margin: var(--space-2) 0 0; }
.vol-explain p { margin: 0 0 var(--space-2); }
.vol-explain p:last-child { margin-bottom: 0; }
.vol-controls { display: flex; flex-direction: column; gap: var(--space-3); }
.vol-controls h2 { margin: 0 0 var(--space-2); font-size: 1rem; }
.vol-controls section > :last-child { margin-bottom: 0; }
.vol-controls .chip sup { font-size: 0.8em; line-height: 0; }
.vol-chip-label { display: inline-block; }
.vol-custom { display: flex; flex-wrap: wrap; align-items: end; gap: var(--space-2); margin-top: var(--space-2); }
.vol-custom .field { flex: 1 1 9rem; }
.vol-custom input { width: 100%; font-family: var(--font-mono); }
.vol-error { margin: var(--space-1) 0 0; color: var(--bad); font-size: 0.9rem; }
.vol-readout { margin: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px var(--space-2); }
.vol-readout dt { font-weight: 700; }
.vol-readout dd { margin: 0; overflow-wrap: anywhere; }
.vol-readout .vol-k-in { color: var(--input); }
.vol-readout .vol-k-out { color: var(--output); }
.vol-readout .vol-sub { display: block; color: var(--text-muted); font-size: 0.85rem; }
.vol-probe-row { display: flex; flex-wrap: wrap; align-items: end; gap: var(--space-2); margin-top: var(--space-2); }
.vol-probe-row input { width: 5.5rem; }
.vol-small { margin: var(--space-1) 0 0; font-size: 0.88rem; color: var(--text-muted); }
.vol-shade { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-top: var(--space-2); }
.vol-legend { flex: 1 1 5rem; min-width: 4rem; max-width: 10rem; height: 10px; border-radius: 5px; border: 1px solid var(--border-strong); }
.vol-clock { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: var(--space-2); }
.vol-clock + .vol-clock { margin-top: var(--space-2); }
.vol-clock .btn { min-width: 8.2rem; }
.vol-clock input[type="range"] { width: 100%; min-width: 0; height: var(--tap); margin: 0; accent-color: var(--accent); }
.vol-seg { margin: 0; }
.vol-armed .three-view > canvas { cursor: crosshair; }
[hidden].vol-hide, .vol-controls [hidden] { display: none !important; }
`;

const HUES = 'linear-gradient(90deg, hsl(0 85% 50%), hsl(60 85% 50%), hsl(120 85% 50%), hsl(180 85% 50%), hsl(240 85% 50%), hsl(300 85% 50%), hsl(360 85% 50%))';
const deg = (a) => fmtNum(a * 180 / PI, 1) + '°';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);

export function mount(el, ctx) {
  const removeStyle = addStyle('volume', STYLE);
  const theme = ctx.theme || {};
  const reduced = () => { try { return !!(theme.prefersReducedMotion && theme.prefersReducedMotion()); } catch { return false; } };
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } })();
  const store = ctx.store;
  const cleanups = [];
  let disposed = false;

  // ---------------------------------------------------------------- opening state (the route may name it)
  const want = ctx.preset && ctx.preset.kind === 'token' ? parseToken(ctx.preset.token) : { fn: null, path: null, src: null };
  let storedSrc = DEFAULT_CUSTOM;
  try { const s = store && store.get('volume.custom', null); if (typeof s === 'string' && s.trim()) storedSrc = s; } catch { /* no store */ }
  const state = {
    fn: VFUNCS[0], probe: { re: 0.6, im: 0.8 }, path: { kind: 'circle', p: 1.2 }, sketch: null, shade: 't',
    t: 0, playing: false, lift: 0, lifting: false, view: 'three', orbit: false, paint: false, field: false, flow: !reduced(), rich: false,
    customSrc: want.src || storedSrc, armed: false,
  };

  // ---------------------------------------------------------------- DOM
  const header = h('header', { class: 'station-header' },
    h('h1', null, ctx.station.title),
    h('p', { class: 'station-lede' }, 'The input plane lies at the bottom and the output plane at the top. Every point z sends a ray up to f(z), so you can watch one point, a whole path, or the whole grid being carried across.'));

  const viewHost = h('div', { id: 'volume-view' });
  const viewBar = h('div', { class: 'vol-bar', role: 'group', 'aria-label': 'Camera' });
  const viewBtns = new Map();
  for (const id of Object.keys(VIEWS)) {
    const b = h('button', { type: 'button', class: 'chip', id: 'volume-view-' + id, 'aria-pressed': String(id === state.view), onclick: () => goView(id) }, VIEWS[id].label);
    viewBtns.set(id, b);
    viewBar.append(b);
  }
  const orbitBtn = h('button', { type: 'button', class: 'chip', id: 'volume-orbit', 'aria-pressed': 'false', onclick: () => setOrbit(!state.orbit) }, 'Slow orbit');
  viewBar.append(orbitBtn);
  const hint = h('p', { class: 'vol-hint', id: 'volume-hint' });
  const explain = h('div', { class: 'callout vol-explain', id: 'volume-explain' });
  const stageFig = h('figure', { class: 'panel vol-stage' }, viewHost, viewBar, hint, explain, h('p', { class: 'vol-hint vol-ray-line' }, RAY_LINE));

  // function
  const fnChips = h('div', { class: 'chips', role: 'group', 'aria-labelledby': 'volume-fn-title' });
  const fnBtns = new Map();
  for (const f of [...VFUNCS, { id: 'custom', label: 'Your own' }]) {
    const lab = h('span', { class: 'vol-chip-label' });
    prose(lab, f.label);
    const b = h('button', { type: 'button', class: 'chip', id: 'volume-fn-' + f.id, 'aria-pressed': 'false', onclick: () => chooseFn(f.id) }, lab);
    fnBtns.set(f.id, b);
    fnChips.append(b);
  }
  const customInput = h('input', { type: 'text', id: 'volume-custom-src', value: state.customSrc, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: 'text' });
  const customError = h('p', { class: 'vol-error', id: 'volume-custom-error', role: 'alert', hidden: true });
  const customForm = h('form', { class: 'vol-custom', id: 'volume-custom', hidden: true, onsubmit: (e) => { e.preventDefault(); applyCustom(true); } },
    h('div', { class: 'field' }, h('label', { for: 'volume-custom-src' }, 'f(z) ='), customInput),
    h('button', { type: 'submit', class: 'btn', id: 'volume-custom-go' }, 'Show'));
  const fnSection = h('section', null, h('h2', { id: 'volume-fn-title' }, 'Function'), fnChips, customForm, customError);

  // probe
  const readout = h('dl', { class: 'readout vol-readout', id: 'volume-readout' });
  const reIn = h('input', { type: 'number', id: 'volume-re', step: '0.1', 'aria-label': 'Real part of z' });
  const imIn = h('input', { type: 'number', id: 'volume-im', step: '0.1', 'aria-label': 'Imaginary part of z' });
  const keysBtn = h('button', { type: 'button', class: 'chip', id: 'volume-probe-keys', 'aria-describedby': 'volume-keys-note' }, 'Move z with arrow keys');
  const probeSection = h('section', null, h('h2', null, 'The point z'), readout,
    h('div', { class: 'vol-probe-row' },
      h('div', { class: 'field' }, h('label', { for: 'volume-re' }, 'Re z'), reIn),
      h('div', { class: 'field' }, h('label', { for: 'volume-im' }, 'Im z'), imIn),
      keysBtn),
    h('p', { class: 'vol-small', id: 'volume-keys-note' }, 'Press the button, then use the arrow keys. Hold Shift for small steps.'));

  // path
  const pathChips = h('div', { class: 'chips', role: 'group', 'aria-labelledby': 'volume-path-title' });
  const pathBtns = new Map();
  const labCurves = readLab();
  for (const kind of ['none', ...PATH_KINDS, 'sketch', ...(labCurves.length ? ['lab'] : [])]) {
    const b = h('button', { type: 'button', class: 'chip', id: 'volume-path-' + kind, 'aria-pressed': 'false', onclick: () => choosePath(kind) }, PATH_LABELS[kind]);
    pathBtns.set(kind, b);
    pathChips.append(b);
  }
  const paramLabel = h('label', { for: 'volume-param' }, 'radius r');
  const paramIn = h('input', { type: 'range', id: 'volume-param' });
  const paramOut = h('output', { id: 'volume-param-value', for: 'volume-param' });
  const paramRow = h('div', { class: 'slider-row', 'data-tone': 'input' }, paramLabel, paramIn, paramOut);
  const sketchNote = h('p', { class: 'vol-small', id: 'volume-sketch-note', hidden: true });
  const shadeT = h('button', { type: 'button', id: 'volume-shade-t', 'aria-pressed': 'true', onclick: () => setShade('t') }, 'time t');
  const shadeArg = h('button', { type: 'button', id: 'volume-shade-arg', 'aria-pressed': 'false', onclick: () => setShade('arg') }, 'arg f');
  const legend = h('span', { class: 'vol-legend', id: 'volume-legend', 'aria-hidden': 'true' });
  const shadeRow = h('div', { class: 'vol-shade' }, h('span', { class: 'field-label', id: 'volume-shade-label' }, 'Curtain colour'),
    h('div', { class: 'seg vol-seg', role: 'group', 'aria-labelledby': 'volume-shade-label' }, shadeT, shadeArg), legend);
  const pathSection = h('section', null, h('h2', { id: 'volume-path-title' }, 'Path on the z-plane'), pathChips, paramRow, sketchNote, shadeRow);

  // clocks
  const playBtn = h('button', { type: 'button', class: 'btn', id: 'volume-play', onclick: () => (state.playing ? stopTravel() : startTravel()) }, 'Travel the path');
  const tIn = h('input', { type: 'range', id: 'volume-t', min: '0', max: '1', step: '0.001', value: '0', 'aria-label': 'Place along the path, t' });
  const flightBtn = h('button', { type: 'button', class: 'btn', id: 'volume-flight', onclick: () => (state.lifting ? stopLift() : startLift()) }, 'Grid flight');
  const liftIn = h('input', { type: 'range', id: 'volume-lift', min: '0', max: '1', step: '0.001', value: '0', 'aria-label': 'Lift clock: 0 is the z-plane, 1 is the w-plane' });
  const travelLine = h('p', { class: 'vol-small', id: 'volume-travel-line' });
  const clockSection = h('section', null, h('h2', null, 'Motion'),
    h('div', { class: 'vol-clock' }, playBtn, tIn),
    h('div', { class: 'vol-clock' }, flightBtn, liftIn),
    travelLine);

  // show
  const fieldBtn = h('button', { type: 'button', class: 'chip', id: 'volume-field', 'aria-pressed': 'false', onclick: () => setField(!state.field) }, 'Rays from everywhere');
  const paintBtn = h('button', { type: 'button', class: 'chip', id: 'volume-paint', 'aria-pressed': 'false', onclick: () => setPaint(!state.paint) }, 'Colour both planes');
  const flowBtn = h('button', { type: 'button', class: 'chip', id: 'volume-flow', 'aria-pressed': String(state.flow), hidden: true, onclick: () => setFlow(!state.flow) }, 'Light along the rays');
  const showNote = h('p', { class: 'vol-small', id: 'volume-show-note' });
  const showSection = h('section', null, h('h2', null, 'Show'), h('div', { class: 'chips' }, fieldBtn, paintBtn, flowBtn), showNote);

  const controls = h('section', { class: 'panel vol-controls', id: 'volume-controls', 'aria-label': 'Controls' }, fnSection, probeSection, pathSection, clockSection, showSection);
  const grid = h('div', { class: 'vol-grid' }, stageFig, controls);

  const href = (r) => (ctx.href ? ctx.href(r) : '#' + r);
  const links = h('nav', { class: 'station-links', 'aria-label': 'Related places' },
    h('a', { class: 'station-link', id: 'volume-link-graph4d', href: href('graph4d') }, 'The same function as a 4D graph'),
    h('a', { class: 'station-link', id: 'volume-link-mappings', href: href('mappings') }, 'Two planes side by side'),
    h('a', { class: 'station-link', id: 'volume-link-lab', href: href('lab') }, 'Draw shapes in the Mapping Lab'));
  el.append(header, grid, links);

  // ---------------------------------------------------------------- the 3D view
  const view = createView3D(viewHost, { grid: false, axes: false, autoFrame: false, hint: false, cameraPosition: [4, 5, 8], target: CENTER,
    label: 'The z-plane below and the w-plane above, with rays from z to f(z)' });
  viewHost.setAttribute('aria-describedby', 'volume-hint');
  const live = !view.unavailable;
  const stage = live ? createStage(view, { coarse }) : null;
  hint.textContent = live
    ? (coarse ? 'Drag the ringed green point, or tap the lower plane to put z there. Swipe sideways elsewhere to turn; pinch to zoom.'
      : 'Drag the ringed green point, or click the lower plane to put z there. Drag anywhere else to turn the view; click it, then scroll to zoom.')
    : 'The 3D picture needs WebGL. The numbers and the sentences below still follow every control.';

  // ---- camera
  const cam = { theta: VIEWS.three.theta, phi: VIEWS.three.phi, fov: VIEWS.three.fov, margin: VIEWS.three.margin, zoom: 1, tween: null };
  const sph = new THREE.Spherical(), off = new THREE.Vector3();
  const aspect = () => (viewHost.clientHeight > 2 ? viewHost.clientWidth / viewHost.clientHeight : 1.25);
  const dirOf = (theta, phi) => [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)];
  function applyCam() {
    if (!live) return;
    const c = view.camera, k = view.controls;
    const d = fitDistance(dirOf(cam.theta, cam.phi), cam.fov, aspect(), cam.margin) * cam.zoom;
    c.fov = cam.fov;
    c.near = Math.max(0.05, d / 60);
    c.far = d * 6 + 20;
    c.updateProjectionMatrix();
    k.target.set(...CENTER);
    k.minDistance = 0; k.maxDistance = Infinity;
    sph.set(d, clamp(cam.phi, 0.002, PI - 0.002), cam.theta);
    c.position.setFromSpherical(sph).add(k.target);
    k.minDistance = d / cam.zoom * 0.4;
    k.maxDistance = d / cam.zoom * 2.2;
    k.update();
    view.requestRender();
  }
  function readCam() {                                      // after the reader turned or zoomed: take the pose back from the camera
    off.copy(view.camera.position).sub(view.controls.target);
    sph.setFromVector3(off);
    cam.theta = sph.theta; cam.phi = sph.phi;
    const fit = fitDistance(dirOf(cam.theta, cam.phi), cam.fov, aspect(), cam.margin);
    cam.zoom = clamp(sph.radius / fit, 0.4, 2.2);
  }
  function goView(id, instant = false) {
    const v = VIEWS[id];
    if (!v) return;
    state.view = id;
    for (const [k, b] of viewBtns) b.setAttribute('aria-pressed', String(k === id));
    if (!live) return;
    if (id === 'top' && state.orbit) setOrbit(false);
    if (instant || reduced()) {
      cam.tween = null;
      Object.assign(cam, { theta: v.theta, phi: v.phi, fov: v.fov, margin: v.margin, zoom: 1 });
      applyCam();
      return;
    }
    readCam();
    let dTheta = v.theta - cam.theta;
    dTheta -= 2 * PI * Math.round(dTheta / (2 * PI));       // the short way round
    cam.tween = { u: 0, from: { theta: cam.theta, phi: cam.phi, fov: cam.fov, margin: cam.margin, zoom: cam.zoom }, to: { theta: cam.theta + dTheta, phi: v.phi, fov: v.fov, margin: v.margin, zoom: 1 } };
  }
  function setOrbit(on) {
    state.orbit = !!on;
    orbitBtn.setAttribute('aria-pressed', String(state.orbit));
    if (!live) return;
    view.controls.autoRotate = state.orbit;
    view.controls.autoRotateSpeed = 0.7;
    if (state.orbit && state.view === 'top') goView('three');
    view.requestRender();
  }
  if (live) {
    const k = view.controls;
    k.enablePan = false;
    k.minPolarAngle = 0.002;
    k.maxPolarAngle = PI * 0.6;
    const onStart = () => { cam.tween = null; for (const b of viewBtns.values()) b.setAttribute('aria-pressed', 'false'); };
    const onEnd = () => readCam();
    k.addEventListener('start', onStart);
    k.addEventListener('end', onEnd);
    cleanups.push(() => { k.removeEventListener('start', onStart); k.removeEventListener('end', onEnd); });
    // "Reset view" and the 0 key put the house pose back, which knows nothing of the lens: put our own 3D view back after them.
    const resetBtn = viewHost.querySelector('.three-reset');
    const onReset = () => goView('three', true);
    const onKey = (e) => {
      if (e.target !== viewHost || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '0' || e.key === 'Home') onReset();
      else if (e.key.startsWith('Arrow') || '+=-_'.includes(e.key)) { cam.tween = null; readCam(); }
    };
    if (resetBtn) resetBtn.addEventListener('click', onReset);
    viewHost.addEventListener('keydown', onKey);
    cleanups.push(() => { if (resetBtn) resetBtn.removeEventListener('click', onReset); viewHost.removeEventListener('keydown', onKey); });
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => { if (!disposed && !cam.tween) applyCam(); });
      ro.observe(viewHost);
      cleanups.push(() => ro.disconnect());
    }
  }

  // ---------------------------------------------------------------- the picture
  let path = null, images = null, facts = {};
  const dens = () => (state.rich ? { n: 480, rays: 120, field: coarse ? 15 : 19, sparks: coarse ? 2600 : 7000 } : { n: 240, rays: 48, field: coarse ? 9 : 11, sparks: 0 });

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

  function buildPath() {
    const d = dens(), kind = state.path.kind, R = state.fn.R;
    if (kind === 'none') return null;
    if (kind === 'sketch') return state.sketch && state.sketch.length > 1 ? pathFromCurves([state.sketch], 'sketch') : null;
    if (kind === 'lab') return pathFromCurves(labCurves, 'lab');
    return samplePath(kind, state.path.p, R, d.n);
  }

  function rebuildPath() {
    path = buildPath();
    images = path && path.z.length > 1 ? imageOf(state.fn, path) : null;
    if (!images) { path = null; facts = { kind: state.path.kind === 'sketch' ? 'none' : state.path.kind }; if (stage) stage.clearPath(); }
    else {
      const kind = state.path.kind, R = state.fn.R, img = images[0];
      const many = kind === 'grid' || kind === 'lab';
      const fast = many ? null : fastestOf(path, img, R);
      let breaks = 0, off = false;
      for (let i = 0; i + 1 < path.z.length; i++) if (img.brk[i] && !path.pen[i]) breaks += 1;
      for (const w of img.w) if (finiteC(w) && (Math.abs(w.re) > R || Math.abs(w.im) > R)) { off = true; break; }
      const flat = fast && Math.abs(fast.stretch - stretchAt(path, img, Math.floor(path.z.length / 3))) < 1e-3 * (1 + fast.stretch)
        && Math.abs(fast.stretch - stretchAt(path, img, Math.floor(path.z.length * 0.77))) < 1e-3 * (1 + fast.stretch);
      facts = {
        kind, p: state.path.p, closed: path.closed, breaks, off,
        winds: path.closed ? winding(img.w, img.brk.subarray(0, img.brk.length - 1), true) : null,
        fastest: fast && !flat ? { z: path.z[fast.i], stretch: fast.stretch, i: fast.i } : null,
      };
      // a grid shows rays from its crossings only: a line of the grid has 9 crossings, evenly spaced along its samples
      const perLine = kind === 'grid' ? path.pen.indexOf(1) + 1 : 0;
      if (stage) stage.setPath(path, images, { shade: state.shade, rays: dens().rays, curtain: !many, thin: many, fastest: fast && !flat ? fast : null, nodes: perLine > 8 ? (perLine - 1) / 8 : 0, perLine });
    }
    syncSparks();
    showTraveller();
    renderExplain();
    syncClocks();
    if (live) view.requestRender();
  }

  function syncSparks() {
    if (!stage) return;
    const d = dens();
    const on = state.rich && state.flow && d.sparks > 0;
    stage.setSparks(on ? d.sparks : 0, { path, images, everywhere: state.field });
  }

  function renderExplain() {
    explain.replaceChildren();
    const lines = [ABOUT[state.fn.id] || ABOUT.custom, ...describe(state.fn.id, facts)];
    if (state.paint) lines.push('With both planes coloured, the $z$-plane is painted with the colour of $f(z)$ and the $w$-plane with the colour of $w$ itself, so every ray joins two points of the same colour.');
    for (const line of lines) explain.append(rich(h('p', null), line));
  }

  // ---- the probe
  const fmtPolar = (w) => `|·| = ${fmtNum(Math.hypot(w.re, w.im), 3)}, Arg = ${deg(Math.atan2(w.im, w.re))}`;
  function showProbe(fromInput = false) {
    const z = state.probe;
    let vals = [];
    if (stage) vals = stage.setProbe(z); else { try { vals = state.fn.values(z); } catch { vals = []; } }
    readout.replaceChildren();
    const row = (k, cls, main, sub) => readout.append(h('dt', { class: cls }, k), h('dd', null, main, sub ? h('span', { class: 'vol-sub' }, sub) : null));
    row('z', 'vol-k-in', fmtCart(z, 3), fmtPolar(z));
    vals.forEach((w, b) => {
      const name = b === 0 ? (state.fn.names[0] === 'f(z)' ? 'f(z)' : state.fn.names[0]) : state.fn.names[b];
      if (finiteC(w)) row(name, 'vol-k-out', fmtCart(w, 3), fmtPolar(w) + (Math.abs(w.re) > state.fn.R || Math.abs(w.im) > state.fn.R ? ' (off the window)' : ''));
      else row(name, 'vol-k-out', 'no value here', 'the ray has nowhere to land');
    });
    if (!fromInput) { reIn.value = String(Math.round(z.re * 1000) / 1000); imIn.value = String(Math.round(z.im * 1000) / 1000); }
    if (live) view.requestRender();
    return vals;
  }
  function moveProbe(z, fromInput = false) {
    const R = state.fn.R;
    state.probe = { re: clamp(z.re, -R, R), im: clamp(z.im, -R, R) };
    const vals = showProbe(fromInput);
    if (tone && finiteC(vals[0])) tone.set(toneOf(vals[0]));
  }

  // ---- the traveller
  let tone = null;
  const toneOn = () => { if (!tone) { try { tone = voice({}); } catch { tone = null; } } };
  const toneOff = () => { if (tone) { try { tone.stop(); } catch { /* silent */ } tone = null; } };
  function showTraveller() {
    if (!path) { if (stage) stage.setTraveller(null); travelLine.textContent = ''; return; }
    if (state.t <= 0 && !state.playing) { if (stage) stage.setTraveller(null); travelLine.textContent = 'Press Travel the path, or drag its slider, to send one point along the path with its ray.'; return; }
    const z = pointAt(path, state.t);
    let vals = [];
    try { vals = state.fn.values(z); } catch { vals = []; }
    if (stage) stage.setTraveller(z, vals);
    const { i } = locate(path, state.t);
    const s = stretchAt(path, images[0], i);
    const w = vals[0];
    travelLine.textContent = `On the path at t = ${fmtNum(state.t, 2)}: z = ${fmtCart(z, 2)}, f(z) = ${finiteC(w) ? fmtCart(w, 2) : 'no value'}`
      + (Number.isFinite(s) ? `. The image moves ${fmtNum(s, 2)} times as fast as z.` : '.');
    if (tone && finiteC(w)) tone.set(toneOf(w));
  }
  function syncClocks() {
    const has = !!path;
    playBtn.disabled = !has;
    tIn.disabled = !has;
    liftIn.disabled = !has;
    playBtn.textContent = state.playing ? 'Pause' : 'Travel the path';
    flightBtn.textContent = state.lifting ? 'Pause' : (state.path.kind === 'grid' || !has ? 'Grid flight' : 'Lift the path');
    tIn.value = String(state.t);
    liftIn.value = String(state.lift);
  }
  function startTravel() {
    if (!path || !live) return;                              // without the 3D picture there is no frame clock: the slider still works
    if (state.t >= 0.999) state.t = 0;
    state.playing = true;
    toneOn();
    syncClocks();
    if (live) view.requestRender();
  }
  function stopTravel(landed = false) {
    state.playing = false;
    if (!state.lifting && !drag) toneOff();
    if (landed) cue('arrive');
    syncClocks();
  }
  function startLift() {
    if (!live) return;
    if (!path) { choosePath('grid', { quiet: true }); }
    if (state.lift >= 0.999) state.lift = 0;
    state.lifting = true;
    syncClocks();
    if (live) view.requestRender();
  }
  function stopLift(landed = false) {
    state.lifting = false;
    if (!state.playing && !drag) toneOff();                  // a travel that ended during the lift left its tone for the lift to end
    if (landed) cue('arrive');
    syncClocks();
  }
  function setLift(s) {
    state.lift = clamp(s, 0, 1);
    if (stage) stage.setLift(state.lift);
    if (live) view.requestRender();
  }

  // ---------------------------------------------------------------- choices
  function syncParam() {
    const kind = state.path.kind, cfg = pathParam(kind, state.fn.R);
    paramRow.hidden = !cfg;
    shadeRow.hidden = kind === 'none';
    if (cfg) {
      paramLabel.textContent = cfg.label;
      paramIn.min = String(cfg.min); paramIn.max = String(cfg.max); paramIn.step = String(cfg.step);
      state.path.p = clamp(Number.isFinite(state.path.p) ? state.path.p : cfg.value, cfg.min, cfg.max);
      paramIn.value = String(state.path.p);
      paramOut.textContent = fmtNum(state.path.p, 2) + (cfg.unit || '');
      paramRow.style.setProperty('--fill', String((state.path.p - cfg.min) / (cfg.max - cfg.min)));
    }
    for (const [k, b] of pathBtns) b.setAttribute('aria-pressed', String(k === kind));
    sketchNote.hidden = kind !== 'sketch';
    if (kind === 'sketch') {
      sketchNote.textContent = !live ? 'Sketching needs the 3D picture.'
        : state.armed ? 'Now draw on the lower plane. The curtain grows as you draw.' : 'Press Sketch again to draw a new path.';
    }
    el.classList.toggle('vol-armed', state.armed);
    legend.style.background = state.shade === 'arg' ? HUES : hiddenRampCss();
    shadeT.setAttribute('aria-pressed', String(state.shade === 't'));
    shadeArg.setAttribute('aria-pressed', String(state.shade === 'arg'));
  }
  function arm(on) {
    state.armed = !!on && live;
    if (live) view.canvas.style.touchAction = state.armed ? 'none' : (coarse ? 'pan-y' : 'none');
  }
  function choosePath(kind, { p, quiet = false, keepClock = false } = {}) {
    const cfg = pathParam(kind, state.fn.R);
    arm(kind === 'sketch');
    state.path = { kind, p: p !== undefined ? p : (kind === state.fn.path.kind ? state.fn.path.p : kind === 'grid' ? state.fn.grid : cfg ? cfg.value : 0) };
    if (!keepClock) { state.t = 0; state.playing = false; state.lifting = false; state.lift = 0; if (stage) stage.setLift(0); toneOff(); }
    syncParam();
    rebuildPath();
    if (!quiet) syncUrl();
  }
  function setShade(s) {
    state.shade = s === 'arg' ? 'arg' : 't';
    syncParam();
    rebuildPath();
  }
  function setFn(fn, { path: wantPath = null, quiet = false } = {}) {
    state.fn = fn;
    state.probe = { re: fn.probe.re, im: fn.probe.im };
    for (const [k, b] of fnBtns) b.setAttribute('aria-pressed', String(k === fn.id));
    customForm.hidden = fn.id !== 'custom';
    if (stage) stage.setFunction(fn);
    if (stage && state.field) stage.setField(dens().field);
    showProbe();
    const kind = wantPath || (state.path.kind === 'sketch' || state.path.kind === 'lab' ? state.path.kind : fn.path.kind);
    choosePath(kind, { quiet: true, p: kind === fn.path.kind ? fn.path.p : undefined });
    arm(false); syncParam();
    if (!quiet) syncUrl();
  }
  function chooseFn(id) {
    if (id === 'custom') { customForm.hidden = false; applyCustom(false); customInput.focus(); return; }
    const fn = vfuncById(id);
    if (fn) setFn(fn);
  }
  function applyCustom(fromForm, label) {
    const res = customFunc(customInput.value, label);
    customError.hidden = res.ok;
    if (!res.ok) { customError.textContent = res.error; for (const [k, b] of fnBtns) b.setAttribute('aria-pressed', String(k === 'custom')); return false; }
    state.customSrc = res.fn.src;
    try { if (store && fromForm) store.set('volume.custom', res.fn.src); } catch { /* not saved */ }
    setFn(res.fn);
    return true;
  }
  function setField(on) {
    state.field = !!on;
    fieldBtn.setAttribute('aria-pressed', String(state.field));
    if (stage) stage.setField(state.field ? dens().field : 0);
    syncSparks();
    syncShowNote();
    if (live) view.requestRender();
  }
  function setPaint(on) {
    state.paint = !!on;
    paintBtn.setAttribute('aria-pressed', String(state.paint));
    if (stage) stage.setPaint(state.paint);
    renderExplain();
    if (live) view.requestRender();
  }
  function setFlow(on) {
    state.flow = !!on;
    flowBtn.setAttribute('aria-pressed', String(state.flow));
    syncSparks();
    if (live) view.requestRender();
  }
  function syncShowNote() {
    showNote.textContent = state.rich
      ? 'Rich drawing is on: more rays, and points of light that ride the rays from z to f(z).'
      : (state.field ? 'One ray from each point of a lattice: the whole map at a glance.' : '');
    flowBtn.hidden = !state.rich;
  }
  function syncUrl() {
    try {
      const kind = state.path.kind;
      const tail = kind === state.fn.path.kind || kind === 'sketch' || kind === 'lab' ? '' : '-' + (kind === 'none' ? 'point' : kind === 'vline' ? 'line' : kind);
      history.replaceState(history.state, '', href('volume-' + state.fn.id + tail));
    } catch { /* a sandboxed history keeps its address */ }
  }

  // ---------------------------------------------------------------- controls wiring
  paramIn.addEventListener('input', () => {
    state.path.p = Number(paramIn.value);
    syncParam();
    rebuildPath();
  });
  tIn.addEventListener('input', () => { state.playing = false; state.t = Number(tIn.value); showTraveller(); syncClocks(); if (live) view.requestRender(); });
  liftIn.addEventListener('input', () => { state.lifting = false; setLift(Number(liftIn.value)); syncClocks(); });
  const fromInputs = () => {
    const re = Number(reIn.value), im = Number(imIn.value);
    if (Number.isFinite(re) && Number.isFinite(im)) moveProbe({ re, im }, true);
  };
  reIn.addEventListener('input', fromInputs);
  imIn.addEventListener('input', fromInputs);
  keysBtn.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.01 : 0.1;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const r = (x) => Math.round(x * 1000) / 1000;
    moveProbe({ re: r(state.probe.re + d[0] * step), im: r(state.probe.im + d[1] * step) });
  });

  // ---------------------------------------------------------------- pointer: drag the probe, tap to place it, sketch a path
  let drag = null, tap = null, sketchDirty = false;
  if (live) {
    const canvas = view.canvas;
    const local = (e) => { const r = viewHost.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const nearProbe = (p) => { const s = stage.screenOf(state.probe); return Math.hypot(s.x - p.x, s.y - p.y) <= (coarse ? 40 : 26); };
    const onDown = (e) => {
      if (e.target !== canvas || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = local(e);
      if (state.armed) {
        const z = stage.pickZ(p.x, p.y, true);
        if (!z) return;
        drag = { kind: 'sketch', id: e.pointerId, pts: [z] };
      } else if (nearProbe(p)) {
        drag = { kind: 'probe', id: e.pointerId };
        toneOn();
      } else { tap = { x: p.x, y: p.y, t: performance.now(), id: e.pointerId }; return; }
      view.controls.enabled = false;                         // this drag is ours: the camera stays still
      cam.tween = null;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* an old browser keeps going without capture */ }
      e.preventDefault();
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = local(e);
      const z = stage.pickZ(p.x, p.y, true);
      if (!z) return;
      if (drag.kind === 'probe') moveProbe(z);
      else {
        const last = drag.pts[drag.pts.length - 1];
        if (Math.hypot(z.re - last.re, z.im - last.im) > state.fn.R / 150) { drag.pts.push(z); sketchDirty = true; }
      }
    };
    const onUp = (e) => {
      if (drag && e.pointerId === drag.id) {
        if (drag.kind === 'sketch') finishSketch(drag.pts);
        else { cue('arrive'); if (!state.playing) toneOff(); }
        drag = null;
        view.controls.enabled = true;
        return;
      }
      if (tap && e.pointerId === tap.id && e.type === 'pointerup') {
        const p = local(e);
        if (Math.hypot(p.x - tap.x, p.y - tap.y) < 6 && performance.now() - tap.t < 400) {
          const z = stage.pickZ(p.x, p.y, false);
          if (z) { moveProbe(z); cue('arrive'); }
        }
      }
      tap = null;
    };
    // A finger that starts on the probe (or while sketching) must not scroll the page.
    const onTouch = (e) => {
      if (state.armed) { e.preventDefault(); return; }
      const t = e.touches[0];
      if (t && e.touches.length === 1 && nearProbe(local(t))) e.preventDefault();
    };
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
    syncParam();
    rebuildPath();
    if (even.length > 1 && !reduced()) startTravel();
  }

  // ---------------------------------------------------------------- the frame clock
  if (live) {
    view.onFrame((dt) => {
      if (disposed) return;
      let dirty = false;
      if (cam.tween) {
        const tw = cam.tween;
        tw.u = Math.min(1, tw.u + dt / 0.8);
        const e = ease(tw.u), mix = (a, b) => a + (b - a) * e;
        // the lens is mixed through its tangent, so the picture keeps its size while the perspective flattens
        const ta = Math.tan(tw.from.fov * PI / 360), tb = Math.tan(tw.to.fov * PI / 360);
        cam.theta = mix(tw.from.theta, tw.to.theta); cam.phi = mix(tw.from.phi, tw.to.phi);
        cam.fov = Math.atan(1 / mix(1 / ta, 1 / tb)) * 360 / PI;
        cam.margin = mix(tw.from.margin, tw.to.margin); cam.zoom = mix(tw.from.zoom, tw.to.zoom);
        if (tw.u >= 1) cam.tween = null;
        applyCam();
        dirty = true;
      }
      if (state.playing && path) {
        state.t += dt / TRAVEL_SECONDS;
        if (state.t >= 1) { state.t = 1; showTraveller(); stopTravel(true); } else showTraveller();
        tIn.value = String(state.t);
        dirty = true;
      }
      if (state.lifting && path) {
        const u = Math.min(1, lifeU + dt / LIFT_SECONDS);
        lifeU = u;
        setLift(ease(u));
        liftIn.value = String(state.lift);
        if (u >= 1) { lifeU = 0; stopLift(true); }
        dirty = true;
      } else lifeU = state.lift > 0 && state.lift < 1 ? unease(state.lift) : 0;
      if (sketchDirty && drag && drag.kind === 'sketch') {
        sketchDirty = false;
        state.sketch = drag.pts.slice();
        path = pathFromCurves([state.sketch], 'sketch');
        images = imageOf(state.fn, path);
        stage.setPath(path, images, { shade: state.shade, rays: dens().rays });
        dirty = true;
      }
      if (state.rich && state.flow && stage.hasSparks && (!reduced() || flowAsked)) { stage.tickSparks(dt); dirty = true; }
      if (dirty) view.requestRender();
      view.camera.updateMatrixWorld();
      stage.placeLabels();
    });
  }
  let lifeU = 0, flowAsked = false;
  const unease = (s) => { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (ease(m) < s) lo = m; else hi = m; } return (lo + hi) / 2; };
  flowBtn.addEventListener('click', () => { flowAsked = state.flow; });

  // ---------------------------------------------------------------- rich drawing
  let richSeq = 0;
  async function syncRich() {
    const seq = ++richSeq;
    let on = false;
    if (richActive() && live) {
      try { const s = await gpuSupport(); on = !!(s && (s.webgl2 || s.webgpu)); } catch { on = false; }
    }
    if (disposed || seq !== richSeq || on === state.rich) { syncShowNote(); return; }
    state.rich = on;
    syncShowNote();
    if (stage && state.field) stage.setField(dens().field);
    rebuildPath();
  }
  cleanups.push(onRenderModeChange(() => { syncRich(); }));

  // ---------------------------------------------------------------- start
  let fn0 = want.fn && want.fn !== 'custom' ? vfuncById(want.fn) : null;
  if (!fn0 && want.fn === 'custom') {
    customInput.value = state.customSrc;
    const res = customFunc(state.customSrc, want.label);
    if (res.ok) fn0 = res.fn;
  }
  const flight = want.path === 'flight';
  setFn(fn0 || VFUNCS[0], { quiet: true, path: flight ? 'grid' : want.path });
  syncShowNote();
  goView('three', true);
  if (live) view.controls.saveState();
  syncRich();
  if (!reduced() && path) { if (flight) startLift(); else startTravel(); }

  const mv = (window.__mv = window.__mv || {});
  mv.volume = { state, stage, view, get path() { return path; }, get images() { return images; }, get facts() { return facts; }, setFn, choosePath, moveProbe, goView };

  return () => {
    if (disposed) return;
    disposed = true;
    toneOff();
    for (const c of cleanups.splice(0)) { try { c(); } catch { /* keep unmounting */ } }
    if (stage) stage.dispose();
    view.dispose();
    removeStyle();
    if (mv.volume && mv.volume.view === view) delete mv.volume;
    header.remove(); grid.remove(); links.remove();
    el.classList.remove('vol-armed');
  };
}
