// js/stations/frontier.js — station "The Wider Map": mathematics beyond the course, field by field, with the status
// of every statement. Owner: the atlas agent. Data: ../data/atlas/ (schema at the top of its index.js).
//
// A first, thin view. The data is the rich part; a later round moves the drawing into the shared map engine.
//   All fields     a grid of field cards. Each card carries one small mark per result, so the gaps show at a glance.
//   One field      its results in rows by area, on a pan/zoom drawing. Status is a shape AND a colour. Links are
//                  drawn border to border. A list of the field's gaps sits under the drawing.
//   What follows   from one statement, the chain of 'would-imply' / 'implies' links across every field.
// A side panel (a bottom sheet on a phone) gives the statement, the status note, the sources and the links.
//
// Routes: #<focus>/frontier · frontier-gaps · frontier-<field>[.gaps] · frontier-<node>[.gaps] · frontier-<node>.follow
import { h, sv, addStyle, rich, texBlock, plainOf } from '../core/rich.js';
import { createViewport } from '../mindmap/viewport.js';
import { FIELDS, STATUSES, GAP_STATUSES, RELS, fieldById, loadAll } from '../data/atlas/index.js';
import { CHECKED } from '../data/atlas/_h.js';
import { get as courseGet, routeOf } from '../data/index.js';

