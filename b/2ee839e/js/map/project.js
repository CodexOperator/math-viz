// js/map/project.js — from the map's own coordinates to the screen: flat, or lifted into 3D. Pure maths, no DOM.
//
//   projector({ k, x, y, w, h, spin, pitch, yaw, dist, ox, oy })  -> P(wx, wy, wz) -> { x, y, s, depth, ok }
//       The flat view is screen = k * world + (x, y). With yaw = pitch = 0 the projector is exactly that (wz ignored).
//       Otherwise the map turns about the point at the middle of the w-by-h frame: yaw about the screen's vertical,
//       pitch about its horizontal, then a perspective divide from a camera `dist` pixels away. wz < 0 is towards the
//       reader. s is pixels per world unit at that point (use it to scale a label); depth sorts back to front (larger
//       is further); ok is false for a point behind the camera.
//       P.inv(sx, sy, wz) -> { x, y }: the point of the map, at height wz, that is drawn at the screen point (sx, sy).
//       P.flat is true when nothing is turned.
//       A turntable: `spin` turns the map in its own plane, about the axis through the turning point that stands
//       upright on the map (applied first, so it means the same whatever the tilt); `pitch` then tilts it, from 0
//       (face on) towards -pi/2 (edge on). (ox, oy) is the turning point on screen: the middle of the frame by default.
//   poseFor(view, target, at)  the view { k, x, y } that draws the map point target = { x, y, z } at the screen point
//                              at = { x, y }, with the same zoom and turn. view carries w, h, yaw, pitch, dist too.
//   tracePath(f, n, w, h)      a closed curve f(t), t in [0, 1), as screen points: n coarse points, more wherever the
//                              curve comes near the w-by-h frame, so it stays smooth at any zoom. f returns a new
//                              { x, y } each call. Far points are clamped; the picture inside the frame is unchanged.
//   ringD(f, n, w, h)          the same, as an SVG path
//   circleD(cx, cy, r, w, h)   a circle as an SVG path; '' when it cannot be seen. Huge circles are traced near the frame.
//   flightAt(a, b, e, dip)     a camera pose between poses a and b = { x, y, k, yaw, pitch } (x, y the world point at
//                              the middle of the frame), e in [0, 1]. Zoom moves geometrically (dip > 0 pulls back in
//                              the middle); the end that is zoomed in further slides across the screen at a steady pace.
const LIMIT = 1e5;

export function projector({ k, x, y, w, h, yaw = 0, pitch = 0, spin = 0, dist = 0, ox = w / 2, oy = h / 2 }) {
  if (!yaw && !pitch && !spin) {
    const F = (wx, wy) => ({ x: k * wx + x, y: k * wy + y, s: k, depth: 0, ok: true });
    F.inv = (sx, sy) => ({ x: (sx - x) / k, y: (sy - y) / k });
    F.flat = true;
    return F;
  }
  const cx = (ox - x) / k;
  const cy = (oy - y) / k;
  const ct = Math.cos(spin);
  const st = Math.sin(spin);
  const cs = Math.cos(yaw);
  const sn = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const D = dist || Math.max(w, h) * 1.7;
  const P = (wx, wy, wz = 0) => {
    const ax = (wx - cx) * k;
    const ay = (wy - cy) * k;
    const dx = ax * ct - ay * st;
    const dy = ax * st + ay * ct;
    const dz = wz * k;
    const x1 = dx * cs + dz * sn;
    const z1 = -dx * sn + dz * cs;
    const y2 = dy * cp - z1 * sp;
    const z2 = dy * sp + z1 * cp;
    const f = D / Math.max(D + z2, 0.05 * D);
    return { x: ox + x1 * f, y: oy + y2 * f, s: k * f, depth: z2, ok: D + z2 > 0.15 * D };
  };
  P.inv = (sx, sy, wz = 0) => {
    const X = sx - ox;
    const Y = sy - oy;
    const dz = wz * k;
    const a11 = -X * sn * cp - D * cs;
    const a12 = X * sp;
    const b1 = D * dz * sn - X * D - X * dz * cs * cp;
    const a21 = -Y * sn * cp - D * sn * sp;
    const a22 = Y * sp - D * cp;
    const b2 = -D * dz * cs * sp - Y * D - Y * dz * cs * cp;
    const det = a11 * a22 - a12 * a21 || 1e-9;
    const u = (b1 * a22 - a12 * b2) / det;
    const v = (a11 * b2 - b1 * a21) / det;
    return { x: cx + (u * ct + v * st) / k, y: cy + (-u * st + v * ct) / k };
  };
  P.flat = false;
  return P;
}

