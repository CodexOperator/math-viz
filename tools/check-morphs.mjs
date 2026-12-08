#!/usr/bin/env node
// tools/check-morphs.mjs — checks the equation morphs, the algebra map and the "Watch the algebra" links.
//   node tools/check-morphs.mjs            prints a table, exits 1 on any failure
//   node tools/check-morphs.mjs --quiet    only failures and the summary
// What it checks:
//   1. every morph: a unique route-safe id, a known family and map node, and for every step: the «key:» tags are
//      well formed and unique, the TeX typesets in KaTeX, `from` and `cancel` name pieces that exist where they
//      should, and every `eq` / `le` identity holds at 24 random values of the morph's variables.
//   2. every "plug in values" track: each preset passes ok(), gives one line per step, and every line typesets.
//      Where a track names `expr` and `answer`, the number it ends on is recomputed by the calculator for every preset.
//   3. the algebra map: families, nodes, edges and threads refer to each other correctly, every identity typesets and
//      every identity with an `eq` holds numerically, every linked concept and morph exists.
//   4. MORPH_LINKS: every key names a real concept, trick, procedure step or problem step; every value names a real
//      morph (and a step inside it), node and family.
//   5. beats (js/morph/beats.js): a step may hold beats, lines shown before the step's own line, one act each. Every
//      beat and the own line of a step that has beats: an act of at most ten words, a focus of real keys, every changed
//      token inside the focus, at most one change region (two when marked `pair`), stale keys that exist, and a numeric
//      check: `v` equal to the last consistent line's `v` at 24 random points (lines with stale keys are skipped, so
//      the line that fixes them is checked against the line before the naming), or an `eq` / `le` of its own.
//      A values track gives one line per beat for such a step.
//   6. the snapshot (tools/morph-snapshot.json): the line of every step and the last values line of every step, for
//      every preset, are the same as before beats were added (beats only insert lines), and the recomputed answers
//      are the same numbers. `--snapshot` writes the file anew; do that only when a step is changed on purpose.
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const require = createRequire(import.meta.url);
const katex = require(resolve(root, 'vendor/katex/katex.min.js'));
const { MORPHS } = await import(resolve(root, 'js/morph/index.js'));
const { prepare } = await import(resolve(root, 'js/morph/engine.js'));
const { tokens, diff, focusCovers, focusRegions, keysOf } = await import(resolve(root, 'js/morph/beats.js'));
const { readFileSync, writeFileSync, existsSync } = await import('node:fs');
const { compileExpr, parseValue } = await import(resolve(root, 'js/morph/calc.js'));
const { F } = await import(resolve(root, 'js/morph/fmt.js'));
const { MORPH_LINKS, ALGEBRA_FAMILIES } = await import(resolve(root, 'js/data/morph-links.js'));
const { NODES, EDGES, THREADS } = await import(resolve(root, 'js/data/algebra/index.js'));
const data = await import(resolve(root, 'js/data/index.js'));

const QUIET = process.argv.includes('--quiet');
const MACROS = { '\\Re': '\\operatorname{Re}', '\\Im': '\\operatorname{Im}', '\\Arg': '\\operatorname{Arg}', '\\cj': '\\overline{#1}' };
let failures = 0;
let checks = 0;
const fail = (where, msg) => { failures++; console.log(`FAIL  ${where}: ${msg}`); };
const pass = (where, msg) => { checks++; if (!QUIET) console.log(`ok    ${where}${msg ? ': ' + msg : ''}`); };

function typesets(tex, where, display = true) {
  try {
    katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', trust: (c) => c.command === '\\htmlData', macros: { ...MACROS } });
    return true;
  } catch (err) { fail(where, `TeX: ${err.message}`); return false; }
}
function richTypesets(str, where) {
  const parts = String(str || '').split('$');
  if (parts.length % 2 === 0) { fail(where, 'an unmatched $ in the sentence'); return; }
  for (let i = 1; i < parts.length; i += 2) typesets(parts[i], `${where} (sentence)`, false);
}

