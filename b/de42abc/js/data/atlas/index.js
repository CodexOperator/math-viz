// js/data/atlas/index.js — "The Wider Map": mathematics beyond the course, field by field, with the status of every
// statement. Pure data, no DOM, importable from Node. Owner: the atlas agent. Read by js/stations/frontier.js and
// checked by tools/check-atlas.mjs. Sources are collected in docs/research/frontier-sources.md.
//
// This map records what is known. It proves nothing and predicts nothing. An "open" node is a place where no proof
// is known, not a guess about the answer.
//
// FIELD  { id, name, hue (0–360), blurb, path, load }
//        One file per field, so a page can load one field at a time: `await field.load()` gives { NODES, EDGES }.
//
// NODE   { id, field, name, tex?, blurb, kind, status, statusNote, sources, since?, level, parent?, course? }
//        id          unique across the whole atlas, kebab-case. The level-0 node of a field has the field's id.
//        blurb       one or two plain sentences (a Rich string: $TeX$ and **bold** allowed).
//        tex         the statement as display TeX, when it has a short one.
//        kind        'definition' | 'theorem' | 'conjecture' | 'open-problem' | 'method' | 'framework' | 'application'
//        status      'proved'             a proof is published and accepted
//                    'proved-formalized'  a proof has also been checked by a proof assistant (Lean, Rocq/Coq, Isabelle…).
//                                         For a few 2026 results the formal proof is all there is: the note says so.
//                    'conditional'        proved from a named hypothesis that is itself not (or not yet securely) proved
//                    'conjecture'         believed, with evidence, but not proved
//                    'open'               no answer is known, or the work is unfinished
//                    'disputed'           contested: a proof or disproof has been claimed and not confirmed, or
//                                         experts disagree, or (for empirical claims) the evidence is contested
//                    'refuted'            shown to be false
//                    'heuristic'          a rule of thumb, an estimate, a simulation or an empirical regularity
//                    'not-a-theorem'      a definition, a model, a set of axioms, or a statement the axioms cannot decide
//        statusNote  who, when and what exactly. For 'conditional', the hypothesis. "unverified" marks anything we
//                    could not check on the web on CHECKED (see ./_h.js).
//        sources     [{ title, url (https), year }]. Each was opened, or resolved through its registry (arXiv, DOI),
//                    by tools kept with docs/research/frontier-sources.md.
//        since       the year the present status was reached.
//        level       0 the field · 1 an area · 2 a result · 3 a detail of a result. `parent` is one level up, same field.
//        course      links into the course's own map: { concept?: id in js/data/concepts.js or js/data/rh/concepts.js,
//                    algebra?: node id in js/data/algebra/index.js, station?: station id in js/registry.js }
//
// EDGE   { from, to, rel, note? }   stored in the file of the field that owns `from`; `to` may be in another field.
//        rel   'uses'          the proof or definition of `from` uses `to`
//              'implies'       `from` is established and `to` follows from it
//              'generalizes'   `from` is a wider statement than `to`
//              'equivalent'    each follows from the other (the equivalence itself is proved)
//              'special-case'  `from` is a case of `to`
//              'applies'       `from` is used on, or says something about, `to`
//              'would-imply'   IF `from` were true, `to` would follow. `from` is not established.
//              'analogy'       a likeness, NOT a logical link. Draw it differently.
//
// Rules the checker enforces: see tools/check-atlas.mjs.

export const KINDS = Object.freeze(['definition', 'theorem', 'conjecture', 'open-problem', 'method', 'framework', 'application']);

export const STATUSES = Object.freeze([
  { id: 'proved', label: 'Proved', short: 'Proved', mark: 'solid', plain: 'A proof is published and accepted.' },
  { id: 'proved-formalized', label: 'Proved and machine-checked', short: 'Machine-checked', mark: 'double ring', plain: 'A proof has also been checked line by line by a computer proof assistant.' },
  { id: 'conditional', label: 'Conditional', short: 'Conditional', mark: 'half filled', plain: 'Proved only if some other, named, statement is true.' },
  { id: 'conjecture', label: 'Conjecture', short: 'Conjecture', mark: 'dashed', plain: 'Believed, with evidence. Not proved.' },
  { id: 'open', label: 'Open', short: 'Open', mark: 'hollow', plain: 'No answer is known.' },
  { id: 'disputed', label: 'Contested', short: 'Contested', mark: 'hatched', plain: 'A proof has been claimed and not confirmed, or experts disagree.' },
  { id: 'refuted', label: 'Refuted', short: 'Refuted', mark: 'crossed out', plain: 'Shown to be false.' },
  { id: 'heuristic', label: 'Rule of thumb', short: 'Rule of thumb', mark: 'dotted', plain: 'An estimate, a simulation or a pattern seen in data. Not a proof.' },
  { id: 'not-a-theorem', label: 'Not a theorem', short: 'Not a theorem', mark: 'grey outline', plain: 'A definition, a model, or a statement the standard axioms cannot decide.' },
]);

