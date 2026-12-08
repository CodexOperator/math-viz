// js/one/items.js — the One Map's data: every course item as one list, the relations between them as another, and the
// projections that sort the same items into different trees. Pure: no DOM. Importable from Node.
//
// Nothing here is new mathematics. Every item is a row the site already has (js/data/index.js, js/data/algebra/), and
// every relation is a link those rows already carry.
//
//   buildOne() -> { items, byId, relations, uses(id), usedBy(id), layers, projections }
//       Call it after ensureData('all'). Under Node the data is there at import.
//
//   An item: { id, kind, layer, sub, title, short, focus, row, topic, source, family, depth, n }
//       id      one stable id, the same in every projection and in the address: a letter for the kind, a dash, the
//               row's own id.  c- concept · t- trick · p- procedure · f- proof format · q- problem · a- algebra form
//       kind    'concept' | 'trick' | 'proc' | 'proof' | 'problem' | 'form'
//       layer   'ideas' | 'moves' | 'forms' | 'practice'   (LAYERS below)
//       sub     the finer kind: a concept's own kind (definition, theorem, rule, fact, skill), a problem's (compute,
//               proof, sketch); the kind itself for the rest
//       focus   the row's focus list, or null when it belongs everywhere
//       row     the data row itself
//       topic, source, family, depth, place   the key of its group in each projection (see PROJECTIONS); steps is
//               the length of the longest chain of uses under it. place is the id of the place page the row names
//               (row.place, a trick's first places entry, a form's first stations entry), or 'none'.
//       focus   for a form: the focuses of the ideas and places its row names; null when it names none
//       n       its place in course order inside its kind
//
//   A relation: { from, to, kind }   ids of two items. The one that uses is `from`; what it uses is `to`.
//       'needs'    a concept needs an earlier concept                      (concept.needs)
//       'uses'     a trick, procedure, proof format or problem uses a concept, a trick, a procedure or a proof format
//                  (the rows' concepts / tricks / procedure / proofType fields and the refs of their steps)
//       'example'  a trick, procedure or proof format is shown on a problem (example, costumes, worked, practice)
//       'form'     an item is written in an algebra form                   (form.concepts, js/data/morph-links.js)
//       'op'       an operation turns one algebra form into another         (the Algebra Map's edges)
//
//   LAYERS        the four layers, top first: { id, name, letter, tone, blurb }
//   PROJECTIONS   [{ id, name, hint, groups(items) -> [{ key, name, full }] in order, key(item) }]   full: the long
//       name, where the label on the map is a short one (the places)
//       Every projection puts every item in exactly one group. An item with no natural group goes to the projection's
//       last group, which says so in its name.
//   treeOf(one, projId, { focus, layers }) -> [{ layer, groups: [{ key, name, items }] }]   only what the focus and
//       the chosen layers leave; empty groups and layers are left out
//       flat: true puts everything in one layer, ALL_LAYER ("Everything"): the same groups, each holding items of
//       every kind.
//   inFocusItem(item, focus)
//   pathOf(one, id) -> { id, steps } | null   the walk-through of a problem, a procedure or a proof format: its own
//       steps, in order, each standing on an item of the map.
//       A step: { n, title, text, at, rests, rel, morph, moment, lent }
//         at      the id of the item the step stands on: the first idea or move the step cites, else the owner itself
//         rests   ids of every item the step cites
//         rel     the index in one.relations of the relation between the owner and `at`, or -1
//         morph   { id, step } the step's own algebra animation (js/data/morph-links.js), or null
//         moment  the step's own "see it move" ref (js/data/moments.js), or null
//         lent    { morph, moment } of the item it stands on, used only when the step has none of its own
//   linksOf(one, item) -> [{ text, route }]   where the item lives elsewhere on the site, from links its row carries:
//       its own page, its place, its procedure, its Study Guide section. Routes have no focus prefix.
//   SORT_STOPS, SHOW_STOPS   the stops of the two text sliders on the map. A sort stop is a projection. A show stop is
//       { id, text, layers, flat }: every layer, one layer alone, or everything in one flat layer.
//       showStopOf(layers, flat) -> the index of the stop that state is, or -1 (an old address may name any set).
//   spreadPack(radii, { gap, shape }) -> { pts: [{ x, y, r }], R, hw, hh }   a few circles of different sizes laid out
//       for the frame they are shown in. shape 'wide': the biggest at the left, the second at the right, the rest in a
//       column between them. 'tall': the same, top to bottom. 'pack': round the biggest (sizedPack). Centred on its
//       bounding box; hw and hh are half the box's width and height; R is the circle round it all.
//   token: encodeToken({ proj, layers, flat, open, step }) -> 'topic~ip.q-rev-ct-1.2' · decodeToken(token, one)
//       -> { proj, layers, flat, open, step }   (~x in the layer letters means flat; a second dot and a number is a step of the walk-through)
import { CONCEPTS, LEVELS, PLACES, TRICKS, PROCEDURES, list, get, inFocus, resolveRef } from '../data/index.js';
import { NODES, EDGES } from '../data/algebra/index.js';
import { ALGEBRA_FAMILIES, MORPH_LINKS } from '../data/morph-links.js';
import { MOMENTS } from '../data/moments.js';
import { STATIONS, ALL_STATIONS } from '../registry.js';
import { sizedPack } from '../map/pack.js';

