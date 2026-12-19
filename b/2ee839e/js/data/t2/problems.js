// js/data/t2/problems.js — every Test 2 problem: the professor's 23 review problems, the homework worked in tutoring,
// the lecture examples and extra practice. Pure data. Owner: CONTENT agent. Schema: ARCHITECTURE.md section 3.6.
// The problems live in five files; this module joins them in the order the bank shows them (review, homework,
// lecture and text, practice, then the coverage problems added after the round-1 review) and deep-freezes the result.
// Steps are in the professor's style: "Step 1: Bound the integrand …" with a short title per step.
// `check` is read by tools/check-math.mjs, which verifies the answer numerically. It is one spec or an array of specs.
import { deepFreeze } from '../util.js';
import { TOPICS, PRINT_OUTLINE } from '../topics.js';
import { REVIEW_PROBLEMS } from './problems-review.js';
import { HW_PROBLEMS } from './problems-hw.js';
import { LECTURE_PROBLEMS } from './problems-lecture.js';
import { PRACTICE_PROBLEMS } from './problems-practice.js';
import { COVERAGE_PROBLEMS } from './problems-coverage.js';

// `topic` (additive): a few words that name the problem, for headings. `print: 'outline'` (additive): the printed guide
// shows the step titles only; the site shows every step.
const withTopic = (p) => ({ ...p, ...(TOPICS[p.id] ? { topic: TOPICS[p.id] } : {}), ...(PRINT_OUTLINE.has(p.id) ? { print: 'outline' } : {}) });
export const PROBLEMS_T2 = deepFreeze([
  ...REVIEW_PROBLEMS,
  ...HW_PROBLEMS,
  ...LECTURE_PROBLEMS,
  ...PRACTICE_PROBLEMS,
  ...COVERAGE_PROBLEMS,
].map(withTopic));
