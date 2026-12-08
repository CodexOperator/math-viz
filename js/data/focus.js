// js/data/focus.js — the study focuses (the segmented switch in the header). Pure data, importable from Node.
// Owner: UI agent (architect-authored; the CONTENT agent does not edit this file).
// See ARCHITECTURE.md section 2 for what each field drives.
//
// A focus owns: the site title, the home module, which stations appear in the menu (in order, grouped in parts),
// which thread lines are drawn, the colour-key wording and the footer line.
// Station ids are registry ids (js/registry.js). Thread ids are registry THREADS ids.

import { RH_STORY, RH_PARTS } from './rh/places.js';

export const FOCUS_IDS = ['t1', 't2', 'all', 'rh'];
export const DEFAULT_FOCUS = 't2';        // Test 2 is the next exam
export const FOCUS_STORE_KEY = 'focus';   // createStore('mv:') key, persisted

const T1_PLACES = ['addresses', 'arithmetic', 'distance', 'staircase', 'powers', 'roots', 'curves', 'sets', 'mappings', 'linear',
  'powermap', 'principal-root', 'branches', 'reciprocal', 'limits', 'derivative', 'cauchy-riemann'];
const T2_PLACES = ['sequences', 'series', 'disk', 'exp', 'log', 'tintegral', 'contour', 'ml', 'goursat', 'ftc', 'cif', 'liouville'];
const T2_TOOLS = ['tricks', 'procedures', 'proofs', 'mindmap', 'bank', 'guide'];
// The explore places: the same mathematics as moving pictures. Shown in every focus.
const EXPLORE = ['one', 'tracks', 'explore', 'turn', 'algebra', 'volume', 'flow', 'frontier', 'cosmos', 'grow', 'xlab'];

// ---- The tabs of the thin top bar (the layout round, 2026-12-08). This is the contract the shell and the tab stations share.
//
// The site has three primary views, and every other page unfolds from a node inside one of them:
//   Map      route 'one'       every course item as nodes; a text slider on the map sorts them
//   Tracks   route 'tracks'    study runs as nodes: review sets, procedures, proof formats, the tests, the final
//   Lab      route 'explore'   every picture and experiment as nodes: course pictures, fluid, Two Planes, wider maps
// and one experimental view, shown as a fourth tab only when the reader switches "Experimental views" on
// (store key 'experimental', createStore('mv:'), '1' or absent; the shell owns the switch and fires a
// 'mv:experimental' event on window when it changes):
//   Turn     route 'turn'      the same nodes seen from different sides; each slider stop turns the map
//
// The landing page of every focus is the Map tab: an empty address goes to '#<focus>/one'. The old home pages stay at
// '#<focus>/home' and are a node in the Lab.
//
// A tab station is "bare" (registry: bare: true). On a bare station the shell
//   - shows only the thin top bar: the tabs, the focus switch, the theme and picture-and-sound buttons;
//   - hides the places menu, the footer and the colour key, and gives #view no padding and no max-width;
//   - sets html[data-bare="true"] and the CSS length --bare-h: the height of the window below the bar.
// The station
//   - draws its map first, exactly var(--bare-h, 80vh) tall and full width, with no title, lede, chip row or margin
//     before or beside it. Small controls sit on the map (js/map/controls.js);
//   - adds anything else (the plain copy of an open node, a track's stop list) below the map, and only while a node
//     or a track is open. With nothing open the page is the map and nothing more;
//   - keeps the owner's map rule: detail opens inside the node; no cards, panels or sheets over or beside the map.
// A tab's `match` lists the station ids that light it.
export const TABS = [
  { id: 'map', label: 'Map', route: 'one', match: ['one'], hint: 'Every idea, move, form and problem as one map.' },
  { id: 'tracks', label: 'Tracks', route: 'tracks', match: ['tracks'], hint: 'Study runs: a review set, a proof procedure, a test, the final.' },
  { id: 'lab', label: 'Lab', route: 'explore', match: ['explore'], hint: 'Every picture and experiment.' },
  { id: 'turn', label: 'Turn', route: 'turn', match: ['turn'], experimental: true, hint: 'Experimental: the same ideas from different sides.' },
];
export const EXPERIMENTAL_STORE_KEY = 'experimental';
export const EXPERIMENTAL_EVENT = 'mv:experimental';   // fired on window; detail: { on: true | false }
export const LANDING = TABS[0].route;                  // where an empty address goes
// The tab a station lights, or null. tabFor('one') -> the Map tab.
export function tabFor(stationId) {
  return TABS.find((t) => t.match.includes(stationId)) || null;
}

