// js/grow/artifacts.js — things a node can become besides text: a note, a drawing, a function, a 3D part, a melody.
// Pure: no DOM, no three.js, runs in Node (tools/check-grow.mjs). The page draws what this file makes.
//
//   cleanArtifact(type, raw) -> { ok, artifact, errors, warnings }   validate and clean one model answer
//   buildModel(spec) -> { tris, report }       mesh a 3D description (below) with real boolean cuts
//   stlBinary(tris, name) -> Uint8Array        a binary STL, millimetres
//   toOpenSCAD(spec) -> string                 the same part as OpenSCAD source, to finish it there
//   midiFile(melody) -> Uint8Array             a one-track MIDI file
//   functionLink(formula) -> route token       opens the formula in Two Planes, One Volume
//
// THE 3D DESCRIPTION (what the model is asked for; flat, because structured-output modes reject recursive schemas):
//   { title, units: 'mm', solids: [solid...], result: id, openscad?: text, notes }
//   solid: { id, type, ...shape, at?: [x, y, z], rot?: [rx, ry, rz] }     rot in degrees, about x, then y, then z;
//                                                                        then the solid is moved by `at`
//     box        size [x, y, z]            centred on the origin
//     cylinder   r, h                      axis along z, centred
//     cone       r (bottom), r2 (top, may be 0), h    axis along z, centred
//     sphere     r                         centred
//     extrude    points [[x, y]...], h     a flat outline pulled up from z = 0 to z = h
//     union | difference | intersection    of: [ids of solids listed EARLIER]; difference is the first minus the rest
//   This is exactly OpenSCAD's own vocabulary, so toOpenSCAD is a direct translation.
//
// Nothing here runs model-written code. OpenSCAD text from a model is only ever saved as a file.

import { cleanText, cleanField, sanitizeSvg } from './sanitize.js';
import { compile, toTex } from '../core/parse.js';

const LIMIT = Object.freeze({ min: 0.2, max: 400, reach: 500, solids: 40, polygons: 24000 });
const SEG = 32;          // sides of a cylinder
const EPS = 1e-5;
const rad = (d) => (d * Math.PI) / 180;

// ---------------------------------------------------------------- vectors
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