export const LAYERS = Object.freeze([
  { id: 'ideas', name: 'Ideas', letter: 'i', tone: 'var(--cart)', blurb: 'Definitions, theorems, rules and facts.' },
  { id: 'moves', name: 'Moves', letter: 'm', tone: 'var(--polar)', blurb: 'Tricks, procedures and proof formats.' },
  { id: 'forms', name: 'Forms', letter: 'f', tone: 'var(--output)', blurb: 'The algebraic forms everything is written in.' },
  { id: 'practice', name: 'Practice', letter: 'p', tone: 'var(--input)', blurb: 'Review sets, homework, lecture examples and practice problems.' },
]);
const LAYER_OF = { concept: 'ideas', trick: 'moves', proc: 'moves', proof: 'moves', form: 'forms', problem: 'practice' };
const PREFIX = { concept: 'c', trick: 't', proc: 'p', proof: 'f', problem: 'q', form: 'a' };
export const KIND_WORD = { concept: 'Idea', trick: 'Trick', proc: 'Procedure', proof: 'Proof format', problem: 'Problem', form: 'Form',
  definition: 'Definition', theorem: 'Theorem', rule: 'Rule', fact: 'Fact', skill: 'Skill', compute: 'Problem', sketch: 'Sketch problem' };
export const idOf = (kind, rowId) => `${PREFIX[kind]}-${rowId}`;

const plain = (s) => String(s == null ? '' : s).replace(/\$([^$]*)\$/g, '$1').replace(/\*\*/g, '').replace(/\\[a-zA-Z]+|[{}]/g, ' ').replace(/\s+/g, ' ').trim();
const refsOf = (steps) => (steps || []).flatMap((s) => s.refs || []);
const modeOf = (arr) => { const m = new Map(); let best = null; for (const x of arr) { const c = (m.get(x) || 0) + 1; m.set(x, c); if (best == null || c > m.get(best)) best = x; } return best; };

