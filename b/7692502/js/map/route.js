// js/map/route.js — a line that would pass through a node bends once around it instead. Pure maths, no DOM.
//
//   (both take two more optional arguments: obstacles to leave out, the line's own two ends)
//   hits(a, b, c, obstacles, gap)      the obstacles the quadratic from a to b with control point c passes within `gap`
//                                      of, worst first. a, b, c are points; an obstacle is a circle { x, y, r }.
//       -> [{ o, t, depth }]           t is where on the curve, depth how far inside the gap it goes
//   routeAround(a, b, c, obstacles, gap)   a new control point, so the curve passes the worst obstacle at exactly `gap`
//                                      from its border, on the nearer side, and then clears every obstacle. The other
//                                      side is tried next. null when neither works (the caller lets the line pass behind).
//       -> { x, y } | null             the control point (the same c when nothing was in the way)
const N = 14;
const at = (a, b, c, t) => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; };

export function hits(a, b, c, obstacles, gap = 4, skipA = null, skipB = null) {
  const out = [];
  for (const o of obstacles) {
    if (o === skipA || o === skipB) continue;
    const reach = o.r + gap;
    // Cheap reject: the curve lies inside the triangle a, c, b.
    if (Math.min(a.x, b.x, c.x) > o.x + reach || Math.max(a.x, b.x, c.x) < o.x - reach || Math.min(a.y, b.y, c.y) > o.y + reach || Math.max(a.y, b.y, c.y) < o.y - reach) continue;
    let best = Infinity;
    let bt = 0;
    for (let i = 1; i < N; i++) { const t = i / N; const p = at(a, b, c, t); const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < best) { best = d; bt = t; } }
    // Refine between the neighbours of the closest sample.
    let lo = Math.max(0, bt - 1 / N);
    let hi = Math.min(1, bt + 1 / N);
    for (let k = 0; k < 12; k++) {
      const m1 = lo + (hi - lo) / 3;
      const m2 = hi - (hi - lo) / 3;
      const p1 = at(a, b, c, m1);
      const p2 = at(a, b, c, m2);
      if (Math.hypot(p1.x - o.x, p1.y - o.y) < Math.hypot(p2.x - o.x, p2.y - o.y)) hi = m2; else lo = m1;
    }
    const t = (lo + hi) / 2;
    const p = at(a, b, c, t);
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d < reach - 1e-6) out.push({ o, t, depth: reach - d });
  }
  return out.sort((x, y) => y.depth - x.depth);
}

export function routeAround(a, b, c, obstacles, gap = 4, skipA = null, skipB = null) {
  const first = hits(a, b, c, obstacles, gap, skipA, skipB);
  if (!first.length) return c;
  const { o } = first[0];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.min(0.8, Math.max(0.2, ((o.x - a.x) * dx + (o.y - a.y) * dy) / len2));
  const len = Math.sqrt(len2);
  const nx = -dy / len;
  const ny = dx / len;
  // Which side is the curve already on? Try that side first: the smaller detour.
  const p = at(a, b, c, first[0].t);
  const side = (p.x - o.x) * nx + (p.y - o.y) * ny >= 0 ? 1 : -1;
  for (const s of [side, -side]) {
    const wx = o.x + nx * s * (o.r + gap + 0.5);
    const wy = o.y + ny * s * (o.r + gap + 0.5);
    const u = 1 - t;
    const k = { x: (wx - u * u * a.x - t * t * b.x) / (2 * u * t), y: (wy - u * u * a.y - t * t * b.y) / (2 * u * t) };
    // A bend sharper than the line is long is worse than passing behind.
    if (Math.hypot(k.x - (a.x + b.x) / 2, k.y - (a.y + b.y) / 2) > 0.75 * len) continue;
    if (!hits(a, b, k, obstacles, gap * 0.5, skipA, skipB).length) return k;
  }
  return null;
}
