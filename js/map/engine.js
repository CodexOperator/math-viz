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
//     frame,                       element that takes the pointers; the engine adds its own <canvas> and a layer of HTML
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
//                                  for the hexagonal packing. It may add d3: { pts: [{ x, y, z, r? }], R }, their places
//                                  in the 3D projection (layers stacked over one another, say); else the same places
//     edgeFloor                    optional: a depth, or a function that gives one. A line that is not lit never ends on anything finer than a node
//                                  of this depth, even when finer nodes are drawn (many items, few lines)
//     layout                       optional: another arrangement altogether: { circle(N) -> { x, y, r, z }, reach,
//                                  outline(N, P, c, w, h) -> path | '', backdrop(P, w, h) -> path }. reach is how far
//                                  outside a node's own circle its children may sit, in radii. circle(N) may also give
//                                  a (0..1: how faint it is drawn, face included) and d (its distance from the reader);
//                                  with order: true the units are painted far ones first and a tap finds the nearest
//                                  (the Turn view: a cloud seen from one side)
//     edgeShown(i)                 optional: false keeps line i off the map unless it is lit
//     floatR(N, ring, px) -> px    optional: how big a node floating round an expanded one is drawn (ring 1: its
//                                  direct neighbours, 2: theirs, 3: the rest; px: the size the engine would give it)
//     grab(N | null, ev)           optional: a press that would otherwise pan (empty map, or a node that does not drag)
//                                  may return { move(dx, dy), end() } to take the one-finger drag itself (a turn by hand)
//     openAt(N)                    the radius in px its children must have before N opens (default 24)
//     pinned(N)                    true to keep N open whatever its size (the station has something open inside it)
//     edgeLabel(indices), labelMax an element to show on a lit line (or bundle of lines), or null; labels are shown while
//                                  at most labelMax lines are lit (default 3)
//     content(N, { w, h })         what an expanded node holds: { el, destroy(), start(), tokens: [{ from, el }], land() }
//                                  (see ./content-view.js), built for the room the bubble has in px; none: it only
//                                  grows. It may be built ahead of the click (a pointer resting on the node) and thrown
//                                  away unused; start() is called once it is on show (players begin then).
//     onNav(N | null, how)         Escape, the arrows or a tap outside asked to open N instead (null: step all the way
//                                  out; how = 'out' | 'next' | 'prev'). The station changes its selection and calls
//                                  map.expand; without onNav the engine expands by itself.
//     onOpen(N)                    the expanded node has finished growing (work that can wait until then goes here)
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
//                                           edges), lines still ending on borders (the solver in ./loose.js). With Loose
//                                           on they stand evenly round the bubble instead. null steps out.
//   map.expanded() -> N | null · map.nav('out' | 'next' | 'prev')   Escape and the arrow keys do the same
//   map.field() · map.stirring()            the solver's state (checks read it); how many things are still moving
//   map.relayout()                          the arrangement changed (layout swapped, frame resized): place things again
//   map.reproject({ animate, dur, done })   the tree itself changed: spec.kids now answers differently (the same items
//                                           sorted into other groups, some gone, some new). The tree is built again;
//                                           every node whose id was on show before travels from where it was drawn to
//                                           its new place (one that was hidden inside a closed group starts from that
//                                           group). Faces are kept by id. Whatever was expanded is closed first.
//                                           Reduced motion, or animate: false: at once. done() is called on arrival.
//   map.projecting()                        is such a journey under way
//   map.forget()                            content built ahead of a click is thrown away (what a node holds changed)
//   map.refresh()                           nodes look different now (a lens changed): rebuild colours and faces
//   map.touch(id)                           the station changed one face's element: the canvas reads it again
//   map.scene() · map.hitAt(x, y)           what is painted right now, as plain data; what is under a point of the
//                                           frame ({ N } | { N, pill } | { B } | null)
//   map.tidy() · map.moved()                forget dragged places · has anything been dragged?
//   map.units() -> [{ N, shape }]           what is drawn as a unit right now (for a station's own overlays)
//   map.bundles() -> [{ a, b, n, edges }]   the lines as drawn right now
//   map.setLoose(on, { animate }) · map.isLoose()   let the children of every group loose (./loose.js): each breathes
//                                           out a little where it is, jiggles and settles, so a family reads as a hive
//                                           with a tinted hull; nothing travels further than about its own size. Off
//                                           eases them back into the packing. Not with a `layout` (those places are
//                                           fixed). animate: false settles at once.
//   map.invalidate() · map.vp · map.destroy()
//
// Drawing. Everything on the map is painted on one canvas (./paint.js): circles, hulls, lines, counts, names and the
// faces of closed nodes. A face is still a real button in the page, unseen, so the keyboard and a screen reader reach
// it; it is read once (./raster.js) into a list of marks the canvas draws, small ones from an atlas of ready pictures.
// What is under the pointer is worked out here (hitAt), not by the page. Real elements on show are few: the content
// of the expanded node, the labels of lit lines, travelling values. Where there is no canvas the faces are shown as
// the elements they are.
//
// One requestAnimationFrame; every write to the page happens in it and only when a value changed; nothing is read back
// from the page while drawing, and while the picture moves the page is not written to at all (buttons join, leave and
// move to their circles when it rests). Faces and children are built when first needed and taken away when out of sight.
import { h, addStyle } from '../core/rich.js';
import { createViewport } from '../mindmap/viewport.js';
import { projector, poseFor, circleD } from './project.js';
import { createPainter } from './paint.js';
import { readFace, drawMarks } from './raster.js';
import { hexPack, hcpPack, hug } from './pack.js';
import { curveGeom, ctrlOf, headPts, ptsD, lerpShape, labelSpot, sdf } from './edges.js';
import { bundleWeight, bendOf } from './bundle.js';
import { routeAround } from './route.js';
import { approach } from './levels.js';
import { LOOSE, createField, advance, settle, pin, unpin, backFactor, breath, hive, mix } from './loose.js';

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
.mp-html{position:absolute;left:0;top:0;width:0;height:0}
.mp-back{fill:color-mix(in srgb,var(--text) 5%,transparent);stroke:var(--text);stroke-opacity:.3;stroke-width:1}
.mp-c{fill:color-mix(in srgb,var(--tone,var(--seam)) 15%,var(--surface));stroke:var(--tone,var(--seam));stroke-width:2}
.mp-c.is-dot{fill:color-mix(in srgb,var(--tone,var(--seam)) 45%,var(--surface));stroke-width:1}
.mp-c.is-open{fill:color-mix(in srgb,var(--tone,var(--seam)) 7%,transparent);stroke-opacity:.6;stroke-width:1.5}
.mp-c.is-near{stroke-width:3}
.mp-c.is-sel{stroke-width:4.5;fill:color-mix(in srgb,var(--tone,var(--seam)) 28%,var(--surface))}
.mp-c.is-open.is-sel{stroke-opacity:1;stroke-width:3;fill:color-mix(in srgb,var(--tone,var(--seam)) 12%,transparent)}
.mp-c.is-hull{fill:none;stroke-opacity:.22;stroke-width:1.2;stroke-dasharray:3 5}
.mp-c.is-hull.is-hive{fill:color-mix(in srgb,var(--tone,var(--seam)) 9%,transparent);stroke-opacity:.42;stroke-width:1.4;stroke-dasharray:none}
.mp-c.is-focus,.mp-c.is-focus.is-hover{fill:color-mix(in srgb,var(--tone,var(--seam)) 6%,var(--surface));stroke-width:3}
.mp-content{position:absolute;left:0;top:0;z-index:4000;transform-origin:0 0;overflow:auto;overscroll-behavior:contain;color:var(--text);cursor:auto;user-select:text;-webkit-user-select:text;touch-action:pan-y;scrollbar-width:thin}
.mp-content.is-warm{visibility:hidden;pointer-events:none}
.mp-c.is-dim{opacity:.28}
.mp-c.is-hover{fill:color-mix(in srgb,var(--tone,var(--seam)) 24%,var(--surface))}
.mp-c.is-open.is-hover{fill:color-mix(in srgb,var(--tone,var(--seam)) 10%,transparent)}
/* A face is drawn on the canvas from what the browser laid out (./raster.js). The element itself stays in the page,
   unseen, where its circle is: it is what the keyboard and a screen reader reach. .is-live: a face the canvas cannot
   draw is shown as it is. */
.mp-face{position:absolute;left:0;top:0;display:grid;place-items:center;align-content:center;margin:0;padding:0;border:0;background:none;color:var(--text);font:inherit;cursor:pointer;
  touch-action:none;transform-origin:0 0;border-radius:50%;-webkit-tap-highlight-color:transparent;opacity:0;pointer-events:none;outline:none}
.mp-face.is-live{opacity:1;pointer-events:auto}
.mp-face.is-live:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.mp-face.is-live.is-dim{filter:opacity(.3)}
.mp-pill{padding:5px 14px;border:2px solid var(--tone,var(--border-strong));background:var(--surface);color:var(--text);font:700 17px/1.1 var(--font-display)}
.mp-edge{stroke:var(--tone,var(--text-muted))}
.mp-n circle{fill:var(--surface);stroke-width:1.2}
.mp-n text{fill:var(--text);font:700 10px/1 var(--font)}
.mp-label{position:absolute;left:0;top:0;padding:3px 10px;border-radius:999px;border:1.5px solid var(--tone,var(--border-strong));background:var(--surface);color:var(--text);
  font:500 14px/1.25 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow)}
