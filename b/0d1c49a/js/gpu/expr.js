// js/gpu/expr.js — a tiny compiler from the site's f(z) language to shader code.
//
//   parse.js AST  ->  lower()  ->  a flat list of steps (IR)  ->  emit(ir, 'wgsl' | 'glsl')   a shader function
//                                                              ->  evalIR(ir, z)               the same steps in JS
//
// The JS evaluator runs the very steps the shader runs, with the same formulas as the shader library below (LIB).
// tools/check-gpu.mjs compares it with js/core/complex.js (through js/core/parse.js) on a grid of points, in double
// precision and again rounded to single precision at every step, the way a GPU computes.
//
// Pure module: imports only complex.js and parse.js, touches no DOM, runs in Node.
//
// What it knows: + - * /, powers, exp, log (principal), sin, cos, sqrt (principal), conj, Re, Im, abs, arg / Arg, the
// names z, x, y, i, e, pi, and zeta (not in parse.js: use ZETA_AST, or the source 'zeta(z)' through astOf()).
//
// Where the GPU differs from the CPU, said plainly:
//   - A GPU computes in single precision: about 7 digits. Zoomed in past a span of ~1e-4 times the distance from 0 the
//     picture breaks into blocks; the callers switch back to the CPU there. e^z overflows past Re z = 88 (CPU: 709).
//   - A point where the CPU gives "undefined" (1/0, 0^-1) is one grey pixel on the CPU and a pole-white pixel here.
//   - z^w with a w that is not a constant always uses exp(w log z), also where w happens to be a whole number.
//   - zeta is Euler-Maclaurin with 40 terms and four Bernoulli corrections for Re s >= 0, and the functional equation
//     left of that. In single precision it is good to about four digits for -6 <= Re s <= 6, |Im s| <= 60 (the
//     numbers tools/check-gpu.mjs prints). Past |Im s| of about 100 the 40 terms are too few and the picture is wrong.

import { add, sub, mul, div, neg, conj, inv, pow, powc, exp, log, sqrt, sin, cos, abs, Arg } from '../core/complex.js';
import { parse } from '../core/parse.js';

const VAR_Z = { type: 'var', name: 'z' };
export const ZETA_AST = Object.freeze({ type: 'call', name: 'zeta', arg: VAR_Z });
export const ZETA_SRC = 'zeta(z)';

const astCache = new Map();
/** Source text -> AST. The parse.js grammar, plus the one extra source 'zeta(z)'. Throws ParseError. */
export function astOf(src) {
  const key = String(src).trim();
  if (key === ZETA_SRC || key === 'zeta(s)') return ZETA_AST;
  if (astCache.has(key)) return astCache.get(key);
  const ast = parse(key);
  if (astCache.size > 64) astCache.delete(astCache.keys().next().value);
  astCache.set(key, ast);
  return ast;
}

// ----- lowering ---------------------------------------------------------------------------------------------------

const CALL_FOLD = {
  conj, exp, log, sqrt, sin, cos,
  Re: (w) => ({ re: w.re, im: 0 }),
  Im: (w) => ({ re: w.im, im: 0 }),
  abs: (w) => ({ re: abs(w), im: 0 }),
  arg: (w) => ({ re: Arg(w), im: 0 }),
  Arg: (w) => ({ re: Arg(w), im: 0 }),
};
const CALL_OP = { conj: 'conj', exp: 'exp', log: 'log', sqrt: 'sqrt', sin: 'sin', cos: 'cos', Re: 're', Im: 'im', abs: 'abs', arg: 'arg', Arg: 'arg', zeta: 'zeta' };
const BIN_FOLD = { '+': add, '-': sub, '*': mul, '/': div };
const BIN_OP = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div' };
const MAX_CHAIN = 32;   // whole-number powers up to this are written out as multiplications

