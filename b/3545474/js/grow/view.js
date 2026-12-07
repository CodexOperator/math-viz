// js/grow/view.js — the picture of a grown map: discs, lines that end on disc borders, colour by direction, and the
// compass of directions around the chosen node. DOM only; all graph logic is in js/grow/engine.js.
//
//   createMapView(host, { engine, reduced, onSelect(id | null), onGrow(nodeId, axisId), onAxes(nodeId, axes), onMoved() })
//     -> { render(), select(id), selected(), fit(), focusNode(id), destroy() }
//
// Zoom decides what is drawn: a disc shows once it is a few pixels wide and fades in as it grows, so finer nodes
// appear when the reader zooms in. A pending request shows dashed, softly pulsing discs where its answers will land.
// Colour means direction: a node takes the hue of the compass angle it was grown along.
import { sv, h } from '../core/rich.js';
import { createViewport } from '../mindmap/viewport.js';

const W = 20000;            // the world is a W by W square with the seed at its centre
const C = W / 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rad = (d) => (d * Math.PI) / 180;

function wrap(title, per = 13, lines = 3) {
  const words = String(title).split(/\s+/);
  const out = [''];
  for (const w of words) {
    const cur = out[out.length - 1];
    if (!cur) out[out.length - 1] = w;
    else if ((cur + ' ' + w).length <= per) out[out.length - 1] = cur + ' ' + w;
    else out.push(w);
  }
  const cut = out.slice(0, lines).map((l) => (l.length > per + 2 ? l.slice(0, per + 1) + '…' : l));
  if (out.length > lines) cut[lines - 1] = cut[lines - 1].replace(/…?$/, '…');
  return cut;
}

