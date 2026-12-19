// js/stations/t2-home.js — the Test 2 home: "Every Sum Is a Walk" (ARCHITECTURE 4.4).
// Order (critic r1, P0-1): hero (title, the night-before button, the walk) · the night-before plan as a checklist ·
// four lines · what kind of problem is it? (finder + the nine categories, collapsed) · the map · integral chooser · tools.
// Text renders first; the walk widget is loaded after the first paint.
import { h, sv, rich, richEl, titleEl, refChip, safe, prefersReduced } from '../core/rich.js';
import { chipLink, homeStyle, homeHeader, finderPanel, linesList, mapPanel, storyNodes, dotsFor, guideUnder, toolCards, moreLinks, heroGrid, heroPicture, planChecklist, splitMinutes, jumpLink } from '../core/homekit.js';
import { get, problems, routeOf, SPINE } from '../data/index.js';
import { focusStations, T2_PLACES, T2_TOOLS } from '../data/focus.js';
import { stationById } from '../registry.js';

export const PART_LABELS_T2 = { VI: 'Walks that settle (Ch 4)', VII: 'The address trade (Ch 5)', VIII: 'Walks along paths (6.1, 6.2)', IX: 'Loops and singular points (6.3 to 6.6)', X: 'The toolkit' };

// The professor's nine review categories -> the procedure(s) and place(s) that answer them. The "what to do" text is
// the guide's table (g-plan), so the site and the Google Doc say the same thing.
export const CATEGORIES = [
  { key: 'cauchys theorem', cat: 'Cauchy’s Theorem', procs: ['loop-integral'], places: ['goursat'] },
  { key: 'fundamental theorem of calculus', cat: 'Fundamental Theorem of Calculus', procs: ['ftc-integral'], places: ['ftc'] },
  { key: 'cauchys integral formula', cat: 'Cauchy’s Integral Formula', procs: ['apply-cif'], places: ['cif'] },
  { key: 'complex sequences', cat: 'Complex Sequences', procs: ['seq-limit'], places: ['sequences'] },
  { key: 'complex series', cat: 'Complex Series', procs: ['series-test'], places: ['series'] },
  { key: 'power series', cat: 'Power Series', procs: ['radius', 'series-for-reciprocal'], places: ['disk'] },
  { key: 'exponential & logarithm', cat: 'Complex Exponential & Logarithm', procs: ['exp-cartesian', 'solve-exp', 'compute-log'], places: ['exp', 'log'] },
  { key: 'complex mappings', cat: 'Complex Mappings', procs: ['exp-image', 'log-image'], places: ['exp', 'log'] },
  { key: 'proofs', cat: 'Proofs', procs: [], places: [], route: 'proofs' },
];
const catKey = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/\$/g, '').trim();

// The integral chooser as a tree. Each leaf names the procedure and the place. The same decisions, as sentences, are
// the guide's "integral chooser" list, which is shown under the tree.
export const CHOOSER = {
  q: 'What does the integral look like?',
  kids: [
    { a: 'A closed path: start = end', q: 'Where are the singular points of the integrand?', kids: [
      { a: 'None inside the loop', out: '$0$, with one sentence: Cauchy-Goursat.', proc: 'loop-integral', place: 'goursat', tone: 'ok' },
      { a: 'One singular point $z_0$ inside, under $(z - z_0)^{n+1}$', out: '$\\dfrac{2\\pi i}{n!}\\,f^{(n)}(z_0)$: Cauchy’s formula.', proc: 'apply-cif', place: 'cif', tone: 'bad' },
      { a: 'The integrand is analytic nowhere, such as $\\bar z$', out: 'Parameterize: $\\int_a^b f(z(t))\\,z\'(t)\\,dt$.', proc: 'contour-param', place: 'contour', tone: 'input' },
    ] },
    { a: 'An open path: start ≠ end', q: 'Is the integrand analytic, with an antiderivative you can see?', kids: [
      { a: 'Yes', out: '$F(\\text{end}) - F(\\text{start})$. Ignore the shape of the path.', proc: 'ftc-integral', place: 'ftc', tone: 'ok' },
      { a: 'No', out: 'Parameterize: $\\int_a^b f(z(t))\\,z\'(t)\\,dt$.', proc: 'contour-param', place: 'contour', tone: 'input' },
    ] },
    { a: '“Show that $|\\int| \\le$ a number”', out: 'ML: bound $|f| \\le M$ on the path, find the length $L$, multiply.', proc: 'ml-estimate', place: 'ml', tone: 'warn' },
    { a: 'Just $\\int_a^b f(t)\\,dt$ with real $t$', out: 'Split into Re and Im and integrate each; $i$ is a constant.', proc: 'integrate-t', place: 'tintegral', tone: 'cart' },
  ],
};

