// js/data/util.js — shared helpers for the data modules. Pure: no DOM, no imports. Owner: CONTENT agent.
export const T = String.raw; // keeps TeX backslashes readable: T`\frac{1}{2}`

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
}

// Plain complex number, the same shape js/core/complex.js uses.
export const c = (re, im = 0) => ({ re, im });

// ids are lowercase kebab: letters, digits, hyphen.
export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
