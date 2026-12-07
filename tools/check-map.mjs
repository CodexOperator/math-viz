// tools/check-map.mjs — checks the pure maths behind the maps (js/map/*.js). No browser needed.
//   node tools/check-map.mjs [--quiet]
import { cardioid, inCardioid, cardioidBulb, subBulb, fractions, walkBulbs, arrange, escapeTime, period, BIG_BULBS } from '../js/map/mandelbrot.js';
import { sdf, labelSpot } from '../js/map/edges.js';
import { approach } from '../js/map/levels.js';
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
import { LOOSE, HIVE, createField, step, advance, settle, pin, unpin, worstOverlap, outside, backFactor, breath, hive, mix, mixPlan, MIX } from '../js/map/loose.js';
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
    const g = curveGeom(a, b, ctrlOf(a, b, i % 2 === 1 ? -0.13 : 0.13), 1, 6.5);
    worst = Math.max(worst, Math.abs(sdf(g.p.x, g.p.y, a) - 1), Math.abs(sdf(g.q.x, g.q.y, b) - 6.5));
  }
  ok(worst < 0.01, `an edge starts on one border and stops an arrowhead short of the other (off by ${worst.toFixed(4)})`);
  const a = { x: 0, y: 0, hw: 60, hh: 60, r: 60 };
  const b = { x: 400, y: 0, hw: 60, hh: 60, r: 60 };
  const g = curveGeom(a, b, ctrlOf(a, b, 0.13), 1, 6.5);
  const blocker = { x: g.mx, y: g.my, hw: 50, hh: 30, r: 10 };
  const spot = labelSpot(g, [a, b, blocker], 16);
  ok(sdf(spot.x, spot.y, blocker) >= 15 && sdf(spot.x, spot.y, a) >= 15 && sdf(spot.x, spot.y, b) >= 15, 'a label moves off a node that sits on the middle of its edge');
  const free = labelSpot(g, [a, b], 16);
  ok(near(free.x, g.mx, 1e-6) && near(free.y, g.my, 1e-6), 'a label with room stays at the middle of its edge');
}

// ---- easing a value to its target
{
  ok(approach(1, 3, 0.5) === 1.5 && approach(2.8, 3, 0.5) === 3 && approach(3, 1, 0.5) === 2.5, 'approach moves by one step and lands exactly');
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

// ---- entropy: the sunflower every group heads for (z_k = sqrt(k + 1/2) e^{ikγ}, γ the golden angle)
{
  let worst = Infinity; let out = 0; let fill = 1;
  for (let n = 2; n <= 600; n += n < 80 ? 1 : 37) {
    const P = []; for (let k = 0; k < n; k++) P.push(mix(k, n, {}));
    for (let a = 0; a < n; a++) { out = Math.max(out, Math.hypot(P[a].x, P[a].y) + P[a].r); for (let b = a + 1; b < n; b++) worst = Math.min(worst, Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y) - P[a].r - P[b].r); }
    if (n >= 20) fill = Math.min(fill, n * mixPlan(n).r ** 2);
  }
  ok(worst > 0 && out <= 1 + 1e-9, `entropy: in the sunflower no two circles touch and none leaves the disc (2 to 600 circles; the tightest pair is ${worst.toFixed(4)} apart)`);
  ok(fill > 0.3 && Math.abs(MIX.GOLD - 2 * Math.PI / (((1 + Math.sqrt(5)) / 2) ** 2)) < 1e-12, `entropy: the turn is the golden angle 2π/φ² and the circles cover at least ${(fill * 100).toFixed(0)}% of the disc`);
}

// ---- loose: a hive (every circle has a loose place close to its packed one), and the float round an expanded node
{
  // The hive on real packings: 2 to 37 equal circles at every depth, and a wheel with a big hub.
  const steady = (i, k) => ((Math.imul(i + 1, 2654435761 + k * 40503) >>> 8) & 0xffff) / 65536;
  let worst = -Infinity; let reach = 0; let grow = 0; let tried = 0; let gapLo = Infinity; let gapHi = 0; let same = 0;
  const placed = (pack, depth, L, J = 0, T = 0, overlap = 0.06) => pack.pts.map((q, i) => {
    const r = q.r || 1;
    const o = hive(depth, [steady(i, 1), steady(i, 2), steady(i, 3)], L, J, T, overlap, {});
    return { x: q.x * o.s + o.jx * r, y: q.y * o.s + o.jy * r, r: r * o.q, x0: q.x, y0: q.y, r0: r };
  });
  for (let depth = 1; depth <= 4; depth++) {
    for (let n = 2; n <= 37; n++) {
      for (const pack of [hexPack(n, { overlap: 0.06 }), ringPack(n, 0)]) {
        const cs = placed(pack, depth, 1, 0, 0, pack.centre ? 0.06 : 0);
        tried++;
        for (let i = 0; i < cs.length; i++) {
          reach = Math.max(reach, Math.hypot(cs[i].x - cs[i].x0, cs[i].y - cs[i].y0) / (2 * cs[i].r0));
          let near = Infinity;
          for (let j = 0; j < cs.length; j++) if (j !== i) { const gap = Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y) - cs[i].r - cs[j].r; worst = Math.max(worst, -gap / Math.min(cs[i].r, cs[j].r)); near = Math.min(near, gap / cs[i].r0); }
          if (pack.centre && n >= 7) { gapLo = Math.min(gapLo, near); gapHi = Math.max(gapHi, near); }
        }
        grow = Math.max(grow, hug(cs.map((c) => ({ x: c.x, y: c.y, r: c.r }))) / pack.R - 1);
        const back = placed(pack, depth, 0);
        if (back.every((c) => c.x === c.x0 && c.y === c.y0 && c.r === c.r0)) same++;
      }
    }
  }
  ok(worst < 0, `a hive at rest: no two circles of a group touch (the tightest pair is ${(-worst * 100).toFixed(1)}% of a radius apart; ${tried} packings, 2 to 37 circles, four depths)`);
  ok(reach < 0.4 && reach > 0.02, `nobody travels: within its group a circle moves at most ${(reach * 100).toFixed(0)}% of its own diameter`);
  ok(grow < 0.06 && gapLo > 0 && gapHi < 0.3 && gapHi > 2 * gapLo, `the group stays bunched: its outline grows by at most ${(grow * 100).toFixed(1)}%, and the gap to the nearest neighbour runs from ${(gapLo * 100).toFixed(1)}% to ${(gapHi * 100).toFixed(0)}% of a radius (touching, never a grid)`);
  ok(same === tried, 'packed (no breath at all) every circle is exactly on its packed place, at its packed size');
  // The breath: it starts at nothing, rises once, and sleeps; released, it eases home and never swings past.
  let rising = true; let prevL = 0; let hop = 0; let jigMax = 0; let overshoot = 0;
  for (let t = 0; t <= HIVE.TIME + 0.2; t += 1 / 60) { const b = breath(t, true, 0); if (b.L < prevL - 1e-12) rising = false; hop = Math.max(hop, b.L - prevL); prevL = b.L; jigMax = Math.max(jigMax, b.J); const o = hive(2, [0.5, 0.3, 0.7], b.L, b.J, t, 0.06, {}); overshoot = Math.max(overshoot, 1 - o.q); }
  const b0 = breath(0, true, 0); const bEnd = breath(HIVE.TIME, true, 0);
  ok(b0.L === 0 && rising && bEnd.L === 1 && bEnd.J === 0 && !bEnd.busy && hop < 0.12 && HIVE.TIME <= 2, `pressing Loose starts from exactly where things are (the breath begins at 0), rises without a jump (at most ${(hop * 100).toFixed(0)}% of the way in a frame) and sleeps after ${HIVE.TIME} s`);
  ok(jigMax > 0.2 && jigMax <= HIVE.JIG && overshoot > HIVE.SHRINK + HIVE.VARY * 0.5 && overshoot < 0.16, `on the way a circle jiggles: its size swings a little past its resting size (down to ${((1 - overshoot) * 100).toFixed(0)}% of packed) and settles`);
  let down = true; let prevD = 1;
  for (let t = 0; t <= 1.2; t += 1 / 60) { const b = breath(t, false, 1); if (b.L > prevD + 1e-12 || b.L < 0) down = false; prevD = b.L; }
  ok(down && prevD === 0 && breath(0, false, 0.6).L === 0.6 && breath(0, true, 0.6).L === 0.6, 'released, the hive eases back to the packing and never swings past; pressed or released half-way, it carries on from where it is');
}

