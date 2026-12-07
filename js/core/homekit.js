// js/core/homekit.js — the pieces the three new home pages share (Test 2, Final, Riemann): header, finder, the
// "n lines" panel, the story-map panel with thread legend and problem dots, guide-block rendering, tool cards.
// Owner: UI agent. Data strings go through rich() / textContent only.
import { h, sv, rich, richEl, titleEl, texBlock, addStyle, plainOf, safe } from './rich.js';
import { layoutStory, renderStory, lightThread, STORY_CSS } from './storymap.js';
import { isTicked, countTicked, dataTable } from './reveal.js';
import { get, list, problems, routeOf, GUIDE } from '../data/index.js';
import { stationById, threadLabel, ALL_THREADS } from '../registry.js';

export const HOME_CSS = `${STORY_CSS}
.hk-hero { display: grid; gap: var(--space-3); grid-template-columns: minmax(0, 1fr); margin-bottom: var(--space-4); }
.hk-hero > * { min-width: 0; }
.hk-hero .station-header { margin-bottom: 0; }
.hk-hero .panel { margin: 0; }
.hk-hero-title { font-size: 1.15rem; margin: 0 0 var(--space-2); }
.hk-hero-say { margin: var(--space-2) 0; color: var(--text-muted); font-size: 0.95rem; min-height: 2.7em; }
.hk-hero-presets { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 2px; scrollbar-width: thin; }
.hk-hero-presets .chip { flex: none; }
.hk-hero-host { min-height: 12rem; }
.hk-hero-host .viz-split { grid-template-columns: minmax(0, 1fr); }
.hk-hero-host .viz-caption { display: none; }
.hk-hero .station-lede { margin-bottom: var(--space-2); }
.hk-cta { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.hk-cta .btn-primary { font-size: 1.05rem; }
.hk-cta-sub { color: var(--text-muted); font-size: 0.9rem; }
@media (max-width: 47.99rem) {
  .hk-hero { gap: var(--space-2); }
  .hk-hero .station-header h1 { margin-bottom: var(--space-1); }
  .hk-hero .station-lede { font-size: 1rem; line-height: 1.45; }
  .hk-cta .btn-primary { flex: 1 1 100%; justify-content: center; }
  .hk-hero-panel { padding: var(--space-3); }
  .hk-hero-say { font-size: 0.9rem; margin: var(--space-1) 0; min-height: 0; }
  .hk-hero-host .walk-formula, .hk-hero-host > .viz > .tex-block, .hk-hero-host .table-scroll, .hk-hero-host .exp-mapper .viz-controls { display: none; }
  .hk-hero-title { font-size: 1rem; margin-bottom: var(--space-1); }
}
@media (min-width: 64rem) {
  .hk-hero { grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr); grid-template-rows: auto 1fr; grid-template-areas: "head pic" "plan pic"; align-items: start; gap: var(--space-4); }
  .hk-hero-noplan { grid-template-rows: auto; grid-template-areas: "head pic"; align-items: start; }
  .hk-hero-head { grid-area: head; } .hk-hero-pic { grid-area: pic; } .hk-hero-plan { grid-area: plan; }
  .hk-hero-host .plane { --plane-max-width: 30rem; }
  .hk-hero-host .two-planes { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}
.hk-plan-card { border-top: 4px solid var(--accent); }
.hk-plan-card:focus { outline: none; }
.hk-plan-card:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.hk-plan-head { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: baseline; justify-content: space-between; }
.hk-plan-head h2 { margin: 0; }
.hk-plan-meter { display: grid; gap: var(--space-1); margin: var(--space-2) 0 var(--space-3); }
.hk-check-status { margin: 0; color: var(--text-muted); font-size: 0.92rem; font-variant-numeric: tabular-nums; }
.hk-check { margin: 0; padding: 0; list-style: none; display: grid; }
.hk-check > li { border-top: 1px solid var(--border); padding: var(--space-1) 0; }
.hk-check-row { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) auto; gap: var(--space-2); align-items: start; min-height: var(--tap); padding: 0.55rem 0 0.3rem; cursor: pointer; }
.hk-check-row input { width: 1.4rem; height: 1.4rem; margin-top: 0.1rem; }
.hk-check-min { font-family: var(--font-mono); font-size: 0.86rem; color: var(--text-muted); white-space: nowrap; padding-top: 0.15rem; font-variant-numeric: tabular-nums; }
.hk-check > li.is-done .hk-check-text { color: var(--text-muted); text-decoration: line-through; text-decoration-color: var(--border-strong); }
.hk-check-links { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); padding: 0 0 var(--space-1) calc(1.6rem + var(--space-2)); font-size: 0.92rem; }
.hk-check-links a { display: inline-flex; align-items: center; min-height: 2rem; font-weight: 600; }
.hk-check-reset { border: 0; background: none; padding: 0.3rem 0; color: var(--text-muted); font: inherit; font-size: 0.86rem; text-decoration: underline; cursor: pointer; min-height: 2rem; }
.hk-check-reset[hidden] { display: none; }
.hk-more { display: inline-flex; align-items: center; min-height: 2rem; font-weight: 600; font-size: 0.92rem; }
.hk-actions { margin-top: var(--space-2); }
.hk-epigraph p { margin: 0 0 var(--space-1); font-family: var(--font-display); font-size: 1.2rem; }
.hk-lines { margin: var(--space-3) 0 0; padding: 0; list-style: none; display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); }
.hk-lines > li { padding-left: var(--space-3); border-left: 4px solid var(--tone, var(--border-strong)); min-width: 0; }
.hk-lines h3 { margin: 0 0 var(--space-1); }
.hk-lines p { margin: 0 0 var(--space-2); }
.hk-line-num { margin-right: var(--space-1); font-family: var(--font-mono); color: var(--tone); }
.hk-lines .chips .chip, .hk-plan .chips .chip, .hk-small-chips .chip { min-height: 2rem; font-size: 0.88rem; }
.hk-band-title { margin: var(--space-3) 0 0; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); }
.hk-finder-row { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: end; }
.hk-finder-row .field { flex: 1 1 18rem; }
.hk-finder-row input { width: 100%; }
.hk-finder-status { margin: var(--space-2) 0 0; color: var(--text-muted); font-size: 0.92rem; }
.hk-finder-status:empty { margin: 0; }
.hk-results { margin: var(--space-2) 0 0; padding: 0; list-style: none; display: grid; gap: var(--space-1); }
.hk-results:empty { margin: 0; }
.hk-result a { display: grid; grid-template-columns: 5.6rem minmax(0, 1fr) auto; gap: var(--space-2); align-items: center; min-height: var(--tap);
  padding: var(--space-1) var(--space-2); border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); text-decoration: none; }
.hk-result a:hover { background: var(--surface-2); }
.hk-kind { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--tone, var(--text-muted)); }
.hk-result[data-kind="problem"] { --tone: var(--accent); }
.hk-result[data-kind="trick"] { --tone: var(--polar); }
.hk-result[data-kind="proc"] { --tone: var(--input); }
.hk-result[data-kind="proof"] { --tone: var(--output); }
.hk-result[data-kind="place"] { --tone: var(--cart); }
.hk-result .hk-text { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.hk-result .hk-text b { font-weight: 700; }
.hk-result .hk-where { color: var(--text-muted); font-size: 0.86rem; white-space: nowrap; }
.hk-empty { padding: var(--space-2); color: var(--text-muted); overflow-wrap: anywhere; }
@media (max-width: 30rem) { .hk-result a { grid-template-columns: 4.6rem minmax(0, 1fr); } .hk-result .hk-where { grid-column: 2; white-space: normal; } }
.hk-map-host { width: 100%; min-width: 0; }
.hk-swatch { flex: none; }
.hk-swatch .swatch-line { stroke: var(--tone); stroke-width: 3; stroke-linecap: round; }
.hk-legend { margin: var(--space-3) 0 var(--space-1); }
.hk-thread-note { margin: 0 0 var(--space-3); min-height: 1.4em; color: var(--text-muted); font-size: 0.95rem; }
.hk-progress { margin: var(--space-3) 0 0; display: grid; gap: var(--space-1); }
.hk-plan { margin: 0; padding-left: 1.4rem; display: grid; gap: var(--space-3); }
.hk-plan .chips { margin-top: var(--space-1); }
.hk-tools { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); margin: 0; padding: 0; list-style: none; }
.hk-tool { display: grid; grid-template-columns: 2.6rem minmax(0, 1fr); gap: var(--space-2) var(--space-3); align-items: start; height: 100%; padding: var(--space-3);
  border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; box-shadow: var(--shadow); }
.hk-tool:hover { background: var(--surface-2); border-color: var(--border-strong); }
.hk-tool svg { width: 2.4rem; height: 2.4rem; fill: none; stroke: var(--accent); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.hk-tool b { display: block; font-family: var(--font-display); font-size: 1.08rem; }
.hk-tool span { color: var(--text-muted); font-size: 0.92rem; }
.hk-blocks > :first-child { margin-top: 0; }
.hk-blocks ol, .hk-blocks ul { padding-left: 1.4rem; display: grid; gap: var(--space-2); }
.hk-key { padding: var(--space-2) var(--space-3); border-left: 4px solid var(--accent); background: var(--surface-2); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
`;