// ---- which group a problem's source is
// 3 for "HW3 · 1.6 #9(a)". "HW 2.1 #3b" names only its section: its number is the one that section's practice problems
// carry ("Like HW4: 2.1 #3a"). The same rule as js/core/homework.js.
const hwIn = (p) => p.hw || Number((/HW(\d+)/.exec((p.source && p.source.label) || '') || [])[1]) || 0;
function sourceOf(p, bySection) {
  const s = p.source || {};
  const t1 = (p.focus || []).includes('t1');
  if (s.kind === 'review') return t1 ? 'rev-t1' : 'rev-t2';
  if (s.kind === 'hw') { const n = hwIn(p) || bySection.get(s.section) || 0; return n ? `hw-${n}` : 'hw-other'; }
  if (s.kind === 'practice') return t1 ? 'prac-t1' : 'prac-t2';
  return 'lecture';
}
const SOURCE_GROUPS = [
  { key: 'rev-t1', name: 'Test 1 review' }, { key: 'rev-t2', name: 'Test 2 review' },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ key: `hw-${n}`, name: `Homework ${n}` })), { key: 'hw-other', name: 'Other homework' },
  { key: 'lecture', name: 'Lecture and book examples' },
  { key: 'prac-t1', name: 'Practice, Test 1' }, { key: 'prac-t2', name: 'Practice, Test 2' },
  { key: 'ch-0', name: 'Before the book' }, { key: 'ch-1', name: 'Chapter 1' }, { key: 'ch-2', name: 'Chapter 2' }, { key: 'ch-3', name: 'Chapter 3' },
  { key: 'ch-4', name: 'Chapter 4' }, { key: 'ch-5', name: 'Chapter 5' }, { key: 'ch-6', name: 'Chapter 6' },
  { key: 'tool-t1', name: 'Test 1 toolkit' }, { key: 'tool-t2', name: 'Test 2 toolkit' }, { key: 'algebra', name: 'The Algebra Map' },
];
// The chapter a mind-map level belongs to (the levels' own notes say so).
const CHAPTER_OF_LEVEL = [0, 1, 1, 2, 3, 4, 5, 6, 6];
// "By what it uses": how long the longest chain of uses under an item is, in bands.
const DEPTH_BANDS = [{ to: 0, name: 'Foundations: rests on nothing here' }, { to: 4, name: '1 to 4 steps up' }, { to: 8, name: '5 to 8 steps up' }, { to: 13, name: '9 to 13 steps up' }, { to: 18, name: '14 to 18 steps up' }, { to: Infinity, name: '19 or more steps up' }];

