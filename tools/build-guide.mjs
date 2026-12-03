#!/usr/bin/env node
// tools/build-guide.mjs — builds the study guide from the site's data, so the site and the Google Doc match.
// No dependencies. Owner: CONTENT agent.
//
//   node tools/build-guide.mjs                 the full Final guide: Test 2 first, then Test 1 review, then proofs
//   node tools/build-guide.mjs --focus t2      Test 2 only        (writes dist/study-guide-t2.*)
//   node tools/build-guide.mjs --focus t1      Test 1 review only (writes dist/study-guide-t1.*)
//   node tools/build-guide.mjs --focus all     same as no flag
//   node tools/build-guide.mjs --focus rh      only the experimental Riemann Hypothesis map (writes dist/study-guide-rh.*)
//   node tools/build-guide.mjs --with-rh       any of the above plus the RH map as a last part (writes dist/study-guide[-t2]-with-rh.*)
// Without --focus rh or --with-rh nothing about the RH map is read or written, and the files above are unchanged.
//
// Every build that contains Part A also writes the night-before sheet (Part A alone, about four printed pages) as
//   dist/night-before.md, dist/night-before.html, dist/night-before.json
// The long guide is de-duplicated as it is emitted: a bullet, trap or note whose text was already printed word for word
// is not printed a second time (the first copy is where the procedure or format lives).
// The printed guide is also shorter than the site on purpose (review r2, target about 30,000 words):
//   - a tutoring bullet, inline example or note of Parts B and D is "optional": it is printed only when it carries a tip
//     of the original guide (a phrase of tools/guide-checklist.mjs) that is not printed anywhere else;
//   - a trick prints its cleanest example and a "Used in" line instead of every other form;
//   - problems marked print: 'outline' (js/data/topics.js) print problem, idea, step titles and answer; steps marked
//     optional: true are left to the site.
// Headings: # part, ## section, ### topic or category, #### one problem. Every heading is unique (the build checks).
//
// Writes three files from one block list:
//   dist/study-guide.md     Markdown: # / ## / ### headings, numbered steps, **bold**, Unicode maths (no $ and no \)
//   dist/study-guide.html   clean semantic HTML: h1 h2 h3 p ul ol li b i only, Unicode maths, pastes into Google Docs
//   dist/study-guide.json   [{ type: 'h1'|'h2'|'h3'|'p'|'ul'|'ol', text, bold: [substrings] }], one entry per paragraph
//                           or list item, ready to turn into Google Docs API requests
// It fails loudly if a TeX-to-Unicode conversion leaves a backslash, if a reference dangles, or if a tip from the
// original guide (tools/guide-checklist.mjs) is missing from the output.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { texToUnicode, richToPlain } from './lib/tex-unicode.mjs';
import { CHECKLIST } from './guide-checklist.mjs';
import { PRINT_NO_NOTE, PRINT_FULL } from '../js/data/topics.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const data = await import(resolve(root, 'js/data/index.js'));
const { GUIDE, GUIDE_META } = data;

const argv = process.argv.slice(2);
const fi = argv.indexOf('--focus');
const focus = fi >= 0 ? argv[fi + 1] : (argv.find((a) => a.startsWith('--focus=')) || '').split('=')[1] || 'all';
if (!['t1', 't2', 'all', 'rh'].includes(focus)) { console.error(`unknown focus "${focus}" (use t1, t2, all or rh)`); process.exit(2); }
const onlyRh = focus === 'rh';
const withRh = onlyRh || argv.includes('--with-rh');

