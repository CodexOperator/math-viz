// tools/check-map.mjs — checks the pure maths behind the maps (js/map/*.js). No browser needed.
//   node tools/check-map.mjs [--quiet]
import { cardioid, inCardioid, cardioidBulb, subBulb, fractions, walkBulbs, arrange, escapeTime, period, BIG_BULBS } from '../js/map/mandelbrot.js';
import { sdf, edgeGeom, labelSpot } from '../js/map/edges.js';
import { levelFromScale, approach, geoAt, reach, fitScale } from '../js/map/levels.js';
import { ringRadius, bestRotation, chainSlot } from '../js/map/layouts.js';
import { projector, tracePath, circleD, ringD, flightAt } from '../js/map/project.js';
import { partsOf, stepsOf, refTitle } from '../js/map/parts.js';
import { hexPack, hcpPack, ringPack, hug, SPACING } from '../js/map/pack.js';
import { unitOf, bundleEdges, bundleWeight, bendOf } from '../js/map/bundle.js';
import { hits, routeAround } from '../js/map/route.js';
import { curveGeom, ctrlOf, headD, lerpShape } from '../js/map/edges.js';
import { poseFor } from '../js/map/project.js';
import { isMapRoute } from '../js/map/through.js';
import { degrees, components, bridgesAndCuts, eulerTrail, crossings, planarBound } from '../js/map/graph.js';
import { stripPack } from '../js/map/pack.js';
import { LOOSE, createGroup, release, gather, step, advance, settle, setRadii, setOffset, offsetHere, pin, unpin, shrink, energy, worstOverlap } from '../js/map/loose.js';
import { NODES } from '../js/data/algebra/index.js';
import { ALGEBRA_FAMILIES, MORPH_LINKS } from '../js/data/morph-links.js';

const quiet = process.argv.includes('--quiet');
let n = 0;
const fails = [];
let lastT = Date.now();
const ok = (cond, msg) => { n++; const ms = Date.now() - lastT; lastT = Date.now(); if (!cond) fails.push(msg); if (!quiet) console.log(`  ${cond ? 'ok' : 'FAIL'}  ${msg}${ms > 1500 ? `  [${ms} ms]` : ''}`); };
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

// ---- the Mandelbrot geometry
{
  const b = cardioidBulb(1, 2);
  ok(near(b.x, -1) && near(b.y, 0) && near(b.r, 0.25), 'the 1/2 bulb is the disc of centre -1 and radius 1/4');
  ok(near(Math.cos(b.root), 1) && near(Math.sin(b.root), 0, 1e-9), 'the 1/2 bulb hangs on the cardioid at its right-hand point');
  const c = cardioid(Math.PI);
  ok(near(c.x, -0.75) && near(c.y, 0), 'the cardioid meets the 1/2 bulb at -3/4');
  ok(inCardioid(0, 0) && inCardioid(-0.7, 0) && !inCardioid(-0.76, 0) && !inCardioid(0.3, 0.5), 'inCardioid tells inside from outside');
  const fr = fractions(9).map((f) => `${f.p}/${f.q}`).join(' ');
  ok(fr === '1/2 1/3 2/3 1/4 3/4 2/5 3/5 1/5 4/5', `the first nine fractions, largest bulb first (${fr})`);
  // The bulbs on the cardioid are where the set really has a component of period q, and so are the bulbs of the 1/2 bulb
  // (an exact disc). Further down the circles are approximations: report how many centres still land in the right component.
  let bad = 0;
  let count = 0;
  for (const [p, q] of [...BIG_BULBS, [1, 5], [1, 6], [3, 7]]) {
    const B = cardioidBulb(p, q);
    count++;
    if (period(B.x, B.y) !== q) bad++;
    for (let a = 0; a < 6; a++) { count++; if (period(B.x + 0.7 * B.r * Math.cos(a), B.y + 0.7 * B.r * Math.sin(a)) !== q) bad++; }
  }
  ok(bad === 0, `the bulbs on the cardioid sit in components of the right period (${count - bad} of ${count} points)`);
  const half = cardioidBulb(1, 2);
  let badHalf = 0;
  for (const f of fractions(9)) { const S = subBulb(half, f.p, f.q); if (period(S.x, S.y) !== 2 * f.q) badHalf++; }
  ok(badHalf === 0, 'the bulbs of the 1/2 bulb sit in components of period 2q');
  let deep = 0;
  let deepAll = 0;
  for (const [p, q] of BIG_BULBS.slice(1)) for (const f of fractions(9)) { const S = subBulb(cardioidBulb(p, q), f.p, f.q); deepAll++; if (period(S.x, S.y) === q * f.q) deep++; }
  if (!quiet) console.log(`  note  further down the circles only approximate the set: ${deep} of ${deepAll} second-level centres land in the true component`);
  // Points just past a bulb, away from its parent and its own bulbs, escape.
  let out = 0;
  for (const [p, q] of BIG_BULBS) { const B = cardioidBulb(p, q); const a = B.root + Math.PI + 0.9; if (escapeTime(B.x + 1.25 * B.r * Math.cos(a), B.y + 1.25 * B.r * Math.sin(a), 3000) === 3000) out++; }
  ok(out === 0, 'a point a quarter radius outside a bulb escapes');
  let seen = 0;
  walkBulbs((bulb, depth) => { seen++; return depth < 1 && bulb.q <= 3; }, 5);
  ok(seen === 9 + 3 * 9, `walkBulbs visits the cardioid's bulbs and the bulbs of those it is told to open (${seen})`);
}

// ---- the arrangement of the algebra map on the set
{
  const groups = ALGEBRA_FAMILIES.filter((f) => f.id !== 'complex').map((f) => ({ id: f.id, items: NODES.filter((x) => x.family === f.id).map((x) => x.id) }));
  const inside = { id: 'complex', items: NODES.filter((x) => x.family === 'complex').map((x) => x.id) };
  const L = arrange(groups, inside);
  ok(L.item.size === NODES.length && L.family.size === ALGEBRA_FAMILIES.length, `every family and every form has a place (${L.family.size} families, ${L.item.size} forms)`);
  const sizes = groups.map((g) => ({ n: g.items.length, r: L.family.get(g.id).r })).sort((a, b) => b.r - a.r);
  ok(sizes.every((s, i) => i === 0 || s.n <= sizes[i - 1].n || Math.abs(s.r - sizes[i - 1].r) < 1e-9), 'larger families sit on larger bulbs');
  const items = [...L.item.entries()];
  let overlap = 0;
  let worst = Infinity;
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i][1];
    const b = items[j][1];
    const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
    worst = Math.min(worst, gap / Math.min(a.r, b.r));
    if (gap < -1e-9) overlap++;
  }
  ok(overlap === 0, `no two forms overlap (smallest gap ${worst.toFixed(3)} of the smaller radius)`);
  let outside = 0;
  for (const id of inside.items) { const c = L.item.get(id); for (let a = 0; a < 24; a++) if (!inCardioid(c.x + c.r * Math.cos((a * Math.PI) / 12), c.y + c.r * Math.sin((a * Math.PI) / 12))) outside++; }
  ok(outside === 0, 'the complex forms lie inside the cardioid');
  // Parts and steps: the bulbs of a form's bulb do not overlap each other.
  let clash = 0;
  for (const [, c] of items) {
    const parts = fractions(12).map((f) => subBulb(c, f.p, f.q));
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (Math.hypot(parts[i].x - parts[j].x, parts[i].y - parts[j].y) < (parts[i].r + parts[j].r) * 0.999) clash++;
  }
  ok(clash === 0, 'twelve parts on a form do not overlap');
}

// ---- edges
{
  const tile = { x: 0, y: 0, hw: 85, hh: 43, r: 22 };
  const circle = { x: 300, y: 120, hw: 61, hh: 61, r: 61 };
  ok(near(sdf(85, 0, tile), 0) && near(sdf(0, -43, tile), 0) && sdf(0, 0, tile) < 0 && near(sdf(300 + 61, 120, circle), 0), 'sdf is zero on the border of a tile and of a circle');
  let worst = 0;
  for (let i = 0; i < 40; i++) {
    const a = { x: 0, y: 0, hw: 85, hh: 43, r: 22 };
    const b = { x: 400 * Math.cos(i), y: 400 * Math.sin(i * 1.7) + 30, hw: 61, hh: 61, r: 61 };
    if (Math.hypot(b.x, b.y) < 200) continue;
    const g = edgeGeom(a, b, 0.13, i % 2 === 1, 6);
    worst = Math.max(worst, Math.abs(sdf(g.p.x, g.p.y, a) - 1), Math.abs(sdf(g.q.x, g.q.y, b) - 6.5));
  }
  ok(worst < 0.01, `an edge starts on one border and stops an arrowhead short of the other (off by ${worst.toFixed(4)})`);
  const a = { x: 0, y: 0, hw: 60, hh: 60, r: 60 };
  const b = { x: 400, y: 0, hw: 60, hh: 60, r: 60 };
  const g = edgeGeom(a, b, 0.13, false, 6);
  const blocker = { x: g.mx, y: g.my, hw: 50, hh: 30, r: 10 };
  const spot = labelSpot(g, [a, b, blocker], 16);
  ok(sdf(spot.x, spot.y, blocker) >= 15 && sdf(spot.x, spot.y, a) >= 15 && sdf(spot.x, spot.y, b) >= 15, 'a label moves off a node that sits on the middle of its edge');
  const free = labelSpot(g, [a, b], 16);
  ok(near(free.x, g.mx, 1e-6) && near(free.y, g.my, 1e-6), 'a label with room stays at the middle of its edge');
}

// ---- levels
{
  const cuts = [0.47, 1.25, 1.9];
  ok([0.1, 0.5, 1.3, 2, 9].map((e) => levelFromScale(e, cuts)).join('') === '01233', 'levels follow the scale');
  ok(levelFromScale(0.48, cuts, 0) === 0 && levelFromScale(0.51, cuts, 0) === 1 && levelFromScale(0.46, cuts, 1) === 1 && levelFromScale(0.43, cuts, 1) === 0, 'a level only changes once the scale is clearly past the cut');
  ok(levelFromScale(5, cuts, 0) === 3 && levelFromScale(0.01, cuts, 3) === 0, 'a big jump in scale is a big jump in level');
  ok(approach(1, 3, 0.5) === 1.5 && approach(2.8, 3, 0.5) === 3 && approach(3, 1, 0.5) === 2.5, 'approach moves by one step and lands exactly');
  const rows = [{ w: 170, h: 86, r: 22 }, { w: 122, h: 122, r: 61 }];
  ok(near(reach(rows[1]), 61) && reach(rows[0]) > 85 && reach(rows[0]) < 96 && near(geoAt(rows, 0.5).w, 146) && near(geoAt(rows, 7).w, 122), 'shapes blend between levels, and reach is the circle that holds one');
  ok(near(fitScale(61, rows[1], 1), 1), 'a circle fits its own radius at scale 1');
}