export function buildOne() {
  const items = [];
  const byId = new Map();
  const add = (kind, row, extra) => {
    const it = { id: idOf(kind, row.id), kind, layer: LAYER_OF[kind], sub: kind, title: '', short: '', focus: Array.isArray(row.focus) ? row.focus : null, row, topic: 'none', source: '', family: 'none', depth: 0, place: 'none', n: items.length, ...extra };
    items.push(it); byId.set(it.id, it);
    return it;
  };
  for (const c of CONCEPTS) add('concept', c, { sub: c.kind || 'concept', title: c.title, short: c.short || '' });
  for (const t of TRICKS) add('trick', t, { title: t.name, short: `Trick ${t.n}` });
  for (const p of PROCEDURES) add('proc', p, { title: p.name, short: 'Procedure' });
  for (const p of list('proof', 'all')) add('proof', p, { title: p.name, short: 'Proof format' });
  for (const p of list('problem', 'all')) add('problem', p, { sub: p.kind || 'compute', title: (p.source && p.source.label) || p.id, short: p.topic || '' });
  // A form carries no focus of its own. It takes the focuses of the ideas and the places its row names; a form that
  // names none stays everywhere.
  const focusOfForm = (n) => {
    const got = new Set();
    for (const c of n.concepts || []) { const row = get('concept', c); if (row) for (const f of row.focus || ['t1', 't2']) got.add(f); }
    for (const s of n.stations || []) { if (STATIONS.some((x) => x.id === s.id)) got.add('t1'); else if (PLACES.some((x) => x.id === s.id)) got.add('t2'); }
    return got.size ? ['t1', 't2'].filter((f) => got.has(f)) : null;
  };
  for (const n of NODES) add('form', n, { title: n.name, short: '', focus: focusOfForm(n) });

  // ---- relations, from the links the rows already have
  const relations = [];
  const seen = new Set();
  const rel = (from, to, kind) => {
    if (!from || !to || from === to || !byId.has(from) || !byId.has(to)) return;
    const k = `${from}>${to}`;
    if (seen.has(k) || seen.has(`${to}>${from}`)) return;
    seen.add(k);
    relations.push({ from, to, kind });
  };
  const refId = (ref) => { const r = resolveRef(ref); return r.item && PREFIX[r.kind] ? idOf(r.kind, r.id) : null; };
  for (const c of CONCEPTS) for (const n of c.needs || []) rel(idOf('concept', c.id), idOf('concept', n), 'needs');
  for (const t of TRICKS) {
    const me = idOf('trick', t.id);
    for (const c of t.concepts || []) rel(me, idOf('concept', c), 'uses');
    if (t.example && t.example.problem) rel(me, idOf('problem', t.example.problem), 'example');
    for (const cs of t.costumes || []) if (cs.problem) rel(me, idOf('problem', cs.problem), 'example');
  }
  for (const p of PROCEDURES) {
    const me = idOf('proc', p.id);
    for (const t of p.tricks || []) rel(me, idOf('trick', t), 'uses');
    for (const r of refsOf(p.steps)) rel(me, refId(r), 'uses');
    if (p.example) rel(me, idOf('problem', p.example), 'example');
  }
  for (const p of list('proof', 'all')) {
    const me = idOf('proof', p.id);
    for (const t of p.tricks || []) rel(me, idOf('trick', t), 'uses');
    for (const r of refsOf(p.template)) rel(me, refId(r), 'uses');
    if (p.worked) rel(me, idOf('problem', p.worked), 'example');
    for (const id of p.practice || []) rel(me, idOf('problem', id), 'example');
  }
  for (const p of list('problem', 'all')) {
    const me = idOf('problem', p.id);
    for (const c of p.concepts || []) rel(me, idOf('concept', c), 'uses');
    for (const t of p.tricks || []) rel(me, idOf('trick', t), 'uses');
    if (p.procedure) rel(me, idOf('proc', p.procedure), 'uses');
    if (p.proofType) rel(me, idOf('proof', p.proofType), 'uses');
    for (const r of refsOf(p.steps)) rel(me, refId(r), 'uses');
  }
  for (const n of NODES) for (const c of n.concepts || []) rel(idOf('concept', c), idOf('form', n.id), 'form');
  for (const [ref, link] of Object.entries(MORPH_LINKS)) {
    if (!link || !link.node) continue;
    const r = resolveRef(String(ref).split('/')[0]);
    if (r.item && PREFIX[r.kind]) rel(idOf(r.kind, r.id), idOf('form', link.node), 'form');
  }
  for (const e of EDGES) rel(idOf('form', e.to), idOf('form', e.from), 'op');

  const out = new Map();      // id -> relations where it is `from`
  const into = new Map();     // id -> relations where it is `to`
  for (const r of relations) {
    if (!out.has(r.from)) out.set(r.from, []);
    if (!into.has(r.to)) into.set(r.to, []);
    out.get(r.from).push(r); into.get(r.to).push(r);
  }
  const uses = (id) => out.get(id) || [];
  const usedBy = (id) => into.get(id) || [];

  // ---- topic: the mind map's nine levels, in course order
  const levelOfConcept = (id) => { const c = get('concept', id); return c && Number.isFinite(c.level) ? c.level : null; };
  const placeLevel = new Map();
  for (const p of PLACES) { const lv = modeOf((p.concepts || []).map(levelOfConcept).filter((x) => x != null)); if (lv != null) placeLevel.set(p.id, lv); }
  {
    const at = new Map();
    for (const c of CONCEPTS) if (c.place && !placeLevel.has(c.place)) { if (!at.has(c.place)) at.set(c.place, []); at.get(c.place).push(c.level); }
    for (const [pl, lv] of at) placeLevel.set(pl, modeOf(lv));
    // A Test 1 station with no concept of its own: the chapter it is in.
    const CH = { 1: 1, 2: 3, 3: 4 };
    for (const s of STATIONS) if (!placeLevel.has(s.id) && CH[s.chapter] != null) placeLevel.set(s.id, CH[s.chapter]);
  }
  const usedLevels = (it) => uses(it.id).filter((r) => r.kind !== 'example' && byId.get(r.to).kind === 'concept').map((r) => byId.get(r.to).row.level);
  const topicKey = (lv) => (lv == null || !LEVELS[lv] ? 'none' : LEVELS[lv].id);
  for (const it of items) {
    let lv = null;
    if (it.kind === 'concept') lv = it.row.level;
    else if (it.kind === 'form') { const ls = (it.row.concepts || []).map(levelOfConcept).filter((x) => x != null); lv = ls.length ? Math.min(...ls) : null; }
    else {
      if (it.row.place && placeLevel.has(it.row.place)) lv = placeLevel.get(it.row.place);
      else { const ls = usedLevels(it); lv = ls.length ? Math.max(...ls) : null; }
    }
    it.topic = topicKey(lv);
    it.level = lv;
  }

  // ---- source: where it comes from
  const bySection = new Map();
  for (const p of list('problem', 'all')) { const n = hwIn(p); const sec = p.source && p.source.section; if (n && sec && !bySection.has(sec)) bySection.set(sec, n); }
  for (const it of items) {
    if (it.kind === 'problem') it.source = sourceOf(it.row, bySection);
    else if (it.kind === 'form') it.source = 'algebra';
    else if (it.kind === 'concept') it.source = `ch-${CHAPTER_OF_LEVEL[it.row.level] ?? 0}`;
    else it.source = (it.focus || []).includes('t2') || !it.focus ? 'tool-t2' : 'tool-t1';
  }

  // ---- family: the Algebra Map's colour families
  const famOfRef = (ref) => { const l = MORPH_LINKS[ref]; return l && l.family ? l.family : null; };
  const stepFam = (kind, row, steps) => { for (let i = 1; i <= (steps || []).length; i++) { const f = famOfRef(`${kind}:${row.id}/${i}`); if (f) return f; } return null; };
  for (const it of items) {
    let f = null;
    if (it.kind === 'form') f = it.row.family;
    else if (it.kind === 'concept') f = famOfRef(`concept:${it.row.id}`);
    else if (it.kind === 'trick') f = famOfRef(`trick:${it.row.id}`);
    else if (it.kind === 'proc') f = stepFam('proc', it.row, it.row.steps);
    else if (it.kind === 'problem') f = stepFam('problem', it.row, it.row.steps);
    if (!f) { const form = uses(it.id).find((r) => r.kind === 'form'); if (form) f = byId.get(form.to).row.family; }
    it.family = f || '';
  }
  // What has no form of its own takes the family most of the things it uses have.
  for (const it of items) {
    if (it.family) continue;
    const fs = uses(it.id).filter((r) => r.kind !== 'example').map((r) => byId.get(r.to).family).filter(Boolean);
    it.family = modeOf(fs) || 'none';
  }
  for (const it of items) if (!it.family) it.family = 'none';

  // ---- place: the place page the row itself names
  {
    const known = new Set(ALL_STATIONS.map((s) => s.id));
    for (const it of items) {
      const r = it.row;
      const p = it.kind === 'trick' ? (r.places || [])[0] : it.kind === 'form' ? ((r.stations || [])[0] || {}).id : r.place;
      it.place = p && known.has(p) ? p : 'none';
    }
  }

  // ---- depth: how many steps of "uses" lie under it (0 = it rests on nothing here)
  {
    const memo = new Map();
    const busy = new Set();
    const depth = (id) => {
      if (memo.has(id)) return memo.get(id);
      if (busy.has(id)) return 0;      // a loop in the links: cut it here
      busy.add(id);
      let d = 0;
      for (const r of uses(id)) if (r.kind === 'needs' || r.kind === 'uses') d = Math.max(d, 1 + depth(r.to));
      busy.delete(id);
      memo.set(id, d);
      return d;
    };
    for (const it of items) { it.steps = depth(it.id); it.depth = DEPTH_BANDS.findIndex((b) => it.steps <= b.to); }
  }
  return { items, byId, relations, uses, usedBy, layers: LAYERS, projections: PROJECTIONS };
}

