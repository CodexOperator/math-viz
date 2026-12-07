// tools/check-atlas.mjs — checks the Wider Map data (js/data/atlas/). Exit code 1 on any error.
//
//   node tools/check-atlas.mjs              structure, statuses, sources, course links; prints the counts
//   node tools/check-atlas.mjs --quiet      errors and the totals only
//   node tools/check-atlas.mjs --links      also resolve every source on the network (slow; needs internet):
//                                           arXiv ids through the arXiv API (prints the real title next to ours),
//                                           DOIs through Crossref, Wikipedia pages through its API, the rest by GET.
//                                           Add --verbose to print every comparison, not only DOIs and failures.
//   node tools/check-atlas.mjs --sources    print docs/research/frontier-sources.md's source table to stdout
//
// What is checked (most of it lives in validate() in js/data/atlas/index.js, so the page can run it too):
//   - ids are unique and kebab-case; every field has a level-0 node with its id; parents are one level up, same field
//   - every edge end exists; no two nodes are linked twice; edges join results, not areas
//   - a node's status is allowed for its kind (a theorem cannot be open; a conjecture cannot be proved)
//   - every non-definition node has a source with an https URL, and every source has a title and a year
//   - a 'conditional' node names its hypothesis
//   - an unsettled statement is never the premise of an 'implies' edge ('would-imply' is for that), there is no
//     'implies' cycle, and no proved node is reached by implication from a conjecture
//   - every course cross-link resolves: concept, Algebra Map node, station
//   - 'unverified' appears in the note of every node this file lists as unverified below
import { FIELDS, STATUSES, KINDS, GAP_STATUSES, loadAll, validate } from '../js/data/atlas/index.js';
import { CHECKED } from '../js/data/atlas/_h.js';

const args = new Set(process.argv.slice(2));
const quiet = args.has('--quiet');
const atlas = await loadAll();
const { nodes, edges } = atlas;
const { errors, warnings } = validate(atlas);

// ---- course cross-links
const data = await import('../js/data/index.js');
const algebra = await import('../js/data/algebra/index.js');
const registry = await import('../js/registry.js');
const algebraIds = new Set(algebra.NODES.map((n) => n.id));
const stationIds = new Set((registry.ALL_STATIONS || registry.STATIONS).map((s) => s.id));
let links = 0;
for (const n of nodes) {
  if (!n.course) continue;
  for (const k of Object.keys(n.course)) if (!['concept', 'algebra', 'station'].includes(k)) errors.push(`node "${n.id}": unknown course link "${k}"`);
  if (n.course.concept) { links++; if (!data.get('concept', n.course.concept)) errors.push(`node "${n.id}": course concept "${n.course.concept}" does not exist`); }
  if (n.course.algebra) { links++; if (!algebraIds.has(n.course.algebra)) errors.push(`node "${n.id}": Algebra Map node "${n.course.algebra}" does not exist`); }
  if (n.course.station) { links++; if (!stationIds.has(n.course.station)) errors.push(`node "${n.id}": station "${n.course.station}" does not exist`); }
}

// ---- honesty rules that are easy to state mechanically
const HEDGE = /unverified|not rechecked|could not|not confirmed|no independent check|not independently|had not|not been|awaiting|unrefereed|not yet|neither|not finished|not settled|disputed|mixed|debate|reject|rare|fail|depends|might be|contradict/i;
for (const n of nodes) {
  if (n.status === 'disputed' && !HEDGE.test(n.statusNote)) errors.push(`node "${n.id}": a contested node must say what is unconfirmed or disputed`);
  if (n.status === 'proved-formalized' && !/formal|Lean|Coq|Rocq|Isabelle|HOL|Mizar|machine-checked/i.test(n.statusNote)) errors.push(`node "${n.id}": proved-formalized needs the proof assistant named in statusNote`);
  if (n.since === 2026 && !n.sources.some((s) => s.year === 2026)) errors.push(`node "${n.id}": a 2026 status needs a 2026 source`);
}
for (const e of edges) if (e.rel === 'analogy' && !e.note) errors.push(`edge ${e.from} -analogy-> ${e.to}: an analogy must say in a note what the likeness is`);