// ---- the block list --------------------------------------------------------------------------------------------------
// A block is { type, text, bold[], marked } where `marked` still carries **bold** markers (used for md and html).
const blocks = [];
const errors = [];
const seen = new Set();   // normalized text of every list item, trap and note printed so far
let skipped = 0;
let currentPart = null;   // part id of the block being emitted (the night-before sheet is cut out by part)
const norm = (s) => s.replace(/\*\*/g, '').replace(/^(Trap|Note): /, '').replace(/\s+/g, ' ').trim().toLowerCase();
function add(type, rich, opts = {}) {
  try {
    const r = richToPlain(rich);
    const b = { type, text: r.text.replace(/\s+/g, ' ').trim(), bold: r.bold.map((x) => x.replace(/\s+/g, ' ').trim()), marked: r.marked.replace(/\s+/g, ' ').trim(), part: currentPart, optional: opts.optional || null, alt: opts.alt || null };
    if (opts.dedupe) {
      const key = norm(b.text);
      if (seen.has(key)) { skipped += 1; return; }
      seen.add(key);
    }
    blocks.push(b);
  } catch (e) { errors.push(e.message); }
}
const tex = (t) => { try { return texToUnicode(t); } catch (e) { errors.push(e.message); return ''; } };
const esc = (s) => s.replace(/\*\*/g, ''); // a label never contains bold markers of its own
const label = (text) => `**${esc(text)}**`;
const cite = (c) => {
  const extra = [c.defsheet ? `${c.defsheet} of the Definitions sheet` : '', c.book ? `book: ${c.book}` : ''].filter(Boolean).join('; ');
  return c.cite ? c.cite + (extra ? ` (${extra})` : '') : c.book || '';
};
const need = (kind, id, from) => { const it = data.get(kind, id); if (!it) errors.push(`${from}: missing ${kind}:${id}`); return it; };
const srcLabel = (p) => (p.source && p.source.label) || p.id;
// The heading of a problem: its source label plus its topic, so no two headings are the same.
const probHead = (p) => (p.topic ? `${srcLabel(p)}: ${p.topic}` : srcLabel(p));
// Printed in full: the professor's review problems, the homework (it carries the tutoring traps), the worked example of
// every procedure and proof format, the Test 1 problems, and the few named in PRINT_FULL. Every other problem prints in
// outline (problem, idea, step titles, answer); the site's problem bank has every step.
const fullIds = new Set([...data.PROCEDURES.map((x) => x.example), ...data.PROOF_TYPES.map((x) => x.worked), ...data.PROOF_TYPES_T1.map((x) => x.worked), ...PRINT_FULL]);
const isOutline = (p) => !data.isRh(p.id) && (p.print === 'outline' || !(p.t1 || p.source.kind === 'review' || p.source.kind === 'hw' || fullIds.has(p.id)));
const shortLabel = (p) => srcLabel(p).replace(/^Professor review: /, 'Review ').replace(/^Test 1 review /, 'Test 1 ');
const refTitles = (refs) => (refs || []).map((r) => { const x = data.resolveRef(r); if (!x.item) errors.push(`dangling ref ${r}`); return x.item && x.kind === 'concept' ? (x.item.cite ? `${x.item.title}, ${x.item.cite}` : x.item.title) : x.title; });