const SUB_GROUPS = [
  { key: 'definition', name: 'Definitions' }, { key: 'theorem', name: 'Theorems' }, { key: 'rule', name: 'Rules' }, { key: 'fact', name: 'Facts' }, { key: 'skill', name: 'Skills' },
  { key: 'concept', name: 'Other ideas' },
  { key: 'trick', name: 'Tricks' }, { key: 'proc', name: 'Procedures' }, { key: 'proof', name: 'Proof formats' },
  { key: 'form', name: 'Forms' },
  { key: 'compute', name: 'Compute' }, { key: 'proof-problem', name: 'Prove' }, { key: 'sketch', name: 'Sketch' },
];
export const PROJECTIONS = Object.freeze([
  { id: 'topic', name: 'By topic', hint: 'Course order: from real-number rules up to Cauchy theory.',
    groups: () => [...LEVELS.map((l) => ({ key: l.id, name: l.title })), { key: 'none', name: 'Not tied to one topic' }], key: (it) => it.topic },
  { id: 'kind', name: 'By kind', hint: 'Definitions, theorems, tricks, procedures, kinds of problem.',
    groups: () => SUB_GROUPS, key: (it) => (it.kind === 'problem' ? (it.sub === 'proof' ? 'proof-problem' : it.sub === 'sketch' ? 'sketch' : 'compute') : SUB_GROUPS.some((g) => g.key === it.sub) ? it.sub : it.kind) },
  { id: 'source', name: 'By source', hint: 'Where it comes from: each review set, each homework, practice, the chapters.',
    groups: () => SOURCE_GROUPS, key: (it) => it.source },
  { id: 'family', name: 'By form', hint: 'The algebraic family it is written in.',
    groups: () => [...ALGEBRA_FAMILIES.map((f) => ({ key: f.id, name: f.name, tone: `var(${f.tone})` })), { key: 'none', name: 'No algebraic family' }], key: (it) => it.family },
  { id: 'uses', name: 'By what it uses', hint: 'Foundations first; each step up uses what is below it.',
    groups: () => DEPTH_BANDS.map((b, i) => ({ key: `d${i}`, name: b.name })), key: (it) => `d${it.depth}` },
  { id: 'place', name: 'By place', hint: 'The picture page it lives on: one group for each place of the course.',
    groups: () => [...ALL_STATIONS.filter((s) => s.chapter > 0 && !String(s.id).startsWith('rh')).map((s) => ({ key: s.id, name: placeShort(s), full: s.title })), { key: 'none', name: 'No place of its own' }],
    key: (it) => (PLACE_KEYS().has(it.place) ? it.place : 'none') },
]);
// A place's short name, for a small label: the one the course data already uses (a Test 2 place's `short`, else the
// label the algebra forms give that place), else its title up to the colon.
function placeShort(st) {
  const p = PLACES.find((x) => x.id === st.id);
  if (p && p.short) return p.short;
  for (const n of NODES) for (const x of n.stations || []) if (x.id === st.id && x.label) return x.label;
  return String(st.title).split(':')[0];
}
let placeKeys = null;
function PLACE_KEYS() { if (!placeKeys) placeKeys = new Set(PROJECTIONS.find((p) => p.id === 'place').groups().map((g) => g.key)); return placeKeys; }