/** AST -> { steps, result, zeta }. Each step is { op, a, b, c }: a and b are step indices, c a constant { re, im }. */
export function lower(ast) {
  const steps = [];
  let usesZeta = false;
  const push = (op, a = -1, b = -1, c = null) => { steps.push({ op, a, b, c }); return steps.length - 1; };
  const K = (c) => ({ c: { re: +c.re, im: +c.im } });
  const id = (v) => (v.c ? push('const', -1, -1, v.c) : v.id);

  function powInt(base, n) {
    if (n === 0) return K({ re: 1, im: 0 });
    const b = id(base);
    let e = Math.abs(n);
    let result = -1;
    let sq = b;
    while (e > 0) {                       // the same square-and-multiply as complex.js pow()
      if (e % 2 === 1) result = result < 0 ? sq : push('mul', result, sq);
      e = Math.floor(e / 2);
      if (e > 0) sq = push('mul', sq, sq);
    }
    return { id: n < 0 ? push('inv', result) : result };
  }

  function go(node) {
    switch (node.type) {
      case 'num': return K({ re: node.value, im: 0 });
      case 'const':
        if (node.name === 'i') return K({ re: 0, im: 1 });
        return K({ re: node.name === 'e' ? Math.E : Math.PI, im: 0 });
      case 'var':
        if (node.name === 'z') return { id: push('z') };
        return { id: push(node.name === 'x' ? 're' : 'im', push('z')) };
      case 'neg': {
        const a = go(node.arg);
        return a.c ? K(neg(a.c)) : { id: push('neg', a.id) };
      }
      case 'call': {
        const a = go(node.arg);
        if (node.name === 'zeta') { usesZeta = true; return { id: push('zeta', id(a)) }; }
        if (!CALL_OP[node.name]) throw new Error(`the GPU compiler does not know the function "${node.name}"`);
        return a.c ? K(CALL_FOLD[node.name](a.c)) : { id: push(CALL_OP[node.name], a.id) };
      }
      case 'bin': {
        const L = go(node.left);
        const R = go(node.right);
        if (node.op === '^') {
          const whole = R.c && R.c.im === 0 && Number.isInteger(R.c.re);
          if (L.c && R.c) return K(whole ? pow(L.c, R.c.re) : powc(L.c, R.c));
          if (whole && Math.abs(R.c.re) <= MAX_CHAIN) return powInt(L, R.c.re);
          return { id: push('powc', id(L), id(R)) };
        }
        if (!BIN_OP[node.op]) throw new Error(`the GPU compiler does not know the operator "${node.op}"`);
        if (L.c && R.c) return K(BIN_FOLD[node.op](L.c, R.c));
        return { id: push(BIN_OP[node.op], id(L), id(R)) };
      }
      default: throw new Error(`the GPU compiler does not know the node "${node && node.type}"`);
    }
  }
  const out = go(ast);
  return { steps, result: id(out), zeta: usesZeta };
}

// ----- emitting shader text ---------------------------------------------------------------------------------------

const BIG = 3.0e38;   // stands for "infinite": a single-precision number cannot hold more
// A constant as the shader holds it: an infinite part is +-BIG, and so is an undefined one (1/0 is pole-white here).
const clampC = (x) => (Number.isNaN(x) ? BIG : Math.max(-BIG, Math.min(BIG, x)));
function lit(x) {
  const v = clampC(x);
  const f = Math.fround(v);
  if (f === 0) return '0.0';
  let s = String(Number(f.toPrecision(9)));
  if (!/[.e]/.test(s)) s += '.0';
  else if (/e/.test(s) && !/\./.test(s)) s = s.replace('e', '.0e');
  return s.replace('e+', 'e');
}

const CALL_NAME = { conj: 'cconj', exp: 'cexp', log: 'clog', sqrt: 'csqrt', sin: 'csin', cos: 'ccos', re: 'cre', im: 'cim', abs: 'cabs', arg: 'carg', zeta: 'czeta', inv: 'cinv' };

