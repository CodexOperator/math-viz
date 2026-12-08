// js/stations/mindmap.js — the mind-map: how every concept feeds the next (ARCHITECTURE 4.10, BRIEF item 6).
// Owner: UI-C. Pieces: ../mindmap/graph.js (which concepts a focus draws), layout.js (deterministic layered layout),
// viewport.js (pan, zoom, fly-to), contrasts.js (pairs that get mixed up), panel.js (side panel / bottom sheet).
// Three views of the same concepts: Graph (the layered drawing below), Circles (../mindmap/circles.js: the shared map
// engine of ../map/, with packed groups, bundled lines, a Detail slider, 3D and Loose) and List. Circles is the view a
// wide screen opens with; the view used last is stored.
// Routes: #<focus>/mindmap · #<focus>/mindmap-<conceptId> · #<focus>/mindmap-vs-<pairId> ·
//         #<focus>/mindmap-<top>.to.<bottom>[.via.<firstNeed>][.at.<rung>]   (a traced chain)
// Lenses (../mindmap/lenses.js): Ideas, Motion, Algebra. A route with a concept may end in ~motion or ~algebra;
// without the suffix the map opens in the lens used last (stored as mindmap.lens).
import { h, sv, addStyle, titleEl, safe } from '../core/rich.js';
import { joinHash } from '../core/focus.js';
import { get, routeOf } from '../data/index.js';
import { ALL_THREADS, stationById } from '../registry.js';
import { buildGraph } from '../mindmap/graph.js';
import { layout, edgePath } from '../mindmap/layout.js';
import { createViewport } from '../mindmap/viewport.js';
import { contrastsFor } from '../mindmap/contrasts.js';
import { renderConcept, renderPair, renderEmpty, renderHidden, KIND_WORD } from '../mindmap/panel.js';
import { CSS } from '../mindmap/style.js';
import { createCircles } from '../mindmap/circles.js';
import { onThemeChange } from '../core/theme.js';
import { LENSES, isLens, splitLens, withLens, NODE_H_MOTION, POSTER, hasMoment, algebraOf, algebraFamilies, toneVar, createPosters, createLive, lensBlock } from '../mindmap/lenses.js';

const NODE_W = 184;
const NODE_H = 60;
const TONE_OF_THREAD = { T1: 'cart', T2: 'polar', T3: 'output', T4: 'input', T5: 'polar', T6: 'bad' };
const TONE_ORDER = ['seam', 'cart', 'polar', 'output', 'input', 'bad'];
// Level of detail follows the size of a title on screen: under about 11 px the 13.5 px titles are swapped for the
// 17.5 px ones, and when those would drop under 11 px too the nodes become plain blocks with level names.
const LOD_NEAR = 0.8;
const LOD_FAR = 0.62;
const PHONE = '(max-width: 47.99rem)';
const perRowFor = (w) => Math.max(2, Math.min(8, Math.floor(w / 205)));
const memory = new Map();          // focus -> last view, so coming back from a problem lands where you were

// The story a concept belongs to decides its colour: the first thread of the place that teaches it.
function toneOf(c) {
  if (!c || !c.place) return 'seam';
  const p = safe(() => get('place', c.place), null);
  const st = stationById(c.place);
  const threads = (p && p.threads) || (st && st.threads) || [];
  return TONE_OF_THREAD[threads[0]] || 'seam';
}

// ---- text in SVG: e^{x} and u_x become raised / lowered runs; lines are measured on a canvas and wrapped by hand.
function runsOf(text) {
  const s = String(text == null ? '' : text);
  const out = [];
  let buf = '';
  const push = (t, shift) => { if (t) out.push({ t, s: shift }); };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const next = s[i + 1];
    if ((ch === '^' || ch === '_') && i > 0 && next && !/\s/.test(s[i - 1]) && !/\s/.test(next)) {
      let inner = null;
      let end = i;
      if (next === '{') { const j = s.indexOf('}', i + 2); if (j > 0) { inner = s.slice(i + 2, j); end = j; } }
      else if (next === '(' && ch === '^') { const j = s.indexOf(')', i + 2); if (j > 0) { inner = s.slice(i + 1, j + 1); end = j; } }
      else if (/[\p{L}\p{N}]/u.test(next)) { inner = next; end = i + 1; }
      if (inner !== null) { push(buf, 0); buf = ''; push(inner, ch === '^' ? 1 : -1); i = end; continue; }
    }
    buf += ch;
  }
  push(buf, 0);
  return out;
}
function makeMeasurer() {
  let g = null;
  let family = 'system-ui, sans-serif';
  try { g = document.createElement('canvas').getContext('2d'); family = getComputedStyle(document.body).fontFamily || family; } catch { g = null; }
  const width = (runs, px, weight) => {
    let w = 0;
    for (const r of runs) {
      const size = r.s ? px * 0.72 : px;
      if (g) { g.font = `${weight} ${size}px ${family}`; w += g.measureText(r.t).width; } else w += r.t.length * size * 0.56;
    }
    return w;
  };
  // Greedy wrap into at most maxLines lines; the last line is cut with an ellipsis when the text does not fit.
  const wrap = (text, px, weight, maxW, maxLines) => {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const tryLine = line ? `${line} ${words[i]}` : words[i];
      if (!line || width(runsOf(tryLine), px, weight) <= maxW) { line = tryLine; continue; }
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) { line = words.slice(i).join(' '); break; }
    }
    if (line) lines.push(line);
    const last = lines.length - 1;
    if (width(runsOf(lines[last]), px, weight) > maxW) {
      let t = lines[last];
      while (t.length > 1 && width(runsOf(`${t}…`), px, weight) > maxW) t = t.slice(0, -1);
      lines[last] = `${t.replace(/[\s,;:(]+$/, '')}…`;
    }
    return lines;
  };
  return { wrap };
}
function svgLine(cls, x, y, text, px) {
  const el = sv('text', { class: cls, x, y });
  let shift = 0;
  for (const r of runsOf(text)) {
    const want = r.s === 1 ? -px * 0.36 : r.s === -1 ? px * 0.2 : 0;
    const t = sv('tspan', { dy: want !== shift ? (want - shift).toFixed(1) : null, 'font-size': r.s ? (px * 0.72).toFixed(1) : null });
    t.textContent = r.t;
    el.append(t);
    shift = want;
  }
  return el;
}

