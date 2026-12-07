// js/map/lens.js — "The map as a graph": the map used as its own example of graph theory. One lens, not recursive.
// It reads what the engine is drawing right now: every unit on screen is a vertex, every drawn line (a bundle counts
// once) is an edge. Then it says, in plain words: how many, who has the most lines, which lines are bridges, which
// things are cut points, how many lines cross, and whether one walk can use every line once (the Königsberg question).
//
//   const lens = graphLens(map, { name(N), reduced(), say(text), mark(m), unmark() })
//       name(N)       what to call a node
//       mark(m)       light something on the map: m = { nodes: Set(id), edges: Set(edge index) }
//       unmark()      put the station's own highlighting back
//   lens.read()       -> { ids, edges: [{ a, b, list }], deg, most, bridges, cuts, cross, bound, euler, pieces, name(id) }
//   lens.body()       -> an element with the findings and their buttons (Show, Walk it), for the station's panel
//   lens.stop(quiet)  stop a walk in progress and remove the lens's marks (quiet: leave the marks to the caller)
// The captions are honest about what each number does and does not prove.
import { h, addStyle } from '../core/rich.js';
import { degrees, components, bridgesAndCuts, eulerTrail, crossings, planarBound } from './graph.js';

const CSS = `
.gl{display:grid;gap:.7rem}
.gl p{margin:0}
.gl-fact{display:grid;gap:.3rem;padding:.5rem .6rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface)}
.gl-fact b{font-weight:700}
.gl-fact small{color:var(--text-muted);font-size:.85rem;line-height:1.35}
.gl-row{display:flex;flex-wrap:wrap;gap:.4rem}
.gl-btn{min-height:var(--tap);padding:0 .8rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 .86rem/1 var(--font);cursor:pointer}
.gl-btn:hover{background:var(--surface-2)}
.gl-btn[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface))}
`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function graphLens(map, { name, reduced = () => false, say = () => {}, mark, unmark }) {
  const off = addStyle('map-graph-lens', CSS);
  let timer = 0;
  const stop = (quiet = false) => { if (timer) clearInterval(timer); timer = 0; if (!quiet) unmark(); };

  function read() {
    const units = map.units();
    const here = new Map(units.map((u) => [u.N.id, u]));
    const pair = new Map();
    for (const B of map.bundles()) {
      if (!here.has(B.a.id) || !here.has(B.b.id)) continue;
      const key = `${B.a.id}~${B.b.id}`;
      if (!pair.has(key)) pair.set(key, { a: B.a.id, b: B.b.id, list: [] });
      pair.get(key).list.push(...B.edges);
    }
    const edges = [...pair.values()];
    const ids = [...here.keys()];
    const deg = degrees(ids, edges);
    let most = null;
    for (const [id, d] of deg) if (!most || d > most.d) most = { id, d };
    const { bridges, cuts } = bridgesAndCuts(ids, edges);
    const points = new Map(units.map((u) => [u.N.id, { x: u.shape.x, y: u.shape.y }]));
    return { ids, edges, deg, most, bridges, cuts, cross: crossings(points, edges), bound: planarBound(ids.length, edges.length), euler: eulerTrail(ids, edges),
      pieces: components(ids, edges).length, name: (id) => name(here.get(id).N) };
  }

  function body() {
    stop();
    const G = read();
    const box = h('div', { class: 'gl' });
    const fact = (title, text, ...btns) => h('div', { class: 'gl-fact' }, h('b', null, title), h('small', null, text), btns.length ? h('div', { class: 'gl-row' }, btns) : null);
    const show = (label, m) => {
      const b = h('button', { type: 'button', class: 'gl-btn', 'aria-pressed': 'false' }, label);
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        stop();
        for (const x of box.querySelectorAll('.gl-btn')) x.setAttribute('aria-pressed', 'false');
        if (on) { b.setAttribute('aria-pressed', 'true'); mark(m); }
      });
      return b;
    };
    const edgeSet = (list) => new Set(list.flatMap((i) => G.edges[i].list));
    const V = G.ids.length;
    const E = G.edges.length;
    box.append(h('p', null, `Read the picture as a graph. Each circle on screen is a point; each line is an edge (a thick line counts once). Right now: ${plural(V, 'point', 'points')} and ${plural(E, 'edge', 'edges')}${G.pieces > 1 ? `, in ${G.pieces} separate pieces` : ''}. Zoom or change the detail, then count again.`));
    if (!E) { box.append(fact('Nothing to count', 'No line is drawn between the things on screen. Zoom out, or move the Detail slider.')); return box; }
    box.append(fact(`Degree: ${G.name(G.most.id)} has ${plural(G.most.d, 'edge', 'edges')}`, 'The degree of a point is how many edges meet there. The degrees add up to twice the number of edges, because every edge has two ends.',
      show('Show it', { nodes: new Set([G.most.id]), edges: edgeSet(G.edges.map((e, i) => (e.a === G.most.id || e.b === G.most.id ? i : -1)).filter((i) => i >= 0)) })));
    box.append(fact(G.bridges.length ? `Bridges: ${G.bridges.length}` : 'Bridges: none', G.bridges.length ? 'A bridge is an edge that is the only way across: rub it out and the graph falls into two pieces.' : 'No single edge holds the graph together: every edge lies on a loop, so rubbing one out leaves everything connected.',
      ...(G.bridges.length ? [show('Show them', { nodes: new Set(G.bridges.flatMap((i) => [G.edges[i].a, G.edges[i].b])), edges: edgeSet(G.bridges) })] : [])));
    box.append(fact(G.cuts.length ? `Cut points: ${G.cuts.length}` : 'Cut points: none', G.cuts.length ? 'A cut point is a point that everything on one side must pass through: remove it and the graph falls apart.' : 'Remove any one point and the rest still holds together.',
      ...(G.cuts.length ? [show('Show them', { nodes: new Set(G.cuts), edges: new Set() })] : [])));
    const planar = V < 3 ? '' : G.bound.over
      ? ` No drawing can avoid crossings here: ${plural(V, 'point', 'points')} allow at most 3 × ${V} − 6 = ${G.bound.max} edges in a flat drawing without crossings, and there are ${E}.`
      : ` The count does not settle whether a drawing without crossings exists: ${plural(V, 'point', 'points')} allow up to ${G.bound.max} edges, and there are ${E}, which is within the limit but proves nothing by itself.`;
    box.append(fact(`Crossings in this drawing: ${G.cross}`, `Counted with every edge drawn straight from centre to centre.${planar}`));
    const eu = G.euler;
    if (eu.exists) {
      const walk = h('button', { type: 'button', class: 'gl-btn' }, 'Walk it');
      walk.addEventListener('click', () => {
        stop();
        const steps = eu.walk.map((i) => G.edges[i]);
        const lit = new Set();
        const seen = new Set([eu.from]);
        let k = 0;
        const step = () => {
          if (k >= steps.length) { clearInterval(timer); timer = 0; say(`The walk used all ${steps.length} edges once.`); return; }
          for (const i of steps[k].list) lit.add(i);
          seen.add(steps[k].a); seen.add(steps[k].b);
          k++;
          mark({ nodes: new Set(seen), edges: new Set(lit) });
        };
        if (reduced()) { while (k < steps.length) step(); say(`The walk uses all ${steps.length} edges once.`); return; }
        step();
        timer = setInterval(step, Math.max(120, Math.min(420, 9000 / steps.length)));
      });
      box.append(fact(eu.closed ? 'One walk over every edge: yes, and it comes home' : 'One walk over every edge: yes', eu.closed
        ? 'Every point has an even number of edges, so a walk can enter and leave each point in pairs. It can start anywhere and ends where it began.'
        : `Exactly two points have an odd number of edges: ${G.name(eu.from)} and ${G.name(eu.to)}. The walk must start at one and end at the other.`, walk));
    } else {
      const why = eu.why === 'pieces' ? 'The edges are in separate pieces, so no single walk reaches them all.'
        : `${plural(eu.odd.length, 'point has', 'points have')} an odd number of edges. A walk enters and leaves a point in pairs, so only its two ends may be odd. This is Euler's answer to the bridges of Königsberg, asked of this picture.`;
      box.append(fact('One walk over every edge: no', why, ...(eu.odd.length ? [show('Show the odd points', { nodes: new Set(eu.odd), edges: new Set() })] : [])));
    }
    return box;
  }

  return { read, body, stop, destroy() { stop(true); if (typeof off === 'function') off(); } };
}
