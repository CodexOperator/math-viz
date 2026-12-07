// js/map/engine.js — one zoomable map for every station that draws a graph: a tree of circles inside circles, and
// lines between them. The Algebra Map, the mind map and the Wider Map all draw with it.
//
// The picture. Every node is a circle. A node is either CLOSED (one unit: a disc with a face on it, or just a dot when
// it is small) or OPEN (an outline with its children packed tightly inside it, like the flower of life). Which one
// depends on how big the node is on screen, so detail is local: the thing you zoom into opens, its neighbours do not.
// A line always ends on the border of the coarsest thing that is drawn as a unit, aimed at its centre. Lines that land
// on the same two units are drawn as one thicker line with a count; when a unit opens, that line fans out smoothly
// into the lines to the things inside it. Lines are always behind the nodes, and bend once around a node in their way.
//
//   const map = createMap({
//     frame,                       element that takes the pointers; the engine adds its own <svg> and a layer of HTML
//     root,                        the data of the root (never drawn; always open)
//     id(data, parent)             a unique id for a node
//     kids(data, depth)            its children's data, asked for once, when the node first comes near (depth: 0 = root)
//     eager,                       build nodes down to this depth at once (lines need their ends to exist). Default 2.
//     edges, kinds                 edges: [{ from, to, kind }] by id. kinds: { [kind]: { tone: 'var(--x)', dash } }
//     face(N), faceR(N)            the HTML shown on a closed node (built when first needed), and the radius in px it is
//                                  designed for: the engine scales it to the node. The element gets .is-brief while small.
//     pill(N)                      text for the label on an open node's outline ('' for none)
//     tone(N), cls(N)              inline style (custom properties such as --tone) for the node's circle, face and pill;
//                                  extra class names for its circle (a status, say)
//     arrange(N, n)                optional: how N's n children sit, as { pts: [{ x, y, r? }], R } (see pack.js), or null
//                                  for the hexagonal packing
//     layout                       optional: another arrangement altogether: { circle(N) -> { x, y, r, z }, reach,
//                                  outline(N, P, c, w, h) -> path | '', backdrop(P, w, h) -> path }. reach is how far
//                                  outside a node's own circle its children may sit, in radii.
//     openAt(N)                    the radius in px its children must have before N opens (default 24)
//     pinned(N)                    true to keep N open whatever its size (the station has something open inside it)
//     edgeLabel(indices), labelMax an element to show on a lit line (or bundle of lines), or null; labels are shown while
//                                  at most labelMax lines are lit (default 3)
//     reduced(), inset()           is reduced motion on; how much of the frame is covered ({ l, t, r, b } in px)
//     onTap(N, ev), onEdge(i), onBundle(indices, a, b), onMiss(ev), onShown(depth), onView(view), tick(dt) -> busy
//     storeKey                     localStorage key for dragged places; posKey() names the arrangement in use
//     maxK, world                  deepest zoom; the radius of the root in map units (default 1000)
//   })
//   map.node(id) -> N | undefined           N = { id, data, parent, depth, index, kids, sx, sy, rho, o, on, ... }
//   map.kidsOf(N) -> [N]                    builds them if need be
//   map.circleOf(N) -> { x, y, z, r }       where it is in map units, right now
//   map.fitAll({ animate }) · map.flyNode(N, { rho, fill, inset, animate }) · map.flyBox([N...], opts)
//   map.mark({ any, isOn(N), sel, ends, lit, edgeOn })   highlighting: any = something is picked; isOn(N) = stays
//                                           bright; sel = id of the picked node; ends = Set of ids; lit = Set of edge
//                                           indices; edgeOn(i) = a line that is not lit but is not dimmed either
//   map.setForce(depth | null)              force the units to be the nodes at that depth (null: follow the zoom)
//   map.set3d(on) · map.is3d() · map.cam    the 3D projection; cam = { yaw, pitch, toYaw, toPitch }
//   map.pose() / map.setPose(p)             the camera as { x, y, k, yaw, pitch } (x, y: map point at the frame's middle)
//   map.relayout()                          the arrangement changed (layout swapped, frame resized): place things again
//   map.refresh()                           nodes look different now (a lens changed): rebuild colours and faces
//   map.tidy() · map.moved()                forget dragged places · has anything been dragged?
//   map.units() -> [{ N, shape }]           what is drawn as a unit right now (for a station's own overlays)
//   map.bundles() -> [{ a, b, n, edges }]   the lines as drawn right now
//   map.setLoose(on, { animate }) · map.isLoose()   let the children of every group loose (./loose.js): they push
//                                           apart like soft balls and settle; off eases them back into the packing.
//                                           Not with a `layout` (those places are fixed). animate: false settles at once.
//   map.invalidate() · map.vp · map.destroy()
//
// One requestAnimationFrame; every write to the page happens in it and only when a value changed; nothing is read back
// from the page while drawing. Faces and children are built when first needed and taken away when out of sight.
import { h, sv, addStyle } from '../core/rich.js';
import { createViewport } from '../mindmap/viewport.js';
import { projector, poseFor, circleD } from './project.js';
import { hexPack, hcpPack, hug } from './pack.js';
import { curveGeom, ctrlOf, headD, lerpShape, labelSpot } from './edges.js';
import { bundleWeight, bendOf } from './bundle.js';
import { routeAround } from './route.js';
import { approach } from './levels.js';
import { createGroup, setOffset, offsetHere, pin, unpin, release, gather, advance, settle, shrink } from './loose.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => t * t * (3 - 2 * t);
const DOT = 7;            // below this radius a closed node is a bare dot
const SEE = 1.2;          // below this radius nothing is drawn

const CSS = `
.mp-svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible;transform-origin:0 0}
.mp-html{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}
.mp-back{fill:color-mix(in srgb,var(--text) 5%,transparent);stroke:var(--text);stroke-opacity:.3;stroke-width:1;pointer-events:none}
.mp-c{fill:color-mix(in srgb,var(--tone,var(--seam)) 15%,var(--surface));stroke:var(--tone,var(--seam));stroke-width:2;cursor:pointer;transition:fill .25s,stroke-width .2s}
.mp-c.is-dot{fill:color-mix(in srgb,var(--tone,var(--seam)) 45%,var(--surface));stroke-width:1}
.mp-c.is-open{fill:color-mix(in srgb,var(--tone,var(--seam)) 7%,transparent);stroke-opacity:.6;stroke-width:1.5}
.mp-c.is-near{stroke-width:3}
.mp-c.is-sel{stroke-width:4.5;fill:color-mix(in srgb,var(--tone,var(--seam)) 28%,var(--surface))}
.mp-c.is-open.is-sel{stroke-opacity:1;stroke-width:3;fill:color-mix(in srgb,var(--tone,var(--seam)) 12%,transparent)}
.mp-c.is-dim{opacity:.28}
.mp-c:hover{fill:color-mix(in srgb,var(--tone,var(--seam)) 24%,var(--surface))}
.mp-c.is-open:hover{fill:color-mix(in srgb,var(--tone,var(--seam)) 10%,transparent)}
.mp-face{position:absolute;left:0;top:0;display:grid;place-items:center;align-content:center;margin:0;padding:0;border:0;background:none;color:var(--text);font:inherit;cursor:pointer;
  touch-action:none;transform-origin:0 0;border-radius:50%;-webkit-tap-highlight-color:transparent}
.mp-face:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.mp-face.is-dim{filter:opacity(.3)}
.mp-pill{position:absolute;left:0;top:0;display:inline-flex;align-items:center;white-space:nowrap;padding:5px 14px;border:2px solid var(--tone,var(--border-strong));border-radius:999px;
  background:var(--surface);color:var(--text);font:700 17px/1.1 var(--font-display);cursor:pointer;touch-action:none}
.mp-pill.is-dim{filter:opacity(.35)}
.mp-e{opacity:var(--ea,.45);transition:opacity .3s}
.mp-e.is-dim{opacity:.07}
.mp-e.is-lit{opacity:1}
.mp-edge{fill:none;stroke:var(--tone,var(--text-muted));stroke-width:calc(var(--w,1)*2.2px);stroke-linecap:round}
.mp-e.is-lit .mp-edge{stroke-width:calc(var(--w,1)*3.4px)}
.mp-head{fill:var(--tone,var(--text-muted));stroke:none}
.mp-hit{fill:none;stroke:transparent;stroke-width:22px;cursor:pointer;pointer-events:stroke}
.mp-e.is-flow .mp-edge{animation:mp-flow 1.6s linear infinite}
@keyframes mp-flow{to{stroke-dashoffset:-56}}
.mp-n circle{fill:var(--surface);stroke:var(--tone,var(--text-muted));stroke-width:1.2}
.mp-n text{fill:var(--text);font:700 10px/1 var(--font);text-anchor:middle;dominant-baseline:central}
.mp-n{pointer-events:none}
.mp-label{position:absolute;left:0;top:0;padding:3px 10px;border-radius:999px;border:1.5px solid var(--tone,var(--border-strong));background:var(--surface);color:var(--text);
  font:500 14px/1.25 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow)}
.mp-label .katex{font-size:1.02em}
@media (prefers-reduced-motion:reduce){.mp-e.is-flow .mp-edge{animation:none}.mp-c,.mp-e{transition:none}}
`;

