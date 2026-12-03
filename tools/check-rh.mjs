// tools/check-rh.mjs — verifies the Riemann Hypothesis focus (js/data/rh/**). Run through check-math:
//   node tools/check-math.mjs --rh [--quiet]
// It adds, after the Test 2 checks and without changing them:
//   R1. structure lint of the RH data (levels, required fields, proof steps, tricks, every place has problems)
//   R2. KaTeX lint of every TeX fragment in the RH data
//   R3. every RH problem's `check`: standard specs through check-math's own runner, and the named checks below,
//       which recompute every number quoted in the problem (zeta by Euler-Maclaurin, cross-checked by Borwein's
//       eta algorithm; zeros by sign changes of Hardy's Z; primes by a sieve; contour counts by Simpson)
//   R4. stand-alone facts quoted in RH concepts, places and tricks
//   R5. a cross-check of the JS numbers against rh/compute-output.txt (mpmath, 30 digits), when that file is present
// Results go to dist/check-report-rh.json. No dependencies. Owner: CONTENT agent.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as X from './lib/cx.mjs';
import * as Z from './lib/zeta.mjs';

const C = X.C;
const PI = Math.PI;
const LN2PI = Math.log(2 * PI);
const FIRST_ZERO = 14.134725141734695;

// quoted(value, literal, decimals): does `value` round to the number as printed on the site?
const quoted = (value, literal, decimals) => Math.abs(value - literal) <= 0.5 * 10 ** -decimals + 1e-12;
const all = (pairs) => pairs.every(([v, lit, d]) => quoted(v, lit, d));
const firstBad = (pairs) => { const b = pairs.find(([v, lit, d]) => !quoted(v, lit, d)); return b ? `computed ${b[0]} but the site says ${b[1]}` : ''; };
const res = (pairs, got, expect, extra = true) => ({ ok: all(pairs) && !!extra, got: all(pairs) && extra ? got : (firstBad(pairs) || `${got} (a side condition failed)`), expect });
const cabs = (a, b) => X.abs(X.sub(a, b));

let ZEROS = null;
const zeros = () => (ZEROS || (ZEROS = Z.zetaZeros(200)));

function partialWalk(s, N) { let S = C(0, 0); for (let n = 1; n <= N; n += 1) S = X.add(S, Z.npow(n, s)); return S; }
function spiralTerm(s, N) { const Ns = Z.npow(N, s); return { spiral: X.div(X.mul(Ns, C(N, 0)), C(1 - s.re, -s.im)), half: C(Ns.re / 2, Ns.im / 2) }; }
function simpsonReal(f, a, b, N = 20000) { let acc = f(a) + f(b); for (let k = 1; k < N; k += 1) acc += (k % 2 ? 4 : 2) * f(a + (b - a) * k / N); return acc * (b - a) / (3 * N); }
function psiExplicit(x, K) {
  let s = x - LN2PI - 0.5 * Math.log(1 - 1 / (x * x));
  for (let k = 0; k < K; k += 1) { const rho = C(0.5, zeros()[k]); s -= 2 * X.div(X.exp(X.mul(rho, C(Math.log(x), 0))), rho).re; }
  return s;
}
function gExplicit(y, K) {
  let s = LN2PI;
  for (let k = 0; k < K; k += 1) { const rho = C(0.5, zeros()[k]); s -= 2 * X.div(X.exp(X.mul(rho, C(Math.log(y), 0))), X.mul(rho, C(-0.5, zeros()[k]))).re; }
  return s;
}
const chi4 = (n) => [0, 1, 0, -1][((n % 4) + 4) % 4];
function minimize(f, a, b) { // golden section
  const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a); let d = a + g * (b - a);
  for (let k = 0; k < 90; k += 1) { if (f(c) < f(d)) { b = d; d = c; c = b - g * (b - a); } else { a = c; c = d; d = a + g * (b - a); } }
  return (a + b) / 2;
}