// ---- rings and chains
{
  let tight = 0;
  for (let c = 1; c <= 14; c++) {
    const R = ringRadius(c, 61, 25, 18, 10);
    if (R < 61 + 18 + 25 - 1e-9) tight++;
    if (c > 1 && 2 * R * Math.sin(Math.PI / c) < 2 * 25 + 10 - 1e-9) tight++;
  }
  ok(tight === 0, 'a ring of parts grows with their number: neighbours keep their gap');
  ok(ringRadius(12, 61, 25) > ringRadius(6, 61, 25), 'twelve parts get a wider ring than six');
  const rot = bestRotation(4, [0, Math.PI / 2, Math.PI, -Math.PI / 2]);
  ok(near(((rot % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2), Math.PI / 4, 0.2), 'parts sit between the lines that leave a node');
  let hit = 0;
  for (const m of [1, 3, 7, 12]) {
    const pts = [];
    for (let i = 0; i < m; i++) { const s = chainSlot(i, m, 12, 0.4, 10, 140); pts.push({ x: s.radius * Math.cos(s.angle), y: s.radius * Math.sin(s.angle) }); if (s.radius < 140 + 10) hit++; }
    for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < 20) hit++;
  }
  ok(hit === 0, 'the steps of a chain do not overlap each other or the ring');
}

// ---- projection and curves
{
  const flat = projector({ k: 2, x: 10, y: -5, w: 800, h: 600 });
  const p = flat(3, 4, 99);
  ok(p.x === 16 && p.y === 3 && p.s === 2 && p.ok, 'the flat projector is screen = k * world + offset');
  const view = { k: 2, x: 10, y: -5, w: 800, h: 600 };
  const tiny = projector({ ...view, yaw: 1e-7, pitch: -1e-7 });
  const q = tiny(3, 4, 0);
  ok(near(q.x, 16, 1e-3) && near(q.y, 3, 1e-3) && near(q.s, 2, 1e-3), 'a camera that has barely turned shows the flat picture');
  const cam = projector({ ...view, yaw: 0.4, pitch: -0.7 });
  const mid = cam((400 - 10) / 2, (300 + 5) / 2, 0);
  ok(near(mid.x, 400, 1e-9) && near(mid.y, 300, 1e-9) && near(mid.s, 2, 1e-9), 'the map turns about the middle of the frame');
  const lifted = cam((400 - 10) / 2, (300 + 5) / 2, -50);
  ok(lifted.y < 300 && lifted.s > 2 && lifted.depth < 0, 'a lifted point rises, grows and comes forward');
  const top = cam((400 - 10) / 2, 0, 0);
  ok(top.depth > 0 && top.s < 2, 'with the map tilted back, its top is further away');
  // A circle far bigger than the frame: the traced points near the frame are on the circle, and stay few.
  const R = 4e6;
  const cx = 400 - R * Math.cos(0.3);
  const cy = 300 - R * Math.sin(0.3);
  const pts = tracePath((t) => ({ x: cx + R * Math.cos(2 * Math.PI * t), y: cy + R * Math.sin(2 * Math.PI * t) }), 24, 800, 600);
  const inFrame = pts.filter((s) => s.x > -20 && s.x < 820 && s.y > -20 && s.y < 620);
  const off = Math.max(...inFrame.map((s) => Math.abs(Math.hypot(s.x - cx, s.y - cy) - R)));
  ok(inFrame.length > 20 && off < 0.01 && pts.length < 600, `a huge circle is traced finely where it crosses the frame (${inFrame.length} points in it, ${pts.length} in all)`);
  ok(pts.every((s) => Math.abs(s.x) <= 2e5 && Math.abs(s.y) <= 2e5), 'far points are clamped to numbers an SVG path can hold');
  ok(circleD(-500, 300, 100, 800, 600) === '' && circleD(400, 300, 100, 800, 600).startsWith('M300 300a100 100') && circleD(cx, cy, R, 800, 600).startsWith('M'), 'circleD skips what cannot be seen and draws the rest');
  ok(ringD((t) => ({ x: 400 + 50 * Math.cos(2 * Math.PI * t), y: 300 + 50 * Math.sin(2 * Math.PI * t) }), 8, 800, 600).endsWith('Z'), 'ringD closes its path');
  const A = { x: 0, y: 0, k: 1, yaw: 0, pitch: 0 };
  const B = { x: 900, y: -300, k: 5000, yaw: 1, pitch: -0.5 };
  const f0 = flightAt(A, B, 0, 0.3);
  const f1 = flightAt(A, B, 1, 0.3);
  const fm = flightAt(A, B, 0.5);
  ok(near(f0.x, 0) && near(f0.k, 1) && near(f1.x, 900) && near(f1.y, -300) && near(f1.k, 5000) && near(f1.yaw, 1), 'a flight starts and ends on its poses');
  ok(Math.abs((B.x - fm.x) * fm.k) < 900 && near(flightAt(B, A, 1).x, 0) && near(flightAt(B, A, 0).k, 5000), 'on the way in, the target is already near the middle of the screen');
}

// ---- the parts of every form
{
  let parts = 0;
  let steps = 0;
  const raw = [];
  const looksRaw = (t) => !t || /^[a-z0-9]+(-[a-z0-9]+)+$/.test(t) || /\$/.test(t);
  let max = 0;
  for (const node of NODES) {
    const ps = partsOf(node, 't2');
    max = Math.max(max, ps.length);
    for (const p of ps) {
      parts++;
      if (looksRaw(p.title)) raw.push(`${node.id}: ${p.kind} "${p.title}"`);
      const ss = stepsOf(p, 't2');
      if ((ss ? ss.length : 0) !== p.steps && p.kind !== 'concept') raw.push(`${node.id}: ${p.kind} "${p.title}" says ${p.steps} steps, has ${ss ? ss.length : 0}`);
      for (const s of ss || []) { steps++; if (looksRaw(s.title)) raw.push(`${node.id} > ${p.title}: ${s.kind} "${s.title}"`); }
    }
  }
  ok(raw.length === 0, `no part or step shows a raw id as its title (${parts} parts, ${steps} steps)${raw.length ? `: ${raw.slice(0, 6).join('; ')}` : ''}`);
  ok(max <= 12 && parts > 150, `a form has at most 12 parts (the most is ${max})`);
  const refs = Object.keys(MORPH_LINKS);
  const badRef = refs.filter((r) => looksRaw(refTitle(r)));
  ok(badRef.length === 0, `every linked step, trick and concept resolves to a readable title (${refs.length} refs)${badRef.length ? `: ${badRef.slice(0, 5).join(', ')}` : ''}`);
  ok(refTitle('problem:hw-9-9-9/2') === 'Homework 9.9 #9: step 2' && refTitle('proc:no-such-thing') === 'No such thing', 'an id the data layer does not know still reads as words');
}

// ---- packing: children inside their parent, like the flower of life
{
  const closest = (pts) => { let m = Infinity; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) m = Math.min(m, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y, (pts[i].z || 0) - (pts[j].z || 0))); return m; };
  const s = SPACING(0.06);
  let good = true;
  let ordered = true;
  let held = true;
  let worstR = 0;
  for (let n = 1; n <= 64; n++) {
    const p = hexPack(n, { overlap: 0.06 });
    if (p.pts.length !== n || (n > 1 && closest(p.pts) < s - 1e-9)) good = false;
    const d = p.pts.map((q) => Math.hypot(q.x, q.y));
    for (let i = 1; i < n; i++) if (d[i] < d[i - 1] - 1e-7) ordered = false;
    if (Math.max(...d) + 1 > p.R + 1e-9) held = false;
    worstR = Math.max(worstR, p.R / Math.sqrt(n));
  }
  ok(good, `hexPack: n circles for every n up to 64, no two centres closer than the chosen overlap allows (${s.toFixed(2)} radii)`);
  ok(ordered, 'hexPack: children are listed from the middle outwards, so the first child gets the most central place');
  ok(held && worstR < 1.5, `hexPack: the outline of radius R holds every child, and stays tight (R is at most ${worstR.toFixed(2)} sqrt(n))`);
  const seven = hexPack(7);
  ok(seven.centre === 'ball' && near(Math.hypot(seven.pts[0].x, seven.pts[0].y), 0) && seven.pts.slice(1).every((q) => near(Math.hypot(q.x, q.y), s, 1e-9)) && near(seven.R, s + 1), 'seven children make the flower: one in the middle, six round it');
  const three = hexPack(3);
  ok(three.pts.every((q) => near(Math.hypot(q.x, q.y), s / Math.sqrt(3), 1e-6)), 'three children rack as a triangle about the middle');
  ok(near(hexPack(19).R, 2 * s + 1, 1e-9) && near(hexPack(37).R, 3 * s + 1, 1e-9), 'full rings of 6, 12 and 18 close at 7, 19 and 37 children');
  ok(JSON.stringify(hexPack(11)) === JSON.stringify(hexPack(11)) && hexPack(9).R < hexPack(13).R, 'the packing is the same every time it is asked for, and more children never get a smaller outline');
  const turns = hexPack(7).pts.slice(1).map((q) => (Math.atan2(q.x, -q.y) + 2 * Math.PI) % (2 * Math.PI));
  ok(turns.every((v, i) => i === 0 || v > turns[i - 1]) && turns[0] < 1.1, 'among children at the same distance, the order starts near the top and goes clockwise');
  let good3 = true;
  for (let n = 1; n <= 40; n++) { const p = hcpPack(n); if (p.pts.length !== n || (n > 1 && closest(p.pts) < s - 1e-9) || p.pts.some((q) => Math.hypot(q.x, q.y, q.z) + 1 > p.R + 1e-9)) good3 = false; }
  ok(good3 && near(hcpPack(13).R, s + 1, 1e-6) && hcpPack(13).R < hexPack(13).R, 'hcpPack: close-packed layers in space; thirteen is one ball with twelve round it, tighter than the flat packing');
  const ring = ringPack(8, 0.5);
  const gaps = ring.pts.slice(1).map((q, i) => Math.hypot(q.x - ring.pts[1 + ((i + 1) % 7)].x, q.y - ring.pts[1 + ((i + 1) % 7)].y) - 2);
  ok(ring.pts.length === 8 && gaps.every((gap) => near(gap, 0.5, 1e-9)) && near(Math.hypot(ring.pts[1].x, ring.pts[1].y) - 1 - ring.pts[0].r, 0.5, 1e-9) && ring.pts[0].r > 1, 'ringPack: seven round one, the same gap between neighbours and to the hub, and the hub is the largest');
  const strip = stripPack(9, 4);
  ok(strip.pts.length === 9 && strip.pts[0].y > strip.pts[4].y && strip.pts[4].y > strip.pts[7].y && strip.pts[0].x < strip.pts[3].x && closest(strip.pts) >= s - 1e-9 && strip.pts.every((q) => Math.hypot(q.x, q.y) + 1 <= strip.R + 1e-9), 'stripPack: nine levels rack as rows of 4, 3 and 2, in order from the bottom left up');
  ok(near(hug([{ x: 0.5, y: 0, r: 0.2 }, { x: 0, y: 1.4, r: 0.3 }], 1), 1.7) && hug([{ x: 0.1, y: 0, r: 0.2 }], 1) === 1, 'hug: the outline grows to hold a child that was dragged out, and never shrinks below its own size');
}

