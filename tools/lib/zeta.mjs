// tools/lib/zeta.mjs — the Riemann zeta function and friends in plain double precision, for tools/check-rh.mjs.
// No dependencies. Owner: CONTENT agent. Complex numbers are { re, im } as in cx.mjs.
//
// Two independent methods for zeta, so one can check the other:
//   zeta(s)        Euler-Maclaurin summation: valid for every s except 1 (the cut-off N grows with |Im s|)
//   zetaBorwein(s) Borwein's algorithm for the alternating eta series, then zeta = eta / (1 - 2^(1-s)): Re s > 0
// Also: complex Gamma (Lanczos), the completed xi, Hardy's Z and theta, zeros on the critical line, an alternating
// series accelerator (Cohen, Rodriguez Villegas, Zagier) for L(s, chi_4), li(x), a prime sieve and von Mangoldt.
import * as X from './cx.mjs';

const C = X.C;
const PI = Math.PI;
export const EULER_GAMMA = 0.5772156649015329;

// n^(-s) for a positive real n: modulus n^(-Re s), angle -(Im s) ln n.
export function npow(n, s) {
  const ln = Math.log(n);
  const m = Math.exp(-s.re * ln);
  return C(m * Math.cos(-s.im * ln), m * Math.sin(-s.im * ln));
}

// B_2k / (2k)! for k = 1..10
const B2K_OVER_FACT = [
  1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000, 1 / 74724249600,
  -3617 / 10670622842880000, 43867 / 5109094217170944000, -174611 / 802857662698291200000,
];

// Euler-Maclaurin: sum_{n<N} n^-s + N^(1-s)/(s-1) + N^-s/2 + sum_k B_2k/(2k)! s(s+1)...(s+2k-2) N^(-s-2k+1).
export function zeta(s, opts = {}) {
  const N = opts.N || Math.max(24, Math.ceil(Math.abs(s.im)) + Math.ceil(Math.abs(s.re)) + 24);
  let sum = C(0, 0);
  for (let n = 1; n < N; n += 1) sum = X.add(sum, npow(n, s));
  const Ns = npow(N, s);
  sum = X.add(sum, X.div(X.mul(Ns, C(N, 0)), C(s.re - 1, s.im)));
  sum = X.add(sum, C(Ns.re / 2, Ns.im / 2));
  // rising product s(s+1)...(s+2k-2) and N^(-s-2k+1)
  let rising = C(s.re, s.im);
  let power = C(Ns.re / N, Ns.im / N);
  for (let k = 1; k <= B2K_OVER_FACT.length; k += 1) {
    const term = X.mul(rising, power);
    sum = X.add(sum, C(term.re * B2K_OVER_FACT[k - 1], term.im * B2K_OVER_FACT[k - 1]));
    rising = X.mul(rising, X.mul(C(s.re + 2 * k - 1, s.im), C(s.re + 2 * k, s.im)));
    power = C(power.re / (N * N), power.im / (N * N));
  }
  return sum;
}

// Borwein (1995), algorithm 2. d_k = n * sum_{i<=k} (n+i-1)! 4^i / ((n-i)! (2i)!).
const borweinCache = new Map();
function borweinD(n) {
  if (borweinCache.has(n)) return borweinCache.get(n);
  const d = new Array(n + 1);
  let term = 1; // i = 0: (n-1)!/n! * n = 1
  let acc = 0;
  for (let i = 0; i <= n; i += 1) {
    if (i > 0) term = term * 4 * (n + i - 1) * (n - i + 1) / ((2 * i) * (2 * i - 1));
    acc += term;
    d[i] = acc;
  }
  borweinCache.set(n, d);
  return d;
}
export function eta(s, n = 0) {
  const nn = n || Math.min(350, Math.max(40, Math.ceil(1.3 * Math.abs(s.im)) + 40)); // good for |Im s| up to about 200
  const d = borweinD(nn);
  let sum = C(0, 0);
  for (let k = 0; k < nn; k += 1) {
    const w = (k % 2 ? -1 : 1) * (d[k] / d[nn] - 1);
    const p = npow(k + 1, s);
    sum = X.add(sum, C(w * p.re, w * p.im));
  }
  return C(-sum.re, -sum.im);
}
export function zetaBorwein(s, n = 0) {
  const two = npow(2, C(s.re - 1, s.im)); // 2^(1-s)
  return X.div(eta(s, n), C(1 - two.re, -two.im));
}

