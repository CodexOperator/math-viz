// js/stations/t2-place.js — the generic Test 2 place page. All 12 places share it; it reads ctx.station.id.
// Sections (ARCHITECTURE 4.6): header · Say it · See it · When you see … do … · Tricks · Problems · Proof types ·
// From Test 1 · neighbours. Text renders first; the widget is loaded lazily after it.
import { h, rich, richEl, texBlock, titleEl, refChip, addStyle, safe, plainOf } from '../core/rich.js';
import { problemCard, procedureCard, focusCard, countTicked } from '../core/reveal.js';
import { get, problems, routeOf, isRh, PLACES, RH_PLACES } from '../data/index.js';
import { BRIDGES } from '../data/focus.js';
import { tidyViz } from '../viz/kit.js';
import { stationById, threadLabel, threadLinkPrefix, ALL_THREADS } from '../registry.js';

export const VIZ_MODULES = new Set(['walk', 'conv-disk', 'exp-mapper', 'loop', 'eps-disk', 'log-mapper', 'liouville', 'zeta', 'cif-mean', 'balance']);

// Pictures the UI adds on top of the data. RH places carry `viz: null` in the data (only a vizIdea); these are the
// ones that were cheap to build honestly from the course's walk. EXTRA presets are appended to a place's own list
// and may name their own module.
export const UI_VIZ = {
  'rh-arrows': { module: 'zeta', presets: [{ id: 'arrows', label: 'Slide σ and t' }, { id: 'arrows-zero', label: 'At the first zero' }] },
  'rh-series': { module: 'zeta', presets: [{ id: 'half-plane', label: 'Cross the line σ = 1' }] },
  'rh-zeta': { module: 'zeta', presets: [{ id: 'settles', label: 'σ = 2: the walk settles' }, { id: 'half-plane', label: 'σ = 1.3: slower' }] },
  'rh-wall': { module: 'zeta', presets: [{ id: 'wall', label: 'At the first zero' }, { id: 'spiral', label: 'σ = 1/2, t = 10' }] },
  'rh-zeros': { module: 'zeta', presets: [{ id: 'critical', label: '|ζ| up the critical line' }] },
  // Step 4's one checkable line: x/m + m is smallest at m = √x (critic r2-rh, P2-8).
  'rh-proof': { module: 'balance', title: 'See it: where the 1/2 comes from', presets: [{ id: 'balance', label: 'x/m + m' }] },
};
export const EXTRA_PRESETS = {
  cif: [{ id: 'mean', label: 'The loop averages f', module: 'cif-mean' }],
};
const FOLLOW_WORD = { yes: 'You can follow this', mostly: 'Mostly within reach', 'idea-only': 'The idea only', no: 'Beyond this course' };
const SOURCE_ORDER = { review: 0, hw: 1, lecture: 2, text: 3, practice: 4 };

