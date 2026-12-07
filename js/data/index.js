// js/data/index.js — the one query API over all content data. Pure: no DOM. Importable from Node.
// Owner: CONTENT agent (architect-authored; keep the exported names and return shapes stable, the UI depends on them).
// Stations import from here, not from the individual data files. See ARCHITECTURE.md section 3.8.
//
// LOADING. The tables come in five groups (js/data/plan.js says which page needs which):
//   core   concepts, Test 2 places, tricks, procedures, proof types, topics: imported here, always there
//   t2p    PROBLEMS_T2
//   t1     T1_SOLUTIONS, PROOF_TYPES_T1, PROBLEMS_T1_VIEW, PROBLEMS_T1_HW
//   guide  GUIDE, GUIDE_META (js/data/guide.js builds its sections from the problem files, so it fetches them too)
//   rh     every RH_ table except the places (js/data/rh/places.js is small and the registry needs it)
// In a browser the last four are fetched on demand: `await ensureData(['t2p'])` or `await ensureData('all')`. The
// router (js/app.js) does that before it mounts a station, so station code keeps calling get(), list() and problems()
// as plain synchronous functions. Under Node every group is loaded when this module is imported, so validate() and
// every checker in tools/ see everything, as before.
// Every exported table keeps its identity for the life of the page: a group that is not loaded yet is an empty array
// (or an empty object), and it is filled in place when the group arrives. So `import { RH_TRICKS }` is safe to hold;
// only a copy made at module top level, before the group is there, would stay empty. Do not make one.
import { CONCEPTS, LEVELS } from './concepts.js';
import { PLACES, SPINE } from './t2/places.js';
import { TRICKS } from './t2/tricks.js';
import { PROCEDURES } from './t2/procedures.js';
import { PROOF_TYPES } from './t2/proofs.js';
import { TOPICS } from './topics.js';
import { RH_STORY, RH_PARTS, RH_SPINE, RH_PLACES } from './rh/places.js';
import { GROUPS } from './plan.js';
import { setRefResolver } from './refs.js';

export { CONCEPTS, LEVELS, PLACES, SPINE, TRICKS, PROCEDURES, PROOF_TYPES };
export { RH_STORY, RH_PARTS, RH_SPINE, RH_PLACES };

// Group t2p.
export const PROBLEMS_T2 = [];
// Group t1. Test 1 for the Final (additive, round 1): worked solutions in the professor's step style and the Test 1
// proof formats. PROOF_TYPES stays the Test 2 list; list('proof', focus) and get('proof', id) also see the Test 1 formats.
export const T1_SOLUTIONS = [];
export const PROOF_TYPES_T1 = [];
// Test 1 problems in the unified problem shape (read-only view; the T1 data file is not changed): see adaptT1 below.
export const PROBLEMS_T1_VIEW = [];
// Test 1 homework from the book (HW1 to HW5, Chapters 1 and 2) and the practice problems like them. They are
// already in the unified problem shape and have no `t1` id, so PROBLEMS_T1_VIEW stays the professor's 29 review problems.
export const PROBLEMS_T1_HW = [];
// Group guide. The study guide: the same data tools/build-guide.mjs turns into the Google Doc.
export const GUIDE = [];
export const GUIDE_META = {};
// Group rh. The experimental Riemann Hypothesis focus (js/data/rh/**). Its rows live in their own tables, so every
// course list below is unchanged. Every RH id starts with 'rh-' (guide sections: 'grh'). See "RH focus" further down.
export const RH_LEVELS = [];
export const RH_CONCEPTS = [];
export const RH_TRICKS = [];
export const RH_PROBLEMS = [];
export const RH_PROOF_TYPES = [];
export const RH_GUIDE = [];
export const RH_PROOF = {};
export const RH_STATUS = {};
export const RH_SOURCES = {};
export const RH_GUIDE_META = {};
// kind -> rows, the same kinds as the course tables. There are no RH procedures.
export const RH_TABLES = Object.freeze({
  concept: RH_CONCEPTS, trick: RH_TRICKS, proc: Object.freeze([]), proof: RH_PROOF_TYPES, place: RH_PLACES, guide: RH_GUIDE, problem: RH_PROBLEMS,
});

export const KINDS = ['concept', 'trick', 'proc', 'proof', 'problem', 'place', 'guide'];