// ---------------------------------------------------------------- hero: text beside (phones: above) one picture
// A home opens with its title, one sentence, the main action and the picture, all on the first screen. On wide
// screens the plan sits under the text and the picture beside both.
export function heroGrid({ id = 'home-hero', head, picture, plan = null } = {}) {
  return h('div', { class: `hk-hero${plan ? '' : ' hk-hero-noplan'}`, id }, h('div', { class: 'hk-hero-head' }, head), picture ? h('div', { class: 'hk-hero-pic' }, picture) : null, plan ? h('div', { class: 'hk-hero-plan' }, plan) : null);
}

// A lazily loaded widget with a row of preset chips. presets: [{ id, label, say, module? }]. Returns { el, destroy }.
export function heroPicture(ctx, { id = 'home-walk', title, presets, load, tidy, mountOpts = () => ({}) } = {}) {
  let cur = presets[0].id;
  let mod = null;
  let offViz = null;
  let alive = true;
  const host = h('div', { class: 'hk-hero-host', id: `${id}-host` }, h('p', { class: 'muted' }, 'Loading the picture…'));
  const say = h('p', { class: 'hk-hero-say', id: `${id}-say` });
  const chips = h('div', { class: 'chips hk-hero-presets', role: 'group', 'aria-label': 'Which picture', id: `${id}-presets` });
  const btns = new Map();
  const show = () => {
    for (const [k, b] of btns) b.setAttribute('aria-pressed', String(k === cur));
    say.replaceChildren(); rich(say, (presets.find((x) => x.id === cur) || {}).say || '');
    if (!mod) return;
    if (offViz) { safe(offViz); offViz = null; }
    host.replaceChildren();
    offViz = safe(() => mod.mount(host, { ctx, place: null, preset: cur, ...mountOpts(cur) }));
    if (tidy) safe(() => tidy(host));
  };
  for (const p of presets) {
    const b = h('button', { type: 'button', class: 'chip', id: `${id}-${p.id}`, 'aria-pressed': 'false' }, titleEl('span', null, p.label));
    b.addEventListener('click', () => { cur = p.id; show(); });
    btns.set(p.id, b);
    chips.append(b);
  }
  const el = h('section', { class: 'panel hk-hero-panel', id, 'aria-labelledby': `${id}-title` },
    h('h2', { id: `${id}-title`, class: 'hk-hero-title' }, title), presets.length > 1 ? h('div', { class: 'hk-hero-presets-wrap' }, chips) : null, say, host);
  show();
  const timer = setTimeout(() => {
    load().then((m) => { if (!alive) return; mod = m; show(); })
      .catch((err) => { host.replaceChildren(h('p', { class: 'callout' }, 'The picture could not start in this browser. The rest of the page still works.')); console.warn('[mv] the home picture did not load', err); });
  }, 40);
  return { el, destroy: () => { alive = false; clearTimeout(timer); if (offViz) safe(offViz); } };
}

