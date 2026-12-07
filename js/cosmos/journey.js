// js/cosmos/journey.js — the continuous zoom: which bodies to dive through, and where the eye is on the way. Pure.
//
// A journey is an endless list of stops. For each stop the eye dives from the whole plan down the chain of bodies
// that hold the stop, then on into the stop itself, where the whole plan appears again, small. When that inner plan
// fills the view exactly as the outer one did at the start, the two are swapped and the dive goes on. So the zoom
// only ever travels inward, and it loops without a seam.
//
//   TRAJECTORIES                    [{ id, label, note }]   plus one 'thread.<id>' per thread, added by trajectories()
//   trajectories(threads)           the full list for a select
//   makeStops(graph, id, rnd?)      -> next() -> node index      the endless list of stops for one trajectory
//   segments(chain, poseOf, first, stopRadius, homeRadius, homeD) -> [{ c0, d0, c1, d1, len, node, inner, scale }]
//   poseAt(seg, u)                  -> { c: [x, y, z], d }        log-distance linear, the centre moving evenly on screen
//   INNER                           the inner plan is this fraction of the stop's radius, over the home radius
import { chainOf } from './graph.js';

export const INNER = 0.3;

export const TRAJECTORIES = Object.freeze([
  { id: 'branch', label: 'Straight down one branch', note: 'Always into the largest body, a new branch each time round.' },
  { id: 'families', label: 'Family by family', note: 'Every form of the Algebra Map, one family after another.' },
  { id: 'random', label: 'A random walk along links', note: 'From each stop to one it is linked to.' },
]);

export function trajectories(threads = []) {
  return [...TRAJECTORIES, ...threads.map((t) => ({ id: `thread.${t.id}`, label: `Follow the thread “${t.name}”`, note: 'Stop to stop along one thread of the Algebra Map.' }))];
}

export function makeStops(graph, id, rnd = Math.random) {
  const N = graph.nodes;
  const leaves = N.filter((n) => !n.children.length && n.i > 0).map((n) => n.i);
  if (!leaves.length) return () => 0;
  if (id === 'families') {
    const list = N.filter((n) => n.src === 'alg' && !n.children.length).map((n) => n.i);
    let k = -1;
    return () => (list.length ? list[(k = (k + 1) % list.length)] : leaves[0]);
  }
  if (id && id.startsWith('thread.')) {
    const th = id.slice(7);
    const list = [];
    for (const e of graph.edges) if (e.thread === th) { if (list[list.length - 1] !== e.a) list.push(e.a); list.push(e.b); }
    let k = -1;
    return () => (list.length ? list[(k = (k + 1) % list.length)] : leaves[0]);
  }
  if (id === 'random') {
    let cur = -1;
    return () => {
      const nb = cur >= 0 ? graph.neighbours(cur) : [];
      cur = nb.length && rnd() > 0.12 ? nb[Math.floor(rnd() * nb.length)].j : leaves[Math.floor(rnd() * leaves.length)];
      return cur;
    };
  }
  // 'branch': from the root take the k-th body (heaviest first), then always the heaviest child, down to a leaf
  const tops = N[0].children.slice().sort((a, b) => N[b].weight - N[a].weight || a - b);
  let k = -1;
  let turnAt = 0;
  return () => {
    k = (k + 1) % tops.length;
    if (k === 0) turnAt++;
    let i = tops[k];
    let depth = 0;
    while (N[i].children.length) {
      const kids = N[i].children.slice().sort((a, b) => N[b].weight - N[a].weight || a - b);
      i = kids[depth === 0 ? 0 : (turnAt - 1) % kids.length];       // each time round, a different child at the fine levels
      depth++;
    }
    return i;
  };
}

// chain: node indices from below the root down to the stop. poseOf(i) -> { c: [x, y, z], d } the view that frames
// body i. first: { c, d } the view the dive starts from. homeD: the distance that frames the whole plan. Returns the legs of the dive, the last one into the inner plan.
export function segments(chain, poseOf, first, stopRadius, homeRadius, homeD) {
  const poses = [{ c: first.c, d: first.d, node: 0 }];
  for (const i of chain) poses.push({ ...poseOf(i), node: i });
  const last = poses[poses.length - 1];
  const s = (INNER * stopRadius) / homeRadius;
  poses.push({ c: last.c, d: homeD * s, node: last.node, inner: true, scale: s });
  const segs = [];
  for (let k = 0; k + 1 < poses.length; k++) {
    const a = poses[k];
    const b = poses[k + 1];
    const side = Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]) / Math.max(a.d, 1e-9);
    const len = Math.max(0.35, Math.abs(Math.log(a.d / b.d)) + 0.6 * side);
    segs.push({ c0: a.c, d0: a.d, c1: b.c, d1: b.d, len, node: b.node, inner: !!b.inner, scale: b.scale || 1 });
  }
  return segs;
}

export function poseAt(seg, u) {
  const t = Math.min(1, Math.max(0, u));
  const rho = seg.d1 / seg.d0;
  const d = seg.d0 * Math.pow(rho, t);
  const w = Math.abs(1 - rho) < 1e-4 ? t : (1 - Math.pow(rho, t)) / (1 - rho);
  return { d, c: [seg.c0[0] + (seg.c1[0] - seg.c0[0]) * w, seg.c0[1] + (seg.c1[1] - seg.c0[1]) * w, seg.c0[2] + (seg.c1[2] - seg.c0[2]) * w] };
}

export { chainOf };