function newell(vs) {                      // a polygon's normal, steady even when three corners are nearly in line
  const n = [0, 0, 0];
  for (let i = 0; i < vs.length; i++) {
    const a = vs[i];
    const b = vs[(i + 1) % vs.length];
    n[0] += (a[1] - b[1]) * (a[2] + b[2]);
    n[1] += (a[2] - b[2]) * (a[0] + b[0]);
    n[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = len(n);
  return l > 1e-12 ? [n[0] / l, n[1] / l, n[2] / l] : null;
}
function poly(vs) {
  const n = newell(vs);
  return n ? { v: vs, n, w: dot(n, vs[0]) } : null;
}
const flip = (p) => ({ v: p.v.slice().reverse(), n: [-p.n[0], -p.n[1], -p.n[2]], w: -p.w });

// ---------------------------------------------------------------- primitives (convex faces, normals pointing out)
function boxPolys([x, y, z]) {
  const a = x / 2, b = y / 2, c = z / 2;
  const P = [[-a, -b, -c], [a, -b, -c], [a, b, -c], [-a, b, -c], [-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]];
  return [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]].map((f) => poly(f.map((i) => P[i])));
}
function conePolys(r1, r2, h, seg = SEG) {
  const out = [];
  const ring = (r, z) => Array.from({ length: seg }, (_, i) => [r * Math.cos((2 * Math.PI * i) / seg), r * Math.sin((2 * Math.PI * i) / seg), z]);
  const lo = ring(r1, -h / 2);
  const hi = ring(r2, h / 2);
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    if (r2 < EPS) out.push(poly([lo[i], lo[j], [0, 0, h / 2]]));
    else if (r1 < EPS) out.push(poly([[0, 0, -h / 2], hi[j], hi[i]]));
    else out.push(poly([lo[i], lo[j], hi[j], hi[i]]));
  }
  // Caps as fans from the centre: every cap edge then meets exactly one side face.
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    if (r1 >= EPS) out.push(poly([[0, 0, -h / 2], lo[j], lo[i]]));
    if (r2 >= EPS) out.push(poly([[0, 0, h / 2], hi[i], hi[j]]));
  }
  return out;
}
function spherePolys(r, slices = 24, stacks = 12) {
  const out = [];
  const at = (i, j) => {
    const th = (2 * Math.PI * (i % slices)) / slices;
    const ph = (Math.PI * j) / stacks;
    return j === 0 ? [0, 0, r] : j === stacks ? [0, 0, -r] : [r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)];
  };
  for (let i = 0; i < slices; i++) for (let j = 0; j < stacks; j++) {
    const vs = j === 0 ? [at(i, 0), at(i, 1), at(i + 1, 1)] : j === stacks - 1 ? [at(i, j), at(i, j + 1), at(i + 1, j)] : [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
    out.push(poly(vs));
  }
  return out;
}
const area2 = (pts) => pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0);
function segmentsCross(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
export function outlineProblem(points) {
  if (!Array.isArray(points) || points.length < 3) return 'an outline needs at least three points';
  if (Math.abs(area2(points)) < 1e-6) return 'the outline has no area';
  const n = points.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (segmentsCross(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n])) return 'the outline crosses itself';
  }
  return null;
}
export function earClip(points) {          // a simple polygon, counter-clockwise -> triangles as index triples
  const idx = points.map((_, i) => i);
  const tris = [];
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => turn(a, b, p) >= -1e-12 && turn(b, c, p) >= -1e-12 && turn(c, a, p) >= -1e-12;
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = points[i0], b = points[i1], c = points[i2];
      if (turn(a, b, c) <= 1e-12) continue;
      if (idx.some((m) => m !== i0 && m !== i1 && m !== i2 && inside(points[m], a, b, c))) continue;
      tris.push([i0, i1, i2]);
      idx.splice(k, 1);
      cut = true;
      break;
    }
    if (!cut) idx.splice(0, 1);            // a degenerate corner: drop it and go on
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
  return tris;
}
function extrudePolys(points, h) {
  const pts = area2(points) < 0 ? points.slice().reverse() : points.slice();
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    out.push(poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], h], [a[0], a[1], h]]));
  }
  for (const [i, j, k] of earClip(pts)) {
    out.push(poly([[pts[i][0], pts[i][1], h], [pts[j][0], pts[j][1], h], [pts[k][0], pts[k][1], h]]));
    out.push(poly([[pts[k][0], pts[k][1], 0], [pts[j][0], pts[j][1], 0], [pts[i][0], pts[i][1], 0]]));
  }
  return out;
}

function transform(polys, at, rot) {
  if (!at && !rot) return polys;
  const [rx, ry, rz] = (rot || [0, 0, 0]).map(rad);
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  const [tx, ty, tz] = at || [0, 0, 0];
  const move = ([x, y, z]) => {
    let y1 = y * cx - z * sx, z1 = y * sx + z * cx;                 // about x
    let x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;              // about y
    let x3 = x2 * cz - y1 * sz, y3 = x2 * sz + y1 * cz;             // about z
    return [x3 + tx, y3 + ty, z2 + tz];
  };
  return polys.map((p) => poly(p.v.map(move))).filter(Boolean);
}