// ---- Test 1 problems in the unified problem shape.
// When js/data/t1/solutions.js has an entry for the problem, `steps` are its professor-style steps ("Step 1: …") and the
// two routes of the Test 1 map move to `routes` (additive field). Without an entry the steps are the two routes, as before.
const t1Key = (id) => 't1-' + String(id).replace(/\./g, '-').toLowerCase();
// The Test 1 file writes some hints as plain strings with TeX-style exponents (e^{2iθ}); outside $…$ they would show
// their braces, so they become e^(2iθ) here.
const plainBraces = (s) => s.split('$').map((seg, k) => (k % 2 ? seg : seg.replace(/\^\{([^{}]*)\}/g, '^($1)'))).join('$');
function adaptT1(p, solutions, t1RouteFor) {
  const routes = [];
  if (p.routes && p.routes.cart) routes.push({ title: 'Cartesian route', text: p.routes.cart, refs: [] });
  if (p.routes && p.routes.polar) routes.push({ title: 'Polar route', text: p.routes.polar, refs: [] });
  const sol = solutions.get(t1Key(p.id)) || null;
  const out = {
    id: t1Key(p.id), t1: p.id, kind: p.kind === 'proof' ? 'proof' : 'compute', focus: ['t1'],
    source: { kind: 'review', label: `Test 1 review ${p.id}`, cat: p.section, n: null, section: null },
    place: p.station, alsoAt: p.alsoAt || [], statement: p.statement,
    tricks: [], procedure: null, proofType: sol ? sol.proofType : null, concepts: [],
    idea: plainBraces(p.aha || ''), steps: sol ? sol.steps : routes, answer: { tex: p.answer.tex, text: p.answer.text },
    check: sol ? sol.check : null, viz: null, route: t1RouteFor(p.id), routes, worked: !!sol,
  };
  if (TOPICS[out.id]) out.topic = TOPICS[out.id];
  if (sol && sol.note) out.note = sol.note;
  if (sol && sol.traps.length) out.traps = sol.traps;
  return out;
}

// The joined tables. `proof` and `problem` span groups: they are rebuilt, in the same order as ever (Test 2, then the
// Test 1 view, then the Test 1 homework), each time a group arrives.
const TABLES = { concept: CONCEPTS, trick: TRICKS, proc: PROCEDURES, proof: [], place: PLACES, guide: GUIDE, problem: [] };
const BY_ID = {};
const RH_BY_ID = {};
const refill = (into, rows) => { into.length = 0; for (const x of rows) into.push(x); return into; };
function reindex() {
  refill(TABLES.proof, [...PROOF_TYPES, ...PROOF_TYPES_T1]);
  refill(TABLES.problem, [...PROBLEMS_T2, ...PROBLEMS_T1_VIEW, ...PROBLEMS_T1_HW]);
  for (const [k, rows] of Object.entries(TABLES)) BY_ID[k] = new Map(rows.map((x) => [x.id, x]));
  for (const [k, rows] of Object.entries(RH_TABLES)) RH_BY_ID[k] = new Map(rows.map((x) => [x.id, x]));
}
reindex();

// ---- Loading the groups -----------------------------------------------------------------------------------------------
const loaded = new Set();
const sealed = (into, rows) => Object.freeze(refill(into, rows));
const sealedObj = (into, src) => Object.freeze(Object.assign(into, src));
// mods: the module namespaces of the group's files, in the order of FETCH below.
function install(group, mods) {
  if (loaded.has(group)) return;
  if (group === 't2p') {
    sealed(PROBLEMS_T2, mods[0].PROBLEMS_T2);
  } else if (group === 't1') {
    const [prob, sol, ch1, ch2] = mods;
    sealed(T1_SOLUTIONS, sol.T1_SOLUTIONS);
    sealed(PROOF_TYPES_T1, sol.PROOF_TYPES_T1);
    const solutions = new Map(T1_SOLUTIONS.map((x) => [x.id, x]));
    sealed(PROBLEMS_T1_VIEW, prob.PROBLEMS.map((p) => adaptT1(p, solutions, prob.routeFor)));
    sealed(PROBLEMS_T1_HW, [...ch1.HW_CH1_PROBLEMS, ...ch2.T1_HW_CH2]);
  } else if (group === 'guide') {
    sealed(GUIDE, mods[0].GUIDE);
    sealedObj(GUIDE_META, mods[0].GUIDE_META);
  } else if (group === 'rh') {
    const m = mods[0];
    sealed(RH_LEVELS, m.RH_LEVELS); sealed(RH_CONCEPTS, m.RH_CONCEPTS); sealed(RH_TRICKS, m.RH_TRICKS);
    sealed(RH_PROBLEMS, m.RH_PROBLEMS); sealed(RH_PROOF_TYPES, m.RH_PROOF_TYPES); sealed(RH_GUIDE, m.RH_GUIDE);
    sealedObj(RH_PROOF, m.RH_PROOF); sealedObj(RH_STATUS, m.RH_STATUS); sealedObj(RH_SOURCES, m.RH_SOURCES); sealedObj(RH_GUIDE_META, m.RH_GUIDE_META);
  } else return;
  loaded.add(group);
  reindex();
}

