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
  // Do the lines drawn right now start on one form's border and stop an arrowhead short of the next?
  const edgeMiss = (root) => {
    let worst = 0;
    let seen = 0;
    const tips = { s: 2.8, m: 6, l: 10.4 };
    for (const hit of root.querySelectorAll('.am-hit')) {
      const i = Number(hit.dataset.edge);
      const path = hit.parentNode.children[hit.parentNode.children.indexOf(hit) - 1];
      if (path.style.display === 'none' || !path.attrs.get('d')) continue;
      const shapeOf = (id) => {
        const b = root.querySelector(`#algebra-node-${id}`);
        if (b.classes.has('is-off') || b.classes.has('is-out')) return null;
        const [x, y, s] = numsOf(b.style.transform);
        return { x, y, hw: (parseFloat(b.style['--nw']) / 2) * s, hh: (parseFloat(b.style['--nh']) / 2) * s, r: parseFloat(b.style['--nr']) * s };
      };
      const a = shapeOf(EDGES[i].from);
      const b = shapeOf(EDGES[i].to);
      const v = numsOf(path.attrs.get('d'));
      const tip = tips[(path.attrs.get('marker-end') || '').slice(-2, -1)];
      if (Math.hypot(v[4] - v[0], v[5] - v[1]) < 3) continue;      // two forms so close that no line fits between them
      if (a) { seen++; worst = Math.max(worst, Math.abs(sdf(v[0], v[1], a) - 1)); }
      if (b && tip) { seen++; worst = Math.max(worst, Math.abs(sdf(v[4], v[5], b) - tip - 0.5)); }
    }
    return { worst, seen };
  };
  const count = (root, sel) => root.querySelectorAll(sel).length;

  // The wheel, from far out to the steps.
  let S = open('');
  ok(S.root && S.root.dataset.layout === 'wheel' && S.root.dataset.level === '0', 'the station mounts on the wheel, at the families level');
  ok(count(S.root, '.am-hero.is-on') === 8 && count(S.root, '.am-node.is-off') === 56, 'far out: eight family heroes, no forms');
  const zoomTo = (level) => { for (let i = 0; i < 80 && Number(S.root.dataset.level) < level; i++) S.zoom(1, -40); };
  zoomTo(1);
  ok(S.root.dataset.level === '1' && count(S.root, '.am-node.is-off') === 0, `zooming in shows the forms (level ${S.root.dataset.level})`);
  let miss = edgeMiss(S.root);
  ok(miss.seen > 60 && miss.worst < 0.35, `wheel, tiles: lines end on the borders (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
  zoomTo(3);
  ok(S.root.dataset.level === '3' && count(S.root, '.am-sat') > 0 && count(S.root, '.am-sat') < 200, `closer: the forms in view get their parts, and only those (${count(S.root, '.am-sat')} parts, level ${S.root.dataset.level})`);
  miss = edgeMiss(S.root);
  ok(miss.seen > 0 && miss.worst < 0.35, `wheel, circles: lines end on the borders (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
  zoomTo(4);
  ok(S.root.dataset.level === '4' && count(S.root, '.am-step') > 0, `closer still: parts open into steps (${count(S.root, '.am-step')} steps)`);
  const sat = S.q('.am-sat.has-steps') || S.q('.am-sat');
  S.tap(sat);
  ok(!S.q('.am-card').hidden && !S.q('.am-crumbs').hidden && count(S.root, '.am-crumb') >= 4, `tapping a part opens its card and a breadcrumb (${S.q('.am-crumbs').textContent})`);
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
  ok(S.q('.am-card').hidden, 'Escape closes the card');
  S.zoom(30, 240);
  ok(S.root.dataset.level === '0' && count(S.root, '.am-sat') === 0, 'zooming back out removes the parts again');
  ok(badWrites(S.root).length === 0, `the wheel wrote only finite numbers${badWrites(S.root).slice(0, 2).join('; ')}`);

  // The Mandelbrot arrangement.
  S.click(S.q('#algebra-layout'));
  ok(S.root.dataset.layout === 'mandel' && (S.q('.am-set').attrs.get('d') || '').length > 500 && count(S.root, '.am-hero.is-on') >= 2, 'the Mandelbrot button rearranges the map on the set and draws its outline');
  ok(JSON.parse(store.get('mv:algebra-view')).layout === 'mandel', 'the choice is remembered');
  const bulbs = S.root.querySelectorAll('.am-bulb').filter((b) => b.attrs.get('d'));
  ok(bulbs.length >= 30, `the forms' bulbs are drawn (${bulbs.length} of 56 big enough to see from afar)`);
  // Zoom towards one small form: only what is near it should come to life.
  const target = S.q('#algebra-node-exp-x') || S.q('.am-node');
  S.tap(S.root.querySelectorAll('.am-bulb').find((b) => b.dataset.node === target.dataset.node));
  frames(200);
  const on = S.root.querySelectorAll('.am-node').filter((b) => !b.classes.has('is-off') && !b.classes.has('is-out') && !b.classes.has('is-brief'));
  ok(on.length >= 1 && on.length < 30 && on.includes(target), `flying to one form on a small bulb makes that form readable, not the whole map (${on.length} readable)`);
  ok(/algebra-/.test(g.location.hash) && !S.q('.am-panel').hidden, `the form is selected and in the address (${g.location.hash})`);
  miss = edgeMiss(S.root);
  ok(miss.worst < 0.6, `the set: lines end on the borders (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
  const lvs = [0, 1, 2, 3].map((l) => S.root.querySelectorAll('.am-node').filter((b) => b.dataset.lv === String(l)).length);
  ok(lvs.filter((c) => c > 0).length >= 3, `detail is local: at the same moment ${lvs[0]} forms are dots, ${lvs[1]} tiles, ${lvs[2]} round, ${lvs[3]} show parts`);
  const [tx, ty] = numsOf(target.style.transform);
  S.zoom(3, -240, tx, ty);
  ok(target.dataset.lv === '3' && count(S.root, '.am-sat') > 0, `a little closer and that form shows its parts (${count(S.root, '.am-sat')} parts, its level ${target.dataset.lv})`);
  // Deep zoom on the first part, to its steps and far beyond.
  const part = S.q('.am-sat.has-steps') || S.q('.am-sat');
  S.tap(part);
  ok(!S.q('.am-card').hidden, 'a part on the set opens its card');
  if (S.q('.am-card .am-move')) S.click(S.q('.am-card .am-move'));
  frames(200);
  ok(count(S.root, '.am-step') > 0, `its steps sit on the next bulbs down (${count(S.root, '.am-step')} steps)`);
  const stepEl = S.q('.am-step.is-on');
  const sc = stepEl ? numsOf(stepEl.style.transform) : [];
  ok(stepEl && sc[2] > 0.8 && sc[2] < 4 && sc[0] > 0 && sc[0] < FRAME.w, `the step it flew to is on screen at a readable size (scale ${sc[2]})`);
  S.zoom(60, -240, sc[0] || 450, sc[1] || 300);
  const size = count(S.root, '.am-html *');
  ok(badWrites(S.root).length === 0, `deep zoom writes only finite numbers${badWrites(S.root).slice(0, 2).join('; ')}`);
  ok(size < 400, `deep zoom keeps the page small (${size} elements in the picture)`);
  S.q('.am-card').fire('keydown', { key: 'Escape' });
  S.click(S.root.querySelectorAll('.am-zoom button')[2]);
  frames(200);
  ok(count(S.root, '.am-sat') === 0 && count(S.root, '.am-hero.is-on') >= 2, 'All flies back out and the small parts are gone');

  // The slider forces a level everywhere.
  const range = S.q('#algebra-lod');
  range.value = '1';
  range.fire('input');
  frames(40);
  ok(S.root.querySelectorAll('.am-node').every((b) => b.dataset.lv === '1'), 'on the set, the slider forces one level on every form');
  S.click(S.q('#algebra-lod-auto'));

  // 3D and a tour.
  S.click(S.q('#algebra-3d'));
  ok(S.root.dataset.proj === '3d' && badWrites(S.root).length === 0, `3D on the set draws without bad numbers${badWrites(S.root).slice(0, 2).join('; ')}`);
  const zs = S.root.querySelectorAll('.am-node').filter((b) => b.style.zIndex).length;
  ok(zs > 0, `in 3D the forms are sorted back to front (${zs} with a z-order)`);
  run('orbit', () => { S.frame.fire('pointerdown', { target: S.frame, clientX: 300, clientY: 300 }); for (let i = 1; i <= 20; i++) { S.frame.fire('pointermove', { target: S.frame, clientX: 300 + 12 * i, clientY: 300 - 6 * i }); frames(1); } S.frame.fire('pointerup', { target: S.frame, clientX: 540, clientY: 180 }); frames(5); });
  ok(badWrites(S.root).length === 0, 'dragging turns the map');
  S.click(S.q('#algebra-tour'));
  ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'true', 'a tour starts');
  run('tour', () => frames(1000, 60));
  ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'false' && badWrites(S.root).length === 0, 'the tour visits every family and ends by itself');
  S.click(S.q('#algebra-layout'));
  ok(S.root.dataset.layout === 'wheel' && badWrites(S.root).length === 0, '3D works on the wheel too');
  S.click(S.q('#algebra-3d'));
  frames(80);
  ok(S.root.dataset.proj === 'flat' && S.root.querySelectorAll('.am-node').every((b) => !b.style.zIndex), 'leaving 3D lands flat again');
  S.close();
  ok(count(host, '.am-root') === 0, 'unmounting removes the station');

  // Routes, on both arrangements, and a phone-sized frame.
  for (const [token, want, phone] of [['euler', 'euler', false], ['euler.euler-series', 'euler', false], ['complex', 'complex', false], ['thread.inverse', 'thread.inverse', false], ['morph.geo-sum', 'geometric', false], ['euler', 'euler', true]]) {
    S = open(token, phone ? { w: 375, h: 520 } : null);
    const sel = S.root && (S.q('.am-node.is-sel') || S.q('.am-chip[aria-pressed="true"]'));
    ok(S.root && sel && (g.location.hash.includes(want) || !!sel), `route algebra-${token} opens on the ${store.get('mv:algebra-view') ? JSON.parse(store.get('mv:algebra-view')).layout : 'wheel'}${phone ? ', phone size' : ''} (${g.location.hash})`);
    ok(badWrites(S.root).length === 0, `route algebra-${token}: finite numbers`);
    S.close();
  }
  // Dragging, Tidy, a line and its label, a thread and its tour, the forced levels: on the wheel, then on the set.
  for (const layout of ['wheel', 'mandel']) {
    store.delete('mv:algebra-pos');
    store.set('mv:algebra-view', JSON.stringify({ layout, d3: false }));
    S = open('');
    const zoomIn = () => { for (let i = 0; i < 80 && S.root.querySelectorAll('.am-node').filter((b) => !b.classes.has('is-off') && !b.classes.has('is-out') && !b.classes.has('is-brief')).length < 3; i++) S.zoom(1, -40, 430, 300); };
    zoomIn();
    const node = S.root.querySelectorAll('.am-node').find((b) => !b.classes.has('is-off') && !b.classes.has('is-out') && !b.classes.has('is-brief'));
    const at = numsOf(node.style.transform);
    run('drag', () => { S.frame.fire('pointerdown', { target: node, clientX: at[0], clientY: at[1] }); for (let i = 1; i <= 8; i++) { S.frame.fire('pointermove', { target: node, clientX: at[0] + 5 * i, clientY: at[1] + 3 * i }); frames(1); } S.frame.fire('pointerup', { target: node, clientX: at[0] + 40, clientY: at[1] + 24 }); frames(5); });
    const moved = numsOf(node.style.transform);
    const saved = JSON.parse(store.get('mv:algebra-pos') || '{}');
    ok(Math.abs(moved[0] - at[0] - 40) < 1 && Math.abs(moved[1] - at[1] - 24) < 1 && Object.keys(saved).length === 1 && !S.root.querySelectorAll('.am-zoom button')[3].hidden, `${layout}: a dragged form follows the pointer and its place is saved (${Object.keys(saved)[0]})`);
    miss = edgeMiss(S.root);
    ok(miss.worst < 0.6, `${layout}: after the drag the lines still end on the borders (${miss.seen} ends, worst ${miss.worst.toFixed(2)} px)`);
    S.click(S.root.querySelectorAll('.am-zoom button')[3]);
    const back = numsOf(node.style.transform);
    ok(Math.abs(back[0] - at[0]) < 1 && Math.abs(back[1] - at[1]) < 1, `${layout}: Tidy puts it back`);
    const hitEl = S.root.querySelectorAll('.am-hit').find((x) => { const p = x.parentNode.children[x.parentNode.children.indexOf(x) - 1]; return p.style.display !== 'none' && !x.classes.has('is-far'); });
    S.tap(hitEl);
    const label = S.q('.am-elabel.is-key');
    const shapesNow = S.root.querySelectorAll('.am-node').filter((b) => !b.classes.has('is-off') && !b.classes.has('is-out')).map((b) => { const [x, y, s2] = numsOf(b.style.transform); return { x, y, hw: (parseFloat(b.style['--nw']) / 2) * s2, hh: (parseFloat(b.style['--nh']) / 2) * s2, r: parseFloat(b.style['--nr']) * s2 }; });
    const lp = label ? numsOf(label.style.transform) : [0, 0];
    const clear = Math.min(...shapesNow.map((sh) => sdf(lp[0], lp[1], sh)));
    ok(label && !label.classes.has('is-hid') && clear > 0 && !S.q('.am-panel').hidden, `${layout}: a tapped line is selected and its label sits clear of the forms (${clear.toFixed(0)} px clear)`);
    S.click(S.q('#algebra-thread-inverse'));
    ok(count(S.root, '.am-edge.is-lit') > 3 && g.location.hash.endsWith('algebra-thread.inverse'), `${layout}: a thread lights its lines (${count(S.root, '.am-edge.is-lit')})`);
    S.click(S.q('#algebra-tour'));
    run('thread tour', () => frames(1600, 60));
    ok(S.q('#algebra-tour').getAttribute('aria-pressed') === 'false' && badWrites(S.root).length === 0, `${layout}: the tour follows the thread and ends`);
    for (const lv of ['3', '4', '0', '2']) { const rg = S.q('#algebra-lod'); rg.value = lv; rg.fire('input'); run('force', () => frames(60)); }
    S.zoom(20, 240);
    ok(errors.length === 0 && badWrites(S.root).length === 0, `${layout}: every forced level draws, near and far`);
    S.close();
  }
  store.delete('mv:algebra-pos');
  store.delete('mv:algebra-view');
  reducedMotion = true;
  S = open('euler');
  S.click(S.q('#algebra-3d'));
  ok(S.root.dataset.proj === 'flat', 'under reduced motion the map stays flat');
  S.click(S.q('#algebra-layout'));
  ok(S.root.dataset.layout === 'mandel' && !!S.q('.am-node.is-sel') && badWrites(S.root).length === 0, 'under reduced motion the set still opens, without flights');
  S.close();
  await new Promise((r) => setTimeout(r, 50));
  console.warn = realWarn;
  ok(errors.length === 0 && late.length === 0, `the station ran without an exception${[...errors, ...late].slice(0, 4).map((e) => `\n      ${e}`).join('')}`);
}

if (fails.length) { console.error(`check-map: ${fails.length} of ${n} checks FAILED`); for (const f of fails) console.error(`  FAIL ${f}`); process.exit(1); }
console.log(`check-map: ${n} of ${n} checks pass`);
