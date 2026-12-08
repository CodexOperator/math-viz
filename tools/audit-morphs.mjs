#!/usr/bin/env node
// tools/audit-morphs.mjs — how much happens in each move of each morph. Prints a ranked table and a summary by library.
//   node tools/audit-morphs.mjs            summary by library, then the 40 worst moves
//   node tools/audit-morphs.mjs --all      every move
//   node tools/audit-morphs.mjs --json     the numbers as JSON
// A move is one press of "next": from one line to the next (a beat, or a step without beats).
// The measure (js/morph/beats.js, diff): the two lines are cut into TeX tokens (spacing commands dropped), matched
// by longest common subsequence, and the unmatched runs are the changes. Runs at most GAP matched tokens apart are
// joined into one region ("raw" regions). Then regions inside the same focus key are one region (the focus is the
// move's own focus, or for a move without one, the keys whose piece changed). A move with two or more such regions
// changes two separate parts of the line: "more than one act", unless it is marked `pair` (one act done in two
// places, like both sides of an equation) and has exactly two. A step whose single move rewrites one tagged piece
// completely counts as one region by this measure even when the rewrite holds several acts, so the measure is a
// floor: the steps were also read by hand.
// Also listed: keys that change (new, gone or different pieces) and the number of changed tokens.
import { dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { diff, changedKeys, frames, focusRegions } = await import(resolve(root, 'js/morph/beats.js'));
const libArg = process.argv.indexOf('--lib');
const libDir = libArg > 0 ? resolve(process.argv[libArg + 1]) : resolve(root, 'js/morph/lib');  // --lib <dir>: audit another copy (an older commit)

export async function audit() {
  const rows = [];
  const libs = [];
  for (const f of readdirSync(libDir).filter((x) => x.endsWith('.js') && x !== 'tex-util.js').sort()) {
    const mod = await import(resolve(libDir, f));
    const list = Object.values(mod).find((v) => Array.isArray(v) && v.length && v[0].steps);
    if (!list) continue;
    const lib = basename(f, '.js');
    libs.push(lib);
    for (const m of list) {
      const fr = frames(m);
      for (let k = 1; k < fr.length; k++) {
        const A = fr[k - 1];
        const B = fr[k];
        const d = diff(A.sym, B.sym);
        const ck = changedKeys(A.sym, B.sym);
        const pair = !!B.spec.pair;
        const focus = B.focus.length ? B.focus : [...ck.now, ...ck.gone];
        const nfr = focusRegions(A.sym, B.sym, focus);
        // A beat marked `every` (one substitution at every place) or `fresh` (a new line) is one declared act.
        const multi = nfr >= 2 && !(pair && nfr === 2) && !B.spec.every && !B.spec.fresh;
        rows.push({ lib, id: m.id, step: B.si + 1, beat: B.bi + 1, beats: B.nb, raw: d.regions, regions: nfr, changed: d.changed, keys: ck.now.length + ck.gone.length, multi, split: B.nb > 1, fresh: !!B.spec.fresh, pair: pair && nfr === 2, every: !!B.spec.every });
      }
    }
  }
  return { rows, libs };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { rows, libs } = await audit();
  if (process.argv.includes('--json')) { console.log(JSON.stringify(rows)); process.exit(0); }
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`${pad('library', 12)} ${pad('morphs', 7)} ${pad('steps', 6)} ${pad('moves', 6)} ${pad('steps split', 12)} ${pad('moves >1 act', 13)} ${pad('steps with a move >1 act', 25)} declared: fresh / pair (2 places) / every`);
  const tot = { morphs: 0, steps: 0, moves: 0, split: 0, multi: 0, smulti: 0 };
  for (const lib of libs) {
    const r = rows.filter((x) => x.lib === lib);
    const morphs = new Set(r.map((x) => x.id)).size;
    const stepKeys = new Set(r.map((x) => `${x.id}/${x.step}`));
    const split = new Set(r.filter((x) => x.split).map((x) => `${x.id}/${x.step}`)).size;
    const multi = r.filter((x) => x.multi).length;
    const smulti = new Set(r.filter((x) => x.multi).map((x) => `${x.id}/${x.step}`)).size;
    const dec = ['fresh', 'pair', 'every'].map((k) => r.filter((x) => x[k]).length);
    tot.morphs += morphs; tot.steps += stepKeys.size; tot.moves += r.length; tot.split += split; tot.multi += multi; tot.smulti += smulti;
    tot.dec = (tot.dec || [0, 0, 0]).map((x, i) => x + dec[i]);
    console.log(`${pad(lib, 12)} ${pad(morphs, 7)} ${pad(stepKeys.size, 6)} ${pad(r.length, 6)} ${pad(split, 12)} ${pad(multi, 13)} ${pad(smulti, 25)} ${dec.join(' / ')}`);
  }
  console.log(`${pad('all', 12)} ${pad(tot.morphs, 7)} ${pad(tot.steps, 6)} ${pad(tot.moves, 6)} ${pad(tot.split, 12)} ${pad(tot.multi, 13)} ${pad(tot.smulti, 25)} ${(tot.dec || [0, 0, 0]).join(' / ')}`);
  console.log('(steps: steps after the first of each morph, which is where a move lands)');
  const worst = rows.filter((x) => x.multi).sort((p, q) => q.regions - p.regions || q.raw - p.raw || q.changed - p.changed);
  const show = process.argv.includes('--all') ? rows : worst.slice(0, 40);
  console.log(`\n${process.argv.includes('--all') ? 'every move' : 'the worst moves'}: focus regions / raw regions / changed tokens / changed keys`);
  for (const x of show) console.log(`  ${pad(x.lib, 11)} ${pad(`${x.id} ${x.step}${x.beats > 1 ? `.${x.beat}` : ''}`, 30)} ${pad(x.regions, 3)} ${pad(x.raw, 3)} ${pad(x.changed, 4)} ${x.keys}${x.multi ? '  >1 act' : ''}`);
}