// ---- the float round an expanded node: soft bodies with places to go to
{
  const rect = (x0, y0, x1, y1) => [{ nx: 1, ny: 0, c: x0 }, { nx: -1, ny: 0, c: -x1 }, { nx: 0, ny: 1, c: y0 }, { nx: 0, ny: -1, c: -y1 }];
  // The forms of the Algebra Map as they are drawn (seven packed in each of eight families), each sent to a place
  // further out from the middle of the frame: they must get there without passing through each other.
  const scene = (kind, W = 900, H = 600) => {
    const bodies = [];
    const rootR = Math.min(W, H) * 0.47;
    const fam = ringPack(8, 0.5);
    fam.pts.forEach((q) => {
      const fx = W / 2 + (q.x / fam.R) * rootR; const fy = H / 2 + (q.y / fam.R) * rootR; const fr = ((q.r || 1) / fam.R) * rootR;
      const a = hexPack(kind === 'many' ? 19 : 7, { overlap: 0.06 });
      a.pts.forEach((t) => { const x = fx + (t.x / a.R) * fr; const y = fy + (t.y / a.R) * fr; const r = fr / a.R; bodies.push({ x, y, r, tx: W / 2 + (x - W / 2) * 0.9 + (t.x / a.R) * fr * 0.3, ty: H / 2 + (y - H / 2) * 0.9 + (t.y / a.R) * fr * 0.3, tr: r * 0.8, kh: 1 }); });
    });
    const unit = bodies.reduce((m, b) => m + b.r, 0) / bodies.length;
    return createField({ bodies, planes: rect(8, 8, W - 8, H - 8), unit, px: 1 });
  };
  const snap = (F) => [...F.x, ...F.y].join(',');
  {
    const F = scene('forms');
    const x0 = snap(F);
    let far = 0; let k = 0;
    const started = F.awake && F.steps === 0;
    while (F.awake && k < 4000) { step(F); k++; far = Math.max(far, F.maxStep / Math.min(LOOSE.CAP * F.unit, LOOSE.CAPPX * F.px)); }
    ok(started && snap(F) !== x0 && !F.awake && worstOverlap(F) < 0.02 && outside(F) <= 0.05 && far <= 1 + 1e-9 && [...F.vx, ...F.vy].every((v2) => v2 === 0) && k * LOOSE.H <= LOOSE.MAXT + 0.01,
      `bodies start exactly where they are drawn, never move more than the cap in a step (${far.toFixed(3)} of it), end without overlapping (${(Math.max(0, worstOverlap(F)) * 100).toFixed(1)}%) inside the frame, and sleep by ${(k * LOOSE.H).toFixed(2)} s with velocities exactly zero`);
  }
  // The same start gives the same rest, at any frame rate.
  const A = scene('forms'); const B = scene('forms'); const C = scene('forms');
  settle(A);
  let guard = 0;
  while (advance(B, 1000 / 60) && guard++ < 2000);
  const beat = [7, 31, 4, 50, 16.7, 90, 2];
  guard = 0;
  while (advance(C, beat[guard % beat.length]) && guard++ < 5000);
  ok(snap(A) === snap(B) && snap(A) === snap(C), 'the same start gives exactly the same rest: settled at once, at 60 frames a second, or at a ragged frame rate');
  const before = A.steps;
  ok(advance(A, 16.7) === false && A.steps === before, 'a field at rest costs nothing: advance() does no step');
  // A circle in the hand moves the others over, and floats back to its place when it is dropped.
  const rest = snap(A).split(',').map(Number);
  const tx = A.x[9]; const ty = A.y[9];
  pin(A, 0, tx, ty);
  let dragFar = 0;
  for (let i = 0; i < 480; i++) { step(A); dragFar = Math.max(dragFar, A.maxStep); }
  let shoved = 0;
  for (let i = 1; i < A.n; i++) if (Math.hypot(A.x[i] - rest[i], A.y[i] - rest[A.n + i]) > 0.1 * A.unit) shoved++;
  ok(near(A.x[0], tx, 1e-9) && near(A.y[0], ty, 1e-9) && shoved >= 1 && dragFar <= LOOSE.CAPPX + 1e-9, `a held circle goes where the finger is, no faster than the cap, and its neighbours make room (${shoved} moved over)`);
  unpin(A);
  settle(A);
  ok(!A.awake && worstOverlap(A) < 0.02 && Math.hypot(A.x[0] - rest[0], A.y[0] - rest[A.n]) < 0.5 * A.unit, `dropped, it floats back to its own place and the others settle round it (${(Math.hypot(A.x[0] - rest[0], A.y[0] - rest[A.n]) / A.unit).toFixed(2)} radii off)`);
  // The way home: eased, never past, never a jump.
  let mono = true; let prevF = 1; let hop = 0;
  for (let t = 0; t <= 1.2; t += 1 / 60) { const f = backFactor(t); if (f > prevF + 1e-12 || f < 0) mono = false; hop = Math.max(hop, prevF - f); prevF = f; }
  ok(backFactor(0) === 1 && mono && prevF === 0 && hop < 0.075, `packed again: a circle eases home and never swings past (at most ${(hop * 100).toFixed(1)}% of the way in one frame, home in under a second)`);
  // The float round an expanded node: a rounded bubble in the middle, the others on their places round its rim.
  const bodies = [{ x: 300, y: 300, r: 30, tx: 450, ty: 300, tr: 230, kh: 3, box: { hw: 30, hh: 30, rr: 30, thw: 300, thh: 230, trr: 96 } }];
  const bubble = { x: 450, y: 300, hw: 300, hh: 230, r: 96 };
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * Math.PI;
    let d = 0;
    while (sdf(450 + d * Math.cos(a), 300 + d * Math.sin(a), bubble) < 28) d += 0.5;
    bodies.push({ x: 300 + 70 * Math.cos(a), y: 300 + 70 * Math.sin(a), r: 28, tx: 450 + d * Math.cos(a), ty: 300 + d * Math.sin(a), tr: 22, kh: 1 });
  }
  const Fz = createField({ bodies, planes: rect(0, 0, 900, 600), unit: 22, px: 1 });
  let zFar = 0;
  while (Fz.awake && Fz.steps < 4000) { step(Fz); zFar = Math.max(zFar, Fz.maxStep); }
  ok(!Fz.awake && Fz.bx.hw === 300 && Fz.bx.hh === 230 && near(Fz.x[0], 450, 0.5) && near(Fz.y[0], 300, 0.5) && worstOverlap(Fz) < 0.02 && outside(Fz) <= 0.05 && zFar <= LOOSE.CAPPX + 1e-9,
    `an expanded node grows from its circle into its bubble in the middle; the related ones settle round its rim without overlapping it (${Fz.time.toFixed(2)} s, deepest overlap ${(Math.max(0, worstOverlap(Fz)) * 100).toFixed(1)}%)`);
  const big = scene('many', 2400, 1400);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 240; i++) step(big);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  ok(ms < 400, `a second of ${big.n} floating circles takes ${ms.toFixed(0)} ms to work out`);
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
    // The picture is painted on a canvas, so there are no elements for circles and lines. The engine says what it
    // paints (map.scene()); here that is dressed as the elements the checks below ask for: a path per circle with its
    // classes, a group per line with its curve, its arrowheads and its tap target, a count per thick line.
    const real = root.querySelectorAll.bind(root);
    const node = (tag, cls, attrs = {}, kids = []) => { const n = new FakeNode(tag); n.className = cls; for (const [k, v] of Object.entries(attrs)) n.attrs.set(k, String(v)); for (const k of kids) { n.children.push(k); k.parentNode = n; } return n; };
    root.querySelectorAll = (sel) => {
      const m = /^\.mp-(c|e|hit|n|back|svg)\b/.exec(sel);
      if (!m || !frame.__map) return real(sel);
      const sc = frame.__map.scene();
      let all = [];
      if (m[1] === 'c') all = sc.circles.map((c) => node('path', c.cls, { d: c.d, 'data-n': c.id }));
      else if (m[1] === 'back') all = [node('path', 'mp-back', { d: sc.back })];
      else if (m[1] === 'n') all = sc.lines.filter((l) => l.count).map((l) => node('g', 'mp-n', { transform: `translate(${l.x.toFixed(1)} ${l.y.toFixed(1)})` }, [node('circle', ''), Object.assign(node('text', ''), { _text: String(l.count) })]));
      else if (m[1] === 'e' || m[1] === 'hit') {
        all = sc.lines.map((l) => { const g = node('g', l.cls, {}, [node('path', 'mp-edge', { d: l.d }), node('path', 'mp-head', { d: l.heads }), node('path', 'mp-hit', { d: l.hit, 'data-b': l.key })]); g.style['--w'] = l.w; return g; });
        if (m[1] === 'hit') all = all.map((g) => g.children[2]);
      }
      return all.filter((n) => n.matchesOne(sel.trim().split(/\s+/).pop()));
    };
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
  // A route to one form: it opens on the map itself. Its circle grows into a bubble that holds what the card held,
  // and what is related to it floats round the rim.
  S.close();
  S = open('exp-x');
  {
    // What arrives along its lines rides in as small tokens, once each, and then the map sleeps again.
    let seen = 0; let first = -1; let lastAt = -1; let inFrame = true; let jump = 0; let prev = null;
    for (let i = 0; i < 520; i++) {
      frames(1);
      const t = S.q('.mp-token');
      if (t) {
        seen++; if (first < 0) first = i; lastAt = i;
        const v = numsOf(t.style.transform);
        if (v[0] < -20 || v[0] > FRAME.w + 20 || v[1] < -20 || v[1] > FRAME.h + 20) inFrame = false;
        if (prev && prev.el === t) jump = Math.max(jump, Math.hypot(v[0] - prev.x, v[1] - prev.y));
        prev = { el: t, x: v[0], y: v[1] };
      }
    }
    ok(seen > 30 && first > 5 && inFrame && jump < 30 && !S.q('.mp-token') && queue.length === 0, `values travel in along the lines as small tokens (${seen} frames of flight, from frame ${first} to ${lastAt}, biggest step ${jump.toFixed(1)} px), and afterwards nothing runs`);
  }
  const focusOf = () => S.root.querySelectorAll('.mp-c').filter((c) => c.classes.has('is-focus'));
  const boxOf = (c) => { const v = numsOf(c.attrs.get('d') || ''); return { x0: v[0] - v[4], x1: v[0] + v[2] + v[4], y0: v[1], w: v[2] + 2 * v[4] }; };
  {
    const bub = focusOf();
    const inner = S.q('.mp-content');
    const b = bub.length ? boxOf(bub[0]) : { w: 0, x0: 0, x1: 0 };
    ok(S.root.dataset.layout === 'mandel' && bub.length === 1 && !!inner && /algebra-exp-x/.test(g.location.hash) && !S.q('.am-panel').hidden, `on the set, a route to one form opens it on the map: one bubble, with its content inside, and the same details below the map (${g.location.hash})`);
    ok(b.w > 0.5 * Math.min(FRAME.w, FRAME.h) && b.x0 >= 0 && b.x1 <= FRAME.w && /h[\d.]+a/.test(bub[0].attrs.get('d')), `the bubble fills most of the frame and stays inside it (${b.w.toFixed(0)} px wide of ${FRAME.w})`);
    ok(count(inner, '.cv-title') === 1 && count(inner, '.cv-move') >= 1 && count(inner, '.cv-crumb') >= 2 && count(S.root, '.am-card:not([hidden])') === 0, 'inside it: the title, the way back out, and the moves from this form; no card floats over the map');
    const rim = circlesOf(S.root).filter((c) => !c.open && !c.el.classes.has('is-focus'));
    const overlap = rim.filter((c) => c.x > b.x0 + c.r && c.x < b.x1 - c.r && c.y > b.y0 + c.r && c.y < b.y0 + 2 * (FRAME.h / 2 - b.y0) - c.r);
    ok(rim.length >= 4 && overlap.length === 0 && faces(S.root, 'am-sat').length > 0, `the other circles are still there, round the bubble and not under it (${rim.length} drawn, ${faces(S.root, 'am-sat').length} of them its own parts)`);
    miss = edgeMiss(S.root, false);
    ok(miss.worst < 0.3, `their lines still end on borders (${miss.seen} ends on circles, worst ${miss.worst.toFixed(2)} px)`);
  }
  const part = faces(S.root, 'am-sat').find((b) => b.classes.has('has-steps')) || faces(S.root, 'am-sat')[0];
  S.tap(part);
  frames(120);
  ok(!S.q('.am-card').hidden && focusOf().length === 1 && /\.card\./.test(g.location.hash) && /of \d+ in this form/.test(S.q('.mp-content').textContent), 'tapping one of its parts on the rim makes that part the expanded bubble (one level down), with its card repeated below');
  if (S.q('.mp-content [data-go]')) S.click(S.q('.mp-content [data-go]'));
  frames(200);
  ok(/\.card\.\d+\.\d+/.test(g.location.hash) && focusOf().length === 1, `a step picked inside the bubble is the next bubble down (${g.location.hash})`);
  {
    const before = g.location.hash;
    S.frame.fire('keydown', { key: 'ArrowRight' });
    frames(120);
    const hopped = g.location.hash;
    S.frame.fire('keydown', { key: 'Escape' });
    frames(120);
    ok(hopped !== before && /\.card\.\d+$/.test(g.location.hash) && focusOf().length === 1, `the right arrow hops to the step beside it, and Escape steps back out one level (${hopped.split('algebra-')[1]} -> ${g.location.hash.split('algebra-')[1]})`);
    S.frame.fire('pointerdown', { target: S.frame, clientX: 3, clientY: 3 }); S.frame.fire('pointerup', { target: S.frame, clientX: 3, clientY: 3 });
    frames(120);
    ok(!/\.card\./.test(g.location.hash) && focusOf().length === 1 && S.q('.am-card').hidden, 'a tap outside the bubble steps out again: back to the form');
  }
  const size = count(S.root, '.mp-html *') + count(S.root, '.mp-svg *');
  ok(badWrites(S.root).length === 0, `an expanded node writes only finite numbers${badWrites(S.root).slice(0, 2).join('; ')}`);
  ok(size < 900, `and keeps the page small (${size} elements in the picture)`);
  S.click(S.root.querySelectorAll('.am-zoom button')[2]);
  frames(200);
  ok(focusOf().length === 0 && !S.q('.mp-content') && faces(S.root, 'am-sat').length === 0 && faces(S.root, 'am-hero').length >= 2, 'All steps all the way out: no bubble, and everything is back in its own place');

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

  // 3D is a turntable: sideways spins the map about its own upright axis, up and down only tilts it.
  S.click(S.q('#algebra-layout'));
  S.click(S.q('#algebra-3d'));
  frames(80);
  ok(S.root.dataset.proj === '3d' && S.root.dataset.layout === 'wheel' && !S.q('#algebra-level').hidden && badWrites(S.root).length === 0, `3D on the wheel draws without bad numbers, and offers Level${badWrites(S.root).slice(0, 2).join('; ')}`);
  ok(S.frame.__map.scene().faces.some((f) => Math.abs(f.dz) > 1), 'in 3D every face has a depth: nearer circles are painted over further ones');
  {
    const PIV = { x: 58 + 6 + (FRAME.w - 58 - 12) / 2, y: FRAME.h / 2 };
    const fams = () => new Map(circlesOf(S.root).filter((c) => c.depth === 1).map((c) => [c.el.attrs.get('data-n'), c]));
    const flatness = (m) => { const v = [...m.values()]; return (Math.max(...v.map((c) => c.y)) - Math.min(...v.map((c) => c.y))) / (Math.max(...v.map((c) => c.x)) - Math.min(...v.map((c) => c.x))); };
    // A drag on the background. hold: wait before letting go, so that it does not coast.
    const free = () => { for (let y = 12; y < FRAME.h; y += 9) for (let x = 70; x < FRAME.w; x += 9) if (!S.frame.__map.hitAt(x, y)) return { x, y }; return { x: 300, y: 300 }; };
    const turn = (dx, dy, hold = true) => run('turn', () => { const o = free(); S.frame.fire('pointerdown', { target: S.frame, clientX: o.x, clientY: o.y }); for (let i = 1; i <= 20; i++) { S.frame.fire('pointermove', { target: S.frame, clientX: o.x + (dx * i) / 20, clientY: o.y + (dy * i) / 20 }); frames(1); } if (hold) frames(8); S.frame.fire('pointerup', { target: S.frame, clientX: o.x + dx, clientY: o.y + dy }); frames(hold ? 5 : 0); });
    const polar = (m) => new Map([...m].map(([id, c]) => [id, { d: Math.hypot(c.x - PIV.x, c.y - PIV.y), a: Math.atan2(c.y - PIV.y, c.x - PIV.x) }]));
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const turned = (A, B) => { let lo = Infinity; let hi = -Infinity; let dd = 0; for (const [id, p] of A) { const q = B.get(id); if (!q || p.d < 20) continue; const t = wrap(q.a - p.a); lo = Math.min(lo, t); hi = Math.max(hi, t); dd = Math.max(dd, Math.abs(q.d - p.d)); } return { lo, hi, dd }; };
    const tilt0 = flatness(fams());
    turn(0, 400);
    const A = polar(fams());
    ok(Math.abs(flatness(fams()) - 1) < 0.25 && tilt0 < 0.85, `dragging down brings the map face on, and stops there (height over width ${tilt0.toFixed(2)} -> ${flatness(fams()).toFixed(2)})`);
    turn(120, 0);
    const B = polar(fams());
    const w1 = turned(A, B);
    ok(Math.abs(w1.lo - w1.hi) < 0.02 && Math.abs(w1.lo + 0.72) < 0.03 && w1.dd < 1.5, `face on, a sideways drag spins it like a wheel: every family turns by the same angle about the middle and keeps its distance (${w1.lo.toFixed(3)} rad, distances within ${w1.dd.toFixed(2)} px)`);
    turn(0, -600);
    const edge = flatness(fams());
    turn(120, 0);
    turn(0, 600);
    const C = polar(fams());
    const w2 = turned(B, C);
    ok(edge < 0.3 && edge > 0.02 && Math.abs(w2.lo - w2.hi) < 0.02 && Math.abs(w2.lo - w1.lo) < 0.03 && w2.dd < 1.5, `tilted until it lies nearly edge on (height over width ${edge.toFixed(2)}), the same sideways drag spins it by the same angle about its own axis: no roll, whatever the tilt (${w2.lo.toFixed(3)} rad)`);
    turn(0, -200);
    S.frame.fire('dblclick', { target: S.frame });
    frames(120);
    ok(Math.abs(flatness(fams()) - tilt0) < 0.03, `a double click levels it: the tilt is back where 3D starts (${flatness(fams()).toFixed(2)})`);
    S.click(S.q('#algebra-level'));
    // Let go while moving: it coasts a little and stops by itself.
    turn(0, 400);
    const D0 = polar(fams());
    turn(160, 0, false);
    const D1 = polar(fams());
    let coastFrames = 0;
    run('coast', () => { for (let f = 0; f < 400 && queue.length; f++) { frames(1); coastFrames++; } });
    const coast = turned(D1, polar(fams()));
    ok(coast.lo < -0.02 && Math.abs(coast.lo) < 1.2 * Math.abs(turned(D0, D1).lo) + 0.5 && coastFrames > 8 && coastFrames < 240 && queue.length === 0, `let go while spinning, it coasts on (${coast.lo.toFixed(2)} rad more over ${coastFrames} frames) and comes to rest: no frames after that`);
    const E0 = fams();
    run('scroll', () => { S.frame.fire('wheel', { deltaX: 60, deltaY: 2, deltaMode: 0, clientX: 450, clientY: 300 }); frames(3); });
    const sw = turned(polar(E0), polar(fams()));
    ok(Math.abs(sw.lo - 0.24) < 0.02 && sw.dd < 1.5 && Math.abs([...fams().values()][0].r - [...E0.values()][0].r) < 0.01, `in 3D a sideways two-finger scroll spins the turntable and does not zoom (${sw.lo.toFixed(2)} rad)`);
    run('zoom', () => { S.frame.fire('wheel', { deltaX: 2, deltaY: -60, deltaMode: 0, clientX: 450, clientY: 300 }); frames(3); });
    ok([...fams().values()][0].r > [...E0.values()][0].r * 1.05, 'an up and down scroll still zooms');
    S.click(S.root.querySelectorAll('.am-zoom button')[2]);
    S.click(S.q('#algebra-level'));
    frames(120);
    // A form is still a thing to drag, not a handle on the camera.
    range.value = '1'; range.fire('input'); frames(60);
    const node = faces(S.root, 'am-node')[0];
    const at = dragEl(node, 40, 24);
    const moved = numsOf(node.style.transform);
    ok(Math.abs(moved[0] - at[0] - 40) < 1.5 && Math.abs(moved[1] - at[1] - 24) < 1.5 && !S.root.querySelectorAll('.am-zoom button')[3].hidden, `in 3D a dragged form stays under the pointer (moved ${(moved[0] - at[0]).toFixed(1)}, ${(moved[1] - at[1]).toFixed(1)} for 40, 24)`);
    S.click(S.root.querySelectorAll('.am-zoom button')[3]);
    S.click(S.q('#algebra-lod-auto'));
    // A family picked in 3D opens as a round bubble in the middle of the free part of the frame.
    S.click(S.q('#algebra-family-power'));
    frames(240);
    const bub = S.root.querySelectorAll('.mp-c').find((c) => c.classes.has('is-focus'));
    const v = bub ? numsOf(bub.attrs.get('d')) : [];
    const bx = v.length ? v[0] + v[2] / 2 : 0; const by = v.length ? v[1] + v[4] + v[10] / 2 : 0;
    ok(bub && Math.abs(bx - PIV.x) < 6 && Math.abs(by - PIV.y) < 6 && v[2] < 1 && v[4] > 0.25 * FRAME.h, `in 3D a picked family opens as a round bubble in the middle of the free part of the frame (${bx.toFixed(0)}, ${by.toFixed(0)}; wanted ${PIV.x.toFixed(0)}, ${PIV.y})`);
  }
  S.click(S.root.querySelectorAll('.am-zoom button')[2]);
  frames(100);
  S.click(S.q('#algebra-tour'));
  ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'true', 'a tour starts');
  run('tour', () => frames(1000, 60));
  ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'false' && badWrites(S.root).length === 0, 'the tour visits every family and ends by itself');
  // The Mandelbrot arrangement is a flat picture: 3D steps aside, and comes back with the wheel.
  S.click(S.q('#algebra-layout'));
  frames(80);
  ok(S.root.dataset.layout === 'mandel' && S.root.dataset.proj === 'flat' && S.q('#algebra-3d').hidden && S.q('#algebra-level').hidden && S.frame.__map.scene().faces.every((f) => f.dz === 0) && badWrites(S.root).length === 0, 'on the Mandelbrot set there is no 3D: the button is gone and the map lies flat');
  ok(JSON.parse(store.get('mv:algebra-view')).d3 === true, 'the wish for 3D is kept for the wheel');
  S.click(S.q('#algebra-layout'));
  frames(80);
  ok(S.root.dataset.layout === 'wheel' && S.root.dataset.proj === '3d' && !S.q('#algebra-3d').hidden, 'back on the wheel, 3D is on again');
  S.click(S.q('#algebra-3d'));
  frames(80);
  ok(S.root.dataset.proj === 'flat' && S.frame.__map.scene().faces.every((f) => f.dz === 0), 'leaving 3D lands flat again');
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
    S = open('');
    { const rg = S.q('#algebra-lod'); rg.value = '1'; rg.fire('input'); }
    frames(120);
    const node = S.q('#algebra-node-x-to-n');
    const famOfNode = () => circlesOf(S.root).find((c) => c.depth === 1 && c.el.attrs.get('data-n') === 'f:power');
    const famBefore = famOfNode();
    const at = dragEl(node, 40, 24);
    const moved = numsOf(node.style.transform);
    const saved = JSON.parse(store.get('mv:algebra-places') || '{}');
    ok(Math.abs(moved[0] - at[0] - 40) < 1 && Math.abs(moved[1] - at[1] - 24) < 1 && Object.keys(saved).length === 1 && Object.keys(saved[layout]).length === 1 && !S.root.querySelectorAll('.am-zoom button')[3].hidden, `${layout}: a dragged form follows the pointer and its place is saved (${Object.keys(saved)[0]})`);
    miss = edgeMiss(S.root, layout === 'wheel');
    ok(miss.worst < 0.3, `${layout}: after the drag the lines still end on the borders (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
    if (layout === 'wheel') {
      // Drag it well out of the family: the family's outline must follow.
      dragEl(node, 320, 0);
      const famAfter = famOfNode();
      const out = numsOf(node.style.transform);
      const formR = circlesOf(S.root).find((c) => c.depth === 2 && c.el.attrs.get('data-n') === 'x-to-y').r;      // a form of the same family: the dragged one is off the frame by now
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
  { let any = false; for (let i = 0; i < 200; i++) { frames(1); if (S.q('.mp-token')) any = true; } ok(!any && !!S.q('.mp-content'), 'under reduced motion the form is open and no tokens travel'); }
  S.click(S.q('#algebra-layout'));
  ok(S.root.dataset.layout === 'mandel' && !!S.root.querySelectorAll('.mp-c').find((c) => c.classes.has('is-sel')) && badWrites(S.root).length === 0, 'under reduced motion the set still opens, without flights');
  S.close();
  // Let loose, in the station.
  store.delete('mv:algebra-places');
  store.delete('mv:algebra-view');
  store.delete('mv:map-loose');
  reducedMotion = false;
  {
    const formsNow = () => circlesOf(S.root).filter((c) => c.depth === 2 && !c.open).sort((a, b) => (a.el.attrs.get('data-n') < b.el.attrs.get('data-n') ? -1 : 1));
    const overlapOf = (cs) => { let w = -Infinity; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) w = Math.max(w, cs[i].r + cs[j].r - Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y)); return w; };
    // The part of the frame the controls leave free: the circles must end up in it, and all over it.
    const BOX = { x0: 58 + 6, y0: 6, x1: FRAME.w - 6, y1: FRAME.h - 6 };
    const outOf = (cs) => { let w = -Infinity; for (const c of cs) w = Math.max(w, BOX.x0 - (c.x - c.r), c.x + c.r - BOX.x1, BOX.y0 - (c.y - c.r), c.y + c.r - BOX.y1); return w; };
    const gapOf = (cs) => { let sum = 0; for (const c of cs) { let best = Infinity; for (const d of cs) if (d !== c) best = Math.min(best, Math.hypot(c.x - d.x, c.y - d.y) - c.r - d.r); sum += best; } return sum / cs.length; };
    const coverOf = (cs) => {
      const free = (BOX.x1 - BOX.x0) * (BOX.y1 - BOX.y0) - cs.reduce((m, c) => m + Math.PI * c.r * c.r, 0);
      const reach = 0.6 * Math.sqrt(free / cs.length);
      let hit = 0; let all = 0;
      for (let a = 0.5; a < 30; a++) for (let b = 0.5; b < 20; b++) { const x = BOX.x0 + (a / 30) * (BOX.x1 - BOX.x0); const y = BOX.y0 + (b / 20) * (BOX.y1 - BOX.y0); all++; if (cs.some((c) => Math.hypot(x - c.x, y - c.y) - c.r <= reach)) hit++; }
      return hit / all;
    };
    const sigOf = (cs) => cs.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)},${c.r.toFixed(1)}`).join(' ');
    const moveOf = (a, b) => { let w = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) w = Math.max(w, Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y)); return w; };
    const meanMove = (a, b) => { let w = 0; for (let i = 0; i < a.length; i++) w += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y); return w / a.length; };
    const map0 = (X) => X.frame.__map;
    const forms = () => { const rg = S.q('#algebra-lod'); rg.value = '1'; rg.fire('input'); run('forms', () => frames(60)); };
    // One run: every form on screen, packed; then let loose, frame by frame.
    const burst = () => {
      S = open('');
      forms();
      const packed = formsNow();
      const btn = S.q('#algebra-loose');
      run('loose', () => btn.fire('click', { detail: 1 }));
      run('loose', () => frames(1));
      const one = formsNow();
      let hop = moveOf(packed, one); let prevC = one; let midMiss = 0; let half = null; let n = 0;
      run('loose', () => { for (let i = 0; i < 400 && (queue.length || i < 3); i++) { frames(1); n++; const now = formsNow(); hop = Math.max(hop, moveOf(prevC, now)); prevC = now; if (i === 6) midMiss = edgeMiss(S.root).worst; if (i === 36) half = now; } });
      return { packed, one, loose: formsNow(), hop, midMiss, half, n, btn };
    };
    const R = burst();
    const { packed, loose, btn } = R;
    const famOfForm = (c) => famOf.get(c.el.attrs.get('data-n'));
    // How far each form went, in its own diameters; and how far from its family's other forms it sits.
    const travel = (a, b2) => { let w = 0; for (let i = 0; i < a.length; i++) w = Math.max(w, Math.hypot(a[i].x - b2[i].x, a[i].y - b2[i].y) / (2 * a[i].r)); return w; };
    const kinGap = (cs) => { let w = 0; for (const c of cs) { let best = Infinity; for (const d of cs) if (d !== c && famOfForm(d) === famOfForm(c)) best = Math.min(best, Math.hypot(c.x - d.x, c.y - d.y) - c.r - d.r); if (best < Infinity) w = Math.max(w, best / c.r); } return w; };
    const midOf = (cs) => { const m = new Map(); for (const c of cs) { const k = famOfForm(c); const o = m.get(k) || { x: 0, y: 0, n: 0 }; o.x += c.x; o.y += c.y; o.n++; m.set(k, o); } return [...m.entries()].sort().map(([, o]) => ({ x: o.x / o.n, y: o.y / o.n })); };
    ok(!!btn && btn.tagName.toLowerCase() === 'button' && packed.length === 56 && overlapOf(packed) > 1, `the Loose button is a real button; packed, the ${packed.length} forms overlap their neighbours (${overlapOf(packed).toFixed(1)} px)`);
    ok(moveOf(packed, R.one) < 0.01 && R.hop < 2.5 && R.hop > 0.05, `let loose, they start exactly from where they are drawn and nothing jumps: the first frame moves nothing, and no frame moves a form more than ${R.hop.toFixed(2)} px`);
    ok(btn.getAttribute('aria-pressed') === 'true' && overlapOf(loose) < 0 && outOf(loose) <= 0.5, `settled, no two forms overlap (${(-overlapOf(loose)).toFixed(1)} px apart at the tightest) and every one is inside the free part of the frame (${(-outOf(loose)).toFixed(1)} px inside)`);
    ok(travel(packed, loose) < 0.5 && travel(packed, loose) > 0.02 && loose.every((c, i) => c.r < packed[i].r && c.r > 0.88 * packed[i].r), `nothing travels: the form that went furthest moved ${(travel(packed, loose) * 100).toFixed(0)}% of its own diameter, and each is a little smaller (at most 12%)`);
    ok(kinGap(loose) < 0.45 && coverOf(loose) < coverOf(packed) + 0.05 && moveOf(midOf(packed), midOf(loose)) < 0.06 * packed[0].r * 2 * 4, `they stay bunched as hives: every form still has one of its own family within ${(kinGap(loose) * 100).toFixed(0)}% of its radius, the picture covers no more of the frame (${(coverOf(packed) * 100).toFixed(0)}% to ${(coverOf(loose) * 100).toFixed(0)}%), and the middle of a family moves ${moveOf(midOf(packed), midOf(loose)).toFixed(1)} px at most`);
    { const gaps = loose.map((c) => { let best = Infinity; for (const d of loose) if (d !== c) best = Math.min(best, Math.hypot(c.x - d.x, c.y - d.y) - c.r - d.r); return best / c.r; }); const lo = Math.min(...gaps); const hi = Math.max(...gaps);
      ok(lo > 0 && hi > 1.5 * lo && new Set(loose.map((c, i) => (c.r / packed[i].r).toFixed(3))).size > 10, `a hive is not a grid: gaps to the nearest neighbour run from ${(lo * 100).toFixed(1)}% to ${(hi * 100).toFixed(1)}% of a radius, and sizes differ a little from form to form`); }
    ok(R.n * 16.7 < 2500 && meanMove(R.half, loose) < 0.2 * Math.max(meanMove(packed, loose), 1e-9), `a soft breath and a short jiggle: most of the way in the first 0.6 s, and everything is asleep after ${(R.n * 16.7 / 1000).toFixed(2)} s`);
    miss = edgeMiss(S.root);
    ok(miss.seen > 40 && miss.worst < 0.25 && R.midMiss < 0.25, `loose: lines still end on the borders, in mid-motion too (${miss.seen} ends, worst ${Math.max(miss.worst, R.midMiss).toFixed(2)} px)`);
    const hulls = S.root.querySelectorAll('.mp-c').filter((c) => c.classes.has('is-hull') && c.classes.has('is-hive'));
    const famNow = circlesOf(S.root).filter((c) => c.depth === 1);
    ok(hulls.length === 8 && famNow.every((f) => loose.filter((c) => famOfForm(c) === f.el.attrs.get('data-n').slice(2)).every((c) => Math.hypot(c.x - f.x, c.y - f.y) + c.r <= f.r + 0.6)), `each family is drawn as a tinted hull that holds all its forms (${hulls.length} hulls)`);
    run('rest', () => frames(60));
    ok(queue.length === 0 && sigOf(formsNow()) === sigOf(loose) && badWrites(S.root).length === 0, 'at rest nothing is scheduled: no frame is asked for until something moves');
    // Only an opened node spreads the others: evenly, round the bubble. Stepping out brings the hives back.
    {
      const map = S.frame.__map;
      S.tap(faces(S.root, 'am-node').find((f) => f.attrs.get('data-node') === 'x-to-y'));
      const F = map.field();
      const rim = [];
      if (F) for (let i = 0; i < F.n; i++) if (F.has[i] && F.kh[i] === 1) rim.push({ x: F.x[i], y: F.y[i] });
      const bub = S.root.querySelectorAll('.mp-c').find((c) => c.classes.has('is-focus'));
      const cb = bub ? numsOf(bub.attrs.get('d')) : [0, 0];
      const k = map.vp.get().k; const v = map.vp.get();
      const pts = rim.map((q) => ({ x: q.x * k + v.x, y: q.y * k + v.y }));
      const mid = { x: pts.reduce((m, q) => m + q.x, 0) / (pts.length || 1), y: pts.reduce((m, q) => m + q.y, 0) / (pts.length || 1) };
      pts.sort((p1, p2) => Math.atan2(p1.y - mid.y, p1.x - mid.x) - Math.atan2(p2.y - mid.y, p2.x - mid.x));
      const steps = pts.map((q, i) => Math.hypot(q.x - pts[(i + 1) % pts.length].x, q.y - pts[(i + 1) % pts.length].y));
      const even = pts.length > 3 ? (Math.max(...steps) - Math.min(...steps)) / (steps.reduce((m, q) => m + q, 0) / steps.length) : 9;
      const angs = pts.map((q) => Math.atan2(q.y - mid.y, q.x - mid.x));
      const turnGap = Math.max(...angs.map((t, i) => { const d = angs[(i + 1) % angs.length] - t; return d < 0 ? d + 2 * Math.PI : d; }));
      ok(!!bub && cb.length > 4 && pts.length > 3 && even < 0.35 && turnGap < 1.9 * ((2 * Math.PI) / pts.length), `only an opened form spreads the others: ${pts.length} related circles sit all the way round the bubble at even steps (they differ by ${(even * 100).toFixed(0)}% of a step; the widest gap is ${((turnGap * 180) / Math.PI).toFixed(0)} degrees)`);
      run('out', () => { S.frame.fire('keydown', { key: 'Escape', target: S.frame }); frames(200); });
      ok(!map.expanded() && moveOf(formsNow(), loose) < 0.05 && queue.length === 0, `stepping out, everything returns to its hive (${moveOf(formsNow(), loose).toFixed(2)} px off)`);
    }
    // Drag one: it goes with the finger, the others stay where they are.
    const face = faces(S.root, 'am-node')[0];
    const dragged = face.attrs.get('data-node');
    dragEl(face, 46, 30);
    run('drag loose', () => frames(60));
    const after = formsNow();
    let made = 0; let went = 0;
    for (let i = 0; i < Math.min(loose.length, after.length); i++) { const dd = Math.hypot(loose[i].x - after[i].x, loose[i].y - after[i].y); if (after[i].el.attrs.get('data-n') === dragged) went = dd; else if (dd > 0.5) made++; }
    ok(Math.abs(went - Math.hypot(46, 30)) < 3 && made === 0 && queue.length === 0, `a dragged form goes with the finger (${went.toFixed(0)} px) and the rest of the hive stays put`);
    run('tidy', () => { map0(S).tidy(); frames(30); });
    ok(store.has('mv:map-loose') && /algebra/.test(store.get('mv:map-loose')), 'the choice is remembered for this map');
    // Packed again.
    run('pack', () => btn.fire('click', { detail: 1 }));
    run('pack', () => frames(2));
    const easing = formsNow();
    let backHop = 0; let prevB = easing;
    run('pack', () => { for (let i = 0; i < 140; i++) { frames(1); const now = formsNow(); backHop = Math.max(backHop, moveOf(prevB, now)); prevB = now; } });
    const again = formsNow();
    ok(btn.getAttribute('aria-pressed') === 'false' && moveOf(again, packed) < 0.01 && sigOf(easing) !== sigOf(again) && queue.length === 0 && !/algebra/.test(store.get('mv:map-loose') || '') && count(S.root, '.mp-c.is-hull') === 0, `packed again: the forms ease back and land exactly on their packed places (${moveOf(again, packed).toFixed(2)} px off; at most ${backHop.toFixed(1)} px in a frame)`);
    // In 3D too.
    run('loose', () => btn.fire('click', { detail: 1 }));
    run('loose', () => frames(200));
    S.click(S.q('#algebra-3d'));
    run('3d', () => frames(300));
    ok(S.root.dataset.proj === '3d' && badWrites(S.root).length === 0 && circlesOf(S.root).length > 0 && queue.length === 0, 'loose in 3D: the picture draws, makes room again and comes to rest');
    S.click(S.q('#algebra-3d'));
    S.close();
    // The same start gives the same picture.
    store.delete('mv:map-loose');
    store.delete('mv:algebra-view');
    const R2 = burst();
    ok(sigOf(R2.loose) === sigOf(loose), 'done again from the start, the forms come to rest in exactly the same places');
    S.close();
    // Left loose, the map opens loose and already settled.
    S = open('');
    const famsOpen = circlesOf(S.root).filter((c) => c.depth === 1);
    ok(S.q('#algebra-loose').getAttribute('aria-pressed') === 'true' && famsOpen.length === 8 && S.frame.__map.isLoose() && queue.length === 0, `opened again, the map is loose from the start and at rest`);
    S.click(S.q('#algebra-layout'));
    ok(S.root.dataset.layout === 'mandel' && S.q('#algebra-loose').hidden && badWrites(S.root).length === 0, 'on the Mandelbrot set the places are fixed: the Loose button steps aside');
    S.click(S.q('#algebra-layout'));
    forms();
    run('loose', () => frames(300));
    ok(!S.q('#algebra-loose').hidden && overlapOf(formsNow()) < 0, 'back on the wheel the map is loose again');
    S.close();
    // Reduced motion: no animation, straight to the settled arrangement.
    store.delete('mv:map-loose');
    store.delete('mv:algebra-view');
    reducedMotion = true;
    S = open('');
    forms();
    run('still', () => S.q('#algebra-loose').fire('click', { detail: 1 }));
    run('still', () => frames(1));
    const still1 = formsNow();
    run('still', () => frames(30));
    ok(overlapOf(still1) < 0 && sigOf(still1) === sigOf(formsNow()) && sigOf(still1) === sigOf(loose) && queue.length === 0, 'under reduced motion the forms are settled in the very next frame, in the same arrangement, with no animation');
    S.close();
    reducedMotion = false;
    store.delete('mv:map-loose');
  }
  // ---- what is under a point: worked out from the layout, since nothing painted is an element
  {
    store.delete('mv:algebra-view');
    S = open('');
    const map = S.frame.__map;
    const rg = S.q('#algebra-lod'); rg.value = '1'; rg.fire('input'); run('forms', () => frames(60));
    const sc = map.scene();
    const units = sc.circles.filter((c) => !/is-open/.test(c.cls));
    const groups = sc.circles.filter((c) => /is-open/.test(c.cls));
    const unitHits = units.filter((c) => { const hit = map.hitAt(c.x, c.y); return hit && hit.N && hit.N.id === c.id; }).length;
    const curves = sc.lines.filter((l) => !l.kiss);
    const lineHits = curves.filter((l) => { const hit = map.hitAt(l.x, l.y); return hit && (hit.B || hit.N); }).length;
    const own = curves.filter((l) => { const hit = map.hitAt(l.x, l.y); return hit && hit.B && hit.B.key === l.key; }).length;
    // A point of an open family that is on none of its forms and on no line: the family itself.
    let inGroup = 0; let tried = 0;
    for (const gph of groups) for (let a = 0; a < 6.28; a += 0.4) { const x = gph.x + 0.97 * gph.r * Math.cos(a); const y = gph.y + 0.97 * gph.r * Math.sin(a); if (units.some((u) => Math.hypot(x - u.x, y - u.y) < u.r + 4) || curves.some((l) => { const v = numsOf(l.d); for (let t = 0; t <= 1; t += 0.05) { const w = 1 - t; if (Math.hypot(w * w * v[0] + 2 * w * t * v[2] + t * t * v[4] - x, w * w * v[1] + 2 * w * t * v[3] + t * t * v[5] - y) < 16) return true; } return false; })) continue; tried++; const hit = map.hitAt(x, y); if (hit && hit.N && hit.N.id === gph.id) inGroup++; }
    ok(units.length === 56 && unitHits === units.length && map.hitAt(3, 3) === null, `a point on a form finds that form (${unitHits} of ${units.length}); a corner of the frame finds nothing`);
    ok(curves.length > 30 && lineHits === curves.length && own > 0.5 * curves.length && tried > 20 && inGroup === tried, `the middle of a line finds that line, or a line crossing it there, or the form lying over it (${own} of ${curves.length} lines themselves); bare ground inside a family finds the family (${inGroup} of ${tried} points)`);
    const c = units.find((u) => u.id === 'x-to-y');
    run('tap', () => { S.frame.fire('pointerdown', { target: S.frame, clientX: c.x, clientY: c.y }); S.frame.fire('pointerup', { target: S.frame, clientX: c.x, clientY: c.y }); frames(140); });
    ok(!!map.expanded() && map.expanded().id === 'x-to-y' && /x-to-y/.test(g.location.hash), 'a tap is found by where it lands: tapping the middle of a form opens that form');
    const kept = faces(S.root, 'am-node').length + faces(S.root, 'am-hero').length + faces(S.root, 'am-sat').length;
    ok(kept > 5 && S.root.querySelectorAll('.mp-html .mp-face').every((b) => b.tagName.toLowerCase() === 'button' && !!b.attrs.get('aria-label') && !!b.attrs.get('data-n')), `every circle with a face is still a real button with a name, where the keyboard and a screen reader find it (${kept} on screen)`);
    S.close();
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

// ---- one content model: every node of the Wider Map has something to show when it is opened
{
  const { atlasContent } = await import('../js/map/content.js');
  const { loadAll } = await import('../js/data/atlas/index.js');
  const atlas = await loadAll();
  const byId = new Map(atlas.nodes.map((x) => [x.id, x]));
  const kidsOf = new Map();
  for (const x of atlas.nodes) if (x.parent) { if (!kidsOf.has(x.parent)) kidsOf.set(x.parent, []); kidsOf.get(x.parent).push(x); }
  const outE = new Map(); const inE = new Map();
  for (const e of atlas.edges) { if (!outE.has(e.from)) outE.set(e.from, []); outE.get(e.from).push(e); if (!inE.has(e.to)) inE.set(e.to, []); inE.get(e.to).push(e); }
  const ctx = {
    parentOf: (x) => (x.parent ? byId.get(x.parent) : null), fieldOf: (x) => byId.get(x.field) || null, statusOf: (x) => (x.level >= 2 && x.status ? { word: x.status, cls: `s-${x.status}`, note: '' } : null),
    kindWord: (x) => x.kind || '', kids: (x) => kidsOf.get(x.id) || [], toneOf: () => '',
    linksOf: (x) => [...(outE.get(x.id) || []).map((e) => ({ id: e.to, name: byId.get(e.to).name, verb: e.rel })), ...(inE.get(x.id) || []).map((e) => ({ id: e.from, name: byId.get(e.from).name, verb: e.rel, into: true, tex: byId.get(e.from).tex || '' }))],
    sources: (x) => (x.sources || []).map((q) => ({ text: q.title, href: q.url })), course: () => [],
  };
  let bad = 0; let tokens = 0; let moves = 0; let brief = 0;
  for (const x of atlas.nodes) {
    const d = atlasContent(x, ctx);
    const d0 = atlasContent(x, ctx, 0);
    if (!d.title || d.id !== x.id || !['field', 'area', 'statement'].includes(d.kind)) bad++;
    for (const c of d.crumbs) if (!byId.has(c.id)) bad++;
    for (const b of d.blocks) for (const it of b.items) { if (b.type === 'moves') { moves++; if (!byId.has(it.go)) bad++; } else if (b.type === 'links' && !it.href) bad++; }
    for (const t of d.tokens) { tokens++; if (!byId.has(t.from) || !(t.tex || t.text)) bad++; }
    if (d0.blocks.length === 0 && d0.title === d.title) brief++;
  }
  ok(atlas.nodes.length > 100 && bad === 0 && moves > atlas.nodes.length && tokens > 50 && brief === atlas.nodes.length, `the content model describes every node of the Wider Map (${atlas.nodes.length} nodes, ${moves} moves that all lead to a node, ${tokens} travelling values that all come from one; at level 0 a name only)`);
}

if (fails.length) { console.error(`check-map: ${fails.length} of ${n} checks FAILED`); for (const f of fails) console.error(`  FAIL ${f}`); process.exit(1); }
console.log(`check-map: ${n} of ${n} checks pass`);
