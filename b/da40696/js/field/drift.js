// js/field/drift.js — the moving dots of a flow picture, on the CPU: a few thousand particles carried by a field made
// from f, each drawn as a short streak. Pure: no DOM, runs in Node. The 2D fluid page (js/stations/flow.js, its CPU
// renderer) and the fluid floor of Two Planes (js/volume/fluid.js) both step their dots here, so a dot moves by the
// same law in both: at a place where the field has size s it covers
//     sqrt(s / (s + typical)) · 0.3 window half-widths a second
// in the direction of the field (typical is typicalSpeed() of js/gpu/view.js, the median size over the window).
//
//   const drift = createDrift(count);
//   drift.count                                 how many dots
//   drift.reset(win)                            scatter every dot over the window { cx, cy, hx, hy }, at a random age
//   drift.step(dt, win, fieldAt, typical, emit, onSeed) move every dot; fieldAt(z) -> { re, im } is the field (it may throw
//                                               or give a non-number: the dot starts again somewhere else).
//                                               emit(x0, y0, x1, y1, s, vx, vy) is called for every dot that moved:
//                                               the streak from (x0, y0) to (x1, y1) in units of z, s = its speed
//                                               as a fraction 0..1 of full speed, (vx, vy) the field there, i the
//                                               number of the dot. onSeed(i, x, y), if given, is called for a dot
//                                               that started again at (x, y) instead of moving.
const LIFE = 5;

export function createDrift(count) {
  const n = Math.max(0, count | 0);
  const parts = new Float64Array(n * 4);          // x, y, age, life
  const z = { re: 0, im: 0 };
  function seed(i, win) {
    parts[i * 4] = win.cx + (Math.random() * 2 - 1) * win.hx * 1.04;
    parts[i * 4 + 1] = win.cy + (Math.random() * 2 - 1) * win.hy * 1.04;
    parts[i * 4 + 2] = 0;
    parts[i * 4 + 3] = LIFE * (0.35 + 0.9 * Math.random());
  }
  function reset(win) {
    for (let i = 0; i < n; i++) { seed(i, win); parts[i * 4 + 2] = Math.random() * parts[i * 4 + 3]; }
  }
  function step(dt, win, fieldAt, typical, emit, onSeed = null) {
    const adv = win.hx * 0.3 * dt;
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      z.re = parts[o];
      z.im = parts[o + 1];
      let v = null;
      try { v = fieldAt(z); } catch { v = null; }
      const sp = v ? Math.hypot(v.re, v.im) : NaN;
      if (!(parts[o + 2] < parts[o + 3]) || !Number.isFinite(sp) || Math.abs(z.re - win.cx) > win.hx * 1.06 || Math.abs(z.im - win.cy) > win.hy * 1.06) { seed(i, win); if (onSeed) onSeed(i, parts[o], parts[o + 1]); continue; }
      const s = sp / (sp + typical);
      const k = sp > 0 ? Math.sqrt(s) * adv / sp : 0;
      const nx = z.re + v.re * k;
      const ny = z.im + v.im * k;
      parts[o] = nx;
      parts[o + 1] = ny;
      parts[o + 2] += dt;
      emit(z.re, z.im, nx, ny, s, v.re, v.im, i);
    }
  }
  return { count: n, reset, step };
}