.mp-label .katex{font-size:1.02em}
.mp-token{position:absolute;left:0;top:0;z-index:4100;padding:2px 8px;border-radius:999px;border:1.5px solid var(--tone,var(--border-strong));background:var(--surface);color:var(--text);
  font:500 12px/1.2 var(--font);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow);will-change:transform,opacity}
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

  // One canvas under one layer of HTML. The canvas takes every circle, line, count, label and face; the HTML layer
  // holds what must be real: the content of an expanded node, a lit line's label, a travelling value, and the unseen
  // face buttons the keyboard and a screen reader use.
  let skinGen = 1;
  const paint = createPainter(frame, { onStale: () => { skinGen++; for (const N of byId.values()) N.fl = null; invalidate(); } });
  const html = h('div', { class: 'mp-html' });
  frame.append(html);

  const st = { raf: 0, dead: false, last: 0, frame: 0, fw: 1, fh: 1, force: null, d3: false, t3: 0, shown: -1, backD: '',
    loose: false, lz: { on: false, T: 9, base: 0, L: 0, J: 0, busy: false, E: 0, Et: 0 }, hover: null, hoverB: null, focusN: null, ring: false, flow: 0, flowAt: 0, ea: 0.45,
    mark: { any: false, isOn: () => true, sel: null, ends: new Set(), lit: new Set() } };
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
      wx: R0, wy: R0, wz: 0, wr: R0, wR: R0, ox: 0, oy: 0, sx: 0, sy: 0, rho: 0, ps: 1, dz: 0, ok: true, on: false, o: 0, want: false, stamp: -1, seen: -1,
      sh: { x: 0, y: 0, hw: 1, hh: 1, r: 1 }, eff: null, effOwn: { x: 0, y: 0, hw: 1, hh: 1, r: 1 }, alpha: 1,
      // what is drawn: the classes of its circle and what CSS makes of them; its own outline, if the arrangement has one
      shown: false, ccls: '', skin: null, skinGen: 0, outD: null, dim: false, pillS: 0, pillT: null, pb: null,
      // its face: the button (in the page, unseen), and what the canvas draws of it, by state ('f' full, 'b' brief)
      face: null, faceOn: false, fcls: '', ft: '', fop: '', fl: null, fkey: 'f', fsc: 1, fa: 0, fq: false, fhard: null, toneCss: null, xcls: null,
      hz: null, mk2: 0 };
    // Three steady numbers in [0, 1) from its id: how it differs from its neighbours when let loose.
    { let hsh = 2166136261; const key = String(N.id); for (let i = 0; i < key.length; i++) { hsh ^= key.charCodeAt(i); hsh = Math.imul(hsh, 16777619); } const u = (k) => (((Math.imul(hsh ^ (hsh >>> 15), 2246822519 + k * 40503) >>> 8) & 0xffff) / 65536); N.hz = [u(1), u(2), u(3)]; }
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
    const a3 = own ? own.d3 || own : hcpPack(n, { overlap });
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
    if (!Q) { N.wx = R0; N.wy = R0; N.wz = 0; N.wr = N.wR = R0; N.ox = 0; N.oy = 0; return; }
    if (spec.layout) {
      const c = spec.layout.circle(N);
      N.ox = Q.ox + (N.off ? N.off.dx : 0);
      N.oy = Q.oy + (N.off ? N.off.dy : 0);
      N.wx = c.x + N.ox; N.wy = c.y + N.oy; N.wz = c.z || 0; N.wr = N.wR = c.r;
      N.la = c.a == null ? 1 : c.a; N.ld = c.d || 0;
    } else {
      // wR is the room the node has in the packing (its children are placed in it); wr is how big it is drawn.
      const t = st.t3;
      const r = N.rel;
      let fx = r.x + (r.x3 - r.x) * t + (N.off ? N.off.dx : 0);
      let fy = r.y + (r.y3 - r.y) * t + (N.off ? N.off.dy : 0);
      let fz = r.z3 * t;
      let fr = r.r + (r.r3 - r.r) * t;
      let q = 1;
      // Loose (a hive): a little further from the middle of its group, a little smaller, a little off its place.
      const lz = st.lz;
      if (lz.L > 0) { hive(N.depth, N.hz, lz.L, lz.J, lz.T, Math.max(0, overlap), HV); fx = fx * HV.s + HV.jx * fr; fy = fy * HV.s + HV.jy * fr; fz *= HV.s; q = HV.q;
      }
      N.wx = Q.wx + Q.wR * fx;
      N.wy = Q.wy + Q.wR * fy;
      N.wz = Q.wz + Q.wR * fz;
      N.wR = Q.wR * fr;
      N.wr = N.wR * q;
      // Entropy: the groups inside the families leave them and head for one sunflower over the whole map
      // (./loose.js, mix), each in the place its own steady number gives it, so the families end up well mixed.
      const e = lz.E * lz.L;
      if (e > 0 && N.depth === 2) {
        const M = mixCount();
        if (M > 1) {
          mix(N.mk2, M, MX);
          const R = root.wR; const g = e * e * (3 - 2 * e);
          N.wx += (root.wx + R * MX.x - N.wx) * g; N.wy += (root.wy + R * MX.y - N.wy) * g; N.wz += (root.wz + (N.hz[2] - 0.5) * 0.6 * R * t - N.wz) * g;
          const k = Math.min(1, (0.9 * R * MX.r) / (N.wR * Math.max(1, N.hugF)));
          const sc = (1 + (k - 1) * g) * (1 - 0.12 * Math.sin(Math.PI * g));      // half-way, paths cross: a little smaller
          N.wR *= sc; N.wr *= sc;
        }
      }
    }
    // On its way from where it stood before the tree changed (map.reproject) to its place in the new tree.
    const fl = N.fly;
    if (fl && st.rp) {
      const u = clamp((st.rp.t - fl.d) / (1 - RP_LAG), 0, 1);
      const g = u * u * (3 - 2 * u);
      const r1 = N.wr * N.hugF;
      const r0 = fl.self ? fl.r : Math.min(fl.r, r1);
      const k = (r0 + (r1 - r0) * g) / (r1 || 1);
      N.wx = fl.x + (N.wx - fl.x) * g; N.wy = fl.y + (N.wy - fl.y) * g; N.wz = fl.z + (N.wz - fl.z) * g;
      N.wr *= k; N.wR *= k;
    }
    // Floating round an expanded node: a body that is moving is where the solver has it; one at rest keeps its
    // distance from its own place, and loses it smoothly on the way home.
    const b = N.fb;
    if (b) { N.wx = b.x; N.wy = b.y; N.wr = N.wR = b.r / N.hugF; }
    else if (N.fd) { const f = N.fk; const g = 1 + (N.fd.s - 1) * f; N.wx += N.fd.x * f; N.wy += N.fd.y * f; N.wr *= g; N.wR *= g; }
  }
  const RP_LAG = 0.22;      // reproject: each node sets off a little later than the last, by its own steady number
  const HV = { s: 1, q: 1, jx: 0, jy: 0 };
  const MX = { x: 0, y: 0, r: 1 };
  // Every group two levels down, ranked by its steady number: its place in the sunflower. Counted once.
  let mixN = -1;
  function mixCount() {
    if (mixN >= 0) return mixN;
    const all = [];
    for (const K of kidsOf(root)) for (const G of kidsOf(K)) all.push(G);
    all.sort((x, y) => x.hz[1] - y.hz[1] || (x.id < y.id ? -1 : 1)).forEach((G, i) => { G.mk2 = i; });
    mixN = all.length;
    return mixN;
  }
  const hiveOn = () => st.lz.L > 0 && !spec.layout;
  function circleOf(N) {
    const chain = [];
    for (let x = N; x; x = x.parent) chain.push(x);
    for (let i = chain.length - 1; i >= 0; i--) world(chain[i]);
    return { x: N.wx, y: N.wy, z: N.wz, r: N.wr * N.hugF };
  }

  // ---------------------------------------------------------------- the field (./loose.js)
  // One soft-body field at a time, in map units, for an expanded node (map.expand): it grows into a rounded bubble
  // that fills most of the frame, with its content in it; what is related to it floats round its rim, the rest further
  // out and smaller. (Loose needs no field: every circle has a loose place close to its packed one, see world().)
  // A body that is moving has N.fb (where the solver has it). At rest it keeps N.fd, its distance from its own
  // place, so it still follows its parent. Sent home, N.fk eases that distance to nothing. Parents never move for their
  // children: an open group is only drawn as a faint hull round them (N.hull), so nothing cascades up the tree.
  const TAU = 2 * Math.PI;
  const adj = new Map();
  for (const e of edges) { for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); } }
  const fld = { F: null, nodes: [], at: new Map(), backT: 0 };
  const homing = new Set();       // bodies on their way back to their own places
  const boxes = new Set();        // nodes whose outline is (still) a rounded box
  const openSet = new Set();      // while a node is expanded: the groups that are open whatever their size
  let focus = null;
  // What the controls cover is asked of the page at rest and on a resize, never in the frames of a move (it is a layout read).
  let insC = null;
  const area = () => { const i = insC || (insC = insetOf()); return { x0: i.l + 6, y0: i.t + 6, x1: Math.max(i.l + 80, st.fw - i.r - 6), y1: Math.max(i.t + 80, st.fh - i.b - 6) }; };
  const rectPlanes = (x0, y0, x1, y1) => [{ nx: 1, ny: 0, c: x0 }, { nx: -1, ny: 0, c: -x1 }, { nx: 0, ny: 1, c: y0 }, { nx: 0, ny: -1, c: -y1 }];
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
  const killContent = (made, el) => { if (made && typeof made.destroy === 'function') { try { made.destroy(); } catch { /* already gone */ } } if (el) el.remove(); };
  function dropContent(N) {
    if (tok && tok.N === N) dropTokens();
    killContent(N.cMade, N.cEl);
    N.cEl = null; N.cMade = null; N.cGo = false; N.ct = ''; N.co = '';
  }
  // The room an expanded node has: the bubble leaves space for one ring of related circles round it.
  function bubbleRoom(N) {
    const a = area();
    const W = a.x1 - a.x0;
    const H = a.y1 - a.y0;
    const short = Math.min(W, H);
    const { one, two } = relevance(N);
    const r1 = clamp(short * 0.045, 14, 30);
    const m1 = one.length ? 2 * r1 + 8 : 10;
    let hw = Math.max(40, W / 2 - m1);
    let hh = Math.max(40, H / 2 - m1);
    hw = Math.min(hw, hh * 1.35); hh = Math.min(hh, hw * 1.35);
    let rr = Math.min(hw, hh) * 0.42;
    if (st.d3) hw = hh = rr = Math.min(hw, hh);      // turned in space only a circle looks the same from every side
    return { a, W, H, short, one, two, r1, hw, hh, rr, cw: Math.round(2 * (hw - 0.29 * rr)), ch: Math.round(2 * (hh - 0.29 * rr)) };
  }
  function contentEl(N, made, cw, ch) {
    const el = h('div', { class: 'mp-content', 'data-content': N.id, style: `width:${cw}px;max-height:${ch}px;${toneOf(N) || ''}` }, made.el || made);
    // What is inside the bubble is the page's own: buttons, sliders and text work as anywhere, and a drag that
    // starts here does not move the map.
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('wheel', (e) => { if (el.scrollHeight > el.clientHeight + 1) e.stopPropagation(); }, { passive: true });
    return el;
  }
  // ---- ready before the click. What the pointer rests on, what the keyboard is on and the neighbours of what is open
  // have their content built ahead (typeset, laid out, unseen), so opening one starts at once. A few are kept.
  const warm = new Map();
  function warmUp(N) {
    if (st.dead || !paint || !spec.content || !N || !N.parent || N === focus || N.cEl || warm.has(N.id) || (fld.F && fld.F.awake)) return;
    const G = bubbleRoom(N);
    let made = null;
    try { made = spec.content(N, { w: G.cw, h: G.ch }, { warm: true }); } catch { made = null; }
    if (!made) return;
    const el = contentEl(N, made, G.cw, G.ch);
    el.classList.add('is-warm');
    el.style.transform = `translate(${Math.round(st.fw / 2)}px,${Math.round(st.fh / 2)}px) translate(-50%,-50%)`;
    html.append(el);
    warm.set(N.id, { made, el, cw: G.cw, ch: G.ch });
    while (warm.size > 4) { const id = warm.keys().next().value; const W = warm.get(id); warm.delete(id); killContent(W.made, W.el); }
  }
  const dropWarm = () => { for (const W of warm.values()) killContent(W.made, W.el); warm.clear(); };
  // The content is on show: its players may start (a station that builds them lazily gives start()).
  function begin(N) {
    if (!N || !N.cEl) return;
    N.cEl.style.willChange = '';
    if (N.cGo) return;
    N.cGo = true;
    if (N.cMade && typeof N.cMade.start === 'function') { try { N.cMade.start(); } catch { /* the content stays as it is */ } }
    if (spec.onOpen) spec.onOpen(N);
    if (N === focus) idle(() => { if (focus === N) { warmUp(beside(N, 1)); warmUp(beside(N, -1)); } });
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
    const G = bubbleRoom(N);
    const { a, short, one, two, r1, hw, hh, rr } = G;
    const C = { x: ((a.x0 + a.x1) / 2 - v.x) / k, y: ((a.y0 + a.y1) / 2 - v.y) / k };
    const taken = new Set([N, ...one, ...two]);
    openSet.clear();
    for (const X of taken) for (let q = X.parent; q && q.parent; q = q.parent) if (!taken.has(q)) openSet.add(q);
    const others = [];
    (function walk(Q) { for (const K of kidsOf(Q)) { if (taken.has(K)) continue; if (openSet.has(K)) walk(K); else others.push(K); } })(root);
    // Sizes, in pixels.
    const r2 = r1 * 0.66;
    const r3 = clamp(r1 * 0.3, 4.5, 9);
    if (st.d3 && cam.toPitch < -0.3) { if (st.tiltWas == null) st.tiltWas = cam.toPitch; cam.toPitch = -0.3; }      // in space it is shown nearly face on
    const shape = { x: 0, y: 0, hw, hh, r: rr };
    const rim = (t, out) => { const cs = Math.cos(t); const sn = Math.sin(t); let lo = 0; let hi = hw + hh + out + 10; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sdf(m * cs, m * sn, shape) < out) lo = m; else hi = m; } return { x: C.x + (hi * cs) / k, y: C.y + (hi * sn) / k }; };
    const c0 = circleOf(N);
    const angled = (list) => list.map((X, i) => { const c = circleOf(X); const dx = c.x - c0.x; const dy = c.y - c0.y; return { X, c, t: Math.hypot(dx, dy) > 1e-7 * R0 ? Math.atan2(dy, dx) : (i / list.length) * TAU - Math.PI / 2 }; });
    // Loose: the others share the room round the bubble evenly. Equal steps along the rim (by length, so its sides
    // and corners fill alike), turned as a whole so that each stays as near its own direction as it can.
    const even = (list, out) => {
      const n = list.length;
      if (n < 2 || !st.loose) return list;
      list.sort((p, q) => p.t - q.t);
      const M = 180;
      const cum = [0];
      let last = null;
      for (let i = 0; i <= M; i++) { const p = rim(-Math.PI + (i / M) * TAU, out); if (last) cum.push(cum[cum.length - 1] + Math.hypot(p.x - last.x, p.y - last.y)); last = p; }
      const total = cum[M] || 1;
      const sOf = (t) => { let u = ((t + Math.PI) / TAU) % 1; if (u < 0) u += 1; const f = u * M; const i = Math.min(M - 1, Math.floor(f)); return cum[i] + (cum[i + 1] - cum[i]) * (f - i); };
      const tOf = (s) => { s = ((s % total) + total) % total; let lo = 0; let hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } return -Math.PI + ((lo + (s - cum[lo]) / (cum[hi] - cum[lo] || 1)) / M) * TAU; };
      let cs = 0; let sn = 0;
      list.forEach((q, i) => { const d = ((sOf(q.t) - (i * total) / n) / total) * TAU; cs += Math.cos(d); sn += Math.sin(d); });
      const off = (Math.atan2(sn, cs) / TAU) * total;
      list.forEach((q, i) => { q.t = tOf(off + (i * total) / n); });
      return list;
    };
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
    const fr = (X, ring, px) => (spec.floatR ? spec.floatR(X, ring, px) : px);
    for (const q of even(fan(angled(one), (2 * r1 + 6) / (mean + r1)), r1 + 5)) { const p = rim(q.t, r1 + 5); put(q.X, q.c, p.x, p.y, fr(q.X, 1, r1) / k, 1); }
    const d2 = (one.length ? 2 * r1 + 6 : 0) + r2 + 6;
    for (const q of even(fan(angled(two), (2 * r2 + 5) / (mean + d2)), d2)) { const p = rim(q.t, d2); put(q.X, q.c, p.x, p.y, fr(q.X, 2, r2) / k, 0.45); }
    const d3 = d2 + r2 + 8;
    for (const q of even(angled(others), d3 + r3)) { const big = q.X.depth === 1 ? 2.2 : 1; const p = rim(q.t, d3 + r3 * big); put(q.X, q.c, p.x, p.y, fr(q.X, 3, r3 * big) / k, 0.22); }
    const planes = rectPlanes((2 - v.x) / k, (2 - v.y) / k, (st.fw - 2 - v.x) / k, (st.fh - 2 - v.y) / k);
    // What was floating round the last expanded node and is no part of this picture goes home.
    const keep = new Set(nodes);
    const gone = fld.nodes.filter((X) => !keep.has(X) && (X.fb || X.fd));
    install(createField({ bodies, planes, unit: r1 / k, px: 1 / k }), nodes, still);
    if (gone.length) sendHome(gone, still);
    if (spec.content) {
      dropContent(N);
      const { cw, ch } = G;
      // Built ahead while the pointer rested on it: take that. Else build it now, before the first frame of the growth.
      const W = warm.get(N.id);
      if (W) warm.delete(N.id);
      if (W && (W.cw !== cw || W.ch !== ch)) killContent(W.made, W.el);
      const made = W && W.cw === cw && W.ch === ch ? W.made : spec.content(N, { w: cw, h: ch }, { warm: false });
      if (made) {
        N.cMade = made;
        N.cW = 2 * hw;
        N.cEl = W && W.made === made ? W.el : contentEl(N, made, cw, ch);
        N.cEl.classList.remove('is-warm');
        // While the bubble grows the content only changes its transform and its opacity: one layer, moved by the compositor.
        if (!still) N.cEl.style.willChange = 'transform, opacity';
        html.append(N.cEl);
        if (still) begin(N);
        if (made.tokens && made.tokens.length && !reduced()) { dropTokens(); tok = { N, made, list: made.tokens, i: 0, t0: 0, el: null }; }
      }
    }
  }
  // The node that fills the frame. null steps out. The station calls this from its own selection.
  function expand(N, { animate = true } = {}) {
    N = N && N.parent ? N : null;
    if (N === focus) return;
    const still = !animate || reduced();
    if (!still) for (const X of boxes) if (X.cEl) X.cEl.style.willChange = 'transform, opacity';
    if (focus && focus.cEl && !still) focus.cEl.style.willChange = 'transform, opacity';
    focus = N;
    if (N) buildFocus(still);
    else {
      openSet.clear();
      if (st.tiltWas != null) { if (st.d3) cam.toPitch = st.tiltWas; st.tiltWas = null; }
      sendHome(fld.nodes.concat([...boxes]), still);
      fld.F = null; fld.nodes = []; fld.at = new Map();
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
    // Every circle starts from exactly where it is drawn (the breath begins at nothing) and comes to rest close by.
    const lz = st.lz;
    lz.base = lz.L; lz.on = on; lz.T = 0; lz.busy = true;
    if (!animate || reduced()) { lz.T = 9; lz.L = on ? 1 : 0; lz.J = 0; lz.busy = false; }
    if (!st.raf) st.last = 0;      // the motion starts now: the first frame is a frame long, not as long as the map sat idle
    invalidate();
  }
  // Entropy, 0 to 1: how far the smaller circles of a loose map go towards an even, well-mixed spread.
  function setEntropy(v, { animate = true } = {}) {
    v = clamp(Number(v) || 0, 0, 1);
    st.lz.Et = v;
    if (!animate || reduced()) st.lz.E = v;
    if (!st.raf) st.last = 0;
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
      if (!F.awake) { for (const N of fld.nodes) freeze(N); begin(focus); }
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
  // Nothing is written to the page here but the unseen face buttons. Each node that can be seen is put on one of
  // four lists with what the painter needs (its classes as CSS resolved them, where, how big, how faint); paintAll()
  // draws the lists.
  const dOpen = [];       // open groups: outlines and hulls, under the lines
  const dUnit = [];       // closed circles, each with its face
  const dBox = [];        // the expanded node, over everything
  const dPill = [];       // names on open groups
  const pend = [];        // faces waiting to be read back from the page
  let pendAsked = false;
  // st.lazy: the frame that is waiting was asked for only to notice that the picture has come to rest.
  const invalidate = () => { st.lazy = false; if (!st.raf && !st.dead) st.raf = requestAnimationFrame(render); };
  const toneOf = (N) => (N.toneCss == null ? (N.toneCss = (spec.tone && spec.tone(N)) || '') : N.toneCss);
  const keepDepth = spec.keep == null ? 2 : spec.keep;
  const idle = (fn) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 250 }); else setTimeout(() => fn(null), 30); };
  function hide(N) {
    N.shown = false; N.ccls = ''; N.fa = 0; N.pb = null;
    if (N.face) { if (N.faceOn) N.face.remove(); N.faceOn = false; if (N.depth > Math.max(keepDepth, 3)) { N.face = null; N.fcls = ''; N.ft = ''; N.fop = ''; N.fhard = null; } }
    N.on = false;
  }
  function makeFace(N) {
    if (N.face || !spec.face) return N.face;
    N.face = spec.face(N);
    if (N.face) { N.face.classList.add('mp-face'); N.face.dataset.n = N.id; const tone = toneOf(N); if (tone) N.face.setAttribute('style', tone); N.ft = ''; N.fop = ''; N.fcls = ''; N.fhard = null; }
    return N.face;
  }
  // Faces are read back from the page (./raster.js) between frames, a batch at a time: each face in both its states
  // (full and brief), two layouts for the whole batch. After that the buttons in the page are never restyled again.
  function readFaces(deadline) {
    pendAsked = false;
    if (st.dead || !pend.length) return;
    if (document.fonts && document.fonts.status === 'loading') { document.fonts.ready.then(() => { if (!pendAsked) { pendAsked = true; idle(readFaces); } }); return; }
    let any = false;
    while (pend.length) {
      const batch = pend.splice(0, 24).filter((N) => { N.fq = false; return !N.fl && makeFace(N); });
      const lent = batch.filter((N) => !N.faceOn);      // not on show: in the page only to be read
      for (const N of lent) html.append(N.face);
      for (const N of batch) { N.face.style.transform = 'none'; N.ft = ''; N.face.classList.remove('is-brief'); }
      for (const N of batch) N.fl = { f: readFace(N.face), b: undefined };
      for (const N of batch) N.face.classList.add('is-brief');
      for (const N of batch) { N.fl.b = readFace(N.face); if (N.fl.f === null || N.fl.b === null) N.fl.f = N.fl.b = null; }
      for (const N of batch) { N.face.classList.toggle('is-brief', N.fkey === 'b'); N.fcls = ''; }
      for (const N of lent) N.face.remove();
      any = any || batch.length > lent.length;
      if (deadline && !deadline.didTimeout && deadline.timeRemaining() < 4) break;
    }
    if (pend.length) { pendAsked = true; idle(readFaces); }
    if (any) invalidate();
  }
  // In idle time after the map opens: the faces of everything down to the third level are built and read, so a zoom
  // or a change of detail finds them ready.
  function warmFaces() {
    if (st.dead || !paint) return;
    (function walk(N) { if (N.parent && !N.fl && !N.fq) { N.fq = true; pend.push(N); } if (N.depth < 3) for (const K of kidsOf(N)) walk(K); })(root);
    if (pend.length && !pendAsked) { pendAsked = true; idle(readFaces); }
  }
  function draw(N, w, fh, small) {
    const m = st.mark;
    const rho = N.rho;
    const see = N.on && rho >= SEE;
    if (!see) { if (N.shown || N.faceOn) hide(N); return; }
    N.shown = true;
    const open = N.o >= 0.5;
    const dot = !open && rho < DOT;
    const dim = m.any && !m.isOn(N);
    const sel = m.sel === N.id;
    const end = m.ends.has(N.id);
    // ---- the circle
    const boxed = !!N.box && !N.hull;
    N.outD = !boxed && spec.layout && spec.layout.outline && !N.hull && !N.fb && !N.fd ? spec.layout.outline(N, P, w, fh) : null;
    if (N.xcls == null) N.xcls = spec.cls ? ` ${spec.cls(N) || ''}` : '';
    const cls = `mp-c d${N.depth}${N.xcls}${open ? ' is-open' : ''}${open && N.hull ? (hiveOn() && !focus ? ' is-hull is-hive' : ' is-hull') : ''}${boxed ? ' is-focus' : ''}${dot ? ' is-dot' : ''}${dim ? ' is-dim' : ''}${sel ? ' is-sel' : ''}${end || (m.any && !dim && !sel) ? ' is-near' : ''}${N === st.hover ? ' is-hover' : ''}`;
    if (cls !== N.ccls || N.skinGen !== skinGen) { N.ccls = cls; N.skinGen = skinGen; N.skin = paint ? paint.skin(cls, toneOf(N)) : null; }
    N.dim = dim;
    (boxed ? dBox : open ? dOpen : dUnit).push(N);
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
    // ---- the face of a closed node
    const faceA = N.alpha * (1 - ease(N.o)) * (1 - inner);
    const wantFace = !dot && N.o < 1 && faceA > 0.02 && rho < 3 * Math.max(w, fh);
    N.fa = 0;
    if (wantFace) {
      if (makeFace(N)) {
        // While the picture moves the page is left alone: a button that comes or goes has the browser paint all the
        // unseen ones again, every frame of a zoom. It joins (or leaves) when the picture rests.
        if (!N.faceOn && !(paint && st.moving && N !== st.focusN && !(N.fl && N.fl.f === null))) { N.faceOn = true; html.append(N.face); N.ft = ''; }
        const fr = spec.faceR ? spec.faceR(N) : 60;
        const brief = rho < (spec.briefAt ? spec.briefAt(N) : 21);
        N.fkey = brief ? 'b' : 'f';
        N.fsc = Math.min(rho / fr, 80);
        const F = paint ? (N.fl ? N.fl[N.fkey] : undefined) : null;      // undefined: not read yet; null: the element itself is shown
        if (F === undefined && !N.fq) { N.fq = true; pend.push(N); }
        const hard = F === null;
        // Only a face that is shown as an element is restyled; the unseen ones are left alone (no work for the page).
        const fc = `${brief ? 'is-brief ' : ''}${dim ? 'is-dim ' : ''}${sel ? 'is-sel ' : ''}${end ? 'is-end' : ''}`;
        if (hard && fc !== N.fcls) {
          N.fcls = fc;
          N.face.classList.toggle('is-brief', brief); N.face.classList.toggle('is-dim', dim); N.face.classList.toggle('is-sel', sel); N.face.classList.toggle('is-end', end);
        }
        if (hard !== N.fhard) { N.fhard = hard; N.face.classList.toggle('is-live', hard); N.ft = ''; N.fop = ''; if (!hard) N.face.style.opacity = ''; }
        if (F) N.fa = faceA * (dim ? 0.3 : 1);
        // The unseen button is moved to its circle when the picture rests (or at once, when the keyboard is on it).
        if (hard || !st.moving || N === st.focusN) {
          const t = `translate(${N.sx.toFixed(1)}px,${N.sy.toFixed(1)}px) scale(${N.fsc.toFixed(4)}) translate(-50%,-50%)`;
          if (t !== N.ft) { N.ft = t; N.face.style.transform = t; }
        }
        if (hard) { const fo = faceA >= 0.995 ? '' : faceA.toFixed(2); if (fo !== N.fop) { N.fop = fo; N.face.style.opacity = fo; } }
      }
    } else if (N.faceOn && dot && paint) { if (!st.moving) { const t = `translate(${N.sx.toFixed(1)}px,${N.sy.toFixed(1)}px) scale(${Math.min(rho / (spec.faceR ? spec.faceR(N) : 60), 80).toFixed(4)}) translate(-50%,-50%)`; if (t !== N.ft) { N.ft = t; N.face.style.transform = t; } } }
    else if (N.faceOn && !(paint && st.moving)) { N.faceOn = false; N.face.remove(); }      // a dot keeps its unseen button: the keyboard still reaches it, and a zoom does not rebuild the page
    // ---- the name on an open node's outline
    N.pillS = 0;
    if (open && !(N.depth <= 1 && st.lz.E * st.lz.L > 0.35 && hiveOn()) && !(focus && N.hull) && rho >= (N.hull && !(hiveOn() && !focus) ? 60 : 34) && rho < 0.9 * small && N.sy - rho > -30 && !!spec.pill) {
      if (N.pillT == null) N.pillT = String(spec.pill(N) || '');
      if (N.pillT) { N.pillS = N.hull && !(hiveOn() && !focus) ? 0.625 : Math.round(clamp(rho / 150, 0.6, 1) * 16) / 16; dPill.push(N); }
    }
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
    N.sx = p.x; N.sy = p.y; N.rho = rho; N.ps = p.s; N.dz = p.depth; N.ok = p.ok; N.alpha = (N.depth <= 1 && N.o >= 0.5 && st.lz.E > 0 && hiveOn() ? alpha * Math.pow(1 - st.lz.E * st.lz.L, 2) : alpha) * (N.la == null ? 1 : N.la);      // entropy: the families' outlines dissolve as their groups mix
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
    if (!on && p.ok && (held || openSet.has(N) || (st.rp && N.rpOpen))) on = true;
    else if (!on && N.hull) { const q = P(N.hull.x, N.hull.y, N.wz); const e2 = N.hull.r * q.s + st.pad; on = q.ok && q.x > -e2 && q.x < w + e2 && q.y > -e2 && q.y < fh + e2; }
    const Q = N.parent;
    N.eff = Q && Q.parent && Q.o < 1 && Q !== focus && !Q.box ? lerpShape(Q.eff, sh, ease(Q.o), N.effOwn) : sh;
    let want = false;
    if (focus) want = openSet.has(N) && kidsOf(N).length > 0;
    else if (st.rp && N.rpOpen) want = true;      // its children are travelling in: it stays open for them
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
      let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; let any = hiveOn();      // loose: every open group is the hull of its hive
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
  const bMap = new Map();          // key -> bundle record, kept between frames (its bend, its label)
  const cMap = new Map();
  const eMemo = [];
  let bundleList = [];
  const obstacles = [];
  const newBundle = () => ({ key: null, a: null, b: null, lit: false, dim: false, tag: '', fwd: [], back: [], n: 0, kindNow: undefined, kind: undefined, tone: '', col: '', dash: null, colGen: 0,
    g: null, heads: [], show: false, kiss: false, bf: undefined, w: '', wn: 1, cls: '', fadeN: 1, flow: false, cnt: 0, sig: '', label: null, lt: '', labelTried: false, du: 0, dv: 0 });
  const dropLabel = (B) => { if (B.label) { B.label.remove(); B.label = null; } B.labelTried = false; };
  function freeBundle(B) { B.key = null; B.show = false; dropLabel(B); }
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
    return { get d() { return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`; }, kiss: true, mx, my, ux, uy, p, q, k: { x: mx, y: my }, t0: 0, t1: 1, at, ok: true };
  }
  const unitFor = (id) => { let x = byId.get(id); while (x && x.stamp !== st.frame) x = x.parent; return x && x.parent ? x : null; };
  const coarse = (U) => (U.parent && U.parent.parent && U.parent.o < 1 ? U.parent : U);
  const obstacles_n = () => { let c = 0; for (const U of dUnit) if (U.rho >= 4) c++; return c; };
  function lines(w, fh) {
    const m = st.mark;
    for (const B of bMap.values()) { B.n = 0; B.fwd.length = 0; B.back.length = 0; B.kindNow = undefined; }
    cMap.clear();
    const floor = spec.edgeFloor == null ? Infinity : typeof spec.edgeFloor === 'function' ? spec.edgeFloor() : spec.edgeFloor;
    // While a big tree travels to new places (map.reproject) only the lit lines are drawn.
    const quiet = !!st.rp && st.rp.quiet;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const lit = m.lit.has(i);
      if (quiet && !lit) continue;
      if (!lit && spec.edgeShown && !spec.edgeShown(i)) continue;
      let ua = unitFor(e.from);
      let ub = unitFor(e.to);
      if (!lit && floor !== Infinity) { while (ua && ua.depth > floor) ua = ua.parent; while (ub && ub.depth > floor) ub = ub.parent; }
      if (!ua || !ub || ua === ub) continue;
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
      if (!B) { B = newBundle(); B.key = key; B.a = a; B.b = b; B.lit = lit; B.dim = tag === '~D'; B.tag = tag; bMap.set(key, B); }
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
    let flows = 0;
    for (const B of bMap.values()) { if (!B.n) { bMap.delete(B.key); freeBundle(B); } else { bundleList.push(B); if (B.lit) litCount++; } }
    const showCounts = bundleList.length <= 90;
    // Routing costs lines x nodes. Past a budget only the lit lines are routed; the faint ones run straight behind.
    const routeAll = bundleList.length * obstacles_n() <= 6000;
    const crowded = st.shownEdges > 160;
    obstacles.length = 0;
    for (const U of dUnit) if (U.rho >= 4) obstacles.push(U.sh);
    for (const B of bundleList) {
      const a = B.a;
      const b = B.b;
      const A = a.eff;
      const Z = b.eff;
      const far = Math.min(a.rho, b.rho) < SEE && !B.lit;
      const mg = st.pad + 20;
      const out = Math.max(A.x, Z.x) < -mg || Math.min(A.x, Z.x) > w + mg || Math.max(A.y, Z.y) < -mg || Math.min(A.y, Z.y) > fh + mg;
      if (far || out || !a.ok || !b.ok) { B.show = false; dropLabel(B); continue; }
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
      // While the picture moves a line keeps the bend it has; it is routed again when the picture rests.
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
      else if (!g.ok) { B.show = false; dropLabel(B); continue; }
      B.show = true; B.kiss = !!kiss; B.g = g;
      shownCount++;
      const len = clamp(4 + 6 * ek, 5, 13) * (B.lit ? 1.25 : 1);
      const heads = B.heads;
      heads.length = 0;
      if (kiss) {
        const kl = clamp(small * 0.2, 4, 12) * (B.lit ? 1.3 : 1);
        if (B.back.length && B.fwd.length) heads.push([kiss.mx - kiss.ux * kl * 0.6, kiss.my - kiss.uy * kl * 0.6, kiss.mx - kiss.uy * kl * 0.45, kiss.my + kiss.ux * kl * 0.45, kiss.mx + kiss.ux * kl * 0.6, kiss.my + kiss.uy * kl * 0.6, kiss.mx + kiss.uy * kl * 0.45, kiss.my - kiss.ux * kl * 0.45]);
        else if (B.fwd.length) heads.push(headPts({ x: kiss.mx + kiss.ux * kl * 0.5, y: kiss.my + kiss.uy * kl * 0.5 }, { x: kiss.mx - kiss.ux, y: kiss.my - kiss.uy }, kl, 0.5));
        else if (B.back.length) heads.push(headPts({ x: kiss.mx - kiss.ux * kl * 0.5, y: kiss.my - kiss.uy * kl * 0.5 }, { x: kiss.mx + kiss.ux, y: kiss.my + kiss.uy }, kl, 0.5));
      } else if ((!crowded || B.lit) && Math.hypot(g.q.x - g.p.x, g.q.y - g.p.y) > 2.2 * len) {
        if (B.fwd.length) heads.push(headPts(g.q, g.k, len));
        if (B.back.length) heads.push(headPts(g.p, g.k, len));
      }
      const coarseN = inner ? B.n : cMap.get(`${ca.id}~${cb.id}${B.tag}`) || B.n;
      B.wn = (bundleWeight(coarseN) * (1 - e) + bundleWeight(B.n) * e) * ek;
      B.w = B.wn.toFixed(2);
      if (B.kindNow !== B.kind || B.colGen !== skinGen) {
        B.kind = B.kindNow; B.colGen = skinGen;
        const K = B.kind != null ? kinds[B.kind] : null;
        B.tone = K ? K.tone : 'var(--text-muted)';
        B.col = paint ? paint.edgeTone(B.tone) : '';
        B.dash = K && K.dash ? K.dashArr || (K.dashArr = String(K.dash).split(/[\s,]+/).map(Number)) : null;
      }
      B.flow = B.lit && !!B.dash && !stillNow && litCount <= 40;
      if (B.flow) flows++;
      B.cls = `mp-e${B.lit ? ' is-lit' : ''}${B.dim ? ' is-dim' : ''}${B.flow ? ' is-flow' : ''}`;
      B.fadeN = inner && e < 1 ? e : 1;
      const sig = `${B.fwd.join(',')}|${B.back.join(',')}`;
      if (sig !== B.sig) { B.sig = sig; dropLabel(B); }
      // ---- how many lines this one stands for
      B.cnt = B.n > 1 && !kiss && (showCounts || B.lit) && small >= 9 && !B.dim ? B.n : 0;
      // ---- what a lit line says
      const wantLabel = B.lit && litCount <= (spec.labelMax || 3) && !!spec.edgeLabel;
      if (wantLabel) {
        if (!B.label && !B.labelTried) { B.labelTried = true; const el = spec.edgeLabel([...B.fwd, ...B.back]); if (el) { el.classList.add('mp-label'); el.style.setProperty('--tone', B.tone); B.label = el; html.append(el); B.lt = ''; } }
        if (B.label) {
          const ls = clamp(ek, 0.8, 1.2);
          const spot = labelSpot(g, dUnit.map((U) => U.sh), 15 * ls);
          const t = `translate(${spot.x.toFixed(1)}px,${(spot.y + (B.n > 1 ? 20 : 0)).toFixed(1)}px) translate(-50%,-50%) scale(${ls.toFixed(3)})`;
          if (t !== B.lt) { B.lt = t; B.label.style.transform = t; }
        }
      } else if (B.label) dropLabel(B);
    }
    // The more lines there are, the fainter each one is: a fine level may look tangled, but cleanly so.
    st.shownEdges = shownCount;
    st.ea = clamp(5.2 / Math.sqrt(shownCount + 1), 0.2, 0.55);
    st.flow = flows;
  }

  // ---------------------------------------------------------------- one frame: the paint
  // Back to front: the backdrop, open groups, lines, the closed circles with their faces (in 3D the far ones first),
  // the marks where two circles kiss, counts, names, and the expanded node over all of it.
  const order = [];
  const byDepth = (a, b) => b.dz - a.dz;
  const byLd = (a, b) => b.ld - a.ld;
  const bucket = (s) => Math.pow(2, Math.ceil(Math.log2(Math.max(s, 0.05)) * 2) / 2);
  let backSkin = null;
  let backGen = 0;
  function paintAll(now) {
    const g = paint;
    if (!g) return;
    const ctx = g.ctx;
    const w = st.fw;
    const fh = st.fh;
    g.size(w, fh);
    g.begin();
    const shape = (N) => {
      const r = N.rho;
      if (N.outD != null) { g.path(N.outD, N.skin, N.alpha, N.id); return; }
      if (N.box && !N.hull) { g.box(N.sh, N.skin, N.alpha); return; }
      if (N.sx + r < -6 || N.sx - r > w + 6 || N.sy + r < -6 || N.sy - r > fh + 6) return;
      if (r < 2500) g.disc(N.sx, N.sy, r, N.skin, N.alpha); else g.path(circleD(N.sx, N.sy, r, w, fh), N.skin, N.alpha, N.id);      // a huge circle is traced near the frame
    };
    if (st.backD) { if (backGen !== skinGen) { backGen = skinGen; backSkin = g.skin('mp-back', ''); } g.path(st.backD, backSkin, 1, '~back'); }
    for (const N of dOpen) shape(N);
    const flowOff = st.flow ? -(now * 0.035) % 4096 : 0;
    const line = (B) => {
      const q = B.g;
      const al = (B.lit ? 1 : B.dim ? 0.07 : B.kiss ? 0.9 : st.ea) * B.fadeN;
      if (!B.kiss) g.curve(q.p.x, q.p.y, q.k.x, q.k.y, q.q.x, q.q.y, B.col, B.wn * (B.lit ? 3.4 : 2.2), al, B.dash, B.flow ? flowOff : 0);
      for (const pts of B.heads) g.poly(pts, B.col, al);
    };
    for (const B of bundleList) if (B.show && !B.kiss && !B.lit) line(B);
    for (const B of bundleList) if (B.show && !B.kiss && B.lit) line(B);
    let units = dUnit;
    if (!P.flat) { order.length = 0; for (const N of dUnit) order.push(N); order.sort(byDepth); units = order; }
    else if (spec.layout && spec.layout.order) { order.length = 0; for (const N of dUnit) order.push(N); order.sort(byLd); units = order; }
    // Faces: small ones are copied from the atlas; the few big ones are drawn straight from their marks, sharp at any
    // size. Small text is only ever drawn at a few fixed sizes (the atlas's steps): a new size every frame of a zoom
    // would have the browser cut every glyph again. While the picture moves a face keeps the copy it has, stretched;
    // only a few that have none, or one far too coarse, are drawn anew per frame. At rest all are made sharp.
    let redo = st.moving ? 6 : 90;
    let more = false;
    const dpr = g.dpr;
    for (const N of units) {
      shape(N);
      if (!(N.fa > 0)) continue;
      const F = N.fl && N.fl[N.fkey];
      if (!F) continue;
      const r = N.rho + 40;
      if (N.sx + r < 0 || N.sx - r > w || N.sy + r < 0 || N.sy - r > fh) continue;
      const k = N.fsc;
      const dk = k * dpr;
      ctx.globalAlpha = N.fa;
      let spot = null;
      if (Math.max(F.x1 - F.x0, F.y1 - F.y0) * dk <= 360) {
        spot = F.spot && F.spot.stamp === g.atlas.stamp ? F.spot : null;
        const off = !spot || (st.moving ? spot.s < dk * 0.45 || spot.s > dk * 5 : spot.s < dk * 0.99 || spot.s > dk * 1.5);
        if (off && redo > 0) { redo--; spot = g.atlas.get(F, bucket(dk)) || spot; } else if (off) more = true;
        if (spot) g.atlas.blit(ctx, spot, F, N.sx, N.sy, k);
      } else { ctx.save(); ctx.translate(N.sx, N.sy); ctx.scale(k, k); drawMarks(ctx, F); ctx.restore(); g.touch(); }
    }
    for (const B of bundleList) if (B.show && B.kiss) line(B);
    for (const B of bundleList) if (B.show && B.cnt) g.badge(B.g.mx, B.g.my, B.cnt, B.col);
    for (const N of dPill) { const y = N.sy - N.rho; const b = g.pill(N.sx, y, N.pillS, N.pillT, toneOf(N), N.dim ? 0.35 : 1); N.pb = { x: N.sx, y, hw: b.hw, hh: b.hh }; }
    for (const N of dBox) shape(N);
    const fN = st.focusN;
    if (fN && st.ring && fN.shown && fN.faceOn) g.ring(fN.sx, fN.sy, fN.rho);
    return more && !st.moving;      // at rest, with faces still to sharpen: one more frame
  }
  // Lit dashed lines flow: while there are any, the picture is painted again each frame (nothing is worked out again).
  let flowRaf = 0;
  const flowTick = (now) => { flowRaf = 0; if (st.dead || !st.flow || st.raf || reduced()) return; paintAll(now); flowRaf = requestAnimationFrame(flowTick); };

  // What is under a point of the frame: { N, pill?, box? } or { B } or null. The same order the picture is painted in,
  // from the top down.
  function curveNear(q, x, y) {
    // The curve as twelve chords: the distance to the nearest of them.
    let best = Infinity;
    let ax = q.p.x; let ay = q.p.y;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12; const u = 1 - t;
      const bx = u * u * q.p.x + 2 * u * t * q.k.x + t * t * q.q.x; const by = u * u * q.p.y + 2 * u * t * q.k.y + t * t * q.q.y;
      const ex = bx - ax; const ey = by - ay;
      const f = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1);
      const d = Math.hypot(ax + f * ex - x, ay + f * ey - y);
      if (d < best) best = d;
      ax = bx; ay = by;
    }
    return best;
  }
  function hitAt(x, y) {
    for (const N of dBox) if (sdf(x, y, N.sh) <= 0) return { N, box: true };
    for (const N of dPill) if (N.pb && Math.abs(x - N.pb.x) <= N.pb.hw && Math.abs(y - N.pb.y) <= N.pb.hh) return { N, pill: true };
    for (const B of bundleList) if (B.show && B.kiss && Math.hypot(x - B.g.mx, y - B.g.my) <= 11) return { B };
    let best = null;
    const near = P.flat && spec.layout && spec.layout.order;
    for (const N of dUnit) { if (Math.hypot(x - N.sx, y - N.sy) <= N.rho + (N.rho < 8 ? 3 : 0) && (!best || (near ? N.ld < best.ld : P.flat ? N.rho < best.rho : N.dz < best.dz))) best = N; }
    if (best) return { N: best };
    let line = null;
    let ld = 11;
    for (const B of bundleList) {
      if (!B.show || B.kiss) continue;
      const q = B.g;
      if (Math.min(q.p.x, q.k.x, q.q.x) > x + 12 || Math.max(q.p.x, q.k.x, q.q.x) < x - 12 || Math.min(q.p.y, q.k.y, q.q.y) > y + 12 || Math.max(q.p.y, q.k.y, q.q.y) < y - 12) continue;
      const d = curveNear(q, x, y) - (B.lit ? 2 : 0);
      if (d < ld) { ld = d; line = B; }
    }
    if (line) return { B: line };
    for (const N of dOpen) { if (Math.hypot(x - N.sx, y - N.sy) <= N.rho && (!best || N.rho < best.rho)) best = N; }
    return best ? { N: best } : null;
  }
  // From a pointer event: an element that names its node (a face the keyboard reached, the checks' stand-ins), else the point.
  function pick(target, ev) {
    if (target instanceof Element) {
      const el = target.closest('[data-n]');
      if (el && byId.has(el.dataset.n)) return { N: byId.get(el.dataset.n), pill: el.classList.contains('mp-pill') };
      const hb = target.closest('[data-b]');
      if (hb && bMap.has(hb.dataset.b)) return { B: bMap.get(hb.dataset.b) };
      if (target.closest('.mp-content')) return null;
    }
    if (!ev || !Number.isFinite(ev.clientX) || !P) return null;
    const r = frame.getBoundingClientRect();
    return hitAt(ev.clientX - r.left, ev.clientY - r.top);
  }

  // ---------------------------------------------------------------- one frame
  function render(now) {
    st.raf = 0;
    if (st.dead) return;
    now = now || performance.now();
    // Waiting only to see the picture come to rest: nothing to draw until then.
    if (st.lazy && st.moving && now < st.moveUntil) { st.last = now; st.raf = requestAnimationFrame(render); return; }
    st.lazy = false;
    dtNow = clamp(now - (st.last || now), 0, 64);
    st.last = now;
    stillNow = reduced();
    busy = false;
    // The picture has been still for a moment: this frame draws it at full detail again.
    if (st.moving && now >= st.moveUntil) st.moving = false;
    if (spec.tick && spec.tick(dtNow)) busy = true;
    if ((fld.F && fld.F.awake) || homing.size || boxes.size) { if (fieldTick(dtNow, stillNow)) busy = true; }
    // Loose: the breath of the hive, and its jiggle, until it sleeps.
    const lz = st.lz;
    if (lz.busy) {
      lz.T = stillNow ? 9 : lz.T + dtNow / 1000;
      const b = breath(lz.T, lz.on, lz.base);
      lz.L = b.L; lz.J = b.J; lz.busy = b.busy;
      busy = true;
    }
    if (lz.E !== lz.Et) {
      const k = stillNow ? 1 : 1 - Math.exp(-dtNow / 140);
      lz.E += (lz.Et - lz.E) * k;
      if (Math.abs(lz.Et - lz.E) < 0.002) lz.E = lz.Et;
      busy = true;
    }
    if (st.rp) {
      const rp = st.rp;
      rp.t = stillNow ? 1 : Math.min(1, rp.t + dtNow / rp.dur);
      busy = true;
      if (rp.t >= 1) { st.rp = null; for (const N of byId.values()) { N.fly = null; N.rpOpen = false; } if (rp.done) setTimeout(rp.done, 0); }
    }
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
      if (st.t3 === t3 && focus) buildFocus(false);      // sizes differ flat and in space: make room again
    }
    const v = vp.get();
    st.viewSig = `${v.k},${v.x},${v.y}`;
    st.pad = 40;
    st.drawnAt = performance.now();
    const w = st.fw;
    const fh = st.fh;
    // The map turns about the middle of the part of the frame the controls leave free.
    if (!st.moving) insC = null;
    const fa = area();
    st.ox = (fa.x0 + fa.x1) / 2; st.oy = (fa.y0 + fa.y1) / 2;
    P = projector({ k: v.k, x: v.x, y: v.y, w, h: fh, spin: cam.spin, pitch: cam.pitch, ox: st.ox, oy: st.oy });
    const small = Math.min(w, fh);
    prevLive = live;
    st.frame++;
    live = [];
    unitList.length = 0; dOpen.length = 0; dUnit.length = 0; dBox.length = 0; dPill.length = 0;
    topDepth = 0;
    root.stamp = st.frame;
    world(root);
    root.eff = root.sh;
    for (const K of kidsOf(root)) visit(K, 1, w, fh, small);
    for (const N of prevLive) if (N.seen !== st.frame) hide(N);
    const motion = busy;      // things are moving (a line easing its bend afterwards does not count)
    lines(w, fh);
    if (tok && tokenTick(now)) busy = true;
    st.backD = spec.layout && spec.layout.backdrop ? spec.layout.backdrop(P, w, fh) : '';
    if (topDepth !== st.shown) { st.shown = topDepth; if (spec.onShown) spec.onShown(topDepth); }
    if (spec.after) spec.after(P, w, fh);
    // While the picture moves, lines keep their bends and the unseen buttons stay put. A moment after it stops, one
    // more frame routes the lines again and puts every button on its circle.
    if ((motion || st.fromView) && !stillNow) { st.moving = true; st.moveUntil = now + 150; }
    st.fromView = false;
    if (pend.length && !pendAsked) { pendAsked = true; idle(readFaces); }
    if (paintAll(now)) busy = true;
    if (busy) invalidate();
    else if (st.moving && !st.raf) { invalidate(); st.lazy = true; }
    else if (paint && st.flow && !flowRaf && !stillNow) flowRaf = requestAnimationFrame(flowTick);
  }

  // ---------------------------------------------------------------- pointers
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
      invalidate();
      return true;
    },
    onChange(v) {
      if (spec.onView) spec.onView(v);
      const pending = !!st.raf && !st.lazy;      // a frame was already asked for (a drag, a mark): it must still be drawn
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
      st.lazy = false;
      // The engine's own frame may have drawn this very view a moment ago (same animation frame): once is enough.
      if (st.viewSig === `${v.k},${v.x},${v.y}` && performance.now() - st.drawnAt < 6) { if (busy || pending) invalidate(); return; }
      st.fromView = true;
      render(performance.now());
    },
    onGrab(target, ev) {
      if (spec.onGrab) spec.onGrab();
      if (st.cursor) { st.cursor = ''; frame.style.cursor = ''; }
      const hit = pick(target, ev);
      const N = hit && !hit.box ? hit.N : null;
      const can = N && N.parent && (N.o < 0.5 || !!hit.pill) && (!spec.draggable || spec.draggable(N));
      // A press on a circle: its content is built now, while the finger is still down, so the tap opens it at once.
      if (N && N.parent && N.o < 0.5 && N !== focus && paint) setTimeout(() => warmUp(N), 0);
      if (can) {
        const start = N.off ? { ...N.off } : { dx: 0, dy: 0 };
        const sx = N.sx;
        const sy = N.sy;
        const w0 = P.inv(sx, sy, N.wz);
        const unit = spec.layout ? 1 : N.parent.wR * (st.lz.L > 0 ? hive(N.depth, N.hz, st.lz.L, 0, 0, overlap).s : 1);
        const Q = N.parent;
        if ((N.fb || N.fd) && N.o < 0.5 && N !== focus) {
          // Round an expanded node the circle in the hand is a body like the others: it follows the finger, shoves
          // its neighbours, and floats back to its place when dropped.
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
      if (spec.grab) { const g = spec.grab(N, ev); if (g) return g; }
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
      if (target instanceof Element && target.closest('.mp-content')) return;
      const hit = pick(target, ev);
      if (hit && hit.N) { if (hit.N !== focus && spec.onTap) spec.onTap(hit.N, ev); return; }
      if (hit && hit.B) {
        const B = hit.B;
        const list = [...B.fwd, ...B.back];
        if (list.length === 1) { if (spec.onEdge) spec.onEdge(list[0], ev); } else if (spec.onBundle) spec.onBundle(list, B.a, B.b, ev);
        return;
      }
      if (nav('out')) return;      // a tap outside the expanded node steps back out
      if (spec.onMiss) spec.onMiss(ev);
    },
  });
  vp.setContent(2 * R0, 2 * R0);
  // 3D: a double click on the background brings the tilt back to where 3D starts.
  const level = () => { if (!st.d3) return; cam.v = 0; cam.toPitch = TILT; invalidate(); };
  const onDbl = (e) => { if (!st.d3 || (e.target instanceof Element && e.target.closest('.mp-content'))) return; const hit = pick(e.target, e); if (!hit || !hit.N) level(); };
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
  function size() { insC = null; st.fw = frame.clientWidth || 1; st.fh = frame.clientHeight || 1; }
  // ---- a mouse over the picture: what is under it lights up, and its content is got ready for the click
  let hoverT = 0;
  function setHover(hit) {
    const N = hit && hit.N && !hit.box ? hit.N : null;
    const cur = N || (hit && hit.B) ? 'pointer' : '';
    if (cur !== st.cursor) { st.cursor = cur; frame.style.cursor = cur; }
    if (N === st.hover) return;
    st.hover = N;
    clearTimeout(hoverT);
    if (N && N.o < 0.5 && N !== focus) hoverT = setTimeout(() => warmUp(N), 60);
    invalidate();
  }
  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || e.buttons !== 0 || !P) return;
    if (e.target instanceof Element && e.target.closest('.mp-content')) { setHover(null); return; }
    const r = frame.getBoundingClientRect();
    setHover(hitAt(e.clientX - r.left, e.clientY - r.top));
  };
  const onLeave = () => setHover(null);
  frame.addEventListener('pointermove', onMove, { passive: true });
  frame.addEventListener('pointerleave', onLeave);
  // ---- the keyboard on a face: the canvas draws the focus ring, and its content is got ready
  html.addEventListener('focusin', (e) => {
    const el = e.target instanceof Element ? e.target.closest('.mp-face') : null;
    st.focusN = el ? byId.get(el.dataset.n) || null : null;
    let ring = false;
    try { ring = !!el && el.matches(':focus-visible'); } catch { ring = !!el; }
    st.ring = ring;
    if (st.focusN) { const N = st.focusN; idle(() => { if (st.focusN === N) warmUp(N); }); }
    invalidate();
  });
  html.addEventListener('focusout', () => { st.focusN = null; st.ring = false; invalidate(); });
  // The tree changed (the station sorts the same items another way): build it again and let what was on show travel.
  function reproject({ animate = true, dur = 800, done = null } = {}) {
    const still = !animate || reduced() || !P;
    if (focus) expand(null, { animate: false });
    // Where everything stands now, by id: its own circle if it is drawn, else the closed group that stands for it.
    const was = new Map();
    if (!still) {
      for (const N of byId.values()) {
        if (!N.parent) continue;
        let U = N;
        while (U && (U.stamp !== st.frame || !U.on)) U = U.parent;
        if (U && U.parent && U.rho >= SEE) was.set(N.id, { x: U.wx, y: U.wy, z: U.wz, r: U.wr * U.hugF, self: U === N, d: N.hz[0] * RP_LAG });
      }
    }
    // Nothing of the old tree stays in the page; faces are handed on by id below.
    fld.F = null; fld.nodes = []; fld.at = new Map(); homing.clear(); openSet.clear();
    for (const N of boxes) dropContent(N);
    boxes.clear();
    dropWarm(); dropTokens();
    const old = new Map(byId);
    for (const N of old.values()) { if (N.cEl) dropContent(N); if (N.face && N.faceOn) { N.face.remove(); N.faceOn = false; } N.shown = false; N.on = false; N.fq = false; }
    for (const B of bMap.values()) freeBundle(B);
    bMap.clear(); cMap.clear(); eMemo.length = 0; bundleList = []; pend.length = 0;
    live = []; prevLive = []; unitList.length = 0; dOpen.length = 0; dUnit.length = 0; dBox.length = 0; dPill.length = 0;
    st.hover = null; st.focusN = null; st.rp = null; mixN = -1;
    byId.clear(); byId.set(root.id, root);
    root.kids = null;
    (function grow(N, depth) { if (depth >= (spec.eager == null ? 2 : spec.eager)) return; for (const K of kidsOf(N)) grow(K, depth + 1); })(root, 0);
    let flying = 0;
    for (const N of byId.values()) {
      if (!N.parent) continue;
      const O = old.get(N.id);
      if (O && O.face && O.depth === N.depth) { N.face = O.face; N.fl = O.fl; N.fkey = O.fkey; N.toneCss = O.toneCss; }
      const w = was.get(N.id);
      if (w) { N.fly = w; flying++; for (let q = N.parent; q && q.parent && !q.rpOpen; q = q.parent) q.rpOpen = true; }
    }
    for (const O of old.values()) if (O.face && (!byId.has(O.id) || byId.get(O.id).face !== O.face)) O.face.remove();
    if (flying) st.rp = { t: 0, dur: Math.max(120, dur), done, quiet: edges.length > 400 };
    if (!st.raf) st.last = 0;
    invalidate();
    if (!flying && done) setTimeout(done, 0);
  }
  // What is painted right now, as plain data (the checks read it; nothing in the page shows it).
  const scene = () => ({
    circles: [...dOpen, ...dUnit, ...dBox].map((N) => ({ id: N.id, cls: N.ccls, x: N.sx, y: N.sy, r: N.rho, dz: N.dz, alpha: N.alpha,
      d: N.outD != null ? N.outD : N.box && !N.hull ? boxD(N.sh, st.fw, st.fh) : circleD(N.sx, N.sy, N.rho, st.fw, st.fh) })),
    lines: bundleList.filter((B) => B.show).map((B) => ({ key: B.key, cls: B.cls, w: B.w, lit: B.lit, kiss: B.kiss, d: B.kiss ? '' : B.g.d, hit: B.g.d, heads: B.heads.map(ptsD).join(''), count: B.cnt, x: B.g.mx, y: B.g.my })),
    pills: dPill.map((N) => ({ id: N.id, text: N.pillT, x: N.sx, y: N.sy - N.rho, s: N.pillS })),
    back: st.backD, faces: dUnit.filter((N) => N.faceOn).map((N) => ({ id: N.id, dz: N.dz, alpha: N.fa })),
  });
  size();
  loadPlaces();

  const api = {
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
      fld.F = null; fld.nodes = []; fld.at = new Map(); homing.clear();
      for (const N of boxes) dropContent(N);
      boxes.clear();
      dropWarm();
      for (const N of byId.values()) { N.fb = null; N.fd = null; N.fk = 1; N.box = null; N.hull = null; if (N.kids) place(N); N.o = N.parent ? 0 : 1; N.want = false; N.seen = -1; }
      loadPlaces();
      if (focus) buildFocus(true);
      invalidate();
    },
    reproject, projecting: () => !!st.rp,
    forget: dropWarm,
    resize() { size(); dropWarm(); vp.setContent(2 * R0, 2 * R0); if (focus) buildFocus(true); invalidate(); },
    // The station changed what nodes look like (a lens, say): forget every colour and face and build them again.
    // One node's face changed in the page (a picture arrived, a badge was set): read it again.
    touch(id) { const N = byId.get(id); if (N && N.fl) { N.fl = null; invalidate(); } },
    refresh() {
      for (const N of byId.values()) {
        if (N.face) { N.face.remove(); N.face = null; N.faceOn = false; N.fcls = ''; N.ft = ''; N.fop = ''; N.fhard = null; }
        N.ccls = ''; N.fl = null; N.fq = false; N.pillT = null; N.toneCss = null; N.xcls = null;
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
    setLoose, isLoose: () => st.loose, setEntropy, entropy: () => st.lz.Et,
    stirring: () => (fld.F && fld.F.awake ? 1 : 0) + homing.size + (st.lz.busy || st.lz.E !== st.lz.Et ? 1 : 0),
    expand, expanded: () => focus, nav,
    field: () => fld.F,
    units: () => unitList.map((N) => ({ N, shape: N.sh })),
    scene, hitAt,
    bundles: () => bundleList.filter((B) => B.show).map((B) => ({ a: B.a, b: B.b, n: B.n, edges: [...B.fwd, ...B.back], lit: B.lit })),
    frameSize: () => ({ w: st.fw, h: st.fh }),
    projector: () => P,
    destroy() {
      st.dead = true;
      clearTimeout(hoverT); if (flowRaf) cancelAnimationFrame(flowRaf);
      document.removeEventListener('keydown', onDocKey); frame.removeEventListener('keydown', onKey);
      frame.removeEventListener('dblclick', onDbl);
      for (const N of byId.values()) if (N.cEl) dropContent(N);
      dropWarm();
      frame.removeEventListener('pointermove', onMove); frame.removeEventListener('pointerleave', onLeave);
      if (st.raf) cancelAnimationFrame(st.raf);
      vp.destroy();
      if (paint) paint.destroy();
      delete frame.__map;
      html.remove();
      if (typeof off === 'function') off();
    },
  };
  idle(warmFaces);
  frame.__map = api;      // for the checks and the console; nothing in the app reads it
  return api;
}