// ---- the calculator itself (js/morph/calc.js): what a typed value means, against values worked out by hand
{
  const R3 = Math.sqrt(3);
  const VALUES = [
    ['1/2', 0.5, 0], ['-1/3', -1 / 3, 0], ['i/2', 0, 0.5], ['2i', 0, 2], ['3 - 2i', 3, -2], ['3i/2', 0, 1.5], ['1/(2i)', 0, -0.5], ['.5', 0.5, 0],
    ['-2^2', -4, 0], ['(-2)^2', 4, 0], ['2^-1', 0.5, 0], ['2^3^2', 512, 0], ['-i^2', 1, 0], ['2i^2', -2, 0], ['(2i)^2', -4, 0], ['1/2/2', 0.25, 0], ['1--1', 2, 0],
    ['2pi', 2 * Math.PI, 0], ['pi i', 0, Math.PI], ['2e^(i pi/3)', 1, R3], ['(1+i)(1-i)', 2, 0], ['2(3)', 6, 0], ['2e3', 2000, 0], ['2e', 2 * Math.E, 0],
    ['sqrt(-4)', 0, 2], ['Log(-1)', 0, Math.PI], ['Log(-(1))', 0, Math.PI], ['Log(-1 - 0i)', 0, Math.PI], ['Arg(-1)', Math.PI, 0], ['Arg(0)', 0, 0], ['Log(-i)', 0, -Math.PI / 2],
    ['(-1)^(1/2)', 0, 1], ['(-8)^(1/3)', 1, R3], ['i^i', Math.exp(-Math.PI / 2), 0], ['0^0', 1, 0], ['0^(1/2)', 0, 0], ['|3+4i|', 5, 0], ['fact(5)', 120, 0], ['fact(0)', 1, 0],
    ['sum(n, 1, 10, n)', 55, 0], ['prod(n, 1, 5, n)', 120, 0], ['sum(i, 1, 3, i)', 6, 0], ['loop(z, 0, 1, 1/z)', 0, 2 * Math.PI], ['−1', -1, 0],
  ];
  for (const [src, re, im] of VALUES) {
    const v = parseValue(src);
    if (v && Math.hypot(v.re - re, v.im - im) <= 1e-9) pass(`calc ${src}`, '');
    else fail(`calc ${src}`, `expected ${re} + ${im}i, got ${v ? `${v.re} + ${v.im}i` : 'null'}`);
  }
  // Not a value: malformed text, an undefined result, a name that only Object.prototype knows, and a count that would
  // freeze the page. Each must come back as null, quickly, without an exception.
  const NOT_VALUES = ['', '  ', '+', '1+', '(1', '1)', '()', '1,5', '1.2.3', '1..2', '1 000', '2 3', '(1+i)2', '2**3', 'z', 'sin', 'sin pi', 'foo(1)', '1/0', '0/0', '0^-1', '0^i', 'Log(0)',
    'constructor', 'constructor(2)', 'toString', 'hasOwnProperty(1)', '__proto__', 'fact(-1)', 'fact(1/0)', 'fact(171)', 'fact(2e9)', 'sum(n, 1, 2e7, n)', 'prod(n, 1, 1/0, n)', 'sum(n, 1, 0/0, n)'];
  for (const src of NOT_VALUES) {
    const t0 = Date.now();
    let v;
    try { v = parseValue(src); } catch (err) { fail(`calc "${src}"`, `threw ${err.message}`); continue; }
    if (v !== null) fail(`calc "${src}"`, `expected no value, got ${v.re} + ${v.im}i`);
    else if (Date.now() - t0 > 200) fail(`calc "${src}"`, `took ${Date.now() - t0} ms to say no`);
    else pass(`calc "${src}"`, 'not a value');
  }
  try { compileExpr('toString + 1')({}); fail('calc toString', 'a name from Object.prototype was read as a variable'); } catch { pass('calc toString', 'no value'); }
}