// The files of each group, as literal import() calls (tools read the import graph from the source text).
const FETCH = {
  t2p: () => Promise.all([import('./t2/problems.js')]),
  t1: () => Promise.all([import('./problems.js'), import('./t1/solutions.js'), import('./t1/problems-hw-ch1.js'), import('./t1/problems-hw-ch2.js')]),
  guide: () => Promise.all([import('./guide.js')]),
  rh: () => Promise.all([import('./rh/index.js')]),
};
const fetching = new Map();

// hasData('t1') -> is the group there? 'core' always is.
export function hasData(group) {
  return group === 'core' || loaded.has(group);
}
// await ensureData(['t2p', 't1']) or await ensureData('all'). Resolves when the groups are in the tables. Asking twice
// costs nothing. Rejects when a file could not be fetched (the router shows its "did not load" panel).
export function ensureData(groups = 'all') {
  const want = (groups === 'all' ? GROUPS : [].concat(groups || [])).filter((g) => FETCH[g] && !loaded.has(g));
  if (!want.length) return Promise.resolve();
  return Promise.all(want.map((g) => {
    if (!fetching.has(g)) fetching.set(g, FETCH[g]().then((mods) => install(g, mods), (err) => { fetching.delete(g); throw err; }));
    return fetching.get(g);
  })).then(() => undefined);
}
// Lookups that found nothing while a group was still missing: 'problem:t1-1-4-2'. Normally empty. A browser check
// reads it to catch a page whose plan (js/data/plan.js) is too small; nothing in the site depends on it.
const MISSES = new Set();
export function dataMisses() {
  return [...MISSES];
}

// Under Node there is no router to wait for the groups, and the checkers call validate() straight after import: load
// every group now, synchronously. (require() of an ES module needs Node 22.12 or newer.)
// tools/check-data.mjs imports this file as 'index.js?groups=t2p' to get a copy with only some groups, the way a
// browser page has it.
{
  const proc = typeof process === 'object' && process && process.release && process.release.name === 'node' && typeof document === 'undefined' ? process : null;
  if (proc) {
    const only = new URL(import.meta.url).searchParams.get('groups');
    const want = only === null ? GROUPS : only.split(',').filter(Boolean);
    const nodeModule = typeof proc.getBuiltinModule === 'function' ? proc.getBuiltinModule('node:module') : null;
    if (!nodeModule) throw new Error('js/data/index.js loads every dataset at import time under Node, which needs Node 22.12 or newer.');
    const req = nodeModule.createRequire(import.meta.url);
    const SYNC = {
      t2p: () => [req('./t2/problems.js')],
      t1: () => [req('./problems.js'), req('./t1/solutions.js'), req('./t1/problems-hw-ch1.js'), req('./t1/problems-hw-ch2.js')],
      guide: () => [req('./guide.js')],
      rh: () => [req('./rh/index.js')],
    };
    for (const g of want) if (SYNC[g]) install(g, SYNC[g]());
  }
}

// ---- RH focus ---------------------------------------------------------------------------------------------------------
// isRh('rh-zeta-def') -> true. RH ids never collide with course ids (validate() checks it).
export const isRh = (id) => /^g?rh(?:-|\d)/.test(String(id || ''));
// rhGet / rhList: the RH tables only.
export function rhGet(kind, id) {
  const m = RH_BY_ID[kind];
  return (m && m.get(id)) || null;
}
export function rhList(kind) {
  return RH_TABLES[kind] || [];
}
// Mind-map rows for a focus: the nine course levels, plus levels 9 to 16 in the RH focus.
export function levels(focus) {
  return focus === 'rh' ? [...LEVELS, ...RH_LEVELS] : LEVELS;
}
const wantsRh = (focus, ...ids) => focus === 'rh' || (!focus && ids.some((id) => id && isRh(id)));

