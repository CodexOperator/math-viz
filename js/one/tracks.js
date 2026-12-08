// js/one/tracks.js — study runs ("tracks") over the One Map's items. Pure: no DOM. Importable from Node.
//
// Nothing here is new course content. A track is a list of items the site already has (js/one/items.js), in an order
// the data already gives: a source's own order, a row's worked example and practice list, the bridges, course order.
// The only new words are the names of groups and tracks, and the plain reasons built from relations.
//
//   buildTracks(one, { focus }) -> [group]
//       A group: { id, title, blurb, tone, tracks: [track] }
//       A track: { id, group, title, blurb (may hold $...$ maths), stops: [{ item, why?, part? }], minutes?, head?, orders?, links? }
//         id      safe in an address: letters, digits and dashes
//         stops   item = a One Map item id; why = one plain line that says why the stop is here; part = a heading
//         head    the item the track is about (a procedure, a proof format, a trick), when there is one
//         orders  the final only: the order stops it offers, from ORDERS
//         links   the final only: [{ text, route }] pages the old plan pointed at that are not items
//       Only items in the focus are kept. A track with no stop is left out; so is a group with no track.
//   trackById(groups, id) -> track | null
//   stopsOf(one, track, { order, isTicked, focus }) -> [{ item, why?, part?, pairs? }]
//       The stops to play. Every track but the final has one order. The final has four:
//         't1'    Test 1 review, then Test 2 review, then the tricks and proof formats to say from memory
//         't2'    Test 2 review first
//         'new'   the 't1' order without the problems that are ticked (isTicked(item) -> boolean)
//         'pair'  each Test 2 review problem with what it stands on from Test 1 (pairs = pairsFor)
//   pairsFor(one, problemId) -> [{ kind, item, because, ... }]
//       What a Test 2 problem stands on, from relations that exist:
//         'easier'  a Test 1 problem that uses the same idea, trick or proof format   (+ shared: [ids], strong)
//         'bridge'  a bridge (js/data/focus.js BRIDGES) that ends at the problem's place; item = a Test 1 review
//                   problem at the bridge's start, or an idea there                    (+ from, to)
//         'idea'    a Test 1 idea the problem uses                                     (+ steps: [n])
//         'setup'   the item the problem's own first step stands on (pathOf)           (+ step: 1)
//       Best first. None when nothing honest exists.
//   courseKey(one, item) -> number   where an item sits in course order: mind-map level, then its place in the menu
//   encodeTrackToken({ track, order, stop }) -> 'final~pair.3' · decodeTrackToken(token, groups) -> { track, order, stop }
//   progressOf(one, stops, isTicked) -> { done, of }   over the problems among the stops, each counted once
import { BRIDGES, T1_PLACES, T2_PLACES } from '../data/focus.js';
import { get } from '../data/index.js';
import { STATIONS } from '../registry.js';
import { pathOf, inFocusItem } from './items.js';

export const ORDERS = Object.freeze([
  { id: 't1', label: 'Test 1 first', say: 'Chapters 1 to 6 in course order.' },
  { id: 't2', label: 'Test 2 first', say: 'Chapters 4 to 6, then Chapters 1 to 3.' },
  { id: 'new', label: 'Not ticked yet', say: 'Only the problems you have not ticked.' },
  { id: 'pair', label: 'Side by side', say: 'Each Test 2 problem beside what it stands on from Test 1.' },
]);
export const GROUPS = Object.freeze([
  { id: 'final', title: 'The final', blurb: 'One run through the whole class.', tone: 'var(--output)' },
  { id: 'tests', title: 'The tests', blurb: 'The professor’s review set for each test.', tone: 'var(--cart)' },
  { id: 'drills', title: 'Drills', blurb: 'The tricks, and the bridges from Test 1 to Test 2.', tone: 'var(--accent)' },
  { id: 'procs', title: 'Procedures', blurb: 'One procedure, then the problems that use it.', tone: 'var(--polar)' },
  { id: 'proofs', title: 'Proof formats', blurb: 'One proof format, then the proofs written in it.', tone: 'var(--output)' },
  { id: 'tricks', title: 'Tricks', blurb: 'One trick, then the problems it shows up in.', tone: 'var(--polar)' },
  { id: 'homework', title: 'Homework', blurb: 'Each homework set, in the book’s order.', tone: 'var(--input)' },
  { id: 'practice', title: 'Practice', blurb: 'Lecture examples and extra practice.', tone: 'var(--seam)' },
]);
// The proof formats the old plan for the final asks for from memory (FINAL_PLAN in js/stations/all-home.js, step 6).
export const FINAL_FORMATS = Object.freeze(['eps-n', 'iff', 'onto-1to1', 'radius-compare', 'ml-bound', 'param-formula', 'liouville']);
// The old plan's minutes for the parts this track holds: Test 2 review 60, Test 1 pass 40, tricks 15, proof formats 25.
export const FINAL_MINUTES = 140;
// The pages the old plan pointed at that are not items of the map (its steps 1, 7 and 8).
const FINAL_LINKS = [
  { text: 'The whole class in eight lines', route: 'home' },
  { text: 'Guide: Test 1 review', route: 'guide-g18' },
  { text: 'The quadrant table', route: 'procedures-compute-log' },
  { text: 'The Staircase', route: 'staircase' },
];

