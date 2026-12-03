// tools/lib/cx.mjs — a small complex-number evaluator for the `check` specs in js/data/t2/problems.js.
// No dependencies. Owner: CONTENT agent.
//
// compile('exp(Log(2*i) + i*pi/4)') -> (vars) => {re, im}       vars = { z, t, n } (numbers or {re, im})
// Grammar: + - * / ^ (right associative, binds tighter than unary minus), parentheses, numbers,
// constants i, pi, e, variables z, t, n, functions exp Log Arg ln sin cos sinh cosh sqrt abs conj re im fact.
// Log is the principal logarithm with Arg in (-pi, pi]. sqrt is the principal square root.

export const C = (re, im = 0) => ({ re, im });
const cx = (v) => (typeof v === 'number' ? C(v, 0) : v);

export const add = (a, b) => C(a.re + b.re, a.im + b.im);
export const sub = (a, b) => C(a.re - b.re, a.im - b.im);
export const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const div = (a, b) => {
  // Smith's algorithm: no overflow when |b| is near the top of the double range (factorials).
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    const r = b.im / b.re; const d = b.re + b.im * r;
    return C((a.re + a.im * r) / d, (a.im - a.re * r) / d);
  }
  const r = b.re / b.im; const d = b.re * r + b.im;
  return C((a.re * r + a.im) / d, (a.im * r - a.re) / d);
};
export const neg = (a) => C(-a.re, -a.im);
export const abs = (a) => Math.hypot(a.re, a.im);
export const conj = (a) => C(a.re, -a.im);
export const exp = (a) => { const m = Math.exp(a.re); return C(m * Math.cos(a.im), m * Math.sin(a.im)); };
// Principal argument in (-pi, pi]. Math.atan2(0, -1) = pi; atan2(-0, -1) = -pi, so normalise a negative zero.
export const Arg = (a) => Math.atan2(a.im === 0 ? 0 : a.im, a.re);
export const Log = (a) => C(Math.log(abs(a)), Arg(a));
export const sqrt = (a) => { const r = Math.sqrt(abs(a)); const th = Arg(a) / 2; return C(r * Math.cos(th), r * Math.sin(th)); };
export const sin = (a) => C(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
export const cos = (a) => C(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
export const sinh = (a) => C(Math.sinh(a.re) * Math.cos(a.im), Math.cosh(a.re) * Math.sin(a.im));
export const cosh = (a) => C(Math.cosh(a.re) * Math.cos(a.im), Math.sinh(a.re) * Math.sin(a.im));
export function pow(a, b) {
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 4096) {
    let k = Math.abs(b.re); let base = a; let out = C(1, 0);
    while (k > 0) { if (k & 1) out = mul(out, base); base = mul(base, base); k >>= 1; }
    return b.re < 0 ? div(C(1, 0), out) : out;
  }
  if (a.re === 0 && a.im === 0) return C(0, 0);
  return exp(mul(b, Log(a)));
}
export function fact(a) {
  const k = Math.round(a.re);
  let out = 1;
  for (let j = 2; j <= k; j += 1) out *= j;
  return C(out, 0);
}

const FUNCS = {
  exp, Log, sin, cos, sinh, cosh, sqrt, conj, fact,
  ln: (a) => C(Math.log(a.re), 0),
  Arg: (a) => C(Arg(a), 0),
  abs: (a) => C(abs(a), 0),
  re: (a) => C(a.re, 0),
  im: (a) => C(a.im, 0),
};
const CONSTS = { i: C(0, 1), pi: C(Math.PI, 0), e: C(Math.E, 0) };
const VARS = new Set(['z', 't', 'n', 'k']);

function tokenize(src) {
  const out = [];
  const re = /\s*(?:(\d+\.?\d*(?:[eE][-+]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z_0-9]*)|(.))/gy;
  let m;
  while (re.lastIndex < src.length && (m = re.exec(src))) {
    if (m[1] !== undefined) out.push({ t: 'num', v: Number(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'id', v: m[2] });
    else if (m[3] !== undefined && m[3].trim()) out.push({ t: 'op', v: m[3] });
  }
  return out;
}

// Returns a function (vars) => complex.
export function compile(src) {
  const toks = tokenize(String(src));
  let p = 0;
  const peek = () => toks[p];
  const eat = (v) => { if (peek() && peek().t === 'op' && peek().v === v) { p += 1; return true; } return false; };
  const fail = (msg) => { throw new Error(`cx: ${msg} in "${src}"`); };

  function parseSum() {
    let left = parseProduct();
    for (;;) {
      if (eat('+')) { const l = left; const r = parseProduct(); left = (v) => add(l(v), r(v)); }
      else if (eat('-')) { const l = left; const r = parseProduct(); left = (v) => sub(l(v), r(v)); }
      else return left;
    }
  }
  function parseProduct() {
    let left = parseUnary();
    for (;;) {
      if (eat('*')) { const l = left; const r = parseUnary(); left = (v) => mul(l(v), r(v)); }
      else if (eat('/')) { const l = left; const r = parseUnary(); left = (v) => div(l(v), r(v)); }
      else return left;
    }
  }
  function parseUnary() {
    if (eat('-')) { const r = parseUnary(); return (v) => neg(r(v)); }
    if (eat('+')) return parseUnary();
    return parsePower();
  }
  function parsePower() {
    const base = parseAtom();
    if (eat('^')) { const e = parseUnary(); return (v) => pow(base(v), e(v)); }
    return base;
  }
  function parseAtom() {
    const tk = peek();
    if (!tk) fail('unexpected end');
    if (tk.t === 'num') { p += 1; const c = C(tk.v, 0); return () => c; }
    if (tk.t === 'id') {
      p += 1;
      if (eat('(')) {
        const fn = FUNCS[tk.v];
        if (!fn) fail(`unknown function ${tk.v}`);
        const arg = parseSum();
        if (!eat(')')) fail('missing )');
        return (v) => fn(arg(v));
      }
      if (tk.v in CONSTS) { const c = CONSTS[tk.v]; return () => c; }
      if (VARS.has(tk.v)) { const name = tk.v; return (v) => { if (v[name] === undefined) fail(`variable ${name} not supplied`); return cx(v[name]); }; }
      fail(`unknown name ${tk.v}`);
    }
    if (eat('(')) { const inner = parseSum(); if (!eat(')')) fail('missing )'); return inner; }
    return fail(`unexpected "${tk.v}"`);
  }
  const fn = parseSum();
  if (p < toks.length) fail(`trailing "${toks[p].v}"`);
  return (vars = {}) => fn(vars);
}

export const evaluate = (src, vars) => compile(src)(vars);

// ---- numeric integration -------------------------------------------------------------------------------------------
// Composite Simpson for a complex-valued g(t) on [a, b] with N (even) panels.
export function simpson(g, a, b, N = 4000) {
  const n = N % 2 ? N + 1 : N;
  const h = (b - a) / n;
  let sr = 0; let si = 0;
  for (let k = 0; k <= n; k += 1) {
    const w = k === 0 || k === n ? 1 : k % 2 ? 4 : 2;
    const v = g(a + k * h);
    sr += w * v.re; si += w * v.im;
  }
  return C((sr * h) / 3, (si * h) / 3);
}
// z'(t) by a five-point central difference.
export function dz(zf, t, h = 1e-4) {
  const f = (s) => zf(s);
  const a = f(t - 2 * h); const b = f(t - h); const c = f(t + h); const d = f(t + 2 * h);
  return C((a.re - 8 * b.re + 8 * c.re - d.re) / (12 * h), (a.im - 8 * b.im + 8 * c.im - d.im) / (12 * h));
}
// A path is { z, a, b } or an array of such pieces joined end to end.
export const pieces = (path) => (Array.isArray(path) ? path : [path]);
export function contourIntegral(fSrc, path, N = 4000) {
  const f = compile(fSrc);
  let total = C(0, 0);
  for (const pc of pieces(path)) {
    const zf = compile(pc.z);
    const zt = (t) => zf({ t });
    total = add(total, simpson((t) => mul(f({ z: zt(t), t }), dz(zt, t)), pc.a, pc.b, N));
  }
  return total;
}
export function pathLength(path, N = 4000) {
  let L = 0;
  for (const pc of pieces(path)) {
    const zf = compile(pc.z);
    const zt = (t) => zf({ t });
    L += simpson((t) => C(abs(dz(zt, t)), 0), pc.a, pc.b, N).re;
  }
  return L;
}
export function supOnPath(fSrc, path, N = 20000) {
  const f = compile(fSrc);
  let best = 0; let at = null;
  for (const pc of pieces(path)) {
    const zf = compile(pc.z);
    for (let k = 0; k <= N; k += 1) {
      const t = pc.a + ((pc.b - pc.a) * k) / N;
      const z = zf({ t });
      const m = abs(f({ z, t }));
      if (m > best) { best = m; at = z; }
    }
  }
  return { sup: best, at };
}
export const close = (a, b, tol = 1e-6) => abs(sub(cx(a), cx(b))) <= tol * Math.max(1, abs(cx(b)));
export const fmt = (a) => {
  if (typeof a === 'number') return Number.isFinite(a) ? String(+a.toPrecision(8)) : String(a);
  if (a && typeof a === 'object' && 're' in a) {
    const r = +a.re.toPrecision(8); const m = +a.im.toPrecision(8);
    return `${Math.abs(r) < 1e-12 ? 0 : r}${m < 0 ? ' - ' : ' + '}${Math.abs(Math.abs(m) < 1e-12 ? 0 : m)}i`;
  }
  return String(a);
};
