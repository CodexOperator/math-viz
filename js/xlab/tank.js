// js/xlab/tank.js — experiment "Fluid tank": a glass tank of coloured water whose floor is a patch of the z-plane.
// Contract: see js/stations/xlab.js. No GPU context exists until the reader presses "Start the tank".
//
// Three drives, each said in one sentence inside the picture (tank-field.js DRIVES):
//   Height   the still water stands as high as |f(z)| (log-squeezed, cut off near poles); its colour is arg f(z).
//   Flow     the water is pulled along the Pólya field conj f(z); ink dropped in it is carried along.
//   Stretch  the still water stands as high as |f'(z)|; its colour is arg f'(z).
// In every drive a tap makes a ripple and a drag stirs. "Pulse" drops a ring on the circle |z| = 1.
//
// Files: tank-field.js bakes the function on a grid (CPU, through the site's expression compiler js/gpu/expr.js)
// and draws the still 2D picture; tank-gl.js runs the water on the GPU and draws it (sources are listed there).
//
// Testing switches: ?gpu=none shows the still picture only; ?tank=nofloat runs without float render targets;
// ?tank=pin keeps the full resolution on a slow machine.
// The root element carries __tank = { stats(), bench(frames) } so tools can read the simulation back.
import { h, addStyle } from '../core/rich.js';
import { cssVar, getTheme, onThemeChange, prefersReducedMotion } from '../core/theme.js';
import { gpuOverride } from '../core/render-mode.js';
import { compileExpr } from '../gpu/expr.js';
import { DRIVES, FUNCTIONS, bakeField, drawStill } from './tank-field.js';

const CSS = `
.tk-root{display:grid;gap:.6rem;min-width:0}
.tk-frame{position:relative;width:100%;aspect-ratio:16/10;min-height:30rem;max-height:80vh;overflow:hidden;border:1px solid var(--border-strong);border-radius:var(--radius);background:var(--bg);user-select:none;-webkit-user-select:none}
.tk-frame canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.tk-frame canvas[hidden],.tk-row[hidden]{display:none}
.tk-gl{touch-action:none;cursor:grab;outline-offset:-3px}
.tk-gl[data-stir="1"]{cursor:crosshair}
.tk-top,.tk-bottom{position:absolute;left:0;right:0;display:grid;gap:.35rem;padding:.45rem;pointer-events:none}
.tk-top{top:0}.tk-bottom{bottom:0}
.tk-row{display:flex;gap:.4rem;overflow-x:auto;scrollbar-width:none;pointer-events:auto;padding:1px}
.tk-row::-webkit-scrollbar{display:none}
.tk-row .chip,.tk-row .btn{flex:none;white-space:nowrap;touch-action:manipulation}
.tk-row .chip{background:color-mix(in srgb,var(--surface) 86%,transparent)}
.tk-row .chip[aria-pressed="true"]{background:color-mix(in srgb,var(--accent) 22%,var(--surface))}
.tk-row .btn{background:color-mix(in srgb,var(--surface) 90%,transparent)}
.tk-form{display:flex;gap:.4rem;pointer-events:auto;align-items:center;flex-wrap:wrap;padding:.4rem .5rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);max-width:28rem}
.tk-form[hidden]{display:none}
.tk-form label{font-weight:600}
.tk-form input{flex:1 1 9rem;min-width:0;min-height:var(--tap);padding:0 .6rem;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font:16px/1.2 var(--font-mono)}
.tk-err{flex-basis:100%;margin:0;color:var(--danger);font-size:.9rem}
.tk-says{margin:0;justify-self:start;max-width:44rem;padding:.35rem .6rem;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--surface) 84%,transparent);color:var(--text);font-size:.92rem;line-height:1.35;pointer-events:none}
.tk-start{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:.5rem;pointer-events:none}
.tk-start[hidden]{display:none}
.tk-start .btn{pointer-events:auto;min-height:3.25rem;padding:0 1.4rem;font-size:1.05rem;box-shadow:var(--shadow)}
.tk-label{position:absolute;left:0;top:0;padding:0 .2rem;font:600 .8rem/1.2 var(--font);color:var(--text);text-shadow:0 0 3px var(--bg),0 0 3px var(--bg),0 0 2px var(--bg);pointer-events:none;white-space:nowrap;will-change:transform}
.tk-more{margin:0;color:var(--text-muted);font-size:.95rem;line-height:1.45}
.tk-more strong{color:var(--text);font-weight:600}
@media (max-width:520px){.tk-says{font-size:.85rem}.tk-frame{min-height:31rem}.tk-row{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 1.6rem),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 1.6rem),transparent);padding-right:1.4rem}}
`;