const CSS = `
.place-say { margin: 0; padding: 0; list-style: none; counter-reset: say; display: grid; gap: var(--space-2); grid-template-columns: minmax(0, 1fr); }
.place-say li { min-width: 0; counter-increment: say; position: relative; padding: var(--space-2) var(--space-3) var(--space-2) 3rem; border-radius: var(--radius-sm); background: var(--surface-2); font-size: 1.12rem; line-height: 1.45; }
.place-say li::before { content: counter(say); position: absolute; left: var(--space-3); top: var(--space-2); font-family: var(--font-display); font-size: 1.3rem; font-weight: 700; color: var(--tone, var(--accent)); }
.place-formulas { display: grid; gap: var(--space-2); margin-top: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); }
.place-formula { padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-radius: var(--radius-sm); min-width: 0; }
.place-formula .tex-block { margin: 0; }
.place-formula figcaption { margin-top: 0.2rem; color: var(--text-muted); font-size: 0.85rem; }
.place-formula { margin: 0; }
.place-head-meta { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; margin-bottom: var(--space-2); }
.place-procs { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); }
.place-procs > .card { box-shadow: none; }
.place-viz-host { min-height: 6rem; }
.place-bridges { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); }
.place-bridges li { padding-left: var(--space-3); border-left: 4px solid var(--tone, var(--border-strong)); }
.place-count { color: var(--text-muted); font-size: 0.92rem; }
.place-see-slot { display: contents; }
.place-jump { display: inline-flex; align-items: center; min-height: 1.9rem; padding: 0 0.6rem; border: 1px solid var(--border-strong); border-radius: 999px; color: var(--text); font-size: 0.86rem; font-weight: 600; text-decoration: none; }
.place-jump:hover { background: var(--surface-2); }
.place-presets { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 2px; scrollbar-width: thin; }
.place-presets .chip { flex: none; }
@media (max-width: 47.99rem) {
  .place-header .station-lede { font-size: 1rem; }
  .place-header .thread-badges { display: flex; flex-wrap: wrap; gap: var(--space-1); }
}
.place-presets-wrap { position: relative; min-width: 0; }
.place-presets-wrap::after { content: ""; position: absolute; top: 0; right: 0; bottom: 2px; width: 1.6rem; pointer-events: none; background: linear-gradient(to right, transparent, var(--surface)); }
.place-presets { padding-right: 1.4rem; }
.place-fold > summary { display: flex; align-items: center; gap: var(--space-2); min-height: var(--tap); cursor: pointer; list-style: none; }
.place-fold > summary::-webkit-details-marker { display: none; }
.place-fold > summary h2 { margin: 0; }
.place-fold > summary::after { content: ""; flex: none; margin-left: auto; width: 0.6rem; height: 0.6rem; border-right: 2px solid var(--text-muted); border-bottom: 2px solid var(--text-muted); transform: rotate(45deg); transition: transform 160ms; }
.place-fold[open] > summary::after { transform: rotate(225deg); }
.place-fold[open] > summary { margin-bottom: var(--space-2); }
.place-fold-count { display: inline-grid; place-items: center; min-width: 1.5rem; height: 1.5rem; padding: 0 0.35rem; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border); color: var(--text-muted); font-size: 0.8rem; font-weight: 700; }
.place-fold[open] .place-fold-count { display: none; }
@media (prefers-reduced-motion: reduce) { .place-fold > summary::after { transition: none; } }
.place-jumpbar { display: flex; flex-wrap: nowrap; gap: var(--space-2); align-items: center; margin: 0 0 var(--space-3); overflow-x: auto; scrollbar-width: none; }
.place-jumpbar::-webkit-scrollbar { display: none; }
.place-jumpbar[hidden] { display: none; }
.place-jumpbar .kicker { flex: none; }
.place-jumpbar a { flex: none; display: inline-flex; align-items: center; min-height: var(--tap); padding: 0 0.8rem; border: 1px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); font-size: 0.9rem; font-weight: 600; text-decoration: none; }
.place-jumpbar a:hover { background: var(--surface-2); }
.place-walk { margin: var(--space-3) 0 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--input); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); }
.place-exp { display: inline-flex; padding: 0 0.5rem; border: 1px dashed var(--output); border-radius: 999px; color: var(--text); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; line-height: 1.7; }
`;

