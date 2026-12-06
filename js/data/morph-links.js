// js/data/morph-links.js — "Watch the algebra": which equation morph shows a step, a trick or a concept. Pure data.
//
// Key: the same ref strings as js/data/moments.js ('concept:<id>', 'trick:<id>', 'proc:<id>/<n>', 'problem:<id>/<n>').
// Value: { morph, step, node, family, caption }
//   morph    a morph id from js/morph/ (the algebra agent defines them); may be left out when only node is given
//   step     optional step of the morph to open on, counted from 1
//   node     optional node of the algebra map; its route is 'algebra-<node>'
//   family   optional id from ALGEBRA_FAMILIES: the colour family the item belongs to
//   caption  optional plain sentence
//
// Owner: the algebra agent. Read by js/core/step-extras.js, which opens the morph with mountMorph() from js/morph/index.js.
export const MORPH_LINKS = Object.freeze({});

// The colour families of the algebra map, in order: { id, name, tone, blurb }. tone is a CSS custom property name such
// as '--polar' or one the algebra agent adds. The mind map's Algebra lens colours its bubbles with these.
export const ALGEBRA_FAMILIES = Object.freeze([]);