const plain = (s) => String(s == null ? '' : s).replace(/\$([^$]*)\$/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const t1 = (it) => !!it && Array.isArray(it.focus) && it.focus.includes('t1');
const t2 = (it) => !!it && Array.isArray(it.focus) && it.focus.includes('t2');
const PLACE_ORDER = [...T1_PLACES, ...T2_PLACES];
const stepsIn = (it) => { const r = it.row; const s = it.kind === 'proof' ? r.template : r.steps; return Array.isArray(s) ? s.length : 0; };
const SRC_RANK = { review: 0, hw: 1, lecture: 2, text: 2, practice: 3 };
const srcKind = (it) => (it.row.source || {}).kind || '';
const SRC_WORD = { review: 'review problem', hw: 'homework problem', lecture: 'lecture example', text: 'book example', practice: 'practice problem' };

// The short name of a place: a Test 2 place's own short name, or the title of a Test 1 station up to its colon.
export function placeName(id) {
  const pl = get('place', id);
  if (pl && (pl.short || pl.title)) return pl.short || pl.title;
  const st = STATIONS.find((s) => s.id === id);
  return st ? String(st.title).split(':')[0] : String(id);
}

// Course order: the mind-map level first (Chapters 1 to 6), then the place's spot in the menu, then the data's order.
export function courseKey(one, item) {
  const it = typeof item === 'string' ? one.byId.get(item) : item;
  if (!it) return Infinity;
  const lv = Number.isFinite(it.level) ? it.level : 99;
  const pi = PLACE_ORDER.indexOf(it.row.place);
  return lv * 1000 + (pi < 0 ? 999 : pi);
}
const byCourse = (one) => (a, b) => courseKey(one, a) - courseKey(one, b) || a.n - b.n;

// The two things a relation can say about a problem and a move: either end may be `from` (see items.js: one line a pair).
function linked(one, id, pred) {
  const out = [];
  for (const r of one.uses(id)) { const o = one.byId.get(r.to); if (pred(o, r)) out.push({ o, r }); }
  for (const r of one.usedBy(id)) { const o = one.byId.get(r.from); if (pred(o, r)) out.push({ o, r }); }
  return out;
}

// The item that stands for one end of a bridge: a review problem not used yet, else any review problem, else an idea.
const pickEnd = (there, used) => there.find((o) => o.kind === 'problem' && !used.has(o.id)) || there.find((o) => o.kind === 'problem') || there.find((o) => !used.has(o.id)) || there[0] || null;

// ---- what a Test 2 problem stands on
export function pairsFor(one, problemId) {
  const me = one.byId.get(problemId);
  if (!me || me.kind !== 'problem' || t1(me)) return [];
  const path = pathOf(one, me.id);
  const stepsUsing = (id) => (path ? path.steps.filter((s) => s.rests.includes(id)).map((s) => s.n) : []);
  const stepWord = (ns) => (ns.length ? `Step ${ns.join(' and ')} of this problem uses` : 'This problem uses');

  // The Test 1 ideas it uses. Chapter ideas first, the real-number rules last.
  const ideas = [];
  for (const r of one.uses(me.id)) {
    const o = one.byId.get(r.to);
    if (r.kind !== 'uses' || o.kind !== 'concept' || !t1(o)) continue;
    const ns = stepsUsing(o.id);
    ideas.push({ kind: 'idea', item: o.id, steps: ns, because: `${stepWord(ns)} ${plain(o.title)}, an idea from Test 1.` });
  }
  ideas.sort((a, b) => { const A = one.byId.get(a.item); const B = one.byId.get(b.item); return (B.row.level > 0) - (A.row.level > 0) || b.steps.length - a.steps.length || A.n - B.n; });

  // A Test 1 problem that uses one of the same ideas, tricks, procedures or proof formats.
  const mine = new Map();      // what I use -> weight
  for (const { o, r } of linked(one, me.id, (o, r) => (r.kind === 'uses' || r.kind === 'example') && o.kind !== 'problem' && o.kind !== 'form')) mine.set(o.id, o.kind === 'concept' && !(o.row.level > 0) ? 1 : 2);
  const mates = new Map();
  for (const [id] of mine) {
    for (const { o } of linked(one, id, (o, r) => (r.kind === 'uses' || r.kind === 'example') && o.kind === 'problem' && t1(o))) {
      if (!mates.has(o.id)) mates.set(o.id, []);
      if (!mates.get(o.id).includes(id)) mates.get(o.id).push(id);
    }
  }
  const scored = [...mates].map(([id, shared]) => ({ o: one.byId.get(id), shared, score: shared.reduce((a, s) => a + mine.get(s), 0), strong: shared.some((s) => mine.get(s) === 2) }));
  scored.sort((a, b) => b.score - a.score || (SRC_RANK[srcKind(a.o)] ?? 9) - (SRC_RANK[srcKind(b.o)] ?? 9) || stepsIn(a.o) - stepsIn(b.o) || a.o.n - b.o.n);
  const easier = scored.slice(0, 3).map((x) => ({
    kind: 'easier', item: x.o.id, shared: x.shared, strong: x.strong,
    because: `A Test 1 ${SRC_WORD[srcKind(x.o)] || 'problem'} that uses the same ${x.shared.length > 1 ? 'things' : one.byId.get(x.shared[0]).kind === 'concept' ? 'idea' : 'move'}: ${x.shared.map((s) => plain(one.byId.get(s).title)).join('; ')}.`,
  }));

  // The bridges that end at its place. The partner is a Test 1 review problem at the bridge's start, else an idea there.
  const bridges = [];
  const taken = new Set();
  for (const b of BRIDGES) {
    if (b.to !== me.row.place) continue;
    const there = one.items.filter((o) => o.row.place === b.from && ((o.kind === 'problem' && srcKind(o) === 'review' && t1(o)) || (o.kind === 'concept' && t1(o))));
    there.sort((x, y) => (x.kind === 'problem' ? 0 : 1) - (y.kind === 'problem' ? 0 : 1) || x.n - y.n);
    const pick = pickEnd(there, taken);
    if (!pick) continue;
    taken.add(pick.id);
    bridges.push({ kind: 'bridge', item: pick.id, from: b.from, to: b.to, because: `Bridge from ${placeName(b.from)} to ${placeName(b.to)}. ${b.why}` });
  }

  // Its own first step: the item that step stands on.
  const setup = [];
  if (path && path.steps[0] && path.steps[0].at !== me.id) {
    const st = path.steps[0];
    const at = one.byId.get(st.at);
    setup.push({ kind: 'setup', item: at.id, step: 1, because: `Step 1 of this problem${st.title && st.title !== 'Step 1' ? `, “${plain(st.title)}”,` : ''} stands on ${plain(at.title)}.` });
  }
  return [...easier.filter((x) => x.strong), ...bridges, ...ideas, ...setup, ...easier.filter((x) => !x.strong)];
}

// ---- the tracks
export function buildTracks(one, { focus = 'all' } = {}) {
  const shown = (it) => !!it && inFocusItem(it, focus);
  const cmp = byCourse(one);
  const problems = one.items.filter((it) => it.kind === 'problem');
  const bySource = (key) => problems.filter((it) => it.source === key);
  const made = new Map(GROUPS.map((g) => [g.id, { ...g, tracks: [] }]));
  const add = (group, t) => {
    const stops = (t.stops || []).filter((s) => shown(one.byId.get(s.item)));
    if (!stops.length || (t.head && !shown(one.byId.get(t.head)))) return null;
    const track = { ...t, group, stops };
    made.get(group).tracks.push(track);
    return track;
  };
  const sections = (its) => { const s = [...new Set(its.map((it) => (it.row.source || {}).section).filter(Boolean))]; return s.length ? `Section${s.length > 1 ? 's' : ''} ${s.join(', ')}. ` : ''; };
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // The tests: each review set in the professor's own order.
  const rev1 = bySource('rev-t1');
  const rev2 = bySource('rev-t2');
  add('tests', { id: 'rev-t1', title: 'Test 1 review', blurb: `The professor’s review set for Test 1, in handout order. ${count(rev1.length, 'problem')}.`, stops: rev1.map((it) => ({ item: it.id })) });
  add('tests', { id: 'rev-t2', title: 'Test 2 review', blurb: `The professor’s review set for Test 2, in his order. ${count(rev2.length, 'problem')}.`, stops: rev2.map((it) => ({ item: it.id })) });

  // Homework and practice, in the data's order.
  for (let n = 1; n <= 10; n++) {
    const its = bySource(`hw-${n}`);
    if (its.length) add('homework', { id: `hw-${n}`, title: `Homework ${n}`, blurb: `${sections(its)}${count(its.length, 'problem')}.`, stops: its.map((it) => ({ item: it.id })) });
  }
  const lec = bySource('lecture').slice().sort(cmp);
  add('practice', { id: 'lecture', title: 'Lecture and book examples', blurb: `Examples worked in lecture or in the book, in course order. ${count(lec.length, 'problem')}.`, stops: lec.map((it) => ({ item: it.id })) });
  for (const [key, title] of [['prac-t1', 'Practice, Test 1'], ['prac-t2', 'Practice, Test 2']]) {
    const its = bySource(key);
    add('practice', { id: key, title, blurb: `Extra problems like the homework and the review. ${count(its.length, 'problem')}.`, stops: its.map((it) => ({ item: it.id })) });
  }

  // One track for each procedure, proof format and trick: the move itself, then the problems the data links to it.
  // The row's own worked example comes first, then its own practice list, then the rest, the shortest first.
  const moveTrack = (group, it, firstIds, firstWhy, restWhy) => {
    const rel = linked(one, it.id, (o, r) => o.kind === 'problem' && (r.kind === 'example' || r.kind === 'uses')).map((x) => x.o);
    const first = firstIds.map((x) => ({ o: one.byId.get(`q-${x.id}`), why: x.why })).filter((x) => x.o && rel.includes(x.o));
    const seen = new Set(first.map((x) => x.o.id));
    const rest = rel.filter((o) => !seen.has(o.id)).sort((a, b) => stepsIn(a) - stepsIn(b) || cmp(a, b));
    const stops = [{ item: it.id, why: firstWhy }, ...first.map((x) => ({ item: x.o.id, why: x.why })), ...rest.map((o) => ({ item: o.id, why: restWhy }))];
    const uniq = stops.filter((s, i) => stops.findIndex((q) => q.item === s.item) === i);
    return add(group, { id: it.id, head: it.id, title: plain(it.title), blurb: it.row.when ? `When you see ${it.row.when}` : it.row.cue || '', stops: uniq });
  };
  for (const it of one.items.filter((x) => x.kind === 'proc')) moveTrack('procs', it, it.row.example ? [{ id: it.row.example, why: 'The worked example.' }] : [], 'The procedure. Read its steps first.', 'A problem that uses this procedure.');
  for (const it of one.items.filter((x) => x.kind === 'proof')) {
    const first = [...(it.row.worked ? [{ id: it.row.worked, why: 'The worked proof.' }] : []), ...(it.row.practice || []).map((id) => ({ id, why: 'Practice in this format.' }))];
    moveTrack('proofs', it, first, 'The format. Read its lines first.', 'A proof written in this format.');
  }
  const tricks = one.items.filter((x) => x.kind === 'trick');
  for (const it of tricks) {
    const first = [...(it.row.example && it.row.example.problem ? [{ id: it.row.example.problem, why: 'The trick’s own example.' }] : []), ...(it.row.costumes || []).filter((c) => c.problem).map((c) => ({ id: c.problem, why: 'The same trick in another costume.' }))];
    moveTrack('tricks', it, first, 'The trick. Read the cue, cover the move, say it.', 'A problem that uses this trick.');
  }

  // Drills: every trick in order, and the twelve bridges, each as its Test 1 end and then its Test 2 end.
  add('drills', { id: 'tricks', title: `The ${tricks.filter(shown).length} tricks`, blurb: 'Read the cue, cover the move, say it.', stops: tricks.map((it) => ({ item: it.id })) });
  if (rev1.some(shown) && rev2.some(shown)) {
    const stops = [];
    const used = new Set();
    const endOf = (place, isTest) => {
      const there = one.items.filter((o) => o.row.place === place && shown(o) && ((o.kind === 'problem' && srcKind(o) === 'review' && isTest(o)) || (o.kind === 'concept' && isTest(o))));
      there.sort((x, y) => (x.kind === 'problem' ? 0 : 1) - (y.kind === 'problem' ? 0 : 1) || x.n - y.n);
      const pick = pickEnd(there, used);
      if (pick) used.add(pick.id);
      return pick;
    };
    for (const b of BRIDGES) {
      const a = endOf(b.from, t1);
      const z = endOf(b.to, t2);
      if (!a || !z) continue;
      const why = `Bridge from ${placeName(b.from)} to ${placeName(b.to)}. ${b.why}`;
      stops.push({ item: a.id, why, part: `${placeName(b.from)} to ${placeName(b.to)}`, bridge: `${b.from}>${b.to}`, end: 'from' }, { item: z.id, why, bridge: `${b.from}>${b.to}`, end: 'to' });
    }
    add('drills', { id: 'bridges', title: 'The bridges', blurb: 'For each bridge, the Test 1 end, then the Test 2 end it turns into. These are the questions that mix chapters.', stops });
  }

  // The final: one run in course order. Test 1 review, Test 2 review, then what the old plan says to do from memory.
  {
    const h1 = rev1.filter(shown).sort(cmp);
    const h2 = rev2.filter(shown).sort(cmp);
    const formats = FINAL_FORMATS.map((id) => one.byId.get(`f-${id}`)).filter(shown);
    const stops = [
      ...h1.map((it, i) => ({ item: it.id, part: i ? undefined : 'Test 1 review, Chapters 1 to 3', half: 't1' })),
      ...h2.map((it, i) => ({ item: it.id, part: i ? undefined : 'Test 2 review, Chapters 4 to 6', half: 't2' })),
      ...tricks.filter(shown).map((it, i) => ({ item: it.id, part: i ? undefined : 'From memory: the tricks', half: 'memory' })),
      ...formats.map((it, i) => ({ item: it.id, part: i ? undefined : 'From memory: the proof formats', half: 'memory' })),
    ];
    const both = h1.length && h2.length;
    add('final', {
      id: 'final', title: 'The final', stops,
      blurb: both ? 'The whole class as one run in course order: both review sets, then the tricks and the proof formats from memory. Pick the order below.'
        : `Only the ${h1.length ? 'Test 1' : 'Test 2'} half is in this focus. Switch to Whole class for all of it.`,
      orders: both ? ORDERS.map((o) => o.id) : [h1.length ? 't1' : 't2', 'new'],
      ...(both ? { minutes: FINAL_MINUTES } : {}),
      links: FINAL_LINKS,
    });
  }
  return GROUPS.map((g) => made.get(g.id)).filter((g) => g.tracks.length);
}

export function trackById(groups, id) {
  for (const g of groups || []) for (const t of g.tracks) if (t.id === id) return t;
  return null;
}

// The stops to play, in the order chosen. Only the final has more than one order.
export function stopsOf(one, track, { order = '', isTicked = () => false } = {}) {
  if (!track) return [];
  if (!track.orders) return track.stops;
  const ord = track.orders.includes(order) ? order : track.orders[0];
  const head = (list, part) => list.map((s, i) => ({ ...s, part: i ? undefined : part }));
  const partOf = (half) => (track.stops.find((s) => s.half === half && s.part) || {}).part;
  const half = (id) => track.stops.filter((s) => s.half === id);
  const memory = track.stops.filter((s) => s.half === 'memory');
  if (ord === 't1') return track.stops;
  if (ord === 't2') return [...head(half('t2'), partOf('t2')), ...head(half('t1'), partOf('t1')), ...memory];
  if (ord === 'new') {
    const left = (id) => half(id).filter((s) => !isTicked(one.byId.get(s.item)));
    return [...head(left('t1'), partOf('t1')), ...head(left('t2'), partOf('t2')), ...memory];
  }
  // Side by side: each Test 2 review problem with what it stands on from Test 1.
  return head(half('t2'), 'Test 2 review, each beside its Test 1 partner').map((s) => ({ ...s, pairs: pairsFor(one, s.item) }));
}

export function progressOf(one, stops, isTicked = () => false) {
  const ids = [...new Set((stops || []).map((s) => s.item))].filter((id) => (one.byId.get(id) || {}).kind === 'problem');
  return { done: ids.filter((id) => isTicked(one.byId.get(id))).length, of: ids.length };
}

// ---- the address: tracks-<trackId>[~<order>][.<stop>]. Nothing open is plain 'tracks'.
export function encodeTrackToken({ track = null, order = '', stop = 0 } = {}) {
  if (!track) return '';
  return `${track}${order ? `~${order}` : ''}${stop > 0 ? `.${stop}` : ''}`;
}
export function decodeTrackToken(token, groups) {
  const s = String(token || '');
  const dot = s.lastIndexOf('.');
  const head = dot < 0 ? s : s.slice(0, dot);
  const stopS = dot < 0 ? '' : s.slice(dot + 1);
  const [id, ord] = head.split('~');
  const track = trackById(groups, id);
  if (!track) return { track: null, order: '', stop: 0 };
  const order = track.orders ? (track.orders.includes(ord) ? ord : track.orders[0]) : '';
  const stop = /^\d+$/.test(stopS) ? Number(stopS) : 0;
  return { track: track.id, order, stop };
}
