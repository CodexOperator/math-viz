// js/motion/scenes/steps-lib.js — what the step pictures share: named functions, paths made of pieces, and exact-enough
// integration. Pure: no DOM. Importable from Node (tools/check-moments.mjs checks the numbers the scenes show).
//
// A preset must be plain data (it is the memo key), so functions are named: FN[name] = { f, tex }.
// A path is a list of pieces:
//   ['seg', z0, z1]            the straight segment from z0 to z1
//   ['arc', c, r, a0, a1]      the arc of the circle centre c radius r from angle a0 to a1 (a1 < a0 runs clockwise)
//   ['curve', name]            a named curve from CURVES
import { TAU, add, sub, mul, div, scl, conj, abs, arg, polar, cexp, mix } from '../util.js';

const PI = Math.PI;
const ONE = [1, 0];
const I = [0, 1];
export const csq = (z) => mul(z, z);
export const ccube = (z) => mul(z, mul(z, z));
export const csin = (z) => [Math.sin(z[0]) * Math.cosh(z[1]), Math.cos(z[0]) * Math.sinh(z[1])];
// The principal square root and the principal logarithm (cut along the negative real axis).
export const csqrt = (z) => polar(Math.sqrt(abs(z)), arg(z) / 2);
export const cLog = (z) => [Math.log(abs(z)), arg(z)];
const inv = (z) => div(ONE, z);

// ---- the integrands and maps of the course problems, by name
export const FN = {
  one: { f: () => ONE, tex: '1' },
  z: { f: (z) => z, tex: 'z' },
  conj: { f: conj, tex: 'z̄' },
  z2: { f: csq, tex: 'z²' },
  inv: { f: inv, tex: '1/z' },
  invz2: { f: (z) => inv(csq(z)), tex: '1/z²' },
  exp: { f: cexp, tex: 'e^z' },
  expOverZ: { f: (z) => div(cexp(z), z), tex: 'e^z/z' },
  zp1: { f: (z) => add(z, ONE), tex: 'z + 1' },
  z2p1: { f: (z) => add(csq(z), ONE), tex: 'z² + 1' },
  invz2p1: { f: (z) => inv(add(csq(z), ONE)), tex: '1/(z² + 1)' },
  expOverZ2p1: { f: (z) => div(cexp(z), add(csq(z), ONE)), tex: 'e^z/(z² + 1)' },
  // (z − iz²)/(z − 1)
  cif1: { f: (z) => div(sub(z, mul(I, csq(z))), sub(z, ONE)), tex: '(z − iz²)/(z − 1)' },
  // e^(2z)/(z − πi)³
  e2zCube: { f: (z) => div(cexp(scl(z, 2)), ccube(sub(z, [0, PI]))), tex: 'e^(2z)/(z − πi)³' },
  // z e^(2z − 1)
  zExp2z: { f: (z) => mul(z, cexp(sub(scl(z, 2), ONE))), tex: 'z e^(2z − 1)' },
  expOverZm1: { f: (z) => div(cexp(z), sub(z, ONE)), tex: 'e^z/(z − 1)' },
  // (z² − 2z)/(z − i)
  polyOverZmi: { f: (z) => div(sub(csq(z), scl(z, 2)), sub(z, I)), tex: '(z² − 2z)/(z − i)' },
  // e^(z² − 1)/(z − 2)³
  expSqCube: { f: (z) => div(cexp(sub(csq(z), ONE)), ccube(sub(z, [2, 0]))), tex: 'e^(z² − 1)/(z − 2)³' },
  // e^(z² + 2z + 1) − (z sin z)³
  triangle: { f: (z) => sub(cexp(csq(add(z, ONE))), ccube(mul(z, csin(z)))), tex: 'e^(z² + 2z + 1) − (z sin z)³' },
  // z e^(z²)
  zExpSq: { f: (z) => mul(z, cexp(csq(z))), tex: 'z e^(z²)' },
  // e^z + z² + 1
  expPoly: { f: (z) => add(add(cexp(z), csq(z)), ONE), tex: 'e^z + z² + 1' },
  // 1/(2√z), principal branch
  halfInvSqrt: { f: (z) => inv(scl(csqrt(z), 2)), tex: '1/(2√z)' },
  // maps of the mapping problems
  rotSlide: { f: (z) => sub(mul(I, z), [0, 2]), tex: 'iz − 2i' },
  onePlusI: { f: (z) => mul([1, 1], z), tex: '(1 + i)z' },
  z3: { f: ccube, tex: 'z³' },
  lin34: { f: (z) => add(mul([3, 4], z), [-2, 1]), tex: '(3 + 4i)z − 2 + i' },
  lin2i: { f: (z) => sub(mul([2, 1], z), [0, 2]), tex: '(2 + i)z − 2i' },
  Log: { f: cLog, tex: 'Log z' },
};
export const fnOf = (name) => { const F = FN[name]; if (!F) throw new Error(`no function "${name}"`); return F; };

