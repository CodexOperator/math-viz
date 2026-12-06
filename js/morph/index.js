// js/morph/index.js — equation morphs: the algebra moves, step by step.
//
// CONTRACT. js/core/step-extras.js and the algebra map call these names. Keep the names and the shapes.
//   hasMorph(id)                                   -> boolean
//   mountMorph(host, id, { step, compact })        -> Promise<{ destroy() }>
//     host     an element to draw into (the morph owns its contents until destroy())
//     step     optional step to open on, counted from 1
//     compact  true inside a problem card or a side panel (smaller type, no title)
//
// This first version is a placeholder. The algebra agent replaces it.

export const hasMorph = () => false;

export async function mountMorph(host) {
  const p = document.createElement('p');
  p.className = 'muted';
  p.textContent = 'This algebra animation is not built yet.';
  host.append(p);
  return { destroy() { p.remove(); } };
}
