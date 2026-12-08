// js/turn/embedding.js — layer 0 of the Turn view: where each item of the One Map sits in a small space of "sides of
// understanding". Pure: no DOM. Importable from Node.
//
// ============================================================================================================
//   THIS FILE IS THE OWNER'S TO EDIT.
//   The table HAND below is a first draft of one person's sense of each big idea: how much of it is algebra,
//   how much is a picture, how much is motion, and so on. It is a judgement about emphasis, not mathematics.
//   Change any number (0 to 1), add a row for any concept id (it then counts as a large concept), or delete one.
//   The reason after the numbers is shown when the item is opened. Run `node tools/check-turn.mjs` after an edit.
// ============================================================================================================
//
//   AXES                      the named directions, in the order of the table's columns: { id, name, tone, blurb }
//   HAND                      the table, as text: one line per concept: id, one number per axis, then a reason
//   parseHand(text) -> [{ id, v: [numbers], reason, line }]
//   embed(one) -> { axes, vec: Map(item id -> Float64Array), large: Set(item id), hand: Map(item id -> row), why(id) }
//       one is buildOne() from js/one/items.js. Every item gets a vector:
//       - a concept with a row in HAND: that row, exactly (a "large" concept);
//       - every other item: a vector DERIVED from data (see derive below): the weighted mean of what it is linked to,
//         plus a few honest signals its own row carries, plus a small steady offset from its id so that siblings with
//         the same links do not sit on one point.
//       The result does not depend on the focus (Test 1, Test 2): the focus only hides items.
//   SIGNALS                   the signals, as a table, so the research note and the opened item can say them.
import { MORPH_LINKS } from '../data/morph-links.js';
import { MOMENTS } from '../data/moments.js';

export const AXES = Object.freeze([
  { id: 'algebra', name: 'Algebra', tone: 'var(--cart)', blurb: 'Symbol pushing: rewriting, solving, simplifying.' },
  { id: 'geometry', name: 'Geometry', tone: 'var(--polar)', blurb: 'The picture in the plane: lengths, angles, disks, curves.' },
  { id: 'motion', name: 'Motion', tone: 'var(--input)', blurb: 'Maps and time: a point that moves, a plane sent to a plane, a path walked.' },
  { id: 'limit', name: 'Limit', tone: 'var(--output)', blurb: 'Approach and estimates: limits, convergence, bounds.' },
  { id: 'structure', name: 'Structure', tone: 'var(--seam)', blurb: 'Sets, domains and branches: where a thing is defined and how it is cut.' },
  { id: 'proof', name: 'Proof', tone: 'var(--warn)', blurb: 'Argument: what a proof cites, how a statement is shown.' },
]);
export const D = AXES.length;

