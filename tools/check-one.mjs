// tools/check-one.mjs — checks the One Map's data (js/one/items.js) and what its nodes show (js/map/content.js).
// No browser needed.   node tools/check-one.mjs [--quiet]
import { buildOne, LAYERS, ALL_LAYER, PROJECTIONS, SORT_STOPS, SHOW_STOPS, showStopOf, linksOf, spreadPack, treeOf, pathOf, inFocusItem, encodeToken, decodeToken, idOf } from '../js/one/items.js';
import { oneContent, onePathContent } from '../js/map/content.js';
import { sizedPack } from '../js/map/pack.js';
import { sliderStep } from '../js/map/controls.js';
import { CONCEPTS, TRICKS, PROCEDURES, list, validate } from '../js/data/index.js';
import { NODES } from '../js/data/algebra/index.js';
import { MOMENTS } from '../js/data/moments.js';
import { MORPHS } from '../js/morph/index.js';
import { ALL_STATIONS } from '../js/registry.js';
import { focusStations, FOCUS_IDS } from '../js/data/focus.js';

const quiet = process.argv.includes('--quiet');
let n = 0;
const fails = [];
const ok = (cond, msg) => { n++; if (!cond) fails.push(msg); if (!quiet || !cond) console.log(`  ${cond ? 'ok' : 'FAIL'}  ${msg}`); };
const note = (msg) => { if (!quiet) console.log(`  note  ${msg}`); };
const count = (arr, f) => { const o = {}; for (const x of arr) { const k = f(x); o[k] = (o[k] || 0) + 1; } return o; };
const show = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ');

ok(validate().errors.length === 0, 'the course data itself is valid');
const one = buildOne();
const again = buildOne();

// ---- items
{
  const ids = one.items.map((it) => it.id);
  ok(new Set(ids).size === ids.length, `every item id is unique (${ids.length} items)`);
  ok(ids.every((id) => /^[ctpfqa]-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)), 'every item id is a kind letter, a dash and a kebab id (safe in an address)');
  ok(ids.join('|') === again.items.map((it) => it.id).join('|'), 'ids and their order are the same on a second build');
  ok(one.items.every((it) => one.byId.get(it.id) === it), 'byId finds every item');
  ok(one.items.every((it) => LAYERS.some((L) => L.id === it.layer)), 'every item is in one of the four layers');
  ok(one.items.every((it) => String(it.title || '').trim().length > 0), 'every item has a title');
  const has = (kind, rows) => rows.every((r) => one.byId.has(idOf(kind, r.id)));
  ok(has('concept', CONCEPTS), `every concept is an item (${CONCEPTS.length})`);
  ok(has('trick', TRICKS) && has('proc', PROCEDURES) && has('proof', list('proof', 'all')), `every trick, procedure and proof format is an item (${TRICKS.length}, ${PROCEDURES.length}, ${list('proof', 'all').length})`);
  ok(has('problem', list('problem', 'all')), `every problem of the bank is an item (${list('problem', 'all').length})`);
  ok(has('form', NODES), `every algebra form is an item (${NODES.length})`);
  ok(one.items.length === CONCEPTS.length + TRICKS.length + PROCEDURES.length + list('proof', 'all').length + list('problem', 'all').length + NODES.length, 'and nothing else is');
  ok(one.items.filter((it) => it.kind === 'problem').every((it) => it.row.source && it.row.source.kind), 'every problem keeps its source');
  note(`items by kind: ${show(count(one.items, (it) => it.kind))}`);
  note(`items by layer: ${show(count(one.items, (it) => it.layer))}`);
  note('the Riemann Hypothesis rows are not on the map: they are a separate, experimental set of tables');
}

