#!/usr/bin/env node
// tools/check-gpu.mjs — checks the GPU expression compiler (js/gpu/expr.js) against the CPU maths.
//
//   node tools/check-gpu.mjs              the Node checks
//   node tools/check-gpu.mjs --quiet      the same, one line on success
//   node tools/check-gpu.mjs --browser [url]
//                                         also compile every function on a real WebGPU device and a real WebGL2
//                                         context in headless Chromium (needs playwright and the site served at url,
//                                         default http://localhost:8134/), read the values and the colours back and
//                                         compare them with the CPU.
//
// The Node checks, for every function of js/data/functions.js, the functions of the flow station and a list of
// harder formulas:
//   1. the compiled steps, run in double precision, equal js/core/parse.js compile(src).f at every grid point;
//   2. the same steps with every result rounded to single precision (what a GPU does) stay within single-precision
//      error of the CPU value;
//   3. the WGSL and the GLSL text are well formed: every step is defined before it is used, brackets balance, and
//      every library function a step calls exists in both libraries;
//   4. zeta (Euler-Maclaurin right of Re s = 0, the functional equation left of it) against js/viz/zeta-lib.js, in double and in single
//      precision, on the window the pictures use.
import { compile } from '../js/core/parse.js';
import { FUNCTIONS } from '../js/data/functions.js';
import { zeta, ZEROS } from '../js/viz/zeta-lib.js';
import { compileExpr, lower, emit, evalIR, astOf, LIB, ZETA_AST } from '../js/gpu/expr.js';

const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const browser = args.includes('--browser');
const readback = args.includes('--readback');     // WebGPU here cannot present to a canvas: read the frames back instead
const url = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8134/';

let failures = 0;
let checks = 0;
const say = (...a) => { if (!quiet) console.log(...a); };
const fail = (msg) => { failures += 1; console.error('FAIL ' + msg); };

export const EXTRA_SOURCES = [
  'z', 'z^2', '1/z', 'exp(z)', 'sin(z)', 'cos(z)', '(z - 1)/(z + 1)', '1/(z^2 + 1)', 'z^3 - 1', 'z^5 - z', 'log(z)', 'sqrt(z)',
  'sqrt(z^2 - 1)', 'z^(1/3)', 'z^-3', 'z^i', 'z^z', '(1+i)z', 'iz - 2i', 'conj(z)^2', 'abs(z)*exp(i*arg(z)*2)', 'Re(z) + i*Im(z)^2',
  'x^2 - y^2 + 2ixy', 'exp(1/z)', 'sin(z)/z', 'e^(i*pi*z)', '(z^2 - 1)(z - 2 - i)^2/(z^2 + 2 + 2i)', '2^z', 'z^7', 'z^12 - 1', '-z^2', '--z',
  'cos(z)^2 + sin(z)^2', 'log(exp(z))', 'pi*z - e', '1/(1 - z)', 'z/(z^2 + z + 1)', 'sqrt(1 - z^2)', 'exp(-z^2)',
  // a negative real number made with a minus sign has the imaginary part -0: Arg is still pi, not -pi
  'log(-z)', 'log(-x)', 'arg(-abs(z))', 'log(conj(z))', '(-z)^(1/2)',
];
const sources = [...new Set([...FUNCTIONS.map((f) => f.src), ...EXTRA_SOURCES])];

// A grid that hits the axes, the unit circle, the seam of Arg and a few awkward exact points.
const grid = [];
for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) grid.push({ re: i * 0.5, im: j * 0.5 });
for (let k = 0; k < 24; k++) grid.push({ re: 1.37 * Math.cos(0.26 * k + 0.1), im: 1.37 * Math.sin(0.26 * k + 0.1) });
grid.push({ re: 0.3, im: -0.7 }, { re: -2.2, im: 1e-9 }, { re: -2.2, im: -1e-9 }, { re: 1e-3, im: 2e-3 }, { re: 2.75, im: -1.25 });

const finite = (w) => Number.isFinite(w.re) && Number.isFinite(w.im);
const mod = (w) => Math.hypot(w.re, w.im);
const dist = (a, b) => Math.hypot(a.re - b.re, a.im - b.im);