// ---------------------------------------------------------------- boolean cuts: a BSP tree (after Evan Wallace's csg.js, MIT)
const COPLANAR = 0, FRONT = 1, BACK = 2, SPANNING = 3;
function splitPolygon(plane, p, coF, coB, front, back) {
  let kind = 0;
  const types = p.v.map((v) => {
    const t = dot(plane.n, v) - plane.w;
    const ty = t < -EPS ? BACK : t > EPS ? FRONT : COPLANAR;
    kind |= ty;
    return ty;
  });
  if (kind === COPLANAR) (dot(plane.n, p.n) > 0 ? coF : coB).push(p);
  else if (kind === FRONT) front.push(p);
  else if (kind === BACK) back.push(p);
  else {
    const f = [], b = [];
    for (let i = 0; i < p.v.length; i++) {
      const j = (i + 1) % p.v.length;
      const ti = types[i], tj = types[j], vi = p.v[i], vj = p.v[j];
      if (ti !== BACK) f.push(vi);
      if (ti !== FRONT) b.push(vi);
      if ((ti | tj) === SPANNING) {
        const t = (plane.w - dot(plane.n, vi)) / dot(plane.n, sub(vj, vi));
        const v = lerp(vi, vj, t);
        f.push(v); b.push(v);
      }
    }
    if (f.length >= 3) { const q = poly(f); if (q) front.push({ ...q, n: p.n, w: p.w }); }
    if (b.length >= 3) { const q = poly(b); if (q) back.push({ ...q, n: p.n, w: p.w }); }
  }
}
class Bsp {
  constructor(polys) { this.plane = null; this.front = null; this.back = null; this.polys = []; if (polys && polys.length) this.build(polys); }
  invert() {
    this.polys = this.polys.map(flip);
    if (this.plane) this.plane = { n: [-this.plane.n[0], -this.plane.n[1], -this.plane.n[2]], w: -this.plane.w };
    if (this.front) this.front.invert();
    if (this.back) this.back.invert();
    [this.front, this.back] = [this.back, this.front];
  }
  clipPolygons(polys) {
    if (!this.plane) return polys.slice();
    let front = [], back = [];
    for (const p of polys) splitPolygon(this.plane, p, front, back, front, back);
    if (this.front) front = this.front.clipPolygons(front);
    back = this.back ? this.back.clipPolygons(back) : [];
    return front.concat(back);
  }
  clipTo(bsp) {
    this.polys = bsp.clipPolygons(this.polys);
    if (this.front) this.front.clipTo(bsp);
    if (this.back) this.back.clipTo(bsp);
  }
  all() {
    let out = this.polys.slice();
    if (this.front) out = out.concat(this.front.all());
    if (this.back) out = out.concat(this.back.all());
    return out;
  }
  build(polys) {
    if (!polys.length) return;
    if (!this.plane) this.plane = { n: polys[0].n, w: polys[0].w };
    const front = [], back = [];
    for (const p of polys) splitPolygon(this.plane, p, this.polys, this.polys, front, back);
    if (front.length) { if (!this.front) this.front = new Bsp(); this.front.build(front); }
    if (back.length) { if (!this.back) this.back = new Bsp(); this.back.build(back); }
  }
}
export function csg(op, A, B) {
  const a = new Bsp(A), b = new Bsp(B);
  if (op === 'union') { a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.all()); return a.all(); }
  if (op === 'difference') { a.invert(); a.clipTo(b); b.clipTo(a); b.invert(); b.clipTo(a); b.invert(); a.build(b.all()); a.invert(); return a.all(); }
  if (op === 'intersection') { a.invert(); b.clipTo(a); b.invert(); a.clipTo(b); b.clipTo(a); a.build(b.all()); a.invert(); return a.all(); }
  throw new Error(`unknown cut ${op}`);
}

// ---------------------------------------------------------------- triangles and what can be said about them
const Q = 1e4;                                     // weld corners that agree to a ten-thousandth of a millimetre
const keyOf = (v) => `${Math.round(v[0] * Q)},${Math.round(v[1] * Q)},${Math.round(v[2] * Q)}`;

