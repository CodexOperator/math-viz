// js/stations/frontier.js — station "The Wider Map": mathematics beyond the course, field by field, with the status
// of every statement. Owner: the atlas agent. Data: ../data/atlas/ (schema at the top of its index.js).
//
// One picture for all of it, drawn by the shared map engine (../map/engine.js): the map -> 17 fields -> the areas of a
// field -> its statements, as circles packed inside circles. Far out, the links between two fields are one line with
// a count; zoom into a field and the line fans out to the statements. Status is a shape AND a colour.
//   All fields     the whole map, and under it a card per field with one small mark per statement.
//   One field      the map flies to the field and opens it. A list of the field's gaps sits under the drawing.
//   What follows   from one statement, the chain of 'would-imply' / 'implies' links across every field, lit in place,
//                  with the chain listed step by step under the drawing.
// A side panel (a bottom sheet on a phone) gives the statement, the status note, the sources and the links.
//
// Routes: #<focus>/frontier · frontier-gaps · frontier-<field>[.gaps] · frontier-<node>[.gaps] · frontier-<node>.follow
import { h, sv, addStyle, rich, texBlock, plainOf } from '../core/rich.js';
import { createMap } from '../map/engine.js';
import { mapControls } from '../map/controls.js';
import { hexPack } from '../map/pack.js';
import { throughLinks, arrive } from '../map/through.js';
import { atlasContent } from '../map/content.js';
import { renderContent } from '../map/content-view.js';
import { graphLens } from '../map/lens.js';
import { FIELDS, STATUSES, GAP_STATUSES, RELS, fieldById, loadAll } from '../data/atlas/index.js';
import { CHECKED } from '../data/atlas/_h.js';
import { get as courseGet, routeOf } from '../data/index.js';

const PHONE = '(max-width: 47.99rem)';
const STATUS = new Map(STATUSES.map((s) => [s.id, s]));
const REL = new Map(RELS.map((r) => [r.id, r]));
const FOLLOW_RELS = new Set(['would-imply', 'implies', 'equivalent']);
const UNSETTLED = new Set(['conjecture', 'open', 'disputed', 'heuristic']);
const KIND_WORD = { definition: 'Definition', theorem: 'Theorem', conjecture: 'Conjecture', 'open-problem': 'Open problem', method: 'Method', framework: 'Framework', application: 'Application' };
const dateWords = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