// ---- relations
{
  ok(one.relations.every((r) => one.byId.has(r.from) && one.byId.has(r.to)), `every relation joins two items (${one.relations.length} relations)`);
  ok(one.relations.every((r) => r.from !== r.to), 'no relation joins an item to itself');
  const keys = one.relations.map((r) => [r.from, r.to].sort().join('>'));
  ok(new Set(keys).size === keys.length, 'no two relations join the same pair');
  ok(one.relations.every((r) => ['needs', 'uses', 'example', 'form', 'op'].includes(r.kind)), 'every relation has a known kind');
  ok(one.relations.filter((r) => r.kind === 'needs').every((r) => one.byId.get(r.from).kind === 'concept' && one.byId.get(r.to).kind === 'concept'), '"needs" joins concepts only');
  ok(one.relations.filter((r) => r.kind === 'op').every((r) => one.byId.get(r.from).kind === 'form' && one.byId.get(r.to).kind === 'form'), '"op" joins forms only');
  // A sample against the rows: what a problem lists is what it uses.
  let miss = 0;
  for (const p of list('problem', 'all')) for (const c of p.concepts || []) { const a = idOf('problem', p.id); const b = idOf('concept', c); if (one.byId.has(b) && !keys.includes([a, b].sort().join('>'))) miss++; }
  ok(miss === 0, 'every concept a problem lists is a relation of that problem');
  ok(one.items.every((it) => one.uses(it.id).every((r) => r.from === it.id) && one.usedBy(it.id).every((r) => r.to === it.id)), 'uses() and usedBy() give the relations of the item asked for');
  note(`relations by kind: ${show(count(one.relations, (r) => r.kind))}`);
  note(`relations between layers: ${one.relations.filter((r) => one.byId.get(r.from).layer !== one.byId.get(r.to).layer).length}; inside a layer: ${one.relations.filter((r) => one.byId.get(r.from).layer === one.byId.get(r.to).layer).length}`);
  const lonely = one.items.filter((it) => !one.uses(it.id).length && !one.usedBy(it.id).length);
  note(`items with no relation at all: ${lonely.length} (${show(count(lonely, (it) => it.kind))})`);
}

// ---- projections: every item exactly once, layered and flat, in every focus
for (const P of PROJECTIONS) {
  const groups = P.groups();
  ok(new Set(groups.map((g) => g.key)).size === groups.length, `${P.id}: group keys are unique`);
  ok(one.items.every((it) => groups.some((g) => g.key === P.key(it))), `${P.id}: every item has a group`);
  for (const flat of [false, true]) {
    const tree = treeOf(one, P.id, { focus: 'all', flat });
    const seen = tree.flatMap((T) => T.groups.flatMap((g) => g.items.map((it) => it.id)));
    ok(seen.length === one.items.length && new Set(seen).size === seen.length, `${P.id}, ${flat ? 'flat' : 'layered'}: holds every item exactly once (${tree.length} ${flat ? 'layer' : 'layers'}, ${tree.reduce((a, T) => a + T.groups.length, 0)} groups)`);
    ok(tree.every((T) => (flat ? T.layer === ALL_LAYER : T.groups.every((g) => g.items.every((it) => it.layer === T.layer.id)))), `${P.id}, ${flat ? 'flat' : 'layered'}: items sit in their own layer`);
  }
  const last = groups[groups.length - 1];
  const fallback = one.items.filter((it) => P.key(it) === last.key && /^Not |^No |^Other/.test(last.name));
  if (fallback.length) note(`${P.id}: ${fallback.length} items have no natural group and sit in "${last.name}" (${show(count(fallback, (it) => it.kind))})`);
}
for (const f of ['t1', 't2', 'all', 'rh']) {
  const want = one.items.filter((it) => inFocusItem(it, f)).length;
  const got = treeOf(one, 'topic', { focus: f }).reduce((a, T) => a + T.groups.reduce((x, g) => x + g.items.length, 0), 0);
  ok(want === got && got > 0, `focus ${f}: the tree holds exactly the items of that focus (${got})`);
}
{
  const t = treeOf(one, 'kind', { focus: 'all', layers: ['ideas', 'practice'] });
  ok(t.length === 2 && t.every((T) => ['ideas', 'practice'].includes(T.layer.id)), 'hiding layers leaves only the layers asked for');
}