// The statuses that count as gaps in the gap-hunting view.
export const GAP_STATUSES = Object.freeze(['open', 'conjecture']);

// Which statuses each kind may carry.
export const ALLOWED = Object.freeze({
  definition: ['not-a-theorem'],
  theorem: ['proved', 'proved-formalized', 'conditional'],
  conjecture: ['conjecture', 'conditional', 'disputed', 'refuted', 'not-a-theorem', 'heuristic'],
  'open-problem': ['open', 'disputed', 'not-a-theorem'],
  method: ['proved', 'proved-formalized', 'heuristic', 'conditional', 'open', 'disputed', 'not-a-theorem'],
  framework: ['not-a-theorem', 'heuristic', 'disputed', 'conjecture'],
  application: ['proved', 'heuristic', 'conjecture', 'conditional', 'disputed', 'not-a-theorem'],
});

export const RELS = Object.freeze([
  { id: 'uses', label: 'uses', back: 'is used by' },
  { id: 'implies', label: 'implies', back: 'follows from' },
  { id: 'generalizes', label: 'generalizes', back: 'is generalized by' },
  { id: 'equivalent', label: 'is equivalent to', back: 'is equivalent to' },
  { id: 'special-case', label: 'is a special case of', back: 'has as a special case' },
  { id: 'applies', label: 'applies to', back: 'is applied in' },
  { id: 'would-imply', label: 'would imply, if true', back: 'would follow from' },
  { id: 'analogy', label: 'is analogous to (not a logical link)', back: 'is analogous to (not a logical link)' },
]);

const F = (id, name, hue, blurb) => Object.freeze({ id, name, hue, blurb, path: `./${id}.js`, load: () => import(`./${id}.js`) });

export const FIELDS = Object.freeze([
  F('complex', 'Complex analysis', 215, 'The course’s own subject: analytic functions, loop integrals, conformal maps.'),
  F('ant', 'Analytic number theory', 265, 'Zeta, primes and the Riemann hypothesis: where the course leads.'),
  F('nt', 'Number theory', 300, 'Primes, equations in whole numbers, elliptic curves.'),
  F('algebra', 'Algebra and group theory', 335, 'Symmetry, and the classification of its building blocks.'),
  F('linalg', 'Linear algebra', 195, 'Matrices, eigenvalues and computing with them.'),
  F('analysis', 'Analysis and PDE', 175, 'Function spaces, waves and fluids.'),
  F('topology', 'Topology and geometry', 150, 'Shape, curvature, packing.'),
  F('combinatorics', 'Combinatorics and graphs', 95, 'Counting, networks, unavoidable patterns.'),
  F('logic', 'Logic and foundations', 240, 'Proof, axioms and what cannot be decided.'),
  F('complexity', 'Algorithms and complexity', 20, 'How fast, and what can never be fast.'),
  F('crypto', 'Cryptography', 0, 'Secrets that rest on unproved hardness.'),
  F('probability', 'Probability and statistics', 50, 'Chance, data and large random systems.'),
  F('games', 'Game theory', 35, 'Choices that depend on other people’s choices.'),
  F('markets', 'Markets', 75, 'Equilibrium, pricing and what data say.'),
  F('dynamics', 'Dynamical and complex systems', 125, 'Iteration, chaos, networks, emergence.'),
  F('strategy', 'Strategy and conflict', 10, 'Textbook models of contests.'),
  F('agents', 'Conscious-agent theory', 285, 'A Markov-chain model of consciousness, and what is and is not proved in it.'),
]);

export const fieldById = (id) => FIELDS.find((f) => f.id === id) || null;

