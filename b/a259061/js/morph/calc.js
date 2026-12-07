// js/morph/calc.js — a small complex calculator for checking the morph library. Pure: no DOM, imports only complex.js.
//
//   const f = compileExpr('1/(1 - z)');   f({ z: { re: 0.2, im: 0.1 } }) -> { re, im }
//
// Grammar: + - * / ^, unary minus, brackets, implicit product after a number or a closing bracket (2z, 2(z+1), (a)(b);
// never with a number on the right, so "1 000" and "1.2.3" are errors, not products),
// numbers, the constants i, e, pi, any other name as a variable, and
//   exp ln Log sin cos tan sinh cosh sqrt abs Arg conj re im fact
//   sum(n, a, b, expr)        expr summed for n = a .. b (whole numbers)
//   prod(n, a, b, expr)       the same as a product
//   d(z, expr)                the derivative of expr in z, by a central difference
//   int(t, a, b, expr)        the integral of expr for real t from a to b, by Simpson's rule
//   loop(z, c, r, expr)       the integral of expr once counterclockwise round the circle |z - c| = r
// ^ uses repeated multiplication for a whole-number exponent and the principal power exp(w Log a) otherwise.
// Used by tools/check-morphs.mjs and by the value boxes of the morph player.
import * as X from '../core/complex.js';

const C = (re, im = 0) => ({ re, im });
const FUNCS = {
  exp: X.exp, ln: X.log, Log: X.log, sin: X.sin, cos: X.cos, sqrt: X.sqrt, conj: X.conj,
  tan: (a) => X.div(X.sin(a), X.cos(a)),
  sinh: (a) => X.scale(X.sub(X.exp(a), X.exp(X.neg(a))), 0.5),
  cosh: (a) => X.scale(X.add(X.exp(a), X.exp(X.neg(a))), 0.5),
  abs: (a) => C(X.abs(a)), Arg: (a) => C(X.Arg(a)), re: (a) => C(a.re), im: (a) => C(a.im),
  fact: (a) => {
    const n = Math.round(a.re);
    if (!(n >= 0)) return C(NaN);
    if (n > 170) return C(Infinity);          // 171! is past the largest double: no need to count up to n
    let p = 1;
    for (let k = 2; k <= n; k++) p *= k;
    return C(p);
  },
};
const BINDERS = new Set(['sum', 'prod', 'd', 'int', 'loop']);
const CONSTS = { i: C(0, 1), e: C(Math.E), pi: C(Math.PI) };
const MAX_TERMS = 1e5;   // sum( and prod( refuse more terms than this (a typed 1e9 would freeze the page)
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);   // "constructor" and "toString" are not names of ours

function tokenize(src) {
  const out = [];
  const re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_]*)|(.))/gy;
  let m;
  while ((m = re.exec(src)) && m[0] !== '') {
    if (m[1] !== undefined) out.push({ t: 'num', v: parseFloat(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'id', v: m[2] });
    else if (m[3] !== undefined && m[3].trim()) out.push({ t: 'op', v: m[3] === '−' ? '-' : m[3] });
  }
  return out;
}

function power(a, b) {
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 4096) return X.pow(a, b.re);
  return X.powc(a, b);
}