// ---- bundles: a line ends on the coarsest thing drawn as a unit
{
  const root = { id: 'root', parent: null };
  const A = { id: 'A', parent: root };
  const B = { id: 'B', parent: root };
  const a1 = { id: 'a1', parent: A };
  const a2 = { id: 'a2', parent: A };
  const b1 = { id: 'b1', parent: B };
  const p1 = { id: 'p1', parent: a1 };
  const byId = { A, B, a1, a2, b1, p1 };
  const open = new Set([root]);
  const unit = (id) => unitOf(byId[id], (x) => open.has(x)).id;
  ok(unit('p1') === 'A' && unit('b1') === 'B', 'with every group closed, a line to anything inside a group ends on the group');
  open.add(A);
  ok(unit('p1') === 'a1' && unit('a2') === 'a2' && unit('b1') === 'B', 'open one group and lines end on the things inside it, but still on its closed neighbour (the rule is recursive)');
  open.add(a1);
  ok(unit('p1') === 'p1', 'open the next level and the line reaches the part');
  open.clear();
  open.add(root);
  const edges = [{ from: 'a1', to: 'b1' }, { from: 'a2', to: 'b1' }, { from: 'b1', to: 'a1' }, { from: 'a1', to: 'a2' }, { from: 'p1', to: 'b1' }];
  let bs = bundleEdges(edges, unit);
  ok(bs.length === 1 && bs[0].n === 4 && bs[0].a === 'A' && bs[0].fwd.join() === '0,1,4' && bs[0].back.join() === '2', 'far out, four lines between two groups are one bundle that knows both directions; the line inside one group is not drawn');
  open.add(A);
  bs = bundleEdges(edges, unit);
  ok(bs.length === 3 && bs.map((x) => x.n).sort().join() === '1,1,3' && bs.reduce((t, x) => t + x.n, 0) === 5, 'as a group opens, its bundle splits into the lines to the things inside it, and the inner line appears');
  ok(bundleEdges(edges, unit, (i) => (i === 0 ? 'lit' : '')).length === 4, 'a lit line is kept apart from the bundle it would join');
  ok(bundleWeight(1) === 1 && bundleWeight(4) > bundleWeight(2) && bundleWeight(2) > 1 && bundleWeight(1e6) <= 4, 'a bundle is drawn thicker the more lines it stands for, within reason');
  ok(bendOf('x', 'y') === -bendOf('y', 'x') && Math.abs(bendOf('x', 'y')) === 0.12, 'a pair bends the same way whichever end it is drawn from');
}

// ---- curves with a chosen control point, arrowheads, routing around a node
{
  const a = { x: 0, y: 0, hw: 30, hh: 30, r: 30 };
  const b = { x: 200, y: 40, hw: 50, hh: 50, r: 50 };
  const c = ctrlOf(a, b, 0.2);
  const gm = curveGeom(a, b, c, 0, 6);
  ok(gm.ok && near(sdf(gm.p.x, gm.p.y, a), 0, 1e-3) && near(sdf(gm.q.x, gm.q.y, b), 6, 1e-3), 'curveGeom starts on one border and stops the asked distance short of the other');
  const mid = gm.at(0.5);
  ok(near(mid.x, 0.25 * a.x + 0.5 * c.x + 0.25 * b.x) && /^M[-\d. ]+Q[-\d. ]+$/.test(gm.d), 'it is the quadratic through the chosen control point');
  ok(!curveGeom(a, { x: 50, y: 0, hw: 30, hh: 30, r: 30 }, { x: 25, y: 5 }).ok, 'two shapes that overlap leave no room for a line, and curveGeom says so');
  const hd = headD({ x: 10, y: 0 }, { x: 0, y: 0 }, 8, 0.5);
  ok(hd === 'M10 0L2 4L2 -4Z', `an arrowhead has its point on the tip (${hd})`);
  const l = lerpShape(a, b, 0.25);
  ok(near(l.x, 50) && near(l.y, 10) && near(l.r, 35) && near(lerpShape(a, b, 0).r, 30) && near(lerpShape(a, b, 1).x, 200), 'while a group opens, a line end slides from the group to the thing inside it');
  // An obstacle on the straight course.
  const p0 = { x: 0, y: 0 };
  const p1 = { x: 300, y: 0 };
  const straight = { x: 150, y: 0 };
  const rock = { x: 150, y: 6, r: 25 };
  ok(hits(p0, p1, straight, [rock], 4).length === 1 && hits(p0, p1, straight, [{ x: 150, y: 80, r: 25 }], 4).length === 0, 'hits finds the node a line would pass through, and ignores one that is clear');
  const k = routeAround(p0, p1, straight, [rock], 4);
  ok(k && k !== straight && hits(p0, p1, k, [rock], 2).length === 0 && k.y < 0, 'routeAround bends the line once round the node, on the nearer side');
  let nearest = Infinity;
  for (let i = 0; i <= 200; i++) { const t = i / 200; const u = 1 - t; nearest = Math.min(nearest, Math.hypot(2 * u * t * k.x + t * t * p1.x - rock.x, 2 * u * t * k.y - rock.y) - rock.r); }
  ok(nearest >= 2 && nearest < 8, `the bend hugs the node closely (${nearest.toFixed(1)} px clear)`);
  ok(routeAround(p0, p1, straight, [], 4) === straight && routeAround(p0, p1, straight, [rock], 4, rock) === straight, 'nothing in the way, or only the line\'s own ends: the course is kept');
  ok(routeAround(p0, p1, straight, [{ x: 150, y: 0, r: 140 }], 4) === null, 'a node too big to go round: the caller lets the line pass behind it');
  const wall = [rock, { x: 150, y: -50, r: 22 }];
  const k2 = routeAround(p0, p1, straight, wall, 4);
  ok(k2 === null || hits(p0, p1, k2, wall, 2).length === 0, 'a second node on the nearer side: the other side is tried, or the line passes behind');
}

// ---- 3D: the way back from the screen to the map, and flights that land where they should
{
  const view = { k: 1.7, x: -120, y: 40, w: 900, h: 600, yaw: 0.4, pitch: -0.8 };
  const P = projector(view);
  const p = P(300, 200, -50);
  const back = P.inv(p.x, p.y, -50);
  ok(near(back.x, 300, 1e-6) && near(back.y, 200, 1e-6) && P.flat === false, 'P.inv finds the map point that is drawn at a screen point, at a given height');
  const F = projector({ k: 2, x: 10, y: -5, w: 800, h: 600 });
  ok(F.flat === true && near(F.inv(16, 3).x, 3) && near(F.inv(16, 3).y, 4), 'flat, the way back is the plain inverse');
  const pose = poseFor(view, { x: 300, y: 200, z: -50 }, { x: 610, y: 222 });
  const landed = projector({ ...view, ...pose })(300, 200, -50);
  ok(near(landed.x, 610, 1e-6) && near(landed.y, 222, 1e-6), 'poseFor slides a turned map so a floating point lands exactly where it is wanted');
  const edgeOn = poseFor({ ...view, yaw: 1.35, pitch: -1.25 }, { x: 300, y: 200, z: 0 }, { x: 200, y: 300 });
  const mid = projector({ ...view, yaw: 1.35, pitch: -1.25, ...edgeOn })(300, 200, 0);
  ok(mid.ok && near(mid.x, 450, 1e-6) && near(mid.y, 300, 1e-6), 'when the wanted place is beyond the horizon of the turned map, the point lands in the middle of the frame instead');
}

