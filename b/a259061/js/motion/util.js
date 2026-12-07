// js/motion/util.js — small pure helpers for the scenes: time ramps and complex numbers as [re, im] pairs.
// No DOM. Importable from Node.

export const TAU = 2 * Math.PI;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const clamp01 = (x) => clamp(x, 0, 1);
export const lerp = (a, b, u) => a + (b - a) * u;
// 0 before a, 1 after b, a straight ramp between.
export const ramp = (t, a, b) => (b === a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)));
// Smooth start and stop.
export const ease = (u) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
export const seg = (t, a, b) => ease(ramp(t, a, b));
// 0 → 1 → 0 across [a, b] (a short flash around a beat).
export const pulse = (t, a, b) => Math.sin(Math.PI * ramp(t, a, b));

// ---- complex numbers as [re, im]
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const scl = (a, k) => [a[0] * k, a[1] * k];
export const conj = (a) => [a[0], -a[1]];
export const abs = (a) => Math.hypot(a[0], a[1]);
export const arg = (a) => Math.atan2(a[1], a[0]);
export const polar = (r, th) => [r * Math.cos(th), r * Math.sin(th)];
export const cexp = (a) => polar(Math.exp(a[0]), a[1]);
export const clog = (a) => [Math.log(abs(a)), arg(a)];
export const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
export const cpow = (a, n) => polar(Math.pow(abs(a), n), arg(a) * n);
// The angle in (−π, π].
export const wrapPi = (th) => { let x = th % TAU; if (x > Math.PI) x -= TAU; if (x <= -Math.PI) x += TAU; return x; };

// Points along a parametrized curve: f(u) for u in [a, b].
export function sample(f, a, b, n) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(f(a + ((b - a) * i) / n));
  return out;
}
// Running sums of a list of steps, starting at `from`: [from, from + s0, from + s0 + s1, ...].
export function walk(steps, from = [0, 0]) {
  const out = [from];
  let at = from;
  for (const s of steps) { at = add(at, s); out.push(at); }
  return out;
}
// The part of a polyline up to fraction u of its vertices (the last piece is cut to length).
export function upTo(pts, u) {
  if (pts.length < 2) return pts.slice();
  const x = clamp01(u) * (pts.length - 1);
  const i = Math.floor(x);
  const out = pts.slice(0, i + 1);
  if (i < pts.length - 1 && x > i) out.push(mix(pts[i], pts[i + 1], x - i));
  return out;
}
// 2.5 -> "2.5", 2 -> "2", −0.333 -> "−0.33".
export function num(x, d = 2) {
  if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '?';
  const v = Number(x.toFixed(d));
  return String(Object.is(v, -0) ? 0 : v).replace('-', '−');
}
export function cnum(z, d = 2) {
  const a = Number(z[0].toFixed(d));
  const b = Number(z[1].toFixed(d));
  if (b === 0) return num(a, d);
  const im = `${Math.abs(b) === 1 ? '' : num(Math.abs(b), d)}i`;
  if (a === 0) return `${b < 0 ? '−' : ''}${im}`;
  return `${num(a, d)} ${b < 0 ? '−' : '+'} ${im}`;
}
// A multiple of π as text: 1.5708 -> "π/2".
export function piNum(x) {
  if (Math.abs(x) < 1e-9) return '0';
  for (const q of [1, 2, 3, 4, 6]) {
    const p = (x / Math.PI) * q;
    if (Math.abs(p - Math.round(p)) < 1e-6) {
      const n = Math.round(p);
      const top = `${n < 0 ? '−' : ''}${Math.abs(n) === 1 ? '' : Math.abs(n)}π`;
      return q === 1 ? top : `${top}/${q}`;
    }
  }
  return num(x);
}

// Keep the last few results of a costly function of the scene numbers (scenes call it once per frame).
const MEMO = new Map();
export function memo(tag, p, fn) {
  const key = `${tag}|${JSON.stringify(p)}`;
  if (MEMO.has(key)) return MEMO.get(key);
  const v = fn();
  if (MEMO.size > 80) MEMO.delete(MEMO.keys().next().value);
  MEMO.set(key, v);
  return v;
}

// A square frame { c, r } that holds every point, with some margin.
export function fit(points, pad = 1.25, minR = 0.3) {
  const xs = points.map((z) => z[0]), ys = points.map((z) => z[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { c: [(x0 + x1) / 2, (y0 + y1) / 2], r: Math.max(((x1 - x0) / 2) * pad, ((y1 - y0) / 2) * pad, minR) };
}