function toTris(polys) {
  const tris = [];
  for (const p of polys) for (let i = 1; i + 1 < p.v.length; i++) tris.push([p.v[0], p.v[i], p.v[i + 1]]);
  return tris.filter(([a, b, c]) => len(cross(sub(b, a), sub(c, a))) > 1e-9);
}
function openEdges(tris) {
  const edges = new Map();
  tris.forEach(([a, b, c], t) => {
    const k = [keyOf(a), keyOf(b), keyOf(c)];
    for (let i = 0; i < 3; i++) { const e = `${k[i]}|${k[(i + 1) % 3]}`; edges.set(e, (edges.get(e) || []).concat([[t, i]])); }
  });
  const open = [];
  let doubled = 0;
  for (const [e, uses] of edges) {
    const [p, q] = e.split('|');
    const back = edges.get(`${q}|${p}`);
    if (uses.length > 1) doubled += uses.length - 1;
    if (!back || back.length !== uses.length) for (const u of uses) open.push(u);
  }
  return { open, doubled };
}
/** A cut can leave a corner in the middle of a neighbour's edge. Split that neighbour so the two edges match. */
function healTJunctions(tris) {
  for (let pass = 0; pass < 4; pass++) {
    const { open } = openEdges(tris);
    if (!open.length || open.length > 6000) break;
    const rim = new Map();
    for (const [t, i] of open) for (const v of [tris[t][i], tris[t][(i + 1) % 3]]) rim.set(keyOf(v), v);
    const pts = [...rim.values()];
    const splits = new Map();
    for (const [t, i] of open) {
      const a = tris[t][i], b = tris[t][(i + 1) % 3];
      const ab = sub(b, a);
      const l2 = dot(ab, ab);
      const mid = [];
      for (const p of pts) {
        const s = dot(sub(p, a), ab) / l2;
        if (s <= 1e-6 || s >= 1 - 1e-6) continue;
        if (len(sub(p, lerp(a, b, s))) < 2 / Q) mid.push([s, p]);
      }
      if (mid.length && !splits.has(t)) splits.set(t, { i, mid: mid.sort((x, y) => x[0] - y[0]).map((m) => m[1]) });
    }
    if (!splits.size) break;
    const next = [];
    tris.forEach((tri, t) => {
      const s = splits.get(t);
      if (!s) { next.push(tri); return; }
      const a = tri[s.i], b = tri[(s.i + 1) % 3], c = tri[(s.i + 2) % 3];
      const chain = [a, ...s.mid, b];
      for (let k = 0; k + 1 < chain.length; k++) next.push([chain[k], chain[k + 1], c]);
    });
    tris = next;
  }
  return tris;
}
function pieces(tris) {
  const parent = new Map();
  const find = (k) => { let r = k; while (parent.get(r) !== r) r = parent.get(r); parent.set(k, r); return r; };
  for (const tri of tris) {
    const ks = tri.map(keyOf);
    for (const k of ks) if (!parent.has(k)) parent.set(k, k);
    parent.set(find(ks[1]), find(ks[0]));
    parent.set(find(ks[2]), find(ks[0]));
  }
  return new Set([...parent.keys()].map(find)).size;
}

export function meshReport(tris) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let vol = 0;
  for (const [a, b, c] of tris) {
    for (const v of [a, b, c]) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], v[i]); max[i] = Math.max(max[i], v[i]); }
    vol += dot(a, cross(b, c)) / 6;
  }
  const { open, doubled } = openEdges(tris);
  return {
    triangles: tris.length,
    size: tris.length ? max.map((m, i) => +(m - min[i]).toFixed(3)) : [0, 0, 0],
    min, max,
    volume: +vol.toFixed(3),
    openEdges: open.length,
    sharedTooOften: doubled,
    closed: tris.length > 0 && open.length === 0 && doubled === 0,
    outward: vol > 0,
    pieces: tris.length ? pieces(tris) : 0,
  };
}

// ---------------------------------------------------------------- the 3D description
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const dim = (v) => num(v) && v >= LIMIT.min && v <= LIMIT.max;
const vec3 = (v, bound) => Array.isArray(v) && v.length === 3 && v.every((x) => num(x) && Math.abs(x) <= bound);

