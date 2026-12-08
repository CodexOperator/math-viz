// js/mindmap/layout.js — deterministic layered layout of the concept graph. Pure (no DOM); importable from Node.
// Owner: UI-C (mind-map).
//
// Sugiyama-style, adapted to the data. A concept's `level` fixes its band: level 0 at the bottom, the big theorems
// at the top. About half of all edges stay inside one level (Cauchy-Goursat -> deformation -> Cauchy's formula ...),
// so a band is not one rank: it is read left to right, bottom row first, in a topological order that keeps chains
// together. Every edge therefore runs upward or to the right. Across bands the order comes from barycentres of
// the x positions of each node's neighbours: first from the bands below, then refined by sweeps that look both ways;
// the pass with the least total horizontal edge travel wins. A band wider than `maxPerRow` wraps into balanced rows.
// No randomness: the same graph and options always give the same picture.
//
//   layout(graph, opts) -> {
//     width, height,
//     pos: Map(id -> { x, y, w, h, row, col, cx, cy }),      x, y = top-left corner
//     rows: [{ y, level, ids[] }]                             index 0 is the TOP row on screen
//     bands: [{ level, id, title, note, x, y, w, h }]         one per level, top to bottom on screen
//   }

export const DEFAULTS = Object.freeze({
  maxPerRow: 6, nodeW: 178, nodeH: 56, gapX: 22, gapY: 40, bandHead: 34, bandPad: 16, bandGap: 18, margin: 16, sweeps: 8,
});

export function layout(graph, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const { nodes } = graph;
  const byLevel = new Map();
  for (const n of nodes) {
    if (!byLevel.has(n.level)) byLevel.set(n.level, []);
    byLevel.get(n.level).push(n);
  }
  const levelNos = [...byLevel.keys()].sort((a, b) => a - b);
  const levelOf = (id) => graph.byId.get(id).level;
  const index = new Map(nodes.map((n) => [n.id, n.index]));
  const pitch = o.nodeW + o.gapX;
  const chunk = (ids) => {
    const k = Math.max(1, Math.ceil(ids.length / o.maxPerRow));
    const per = Math.ceil(ids.length / k);
    const rows = [];
    for (let i = 0; i < ids.length; i += per) rows.push(ids.slice(i, i + per));
    return rows;
  };
  const cx = new Map();                                    // centre x, each row centred on 0
  const rowNo = new Map();                                 // global row counter from the bottom, for weights
  const order = new Map();                                 // level -> ids in reading order
  const place = (L) => {
    for (const row of chunk(order.get(L))) row.forEach((id, i) => cx.set(id, (i - (row.length - 1) / 2) * pitch));
  };

  // Reading order of one band. `want(id)` is the x the node would like (a barycentre), or null.
  // Chains first: after a node, take a node that needs it (and is ready) before starting something new.
  const arrange = (L, want) => {
    const members = byLevel.get(L).map((n) => n.id);
    const inLevel = (id) => graph.needs(id).filter((p) => levelOf(p) === L);
    const placedAt = new Map();
    const out = [];
    const wish = new Map(members.map((id) => [id, want(id)]));
    while (out.length < members.length) {
      let pick = null;
      let pickKey = null;
      for (const id of members) {
        if (placedAt.has(id)) continue;
        const pre = inLevel(id);
        if (pre.some((p) => !placedAt.has(p) && members.includes(p))) continue;
        const recency = pre.length ? Math.max(...pre.map((p) => placedAt.get(p) ?? -1)) : -1;
        const w = wish.get(id);
        const key = [-recency, w === null ? Infinity : w, index.get(id)];
        if (!pick || key[0] < pickKey[0] || (key[0] === pickKey[0] && (key[1] < pickKey[1] || (key[1] === pickKey[1] && key[2] < pickKey[2])))) { pick = id; pickKey = key; }
      }
      if (!pick) pick = members.find((id) => !placedAt.has(id));      // a cycle in the data must not hang the page
      placedAt.set(pick, out.length);
      out.push(pick);
    }
    order.set(L, out);
    place(L);
  };
  const bary = (id, ids) => {
    let sum = 0;
    let w = 0;
    for (const x of ids) {
      if (!cx.has(x)) continue;
      const d = Math.max(1, Math.abs(levelOf(x) - levelOf(id)));
      sum += cx.get(x) / d;
      w += 1 / d;
    }
    return w ? sum / w : null;
  };
  const other = (id, list) => list.filter((x) => levelOf(x) !== levelOf(id));

  for (const L of levelNos) arrange(L, (id) => bary(id, other(id, graph.needs(id))));
  const travel = () => graph.edges.reduce((t, e) => t + Math.abs(cx.get(e.from) - cx.get(e.to)), 0);
  const snapshot = () => new Map([...order].map(([L, ids]) => [L, ids.slice()]));
  let best = snapshot();
  let bestCost = travel();
  for (let pass = 0; pass < o.sweeps; pass++) {
    const seq = pass % 2 === 0 ? levelNos.slice().reverse() : levelNos;
    for (const L of seq) arrange(L, (id) => bary(id, other(id, [...graph.needs(id), ...graph.feeds(id)])));
    const cost = travel();
    if (cost < bestCost - 1e-6) { bestCost = cost; best = snapshot(); }
  }
  for (const L of levelNos) { order.set(L, best.get(L)); place(L); }
  const groups = levelNos.map((L) => ({ level: L, ids: order.get(L) }));
  void rowNo;

  // ---- coordinates. Build bottom-up, then flip so that y grows downward on screen with level 0 at the bottom.
  const widest = Math.max(1, ...groups.flatMap((g) => chunk(g.ids).map((r) => r.length)));
  const innerW = widest * o.nodeW + (widest - 1) * o.gapX;
  const width = innerW + 2 * (o.margin + o.bandPad);
  const rowsUp = [];
  const bandsUp = [];
  let yUp = o.margin;                                      // distance from the bottom edge
  for (const L of levelNos) {
    const start = yUp;
    yUp += o.bandPad;
    chunk(order.get(L)).forEach((row, i) => {
      if (i) yUp += o.gapY;
      rowsUp.push({ level: L, ids: row, bottom: yUp });
      yUp += o.nodeH;
    });
    yUp += o.bandPad + o.bandHead;
    bandsUp.push({ level: L, bottom: start, h: yUp - start });
    yUp += o.bandGap;
  }
  const height = yUp - o.bandGap + o.margin;
  const pos = new Map();
  const rows = rowsUp.map((r) => ({ level: r.level, ids: r.ids, y: height - r.bottom - o.nodeH })).reverse();
  rows.forEach((r, ri) => {
    r.ids.forEach((id, ci) => {
      const x = width / 2 + cx.get(id) - o.nodeW / 2;
      pos.set(id, { x, y: r.y, w: o.nodeW, h: o.nodeH, row: ri, col: ci, cx: x + o.nodeW / 2, cy: r.y + o.nodeH / 2 });
    });
  });
  const meta = new Map((graph.levels || []).map((L) => [L.level, L]));
  const bands = bandsUp.map((b) => {
    const L = meta.get(b.level) || {};
    return { level: b.level, id: L.id || `level-${b.level}`, title: L.title || `Level ${b.level}`, note: L.note || '', x: o.margin, w: width - 2 * o.margin, y: height - b.bottom - b.h, h: b.h };
  }).reverse();
  return { width, height, pos, rows, bands, options: o };
}