// get('trick', 'ml') -> the item, or null (never throws; the UI skips nulls, so a dangling ref renders as nothing).
// Course tables first; an id that is not a course id is then looked up in the RH tables, so get('trick', 'rh-mirror'),
// resolveRef('concept:rh-statement') and routeOf('place', 'rh-wall') work with no focus argument.
export function get(kind, id) {
  const m = BY_ID[kind];
  const hit = (m && m.get(id)) || rhGet(kind, id);
  if (!hit && id && loaded.size < GROUPS.length && MISSES.size < 500) MISSES.add(`${kind}:${id}`);
  return hit;
}

// Does the item belong to the focus? 'all' and 'rh' take everything; an item with no focus list belongs everywhere.
export function inFocus(item, focus) {
  if (!item) return false;
  if (!focus || focus === 'all' || focus === 'rh') return true;
  return !Array.isArray(item.focus) || item.focus.includes(focus);
}
// list(kind, 'rh') is the course rows followed by the RH rows; every other focus lists course rows only.
export function list(kind, focus) {
  const rows = (TABLES[kind] || []).filter((x) => inFocus(x, focus));
  return focus === 'rh' ? [...rows, ...rhList(kind)] : rows;
}

// The hash route token (no '#', no focus prefix) that shows an item.
export function routeOf(kind, id) {
  const it = get(kind, id);
  switch (kind) {
    case 'place': return id;
    case 'concept': return `mindmap-${id}`;
    case 'trick': return `tricks-${id}`;
    case 'proc': return `procedures-${id}`;
    case 'proof': return `proofs-${id}`;
    case 'guide': return `guide-${id}`;
    case 'problem': return it && it.route ? it.route : it && it.place ? `${it.place}-${id}` : `bank-${id}`;
    default: return 'home';
  }
}

// 'concept:exp-polar' -> { kind, id, item, title, route }; item is null when the ref dangles.
export function resolveRef(ref) {
  const s = String(ref || '');
  const i = s.indexOf(':');
  const kind = i < 0 ? 'concept' : s.slice(0, i);
  const id = i < 0 ? s : s.slice(i + 1);
  const item = get(kind, id);
  const title = item ? (item.name || item.title || (item.source && item.source.label) || id) : id;
  return { kind, id, item, title, route: routeOf(kind, id) };
}

// Problems filtered by any of: focus, place, trick, procedure, proofType, concept, sourceKind, kind.
// RH problems are included only when q.focus is 'rh', or when no focus is given and a filter names an RH item
// (place, trick, proofType or concept starting with 'rh-'). So every course query returns what it always did.
export function problems(q = {}) {
  const pool = wantsRh(q.focus, q.place, q.trick, q.proofType, q.concept) ? [...TABLES.problem, ...RH_PROBLEMS] : TABLES.problem;
  return pool.filter((p) =>
    inFocus(p, q.focus)
    && (!q.place || p.place === q.place || (p.alsoAt || []).includes(q.place))
    && (!q.trick || (p.tricks || []).includes(q.trick))
    && (!q.procedure || p.procedure === q.procedure)
    && (!q.proofType || p.proofType === q.proofType)
    && (!q.concept || (p.concepts || []).includes(q.concept))
    && (!q.sourceKind || (p.source && p.source.kind === q.sourceKind))
    && (!q.kind || p.kind === q.kind));
}

const refsOf = (steps) => (steps || []).flatMap((s) => s.refs || []);
const usesConcept = (id) => (r) => r === `concept:${id}` || r === id;