/** The shader function `name(z) -> w` for this IR, in WGSL or GLSL. It needs LIB[lang] in front of it. */
export function emit(ir, lang, name = 'f') {
  const wgsl = lang === 'wgsl';
  const vec = wgsl ? 'vec2f' : 'vec2';
  const lines = [];
  ir.steps.forEach((s, i) => {
    let rhs;
    switch (s.op) {
      case 'z': rhs = 'z'; break;
      case 'const': rhs = `${vec}(${lit(s.c.re)}, ${lit(s.c.im)})`; break;
      case 'add': rhs = `t${s.a} + t${s.b}`; break;
      case 'sub': rhs = `t${s.a} - t${s.b}`; break;
      case 'neg': rhs = `-t${s.a}`; break;
      case 'mul': rhs = `cmul(t${s.a}, t${s.b})`; break;
      case 'div': rhs = `cdiv(t${s.a}, t${s.b})`; break;
      case 'powc': rhs = `cpow(t${s.a}, t${s.b})`; break;
      default: rhs = `${CALL_NAME[s.op]}(t${s.a})`;
    }
    lines.push(wgsl ? `  let t${i} = ${rhs};` : `  vec2 t${i} = ${rhs};`);
  });
  const head = wgsl ? `fn ${name}(z: vec2f) -> vec2f {` : `vec2 ${name}(vec2 z) {`;
  return `${head}\n${lines.join('\n')}\n  return t${ir.result};\n}\n`;
}

// ----- the shader library: complex arithmetic, zeta, and the house colours ----------------------------------------

// zeta: sum_{n < N} n^-s + N^(1-s)/(s-1) + N^-s/2 + sum_k B_2k/(2k)! * s(s+1)...(s+2k-2) * N^(-s-2k+1)
export const ZETA_N = 40;
export const ZETA_B = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600];
// Left of Re s = 0 the sum loses its digits to cancellation in single precision, so there zeta comes from the
// functional equation zeta(s) = 2^s pi^(s-1) sin(pi s/2) Gamma(1-s) zeta(1-s), with the four factors added as
// logarithms (sin and Gamma are each far outside single precision for |Im s| > 55; their product is not).
// log Gamma is Stirling's series after seven steps of Gamma(w) = Gamma(w+1)/w. Im s < 0 uses zeta(conj s) = conj zeta(s).
const HALF_LOG_TAU = 0.5 * Math.log(2 * Math.PI);