// zeta'(s) by a central difference along the real direction (zeta is analytic, any direction gives the same answer).
export function zetaPrime(s, h = 1e-5) {
  const a = zeta(C(s.re + h, s.im));
  const b = zeta(C(s.re - h, s.im));
  return C((a.re - b.re) / (2 * h), (a.im - b.im) / (2 * h));
}
export const logDerivZeta = (s) => X.div(zetaPrime(s), zeta(s));

// Complex Gamma, Lanczos g = 7, n = 9, with the reflection formula for Re z < 1/2.
const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function gamma(z) {
  if (z.re < 0.5) {
    const sinpz = X.sin(C(PI * z.re, PI * z.im));
    return X.div(C(PI, 0), X.mul(sinpz, gamma(C(1 - z.re, -z.im))));
  }
  const w = C(z.re - 1, z.im);
  let a = C(LG[0], 0);
  for (let i = 1; i < 9; i += 1) a = X.add(a, X.div(C(LG[i], 0), C(w.re + i, w.im)));
  const t = C(w.re + 7.5, w.im);
  // sqrt(2 pi) t^(w + 1/2) e^(-t) a
  const tpow = X.exp(X.mul(C(w.re + 0.5, w.im), X.Log(t)));
  return X.mul(C(Math.sqrt(2 * PI), 0), X.mul(tpow, X.mul(X.exp(C(-t.re, -t.im)), a)));
}

// xi(s) = pi^(-s/2) Gamma(s/2) zeta(s): the completed zeta of the functional equation xi(s) = xi(1 - s).
export function xi(s) {
  const half = C(s.re / 2, s.im / 2);
  const piPow = X.exp(C(-half.re * Math.log(PI), -half.im * Math.log(PI)));
  return X.mul(piPow, X.mul(gamma(half), zeta(s)));
}

// Riemann-Siegel theta and Hardy's Z: Z(t) = e^(i theta(t)) zeta(1/2 + it) is real, and its zeros are the zeros on the line.
export function theta(t) {
  const g = gamma(C(0.25, t / 2));
  return Math.atan2(g.im, g.re) - (t / 2) * Math.log(PI);
}
export function hardyZ(t) {
  const z = zeta(C(0.5, t));
  const th = theta(t);
  return z.re * Math.cos(th) - z.im * Math.sin(th); // real part of e^(i theta) zeta; the imaginary part is ~0
}

// The first `count` zeros 1/2 + i t on the critical line: scan Z(t) for sign changes, then bisect.
export function zetaZeros(count, step = 0.05) {
  const out = [];
  let t0 = 9; let z0 = hardyZ(t0);
  while (out.length < count && t0 < 5000) {
    const t1 = t0 + step; const z1 = hardyZ(t1);
    if (z0 === 0 || z0 * z1 < 0) {
      let a = t0; let b = t1; let fa = z0;
      for (let k = 0; k < 60; k += 1) {
        const m = (a + b) / 2; const fm = hardyZ(m);
        if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
      }
      out.push((a + b) / 2);
    }
    t0 = t1; z0 = z1;
  }
  return out;
}

// Riemann-von Mangoldt main term for the number of zeros with 0 < Im s <= T.
export const zeroCountMain = (T) => (T / (2 * PI)) * Math.log(T / (2 * PI)) - T / (2 * PI) + 7 / 8;