// The colour key. `key` names a swatch the UI already knows how to draw (see index.html #colour-key):
// cart, polar, input, output, ramp, arg-home, arg-ghost, seam, bad, threads.
const KEY_T1 = [
  { key: 'cart', text: 'Blue is the Cartesian address: where z sits. Across by x, up by y. Slides and grid lines.' },
  { key: 'polar', text: 'Orange is the polar address: how to reach z. Turn by θ, stretch by r. Rays and circles.' },
  { key: 'input', text: 'Green is the input: what you drag or draw in the z-plane.' },
  { key: 'output', text: 'Purple is the output: where f sends it, in the w-plane.' },
  { key: 'ramp', text: 'Dark to bright is time, from t = 0 to t = 1. Input and output run on one clock.' },
  { key: 'arg-home', text: 'A solid arc is Arg z: the one angle we agreed to use, in (−π, π].' },
  { key: 'arg-ghost', text: 'Faint arcs are the other members of arg z (θ ± 2π, θ ± 4π, …); the solid arc is Arg z.' },
  { key: 'seam', text: 'A dashed grey ray is the seam: the negative real axis, where Arg jumps from π to −π.' },
  { key: 'threads', text: 'The marks in the menu show which story threads pass through a place.' },
];
const KEY_T2 = [
  { key: 'cart', text: 'Blue is additive: x and y, the terms you add, the strip that e^z reads. Sums and slides.' },
  { key: 'polar', text: 'Orange is multiplicative: r and θ, the modulus you test, the circle e^z writes. Turns and stretches.' },
  { key: 'input', text: 'Green is what goes in: the point z, the path C, each small step Δz.' },
  { key: 'output', text: 'Purple is the running total: the partial sum Sₙ, the integral so far, the image w.' },
  { key: 'ramp', text: 'Dark to bright is the clock: n along a series, t along a path.' },
  { key: 'bad', text: 'A red cross is a singular point (a “bad point”): where the function is not analytic. It sets the radius of the disk and decides every loop.' },
  { key: 'seam', text: 'A dashed grey ray is the branch cut of Log: the seam from Test 1, where Arg jumps by 2π.' },
  { key: 'arg-ghost', text: 'Faint copies are the other values: z ± 2πi all have the same e^z; log z is the whole column of them.' },
  { key: 'threads', text: 'The marks in the menu show which story threads pass through a place.' },
];

const KEY_RH = [
  { key: 'cart', text: 'Blue is additive: σ and t, the two parts of s. Sums and slides.' },
  { key: 'polar', text: 'Orange is multiplicative: the length n^(−σ) and the turn −t ln n of one arrow.' },
  { key: 'input', text: 'Green is what goes in: the point s you drag, the path of a loop.' },
  { key: 'output', text: 'Purple is the running total: the partial sum of ζ, the centre of the spiral.' },
  { key: 'ramp', text: 'Dark to bright is the clock: n along the walk, t up the critical line.' },
  { key: 'bad', text: 'A red cross is a singular point: the pole of ζ at s = 1, or a zero of ζ seen as a pole of ζ′/ζ.' },
  { key: 'threads', text: 'The marks in the menu show which story threads pass through a place.' },
];