function emitTrick(id, from) {
  const t = need('trick', id, from); if (!t) return;
  add('h3', `Trick ${t.n}: ${t.name}`);
  add('p', `${label('When you see:')} ${t.cue}`);
  add('p', `${label('Do:')} ${t.move}`);
  add('p', `${label('Why it works:')} ${t.why}`);
  if (t.example) add('p', `${label('Cleanest example:')} ${t.example.text}`);
  // Other forms of the trick: the site lists them; the print names the problems that use it.
  if (data.isRh(t.id)) {
    // On the RH map the other forms are the point (the same course trick in a new place), so they stay in the print.
    if (t.costumes.length) add('p', label('The same move in other places:'));
    for (const c of t.costumes) { const p = c.problem ? data.get('problem', c.problem) : null; add('ul', c.text + (p ? ` (${srcLabel(p)})` : '')); }
  }
  const usedIn = data.isRh(t.id) ? [] : [...new Set(data.problems({ trick: t.id }).map(shortLabel))];
  if (usedIn.length) add('p', `${label('Used in:')} ${usedIn.slice(0, 12).join('; ')}${usedIn.length > 12 ? `; and ${usedIn.length - 12} more in Part E` : ''}.`);
  for (const tr of t.traps) add('ul', `${label('Trap:')} ${tr}`, { dedupe: true });
}
function emitProc(id, from) {
  const p = need('proc', id, from); if (!p) return;
  add('h3', `Procedure: ${p.name}`);
  add('p', `${label('When:')} ${p.when}`);
  for (const s of p.steps) add('ol', `${s.do} ${label('Why:')} ${s.why}`);
  add('p', `${label('Result:')} ${p.result}`);
  if (p.table) {
    add('p', label(`${p.table.head.join(' / ')}:`));
    for (const row of p.table.rows) add('ul', `${row[0]}: ${p.table.head[1]} = ${row.slice(1).join('; ')}`);
  }
  for (const tr of p.traps) add('ul', `${label('Trap:')} ${tr}`, { dedupe: true });
  const ex = data.get('problem', p.example);
  if (ex) add('p', `${label('Worked example:')} ${probHead(ex)} (in Part E).`);
}
function emitProof(id, from) {
  const p = need('proof', id, from); if (!p) return;
  add('h3', `Proof format ${p.n}: ${p.name}`);
  add('p', `${label('When:')} ${p.when}`);
  add('p', `${label('The idea:')} ${p.idea}`);
  add('p', label('The format to memorize:'));
  for (const s of p.template) {
    const because = refTitles(s.refs);
    add('p', `${s.line} ${label('Why:')} ${s.why}${because.length ? ` [${because.join('; ')}]` : ''}`);
  }
  for (const tr of p.traps) add('ul', `${label('Trap:')} ${tr}`, { dedupe: true });
  const w = data.get('problem', p.worked);
  const more = p.practice.map((x) => data.get('problem', x)).filter(Boolean).map(probHead);
  add('p', `${label('Worked example:')} ${w ? probHead(w) : p.worked}.${more.length ? ` ${label('More practice:')} ${more.join('; ')}.` : ''}`);
}
function emitProblem(id, from) {
  const p = need('problem', id, from); if (!p) return;
  add('h4', probHead(p));
  add('p', `${label('Problem.')} ${p.statement}`);
  add('p', `${label('The idea:')} ${p.idea}`);
  if (isOutline(p)) {
    add('p', `${label('Steps in outline:')} ${p.steps.map((s, k) => `(${k + 1}) ${s.title}`).join('; ')}. Full steps: the site's problem bank.`);
  } else {
    const left = p.steps.filter((s) => s.optional);
    p.steps.forEach((s, k) => { if (!s.optional) add('p', `${label(`Step ${k + 1}: ${s.title}.`)} ${s.text}`); });
    if (left.length) add('p', `${label('Also on the site:')} ${left.map((s) => s.title).join('; ')}.`);
  }
  // Test 1 answers use TeX outside the subset (cases, partial); their ASCII form is always safe.
  add('p', `${label('Answer:')} ${p.t1 ? p.answer.text : tex(p.answer.tex)}`);
  if (p.note && !isOutline(p) && !PRINT_NO_NOTE.has(p.id)) add('p', `${label('Note:')} ${p.note}`);
  if (!isOutline(p)) for (const tr of p.traps || []) add('ul', `${label('Trap:')} ${tr}`, { dedupe: true });
}

function emitSection(sec) {
  const where = sec.section ? ` (Howell ${sec.section})` : '';
  add('h2', sec.title + where);
  // Parts B and D sit next to the procedures and formats that say the same thing in steps: their tutoring bullets,
  // inline examples and notes are optional (see the header). g5 and g6 are folded into formats 3 and 4 the same way.
  const opt = currentPart === 'pb' || sec.id === 'g5' || sec.id === 'g6';
  const fold = sec.id === 'g5' || sec.id === 'g6';
  for (const b of sec.blocks) {
    const from = `guide:${sec.id}`;
    switch (b.t) {
      case 'p': add('p', b.text, { optional: fold && 'drop' }); break;
      case 'h': add('h3', b.text); break;
      case 'key': add('p', `${label(b.label + ':')} ${b.text}`, { optional: fold && 'drop' }); break;
      case 'list': for (const it of b.items) add('ul', it, { dedupe: true, optional: fold ? 'drop' : opt && 'cover' }); break;
      case 'steps': for (const it of b.items) add('ol', it, { optional: fold && 'drop' }); break;
      case 'example': {
        const ep = b.problem ? need('problem', b.problem, from) : null;
        add('p', `${label(b.label + ':')} ${b.text}`, { optional: (fold || (opt && !!ep && !isOutline(ep))) && 'drop', alt: ep ? `${label('Worked in Part E:')} ${probHead(ep)}.` : null });
        break;
      }
      case 'table': for (const row of b.rows) add('ul', `${label(esc(row[0]) + ':')} ${row.slice(1, 2).join('')}${row[2] ? ` (${b.head[2]}: ${row[2]})` : ''}`); break;
      case 'note': add('p', `${label('Note:')} ${b.text}`, { dedupe: true, optional: fold ? 'drop' : opt && 'cover' }); break;
      case 'trick': emitTrick(b.id, from); break;
      case 'proc': emitProc(b.id, from); break;
      case 'proof': emitProof(b.id, from); break;
      case 'problem': emitProblem(b.id, from); break;
      default: errors.push(`${from}: unknown block type ${b.t}`);
    }
  }
}

