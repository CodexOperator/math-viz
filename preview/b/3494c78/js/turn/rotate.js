// js/turn/rotate.js — the sides of the Turn view and the turns between them. Pure maths: no DOM, no data.
//
// The items live in a space of D dimensions (js/turn/embedding.js: algebra, geometry, motion, ...). The screen shows
// three of them at a time: a FRAME is three orthonormal vectors of that space, [e1, e2, e3]. An item at v is drawn at
//   x = e1 · (v - mean)   across the screen
//   y = e2 · (v - mean)   up the screen
//   z = e3 · (v - mean)   towards the reader (near items are drawn bigger and brighter)
// A turn from one frame to another is a rotation R(t) of the whole space, R(0) = I, R(1) F0 = F1, and the frame at
// time t is R(t) F0. R(t) is a rotation for every t, so the distance between any two items in the full space never
// changes: the cloud turns as one body, and every item travels on an arc.
//
//   centroid(vs) -> mean                    vs: arrays of length D
//   pca(vs, k, mask) -> [k unit vectors]    the k directions of largest spread (deterministic: Jacobi, then each
//                                           vector's largest entry made positive). mask: axis indices to leave out
//   sides(vs, axes) -> [{ id, name, frame, axis }]   'round' (All round: the three directions of largest spread),
//                                           then one side per axis: that axis points at the reader (e3) and the two
//                                           directions of largest spread of the rest lie across the screen
//   project(frame, v, mean, out) -> [x, y, z]
//   turn(F0, F1) -> { at(t) -> frame, rot(t) -> D x D matrix (rows), angle }   the rotation path (see turn below)
//   tilt(frame, a) -> frame                 turned by a about the screen's horizontal (e2 towards e3)
//   frameDist(A, B)                         how far apart two frames are (Frobenius norm of the difference)
//   orthoErr(frame) · orthoErrM(matrix)     the largest error in the dot products (checks)
//   relax(boxes, opts) -> [{ dx, dy }]      boxes: [{ x, y, hw, hh, w? }]; nudges overlapping boxes apart, a little,
//                                           the same way every time. opts: { iters, cap, pad }
//   encodeToken({ side, open }) / decodeToken(token, sideIds, hasItem)   the address: turn-<side>[.<item id>]

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const norm = (a) => Math.sqrt(dot(a, a));
const scale = (a, k) => a.map((x) => x * k);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const unit = (n, i) => { const e = new Array(n).fill(0); e[i] = 1; return e; };

export function centroid(vs) {
  const n = vs.length; const D = vs[0].length;
  const m = new Array(D).fill(0);
  for (const v of vs) for (let k = 0; k < D; k++) m[k] += v[k];
  return m.map((x) => x / n);
}

// Eigen-decomposition of a symmetric matrix by cyclic Jacobi rotations. -> { vals, vecs } vecs[i] is the i-th
// eigenvector; sorted by value, largest first.
export function eigSym(M) {
  const n = M.length;
  const A = M.map((r) => r.slice());
  const V = Array.from({ length: n }, (_, i) => unit(n, i));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-300) continue;
        const th = (A[q][q] - A[p][p]) / (2 * apq);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1); const s = t * c;
        for (let k = 0; k < n; k++) { const akp = A[k][p]; const akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = A[p][k]; const aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p]; const vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
  }
  const idx = [...Array(n).keys()].sort((i, j) => A[j][j] - A[i][i] || i - j);
  return { vals: idx.map((i) => A[i][i]), vecs: idx.map((i) => V.map((row) => row[i])) };
}
// The sign of a direction is a convention: its largest entry is positive.
const signFix = (v) => { let b = 0; for (let i = 1; i < v.length; i++) if (Math.abs(v[i]) > Math.abs(v[b]) + 1e-12) b = i; return v[b] < 0 ? scale(v, -1) : v; };

