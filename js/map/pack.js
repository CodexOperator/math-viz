// js/map/pack.js — children packed tightly inside their parent, like the flower of life or racked balls. Pure maths, no DOM.
//
// Every packing is in units of the child's radius (a child is a circle of radius 1) and is centred on the origin.
// Children are listed from the middle outwards, so the caller puts its most important child first.
//
//   hexPack(n, { overlap })    n equal circles on a hexagonal lattice. Neighbours sit 2 * (1 - overlap) apart, so with
//                              overlap > 0 they overlap slightly and the group reads as one body. Three lattice centres
//                              are tried (on a circle, in the gap between three, between two) and the tightest is kept:
//                              7 gives the flower (1 + 6), 3 and 6 a racked triangle, 2 and 4 a row and a diamond.
//       -> { pts: [{ x, y }], R, centre }   R is the radius of the smallest circle about the origin that holds them all
//   hcpPack(n, { overlap })    the same in space: hexagonal layers stacked ABAB (hexagonal close packing), nearest first.
//       -> { pts: [{ x, y, z }], R }
//   ringPack(n, gap)           a wheel: one hub and n - 1 equal circles round it, `gap` apart (0: touching). The hub
//                              fills the hole less the gap, so it is the largest circle when n - 1 > 6.
//       -> { pts: [{ x, y, r }], R }        r in the same units (the ring circles have r = 1)
//   stripPack(n, perRow)       rows of a hexagonal lattice filled bottom to top, left to right: for children that are a
//                              ladder (levels), packed like racked balls but still in order
//       -> { pts: [{ x, y }], R }
//   hug(kids, R)               the radius of the outline that hugs circles [{ x, y, r }] about the origin, never less than R
//   SPACING(overlap)           the distance between neighbours
const TAU = 2 * Math.PI;
const EPS = 1e-9;
export const SPACING = (overlap = 0.06) => 2 * (1 - overlap);

// Top first, then clockwise on screen (y down): a steady, readable order for children at the same distance.
const turn = (p) => { const a = Math.atan2(p.x, -p.y); return a < -EPS ? a + TAU : a; };
const byDistance = (a, b) => (Math.abs(a.d - b.d) > 1e-7 ? a.d - b.d : (a.z || 0) !== (b.z || 0) ? (a.z || 0) - (b.z || 0) : turn(a) - turn(b));

// Move a chosen group so the smallest circle (or ball) that holds it is centred on the origin, and list it again from
// the middle outwards. A group that is not a full ring (five of the flower's seven, say) would otherwise sit off-centre.
function middle(pts) {
  let cx = 0; let cy = 0; let cz = 0;
  for (const p of pts) { cx += p.x; cy += p.y; cz += p.z || 0; }
  cx /= pts.length; cy /= pts.length; cz /= pts.length;
  for (let k = 1; k <= 400; k++) {
    let far = pts[0]; let fd = -1;
    for (const p of pts) { const d = Math.hypot(p.x - cx, p.y - cy, (p.z || 0) - cz); if (d > fd + 1e-12) { fd = d; far = p; } }
    cx += (far.x - cx) / (k + 1); cy += (far.y - cy) / (k + 1); cz += ((far.z || 0) - cz) / (k + 1);
  }
  // The walk above only comes close. The points that touch the circle decide it: when their own middle does at least
  // as well, take that (for a symmetric group it is the exact centre).
  const far = (x, y, z) => { let m = 0; for (const p of pts) m = Math.max(m, Math.hypot(p.x - x, p.y - y, (p.z || 0) - z)); return m; };
  const r0 = far(cx, cy, cz);
  const touch = pts.filter((p) => Math.hypot(p.x - cx, p.y - cy, (p.z || 0) - cz) > r0 - 0.02);
  let mx = 0; let my = 0; let mz = 0;
  for (const p of touch) { mx += p.x / touch.length; my += p.y / touch.length; mz += (p.z || 0) / touch.length; }
  if (far(mx, my, mz) <= r0 + 1e-9) { cx = mx; cy = my; cz = mz; }
  const snap = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
  return { x: snap(cx), y: snap(cy), z: snap(cz) };
}
function recentre(pts) {
  if (!pts.length) return { pts, R: 0 };
  const c = middle(pts);
  const out = pts.map((p) => { const q = { x: p.x - c.x, y: p.y - c.y }; if (p.z !== undefined) q.z = p.z - c.z; q.d = Math.hypot(q.x, q.y, q.z || 0); return q; }).sort(byDistance);
  const R = out[out.length - 1].d + 1;
  for (const q of out) delete q.d;
  return { pts: out, R };
}