const PHONE = '(max-width: 47.99rem)';
const W = 178;          // a result's box, in drawing units
const H = 78;
const GX = 26;
const GY = 30;
const HEAD = 40;        // the height of an area's heading row
const PAD = 18;
const RADIUS = 11;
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
.fr-wrap{position:relative;height:clamp(24rem,68vh,46rem);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;background:var(--bg)}
.fr-svg{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.fr-svg.is-dragging{cursor:grabbing}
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
.fr-panel{position:absolute;z-index:8;top:.6rem;right:.6rem;bottom:.6rem;width:min(24rem,calc(100% - 1.2rem));display:flex;flex-direction:column;border:1px solid var(--border-strong);border-top:6px solid var(--tone,var(--border-strong));border-radius:var(--radius);background:var(--surface);box-shadow:var(--shadow)}
.fr-panel[hidden]{display:none}
.fr-panel-head{display:flex;align-items:flex-start;gap:.5rem;padding:.6rem .75rem .3rem}
.fr-panel-head > div{flex:1;min-width:0}
.fr-panel-head .kicker{margin:0 0 .15rem}
.fr-panel-title{margin:0;font:700 1.16rem/1.2 var(--font-display)}
.fr-close{flex:none;min-width:var(--tap);min-height:var(--tap);border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:600 1.1rem/1 var(--font);cursor:pointer}
.fr-panel-body{overflow:auto;padding:0 .75rem .9rem;display:grid;gap:.65rem;align-content:start;overscroll-behavior:contain}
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
  .fr-wrap{height:min(74vh,38rem)}
  .fr-panel{top:auto;left:0;right:0;bottom:0;width:auto;max-height:62%;border-radius:var(--radius) var(--radius) 0 0;border-left:0;border-right:0;border-bottom:0}
  .fr-grid{grid-template-columns:1fr}
  .fr-keys{grid-template-columns:1fr}
}
`;

// Greedy word wrap for SVG text: at most `max` lines, the last one ending in an ellipsis when cut.
function wrap(text, chars, max) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= chars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) { lines.length = max; lines[max - 1] = lines[max - 1].replace(/[\s,.;:]*$/, '') + '…'; }
  return lines;
}

// Where the segment from the centre of a rounded box towards (tx, ty) crosses the box's border. Exact, corners included.
function borderPoint(b, tx, ty, grow = 0) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const hw = b.w / 2 + grow;
  const hh = b.h / 2 + grow;
  const r = RADIUS + grow;
  const dx = tx - cx;
  const dy = ty - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  let t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  const px = Math.abs(dx * t);
  const py = Math.abs(dy * t);
  if (px > hw - r && py > hh - r) {
    // In a corner: cross the quarter circle instead. Solve |t·d − c| = r for the corner centre c.
    const ccx = (hw - r) * Math.sign(dx);
    const ccy = (hh - r) * Math.sign(dy);
    const a = dx * dx + dy * dy;
    const bq = -2 * (dx * ccx + dy * ccy);
    const c = ccx * ccx + ccy * ccy - r * r;
    const disc = bq * bq - 4 * a * c;
    if (disc >= 0) t = (-bq + Math.sqrt(disc)) / (2 * a);
  }
  return { x: cx + dx * t, y: cy + dy * t };
}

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
  let vp = null;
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
  const state = { field: null, sel: null, follow: null, filter: new Set() };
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
  const panel = h('aside', { class: 'fr-panel', hidden: true, 'aria-label': 'About this statement' });
  const closePanel = () => { if (!state.sel) return; const id = state.sel; state.sel = null; panel.hidden = true; markSelection(); setRoute(); const g = view.querySelector(`.fr-node[data-id="${id}"]`); if (g) g.focus({ preventScroll: true }); };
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

  // ---- drawing
  // On a phone the gaps between boxes are tighter, so two columns fill the width at a readable size.
  const gaps = () => (isPhone() ? { gx: 14, pad: 11 } : { gx: GX, pad: PAD });
  const cols = (wide) => { const { gx, pad } = gaps(); return Math.max(2, Math.min(6, Math.floor((wide - 2 * pad + gx) / (W + gx)))); };
  function drawNode(n, b) {
    const f = fieldById(n.field);
    const st = STATUS.get(n.status);
    const g = sv('g', { class: 'fr-node', 'data-id': n.id, 'data-s': n.status, 'data-level': n.level, tabindex: '0', role: 'button', 'aria-label': `${n.name}. ${KIND_WORD[n.kind]}. ${st.label}. ${f.name}.`, transform: `translate(${b.x} ${b.y})` });
    tone(g, f.hue);
    g.append(sv('rect', { class: 'fr-halo', x: -6, y: -6, width: W + 12, height: H + 12, rx: RADIUS + 6 }));
    g.append(sv('rect', { class: 'fr-box', x: 0, y: 0, width: W, height: H, rx: RADIUS }));
    if (n.status === 'proved-formalized') g.append(sv('rect', { class: 'fr-ring', x: 5, y: 5, width: W - 10, height: H - 10, rx: RADIUS - 4 }));
    if (n.status === 'conditional') g.append(sv('path', { class: 'fr-half', d: `M${RADIUS} 1.3 H${W / 2} V${H - 1.3} H${RADIUS} A${RADIUS - 1.3} ${RADIUS - 1.3} 0 0 1 1.3 ${H - RADIUS} V${RADIUS} A${RADIUS - 1.3} ${RADIUS - 1.3} 0 0 1 ${RADIUS} 1.3 Z` }));
    if (n.status === 'disputed') {
      // Hatching: 45° strokes, each clipped to the inside of the box.
      let d = '';
      for (let x = 20 - H; x < W - 8; x += 11) {
        const x0 = Math.max(x, 7);
        const x1 = Math.min(x + H - 14, W - 7);
        if (x1 > x0) d += `M${x0} ${H - 7 - (x0 - x)} L${x1} ${H - 7 - (x1 - x)} `;
      }
      g.append(sv('path', { class: 'fr-hatch', d }));
    }
    if (n.status === 'refuted') g.append(sv('path', { class: 'fr-strike', d: `M8 ${H - 8} L${W - 8} 8` }));
    if (state.follow) g.append(sv('rect', { class: 'fr-fieldbar', x: 7, y: 9, width: 4, height: H - 18, rx: 2 }));
    const lines = wrap(n.name, 24, state.follow ? 2 : 3);
    const top = (H - 17 - lines.length * 14.5) / 2 + 11.5;
    const name = sv('text', { class: 'fr-name', x: W / 2, 'text-anchor': 'middle' });
    lines.forEach((ln, i) => name.append(sv('tspan', { x: W / 2, y: (top + i * 14.5).toFixed(1) }, ln)));
    g.append(name, sv('text', { class: 'fr-status', x: W / 2, y: H - 9, 'text-anchor': 'middle' }, st.short));
    if (state.follow) g.append(sv('text', { class: 'fr-out', x: 17, y: 15 }, wrap(f.name, 27, 1)[0]));
    if (!state.follow) {
      const away = [...(outE.get(n.id) || []), ...(inE.get(n.id) || [])].filter((e) => byId.get(e.from).field !== byId.get(e.to).field).length;
      if (away) g.append(sv('text', { class: 'fr-out', x: W - 9, y: 14, 'text-anchor': 'end' }, `↗${away}`));
    }
    return g;
  }
  // groups: [{ title, blurb, hue, items: [node] }] -> boxes, bands, size. Items flow left to right and wrap.
  function layout(groups, ncol) {
    const { gx, pad } = gaps();
    const pos = new Map();
    const bands = [];
    let y = pad;
    for (const gr of groups) {
      const rows = Math.max(1, Math.ceil(gr.items.length / ncol));
      const bandH = HEAD + rows * (H + GY) - GY + 16;
      bands.push({ ...gr, x: pad - 8, y, w: ncol * (W + gx) - gx + 16, h: bandH });
      gr.items.forEach((n, i) => pos.set(n.id, { x: pad + (i % ncol) * (W + gx), y: y + HEAD + Math.floor(i / ncol) * (H + GY), w: W, h: H }));
      y += bandH + 18;
    }
    return { pos, bands, w: 2 * pad + ncol * (W + gx) - gx, h: y - 18 + pad };
  }
  function drawMap(groups, links, hue) {
    cleanupMap();
    const wrapEl = h('div', { class: 'fr-wrap' });
    tone(wrapEl, hue);
    const svg = sv('svg', { class: 'fr-svg', role: 'group', 'aria-label': 'The map. Drag to move, pinch or scroll to zoom.' });
    const layer = sv('g');
    svg.append(sv('defs', null,
      sv('marker', { id: 'fr-m-thin', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 8, markerHeight: 8, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, sv('path', { class: 'fr-arrow-thin', d: 'M0 1 L10 5 L0 9 Z' })),
      sv('marker', { id: 'fr-m-imp', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 11, markerHeight: 11, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, sv('path', { class: 'fr-arrow-imp', d: 'M0 0.5 L10 5 L0 9.5 Z' })),
      sv('marker', { id: 'fr-m-would', viewBox: '0 0 10 10', refX: 9.4, refY: 5, markerWidth: 12, markerHeight: 12, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, sv('path', { class: 'fr-arrow-would', d: 'M1 1 L9 5 L1 9' })),
    ), layer);
    const zIn = h('button', { type: 'button', 'aria-label': 'Zoom in' }, '+');
    const zOut = h('button', { type: 'button', 'aria-label': 'Zoom out' }, '−');
    const zFit = h('button', { type: 'button', 'aria-label': 'Show the whole map' }, 'All');
    wrapEl.append(svg, panel);
    // The zoom buttons sit above the drawing, not on it, so they never cover a box.
    view.append(h('div', { class: 'fr-zoom', role: 'group', 'aria-label': 'Zoom' }, h('span', { class: 'fr-zoom-hint' }, 'Drag to move. Tap a box to read about it.'), zIn, zOut, zFit), wrapEl);

    let lay = null;
    let ncol = 0;
    const edgeEls = [];
    const build = () => {
      const full = svg.clientWidth || 800;
      ncol = cols(full - panelInset({ w: full, h: svg.clientHeight || 600 }).r);
      lay = layout(groups, ncol);
      layer.replaceChildren();
      edgeEls.length = 0;
      for (const b of lay.bands) {
        const band = sv('g', null, sv('rect', { class: 'fr-area-band', x: b.x, y: b.y, width: b.w, height: b.h, rx: 14 }), sv('text', { class: 'fr-area-name', x: b.x + 14, y: b.y + 20 }, b.title));
        if (b.hue != null) tone(band, b.hue);
        if (b.blurb) band.append(sv('text', { class: 'fr-area-blurb', x: b.x + 14, y: b.y + 34 }, wrap(plainOf(b.blurb), Math.floor(b.w / 6.1), 1)[0]));
        layer.append(band);
      }
      const eg = sv('g', { 'aria-hidden': 'true' });
      for (const e of links) {
        const a = lay.pos.get(e.from);
        const b = lay.pos.get(e.to);
        if (!a || !b) continue;
        const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
        const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
        // Lines end exactly on the borders; an arrow head stops 1.5 units short so its tip touches the stroke.
        const p = borderPoint(a, cb.x, cb.y, e.rel === 'equivalent' ? 1.5 : 0);
        const q = borderPoint(b, ca.x, ca.y, e.rel === 'analogy' || e.rel === 'tree' ? 0 : 1.5);
        const head = e.rel === 'analogy' || e.rel === 'tree' ? null : e.rel === 'would-imply' ? 'fr-m-would' : e.rel === 'implies' || e.rel === 'equivalent' ? 'fr-m-imp' : 'fr-m-thin';
        const path = sv('path', { class: 'fr-edge', 'data-rel': e.rel, 'data-from': e.from, 'data-to': e.to, d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)} L${q.x.toFixed(1)} ${q.y.toFixed(1)}`, 'marker-end': head ? `url(#${head})` : null, 'marker-start': e.rel === 'equivalent' ? 'url(#fr-m-imp)' : null });
        eg.append(path);
        edgeEls.push(path);
      }
      layer.append(eg);
      for (const gr of groups) for (const n of gr.items) layer.append(drawNode(n, lay.pos.get(n.id)));
      vp.setContent(lay.w, lay.h);
      markSelection();
    };
    const fitAll = (animate) => {
      const s = vp.size();
      const inset = panelInset(s);
      const room = s.w - inset.r;
      const k = Math.min(1, (room - 12) / lay.w);
      // Fit the width; a tall field starts at its top and is panned down.
      if (lay.h * k <= s.h - inset.b) vp.fit({ x: 0, y: 0, w: lay.w, h: lay.h }, { pad: 6, maxK: 1, animate, inset });
      else vp.set({ k, x: (room - lay.w * k) / 2, y: 6 }, { animate });
    };
    vp = createViewport(svg, layer, { reduced, maxK: 2.4, onTap: (target) => { const g = target.closest && target.closest('.fr-node'); if (g) select(g.dataset.id); } });
    build();
    fitAll(false);
    const key = (e) => {
      const g = e.target.closest && e.target.closest('.fr-node');
      if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.id); }
      else if (e.key === 'Escape' && state.sel) closePanel();
    };
    svg.addEventListener('keydown', key);
    zIn.addEventListener('click', () => vp.zoomBy(1.3));
    zOut.addEventListener('click', () => vp.zoomBy(1 / 1.3));
    zFit.addEventListener('click', () => fitAll(true));
    let lastW = svg.clientWidth;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      const wNow = svg.clientWidth;
      if (!wNow || wNow === lastW) return;
      lastW = wNow;
      if (cols(wNow) !== ncol) { build(); fitAll(false); } else vp.setContent(lay.w, lay.h);
    }) : null;
    if (ro) ro.observe(svg);
    reveal = (id) => {
      const b = lay.pos.get(id);
      if (!b) return;
      const inset = panelInset(vp.size());
      vp.reveal({ x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20 }, { inset, pad: 10, animate: true });
    };
    paintEdges = () => {
      const sel = state.sel;
      for (const p of edgeEls) {
        const a = byId.get(p.dataset.from);
        const b = byId.get(p.dataset.to);
        const lit = state.follow ? true : sel && (p.dataset.from === sel || p.dataset.to === sel);
        const offEdge = !shown(a) || !shown(b);
        p.classList.toggle('is-lit', !!lit && !offEdge);
        p.classList.toggle('is-dim', offEdge || (!!sel && !lit));
      }
    };
    cleanupMap = () => { if (ro) ro.disconnect(); if (vp) vp.destroy(); vp = null; reveal = () => {}; paintEdges = () => {}; cleanupMap = () => {}; };
    paintEdges();
  }
  let reveal = () => {};
  let paintEdges = () => {};
  // The part of the drawing an open panel covers: the right side on a wide screen, the lower part on a phone.
  function panelInset(size) {
    if (panel.hidden || !panel.isConnected) return { l: 0, t: 0, r: 0, b: 0 };
    if (isPhone()) return { l: 0, t: 0, r: 0, b: Math.round(size.h * 0.62) };
    const r = Math.min(400, size.w - 12);
    return { l: 0, t: 0, r: size.w - r < 200 ? 0 : r, b: 0 };
  }
  function markSelection() {
    const near = new Set();
    if (state.sel && !state.follow) for (const e of [...(outE.get(state.sel) || []), ...(inE.get(state.sel) || [])]) { near.add(e.from); near.add(e.to); }
    for (const g of view.querySelectorAll('.fr-node')) {
      const n = byId.get(g.dataset.id);
      g.classList.toggle('is-sel', g.dataset.id === state.sel);
      g.classList.toggle('is-off', !shown(n));
      g.classList.toggle('is-dim', !!state.sel && !state.follow && shown(n) && !near.has(n.id) && n.id !== state.sel);
      g.setAttribute('aria-pressed', g.dataset.id === state.sel ? 'true' : 'false');
    }
    paintEdges();
  }
  function select(id) {
    const n = byId.get(id);
    if (!n) return;
    if (state.sel === id) { closePanel(); return; }
    state.sel = id;
    fillPanel(n);
    markSelection();
    reveal(id);
    setRoute();
  }

  // ---- the three views
  function fieldsView() {
    const grid = h('div', { class: 'fr-grid' });
    for (const f of FIELDS) {
      const mine = results.filter((n) => n.field === f.id);
      const count = (s) => mine.filter((n) => n.status === s).length;
      const openBtn = h('button', { type: 'button', class: 'fr-card-open' }, h('b', null, f.name), h('span', null, f.blurb));
      openBtn.addEventListener('click', () => go({ field: f.id, sel: null, follow: null }));
      const cells = h('div', { class: 'fr-cells', role: 'img', 'aria-label': STATUSES.filter((s) => count(s.id)).map((s) => `${count(s.id)} ${s.label.toLowerCase()}`).join(', ') },
        mine.map((n) => { const m = mark(n.status, shown(n) ? '' : 'is-off'); m.title = n.name; return m; }));
      const proved = count('proved') + count('proved-formalized');
      const gaps = mine.filter((n) => GAP_STATUSES.includes(n.status));
      const contested = count('disputed');
      const card = tone(h('article', { class: 'fr-card' }, openBtn, cells,
        h('p', { class: 'fr-count' }, h('b', null, String(mine.length)), ' statements: ', h('b', null, String(proved)), ' proved, ', h('b', null, String(gaps.length)), gaps.length === 1 ? ' gap' : ' gaps', contested ? `, ${contested} contested` : '', '.')), f.hue);
      if (state.filter.size) {
        const list = mine.filter(shown);
        if (list.length) card.append(h('ul', { class: 'fr-gaps' }, list.map((n) => { const b = h('button', { type: 'button', class: 'fr-gap' }, mark(n.status), n.name); b.addEventListener('click', () => go({ field: f.id, sel: n.id, follow: null })); return h('li', null, b); })));
        else card.append(h('p', { class: 'fr-count' }, 'Nothing of that kind here.'));
      }
      grid.append(card);
    }
    view.append(grid);
  }
  function fieldView(f) {
    const back = h('button', { type: 'button', class: 'btn' }, '← All fields');
    back.addEventListener('click', () => go({ field: null, sel: null, follow: null }));
    view.append(tone(h('div', { class: 'fr-head' }, back, h('h2', null, f.name), rich(h('p', null), byId.get(f.id).blurb)), f.hue));
    const groups = (kids.get(f.id) || []).map((a) => ({ title: a.name, blurb: a.blurb, items: (kids.get(a.id) || []).flatMap((n) => [n, ...(kids.get(n.id) || [])]) })).filter((g) => g.items.length);
    const here = new Set(groups.flatMap((g) => g.items.map((n) => n.id)));
    const links = [
      ...edges.filter((e) => here.has(e.from) && here.has(e.to)),
      ...groups.flatMap((g) => g.items.filter((n) => n.level === 3 && !edges.some((e) => (e.from === n.id && e.to === n.parent) || (e.to === n.id && e.from === n.parent))).map((n) => ({ from: n.parent, to: n.id, rel: 'tree' }))),
    ];
    drawMap(groups, links, f.hue);
    const mine = results.filter((n) => n.field === f.id);
    const gaps = mine.filter((n) => GAP_STATUSES.includes(n.status));
    const contested = mine.filter((n) => n.status === 'disputed');
    const chip = (n) => { const b = h('button', { type: 'button', class: 'fr-gap' }, mark(n.status), n.name); b.addEventListener('click', () => { select(n.id); view.querySelector('.fr-wrap').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }); return h('li', null, b); };
    const under = h('section', { class: 'fr-under', 'aria-label': 'Gaps in this field' }, h('h3', null, gaps.length ? `Gaps in this field (${gaps.length})` : 'No open questions are listed for this field'));
    if (gaps.length) under.append(h('p', null, 'Open problems and conjectures. Nobody knows a proof of these; some may be false.'), h('ul', { class: 'fr-gaps' }, gaps.map(chip)));
    if (contested.length) under.append(h('h3', null, `Contested (${contested.length})`), h('p', null, 'A proof or a disproof has been claimed and is not confirmed, or experts disagree.'), h('ul', { class: 'fr-gaps' }, contested.map(chip)));
    view.append(under);
  }
  function followView(start) {
    const f = fieldById(start.field);
    const unsettled = UNSETTLED.has(start.status);
    const back = h('button', { type: 'button', class: 'btn' }, `← ${f.name}`);
    back.addEventListener('click', () => go({ field: start.field, sel: start.id, follow: null }));
    // Breadth first along 'would-imply', 'implies' and 'equivalent' links, across every field.
    const layers = [[start]];
    const seen = new Set([start.id]);
    for (let d = 0; d < 6 && layers[d].length; d++) {
      const next = [];
      for (const n of layers[d]) for (const { to } of followOut(n.id)) if (!seen.has(to)) { seen.add(to); next.push(byId.get(to)); }
      if (!next.length) break;
      layers.push(next);
    }
    const links = edges.filter((e) => FOLLOW_RELS.has(e.rel) && seen.has(e.from) && seen.has(e.to));
    view.append(tone(h('div', { class: 'fr-head' }, back, h('h2', null, unsettled ? `If “${start.name}” were true` : `What follows from “${start.name}”`),
      h('p', null, unsettled
        ? 'Nothing below is established by this map. Every arrow starts from a statement that is not proved; a box marked proved was proved another way.'
        : 'Arrows are implications and equivalences. Read the status of the starting statement first: an arrow is only as strong as where it starts.')), f.hue));
    const groups = layers.map((items, d) => ({ title: d === 0 ? 'Start here' : d === 1 ? (unsettled ? 'Would follow directly' : 'Follows directly') : `${d} steps on`, blurb: '', hue: f.hue, items }));
    drawMap(groups, links, f.hue);
  }

  function render() {
    cleanupMap();
    view.replaceChildren();
    panel.hidden = true;
    const sel = state.sel ? byId.get(state.sel) : null;
    if (sel) fillPanel(sel);          // first, so the drawing is laid out in the room the panel leaves
    if (state.follow) followView(byId.get(state.follow));
    else if (state.field) fieldView(fieldById(state.field));
    else fieldsView();
    if (sel) { markSelection(); requestAnimationFrame(() => { if (!dead) reveal(sel.id); }); }
    paintFilter();
  }
  function paintFilter() {
    const g = gapsOn();
    gapBtn.setAttribute('aria-pressed', g ? 'true' : 'false');
    allBtn.hidden = !state.filter.size;
    keyBtns.forEach((b) => b.setAttribute('aria-pressed', state.filter.has(b.dataset.s) ? 'true' : 'false'));
    root.dataset.filter = state.filter.size ? 'on' : 'off';
  }
  // The filter changed: the field grid is rebuilt (its lists change); a drawing only re-marks its boxes.
  function refresh() {
    if (!state.field) render(); else { markSelection(); paintFilter(); }
    setRoute();
    status.textContent = state.filter.size ? `Showing only: ${STATUSES.filter((s) => state.filter.has(s.id)).map((s) => s.label.toLowerCase()).join(', ')}.` : 'Showing everything.';
  }
  function go(next) {
    const sameView = next.field === state.field && !next.follow && !state.follow;
    Object.assign(state, next);
    if (sameView && state.field && state.sel && view.querySelector(`.fr-node[data-id="${state.sel}"]`)) { const id = state.sel; state.sel = null; select(id); return; }
    render();
    setRoute();
    const wrapEl = view.querySelector('.fr-wrap');
    if (next.sel && wrapEl) wrapEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }

  render();
  setRoute();
  return unmount;
}