export function validateModel(spec) {
  const errors = [];
  const warnings = [];
  if (!spec || typeof spec !== 'object') return { errors: ['not a 3D description'], warnings };
  if (spec.units !== 'mm') errors.push('units must be mm');
  const solids = Array.isArray(spec.solids) ? spec.solids : [];
  if (!solids.length && !spec.openscad) errors.push('no solids');
  if (solids.length > LIMIT.solids) errors.push(`more than ${LIMIT.solids} solids`);
  const seen = new Set();
  const used = new Set();
  for (const s of solids.slice(0, LIMIT.solids)) {
    const where = `solid ${s && s.id}`;
    if (!s || typeof s.id !== 'string' || !/^[A-Za-z][\w-]{0,23}$/.test(s.id)) { errors.push('a solid has no usable id'); continue; }
    if (seen.has(s.id)) errors.push(`${where}: the id is used twice`);
    if (s.at != null && !vec3(s.at, LIMIT.reach)) errors.push(`${where}: "at" must be three numbers within ${LIMIT.reach} mm`);
    if (s.rot != null && !vec3(s.rot, 3600)) errors.push(`${where}: "rot" must be three angles in degrees`);
    const bad = (what) => errors.push(`${where}: ${what} must be between ${LIMIT.min} and ${LIMIT.max} mm`);
    if (s.type === 'box') { if (!Array.isArray(s.size) || s.size.length !== 3 || !s.size.every(dim)) bad('each side'); }
    else if (s.type === 'cylinder') { if (!dim(s.r)) bad('r'); if (!dim(s.h)) bad('h'); }
    else if (s.type === 'cone') {
      if (!dim(s.r)) bad('r'); if (!dim(s.h)) bad('h');
      if (!(num(s.r2) && s.r2 >= 0 && s.r2 <= LIMIT.max)) errors.push(`${where}: r2 must be between 0 and ${LIMIT.max} mm`);
    } else if (s.type === 'sphere') { if (!dim(s.r)) bad('r'); }
    else if (s.type === 'extrude') {
      if (!dim(s.h)) bad('h');
      const ok = Array.isArray(s.points) && s.points.length >= 3 && s.points.length <= 64 && s.points.every((p) => Array.isArray(p) && p.length === 2 && p.every((x) => num(x) && Math.abs(x) <= LIMIT.reach));
      if (!ok) errors.push(`${where}: points must be 3 to 64 pairs of numbers`);
      else { const why = outlineProblem(s.points); if (why) errors.push(`${where}: ${why}`); }
    } else if (['union', 'difference', 'intersection'].includes(s.type)) {
      if (!Array.isArray(s.of) || s.of.length < (s.type === 'union' ? 1 : 2) || s.of.length > 12) errors.push(`${where}: "of" needs ${s.type === 'union' ? 'one' : 'two'} or more ids`);
      else for (const id of s.of) { if (!seen.has(id)) errors.push(`${where}: uses "${id}", which is not listed before it`); used.add(id); }
    } else errors.push(`${where}: unknown type ${s.type}`);
    seen.add(s.id);
  }
  if (solids.length) {
    if (!seen.has(spec.result)) errors.push('result must name one of the solids');
    used.add(spec.result);
    for (const id of seen) if (!used.has(id)) warnings.push(`solid ${id} is not used in the result`);
  }
  return { errors, warnings };
}

function solidPolys(s, built) {
  let p;
  if (s.type === 'box') p = boxPolys(s.size);
  else if (s.type === 'cylinder') p = conePolys(s.r, s.r, s.h);
  else if (s.type === 'cone') p = conePolys(s.r, s.r2, s.h);
  else if (s.type === 'sphere') p = spherePolys(s.r);
  else if (s.type === 'extrude') p = extrudePolys(s.points, s.h);
  else {
    p = built.get(s.of[0]);
    for (const id of s.of.slice(1)) {
      p = csg(s.type, p, built.get(id));
      if (p.length > LIMIT.polygons) throw new Error('the part is too detailed to mesh here');
    }
  }
  return transform(p.filter(Boolean), s.at, s.rot);
}