// Everything a concept powers: for the mind-map side panel.
// RH rows are added when focus is 'rh', or when the id itself is an RH id (then no focus argument is needed).
export function usesOfConcept(id, focus) {
  const rh = wantsRh(focus, id);
  const also = (rows, extra) => (rh ? [...rows, ...extra] : rows);
  return {
    needs: ((get('concept', id) || {}).needs || []).map((n) => get('concept', n)).filter(Boolean),
    feeds: also(CONCEPTS, RH_CONCEPTS).filter((c) => (c.needs || []).includes(id)),
    tricks: also(TRICKS, RH_TRICKS).filter((t) => (t.concepts || []).includes(id)),
    procedures: PROCEDURES.filter((p) => refsOf(p.steps).some(usesConcept(id))),
    proofs: also(TABLES.proof, RH_PROOF_TYPES).filter((p) => refsOf(p.template).some(usesConcept(id))),
    problems: also(TABLES.problem, RH_PROBLEMS).filter((p) => (p.concepts || []).includes(id) || refsOf(p.steps).some(usesConcept(id))),
    places: also(PLACES, RH_PLACES).filter((p) => (p.concepts || []).includes(id)),
  };
}

// Where a trick shows up. Same RH rule as usesOfConcept. For an RH trick, `from` lists the course tricks it grows out of;
// for a course trick in the RH focus, `grows` lists the RH tricks that grow out of it.
export function usesOfTrick(id, focus) {
  const rh = wantsRh(focus, id);
  const also = (rows, extra) => (rh ? [...rows, ...extra] : rows);
  const out = {
    procedures: PROCEDURES.filter((p) => (p.tricks || []).includes(id)),
    proofs: also(TABLES.proof, RH_PROOF_TYPES).filter((p) => (p.tricks || []).includes(id)),
    problems: also(TABLES.problem, RH_PROBLEMS).filter((p) => (p.tricks || []).includes(id)),
    places: also(PLACES, RH_PLACES).filter((p) => (p.tricks || []).includes(id)),
  };
  if (rh) {
    out.from = ((rhGet('trick', id) || {}).from || []).map((t) => get('trick', t)).filter(Boolean);
    out.grows = RH_TRICKS.filter((t) => (t.from || []).includes(id));
  }
  return out;
}

// Data lint, used by tools/check-math.mjs and safe to call anywhere. Returns { errors: [], pending: [] }.
// errors: duplicate ids, bad id syntax, a problem at an unknown place. pending: refs to items not written yet.
export function validate() {
  const errors = [];
  const pending = [];
  const absent = GROUPS.filter((g) => !loaded.has(g));
  if (absent.length) errors.push(`validate() ran before every data group was loaded (missing: ${absent.join(', ')}); await ensureData('all') first`);
  const idRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  for (const [kind, rows] of Object.entries(TABLES)) {
    const seen = new Set();
    for (const x of rows) {
      if (!idRe.test(x.id)) errors.push(`${kind}:${x.id} is not a kebab id`);
      if (seen.has(x.id)) errors.push(`${kind}:${x.id} is defined twice`);
      seen.add(x.id);
    }
  }
  const want = (from, kind, id) => { if (id && !get(kind, id)) pending.push(`${from} -> ${kind}:${id}`); };
  const wantRef = (from, ref) => { const r = resolveRef(ref); if (!r.item) pending.push(`${from} -> ${r.kind}:${r.id}`); };
  for (const c of CONCEPTS) for (const n of c.needs || []) want(`concept:${c.id}`, 'concept', n);
  for (const p of PLACES) {
    for (const id of p.concepts || []) want(`place:${p.id}`, 'concept', id);
    for (const id of p.tricks || []) want(`place:${p.id}`, 'trick', id);
    for (const id of p.procedures || []) want(`place:${p.id}`, 'proc', id);
    for (const id of p.proofs || []) want(`place:${p.id}`, 'proof', id);
  }
  for (const t of TRICKS) {
    for (const id of t.concepts || []) want(`trick:${t.id}`, 'concept', id);
    if (t.example && t.example.problem) want(`trick:${t.id}`, 'problem', t.example.problem);
    for (const cst of t.costumes || []) if (cst.problem) want(`trick:${t.id}`, 'problem', cst.problem);
  }
  for (const p of PROCEDURES) {
    for (const id of p.tricks || []) want(`proc:${p.id}`, 'trick', id);
    for (const r of refsOf(p.steps)) wantRef(`proc:${p.id}`, r);
    want(`proc:${p.id}`, 'problem', p.example);
    want(`proc:${p.id}`, 'place', p.place);
  }
  for (const x of T1_SOLUTIONS) {
    if (!BY_ID.problem.has(x.id)) errors.push(`t1 solution ${x.id} matches no Test 1 problem`);
    if (x.proofType) want(`t1 solution ${x.id}`, 'proof', x.proofType);
  }
  for (const p of [...PROOF_TYPES, ...PROOF_TYPES_T1]) {
    for (const r of refsOf(p.template)) wantRef(`proof:${p.id}`, r);
    want(`proof:${p.id}`, 'problem', p.worked);
    for (const id of p.practice || []) want(`proof:${p.id}`, 'problem', id);
  }
  for (const p of PROBLEMS_T2) {
    if (!get('place', p.place)) errors.push(`problem:${p.id} sits at unknown place "${p.place}"`);
    for (const id of p.tricks || []) want(`problem:${p.id}`, 'trick', id);
    for (const id of p.concepts || []) want(`problem:${p.id}`, 'concept', id);
    want(`problem:${p.id}`, 'proc', p.procedure);
    want(`problem:${p.id}`, 'proof', p.proofType);
    for (const r of refsOf(p.steps)) wantRef(`problem:${p.id}`, r);
  }
  for (const p of PROBLEMS_T1_HW) {
    for (const id of p.concepts || []) want(`problem:${p.id}`, 'concept', id);
    want(`problem:${p.id}`, 'proof', p.proofType);
    for (const r of refsOf(p.steps)) wantRef(`problem:${p.id}`, r);
  }
  for (const g of GUIDE) for (const b of g.blocks || []) {
    if (['trick', 'proc', 'proof', 'problem'].includes(b.t)) want(`guide:${g.id}`, b.t, b.id);
    if (b.problem) want(`guide:${g.id}`, 'problem', b.problem);
  }
  validateRh(errors, idRe, want, wantRef);
  return { errors, pending: [...new Set(pending)] };
}

