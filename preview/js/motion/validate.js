// js/motion/validate.js — check js/data/moments.js against the data and the scenes. Pure: no DOM. Importable from Node.
//
//   validateMoments() -> { errors: string[], warnings: string[], coverage: { concepts, tricks, steps, problemSteps } }
//     errors    a key that does not resolve, a scene or preset that does not exist, a t off the scene's clock,
//               a missing caption, or a frame that throws when drawn
//     coverage  each entry is { have, total, missing: string[] }
// tools/check-moments.mjs prints this. js/data/index.js validate() could call it too; it does not today.
import { CONCEPTS, RH_CONCEPTS, TRICKS, RH_TRICKS, PROCEDURES, get } from '../data/index.js';
import { MOMENTS } from '../data/moments.js';
import { getScene } from './scenes.js';
import { resolvePreset } from './scene.js';
import { renderScene } from './paint.js';

// A canvas context that accepts every call. Enough to run a scene's draw() and catch exceptions.
function nullContext() {
  const store = {};
  return new Proxy(store, {
    get(o, k) {
      if (k === 'measureText') return (s) => ({ width: String(s).length * 6 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k in o) return o[k];
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
}

export function validateMoments() {
  const errors = [], warnings = [];
  const concepts = new Set([...CONCEPTS, ...RH_CONCEPTS].map((c) => c.id));
  const tricks = new Set([...TRICKS, ...RH_TRICKS].map((t) => t.id));
  const procs = new Map(PROCEDURES.map((p) => [p.id, (p.steps || []).length]));

  for (const [key, mo] of Object.entries(MOMENTS)) {
    const at = key.indexOf(':');
    const kind = key.slice(0, at), rest = key.slice(at + 1);
    if (kind === 'concept') { if (!concepts.has(rest)) errors.push(`${key}: no such concept`); }
    else if (kind === 'trick') { if (!tricks.has(rest)) errors.push(`${key}: no such trick`); }
    else if (kind === 'proc' || kind === 'problem') {
      const cut = rest.lastIndexOf('/');
      const id = rest.slice(0, cut), n = Number(rest.slice(cut + 1));
      const steps = kind === 'proc' ? procs.get(id) : ((get('problem', id) || {}).steps || []).length || undefined;
      if (cut < 0 || !Number.isInteger(n)) errors.push(`${key}: the key needs the form ${kind}:<id>/<n>`);
      else if (steps === undefined) errors.push(`${key}: no such ${kind === 'proc' ? 'procedure' : 'problem'}`);
      else if (n < 1 || n > steps) errors.push(`${key}: step ${n} is out of range (1 to ${steps})`);
    } else errors.push(`${key}: unknown kind "${kind}"`);

    if (!mo || typeof mo !== 'object') { errors.push(`${key}: the value is not a moment`); continue; }
    const scene = getScene(mo.scene);
    if (!scene) { errors.push(`${key}: no scene "${mo.scene}"`); continue; }
    let preset = null;
    try { preset = resolvePreset(scene, mo.preset); } catch (e) { errors.push(`${key}: ${e.message}`); continue; }
    if (typeof mo.t !== 'number' || !(mo.t >= 0 && mo.t <= scene.duration)) errors.push(`${key}: t = ${mo.t} is off the clock of ${scene.id} (0 to ${scene.duration})`);
    if (mo.span != null && !(mo.span > 0 && mo.span <= scene.duration / 2)) errors.push(`${key}: span = ${mo.span} is not usable`);
    if (typeof mo.caption !== 'string' || mo.caption.trim().length < 12) errors.push(`${key}: the caption is missing`);
    else if (mo.caption.length > 190) warnings.push(`${key}: the caption is long (${mo.caption.length} characters)`);
    const span = mo.span || 0.6;
    for (const t of [mo.t - span, mo.t, mo.t + span]) {
      const tt = Math.max(0, Math.min(scene.duration, t));
      try {
        renderScene(scene, nullContext(), 640, 400, tt, preset, {});
        renderScene(scene, nullContext(), 176, 72, tt, preset, { mini: true });
      } catch (e) { errors.push(`${key}: ${scene.id} throws at t = ${tt.toFixed(2)}: ${e.message}`); break; }
    }
  }

  const cover = (refs) => {
    const missing = refs.filter((r) => !MOMENTS[r]);
    return { have: refs.length - missing.length, total: refs.length, missing };
  };
  const stepRefs = PROCEDURES.flatMap((p) => (p.steps || []).map((_, i) => `proc:${p.id}/${i + 1}`));
  const exampleRefs = PROCEDURES.flatMap((p) => {
    const ex = p.example ? get('problem', p.example) : null;
    return ex ? (ex.steps || []).map((_, i) => `problem:${ex.id}/${i + 1}`) : [];
  });
  const coverage = {
    concepts: cover([...concepts].map((id) => `concept:${id}`)),
    tricks: cover([...tricks].map((id) => `trick:${id}`)),
    steps: cover(stepRefs),
    exampleProblemSteps: cover(exampleRefs),
    problemSteps: { have: Object.keys(MOMENTS).filter((k) => k.startsWith('problem:')).length },
  };
  return { errors, warnings, coverage };
}
