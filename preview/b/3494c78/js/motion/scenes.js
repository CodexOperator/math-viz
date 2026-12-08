// js/motion/scenes.js — every scene, by id. Pure: importing this file touches no DOM, so Node can read it
// (tools/check-moments.mjs does).
import { SCENES as NUMBERS } from './scenes/numbers.js';
import { SCENES as REAL } from './scenes/real.js';
import { SCENES as SEQUENCES } from './scenes/sequences.js';
import { SCENES as MAPS } from './scenes/maps.js';
import { SCENES as INTEGRALS } from './scenes/integrals.js';
import { SCENES as RH } from './scenes/rh.js';
import { SCENES as STEP_INTEGRALS } from './scenes/steps-integrals.js';
import { SCENES as STEP_SERIES } from './scenes/steps-series.js';
import { SCENES as STEP_MAPS } from './scenes/steps-maps.js';

export const SCENES = Object.freeze([...REAL, ...NUMBERS, ...MAPS, ...SEQUENCES, ...INTEGRALS, ...RH, ...STEP_INTEGRALS, ...STEP_SERIES, ...STEP_MAPS]);
const BY_ID = new Map(SCENES.map((s) => [s.id, s]));

export const getScene = (id) => BY_ID.get(id) || null;
export const sceneIds = () => SCENES.map((s) => s.id);
