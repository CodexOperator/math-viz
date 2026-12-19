// js/grow/check.js — "Check it": what the site itself can say about a model's claim. Pure, runs in Node.
//
// Three checks, none of them a proof:
//   1. the model is asked to break its own claim (engine.critique);
//   2. spotCheck(formula): an identity in z is evaluated on both sides at sample points with the site's own parser
//      (js/core/parse.js) and complex arithmetic. Agreement at a few points is evidence, not proof. One clear
//      disagreement shows the identity is false as written;
//   3. matchAtlas(title, nodes): the statement is looked up in the Wider Map (js/data/atlas), which records the real
//      status of 504 statements with sources. If the Wider Map says "open", nothing a model says here settles it.

import { compile } from '../core/parse.js';
import { normTitle } from './sanitize.js';

const POINTS = [[0.7, 0.4], [-1.3, 0.9], [0.31, -1.7], [1.9, 0.23], [-0.6, -0.8], [1.1, 1.3], [-1.7, -0.35], [0.45, 1.85], [2.3, -1.1], [-0.2, 0.55], [0.9, -0.6], [-2.1, 1.4]];
const fmt = (z) => `${+z.re.toFixed(4)}${z.im < 0 ? ' − ' : ' + '}${Math.abs(+z.im.toFixed(4))}i`;

export function spotCheck(formula) {
  let L, R;
  try { L = compile(String(formula.lhs)); R = compile(String(formula.rhs)); }
  catch (err) { return { kind: 'numeric', verdict: 'not-checked', text: `The formula is not in the site's language, so it could not be tested (${String((err && err.message) || 'parse error').slice(0, 120)}).` }; }
  let tested = 0, agreed = 0, worst = null;
  for (const [re, im] of POINTS) {
    const z = { re, im };
    const a = L.f(z), b = R.f(z);
    if (![a.re, a.im, b.re, b.im].every(Number.isFinite)) continue;
    tested++;
    const d = Math.hypot(a.re - b.re, a.im - b.im);
    if (d <= 1e-7 * (1 + Math.hypot(a.re, a.im) + Math.hypot(b.re, b.im))) agreed++;
    else if (!worst || d > worst.d) worst = { d, z, a, b };
  }
  if (!tested) return { kind: 'numeric', verdict: 'not-checked', text: 'Neither side gave a finite number at the sample points, so nothing could be tested.' };
  if (worst) return { kind: 'numeric', verdict: 'fails', tested, agreed, text: `The two sides differ. At z = ${fmt(worst.z)} the left side is ${fmt(worst.a)} and the right side is ${fmt(worst.b)}. As written, this identity is false.` };
  return { kind: 'numeric', verdict: 'agrees', tested, agreed, text: `The two sides agree at all ${tested} sample points. That is evidence, not a proof: a spot check can miss a branch cut or a special point.` };
}

export const STATUS_WORDS = Object.freeze({
  proved: 'Proved', 'proved-formalized': 'Proved and machine-checked', conditional: 'Conditional on another statement', conjecture: 'A conjecture: believed, not proved',
  open: 'Open: no answer is known', disputed: 'Contested: a proof has been claimed and not confirmed', refuted: 'Refuted', heuristic: 'A rule of thumb, not a proof', 'not-a-theorem': 'Not a theorem (a definition, a model or undecidable)',
});
const UNSETTLED = new Set(['open', 'conjecture', 'disputed', 'conditional', 'heuristic']);

/** nodes: the Wider Map's nodes ({ id, name, status, statusNote, field }). Returns the best match, or null. */
export function matchAtlas(title, nodes) {
  const want = new Set(normTitle(title).split(' ').filter((w) => w.length > 1));
  if (!want.size) return null;
  let best = null;
  for (const n of nodes) {
    const have = new Set(normTitle(n.name).split(' ').filter((w) => w.length > 1));
    if (!have.size) continue;
    const inter = [...want].filter((w) => have.has(w)).length;
    const score = inter / new Set([...want, ...have]).size;
    const contained = inter === have.size && have.size >= 2;          // every word of the statement's name is in the title
    const s = contained ? Math.max(score, 0.75) : score;
    if (s >= 0.6 && (!best || s > best.score)) best = { score: s, node: n };
  }
  if (!best) return null;
  const n = best.node;
  const unsettled = UNSETTLED.has(n.status);
  return {
    kind: 'atlas', verdict: n.status, route: `frontier-${n.id}`, name: n.name, unsettled,
    text: `The Wider Map has "${n.name}". Its recorded status: ${STATUS_WORDS[n.status] || n.status}.${n.statusNote ? ' ' + n.statusNote : ''}${unsettled ? ' Nothing a model says on this page changes that.' : ''}`,
  };
}