const CSS = `
.fr-root{display:grid;gap:.8rem;min-width:0;--fr-s:58%;--fr-l:38%}
:root[data-theme="dark"] .fr-root{--fr-s:62%;--fr-l:72%}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .fr-root{--fr-s:62%;--fr-l:72%}}
.fr-root [data-hue]{--tone:hsl(var(--fr-h) var(--fr-s) var(--fr-l))}
.fr-root .station-lede{max-width:66ch;margin:0}
.fr-root .station-header h1{margin-bottom:.3rem}
.fr-body,.fr-view{display:grid;gap:.8rem;min-width:0}
.fr-note{margin:0;max-width:66ch;font-size:.92rem;color:var(--text-muted)}
.fr-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .6rem}
.fr-search{position:relative;flex:1 1 15rem;min-width:min(100%,12rem);max-width:26rem}
.fr-search input{width:100%;min-height:var(--tap);padding:.35rem .9rem;border:1.5px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:inherit}
.fr-results{position:absolute;z-index:40;left:0;right:0;top:calc(100% + 4px);margin:0;padding:.25rem;list-style:none;max-height:20rem;overflow:auto;background:var(--surface);border:1px solid var(--border-strong);border-radius:var(--radius);box-shadow:var(--shadow)}
.fr-results[hidden]{display:none}
.fr-results li{display:flex;align-items:center;gap:.55rem;min-height:var(--tap);padding:.3rem .6rem;border-radius:var(--radius-sm);cursor:pointer}
.fr-results li[aria-selected="true"],.fr-results li:hover{background:var(--surface-2)}
.fr-results small{margin-left:auto;color:var(--text-muted);white-space:nowrap;font-size:.76rem}
.fr-legend{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:.2rem .7rem}
.fr-legend summary{min-height:var(--tap);display:flex;align-items:center;gap:.5rem;cursor:pointer;font-weight:600}
.fr-legend-marks{display:inline-flex;flex-wrap:wrap;gap:.3rem;margin-left:.4rem}
.fr-legend[open] .fr-legend-marks{display:none}
.fr-legend-body{display:grid;gap:.55rem;padding:.2rem 0 .7rem}
.fr-legend-body p{margin:0;font-size:.9rem;color:var(--text-muted)}
.fr-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(15.5rem,1fr));gap:.4rem;margin:0;padding:0;list-style:none}
.fr-key{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:.1rem .6rem;width:100%;min-height:var(--tap);padding:.3rem .6rem;border:1.5px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.fr-key:hover{background:var(--surface-2)}
.fr-key[aria-pressed="true"]{border-color:var(--st);box-shadow:inset 0 0 0 1.5px var(--st);background:color-mix(in srgb,var(--st) 9%,var(--surface))}
.fr-key b{font-size:.93rem}
.fr-key span.fr-plain{grid-column:2;font-size:.82rem;color:var(--text-muted);line-height:1.25}
.fr-lines{display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;margin:0;padding:0;list-style:none;font-size:.86rem;color:var(--text-muted)}
.fr-lines li{display:inline-flex;align-items:center;gap:.45rem}
.fr-lines svg{width:2.6rem;height:.9rem;overflow:visible;flex:none}
/* The status mark: one shape per status, used in the legend, on the cards and in the panel. Never colour alone. */
.fr-mark{flex:none;display:inline-block;box-sizing:border-box;width:1.05rem;height:1.05rem;border-radius:.28rem;border:2.5px solid var(--st);background:transparent;vertical-align:-.15rem}
[data-s="proved"]{--st:var(--ok)}
[data-s="proved-formalized"]{--st:var(--ok)}
[data-s="conditional"]{--st:var(--cart)}
[data-s="conjecture"]{--st:var(--warn)}
[data-s="open"]{--st:var(--danger)}
[data-s="disputed"]{--st:var(--output)}
[data-s="refuted"]{--st:var(--text-muted)}
[data-s="heuristic"]{--st:var(--polar)}
[data-s="not-a-theorem"]{--st:var(--seam)}
.fr-mark[data-s="proved"]{background:var(--st)}
.fr-mark[data-s="proved-formalized"]{background:var(--st);border-color:var(--surface);box-shadow:0 0 0 2px var(--st)}
.fr-mark[data-s="conditional"]{background:linear-gradient(90deg,var(--st) 50%,transparent 50%)}
.fr-mark[data-s="conjecture"]{border-style:dashed}
.fr-mark[data-s="disputed"]{background:repeating-linear-gradient(45deg,var(--st) 0 2px,transparent 2px 5px)}
.fr-mark[data-s="refuted"]{background:linear-gradient(45deg,transparent 44%,var(--st) 44% 56%,transparent 56%)}
.fr-mark[data-s="heuristic"]{border-style:dotted}
.fr-mark[data-s="not-a-theorem"]{border-width:1.5px}
.fr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(17rem,1fr));gap:.8rem}
.fr-card{display:grid;align-content:start;gap:.5rem;min-width:0;padding:.75rem .85rem .85rem;border:1.5px solid var(--border);border-top:6px solid var(--tone);border-radius:var(--radius);background:color-mix(in srgb,var(--tone) 5%,var(--surface))}
.fr-card-open{display:grid;gap:.2rem;width:100%;min-height:var(--tap);padding:0;border:0;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.fr-card-open b{font:700 1.14rem/1.2 var(--font-display)}
.fr-card-open span{font-size:.9rem;color:var(--text-muted);line-height:1.3}
.fr-card-open:hover b{text-decoration:underline;text-decoration-color:var(--tone)}
.fr-cells{display:flex;flex-wrap:wrap;gap:4px}
.fr-cells .fr-mark{width:.8rem;height:.8rem;border-width:2px;border-radius:.2rem}
.fr-cells .fr-mark.is-off{opacity:.16}
.fr-count{margin:0;font-size:.86rem;color:var(--text-muted)}
.fr-count b{color:var(--text)}
.fr-gaps{display:flex;flex-wrap:wrap;gap:.35rem;margin:0;padding:0;list-style:none}
.fr-gap{display:inline-flex;align-items:center;gap:.4rem;min-height:var(--tap);padding:.2rem .7rem;border:1.5px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:inherit;font-size:.9rem;text-align:left;cursor:pointer}
.fr-gap:hover{background:var(--surface-2)}
.fr-head{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .8rem}
.fr-head h2{margin:0;font:700 1.3rem/1.2 var(--font-display)}
.fr-head p{margin:0;flex:1 1 16rem;color:var(--text-muted);font-size:.95rem}
.fr-wrap{position:relative;height:clamp(27rem,78vh,52rem);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;background:var(--bg)}
.fr-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.fr-frame.is-dragging,.fr-frame.is-moving{cursor:grabbing}
.fr-frame:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.fr-frame .mp-c.d3{stroke-width:2.4}
.fr-frame .mp-c.s-proved,.fr-frame .mp-c.s-proved-formalized{fill:color-mix(in srgb,var(--tone) 24%,var(--surface))}
.fr-frame .mp-c.s-conjecture{stroke-dasharray:7 5;fill:var(--surface)}
.fr-frame .mp-c.s-open{fill:var(--surface);stroke-width:3.2}
.fr-frame .mp-c.s-heuristic{stroke-dasharray:1.5 5;stroke-linecap:round;stroke-width:3;fill:var(--surface)}
.fr-frame .mp-c.s-not-a-theorem{stroke-width:1.3;fill:var(--surface)}
.fr-frame .mp-c.s-refuted{fill:var(--surface-2)}
.fr-frame .mp-c.s-disputed{stroke-dasharray:3 3;fill:color-mix(in srgb,var(--tone) 10%,var(--surface))}
.fr-frame .mp-c.is-dot.s-open,.fr-frame .mp-c.is-dot.s-conjecture{stroke-width:1.6}
.fr-f{gap:4px;text-align:center}
.fr-f b{display:block;font:700 30px/1.08 var(--font-display);max-width:270px;text-wrap:balance;overflow-wrap:normal;word-break:normal;hyphens:none}
.fr-f span{display:block;font:500 19px/1.15 var(--font);color:var(--text-muted)}
.fr-f-field{width:292px}
.fr-f-gaps{display:inline-flex !important;align-items:center;gap:7px}
.fr-f-field.is-brief span{display:none}
.fr-f-field.is-brief b{font-size:36px;max-width:292px}
.fr-f-area{width:176px}
.fr-f-area b{font-size:21px;max-width:168px}
.fr-f-area span{font-size:13.5px}
.fr-f-area.is-brief span{display:none}
.fr-f-area.is-brief b{font-size:30px}
.fr-f-node{width:112px;gap:3px}
.fr-f-node .fr-mark{width:15px;height:15px;border-width:2.5px;border-radius:4px}
.fr-f-node b{font:600 12.4px/1.14 var(--font);max-width:104px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fr-f-node .fr-f-status{font:700 8.6px/1 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--st)}
.fr-f-node.is-brief b,.fr-f-node.is-brief .fr-f-status{display:none}
.fr-f-node.is-brief .fr-mark{width:44px;height:44px;border-width:7px;border-radius:11px}
.fr-zoom{display:flex;align-items:center;justify-content:flex-end;gap:.3rem;margin-bottom:-.3rem}
.fr-zoom-hint{margin-right:auto;font-size:.88rem;color:var(--text-muted)}
.fr-zoom button{min-width:var(--tap);min-height:var(--tap);padding:0 .6rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:600 1rem/1 var(--font);cursor:pointer}
.fr-area-band{fill:color-mix(in srgb,var(--tone) 7%,transparent);stroke:color-mix(in srgb,var(--tone) 35%,transparent);stroke-width:1}
.fr-area-name{font:700 15px/1 var(--font-display);fill:var(--text)}
.fr-area-blurb{font:400 11.5px/1 var(--font);fill:var(--text-muted)}
.fr-node{cursor:pointer;outline:none}
.fr-node .fr-box{fill:var(--surface);stroke:var(--st);stroke-width:2.6}
.fr-node[data-s="proved"] .fr-box,.fr-node[data-s="proved-formalized"] .fr-box{fill:color-mix(in srgb,var(--st) 20%,var(--surface))}
.fr-node[data-s="conjecture"] .fr-box{stroke-dasharray:8 5}
.fr-node[data-s="open"] .fr-box{stroke-width:3.2}
.fr-node[data-s="heuristic"] .fr-box{stroke-dasharray:1.5 5;stroke-linecap:round;stroke-width:3}
.fr-node[data-s="not-a-theorem"] .fr-box{stroke-width:1.3;fill:transparent}
.fr-node[data-s="refuted"] .fr-box{fill:var(--surface-2)}
.fr-node .fr-ring{fill:none;stroke:var(--st);stroke-width:1.8}
.fr-node .fr-half{fill:color-mix(in srgb,var(--st) 26%,var(--surface))}
.fr-node .fr-strike{stroke:var(--st);stroke-width:2;opacity:.75}
.fr-node .fr-hatch{stroke:var(--st);stroke-width:1.6;opacity:.3}
.fr-node[data-s="disputed"] .fr-name,.fr-node[data-s="disputed"] .fr-status,.fr-node[data-s="disputed"] .fr-out{paint-order:stroke;stroke:var(--surface);stroke-width:3.5px;stroke-linejoin:round}
.fr-node .fr-fieldbar{fill:var(--tone)}
.fr-node text{pointer-events:none}
.fr-node .fr-name{font:600 12.6px/1 var(--font);fill:var(--text)}
.fr-node .fr-status{font:700 9.6px/1 var(--font);letter-spacing:.06em;text-transform:uppercase;fill:var(--st)}
.fr-node .fr-out{font:700 10px/1 var(--font);fill:var(--text-muted)}
.fr-node[data-level="3"] .fr-name{font-weight:500}
.fr-node:focus-visible .fr-box{stroke:var(--focus);stroke-width:4}
.fr-node.is-sel .fr-halo{opacity:1}
.fr-halo{fill:none;stroke:var(--tone,var(--accent));stroke-width:6;opacity:0;stroke-opacity:.45}
.fr-node.is-off{opacity:.15}
.fr-node.is-dim{opacity:.4}
.fr-edge{fill:none;stroke:var(--text-muted);stroke-width:1.4;opacity:.38}
.fr-edge[data-rel="implies"],.fr-edge[data-rel="equivalent"]{stroke:var(--text);stroke-width:2.2;opacity:.5}
.fr-edge[data-rel="would-imply"]{stroke:var(--warn);stroke-width:2.2;stroke-dasharray:9 6;opacity:.7}
.fr-edge[data-rel="analogy"]{stroke:var(--output);stroke-width:1.8;stroke-dasharray:1.5 6;stroke-linecap:round;opacity:.6}
.fr-edge[data-rel="tree"]{stroke:var(--border-strong);stroke-width:1.2;opacity:.7}
.fr-edge.is-lit{opacity:1;stroke-width:3}
.fr-edge.is-dim{opacity:.07}
.fr-arrow-thin{fill:var(--text-muted)}
.fr-arrow-imp{fill:var(--text)}
.fr-arrow-would{fill:none;stroke:var(--warn);stroke-width:1.6}
.fr-panel{display:flex;flex-direction:column;border:1px solid var(--border-strong);border-top:6px solid var(--tone,var(--border-strong));border-radius:var(--radius);background:var(--surface);min-width:0}
.fr-lens{padding:.7rem .8rem;border:1px solid var(--border-strong);border-radius:var(--radius);background:var(--surface)}
.fr-lens[hidden]{display:none}
.fr-panel[hidden]{display:none}
.fr-panel-head{display:flex;align-items:flex-start;gap:.5rem;padding:.6rem .75rem .3rem}
.fr-panel-head > div{flex:1;min-width:0}
.fr-panel-head .kicker{margin:0 0 .15rem}
.fr-panel-title{margin:0;font:700 1.16rem/1.2 var(--font-display)}
.fr-close{flex:none;min-width:var(--tap);min-height:var(--tap);border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:600 1.1rem/1 var(--font);cursor:pointer}
.fr-panel-body{padding:0 .75rem .9rem;display:grid;gap:.65rem;align-content:start;min-width:0}
.fr-panel-body p{margin:0}
.fr-panel-body h4{margin:.2rem 0 0;font-size:.78rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted)}
.fr-badge{display:flex;align-items:center;gap:.5rem;padding:.45rem .6rem;border-radius:var(--radius-sm);border:1.5px solid var(--st);background:color-mix(in srgb,var(--st) 8%,var(--surface));font-weight:700}
.fr-statusnote{font-size:.93rem;line-height:1.45}
.fr-list{display:grid;gap:.3rem;margin:0;padding:0;list-style:none}
.fr-list a{display:inline-block;padding:.35rem 0;min-height:1.6rem;overflow-wrap:anywhere}
.fr-link{display:grid;grid-template-columns:auto 1fr;gap:.1rem .5rem;align-items:center;width:100%;min-height:var(--tap);padding:.3rem .55rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;font-size:.92rem;text-align:left;cursor:pointer}
.fr-link:hover{background:var(--surface-2)}
.fr-link small{grid-column:2;color:var(--text-muted);font-size:.8rem;line-height:1.25}
.fr-link[data-rel="analogy"]{border-style:dotted;border-color:var(--output)}
.fr-link[data-rel="would-imply"]{border-style:dashed;border-color:var(--warn)}
.fr-under{display:grid;gap:.5rem}
.fr-under h3{margin:0;font-size:1.02rem}
.fr-under p{margin:0;color:var(--text-muted);font-size:.92rem;max-width:66ch}
@media ${PHONE}{
  .fr-wrap{height:min(82vh,40rem)}
  .fr-grid{grid-template-columns:1fr}
  .fr-keys{grid-template-columns:1fr}
}
`;

