// js/cosmos/layout.js — where every body of "Inside the Map" sits. Pure maths, no DOM.
//
// The plan, coarse to fine:
//   - The Mandelbrot set is the ground plan (x, y; geometry from js/map/mandelbrot.js). The course's ideas fill the
//     main cardioid. The Algebra Map is the big disc at internal angle 1/2. Each field of the Wider Map sits on a
//     bulb of the cardioid at an internal angle p/q, larger fields on larger bulbs. The ideas past the course hang
//     as a sub-bulb on Analytic number theory.
//   - Depth (z) is the level of detail: smaller bulbs lie deeper, so the plan reads as a landscape.
//   - Inside a body its children are packed tightly: the first level in flat hexagonal shells (the "flower of
//     life": one, then six round it, then twelve), deeper levels in close-packed shells in space (one, then twelve).
//     Every child lies wholly inside its parent.
//   - Bulbs smaller than MIN_BULB are drawn at MIN_BULB so they can be read. That is the one place the plan leaves
//     the true set.
//
//   layout(graph) -> { pos: Float32Array(3n), rad: Float32Array(n), home: { x, y, z, r }, bulbs: Map(key -> { p, q }) }
//   hexShells(n)  -> [[x, y]]            the first n points of the hexagonal lattice, nearest first, spacing 2
//   fccShells(n)  -> [[x, y, z]]         the first n points of the close-packed lattice, nearest first, spacing 2
//   turn(lay, valsA, valsB, a, b, out)   the 5D turn: (x, y, z, A, B) rotated by angle a in the x-A plane and b in
//                                        the y-B plane, then dropped back to 3D. a = b = 0 gives the plan itself;
//                                        a quarter turn puts the meaning axis where x (or y) was.
//   dust(count, seed) -> Float32Array(3 * count)   fine points on the outline of the true set, for scale
import { cardioid, cardioidBulb, subBulb, fractions, walkBulbs, TAU } from '../map/mandelbrot.js';

export const MIN_BULB = 0.026;
export const FILL = 0.9;            // children fill this much of the room their parent gives them
export const AXIS_SPAN = 1.15;      // a meaning axis runs this far either side of the centre
export const CENTRE = Object.freeze({ x: -0.45, y: 0, z: -0.3 });

const lift = (r) => -0.8 * (1 - Math.min(0.5, r) / 0.5);

const HEX = [];
export function hexShells(n) {
  if (HEX.length < n) {
    HEX.length = 0;
    const R = Math.ceil(Math.sqrt(n)) + 2;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) HEX.push([2 * i + j, j * Math.sqrt(3)]);
    HEX.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  }
  return HEX.slice(0, n);
}

const FCC = [];
export function fccShells(n) {
  if (FCC.length < n) {
    FCC.length = 0;
    const R = Math.ceil(Math.cbrt(n)) + 2;
    const s = Math.SQRT2;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) if ((i + j + k) % 2 === 0) FCC.push([i * s, j * s, k * s]);
    const d2 = (p) => p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
    FCC.sort((a, b) => d2(a) - d2(b) || a[2] - b[2] || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  }
  return FCC.slice(0, n);
}

// Unit spheres at the points pts (spacing 2) fit in a sphere of this radius.
const boundOf = (pts) => 1 + Math.sqrt(pts.reduce((m, p) => Math.max(m, p[0] * p[0] + p[1] * p[1] + (p[2] || 0) * (p[2] || 0)), 0));