// ---- report
const pad = (s, n) => String(s).padEnd(n);
const num = (x, n = 4) => String(x).padStart(n);
if (!quiet) {
  console.log(`The Wider Map: ${nodes.length} nodes, ${edges.length} edges, ${FIELDS.length} fields, ${links} course links. Statuses last checked on ${CHECKED}.\n`);
  const cols = STATUSES.map((s) => s.id);
  const short = { proved: 'prvd', 'proved-formalized': 'frml', conditional: 'cond', conjecture: 'conj', open: 'open', disputed: 'disp', refuted: 'refd', heuristic: 'heur', 'not-a-theorem': 'n-a-t' };
  console.log(`${pad('field', 16)}${num('all', 5)}${num('res', 5)} ${cols.map((c) => num(short[c], 6)).join('')}${num('gaps', 6)}`);
  for (const f of FIELDS) {
    const mine = nodes.filter((n) => n.field === f.id);
    const res = mine.filter((n) => n.level >= 2);
    console.log(`${pad(f.id, 16)}${num(mine.length, 5)}${num(res.length, 5)} ${cols.map((c) => num(res.filter((n) => n.status === c).length, 6)).join('')}${num(res.filter((n) => GAP_STATUSES.includes(n.status)).length, 6)}`);
  }
  const res = nodes.filter((n) => n.level >= 2);
  console.log(`${pad('TOTAL', 16)}${num(nodes.length, 5)}${num(res.length, 5)} ${cols.map((c) => num(res.filter((n) => n.status === c).length, 6)).join('')}${num(res.filter((n) => GAP_STATUSES.includes(n.status)).length, 6)}`);
  console.log('\n(all = every node; res = results and details, levels 2 and 3; the status columns count those. Fields and areas are "not a theorem" by construction.)');
  console.log(`\nby kind:  ${KINDS.map((k) => `${k} ${nodes.filter((n) => n.kind === k).length}`).join(' · ')}`);
  const rels = {};
  for (const e of edges) rels[e.rel] = (rels[e.rel] || 0) + 1;
  console.log(`by link:  ${Object.entries(rels).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  const byId = atlas.byId;
  console.log(`cross-field links: ${edges.filter((e) => byId.get(e.from) && byId.get(e.to) && byId.get(e.from).field !== byId.get(e.to).field).length}`);
  const unv = nodes.filter((n) => /unverified|not rechecked/i.test(n.statusNote));
  console.log(`notes that say "unverified" or "not rechecked": ${unv.length}`);
  if (args.has('--unverified')) for (const n of unv) console.log(`  ${n.id}`);
  if (warnings.length) { console.log(`\n${warnings.length} warnings`); if (args.has('--warnings')) warnings.forEach((w) => console.log(`  ${w}`)); }
}

// ---- optional: resolve every source on the network
if (args.has('--links') || args.has('--sources')) {
  const srcs = new Map();
  for (const n of nodes) for (const s of n.sources) { if (!srcs.has(s.url)) srcs.set(s.url, { ...s, nodes: [] }); srcs.get(s.url).nodes.push(n.id); }
  if (args.has('--sources')) {
    for (const s of [...srcs.values()].sort((a, b) => a.title.localeCompare(b.title))) console.log(`| ${s.title.replace(/\|/g, '/')} | ${s.year} | <${s.url}> | ${s.nodes.length} |`);
  } else {
    const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 atlas-link-check' };
    const get = async (url, opt = {}) => { const ctl = AbortSignal.timeout(30000); return fetch(url, { headers: UA, redirect: 'follow', signal: ctl, ...opt }); };
    const bad = [];
    const all = [...srcs.values()];
    // arXiv, in batches
    const ax = all.filter((s) => s.url.startsWith('https://arxiv.org/abs/'));
    for (let i = 0; i < ax.length; i += 40) {
      const part = ax.slice(i, i + 40);
      const ids = part.map((s) => s.url.slice('https://arxiv.org/abs/'.length));
      const xml = await (await get(`https://export.arxiv.org/api/query?id_list=${ids.join(',')}&max_results=${ids.length}`)).text();
      const got = new Map();
      for (const ent of xml.split('<entry>').slice(1)) {
        const id = (/<id>https?:\/\/arxiv\.org\/abs\/([^<]+?)(?:v\d+)?<\/id>/.exec(ent) || [])[1];
        const title = ((/<title>([\s\S]*?)<\/title>/.exec(ent) || [])[1] || '').replace(/\s+/g, ' ').trim();
        const who = [...ent.matchAll(/<name>([^<]+)<\/name>/g)].map((m) => m[1].split(' ').pop()).slice(0, 4).join(', ');
        if (id) got.set(id, `${title} [${who}]`);
      }
      for (const s of part) {
        const id = s.url.slice('https://arxiv.org/abs/'.length);
        if (!got.has(id) || /^Error/.test(got.get(id))) bad.push(`${s.url}  NOT FOUND on arXiv  (${s.nodes.join(', ')})`);
        else if (args.has('--verbose')) console.log(`arXiv ${pad(id, 16)} ours: ${s.title.slice(0, 70)}\n${' '.repeat(23)}real: ${got.get(id).slice(0, 110)}`);
      }
    }
    // Wikipedia, in batches of 40 titles
    const wk = all.filter((s) => s.url.startsWith('https://en.wikipedia.org/wiki/'));
    for (let i = 0; i < wk.length; i += 40) {
      const part = wk.slice(i, i + 40);
      const titles = part.map((s) => decodeURIComponent(s.url.slice('https://en.wikipedia.org/wiki/'.length)).replace(/_/g, ' '));
      const j = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&titles=${encodeURIComponent(titles.join('|'))}`, { headers: { 'user-agent': 'atlas-link-check/1.0 (link checker for a static educational site)' }, signal: AbortSignal.timeout(30000) })).json();
      const norm = new Map((j.query.normalized || []).map((x) => [x.from, x.to]));
      const redir = new Map((j.query.redirects || []).map((x) => [x.from, x.to]));
      const pages = new Map(Object.values(j.query.pages).map((p) => [p.title, p]));
      part.forEach((s, k) => {
        let t = titles[k]; t = norm.get(t) || t; const r = redir.get(t); const p = pages.get(r || t);
        if (!p || p.missing !== undefined) bad.push(`${s.url}  NO SUCH PAGE  (${s.nodes.join(', ')})`);
        else if (r) console.log(`wiki  redirect: "${titles[k]}" -> "${r}"`);
      });
    }
    // DOIs through Crossref
    for (const s of all.filter((x) => x.url.startsWith('https://doi.org/'))) {
      const d = s.url.slice('https://doi.org/'.length);
      await new Promise((res) => setTimeout(res, 1500));   // Crossref rate-limits bursts
      try {
        const r = await get(`https://api.crossref.org/works/${encodeURIComponent(d)}`);
        if (!r.ok) { bad.push(`${s.url}  Crossref ${r.status}  (${s.nodes.join(', ')})`); continue; }
        const m = (await r.json()).message;
        console.log(`doi   ${pad(d, 32)} ours: ${s.title.slice(0, 80)}\n${' '.repeat(38)}real: ${(m.title || [''])[0].slice(0, 90)} [${(m.author || []).map((a) => a.family).slice(0, 5).join(', ')}; ${(m['container-title'] || [''])[0]}; ${((m.issued || {})['date-parts'] || [[]])[0][0]}]`);
      } catch (err) { bad.push(`${s.url}  ${err.message}`); }
    }
    // everything else: does it answer?
    for (const s of all.filter((x) => !/^https:\/\/(arxiv\.org\/abs|en\.wikipedia\.org\/wiki|doi\.org)\//.test(x.url))) {
      try {
        const r = await get(s.url);
        if (args.has('--verbose') || r.status !== 200) console.log(`web   ${r.status} ${s.url}`);
        if (r.status >= 400) bad.push(`${s.url}  HTTP ${r.status}  (${s.nodes.join(', ')})`);
      } catch (err) { bad.push(`${s.url}  ${err.message}  (${s.nodes.join(', ')})`); }
    }
    console.log(`\n${all.length} distinct sources; ${bad.length} did not resolve`);
    bad.forEach((b) => console.log(`  ${b}`));
  }
}

if (errors.length) { console.log(`\n${errors.length} ERRORS`); errors.forEach((e) => console.log(`  ${e}`)); }
else if (!args.has('--sources')) console.log(`\ncheck-atlas: ${nodes.length} nodes, ${edges.length} edges, 0 errors`);
process.exit(errors.length ? 1 : 0);
