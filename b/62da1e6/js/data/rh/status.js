// js/data/rh/status.js — what is machine-verified, what people have checked, caveats, and dated sources.
// Pure data, no DOM. Owner: CONTENT agent. This file goes stale: `asOf` is the date it was last checked.
//
// How the facts were checked (see /home/claude/ca/rh/RESEARCH.md for the full notes):
//   read: 'yes'      a CONTENT or research agent opened the page itself on `readOn`
//   read: 'no'       the page could not be opened from the build environment; what is said about it comes from the
//                    pages that quote or summarize it (listed in `via`)
// `basis` on each claim: 'secondary' (news, tracker, encyclopedia that we read), 'exposition' (a third-party guide
// to the Lean code that we read; mostly AI-assisted and unrefereed), 'own' (computed by tools/check-rh.mjs).
// Nothing here was confirmed by opening the author's note, the MIT verification log or the Lean statement directly
// (tried again on 3 Dec 2026, round 2: still not reachable from the build environment).
import { T, deepFreeze } from '../util.js';

export const RH_SOURCES = deepFreeze({
  WP: { title: "Wikipedia (a fast-changing page): Alpöge's proof of the Riemann hypothesis", note: 'Read on 3 Dec 2026. The page then said that as of November 2026 no complete human-readable account exists, and it carried a rename banner. It changes often: check the live page.', url: 'https://en.wikipedia.org/wiki/Alp%C3%B6ge%27s_proof_of_the_Riemann_hypothesis', date: '2026-11-29', kind: 'encyclopedia', read: 'yes', readOn: '2026-12-03' },
  TNW1: { title: 'The Next Web: the announcement', url: 'https://thenextweb.com/news/anthropic-alpoge-claude-riemann-hypothesis-proof-lean', date: '2026-11-21', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  TNW2: { title: 'The Next Web: Lean and Mathlib certify the proof', url: 'https://thenextweb.com/news/lean-mathlib-certify-riemann-hypothesis-proof-alpoge-claude', date: '2026-11-23', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  TC: { title: 'TechCrunch: two claimed solutions in one day', url: 'https://techcrunch.com/2026/11/20/ai-claimed-a-solution-to-the-167-year-old-riemann-hypothesis-and-a-human-did-too/', date: '2026-11-20', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  AJ: { title: 'Al Jazeera: has the most famous maths problem been cracked?', url: 'https://www.aljazeera.com/news/2026/11/21/riemann-hypothesis-has-the-worlds-most-famous-maths-problem-been-cracked', date: '2026-11-21', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  LDS: { title: "Let's Data Science: the proof checks out in Lean", url: 'https://letsdatascience.com/blog/riemann-proof-checks-out-in-lean-nobody-can-explain-it', date: '2026-11-23', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  SW: { title: "Simon Willison: excerpt of Alpöge's note", url: 'https://simonwillison.net/2026/nov/20/levent-alpoge', date: '2026-11-20', kind: 'excerpt of the primary note', read: 'yes', readOn: '2026-12-03' },
  RHS: { title: 'riemannhypothesissolved.com: status tracker (one independent author)', url: 'https://riemannhypothesissolved.com/status/', date: '2026-12-01', kind: 'tracker', read: 'yes', readOn: '2026-12-03' },
  RHG: { title: 'riemannhypothesissolved.com: list of guides', url: 'https://riemannhypothesissolved.com/guides/', date: '2026-12-01', kind: 'tracker', read: 'yes', readOn: '2026-12-03' },
  GRO: { title: 'Groundy: what each Lean check rules out', url: 'https://groundy.com/articles/how-lean-verified-the-riemann-hypothesis-what-each-check-rules-out/', date: '2026-11-22', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  NAS: { title: 'Naskręcki: status record and map of the formal proof (README)', url: 'https://github.com/nasqret/riemann-rev', date: '2026-11-20', kind: 'AI-assisted exposition', read: 'yes', readOn: '2026-12-03' },
  NASG: { title: 'Naskręcki: a guide to the architecture of the proof (PDF)', url: 'https://nasqret.github.io/riemann-rev/guide/proof-guide.pdf', date: '2026-11-24', kind: 'AI-assisted exposition', read: 'yes', readOn: '2026-12-03' },
  VIN: { title: "vincitamore: an account of the argument of the formal proof (README)", url: 'https://github.com/vincitamore/riemann-lean-account', date: '2026-11-23', kind: 'AI-written exposition', read: 'yes', readOn: '2026-12-03' },
  ZH: { title: "Robin Zhang (IHES): a preliminary note on the proposed proof", url: 'https://www.ihes.fr/~rzhang/files/GRH%20note.pdf', date: '2026-11-22', kind: 'AI-assisted exposition', read: 'yes', readOn: '2026-12-03' },
  SLJ: { title: "Siniša Slijepčević (Zagreb): an account of the proof for Dirichlet L-functions", url: 'https://www.pmf.unizg.hr/_news/82685/grh.pdf', date: '2026-11-27', kind: 'AI-assisted exposition', read: 'yes', readOn: '2026-12-03' },
  REMARK: { title: 'Levent Alpöge: Remark (the four-page announcement)', url: 'https://alpo.ge/remark.pdf', date: '2026-11-20', kind: 'primary', read: 'no', via: ['SW', 'TNW1', 'WP', 'LDS'] },
  MIT: { title: 'Andrew Sutherland (MIT): verification record', url: 'https://math.mit.edu/~drew/grh/', date: '2026-11-26', kind: 'primary', read: 'no', via: ['TNW2', 'RHS', 'NAS', 'GRO'] },
  LEANBLOG: { title: 'Lean FRO and Mathlib Initiative: joint statement', url: 'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/', date: '2026-11-21', kind: 'primary', read: 'no', via: ['TNW2', 'WP', 'RHS'] },
  TAO: { title: 'Terence Tao: blog post of 20 November 2026', url: 'https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/', date: '2026-11-20', kind: 'primary', read: 'no', via: ['TNW1', 'WP', 'LDS'] },
  QUANTA: { title: 'Quanta Magazine: coverage of the verification', note: 'A Quanta update page found on 3 Dec covers an October story, not this proof; the Quanta items cited by others were not located.', url: 'https://www.quantamagazine.org/', date: '2026-11-20', kind: 'news', read: 'no', via: ['LDS'] },
  RUB: { title: 'Michael Rubinstein (Waterloo): independent check, guide and outline (index page)', url: 'https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/', date: '2026-11-29', kind: 'primary', read: 'no', via: ['RHS', 'RHG', 'WP', 'RUBZ'] },
  RUBZ: { title: 'Rubinstein (Waterloo): the proof explained for the zeta function, v2 (AI-written working draft)', note: 'The title page credits three AI models, writing at Rubinstein’s request. It calls itself a work in progress, says its main estimate is not proved there, and lists the inputs it takes from the Lean code. About the first ninth was read.', url: 'https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/zeta-paper_v2.pdf', date: '2026-11-22', kind: 'AI-written exposition', read: 'yes', readOn: '2026-12-03' },
  OC2: { title: 'OfficeChai: the Lean community certifies the proof of the Riemann Hypothesis', note: 'Per this report the joint statement is about Mathlib’s Riemann Hypothesis and lists four checks; it does not mention the generalized hypothesis.', url: 'https://officechai.com/ai/lean-community-certifies-levent-alpoges-claude-assisted-proof-of-the-riemann-hypothesis-as-correct/', date: '2026-11-21', kind: 'news', read: 'yes', readOn: '2026-12-03' },
  ETO: { title: 'Tokuhiro Eto: Reading Alpöge’s proof of the Riemann hypothesis (Hexagon preprint)', note: 'Labelled as primarily AI-generated text; not refereed. Reads the proof through Chebyshev’s principle: divisibility, amplification, cost control.', url: 'https://hexagonmath.org/2611.01087v1', date: '2026-11-26', kind: 'AI-written exposition', read: 'yes', readOn: '2026-12-03' },
  ADR: { title: 'Jimmie Adriazola (Arizona State): a reconstruction of the argument (repository README)', note: 'Drafted by Claude under the author’s direction. The README says several internal proof packages are still under audit and that it cannot guarantee correctness. Only the README was read; it is undated, so the date shown is the day it was read.', url: 'https://github.com/jimjamzola/RH-Alpoge-Reconstruction', date: '2026-12-03', kind: 'AI-assisted exposition', read: 'yes', readOn: '2026-12-03' },
});

export const RH_STATUS = deepFreeze({
  asOf: '2026-12-03',
  latestNews: '2026-11-30',
  headline: 'Checked by machines. Not yet explained by people.',
  summary: [
    'A Lean proof of the Riemann Hypothesis, and of the generalized hypothesis for all Dirichlet L-functions, was released on 20 November 2026 by Levent Alpöge of Anthropic, working with Claude.',
    'Independent people have compiled it and run it through several independent proof checkers. On 21 November the Lean FRO and the Mathlib Initiative certified the statement and proof of the Riemann Hypothesis (Mathlib’s definition). The Dirichlet L-function theorems are covered by the independent checks (compile, kernels, statement comparison of all five theorems), not, as far as reports say, by that statement.',
    'There is no refereed, human-written proof. The strategy is known only from third-party readings of the Lean code, most of them drafted with AI help.',
    'It is not "accepted" in the traditional sense: no journal publication, and the Clay prize rules are reported not to have been met.',
  ],
  scope: {
    covers: T`RH for $\zeta$, and GRH for Dirichlet $L$-functions: every modulus, every character.`,
    doesNotCover: 'Dedekind zeta functions, Hecke L-functions, general automorphic L-functions. The author is reported to expect the method to extend with more time; that is a hope, not a result.',
    certified: 'The joint statement of 21 November is reported to certify Mathlib’s Riemann Hypothesis only. The theorems for Dirichlet L-functions rest on the independent compile, kernel and statement-comparison checks.',
    sources: ['TNW2', 'LDS', 'SW', 'NAS', 'OC2'],
  },

  // What machines have verified.
  machine: [
    { id: 'statement', claim: "The theorem proved is Mathlib's own definition of the Riemann Hypothesis, not one written for this proof.", detail: 'Comparison tools confirm the proof does not redefine the statement. Five headline theorems: RH in Mathlib’s form, zeros of ζ on the line, and three forms of the result for Dirichlet L-functions.', when: '2026-11-20 to 2026-11-25', who: 'Sutherland; the Lean community; others', basis: 'secondary', sources: ['WP', 'TNW2', 'NAS', 'RHS'] },
    { id: 'compile', claim: 'The original archive (175,187 Lean modules, about 17 million lines) compiles with no errors.', detail: 'First independent compile by Andrew Sutherland (MIT) on 20 November; then by others. Rebuilds on separate machines produce the same proof export.', when: '2026-11-20', who: 'Sutherland; DeDeo; Rubinstein; Arledge; others', basis: 'secondary', sources: ['TNW1', 'TNW2', 'LDS', 'NAS', 'RHS'] },
    { id: 'axioms', claim: "Only Lean's three standard axioms are used: propext, Classical.choice, Quot.sound.", detail: 'The archive declares no axioms of its own.', when: '2026-11-20', who: 'Sutherland; Naskręcki’s reading project', basis: 'secondary', sources: ['NAS', 'RHS'] },
    { id: 'kernels', claim: 'Several independent proof checkers accept the proof.', detail: 'Lean’s own kernel replay (all 175,187 modules), the independent Rust kernel nanoda (about 1.48 million declarations), lean4lean, and the checkers con-leche and con-ron, which come with a formal proof of their own soundness.', when: '2026-11-20 to 2026-11-25', who: 'Sutherland; Rubinstein; Arledge; Teżewski', basis: 'secondary', sources: ['TNW2', 'LDS', 'NAS', 'RHS'] },
    { id: 'comparator', claim: 'The end-to-end comparator run on the original proof export passed.', detail: 'Statement, axiom and kernel checks. It was still pending on 21 November and is reported as passed on 25 November.', when: '2026-11-25', who: 'Sutherland', basis: 'secondary', sources: ['TNW1', 'RHS'] },
    { id: 'certified', claim: 'The Lean FRO and the Mathlib Initiative issued a joint statement certifying the statement and the proof of the Riemann Hypothesis (Mathlib’s definition).', detail: 'Reported with a direct quotation by The Next Web. A second report lists the four checks behind it and notes that the statement does not mention the generalized hypothesis: the Dirichlet L-function theorems are covered by the independent checks above, not, as far as reports say, by this statement. We could not open the statement itself.', when: '2026-11-21', who: 'Lean FRO; Mathlib Initiative', basis: 'secondary', sources: ['TNW2', 'OC2', 'WP', 'RHS'] },
    { id: 'short', claim: 'Two shorter Lean versions by Luke Sernau (about 300,000 and 76,000 lines) also pass.', detail: 'Released 25 November; Sutherland confirmed both on 26 November. In the 300,000-line version about 177,000 lines are a library of known results and about 122,000 are the new argument. One run of the longer version stopped at a memory limit with no verdict; other runs passed.', when: '2026-11-25 to 2026-11-27', who: 'Sernau; Sutherland; Rubinstein; Sonoda; Molnár', basis: 'secondary', sources: ['WP', 'RHS'] },
    { id: 'cross', claim: 'Cross-checks on the meaning of the statement passed.', detail: 'A Lean equivalence between RH and Schoenfeld’s explicit prime-counting bound was accepted (reported 27 November). Statements like these only mention primes, exp and log.', when: '2026-11-27', who: 'Sutherland', basis: 'secondary', sources: ['RHS'] },
  ],

  // What people have checked or understood.
  human: [
    { id: 'statement-meaning', claim: 'People checked that the statement is right.', detail: 'Mathlib’s definition of the Riemann Hypothesis was written and reviewed by Lean and number-theory experts before this proof existed. It is short. This is the one place where human judgement carries the weight.', basis: 'secondary', sources: ['TNW2', 'WP'] },
    { id: 'front-end', claim: 'The analytic front end (steps 1 to 3) is classical in style and has been written out by several people.', detail: 'Written out in third-party guides. Those guides are mostly AI-assisted or AI-written and say they are not refereed. The fullest one for the zeta case, hosted by Rubinstein, credits three AI models on its title page.', basis: 'exposition', sources: ['NASG', 'ZH', 'SLJ', 'RUBZ', 'ETO', 'ADR', 'RHG'] },
    { id: 'numbers', claim: 'Every number on this map was recomputed for this site.', detail: 'tools/check-rh.mjs computes ζ two independent ways in double precision and agrees with mpmath (rh/compute-output.txt).', basis: 'own', sources: [] },
  ],

  // What has not happened yet.
  notYet: [
    { id: 'paper', claim: 'No refereed paper, and no complete human-written proof.', detail: 'The author’s only write-up is the four-page note. He is reported to say he has not mastered all the mathematics involved and intends to understand it, simplify it and write it up.', sources: ['RHS', 'TNW1', 'TC', 'WP'] },
    { id: 'core', claim: 'The arithmetic core (step 4) has not been explained in a checked human account.', detail: 'Community outlines exist; the tracker reports that one leaves several steps unproven and another is conditional on estimates not yet established. The fullest account of the zeta case says its main estimate is not proved there and takes a list of inputs from Lean on trust.', sources: ['RHS', 'RHG', 'WP', 'RUBZ'] },
    { id: 'clay', claim: 'The Clay Millennium Prize rules have not been met.', detail: 'Reported from an interview with Clay’s president on 30 November: publication, a two-year wait and general acceptance are required, a Lean certificate alone is not enough, and credit for AI-assisted work is undecided.', sources: ['RHS'] },
  ],

  caveats: [
    { id: 'verified-not-understood', text: 'Verified is not understood. The kernel says the theorem follows from the axioms. It does not say why.' },
    { id: 'names', text: 'Names of files and definitions inside the proof are not checked for meaning. Some readers have reported odd-looking intermediate definitions; we could not trace these reports to a source we could open. Such a thing cannot make the final theorem false, but it is why descriptions inferred from names cannot be fully trusted.' },
    { id: 'reconstruction', text: 'Every description of the strategy is a third-party reading of the code, mostly AI-drafted, and each author says it is unverified. They agree on the overall shape, which this site groups into four steps (the sources use 8 to 20), and disagree on details: the exact smoothing weight, the constants, and the main term (one says it is computed, one says it cancels, and a third writes it out explicitly but rests the match on inputs quoted from Lean).' },
    { id: 'mathlib', text: 'The remaining risk in the statement is that Mathlib’s definitions of ζ and its dependencies must mean what mathematicians mean. The cross-checks against elementary equivalent statements reduce that risk.' },
    { id: 'checker', text: 'A bug in one checker is covered by the others: several independent kernels, two with soundness proofs. Checks that share one kernel count as one witness.' },
    { id: 'pages', text: 'Early reports of a "250,000 page" human-readable draft: the author later said this was a joke. It is not a page count.' },
    { id: 'credit', text: 'How the work divides between the author and the model is not documented. One report says the model did not work autonomously and was guided throughout.' },
    { id: 'dates', text: 'Reports disagree on small points, for example how the night the result was reached relates to the date of Anthropic’s stock listing. Only dates that several sources agree on are used here.' },
    { id: 'primaries', text: 'We could not open the author’s note, the MIT verification record, the Lean statement, Tao’s post or Quanta’s articles from the build environment. What is said about them here comes from pages that quote or summarize them.' },
    { id: 'stale', text: 'This page was last checked on 3 December 2026; the latest news it reflects is dated 30 November.' },
  ],

  timeline: [
    { date: '2026-10-06', text: 'Start of the work, according to a timeline in the author’s note.', sources: ['TNW1', 'WP', 'LDS'] },
    { date: '2026-11-16', text: 'The proof is finished, in the early hours, according to the note’s timeline.', sources: ['WP', 'LDS'] },
    { date: '2026-11-20', text: 'Alpöge posts a four-page note and the Lean archive. Sutherland (MIT) compiles it independently the same day.', sources: ['TNW1', 'TC', 'LDS'] },
    { date: '2026-11-21', text: 'Joint statement from the Lean FRO and the Mathlib Initiative. Rubinstein (Waterloo) publishes an independent check.', sources: ['TNW2', 'WP'] },
    { date: '2026-11-23', text: 'Alpöge says the "250,000 pages" remark was a joke.', sources: ['WP'] },
    { date: '2026-11-25', text: 'Sernau releases two much shorter Lean versions. The full comparator run on the original archive passes.', sources: ['WP', 'RHS'] },
    { date: '2026-11-26', text: 'Sutherland confirms both shorter versions.', sources: ['WP', 'RHS'] },
    { date: '2026-11-28', text: 'A kernel-replay failure on the community repository’s main branch is fixed. The original archive and the shorter versions were not affected.', sources: ['RHS'] },
    { date: '2026-11-30', text: 'Clay’s president is reported to say the institute will follow its existing rules (one tracker’s account of an interview; no formal Clay decision has been published).', sources: ['RHS'] },
  ],

  // Expert reactions, paraphrased. All second-hand (from the news reports and the encyclopedia article we read).
  reactions: [
    { who: 'Andrew Sutherland (MIT)', gist: 'After compiling the proof: the chance of anything being wrong with the verification is approximately zero.', sources: ['TNW1'] },
    { who: 'James Maynard (Oxford)', gist: 'Nearly certain the result holds; a historic milestone if so. Also reported: he expects human understanding of the proof is not far off.', sources: ['TNW1', 'WP'] },
    { who: 'Martin Bridson (president, Clay Mathematics Institute)', gist: 'An announcement of historic significance; expects that understanding it will take time.', sources: ['WP'] },
    { who: 'Terence Tao (UCLA)', gist: 'A first read suggests it uses the full strength of modern number theory; digesting it will take time.', sources: ['TNW1', 'WP'] },
    { who: 'Kevin Buzzard (Imperial)', gist: 'Nobody yet knows why the theorem is true; expects people to understand the core in time.', sources: ['AJ', 'RHS'] },
    { who: 'Maksym Radziwiłł (NYU)', gist: 'Accepts the logic of a formal check, but the proof does not answer "why".', sources: ['LDS'] },
    { who: 'Brian Conrad (Stanford)', gist: 'Objected strongly to releasing a proof its author does not fully understand.', sources: ['TNW1'] },
    { who: 'Andrew Granville', gist: 'Criticized the clarity of what was released.', sources: ['RHS', 'WP'] },
    { who: 'Frank Calegari (Chicago)', gist: 'Blog post of 23 November, cited by the encyclopedia article for the view that assigning credit is premature. Not read here.', sources: ['WP'] },
    { who: 'Abhishek Saha', gist: 'Reported to say Alpöge deserves the credit for the proof.', sources: ['WP'] },
    { who: 'Peter Sarnak', gist: 'A success for people working with AI; concerned about companies owning theorems.', sources: ['WP'] },
    { who: 'Association for Human Mathematics', gist: 'Objects that no person can take responsibility for, or claim to understand, such a document.', sources: ['TNW2'] },
  ],

  // What a MAT 412 student can and cannot follow.
  followTable: [
    { layer: 'What RH and GRH say; why zeros control primes', follow: 'yes', note: 'Chapters 4 to 6 tools plus the Euler product.' },
    { layer: 'Step 1, reflection', follow: 'yes', note: 'Once the functional equation is taken as given.' },
    { layer: 'Step 2, the statistic and its transform', follow: 'mostly', note: 'An antiderivative, modulus first, and residues (Chapter 8; see the rung "Laurent series and residues").' },
    { layer: 'Step 3, the localized Landau theorem', follow: 'mostly', note: 'Taylor coefficients, Cauchy’s inequalities, nearest bad point.' },
    { layer: 'Step 4, why the bound holds', follow: 'no', note: 'Research-level arithmetic geometry. Only the balance x/m + m is within reach.' },
    { layer: 'What Lean verification means', follow: 'yes', note: 'It is type checking. A CS student has a head start.' },
  ],
});
