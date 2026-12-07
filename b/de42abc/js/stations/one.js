// js/stations/one.js — station "One Map": every course item on one map, in four layers, sorted any of five ways.
// Data: ../one/items.js (one list of items, one list of relations, the projections). Drawing: ../map/engine.js.
//
// The picture. Four layers share one space: Ideas (definitions, theorems, rules), Moves (tricks, procedures, proof
// formats), Forms (algebra forms) and Practice (review sets, homework, examples, practice). Flat, they lie side by side;
// in 3D they are planes stacked over one another, with lines rising between them. A layer holds groups and a group
// holds items. The projection chips choose the groups: by topic, kind, source, algebraic family, or by what uses what.
// The layer chips show, hide or solo a layer. Either change moves the same circles to new places (map.reproject).
// A Flat / Layered switch puts everything in one layer instead: the same groups, each holding items of every kind.
// A picked item opens inside its own circle, and its column through the layers lights up: what it uses, what uses it.
// The same details are repeated in a block below the map.
// A problem, a procedure or a proof format can be walked through on the map: each of its steps opens the idea or move
// it uses, with the step's own words, its algebra and its moving picture where the data has them. A small transport
// in the corner of the map steps along; so do the arrow keys. Tapping a lit line starts at the step that uses it.
//
// Routes: #<focus>/one · one-<projection> · one-<projection>~<layer letters> · one-<projection>.<item id>[.<step>]
// (see encodeToken in ../one/items.js). The site's focus (Test 1, Test 2, whole class) decides which items are shown.
import { h, addStyle, plainOf, safe } from '../core/rich.js';
import { tex } from '../core/katex.js';
import { createMap } from '../map/engine.js';
import { mapControls } from '../map/controls.js';
import { hexPack, sizedPack } from '../map/pack.js';
import { oneContent, onePathContent } from '../map/content.js';
import { renderContent } from '../map/content-view.js';
import { ladder, problemRungs } from '../core/reveal.js';
import { ensureData, routeOf } from '../data/index.js';
import { MOMENTS } from '../data/moments.js';
import { buildOne, LAYERS, ALL_LAYER, PROJECTIONS, KIND_WORD, projById, treeOf, pathOf, inFocusItem, encodeToken, decodeToken } from '../one/items.js';