export function mount(el, ctx) {
  const off = [addStyle('t2-place', CSS)];
  const st = ctx.station;
  const place = get('place', st.id) || { id: st.id, title: st.title, lede: st.summary, say: [], formulas: [], procedures: [], tricks: [], proofs: [], threads: st.threads, section: null, viz: null };
  const href = ctx.href;
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : null;
  const list = safe(() => problems({ place: place.id, focus: ctx.focus === 't1' ? 't2' : ctx.focus }), [])
    .filter((p) => !p.t1)
    .sort((a, b) => (SOURCE_ORDER[(a.source || {}).kind] ?? 9) - (SOURCE_ORDER[(b.source || {}).kind] ?? 9) || ((a.source || {}).n || 0) - ((b.source || {}).n || 0));
  const target = token ? list.find((p) => p.id === token) || null : null;

  // ---- 1 header
  const badges = h('ul', { class: 'thread-badges', 'aria-label': 'Story threads through this place' });
  for (const id of place.threads || st.threads || []) {
    const th = ALL_THREADS.find((t) => t.id === id);
    if (th) badges.append(h('li', null, h('span', { class: 'thread-badge', 'data-thread': th.id, title: th.summary }, titleEl('span', null, threadLabel(th)))));
  }
  const meta = h('div', { class: 'place-head-meta' });
  const rh = isRh(place.id);
  if (rh) meta.append(h('span', { class: 'place-exp' }, 'Experimental'));
  if (place.section) meta.append(h('span', { class: 'section-chip', title: rh ? 'The course sections this place reuses' : null }, rh ? (/^\d/.test(place.section) ? `Uses Howell ${place.section}` : String(place.section).replace(/^./, (ch) => ch.toUpperCase())) : `Howell ${place.section}`));
  if (place.n) meta.append(h('span', { class: 'place-count' }, rh ? `Place ${place.n} of ${RH_PLACES.length} on the Riemann map` : `Place ${place.n} of ${PLACES.length}`));
  if (rh && place.follow) meta.append(h('span', { class: 'follow-badge', 'data-follow': place.follow }, place.followLabel || FOLLOW_WORD[place.follow] || place.follow));
  // One line instead of a chip per problem: the cards are further down, and the picture should start on the first screen.
  const jump = list.length ? h('a', { class: 'place-jump', id: `${st.id}-to-problems`, href: href(st.id), onclick: (e) => { e.preventDefault(); const t = document.getElementById(`${st.id}-problems`); if (t) { t.scrollIntoView({ block: 'start' }); safe(() => t.querySelector('h2').focus({ preventScroll: true })); } } },
    `${list.length} ${list.length === 1 ? 'problem' : 'problems'} here`, h('span', { 'aria-hidden': 'true' }, ' ↓')) : null;
  if (jump) meta.append(jump);
  const header = h('header', { class: 'station-header place-header' }, meta, titleEl('h1', null, place.title || st.title),
    richEl('p', { class: 'station-lede' }, place.lede || ''), badges);
  el.append(header);
  // Long pages get a jump bar: one row that scrolls sideways on a phone (critic r2-rh, P2-9). It is filled once the
  // sections exist, at the end of mount.
  const jumpBar = h('nav', { class: 'place-jumpbar', id: `${st.id}-jumpbar`, 'aria-label': 'On this page', hidden: true });
  el.append(jumpBar);
  // The picture sits right under the one-line idea (critic r1, P1-3); the text sections follow it.
  const seeSlot = h('div', { class: 'place-see-slot' });
  el.append(seeSlot);

  // ---- 2 say it
  if ((place.say || []).length || (place.formulas || []).length) {
    const say = h('ol', { class: 'place-say', 'data-thread': (place.threads || [])[0] || null });
    for (const line of place.say || []) say.append(richEl('li', null, line));
    const formulas = h('div', { class: 'place-formulas' });
    for (const f of place.formulas || []) formulas.append(h('figure', { class: 'place-formula' }, texBlock(f.tex), f.note ? h('figcaption', null, f.note) : null));
    el.append(h('section', { class: 'panel', id: `${st.id}-say`, 'aria-labelledby': `${st.id}-say-title` },
      h('h2', { id: `${st.id}-say-title` }, 'Say it'), (place.say || []).length ? say : null, (place.formulas || []).length ? formulas : null,
      place.walk ? h('p', { class: 'place-walk', id: `${st.id}-walk` }, h('span', { class: 'kicker' }, 'The walk here '), richEl('span', null, place.walk)) : null));
  }

  // ---- 3 see it (lazy)
  let vizOff = null;
  let vizSeq = 0;
  let setPreset = () => {};
  const baseViz = place.viz || UI_VIZ[place.id] || null;
  const viz = baseViz && VIZ_MODULES.has(baseViz.module) ? baseViz : null;
  if (viz) {
    const hostBox = h('div', { class: 'place-viz-host', id: `${st.id}-viz-host` }, h('p', { class: 'muted' }, 'Loading the picture…'));
    const chips = h('div', { class: 'chips place-presets', role: 'group', 'aria-label': 'Examples to load', id: `${st.id}-presets` });
    const presets = [...(viz.presets || []), ...(EXTRA_PRESETS[place.id] || [])];
    if (target && target.viz && target.viz.module === viz.module && !presets.some((p) => p.id === target.viz.preset)) presets.unshift({ id: target.viz.preset, label: shortSource(target) });
    let current = target && target.viz && target.viz.module === viz.module ? target.viz.preset : token && presets.some((p) => p.id === token) ? token : (presets[0] || {}).id;
    const moduleOf = (pid) => { const pr = presets.find((x) => x.id === pid); return pr && pr.module && VIZ_MODULES.has(pr.module) ? pr.module : viz.module; };
    const btns = new Map();
    for (const p of presets) {
      const b = h('button', { type: 'button', class: 'chip', id: `${st.id}-preset-${p.id}`, 'aria-pressed': 'false' });
      b.append(titleEl('span', null, p.label));
      b.addEventListener('click', () => setPreset(p.id));
      btns.set(p.id, b);
      chips.append(b);
    }
    const panel = h('section', { class: 'panel', id: `${st.id}-see`, 'aria-labelledby': `${st.id}-see-title` },
      h('h2', { id: `${st.id}-see-title` }, viz.title || 'See it'), presets.length > 1 ? h('div', { class: 'place-presets-wrap' }, chips) : null, hostBox);
    seeSlot.append(panel);
    const mods = new Map();
    let alive = true;
    const load = (name) => {
      if (!mods.has(name)) mods.set(name, import(`../viz/${name}.js`));
      return mods.get(name);
    };
    const show = () => {
      for (const [k, b] of btns) b.setAttribute('aria-pressed', String(k === current));
      const mySeq = ++vizSeq;
      const want = current;
      load(moduleOf(want)).then((mod) => {
        if (!alive || mySeq !== vizSeq) return;
        if (vizOff) { safe(vizOff); vizOff = null; }
        hostBox.replaceChildren();
        vizOff = safe(() => mod.mount(hostBox, { ctx, place, preset: want }));
        safe(() => tidyViz(hostBox));
      }).catch((err) => {
        if (!alive || mySeq !== vizSeq) return;
        // A missing picture must not break the page: the first one hides the panel, a later one keeps what is showing.
        if (!vizOff) { hostBox.replaceChildren(); panel.hidden = true; }
        console.warn(`[mv] the picture for ${st.id} did not load`, err);
      });
    };
    setPreset = (id, scroll) => {
      current = id;
      show();
      if (scroll) safe(() => panel.scrollIntoView({ block: 'start' }));
    };
    // After the first paint, so the text is readable before any canvas work.
    const idle = setTimeout(show, 30);
    off.push(() => { alive = false; vizSeq++; clearTimeout(idle); if (vizOff) safe(vizOff); });
  }

  // ---- 3b (rh-trust) the full status panel: who verified what, when, with dated sources
  if (place.id === 'rh-trust') {
    const slot = h('div', { id: 'rh-trust-status-slot', style: 'display: contents' });
    el.append(slot);
    let aliveS = true;
    let offS = null;
    import('./rh-home.js').then((m) => {
      if (!aliveS || !m.statusPanel) return;
      const sp = m.statusPanel(ctx, { id: 'rh-trust-status' });
      offS = sp.destroy;
      slot.append(sp.el);
      if (token === 'status') safe(() => sp.el.scrollIntoView({ block: 'start' }));
    }).catch((err) => console.warn('[mv] the status panel did not load', err));
    off.push(() => { aliveS = false; if (offS) safe(offS); });
  }

  // ---- 4 procedures
  const procs = (place.procedures || []).map((id) => get('proc', id)).filter(Boolean);
  if (procs.length) {
    const grid = h('div', { class: 'place-procs' });
    for (const p of procs) grid.append(h('div', { class: 'card' }, safe(() => procedureCard(p, ctx, { idPrefix: `${st.id}-proc` }))));
    el.append(h('section', { class: 'panel', id: `${st.id}-procedures`, 'aria-labelledby': `${st.id}-procedures-title` },
      h('h2', { id: `${st.id}-procedures-title` }, 'When you see … do …'), grid));
  }

  // ---- 5 tricks
  const trickChips = (place.tricks || []).map((id) => refChip(`trick:${id}`, ctx, { class: 'chip', kind: false })).filter(Boolean);
  if (trickChips.length) {
    el.append(foldPanel(`${st.id}-tricks`, 'Tricks used here', trickChips.length, h('div', { class: 'chips' }, trickChips)));
  }

  // ---- 6 problems
  const probPanel = h('section', { class: 'panel', id: `${st.id}-problems`, 'aria-labelledby': `${st.id}-problems-title` },
    h('h2', { id: `${st.id}-problems-title`, tabindex: '-1' }, 'Problems at this place'));
  const counter = h('p', { class: 'place-count', id: `${st.id}-problems-count`, role: 'status' });
  const paintCount = () => { counter.textContent = list.length ? `${countTicked(ctx.store, list)} of ${list.length} done. One click shows one step.` : ''; };
  let targetCard = null;
  if (list.length) {
    const ul = h('ul', { class: 'pcard-list' });
    for (const p of list) {
      const card = safe(() => problemCard(p, ctx, { idPrefix: st.id, here: place.id, onTick: paintCount, open: p === target ? 1 : 0, related: 'text' }));
      if (!card) continue;
      if (viz && p.viz && p.viz.module === viz.module) {
        const see = h('button', { type: 'button', class: 'chip', id: `${st.id}-${p.id}-see` }, 'See it in the picture');
        see.addEventListener('click', () => setPreset(p.viz.preset, true));
        let foot = card.querySelector('.pcard-foot');
        if (!foot) { foot = h('div', { class: 'pcard-foot' }); card.append(foot); }
        foot.prepend(see);
      }
      if (p === target) targetCard = card;
      ul.append(h('li', null, card));
    }
    paintCount();
    probPanel.append(counter, ul);
  } else {
    probPanel.append(h('p', { class: 'empty-note' }, 'No problems are filed here yet. The problem bank has the full list.'),
      h('p', null, h('a', { class: 'btn', href: href('bank') }, 'Open the problem bank')));
  }
  el.append(probPanel);

  // ---- 7 proof types
  const proofChips = (place.proofs || []).map((id) => refChip(`proof:${id}`, ctx, { class: 'chip', kind: false })).filter(Boolean);
  if (proofChips.length) {
    el.append(foldPanel(`${st.id}-proofs`, 'Proof types here', proofChips.length, h('p', { class: 'muted' }, 'Each opens with the idea and the memorized format.'), h('div', { class: 'chips' }, proofChips)));
  }

  // ---- 8 from Test 1
  const bridges = BRIDGES.filter((b) => b.to === place.id);
  if (bridges.length) {
    const ul = h('ul', { class: 'place-bridges' });
    for (const b of bridges) {
      const from = stationById(b.from);
      if (!from) continue;
      const li = h('li', { 'data-thread': b.thread }, titleEl('a', { href: `#t1/${from.id}`, class: 'bridge-link' }, from.title), h('br'), richEl('span', null, b.why));
      ul.append(li);
    }
    el.append(foldPanel(`${st.id}-bridges`, 'From Test 1', ul.childNodes.length, ul));
  }

  // ---- 8b (RH) grows out of
  const grows = (place.from || []).filter((f) => stationById(f.place));
  if (grows.length) {
    const ul = h('ul', { class: 'place-bridges' });
    for (const f of grows) {
      const from = stationById(f.place);
      ul.append(h('li', { 'data-thread': (from.threads || [])[0] || null }, titleEl('a', { href: ctx.href(from.id), class: 'bridge-link' }, from.title), h('br'), richEl('span', null, f.why || '')));
    }
    el.append(foldPanel(`${st.id}-grows`, 'Grows out of', ul.childNodes.length, h('p', { class: 'muted' }, 'The course places this one is built on. Each link opens that place in its own focus.'), ul));
  }

  // ---- 9 neighbours
  el.append(neighbours(ctx, st));

  // The jump bar, from the sections that exist. Only where the page is long enough to need it: the Riemann places.
  if (rh) {
    const WORDS = [['see', 'Picture'], ['say', 'Say it'], ['procedures', 'Do'], ['tricks', 'Tricks'], ['problems', `Problems${list.length ? ` (${list.length})` : ''}`], ['proofs', 'Proof types'], ['grows', 'Grows out of']];
    jumpBar.append(h('span', { class: 'kicker' }, 'On this page'));
    for (const [key, word] of WORDS) {
      const target = el.querySelector(`#${CSS_ESC(st.id)}-${key}`);
      if (!target) continue;
      jumpBar.append(h('a', { href: href(st.id), id: `${st.id}-jump-${key}`, onclick: (e) => {
        e.preventDefault();
        if (target.localName === 'details') target.open = true;
        target.scrollIntoView({ block: 'start' });
        const t = target.querySelector('h2'); if (t) safe(() => { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); });
      } }, word));
    }
    jumpBar.hidden = jumpBar.childNodes.length < 3;
    if (jump && !jumpBar.hidden) jump.remove();          // the bar already has "Problems (n)"
  }

  if (targetCard) focusCard(targetCard, { reveal: 1 });
  return () => { for (const f of off.splice(0)) safe(f); };
}

