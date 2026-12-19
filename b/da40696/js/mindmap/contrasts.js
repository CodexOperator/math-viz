// js/mindmap/contrasts.js — the pairs that are easy to mix up. Pure (no DOM); importable from Node.
// Owner: UI-C (mind-map).
//
// Only ids, a label and "which trap to quote" live here. Every sentence shown to the student is read from the concept
// data (short, plain, statement, formula, traps), so the maths has one source: js/data/concepts.js.
//
//   contrastsFor(graph) -> [{ id, label, members: Concept[], sides: [{ label, id }], notes: [{ from: Concept, text: Rich }] }]
//   only the pairs whose members are all drawn in this focus.
import { get } from '../data/index.js';

export const CONTRASTS = Object.freeze([
  // One concept that is itself a contrast: its `short` has the two sides, split at the semicolon.
  { id: 'arg', label: 'arg vs Arg', members: ['arg-vs-arg'], splitShort: true, quote: [{ from: 'arg-vs-arg', plain: true }, { from: 'arg-vs-arg', trap: /Arg/ }] },
  { id: 'log', label: 'log vs Log', members: ['log-multi', 'log-principal'], quote: [] },
  { id: 'smooth', label: 'continuous vs differentiable vs analytic', members: ['continuity', 'derivative', 'analytic'], quote: [] },
  { id: 'leg', label: '|Im w| ≤ |w| vs triangle inequality', members: ['leg-hyp', 'triangle-inequality'], quote: [{ from: 'leg-hyp', trap: /triangle inequality/i }] },
  { id: 'abs', label: 'converges vs converges absolutely', members: ['series-def', 'abs-convergence'], quote: [{ from: 'abs-convergence', trap: /converse/i }] },
  { id: 'rho', label: 'ρ = vs ρ ≥', members: ['nearest-singularity', 'radius'], quote: [{ from: 'radius', trap: /\\rho \\ge/ }] },
]);

export function contrastsFor(graph) {
  const out = [];
  for (const def of CONTRASTS) {
    if (!def.members.every((id) => graph.byId.has(id))) continue;
    const members = def.members.map((id) => get('concept', id)).filter(Boolean);
    if (members.length !== def.members.length) continue;
    let sides = members.map((c) => ({ label: c.short || c.title, id: c.id }));
    if (def.splitShort && members.length === 1) {
      const parts = String(members[0].short || '').split(';').map((s) => s.trim()).filter(Boolean);
      if (parts.length > 1) sides = parts.map((label) => ({ label, id: members[0].id }));
    }
    const notes = [];
    // The plain-words line of each member says what it is; side by side they are the difference.
    if (members.length > 1) for (const c of members) if (c.plain) notes.push({ from: c, text: c.plain });
    for (const q of def.quote) {
      const c = members.find((m) => m.id === q.from);
      if (!c) continue;
      if (q.plain && c.plain) notes.push({ from: c, text: c.plain });
      if (q.trap) {
        const t = (c.traps || []).find((x) => q.trap.test(String(x)));
        if (t) notes.push({ from: c, text: t, trap: true });
      }
    }
    out.push({ id: def.id, label: def.label, members, sides, notes });
  }
  return out;
}

// The pairs a concept belongs to.
export function contrastsOf(id, pairs) {
  return (pairs || []).filter((p) => p.members.some((c) => c.id === id));
}
