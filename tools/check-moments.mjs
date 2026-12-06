#!/usr/bin/env node
// tools/check-moments.mjs — check js/data/moments.js.
//   node tools/check-moments.mjs            print errors, warnings and coverage; exit 1 on an error
//   node tools/check-moments.mjs --quiet    print one line
//   node tools/check-moments.mjs --strict   also exit 1 when a concept, a trick or a procedure step has no moment
// Every key must resolve to a concept, a trick, a procedure step or a problem step. Every scene id and preset must
// exist, every t must be on the scene's clock, and the frames around t must draw without throwing.
import { validateMoments } from '../js/motion/validate.js';
import { sceneIds } from '../js/motion/scenes.js';
import { MOMENTS } from '../js/data/moments.js';

const quiet = process.argv.includes('--quiet');
const strict = process.argv.includes('--strict');
const { errors, warnings, coverage } = validateMoments();
const used = new Set(Object.values(MOMENTS).map((m) => m.scene));
const unused = sceneIds().filter((id) => !used.has(id));
const pct = (c) => `${c.have}/${c.total}`;
const line = `moments: ${Object.keys(MOMENTS).length} · concepts ${pct(coverage.concepts)} · tricks ${pct(coverage.tricks)} · procedure steps ${pct(coverage.steps)} · problem steps ${coverage.problemSteps.have} (example problems ${pct(coverage.exampleProblemSteps)}) · scenes used ${used.size}/${sceneIds().length} · ${errors.length} errors · ${warnings.length} warnings`;

if (!quiet) {
  for (const e of errors) console.log(`error    ${e}`);
  for (const w of warnings) console.log(`warning  ${w}`);
  for (const k of ['concepts', 'tricks', 'steps']) if (coverage[k].missing.length) console.log(`no moment yet (${k}): ${coverage[k].missing.join(', ')}`);
  if (unused.length) console.log(`scenes no moment uses: ${unused.join(', ')}`);
}
console.log(line);
const gaps = coverage.concepts.missing.length + coverage.tricks.missing.length + coverage.steps.missing.length;
process.exit(errors.length || (strict && gaps) ? 1 : 0);