// ---- what a node shows
const ctx = {
  byId: one.byId, uses: one.uses, usedBy: one.usedBy, shown: () => true, kindWord: (it) => it.kind, toneOf: () => 'var(--x)',
  crumbs: () => [], where: () => '', links: () => [{ text: 'page', href: '#x' }], hasMoment: (ref) => !!MOMENTS[ref],
  pathLen: (it) => { const p = pathOf(one, it.id); return p ? p.steps.length : 0; },
};
{
  let titled = 0; let moves = 0; let badMoves = 0; let tokens = 0; let badTokens = 0; let ladders = 0; let lvl0 = 0;
  for (const it of one.items) {
    const d = oneContent(it, ctx);
    if (String(d.title || '').trim() && d.id === it.id) titled++;
    const d0 = oneContent(it, ctx, 0);
    if (String(d0.title || '').trim() && !d0.blocks.length && !d0.players.length) lvl0++;
    for (const b of d.blocks) if (b.type === 'moves') for (const m of b.items) { moves++; const go = String(m.go || ''); if (!(one.byId.has(go) || (go.startsWith('path:') && pathOf(one, go.slice(5))))) badMoves++; }
    for (const t of d.tokens) { tokens++; if (!one.byId.has(t.from)) badTokens++; }
    if (d.players.some((p) => p.type === 'ladder')) ladders++;
  }
  ok(titled === one.items.length, `the content model gives a title for every item (${titled})`);
  ok(lvl0 === one.items.length, 'at level 0 it gives a name only');
  ok(badMoves === 0, `every move in an opened item leads to an item or starts a walk-through (${moves} moves)`);
  ok(badTokens === 0, `every travelling value comes from an item (${tokens})`);
  ok(ladders === list('problem', 'all').length, `every problem shows its step-by-step reveal (${ladders})`);
  const thm = one.byId.get('c-cauchy-goursat');
  const dt = thm ? oneContent(thm, ctx) : null;
  ok(!!dt && dt.blocks.some((b) => b.title === 'Problems that use it' && b.items.length > 0), 'a theorem lists the problems that use it (Cauchy-Goursat)');
  const pr = one.byId.get('q-rev-ct-1');
  const dp = pr ? oneContent(pr, ctx) : null;
  ok(!!dp && dp.blocks.some((b) => b.title === 'Ideas it uses') && dp.blocks.some((b) => b.title === 'Moves it uses'), 'a problem lists the ideas and moves it uses (review, Cauchy’s Theorem #1)');
}