const CSS_ESC = (id) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : String(id).replace(/[^A-Za-z0-9_-]/g, '\\$&'));
const isPhone = () => { try { return window.matchMedia('(max-width: 47.99rem)').matches; } catch { return false; } };

// A reference panel (tricks used, proof types, where it grows from). Open on wide screens; on phones it is one row
// with a count until you tap it, so a place page is its picture, its recipe and its problems (critic r2-rh, P2-9).
function foldPanel(id, title, count, ...body) {
  const d = h('details', { class: 'panel place-fold', id, 'aria-labelledby': `${id}-title` },
    h('summary', { id: `${id}-toggle` }, h('h2', { id: `${id}-title` }, title), h('span', { class: 'place-fold-count' }, String(count))), ...body);
  d.open = !isPhone();
  return d;
}

function shortSource(p) {
  const s = p.source || {};
  if (s.kind === 'review') return `Review: ${String(s.cat || '').replace(/^Complex /, '')} #${s.n ?? ''}`.trim();
  return s.label || p.id;
}

// Prev / next in the focus's menu order, plus the next stop of each thread when that is a different place.
export function neighbours(ctx, st) {
  const nav = h('nav', { class: 'station-links', id: `${st.id}-links`, 'aria-label': 'Neighbouring places' });
  const order = (ctx.stations || []).filter(Boolean);
  const i = order.findIndex((s) => s.id === st.id);
  const prev = i > 0 ? order[i - 1] : null;
  const next = i >= 0 && i + 1 < order.length ? order[i + 1] : null;
  if (prev) nav.append(titleEl('a', { class: 'station-link', 'data-dir': 'prev', href: ctx.href(prev.id) }, prev.id === 'home' ? 'The map' : prev.title));
  if (next) nav.append(titleEl('a', { class: 'station-link', 'data-dir': 'next', href: ctx.href(next.id) }, next.title));
  for (const t of st.threads || []) {
    if (!(ctx.threads || []).some((x) => x.id === t)) continue;
    const later = order.slice(i + 1).find((s) => (s.threads || []).includes(t) && s.part !== 'X');
    if (later && later !== next && st.part !== 'X') {
      nav.append(titleEl('a', { class: 'station-link', 'data-dir': 'next', 'data-thread': t, href: ctx.href(later.id) }, `${threadLinkPrefix(t, 'next')}${later.title}`));
    }
  }
  if (st.id !== 'home' && !prev) nav.append(h('a', { class: 'station-link', href: ctx.href('home') }, 'The map'));
  return nav;
}