// ----- 1 and 2: the steps against the CPU ----------------------------------------------------------------------------
let worstDouble = 0;
let worstSingle = 0;
let worstSingleAt = '';
for (const src of sources) {
  let c;
  let cpu;
  try { c = compileExpr(src); cpu = compile(src).f; } catch (err) { fail(`${src}: does not compile: ${err.message}`); continue; }
  let badD = 0;
  let badS = 0;
  for (const z of grid) {
    const want = cpu(z);
    const d = c.f(z);
    checks += 1;
    if (!finite(want)) {                          // undefined on the CPU: the GPU may say infinite or undefined
      if (finite(d) && mod(d) < 1e30) { badD += 1; if (badD === 1) fail(`${src} at ${z.re}+${z.im}i: the CPU says undefined, the steps say ${d.re}+${d.im}i`); }
      continue;
    }
    const errD = dist(want, d) / (1 + mod(want));
    worstDouble = Math.max(worstDouble, finite(d) ? errD : Infinity);
    if (!(errD <= 1e-10)) { badD += 1; if (badD === 1) fail(`${src} at ${z.re}+${z.im}i: CPU ${want.re}+${want.im}i, steps ${d.re}+${d.im}i`); }
    // Single precision: only where the value is of ordinary size and the point is not within rounding of a branch cut.
    if (mod(want) > 1e3 || Math.abs(z.im) < 1e-6) continue;
    const s = c.f(z, { single: true });
    const errS = dist(want, s) / (1 + mod(want));
    if (errS > worstSingle) { worstSingle = errS; worstSingleAt = `${src} at ${z.re}+${z.im}i`; }
    if (!(errS <= 2e-3)) { badS += 1; if (badS === 1) fail(`${src} at ${z.re}+${z.im}i in single precision: CPU ${want.re}+${want.im}i, steps ${s.re}+${s.im}i`); }
  }
}
say(`steps vs CPU: ${sources.length} functions, ${grid.length} points each. Worst error: double ${worstDouble.toExponential(2)}, single ${worstSingle.toExponential(2)} (${worstSingleAt}).`);

// Arg on the negative real axis is pi whatever the sign of the zero imaginary part, in double and in single precision.
for (const [src, z] of [['log(-z)', { re: 2, im: 0 }], ['log(z)', { re: -2, im: -0 }], ['arg(-abs(z))', { re: 0.3, im: -0.7 }], ['log(z*z)', { re: 0, im: -1 }], ['z^(1/2)', { re: -4, im: -0 }], ['log(1/z)', { re: -2, im: 0 }]]) {
  const want = compile(src).f(z);
  for (const single of [false, true]) {
    const got = compileExpr(src).f(z, { single });
    checks += 1;
    if (!(dist(want, got) <= 1e-5)) fail(`${src} at ${z.re}+${z.im}i${single ? ' in single precision' : ''}: CPU ${want.re}+${want.im}i, steps ${got.re}+${got.im}i`);
  }
}
// A constant the CPU calls undefined (1/0) must not turn into 0 in the shader: the picture is pole-white, not a picture of z.
for (const src of ['z + 1/0', 'z + 0/0', 'z - 1/0', '1/0', 'z + 0^-1']) {
  const c = compileExpr(src);
  for (const single of [false, true]) {
    const got = c.f({ re: 0.3, im: -0.7 }, { single });
    checks += 1;
    if (finite(got) && mod(got) < 1e30) fail(`${src}${single ? ' in single precision' : ''}: the CPU says undefined, the steps say ${got.re}+${got.im}i`);
  }
  if (/\bNaN\b|Infinity|undefined/.test(c.glsl + c.wgsl)) fail(`${src}: a number did not print as a shader literal`);
}

