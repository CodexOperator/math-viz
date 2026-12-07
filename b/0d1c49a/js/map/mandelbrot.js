// js/map/mandelbrot.js — the geometry of the Mandelbrot set, as far as a map needs it. Pure maths, no DOM.
//
// Coordinates are the plane of c, with y up. A "bulb" is a circle { x, y, r, root, p, q }:
//   x, y, r   centre and radius
//   root      the angle (radians, y up) from the centre to the point where the bulb hangs on its parent
//   p, q      its internal angle p/q on the parent
//
//   cardioid(t)              the main cardioid, c(t) = e^{it}/2 - e^{2it}/4
//   inCardioid(x, y)         is the point inside the main cardioid?
//   cardioidBulb(p, q)       the bulb of internal angle p/q on the cardioid: tangent at t = 2*pi*p/q,
//                            radius sin(pi*p/q)/q^2 (exact for 1/2: centre -1, radius 1/4)
//   subBulb(parent, p, q)    the bulb of internal angle p/q on a bulb: tangent at root + 2*pi*p/q, radius parent.r/q^2
//   fractions(n)             the first n fractions p/q in lowest terms, largest bulb first: 1/2, 1/3, 2/3, 1/4, 3/4, 2/5, ...
//   walkBulbs(visit, maxQ)   every bulb of the cardioid and, while visit(bulb, depth) returns true, its own bulbs
//   arrange(groups, inside)  a map on the set: `inside` items in the cardioid, each group on one of the largest bulbs
//                            (larger groups on larger bulbs), each group's items on that bulb's own bulbs
//   escapeTime(x, y, max)    iterations before |z| > 2, or max for a point that stays
//   period(x, y)             the period of the attracting cycle of z -> z^2 + c, or 0 when there is none to be found
export const TAU = 2 * Math.PI;

export const cardioid = (t) => ({ x: Math.cos(t) / 2 - Math.cos(2 * t) / 4, y: Math.sin(t) / 2 - Math.sin(2 * t) / 4 });

export function inCardioid(x, y) {
  const q = (x - 0.25) * (x - 0.25) + y * y;
  return q * (q + (x - 0.25)) < 0.25 * y * y;
}

export function cardioidBulb(p, q) {
  const t = (TAU * p) / q;
  const a = cardioid(t);
  // The outward normal of the cardioid at t points along e^{it} - e^{2it}.
  let nx = Math.cos(t) - Math.cos(2 * t);
  let ny = Math.sin(t) - Math.sin(2 * t);
  const m = Math.hypot(nx, ny) || 1;
  nx /= m;
  ny /= m;
  const r = Math.sin((Math.PI * p) / q) / (q * q);
  return { x: a.x + r * nx, y: a.y + r * ny, r, root: Math.atan2(-ny, -nx), p, q };
}

export function subBulb(parent, p, q) {
  const a = parent.root + (TAU * p) / q;
  const r = parent.r / (q * q);
  return { x: parent.x + (parent.r + r) * Math.cos(a), y: parent.y + (parent.r + r) * Math.sin(a), r, root: a + Math.PI, p, q };
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const FRACTIONS = [];
let nextQ = 2;
export function fractions(n) {
  for (; FRACTIONS.length < n; nextQ++) {
    const q = nextQ;
    const row = [];
    for (let p = 1; p < q; p++) if (gcd(p, q) === 1) row.push({ p, q });
    row.sort((a, b) => Math.abs(2 * a.p - q) - Math.abs(2 * b.p - q) || a.p - b.p);
    FRACTIONS.push(...row);
  }
  return FRACTIONS.slice(0, n);
}

export function walkBulbs(visit, maxQ = 8) {
  const rec = (parent, depth) => {
    for (let q = 2; q <= maxQ; q++) {
      for (let p = 1; p < q; p++) {
        if (gcd(p, q) !== 1) continue;
        const b = parent ? subBulb(parent, p, q) : cardioidBulb(p, q);
        if (visit(b, depth)) rec(b, depth + 1);
      }
    }
  };
  rec(null, 0);
}

// groups: [{ id, items: [id, ...] }], inside: { id, items }. Returns { family: Map(id -> bulb), item: Map(id -> bulb) }.
// The inside family gets a nominal circle (for fitting a view) and inside: true.
export const BIG_BULBS = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5]];
export function arrange(groups, inside) {
  const family = new Map();
  const item = new Map();
  const C = { x: -0.15, y: 0, r: 0.5, root: 0, inside: true };
  if (inside) {
    family.set(inside.id, C);
    const ring = inside.items.slice(1);
    if (inside.items[0] != null) item.set(inside.items[0], { x: C.x, y: C.y, r: 0.088, root: 0 });
    ring.forEach((id, i) => {
      const a = Math.PI / ring.length + (i * TAU) / ring.length;
      item.set(id, { x: C.x + 0.245 * Math.cos(a), y: C.y + 0.245 * Math.sin(a), r: Math.min(0.074, (0.245 * Math.PI) / ring.length - 0.012), root: a + Math.PI });
    });
  }
  const order = groups.map((g, i) => ({ g, i })).sort((a, b) => b.g.items.length - a.g.items.length || a.i - b.i).slice(0, BIG_BULBS.length);
  order.forEach(({ g }, k) => {
    const b = cardioidBulb(BIG_BULBS[k][0], BIG_BULBS[k][1]);
    family.set(g.id, b);
    const fr = fractions(g.items.length);
    g.items.forEach((id, i) => item.set(id, subBulb(b, fr[i].p, fr[i].q)));
  });
  return { family, item };
}

export function escapeTime(x, y, max = 200) {
  if (inCardioid(x, y) || (x + 1) * (x + 1) + y * y < 0.0625) return max;
  let zx = 0;
  let zy = 0;
  for (let i = 0; i < max; i++) {
    const xx = zx * zx;
    const yy = zy * zy;
    if (xx + yy > 4) return i;
    zy = 2 * zx * zy + y;
    zx = xx - yy + x;
  }
  return max;
}

export function period(x, y, warm = 20000, maxP = 400, tol = 1e-9) {
  let zx = 0;
  let zy = 0;
  for (let i = 0; i < warm; i++) {
    const t = zx * zx - zy * zy + x;
    zy = 2 * zx * zy + y;
    zx = t;
    if (zx * zx + zy * zy > 4) return 0;
  }
  const ax = zx;
  const ay = zy;
  for (let n = 1; n <= maxP; n++) {
    const t = zx * zx - zy * zy + x;
    zy = 2 * zx * zy + y;
    zx = t;
    if (Math.abs(zx - ax) < tol && Math.abs(zy - ay) < tol) return n;
  }
  return 0;
}