/** Mesh a validated description. Throws on a description validateModel rejects. */
export function buildModel(spec) {
  const v = validateModel(spec);
  if (v.errors.length) throw new Error(v.errors[0]);
  const built = new Map();
  for (const s of spec.solids) built.set(s.id, solidPolys(s, built));
  const tris = healTJunctions(toTris(built.get(spec.result) || []));
  const report = meshReport(tris);
  report.warnings = v.warnings.slice();
  if (report.pieces > 1) report.warnings.push(`the result is ${report.pieces} separate pieces`);
  if (report.size.some((x) => x > LIMIT.max)) report.warnings.push(`the part is larger than ${LIMIT.max} mm in one direction`);
  report.checked = ['every size is a finite number between 0.2 and 400 mm', 'every edge of the mesh is shared by exactly two triangles (a closed surface)', 'the surface faces outward (positive volume)', 'how many separate pieces there are'];
  report.notChecked = ['wall thickness and strength', 'overhangs and the need for supports', 'fit and tolerance on your printer', 'whether the shape does the job the text claims'];
  return { tris, report };
}

export function stlBinary(tris, name = 'part') {
  const buf = new ArrayBuffer(84 + tris.length * 50);
  const dv = new DataView(buf);
  const head = `math-viz Grow a Map: ${String(name).replace(/[^\x20-\x7e]/g, '?')} (mm)`.slice(0, 79);
  for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i));
  dv.setUint32(80, tris.length, true);
  let o = 84;
  for (const [a, b, c] of tris) {
    const n = cross(sub(b, a), sub(c, a));
    const l = len(n) || 1;
    for (const x of [n[0] / l, n[1] / l, n[2] / l, ...a, ...b, ...c]) { dv.setFloat32(o, x, true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return new Uint8Array(buf);
}

const f = (x) => String(+Number(x).toFixed(4));
export function toOpenSCAD(spec) {
  const byId = new Map((spec.solids || []).map((s) => [s.id, s]));
  const emit = (id, depth) => {
    const s = byId.get(id);
    const pad = '  '.repeat(depth);
    if (!s) return `${pad}// missing solid\n`;
    let body;
    if (s.type === 'box') body = `cube([${s.size.map(f).join(', ')}], center = true);\n`;
    else if (s.type === 'cylinder') body = `cylinder(h = ${f(s.h)}, r = ${f(s.r)}, center = true, $fn = ${SEG});\n`;
    else if (s.type === 'cone') body = `cylinder(h = ${f(s.h)}, r1 = ${f(s.r)}, r2 = ${f(s.r2)}, center = true, $fn = ${SEG});\n`;
    else if (s.type === 'sphere') body = `sphere(r = ${f(s.r)}, $fn = 24);\n`;
    else if (s.type === 'extrude') body = `linear_extrude(height = ${f(s.h)}) polygon(points = [${s.points.map((p) => `[${f(p[0])}, ${f(p[1])}]`).join(', ')}]);\n`;
    else body = `${s.type}() {\n${s.of.map((c) => emit(c, depth + 1)).join('')}${pad}}\n`;
    const pre = `${s.at ? `translate([${s.at.map(f).join(', ')}]) ` : ''}${s.rot ? `rotate([${s.rot.map(f).join(', ')}]) ` : ''}`;
    return `${pad}${pre}${body}`;
  };
  const title = cleanText(spec.title || 'part', 80).replace(/[\r\n]/g, ' ');
  return `// ${title}\n// Made by a language model in math-viz "Grow a Map". Unverified: check every size before you print.\n// Units: millimetres.\n${emit(spec.result, 0)}`;
}

// ---------------------------------------------------------------- melody
const vlq = (n) => { const out = [n & 0x7f]; while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80); return out; };
export function midiFile(melody) {
  const ppq = 480;
  const us = Math.round(60e6 / Math.min(240, Math.max(30, melody.bpm || 96)));
  const ev = [0, 0xff, 0x51, 0x03, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xc0, 0];
  for (const n of melody.notes) {
    const ticks = Math.max(1, Math.round(n.beats * ppq));
    ev.push(0, 0x90, n.pitch & 127, 84, ...vlq(ticks), 0x80, n.pitch & 127, 0);
  }
  ev.push(0, 0xff, 0x2f, 0);
  const l = ev.length;
  return new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (ppq >> 8) & 255, ppq & 255,
    0x4d, 0x54, 0x72, 0x6b, (l >>> 24) & 255, (l >> 16) & 255, (l >> 8) & 255, l & 255, ...ev]);
}
export const midiToHz = (p) => 440 * Math.pow(2, (p - 69) / 12);