export function createMapView(host, { engine, reduced = () => false, inset = () => ({ l: 0, t: 0, r: 0, b: 0 }), onSelect = () => {}, onGrow = () => {}, onAxes = () => {}, onMoved = () => {} }) {
  const gEdges = sv('g', { class: 'gw-edges' });
  const gGhosts = sv('g', { class: 'gw-ghosts' });
  const gNodes = sv('g', { class: 'gw-nodes' });
  const gSpokes = sv('g', { class: 'gw-spokes' });
  const layer = sv('g', { class: 'gw-layer' }, gEdges, gGhosts, gNodes, gSpokes);
  const svg = sv('svg', { class: 'gw-svg', tabindex: '0', role: 'group', 'aria-label': 'The grown map. Drag to move, scroll or pinch to zoom. Arrow keys move, plus and minus zoom. Tab reaches each node.' }, layer);
  const zoomIn = h('button', { type: 'button', class: 'gw-zbtn', 'aria-label': 'Zoom in' }, '+');
  const zoomOut = h('button', { type: 'button', class: 'gw-zbtn', 'aria-label': 'Zoom out' }, '−');
  const fitBtn = h('button', { type: 'button', class: 'gw-zbtn gw-zfit', 'aria-label': 'Show the whole map' }, 'Fit');
  const zoomBox = h('div', { class: 'gw-zoom' }, zoomIn, zoomOut, fitBtn);
  host.append(svg, zoomBox);

  const els = new Map();          // node id -> g
  let edgeEls = [];               // [{ el, a, b }]
  let selected = null;
  let view = { k: 1, x: 0, y: 0 };
  let lastK = 0;
  let dragAxes = null;            // the directions being turned, before they are saved
  let dead = false;
  let lastGesture = -1e9;
  const gesture = () => { lastGesture = performance.now(); };
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown']) svg.addEventListener(type, (e) => { if (type !== 'pointermove' || e.buttons || e.pointerType === 'touch') gesture(); }, { passive: true });

  const axesOf = (id) => (dragAxes && dragAxes.id === id ? dragAxes.axes : engine.effectiveAxes(id));
  const toWorld = (px, py) => ({ x: (px - view.x) / view.k - C, y: (py - view.y) / view.k - C });

  // ---- nodes
  function nodeEl(n) {
    const g = sv('g', { class: 'gw-node', 'data-node': n.id, tabindex: '0', role: 'button' });
    g.append(sv('circle', { class: 'gw-hit', r: n.r + 6 }), sv('circle', { class: 'gw-disc', r: n.r, 'vector-effect': 'non-scaling-stroke' }));
    g.append(sv('line', { class: 'gw-strike', x1: -n.r * 0.7, y1: n.r * 0.7, x2: n.r * 0.7, y2: -n.r * 0.7, 'vector-effect': 'non-scaling-stroke' }));
    g.append(sv('circle', { class: 'gw-mark', cx: n.r * 0.72, cy: -n.r * 0.72, r: n.r * 0.11, 'vector-effect': 'non-scaling-stroke' }));
    const text = sv('text', { class: 'gw-label', 'text-anchor': 'middle', 'font-size': (n.r * 0.25).toFixed(2) });
    g.append(text, sv('title', null, ''));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); select(n.id); }
    });
    return g;
  }
  function paintNode(g, n) {
    g.setAttribute('transform', `translate(${(n.x + C).toFixed(1)} ${(n.y + C).toFixed(1)})`);
    const by = n.provenance.by;
    g.setAttribute('class', ['gw-node', `is-${by}`, n.unverified ? 'is-unverified' : '', n.status === 'disputed' ? 'is-disputed' : '', n.id === selected ? 'is-selected' : '',
      n.hue == null ? 'is-plain' : '', g.classList.contains('is-new') ? 'is-new' : '', engine.pending().some((p) => p.nodeId === n.id && !p.ghosts.length) ? 'is-busy' : ''].filter(Boolean).join(' '));
    if (n.hue != null) g.style.setProperty('--hue', String(Math.round(n.hue)));
    const made = by === 'model' ? `Made by a language model${n.provenance.sample ? ' (sample)' : ''}. May be wrong.` : by === 'seed' ? 'The starting idea.' : 'Added by the reader.';
    g.setAttribute('aria-label', `${n.title}. ${made}${n.unverified ? ' Unverified idea.' : ''}${n.status === 'disputed' ? ' Marked as wrong.' : ''}`);
    g.lastChild.textContent = `${n.title} — ${made}`;
    const text = g.querySelector('.gw-label');
    if (text.dataset.t !== n.title) {
      text.dataset.t = n.title;
      const lines = wrap(n.title);
      const fs = n.r * 0.25;
      text.replaceChildren(...lines.map((line, i) => sv('tspan', { x: '0', y: ((i - (lines.length - 1) / 2) * fs * 1.18 + fs * 0.34).toFixed(2) }, line)));
    }
  }

  function edgeLine(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    if (d <= a.r + b.r) return null;                 // the discs touch: nothing to draw between them
    return { x1: a.x + ux * a.r + C, y1: a.y + uy * a.r + C, x2: b.x - ux * b.r + C, y2: b.y - uy * b.r + C };
  }

  function render() {
    if (dead) return;
    const g = engine.graph;
    const seen = new Set();
    for (const n of Object.values(g.nodes)) {
      seen.add(n.id);
      let el = els.get(n.id);
      if (!el) {
        el = nodeEl(n);
        if (els.size && !reduced()) { el.classList.add('is-new'); setTimeout(() => el.classList.remove('is-new'), 900); }
        els.set(n.id, el);
        gNodes.append(el);
      }
      paintNode(el, n);
    }
    for (const [id, el] of els) if (!seen.has(id)) { el.remove(); els.delete(id); }
    if (selected && !g.nodes[selected]) { selected = null; onSelect(null); }
    // edges: rebuilt each time, they are few
    edgeEls = [];
    const frag = [];
    for (const e of g.edges) {
      const a = g.nodes[e.from], b = g.nodes[e.to];
      if (!a || !b) continue;
      const p = edgeLine(a, b);
      if (!p) continue;
      const hueNode = e.kind === 'tree' ? b : e.kind === 'broader' ? a : null;
      const line = sv('line', { class: `gw-edge is-${e.kind}`, x1: p.x1.toFixed(1), y1: p.y1.toFixed(1), x2: p.x2.toFixed(1), y2: p.y2.toFixed(1), 'vector-effect': 'non-scaling-stroke' });
      if (hueNode && hueNode.hue != null) line.style.setProperty('--hue', String(Math.round(hueNode.hue))); else line.classList.add('is-plain');
      frag.push(line);
      const rec = { el: line, a, b, label: null };
      if (e.kind === 'cross' && e.rel) {
        const size = Math.min(a.r, b.r) * 0.2;
        rec.label = sv('text', { class: 'gw-rel', x: ((p.x1 + p.x2) / 2).toFixed(1), y: ((p.y1 + p.y2) / 2 - size * 0.5).toFixed(1), 'text-anchor': 'middle', 'font-size': size.toFixed(2) }, e.rel.length > 28 ? e.rel.slice(0, 27) + '…' : e.rel);
        frag.push(rec.label);
      }
      edgeEls.push(rec);
    }
    gEdges.replaceChildren(...frag);
    // ghosts: where the answers of a pending request will land
    const ghosts = [];
    for (const p of engine.pending()) {
      const from = g.nodes[p.nodeId];
      for (const s of p.ghosts) {
        if (from) { const l = edgeLine(from, s); if (l) ghosts.push(sv('line', { class: 'gw-ghost-line', x1: l.x1.toFixed(1), y1: l.y1.toFixed(1), x2: l.x2.toFixed(1), y2: l.y2.toFixed(1), 'vector-effect': 'non-scaling-stroke' })); }
        ghosts.push(sv('circle', { class: 'gw-ghost', cx: (s.x + C).toFixed(1), cy: (s.y + C).toFixed(1), r: s.r.toFixed(1), 'vector-effect': 'non-scaling-stroke' }));
      }
    }
    gGhosts.replaceChildren(...ghosts);
    lod(true);
    spokes();
  }

  // ---- what the zoom shows
  function lod(force) {
    if (!force && Math.abs(view.k - lastK) < 1e-4) return;
    lastK = view.k;
    const g = engine.graph;
    const vis = (n) => clamp((n.r * view.k - 6) / 7, 0, 1);
    for (const [id, el] of els) {
      const n = g.nodes[id];
      if (!n) continue;
      const o = n.id === selected ? 1 : vis(n);
      el.style.opacity = o.toFixed(2);
      el.style.display = o <= 0 ? 'none' : '';
      el.classList.toggle('is-far', n.r * view.k < 19);
      if (o <= 0) el.setAttribute('tabindex', '-1'); else el.setAttribute('tabindex', '0');
    }
    for (const rec of edgeEls) {
      const o = Math.min(vis(rec.a), vis(rec.b));
      rec.el.style.opacity = (o * 0.9).toFixed(2);
      if (rec.label) rec.label.style.display = Math.min(rec.a.r, rec.b.r) * view.k * 0.2 >= 8 ? '' : 'none';
    }
  }

  // ---- the compass of directions around the chosen node
  function spokes() {
    const n = selected && engine.graph.nodes[selected];
    const had = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-spoke');
    if (!n || n.status === 'disputed') { gSpokes.replaceChildren(); return; }
    const k = view.k;
    const reach = n.r + 74 / k;
    const kids = engine.childrenOf(n.id);
    const out = [];
    for (const a of axesOf(n.id)) {
      const ux = Math.cos(rad(a.deg)), uy = Math.sin(rad(a.deg));
      const asked = engine.wasAsked(engine.expandKey(n.id, a));
      // Once a direction has grown, its knob moves out past the nodes it grew, so it never sits on top of them.
      let far = reach;
      if (asked) for (const c of kids) if (c.provenance.axis === a.label) far = Math.max(far, (c.x - n.x) * ux + (c.y - n.y) * uy + c.r + 30 / k);
      const hx = n.x + C + ux * far, hy = n.y + C + uy * far;
      const g = sv('g', { class: `gw-spoke${asked ? ' is-asked' : ''}`, 'data-spoke': a.id, tabindex: '0', role: 'slider', 'aria-orientation': 'horizontal', 'aria-valuemin': '0', 'aria-valuemax': '359', 'aria-valuenow': String(Math.round(a.deg)),
        'aria-valuetext': `${a.label}, ${Math.round(a.deg)} degrees`, 'aria-label': `Direction: ${a.label}. Enter grows the map this way. Left and right arrows turn the direction.` });
      g.style.setProperty('--hue', String(Math.round(a.deg)));
      const from = far > reach ? far - 26 / k : n.r;      // a grown direction keeps only a short stub, clear of its nodes
      g.append(sv('line', { class: 'gw-spoke-line', x1: (n.x + C + ux * from).toFixed(1), y1: (n.y + C + uy * from).toFixed(1), x2: hx.toFixed(1), y2: hy.toFixed(1), 'vector-effect': 'non-scaling-stroke' }));
      g.append(sv('circle', { class: 'gw-spoke-hit', cx: hx.toFixed(1), cy: hy.toFixed(1), r: (23 / k).toFixed(2) }));
      g.append(sv('circle', { class: 'gw-spoke-knob', cx: hx.toFixed(1), cy: hy.toFixed(1), r: (13 / k).toFixed(2), 'vector-effect': 'non-scaling-stroke' }));
      g.append(sv('text', { class: 'gw-spoke-plus', x: hx.toFixed(1), y: (hy + 5 / k).toFixed(1), 'text-anchor': 'middle', 'font-size': (17 / k).toFixed(2) }, asked ? '✓' : '+'));
      const side = ux > 0.35 ? 'start' : ux < -0.35 ? 'end' : 'middle';
      const lx = hx + (side === 'start' ? 19 : side === 'end' ? -19 : 0) / k;
      const ly = hy + (side === 'middle' ? (uy > 0 ? 31 : -21) : 5) / k;
      g.append(sv('text', { class: 'gw-spoke-label', x: lx.toFixed(1), y: ly.toFixed(1), 'text-anchor': side, 'font-size': (13.5 / k).toFixed(2) }, a.label.length > 26 ? a.label.slice(0, 25) + '…' : a.label));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onGrow(n.id, a.id); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault(); e.stopPropagation();
          const axes = axesOf(n.id).map((x) => ({ ...x, deg: x.id === a.id ? (x.deg + (e.key === 'ArrowRight' ? 10 : 350)) % 360 : x.deg }));
          onAxes(n.id, axes);
        }
      });
      out.push(g);
    }
    gSpokes.replaceChildren(...out);
    if (had) { const again = gSpokes.querySelector(`[data-spoke="${had}"]`); if (again) again.focus(); }
  }

  // ---- pointer: tap, drag a node, turn a direction
  const closest = (t, sel) => (t && t.closest ? t.closest(sel) : null);
  const vp = createViewport(svg, layer, {
    reduced, maxK: 14, deep: true,
    onChange(v) {
      view = v;
      lod(false);
      spokes();
      // Only the reader's own movement may ask for growth: a fit or a jump made by the page never does.
      if (performance.now() - lastGesture > 1500) return;
      const s = vp.size();
      const i = inset();
      const w = Math.max(40, s.w - i.l - i.r), hh = Math.max(40, s.h - i.t - i.b);       // the part of the picture not covered by the sheet
      engine.onView({ k: v.k, cx: (i.l + w / 2 - v.x) / v.k - C, cy: (i.t + hh / 2 - v.y) / v.k - C, w, h: hh });
    },
    onTap(target) {
      const spoke = closest(target, '[data-spoke]');
      if (spoke && selected) { onGrow(selected, spoke.getAttribute('data-spoke')); return; }
      const nodeG = closest(target, '[data-node]');
      select(nodeG ? nodeG.getAttribute('data-node') : null);
    },
    onGrab(target, e) {
      const spoke = closest(target, '[data-spoke]');
      const rect = svg.getBoundingClientRect();
      if (spoke && selected) {
        const n = engine.graph.nodes[selected];
        const id = spoke.getAttribute('data-spoke');
        const start = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        dragAxes = { id: n.id, axes: engine.effectiveAxes(n.id).map((a) => ({ ...a })) };
        return {
          move(dx, dy) {
            const p = toWorld(start.x + dx, start.y + dy);
            const deg = ((Math.atan2(p.y - n.y, p.x - n.x) * 180) / Math.PI + 360) % 360;
            const a = dragAxes.axes.find((x) => x.id === id);
            if (a) a.deg = Math.round(deg);
            spokes();
          },
          end() { const axes = dragAxes.axes; dragAxes = null; onAxes(n.id, axes); },
        };
      }
      const nodeG = closest(target, '[data-node]');
      if (nodeG) {
        const n = engine.graph.nodes[nodeG.getAttribute('data-node')];
        if (!n) return null;
        const x0 = n.x, y0 = n.y;
        return {
          move(dx, dy) { engine.moveNode(n.id, x0 + dx / view.k, y0 + dy / view.k); render(); },
          end() { onMoved(); },
        };
      }
      return null;
    },
  });
  vp.setContent(W, W);
  vp.centerOn(C, C, { k: 1 });

  function select(id) {
    const next = id && engine.graph.nodes[id] ? id : null;
    if (next === selected) { if (next) onSelect(next); return; }
    selected = next;
    for (const [nid, el] of els) el.classList.toggle('is-selected', nid === selected);
    lod(true);
    spokes();
    onSelect(selected);
  }
  function fit({ animate = true } = {}) {
    const nodes = Object.values(engine.graph.nodes);
    if (!nodes.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of nodes) { x0 = Math.min(x0, n.x - n.r); y0 = Math.min(y0, n.y - n.r); x1 = Math.max(x1, n.x + n.r); y1 = Math.max(y1, n.y + n.r); }
    const px = 250, py = 130;       // room for the compass and its labels
    vp.fit({ x: x0 + C - px, y: y0 + C - py, w: x1 - x0 + 2 * px, h: y1 - y0 + 2 * py }, { maxK: 1.6, animate, pad: 8, inset: inset() });
  }

  const onKey = (e) => {
    if (e.target !== svg) return;
    const step = 70;
    if (e.key === 'ArrowLeft') vp.panBy(step, 0);
    else if (e.key === 'ArrowRight') vp.panBy(-step, 0);
    else if (e.key === 'ArrowUp') vp.panBy(0, step);
    else if (e.key === 'ArrowDown') vp.panBy(0, -step);
    else if (e.key === '+' || e.key === '=') vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') vp.zoomBy(1 / 1.35);
    else if (e.key === '0') fit();
    else if (e.key === 'Escape') select(null);
    else return;
    e.preventDefault();
  };
  svg.addEventListener('keydown', onKey);
  zoomIn.addEventListener('click', () => { gesture(); vp.zoomBy(1.5); });
  zoomOut.addEventListener('click', () => { gesture(); vp.zoomBy(1 / 1.5); });
  fitBtn.addEventListener('click', () => fit());
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!dead) vp.setContent(W, W); }) : null;
  if (ro) ro.observe(svg);

  return {
    render, select, fit,
    selected: () => selected,
    viewport: vp,
    focusNode(id, k) { const n = engine.graph.nodes[id]; if (n) vp.centerOn(n.x + C, n.y + C, { k: k || Math.max(view.k, 0.9), animate: true, inset: inset() }); },
    destroy() { dead = true; if (ro) ro.disconnect(); vp.destroy(); svg.remove(); zoomBox.remove(); },
  };
}

