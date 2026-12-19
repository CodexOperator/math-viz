// js/stations/all-home.js — the Final home: "One Point, Two Addresses, One Walk" (ARCHITECTURE 4.5).
// Two maps joined by the twelve bridges. Order: header · finder · eight lines · the joined map · thread hand-offs ·
// the bridges as sentences · a plan for the final · tools.
import { h, sv, richEl, titleEl, safe } from '../core/rich.js';
import { chipLink, homeStyle, homeHeader, finderPanel, linesList, toolCards, moreLinks, heroGrid, heroPicture, planChecklist, splitMinutes, jumpLink } from '../core/homekit.js';
import { svgTitle, wrapLabel } from '../core/storymap.js';
import { get, problems, SPINE } from '../data/index.js';
import { BRIDGES, T1_PLACES, T2_PLACES, focusStations, focusById } from '../data/focus.js';
import { stationById, threadLabel, ALL_THREADS } from '../registry.js';
import { countTicked } from '../core/reveal.js';

// Test 1's four lines (the wording of the Test 1 home, which this module must not import: it is a Test 1 file).
export const T1_LINES = [
  { n: 1, thread: 'T1', title: 'Place and move', places: ['addresses', 'arithmetic'],
    text: 'A point has a place (slide x across, then y up) and a move (turn by θ, then stretch by r). Adding composes places; multiplying composes moves. Pick the address where the question is easy.' },
  { n: 2, thread: 'T2', title: 'The staircase', places: ['staircase', 'roots'],
    text: 'A move has many names: θ, θ + 2π, θ − 2π, and so on. That whole set is arg z. Arg z is the one name in (−π, π]. The point z itself never changes.' },
  { n: 3, thread: 'T3', title: 'Motion and time', places: ['mappings', 'powermap', 'lab'],
    text: 'A function picks up every point and puts it down somewhere. A stroke is carried along on one clock. z^n, z^(1/n) and 1/z work directly on the polar address.' },
  { n: 4, thread: 'T3', title: 'Zoom', places: ['derivative', 'cauchy-riemann'],
    text: 'Up close, a differentiable map is a single spin-and-stretch. Cauchy-Riemann says there is no mirror part. conj z, Re z and |z|² fail because they flip or squash.' },
];

export const SHORT_T1 = { addresses: 'Addresses', arithmetic: 'Arithmetic', distance: 'Distance', staircase: 'Staircase', powers: 'Powers', roots: 'Roots', curves: 'Curves',
  sets: 'Sets', mappings: 'Mappings', linear: 'Linear maps', powermap: 'z^n', 'principal-root': 'Principal root', branches: 'Branches', reciprocal: '1/z', limits: 'Limits',
  derivative: 'Derivative', 'cauchy-riemann': 'Cauchy-Riemann', lab: 'The Lab', graph4d: '4D graph', problems: 'Problem index' };
export function shortName(id) {
  if (SHORT_T1[id]) return SHORT_T1[id];
  const pl = get('place', id);
  if (pl && pl.short) return pl.short;
  const st = stationById(id);
  return st ? st.title.split(':')[0] : id;
}

// Thread hand-offs (ARCHITECTURE 1.3).
export const HANDOFFS = [
  { from: ['T1'], to: ['T5'], title: 'The two addresses become the two sides of e^z',
    text: 'Test 1: every point has a Cartesian address and a polar address. Test 2: $e^z$ reads the first and writes the second, $e^{x+iy} = e^x\\,e^{iy}$.' },
  { from: ['T2'], to: ['T5', 'T6'], title: 'The staircase becomes log z, and the 2πi',
    text: 'Test 1: $\\arg z$ is a whole staircase of angles. Test 2: $\\log z = \\ln|z| + i\\arg z$ carries that staircase, and one lap around a singular point climbs one step: $\\oint \\frac{dz}{z} = 2\\pi i$.' },
  { from: ['T3'], to: ['T6'], title: 'Analytic means Cauchy-Riemann, and that makes loops come home',
    text: 'Test 1: differentiable means one spin-and-stretch, which is Cauchy-Riemann. Test 2: Cauchy-Riemann plus Green’s theorem gives $\\oint f\\,dz = 0$. Where it fails is a singular point.' },
  { from: [], to: ['T4'], title: 'New in Test 2: sums',
    text: 'Sequences, series and integrals add up small steps. Converging, bounding ($ML$) and coming home are all questions about where the walk ends.' },
];