// One line per large concept. Columns: concept id, then algebra geometry motion limit structure proof (0 to 1), then
// the reason, a short phrase. The first draft took every concept that at least ten other items use (see the note in
// docs/research/turn-embedding.md); any concept may be added.
export const HAND = `
# id                    alg  geo  mot  lim  str  prf   reason
re-im                   .8   .6   .1   .2   .1   .3    two real numbers to push around; also the two axes of the plane
modulus                 .6   .9   .1   .5   .1   .3    a length in the plane; the size behind every estimate
polar-form              .6   .9   .5   0    .2   .1    a turn and a stretch: a picture first, then algebra
modulus-multiplicative  .8   .4   .2   .3   0    .5    a rule to compute with; often a step in a proof
arg-vs-arg              .3   .7   .3   0    .8   .2    an angle in the picture, and a choice of one value among many
mapping                 .3   .7   .9   .1   .5   .2    one plane sent to another: motion first
euler                   .8   .6   .6   .1   0    .2    a formula to rewrite with, and a point going round the circle
i-squared               1    .1   .2   0    0    .1    pure symbol pushing
conjugate               .8   .5   .1   .1   .1   .4    algebra, and a mirror in the real axis
distance                .3   1    0    .5   .3   .3    a gap between two points: the picture itself
parameterization        .4   .6   1    0    .2   .2    a curve as a point moving in time
exp-polar               .7   .6   .5   0    .2   .1    rewriting e^z, and reading its length and angle
real-limits             .4   0    .1   1    0    .4    limits from calculus, used again
radius                  .3   .5   0    .9   .5   .4    how far a series reaches: a limit that draws a disk
log-principal           .7   .3   .2   0    .8   .2    a formula, and one branch chosen out of many
param-formula           .6   .2   .8   .2   .1   .3    the walk along the path turned into an integral in t
seq-limit               .2   .3   .2   1    .2   .7    approach itself; the first epsilon proofs
inequality-rules        .7   0    0    .7   0    .6    moving terms safely; the grammar of every bound
int-t-def               .7   .1   .4   .3   0    .2    two real integrals, computed
triangle-inequality     .4   .7   0    .8   0    .7    the basic bound, from a triangle
cauchy-goursat          .1   .4   .4   .2   .9   .8    a theorem about loops and where f is analytic
unit-circle-values      .7   .7   .2   0    0    0     values to know, read off the circle
factorial-cancel        1    0    0    .5   0    .2    algebra inside series tests
ratio-test              .5   0    0    1    .1   .5    a limit that decides convergence
monotone-exp-ln         .6   .1   0    .3   .1   .8    why a step can be reversed in a proof
geometric-series        .7   .2   .1   .8   .2   .3    the one series to know, as algebra and as a limit
int-t-ftc               .7   0    .3   .1   .1   .2    integration as in calculus
curve-types             0    .8   .6   0    .8   .3    what kind of path: a picture and a classification
orientation             0    .7   .9   0    .5   .1    which way the path is walked
complex-number          .7   .7   0    0    .3   .1    a number and a point at once
entire                  .2   .1   .1   .2   .9   .7    a property of where f is analytic; proofs ask for it
de-moivre               .8   .5   .6   0    0    .3    a formula; powers turn and stretch
disk-open               .1   .8   0    .4   .9   .3    the basic set; a picture and a domain
function-limit          .3   .3   .4   1    .3   .7    approach from every direction
series-def              .5   .1   .2   .9   .2   .4    partial sums and their limit
exp-add-rule            1    .2   .2   0    0    .3    a rule for rewriting exponents
log-multi               .5   .4   .3   0    .9   .2    many values at once: structure
contrapositive          0    0    0    0    .3   1     logic only
branch-cut              .2   .7   .3   .2   1    .2    the seam where a branch jumps
derivative              .5   .3   .5   .8   .3   .5    a limit, and a local motion
seq-parts               .3   .1   0    .9   .3   .7    a limit split into two real ones; used in proofs
power-series            .6   .3   0    .8   .4   .3    algebra of terms, and where it converges
arc-length              .4   .7   .6   .2   0    .1    how long a path is, walked in time
cif                     .4   .3   .3   .2   .7   .6    a theorem that computes; it needs the domain right
real-ftc                .6   .1   .3   .4   0    .2    integrate with an antiderivative
polar-equality          .5   .6   .2   0    .5   .4    two addresses for one point: the 2πk choice
ml-inequality           .3   .4   .2   .9   .1   .6    a bound: size times length
ln-rules                1    0    0    .1   0    .2    rewriting with logs
u-substitution          .9   0    .3   .1   0    .1    a change of variable in an integral
onto                    .3   .4   .5   0    .8   .7    a property of a map; shown in proofs
singularity             .2   .5   .1   .4   .9   .3    where f fails: a point the domain must avoid
exp-period              .6   .5   .6   0    .6   .2    e^z repeats: motion round a strip
simply-connected        0    .7   .2   0    1    .4    a domain with no holes
`;

export function parseHand(text = HAND) {
  const rows = [];
  String(text).split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const parts = line.split(/\s+/);
    const id = parts[0];
    const v = parts.slice(1, 1 + D).map(Number);
    const reason = parts.slice(1 + D).join(' ');
    rows.push({ id, v, reason, line: i + 1 });
  });
  return rows;
}

