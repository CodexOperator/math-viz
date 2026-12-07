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
import { getScene } from '../js/motion/scenes.js';
import { resolvePreset } from '../js/motion/scene.js';
import { pathIntData, mlAreaData, twoCutsData } from '../js/motion/scenes/steps-integrals.js';
import { SEQ, seqData, COEF, testNumber } from '../js/motion/scenes/steps-series.js';
import { curveImageData, approachLimit } from '../js/motion/scenes/steps-maps.js';
import { T_INTEGRANDS } from '../js/motion/scenes/integrals.js';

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
// ---- step pictures: the numbers a scene shows are the numbers of the mathematics (tolerances in the messages).
const fails = [];
let numeric = 0;
const near = (a, b, tol) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;
const expect = (ok, what) => { numeric++; if (!ok) fails.push(what); };
// "2π", "4π", "√5", "1/(2√5)", "3": the labels the pictures print beside a number.
const LABELS = { '2π': 2 * Math.PI, '4π': 4 * Math.PI, '1': 1, '2': 2, '3': 3, '5': 5, '√5': Math.sqrt(5), '√13': Math.sqrt(13), '√17': Math.sqrt(17), '1/(2√5)': 1 / (2 * Math.sqrt(5)) };
const seen = new Set();
for (const [key, mo] of Object.entries(MOMENTS)) {
  const scene = getScene(mo.scene);
  if (!scene) continue;
  let p;
  try { p = resolvePreset(scene, mo.preset); } catch { continue; }
  const tag = `${mo.scene}|${JSON.stringify(p)}`;
  if (seen.has(tag)) continue;
  seen.add(tag);
  if (mo.scene === 'path-int') {
    const D = pathIntData(p);
    if (p.exact) expect(near(D.value, p.exact, 1e-6), `${key}: ∫ f dz along the path is ${D.value}, the picture says ${p.exact}`);
    if (p.exact2) expect(near(D.value2, p.exact2, 1e-6), `${key}: ∫ f dz along the second path is ${D.value2}, the picture says ${p.exact2}`);
    if (p.outer) expect(near(D.outerValue, D.value, 1e-6), `${key}: the slid loop gives ${D.value} but the original loop gives ${D.outerValue}`);
    // Cauchy-Goursat: a closed loop with no marked point inside must give 0, and the preset must say so.
    if (D.a.path.closed && !p.outer && D.poles.every((q) => !q.inside) && p.fn !== 'conj') expect(near(D.value, [0, 0], 1e-6), `${key}: nothing singular inside, yet the total is ${D.value}`);
    const last = D.a.run.tot[D.a.run.tot.length - 1];
    expect(near(last, D.value, 1e-4), `${key}: the drawn running total ends at ${last}, the integral is ${D.value}`);
  } else if (mo.scene === 'ml-area') {
    const D = mlAreaData(p);
    expect(D.max <= p.M * (1 + 1e-9), `${key}: |f| reaches ${D.max} on the path, above M = ${p.M}`);
    expect(Math.hypot(...D.value) <= D.area + 1e-9 && D.area <= p.M * D.L + 1e-9, `${key}: |∫ f dz| ≤ ∫|f||dz| ≤ ML fails (${Math.hypot(...D.value)}, ${D.area}, ${p.M * D.L})`);
    expect(Math.abs(LABELS[p.Lsay] - D.L) < 1e-9, `${key}: the length label "${p.Lsay}" is not the length ${D.L}`);
    expect(Math.abs(LABELS[p.Msay] - p.M) < 1e-12, `${key}: the label "${p.Msay}" is not M = ${p.M}`);
  } else if (mo.scene === 'seq-terms') {
    const S = SEQ[p.seq];
    const { terms } = seqData(p);
    if (S.lim) expect(near(S.z(S.n0 + 1e6, p), S.lim, 2e-3) || near(terms[terms.length - 1], S.lim, 2e-3), `${key}: the terms of ${p.seq} do not approach the stated limit ${S.lim}`);
    else if (S.clusters) {
      expect(S.clusters.every((c) => terms.slice(0, 100).some((z) => near(z, c, 1e-9))), `${key}: a stated resting place of ${p.seq} is never visited`);
      expect(terms.every((z) => S.clusters.some((c) => near(z, c, 1e-9))), `${key}: a term of ${p.seq} is at none of the stated places`);
      expect(S.clusters.length > 1, `${key}: one resting place would be a limit`);
    } else if (S.note) expect(terms.slice(0, 20).every((z) => Math.abs(Math.hypot(...z) - 1) < 1e-9), `${key}: ${p.seq} leaves the unit circle`);
    else expect(!(Math.hypot(...terms[40]) < 1e6), `${key}: ${p.seq} is said to leave every disk but stays small`);
  } else if (mo.scene === 'ratio-test') {
    const C = COEF[p.coef];
    const big = testNumber(C, 4000, 1);
    expect(C.L0 === 0 ? big < 1e-3 : C.L0 === Infinity ? big > 1e3 : Math.abs(big / C.L0 - 1) < 2e-3, `${key}: the test number of ${p.coef} at n = 4000 is ${big}, the stated limit is ${C.L0}`);
    const rho = C.L0 === 0 ? Infinity : C.L0 === Infinity ? 0 : Math.pow(1 / C.L0, 1 / (C.k || 1));
    expect(rho === C.rho || Math.abs(rho / C.rho - 1) < 1e-12, `${key}: the drawn radius ${C.rho} is not 1/L = ${rho}`);
    if (C.term) {
      let at = [0, 0];
      for (let n = 0; n < 120; n++) { const z = C.term(n); at = [at[0] + z[0], at[1] + z[1]]; }
      expect(near(at, C.sum, 1e-9), `${key}: the walk of ${p.coef} ends at ${at}, its sum is ${C.sum}`);
      for (const n of [1, 2, 5, 9]) expect(Math.abs(Math.hypot(...C.term(n + 1)) / Math.hypot(...C.term(n)) - testNumber(C, n, 1)) < 1e-9, `${key}: the bars of ${p.coef} are not the ratios of its steps (n = ${n})`);
    }
  } else if (mo.scene === 'disc-points') {
    for (const q of p.pts) if (q.dsay) expect(Math.abs(LABELS[q.dsay] - Math.hypot(q.z[0] - p.c[0], q.z[1] - p.c[1])) < 1e-9, `${key}: the label "${q.dsay}" is not the distance to ${q.label}`);
    if (p.rsay) expect(Math.abs(LABELS[p.rsay] - p.r) < 1e-9, `${key}: the label "${p.rsay}" is not the radius ${p.r}`);
  } else if (mo.scene === 'curve-image') {
    const D = curveImageData(p);
    if (p.claim) expect(D.gap < 1e-9, `${key}: the image misses the stated curve by ${D.gap}`);
  } else if (mo.scene === 'approach') {
    p.ways.forEach((w, i) => expect(near(approachLimit(p, w), p.lims[i], 1e-5), `${key}: ${w} ends at ${approachLimit(p, w)}, the picture says ${p.lims[i]}`));
  }
}
// The deformation proof: each cut piece gives 0, the two loops give the same number, and that number is 2πi·e⁰.
{
  const D = twoCutsData();
  expect(near(D.k1.value, [0, 0], 1e-6) && near(D.k2.value, [0, 0], 1e-6), `two-cuts: the pieces give ${D.k1.value} and ${D.k2.value}, not 0`);
  expect(near(D.c1.value, D.c2.value, 1e-6) && near(D.c2.value, [0, 2 * Math.PI], 1e-6), `two-cuts: the loops give ${D.c1.value} and ${D.c2.value}`);
}
// ∫ f(t) dt for every integrand of the tintegral scene (Simpson, 2000 steps) against its stated value.
for (const [kind, F] of Object.entries(T_INTEGRANDS)) {
  const n = 2000, h = (F.b - F.a) / n;
  let s = [0, 0];
  for (let i = 0; i <= n; i++) { const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; const v = F.f(F.a + i * h); s = [s[0] + w * v[0], s[1] + w * v[1]]; }
  s = [(s[0] * h) / 3, (s[1] * h) / 3];
  expect(near(s, F.exact, 1e-9), `tintegral ${kind}: ∫ is ${s}, the scene says ${F.exact}`);
}
if (!quiet) for (const f of fails) console.log(`wrong    ${f}`);
console.log(line);
console.log(`step pictures: ${numeric} numeric checks, ${fails.length} failed`);
if (fails.length) process.exit(1);
const gaps = coverage.concepts.missing.length + coverage.tricks.missing.length + coverage.steps.missing.length;
process.exit(errors.length || (strict && gaps) ? 1 : 0);