export function pca(vs, k, mask = []) {
  const D = vs[0].length;
  const m = centroid(vs);
  const C = Array.from({ length: D }, () => new Array(D).fill(0));
  for (const v of vs) {
    const d = sub(v, m);
    for (const i of mask) d[i] = 0;
    for (let i = 0; i < D; i++) for (let j = i; j < D; j++) C[i][j] += d[i] * d[j];
  }
  for (let i = 0; i < D; i++) for (let j = 0; j < i; j++) C[i][j] = C[j][i];
  const { vecs } = eigSym(C);
  const out = [];
  for (const e of vecs) {
    if (out.length >= k) break;
    if (mask.some((i) => Math.abs(e[i]) > 1e-9)) continue;      // the masked axes' own directions
    const g = e.slice(); for (const i of mask) g[i] = 0;
    out.push(signFix(scale(g, 1 / norm(g))));
  }
  return out;
}

// Inside the plane of a and b, the pair of directions closest to the reference pair r1, r2 (turned, or turned and
// mirrored): a turn within the screen is only a turn of the picture, so this keeps the sides from spinning needlessly.
function matchPlane(a, b, r1, r2) {
  const ar1 = dot(a, r1); const br1 = dot(b, r1); const ar2 = dot(a, r2); const br2 = dot(b, r2);
  const p = [ar1 + br2, br1 - ar2];      // turned by φ: e1 = cos a + sin b, e2 = -sin a + cos b
  const q = [ar1 - br2, br1 + ar2];      // mirrored: e1 = cos a + sin b, e2 = sin a - cos b
  const lin = (x, y, c, s) => x.map((v, k) => c * v + s * y[k]);
  if (Math.hypot(...p) >= Math.hypot(...q) - 1e-12) { const f = Math.atan2(p[1], p[0]); const c = Math.cos(f); const s = Math.sin(f); return [lin(a, b, c, s), lin(a, b, -s, c)]; }
  const f = Math.atan2(q[1], q[0]); const c = Math.cos(f); const s = Math.sin(f);
  return [lin(a, b, c, s), lin(a, b, s, -c)];
}

export function sides(vs, axes) {
  const round = pca(vs, 3);
  const out = [{ id: 'round', name: 'All round', axis: -1, frame: round }];
  axes.forEach((a, i) => {
    const [p1, p2] = pca(vs, 2, [i]);
    const [e1, e2] = matchPlane(p1, p2, round[0], round[1]);
    out.push({ id: a.id, name: a.name, axis: i, frame: [e1, e2, unit(vs[0].length, i)] });
  });
  return out;
}

export function project(F, v, m, out = [0, 0, 0]) {
  for (let c = 0; c < 3; c++) { const e = F[c]; let s = 0; for (let k = 0; k < e.length; k++) s += e[k] * (v[k] - m[k]); out[c] = s; }
  return out;
}

// ---- matrices as arrays of rows
const matMul = (A, B) => A.map((r) => B[0].map((_, j) => { let s = 0; for (let k = 0; k < B.length; k++) s += r[k] * B[k][j]; return s; }));
const transpose = (A) => A[0].map((_, j) => A.map((r) => r[j]));
function det(M) {
  const n = M.length; const A = M.map((r) => r.slice()); let d = 1;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-14) return 0;
    if (p !== c) { [A[p], A[c]] = [A[c], A[p]]; d = -d; }
    d *= A[c][c];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; }
  }
  return d;
}
// Gram-Schmidt: the columns given, then candidates, until there are D orthonormal columns.
function complete(cols, cands, D) {
  const out = cols.map((c) => c.slice());
  for (const c0 of cands) {
    if (out.length >= D) break;
    let c = c0.slice();
    for (let pass = 0; pass < 2; pass++) for (const e of out) c = sub(c, scale(e, dot(c, e)));
    const n = norm(c);
    if (n > 1e-6) out.push(scale(c, 1 / n));
  }
  return out;
}