export const FINAL_PLAN = [
  { text: 'Read the eight lines above out loud. (5 min)', chips: [] },
  { text: 'Test 2 is the newest and the largest part. Redo the professor’s 23 Test 2 review problems in his order: say the category, say the first step, then check. (60 min)', chips: [['bank', 'The problem bank'], ['t2/home', 'The Test 2 map']] },
  { text: 'Test 1 pass with the problem index. For each card say the place, the address that makes it easy and the aha, then reveal. (40 min)', chips: [['problems', 'The problem index'], ['t1/home', 'The Test 1 map']] },
  { text: 'Walk the twelve bridges below. For each, say the Test 1 idea and the Test 2 idea it turns into. These are the questions that mix chapters. (15 min)', chips: [] },
  { text: 'Drill the 16 tricks: read the cue, cover the move, say it. (15 min)', chips: [['tricks', 'The 16 tricks']] },
  { text: 'Write the proof formats from memory: ε-N, iff, into / one-to-one / onto, radius comparison, ML bound, parameterization formula, Liouville. Compare. (25 min)', chips: [['proofs', 'Proof practice']] },
  { text: 'Read the study guide’s Test 1 review once, then the quadrant table for Arg and the integral chooser. (15 min)', chips: [['guide-g18', 'Guide: Test 1 review'], ['procedures-compute-log', 'The quadrant table']] },
  { text: 'Morning of the final: the eight lines, then drag the point around 0 at the Staircase until the jump in Arg feels obvious. That one picture is Arg, Log, branches and the 2πi. (10 min)', chips: [['staircase', 'The Staircase']] },
];

