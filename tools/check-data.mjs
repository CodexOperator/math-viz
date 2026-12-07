#!/usr/bin/env node
// tools/check-data.mjs — the data plan (js/data/plan.js) loses nothing.
//
//   node tools/check-data.mjs            one line per check group, exit 1 on any failure
//   node tools/check-data.mjs --quiet    the last line only
//
// The site loads the content tables in groups, and a page gets only the groups its plan names. This check loads
// js/data/index.js twice per plan, once with every group and once with only the plan's groups (the way a browser page
// has it), and asserts that a page on that plan cannot tell the difference:
//   1. every list the page can ask for (list(kind, focus), problems({ focus })) has the same rows in the same order;
//   2. everything a trick, a concept or a procedure "is used by" is the same;
//   3. every id written anywhere inside a row the page can show resolves to the same item (a forward reference
//      never points into a group that was left out).
// It also checks the import graph facts the plan rests on:
//   4. js/core/rich.js does not reach js/data/index.js any more, and every module that draws a ref chip imports the
//      data module itself (so the resolver is set before a chip is drawn);
//   5. a station on the NO_DATA list does not reach js/data/index.js through static imports;
//   6. no module copies a late table at module top level, except the ones the router is known to load late.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const url = (rel, q = '') => pathToFileURL(path.join(root, rel)).href + q;

const plan = await import(url('js/data/plan.js'));
const registry = await import(url('js/registry.js'));
const focusData = await import(url('js/data/focus.js'));
const full = await import(url('js/data/index.js'));

let checks = 0;
const failures = [];
const groupsLine = [];
const ok = (cond, msg) => { checks++; if (!cond) failures.push(msg); return cond; };
const section = (name, fn) => { const c0 = checks; const f0 = failures.length; fn(); groupsLine.push(`${name}: ${checks - c0} checks, ${failures.length - f0} failed`); };

const ids = (rows) => (rows || []).map((x) => x.id).join(' ');
const sameRows = (a, b, what) => ok(ids(a) === ids(b), `${what}: rows differ (${(a || []).length} with every group, ${(b || []).length} on the plan)`);

// Every string inside a row: candidate ids and 'kind:id' refs.
function strings(value, out = new Set()) {
  if (typeof value === 'string') { if (value.length <= 80) out.add(value); } else if (Array.isArray(value)) { for (const v of value) strings(v, out); } else if (value && typeof value === 'object') { for (const v of Object.values(value)) strings(v, out); }
  return out;
}
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function forward(part, rows, what, bareKinds = full.KINDS) {
  const seen = new Set();
  for (const row of rows) {
    for (const s of strings(row)) {
      if (seen.has(s)) continue;
      seen.add(s);
      const i = s.indexOf(':');
      const cands = i > 0 && full.KINDS.includes(s.slice(0, i)) ? [[s.slice(0, i), s.slice(i + 1)]] : ID.test(s) ? bareKinds.map((k) => [k, s]) : [];
      for (const [kind, id] of cands) {
        const want = full.get(kind, id);
        if (!want) continue;
        const got = part.get(kind, id);
        ok(!!got && got.id === want.id, `${what}: ${kind}:${id} is written in a row the page shows, but its group is not in the plan`);
      }
    }
  }
}
// The rows a course page of a focus can show.
const KINDS_SHOWN = ['concept', 'trick', 'proc', 'proof', 'problem', 'place'];
function shownRows(mod, focus, guide) {
  const rows = [];
  for (const kind of KINDS_SHOWN) rows.push(...mod.list(kind, focus));
  if (!guide) return rows;
  // The guide: only the sections of the parts this focus prints (js/stations/guide.js picks them the same way).
  const parts = (mod.GUIDE_META.parts || []).filter((p) => focus === 'all' || focus === 'rh' || (p.focus || []).includes(focus));
  const wanted = new Set(parts.flatMap((p) => p.sections || []));
  rows.push(...mod.GUIDE.filter((g) => wanted.has(g.id)));
  if (focus === 'rh') rows.push(...mod.RH_GUIDE);
  return rows;
}
const usesIds = (u) => JSON.stringify(Object.fromEntries(Object.entries(u || {}).map(([k, rows]) => [k, (rows || []).map((x) => x.id)])));