// ---------------------------------------------------------------- the plan as a checklist
// steps: [{ text (Rich), minutes, links: [node] }]. Ticks are kept per viewer under `storeKey` (a map index -> true).
export function planChecklist(ctx, { id = 'home-plan', title, steps, storeKey, note = null } = {}) {
  const read = () => { const m = safe(() => ctx.store.get(storeKey, {}), {}); return m && typeof m === 'object' ? m : {}; };
  const total = steps.reduce((a, st) => a + (st.minutes || 0), 0);
  const status = h('p', { class: 'hk-check-status', id: `${id}-status`, role: 'status' });
  const bar = h('div', { class: 'progress-bar', role: 'img' }, h('i'));
  const ol = h('ol', { class: 'hk-check', id: `${id}-list` });
  const boxes = [];
  const paint = () => {
    const m = read();
    let done = 0;
    let left = 0;
    steps.forEach((st, i) => { const on = m[i] === true; boxes[i].checked = on; boxes[i].closest('li').classList.toggle('is-done', on); if (on) done++; else left += st.minutes || 0; });
    status.textContent = done === steps.length ? 'All done. Sleep.' : `${done} of ${steps.length} done · ${left} min left of ${total}`;
    bar.style.setProperty('--pct', `${((100 * (total - left)) / (total || 1)).toFixed(0)}%`);
    bar.setAttribute('aria-label', `${done} of ${steps.length} steps done`);
    reset.hidden = done === 0;
  };
  steps.forEach((st, i) => {
    const cb = h('input', { type: 'checkbox', id: `${id}-step-${i + 1}` });
    cb.addEventListener('change', () => { const m = { ...read() }; if (cb.checked) m[i] = true; else delete m[i]; safe(() => ctx.store.set(storeKey, m, { persist: true })); paint(); });
    boxes.push(cb);
    const label = h('label', { class: 'hk-check-row', for: cb.id }, cb, richEl('span', { class: 'hk-check-text' }, st.text), st.minutes ? h('span', { class: 'hk-check-min' }, `${st.minutes} min`) : null);
    ol.append(h('li', null, label, st.links && st.links.length ? h('div', { class: 'hk-check-links' }, st.links) : null));
  });
  const reset = h('button', { type: 'button', class: 'hk-check-reset', id: `${id}-reset` }, 'Clear ticks');
  reset.addEventListener('click', () => { safe(() => ctx.store.set(storeKey, {}, { persist: true })); paint(); });
  const el = h('section', { class: 'panel hk-plan-card', id, 'aria-labelledby': `${id}-title`, tabindex: '-1' },
    h('div', { class: 'hk-plan-head' }, h('h2', { id: `${id}-title` }, title), reset), h('div', { class: 'hk-plan-meter' }, status, bar), ol, note);
  paint();
  return el;
}
// "Read the four lines. (5 min)" -> { text: 'Read the four lines.', minutes: 5 }
export function splitMinutes(text) {
  const m = /\s*\((\d+)\s*min\)\s*$/.exec(String(text));
  return m ? { text: String(text).slice(0, m.index), minutes: Number(m[1]) } : { text: String(text), minutes: 0 };
}
// A link that scrolls to a section of the same page (and moves focus there).
export function jumpLink(ctx, targetId, label, attrs = {}) {
  return h('a', { href: ctx.href('home'), ...attrs, onclick: (e) => { const t = document.getElementById(targetId); if (!t) return; e.preventDefault(); t.scrollIntoView({ block: 'start', behavior: 'auto' }); safe(() => t.focus({ preventScroll: true })); } }, label);
}

