// js/cosmos/graph.js — the three maps of the site joined into one graph. Pure data work, no DOM.
//
//   buildGraph({ algebra, families, threads, algEdges, concepts, levels, atlas, functions }) -> graph
//     algebra, algEdges, threads   NODES, EDGES, THREADS of js/data/algebra/index.js
//     families                     ALGEBRA_FAMILIES of js/data/morph-links.js
//     concepts, levels             every concept and every level (course and Riemann) of js/data/index.js
//     atlas                        { fields, nodes, edges } from loadAll() of js/data/atlas/index.js
//
//   graph.nodes     [{ i, key, src, kind, id, title, tex, blurb, parent, children, depth, hue, sat, status, note, year, raw, deg, weight }]
//                   key: 'root' | 'r.ideas' | 'r.rh' | 'r.algebra' | 'l.<level>' | 'i.<concept>' | 'f.<family>' |
//                        'a.<form>' | 'w.<atlas id>'.   kind: 'root' | 'realm' | 'group' | 'leaf'.
//   graph.edges     [{ a, b, kind, label, thread }]   kind: 'thread' (algebra), 'needs' (ideas), 'rel' (atlas),
//                   'cross' (a link from one map to another: the joins)
//   graph.byKey     Map key -> node
//   graph.axes      [{ id, name, lo, hi, note }]      the directions of meaning a reader can turn into view
//   graph.axisValues(id, fromKey?) -> Float32Array    one number in -1..1 per node, from the data
//   graph.hops(fromKey) -> Int32Array                 graph distance from a node (edges and parent links)
//   graph.neighbours(i) -> [{ j, edge }]
//
// A route token for the station is a node key.

export const STATUS_SCORE = Object.freeze({
  'proved-formalized': 1, proved: 0.8, refuted: 0.6, 'not-a-theorem': 0.3, conditional: 0.1, heuristic: -0.2,
  conjecture: -0.5, disputed: -0.7, open: -1,
});

// Which pictures of a function a node can open: flow ids (js/stations/flow.js) and volume ids (js/data/functions.js).
export const FUNCTION_LINKS = Object.freeze({
  'a.x-to-n': { flow: 'sq', volume: 'sq' },
  'a.one-over-x': { flow: 'recip', volume: 'recip' },
  'a.exp-x': { flow: 'exp', volume: 'exp' },
  'a.exp-z': { flow: 'exp', volume: 'exp' },
  'a.sin-cos': { flow: 'sin' },
  'a.root-x': { volume: 'sqrt' },
  'a.conjugate': { volume: 'conj' },
  'a.modulus': { volume: 'abs2' },
  'a.roots-unity': { volume: 'cbrt' },
});

const IDEA_HUE = (level) => 205 + ((level * 23) % 150);     // a steady ramp of blues to magentas for the course's levels

function hueOfHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return 210;
  const v = parseInt(m[1], 16);
  const r = (v >> 16) / 255;
  const g = ((v >> 8) & 255) / 255;
  const b = (v & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  const d = mx - mn;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

export function buildGraph(src) {
  const nodes = [];
  const byKey = new Map();
  const add = (n) => {
    const node = { i: nodes.length, children: [], depth: 0, deg: 0, tex: '', blurb: '', status: null, note: '', year: null, sat: 0.7, raw: null, ...n };
    nodes.push(node);
    byKey.set(node.key, node);
    const p = node.parent != null ? byKey.get(node.parent) : null;
    if (p) { p.children.push(node.i); node.depth = p.depth + 1; node.parent = p.i; } else node.parent = -1;
    return node;
  };
  add({ key: 'root', src: 'root', kind: 'root', id: 'root', title: 'All the maps', hue: 220, sat: 0.2, blurb: 'Every map of the site in one space: the course’s ideas, the Algebra Map and the Wider Map.' });

  // --- the course's ideas: realm -> levels -> concepts. Riemann levels (9 and up) get their own realm.
  add({ key: 'r.ideas', parent: 'root', src: 'idea', kind: 'realm', id: 'ideas', title: 'The course’s ideas', hue: 222, sat: 0.55, blurb: 'The mind map: every idea of the course, level by level.' });
  add({ key: 'r.rh', parent: 'root', src: 'idea', kind: 'realm', id: 'rh', title: 'Ideas past the course', hue: 268, sat: 0.6, blurb: 'The road to the Riemann hypothesis. It hangs on Analytic number theory.' });
  const levelOf = new Map();
  for (const L of src.levels || []) {
    const rh = L.level >= 9;
    levelOf.set(L.level, add({ key: `l.${L.level}`, parent: rh ? 'r.rh' : 'r.ideas', src: 'idea', kind: 'group', id: String(L.level), title: L.title, blurb: L.note || '', hue: IDEA_HUE(L.level), level: L.level }));
  }
  for (const c of src.concepts || []) {
    const L = levelOf.get(c.level);
    if (!L) continue;
    add({ key: `i.${c.id}`, parent: L.key, src: 'idea', kind: 'leaf', id: c.id, title: c.title, tex: c.formula || c.short || '', blurb: c.plain || c.statement || '', hue: L.hue, status: 'course', level: c.level, raw: c });
  }

  // --- the Algebra Map: realm -> families -> forms
  add({ key: 'r.algebra', parent: 'root', src: 'alg', kind: 'realm', id: 'algebra', title: 'The Algebra Map', hue: 35, sat: 0.6, blurb: 'Eight families of forms and the moves between them.' });
  for (const f of src.families || []) {
    add({ key: `f.${f.id}`, parent: 'r.algebra', src: 'alg', kind: 'group', id: f.id, title: f.name, tex: f.hero || '', blurb: f.blurb || '', hue: hueOfHex(f.dark), light: f.light, dark: f.dark });
  }
  for (const n of src.algebra || []) {
    const F = byKey.get(`f.${n.family}`);
    if (!F) continue;
    add({ key: `a.${n.id}`, parent: F.key, src: 'alg', kind: 'leaf', id: n.id, title: n.name, tex: n.tex || '', blurb: n.blurb || '', hue: F.hue, light: F.light, dark: F.dark, status: 'course', raw: n });
  }

  // --- the Wider Map: fields under the root, then areas, statements and details by their own parent links
  const at = src.atlas || { fields: [], nodes: [], edges: [] };
  const fieldHue = new Map((at.fields || []).map((f) => [f.id, f.hue]));
  const pending = (at.nodes || []).slice().sort((a, b) => a.level - b.level);
  for (const n of pending) {
    const parent = n.level === 0 ? 'root' : `w.${n.parent}`;
    if (n.level > 0 && !byKey.has(parent)) continue;
    add({ key: `w.${n.id}`, parent, src: 'atlas', kind: n.level === 0 ? 'realm' : 'leaf', id: n.id, title: n.name, tex: n.tex || '', blurb: n.blurb || '', hue: fieldHue.get(n.field) ?? 200, status: n.status, note: n.statusNote || '', year: Number.isFinite(n.since) ? n.since : null, field: n.field, level: n.level, raw: n });
  }
  for (const n of nodes) if (n.src === 'atlas' && n.kind === 'leaf' && n.children.length) n.kind = 'group';

  // --- edges
  const edges = [];
  const seen = new Set();
  const link = (ka, kb, kind, label, thread) => {
    const a = byKey.get(ka);
    const b = byKey.get(kb);
    if (!a || !b || a === b) return;
    const sig = a.i < b.i ? `${a.i}|${b.i}|${kind}` : `${b.i}|${a.i}|${kind}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    edges.push({ a: a.i, b: b.i, kind, label: label || '', thread: thread || null });
    a.deg++;
    b.deg++;
  };
  for (const e of src.algEdges || []) link(`a.${e.from}`, `a.${e.to}`, 'thread', e.op, e.thread);
  for (const c of src.concepts || []) for (const need of c.needs || []) link(`i.${need}`, `i.${c.id}`, 'needs', 'is needed by');
  for (const e of at.edges || []) link(`w.${e.from}`, `w.${e.to}`, 'rel', e.rel);
  // the joins between the maps
  for (const n of src.algebra || []) for (const c of n.concepts || []) link(`a.${n.id}`, `i.${c}`, 'cross', 'is used in');
  for (const n of at.nodes || []) {
    if (!n.course) continue;
    if (n.course.concept) link(`w.${n.id}`, `i.${n.course.concept}`, 'cross', 'is in the course as');
    if (n.course.algebra) link(`w.${n.id}`, `a.${n.course.algebra}`, 'cross', 'is on the Algebra Map as');
  }

  // weight: how much a body holds (itself and everything inside it)
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    n.weight = 1 + n.children.reduce((s, c) => s + nodes[c].weight, 0);
  }

  const adj = nodes.map(() => []);
  edges.forEach((e, k) => { adj[e.a].push({ j: e.b, edge: k }); adj[e.b].push({ j: e.a, edge: k }); });

  // graph distance over edges and parent links, from one node or from a set
  function hopsFrom(seeds) {
    const d = new Int32Array(nodes.length).fill(-1);
    const q = [];
    for (const s of seeds) { d[s] = 0; q.push(s); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      const step = (j) => { if (d[j] < 0) { d[j] = d[i] + 1; q.push(j); } };
      for (const nb of adj[i]) step(nb.j);
      if (nodes[i].parent >= 0) step(nodes[i].parent);
      for (const c of nodes[i].children) step(c);
    }
    return d;
  }
  const hops = (fromKey) => hopsFrom([byKey.get(fromKey)?.i ?? 0]);

  const axes = [
    { id: 'settled', name: 'Settled or open', lo: 'open', hi: 'proved', note: 'From each statement’s status. Course results count as proved; definitions sit near the middle.' },
    { id: 'course', name: 'Near the course or far', lo: 'in the course', hi: 'far from it', note: 'Steps along links from the nearest course idea.' },
    { id: 'year', name: 'Old or new', lo: 'older', hi: 'newer', note: 'The year a Wider Map statement dates from. Nodes with no year sit in the middle.' },
    { id: 'links', name: 'Few links or many', lo: 'few links', hi: 'many links', note: 'How many links meet at the node.' },
    { id: 'from', name: 'Near the chosen node or far', lo: 'near it', hi: 'far from it', note: 'Steps along links from the node you picked.' },
  ];

  // Leaves get a value from the data; a body gets the mean of what it holds.
  function axisValues(id, fromKey) {
    const v = new Float32Array(nodes.length);
    const has = new Uint8Array(nodes.length);
    const leafy = (n) => n.kind === 'leaf' || (n.src === 'atlas' && n.level >= 1);
    if (id === 'settled') {
      for (const n of nodes) if (leafy(n)) { v[n.i] = n.status === 'course' ? 0.8 : STATUS_SCORE[n.status] ?? 0; has[n.i] = 1; }
    } else if (id === 'course' || id === 'from') {
      const d = id === 'course' ? hopsFrom(nodes.filter((n) => n.kind === 'leaf' && n.src !== 'atlas').map((n) => n.i)) : hops(fromKey || 'root');
      let mx = 1;
      for (const n of nodes) if (d[n.i] > mx) mx = d[n.i];
      for (const n of nodes) if (leafy(n)) { v[n.i] = d[n.i] < 0 ? 1 : (2 * d[n.i]) / mx - 1; has[n.i] = 1; }
    } else if (id === 'year') {
      const ys = nodes.filter((n) => n.year != null).map((n) => n.year).sort((a, b) => a - b);
      const rank = (y) => { let lo = 0; let hi = ys.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] < y) lo = m + 1; else hi = m; } return lo; };
      for (const n of nodes) if (leafy(n)) { v[n.i] = n.year != null && ys.length > 1 ? (2 * rank(n.year)) / (ys.length - 1) - 1 : 0; has[n.i] = 1; }
    } else if (id === 'links') {
      let mx = 1;
      for (const n of nodes) mx = Math.max(mx, n.deg);
      for (const n of nodes) if (leafy(n)) { v[n.i] = (2 * Math.log1p(n.deg)) / Math.log1p(mx) - 1; has[n.i] = 1; }
    }
    // bodies: the mean of their leaves, bottom up (children come after parents in the list)
    const sum = Float32Array.from(v);
    const cnt = Float32Array.from(has);
    for (let i = nodes.length - 1; i > 0; i--) {
      const p = nodes[i].parent;
      if (p >= 0) { sum[p] += sum[i]; cnt[p] += cnt[i]; }
    }
    for (const n of nodes) if (!leafy(n)) v[n.i] = cnt[n.i] ? sum[n.i] / cnt[n.i] : 0;
    for (let i = 0; i < v.length; i++) v[i] = Math.max(-1, Math.min(1, v[i]));
    return v;
  }

  return { nodes, edges, byKey, axes, axisValues, hops, neighbours: (i) => adj[i] };
}

// The trail of bodies from the root down to a node: [root, ..., node].
export function chainOf(graph, i) {
  const out = [];
  for (let k = i; k >= 0; k = graph.nodes[k].parent) out.unshift(k);
  return out;
}

// The real stations a node opens. focus is the reader's focus id ('t1', 't2', 'all', 'rh').
export function linksOf(graph, node, focus = 'all') {
  const out = [];
  const f = focus || 'all';
  const ideaFocus = (c) => (c && Array.isArray(c.focus) && c.focus.includes(f) ? f : c && Array.isArray(c.focus) && c.focus.includes('rh') && !c.focus.includes('t2') ? 'rh' : 'all');
  if (node.src === 'idea' && node.kind === 'leaf') {
    out.push({ label: 'Open on the mind map', href: `#${ideaFocus(node.raw)}/mindmap-${node.id}` });
    if (node.raw && node.raw.place) out.push({ label: 'Open its place', href: `#${ideaFocus(node.raw)}/${node.raw.place}` });
  } else if (node.src === 'idea') {
    out.push({ label: 'Open the mind map', href: `#${node.key === 'r.rh' || (node.level >= 9) ? 'rh' : f}/mindmap` });
  } else if (node.src === 'alg' && node.kind === 'leaf') {
    out.push({ label: 'Open on the Algebra Map', href: `#${f}/algebra-${node.id}` });
    for (const s of (node.raw && node.raw.stations) || []) out.push({ label: s.label, href: `#${f}/${s.id}` });
    const fn = FUNCTION_LINKS[node.key];
    if (fn && fn.flow) out.push({ label: 'See it flow', href: `#${f}/flow-${fn.flow}` });
    if (fn && fn.volume) out.push({ label: 'See it between two planes', href: `#${f}/volume-${fn.volume}` });
  } else if (node.src === 'alg') {
    out.push({ label: 'Open the Algebra Map', href: `#${f}/algebra` });
  } else if (node.src === 'atlas') {
    out.push({ label: 'Open on the Wider Map', href: `#${f}/frontier-${node.id}` });
    const c = node.raw && node.raw.course;
    if (c && c.concept) { const idea = graph.byKey.get(`i.${c.concept}`); out.push({ label: 'The course’s idea', href: `#${ideaFocus(idea && idea.raw)}/mindmap-${c.concept}` }); }
    if (c && c.algebra) out.push({ label: 'Its form on the Algebra Map', href: `#${f}/algebra-${c.algebra}` });
    if (c && c.station) out.push({ label: 'Its place in the course', href: `#${String(c.station).startsWith('rh-') ? 'rh' : f}/${c.station}` });
  }
  return out;
}