const PHONE = '(max-width: 47.99rem)';
const CSS = `
.one-root{display:grid;gap:.8rem;min-width:0}
.one-root .station-lede{max-width:66ch;margin:0}
.one-root .station-header h1{margin-bottom:.3rem}
.one-note{margin:0;max-width:70ch;font-size:.92rem;color:var(--text-muted)}
.one-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .5rem}
.one-bar-name{font:700 .7rem/1 var(--font);letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted);margin-right:.1rem}
.one-bar .chip{min-height:var(--tap)}
.one-layer{--tone:var(--border-strong)}
.one-layer i{display:inline-block;width:.7rem;height:.7rem;margin-right:.4rem;border-radius:50%;background:var(--tone);vertical-align:-.02rem}
.one-layer[aria-pressed="false"]{opacity:.6}
.one-layer[aria-pressed="false"] i{background:none;box-shadow:inset 0 0 0 2px var(--tone)}
.one-search{position:relative;flex:1 1 14rem;min-width:min(100%,12rem);max-width:24rem}
.one-search input{width:100%;min-height:var(--tap);padding:.35rem .9rem;border:1.5px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:inherit}
.one-results{position:absolute;z-index:40;left:0;right:0;top:calc(100% + 4px);margin:0;padding:.25rem;list-style:none;max-height:20rem;overflow:auto;background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius);box-shadow:var(--shadow)}
.one-results[hidden]{display:none}
.one-results li{display:flex;align-items:center;gap:.55rem;min-height:var(--tap);padding:.3rem .6rem;border-radius:var(--radius-sm);cursor:pointer}
.one-results li[aria-selected="true"],.one-results li:hover{background:var(--surface-2)}
.one-results li i{flex:none;width:.7rem;height:.7rem;border-radius:50%;background:var(--tone)}
.one-results small{margin-left:auto;color:var(--text-muted);white-space:nowrap;font-size:.76rem}
.one-wrap{position:relative;height:clamp(27rem,80vh,54rem);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;background:var(--bg)}
.one-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.one-frame.is-dragging,.one-frame.is-moving{cursor:grabbing}
.one-frame:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.one-frame .mp-c.d1{stroke-width:2.4}
.one-frame .mp-c.k-review{stroke-width:3.4;fill:color-mix(in srgb,var(--tone) 30%,var(--surface))}
.one-frame .mp-c.k-practice{stroke-dasharray:4 4}
.one-frame .mp-c.k-theorem{fill:color-mix(in srgb,var(--tone) 28%,var(--surface))}
.one-frame .mp-c.k-definition{fill:var(--surface)}
.one-frame .mp-c.k-trick{stroke-width:3}
.one-frame .mp-c.k-proof{stroke-dasharray:8 4}
.one-f{gap:4px;text-align:center}
.one-f b{display:block;font:700 28px/1.08 var(--font-display);max-width:270px;text-wrap:balance}
.one-f span{display:block;font:500 18px/1.15 var(--font);color:var(--text-muted)}
.one-f-layer{width:292px}
.one-f-layer.is-brief span{display:none}
.one-f-group{width:178px}
.one-f-group b{font-size:20px;max-width:170px}
.one-f-group span{font-size:13.5px}
.one-f-group.is-brief span{display:none}
.one-f-group.is-brief b{font-size:25px}
.one-f-item{width:112px;gap:2px}
.one-f-item .one-tag{font:700 8.6px/1 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--tone)}
.one-f-item b{font:600 12.2px/1.14 var(--font);max-width:104px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.one-f-item .one-tex{font-size:13px;max-width:104px;overflow:hidden}
.one-f-item .one-mark{display:none;font:700 44px/1 var(--font-display);color:var(--tone)}
.one-f-item.is-brief b,.one-f-item.is-brief .one-tag,.one-f-item.is-brief .one-tex{display:none}
.one-f-item.is-brief .one-mark{display:block}
.one-under{display:grid;gap:.7rem;min-width:0}
.one-under h2{margin:0;font:700 1.15rem/1.2 var(--font-display)}
.one-under h3{margin:0;font-size:.98rem}
.one-groups{display:flex;flex-wrap:wrap;gap:.35rem;margin:0;padding:0;list-style:none}
.one-group{display:inline-flex;align-items:center;gap:.4rem;min-height:var(--tap);padding:.2rem .7rem;border:1.5px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:inherit;font-size:.9rem;cursor:pointer}
.one-group:hover{background:var(--surface-2)}
.one-group i{width:.65rem;height:.65rem;border-radius:50%;background:var(--tone)}
.one-group small{color:var(--text-muted)}
.cv-ladder .ladder-controls{position:sticky;bottom:0}
.one-path{position:absolute;right:.6rem;bottom:.6rem;z-index:7;display:flex;align-items:center;gap:.3rem;padding:.25rem .35rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 94%,transparent);box-shadow:var(--shadow)}
.one-path[hidden]{display:none}
.one-path span{padding:0 .4rem;font:600 .82rem/1 var(--font);white-space:nowrap}
.one-path button{min-width:2.4rem;min-height:2.4rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer}
.one-path button:hover{background:var(--surface-2)}
.one-path button[disabled]{opacity:.4;cursor:default}
.one-steps{display:grid;gap:.3rem;margin:0;padding:0;list-style:none;counter-reset:s}
.one-step{display:grid;grid-template-columns:auto 1fr;gap:.1rem .6rem;width:100%;min-height:var(--tap);padding:.3rem .6rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.one-step[aria-current="step"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.one-step small{grid-column:2;color:var(--text-muted);font-size:.8rem}
@media (max-width:47.99rem){.one-path{bottom:.5rem;right:.5rem}.one-path button{min-width:var(--tap);min-height:var(--tap)}}
@media ${PHONE}{.one-wrap{height:min(84vh,42rem)}}
`;

const EDGE_KINDS = {
  needs: { tone: 'var(--text)', dash: '' }, uses: { tone: 'var(--text-muted)', dash: '' }, example: { tone: 'var(--input)', dash: '2 6' },
  form: { tone: 'var(--output)', dash: '9 6' }, op: { tone: 'var(--seam)', dash: '' },
};
const MARK = { definition: 'D', theorem: 'T', rule: 'R', fact: 'F', skill: 'S', concept: 'I', trick: 'tr', proc: 'pr', proof: 'pf', form: 'ƒ' };
const SRC_MARK = { review: '★', hw: 'hw', practice: 'p', lecture: 'ex', text: 'ex' };
const SRC_TAG = { review: 'Review', hw: 'Homework', practice: 'Practice', lecture: 'Lecture', text: 'Book' };

