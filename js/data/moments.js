// js/data/moments.js — "See it move": where a step, a trick or a concept happens inside an animation. Pure data.
//
// Key: a ref string.
//   'concept:<conceptId>'       a bubble of the mind map (CONCEPTS and RH_CONCEPTS)
//   'trick:<trickId>'           one of the tricks (TRICKS and RH_TRICKS)
//   'proc:<procedureId>/<n>'    step n of a procedure, counted from 1
//   'problem:<problemId>/<n>'   step n of a worked problem, counted from 1
// Value: { scene, preset, t, span, caption }
//   scene    a scene id from js/motion/ (the motion agent defines them)
//   preset   optional numbers for the scene (which function, which point, ...)
//   t        the moment, in seconds on the scene's clock
//   span     optional half-width, in seconds, of the forward-and-back loop around t (default 0.6)
//   caption  one plain sentence: what to look at
//
// Owner: the motion agent. Read by js/core/step-extras.js.
export const MOMENTS = Object.freeze({});