// ---- named curves: at(s) and vel(s) = d/ds for s in [0, 1]
export const CURVES = {
  // γ(t) = t + it², 0 ≤ t ≤ 2
  parab2: { at: (s) => [2 * s, 4 * s * s], vel: (s) => [2, 8 * s], tex: 't + it², 0 ≤ t ≤ 2' },
  // γ(t) = t + it², 0 ≤ t ≤ 1
  parab1: { at: (s) => [s, s * s], vel: (s) => [1, 2 * s], tex: 't + it², 0 ≤ t ≤ 1' },
  // a smooth wiggle from −1 − 0.5i to 2 + i, standing for "any smooth contour"
  wiggle: {
    at: (s) => [-1 + 3 * s + 0.35 * Math.sin(TAU * s), -0.5 + 1.5 * s + 0.6 * Math.sin(PI * s) * Math.cos(1.5 * PI * s)],
    vel: (s) => [3 + 0.35 * TAU * Math.cos(TAU * s), 1.5 + 0.6 * (PI * Math.cos(PI * s) * Math.cos(1.5 * PI * s) - 1.5 * PI * Math.sin(PI * s) * Math.sin(1.5 * PI * s))],
    tex: 'a smooth contour',
  },
  // z(t) = t + i√t, 0 ≤ t ≤ 4 (the graph y = √x), written with t = 4s² so the speed stays finite at the start
  sqrtGraph: { at: (s) => [4 * s * s, 2 * s], vel: (s) => [8 * s, 2], tex: 't + i√t' },
};

function piece(spec) {
  const kind = spec[0];
  if (kind === 'seg') { const [, a, b] = spec; const d = sub(b, a); return { at: (s) => mix(a, b, s), vel: () => d, len: abs(d) }; }
  if (kind === 'arc') {
    const [, c, r, a0, a1] = spec;
    return { at: (s) => add(c, polar(r, a0 + (a1 - a0) * s)), vel: (s) => scl(polar(r, a0 + (a1 - a0) * s + PI / 2), a1 - a0), len: r * Math.abs(a1 - a0) };
  }
  if (kind === 'curve') {
    const C = CURVES[spec[1]];
    if (!C) throw new Error(`no curve "${spec[1]}"`);
    let len = 0;
    for (let i = 0; i < 400; i++) len += abs(C.vel((i + 0.5) / 400)) / 400;
    return { at: C.at, vel: C.vel, len };
  }
  throw new Error(`unknown path piece "${kind}"`);
}

// A path from its pieces. u in [0, 1] runs the whole path, each piece getting time in proportion to its length.
export function makePath(spec) {
  const pieces = spec.map(piece);
  const L = pieces.reduce((s, p) => s + p.len, 0);
  const cuts = [0];
  for (const p of pieces) cuts.push(cuts[cuts.length - 1] + p.len / L);
  const find = (u) => {
    const x = Math.max(0, Math.min(1, u));
    let k = 0;
    while (k < pieces.length - 1 && x > cuts[k + 1]) k++;
    const w = cuts[k + 1] - cuts[k];
    return { p: pieces[k], s: w > 0 ? (x - cuts[k]) / w : 0, w };
  };
  const at = (u) => { const { p, s } = find(u); return p.at(s); };
  // dz/du
  const vel = (u) => { const { p, s, w } = find(u); return scl(p.vel(s), 1 / w); };
  const start = pieces[0].at(0), end = pieces[pieces.length - 1].at(1);
  return { pieces, cuts, L, at, vel, start, end, closed: abs(sub(end, start)) < 1e-9 };
}

// ∫ f dz along the path: composite Simpson on every piece (n even subintervals per piece).
export function integrate(f, path, n = 2000) {
  let tot = [0, 0];
  for (const p of path.pieces) {
    const g = (s) => mul(f(p.at(s)), p.vel(s));
    let acc = add(g(0), g(1));
    for (let i = 1; i < n; i++) acc = add(acc, scl(g(i / n), i % 2 ? 4 : 2));
    tot = add(tot, scl(acc, 1 / (3 * n)));
  }
  return tot;
}
// The running total at K + 1 equally spaced values of u (Simpson on each small step), and the points of the path there.
export function runningTotal(f, path, K = 240) {
  const zs = [path.at(0)], tot = [[0, 0]];
  const g = (u) => mul(f(path.at(u)), path.vel(u));
  // Piece boundaries are kinks: step inside each piece only.
  let s = [0, 0];
  const us = [0];
  for (let k = 0; k < path.pieces.length; k++) {
    const a = path.cuts[k], b = path.cuts[k + 1];
    const m = Math.max(2, Math.round(K * (b - a)));
    for (let i = 0; i < m; i++) {
      const u0 = a + ((b - a) * i) / m, u1 = a + ((b - a) * (i + 1)) / m;
      const e = 1e-12 * (b - a);
      const sim = scl(add(add(g(u0 + e), scl(g((u0 + u1) / 2), 4)), g(u1 - e)), (u1 - u0) / 6);
      s = add(s, sim);
      us.push(u1); zs.push(path.at(u1)); tot.push(s);
    }
  }
  return { us, zs, tot };
}
// ∫ |f| |dz| along the path, the largest |f| on it, and |f| against arc length.
export function modulusAlong(f, path, K = 600) {
  const pts = [];
  let area = 0, max = 0, s0 = 0;
  for (const p of path.pieces) {
    for (let i = 0; i <= K; i++) {
      const s = i / K;
      const h = abs(f(p.at(s)));
      // Segments and arcs have constant speed, so arc length is linear in s; a named curve is close enough for a graph.
      pts.push([s0 + p.len * s, h]);
      max = Math.max(max, h);
    }
    let a = 0;
    for (let i = 0; i < K; i++) a += abs(f(p.at((i + 0.5) / K))) * abs(p.vel((i + 0.5) / K)) / K;
    area += a;
    s0 += p.len;
  }
  return { pts, area, max };
}
// How many times a closed polyline goes round z.
export function windingOf(loop, z) {
  let w = 0;
  for (let i = 0; i < loop.length - 1; i++) {
    const a = sub(loop[i], z), b = sub(loop[i + 1], z);
    w += Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
  }
  return Math.round(w / TAU);
}
// ln n!, cached.
const LF = [0];
export function lfact(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