const hex = (s, fallback) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(s || '').trim());
  if (!m) return fallback;
  const v = parseInt(m[1], 16);
  return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function mount(host, ctx) {
  const off = addStyle('xlab-tank', CSS);
  const ac = new AbortController();
  const on = (el, type, fn, opts) => el.addEventListener(type, fn, { signal: ac.signal, ...(opts || {}) });
  const query = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } })();
  const reduced = () => { try { return prefersReducedMotion(); } catch { return false; } };
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches || innerWidth < 700; } catch { return false; } })();
  const canGL = typeof WebGL2RenderingContext !== 'undefined' && gpuOverride() !== 'none';

  const state = { src: 'z^2', custom: '', drive: 'flow', mode: 'stir', started: false, az: -0.6, el: 0.62, zoom: 1 };
  const view = { cx: 0, cy: 0, half: 2 };
  let field = bakeField(state.src, state.drive, 128, view);
  let tank = null;
  let dead = false;
  let raf = 0;
  let seen = true;
  let dirty = true;
  let awakeUntil = 0;
  let lastTouch = 0;
  let lastAuto = 0;
  let lastT = 0;
  let scale = 1;            // lowered when frames are slow
  let slow = 0;
  let frameMs = 0;
  const pinned = query.get('tank') === 'pin';      // tests: never lower the resolution

  // ----- the page ------------------------------------------------------------------------------------------------
  const still = h('canvas', { class: 'tk-still', 'aria-hidden': 'true' });
  const glc = h('canvas', { class: 'tk-gl', tabindex: '0', role: 'img', hidden: true });
  const says = h('p', { class: 'tk-says', role: 'status' });
  const more = h('p', { class: 'tk-more' });
  const note = h('p', { class: 'tk-more', role: 'status' });
  const labels = ['', '', '', ''].map(() => h('span', { class: 'tk-label', 'aria-hidden': 'true', hidden: true }));

  const fnRow = h('div', { class: 'tk-row', role: 'group', 'aria-label': 'Function' });
  const fnChips = new Map();
  for (const f of FUNCTIONS) {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, f.label);
    on(b, 'click', () => { form.hidden = true; setFunction(f.src); });
    fnChips.set(f.src, b);
    fnRow.append(b);
  }
  const typedChip = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', 'aria-expanded': 'false' }, 'f(z) = …');
  fnRow.append(typedChip);
  const input = h('input', { type: 'text', id: 'tk-formula', value: 'z^3 - 1', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode: 'text', 'aria-describedby': 'tk-err' });
  const err = h('p', { class: 'tk-err', id: 'tk-err', role: 'alert', hidden: true });
  const form = h('form', { class: 'tk-form', hidden: true },
    h('label', { for: 'tk-formula' }, 'f(z) ='), input, h('button', { type: 'submit', class: 'btn' }, 'Use'), err);
  on(typedChip, 'click', () => {
    form.hidden = !form.hidden;
    typedChip.setAttribute('aria-expanded', form.hidden ? 'false' : 'true');
    if (!form.hidden) input.focus();
  });
  on(form, 'submit', (e) => {
    e.preventDefault();
    const src = input.value.trim();
    try {
      if (!src) throw new Error('Type a formula in z, such as z^3 - 1.');
      compileExpr(src);
      err.hidden = true;
      state.custom = src;
      form.hidden = true;
      typedChip.setAttribute('aria-expanded', 'false');
      setFunction(src);
    } catch (ex) {
      err.textContent = `That formula could not be read. ${ex && ex.message ? ex.message : ''}`.trim();
      err.hidden = false;
    }
  });

  const driveRow = h('div', { class: 'tk-row', role: 'group', 'aria-label': 'What drives the water' });
  const driveChips = new Map();
  for (const d of DRIVES) {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, d.label);
    on(b, 'click', () => setDrive(d.id));
    driveChips.set(d.id, b);
    driveRow.append(b);
  }

  const pulseBtn = h('button', { type: 'button', class: 'btn', title: 'Drop a ring on the circle |z| = 1' }, 'Pulse');
  const modeBtn = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', title: 'When on, a drag anywhere turns the tank' }, 'Turn only');
  const clearBtn = h('button', { type: 'button', class: 'btn' }, 'Clear');
  const actRow = h('div', { class: 'tk-row', role: 'group', 'aria-label': 'Actions', hidden: true }, pulseBtn, modeBtn, clearBtn);
  on(pulseBtn, 'click', () => pulse());
  on(modeBtn, 'click', () => {
    state.mode = state.mode === 'stir' ? 'turn' : 'stir';
    modeBtn.setAttribute('aria-pressed', state.mode === 'turn' ? 'true' : 'false');
  });
  on(clearBtn, 'click', () => { if (tank) { tank.clear(); redraw(); } });

  const startBtn = h('button', { type: 'button', class: 'btn btn-primary' }, 'Start the tank');
  const startBox = h('div', { class: 'tk-start' }, startBtn);
  on(startBtn, 'click', () => start());

  const topBox = h('div', { class: 'tk-top' }, fnRow, driveRow, form);
  const bottomBox = h('div', { class: 'tk-bottom' }, says, actRow);
  const frame = h('div', { class: 'tk-frame' }, still, glc, ...labels,
    topBox, startBox, bottomBox);
  const root = h('div', { class: 'tk-root' }, frame, more, note);
  host.append(root);

  // ----- colours and words ---------------------------------------------------------------------------------------
  function themeColours() {
    const dark = getTheme() === 'dark';
    const bg = hex(cssVar('--bg'), dark ? [0.05, 0.07, 0.11] : [0.96, 0.95, 0.93]);
    const grid = hex(cssVar('--border-strong'), [0.46, 0.5, 0.6]);
    const axis = hex(cssVar('--text'), dark ? [0.9, 0.93, 0.96] : [0.1, 0.13, 0.19]);
    return dark
      ? { dark, bg, floor: [0.13, 0.17, 0.26], grid, axis, skyHi: [0.66, 0.76, 0.95], skyLo: [0.07, 0.1, 0.17], glass: [0.66, 0.76, 0.93], scat: 1.0, spec: 0.55 }
      : { dark, bg, floor: [1, 1, 1], grid, axis, skyHi: [1, 1, 1], skyLo: [0.76, 0.84, 0.93], glass: [0.34, 0.44, 0.58], scat: 0.5, spec: 0.5 };
  }
  const css3 = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
  function drawPoster() {
    const r = frame.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    still.width = Math.max(2, Math.round(r.width * dpr));
    still.height = Math.max(2, Math.round(r.height * dpr));
    const t = themeColours();
    const k = still.height / Math.max(1, r.height);
    drawStill(still, field, { floor: t.floor, grid: css3(t.grid), axis: css3(t.axis), dark: t.dark },
      { top: topBox.offsetHeight * k, bottom: bottomBox.offsetHeight * k });
  }
  function words() {
    const d = DRIVES.find((x) => x.id === state.drive);
    says.textContent = d.says;
    const bits = [];
    if (d.more) bits.push(h('strong', null, d.more), ' ');
    if (state.started) {
      bits.push(tank && !tank.simOK
        ? 'This device cannot run the moving water, so the surface stays still. Drag to turn the tank. Pinch, or hold Ctrl and scroll, to zoom.'
        : 'Tap the water for a ripple. Drag in the water to stir it. Drag outside the tank to turn it. Pinch, or hold Ctrl and scroll, to zoom.');
      if (reduced() && tank && tank.simOK) bits.push(' Reduced motion is on, so the water rests until you touch it.');
    } else if (canGL) bits.push('This is the tank from above. Press Start to fill it.');
    more.replaceChildren(...bits);
    const label = FUNCTIONS.find((f) => f.src === state.src);
    glc.setAttribute('aria-label', `A glass tank of water over the z-plane for f(z) = ${label ? label.label : state.src}. ${d.says}`);
  }
  function chips() {
    for (const [src, b] of fnChips) b.setAttribute('aria-pressed', src === state.src ? 'true' : 'false');
    const typed = !fnChips.has(state.src);
    typedChip.setAttribute('aria-pressed', typed ? 'true' : 'false');
    typedChip.textContent = state.custom ? `f(z) = ${state.custom.length > 14 ? state.custom.slice(0, 13) + '…' : state.custom}` : 'f(z) = …';
    for (const [id, b] of driveChips) b.setAttribute('aria-pressed', id === state.drive ? 'true' : 'false');
  }

  // ----- the water's settings ------------------------------------------------------------------------------------
  function applyParams() {
    if (!tank) return;
    const t = themeColours();
    const flow = state.drive === 'flow';
    tank.set({
      bg: t.bg, floor: t.floor, grid: t.grid, axis: t.axis, skyHi: t.skyHi, skyLo: t.skyLo, glass: t.glass, scat: t.scat, spec: t.spec,
      center: [view.cx, view.cy], half: view.half,
      sigma: flow ? 1.7 : (t.dark ? 1.6 : 2.3),
      speed: flow ? 0.0035 : 0, pull: flow ? 0.06 : 0.004, open: flow ? 1 : 0,
    });
    redraw();
  }
  function rebake(fresh) {
    field = bakeField(state.src, state.drive, 128, view);
    if (tank) {
      tank.setField(field);
      if (fresh) tank.clear();
      applyParams();
      if (fresh && state.drive === 'flow' && tank.simOK) {
        lastAuto = performance.now();
        if (!reduced()) pulse(true);
        else { tank.ring(0.5, { ink: 1.6, hue: true }); tank.step(1); }      // reduced motion: one still ring of ink
      }
    } else drawPoster();
    chips(); words();
    redraw();
  }
  function setFunction(src) { state.src = src; rebake(true); }
  function setDrive(id) { state.drive = id; rebake(true); }

  function wake(ms) { awakeUntil = Math.max(awakeUntil, performance.now() + ms); redraw(); }
  function pulse(auto) {
    if (!tank || !tank.simOK) return;
    tank.clear();                                            // every pulse starts from flat, clean water, so repeats read the same
    if (state.drive === 'flow') tank.ring(0.5, { ink: 1.6, hue: true });
    else tank.ring(0.5, { ink: 0.3, poke: 0.4, hue: false });
    if (!auto) lastTouch = performance.now();
    wake(reduced() ? 4500 : 9000);
  }

  // ----- camera --------------------------------------------------------------------------------------------------
  const FOV = 0.62;
  const TARGET = [0, 0, 0.26];
  function camera() {
    const w = glc.clientWidth || 2, hgt = glc.clientHeight || 1;
    const aspect = w / hgt;
    // keep the tank clear of the chip rows above and the caption below
    const padT = Math.min(topBox.offsetHeight, hgt * 0.3), padB = Math.min(bottomBox.offsetHeight, hgt * 0.3);
    const halfX = Math.atan(Math.tan(FOV / 2) * aspect);
    const halfY = Math.atan(Math.tan(FOV / 2) * Math.max(0.4, (hgt - padT - padB) / hgt));
    const fit = 1.14 / Math.sin(Math.min(halfY, halfX));
    const dist = fit * state.zoom;
    const ce = Math.cos(state.el), se = Math.sin(state.el);
    const eye = [TARGET[0] + dist * ce * Math.sin(state.az), TARGET[1] - dist * ce * Math.cos(state.az), TARGET[2] + dist * se];
    return { eye, target: TARGET, fov: FOV, aspect, shiftY: (padB - padT) / hgt };
  }
  function turn(dx, dy) {
    state.az -= dx * 0.008;
    state.el = clamp(state.el + dy * 0.006, 0.2, 1.5);
    redraw();
  }
  function zoomBy(k) { state.zoom = clamp(state.zoom * k, 0.5, 2.2); redraw(); }

  // Where the pointer's ray meets the water: tank coordinates x, y in -1..1, or null outside the tank.
  function pick(clientX, clientY) {
    const r = glc.getBoundingClientRect();
    const cam = camera();
    const nx = (clientX - r.left) / r.width * 2 - 1, ny = 1 - (clientY - r.top) / r.height * 2 - cam.shiftY;
    let fx = cam.target[0] - cam.eye[0], fy = cam.target[1] - cam.eye[1], fz = cam.target[2] - cam.eye[2];
    const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = fy, ry = -fx; const rl = Math.hypot(rx, ry) || 1; rx /= rl; ry /= rl;      // forward x up
    const ux = ry * fz, uy = -rx * fz, uz = rx * fy - ry * fx;
    const th = Math.tan(cam.fov / 2);
    const dx = fx + rx * nx * th * cam.aspect + ux * ny * th;
    const dy = fy + ry * nx * th * cam.aspect + uy * ny * th;
    const dz = fz + uz * ny * th;
    if (dz > -1e-4) return null;
    const P = tank ? tank.params : { d0: 0.12, amp: 0.66 };
    let x = 0, y = 0, lvl = P.d0 + P.amp * 0.5;
    for (let i = 0; i < 3; i++) {
      const t = (lvl - cam.eye[2]) / dz;
      x = cam.eye[0] + dx * t; y = cam.eye[1] + dy * t;
      if (Math.abs(x) > 1 || Math.abs(y) > 1) return null;
      lvl = P.d0 + P.amp * field.sampleB(x, y);
    }
    return [x, y];
  }
  function project(cam, m, p) {
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return w > 0 ? [(x / w * 0.5 + 0.5) * glc.clientWidth, (0.5 - y / w * 0.5) * glc.clientHeight] : null;
  }
  const num = (v) => String(Math.round(v * 100) / 100).replace('-', '−');
  const LABEL_AT = [[1.14, 0, 0], [-1.14, 0, 0], [0, 1.14, 0], [0, -1.14, 0]];
  function placeLabels(cam, m) {
    const text = [num(view.cx + view.half), num(view.cx - view.half), `${num(view.cy + view.half)}i`, `${num(view.cy - view.half)}i`];
    labels.forEach((el, i) => {
      const s = project(cam, m, LABEL_AT[i]);
      el.hidden = !s;
      if (!s) return;
      if (el.textContent !== text[i]) el.textContent = text[i];
      el.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px) translate(-50%, -50%)`;
    });
  }

  // ----- pointer, wheel and keys ---------------------------------------------------------------------------------
  const pts = new Map();
  let stir = null;          // the last point in the water while stirring
  let pinch = 0;
  let mid = null;
  function touchWater(a, b, first) {
    if (!tank || !tank.simOK) return;
    const flow = state.drive === 'flow';
    const k = tank.n * 0.5 * 0.3;
    const vel = [clamp((b[0] - a[0]) * k, -0.8, 0.8), clamp((b[1] - a[1]) * k, -0.8, 0.8)];
    const rgb = flow ? field.hueAt(b[0], b[1]) : [1, 1, 1];
    tank.touch({ a, b, vel, r: 0.07, poke: first ? (flow ? -0.25 : -0.45) : (flow ? -0.03 : -0.1), ink: [rgb[0], rgb[1], rgb[2], flow ? (first ? 1.6 : 1.0) : (first ? 0.3 : 0.12)] });
    lastTouch = performance.now();
    wake(reduced() ? 4500 : 9000);
  }
  on(glc, 'pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { glc.setPointerCapture(e.pointerId); } catch { /* gone */ }
    try { glc.focus({ preventScroll: true }); } catch { /* old browser */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      const hit = state.mode === 'stir' && tank && tank.simOK ? pick(e.clientX, e.clientY) : null;
      stir = hit;
      if (hit) { touchWater(hit, hit, true); glc.dataset.stir = '1'; }
    } else { stir = null; pinch = 0; mid = null; }
  });
  on(glc, 'pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') glc.dataset.stir = state.mode === 'stir' && tank && tank.simOK && pick(e.clientX, e.clientY) ? '1' : '0';
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      if (stir) { const hit = pick(e.clientX, e.clientY); if (hit) { touchWater(stir, hit, false); stir = hit; } }
      else turn(dx, dy);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      if (pinch) zoomBy(pinch / d);
      if (mid) turn(m[0] - mid[0], m[1] - mid[1]);
      pinch = d; mid = m;
    }
  });
  const up = (e) => { pts.delete(e.pointerId); stir = null; pinch = 0; mid = null; if (e.pointerType !== 'mouse') glc.dataset.stir = '0'; };
  on(glc, 'pointerup', up);
  on(glc, 'pointercancel', up);
  on(glc, 'wheel', (e) => {
    // A pinch on a trackpad arrives as Ctrl + wheel: zoom. A plain wheel scrolls the page, unless the picture has
    // the focus (click it first): then a two-finger slide turns the tank.
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomBy(Math.exp(clamp(e.deltaY * 0.01, -0.4, 0.4))); }
    else if (document.activeElement === glc) { e.preventDefault(); turn(-e.deltaX * 0.6, -e.deltaY * 0.6); }
  }, { passive: false });
  let gesture0 = 1;         // desktop Safari sends pinches as gesture events
  on(glc, 'gesturestart', (e) => { e.preventDefault(); gesture0 = state.zoom; });
  on(glc, 'gesturechange', (e) => { e.preventDefault(); if (e.scale > 0) { state.zoom = clamp(gesture0 / e.scale, 0.5, 2.2); redraw(); } });
  on(glc, 'keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft') turn(12, 0); else if (k === 'ArrowRight') turn(-12, 0);
    else if (k === 'ArrowUp') turn(0, 12); else if (k === 'ArrowDown') turn(0, -12);
    else if (k === '+' || k === '=') zoomBy(0.9); else if (k === '-' || k === '_') zoomBy(1.1);
    else if (k === ' ' || k === 'Enter') pulse();
    else return;
    e.preventDefault();
  });

  // ----- the loop ------------------------------------------------------------------------------------------------
  function resize() {
    if (!tank) { drawPoster(); return; }
    const w = glc.clientWidth, hgt = glc.clientHeight;
    const dpr = Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1) * scale;
    let W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(hgt * dpr));
    const over = W * H / 1.8e6;
    if (over > 1) { W = Math.round(W / Math.sqrt(over)); H = Math.round(H / Math.sqrt(over)); }
    tank.resize(W, H);
    redraw();
  }
  // The clock runs while the water moves or a drawing is due. Still water, a tank out of sight and a hidden tab ask
  // for no frames; redraw() starts the clock again.
  function redraw() { dirty = true; if (!raf && tank && !dead) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    if (!tank || !seen || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(100, now - lastT) : 16.7;
    lastT = now;
    const flow = state.drive === 'flow';
    const still_ = reduced();
    const live = tank.simOK && (still_ ? now < awakeUntil : (flow || now < awakeUntil));
    if (!live && !dirty) { lastT = 0; return; }
    raf = requestAnimationFrame(tick);
    if (live) {
      if (flow && !still_ && now - lastAuto > 8000 && now - lastTouch > 8000) { lastAuto = now; pulse(true); }   // keep some ink in the stream
      tank.step(clamp(Math.round(dt * 0.12), 1, 4));
    }
    const cam = camera();
    tank.render(cam);
    placeLabels(cam, viewProjOf(cam));
    dirty = false;
    // slow frames: draw fewer pixels
    frameMs += (dt - frameMs) * 0.05;
    if (live && dt > 34) { if (++slow > 45 && scale > 0.6 && !pinned) { scale *= 0.8; slow = 0; resize(); } } else if (slow > 0) slow--;
  }
  let viewProjOf = () => new Float32Array(16);

  async function start() {
    if (state.started || starting || dead) return;
    starting = true;
    startBtn.disabled = true;
    try {
      const gl = await import('./tank-gl.js');
      if (dead) return;
      if (!canGL) throw new Error('no WebGL2');
      viewProjOf = gl.viewProj;
      glc.hidden = false;
      tank = gl.createTankGL(glc, { n: coarse ? 128 : 192, mesh: coarse ? 97 : 145, noFloat: query.get('tank') === 'nofloat' });
    } catch (ex) {
      starting = false;
      if (dead) return;
      console.warn('tank', ex);
      if (tank) { try { tank.destroy(); } catch { /* gone */ } tank = null; }
      glc.hidden = true;
      if (lostOnce) {                        // the graphics card is still coming back: this is not "cannot run here"
        startBtn.disabled = false;
        note.textContent = 'The graphics card is not ready yet. Wait a moment, then press Start again.';
        return;
      }
      startBox.hidden = true;
      note.textContent = 'The 3D tank cannot start on this device. The picture above shows the same water from above, standing still.';
      return;
    }
    starting = false;
    state.started = true;
    startBox.hidden = true;
    still.hidden = true;
    actRow.hidden = false;
    pulseBtn.disabled = modeBtn.disabled = clearBtn.disabled = !tank.simOK;
    if (!tank.simOK) {                       // no moving water: the Flow drive would show nothing
      driveChips.get('flow').disabled = true;
      if (state.drive === 'flow') state.drive = 'height';
    }
    note.textContent = '';
    resize();
    rebake(true);
    redraw();
  }
  on(glc, 'webglcontextlost', (e) => {
    e.preventDefault();
    if (!tank) return;
    try { tank.destroy(); } catch { /* gone */ }
    tank = null;
    state.started = false;
    glc.hidden = true; still.hidden = false; actRow.hidden = true;
    labels.forEach((l) => { l.hidden = true; });
    // Start waits for the browser to hand the context back (or three seconds, where it never says so).
    lostOnce = true;
    startBox.hidden = false; startBtn.disabled = true;
    note.textContent = 'The graphics card dropped the tank. It can be filled again in a moment.';
    clearTimeout(readyTimer);
    readyTimer = setTimeout(ready, 3000);
    drawPoster(); words();
  });
  let lostOnce = false, readyTimer = 0, starting = false;
  function ready() {
    clearTimeout(readyTimer);
    if (dead || tank || starting || !lostOnce || !startBtn.disabled) return;
    startBtn.disabled = false;
    note.textContent = 'The graphics card dropped the tank. Press Start to fill it again.';
  }
  on(glc, 'webglcontextrestored', ready);

  const offTheme = onThemeChange(() => { if (tank) applyParams(); else drawPoster(); });
  let ro = null, io = null;
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => resize()); ro.observe(frame); }
  else on(window, 'resize', resize);
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver((en) => { for (const x of en) seen = x.isIntersecting; if (seen) redraw(); });
    io.observe(frame);
  }
  on(document, 'visibilitychange', () => { if (!document.hidden) redraw(); });

  if (!canGL) {
    startBox.hidden = true;
    note.textContent = 'This device cannot draw the 3D tank: it needs WebGL2. The picture shows the same water from above, standing still.';
  }
  chips(); words(); drawPoster();

  root.__tank = {
    stats: () => (tank ? { ...tank.stats(), frameMs, scale, canvas: [glc.width, glc.height] } : null),
    /** Time `frames` full frames (steps + picture), waiting for the GPU after each. Returns milliseconds per frame. */
    bench: (frames = 20, steps = 2) => {
      if (!tank) return null;
      const cam = camera();
      tank.finish();
      const t0 = performance.now();
      for (let i = 0; i < frames; i++) { tank.step(steps); tank.render(cam); tank.finish(); }
      redraw();
      return (performance.now() - t0) / frames;
    },
  };

  return () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    clearTimeout(readyTimer);
    ac.abort();
    offTheme();
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    if (tank) { try { tank.destroy(); } catch { /* already lost */ } tank = null; }
    glc.width = glc.height = 1;
    delete root.__tank;
    root.remove();
    off();
  };
}
