// js/data/morph-links.js — "Watch the algebra": which equation morph shows a step, a trick or a concept. Pure data.
//
// Key: the same ref strings as js/data/moments.js ('concept:<id>', 'trick:<id>', 'proc:<id>/<n>', 'problem:<id>/<n>').
// Value: { morph, step, caption }
//   morph    a morph id from js/morph/ (the algebra agent defines them)
//   step     optional step of the morph to open on, counted from 1
//   caption  optional plain sentence
//
// Owner: the algebra agent. Read by js/core/step-extras.js, which opens the morph with mountMorph() from js/morph/index.js.
export const MORPH_LINKS = Object.freeze({});