// A small seeded generator, so a failure can be reproduced.
let seed = 20261206;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const between = (a, b) => a + (b - a) * rnd();
function sample(kind) {
  for (;;) {
    if (kind === 'C') { const z = { re: between(-2, 2), im: between(-2, 2) }; if (Math.hypot(z.re, z.im) > 0.35) return z; }
    else if (kind === 'cut') { const z = { re: between(-2, 2), im: between(-2, 2) }; if (Math.hypot(z.re, z.im) > 0.35 && !(z.re < 0 && Math.abs(z.im) < 0.2)) return z; } // complex, off the branch cut of Log
    else if (kind === 'disk') { const r = between(0.1, 0.6); const t = between(-Math.PI, Math.PI); return { re: r * Math.cos(t), im: r * Math.sin(t) }; }
    else if (kind === 'real') { const x = between(-2, 2); if (Math.abs(x) > 0.25) return { re: x, im: 0 }; }
    else if (kind === 'pos') return { re: between(0.4, 2.5), im: 0 };
    else if (kind === 'angle') return { re: between(-3, 3), im: 0 };
    else if (kind === 'int') return { re: 2 + Math.floor(rnd() * 5), im: 0 };
    else throw new Error(`unknown variable kind "${kind}"`);
  }
}
function envFor(vars, lets, at) {
  const env = {};
  for (const [k, kind] of Object.entries(vars || {})) env[k] = sample(kind);
  for (const [k, v] of Object.entries(at || {})) env[k] = { re: v, im: 0 };
  for (const [k, src] of Object.entries(lets || {})) env[k] = compileExpr(src)(env);
  return env;
}
const close = (a, b, tol) => Math.hypot(a.re - b.re, a.im - b.im) <= tol * Math.max(1, Math.hypot(a.re, a.im), Math.hypot(b.re, b.im));

// eq: ['a', 'b', 'c'] or [['a', 'b'], ['c', 'd']];  le: ['small', 'big'] or [['small', 'big'], ['small2', 'big2']]
function identities(where, spec, vars, lets) {
  const groups = spec.eq ? (Array.isArray(spec.eq[0]) ? spec.eq : [spec.eq]) : [];
  const tol = spec.tol || 1e-7;
  let n = 0;
  for (const g of groups) {
    let fns;
    try { fns = g.map((s) => compileExpr(s)); } catch (err) { fail(where, err.message); continue; }
    let bad = null;
    for (let trial = 0; trial < 24 && !bad; trial++) {
      const env = envFor(vars, lets, spec.at);
      let vals;
      try { vals = fns.map((f) => f(env)); } catch (err) { bad = err.message; break; }
      for (let i = 1; i < vals.length; i++) {
        if (!Number.isFinite(vals[i].re) || !close(vals[0], vals[i], tol)) bad = `${g[0]} = ${F.c(vals[0], 6)} but ${g[i]} = ${F.c(vals[i], 6)} at ${JSON.stringify(Object.fromEntries(Object.entries(env).map(([k, v]) => [k, F.c(v, 4)])))}`;
      }
    }
    if (bad) fail(where, bad); else n++;
  }
  // le: ['small', 'big'], or a list of such pairs (each pair is one inequality, held at 24 random points)
  for (const pair of spec.le ? (Array.isArray(spec.le[0]) ? spec.le : [spec.le]) : []) {
    let bad = null;
    try {
      const [lo, hi] = pair.map((s) => compileExpr(s));
      for (let trial = 0; trial < 24 && !bad; trial++) {
        const env = envFor(vars, lets, spec.at);
        const a = lo(env).re;
        const b = hi(env).re;
        if (!(a <= b + 1e-9)) bad = `${pair[0]} = ${a} is not <= ${pair[1]} = ${b}`;
      }
    } catch (err) { bad = err.message; }
    if (bad) fail(where, bad); else n++;
  }
  return n;
}

