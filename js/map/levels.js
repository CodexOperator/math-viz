// js/map/levels.js — one small helper for values that ease towards a target. Pure maths, no DOM.
//
//   approach(cur, target, step)            move cur towards target by at most step, landing on it exactly
export const approach = (cur, target, step) => (Math.abs(target - cur) <= step ? target : cur + Math.sign(target - cur) * step);