export function poseFor(view, target, at) {
  // The picture depends only on where a point is relative to the turning point, and the turning point slides with the
  // view. So find the map point (at the target's height) that is drawn at `at` now, and slide the view by the difference.
  const q = projector(view).inv(at.x, at.y, target.z || 0);
  const out = { k: view.k, x: view.x - (target.x - q.x) * view.k, y: view.y - (target.y - q.y) * view.k };
  // Turned far enough, the map's horizon crosses the frame and `at` may lie beyond it: then no view does it. Put the
  // target at the turning point instead, which is always in the middle of the frame.
  const p = projector({ ...view, ...out })(target.x, target.y, target.z || 0);
  if (!p.ok || !(Math.hypot(p.x - at.x, p.y - at.y) < 2)) return { k: view.k, x: (view.ox == null ? view.w / 2 : view.ox) - target.x * view.k, y: (view.oy == null ? view.h / 2 : view.oy) - target.y * view.k };
  return out;
}

const clampC = (v, hi) => (v < -LIMIT ? -LIMIT : v > hi + LIMIT ? hi + LIMIT : v);

export function tracePath(f, n, w, h, { min = 9, maxDepth = 18, pad = 30, budget = 3000 } = {}) {
  const pts = [];
  const near = (a, b) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (!(len > min)) return false;
    const m = len * 0.3 + pad;
    return !(Math.max(a.x, b.x) < -m || Math.min(a.x, b.x) > w + m || Math.max(a.y, b.y) < -m || Math.min(a.y, b.y) > h + m);
  };
  const rec = (t0, a, t1, b, depth) => {
    if (depth < maxDepth && pts.length < budget && near(a, b)) {
      const tm = (t0 + t1) / 2;
      const m = f(tm);
      rec(t0, a, tm, m, depth + 1);
      rec(tm, m, t1, b, depth + 1);
    } else pts.push(b);
  };
  let a = f(0);
  pts.push(a);
  for (let i = 0; i < n; i++) {
    const b = f(((i + 1) % n) / n);
    rec(i / n, a, (i + 1) / n, b, 0);
    a = b;
  }
  for (const p of pts) { p.x = clampC(p.x, w); p.y = clampC(p.y, h); }
  return pts;
}

const r1 = (v) => Math.round(v * 10) / 10;

export function ringD(f, n, w, h, opts) {
  const pts = tracePath(f, n, w, h, opts);
  let d = `M${r1(pts[0].x)} ${r1(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) d += `L${r1(pts[i].x)} ${r1(pts[i].y)}`;
  return `${d}Z`;
}

export function circleD(cx, cy, r, w, h) {
  if (!(r > 0) || cx + r < 0 || cx - r > w || cy + r < 0 || cy - r > h) return '';
  if (r < 2500) return `M${r1(cx - r)} ${r1(cy)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0Z`;
  return ringD((t) => ({ x: cx + r * Math.cos(2 * Math.PI * t), y: cy + r * Math.sin(2 * Math.PI * t) }), 24, w, h);
}

export function flightAt(a, b, e, dip = 0) {
  const t = e <= 0 ? 0 : e >= 1 ? 1 : e * e * (3 - 2 * e);
  const k = a.k * Math.pow(b.k / a.k, t) * (1 - dip * Math.sin(Math.PI * t));
  let x;
  let y;
  if (b.k >= a.k) { const g = (a.k * (1 - t)) / k; x = b.x - (b.x - a.x) * g; y = b.y - (b.y - a.y) * g; }
  else { const g = (b.k * t) / k; x = a.x + (b.x - a.x) * g; y = a.y + (b.y - a.y) * g; }
  return { x, y, k, yaw: (a.yaw || 0) + ((b.yaw || 0) - (a.yaw || 0)) * t, pitch: (a.pitch || 0) + ((b.pitch || 0) - (a.pitch || 0)) * t };
}