const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/;
const families = new Set(ALGEBRA_FAMILIES.map((f) => f.id));
const nodeIds = new Set(NODES.map((n) => n.id));
const morphIds = new Set();
let stepCount = 0;
let stepsChecked = 0;
let identityCount = 0;
let subLines = 0;
let answersChecked = 0;
let beatCount = 0;
let splitSteps = 0;
let staleLines = 0;
let vCount = 0;
let chained = 0;
let everyCount = 0;
let freshCount = 0;
const regionHist = [0, 0, 0, 0];
const valueRegions = [0, 0, 0, 0];
const SNAP_FILE = resolve(root, 'tools/morph-snapshot.json');
const WRITE_SNAP = process.argv.includes('--snapshot');
const snapNow = {};
const snapOld = existsSync(SNAP_FILE) ? JSON.parse(readFileSync(SNAP_FILE, 'utf8')) : null;
const toks = (tex) => tokens(tex).map((t) => t.t).join(' ');

// ------------------------------------------------------------------------------------------------ 1, 2: the morphs
for (const m of MORPHS) {
  const at = `morph ${m.id}`;
  if (!SAFE_ID.test(m.id)) fail(at, 'the id is not route-safe');
  if (morphIds.has(m.id)) fail(at, 'the id is used twice');
  morphIds.add(m.id);
  if (!m.title || !m.blurb) fail(at, 'needs a title and a blurb');
  if (!families.has(m.family)) fail(at, `unknown family "${m.family}"`);
  if (!nodeIds.has(m.node)) fail(at, `unknown map node "${m.node}"`);
  else if (NODES.find((n) => n.id === m.node).family !== m.family) fail(at, `family "${m.family}" is not the family of its node "${m.node}"`);
  richTypesets(m.blurb, at);
  if (!Array.isArray(m.steps) || m.steps.length < 3) { fail(at, 'needs at least three steps'); continue; }
  let prev = null;
  let n = 0;
  let lastV = null;    // { src, where } of the last consistent line with a value
  const checkFrame = (fx, where, isBeat, prevTex) => {
    let keys;
    try { keys = prepare(fx.tex).keys; } catch (err) { fail(where, err.message); return null; }
    if (new Set(keys).size !== keys.length) fail(where, `a key is used twice: ${keys.filter((k, j) => keys.indexOf(k) !== j).join(', ')}`);
    typesets(prepare(fx.tex).tex, where);
    const now = new Set(keys);
    for (const [nk, src] of Object.entries(fx.from || {})) {
      if (!now.has(nk)) fail(where, `from: "${nk}" is not a piece of this line`);
      for (const ok of [].concat(src)) if (!prev || !prev.has(ok)) fail(where, `from: "${ok}" is not a piece of the line before`);
    }
    for (const pair of fx.cancel || []) for (const k of pair) {
      if (!prev || !prev.has(k)) fail(where, `cancel: "${k}" is not a piece of the line before`);
      if (now.has(k)) fail(where, `cancel: "${k}" is still in this line`);
    }
    if (isBeat) {
      beatCount++;
      const words = String(fx.act || '').replace(/\$[^$]*\$/g, 'x').trim().split(/\s+/).filter(Boolean).length;
      if (!fx.act) fail(where, 'a beat needs an act (a label of a few words)');
      else if (/\t|(^|[^\\a-zA-Z])(?:tfrac|frac|qquad|cdot)\b/.test(fx.act)) fail(where, `the act lost a backslash (write it as R\`...\`): ${fx.act}`);
      else { richTypesets(fx.act, `${where} act`); if (words > 10) fail(where, `the act has ${words} words; keep it to about eight`); }
      const focus = [].concat(fx.focus || []).map((k) => (k === '=' ? 'eq' : k));
      if (!focus.length) fail(where, 'a beat needs a focus');
      const before = new Set(keysOf(prevTex));
      for (const k of focus) if (!now.has(k) && !before.has(k)) fail(where, `focus: "${k}" is not a piece of this line or the line before`);
      const d = diff(prevTex, fx.tex);
      const fr = focusRegions(prevTex, fx.tex, focus);
      // `every`: one substitution made at every place it applies (z = 2 put in three times; both rows of a table).
      if (!fx.every && !fx.fresh && fr > (fx.pair ? 2 : 1)) fail(where, `changes ${fr} separate focus regions of the line${fx.pair ? '' : ' (mark `pair` if it is one act done in two places)'}`);
      if (fx.every) everyCount++;
      if (d.regions === 0 && !fx.look) fail(where, 'nothing changes; mark it `look` if it only points at a piece');
      if (d.regions > 0 && fx.look) fail(where, 'a `look` beat must not change the line');
      // `fresh`: the beat writes the next fact as a new line (the integral comes back, a new equation starts). It is
      // one act however many tokens change, so coverage and regions are not counted; it is listed in the summary.
      const cov = fx.fresh ? null : focusCovers(prevTex, fx.tex, focus);
      if (cov) fail(where, cov);
      if (fx.fresh) freshCount++;
      regionHist[Math.min(fr, 3)]++;
      for (const k of fx.stale || []) if (!now.has(k)) fail(where, `stale: "${k}" is not a piece of this line`);
    }
    // numbers
    if ((fx.stale || []).length) { staleLines++; return now; }
    if (fx.v) {
      vCount++;
      if (lastV && !fx.vnew) {
        const got = identities(`${where} (value against ${lastV.where})`, { eq: [lastV.src, fx.v], at: fx.at, tol: fx.tol }, { ...m.vars, ...fx.vars }, m.let);
        if (got) { n += got; chained++; }
      } else n += identities(`${where} (value)`, { eq: [fx.v, fx.v] }, { ...m.vars, ...fx.vars }, m.let);
      lastV = { src: fx.v, where: where.replace(`${at} `, '') };
    } else {
      lastV = null;
      if (isBeat && !fx.eq && !fx.le) fail(where, 'a beat needs a numeric check: v (its value) or eq / le');
    }
    const got = identities(where, fx, { ...m.vars, ...fx.vars }, m.let);
    if (got && !isBeat) stepsChecked++;
    n += got;
    return now;
  };
  let prevTex = null;
  m.steps.forEach((st, i) => {
    stepCount++;
    if (!st.say) fail(`${at} step ${i + 1}`, 'needs a sentence'); else richTypesets(st.say, `${at} step ${i + 1}`);
    const beats = st.beats || [];
    if (i === 0 && beats.length) fail(`${at} step 1`, 'the first step cannot have beats: there is no line before it');
    if (beats.length) splitSteps++;
    beats.forEach((bt, j) => {
      const nw = checkFrame(bt, `${at} step ${i + 1} beat ${j + 1}`, true, prevTex);
      if (nw) { prev = nw; prevTex = bt.tex; }
    });
    const nw = checkFrame(st, `${at} step ${i + 1}`, beats.length > 0 || !!st.act, prevTex || '');
    if (nw) { prev = nw; prevTex = st.tex; }
  });
  identityCount += n;
  (snapNow[m.id] ||= {}).steps = m.steps.map((st) => toks(st.tex));
  if (m.sub) {
    const sub = m.sub;
    if (!sub.presets || !sub.presets.length) fail(at, 'a values track needs at least one preset');
    for (const pre of sub.presets || []) {
      const where = `${at} values ${JSON.stringify(pre)}`;
      const v = {};
      let ok = true;
      for (const spec of sub.vars) {
        v[spec.sym] = parseValue(pre[spec.sym]);
        if (!v[spec.sym]) { fail(where, `"${pre[spec.sym]}" does not parse`); ok = false; }
      }
      if (!ok) continue;
      if (sub.ok && sub.ok(v) !== true) { fail(where, `ok() refused a preset: ${sub.ok(v)}`); continue; }
      let lines;
      try { lines = sub.steps(v, F); } catch (err) { fail(where, `steps() threw: ${err.message}`); continue; }
      if (lines.length !== m.steps.length) { fail(where, `gives ${lines.length} lines for ${m.steps.length} steps`); continue; }
      const snapLines = [];
      lines.forEach((entry, i) => {
        const nb = (m.steps[i].beats || []).length + 1;
        if (entry == null) { snapLines.push(null); return; }
        if (nb > 1 && (!Array.isArray(entry) || entry.length !== nb)) { fail(`${where} step ${i + 1}`, `the step has ${nb} beats; the values track must give ${nb} lines for it`); return; }
        if (nb === 1 && Array.isArray(entry)) { fail(`${where} step ${i + 1}`, 'the step has no beats; the values track gives a list'); return; }
        const list = [].concat(entry);
        snapLines.push(list[list.length - 1] == null ? null : toks(list[list.length - 1]));
        list.forEach((tex, j) => {
          if (tex == null) { if (nb > 1) fail(`${where} step ${i + 1}`, 'a beat line of the values track is missing'); return; }
          subLines++;
          const w2 = `${where} step ${i + 1}${nb > 1 ? ` beat ${j + 1}` : ''}`;
          if (/NaN|undefined|Infinity/.test(tex)) fail(w2, `not a number in: ${tex}`);
          let keys;
          try { keys = prepare(tex).keys; } catch (err) { fail(w2, err.message); return; }
          if (new Set(keys).size !== keys.length) fail(w2, 'a key is used twice');
          typesets(prepare(tex).tex, w2);
          if (j > 0 || nb > 1) { const d = diff(j > 0 ? list[j - 1] : '', tex); if (j > 0) valueRegions[Math.min(d.regions, 3)]++; }
        });
      });
      ((snapNow[m.id] ||= {}).values ||= {})[JSON.stringify(pre)] = snapLines;
    }
    // The number a values track ends on (sub.answer) against the same quantity through the calculator (sub.expr).
    if (sub.expr && sub.answer) {
      let f = null;
      try { f = compileExpr(sub.expr); } catch (err) { fail(at, `values: ${err.message}`); }
      for (const pre of f ? sub.presets || [] : []) {
        const v = {};
        for (const spec of sub.vars) v[spec.sym] = parseValue(pre[spec.sym]);
        if (Object.values(v).some((x) => !x)) continue;
        let got; let want;
        try { got = sub.answer(v, F); want = f(v); } catch (err) { fail(at, `values ${JSON.stringify(pre)}: ${err.message}`); continue; }
        if (!close(got, want, 1e-6)) fail(at, `values ${JSON.stringify(pre)}: the track ends on ${F.c(got, 6)} but ${sub.expr} = ${F.c(want, 6)}`);
        else { answersChecked++; checks++; }
        ((snapNow[m.id] ||= {}).answers ||= {})[JSON.stringify(pre)] = [got.re, got.im];
      }
    }
    // The keys a value flows into must exist somewhere in the symbolic track.
    const all = new Set(m.steps.flatMap((st) => prepare(st.tex).keys));
    for (const spec of sub.vars) for (const k of spec.keys || []) if (!all.has(k)) fail(at, `values: "${k}" (for ${spec.sym}) is not a piece of any step`);
  }
  pass(at, `${m.steps.length} steps, ${n} identities${m.sub ? `, ${m.sub.presets.length} value sets` : ''}`);
}