// ---- 1 to 3: each course plan against the full tables ------------------------------------------------------------------
// Two plans per focus: the pages that only link to the guide, and the pages that read its text (plan.GUIDE_PAGES).
const NO_GUIDE_KINDS = full.KINDS.filter((k) => k !== 'guide');
for (const focus of Object.keys(plan.COURSE_BY_FOCUS)) {
  const variants = [
    { name: 'places, tricks, proofs', station: 'tricks', guide: false },
    { name: 'guide, procedures', station: 'guide', guide: true },
  ];
  for (const v of variants) {
    const groups = plan.planFor({ focus, station: v.station, route: v.station });
    if (v.guide === false && groups.includes('guide')) continue;        // the RH focus: every page has every group
    const part = await import(url('js/data/index.js', `?groups=${groups.join(',')}`));
    const kinds = v.guide ? full.KINDS : NO_GUIDE_KINDS;
    section(`focus ${focus}: ${v.name} [core ${groups.join(' ')}]`, () => {
      ok(plan.GROUPS.every((g) => part.hasData(g) === groups.includes(g)), `focus ${focus}: the partial copy did not load exactly its groups`);
      // A course page asks for its own focus, and the Test 2 lists when it is the whole-class or Test 1 view of a Test 2 place.
      for (const f of new Set([focus, 't2'])) {
        for (const kind of kinds) sameRows(full.list(kind, f), part.list(kind, f), `list('${kind}', '${f}') in focus ${focus}`);
        sameRows(full.problems({ focus: f }), part.problems({ focus: f }), `problems({ focus: '${f}' }) in focus ${focus}`);
      }
      ok(ids(full.levels(focus)) === ids(part.levels(focus)), `levels('${focus}') differ`);
      // "Used by", narrowed the way the pages narrow it (js/stations/tricks.js shows a trick's problems of the focus only).
      const inF = (p) => focus === 'rh' || focus === 'all' || !Array.isArray(p.focus) || p.focus.includes(focus);
      for (const t of full.list('trick', focus)) {
        const a = full.usesOfTrick(t.id, focus); const b = part.usesOfTrick(t.id, focus);
        a.problems = a.problems.filter((p) => inF(p) || full.isRh(t.id)); b.problems = b.problems.filter((p) => inF(p) || full.isRh(t.id));
        ok(usesIds(a) === usesIds(b), `usesOfTrick('${t.id}', '${focus}') differs on the plan`);
      }
      for (const p of full.list('proc', focus)) sameRows(full.problems({ procedure: p.id, focus }), part.problems({ procedure: p.id, focus }), `problems({ procedure: '${p.id}' }) in focus ${focus}`);
      for (const p of full.list('place', focus)) {
        const f = focus === 't1' ? 't2' : focus;
        sameRows(full.problems({ place: p.id, focus: f }), part.problems({ place: p.id, focus: f }), `problems({ place: '${p.id}' }) in focus ${focus}`);
      }
      for (const t of full.list('proof', focus)) sameRows(full.problems({ proofType: t.id, focus }), part.problems({ proofType: t.id, focus }), `problems({ proofType: '${t.id}' }) in focus ${focus}`);
      // A page without the guide group never looks a bare id up as a guide section (checked on its source below); a
      // written 'guide:…' ref is still followed.
      forward(part, shownRows(part, focus, v.guide), `focus ${focus}, ${v.name}`, kinds);
      if (v.guide) {
        ok(usesIds({ g: full.GUIDE }) === usesIds({ g: part.GUIDE }) && JSON.stringify(full.GUIDE_META) === JSON.stringify(part.GUIDE_META), 'the guide differs on the plan');
        // The Test 2 home reads two blocks of the guide's plan section.
        const sec = part.GUIDE.find((g) => g.id === 'g-plan');
        ok(!!sec && (sec.blocks || []).some((b) => b.t === 'h' && /^A night-before plan/i.test(b.text)) && (sec.blocks || []).some((b) => b.t === 'h' && /^What kind of problem/i.test(b.text)), 'guide section g-plan lost the two blocks the Test 2 home shows');
      }
    });
  }
}

