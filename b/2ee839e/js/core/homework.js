// js/core/homework.js — the Test 1 homework from the book (HW1 to HW5 and the practice like them) on the Test 1 pages.
//
// The router calls mountHomework(section, ctx) after a Test 1 station has mounted (the way it mounts the Watch panels):
// the problems whose `place` is that station appear as one "Homework from the book" fold above the station's closing
// links, in the same problem cards as the bank. '#t1/arithmetic-hw-1-2-4a' opens the fold at that card.
// The Problem Index calls homeworkIndex(ctx) for its Homework section: one fold per homework, a link per problem.
//
// Loaded lazily, so a Test 1 page fetches the homework data only after it is on screen. homeworkGroups, homeworkNumber
// and homeworkRoute are pure (importable from Node).

import { PROBLEMS_T1_HW, inFocus } from '../data/index.js';
import { stationById } from '../registry.js';
import { h, safe, titleEl } from './rich.js';
import { problemCard, focusCard, isTicked } from './reveal.js';

// 3 for "HW3 · 1.6 #9(a)" and "Like HW3 · …". Chapter 2 writes "HW 2.1 #3b": its number is the one its section's
// practice problems carry ("Like HW4: 2.1 #3a").
const numIn = (p) => p.hw || Number((/HW(\d+)/.exec((p.source && p.source.label) || '') || [])[1]) || 0;
const BY_SECTION = new Map();
for (const p of PROBLEMS_T1_HW) if (numIn(p) && !BY_SECTION.has(p.source.section)) BY_SECTION.set(p.source.section, numIn(p));
export const homeworkNumber = (p) => numIn(p) || BY_SECTION.get(p.source && p.source.section) || 0;

// The deep link of a homework problem inside the focus the reader is in: its station, then its id.
export const homeworkRoute = (p) => `${p.place}-${p.id}`;

// 'hw-1-2-4a' -> 'arithmetic-hw-1-2-4a', or null for an id that is not a homework problem (the router's '#problem-…' links).
export function homeworkRouteById(id) {
  const p = PROBLEMS_T1_HW.find((x) => x.id === id);
  return p ? homeworkRoute(p) : null;
}

export const homeworkAt = (stationId, focus) => PROBLEMS_T1_HW.filter((p) => p.place === stationId && inFocus(p, focus));

// [{ n: 1, sections: ['1.2'], assigned: [...], practice: [...] }, …] in homework order.
export function homeworkGroups(focus) {
  const groups = new Map();
  for (const p of PROBLEMS_T1_HW) {
    if (!inFocus(p, focus)) continue;
    const n = homeworkNumber(p);
    if (!groups.has(n)) groups.set(n, { n, sections: [], assigned: [], practice: [] });
    const g = groups.get(n);
    if (p.source.section && !g.sections.includes(p.source.section)) g.sections.push(p.source.section);
    (p.source.kind === 'practice' ? g.practice : g.assigned).push(p);
  }
  return [...groups.values()].sort((a, b) => a.n - b.n);
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- on a station

export function mountHomework(section, ctx) {
  const st = ctx && ctx.station;
  if (!section || !st || !section.isConnected || section.querySelector('.hw-book')) return null;
  const list = homeworkAt(st.id, ctx.focus);
  if (!list.length) return null;

  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token).toLowerCase() : '';
  const target = list.find((p) => p.id === token) || null;
  const assigned = list.filter((p) => p.source.kind !== 'practice').length;
  const uid = `${st.id}-homework`;
  const items = h('ul', { class: 'pcard-list', id: `${uid}-items` });
  const count = h('span', { class: 'hw-book-count muted' });
  const fold = h('details', { class: 'hw-book-fold', id: `${uid}-fold` },
    h('summary', { id: `${uid}-toggle` }, h('span', { class: 'hw-book-title' }, 'Homework from the book'), count),
    h('p', { class: 'muted hw-book-note' },
      `${plural(assigned, 'assigned problem')} and ${plural(list.length - assigned, 'practice problem')} like them that live at this place. One click shows one step.`),
    items);
  const box = h('section', { class: 'panel hw-book', id: uid, 'aria-label': 'Homework from the book' }, fold);

  const paintCount = () => { count.textContent = `${list.filter((p) => isTicked(ctx.store, p)).length} of ${list.length} done`; };
  const cards = new Map();
  let built = false;
  function build() {
    if (built) return;
    built = true;
    for (const p of list) {
      const card = safe(() => problemCard(p, ctx, { idPrefix: st.id, here: st.id, compact: true, onTick: paintCount, open: p === target ? 1 : 0 }));
      if (!card) continue;
      cards.set(p.id, card);
      items.append(h('li', null, card));
    }
  }
  fold.addEventListener('toggle', () => { if (fold.open) build(); });
  paintCount();

  const links = [...section.querySelectorAll('.station-links')].pop();
  if (links) links.before(box); else section.append(box);

  // Closed on a long page (every Test 1 place with a picture is one); open when the page is short or a link asked for a card.
  if (target || section.offsetHeight < 1.5 * window.innerHeight) { fold.open = true; build(); }
  if (target && cards.get(target.id)) focusCard(cards.get(target.id), { reveal: 1 });
  return box;
}

// ---------------------------------------------------------------- in the Problem Index

function row(p, ctx) {
  const st = stationById(p.place);
  const done = isTicked(ctx.store, p);
  return h('li', { class: 'hw-row', 'data-done': String(done) },
    h('a', { class: 'hw-row-link', id: `problems-hw-${p.id}`, href: ctx.href(homeworkRoute(p)), 'data-problem': p.id },
      h('span', { class: 'source-badge', 'data-source': p.source.kind }, p.source.label),
      h('span', { class: 'hw-row-topic' }, p.topic || ''),
      st ? titleEl('span', { class: 'hw-row-place muted' }, `at ${st.title.split(':')[0]}`) : null,
      done ? h('span', { class: 'checked-badge' }, 'done') : null));
}

// The Homework section of the Problem Index: HW1 … HW5, each with its "Like HW n" practice after it.
export function homeworkIndex(ctx) {
  const groups = homeworkGroups(ctx.focus);
  if (!groups.length) return null;
  const total = groups.reduce((n, g) => n + g.assigned.length + g.practice.length, 0);
  const out = h('div', { class: 'hw-index' },
    h('p', { class: 'muted' }, `${total} problems from the textbook: every assigned problem, then practice like it. Each one opens as a step-by-step card at the place it lives.`));
  for (const g of groups) {
    const id = `problems-hw${g.n}`;
    const body = h('div', { class: 'hw-index-body' });
    const part = (label, list) => {
      if (!list.length) return;
      body.append(h('h4', { class: 'hw-index-label' }, label), h('ul', { class: 'hw-rows' }, list.map((p) => row(p, ctx))));
    };
    part('Assigned', g.assigned);
    part(`Practice like HW${g.n}`, g.practice);
    out.append(h('details', { class: 'hw-index-fold', id },
      h('summary', { id: `${id}-toggle` },
        h('span', { class: 'hw-book-title' }, `HW${g.n}`),
        h('span', { class: 'muted' }, `${g.sections.length > 1 ? 'Sections' : 'Section'} ${g.sections.join(', ')} · ${g.assigned.length} assigned, ${g.practice.length} practice`)),
      body));
  }
  return out;
}