// ---------------------------------------------------------------- function
/** The route token that opens a formula in Two Planes, One Volume (the alphabet a route may use). */
export function functionLink(formula) {
  let code = '';
  for (const ch of String(formula).replace(/\s+/g, '')) {
    if (/[A-Za-z0-9]/.test(ch)) code += ch;
    else { const n = ch.codePointAt(0); if (n > 255) return null; code += '.' + n.toString(16).padStart(2, '0'); }
  }
  return code && code.length < 80 ? `volume-custom~${code}` : null;
}

// ---------------------------------------------------------------- one answer in, one clean artifact out
export function cleanArtifact(type, raw) {
  const errors = [];
  const warnings = [];
  const flag = { stripped: false };
  const title = cleanField(raw && raw.title, 80, flag) || 'Untitled';
  let artifact = null;
  if (type === 'note') {
    const markdown = cleanField(raw.markdown, 6000, flag);
    if (!markdown) errors.push('the note is empty'); else artifact = { type, title, markdown };
  } else if (type === 'diagram') {
    const { svg, removed } = sanitizeSvg(raw.svg);
    if (!svg || !/<(?:path|circle|ellipse|rect|line|polyline|polygon|text)\b/.test(svg)) errors.push('the drawing has nothing we can safely show');
    else { artifact = { type, title, svg }; if (removed.length) warnings.push(`removed for safety: ${removed.slice(0, 6).join(', ')}`); }
  } else if (type === 'function') {
    const formula = cleanText(raw.formula, 120);
    try {
      compile(formula);
      artifact = { type, title, formula, tex: toTex(formula), note: cleanField(raw.note, 400, flag), link: functionLink(formula) };
    } catch (err) { errors.push(`the formula is not in the site's language: ${cleanText(err && err.message, 120)}`); }
  } else if (type === 'melody') {
    const notes = (Array.isArray(raw.notes) ? raw.notes : []).slice(0, 96)
      .filter((n) => n && Number.isInteger(n.pitch) && n.pitch >= 24 && n.pitch <= 108 && num(n.beats) && n.beats >= 0.125 && n.beats <= 8)
      .map((n) => ({ pitch: n.pitch, beats: n.beats }));
    if (!notes.length) errors.push('the melody has no playable notes');
    else artifact = { type, title, bpm: Math.min(240, Math.max(30, num(raw.bpm) ? raw.bpm : 96)), notes };
  } else if (type === 'model3d') {
    const openscad = typeof raw.openscad === 'string' && raw.openscad.trim() ? cleanText(raw.openscad, 12000) : '';
    const spec = { title, units: raw.units, result: raw.result, notes: cleanField(raw.notes, 600, flag),
      solids: (Array.isArray(raw.solids) ? raw.solids : []).map((s) => {
        const o = { id: String(s && s.id), type: s && s.type };
        for (const k of ['size', 'r', 'r2', 'h', 'points', 'of', 'at', 'rot']) if (s && s[k] != null) o[k] = s[k];
        if (o.type === 'cone' && o.r2 == null) o.r2 = 0;
        return o;
      }) };
    const v = validateModel({ ...spec, openscad });
    if (v.errors.length && !(openscad && !spec.solids.length)) errors.push(...v.errors.slice(0, 6));
    else artifact = { type, ...spec, ...(openscad ? { openscad } : {}) };
    warnings.push(...v.warnings);
  } else errors.push(`unknown artifact type ${type}`);
  if (flag.stripped) warnings.push('some text that read like orders to a model was removed');
  return { ok: !errors.length && !!artifact, artifact, errors, warnings };
}