// ---- walk-throughs
{
  let paths = 0; let steps = 0; let badAt = 0; let badRel = 0; let badRest = 0; let badAnim = 0; let badDesc = 0;
  const own = { algebra: 0, picture: 0, both: 0, neither: 0 };
  let lent = 0; let onOther = 0;
  for (const it of one.items) {
    const P = pathOf(one, it.id);
    if (!P) continue;
    paths++;
    P.steps.forEach((s, i) => {
      steps++;
      if (!one.byId.has(s.at)) badAt++;
      if (s.at !== it.id) { onOther++; const r = one.relations[s.rel]; if (!r || !((r.from === it.id && r.to === s.at) || (r.to === it.id && r.from === s.at))) badRel++; } else if (s.rel !== -1) badRel++;
      if (!s.rests.every((id) => one.byId.has(id))) badRest++;
      for (const m of [s.morph, s.lent.morph]) if (m && !MORPHS.some((x) => x.id === m.id)) badAnim++;
      for (const m of [s.moment, s.lent.moment]) if (m && !MOMENTS[m]) badAnim++;
      if (s.morph && s.moment) own.both++; else if (s.morph) own.algebra++; else if (s.moment) own.picture++; else { own.neither++; if (s.lent.morph || s.lent.moment) lent++; }
      const d = onePathContent(P, i, ctx);
      if (!String(d.title || '').trim() || d.id !== s.at || !d.tokens.every((t) => one.byId.has(t.from)) || !d.blocks.every((b) => b.items.every((m) => one.byId.has(m.go)))) badDesc++;
    });
  }
  ok(badAt === 0, `every step of every walk-through stands on an existing item (${paths} walk-throughs, ${steps} steps)`);
  ok(badRel === 0, `a step that stands on another item names the relation between the two (${onOther} steps)`);
  ok(badRest === 0, 'everything a step rests on is an item');
  ok(badAnim === 0, 'every animation a step names exists (morphs and moments)');
  ok(badDesc === 0, 'the content model describes every step, with moves and travelling values that lead to items');
  const probs = list('problem', 'all').filter((p) => (p.steps || []).length).length;
  ok(one.items.filter((it) => it.kind === 'problem' && pathOf(one, it.id)).length === probs, `every problem with steps has a walk-through (${probs})`);
  note(`steps with their own animation: algebra only ${own.algebra}, picture only ${own.picture}, both ${own.both}, neither ${own.neither}`);
  note(`of the ${own.neither} with neither, ${lent} show the animation of the idea they stand on; ${own.neither - lent} show text only`);
}

// ---- the address
{
  let bad = 0; let tried = 0;
  const layerSets = [null, ['ideas'], ['ideas', 'practice'], ['moves', 'forms', 'practice']];
  for (const P of PROJECTIONS) for (const layers of layerSets) for (const flat of [false, true]) for (const open of [null, ...one.items.filter((_, i) => i % 23 === 0).map((it) => it.id)]) for (const step of open ? [0, 2] : [0]) {
    tried++;
    const t = encodeToken({ proj: P.id, layers, flat, open, step });
    const d = decodeToken(t, one);
    const wantLayers = (layers || LAYERS.map((L) => L.id)).join(',');
    if (!/^[A-Za-z0-9._~-]*$/.test(t) || d.proj !== P.id || d.layers.join(',') !== wantLayers || d.flat !== flat || d.open !== open || d.step !== step) bad++;
  }
  ok(bad === 0, `deep-link tokens round-trip, and use only characters the router allows (${tried} tried)`);
  ok(encodeToken({}) === '' && decodeToken('', one).proj === PROJECTIONS[0].id && decodeToken('', one).open === null, 'the plain address is the first projection, every layer, nothing open');
  const junk = decodeToken('nonsense~zz.q-not-there.9', one);
  ok(junk.proj === PROJECTIONS[0].id && junk.open === null && junk.step === 0 && junk.layers.length === LAYERS.length, 'a wrong token falls back to the plain map');
  let every = 0;
  for (const it of one.items) { const d = decodeToken(encodeToken({ proj: 'kind', open: it.id }), one); if (d.open === it.id) every++; }
  ok(every === one.items.length, 'every item can be opened by its address');
}

