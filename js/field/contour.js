// js/field/contour.js — a contour in the complex plane, built from pieces, that a reader can draw and a station can
// integrate along. Pure module: no DOM, no imports, runs in Node. The pointer-and-popover editor that goes with it is
// js/field/contour-editor.js (re-exported at the bottom as createContourEditor, loaded only in a browser).
//
// ----- THE CONTRACT -------------------------------------------------------------------------------------------------
//
//   import { createContour, decodeContour, circleContour } from '../field/contour.js';
//   const c = createContour();                    // empty; or createContour(json) / decodeContour(string)
//
// A contour is a chain of pieces. Each piece starts where the one before it ended, so the chain is always connected.
// Complex numbers are plain { re, im } objects everywhere.
//
//   Pieces (kind)
//     'line'     a straight piece from a to b
//     'bend'     a quadratic curve from a to b that passes through a draggable point m at its middle (u = 1/2)
//     'arc'      a circular arc from a to b. bulge = tan(sweep / 4), sweep > 0 counter-clockwise. bulge 1 is a
//                semicircle, bulge 0 a straight line. Its handle is the middle point of the arc.
//     'circle'   a full circle through the current point, about a centre c; dir +1 counter-clockwise, -1 clockwise.
//                It ends where it started, so the chain carries on from the same point.
//
//   Building and editing (each returns true when it changed something, and bumps c.version)
//     c.setStart(z)                    the first point (only while there are no pieces)
//     c.add(kind, to, opts)            append a piece. line: to. bend: to, opts.m. arc: to, opts.bulge (default 1).
//                                      circle: `to` is the centre, opts.dir (default +1). Refused when closed.
//     c.close()                        join the end to the start by moving the end vertex onto the start vertex (what
//                                      a snap does). Needs two pieces that are not circles (c.closable).
//     c.close({ line: true })          join the end to the start with a new straight piece instead
//     c.removeLast()  c.remove(i)      undo the last piece; remove piece i and join its neighbours
//     c.movePoint(j, z)                move vertex j (every piece that touches it follows)
//     c.setHandle(i, z)                move the handle of piece i: the middle of a bend or arc, the centre of a circle
//     c.setPiece(i, { bulge, dir, m, c })   set a piece's numbers directly
//     c.translate(d)  c.reverse()  c.clear()  c.load(json)
//
//   Reading
//     c.version                        a counter that goes up on every change (use it as a cache key)
//     c.count                          the number of pieces;  c.empty  no start point yet
//     c.closed                         true when the chain ends at its start point (a lone circle is closed)
//     c.closable                       true when close() (the snap) would work
//     c.pts                            the vertices [{ re, im }]  (read only; edit with movePoint)
//     c.startIndex, c.endIndex         the vertex numbers of the two ends;  c.start(), c.end()  their positions
//     c.piece(i)                       the geometry of piece i:
//                                        { kind, i0, i1, a, b, len, z(u), dz(u), lenAt(u), uAt(s), handle,
//                                          centre, radius, sweep, bulge, dir, a0 }     u runs from 0 to 1
//                                      z(u) is the point, dz(u) = dz/du (not unit length), lenAt(u) the arc length
//                                      from the start of the piece, uAt(s) its inverse.
//     c.length()                       total arc length
//     c.at(t)                          the point a fraction t (0..1) of the way along, by arc length:
//                                        { re, im, tx, ty, piece, u, t }   (tx, ty) is the unit tangent
//     c.points(n)                      n samples equally spaced by arc length, each like at(t). A closed contour gives
//                                      n points (t = k/n); an open one gives n + 1 (t = k/n, both ends included).
//     c.polyline(perPiece = 48)        vertices of a fine polygon along the contour (a line piece gives 1 step)
//     c.winding(p)                     how many times a closed contour goes counter-clockwise around p (0 if open)
//     c.inside(p)                      winding(p) !== 0
//     c.centroid()  c.bbox()           the mean of the polyline; { x0, y0, x1, y1 }
//
//   Saving
//     c.toJSON()                       { v: 1, start: [x, y], segs: [['L', x, y], ['Q', mx, my, x, y],
//                                        ['A', bulge, x, y], ['O', cx, cy, dir]], closed }
//     c.encode()                       the same as a URL-safe string (only A-Z a-z 0-9 - . _ ~), four decimals:
//                                        'M0~0_L1~0_Q0.5~0.6~1~1_A1~0~1_O0~2~1_Z'    (Z: closed)
//     decodeContour(str)               a contour from that string (null if it does not parse)
//     createContour(json)              a contour from toJSON()
//     circleContour(centre, r, dir)    a ready-made full circle, starting at centre + r
//
// --------------------------------------------------------------------------------------------------------------------

