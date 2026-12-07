// js/map/edges.js — lines between shapes: where a curved edge leaves one shape and meets the next. Pure maths, no DOM.
//
// A shape is a rounded box { x, y, hw, hh, r }: centre, half width, half height, corner radius. A tile, a stadium and
// a circle are the same thing with different numbers. Any units, as long as both shapes use the same ones.
//
//   sdf(x, y, shape)                 signed distance from a point to the shape's border (negative inside)
//   edgeGeom(a, b, bend, flip, tip)  the quadratic curve from a to b. It starts on a's border and stops `tip` short of
//                                    b's border, so an arrowhead of that reach ends exactly on it.
//       -> { d, p, q, t0, t1, at(t), mx, my }   d is an SVG path; p and q are its ends; at(t) is the untrimmed curve
//   labelSpot(geom, shapes, room)    a point on the trimmed curve for a label of half-size `room`: the candidate that is
//                                    furthest from every shape, pushed sideways when even that one is too close
//       -> { x, y, c }               c is the clearance it ended with
export const sdf = (x, y, c) => {
  const qx = Math.abs(x - c.x) - (c.hw - c.r);
  const qy = Math.abs(y - c.y) - (c.hh - c.r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c.r;
};

const r1 = (v) => Math.round(v * 10) / 10;

export function edgeGeom(a, b, bend = 0.13, flip = false, tip = 6) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const off = bend * d * (flip ? -1 : 1);
  const cx = (a.x + b.x) / 2 - (dy / d) * off;
  const cy = (a.y + b.y) / 2 + (dx / d) * off;
  const at = (t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y }; };
  const cross = (shape, gap, inside, outside) => {
    let lo = inside;
    let hi = outside;
    for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; const p = at(m); if (sdf(p.x, p.y, shape) < gap) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const t0 = cross(a, 1, 0, 0.5);
  const t1 = Math.max(t0 + 0.001, cross(b, tip + 0.5, 1, 0.5));
  const p = at(t0);
  const q = at(t1);
  const kx = (1 - t0) * (1 - t1) * a.x + (t0 * (1 - t1) + t1 * (1 - t0)) * cx + t0 * t1 * b.x;
  const ky = (1 - t0) * (1 - t1) * a.y + (t0 * (1 - t1) + t1 * (1 - t0)) * cy + t0 * t1 * b.y;
  const m = at((t0 + t1) / 2);
  return { d: `M${r1(p.x)} ${r1(p.y)}Q${r1(kx)} ${r1(ky)} ${r1(q.x)} ${r1(q.y)}`, mx: m.x, my: m.y, p, q, t0, t1, at };
}

const SPOTS = [0.5, 0.38, 0.62, 0.27, 0.73];
const SIDES = [0, 1, -1, 2, -2];
export function labelSpot(geom, shapes, room = 16) {
  const clear = (x, y) => { let m = Infinity; for (const s of shapes) { const v = sdf(x, y, s); if (v < m) m = v; } return m; };
  let best = null;
  // First along the line; then one and two label-heights to either side of it.
  for (const side of SIDES) {
    for (const f of SPOTS) {
      const t = geom.t0 + (geom.t1 - geom.t0) * f;
      const p = geom.at(t);
      if (side) {
        const a = geom.at(t - 0.01);
        const b = geom.at(t + 0.01);
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        p.x += (-(b.y - a.y) / len) * side * (room + 6);
        p.y += ((b.x - a.x) / len) * side * (room + 6);
      }
      const c = clear(p.x, p.y);
      if (c >= room) return { x: p.x, y: p.y, c };
      if (!best || c > best.c) best = { x: p.x, y: p.y, c };
    }
  }
  return best;
}