// ---- the two text sliders on the map: their stops, and the addresses from before the sliders
{
  ok(SORT_STOPS.length === PROJECTIONS.length && SORT_STOPS.every((s, i) => s.id === PROJECTIONS[i].id && s.full === PROJECTIONS[i].name && s.text.length > 0 && !/^By /.test(s.text)), `the Sort slider has one stop for each projection, in order (${SORT_STOPS.map((s) => s.text).join(', ')})`);
  ok(SHOW_STOPS.map((s) => s.text).join() === ['All', ...LAYERS.map((L) => L.name), 'Flat'].join(), `the Show slider's stops are All, each layer alone, and Flat (${SHOW_STOPS.map((s) => s.text).join(', ')})`);
  ok(new Set(SHOW_STOPS.map((s) => s.id)).size === SHOW_STOPS.length && new Set(SORT_STOPS.map((s) => s.text)).size === SORT_STOPS.length, 'no two stops of a slider share a name');
  let bad = 0;
  SHOW_STOPS.forEach((st, i) => {
    if (showStopOf(st.layers, st.flat) !== i) bad++;
    for (const P of PROJECTIONS) { const d = decodeToken(encodeToken({ proj: P.id, layers: st.layers, flat: st.flat }), one); if (d.proj !== P.id || showStopOf(d.layers, d.flat) !== i) bad++; }
  });
  ok(bad === 0, 'every pair of slider stops has an address, and the address gives the same stops back');
  ok(showStopOf(['ideas', 'practice'], false) === -1 && showStopOf(['ideas'], true) === -1 && showStopOf(null, false) === 0, 'a set of layers that is not a stop is reported as none (an old address may name one)');
  const formsStop = SHOW_STOPS.find((s) => s.id === 'forms');
  const alg = treeOf(one, 'family', { focus: 'all', layers: formsStop.layers, flat: formsStop.flat });
  ok(alg.length === 1 && alg[0].layer.id === 'forms' && alg[0].groups.reduce((a, g) => a + g.items.length, 0) === NODES.length && alg[0].groups.every((g) => g.items.every((it) => it.kind === 'form')),
    `algebra only is one stop: Show "Forms" leaves the ${NODES.length} algebra forms and nothing else (sorted by form: ${alg[0].groups.length} families)`);
  // Addresses written before the sliders existed open the same thing.
  const old = [
    ['', { proj: 'topic', layers: 'ideas,moves,forms,practice', flat: false, open: null, step: 0 }],
    ['kind', { proj: 'kind', layers: 'ideas,moves,forms,practice', flat: false, open: null, step: 0 }],
    ['topic~ip.q-rev-ct-1.2', { proj: 'topic', layers: 'ideas,practice', flat: false, open: 'q-rev-ct-1', step: 2 }],
    ['topic.q-rev-ct-1.2', { proj: 'topic', layers: 'ideas,moves,forms,practice', flat: false, open: 'q-rev-ct-1', step: 2 }],
    ['family~x', { proj: 'family', layers: 'ideas,moves,forms,practice', flat: true, open: null, step: 0 }],
    ['uses~f', { proj: 'uses', layers: 'forms', flat: false, open: null, step: 0 }],
    ['source~xmp.c-cauchy-goursat', { proj: 'source', layers: 'moves,practice', flat: true, open: 'c-cauchy-goursat', step: 0 }],
  ];
  ok(old.every(([t, w]) => { const d = decodeToken(t, one); return d.proj === w.proj && d.layers.join() === w.layers && d.flat === w.flat && d.open === w.open && d.step === w.step; }), `addresses from before the sliders decode as they did (${old.length} fixed samples)`);
  // The keys of a text slider (js/map/controls.js): arrows step, Home and End jump, the ends hold, other keys pass.
  const n = SORT_STOPS.length;
  ok(sliderStep(0, n, 'ArrowRight') === 1 && sliderStep(1, n, 'ArrowLeft') === 0 && sliderStep(0, n, 'ArrowLeft') === 0 && sliderStep(n - 1, n, 'ArrowRight') === n - 1 && sliderStep(2, n, 'Home') === 0 && sliderStep(2, n, 'End') === n - 1
    && sliderStep(2, n, 'ArrowUp') === 3 && sliderStep(2, n, 'ArrowDown') === 1 && sliderStep(-1, n, 'ArrowRight') === 0 && sliderStep(2, n, 'a') === null && sliderStep(2, n, 'Enter') === null, 'a text slider steps with the arrows, jumps with Home and End, stops at its ends and leaves other keys alone');
}

