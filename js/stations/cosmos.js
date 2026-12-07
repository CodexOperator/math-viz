// js/stations/cosmos.js — station "Inside the Map": every map of the site as one space to drift through.
//
// Routes: #<focus>/cosmos and #<focus>/cosmos-<key>, where <key> is a node key of js/cosmos/graph.js
// ('i.cif', 'a.euler', 'w.cauchy-theorem', 'f.power', 'l.8', 'r.algebra'). A key only says where to fly after Start.
// No route starts the picture, and no route can turn on Vertigo mode.
//
// Before Start this file draws a still poster on a 2D canvas and loads nothing else: no GPU context, no data, no
// three.js. Start loads js/cosmos/live.js, the data of the three maps and vendor/three, then hands over. Where
// WebGL2 is missing the reader gets a plain note, a still 2D picture of the real map and a list to read it by.
// The returned function releases everything, the GL context included.
import { h, addStyle, rich } from '../core/rich.js';
import { getTheme, onThemeChange } from '../core/theme.js';
import { CSS } from '../cosmos/style.js';
import { drawPoster, drawStill } from '../cosmos/poster.js';

export function mount(el, ctx = {}) {
  const off = addStyle('cosmos', CSS);
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  let dead = false;
  let liveView = null;
  let canvas = h('canvas', { class: 'cz-canvas', 'aria-hidden': 'true' });
  const startBtn = h('button', { type: 'button', class: 'cz-btn is-primary', id: 'cz-start' }, 'Start');
  const startNote = h('p', null, 'Three maps, one space: the course’s ideas, the Algebra Map and the Wider Map. Press Start to go inside.');
  const startBox = h('div', { class: 'cz-ui cz-start' }, startNote, startBtn);
  const stage = h('div', { class: 'cz-stage', id: 'cz-stage', 'data-stage': getTheme() === 'light' ? 'light' : 'dark' }, canvas, startBox);
  const note = h('p', { class: 'cz-note', id: 'cz-under' }, 'Drag to look round. Pinch or scroll to move along your gaze. Tap a body to fly to it. Nothing moves unless you move it or press Play.');
  const root = h('div', { class: 'cz-root' },
    h('header', { class: 'station-header' }, h('h1', null, 'Inside the Map'),
      h('p', { class: 'station-lede' }, 'Every map of the site as one space. Far off you see fields and families. Closer, each one opens into its ideas, forms and open questions.')),
    stage, note);
  el.append(root);

  const reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const poster = () => { if (!liveView && !dead && canvas.isConnected) drawPoster(canvas, getTheme()); };
  const ro = new ResizeObserver(poster);
  ro.observe(stage);
  const offTheme = onThemeChange(() => { if (!liveView) { stage.dataset.stage = getTheme() === 'light' ? 'light' : 'dark'; (still || poster)(); } });
  let still = null;
  poster();

  async function start() {
    startBtn.disabled = true;
    startBtn.textContent = 'Loading…';
    try {
      const [{ loadData }, live] = await Promise.all([import('../cosmos/data.js'), import('../cosmos/live.js')]);
      const data = await loadData();
      if (dead) return;
      // A fresh canvas for the GPU: the poster's canvas already has a 2D context.
      const glCanvas = h('canvas', { class: 'cz-canvas', 'aria-hidden': 'true' });
      let gl = null;
      try { gl = glCanvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch { gl = null; }
      if (!gl) { await fallback(data); return; }           // a failure in there is reported by the catch below
      const THREE = await import('../../vendor/three/three.module.min.js');
      if (dead) { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); return; }
      ro.disconnect();
      canvas.replaceWith(glCanvas);
      canvas = glCanvas;
      startBox.hidden = true;
      liveView = live.mountLive({ stage, canvas, gl, THREE, data, ctx, reducedQuery });
      stage.__cosmos = liveView.hook;                         // for checks: read-only numbers and a frame capture
      if (token) liveView.flyToKey(token, true);
      stage.focus({ preventScroll: true });
    } catch (err) {
      if (dead) return;
      console.warn('cosmos', err);
      startBtn.disabled = false;
      startBtn.textContent = 'Start';
      startNote.textContent = 'The map could not start on this device. You can try again.';
    }
  }
  startBtn.addEventListener('click', start);

  // No WebGL2: a plain note, a still picture of the real map, and the same places as a list with their cards.
  async function fallback(data) {
    const [{ buildGraph, linksOf, chainOf }, { layout }] = await Promise.all([import('../cosmos/graph.js'), import('../cosmos/layout.js')]);
    if (dead) return;
    const graph = buildGraph(data);
    const lay = layout(graph);
    still = () => drawStill(canvas, getTheme(), graph, lay);
    ro.disconnect();
    const ro2 = new ResizeObserver(() => { if (!dead) still(); });
    ro2.observe(stage);
    cleanups.push(() => ro2.disconnect());
    still();
    startBox.hidden = true;
    const N = graph.nodes;
    const pickEl = h('select', { id: 'cz-still-find' }, h('option', { value: '' }, 'Pick a place'));
    for (const top of N[0].children.map((k) => N[k])) {
      const og = h('optgroup', { label: top.title });
      const walk = (k, depth) => { og.append(h('option', { value: N[k].key }, `${'  '.repeat(depth)}${N[k].title}`)); for (const c of N[k].children) walk(c, depth + 1); };
      walk(top.i, 0);
      pickEl.append(og);
    }
    const out = h('div', { class: 'cz-fallback', id: 'cz-still-card', hidden: '' });
    pickEl.addEventListener('change', () => {
      const nd = graph.byKey.get(pickEl.value);
      out.hidden = !nd;
      if (!nd) return;
      const where = chainOf(graph, nd.i).slice(1, -1).map((k) => N[k].title).join(' › ');
      out.replaceChildren(h('p', { class: 'cz-note' }, where || 'All the maps'), h('h2', null, nd.title));
      if (nd.blurb) out.append(rich(h('p'), nd.blurb));
      if (nd.note) out.append(rich(h('p', { class: 'cz-note' }, null), nd.note));
      const links = linksOf(graph, nd, ctx.focus || 'all');
      if (links.length) out.append(h('div', { class: 'cz-links' }, links.map((l) => h('a', { href: l.href }, l.label))));
    });
    note.replaceWith(h('div', { class: 'cz-root' },
      h('p', { class: 'cz-fallback', id: 'cz-nogl', role: 'status' }, 'This browser cannot draw the moving picture (it needs WebGL2). Here is the map as a still picture. Use the list to read any place on it.'),
      h('label', { class: 'cz-field', for: 'cz-still-find' }, 'Find a place', pickEl), out));
  }
  const cleanups = [];

  return () => {
    dead = true;
    ro.disconnect();
    offTheme();
    for (const fn of cleanups) fn();
    if (liveView) { try { liveView.destroy(); } catch (err) { console.warn('cosmos destroy', err); } liveView = null; }
    delete stage.__cosmos;
    root.remove();
    off();
  };
}
