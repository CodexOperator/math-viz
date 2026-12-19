// js/viz/zeta-lib.js — ζ(s) in plain double precision for the RH widgets (offline). The same Euler-Maclaurin
// method as tools/lib/zeta.mjs (which tools/check-rh.mjs verifies against mpmath). Owner: UI agent.
const C = (re, im = 0) => ({ re, im });
const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };

// n^(−s) for a positive real n: modulus n^(−Re s), angle −(Im s) ln n.
export function npow(n, s) {
  const ln = Math.log(n);
  const m = Math.exp(-s.re * ln);
  return C(m * Math.cos(-s.im * ln), m * Math.sin(-s.im * ln));
}

const B2K_OVER_FACT = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000, 1 / 74724249600,
  -3617 / 10670622842880000, 43867 / 5109094217170944000, -174611 / 802857662698291200000];

// Valid for every s except 1.
export function zeta(s) {
  const N = Math.max(24, Math.ceil(Math.abs(s.im)) + Math.ceil(Math.abs(s.re)) + 24);
  let sum = C(0, 0);
  for (let n = 1; n < N; n += 1) { const p = npow(n, s); sum = C(sum.re + p.re, sum.im + p.im); }
  const Ns = npow(N, s);
  const tail = div(mul(Ns, C(N, 0)), C(s.re - 1, s.im));
  sum = C(sum.re + tail.re + Ns.re / 2, sum.im + tail.im + Ns.im / 2);
  let rising = C(s.re, s.im);
  let power = C(Ns.re / N, Ns.im / N);
  for (let k = 1; k <= B2K_OVER_FACT.length; k += 1) {
    const term = mul(rising, power);
    sum = C(sum.re + term.re * B2K_OVER_FACT[k - 1], sum.im + term.im * B2K_OVER_FACT[k - 1]);
    rising = mul(rising, mul(C(s.re + 2 * k - 1, s.im), C(s.re + 2 * k, s.im)));
    power = C(power.re / (N * N), power.im / (N * N));
  }
  return sum;
}

// Imaginary parts of the first non-trivial zeros (tools/check-rh.mjs recomputes these).
export const ZEROS = [14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832];