// The RH part of validate(): ids, every cross-reference (to course items and to RH items), and the links that are
// specific to the RH data (trick.from, place.reuses, proof steps, status sources).
function validateRh(errors, idRe, want, wantRef) {
  for (const [kind, rows] of Object.entries(RH_TABLES)) {
    const seen = new Set();
    for (const x of rows) {
      if (!idRe.test(x.id)) errors.push(`rh ${kind}:${x.id} is not a kebab id`);
      if (!isRh(x.id)) errors.push(`rh ${kind}:${x.id} does not start with rh- (or grh for guide sections)`);
      if (seen.has(x.id)) errors.push(`rh ${kind}:${x.id} is defined twice`);
      if (BY_ID[kind] && BY_ID[kind].has(x.id)) errors.push(`rh ${kind}:${x.id} collides with a course id`);
      if (!Array.isArray(x.focus) && kind !== 'place') errors.push(`rh ${kind}:${x.id} has no focus list`);
      else if (kind !== 'place' && !x.focus.includes('rh')) errors.push(`rh ${kind}:${x.id} is not tagged focus rh`);
      seen.add(x.id);
    }
  }
  const course = (kind, id) => BY_ID[kind] && BY_ID[kind].has(id);
  const src = (from, keys) => { for (const k of keys || []) if (!RH_SOURCES[k]) errors.push(`${from}: unknown source ${k}`); };
  for (const c of RH_CONCEPTS) {
    for (const n of c.needs || []) want(`concept:${c.id}`, 'concept', n);
    want(`concept:${c.id}`, 'place', c.place);
    for (const t of c.tricks || []) { want(`concept:${c.id}`, 'trick', t); if (!course('trick', t)) errors.push(`concept:${c.id}.tricks must be course tricks (${t})`); }
    for (const t of c.newTricks || []) if (!rhGet('trick', t)) errors.push(`concept:${c.id}.newTricks: no RH trick ${t}`);
    src(`concept:${c.id}`, c.sources);
  }
  for (const p of RH_PLACES) {
    for (const id of p.concepts || []) want(`place:${p.id}`, 'concept', id);
    for (const id of p.tricks || []) want(`place:${p.id}`, 'trick', id);
    for (const id of p.procedures || []) want(`place:${p.id}`, 'proc', id);
    for (const id of p.proofs || []) want(`place:${p.id}`, 'proof', id);
    for (const id of p.reuses || []) if (!course('trick', id)) errors.push(`place:${p.id}.reuses: ${id} is not a course trick`);
    for (const id of p.reuses || []) if (!(p.tricks || []).includes(id)) errors.push(`place:${p.id}: reused trick ${id} is missing from tricks`);
    for (const f of p.from || []) if (!f.place) errors.push(`place:${p.id}: a "from" entry has no place`);
  }
  for (const l of RH_SPINE) for (const id of l.places) if (!rhGet('place', id)) errors.push(`rh spine line ${l.n}: no place ${id}`);
  for (const part of RH_PARTS) for (const id of part.stations) if (!rhGet('place', id)) errors.push(`rh part ${part.part}: no place ${id}`);
  for (const t of RH_TRICKS) {
    for (const id of t.concepts || []) want(`trick:${t.id}`, 'concept', id);
    for (const id of t.places || []) want(`trick:${t.id}`, 'place', id);
    if (!(t.from || []).length) errors.push(`trick:${t.id} names no course trick it generalizes`);
    for (const id of t.from || []) if (!course('trick', id)) errors.push(`trick:${t.id}.from: ${id} is not a course trick`);
    if (t.example && t.example.problem) want(`trick:${t.id}`, 'problem', t.example.problem);
    for (const cst of t.costumes || []) if (cst.problem) want(`trick:${t.id}`, 'problem', cst.problem);
  }
  for (const p of RH_PROOF_TYPES) {
    for (const r of refsOf(p.template)) wantRef(`proof:${p.id}`, r);
    want(`proof:${p.id}`, 'problem', p.worked);
    want(`proof:${p.id}`, 'place', p.place);
    for (const id of p.practice || []) want(`proof:${p.id}`, 'problem', id);
    for (const id of p.tricks || []) want(`proof:${p.id}`, 'trick', id);
    for (const id of (p.courseTools || {}).concepts || []) if (!course('concept', id)) errors.push(`proof:${p.id}.courseTools: ${id} is not a course concept`);
    for (const id of (p.courseTools || {}).tricks || []) if (!course('trick', id)) errors.push(`proof:${p.id}.courseTools: ${id} is not a course trick`);
    for (const id of p.newTricks || []) if (!rhGet('trick', id)) errors.push(`proof:${p.id}.newTricks: no RH trick ${id}`);
    for (const v of p.verify || []) want(`proof:${p.id}`, 'problem', v.problem);
    src(`proof:${p.id}`, p.sources);
  }
  for (const id of RH_PROOF.steps) if (!rhGet('proof', id)) errors.push(`RH_PROOF.steps: no step ${id}`);
  for (const p of RH_PROBLEMS) {
    if (!rhGet('place', p.place)) errors.push(`problem:${p.id} sits at unknown RH place "${p.place}"`);
    for (const id of p.alsoAt || []) want(`problem:${p.id}`, 'place', id);
    for (const id of p.tricks || []) want(`problem:${p.id}`, 'trick', id);
    for (const id of p.concepts || []) want(`problem:${p.id}`, 'concept', id);
    want(`problem:${p.id}`, 'proc', p.procedure);
    want(`problem:${p.id}`, 'proof', p.proofType);
    for (const r of refsOf(p.steps)) wantRef(`problem:${p.id}`, r);
  }
  for (const g of RH_GUIDE) {
    if (g.place) want(`guide:${g.id}`, 'place', g.place);
    for (const b of g.blocks || []) {
      if (['trick', 'proc', 'proof', 'problem'].includes(b.t)) want(`guide:${g.id}`, b.t, b.id);
      if (b.problem) want(`guide:${g.id}`, 'problem', b.problem);
    }
  }
  for (const sid of RH_GUIDE_META.part.sections) if (!rhGet('guide', sid)) errors.push(`RH guide part: no section ${sid}`);
  for (const group of ['machine', 'human', 'notYet', 'timeline', 'reactions']) for (const x of RH_STATUS[group]) src(`status.${group}`, x.sources);
  src('status.scope', RH_STATUS.scope.sources);
  for (const [k, s] of Object.entries(RH_SOURCES)) for (const v of s.via || []) if (!RH_SOURCES[v]) errors.push(`source ${k}: unknown via ${v}`);
}

// js/core/rich.js draws ref chips through this (js/data/refs.js): it must not import this file, or every page that
// draws text would fetch the tables.
setRefResolver(resolveRef);