const CSS = `
.t2h-cats { margin: var(--space-3) 0 0; padding: 0; list-style: none; border: 1px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
.t2h-cats-title { margin: var(--space-4) 0 0; font-size: 1rem; }
.t2h-cat { border-top: 1px solid var(--border); background: var(--surface); }
.t2h-cat:first-child { border-top: 0; }
.t2h-cat > details > summary { display: grid; grid-template-columns: 0.6rem minmax(0, 1fr) auto 1rem; gap: var(--space-2); align-items: center; min-height: var(--tap); padding: 0.35rem var(--space-3) 0.35rem var(--space-2); cursor: pointer; list-style: none; border-radius: 0; }
.t2h-cat > details > summary::-webkit-details-marker { display: none; }
.t2h-cat-mark { width: 0.6rem; height: 0.6rem; border-radius: 2px; background: var(--tone, var(--border-strong)); }
.t2h-cat-name { font-weight: 700; }
.t2h-cat-count { color: var(--text-muted); font-size: 0.84rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
.t2h-cat-chev { width: 0.5rem; height: 0.5rem; border-right: 2px solid var(--text-muted); border-bottom: 2px solid var(--text-muted); transform: rotate(45deg); justify-self: center; margin-top: -0.2rem; }
.t2h-cat > details[open] .t2h-cat-chev { transform: rotate(225deg); margin-top: 0.2rem; }
.t2h-cat > details[open] > summary { background: var(--surface-2); }
.t2h-cat-body { padding: var(--space-2) var(--space-3) var(--space-3) calc(0.6rem + 2 * var(--space-2)); display: grid; gap: var(--space-2); }
.t2h-cat-body p { margin: 0; }
.t2h-cat-body .chips .chip, .t2h-leaf .chip { min-height: 2.1rem; font-size: 0.86rem; padding: 0 0.65rem; }
.t2h-cat-body .ref-chip { min-height: 2.1rem; }
.t2h-cat-rev { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-2); align-items: center; }
.t2h-cat-rev .problem-chip { min-width: 2.6rem; justify-content: center; }
@media (min-width: 64rem) { .t2h-cats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; } .t2h-cat { border-top: 0; border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); } }
.t2h-tree, .t2h-tree ul { margin: 0; padding: 0; list-style: none; }
.t2h-tree { display: grid; gap: var(--space-2); }
.t2h-q { margin: 0 0 var(--space-2); font-family: var(--font-display); font-size: 1.1rem; font-weight: 700; }
.t2h-branch { position: relative; margin-left: 0.6rem; padding: 0 0 0 1.1rem; border-left: 2px solid var(--border-strong); }
.t2h-branch::before { content: ""; position: absolute; left: 0; top: 1.05rem; width: 0.8rem; border-top: 2px solid var(--border-strong); }
.t2h-branch:last-child { border-left-color: transparent; }
.t2h-branch:last-child::after { content: ""; position: absolute; left: -2px; top: 0; height: 1.05rem; border-left: 2px solid var(--border-strong); }
.t2h-a { display: inline-block; margin: 0.35rem 0; padding: 0.25rem 0.7rem; border: 1.5px solid var(--border-strong); border-radius: 999px; background: var(--surface-2); font-weight: 600; }
.t2h-sub { margin: 0.2rem 0 0.5rem; }
.t2h-sub > .t2h-q { font-size: 1rem; margin: 0.2rem 0; }
.t2h-leaf { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; margin: 0 0 var(--space-2); padding: var(--space-2) var(--space-3); border-left: 4px solid var(--tone, var(--accent)); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; background: var(--surface-2); }
.t2h-leaf[data-tone="ok"] { --tone: var(--ok); }
.t2h-leaf[data-tone="bad"] { --tone: var(--bad); }
.t2h-leaf[data-tone="input"] { --tone: var(--input); }
.t2h-leaf[data-tone="warn"] { --tone: var(--warn); }
.t2h-leaf[data-tone="cart"] { --tone: var(--cart); }
.t2h-leaf .t2h-out { flex: 1 1 14rem; min-width: 0; font-weight: 600; }
`;

