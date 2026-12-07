// js/map/loose.js — packed circles let loose: soft balls that were squeezed together, released. Pure maths, no DOM.
//
// A group is the children of one node, in units of the parent's radius (the parent is the unit circle about the
// origin). It starts exactly where the packing put it (pack.js), where neighbours overlap a little. Let loose, the
// circles push each other apart like soft bodies, jiggle for about half a second and come to rest in a roomier,
// slightly uneven arrangement. The same start always gives the same rest: there is no Math.random here.
//
//   createGroup({ pts, seed, dim })   pts: [{ x, y, z?, r }] the packed places. seed: any integer (it only decides
//                                     the small unevenness of the resting places). dim: 2 (circles) or 3 (spheres).
//       -> G, with G.x, G.y, G.z (where each one is now), G.r (radii), G.awake, G.bound, G.scale, G.maxStep
//   setRadii(G, r)                    a child grew or shrank (its own children were let loose): make room. Wakes G.
//   setOffset(G, i, ox, oy, free)     child i was dragged: its resting place moves by (ox, oy). free: it may rest
//                                     outside the parent. Wakes G.
//   pin(G, i, x, y) / unpin(G)        child i is held by a finger at (x, y): it goes there (no faster than the cap) and
//                                     pushes its neighbours. Wakes G.
//   release(G) / gather(G)            let loose / ease every child back to its packed place (no contact: they pass
//                                     back into the packing). Wakes G.
//   step(G)                           one fixed step of H seconds
//   advance(G, ms) -> awake           as many fixed steps as `ms` of real time holds (at most 50 ms worth), so the
//                                     motion is the same at any frame rate
//   settle(G, max) -> steps           run to rest at once (reduced motion, groups out of sight)
//   shrink(G)                         the factor to draw the group with (places and radii alike) so that, at rest, it
//                                     fits the parent's own outline again: 1 while packed, easing to 1 / G.bound.
//                                     The parent does not grow, so letting one group loose never disturbs another.
//   energy(G)                         kinetic plus stored energy (falls to nothing as the group comes to rest)
//   worstOverlap(G)                   the deepest overlap of two circles, as a fraction of the smaller radius (<= 0: none)
//
// The forces, per unit of mass (a circle's mass goes with its area):
//   contact      a spring on how far two circles reach into each other's rest distance (r_i + r_j)(1 + GAP): soft, so
//                they squash rather than bounce
//   home         a weak spring to the circle's resting place: its packed place scaled out until nothing overlaps,
//                plus a small fixed unevenness
//   wall         a spring back inside the parent's boundary (G.bound) for a circle that leans out of it
//   damping      strong, so the jiggle dies in a few swings
// Every step moves a circle by at most CAP mean radii, so nothing ever jumps. When every circle is slower than SLEEP
// for CALM steps in a row the group stops and costs nothing until something wakes it. Contacts are found with a
// spatial hash (a grid of cells one largest diameter wide), so a step costs about n, not n squared.
export const LOOSE = {
  H: 1 / 240,        // seconds per step
  GAP: 0.045,        // the rest distance between two circles is this much more than touching
  ROOM: 0.025,       // extra room in the resting places, so the unevenness has somewhere to go
  JIT: 0.1,          // the unevenness of the resting places, in mean radii
  KC: 800,           // contact spring (1/s^2 per unit mass)
  KH: 140,           // home spring
  KB: 800,           // wall spring
  DAMP: 20,          // velocity decay (1/s)
  CAP: 0.06,         // the most a circle moves in one step, in mean radii
  SLEEP: 0.05,       // mean radii per second
  CALM: 30,          // steps
  BACK: 17,          // how briskly a gathered circle goes back to its packed place (1/s)
  MAX_SCALE: 1.6,
  FIT: 0.22,         // seconds for the drawing factor (shrink) to ease in or out
};