// The homework fold and the Test 1 Problem Index: core and t1 only.
{
  const part = await import(url('js/data/index.js', `?groups=${plan.HOMEWORK.join(',')}`));
  section(`Test 1 homework and Problem Index [core ${plan.HOMEWORK.join(' ')}]`, () => {
    sameRows(full.PROBLEMS_T1_HW, part.PROBLEMS_T1_HW, 'PROBLEMS_T1_HW');
    sameRows(full.PROBLEMS_T1_VIEW, part.PROBLEMS_T1_VIEW, 'PROBLEMS_T1_VIEW');
    ok(plan.planFor({ focus: 't1', station: 'problems' }).join() === plan.HOMEWORK.join(), 'the Problem Index plan is not the homework plan');
    forward(part, [...part.PROBLEMS_T1_HW, ...part.PROBLEMS_T1_VIEW], 'Test 1 homework');
  });
}

// The mind map and the maps built on usesOfConcept get every group; say what a smaller plan would have changed, as a note.
let conceptNote = '';
{
  const part = await import(url('js/data/index.js', '?groups=t2p'));
  const differ = full.list('concept', 't2').filter((c) => usesIds(full.usesOfConcept(c.id, 't2')) !== usesIds(part.usesOfConcept(c.id, 't2'))).length;
  conceptNote = `usesOfConcept() would differ for ${differ} of ${full.list('concept', 't2').length} Test 2 concepts without the Test 1 group, which is why the mind map and the maps load every group`;
}

// ---- planFor: the shape of its answers ----------------------------------------------------------------------------------
section('planFor', () => {
  const stations = registry.ALL_STATIONS.map((s) => s.id);
  for (const f of focusData.FOCUS_IDS) {
    for (const st of stations) {
      const p = plan.planFor({ focus: f, station: st, route: st });
      ok(p === null || (Array.isArray(p) && p.every((g) => plan.GROUPS.includes(g))), `planFor(${f}, ${st}) is not null or a list of groups`);
      if (f === 'rh' && p !== null) ok(p.includes('rh'), `planFor(rh, ${st}) leaves the RH tables out`);
    }
  }
  ok(plan.planFor({ focus: 't2', station: 'no-such-station' }).length === plan.GROUPS.length, 'an unknown station must get every group');
  ok(plan.planFor({ focus: 't2', station: 'tricks', route: 'tricks-rh-mirror' }).includes('rh'), 'an address that names an RH item must get the RH tables');
  ok(plan.planFor({ focus: 't2', station: 'guide', route: 'guide-grh3' }).includes('rh'), 'an address that names an RH guide section must get the RH tables');
  ok(plan.planFor({ focus: 't2', station: 'proofs', route: 'proofs-t1-1-4-2' }).includes('t1'), 'an address that names a Test 1 item must get the Test 1 tables');
  for (const st of ['bank', 'mindmap', 'algebra', 'frontier', 'cosmos']) for (const f of focusData.FOCUS_IDS) ok(plan.planFor({ focus: f, station: st }).length === plan.GROUPS.length, `${st} must get every group in focus ${f}`);
  // Every id of a late group must be recognised in an address, so a deep link to it loads its group.
  const token = (id) => plan.planFor({ focus: 't2', station: 'tricks', route: `tricks-${id}` });
  for (const kind of full.KINDS) for (const x of full.rhList(kind)) ok(token(x.id).includes('rh'), `an address ending in the RH id ${x.id} would not load the RH tables`);
  for (const x of [...full.PROBLEMS_T1_VIEW, ...full.PROBLEMS_T1_HW, ...full.PROOF_TYPES_T1]) ok(token(x.id).includes('t1'), `an address ending in the Test 1 id ${x.id} would not load the Test 1 tables`);
});