// ------------------------------------------------------------------------------------------------ 3: the map
const threadIds = new Set(THREADS.map((t) => t.id));
{
  const seen = new Set();
  for (const f of ALGEBRA_FAMILIES) {
    if (!SAFE_ID.test(f.id)) fail(`family ${f.id}`, 'the id is not route-safe');
    if (!f.name || !f.tone || !f.blurb) fail(`family ${f.id}`, 'needs a name, a tone and a blurb');
  }
  for (const n of NODES) {
    const at = `node ${n.id}`;
    if (!SAFE_ID.test(n.id)) fail(at, 'the id is not route-safe');
    if (seen.has(n.id) || families.has(n.id) || morphIds.has(n.id) && false) fail(at, 'the id is used twice');
    seen.add(n.id);
    if (!families.has(n.family)) fail(at, `unknown family "${n.family}"`);
    if (!n.name || !n.tex || !n.blurb) fail(at, 'needs a name, a formula and a blurb');
    typesets(n.tex, at, false);
    richTypesets(n.blurb, at);
    for (const c of n.concepts || []) if (!data.get('concept', c)) fail(at, `unknown concept "${c}"`);
    for (const mid of n.morphs || []) if (!morphIds.has(mid)) fail(at, `unknown morph "${mid}"`);
    for (const s of n.stations || []) if (!s.id || !s.label) fail(at, 'a station link needs an id and a label');
    let ids = 0;
    for (const idn of n.identities || []) {
      typesets(idn.tex, `${at} identity`);
      if (idn.note) richTypesets(idn.note, `${at} identity`);
      if (idn.eq || idn.le) ids += identities(`${at} identity ${idn.tex.slice(0, 40)}`, idn, idn.vars || {}, idn.let);
    }
    identityCount += ids;
    pass(at, `${(n.identities || []).length} identities, ${ids} checked`);
  }
  EDGES.forEach((e, i) => {
    const at = `edge ${e.from} -> ${e.to}`;
    if (!nodeIds.has(e.from) || !nodeIds.has(e.to)) fail(at, 'an end is not a node');
    if (!threadIds.has(e.thread)) fail(at, `unknown thread "${e.thread}"`);
    if (!e.op) fail(at, 'needs the name of the operation');
    else richTypesets(e.op, at);
    if (e.morph && !morphIds.has(e.morph)) fail(at, `unknown morph "${e.morph}"`);
    if (e.morph && e.step && !(e.step >= 1 && e.step <= MORPHS.find((m) => m.id === e.morph).steps.length)) fail(at, `step ${e.step} is outside the morph`);
    if (EDGES.findIndex((o) => o.from === e.from && o.to === e.to) !== i) fail(at, 'the edge is listed twice');
  });
  for (const m of MORPHS) if (!NODES.some((n) => (n.morphs || []).includes(m.id)) && !EDGES.some((e) => e.morph === m.id)) fail(`morph ${m.id}`, 'no node or edge of the map plays it');
  pass('map', `${ALGEBRA_FAMILIES.length} families, ${NODES.length} nodes, ${EDGES.length} edges, ${THREADS.length} threads`);
}

