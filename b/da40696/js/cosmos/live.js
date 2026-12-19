// js/cosmos/live.js — the running view of "Inside the Map": the eye, the input, the labels, the card, the journey,
// the view angles and the two modes. Loaded only after the reader presses Start.
//
//   mountLive({ stage, canvas, gl, THREE, data, ctx, announce }) -> { destroy(), hook }
//
// MODES. "Deep study" is the default: nothing moves unless the reader moves it or presses Play. "Vertigo mode
// (experimental)" is intense motion and colour. It can only be started from its confirmation sheet, by a press;
// never by a route, never by itself. It is inert under prefers-reduced-motion, and it stops on Escape, on Stop, when
// the tab is hidden, when the view leaves the screen and when reduced motion is turned on. Its safety rules are at
// the top of js/cosmos/governor.js.
import { h, sv, rich } from '../core/rich.js';
import { tex } from '../core/katex.js';
import { getTheme, onThemeChange } from '../core/theme.js';
import { isSoundOn, cue, stereoVoice } from '../core/sound.js';
import { buildGraph, chainOf, linksOf } from './graph.js';
import { layout, turn, dust } from './layout.js';
import { createLod } from './lod.js';
import { createScene } from './scene.js';
import { trajectories, makeStops, segments, poseAt, INNER } from './journey.js';
import { clampEffects, EASE_MS } from './governor.js';

