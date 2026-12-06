// js/morph/fmt.js — numbers as TeX for the "plug in values" track of a morph. Pure.
//   F.n(x)        a real number, at most 3 decimals: 2, -0.5, 1.414
//   F.c(z)        a complex number: 3, 2i, -i, 1 + 2i, 0.2 - 0.6i
//   F.p(z)        the same in brackets when it has two parts or a leading minus (safe inside a product)
//   F.s(x)        a real number with its sign, for use after another term: "+ 2", "- 0.5"
//   F.ang(t)      an angle as a multiple of pi when it is a simple one (pi/4, -2pi/3), else decimals
//   F.root(x)     sqrt of a whole number left as a root when it is not a perfect square: \sqrt{2}, 5
import * as X from '../core/complex.js';

const round = (x, d = 3) => { const p = 10 ** d; const r = Math.round(x * p) / p; return Object.is(r, -0) ? 0 : r; };
export const n = (x, d = 3) => {
  if (!Number.isFinite(x)) return '\\text{undefined}';
  const r = round(x, d);
  return String(r);
};
export const isReal = (z) => Math.abs(z.im) < 5e-10;
export function c(z, d = 3) {
  z = typeof z === 'number' ? { re: z, im: 0 } : z;
  const re = round(z.re, d);
  const im = round(z.im, d);
  const unit = (v) => (Math.abs(v) === 1 ? '' : n(Math.abs(v), d));
  if (im === 0) return n(re, d);
  if (re === 0) return `${im < 0 ? '-' : ''}${unit(im)}i`;
  return `${n(re, d)} ${im < 0 ? '-' : '+'} ${unit(im)}i`;
}
export function p(z, d = 3) {
  z = typeof z === 'number' ? { re: z, im: 0 } : z;
  const s = c(z, d);
  const two = round(z.re, d) !== 0 && round(z.im, d) !== 0;
  return two || s.startsWith('-') ? `(${s})` : s;
}
export const s = (x, d = 3) => `${round(x, d) < 0 ? '-' : '+'} ${n(Math.abs(x), d)}`;
export function ang(t) {
  for (const den of [1, 2, 3, 4, 6, 8, 12]) {
    const k = (t / Math.PI) * den;
    if (Math.abs(k - Math.round(k)) < 1e-9) {
      const num = Math.round(k);
      if (num === 0) return '0';
      const top = `${num < 0 ? '-' : ''}${Math.abs(num) === 1 ? '' : Math.abs(num)}\\pi`;
      return den === 1 ? top : `${num < 0 ? '-' : ''}\\tfrac{${Math.abs(num) === 1 ? '' : Math.abs(num)}\\pi}{${den}}`;
    }
  }
  return n(t);
}
export function root(x) {
  const r = Math.sqrt(x);
  if (Math.abs(r - Math.round(r)) < 1e-9) return n(Math.round(r));
  if (Math.abs(x - Math.round(x)) < 1e-9 && x > 0) return `\\sqrt{${Math.round(x)}}`;
  return n(r);
}
export const F = { n, c, p, s, ang, root, isReal, X };