// ------------------------------------------------------------------------------------------------ 4: the links
{
  const count = { concept: 0, trick: 0, proc: 0, problem: 0 };
  for (const [key, link] of Object.entries(MORPH_LINKS)) {
    const at = `link ${key}`;
    const m = /^(concept|trick|proc|problem):([^/]+)(?:\/(\d+))?$/.exec(key);
    if (!m) { fail(at, 'the key is not concept:<id>, trick:<id>, proc:<id>/<n> or problem:<id>/<n>'); continue; }
    const [, kind, id, nStr] = m;
    const item = data.get(kind, id);
    if (!item) { fail(at, `no ${kind} "${id}"`); continue; }
    if (kind === 'proc' || kind === 'problem') {
      const n = Number(nStr);
      if (!nStr || !(n >= 1 && n <= (item.steps || []).length)) { fail(at, `step ${nStr} is outside the ${(item.steps || []).length} steps`); continue; }
    } else if (nStr) { fail(at, 'a concept or trick key takes no step'); continue; }
    if (!link || (!link.morph && !link.node)) { fail(at, 'needs a morph or a node'); continue; }
    if (link.morph) {
      const mo = MORPHS.find((x) => x.id === link.morph);
      if (!mo) { fail(at, `unknown morph "${link.morph}"`); continue; }
      if (link.step != null && !(link.step >= 1 && link.step <= mo.steps.length)) fail(at, `step ${link.step} is outside morph ${link.morph}`);
    }
    if (link.node && !nodeIds.has(link.node) && !families.has(link.node)) fail(at, `unknown node "${link.node}"`);
    if (link.family && !families.has(link.family)) fail(at, `unknown family "${link.family}"`);
    if (link.caption) richTypesets(link.caption, at);
    count[kind]++;
    checks++;
  }
  const withForm = data.CONCEPTS.filter((c) => c.formula);
  const missing = withForm.filter((c) => !MORPH_LINKS[`concept:${c.id}`]);
  console.log(`links: ${count.concept} concepts (${withForm.length - missing.length} of the ${withForm.length} that have a formula), ${count.trick} of ${data.TRICKS.length} tricks, ${count.proc} of ${data.PROCEDURES.reduce((s, p) => s + p.steps.length, 0)} procedure steps, ${count.problem} problem steps`);
  if (missing.length) console.log(`  concepts with a formula and no link: ${missing.map((c) => c.id).join(', ')}`);
}