const title = onlyRh ? `${GUIDE_META.title}: ${data.RH_GUIDE_META.title}` : focus === 't2' ? `${GUIDE_META.title}: Test 2` : focus === 't1' ? `${GUIDE_META.title}: Test 1 review` : `${GUIDE_META.title}: Test 2 and the Final`;
add('h1', title);
if (onlyRh) {
  add('p', data.RH_GUIDE_META.subtitle);
  add('p', 'This document is generated from the same data as the study site, so the two always match. Every number in it has been recomputed (node tools/check-math.mjs --rh).');
} else {
add('p', GUIDE_META.subtitle);
add('p', GUIDE_META.numbering);
if (focus !== 't1') add('p', GUIDE_META.printNote);
add('p', `${label('Notation:')} ${GUIDE_META.notation}`);
}
const used = new Set();
for (const part of GUIDE_META.parts) {
  if (onlyRh) break;
  if (focus !== 'all' && !part.focus.includes(focus)) continue;
  currentPart = part.id;
  add('h1', part.title);
  for (const sid of part.sections) {
    const sec = GUIDE.find((g) => g.id === sid);
    if (!sec) { errors.push(`part ${part.id}: no section ${sid}`); continue; }
    used.add(sid);
    emitSection(sec);
  }
}
currentPart = null;
if (focus === 'all') for (const g of GUIDE) if (!used.has(g.id)) errors.push(`section ${g.id} is not in any part of GUIDE_META.parts`);
// The experimental Riemann Hypothesis map: its own part, from js/data/rh/guide.js, only on request.
if (withRh) {
  const part = data.RH_GUIDE_META.part;
  add('h1', part.title);
  if (!onlyRh) add('p', data.RH_GUIDE_META.subtitle);
  for (const sid of part.sections) {
    const sec = data.RH_GUIDE.find((g) => g.id === sid);
    if (!sec) { errors.push(`part ${part.id}: no section ${sid}`); continue; }
    emitSection(sec);
  }
}

// ---- optional blocks ----------------------------------------------------------------------------------------------------
// 'cover': dropped only when every original-guide tip it carries is printed elsewhere (and it carries at least one).
// 'drop':  dropped unless it carries a tip that is printed nowhere else. A dropped example leaves a one-line pointer.
{
  const phrases = CHECKLIST.map((c) => c.phrase.replace(/\s+/g, ' '));
  let covered = blocks.filter((b) => !b.optional).map((b) => b.text).join(' \n ');
  const kept = [];
  let dropped = 0;
  for (const b of blocks) {
    if (!b.optional) { kept.push(b); continue; }
    const mine = phrases.filter((ph) => b.text.includes(ph));
    const fresh = mine.filter((ph) => !covered.includes(ph));
    const drop = b.optional === 'drop' ? fresh.length === 0 : mine.length > 0 && fresh.length === 0;
    if (!drop) { kept.push(b); covered += ' \n ' + b.text; continue; }
    dropped += 1;
    if (b.alt) { const r = richToPlain(b.alt); if (!covered.includes(r.text.replace(/^Worked in Part E: /, 'Worked example: ').replace(/\.$/, ''))) kept.push({ ...b, optional: null, text: r.text, bold: r.bold, marked: r.marked }); }
  }
  blocks.length = 0; blocks.push(...kept);
  skipped += dropped;
}
{
  const heads = new Map();
  for (const b of blocks) if (/^h[1-4]$/.test(b.type)) heads.set(b.text, (heads.get(b.text) || 0) + 1);
  for (const [t, n] of heads) if (n > 1) errors.push(`heading "${t}" appears ${n} times; headings must be unique for the document outline`);
}