export function mount(el, ctx) {
  const off = [addStyle('mindmap', CSS)];
  const focus = ctx.focus || 'all';
  const href = ctx.href || ((r) => `#${r}`);
  const graph = buildGraph(focus);
  const pairs = safe(() => contrastsFor(graph), []) || [];
  const measure = makeMeasurer();
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  const isPhone = () => { try { return matchMedia(PHONE).matches; } catch { return false; } };
  const routed = splitLens(ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : null);
  const token = routed.token;
  let storedLens = null;
  try { storedLens = ctx.store.get('mindmap.lens', null); } catch { storedLens = null; }

  const state = { sel: null, pair: null, lay: null, perRow: 0, lod: '', view: 'map', sheet: false, roving: null, band: null, depth: 'one', trace: null,
    lens: routed.lens || (isLens(storedLens) ? storedLens : 'ideas'), hover: null, kbd: null };
  const posters = createPosters();
  off.push(() => posters.destroy());
  let live = null;
  let panelBlock = null;
  let shownAt = 0;
  const nodeEls = new Map();
  let edgeEls = [];
  let vp = null;

  // ---------------------------------------------------------------- skeleton
  const lit = graph.nodes.filter((n) => n.state === 'lit').length;
  const lede = focus === 't1' ? 'Chapters 1 to 3: how each idea rests on the one under it.'
    : focus === 't2' ? 'Chapters 4 to 6 on top of the Test 1 groundwork (faint). Tap a concept to see what it needs and what it powers.'
      : focus === 'rh' ? 'The Riemann Hypothesis ladder, standing on the course. Tap a concept to trace what it needs and what it powers.'
        : 'The whole class, from real-number rules up to Liouville. Tap a concept to trace what it needs and what it powers.';
  const header = h('header', { class: 'station-header mm-header' }, h('h1', null, 'The Mind-Map'), h('p', { class: 'station-lede' }, lede));

  const search = h('input', { type: 'search', id: 'mindmap-search', class: 'mm-search-input', placeholder: 'Find a concept', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'mindmap-results', 'aria-autocomplete': 'list', 'aria-label': 'Find a concept and fly to it' });
  const results = h('ul', { class: 'mm-results', id: 'mindmap-results', role: 'listbox', 'aria-label': 'Matching concepts', hidden: true });
  const sheetCount = graph.nodes.filter((n) => n.c.sheet).length;
  const sheetBtn = h('button', { type: 'button', class: 'chip mm-tool', id: 'mindmap-sheet', 'aria-pressed': 'false', title: 'Light up what is on the professor’s Definitions and Theorems sheet' }, 'Sheet', h('span', { class: 'mm-tool-n' }, ` · ${sheetCount}`));
  const viewMap = h('button', { type: 'button', id: 'mindmap-view-map', 'aria-pressed': 'true', title: 'The dependency graph: drag, pinch, zoom' }, 'Graph');
  const viewList = h('button', { type: 'button', id: 'mindmap-view-list', 'aria-pressed': 'false', title: 'The same concepts as a plain list, level by level' }, 'List');
  const viewCircles = h('button', { type: 'button', id: 'mindmap-view-circles', 'aria-pressed': 'false', title: 'The same concepts as circles inside circles: zoom into a level to open it' }, 'Circles');
  const viewSeg = h('div', { class: 'seg mm-view', id: 'mindmap-view', role: 'group', 'aria-label': 'Graph, circles or list' }, viewMap, viewCircles, viewList);
  const pairsBtn = h('button', { type: 'button', class: 'chip mm-tool mm-pairs-toggle', id: 'mindmap-pairs-toggle', 'aria-expanded': 'false', 'aria-controls': 'mindmap-pairs', title: 'Pairs that are easy to mix up' }, h('span', { class: 'mm-neq-mark', 'aria-hidden': 'true' }, '≠'), h('span', { class: 'mm-pairs-word' }, ' Mix-ups'));
  const bar = h('div', { class: 'mm-bar' }, h('div', { class: 'mm-search' }, search, results), viewSeg);
  // The lens switch: the same map read three ways.
  const lensBtns = new Map();
  const lensSeg = h('div', { class: 'seg mm-lens', id: 'mindmap-lens', role: 'group', 'aria-label': 'Lens: what the bubbles show' });
  for (const L of LENSES) {
    const b = h('button', { type: 'button', id: `mindmap-lens-${L.id}`, 'aria-pressed': String(state.lens === L.id), title: L.hint }, L.name);
    b.addEventListener('click', () => setLens(L.id));
    lensBtns.set(L.id, b);
    lensSeg.append(b);
  }
  const lensHint = h('p', { class: 'mm-lens-hint', id: 'mindmap-lens-hint' });
  const lensRow = h('div', { class: 'mm-lens-row' }, h('span', { class: 'kicker mm-lens-label', 'aria-hidden': 'true' }, 'Lens'), lensSeg, lensHint);

  const pairRow = h('div', { class: 'mm-pairs', id: 'mindmap-pairs', 'data-open': 'false', role: 'group', 'aria-label': 'Pairs that are easy to mix up' }, h('span', { class: 'kicker mm-pairs-label' }, 'Easy to mix up'));
  const pairBtns = new Map();
  for (const p of pairs) {
    const b = h('button', { type: 'button', class: 'chip mm-pair-chip', id: `mindmap-pair-${p.id}`, 'aria-pressed': 'false' }, h('span', { class: 'mm-neq-mark', 'aria-hidden': 'true' }, '≠'));
    b.append(titleEl('span', null, p.label));
    b.addEventListener('click', () => compare(state.pair === p.id ? null : p.id));
    pairBtns.set(p.id, b);
    pairRow.append(b);
  }

  const svg = sv('svg', { class: 'mm-svg', id: 'mindmap-svg', role: 'group', 'aria-label': 'Concept map. Arrow keys move between concepts, Enter opens one, plus and minus zoom, 0 fits the map.' });
  const defs = sv('defs', null);
  for (const kind of ['', '-anc', '-desc']) {
    defs.append(sv('marker', { id: `mm-arrow${kind}`, class: `mm-arrowhead mm-arrowhead${kind}`, viewBox: '0 0 8 8', refX: '7', refY: '4', markerWidth: '7', markerHeight: '7', markerUnits: 'userSpaceOnUse', orient: 'auto' }, sv('path', { d: 'M0.5 0.8L7.5 4L0.5 7.2Z' })));
  }
  const world = sv('g', { class: 'mm-world' });
  const gBands = sv('g', { class: 'mm-bands' });
  const gEdges = sv('g', { class: 'mm-edges', 'aria-hidden': 'true' });
  const gVs = sv('g', { class: 'mm-vs' });
  const gNodes = sv('g', { class: 'mm-nodes' });
  const gBig = sv('g', { class: 'mm-bigs', 'aria-hidden': 'true' });
  const gSteps = sv('g', { class: 'mm-steps', 'aria-hidden': 'true' });
  world.append(gBands, gEdges, gVs, gNodes, gBig, gSteps);
  svg.append(defs, world);
  const frame = h('div', { class: 'mm-frame', id: 'mindmap-frame' }, svg);

  const zoomIn = h('button', { type: 'button', class: 'mm-zbtn', id: 'mindmap-zoom-in', 'aria-label': 'Zoom in', title: 'Zoom in (+)' }, '+');
  const zoomOut = h('button', { type: 'button', class: 'mm-zbtn', id: 'mindmap-zoom-out', 'aria-label': 'Zoom out', title: 'Zoom out (−)' }, '−');
  const zoomFit = h('button', { type: 'button', class: 'mm-zbtn mm-zfit', id: 'mindmap-zoom-fit', 'aria-label': 'Fit the whole map', title: 'Fit the whole map (0)' }, 'Fit');
  const zoom = h('div', { class: 'mm-zoom', role: 'group', 'aria-label': 'Zoom' }, zoomIn, zoomOut, zoomFit);
  const rail = h('nav', { class: 'mm-rail', id: 'mindmap-rail', 'aria-label': 'Jump to a level' });
  const panel = h('aside', { class: 'mm-panel', id: 'mindmap-panel', 'aria-label': 'About the selected concept', hidden: true });
  const listHost = h('div', { class: 'mm-list', id: 'mindmap-list', hidden: true });
  const levelSel = h('select', { class: 'mm-level-select', id: 'mindmap-level-select', 'aria-label': 'Jump to a level' });
  const side = h('div', { class: 'mm-side' }, zoom, rail, levelSel, pairs.length ? pairsBtn : null);
  const circlesHost = h('div', { class: 'mm-circles', id: 'mindmap-circles', hidden: true });
  let circles = null;
  const main = h('div', { class: 'mm-main' }, frame, circlesHost, listHost);
  // The panel is a plain block below the map: nothing sits over or beside the picture but its small controls.
  const stage = h('div', { class: 'mm-stage', 'data-view': 'map', 'data-focus': focus, 'data-panel': 'closed', 'data-lens': state.lens }, side, main);
  live = createLive(frame, { reduced });
  off.push(() => live.destroy());
  const status = h('p', { class: 'sr-only', id: 'mindmap-status', role: 'status', 'aria-live': 'polite' });
  const legend = h('section', { class: 'mm-legend', id: 'mindmap-legend', 'aria-label': 'How to read the map' });

  el.append(h('div', { class: 'mm-root', 'data-focus': focus }, header, bar, lensRow, pairs.length ? pairRow : null, stage, panel, status, legend));

  // ---------------------------------------------------------------- environment handed to the panel
  const env = {
    graph, ctx, pairs, toneOf,
    select: (id) => select(id, { fly: true }),
    compare: (id) => compare(id),
    showLevel: (level) => showLevel(level),
    toggleSheet: () => setSheet(panel.dataset.sheet === 'open' ? 'peek' : 'open'),
    trace: () => state.trace,
    setTrace: (a, b, via) => setTrace(a, b, via),
    clearTrace: () => { state.trace = null; if (state.sel) select(state.sel, { keepScroll: false }); },
    depth: () => state.depth,
    formulaFitted: () => safe(sizePeek),
    setDepth: (d) => { state.depth = d === 'all' ? 'all' : 'one'; if (state.sel) select(state.sel, { keepScroll: true }); },
  };

  // The bottom sheet on a phone has two heights: a peek (title and formula, the map stays in view) and open.
  function setSheet(mode, { reveal = true } = {}) {
    panel.dataset.sheet = 'open';      // there is no sheet any more: the block below the map is always whole
    const open = true;
    const grip = panel.querySelector('#mindmap-panel-grow');
    if (grip) {
      grip.setAttribute('aria-expanded', String(open));
      grip.setAttribute('aria-label', open ? 'Shrink the sheet' : 'Show the details');
      const w = grip.querySelector('.mm-sheet-word');
      if (w) w.textContent = open ? 'Less' : 'Details';
    }
    if (!open) panel.scrollTop = 0;
    safe(sizePeek);
    const p = state.sel && state.lay ? state.lay.pos.get(state.sel) : null;
    if (reveal && p && state.view === 'map' && isPhone()) requestAnimationFrame(() => safe(() => { if (!showTrace(true)) vp.reveal(p, { inset: insets(), pad: 18, animate: true }); }));
  }
  // The peek is as tall as the grip, the title and the fitted formula (or the one-line chain summary), no more.
  function sizePeek() {
    if (panel.hidden || !isPhone()) return;
    const last = panel.querySelector(':scope > .mm-peek-chain') || panel.querySelector(':scope > .mm-formula') || panel.querySelector(':scope > .mm-title');
    if (!last) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const want = last.offsetTop + last.offsetHeight + 10;
    panel.style.setProperty('--mm-peek', `${Math.round(Math.max(5.5 * rem, Math.min(11.5 * rem, want)))}px`);
  }
  // A traced chain is shown whole: the view is fitted to the boxes on the path, however far out that is. The path
  // boxes keep a number (the rung in the ladder), so they can be told apart when the titles are too small to read.
  function showTrace(animate) {
    const tr = state.trace;
    if (!tr || state.view !== 'map' || !state.lay) return false;
    const box = tr.path.map((x) => state.lay.pos.get(x)).filter(Boolean);
    if (!box.length) return false;
    const x = Math.min(...box.map((b) => b.x));
    const y = Math.min(...box.map((b) => b.y));
    const w = Math.max(...box.map((b) => b.x + b.w)) - x;
    const hh = Math.max(...box.map((b) => b.y + b.h)) - y;
    vp.fit({ x, y, w, h: hh }, { inset: insets(), pad: isPhone() ? 22 : 44, maxK: 1, animate });
    return true;
  }
  // via: undefined = the default route (through the theorem's proof when there is one), 'shortest', or a direct need.
  function tracePath(a, b, via) {
    if (via === 'shortest') return safe(() => graph.path(a, b), null);
    if (via && graph.byId.has(via)) return safe(() => graph.path(a, b, via), null);
    return (safe(() => graph.route(a, b), null) || {}).path || null;
  }
  function setTrace(a, b, via) {
    const path = tracePath(a, b, via);
    if (!path || path.length < 2) return;
    const main = (safe(() => graph.route(path[0], path[path.length - 1]), null) || {}).path || [];
    const isMain = main.length === path.length && main.every((x, i) => x === path[i]);
    state.trace = { path, via: isMain ? null : via || null };
    const at = state.sel && path.includes(state.sel) ? state.sel : path[0];
    // On a phone the open sheet would cover the chain it has just drawn: drop it to the peek so the map shows it.
    if (isPhone() && state.view === 'map' && !panel.hidden) setSheet('peek', { reveal: false });
    select(at, { fly: true });
    status.textContent = `Chain of ${path.length - 1} steps from ${graph.byId.get(path[0]).c.title} back to ${graph.byId.get(path[path.length - 1]).c.title}. The map shows the whole chain.`;
  }

  // The number of columns follows the stage, not the frame: opening the docked panel narrows the frame, and the map
  // must not re-flow under the reader (it also threw keyboard focus away). The selection is panned into view instead.
  const layoutWidth = () => Math.max(0, (stage.clientWidth || 0) - (isPhone() ? 0 : side.offsetWidth)) || frame.clientWidth || 360;

  // ---------------------------------------------------------------- drawing
  function draw() {
    const perRow = perRowFor(layoutWidth());
    state.perRow = perRow;
    const motionLens = state.lens === 'motion';
    const algebraLens = state.lens === 'algebra';
    const lay = layout(graph, { maxPerRow: perRow, nodeW: NODE_W, nodeH: motionLens ? NODE_H_MOTION : NODE_H });
    state.lay = lay;
    svg.setAttribute('data-n', String(graph.nodes.length));
    svg.setAttribute('data-lens', state.lens);
    gBands.replaceChildren();
    gEdges.replaceChildren();
    gVs.replaceChildren();
    gNodes.replaceChildren();
    gBig.replaceChildren();
    nodeEls.clear();
    edgeEls = [];

    // bands (one per level)
    for (const b of lay.bands) {
      const rh = b.level > 8;
      const g = sv('g', { class: 'mm-band', 'data-level': b.level, 'data-rh': rh ? 'true' : null, 'data-odd': b.level % 2 ? 'true' : null });
      g.append(sv('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 16 }));
      g.append(sv('text', { class: 'mm-band-no', x: b.x + 16, y: b.y + 22 }, `${rh ? 'RH · ' : ''}LEVEL ${b.level}`));
      const head = sv('text', { class: 'mm-band-title', x: b.x + (rh ? 118 : 86), y: b.y + 22 }, b.title);
      if (b.note && b.w > 520) head.append(sv('tspan', { class: 'mm-band-note', dx: 10 }, b.note));
      g.append(head);
      gBig.append(sv('text', { class: 'mm-band-big', x: b.x + b.w / 2, y: b.y + b.h / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, `${b.level} · ${b.title}`));
      gBands.append(g);
    }

    // edges (under the nodes)
    for (const e of graph.edges) {
      const a = lay.pos.get(e.from);
      const b = lay.pos.get(e.to);
      if (!a || !b) continue;
      const p = edgePath(a, b);
      const faint = graph.byId.get(e.from).state === 'faded' || graph.byId.get(e.to).state === 'faded';
      const path = sv('path', { class: 'mm-edge', d: p.d, 'data-kind': p.kind, 'data-faint': faint ? 'true' : null, 'data-long': Math.abs(a.row - b.row) > 2 ? 'true' : null });
      gEdges.append(path);
      edgeEls.push({ el: path, from: e.from, to: e.to });
    }

    // nodes
    const inPair = new Map();
    for (const p of pairs) for (const m of p.members) if (!inPair.has(m.id)) inPair.set(m.id, p.id);
    for (const n of graph.nodes) {
      const p = lay.pos.get(n.id);
      const c = n.c;
      const alg = algebraLens ? algebraOf(n.id) : null;
      const lensWord = motionLens ? (hasMoment(n.id) ? ' Has an animation.' : '') : algebraLens ? (alg.family ? ` Algebra family: ${alg.family.name || alg.family.id}.` : alg.link ? ' Has an algebra link.' : ' No algebra link yet.') : '';
      const label = `${c.title}. ${KIND_WORD[c.kind] || c.kind}, level ${c.level}${c.sheet ? ', on the professor’s sheet' : ''}${n.state === 'faded' ? ', groundwork' : ''}. ${c.short || ''}${lensWord}`;
      const g = sv('g', { class: 'mm-node', id: `mindmap-node-${n.id}`, 'data-id': n.id, 'data-tone': toneOf(c), 'data-kind': c.kind, 'data-state': n.state, 'data-sheet': c.sheet ? 'true' : null, 'data-rh': n.rh ? 'true' : null, role: 'button', tabindex: '-1', 'aria-label': label, transform: `translate(${p.x} ${p.y})` });
      if (alg) {
        g.setAttribute('data-alg', alg.link ? 'on' : 'none');
        const tv = toneVar(alg.family);
        if (tv) g.style.setProperty('--tone', tv);
      }
      g.append(sv('rect', { class: 'mm-box', width: p.w, height: p.h, rx: 10 }));
      g.append(sv('path', { class: 'mm-stripe', d: `M10 0.6V${p.h - 0.6}A9.4 9.4 0 0 1 0.6 ${p.h - 10}V10A9.4 9.4 0 0 1 10 0.6Z` }));
      const tx = 19;
      const maxW = p.w - tx - (c.sheet ? 16 : 9);
      const near = measure.wrap(c.title, 13.5, 650, maxW, 2);
      const y0 = near.length > 1 ? 19 : 24;
      near.forEach((line, i) => g.append(svgLine('mm-t mm-t-near', tx, y0 + i * 15.5, line, 13.5)));
      if (motionLens) {
        // The poster: a still of the concept's animation. The picture arrives a moment later (requestPosters below).
        const url = posters.cached(n.id);
        g.append(sv('rect', { class: 'mm-poster-bg', x: POSTER.x, y: POSTER.y, width: POSTER.w, height: POSTER.h, rx: 6 }));
        if (hasMoment(n.id)) g.append(sv('image', { class: 'mm-poster', x: POSTER.x, y: POSTER.y, width: POSTER.w, height: POSTER.h, href: url || null, preserveAspectRatio: 'none' }));
        else g.append(sv('text', { class: 'mm-poster-none', x: POSTER.x + POSTER.w / 2, y: POSTER.y + POSTER.h / 2 + 4, 'text-anchor': 'middle' }, 'no animation yet'));
        g.append(sv('rect', { class: 'mm-poster-frame', x: POSTER.x, y: POSTER.y, width: POSTER.w, height: POSTER.h, rx: 6 }));
      } else if (algebraLens && !alg.link) {
        g.append(svgLine('mm-s mm-alg-s', tx, near.length > 1 ? p.h - 9 : p.h - 13, 'no algebra link yet', 11.5));
      } else if (algebraLens && alg.family) {
        const fam = measure.wrap(alg.family.name || alg.family.id, 11.5, 400, p.w - tx - 9, 1);
        g.append(svgLine('mm-s mm-alg-s', tx, near.length > 1 ? p.h - 9 : p.h - 13, fam[0], 11.5));
      } else if (c.short) {
        const short = measure.wrap(c.short, 11.5, 400, p.w - tx - 9, 1);
        g.append(svgLine('mm-s', tx, near.length > 1 ? p.h - 9 : p.h - 13, short[0], 11.5));
      }
      if (algebraLens && alg.node) {
        // A bubble with a node on the algebra map carries a small arrow: tap it to go there.
        g.append(sv('g', { class: 'mm-alg-jump', 'data-node': alg.node, transform: `translate(${p.w - 15} 15)` }, sv('circle', { r: 10 }), sv('path', { d: 'M-4 0H4M1 -3.5L4.5 0L1 3.5' })));
      }
      const far = measure.wrap(c.title, 17.5, 700, p.w - tx - 8, 2);
      const fy = far.length > 1 ? 26 : 36;
      far.forEach((line, i) => g.append(svgLine('mm-t mm-t-far', tx, fy + i * 20, line, 17.5)));
      if (c.sheet) g.append(sv('path', { class: 'mm-corner', d: `M${p.w - 15} 0.6H${p.w - 10}A9.4 9.4 0 0 1 ${p.w - 0.6} 10V15Z` }));
      if (inPair.has(n.id)) {
        const badge = sv('g', { class: 'mm-neq', 'data-pair': inPair.get(n.id), transform: `translate(${p.w - 4} ${p.h - 3})` }, sv('circle', { r: 10 }), sv('text', { 'text-anchor': 'middle', y: 4.5 }, '≠'));
        g.append(badge);
      }
      g.addEventListener('focus', () => onNodeFocus(n.id));
      gNodes.append(g);
      nodeEls.set(n.id, g);
    }

    // contrast connectors: a dashed link between the members of a pair
    for (const pair of pairs) {
      for (let i = 0; i + 1 < pair.members.length; i++) {
        const a = lay.pos.get(pair.members[i].id);
        const b = lay.pos.get(pair.members[i + 1].id);
        if (!a || !b) continue;
        const ax = a.x + a.w - 4;
        const ay = a.y + a.h - 3;
        const bx = b.x + b.w - 4;
        const by = b.y + b.h - 3;
        const dip = a.row === b.row ? 26 : 0;
        const mx = (ax + bx) / 2 + (a.row === b.row ? 0 : 28);
        const my = (ay + by) / 2 + dip;
        gVs.append(sv('path', { class: 'mm-vs-link', 'data-pair': pair.id, d: `M${ax} ${ay}Q${mx} ${my} ${bx} ${by}` }));
      }
    }

    // level rail (top of the screen = highest level)
    rail.replaceChildren();
    for (const b of lay.bands) {
      const btn = h('button', { type: 'button', class: 'mm-rail-btn', id: `mindmap-level-${b.level}`, 'data-level': String(b.level), 'data-rh': b.level > 8 ? 'true' : null, 'aria-label': `Level ${b.level}: ${b.title}`, title: `Level ${b.level}: ${b.title}` }, String(b.level));
      btn.addEventListener('click', () => showLevel(b.level));
      rail.append(btn);
    }

    levelSel.replaceChildren(...lay.bands.map((b) => h('option', { value: String(b.level) }, `L${b.level} · ${b.title}`)));
    if (state.band !== null) levelSel.value = String(state.band);

    vp.setContent(lay.width, lay.height);
    if (!state.roving || !nodeEls.has(state.roving)) {
      const bottom = lay.rows[lay.rows.length - 1];
      setRoving(bottom ? bottom.ids[0] : null);
    } else setRoving(state.roving);
    paintSelection();
    if (motionLens) requestPosters(); else posters.stop();
  }

  // ---------------------------------------------------------------- lenses
  // Posters are drawn a few per frame, nearest to the middle of the view first.
  function requestPosters() {
    const lay = state.lay;
    if (!lay) return;
    const v = vp.get();
    const s = vp.size();
    const mx = (s.w / 2 - v.x) / v.k;
    const my = (s.h / 2 - v.y) / v.k;
    const ids = graph.nodes.map((n) => n.id).filter((id) => hasMoment(id) && lay.pos.has(id));
    ids.sort((a, b) => { const p = lay.pos.get(a); const q = lay.pos.get(b); return Math.hypot(p.cx - mx, p.cy - my) - Math.hypot(q.cx - mx, q.cy - my); });
    posters.request(ids, (id, url) => {
      const g = nodeEls.get(id);
      const img = g ? g.querySelector('.mm-poster') : null;
      if (img && img.getAttribute('href') !== url) img.setAttribute('href', url);
      const li = listHost.querySelector(`[data-concept="${id}"] .mm-list-poster`);
      if (li && li.tagName === 'IMG' && !li.getAttribute('src')) li.setAttribute('src', url);
    });
  }
  // One bubble plays at a time: the one under the pointer, else the one with keyboard focus, else the picked one.
  function placeLive() {
    if (!live) return;
    const id = state.lens === 'motion' && state.view === 'map' && state.lod !== 'far' ? (state.hover || state.kbd || state.sel) : null;
    const p = id && state.lay ? state.lay.pos.get(id) : null;
    if (!p) { live.show(null); return; }
    const v = vp.get();
    live.show(id, { left: v.x + (p.x + POSTER.x) * v.k, top: v.y + (p.y + POSTER.y) * v.k, k: v.k });
  }
  // What the lens adds to the side panel: the moment player, the algebra family, or the two small buttons.
  function dressPanel() {
    if (panelBlock) { safe(() => panelBlock.destroy()); panelBlock = null; }
    const node = state.sel ? graph.byId.get(state.sel) : null;
    if (!node || panel.hidden) return;
    const made = safe(() => lensBlock(state.lens, node, env), null);
    if (!made) return;
    const before = panel.querySelector(':scope > .mm-statement');
    if (before) panel.insertBefore(made.el, before); else panel.append(made.el);
    panelBlock = made;
  }
  function paintLens() {
    stage.dataset.lens = state.lens;
    svg.setAttribute('data-lens', state.lens);
    listHost.dataset.lens = state.lens;
    for (const [id, b] of lensBtns) b.setAttribute('aria-pressed', String(id === state.lens));
    const L = LENSES.find((x) => x.id === state.lens);
    const linked = state.lens === 'algebra' ? graph.nodes.filter((n) => algebraOf(n.id).link).length : 0;
    lensHint.textContent = state.lens === 'algebra' && !linked ? 'No idea is linked to the algebra map yet. Bubbles take a colour as links arrive.'
      : state.lens === 'motion' && reduced() ? 'Every bubble shows a still of its animation. Pick one to step through it.'
        : state.lens === 'motion' && isPhone() ? 'Every bubble shows its animation. Tap one to play it.' : L ? L.hint : '';
  }
  function setLens(lens, { persist = true } = {}) {
    if (!isLens(lens) || lens === state.lens) return;
    const tall = (x) => x === 'motion';
    const reflow = tall(lens) !== tall(state.lens) || lens === 'algebra' || state.lens === 'algebra';
    // Keep the reader's place: the picked bubble, or the bubble nearest the middle of the view, stays put.
    let anchor = state.sel;
    const v0 = vp.get();
    const s0 = vp.size();
    if (!anchor && state.lay) {
      const mx = (s0.w / 2 - v0.x) / v0.k;
      const my = (s0.h / 2 - v0.y) / v0.k;
      let best = Infinity;
      for (const [id, p] of state.lay.pos) { const d = Math.hypot(p.cx - mx, p.cy - my); if (d < best) { best = d; anchor = id; } }
    }
    const before = anchor && state.lay ? state.lay.pos.get(anchor) : null;
    const at = before ? { x: v0.x + before.cx * v0.k, y: v0.y + before.cy * v0.k } : null;
    state.lens = lens;
    state.hover = null;
    paintLens();
    if (circles) circles.setLens();
    if (reflow) {
      draw();
      const p = anchor ? state.lay.pos.get(anchor) : null;
      if (state.view === 'map' && p && at) vp.set({ k: v0.k, x: at.x - p.cx * v0.k, y: at.y - p.cy * v0.k });
    }
    if (listHost.childElementCount) { buildList(); paintSelection(); if (state.view === 'list' && state.sel) safe(() => scrollListTo(listHost.querySelector('[aria-current="true"]'))); }
    if (lens === 'motion') requestPosters();
    safe(buildLegend);
    dressPanel();
    placeLive();
    safe(sizeStage);
    try { const cur = String(location.hash || '').replace(/^#/, ''); const i = cur.indexOf('/'); if (i > 0 && /^mindmap-/.test(cur.slice(i + 1))) setHash(cur.slice(i + 1)); } catch { /* no location */ }
    if (persist) { try { ctx.store.set('mindmap.lens', lens, { persist: true }); } catch { /* storage blocked */ } }
    status.textContent = `${LENSES.find((x) => x.id === lens).name} lens.`;
  }

  // ---------------------------------------------------------------- selection
  function paintSelection() {
    const sel = state.sel && nodeEls.has(state.sel) ? state.sel : null;
    const pair = state.pair ? pairs.find((p) => p.id === state.pair) : null;
    const tr = sel && state.trace && state.trace.path.includes(sel) ? state.trace : null;
    const deep = state.depth === 'all';
    svg.classList.toggle('has-sel', !!(sel || pair));
    svg.classList.toggle('has-pair', !!pair);
    svg.setAttribute('data-depth', tr ? 'trace' : deep ? 'all' : 'one');
    // What lights up: the traced chain only; or one hop each way (the default); or the whole chain on request.
    const anc = !sel ? new Set() : tr ? new Set() : deep ? graph.ancestors(sel) : new Set(graph.needs(sel));
    const desc = !sel ? new Set() : tr ? new Set() : deep ? graph.descendants(sel) : new Set(graph.feeds(sel));
    const onPath = new Set(tr ? tr.path : []);
    const step = new Set();
    if (tr) for (let i = 0; i + 1 < tr.path.length; i++) step.add(`${tr.path[i + 1]}>${tr.path[i]}`);
    const members = new Set(pair ? pair.members.map((m) => m.id) : []);
    const rel = (id) => (id === sel ? 'sel' : onPath.has(id) ? 'path' : anc.has(id) ? 'need' : desc.has(id) ? 'feed' : null);
    for (const [id, g] of nodeEls) {
      const r = rel(id);
      g.classList.toggle('is-on', !!r || members.has(id));
      g.classList.toggle('is-sel', id === sel || members.has(id));
      g.classList.toggle('is-path', onPath.has(id));
      g.setAttribute('aria-pressed', String(id === sel));
    }
    for (const e of edgeEls) {
      const isAnc = !!sel && (tr ? step.has(`${e.from}>${e.to}`) : (e.to === sel || anc.has(e.to)) && anc.has(e.from));
      const isDesc = !!sel && !tr && (e.from === sel || desc.has(e.from)) && desc.has(e.to);
      e.el.classList.toggle('is-anc', isAnc);
      e.el.classList.toggle('is-desc', isDesc && !isAnc);
    }
    gSteps.replaceChildren();
    if (tr && state.lay) {
      tr.path.forEach((id, i) => {
        const q = state.lay.pos.get(id);
        if (!q) return;
        const g = sv('g', { class: `mm-step${id === sel ? ' is-sel' : ''}`, 'data-x': q.x + 2, 'data-y': q.y + 2 }, sv('circle', { r: 11 }), sv('text', { 'text-anchor': 'middle', y: 4.4 }, String(i + 1)));
        gSteps.append(g);
      });
      placeSteps();
    }
    if (circles) circles.mark({ sel, anc, desc, path: tr ? tr.path : [], members, sheet: state.sheet });
    for (const link of gVs.children) link.classList.toggle('is-on', !!pair && link.getAttribute('data-pair') === pair.id);
    for (const [id, b] of pairBtns) b.setAttribute('aria-pressed', String(!!pair && pair.id === id));
    for (const b of listHost.querySelectorAll('[data-concept]')) {
      const id = b.getAttribute('data-concept');
      const r = rel(id);
      b.setAttribute('aria-current', String(id === sel));
      if (r && r !== 'sel') b.setAttribute('data-rel', r); else b.removeAttribute('data-rel');
    }
  }

  // Rung numbers stay about 22 px wide on screen at any zoom.
  function placeSteps() {
    const k = vp ? vp.get().k : 1;
    const sc = Math.max(1, Math.min(4.5, 1 / k));
    for (const g of gSteps.children) g.setAttribute('transform', `translate(${g.getAttribute('data-x')} ${g.getAttribute('data-y')}) scale(${sc.toFixed(2)})`);
  }
  function insets() {
    const fr = frame.getBoundingClientRect();
    const out = { l: 0, t: 0, r: 0, b: 0 };          // the controls have their own column or strip; only the phone sheet covers the map
    if (panel.hidden) return out;
    const pr = panel.getBoundingClientRect();
    if (isPhone()) out.b = Math.max(0, Math.min(fr.height - 80, fr.bottom - pr.top));
    return out;
  }
  function setHash(route) {
    const want = joinHash(focus, withLens(route, state.lens));
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  }
  function openPanel(open) {
    const was = !panel.hidden;
    if (!open && panelBlock) { safe(() => panelBlock.destroy()); panelBlock = null; }
    if (open && !was) shownAt = performance.now();
    panel.hidden = !open;
    stage.dataset.panel = open ? 'open' : 'closed';
    if (open && !was) setSheet('peek', { reveal: false }); else if (open) setSheet(panel.dataset.sheet, { reveal: false });
  }

  function select(id, { fly = false, focusPanel = false, quiet = false, keepScroll = false } = {}) {
    state.pair = null;
    if (state.trace && !(id && state.trace.path.includes(id))) state.trace = null;
    if (id && !graph.byId.has(id)) {
      // Known concept, not drawn in this focus: say so and offer the map that has it.
      state.sel = null;
      paintSelection();
      if (panelBlock) { safe(() => panelBlock.destroy()); panelBlock = null; }
      if (safe(() => renderHidden(panel, id, env), false)) openPanel(true); else openPanel(false);
      placeLive();
      return;
    }
    state.sel = id || null;
    paintSelection();
    if (!id) {
      openPanel(false);
      placeLive();
      if (!quiet) setHash('mindmap');
      status.textContent = 'Nothing selected.';
      return;
    }
    const node = graph.byId.get(id);
    const top = panel.scrollTop;
    if (panelBlock) { safe(() => panelBlock.destroy()); panelBlock = null; }
    safe(() => renderConcept(panel, node, env));
    openPanel(true);
    dressPanel();
    // In the Motion lens a phone in the list has no bubble to watch, so the sheet opens on the player.
    if (state.lens === 'motion' && state.view === 'list' && isPhone() && !quiet) setSheet('open', { reveal: false });
    panel.scrollTop = keepScroll ? top : 0;
    setRoving(id);
    const tr = state.trace;
    if (!quiet) setHash(tr ? `${routeOf('concept', tr.path[0])}.to.${tr.path[tr.path.length - 1]}${tr.via ? `.via.${tr.via}` : ''}${id !== tr.path[0] ? `.at.${id}` : ''}` : routeOf('concept', id));
    status.textContent = `${node.c.title}. Needs ${graph.needs(id).length} directly, ${graph.ancestors(id).size} in the whole chain. Powers ${graph.feeds(id).length} directly.`;
    if (tr) {
      // Keep the rung you are on in view inside the panel; never scroll past the title for the first rungs.
      const cur = panel.querySelector('.mm-rung[aria-current="step"]');
      if (cur && !(isPhone() && panel.dataset.sheet === 'peek')) safe(() => { const cr = cur.getBoundingClientRect(); const pr = panel.getBoundingClientRect(); if (cr.bottom > pr.bottom - 8) panel.scrollTop += cr.bottom - pr.bottom + 60; });
    }
    const p = state.lay.pos.get(id);
    if (state.view === 'list') safe(() => scrollListTo(listHost.querySelector(`[data-concept="${id}"]`)));
    if (state.view === 'map' && p && !keepScroll) {
      // A traced chain is always shown whole; otherwise fly to the concept.
      if (tr) requestAnimationFrame(() => safe(() => showTrace(true)));
      else if (fly) vp.centerOn(p.cx, p.cy, { k: Math.max(vp.get().k, isPhone() ? LOD_NEAR : 0.95), inset: insets(), animate: true });
      else vp.reveal(p, { inset: insets(), pad: 18, animate: true });
    }
    if (state.view === 'circles' && circles && !keepScroll) circles.fly(tr ? { path: tr.path } : { sel: id });
    if (focusPanel) { const t = panel.querySelector('#mindmap-panel-title'); if (t) t.focus({ preventScroll: true }); }
    placeLive();
  }

  function compare(pairId, { quiet = false } = {}) {
    const pair = pairId ? pairs.find((p) => p.id === pairId) : null;
    state.sel = null;
    state.pair = pair ? pair.id : null;
    paintSelection();
    if (panelBlock) { safe(() => panelBlock.destroy()); panelBlock = null; }
    placeLive();
    if (!pair) { openPanel(false); if (!quiet) setHash('mindmap'); return; }
    safe(() => renderPair(panel, pair, env));
    openPanel(true);
    panel.scrollTop = 0;
    if (!quiet) setHash(`mindmap-vs-${pair.id}`);
    status.textContent = `Comparing ${pair.label}.`;
    if (state.view === 'circles' && circles) circles.fly({ members: pair.members.map((m) => m.id) });
    const boxes = pair.members.map((m) => state.lay.pos.get(m.id)).filter(Boolean);
    if (state.view === 'map' && boxes.length) {
      const x0 = Math.min(...boxes.map((b) => b.x));
      const y0 = Math.min(...boxes.map((b) => b.y));
      const x1 = Math.max(...boxes.map((b) => b.x + b.w));
      const y1 = Math.max(...boxes.map((b) => b.y + b.h));
      vp.fit({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, { inset: insets(), pad: isPhone() ? 28 : 70, maxK: isPhone() ? 0.9 : 1.1, animate: true });
    }
  }

  function scrollListTo(target, block = 'center') {
    if (!target) return;
    const lr = listHost.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    const covered = !panel.hidden && isPhone() ? Math.max(0, lr.bottom - panel.getBoundingClientRect().top) : 0;
    const room = Math.max(60, lr.height - covered);
    const want = block === 'start' ? tr.top - lr.top - 6 : tr.top - lr.top - (room - tr.height) / 2;
    listHost.scrollTop += want;
  }
  function showLevel(level) {
    const b = state.lay.bands.find((x) => x.level === level);
    if (!b) return;
    if (state.view === 'circles') { if (circles) circles.fly({ level }); return; }
    if (state.view !== 'map') {
      scrollListTo(listHost.querySelector(`[data-level="${level}"]`), 'start');
      return;
    }
    vp.fit(b, { inset: insets(), pad: 10, maxK: 1, minK: isPhone() ? 0.5 : 0.6, animate: true, align: 'bottom' });
  }

  // ---------------------------------------------------------------- viewport
  function fitAll(animate) {
    const lay = state.lay;
    vp.fit({ x: 0, y: 0, w: lay.width, h: lay.height }, { inset: insets(), pad: 6, maxK: 1, animate });
  }
  function firstView() {
    const lay = state.lay;
    const s = vp.size();
    const left = insets().l;
    const whole = Math.min((s.w - left - 12) / lay.width, (s.h - 12) / lay.height);
    if (whole >= 0.6) { fitAll(false); return; }
    // Too big to read whole: fit the width and start at the bottom of what this focus is about:
    // the foundations (Test 1, Final), the first Test 2 level, or the first rung of the RH ladder.
    const k = Math.max(0.45, Math.min(1, (s.w - left - 8) / lay.width));
    const main = (b) => { const ns = graph.nodes.filter((n) => n.level === b.level); return focus === 'rh' ? ns.some((n) => n.rh) : ns.filter((n) => n.state === 'lit').length >= ns.length * 0.8; };
    const start = lay.bands.slice().reverse().find(main) || lay.bands[lay.bands.length - 1];
    vp.set({ k, x: left + (s.w - left - lay.width * k) / 2, y: s.h - (start.y + start.h) * k - 8 });
  }
  function onView(v) {
    const lod = v.k >= LOD_NEAR ? 'near' : v.k >= LOD_FAR ? 'mid' : 'far';
    if (lod !== state.lod) { state.lod = lod; svg.setAttribute('data-lod', lod); }
    if (gSteps.childElementCount) placeSteps();
    if (lod === 'far') svg.style.setProperty('--mm-big', `${Math.min(64, 15 / v.k).toFixed(1)}px`);
    // Which level sits in the middle of the frame: mark it on the rail.
    const lay = state.lay;
    if (!lay) return;
    const midY = (vp.size().h / 2 - v.y) / v.k;
    let best = null;
    for (const b of lay.bands) if (midY >= b.y && midY <= b.y + b.h + 18) { best = b.level; break; }
    if (best === null) best = midY < 0 ? lay.bands[0].level : lay.bands[lay.bands.length - 1].level;
    if (best !== state.band) {
      state.band = best;
      levelSel.value = String(best);
      for (const btn of rail.children) btn.setAttribute('aria-current', String(Number(btn.dataset.level) === best));
    }
    memory.set(focus, { ...v, w: vp.size().w, h: vp.size().h, perRow: state.perRow, lens: state.lens });
    placeLive();
  }
  function onTap(target) {
    const t = target instanceof Element ? target : null;
    const badge = t ? t.closest('.mm-neq') : null;
    if (badge) { compare(badge.getAttribute('data-pair')); return; }
    const jump = t ? t.closest('.mm-alg-jump') : null;
    if (jump) { try { location.hash = href(`algebra-${jump.getAttribute('data-node')}`); } catch { /* no location */ } return; }
    const g = t ? t.closest('.mm-node') : null;
    if (!g) { if (state.sel || state.pair) select(null); return; }
    const id = g.getAttribute('data-id');
    try { g.focus({ preventScroll: true }); } catch { /* not focusable */ }
    select(state.sel === id ? null : id);
  }
  vp = createViewport(svg, world, { reduced, onChange: onView, onTap });
  off.push(() => vp.destroy());
  // The bubble under a mouse pointer, or the one with keyboard focus, is the one that plays in the Motion lens.
  const onHover = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const g = e.target instanceof Element ? e.target.closest('.mm-node') : null;
    const id = g ? g.getAttribute('data-id') : null;
    if (id !== state.hover) { state.hover = id; placeLive(); }
  };
  const onLeave = () => { if (state.hover) { state.hover = null; placeLive(); } };
  const onBlur = (e) => { if (state.kbd && !(e.relatedTarget instanceof Element && e.relatedTarget.closest('.mm-node'))) { state.kbd = null; placeLive(); } };
  svg.addEventListener('pointerover', onHover);
  svg.addEventListener('pointerleave', onLeave);
  svg.addEventListener('focusout', onBlur);
  off.push(() => { svg.removeEventListener('pointerover', onHover); svg.removeEventListener('pointerleave', onLeave); svg.removeEventListener('focusout', onBlur); });
  off.push(onThemeChange(() => {
    safe(() => live.repaint());
    if (state.lens !== 'motion') return;
    for (const img of svg.querySelectorAll('.mm-poster')) img.removeAttribute('href');
    for (const img of listHost.querySelectorAll('img.mm-list-poster')) img.removeAttribute('src');
    requestPosters();
  }));

  // ---------------------------------------------------------------- keyboard
  function setRoving(id) {
    if (state.roving && nodeEls.has(state.roving)) nodeEls.get(state.roving).setAttribute('tabindex', '-1');
    state.roving = id && nodeEls.has(id) ? id : null;
    if (state.roving) nodeEls.get(state.roving).setAttribute('tabindex', '0');
  }
  function onNodeFocus(id) {
    setRoving(id);
    let viaKeyboard = false;
    try { viaKeyboard = nodeEls.get(id).matches(':focus-visible'); } catch { viaKeyboard = false; }
    const p = state.lay.pos.get(id);
    if (viaKeyboard && p) vp.reveal(p, { inset: insets(), pad: 24, animate: true });
    if (viaKeyboard) { state.kbd = id; placeLive(); }
  }
  function neighbour(id, dir) {
    const lay = state.lay;
    const p = lay.pos.get(id);
    if (!p) return null;
    if (dir === 'left' || dir === 'right') return lay.rows[p.row].ids[p.col + (dir === 'right' ? 1 : -1)] || null;
    const up = dir === 'up';
    const linked = (up ? graph.feeds(id) : graph.needs(id)).map((x) => ({ id: x, q: lay.pos.get(x) })).filter((o) => o.q && (up ? o.q.row < p.row : o.q.row > p.row));
    if (linked.length) {
      linked.sort((a, b) => Math.abs(a.q.row - p.row) - Math.abs(b.q.row - p.row) || Math.abs(a.q.cx - p.cx) - Math.abs(b.q.cx - p.cx));
      return linked[0].id;
    }
    const row = lay.rows[p.row + (up ? -1 : 1)];
    if (!row) return null;
    return row.ids.slice().sort((a, b) => Math.abs(lay.pos.get(a).cx - p.cx) - Math.abs(lay.pos.get(b).cx - p.cx))[0] || null;
  }
  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const onKey = (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const g = e.target instanceof Element ? e.target.closest('.mm-node') : null;
    const id = g ? g.getAttribute('data-id') : null;
    if (ARROWS[e.key]) {
      e.preventDefault();
      if (e.shiftKey || !id) {
        const d = 80;
        vp.panBy(e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0, e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0);
        return;
      }
      const to = neighbour(id, ARROWS[e.key]);
      if (to) nodeEls.get(to).focus({ preventScroll: true });
    } else if ((e.key === 'Enter' || e.key === ' ') && id) {
      e.preventDefault();
      select(id, { focusPanel: e.key === 'Enter' && state.sel === id });
    } else if (e.key === 'Escape' && (state.sel || state.pair)) {
      e.preventDefault();
      select(null);
    } else if (e.key === '+' || e.key === '=') { e.preventDefault(); vp.zoomBy(1.3); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); vp.zoomBy(1 / 1.3); }
    else if (e.key === '0') { e.preventDefault(); fitAll(true); }
    else if (e.key === 'Home' && id) { e.preventDefault(); const r = state.lay.rows[state.lay.pos.get(id).row].ids; nodeEls.get(r[0]).focus({ preventScroll: true }); }
    else if (e.key === 'End' && id) { e.preventDefault(); const r = state.lay.rows[state.lay.pos.get(id).row].ids; nodeEls.get(r[r.length - 1]).focus({ preventScroll: true }); }
  };
  svg.addEventListener('keydown', onKey);
  zoomIn.addEventListener('click', () => vp.zoomBy(1.35));
  zoomOut.addEventListener('click', () => vp.zoomBy(1 / 1.35));
  zoomFit.addEventListener('click', () => fitAll(true));

  // Links to other concepts (chips in the panel, the list view) select in place instead of reloading the station.
  const onLink = (e) => {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest('[data-concept]') : null;
    if (!a || a.closest('.mm-svg')) return;
    const id = a.getAttribute('data-concept');
    if (!graph.byId.has(id)) return;                       // let the browser follow the deep link
    e.preventDefault();
    select(id, { fly: true });
  };
  stage.addEventListener('click', onLink);
  panel.addEventListener('click', onLink);
  const onPanelKey = (e) => {
    if (e.key !== 'Escape' || panel.hidden) return;
    e.preventDefault();
    const back = state.sel;
    select(null);
    if (back && nodeEls.has(back) && state.view === 'map') nodeEls.get(back).focus({ preventScroll: true });
  };
  panel.addEventListener('keydown', onPanelKey);

  // ---------------------------------------------------------------- search
  const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
  const index = graph.nodes.map((n) => ({ id: n.id, n, title: norm(n.c.title), words: norm(`${n.c.short} ${n.id.replace(/-/g, ' ')} ${n.c.cite || ''} ${n.c.book || ''} ${n.c.section || ''}`), body: norm(`${n.c.statement} ${n.c.plain}`) }));
  let hits = [];
  let active = -1;
  function closeResults() {
    results.hidden = true;
    results.replaceChildren();
    search.setAttribute('aria-expanded', 'false');
    search.removeAttribute('aria-activedescendant');
    hits = [];
    active = -1;
  }
  function setActive(i) {
    active = hits.length ? (i + hits.length) % hits.length : -1;
    [...results.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === active)));
    if (active >= 0) { search.setAttribute('aria-activedescendant', results.children[active].id); results.children[active].scrollIntoView({ block: 'nearest' }); }
  }
  function pick(id) {
    const n = graph.byId.get(id);
    closeResults();
    if (!n) return;
    search.value = n.c.title;
    select(id, { fly: true });
    if (isPhone()) search.blur();
  }
  function runSearch() {
    const q = norm(search.value).trim();
    if (!q) { closeResults(); return; }
    const terms = q.split(/\s+/);
    const scored = [];
    for (const it of index) {
      let score = 0;
      for (const t of terms) {
        const s = it.title.startsWith(t) ? 8 : new RegExp(`(^|[^a-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(it.title) ? 6 : it.title.includes(t) ? 4 : it.words.includes(t) ? 3 : it.body.includes(t) ? 1 : 0;
        if (!s) { score = 0; break; }
        score += s;
      }
      if (score) scored.push({ it, score: score + (it.n.state === 'lit' ? 0.5 : 0) });
    }
    scored.sort((a, b) => b.score - a.score || a.it.n.index - b.it.n.index);
    hits = scored.slice(0, 7).map((s) => s.it);
    results.replaceChildren();
    if (!hits.length) results.append(h('li', { class: 'mm-result-none', role: 'option', 'aria-disabled': 'true', id: 'mindmap-result-none' }, 'No concept matches.'));
    hits.forEach((it, k) => {
      const li = h('li', { class: 'mm-result', role: 'option', id: `mindmap-result-${k}`, 'data-id': it.id, 'data-tone': toneOf(it.n.c), 'aria-selected': 'false' });
      li.append(titleEl('span', { class: 'mm-result-title' }, it.n.c.title), titleEl('span', { class: 'mm-result-short' }, it.n.c.short || ''), h('span', { class: 'mm-result-level' }, `L${it.n.c.level}`));
      li.addEventListener('pointerdown', (e) => e.preventDefault());          // keep focus in the field
      li.addEventListener('click', () => pick(it.id));
      results.append(li);
    });
    results.hidden = false;
    search.setAttribute('aria-expanded', 'true');
    setActive(hits.length ? 0 : -1);
  }
  search.addEventListener('input', runSearch);
  search.addEventListener('focus', () => { if (search.value.trim()) runSearch(); });
  search.addEventListener('blur', () => setTimeout(closeResults, 120));
  search.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (results.hidden) runSearch(); else setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (results.hidden) runSearch(); if (hits.length) pick(hits[Math.max(0, active)].id); }
    else if (e.key === 'Escape' && !results.hidden) { e.preventDefault(); e.stopPropagation(); closeResults(); }
  });

  // ---------------------------------------------------------------- tools: sheet filter, list view
  sheetBtn.addEventListener('click', () => {
    state.sheet = !state.sheet;
    sheetBtn.setAttribute('aria-pressed', String(state.sheet));
    svg.setAttribute('data-sheet', state.sheet ? 'on' : 'off');
    listHost.dataset.sheet = state.sheet ? 'on' : 'off';
    if (circles) paintSelection();
  });
  function buildList() {
    listHost.replaceChildren();
    for (const L of graph.levels) {
      const rows = graph.nodes.filter((n) => n.level === L.level);
      const ul = h('ul', { class: 'mm-list-items' });
      for (const n of rows) {
        const a = h('a', { class: 'mm-list-item', href: href(routeOf('concept', n.id)), 'data-concept': n.id, 'data-tone': toneOf(n.c), 'data-state': n.state, 'data-sheet': n.c.sheet ? 'true' : null });
        if (state.lens === 'motion') {
          const url = posters.cached(n.id);
          a.classList.add('has-poster');
          a.append(hasMoment(n.id) ? h('img', { class: 'mm-list-poster', alt: '', width: POSTER.w, height: POSTER.h, decoding: 'async', src: url || null }) : h('span', { class: 'mm-list-poster mm-list-poster-none' }));
        }
        const alg = state.lens === 'algebra' ? algebraOf(n.id) : null;
        if (alg) {
          a.setAttribute('data-alg', alg.link ? 'on' : 'none');
          const tv = toneVar(alg.family);
          if (tv) a.style.setProperty('--tone', tv);
        }
        a.append(titleEl('span', { class: 'mm-list-title' }, n.c.title), titleEl('span', { class: 'mm-list-short' }, alg ? (alg.family ? alg.family.name || alg.family.id : alg.link ? 'has an algebra link' : 'no algebra link yet') : n.c.short || ''));
        if (n.state === 'faded') a.append(h('span', { class: 'mm-list-tag' }, focus === 't2' ? 'Test 1 groundwork' : focus === 'rh' ? 'Not on the RH ladder' : 'Groundwork'));
        ul.append(h('li', null, a));
      }
      listHost.append(h('section', { class: 'mm-list-level', 'data-level': String(L.level) },
        h('h2', { class: 'mm-list-head' }, h('span', { class: 'kicker' }, `Level ${L.level}`), ` ${L.title}`, h('span', { class: 'mm-list-note' }, L.note || '')), ul));
    }
  }
  function setView(view, persist = true) {
    state.view = view === 'list' ? 'list' : view === 'circles' ? 'circles' : 'map';
    // The stage's own styles know two layouts: the list, and a picture. Circles is a picture.
    stage.dataset.view = state.view === 'list' ? 'list' : 'map';
    stage.dataset.picture = state.view;
    viewMap.setAttribute('aria-pressed', String(state.view === 'map'));
    viewList.setAttribute('aria-pressed', String(state.view === 'list'));
    viewCircles.setAttribute('aria-pressed', String(state.view === 'circles'));
    if (state.view === 'list' && !listHost.childElementCount) buildList();
    listHost.hidden = state.view !== 'list';
    frame.hidden = state.view !== 'map';
    zoom.hidden = state.view !== 'map';
    circlesHost.hidden = state.view !== 'circles';
    if (state.view === 'circles' && !circles) {
      circles = createCircles(circlesHost, {
        graph, toneOf, posters, reduced, lens: () => state.lens,
        // Only the phone sheet covers the picture; a docked panel has its own column.
        inset: (elx) => { const out = { l: 0, t: 0, r: 0, b: 0 }; if (panel.hidden || !isPhone()) return out; const fr = elx.getBoundingClientRect(); out.b = Math.max(0, Math.min(fr.height - 80, fr.bottom - panel.getBoundingClientRect().top)); return out; },
        onPick: (id) => select(id, { fly: true }),
        onClear: () => select(null),
        // What an expanded circle holds: the same details as the block below the map, drawn by the same code.
        content: (N) => {
          const host = h('div', { class: 'mm-panel mm-inmap' });
          if (N.data.t === 'level') {
            const L = N.data.L;
            host.append(h('p', { class: 'kicker' }, `Level ${L.level}`), h('h3', { class: 'mm-title' }, L.title),
              h('ul', { class: 'mm-level-list' }, graph.nodes.filter((n) => n.level === L.level).map((n) => h('li', null, h('button', { type: 'button', 'data-concept': n.id }, n.c.short || n.c.title)))));
          } else {
            safe(() => renderConcept(host, N.data.n, env));
            for (const x of host.querySelectorAll('[id]')) x.removeAttribute('id');
          }
          return { el: host, destroy() {} };
        },
        say: (t) => { status.textContent = t; },
      });
      circles.links(panel);
      requestAnimationFrame(() => safe(() => circles.arrive()));
    }
    paintSelection();
    if (state.view === 'circles') {
      const pair = state.pair ? pairs.find((p) => p.id === state.pair) : null;
      const tr = state.trace;
      requestAnimationFrame(() => safe(() => { circles.resize(); circles.fly(tr ? { path: tr.path, animate: false } : pair ? { members: pair.members.map((m) => m.id), animate: false } : { sel: state.sel, animate: false }); }));
    }
    placeLive();
    if (state.lens === 'motion') requestPosters();
    if (state.view === 'map' && state.lay) {
      // Coming from the list: the frame had no size while hidden, so set the view up now.
      requestAnimationFrame(() => safe(() => {
        vp.setContent(state.lay.width, state.lay.height);
        const p = state.sel ? state.lay.pos.get(state.sel) : null;
        if (state.trace && isPhone() && !panel.hidden) setSheet('peek', { reveal: false });
        if (showTrace(false)) { /* the chain is in view */ }
        else if (p) vp.centerOn(p.cx, p.cy, { k: Math.max(vp.get().k, isPhone() ? LOD_NEAR : 0.95), inset: insets() });
        else if (!state.viewed) firstView();
        state.viewed = true;
      }));
    } else if (state.sel) safe(() => scrollListTo(listHost.querySelector('[aria-current="true"]')));
    else if (!state.listed) {
      // First look at the list: start at the first level this focus is about (Test 2 starts above the groundwork).
      const first = graph.levels.find((L) => { const ns = graph.nodes.filter((n) => n.level === L.level); return focus === 'rh' ? ns.some((n) => n.rh) : ns.filter((n) => n.state === 'lit').length >= ns.length * 0.8; });
      if (first && first.level !== graph.levels[0].level) safe(() => scrollListTo(listHost.querySelector(`[data-level="${first.level}"]`), 'start'));
    }
    if (state.view === 'list') state.listed = true;
    if (persist) { try { ctx.store.set('mindmap.view', state.view, { persist: true }); } catch { /* storage blocked */ } }
  }
  viewMap.addEventListener('click', () => setView('map'));
  viewList.addEventListener('click', () => setView('list'));
  viewCircles.addEventListener('click', () => setView('circles'));
  levelSel.addEventListener('change', () => showLevel(Number(levelSel.value)));
  let listTick = 0;
  listHost.addEventListener('scroll', () => {
    if (listTick) return;
    listTick = requestAnimationFrame(() => {
      listTick = 0;
      const top = listHost.getBoundingClientRect().top + 40;
      let cur = null;
      for (const sec of listHost.children) { if (sec.getBoundingClientRect().top <= top) cur = sec.getAttribute('data-level'); else break; }
      if (cur !== null) levelSel.value = cur;
    });
  }, { passive: true });
  // The sheet filter sits in the bar on wide screens and in the strip above the map on phones.
  const placeTools = () => { if (!sheetCount) return; if (isPhone()) side.insertBefore(sheetBtn, pairsBtn.parentNode === side ? pairsBtn : null); else bar.append(sheetBtn); };
  placeTools();
  pairsBtn.addEventListener('click', () => {
    const open = pairRow.dataset.open !== 'true';
    pairRow.dataset.open = String(open);
    pairsBtn.setAttribute('aria-expanded', String(open));
    safe(sizeStage);
  });

  // The sheet: swipe the grip up or down, or tap anywhere on the peek, to open or shrink it.
  let gripY = null;
  let swiped = false;
  const onGripDown = (e) => { gripY = e.target instanceof Element && e.target.closest('.mm-panel-top') ? e.clientY : null; };
  const onGripUp = (e) => {
    if (gripY === null) return;
    const dy = e.clientY - gripY;
    gripY = null;
    if (Math.abs(dy) < 24) return;
    swiped = true;
    setTimeout(() => { swiped = false; }, 250);
    setSheet(dy < 0 ? 'open' : 'peek');
  };
  const onPanelClick = (e) => {
    if (swiped) { e.stopPropagation(); e.preventDefault(); return; }
    // The tap that picked a bubble can land on the sheet as it slides in under the finger. Swallow that click:
    // it was aimed at the map, not at the sheet's grip or a link.
    if (!isPhone() || panel.dataset.sheet !== 'peek') return;
    if (e.target instanceof Element && e.target.closest('button, a, select, summary')) return;
    setSheet('open');
  };
  panel.addEventListener('pointerdown', onGripDown);
  panel.addEventListener('pointerup', onGripUp);
  panel.addEventListener('click', onPanelClick, true);

  // ---------------------------------------------------------------- legend
  function buildLegend() {
    const tones = new Set(graph.nodes.map((n) => toneOf(n.c)));
    const name = { seam: 'Real-number rules you already own' };
    for (const t of ALL_THREADS) {
      const tone = TONE_OF_THREAD[t.id];
      const label = `${t.id} · ${String(t.title).split(/[:;]/)[0].trim()}`;
      name[tone] = name[tone] ? `${name[tone]}; ${label}` : label;
    }
    const swatches = h('ul', { class: 'mm-key' });
    for (const tone of TONE_ORDER) if (tones.has(tone)) swatches.append(h('li', null, h('span', { class: 'mm-key-swatch', 'data-tone': tone }), titleEl('span', null, name[tone] || tone)));
    const marks = h('ul', { class: 'mm-key' },
      h('li', null, h('span', { class: 'mm-key-box', 'data-kind': 'theorem' }), 'Thick border: a theorem'),
      h('li', null, h('span', { class: 'mm-key-box', 'data-kind': 'definition' }), 'Thin border: a definition'),
      h('li', null, h('span', { class: 'mm-key-box', 'data-kind': 'rule' }), 'Dashed border: a rule, fact or skill'),
      sheetCount ? h('li', null, h('span', { class: 'mm-key-box', 'data-kind': 'definition', 'data-sheet': 'true' }), 'Dark corner: on the professor’s sheet') : null,
      graph.nodes.some((n) => n.state === 'faded') ? h('li', null, h('span', { class: 'mm-key-box', 'data-kind': 'definition', 'data-state': 'faded' }), focus === 't2' ? 'Faint: Test 1 groundwork' : 'Faint: not used by the RH ladder') : null,
      pairs.length ? h('li', null, h('span', { class: 'mm-key-neq' }, '≠'), 'Easy to mix up with its partner') : null,
      h('li', null, h('span', { class: 'mm-key-line', 'data-chain': 'anc' }), 'Green lines: what the picked concept needs directly, or the chain you traced'),
      h('li', null, h('span', { class: 'mm-key-line', 'data-chain': 'desc' }), 'Purple lines: what it powers directly'));
    const how = h('div', { class: 'mm-how' });
    renderEmpty(how, env);
    how.append(h('p', { class: 'muted mm-keys-note' }, 'Drag to move. Pinch, scroll or use + and − to zoom. On a keyboard: arrow keys walk from concept to concept, Enter opens one, Esc closes it, 0 fits the map.'));
    const keys = h('div', { class: 'mm-keys' });
    if (state.lens === 'algebra') {
      const fams = algebraFamilies();
      const used = new Map();
      let none = 0;
      for (const n of graph.nodes) { const a = algebraOf(n.id); if (a.family) used.set(a.family.id, (used.get(a.family.id) || 0) + 1); else if (!a.link) none++; }
      const fl = h('ul', { class: 'mm-key mm-key-fams' });
      for (const f of fams) {
        const sw = h('span', { class: 'mm-key-swatch' });
        const tv = toneVar(f);
        if (tv) sw.style.setProperty('--tone', tv);
        fl.append(h('li', null, sw, h('span', null, titleEl('strong', null, f.name || f.id), used.get(f.id) ? ` · ${used.get(f.id)}` : '', f.blurb ? titleEl('span', { class: 'mm-key-blurb' }, ` ${f.blurb}`) : null)));
      }
      fl.append(h('li', null, h('span', { class: 'mm-key-box', 'data-alg': 'none' }), `Dotted and grey: no algebra link yet${none ? ` · ${none}` : ''}`));
      keys.append(h('h2', { class: 'kicker' }, 'Algebra lens: colour is the algebra family'), fams.length ? null : h('p', { class: 'muted' }, 'The algebra map has not named its families yet.'), fl);
    } else {
      if (state.lens === 'motion') keys.append(h('h2', { class: 'kicker' }, 'Motion lens'), h('p', { class: 'mm-lens-note' }, 'Each bubble shows one frame of its animation. Only one bubble plays at a time: the one you point at, reach with the keyboard, or pick. The panel plays the same moment with a time ruler.'));
      keys.append(h('h2', { class: 'kicker' }, `Colour is the story thread · ${lit} lit of ${graph.nodes.length}`), swatches);
    }
    keys.append(h('h2', { class: 'kicker' }, 'Marks'), marks);
    legend.replaceChildren(how, keys);
  }

  // ---------------------------------------------------------------- start
  // The stage fills what is left of the window under the bar, so the whole map frame is on screen without scrolling.
  function sizeStage() {
    const top = stage.getBoundingClientRect().top + (window.scrollY || 0);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    stage.style.height = `${Math.round(Math.max(21 * rem, Math.min(70 * rem, window.innerHeight - top - 0.75 * rem)))}px`;
    // An open sheet stops under the map's own controls, so search, Graph / List and zoom stay reachable.
    const under = main.getBoundingClientRect().top;
    stage.style.setProperty('--mm-sheet-max', `${Math.round(Math.max(window.innerHeight * 0.5, window.innerHeight - Math.max(0, under) - 6))}px`);
  }
  safe(sizeStage);
  const onResize = () => { safe(sizeStage); safe(placeTools); };
  window.addEventListener('resize', onResize);
  off.push(() => window.removeEventListener('resize', onResize));
  paintLens();
  draw();
  safe(buildLegend);
  // Phones start in the list (readable at once). Elsewhere the map opens as Circles, on the shared map engine; Graph
  // (the layered drawing) and List are one tap away. A stored choice wins.
  let storedView = null;
  try { storedView = ctx.store.get('mindmap.view', null); } catch { storedView = null; }
  if (storedView !== 'map' && storedView !== 'list' && storedView !== 'circles') storedView = isPhone() ? 'list' : 'circles';
  state.viewed = storedView === 'map';
  if (storedView !== 'map') setView(storedView, false);

  const mem = memory.get(focus);
  const sameFrame = mem && mem.perRow === state.perRow && (mem.lens || 'ideas') === state.lens && Math.abs(mem.w - vp.size().w) < 2 && Math.abs(mem.h - vp.size().h) < 2;
  if (sameFrame && !token) vp.set({ k: mem.k, x: mem.x, y: mem.y }); else firstView();
  if (token) {
    if (token.startsWith('vs-') && pairs.some((p) => p.id === token.slice(3))) compare(token.slice(3), { quiet: true });
    else if (token.includes('.')) {
      const bits = token.split('.');
      const opt = {};
      for (let i = 1; i + 1 < bits.length; i += 2) opt[bits[i]] = bits[i + 1];
      const path = opt.to ? tracePath(bits[0], opt.to, opt.via) || tracePath(bits[0], opt.to) : null;
      if (path && path.length > 1) {
        const main = (safe(() => graph.route(path[0], path[path.length - 1]), null) || {}).path || [];
        const isMain = main.length === path.length && main.every((x, i) => x === path[i]);
        state.trace = { path, via: !isMain && opt.via && (opt.via === 'shortest' || path[1] === opt.via) ? opt.via : null };
        select(opt.at && path.includes(opt.at) ? opt.at : path[0], { fly: true, quiet: true });
        // In the list the ladder is the answer, so the sheet opens; on the graph it stays at the peek so the chain shows.
        setSheet(state.view === 'map' ? 'peek' : 'open', { reveal: false });
        panel.scrollTop = 0;
        requestAnimationFrame(() => safe(() => showTrace(false)));
      } else if (get('concept', bits[0])) select(bits[0], { fly: true, quiet: true });
    } else if (get('concept', token)) select(token, { fly: true, quiet: true });
  }

  // Re-flow when the frame changes width enough to change the number of columns; keep the selection.
  let ro = null;
  let lastW = frame.clientWidth;
  let lastH = frame.clientHeight;
  try {
    ro = new ResizeObserver(() => {
      const w = frame.clientWidth;
      const hh = frame.clientHeight;
      if (!w || (Math.abs(w - lastW) < 2 && Math.abs(hh - lastH) < 2)) return;
      lastW = w;
      lastH = hh;
      const perRow = perRowFor(layoutWidth());
      if (perRow !== state.perRow) {
        draw();
        const p = state.sel ? state.lay.pos.get(state.sel) : null;
        if (showTrace(false)) { /* fitted */ } else if (p) vp.centerOn(p.cx, p.cy, { k: vp.get().k, inset: insets() }); else firstView();
      } else {
        // Same layout, new frame size (the panel docked or left): keep the picked concept in the free area.
        vp.setContent(state.lay.width, state.lay.height);
        const p = state.sel ? state.lay.pos.get(state.sel) : null;
        if (showTrace(true)) { /* the chain stays whole */ }
        else if (p) vp.centerOn(p.cx, p.cy, { k: Math.max(vp.get().k, isPhone() ? LOD_NEAR : 0.95), inset: insets(), animate: true });
        else vp.set(vp.get());
      }
    });
    ro.observe(frame);
  } catch { ro = null; }

  return () => {
    if (panelBlock) { safe(() => panelBlock.destroy()); panelBlock = null; }
    if (circles) { safe(() => circles.destroy()); circles = null; }
    if (ro) ro.disconnect();
    svg.removeEventListener('keydown', onKey);
    stage.removeEventListener('click', onLink);
    panel.removeEventListener('keydown', onPanelKey);
    panel.removeEventListener('pointerdown', onGripDown);
    panel.removeEventListener('pointerup', onGripUp);
    panel.removeEventListener('click', onPanelClick, true);
    for (const fn of off) { try { fn(); } catch { /* already gone */ } }
  };
}
