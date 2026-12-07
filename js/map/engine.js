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
//     content(N, { w, h })         what an expanded node holds: { el, destroy(), tokens: [{ from, el }], land() } (see
//                                  ./content-view.js), built for the room the bubble has in px; none: it only grows
//     onNav(N | null, how)         Escape, the arrows or a tap outside asked to open N instead (null: step all the way
//                                  out; how = 'out' | 'next' | 'prev'). The station changes its selection and calls
//                                  map.expand; without onNav the engine expands by itself.
//     draggable(N)                 false to keep a node from being dragged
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
//   map.set3d(on) · map.is3d() · map.cam    the 3D projection, a turntable: a sideways drag (or a two-finger sideways
//                                           scroll) spins the map about its own normal whatever the tilt, an up-down
//                                           drag only tilts it, between face-on and nearly edge-on; it never rolls.
//                                           Let go while turning and it coasts a little. cam = { spin, pitch, toSpin,
//                                           toPitch, v }; map.level() (or a double click on empty map) eases it face-on.
//   map.pose() / map.setPose(p)             the camera as { x, y, k, yaw, pitch } (x, y: map point at the frame's
//                                           middle; yaw is the spin)
//   map.expand(N | null, { animate })       open N on the map itself: its circle grows into a rounded bubble that fills
//                                           most of the free frame and holds spec.content(N); everything else shrinks
//                                           and floats round it by relevance (its children and direct neighbours hug
//                                           the rim, their neighbours further out, the rest small and faint at the
//                                           edges), lines still ending on borders. Same solver as Loose. null steps out.
//   map.expanded() -> N | null · map.nav('out' | 'next' | 'prev')   Escape and the arrow keys do the same
//   map.field() · map.stirring()            the solver's state (checks read it); how many things are still moving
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
import { curveGeom, ctrlOf, headD, lerpShape, labelSpot, sdf } from './edges.js';
import { bundleWeight, bendOf } from './bundle.js';
import { routeAround } from './route.js';
import { approach } from './levels.js';
import { LOOSE, createField, advance, settle, pin, unpin, wake, backFactor } from './loose.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => t * t * (3 - 2 * t);
const DOT = 7;            // below this radius a closed node is a bare dot
const SEE = 1.2;          // below this radius nothing is drawn
const TILT_MAX = 1.45;    // 3D: the furthest tilt, just short of edge on
const f1 = (v) => Math.round(v * 10) / 10;
// A rounded box { x, y, hw, hh, r } as a path: the outline of an expanded node.
const boxD = (b, w, h) => {
  if (b.x + b.hw < 0 || b.x - b.hw > w || b.y + b.hh < 0 || b.y - b.hh > h) return '';
  const r = Math.min(b.r, b.hw, b.hh); const ex = f1(2 * (b.hw - r)); const ey = f1(2 * (b.hh - r)); const q = f1(r);
  return `M${f1(b.x - b.hw + r)} ${f1(b.y - b.hh)}h${ex}a${q} ${q} 0 0 1 ${q} ${q}v${ey}a${q} ${q} 0 0 1 ${-q} ${q}h${-ex}a${q} ${q} 0 0 1 ${-q} ${-q}v${-ey}a${q} ${q} 0 0 1 ${q} ${-q}Z`;
};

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
.mp-c.is-hull{fill:none;stroke-opacity:.22;stroke-width:1.2;stroke-dasharray:3 5;pointer-events:none}
.mp-c.is-focus,.mp-c.is-focus:hover{fill:color-mix(in srgb,var(--tone,var(--seam)) 6%,var(--surface));stroke-width:3;cursor:default}
.mp-content{position:absolute;left:0;top:0;z-index:4000;transform-origin:0 0;overflow:auto;overscroll-behavior:contain;color:var(--text);cursor:auto;user-select:text;-webkit-user-select:text;touch-action:pan-y;scrollbar-width:thin}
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
.mp-e{--o:var(--ea,.45)}
.mp-e.is-dim{--o:.07}
.mp-e.is-lit{--o:1}
.mp-edge{fill:none;stroke:var(--tone,var(--text-muted));stroke-width:calc(var(--w,1)*2.2px);stroke-linecap:round;stroke-opacity:calc(var(--o)*var(--f,1));transition:stroke-opacity .3s}
.mp-e.is-lit .mp-edge{stroke-width:calc(var(--w,1)*3.4px)}
.mp-head{fill:var(--tone,var(--text-muted));stroke:none;fill-opacity:calc(var(--o)*var(--f,1))}
/* While the picture turns or floats, faint lines are drawn plain: no dashes, no arrowheads. They come back at rest. */
.mp-svg.is-live .mp-e:not(.is-lit) .mp-edge{stroke-dasharray:none;transition:none}
.mp-svg.is-live .mp-e:not(.is-lit) .mp-head{display:none}
.mp-hit{fill:none;stroke:transparent;stroke-width:22px;cursor:pointer;pointer-events:stroke}
.mp-e.is-flow .mp-edge{animation:mp-flow 1.6s linear infinite}
@keyframes mp-flow{to{stroke-dashoffset:-56}}
.mp-n circle{fill:var(--surface);stroke:var(--tone,var(--text-muted));stroke-width:1.2}
.mp-n text{fill:var(--text);font:700 10px/1 var(--font);text-anchor:middle;dominant-baseline:central}
.mp-n{pointer-events:none}
.mp-label{position:absolute;left:0;top:0;padding:3px 10px;border-radius:999px;border:1.5px solid var(--tone,var(--border-strong));background:var(--surface);color:var(--text);
  font:500 14px/1.25 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow)}
.mp-label .katex{font-size:1.02em}
.mp-token{position:absolute;left:0;top:0;z-index:4100;padding:2px 8px;border-radius:999px;border:1.5px solid var(--tone,var(--border-strong));background:var(--surface);color:var(--text);
  font:500 12px/1.2 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow);will-change:transform,opacity}