const TAU = 2 * Math.PI;
const P = (re, im) => ({ re, im });
const dist = (a, b) => Math.hypot(a.re - b.re, a.im - b.im);
const okNum = (x) => typeof x === 'number' && Number.isFinite(x);
const okPt = (z) => !!z && okNum(z.re) && okNum(z.im);

// Gauss-Legendre, 4 points on [0, 1] (used here for the length of a bend, and by js/field/integral.js)
export const GL4 = Object.freeze({
  x: [0.06943184420297371, 0.33000947820757187, 0.6699905217924281, 0.9305681557970262],
  w: [0.17392742256872692, 0.32607257743127305, 0.32607257743127305, 0.17392742256872692],
});

function lineGeom(a, b) {
  const d = P(b.re - a.re, b.im - a.im);
  const len = Math.hypot(d.re, d.im);
  return {
    len,
    z: (u) => P(a.re + d.re * u, a.im + d.im * u),
    dz: () => d,
    lenAt: (u) => len * u,
    uAt: (s) => (len > 0 ? s / len : 0),
    handle: null,
  };
}

function bendGeom(a, b, m) {
  // the control point of the quadratic that passes through m at u = 1/2
  const c = P(2 * m.re - (a.re + b.re) / 2, 2 * m.im - (a.im + b.im) / 2);
  const z = (u) => {
    const v = 1 - u;
    return P(v * v * a.re + 2 * u * v * c.re + u * u * b.re, v * v * a.im + 2 * u * v * c.im + u * u * b.im);
  };
  const dz = (u) => P(2 * (1 - u) * (c.re - a.re) + 2 * u * (b.re - c.re), 2 * (1 - u) * (c.im - a.im) + 2 * u * (b.im - c.im));
  const N = 32;
  const table = new Float64Array(N + 1);
  for (let k = 0; k < N; k++) {
    let s = 0;
    for (let q = 0; q < 4; q++) { const d = dz((k + GL4.x[q]) / N); s += GL4.w[q] * Math.hypot(d.re, d.im); }
    table[k + 1] = table[k] + s / N;
  }
  const len = table[N];
  const lenAt = (u) => {
    const x = Math.min(1, Math.max(0, u)) * N;
    const k = Math.min(N - 1, Math.floor(x));
    return table[k] + (table[k + 1] - table[k]) * (x - k);
  };
  const uAt = (s) => {
    if (!(len > 0)) return 0;
    const t = Math.min(len, Math.max(0, s));
    let lo = 0;
    let hi = N;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid] <= t) lo = mid; else hi = mid; }
    const span = table[lo + 1] - table[lo];
    return (lo + (span > 0 ? (t - table[lo]) / span : 0)) / N;
  };
  return { len, z, dz, lenAt, uAt, handle: m, control: c };
}

function arcGeom(a, b, bulge) {
  const d = P(b.re - a.re, b.im - a.im);
  const L = Math.hypot(d.re, d.im);
  if (!(L > 0) || Math.abs(bulge) < 1e-9) {
    const g = lineGeom(a, b);
    g.handle = P((a.re + b.re) / 2, (a.im + b.im) / 2);
    g.sweep = 0;
    g.radius = Infinity;
    g.centre = null;
    return g;
  }
  const sweep = 4 * Math.atan(bulge);
  const k = (1 - bulge * bulge) / (4 * bulge);          // the centre sits k * L to the left of the middle of the chord
  const centre = P((a.re + b.re) / 2 - d.im * k, (a.im + b.im) / 2 + d.re * k);
  const radius = L * (1 + bulge * bulge) / (4 * Math.abs(bulge));
  const a0 = Math.atan2(a.im - centre.im, a.re - centre.re);
  const len = radius * Math.abs(sweep);
  const z = (u) => P(centre.re + radius * Math.cos(a0 + sweep * u), centre.im + radius * Math.sin(a0 + sweep * u));
  return {
    len, z,
    dz: (u) => P(-sweep * radius * Math.sin(a0 + sweep * u), sweep * radius * Math.cos(a0 + sweep * u)),
    lenAt: (u) => len * u,
    uAt: (s) => (len > 0 ? s / len : 0),
    handle: z(0.5), centre, radius, sweep, a0,
  };
}

