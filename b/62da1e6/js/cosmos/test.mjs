// js/cosmos/test.mjs — Node checks for "Inside the Map": the flash governor, the joined graph, the layout, the
// journey. Run: node js/cosmos/test.mjs
import * as G from './governor.js';
import { buildGraph, chainOf, linksOf, FUNCTION_LINKS } from './graph.js';
import { layout, turn, hexShells, fccShells, dust, MIN_BULB } from './layout.js';
import { makeStops, segments, poseAt, trajectories } from './journey.js';
import { loadData } from './data.js';

let pass = 0;
let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL', msg); } };

// ---------------------------------------------------------------- the governor
const DT = 1 / 60;
const run = (frames, tilesAt, opts) => {
  const gov = G.createGovernor(opts);
  const shown = [];
  const tilesShown = [];
  let last = null;
  for (let f = 0; f < frames; f++) {
    const tiles = tilesAt(f);
    last = gov.step(tiles, DT);
    shown.push(last.shown);
    tilesShown.push(Float32Array.from(tiles, (v) => v * last.gain));
  }
  return { shown, tilesShown, last };
};
const flat = (v) => new Float32Array(48).fill(v);

{ // a 10 Hz full-field square wave, black to white: the worst case
  const r = run(600, (f) => flat(Math.floor(f / 3) % 2 ? 1 : 0));
  const c = G.countFlashes(r.shown, DT);
  ok(c.flashes === 0, `10 Hz strobe gets through as ${c.flashes} flashes`);
  ok(Math.max(...r.shown) <= G.MEAN_CAP + 1e-6, 'strobe breaks the brightness cap');
  ok(c.maxStep < G.FLASH_STEP, `strobe frame step ${c.maxStep}`);
}
{ // a 3 Hz and a 1 Hz square wave
  for (const hz of [1, 2, 3, 5, 15, 30]) {
    const half = Math.max(1, Math.round(60 / hz / 2));
    const r = run(900, (f) => flat(Math.floor(f / half) % 2 ? 0.9 : 0.02));
    const c = G.countFlashes(r.shown, DT);
    ok(c.worstPerSecond <= 2, `${hz} Hz square wave: ${c.worstPerSecond} flashes in a second`);
    // every tile, counted on its own
    let worstTile = 0;
    for (let t = 0; t < 48; t += 7) worstTile = Math.max(worstTile, G.countFlashes(r.tilesShown.map((a) => a[t]), DT).worstPerSecond);
    ok(worstTile <= 2, `${hz} Hz square wave: a tile flashes ${worstTile} times in a second`);
  }
}
{ // the rise limit: no rise of 0.10 in under 350 ms, on any input
  let s = 12345;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const r = run(1200, () => flat(rnd()));
  const win = Math.floor(0.35 / DT);
  let worst = 0;
  for (let i = win; i < r.shown.length; i++) worst = Math.max(worst, r.shown[i] - r.shown[i - win]);
  ok(worst <= G.FLASH_STEP + 1e-6, `random frames: the mean rose ${worst.toFixed(4)} in 350 ms`);
  ok(Math.max(...r.shown) <= G.MEAN_CAP + 1e-6, 'random frames break the cap');
}
{ // a slow, dim swell passes through untouched once the opening fade is over
  const r = run(900, (f) => flat(0.12 + 0.05 * Math.sin(f * DT * 2 * Math.PI * 0.2)));
  ok(r.last.gain > 0.999 && r.last.calm > 0.999 && !r.last.clamped, `a calm picture is clamped: gain ${r.last.gain}`);
}
{ // a bright picture is held at the cap
  const r = run(600, () => flat(0.9));
  ok(Math.abs(r.last.shown - G.MEAN_CAP) < 1e-3, `cap holds at ${r.last.shown}`);
}
{ // local flicker over 30% of the view, 4 Hz, while the mean stays low: the governor must clamp and dim
  const r = run(600, (f) => { const t = flat(0.02); const on = Math.floor(f / 7) % 2; for (let i = 0; i < 15; i++) t[i] = on ? 0.7 : 0.02; return t; });
  ok(r.last.clamped && r.last.calm < 0.05, `local flicker is not clamped: calm ${r.last.calm}`);
  // after the clamp has bitten, count flashes per tile over the last five seconds
  let worstTile = 0;
  let area = 0;
  for (let t = 0; t < 48; t++) {
    const c = G.countFlashes(r.tilesShown.slice(300).map((a) => a[t]), DT).worstPerSecond;
    worstTile = Math.max(worstTile, c);
    if (c > 0) area++;
  }
  ok(worstTile <= 3 && area / 48 <= G.MAX_AREA + 0.07, `local flicker after clamp: ${worstTile} flashes a second over ${(area / 48).toFixed(2)} of the view`);
}
{ // red: one red transition and the governor clamps
  const gov = G.createGovernor();
  const red = new Uint8Array(48).fill(1);
  let res = null;
  const out = [];
  for (let f = 0; f < 600; f++) { res = gov.step(flat(f % 60 < 30 ? 0.05 : 0.29), DT, red); out.push(res.shown); }
  ok(res.clamped && res.calm === 0, 'a red flash is not clamped');
  ok(G.countFlashes(out.slice(120), DT).flashes === 0, 'red flashing goes on after the clamp');
}
{ // tiles from pixels
  const px = new Uint8Array(16 * 12 * 4).fill(255);
  for (let i = 0; i < px.length; i += 4) { px[i + 1] = 0; px[i + 2] = 0; }
  const t = G.tilesFromRGBA(px, 16, 12);
  ok(Math.abs(t.mean - 0.2126) < 1e-3 && t.red.every((v) => v === 1), 'pure red is read as red at luminance 0.2126');
  ok(Math.abs(G.relLum(1, 1, 1) - 1) < 1e-9 && G.relLum(0, 0, 0) === 0, 'relLum ends');
}
{ // the effect limits hold for every dial setting, and for nonsense
  for (const k of [-1, 0, 0.25, 0.5, 1, 7, NaN, Infinity]) {
    for (const c of [0, 0.5, 1, 9]) {
      const e = G.clampEffects(k, c);
      for (const key of Object.keys(G.LIMITS)) if (key in e && key !== 'trailKeepMin') ok(Number.isFinite(e[key]) && e[key] <= G.LIMITS[key] + 1e-9 && e[key] >= 0, `effect ${key} = ${e[key]} at dial ${k}`);
      ok(e.trailKeep >= G.LIMITS.trailKeepMin, 'trail too short');
      ok(e.foldMix <= 0.75 && e.fieldContrast <= G.LIMITS.fieldContrast, 'fold or field out of range');
    }
  }
  const lo = G.clampEffects(0);
  const hi = G.clampEffects(1);
  ok(lo.rollAmp < 0.1 && lo.warp < 0.004 && lo.speed < 0.2 && hi.speed > lo.speed * 4, 'the low end of the dial is not gentle');
  // the breathing can never itself be a flash: fastest and deepest, it is one cycle in 2.86 s
  ok(G.LIMITS.breathHz * 2 <= 1 / (G.EASE_MS / 1000), 'breathing faster than the easing rule');
}