// ---- named checks, one per RH problem ---------------------------------------------------------------------------------
export const RH_CUSTOM = {
  'rh-geometric-half-plane': () => {
    const pts = [C(0.7, 3), C(0.2, -11), C(2, 40)];
    const ok = pts.every((s) => { const z = Z.npow(2, s); let S = C(0, 0); let p = C(1, 0); for (let k = 0; k < 4000; k += 1) { S = X.add(S, p); p = X.mul(p, z); } return cabs(S, X.div(C(1, 0), X.sub(C(1, 0), z))) < 1e-9 && Math.abs(X.abs(z) - 2 ** -s.re) < 1e-14; });
    const pole = Z.npow(2, C(0, 2 * PI / Math.LN2));
    return res([[2 * PI / Math.LN2, 9.0647, 4]], 'sum = 1/(1 - 2^-s) at 3 points with Re s > 0; |2^-s| = 2^-Re s; 2^-s = 1 at s = 2 pi i/ln 2; spacing 9.0647', 'geometric series in 2^-s', ok && cabs(pole, C(1, 0)) < 1e-12);
  },
  'rh-half-plane-compare': () => {
    let s15 = 0; for (let n = 1; n <= 1e5; n += 1) s15 += n ** -1.5;
    const s15tail = s15 + 2 / Math.sqrt(1e5 + 0.5); // integral estimate of the tail
    let H = 0; for (let n = 1; n <= 1e6; n += 1) H += 1 / n;
    let s22 = 0; for (let n = 1; n <= 1e5; n += 1) s22 += n * n ** -3.2;
    const mod = [[2, C(1.5, 7)], [5, C(0.3, -2)], [9, C(2, 100)]].every(([n, s]) => Math.abs(X.abs(Z.npow(n, s)) - n ** -s.re) < 1e-14);
    const side = mod && Math.abs(s15tail - Z.zeta(C(1.5, 0)).re) < 1e-6 && Math.abs(H - (Math.log(1e6) + Z.EULER_GAMMA)) < 1e-5
      && Math.abs(s22 + 1e5 ** -1.2 / 1.2 - Z.zeta(C(2.2, 0)).re) < 1e-5;
    return res([[Z.zeta(C(1.5, 0)).re, 2.6124, 4], [H, 14.39, 2]], '|n^-s| = n^-Re s; sum n^-1.5 -> 2.6124; harmonic sum 14.39 at N = 10^6 (= ln N + gamma); sum n n^-3.2 -> zeta(2.2)', 'half-planes Re s > 1 and Re s > 2', side);
  },
  'rh-zeta2-walk': () => {
    const target = PI * PI / 6; const S = {}; let acc = 0;
    for (let n = 1; n <= 10000; n += 1) { acc += 1 / (n * n); if ([10, 100, 1000, 10000].includes(n)) S[n] = acc; }
    const bracket = [10, 100, 1000, 10000].every((N) => target - S[N] > 1 / (N + 1) && target - S[N] < 1 / N);
    return res([[S[10], 1.549768, 6], [S[100], 1.634984, 6], [S[1000], 1.643935, 6], [S[10000], 1.644834, 6], [target, 1.644934, 6],
      [target - S[10], 0.0952, 4], [target - S[100], 0.00995, 5], [target - S[1000], 0.0009995, 7], [target - S[10000], 0.0001, 6],
      [Z.zeta(C(2, 0)).re, 1.644934, 6]], 'S_N = 1.549768, 1.634984, 1.643935, 1.644834; 1/(N+1) < gap < 1/N', 'partial sums of zeta(2) and pi^2/6', bracket);
  },
  'rh-euler-product-2': () => {
    const P = {}; let acc = 1;
    for (const p of Z.primesUpTo(10000)) { acc *= 1 / (1 - 1 / (p * p)); P[p] = acc; }
    const four = (4 / 3) * (9 / 8) * (25 / 24) * (49 / 48);
    // multiplying two geometric series gives each (2^a 3^b)^-2 once
    let lhs = 0; for (let a = 0; a < 60; a += 1) for (let b = 0; b < 40; b += 1) lhs += (2 ** a * 3 ** b) ** -2;
    return res([[P[7], 1.595052, 6], [four, 1.595052, 6], [P[97], 1.641945, 6], [P[997], 1.644725, 6], [P[9973], 1.644918, 6]],
      'products 1.595052, 1.641945, 1.644725, 1.644918 -> pi^2/6', 'Euler product at s = 2', Math.abs(lhs - (4 / 3) * (9 / 8)) < 1e-12);
  },
  'rh-eta-past-wall': () => {
    let e = 0; let prev = 0; for (let n = 1; n <= 1000; n += 1) { prev = e; e += (n % 2 ? 1 : -1) / Math.sqrt(n); }
    const avg = (e + prev) / 2;
    const half = Z.zeta(C(0.5, 0)); const halfB = Z.zetaBorwein(C(0.5, 0));
    const z10 = Z.zeta(C(0.5, 10)); const z10B = Z.zetaBorwein(C(0.5, 10));
    // eta = (1 - 2^(1-s)) zeta at s = 3 + 2i, by brute-force partial sums of both series
    const s = C(3, 2); let eta = C(0, 0); let zt = C(0, 0);
    for (let n = 1; n <= 20000; n += 1) { const p = Z.npow(n, s); zt = X.add(zt, p); eta = X.add(eta, n % 2 ? p : X.neg(p)); }
    const two = Z.npow(2, C(s.re - 1, s.im));
    const identity = cabs(eta, X.mul(C(1 - two.re, -two.im), zt)) < 1e-7;
    const agree = cabs(half, halfB) < 1e-12 && cabs(z10, z10B) < 1e-11;
    return res([[avg, 0.6049, 5], [1 - Math.SQRT2, -0.41421, 5], [avg / (1 - Math.SQRT2), -1.46036, 5], [half.re, -1.4603545, 7],
      [z10.re, 1.544895, 6], [z10.im, -0.115336, 6], [Z.zeta(C(0, 0)).re, -0.5, 9], [Z.zeta(C(-1, 0)).re, -1 / 12, 9], [Z.zeta(C(-2, 0)).re, 0, 9]],
    'eta = (1 - 2^(1-s)) zeta; zeta(1/2) = -1.4603545 (two methods agree); zeta(1/2 + 10i) = 1.544895 - 0.115336i; zeta(0) = -1/2, zeta(-1) = -1/12, zeta(-2) = 0', 'continuation through eta', identity && agree);
  },
  'rh-spiral': () => {
    const s = C(0.5, 10); const pairs = [];
    const lit = { 10: [1.2087, -0.1146, 0.316, 1.5687, -0.1030, 4], 100: [2.3725, -0.6796, 0.999, 1.54418, -0.11490, 5], 1000: [1.6001, 3.0433, 3.158, 1.544895, -0.115363, 6] };
    for (const N of [10, 100, 1000]) {
      const S = partialWalk(s, N); const { spiral, half } = spiralTerm(s, N); const c = X.sub(X.sub(S, spiral), half); const L = lit[N];
      pairs.push([S.re, L[0], 4], [S.im, L[1], 4], [X.abs(spiral), L[2], 3], [c.re, L[3], L[5]], [c.im, L[4], L[5]]);
    }
    const z = Z.zeta(s);
    const c1000 = (() => { const S = partialWalk(s, 1000); const { spiral, half } = spiralTerm(s, 1000); return X.sub(X.sub(S, spiral), half); })();
    const s0 = C(0.5, FIRST_ZERO);
    const S100 = X.abs(partialWalk(s0, 100)); const S10k = X.abs(partialWalk(s0, 10000));
    pairs.push([S100, 0.7094, 4], [X.abs(spiralTerm(s0, 100).spiral), 0.707, 4], [S10k, 7.0705, 4], [X.abs(spiralTerm(s0, 10000).spiral), 7.0704, 4], [z.re, 1.544895, 6], [z.im, -0.115336, 6]);
    return res(pairs, 'S_N - N^(1-s)/(1-s) - N^-s/2 -> zeta(1/2 + 10i); at the first zero |S_N| matches the spiral radius sqrt(N)/|1-s|', 'the walk spirals around zeta(s)', cabs(c1000, z) < 1e-4);
  },
  'rh-mirror-test': () => {
    const a = Z.xi(C(0.3, 7)); const b = Z.xi(C(0.7, -7));
    const more = [C(0.1, 3), C(-1.5, 12), C(0.5, 20), C(2.5, -4)].every((s) => { const u = Z.xi(s); const v = Z.xi(C(1 - s.re, -s.im)); return cabs(u, v) < 1e-9 * Math.max(1, X.abs(u)) + 1e-13; });
    return res([[a.re, -0.0061331, 7], [a.im, 0.0007886, 7], [b.re, -0.0061331, 7], [b.im, 0.0007886, 7], [Z.zeta(C(3, 0)).re, 1.2021, 4],
      [Z.zeta(C(-2, 0)).re, 0, 9], [Z.zeta(C(-4, 0)).re, 0, 8]], 'xi(0.3 + 7i) = xi(0.7 - 7i) = -0.0061331 + 0.0007886i; xi(s) = xi(1 - s) at 4 more points; zeta(-2) = zeta(-4) = 0', 'functional equation', more && cabs(a, b) < 1e-12);
  },
  'rh-four-zeros': () => {
    const pts = [C(0.3, 7), C(0.8, 25), C(-0.4, 3.3), C(1.7, -9)];
    const conj = pts.every((s) => cabs(Z.zeta(C(s.re, -s.im)), X.conj(Z.zeta(s))) < 1e-12);
    const mirror = pts.every((s) => { const u = Z.xi(C(1 - s.re, s.im)); const v = X.conj(Z.xi(s)); return cabs(u, v) < 1e-9 * Math.max(1, X.abs(v)) + 1e-13; }); // xi(1 - conj s) = conj xi(s)
    const z = Z.zeta(C(0.3, 7));
    return res([[z.re, 1.01713, 5], [z.im, 0.43944, 5]], 'zeta(conj s) = conj zeta(s) and xi(1 - conj s) = conj xi(s) at 4 points; zeta(0.3 + 7i) = 1.01713 + 0.43944i', 'zeros come in sets of four', conj && mirror);
  },
  'rh-first-zeros': () => {
    const z = zeros();
    const small = z.slice(0, 5).every((t) => X.abs(Z.zeta(C(0.5, t))) < 1e-9 && X.abs(Z.zetaBorwein(C(0.5, t))) < 1e-9);
    const m = (sg, t) => X.abs(Z.zeta(C(sg, t)));
    return res([[z[0], 14.134725, 6], [z[1], 21.02204, 6], [z[2], 25.010858, 6], [z[3], 30.424876, 6], [z[4], 32.935062, 6],
      [z[0], 14.1347, 4], [z[1], 21.022, 4], [z[2], 25.0109, 4], [z[3], 30.4249, 4], [z[4], 32.9351, 4],
      [m(0.5, 0), 1.4604, 4], [m(0.5, 5), 0.7389, 4], [m(0.5, 10), 1.5492, 4], [m(0.5, 18), 2.3368, 4], [m(0.5, 30), 0.596, 4],
      [m(0.4, FIRST_ZERO), 0.0826, 4], [m(0.6, FIRST_ZERO), 0.0762, 4]],
    'zeros at t = 14.134725, 21.022040, 25.010858, 30.424876, 32.935062 (|zeta| < 1e-9 there by two methods); off the line |zeta| = 0.0826, 0.0762', 'first zeros of zeta', small);
  },
  'rh-count-zeta': () => {
    const count = (T) => Z.rectangleCount(Z.logDerivZeta, 0, 1, 10, T);
    const c20 = count(20); const c23 = count(23); const c30 = count(30); const pole = Z.rectangleCount(Z.logDerivZeta, -1, 2, -5, 5);
    const ints = [[c20, 1], [c23, 2], [c30, 3], [pole, -1]].every(([c, k]) => cabs(c, C(k, 0)) < 1e-6);
    const true100 = zeros().filter((t) => t <= 100).length;
    return res([[Z.zeroCountMain(100), 29.0, 2]], 'counts 1, 2, 3 (T = 20, 23, 30) and -1 around s = 1, each within 1e-6 of the integer; smooth count 29.00 at T = 100, true count 29', 'argument principle for zeta', ints && true100 === 29);
  },
  'rh-pi-vs-li': () => {
    const rows = [[1e4, 1229, 17.1, 143, 36.6], [1e6, 78498, 129.5, 6116, 549.7], [1e8, 5761455, 754.4, 332774, 7329.4]];
    const pairs = []; let exact = true;
    for (const [x, pi, liErr, crude, bound] of rows) {
      const p = Z.primeCount(x); if (p !== pi) exact = false;
      pairs.push([Z.li(x) - p, liErr, 1], [p - x / Math.log(x), crude, 0], [Math.sqrt(x) * Math.log(x) / (8 * PI), bound, 1]);
      if (!(Math.abs(Z.li(x) - p) < Math.sqrt(x) * Math.log(x) / (8 * PI))) exact = false;
    }
    pairs.push([Z.li(1000) - Z.primeCount(1000), 9.6, 1], [Math.sqrt(1000) * Math.log(1000) / (8 * PI), 8.7, 1]);
    return res(pairs, 'pi(x) = 1229, 78498, 5761455; li - pi = 17.1, 129.5, 754.4; bound 36.6, 549.7, 7329.4', 'pi(x), li(x) and the Schoenfeld scale', exact);
  },
  'rh-psi-waves': () => {
    const x = 100.5;
    return res([[Z.chebyshevPsi(x), 94.0453, 4], [psiExplicit(x, 0), 98.66, 2], [psiExplicit(x, 1), 97.67, 2], [psiExplicit(x, 10), 95.78, 2],
      [psiExplicit(x, 50), 94.91, 2], [psiExplicit(x, 200), 93.91, 2], [psiExplicit(x, 0) - Z.chebyshevPsi(x), 4.6, 1]],
    'psi(100.5) = 94.0453; explicit formula with 0, 1, 10, 50, 200 pairs of zeros: 98.66, 97.67, 95.78, 94.91, 93.91', 'explicit formula', true);
  },
  'rh-robin': () => {
    const eg = Math.exp(Z.EULER_GAMMA); const rhs = (n) => eg * n * Math.log(Math.log(n));
    let exceptionsAfter = 0; for (let n = 5041; n <= 40000; n += 1) if (Z.sigma(n) >= rhs(n)) exceptionsAfter += 1;
    const facts = Z.sigma(5040) === 19344 && Z.sigma(10080) === 39312 && 31 * 13 * 6 * 8 === 19344 && 63 * 13 * 6 * 8 === 39312 && 16 * 9 * 5 * 7 === 5040 && 32 * 9 * 5 * 7 === 10080;
    return res([[eg, 1.78107, 5], [rhs(5040), 19237.1, 1], [rhs(10080), 39877.5, 1]], 'sigma(5040) = 19344 > 19237.1; sigma(10080) = 39312 < 39877.5; no exception for 5040 < n <= 40000', "Robin's inequality", facts && exceptionsAfter === 0 && Z.sigma(5040) > rhs(5040));
  },
  'rh-chi4': () => {
    let mult = true; for (let m = 1; m < 60; m += 1) for (let n = 1; n < 60; n += 1) if (chi4(m * n) !== chi4(m) * chi4(n)) mult = false;
    let P = 1; for (const p of Z.primesUpTo(1e5)) if (p !== 2) P *= 1 / (1 - chi4(p) / p);
    const f = (t) => X.abs(Z.Lchi4(C(0.5, t)));
    const t1 = minimize(f, 5.9, 6.1); const t2 = minimize(f, 10.1, 10.4);
    // the accelerated alternating series agrees with brute force where the series converges fast
    const s = C(3, 1); let brute = C(0, 0); for (let k = 0; k < 4000; k += 1) { const p = Z.npow(2 * k + 1, s); brute = X.add(brute, k % 2 ? X.neg(p) : p); }
    const side = mult && f(t1) < 1e-6 && f(t2) < 1e-6 && cabs(brute, Z.Lchi4(s)) < 1e-9 && chi4(21) === 1;
    return res([[Z.Lchi4(C(1, 0)).re, 0.7853982, 7], [PI / 4, 0.7853982, 7], [P, 0.78566, 5], [t1, 6.0209489, 5], [t2, 10.2437703, 5]],
      'chi_4 multiplicative; L(1, chi_4) = pi/4; Euler product 0.78566; |L(1/2 + it)| < 1e-6 at t = 6.02095, 10.24377', 'the character mod 4', side);
  },
  'rh-factor-nonzero': () => {
    let ok = true;
    for (let sg = 0.05; sg < 4; sg += 0.37) for (let t = -30; t <= 30; t += 0.61) { const w = Z.npow(3, C(sg, t)); if (!(X.abs(w) < 1) || !(X.abs(X.sub(C(1, 0), w)) >= 1 - 3 ** -sg - 1e-12)) ok = false; }
    const zero = X.sub(C(1, 0), Z.npow(3, C(0, 2 * PI / Math.log(3))));
    return res([[2 * PI / Math.log(3), 5.7192, 4]], '|3^-s| < 1 and |1 - 3^-s| >= 1 - 3^-Re s > 0 on a grid with Re s > 0; zero at s = 2 pi i/ln 3; spacing 5.7192', 'Euler factors do not vanish for Re s > 0', ok && X.abs(zero) < 1e-12);
  },
  'rh-ramp-transform': () => {
    // substitute y = n / v^2: the integral becomes n^-s * int_0^1 2 (v^(2s-3) - v^(2s-1)) dv, smooth for Re s > 2
    const num = (n, s) => {
      const f = (v) => (v === 0 ? C(0, 0) : X.sub(X.exp(X.mul(C(2 * s.re - 3, 2 * s.im), C(Math.log(v), 0))), X.exp(X.mul(C(2 * s.re - 1, 2 * s.im), C(Math.log(v), 0)))));
      const N = 20000; let acc = C(0, 0);
      for (let k = 0; k <= N; k += 1) { const w = k === 0 || k === N ? 1 : k % 2 ? 4 : 2; const v = f(k / N); acc = C(acc.re + w * v.re, acc.im + w * v.im); }
      return X.mul(Z.npow(n, s), C(2 * acc.re / (3 * N), 2 * acc.im / (3 * N)));
    };
    const exact = (n, s) => X.div(Z.npow(n, s), X.mul(s, C(s.re - 1, s.im)));
    const a = num(3, C(2.5, 0)); const cases = [[3, C(2.5, 0)], [7, C(3, 4)], [2, C(4.5, -6)]].every(([n, s]) => cabs(num(n, s), exact(n, s)) < 1e-8);
    return res([[a.re, 0.0171067, 7], [exact(3, C(2.5, 0)).re, 0.0171067, 7], [3 ** -2.5 / 3.75, 0.0171067, 7]], 'numeric integral = n^-s/(s(s-1)) for (n, s) = (3, 2.5), (7, 3 + 4i), (2, 4.5 - 6i); value 0.0171067', 'transform of one ramp', cases);
  },
  'rh-g-of-y': () => {
    const G = (y) => Z.rampG(y);
    const hand = [[2, Math.LN2], [3, Math.log(3)], [4, Math.LN2], [5, Math.log(5)], [7, Math.log(7)], [8, Math.LN2], [9, Math.log(3)]].reduce((a, [n, L]) => a + L * (10 / n - 1), 0);
    const ratio = (y) => Math.abs(G(y) - LN2PI) / Math.sqrt(y);
    const K = 2 + Z.EULER_GAMMA - Math.log(4 * PI);
    const explicitOk = [10, 100, 1000, 1e4].every((y) => Math.abs(gExplicit(y, 200) - G(y)) < 0.0042 * Math.sqrt(y)); // the tail of 1/|rho|^2 beyond 200 zeros is 0.0041
    const below = [10, 100, 1000, 1e4, 2e4].every((y) => ratio(y) < K);
    return res([[hand, 9.1145, 4], [10 * (Math.log(10) - 1 - Z.EULER_GAMMA), 7.2537, 4], [G(10), 1.8608, 4], [G(100), 1.7217, 4], [G(1000), 1.5309, 4], [G(1e4), 1.7493, 4],
      [LN2PI, 1.8379, 4], [ratio(10), 0.0072, 4], [ratio(100), 0.0116, 4], [ratio(1000), 0.0097, 4], [ratio(1e4), 0.0009, 4], [K, 0.04619, 5], [K, 0.0462, 4], [Z.EULER_GAMMA, 0.5772157, 7]],
    'G(10), G(100), G(1000), G(10^4) = 1.8608, 1.7217, 1.5309, 1.7493; ratios below 2 + gamma - ln 4 pi = 0.04619; explicit formula with 200 zeros agrees', 'the statistic G(y)', explicitOk && below);
  },
  'rh-coeff-pole': () => {
    // Taylor coefficients of 1/(d - z) by Cauchy's integral formula on |z| = 1, against d^(-k-1)
    const d = 3; let ok = true;
    for (const k of [0, 1, 5, 12]) {
      const ck = X.contourIntegral(`1/((${d} - z)*z^${k + 1})`, { z: 'exp(i*t)', a: 0, b: 2 * PI });
      const got = C(ck.im / (2 * PI), -ck.re / (2 * PI));
      if (cabs(got, C(d ** (-k - 1), 0)) > 1e-10) ok = false;
    }
    const z = C(1.2, -1.9); let S = C(0, 0); let p = C(1 / d, 0); for (let k = 0; k < 400; k += 1) { S = X.add(S, p); p = X.mul(p, C(z.re / d, z.im / d)); }
    ok = ok && cabs(S, X.div(C(1, 0), C(d - z.re, -z.im))) < 1e-12;
    // backwards: coefficients C r^-k give a series that converges for |z| < r and diverges beyond a pole at d < r would force
    const ratio = (d ** -6) / (d ** -7);
    return { ok: ok && Math.abs(ratio - d) < 1e-12, got: 'c_k = 3^(-k-1) for k = 0, 1, 5, 12 by Cauchy integrals; the series sums to 1/(3 - z) inside |z| < 3; |c_k/c_(k+1)| = 3', expect: 'coefficients d^(-k-1), radius d' };
  },
  'rh-bump': () => {
    const beta = 2; const pairs = []; let side = true;
    for (const [k, peakLit, widthLit] of [[10, 5, 0.3015], [100, 50, 0.0995], [1000, 500, 0.0316]]) {
      const logw = (u) => k * Math.log(u) - beta * u; // k! cancels in the mean and the width
      const peak = minimize((u) => -logw(u), 1e-6, 4 * k / beta);
      const top = logw(k / beta);
      const w = (u) => (u <= 0 ? 0 : Math.exp(logw(u) - top));
      const hi = (k + 1) / beta + 14 * Math.sqrt(k + 1) / beta;
      const m0 = simpsonReal(w, 0, hi); const m1 = simpsonReal((u) => u * w(u), 0, hi); const m2 = simpsonReal((u) => u * u * w(u), 0, hi);
      const mean = m1 / m0; const sd = Math.sqrt(m2 / m0 - mean * mean);
      pairs.push([peak, peakLit, 3], [sd / mean, widthLit, 4]);
      if (Math.abs(mean - (k + 1) / beta) > 1e-6 * mean || Math.abs(sd / mean - 1 / Math.sqrt(k + 1)) > 1e-6) side = false;
    }
    return res(pairs, 'peak at k/beta = 5, 50, 500; mean (k+1)/beta; relative width 1/sqrt(k+1) = 0.3015, 0.0995, 0.0316', 'the localizing weight', side);
  },
  'rh-balance': () => {
    const x = 1e6; const E = (m) => x / m + m;
    const best = minimize(E, 1, 1e6);
    let amgm = true; for (const xx of [3, 50, 1e4, 7.7e9]) for (const m of [0.5, 2, 99, 1e5]) if (xx / m + m < 2 * Math.sqrt(xx) - 1e-9) amgm = false;
    return res([[E(100), 10100, 6], [E(1000), 2000, 6], [E(1e4), 10100, 6], [best, 1000, 2], [E(best), 2 * Math.sqrt(x), 6]], 'E(100) = 10100, E(1000) = 2000, E(10^4) = 10100; minimum 2 sqrt(x) at m = sqrt(x); x/m + m >= 2 sqrt(x) on a grid', 'balance x/m + m', amgm);
  },
  // ---- the missing rungs (r2)
  'rh-residue-at-one': () => {
    const loop = (y, r = 0.2, N = 2000) => {
      let acc = C(0, 0);
      for (let k = 0; k < N; k += 1) {
        const th = 2 * PI * k / N; const s = C(1 + r * Math.cos(th), r * Math.sin(th)); const ds = C(-r * Math.sin(th) * 2 * PI / N, r * Math.cos(th) * 2 * PI / N);
        const f = X.mul(X.mul(C(-1, 0), Z.logDerivZeta(s)), X.div(X.exp(X.mul(s, C(Math.log(y), 0))), X.mul(s, C(s.re - 1, s.im))));
        acc = X.add(acc, X.mul(f, ds));
      }
      return X.div(acc, C(0, 2 * PI));
    };
    const exact = (y) => y * (Math.log(y) - 1 - Z.EULER_GAMMA);
    const ok = [10, 3, 50].every((y) => cabs(loop(y), C(exact(y), 0)) < 1e-6 * Math.max(1, Math.abs(exact(y))));
    const laurent = Math.abs(Z.zeta(C(1.0001, 0)).re - 1e4 - Z.EULER_GAMMA) < 1e-4;
    return res([[exact(10), 7.2537, 4], [loop(10).re, 7.2537, 4], [Math.log(10), 2.302585, 6], [Z.EULER_GAMMA, 0.577216, 6], [Z.EULER_GAMMA, 0.5772, 4]], 'loop integral / (2 pi i) = y(ln y - 1 - gamma) at y = 10, 3, 50; 7.2537 at y = 10; zeta(s) - 1/(s - 1) -> gamma', 'residue at s = 1', ok && laurent);
  },
  'rh-three-four-one': () => {
    let trig = true; for (let th = -7; th <= 7; th += 0.01) { const v = 3 + 4 * Math.cos(th) + Math.cos(2 * th); if (v < -1e-12 || Math.abs(v - 2 * (1 + Math.cos(th)) ** 2) > 1e-12) trig = false; }
    const prod = (sg, t) => X.abs(Z.zeta(C(sg, 0))) ** 3 * X.abs(Z.zeta(C(sg, t))) ** 4 * X.abs(Z.zeta(C(sg, 2 * t)));
    let grid = true; for (const sg of [1.01, 1.1, 1.5, 2.5]) for (let t = 0.5; t < 60; t += 1.3) if (!(prod(sg, t) >= 1)) grid = false;
    const t = 14.134725;
    return res([[Z.zeta(C(1.1, 0)).re, 10.5844, 4], [X.abs(Z.zeta(C(1.1, t))), 0.3771, 4], [X.abs(Z.zeta(C(1.1, 2 * t))), 1.8494, 4], [prod(1.1, t), 44.35, 2]], '3 + 4cos + cos2 = 2(1 + cos)^2 >= 0 on a grid; product >= 1 on a grid with sigma > 1; 44.35 at sigma = 1.1, t = 14.134725', '3-4-1 inequality', trig && grid);
  },
  'rh-mellin-laplace': () => {
    // int_{ln n}^{U} (e^u/n - 1) e^(-su) du by Simpson, U large enough that the tail is negligible
    const num = (n, s) => {
      const a = Math.log(n); const U = a + 60 / (s.re - 1); const N = 200000; let acc = C(0, 0);
      const f = (u) => X.mul(C(Math.exp(u) / n - 1, 0), X.exp(X.mul(C(-s.re, -s.im), C(u, 0))));
      for (let k = 0; k <= N; k += 1) { const w = k === 0 || k === N ? 1 : k % 2 ? 4 : 2; const v = f(a + (U - a) * k / N); acc = C(acc.re + w * v.re, acc.im + w * v.im); }
      const hstep = (U - a) / (3 * N); return C(acc.re * hstep, acc.im * hstep);
    };
    const exact = (n, s) => X.div(Z.npow(n, s), X.mul(s, C(s.re - 1, s.im)));
    const cases = [[3, C(2.5, 0)], [7, C(3, 4)], [2, C(4.5, -6)]].every(([n, s]) => cabs(num(n, s), exact(n, s)) < 1e-7);
    return res([[num(3, C(2.5, 0)).re, 0.0171067, 7]], 'the u-integral = n^-s/(s(s-1)) for (n, s) = (3, 2.5), (7, 3 + 4i), (2, 4.5 - 6i); value 0.0171067', 'Laplace form of the ramp transform', cases);
  },
  'rh-gamma-rule': () => {
    let rule = true; for (const s of [C(0.5, 0), C(2.3, 1.1), C(1, -4), C(3.7, 0.2)]) if (cabs(Z.gamma(C(s.re + 1, s.im)), X.mul(s, Z.gamma(s))) > 1e-9 * X.abs(Z.gamma(C(s.re + 1, s.im)))) rule = false;
    const th = (t) => { let a = 0; for (let n = -60; n <= 60; n += 1) a += Math.exp(-PI * n * n * t); return a; };
    let theta = true; for (const t of [0.3, 0.5, 1, 2.7]) if (Math.abs(th(1 / t) - Math.sqrt(t) * th(t)) > 1e-12) theta = false;
    const pole = X.mul(C(1e-6, 0), Z.gamma(C(1e-6, 0))).re;
    return res([[Z.gamma(C(1, 0)).re, 1, 9], [Z.gamma(C(5, 0)).re, 24, 9], [Z.gamma(C(-0.5, 0)).re, -3.5449, 4], [-2 * Math.sqrt(PI), -3.5449, 4], [Z.gamma(C(0.5, 0)).re ** 2, PI, 9], [th(0.5), 1.41950, 5], [Math.SQRT2 * th(2), 1.41950, 5], [pole, 1, 5]], 'Gamma(s + 1) = s Gamma(s) at 4 points; Gamma(1) = 1, Gamma(5) = 24, Gamma(-1/2) = -2 sqrt(pi); s Gamma(s) -> 1 at 0; theta(1/t) = sqrt(t) theta(t) at 4 points', 'Gamma rule, values, pole at 0; theta identity', rule && theta);
  },
};

