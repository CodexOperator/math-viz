// js/stations/bank.js — the problem bank (ARCHITECTURE 4.11). Owner: UI-B.
// Every problem of the chosen set, filtered by source, place, trick, procedure, proof type, kind, "not done" and a
// search box. Each card works like the professor's site: the idea, Step 1, Step 2 …, then the Answer, one click each.
// "Random problem" picks one that is not done yet. Done ticks are per viewer (ctx.store, localStorage in try/catch).
// In the Test 2 focus the bank opens on the professor's 23 review problems, in his order; "All" is one tap away.
// Two views: the list, or one problem at a time (Prev / Next / Random). Every filter is in the hash, so a view can be
// linked: #bank-src.review~kind.proof~one~rev-pf-2.
// Routes: #bank, #bank-<problemId>, and any of these joined with "~" (the router allows letters, digits and . _ ~ -):
//   src.<key> kind.<kind> place.<id> trick.<id> proc.<id> proof.<id> set.<t1|t2|all|rh> q.<word_word> undone one <problemId>
import { h, titleEl, addStyle, safe, plainOf } from '../core/rich.js';
import { problemCard, isTicked, focusCard } from '../core/reveal.js';
import { get, list, problems, isRh, resolveRef, routeOf } from '../data/index.js';
import { focusById } from '../data/focus.js';
import { stationById } from '../registry.js';