// ---- By place: the place page a row itself names
{
  const P = PROJECTIONS.find((x) => x.id === 'place');
  const ids = new Set(ALL_STATIONS.map((s) => s.id));
  const groups = P.groups();
  ok(groups.slice(0, -1).every((g) => ids.has(g.key) && String(g.name).trim() && String(g.full).trim()), `By place: every group but the last is a place page of the site, with a short and a full name (${groups.length - 1} places)`);
  let bad = 0; let placed = 0;
  for (const it of one.items) {
    const r = it.row;
    const named = it.kind === 'trick' ? (r.places || [])[0] : it.kind === 'form' ? ((r.stations || [])[0] || {}).id : r.place;
    if (named && ids.has(named)) { placed++; if (P.key(it) !== named) bad++; } else if (P.key(it) !== 'none') bad++;
  }
  ok(bad === 0, `By place: an item sits at the place its own row names, and nowhere else (${placed} items have one, ${one.items.length - placed} have none)`);
  ok(list('problem', 'all').every((p) => P.key(one.byId.get(idOf('problem', p.id))) === p.place), 'By place: every problem sits at its own place');
  note(`By place, groups: ${treeOf(one, 'place', { flat: true })[0].groups.map((g) => `${g.name} ${g.items.length}`).join(', ')}`);
}

// ---- forms take their focus from the ideas and places their rows name
{
  const forms = one.items.filter((it) => it.kind === 'form');
  let bad = 0;
  for (const it of forms) {
    const want = new Set();
    for (const c of it.row.concepts || []) { const row = CONCEPTS.find((x) => x.id === c); if (row) for (const f of row.focus || ['t1', 't2']) want.add(f); }
    for (const s of it.row.stations || []) { const f = ['t1', 't2'].find((x) => focusStations(x).includes(s.id)); if (f) want.add(f); }
    const got = it.focus ? [...it.focus].sort().join() : 'none';
    if (got !== (want.size ? [...want].sort().join() : 'none')) bad++;
    if (!inFocusItem(it, 'all')) bad++;
  }
  ok(bad === 0, 'a form shows in a focus when an idea or a place its row names is in that focus; a form that names none shows everywhere');
  ok(['t1', 't2'].every((f) => forms.some((it) => inFocusItem(it, f))), 'each test has forms');
  note(`forms on show: Test 1 ${forms.filter((it) => inFocusItem(it, 't1')).length}, Test 2 ${forms.filter((it) => inFocusItem(it, 't2')).length}, whole class ${forms.length}; with no focus of their own ${forms.filter((it) => !it.focus).length}`);
}

// ---- where an item lives elsewhere
{
  const ids = ALL_STATIONS.map((s) => s.id);
  let none = 0; let bad = 0; let total = 0; let dup = 0;
  for (const it of one.items) {
    const L = linksOf(one, it);
    if (!L.length) none++;
    if (new Set(L.map((l) => l.route)).size !== L.length) dup++;
    for (const l of L) { total++; if (!String(l.text).trim() || !/^[A-Za-z0-9._~-]+$/.test(l.route) || !(ids.some((id) => l.route === id || l.route.startsWith(`${id}-`)) || /^problem-[A-Za-z0-9-]+$/.test(l.route))) bad++; }      // 'problem-1-4-2' is the router's own problem link
  }
  ok(none === 0, 'every item offers at least one link to where it lives elsewhere');
  ok(bad === 0 && dup === 0, `every such link goes to a page of the site, and none is given twice (${total} links)`);
  const q = linksOf(one, one.byId.get('q-rev-ct-1')).map((l) => l.route);
  ok(q.includes('bank-rev-ct-1') && q.some((r) => r.startsWith('procedures-')) && q.some((r) => r.startsWith('guide-')) && q.some((r) => r.startsWith('goursat')), 'a problem links to its Problem Bank card, its place, its procedure and its Study Guide section (review, Cauchy’s Theorem #1)');
  const c = linksOf(one, one.byId.get('c-cauchy-goursat')).map((l) => l.route);
  ok(c.includes('mindmap-cauchy-goursat') && c.includes('goursat'), 'an idea links to the mind map and to its place (Cauchy-Goursat)');
  const d = oneContent(one.byId.get('q-rev-ct-1'), { ...ctx, links: (it) => linksOf(one, it).map((l) => ({ text: l.text, href: `#${l.route}` })) });
  ok(d.blocks.some((b) => b.type === 'links' && b.title === 'Elsewhere on the site' && b.items.length >= 4), 'the opened item shows those links inside the node');
  const P = pathOf(one, 'q-rev-ct-1');
  const first = onePathContent(P, 0, ctx); const last = onePathContent(P, P.steps.length - 1, ctx);
  ok(first.hops && !first.hops.prev && first.hops.next && last.hops.prev && !last.hops.next, 'a step says which way it can go: no back on the first step, no next on the last');
}