export function compileExpr(src) {
  const toks = tokenize(String(src));
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;
  const eat = (v) => { if (!isOp(v)) throw new Error(`expected "${v}" at token ${p} in: ${src}`); p++; };

  function expr() {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = toks[p++].v;
      const a = left;
      const b = term();
      left = op === '+' ? (env) => X.add(a(env), b(env)) : (env) => X.sub(a(env), b(env));
    }
    return left;
  }
  function startsAtom() {
    const t = peek();
    return !!t && (t.t === 'id' || (t.t === 'op' && t.v === '('));
  }
  function term() {
    let left = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = toks[p++].v;
        const a = left;
        const b = unary();
        left = op === '*' ? (env) => X.mul(a(env), b(env)) : (env) => X.div(a(env), b(env));
      } else if (startsAtom()) {
        const a = left;
        const b = pow();
        left = (env) => X.mul(a(env), b(env));
      } else return left;
    }
  }
  function unary() {
    if (isOp('-')) { p++; const a = unary(); return (env) => X.neg(a(env)); }
    if (isOp('+')) { p++; return unary(); }
    return pow();
  }
  function pow() {
    const base = atom();
    if (isOp('^')) { p++; const ex = unary(); return (env) => power(base(env), ex(env)); }
    return base;
  }
  function binder(name) {
    eat('(');
    const v = toks[p++];
    if (!v || v.t !== 'id') throw new Error(`${name}( needs a variable name first in: ${src}`);
    eat(',');
    let a = null;
    let b = null;
    let body;
    if (name === 'd') body = expr();
    else { a = expr(); eat(','); b = expr(); eat(','); body = expr(); }
    eat(')');
    const withVar = (env, val) => body({ ...env, [v.v]: val });
    if (name === 'sum' || name === 'prod') {
      return (env) => {
        let acc = name === 'sum' ? C(0) : C(1);
        const lo = Math.round(a(env).re);
        const hi = Math.round(b(env).re);
        if (!(hi - lo <= MAX_TERMS)) throw new Error(`${name}( from ${lo} to ${hi} has too many terms in: ${src}`);
        for (let k = lo; k <= hi; k++) acc = name === 'sum' ? X.add(acc, withVar(env, C(k))) : X.mul(acc, withVar(env, C(k)));
        return acc;
      };
    }
    if (name === 'd') {
      return (env) => {
        const z = env[v.v];
        const hh = 1e-5;
        const f = (dz) => withVar(env, X.add(z, dz));
        // Richardson on two central differences, along the real direction (the function is assumed analytic).
        const d1 = X.scale(X.sub(f(C(hh)), f(C(-hh))), 1 / (2 * hh));
        const d2 = X.scale(X.sub(f(C(2 * hh)), f(C(-2 * hh))), 1 / (4 * hh));
        return X.add(d1, X.scale(X.sub(d1, d2), 1 / 3));
      };
    }
    if (name === 'int') {
      return (env) => {
        const lo = a(env).re;
        const hi = b(env).re;
        const n = 2000;
        const hh = (hi - lo) / n;
        let acc = C(0);
        for (let k = 0; k <= n; k++) acc = X.add(acc, X.scale(withVar(env, C(lo + k * hh)), k === 0 || k === n ? 1 : k % 2 ? 4 : 2));
        return X.scale(acc, hh / 3);
      };
    }
    // loop(z, c, r, expr): z = c + r e^{it}, dz = i r e^{it} dt
    return (env) => {
      const c = a(env);
      const r = b(env).re;
      const n = 4000;
      let acc = C(0);
      for (let k = 0; k < n; k++) {
        const e = X.expi((2 * Math.PI * k) / n);
        acc = X.add(acc, X.mul(withVar(env, X.add(c, X.scale(e, r))), X.mul(C(0, r), e)));
      }
      return X.scale(acc, (2 * Math.PI) / n);
    };
  }
  function atom() {
    const t = toks[p++];
    if (!t) throw new Error(`unexpected end of: ${src}`);
    if (t.t === 'num') return () => C(t.v);
    if (t.t === 'op' && t.v === '(') { const a = expr(); eat(')'); return a; }
    if (t.t === 'op' && t.v === '|') { const a = expr(); eat('|'); return (env) => C(X.abs(a(env))); }
    if (t.t === 'id') {
      if (BINDERS.has(t.v) && isOp('(')) return binder(t.v);
      if (own(FUNCS, t.v) && isOp('(')) { p++; const a = expr(); eat(')'); const f = FUNCS[t.v]; return (env) => f(a(env)); }
      if (own(CONSTS, t.v)) { const c = CONSTS[t.v]; return (env) => (env && own(env, t.v) && env[t.v] !== undefined ? env[t.v] : c); }
      return (env) => {
        const v = env && own(env, t.v) ? env[t.v] : undefined;
        if (v === undefined) throw new Error(`no value for "${t.v}" in: ${src}`);
        return typeof v === 'number' ? C(v) : v;
      };
    }
    throw new Error(`unexpected "${t.v}" in: ${src}`);
  }
  const f = expr();
  if (p < toks.length) throw new Error(`unexpected "${toks[p].v}" at token ${p} in: ${src}`);
  return f;
}

// A constant such as "1 + i" or "2e^(i pi/3)" -> { re, im }, or null when it does not parse or is not finite.
export function parseValue(src) {
  try {
    const v = compileExpr(String(src).replace(/(\d|\))\s*i\b/g, '$1*i'))({});
    return Number.isFinite(v.re) && Number.isFinite(v.im) ? v : null;
  } catch { return null; }
}