const GLSL = `
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) { float d = dot(b, b); return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / d; }
vec2 cinv(vec2 a) { float d = dot(a, a); return vec2(a.x, -a.y) / d; }
vec2 cconj(vec2 a) { return vec2(a.x, -a.y); }
vec2 cre(vec2 a) { return vec2(a.x, 0.0); }
vec2 cim(vec2 a) { return vec2(a.y, 0.0); }
// Arg as complex.js Arg() has it: never -pi, and on the real axis the sign of a zero imaginary part decides nothing.
float argOf(vec2 a) {
  if (a.y == 0.0) { return a.x < 0.0 ? PI : 0.0; }
  float t = atan(a.y, a.x);
  return t <= -PI ? PI : t;
}
vec2 cabs(vec2 a) { return vec2(length(a), 0.0); }
vec2 carg(vec2 a) { return vec2(argOf(a), 0.0); }
vec2 cexp(vec2 a) { return exp(a.x) * vec2(cos(a.y), sin(a.y)); }
vec2 clog(vec2 a) { return vec2(log(length(a)), argOf(a)); }
vec2 csqrt(vec2 a) {
  float r = length(a);
  if (r == 0.0) { return vec2(0.0); }
  float t = sqrt(0.5 * (r + abs(a.x)));
  if (a.x >= 0.0) { return vec2(t, a.y / (2.0 * t)); }
  return vec2(abs(a.y) / (2.0 * t), a.y < 0.0 ? -t : t);
}
vec2 csin(vec2 a) { return vec2(sin(a.x) * cosh(a.y), cos(a.x) * sinh(a.y)); }
vec2 ccos(vec2 a) { return vec2(cos(a.x) * cosh(a.y), -sin(a.x) * sinh(a.y)); }
vec2 cpow(vec2 a, vec2 w) {
  if (a.x == 0.0 && a.y == 0.0) {
    if (w.x == 0.0 && w.y == 0.0) { return vec2(1.0, 0.0); }
    if (w.x > 0.0) { return vec2(0.0); }
    return vec2(${lit(BIG)}, 0.0);
  }
  return cexp(cmul(w, clog(a)));
}
vec2 npow(float n, vec2 s) {
  float ln = log(n);
  float a = -s.y * ln;
  return exp(-s.x * ln) * vec2(cos(a), sin(a));
}
vec2 clgamma(vec2 w) {
  vec2 p = vec2(1.0, 0.0);
  for (int k = 0; k < 7; k++) { p = cmul(p, w + vec2(float(k), 0.0)); }
  vec2 v = w + vec2(7.0, 0.0);
  vec2 iv = cinv(v);
  vec2 iv2 = cmul(iv, iv);
  vec2 series = cmul(iv, vec2(${lit(1 / 12)}, 0.0) - cmul(iv2, vec2(${lit(1 / 360)}, 0.0) - iv2 * ${lit(1 / 1260)}));
  return cmul(v - vec2(0.5, 0.0), clog(v)) - v + vec2(${lit(HALF_LOG_TAU)}, 0.0) + series - clog(p);
}
vec2 zetaEM(vec2 s);
vec2 czeta(vec2 s0) {
  vec2 s = vec2(s0.x, abs(s0.y));
  vec2 r;
  if (s.x >= 0.0) {
    r = zetaEM(s);
  } else {
    float x = 0.5 * PI * s.x;
    float y = 0.5 * PI * s.y;
    vec2 u = exp(-2.0 * y) * vec2(cos(2.0 * x), sin(2.0 * x));
    vec2 logsin = vec2(y - ${lit(Math.LN2)}, 0.5 * PI - x) + clog(vec2(1.0, 0.0) - u);
    vec2 lc = s * ${lit(Math.LN2)} + (s - vec2(1.0, 0.0)) * ${lit(Math.log(Math.PI))} + logsin + clgamma(vec2(1.0, 0.0) - s);
    r = cmul(cexp(lc), zetaEM(vec2(1.0, 0.0) - s));
  }
  return vec2(r.x, s0.y < 0.0 ? -r.y : r.y);
}
vec2 zetaEM(vec2 s) {
  vec2 sum = vec2(1.0, 0.0);
  for (int n = 2; n < ${ZETA_N}; n++) { sum += npow(float(n), s); }
  vec2 ns = npow(${ZETA_N}.0, s);
  sum += cdiv(ns * ${ZETA_N}.0, s - vec2(1.0, 0.0)) + 0.5 * ns;
  vec2 rising = s;
  vec2 power = ns / ${ZETA_N}.0;
${ZETA_B.map((b, k) => `  sum += cmul(rising, power) * ${lit(b)};${k < ZETA_B.length - 1 ? `\n  rising = cmul(rising, cmul(s + vec2(${2 * k + 1}.0, 0.0), s + vec2(${2 * k + 2}.0, 0.0)));\n  power = power / ${ZETA_N * ZETA_N}.0;` : ''}`).join('\n')}
  return sum;
}
bool isBad(float x) { return isnan(x) || isinf(x); }
float hueChan(float h12, float off) {
  float k = mod(off + h12, 12.0);
  return clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}
// The colours of js/core/domaincolor.js colorXY(), step for step. rings: 1.0 draws the modulus rings.
vec3 houseColor(vec2 w, float rings) {
  if (isnan(w.x) || isnan(w.y)) { return vec3(128.0 / 255.0); }
  if (isinf(w.x) || isinf(w.y)) { return vec3(1.0); }
  float m = length(w);
  if (m == 0.0) { return vec3(0.0); }
  if (isinf(m)) { m = ${lit(BIG)}; }
  float l = 1.0 - 1.0 / (1.0 + sqrt(m));
  float lg = log2(m);
  l *= mix(1.0, 0.88 + 0.12 * fract(lg), rings);
  float h = atan(w.y, w.x) / TAU;
  if (h < 0.0) { h += 1.0; }
  float a = 0.8 * min(l, 1.0 - l);
  float h12 = h * 12.0;
  return vec3(l - a * hueChan(h12, 0.0), l - a * hueChan(h12, 8.0), l - a * hueChan(h12, 4.0));
}
`;