// ---- the layers laid out for a wide or a tall frame
{
  let bad = 0;
  const sets = [[1], [2, 1], [3, 1, 2], [15.6, 10, 7.1, 7.6], [4, 4, 4, 4], [5, 1, 1, 1, 1]];
  for (const radii of sets) for (const shape of ['wide', 'tall', 'pack']) {
    const p = spreadPack(radii, { gap: 0.42, shape });
    if (p.pts.length !== radii.length) { bad++; continue; }
    for (let i = 0; i < radii.length; i++) {
      const a = p.pts[i];
      if (Math.abs(a.r - radii[i]) > 1e-12 || Math.hypot(a.x, a.y) + a.r > p.R + 1e-9 || Math.abs(a.x) + a.r > p.hw + 1e-9 || Math.abs(a.y) + a.r > p.hh + 1e-9) bad++;
      for (let j = i + 1; j < radii.length; j++) if (Math.hypot(a.x - p.pts[j].x, a.y - p.pts[j].y) < a.r + p.pts[j].r - 1e-9) bad++;
    }
  }
  ok(bad === 0, 'spreadPack: no two circles overlap, each keeps its size, all lie inside the box and inside R');
  const w = spreadPack([15.6, 10, 7.1, 7.6], { gap: 0.42, shape: 'wide' }); const t = spreadPack([15.6, 10, 7.1, 7.6], { gap: 0.42, shape: 'tall' });
  ok(w.hw > 1.6 * w.hh && t.hh > 1.6 * t.hw && Math.abs(w.hw - t.hh) < 1e-9, `spreadPack: the four layers fill a wide box when wide (${(w.hw / w.hh).toFixed(2)} to 1) and the same box turned when tall`);
}

// ---- the station is registered, in every focus
{
  const st = ALL_STATIONS.find((s) => s.id === 'one');
  ok(!!st && st.module === './stations/one.js', 'the station "one" is in the registry');
  ok(ALL_STATIONS.filter((s) => s.order === (st && st.order)).length === 1, 'its order number is its own');
  ok(FOCUS_IDS.every((f) => focusStations(f).includes('one')), 'it is on the menu of every focus');
}

// ---- the packer for circles of different sizes
{
  let bad = 0;
  for (const radii of [[1], [2, 1], [3, 1, 2, 2, 1, 1, 0.5, 4], Array.from({ length: 21 }, (_, i) => 1 + (i % 5))]) {
    const p = sizedPack(radii, { gap: 0.1 });
    for (let i = 0; i < radii.length; i++) {
      if (Math.abs(p.pts[i].r - radii[i]) > 1e-12 || Math.hypot(p.pts[i].x, p.pts[i].y) + radii[i] > p.R + 1e-9) bad++;
      for (let j = i + 1; j < radii.length; j++) if (Math.hypot(p.pts[i].x - p.pts[j].x, p.pts[i].y - p.pts[j].y) < radii[i] + radii[j] - 1e-9) bad++;
    }
  }
  ok(bad === 0, 'sizedPack: no two circles overlap, each keeps its size, all lie inside R');
}

console.log(`check-one: ${n - fails.length} of ${n} checks pass`);
if (fails.length) { for (const f of fails) console.log(`  FAILED: ${f}`); process.exit(1); }