const hexCache = new Map();
export function hexPack(n, { overlap = 0.06 } = {}) {
  n = Math.max(0, Math.floor(n));
  const key = `${n}|${overlap}`;
  if (hexCache.has(key)) return hexCache.get(key);
  const s = SPACING(overlap);
  const span = Math.ceil(Math.sqrt(n)) + 3;
  let best = null;
  for (const [centre, ox, oy] of [['ball', 0, 0], ['pair', s / 2, 0], ['gap', s / 2, (s * Math.sqrt(3)) / 6]]) {
    const all = [];
    for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
      const x = s * (i + j / 2) - ox;
      const y = (s * j * Math.sqrt(3)) / 2 - oy;
      all.push({ x, y, d: Math.hypot(x, y) });
    }
    all.sort(byDistance);
    const got = recentre(all.slice(0, n).map((p) => ({ x: p.x, y: p.y })));
    if (!best || got.R < best.R - 1e-7) best = { pts: got.pts, R: got.R, centre };
  }
  hexCache.set(key, best);
  return best;
}

const hcpCache = new Map();
export function hcpPack(n, { overlap = 0.06 } = {}) {
  n = Math.max(0, Math.floor(n));
  const key = `${n}|${overlap}`;
  if (hcpCache.has(key)) return hcpCache.get(key);
  const s = SPACING(overlap);
  const span = Math.ceil(Math.cbrt(n)) + 3;
  const lift = s * Math.sqrt(2 / 3);
  const all = [];
  for (let k = -span; k <= span; k++) {
    const odd = ((k % 2) + 2) % 2;
    for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
      const x = s * (i + j / 2) + (odd ? s / 2 : 0);
      const y = (s * j * Math.sqrt(3)) / 2 + (odd ? (s * Math.sqrt(3)) / 6 : 0);
      const z = k * lift;
      all.push({ x, y, z, d: Math.hypot(x, y, z) });
    }
  }
  all.sort(byDistance);
  const out = recentre(all.slice(0, n).map((p) => ({ x: p.x, y: p.y, z: p.z })));
  hcpCache.set(key, out);
  return out;
}

export function ringPack(n, gap = 0) {
  n = Math.max(0, Math.floor(n));
  if (n === 0) return { pts: [], R: 0 };
  if (n === 1) return { pts: [{ x: 0, y: 0, r: 1 }], R: 1 };
  const m = n - 1;
  const ring = m === 1 ? 2 + gap : Math.max(2 + gap, (1 + gap / 2) / Math.sin(Math.PI / m));
  const pts = [{ x: 0, y: 0, r: Math.max(1, ring - 1 - gap) }];
  for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + (i * TAU) / m; pts.push({ x: ring * Math.cos(a), y: ring * Math.sin(a), r: 1 }); }
  return { pts, R: ring + 1 };
}

// Rows of a hexagonal lattice, filled from the bottom row up and left to right: perRow, perRow - 1, perRow, ...
// Children keep their order as a ladder (the first at the bottom left), yet sit as tightly as racked balls.
export function stripPack(n, perRow = 4, { overlap = 0.06 } = {}) {
  n = Math.max(0, Math.floor(n));
  perRow = Math.max(2, Math.floor(perRow));
  const s = SPACING(overlap);
  const pts = [];
  for (let row = 0; pts.length < n; row++) {
    const len = row % 2 ? perRow - 1 : perRow;
    for (let i = 0; i < len && pts.length < n; i++) pts.push({ x: s * (i - (len - 1) / 2), y: (-row * s * Math.sqrt(3)) / 2 });
  }
  if (!n) return { pts, R: 0 };
  // Centre the smallest circle that holds them, without changing the order.
  const c = middle(pts);
  const out = pts.map((q) => ({ x: q.x - c.x, y: q.y - c.y }));
  return { pts: out, R: Math.max(...out.map((q) => Math.hypot(q.x, q.y))) + 1 };
}

export function hug(kids, R = 0) {
  let out = R;
  for (const k of kids) { const d = Math.hypot(k.x, k.y, k.z || 0) + k.r; if (d > out) out = d; }
  return out;
}