export function homeStyle(name, extra = '') {
  return addStyle(name, HOME_CSS + extra);
}

// A chip whose label may carry an exponent (e^z). The label sits in one span, so the chip's flex gap cannot split it.
export function chipLink(attrs, text) {
  return h('a', attrs, titleEl('span', null, text));
}

// ---------------------------------------------------------------- header
export function homeHeader(ctx, { id = 'home', title, tagline, threads = [], actions = [], before = null } = {}) {
  const badges = h('ul', { class: 'thread-badges', 'aria-label': 'The story threads' });
  for (const tid of threads) {
    const th = ALL_THREADS.find((t) => t.id === tid);
    if (th) badges.append(h('li', null, h('span', { class: 'thread-badge', 'data-thread': th.id, title: th.summary }, titleEl('span', null, threadLabel(th)))));
  }
  const row = h('div', { class: 'row hk-actions' });
  for (const a of actions) row.append(titleEl('a', { class: `btn${a.primary ? ' btn-primary' : ''}`, id: `${id}-${a.id}`, href: ctx.href(a.route) }, a.label));
  return h('header', { class: 'station-header' }, before, titleEl('h1', null, title), richEl('p', { class: 'station-lede' }, tagline || ''),
    threads.length ? badges : null, actions.length ? row : null);
}

// ---------------------------------------------------------------- finder
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9.#∮∫σζπε]+/g, ' ').replace(/\s+/g, ' ').trim();
const KIND_WORD = { problem: 'problem', trick: 'trick', proc: 'procedure', proof: 'proof', place: 'place' };

function shortSource(p) {
  const s = p.source || {};
  if (p.t1) return p.t1;
  if (s.kind === 'review') return `Review ${String(s.cat || '').replace(/^Complex /, '').replace(/Fundamental Theorem of Calculus/, 'FTC').replace(/Cauchy’s Integral Formula/, 'CIF').replace(/Cauchy’s Theorem/, 'Cauchy').replace(/Exponential & Logarithm/, 'Exp & Log')} #${s.n ?? ''}`;
  return String(s.label || p.id).replace(/^RH (demo|practice): /, '');
}