const WGSL = `
const PI: f32 = 3.141592653589793;
const TAU: f32 = 6.283185307179586;
fn cmul(a: vec2f, b: vec2f) -> vec2f { return vec2f(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
fn cdiv(a: vec2f, b: vec2f) -> vec2f { let d = dot(b, b); return vec2f(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / d; }
fn cinv(a: vec2f) -> vec2f { let d = dot(a, a); return vec2f(a.x, -a.y) / d; }
fn cconj(a: vec2f) -> vec2f { return vec2f(a.x, -a.y); }
fn cre(a: vec2f) -> vec2f { return vec2f(a.x, 0.0); }
fn cim(a: vec2f) -> vec2f { return vec2f(a.y, 0.0); }
// Arg as complex.js Arg() has it: never -pi, and on the real axis the sign of a zero imaginary part decides nothing.
fn argOf(a: vec2f) -> f32 {
  if (a.y == 0.0) { return select(0.0, PI, a.x < 0.0); }
  let t = atan2(a.y, a.x);
  return select(t, PI, t <= -PI);
}
fn cabs(a: vec2f) -> vec2f { return vec2f(length(a), 0.0); }
fn carg(a: vec2f) -> vec2f { return vec2f(argOf(a), 0.0); }
fn cexp(a: vec2f) -> vec2f { return exp(a.x) * vec2f(cos(a.y), sin(a.y)); }
fn clog(a: vec2f) -> vec2f { return vec2f(log(length(a)), argOf(a)); }
fn csqrt(a: vec2f) -> vec2f {
  let r = length(a);
  if (r == 0.0) { return vec2f(0.0); }
  let t = sqrt(0.5 * (r + abs(a.x)));
  if (a.x >= 0.0) { return vec2f(t, a.y / (2.0 * t)); }
  return vec2f(abs(a.y) / (2.0 * t), select(t, -t, a.y < 0.0));
}
fn csin(a: vec2f) -> vec2f { return vec2f(sin(a.x) * cosh(a.y), cos(a.x) * sinh(a.y)); }
fn ccos(a: vec2f) -> vec2f { return vec2f(cos(a.x) * cosh(a.y), -sin(a.x) * sinh(a.y)); }
fn cpow(a: vec2f, w: vec2f) -> vec2f {
  if (a.x == 0.0 && a.y == 0.0) {
    if (w.x == 0.0 && w.y == 0.0) { return vec2f(1.0, 0.0); }
    if (w.x > 0.0) { return vec2f(0.0); }
    return vec2f(${lit(BIG)}, 0.0);
  }
  return cexp(cmul(w, clog(a)));
}
fn npow(n: f32, s: vec2f) -> vec2f {
  let ln = log(n);
  let a = -s.y * ln;
  return exp(-s.x * ln) * vec2f(cos(a), sin(a));
}
fn clgamma(w: vec2f) -> vec2f {
  var p = vec2f(1.0, 0.0);
  for (var k: i32 = 0; k < 7; k++) { p = cmul(p, w + vec2f(f32(k), 0.0)); }
  let v = w + vec2f(7.0, 0.0);
  let iv = cinv(v);
  let iv2 = cmul(iv, iv);
  let series = cmul(iv, vec2f(${lit(1 / 12)}, 0.0) - cmul(iv2, vec2f(${lit(1 / 360)}, 0.0) - iv2 * ${lit(1 / 1260)}));
  return cmul(v - vec2f(0.5, 0.0), clog(v)) - v + vec2f(${lit(HALF_LOG_TAU)}, 0.0) + series - clog(p);
}
fn czeta(s0: vec2f) -> vec2f {
  let s = vec2f(s0.x, abs(s0.y));
  var r: vec2f;
  if (s.x >= 0.0) {
    r = zetaEM(s);
  } else {
    let x = 0.5 * PI * s.x;
    let y = 0.5 * PI * s.y;
    let u = exp(-2.0 * y) * vec2f(cos(2.0 * x), sin(2.0 * x));
    let logsin = vec2f(y - ${lit(Math.LN2)}, 0.5 * PI - x) + clog(vec2f(1.0, 0.0) - u);
    let lc = s * ${lit(Math.LN2)} + (s - vec2f(1.0, 0.0)) * ${lit(Math.log(Math.PI))} + logsin + clgamma(vec2f(1.0, 0.0) - s);
    r = cmul(cexp(lc), zetaEM(vec2f(1.0, 0.0) - s));
  }
  return vec2f(r.x, select(r.y, -r.y, s0.y < 0.0));
}
fn zetaEM(s: vec2f) -> vec2f {
  var sum = vec2f(1.0, 0.0);
  for (var n: i32 = 2; n < ${ZETA_N}; n++) { sum += npow(f32(n), s); }
  let ns = npow(${ZETA_N}.0, s);
  sum += cdiv(ns * ${ZETA_N}.0, s - vec2f(1.0, 0.0)) + 0.5 * ns;
  var rising = s;
  var power = ns / ${ZETA_N}.0;
${ZETA_B.map((b, k) => `  sum += cmul(rising, power) * ${lit(b)};${k < ZETA_B.length - 1 ? `\n  rising = cmul(rising, cmul(s + vec2f(${2 * k + 1}.0, 0.0), s + vec2f(${2 * k + 2}.0, 0.0)));\n  power = power / ${ZETA_N * ZETA_N}.0;` : ''}`).join('\n')}
  return sum;
}
// Not-a-number and infinity, read from the bits: WGSL has no isnan, and a compiler may assume there are none.
fn isNanF(x: f32) -> bool { let b = bitcast<u32>(x); return (b & 0x7f800000u) == 0x7f800000u && (b & 0x007fffffu) != 0u; }
fn isInfF(x: f32) -> bool { let b = bitcast<u32>(x); return (b & 0x7fffffffu) == 0x7f800000u; }
fn isBad(x: f32) -> bool { return (bitcast<u32>(x) & 0x7f800000u) == 0x7f800000u; }
fn hueChan(h12: f32, off: f32) -> f32 {
  let k = (off + h12) - 12.0 * floor((off + h12) / 12.0);
  return clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}
// The colours of js/core/domaincolor.js colorXY(), step for step. rings: 1.0 draws the modulus rings.
fn houseColor(w: vec2f, rings: f32) -> vec3f {
  if (isNanF(w.x) || isNanF(w.y)) { return vec3f(128.0 / 255.0); }
  if (isInfF(w.x) || isInfF(w.y)) { return vec3f(1.0); }
  var m = length(w);
  if (m == 0.0) { return vec3f(0.0); }
  if (isBad(m)) { m = ${lit(BIG)}; }
  var l = 1.0 - 1.0 / (1.0 + sqrt(m));
  let lg = log2(m);
  l *= mix(1.0, 0.88 + 0.12 * fract(lg), rings);
  var h = atan2(w.y, w.x) / TAU;
  if (h < 0.0) { h += 1.0; }
  let a = 0.8 * min(l, 1.0 - l);
  let h12 = h * 12.0;
  return vec3f(l - a * hueChan(h12, 0.0), l - a * hueChan(h12, 8.0), l - a * hueChan(h12, 4.0));
}
`;