function circleGeom(a, c, dir) {
  const radius = dist(a, c);
  const a0 = Math.atan2(a.im - c.im, a.re - c.re);
  const sweep = dir * TAU;
  const len = radius * TAU;
  return {
    len,
    z: (u) => P(c.re + radius * Math.cos(a0 + sweep * u), c.im + radius * Math.sin(a0 + sweep * u)),
    dz: (u) => P(-sweep * radius * Math.sin(a0 + sweep * u), sweep * radius * Math.cos(a0 + sweep * u)),
    lenAt: (u) => len * u,
    uAt: (s) => (len > 0 ? s / len : 0),
    handle: c, centre: c, radius, sweep, a0,
  };
}

/** The bulge of the arc from a to b that passes through p (p is taken as the arc's middle point). */
export function bulgeThrough(a, b, p) {
  const d = P(b.re - a.re, b.im - a.im);
  const L = Math.hypot(d.re, d.im);
  if (!(L > 0)) return 1;
  // signed distance of p to the right of a -> b, over half the chord
  const s = ((p.re - (a.re + b.re) / 2) * d.im - (p.im - (a.im + b.im) / 2) * d.re) / L;
  return Math.max(-40, Math.min(40, 2 * s / L));
}

const round4 = (x) => { const r = Number(x.toFixed(4)); return Object.is(r, -0) ? 0 : r; };

