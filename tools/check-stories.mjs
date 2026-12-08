#!/usr/bin/env node
// tools/check-stories.mjs — check the stories (js/data/stories.js) and their scenes (js/motion/story-scenes.js).
//   node tools/check-stories.mjs            one summary line; failures and the trimmed words listed above it
//   node tools/check-stories.mjs --words    also print, per chapter, the spoken words it leaves out on purpose
//
// It checks:
//   * every story names a real station, has chapters, and every chapter has a scene and non-empty words;
//   * chapter times increase, and each scene draws, finite and the same twice, at sampled times, both sizes;
//   * every content word of every caption cue of the old narration (media/narration/<id>.vtt) is in the chapter's
//     words filled with the story's own numbers, or listed as trimmed; every cue is covered by a chapter;
//   * every {slot} in the words is a number the scene computes; dragging and picking give finite numbers;
//   * the numbers each picture claims (the numeric checks at the end, one block per story).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STORIES } from '../js/data/stories.js';
import { STATIONS, STATIONS_T2, STATIONS_RH } from '../js/registry.js';
import { STORY_SCENES, getStoryScene } from '../js/motion/story-scenes.js';
import { timeline, fillText, plainText, cueCoverage, parseVtt, chapterParams } from '../js/motion/story-core.js';
import { renderScene } from '../js/motion/paint.js';
import { NUMERIC } from './story-numbers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const showWords = process.argv.includes('--words');
let checks = 0;
const fails = [];
const ok = (cond, msg) => { checks++; if (!cond) fails.push(msg); return !!cond; };