const CSS = `
.allh-band { display: grid; gap: var(--space-3); }
.allh-map-host { width: 100%; min-width: 0; }
.allh-map { display: block; width: 100%; height: auto; overflow: visible; }
.allh-map-grid { display: grid; gap: var(--space-3); grid-template-columns: minmax(0, 1fr); align-items: start; }
@media (min-width: 64rem) { .allh-map-grid { grid-template-columns: minmax(0, 40rem) minmax(0, 1fr); gap: var(--space-4); } .allh-map-grid .allh-note { position: sticky; top: 5.5rem; } }
@media (max-width: 63.99rem) { .allh-map-grid .allh-note { order: -1; position: sticky; top: 6.6rem; z-index: 2; box-shadow: var(--shadow); max-height: 40vh; overflow: auto; } }
.allh-map a.node .hit { fill: transparent; }
.allh-map a.node:hover .hit { fill: color-mix(in srgb, var(--surface-2) 70%, transparent); }
.allh-note p { margin: 0 0 var(--space-1); padding-left: var(--space-2); border-left: 3px solid var(--tone, transparent); }
.allh-note-title { display: block; margin-bottom: var(--space-1); font-family: var(--font-display); }
.allh-open { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); margin-top: var(--space-1); font-size: 0.92rem; font-weight: 600; }
.allh-open a { display: inline-flex; align-items: center; min-height: 2rem; }
.allh-map .band-line { stroke: var(--border-strong); stroke-width: 2; fill: none; }
.allh-map .band-title { fill: var(--text-muted); font: 700 12px var(--font); letter-spacing: 0.04em; }
.allh-map .part-tick { stroke: var(--border-strong); stroke-width: 1.5; fill: none; }
.allh-map .part-name { fill: var(--text-muted); font: 600 10.5px var(--font); }
.allh-map .bridge { fill: none; stroke: var(--tone); stroke-width: 2.6; stroke-linecap: round; opacity: 0.8; transition: opacity 120ms; }
.allh-map .bridge[data-thread="T5"] { stroke-dasharray: 7 5; }
.allh-map .bridge-hit { fill: none; stroke: transparent; stroke-width: 14; cursor: pointer; }
.allh-map a.node { cursor: pointer; outline: none; }
.allh-map a.node .pill { fill: var(--surface); stroke: var(--border-strong); stroke-width: 1.6; }
.allh-map a.node.has-bridge .pill { stroke: var(--text); stroke-width: 2; }
.allh-map a.node:hover .pill { fill: var(--surface-2); }
.allh-map a.node:focus-visible .pill { stroke: var(--focus); stroke-width: 3; }
.allh-map a.node .num { fill: var(--text); font: 700 11px var(--font-mono); }
.allh-map a.node .label { fill: var(--text); font: 600 12.5px var(--font); }
.allh-map a.node:not(.has-bridge) .label { fill: var(--text-muted); font-weight: 500; }
.allh-map.is-hot .bridge:not(.is-hot) { opacity: 0.1; }
.allh-map.is-hot .bridge.is-hot { opacity: 1; stroke-width: 3.6; }
.allh-map.is-hot a.node:not(.is-hot) { opacity: 0.35; }
.allh-note { min-height: 3.2em; margin: 0; padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--tone, var(--border-strong)); background: var(--surface-2); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; font-size: 0.95rem; }
.allh-lists { display: grid; gap: var(--space-3); }
.allh-lists h3 { margin: 0 0 var(--space-1); font-size: 1rem; }
.allh-part { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; margin: 0 0 var(--space-2); }
.allh-part > span { flex: 0 0 100%; color: var(--text-muted); font-size: 0.8rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
.allh-part .chip { min-height: 2.2rem; font-size: 0.9rem; }
.allh-bridges { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); }
.allh-bridges li { padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-left: 4px solid var(--tone, var(--border-strong)); border-radius: var(--radius-sm); background: var(--surface); min-width: 0; }
.allh-bridges li.is-hot { outline: 2px solid var(--focus); outline-offset: 1px; }
.allh-bridge-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; margin-bottom: 0.25rem; font-weight: 700; }
.allh-bridge-head .chip { min-height: 1.9rem; font-size: 0.88rem; padding: 0 0.6rem; }
.allh-arrow { color: var(--tone); font-weight: 800; }
.allh-bridges p { margin: 0; font-size: 0.95rem; }
.allh-hand { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); }
.allh-hand li { padding: var(--space-3); border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); min-width: 0; }
.allh-hand h3 { margin: var(--space-2) 0 var(--space-1); font-size: 1.02rem; }
.allh-hand p { margin: 0; font-size: 0.95rem; }
.allh-hand-marks { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
.allh-hand-marks .thread-badge { font-size: 0.78rem; }
.allh-counts { display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); margin-top: var(--space-3); }
.allh-count { display: grid; gap: 0.25rem; padding: var(--space-2) var(--space-3); border: 1px solid var(--border); border-radius: var(--radius-sm); }
.allh-count b { font-family: var(--font-display); font-size: 1.05rem; }
`;

const WIDE_MIN = 760;