export const FOCI = [
  {
    id: 't1', enabled: true,
    label: 'Test 1', short: 'Test 1', aria: 'Test 1 focus: Chapters 1 to 3',
    title: 'One Point, Two Addresses',
    tagline: 'Chapters 1 to 3. A complex number is a place and a move.',
    footer: 'A study map for MAT 412 Test 1, Chapters 1 to 3. It runs in your browser and works offline.',
    home: './stations/home.js',
    threads: ['T1', 'T2', 'T3'],
    parts: [
      { part: 'I', title: 'The point', note: 'Chapter 1', stations: ['home', 'addresses', 'arithmetic', 'distance', 'staircase', 'powers', 'roots'] },
      { part: 'II', title: 'Curves and sets', note: 'Chapter 1', stations: ['curves', 'sets'] },
      { part: 'III', title: 'Motions', note: 'Chapter 2', stations: ['mappings', 'linear', 'powermap', 'principal-root', 'branches', 'reciprocal', 'limits'] },
      { part: 'IV', title: 'Zoom', note: 'Chapter 3', stations: ['derivative', 'cauchy-riemann'] },
      { part: 'V', title: 'The diary and the index', note: 'Lab, 4D, problems', stations: ['lab', 'graph4d', 'problems', 'mindmap'] },
      { part: 'XI', title: 'Explore', note: 'Moving pictures', stations: EXPLORE },
    ],
    colourKey: KEY_T1,
  },
  {
    id: 't2', enabled: true,
    label: 'Test 2', short: 'Test 2', aria: 'Test 2 focus: Chapters 4 to 6',
    title: 'Every Sum Is a Walk',
    tagline: 'Chapters 4 to 6. Add up small steps and ask where the walk ends.',
    footer: 'A study map for MAT 412 Test 2, Chapters 4 to 6. It runs in your browser and works offline.',
    home: './stations/t2-home.js',
    threads: ['T4', 'T5', 'T6'],
    parts: [
      { part: 'VI', title: 'Walks that settle', note: 'Chapter 4', stations: ['home', 'sequences', 'series', 'disk'] },
      { part: 'VII', title: 'The address trade', note: 'Chapter 5', stations: ['exp', 'log'] },
      { part: 'VIII', title: 'Walks along paths', note: '6.1, 6.2', stations: ['tintegral', 'contour', 'ml'] },
      { part: 'IX', title: 'Loops and singular points', note: '6.3–6.6', stations: ['goursat', 'ftc', 'cif', 'liouville'] },
      { part: 'X', title: 'The toolkit', note: 'Tools', stations: T2_TOOLS },
      { part: 'XI', title: 'Explore', note: 'Moving pictures', stations: EXPLORE },
    ],
    colourKey: KEY_T2,
  },
  {
    id: 'all', enabled: true,
    label: 'Whole class', short: 'Final', aria: 'Whole class focus: the final exam, Chapters 1 to 6',
    title: 'One Point, Two Addresses, One Walk', titleShort: 'Whole class: one walk',
    tagline: 'The whole class. Test 1 builds the point and the motion; Test 2 adds them up.',
    footer: 'A study map for the MAT 412 final: Test 1 and Test 2 together, Chapters 1 to 6. It runs in your browser and works offline.',
    home: './stations/all-home.js',
    threads: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
    parts: [
      { part: 'I', title: 'The point', note: 'Chapter 1', stations: ['home', 'addresses', 'arithmetic', 'distance', 'staircase', 'powers', 'roots'] },
      { part: 'II', title: 'Curves and sets', note: 'Chapter 1', stations: ['curves', 'sets'] },
      { part: 'III', title: 'Motions', note: 'Chapter 2', stations: ['mappings', 'linear', 'powermap', 'principal-root', 'branches', 'reciprocal', 'limits'] },
      { part: 'IV', title: 'Zoom', note: 'Chapter 3', stations: ['derivative', 'cauchy-riemann'] },
      { part: 'VI', title: 'Walks that settle', note: 'Chapter 4', stations: ['sequences', 'series', 'disk'] },
      { part: 'VII', title: 'The address trade', note: 'Chapter 5', stations: ['exp', 'log'] },
      { part: 'VIII', title: 'Walks along paths', note: '6.1, 6.2', stations: ['tintegral', 'contour', 'ml'] },
      { part: 'IX', title: 'Loops and singular points', note: '6.3–6.6', stations: ['goursat', 'ftc', 'cif', 'liouville'] },
      { part: 'X', title: 'The toolkit', note: 'Both tests', stations: [...T2_TOOLS, 'lab', 'graph4d', 'problems'] },
      { part: 'XI', title: 'Explore', note: 'Moving pictures', stations: EXPLORE },
    ],
    colourKey: KEY_T2,
  },
  {
    // Experimental. Data: js/data/rh/*. The eleven places are rendered by the generic place page.
    id: 'rh', enabled: true, experimental: true,
    label: 'Riemann Hypothesis', short: 'RH', badge: 'experimental', badgeShort: 'exp', aria: 'Riemann Hypothesis focus (experimental)',
    title: RH_STORY.title, titleShort: 'Riemann Hypothesis',
    tagline: 'Experimental. The same tricks, one more walk: add the arrows n^(−s) and ask where the total is zero.',
    footer: 'An experimental map from MAT 412 to the Riemann Hypothesis. Places 1 to 9 are textbook mathematics; the 2026 proof is machine-checked, not yet explained by people.',
    home: './stations/rh-home.js',
    threads: ['T4', 'T5', 'T6'],
    parts: [
      // Same parts as RH_PARTS, with notes short enough for the menu.
      { ...RH_PARTS[0], note: 'n^(−s)', stations: ['home', ...RH_PARTS[0].stations] },
      ...RH_PARTS.slice(1).map((p, i) => ({ ...p, note: ['ζ, the mirror', 'loops, primes', 'four steps'][i] || '' })),
      { part: 'X', title: 'The toolkit', note: 'Course tools, plus RH', stations: T2_TOOLS },
      { part: 'XI', title: 'Explore', note: 'Moving pictures', stations: EXPLORE },
    ],
    colourKey: KEY_RH,
  },
];

