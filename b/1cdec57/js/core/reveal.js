// js/core/reveal.js — the shared reveal ladder ("Show the idea" → "Step 1" → … → "Answer") and the cards built on it:
// problem cards (places, bank, proofs, guide) and procedure cards. Owner: UI agent (ARCHITECTURE 4.3, 4.6).
import { h, rich, richEl, texBlock, refChip, refRow, trapList, titleEl, plainOf } from './rich.js';
import { get, routeOf, resolveRef } from '../data/index.js';
import { stepExtras } from './step-extras.js';

export const PROGRESS2_KEY = 'progress2';
const T1_PROGRESS_KEY = 'progress';

// ---------------------------------------------------------------- progress (ticks)
function readMap(store, key) {
  try {
    const v = store.get(key, {});
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
export function isTicked(store, p) {
  if (!p) return false;
  return p.t1 ? readMap(store, T1_PROGRESS_KEY)[p.t1] === true : readMap(store, PROGRESS2_KEY)[p.id] === true;
}
export function setTicked(store, p, on) {
  const key = p.t1 ? T1_PROGRESS_KEY : PROGRESS2_KEY;
  const id = p.t1 || p.id;
  const m = { ...readMap(store, key) };
  if (on) m[id] = true; else delete m[id];
  try { store.set(key, m, { persist: true }); } catch { /* memory only */ }
}
export function countTicked(store, list) {
  return (list || []).filter((p) => isTicked(store, p)).length;
}

// ---------------------------------------------------------------- the ladder
// items: [{ kind: 'idea'|'step'|'answer'|'note'|'trap', label, button, render(host) }]
// One click reveals one rung. "Show all" and "Hide" sit beside it. The next rung's name is on the button.
let ladderSeq = 0;
export function ladder(items, { id, open = 0, onAll } = {}) {
  const uid = id || `ladder-${++ladderSeq}`;
  const list = h('ol', { class: 'ladder-items', id: `${uid}-items`, 'aria-live': 'polite' });
  const next = h('button', { type: 'button', class: 'btn btn-primary', id: `${uid}-next`, 'aria-controls': `${uid}-items` });
  const all = h('button', { type: 'button', class: 'btn', id: `${uid}-all`, 'aria-controls': `${uid}-items` }, 'Show all');
  const hide = h('button', { type: 'button', class: 'btn btn-quiet', id: `${uid}-hide`, 'aria-controls': `${uid}-items` }, 'Hide');
  const controls = h('div', { class: 'ladder-controls no-print' }, next, all, hide);
  const root = h('div', { class: 'ladder', id: uid }, list, controls);
  let shown = 0;

  function add(i, animate) {
    const it = items[i];
    const li = h('li', { class: `step-card${animate ? ' is-new' : ''}`, 'data-kind': it.kind });
    if (it.label) li.append(titleEl('span', { class: 'step-label' }, it.label));
    try { it.render(li); } catch (err) { li.append('This step could not be drawn.'); console.warn('[mv] ladder step skipped', err); }
    list.append(li);
  }
  function sync() {
    const left = items.length - shown;
    next.hidden = left <= 0;
    all.hidden = left <= 1;
    hide.hidden = shown === 0;
    if (left > 0) {
      const it = items[shown];
      next.textContent = it.button || (it.kind === 'idea' ? 'Show the idea' : it.kind === 'answer' ? 'Show the answer' : `Show ${plainOf(it.label || 'the next step')}`);
    }
    root.dataset.shown = String(shown);
  }
  function show(n, animate) {
    const to = Math.max(0, Math.min(items.length, n));
    if (to < shown) { list.replaceChildren(); shown = 0; }
    while (shown < to) { add(shown, animate && shown === to - 1); shown++; }
    sync();
  }
  next.addEventListener('click', () => show(shown + 1, true));
  all.addEventListener('click', () => { show(items.length, false); if (onAll) onAll(); });
  hide.addEventListener('click', () => { show(0, false); next.focus(); });
  show(open, false);
  if (!items.length) root.hidden = true;
  return { el: root, show, showAll: () => show(items.length, false), count: () => shown };
}

// The rungs of a problem: idea, Step 1…n, answer, note, traps.
export function problemRungs(p, ctx) {
  const items = [];
  if (p.idea) items.push({ kind: 'idea', label: 'The idea', button: 'Show the idea', render: (li) => li.append(richEl('p', null, p.idea)) });
  (p.steps || []).forEach((s, i) => {
    const label = p.t1 ? (s.title || `Route ${i + 1}`) : `Step ${i + 1}${s.title ? ': ' + s.title : ''}`;
    items.push({
      kind: 'step', label, button: p.t1 ? `Show the ${String(s.title || 'next route').toLowerCase()}` : `Show Step ${i + 1}`,
      render: (li) => {
        if (s.text) li.append(richEl('p', null, s.text));
        if (s.tex) li.append(texBlock(s.tex));
        const why = refRow(s.refs, ctx, { label: 'Uses' });
        if (why) li.append(why);
        const extras = stepExtras(`problem:${p.id}/${i + 1}`, { ctx });
        if (extras) li.append(extras);
      },
    });
  });
  if (p.answer && (p.answer.tex || p.answer.text)) {
    items.push({
      kind: 'answer', label: 'Answer', button: 'Show the answer',
      render: (li) => {
        if (p.answer.tex) li.append(texBlock(p.answer.tex)); else li.append(h('p', null, String(p.answer.text)));
        if (p.note) li.append(richEl('p', { class: 'muted' }, p.note));
        const traps = trapList(p.traps);
        if (traps) li.append(h('span', { class: 'kicker' }, 'Traps'), traps);
      },
    });
  }
  return items;
}

const SOURCE_TONE = { review: 'review', hw: 'hw', lecture: 'lecture', text: 'text', practice: 'practice' };

// A problem card. opts: { open: rungs already shown, compact: no chips, heading: 'h3', here: placeId (hide "at" chip) }
export function problemCard(p, ctx, opts = {}) {
  if (!p) return null;
  const store = ctx.store;
  const uid = `${opts.idPrefix || 'p'}-${p.id}`;
  const src = p.source || {};
  const card = h('article', { class: 'pcard', id: uid, 'data-problem': p.id, 'data-source': src.kind || '', 'aria-label': src.label || p.id });
  const head = h('div', { class: 'pcard-head' },
    h('span', { class: 'source-badge', 'data-source': p.t1 ? 'text' : SOURCE_TONE[src.kind] || 'text' }, src.label || p.id));
  if (p.kind === 'proof') head.append(h('span', { class: 'badge', 'data-tone': 'output' }, 'Proof'));
  if (p.kind === 'sketch') head.append(h('span', { class: 'badge', 'data-tone': 'input' }, 'Sketch'));
  if (p.check) head.append(h('span', { class: 'checked-badge', title: 'The answer was verified numerically by tools/check-math.mjs' }, 'checked numerically'));
  const tick = h('input', { type: 'checkbox', id: `${uid}-tick` });
  tick.checked = isTicked(store, p);
  tick.addEventListener('change', () => { setTicked(store, p, tick.checked); card.dataset.done = String(tick.checked); if (opts.onTick) opts.onTick(p, tick.checked); });
  card.dataset.done = String(tick.checked);
  head.append(h('label', { class: 'check pcard-tick', for: `${uid}-tick` }, tick, h('span', null, 'Done')));
  card.append(head, richEl(opts.statementTag || 'p', { class: 'pcard-statement' }, p.statement || ''));

  const lad = ladder(problemRungs(p, ctx), { id: `${uid}-ladder`, open: opts.open === 'all' ? 999 : opts.open || 0 });
  card.append(lad.el);

  if (opts.related === 'text') {
    const rel = relatedLine(p, ctx, opts);
    if (rel) card.append(rel);
  } else if (!opts.compact) {
    const foot = h('div', { class: 'pcard-foot' });
    for (const t of p.tricks || []) { const c = refChip(`trick:${t}`, ctx, { class: 'chip', kindLabel: 'trick' }); if (c) foot.append(c); }
    if (p.procedure) { const c = refChip(`proc:${p.procedure}`, ctx, { class: 'chip', kindLabel: 'procedure' }); if (c) foot.append(c); }
    if (p.proofType) { const c = refChip(`proof:${p.proofType}`, ctx, { class: 'chip', kindLabel: 'proof type' }); if (c) foot.append(c); }
    if (p.place && p.place !== opts.here) {
      const place = get('place', p.place);
      const route = p.t1 ? p.route : routeOf('problem', p.id);
      if (route) foot.append(h('a', { class: 'chip', href: ctx.href ? ctx.href(route) : `#${route}` }, place ? `At ${place.short || place.title}` : 'Open at its place'));
    }
    if (foot.childNodes.length) card.append(foot);
  }
  card.reveal = lad;
  return card;
}

// One wrapped line of text links in place of a card's row of chips (the bank's form, shared with the place pages):
// "Related  Tricks 3 15 · Procedure: … · Proof type: … · At …". Trick numbers carry the name as title and aria-label.
export function relatedLine(p, ctx, opts = {}) {
  const href = (r) => (ctx && ctx.href ? ctx.href(r) : `#${r}`);
  const res = (ref) => { try { const r = resolveRef(ref); return r && r.item ? r : null; } catch { return null; } };
  const line = h('p', { class: 'pcard-related' }, h('b', null, 'Related'));
  let n = 0;
  const add = (...nodes) => { if (n++) line.append(h('span', { class: 'sep', 'aria-hidden': 'true' }, '·')); line.append(...nodes); };
  const tricks = (p.tricks || []).map((t) => res(`trick:${t}`)).filter(Boolean);
  if (tricks.length) {
    const bits = [tricks.length > 1 ? 'Tricks ' : 'Trick '];
    tricks.forEach((r, i) => { if (i) bits.push(' '); bits.push(h('a', { class: 'pcard-related-n', href: href(r.route), 'data-ref': `trick:${r.id}`, title: plainOf(r.title), 'aria-label': `Trick ${r.item.n}: ${plainOf(r.title)}` }, String(r.item.n ?? r.title))); });
    add(...bits);
  }
  const proc = p.procedure ? res(`proc:${p.procedure}`) : null;
  if (proc) add('Procedure: ', titleEl('a', { href: href(proc.route), 'data-ref': `proc:${proc.id}` }, proc.title));
  const proof = p.proofType ? res(`proof:${p.proofType}`) : null;
  if (proof) add('Proof type: ', titleEl('a', { href: href(proof.route), 'data-ref': `proof:${proof.id}` }, proof.item.name || proof.title));
  if (p.place && p.place !== opts.here) {
    const place = get('place', p.place);
    const route = p.t1 ? p.route : routeOf('problem', p.id);
    if (route) add('At ', titleEl('a', { href: href(route), 'data-ref': `place:${p.place}` }, place ? place.short || place.title : 'its place'));
  }
  return n ? line : null;
}

// A procedure card: when → numbered steps (each with a "why" disclosure and ref chips) → result → traps → example link.
export function procedureCard(proc, ctx, opts = {}) {
  if (!proc) return null;
  const uid = `${opts.idPrefix || 'proc'}-${proc.id}`;
  const card = h('article', { class: 'proc-card', id: uid, 'data-proc': proc.id });
  if (opts.title !== false) {
    const H = opts.heading || 'h3';
    card.append(h(H, { class: 'proc-title' }, opts.link === false ? titleEl('span', null, proc.name)
      : titleEl('a', { href: ctx.href(routeOf('proc', proc.id)) }, proc.name)));
  }
  if (proc.when) { const w = h('p', { class: 'proc-when' }, h('b', null, 'When you see '), ' '); rich(w, proc.when, { append: true }); card.append(w); }
  const ol = h('ol', { class: 'proc-steps' });
  (proc.steps || []).forEach((s, i) => {
    const li = h('li', null, richEl('div', { class: 'proc-do' }, s.do || ''));
    const chips = refRow(s.refs, ctx, { label: '' });
    if (s.why || chips) {
      const d = h('details', { id: `${uid}-why-${i + 1}` }, h('summary', { id: `${uid}-why-${i + 1}-toggle` }, 'why'));
      if (opts.whyOpen) d.open = true;
      if (s.why) d.append(richEl('p', { class: 'muted', style: 'margin:0' }, s.why));
      if (chips) d.append(chips);
      li.append(d);
    }
    const extras = stepExtras(`proc:${proc.id}/${i + 1}`, { ctx });
    if (extras) li.append(extras);
    ol.append(li);
  });
  card.append(ol);
  if (proc.table && Array.isArray(proc.table.rows)) card.append(dataTable(proc.table));
  if (proc.result) { const r = h('p', { class: 'proc-result' }, h('span', { class: 'kicker' }, 'You end with '), ' '); rich(r, proc.result, { append: true }); card.append(r); }
  const traps = trapList(proc.traps);
  if (traps) card.append(traps);
  const foot = h('div', { class: 'pcard-foot' });
  for (const t of proc.tricks || []) { const c = refChip(`trick:${t}`, ctx, { class: 'chip', kindLabel: 'trick' }); if (c) foot.append(c); }
  const ex = proc.example ? get('problem', proc.example) : null;
  if (ex && opts.exampleLink !== false) foot.append(h('a', { class: 'chip', href: ctx.href(routeOf('problem', ex.id)) }, `Worked example: ${(ex.source && ex.source.label) || ex.id}`));
  if (foot.childNodes.length) card.append(foot);
  return card;
}

export function dataTable(t) {
  const table = h('table', { class: 'data-table' });
  if (Array.isArray(t.head) && t.head.length) table.append(h('thead', null, h('tr', null, t.head.map((c) => richEl('th', { scope: 'col' }, c)))));
  table.append(h('tbody', null, (t.rows || []).map((row) => h('tr', null, (row || []).map((c) => richEl('td', null, c))))));
  return h('div', { class: 'table-scroll' }, table);
}

// Scroll a card into view under the sticky header and mark it.
export function focusCard(card, { reveal = 0 } = {}) {
  if (!card) return;
  card.classList.add('is-target');
  if (reveal && card.reveal) card.reveal.show(Math.max(card.reveal.count(), reveal));
  requestAnimationFrame(() => {
    try { card.scrollIntoView({ block: 'start' }); } catch { /* old browser */ }
  });
}