// ----- 3: the shader text ------------------------------------------------------------------------------------------
function checkText(src, lang, text) {
  const defined = new Set();
  for (const line of text.split('\n')) {
    const m = lang === 'wgsl' ? /^\s*let (t\d+) = (.*);$/.exec(line) : /^\s*vec2 (t\d+) = (.*);$/.exec(line);
    if (!m) continue;
    for (const use of m[2].match(/\bt\d+\b/g) || []) if (!defined.has(use)) fail(`${src} (${lang}): ${use} is used before it is defined`);
    for (const call of m[2].match(/\b[a-z][A-Za-z0-9]*(?=\()/g) || []) {
      if (/^vec2f?$/.test(call)) continue;
      const decl = lang === 'wgsl' ? `fn ${call}(` : `vec2 ${call}(`;
      if (!LIB[lang].includes(decl)) fail(`${src} (${lang}): calls ${call}, which the ${lang} library does not have`);
    }
    if (/\bNaN\b|Infinity|undefined/.test(m[2])) fail(`${src} (${lang}): a number did not print as a shader literal: ${m[2]}`);
    defined.add(m[1]);
  }
  const ret = /return (t\d+);/.exec(text);
  if (!ret || !defined.has(ret[1])) fail(`${src} (${lang}): the function returns nothing that is defined`);
  for (const [o, c] of ['()', '{}']) if (text.split(o).length !== text.split(c).length) fail(`${src} (${lang}): brackets do not balance`);
  checks += 1;
}
for (const src of [...sources, 'zeta(z)']) {
  try {
    const ir = lower(astOf(src));
    checkText(src, 'wgsl', emit(ir, 'wgsl'));
    checkText(src, 'glsl', emit(ir, 'glsl'));
  } catch (err) { fail(`${src}: ${err.message}`); }
}
for (const lang of ['wgsl', 'glsl']) for (const [o, c] of ['()', '{}']) if (LIB[lang].split(o).length !== LIB[lang].split(c).length) fail(`the ${lang} library: brackets do not balance`);
say(`shader text: ${sources.length + 1} functions well formed in WGSL and GLSL.`);

// ----- 4: zeta ------------------------------------------------------------------------------------------------------
const zir = lower(ZETA_AST);
function zetaWorst(s0, s1, t0, t1, single) {
  let worst = 0;
  let at = null;
  for (let a = 0; a <= 28; a++) {
    for (let b = 0; b <= 60; b++) {
      const s = { re: s0 + (s1 - s0) * a / 28, im: t0 + (t1 - t0) * b / 60 };
      if (Math.hypot(s.re - 1, s.im) < 0.05) continue;       // the pole
      const want = zeta(s);
      const got = evalIR(zir, s, { single });
      const err = dist(want, got) / (1 + mod(want));
      checks += 1;
      if (!(err <= worst)) { worst = err; at = s; }
    }
  }
  return { worst, at };
}
const windows = [
  ['the critical strip, 0 <= Re s <= 1, |Im s| <= 60', 0, 1, -60, 60, 2e-6, 2e-4],
  ['-2 <= Re s <= 6, |Im s| <= 60', -2, 6, -60, 60, 2e-6, 2e-4],
  ['-6 <= Re s <= -2, |Im s| <= 40', -6, -2, -40, 40, 2e-5, 2e-4],
];
for (const [name, s0, s1, t0, t1, tolD, tolS] of windows) {
  const d = zetaWorst(s0, s1, t0, t1, false);
  const s = zetaWorst(s0, s1, t0, t1, true);
  say(`zeta, ${name}: worst error double ${d.worst.toExponential(2)}, single ${s.worst.toExponential(2)} (at ${s.at.re.toFixed(2)} + ${s.at.im.toFixed(2)}i).`);
  if (!(d.worst <= tolD)) fail(`zeta in double precision on ${name}: ${d.worst.toExponential(2)} > ${tolD}`);
  if (!(s.worst <= tolS)) fail(`zeta in single precision on ${name}: ${s.worst.toExponential(2)} > ${tolS}`);
}
let zeroWorst = 0;
for (const t of ZEROS) zeroWorst = Math.max(zeroWorst, mod(evalIR(zir, { re: 0.5, im: t }, { single: true })));
say(`zeta at the first ${ZEROS.length} zeros, single precision: |zeta| <= ${zeroWorst.toExponential(2)}.`);
if (!(zeroWorst <= 2e-3)) fail(`zeta at the known zeros is not small in single precision: ${zeroWorst.toExponential(2)}`);
checks += ZEROS.length;

// ----- the browser checks ------------------------------------------------------------------------------------------
if (browser) {
  let chromium = null;
  try {
    const { createRequire } = await import('node:module');
    chromium = createRequire(import.meta.url)('playwright').chromium;
  } catch { fail('--browser needs playwright (set NODE_PATH to where it is installed)'); }
  if (chromium) {
    for (const backend of ['webgpu', 'webgl2']) {
      const b = await chromium.launch({ args: ['--enable-unsafe-webgpu'] });
      try {
        const page = await b.newPage();
        const errors = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.goto(`${url}404.html?gpu=${backend}${readback ? '&gpupresent=readback' : ''}`);
        const res = await page.evaluate(async (list) => {
          const m = await import('/js/gpu/selftest.js');
          return m.runSelfTest(list);
        }, [...sources, 'zeta(z)']);
        checks += res.checks;
        for (const f of res.failures) fail(`[${backend}] ${f}`);
        for (const e of errors) fail(`[${backend}] console: ${e}`);
        say(`${backend}: ${res.summary}`);
      } catch (err) { fail(`[${backend}] ${err.message}`); } finally { await b.close(); }
    }
  }
}

if (failures) {
  console.error(`check-gpu: ${failures} failure${failures === 1 ? '' : 's'} in ${checks} checks.`);
  process.exit(1);
}
console.log(`check-gpu: ok, ${checks} checks.`);
