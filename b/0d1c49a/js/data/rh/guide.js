// js/data/rh/guide.js — the "Experimental: Riemann Hypothesis map" part of the study guide. Pure data, no DOM.
// Owner: CONTENT agent. Schema: ARCHITECTURE.md 3.7 (Section, Block). Kept apart from js/data/guide.js so the
// Test 2 / Final guide never changes: tools/build-guide.mjs includes this part only with --focus rh or --with-rh.
// Most blocks are built from the other RH data files (places, status, proof), so the guide cannot drift from the site.
import { T, deepFreeze } from '../util.js';
import { RH_STORY, RH_SPINE, RH_PLACES } from './places.js';
import { RH_TRICKS } from './tricks.js';
import { RH_PROOF, RH_PROOF_TYPES } from './proof.js';
import { RH_STATUS, RH_SOURCES } from './status.js';
import { RH_PROBLEMS } from './problems.js';
import { RH_CONCEPTS } from './concepts.js';
import { TRICKS } from '../t2/tricks.js';
import { CONCEPTS } from '../concepts.js';

const place = (id) => RH_PLACES.find((p) => p.id === id);
const probs = (placeId) => RH_PROBLEMS.filter((p) => p.place === placeId).map((p) => ({ t: 'problem', id: p.id }));
const trickName = (id) => ([...TRICKS, ...RH_TRICKS].find((t) => t.id === id) || { name: id }).name;
const conceptTitle = (id) => (CONCEPTS.find((c) => c.id === id) || { title: id }).title;
const cites = (keys) => (keys && keys.length ? ` [${keys.join(', ')}]` : '');
const FOLLOW = { yes: 'you can follow it', mostly: 'you can follow most of it', 'idea-only': 'idea only', no: 'beyond this course' };

// One guide section per group of places: lede, say-lines, formulas, the course tricks re-used, then the problems.
function placeHead(id) {
  const p = place(id);
  const out = [{ t: 'h', text: `Place ${p.n}: ${p.title}` }, { t: 'p', text: p.lede }, { t: 'list', items: p.say }];
  for (const f of p.formulas) out.push({ t: 'key', label: 'Key formula', text: `$${f.tex}$ (${f.note})` });
  out.push({ t: 'key', label: 'In the walk story', text: p.walk });
  if (p.from.length) out.push({ t: 'key', label: 'Grows out of', text: p.from.map((f) => `${f.why} (from the place "${f.place}")`).join(' ') });
  out.push({ t: 'key', label: 'Can a MAT 412 student follow it', text: FOLLOW[p.follow] });
  return out;
}
function placeBlocks(ids) {
  return ids.flatMap((id) => [...placeHead(id), ...probs(id)]);
}

export const RH_GUIDE_META = deepFreeze({
  title: 'Experimental: Riemann Hypothesis map',
  subtitle: 'How the tools of MAT 412 point at the Riemann Hypothesis and at the 2026 Lean proof. Not on any test.',
  part: { id: 'prh', title: 'Part R. Experimental: Riemann Hypothesis map', focus: ['rh'], sections: ['grh1', 'grh2', 'grh3', 'grh4', 'grh5', 'grh9', 'grh6', 'grh7', 'grh8'] },
  asOf: RH_STATUS.asOf,
});