// A small fixed pseudo-random number in [0, 1) from two integers.
function hash01(a, b) {
  let t = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createGroup({ pts, seed = 1, dim = 2 }) {
  const n = pts.length;
  const F = () => new Float64Array(n);
  const G = {
    n, dim: dim === 3 ? 3 : 2, seed: seed | 0,
    hx: F(), hy: F(), hz: F(), r0: F(), r: F(), m: F(),
    ox: F(), oy: F(), free: new Uint8Array(n),
    jx: F(), jy: F(), jz: F(), tx: F(), ty: F(), tz: F(),
    x: F(), y: F(), z: F(), vx: F(), vy: F(), vz: F(), ax: F(), ay: F(), az: F(),
    u: 1, scale: 1, bound: 1, grow: 0, mode: 'packed', awake: false, calm: 0, acc: 0, pinI: -1, pinX: 0, pinY: 0, maxStep: 0, steps: 0,
    cell: 1, cx: new Int32Array(n), cy: new Int32Array(n), cz: new Int32Array(n), next: new Int32Array(n), head: new Int32Array(1), mask: 0,
  };
  let size = 16;
  while (size < 2 * n) size *= 2;
  G.head = new Int32Array(size);
  G.mask = size - 1;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    G.hx[i] = G.x[i] = p.x; G.hy[i] = G.y[i] = p.y; G.hz[i] = G.z[i] = G.dim === 3 ? p.z || 0 : 0;
    G.r0[i] = G.r[i] = p.r;
    sum += p.r;
    // A direction and a length for the unevenness: fixed by the seed and the child's place in the list.
    const a = 2 * Math.PI * hash01(G.seed, 3 * i);
    const len = 0.35 + 0.65 * hash01(G.seed, 3 * i + 1);
    const up = G.dim === 3 ? 2 * hash01(G.seed, 3 * i + 2) - 1 : 0;
    const flat = Math.sqrt(1 - up * up);
    G.jx[i] = len * flat * Math.cos(a); G.jy[i] = len * flat * Math.sin(a); G.jz[i] = len * up;
  }
  G.u = n ? sum / n : 1;
  for (let i = 0; i < n; i++) { const q = G.r0[i] / G.u; G.m[i] = Math.min(4, Math.max(0.5, q * q)); }
  targets(G);
  return G;
}

// The resting places: the packing scaled out about the parent's centre until every pair is clear, and the boundary
// that holds them.
function targets(G) {
  const { n, hx, hy, hz, r, r0 } = G;
  const g = 1 + LOOSE.GAP + LOOSE.ROOM;
  let scale = 1;
  for (let i = 0; i < n; i++) {
    const ri = Math.min(r[i], 1.3 * r0[i]);
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(hx[i] - hx[j], hy[i] - hy[j], hz[i] - hz[j]);
      const need = (ri + Math.min(r[j], 1.3 * r0[j])) * g;
      if (d > 1e-9 && need > d * scale) scale = need / d;
    }
  }
  scale = Math.min(scale, LOOSE.MAX_SCALE);
  const jit = LOOSE.JIT * G.u * Math.min(1, (scale - 1) / 0.1);
  let bound = 1;
  for (let i = 0; i < n; i++) {
    G.tx[i] = hx[i] * scale + G.jx[i] * jit + G.ox[i];
    G.ty[i] = hy[i] * scale + G.jy[i] * jit + G.oy[i];
    G.tz[i] = hz[i] * scale + G.jz[i] * jit;
    if (!G.free[i]) bound = Math.max(bound, Math.hypot(G.tx[i], G.ty[i], G.tz[i]) + Math.min(r[i], 1.3 * r0[i]));
  }
  G.scale = scale;
  G.bound = bound;
}

export function wake(G) { if (G.n) { G.awake = true; G.calm = 0; } }

export function setRadii(G, r) {
  let changed = false;
  for (let i = 0; i < G.n; i++) if (Math.abs(r[i] - G.r[i]) > 1e-6 * G.u) { G.r[i] = r[i]; changed = true; }
  if (changed) { targets(G); if (G.mode === 'loose') wake(G); }
  return changed;
}

export function setOffset(G, i, ox, oy, free = true) {
  G.ox[i] = ox; G.oy[i] = oy; G.free[i] = free ? 1 : 0;
  targets(G);
  if (G.mode !== 'packed') wake(G);
}

// The offset that makes child i rest where the finger last held it (after a drag), or where it is now.
export function offsetHere(G, i) {
  const held = G.pinI === i;
  return { ox: (held ? G.pinX : G.x[i]) - (G.tx[i] - G.ox[i]), oy: (held ? G.pinY : G.y[i]) - (G.ty[i] - G.oy[i]) };
}

export function pin(G, i, x, y) { G.pinI = i; G.pinX = x; G.pinY = y; wake(G); }
export function unpin(G) { G.pinI = -1; wake(G); }
export function release(G) { G.mode = 'loose'; wake(G); }
export function gather(G) { G.mode = 'back'; G.pinI = -1; wake(G); }

// Where a packed (or gathered) child belongs: its packed place plus its drag.
const homeX = (G, i) => G.hx[i] + G.ox[i];
const homeY = (G, i) => G.hy[i] + G.oy[i];