// ------------------------------------------------------------------------------------------------ 6: the snapshot
let snapChecked = 0;
if (WRITE_SNAP) {
  writeFileSync(SNAP_FILE, `${JSON.stringify(snapNow, null, 0).replace(/\],"/g, '],\n"')}\n`);
  console.log(`wrote ${SNAP_FILE}`);
} else if (!snapOld) fail('snapshot', 'tools/morph-snapshot.json is missing (run with --snapshot once)');
else {
  for (const [id, old] of Object.entries(snapOld)) {
    const now = snapNow[id];
    if (!now) { fail(`snapshot ${id}`, 'the morph is gone'); continue; }
    (old.steps || []).forEach((t, i) => { snapChecked++; if (now.steps[i] !== t) fail(`snapshot ${id} step ${i + 1}`, `the step's own line changed (was: ${t.slice(0, 80)})`); });
    if ((now.steps || []).length !== (old.steps || []).length) fail(`snapshot ${id}`, `${now.steps.length} steps, was ${old.steps.length}`);
    for (const [pre, lines] of Object.entries(old.values || {})) {
      const got = (now.values || {})[pre];
      if (!got) { fail(`snapshot ${id} values ${pre}`, 'the preset is gone'); continue; }
      lines.forEach((t, i) => { snapChecked++; if (got[i] !== t) fail(`snapshot ${id} values ${pre} step ${i + 1}`, `the values line changed (was: ${String(t).slice(0, 80)})`); });
    }
    for (const [pre, ans] of Object.entries(old.answers || {})) {
      const got = (now.answers || {})[pre];
      snapChecked++;
      if (!got || Math.hypot(got[0] - ans[0], got[1] - ans[1]) > 1e-9 * Math.max(1, Math.hypot(ans[0], ans[1]))) fail(`snapshot ${id} answer ${pre}`, `was ${ans}, now ${got}`);
    }
  }
  checks += snapChecked;
}
console.log(`beats: ${splitSteps} steps split into ${beatCount} beats (beats with 0 / 1 / 2 / 3+ focus regions: ${regionHist.join(' / ')}), ${staleLines} lines marked not yet consistent, ${everyCount} beats marked "every" (one act at each place it applies), ${freshCount} marked "fresh" (a new line), ${vCount} lines with a value, ${chained} checked against the line before; values tracks: beat moves with 0 / 1 / 2 / 3+ regions: ${valueRegions.join(' / ')}; snapshot: ${snapChecked} old lines and answers unchanged.`);
console.log(`\n${MORPHS.length} morphs, ${stepCount} steps (${stepsChecked} with a numeric identity), ${identityCount} identities held at 24 random points each, ${subLines} lines of plugged-in values typeset, ${answersChecked} plugged-in answers recomputed.`);
console.log(failures ? `${failures} FAILURE${failures === 1 ? '' : 'S'}` : `All ${checks} checks passed.`);
process.exit(failures ? 1 : 0);
