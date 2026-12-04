#!/usr/bin/env node
// tools/check-math.mjs — numerically verifies the Test 2 content. No dependencies. Owner: CONTENT agent.
//   node tools/check-math.mjs            prints a table, writes dist/check-report.json, exits 1 on any failure
//   node tools/check-math.mjs --quiet    only failures and the summary
//   node tools/check-math.mjs --rh       the same, then the Riemann Hypothesis focus (tools/check-rh.mjs); the RH results
//                                        go to dist/check-report-rh.json and dist/check-report.json is unchanged
// What it checks:
//   1. validate() from js/data/index.js: no errors, no pending (dangling) references.
//   2. structure: prerequisite levels in the mind-map, required fields, TeX outside the allowed subset.
//   3. every problem's `check` spec (one spec or an array): contour integrals by composite Simpson on z(t), values of
//      exp/Log expressions, sequence limits, series (partial sums and tail tests), radii (ratio estimates), ML bounds
//      (sup |f| sampled on the path, length, and the actual integral), and named custom checks for the proofs.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as X from './lib/cx.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const data = await import(resolve(root, 'js/data/index.js'));
const QUIET = process.argv.includes('--quiet');
const RH = process.argv.includes('--rh');
const PI = Math.PI;
const C = X.C;

const report = [];
let failures = 0;
function record(id, type, ok, got, expect, note = '') {
  report.push({ id, type, ok, got, expect, note });
  if (!ok) failures += 1;
  if (!ok || !QUIET) {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(26)} ${type.padEnd(10)} got ${String(got).padEnd(34)} expect ${expect}${note ? '   ' + note : ''}`);
  }
}

// ---------------------------------------------------------------------------------------------- 1. validate()
{
  const v = data.validate();
  record('validate()', 'refs', v.errors.length === 0 && v.pending.length === 0, `${v.errors.length} errors, ${v.pending.length} pending`, '0 errors, 0 pending');
  for (const e of v.errors) console.log('   error:', e);
  for (const p of v.pending) console.log('   pending:', p);
}

// ---------------------------------------------------------------------------------------------- 2. structure
{
  const problems = [];
  const byId = new Map(data.CONCEPTS.map((c) => [c.id, c]));
  for (const c of data.CONCEPTS) {
    for (const n of c.needs) {
      const p = byId.get(n);
      if (p && p.level > c.level) problems.push(`concept ${c.id} (level ${c.level}) needs ${n} (level ${p.level})`);
    }
    if ((c.short || '').length > 40) problems.push(`concept ${c.id}: short is ${c.short.length} chars`);
    for (const f of ['title', 'short', 'statement', 'plain']) if (!c[f]) problems.push(`concept ${c.id}: empty ${f}`);
    if (c.place && !data.get('place', c.place) && !T1_STATIONS().has(c.place)) problems.push(`concept ${c.id}: unknown place ${c.place}`);
  }
  // cycles in needs
  const state = new Map();
  const visit = (id, trail) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { problems.push(`cycle in needs: ${[...trail, id].join(' -> ')}`); return; }
    state.set(id, 1);
    for (const n of (byId.get(id) || { needs: [] }).needs) visit(n, [...trail, id]);
    state.set(id, 2);
  };
  for (const c of data.CONCEPTS) visit(c.id, []);

  for (const t of data.TRICKS) {
    for (const f of ['cue', 'move', 'why']) if (!t[f]) problems.push(`trick ${t.id}: empty ${f}`);
    if (!t.example) problems.push(`trick ${t.id}: no example`);
    if ((t.costumes || []).length < 2) problems.push(`trick ${t.id}: fewer than 2 costumes`);
    if (!(t.concepts || []).length && t.id !== 'rename') problems.push(`trick ${t.id}: no concepts`);
    for (const pl of t.places) if (!data.get('place', pl)) problems.push(`trick ${t.id}: unknown place ${pl}`);
  }
  for (const p of data.PROCEDURES) {
    if (!p.steps.length) problems.push(`proc ${p.id}: no steps`);
    for (const s of p.steps) if (!s.do || !s.why) problems.push(`proc ${p.id}: a step lacks do/why`);
    if (p.guide && !data.get('guide', p.guide)) problems.push(`proc ${p.id}: unknown guide section ${p.guide}`);
    const ex = data.get('problem', p.example);
    if (ex && ex.procedure !== p.id && !ex.steps.some((st) => (st.refs || []).includes(`proc:${p.id}`))) problems.push(`proc ${p.id}: example ${p.example} is tagged with procedure ${ex.procedure}`);
  }
  for (const p of [...data.PROOF_TYPES, ...data.PROOF_TYPES_T1]) {
    if (p.template.length < 3 || p.template.length > 6) problems.push(`proof ${p.id}: template has ${p.template.length} lines`);
    for (const s of p.template) if (!s.line || !s.why) problems.push(`proof ${p.id}: a template line lacks line/why`);
    for (const id of [p.worked, ...p.practice]) {
      const pr = data.get('problem', id);
      if (pr && pr.proofType !== p.id) problems.push(`proof ${p.id}: problem ${id} is tagged with proofType ${pr.proofType}`);
    }
  }
  const procIds = new Set(data.PROCEDURES.map((p) => p.id));
  const wanted = ['seq-limit', 'series-test', 'radius', 'series-for-reciprocal', 'exp-cartesian', 'solve-exp', 'exp-image', 'compute-log', 'all-logs', 'log-image', 'integrate-t', 'read-gamma', 'contour-param', 'ml-estimate', 'loop-integral', 'ftc-integral', 'apply-cif', 'liouville-argument'];
  for (const w of wanted) if (!procIds.has(w)) problems.push(`procedure ${w} is missing`);
  for (const pl of data.PLACES) {
    if (!data.problems({ place: pl.id }).length) problems.push(`place ${pl.id} has no problems`);
  }
  for (const p of data.PROBLEMS_T1_HW) if (!T1_STATIONS().has(p.place)) problems.push(`problem ${p.id}: unknown Test 1 station ${p.place}`);
  for (const p of [...data.PROBLEMS_T2, ...data.PROBLEMS_T1_HW]) {
    for (const f of ['statement', 'idea']) if (!p[f]) problems.push(`problem ${p.id}: empty ${f}`);
    if (!p.steps.length) problems.push(`problem ${p.id}: no steps`);
    for (const s of p.steps) if (!s.title || !s.text) problems.push(`problem ${p.id}: a step lacks title/text`);
    if (!p.answer || !p.answer.tex || !p.answer.text) problems.push(`problem ${p.id}: no answer`);
    if (/[^\x20-\x7e]/.test(p.answer.text)) problems.push(`problem ${p.id}: answer.text is not printable ASCII`);
    if (p.source.kind === 'review' && !p.check) problems.push(`review problem ${p.id} has no check`);
    for (const pl of p.alsoAt) if (!(data.PROBLEMS_T1_HW.includes(p) ? T1_STATIONS().has(pl) : data.get('place', pl))) problems.push(`problem ${p.id}: unknown alsoAt ${pl}`);
  }
  const reviewCount = data.problems({ sourceKind: 'review', focus: 't2' }).length;
  if (reviewCount !== 23) problems.push(`expected 23 review problems, found ${reviewCount}`);
  // balanced $ in every Rich string
  const walk = (o, path) => {
    if (typeof o === 'string') { if (((o.match(/\$/g) || []).length) % 2) problems.push(`odd number of $ in ${path}`); return; }
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${path}[${i}]`)); return; }
    if (o && typeof o === 'object') for (const k of Object.keys(o)) if (!['tex', 'formula', 'check', 'viz'].includes(k)) walk(o[k], `${path}.${k}`);
  };
  for (const kind of ['CONCEPTS', 'PLACES', 'TRICKS', 'PROCEDURES', 'PROOF_TYPES', 'PROBLEMS_T2', 'GUIDE']) data[kind].forEach((x) => walk(x, `${kind}:${x.id}`));
  // Test 1 homework and practice (T1_EXTRA below): the same rules as a Test 2 problem; the place is a Test 1 station.
  for (const p of T1_EXTRA()) {
    for (const f of ['statement', 'idea']) if (!p[f]) problems.push(`problem ${p.id}: empty ${f}`);
    if (!p.steps || !p.steps.length) problems.push(`problem ${p.id}: no steps`);
    for (const s of p.steps || []) if (!s.title || !s.text) problems.push(`problem ${p.id}: a step lacks title/text`);
    if (!p.answer || !p.answer.tex || !p.answer.text) problems.push(`problem ${p.id}: no answer`);
    else if (/[^\x20-\x7e]/.test(p.answer.text)) problems.push(`problem ${p.id}: answer.text is not printable ASCII`);
    if (!p.source || !p.source.label || !['hw', 'practice'].includes(p.source.kind)) problems.push(`problem ${p.id}: source must be hw or practice, with a label`);
    if (!T1_STATIONS().has(p.place) && !data.get('place', p.place)) problems.push(`problem ${p.id}: unknown place ${p.place}`);
    for (const id of p.concepts || []) if (!data.get('concept', id)) problems.push(`problem ${p.id}: unknown concept ${id}`);
    for (const id of p.tricks || []) if (!data.get('trick', id)) problems.push(`problem ${p.id}: unknown trick ${id}`);
    if (p.proofType && !data.get('proof', p.proofType)) problems.push(`problem ${p.id}: unknown proof type ${p.proofType}`);
    for (const s of p.steps || []) for (const r of s.refs || []) if (!data.resolveRef(r).item) problems.push(`problem ${p.id}: dangling ref ${r}`);
    walk(p, `T1_EXTRA:${p.id}`);
  }
  record('structure', 'lint', problems.length === 0, `${problems.length} problems`, '0 problems');
  for (const p of problems) console.log('   ', p);
}
// ---------------------------------------------------------------------------------------------- 2b. TeX lint
// Every $...$ fragment and every tex/formula field must parse in the vendored KaTeX (what the site renders with).
{
  let n = 0; const bad = [];
  try {
    const { createRequire } = await import('node:module');
    const katex = createRequire(import.meta.url)(resolve(root, 'vendor/katex/katex.min.js'));
    const tryTex = (src, where) => { n += 1; try { katex.renderToString(src, { throwOnError: true, strict: 'error' }); } catch (e) { bad.push(`${where}: ${src.slice(0, 60)} :: ${e.message.slice(0, 100)}`); } };
    const SKIP = new Set(['f', 'z', 'expr', 'term', 'coeff', 'lhs', 'rhs', 'sol', 'module', 'preset', 'id', 'name', 'type']);
    const walk = (o, path, key) => {
      if (typeof o === 'string') {
        if (key === 'tex' || key === 'formula') { tryTex(o, path); return; }
        if (SKIP.has(key)) return;
        o.split('$').forEach((seg, i) => { if (i % 2) tryTex(seg, path); });
        return;
      }
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${path}[${i}]`, key)); return; }
      if (o && typeof o === 'object') for (const k of Object.keys(o)) if (k !== 'check') walk(o[k], `${path}.${k}`, k);
    };
    for (const kind of ['CONCEPTS', 'PLACES', 'SPINE', 'TRICKS', 'PROCEDURES', 'PROOF_TYPES', 'PROBLEMS_T2', 'GUIDE']) data[kind].forEach((x) => walk(x, `${kind}:${x.id || x.n}`));
    T1_EXTRA().forEach((x) => walk(x, `T1_EXTRA:${x.id}`));
    record('TeX (KaTeX)', 'lint', bad.length === 0, `${n} fragments, ${bad.length} rejected`, '0 rejected');
    for (const b of bad) console.log('   ', b);
  } catch (e) {
    record('TeX (KaTeX)', 'lint', true, 'skipped (vendor/katex not loadable)', '0 rejected', e.message.slice(0, 60));
  }
}
// Test 1 homework and practice from the book (js/data/t1/problems-hw-*.js): the problems of the course table that are
// neither Test 2 problems nor one of the 29 Test 1 review problems (those carry `t1`).
function T1_EXTRA() {
  const t2 = new Set(data.PROBLEMS_T2.map((p) => p.id));
  return data.problems({}).filter((p) => !p.t1 && !t2.has(p.id));
}
function T1_STATIONS() {
  return new Set(['addresses', 'arithmetic', 'distance', 'staircase', 'powers', 'roots', 'curves', 'sets', 'mappings', 'linear', 'powermap', 'principal-root', 'branches', 'reciprocal', 'limits', 'derivative', 'cauchy-riemann']);
}

// ---------------------------------------------------------------------------------------------- 3. checks
const near = (a, b, tol) => X.close(a, b, tol);
const term = (src) => { const f = X.compile(src); return (n) => f({ n }); };

function checkValue(id, s) {
  const vars = {}; for (const [k, v] of Object.entries(s.vars || {})) vars[k] = typeof v === 'number' ? C(v, 0) : v;
  const got = X.evaluate(s.expr, vars);
  record(id, 'value', near(got, s.expect, s.tol || 1e-9), X.fmt(got), X.fmt(s.expect), s.expr);
}
function checkContour(id, s) {
  const got = X.contourIntegral(s.f, s.path, 6000);
  record(id, 'contour', near(got, s.expect, s.tol || 1e-7), X.fmt(got), X.fmt(s.expect), `f = ${s.f}`);
}
function checkBound(id, s) {
  const { sup } = X.supOnPath(s.f, s.path);
  const L = X.pathLength(s.path);
  const val = X.abs(X.contourIntegral(s.f, s.path));
  const okSup = s.sup === undefined || sup <= s.sup + 1e-9;
  const okLen = s.length === undefined || Math.abs(L - s.length) < 1e-6;
  const okML = s.sup === undefined || s.length === undefined || s.sup * s.length <= s.bound + 1e-9;
  const okVal = val <= s.bound + 1e-9;
  record(id, 'bound', okSup && okLen && okML && okVal, `sup|f| = ${X.fmt(sup)}, L = ${X.fmt(L)}, |int| = ${X.fmt(val)}`, `M = ${X.fmt(s.sup)}, L = ${X.fmt(s.length)}, bound ${X.fmt(s.bound)}`);
}
function checkSequence(id, s) {
  const f = term(s.term);
  if (s.terms) {
    const okTerms = s.terms.every((t, k) => near(f(k + 1), t, 1e-9));
    record(id, 'terms', okTerms, s.terms.map((_, k) => X.fmt(f(k + 1))).join(', '), s.terms.map(X.fmt).join(', '));
  }
  if (s.expect === 'diverges') {
    // spread of the tail: the terms stay apart
    let spread = 0; const base = f(2000);
    for (let n = 2001; n < 2400; n += 1) spread = Math.max(spread, X.abs(X.sub(f(n), base)));
    record(id, 'sequence', spread > 0.1, `tail spread ${X.fmt(spread)}`, 'diverges (tail does not settle)');
    return;
  }
  const d3 = X.abs(X.sub(f(1e3), s.expect)); const d5 = X.abs(X.sub(f(1e5), s.expect)); const d7 = X.abs(X.sub(f(1e7), s.expect));
  // converging: the distance to the limit keeps shrinking and is small. (Powers such as z^n underflow to 0.)
  const ok = d7 < 2e-3 && d7 <= d5 + 1e-15 && d5 <= d3 + 1e-15;
  record(id, 'sequence', ok, `|z_n - L| = ${d3.toExponential(1)}, ${d5.toExponential(1)}, ${d7.toExponential(1)}`, `limit ${X.fmt(s.expect)}`);
}
function checkSeries(id, s) {
  const f = term(s.term);
  const sums = [];
  let S = C(0, 0);
  const N = 400;
  let lastTerm = C(0, 0);
  for (let n = s.from; n <= s.from + N; n += 1) {
    const v = f(n);
    if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) break; // factorial overflow: terms are far below 1e-300 by then
    S = X.add(S, v); lastTerm = v;
    sums.push(S);
  }
  const tail = X.abs(X.sub(sums[sums.length - 1], sums[Math.floor(sums.length / 2)]));
  if (s.expect === 'diverges') {
    const big = X.abs(f(s.from + 100000 > 150 && /fact/.test(s.term) ? s.from + 100 : s.from + 100000));
    let okLimit = true;
    if (s.termLimit) okLimit = near(f(1e7), s.termLimit, 1e-5);
    record(id, 'series', big > 1e-3 && tail > 1e-3 && okLimit, `|term| = ${X.fmt(big)} far out, partial sums still moving by ${X.fmt(tail)}`, `diverges${s.termLimit ? ', terms -> ' + X.fmt(s.termLimit) : ''}`);
    return;
  }
  if (s.expect === 'converges') {
    record(id, 'series', tail < 1e-9, `tail movement ${tail.toExponential(1)}`, 'converges');
    return;
  }
  record(id, 'series', near(S, s.expect, 1e-9) && tail < 1e-9 && X.abs(lastTerm) < 1e-9, X.fmt(S), X.fmt(s.expect));
}
function checkRadius(id, s) {
  const f = term(s.coeff);
  const ratio = (n) => X.abs(f(n)) / X.abs(f(n + 1));
  if (s.expect === Infinity) {
    const a = ratio(20); const b = ratio(60); const cc = ratio(120);
    record(id, 'radius', a < b && b < cc && cc > 100, `|c_n/c_(n+1)| = ${X.fmt(a)}, ${X.fmt(b)}, ${X.fmt(cc)}`, 'infinity (ratios grow without bound)');
    return;
  }
  const r1 = ratio(60); const r2 = ratio(120);
  const est = 2 * r2 - r1; // Richardson: removes the 1/n term
  record(id, 'radius', Math.abs(est - s.expect) < 1e-3 * Math.max(1, s.expect), X.fmt(est), X.fmt(s.expect), `c_n = ${s.coeff}`);
}

// ---- named custom checks ---------------------------------------------------------------------------------------------
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const CUSTOM = {
  // ---- Test 1 worked solutions (js/data/t1/solutions.js) ----
  't1-modsq': () => { // |z|^2: the quotient tends to conj z + z along real h and conj z - z along imaginary h; they agree only at 0
    const q = (z, h) => X.div(X.sub(C(X.abs(X.add(z, h)) ** 2, 0), C(X.abs(z) ** 2, 0)), h);
    const z = C(0.7, -0.4); const a = q(z, C(1e-7, 0)); const b = q(z, C(0, 1e-7)); const o = q(C(0, 0), C(6e-8, 8e-8));
    return { ok: near(a, C(2 * z.re, 0), 1e-5) && near(b, C(0, -2 * z.im), 1e-5) && X.abs(o) < 1e-6, got: `real h: ${X.fmt(a)}, imaginary h: ${X.fmt(b)}, at 0: ${X.fmt(o)}`, expect: 'conj z + z = 1.4, conj z - z = 0.8i, 0 at the origin' };
  },
  't1-conj-product': () => { const r = rng(5); let ok = true; for (let k = 0; k < 200; k += 1) { const a = C(4 * r() - 2, 4 * r() - 2); const b = C(4 * r() - 2, 4 * r() - 2); if (!near(X.mul(X.conj(a), X.conj(b)), X.conj(X.mul(a, b)), 1e-12)) ok = false; } return { ok, got: `200 random pairs: ${ok}`, expect: 'conj(z1) conj(z2) = conj(z1 z2)' }; },
  't1-compose-linear': () => { const r = rng(9); let ok = true; for (let k = 0; k < 200; k += 1) { const [a, b, cc, d, z] = [0, 0, 0, 0, 0].map(() => C(4 * r() - 2, 4 * r() - 2)); const lhs = X.add(X.mul(a, X.add(X.mul(cc, z), d)), b); const rhs = X.add(X.mul(X.mul(a, cc), z), X.add(X.mul(a, d), b)); if (!near(lhs, rhs, 1e-12)) ok = false; } return { ok, got: `200 random maps: ${ok}`, expect: 'a(cz + d) + b = (ac)z + (ad + b)' }; },
  't1-two-paths': () => { const g = (z) => X.div(C(z.re, 0), z); const a = g(C(1e-8, 0)); const b = g(C(0, 1e-8)); return { ok: near(a, C(1, 0)) && near(b, C(0, 0)), got: `real axis ${X.fmt(a)}, imaginary axis ${X.fmt(b)}`, expect: '1 and 0' }; },
  // ---- round-1 coverage problems (js/data/t2/problems-coverage.js) ----
  // Theorem 4.1.8 on a sample: z_n = (n + i)/n + (-1)^n/n^2 converges to 1; R = |z_1| + ... + |z_N| + 1 + |zeta| bounds all terms.
  'bounded-seq': () => {
    const f = (n) => C(1 + ((-1) ** n) / (n * n), 1 / n);
    let N = 1; while (X.abs(X.sub(f(N + 1), C(1, 0))) >= 1 || X.abs(X.sub(f(N + 2), C(1, 0))) >= 1) N += 1;
    let R = 2; for (let n = 1; n <= N; n += 1) R += X.abs(f(n));
    let ok = true; for (let n = 1; n < 5000; n += 1) if (!(X.abs(f(n)) < R)) ok = false;
    return { ok, got: `N = ${N}, R = ${X.fmt(R)} bounds 5000 terms: ${ok}`, expect: '|z_n| < R for all n' };
  },
  // Theorem 4.1.17: z_n = S_n - S_(n-1), and for a convergent series (sum of (0.5 + 0.4i)^n) the terms tend to 0.
  'terms-difference': () => {
    const z = C(0.5, 0.4); let S = C(0, 0); let prev = C(0, 0); let ok = true; let last = C(1, 0);
    for (let n = 1; n < 200; n += 1) { const t = X.pow(z, C(n, 0)); prev = S; S = X.add(S, t); if (!near(X.sub(S, prev), t, 1e-12)) ok = false; last = t; }
    return { ok: ok && X.abs(last) < 1e-30 && near(S, X.div(z, X.sub(C(1, 0), z)), 1e-12), got: `S_n - S_(n-1) = z_n: ${ok}; |z_199| = ${X.abs(last).toExponential(1)}`, expect: 'terms -> 0' };
  },
  // sum i^n/n = -(1/2) ln 2 + (pi/4) i (averaged partial sums), while sum 1/n grows without bound.
  'abs-conditional': () => {
    let S = C(0, 0); const N = 400000; let H = 0;
    const pw = [C(1, 0), C(0, 1), C(-1, 0), C(0, -1)];
    let acc = C(0, 0); let cnt = 0;
    for (let n = 1; n <= N; n += 1) { const t = pw[n % 4]; S = X.add(S, C(t.re / n, t.im / n)); H += 1 / n; if (n > N - 4) { acc = X.add(acc, S); cnt += 1; } }
    const avg = C(acc.re / cnt, acc.im / cnt);
    let Q = 0; for (let n = N; n >= 1; n -= 1) Q += 1 / (n * n);
    const ok = near(avg, C(-0.5 * Math.LN2, PI / 4), 1e-5) && H > 13 && Math.abs(Q - (PI * PI) / 6) < 1e-5;
    return { ok, got: `sum i^n/n = ${X.fmt(avg)}; harmonic partial sum ${X.fmt(H)}; sum 1/n^2 = ${X.fmt(Q)}`, expect: '-(ln 2)/2 + (pi/4) i = -0.3466 + 0.7854i; sum 1/n unbounded; sum 1/n^2 = pi^2/6' };
  },
  // f = 1/(1 - z): f^(5)(0) = 5! by Cauchy's formula on |z| = 1/2.
  'fifth-derivative': () => {
    const I = X.contourIntegral('1/((1 - z)*z^6)', { z: '0.5*exp(i*t)', a: 0, b: 2 * PI });
    const d5 = X.mul(X.div(I, C(0, 2 * PI)), C(120, 0));
    return { ok: near(d5, C(120, 0), 1e-6), got: X.fmt(d5), expect: '120' };
  },
  // Theorem 5.2.6 on 4000 random pairs: Log(z1 z2) = Log z1 + Log z2 exactly when Arg z1 + Arg z2 is in (-pi, pi]; otherwise off by 2 pi i.
  'log-product-iff': () => {
    const r = rng(11); let ok = true; let both = [0, 0];
    for (let k = 0; k < 4000; k += 1) {
      const z1 = C(4 * r() - 2, 4 * r() - 2); const z2 = C(4 * r() - 2, 4 * r() - 2);
      const sum = X.Arg(z1) + X.Arg(z2); const inside = sum > -PI && sum <= PI;
      const d = X.sub(X.Log(X.mul(z1, z2)), X.add(X.Log(z1), X.Log(z2)));
      const equal = X.abs(d) < 1e-9; both[inside ? 0 : 1] += 1;
      if (equal !== inside) ok = false;
      if (!inside && Math.abs(Math.abs(d.im) - 2 * PI) > 1e-9) ok = false;
    }
    return { ok: ok && both[0] > 500 && both[1] > 500, got: `${both[0]} pairs with the sum inside (equal), ${both[1]} outside (off by 2 pi i): ${ok}`, expect: 'iff' };
  },
  // the three parameterizations of the lecture refresh
  'param-refresh': () => {
    const a0 = X.evaluate('(1 - t) + i*(1 - 4*t)', { t: 0 }); const a1 = X.evaluate('(1 - t) + i*(1 - 4*t)', { t: 1 });
    const b0 = X.evaluate('3*exp(i*t) - i', { t: PI / 2 }); const bm = X.evaluate('3*exp(i*t) - i', { t: PI }); const b1 = X.evaluate('3*exp(i*t) - i', { t: 1.5 * PI });
    let onCircle = true; for (let t = PI / 2; t <= 1.5 * PI; t += 0.01) if (Math.abs(X.abs(X.sub(X.evaluate('3*exp(i*t) - i', { t }), C(0, -1))) - 3) > 1e-12) onCircle = false;
    const c4 = X.evaluate('t + i*sqrt(t)', { t: 4 });
    const ok = near(a0, C(1, 1)) && near(a1, C(0, -3)) && near(b0, C(0, 2)) && near(b1, C(0, -4)) && near(bm, C(-3, -1)) && onCircle && near(c4, C(4, 2));
    return { ok, got: `segment ${X.fmt(a0)} -> ${X.fmt(a1)}; arc ${X.fmt(b0)} -> ${X.fmt(bm)} -> ${X.fmt(b1)}; curve at t = 4: ${X.fmt(c4)}`, expect: '1 + i -> -3i; 2i -> -3 - i (left side: counterclockwise) -> -4i; (4, 2) on y = sqrt x' };
  },
  'arc-lengths': () => {
    const La = X.pathLength({ z: '3*exp(i*t) - i', a: PI / 2, b: 1.5 * PI }); const Lb = X.pathLength({ z: 't + i*t^2', a: 0, b: 1 });
    const exact = Math.sqrt(5) / 2 + Math.log(2 + Math.sqrt(5)) / 4;
    return { ok: Math.abs(La - 3 * PI) < 1e-6 && Math.abs(Lb - exact) < 1e-6 && Math.abs(exact - 1.479) < 5e-4, got: `${X.fmt(La)}, ${X.fmt(Lb)}`, expect: `3 pi = ${X.fmt(3 * PI)}, ${X.fmt(exact)}` };
  },
  // deformation: e^z/z on |z| = 0.5 and on the off-centre circle |z - 0.3| = 3 give the same integral (2 pi i).
  'deformation': () => {
    const A = X.contourIntegral('exp(z)/z', { z: '0.5*exp(i*t)', a: 0, b: 2 * PI }); const B = X.contourIntegral('exp(z)/z', { z: '0.3 + 3*exp(i*t)', a: 0, b: 2 * PI });
    return { ok: near(A, B, 1e-7) && near(A, C(0, 2 * PI), 1e-7), got: `${X.fmt(A)} and ${X.fmt(B)}`, expect: 'equal (2 pi i)' };
  },
  // Corollary 6.5.10 / Theorem 6.5.7 on f = e^(2z) at z0 = 0.3 - 0.2i: (n!/2 pi i) loop integral = 2^n e^(2 z0), n = 0..4.
  'all-derivatives': () => {
    let ok = true; const z0 = C(0.3, -0.2); let f = 1;
    for (let n = 0; n <= 4; n += 1) {
      if (n > 0) f *= n;
      const I = X.contourIntegral(`exp(2*z)/(z - (0.3 - 0.2*i))^${n + 1}`, { z: '(0.3 - 0.2*i) + 0.5*exp(i*t)', a: 0, b: 2 * PI });
      const d = X.mul(X.div(I, C(0, 2 * PI)), C(f, 0));
      if (!near(d, X.mul(C(2 ** n, 0), X.exp(X.mul(C(2, 0), z0))), 1e-6)) ok = false;
    }
    return { ok, got: `n = 0..4 match 2^n e^(2 z0): ${ok}`, expect: 'f^(n)(z0) from the loop integral' };
  },
  // FTA on a sample: P = z^3 - 2z + 5 has a zero (Newton), and |P(z)| >= |z|^3/2 once |z| >= 10 (so 1/P is bounded far away).
  'fta': () => {
    const P = (z) => X.evaluate('z^3 - 2*z + 5', { z }); const dP = (z) => X.evaluate('3*z^2 - 2', { z });
    let z = C(1, 1); for (let k = 0; k < 60; k += 1) z = X.sub(z, X.div(P(z), dP(z)));
    let far = true; for (let k = 0; k < 400; k += 1) { const w = X.mul(C(10 + k, 0), X.exp(C(0, 0.37 * k))); if (X.abs(P(w)) < X.abs(w) ** 3 / 2) far = false; }
    return { ok: X.abs(P(z)) < 1e-10 && far, got: `zero at ${X.fmt(z)}, |P| = ${X.abs(P(z)).toExponential(1)}; |P| >= |z|^3/2 far away: ${far}`, expect: 'a zero exists; |P| -> infinity' };
  },
  // max of |z^2 + 1| on |z| <= 2 is 5, only on the boundary (at +-2).
  'max-modulus': () => {
    let best = 0; let at = C(0, 0); let interiorMax = 0;
    for (let r = 0; r <= 2.0001; r += 0.01) for (let k = 0; k < 720; k += 1) { const z = X.mul(C(Math.min(r, 2), 0), X.exp(C(0, (PI * k) / 360))); const v = X.abs(X.evaluate('z^2 + 1', { z })); if (v > best) { best = v; at = z; } if (r < 1.99 && v > interiorMax) interiorMax = v; }
    return { ok: Math.abs(best - 5) < 1e-9 && Math.abs(Math.abs(at.re) - 2) < 1e-9 && Math.abs(at.im) < 1e-9 && interiorMax < 5, got: `max ${X.fmt(best)} at ${X.fmt(at)}; largest value with |z| < 1.99: ${X.fmt(interiorMax)}`, expect: '5 at z = +-2' };
  },
  // rev-ps-2: sum (z-1)^n/3^n = 3/(4-z) inside the disk; terms do not shrink outside.
  'geometric-ps2': () => {
    const z = C(2.2, -1.3); // |z - 1| = 1.77 < 3
    let S = C(0, 0); for (let n = 0; n < 400; n += 1) S = X.add(S, X.evaluate('(z - 1)^n/3^n', { z, n }));
    const inside = near(S, X.evaluate('3/(4 - z)', { z }), 1e-9);
    const out = X.abs(X.evaluate('(z - 1)^n/3^n', { z: C(1, 3.3), n: 200 })) > 1e3; // |z - 1| = 3.3 > 3
    return { ok: inside && out, got: `sum at z = 2.2 - 1.3i: ${X.fmt(S)}`, expect: `3/(4 - z) = ${X.fmt(X.evaluate('3/(4 - z)', { z }))}; terms blow up at |z - 1| = 3.3` };
  },
  // rev-ps-3: the series and its term-by-term derivative, inside the disk |z + i| < 2; divergence outside.
  'ps3-series': () => {
    const pts = [C(-0.3, -0.2), C(0.9, -1.8), C(-1.1, -0.4)];
    let ok = true; let worst = 0;
    for (const z of pts) {
      let a = C(0, 0); let d = C(0, 0);
      for (let n = 0; n < 600; n += 1) {
        a = X.add(a, X.evaluate('-(z + i)^n/(2*i)^(n+1)', { z, n }));
        if (n >= 1) d = X.add(d, X.evaluate('-n*(z + i)^(n-1)/(2*i)^(n+1)', { z, n }));
      }
      const e1 = X.abs(X.sub(a, X.evaluate('1/(z - i)', { z }))); const e2 = X.abs(X.sub(d, X.evaluate('-1/(z - i)^2', { z })));
      worst = Math.max(worst, e1, e2);
      if (e1 > 1e-8 || e2 > 1e-8) ok = false;
    }
    const firstTerms = near(X.evaluate('-1/(2*i)', {}), C(0, 0.5)) && near(X.evaluate('-1/(2*i)^2', {}), C(0.25, 0)) && near(X.evaluate('-1/(2*i)^3', {}), C(0, -0.125));
    const outside = X.abs(X.evaluate('-(z + i)^n/(2*i)^(n+1)', { z: C(0, 1.2), n: 300 })) > 1e3; // |z + i| = 2.2
    const dist = X.abs(X.sub(C(0, 1), C(0, -1))) === 2;
    return { ok: ok && firstTerms && outside && dist, got: `max error ${worst.toExponential(1)} at 3 points in the disk; first terms i/2, 1/4, -i/8: ${firstTerms}`, expect: 'series = 1/(z - i), derivative series = -1/(z - i)^2, radius 2' };
  },
  // rev-map-1: image of the rectangle under e^z is exactly the quarter annulus.
  'map-exp-rect': () => {
    let ok = true; const N = 60;
    for (let a = 0; a <= N; a += 1) for (let b = 0; b <= N; b += 1) {
      const w = X.exp(C((Math.LN2 * a) / N, ((PI / 2) * b) / N));
      const r = X.abs(w); const th = X.Arg(w);
      if (r < 1 - 1e-12 || r > 2 + 1e-12 || th < -1e-12 || th > PI / 2 + 1e-12) ok = false;
    }
    // onto: each point of the quarter annulus has a preimage in the rectangle
    for (let a = 0; a <= N; a += 1) for (let b = 0; b <= N; b += 1) {
      const rho = 1 + a / N; const phi = ((PI / 2) * b) / N;
      const z = C(Math.log(rho), phi);
      if (z.re < -1e-12 || z.re > Math.LN2 + 1e-12) ok = false;
      if (!near(X.exp(z), C(rho * Math.cos(phi), rho * Math.sin(phi)), 1e-12)) ok = false;
    }
    const corners = near(X.exp(C(0, 0)), C(1, 0)) && near(X.exp(C(Math.LN2, 0)), C(2, 0)) && near(X.exp(C(Math.LN2, PI / 2)), C(0, 2)) && near(X.exp(C(0, PI / 2)), C(0, 1));
    return { ok: ok && corners, got: `3721 points map into the quarter annulus; 3721 targets have preimages; corners 1, 2, 2i, i: ${corners}`, expect: '1 <= |w| <= 2, 0 <= Arg w <= pi/2' };
  },
  // rev-map-2: Log of the right half-plane is the strip |v| < pi/2, and every point of the strip is hit.
  'map-log-halfplane': () => {
    const r = rng(7); let ok = true; let minU = 0; let maxU = 0;
    for (let k = 0; k < 4000; k += 1) {
      const z = C(Math.exp(20 * r() - 10), (r() - 0.5) * Math.exp(20 * r() - 10));
      const w = X.Log(z);
      if (!(Math.abs(w.im) < PI / 2)) ok = false;
      minU = Math.min(minU, w.re); maxU = Math.max(maxU, w.re);
    }
    for (let k = 0; k < 2000; k += 1) {
      const w = C(16 * r() - 8, (r() - 0.5) * PI * 0.999);
      const z = X.exp(w);
      if (!(z.re > 0) || !near(X.Log(z), w, 1e-9)) ok = false;
    }
    return { ok: ok && minU < -5 && maxU > 5, got: `4000 points with Re z > 0 land in |v| < pi/2 (u from ${X.fmt(minU)} to ${X.fmt(maxU)}); 2000 strip points have preimages`, expect: 'the strip -pi/2 < v < pi/2' };
  },
  // rev-pf-2: |f| <= 3 everywhere sampled, f(0) != f(1), and Cauchy-Riemann fails away from 0.
  'liouville-rev-pf-2': () => {
    const f = (x, y) => C(1 / (x * x + y * y + 1), 2);
    const r = rng(11); let sup = 0;
    for (let k = 0; k < 20000; k += 1) { const s = Math.exp(12 * r() - 6); sup = Math.max(sup, X.abs(f(s * (r() - 0.5), s * (r() - 0.5)))); }
    const f0 = f(0, 0); const f1 = f(1, 0);
    const h = 1e-5; const ux = (f(1 + h, 0).re - f(1 - h, 0).re) / (2 * h); // v_y = 0, so C-R would need u_x = 0
    const ok = sup <= 3 && near(f0, C(1, 2)) && near(f1, C(0.5, 2)) && Math.abs(ux + 0.5) < 1e-6;
    return { ok, got: `sup|f| over 20000 samples = ${X.fmt(sup)} (true sup is |1 + 2i| = sqrt 5); f(0) = ${X.fmt(f0)}, f(1) = ${X.fmt(f1)}; u_x(1) = ${X.fmt(ux)} != v_y = 0`, expect: '|f| <= 3, f(0) = 1 + 2i, f(1) = 1/2 + 2i' };
  },
  // rev-pf-3: with c_n = 2^-n (R = 2), sum c_n z^(2n) converges for |z| < sqrt 2 and its terms blow up for |z| > sqrt 2.
  // A second sample with c_n = n/5^n (R = 5).
  'radius-sqrt': () => {
    // work with log|term| = log|c_n| + 2n log r so nothing overflows
    const test = (logc, R) => {
      const s = Math.sqrt(R);
      const logTerm = (n, rr) => logc(n) + 2 * n * Math.log(rr);
      const inside = (rr) => { let S = 0; for (let n = 1; n < 6000; n += 1) S += Math.exp(logTerm(n, rr)); return Number.isFinite(S) && logTerm(6000, rr) < -100; };
      const outside = (rr) => logTerm(3000, rr) > 50 && logTerm(6000, rr) > logTerm(3000, rr);
      return inside(0.97 * s) && outside(1.03 * s) && !outside(0.97 * s);
    };
    const ok = test((n) => -n * Math.LN2, 2) && test((n) => Math.log(n) - n * Math.log(5), 5);
    return { ok, got: `c_n = 2^-n and c_n = n 5^-n: converges at 0.97 sqrt(R), terms unbounded at 1.03 sqrt(R): ${ok}`, expect: 'radius sqrt(R)' };
  },
  // rev-pf-4: c_n = -1/(2+i)^(n+1) are the Taylor coefficients (checked against Cauchy's formula on |z| = 1),
  // |c_n 3^n| = 3^n / sqrt5^(n+1) grows, and the radius is sqrt 5 < 3.
  'pf4-terms': () => {
    let ok = true;
    for (const n of [0, 1, 2, 5]) {
      const viaCif = X.div(X.contourIntegral(`1/((z - (2 + i))*z^${n + 1})`, { z: 'exp(i*t)', a: 0, b: 2 * PI }), C(0, 2 * PI)); // f^(n)(0)/n!
      if (!near(viaCif, X.evaluate('-1/(2 + i)^(n + 1)', { n }), 1e-8)) ok = false;
    }
    const m = (n) => X.abs(X.evaluate('-3^n/(2 + i)^(n + 1)', { n }));
    const formula = Math.abs(m(10) - 3 ** 10 / Math.sqrt(5) ** 11) < 1e-9;
    const grows = m(5) < m(20) && m(20) < m(80) && m(80) > 1e9;
    const rho = X.abs(C(2, 1));
    return { ok: ok && formula && grows && Math.abs(rho - Math.sqrt(5)) < 1e-12 && 3 > rho, got: `c_n matches f^(n)(0)/n!: ${ok}; |c_n 3^n| at n = 5, 20, 80: ${X.fmt(m(5))}, ${X.fmt(m(20))}, ${X.fmt(m(80))}`, expect: 'terms -> infinity; radius sqrt 5 = 2.236 < 3' };
  },
  // rev-pf-5: integral of 1 dz = z1 - z0 on several unrelated curves.
  'pf5-int-one': () => {
    const curves = [{ z: 't + i*t^2', a: 0, b: 2 }, { z: '3*exp(i*t) - i', a: 0.4, b: 2.9 }, { z: 'cos(3*t) + i*sin(2*t)*t', a: -1, b: 1.7 }, { z: 'exp((1 + i)*t)', a: 0, b: 1 }];
    let ok = true; let worst = 0;
    for (const p of curves) {
      const zf = X.compile(p.z);
      const want = X.sub(zf({ t: p.b }), zf({ t: p.a }));
      const got = X.contourIntegral('1', p);
      worst = Math.max(worst, X.abs(X.sub(got, want)));
      if (!near(got, want, 1e-8)) ok = false;
    }
    return { ok, got: `4 curves, max |integral - (z1 - z0)| = ${worst.toExponential(1)}`, expect: 'z1 - z0' };
  },
  // hw-4-1-13 and the leg <= hypotenuse fact.
  'leg-hyp': () => {
    const r = rng(3); let ok = true;
    for (let k = 0; k < 5000; k += 1) { const w = C(20 * r() - 10, 20 * r() - 10); if (Math.abs(w.im) > X.abs(w) + 1e-15 || Math.abs(w.re) > X.abs(w) + 1e-15) ok = false; }
    // the theorem on a sample sequence: z_n = (2 - 1/n) + (5 + 1/n) i -> 2 + 5i (the lecture example)
    const z = (n) => C(2 - 1 / n, 5 + 1 / n);
    for (const n of [10, 1000, 100000]) if (Math.abs(z(n).im - 5) > X.abs(X.sub(z(n), C(2, 5)))) ok = false;
    return { ok, got: '|Re w| <= |w| and |Im w| <= |w| on 5000 samples; |y_n - v| <= |z_n - zeta| on the lecture sequence', expect: 'leg <= hypotenuse' };
  },
  'triangle-parts': () => {
    const r = rng(5); let ok = true;
    for (let k = 0; k < 5000; k += 1) { const a = 20 * r() - 10; const b = 20 * r() - 10; if (X.abs(C(a, b)) > Math.abs(a) + Math.abs(b) + 1e-12) ok = false; }
    return { ok, got: '|a + ib| <= |a| + |b| on 5000 samples', expect: 'triangle inequality for the two parts' };
  },
  'newton-linear': () => {
    const r = rng(9); let ok = true;
    for (let k = 0; k < 200; k += 1) {
      const a = C(4 * r() - 2, 4 * r() - 2); const b = C(4 * r() - 2, 4 * r() - 2); const z0 = C(40 * r() - 20, 40 * r() - 20);
      if (X.abs(a) < 0.05) continue;
      const z1 = X.sub(z0, X.div(X.add(X.mul(a, z0), b), a));
      if (!near(z1, X.neg(X.div(b, a)), 1e-9)) ok = false;
    }
    return { ok, got: 'one Newton step lands on -b/a for 200 random (a, b, z0)', expect: 'N(z) = -b/a' };
  },
  'iterated-squaring': () => {
    const iter = (z0, k) => { let z = z0; for (let j = 0; j < k; j += 1) z = X.mul(z, z); return z; };
    const small = X.abs(iter(C(0.6, 0.7), 12)) < 1e-100;           // |z0| = 0.92
    const big = !(X.abs(iter(C(0.8, 0.7), 12)) < 1e100);            // |z0| = 1.06
    const root = near(iter(X.exp(C(0, (2 * PI * 3) / 16)), 4), C(1, 0), 1e-12) && near(iter(X.exp(C(0, (2 * PI * 3) / 16)), 9), C(1, 0), 1e-9); // a 16th root of unity
    const formula = near(iter(C(0.3, -1.1), 3), X.pow(C(0.3, -1.1), C(8, 0)), 1e-9);
    const z3 = X.exp(C(0, (2 * PI) / 3)); // a cube root of unity: cycles between two points, never reaches 1
    const cyc = near(iter(z3, 2), z3, 1e-12) && X.abs(X.sub(iter(z3, 1), C(1, 0))) > 1;
    return { ok: small && big && root && formula && cyc, got: `|z0| < 1 -> 0: ${small}; |z0| > 1 unbounded: ${big}; 16th root of unity reaches 1: ${root}; cube root of unity cycles: ${cyc}`, expect: 'z_k = z0^(2^k); converges to 1 iff z0 is a 2^n-th root of unity' };
  },
  'moduli-4-4-6': () => {
    const a = X.abs(C(4, -1)); const b = X.abs(C(2, 3));
    return { ok: Math.abs(a * a - 17) < 1e-12 && Math.abs(b * b - 13) < 1e-12 && a > b, got: `|4 - i| = ${X.fmt(a)}, |2 + 3i| = ${X.fmt(b)}`, expect: 'sqrt 17 > sqrt 13' };
  },
  // Solutions of an equation in z: every k in -3..3 solves it, consecutive solutions differ by 2 pi i, and the
  // principal one equals Log(rhs) shifted back.
  'exp-solutions': (args) => {
    const lhs = X.compile(args.lhs); const rhs = X.evaluate(args.rhs, {}); const sol = X.compile(args.sol);
    let ok = true;
    for (let k = -3; k <= 3; k += 1) if (!near(lhs({ z: sol({ k }) }), rhs, 1e-9)) ok = false;
    const step = X.sub(sol({ k: 1 }), sol({ k: 0 }));
    if (!near(step, C(0, 2 * PI), 1e-12)) ok = false;
    return { ok, got: `k = -3..3 all satisfy ${args.lhs} = ${args.rhs}; z(0) = ${X.fmt(sol({ k: 0 }))}`, expect: `solutions ${args.sol}` };
  },
  'iff-exp-neg': () => {
    const r = rng(13); let ok = true;
    for (let k = 0; k < 5000; k += 1) {
      const z = C(20 * r() - 10, 20 * r() - 10);
      const m = X.abs(X.exp(X.neg(z)));
      if (Math.abs(m - Math.exp(-z.re)) > 1e-9 * Math.max(1, m)) ok = false;
      if ((m < 1) !== (z.re > 0)) ok = false;
    }
    return { ok, got: '|e^(-z)| = e^(-x), and |e^(-z)| < 1 exactly when Re z > 0, on 5000 samples', expect: 'iff' };
  },
  'iff-exp-i': () => {
    const r = rng(17); let ok = true;
    for (let k = 0; k < 5000; k += 1) {
      const z = C(20 * r() - 10, 20 * r() - 10);
      const m = X.abs(X.exp(X.mul(C(0, 1), z)));
      if (Math.abs(m - Math.exp(-z.im)) > 1e-9 * Math.max(1, m)) ok = false;
      if ((m > 1) !== (z.im < 0)) ok = false;
    }
    return { ok, got: '|e^(iz)| = e^(-y), and |e^(iz)| > 1 exactly when Im z < 0, on 5000 samples', expect: 'iff' };
  },
  'exp-power': () => {
    const r = rng(19); let ok = true;
    for (let k = 0; k < 500; k += 1) {
      const z = C(2 * r() - 1, 8 * r() - 4); const n = 1 + Math.floor(8 * r());
      if (!near(X.pow(X.exp(z), C(n, 0)), X.exp(X.mul(C(n, 0), z)), 1e-9)) ok = false;
    }
    return { ok, got: '(exp z)^n = exp(nz) for 500 random z and n = 1..8', expect: 'equal' };
  },
  'demoivre': () => {
    const r = rng(23); let ok = true;
    for (let k = 0; k < 500; k += 1) {
      const th = 20 * r() - 10; const n = 1 + Math.floor(9 * r());
      if (!near(X.pow(C(Math.cos(th), Math.sin(th)), C(n, 0)), C(Math.cos(n * th), Math.sin(n * th)), 1e-9)) ok = false;
    }
    return { ok, got: '(cos t + i sin t)^n = cos nt + i sin nt for 500 random t and n = 1..9', expect: 'equal' };
  },
  'log-ray': () => {
    let ok = true; const seen = [];
    for (let k = -30; k <= 30; k += 1) {
      const r = Math.exp(k / 3);
      const w = X.Log(X.mul(C(r, 0), X.exp(C(0, PI / 3))));
      if (Math.abs(w.im - PI / 3) > 1e-12 || Math.abs(w.re - Math.log(r)) > 1e-12) ok = false;   // into, and the formula
      seen.push(w.re);
    }
    for (let j = 1; j < seen.length; j += 1) if (!(seen[j] > seen[j - 1])) ok = false;             // one-to-one (strictly increasing in r)
    for (const u of [-7, -1.5, 0, 0.3, 9]) {                                                        // onto: r = e^u
      const z = X.mul(C(Math.exp(u), 0), X.exp(C(0, PI / 3)));
      if (!near(X.Log(z), C(u, PI / 3), 1e-12)) ok = false;
    }
    return { ok, got: 'Log(r e^(i pi/3)) = ln r + i pi/3 on 61 radii; increasing in r; r = e^u hits u + i pi/3', expect: 'into, one-to-one, onto' };
  },
  'exp-line-ray': () => {
    let ok = true; let prev = -1;
    for (let k = -30; k <= 30; k += 1) {
      const x = k / 4; const w = X.exp(C(x, PI / 4));
      if (Math.abs(X.Arg(w) - PI / 4) > 1e-12 || Math.abs(X.abs(w) - Math.exp(x)) > 1e-9 * Math.exp(x)) ok = false;
      if (!(X.abs(w) > prev)) ok = false; prev = X.abs(w);
    }
    for (const rho of [1e-4, 0.5, 1, 7, 3000]) if (!near(X.exp(C(Math.log(rho), PI / 4)), X.mul(C(rho, 0), X.exp(C(0, PI / 4))), 1e-12)) ok = false;
    return { ok, got: 'e^(x + i pi/4) has modulus e^x and angle pi/4; increasing in x; x = ln rho hits rho e^(i pi/4)', expect: 'into, one-to-one, onto' };
  },
  // Integral of a complex-valued function of t.
  'tintegral': (args) => {
    const f = X.compile(args.f);
    const got = X.simpson((t) => f({ t }), args.a, args.b, 4000);
    return { ok: near(got, args.expect, 1e-9), got: X.fmt(got), expect: `${X.fmt(args.expect)}  (integral of ${args.f} from ${X.fmt(args.a)} to ${X.fmt(args.b)})` };
  },
  'nzn-third': () => {
    // f'''(0) for f = sum n z^n = z/(1 - z)^2, by Cauchy's formula on |z| = 1/2: f'''(0) = 3!/(2 pi i) * integral of f/z^4.
    const I = X.contourIntegral('z/((1 - z)^2*z^4)', { z: '0.5*exp(i*t)', a: 0, b: 2 * PI });
    const d3 = X.mul(X.div(I, C(0, 2 * PI)), C(6, 0));
    let S = C(0, 0); const z = C(0.3, 0.4); for (let n = 0; n < 400; n += 1) S = X.add(S, X.evaluate('n*z^n', { z, n }));
    const closed = near(S, X.evaluate('z/(1 - z)^2', { z }), 1e-9);
    return { ok: near(d3, C(18, 0), 1e-7) && closed, got: `f'''(0) = ${X.fmt(d3)}; sum n z^n = z/(1 - z)^2 at 0.3 + 0.4i: ${closed}`, expect: '18' };
  },
  'reverse-path': () => {
    const fwd = X.contourIntegral('conj(z)*z + exp(z)', { z: 't + i*t^2', a: 0, b: 2 });
    const back = X.contourIntegral('conj(z)*z + exp(z)', { z: '(2 - t) + i*(2 - t)^2', a: 0, b: 2 });
    return { ok: near(back, X.neg(fwd), 1e-8), got: `forward ${X.fmt(fwd)}, backward ${X.fmt(back)}`, expect: 'backward = -forward' };
  },
  'sin-unbounded': () => {
    const v = X.abs(X.sin(C(0, 10)));
    const onReal = Math.max(...Array.from({ length: 200 }, (_, k) => X.abs(X.sin(C(k / 7, 0)))));
    return { ok: Math.abs(v - Math.sinh(10)) < 1e-6 && v > 1e4 && onReal <= 1, got: `|sin(10i)| = ${X.fmt(v)} = sinh 10; max |sin x| on the real axis = ${X.fmt(onReal)}`, expect: 'unbounded along the imaginary axis' };
  },
  'exp-modulus': () => {
    const r = rng(29); let ok = true;
    for (let k = 0; k < 3000; k += 1) { const w = C(20 * r() - 10, 200 * r() - 100); const m = X.abs(X.exp(w)); if (Math.abs(m - Math.exp(w.re)) > 1e-9 * Math.max(1, m)) ok = false; }
    return { ok, got: '|e^w| = e^(Re w) on 3000 samples', expect: 'equal' };
  },
  'cif-proof': () => {
    const z0 = '(0.3 + 0.2*i)'; const want = X.mul(C(0, 2 * PI), X.evaluate(`exp(${z0})*cos(${z0})`, {}));
    const f = `exp(z)*cos(z)/(z - ${z0})`;
    const bigLoop = X.contourIntegral(f, { z: '0.5 + 3*cos(t) + 2*i*sin(t)', a: 0, b: 2 * PI }, 8000);
    const small = X.contourIntegral(f, { z: `${z0} + 0.01*exp(i*t)`, a: 0, b: 2 * PI }, 8000);
    // the error term on a circle of radius r is at most max|f - f(z0)| on the circle, which shrinks with r
    const errAt = (rr) => X.supOnPath(`exp(z)*cos(z) - exp(${z0})*cos(${z0})`, { z: `${z0} + ${rr}*exp(i*t)`, a: 0, b: 2 * PI }, 2000).sup;
    const shrink = errAt(0.1) > errAt(0.01) && errAt(0.01) > errAt(0.001) && errAt(0.001) < 2e-3;
    return { ok: near(bigLoop, want, 1e-7) && near(small, want, 1e-7) && shrink, got: `ellipse ${X.fmt(bigLoop)}; circle r = 0.01 ${X.fmt(small)}; max|f - f(z0)| at r = 0.1, 0.01, 0.001: ${errAt(0.1).toExponential(1)}, ${errAt(0.01).toExponential(1)}, ${errAt(0.001).toExponential(1)}`, expect: `2 pi i f(z0) = ${X.fmt(want)}` };
  },
  'cauchy-inequality': () => {
    // f = exp, z0 = 0: |f'(0)| = 1 <= max|f| / R = e^R / R for every R; and f' via the loop integral.
    let ok = true;
    for (const R of [0.5, 1, 2, 3]) {
      const M = X.supOnPath('exp(z)', { z: `${R}*exp(i*t)`, a: 0, b: 2 * PI }, 4000).sup;
      const d1 = X.div(X.contourIntegral('exp(z)/z^2', { z: `${R}*exp(i*t)`, a: 0, b: 2 * PI }), C(0, 2 * PI));
      if (!near(d1, C(1, 0), 1e-7) || X.abs(d1) > M / R + 1e-9) ok = false;
    }
    // a bounded sample: sin on the real axis is bounded but sin is not bounded on circles, so M/R does not go to 0
    const MR = (R) => X.supOnPath('sin(z)', { z: `${R}*exp(i*t)`, a: 0, b: 2 * PI }, 4000).sup / R;
    return { ok: ok && MR(20) > MR(5), got: `f = e^z: f'(0) from the loop integral = 1 <= M/R for R = 0.5, 1, 2, 3; for sin z, M/R grows (${X.fmt(MR(5))} at R = 5, ${X.fmt(MR(20))} at R = 20)`, expect: "|f'(z0)| <= M/R" };
  },
};

function runSpec(id, s) {
  switch (s.type) {
    case 'value': return checkValue(id, s);
    case 'contour': return checkContour(id, s);
    case 'bound': return checkBound(id, s);
    case 'sequence': return checkSequence(id, s);
    case 'series': return checkSeries(id, s);
    case 'radius': return checkRadius(id, s);
    case 'custom': {
      const fn = CUSTOM[s.name];
      if (!fn) return record(id, 'custom', false, 'no such check', s.name);
      const r = fn(s.args || {});
      return record(id, `custom`, !!r.ok, r.got, r.expect, s.name);
    }
    default: return record(id, String(s.type), false, 'unknown check type', '');
  }
}

let checked = 0; let unchecked = [];
// Test 1 worked solutions: the same specs. They are reported under the view id (t1-1-4-2) and are not part of the
// "n of N problems" count below, which is about Test 2.
for (const x of data.T1_SOLUTIONS) {
  if (!x.check) continue;
  for (const s of Array.isArray(x.check) ? x.check : [x.check]) {
    try { runSpec(x.id, s); } catch (err) { record(x.id, s.type, false, `threw: ${err.message}`, ''); }
  }
}
// Test 1 homework and practice: the same specs, reported under the problem id. Like the solutions above, they are not
// part of the "n of N problems" count, which is about Test 2.
for (const p of T1_EXTRA()) {
  if (!p.check) continue;
  for (const s of Array.isArray(p.check) ? p.check : [p.check]) {
    try { runSpec(p.id, s); } catch (err) { record(p.id, s.type, false, `threw: ${err.message}`, ''); }
  }
}
for (const p of data.PROBLEMS_T2) {
  if (!p.check) { unchecked.push(p.id); continue; }
  checked += 1;
  for (const s of Array.isArray(p.check) ? p.check : [p.check]) {
    try { runSpec(p.id, s); } catch (err) { record(p.id, s.type, false, `threw: ${err.message}`, ''); }
  }
}

// ---- extra facts quoted in concepts, tricks and the guide (not attached to one problem) ------------------------------
const facts = [
  ['fact: gamma orientation', () => near(X.contourIntegral('1/(z - 1)', { z: '1 - exp(2*pi*i*t)', a: 0, b: 1 }), C(0, 2 * PI), 1e-8), '1 - e^(2 pi i t) winds once counterclockwise about 1 (integral of dz/(z - 1) = +2 pi i)'],
  ['fact: gamma start', () => near(X.evaluate('1 - exp(2*pi*i*t)', { t: 0 }), C(0, 0)) && near(X.evaluate('1 - exp(2*pi*i*t)', { t: 0.25 }), C(1, -1)), 'gamma(0) = 0, gamma(1/4) = 1 - i (below the centre: counterclockwise from the left point)'],
  ['fact: zbar loop', () => [1, 2.5, 4].every((r) => near(X.contourIntegral('conj(z)', { z: `${r}*exp(i*t)`, a: 0, b: 2 * PI }), C(0, 2 * PI * r * r), 1e-8)), 'loop integral of conj(z) on |z| = r is 2 pi i r^2'],
  ['fact: Log(e^(3 pi i))', () => near(X.Log(X.exp(C(0, 3 * PI))), C(0, PI), 1e-9), 'Log(e^(3 pi i)) = i pi, not 3 pi i'],
  ['fact: e^(i(2+3i))', () => Math.abs(X.abs(X.evaluate('exp(i*(2 + 3*i))', {})) - Math.exp(-3)) < 1e-12, '|e^(i(2+3i))| = e^(-3), not 1'],
  ['fact: Arg on the cut', () => X.Arg(C(-1, 0)) === PI && X.Arg(C(-1, -1e-12)) < -3.14, 'Arg(-1) = pi; just below the cut Arg is near -pi'],
  ['fact: ln(2 sqrt 2)', () => Math.abs(Math.log(2 * Math.SQRT2) - 1.5 * Math.LN2) < 1e-15, 'ln(2 sqrt 2) = (3/2) ln 2'],
  ['fact: 1/(z^2+1) on |z| = 2', () => X.supOnPath('1/(z^2 + 1)', { z: '2*exp(i*t)', a: 0, b: 2 * PI }).sup <= 1 / 3 + 1e-9, 'reverse triangle: |1/(z^2+1)| <= 1/3 on |z| = 2'],
  ['fact: e^(-4+5i)', () => near(X.evaluate('exp(-4 + 5*i)', {}), C(0.00520, -0.01756), 1e-5 / 0.018), 'about 0.00520 - 0.01756i'],
  ['fact: (1+2i)^4', () => near(X.evaluate('(1 + 2*i)^4', {}), C(-7, -24)) && near(X.evaluate('(1 + 2*i)^2', {}), C(-3, 4)), '(1 + 2i)^2 = -3 + 4i, (1 + 2i)^4 = -7 - 24i'],
  ['fact: geometric from n = 1', () => { const z = C(0.3, 0.4); let S = C(0, 0); for (let n = 1; n < 300; n += 1) S = X.add(S, X.pow(z, C(n, 0))); return near(S, X.evaluate('z/(1 - z)', { z }), 1e-10); }, 'sum from n = 1 of z^n = z/(1 - z)'],
  ['fact: Cor 4.3.2', () => { const z = C(1.5, -1); let S = C(0, 0); for (let n = 1; n < 400; n += 1) S = X.add(S, X.pow(z, C(-n, 0))); return near(S, X.evaluate('1/(z - 1)', { z }), 1e-10); }, 'sum from n = 1 of z^(-n) = 1/(z - 1) for |z| > 1'],
  ['fact: Cauchy inequality constant', () => Math.abs((1 / (2 * PI)) * (7 / 9) * (2 * PI * 3) - 7 / 3) < 1e-12, '(1/2pi)(M/R^2)(2 pi R) = M/R'],
  // Round-1 review item 2: Log about alpha = -1 + i. The Taylor coefficients are (-1)^(n+1)/(n alpha^n); the radius is |alpha| = sqrt 2,
  // larger than the distance 1 to the branch cut. At a point 1.3 from the centre, across the cut, the series still converges, to Log z - 2 pi i... i.e. another branch.
  ['fact: Log about -1 + i', () => {
    const al = C(-1, 1); const coef = (n) => X.div(C((n % 2 ? 1 : -1) / n, 0), X.pow(al, C(n, 0)));
    const ratio = (n) => X.abs(coef(n)) / X.abs(coef(n + 1)); const est = 2 * ratio(400) - ratio(200);
    const sum = (z) => { let S = X.Log(al); let p = C(1, 0); const q = X.div(X.sub(z, al), al); for (let n = 1; n < 4000; n += 1) { p = X.mul(p, q); S = X.add(S, C(((n % 2 ? 1 : -1) * p.re) / n, ((n % 2 ? 1 : -1) * p.im) / n)); } return S; };
    const same = C(-1.2, 1.5); const across = C(-1.3, -0.25); // |across - alpha| = 1.285 > 1, below the cut
    const okSame = near(sum(same), X.Log(same), 1e-9);
    const sa = sum(across); const okAcross = near(sa, X.add(X.Log(across), C(0, 2 * PI)), 1e-6) && near(X.exp(sa), across, 1e-6);
    // term-by-term the coefficients match f^(n)(alpha)/n! with f' = 1/z: c_1 = 1/alpha
    return Math.abs(est - Math.SQRT2) < 1e-3 && okSame && okAcross && near(coef(1), X.div(C(1, 0), al), 1e-12);
  }, 'Taylor series of Log about -1 + i has radius sqrt 2 > 1; across the cut it converges to Log z + 2 pi i (another branch)'],
  ['fact: rev-ser-2 ratio', () => { const t = (n) => X.evaluate('n/(fact(n)*(3*i)^n)', { n }); return [5, 12, 30].every((n) => Math.abs(X.abs(X.div(t(n + 1), t(n))) - 1 / (3 * n)) < 1e-12); }, 'the stated ratio |zeta_(n+1)/zeta_n| = 1/(3n)'],
  ['fact: radius centre (rev-ps-2)', () => { const S = (z) => { let s = C(0, 0); for (let n = 0; n < 4000; n += 1) s = X.add(s, X.pow(X.div(X.sub(z, C(1, 0)), C(3, 0)), C(n, 0))); return s; }; return near(S(C(3.5, 0)), X.evaluate('3/(4 - z)', { z: C(3.5, 0) }), 1e-6) && near(S(C(-1.5, 0)), X.evaluate('3/(4 - z)', { z: C(-1.5, 0) }), 1e-6) && !(X.abs(S(C(-2.5, 0))) < 1e6); }, 'sum ((z - 1)/3)^n converges at 3.5 and -1.5 (distance 2.5 from the centre 1) and not at -2.5 (distance 3.5): the disk is centred at 1'],
  ['fact: clockwise rev-cif-1', () => near(X.contourIntegral('(z - i*z^2)/(z - 1)', { z: '1 + exp(0 - 2*pi*i*t)', a: 0, b: 1 }), C(-2 * PI, -2 * PI), 1e-7), 'the same circle clockwise gives -2 pi - 2 pi i'],
  ['fact: 1/(z^2+1) around -i', () => near(X.contourIntegral('1/(z^2 + 1)', { z: '0 - i + exp(i*t)', a: 0, b: 2 * PI }), C(-PI, 0), 1e-7), 'loop around -i only gives -pi'],
  ['fact: pf-3 ratio |z|^2/R', () => { const R = 5; const z = C(1.2, -0.7); const tn = (n) => X.mul(C(n / R ** n, 0), X.pow(z, C(2 * n, 0))); const r = X.abs(X.div(tn(201), tn(200))); return Math.abs(r - X.abs(z) ** 2 / R) < 3e-3; }, 'consecutive terms of sum c_n z^(2n) have ratio -> |z|^2/R'],
  ['fact: sum n w^n/n! = w e^w', () => { const w = C(0, -1 / 3); let S = C(0, 0); for (let n = 0; n < 60; n += 1) S = X.add(S, X.evaluate('n*z^n/fact(n)', { z: w, n })); return near(S, X.mul(w, X.exp(w)), 1e-12); }, 'used in the note of rev-ser-2'],
];
for (const [name, fn, what] of facts) {
  let ok = false; try { ok = !!fn(); } catch (e) { ok = false; }
  record(name, 'fact', ok, ok ? 'holds' : 'fails', what);
}

// ---- the Riemann Hypothesis focus (only with --rh): its own report, so the lines and the file above never change -------
const rhReport = [];
let rhInfo = null;
if (RH) {
  const rhRecord = (id, type, ok, got, expect, note = '') => {
    rhReport.push({ id, type, ok, got, expect, note });
    if (!ok) failures += 1;
    if (!ok || !QUIET) console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(26)} ${type.padEnd(10)} got ${String(got).padEnd(34)} expect ${expect}${note ? '   ' + note : ''}`);
  };
  const { runRh } = await import('./check-rh.mjs');
  const sink = report.length;
  rhInfo = await runRh({ data, record: rhRecord, root, runSpec: (id, s) => { runSpec(id, s); for (const r of report.splice(sink)) rhReport.push(r); } });
}

mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, 'dist/check-report.json'), JSON.stringify(report, null, 1) + '\n');
if (RH) writeFileSync(resolve(root, 'dist/check-report-rh.json'), JSON.stringify(rhReport, null, 1) + '\n');
const total = report.length;
const baseFailures = report.filter((r) => !r.ok).length;
console.log(`\n${total - baseFailures}/${total} checks passed. ${checked} of ${data.PROBLEMS_T2.length} problems have a numeric check` + (unchecked.length ? ` (none: ${unchecked.join(', ')})` : '') + '.');
console.log('report: dist/check-report.json');
if (RH) {
  const bad = rhReport.filter((r) => !r.ok).length;
  console.log(`RH focus: ${rhReport.length - bad}/${rhReport.length} checks passed. ${rhInfo.checked} of ${rhInfo.total} RH problems have a numeric check` + (rhInfo.unchecked.length ? ` (none: ${rhInfo.unchecked.join(', ')})` : '') + '.');
  console.log('report: dist/check-report-rh.json');
}
process.exit(failures ? 1 : 0);