// ---- 4 to 6: the import graph --------------------------------------------------------------------------------------------
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const walk = (dir, out = []) => { for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) walk(p, out); else if (/\.js$/.test(e.name)) out.push(p); } return out; };
const STATIC = /(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
const staticImports = (rel) => [...read(rel).matchAll(STATIC)].map((m) => m[1] || m[2]).filter((x) => x.startsWith('.')).map((x) => path.posix.normalize(path.posix.join(path.posix.dirname(rel), x)));
function closure(entry) {
  const seen = new Set(); const stack = [entry];
  while (stack.length) { const f = stack.pop(); if (seen.has(f) || !fs.existsSync(path.join(root, f))) continue; seen.add(f); stack.push(...staticImports(f)); }
  return seen;
}
const INDEX = 'js/data/index.js';
const files = walk('js');
section('import graph', () => {
  ok(!closure('js/core/rich.js').has(INDEX), 'js/core/rich.js reaches js/data/index.js again: every page would fetch the tables');
  ok(!closure('js/app.js').has(INDEX), 'js/app.js reaches js/data/index.js through static imports: the menu would wait for the tables');
  for (const f of files) {
    if (f === 'js/core/rich.js') continue;
    if (/\b(?:refChip|refRow)\s*\(/.test(read(f).replace(/^\s*\/\/.*$/gm, ''))) ok(closure(f).has(INDEX), `${f} draws ref chips but does not import js/data/index.js: its chips would be empty`);
  }
  const moduleOf = new Map(registry.ALL_STATIONS.map((s) => [s.id, `js/${s.module.replace(/^\.\//, '')}`]));
  moduleOf.set('home', 'js/stations/home.js');
  for (const st of plan.NO_DATA) ok(moduleOf.has(st) && !closure(moduleOf.get(st)).has(INDEX), `${st} is on the NO_DATA list but its module reaches js/data/index.js`);
  for (const st of registry.ALL_STATIONS) {
    if (plan.NO_DATA.includes(st.id) || st.id === 'problems') continue;
    ok(plan.planFor({ focus: 't2', station: st.id }) !== null, `${st.id} has no data plan`);
  }
  // The course pages without the guide group must not read the guide: only link to it.
  const READS_GUIDE = /guideUnder\(|\bGUIDE(?:_META)?\b|(?:get|list|rhGet|rhList)\(\s*'guide'|'guide:/;
  const code = (f) => read(f).replace(/^\s*\/\/.*$/gm, '');
  for (const f of ['js/stations/t2-place.js', 'js/stations/tricks.js', 'js/stations/proofs.js', 'js/stations/all-home.js', 'js/core/reveal.js', 'js/core/step-extras.js']) ok(!READS_GUIDE.test(code(f)), `${f} reads the guide tables, but its pages are planned without the guide group`);
  ok((code('js/core/homekit.js').match(/\bGUIDE\b/g) || []).length === 2 && /function guideUnder\(sectionId, headingStart\) \{\s*const sec = GUIDE\.find/.test(code('js/core/homekit.js')), 'js/core/homekit.js reads GUIDE outside guideUnder()');
  for (const [f, fn] of [['js/stations/t2-home.js', true], ['js/stations/all-home.js', false], ['js/stations/rh-home.js', false]]) ok(/guideUnder\(/.test(code(f)) === fn, `${f}: its use of guideUnder() does not match plan.GUIDE_PAGES`);
  for (const [st, foci] of Object.entries(plan.GUIDE_PAGES)) for (const f of foci) ok(plan.planFor({ focus: f, station: st }).includes('guide'), `planFor(${f}, ${st}) leaves the guide out`);
  ok(!plan.planFor({ focus: 't2', station: 'series' }).includes('guide') && !plan.planFor({ focus: 'all', station: 'home' }).includes('guide'), 'a page that only links to the guide should not fetch it');

  // plan.FILES (the router's preload hint) is exactly what each group loads.
  const dataRel = (f) => f.replace(/^js\/data\//, '');
  const coreSet = [...closure(INDEX)].map(dataRel).sort();
  ok(coreSet.join() === [...plan.FILES.core].sort().join(), `plan.FILES.core does not match what js/data/index.js imports: ${coreSet.join(' ')}`);
  const indexSrc = read(INDEX);
  for (const g of plan.GROUPS) {
    const body = new RegExp(`\\b${g}: \\(\\) => Promise\\.all\\(\\[([^\\]]*)\\]\\)`).exec(indexSrc);
    if (!ok(!!body, `js/data/index.js has no FETCH entry for group ${g}`)) continue;
    const entries = [...body[1].matchAll(/import\('\.\/([^']+)'\)/g)].map((m) => `js/data/${m[1]}`);
    const set = [...new Set(entries.flatMap((e) => [...closure(e)]))].map(dataRel).filter((f) => !plan.FILES.core.includes(f)).sort();
    ok(set.join() === [...plan.FILES[g]].sort().join(), `plan.FILES.${g} does not match what the group loads: ${set.join(' ')}`);
    const sync = new RegExp(`\\b${g}: \\(\\) => \\[([^\\]]*)\\]`).exec(indexSrc);
    ok(!!sync && [...sync[1].matchAll(/req\('\.\/([^']+)'\)/g)].map((m) => `js/data/${m[1]}`).join() === entries.join(), `the Node loader of group ${g} does not load the same files as the browser loader`);
  }
  // A late table read at module top level is read once, perhaps before its group is there. Flag every file that names a
  // late table outside a function body. The allow-list is the files the router loads only after the group they copy.
  const LATE = ['PROBLEMS_T2', 'T1_SOLUTIONS', 'PROOF_TYPES_T1', 'PROBLEMS_T1_VIEW', 'PROBLEMS_T1_HW', 'RH_LEVELS', 'RH_CONCEPTS', 'RH_TRICKS', 'RH_PROBLEMS',
    'RH_PROOF_TYPES', 'RH_GUIDE', 'RH_PROOF', 'RH_STATUS', 'RH_SOURCES', 'RH_GUIDE_META', 'RH_TABLES'];
  const ALLOWED = new Map([['js/core/homework.js', 't1: js/app.js and the Problem Index load the Test 1 group before this file'], ['js/motion/validate.js', 'used by tools only']]);
  for (const f of files) {
    if (f.startsWith('js/data/') || !staticImports(f).includes(INDEX)) continue;
    const src = read(f);
    const top = [];
    let depth = 0;
    for (const line of src.split('\n')) {
      const code = line.replace(/\/\/.*$/, '');
      if (depth === 0 && !/^\s*(?:import|export\s*\{)/.test(code) && LATE.some((n) => new RegExp(`\\b${n}\\b`).test(code)) && !/^\s*(?:export\s+)?(?:async\s+)?function\b/.test(code) && !/=>\s*[^{]*$/.test(code) && !/=>\s*\{?\s*$/.test(code) && !/^\s*(?:export\s+)?const\s+\w+\s*=\s*\([^)]*\)\s*=>/.test(code)) top.push(line.trim().slice(0, 100));
      for (const ch of code) { if (ch === '{') depth++; else if (ch === '}') depth = Math.max(0, depth - 1); }
    }
    ok(top.length === 0 || ALLOWED.has(f), `${f} reads a late table at module top level: ${top[0]}`);
  }
});

if (!quiet) {
  for (const line of groupsLine) console.log(line);
  console.log(`note: ${conceptNote}`);
  for (const f of failures.slice(0, 60)) console.log(`FAIL ${f}`);
  if (failures.length > 60) console.log(`… and ${failures.length - 60} more`);
}
console.log(`check-data: ${checks} checks, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