// A canvas context that accepts every call and records what was drawn, so two draws can be compared.
function recorder() {
  const log = [];
  const store = {};
  const ctx = new Proxy(store, {
    get(o, k) {
      if (k === 'measureText') return (s) => ({ width: String(s).length * 7 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k === 'createImageData') return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
      if (k in o) return o[k];
      return (...args) => { log.push([k, ...args.map((a) => (typeof a === 'number' ? Math.round(a * 1000) / 1000 : typeof a === 'object' ? '' : a))]); };
    },
    set(o, k, v) { o[k] = v; log.push(['=', k, v]); return true; },
  });
  return { ctx, log };
}
const finite = (log) => log.every((e) => e.every((a) => typeof a !== 'number' || Number.isFinite(a)));

const stationIds = new Set([...STATIONS, ...STATIONS_T2, ...STATIONS_RH].map((s) => s.id));
const trimmedReport = [];
let chapters = 0;

for (const story of STORIES) {
  const where = `story ${story.id}`;
  ok(stationIds.has(story.station), `${where}: no station "${story.station}"`);
  ok(Array.isArray(story.chapters) && story.chapters.length > 1, `${where}: needs chapters`);
  ok(typeof story.title === 'string' && story.title.length > 3, `${where}: no title`);
  const tl = timeline(story);
  for (let i = 1; i < tl.starts.length; i++) ok(tl.starts[i] > tl.starts[i - 1], `${where}: chapter ${i + 1} does not start after chapter ${i}`);
  ok(tl.total > 0, `${where}: no length`);

  // The script, cue by cue.
  const vttPath = path.join(root, 'media', 'narration', `${story.id}.vtt`);
  const cues = fs.existsSync(vttPath) ? parseVtt(fs.readFileSync(vttPath, 'utf8')) : null;
  if (story.script !== false) ok(cues && cues.length > 0, `${where}: no script at media/narration/${story.id}.vtt`);
  const covered = new Set();

  story.chapters.forEach((ch, i) => {
    chapters++;
    const at = `${where} chapter ${i + 1} (${ch.title})`;
    const scene = getStoryScene(ch.scene);
    if (!ok(!!scene, `${at}: no scene "${ch.scene}"`)) return;
    ok(typeof ch.title === 'string' && ch.title.trim().length > 2, `${at}: no title`);
    ok(typeof ch.text === 'string' && ch.text.trim().length > 20, `${at}: the words are missing`);
    const p = chapterParams(scene, null);
    const facts = scene.facts ? scene.facts(p) : {};
    for (const part of fillText(ch.text, facts)) if (part.slot) ok(!part.text.startsWith('{'), `${at}: {${part.slot}} is not a number the scene computes`);
    const words = plainText(ch.text, facts);
    if (scene.live) ok(typeof scene.live(p) === 'string' && !/NaN|undefined|Infinity/.test(scene.live(p)), `${at}: the numbers line does not compute`);

    // Draws, finite and deterministic, at sampled times, big and small.
    const D = scene.duration;
    ok(D > 0 && Number.isFinite(D), `${at}: no duration`);
    if (scene.still != null) ok(scene.still >= 0 && scene.still <= D, `${at}: still frame off the clock`);
    for (const k of [0, 0.13, 0.31, 0.5, 0.77, 1]) {
      const t = D * k;
      for (const [w, h, mini] of [[720, 420, false], [390, 600, false], [176, 72, true]]) {
        const A = recorder(), B = recorder();
        try {
          renderScene(scene, A.ctx, w, h, t, p, { mini });
          renderScene(scene, B.ctx, w, h, t, p, { mini });
          ok(finite(A.log), `${at}: a number that is not finite at t = ${t.toFixed(2)} (${w}x${h})`);
          ok(JSON.stringify(A.log) === JSON.stringify(B.log), `${at}: not the same frame twice at t = ${t.toFixed(2)}`);
        } catch (e) { ok(false, `${at}: throws at t = ${t.toFixed(2)}: ${e.stack || e.message}`); }
      }
    }
    // What the student can grab or pick keeps every number finite.
    for (const d of scene.drag || []) {
      for (const z of [[0.7, 0.4], [-1.3, -0.6], [0.001, 0.002], [2.5, 1.5]]) {
        const q = { ...p, ...d.set(p, z) };
        const A = recorder();
        try {
          renderScene(scene, A.ctx, 720, 420, scene.still ?? D, q, {});
          ok(finite(A.log), `${at}: dragging ${d.key} to ${z} gives a number that is not finite`);
          // A sum is written with its own sign: never "+ −2" on the picture or in the numbers line.
          const drawn = A.log.filter((e) => e[0] === 'fillText').map((e) => String(e[1])).join(' | ') + ' | ' + (scene.live ? scene.live(q) : '');
          ok(!/[+−]\s*[−-]\s*\d/.test(drawn), `${at}: dragging ${d.key} to ${z} shows a doubled sign: ${(drawn.match(/.{0,30}[+−]\s*[−-]\s*\d.{0,10}/) || [''])[0]}`);
        } catch (e) { ok(false, `${at}: dragging ${d.key} to ${z} throws: ${e.message}`); }
        const at2 = d.at(q);
        ok(Number.isFinite(at2[0]) && Number.isFinite(at2[1]), `${at}: the handle ${d.key} is lost after a drag`);
        if (scene.facts) ok(Object.values(scene.facts(q)).every((v) => typeof v === 'string' && !/NaN|undefined/.test(v)), `${at}: the words do not compute after dragging ${d.key}`);
      }
    }
    for (const c of scene.chips || []) {
      ok(c.options.length > 1, `${at}: a choice with one option`);
      for (const o of c.options) {
        const q = { ...p, [c.key]: o.value };
        const A = recorder();
        try { renderScene(scene, A.ctx, 720, 420, scene.still ?? D, q, {}); ok(finite(A.log), `${at}: picking ${o.label} gives a number that is not finite`); } catch (e) { ok(false, `${at}: picking ${o.label} throws: ${e.message}`); }
      }
      ok(c.options.some((o) => JSON.stringify(o.value) === JSON.stringify(p[c.key])), `${at}: the story's own ${c.key} is not one of the options`);
    }

    // The words of the script.
    if (cues) {
      ok(Array.isArray(ch.cues) && ch.cues.length > 0, `${at}: names no cue of the script`);
      const said = (ch.cues || []).map((n) => cues.find((c) => c.n === n)).filter(Boolean);
      ok(said.length === (ch.cues || []).length, `${at}: names a cue the script does not have`);
      for (const c of said) {
        covered.add(c.n);
        const cov = cueCoverage(c.text, words, ch.trimmed || []);
        ok(cov.missing.length === 0, `${at}: cue ${c.n} words missing from the text: ${cov.missing.join(', ')}`);
        if (cov.dropped.length) trimmedReport.push(`${story.id} ${i + 1} (${ch.title}): ${cov.dropped.join(', ')}`);
      }
    }
  });
  if (cues) for (const c of cues) ok(covered.has(c.n), `${where}: cue ${c.n} of the script is in no chapter`);
}
ok(new Set(STORY_SCENES.map((s) => s.id)).size === STORY_SCENES.length, 'two story scenes share an id');

// The numbers each picture claims.
let numeric = 0;
for (const [name, fn] of Object.entries(NUMERIC)) {
  const res = fn();
  for (const [cond, msg] of res) { numeric++; ok(cond, `${name}: ${msg}`); }
}

if (showWords) for (const l of trimmedReport) console.log(`trimmed  ${l}`);
for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`stories: ${STORIES.length} stories, ${chapters} chapters, ${STORY_SCENES.length} scenes, ${numeric} numeric checks · ${checks - fails.length}/${checks} passed`);
process.exit(fails.length ? 1 : 0);