const CSS = `
.bank-filters { display: grid; gap: var(--space-2); }
.bank-row { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-3); align-items: center; }
.bank-search { flex: 1 1 12rem; min-width: 0; }
.bank-search input { width: 100%; }
.bank-selects { display: grid; gap: var(--space-2) var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); }
.bank-selects .field { display: flex; }
.bank-selects select { width: 100%; }
.bank-more > summary { font-weight: 600; min-height: var(--tap); display: flex; align-items: center; gap: 0.4rem; cursor: pointer; list-style: none; padding: 0 0.2rem; }
.bank-more > summary::-webkit-details-marker { display: none; }
.bank-more > summary::before { content: "+"; width: 1.4rem; height: 1.4rem; display: grid; place-items: center; border: 1.5px solid var(--border-strong); border-radius: 50%; font-weight: 700; line-height: 1; color: var(--text-muted); }
.bank-more[open] > summary::before { content: "−"; }
.bank-more-n { padding: 0 0.45rem; border-radius: 999px; background: var(--accent); color: var(--on-accent); font-size: 0.78rem; font-weight: 700; }
.bank-more-n[hidden] { display: none; }
.bank-more-body { display: grid; gap: var(--space-3); padding-top: var(--space-2); }
.bank-sources { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.bank-sources .chip, .bank-more .chips .chip { min-height: 2.5rem; white-space: nowrap; flex: none; }
.bank-sources .chip[data-main="true"] { font-weight: 700; }
.bank-sources .bank-set-chip { border-style: dashed; }
.bank-status { display: grid; gap: var(--space-2); }
.bank-status-row { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-3); align-items: center; justify-content: space-between; }
.bank-status p { margin: 0; color: var(--text-muted); font-size: 0.95rem; }
.bank-status .seg > button { min-width: 0; padding: 0 0.9rem; }
.bank-view { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
.bank-view .btn { min-height: 2.5rem; }
.bank-groups { display: grid; gap: var(--space-4); min-width: 0; }
.bank-group { min-width: 0; }
.bank-group > h2 { margin: 0 0 var(--space-2); font-size: 1.2rem; display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: baseline; }
.bank-group > h2 small { font-family: var(--font); font-size: 0.85rem; font-weight: 600; color: var(--text-muted); }
.bank-filters legend, .bank-legend { padding: 0; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); margin-bottom: var(--space-1); }
.bank-filters fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
.bank-note { margin: 0; padding: var(--space-2) var(--space-3); border-left: 4px solid var(--polar); background: var(--surface-2); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; font-size: 0.95rem; }
.pcard[data-done="true"] { border-left-color: var(--ok); }
/* one line of quiet links instead of four full-width chips per card */
.bank-related { margin: var(--space-2) 0 0; padding-top: var(--space-2); border-top: 1px solid var(--border); color: var(--text-muted); font-size: 0.88rem; line-height: 1.7; }
.bank-related b { font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; margin-right: 0.3rem; }
.bank-related a[data-ref^="trick:"] { display: inline-block; min-width: 1.6rem; padding: 0 0.2rem; text-align: center; }
.bank-related a { color: var(--text); text-decoration: underline; text-decoration-color: var(--border-strong); text-underline-offset: 3px; }
.bank-related a:hover { text-decoration-color: currentColor; }
.bank-related .sep { margin: 0 0.4rem; color: var(--border-strong); }
/* the whole "Done" row is the target */
#bank-list .pcard-tick, #bank-one .pcard-tick { min-height: 2.75rem; padding: 0 0.5rem; margin-right: -0.5rem; border-radius: var(--radius-sm); cursor: pointer; }
#bank-list .pcard-tick:hover, #bank-one .pcard-tick:hover { background: var(--surface-2); }
.bank-one { display: grid; gap: var(--space-3); min-width: 0; }
.bank-one-nav { display: grid; grid-template-columns: 1fr auto 1fr; gap: var(--space-2); align-items: center; }
.bank-one-nav .btn { min-height: var(--tap); }
.bank-one-nav .btn:last-child { justify-self: end; }
.bank-one-nav .btn:first-child { justify-self: start; }
.bank-one-pos { text-align: center; color: var(--text-muted); font-size: 0.95rem; font-weight: 600; }
.bank-one-group { margin: 0; font-size: 1.1rem; }
.bank-jump { display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center; min-width: 0; }
.bank-jump-label { font-size: 0.74rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-muted); margin-right: 0.2rem; flex: none; }
.bank-jump button { flex: none; min-height: 2.2rem; padding: 0.1rem 0.65rem; border: 1px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.86rem; white-space: nowrap; cursor: pointer; }
.bank-jump button:hover { background: var(--surface-2); }
.bank-jump button small { color: var(--text-muted); font-size: 0.78rem; margin-left: 0.3rem; }
.bank-jump .bank-jump-all { border-style: dashed; font-weight: 600; }
.bank-group, .bank-one { scroll-margin-top: calc(var(--header-h, 4rem) + 0.5rem); }
.bank-group-toggle { display: flex; gap: 0.5rem; align-items: center; width: 100%; min-height: var(--tap); padding: 0.3rem 0.6rem; border: 1px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); font: inherit; font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; text-align: left; cursor: pointer; }
.bank-group-toggle::before { content: "+"; flex: none; width: 1.4rem; height: 1.4rem; display: grid; place-items: center; border: 1.5px solid var(--border-strong); border-radius: 50%; font-family: var(--font); font-weight: 700; line-height: 1; color: var(--text-muted); }
.bank-group-toggle[aria-expanded="true"]::before { content: "−"; }
.bank-group-toggle small { margin-left: auto; flex: none; }
.bank-group[data-fold="true"] > h2 { margin: 0; display: block; }
.bank-group[data-fold="true"][data-open="true"] > h2 { margin-bottom: var(--space-2); }
.bank-group[data-open="false"] > ul { display: none; }
.bank-groups[data-fold="true"] { gap: var(--space-2); }
@media (max-width: 47.99rem) {
  .bank-header .station-lede { display: none; }
  .bank-header h1 { margin-bottom: 0; }
  .bank-filters.panel { padding: var(--space-2) var(--space-3); }
  .bank-status-row { gap: var(--space-1) var(--space-2); }
  .bank-view { flex-wrap: nowrap; width: 100%; }
  .bank-view .seg { flex: 1 1 auto; }
  .bank-view .seg > button { flex: 1 1 auto; padding: 0 0.5rem; white-space: nowrap; font-size: 0.95rem; }
  .bank-view .btn { padding-inline: 0.8rem; }
  .bank-group > h2 { display: block; font-size: 1.1rem; }
  .bank-group > h2 small { margin-left: 0.5rem; white-space: nowrap; }
  .bank-jump { flex-wrap: nowrap; overflow-x: auto; margin: 0 calc(-1 * var(--space-3)); padding: 2px var(--space-3) 4px; scrollbar-width: none; }
  .bank-jump::-webkit-scrollbar { display: none; }
  .bank-sources { flex-wrap: nowrap; overflow-x: auto; margin: 0 calc(-1 * var(--space-3)); padding: 2px var(--space-3) 6px; scrollbar-width: none; }
  .bank-sources::-webkit-scrollbar { display: none; }
  .bank-status-row { align-items: stretch; }
}
@media print { .bank-filters, .bank-status, .bank-one-nav, .bank-jump { display: none; } .bank-group[data-open="false"] > ul { display: grid; } }
`;

const SRC = {
  review: { label: 'Professor review', group: (p) => `Professor review: ${(p.source && p.source.cat) || 'Review'}` },
  hw: { label: 'Homework', group: () => 'Homework' },
  lecture: { label: 'Lecture', group: () => 'Lecture examples' },
  text: { label: 'Textbook examples', group: () => 'Textbook examples' },
  practice: { label: 'Practice', group: () => 'Extra practice' },
  t1: { label: 'Test 1', group: (p) => `Test 1 review: ${(p.source && p.source.cat) || 'Review'}` },
  rh: { label: 'RH', group: () => 'Riemann Hypothesis map (experimental)' },
};
const SRC_ORDER = ['review', 'hw', 'lecture', 'text', 'practice', 't1', 'rh'];
const srcKey = (p) => (p.t1 ? 't1' : isRh(p.id) ? 'rh' : SRC[(p.source || {}).kind] ? p.source.kind : 'practice');
const KIND_LABEL = { compute: 'Compute', proof: 'Proof', sketch: 'Sketch' };
const SET_LABEL = { t1: 'Test 1', t2: 'Test 2', all: 'Whole class', rh: 'RH map + whole class' };