// loadField('nt') -> { field, nodes, edges }
export async function loadField(id) {
  const field = fieldById(id);
  if (!field) throw new Error(`atlas: no field "${id}"`);
  const mod = await field.load();
  return { field, nodes: mod.NODES, edges: mod.EDGES };
}

// loadAll() -> { fields, nodes, edges, byId }   every field, in FIELDS order.
let ALL = null;
export function loadAll() {
  if (!ALL) {
    ALL = Promise.all(FIELDS.map((f) => loadField(f.id))).then((parts) => {
      const nodes = parts.flatMap((p) => p.nodes);
      const edges = parts.flatMap((p) => p.edges);
      return Object.freeze({ fields: FIELDS, nodes, edges, byId: new Map(nodes.map((n) => [n.id, n])) });
    });
  }
  return ALL;
}

const PROVED = new Set(['proved', 'proved-formalized']);
const UNSETTLED = new Set(['conjecture', 'open', 'disputed', 'heuristic']);

// validate(atlas) -> { errors: [string], warnings: [string] }. Structure only; course links are checked by the tool,
// which can import the course data.
export function validate({ nodes, edges }) {
  const errors = [];
  const warnings = [];
  const fieldIds = new Set(FIELDS.map((f) => f.id));
  const statusIds = new Set(STATUSES.map((s) => s.id));
  const relIds = new Set(RELS.map((r) => r.id));
  const byId = new Map();
  for (const n of nodes) {
    if (!n.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n.id)) errors.push(`node id "${n.id}" is not kebab-case`);
    if (byId.has(n.id)) errors.push(`duplicate node id "${n.id}"`);
    byId.set(n.id, n);
  }
  for (const f of FIELDS) {
    const r = byId.get(f.id);
    if (!r || r.level !== 0 || r.field !== f.id) errors.push(`field "${f.id}" has no level-0 node with its id`);
  }
  for (const n of nodes) {
    const at = `node "${n.id}"`;
    if (!fieldIds.has(n.field)) errors.push(`${at}: unknown field "${n.field}"`);
    if (!KINDS.includes(n.kind)) errors.push(`${at}: unknown kind "${n.kind}"`);
    if (!statusIds.has(n.status)) errors.push(`${at}: unknown status "${n.status}"`);
    else if (ALLOWED[n.kind] && !ALLOWED[n.kind].includes(n.status)) errors.push(`${at}: a ${n.kind} cannot have status "${n.status}"`);
    for (const k of ['name', 'blurb', 'statusNote']) if (typeof n[k] !== 'string' || !n[k].trim()) errors.push(`${at}: missing ${k}`);
    if (![0, 1, 2, 3].includes(n.level)) errors.push(`${at}: level must be 0, 1, 2 or 3`);
    if (n.level === 0) { if (n.parent) errors.push(`${at}: a field node has no parent`); if (n.id !== n.field) errors.push(`${at}: a level-0 node must carry its field's id`); }
    else {
      const p = byId.get(n.parent);
      if (!p) errors.push(`${at}: parent "${n.parent}" does not exist`);
      else {
        if (p.field !== n.field) errors.push(`${at}: parent "${n.parent}" is in another field`);
        if (p.level !== n.level - 1) errors.push(`${at}: level ${n.level} needs a level-${n.level - 1} parent, "${n.parent}" is level ${p.level}`);
      }
    }
    if (!Array.isArray(n.sources)) errors.push(`${at}: sources must be a list`);
    else {
      if (n.kind !== 'definition' && !n.sources.some((s) => s && /^https:\/\/\S+$/.test(s.url || ''))) errors.push(`${at}: needs at least one source with an https URL`);
      for (const s of n.sources) {
        if (!s || !s.title || !/^https:\/\/\S+$/.test(s.url || '')) errors.push(`${at}: a source lacks a title or an https URL`);
        else if (!Number.isInteger(s.year) || s.year < 1600 || s.year > 2026) errors.push(`${at}: source "${s.title}" needs a year`);
      }
    }
    if (n.since != null && (!Number.isInteger(n.since) || n.since > 2026)) errors.push(`${at}: since must be a year`);
    if (n.status === 'conditional' && !/assum|hypothes|conjecture|follows from|\bif\b/i.test(n.statusNote)) errors.push(`${at}: a conditional result must name its hypothesis in statusNote`);
    if (n.tex != null && (typeof n.tex !== 'string' || !n.tex.trim())) errors.push(`${at}: empty tex`);
    if (n.level <= 1 && n.id !== n.field && /\$/.test(n.blurb)) errors.push(`${at}: an area's blurb is drawn as plain text, so it cannot hold TeX`);
    if (`${n.blurb} $$ ${n.statusNote}`.split('$').some((seg, i) => i % 2 === 1 && /[’“”]/.test(seg))) errors.push(`${at}: a curly quote inside $…$`);
    if ((`${n.blurb}${n.statusNote}`.split('$').length - 1) % 2) errors.push(`${at}: unbalanced $ in blurb or statusNote`);
  }
  const seen = new Set();
  for (const e of edges) {
    const at = `edge ${e.from} -${e.rel}-> ${e.to}`;
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a) errors.push(`${at}: "${e.from}" does not exist`);
    if (!b) errors.push(`${at}: "${e.to}" does not exist`);
    if (!relIds.has(e.rel)) errors.push(`${at}: unknown rel`);
    if (e.from === e.to) errors.push(`${at}: a node cannot link to itself`);
    const key = `${e.from}>${e.to}`;
    if (seen.has(key) || seen.has(`${e.to}>${e.from}`)) errors.push(`${at}: these two nodes are already linked`);
    seen.add(key);
    if (!a || !b) continue;
    if (a.level < 2 || b.level < 2) errors.push(`${at}: edges join results, not fields or areas`);
    // An unsettled statement cannot be the premise of an 'implies': that is what 'would-imply' is for.
    if (e.rel === 'implies' && UNSETTLED.has(a.status)) errors.push(`${at}: "${e.from}" is ${a.status}; use 'would-imply'`);
    if (e.rel === 'implies' && (b.status === 'refuted' || b.status === 'not-a-theorem')) errors.push(`${at}: nothing 'implies' a ${b.status} statement; use 'applies'`);
    if (e.rel === 'would-imply' && PROVED.has(a.status)) errors.push(`${at}: "${e.from}" is ${a.status}; use 'implies'`);
    if (e.rel === 'equivalent' && PROVED.has(a.status) !== PROVED.has(b.status)) errors.push(`${at}: an 'equivalent' pair must both be proved or both be unsettled`);
  }
  // No cycle of 'implies' edges, and no chain of 'implies' / 'equivalent' edges that starts at an unsettled statement
  // and ends at a proved one: a proved node must not rest on a conjecture.
  const out = new Map();
  for (const e of edges) {
    if (e.rel !== 'implies' && e.rel !== 'equivalent') continue;
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from).push(e.to);
    if (e.rel === 'equivalent') { if (!out.has(e.to)) out.set(e.to, []); out.get(e.to).push(e.from); }
  }
  const imp = new Map();
  for (const e of edges) if (e.rel === 'implies') { if (!imp.has(e.from)) imp.set(e.from, []); imp.get(e.from).push(e.to); }
  const state = new Map();
  const walk = (id, trail) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { errors.push(`'implies' cycle: ${[...trail.slice(trail.indexOf(id)), id].join(' -> ')}`); return; }
    state.set(id, 1);
    for (const to of imp.get(id) || []) walk(to, [...trail, id]);
    state.set(id, 2);
  };
  for (const id of imp.keys()) walk(id, []);
  for (const n of nodes) {
    if (!UNSETTLED.has(n.status)) continue;
    const q = [n.id];
    const mark = new Set(q);
    while (q.length) {
      const id = q.shift();
      for (const to of out.get(id) || []) {
        if (mark.has(to)) continue;
        mark.add(to);
        const t = byId.get(to);
        if (t && PROVED.has(t.status)) errors.push(`"${to}" is ${t.status} but is reached by implication from the ${n.status} node "${n.id}"`);
        q.push(to);
      }
    }
  }
  // Soft checks.
  for (const n of nodes) {
    if (n.level >= 2 && !edges.some((e) => e.from === n.id || e.to === n.id)) warnings.push(`node "${n.id}" has no edges`);
    if (n.blurb.length > 330) warnings.push(`node "${n.id}": long blurb (${n.blurb.length} characters)`);
  }
  return { errors, warnings };
}