// ---- the stops of the two text sliders on the map
export const SORT_STOPS = Object.freeze(PROJECTIONS.map((p) => Object.freeze({ id: p.id, text: p.name.replace(/^By /, ''), full: p.name, hint: p.hint })));
const EVERY = LAYERS.map((L) => L.id);
export const SHOW_STOPS = Object.freeze([
  { id: 'all', text: 'All', full: 'All four layers', layers: EVERY, flat: false, hint: 'Ideas, moves, forms and practice, each in its own layer.' },
  ...LAYERS.map((L) => ({ id: L.id, text: L.name, full: `${L.name} only`, layers: [L.id], flat: false, hint: L.blurb })),
  { id: 'flat', text: 'Flat', full: 'Flat: one layer', layers: EVERY, flat: true, hint: 'One layer: each group holds its ideas, moves, forms and problems together.' },
].map((s) => Object.freeze(s)));
export function showStopOf(layers, flat) {
  const have = LAYERS.filter((L) => (layers || EVERY).includes(L.id)).map((L) => L.id).join();
  return SHOW_STOPS.findIndex((s) => s.flat === !!flat && s.layers.join() === have);
}

// ---- the layers laid out for a wide or a tall frame
export function spreadPack(radii, { gap = 0.3, shape = 'pack' } = {}) {
  const n = radii.length;
  if (n < 2 || (shape !== 'wide' && shape !== 'tall')) {
    const p = sizedPack(radii, { gap });
    let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
    for (const q of p.pts) { x0 = Math.min(x0, q.x - q.r); x1 = Math.max(x1, q.x + q.r); y0 = Math.min(y0, q.y - q.r); y1 = Math.max(y1, q.y + q.r); }
    if (!n) return { pts: [], R: 1, hw: 1, hh: 1 };
    const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
    const pts = p.pts.map((q) => ({ x: q.x - cx, y: q.y - cy, r: q.r }));
    return { pts, R: Math.max(...pts.map((q) => Math.hypot(q.x, q.y) + q.r)), hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 };
  }
  const g = gap * (radii.reduce((a, b) => a + b, 0) / n);
  const order = radii.map((r, i) => i).sort((a, b) => radii[b] - radii[a] || a - b);
  const [a, b, ...mid] = order;
  const at = new Array(n);
  at[a] = { x: 0, y: 0, r: radii[a] };
  // The column between the two big ones, centred on the axis.
  const tall = mid.reduce((s, i) => s + 2 * radii[i], 0) + g * Math.max(0, mid.length - 1);
  let y = -tall / 2;
  for (const i of mid) { at[i] = { x: 0, y: y + radii[i], r: radii[i] }; y += 2 * radii[i] + g; }
  const clear = (big) => Math.max(0, ...mid.map((i) => Math.sqrt(Math.max(0, (radii[big] + radii[i] + g) ** 2 - at[i].y ** 2))));
  const x1 = clear(a);
  for (const i of mid) at[i].x = x1;
  at[b] = { x: Math.max(radii[a] + radii[b] + g, x1 + clear(b)), y: 0, r: radii[b] };
  let lo = Infinity; let hi = -Infinity; let up = Infinity; let dn = -Infinity;
  for (const q of at) { lo = Math.min(lo, q.x - q.r); hi = Math.max(hi, q.x + q.r); up = Math.min(up, q.y - q.r); dn = Math.max(dn, q.y + q.r); }
  const cx = (lo + hi) / 2; const cy = (up + dn) / 2;
  const wide = shape === 'wide';
  const pts = at.map((q) => (wide ? { x: q.x - cx, y: q.y - cy, r: q.r } : { x: q.y - cy, y: q.x - cx, r: q.r }));
  return { pts, R: Math.max(...pts.map((q) => Math.hypot(q.x, q.y) + q.r)), hw: (wide ? hi - lo : dn - up) / 2, hh: (wide ? dn - up : hi - lo) / 2 };
}