// ---- the signals a row carries. Each adds to one axis. Kept small: the links do most of the work.
//   [test(item, has) -> bool, axis id, amount, words]   has = { morph, moment } for the item and its steps
export const SIGNALS = Object.freeze([
  [(it) => it.kind === 'form', 'algebra', 0.45, 'it is an algebra form'],
  [(it) => it.kind === 'form' && it.family === 'periodic', 'motion', 0.2, 'its family turns and repeats'],
  [(it) => it.kind === 'form' && (it.family === 'series' || it.family === 'calculus'), 'limit', 0.2, 'its family is series or calculus'],
  [(it, has) => has.morph, 'algebra', 0.12, 'it has a moving derivation'],
  [(it, has) => has.moment, 'geometry', 0.1, 'it has a moving picture'],
  [(it, has) => has.moment, 'motion', 0.1, 'it has a moving picture'],
  [(it) => it.kind === 'proc', 'algebra', 0.15, 'it is a procedure: computation in order'],
  [(it) => it.kind === 'trick', 'algebra', 0.08, 'it is a trick'],
  [(it) => it.kind === 'proof', 'proof', 0.5, 'it is a proof format'],
  [(it) => it.kind === 'problem' && it.sub === 'proof', 'proof', 0.4, 'it is a proof problem'],
  [(it) => it.kind === 'problem' && it.sub === 'sketch', 'geometry', 0.3, 'it is a sketch problem'],
  [(it) => it.kind === 'problem' && it.sub !== 'proof' && it.sub !== 'sketch', 'algebra', 0.12, 'it is a compute problem'],
  [(it) => it.kind === 'concept' && it.sub === 'theorem', 'proof', 0.1, 'it is a theorem'],
]);
// How much a link counts, by its kind and its direction (out: what the item uses; in: what uses the item).
const LINK_W = { needs: [1, 0.35], uses: [1, 0.35], example: [0.5, 0.5], form: [0.6, 0.6], op: [0.5, 0.5] };
const AX = Object.fromEntries(AXES.map((a, i) => [a.id, i]));
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// A steady number in [-1, 1) for (id, k): the same in every build and every browser.
function jitter(id, k) {
  let h = 2166136261;
  const s = `${id}#${k}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return ((h >>> 0) / 4294967296) * 2 - 1;
}
const OFFSET = 0.05;      // how far the steady offset moves a derived item, per axis at most
const MIX = 0.72;         // how much of a derived item comes from its links (the rest is its signals and offset)
const PASSES = 5;

function hasOf(it) {
  const kind = it.kind === 'concept' ? 'concept' : it.kind === 'trick' ? 'trick' : it.kind === 'proc' ? 'proc' : it.kind === 'problem' ? 'problem' : it.kind === 'proof' ? 'proof' : null;
  if (!kind) return { morph: false, moment: false };
  const own = `${kind}:${it.row.id}`;
  const has = { morph: !!(MORPH_LINKS[own] && MORPH_LINKS[own].morph), moment: !!MOMENTS[own] };
  const n = Array.isArray(it.row.steps) ? it.row.steps.length : Array.isArray(it.row.template) ? it.row.template.length : 0;
  for (let i = 1; i <= n && !(has.morph && has.moment); i++) {
    const l = MORPH_LINKS[`${own}/${i}`];
    if (l && l.morph) has.morph = true;
    if (MOMENTS[`${own}/${i}`]) has.moment = true;
  }
  return has;
}

export function embed(one, text = HAND) {
  const rows = parseHand(text);
  const hand = new Map();
  for (const r of rows) { const id = `c-${r.id}`; if (one.byId.has(id)) hand.set(id, r); }
  const vec = new Map();
  const sig = new Map();      // item id -> { add: Float64Array, words: [..] }
  for (const it of one.items) {
    const has = hasOf(it);
    const add = new Float64Array(D);
    const words = [];
    for (const [test, axis, amt, w] of SIGNALS) if (test(it, has)) { add[AX[axis]] += amt; if (!words.includes(w)) words.push(w); }
    sig.set(it.id, { add, words });
  }
  // Start: hand rows as given; every other item at its signals alone.
  for (const it of one.items) {
    const r = hand.get(it.id);
    vec.set(it.id, r ? Float64Array.from(r.v) : Float64Array.from(sig.get(it.id).add, clamp01));
  }
  // Passes over every derived item, each reading the vectors of the pass before (so the order of the items does not
  // matter): the weighted mean of its links, then its signals, then its offset.
  const links = new Map();
  for (const it of one.items) links.set(it.id, []);
  for (const r of one.relations) {
    const w = LINK_W[r.kind] || [0.5, 0.5];
    links.get(r.from).push([r.to, w[0]]);
    links.get(r.to).push([r.from, w[1]]);
  }
  for (let pass = 0; pass < PASSES; pass++) {
    const next = new Map();
    for (const it of one.items) {
      if (hand.has(it.id)) { next.set(it.id, vec.get(it.id)); continue; }
      const m = new Float64Array(D);
      let W = 0;
      for (const [o, w0] of links.get(it.id)) {
        const w = hand.has(o) ? w0 * 1.5 : w0;      // a large concept counts a little more than another derived item
        const v = vec.get(o);
        for (let k = 0; k < D; k++) m[k] += w * v[k];
        W += w;
      }
      const s = sig.get(it.id).add;
      const out = new Float64Array(D);
      for (let k = 0; k < D; k++) {
        const base = W > 0 ? m[k] / W : 0.25;
        out[k] = clamp01(MIX * base + s[k] + OFFSET * jitter(it.id, k));
      }
      next.set(it.id, out);
    }
    for (const [id, v] of next) vec.set(id, v);
  }
  const why = (id) => {
    const r = hand.get(id);
    if (r) return { hand: true, reason: r.reason, words: [] };
    const n = (links.get(id) || []).length;
    return { hand: false, reason: '', words: sig.has(id) ? sig.get(id).words : [], links: n };
  };
  return { axes: AXES, vec, large: new Set(hand.keys()), hand, why };
}