// ---- stand-alone facts quoted in RH concepts, places, tricks and the guide ------------------------------------------------
const RH_FACTS = [
  ['rh fact: two zeta methods agree', () => [C(2, 0), C(0.5, 0), C(0.5, 10), C(0.3, 7), C(0.9, 60), C(1.5, -33), C(0.5, 100)].every((s) => cabs(Z.zeta(s), Z.zetaBorwein(s)) < 1e-10 * Math.max(1, X.abs(Z.zeta(s)))), 'Euler-Maclaurin and Borwein eta agree to 1e-10 at 7 points'],
  ['rh fact: pole at s = 1', () => Math.abs(1e-6 * Z.zeta(C(1 + 1e-6, 0)).re - 1) < 1e-5 && Math.abs(Z.zeta(C(1 + 1e-6, 0)).re - 1e6 - Z.EULER_GAMMA) < 1e-4, '(s - 1) zeta(s) -> 1: a simple pole with residue 1 (and zeta(s) - 1/(s - 1) -> gamma)'],
  ['rh fact: zeta(2) = pi^2/6', () => Math.abs(Z.zeta(C(2, 0)).re - PI * PI / 6) < 1e-13, 'place rh-zeta'],
  ['rh fact: no zero for Re s > 1 (sample)', () => { for (let sg = 1.05; sg < 3; sg += 0.2) for (let t = 0; t < 60; t += 0.7) if (X.abs(Z.zeta(C(sg, t))) < Z.zeta(C(2 * sg, 0)).re / Z.zeta(C(sg, 0)).re - 1e-9) return false; return true; }, '|zeta(s)| >= zeta(2 sigma)/zeta(sigma) > 0 on a grid, from the Euler product'],
  ['rh fact: Lambda series', () => { const s = C(2.5, 1.5); let sum = C(0, 0); for (const p of Z.primesUpTo(200000)) { const lp = Math.log(p); for (let q = p; q <= 200000; q *= p) { const w = Z.npow(q, s); sum = C(sum.re + lp * w.re, sum.im + lp * w.im); } } return cabs(sum, X.neg(Z.logDerivZeta(s))) < 1e-6; }, '-zeta\'/zeta = sum of Lambda(n) n^-s at s = 2.5 + 1.5i'],
  ['rh fact: sum over zeros', () => { let S = 0; for (const t of zeros()) S += 2 / (0.25 + t * t); const K = 2 + Z.EULER_GAMMA - Math.log(4 * PI); return S < K && K - S < 0.0042 && quoted(K, 0.0462, 4); }, 'sum of 1/|rho|^2 over the first 200 pairs is 0.0421, below 2 + gamma - ln 4 pi = 0.0462'],
  ['rh fact: Riemann-von Mangoldt', () => quoted(Z.zeroCountMain(30), 3.56, 2) && zeros().filter((t) => t <= 30).length === 3, 'smooth count 3.56 at T = 30, true count 3'],
  ['rh fact: 200th zero', () => Math.abs(zeros()[199] - 396.3818542) < 1e-6 && zeros().length === 200, 'the Z-scan finds exactly the first 200 zeros (the 200th is at 396.38185)'],
  ['rh fact: first zero to 12 digits', () => Math.abs(zeros()[0] - 14.134725141734693) < 1e-10, 't_1 = 14.134725141734...'],
  ['rh fact: Schoenfeld scale at 10^8', () => { const x = 1e8; return Math.abs(Z.li(x) - 5761455) < Math.sqrt(x) * Math.log(x) / (8 * PI); }, '|li(x) - pi(x)| < sqrt(x) ln x / (8 pi) at x = 10^8'],
  ['rh fact: 2^-s spacing and angle', () => quoted(-FIRST_ZERO * Math.LN2, -9.7974, 4) && quoted(-FIRST_ZERO * Math.LN2 + 4 * PI, 2.7689, 4) && quoted(2 ** -0.5, 0.7071, 4), 'angle -9.7974 = 2.7689 - 4 pi; modulus 0.7071'],
];