function contacts(G, each) {
  const { n, x, y, z, r, cx, cy, cz, next, head, mask } = G;
  let big = 0;
  for (let i = 0; i < n; i++) if (r[i] > big) big = r[i];
  const cell = Math.max(1e-9, 2 * big * (1 + LOOSE.GAP));
  const three = G.dim === 3;
  head.fill(-1);
  for (let i = 0; i < n; i++) {
    cx[i] = Math.floor(x[i] / cell); cy[i] = Math.floor(y[i] / cell); cz[i] = three ? Math.floor(z[i] / cell) : 0;
    const k = (Math.imul(cx[i], 73856093) ^ Math.imul(cy[i], 19349663) ^ Math.imul(cz[i], 83492791)) & mask;
    next[i] = head[k]; head[k] = i;
  }
  for (let i = 0; i < n; i++) {
    for (let dz = three ? -1 : 0; dz <= (three ? 1 : 0); dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const qx = cx[i] + dx; const qy = cy[i] + dy; const qz = cz[i] + dz;
      const k = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663) ^ Math.imul(qz, 83492791)) & mask;
      for (let j = head[k]; j >= 0; j = next[j]) {
        if (j <= i || cx[j] !== qx || cy[j] !== qy || cz[j] !== qz) continue;      // each pair once; another cell may share the slot
        const rest = (r[i] + r[j]) * (1 + LOOSE.GAP);
        const ex = x[j] - x[i]; const ey = y[j] - y[i]; const ez = z[j] - z[i];
        const d2 = ex * ex + ey * ey + ez * ez;
        if (d2 < rest * rest) each(i, j, ex, ey, ez, Math.sqrt(d2), rest);
      }
    }
  }
}