export const VIEW_CSS = `
.gw-svg{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;background:var(--bg)}
.gw-svg.is-dragging{cursor:grabbing}
.gw-svg:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.gw-node{cursor:pointer;transition:opacity .25s}
.gw-node:focus{outline:none}
.gw-node:focus-visible .gw-disc{stroke:var(--focus);stroke-width:4px}
.gw-hit{fill:transparent}
.gw-disc{fill:color-mix(in srgb,hsl(var(--hue,220) 62% 52%) 20%,var(--surface));stroke:hsl(var(--hue,220) 58% var(--gw-l));stroke-width:2px}
.gw-node.is-plain .gw-disc{fill:var(--surface);stroke:var(--accent);stroke-width:2.5px}
.gw-node.is-seed .gw-disc{stroke-width:3.5px}
.gw-node.is-unverified .gw-disc{stroke-dasharray:6 4}
.gw-node.is-selected .gw-disc{stroke-width:4.5px;fill:color-mix(in srgb,hsl(var(--hue,220) 62% 52%) 34%,var(--surface))}
.gw-strike{display:none;stroke:var(--danger);stroke-width:2.5px}
.gw-node.is-disputed .gw-strike{display:block}
.gw-node.is-disputed .gw-disc{stroke:var(--danger);fill:color-mix(in srgb,var(--danger) 10%,var(--surface))}
.gw-node.is-disputed .gw-label{fill:var(--text-muted)}
.gw-mark{display:none;fill:var(--surface);stroke:var(--text);stroke-width:1.5px}
.gw-node.is-model .gw-mark{display:block}
.gw-label{fill:var(--text);font-family:var(--font);font-weight:600;pointer-events:none}
.gw-node.is-far .gw-label,.gw-node.is-far .gw-mark{display:none}
.gw-node.is-busy .gw-disc{animation:gw-pulse 1.4s ease-in-out infinite}
.gw-node.is-new{animation:gw-in .8s ease-out}
.gw-edge{stroke:hsl(var(--hue,220) 50% var(--gw-l));stroke-width:1.6px;fill:none}
.gw-edge.is-plain{stroke:var(--border-strong)}
.gw-edge.is-cross{stroke:var(--text-muted);stroke-dasharray:5 5}
.gw-edge.is-broader{stroke-dasharray:1 5;stroke-width:2.5px;stroke-linecap:round}
.gw-rel{fill:var(--text-muted);font-family:var(--font);font-style:italic;pointer-events:none;paint-order:stroke;stroke:var(--bg);stroke-width:3px}
.gw-ghost{fill:color-mix(in srgb,var(--text-muted) 8%,transparent);stroke:var(--text-muted);stroke-width:1.5px;stroke-dasharray:5 5;animation:gw-pulse 1.4s ease-in-out infinite}
.gw-ghost-line{stroke:var(--text-muted);stroke-width:1.2px;stroke-dasharray:3 5;opacity:.6}
.gw-spoke{cursor:pointer}
.gw-spoke:focus{outline:none}
.gw-spoke-line{stroke:hsl(var(--hue) 58% var(--gw-l));stroke-width:2.5px;stroke-linecap:round}
.gw-spoke-hit{fill:transparent}
.gw-spoke-knob{fill:hsl(var(--hue) 58% var(--gw-l));stroke:var(--surface);stroke-width:2px}
.gw-spoke:focus-visible .gw-spoke-knob{stroke:var(--focus);stroke-width:4px}
.gw-spoke-plus{fill:var(--bg);font-family:var(--font);font-weight:700;pointer-events:none}
.gw-spoke-label{fill:var(--text);font-family:var(--font);font-weight:600;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round;pointer-events:none}
.gw-zoom{position:absolute;top:.5rem;right:.5rem;display:flex;flex-direction:column;gap:.3rem;z-index:2}
.gw-zbtn{width:var(--tap);height:var(--tap);border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:700 1.15rem/1 var(--font);cursor:pointer}
.gw-zfit{font-size:.8rem}
@keyframes gw-pulse{0%,100%{opacity:.35}50%{opacity:.95}}
@keyframes gw-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.gw-ghost,.gw-node.is-busy .gw-disc,.gw-node.is-new{animation:none}.gw-node{transition:none}}
`;