export function createContour(json) {
  let pts = [];          // vertices
  let segs = [];         // { kind, i0, i1, m?, bulge?, c?, dir? }
  let version = 0;
  let geomCache = null;  // per version: the geometry of every piece, and the running lengths

  const touch = () => { version += 1; geomCache = null; return true; };
  const startIndex = () => (segs.length ? segs[0].i0 : 0);
  const endIndex = () => (segs.length ? segs[segs.length - 1].i1 : 0);
  const isClosed = () => segs.length > 0 && endIndex() === startIndex();
  const openPieces = () => segs.filter((s) => s.kind !== 'circle').length;

  function geomOf(s) {
    const a = pts[s.i0];
    const b = pts[s.i1];
    let g;
    if (s.kind === 'bend') g = bendGeom(a, b, s.m);
    else if (s.kind === 'arc') g = arcGeom(a, b, s.bulge);
    else if (s.kind === 'circle') g = circleGeom(a, s.c, s.dir);
    else g = lineGeom(a, b);
    return Object.assign(g, { kind: s.kind, i0: s.i0, i1: s.i1, a, b, bulge: s.bulge, dir: s.dir });
  }
  function geoms() {
    if (geomCache) return geomCache;
    const list = segs.map(geomOf);
    const cum = [0];
    for (const g of list) cum.push(cum[cum.length - 1] + g.len);
    geomCache = { list, cum, total: cum[cum.length - 1] };
    return geomCache;
  }

  function at(t) {
    const { list, cum, total } = geoms();
    if (!list.length) {
      const p = pts[0] || P(0, 0);
      return { re: p.re, im: p.im, tx: 1, ty: 0, piece: -1, u: 0, t: 0 };
    }
    const tt = Math.min(1, Math.max(0, t));
    const s = tt * total;
    let i = 0;
    while (i < list.length - 1 && s > cum[i + 1]) i += 1;
    // step over pieces of no length
    while (i < list.length - 1 && !(list[i].len > 0)) i += 1;
    const g = list[i];
    const u = Math.min(1, Math.max(0, g.uAt(s - cum[i])));
    const p = g.z(u);
    let d = g.dz(u);
    let n = Math.hypot(d.re, d.im);
    if (!(n > 0)) { d = g.dz(u < 0.5 ? u + 1e-3 : u - 1e-3); n = Math.hypot(d.re, d.im) || 1; }
    return { re: p.re, im: p.im, tx: d.re / n, ty: d.im / n, piece: i, u, t: tt };
  }

  function polyline(perPiece = 48) {
    const { list } = geoms();
    const out = [];
    if (!list.length) return pts.length ? [P(pts[0].re, pts[0].im)] : out;
    out.push(P(list[0].a.re, list[0].a.im));
    for (const g of list) {
      const n = g.kind === 'line' ? 1 : perPiece;
      for (let k = 1; k <= n; k++) out.push(g.z(k / n));
    }
    return out;
  }

  function winding(p) {
    if (!isClosed()) return 0;
    const poly = polyline(96);
    let total = 0;
    let prev = Math.atan2(poly[0].im - p.im, poly[0].re - p.re);
    for (let k = 1; k < poly.length; k++) {
      const a = Math.atan2(poly[k].im - p.im, poly[k].re - p.re);
      let d = a - prev;
      if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
      total += d;
      prev = a;
    }
    return Math.round(total / TAU);
  }

  // Drop vertices no piece uses and renumber.
  function compact() {
    const used = new Set();
    for (const s of segs) { used.add(s.i0); used.add(s.i1); }
    if (!segs.length) { pts = pts.length ? [pts[0]] : []; return; }
    const map = new Map();
    const next = [];
    pts.forEach((p, i) => { if (used.has(i)) { map.set(i, next.length); next.push(p); } });
    pts = next;
    for (const s of segs) { s.i0 = map.get(s.i0); s.i1 = map.get(s.i1); }
  }

  function load(j) {
    pts = [];
    segs = [];
    if (j && Array.isArray(j.start) && okNum(j.start[0]) && okNum(j.start[1])) {
      pts.push(P(j.start[0], j.start[1]));
      const list = Array.isArray(j.segs) ? j.segs : [];
      let cur = 0;
      list.forEach((s, idx) => {
        if (!Array.isArray(s) || !s.slice(1).every(okNum)) return;
        const last = idx === list.length - 1 && j.closed;
        const push = (x, y) => { if (last) return 0; pts.push(P(x, y)); return pts.length - 1; };
        if (s[0] === 'L' && s.length >= 3) { const i1 = push(s[1], s[2]); segs.push({ kind: 'line', i0: cur, i1 }); cur = i1; } else if (s[0] === 'Q' && s.length >= 5) { const i1 = push(s[3], s[4]); segs.push({ kind: 'bend', i0: cur, i1, m: P(s[1], s[2]) }); cur = i1; } else if (s[0] === 'A' && s.length >= 4) { const i1 = push(s[2], s[3]); segs.push({ kind: 'arc', i0: cur, i1, bulge: s[1] }); cur = i1; } else if (s[0] === 'O' && s.length >= 3) segs.push({ kind: 'circle', i0: cur, i1: cur, c: P(s[1], s[2]), dir: s[3] < 0 ? -1 : 1 });
      });
      segs = segs.filter((s) => s.kind === 'circle' || s.i0 !== s.i1);
      compact();
    }
    return touch();
  }

  const api = {
    get version() { return version; },
    get count() { return segs.length; },
    get empty() { return pts.length === 0; },
    get closed() { return isClosed(); },
    get closable() { return !isClosed() && openPieces() >= 2; },
    get pts() { return pts; },
    get startIndex() { return startIndex(); },
    get endIndex() { return endIndex(); },
    start: () => pts[startIndex()] || null,
    end: () => pts[endIndex()] || null,
    kindOf: (i) => (segs[i] ? segs[i].kind : null),

    setStart(z) {
      if (segs.length || !okPt(z)) return false;
      pts = [P(z.re, z.im)];
      return touch();
    },
    add(kind, to, opts = {}) {
      if (!pts.length || isClosed() || !okPt(to)) return false;
      const i0 = endIndex();
      const a = pts[i0];
      if (kind === 'circle') {
        segs.push({ kind, i0, i1: i0, c: P(to.re, to.im), dir: opts.dir < 0 ? -1 : 1 });
        return touch();
      }
      pts.push(P(to.re, to.im));
      const i1 = pts.length - 1;
      if (kind === 'bend') {
        // by default the curve leans a fifth of its length to the left
        const m = okPt(opts.m) ? P(opts.m.re, opts.m.im) : P((a.re + to.re) / 2 - (to.im - a.im) * 0.2, (a.im + to.im) / 2 + (to.re - a.re) * 0.2);
        segs.push({ kind, i0, i1, m, auto: !okPt(opts.m) });
      } else if (kind === 'arc') segs.push({ kind, i0, i1, bulge: okNum(opts.bulge) ? opts.bulge : 1 });
      else segs.push({ kind: 'line', i0, i1 });
      return touch();
    },
    close(opts = {}) {
      if (isClosed() || !segs.length) return false;
      const s0 = startIndex();
      const gone = endIndex();
      if (opts.line) {
        // join with a straight piece (unless the end already sits on the start)
        if (dist(pts[gone], pts[s0]) > 1e-12 || openPieces() < 2) { segs.push({ kind: 'line', i0: gone, i1: s0 }); return touch(); }
      }
      if (openPieces() < 2) return false;
      for (const s of segs) { if (s.i0 === gone) s.i0 = s0; if (s.i1 === gone) s.i1 = s0; }
      for (const s of segs) {
        if (s.kind === 'bend' && s.auto) { const a = pts[s.i0]; const b = pts[s.i1]; s.m = P((a.re + b.re) / 2 - (b.im - a.im) * 0.2, (a.im + b.im) / 2 + (b.re - a.re) * 0.2); }
      }
      compact();
      return touch();
    },
    removeLast() {
      if (!segs.length) { if (!pts.length) return false; pts = []; return touch(); }
      segs.pop();
      compact();
      return touch();
    },
    remove(i) {
      const s = segs[i];
      if (!s) return false;
      if (i === segs.length - 1) return api.removeLast();
      segs.splice(i, 1);
      if (s.kind !== 'circle') {
        // the pieces after it now start where it started
        for (const q of segs) { if (q.i0 === s.i1) q.i0 = s.i0; if (q.i1 === s.i1) q.i1 = s.i0; }
        segs = segs.filter((q) => q.kind === 'circle' || q.i0 !== q.i1);
      }
      compact();
      return touch();
    },
    movePoint(j, z) {
      if (!pts[j] || !okPt(z)) return false;
      pts[j] = P(z.re, z.im);
      // a bend the reader has not shaped keeps leaning the same way as its ends move
      for (const s of segs) {
        if (s.kind === 'bend' && s.auto && (s.i0 === j || s.i1 === j)) {
          const a = pts[s.i0];
          const b = pts[s.i1];
          s.m = P((a.re + b.re) / 2 - (b.im - a.im) * 0.2, (a.im + b.im) / 2 + (b.re - a.re) * 0.2);
        }
      }
      return touch();
    },
    setHandle(i, z) {
      const s = segs[i];
      if (!s || !okPt(z)) return false;
      if (s.kind === 'bend') { s.m = P(z.re, z.im); s.auto = false; } else if (s.kind === 'arc') s.bulge = bulgeThrough(pts[s.i0], pts[s.i1], z);
      else if (s.kind === 'circle') {
        if (segs.length === 1) {
          // a lone circle moves as a whole
          const d = P(z.re - s.c.re, z.im - s.c.im);
          pts[s.i0] = P(pts[s.i0].re + d.re, pts[s.i0].im + d.im);
        }
        s.c = P(z.re, z.im);
      } else return false;
      return touch();
    },
    setPiece(i, v) {
      const s = segs[i];
      if (!s || !v) return false;
      if (s.kind === 'arc' && okNum(v.bulge)) s.bulge = Math.max(-40, Math.min(40, v.bulge));
      if (s.kind === 'circle' && okNum(v.dir)) s.dir = v.dir < 0 ? -1 : 1;
      if (s.kind === 'circle' && okPt(v.c)) s.c = P(v.c.re, v.c.im);
      if (s.kind === 'bend' && okPt(v.m)) { s.m = P(v.m.re, v.m.im); s.auto = false; }
      return touch();
    },
    translate(d) {
      if (!okPt(d)) return false;
      pts = pts.map((p) => P(p.re + d.re, p.im + d.im));
      for (const s of segs) {
        if (s.m) s.m = P(s.m.re + d.re, s.m.im + d.im);
        if (s.c) s.c = P(s.c.re + d.re, s.c.im + d.im);
      }
      return touch();
    },
    reverse() {
      if (!segs.length) return false;
      segs.reverse();
      for (const s of segs) {
        const t = s.i0; s.i0 = s.i1; s.i1 = t;
        if (s.kind === 'arc') s.bulge = -s.bulge;
        if (s.kind === 'circle') s.dir = -s.dir;
      }
      return touch();
    },
    clear() { pts = []; segs = []; return touch(); },
    load,

    piece(i) { return geoms().list[i] || null; },
    length: () => geoms().total,
    at,
    points(n) {
      const m = Math.max(1, Math.floor(n));
      const out = [];
      const last = isClosed() ? m - 1 : m;
      for (let k = 0; k <= last; k++) out.push(at(k / m));
      return out;
    },
    polyline,
    winding,
    inside: (p) => winding(p) !== 0,
    centroid() {
      const poly = polyline(24);
      if (!poly.length) return P(0, 0);
      let x = 0;
      let y = 0;
      for (const p of poly) { x += p.re; y += p.im; }
      return P(x / poly.length, y / poly.length);
    },
    bbox() {
      const poly = polyline(24);
      const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const p of poly) { b.x0 = Math.min(b.x0, p.re); b.x1 = Math.max(b.x1, p.re); b.y0 = Math.min(b.y0, p.im); b.y1 = Math.max(b.y1, p.im); }
      return b;
    },

    toJSON() {
      if (!pts.length) return { v: 1, start: null, segs: [], closed: false };
      const s0 = pts[startIndex()];
      return {
        v: 1,
        start: [s0.re, s0.im],
        segs: segs.map((s) => {
          const b = pts[s.i1];
          if (s.kind === 'bend') return ['Q', s.m.re, s.m.im, b.re, b.im];
          if (s.kind === 'arc') return ['A', s.bulge, b.re, b.im];
          if (s.kind === 'circle') return ['O', s.c.re, s.c.im, s.dir];
          return ['L', b.re, b.im];
        }),
        closed: isClosed(),
      };
    },
    encode() {
      const j = api.toJSON();
      if (!j.start) return '';
      const parts = [`M${j.start.map(round4).join('~')}`];
      for (const s of j.segs) parts.push(s[0] + s.slice(1).map(round4).join('~'));
      if (j.closed) parts.push('Z');
      return parts.join('_');
    },
  };
  if (json) load(json);
  return api;
}

