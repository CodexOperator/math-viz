// tools/check-map.mjs — checks the pure maths behind the maps (js/map/*.js). No browser needed.
//   node tools/check-map.mjs [--quiet]
import { cardioid, inCardioid, cardioidBulb, subBulb, fractions, walkBulbs, arrange, escapeTime, period, BIG_BULBS } from '../js/map/mandelbrot.js';
import { sdf, edgeGeom, labelSpot } from '../js/map/edges.js';
import { levelFromScale, approach, geoAt, reach, fitScale } from '../js/map/levels.js';
import { ringRadius, bestRotation, chainSlot } from '../js/map/layouts.js';
import { projector, tracePath, circleD, ringD, flightAt } from '../js/map/project.js';
import { partsOf, stepsOf, refTitle } from '../js/map/parts.js';
import { NODES } from '../js/data/algebra/index.js';
import { ALGEBRA_FAMILIES, MORPH_LINKS } from '../js/data/morph-links.js';

const quiet = process.argv.includes('--quiet');
let n = 0;
const fails = [];
const ok = (cond, msg) => { n++; if (!cond) fails.push(msg); else if (!quiet) console.log(`  ok  ${msg}`); };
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

if (fails.length) { console.error(`check-map: ${fails.length} of ${n} checks FAILED`); for (const f of fails) console.error(`  FAIL ${f}`); process.exit(1); }
console.log(`check-map: ${n} of ${n} checks pass`);