export function step(G) {
  const { n, x, y, z, vx, vy, vz, ax, ay, az, m } = G;
  const h = LOOSE.H;
  const cap = LOOSE.CAP * G.u;
  const three = G.dim === 3;
  let far = 0;
  let fast = 0;
  G.steps++;
  const dg = h / LOOSE.FIT;
  G.grow = G.mode === 'back' ? Math.max(0, G.grow - dg) : Math.min(1, G.grow + dg);
  if (G.mode === 'back') {
    // No contact on the way back: a damped spring to the packed place (critical, so it eases in and does not swing).
    const w = LOOSE.BACK;
    let off = 0;
    for (let i = 0; i < n; i++) {
      const ex = homeX(G, i) - x[i]; const ey = homeY(G, i) - y[i]; const ez = G.hz[i] - z[i];
      vx[i] += (w * w * ex - 2 * w * vx[i]) * h; vy[i] += (w * w * ey - 2 * w * vy[i]) * h; vz[i] += (w * w * ez - 2 * w * vz[i]) * h;
      let sx = vx[i] * h; let sy = vy[i] * h; let sz = vz[i] * h;
      const s = Math.hypot(sx, sy, sz);
      if (s > cap) { const f = cap / s; sx *= f; sy *= f; sz *= f; vx[i] *= f; vy[i] *= f; vz[i] *= f; }
      x[i] += sx; y[i] += sy; z[i] += sz;
      far = Math.max(far, Math.min(s, cap));
      off = Math.max(off, Math.hypot(ex, ey, ez));
    }
    G.maxStep = far;
    if (G.grow === 0 && off < 2e-3 * G.u && far / h < LOOSE.SLEEP * G.u * 4) {
      // Close enough that the last hop cannot be seen: sit exactly on the packing.
      for (let i = 0; i < n; i++) { x[i] = homeX(G, i); y[i] = homeY(G, i); z[i] = G.hz[i]; vx[i] = vy[i] = vz[i] = 0; }
      G.mode = 'packed'; G.awake = false; G.acc = 0;
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    ax[i] = LOOSE.KH * (G.tx[i] - x[i]); ay[i] = LOOSE.KH * (G.ty[i] - y[i]); az[i] = three ? LOOSE.KH * (G.tz[i] - z[i]) : 0;
    if (!G.free[i]) {
      const d = Math.hypot(x[i], y[i], z[i]);
      const out = d + Math.min(G.r[i], 1.3 * G.r0[i]) - G.bound;
      if (out > 0 && d > 1e-12) { const f = (LOOSE.KB * out) / d; ax[i] -= f * x[i]; ay[i] -= f * y[i]; az[i] -= f * z[i]; }
    }
  }
  contacts(G, (i, j, ex, ey, ez, d, rest) => {
    if (d < 1e-12) { const a = 2.399963229728653 * (i + 1); ex = Math.cos(a); ey = Math.sin(a); ez = 0; d = 1; }      // dead centre: a fixed direction
    const f = (LOOSE.KC * (rest - d)) / d;
    ax[i] -= (f * ex) / m[i]; ay[i] -= (f * ey) / m[i]; az[i] -= (f * ez) / m[i];
    ax[j] += (f * ex) / m[j]; ay[j] += (f * ey) / m[j]; az[j] += (f * ez) / m[j];
  });
  const keep = Math.exp(-LOOSE.DAMP * h);
  for (let i = 0; i < n; i++) {
    let sx; let sy; let sz;
    if (i === G.pinI) {
      // Held: it goes to the finger, no faster than the cap, and nothing pushes it.
      sx = G.pinX - x[i]; sy = G.pinY - y[i]; sz = 0;
      vx[i] = vy[i] = vz[i] = 0;
      const s = Math.hypot(sx, sy);
      if (s > cap) { sx *= cap / s; sy *= cap / s; }
    } else {
      vx[i] = (vx[i] + ax[i] * h) * keep; vy[i] = (vy[i] + ay[i] * h) * keep; vz[i] = three ? (vz[i] + az[i] * h) * keep : 0;
      sx = vx[i] * h; sy = vy[i] * h; sz = vz[i] * h;
      const s = Math.hypot(sx, sy, sz);
      if (s > cap) { const f = cap / s; sx *= f; sy *= f; sz *= f; vx[i] *= f; vy[i] *= f; vz[i] *= f; }
    }
    x[i] += sx; y[i] += sy; z[i] += sz;
    const s = Math.hypot(sx, sy, sz);
    if (s > far) far = s;
    if (i !== G.pinI && s > fast) fast = s;
  }
  G.maxStep = far;
  if (G.grow === 1 && fast / h < LOOSE.SLEEP * G.u && far / h < LOOSE.SLEEP * G.u) {
    if (++G.calm >= LOOSE.CALM) { for (let i = 0; i < n; i++) vx[i] = vy[i] = vz[i] = 0; G.awake = false; G.acc = 0; }
  } else G.calm = 0;
}

export function advance(G, ms) {
  if (!G.awake) return false;
  G.acc += Math.min(50, Math.max(0, ms)) / 1000;
  while (G.acc >= LOOSE.H && G.awake) { step(G); G.acc -= LOOSE.H; }
  return G.awake;
}

export function settle(G, max = 6000) {
  let k = 0;
  if (G.mode === 'back') {
    for (let i = 0; i < G.n; i++) { G.x[i] = homeX(G, i); G.y[i] = homeY(G, i); G.z[i] = G.hz[i]; G.vx[i] = G.vy[i] = G.vz[i] = 0; }
    G.mode = 'packed'; G.awake = false; G.acc = 0; G.grow = 0;
    return 0;
  }
  while (G.awake && k < max) { step(G); k++; }
  G.grow = 1;
  if (G.awake) { for (let i = 0; i < G.n; i++) G.vx[i] = G.vy[i] = G.vz[i] = 0; G.awake = false; G.acc = 0; }
  return k;
}

export function shrink(G) {
  const e = G.grow * G.grow * (3 - 2 * G.grow);
  return 1 / (1 + (G.bound - 1) * e);
}

export function energy(G) {
  let e = 0;
  for (let i = 0; i < G.n; i++) {
    e += 0.5 * G.m[i] * (G.vx[i] ** 2 + G.vy[i] ** 2 + G.vz[i] ** 2);
    e += 0.5 * G.m[i] * LOOSE.KH * ((G.tx[i] - G.x[i]) ** 2 + (G.ty[i] - G.y[i]) ** 2 + (G.dim === 3 ? (G.tz[i] - G.z[i]) ** 2 : 0));
    if (!G.free[i]) { const out = Math.hypot(G.x[i], G.y[i], G.z[i]) + Math.min(G.r[i], 1.3 * G.r0[i]) - G.bound; if (out > 0) e += 0.5 * G.m[i] * LOOSE.KB * out * out; }
  }
  contacts(G, (i, j, ex, ey, ez, d, rest) => { e += 0.5 * LOOSE.KC * (rest - d) ** 2; });
  return e;
}

export function worstOverlap(G) {
  let worst = -Infinity;
  for (let i = 0; i < G.n; i++) for (let j = i + 1; j < G.n; j++) {
    const d = Math.hypot(G.x[i] - G.x[j], G.y[i] - G.y[j], G.z[i] - G.z[j]);
    worst = Math.max(worst, (G.r[i] + G.r[j] - d) / Math.min(G.r[i], G.r[j]));
  }
  return worst;
}