/** A contour from the string of encode(); null when the string is not one. */
export function decodeContour(str) {
  const s = String(str == null ? '' : str).trim();
  if (!s) return createContour();
  if (!/^[A-Za-z0-9._~-]+$/.test(s)) return null;
  const j = { v: 1, start: null, segs: [], closed: false };
  for (const tok of s.split('_')) {
    const k = tok[0];
    if (k === 'Z') { j.closed = true; continue; }
    const nums = tok.length > 1 ? tok.slice(1).split('~').map(Number) : [];
    if (!nums.every(Number.isFinite)) return null;
    const need = { M: 2, L: 2, Q: 4, A: 3, O: 3 }[k];
    if (!need || nums.length !== need) return null;
    if (k === 'M') { if (j.start) return null; j.start = nums; } else j.segs.push([k, ...nums]);
  }
  if (!j.start) return null;
  if (j.closed) {
    // the last piece that is not a circle must come back to the start
    const last = j.segs[j.segs.length - 1];
    if (!last) return null;
    if (last[0] === 'O') j.closed = false;
  }
  return createContour(j);
}

/** A full circle about `centre`, radius r, starting at centre + r; dir +1 counter-clockwise. */
export function circleContour(centre, r, dir = 1) {
  return createContour({ v: 1, start: [centre.re + r, centre.im], segs: [['O', centre.re, centre.im, dir]], closed: true });
}

/** The pointer-and-popover editor (browser only): see js/field/contour-editor.js. */
export async function createContourEditor(opts) {
  const m = await import('./contour-editor.js');
  return m.createContourEditor(opts);
}