export function mount(el, ctx) {
  const off = [homeStyle('all-home', CSS)];
  const focus = ctx.focusInfo || focusById('all') || {};
  const order = focusStations('all');
  const numOf = (id) => { const i = order.filter((x) => x !== 'home').indexOf(id); return i < 0 ? '' : String(i + 1); };

  // ---- hero: title, the plan button, and one thing to drag: a bridge seen, not read
  const head = homeHeader(ctx, { title: focus.title || 'One Point, Two Addresses, One Walk',
    tagline: 'The whole class on one page. Test 1 builds the point and the motion. Test 2 adds them up. Twelve bridges join the two maps, and the final lives on them.' });
  head.append(h('div', { class: 'hk-cta' },
    jumpLink(ctx, 'home-plan', 'The plan for the final', { class: 'btn btn-primary', id: 'home-night' }),
    h('a', { class: 'btn', id: 'home-open-sheet', href: ctx.href('guide-g-night'), title: 'The Test 2 night-before sheet: answer key, what to state, the tricks, the proof formats and the traps' }, 'Night-before sheet'),
    jumpLink(ctx, 'home-map-panel', 'The twelve bridges', { class: 'btn', id: 'home-to-bridges' }),
    h('a', { class: 'btn', id: 'home-open-bank', href: ctx.href('bank') }, 'Problem bank')));
  const HERO = [
    { id: 'strip', module: 'exp-mapper', label: 'Addresses → eᶻ', say: 'Bridge 1. Drag the Test 1 dot z. Its Cartesian address (x, y) becomes the polar address of eᶻ: x sets the stretch, y sets the turn.' },
    { id: 'staircase', module: 'log-mapper', label: 'Staircase → Log', say: 'Bridge 2. Drag z around 0. The staircase of angles from Test 1 is the imaginary part of log z; Arg picks Log.' },
    { id: 'geometric', module: 'walk', label: 'Powers → Σ zⁿ', say: 'The powers of z from Test 1, added tip to tail. Drag z: inside the unit circle the walk settles.' },
  ];
  const pic = heroPicture(ctx, { id: 'home-walk', title: 'Drag a bridge: one Test 1 point, carried into Test 2', presets: HERO,
    load: () => import('../viz/kit.js').then((kit) => ({ mount: (host, o) => {
      // each preset names its own widget module; load it, mount when it arrives
      let offViz = null; let dead = false;
      const pr = HERO.find((x) => x.id === o.preset) || HERO[0];
      import(`../viz/${pr.module}.js`).then((m) => { if (dead) return; host.replaceChildren(); offViz = m.mount(host, o); kit.tidyViz(host); }).catch((err) => console.warn('[mv] a bridge picture did not load', err));
      return () => { dead = true; if (offViz) safe(offViz); };
    } })) });
  off.push(pic.destroy);
  const planSteps = FINAL_PLAN.map((st) => { const sm = splitMinutes(st.text); return { text: sm.text.replace('eight lines above', 'eight lines').replace('twelve bridges below', 'twelve bridges'), minutes: sm.minutes,
    links: st.chips.map(([route, label]) => h('a', { href: route.includes('/') ? `#${route}` : ctx.href(route) }, `${label} →`)) }; });
  planSteps[0].links.push(jumpLink(ctx, 'home-spine', 'The eight lines ↓'));
  planSteps[3].links.push(jumpLink(ctx, 'home-map-panel', 'The twelve bridges ↓'));
  const plan = planChecklist(ctx, { id: 'home-plan', title: 'The plan for the final: about three hours', steps: planSteps, storeKey: 'plan:all',
    note: h('p', { class: 'muted', style: 'margin: var(--space-2) 0 0; font-size: 0.92rem' }, 'Two sittings: steps 1 to 3, then 4 to 8. The final uses the Test 1 and Test 2 review sets together.') });
  el.append(heroGrid({ id: 'home-hero', head, picture: pic.el, plan }));

  // ---- eight lines
  el.append(h('section', { class: 'panel', id: 'home-spine', tabindex: '-1', 'aria-labelledby': 'home-spine-title' },
    h('h2', { id: 'home-spine-title' }, 'The whole class in eight lines'),
    h('div', { class: 'hk-epigraph' }, h('p', null, 'A complex number is a ', h('span', { class: 'tone-cart' }, 'place'), ' and a ', h('span', { class: 'tone-polar' }, 'move'), '. A function is a motion. Every sum is a ', h('span', { class: 'tone-input' }, 'walk'), '.')),
    h('p', { class: 'hk-band-title' }, 'Test 1 · One Point, Two Addresses'), linesList(ctx, T1_LINES, { id: 'home-line-t1', chipLabel: shortName, maxChips: 3 }),
    h('p', { class: 'hk-band-title' }, 'Test 2 · Every Sum Is a Walk'), linesList(ctx, SPINE.map((s) => ({ ...s, n: s.n + 4 })), { id: 'home-line-t2', chipLabel: shortName, maxChips: 3 })));

  // ---- finder
  el.append(finderPanel(ctx, { id: 'home-finder', title: 'Find anything in the class', label: 'Type a problem number or a word from the question',
    hint: 'Searches both tests: every problem, trick, procedure, proof type and place.', tries: ['1.4.2', 'Arg', 'radius', 'Cauchy', 'branch'] }));

  // ---- the joined map
  const bridges = BRIDGES.filter((b) => stationById(b.from) && stationById(b.to));
  const note = h('div', { class: 'allh-note', id: 'home-bridge-note', role: 'status' }, h('p', null, 'Tap a place or a bridge to see what crosses it. The colour of a bridge is the thread it carries.'));
  const svg = sv('svg', { class: 'allh-map', id: 'home-map', role: 'group', 'aria-label': 'Both maps, joined by twelve bridges' });
  const mapHost = h('div', { class: 'allh-map-host', id: 'home-map-host' }, svg);
  const lists = h('div', { class: 'allh-lists', id: 'home-map-lists' });
  const bridgeList = h('ul', { class: 'allh-bridges', id: 'home-bridges' });
  const bridgeItems = new Map();

  const say = (b) => {
    if (!b) return;
    note.replaceChildren(h('b', null, `${svgTitle(shortName(b.from))} → ${svgTitle(shortName(b.to))}. `));
    note.append(richEl('span', null, b.why));
    note.dataset.thread = b.thread;
  };
  let hotKey = null;
  const openLinks = (ids) => h('span', { class: 'allh-open' }, ids.map((id) => h('a', { href: ctx.href(id) }, `Open ${svgTitle(shortName(id))} →`)));
  const setHot = (pred) => {
    const any = !!pred;
    svg.classList.toggle('is-hot', any);
    for (const p of svg.querySelectorAll('.bridge')) p.classList.toggle('is-hot', any && pred(p.dataset.from, p.dataset.to));
    for (const a of svg.querySelectorAll('a.node')) {
      const id = a.dataset.station;
      a.classList.toggle('is-hot', any && bridges.some((b) => pred(b.from, b.to) && (b.from === id || b.to === id)));
    }
    for (const [k, li] of bridgeItems) { const [f, t] = k.split('>'); li.classList.toggle('is-hot', any && pred(f, t)); }
  };
  const sayBridges = (mine, title) => {
    note.replaceChildren();
    if (title) note.append(h('b', { class: 'allh-note-title' }, title));
    for (const b of mine) {
      note.append(h('p', { 'data-thread': b.thread }, h('b', null, `${svgTitle(shortName(b.from))} → ${svgTitle(shortName(b.to))}. `), richEl('span', null, b.why)));
    }
    const ids = [...new Set(mine.flatMap((b) => [b.from, b.to]))];
    note.append(openLinks(ids.slice(0, 4)));
    note.dataset.thread = mine[0].thread;
  };
  const hotStation = (id) => {
    const mine = bridges.filter((b) => b.from === id || b.to === id);
    if (!mine.length) { setHot(null); return false; }
    hotKey = id;
    setHot((f, t) => f === id || t === id);
    sayBridges(mine, mine.length > 1 ? `${svgTitle(shortName(id))}: ${mine.length} bridges` : null);
    return true;
  };
  const hotBridge = (b) => { hotKey = `${b.from}>${b.to}`; setHot((f, t) => f === b.from && t === b.to); sayBridges([b]); };
  let pinned = null;                   // a tap or a click pins the light; hover only previews
  const cool = () => { if (pinned) { if (pinned.station) hotStation(pinned.station); else hotBridge(pinned.bridge); return; } hotKey = null; setHot(null); };

  const partsOf = (ids) => {
    const out = [];
    for (const id of ids) {
      const st = stationById(id);
      if (!st) continue;
      let g = out[out.length - 1];
      if (!g || g.part !== st.part) { const meta = (focus.parts || []).find((p) => p.part === st.part) || {}; g = { part: st.part, title: meta.title || '', ids: [] }; out.push(g); }
      g.ids.push(id);
    }
    return out;
  };

  // Test 1 runs down the left, Test 2 down the right, the bridges cross the middle. Every label is horizontal, so
  // nothing is rotated or cut, and the same picture works at 360 px.
  function drawBridges(W) {
    svg.replaceChildren();
    const TOP = 34;
    const PITCH = W < 520 ? 33 : 36;
    const H = TOP + PITCH * T1_PLACES.length + 10;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const zone = Math.max(64, Math.min(230, W * 0.26));          // the strip the bridges cross
    const xL = W / 2 - zone / 2;
    const xR = W / 2 + zone / 2;
    const pos = new Map();
    T1_PLACES.forEach((id, i) => pos.set(id, { x: xL, y: TOP + PITCH * (i + 0.5), left: true }));
    const pitchR = (PITCH * T1_PLACES.length) / T2_PLACES.length;
    T2_PLACES.forEach((id, i) => pos.set(id, { x: xR, y: TOP + pitchR * (i + 0.5), left: false }));
    const g0 = sv('g', { class: 'bands' });
    g0.append(sv('path', { class: 'band-line', d: `M${xL} ${TOP + 8}V${H - 14}` }), sv('path', { class: 'band-line', d: `M${xR} ${TOP + 8}V${H - 14}` }));
    g0.append(sv('text', { class: 'band-title', x: xL + 13, y: 16, 'text-anchor': 'end' }, 'TEST 1'), sv('text', { class: 'band-title', x: xR - 13, y: 16, 'text-anchor': 'start' }, 'TEST 2'));
    const gB = sv('g', { class: 'bridges' });
    for (const b of bridges) {
      const p = pos.get(b.from);
      const q = pos.get(b.to);
      if (!p || !q) continue;
      const sibs = (id, side) => bridges.filter((x) => x[side] === id);
      const fan = (id, side) => { const l = sibs(id, side); return (l.indexOf(b) - (l.length - 1) / 2) * 6; };
      const y1 = (p.y + fan(b.from, 'from')).toFixed(1);
      const y2 = (q.y + fan(b.to, 'to')).toFixed(1);
      const k = zone * 0.5;
      const d = `M${xL + 14} ${y1}C${xL + 14 + k} ${y1} ${xR - 14 - k} ${y2} ${xR - 14} ${y2}`;
      const path = sv('path', { class: 'bridge', d, 'data-thread': b.thread, 'data-from': b.from, 'data-to': b.to });
      const hit = sv('path', { class: 'bridge-hit', d });
      hit.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hotBridge(b); });
      hit.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cool(); });
      hit.addEventListener('click', () => { pinned = { bridge: b }; hotBridge(b); });
      gB.append(path, hit);
    }
    const gN = sv('g', { class: 'nodes' });
    const room = Math.max(8, Math.floor((xL - 24) / 6.6));
    for (const [id, p] of pos) {
      const st = stationById(id);
      const nb = bridges.filter((b) => b.from === id || b.to === id).length;
      // A hyphenated name that is too long for the column breaks at its hyphen ("Cauchy-" / "Riemann") instead of
      // running off the edge (critic r2, N9).
      const name = shortName(id);
      const lines = wrapLabel(svgTitle(name).length > room ? name.replace(/-(?=\S)/g, '- ') : name, room, p.left ? 2 : 3);
      const a = sv('a', { class: `node${nb ? ' has-bridge' : ''}`, href: ctx.href(id), 'data-station': id, role: 'link', tabindex: '0',
        'aria-label': `${numOf(id)}. ${st.title}${nb ? `, ${nb} bridge${nb === 1 ? '' : 's'}` : ''}` });
      const lx = p.left ? p.x - 19 : p.x + 19;
      const hitW = p.left ? xL + 14 : W - xR + 14;
      a.append(sv('title', null, st.title), sv('rect', { class: 'hit', x: p.left ? 0 : xR - 14, y: p.y - PITCH / 2 + 1, width: hitW, height: PITCH - 2, rx: 6 }),
        sv('rect', { class: 'pill', x: p.x - 13, y: p.y - 12, width: 26, height: 24, rx: 9 }),
        sv('text', { class: 'num', x: p.x, y: p.y + 4, 'text-anchor': 'middle' }, numOf(id)));
      const text = sv('text', { class: 'label', x: lx, y: p.y + 4 - (lines.length - 1) * 6.5, 'text-anchor': p.left ? 'end' : 'start' });
      lines.forEach((line, i) => text.append(sv('tspan', i === 0 ? null : { x: lx, dy: 13 }, line)));
      a.append(text);
      a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hotStation(id); });
      a.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cool(); });
      a.addEventListener('focus', () => hotStation(id));
      a.addEventListener('blur', cool);
      // A place with bridges: the first tap or click lights and pins them, the second opens the place.
      a.addEventListener('click', (e) => {
        if (!nb || (pinned && pinned.station === id) || e.detail === 0) return;
        e.preventDefault();
        pinned = { station: id };
        hotStation(id);
      });
      gN.append(a);
    }
    svg.append(g0, gB, gN);
    // Whatever is still wider than its column is set a little smaller, never cut.
    for (const t of gN.querySelectorAll('text.label')) {
      const left = t.getAttribute('text-anchor') === 'end';
      const x = Number(t.getAttribute('x'));
      const avail = left ? x - 3 : W - x - 3;
      let wd = 0;
      try { wd = t.getBBox().width; } catch { wd = 0; }
      if (wd > avail && avail > 20) t.style.fontSize = `${Math.max(9.5, (12.5 * avail) / wd).toFixed(1)}px`;
    }
    if (pinned) cool();
  }

  let lastW = 0;
  const draw = () => {
    const w = Math.round(mapHost.clientWidth || 0);
    if (!w || Math.abs(w - lastW) < 2) return;
    lastW = w;
    drawBridges(w);
  };

  for (const b of bridges) {
    const li = h('li', { 'data-thread': b.thread, id: `home-bridge-${b.from}-${b.to}` },
      h('div', { class: 'allh-bridge-head' }, chipLink({ class: 'chip', href: ctx.href(b.from) }, shortName(b.from)), h('span', { class: 'allh-arrow', 'aria-label': 'feeds' }, '→'),
        chipLink({ class: 'chip', href: ctx.href(b.to) }, shortName(b.to)), h('span', { class: 'thread-dot', 'data-thread': b.thread, title: threadLabel(b.thread), 'aria-hidden': 'true' })),
      richEl('p', null, b.why));
    li.addEventListener('mouseenter', () => hotBridge(b));
    li.addEventListener('mouseleave', cool);
    bridgeItems.set(`${b.from}>${b.to}`, li);
    bridgeList.append(li);
  }

  const mapPanelEl = h('section', { class: 'panel', id: 'home-map-panel', tabindex: '-1', 'aria-labelledby': 'home-map-title' },
    h('h2', { id: 'home-map-title' }, 'Two maps, twelve bridges'),
    h('p', { class: 'muted' }, 'Left: the seventeen places of Test 1. Right: the twelve places of Test 2. Tap a place or a bridge to see which Test 1 idea a Test 2 place is built on. Tap the place again to open it.'),
    h('div', { class: 'allh-map-grid' }, mapHost, note));
  el.append(mapPanelEl);
  // Redraw on the next frame, not inside the observer (a resize made inside it is reported as a ResizeObserver loop).
  let ro = null;
  let roFrame = 0;
  try { ro = new ResizeObserver(() => { if (!roFrame) roFrame = requestAnimationFrame(() => { roFrame = 0; safe(draw); }); }); ro.observe(mapHost); } catch { /* drawn once */ }
  requestAnimationFrame(() => safe(draw));
  off.push(() => { if (ro) ro.disconnect(); if (roFrame) cancelAnimationFrame(roFrame); });
  void lists;

  // ---- hand-offs
  const hand = h('ul', { class: 'allh-hand', id: 'home-handoffs' });
  const badge = (tid) => { const th = ALL_THREADS.find((t) => t.id === tid); return th ? h('span', { class: 'thread-badge', 'data-thread': tid, title: th.summary }, titleEl('span', null, tid)) : null; };
  HANDOFFS.forEach((x, i) => {
    const marks = h('div', { class: 'allh-hand-marks' }, x.from.map(badge), x.from.length ? h('span', { class: 'allh-arrow', 'aria-label': 'becomes' }, '→') : h('span', { class: 'kicker' }, 'new'), x.to.map(badge));
    hand.append(h('li', { id: `home-handoff-${i + 1}`, 'data-thread': x.to[0] }, marks, titleEl('h3', null, x.title), richEl('p', null, x.text)));
  });
  el.append(h('section', { class: 'panel', id: 'home-handoffs-panel', 'aria-labelledby': 'home-handoffs-title' },
    h('h2', { id: 'home-handoffs-title' }, 'How the threads hand over'), hand));

  // ---- bridges as sentences
  el.append(h('section', { class: 'panel', id: 'home-bridges-panel', 'aria-labelledby': 'home-bridges-title' },
    h('h2', { id: 'home-bridges-title' }, 'The twelve bridges'),
    h('p', { class: 'muted' }, 'A final-exam question that mixes chapters usually sits on one of these.'), bridgeList));

  // ---- plan
  const t1 = safe(() => problems({ focus: 'all' }).filter((p) => p.t1), []);
  const t2 = safe(() => problems({ focus: 't2' }), []);
  const rev = t2.filter((p) => (p.source || {}).kind === 'review');
  const counts = h('div', { class: 'allh-counts', id: 'home-counts' });
  const countCard = (label, list, route) => {
    const done = countTicked(ctx.store, list);
    const bar = h('div', { class: 'progress-bar', role: 'img', 'aria-label': `${done} of ${list.length} done` }, h('i'));
    bar.style.setProperty('--pct', list.length ? `${((100 * done) / list.length).toFixed(1)}%` : '0%');
    return h('div', { class: 'allh-count' }, h('b', null, label), h('span', { class: 'muted' }, `${done} of ${list.length} ticked`), bar, h('a', { href: ctx.href(route) }, 'Open'));
  };
  counts.append(countCard('Test 1 review problems', t1, 'problems'), countCard('Test 2: the professor’s 23', rev, 'bank'), countCard('Test 2: all problems', t2, 'bank'));
  el.append(h('section', { class: 'panel', id: 'home-progress', 'aria-labelledby': 'home-progress-title' },
    h('h2', { id: 'home-progress-title' }, 'Where you are'), counts));

  // ---- tools
  el.append(h('section', { class: 'panel', id: 'home-tools-panel', 'aria-labelledby': 'home-tools-title' },
    h('h2', { id: 'home-tools-title' }, 'The tools'), toolCards(ctx, ['tricks', 'procedures', 'proofs', 'mindmap', 'bank', 'guide', 'problems', 'lab', 'graph4d'], { id: 'home-tools',
      notes: { problems: 'Every Test 1 review problem and topic as a card, with the answer behind a reveal.', lab: 'Draw anything on the z-plane and watch it move under f.', graph4d: 'The graph of w = f(z) in four dimensions, with its shadows.' } })));

  const links = moreLinks(ctx, [{ route: 'addresses', label: (stationById('addresses') || {}).title || 'Addresses', dir: 'next' }, { route: 'sequences', label: (stationById('sequences') || {}).title || 'Sequences', dir: 'next' }]);
  links.append(h('a', { class: 'station-link', href: '#t1/home', id: 'home-to-t1' }, 'Test 1 map'), h('a', { class: 'station-link', href: '#t2/home', id: 'home-to-t2' }, 'Test 2 map'));
  el.append(links);

  void hotKey; void WIDE_MIN; void chipLink;
  return () => { for (const f of off.splice(0)) safe(f); };
}