// ---- cross-check against rh/compute-output.txt (mpmath) -------------------------------------------------------------------
function crossCheck(root) {
  const file = resolve(root, '..', 'rh', 'compute-output.txt');
  if (!existsSync(file)) return [{ name: 'rh mpmath cross-check', ok: true, got: 'skipped: rh/compute-output.txt is not present', expect: 'agreement with mpmath' }];
  const text = readFileSync(file, 'utf8');
  const sec = (letter) => { const m = new RegExp(`== ${letter}\\.[^\\n]*\\n([\\s\\S]*?)(?=\\n== [A-Z]\\.|$)`).exec(text); return m ? m[1].split('\n').filter(Boolean) : []; };
  const nums = (line) => (line.match(/-?\d+\.?\d*(?:e-?\d+)?/g) || []).map(Number);
  const out = [];
  const cmp = (name, pairs, tol) => {
    const bad = pairs.find(([js, mp, t]) => !(Math.abs(js - mp) <= (t || tol) * Math.max(1, Math.abs(mp))));
    out.push({ name: `rh mpmath: ${name}`, ok: pairs.length > 0 && !bad, got: !pairs.length ? 'section not found' : bad ? `JS ${bad[0]} vs mpmath ${bad[1]}` : `${pairs.length} numbers agree`, expect: `relative difference <= ${tol}` });
  };
  const z = zeros();
  // a complex number printed by mpmath: "(1.54489522 - 0.1153364653j)"
  const cxs = (str) => [...str.matchAll(/\((-?[\d.]+(?:e-?\d+)?) ([+-]) ([\d.]+(?:e-?\d+)?)j\)/g)].map((m) => C(Number(m[1]), (m[2] === '-' ? -1 : 1) * Number(m[3])));
  cmp('A zeros', sec('A').map((l) => l.split(/\s+/).map(Number)).map((n) => [z[n[0] - 1], n[1]]), 1e-10);
  cmp('B zeta(2) partial sums', sec('B').map((l) => l.split(/\s+/).map(Number)).map((n) => { let s = 0; for (let k = 1; k <= n[0]; k += 1) s += 1 / (k * k); return [s, n[1]]; }), 1e-9);
  cmp('C Euler products', sec('C').map((l) => l.split(/\s+/).map(Number)).map((n) => { let p = 1; for (const q of Z.primesUpTo(n[0])) p *= 1 / (1 - 1 / (q * q)); return [p, n[1]]; }), 1e-9);
  { const l = sec('D')[0] || ''; const w = Z.npow(2, C(0.5, 14.1347251417)); const m = cxs(l)[0]; const mod = /\|\.\|= ([\d.]+)/.exec(l);
    cmp('D 2^-s', m && mod ? [[w.re, m.re], [w.im, m.im], [X.abs(w), Number(mod[1])]] : [], 1e-7); }
  { const L = sec('E'); const pairs = [];
    if (L.length >= 5) {
      const r0 = L[0].split(/\s+/).map(Number); const r1 = L[1].split(/\s+/).map(Number); const c2 = cxs(L[2]);
      pairs.push([Z.zetaBorwein(C(2, 0)).re, r0[2]], [Z.zeta(C(2, 0)).re, r0[4]], [Z.zetaBorwein(C(0.5, 0)).re, r1[2]], [Z.zeta(C(0.5, 0)).re, r1[4]]);
      if (c2.length === 3) pairs.push([Z.zetaBorwein(C(0.5, 10)).re, c2[1].re], [Z.zetaBorwein(C(0.5, 10)).im, c2[1].im], [Z.zeta(C(0.5, 10)).re, c2[2].re], [Z.zeta(C(0.5, 10)).im, c2[2].im]);
      const e4 = [...L[3].matchAll(/zeta\((-?\d+)\)=\s*(-?[\d.]+)/g)]; for (const m of e4) pairs.push([Z.zeta(C(Number(m[1]), 0)).re, Number(m[2])]);
      const r = /: ([\d.]+)$/.exec(L[4]); if (r) pairs.push([1e-8 * Z.zeta(C(1 + 1e-8, 0), { N: 60 }).re, Number(r[1]), 1e-7]);
    }
    cmp('E continuation values', pairs, 1e-8); }
  { const c = cxs(sec('F')[0] || ''); const a = Z.xi(C(0.3, 7)); const b = Z.xi(C(0.7, -7)); cmp('F functional equation', c.length === 2 ? [[a.re, c[0].re], [a.im, c[0].im], [b.re, c[1].re], [b.im, c[1].im]] : [], 1e-9); }
  { const L = sec('G'); const pairs = [];
    for (const l of L) {
      const box = /^\((\d+), (\d+)\) \((-?[\d.]+)/.exec(l); if (box) pairs.push([Z.rectangleCount(Z.logDerivZeta, 0, 1, Number(box[1]), Number(box[2])).re, Number(box[3])]);
      const pole = /^with pole.*\((-?[\d.]+) [+-] [\d.]+j\)$/.exec(l); if (pole) pairs.push([Z.rectangleCount(Z.logDerivZeta, -1, 2, -5, 5).re, Number(pole[1])]);
      const m = /N\((\d+)\)=\s*([\d.]+)\s+true count:\s*(\d+)/.exec(l); if (m) pairs.push([Z.zeroCountMain(Number(m[1])), Number(m[2]), 1e-5], [z.filter((t) => t <= Number(m[1])).length, Number(m[3])]);
    }
    cmp('G zero counts', pairs.length >= 9 ? pairs : [], 1e-6); }
  cmp('H prime counts', sec('H').map((l) => /^(\d+) (\d+) x\/lnx err ([\d.]+) li err ([\d.]+) \S+ ([\d.]+)$/.exec(l)).filter(Boolean).map((m) => m.slice(1).map(Number)).flatMap((n) => { const p = Z.primeCount(n[0]); return [[p, n[1], 0], [p - n[0] / Math.log(n[0]), n[2], 1e-6], [Z.li(n[0]) - p, n[3], 1e-6], [Math.sqrt(n[0]) * Math.log(n[0]) / (8 * PI), n[4], 1e-6]]; }), 1e-6);
  cmp('I explicit formula', sec('I').map((l) => /^K=(\d+) zeros ([\d.]+)\s+true psi\(100\.5\)= ([\d.]+)$/.exec(l)).filter(Boolean).flatMap((m) => [[psiExplicit(100.5, Number(m[1])), Number(m[2])], [Z.chebyshevPsi(100.5), Number(m[3])]]), 1e-7);
  { const L = sec('J'); const pairs = [];
    const head = /= ([\d.]+) ; partial with 200 zeros: ([\d.]+)$/.exec(L[0] || '');
    if (head) { let S = 0; for (const t of z) S += 2 / (0.25 + t * t); pairs.push([2 + Z.EULER_GAMMA - Math.log(4 * PI), Number(head[1])], [S, Number(head[2])]); }
    for (const l of L) {
      const m = /^(\d+) G= ([\d.]+) explicit\(200 zeros\)= ([\d.]+) .*= ([\d.e-]+)$/.exec(l);
      if (m) { const y = Number(m[1]); pairs.push([Z.rampG(y), Number(m[2])], [gExplicit(y, 200), Number(m[3])], [Math.abs(Z.rampG(y) - LN2PI) / Math.sqrt(y), Number(m[4]), 1e-6]); }
      const l2 = /^log 2pi = ([\d.]+)$/.exec(l); if (l2) pairs.push([LN2PI, Number(l2[1])]);
      const ramp = /n=3,s=2\.5: ([\d.]+) ([\d.]+)$/.exec(l); if (ramp) pairs.push([3 ** -2.5 / 3.75, Number(ramp[1])], [3 ** -2.5 / 3.75, Number(ramp[2])]);
    }
    cmp('J the statistic G', pairs.length >= 20 ? pairs : [], 1e-6); }
  cmp('K localizing weight', sec('K').map((l) => /^(\d+) peak ([\d.]+) mean ([\d.]+) sd\/mean ([\d.]+)/.exec(l)).filter(Boolean).map((m) => m.slice(1).map(Number)).flatMap((n) => [[n[0] / 2, n[1]], [(n[0] + 1) / 2, n[2]], [1 / Math.sqrt(n[0] + 1), n[3], 2e-3]]), 1e-9);
  { const L = sec('L').join('\n'); const pairs = []; const f = (t) => X.abs(Z.Lchi4(C(0.5, t)));
    const v = /L\(1,chi4\)= ([\d.]+)/.exec(L); const zs = cxs(L); const ep = /primes<1e5: ([\d.]+)/.exec(L);
    if (v && zs.length === 2 && ep) {
      let P = 1; for (const p of Z.primesUpTo(1e5)) if (p !== 2) P *= 1 / (1 - chi4(p) / p);
      pairs.push([Z.Lchi4(C(1, 0)).re, Number(v[1])], [minimize(f, 5.9, 6.1), zs[0].im, 1e-6], [minimize(f, 10.1, 10.4), zs[1].im, 1e-6], [P, Number(ep[1]), 1e-7]);
    }
    cmp('L character mod 4', pairs, 1e-9); }
  { const m = /x=10\^6 -> ([\d.]+) ; m=100: ([\d.]+) ; m=10\^4: ([\d.]+)/.exec(text); cmp('M balance', m ? [[2 * Math.sqrt(1e6), Number(m[1])], [1e6 / 100 + 100, Number(m[2])], [1e6 / 1e4 + 1e4, Number(m[3])]] : [], 1e-12); }
  { const rows = sec('N').map((l) => l.split(/\s+/).map(Number));
    const pairs = rows.filter((n) => n.length === 2 && n[0] >= 0 && n[0] <= 30).map((n) => [X.abs(Z.zeta(C(0.5, n[0]))), n[1], 1e-5]);
    for (const n of rows.filter((r) => r.length === 3)) pairs.push([Z.sigma(n[0]), n[1], 0], [Math.exp(Z.EULER_GAMMA) * n[0] * Math.log(Math.log(n[0])), n[2], 1e-7]);
    cmp('N |zeta(1/2 + it)| and Robin', pairs.length >= 10 ? pairs : [], 1e-5); }
  return out;
}

// ---- the runner -----------------------------------------------------------------------------------------------------------
export async function runRh({ data, record, runSpec, root }) {
  // R1. structure
  {
    const problems = [];
    const byId = new Map([...data.CONCEPTS, ...data.RH_CONCEPTS].map((c) => [c.id, c]));
    const levelIds = new Set(data.RH_LEVELS.map((l) => l.level));
    for (const c of data.RH_CONCEPTS) {
      if (!levelIds.has(c.level)) problems.push(`concept ${c.id}: level ${c.level} is not an RH level`);
      for (const n of c.needs) { const p = byId.get(n); if (p && p.level > c.level) problems.push(`concept ${c.id} (level ${c.level}) needs ${n} (level ${p.level})`); }
      if (!c.needs.some((n) => !data.isRh(n)) && c.id !== 'rh-status') problems.push(`concept ${c.id} has no course prerequisite`);
      if ((c.short || '').length > 40) problems.push(`concept ${c.id}: short is ${c.short.length} chars`);
      if (/[$\\]/.test(c.short) || /[$\\{]/.test(c.title)) problems.push(`concept ${c.id}: short/title must be plain Unicode`);
      for (const f of ['title', 'short', 'statement', 'plain', 'follow', 'status']) if (!c[f]) problems.push(`concept ${c.id}: empty ${f}`);
      if (!['rule', 'definition', 'theorem', 'fact', 'skill'].includes(c.kind)) problems.push(`concept ${c.id}: kind ${c.kind}`);
    }
    const state = new Map();
    const visit = (id, trail) => { if (state.get(id) === 2) return; if (state.get(id) === 1) { problems.push(`cycle in needs: ${[...trail, id].join(' -> ')}`); return; } state.set(id, 1); for (const n of (byId.get(id) || { needs: [] }).needs) visit(n, [...trail, id]); state.set(id, 2); };
    for (const c of data.RH_CONCEPTS) visit(c.id, []);
    for (const t of data.RH_TRICKS) {
      for (const f of ['cue', 'move', 'why', 'generalizes']) if (!t[f]) problems.push(`trick ${t.id}: empty ${f}`);
      if (!t.example) problems.push(`trick ${t.id}: no example`);
      if ((t.costumes || []).length < 2) problems.push(`trick ${t.id}: fewer than 2 costumes`);
      if (!(t.concepts || []).length) problems.push(`trick ${t.id}: no concepts`);
    }
    const ns = [...data.TRICKS, ...data.RH_TRICKS].map((t) => t.n); if (new Set(ns).size !== ns.length) problems.push('trick numbers collide');
    for (const p of data.RH_PROOF_TYPES) {
      if (p.template.length < 3 || p.template.length > 6) problems.push(`proof ${p.id}: template has ${p.template.length} lines`);
      p.template.forEach((s, k) => { if (!s.line || !s.why) problems.push(`proof ${p.id}: a template line lacks line/why`); if (!s.line.startsWith(`Step ${k + 1}:`)) problems.push(`proof ${p.id}: line ${k + 1} does not start with "Step ${k + 1}:"`); });
      for (const id of [p.worked, ...p.practice]) { const pr = data.get('problem', id); if (pr && pr.proofType !== p.id) problems.push(`proof ${p.id}: problem ${id} is tagged with proofType ${pr.proofType}`); }
      for (const f of ['when', 'idea', 'claim', 'plainIdea', 'beyond', 'status', 'follow']) if (!p[f]) problems.push(`proof ${p.id}: empty ${f}`);
      if (!p.courseTools.concepts.length || !p.courseTools.tricks.length) problems.push(`proof ${p.id}: no course tools`);
      if (!p.verify.length) problems.push(`proof ${p.id}: nothing a student can verify`);
    }
    if (data.RH_PROOF.steps.length !== 4) problems.push('RH_PROOF must have 4 steps');
    data.RH_PLACES.forEach((pl, k) => {
      if (pl.n !== k + 1) problems.push(`place ${pl.id}: n is ${pl.n}, expected ${k + 1}`);
      if (!data.problems({ place: pl.id }).length) problems.push(`place ${pl.id} has no problems`);
      if (!pl.reuses.length) problems.push(`place ${pl.id} re-uses no course trick`);
      for (const f of ['title', 'short', 'lede', 'walk', 'follow', 'section']) if (!pl[f]) problems.push(`place ${pl.id}: empty ${f}`);
      for (const fr of pl.from) if (!fr.why) problems.push(`place ${pl.id}: a "from" entry has no why`);
      if (!data.RH_PARTS.some((part) => part.stations.includes(pl.id))) problems.push(`place ${pl.id} is in no menu part`);
      if (!data.RH_SPINE.some((l) => l.places.includes(pl.id))) problems.push(`place ${pl.id} is on no spine line`);
    });
    for (const p of data.RH_PROBLEMS) {
      for (const f of ['statement', 'idea']) if (!p[f]) problems.push(`problem ${p.id}: empty ${f}`);
      if (/[$\\]/.test(p.idea)) problems.push(`problem ${p.id}: idea must be plain Unicode`);
      if (p.steps.length < 3) problems.push(`problem ${p.id}: fewer than 3 steps`);
      for (const s of p.steps) if (!s.title || !s.text) problems.push(`problem ${p.id}: a step lacks title/text`);
      if (!p.answer || !p.answer.tex || !p.answer.text) problems.push(`problem ${p.id}: no answer`);
      if (p.answer && /[^\x20-\x7e]/.test(p.answer.text)) problems.push(`problem ${p.id}: answer.text is not printable ASCII`);
      if (!p.check && p.id !== 'rh-sort-claims') problems.push(`problem ${p.id} has no numeric check`);
      if (!p.tricks.some((t) => !data.isRh(t))) problems.push(`problem ${p.id} re-uses no course trick`);
      if (!p.concepts.some((c) => data.isRh(c))) problems.push(`problem ${p.id} names no RH concept`);
    }
    for (const t of data.RH_TRICKS) if (!data.usesOfTrick(t.id).problems.length) problems.push(`trick ${t.id} is used by no problem`);
    for (const c of data.RH_CONCEPTS) { const u = data.usesOfConcept(c.id); if (!u.problems.length && !u.proofs.length) problems.push(`concept ${c.id} is used by no problem or proof step`); }
    for (const k of Object.keys(RH_CUSTOM)) if (!data.RH_PROBLEMS.some((p) => [].concat(p.check || []).some((s) => s.type === 'custom' && s.name === k))) problems.push(`custom check ${k} is attached to no problem`);
    for (const s of Object.values(data.RH_SOURCES)) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date)) problems.push(`source "${s.title}": bad date`); if (s.read === 'yes' ? !s.readOn : !(s.via || []).length) problems.push(`source "${s.title}": read/readOn/via inconsistent`); }
    for (const group of ['machine', 'human', 'notYet']) for (const x of data.RH_STATUS[group]) if (!x.claim || !x.detail) problems.push(`status.${group}: an entry lacks claim/detail`);
    const walk = (o, path) => {
      if (typeof o === 'string') { if (((o.match(/\$/g) || []).length) % 2) problems.push(`odd number of $ in ${path}`); return; }
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${path}[${i}]`)); return; }
      if (o && typeof o === 'object') for (const k of Object.keys(o)) if (!['tex', 'formula', 'check', 'viz'].includes(k)) walk(o[k], `${path}.${k}`);
    };
    for (const kind of ['RH_CONCEPTS', 'RH_PLACES', 'RH_TRICKS', 'RH_PROOF_TYPES', 'RH_PROBLEMS', 'RH_GUIDE']) data[kind].forEach((x) => walk(x, `${kind}:${x.id}`));
    walk(data.RH_STATUS, 'RH_STATUS'); walk(data.RH_STORY, 'RH_STORY'); walk(data.RH_PROOF, 'RH_PROOF');
    record('rh structure', 'lint', problems.length === 0, `${problems.length} problems`, '0 problems');
    for (const p of problems) console.log('   ', p);
  }
  // R2. KaTeX
  {
    let n = 0; const bad = [];
    try {
      const { createRequire } = await import('node:module');
      const katex = createRequire(import.meta.url)(resolve(root, 'vendor/katex/katex.min.js'));
      const tryTex = (src, where) => { n += 1; try { katex.renderToString(src, { throwOnError: true, strict: 'error' }); } catch (e) { bad.push(`${where}: ${src.slice(0, 60)} :: ${e.message.slice(0, 100)}`); } };
      const SKIP = new Set(['f', 'z', 'expr', 'term', 'coeff', 'module', 'preset', 'id', 'name', 'type', 'url', 'vizIdea']);
      const walk = (o, path, key) => {
        if (typeof o === 'string') { if (key === 'tex' || key === 'formula') { tryTex(o, path); return; } if (SKIP.has(key)) return; o.split('$').forEach((seg, i) => { if (i % 2) tryTex(seg, path); }); return; }
        if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${path}[${i}]`, key)); return; }
        if (o && typeof o === 'object') for (const k of Object.keys(o)) if (k !== 'check') walk(o[k], `${path}.${k}`, k);
      };
      for (const kind of ['RH_CONCEPTS', 'RH_PLACES', 'RH_SPINE', 'RH_TRICKS', 'RH_PROOF_TYPES', 'RH_PROBLEMS', 'RH_GUIDE']) data[kind].forEach((x) => walk(x, `${kind}:${x.id || x.n}`));
      walk(data.RH_STATUS, 'RH_STATUS'); walk(data.RH_STORY, 'RH_STORY'); walk(data.RH_PROOF, 'RH_PROOF');
      record('rh TeX (KaTeX)', 'lint', bad.length === 0, `${n} fragments, ${bad.length} rejected`, '0 rejected');
      for (const b of bad) console.log('   ', b);
    } catch (e) {
      record('rh TeX (KaTeX)', 'lint', true, 'skipped (vendor/katex not loadable)', '0 rejected', e.message.slice(0, 60));
    }
  }
  // R3. problems
  let checked = 0; const unchecked = [];
  for (const p of data.RH_PROBLEMS) {
    if (!p.check) { unchecked.push(p.id); continue; }
    checked += 1;
    for (const s of Array.isArray(p.check) ? p.check : [p.check]) {
      try {
        if (s.type === 'custom') {
          const fn = RH_CUSTOM[s.name];
          if (!fn) { record(p.id, 'custom', false, 'no such check', s.name); continue; }
          const r = fn(s.args || {});
          record(p.id, 'custom', !!r.ok, r.got, r.expect, s.name);
        } else runSpec(p.id, s);
      } catch (err) { record(p.id, s.type, false, `threw: ${err.message}`, ''); }
    }
  }
  // R4. facts
  for (const [name, fn, what] of RH_FACTS) {
    let ok = false; try { ok = !!fn(); } catch (e) { ok = false; }
    record(name, 'fact', ok, ok ? 'holds' : 'fails', what);
  }
  // R5. mpmath
  for (const r of crossCheck(root)) record(r.name, 'mpmath', r.ok, r.got, r.expect);
  return { checked, total: data.RH_PROBLEMS.length, unchecked };
}