export function chooserTree(ctx, node, idp = 'chooser') {
  const ul = h('ul', { class: 't2h-tree' });
  node.kids.forEach((k, i) => {
    const li = h('li', { class: 't2h-branch' }, richEl('span', { class: 't2h-a' }, k.a));
    if (k.kids) {
      li.append(h('div', { class: 't2h-sub' }, richEl('p', { class: 't2h-q' }, k.q), chooserTree(ctx, k, `${idp}-${i + 1}`)));
    } else {
      const leaf = h('div', { class: 't2h-leaf', 'data-tone': k.tone || null }, richEl('span', { class: 't2h-out' }, k.out));
      const proc = get('proc', k.proc);
      if (proc) leaf.append(chipLink({ class: 'chip', id: `${idp}-${i + 1}-proc`, href: ctx.href(routeOf('proc', proc.id)) }, `Procedure: ${proc.name}`));
      const st = stationById(k.place);
      const pl = get('place', k.place);
      if (st) leaf.append(chipLink({ class: 'chip', id: `${idp}-${i + 1}-place`, href: ctx.href(st.id) }, pl && pl.short ? pl.short : st.title));
      li.append(leaf);
    }
    ul.append(li);
  });
  return ul;
}

export function mount(el, ctx) {
  const off = [homeStyle('t2-home', CSS)];
  const focus = ctx.focusInfo || {};
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token).toUpperCase() : null;

  // ---- 1 hero: title, one sentence, the night-before button, the walk
  const cta = h('div', { class: 'hk-cta' },
    jumpLink(ctx, 'home-plan', 'Night before: the 2-hour plan', { class: 'btn btn-primary', id: 'home-night' }),
    h('a', { class: 'btn', id: 'home-open-sheet', href: ctx.href('guide-g-night'), title: 'Answer key, what to state, the tricks, the proof formats and the traps, on one sheet' }, 'Night-before sheet'),
    h('a', { class: 'btn', id: 'home-open-bank', href: ctx.href('bank') }, 'The professor’s 23'));
  const head = homeHeader(ctx, { title: focus.title || 'Every Sum Is a Walk',
    tagline: 'Chapters 4 to 6 add up small complex steps and ask where the walk ends. A series is a walk of terms; an integral is a walk of steps $f(z)\\,\\Delta z$.' });
  head.append(cta);
  const HERO = [
    { id: 'geometric', label: 'A series: Σ zⁿ', say: 'Each term is one arrow. Drag z: inside the unit circle the arrows shrink and the walk settles.' },
    { id: 'one-over-z', label: 'A loop: ∮ dz/z', say: 'Each step of the circle, turned and stretched by 1/z, points straight up. The walk climbs to 2πi.' },
    { id: 'z-dz', label: 'A loop: ∮ z dz', say: 'No singular point inside, so the walk curls round and comes home: 0.' },
  ];
  const pic = heroPicture(ctx, { id: 'home-walk', title: 'The walk: arrows tip to tail. Where it ends is the sum.', presets: HERO,
    load: () => Promise.all([import('../viz/walk.js'), import('../viz/kit.js')]).then(([m, kit]) => ({ mount: (host, o) => { const offViz = m.mount(host, o); kit.tidyViz(host); return offViz; } })) });
  off.push(pic.destroy);

  // ---- 2 the night-before plan, as a checklist (same six steps as the guide's g-plan)
  const planBlocks = guideUnder('g-plan', 'A night-before plan');
  const stepsData = ((planBlocks.find((b) => b.t === 'steps') || {}).items || []).map(splitMinutes);
  const FALLBACK = [{ text: 'Read the four lines out loud.', minutes: 5 }, { text: 'Read the 16 tricks: cue, then move.', minutes: 15 }, { text: 'Do the professor’s 23 review problems in his order.', minutes: 60 }, { text: 'Write the five proof formats from memory.', minutes: 20 }, { text: 'Reread the traps.', minutes: 10 }, { text: 'Morning of the test: the four lines, the quadrant table, the integral chooser.', minutes: 10 }];
  const link = (route, label, id) => h('a', { href: ctx.href(route), id: id || null }, label);
  const procLink = (pid, label) => { const pr = get('proc', pid); return pr ? link(routeOf('proc', pid), label || pr.name) : null; };
  const linksFor = [
    () => [jumpLink(ctx, 'home-spine', 'The four lines ↓', { id: 'home-plan-to-lines' })],
    () => [link('tricks', 'The 16 tricks →')],
    () => [link('bank', 'The professor’s 23 →')],
    () => [link('proofs', 'Proof Practice →')],
    () => [procLink('compute-log', 'Log'), procLink('read-gamma', 'Reading γ(t)'), procLink('apply-cif', 'Cauchy’s formula')].filter(Boolean),
    () => [procLink('compute-log', 'The quadrant table'), jumpLink(ctx, 'home-chooser', 'The integral chooser ↓')].filter(Boolean),
  ];
  // The guide says "Compare with Part D"; on the site Part D is the Proof Practice station.
  const siteWords = (t) => String(t).replace(/Compare with Part [A-F]\./, 'Compare with Proof Practice.').replace('the four lines above', 'the four lines');
  const steps = (stepsData.length ? stepsData : FALLBACK).map((st, i) => ({ text: siteWords(st.text), minutes: st.minutes, links: linksFor[i] ? safe(linksFor[i], []) : [] }));
  const plan = planChecklist(ctx, { id: 'home-plan', title: 'Night before: the 2-hour plan', steps, storeKey: 'plan:t2' });

  el.append(heroGrid({ id: 'home-hero', head, picture: pic.el, plan }));

  // ---- 3 four lines
  const epigraph = h('div', { class: 'hk-epigraph', id: 'home-spine-line' },
    h('p', null, 'Every sum is a ', h('span', { class: 'tone-input' }, 'walk'), '.'),
    h('p', null, h('span', { class: 'tone-cart' }, 'e'), h('sup', { class: 'prose-sup tone-cart' }, 'z'), ' trades the ', h('span', { class: 'tone-cart' }, 'Cartesian'), ' address for the ', h('span', { class: 'tone-polar' }, 'polar'), ' one.'),
    h('p', null, 'Singular points decide.'));
  el.append(h('section', { class: 'panel', id: 'home-spine', tabindex: '-1', 'aria-labelledby': 'home-spine-title' },
    h('h2', { id: 'home-spine-title' }, 'The whole test in four lines'), epigraph, linesList(ctx, SPINE, { id: 'home-spine', maxChips: 3 })));

  // ---- 4 what kind of problem is it? finder, then the professor's nine categories (one row each, tap to open)
  const rows = safe(() => (guideUnder('g-plan', 'What kind of problem')[0] || {}).rows, []) || [];
  const review = safe(() => problems({ focus: 't2', sourceKind: 'review' }), []);
  const cats = h('ul', { class: 't2h-cats', id: 'home-cats' });
  CATEGORIES.forEach((c, i) => {
    const row = rows.find((r) => catKey(r[0]).includes(c.key) || c.key.includes(catKey(r[0])));
    const mine = review.filter((p) => (p.source || {}).cat === c.cat);
    const body = h('div', { class: 't2h-cat-body' }, row ? richEl('p', null, row[1]) : null);
    const chips = h('div', { class: 'chips' });
    for (const pid of c.procs) { const chip = refChip(`proc:${pid}`, ctx, { kindLabel: 'do' }); if (chip) chips.append(chip); }
    if (c.route) chips.append(h('a', { class: 'chip', href: ctx.href(c.route) }, 'Proof practice: the formats'));
    if (chips.childNodes.length) body.append(chips);
    if (mine.length) {
      const nums = h('div', { class: 't2h-cat-rev', 'aria-label': 'Review problems in this category' }, h('span', { class: 't2h-cat-count' }, 'Review'));
      for (const p of mine) nums.append(h('a', { class: 'chip problem-chip', href: ctx.href(routeOf('problem', p.id)), title: `Professor review: ${c.cat} #${p.source.n}` }, `#${p.source.n}`));
      body.append(nums);
    }
    const det = h('details', { id: `home-cat-${i + 1}-details` },
      h('summary', { id: `home-cat-${i + 1}-toggle` }, h('span', { class: 't2h-cat-mark', 'aria-hidden': 'true' }), h('span', { class: 't2h-cat-name' }, c.cat.replace(/^Complex /, '')),
        h('span', { class: 't2h-cat-count' }, mine.length ? `${mine.length} review` : ''), h('span', { class: 't2h-cat-chev', 'aria-hidden': 'true' })), body);
    cats.append(h('li', { class: 't2h-cat', id: `home-cat-${i + 1}`, 'data-thread': ['T6', 'T6', 'T6', 'T4', 'T4', 'T4', 'T5', 'T5', 'T4'][i] }, det));
  });
  const catBox = h('div', null, h('h3', { class: 't2h-cats-title', id: 'home-cats-title' }, 'Or pick the professor’s category'), cats);
  el.append(finderPanel(ctx, { id: 'home-finder', title: 'What kind of problem is it?', label: 'Type a word from the question',
    hint: 'Searches the problems, tricks, procedures, proof types and places.', tries: ['radius', 'Log', 'closed', 'bounded', 'ML'], extra: catBox }));

  // ---- 5 the map
  const order = focusStations('t2').filter((id) => id !== 'home');
  const dotsOf = dotsFor('t2');
  // The six tools belong to no thread: they sit on the shelf after Liouville with no line through them.
  const nodes = storyNodes(order, { dotsOf, numOf: (st, n) => String(n) }).map((n) => (T2_TOOLS.includes(n.id) ? { ...n, threads: [] } : n));
  const map = mapPanel(ctx, { id: 'home-map', title: 'The map', label: 'The Test 2 map: twelve places and six tools',
    intro: 'Twelve places in story order, then the six tools. Three threads run through the places. A dot is a problem that lives there; it fills when you tick it.',
    nodes, threads: ctx.threads || [], parts: PART_LABELS_T2, cols: 6, lit: token,
    kindOf: (id) => (T2_TOOLS.includes(id) ? 'tool' : 'place') });
  off.push(map.destroy);
  el.append(map.el);

  // ---- 6 the integral chooser
  el.append(h('section', { class: 'panel', id: 'home-chooser', tabindex: '-1', 'aria-labelledby': 'home-chooser-title' },
    h('h2', { id: 'home-chooser-title' }, 'The integral chooser'),
    h('p', { class: 't2h-q', id: 'home-chooser-q' }, CHOOSER.q), chooserTree(ctx, CHOOSER, 'home-chooser')));

  // ---- 7 tools
  el.append(h('section', { class: 'panel', id: 'home-tools-panel', 'aria-labelledby': 'home-tools-title' },
    h('h2', { id: 'home-tools-title' }, 'The six tools'), toolCards(ctx, T2_TOOLS, { id: 'home-tools' })));

  // ---- 8 links
  const switchTo = (fid, label) => h('a', { class: 'station-link', href: `#${fid}/home`, id: `home-to-${fid}` }, label);
  const links = moreLinks(ctx, [{ route: T2_PLACES[0], label: (stationById(T2_PLACES[0]) || {}).title || 'Sequences', dir: 'next' }, { route: 'bank', label: 'The Problem Bank', dir: 'next' }]);
  links.append(switchTo('all', 'Whole class: the Final map'), switchTo('t1', 'Test 1: One Point, Two Addresses'));
  el.append(links);

  void sv; void rich; void prefersReduced; void titleEl; void chipLink;
  return () => { for (const f of off.splice(0)) safe(f); };
}