// ---------------------------------------------------------------- the graph and the layout
const data = await loadData();
const graph = buildGraph(data);
const lay = layout(graph);
const N = graph.nodes;
console.log(`graph: ${N.length} nodes, ${graph.edges.length} edges (${graph.edges.filter((e) => e.kind === 'cross').length} joins between maps)`);
ok(N.length > 700, 'too few nodes');
ok(graph.edges.filter((e) => e.kind === 'cross').length > 100, 'too few joins');
ok(N.filter((n) => n.src === 'atlas').length === 504, 'not all 504 atlas statements are in');
ok(N.filter((n) => n.src === 'alg' && n.kind === 'leaf').length === 56, 'not all 56 forms are in');
ok(N.filter((n) => n.src === 'idea' && n.kind === 'leaf').length === data.concepts.length, 'not every concept is in');
// one graph: everything reachable from everything
const hops = graph.hops('i.cif');
ok(hops.every((d) => d >= 0), 'the graph is not one piece');
// without parent links: how much of it the edges alone join
{
  const seenSet = new Set([graph.byKey.get('i.cif').i]);
  const q = [...seenSet];
  for (let h = 0; h < q.length; h++) for (const nb of graph.neighbours(q[h])) if (!seenSet.has(nb.j)) { seenSet.add(nb.j); q.push(nb.j); }
  const srcs = new Set(q.map((i) => N[i].src));
  console.log(`edges alone join ${q.length} nodes from maps: ${[...srcs].join(', ')}`);
  ok(srcs.has('idea') && srcs.has('alg') && srcs.has('atlas'), 'the edges do not join the three maps');
}