// ---- the map read as a graph
{
  const E = (list) => list.map(([a, b]) => ({ a, b }));
  // The seven bridges of Königsberg: four land masses, all of odd degree.
  const konigsberg = E([['A', 'B'], ['A', 'B'], ['A', 'C'], ['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'D']]);
  const land = ['A', 'B', 'C', 'D'];
  const kd = degrees(land, konigsberg);
  ok(kd.get('A') === 5 && kd.get('B') === 3 && [...kd.values()].reduce((x, y) => x + y, 0) === 2 * konigsberg.length, 'degrees: Königsberg has degrees 5, 3, 3, 3, and they add up to twice the bridges');
  const ke = eulerTrail(land, konigsberg);
  ok(!ke.exists && ke.why === 'odd' && ke.odd.length === 4, 'Königsberg: no walk crosses every bridge once, because four land masses have an odd number of bridges');
  const fixed = eulerTrail(land, [...konigsberg, { a: 'B', b: 'C' }]);
  const valid = (ids, edges, r) => {
    if (r.walk.length !== edges.length || new Set(r.walk).size !== edges.length) return false;
    let at = r.from;
    for (const i of r.walk) { const e = edges[i]; if (e.a === at) at = e.b; else if (e.b === at) at = e.a; else return false; }
    return at === r.to;
  };
  ok(fixed.exists && !fixed.closed && fixed.odd.length === 2 && valid(land, [...konigsberg, { a: 'B', b: 'C' }], fixed), 'add one bridge and a walk exists: it starts and ends at the two odd land masses and uses every bridge once');
  const square = E([['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a']]);
  const sq = eulerTrail(['a', 'b', 'c', 'd'], square);
  ok(sq.exists && sq.closed && sq.from === sq.to && valid(['a', 'b', 'c', 'd'], square, sq), 'a loop has a walk that comes home');
  const bow = E([['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e'], ['e', 'c']]);
  ok(valid(['a', 'b', 'c', 'd', 'e'], bow, eulerTrail(['a', 'b', 'c', 'd', 'e'], bow)), 'two loops that share a point: the leftover loop is spliced into the walk');
  ok(eulerTrail(['a', 'b', 'c', 'd'], E([['a', 'b'], ['c', 'd']])).why === 'pieces' && eulerTrail(['a'], []).why === 'no-lines', 'edges in two pieces, or no edges at all: no walk, and the reason is given');
  const tail = [...square, { a: 'd', b: 'e' }];
  const bc = bridgesAndCuts(['a', 'b', 'c', 'd', 'e'], tail);
  ok(bc.bridges.join() === '4' && bc.cuts.join() === 'd', 'a square with a tail: the tail is the only bridge and the corner it hangs on is the only cut point');
  const chain = bridgesAndCuts(['a', 'b', 'c'], E([['a', 'b'], ['b', 'c']]));
  ok(chain.bridges.length === 2 && chain.cuts.join() === 'b' && bridgesAndCuts(land, konigsberg).bridges.length === 0, 'a chain is all bridges; a doubled edge is never a bridge');
  ok(components(['a', 'b', 'c', 'd', 'z'], E([['a', 'b'], ['c', 'd']])).length === 3, 'components: two pieces and a point on its own');
  const pts = new Map([['a', { x: 0, y: 0 }], ['b', { x: 1, y: 1 }], ['c', { x: 0, y: 1 }], ['d', { x: 1, y: 0 }]]);
  ok(crossings(pts, E([['a', 'b'], ['c', 'd'], ['a', 'c']])) === 1 && crossings(pts, E([['a', 'c'], ['c', 'b'], ['b', 'd']])) === 0, 'crossings: the two diagonals of a square cross once; edges that share an end do not count');
  ok(planarBound(5, 10).over && planarBound(5, 10).max === 9 && !planarBound(4, 6).over, 'five points with all ten edges are too many to draw flat (at most 3v - 6 = 9); four points with six are within the limit');
}

// ---- let loose: packed circles that push apart like soft balls and settle
{
  const groupOf = (n, dim = 2, seed = 7) => {
    const a = dim === 3 ? hcpPack(n) : hexPack(n);
    return createGroup({ pts: a.pts.map((q) => ({ x: q.x / a.R, y: q.y / a.R, z: (q.z || 0) / a.R, r: 1 / a.R })), seed, dim });
  };
  const reachOf = (G) => { let m = 0; for (let i = 0; i < G.n; i++) if (!G.free[i]) m = Math.max(m, Math.hypot(G.x[i], G.y[i], G.z[i]) + G.r[i]); return m; };
  const snap = (G) => [...G.x, ...G.y, ...G.z].join(',');
  let worst = -Infinity; let leak = 0; let far = 0; let rises = 0; let slow = 0; let longest = 0; let quick = 0; let fits = 0; let started = 0;
  const sizes = [[2, 2], [3, 2], [7, 2], [12, 2], [19, 2], [40, 2], [4, 3], [13, 3], [40, 3]];
  for (const [n, dim] of sizes) {
    const G = groupOf(n, dim);
    const x0 = snap(G);
    if (worstOverlap(G) > 0.1 && shrink(G) === 1 && !G.awake) started++;      // packed: neighbours overlap, nothing moves, drawn as it is
    release(G);
    if (snap(G) !== x0) started = -99;
    const e0 = energy(G);
    let prev = e0; let k = 0; let at = 0;
    while (G.awake && k < 4000) {
      step(G); k++;
      far = Math.max(far, G.maxStep / G.u);
      const e = energy(G);
      if (e > prev * (1 + 1e-6) + 1e-15) rises++;
      prev = e;
      if (!at && e < 0.05 * e0) at = k;
    }
    if (G.awake) slow++;
    longest = Math.max(longest, k * LOOSE.H);
    quick = Math.max(quick, at * LOOSE.H);
    worst = Math.max(worst, worstOverlap(G));
    leak = Math.max(leak, reachOf(G) / G.bound);
    fits = Math.max(fits, reachOf(G) * shrink(G));
    if ([...G.vx, ...G.vy, ...G.vz].some((v) => v !== 0)) slow++;
  }
  ok(started === sizes.length, 'let loose starts exactly on the packing: nothing has moved before the first step, and a packed group is drawn as it is');
  ok(worst < 0, `after settling no two circles overlap (the tightest pair is ${(-worst * 100).toFixed(1)}% of a radius apart; ${sizes.length} groups, flat and in space)`);
  ok(leak <= 1.012 && fits <= 1.012, `every circle rests inside the boundary, and drawn with shrink() the group fits its parent's own outline (${fits.toFixed(4)} of it)`);
  ok(far <= LOOSE.CAP * (1 + 1e-9), `no circle ever moves more than the cap in one step (${far.toFixed(4)} of ${LOOSE.CAP} mean radii)`);
  ok(rises === 0 && slow === 0, 'the energy only ever falls, and every group comes to rest and stops (velocities exactly zero)');
  ok(quick <= 0.5 && longest <= 1.2, `most of the motion is over in half a second (95% of the energy gone by ${quick.toFixed(2)} s) and the group sleeps by ${longest.toFixed(2)} s`);
  // The same start gives the same rest, at any frame rate.
  const A = groupOf(19); const B = groupOf(19); const C = groupOf(19); const D = groupOf(19, 2, 8);
  for (const G of [A, B, C, D]) release(G);
  settle(A);
  let guard = 0;
  while (advance(B, 1000 / 60) && guard++ < 2000);
  const beat = [7, 31, 4, 50, 16.7, 90, 2];
  guard = 0;
  while (advance(C, beat[guard % beat.length]) && guard++ < 5000);
  settle(D);
  ok(snap(A) === snap(B) && snap(A) === snap(C), 'the same start gives exactly the same rest: settled at once, at 60 frames a second, or at a ragged frame rate');
  ok(snap(A) !== snap(D) && worstOverlap(D) < 0, 'another seed gives another (still clear) rest: the unevenness is fixed by the seed, not by chance');
  const before = A.steps;
  ok(advance(A, 16.7) === false && A.steps === before, 'a group at rest costs nothing: advance() does no step');
  // Back into the packing: eased, never a jump, and exactly on the packed places at the end.
  const home = snap(groupOf(19));
  gather(A);
  let backFar = 0; let first = -1; guard = 0;
  while (A.awake && guard++ < 2000) { step(A); if (first < 0) first = A.maxStep / A.u; backFar = Math.max(backFar, A.maxStep / A.u); }
  ok(snap(A) === home && A.mode === 'packed' && shrink(A) === 1 && backFar <= LOOSE.CAP * (1 + 1e-9) && first < 0.01 && guard * LOOSE.H < 0.8, `packed again: every circle eases back to its own place (first step ${first.toFixed(4)}, largest ${backFar.toFixed(3)} mean radii, ${(guard * LOOSE.H).toFixed(2)} s) and lands on it exactly`);
  // A circle in the hand moves the others over.
  const H = groupOf(19);
  release(H); settle(H);
  const rest = snap(H);
  let tx = H.x[18] * 0.5; let ty = H.y[18] * 0.5;
  pin(H, 18, tx, ty);
  let dragFar = 0;
  for (let i = 0; i < 240; i++) { step(H); dragFar = Math.max(dragFar, H.maxStep / H.u); }
  let moved = 0;
  const r0 = rest.split(',').map(Number);
  for (let i = 0; i < H.n; i++) if (i !== 18 && Math.hypot(H.x[i] - r0[i], H.y[i] - r0[H.n + i]) > 0.1 * H.u) moved++;
  ok(near(H.x[18], tx, 1e-9) && near(H.y[18], ty, 1e-9) && moved >= 2 && dragFar <= LOOSE.CAP * (1 + 1e-9), `a held circle goes where the finger is, no faster than the cap, and its neighbours make room (${moved} moved over)`);
  tx = r0[18] * 1.5; ty = r0[H.n + 18] * 1.5;
  pin(H, 18, tx, ty);
  for (let i = 0; i < 480; i++) step(H);
  const o = offsetHere(H, 18);
  unpin(H);
  setOffset(H, 18, o.ox, o.oy, true);
  settle(H);
  ok(!H.awake && worstOverlap(H) < 0 && Math.hypot(H.x[18] - tx, H.y[18] - ty) < 0.3 * H.u, `dropped, it stays about where it was put and the others settle round it (${(Math.hypot(H.x[18] - tx, H.y[18] - ty) / H.u).toFixed(2)} radii off, deepest overlap ${(Math.max(0, worstOverlap(H)) * 100).toFixed(1)}%)`);
  // A child that grows is given room.
  const R = groupOf(7);
  release(R); settle(R);
  const s0 = R.scale;
  setRadii(R, Array.from(R.r, (v, i) => (i === 0 ? v * 1.2 : v)));
  const woke = R.awake;
  settle(R);
  ok(woke && R.scale > s0 && worstOverlap(R) < 0, 'a circle that grows wakes the group, and the others make room');
  // The spatial hash finds the same contacts as checking every pair.
  let same = true;
  for (const [n, dim] of [[40, 2], [40, 3], [150, 2]]) {
    const G = groupOf(n, dim);
    release(G);
    for (let i = 0; i < 20; i++) step(G);
    const e = energy(G);
    let brute = 0;
    for (let i = 0; i < n; i++) {
      brute += 0.5 * G.m[i] * (G.vx[i] ** 2 + G.vy[i] ** 2 + G.vz[i] ** 2) + 0.5 * G.m[i] * LOOSE.KH * ((G.tx[i] - G.x[i]) ** 2 + (G.ty[i] - G.y[i]) ** 2 + (G.tz[i] - G.z[i]) ** 2);
      const out = Math.hypot(G.x[i], G.y[i], G.z[i]) + G.r[i] - G.bound;
      if (out > 0) brute += 0.5 * G.m[i] * LOOSE.KB * out * out;
      for (let j = i + 1; j < n; j++) { const d = Math.hypot(G.x[i] - G.x[j], G.y[i] - G.y[j], G.z[i] - G.z[j]); const rr = (G.r[i] + G.r[j]) * (1 + LOOSE.GAP); if (d < rr) brute += 0.5 * LOOSE.KC * (rr - d) ** 2; }
    }
    if (!near(e, brute, 1e-9 * Math.max(1, brute))) same = false;
  }
  ok(same, 'the spatial hash finds exactly the contacts that checking every pair finds (40 circles, 40 spheres, 150 circles)');
  const big = groupOf(400);
  release(big);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 240; i++) step(big);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  ok(ms < 400, `a second of 400 circles let loose takes ${ms.toFixed(0)} ms to work out`);
}

// ---- the station itself, on a stand-in DOM
// This is not a browser. It runs js/stations/algebra.js against a small fake DOM, so the drawing code is executed for
// real: both arrangements, every detail level, 3D, a tour, cards and deep zoom. It catches exceptions, NaN in what is
// written to the page, lines that miss their borders, and a DOM that grows without bound. It cannot see pixels.
{
  let clock = 1000;
  let queue = [];
  const store = new Map();
  class FakeNode {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.attrs = new Map(); this.listeners = new Map(); this.classes = new Set(); this._text = ''; this.innerHTML = '';
      const st = { setProperty(k, v) { st[k] = v; }, removeProperty(k) { delete st[k]; }, getPropertyValue: (k) => st[k] || '' };
      this.style = st;
      const self = this;
      this.classList = { add: (...c) => c.forEach((x) => self.classes.add(x)), remove: (...c) => c.forEach((x) => self.classes.delete(x)), contains: (c) => self.classes.has(c),
        toggle: (c, on) => { const want = on === undefined ? !self.classes.has(c) : !!on; if (want) self.classes.add(c); else self.classes.delete(c); return want; } };
      this.dataset = new Proxy({}, { get: (_, k) => self.attrs.get(`data-${String(k).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`), set: (_, k, v) => { self.attrs.set(`data-${String(k).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, String(v)); return true; } });
    }
    get className() { return [...this.classes].join(' '); }
    set className(v) { this.classes = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get id() { return this.attrs.get('id') || ''; }
    set id(v) { this.attrs.set('id', v); }
    get hidden() { return this.attrs.has('hidden'); }
    set hidden(v) { if (v) this.attrs.set('hidden', ''); else this.attrs.delete('hidden'); }
    get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { this.children = []; this._text = String(v); }
    get firstChild() { return this.children[0] || null; }
    get lastChild() { return this.children[this.children.length - 1] || null; }
    get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === document.body || x === document.head; }
    get clientWidth() { return this.classes.has('am-frame') ? FRAME.w : 300; }
    get clientHeight() { return this.classes.has('am-frame') ? FRAME.h : 200; }
    get offsetWidth() { return this.classes.has('am-lod') ? 44 : 300; }
    get offsetHeight() { return 200; }
    get scrollWidth() { return 90; }
    setAttribute(k, v) { if (k === 'class') this.className = v; else this.attrs.set(k, String(v)); }
    getAttribute(k) { return k === 'class' ? this.className : this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    removeAttribute(k) { this.attrs.delete(k); }
    toggleAttribute(k, on) { if (on) this.attrs.set(k, ''); else this.attrs.delete(k); }
    _take(c) { const node = c instanceof FakeNode ? c : Object.assign(new FakeNode('#text'), { _text: String(c) }); if (node.parentNode) node.remove(); node.parentNode = this; return node; }
    append(...kids) { for (const c of kids) this.children.push(this._take(c)); }
    appendChild(c) { this.append(c); return c; }
    prepend(c) { this.children.unshift(this._take(c)); }
    after(...kids) { const p = this.parentNode; let at = p.children.indexOf(this) + 1; for (const c of kids) { const node = p._take(c); p.children.splice(Math.min(at, p.children.length), 0, node); at = p.children.indexOf(node) + 1; } }
    remove() { const p = this.parentNode; if (p) { p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; } }
    replaceChildren(...kids) { for (const c of [...this.children]) c.parentNode = null; this.children = []; this._text = ''; this.append(...kids); }
    contains(x) { for (let y = x; y; y = y.parentNode) if (y === this) return true; return false; }
    addEventListener(t, fn) { if (!this.listeners.has(t)) this.listeners.set(t, []); this.listeners.get(t).push(fn); }
    removeEventListener(t, fn) { const l = this.listeners.get(t); if (l && l.includes(fn)) l.splice(l.indexOf(fn), 1); }
    fire(t, ev = {}) { const e = { type: t, target: this, preventDefault() {}, stopPropagation() {}, detail: 0, pointerId: 1, pointerType: 'mouse', button: 0, ...ev }; for (const fn of [...(this.listeners.get(t) || [])]) fn(e); return e; }
    matchesOne(c) {
      if (c.includes(':')) return false;
      const m = c.match(/^([a-z0-9*]*)((?:[.#][\w-]+|\[[^\]]+\])*)$/i);
      if (!m) return false;
      if (m[1] && m[1] !== '*' && m[1].toUpperCase() !== this.tagName) return false;
      for (const part of m[2].match(/[.#][\w-]+|\[[^\]]+\]/g) || []) {
        if (part[0] === '.') { if (!this.classes.has(part.slice(1))) return false; }
        else if (part[0] === '#') { if (this.id !== part.slice(1)) return false; }
        else { const [k, v] = part.slice(1, -1).split('='); if (!this.attrs.has(k)) return false; if (v !== undefined && this.attrs.get(k) !== v.replace(/^"|"$/g, '')) return false; }
      }
      return true;
    }
    matches(sel) {
      return String(sel).split(',').some((one) => {
        const chain = one.trim().split(/\s+/);
        if (this.tagName === '#TEXT' || !this.matchesOne(chain.pop())) return false;
        let x = this.parentNode;
        while (chain.length) { const want = chain.pop(); while (x && !(x.matchesOne && x.matchesOne(want))) x = x.parentNode; if (!x) return false; x = x.parentNode; }
        return true;
      });
    }
    closest(sel) { for (let x = this; x; x = x.parentNode) if (x.matches && x.matches(sel)) return x; return null; }
    querySelectorAll(sel) { const out = []; const walk = (x) => { for (const c of x.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    focus() { document.activeElement = this; this.fire('focus'); }
    blur() {}
    getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight, right: this.clientWidth, bottom: this.clientHeight }; }
    setPointerCapture() {}
    releasePointerCapture() {}
    scrollIntoView() {}
    cloneNode() { return new FakeNode(this.tagName); }
  }
  const FRAME = { w: 900, h: 600 };
  let reducedMotion = false;
  const document = { createElement: (t) => new FakeNode(t), createElementNS: (_, t) => new FakeNode(t), createTextNode: (s) => Object.assign(new FakeNode('#text'), { _text: String(s) }), head: new FakeNode('head'), body: new FakeNode('body'),
    documentElement: new FakeNode('html'), activeElement: null, fonts: { ready: Promise.resolve() }, addEventListener() {}, removeEventListener() {}, hidden: false, querySelector: () => null, querySelectorAll: () => [] };
  const g = globalThis;
  g.document = document;
  g.window = g;
  g.Element = FakeNode;
  g.HTMLElement = FakeNode;
  g.Node = FakeNode;
  g.addEventListener = () => {};
  g.removeEventListener = () => {};
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  g.getComputedStyle = () => ({ getPropertyValue: () => '' });
  let rafId = 0;
  g.requestAnimationFrame = (fn) => { queue.push({ id: ++rafId, fn }); return rafId; };
  const dropped = new Set();
  g.cancelAnimationFrame = (id) => { dropped.add(id); };
  g.ResizeObserver = class { observe() {} disconnect() {} };
  g.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  g.location = { hash: '' };
  g.history = { state: null, replaceState: (_, __, url) => { g.location.hash = url; } };
  Object.defineProperty(g, 'performance', { value: { now: () => clock }, configurable: true, writable: true });
  const late = [];
  process.on('unhandledRejection', (err) => { const st = String((err && err.stack) || err); if (/stations\/algebra\.js|js\/map\//.test(st)) late.push(st.split('\n').slice(0, 3).join(' | ')); });

  // The morph player and the moment player have no KaTeX here; their warnings are not what this checks.
  const realWarn = console.warn;
  console.warn = () => {};
  const { mount } = await import('../js/stations/algebra.js');
  const { EDGES } = await import('../js/data/algebra/index.js');
  const frames = (count, step = 16.7) => { for (let i = 0; i < count; i++) { clock += step; const q = queue; queue = []; for (const x of q) { if (dropped.has(x.id)) dropped.delete(x.id); else x.fn(clock); } } };
  const host = new FakeNode('main');
  document.body.append(host);
  const errors = [];
  const run = (what, fn) => { try { return fn(); } catch (err) { errors.push(`${what}: ${String((err && err.stack) || err).split('\n').slice(0, 3).join(' | ')}`); return null; } };
  const open = (token, size) => {
    Object.assign(FRAME, size || { w: 900, h: 600 });
    const el = new FakeNode('div');
    host.append(el);
    const stop = run(`mount ${token}`, () => mount(el, { focus: 't2', href: (r) => `#t2/${r}`, stations: [], preset: token ? { kind: 'token', token } : null, theme: { prefersReducedMotion: () => reducedMotion } }));
    run('first frames', () => frames(40));
    const root = el.querySelector('.am-root');
    const q = (sel) => root.querySelector(sel);
    const frame = q('.am-frame');
    return { el, root, q, frame, stop,
      zoom(times, dy, x = FRAME.w / 2, y = FRAME.h / 2) { run('zoom', () => { for (let i = 0; i < times; i++) { frame.fire('wheel', { deltaY: dy, deltaMode: 0, clientX: x, clientY: y }); frames(2); } frames(30); }); },
      tap(target) { run('tap', () => { frame.fire('pointerdown', { target, clientX: 400, clientY: 300 }); frame.fire('pointerup', { target, clientX: 400, clientY: 300 }); frames(140); }); },
      click(target) { run('click', () => { target.fire('click', { detail: 1 }); frames(140); }); },
      close() { run('unmount', () => stop && stop()); } };
  };
  // Everything the drawing wrote: no NaN, no Infinity, no absurd numbers.
  const badWrites = (root) => {
    const bad = [];
    const walk = (x) => {
      for (const c of x.children) {
        const t = c.style.transform;
        if (t && /NaN|Infinity|e\+/.test(t)) bad.push(`${c.className} transform ${t}`);
        const d = c.attrs.get('d');
        if (d && /NaN|Infinity|e\+/.test(d)) bad.push(`${c.className} d ${d.slice(0, 60)}`);
        walk(c);
      }
    };
    walk(root);
    return bad;
  };
  const numsOf = (t) => (t.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  const count = (root, sel) => root.querySelectorAll(sel).length;
  // The circles drawn right now, read back from their paths: { x, y, r, open, depth }.
  const circlesOf = (root) => root.querySelectorAll('.mp-c').map((c) => {
    const d = c.attrs.get('d') || '';
    const m = /^M(-?[\d.]+) (-?[\d.]+)a(-?[\d.]+) /.exec(d);
    return m ? { x: Number(m[1]) + Number(m[3]), y: Number(m[2]), r: Number(m[3]), open: c.classes.has('is-open'), depth: Number((c.className.match(/\bd(\d)\b/) || [])[1]), el: c } : null;
  }).filter(Boolean);
  // Do the lines drawn right now start and stop on the border of something that is drawn? Returns how far off the worst
  // end is, and the depths of the things the ends landed on.
  const edgeMiss = (root, onlyUnits = true) => {
    const cs = circlesOf(root).filter((c) => !onlyUnits || !c.open);
    let worst = 0;
    let seen = 0;
    const depths = new Set();
    for (const g of root.querySelectorAll('.mp-e')) {
      const d = g.children[0].attrs.get('d') || '';
      if (!/Q/.test(d)) continue;
      const v = numsOf(d);
      for (const [x, y] of [[v[0], v[1]], [v[4], v[5]]]) {
        if (x < 0 || y < 0 || x > FRAME.w || y > FRAME.h) continue;      // an end out of the frame lands on something that is not drawn
        let best = Infinity;
        let bd = 0;
        for (const c of cs) { const off = Math.abs(Math.hypot(x - c.x, y - c.y) - c.r - 0.5); if (off < best) { best = off; bd = c.depth; } }
        if (best === Infinity) continue;
        seen++;
        depths.add(bd);
        if (best > worst) worst = best;
      }
    }
    return { worst, seen, depths: [...depths].sort() };
  };
  const bundleTotal = (root) => { let total = 0; for (const g of root.querySelectorAll('.mp-e')) total += g ? 1 : 0; for (const t of root.querySelectorAll('.mp-n')) total += Number(t.children[1].textContent) - 1; return total; };
  const famOf = new Map((await import('../js/data/algebra/index.js')).NODES.map((x) => [x.id, x.family]));
  const crossEdges = EDGES.filter((e) => famOf.get(e.from) !== famOf.get(e.to)).length;
  const faces = (root, cls) => root.querySelectorAll(`.mp-html .${cls}`);
  const level = () => Number(S.root.dataset.level);
  const dragEl = (node, dx, dy) => {
    const at = numsOf(node.style.transform);
    run('drag', () => { S.frame.fire('pointerdown', { target: node, clientX: at[0], clientY: at[1] }); for (let i = 1; i <= 8; i++) { S.frame.fire('pointermove', { target: node, clientX: at[0] + (dx * i) / 8, clientY: at[1] + (dy * i) / 8 }); frames(1); } S.frame.fire('pointerup', { target: node, clientX: at[0] + dx, clientY: at[1] + dy }); frames(5); });
    return at;
  };

  // The wheel, from far out to the steps.
  let S = open('');
  ok(S.root && S.root.dataset.layout === 'wheel' && S.root.dataset.level === '0', 'the station mounts on the wheel, at the families level');
  ok(faces(S.root, 'am-hero').length === 8 && faces(S.root, 'am-node').length === 0 && circlesOf(S.root).length === 8, 'far out: eight family discs with their faces, no forms');
  let miss = edgeMiss(S.root);
  ok(miss.seen > 20 && miss.worst < 0.25 && miss.depths.join() === '1', `far out: every line ends on the border of a family disc (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
  ok(count(S.root, '.mp-e') <= 28 && bundleTotal(S.root) === crossEdges, `far out: the ${crossEdges} operations between families are drawn as ${count(S.root, '.mp-e')} lines with counts`);
  const bundleHit = S.root.querySelectorAll('.mp-hit').find((x) => Number(x.parentNode.style['--w']) > 1.2);
  S.tap(bundleHit);
  ok(!!bundleHit && !S.q('.am-panel').hidden && count(S.root, '.am-panel .am-move') >= 2 && count(S.root, '.mp-e.is-lit') === 1, `tapping a thick line lists the operations it stands for (${count(S.root, '.am-panel .am-move')})`);
  S.click(S.root.querySelectorAll('.am-zoom button')[2]);
  // The map as a graph: the lens counts what is on screen.
  S.click(S.q('#algebra-graph'));
  const facts = S.root.querySelectorAll('.gl-fact').map((f) => f.textContent);
  ok(facts.length === 5 && /8 points and \d+ edges/.test(S.q('.gl').textContent) && /Degree: .+ has \d+ edges/.test(facts[0]) && /One walk over every edge: (yes|no)/.test(facts[4]) && g.location.hash.endsWith('algebra-graph'), `the graph lens reads the families as a graph (${facts.map((f) => f.split(/(?<=\d|none|yes|no)(?=[A-Z])/)[0]).join(' · ')})`);
  const glBtn = S.root.querySelectorAll('.gl-btn')[0];
  S.click(glBtn);
  ok(count(S.root, '.mp-e.is-lit') >= 1 && glBtn.getAttribute('aria-pressed') === 'true', `Show it lights the edges of the point with the most (${count(S.root, '.mp-e.is-lit')} lines)`);
  S.click(S.q('#algebra-graph'));
  ok(count(S.root, '.mp-e.is-lit') === 0 && S.q('.am-panel').hidden, 'closing the lens takes its marks away');
  // Zoom until the families open, then go frame by frame: no line end may jump (the bundles fan out smoothly).
  const endsNow = () => new Map(S.root.querySelectorAll('.mp-e').map((x) => [x.children[2].dataset.b, numsOf(x.children[0].attrs.get('d') || '')]).filter((kv) => kv[1].length >= 6));
  const famKey = (id) => (id.startsWith('f:') ? id.slice(2) : famOf.get(id));
  let opened = false;
  let worstJump = 0;
  let splits = 0;
  let prev = endsNow();
  const compare = () => {
    const now = endsNow();
    for (const [key, v] of now) {
      const [a, b] = key.split('~');
      if (famKey(a) === famKey(b)) continue;      // a line inside one family fades in where it belongs
      const was = prev.get(key);
      if (!was) splits++;
      for (const [x, y] of [[v[0], v[1]], [v[4], v[5]]]) {
        let best = Infinity;
        // The same line one frame earlier; for a line that has just split off a bundle, the nearest end of any line.
        for (const u of was ? [was] : prev.values()) for (const [px, py] of [[u[0], u[1]], [u[4], u[5]]]) best = Math.min(best, Math.hypot(x - px, y - py));
        if (best < Infinity && best > worstJump) worstJump = best;
      }
    }
    prev = now;
  };
  for (let i = 0; i < 300 && !opened; i++) {
    run('zoom', () => S.frame.fire('wheel', { deltaY: -8, deltaMode: 0, clientX: 450, clientY: 300 }));
    frames(1);
    compare();
    if (count(S.root, '.mp-c.is-open') > 0 || circlesOf(S.root).some((c) => c.depth === 2)) { opened = true; for (let f = 0; f < 40; f++) { frames(1); compare(); } }
  }
  ok(opened && splits > 0 && worstJump < 20, `as families open, the bundles split (${splits} new lines) and fan out without a jump (largest move of a line end in one frame: ${worstJump.toFixed(1)} px)`);
  frames(40);
  const zoomTo = (lv) => { for (let i = 0; i < 160 && level() < lv; i++) S.zoom(1, -40); };
  zoomTo(1);
  ok(level() === 1 && faces(S.root, 'am-node').length > 0, `zooming in opens the families in view into their forms (level ${level()}, ${faces(S.root, 'am-node').length} forms)`);
  miss = edgeMiss(S.root);
  ok(miss.seen > 10 && miss.worst < 0.25, `forms: lines end on the borders of what is drawn (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px, on depths ${miss.depths.join(' and ')})`);
  // Inside an open family the forms are packed: neighbours overlap a little, nobody overlaps a lot.
  {
    const forms = circlesOf(S.root).filter((c) => c.depth === 2 && !c.open);
    let tight = Infinity;
    for (let i = 0; i < forms.length; i++) for (let j = i + 1; j < forms.length; j++) tight = Math.min(tight, Math.hypot(forms[i].x - forms[j].x, forms[i].y - forms[j].y) / (forms[i].r + forms[j].r));
    ok(forms.length >= 4 && tight > 0.93 && tight < 1.0, `forms are packed like the flower of life: the closest two are ${tight.toFixed(3)} of touching distance apart`);
    const kiss = S.root.querySelectorAll('.mp-e').filter((x) => /L/.test(x.children[2].attrs.get('d') || '') && !/Q/.test(x.children[0].attrs.get('d') || ''));
    ok(kiss.length > 0, `an operation between two touching forms is a small arrowhead where they meet (${kiss.length})`);
  }
  zoomTo(2);
  ok(level() >= 2 && faces(S.root, 'am-sat').length > 0 && faces(S.root, 'am-sat').length < 260, `closer: the forms in view open into their parts, and only those (${faces(S.root, 'am-sat').length} parts)`);
  zoomTo(3);
  ok(level() === 3 && faces(S.root, 'am-step').length > 0, `closer still: parts open into steps (${faces(S.root, 'am-step').length} steps)`);
  const sat = faces(S.root, 'am-sat').find((b) => b.classes.has('has-steps')) || faces(S.root, 'am-sat')[0];
  S.tap(sat);
  ok(!S.q('.am-card').hidden && !S.q('.am-crumbs').hidden && count(S.root, '.am-crumb') >= 4 && /\.card\.\d+/.test(g.location.hash), `tapping a part opens its card, a breadcrumb, and puts the card in the address (${g.location.hash})`);
  const stepsBtn = S.q('.am-card .am-move');
  if (stepsBtn) S.click(stepsBtn);
  ok(!stepsBtn || /Step|of/.test(S.q('.am-card-foot').textContent), `a part's card opens its steps (${S.q('.am-card-foot').textContent})`);
  const before = S.q('.am-card-foot').textContent;
  S.click(S.root.querySelectorAll('.am-hop')[1]);
  ok(S.q('.am-card-foot').textContent !== before, `the arrow hops to the next card (${S.q('.am-card-foot').textContent})`);
  for (let i = 0; i < 30; i++) S.click(S.root.querySelectorAll('.am-hop')[1]);
  ok(!S.q('.am-card').hidden, 'thirty hops later there is still a card');
  S.q('.am-card').fire('keydown', { key: 'Escape' });
  frames(10);
  ok(S.q('.am-card').hidden && !/\.card\./.test(g.location.hash), 'Escape closes the card and takes it out of the address');
  S.zoom(40, 240);
  ok(level() === 0 && faces(S.root, 'am-sat').length === 0 && faces(S.root, 'am-node').length === 0, 'zooming back out closes everything again');
  ok(badWrites(S.root).length === 0, `the wheel wrote only finite numbers${badWrites(S.root).slice(0, 2).join('; ')}`);

  // The Mandelbrot arrangement.
  S.click(S.q('#algebra-layout'));
  ok(S.root.dataset.layout === 'mandel' && (S.q('.mp-back').attrs.get('d') || '').length > 500 && faces(S.root, 'am-hero').length >= 2, 'the Mandelbrot button rearranges the map on the set and draws its outline');
  ok(JSON.parse(store.get('mv:algebra-view')).layout === 'mandel', 'the choice is remembered');
  miss = edgeMiss(S.root, false);
  ok(miss.seen > 10 && miss.worst < 0.3, `the set, far out: lines end on the borders of what is drawn (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
  const depthsNow = new Set(circlesOf(S.root).filter((c) => !c.open).map((c) => c.depth));
  ok(depthsNow.size >= 2, `detail is local: at the same moment the units on screen are of depths ${[...depthsNow].sort().join(', ')}`);
  // A route to one small form: only what is near it should come to life.
  S.close();
  S = open('exp-x');
  frames(200);
  const target = S.q('#algebra-node-exp-x');
  const readable = () => faces(S.root, 'am-node').filter((b) => !b.classes.has('is-brief'));
  ok(S.root.dataset.layout === 'mandel' && readable().includes(target) && readable().length < 30, `on the set, a route to one form on a small bulb makes that form readable, not the whole map (${readable().length} readable)`);
  ok(/algebra-exp-x/.test(g.location.hash) && !S.q('.am-panel').hidden && target.classes.has('is-sel'), `the form is selected and in the address (${g.location.hash})`);
  const [tx, ty] = numsOf(target.style.transform);
  S.zoom(1, -240, tx, ty);
  ok(faces(S.root, 'am-sat').length > 0, `a little closer and that form shows its parts (${faces(S.root, 'am-sat').length} parts)`);
  const part = faces(S.root, 'am-sat').find((b) => b.classes.has('has-steps')) || faces(S.root, 'am-sat')[0];
  S.tap(part);
  ok(!S.q('.am-card').hidden, 'a part on the set opens its card');
  if (S.q('.am-card .am-move')) S.click(S.q('.am-card .am-move'));
  frames(200);
  ok(faces(S.root, 'am-step').length > 0, `its steps sit on the next bulbs down (${faces(S.root, 'am-step').length} steps)`);
  const stepEl = faces(S.root, 'am-step').find((b) => b.classes.has('is-end'));
  const sc = stepEl ? numsOf(stepEl.style.transform) : [];
  ok(stepEl && sc[2] > 0.8 && sc[2] < 4 && sc[0] > 0 && sc[0] < FRAME.w, `the step it flew to is on screen at a readable size (scale ${sc[2]})`);
  S.zoom(60, -240, sc[0] || 450, sc[1] || 300);
  const size = count(S.root, '.mp-html *') + count(S.root, '.mp-svg *');
  ok(badWrites(S.root).length === 0, `deep zoom writes only finite numbers${badWrites(S.root).slice(0, 2).join('; ')}`);
  ok(size < 500, `deep zoom keeps the page small (${size} elements in the picture)`);
  S.q('.am-card').fire('keydown', { key: 'Escape' });
  S.click(S.root.querySelectorAll('.am-zoom button')[2]);
  frames(200);
  ok(faces(S.root, 'am-sat').length === 0 && faces(S.root, 'am-hero').length >= 2, 'All flies back out and the small parts are gone');

  // The slider forces a level everywhere.
  const range = S.q('#algebra-lod');
  range.value = '0';
  range.fire('input');
  frames(40);
  ok(circlesOf(S.root).length >= 6 && S.root.querySelectorAll('.mp-c').every((c) => c.classes.has('d1') && !c.classes.has('is-open')), 'the slider at Families closes every family: only families are drawn');
  range.value = '1';
  range.fire('input');
  frames(40);
  ok(S.root.querySelectorAll('.mp-c').every((c) => c.classes.has('d1') || c.classes.has('d2')) && S.root.querySelectorAll('.mp-c').some((c) => c.classes.has('d2')), 'the slider at Forms opens the families and nothing deeper');
  S.click(S.q('#algebra-lod-auto'));

  // 3D: order, turning, dragging a form, flights that land where they should, and a tour.
  S.click(S.q('#algebra-layout'));
  S.click(S.q('#algebra-3d'));
  frames(80);
  ok(S.root.dataset.proj === '3d' && S.root.dataset.layout === 'wheel' && badWrites(S.root).length === 0, `3D on the wheel draws without bad numbers${badWrites(S.root).slice(0, 2).join('; ')}`);
  ok(S.root.querySelectorAll('.mp-face').filter((b) => b.style.zIndex).length > 0, 'in 3D the faces are sorted back to front');
  run('orbit', () => { S.frame.fire('pointerdown', { target: S.frame, clientX: 300, clientY: 300 }); for (let i = 1; i <= 20; i++) { S.frame.fire('pointermove', { target: S.frame, clientX: 300 + 4 * i, clientY: 300 - 2 * i }); frames(1); } S.frame.fire('pointerup', { target: S.frame, clientX: 380, clientY: 260 }); frames(5); });
  ok(badWrites(S.root).length === 0, 'dragging the background turns the map');
  S.click(S.q('#algebra-family-power'));
  frames(200);
  {
    const fam = circlesOf(S.root).find((c) => c.depth === 1 && c.el.classes.has('is-sel'));
    const cx = 58 + (FRAME.w - 58 - 312) / 2;
    ok(fam && Math.abs(fam.x - cx) < 6 && Math.abs(fam.y - FRAME.h / 2) < 6, `in 3D a flight to a family lands it in the middle of the free part of the frame (${fam ? `${fam.x.toFixed(0)}, ${fam.y.toFixed(0)}` : 'not found'}; wanted ${cx.toFixed(0)}, ${FRAME.h / 2})`);
    const node = faces(S.root, 'am-node')[0];
    const at = dragEl(node, 40, 24);
    const moved = numsOf(node.style.transform);
    ok(Math.abs(moved[0] - at[0] - 40) < 1.5 && Math.abs(moved[1] - at[1] - 24) < 1.5, `in 3D a dragged form stays under the pointer (moved ${(moved[0] - at[0]).toFixed(1)}, ${(moved[1] - at[1]).toFixed(1)} for 40, 24)`);
    S.click(S.root.querySelectorAll('.am-zoom button')[3]);
  }
  S.click(S.root.querySelectorAll('.am-zoom button')[2]);
  frames(100);
  S.click(S.q('#algebra-tour'));
  ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'true', 'a tour starts');
  run('tour', () => frames(1000, 60));
  ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'false' && badWrites(S.root).length === 0, 'the tour visits every family and ends by itself');
  S.click(S.q('#algebra-layout'));
  frames(60);
  ok(S.root.dataset.layout === 'mandel' && badWrites(S.root).length === 0, '3D works on the set too');
  S.click(S.q('#algebra-3d'));
  frames(80);
  ok(S.root.dataset.proj === 'flat' && S.root.querySelectorAll('.mp-face').every((b) => !b.style.zIndex), 'leaving 3D lands flat again');
  S.close();
  ok(count(host, '.am-root') === 0, 'unmounting removes the station');

  // Routes, on both arrangements, and a phone-sized frame.
  for (const lay of ['mandel', 'wheel']) {
    store.set('mv:algebra-view', JSON.stringify({ layout: lay, d3: false }));
    for (const [token, want, phone] of [['euler', 'euler', false], ['euler.euler-series', 'euler', false], ['complex', 'complex', false], ['thread.inverse', 'thread.inverse', false], ['morph.geo-sum', 'geometric', false], ['euler', 'euler', true], ['euler.card.0', 'euler.card.0', false]]) {
      S = open(token, phone ? { w: 375, h: 520 } : null);
      const sel = S.root && (S.root.querySelectorAll('.mp-c').find((c) => c.classes.has('is-sel')) || S.q('.am-chip[aria-pressed="true"]'));
      ok(S.root && sel && g.location.hash.includes(want) && (!/card/.test(token) || !S.q('.am-card').hidden), `route algebra-${token} opens on the ${lay}${phone ? ', phone size' : ''} (${g.location.hash})`);
      ok(badWrites(S.root).length === 0, `route algebra-${token}: finite numbers`);
      S.close();
    }
  }
  // Dragging, Tidy, a line and its label, a thread and its tour, the forced levels: on the wheel, then on the set.
  for (const layout of ['wheel', 'mandel']) {
    store.delete('mv:algebra-places');
    store.set('mv:algebra-view', JSON.stringify({ layout, d3: false }));
    S = open('power');
    frames(120);
    const node = S.q('#algebra-node-x-to-n');
    const famBefore = circlesOf(S.root).find((c) => c.depth === 1 && c.el.classes.has('is-sel'));
    const at = dragEl(node, 40, 24);
    const moved = numsOf(node.style.transform);
    const saved = JSON.parse(store.get('mv:algebra-places') || '{}');
    ok(Math.abs(moved[0] - at[0] - 40) < 1 && Math.abs(moved[1] - at[1] - 24) < 1 && Object.keys(saved).length === 1 && Object.keys(saved[layout]).length === 1 && !S.root.querySelectorAll('.am-zoom button')[3].hidden, `${layout}: a dragged form follows the pointer and its place is saved (${Object.keys(saved)[0]})`);
    miss = edgeMiss(S.root, layout === 'wheel');
    ok(miss.worst < 0.3, `${layout}: after the drag the lines still end on the borders (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
    if (layout === 'wheel') {
      // Drag it well out of the family: the family's outline must follow.
      dragEl(node, 320, 0);
      const famAfter = circlesOf(S.root).find((c) => c.depth === 1 && c.el.classes.has('is-sel'));
      const out = numsOf(node.style.transform);
      const formR = circlesOf(S.root).filter((c) => c.depth === 2)[0].r;
      ok(famAfter.r > famBefore.r + 100 && Math.hypot(out[0] - famAfter.x, out[1] - famAfter.y) + formR <= famAfter.r + 1, `wheel: a form dragged out of its family takes the family's outline with it (radius ${famBefore.r.toFixed(0)} -> ${famAfter.r.toFixed(0)} px)`);
    }
    S.click(S.root.querySelectorAll('.am-zoom button')[3]);
    const back = numsOf(node.style.transform);
    ok(Math.abs(back[0] - at[0]) < 1 && Math.abs(back[1] - at[1]) < 1, `${layout}: Tidy puts it back`);
    const hitEl = S.root.querySelectorAll('.mp-hit').find((x) => /Q/.test(x.parentNode.children[0].attrs.get('d') || '') && !/f:/.test(x.dataset.b || 'f:'));
    S.tap(hitEl);
    frames(100);
    const label = S.q('.mp-label');
    const shapesNow = circlesOf(S.root).filter((c) => !c.open).map((c) => ({ x: c.x, y: c.y, hw: c.r, hh: c.r, r: c.r }));
    const lp = label ? numsOf(label.style.transform) : [0, 0];
    const clear = Math.min(...shapesNow.map((sh) => sdf(lp[0], lp[1], sh)));
    ok(!!hitEl && !S.q('.am-panel').hidden && count(S.root, '.mp-e.is-lit') >= 1 && !!label && clear > 0, `${layout}: a tapped line is selected and its label sits clear of the nodes (${clear.toFixed(0)} px clear)`);
    S.click(S.q('#algebra-thread-inverse'));
    ok(count(S.root, '.mp-e.is-lit') >= 1 && g.location.hash.endsWith('algebra-thread.inverse'), `${layout}: a thread lights its lines (${count(S.root, '.mp-e.is-lit')} lit lines or bundles)`);
    S.click(S.q('#algebra-tour'));
    run('thread tour', () => frames(1600, 60));
    ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'false' && badWrites(S.root).length === 0, `${layout}: the tour follows the thread and ends`);
    for (const lv of ['2', '3', '0', '1']) { const rg = S.q('#algebra-lod'); rg.value = lv; rg.fire('input'); run('force', () => frames(60)); }
    S.zoom(20, 240);
    ok(errors.length === 0 && badWrites(S.root).length === 0, `${layout}: every forced level draws, near and far`);
    S.close();
  }
  store.delete('mv:algebra-places');
  store.delete('mv:algebra-view');
  reducedMotion = true;
  S = open('euler');
  S.click(S.q('#algebra-3d'));
  ok(S.root.dataset.proj === 'flat', 'under reduced motion the map stays flat');
  S.click(S.q('#algebra-layout'));
  ok(S.root.dataset.layout === 'mandel' && !!S.root.querySelectorAll('.mp-c').find((c) => c.classes.has('is-sel')) && badWrites(S.root).length === 0, 'under reduced motion the set still opens, without flights');
  S.close();
  // Let loose, in the station.
  store.delete('mv:algebra-places');
  store.delete('mv:algebra-view');
  store.delete('mv:map-loose');
  reducedMotion = false;
  S = open('');
  {
    const formsNow = () => circlesOf(S.root).filter((c) => c.depth === 2 && !c.open);
    const famsNow = () => circlesOf(S.root).filter((c) => c.depth === 1 && c.open);
    const overlapOf = (cs) => { let w = -Infinity; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) w = Math.max(w, cs[i].r + cs[j].r - Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y)); return w; };
    const outOf = (cs, fams) => { let w = 0; for (const c of cs) { let best = Infinity; for (const f of fams) best = Math.min(best, Math.hypot(c.x - f.x, c.y - f.y) + c.r - f.r); w = Math.max(w, best); } return w; };
    const sigOf = (cs) => cs.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)},${c.r.toFixed(1)}`).join(' ');
    const moveOf = (a, b) => { let w = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) w = Math.max(w, Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y)); return w; };
    S.click(S.q('#algebra-family-additive'));
    const packed = formsNow();
    const btn = S.q('#algebra-loose');
    ok(!!btn && btn.getAttribute('aria-pressed') === 'false' && btn.tagName.toLowerCase() === 'button' && packed.length >= 4 && overlapOf(packed) > 1, `the Loose button is a real button, off at first; packed forms overlap (${overlapOf(packed).toFixed(1)} px)`);
    run('loose', () => btn.fire('click', { detail: 1 }));
    run('loose', () => frames(1));
    const one = formsNow();
    let hop = moveOf(packed, one);
    let prevC = one;
    let midMiss = 0;
    run('loose', () => { for (let i = 0; i < 90; i++) { frames(1); const now = formsNow(); hop = Math.max(hop, moveOf(prevC, now)); prevC = now; if (i === 6) midMiss = edgeMiss(S.root).worst; } });
    const loose = formsNow();
    ok(one.length === packed.length && moveOf(packed, one) < 2.5 && hop < 9, `let loose, nothing jumps: the first frame moves a form ${moveOf(packed, one).toFixed(2)} px, and no frame more than ${hop.toFixed(1)} px`);
    ok(btn.getAttribute('aria-pressed') === 'true' && overlapOf(loose) < 0 && outOf(loose, famsNow()) < 1, `settled, no two forms overlap (${(-overlapOf(loose)).toFixed(1)} px apart at the tightest) and each is inside its family's outline`);
    miss = edgeMiss(S.root);
    ok(miss.seen > 4 && miss.worst < 0.25 && midMiss < 0.25, `loose: lines still end on the borders, in mid-motion too (${miss.seen} ends, worst ${Math.max(miss.worst, midMiss).toFixed(2)} px)`);
    run('rest', () => frames(60));
    ok(queue.length === 0 && sigOf(formsNow()) === sigOf(loose) && badWrites(S.root).length === 0, 'at rest nothing is scheduled: no frame is asked for until something moves');
    // Drag one into the others.
    const face = faces(S.root, 'am-node')[0];
    const others = formsNow();
    dragEl(face, 46, 30);
    run('drag loose', () => frames(120));
    const after = formsNow();
    let made = 0;
    for (let i = 0; i < Math.min(others.length, after.length); i++) if (Math.hypot(others[i].x - after[i].x, others[i].y - after[i].y) > 3) made++;
    ok(made >= 2 && overlapOf(after) < 1.5 && queue.length === 0 && !S.root.querySelectorAll('.am-zoom button')[3].hidden, `a dragged form moves its neighbours over, they settle again without overlapping, and Tidy is offered (${made} moved)`);
    S.click(S.root.querySelectorAll('.am-zoom button')[3]);
    ok(store.has('mv:map-loose') && /algebra/.test(store.get('mv:map-loose')), 'the choice is remembered for this map');
    // Packed again.
    run('pack', () => btn.fire('click', { detail: 1 }));
    run('pack', () => frames(2));
    const easing = formsNow();
    run('pack', () => frames(140));
    const again = formsNow();
    ok(btn.getAttribute('aria-pressed') === 'false' && moveOf(again, packed) < 0.11 && sigOf(easing) !== sigOf(again) && queue.length === 0 && !/algebra/.test(store.get('mv:map-loose') || ''), `packed again: the forms ease back and land on their packed places (${moveOf(again, packed).toFixed(2)} px off)`);
    // Left loose, the map opens loose and already settled.
    run('loose', () => btn.fire('click', { detail: 1 }));
    run('loose', () => frames(140));
    const rest1 = sigOf(loose);
    // In 3D too.
    S.click(S.q('#algebra-3d'));
    ok(S.root.dataset.proj === '3d' && badWrites(S.root).length === 0 && circlesOf(S.root).length > 0 && queue.length === 0, 'loose in 3D: the spheres have their own rest, and the picture draws and comes to rest');
    S.click(S.q('#algebra-3d'));
    S.close();
    S = open('');
    S.click(S.q('#algebra-family-additive'));
    const reopened = formsNow();
    ok(S.q('#algebra-loose').getAttribute('aria-pressed') === 'true' && overlapOf(reopened) < 0 && moveOf(reopened, loose) < 0.3, 'opened again, the map is loose from the first frame, in the same arrangement as before');
    S.click(S.q('#algebra-layout'));
    ok(S.root.dataset.layout === 'mandel' && S.q('#algebra-loose').hidden && badWrites(S.root).length === 0, 'on the Mandelbrot set the places are fixed: the Loose button steps aside');
    S.click(S.q('#algebra-layout'));
    ok(!S.q('#algebra-loose').hidden && overlapOf(formsNow()) < 0, 'back on the wheel the map is loose again');
    S.close();
    // Reduced motion: no animation, straight to the settled arrangement.
    store.delete('mv:map-loose');
    store.delete('mv:algebra-view');
    reducedMotion = true;
    S = open('');
    S.click(S.q('#algebra-family-additive'));
    run('still', () => S.q('#algebra-loose').fire('click', { detail: 1 }));
    run('still', () => frames(1));
    const still1 = formsNow();
    run('still', () => frames(30));
    ok(overlapOf(still1) < 0 && sigOf(still1) === sigOf(formsNow()) && sigOf(still1) === rest1 && queue.length === 0, 'under reduced motion the forms are settled in the very next frame, in the same arrangement, with no animation');
    S.close();
    store.delete('mv:map-loose');
  }
  await new Promise((r) => setTimeout(r, 50));
  console.warn = realWarn;
  ok(errors.length === 0 && late.length === 0, `the station ran without an exception${[...errors, ...late].slice(0, 4).map((e) => `\n      ${e}`).join('')}`);
}

// ---- fly through: which links hand the reader to another map
{
  ok(isMapRoute('#t2/algebra-cif') === 'algebra' && isMapRoute('#all/frontier-fft.follow') === 'frontier' && isMapRoute('#rh/mindmap') === 'mindmap', 'a link to a map is recognised, with or without a place in it');
  ok(isMapRoute('#t2/cif') === null && isMapRoute('#t2/algebraic') === null && isMapRoute('https://en.wikipedia.org/wiki/Map') === null && isMapRoute('') === null, 'a link to anything else is left alone');
}

if (fails.length) { console.error(`check-map: ${fails.length} of ${n} checks FAILED`); for (const f of fails) console.error(`  FAIL ${f}`); process.exit(1); }
console.log(`check-map: ${n} of ${n} checks pass`);
