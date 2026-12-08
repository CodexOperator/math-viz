// js/motion/story-scenes.js — every story scene, by id. Pure: Node imports it (tools/check-stories.mjs).
// A story scene is a motion-atlas scene (js/motion/scene.js) with a few more fields (js/motion/scenes/story-kit.js).
// They are kept out of js/motion/scenes.js so the moment player never loads them.
import { SCENES as ADDRESSES } from './scenes/story-addresses.js';
import { SCENES as STAIRCASE } from './scenes/story-staircase.js';
import { SCENES as MOTION } from './scenes/story-motion.js';
import { SCENES as ZOOM } from './scenes/story-zoom.js';
import { SCENES as SHADOWS } from './scenes/story-shadows.js';

export const STORY_SCENES = Object.freeze([...ADDRESSES, ...STAIRCASE, ...MOTION, ...ZOOM, ...SHADOWS]);
const BY_ID = new Map(STORY_SCENES.map((s) => [s.id, s]));
export const getStoryScene = (id) => BY_ID.get(id) || null;