// A smooth edge from a prerequisite `a` to the concept `b` that uses it. Three shapes:
//   next-door neighbours in one row: a short straight link through the gap;
//   further apart in one row: an arc over the row;
//   different rows: an S-curve from the top of `a` to the bottom of `b`.
// Returns { d, kind: 'next' | 'arc' | 'up' }.
export function edgePath(a, b) {
  const f = (v) => Math.round(v * 10) / 10;
  if (a.row === b.row) {
    const dir = b.cx > a.cx ? 1 : -1;
    if (Math.abs(a.col - b.col) === 1) {
      const y = a.cy;
      return { kind: 'next', d: `M${f(a.cx + dir * a.w / 2)} ${f(y)}L${f(b.cx - dir * b.w / 2)} ${f(y)}` };
    }
    const x1 = a.cx + dir * a.w * 0.28;
    const x2 = b.cx - dir * b.w * 0.28;
    const lift = Math.min(30, 16 + Math.abs(a.col - b.col) * 4);
    return { kind: 'arc', d: `M${f(x1)} ${f(a.y)}C${f(x1 + dir * 14)} ${f(a.y - lift)} ${f(x2 - dir * 14)} ${f(b.y - lift)} ${f(x2)} ${f(b.y)}` };
  }
  const up = b.y < a.y;
  const x1 = a.cx;
  const y1 = up ? a.y : a.y + a.h;
  const x2 = b.cx;
  const y2 = up ? b.y + b.h : b.y;
  const dy = Math.max(12, Math.abs(y1 - y2));
  const k = Math.min(dy * 0.5, 26 + dy * 0.3) * (up ? 1 : -1);
  return { kind: 'up', d: `M${f(x1)} ${f(y1)}C${f(x1)} ${f(y1 - k)} ${f(x2)} ${f(y2 + k)} ${f(x2)} ${f(y2)}` };
}

// Quality numbers for tests: edges that run right-to-left or downward should be zero.
export function stats(graph, lay) {
  let long = 0;
  let back = 0;
  let total = 0;
  for (const e of graph.edges) {
    const a = lay.pos.get(e.from);
    const b = lay.pos.get(e.to);
    total += Math.abs(a.cx - b.cx);
    if (Math.abs(a.row - b.row) > 1) long++;
    if (a.row < b.row || (a.row === b.row && a.col > b.col)) back++;
  }
  return { nodes: graph.nodes.length, edges: graph.edges.length, rows: lay.rows.length, width: Math.round(lay.width), height: Math.round(lay.height), longEdges: long, backward: back, travel: Math.round(total) };
}