// Bridges: how a Test 1 place feeds a Test 2 place. Drawn on the Final map and listed on each T2 place ("From Test 1").
export const BRIDGES = [
  { from: 'addresses', to: 'exp', thread: 'T5', why: 'e^z takes the Cartesian address (x, y) of its input and writes it as the polar address (r, θ) = (e^x, y) of its output.' },
  { from: 'staircase', to: 'log', thread: 'T5', why: 'log z = ln|z| + i arg z. The staircase of angles is the imaginary part of log; Arg picks Log.' },
  { from: 'branches', to: 'log', thread: 'T6', why: 'The seam of a root branch is the branch cut of Log: the same jump of 2π in the angle.' },
  { from: 'powers', to: 'exp', thread: 'T5', why: 'De Moivre is (e^{iθ})ⁿ = e^{inθ}: the rule exp(a)exp(b) = exp(a + b) used n times.' },
  { from: 'distance', to: 'ml', thread: 'T4', why: 'The triangle inequality bounds |z + 1| on a circle; ML is the triangle inequality for an integral.' },
  { from: 'curves', to: 'contour', thread: 'T4', why: 'A parameterization z(t) from Chapter 1 is the path you integrate along: dz = z′(t) dt.' },
  { from: 'sets', to: 'disk', thread: 'T6', why: 'An open disk $D_\\rho(\\alpha)$ is where a power series converges; a domain with no holes is simply connected.' },
  { from: 'limits', to: 'sequences', thread: 'T4', why: 'The ε-disk around the limit is the same picture: now n > N plays the part of |z − z₀| < δ.' },
  { from: 'derivative', to: 'disk', thread: 'T6', why: 'A power series can be differentiated term by term inside its disk, so it is analytic there.' },
  { from: 'cauchy-riemann', to: 'goursat', thread: 'T6', why: 'Cauchy-Riemann plus Green’s theorem makes both double integrals zero: that is the proof of Cauchy-Goursat.' },
  { from: 'reciprocal', to: 'goursat', thread: 'T6', why: '1/z is analytic except at 0, the model singular point: its loop integral is 2πi.' },
  { from: 'roots', to: 'log', thread: 'T5', why: 'Solving zⁿ = c and solving e^z = w are the same move: match modulus and angle, keep every 2πk.' },
];

export function focusById(id) {
  return FOCI.find((f) => f.id === id) || null;
}
export function enabledFoci() {
  return FOCI.filter((f) => f.enabled);
}
// Ordered station ids of a focus (home first).
export function focusStations(id) {
  const f = focusById(id);
  return f ? f.parts.flatMap((p) => p.stations) : [];
}
// The focuses a station belongs to, in FOCUS_IDS order (enabled ones only).
export function fociOfStation(stationId) {
  return enabledFoci().filter((f) => f.parts.some((p) => p.stations.includes(stationId))).map((f) => f.id);
}
export { T1_PLACES, T2_PLACES, T2_TOOLS, EXPLORE };