// ---- where an item lives elsewhere: only links its row already carries
export function linksOf(one, it) {
  const r = it.row;
  const out = [];
  const seen = new Set();
  const add = (text, route) => { if (route && !seen.has(route)) { seen.add(route); out.push({ text, route }); } };
  const station = (id) => ALL_STATIONS.find((s) => s.id === id);
  const place = (id, label) => { const s = station(id); if (s) add(`Its place: ${label || s.title}`, s.id); };
  const guide = (proc) => { const g = proc && proc.guide ? get('guide', proc.guide) : null; if (g) add(`Study Guide: ${g.title}`, `guide-${g.id}`); };
  if (it.kind === 'concept') { add('In the mind map', `mindmap-${r.id}`); place(r.place); }
  else if (it.kind === 'trick') { add('On the Tricks page', `tricks-${r.id}`); for (const p of r.places || []) place(p); }
  else if (it.kind === 'proc') { add('On the Procedures page', `procedures-${r.id}`); place(r.place); guide(r); }
  else if (it.kind === 'proof') { add('In Proof Practice', `proofs-${r.id}`); place(r.place); }
  else if (it.kind === 'form') { add('In the Algebra Map', `algebra-${r.id}`); for (const s of r.stations || []) place(s.id, s.label); }
  else if (it.kind === 'problem') {
    add('Its Problem Bank card', `bank-${r.id}`);
    const own = r.route || (r.place ? `${r.place}-${r.id}` : '');
    const s = station(r.place);
    if (s && own) add(`At its place: ${s.title}`, own);
    for (const p of r.alsoAt || []) { const t = station(p); if (t) add(`Also at: ${t.title}`, t.id); }
    const proc = r.procedure ? get('proc', r.procedure) : null;
    if (proc) { add(`Its procedure: ${proc.name}`, `procedures-${proc.id}`); guide(proc); }
    const pf = r.proofType ? get('proof', r.proofType) : null;
    if (pf) add(`Its proof format: ${pf.name}`, `proofs-${pf.id}`);
  }
  return out;
}
export const projById = (id) => PROJECTIONS.find((p) => p.id === id) || PROJECTIONS[0];

export const inFocusItem = (item, focus) => inFocus({ focus: item.focus || undefined }, focus);

