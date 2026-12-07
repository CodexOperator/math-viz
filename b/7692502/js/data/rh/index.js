// js/data/rh/index.js — joins the Riemann Hypothesis focus data. Pure data, no DOM. Owner: CONTENT agent.
// Stations should import through js/data/index.js (which re-exports everything here), not from this folder.
import { RH_LEVELS, RH_CONCEPTS } from './concepts.js';
import { RH_STORY, RH_PARTS, RH_SPINE, RH_PLACES } from './places.js';
import { RH_TRICKS } from './tricks.js';
import { RH_PROBLEMS } from './problems.js';
import { RH_PROOF, RH_PROOF_TYPES } from './proof.js';
import { RH_STATUS, RH_SOURCES } from './status.js';
import { RH_GUIDE, RH_GUIDE_META } from './guide.js';

export { RH_LEVELS, RH_CONCEPTS, RH_STORY, RH_PARTS, RH_SPINE, RH_PLACES, RH_TRICKS, RH_PROBLEMS, RH_PROOF, RH_PROOF_TYPES,
  RH_STATUS, RH_SOURCES, RH_GUIDE, RH_GUIDE_META };

// kind -> rows, the same kinds as the course tables in js/data/index.js. There are no RH procedures.
export const RH_TABLES = Object.freeze({
  concept: RH_CONCEPTS, trick: RH_TRICKS, proc: Object.freeze([]), proof: RH_PROOF_TYPES, place: RH_PLACES, guide: RH_GUIDE, problem: RH_PROBLEMS,
});