const FOV = 55;
const LN2 = Math.LN2;
const MARK = { proved: 0, course: 0, 'proved-formalized': 1, conditional: 2, conjecture: 3, open: 4, disputed: 5, refuted: 6, heuristic: 7, 'not-a-theorem': 8 };
const THREAD_HUE = { inverse: 310, repeat: 45, rotate: 22, limit: 160, otherway: 210, same: 225 };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hsl(hd, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (k0) => { const k = (k0 + hd / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}
const hex = (s) => { const v = parseInt(String(s).slice(1), 16); return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };

// The nine status marks, as small pictures for the card and the key. The same shapes as the shader draws.
export function markIcon(mark, size = 18) {
  const s = sv('svg', { width: size, height: size, viewBox: '-10 -10 20 20', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 });
  const c = (r, extra) => sv('circle', { cx: 0, cy: 0, r, ...extra });
  if (mark === 0) s.append(c(6, { fill: 'currentColor' }));
  else if (mark === 1) s.append(c(3.6, { fill: 'currentColor' }), c(7.4));
  else if (mark === 2) s.append(c(6.5), sv('path', { d: 'M0 -6.5 A6.5 6.5 0 0 0 0 6.5 Z', fill: 'currentColor' }));
  else if (mark === 3) s.append(c(6.5, { 'stroke-dasharray': '3.4 3.4' }));
  else if (mark === 4) s.append(c(6.5));
  else if (mark === 5) s.append(c(6.5), sv('path', { d: 'M-5 2 L2 -5 M-3 5 L5 -3 M-6 -1 L-1 -6 M0 6 L6 0' }));
  else if (mark === 6) s.append(c(6.5), sv('path', { d: 'M-4.5 -4.5 L4.5 4.5 M-4.5 4.5 L4.5 -4.5' }));
  else if (mark === 7) s.append(c(2, { fill: 'currentColor' }), c(6.8, { 'stroke-width': 1 }));
  else s.append(sv('path', { d: 'M0 -7 L7 0 L0 7 L-7 0 Z', fill: 'currentColor' }));
  return s;
}

export function mountLive({ stage, canvas, gl, THREE, data, ctx, reducedQuery }) {
  const focus = (ctx && ctx.focus) || 'all';
  const graph = buildGraph(data);
  const lay = layout(graph);
  const N = graph.nodes;
  const n = N.length;
  const lod = createLod(graph, lay.rad);
  const scene = createScene({ THREE, canvas, gl, graph, dust: dust(window.innerWidth < 700 ? 3500 : 6500) });
  const statusOf = new Map((data.statuses || []).map((s) => [s.id, s]));
  const offs = [];
  const on = (t, type, fn, opts) => { t.addEventListener(type, fn, opts); offs.push(() => t.removeEventListener(type, fn, opts)); };
  let dead = false;

  // ------------------------------------------------------------------ state
  const home = { c: [lay.home.x, lay.home.y, lay.home.z], r: lay.home.r };
  const cam = { p: [0, 0, 4], yaw: 0, pitch: 0.33, roll: 0, fov: FOV };
  const vel = { yaw: 0, pitch: 0, zoom: 0 };
  let W = 1; let H = 1; let focal = 800; let quality = 1; let frameMs = 16; let slowFrames = 0;
  let pos = Float32Array.from(lay.pos);          // the plan after the 5D turn
  let valsA = null; let valsB = null; let axisA = ''; let axisB = ''; let turnA = 0; let turnB = 0; let turnAnim = null;
  let userTurn = { a: 0, b: 0 };
  let sel = 0; let cardOpen = false; let fly = null; let dScale = 3; let fogD = 3; let lookAt = -1; let insideOf = 0;
  let mode = 'study'; let intensity = 0.2; let intensityNow = 0; let vertigoT = 0; let vfade = 0; let voice = null; let lastGov = null;
  let ghost = null;
  const J = { on: false, kind: 'branch', next: null, segs: null, lens: null, first: null, chain: null, k: 0, u: 0, stop: -1, speed: 0.3 };
  let dirty = true; let settled = false; let raf = 0; let last = 0; let visible = true; let onScreen = true;
  let capture = null;
  let asleep = true;
  let labelsMoving = false;
  let shift = 0;                                  // the middle of the view moves left while the panel covers the right
  const times = [];
  const reduced = () => !!(reducedQuery && reducedQuery.matches);
  const invalidate = () => { dirty = true; wake(); };

  // ------------------------------------------------------------------ colours
  const cols = new Float32Array(3 * n);
  const marks = new Float32Array(n);
  const ecol = new Float32Array(3 * graph.edges.length);
  let stageTheme = 'dark';
  function paint() {
    const dark = stageTheme === 'dark';
    for (const nd of N) {
      const c = nd.dark && nd.light ? hex(dark ? nd.dark : nd.light) : hsl(nd.hue, nd.sat, dark ? 0.63 : 0.36);
      cols.set(c, 3 * nd.i);
      marks[nd.i] = MARK[nd.status] ?? 0;
    }
    graph.edges.forEach((e, k) => {
      let c;
      if (e.kind === 'thread') c = hsl(THREAD_HUE[e.thread] ?? 200, 0.75, dark ? 0.66 : 0.38);
      else if (e.kind === 'needs') c = hsl(222, 0.7, dark ? 0.7 : 0.4);
      else if (e.kind === 'rel') c = hsl(N[e.a].hue, 0.6, dark ? 0.66 : 0.38);
      else c = dark ? [1, 0.84, 0.5] : [0.55, 0.36, 0.02];
      ecol.set(c, 3 * k);
    });
    scene.setTheme(stageTheme);
    scene.setNodes({ col: cols, mark: marks, rad: lay.rad });
    stage.dataset.stage = stageTheme;
    invalidate();
  }
  const wantTheme = () => (mode === 'vertigo' ? 'dark' : getTheme() === 'light' ? 'light' : 'dark');

  // ------------------------------------------------------------------ the eye
  const fwd = (yaw = cam.yaw, pitch = cam.pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  function basis(c = cam) {
    const f = fwd(c.yaw, c.pitch);
    const r0 = [Math.cos(c.yaw), 0, Math.sin(c.yaw)];
    const u0 = [-Math.sin(c.yaw) * Math.sin(c.pitch), Math.cos(c.pitch), Math.cos(c.yaw) * Math.sin(c.pitch)];
    const cr = Math.cos(c.roll); const sr = Math.sin(c.roll);
    return { f, r: [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, r0[2] * cr + u0[2] * sr], u: [-r0[0] * sr + u0[0] * cr, -r0[1] * sr + u0[1] * cr, -r0[2] * sr + u0[2] * cr] };
  }
  function quat(c) {                                              // q = qy(-yaw) * qx(pitch) * qz(roll)
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const qy = [0, Math.sin(-c.yaw / 2), 0, Math.cos(-c.yaw / 2)];
    const qx = [Math.sin(c.pitch / 2), 0, 0, Math.cos(c.pitch / 2)];
    const qz = [0, 0, Math.sin(c.roll / 2), Math.cos(c.roll / 2)];
    return mul(mul(qy, qx), qz);
  }
  const tanV = () => Math.tan((cam.fov * Math.PI) / 360);
  const frameDist = (r) => (r * 1.35) / Math.min(tanV(), tanV() * (W / H));
  const homeDist = () => frameDist(home.r);
  // a body is framed to fill the view; a single statement is seen from further back, with its neighbours round it
  const viewDist = (i) => frameDist(lay.rad[i]) * (N[i].children.length ? 1 : 2.3);
  const P3 = (i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
  const E3 = (i) => [lod.eff[3 * i], lod.eff[3 * i + 1], lod.eff[3 * i + 2]];
  function goHomeNow() {
    cam.yaw = 0; cam.pitch = 0.33; cam.roll = 0;
    const f = fwd();
    const d = homeDist();
    cam.p = [home.c[0] - f[0] * d, home.c[1] - f[1] * d, home.c[2] - f[2] * d];
  }

  // Fly to a body: a straight approach, log-distance eased, the gaze turning to face it. 0.6 to 1.2 s.
  function flyTo(i, { open = false, quick = false } = {}) {
    stopJourney();
    ghost = null;
    const c = i === 0 ? home.c : P3(i);
    const d1 = i === 0 ? homeDist() : viewDist(i);
    let dir = [c[0] - cam.p[0], c[1] - cam.p[1], c[2] - cam.p[2]];
    let d0 = Math.hypot(dir[0], dir[1], dir[2]);
    if (d0 < 1e-9 || i === 0) { const f = i === 0 ? fwd(0, 0.33) : fwd(); dir = f; if (i !== 0) d0 = d1; } else dir = dir.map((v) => v / d0);
    const yaw1 = Math.atan2(dir[0], -dir[2]);
    const pitch1 = Math.asin(clamp(dir[1], -1, 1));
    const dy = Math.atan2(Math.sin(yaw1 - cam.yaw), Math.cos(yaw1 - cam.yaw));
    const T = reduced() || quick ? 0.01 : clamp(0.6 + 0.09 * Math.abs(Math.log(Math.max(d0, 1e-9) / d1)) + 0.25 * Math.abs(dy), 0.6, 1.2);
    fly = { t: 0, T, c, dir, d0: Math.max(d0, 1e-9), d1, p0: cam.p.slice(), yaw0: cam.yaw, yaw1: cam.yaw + dy, pitch0: cam.pitch, pitch1, home: i === 0 };
    vel.yaw = vel.pitch = vel.zoom = 0;
    select(i, open);
    if (reduced()) { canvas.style.transition = 'none'; canvas.style.opacity = '0'; requestAnimationFrame(() => { canvas.style.transition = 'opacity .15s linear'; canvas.style.opacity = '1'; }); }
    invalidate();
  }
  function stepFly(dt) {
    fly.t += dt;
    const e0 = clamp(fly.t / fly.T, 0, 1);
    const e = e0 * e0 * e0 * (e0 * (6 * e0 - 15) + 10);
    cam.yaw = fly.yaw0 + (fly.yaw1 - fly.yaw0) * e;
    cam.pitch = fly.pitch0 + (fly.pitch1 - fly.pitch0) * e;
    if (fly.home) {
      const d = fly.d1;
      const f = fwd();
      const tgt = [fly.c[0] - f[0] * d, fly.c[1] - f[1] * d, fly.c[2] - f[2] * d];
      for (let k = 0; k < 3; k++) cam.p[k] = fly.p0[k] + (tgt[k] - fly.p0[k]) * e;
    } else {
      const d = fly.d0 * Math.pow(fly.d1 / fly.d0, e);
      for (let k = 0; k < 3; k++) cam.p[k] = fly.c[k] - fly.dir[k] * d;
    }
    if (e0 >= 1) { fly = null; cue('arrive', { gain: 0.5 }); }
  }

  // ------------------------------------------------------------------ the journey (continuous zoom)
  const poseOf = (i) => ({ c: P3(i), d: viewDist(i) });
  function buildSegs() {
    const segs = segments(J.chain, poseOf, J.first, lay.rad[J.stop], home.r, homeDist());
    if (J.lens) segs.forEach((s, k) => { s.len = J.lens[k]; }); else J.lens = segs.map((s) => s.len);
    J.segs = segs;
  }
  function startStop(fromSeam) {
    if (!J.next) J.next = makeStops(graph, J.kind);
    J.stop = J.next();
    J.chain = chainOf(graph, J.stop).slice(1);
    if (fromSeam) J.first = { c: home.c.slice(), d: homeDist() };
    else {
      const f = fwd();
      const D = Math.max(1e-6, Math.hypot(cam.p[0] - home.c[0], cam.p[1] - home.c[1], cam.p[2] - home.c[2]));
      J.first = { c: [cam.p[0] + f[0] * D, cam.p[1] + f[1] * D, cam.p[2] + f[2] * D], d: D };
    }
    J.lens = null; J.k = 0; J.u = 0; J.swapped = false;
    buildSegs();
    select(J.stop, false, true);
  }
  function stepJourney(dt, speed) {
    if (!J.segs) startStop(false);
    else if (turnAnim || mode === 'vertigo') buildSegs();           // the plan is turning: keep the poses true
    let seg = J.segs[J.k];
    J.u += (dt * speed * LN2) / seg.len;
    while (J.u >= 1) {
      J.k++; J.u -= 1;
      if (J.k >= J.segs.length) { ghost = null; startStop(true); cue('arrive', { gain: 0.4 }); }
      else cue('step', { gain: 0.35, pitch: -J.k * 2 });
      seg = J.segs[J.k];
      J.u = Math.min(0.999, (J.u * 1) / 1);
    }
    const pose = poseAt(seg, J.u);
    const f = fwd();
    let c = pose.c; let d = pose.d;
    if (seg.inner) {
      const s = seg.scale;
      if (J.u < 0.5) ghost = { kind: 'inner', s, anchor: seg.c1, alpha: ss(0.08, 0.5, J.u) };
      else {
        if (!J.swapped) { J.swapped = true; fogD /= s; dScale /= s; }      // the eye now measures in the inner plan's units
        ghost = { kind: 'outer', s, anchor: seg.c1, alpha: 1 - ss(0.5, 0.95, J.u) }; c = home.c; d = pose.d / s;
      }
    }
    cam.p = [c[0] - f[0] * d, c[1] - f[1] * d, c[2] - f[2] * d];
  }
  function stopJourney() {
    if (!J.on) return;
    J.on = false; J.segs = null;
    if (ghost) ghost.fading = true;
    syncPlay();
  }
  function playJourney() {
    if (J.on) return;
    fly = null; vel.yaw = vel.pitch = vel.zoom = 0;
    J.on = true; J.segs = null; J.next = makeStops(graph, J.kind);
    if (ghost) ghost = null;
    syncPlay();
    invalidate();
  }

  // ------------------------------------------------------------------ view angles: the 5D turn
  function setAxis(which, id) {
    const vals = id ? graph.axisValues(id, N[sel].key) : null;
    if (which === 'a') { axisA = id; valsA = vals; if (!id) turnA = userTurn.a = 0; } else { axisB = id; valsB = vals; if (!id) turnB = userTurn.b = 0; }
    applyTurn();
    syncAxes();
  }
  function applyTurn() {
    turn(lay, valsA, valsB, turnA, turnB, pos);
    scene.setNodes({ pos });           // replaced by the eased positions every frame; this keeps a still frame right
    invalidate();
  }
  function animateTurn(a1, b1, T = 5) {
    turnAnim = { t: 0, T: reduced() ? 0.01 : T, a0: turnA, b0: turnB, a1, b1 };
    invalidate();
  }

  // ------------------------------------------------------------------ DOM: overlays
  const labelsEl = h('div', { class: 'cz-labels', 'aria-hidden': 'true' });
  const veil = h('div', { class: 'cz-veil', 'aria-hidden': 'true' });
  const crumbs = h('nav', { class: 'cz-crumbs', 'aria-label': 'Where you are' });
  const btn = (label, attrs, fn) => { const b = h('button', { type: 'button', class: 'cz-btn', ...attrs }, label); b.addEventListener('click', fn); return b; };
  const homeBtn = btn('Home', { id: 'cz-home', title: 'Back to the whole map' }, () => flyTo(0));
  const playBtn = btn('Play', { id: 'cz-play', 'aria-pressed': 'false', title: 'Continuous zoom: keep travelling inward' }, () => (J.on ? stopJourney() : playJourney()));
  const panelBtn = btn('Controls', { id: 'cz-controls', 'aria-expanded': 'false', 'aria-controls': 'cz-panel' }, () => togglePanel());
  const fullBtn = btn('Full screen', { id: 'cz-full', 'aria-pressed': 'false' }, () => toggleFull());
  const top = h('div', { class: 'cz-ui cz-top' }, crumbs, h('div', { class: 'cz-bar' }, homeBtn, playBtn, panelBtn, fullBtn));
  const live = h('p', { class: 'cz-sr', role: 'status', 'aria-live': 'polite' });
  const axesEl = h('div', { class: 'cz-ui cz-axes', hidden: '', 'aria-hidden': 'true' }, h('div', { class: 'cz-axis-x' }), h('div', { class: 'cz-axis-y' }));
  const card = h('aside', { class: 'cz-ui cz-card', id: 'cz-card', hidden: '', 'aria-label': 'About this place' });
  const stopBar = h('div', { class: 'cz-ui cz-stopbar', hidden: '', role: 'status' }, h('span', null, 'Vertigo mode'), btn('Stop', { id: 'cz-stop', class: '' }, () => stopVertigo('Stopped.')));
  const sheet = h('div', { class: 'cz-ui cz-sheet', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cz-sheet-title' });
  const panel = h('div', { class: 'cz-ui cz-panel', id: 'cz-panel', hidden: '' });
  stage.append(veil, labelsEl, axesEl, top, card, panel, stopBar, sheet, live);
  const say = (t) => { live.textContent = ''; live.textContent = t; };

  // --- the panel
  const sel_ = (id, label, options, onchange) => {
    const s = h('select', { id }, options.map((o) => h('option', { value: o.id }, o.label)));
    s.addEventListener('change', () => onchange(s.value));
    return { field: h('label', { class: 'cz-field', for: id }, label, s), el: s };
  };
  const range = (id, label, min, max, step, value, oninput, ends) => {
    const r = h('input', { type: 'range', id, min, max, step, value });
    r.addEventListener('input', () => oninput(+r.value));
    return { field: h('div', null, h('label', { class: 'cz-field', for: id }, label, r), ends ? h('div', { class: 'cz-ends', 'aria-hidden': 'true' }, h('span', null, ends[0]), h('span', null, ends[1])) : null), el: r };
  };
  // Find
  const findInput = h('input', { type: 'search', id: 'cz-find', placeholder: 'Type a name', autocomplete: 'off', spellcheck: 'false' });
  const hits = h('ul', { class: 'cz-hits', id: 'cz-hits' });
  const titleOf = (nd) => nd.title;
  const whereOf = (nd) => chainOf(graph, nd.i).slice(1, -1).map((k) => N[k].title).join(' › ') || 'All the maps';
  findInput.addEventListener('input', () => {
    const q = findInput.value.trim().toLowerCase();
    hits.replaceChildren();
    if (q.length < 2) return;
    const found = N.filter((nd) => nd.i > 0 && nd.title.toLowerCase().includes(q)).sort((a, b) => (a.title.toLowerCase().indexOf(q) - b.title.toLowerCase().indexOf(q)) || a.depth - b.depth).slice(0, 7);
    for (const nd of found) {
      const b = h('button', { type: 'button' }, titleOf(nd), h('small', null, whereOf(nd)));
      b.addEventListener('click', () => { flyTo(nd.i, { open: true }); if (narrow()) togglePanel(false); });
      hits.append(h('li', null, b));
    }
    if (!found.length) hits.append(h('li', { class: 'cz-note' }, 'Nothing by that name.'));
  });
  findInput.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const b = hits.querySelector('button'); if (b) b.click(); } });
  const findSelect = h('select', { id: 'cz-find-list' }, h('option', { value: '' }, 'Pick a place'));
  for (const topNode of N[0].children.map((k) => N[k])) {
    const og = h('optgroup', { label: topNode.title });
    og.append(h('option', { value: topNode.key }, topNode.title));
    const walk = (k, depth) => { for (const c of N[k].children) { og.append(h('option', { value: N[c].key }, `${'  '.repeat(depth)}${N[c].title}`)); walk(c, depth + 1); } };
    walk(topNode.i, 1);
    findSelect.append(og);
  }
  findSelect.addEventListener('change', () => { const nd = graph.byKey.get(findSelect.value); if (nd) { flyTo(nd.i, { open: true }); if (narrow()) togglePanel(false); } });
  // Journey
  const trajs = trajectories(data.threads);
  const trajSel = sel_('cz-traj', 'Path of the zoom', trajs, (v) => { J.kind = v; J.next = makeStops(graph, v); J.segs = null; trajNote.textContent = trajs.find((t) => t.id === v).note; });
  const trajNote = h('p', { class: 'cz-note' }, trajs[0].note);
  const speed = range('cz-speed', 'Speed', 0.05, 1.5, 0.05, J.speed, (v) => { J.speed = v; }, ['very slow', 'brisk']);
  const play2 = btn('Play the zoom', { id: 'cz-play2', 'aria-pressed': 'false' }, () => (J.on ? stopJourney() : playJourney()));
  // View angles
  const axisOpts = [{ id: '', label: 'None: the plan itself' }, ...graph.axes.map((a) => ({ id: a.id, label: a.name }))];
  const axA = sel_('cz-axis-a', 'Across the view', axisOpts, (v) => setAxis('a', v));
  const axB = sel_('cz-axis-b', 'Up the view', axisOpts, (v) => setAxis('b', v));
  const tA = range('cz-turn-a', 'Turn it into view', 0, 90, 1, 0, (v) => { turnAnim = null; turnA = userTurn.a = (v * Math.PI) / 180; applyTurn(); syncAxes(); }, ['the plan', 'the axis']);
  const tB = range('cz-turn-b', 'Turn it into view', 0, 90, 1, 0, (v) => { turnAnim = null; turnB = userTurn.b = (v * Math.PI) / 180; applyTurn(); syncAxes(); }, ['the plan', 'the axis']);
  const axNote = h('p', { class: 'cz-note' }, 'Pick a direction of meaning, then turn the map so that side comes into view. The map is one shape in five dimensions; you are choosing where to stand.');
  const turnBtn = btn('Turn slowly', { id: 'cz-turn-go' }, () => {
    if (!axisA && !axisB) { axA.el.value = 'settled'; setAxis('a', 'settled'); axB.el.value = 'course'; setAxis('b', 'course'); }
    const full = turnA > 0.7 || turnB > 0.7;
    userTurn = { a: full || !axisA ? 0 : Math.PI / 2, b: full || !axisB ? 0 : Math.PI / 2 };
    animateTurn(userTurn.a, userTurn.b);
  });
  // Mode
  const studyBtn = btn('Deep study', { id: 'cz-mode-study', 'aria-pressed': 'true' }, () => stopVertigo('Deep study.'));
  const vertBtn = btn('Vertigo mode (experimental)', { id: 'cz-mode-vertigo', 'aria-pressed': 'false', 'aria-describedby': 'cz-vert-note' }, () => openSheet());
  const vertNote = h('p', { class: 'cz-note', id: 'cz-vert-note' });
  const dial = range('cz-dial', 'How dizzying', 0, 1, 0.05, intensity, (v) => { intensity = v; }, ['less dizzying', 'more dizzying']);
  dial.field.hidden = true;
  const soundNote = h('p', { class: 'cz-note' }, 'With the site’s sound on: a chime marks each stop, and in Vertigo mode a soft tone falls as you go deeper.');
  // Key
  const key = h('dl', { class: 'cz-marks' });
  for (const [id, label] of [['proved', 'Proved, or a course result'], ['proved-formalized', 'Proved and machine-checked'], ['conditional', 'Conditional'], ['conjecture', 'Conjecture'], ['open', 'Open'], ['disputed', 'Contested'], ['refuted', 'Refuted'], ['heuristic', 'Heuristic'], ['not-a-theorem', 'Not a statement: a definition or a method']]) key.append(h('dt', null, markIcon(MARK[id], 16)), h('dd', null, label));
  panel.append(
    h('section', null, h('h2', null, 'Find'), h('label', { class: 'cz-field', for: 'cz-find' }, 'Search and fly there', findInput), hits, h('label', { class: 'cz-field', for: 'cz-find-list' }, 'Or pick from the list', findSelect)),
    h('section', null, h('h2', null, 'Continuous zoom'), trajSel.field, trajNote, speed.field, h('div', { class: 'cz-row' }, play2), h('p', { class: 'cz-note' }, 'It only ever travels inward: inside each stop the whole map appears again. Any touch pauses it.')),
    h('section', null, h('h2', null, 'View angles'), axNote, axA.field, tA.field, axB.field, tB.field, h('div', { class: 'cz-row' }, turnBtn)),
    h('section', null, h('h2', null, 'Mode'), h('div', { class: 'cz-row' }, studyBtn, vertBtn), vertNote, dial.field, soundNote),
    h('section', null, h('h2', null, 'Marks'), key, h('p', { class: 'cz-note' }, 'Drag to look. Pinch or scroll to move along your gaze. Tap a body to fly to it. Keys: arrows step between bodies, plus and minus move, Enter opens a card, Escape steps back.')),
  );
  const narrow = () => stage.clientWidth < 640;
  function togglePanel(open = panel.hidden) {
    panel.hidden = !open;
    panelBtn.setAttribute('aria-expanded', String(open));
    invalidate();
    if (open && narrow()) closeCard();
  }
  function syncPlay() {
    for (const b of [playBtn, play2]) b.setAttribute('aria-pressed', String(J.on));
    playBtn.textContent = J.on ? 'Pause' : 'Play';
    play2.textContent = J.on ? 'Pause the zoom' : 'Play the zoom';
  }
  function syncAxes() {
    const A = graph.axes.find((a) => a.id === axisA);
    const B = graph.axes.find((a) => a.id === axisB);
    tA.el.disabled = !A; tB.el.disabled = !B;
    tA.el.value = String(Math.round((turnA * 180) / Math.PI));
    tB.el.value = String(Math.round((turnB * 180) / Math.PI));
    const sa = A ? Math.sin(turnA) : 0;
    const sb = B ? Math.sin(turnB) : 0;
    axesEl.hidden = sa < 0.05 && sb < 0.05;
    const fill = (el, ax, s) => { el.style.opacity = String(clamp(s * 1.3, 0, 1)); el.replaceChildren(); if (ax) el.append(h('i', null, `← ${ax.lo}`), h('b', null, ax.name), h('i', null, `${ax.hi} →`)); };
    fill(axesEl.firstChild, A, sa);
    fill(axesEl.lastChild, B, sb);
    axNote.textContent = (A && sa > 0.05 ? A.note : B && sb > 0.05 ? B.note : 'Pick a direction of meaning, then turn the map so that side comes into view. The map is one shape in five dimensions; you are choosing where to stand.');
  }
  function syncMode() {
    const red = reduced();
    studyBtn.setAttribute('aria-pressed', String(mode === 'study'));
    vertBtn.setAttribute('aria-pressed', String(mode === 'vertigo'));
    vertBtn.disabled = red;
    vertNote.textContent = red
      ? 'Vertigo mode is switched off because your device asks for reduced motion.'
      : 'Intense motion and colour. It does not strobe. It asks before it starts.';
    dial.field.hidden = mode !== 'vertigo';
    stopBar.hidden = mode !== 'vertigo';
    stage.dataset.mode = mode;
  }

  // --- the confirmation sheet of Vertigo mode. The only way in.
  let sheetReturn = null;
  function openSheet() {
    if (reduced() || mode === 'vertigo') return;
    sheetReturn = document.activeElement;
    const cancel = btn('Cancel', { id: 'cz-sheet-cancel' }, () => closeSheet());
    const go = btn('Start Vertigo mode', { id: 'cz-sheet-go', class: 'cz-btn is-primary' }, () => { closeSheet(); startVertigo(); });
    sheet.replaceChildren(h('div', { class: 'cz-sheet-box' },
      h('h2', { id: 'cz-sheet-title' }, 'Vertigo mode (experimental)'),
      h('p', null, 'This mode has intense motion and colour: the view rolls, folds like a kaleidoscope, leaves trails and keeps falling inward.'),
      h('ul', null,
        h('li', null, 'It may cause dizziness or motion sickness.'),
        h('li', null, 'It does not strobe or flash. Even so, if you are sensitive to motion or have photosensitive epilepsy, do not use it.'),
        h('li', null, 'It starts at the gentle end. The dial makes it more or less dizzying.'),
        h('li', null, 'Press Escape or tap Stop to leave at once.')),
      h('div', { class: 'cz-row' }, cancel, go)));
    sheet.hidden = false;
    cancel.focus();
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    sheet.replaceChildren();
    if (sheetReturn && sheetReturn.isConnected) sheetReturn.focus();
  }
  on(sheet, 'keydown', (ev) => {
    if (ev.key === 'Escape') { ev.stopPropagation(); closeSheet(); }
    if (ev.key === 'Tab') {                                       // keep focus inside the sheet
      const f = [...sheet.querySelectorAll('button')];
      const i = f.indexOf(document.activeElement);
      ev.preventDefault();
      f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });
  on(sheet, 'pointerdown', (ev) => { ev.stopPropagation(); if (ev.target === sheet) closeSheet(); });

  // ------------------------------------------------------------------ Vertigo mode
  let veilTimer = 0;
  function startVertigo() {
    if (reduced() || mode === 'vertigo' || document.hidden) return;
    veil.style.transition = `opacity ${EASE_MS + 50}ms ease`;
    veil.style.opacity = '1';                                   // fade to dark first, then begin under the governor
    clearTimeout(veilTimer);
    veilTimer = setTimeout(() => {
      if (dead || reduced() || document.hidden) { veil.style.opacity = '0'; return; }
      mode = 'vertigo'; vertigoT = 0; intensityNow = 0; vfade = 0;
      dial.el.value = String(intensity = Math.min(intensity, 0.2));        // always begins at the gentle end
      scene.resetGovernor();
      stageTheme = 'dark'; paint();
      veil.style.transition = 'none'; veil.style.opacity = '0';
      closeCard();
      if (narrow()) togglePanel(false);
      if (!axisA) { valsA = graph.axisValues('settled'); } if (!axisB) { valsB = graph.axisValues('course'); }
      playJourney();
      if (isSoundOn()) voice = stereoVoice({ freq: 330, beat: 2, gain: 0.0, partials: [{ ratio: 1, gain: 1 }, { ratio: 1.5, gain: 0.35 }] });
      syncMode();
      say('Vertigo mode is on. Press Escape or Stop to leave.');
      stopBar.querySelector('button').focus();
    }, reduced() ? 0 : EASE_MS + 60);
  }
  function stopVertigo(msg) {
    clearTimeout(veilTimer);
    if (mode !== 'vertigo') { veil.style.opacity = '0'; return; }
    mode = 'study';
    if (voice) { voice.stop(); voice = null; }
    stopJourney(); ghost = null;
    cam.roll = 0; cam.fov = FOV;
    if (!axisA) valsA = null; if (!axisB) valsB = null;
    turnA = userTurn.a; turnB = userTurn.b; turnAnim = null;
    applyTurn(); syncAxes();
    // leave at once: the motion stops now, the picture goes dark now, and the calm view fades in
    veil.style.transition = 'none'; veil.style.opacity = '1';
    stageTheme = wantTheme(); paint();
    requestAnimationFrame(() => { veil.style.transition = `opacity ${EASE_MS + 100}ms ease`; veil.style.opacity = '0'; });
    syncMode();
    if (msg) say(msg);
    if (stage.contains(document.activeElement) && document.activeElement.id === 'cz-stop') stage.focus();
    invalidate();
  }

  // ------------------------------------------------------------------ selection, card, breadcrumb
  function select(i, open, quiet) {
    sel = i;
    if (axisA === 'from') valsA = graph.axisValues('from', N[i].key);
    if (axisB === 'from') valsB = graph.axisValues('from', N[i].key);
    if ((axisA === 'from' && turnA) || (axisB === 'from' && turnB)) applyTurn();
    hot.fill(0); if (i > 0) hot[i] = 1;
    if (open) showCard(i); else if (cardOpen && !quiet) showCard(i); else if (cardOpen && quiet) closeCard();
    if (!quiet) {
      const nd = N[i];
      say(i === 0 ? 'The whole map.' : `${nd.title}. ${nd.children.length ? `Holds ${nd.weight - 1} places.` : statusOf.get(nd.status)?.label || ''} In ${whereOf(nd)}.`);
      try { const want = `#${focus}/cosmos${i ? `-${nd.key}` : ''}`; if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
    }
    crumbKey = '';
    invalidate();
  }
  const hot = new Uint8Array(n);
  function showCard(i) {
    if (i === 0) { closeCard(); return; }
    const nd = N[i];
    const close = h('button', { type: 'button', class: 'cz-close', 'aria-label': 'Close' }, '×');
    close.addEventListener('click', () => { closeCard(); stage.focus(); });
    const src = nd.src === 'alg' ? 'The Algebra Map' : nd.src === 'idea' ? 'The mind map' : 'The Wider Map';
    card.replaceChildren(close, h('p', { class: 'cz-kicker' }, `${src} · ${whereOf(nd)}`), h('h2', null, nd.title));
    if (nd.tex) { const t = h('div', { class: 'cz-tex' }); try { tex(t, nd.tex, { display: true }); card.append(t); } catch { /* skip a formula KaTeX cannot read */ } }
    if (nd.blurb) card.append(rich(h('p'), nd.blurb));
    const st = statusOf.get(nd.status);
    if (nd.src === 'atlas' && st) {
      const box = h('div', { class: 'cz-status' }, markIcon(MARK[nd.status] ?? 0), h('div', null, h('strong', null, st.label), `. ${st.plain} `, nd.note ? rich(h('span'), nd.note) : null));
      card.append(box);
    } else if (nd.status === 'course') card.append(h('div', { class: 'cz-status' }, markIcon(0), h('div', null, h('strong', null, 'In the course'), '. Proved in the book or the lectures.')));
    if (nd.children.length) card.append(h('p', { class: 'cz-note' }, `Holds ${nd.weight - 1} ${nd.weight === 2 ? 'place' : 'places'}. Move closer and it opens.`));
    const links = linksOf(graph, nd, focus);
    if (links.length) card.append(h('div', { class: 'cz-links' }, links.map((l) => h('a', { href: l.href }, l.label))));
    const nb = graph.neighbours(i).slice(0, 8);
    if (nb.length) {
      const ul = h('ul', { class: 'cz-near' });
      for (const x of nb) {
        const e = graph.edges[x.edge];
        const b = h('button', { type: 'button' }, N[x.j].title, ' ', h('small', null, e.kind === 'cross' ? '· another map' : e.label ? `· ${String(e.label).replace(/\$/g, '')}` : ''));
        b.addEventListener('click', () => flyTo(x.j, { open: true }));
        ul.append(h('li', null, b));
      }
      card.append(h('p', { class: 'cz-kicker' }, `Linked to${graph.neighbours(i).length > 8 ? ` (8 of ${graph.neighbours(i).length})` : ''}`), ul);
    }
    card.hidden = false;
    card.scrollTop = 0;
    cardOpen = true;
    if (narrow()) togglePanel(false);
  }
  function closeCard() { card.hidden = true; cardOpen = false; }
  let crumbKey = '';
  function syncCrumbs() {
    const chain = chainOf(graph, insideOf);
    const tail = sel > 0 && !chain.includes(sel) ? sel : lookAt > 0 && !chain.includes(lookAt) ? lookAt : -1;
    const keyNow = `${chain.join('.')}|${tail}|${tail === sel}`;
    if (keyNow === crumbKey) return;
    crumbKey = keyNow;
    crumbs.replaceChildren();
    chain.forEach((k, idx) => {
      if (idx) crumbs.append(h('span', { class: 'cz-sep', 'aria-hidden': 'true' }, '›'));
      const b = h('button', { type: 'button', title: N[k].title }, k === 0 ? 'All the maps' : N[k].title);
      b.addEventListener('click', () => flyTo(k));
      crumbs.append(b);
    });
    if (tail > 0) {
      crumbs.append(h('span', { class: 'cz-sep', 'aria-hidden': 'true' }, '→'));
      const b = h('button', { type: 'button', class: 'cz-look', title: N[tail].title }, N[tail].title);
      b.addEventListener('click', () => flyTo(tail, { open: true }));
      crumbs.append(b);
    }
  }

  // ------------------------------------------------------------------ labels
  const labelOf = new Map();
  const cand = [];
  function updateLabels(B, c) {
    const budget = narrow() ? 14 : 34;
    labelsMoving = false;
    cand.length = 0;
    let best = -1; let bestD = Infinity; let inside = 0; let insideR = Infinity;
    const cx = W / 2 - shift; const cy = H / 2;
    for (let i = 1; i < n; i++) {
      const v = lod.vis[i];
      const dx0 = pos[3 * i] - c.p[0]; const dy0 = pos[3 * i + 1] - c.p[1]; const dz0 = pos[3 * i + 2] - c.p[2];
      const isBody = N[i].children.length > 0;
      if (isBody && dx0 * dx0 + dy0 * dy0 + dz0 * dz0 < lay.rad[i] * lay.rad[i] && lay.rad[i] < insideR && v > 0.5) { inside = i; insideR = lay.rad[i]; }
      if (v < 0.3) continue;
      const dx = lod.eff[3 * i] - c.p[0]; const dy = lod.eff[3 * i + 1] - c.p[1]; const dz = lod.eff[3 * i + 2] - c.p[2];
      const depth = dx * B.f[0] + dy * B.f[1] + dz * B.f[2];
      if (depth <= 1e-9) continue;
      const sx = cx + (focal * (dx * B.r[0] + dy * B.r[1] + dz * B.r[2])) / depth;
      const sy = cy - (focal * (dx * B.u[0] + dy * B.u[1] + dz * B.u[2])) / depth;
      const rpx = (lay.rad[i] * focal) / depth;
      const o = lod.open[i];
      // what the eye is looking at: the nearest closed thing near the middle of the view
      if (o < 0.5 && Math.hypot(sx - cx, sy - cy) < Math.max(rpx, 0.12 * Math.min(W, H))) { const dd = Math.hypot(dx, dy, dz); if (dd < bestD) { bestD = dd; best = i; } }
      if (sx < -60 || sx > W + 60 || sy < -40 || sy > H + 60) continue;
      if (isBody && rpx > 0.75 * Math.max(W, H)) continue;
      let s = isBody ? v * (0.6 + Math.min(rpx, 300) / 150) * (1 - 0.3 * o) : v * (0.25 + Math.min(rpx, 60) / 45) + N[i].deg * 0.015;
      s *= 1 + 0.12 * Math.log1p(N[i].weight);
      s *= 1 - 0.45 * Math.min(1, Math.hypot(sx - cx, sy - cy) / (0.6 * Math.max(W, H)));
      if (rpx < 2.5 && !isBody) s *= 0.4;
      if (labelOf.has(i)) s *= 1.3;
      if (i === sel || i === J.stop) s += 100;
      cand.push({ i, s, sx, sy, rpx, v, isBody, o });
    }
    lookAt = best; insideOf = inside;
    dScale = best >= 0 ? Math.max(bestD - 0.6 * lay.rad[best], 0.25 * lay.rad[best]) : Math.max(0.05, 0.6 * Math.hypot(c.p[0] - home.c[0], c.p[1] - home.c[1], c.p[2] - home.c[2]));
    cand.sort((a, b) => b.s - a.s);
    const placed = [];
    const keep = new Set();
    for (const q of cand) {
      if (placed.length >= budget) break;
      const nd = N[q.i];
      const withTex = !q.isBody && nd.tex && q.rpx > 30;
      const w = Math.min(208, 7.2 * nd.title.length + 10);
      const hgt = withTex ? 42 : 18;
      const x = clamp(q.sx, w / 2 + 4, W - w / 2 - 4);
      const y = q.isBody ? Math.max(q.sy - Math.min(q.rpx, H * 0.46) - hgt - 3, 54) : q.sy + Math.max(q.rpx * 0.4, 4) + 3;
      if (y > H - 10) continue;
      let clash = false;
      for (const p of placed) if (Math.abs(p.x - x) < (p.w + w) / 2 + 6 && y < p.y + p.h + 2 && p.y < y + hgt + 2) { clash = true; break; }
      if (clash && q.i !== sel) continue;
      placed.push({ x, y, w, h: hgt });
      keep.add(q.i);
      let L = labelOf.get(q.i);
      if (!L) {
        const el = h('div', { class: `cz-label ${q.isBody ? 'is-body' : 'is-leaf'}` }, nd.title);
        L = { el, tex: false, op: 0 };
        labelOf.set(q.i, L);
        labelsEl.append(el);
      }
      if (withTex && !L.tex) { const t = h('span', { class: 'cz-ltex' }); try { tex(t, nd.tex, { display: false }); L.el.append(t); L.texEl = t; } catch { /* title only */ } L.tex = true; }
      if (L.texEl) L.texEl.style.display = withTex ? '' : 'none';
      const target = clamp(q.v * (q.isBody ? 1 - 0.3 * q.o : 1), 0, 1);
      L.op += (target - L.op) * 0.25;
      if (Math.abs(target - L.op) > 0.03) labelsMoving = true;
      L.el.style.opacity = L.op.toFixed(2);
      L.el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${y.toFixed(1)}px,0)`;
      L.el.style.width = `${w}px`;
      L.el.classList.toggle('is-hot', q.i === sel && sel > 0);
    }
    for (const [i, L] of labelOf) if (!keep.has(i)) { L.el.remove(); labelOf.delete(i); }
  }

  // ------------------------------------------------------------------ picking
  function pick(px, py) {
    const B = basis();
    let best = -1; let bestR = Infinity; let fallback = -1; let fbR = Infinity;
    for (let i = 1; i < n; i++) {
      if (lod.vis[i] < 0.3) continue;
      const dx = lod.eff[3 * i] - cam.p[0]; const dy = lod.eff[3 * i + 1] - cam.p[1]; const dz = lod.eff[3 * i + 2] - cam.p[2];
      const depth = dx * B.f[0] + dy * B.f[1] + dz * B.f[2];
      if (depth <= 1e-9) continue;
      const sx = W / 2 - shift + (focal * (dx * B.r[0] + dy * B.r[1] + dz * B.r[2])) / depth;
      const sy = H / 2 - (focal * (dx * B.u[0] + dy * B.u[1] + dz * B.u[2])) / depth;
      const isBody = N[i].children.length > 0;
      const rpx = Math.max(((isBody ? 1 : 0.6) * lay.rad[i] * focal) / depth, 16);
      const d = Math.hypot(sx - px, sy - py);
      if (d > rpx) continue;
      if (isBody && lod.open[i] > 0.6) { if (rpx < fbR) { fbR = rpx; fallback = i; } } else if (rpx < bestR || (rpx === bestR && d < 8)) { bestR = rpx; best = i; }
    }
    return best >= 0 ? best : fallback;
  }

  // ------------------------------------------------------------------ input
  const pointers = new Map();
  let drag = null; let pinch = null;
  const userTouched = () => { if (mode !== 'vertigo') stopJourney(); fly = null; invalidate(); };
  on(canvas, 'pointerdown', (ev) => {
    if (ev.button > 0) return;
    stage.focus({ preventScroll: true });
    try { canvas.setPointerCapture(ev.pointerId); } catch { /* not capturable */ }
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pointers.size === 1) { drag = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t: performance.now(), moved: false }; vel.yaw = vel.pitch = 0; }
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; drag = null; userTouched(); }
    stage.classList.add('is-drag');
  });
  on(canvas, 'pointermove', (ev) => {
    const p = pointers.get(ev.pointerId);
    if (!p) return;
    p.x = ev.clientX; p.y = ev.clientY;
    const k = (2 * tanV()) / H;                                 // radians per pixel
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2; const cy = (a.y + b.y) / 2;
      moveAlong(Math.log(Math.max(d, 1) / Math.max(pinch.d, 1)) * 1.6);
      cam.yaw -= (cx - pinch.cx) * k; cam.pitch = clamp(cam.pitch + (cy - pinch.cy) * k, -1.5, 1.5);
      pinch = { d, cx, cy };
      invalidate();
    } else if (drag) {
      const dx = ev.clientX - drag.x; const dy = ev.clientY - drag.y;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 6) { drag.moved = true; userTouched(); }
      if (drag.moved) {
        cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k, -1.5, 1.5);
        const now = performance.now();
        const dtm = Math.max(1, now - (drag.tm || now - 16));
        drag.vy = (-dx * k * 1000) / dtm; drag.vp = (dy * k * 1000) / dtm; drag.tm = now;
        invalidate();
      }
      drag.x = ev.clientX; drag.y = ev.clientY;
    }
  });
  const up = (ev) => {
    if (!pointers.has(ev.pointerId)) return;
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && pointers.size === 0) {
      if (!drag.moved && performance.now() - drag.t < 500 && ev.type === 'pointerup') {
        const r = canvas.getBoundingClientRect();
        const i = pick(ev.clientX - r.left, ev.clientY - r.top);
        if (i > 0) flyTo(i, { open: true }); else if (cardOpen) closeCard();
      } else if (drag.moved && !reduced() && performance.now() - (drag.tm || 0) < 60) { vel.yaw = clamp((drag.vy || 0) * 0.4, -1.2, 1.2); vel.pitch = clamp((drag.vp || 0) * 0.4, -1.2, 1.2); }
      drag = null;
    }
    if (pointers.size === 0) stage.classList.remove('is-drag');
    invalidate();
  };
  on(canvas, 'pointerup', up);
  on(canvas, 'pointercancel', up);
  // Move along the gaze by an amount in "octaves-ish": the step is a fraction of the distance to what is ahead.
  function moveAlong(amount) {
    const f = fwd();
    const step = dScale * (amount >= 0 ? 1 - Math.exp(-amount) : -(Math.exp(-amount) - 1));
    for (let k = 0; k < 3; k++) cam.p[k] += f[k] * step;
    const far = Math.hypot(cam.p[0] - home.c[0], cam.p[1] - home.c[1], cam.p[2] - home.c[2]);
    if (far > 14) for (let k = 0; k < 3; k++) cam.p[k] = home.c[k] + ((cam.p[k] - home.c[k]) * 14) / far;      // never lost in the dark
  }
  on(canvas, 'wheel', (ev) => {
    ev.preventDefault();
    userTouched();
    const unit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? H : 1;
    const dy = clamp(ev.deltaY * unit, -240, 240);
    const dx = clamp(ev.deltaX * unit, -240, 240);
    const gain = ev.ctrlKey ? 0.012 : 0.0028;                  // a pinch on a trackpad arrives as ctrl + wheel, in small steps
    if (reduced()) moveAlong(-dy * gain);
    else vel.zoom += -dy * gain * 7;
    if (!ev.ctrlKey && Math.abs(dx) > Math.abs(dy)) cam.yaw += dx * 0.0016;
    invalidate();
  }, { passive: false });
  on(stage, 'keydown', (ev) => {
    if (ev.target !== stage && ev.target !== canvas && !(ev.key === 'Escape')) return;
    if (ev.key === 'Escape') {
      if (!sheet.hidden) return;
      const inField = /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName || '');
      if (inField && mode !== 'vertigo' && !J.on) return;
      if (mode === 'vertigo') stopVertigo('Stopped.');
      else if (J.on) stopJourney();
      else if (cardOpen) { closeCard(); stage.focus(); }
      else if (!panel.hidden && narrow()) togglePanel(false);
      else if (sel > 0) flyTo(N[sel].parent);
      else return;
      ev.preventDefault();
      return;
    }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const sib = (dir) => { const p = N[sel].parent; if (p < 0) return N[0].children[0]; const ks = N[p].children; return ks[(ks.indexOf(sel) + dir + ks.length) % ks.length]; };
    let used = true;
    if (ev.key === 'ArrowRight') flyTo(sib(1));
    else if (ev.key === 'ArrowLeft') flyTo(sib(-1));
    else if (ev.key === 'ArrowDown') { if (N[sel].children.length) flyTo(N[sel].children[0]); else showCard(sel); }
    else if (ev.key === 'ArrowUp') { if (sel > 0) flyTo(N[sel].parent); }
    else if (ev.key === '+' || ev.key === '=') { userTouched(); if (reduced()) moveAlong(0.5); else vel.zoom += 2.2; }
    else if (ev.key === '-' || ev.key === '_') { userTouched(); if (reduced()) moveAlong(-0.5); else vel.zoom -= 2.2; }
    else if (ev.key === 'Enter') { if (sel > 0) { flyTo(sel, { open: true }); } }
    else if (ev.key === 'Home') flyTo(0);
    else if (ev.key === ' ') { if (J.on) stopJourney(); else playJourney(); }
    else used = false;
    if (used) ev.preventDefault();
  });

  // ------------------------------------------------------------------ full screen
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function toggleFull() {
    if (fsEl() === stage) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (stage.classList.contains('cz-fill')) { stage.classList.remove('cz-fill'); syncFull(); return; }
    const req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (req) { try { const p = req.call(stage); if (p && p.catch) p.catch(() => { stage.classList.add('cz-fill'); syncFull(); }); } catch { stage.classList.add('cz-fill'); syncFull(); } }
    else { stage.classList.add('cz-fill'); syncFull(); }       // iPhone: no element full screen, so fill the window
  }
  function syncFull() {
    const onNow = fsEl() === stage || stage.classList.contains('cz-fill');
    fullBtn.setAttribute('aria-pressed', String(onNow));
    fullBtn.textContent = onNow ? 'Leave full screen' : 'Full screen';
    resize();
  }
  on(document, 'fullscreenchange', syncFull);
  on(document, 'webkitfullscreenchange', syncFull);

  // ------------------------------------------------------------------ size, visibility, quality
  function resize() {
    W = Math.max(1, stage.clientWidth); H = Math.max(1, stage.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    scene.resize(W, H, pr);
    focal = H / (2 * tanV());
    invalidate();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  const io = new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; if (!onScreen) stopVertigo('Vertigo mode stopped: the view left the screen.'); wake(); }, { threshold: 0.01 });
  io.observe(stage);
  on(document, 'visibilitychange', () => { visible = !document.hidden; if (!visible) { stopVertigo('Vertigo mode stopped: the tab was hidden.'); stopJourney(); } wake(); });
  if (reducedQuery) on(reducedQuery, 'change', () => { if (reduced()) { stopVertigo('Vertigo mode stopped: reduced motion is on.'); closeSheet(); stopJourney(); } syncMode(); });
  offs.push(onThemeChange(() => { if (mode !== 'vertigo') { stageTheme = wantTheme(); paint(); } }));
  on(canvas, 'webglcontextlost', (ev) => { ev.preventDefault(); stopVertigo(); cancelAnimationFrame(raf); raf = 0; say('The picture was lost. Reload the page to bring it back.'); });

  // ------------------------------------------------------------------ the loop
  const epos = new Float32Array(6 * graph.edges.length);
  const ecols = new Float32Array(8 * graph.edges.length);
  // Fail safe: an error in a frame never leaves Vertigo mode running.
  function frame(now) {
    try { frameBody(now); } catch (err) {
      console.warn('cosmos frame', err);
      if (mode === 'vertigo') stopVertigo('Vertigo mode stopped: something went wrong.');
      if (capture) { const c = capture; capture = null; c.resolve(c.out); }
    }
  }
  function frameBody(now) {
    raf = 0;
    if (dead) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.1);
    last = now;
    const vertigo = mode === 'vertigo';
    let moving = vertigo;
    let fx = null;
    if (vertigo) {
      vertigoT += dt;
      intensityNow += (intensity - intensityNow) * (1 - Math.exp(-dt / 1.2));       // the dial eases in over a second or so
      vfade = Math.min(1, vfade + (dt * 1000) / (EASE_MS * 2));
      fx = clampEffects(intensityNow, lastGov ? lastGov.calm : 1);
    }

    // 1. the eye
    if (fly) { stepFly(dt); moving = true; }
    else if (J.on) { stepJourney(dt, vertigo ? fx.speed : J.speed); moving = true; }
    else {
      if (Math.abs(vel.zoom) > 0.002) { moveAlong(vel.zoom * dt); vel.zoom *= Math.exp(-dt / 0.28); moving = true; } else vel.zoom = 0;
      if (!drag && (Math.abs(vel.yaw) > 0.002 || Math.abs(vel.pitch) > 0.002)) {
        cam.yaw += vel.yaw * dt; cam.pitch = clamp(cam.pitch + vel.pitch * dt, -1.5, 1.5);
        vel.yaw *= Math.exp(-dt / 0.3); vel.pitch *= Math.exp(-dt / 0.3); moving = true;
      } else if (!drag) vel.yaw = vel.pitch = 0;
    }
    // 2. the turn
    if (turnAnim) {
      turnAnim.t += dt;
      const e0 = clamp(turnAnim.t / turnAnim.T, 0, 1);
      const e = e0 * e0 * (3 - 2 * e0);
      turnA = turnAnim.a0 + (turnAnim.a1 - turnAnim.a0) * e; turnB = turnAnim.b0 + (turnAnim.b1 - turnAnim.b0) * e;
      if (e0 >= 1) turnAnim = null;
      turn(lay, valsA, valsB, turnA, turnB, pos);
      syncAxes();
      moving = true;
    }
    const view = { p: cam.p, yaw: cam.yaw, pitch: cam.pitch, roll: 0, fov: FOV };
    if (vertigo) {
      view.roll = fx.rollAmp * Math.sin(6.2831853 * fx.rollHz * vertigoT);
      view.fov = FOV + fx.fovSwing * (0.5 - 0.5 * Math.cos(6.2831853 * fx.fovHz * vertigoT));
      const sw = 0.5 - 0.5 * Math.cos((6.2831853 * vertigoT) / 46);                 // the view angles turn by themselves, slowly
      turnA = (axisA ? userTurn.a : 0) + (1.1 * intensityNow + 0.15) * sw * (lastGov ? lastGov.calm : 1);
      turnB = (axisB ? userTurn.b : 0) + (0.8 * intensityNow + 0.1) * (0.5 - 0.5 * Math.cos((6.2831853 * vertigoT) / 61));
      turnA = Math.min(turnA, Math.PI / 2); turnB = Math.min(turnB, Math.PI / 2);
      turn(lay, valsA, valsB, turnA, turnB, pos);
      if (voice) { const depth = Math.log2(Math.max(1e-6, homeDist()) / Math.max(1e-6, dScale)); voice.set({ freq: 440 / Math.pow(2, clamp(depth, 0, 12) / 8), beat: 1.5 + 3 * intensityNow, gain: 0.22 * vfade }); }
    }
    cam.roll = view.roll; cam.fov = view.fov;
    focal = H / (2 * Math.tan((view.fov * Math.PI) / 360));

    const shiftTo = !panel.hidden && !narrow() ? Math.min(panel.offsetWidth / 2, W * 0.2) : 0;
    if (Math.abs(shiftTo - shift) > 0.5) { shift += (shiftTo - shift) * (reduced() ? 1 : 1 - Math.exp(-dt / 0.12)); moving = true; } else shift = shiftTo;
    if (moving || dirty || !settled) {
      // 3. level of detail, bodies, edges, labels
      settled = lod.update(pos, cam.p, focal, Math.min(W, H), dt);
      scene.setNodes({ pos: lod.eff, shell: lod.shell, core: lod.core });
      lod.edges(pos, ecol, epos, ecols, sel > 0 ? hot : null, stageTheme === 'dark' ? 0.17 : 0.3);
      scene.setEdges(epos, ecols);
      const B = basis(cam);
      updateLabels(B, cam);
      if (labelsMoving) moving = true;
      syncCrumbs();
      fogD += (dScale - fogD) * (1 - Math.exp(-dt / 0.35));
      // 4. draw
      const q = quat(cam);
      const main = { pos: cam.p, quat: q, fov: view.fov, fogD: Math.max(fogD, 1e-7), alpha: 1 };
      let g = null;
      if (ghost) {
        if (ghost.fading) { ghost.alpha -= dt / 0.3; if (ghost.alpha <= 0) ghost = null; }
        if (ghost) {
          const s = ghost.s; const a = ghost.anchor;
          const gp = ghost.kind === 'inner' ? [home.c[0] + (cam.p[0] - a[0]) / s, home.c[1] + (cam.p[1] - a[1]) / s, home.c[2] + (cam.p[2] - a[2]) / s] : [a[0] + s * (cam.p[0] - home.c[0]), a[1] + s * (cam.p[1] - home.c[1]), a[2] + s * (cam.p[2] - home.c[2])];
          g = { pos: gp, quat: q, fov: view.fov, fogD: Math.max(ghost.kind === 'inner' ? fogD / s : fogD * s, 1e-7), alpha: clamp(ghost.alpha, 0, 1) };
          moving = true;
        }
      }
      const res = scene.render({ cam: main, ghost: g, fx, dt, fade: vfade, shift: vertigo ? 0 : shift });
      lastGov = res ? res.gov : null;
      dirty = false;
      if (capture) {
        const shot = scene.readScreen();
        capture.out.push({ mean: +shot.mean.toFixed(5), tiles: shot.tiles.map((v) => +v.toFixed(4)), red: shot.red, max: +shot.maxChannel.toFixed(3), dt: +(dt * 1000).toFixed(2), gain: lastGov ? +lastGov.gain.toFixed(4) : 1, calm: lastGov ? +lastGov.calm.toFixed(3) : 1, clamped: lastGov ? lastGov.clamped : false, area: lastGov ? +lastGov.flashArea.toFixed(3) : 0, fl: lastGov ? lastGov.maxFlashes : 0, leg: J.segs ? `${J.k}:${J.u.toFixed(2)}` : '' });
        if (capture.out.length >= capture.n) { const c = capture; capture = null; c.resolve(c.out); }
      }
      // 5. quality: if frames are slow, draw fewer pixels
      const ms = performance.now() - now;
      frameMs += (dt * 1000 - frameMs) * 0.05;
      times.push(dt * 1000); if (times.length > 600) times.shift();
      if (dt > 0.03) slowFrames++; else slowFrames = Math.max(0, slowFrames - 2);
      if (slowFrames > 45 && quality > 0.5) { quality = quality > 0.75 ? 0.75 : 0.5; slowFrames = 0; resize(); }
      void ms;
    }
    if (visible && onScreen && (moving || dirty || !settled || capture)) { if (!raf) raf = requestAnimationFrame(frame); } else asleep = true;
  }
  function wake() {
    if (dead || raf || !visible || !onScreen) return;
    if (asleep) { last = performance.now() - 16; asleep = false; }
    raf = requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ start
  stage.setAttribute('tabindex', '0');
  stage.setAttribute('role', 'application');
  stage.setAttribute('aria-label', 'Inside the Map. Arrow keys step between bodies, plus and minus move, Enter opens a card, Escape steps back.');
  resize();
  stageTheme = wantTheme();
  paint();
  goHomeNow();
  syncMode(); syncAxes(); syncPlay();
  if (!narrow()) togglePanel(true);
  // The breathing of Vertigo mode travels outward along links from the heart of the course, one step of the graph
  // after another. The phase is fixed once: changing it mid-flight would jump every body's size at the same moment.
  scene.setNodes({ phase: Float32Array.from(graph.hops('r.ideas'), (d) => (d < 0 ? 12 : d)) });
  select(0, false, true);
  lod.update(pos, cam.p, focal, Math.min(W, H), 0);
  wake();

  const hook = {
    gl,
    graph,
    info: () => ({ mode, quality, W, H, pr: Math.min(window.devicePixelRatio || 1, 2) * quality, nodes: n, edges: graph.edges.length, drawCalls: scene.drawCalls(), sel: N[sel].key, journey: J.on, stop: J.stop >= 0 ? N[J.stop].key : null, labels: labelOf.size, leg: J.segs ? `${J.k}/${J.segs.length} u=${J.u.toFixed(2)}` : null, ghost: ghost ? `${ghost.kind} ${ghost.alpha.toFixed(2)}` : null, turnA, turnB, cam: { p: cam.p.slice(), yaw: cam.yaw, pitch: cam.pitch }, dScale, inside: N[insideOf].key, looking: lookAt >= 0 ? N[lookAt].key : null, raf: !!raf, intensity, intensityNow, gov: lastGov }),
    frameTimes: () => times.slice(),
    capture: (count) => new Promise((resolve) => { capture = { n: count, out: [], resolve }; invalidate(); }),
    flyTo: (key, open) => { const nd = graph.byKey.get(key); if (nd) flyTo(nd.i, { open: !!open }); wake(); },
  };

  function destroy() {
    dead = true;
    clearTimeout(veilTimer);
    cancelAnimationFrame(raf);
    if (voice) { voice.stop(); voice = null; }
    ro.disconnect(); io.disconnect();
    for (const off of offs.splice(0)) { try { off(); } catch { /* gone */ } }
    if (fsEl() === stage) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch { /* not in full screen */ } }
    scene.dispose();
    for (const el of [veil, labelsEl, axesEl, top, card, panel, stopBar, sheet, live]) el.remove();
    labelOf.clear();
  }
  return { destroy, hook, flyToKey: hook.flyTo };
}
