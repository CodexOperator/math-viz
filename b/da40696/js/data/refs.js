// js/data/refs.js — the seam between the renderer and the content tables. Pure: no DOM, no data. Importable from Node.
//
// js/core/rich.js draws a chip for a Ref ('concept:exp-polar'). It used to import resolveRef from js/data/index.js,
// which made every page that draws any text fetch every dataset. Now js/data/index.js hands its resolveRef to
// setRefResolver() when it is evaluated, and rich.js asks here.
//
// Every module that calls refChip() or refRow() imports js/data/index.js itself (tools/check-data.mjs checks that), so
// the resolver is always set by the time a chip is drawn. Before that, resolveRef() answers null and the chip is
// skipped, the same as a dangling ref.
let resolver = null;

export function setRefResolver(fn) {
  resolver = typeof fn === 'function' ? fn : null;
}

// 'concept:exp-polar' -> { kind, id, item, title, route }, or null when no data module has been loaded.
export function resolveRef(ref) {
  return resolver ? resolver(ref) : null;
}