export async function mount(el, ctx = {}) {
  const removeStyle = addStyle('one-map', CSS);
  const href = ctx.href || ((r) => `#${r}`);
  const focus = ctx.focus || 'all';
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  const header = h('header', { class: 'station-header' },
    h('h1', null, 'One Map'),
    h('p', { class: 'station-lede' }, 'Everything in the course on one map: ideas, moves, forms and problems. Sort it another way and the same circles move to new places.'));
  const body = h('div', { class: 'one-under' }, h('p', { class: 'one-note' }, 'Loading the map…'));
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const root = h('div', { class: 'one-root' }, header, body, status);
  el.append(root);
  const say = (t) => { status.textContent = t; };

  let dead = false;
  let cleanupMap = () => {};
  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };
  const unmount = () => { dead = true; cleanupMap(); off.forEach((f) => f()); removeStyle(); root.remove(); };

  try { await ensureData('all'); } catch (err) {
    body.replaceChildren(h('p', { class: 'one-note' }, 'The map could not be loaded. Reload the page to try again.'));
    console.error('[one]', err);
    return unmount;
  }
  if (dead) return unmount;
  const one = buildOne();
  const shown = (it) => inFocusItem(it, focus);
  const mine = one.items.filter(shown);
  const edges = one.relations.map((r) => ({ from: r.from, to: r.to, kind: r.kind }));
  const edgesOf = new Map();
  edges.forEach((e, i) => { for (const id of [e.from, e.to]) { if (!edgesOf.has(id)) edgesOf.set(id, []); edgesOf.get(id).push(i); } });

  // ---- state and route
  const state = { proj: PROJECTIONS[0].id, layers: new Set(LAYERS.map((L) => L.id)), flat: false, open: null, solo: false, path: null };      // path: { owner, i, at } while a walk-through is on
  {
    const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
    const got = decodeToken(token, one);
    state.proj = got.proj;
    state.layers = new Set(got.layers);
    state.flat = got.flat;
    const it = got.open ? one.byId.get(got.open) : null;
    if (it && shown(it)) { state.open = it.id; state.layers.add(it.layer); }
    if (state.open && got.step > 0) { const P = pathOf(one, state.open); if (P && got.step <= P.steps.length) state.path = { owner: state.open, i: got.step - 1, at: null }; }
  }
  const paths = new Map();
  const pathFor = (id) => { if (!paths.has(id)) paths.set(id, pathOf(one, id)); return paths.get(id); };
  // The item a step is shown in: the one it stands on (or the end of the line that was tapped), if that is on show.
  const nodeOfStep = (P, st) => { const p = state.path; const id = p && p.owner === P.id && p.i === st.n - 1 && p.at ? p.at : st.at; return shown(one.byId.get(id)) ? id : P.id; };
  const routeNow = () => { const t = encodeToken({ proj: state.proj, layers: [...state.layers], flat: state.flat, open: state.open, step: state.path ? state.path.i + 1 : 0 }); return t ? `one-${t}` : 'one'; };
  const setRoute = () => {
    const want = href(routeNow());
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  };

  // ---- the tree the engine draws: the map -> layers -> groups -> items, for the projection and layers chosen now
  let tree = [];
  let groupOf = new Map();      // item id -> { L, g, i }
  const layerId = (L) => `L:${L.id}`;
  const groupId = (L, g) => `G:${L.id}:${state.proj}:${g.key}`;
  function retree() {
    tree = treeOf(one, state.proj, { focus, layers: [...state.layers], flat: state.flat });
    groupOf = new Map();
    for (const T of tree) for (const g of T.groups) g.items.forEach((it, i) => groupOf.set(it.id, { L: T.layer, g, i }));
  }
  retree();
  const kidsOf = (d) => (d.t === 'root' ? tree.map((T) => ({ t: 'layer', L: T.layer, groups: T.groups }))
    : d.t === 'layer' ? d.groups.map((g) => ({ t: 'group', L: d.L, g }))
      : d.t === 'group' ? d.g.items.map((it) => ({ t: 'item', it })) : []);
  const idOfData = (d) => (d.t === 'root' ? 'root' : d.t === 'layer' ? layerId(d.L) : d.t === 'group' ? groupId(d.L, d.g) : d.it.id);
  const layerOf = (it) => LAYERS.find((L) => L.id === it.layer);
  const toneOf = (it) => layerOf(it).tone;
  const kindWord = (it) => (it.kind === 'problem' ? `${SRC_TAG[(it.row.source || {}).kind] || 'Problem'}${it.sub === 'proof' ? ' · proof' : ''}` : KIND_WORD[it.sub] || KIND_WORD[it.kind]);

  // ---- faces
  function faceOf(N) {
    const d = N.data;
    let b;
    if (d.t === 'layer') {
      const n = d.groups.reduce((a, g) => a + g.items.length, 0);
      b = h('button', { type: 'button', class: 'one-f one-f-layer', 'aria-label': `${d.L.name}: ${n} items. ${d.L.blurb}` }, h('b', null, d.L.name), h('span', null, `${n} items`));
    } else if (d.t === 'group') {
      b = h('button', { type: 'button', class: 'one-f one-f-group', 'aria-label': `${d.g.name}, in ${d.L.name}: ${d.g.items.length} items` }, h('b', null, d.g.name), h('span', null, `${d.g.items.length} ${d.L === ALL_LAYER ? 'items' : d.L.name.toLowerCase()}`));
    } else {
      const it = d.it;
      const src = it.kind === 'problem' ? (it.row.source || {}).kind : '';
      const mark = it.kind === 'problem' ? SRC_MARK[src] || 'p' : MARK[it.sub] || MARK[it.kind] || '·';
      const name = it.kind === 'problem' ? plainOf(it.short || it.title) : plainOf(it.title);
      b = h('button', { type: 'button', class: 'one-f one-f-item', 'data-id': it.id, 'aria-label': `${kindWord(it)}: ${plainOf(it.title)}${it.kind === 'problem' && it.short ? `, ${plainOf(it.short)}` : ''}` },
        h('span', { class: 'one-mark', 'aria-hidden': 'true' }, mark), h('span', { class: 'one-tag' }, kindWord(it)));
      if (it.kind === 'form') { const t = h('span', { class: 'one-tex' }); safe(() => tex(t, it.row.tex, { display: false })); b.append(t); }
      b.append(h('b', null, name));
    }
    b.addEventListener('click', (ev) => { if (ev.detail === 0) tapNode(N); });      // the keyboard; pointers go through the map
    return b;
  }

  // ---- the page: chips, search, the map, the block below
  const projBtns = PROJECTIONS.map((p) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', title: p.hint, 'data-proj': p.id }, p.name);
    on(b, 'click', () => setProj(p.id));
    return b;
  });
  const layerBtns = LAYERS.map((L) => {
    const b = h('button', { type: 'button', class: 'chip one-layer', 'aria-pressed': 'true', title: `${L.blurb} Press to hide or show this layer.`, 'data-layer': L.id, style: `--tone:${L.tone}` }, h('i', { 'aria-hidden': 'true' }), L.name);
    on(b, 'click', () => toggleLayer(L.id));
    return b;
  });
  const modeBtns = [['layered', 'Layered', 'Four layers: ideas, moves, forms and practice, each sorted the same way.'], ['flat', 'Flat', 'One layer: each group holds its ideas, moves, forms and problems together.']].map(([id, name, title]) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', title, 'data-mode': id }, name);
    on(b, 'click', () => { const flat = id === 'flat'; if (flat === state.flat) return; state.flat = flat; regroup(flat ? 'Flat: every kind of item together in each group.' : 'Layered: ideas, moves, forms and practice apart.'); });
    return b;
  });
  const soloBtn = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', title: 'One layer at a time: pressing a layer shows only that one.' }, 'Solo');
  on(soloBtn, 'click', () => { state.solo = !state.solo; if (state.solo && state.layers.size > 1) { const keep = state.open ? one.byId.get(state.open).layer : [...state.layers][0]; setLayers([keep]); } else if (!state.solo) setLayers(LAYERS.map((L) => L.id)); paintChips(); });
  const input = h('input', { type: 'search', placeholder: 'Search every item', 'aria-label': 'Search every item on the map', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'one-results' });
  const resultsEl = h('ul', { class: 'one-results', id: 'one-results', role: 'listbox', hidden: true });
  const bar1 = h('div', { class: 'one-bar', role: 'group', 'aria-label': 'Sort the map' }, h('span', { class: 'one-bar-name' }, 'Sort'), projBtns, h('div', { class: 'one-search' }, input, resultsEl));
  const bar2 = h('div', { class: 'one-bar', role: 'group', 'aria-label': 'Layers' }, h('span', { class: 'one-bar-name' }, 'Layers'), modeBtns, layerBtns, soloBtn);
  const hint = h('p', { class: 'one-note' });
  const frame = h('div', { class: 'one-frame', id: 'one-frame', tabindex: '0', role: 'application', 'aria-label': 'One map of the whole course. Drag to move, pinch or scroll to zoom. Tab moves through what is on screen, Enter opens it, Escape steps back out, 0 shows the whole map.' });
  const pathPrev = h('button', { type: 'button', 'aria-label': 'Previous step', title: 'Previous step (←)' }, '←');
  const pathNext = h('button', { type: 'button', 'aria-label': 'Next step', title: 'Next step (→)' }, '→');
  const pathEnd = h('button', { type: 'button', 'aria-label': 'End the walk-through', title: 'End the walk-through (Esc)' }, '×');
  const pathLabel = h('span', null, '');
  const pathBar = h('div', { class: 'one-path', role: 'group', 'aria-label': 'Walk-through', hidden: true }, pathPrev, pathLabel, pathNext, pathEnd);
  on(pathPrev, 'click', () => stepPath(-1));
  on(pathNext, 'click', () => stepPath(1));
  on(pathEnd, 'click', () => endPath());
  const wrapEl = h('div', { class: 'one-wrap' }, frame, pathBar);
  const under = h('section', { class: 'one-under', 'aria-label': 'Details' });
  body.replaceChildren(bar1, bar2, hint, wrapEl, under);

  // ---- search
  const index = mine.map((it) => ({ it, name: plainOf(`${it.title} ${it.short}`).toLowerCase(), text: plainOf(`${it.row.statement || ''} ${it.row.plain || ''} ${it.row.cue || ''} ${it.row.words || ''} ${it.row.id}`).toLowerCase() }));
  let hits = [];
  let cursor = -1;
  const closeResults = () => { resultsEl.hidden = true; input.setAttribute('aria-expanded', 'false'); cursor = -1; };
  const paintResults = () => {
    resultsEl.replaceChildren(...hits.map((it, i) => {
      const li = h('li', { role: 'option', id: `one-opt-${i}`, 'aria-selected': i === cursor ? 'true' : 'false', style: `--tone:${toneOf(it)}` }, h('i', { 'aria-hidden': 'true' }), h('span', null, plainOf(it.kind === 'problem' && it.short ? `${it.title}: ${it.short}` : it.title)), h('small', null, kindWord(it)));
      li.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(it); });
      return li;
    }));
    resultsEl.hidden = !hits.length;
    input.setAttribute('aria-expanded', hits.length ? 'true' : 'false');
    if (cursor >= 0) input.setAttribute('aria-activedescendant', `one-opt-${cursor}`); else input.removeAttribute('aria-activedescendant');
  };
  const pick = (it) => { input.value = ''; hits = []; closeResults(); open(it.id); };
  on(input, 'input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { hits = []; closeResults(); return; }
    const words = q.split(/\s+/);
    hits = index.map((x) => {
      let score = 0;
      for (const w of words) { if (x.name.includes(w)) score += x.name.startsWith(w) ? 6 : 4; else if (x.text.includes(w)) score += 1; else return null; }
      return { it: x.it, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 14).map((x) => x.it);
    cursor = hits.length ? 0 : -1;
    paintResults();
  });
  on(input, 'keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!hits.length) return; e.preventDefault(); cursor = (cursor + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; paintResults(); }
    else if (e.key === 'Enter' && hits[cursor]) { e.preventDefault(); pick(hits[cursor]); }
    else if (e.key === 'Escape') closeResults();
  });
  on(input, 'blur', () => setTimeout(closeResults, 120));

  // ---- what an open item holds (../map/content.js says what, ../map/content-view.js draws it)
  let ladderSeq = 0;
  const contentCtx = {
    byId: one.byId, uses: one.uses, usedBy: one.usedBy, shown, kindWord, toneOf,
    hasMoment: (ref) => !!MOMENTS[ref],
    pathLen: (it) => { const P = pathFor(it.id); return P ? P.steps.length : 0; },
    crumbs: (it) => { const w = groupOf.get(it.id); return w ? [{ id: layerId(w.L), text: w.L.name }, { id: groupId(w.L, w.g), text: w.g.name }] : []; },
    where: (it) => { const w = groupOf.get(it.id); return w ? `${w.i + 1} of ${w.g.items.length} in ${w.g.name}` : ''; },
    links: (it) => {
      const r = it.row;
      if (it.kind === 'concept') return [{ text: 'Open in the mind map', href: href(routeOf('concept', r.id)) }];
      if (it.kind === 'trick') return [{ text: 'Open on the Tricks page', href: href(routeOf('trick', r.id)) }];
      if (it.kind === 'proc') return [{ text: 'Open on the Procedures page', href: href(routeOf('proc', r.id)) }];
      if (it.kind === 'proof') return [{ text: 'Open in Proof Practice', href: href(routeOf('proof', r.id)) }];
      if (it.kind === 'form') return [{ text: 'Open in the Algebra Map', href: href(`algebra-${r.id}`) }];
      const own = routeOf('problem', r.id);
      return [{ text: 'Open in the Problem Bank', href: href(`bank-${r.id}`) }, ...(own && own !== `bank-${r.id}` ? [{ text: 'Open at its place', href: href(own) }] : [])];
    },
  };
  const contentEnv = {
    reduced,
    go: (id) => { if (id == null) { close(); return; } if (String(id).startsWith('path:')) { startPath(String(id).slice(5), 0); return; } if (one.byId.has(id)) open(id); else { const N = map.node(id); close(); if (N) map.flyNode(N, { fill: 0.9, inset: inset() }); } },
    out: () => (state.path ? endPath() : close()),
    hop: (dir) => map.nav(dir > 0 ? 'next' : 'prev'),
    ladder: (id) => { const it = one.byId.get(`q-${id}`); return it ? ladder(problemRungs(it.row, ctx), { id: `one-lad-${++ladderSeq}` }).el : null; },
    mountMoment: (host, ref, opts) => import('../motion/index.js').then((m) => m.mountMoment(host, ref, opts)),
    mountMorph: (host, id, opts) => import('../morph/index.js').then((m) => m.mountMorph(host, id, opts)),
  };
  const pathCtx = (P) => ({ ...contentCtx, standsOn: (st) => nodeOfStep(P, st) });
  const stepDesc = () => { const P = pathFor(state.path.owner); return onePathContent(P, state.path.i, pathCtx(P)); };

  // ---- the map
  let controls = null;
  const inset = () => (controls ? controls.inset() : { l: 0, t: 0, r: 0, b: 0 });
  const weight = (n) => Math.sqrt(n + 1.5);
  const map = createMap({
    frame, root: { t: 'root' }, eager: 3,
    // Lines run from layer to layer, with a count. With one layer alone on show they run between its groups.
    edgeFloor: () => (tree.length > 1 ? 1 : 2),
    id: idOfData, kids: kidsOf,
    edges, kinds: EDGE_KINDS,
    face: faceOf, faceR: (N) => (N.depth === 1 ? 150 : N.depth === 2 ? 96 : 60), briefAt: (N) => (N.depth === 1 ? 38 : N.depth === 2 ? 30 : 31),
    pill: (N) => (N.depth === 1 ? N.data.L.name : N.depth === 2 && N.parent.kids.length > 1 ? N.data.g.name : ''),
    tone: (N) => `--tone:${N.depth === 2 && N.data.g.tone ? N.data.g.tone : N.depth === 3 ? toneOf(N.data.it) : N.data.L.tone}`,
    cls: (N) => { if (N.depth !== 3) return ''; const it = N.data.it; return it.kind === 'problem' ? `k-${(it.row.source || {}).kind === 'review' ? 'review' : (it.row.source || {}).kind === 'practice' ? 'practice' : 'problem'}` : `k-${it.sub}`; },
    // Layers: side by side when flat, each as big as what it holds; stacked planes in 3D, Ideas on top. Groups inside a
    // layer are sized by what they hold. Items lie flat in their group in both views, so a layer stays a plane.
    arrange: (N, n) => {
      if (N.depth === 0) {
        const flat = sizedPack(N.kids.map((K) => weight(K.data.groups.reduce((a, g) => a + g.items.length, 0))), { gap: 0.75 });
        // In 3D each plane is half as wide as the map and they stand well apart, so the stack reads as a stack.
        const gap = n > 1 ? Math.min(0.9, 2.1 / (n - 1)) : 0;
        return { ...flat, d3: { pts: N.kids.map((K, i) => ({ x: 0, y: 0, z: (i - (n - 1) / 2) * gap, r: n > 1 ? 0.5 : 1 })), R: 1 } };
      }
      if (N.depth === 1) return sizedPack(N.kids.map((K) => weight(K.data.g.items.length)), { gap: 0.1 });
      return hexPack(n, { overlap: 0.04 });
    },
    openAt: (N) => (N.depth === 1 ? 10 : 2.6),
    draggable: (N) => N.depth >= 1,
    reduced, inset, maxK: 60,
    content: (N, box) => {
      if (N.data.t !== 'item') return null;
      const P = state.path ? pathFor(state.path.owner) : null;
      const desc = P && nodeOfStep(P, P.steps[state.path.i]) === N.id ? stepDesc() : oneContent(N.data.it, contentCtx);
      return renderContent(desc, { ...contentEnv, mode: 'bubble', box, lazy: true });
    },
    onNav: (N, how) => { if (state.path) { if (how === 'out') endPath(); else stepPath(how === 'next' ? 1 : -1); } else if (N && N.data.t === 'item') open(N.data.it.id); else close(); },
    onTap: (N) => tapNode(N),
    // A line of the open item: the walk-through starts at the step that uses what is at its other end.
    onEdge: (i) => {
      const e = edges[i]; const o = state.open;
      if (!o || (e.from !== o && e.to !== o)) { open(e.from); return; }
      const other = e.from === o ? e.to : e.from;
      const P = pathFor(o);
      const k = P ? P.steps.findIndex((s) => s.at === other || s.rests.includes(other)) : -1;
      if (k >= 0) startPath(o, k, other); else open(other);
    },
    onBundle: (list, a, b) => { say(`${list.length} links between ${nameOf(a)} and ${nameOf(b)}. Open an item to see its own.`); map.flyBox([a, b], { fill: 0.86, inset: inset() }); },
    onShown: (depth) => { if (controls) controls.shown(depth); },
    onDrop: () => { if (controls) controls.tidy(); },
  });
  const nameOf = (N) => (N.data.t === 'layer' ? N.data.L.name : N.data.t === 'group' ? `${N.data.g.name} (${N.data.L.name})` : plainOf(N.data.it.title));
  controls = mapControls(map, { levels: ['Layers', 'Groups', 'Items'], reduced, say, id: 'one', onAll: () => { close(); map.fitAll({ inset: inset(), animate: true }); } });
  wrapEl.append(controls.el);

  function tapNode(N) {
    if (N.data.t === 'item') { if (state.open === N.data.it.id) close(); else open(N.data.it.id); return; }
    if (state.open) close();
    map.flyNode(N, { fill: 0.9, inset: inset() });
    say(`${nameOf(N)}.`);
  }
  // The column of an item: itself, what it uses and what uses it, in every layer; their lines are lit.
  function markSelection() {
    const owner = state.open;
    if (!owner) { map.mark({ any: false }); return; }
    const lit = new Set();
    let sel = owner;
    const near = new Set([owner]);
    if (state.path) {
      // A step of a walk-through: the item it stands on, what it rests on, and the lines from the item being walked.
      const P = pathFor(owner); const st = P.steps[state.path.i];
      sel = nodeOfStep(P, st);
      const want = new Set([sel, ...st.rests]);
      for (const id of want) if (groupOf.has(id)) near.add(id);
      for (const i of edgesOf.get(owner) || []) { const e = edges[i]; const o = e.from === owner ? e.to : e.from; if (want.has(o) && groupOf.has(o)) lit.add(i); }
    } else for (const i of edgesOf.get(sel) || []) { const e = edges[i]; const o = e.from === sel ? e.to : e.from; if (groupOf.has(o)) { lit.add(i); near.add(o); } }
    const onIds = new Set(near);
    for (const id of near) { const w = groupOf.get(id); if (w) { onIds.add(layerId(w.L)); onIds.add(groupId(w.L, w.g)); } }
    map.mark({ any: true, isOn: (N) => onIds.has(N.id), sel, lit, ends: near });
  }
  let underView = null;
  function paintUnder() {
    if (underView) { underView.destroy(); underView = null; }
    under.replaceChildren();
    const it = state.open ? one.byId.get(state.open) : null;
    if (it && state.path) {
      const P = pathFor(state.path.owner);
      underView = renderContent(stepDesc(), { ...contentEnv, mode: 'flow', wide: !matchMedia(PHONE).matches });
      under.append(h('h2', null, `Walking through: ${plainOf(it.kind === 'problem' && it.short ? it.short : it.title)}`), underView.el,
        h('h3', null, 'Every step'), h('ol', { class: 'one-steps' }, P.steps.map((st, i) => {
          const at = one.byId.get(nodeOfStep(P, st));
          const anim = (st.morph || st.lent.morph ? ['algebra'] : []).concat(st.moment || st.lent.moment ? ['picture'] : []);
          const b = h('button', { type: 'button', class: 'one-step', 'aria-current': i === state.path.i ? 'step' : null }, h('b', null, String(st.n)), h('span', null, plainOf(st.title === `Step ${st.n}` ? st.text.slice(0, 90) : st.title)),
            h('small', null, `${at.id === P.id ? 'On the item itself' : `On ${plainOf(at.title)}`}${anim.length ? ` · moving ${anim.join(' and ')}` : ''}`));
          b.addEventListener('click', () => { state.path = { owner: P.id, i, at: null }; showStep(); wrapEl.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); });
          return h('li', null, b);
        })));
      return;
    }
    if (it) {
      underView = renderContent(oneContent(it, contentCtx), { ...contentEnv, mode: 'flow', wide: !matchMedia(PHONE).matches });
      under.append(h('h2', null, 'The open item, again'), underView.el);
      return;
    }
    const proj = projById(state.proj);
    under.append(h('h2', null, `${proj.name}: the groups`));
    for (const T of tree) {
      under.append(h('h3', null, `${T.layer.name} (${T.groups.reduce((a, g) => a + g.items.length, 0)})`),
        h('ul', { class: 'one-groups' }, T.groups.map((g) => {
          const b = h('button', { type: 'button', class: 'one-group', style: `--tone:${g.tone || T.layer.tone}` }, h('i', { 'aria-hidden': 'true' }), g.name, h('small', null, String(g.items.length)));
          b.addEventListener('click', () => { const N = map.node(groupId(T.layer, g)); if (N) { map.flyNode(N, { fill: 0.9, inset: inset() }); wrapEl.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); } });
          return h('li', null, b);
        })));
    }
  }
  function paintChips() {
    projBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.proj === state.proj ? 'true' : 'false'));
    layerBtns.forEach((b) => b.setAttribute('aria-pressed', state.layers.has(b.dataset.layer) ? 'true' : 'false'));
    soloBtn.setAttribute('aria-pressed', state.solo ? 'true' : 'false');
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', (b.dataset.mode === 'flat') === state.flat ? 'true' : 'false'));
    paintPath();
    const n = tree.reduce((a, T) => a + T.groups.reduce((x, g) => x + g.items.length, 0), 0);
    hint.textContent = `${projById(state.proj).hint} ${n} items on show${n < one.items.length ? ` of ${one.items.length}` : ''}. ${state.flat || tree.length < 2 ? 'Lines between groups' : 'Lines between layers'} carry a count; open an item to see its own lines through the layers.`;
  }
  // The tree changed: the same circles travel to their new places, and what was open opens again when they arrive.
  let seq = 0;
  function regroup(sayWhat) {
    const mySeq = ++seq;
    retree();
    if (state.open && !groupOf.has(state.open)) { state.open = null; state.path = null; }
    map.reproject({ animate: !reduced(), done: () => { if (dead || mySeq !== seq) return; if (state.path) showStep(); else if (state.open) { map.expand(map.node(state.open) || null, { animate: !reduced() }); markSelection(); } } });
    map.mark({ any: false });
    paintChips(); paintUnder(); setRoute();
    if (sayWhat) say(sayWhat);
  }
  function setProj(id) {
    if (id === state.proj) return;
    state.proj = id;
    regroup(`Sorted ${projById(id).name.toLowerCase()}. The same items, in new groups.`);
  }
  function setLayers(list) {
    state.layers = new Set(list);
    regroup(`Layers on show: ${LAYERS.filter((L) => state.layers.has(L.id)).map((L) => L.name).join(', ')}.`);
  }
  function toggleLayer(id) {
    if (state.solo) { setLayers([id]); return; }
    const next = new Set(state.layers);
    if (next.has(id)) { if (next.size === 1) return; next.delete(id); } else next.add(id);
    setLayers(LAYERS.filter((L) => next.has(L.id)).map((L) => L.id));
  }
  function open(id) {
    const it = one.byId.get(id);
    if (!it || !shown(it)) return;
    const walked = !!state.path;
    state.path = null;
    if (walked) map.forget();
    state.open = id;
    if (!state.layers.has(it.layer)) { state.solo = false; setLayers(LAYERS.filter((L) => state.layers.has(L.id) || L.id === it.layer).map((L) => L.id)); return; }
    const N = map.node(id) || null;
    if (walked && N && map.expanded() === N) map.resize(); else map.expand(N);
    markSelection(); paintUnder(); paintPath(); setRoute();
    say(`${kindWord(it)}: ${plainOf(it.title)}. Its details are in the map and below it.`);
  }
  // ---- walk-throughs: the steps of the open item, one at a time, each inside the item it stands on
  function paintPath() {
    const p = state.path;
    pathBar.hidden = !p;
    if (!p) return;
    const P = pathFor(p.owner);
    pathLabel.textContent = `Step ${p.i + 1} of ${P.steps.length}`;
    pathPrev.disabled = p.i <= 0; pathNext.disabled = p.i >= P.steps.length - 1;
  }
  function showStep() {
    const P = pathFor(state.path.owner);
    const st = P.steps[state.path.i];
    const id = nodeOfStep(P, st);
    const it = one.byId.get(id);
    if (!groupOf.has(id)) { state.layers.add(it.layer); state.solo = false; retree(); map.reproject({ animate: false }); paintChips(); }
    map.forget();
    const N = map.node(id);
    if (map.expanded() === N) map.resize(); else map.expand(N);
    markSelection(); paintUnder(); paintPath(); setRoute();
    say(`Step ${st.n} of ${P.steps.length}: ${plainOf(st.title)}. ${id === P.id ? '' : `It stands on ${plainOf(it.title)}.`}`);
  }
  function startPath(owner, i, at = null) {
    const P = pathFor(owner);
    if (!P || !shown(one.byId.get(owner))) return;
    state.open = owner;
    state.path = { owner, i: Math.max(0, Math.min(P.steps.length - 1, i)), at };
    showStep();
  }
  function stepPath(d) {
    const p = state.path;
    if (!p) return;
    const P = pathFor(p.owner);
    const i = p.i + d;
    if (i < 0 || i >= P.steps.length) { say(i < 0 ? 'This is the first step.' : 'This is the last step.'); return; }
    state.path = { owner: p.owner, i, at: null };
    showStep();
  }
  function endPath() { if (state.path) open(state.path.owner); }
  function close() {
    if (!state.open) return;
    const N = map.node(state.open);
    if (state.path) map.forget();
    state.open = null; state.path = null;
    map.expand(null);
    markSelection(); paintUnder(); paintPath(); setRoute();
    try { if (N && N.face && N.face.parentNode) N.face.focus({ preventScroll: true }); else frame.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }

  on(frame, 'keydown', (e) => {
    if (e.target !== frame) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') { close(); map.fitAll({ inset: inset(), animate: true }); }
    else if (e.key.startsWith('Arrow') && !state.open) map.vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
    else return;
    e.preventDefault();
  });
  let lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const key = `${frame.clientWidth}x${frame.clientHeight}`;
    if (key === lastSize || dead) return;
    lastSize = key;
    map.resize();
    if (!state.open) map.fitAll({ inset: inset(), animate: false });
  }) : null;
  if (ro) ro.observe(frame);
  cleanupMap = () => { if (ro) ro.disconnect(); if (underView) underView.destroy(); controls.destroy(); map.destroy(); };

  map.fitAll({ inset: inset(), animate: false });
  paintChips();
  if (state.path) showStep();
  else if (state.open) map.expand(map.node(state.open) || null, { animate: false });
  markSelection();
  paintUnder();
  setRoute();
  return unmount;
}