export async function mount(el, ctx = {}) {
  const removeStyle = addStyle('frontier', CSS);
  const href = ctx.href || ((r) => `#${r}`);
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  const isPhone = () => { try { return matchMedia(PHONE).matches; } catch { return false; } };

  const header = h('header', { class: 'station-header' },
    h('h1', null, 'The Wider Map'),
    h('p', { class: 'station-lede' }, 'Mathematics beyond this course, field by field. Each box is one statement, marked by what is known about it: proved, checked by machine, conjectured, contested or open.'),
  );
  const note = h('p', { class: 'fr-note' }, `An empty box is a place where no proof is known. It is not a prediction, and this map proves nothing by itself. Statuses were last checked on ${dateWords(CHECKED)}; several changed in 2026, so read the note on each box.`);
  const body = h('div', { class: 'fr-body' }, h('p', { class: 'fr-note' }, 'Loading the map…'));
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const root = h('div', { class: 'fr-root' }, header, note, body, status);
  el.append(root);

  let dead = false;
  let cleanupMap = () => {};
  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };
  const unmount = () => { dead = true; cleanupMap(); off.forEach((f) => f()); removeStyle(); root.remove(); };

  let atlas;
  try { atlas = await loadAll(); } catch (err) {
    body.replaceChildren(h('p', { class: 'fr-note' }, 'The map could not be loaded. Reload the page to try again.'));
    console.error('[frontier]', err);
    return unmount;
  }
  if (dead) return unmount;
  const { nodes, edges, byId } = atlas;
  const results = nodes.filter((n) => n.level >= 2);
  const kids = new Map();
  for (const n of nodes) if (n.parent) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n); }
  const outE = new Map();
  const inE = new Map();
  for (const e of edges) {
    if (!byId.has(e.from) || !byId.has(e.to)) continue;
    if (!outE.has(e.from)) outE.set(e.from, []);
    if (!inE.has(e.to)) inE.set(e.to, []);
    outE.get(e.from).push(e);
    inE.get(e.to).push(e);
  }
  const followOut = (id) => [
    ...(outE.get(id) || []).filter((e) => FOLLOW_RELS.has(e.rel)).map((e) => ({ e, to: e.to })),
    ...(inE.get(id) || []).filter((e) => e.rel === 'equivalent').map((e) => ({ e, to: e.from })),
  ];
  let algebraNames = null;
  import('../data/algebra/index.js').then((m) => { algebraNames = new Map(m.NODES.map((n) => [n.id, n.name])); }, () => {});

  // ---- state and route
  // follow is null, or the id of the statement whose consequences are on show.
  const state = { field: null, area: null, sel: null, follow: null, filter: new Set() };
  const gapsOn = () => state.filter.size === GAP_STATUSES.length && GAP_STATUSES.every((s) => state.filter.has(s));
  {
    const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
    const [id, ...flags] = token.split('.');
    if (id === 'gaps' || flags.includes('gaps')) GAP_STATUSES.forEach((s) => state.filter.add(s));
    const n = byId.get(id);
    if (n) { state.field = n.field; if (n.level >= 2) { state.sel = n.id; state.follow = flags.includes('follow') && followOut(n.id).length > 0 ? n.id : null; } }
  }
  const routeNow = () => {
    if (state.follow) return `frontier-${state.follow}.follow`;
    const id = state.sel || state.field;
    if (!id) return gapsOn() ? 'frontier-gaps' : 'frontier';
    return `frontier-${id}${gapsOn() ? '.gaps' : ''}`;
  };
  const setRoute = () => {
    const want = href(routeNow());
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  };
  const shown = (n) => !state.filter.size || state.filter.has(n.status);
  const mark = (s, extra) => h('span', { class: `fr-mark${extra ? ' ' + extra : ''}`, 'data-s': s, 'aria-hidden': 'true' });
  const tone = (node, hue) => { node.setAttribute('data-hue', ''); node.style.setProperty('--fr-h', String(hue)); return node; };

  // ---- search
  const input = h('input', { type: 'search', placeholder: 'Search the map', 'aria-label': 'Search the map', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'fr-results' });
  const resultsEl = h('ul', { class: 'fr-results', id: 'fr-results', role: 'listbox', hidden: true });
  const index = results.map((n) => ({ n, name: n.name.toLowerCase(), text: `${plainOf(n.blurb)} ${n.id.replace(/-/g, ' ')}`.toLowerCase() }));
  let hits = [];
  let cursor = -1;
  const closeResults = () => { resultsEl.hidden = true; input.setAttribute('aria-expanded', 'false'); cursor = -1; };
  const paintResults = () => {
    resultsEl.replaceChildren(...hits.map((n, i) => {
      const li = h('li', { role: 'option', id: `fr-opt-${i}`, 'aria-selected': i === cursor ? 'true' : 'false' }, mark(n.status), h('span', null, n.name), h('small', null, fieldById(n.field).name));
      li.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(n); });
      return li;
    }));
    resultsEl.hidden = !hits.length;
    input.setAttribute('aria-expanded', hits.length ? 'true' : 'false');
    if (cursor >= 0) input.setAttribute('aria-activedescendant', `fr-opt-${cursor}`); else input.removeAttribute('aria-activedescendant');
  };
  const pick = (n) => { input.value = ''; hits = []; closeResults(); go({ field: n.field, sel: n.id, follow: null }); };
  on(input, 'input', () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { hits = []; closeResults(); return; }
    const words = q.split(/\s+/);
    hits = index.map((x) => {
      let score = 0;
      for (const w of words) { if (x.name.includes(w)) score += x.name.startsWith(w) ? 6 : 4; else if (x.text.includes(w)) score += 1; else return null; }
      return { n: x.n, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 12).map((x) => x.n);
    cursor = hits.length ? 0 : -1;
    paintResults();
  });
  on(input, 'keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!hits.length) return; e.preventDefault(); cursor = (cursor + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; paintResults(); }
    else if (e.key === 'Enter' && hits[cursor]) { e.preventDefault(); pick(hits[cursor]); }
    else if (e.key === 'Escape') closeResults();
  });
  on(input, 'blur', () => setTimeout(closeResults, 120));

  // ---- the gap filter and the legend
  const gapBtn = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, mark('open'), mark('conjecture'), 'Show only the gaps');
  on(gapBtn, 'click', () => { const was = gapsOn(); state.filter.clear(); if (!was) GAP_STATUSES.forEach((s) => state.filter.add(s)); refresh(); });
  const allBtn = h('button', { type: 'button', class: 'chip', hidden: true }, 'Show everything');
  on(allBtn, 'click', () => { state.filter.clear(); refresh(); });
  const keyBtns = STATUSES.map((s) => {
    const b = h('button', { type: 'button', class: 'fr-key', 'data-s': s.id, 'aria-pressed': 'false', title: `Show only: ${s.label}` }, mark(s.id), h('b', null, s.label), h('span', { class: 'fr-plain' }, `${s.plain} Drawn ${s.mark}.`));
    on(b, 'click', () => { if (state.filter.has(s.id)) state.filter.delete(s.id); else state.filter.add(s.id); refresh(); });
    return b;
  });
  const line = (rel, d) => sv('svg', { viewBox: '0 0 42 14', 'aria-hidden': 'true' }, sv('path', { class: 'fr-edge is-lit', 'data-rel': rel, d: d || 'M2 7 H40' }));
  const legend = h('details', { class: 'fr-legend' },
    h('summary', null, 'What the marks mean', h('span', { class: 'fr-legend-marks', 'aria-hidden': 'true' }, STATUSES.map((s) => mark(s.id)))),
    h('div', { class: 'fr-legend-body' },
      h('p', null, 'Every status has its own shape as well as its own colour. Tap a status to show only boxes of that kind.'),
      h('ul', { class: 'fr-keys' }, keyBtns.map((b) => h('li', null, b))),
      h('ul', { class: 'fr-lines' },
        h('li', null, line('implies'), 'solid: one statement implies or is equivalent to another'),
        h('li', null, line('would-imply'), 'dashed: would follow, if a conjecture were true'),
        h('li', null, line('uses'), 'thin: uses, generalizes, applies to'),
        h('li', null, line('analogy'), 'dotted: an analogy, not a logical link'),
      ),
    ),
  );
  const bar = h('div', { class: 'fr-bar' }, h('div', { class: 'fr-search' }, input, resultsEl), gapBtn, allBtn);
  const view = h('div', { class: 'fr-view' });
  body.replaceChildren(bar, legend, view);

  // ---- the panel
  // What is picked opens inside its own circle on the map; the same details are repeated here, below the map.
  const panel = h('section', { class: 'fr-panel', hidden: true, 'aria-label': 'About this statement' });
  const lensBox = h('section', { class: 'fr-lens', hidden: true, 'aria-label': 'The map as a graph' });
  const closePanel = () => {
    if (!state.sel) return;
    const N = map.node(state.sel);
    state.sel = null;
    panel.hidden = true;
    markSelection();
    setRoute();
    try { if (N && N.face && N.face.parentNode) N.face.focus({ preventScroll: true }); else frame.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  };
  const linkBtn = (e, other, label) => {
    const o = byId.get(other);
    const b = h('button', { type: 'button', class: 'fr-link', 'data-rel': e.rel }, mark(o.status), h('span', null, h('b', null, `${label} `), o.name), h('small', null, `${fieldById(o.field).name}${e.note ? ' · ' : ''}`));
    if (e.note) rich(b.querySelector('small'), `${fieldById(o.field).name} · ${e.note}`);
    b.addEventListener('click', () => go({ field: o.field, sel: o.id, follow: null }));
    return h('li', null, b);
  };
  function fillPanel(n) {
    const f = fieldById(n.field);
    tone(panel, f.hue);
    const st = STATUS.get(n.status);
    const close = h('button', { type: 'button', class: 'fr-close', 'aria-label': 'Close' }, '×');
    close.addEventListener('click', closePanel);
    const bodyEl = h('div', { class: 'fr-panel-body' });
    bodyEl.append(h('div', { class: 'fr-badge', 'data-s': n.status }, mark(n.status), h('span', null, st.label, n.since ? ` · since ${n.since}` : '')));
    if (n.tex) bodyEl.append(texBlock(n.tex));
    bodyEl.append(rich(h('p', null), n.blurb));
    bodyEl.append(h('h4', null, 'What is known'), rich(h('p', { class: 'fr-statusnote' }), n.statusNote));
    const follows = followOut(n.id);
    if (follows.length) {
      const here = state.follow === n.id;
      const fb = h('button', { type: 'button', class: 'btn' }, here ? 'Back to the field' : UNSETTLED.has(n.status) ? 'What would follow if this were true' : 'What follows from this');
      fb.addEventListener('click', () => go({ field: n.field, sel: n.id, follow: here ? null : n.id }));
      bodyEl.append(fb);
    }
    const outs = (outE.get(n.id) || []).map((e) => linkBtn(e, e.to, REL.get(e.rel).label));
    const ins = (inE.get(n.id) || []).map((e) => linkBtn(e, e.from, REL.get(e.rel).back));
    if (outs.length || ins.length) bodyEl.append(h('h4', null, 'Links'), h('ul', { class: 'fr-list' }, outs, ins));
    if (n.course) {
      const items = [];
      const focusOf = (id) => (/^rh-/.test(id) ? 'rh' : 'all');
      if (n.course.concept) { const c = courseGet('concept', n.course.concept); if (c) items.push(h('li', null, h('a', { href: `#${focusOf(c.id)}/${routeOf('concept', c.id)}` }, `Mind map: ${plainOf(c.title || c.name || c.id)}`))); }
      if (n.course.algebra) items.push(h('li', null, h('a', { href: `#all/algebra-${n.course.algebra}` }, `Algebra Map: ${(algebraNames && algebraNames.get(n.course.algebra)) || n.course.algebra}`)));
      if (n.course.station) { const s = (ctx.stations || []).find((x) => x.id === n.course.station); items.push(h('li', null, h('a', { href: `#${focusOf(n.course.station)}/${n.course.station}` }, `Place: ${s ? plainOf(s.title) : n.course.station}`))); }
      if (items.length) bodyEl.append(h('h4', null, 'In this course'), h('ul', { class: 'fr-list' }, items));
    }
    bodyEl.append(h('h4', null, 'Sources'), h('ul', { class: 'fr-list' }, n.sources.map((s) => h('li', null, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title), ` (${s.year})`))));
    panel.replaceChildren(h('div', { class: 'fr-panel-head' }, h('div', null, h('p', { class: 'kicker' }, `${f.name} · ${KIND_WORD[n.kind]}`), h('h3', { class: 'fr-panel-title' }, n.name)), close), bodyEl);
    panel.hidden = false;
    status.textContent = `${n.name}. ${st.label}.`;
  }

  // ---- the map: every field, area and statement in one picture (js/map/engine.js)
  // The tree is the atlas's own: the map -> 17 fields -> the areas of a field -> its statements. A detail of a statement
  // (level 3) sits next to its statement, joined to it by a plain line. Lines are the atlas's links; far out, all the
  // links between two fields are one line with a count.
  const STATUS_TONE = { proved: '--ok', 'proved-formalized': '--ok', conditional: '--cart', conjecture: '--warn', open: '--danger', disputed: '--output', refuted: '--text-muted', heuristic: '--polar', 'not-a-theorem': '--seam' };
  const KINDS = {
    implies: { tone: 'var(--text)', dash: '' }, equivalent: { tone: 'var(--text)', dash: '' }, 'would-imply': { tone: 'var(--warn)', dash: '9 6' },
    analogy: { tone: 'var(--output)', dash: '1.5 6' }, tree: { tone: 'var(--border-strong)', dash: '' },
    uses: { tone: 'var(--text-muted)', dash: '' }, generalizes: { tone: 'var(--text-muted)', dash: '' }, 'special-case': { tone: 'var(--text-muted)', dash: '' }, applies: { tone: 'var(--text-muted)', dash: '' },
  };
  const links = [
    ...edges.filter((e) => byId.has(e.from) && byId.has(e.to)),
    ...nodes.filter((n) => n.level === 3 && !edges.some((e) => (e.from === n.id && e.to === n.parent) || (e.to === n.id && e.from === n.parent))).map((n) => ({ from: n.parent, to: n.id, rel: 'tree' })),
  ];
  const linksOf = new Map();
  links.forEach((e, i) => { for (const id of [e.from, e.to]) { if (!linksOf.has(id)) linksOf.set(id, []); linksOf.get(id).push(i); } });
  const inArea = (a) => (kids.get(a.id) || []).flatMap((n) => [n, ...(kids.get(n.id) || [])]);
  const countsOf = (list) => ({ all: list.length, gaps: list.filter((n) => GAP_STATUSES.includes(n.status)).length });
  const head = h('div', { class: 'fr-head' });
  const frame = h('div', { class: 'fr-frame', id: 'frontier-frame', tabindex: '0', role: 'application', 'aria-label': 'The wider map. Drag to move, pinch or scroll to zoom. A field opens into its areas and an area into its statements as you zoom in. Tab moves through what is on screen, Enter opens it, 0 shows the whole map.' });
  const wrapEl = h('div', { class: 'fr-wrap' }, frame);
  const under = h('div', { class: 'fr-view' });
  view.append(head, wrapEl, panel, lensBox, under);

  function faceOf(N) {
    const n = N.data.n;
    let b;
    if (n.level === 0) {
      const c = countsOf(results.filter((x) => x.field === n.field));
      b = h('button', { type: 'button', class: 'fr-f fr-f-field', 'aria-label': `${n.name}: ${c.all} statements, ${c.gaps} gaps` }, h('b', null, n.name), h('span', null, `${c.all} statements`), h('span', { class: 'fr-f-gaps' }, mark('open'), `${c.gaps} ${c.gaps === 1 ? 'gap' : 'gaps'}`));
    } else if (n.level === 1) {
      const c = countsOf(inArea(n));
      b = h('button', { type: 'button', class: 'fr-f fr-f-area', 'aria-label': `${n.name}: ${c.all} statements` }, h('b', null, n.name), h('span', null, `${c.all} statements${c.gaps ? `, ${c.gaps} ${c.gaps === 1 ? 'gap' : 'gaps'}` : ''}`));
    } else {
      const st = STATUS.get(n.status);
      b = h('button', { type: 'button', class: 'fr-f fr-f-node', 'data-s': n.status, 'data-id': n.id, 'aria-label': `${n.name}. ${KIND_WORD[n.kind]}. ${st.label}. ${fieldById(n.field).name}.` }, mark(n.status), h('b', null, n.name), h('span', { class: 'fr-f-status' }, st.short));
    }
    b.addEventListener('click', (ev) => { if (ev.detail === 0) tapNode(N); });      // the keyboard; pointers go through the map
    return b;
  }
  const hueTone = (hue) => `--fr-h:${hue};--tone:hsl(${hue} var(--fr-s) var(--fr-l))`;
  const smallSide = () => { const s = map.frameSize(); return Math.min(s.w, s.h); };
  let controls = null;
  let pinnedIds = new Set();
  const inset = () => (controls ? controls.inset() : { l: 0, t: 0, r: 0, b: 0 });      // only the small controls sit over the picture
  // What an expanded circle holds (../map/content.js says what, ../map/content-view.js draws it).
  const focusOf = (id) => (/^rh-/.test(id) ? 'rh' : 'all');
  const contentCtx = {
    parentOf: (n) => (n.parent ? byId.get(n.parent) : null),
    fieldOf: (n) => fieldById(n.field),
    blurb: (n) => n.blurb || (byId.get(n.id) || {}).blurb || '',
    statusOf: (n) => { const st = n.level >= 2 && n.status ? STATUS.get(n.status) : null; return st ? { word: `${st.label}${n.since ? ` · since ${n.since}` : ''}`, cls: `s-${n.status}`, note: n.statusNote || '' } : null; },
    kindWord: (n) => KIND_WORD[n.kind] || '',
    kids: (n) => (n.level === 0 ? kids.get(n.id) || [] : n.level === 1 ? inArea(n) : (kids.get(n.id) || []).filter((k) => k.level === 3)),
    linksOf: (n) => [...(outE.get(n.id) || []).map((e) => ({ id: e.to, name: byId.get(e.to).name, verb: REL.get(e.rel).label })), ...(inE.get(n.id) || []).map((e) => ({ id: e.from, name: byId.get(e.from).name, verb: REL.get(e.rel).back, into: true, tex: byId.get(e.from).tex || '' }))],
    sources: (n) => (n.sources || []).map((x) => ({ text: `${x.title} (${x.year})`, href: x.url, ext: true })),
    course: (n) => {
      const out = [];
      if (!n.course) return out;
      if (n.course.concept) { const c = courseGet('concept', n.course.concept); if (c) out.push({ text: `Mind map: ${plainOf(c.title || c.name || c.id)}`, href: `#${focusOf(c.id)}/${routeOf('concept', c.id)}` }); }
      if (n.course.algebra) out.push({ text: `Algebra Map: ${(algebraNames && algebraNames.get(n.course.algebra)) || n.course.algebra}`, href: `#all/algebra-${n.course.algebra}` });
      if (n.course.station) { const x = (ctx.stations || []).find((y) => y.id === n.course.station); out.push({ text: `Place: ${x ? plainOf(x.title) : n.course.station}`, href: `#${focusOf(n.course.station)}/${n.course.station}` }); }
      return out;
    },
    toneOf: (n) => (n.level <= 1 ? `hsl(${fieldById(n.field).hue} var(--fr-s) var(--fr-l))` : `var(${STATUS_TONE[n.status] || '--seam'})`),
  };
  const contentEnv = {
    reduced,
    go: (id) => { const N = id == null ? null : map.node(id); if (N) tapNode(N, true); else go({ field: null, area: null, sel: null, follow: null }); },
    out: () => map.nav('out'),
    hop: (dir) => map.nav(dir > 0 ? 'next' : 'prev'),
  };
  const map = createMap({
    frame, root: { t: 'root' }, eager: 3, keep: 1,
    id: (d) => (d.t === 'root' ? 'root' : d.n.id),
    kids: (d) => (d.t === 'root' ? FIELDS.map((f) => ({ n: byId.get(f.id) })) : d.n.level === 0 ? (kids.get(d.n.id) || []).map((n) => ({ n })) : d.n.level === 1 ? inArea(d.n).map((n) => ({ n })) : []),
    edges: links.map((e) => ({ from: e.from, to: e.to, kind: e.rel })), kinds: KINDS,
    face: faceOf, faceR: (N) => (N.depth === 1 ? 150 : N.depth === 2 ? 96 : 60), briefAt: (N) => (N.depth === 1 ? 38 : N.depth === 2 ? 30 : 31),
    pill: (N) => (N.depth <= 2 ? N.data.n.name : ''),
    tone: (N) => (N.data.n.level <= 1 ? hueTone(fieldById(N.data.n.field).hue) : `--tone:var(${STATUS_TONE[N.data.n.status] || '--seam'})`),
    cls: (N) => (N.data.n.level >= 2 ? `s-${N.data.n.status}` : ''),
    // Fields keep a gap between them, so the lines from field to field can be seen; inside a field everything is packed.
    arrange: (N, n) => (N.depth === 0 ? hexPack(n, { overlap: -0.2 }) : null),
    openAt: (N) => (N.depth === 1 ? Math.max(30, 0.17 * smallSide() * N.kidR) : Math.max(24, 96 * N.kidR)),      // an area opens at about 96 px, however many statements it holds
    edgeLabel: (list) => { const d = h('div', null); if (list.length === 1) { const e = links[list[0]]; d.textContent = e.rel === 'tree' ? 'a detail of' : REL.get(e.rel).label; } else d.textContent = `${list.length} links`; return d; },
    // In the what-follows view the fields and areas that hold the chain stay open, however small, so the chain is seen whole.
    pinned: (N) => !!state.follow && N.data.n.level <= 1 && pinnedIds.has(N.data.n.id),
    draggable: (N) => N.depth >= 1,
    reduced, inset, maxK: 40, storeKey: 'mv:frontier-places',
    content: (N, box) => renderContent({ ...atlasContent(N.data.n, contentCtx), where: N.parent && N.parent.kids ? `${N.index + 1} of ${N.parent.kids.length}` : '' }, { ...contentEnv, mode: 'bubble', box, lazy: true }),
    onNav: (N) => { if (N) tapNode(N, true); else go({ field: null, area: null, sel: null, follow: null }); },
    onTap: (N) => tapNode(N),
    onEdge: (i) => { const e = links[i]; go({ field: byId.get(e.from).field, sel: e.from, follow: null }); },
    onBundle: (list, a, b) => { status.textContent = `${list.length} links between ${a.data.n.name} and ${b.data.n.name}. Zoom in to see each one.`; map.flyBox([a, b], { fill: 0.86, inset: inset() }); },
    onShown: (depth) => { if (controls) controls.shown(depth); },
    onDrop: () => { if (controls) controls.tidy(); },
  });
  controls = mapControls(map, { levels: ['Fields', 'Areas', 'Statements'], reduced, say: (t) => { status.textContent = t; }, id: 'frontier', onAll: () => go({ field: null, sel: null, follow: null }) });
  wrapEl.append(controls.el);
  const offThrough = throughLinks(panel, map, { frame, here: 'frontier', reduced, from: () => (state.sel ? map.node(state.sel) : null) });
  arrive(map, { reduced, frame });
  function tapNode(N, keep = false) {
    const n = N.data.n;
    if (n.level === 0) go({ field: n.field, area: null, sel: null, follow: null });
    else if (n.level === 1) go({ field: n.field, area: n.id, sel: null, follow: null });
    else if (state.sel === n.id && !state.follow && !keep) closePanel();
    else go({ field: n.field, area: null, sel: n.id, follow: state.follow });
  }
  // The map as a graph (../map/lens.js): the same lens as on the Algebra Map, in a block below the map.
  const lens = graphLens(map, {
    name: (N) => N.data.n.name, reduced, say: (t) => { status.textContent = t; },
    mark: (m) => map.mark({ any: true, isOn: (N) => { for (let x = N; x; x = x.parent) if (m.nodes.has(x.id)) return true; return false; }, sel: null, ends: m.nodes, lit: m.edges }),
    unmark: () => { if (!dead) markSelection(); },
  });
  const graphBtn = h('button', { type: 'button', class: 'mc-btn', id: 'frontier-graph', 'aria-pressed': 'false', title: 'Read the picture as a graph: degrees, bridges, crossings, and one walk over every line' }, 'Graph');
  const setLens = (on) => {
    graphBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    lensBox.hidden = !on;
    if (on) { if (state.sel || state.area || state.field) go({ field: null, area: null, sel: null, follow: null }); lensBox.replaceChildren(h('h3', null, 'The map as a graph'), lens.body()); status.textContent = 'The map as a graph. The counts are below the map.'; }
    else { lens.stop(true); lensBox.replaceChildren(); }
  };
  graphBtn.addEventListener('click', () => setLens(graphBtn.getAttribute('aria-pressed') !== 'true'));
  controls.el.querySelector('.mc-zoom').append(graphBtn);
  on(frame, 'keydown', (e) => {
    if (e.key === 'Escape' && state.sel) { closePanel(); e.preventDefault(); return; }
    if (e.target !== frame) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') go({ field: null, sel: null, follow: null });
    else if (e.key.startsWith('Arrow')) map.vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
    else return;
    e.preventDefault();
  });
  let lastSize = '';
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const key = `${frame.clientWidth}x${frame.clientHeight}`;
    if (key === lastSize || dead) return;
    lastSize = key;
    map.resize();
    fly(false);
  }) : null;
  if (ro) ro.observe(frame);
  cleanupMap = () => { if (ro) ro.disconnect(); offThrough(); lens.destroy(); controls.destroy(); map.destroy(); };

  // What follows from a statement: breadth first along 'would-imply', 'implies' and 'equivalent' links, across every field.
  function followLayers(start) {
    const layers = [[start]];
    const seen = new Set([start.id]);
    for (let d = 0; d < 6 && layers[d].length; d++) {
      const next = [];
      for (const n of layers[d]) for (const { to } of followOut(n.id)) if (!seen.has(to)) { seen.add(to); next.push(byId.get(to)); }
      if (!next.length) break;
      layers.push(next);
    }
    return { layers, seen };
  }
  // Highlighting: the selection and its neighbours, or the chain that follows, and whatever the filter leaves.
  function markSelection() {
    const sel = state.sel;
    const follow = state.follow ? followLayers(byId.get(state.follow)) : null;
    // What is picked opens on the map itself: its circle grows and the related ones float round it.
    const openId = follow ? null : sel || state.area || state.field;
    map.expand(openId ? map.node(openId) || null : null);
    const near = new Set();
    const lit = new Set();
    if (follow) links.forEach((e, i) => { if (FOLLOW_RELS.has(e.rel) && follow.seen.has(e.from) && follow.seen.has(e.to)) lit.add(i); });
    else if (sel) for (const i of linksOf.get(sel) || []) { const e = links[i]; near.add(e.from); near.add(e.to); if (shown(byId.get(e.from)) && shown(byId.get(e.to))) lit.add(i); }
    const bright = (n) => shown(n) && (follow ? follow.seen.has(n.id) : sel ? n.id === sel || near.has(n.id) : true);
    const onIds = new Set();
    for (const n of results) if (bright(n)) { onIds.add(n.id); onIds.add(n.field); for (let p = n.parent; p; p = byId.get(p).parent) onIds.add(p); }
    pinnedIds = follow ? onIds : new Set();
    const any = !!(sel || follow || state.filter.size);
    map.mark({ any, isOn: (N) => onIds.has(N.data.n.id), sel, lit, ends: new Set(), edgeOn: (i) => !sel && !follow && shown(byId.get(links[i].from)) && shown(byId.get(links[i].to)) });
  }
  function fly(animate = true) {
    const sel = state.sel ? map.node(state.sel) : null;
    if (state.follow) { const { seen } = followLayers(byId.get(state.follow)); map.flyBox([...seen].map((id) => map.node(id)).filter(Boolean), { fill: 0.9, inset: inset(), animate, maxK: 62 / map.circleOf(map.node(state.follow)).r }); }
    else if (!sel && !state.area && !state.field) map.fitAll({ inset: inset(), animate });
  }
  function select(id) {
    const n = byId.get(id);
    if (!n) return;
    go({ field: n.field, sel: id, follow: state.follow });
  }

  // ---- what stands above and below the map in each view
  const chip = (n) => { const b = h('button', { type: 'button', class: 'fr-gap' }, mark(n.status), n.name); b.addEventListener('click', () => { go({ field: n.field, sel: n.id, follow: state.follow }); wrapEl.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }); return h('li', null, b); };
  function fieldsGrid() {
    const grid = h('div', { class: 'fr-grid' });
    for (const f of FIELDS) {
      const mine = results.filter((n) => n.field === f.id);
      const count = (s) => mine.filter((n) => n.status === s).length;
      const openBtn = h('button', { type: 'button', class: 'fr-card-open' }, h('b', null, f.name), h('span', null, f.blurb));
      openBtn.addEventListener('click', () => { go({ field: f.id, sel: null, follow: null }); wrapEl.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); });
      const cells = h('div', { class: 'fr-cells', role: 'img', 'aria-label': STATUSES.filter((s) => count(s.id)).map((s) => `${count(s.id)} ${s.label.toLowerCase()}`).join(', ') },
        mine.map((n) => { const m = mark(n.status, shown(n) ? '' : 'is-off'); m.title = n.name; return m; }));
      const proved = count('proved') + count('proved-formalized');
      const gaps = mine.filter((n) => GAP_STATUSES.includes(n.status));
      const contested = count('disputed');
      const card = tone(h('article', { class: 'fr-card' }, openBtn, cells,
        h('p', { class: 'fr-count' }, h('b', null, String(mine.length)), ' statements: ', h('b', null, String(proved)), ' proved, ', h('b', null, String(gaps.length)), gaps.length === 1 ? ' gap' : ' gaps', contested ? `, ${contested} contested` : '', '.')), f.hue);
      if (state.filter.size) {
        const list = mine.filter(shown);
        if (list.length) card.append(h('ul', { class: 'fr-gaps' }, list.map(chip)));
        else card.append(h('p', { class: 'fr-count' }, 'Nothing of that kind here.'));
      }
      grid.append(card);
    }
    return grid;
  }
  function render({ fly: doFly = true, animate = true } = {}) {
    const sel = state.sel ? byId.get(state.sel) : null;
    if (sel) fillPanel(sel); else panel.hidden = true;
    head.replaceChildren();
    under.replaceChildren();
    head.removeAttribute('data-hue');
    if (state.follow) {
      const start = byId.get(state.follow);
      const f = fieldById(start.field);
      const unsettled = UNSETTLED.has(start.status);
      const back = h('button', { type: 'button', class: 'btn' }, `← ${f.name}`);
      back.addEventListener('click', () => go({ field: start.field, sel: start.id, follow: null }));
      tone(head, f.hue);
      head.append(back, h('h2', null, unsettled ? `If “${start.name}” were true` : `What follows from “${start.name}”`),
        h('p', null, unsettled
          ? 'Nothing lit here is established by this map. Every lit arrow starts from a statement that is not proved; a statement marked proved was proved another way.'
          : 'The lit arrows are implications and equivalences. Read the status of the starting statement first: an arrow is only as strong as where it starts.'));
      const { layers } = followLayers(start);
      layers.forEach((items, d) => under.append(h('section', { class: 'fr-under' }, h('h3', null, d === 0 ? 'Start here' : d === 1 ? (unsettled ? 'Would follow directly' : 'Follows directly') : `${d} steps on`), h('ul', { class: 'fr-gaps' }, items.map(chip)))));
    } else if (state.field) {
      const f = fieldById(state.field);
      const back = h('button', { type: 'button', class: 'btn' }, '← All fields');
      back.addEventListener('click', () => go({ field: null, sel: null, follow: null }));
      tone(head, f.hue);
      head.append(back, h('h2', null, f.name), rich(h('p', null), byId.get(f.id).blurb));
      const mine = results.filter((n) => n.field === f.id);
      const gaps = mine.filter((n) => GAP_STATUSES.includes(n.status));
      const contested = mine.filter((n) => n.status === 'disputed');
      const sec = h('section', { class: 'fr-under', 'aria-label': 'Gaps in this field' }, h('h3', null, gaps.length ? `Gaps in this field (${gaps.length})` : 'No open questions are listed for this field'));
      if (gaps.length) sec.append(h('p', null, 'Open problems and conjectures. Nobody knows a proof of these; some may be false.'), h('ul', { class: 'fr-gaps' }, gaps.map(chip)));
      if (contested.length) sec.append(h('h3', null, `Contested (${contested.length})`), h('p', null, 'A proof or a disproof has been claimed and is not confirmed, or experts disagree.'), h('ul', { class: 'fr-gaps' }, contested.map(chip)));
      under.append(sec);
    } else {
      head.append(h('p', null, 'Seventeen fields. A line between two fields stands for the links between their statements; the number says how many. Tap a field, or zoom in.'));
      under.append(fieldsGrid());
    }
    markSelection();
    paintFilter();
    if (doFly) fly(animate);
  }
  function paintFilter() {
    const g = gapsOn();
    gapBtn.setAttribute('aria-pressed', g ? 'true' : 'false');
    allBtn.hidden = !state.filter.size;
    keyBtns.forEach((b) => b.setAttribute('aria-pressed', state.filter.has(b.dataset.s) ? 'true' : 'false'));
    root.dataset.filter = state.filter.size ? 'on' : 'off';
  }
  // The filter changed: the lists under the map change, the map only re-marks what it draws.
  function refresh() {
    render({ fly: false });
    setRoute();
    status.textContent = state.filter.size ? `Showing only: ${STATUSES.filter((s) => state.filter.has(s.id)).map((s) => s.label.toLowerCase()).join(', ')}.` : 'Showing everything.';
  }
  function go(next) {
    Object.assign(state, { area: null }, next);
    render();
    setRoute();
  }

  lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  render({ animate: false });
  setRoute();
  return unmount;
}