export const ALL_LAYER = Object.freeze({ id: 'all', name: 'Everything', letter: 'x', tone: 'var(--seam)', blurb: 'Every item in one view.' });
export function treeOf(one, projId, { focus = 'all', layers = null, flat = false } = {}) {
  const proj = projById(projId);
  const groups = proj.groups();
  const out = [];
  const pool = one.items.filter((it) => (!layers || layers.includes(it.layer)) && inFocusItem(it, focus));
  for (const L of flat ? [ALL_LAYER] : LAYERS) {
    const mine = flat ? pool : pool.filter((it) => it.layer === L.id);
    const made = [];
    for (const g of groups) { const its = mine.filter((it) => proj.key(it) === g.key); if (its.length) made.push({ key: g.key, name: g.name, full: g.full || g.name, tone: g.tone || '', items: its }); }
    if (made.length) out.push({ layer: L, groups: made });
  }
  return out;
}

// ---- walk-throughs: the steps a row already has, each standing on an item of the map
const STEP_KIND = { problem: 'problem', proc: 'proc', proof: 'proof' };
export function pathOf(one, id) {
  const it = one.byId.get(id);
  if (!it || !STEP_KIND[it.kind]) return null;
  const rows = it.kind === 'proof' ? it.row.template : it.row.steps;
  if (!Array.isArray(rows) || !rows.length) return null;
  const relIndex = (a, b) => one.relations.findIndex((r) => (r.from === a && r.to === b) || (r.from === b && r.to === a));
  const linkOf = (ref) => { const l = MORPH_LINKS[ref]; return l && l.morph ? { id: l.morph, step: l.step || 0 } : null; };
  const steps = rows.map((s, i) => {
    const n = i + 1;
    const rests = [];
    for (const ref of s.refs || []) { const r = resolveRef(ref); const rid = r.item && PREFIX[r.kind] ? idOf(r.kind, r.id) : null; if (rid && rid !== id && one.byId.has(rid) && !rests.includes(rid)) rests.push(rid); }
    const at = rests[0] || id;
    const ref = `${it.kind}:${it.row.id}/${n}`;
    const A = one.byId.get(at);
    const aref = at !== id && (A.kind === 'concept' || A.kind === 'trick') ? `${A.kind}:${A.row.id}` : null;
    return {
      n, at, rests, rel: at === id ? -1 : relIndex(id, at),
      title: it.kind === 'problem' ? s.title || `Step ${n}` : `Step ${n}`,
      text: it.kind === 'problem' ? s.text || '' : it.kind === 'proc' ? `${s.do || ''}${s.why ? ` Why: ${s.why}` : ''}` : `${s.line || ''}${s.why ? ` Why: ${s.why}` : ''}`,
      tex: it.kind === 'problem' ? s.tex || '' : '',
      morph: linkOf(ref), moment: MOMENTS[ref] ? ref : null,
      lent: { morph: aref ? linkOf(aref) : null, moment: aref && MOMENTS[aref] ? aref : null },
    };
  });
  return { id, steps };
}

// ---- the address: one-<projection>[~<layer letters>][.<item id>]. The default projection with every layer and
// nothing open is plain 'one'.
export function encodeToken({ proj = PROJECTIONS[0].id, layers = null, flat = false, open = null, step = 0 } = {}) {
  const all = !layers || LAYERS.every((L) => layers.includes(L.id));
  const letters = `${flat ? 'x' : ''}${all ? '' : LAYERS.filter((L) => layers.includes(L.id)).map((L) => L.letter).join('')}`;
  const lay = letters ? `~${letters}` : '';
  if (proj === PROJECTIONS[0].id && !lay && !open) return '';
  return `${proj}${lay}${open ? `.${open}${step > 0 ? `.${step}` : ''}` : ''}`;
}
export function decodeToken(token, one) {
  const s = String(token || '');
  const dot = s.indexOf('.');
  const head = dot < 0 ? s : s.slice(0, dot);
  const [openId, stepS] = dot < 0 ? [null, ''] : s.slice(dot + 1).split('.');
  const [p, lay] = head.split('~');
  const proj = PROJECTIONS.some((x) => x.id === p) ? p : PROJECTIONS[0].id;
  let layers = LAYERS.map((L) => L.id);
  const flat = !!lay && lay.includes('x');
  if (lay) { const got = LAYERS.filter((L) => lay.includes(L.letter)).map((L) => L.id); if (got.length) layers = got; }
  const open = openId && (!one || one.byId.has(openId)) ? openId : null;
  const step = open && /^\d+$/.test(stepS || '') ? Number(stepS) : 0;
  return { proj, layers, flat, open, step };
}
