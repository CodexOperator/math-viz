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

// ---- curves with a chosen control point, for bundles and routed lines
//   ctrlOf(a, b, bend)                    the control point of the usual bowed curve from a to b (bend may be negative)
//   curveGeom(a, b, c, tipA, tipB)        the quadratic from a's centre to b's centre with control point c, trimmed so it
//                                         starts tipA short of a's border and stops tipB short of b's (0 = on the border)
//       -> { d, p, q, k, t0, t1, at(t), mx, my, ok }   k is the trimmed control point; ok is false when the two shapes
//                                         overlap so much that no line fits between them
//   headD(tip, from, len, half)           an arrowhead as a closed path: its point at `tip`, pointing away from `from`
//   lerpShape(a, b, t)                    the shape part-way from a to b (used while a group opens: a line's end slides
//                                         from the group's border to the border of the thing inside it)
export function ctrlOf(a, b, bend = 0.13) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { x: (a.x + b.x) / 2 - dy * bend, y: (a.y + b.y) / 2 + dx * bend };
}

export function curveGeom(a, b, c, tipA = 0, tipB = 0) {
  const at = (t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; };
  const cross = (shape, gap, inside, outside) => {
    let lo = inside;
    let hi = outside;
    for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; const p = at(m); if (sdf(p.x, p.y, shape) < gap) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  // Two circles (every node of the map engine is one): the same search with plain numbers, no objects made on the way.
  const round = (shape, gap, inside) => {
    const R = shape.r + gap;
    const R2 = R * R;
    let lo = inside;
    let hi = 0.5;
    for (let k = 0; k < 22; k++) {
      const m = (lo + hi) / 2;
      const u = 1 - m;
      const ex = u * u * a.x + 2 * u * m * c.x + m * m * b.x - shape.x;
      const ey = u * u * a.y + 2 * u * m * c.y + m * m * b.y - shape.y;
      if (ex * ex + ey * ey < R2) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  };
  const circles = a.hw === a.r && a.hh === a.r && b.hw === b.r && b.hh === b.r;
  const mid = at(0.5);
  const ok = sdf(mid.x, mid.y, a) > tipA && sdf(mid.x, mid.y, b) > tipB;
  const t0 = circles ? round(a, tipA, 0) : cross(a, tipA, 0, 0.5);
  const t1 = Math.max(t0 + 0.001, circles ? round(b, tipB, 1) : cross(b, tipB, 1, 0.5));
  const p = at(t0);
  const q = at(t1);
  const k = {
    x: (1 - t0) * (1 - t1) * a.x + (t0 * (1 - t1) + t1 * (1 - t0)) * c.x + t0 * t1 * b.x,
    y: (1 - t0) * (1 - t1) * a.y + (t0 * (1 - t1) + t1 * (1 - t0)) * c.y + t0 * t1 * b.y,
  };
  const m = at((t0 + t1) / 2);
  return { d: `M${r1(p.x)} ${r1(p.y)}Q${r1(k.x)} ${r1(k.y)} ${r1(q.x)} ${r1(q.y)}`, mx: m.x, my: m.y, p, q, k, t0, t1, at, ok };
}

export function headD(tip, from, len = 8, half = 0.42) {
  const dx = tip.x - from.x;
  const dy = tip.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const bx = tip.x - ux * len;
  const by = tip.y - uy * len;
  const w = len * half;
  return `M${r1(tip.x)} ${r1(tip.y)}L${r1(bx - uy * w)} ${r1(by + ux * w)}L${r1(bx + uy * w)} ${r1(by - ux * w)}Z`;
}

export function lerpShape(a, b, t, out = {}) {
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  out.hw = a.hw + (b.hw - a.hw) * t;
  out.hh = a.hh + (b.hh - a.hh) * t;
  out.r = a.r + (b.r - a.r) * t;
  return out;
}