export function mount(el, ctx) {
  const off = [addStyle('bank', CSS)];
  const href = ctx.href;
  const store = ctx.store;
  const raw = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  const rhOn = ctx.focus === 'rh' || !!(focusById('rh') || {}).enabled;
  const sets = ['t1', 't2', 'all'].concat(rhOn ? ['rh'] : []);
  const homeSet = sets.includes(ctx.focus) ? ctx.focus : 'all';
  const inSet = (s, id) => (safe(() => problems({ focus: s }), []) || []).some((x) => x.id === id);
  // Test 2 starts on the professor's review set: the plan says "do his 23 in his order".
  // The RH focus starts on the RH map's own problems (the course's 150 are one tap away under "All").
  const defaultSrc = (set) => {
    const ps = safe(() => problems({ focus: set }), []) || [];
    if (set === 't2' && ps.some((p) => srcKey(p) === 'review')) return 'review';
    if (set === 'rh' && ps.some((p) => srcKey(p) === 'rh')) return 'rh';
    return 'all';
  };
  const isPhone = () => { try { return matchMedia('(max-width: 47.99rem)').matches; } catch { return false; } };
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; } };

  const f = { set: homeSet, src: null, place: '', trick: '', proc: '', proof: '', kind: '', undone: false, q: '', view: 'list' };
  let targetId = null;
  let srcGiven = false;
  for (const bit of raw ? raw.split('~') : []) {
    const m = /^(trick|proc|proof|place|src|kind|set|q)\.(.+)$/.exec(bit);
    if (m) {
      if (m[1] === 'src') { if (SRC[m[2]] || m[2] === 'all') { f.src = m[2]; srcGiven = true; } }
      else if (m[1] === 'set') { if (sets.includes(m[2])) f.set = m[2]; }
      else if (m[1] === 'q') f.q = m[2].replace(/_/g, ' ');
      else if (m[1] === 'kind') { if (KIND_LABEL[m[2]]) f.kind = m[2]; }
      else { f[m[1]] = m[2]; if (isRh(m[2]) && rhOn) f.set = 'rh'; }
    } else if (bit === 'undone') f.undone = true;
    else if (bit === 'one') f.view = 'one';
    else if (bit) {
      const p = get('problem', bit);
      if (p) { targetId = p.id; if (!inSet(f.set, p.id)) f.set = sets.find((s) => inSet(s, p.id)) || f.set; }
    }
  }
  // A link to one problem, or to a trick / procedure / proof type / place, means "everything that matches", not only the review set.
  if (!srcGiven) f.src = targetId || f.trick || f.proc || f.proof || f.place || f.q ? 'all' : defaultSrc(f.set);

  el.append(h('header', { class: 'station-header bank-header' }, h('h1', null, 'The Problem Bank'),
    h('p', { class: 'station-lede' }, 'Every problem, worked in steps. One click shows one step, then the answer. Tick the ones you can do cold.')));

  // ---- controls
  const search = h('input', { type: 'search', id: 'bank-search', placeholder: 'Search, e.g. Log, radius, unit circle', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Search the wording of the problems' });
  search.value = f.q;
  const srcChips = h('div', { class: 'bank-sources', id: 'bank-sources', role: 'group', 'aria-label': 'Which problems' });
  const kindChips = h('div', { class: 'chips', id: 'bank-kinds' });
  const placeSel = h('select', { id: 'bank-place' });
  const trickSel = h('select', { id: 'bank-trick' });
  const procSel = h('select', { id: 'bank-proc' });
  const proofSel = h('select', { id: 'bank-proof' });
  const undone = h('input', { type: 'checkbox', id: 'bank-undone' });
  const randomBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'bank-random' }, 'Random');
  const clearBtn = h('button', { type: 'button', class: 'btn btn-quiet', id: 'bank-clear' }, 'Clear filters');
  const field = (label, control) => h('div', { class: 'field' }, h('label', { for: control.id }, label), control);
  const moreN = h('span', { class: 'bank-more-n', id: 'bank-more-n', hidden: true });
  const more = h('details', { class: 'bank-more', id: 'bank-more' }, h('summary', { id: 'bank-more-toggle' }, h('span', null, 'Filters'), moreN),
    h('div', { class: 'bank-more-body' },
      h('fieldset', null, h('legend', null, 'Kind'), kindChips),
      h('div', { class: 'bank-selects' }, field('Place', placeSel), field('Trick', trickSel), field('Procedure', procSel), field('Proof type', proofSel)),
      h('div', { class: 'bank-row' }, h('label', { class: 'check', for: 'bank-undone' }, undone, h('span', null, 'Only the ones not done')), clearBtn)));
  const setNote = h('p', { class: 'bank-note', id: 'bank-set-note', hidden: true });
  const count = h('p', { id: 'bank-count', role: 'status' });
  const bar = h('div', { class: 'progress-bar', id: 'bank-progress', role: 'img' }, h('i'));
  const segList = h('button', { type: 'button', id: 'bank-view-list', 'aria-pressed': 'true' }, 'List');
  const segOne = h('button', { type: 'button', id: 'bank-view-one', 'aria-pressed': 'false' }, 'One at a time');
  const groupsBox = h('div', { class: 'bank-groups', id: 'bank-list' });
  const jump = h('nav', { class: 'bank-jump no-print', id: 'bank-jump', 'aria-label': 'Jump to a group of problems', hidden: true });
  const oneBox = h('div', { class: 'bank-one', id: 'bank-one', hidden: true });

  el.append(h('section', { class: 'panel bank-filters no-print', id: 'bank-filters', 'aria-label': 'Filters' },
    srcChips, setNote,
    h('div', { class: 'bank-row' }, h('div', { class: 'bank-search' }, search), more)),
    h('section', { class: 'bank-status', 'aria-label': 'Progress' },
      h('div', { class: 'bank-status-row' }, count,
        h('div', { class: 'bank-view no-print' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'The whole list, or one problem at a time' }, segList, segOne), randomBtn)),
      bar), jump, groupsBox, oneBox);

  // ---- data for the current set
  let pool = [];
  let shown = [];
  let at = 0;                         // position in `shown` for the one-at-a-time view
  const textOf = new Map();
  const hay = (p) => {
    let t = textOf.get(p.id);
    if (t === undefined) {
      t = [p.id, (p.source || {}).label, (p.source || {}).cat, plainOf(p.statement), plainOf(p.idea), (p.answer || {}).text].filter(Boolean).join(' ').toLowerCase();
      textOf.set(p.id, t);
    }
    return t;
  };
  const placeName = (id) => { const pl = get('place', id); if (pl) return pl.short || pl.title; const st = stationById(id); return st ? st.title : id; };

  function fillSelect(sel, rows, value, anyLabel) {
    sel.replaceChildren(h('option', { value: '' }, anyLabel));
    for (const [v, label] of rows) sel.append(h('option', { value: v }, label));
    sel.value = rows.some(([v]) => v === value) ? value : '';
    return sel.value;
  }
  function loadSet() {
    pool = safe(() => problems({ focus: f.set }), []) || [];
    const used = (key) => new Set(pool.flatMap(key));
    const places = [...used((p) => [p.place, ...(p.alsoAt || [])])].filter(Boolean);
    f.place = fillSelect(placeSel, places.map((id) => [id, placeName(id)]), f.place, 'Any place');
    const tr = used((p) => p.tricks || []);
    f.trick = fillSelect(trickSel, (safe(() => list('trick', f.set), []) || []).filter((t) => tr.has(t.id)).map((t) => [t.id, `${t.n}. ${t.name}`]), f.trick, 'Any trick');
    const pr = used((p) => (p.procedure ? [p.procedure] : []));
    f.proc = fillSelect(procSel, (safe(() => list('proc', f.set), []) || []).filter((t) => pr.has(t.id)).map((t) => [t.id, t.name]), f.proc, 'Any procedure');
    const pf = used((p) => (p.proofType ? [p.proofType] : []));
    f.proof = fillSelect(proofSel, (safe(() => list('proof', f.set), []) || []).filter((t) => pf.has(t.id)).map((t) => [t.id, t.name]), f.proof, 'Any proof type');
    const keys = SRC_ORDER.filter((k) => pool.some((p) => srcKey(p) === k));
    if (f.src !== 'all' && !keys.includes(f.src)) f.src = 'all';
    srcChips.replaceChildren();
    const chip = (box, id, key, label, isOn, pick, extra) => {
      const b = h('button', { type: 'button', class: 'chip', id, 'data-key': key, 'aria-pressed': String(isOn), ...(extra || {}) }, label);
      b.addEventListener('click', pick);
      box.append(b);
      return b;
    };
    const n = (k) => pool.filter((p) => srcKey(p) === k).length;
    // The professor's set leads when the set has one; "All" comes right after it.
    const lead = f.set === 'rh' && keys.includes('rh') ? ['rh'] : keys.includes('review') ? ['review'] : [];
    for (const k of lead) chip(srcChips, `bank-src-${k}`, k, k === 'rh' ? `RH map · ${n(k)}` : `Professor's review · ${n(k)}`, f.src === k, () => { f.src = k; at = 0; apply(); }, { 'data-main': 'true' });
    chip(srcChips, 'bank-src-all', 'all', `All · ${pool.length}`, f.src === 'all', () => { f.src = 'all'; at = 0; apply(); });
    for (const k of keys.filter((x) => !lead.includes(x))) chip(srcChips, `bank-src-${k}`, k, `${SRC[k].label} · ${n(k)}`, f.src === k, () => { f.src = k; at = 0; apply(); });
    // Test 1 lives in its own set in the Test 2 focus (it is inside "All" in the Final and the RH focus).
    if (homeSet === 't2' && sets.includes('t1')) {
      const other = f.set === 't1' ? 't2' : 't1';
      const b = h('button', { type: 'button', class: 'chip bank-set-chip', id: 'bank-set-toggle', 'data-set': other }, other === 't1' ? 'Test 1 problems' : 'Back to Test 2');
      b.addEventListener('click', () => { f.set = other; f.src = defaultSrc(other); targetId = null; at = 0; loadSet(); apply(); });
      srcChips.append(b);
    }
    setNote.hidden = f.set === homeSet;
    setNote.textContent = f.set === homeSet ? '' : `Showing the ${SET_LABEL[f.set]} problems.`;
    kindChips.replaceChildren();
    const kinds = ['compute', 'proof', 'sketch'].filter((k) => pool.some((p) => p.kind === k));
    if (f.kind && !kinds.includes(f.kind)) f.kind = '';
    chip(kindChips, 'bank-kind-all', '', 'Any', !f.kind, () => { f.kind = ''; at = 0; apply(); });
    for (const k of kinds) chip(kindChips, `bank-kind-${k}`, k, `${KIND_LABEL[k]} · ${pool.filter((p) => p.kind === k).length}`, f.kind === k, () => { f.kind = k; at = 0; apply(); });
  }

  function filtered() {
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    return pool.filter((p) =>
      (f.src === 'all' || srcKey(p) === f.src)
      && (!f.kind || p.kind === f.kind)
      && (!f.place || p.place === f.place || (p.alsoAt || []).includes(f.place))
      && (!f.trick || (p.tricks || []).includes(f.trick))
      && (!f.proc || p.procedure === f.proc)
      && (!f.proof || p.proofType === f.proof)
      && (!f.undone || !isTicked(store, p))
      && (!words.length || words.every((w) => hay(p).includes(w))));
  }

  function paintCount() {
    const done = shown.filter((p) => isTicked(store, p)).length;
    const total = pool.length;
    const totalDone = pool.filter((p) => isTicked(store, p)).length;
    const pct = shown.length ? Math.round((100 * done) / shown.length) : 0;
    count.textContent = shown.length === total
      ? `${total} problems. ${totalDone} done.`
      : `${shown.length} of ${total} problems. ${done} done (${totalDone} of ${total} overall).`;
    bar.style.setProperty('--pct', `${pct}%`);
    bar.setAttribute('aria-label', `${pct} percent of the problems shown are done`);
  }

  // The current view as a route token, so it can be linked and survives a reload.
  function token() {
    const bits = [];
    if (f.set !== homeSet) bits.push(`set.${f.set}`);
    if (f.src !== defaultSrc(f.set) || targetId) bits.push(`src.${f.src}`);
    for (const k of ['kind', 'place', 'trick', 'proc', 'proof']) if (f[k]) bits.push(`${k}.${f[k]}`);
    const qq = f.q.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
    if (qq) bits.push(`q.${qq}`);
    if (f.undone) bits.push('undone');
    if (f.view === 'one') bits.push('one');
    const cur = f.view === 'one' ? (shown[at] || {}).id : targetId;
    // A bare problem link stays short: #bank-<id>.
    if (cur && bits.length === 1 && bits[0] === 'src.all' && f.view !== 'one') return `bank-${cur}`;
    if (cur) bits.push(cur);
    return bits.length ? `bank-${bits.join('~')}` : 'bank';
  }
  const syncHash = () => setHash(ctx, token());

  // One wrapped line of text links in place of the card's row of chips.
  function related(p) {
    const line = h('p', { class: 'bank-related' }, h('b', null, 'Related'));
    let n = 0;
    const add = (...nodes) => { if (n++) line.append(h('span', { class: 'sep', 'aria-hidden': 'true' }, '·')); line.append(...nodes); };
    const res = (ref) => { const r = safe(() => resolveRef(ref), null); return r && r.item ? r : null; };
    // Tricks by number (the name is the tooltip and the accessible name): "Tricks 16, 13".
    const tricks = (p.tricks || []).map((t) => res(`trick:${t}`)).filter(Boolean);
    if (tricks.length) {
      const bits = [tricks.length > 1 ? 'Tricks ' : 'Trick '];
      tricks.forEach((r, i) => { if (i) bits.push(' '); bits.push(h('a', { href: href(r.route), 'data-ref': `trick:${r.id}`, title: plainOf(r.title), 'aria-label': `Trick ${r.item.n}: ${plainOf(r.title)}` }, String(r.item.n ?? r.title))); });
      add(...bits);
    }
    const proc = p.procedure ? res(`proc:${p.procedure}`) : null;
    if (proc) add('Procedure: ', titleEl('a', { href: href(proc.route), 'data-ref': `proc:${proc.id}` }, proc.title));
    const proof = p.proofType ? res(`proof:${p.proofType}`) : null;
    if (proof) add('Proof type: ', titleEl('a', { href: href(proof.route), 'data-ref': `proof:${proof.id}` }, proof.item.name || proof.title));
    if (p.place) {
      const route = p.t1 ? p.route : safe(() => routeOf('place', p.place), null) || p.place;
      if (route) add('At ', titleEl('a', { href: href(route), 'data-ref': `place:${p.place}` }, placeName(p.place)));
    }
    return n ? line : null;
  }
  function makeCard(p, opts = {}) {
    const card = safe(() => problemCard(p, ctx, { idPrefix: 'bank', onTick: paintCount, open: opts.open || 0, compact: true }));
    if (!card) return null;
    // The group heading already says "Professor review: Cauchy's Theorem"; the badge keeps only what is new: "#1".
    safe(() => {
      const badge = card.querySelector('.pcard-head .source-badge');
      const cat = (p.source || {}).cat;
      const label = (p.source || {}).label || '';
      const m = /#\s*\d+[a-z]?\s*$/i.exec(label);
      if (badge && cat && m && label.includes(cat)) { badge.setAttribute('aria-label', label); badge.setAttribute('title', label); badge.textContent = m[0].trim(); }
    });
    const rel = safe(() => related(p), null);
    if (rel) card.append(rel);
    return card;
  }

  // ---- the list, drawn in batches so the page is usable at once
  let drawSeq = 0;
  let pending = [];
  const cards = new Map();
  const groupOf = (p) => SRC[srcKey(p)].group(p);
  function drawOne(job) {
    const card = makeCard(job.p, { open: job.p.id === targetId ? 1 : 0 });
    if (!card) return;
    cards.set(job.p.id, card);
    job.ul.append(h('li', null, card));
  }
  // Long lists (the Final and RH banks are 50 phone screens) get a jump bar; on a phone the groups also fold, with only
  // the first one (or the one holding the linked problem) open, and a folded group draws its cards when it opens.
  let groups = [];
  function openGroup(g, open) {
    g.open = open;
    g.sec.dataset.open = String(open);
    if (g.btn) g.btn.setAttribute('aria-expanded', String(open));
    if (open && !g.drawn) { g.drawn = true; for (const p of g.rows) drawOne({ p, ul: g.ul }); }
  }
  function drawJump(fold) {
    jump.replaceChildren();
    jump.hidden = groups.length < 4;
    if (jump.hidden) return;
    jump.append(h('span', { class: 'bank-jump-label' }, 'Jump to'));
    groups.forEach((g, gi) => {
      const b = h('button', { type: 'button', id: `bank-jump-${gi + 1}`, 'data-group': String(gi + 1), title: g.title });
      b.append(titleEl('span', null, g.title.replace(/^Professor review: /, '').replace(/^Test 1 review: /, 'T1: ').replace(/ \(experimental\)$/, '')), h('small', null, String(g.rows.length)));
      b.addEventListener('click', () => { openGroup(g, true); safe(() => g.sec.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })); const t = g.sec.querySelector('h2 button, h2'); if (t) safe(() => t.focus({ preventScroll: true })); });
      jump.append(b);
    });
    if (fold) {
      const all = h('button', { type: 'button', class: 'bank-jump-all', id: 'bank-open-all', 'aria-pressed': 'false' }, 'Open all');
      all.addEventListener('click', () => { const open = all.getAttribute('aria-pressed') !== 'true'; for (const g of groups) openGroup(g, open); all.setAttribute('aria-pressed', String(open)); all.textContent = open ? 'Close all' : 'Open all'; });
      jump.append(all);
    }
  }
  function drawList() {
    const seq = ++drawSeq;
    cards.clear();
    pending = [];
    groups = [];
    groupsBox.replaceChildren();
    jump.hidden = true;
    if (!shown.length) return;
    for (const p of shown) {
      const title = groupOf(p);
      let g = groups.find((x) => x.title === title);
      if (!g) { g = { title, rows: [] }; groups.push(g); }
      g.rows.push(p);
    }
    const fold = isPhone() && groups.length >= 4 && shown.length > 30;
    groupsBox.dataset.fold = String(fold);
    const home = targetId ? groups.find((g) => g.rows.some((p) => p.id === targetId)) : null;
    groups.forEach((g, gi) => {
      g.ul = h('ul', { class: 'pcard-list', id: `bank-group-${gi + 1}-items` });
      const count = h('small', null, `${g.rows.length} problem${g.rows.length === 1 ? '' : 's'}`);
      let head;
      if (fold) {
        g.btn = h('button', { type: 'button', class: 'bank-group-toggle', id: `bank-group-${gi + 1}-toggle`, 'aria-expanded': 'false', 'aria-controls': `bank-group-${gi + 1}-items` }, titleEl('span', null, g.title), count);
        g.btn.addEventListener('click', () => openGroup(g, !g.open));
        head = h('h2', { id: `bank-group-${gi + 1}-title` }, g.btn);
      } else head = h('h2', { id: `bank-group-${gi + 1}-title`, tabindex: '-1' }, titleEl('span', null, g.title), count);
      g.sec = h('section', { class: 'bank-group', id: `bank-group-${gi + 1}`, 'aria-labelledby': `bank-group-${gi + 1}-title`, 'data-fold': String(fold), 'data-open': 'true' }, head, g.ul);
      groupsBox.append(g.sec);
      if (fold) openGroup(g, home ? g === home : gi === 0);
      else { g.open = true; g.drawn = true; for (const p of g.rows) pending.push({ p, ul: g.ul }); }
    });
    drawJump(fold);
    if (fold) return;
    const upTo = targetId ? pending.findIndex((j) => j.p.id === targetId) + 1 : 0;
    const first = Math.max(6, upTo);
    for (const job of pending.splice(0, first)) drawOne(job);
    const step = () => {
      if (seq !== drawSeq || !pending.length) return;
      for (const job of pending.splice(0, 6)) drawOne(job);
      timer = setTimeout(step, 24);
    };
    timer = setTimeout(step, 40);
  }
  let timer = 0;
  off.push(() => { drawSeq++; clearTimeout(timer); });

  // ---- one problem at a time
  function drawSingle({ focus = false } = {}) {
    ++drawSeq;
    oneBox.replaceChildren();
    if (!shown.length) return;
    at = Math.max(0, Math.min(shown.length - 1, at));
    const p = shown[at];
    const prev = h('button', { type: 'button', class: 'btn', id: 'bank-prev', disabled: at === 0 ? true : null }, '← Previous');
    const next = h('button', { type: 'button', class: 'btn btn-primary', id: 'bank-next', disabled: at >= shown.length - 1 ? true : null }, 'Next →');
    prev.addEventListener('click', () => { at -= 1; drawSingle({ focus: true }); syncHash(); });
    next.addEventListener('click', () => { at += 1; drawSingle({ focus: true }); syncHash(); });
    const pos = h('span', { class: 'bank-one-pos', id: 'bank-pos', role: 'status' }, `${at + 1} of ${shown.length}`);
    const nav = () => h('div', { class: 'bank-one-nav no-print' }, prev, pos, next);
    const card = makeCard(p);
    oneBox.append(titleEl('h2', { class: 'bank-one-group', id: 'bank-one-title', tabindex: '-1' }, groupOf(p)), card || h('p', { class: 'empty-note' }, 'This problem could not be drawn.'), nav());
    if (focus) { const t = oneBox.querySelector('#bank-one-title'); if (t) safe(() => t.focus({ preventScroll: true })); safe(() => oneBox.scrollIntoView({ block: 'start' })); }
  }

  function draw(opts) {
    const one = f.view === 'one';
    segList.setAttribute('aria-pressed', String(!one));
    segOne.setAttribute('aria-pressed', String(one));
    groupsBox.hidden = one && shown.length > 0;
    oneBox.hidden = !one || !shown.length;
    if (!shown.length) {
      jump.hidden = true;
      ++drawSeq;
      oneBox.replaceChildren();
      groupsBox.hidden = false;
      groupsBox.replaceChildren(h('p', { class: 'empty-note', id: 'bank-empty' }, 'No problem matches these filters. Clear a filter or pick another set of problems.'));
      return;
    }
    if (one) { groupsBox.replaceChildren(); cards.clear(); pending = []; groups = []; jump.hidden = true; drawSingle(opts); } else { oneBox.replaceChildren(); drawList(); }
  }

  function apply() {
    for (const b of srcChips.querySelectorAll('button[data-key]')) b.setAttribute('aria-pressed', String(b.dataset.key === f.src));
    for (const b of kindChips.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.key === f.kind));
    undone.checked = f.undone;
    const active = [f.kind, f.place, f.trick, f.proc, f.proof, f.undone].filter(Boolean).length;
    moreN.hidden = !active;
    moreN.textContent = String(active);
    shown = filtered();
    if (targetId) { const i = shown.findIndex((p) => p.id === targetId); if (i >= 0) at = i; else targetId = null; }
    paintCount();
    draw();
    syncHash();
  }
  const changed = () => { targetId = null; at = 0; apply(); };

  placeSel.addEventListener('change', () => { f.place = placeSel.value; changed(); });
  trickSel.addEventListener('change', () => { f.trick = trickSel.value; changed(); });
  procSel.addEventListener('change', () => { f.proc = procSel.value; changed(); });
  proofSel.addEventListener('change', () => { f.proof = proofSel.value; changed(); });
  undone.addEventListener('change', () => { f.undone = undone.checked; changed(); });
  srcChips.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('button[data-key]')) targetId = null; }, true);
  let typing = 0;
  search.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { f.q = search.value.trim(); changed(); }, 140); });
  off.push(() => clearTimeout(typing));
  clearBtn.addEventListener('click', () => {
    Object.assign(f, { src: defaultSrc(f.set), place: '', trick: '', proc: '', proof: '', kind: '', undone: false, q: '' });
    search.value = '';
    targetId = null;
    at = 0;
    loadSet();
    apply();
  });
  const setView = (view) => {
    if (f.view === view) return;
    if (view === 'one' && targetId) { const i = shown.findIndex((p) => p.id === targetId); if (i >= 0) at = i; }
    if (view === 'list') targetId = (shown[at] || {}).id || null;
    f.view = view;
    draw();
    syncHash();
    if (view === 'list' && targetId && cards.get(targetId)) focusCard(cards.get(targetId));
  };
  segList.addEventListener('click', () => setView('list'));
  segOne.addEventListener('click', () => setView('one'));
  // Random: a problem that is not done yet, shown on its own (no 30-screen scroll to find it).
  randomBtn.addEventListener('click', () => {
    if (!shown.length) return;
    const open = shown.filter((p) => !isTicked(store, p));
    const from = open.length ? open : shown;
    const cur = f.view === 'one' ? shown[at] : null;
    let p = from[Math.floor(Math.random() * from.length)];
    if (from.length > 1 && cur && cur.id === p.id) p = from[(from.indexOf(p) + 1) % from.length];
    at = shown.indexOf(p);
    targetId = null;
    f.view = 'one';
    draw({ focus: true });
    syncHash();
    const btn = oneBox.querySelector('.ladder-controls button:not([hidden])');
    if (btn) safe(() => btn.focus({ preventScroll: true }));
  });

  // After a reveal the next button must still be on screen: 7 of 16 taps used to push it under the fold.
  const follow = (e) => {
    const b = e.target instanceof Element ? e.target.closest('.ladder-controls button') : null;
    if (!b) return;
    const box = b.closest('.ladder-controls');
    requestAnimationFrame(() => safe(() => {
      const next = box.querySelector('button:not([hidden])');
      if (!next) return;
      const r = next.getBoundingClientRect();
      const over = r.bottom + 14 - window.innerHeight;
      if (over > 0) window.scrollBy({ top: over, behavior: calm() ? 'auto' : 'smooth' });
    }));
  };
  el.addEventListener('click', follow);
  off.push(() => el.removeEventListener('click', follow));

  // Focus switch: the problem that was under the header comes back under the header (its group is opened if folded).
  const headLine = () => { try { const hd = document.getElementById('site-header'); if (hd) return Math.max(0, hd.getBoundingClientRect().bottom); } catch { /* fall through */ } return 64; };
  safe(() => ctx.scrollAnchor({
    capture: () => {
      const line = headLine();
      for (const c of el.querySelectorAll('#bank-list .pcard, #bank-one .pcard')) {
        const r = c.getBoundingClientRect();
        if (r.bottom > line + 20 && (r.width || r.height)) return { id: c.getAttribute('data-problem'), off: Math.round(line - r.top), shown: c.reveal ? c.reveal.count() : 0 };
      }
      return null;
    },
    restore: (key) => {
      if (!key || !key.id) return false;
      const i = shown.findIndex((p) => p.id === key.id);
      if (i < 0) return false;
      if (f.view === 'one') { if (at !== i) { at = i; drawSingle(); syncHash(); } }
      else {
        const g = groups.find((x) => x.rows.some((p) => p.id === key.id));
        if (g && !g.open) openGroup(g, true);
        while (!cards.get(key.id) && pending.length) drawOne(pending.shift());
      }
      const card = f.view === 'one' ? oneBox.querySelector('.pcard') : cards.get(key.id);
      if (!card) return false;
      if (key.shown && card.reveal) safe(() => card.reveal.show(key.shown));
      const inset = Math.min(key.off | 0, card.offsetHeight - 8);   // not `off`: that is the station's cleanup list, used below
      // Look again while the phone header settles; stop as soon as the reader touches the page.
      let alive = true;
      const timers = [];
      const stop = () => { alive = false; for (const t of timers) clearTimeout(t); for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.removeEventListener(ev, stop, true); };
      const place = () => {
        if (!alive || !card.isConnected) return;
        const dy = card.getBoundingClientRect().top - (headLine() - inset);
        if (Math.abs(dy) > 1) safe(() => window.scrollTo({ top: Math.max(0, (window.scrollY || 0) + dy), behavior: 'instant' }));
      };
      for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(ev, stop, { capture: true, passive: true });
      place();
      for (const ms of [40, 120, 260, 420, 700, 1000, 1400, 1900, 2500, 3200]) timers.push(setTimeout(place, ms));
      timers.push(setTimeout(stop, 3260));
      off.push(stop);
      return true;
    },
  }));

  loadSet();
  if (f.kind || f.place || f.trick || f.proc || f.proof || f.undone) more.open = true;
  const firstTarget = targetId;
  apply();
  if (firstTarget && f.view === 'list' && cards.get(firstTarget)) focusCard(cards.get(firstTarget), { reveal: 1 });
  return () => { for (const fn of off.splice(0)) safe(fn); };
}

function setHash(ctx, route) {
  try { history.replaceState(history.state, '', ctx.href(route)); } catch { /* sandboxed history */ }
}
