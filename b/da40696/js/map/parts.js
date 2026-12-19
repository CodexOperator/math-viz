// js/map/parts.js — what a form of the Algebra Map is made of, as a tree: form -> parts -> steps. Pure data, no DOM.
//
//   partsOf(node, focus)   the smaller parts of a form (a row of js/data/algebra NODES), at most 12:
//                          its identities, the derivations that build it, the concepts it carries, and the tricks,
//                          procedures and worked problems that have a step linked to it (js/data/morph-links.js)
//   stepsOf(part, focus)   what a part opens into, or null: a derivation into the steps of its morph, a procedure or a
//                          problem into its steps, a concept into the tricks, procedures, proofs and problems that use it
//   refTitle(ref)          a readable title for 'concept:<id>', 'trick:<id>', 'proc:<id>[/<n>]', 'problem:<id>[/<n>]':
//                          the data layer's own title, else the id turned into words. Never a raw id.
//   plainText(str)         a rich string without its TeX and bold marks
//
// Every item is { kind, label, glyph, title, note?, why?, tex?, ref?, morph?, step?, href?, id? }:
//   kind    'identity' | 'morph' | 'concept' | 'trick' | 'proc' | 'problem'   for parts
//           'mstep' | 'pstep' | 'link'                                         for steps
//   label   the kind in words, glyph one character for a small circle, title what to call it
//   ref     a ref string: js/data/moments.js and js/data/morph-links.js are keyed by it
//   morph, step   the equation morph to show and the step to open it on (counted from 1)
//   href    a route to the item's own page
// A part also carries steps: the number of things it opens into (0 when none).
import { MORPH_LINKS } from '../data/morph-links.js';
import { EDGES } from '../data/algebra/index.js';
import { getMorph } from '../morph/index.js';
import { get, resolveRef, routeOf, usesOfConcept, inFocus } from '../data/index.js';

export const plainText = (str) => String(str || '').replace(/\$[^$]*\$/g, ' ').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