// ---- renderers -------------------------------------------------------------------------------------------------------
function toMarkdown(list) {
  const out = []; let olN = 0; let prev = null;
  for (const b of list) {
    if (b.type !== 'ol') olN = 0;
    const isList = b.type === 'ul' || b.type === 'ol';
    if (prev !== null && !(isList && prev === b.type)) out.push('');
    if (b.type === 'h1') out.push(`# ${b.text}`);
    else if (b.type === 'h2') out.push(`## ${b.text}`);
    else if (b.type === 'h3') out.push(`### ${b.text}`);
    else if (b.type === 'h4') out.push(`#### ${b.text}`);
    else if (b.type === 'p') out.push(b.marked);
    else if (b.type === 'ul') out.push(`- ${b.marked}`);
    else if (b.type === 'ol') { olN += 1; out.push(`${olN}. ${b.marked}`); }
    prev = b.type;
  }
  return out.join('\n') + '\n';
}
const h = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (marked) => h(marked).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function toHtml(list) {
  const out = ['<!DOCTYPE html>', '<html lang="en">', '<head>', '<meta charset="utf-8">', `<title>${h(list[0].text)}</title>`, '</head>', '<body>'];
  let open = null;
  const close = () => { if (open) { out.push(`</${open}>`); open = null; } };
  for (const b of list) {
    if (b.type === 'ul' || b.type === 'ol') {
      if (open !== b.type) { close(); out.push(`<${b.type}>`); open = b.type; }
      out.push(`<li>${inline(b.marked)}</li>`);
    } else { close(); out.push(`<${b.type}>${b.type === 'p' ? inline(b.marked) : h(b.text)}</${b.type}>`); }
  }
  close();
  out.push('</body>', '</html>');
  return out.join('\n') + '\n';
}

// ---- checks ----------------------------------------------------------------------------------------------------------
const md = toMarkdown(blocks);
const flat = md.replace(/\*\*/g, '').replace(/\s+/g, ' ');
if (/[\\$]/.test(md)) errors.push('the Markdown still contains a backslash or a dollar sign');
for (const b of blocks) for (const bd of b.bold) if (!b.text.includes(bd)) errors.push(`bold run "${bd}" is not a substring of its block`);
const missing = [];
if (focus !== 't1' && !onlyRh) for (const c of CHECKLIST) if (!flat.includes(c.phrase.replace(/\s+/g, ' '))) missing.push(c);
for (const m of missing) errors.push(`tip from the original guide is missing (section ${m.section}): "${m.phrase}"`);
if (focus !== 't1' && !onlyRh) {
  for (const p of data.problems({ sourceKind: 'review', focus: 't2' })) if (!flat.includes(p.source.label)) errors.push(`review problem ${p.id} is not in the guide`);
  for (const t of data.TRICKS) if (!flat.includes(`Trick ${t.n}: ${t.name}`)) errors.push(`trick ${t.id} is not in the guide`);
  for (const p of data.PROOF_TYPES) if (!flat.includes(`Proof format ${p.n}: ${p.name}`)) errors.push(`proof type ${p.id} is not in the guide`);
  for (const p of data.PROCEDURES) if (!p.recipe) errors.push(`procedure ${p.id} has no one-line recipe for the night-before sheet`);
  for (const p of data.PROOF_TYPES) if (!p.skeleton) errors.push(`proof type ${p.id} has no skeleton for the night-before sheet`);
  for (const p of data.PROCEDURES) if (!flat.includes(`Procedure: ${p.name}`)) errors.push(`procedure ${p.id} is not in the guide`);
  for (const p of data.PROBLEMS_T2) if (!blocks.some((b) => b.type === 'h4' && b.text === probHead(p))) errors.push(`problem ${p.id} is not worked in the guide`);
}
if (focus === 't1' || focus === 'all') {
  for (const p of data.PROOF_TYPES_T1) if (!flat.includes(`Proof format ${p.n}: ${p.name}`)) errors.push(`Test 1 proof type ${p.id} is not in the guide`);
  for (const x of data.T1_SOLUTIONS) { const p = data.get('problem', x.id); if (!p || !blocks.some((b) => b.type === 'h4' && b.text === probHead(p))) errors.push(`Test 1 problem ${x.id} is not worked in the guide`); }
  if (data.T1_SOLUTIONS.length !== data.PROBLEMS_T1_VIEW.length) errors.push(`${data.PROBLEMS_T1_VIEW.length - data.T1_SOLUTIONS.length} Test 1 problems have no worked solution`);
}
if (withRh) {
  for (const t of data.RH_TRICKS) if (!flat.includes(`Trick ${t.n}: ${t.name}`)) errors.push(`RH trick ${t.id} is not in the guide`);
  for (const p of data.RH_PROOF_TYPES) if (!flat.includes(`Proof format ${p.n}: ${p.name}`)) errors.push(`RH proof step ${p.id} is not in the guide`);
  for (const p of data.RH_PROBLEMS) if (!blocks.some((b) => b.type === 'h4' && b.text === probHead(p))) errors.push(`RH problem ${p.id} is not worked in the guide`);
  for (const pl of data.RH_PLACES) if (!flat.includes(`Place ${pl.n}: ${richToPlain(pl.title).text}`)) errors.push(`RH place ${pl.id} is not in the guide`);
  for (const c of data.RH_STATUS.caveats) if (!flat.includes(richToPlain(c.text).text.replace(/\s+/g, ' '))) errors.push(`RH caveat ${c.id} is not in the guide`);
}
if (errors.length) {
  console.error(`build-guide: ${errors.length} error(s)`);
  for (const e of [...new Set(errors)]) console.error('  -', e);
  process.exit(1);
}