// Cohen, Rodriguez Villegas, Zagier: sum_{k>=0} (-1)^k a(k) from n terms, error about (3 + sqrt 8)^(-n).
export function altSum(a, n = 60) {
  let d = Math.pow(3 + Math.sqrt(8), n); d = (d + 1 / d) / 2;
  let b = -1; let c = -d; let s = C(0, 0);
  for (let k = 0; k < n; k += 1) {
    c = b - c;
    const ak = a(k);
    s = X.add(s, C(c * ak.re, c * ak.im));
    b = (k + n) * (k - n) * b / ((k + 0.5) * (k + 1));
  }
  return C(s.re / d, s.im / d);
}
// L(s, chi_4) = 1 - 3^-s + 5^-s - 7^-s + ...   (chi_4(n) = 1, 0, -1, 0 for n = 1, 2, 3, 0 mod 4)
export const Lchi4 = (s, n = 0) => altSum((k) => npow(2 * k + 1, s), n || Math.max(60, Math.ceil(1.3 * Math.abs(s.im)) + 60));

// li(x) = gamma + ln ln x + sum_{k>=1} (ln x)^k / (k k!)   (the principal-value logarithmic integral from 0)
export function li(x) {
  const L = Math.log(x);
  let sum = EULER_GAMMA + Math.log(L);
  let term = 1;
  for (let k = 1; k < 400; k += 1) {
    term *= L / k;
    sum += term / k;
    if (term / k < 1e-17 * Math.abs(sum)) break;
  }
  return sum;
}

// Odd-only sieve. primesUpTo(n) -> Int32Array of primes; primeCount(n) -> pi(n) without storing them.
export function sieve(n) {
  const half = (n >> 1) + 1; // index j stands for 2j + 1
  const comp = new Uint8Array(half);
  for (let i = 3; i * i <= n; i += 2) if (!comp[i >> 1]) for (let j = i * i; j <= n; j += 2 * i) comp[j >> 1] = 1;
  return comp;
}
export function primesUpTo(n) {
  if (n < 2) return [];
  const comp = sieve(n);
  const out = [2];
  for (let i = 3; i <= n; i += 2) if (!comp[i >> 1]) out.push(i);
  return out;
}
export function primeCount(n) {
  if (n < 2) return 0;
  const comp = sieve(n);
  let c = 1;
  for (let i = 3; i <= n; i += 2) if (!comp[i >> 1]) c += 1;
  return c;
}

// Chebyshev psi(x) = sum of ln p over prime powers p^k <= x, and the proof's ramp statistic
// G(y) = sum_{n<=y} Lambda(n) (y/n - 1) - y (ln y - 1 - gamma).
export function chebyshevPsi(x) {
  let s = 0;
  for (const p of primesUpTo(Math.floor(x))) { const lp = Math.log(p); for (let q = p; q <= x; q *= p) s += lp; }
  return s;
}
export function rampG(y) {
  let s = 0;
  for (const p of primesUpTo(Math.floor(y))) { const lp = Math.log(p); for (let q = p; q <= y; q *= p) s += lp * (y / q - 1); }
  return s - y * (Math.log(y) - 1 - EULER_GAMMA);
}

// Sum of divisors.
export function sigma(n) {
  let s = 0;
  for (let d = 1; d * d <= n; d += 1) if (n % d === 0) { s += d; if (d * d !== n) s += n / d; }
  return s;
}

// (1/2 pi i) * integral of f around the rectangle [x0, x1] x [y0, y1], counterclockwise, composite Simpson per side.
export function rectangleCount(f, x0, x1, y0, y1, perUnit = 200) {
  const sides = [
    [C(x0, y0), C(x1, y0)], [C(x1, y0), C(x1, y1)], [C(x1, y1), C(x0, y1)], [C(x0, y1), C(x0, y0)],
  ];
  let total = C(0, 0);
  for (const [a, b] of sides) {
    const d = X.sub(b, a);
    const len = X.abs(d);
    let N = Math.max(40, Math.ceil(len * perUnit)); if (N % 2) N += 1;
    let acc = C(0, 0);
    for (let k = 0; k <= N; k += 1) {
      const w = k === 0 || k === N ? 1 : k % 2 ? 4 : 2;
      const z = C(a.re + d.re * k / N, a.im + d.im * k / N);
      const v = f(z);
      acc = C(acc.re + w * v.re, acc.im + w * v.im);
    }
    total = X.add(total, X.mul(C(acc.re / (3 * N), acc.im / (3 * N)), d));
  }
  // divide by 2 pi i
  return C(total.im / (2 * PI), -total.re / (2 * PI));
}