let nan = 0;
for (let i = 0; i < lay.pos.length; i++) if (!Number.isFinite(lay.pos[i])) nan++;
for (let i = 0; i < lay.rad.length; i++) if (!(lay.rad[i] > 0)) nan++;
ok(nan === 0, `${nan} bad numbers in the layout`);
const P = (i) => [lay.pos[3 * i], lay.pos[3 * i + 1], lay.pos[3 * i + 2]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let outside = 0;
let overlap = 0;
let worstOut = 0;
for (const n of N) {
  if (n.parent >= 0) {
    const over = dist(P(n.i), P(n.parent)) + lay.rad[n.i] - lay.rad[n.parent];
    if (over > 1e-6) { outside++; worstOut = Math.max(worstOut, over / lay.rad[n.parent]); }
  }
  for (let a = 0; a < n.children.length; a++) for (let b = a + 1; b < n.children.length; b++) {
    const ca = n.children[a];
    const cb = n.children[b];
    if (dist(P(ca), P(cb)) < (lay.rad[ca] + lay.rad[cb]) * 0.999) { overlap++; if (overlap < 6) console.log('overlap', N[ca].key, N[cb].key, dist(P(ca), P(cb)), lay.rad[ca] + lay.rad[cb]); }
  }
}
ok(outside === 0, `${outside} children reach outside their parent (worst ${worstOut.toFixed(3)})`);
ok(overlap === 0, `${overlap} pairs of siblings overlap`);
ok(Math.min(...N.filter((n) => n.depth === 1).map((n) => lay.rad[n.i])) >= MIN_BULB - 1e-9, 'a top body is smaller than MIN_BULB');
console.log(`layout: radii from ${Math.min(...lay.rad).toExponential(2)} to ${Math.max(...lay.rad)}; depth ${Math.max(...N.map((n) => n.depth))}`);
ok(hexShells(7).length === 7 && Math.abs(Math.hypot(...hexShells(7)[6]) - 2) < 1e-9, 'hex shell');
ok(fccShells(13).length === 13 && Math.abs(Math.hypot(...fccShells(13)[12]) - 2) < 1e-9, 'close-packed shell');
ok(dust(3000).every(Number.isFinite), 'dust');

// the 5D turn: no turn is the plan; a quarter turn puts the axis value on x
for (const ax of graph.axes) {
  const v = graph.axisValues(ax.id, 'i.cif');
  ok(v.every((x) => Number.isFinite(x) && x >= -1 && x <= 1), `axis ${ax.id} out of range`);
  const spread = Math.max(...v) - Math.min(...v);
  ok(spread > 0.8, `axis ${ax.id} barely spreads (${spread})`);
}
{
  const a = graph.axisValues('settled');
  const b = graph.axisValues('year');
  const t0 = turn(lay, a, b, 0, 0);
  ok(t0.every((v, i) => Math.abs(v - lay.pos[i]) < 1e-6), 'no turn changes the plan');
  const t1 = turn(lay, a, b, Math.PI / 2, Math.PI / 2);
  const rh = graph.byKey.get('w.goldbach') || N.find((n) => n.status === 'open');
  const th = N.find((n) => n.status === 'proved');
  ok(t1[3 * rh.i] < t1[3 * th.i], 'after a quarter turn an open problem is not left of a proved one');
  // a rotation keeps lengths: x^2 + A^2 is the same before and after
  const i = th.i;
  const x0 = lay.pos[3 * i] + 0.45;
  const A = a[i] * 0.85;
  const ang = 0.7;
  const tt = turn(lay, a, b, ang, 0);
  const x1 = tt[3 * i] + 0.45;
  const A1 = -x0 * Math.sin(ang) + A * Math.cos(ang);
  ok(Math.abs(x0 * x0 + A * A - (x1 * x1 + A1 * A1)) < 1e-5, 'the turn is not a rotation');
}

// links to the real stations
{
  const reg = await import('../registry.js');
  const ids = new Set((reg.ALL_STATIONS || reg.STATIONS).map((s) => s.id));
  let bad = 0;
  let count = 0;
  for (const n of N) for (const l of linksOf(graph, n, 't2')) {
    count++;
    const m = /^#(t1|t2|all|rh)\/([a-z0-9-]+?)(?:-(.+))?$/.exec(l.href);
    const whole = l.href.replace(/^#[a-z0-9]+\//, '');
    const st = [...ids].filter((id) => whole === id || whole.startsWith(id + '-')).sort((x, y) => y.length - x.length)[0];
    if (!m || !st) { bad++; if (bad < 5) console.log('bad link', n.key, l.href); }
  }
  ok(bad === 0, `${bad} of ${count} card links do not name a station`);
  for (const k of Object.keys(FUNCTION_LINKS)) ok(graph.byKey.has(k), `function link for a missing node ${k}`);
  const fns = new Set(data.functions.map((f) => f.id));
  for (const v of Object.values(FUNCTION_LINKS)) if (v.volume) ok(fns.has(v.volume), `no function ${v.volume}`);
}

// the journey
for (const t of trajectories(data.threads)) {
  const next = makeStops(graph, t.id, () => 0.5);
  const stops = Array.from({ length: 40 }, next);
  ok(stops.every((i) => Number.isInteger(i) && i > 0 && i < N.length), `trajectory ${t.id} gives a bad stop`);
  ok(new Set(stops).size > 3, `trajectory ${t.id} does not move`);
}
{
  const stop = graph.byKey.get('w.cauchy-theorem').i;
  const chain = chainOf(graph, stop).slice(1);
  const poseOf = (i) => ({ c: P(i), d: lay.rad[i] * 3 });
  const home = { c: [lay.home.x, lay.home.y, lay.home.z], d: 4 };
  const segs = segments(chain, poseOf, home, lay.rad[stop], lay.home.r, home.d);
  ok(segs.length === chain.length + 1 && segs[segs.length - 1].inner, 'segments');
  let prev = Infinity;
  let mono = true;
  for (const s of segs) for (let u = 0; u <= 1.0001; u += 0.1) { const p = poseAt(s, u); if (!(p.d <= prev + 1e-12) || !p.c.every(Number.isFinite)) mono = false; prev = p.d; }
  ok(mono, 'the dive does not always travel inward');
  // the seam: the last pose, seen from the inner plan, is the home pose
  const last = segs[segs.length - 1];
  ok(Math.abs(last.d1 / last.scale - home.d) < 1e-9, 'the loop has a seam');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