export const LIB = Object.freeze({ glsl: GLSL, wgsl: WGSL });

// ----- the same steps in JS ---------------------------------------------------------------------------------------

// The shader library again, in JS. `F` rounds every result: Math.fround to mimic a GPU, or the identity for doubles.
function mirror(F) {
  const V = (x, y) => [F(x), F(y)];
  const len = (a) => F(Math.hypot(a[0], a[1]));
  const argOf = (a) => {
    if (a[1] === 0) return a[0] < 0 ? F(Math.PI) : 0;
    const t = F(Math.atan2(a[1], a[0]));
    return t <= -F(Math.PI) ? F(Math.PI) : t;
  };
  const cmul = (a, b) => V(F(F(a[0] * b[0]) - F(a[1] * b[1])), F(F(a[0] * b[1]) + F(a[1] * b[0])));
  const cdiv = (a, b) => {
    const d = F(F(b[0] * b[0]) + F(b[1] * b[1]));
    return V(F(F(a[0] * b[0]) + F(a[1] * b[1])) / d, F(F(a[1] * b[0]) - F(a[0] * b[1])) / d);
  };
  const cexp = (a) => { const m = F(Math.exp(a[0])); return V(m * F(Math.cos(a[1])), m * F(Math.sin(a[1]))); };
  const clog = (a) => V(Math.log(len(a)), argOf(a));
  const npow = (n, s) => {
    const ln = F(Math.log(n));
    const a = F(-s[1] * ln);
    const m = F(Math.exp(F(-s[0] * ln)));
    return V(m * F(Math.cos(a)), m * F(Math.sin(a)));
  };
  const cinv = (a) => { const d = F(F(a[0] * a[0]) + F(a[1] * a[1])); return V(a[0] / d, -a[1] / d); };
  const sub2 = (a, b) => V(a[0] - b[0], a[1] - b[1]);
  const add2 = (a, b) => V(a[0] + b[0], a[1] + b[1]);
  const clgamma = (w) => {
    let p = V(1, 0);
    for (let k = 0; k < 7; k++) p = cmul(p, V(w[0] + k, w[1]));
    const v = V(w[0] + 7, w[1]);
    const iv = cinv(v);
    const iv2 = cmul(iv, iv);
    const inner = sub2(V(F(1 / 360), 0), V(iv2[0] * F(1 / 1260), iv2[1] * F(1 / 1260)));
    const series = cmul(iv, sub2(V(F(1 / 12), 0), cmul(iv2, inner)));
    return sub2(add2(add2(sub2(cmul(V(v[0] - 0.5, v[1]), clog(v)), v), V(F(HALF_LOG_TAU), 0)), series), clog(p));
  };
  const zetaEM = (s) => {
    let sum = V(1, 0);
    for (let n = 2; n < ZETA_N; n++) { const p = npow(n, s); sum = V(sum[0] + p[0], sum[1] + p[1]); }
    const ns = npow(ZETA_N, s);
    const tail = cdiv(V(ns[0] * ZETA_N, ns[1] * ZETA_N), V(s[0] - 1, s[1]));
    sum = V(F(sum[0] + tail[0]) + F(0.5 * ns[0]), F(sum[1] + tail[1]) + F(0.5 * ns[1]));
    let rising = s;
    let power = V(ns[0] / ZETA_N, ns[1] / ZETA_N);
    for (let k = 0; k < ZETA_B.length; k++) {
      const term = cmul(rising, power);
      const b = F(ZETA_B[k]);
      sum = V(sum[0] + F(term[0] * b), sum[1] + F(term[1] * b));
      if (k < ZETA_B.length - 1) {
        rising = cmul(rising, cmul(V(s[0] + 2 * k + 1, s[1]), V(s[0] + 2 * k + 2, s[1])));
        power = V(power[0] / (ZETA_N * ZETA_N), power[1] / (ZETA_N * ZETA_N));
      }
    }
    return sum;
  };
  return {
    cmul, cdiv, cexp, clog, cinv,
    cconj: (a) => V(a[0], -a[1]),
    cre: (a) => V(a[0], 0),
    cim: (a) => V(a[1], 0),
    cabs: (a) => V(len(a), 0),
    carg: (a) => V(argOf(a), 0),
    csqrt: (a) => {
      const r = len(a);
      if (r === 0) return V(0, 0);
      const t = F(Math.sqrt(F(0.5 * F(r + Math.abs(a[0])))));
      if (a[0] >= 0) return V(t, a[1] / F(2 * t));
      return V(Math.abs(a[1]) / F(2 * t), a[1] < 0 ? -t : t);
    },
    csin: (a) => V(F(Math.sin(a[0])) * F(Math.cosh(a[1])), F(Math.cos(a[0])) * F(Math.sinh(a[1]))),
    ccos: (a) => V(F(Math.cos(a[0])) * F(Math.cosh(a[1])), -F(Math.sin(a[0])) * F(Math.sinh(a[1]))),
    cpow: (a, w) => {
      if (a[0] === 0 && a[1] === 0) {
        if (w[0] === 0 && w[1] === 0) return V(1, 0);
        if (w[0] > 0) return V(0, 0);
        return V(BIG, 0);
      }
      return cexp(cmul(w, clog(a)));
    },
    czeta: (s0) => {
      const s = V(s0[0], Math.abs(s0[1]));
      let r;
      if (s[0] >= 0) r = zetaEM(s);
      else {
        const x = F(F(0.5 * Math.PI) * s[0]);
        const y = F(F(0.5 * Math.PI) * s[1]);
        const m = F(Math.exp(F(-2 * y)));
        const u = V(m * F(Math.cos(F(2 * x))), m * F(Math.sin(F(2 * x))));
        const logsin = add2(V(y - F(Math.LN2), F(0.5 * Math.PI) - x), clog(V(1 - u[0], -u[1])));
        const k1 = F(Math.LN2);
        const k2 = F(Math.log(Math.PI));
        const lc = add2(add2(add2(V(s[0] * k1, s[1] * k1), V(F(s[0] - 1) * k2, s[1] * k2)), logsin), clgamma(V(1 - s[0], -s[1])));
        r = cmul(cexp(lc), zetaEM(V(1 - s[0], -s[1])));
      }
      return V(r[0], s0[1] < 0 ? -r[1] : r[1]);
    },
  };
}
const MIRROR = { double: mirror((x) => x), single: mirror(Math.fround) };

