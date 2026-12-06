// js/morph/fmt.js — numbers as TeX for the "plug in values" track of a morph. Pure.
//   F.n(x)        a real number, at most 3 decimals: 2, -0.5, 1.414
//   F.c(z)        a complex number: 3, 2i, -i, 1 + 2i, 0.2 - 0.6i
//   F.p(z)        the same in brackets when it has two parts or a leading minus (safe inside a product)
//   F.g(z)        the same in brackets only when it has two parts (safe at the start of a sum)
//   F.b(z)        the base of a power: bare only for a real number >= 0 or for i, else \left( \right)
//   F.t(z)        a term with its sign, for use after another term: "+ 2", "- 0.5i", "+ (1 + i)"
//   F.m(z)        the same term taken away: "- 2", "+ 0.5i", "- (1 + i)", "- 0"
//   F.s(x)        a real number with its sign, for use after another term: "+ 2", "- 0.5"
//   F.ci(y)       the imaginary term y i, sign attached: "i", "-2i", "0i"
//   F.si(y)       the same with its sign apart, for use after the real part: "+ i", "- 2i", "+ 0i"
//   F.ang(t)      an angle as a multiple of pi when it is a simple one (pi/4, -2pi/3), else decimals
//   F.angp(t)     the same, in brackets when it is negative (safe after i, cos, sin)
//   F.root(x)     sqrt of a whole number, with square factors taken out: 5, \sqrt{2}, 3\sqrt{2}
//   F.rootb(x)    the same as the base of a power: in brackets when a root sign is left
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
export function g(z, d = 3) {
  z = typeof z === 'number' ? { re: z, im: 0 } : z;
  const two = round(z.re, d) !== 0 && round(z.im, d) !== 0;
  return two ? `(${c(z, d)})` : c(z, d);
}
export function b(z, d = 3) {
  z = typeof z === 'number' ? { re: z, im: 0 } : z;
  const str = c(z, d);
  const bare = str === 'i' || (round(z.im, d) === 0 && round(z.re, d) >= 0);
  return bare ? str : `\\left(${str}\\right)`;
}
export function t(z, d = 3) {
  const str = g(z, d);
  return str.startsWith('-') ? `- ${str.slice(1)}` : `+ ${str}`;
}
export function m(z, d = 3) {
  const str = g(z, d);
  return str.startsWith('-') ? `+ ${str.slice(1)}` : `- ${str}`;
}
const iu = (y, d) => { const r = Math.abs(round(y, d)); return `${r === 1 ? '' : n(r, d)}i`; };
export const ci = (y, d = 3) => `${round(y, d) < 0 ? '-' : ''}${iu(y, d)}`;
export const si = (y, d = 3) => `${round(y, d) < 0 ? '-' : '+'} ${iu(y, d)}`;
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
export const angp = (t) => { const str = ang(t); return str.startsWith('-') ? `\\left(${str}\\right)` : str; };
export function root(x) {
  const r = Math.sqrt(x);
  if (Math.abs(r - Math.round(r)) < 1e-9) return n(Math.round(r));
  if (Math.abs(x - Math.round(x)) < 1e-9 && x > 0 && x < 1e9) {
    let rest = Math.round(x);
    let out = 1;
    for (let k = 2; k * k <= rest; k++) while (rest % (k * k) === 0) { rest /= k * k; out *= k; }
    return `${out === 1 ? '' : out}\\sqrt{${rest}}`;
  }
  return n(r);
}
export const rootb = (x) => { const str = root(x); return str.includes('sqrt') ? `\\left(${str}\\right)` : str; };
export const F = { n, c, p, g, b, t, m, s, ci, si, ang, angp, root, rootb, isReal, X };
