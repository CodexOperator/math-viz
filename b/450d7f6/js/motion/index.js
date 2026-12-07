// js/motion/index.js — the moment player: a time microscope over a scene.
//
//   mountMoment(host, refOrSpec, opts) -> Promise<{ destroy(), seek(t), freeze(on), el }>
//     refOrSpec   a ref string from js/data/moments.js ('concept:cif', 'trick:ml', 'proc:radius/3', 'problem:<id>/<n>')
//                 or a spec { scene, preset, t, span, caption }
//     opts        { compact: smaller, inside a card · caption: false hides the sentence · autoplay: false starts frozen }
//   It snaps the scene to t and plays a short stretch around it, forward and then backward, slowing at the turns.
//   The ruler shows the whole animation on top and the magnified stretch below it. Under reduced motion it shows the
//   frame at t with step buttons and never loops. It stops drawing when it is off screen or the tab is hidden.
//
//   momentOf(ref) -> spec or null · hasMoment(ref) -> boolean · drawFrame(canvas, spec, t, { mini, scale }) ·
//   posterURL(ref, { w, h, scale }) -> PNG data URL of the frame at the moment, for the mind map's posters.
import { h, addStyle } from '../core/rich.js';
import { onThemeChange, prefersReducedMotion } from '../core/theme.js';
import { cue } from '../core/sound.js';
import { MOMENTS } from '../data/moments.js';
import { getScene } from './scenes.js';
import { resolvePreset, beatAt } from './scene.js';
import { renderScene, resetPalette } from './paint.js';
import { CSS } from './style.js';

const SPEEDS = [0.25, 0.5, 1];
const DEFAULT_SPAN = 0.6;
const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const momentOf = (ref) => (typeof ref === 'string' ? MOMENTS[ref] || null : ref || null);
export const hasMoment = (ref) => !!momentOf(ref) && !!getScene(momentOf(ref).scene);
export const sceneOf = (spec) => (spec ? getScene(spec.scene) || null : null);

function ensureStyle() {
  if (typeof document === 'undefined' || document.querySelector('style[data-for="motion"]')) return;
  addStyle('motion', CSS);
}

// Size a canvas for the device pixel ratio and return its 2D context scaled to CSS pixels.
function fitCanvas(canvas, w, hh, mult = 1) {
  const dpr = Math.min(4, Math.min(3, window.devicePixelRatio || 1) * mult);
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(hh * dpr));
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return c;
}

// One frame of a moment's scene on a canvas (posters on the mind map use this with { mini: true }).
export function drawFrame(canvas, spec, t, opts = {}) {
  const scene = getScene(spec.scene);
  if (!scene) return false;
  const w = opts.w || canvas.clientWidth || 176, hh = opts.h || canvas.clientHeight || 72;
  const c = fitCanvas(canvas, w, hh, opts.scale || 1);
  renderScene(scene, c, w, hh, t == null ? spec.t : t, resolvePreset(scene, spec.preset), { mini: !!opts.mini, zoom: opts.zoom });
  return true;
}

// A small still of a moment as a PNG data URL (the mind map's Motion lens puts one on every bubble). null when the
// ref has no moment. Call newPalette() first when the theme has changed.
let posterCanvas = null;
export function posterURL(refOrSpec, { w = 168, h: hh = 72, scale = 2, t } = {}) {
  const spec = momentOf(refOrSpec);
  const scene = spec ? getScene(spec.scene) : null;
  if (!scene || typeof document === 'undefined') return null;
  if (!posterCanvas) posterCanvas = document.createElement('canvas');
  const W = Math.round(w * scale), H = Math.round(hh * scale);
  if (posterCanvas.width !== W || posterCanvas.height !== H) { posterCanvas.width = W; posterCanvas.height = H; }
  const c = posterCanvas.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, hh);
  try { renderScene(scene, c, w, hh, t == null ? spec.t : t, resolvePreset(scene, spec.preset), { mini: true }); } catch { return null; }
  return posterCanvas.toDataURL('image/png');
}
export const newPalette = () => resetPalette();

const fmtT = (t) => `${(Math.round(t * 10) / 10).toFixed(1)} s`;

