// js/morph/index.js — equation morphs: the algebra moves, step by step.
//
// CONTRACT. js/core/step-extras.js and the algebra map call these names. Keep the names and the shapes.
//   hasMorph(id)                                   -> boolean
//   mountMorph(host, id, { step, compact })        -> Promise<{ destroy() }>
//     host     an element to draw into (the morph owns its contents until destroy())
//     step     optional step to open on, counted from 1 (the player starts one step earlier and plays into it)
//     compact  true inside a problem card or a side panel (smaller type, no title)
// Also here: MORPHS (the library, in order), getMorph(id). The object mountMorph resolves to carries more than
// destroy(): { el, go(n), play(), step(), destroy() }, and the options take onStep(n) and autoplay as well.
//
// Pieces: engine.js (typeset a step, move its tokens), player.js (controls, values), calc.js (the checker's
// calculator), fmt.js (numbers as TeX), lib/*.js (the derivations). tools/check-morphs.mjs checks every step.
import { BASE } from './lib/base.js';
import { COMPLEX } from './lib/complex.js';
import { SERIES } from './lib/series.js';
import { CALCULUS } from './lib/calculus.js';
import { CONTOUR } from './lib/contour.js';
import { SEQUENCES } from './lib/sequences.js';
import { ELEMENTARY } from './lib/elementary.js';
import { PROOFS } from './lib/proofs.js';

export const MORPHS = Object.freeze([...BASE, ...COMPLEX, ...SERIES, ...CALCULUS, ...CONTOUR, ...SEQUENCES, ...ELEMENTARY, ...PROOFS]);
const BY_ID = new Map(MORPHS.map((m) => [m.id, m]));

export const hasMorph = (id) => BY_ID.has(String(id));
export const getMorph = (id) => BY_ID.get(String(id)) || null;

export async function mountMorph(host, id, opts = {}) {
  const morph = getMorph(id);
  if (!morph) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'This algebra animation is not in the library.';
    host.append(p);
    return { destroy() { p.remove(); } };
  }
  const { mountPlayer } = await import('./player.js');
  return mountPlayer(host, morph, opts);
}