const words = (id) => {
  const hw = /^hw-(\d+)-(\d+)-(\w+)$/.exec(id);
  if (hw) return `Homework ${hw[1]}.${hw[2]} #${hw[3]}`;
  const s = String(id).replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function refTitle(ref) {
  const s = String(ref);
  const cut = s.indexOf(':');
  const kind = cut < 0 ? 'concept' : s.slice(0, cut);
  const [id, n] = (cut < 0 ? s : s.slice(cut + 1)).split('/');
  let r = null;
  try { r = resolveRef(`${kind}:${id}`); } catch { r = null; }
  const raw = r && r.item ? plainText(kind === 'concept' ? r.item.title || r.item.short : r.title) : '';
  const name = raw && raw !== id ? raw : words(id);
  return n ? `${name}: step ${n}` : name;
}

export const morphsOfNode = (n) => {
  const out = new Set(n.morphs || []);
  for (const e of EDGES) if (e.morph && (e.from === n.id || e.to === n.id)) out.add(e.morph);
  return [...out];
};

const focusOf = (row, focus) => (focus === 'all' || inFocus(row, focus) ? focus : 'all');

// The refs linked to each node, grouped by what they belong to: Map(nodeId -> Map('proc:<id>' -> [n, ...])).
let LINKED = null;
function linked() {
  if (LINKED) return LINKED;
  LINKED = new Map();
  for (const [ref, link] of Object.entries(MORPH_LINKS)) {
    if (!link.node || ref.startsWith('concept:')) continue;
    const [head, n] = ref.split('/');
    if (!LINKED.has(link.node)) LINKED.set(link.node, new Map());
    const m = LINKED.get(link.node);
    if (!m.has(head)) m.set(head, []);
    m.get(head).push(Number(n) || 0);
  }
  return LINKED;
}

export function partsOf(node, focus = 'all') {
  const out = [];
  (node.identities || []).forEach((idn, i) => out.push({ kind: 'identity', label: 'Identity', glyph: '=', title: plainText(idn.note) || `Identity ${i + 1}`, tex: idn.tex, note: idn.note, steps: 0 }));
  for (const id of morphsOfNode(node)) {
    const m = getMorph(id);
    if (m) out.push({ kind: 'morph', label: 'Derivation', glyph: '▶', title: plainText(m.title) || words(id), id, morph: id, note: m.blurb, steps: m.steps.length });
  }
  for (const id of node.concepts || []) {
    const c = get('concept', id);
    if (!c) continue;
    const link = MORPH_LINKS[`concept:${id}`];
    const u = usesOfConcept(id, focus);
    out.push({ kind: 'concept', label: 'Concept', glyph: '◎', title: refTitle(`concept:${id}`), id, ref: `concept:${id}`, morph: link && link.morph, step: link && link.step,
      note: c.plain || c.statement || (link && link.caption), href: `#${focusOf(c, focus)}/mindmap-${id}`, steps: Math.min(3, u.tricks.length) + Math.min(3, u.procedures.length) + Math.min(2, u.proofs.length) + Math.min(3, u.problems.length) });
  }
  const groups = linked().get(node.id) || new Map();
  const rank = { trick: 0, proc: 1, problem: 2 };
  const heads = [...groups.keys()].sort((a, b) => (rank[a.split(':')[0]] ?? 3) - (rank[b.split(':')[0]] ?? 3));
  for (const head of heads) {
    const [kind, id] = head.split(':');
    const row = get(kind, id);
    const first = groups.get(head).find((n) => n > 0);
    const link = MORPH_LINKS[first ? `${head}/${first}` : head] || {};
    const href = row ? `#${focusOf(row, focus)}/${routeOf(kind, id)}` : null;
    if (kind === 'trick') out.push({ kind, label: 'Trick', glyph: '✦', title: refTitle(head), id, ref: head, morph: link.morph, step: link.step, note: (row && (row.move || row.cue)) || link.caption, why: row && row.why, href, steps: 0 });
    else if (kind === 'proc') out.push({ kind, label: 'Procedure', glyph: '↦', title: refTitle(head), id, note: (row && row.recipe) || link.caption, href, at: groups.get(head), steps: row ? row.steps.length : 0 });
    else if (kind === 'problem') out.push({ kind, label: 'Problem', glyph: '?', title: refTitle(head), id, note: (row && row.statement) || link.caption, href, at: groups.get(head), steps: row && row.steps ? row.steps.length : 0 });
  }
  return out.slice(0, 12);
}

export function stepsOf(part, focus = 'all') {
  if (!part || !part.steps) return null;
  if (part.kind === 'morph') {
    const m = getMorph(part.morph);
    return m ? m.steps.map((s, i) => ({ kind: 'mstep', label: 'Step', glyph: String(i + 1), title: `Step ${i + 1}`, note: s.say, morph: part.morph, step: i + 1 })) : null;
  }
  if (part.kind === 'proc' || part.kind === 'problem') {
    const row = get(part.kind, part.id);
    if (!row || !row.steps) return null;
    return row.steps.map((s, i) => {
      const ref = `${part.kind}:${part.id}/${i + 1}`;
      const link = MORPH_LINKS[ref] || {};
      return { kind: 'pstep', label: 'Step', glyph: String(i + 1), title: plainText(s.title) || `Step ${i + 1}`, note: s.do || s.text || link.caption, why: s.why, ref, morph: link.morph, step: link.step, here: (part.at || []).includes(i + 1) };
    });
  }
  if (part.kind === 'concept') {
    const u = usesOfConcept(part.id, focus);
    const out = [];
    const add = (kind, label, glyph, rows, max) => rows.slice(0, max).forEach((row) => {
      const ref = `${kind}:${row.id}`;
      const link = MORPH_LINKS[ref] || {};
      out.push({ kind: 'link', label, glyph, title: refTitle(ref), ref, morph: link.morph, step: link.step, note: row.move || row.recipe || row.skeleton || row.statement || link.caption, href: `#${focusOf(row, focus)}/${routeOf(kind, row.id)}` });
    });
    add('trick', 'Trick', '✦', u.tricks, 3);
    add('proc', 'Procedure', '↦', u.procedures, 3);
    add('proof', 'Proof', '∎', u.proofs, 2);
    add('problem', 'Problem', '?', u.problems, 3);
    return out.length ? out : null;
  }
  return null;
}