export function createMap(spec) {
  const off = addStyle('map-engine', CSS);
  const frame = spec.frame;
  const R0 = spec.world || 1000;
  const reduced = spec.reduced || (() => false);
  const insetOf = spec.inset || (() => ({ l: 0, t: 0, r: 0, b: 0 }));
  const overlap = spec.overlap == null ? 0.06 : spec.overlap;
  const kinds = spec.kinds || {};
  const edges = spec.edges || [];
  const openAt = spec.openAt || (() => 24);

  const svg = sv('svg', { class: 'mp-svg', 'aria-hidden': 'true', focusable: 'false' });
  const back = sv('path', { class: 'mp-back' });
  const gOpen = sv('g', null);
  const gEdges = sv('g', null);
  const gLit = sv('g', null);
  const gUnit = sv('g', null);
  const gKiss = sv('g', null);
  const gCount = sv('g', null);
  svg.append(back, gOpen, gEdges, gLit, gUnit, gKiss, gCount);
  const html = h('div', { class: 'mp-html' });
  frame.append(svg, html);

  const st = { raf: 0, dead: false, last: 0, frame: 0, fw: 1, fh: 1, force: null, d3: false, t3: 0, shown: -1, backD: '', zOn: false,
    loose: false, mark: { any: false, isOn: () => true, sel: null, ends: new Set(), lit: new Set() } };
  const cam = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 };
  const byId = new Map();
  let live = [];
  let prevLive = [];
  const unitList = [];
  let P = null;

  // ---------------------------------------------------------------- the tree
  function make(data, parent, index) {
    const N = { id: spec.id(data, parent), data, parent, depth: parent ? parent.depth + 1 : 0, index, kids: null, rel: { x: 0, y: 0, r: 1, x3: 0, y3: 0, z3: 0, r3: 1 }, off: null, lo: null, lg: null, hugF: 1, kidR: 1,
      wx: R0, wy: R0, wz: 0, wr: R0, ox: 0, oy: 0, sx: 0, sy: 0, rho: 0, ps: 1, dz: 0, ok: true, on: false, o: 0, want: false, stamp: -1, seen: -1,
      sh: { x: 0, y: 0, hw: 1, hh: 1, r: 1 }, eff: null, effOwn: { x: 0, y: 0, hw: 1, hh: 1, r: 1 }, alpha: 1,
      c: null, cd: '', ccls: '', cop: '', cLayer: null, face: null, faceOn: false, fcls: '', ft: '', fop: '', fz: '', pill: null, pillOn: false, pt: '', toneCss: null, xcls: null };
    byId.set(N.id, N);
    return N;
  }
  function kidsOf(N) {
    if (N.kids) return N.kids;
    const list = spec.kids(N.data, N.depth) || [];
    N.kids = list.map((d, i) => make(d, N, i));
    place(N);
    return N.kids;
  }
  // Where a node's children sit, as fractions of its radius: flat (hexagonal) and in space (close-packed layers).
  function place(N) {
    const n = N.kids.length;
    if (!n || spec.layout) { N.kidR = spec.layout && spec.layout.kidR ? spec.layout.kidR(N) : 0.3; N.hugF = 1; return; }
    const own = spec.arrange ? spec.arrange(N, n) : null;
    const a2 = own || hexPack(n, { overlap });
    const a3 = own || hcpPack(n, { overlap });
    let big = 0;
    N.kids.forEach((K, i) => {
      const p = a2.pts[i];
      const q = a3.pts[i];
      K.rel.x = p.x / a2.R; K.rel.y = p.y / a2.R; K.rel.r = (p.r || 1) / a2.R;
      K.rel.x3 = q.x / a3.R; K.rel.y3 = q.y / a3.R; K.rel.z3 = (q.z || 0) / a3.R; K.rel.r3 = (q.r || 1) / a3.R;
      if (K.rel.r > big) big = K.rel.r;
    });
    N.kidR = big;
    N.flat3 = !!own;
    rehug(N);
  }
  // The outline of a node hugs its children, even after one of them has been dragged out.
  function rehug(N) {
    if (!N.kids || spec.layout) { N.hugF = 1; return; }
    if (N.lg) {
      // Let loose: the outline follows the children where they are now.
      const t = st.t3;
      let out = 1;
      for (const K of N.kids) {
        const r = K.rel; const lo = K.lo;
        const x2 = r.x + (lo ? lo.x : 0); const y2 = r.y + (lo ? lo.y : 0);
        const x = x2 + (r.x3 + (lo ? lo.x3 : 0) - x2) * t + (K.off ? K.off.dx : 0);
        const y = y2 + (r.y3 + (lo ? lo.y3 : 0) - y2) * t + (K.off ? K.off.dy : 0);
        const z = (r.z3 + (lo ? lo.z3 : 0)) * t;
        const ra = r.r * (lo ? lo.s : 1);
        const d = Math.hypot(x, y, z) + ra + (r.r3 * (lo ? lo.s3 : 1) - ra) * t;
        if (d > out) out = d;
      }
      N.hugF = out;
      return;
    }
    N.hugF = hug(N.kids.map((K) => ({ x: K.rel.x + (K.off ? K.off.dx : 0), y: K.rel.y + (K.off ? K.off.dy : 0), r: K.rel.r })), 1);
  }
  const root = make(spec.root, null, 0);
  root.o = 1;
  (function grow(N, depth) { if (depth >= (spec.eager == null ? 2 : spec.eager)) return; for (const K of kidsOf(N)) grow(K, depth + 1); })(root, 0);

  // A node's circle in map units. z is towards the reader when negative.
  function world(N) {
    const Q = N.parent;
    if (!Q) { N.wx = R0; N.wy = R0; N.wz = 0; N.wr = R0; N.ox = 0; N.oy = 0; return; }
    if (spec.layout) {
      const c = spec.layout.circle(N);
      N.ox = Q.ox + (N.off ? N.off.dx : 0);
      N.oy = Q.oy + (N.off ? N.off.dy : 0);
      N.wx = c.x + N.ox; N.wy = c.y + N.oy; N.wz = c.z || 0; N.wr = c.r;
      return;
    }
    const t = st.t3;
    const r = N.rel;
    const dx = N.off ? N.off.dx : 0;
    const dy = N.off ? N.off.dy : 0;
    const lo = N.lo;
    if (lo) {
      const x2 = r.x + lo.x; const y2 = r.y + lo.y;
      N.wx = Q.wx + Q.wr * (x2 + (r.x3 + lo.x3 - x2) * t + dx);
      N.wy = Q.wy + Q.wr * (y2 + (r.y3 + lo.y3 - y2) * t + dy);
      N.wz = Q.wz + Q.wr * (r.z3 + lo.z3) * t;
      N.wr = Q.wr * (r.r * lo.s + (r.r3 * lo.s3 - r.r * lo.s) * t);
      return;
    }
    N.wx = Q.wx + Q.wr * (r.x + (r.x3 - r.x) * t + dx);
    N.wy = Q.wy + Q.wr * (r.y + (r.y3 - r.y) * t + dy);
    N.wz = Q.wz + Q.wr * r.z3 * t;
    N.wr = Q.wr * (r.r + (r.r3 - r.r) * t);
  }
  function circleOf(N) {
    const chain = [];
    for (let x = N; x; x = x.parent) chain.push(x);
    for (let i = chain.length - 1; i >= 0; i--) { const x = chain[i]; if (st.loose && x.kids && !x.lg) looseBuild(x, false); if (x.lg && (st.t3 > 0 || st.d3)) space(x); world(x); }
    return { x: N.wx, y: N.wy, z: N.wz, r: N.wr * N.hugF };
  }

  // ---------------------------------------------------------------- let loose (./loose.js)
  // A node whose children are loose has N.lg = { g2, g3 }: the flat group and the group in space (the same one when
  // the arrangement is flat anyway). Each child's K.lo is how far it is from its packed place. Only groups that are
  // awake are in `stirring`, and only those on screen move a step at a time: the rest settle at once. Nothing awake,
  // nothing done.
  const stirring = new Set();
  const strSeed = (id) => { let x = 2166136261; for (let i = 0; i < id.length; i++) x = Math.imul(x ^ id.charCodeAt(i), 16777619); return x | 0; };
  // Where the bodies are now -> each child's K.lo. The group is drawn a little smaller (shrink) so that, at rest, it
  // fits the parent's own outline: the parent does not grow, and no other group feels it.
  function looseWrite(N) {
    const a = N.lg.g2;
    const b = N.lg.g3;
    const sa = shrink(a);
    const sb = b === a ? sa : shrink(b);
    for (let i = 0; i < N.kids.length; i++) {
      const K = N.kids[i];
      const lo = K.lo || (K.lo = { x: 0, y: 0, s: 1, x3: 0, y3: 0, z3: 0, s3: 1 });
      const dx = K.off ? K.off.dx : 0;
      const dy = K.off ? K.off.dy : 0;
      lo.x = a.x[i] * sa - K.rel.x - dx; lo.y = a.y[i] * sa - K.rel.y - dy; lo.s = sa;
      lo.x3 = b.x[i] * sb - K.rel.x3 - dx; lo.y3 = b.y[i] * sb - K.rel.y3 - dy; lo.z3 = b.z[i] * sb - K.rel.z3; lo.s3 = sb;
    }
    rehug(N);
  }
  // Make N's children a loose group, starting exactly where the packing (and any drag) has them.
  function looseBuild(N, animate) {
    if (!N.kids || N.kids.length < 2 || spec.layout) return;
    const kids = N.kids;
    const seed = strSeed(N.id);
    const g2 = createGroup({ pts: kids.map((K) => ({ x: K.rel.x, y: K.rel.y, r: K.rel.r })), seed, dim: 2 });
    N.lg = { g2, g3: g2, held: false };
    kids.forEach((K, i) => { if (K.off) { g2.x[i] += K.off.dx; g2.y[i] += K.off.dy; setOffset(g2, i, K.off.dx, K.off.dy, true); } });
    release(g2);
    if (st.t3 > 0 || st.d3) space(N, animate);
    if (!animate) { settle(g2); looseWrite(N); } else stirring.add(N);
  }
  // The group in space (spheres, from the close packing) is only made when the map is in 3D: already at rest.
  function space(N, animate = false) {
    const L = N.lg;
    if (N.flat3 || L.g3 !== L.g2) return;
    const g3 = createGroup({ pts: N.kids.map((K) => ({ x: K.rel.x3, y: K.rel.y3, z: K.rel.z3, r: K.rel.r3 })), seed: strSeed(N.id), dim: 3 });
    N.kids.forEach((K, i) => { if (K.off) { g3.x[i] += K.off.dx; g3.y[i] += K.off.dy; setOffset(g3, i, K.off.dx, K.off.dy, true); } });
    release(g3);
    if (!animate) settle(g3);
    if (L.g2.mode === 'back') gather(g3);
    L.g3 = g3;
    looseWrite(N);
  }
  function looseDrop(N) {
    N.lg = null;
    for (const K of N.kids) K.lo = null;
    rehug(N);
  }
  function setLoose(on, { animate = true } = {}) {
    on = !!on;
    if (on === st.loose) return;
    st.loose = on;
    if (spec.layout) return;
    const still = !animate || reduced();
    // Only the groups on screen are let loose now, a step at a time. The others are made, already settled, when they
    // are first met (visit, circleOf), so the switch costs the same however big the map is.
    for (const N of byId.values()) {
      if (!N.kids || N.kids.length < 2) continue;
      if (!on) { if (N.lg) { gather(N.lg.g2); gather(N.lg.g3); stirring.add(N); } }
      else if (N.lg) { release(N.lg.g2); release(N.lg.g3); stirring.add(N); }
      else if (N === root || (N.on && N.o > 0 && N.seen === st.frame)) looseBuild(N, !still);
    }
    if (still) looseTick(0, true);
    if (!st.raf) st.last = 0;      // the motion starts now: the first frame is a frame long, not as long as the map sat idle
    invalidate();
  }
  // One frame of every group that is awake.
  function looseTick(dt, still) {
    if (!stirring.size) return false;
    const list = [...stirring];
    const flatNow = st.t3 <= 0;
    const spaceNow = st.t3 >= 1;
    for (const N of list) {
      const L = N.lg;
      if (!L) { stirring.delete(N); continue; }
      const seen = !still && (N === root || (N.on && N.o > 0 && N.seen === st.frame));
      const a = L.g2;
      const b = L.g3;
      let movedNow = false;
      if (a.awake) { movedNow = true; if (seen && (b === a || !spaceNow)) advance(a, dt); else settle(a); }
      if (b !== a && b.awake) { movedNow = true; if (seen && !flatNow) advance(b, dt); else settle(b); }
      if (movedNow) looseWrite(N);
      if (!a.awake && !b.awake) {
        stirring.delete(N);
        if (a.mode === 'packed' && b.mode === 'packed') looseDrop(N);
      }
    }
    return stirring.size > 0;
  }

  // ---------------------------------------------------------------- drawing one node
  const GLIDE = 200;
  const drawn = { k: 1, x: 0, y: 0, ok: false };
  let restTimer = 0;
  const slide = (t) => { if (t !== st.slide) { st.slide = t; svg.style.transform = t; html.style.transform = t; } };
  const invalidate = () => { if (!st.raf && !st.dead) st.raf = requestAnimationFrame(render); };
  const toneOf = (N) => (N.toneCss == null ? (N.toneCss = (spec.tone && spec.tone(N)) || '') : N.toneCss);
  function hide(N) {
    if (N.c) { N.c.remove(); N.c = null; N.cd = ''; N.ccls = ''; N.cop = ''; N.cLayer = null; }
    if (N.face) { N.face.remove(); N.faceOn = false; if (N.depth > (spec.keep == null ? 2 : spec.keep)) { N.face = null; N.fcls = ''; N.ft = ''; N.fop = ''; N.fz = ''; } }
    if (N.pill) { N.pill.remove(); N.pill = null; N.pillOn = false; N.pt = ''; }
    N.on = false;
  }
  function draw(N, w, fh, small) {
    const m = st.mark;
    const rho = N.rho;
    const see = N.on && rho >= SEE;
    if (!see) { if (N.c || N.faceOn || N.pill) hide(N); return; }
    const open = N.o >= 0.5;
    const dot = !open && rho < DOT;
    const dim = m.any && !m.isOn(N);
    const sel = m.sel === N.id;
    const end = m.ends.has(N.id);
    // ---- the circle
    let d = spec.layout && spec.layout.outline ? spec.layout.outline(N, P, w, fh) : null;
    if (d == null) d = circleD(N.sx, N.sy, rho, w, fh);
    if (!N.c) { N.c = sv('path', { class: 'mp-c', 'data-n': N.id, style: toneOf(N) || null }); }
    const layer = open ? gOpen : gUnit;
    if (N.cLayer !== layer) { N.cLayer = layer; layer.append(N.c); }
    if (d !== N.cd) { N.cd = d; N.c.setAttribute('d', d); }
    if (N.xcls == null) N.xcls = spec.cls ? ` ${spec.cls(N) || ''}` : '';
    const cls = `mp-c d${N.depth}${N.xcls}${open ? ' is-open' : ''}${dot ? ' is-dot' : ''}${dim ? ' is-dim' : ''}${sel ? ' is-sel' : ''}${end || (m.any && !dim && !sel) ? ' is-near' : ''}`;
    if (cls !== N.ccls) { N.ccls = cls; N.c.setAttribute('class', cls); }
    const op = N.alpha >= 0.995 ? '' : N.alpha.toFixed(2);
    if (op !== N.cop) { N.cop = op; N.c.style.opacity = op; }
    // ---- the face of a closed node
    const faceA = N.alpha * (1 - ease(N.o));
    const wantFace = !dot && N.o < 1 && faceA > 0.02 && rho < 3 * Math.max(w, fh);
    if (wantFace) {
      if (!N.face && spec.face) { N.face = spec.face(N); if (N.face) { N.face.classList.add('mp-face'); N.face.dataset.n = N.id; const tone = toneOf(N); if (tone) N.face.setAttribute('style', tone); } }
      if (N.face) {
        if (!N.faceOn) { N.faceOn = true; html.append(N.face); N.ft = ''; }
        const fr = spec.faceR ? spec.faceR(N) : 60;
        const t = `translate(${N.sx.toFixed(1)}px,${N.sy.toFixed(1)}px) scale(${Math.min(rho / fr, 80).toFixed(4)}) translate(-50%,-50%)`;
        if (t !== N.ft) { N.ft = t; N.face.style.transform = t; }
        const brief = rho < (spec.briefAt ? spec.briefAt(N) : 21);
        const fc = `${brief ? 'is-brief ' : ''}${dim ? 'is-dim ' : ''}${sel ? 'is-sel ' : ''}${end ? 'is-end' : ''}`;
        if (fc !== N.fcls) {
          N.fcls = fc;
          N.face.classList.toggle('is-brief', brief); N.face.classList.toggle('is-dim', dim); N.face.classList.toggle('is-sel', sel); N.face.classList.toggle('is-end', end);
        }
        const fo = faceA >= 0.995 ? '' : faceA.toFixed(2);
        if (fo !== N.fop) { N.fop = fo; N.face.style.opacity = fo; }
      }
    } else if (N.faceOn) { N.faceOn = false; N.face.remove(); }
    // ---- the name on an open node's outline
    const wantPill = open && rho >= 34 && rho < 0.9 * small && N.sy - rho > -30 && !!spec.pill;
    if (wantPill) {
      if (!N.pill) {
        const text = spec.pill(N);
        if (text) { N.pill = h('div', { class: 'mp-pill', 'data-n': N.id, style: toneOf(N) || null }, text); html.append(N.pill); N.pillOn = true; }
      }
      if (N.pill) {
        const s = clamp(rho / 150, 0.6, 1);
        const t = `translate(${N.sx.toFixed(1)}px,${(N.sy - rho).toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`;
        if (t !== N.pt) { N.pt = t; N.pill.style.transform = t; }
        const pd = dim ? '1' : '';
        if (N.pill.dataset.dim !== pd) { N.pill.dataset.dim = pd; N.pill.classList.toggle('is-dim', dim); }
      }
    } else if (N.pill) { N.pill.remove(); N.pill = null; N.pt = ''; }
  }

  // ---------------------------------------------------------------- one frame: the nodes
  let busy = false;
  let dtNow = 16;
  let stillNow = false;
  let topDepth = 0;
  function visit(N, alpha, w, fh, small) {
    world(N);
    const p = P(N.wx, N.wy, N.wz);
    const rho = N.wr * N.hugF * p.s;
    N.sx = p.x; N.sy = p.y; N.rho = rho; N.ps = p.s; N.dz = p.depth; N.ok = p.ok; N.alpha = alpha;
    const fresh = N.seen !== st.frame - 1 || !N.on;
    N.stamp = st.frame;
    const reach = spec.layout ? spec.layout.reach || 1 : 1;
    const ext = rho * reach + st.pad;
    const on = p.ok && p.x > -ext && p.x < w + ext && p.y > -ext && p.y < fh + ext;
    const sh = N.sh;
    sh.x = p.x; sh.y = p.y; sh.hw = sh.hh = sh.r = Math.max(rho, 0.5);
    const Q = N.parent;
    N.eff = Q && Q.parent && Q.o < 1 ? lerpShape(Q.eff, sh, ease(Q.o), N.effOwn) : sh;
    let want = false;
    if (on && rho >= 6) {
      const kids = kidsOf(N);
      if (kids.length) {
        const kr = rho * N.kidR / N.hugF;
        if (spec.pinned && spec.pinned(N)) want = true;
        else if (st.force != null) want = N.depth < st.force && kr >= 2.5;
        else { const thr = openAt(N); want = kr >= (N.want ? thr * 0.9 : thr); }
      }
    }
    N.want = want;
    const target = want ? 1 : 0;
    if (N.o !== target) {
      if (stillNow || fresh) N.o = target;
      else { N.o = approach(N.o, target, dtNow / 300); if (N.o !== target) busy = true; }
    }
    N.on = on;
    if (on) { N.seen = st.frame; live.push(N); }
    if (N.o > 0 && on) {
      if (st.loose && !N.lg) looseBuild(N, false);      // a group met for the first time while loose: already settled
      if (N.lg && st.t3 > 0) space(N);
      const a = alpha * (N.o < 1 ? ease(N.o) : 1);
      for (const K of N.kids) visit(K, a, w, fh, small);
    }
    if (on && rho >= SEE && N.o < 0.5) { unitList.push(N); if (N.depth > topDepth) topDepth = N.depth; }
    draw(N, w, fh, small);
  }

  // ---------------------------------------------------------------- one frame: the lines
  const bMap = new Map();          // key -> bundle record, kept between frames for its elements
  const pool = [];
  const cMap = new Map();
  const eMemo = [];
  let bundleList = [];
  const obstacles = [];
  function bundleEl() {
    const B = pool.pop() || (() => { const g = sv('g', { class: 'mp-e' }); const path = sv('path', { class: 'mp-edge' }); const head = sv('path', { class: 'mp-head' }); const hit = sv('path', { class: 'mp-hit' }); g.append(path, head, hit); return { g, path, head, hit, count: null, label: null }; })();
    B.d = ''; B.hd = ''; B.bf = undefined; B.cls = ''; B.w = ''; B.kind = undefined; B.layer = null; B.sig = ''; B.ct = ''; B.cn = 0; B.lt = ''; B.fade = ''; B.labelTried = false; B.kiss = false; B.du = 0; B.dv = 0;
    B.g.setAttribute('class', 'mp-e');
    B.g.style.opacity = '';
    B.head.setAttribute('d', '');
    return B;
  }
  function freeBundle(B) {
    B.g.remove();
    B.key = null;
    if (B.count) { B.count.remove(); B.count = null; }
    if (B.label) { B.label.remove(); B.label = null; }
    pool.push(B);
  }
  // Where two touching circles meet, and the direction from the first to the second.
  function kissGeom(A, Z, small) {
    const dx = Z.x - A.x;
    const dy = Z.y - A.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    const m = A.r + (d - A.r - Z.r) / 2;
    const mx = A.x + ux * m;
    const my = A.y + uy * m;
    const hl = Math.max(4, small * 0.3);
    const p = { x: mx - ux * hl, y: my - uy * hl };
    const q = { x: mx + ux * hl, y: my + uy * hl };
    const at = (t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    return { d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`, kiss: true, mx, my, ux, uy, p, q, k: { x: mx, y: my }, t0: 0, t1: 1, at, ok: true };
  }
  const unitFor = (id) => { let x = byId.get(id); while (x && x.stamp !== st.frame) x = x.parent; return x && x.parent ? x : null; };
  const coarse = (U) => (U.parent && U.parent.parent && U.parent.o < 1 ? U.parent : U);
  const obstacles_n = () => { let c = 0; for (const U of unitList) if (U.rho >= 4) c++; return c; };
  let hitTimer = 0;
  const flushHits = () => { hitTimer = 0; if (st.dead) return; for (const B of bundleList) if (B.hitStale && B.layer) { B.hitStale = false; B.hit.setAttribute('d', B.d); } };
  function lines(w, fh) {
    const m = st.mark;
    for (const B of bMap.values()) { B.n = 0; B.fwd.length = 0; B.back.length = 0; B.kindNow = undefined; }
    cMap.clear();
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const ua = unitFor(e.from);
      const ub = unitFor(e.to);
      if (!ua || !ub || ua === ub) continue;
      const lit = m.lit.has(i);
      if (!ua.on && !ub.on && !lit) continue;
      const tag = lit ? '~L' : m.any && !(m.edgeOn && m.edgeOn(i)) ? '~D' : '';
      const flip = ua.id > ub.id;
      const a = flip ? ub : ua;
      const b = flip ? ua : ub;
      // The same two units as last frame (nearly always): the same line, with no key to build and no lookup.
      const E = eMemo[i] || (eMemo[i] = { a: null, b: null, tag: '', B: null, key: '' });
      let B = E.a === a && E.b === b && E.tag === tag && E.B && E.B.key === E.key ? E.B : null;
      const key = B ? E.key : `${a.id}~${b.id}${tag}`;
      if (!B) B = bMap.get(key);
      if (!B) { B = bundleEl(); B.key = key; B.a = a; B.b = b; B.lit = lit; B.dim = tag === '~D'; B.tag = tag; B.fwd = []; B.back = []; B.n = 0; B.kindNow = undefined; bMap.set(key, B); }
      (flip ? B.back : B.fwd).push(i);
      B.n++;
      B.kindNow = B.kindNow === undefined ? e.kind : B.kindNow === e.kind ? e.kind : null;
      E.a = a; E.b = b; E.tag = tag; E.B = B; E.key = key;
      const ca = coarse(a);
      const cb = coarse(b);
      if (ca !== cb && (ca !== a || cb !== b)) { const ck = `${ca.id}~${cb.id}${tag}`; cMap.set(ck, (cMap.get(ck) || 0) + 1); }
    }
    bundleList = [];
    let shownCount = 0;
    let litCount = 0;
    for (const B of bMap.values()) { if (!B.n) { bMap.delete(B.key); freeBundle(B); } else { bundleList.push(B); if (B.lit) litCount++; } }
    const showCounts = bundleList.length <= 90;
    // Many lines at once: the wide invisible path that takes taps is brought up to date when the picture rests, and
    // arrowheads (a few pixels each at this density) are left to the lit lines.
    const dense = bundleList.length > 60;
    // Routing costs lines x nodes. Past a budget only the lit lines are routed; the faint ones run straight behind.
    const routeAll = bundleList.length * obstacles_n() <= 6000;
    const crowded = st.shownEdges > 160;
    let staleHits = false;
    obstacles.length = 0;
    for (const U of unitList) if (U.rho >= 4) obstacles.push(U.sh);
    for (const B of bundleList) {
      const a = B.a;
      const b = B.b;
      const A = a.eff;
      const Z = b.eff;
      const far = Math.min(a.rho, b.rho) < SEE && !B.lit;
      const mg = st.pad + 20;
      const out = Math.max(A.x, Z.x) < -mg || Math.min(A.x, Z.x) > w + mg || Math.max(A.y, Z.y) < -mg || Math.min(A.y, Z.y) > fh + mg;
      if (far || out || !a.ok || !b.ok) { if (B.layer) { B.g.remove(); B.layer = null; } if (B.count) { B.count.remove(); B.count = null; } if (B.label) { B.label.remove(); B.label = null; } continue; }
      // How far the opening of a group has gone at either end: 0 = still one line with its neighbours, 1 = its own line.
      let e = 1;
      if (a.parent.parent && a.parent.o < 1) e = Math.min(e, a.parent.o);
      if (b.parent.parent && b.parent.o < 1) e = Math.min(e, b.parent.o);
      e = ease(e);
      const ca = coarse(a);
      const cb = coarse(b);
      const inner = ca === cb;
      const bf = B.bf === undefined ? (B.bf = bendOf(a.id, b.id)) : B.bf;
      const bend = inner || e >= 1 ? bf : bendOf(ca.id, cb.id) * (1 - e) + bf * e;
      let c = ctrlOf(A, Z, bend);
      const small = Math.min(A.r, Z.r);
      const ek = clamp(small / 34, 0.35, 1.5);
      // A node in the way: bend once around it. The bend eases in and out, so a line never snaps to a new course.
      let tu = 0;
      let tv = 0;
      const chx = Z.x - A.x;
      const chy = Z.y - A.y;
      const ch2 = chx * chx + chy * chy || 1;
      if (e >= 1 && (routeAll || B.lit)) {
        const k = routeAround(A, Z, c, obstacles, clamp(small * 0.12, 2, 7), a.sh, b.sh);
        if (k && k !== c) { tu = ((k.x - c.x) * chx + (k.y - c.y) * chy) / ch2; tv = ((k.y - c.y) * chx - (k.x - c.x) * chy) / ch2; }
      }
      if (stillNow) { B.du = tu; B.dv = tv; }
      else if (B.du !== tu || B.dv !== tv) {
        const f = Math.min(1, dtNow / 110);
        B.du += (tu - B.du) * f;
        B.dv += (tv - B.dv) * f;
        if (Math.abs(tu - B.du) < 0.002 && Math.abs(tv - B.dv) < 0.002) { B.du = tu; B.dv = tv; } else busy = true;
      }
      if (B.du || B.dv) c = { x: c.x + B.du * chx - B.dv * chy, y: c.y + B.du * chy + B.dv * chx };
      let g = curveGeom(A, Z, c, 0.5, 0.5);
      // Two units that touch (packed neighbours) leave no room for a line: the operation is a small arrowhead where they kiss.
      const gapAZ = Math.hypot(Z.x - A.x, Z.y - A.y) - A.r - Z.r;
      const kiss = e >= 1 && (!g.ok || gapAZ < 3) ? kissGeom(A, Z, small) : null;
      if (kiss) g = kiss;
      else if (!g.ok) { if (B.layer) { B.g.remove(); B.layer = null; } if (B.count) { B.count.remove(); B.count = null; } continue; }
      const layer = kiss ? gKiss : B.lit ? gLit : gEdges;
      if (B.layer !== layer) { B.layer = layer; layer.append(B.g); }
      shownCount++;
      if (g.d !== B.d || !!kiss !== B.kiss) { B.d = g.d; B.kiss = !!kiss; B.path.setAttribute('d', kiss ? '' : g.d); if (dense) { B.hitStale = true; staleHits = true; } else { B.hitStale = false; B.hit.setAttribute('d', g.d); } }
      const len = clamp(4 + 6 * ek, 5, 13) * (B.lit ? 1.25 : 1);
      let hd = '';
      if (kiss) {
        const kl = clamp(small * 0.2, 4, 12) * (B.lit ? 1.3 : 1);
        if (B.fwd.length) hd += headD({ x: kiss.mx + kiss.ux * kl * 0.5, y: kiss.my + kiss.uy * kl * 0.5 }, { x: kiss.mx - kiss.ux, y: kiss.my - kiss.uy }, kl, 0.5);
        if (B.back.length && !B.fwd.length) hd += headD({ x: kiss.mx - kiss.ux * kl * 0.5, y: kiss.my - kiss.uy * kl * 0.5 }, { x: kiss.mx + kiss.ux, y: kiss.my + kiss.uy }, kl, 0.5);
        if (B.back.length && B.fwd.length) hd = `M${(kiss.mx - kiss.ux * kl * 0.6).toFixed(1)} ${(kiss.my - kiss.uy * kl * 0.6).toFixed(1)}L${(kiss.mx - kiss.uy * kl * 0.45).toFixed(1)} ${(kiss.my + kiss.ux * kl * 0.45).toFixed(1)}L${(kiss.mx + kiss.ux * kl * 0.6).toFixed(1)} ${(kiss.my + kiss.uy * kl * 0.6).toFixed(1)}L${(kiss.mx + kiss.uy * kl * 0.45).toFixed(1)} ${(kiss.my - kiss.ux * kl * 0.45).toFixed(1)}Z`;
      } else if ((!crowded || B.lit) && Math.hypot(g.q.x - g.p.x, g.q.y - g.p.y) > 2.2 * len) {
        if (B.fwd.length) hd += headD(g.q, g.k, len);
        if (B.back.length) hd += headD(g.p, g.k, len);
      }
      if (hd !== B.hd) { B.hd = hd; B.head.setAttribute('d', hd); }
      const coarseN = inner ? B.n : cMap.get(`${ca.id}~${cb.id}${B.tag}`) || B.n;
      const wv = ((bundleWeight(coarseN) * (1 - e) + bundleWeight(B.n) * e) * ek).toFixed(2);
      if (wv !== B.w) { B.w = wv; B.g.style.setProperty('--w', wv); }
      if (B.kindNow !== B.kind) {
        B.kind = B.kindNow;
        const K = B.kind != null ? kinds[B.kind] : null;
        B.g.style.setProperty('--tone', K ? K.tone : 'var(--text-muted)');
        if (K && K.dash) B.path.setAttribute('stroke-dasharray', K.dash); else B.path.removeAttribute('stroke-dasharray');
      }
      const dimmed = B.dim;
      const K = B.kind != null ? kinds[B.kind] : null;
      const cls = `mp-e${B.lit ? ' is-lit' : ''}${dimmed ? ' is-dim' : ''}${B.lit && K && K.dash && !stillNow && litCount <= 40 ? ' is-flow' : ''}`;
      if (cls !== B.cls) { B.cls = cls; B.g.setAttribute('class', cls); }
      const fade = inner && e < 1 ? e.toFixed(2) : '';
      if (fade !== B.fade) { B.fade = fade; B.g.style.opacity = fade; }
      const sig = `${B.fwd.join(',')}|${B.back.join(',')}`;
      if (sig !== B.sig) { B.sig = sig; B.hit.dataset.b = B.key; if (B.label) { B.label.remove(); B.label = null; } B.labelTried = false; }
      // ---- how many lines this one stands for
      const wantCount = B.n > 1 && !kiss && (showCounts || B.lit) && small >= 9 && !dimmed;
      if (wantCount) {
        if (!B.count) { B.count = sv('g', { class: 'mp-n' }, sv('circle', { r: '8.5' }), sv('text', null, '')); B.cn = 0; B.ct = ''; gCount.append(B.count); B.count.style.setProperty('--tone', K ? K.tone : 'var(--text-muted)'); }
        if (B.cn !== B.n) { B.cn = B.n; B.count.lastChild.textContent = String(B.n); }
        const t = `translate(${g.mx.toFixed(1)} ${g.my.toFixed(1)})`;
        if (t !== B.ct) { B.ct = t; B.count.setAttribute('transform', t); }
      } else if (B.count) { B.count.remove(); B.count = null; }
      // ---- what a lit line says
      const wantLabel = B.lit && litCount <= (spec.labelMax || 3) && !!spec.edgeLabel;
      if (wantLabel) {
        if (!B.label && !B.labelTried) { B.labelTried = true; const el = spec.edgeLabel([...B.fwd, ...B.back]); if (el) { el.classList.add('mp-label'); if (K) el.style.setProperty('--tone', K.tone); B.label = el; html.append(el); B.lt = ''; } }
        if (B.label) {
          const ls = clamp(ek, 0.8, 1.2);
          const spot = labelSpot(g, unitList.map((U) => U.sh), 15 * ls);
          const t = `translate(${spot.x.toFixed(1)}px,${(spot.y + (B.n > 1 ? 20 : 0)).toFixed(1)}px) translate(-50%,-50%) scale(${ls.toFixed(3)})`;
          if (t !== B.lt) { B.lt = t; B.label.style.transform = t; }
        }
      } else if (B.label) { B.label.remove(); B.label = null; B.labelTried = false; }
    }
    // The more lines there are, the fainter each one is: a fine level may look tangled, but cleanly so.
    st.shownEdges = shownCount;
    if (staleHits) { clearTimeout(hitTimer); hitTimer = setTimeout(flushHits, 140); }
    const ea = clamp(5.2 / Math.sqrt(shownCount + 1), 0.2, 0.55).toFixed(2);
    if (ea !== st.ea) { st.ea = ea; gEdges.style.setProperty('--ea', ea); gKiss.style.setProperty('--ea', '.9'); }
  }

  // ---------------------------------------------------------------- one frame
  function render(now) {
    st.raf = 0;
    if (st.dead) return;
    now = now || performance.now();
    dtNow = clamp(now - (st.last || now), 0, 64);
    st.last = now;
    stillNow = reduced();
    busy = false;
    if (spec.tick && spec.tick(dtNow)) busy = true;
    if (stirring.size && looseTick(dtNow, stillNow)) busy = true;
    if (cam.yaw !== cam.toYaw || cam.pitch !== cam.toPitch) {
      const s = stillNow ? 9 : dtNow * 0.0026;
      cam.yaw = approach(cam.yaw, cam.toYaw, s);
      cam.pitch = approach(cam.pitch, cam.toPitch, s * 1.8);
      busy = true;
    }
    const t3 = st.d3 ? 1 : 0;
    if (st.t3 !== t3) {
      st.t3 = stillNow ? t3 : approach(st.t3, t3, dtNow / 500);
      if (st.t3 !== t3) busy = true;
      // Loose groups have a flat rest and a rest in space: outlines follow as one turns into the other.
      if (st.loose && !spec.layout) for (const N of byId.values()) if (N.lg) rehug(N);
    }
    const v = vp.get();
    st.viewSig = `${v.k},${v.x},${v.y}`;
    // A big picture is drawn with a wide margin, so a pan can slide it for a few frames before it is drawn again.
    st.pad = st.heavy ? GLIDE + 20 : 40;
    drawn.k = v.k; drawn.x = v.x; drawn.y = v.y; drawn.ok = true;
    slide('');
    st.drawnAt = performance.now();
    const w = st.fw;
    const fh = st.fh;
    P = projector({ k: v.k, x: v.x, y: v.y, w, h: fh, yaw: cam.yaw, pitch: cam.pitch });
    st.frame++;
    prevLive = live;
    live = [];
    unitList.length = 0;
    topDepth = 0;
    root.stamp = st.frame;
    world(root);
    root.eff = root.sh;
    const small = Math.min(w, fh);
    for (const K of kidsOf(root)) visit(K, 1, w, fh, small);
    for (const N of prevLive) if (N.seen !== st.frame) hide(N);
    lines(w, fh);
    const bd = spec.layout && spec.layout.backdrop ? spec.layout.backdrop(P, w, fh) : '';
    if (bd !== st.backD) { st.backD = bd; back.setAttribute('d', bd); }
    // In 3D nearer things paint over further ones.
    if (!P.flat) {
      const order = live.filter((N) => N.faceOn).sort((a, b) => b.dz - a.dz);
      order.forEach((N, i) => { const z = String(10 + i); if (N.fz !== z) { N.fz = z; N.face.style.zIndex = z; } });
      // The discs too: put them back in the page in depth order, but only when that order has changed.
      const discs = unitList.filter((N) => N.c).sort((a, b) => b.dz - a.dz);
      let sig = '';
      for (const N of discs) sig += `${N.id},`;
      if (sig !== st.zSig) { st.zSig = sig; for (const N of discs) gUnit.append(N.c); }
      st.zOn = true;
    } else if (st.zOn) {
      for (const N of byId.values()) if (N.fz) { N.fz = ''; if (N.face) N.face.style.zIndex = ''; }
      st.zOn = false;
      st.zSig = '';
    }
    if (topDepth !== st.shown) { st.shown = topDepth; if (spec.onShown) spec.onShown(topDepth); }
    if (spec.after) spec.after(P, w, fh);
    const heavy = unitList.length > 140;
    if (heavy !== st.heavy) { st.heavy = heavy; svg.style.willChange = html.style.willChange = heavy ? 'transform' : ''; }
    if (busy) invalidate();
  }

  // ---------------------------------------------------------------- pointers
  const nodeAt = (target) => { const el = target instanceof Element ? target.closest('[data-n]') : null; return el ? byId.get(el.dataset.n) : null; };
  function drop() {
    if (!spec.storeKey) return;
    try {
      const all = JSON.parse(localStorage.getItem(spec.storeKey) || '{}');
      const mine = {};
      for (const N of byId.values()) if (N.off) mine[N.id] = [Math.round(N.off.dx * 1e4) / 1e4, Math.round(N.off.dy * 1e4) / 1e4];
      all[spec.posKey ? spec.posKey() : 'map'] = mine;
      localStorage.setItem(spec.storeKey, JSON.stringify(all));
    } catch { /* private mode */ }
  }
  function loadPlaces() {
    for (const N of byId.values()) N.off = null;
    if (spec.storeKey) {
      try {
        const mine = (JSON.parse(localStorage.getItem(spec.storeKey) || '{}')[spec.posKey ? spec.posKey() : 'map']) || {};
        for (const [id, o] of Object.entries(mine)) { const N = byId.get(id); if (N && Array.isArray(o) && Number.isFinite(o[0]) && Number.isFinite(o[1])) N.off = { dx: o[0], dy: o[1] }; }
      } catch { /* nothing saved */ }
    }
    for (const N of byId.values()) if (N.kids) rehug(N);
  }
  const moved = () => { for (const N of byId.values()) if (N.off) return true; return false; };
  const vp = createViewport(frame, null, {
    reduced, maxK: spec.maxK || 400, deep: true,
    onChange(v) {
      if (spec.onView) spec.onView(v);
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
      // The engine's own frame may have drawn this very view a moment ago (same animation frame): once is enough.
      if (st.viewSig === `${v.k},${v.x},${v.y}` && performance.now() - st.drawnAt < 6) return;
      // Glide: a big flat picture that is only being panned or zoomed a little is moved as one layer (no drawing at
      // all) and drawn properly when it has gone far enough or the hand rests.
      if (st.heavy && drawn.ok && !busy && P && P.flat && st.t3 === 0 && !reduced()) {
        const sc = v.k / drawn.k;
        const dx = v.x - sc * drawn.x;
        const dy = v.y - sc * drawn.y;
        const far = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + (sc - 1) * st.fw), Math.abs(dy + (sc - 1) * st.fh));
        if (sc > 0.9 && sc < 1.12 && far < GLIDE) {
          slide(`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(4)})`);
          clearTimeout(restTimer);
          restTimer = setTimeout(() => { restTimer = 0; if (st.slide) invalidate(); }, 80);
          return;
        }
      }
      render(performance.now());
    },
    onGrab(target, ev) {
      if (spec.onGrab) spec.onGrab();
      const N = nodeAt(target);
      const can = N && N.parent && (N.o < 0.5 || !!target.closest('.mp-pill')) && (!spec.draggable || spec.draggable(N));
      if (can) {
        const start = N.off ? { ...N.off } : { dx: 0, dy: 0 };
        const sx = N.sx;
        const sy = N.sy;
        const w0 = P.inv(sx, sy, N.wz);
        const unit = spec.layout ? 1 : N.parent.wr;
        const Q = N.parent;
        if (Q.lg) {
          // Let loose: the circle in the hand is a body like the others. It follows the finger and shoves its
          // neighbours; they wake, make room and settle again. Where it is dropped becomes its resting place.
          const L = Q.lg;
          const g = st.d3 ? L.g3 : L.g2;
          const i = N.index;
          const x0 = g.x[i];
          const y0 = g.y[i];
          return {
            move(dx, dy) {
              const w1 = P.inv(sx + dx, sy + dy, N.wz);
              L.held = true;
              const sk = shrink(g);
              pin(g, i, x0 + (w1.x - w0.x) / unit / sk, y0 + (w1.y - w0.y) / unit / sk);
              if (!st.raf && !stirring.size) st.last = 0;
              stirring.add(Q);
              frame.classList.add('is-moving');
              if (spec.onDrag) spec.onDrag(N);
              invalidate();
            },
            end() {
              frame.classList.remove('is-moving');
              if (L.held && Q.lg === L) {
                const o = offsetHere(g, i);
                unpin(g);
                L.held = false;
                N.off = { dx: o.ox, dy: o.oy };
                setOffset(L.g2, i, o.ox, o.oy, true);
                if (L.g3 !== L.g2) setOffset(L.g3, i, o.ox, o.oy, true);
                looseWrite(Q);
                stirring.add(Q);
                drop();
                invalidate();
              }
              if (spec.onDrop) spec.onDrop(N);
            },
          };
        }
        return {
          move(dx, dy) {
            const w1 = P.inv(sx + dx, sy + dy, N.wz);
            N.off = { dx: start.dx + (w1.x - w0.x) / unit, dy: start.dy + (w1.y - w0.y) / unit };
            rehug(N.parent);
            frame.classList.add('is-moving');
            if (spec.onDrag) spec.onDrag(N);
            invalidate();
          },
          end() { frame.classList.remove('is-moving'); drop(); if (spec.onDrop) spec.onDrop(N); },
        };
      }
      if (st.d3 && !reduced() && !(ev && ev.shiftKey)) {
        // In 3D a drag on the background turns the map. Two fingers, or a drag with Shift held, still pan.
        const y0 = cam.toYaw;
        const p0 = cam.toPitch;
        return { move(dx, dy) { cam.yaw = cam.toYaw = clamp(y0 + dx * 0.006, -1.35, 1.35); cam.pitch = cam.toPitch = clamp(p0 + dy * 0.006, -1.25, -0.06); invalidate(); }, end() {} };
      }
      return null;
    },
    onTap(target, ev) {
      if (!(target instanceof Element)) return;
      const N = nodeAt(target);
      if (N) { if (spec.onTap) spec.onTap(N, ev); return; }
      const hitEl = target.closest('[data-b]');
      const B = hitEl ? bMap.get(hitEl.dataset.b) : null;
      if (B) {
        const list = [...B.fwd, ...B.back];
        if (list.length === 1) { if (spec.onEdge) spec.onEdge(list[0], ev); } else if (spec.onBundle) spec.onBundle(list, B.a, B.b, ev);
        return;
      }
      // A tap in a gap: the smallest circle under the finger still counts.
      if (ev && Number.isFinite(ev.clientX)) {
        const r = frame.getBoundingClientRect();
        const x = ev.clientX - r.left;
        const y = ev.clientY - r.top;
        let best = null;
        for (const L of live) if (L.rho >= SEE && Math.hypot(x - L.sx, y - L.sy) <= L.rho && (!best || L.rho < best.rho)) best = L;
        if (best) { if (spec.onTap) spec.onTap(best, ev); return; }
      }
      if (spec.onMiss) spec.onMiss(ev);
    },
  });
  vp.setContent(2 * R0, 2 * R0);

  // ---------------------------------------------------------------- flights (the same maths flat and in 3D)
  function flyCircle(c, { rho = null, fill = 0.92, inset = insetOf(), animate = true, keep = null, maxRho = Infinity, maxK = null } = {}) {
    const w = st.fw;
    const fh = st.fh;
    const aw = Math.max(40, w - inset.l - inset.r);
    const ah = Math.max(40, fh - inset.t - inset.b);
    const at = { x: inset.l + aw / 2, y: inset.t + ah / 2 };
    const v0 = vp.get();
    let want = rho != null ? rho : Math.min((fill * Math.min(aw, ah)) / 2, maxRho);
    const view = { k: v0.k, x: v0.x, y: v0.y, w, h: fh, yaw: cam.toYaw, pitch: cam.toPitch };
    if (keep) { const now = c.r * projector(view)(c.x, c.y, c.z || 0).s; if (now >= keep[0] && now <= keep[1]) want = now; }
    if (maxK != null) want = Math.min(want, maxK * c.r);
    view.k = want / c.r;
    for (let i = 0; i < 4; i++) {
      Object.assign(view, poseFor(view, c, at));
      const s = projector(view)(c.x, c.y, c.z || 0).s;
      if (Math.abs(s * c.r - want) < 0.5) break;
      view.k *= want / (s * c.r);
    }
    Object.assign(view, poseFor(view, c, at));
    vp.set({ k: view.k, x: view.x, y: view.y }, { animate });
  }
  const flyNode = (N, opts = {}) => { const c = circleOf(N); const reach = spec.layout && N.kids && N.kids.length && opts.around !== false ? spec.layout.reach || 1 : 1; flyCircle({ ...c, r: c.r * reach }, opts); };
  function flyBox(list, opts = {}) {
    const cs = list.map(circleOf);
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; let z = 0;
    for (const c of cs) { x0 = Math.min(x0, c.x - c.r); y0 = Math.min(y0, c.y - c.r); x1 = Math.max(x1, c.x + c.r); y1 = Math.max(y1, c.y + c.r); z += (c.z || 0) / cs.length; }
    flyCircle({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z, r: Math.hypot(x1 - x0, y1 - y0) / 2 }, opts);
  }
  const fitAll = (opts = {}) => {
    const hm = spec.home ? spec.home() : null;
    return flyCircle(hm || { x: R0, y: R0, z: 0, r: R0 }, { fill: 0.97, ...opts });
  };

  function size() { st.fw = frame.clientWidth || 1; st.fh = frame.clientHeight || 1; }
  size();
  loadPlaces();

  return {
    vp, cam, root,
    node: (id) => byId.get(id),
    kidsOf, circleOf, invalidate, fitAll, flyNode, flyBox, flyCircle, moved,
    mark(m) { st.mark = { any: !!m.any, isOn: m.isOn || (() => true), sel: m.sel == null ? null : m.sel, ends: m.ends || new Set(), lit: m.lit || new Set(), edgeOn: m.edgeOn || null }; invalidate(); },
    setForce(d) { st.force = d; invalidate(); },
    force: () => st.force,
    shown: () => st.shown,
    set3d(on) { st.d3 = !!on; vp.setSlack(on ? 4 * Math.max(st.fw, st.fh) : 0); cam.toYaw = on ? 0.42 : 0; cam.toPitch = on ? -0.8 : 0; invalidate(); },
    is3d: () => st.d3,
    pose() { const v = vp.get(); return { x: (st.fw / 2 - v.x) / v.k, y: (st.fh / 2 - v.y) / v.k, k: v.k, yaw: cam.toYaw, pitch: cam.toPitch }; },
    setPose(z, o) { if (z.yaw != null && st.d3) cam.yaw = cam.toYaw = z.yaw; vp.set({ k: z.k, x: st.fw / 2 - z.x * z.k, y: st.fh / 2 - z.y * z.k }, o); },
    relayout() {
      size();
      stirring.clear();
      for (const N of byId.values()) { N.lg = null; N.lo = null; if (N.kids) place(N); N.o = N.parent ? 0 : 1; N.want = false; N.seen = -1; }
      loadPlaces();
      invalidate();
    },
    resize() { size(); vp.setContent(2 * R0, 2 * R0); invalidate(); },
    // The station changed what nodes look like (a lens, say): forget every colour and face and build them again.
    refresh() {
      for (const N of byId.values()) {
        if (N.c) { N.c.remove(); N.c = null; N.cd = ''; N.ccls = ''; N.cop = ''; N.cLayer = null; }
        if (N.face) { N.face.remove(); N.face = null; N.faceOn = false; N.fcls = ''; N.ft = ''; N.fop = ''; N.fz = ''; }
        if (N.pill) { N.pill.remove(); N.pill = null; N.pillOn = false; N.pt = ''; }
        N.toneCss = null; N.xcls = null;
      }
      invalidate();
    },
    tidy() {
      for (const N of byId.values()) N.off = null;
      for (const N of byId.values()) {
        if (!N.kids) continue;
        if (N.lg) { for (let i = 0; i < N.kids.length; i++) { setOffset(N.lg.g2, i, 0, 0, false); if (N.lg.g3 !== N.lg.g2) setOffset(N.lg.g3, i, 0, 0, false); } stirring.add(N); }
        rehug(N);
      }
      drop(); invalidate();
    },
    setLoose, isLoose: () => st.loose,
    stirring: () => stirring.size,
    units: () => unitList.map((N) => ({ N, shape: N.sh })),
    bundles: () => bundleList.filter((B) => B.layer).map((B) => ({ a: B.a, b: B.b, n: B.n, edges: [...B.fwd, ...B.back], lit: B.lit })),
    frameSize: () => ({ w: st.fw, h: st.fh }),
    projector: () => P,
    destroy() {
      st.dead = true;
      clearTimeout(restTimer); clearTimeout(hitTimer);
      if (st.raf) cancelAnimationFrame(st.raf);
      vp.destroy();
      svg.remove();
      html.remove();
      if (typeof off === 'function') off();
    },
  };
}