/** Run the IR at z = { re, im } -> { re, im }. { single: true } rounds every step to single precision. */
export function evalIR(ir, z, { single = false } = {}) {
  const M = single ? MIRROR.single : MIRROR.double;
  const F = single ? Math.fround : (x) => x;
  const t = new Array(ir.steps.length);
  const z0 = [F(z.re), F(z.im)];
  for (let i = 0; i < ir.steps.length; i++) {
    const s = ir.steps[i];
    const a = t[s.a];
    const b = t[s.b];
    switch (s.op) {
      case 'z': t[i] = z0; break;
      case 'const': t[i] = [F(clampC(s.c.re)), F(clampC(s.c.im))]; break;
      case 'add': t[i] = [F(a[0] + b[0]), F(a[1] + b[1])]; break;
      case 'sub': t[i] = [F(a[0] - b[0]), F(a[1] - b[1])]; break;
      case 'neg': t[i] = [-a[0], -a[1]]; break;
      case 'mul': t[i] = M.cmul(a, b); break;
      case 'div': t[i] = M.cdiv(a, b); break;
      case 'powc': t[i] = M.cpow(a, b); break;
      default: t[i] = M[CALL_NAME[s.op]](a);
    }
  }
  const w = t[ir.result];
  return { re: w[0], im: w[1] };
}

// ----- one call for the callers ------------------------------------------------------------------------------------

const compiled = new Map();
/** Source text or AST -> { ir, glsl, wgsl, key, zeta, f }. `key` names the function (equal keys, equal shaders). */
export function compileExpr(srcOrAst) {
  const fromText = typeof srcOrAst === 'string';
  if (fromText && compiled.has(srcOrAst)) return compiled.get(srcOrAst);
  const ir = lower(fromText ? astOf(srcOrAst) : srcOrAst);
  const glsl = emit(ir, 'glsl');
  const out = { ir, glsl, wgsl: emit(ir, 'wgsl'), key: glsl, zeta: ir.zeta, f: (z, opts) => evalIR(ir, z, opts) };
  if (fromText) {
    if (compiled.size > 64) compiled.delete(compiled.keys().next().value);
    compiled.set(srcOrAst, out);
  }
  return out;
}