// One flat search index for a focus: problems, tricks, procedures, proof types, places.
export function buildIndex(focus, ctx) {
  const items = [];
  const placeName = (id) => { const pl = get('place', id); const st = stationById(id); return pl ? pl.short || pl.title : st ? st.title.split(':')[0] : ''; };
  for (const p of safe(() => problems({ focus }), [])) {
    const label = (p.source && p.source.label) || p.id;
    items.push({ kind: 'problem', id: p.id, head: shortSource(p), text: plainOf(p.statement), where: placeName(p.place), route: p.t1 ? p.route : routeOf('problem', p.id),
      strong: norm(`${label} ${p.id} ${p.t1 || ''}`), hay: norm(`${plainOf(p.statement)} ${p.idea || ''} ${placeName(p.place)} ${(p.source && p.source.cat) || ''}`) });
  }
  for (const t of safe(() => list('trick', focus), [])) {
    items.push({ kind: 'trick', id: t.id, head: `Trick ${t.n ?? ''}`.trim(), text: t.name, where: 'Tricks', route: routeOf('trick', t.id), strong: norm(`${t.name} trick ${t.n}`), hay: norm(`${plainOf(t.cue)} ${plainOf(t.move)}`) });
  }
  for (const p of safe(() => list('proc', focus), [])) {
    items.push({ kind: 'proc', id: p.id, head: 'Procedure', text: p.name, where: placeName(p.place), route: routeOf('proc', p.id), strong: norm(p.name), hay: norm(`${plainOf(p.when)} ${plainOf(p.result)}`) });
  }
  for (const p of safe(() => list('proof', focus), [])) {
    items.push({ kind: 'proof', id: p.id, head: 'Proof type', text: p.name, where: 'Proofs', route: routeOf('proof', p.id), strong: norm(p.name), hay: norm(`${plainOf(p.when)} ${plainOf(p.idea)}`) });
  }
  for (const st of ctx.stations || []) {
    if (st.id === 'home') continue;
    const pl = get('place', st.id);
    items.push({ kind: 'place', id: st.id, head: pl && pl.section ? `§ ${pl.section}` : 'Place', text: st.title, where: '', route: st.id, strong: norm(`${st.title} ${pl ? pl.section : ''}`), hay: norm(`${st.summary || ''} ${pl ? plainOf(pl.lede) : ''}`) });
  }
  return items;
}

const KIND_RANK = { problem: 0, proc: 1, trick: 2, proof: 3, place: 4 };
export function searchIndex(items, query, limit = 8) {
  const toks = norm(query).split(' ').filter(Boolean);
  if (!toks.length) return [];
  const out = [];
  for (const it of items) {
    let score = 0;
    let ok = true;
    for (const t of toks) {
      const inStrong = it.strong.includes(t);
      const inHay = it.hay.includes(t);
      if (!inStrong && !inHay) { ok = false; break; }
      score += inStrong ? (new RegExp(`(^| )${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`).test(it.strong) ? 8 : 5) : 1;
    }
    if (ok) out.push({ it, score });
  }
  out.sort((a, b) => b.score - a.score || KIND_RANK[a.it.kind] - KIND_RANK[b.it.kind]);
  return out.slice(0, limit).map((x) => x.it);
}