export async function mountMoment(host, refOrSpec, opts = {}) {
  ensureStyle();
  const spec = momentOf(refOrSpec);
  const scene = spec ? getScene(spec.scene) : null;
  if (!spec || !scene) {
    const p = h('p', { class: 'muted mom-missing' }, 'This animation is not built yet.');
    host.append(p);
    return { el: p, destroy() { p.remove(); }, seek() {}, freeze() {} };
  }
  const preset = resolvePreset(scene, spec.preset);
  const D = scene.duration;
  const t0 = clamp(Number(spec.t) || 0, 0, D);
  const span = clamp(Number(spec.span) || DEFAULT_SPAN, 0.15, D / 2);
  const lo = clamp(t0 - span, 0, D), hi = clamp(t0 + span, 0, D);
  const reduced = prefersReducedMotion();
  const stepSize = Math.max(0.05, (hi - lo) / 8);

  const api = {};
  const state = {
    t: t0, mode: 'loop', frozen: reduced || opts.autoplay === false, speed: Number(read('mv:motion.speed', '0.5')) || 0.5,
    u: 0.5, dir: 1, zoomOn: read('mv:motion.zoom', 'off') === 'on' && !!scene.focusAt, zoom: 0, visible: true, hold: 0, beat: null,
  };
  if (!SPEEDS.includes(state.speed)) state.speed = 0.5;
  // The loop runs t = lo + (hi − lo)(1 − cos πu)/2: slow at both turns. Start where that gives t0.
  state.u = hi > lo ? Math.acos(clamp(1 - (2 * (t0 - lo)) / (hi - lo), -1, 1)) / Math.PI : 0;
  if (state.zoomOn) state.zoom = 1;

  // ---------------------------------------------------------------- DOM
  const canvas = h('canvas', { class: 'mom-canvas', role: 'img', 'aria-label': `${scene.title}. ${spec.caption || ''}` });
  const beatEl = h('p', { class: 'mom-beat' });
  const stage = h('div', { class: 'mom-stage' }, canvas);

  const tick = (t, cls, title) => h('span', { class: cls, style: `left:${((t / D) * 100).toFixed(3)}%`, title: title || null });
  const whole = h('div', { class: 'mom-track mom-whole', role: 'slider', tabindex: '0', 'aria-label': 'Time in the whole animation', 'aria-valuemin': '0', 'aria-valuemax': String(D), 'aria-valuenow': String(t0), 'aria-valuetext': fmtT(t0) });
  const win = h('span', { class: 'mom-window', style: `left:${((lo / D) * 100).toFixed(3)}%;width:${(((hi - lo) / D) * 100).toFixed(3)}%` });
  const headW = h('span', { class: 'mom-head' });
  whole.append(win, ...scene.beats.map((b) => tick(b.t, 'mom-tick', b.name)), tick(t0, 'mom-mark', 'the moment'), headW);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const funnel = document.createElementNS(SVGNS, 'svg');
  funnel.setAttribute('class', 'mom-funnel');
  funnel.setAttribute('viewBox', '0 0 100 10');
  funnel.setAttribute('preserveAspectRatio', 'none');
  funnel.setAttribute('aria-hidden', 'true');
  const poly = document.createElementNS(SVGNS, 'polygon');
  poly.setAttribute('points', `${(lo / D) * 100},0 ${(hi / D) * 100},0 100,10 0,10`);
  funnel.append(poly);
  const lens = h('div', { class: 'mom-track mom-lens', role: 'slider', tabindex: '0', 'aria-label': 'Time inside the magnified stretch', 'aria-valuemin': String(lo), 'aria-valuemax': String(hi), 'aria-valuenow': String(t0), 'aria-valuetext': fmtT(t0) });
  const lensPos = (t) => `${(((t - lo) / Math.max(1e-6, hi - lo)) * 100).toFixed(3)}%`;
  const fine = (hi - lo) <= 1.6 ? 0.1 : 0.25;
  for (let x = Math.ceil(lo / fine - 1e-9) * fine; x <= hi + 1e-9; x += fine) lens.append(h('span', { class: 'mom-fine', style: `left:${lensPos(x)}` }));
  for (const b of scene.beats) if (b.t >= lo - 1e-9 && b.t <= hi + 1e-9) lens.append(h('span', { class: 'mom-tick', style: `left:${lensPos(b.t)}`, title: b.name }));
  const headL = h('span', { class: 'mom-head' });
  lens.append(h('span', { class: 'mom-mark', style: `left:${lensPos(t0)}`, title: 'the moment' }), headL);
  const times = h('div', { class: 'mom-times', 'aria-hidden': 'true' }, h('span', null, fmtT(lo)), h('span', { class: 'mom-now' }), h('span', null, fmtT(hi)));
  const mag = Math.max(1, D / Math.max(1e-6, hi - lo));
  const ruler = h('div', { class: 'mom-ruler' },
    h('div', { class: 'mom-ruler-head', 'aria-hidden': 'true' }, h('span', null, `Whole animation · ${Math.round(D)} s`), h('span', null, `Time ×${mag >= 10 ? Math.round(mag) : mag.toFixed(1)}`)),
    whole, funnel, lens, times);

  const freezeBtn = h('button', { type: 'button', class: 'btn mom-btn mom-freeze', 'data-on': String(state.frozen) }, state.frozen ? 'Play' : 'Freeze');
  const speedSeg = h('div', { class: 'seg mom-speed', role: 'group', 'aria-label': 'Speed' });
  const speedBtns = SPEEDS.map((s) => { const b = h('button', { type: 'button', 'aria-pressed': String(s === state.speed), 'data-speed': String(s) }, `${s}×`); speedSeg.append(b); return b; });
  const zoomBtn = scene.focusAt ? h('button', { type: 'button', class: 'btn mom-btn mom-zoom', 'aria-pressed': String(state.zoomOn), title: 'Follow the action up close' }, 'Zoom in') : null;
  const wholeBtn = h('button', { type: 'button', class: 'btn mom-btn mom-whole-btn' }, 'Play the whole thing');
  const back = h('button', { type: 'button', class: 'btn mom-btn mom-step', 'aria-label': 'Step back in time' }, '◀ Step');
  const fwd = h('button', { type: 'button', class: 'btn mom-btn mom-step', 'aria-label': 'Step forward in time' }, 'Step ▶');
  const snap = h('button', { type: 'button', class: 'btn btn-quiet mom-btn mom-snap', hidden: true }, 'Back to the moment');
  const controls = h('div', { class: 'mom-controls' }, reduced ? [back, fwd, zoomBtn, snap] : [freezeBtn, speedSeg, zoomBtn, wholeBtn, snap]);
  const caption = spec.caption && opts.caption !== false ? h('p', { class: 'mom-caption' }, spec.caption) : null;
  const root = h('div', { class: `mom${opts.compact ? ' mom-compact' : ''}`, role: 'group', tabindex: '0', 'aria-label': `Animation: ${scene.title}. ${reduced ? 'Arrow' : 'Space freezes, arrow'} keys step, Home goes back to the moment.`, 'data-scene': scene.id, 'data-mode': 'loop' },
    caption, stage, beatEl, ruler, controls);
  host.append(root);

  // ---------------------------------------------------------------- drawing
  let cssW = 0, cssH = 0;
  function size() {
    const w = Math.max(160, stage.clientWidth || root.clientWidth || 320);
    const narrow = w < 430;
    let aspect = scene.aspect || 1.6;
    if (scene.panels === 2 && narrow) aspect = 0.92;
    else if (narrow) aspect = Math.min(aspect, 1.35);
    const maxH = Math.max(220, (window.innerHeight || 700) * (opts.compact ? 0.5 : 0.6));
    cssW = w;
    cssH = Math.round(Math.min(w / aspect, maxH));
    canvas.style.height = `${cssH}px`;
  }
  let lastBeat = null;
  let lastShownT = null;
  function draw() {
    if (!cssW) size();
    const c = fitCanvas(canvas, cssW, cssH);
    const focus = state.zoom > 0.001 && scene.focusAt ? scene.focusAt(state.t, preset) : null;
    renderScene(scene, c, cssW, cssH, state.t, preset, { zoom: focus ? { amount: state.zoom, focus } : null });
    const pct = `${((state.t / D) * 100).toFixed(3)}%`;
    headW.style.left = pct;
    const inWin = state.t >= lo - 1e-6 && state.t <= hi + 1e-6;
    headL.style.left = lensPos(clamp(state.t, lo, hi));
    headL.dataset.out = String(!inWin);
    times.children[1].textContent = fmtT(state.t);
    // The slider values for assistive technology: written when the shown time changes, not on every frame
    // (a screen reader on a focused ruler would otherwise be told sixty times a second).
    const shownT = fmtT(state.t);
    if (shownT !== lastShownT) {
      lastShownT = shownT;
      whole.setAttribute('aria-valuenow', state.t.toFixed(2));
      whole.setAttribute('aria-valuetext', shownT);
      lens.setAttribute('aria-valuenow', clamp(state.t, lo, hi).toFixed(2));
      lens.setAttribute('aria-valuetext', shownT);
    }
    const b = beatAt(scene, state.t);
    if (b !== lastBeat) {
      if (lastBeat && state.mode === 'whole' && !state.frozen) cue('tick');
      lastBeat = b;
      beatEl.textContent = b ? b.name : '';
    }
    snap.hidden = inWin && state.mode !== 'whole';
  }

  // ---------------------------------------------------------------- the clock
  let raf = 0, last = 0, mounted = false, dead = false;
  // A caller may drop the player from the page without calling destroy() (a card that re-renders). Clean up then.
  const gone = () => { if (!dead && mounted && !root.isConnected) api.destroy(); return dead; };
  const running = () => !state.frozen && state.visible && !document.hidden && !reduced;
  function frame(now) {
    raf = 0;
    if (gone()) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const zt = state.zoomOn ? 1 : 0;
    if (state.zoom !== zt) state.zoom = Math.abs(zt - state.zoom) < 0.02 ? zt : state.zoom + (zt - state.zoom) * Math.min(1, dt * 7);
    if (running()) {
      if (state.mode === 'whole') {
        if (state.hold > 0) { state.hold -= dt; if (state.hold <= 0) toLoop(); }
        else {
          state.t = Math.min(D, state.t + dt * state.speed);
          if (state.t >= D) { state.hold = 0.9; cue('arrive'); }
        }
      } else {
        const sweep = Math.max(0.9, (hi - lo) * 1.25);
        state.u += (state.dir * dt * state.speed) / sweep;
        if (state.u >= 1) { state.u = 1; state.dir = -1; cue('flip', { pan: 0.6 }); }
        else if (state.u <= 0) { state.u = 0; state.dir = 1; cue('flip', { pan: -0.6 }); }
        state.t = lo + ((hi - lo) * (1 - Math.cos(Math.PI * state.u))) / 2;
      }
    }
    draw();
    if (running() || state.zoom !== zt) kick();
  }
  function kick() { if (!raf && state.visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function setFrozen(on) {
    state.frozen = !!on;
    freezeBtn.dataset.on = String(state.frozen);   // the word is the state: no aria-pressed as well
    freezeBtn.textContent = state.frozen ? 'Play' : 'Freeze';
    root.dataset.frozen = String(state.frozen);
    if (!state.frozen) kick();
  }
  function toLoop() {
    state.mode = 'loop';
    state.hold = 0;
    state.t = t0;
    state.u = hi > lo ? Math.acos(clamp(1 - (2 * (t0 - lo)) / (hi - lo), -1, 1)) / Math.PI : 0;
    state.dir = 1;
    root.dataset.mode = 'loop';
    wholeBtn.textContent = 'Play the whole thing';
    cue('snap');
    draw();
    kick();
  }
  function toWhole() {
    state.mode = 'whole';
    state.t = 0;
    state.hold = 0;
    root.dataset.mode = 'whole';
    wholeBtn.textContent = 'Back to the moment';
    setFrozen(false);
    cue('open');
    draw();
    kick();
  }
  // Put the clock at t by hand. Inside the magnified stretch the loop picks up from there; outside it the scene just shows t.
  function seek(t, { freeze = true } = {}) {
    state.hold = 0;          // a scrub during the pause at the end of a pass: the pass is over, do not snap back on Play
    state.t = clamp(t, 0, D);
    if (state.mode === 'loop' && state.t >= lo && state.t <= hi && hi > lo) state.u = Math.acos(clamp(1 - (2 * (state.t - lo)) / (hi - lo), -1, 1)) / Math.PI;
    else if (state.mode === 'loop') { state.mode = 'whole'; state.hold = 0; root.dataset.mode = 'whole'; wholeBtn.textContent = 'Back to the moment'; }
    if (freeze) setFrozen(true);
    draw();
  }

  // ---------------------------------------------------------------- controls
  const off = [];
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
  on(freezeBtn, 'click', () => { setFrozen(!state.frozen); cue('step'); });
  speedBtns.forEach((b) => on(b, 'click', () => {
    state.speed = Number(b.dataset.speed);
    write('mv:motion.speed', String(state.speed));
    speedBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (state.frozen) setFrozen(false);
  }));
  if (zoomBtn) on(zoomBtn, 'click', () => {
    state.zoomOn = !state.zoomOn;
    zoomBtn.setAttribute('aria-pressed', String(state.zoomOn));
    write('mv:motion.zoom', state.zoomOn ? 'on' : 'off');
    if (reduced) { state.zoom = state.zoomOn ? 1 : 0; draw(); } else kick();
  });
  on(wholeBtn, 'click', () => { if (state.mode === 'whole') toLoop(); else toWhole(); });
  on(snap, 'click', () => { toLoop(); if (reduced) setFrozen(true); });
  on(back, 'click', () => { seek(state.t - stepSize); cue('step'); });
  on(fwd, 'click', () => { seek(state.t + stepSize); cue('step'); });
  on(canvas, 'click', () => { if (!reduced) setFrozen(!state.frozen); });

  // Drag on either track to scrub.
  const scrub = (track, toTime) => {
    let dragging = false;
    const at = (e) => { const r = track.getBoundingClientRect(); return toTime(clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1)); };
    on(track, 'pointerdown', (e) => { dragging = true; try { track.setPointerCapture(e.pointerId); } catch { /* no capture */ } seek(at(e)); e.preventDefault(); });
    on(track, 'pointermove', (e) => { if (dragging) seek(at(e)); });
    const end = () => { dragging = false; };
    on(track, 'pointerup', end);
    on(track, 'pointercancel', end);
    on(track, 'keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      seek(state.t + d * (track === whole ? D / 40 : stepSize / 2));
    });
  };
  scrub(whole, (f) => f * D);
  scrub(lens, (f) => lo + f * (hi - lo));

  on(root, 'keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const inButton = e.target instanceof Element && e.target.closest('button');
    if ((e.key === ' ' || e.key === 'k') && !inButton) { e.preventDefault(); if (!reduced) setFrozen(!state.frozen); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(state.t - stepSize); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); seek(state.t + stepSize); }
    else if (e.key === 'Home') { e.preventDefault(); toLoop(); if (reduced) setFrozen(true); }
  });

  // ---------------------------------------------------------------- environment: size, theme, visibility
  let ro = null;
  try { ro = new ResizeObserver(() => { if (gone()) return; const w = stage.clientWidth; if (w && Math.abs(w - cssW) > 1) { size(); draw(); } }); ro.observe(stage); } catch { ro = null; }
  let io = null;
  try {
    io = new IntersectionObserver((entries) => { if (gone()) return; for (const en of entries) { state.visible = en.isIntersecting; if (state.visible) { draw(); kick(); } } }, { threshold: 0.05 });
    io.observe(root);
  } catch { io = null; }
  const onVis = () => { if (!gone() && !document.hidden) kick(); };
  document.addEventListener('visibilitychange', onVis);
  off.push(() => document.removeEventListener('visibilitychange', onVis));
  off.push(onThemeChange(() => { if (gone()) return; resetPalette(); draw(); }));
  on(window, 'resize', () => { if (gone()) return; size(); draw(); });

  Object.assign(api, {
    el: root,
    seek: (t) => seek(t),
    freeze: (v = true) => setFrozen(v),
    state: () => ({ t: state.t, mode: state.mode, frozen: state.frozen, lo, hi, t0 }),
    destroy() {
      if (dead) return;
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      state.visible = false;
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      for (const f of off.splice(0)) { try { f(); } catch { /* already gone */ } }
      root.remove();
    },
  });

  root.dataset.frozen = String(state.frozen);
  size();
  draw();
  cue('snap');
  kick();

  mounted = root.isConnected;
  return api;
}