// The turn from frame F0 to frame F1. Both frames are completed to bases of the whole space: Q0 = [F0 | N0] and
// Q1 = [F1 | N1], where N1 is chosen as close to N0 as it can be (the rest of the space moves as little as it can) and
// with the same handedness. R = Q1 Q0ᵀ is a rotation with R F0 = F1. Its symmetric part S = (R + Rᵀ)/2 has
// eigenvalues cos θ in the planes R turns; its skew part A = (R - Rᵀ)/2 commutes with S. So, writing S = U diag(c) Uᵀ,
//   R(t) = U diag(cos tθ) Uᵀ + U diag(sin tθ / sin θ) Uᵀ A
// is the one-parameter group through R: a rotation for every t, I at t = 0, R at t = 1, each plane turning at an even
// pace (the geodesic in the rotation group).
export function turn(F0, F1) {
  const D = F0[0].length;
  const basis = Array.from({ length: D }, (_, i) => unit(D, i));
  const Q0c = complete(F0, basis, D);
  const N0 = Q0c.slice(3);
  const base1 = complete(F1, [...N0, ...basis], D);
  const N1 = base1.slice(3);
  // Of the sign choices for the complement that keep the handedness, the one with the least turning (largest trace).
  const d0 = Math.sign(det(transpose(Q0c)));
  let best = null;
  const n = N1.length;
  for (let mask = 0; mask < 1 << n; mask++) {
    const N = N1.map((c, i) => ((mask >> i) & 1 ? scale(c, -1) : c));
    const Q1c = [...F1.map((c) => c.slice()), ...N];
    if (Math.sign(det(transpose(Q1c))) !== d0) continue;
    // R = Q1 Q0ᵀ with Q as matrices whose columns are the vectors: R[i][j] = sum_c Q1c[c][i] * Q0c[c][j]
    const R = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => { let s = 0; for (let c = 0; c < D; c++) s += Q1c[c][i] * Q0c[c][j]; return s; }));
    let tr = 0; for (let i = 0; i < D; i++) tr += R[i][i];
    if (!best || tr > best.tr + 1e-12) best = { R, tr };
  }
  const R = best.R;
  const S = R.map((r, i) => r.map((x, j) => (x + R[j][i]) / 2));
  const A = R.map((r, i) => r.map((x, j) => (x - R[j][i]) / 2));
  const { vals, vecs } = eigSym(S);
  const th = vals.map((c) => Math.acos(Math.max(-1, Math.min(1, c))));
  const U = vecs;      // U[i] is the i-th eigenvector
  const UA = U.map((u) => A[0].map((_, j) => { let s = 0; for (let k = 0; k < D; k++) s += u[k] * A[k][j]; return s; }));      // rows uᵢᵀ A
  const rot = (t) => {
    const M = Array.from({ length: D }, () => new Array(D).fill(0));
    for (let i = 0; i < D; i++) {
      const a = Math.cos(t * th[i]);
      const b = th[i] < 1e-9 ? t : Math.sin(t * th[i]) / Math.sin(th[i]);
      const u = U[i]; const w = UA[i];
      for (let r = 0; r < D; r++) { const ur = u[r]; if (ur === 0) continue; const row = M[r]; for (let c = 0; c < D; c++) row[c] += ur * (a * u[c] + b * w[c]); }
    }
    return M;
  };
  const at = (t) => {
    if (t <= 0) return F0.map((e) => e.slice());
    if (t >= 1) return F1.map((e) => e.slice());
    const M = rot(t);
    return F0.map((e) => M.map((row) => dot(row, e)));
  };
  return { at, rot, angle: Math.max(...th), R };
}

export function tilt(F, a) {
  if (!a) return F;
  const c = Math.cos(a); const s = Math.sin(a);
  return [F[0], F[1].map((x, k) => c * x + s * F[2][k]), F[2].map((x, k) => -s * F[1][k] + c * x)];
}