export const RH_GUIDE = deepFreeze([
  {
    id: 'grh1', n: 1, title: 'Read this first: what is proved and what is not', focus: ['rh'], section: null, place: 'rh-trust',
    blocks: [
      { t: 'key', label: 'Status', text: `${RH_STATUS.headline} Last checked ${RH_STATUS.asOf}; latest news reflected: ${RH_STATUS.latestNews}.` },
      { t: 'list', items: RH_STATUS.summary },
      { t: 'key', label: 'What it covers', text: RH_STATUS.scope.covers },
      { t: 'key', label: 'What it does not cover', text: RH_STATUS.scope.doesNotCover },
      { t: 'note', text: RH_STORY.honesty },
      { t: 'h', text: 'What you can and cannot follow' },
      { t: 'table', head: ['Layer', 'Can you follow it', 'Note'], rows: RH_STATUS.followTable.map((r) => [r.layer, FOLLOW[r.follow], r.note]) },
    ],
  },
  {
    id: 'grh2', n: 2, title: `The story: ${RH_STORY.title}`, focus: ['rh'], section: null, place: null,
    blocks: [
      { t: 'list', items: RH_STORY.lede },
      { t: 'h', text: 'The four lines of the map' },
      { t: 'steps', items: RH_SPINE.map((l) => `**${l.title}.** ${l.text}`) },
      { t: 'h', text: 'The places, and the course tricks each one re-uses' },
      { t: 'table', head: ['Place', 'Course tricks re-used', 'New moves'], rows: RH_PLACES.map((p) => [`${p.n}. ${p.short}`, p.reuses.map(trickName).join('; '), p.tricks.filter((x) => x.startsWith('rh-')).map(trickName).join('; ')]) },
    ],
  },
  { id: 'grh3', n: 3, title: 'Arrows and half-planes', focus: ['rh'], section: '5.1, 4.4', place: 'rh-arrows', blocks: placeBlocks(['rh-arrows', 'rh-series']) },
  { id: 'grh4', n: 4, title: 'Zeta, the wall and the mirror', focus: ['rh'], section: null, place: 'rh-zeta', blocks: placeBlocks(['rh-zeta', 'rh-wall', 'rh-mirror']) },
  { id: 'grh5', n: 5, title: 'Zeros, counting loops, primes and characters', focus: ['rh'], section: null, place: 'rh-zeros', blocks: placeBlocks(['rh-zeros', 'rh-count', 'rh-primes', 'rh-characters']) },
  {
    id: 'grh9', n: 9, title: 'The missing rungs, and what to read next', focus: ['rh'], section: null, place: null,
    blocks: [
      { t: 'p', text: 'The map uses a few tools that MAT 412 stops just short of. Each one is stated here once, with the place to read it properly. Their problems are worked under places 5, 8 and 10.' },
      ...RH_CONCEPTS.filter((c) => c.rung).flatMap((c) => [
        { t: 'h', text: `Rung: ${c.title}` },
        { t: 'p', text: c.statement },
        { t: 'key', label: 'In plain words', text: c.plain },
        { t: 'key', label: 'Where it is used', text: `Place ${place(c.place).n}, ${place(c.place).short}. ${FOLLOW[c.follow][0].toUpperCase()}${FOLLOW[c.follow].slice(1)}.` },
        { t: 'key', label: 'Read it in', text: c.read },
      ]),
      { t: 'h', text: 'Read next' },
      { t: 'list', items: [
        '**Stein and Shakarchi, Complex Analysis, chapters 6 and 7.** The Gamma function, zeta and the prime number theorem. The closest to the level of MAT 412.',
        '**Apostol, Introduction to Analytic Number Theory.** A first course: Dirichlet series (chapter 11), zeta and L-functions (chapter 12), the prime number theorem (chapter 13).',
        '**Edwards, Riemann’s Zeta Function.** The history, and Riemann’s own paper read line by line.',
        '**Davenport, Multiplicative Number Theory.** Dirichlet L-functions and the explicit formula.',
      ] },
    ],
  },
  {
    id: 'grh6', n: 6, title: 'The eight new moves', focus: ['rh'], section: null, place: null,
    blocks: [
      { t: 'p', text: 'Each one is a course trick in a new costume. The line "Grows out of" names the course trick.' },
      ...RH_TRICKS.flatMap((t) => [{ t: 'trick', id: t.id }, { t: 'key', label: 'Grows out of', text: `${t.from.map(trickName).join('; ')}. ${t.generalizes}` }]),
    ],
  },
  {
    id: 'grh7', n: 7, title: RH_PROOF.title, focus: ['rh'], section: null, place: 'rh-proof',
    blocks: [
      ...placeHead('rh-proof'),
      { t: 'key', label: 'What is proved', text: RH_PROOF.claim },
      { t: 'key', label: 'The chain', text: RH_PROOF.chain },
      { t: 'note', text: RH_PROOF.honesty },
      ...RH_PROOF_TYPES.flatMap((s) => [
        { t: 'proof', id: s.id },
        { t: 'key', label: 'What the step establishes', text: s.claim },
        { t: 'key', label: 'Course tools it rests on', text: `${s.courseTools.concepts.map(conceptTitle).join('; ')}. Tricks: ${s.courseTools.tricks.map(trickName).join('; ')}.` },
        { t: 'key', label: 'What you can verify', text: s.verify.map((v) => v.text).join(' ') },
        { t: 'key', label: 'Beyond this course', text: s.beyond },
        { t: 'key', label: 'Status', text: `${s.status === 'classical' ? 'classical mathematics' : 'reconstructed from the Lean code by third parties, not refereed'}; ${FOLLOW[s.follow]}${cites(s.sources)}` },
      ]),
      { t: 'h', text: 'Problems for the four steps' },
      ...probs('rh-proof'),
    ],
  },
  {
    id: 'grh8', n: 8, title: 'Trust and status', focus: ['rh'], section: null, place: 'rh-trust',
    blocks: [
      ...placeHead('rh-trust'),
      { t: 'h', text: 'What machines have verified' },
      { t: 'list', items: RH_STATUS.machine.map((m) => `**${m.claim}** ${m.detail} (${m.when}; ${m.who})${cites(m.sources)}`) },
      { t: 'h', text: 'What people have checked' },
      { t: 'list', items: RH_STATUS.human.map((m) => `**${m.claim}** ${m.detail}${cites(m.sources)}`) },
      { t: 'h', text: 'What has not happened yet' },
      { t: 'list', items: RH_STATUS.notYet.map((m) => `**${m.claim}** ${m.detail}${cites(m.sources)}`) },
      { t: 'h', text: 'Caveats' },
      { t: 'list', items: RH_STATUS.caveats.map((c) => c.text) },
      { t: 'h', text: 'Timeline' },
      { t: 'list', items: RH_STATUS.timeline.map((e) => `**${e.date}.** ${e.text}${cites(e.sources)}`) },
      ...probs('rh-trust'),
      { t: 'h', text: 'Sources' },
      { t: 'list', items: Object.entries(RH_SOURCES).map(([k, s]) => `**${k}.** ${s.title}. ${s.kind}, ${s.date}. ${s.read === 'yes' ? `Read ${s.readOn}.` : `Not opened; known through ${s.via.join(', ')}.`} ${s.url.replace(/^https:\/\//, '')}`) },
    ],
  },
]);
