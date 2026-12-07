// js/map/levels.js — detail that depends on how big a thing is on screen, not on one zoom number. Pure maths, no DOM.
//
//   levelFromScale(e, cuts, prev, slack)   e is a thing's own scale on screen (1 = its natural size). cuts are rising
//                                          thresholds: the level is how many of them e has passed. prev (the level it
//                                          had, or -1) gives hysteresis: it only moves once e is `slack` past the cut.
//   approach(cur, target, step)            move cur towards target by at most step
//   geoAt(rows, lv)                        rows[i] = { w, h, r } is the shape at level i; lv may be between two levels
//   reach(g)                               the radius of the smallest circle around the shape's centre that holds it
//   fitScale(rho, g, fill)                 the scale at which shape g fits a circle of radius rho on screen
export function levelFromScale(e, cuts, prev = -1, slack = 0.06) {
  let lv = 0;
  while (lv < cuts.length && e >= cuts[lv]) lv++;
  if (prev < 0 || prev === lv || prev > cuts.length) return lv;
  if (lv > prev) return e >= cuts[lv - 1] * (1 + slack) ? lv : lv - 1;
  return e < cuts[lv] * (1 - slack) ? lv : lv + 1;
}

export const approach = (cur, target, step) => (Math.abs(target - cur) <= step ? target : cur + Math.sign(target - cur) * step);

export function geoAt(rows, lv) {
  const i = Math.max(0, Math.min(rows.length - 1, Math.floor(lv)));
  const j = Math.min(rows.length - 1, i + 1);
  const t = Math.max(0, Math.min(1, lv - i));
  const e = t * t * (3 - 2 * t);
  const a = rows[i];
  const b = rows[j];
  return { w: a.w + (b.w - a.w) * e, h: a.h + (b.h - a.h) * e, r: a.r + (b.r - a.r) * e };
}

export const reach = (g) => Math.hypot(Math.max(0, g.w / 2 - g.r), Math.max(0, g.h / 2 - g.r)) + g.r;

export const fitScale = (rho, g, fill = 0.94) => (fill * rho) / reach(g);
