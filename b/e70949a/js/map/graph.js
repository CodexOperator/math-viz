// js/map/graph.js — a map read as a graph: degree, bridges, cut points, crossings, and the Königsberg question.
// Pure maths, no DOM. A graph is a list of vertex ids and a list of edges { a, b } (undirected; two edges may join the
// same pair, and then neither is a bridge).
//
//   degrees(ids, edges)             Map(id -> how many edge ends meet there)
//   components(ids, edges)          the connected pieces, as arrays of ids (an id with no edge is its own piece)
//   bridgesAndCuts(ids, edges)      { bridges: [edge index], cuts: [id] }: an edge whose removal splits its piece; a
//                                   vertex whose removal splits its piece
//   eulerTrail(ids, edges)          the Königsberg question: is there one walk that uses every edge exactly once?
//       -> { exists, closed, odd: [id], walk: [edge index], from, to, why }
//                                   exists needs every edge in one piece and 0 or 2 vertices of odd degree; closed means
//                                   it ends where it began (0 odd). walk lists the edges in order; why says what failed:
//                                   '' | 'no-lines' | 'pieces' | 'odd'
//   crossings(points, edges)        how many pairs of straight edges cross, for vertices at points: Map(id -> { x, y }).
//                                   Edges that share an end do not count.
//   planarBound(v, e)               the most edges a graph on v vertices can have and still be drawn without crossings:
//                                   3v - 6 (for v >= 3). { max, over }: over is true when e is more than that. Fewer
//                                   edges than the bound proves nothing either way.
export function degrees(ids, edges) {
  const d = new Map(ids.map((id) => [id, 0]));
  for (const e of edges) { d.set(e.a, (d.get(e.a) || 0) + 1); d.set(e.b, (d.get(e.b) || 0) + 1); }
  return d;
}

const adjacency = (ids, edges) => {
  const adj = new Map(ids.map((id) => [id, []]));
  edges.forEach((e, i) => { if (!adj.has(e.a)) adj.set(e.a, []); if (!adj.has(e.b)) adj.set(e.b, []); adj.get(e.a).push({ to: e.b, i }); adj.get(e.b).push({ to: e.a, i }); });
  return adj;
};

export function components(ids, edges) {
  const adj = adjacency(ids, edges);
  const seen = new Set();
  const out = [];
  for (const id of adj.keys()) {
    if (seen.has(id)) continue;
    const piece = [];
    const stack = [id];
    seen.add(id);
    while (stack.length) { const x = stack.pop(); piece.push(x); for (const { to } of adj.get(x)) if (!seen.has(to)) { seen.add(to); stack.push(to); } }
    out.push(piece);
  }
  return out;
}

export function bridgesAndCuts(ids, edges) {
  const adj = adjacency(ids, edges);
  const num = new Map();
  const low = new Map();
  const bridges = [];
  const cuts = new Set();
  let t = 0;
  for (const root of adj.keys()) {
    if (num.has(root)) continue;
    // Depth first, with its own stack so a long chain cannot overflow the call stack.
    const stack = [{ v: root, via: -1, k: 0, kids: 0 }];
    num.set(root, ++t);
    low.set(root, t);
    while (stack.length) {
      const f = stack[stack.length - 1];
      const list = adj.get(f.v);
      if (f.k < list.length) {
        const { to, i } = list[f.k++];
        if (i === f.via) continue;
        if (num.has(to)) low.set(f.v, Math.min(low.get(f.v), num.get(to)));
        else { num.set(to, ++t); low.set(to, t); f.kids++; stack.push({ v: to, via: i, k: 0, kids: 0 }); }
      } else {
        stack.pop();
        const p = stack[stack.length - 1];
        if (!p) { if (f.kids > 1) cuts.add(f.v); continue; }
        low.set(p.v, Math.min(low.get(p.v), low.get(f.v)));
        if (low.get(f.v) > num.get(p.v)) bridges.push(f.via);
        if (stack.length > 1 && low.get(f.v) >= num.get(p.v)) cuts.add(p.v);
      }
    }
  }
  return { bridges: bridges.sort((a, b) => a - b), cuts: [...cuts] };
}

export function eulerTrail(ids, edges) {
  const deg = degrees(ids, edges);
  const odd = [...deg].filter(([, d]) => d % 2 === 1).map(([id]) => id);
  const no = (why) => ({ exists: false, closed: false, odd, walk: [], from: null, to: null, why });
  if (!edges.length) return no('no-lines');
  if (components(ids, edges).filter((p) => p.some((id) => deg.get(id) > 0)).length > 1) return no('pieces');
  if (odd.length !== 0 && odd.length !== 2) return no('odd');
  // Hierholzer: walk until stuck, then splice in the loops that were left over.
  const adj = adjacency(ids, edges);
  const used = new Array(edges.length).fill(false);
  const at = new Map([...adj.keys()].map((id) => [id, 0]));
  const start = odd.length ? odd[0] : edges[0].a;
  const stack = [{ v: start, via: -1 }];
  const walk = [];
  let end = null;
  while (stack.length) {
    const f = stack[stack.length - 1];
    const list = adj.get(f.v);
    let k = at.get(f.v);
    while (k < list.length && used[list[k].i]) k++;
    at.set(f.v, k);
    if (k < list.length) { used[list[k].i] = true; stack.push({ v: list[k].to, via: list[k].i }); }
    else { stack.pop(); if (end === null) end = f.v; if (f.via >= 0) walk.push(f.via); }
  }
  walk.reverse();
  return { exists: true, closed: odd.length === 0, odd, walk, from: start, to: end, why: '' };
}

export function crossings(points, edges) {
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  let n = 0;
  for (let i = 0; i < edges.length; i++) {
    const a = points.get(edges[i].a);
    const b = points.get(edges[i].b);
    if (!a || !b) continue;
    for (let j = i + 1; j < edges.length; j++) {
      const e = edges[j];
      if (e.a === edges[i].a || e.a === edges[i].b || e.b === edges[i].a || e.b === edges[i].b) continue;
      const c = points.get(e.a);
      const d = points.get(e.b);
      if (!c || !d) continue;
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) n++;
    }
  }
  return n;
}

export const planarBound = (v, e) => { const max = v >= 3 ? 3 * v - 6 : v === 2 ? 1 : 0; return { max, over: e > max }; };