export function layout(graph) {
  const n = graph.nodes.length;
  const pos = new Float32Array(3 * n);
  const rad = new Float32Array(n);
  const bulbs = new Map();
  const set = (i, x, y, z, r) => { pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z; rad[i] = r; };
  const at = (key) => graph.byKey.get(key);

  // --- the ground plan
  const ideas = at('r.ideas');
  if (ideas) set(ideas.i, -0.15, 0, 0, 0.5);
  const alg = at('r.algebra');
  if (alg) { const b = cardioidBulb(1, 2); set(alg.i, b.x, b.y, lift(b.r), b.r); bulbs.set(alg.key, { p: 1, q: 2 }); }
  const fields = graph.nodes.filter((nd) => nd.src === 'atlas' && nd.depth === 1);
  const first = ['w.complex', 'w.ant'];
  const rank = (f) => (first.indexOf(f.key) >= 0 ? first.indexOf(f.key) : 99);
  fields.sort((a, b) => rank(a) - rank(b) || b.weight - a.weight || a.i - b.i);
  const fr = fractions(fields.length + 1).slice(1);          // skip 1/2: the Algebra Map has it
  let antBulb = null;
  fields.forEach((f, k) => {
    const { p, q } = fr[k];
    const b = cardioidBulb(p, q);
    const t = (TAU * p) / q;
    const c = cardioid(t);
    const nx = (b.x - c.x) / b.r;
    const ny = (b.y - c.y) / b.r;
    const r = Math.max(b.r, MIN_BULB);
    set(f.i, c.x + r * nx, c.y + r * ny, lift(r), r);
    bulbs.set(f.key, { p, q });
    if (f.key === 'w.ant') antBulb = { x: c.x + r * nx, y: c.y + r * ny, r, root: b.root };
  });
  const rh = at('r.rh');
  if (rh) {
    const host = antBulb || { x: 0.6, y: 0, r: 0.1, root: Math.PI };
    const b = subBulb(host, 1, 2);
    const r = Math.max(b.r, MIN_BULB);
    const a = host.root + Math.PI;
    set(rh.i, host.x + (host.r + r) * Math.cos(a), host.y + (host.r + r) * Math.sin(a), lift(r) - 0.05, r);
    bulbs.set(rh.key, { p: 1, q: 2, on: 'w.ant' });
  }
  // the root holds everything: a sphere round the whole plan
  set(0, CENTRE.x, CENTRE.y, CENTRE.z, 1.75);

  // --- packing, top down. Children come after parents in graph.nodes, so one pass is enough.
  for (const nd of graph.nodes) {
    if (nd.i === 0 || !nd.children.length) continue;
    const kids = nd.children;
    const flat = nd.kind === 'realm';                        // first level: flat shells; deeper: shells in space
    const pts = flat ? hexShells(kids.length) : fccShells(kids.length);
    const R = rad[nd.i];
    // a lone child takes half the room, so the parent still reads as a body round it
    const unit = kids.length === 1 ? R * 0.5 : (R * 0.94) / boundOf(pts);
    const cx = pos[3 * nd.i];
    const cy = pos[3 * nd.i + 1];
    const cz = pos[3 * nd.i + 2];
    // larger children nearer the centre
    const order = kids.slice().sort((a, b) => graph.nodes[b].weight - graph.nodes[a].weight || a - b);
    order.forEach((c, k) => {
      const p = pts[k];
      const z = flat ? -0.18 * unit * Math.hypot(p[0], p[1]) : p[2] * unit;      // flat shells dip a little towards the rim
      set(c, cx + p[0] * unit, cy + p[1] * unit, cz + z, unit * FILL);
    });
  }
  return { pos, rad, bulbs, home: { x: CENTRE.x, y: CENTRE.y, z: CENTRE.z, r: 1.12 } };
}

// out[3i..] = the plan turned in 5D. valsA, valsB: one number in -1..1 per node (or null). a, b: angles in radians.
export function turn(lay, valsA, valsB, a, b, out) {
  const n = lay.rad.length;
  const o = out || new Float32Array(3 * n);
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const cb = Math.cos(b);
  const sb = Math.sin(b);
  for (let i = 0; i < n; i++) {
    const x = lay.pos[3 * i] - CENTRE.x;
    const y = lay.pos[3 * i + 1] - CENTRE.y;
    const A = valsA ? valsA[i] * AXIS_SPAN : 0;
    const B = valsB ? valsB[i] * AXIS_SPAN : 0;
    o[3 * i] = CENTRE.x + x * ca + A * sa;
    o[3 * i + 1] = CENTRE.y + y * cb + B * sb;
    o[3 * i + 2] = lay.pos[3 * i + 2];
  }
  return o;
}

// Fine dust on the outline of the true set: the cardioid, its bulbs and their bulbs. Deterministic.
export function dust(count = 5000, seed = 7) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const rings = [];
  walkBulbs((b, depth) => {
    if (b.r < 0.0015) return false;
    rings.push({ x: b.x, y: b.y, r: b.r, z: lift(b.r) - depth * 0.04 });
    return depth < 2;
  }, 9);
  const total = rings.reduce((t, r) => t + Math.sqrt(r.r), 0);
  const out = new Float32Array(3 * count);
  let k = 0;
  const nCard = Math.floor(count * 0.22);
  for (; k < nCard; k++) {
    const p = cardioid(rnd() * TAU);
    out[3 * k] = p.x + (rnd() - 0.5) * 0.006; out[3 * k + 1] = p.y + (rnd() - 0.5) * 0.006; out[3 * k + 2] = (rnd() - 0.5) * 0.05;
  }
  const nRing = Math.floor(count * 0.5);
  for (const r of rings) {
    const m = Math.round((nRing * Math.sqrt(r.r)) / total);
    for (let j = 0; j < m && k < nCard + nRing; j++, k++) {
      const a = rnd() * TAU;
      out[3 * k] = r.x + r.r * Math.cos(a); out[3 * k + 1] = r.y + r.r * Math.sin(a); out[3 * k + 2] = r.z + (rnd() - 0.5) * r.r * 0.3;
    }
  }
  for (; k < count; k++) {                                   // the rest: far stars round the whole plan
    const u = rnd() * 2 - 1;
    const a = rnd() * TAU;
    const R = 2.2 + 5 * rnd();
    const q = Math.sqrt(1 - u * u);
    out[3 * k] = CENTRE.x + R * q * Math.cos(a); out[3 * k + 1] = CENTRE.y + R * q * Math.sin(a); out[3 * k + 2] = CENTRE.z + R * u;
  }
  return out;
}
