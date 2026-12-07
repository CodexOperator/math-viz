// js/mindmap/circles.js — the mind map drawn by the shared map engine (../map/engine.js): the "Circles" view.
// Owner: UI-C (mind-map). The station keeps its own panel, lenses, search, list and routes; this file only draws.
//
// The tree: the map -> its levels (racked like balls, level 0 at the bottom left, the big theorems on top) -> the
// concepts of a level, packed like the flower of life. A line runs from a concept to each concept that needs it. Far
// out, all the lines between two levels are one line with a count; zoom into a level and it fans out.
//
//   const view = createCircles(host, {
//     graph,                 from ./graph.js
//     toneOf(c),             the station's colour name for a concept ('cart', 'polar', ...)
//     lens(),                'ideas' | 'motion' | 'algebra'
//     posters,               createPosters() from ./lenses.js (the Motion lens shows a still on each concept)
//     reduced(), inset(el),  reduced motion; how much of `el` the panel covers, as { l, t, r, b }
//     onPick(id),            a concept was tapped
//     say(text),             a line for the status region
//   })
//   view.mark({ sel, anc, desc, path, members, sheet })   what is lit: the selection, what it needs (anc) and powers
//                          (desc) as Sets, a traced chain (ids, top first), the members of a contrast pair, the sheet filter
//   view.fly({ sel, path, members, level })               bring it into view
//   view.setLens()         the lens changed: colours and faces are rebuilt
//   view.resize() · view.destroy()
import { h, addStyle } from '../core/rich.js';
import { createMap } from '../map/engine.js';
import { mapControls } from '../map/controls.js';
import { stripPack } from '../map/pack.js';
import { throughLinks, arrive } from '../map/through.js';
import { hasMoment, algebraOf, toneVar } from './lenses.js';
import { KIND_WORD } from './panel.js';

const CSS = `
.mm-circles{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
.mm-circles[hidden]{display:none}
.mm-cframe{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.mm-cframe.is-dragging,.mm-cframe.is-moving{cursor:grabbing}
.mm-cframe:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.mm-cframe .mp-c.c-faded{stroke-opacity:.45;fill:color-mix(in srgb,var(--tone,var(--seam)) 6%,var(--surface))}
.mm-cframe .mp-c.c-sheet{stroke-width:3.2}
.mm-cframe .mp-c.c-none{stroke-dasharray:3 4}
.mm-cf{text-align:center;gap:3px}
.mm-cf b{display:block;font:650 13px/1.14 var(--font);max-width:104px;text-wrap:balance;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.mm-cf span{display:block;font:400 9.5px/1.15 var(--font);color:var(--text-muted);max-width:96px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mm-cf{width:112px}
.mm-cf img{display:block;width:84px;height:36px;border-radius:5px;object-fit:cover;background:var(--surface-2)}
.mm-cf i{display:none;position:absolute;left:50%;top:-4px;transform:translateX(-50%);min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:var(--text);color:var(--surface);font:700 13px/22px var(--font);font-style:normal}
.mm-cf[data-step] i{display:block}
.mm-cf.is-faded b{color:var(--text-muted)}
.mm-cf.is-brief span,.mm-cf.is-brief img{display:none}
.mm-cf.is-brief b{font-size:19px;max-width:112px;-webkit-line-clamp:4}
.mm-cl{width:230px;text-align:center;gap:6px}
.mm-cl small{display:block;font:700 15px/1 var(--font);letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)}
.mm-cl b{display:block;font:700 27px/1.08 var(--font-display);text-wrap:balance;max-width:216px}
.mm-cl span{display:block;font:500 17px/1 var(--font);color:var(--text-muted)}
.mm-cl.is-brief b,.mm-cl.is-brief span{display:none}
.mm-cl.is-brief small{font-size:60px;letter-spacing:0;color:var(--text)}
`;