export function finderPanel(ctx, { id = 'home-finder', title = 'Find it', label = 'Type a word from the question', hint = '', tries = [], items = null, extra = null } = {}) {
  let index = items;
  const input = h('input', { type: 'search', id, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-describedby': `${id}-hint`, 'aria-controls': `${id}-results` });
  const results = h('ul', { class: 'hk-results', id: `${id}-results` });
  const status = h('p', { class: 'hk-finder-status', id: `${id}-status`, role: 'status' });
  const chips = h('div', { class: 'chips hk-small-chips', role: 'group', 'aria-label': 'Examples to try' });
  const run = () => {
    const q = input.value.trim();
    results.replaceChildren();
    if (!q) { status.textContent = ''; return; }
    if (!index) index = buildIndex(ctx.focus, ctx);
    const found = searchIndex(index, q);
    if (!found.length) {
      results.append(h('li', { class: 'hk-empty' }, `Nothing matches "${q.slice(0, 40)}". Try one word from the question, such as "radius", "Log" or "closed".`));
      status.textContent = 'No matches.';
      return;
    }
    for (const r of found) {
      const text = h('span', { class: 'hk-text' });
      if (r.kind === 'problem') text.append(r.text.slice(0, 150)); else text.append(titleEl('b', null, r.text));
      results.append(h('li', { class: 'hk-result', 'data-kind': r.kind },
        h('a', { href: ctx.href(r.route) }, h('span', { class: 'hk-kind' }, r.head || KIND_WORD[r.kind]), text, h('span', { class: 'hk-where' }, r.where || ''))));
    }
    status.textContent = `${found.length} ${found.length === 1 ? 'match' : 'matches'}.`;
  };
  input.addEventListener('input', run);
  for (const t of tries) {
    const b = h('button', { type: 'button', class: 'chip', id: `${id}-try-${norm(t).replace(/ /g, '-')}` }, t);
    b.addEventListener('click', () => { input.value = t; run(); input.focus(); });
    chips.append(b);
  }
  const panel = h('section', { class: 'panel', id: `${id}-panel`, 'aria-labelledby': `${id}-title` },
    h('h2', { id: `${id}-title` }, title),
    h('div', { class: 'hk-finder-row' }, h('div', { class: 'field' }, h('label', { for: id }, label), input)),
    h('p', { class: 'muted', id: `${id}-hint`, style: 'margin: var(--space-2) 0 var(--space-1)' }, hint), tries.length ? chips : null, status, results, extra);
  return panel;
}

// ---------------------------------------------------------------- "the whole test in n lines"
// lines: [{ n, thread, title, text, places: [stationId] }]
export function linesList(ctx, lines, { id = 'home-line', chipLabel, maxChips = 4, mapId = 'home-map-panel' } = {}) {
  const ol = h('ol', { class: 'hk-lines' });
  for (const it of lines) {
    const chips = h('div', { class: 'chips' });
    const ids = (it.places || []).filter((sid) => stationById(sid));
    if (ids.length > maxChips) {
      // Many places: one link to the map with this thread lit, instead of a stack of chips.
      chips.append(h('a', { class: 'hk-more', href: ctx.href(it.thread ? `home-${String(it.thread).toLowerCase()}` : 'home'), 'data-thread-link': it.thread || null,
        onclick: (e) => { const t = document.getElementById(mapId); const b = it.thread ? document.getElementById(`${mapId.replace(/-panel$/, '')}-thread-${it.thread}`) : null; if (!t) return; e.preventDefault(); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); t.scrollIntoView({ block: 'start' }); } },
        `${ids.length} places on the map`, h('span', { 'aria-hidden': 'true' }, ' →')));
    } else {
      for (const sid of ids) {
        const st = stationById(sid);
        const pl = get('place', sid);
        chips.append(chipLink({ class: 'chip', href: ctx.href(sid), 'data-station': sid }, chipLabel ? chipLabel(sid) : pl && pl.short ? pl.short : st.title.split(':')[0]));
      }
    }
    ol.append(h('li', { id: `${id}-${it.n}`, 'data-thread': it.thread },
      h('h3', null, h('span', { class: 'hk-line-num' }, String(it.n)), titleEl('span', null, it.title)), richEl('p', null, it.text), chips));
  }
  return ol;
}

// ---------------------------------------------------------------- the map
// opts: { id, title, intro, nodes [{ id, num, title, part, threads, dots }], threads [registry threads], parts { VI: '…' }, cols, kindOf, lit (thread id) }
export function mapPanel(ctx, opts) {
  const id = opts.id || 'home-map';
  const threads = opts.threads || [];
  let lit = opts.lit && threads.some((t) => t.id === opts.lit) ? opts.lit : null;
  const hint = opts.hint || 'Choose a thread to light its stops.';
  const note = h('p', { class: 'hk-thread-note', id: `${id}-thread-note`, role: 'status' }, hint);
  const legend = h('div', { class: 'chips hk-legend', id: `${id}-legend`, role: 'group', 'aria-label': 'Story threads' });
  const svg = sv('svg', { class: 'story-map', id, role: 'group' });
  const host = h('div', { class: 'hk-map-host', id: `${id}-host` }, svg);
  const btns = new Map();
  const allProblems = opts.nodes.flatMap((n) => n.dots || []);
  const progressText = h('span', { id: `${id}-progress-text` });
  const bar = h('div', { class: 'progress-bar', role: 'img' }, h('i'));
  const progress = h('div', { class: 'hk-progress', id: `${id}-progress` }, progressText, bar);

  const paintLit = () => {
    for (const [k, b] of btns) b.setAttribute('aria-pressed', String(k === lit));
    lightThread(svg, lit);
    const th = threads.find((t) => t.id === lit);
    note.textContent = th ? `${threadLabel(th)}. ${th.summary}` : hint;
  };
  for (const th of threads) {
    const swatch = sv('svg', { class: 'hk-swatch', viewBox: '0 0 36 10', width: 36, height: 10, 'aria-hidden': 'true', focusable: 'false', 'data-thread': th.id },
      sv('line', { class: 'swatch-line', x1: 1, y1: 5, x2: 35, y2: 5, 'stroke-dasharray': th.dash ? '6 4' : null }));
    const b = h('button', { type: 'button', class: 'chip', id: `${id}-thread-${th.id}`, 'data-thread': th.id, 'aria-pressed': 'false', title: th.summary }, swatch, titleEl('span', null, threadLabel(th)));
    b.addEventListener('click', () => { lit = lit === th.id ? null : th.id; paintLit(); });
    btns.set(th.id, b);
    legend.append(b);
  }
  const paintDots = () => {
    const done = new Set();
    for (const pid of allProblems) { const p = get('problem', pid); if (p && isTicked(ctx.store, p)) done.add(pid); }
    for (const c of svg.querySelectorAll('.pdot')) c.classList.toggle('is-done', done.has(c.getAttribute('data-problem')));
    const total = allProblems.length;
    progressText.textContent = total ? `${done.size} of ${total} problems ticked. A dot under a place is one problem; it fills when you tick it.` : '';
    bar.style.setProperty('--pct', total ? `${((100 * done.size) / total).toFixed(1)}%` : '0%');
    bar.setAttribute('aria-label', `${done.size} of ${total} problems done`);
    progress.hidden = !total;
  };
  let lastW = 0;
  const draw = () => {
    const w = Math.round(host.clientWidth || 0);
    if (!w || w === lastW) return;
    lastW = w;
    const g = layoutStory({ nodes: opts.nodes, threads, parts: opts.parts || {}, width: w, cols: opts.cols || 6 });
    renderStory(svg, g, {
      label: opts.label || 'The map',
      href: (sid) => ctx.href(sid),
      kindOf: opts.kindOf,
      ariaLabel: (n) => {
        const node = opts.nodes.find((x) => x.id === n.id) || {};
        const d = (node.dots || []).length;
        return `${node.num ? node.num + '. ' : ''}${plainOf(node.title || n.id)}${d ? `, ${d} problem${d === 1 ? '' : 's'}` : ''}`;
      },
    });
    paintLit();
    paintDots();
  };
  // Redraw on the next frame, not inside the observer: drawing changes the height of the host, and a resize made
  // inside a ResizeObserver callback is reported as a "ResizeObserver loop" error.
  let ro = null;
  let roFrame = 0;
  try { ro = new ResizeObserver(() => { if (!roFrame) roFrame = requestAnimationFrame(() => { roFrame = 0; safe(draw); }); }); ro.observe(host); } catch { /* drawn once below */ }
  const panel = h('section', { class: 'panel', id: `${id}-panel`, 'aria-labelledby': `${id}-title` },
    h('h2', { id: `${id}-title` }, opts.title || 'The map'), opts.intro ? richEl('p', { class: 'muted' }, opts.intro) : null,
    threads.length ? legend : null, threads.length ? note : null, host, progress, opts.after || null);
  requestAnimationFrame(() => safe(draw));
  return { el: panel, redraw: () => { lastW = 0; safe(draw); }, destroy: () => { if (ro) ro.disconnect(); if (roFrame) cancelAnimationFrame(roFrame); } };
}

// Nodes for the story map from station ids. dotsOf(stationId) -> [problemId]
export function storyNodes(ids, { dotsOf, numOf } = {}) {
  let n = 0;
  return ids.map((id) => stationById(id)).filter(Boolean).map((st) => {
    const pl = get('place', st.id);
    n += 1;
    return { id: st.id, num: numOf ? numOf(st, n) : String(n), title: pl && pl.short && st.part !== 'X' ? shortTitle(st.title) : shortTitle(st.title), part: st.part, threads: st.threads || [], dots: dotsOf ? dotsOf(st.id) : [] };
  });
}
// "Sequences: Trapped in the ε-Disk" keeps its whole title on the map; only very long ones are cut at the colon.
export function shortTitle(title) {
  const t = String(title || '');
  if (t.length <= 34) return t;
  const i = t.indexOf(':');
  return i > 0 ? t.slice(0, i) : t;
}
const SRC_ORDER = { review: 0, hw: 1, lecture: 2, text: 3, practice: 4 };
export function dotsFor(focus) {
  const by = new Map();
  for (const p of safe(() => problems({ focus }), [])) {
    if (p.t1 || !p.place) continue;
    if (!by.has(p.place)) by.set(p.place, []);
    by.get(p.place).push(p);
  }
  return (stationId) => (by.get(stationId) || []).slice().sort((a, b) => (SRC_ORDER[(a.source || {}).kind] ?? 9) - (SRC_ORDER[(b.source || {}).kind] ?? 9)).map((p) => p.id);
}

// ---------------------------------------------------------------- guide blocks (same data as the Google Doc)
// The blocks of a guide section that sit under one sub-heading (up to the next 'h' block).
export function guideUnder(sectionId, headingStart) {
  const sec = GUIDE.find((s) => s.id === sectionId);
  if (!sec) return [];
  const blocks = sec.blocks || [];
  const i = blocks.findIndex((b) => b.t === 'h' && String(b.text).toLowerCase().startsWith(String(headingStart).toLowerCase()));
  if (i < 0) return [];
  const out = [];
  for (let k = i + 1; k < blocks.length && blocks[k].t !== 'h'; k++) out.push(blocks[k]);
  return out;
}
export function renderBlocks(blocks, ctx, { stepExtras } = {}) {
  const box = h('div', { class: 'hk-blocks' });
  for (const b of blocks || []) {
    if (b.t === 'p' || b.t === 'note') box.append(richEl('p', b.t === 'note' ? { class: 'muted' } : null, b.text));
    else if (b.t === 'h') box.append(h('h3', null, b.text));
    else if (b.t === 'key') { const p = h('p', { class: 'hk-key' }, h('b', null, `${b.label}: `)); rich(p, b.text, { append: true }); box.append(p); }
    else if (b.t === 'list' || b.t === 'steps') {
      const l = h(b.t === 'steps' ? 'ol' : 'ul', b.t === 'steps' ? { class: 'hk-plan' } : null);
      (b.items || []).forEach((it, i) => {
        const li = h('li', null, richEl('span', null, it));
        const extra = stepExtras ? stepExtras(i, b) : null;
        if (extra) li.append(extra);
        l.append(li);
      });
      box.append(l);
    } else if (b.t === 'table') box.append(dataTable(b));
    else if (b.t === 'example') { const p = h('p', null, h('b', null, `${b.label}: `)); rich(p, b.text, { append: true }); box.append(p); }
  }
  return box;
}

// ---------------------------------------------------------------- tool cards
const ICONS = {
  tricks: 'M5 19l9-9M14 10l2-5 3 3-5 2M6 5v3M4.5 6.5h3M18 15v3M16.5 16.5h3',
  procedures: 'M5 6h2M10 6h9M5 12h2M10 12h9M5 18h2M10 18h9',
  proofs: 'M5 5h14v14H5zM8 10h8M8 14h5M15 16l1.5 1.5L19 14',
  mindmap: 'M12 5v4M12 9l-6 5M12 9l6 5M6 14v4M18 14v4M12 3.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3zM6 18.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3zM18 18.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3z',
  bank: 'M4 7h16v12H4zM4 7l2-3h12l2 3M9 12h6',
  guide: 'M6 4h9l3 3v13H6zM15 4v3h3M9 11h6M9 14h6M9 17h4',
  lab: 'M9 4h6M10 4v6l-5 9h14l-5-9V4',
  graph4d: 'M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8',
  problems: 'M5 5h14v14H5zM8 9l1.5 1.5L12 8M8 14l1.5 1.5L12 13M14 10h3M14 15h3',
};
export function toolCards(ctx, ids, { id = 'home-tools', notes = {} } = {}) {
  const ul = h('ul', { class: 'hk-tools', id });
  for (const tid of ids) {
    const st = stationById(tid);
    if (!st) continue;
    const icon = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, sv('path', { d: ICONS[tid] || ICONS.guide }));
    ul.append(h('li', null, h('a', { class: 'hk-tool', id: `${id}-${tid}`, href: ctx.href(tid) }, icon, h('div', null, h('b', null, st.title), h('span', null, notes[tid] || st.summary || '')))));
  }
  return ul;
}

export function moreLinks(ctx, links, label = 'More places') {
  const nav = h('nav', { class: 'station-links', 'aria-label': label });
  for (const l of links) {
    if (!l) continue;
    const a = h('a', { class: 'station-link', href: l.href || ctx.href(l.route), 'data-dir': l.dir || null, 'data-thread': l.thread || null }, titleEl('span', null, l.label));
    if (l.id) a.id = l.id;
    nav.append(a);
  }
  return nav;
}

export { texBlock };