// ---- write -----------------------------------------------------------------------------------------------------------
const suffix = (focus === 'all' ? '' : `-${focus}`) + (withRh && !onlyRh ? '-with-rh' : '');
const toJson = (list) => JSON.stringify(list.map(({ type, text, bold }) => ({ type, text, bold })), null, 1) + '\n';
mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, `dist/study-guide${suffix}.md`), md);
writeFileSync(resolve(root, `dist/study-guide${suffix}.html`), toHtml(blocks));
writeFileSync(resolve(root, `dist/study-guide${suffix}.json`), toJson(blocks));
// The night-before sheet: Part A on its own, under its own title. Same blocks, so it can never disagree with the guide.
const nightMeta = GUIDE_META.night;
const nightBody = nightMeta ? blocks.filter((b) => b.part === nightMeta.part && b.type !== 'h1') : [];
let nightWords = 0;
if (nightBody.length) {
  const head = [];
  const push = (type, rich) => { const r = richToPlain(rich); head.push({ type, text: r.text, bold: r.bold, marked: r.marked }); };
  push('h1', `${GUIDE_META.title}: ${nightMeta.title} (Test 2)`);
  push('p', nightMeta.lede);
  push('p', `${label('Notation:')} ${GUIDE_META.notation}`);
  const night = [...head, ...nightBody];
  writeFileSync(resolve(root, `dist/${nightMeta.file}.md`), toMarkdown(night));
  writeFileSync(resolve(root, `dist/${nightMeta.file}.html`), toHtml(night));
  writeFileSync(resolve(root, `dist/${nightMeta.file}.json`), toJson(night));
  nightWords = toMarkdown(night).replace(/\*\*/g, '').split(/\s+/).length;
}
const count = (t) => blocks.filter((b) => b.type === t).length;
const words = flat.split(' ').length;
console.log(`build-guide (${focus}): ${blocks.length} blocks (${count('h1')} h1, ${count('h2')} h2, ${count('h3')} h3, ${count('h4')} h4, ${count('p')} p, ${count('ul')} ul, ${count('ol')} ol), about ${words} words.`);
console.log(`checklist: ${onlyRh ? 'skipped for the RH build' : focus === 't1' ? 'skipped for the Test 1 build' : `${CHECKLIST.length} tips from the original guide all present`}.`);
console.log(`shortened: ${skipped} repeated or folded bullets, examples and notes left out of the print.`);
console.log(`wrote dist/study-guide${suffix}.md, .html, .json`);
if (nightBody.length) console.log(`wrote dist/${nightMeta.file}.md, .html, .json (the night-before sheet: about ${nightWords} words, ${Math.round(nightWords / 70) / 10} pages at 700 words a page)`);