export const frameDist = (A, B) => Math.sqrt(A.reduce((s, e, i) => s + e.reduce((q, x, k) => q + (x - B[i][k]) ** 2, 0), 0));
export function orthoErr(F) {
  let e = 0;
  for (let i = 0; i < F.length; i++) for (let j = 0; j < F.length; j++) e = Math.max(e, Math.abs(dot(F[i], F[j]) - (i === j ? 1 : 0)));
  return e;
}
export function orthoErrM(M) {
  const P = matMul(M, transpose(M));
  let e = 0;
  for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) e = Math.max(e, Math.abs(P[i][j] - (i === j ? 1 : 0)));
  return e;
}
export const apply = (M, v) => M.map((row) => dot(row, v));

// Overlapping boxes are pushed apart along the axis where they overlap least, half each (a heavier box, w, moves less),
// a few rounds, in a fixed order. No box moves further than cap from where it started.
export function relax(boxes, { iters = 24, cap = Infinity, pad = 0 } = {}) {
  const n = boxes.length;
  const x = boxes.map((b) => b.x); const y = boxes.map((b) => b.y);
  const w = boxes.map((b) => b.w || 1);
  // A grid of cells as big as the largest box, so only near boxes are compared.
  let cell = 1; for (const b of boxes) cell = Math.max(cell, 2 * (b.hw + pad), 2 * (b.hh + pad));
  for (let it = 0; it < iters; it++) {
    const grid = new Map();
    for (let i = 0; i < n; i++) { const k = `${Math.floor(x[i] / cell)},${Math.floor(y[i] / cell)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
    let moved = false;
    for (let i = 0; i < n; i++) {
      const cx = Math.floor(x[i] / cell); const cy = Math.floor(y[i] / cell);
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
        const list = grid.get(`${gx},${gy}`);
        if (!list) continue;
        for (const j of list) {
          if (j <= i) continue;
          const A = boxes[i]; const B = boxes[j];
          const ox = A.hw + B.hw + pad - Math.abs(x[i] - x[j]);
          const oy = A.hh + B.hh + pad - Math.abs(y[i] - y[j]);
          if (ox <= 0 || oy <= 0) continue;
          const fi = w[j] / (w[i] + w[j]); const fj = 1 - fi;
          if (ox < oy) { const s = x[i] < x[j] || (x[i] === x[j] && i < j) ? -1 : 1; x[i] += s * ox * fi * 0.5; x[j] -= s * ox * fj * 0.5; }
          else { const s = y[i] < y[j] || (y[i] === y[j] && i < j) ? -1 : 1; y[i] += s * oy * fi * 0.5; y[j] -= s * oy * fj * 0.5; }
          moved = true;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const dx = x[i] - boxes[i].x; const dy = y[i] - boxes[i].y; const d = Math.hypot(dx, dy);
      if (d > cap) { x[i] = boxes[i].x + (dx * cap) / d; y[i] = boxes[i].y + (dy * cap) / d; }
    }
    if (!moved) break;
  }
  return boxes.map((b, i) => ({ dx: x[i] - b.x, dy: y[i] - b.y }));
}

// ---- the address. 'turn' alone is the first side; 'turn-<side>'; 'turn-<side>.<item id>'.
export function encodeToken({ side, open = null }, sideIds) {
  if (side === sideIds[0] && !open) return '';
  return `${side}${open ? `.${open}` : ''}`;
}
export function decodeToken(token, sideIds, hasItem = () => true) {
  const s = String(token || '');
  const dot1 = s.indexOf('.');
  const head = (dot1 < 0 ? s : s.slice(0, dot1)).toLowerCase();
  const rest = dot1 < 0 ? '' : s.slice(dot1 + 1);
  const side = sideIds.includes(head) ? head : sideIds[0];
  const open = rest && hasItem(rest) ? rest : null;
  return { side, open };
}
