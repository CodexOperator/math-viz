// js/mindmap/graph.js — the concept graph for one focus. Pure (no DOM); importable from Node.
// Owner: UI-C (mind-map). Reads only js/data/index.js.
//
//   buildGraph(focus) -> {
//     focus, levels: Level[], nodes: Node[], edges: { from, to }[], byId: Map,
//     needs(id) / feeds(id) -> ids (direct, visible only),
//     ancestors(id) / descendants(id) -> Set of ids (transitive, visible only),
//     path(a, b) -> ids of the shortest dependency chain between two concepts, dependent first (top of the map)
//                   and foundation last, or null when neither rests on the other,
//     path(a, b, via) -> the chain whose first step is the direct prerequisite `via`,
//     route(a, b) -> { path, proof }: the chain to show by default (through the theorems a theorem is proved from),
//     hidden(id) -> true when the concept exists but this focus does not draw it,
//   }
//   Node = { id, c (the concept), level, state: 'lit' | 'faded', rh: boolean, index }
//
// Focus rules (ARCHITECTURE 2.4, BRIEF item 6):
//   t1   concepts tagged t1, all lit.
//   t2   concepts that are Test 2 only are lit; every prerequisite they rest on (Test 1 material) is drawn faded.
//   all  every course concept, lit.
//   rh   the RH ladder (levels 9 to 16) lit, the course concepts it rests on lit, the rest of the course faded.
import { CONCEPTS, RH_CONCEPTS, levels as levelsOf, isRh } from '../data/index.js';

const has = (c, f) => Array.isArray(c.focus) && c.focus.includes(f);

function closure(start, step) {
  const seen = new Set();
  const stack = [...start];
  while (stack.length) {
    const id = stack.pop();
    for (const n of step(id)) if (!seen.has(n)) { seen.add(n); stack.push(n); }
  }
  return seen;
}

export function buildGraph(focus) {
  const pool = focus === 'rh' ? [...CONCEPTS, ...RH_CONCEPTS] : CONCEPTS;
  const all = new Map(pool.map((c) => [c.id, c]));
  const rawNeeds = (id) => ((all.get(id) || {}).needs || []).filter((n) => all.has(n));

  const lit = new Set();
  const faded = new Set();
  if (focus === 't1') {
    for (const c of pool) if (has(c, 't1')) lit.add(c.id);
  } else if (focus === 't2') {
    for (const c of pool) if (has(c, 't2') && !has(c, 't1')) lit.add(c.id);
    for (const id of closure(lit, rawNeeds)) if (!lit.has(id)) faded.add(id);
  } else if (focus === 'rh') {
    for (const c of pool) if (isRh(c.id)) lit.add(c.id);
    for (const id of closure([...lit], rawNeeds)) lit.add(id);
    for (const c of pool) if (!lit.has(c.id)) faded.add(c.id);
  } else {
    for (const c of pool) lit.add(c.id);
  }

  const nodes = [];
  pool.forEach((c) => {
    if (!lit.has(c.id) && !faded.has(c.id)) return;
    nodes.push({ id: c.id, c, level: c.level, state: lit.has(c.id) ? 'lit' : 'faded', rh: isRh(c.id), index: nodes.length });
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = [];
  const needs = new Map(nodes.map((n) => [n.id, []]));
  const feeds = new Map(nodes.map((n) => [n.id, []]));
  for (const n of nodes) {
    for (const p of n.c.needs || []) {
      if (!byId.has(p) || p === n.id) continue;
      edges.push({ from: p, to: n.id });
      needs.get(n.id).push(p);
      feeds.get(p).push(n.id);
    }
  }
  const memoA = new Map();
  const memoD = new Map();
  return {
    focus,
    levels: levelsOf(focus).filter((L) => nodes.some((n) => n.level === L.level)),
    nodes, edges, byId,
    needs: (id) => needs.get(id) || [],
    feeds: (id) => feeds.get(id) || [],
    ancestors(id) {
      if (!memoA.has(id)) memoA.set(id, closure([id], (x) => needs.get(x) || []));
      return memoA.get(id);
    },
    descendants(id) {
      if (!memoD.has(id)) memoD.set(id, closure([id], (x) => feeds.get(x) || []));
      return memoD.get(id);
    },
    // Shortest chain along "needs" edges (breadth first). Works in either direction: the one that rests on the other
    // comes first. Ties go to the prerequisite listed first in the data, so the answer is stable.
    path(a, b, via) {
      if (via) { const rest = via === b ? [b] : this.route(via, b).path; return rest && rest[0] === via && (needs.get(a) || []).includes(via) ? [a, ...rest] : null; }
      const down = (from, to) => {
        if (!byId.has(from) || !byId.has(to)) return null;
        if (from === to) return [from];
        const prev = new Map([[from, null]]);
        let frontier = [from];
        while (frontier.length) {
          const next = [];
          for (const id of frontier) {
            for (const n of needs.get(id) || []) {
              if (prev.has(n)) continue;
              prev.set(n, id);
              if (n === to) {
                const out = [];
                for (let x = to; x !== null; x = prev.get(x)) out.push(x);
                return out.reverse();
              }
              next.push(n);
            }
          }
          frontier = next;
        }
        return null;
      };
      return down(a, b) || down(b, a);
    },
    // The chain to show first. A theorem is proved from other theorems, so while the chain stands on a theorem it steps
    // to a theorem that this one needs and that still reaches the target (the nearest such one; ties go to the data
    // order). From the first non-theorem on it is the shortest chain. Liouville to modulus goes through Cauchy's
    // inequality, the ML inequality and the triangle inequality instead of the two-step "bounded" shortcut.
    // -> { path, proof: true when this differs from the shortest chain }; path is null when neither rests on the other.
    route(a, b) {
      const short = this.path(a, b);
      if (!short || short.length < 2) return { path: short, proof: false };
      if (short[0] !== a) return this.route(b, a);
      const isThm = (id) => byId.get(id).c.kind === 'theorem';
      const out = [a];
      let cur = a;
      while (cur !== b && out.length <= nodes.length) {
        const thms = isThm(cur) ? (needs.get(cur) || []).filter((v) => v !== b && isThm(v) && this.ancestors(v).has(b)) : [];
        if (!thms.length) { out.push(...this.path(cur, b).slice(1)); break; }
        let best = thms[0];
        let len = this.path(best, b).length;
        for (const v of thms.slice(1)) { const l = this.path(v, b).length; if (l < len) { best = v; len = l; } }
        out.push(best);
        cur = best;
      }
      return { path: out, proof: out.length !== short.length || out.some((x, i) => x !== short[i]) };
    },
    hidden: (id) => !byId.has(id) && (all.has(id) || CONCEPTS.some((c) => c.id === id) || RH_CONCEPTS.some((c) => c.id === id)),
  };
}