@media (prefers-reduced-motion:reduce){.mp-e.is-flow .mp-edge{animation:none}.mp-c,.mp-edge{transition:none}}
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
  const gTop = sv('g', null);      // the expanded node: over every line and count, so nothing shows through its content
  svg.append(back, gOpen, gEdges, gLit, gUnit, gKiss, gCount, gTop);
  const html = h('div', { class: 'mp-html' });
  frame.append(svg, html);

  const st = { raf: 0, dead: false, last: 0, frame: 0, fw: 1, fh: 1, force: null, d3: false, t3: 0, shown: -1, backD: '', zOn: false,
    loose: false, mark: { any: false, isOn: () => true, sel: null, ends: new Set(), lit: new Set() } };
  // The camera in 3D is a turntable: spin about the map's own upright axis, and a tilt. No roll, ever.
  const TILT = -0.8;
  const cam = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0, spin: 0, toSpin: 0, v: 0 };
  const byId = new Map();
  let live = [];
  let prevLive = [];
  const unitList = [];
  let P = null;

  // ---------------------------------------------------------------- the tree
  function make(data, parent, index) {
    const N = { id: spec.id(data, parent), data, parent, depth: parent ? parent.depth + 1 : 0, index, kids: null, rel: { x: 0, y: 0, r: 1, x3: 0, y3: 0, z3: 0, r3: 1 }, off: null, fb: null, fd: null, fk: 1, box: null, hull: null, cEl: null, cMade: null, cW: 1, ct: '', co: '', hugF: 1, kidR: 1,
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
    } else {
      const t = st.t3;
      const r = N.rel;
      N.wx = Q.wx + Q.wr * (r.x + (r.x3 - r.x) * t + (N.off ? N.off.dx : 0));
      N.wy = Q.wy + Q.wr * (r.y + (r.y3 - r.y) * t + (N.off ? N.off.dy : 0));
      N.wz = Q.wz + Q.wr * r.z3 * t;
      N.wr = Q.wr * (r.r + (r.r3 - r.r) * t);
    }
    // In the field (let loose, or floating round an expanded node): a body that is moving is where the solver has it;
    // one at rest keeps its distance from its own place, and loses it smoothly on the way home.
    const b = N.fb;
    if (b) { N.wx = b.x; N.wy = b.y; N.wr = b.r / N.hugF; }
    else if (N.fd) { const f = N.fk; N.wx += N.fd.x * f; N.wy += N.fd.y * f; N.wr *= 1 + (N.fd.s - 1) * f; }
  }
  function circleOf(N) {
    const chain = [];
    for (let x = N; x; x = x.parent) chain.push(x);
    for (let i = chain.length - 1; i >= 0; i--) world(chain[i]);
    return { x: N.wx, y: N.wy, z: N.wz, r: N.wr * N.hugF };
  }

  // ---------------------------------------------------------------- the field (./loose.js)
  // One soft-body field at a time, in map units, over the part of the map the frame shows. It serves two things:
  //   Loose: the units in view repel each other and spread over the whole frame.
  //   An expanded node (map.expand): it grows into a rounded bubble that fills most of the frame, with its content in
  //   it; what is related to it floats round its rim, the rest further out and smaller.
  // A body that is moving has N.fb (where the solver has it). At rest it keeps N.fd, its distance from its own packed
  // place, so it still follows its parent. Sent home, N.fk eases that distance to nothing. Parents never move for their
  // children: an open group is only drawn as a faint hull round them (N.hull), so nothing cascades up the tree.
  const TAU = 2 * Math.PI;
  const adj = new Map();
  for (const e of edges) { for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); } }
  const fld = { F: null, nodes: [], at: new Map(), kind: '', dirty: false, now: false, still: false, backT: 0, viewAt: 0, timer: 0 };
  const homing = new Set();       // bodies on their way back to their own places
  const boxes = new Set();        // nodes whose outline is (still) a rounded box
  const openSet = new Set();      // while a node is expanded: the groups that are open whatever their size
  let focus = null;
  const area = () => { const i = insetOf(); return { x0: i.l + 6, y0: i.t + 6, x1: Math.max(i.l + 80, st.fw - i.r - 6), y1: Math.max(i.t + 80, st.fh - i.b - 6) }; };
  const rectPlanes = (x0, y0, x1, y1) => [{ nx: 1, ny: 0, c: x0 }, { nx: -1, ny: 0, c: -x1 }, { nx: 0, ny: 1, c: y0 }, { nx: 0, ny: -1, c: -y1 }];
  const discPlanes = (cx, cy, r, n = 16) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; const nx = -Math.cos(a); const ny = -Math.sin(a); return { nx, ny, c: nx * cx + ny * cy - r }; });
  // A body at rest: its distance from its own place, so that it follows its parent from now on.
  function freeze(N) {
    const b = N.fb;
    if (!b) return;
    N.fb = null; N.fd = null;
    const c = circleOf(N);
    N.fd = { x: b.x - c.x, y: b.y - c.y, s: b.r / c.r };
    N.fk = 1;
  }
  // What the eased distance is worth now becomes the distance itself (before a new easing starts).
  const bake = (N) => { if (N.fd && N.fk !== 1) { const f = N.fk; N.fd.x *= f; N.fd.y *= f; N.fd.s = 1 + (N.fd.s - 1) * f; N.fk = 1; } };
  function sendHome(list, still) {
    for (const N of homing) bake(N);
    for (const N of list) { freeze(N); if (N.fd) homing.add(N); }
    fld.backT = 0;
    if (still) { for (const N of homing) { N.fd = null; N.fk = 1; } homing.clear(); }
  }
  // ---- values travelling in: what the content says arrives along a line (made.tokens: [{ from, el }]) rides that line
  // into the expanded node, once each, a moment after it has opened. Nothing under reduced motion.
  let tok = null;
  function dropTokens() { if (tok && tok.el) tok.el.remove(); tok = null; }
  function tokenTick(now) {
    if (!tok) return false;
    if (focus !== tok.N || stillNow) { dropTokens(); return false; }
    if (fld.F && fld.F.awake) return true;      // the bubble is still making room
    if (!tok.t0) tok.t0 = now + 200;
    const u = (now - tok.t0) / 1150;
    if (u < 0) return true;
    const item = tok.list[tok.i];
    const U = unitFor(item.from);
    const A = U && U.eff;
    const Z = tok.N.eff;
    const good = U && U !== tok.N && U.ok && tok.N.ok && item.el && sdf(A.x, A.y, Z) > A.r * 0.5;
    if (u >= 1 || !good) {
      if (tok.el) { tok.el.remove(); tok.el = null; }
      if (good && tok.made.land) tok.made.land();
      tok.i++; tok.t0 = now + (good ? 350 : 0);
      if (tok.i >= tok.list.length) { tok = null; return false; }
      return true;
    }
    if (!tok.el) { tok.el = h('div', { class: 'mp-token', style: toneOf(tok.N) || '' }, item.el); html.append(tok.el); }
    // The same bowed course the line between the two takes, from the border of the one to the border of the bubble.
    const flip = U.id > tok.N.id;
    const c = flip ? ctrlOf(Z, A, bendOf(tok.N.id, U.id)) : ctrlOf(A, Z, bendOf(U.id, tok.N.id));
    const at = (t) => { const v = 1 - t; return { x: v * v * A.x + 2 * v * t * c.x + t * t * Z.x, y: v * v * A.y + 2 * v * t * c.y + t * t * Z.y }; };
    let lo = 0; let hi = 1;
    for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; const q = at(m); if (sdf(q.x, q.y, Z) > 0) lo = m; else hi = m; }
    const tEnd = lo;
    lo = 0; hi = tEnd;
    for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; const q = at(m); if (sdf(q.x, q.y, A) < 0) lo = m; else hi = m; }
    const p = at(lo + (tEnd - lo) * ease(clamp(u, 0, 1)));
    tok.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`;
    tok.el.style.opacity = Math.min(1, u * 6, (1 - u) * 5).toFixed(2);
    return true;
  }
  function dropContent(N) {
    if (tok && tok.N === N) dropTokens();
    if (N.cMade && typeof N.cMade.destroy === 'function') { try { N.cMade.destroy(); } catch { /* already gone */ } }
    if (N.cEl) N.cEl.remove();
    N.cEl = null; N.cMade = null; N.ct = ''; N.co = '';
  }
  function install(F, nodes, still) {
    if (fld.F) for (const N of fld.nodes) freeze(N);
    fld.F = F; fld.nodes = nodes; fld.at = new Map(nodes.map((N, i) => [N, i]));
    if (still) settle(F);
    for (let i = 0; i < nodes.length; i++) {
      const N = nodes[i];
      if (F.fixed[i]) continue;
      bake(N); homing.delete(N);
      N.fb = { x: F.x[i], y: F.y[i], r: F.r[i] };
    }
    if (F.bx) { const B = F.bx; const N = nodes[B.i]; const r = Math.max(B.hw, B.hh); N.box = { a: B.hw / r, b: B.hh / r, c: B.rr / r }; boxes.add(N); }
    if (still) { for (const N of nodes) freeze(N); }
  }
  // ---- Loose: the units in view, as they are drawn in this frame
  function buildLoose(still) {
    const v = vp.get();
    const k = v.k;
    const a = area();
    const x0 = (a.x0 - v.x) / k; const x1 = (a.x1 - v.x) / k; const y0 = (a.y0 - v.y) / k; const y1 = (a.y1 - v.y) / k;
    const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
    const flatNow = !st.d3;
    const R = Math.min(x1 - x0, y1 - y0) / 2;
    let planes = flatNow ? rectPlanes(x0, y0, x1, y1) : discPlanes(cx, cy, R);
    let room = flatNow ? (x1 - x0) * (y1 - y0) : Math.PI * R * R;
    const inside = (x, y, m) => { for (const p of planes) if (p.nx * x + p.ny * y - p.c < -m) return false; return true; };
    const bodies = [];
    const nodes = [];
    let disc = 0; let moving = 0; let sum = 0;
    for (const N of unitList) {
      if (!N.parent) continue;
      const r = N.wr * N.hugF;
      if (!inside(N.wx, N.wy, 3 * r)) continue;
      const big = r > 0.42 * R;
      const fixed = big || !inside(N.wx, N.wy, 0.3 * r);
      if ((big || !fixed) && !N.fd && !N.fb) N.fd = { x: 0, y: 0, s: 1 };      // seen to: it does not ask for another burst
      bodies.push({ x: N.wx, y: N.wy, r, fixed });
      nodes.push(N);
      if (!fixed) { disc += Math.PI * r * r; moving++; sum += r; }
    }
    if (moving < 2) return false;
    // Too full to fit: the boundary gives, so that nothing has to overlap.
    if (disc > 0.62 * room) { const g = Math.sqrt(disc / (0.62 * room)); planes = planes.map((p) => { const d = p.nx * cx + p.ny * cy - p.c; return { nx: p.nx, ny: p.ny, c: p.nx * cx + p.ny * cy - d * g }; }); room *= g * g; }
    fld.kind = 'loose';
    install(createField({ bodies, planes, unit: sum / moving, px: 1 / k, area: room, charge: true }), nodes, still);
    return true;
  }
  // ---- an expanded node: what is related to it, nearest first
  function relevance(N) {
    const one = [];
    const two = [];
    const seen = new Set([N]);
    for (let q = N.parent; q; q = q.parent) seen.add(q);
    const add = (list, X, cap) => { if (X && X.parent && !seen.has(X) && list.length < cap) { seen.add(X); list.push(X); } };
    for (const K of kidsOf(N)) add(one, K, 18);
    let anchor = N;
    while (anchor && !adj.has(anchor.id)) anchor = anchor.parent;
    if (anchor === N) for (const id of adj.get(N.id)) add(one, byId.get(id), 24);
    else if (N.parent) for (const S of N.parent.kids) add(one, S, 24);
    if (anchor && anchor !== N) for (const id of adj.get(anchor.id)) add(two, byId.get(id), 24);
    else if (anchor) for (const X of [...one]) for (const id of adj.get(X.id) || []) add(two, byId.get(id), 24);
    return { one, two };
  }
  function buildFocus(still) {
    const N = focus;
    const v = vp.get();
    const k = v.k;
    const a = area();
    const W = a.x1 - a.x0;
    const H = a.y1 - a.y0;
    const short = Math.min(W, H);
    const C = { x: ((a.x0 + a.x1) / 2 - v.x) / k, y: ((a.y0 + a.y1) / 2 - v.y) / k };
    const { one, two } = relevance(N);
    const taken = new Set([N, ...one, ...two]);
    openSet.clear();
    for (const X of taken) for (let q = X.parent; q && q.parent; q = q.parent) if (!taken.has(q)) openSet.add(q);
    const others = [];
    (function walk(Q) { for (const K of kidsOf(Q)) { if (taken.has(K)) continue; if (openSet.has(K)) walk(K); else others.push(K); } })(root);
    // Sizes, in pixels: the bubble leaves room for one ring of related circles round it.
    const r1 = clamp(short * 0.045, 14, 30);
    const r2 = r1 * 0.66;
    const r3 = clamp(r1 * 0.3, 4.5, 9);
    const m1 = one.length ? 2 * r1 + 8 : 10;
    let hw = Math.max(40, W / 2 - m1);
    let hh = Math.max(40, H / 2 - m1);
    hw = Math.min(hw, hh * 1.35); hh = Math.min(hh, hw * 1.35);
    let rr = Math.min(hw, hh) * 0.42;
    if (st.d3) { hw = hh = rr = Math.min(hw, hh); if (cam.toPitch < -0.3) { if (st.tiltWas == null) st.tiltWas = cam.toPitch; cam.toPitch = -0.3; } }      // turned in space only a circle looks the same from every side; and it is shown nearly face on
    const shape = { x: 0, y: 0, hw, hh, r: rr };
    const rim = (t, out) => { const cs = Math.cos(t); const sn = Math.sin(t); let lo = 0; let hi = hw + hh + out + 10; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sdf(m * cs, m * sn, shape) < out) lo = m; else hi = m; } return { x: C.x + (hi * cs) / k, y: C.y + (hi * sn) / k }; };
    const c0 = circleOf(N);
    const angled = (list) => list.map((X, i) => { const c = circleOf(X); const dx = c.x - c0.x; const dy = c.y - c0.y; return { X, c, t: Math.hypot(dx, dy) > 1e-7 * R0 ? Math.atan2(dy, dx) : (i / list.length) * TAU - Math.PI / 2 }; });
    const fan = (list, sep) => {
      list.sort((p, q) => p.t - q.t);
      const n = list.length;
      if (n < 2) return list;
      sep = Math.min(sep, (TAU / n) * 0.98);
      for (let it = 0; it < 80; it++) {
        let moved = false;
        for (let i = 0; i < n; i++) { const A = list[i]; const B = list[(i + 1) % n]; const g = B.t - A.t + (i === n - 1 ? TAU : 0); if (g < sep - 1e-6) { const d = (sep - g) / 2; A.t -= d; B.t += d; moved = true; } }
        if (!moved) break;
      }
      return list;
    };
    const bodies = [];
    const nodes = [];
    const far = Math.hypot(st.fw, st.fh) / k;
    const put = (X, c, tx, ty, tr, kh, box) => {
      let x = c.x; let y = c.y;
      const dx = x - C.x; const dy = y - C.y; const d = Math.hypot(dx, dy);
      if (d > far) { x = C.x + (dx / d) * far; y = C.y + (dy / d) * far; }      // from far out of sight: it comes in from just outside the frame
      bodies.push({ x, y, r: box ? Math.max(box.hw, box.hh) : c.r, tx, ty, tr, kh, box });
      nodes.push(X);
    };
    const mean = (hw + hh) / 2;
    const o = N.box || { a: 1, b: 1, c: 1 };
    put(N, c0, C.x, C.y, Math.max(hw, hh) / k, 3, { hw: c0.r * o.a, hh: c0.r * o.b, rr: c0.r * o.c, thw: hw / k, thh: hh / k, trr: rr / k });
    for (const q of fan(angled(one), (2 * r1 + 6) / (mean + r1))) { const p = rim(q.t, r1 + 5); put(q.X, q.c, p.x, p.y, r1 / k, 1); }
    const d2 = (one.length ? 2 * r1 + 6 : 0) + r2 + 6;
    for (const q of fan(angled(two), (2 * r2 + 5) / (mean + d2))) { const p = rim(q.t, d2); put(q.X, q.c, p.x, p.y, r2 / k, 0.45); }
    const d3 = d2 + r2 + 8;
    for (const q of angled(others)) { const big = q.X.depth === 1 ? 2.2 : 1; const p = rim(q.t, d3 + r3 * big); put(q.X, q.c, p.x, p.y, (r3 * big) / k, 0.22); }
    const planes = rectPlanes((2 - v.x) / k, (2 - v.y) / k, (st.fw - 2 - v.x) / k, (st.fh - 2 - v.y) / k);
    // What was floating round the last expanded node and is no part of this picture goes home.
    const keep = new Set(nodes);
    const gone = fld.nodes.filter((X) => !keep.has(X) && (X.fb || X.fd));
    fld.kind = 'focus';
    install(createField({ bodies, planes, unit: r1 / k, px: 1 / k, charge: false }), nodes, still);
    if (gone.length && !st.loose) sendHome(gone, still);
    N.cLayer = null;      // drawn last: on top of the other discs
    if (spec.content) {
      dropContent(N);
      const cw = Math.round(2 * (hw - 0.29 * rr));
      const ch = Math.round(2 * (hh - 0.29 * rr));
      const made = spec.content(N, { w: cw, h: ch });
      if (made) {
        N.cMade = made;
        N.cW = 2 * hw;
        N.cEl = h('div', { class: 'mp-content', 'data-content': N.id, style: `width:${cw}px;max-height:${ch}px;${toneOf(N) || ''}` }, made.el || made);
        // What is inside the bubble is the page's own: buttons, sliders and text work as anywhere, and a drag that
        // starts here does not move the map.
        N.cEl.addEventListener('pointerdown', (e) => e.stopPropagation());
        N.cEl.addEventListener('wheel', (e) => { const el = N.cEl; if (el && el.scrollHeight > el.clientHeight + 1) e.stopPropagation(); }, { passive: true });
        html.append(N.cEl);
        if (made.tokens && made.tokens.length && !reduced()) tok = { N, made, list: made.tokens, i: 0, t0: 0, el: null };
      }
    }
  }
  // The node that fills the frame. null steps out. The station calls this from its own selection.
  function expand(N, { animate = true } = {}) {
    N = N && N.parent ? N : null;
    if (N === focus) return;
    const still = !animate || reduced();
    focus = N;
    if (N) buildFocus(still);
    else {
      openSet.clear();
      if (st.tiltWas != null) { if (st.d3) cam.toPitch = st.tiltWas; st.tiltWas = null; }
      sendHome(fld.nodes.concat([...boxes]), still);
      fld.F = null; fld.nodes = []; fld.at = new Map();
      if (st.loose) { fld.dirty = true; fld.now = true; fld.still = still; }
    }
    if (!st.raf) st.last = 0;
    invalidate();
  }
  // Next or previous at the same depth (on into the neighbouring group at the ends), or out to the parent.
  function beside(N, dir) {
    if (!N.parent) return null;
    const ks = N.parent.kids;
    const i = N.index + dir;
    if (i >= 0 && i < ks.length) return ks[i];
    for (let Q = beside(N.parent, dir); Q; Q = beside(Q, dir)) { const kk = kidsOf(Q); if (kk.length) return dir > 0 ? kk[0] : kk[kk.length - 1]; }
    return null;
  }
  function nav(how) {
    if (!focus) return false;
    const to = how === 'out' ? (focus.parent && focus.parent.parent ? focus.parent : null) : beside(focus, how === 'next' ? 1 : -1);
    if (how !== 'out' && !to) return true;
    if (spec.onNav) spec.onNav(to, how); else expand(to);
    return true;
  }
  function setLoose(on, { animate = true } = {}) {
    on = !!on;
    if (on === st.loose) return;
    st.loose = on;
    if (spec.layout) return;
    const still = !animate || reduced();
    if (on) { fld.dirty = true; fld.now = true; fld.still = still; }
    else if (!focus) {
      const all = [];
      for (const N of byId.values()) if (N.fb || N.fd) all.push(N);
      sendHome(all, still);
      fld.F = null; fld.nodes = []; fld.at = new Map(); fld.dirty = false;
    }
    if (!st.raf) st.last = 0;      // the motion starts now: the first frame is a frame long, not as long as the map sat idle
    invalidate();
  }
  // One frame of the field: the solver, the way home, and boxes easing back into circles.
  function fieldTick(dt, still) {
    let moving = false;
    const F = fld.F;
    if (F && F.awake) {
      if (still) settle(F); else advance(F, dt);
      for (let i = 0; i < fld.nodes.length; i++) { const b = fld.nodes[i].fb; if (b) { b.x = F.x[i]; b.y = F.y[i]; b.r = F.r[i]; } }
      if (F.bx) { const B = F.bx; const N = fld.nodes[B.i]; const r = Math.max(B.hw, B.hh); if (N.box) { N.box.a = B.hw / r; N.box.b = B.hh / r; N.box.c = B.rr / r; } }
      if (!F.awake) for (const N of fld.nodes) freeze(N);
      moving = true;
    }
    if (homing.size) {
      fld.backT += dt / 1000;
      const f = still ? 0 : backFactor(fld.backT);
      for (const N of homing) { if (N.fb || !N.fd) { homing.delete(N); continue; } N.fk = f; if (f === 0) { N.fd = null; N.fk = 1; homing.delete(N); } }
      moving = true;
    }
    if (boxes.size) {
      const g = still ? 1 : 1 - Math.exp(-LOOSE.GROW * dt / 1000);
      for (const N of boxes) {
        if (N === focus) continue;
        const o = N.box;
        o.a += (1 - o.a) * g; o.b += (1 - o.b) * g; o.c += (1 - o.c) * g;
        if (Math.abs(1 - o.a) + Math.abs(1 - o.b) + Math.abs(1 - o.c) < 0.012) { N.box = null; boxes.delete(N); dropContent(N); }
        moving = true;
      }
    }
    return moving;
  }

  // ---------------------------------------------------------------- drawing one node
  const GLIDE = 200;
  const drawn = { k: 1, x: 0, y: 0, ok: false };
  let restTimer = 0;
  const slide = (t) => { if (t !== st.slide) { st.slide = t; svg.style.transform = t; html.style.transform = t; } };
  // st.lazy: the frame that is waiting was asked for only to notice that the picture has come to rest.
  const invalidate = () => { st.lazy = false; if (!st.raf && !st.dead) st.raf = requestAnimationFrame(render); };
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
    const boxed = !!N.box && !N.hull;
    let d = boxed ? boxD(N.sh, w, fh) : spec.layout && spec.layout.outline && !N.hull && !N.fb && !N.fd ? spec.layout.outline(N, P, w, fh) : null;
    if (d == null) d = circleD(N.sx, N.sy, rho, w, fh);
    if (!N.c) { N.c = sv('path', { class: 'mp-c', 'data-n': N.id, style: toneOf(N) || null }); }
    const layer = boxed ? gTop : open ? gOpen : gUnit;
    if (N.cLayer !== layer) { N.cLayer = layer; layer.append(N.c); }
    if (d !== N.cd) { N.cd = d; N.c.setAttribute('d', d); }
    if (N.xcls == null) N.xcls = spec.cls ? ` ${spec.cls(N) || ''}` : '';
    const cls = `mp-c d${N.depth}${N.xcls}${open ? ' is-open' : ''}${open && N.hull ? ' is-hull' : ''}${boxed ? ' is-focus' : ''}${dot ? ' is-dot' : ''}${dim ? ' is-dim' : ''}${sel ? ' is-sel' : ''}${end || (m.any && !dim && !sel) ? ' is-near' : ''}`;
    if (cls !== N.ccls) { N.ccls = cls; N.c.setAttribute('class', cls); }
    const op = N.alpha >= 0.995 ? '' : N.alpha.toFixed(2);
    if (op !== N.cop) { N.cop = op; N.c.style.opacity = op; }
    // ---- the face of a closed node
    // ---- what an expanded node holds: the station's content, scaled with the bubble
    let inner = 0;
    if (N.cEl) {
      const sc = (2 * N.sh.hw) / N.cW;
      inner = clamp((sc - 0.45) / 0.4, 0, 1);
      const t = `translate(${N.sx.toFixed(1)}px,${N.sy.toFixed(1)}px) scale(${sc.toFixed(4)}) translate(-50%,-50%)`;
      if (t !== N.ct) { N.ct = t; N.cEl.style.transform = t; }
      const co = inner >= 0.995 ? '' : inner.toFixed(2);
      if (co !== N.co) { N.co = co; N.cEl.style.opacity = co; N.cEl.style.pointerEvents = inner > 0.8 ? '' : 'none'; }
    }
    const faceA = N.alpha * (1 - ease(N.o)) * (1 - inner);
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
    const wantPill = open && !(focus && N.hull) && rho >= (N.hull ? 60 : 34) && rho < 0.9 * small && N.sy - rho > -30 && !!spec.pill;
    if (wantPill) {
      if (!N.pill) {
        const text = spec.pill(N);
        if (text) { N.pill = h('div', { class: 'mp-pill', 'data-n': N.id, style: toneOf(N) || null }, text); html.append(N.pill); N.pillOn = true; }
      }
      if (N.pill) {
        const s = N.hull ? 0.62 : clamp(rho / 150, 0.6, 1);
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
    const sh = N.sh;
    sh.x = p.x; sh.y = p.y; sh.hw = sh.hh = sh.r = Math.max(rho, 0.5);
    if (N.box) { sh.hw *= N.box.a; sh.hh *= N.box.b; sh.r *= N.box.c; }
    const held = N === focus || !!N.box;      // expanded (or on its way back): its children float round it
    const ext = Math.max(sh.hw, sh.hh) * reach + st.pad;
    let on = p.ok && p.x > -ext && p.x < w + ext && p.y > -ext && p.y < fh + ext;
    // A group whose children have floated off is in sight when its hull is.
    if (!on && p.ok && (held || openSet.has(N))) on = true;
    else if (!on && N.hull) { const q = P(N.hull.x, N.hull.y, N.wz); const e2 = N.hull.r * q.s + st.pad; on = q.ok && q.x > -e2 && q.x < w + e2 && q.y > -e2 && q.y < fh + e2; }
    const Q = N.parent;
    N.eff = Q && Q.parent && Q.o < 1 && Q !== focus && !Q.box ? lerpShape(Q.eff, sh, ease(Q.o), N.effOwn) : sh;
    let want = false;
    if (focus) want = openSet.has(N) && kidsOf(N).length > 0;
    else if (on && rho >= 6) {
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
    if ((N.o > 0 || held) && on) {
      const a = held && N.o <= 0 ? alpha : alpha * (N.o < 1 ? ease(N.o) : 1);
      let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; let any = false;
      for (const K of kidsOf(N)) {
        visit(K, a, w, fh, small);
        const kr = K.hull ? K.hull.r : K.wr * K.hugF * (K.box ? Math.hypot(K.box.a, K.box.b) : 1);
        const kx = K.hull ? K.hull.x : K.wx; const ky = K.hull ? K.hull.y : K.wy;
        if (K.fb || K.fd || K.hull) any = true;
        if (kx - kr < x0) x0 = kx - kr; if (kx + kr > x1) x1 = kx + kr; if (ky - kr < y0) y0 = ky - kr; if (ky + kr > y1) y1 = ky + kr;
      }
      // The children have left their places: the group is drawn as a hull round where they are now.
      if (any && N.o >= 0.5 && !held) {
        const hx = (x0 + x1) / 2; const hy = (y0 + y1) / 2;
        let hr = 0;
        for (const K of N.kids) { const kr = K.hull ? K.hull.r : K.wr * K.hugF; const dd = Math.hypot((K.hull ? K.hull.x : K.wx) - hx, (K.hull ? K.hull.y : K.wy) - hy) + kr; if (dd > hr) hr = dd; }
        hr *= 1.03;
        const H0 = N.hull || (N.hull = { x: N.wx, y: N.wy, r: N.wr * N.hugF });
        const g = stillNow || fresh ? 1 : Math.min(1, dtNow / 120);
        H0.x += (hx - H0.x) * g; H0.y += (hy - H0.y) * g; H0.r += (hr - H0.r) * g;
        const q = P(H0.x, H0.y, N.wz);
        N.sx = q.x; N.sy = q.y; N.rho = H0.r * q.s;
      } else N.hull = null;
    } else if (N.hull && !on) { /* out of sight: the hull is kept, to know when it comes back */ } else N.hull = null;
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
    B.g.style.removeProperty('--f');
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
      if (st.moving && !stillNow) { tu = B.du; tv = B.dv; }
      else if (e >= 1 && (routeAll || B.lit)) {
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
      const round = A.hw === A.r && Z.hw === Z.r;
      const kiss = round && e >= 1 && (!g.ok || gapAZ < 3) ? kissGeom(A, Z, small) : null;
      if (kiss) g = kiss;
      else if (!g.ok) { if (B.layer) { B.g.remove(); B.layer = null; } if (B.count) { B.count.remove(); B.count = null; } continue; }
      const layer = kiss ? gKiss : B.lit ? gLit : gEdges;
      if (B.layer !== layer) { B.layer = layer; layer.append(B.g); }
      shownCount++;
      if (g.d !== B.d || !!kiss !== B.kiss) { B.d = g.d; B.kiss = !!kiss; B.path.setAttribute('d', kiss ? '' : g.d); if (dense || st.moving) { B.hitStale = true; staleHits = !st.moving; } else { B.hitStale = false; B.hit.setAttribute('d', g.d); } }
      else if (B.hitStale && !st.moving && !dense) { B.hitStale = false; B.hit.setAttribute('d', B.d); }
      const len = clamp(4 + 6 * ek, 5, 13) * (B.lit ? 1.25 : 1);
      let hd = '';
      if (kiss) {
        const kl = clamp(small * 0.2, 4, 12) * (B.lit ? 1.3 : 1);
        if (B.fwd.length) hd += headD({ x: kiss.mx + kiss.ux * kl * 0.5, y: kiss.my + kiss.uy * kl * 0.5 }, { x: kiss.mx - kiss.ux, y: kiss.my - kiss.uy }, kl, 0.5);
        if (B.back.length && !B.fwd.length) hd += headD({ x: kiss.mx - kiss.ux * kl * 0.5, y: kiss.my - kiss.uy * kl * 0.5 }, { x: kiss.mx + kiss.ux, y: kiss.my + kiss.uy }, kl, 0.5);
        if (B.back.length && B.fwd.length) hd = `M${(kiss.mx - kiss.ux * kl * 0.6).toFixed(1)} ${(kiss.my - kiss.uy * kl * 0.6).toFixed(1)}L${(kiss.mx - kiss.uy * kl * 0.45).toFixed(1)} ${(kiss.my + kiss.ux * kl * 0.45).toFixed(1)}L${(kiss.mx + kiss.ux * kl * 0.6).toFixed(1)} ${(kiss.my + kiss.uy * kl * 0.6).toFixed(1)}L${(kiss.mx + kiss.uy * kl * 0.45).toFixed(1)} ${(kiss.my - kiss.ux * kl * 0.45).toFixed(1)}Z`;
      } else if (st.moving && !B.lit && !stillNow) hd = B.hd;
      else if ((!crowded || B.lit) && Math.hypot(g.q.x - g.p.x, g.q.y - g.p.y) > 2.2 * len) {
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
      if (fade !== B.fade) { B.fade = fade; if (fade) B.g.style.setProperty('--f', fade); else B.g.style.removeProperty('--f'); }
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
    // The picture is gliding as one layer: nothing to draw until the hand has rested.
    if (st.lazy && st.slide && performance.now() < st.glideUntil) { st.raf = requestAnimationFrame(render); return; }
    st.lazy = false;
    dtNow = clamp(now - (st.last || now), 0, 64);
    st.last = now;
    stillNow = reduced();
    busy = false;
    // The picture has been still for a moment: this frame draws it at full detail again.
    if (st.moving && now >= st.moveUntil) { st.moving = false; svg.classList.remove('is-live'); }
    if (spec.tick && spec.tick(dtNow)) busy = true;
    if ((fld.F && fld.F.awake) || homing.size || boxes.size) { if (fieldTick(dtNow, stillNow)) busy = true; }
    if (cam.v) {
      // Let go while spinning: it coasts and slows down.
      if (stillNow || !st.d3) cam.v = 0;
      else { cam.spin = cam.toSpin = cam.spin + cam.v * dtNow; cam.v *= Math.exp(-dtNow / 300); if (Math.abs(cam.v) < 2e-5) cam.v = 0; busy = true; }
    }
    if (cam.spin !== cam.toSpin || cam.pitch !== cam.toPitch) {
      const s = stillNow ? 9 : dtNow * 0.0026;
      cam.spin = approach(cam.spin, cam.toSpin, s * 1.6);
      cam.pitch = approach(cam.pitch, cam.toPitch, s * 1.8);
      busy = true;
    }
    const t3 = st.d3 ? 1 : 0;
    if (st.t3 !== t3) {
      st.t3 = stillNow ? t3 : approach(st.t3, t3, dtNow / 500);
      if (st.t3 !== t3) busy = true;
      if (st.t3 === t3) { if (focus) buildFocus(false); else if (st.loose) fld.dirty = true; }      // sizes differ flat and in space: make room again
    }
    const v = vp.get();
    st.viewSig = `${v.k},${v.x},${v.y}`;
    // A big picture is drawn with a wide margin, so a pan can slide it for a few frames before it is drawn again.
    st.pad = st.heavy || (!st.d3 && st.t3 === 0) ? GLIDE + 20 : 40;
    drawn.k = v.k; drawn.x = v.x; drawn.y = v.y; drawn.ok = true;
    slide('');
    st.drawnAt = performance.now();
    const w = st.fw;
    const fh = st.fh;
    // The map turns about the middle of the part of the frame the controls leave free.
    const fa = area();
    st.ox = (fa.x0 + fa.x1) / 2; st.oy = (fa.y0 + fa.y1) / 2;
    P = projector({ k: v.k, x: v.x, y: v.y, w, h: fh, spin: cam.spin, pitch: cam.pitch, ox: st.ox, oy: st.oy });
    const small = Math.min(w, fh);
    prevLive = live;
    const pass = () => {
      st.frame++;
      live = [];
      unitList.length = 0;
      topDepth = 0;
      root.stamp = st.frame;
      world(root);
      root.eff = root.sh;
      for (const K of kidsOf(root)) visit(K, 1, w, fh, small);
    };
    pass();
    // Loose: units in view that have not been let loose yet burst apart, once the view has come to rest.
    if (st.loose && !spec.layout && !focus && !homing.size && !(fld.F && fld.F.awake)) {
      if (!fld.dirty) { const a = area(); for (const N of unitList) if (!N.fd && !N.fb && N.parent && N.sx > a.x0 && N.sx < a.x1 && N.sy > a.y0 && N.sy < a.y1) { fld.dirty = true; break; } }
      if (fld.dirty) {
        const wait = fld.now || stillNow ? 0 : 170 - (now - fld.viewAt);
        if (wait > 0) { clearTimeout(fld.timer); fld.timer = setTimeout(invalidate, wait + 5); }
        else {
          const still = fld.still || stillNow;
          fld.dirty = false; fld.now = false; fld.still = false;
          if (buildLoose(still)) { if (still) pass(); else busy = true; }
        }
      }
    }
    for (const N of prevLive) if (N.seen !== st.frame) hide(N);
    const motion = busy;      // things are moving (a line easing its bend afterwards does not count)
    lines(w, fh);
    if (tok && tokenTick(now)) busy = true;
    const bd = spec.layout && spec.layout.backdrop ? spec.layout.backdrop(P, w, fh) : '';
    if (bd !== st.backD) { st.backD = bd; back.setAttribute('d', bd); }
    // In 3D nearer things paint over further ones (sorted out again once the picture rests: re-stacking every face
    // on every frame of a turn costs more than the turn itself).
    if (!P.flat && st.moving && st.zOn && !stillNow) { /* keep the order while it moves */ } else if (!P.flat) {
      const order = live.filter((N) => N.faceOn).sort((a, b) => b.dz - a.dz);
      order.forEach((N, i) => { const z = String(10 + i); if (N.fz !== z) { N.fz = z; N.face.style.zIndex = z; } });
      // The discs too: put them back in the page in depth order, but only when that order has changed.
      const discs = unitList.filter((N) => N.c && !N.box).sort((a, b) => b.dz - a.dz);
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
    if (heavy !== st.heavy) { st.heavy = heavy; svg.style.willChange = html.style.willChange = heavy || st.gliding ? 'transform' : ''; }
    // While the picture moves: faces are their own layers (moved by the compositor, not painted again) and lines keep
    // their bends. A moment after it stops, one more frame draws everything at full detail.
    if ((motion || st.fromView) && !stillNow) {
      if (!st.moving) { st.moving = true; svg.classList.add('is-live'); }
      st.moveUntil = now + 150;
    }
    st.fromView = false;
    if (busy) invalidate();
    else if (st.moving && !st.raf) { invalidate(); st.lazy = true; }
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
    // In 3D a sideways scroll (two fingers on a trackpad) spins the turntable; up and down still zooms.
    onWheel(e) {
      if (!st.d3 || e.ctrlKey || reduced() || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return false;
      cam.v = 0;
      cam.spin = cam.toSpin = cam.toSpin + clamp(e.deltaX, -120, 120) * 0.004;
      st.fromView = true;
      fld.viewAt = performance.now();
      invalidate();
      return true;
    },
    onChange(v) {
      fld.viewAt = performance.now();
      if (spec.onView) spec.onView(v);
      const pending = !!st.raf && !st.lazy;      // a frame was already asked for (a drag, a mark): it must still be drawn
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
      st.lazy = false;
      // The engine's own frame may have drawn this very view a moment ago (same animation frame): once is enough.
      if (st.viewSig === `${v.k},${v.x},${v.y}` && performance.now() - st.drawnAt < 6) { if (busy || pending) invalidate(); return; }
      // Glide: a big flat picture that is only being panned or zoomed a little is moved as one layer (no drawing at
      // all) and drawn properly when it has gone far enough or the hand rests.
      if (drawn.ok && !busy && P && P.flat && st.t3 === 0 && !reduced() && (st.heavy || v.k === drawn.k) && !pending) {
        const sc = v.k / drawn.k;
        const dx = v.x - sc * drawn.x;
        const dy = v.y - sc * drawn.y;
        const far = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + (sc - 1) * st.fw), Math.abs(dy + (sc - 1) * st.fh));
        if (sc > 0.9 && sc < 1.12 && far < GLIDE) {
          if (!st.heavy && !st.gliding) { st.gliding = true; svg.style.willChange = html.style.willChange = 'transform'; }
          slide(`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(4)})`);
          clearTimeout(restTimer);
          restTimer = setTimeout(() => { restTimer = 0; if (st.gliding) { st.gliding = false; if (!st.heavy) svg.style.willChange = html.style.willChange = ''; } if (st.slide) invalidate(); }, 80);
          st.glideUntil = performance.now() + 80;
          st.lazy = true;
          st.raf = requestAnimationFrame(render);
          return;
        }
      }
      st.fromView = true;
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
        if ((N.fb || N.fd) && N.o < 0.5 && N !== focus) {
          // In the field the circle in the hand is a body like the others: it follows the finger and shoves its
          // neighbours. Let loose, it stays where it is dropped; round an expanded node it floats back to its place.
          if (!fld.at.has(N) && st.loose && !focus) buildLoose(false);
          const F = fld.F;
          const i = fld.at.has(N) ? fld.at.get(N) : -1;
          if (F && i >= 0 && !F.fixed[i]) {
            const x0 = N.wx;
            const y0 = N.wy;
            return {
              move(dx, dy) {
                const w1 = P.inv(sx + dx, sy + dy, N.wz);
                if (!F.awake || F.pinI !== i) for (let j = 0; j < fld.nodes.length; j++) { const X = fld.nodes[j]; if (!F.fixed[j] && !X.fb) { const c = circleOf(X); F.x[j] = c.x; F.y[j] = c.y; X.fb = { x: c.x, y: c.y, r: F.r[j] }; } }
                pin(F, i, x0 + w1.x - w0.x, y0 + w1.y - w0.y);
                if (!st.raf) st.last = 0;
                frame.classList.add('is-moving');
                if (spec.onDrag) spec.onDrag(N);
                invalidate();
              },
              end() {
                frame.classList.remove('is-moving');
                if (fld.F === F) { if (F.has[i]) unpin(F); else { F.tx[i] = F.x[i]; F.ty[i] = F.y[i]; unpin(F); } invalidate(); }
                if (spec.onDrop) spec.onDrop(N);
              },
            };
          }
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
        // In 3D a drag on the background works a turntable. Sideways spins the map about its own upright axis,
        // whatever the tilt (the near side follows the hand); up and down only tilts it, from face on to edge on.
        // Two fingers, or a drag with Shift held, still pan.
        const s0 = cam.toSpin;
        const p0 = cam.toPitch;
        let lastT = performance.now();
        let lastS = s0;
        let vel = 0;
        cam.v = 0;
        return {
          move(dx, dy) {
            const now = performance.now();
            cam.spin = cam.toSpin = s0 - dx * 0.006;
            cam.pitch = cam.toPitch = clamp(p0 + dy * 0.006, -TILT_MAX, 0);
            st.fromView = true;      // the picture is moving: lines keep it simple until it rests
            if (now > lastT) { vel = 0.6 * vel + 0.4 * ((cam.spin - lastS) / (now - lastT)); lastT = now; lastS = cam.spin; }
            invalidate();
          },
          end() { if (performance.now() - lastT < 90 && Math.abs(vel) > 2e-4) { cam.v = clamp(vel, -0.012, 0.012); invalidate(); } },
        };
      }
      return null;
    },
    onTap(target, ev) {
      if (!(target instanceof Element)) return;
      const N = nodeAt(target);
      if (N) { if (N !== focus && spec.onTap) spec.onTap(N, ev); return; }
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
        if (best && best !== focus) { if (spec.onTap) spec.onTap(best, ev); return; }
        if (best) return;
      }
      if (nav('out')) return;      // a tap outside the expanded node steps back out
      if (spec.onMiss) spec.onMiss(ev);
    },
  });
  vp.setContent(2 * R0, 2 * R0);
  // 3D: a double click on the background brings the tilt back to where 3D starts.
  const level = () => { if (!st.d3) return; cam.v = 0; cam.toPitch = TILT; invalidate(); };
  const onDbl = (e) => { if (st.d3 && !nodeAt(e.target) && !(e.target instanceof Element && e.target.closest('.mp-content'))) level(); };
  frame.addEventListener('dblclick', onDbl);

  // ---------------------------------------------------------------- flights (the same maths flat and in 3D)
  function flyCircle(c, { rho = null, fill = 0.92, inset = insetOf(), animate = true, keep = null, maxRho = Infinity, maxK = null } = {}) {
    const w = st.fw;
    const fh = st.fh;
    const aw = Math.max(40, w - inset.l - inset.r);
    const ah = Math.max(40, fh - inset.t - inset.b);
    const at = { x: inset.l + aw / 2, y: inset.t + ah / 2 };
    const v0 = vp.get();
    let want = rho != null ? rho : Math.min((fill * Math.min(aw, ah)) / 2, maxRho);
    const view = { k: v0.k, x: v0.x, y: v0.y, w, h: fh, spin: cam.toSpin, pitch: cam.toPitch, ox: st.ox, oy: st.oy };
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

  // Keys while a node is expanded: Escape steps out, the arrows hop to the one beside it.
  const onKey = (e) => {
    if (!focus || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target instanceof Element ? e.target : null;
    if (e.key !== 'Escape' && t && t.closest('input, textarea, select, [role="slider"], .mo, .mom')) return;
    if (e.key === 'Escape') nav('out');
    else if (e.key === 'ArrowRight') nav('next');
    else if (e.key === 'ArrowLeft') nav('prev');
    else return;
    e.preventDefault();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  };
  frame.addEventListener('keydown', onKey);
  // The same keys when the keyboard is not inside the map (focus on the page after a tap), unless another control has them.
  const onDocKey = (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (t && (frame.contains(t) || t.closest('input, textarea, select, button, a, [role="slider"], [role="dialog"], .mo, .mom'))) return;
    onKey(e);
  };
  document.addEventListener('keydown', onDocKey);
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
    set3d(on) {
      st.d3 = !!on;
      vp.setSlack(on ? 4 * Math.max(st.fw, st.fh) : 0);
      cam.v = 0;
      // Leaving 3D the map turns back the short way round and lies flat.
      if (!on) { cam.spin = cam.toSpin = Math.atan2(Math.sin(cam.spin), Math.cos(cam.spin)); cam.toSpin = 0; cam.toPitch = 0; }
      else { cam.toSpin = cam.spin + 0.35; cam.toPitch = focus ? -0.3 : TILT; }
      invalidate();
    },
    level,
    is3d: () => st.d3,
    pose() { const v = vp.get(); return { x: (st.fw / 2 - v.x) / v.k, y: (st.fh / 2 - v.y) / v.k, k: v.k, yaw: cam.toSpin, pitch: cam.toPitch }; },
    setPose(z, o) { if (z.yaw != null && st.d3) { cam.v = 0; cam.spin = cam.toSpin = z.yaw; } vp.set({ k: z.k, x: st.fw / 2 - z.x * z.k, y: st.fh / 2 - z.y * z.k }, o); },
    relayout() {
      size();
      fld.F = null; fld.nodes = []; fld.at = new Map(); homing.clear(); fld.dirty = st.loose;
      for (const N of boxes) dropContent(N);
      boxes.clear();
      for (const N of byId.values()) { N.fb = null; N.fd = null; N.fk = 1; N.box = null; N.hull = null; if (N.kids) place(N); N.o = N.parent ? 0 : 1; N.want = false; N.seen = -1; }
      loadPlaces();
      if (focus) buildFocus(true);
      invalidate();
    },
    resize() { size(); vp.setContent(2 * R0, 2 * R0); if (focus) buildFocus(true); else if (st.loose) fld.dirty = true; invalidate(); },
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
        rehug(N);
      }
      drop(); invalidate();
    },
    setLoose, isLoose: () => st.loose,
    stirring: () => (fld.F && fld.F.awake ? 1 : 0) + homing.size,
    expand, expanded: () => focus, nav,
    field: () => fld.F,
    units: () => unitList.map((N) => ({ N, shape: N.sh })),
    bundles: () => bundleList.filter((B) => B.layer).map((B) => ({ a: B.a, b: B.b, n: B.n, edges: [...B.fwd, ...B.back], lit: B.lit })),
    frameSize: () => ({ w: st.fw, h: st.fh }),
    projector: () => P,
    destroy() {
      st.dead = true;
      clearTimeout(restTimer); clearTimeout(hitTimer); clearTimeout(fld.timer);
      document.removeEventListener('keydown', onDocKey); frame.removeEventListener('keydown', onKey);
      frame.removeEventListener('dblclick', onDbl);
      for (const N of byId.values()) if (N.cEl) dropContent(N);
      if (st.raf) cancelAnimationFrame(st.raf);
      vp.destroy();
      svg.remove();
      html.remove();
      if (typeof off === 'function') off();
    },
  };
}