export function createCircles(host, { graph, toneOf, lens, posters, reduced, inset, onPick, onClear = () => {}, content = null, say = () => {} }) {
  const off = addStyle('mindmap-circles', CSS);
  const frame = h('div', { class: 'mm-cframe', id: 'mindmap-circles-frame', tabindex: '0', role: 'application', 'aria-label': 'The concept map as circles. Drag to move, pinch or scroll to zoom. A level opens into its concepts as you zoom in. Tab moves through what is on screen, Enter opens it, 0 shows the whole map.' });
  host.append(frame);
  const levels = graph.levels.filter((L) => graph.nodes.some((n) => n.level === L.level));
  const inLevel = (level) => graph.nodes.filter((n) => n.level === level);
  const edges = graph.edges.map((e) => ({ from: e.from, to: e.to, kind: 'needs' }));
  const faces = new Map();
  let state = { sel: null, anc: new Set(), desc: new Set(), path: [], members: new Set(), sheet: false };
  let lvl = null;      // a level that was picked: it is expanded while no concept is
  // What is picked opens on the map itself (engine.js, map.expand): its circle grows and the related ones float round it.
  const sync = () => { if (state.sel || state.members.size) lvl = null; map.expand(state.sel && state.path.length < 2 && !state.members.size ? map.node(state.sel) || null : lvl); };
  let want = new Set();
  let asked = 0;
  // Posters arrive a few per frame; ask once for every concept whose face was built since the last time.
  const askPosters = () => {
    asked = 0;
    if (lens() !== 'motion' || !want.size) return;
    const ids = [...want];
    want = new Set();
    posters.request(ids, (id, url) => { const f = faces.get(id); const img = f ? f.querySelector('img') : null; if (img && img.getAttribute('src') !== url) img.setAttribute('src', url); });
  };
  function faceOf(N) {
    const d = N.data;
    let b;
    if (d.t === 'level') {
      const n = inLevel(d.L.level).length;
      b = h('button', { type: 'button', class: 'mm-cl', 'aria-label': `Level ${d.L.level}: ${d.L.title}. ${n} concepts.` }, h('small', null, `${d.L.level > 8 ? 'RH ' : ''}${d.L.level}`), h('b', null, d.L.title), h('span', null, `${n} concepts`));
      b.addEventListener('click', (ev) => { if (ev.detail === 0) map.flyNode(N, { fill: 0.9, inset: inset(frame) }); });
      return b;
    }
    const c = d.n.c;
    const L = lens();
    const alg = L === 'algebra' ? algebraOf(d.n.id) : null;
    const sub = L === 'algebra' ? (alg.family ? alg.family.name || alg.family.id : 'no algebra link yet') : c.short || '';
    const pic = L === 'motion' && hasMoment(d.n.id) ? h('img', { alt: '', src: posters.cached(d.n.id) || null }) : null;
    b = h('button', { type: 'button', class: `mm-cf${d.n.state === 'faded' ? ' is-faded' : ''}`, 'data-concept': d.n.id, 'aria-label': `${c.title}. ${KIND_WORD[c.kind] || c.kind}, level ${c.level}${c.sheet ? ', on the professor’s sheet' : ''}${d.n.state === 'faded' ? ', groundwork' : ''}. ${c.short || ''}` },
      h('i', { 'aria-hidden': 'true' }), pic, h('b', null, c.title), L === 'motion' && pic ? null : h('span', null, sub));
    b.addEventListener('click', (ev) => { if (ev.detail === 0) onPick(d.n.id); });
    faces.set(d.n.id, b);
    const at = state.path.indexOf(d.n.id);
    if (at >= 0) b.dataset.step = String(at + 1);
    if (pic) pic.addEventListener('load', () => map.touch(d.n.id));      // the map paints the face from what is laid out: read it again with the picture in
    if (pic && !pic.getAttribute('src')) { want.add(d.n.id); if (!asked) asked = requestAnimationFrame(askPosters); }
    return b;
  }
  const toneCss = (N) => {
    const d = N.data;
    if (d.t === 'level') return `--tone:${d.L.level > 8 ? 'var(--output)' : 'var(--border-strong)'}`;
    if (lens() === 'algebra') { const tv = toneVar(algebraOf(d.n.id).family); return `--tone:${tv || 'var(--text-muted)'}`; }
    return `--tone:var(--${toneOf(d.n.c)})`;
  };
  let controls = null;
  const small = () => { const s = map.frameSize(); return Math.min(s.w, s.h); };
  const insetNow = () => { const a = controls ? controls.inset() : { l: 0, t: 0, r: 0, b: 0 }; const b = inset(frame); return { l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) }; };
  const map = createMap({
    frame, root: { t: 'root' }, eager: 2, keep: 2,
    id: (d) => (d.t === 'root' ? 'root' : d.t === 'level' ? `L:${d.L.level}` : d.n.id),
    kids: (d) => (d.t === 'root' ? levels.map((L) => ({ t: 'level', L })) : d.t === 'level' ? inLevel(d.L.level).map((n) => ({ t: 'concept', n })) : []),
    edges, kinds: { needs: { tone: 'var(--text-muted)', dash: '' } },
    face: faceOf, faceR: (N) => (N.depth === 1 ? 126 : 61), briefAt: (N) => (N.depth === 1 ? 40 : 30),
    pill: (N) => (N.depth === 1 ? `${N.data.L.level} · ${N.data.L.title}` : ''),
    tone: toneCss,
    cls: (N) => (N.data.t !== 'concept' ? '' : `${N.data.n.state === 'faded' ? 'c-faded ' : ''}${N.data.n.c.sheet ? 'c-sheet ' : ''}${lens() === 'algebra' && !algebraOf(N.data.n.id).link ? 'c-none' : ''}`),
    // Levels are a ladder: racked in rows from the bottom up, so "higher" still means "later".
    arrange: (N, n) => (N.depth === 0 ? stripPack(n, n > 12 ? 5 : 4, { overlap: -0.16 }) : null),
    openAt: (N) => Math.max(26, 0.2 * small() * N.kidR),
    edgeLabel: (list) => { const d = h('div', null); if (list.length === 1) { const e = edges[list[0]]; d.textContent = `${graph.byId.get(e.to).c.title} needs ${graph.byId.get(e.from).c.title}`; } else d.textContent = `${list.length} links`; return d; },
    labelMax: 1,
    draggable: () => true,
    reduced, inset: insetNow, maxK: 30, storeKey: 'mv:mindmap-places', posKey: () => graph.focus || 'all',
    content,
    onNav: (N) => { if (N && N.data.t !== 'level') { onPick(N.data.n.id); return; } lvl = N || null; if (state.sel) onClear(); else sync(); },
    onTap: (N) => { if (N.data.t === 'level') { lvl = N; if (state.sel) onClear(); else sync(); } else onPick(N.data.n.id); },
    onEdge: (i) => onPick(edges[i].to),
    onBundle: (list, a, b) => { say(`${list.length} links between these two. Zoom in to see each one.`); map.flyBox([a, b], { fill: 0.86, inset: insetNow() }); },
    onShown: (depth) => { if (controls) controls.shown(depth); },
    onDrop: () => { if (controls) controls.tidy(); },
  });
  controls = mapControls(map, { levels: ['Levels', 'Concepts'], reduced, say, id: 'mindmap-circles' });
  host.append(controls.el);
  frame.addEventListener('keydown', (e) => {
    if (e.target !== frame) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') map.fitAll({ inset: insetNow(), animate: true });
    else if (e.key.startsWith('Arrow')) map.vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
    else return;
    e.preventDefault();
  });

  function mark(next) {
    state = { sel: next.sel || null, anc: next.anc || new Set(), desc: next.desc || new Set(), path: next.path || [], members: next.members || new Set(), sheet: !!next.sheet };
    const { sel, anc, desc, path, members, sheet } = state;
    const onPath = new Set(path);
    const lit = new Set();
    edges.forEach((e, i) => {
      if (path.length) { const k = path.indexOf(e.to); if (k >= 0 && path[k + 1] === e.from) lit.add(i); return; }
      if (!sel) return;
      if (((e.to === sel || anc.has(e.to)) && anc.has(e.from)) || ((e.from === sel || desc.has(e.from)) && desc.has(e.to))) lit.add(i);
    });
    const bright = (n) => (sheet ? !!n.c.sheet : true) && (members.size ? members.has(n.id) : sel ? n.id === sel || onPath.has(n.id) || anc.has(n.id) || desc.has(n.id) : true);
    const onLevels = new Set(graph.nodes.filter(bright).map((n) => n.level));
    map.mark({ any: !!(sel || members.size || sheet), isOn: (N) => (N.data.t === 'level' ? onLevels.has(N.data.L.level) : bright(N.data.n)), sel, ends: new Set([...members, ...onPath]), lit, edgeOn: () => !sel && !members.size });
    sync();
    for (const [id, f] of faces) { const at = path.indexOf(id); const was = f.dataset.step || ''; if (at >= 0) f.dataset.step = String(at + 1); else if (was) f.removeAttribute('data-step'); if ((f.dataset.step || '') !== was) map.touch(id); }
  }
  function fly({ sel = null, path = null, members = null, level = null, animate = true } = {}) {
    const ins = insetNow();
    const nodes = (ids) => ids.map((id) => map.node(id)).filter(Boolean);
    if (path && path.length > 1) map.flyBox(nodes(path), { fill: 0.86, inset: ins, animate });
    else if (members && members.length) map.flyBox(nodes(members), { fill: 0.8, inset: ins, animate, maxK: 80 / map.circleOf(map.node(members[0])).r });
    else if (sel && map.node(sel)) { /* the picked circle grows where the map is: no flight */ }
    else if (level != null && map.node(`L:${level}`)) map.flyNode(map.node(`L:${level}`), { fill: 0.9, inset: ins, animate });
    else map.fitAll({ inset: ins, animate });
  }
  let lastSize = '';
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const key = `${frame.clientWidth}x${frame.clientHeight}`;
    if (key === lastSize || !frame.clientWidth) return;
    lastSize = key;
    map.resize();
    fly({ sel: state.sel, path: state.path, members: [...state.members], animate: false });
  }) : null;
  if (ro) ro.observe(frame);

  let offThrough = null;
  return {
    mark, fly,
    // Links in `el` that lead to another map dive into the chosen concept first; a reader who flew in rises out.
    links(el) { if (offThrough) offThrough(); offThrough = throughLinks(el, map, { frame, here: 'mindmap', reduced, from: () => (state.sel && map.node(state.sel) ? map.node(state.sel) : null) }); },
    arrive() { return arrive(map, { reduced, frame }); },
    setLens() { faces.clear(); map.refresh(); mark(state); },
    resize() { map.resize(); },
    destroy() { if (ro) ro.disconnect(); if (offThrough) offThrough(); if (asked) cancelAnimationFrame(asked); controls.destroy(); map.destroy(); frame.remove(); if (typeof off === 'function') off(); },
  };
}
