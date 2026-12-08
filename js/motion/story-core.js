// js/motion/story-core.js — the pure parts of a story: its timeline, its words and its numbers. No DOM. Node imports it
// (tools/check-stories.mjs does).
//
// A story (js/data/stories.js) is a list of chapters. Each chapter names a scene (js/motion/story-scenes.js), a pure
// function of time like every motion-atlas scene. The chapters play one after another on one clock.
//
//   timeline(story)            -> { starts, ends, total, scenes }   chapter i runs from starts[i] to ends[i]
//   chapterAt(tl, t)           -> index of the chapter that is on at story time t
//   stillOf(tl, i)             -> the story time of chapter i's finished frame (what reduced motion shows)
//   chapterParams(scene, over) -> the scene's numbers with the student's changes on top
//   fillText(text, facts)      -> [{ text } | { slot, text }] parts; a {name} in the words is a number the scene computed
//   plainText(text, facts)     -> the same as one string
//   spoken(str)                -> the words a voice should say for a string with symbols in it (√3 -> "root 3")
//   wordsOf(str)               -> the content words of a string, symbols spelled out, numbers as digits
//   cueCoverage(cue, text, trimmed) -> { missing: [...], dropped: [...] } every content word of a caption cue must be in
//                                     the chapter's words, or listed as trimmed on purpose
//   parseVtt(str)              -> [{ n, start, end, text }]
//   exact(x)                   -> a short exact name for a number where there is one (√3, 2√2, 1/2, 120), else 2 decimals
import { getStoryScene } from './story-scenes.js';
export { exact, exactC, deg } from './story-num.js';

export function timeline(story) {
  const scenes = story.chapters.map((c) => getStoryScene(c.scene));
  const starts = [], ends = [];
  let at = 0;
  for (const s of scenes) {
    starts.push(at);
    at += s ? s.duration : 0;
    ends.push(at);
  }
  return Object.freeze({ starts, ends, total: at, scenes });
}

export function chapterAt(tl, t) {
  for (let i = tl.starts.length - 1; i >= 0; i--) if (t >= tl.starts[i] - 1e-9) return i;
  return 0;
}

// The finished frame of a chapter: the scene's own `still` time, or just before its end.
export function stillOf(tl, i) {
  const s = tl.scenes[i];
  const local = s && Number.isFinite(s.still) ? s.still : (s ? s.duration - 0.02 : 0);
  return tl.starts[i] + Math.max(0, local);
}

export function chapterParams(scene, over) {
  return { ...(scene.defaults || {}), ...(over || {}) };
}

// ---------------------------------------------------------------- words

export function fillText(text, facts) {
  const out = [];
  const re = /\{(\w+)\}/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    const v = facts && Object.prototype.hasOwnProperty.call(facts, m[1]) ? String(facts[m[1]]) : `{${m[1]}}`;
    out.push({ slot: m[1], text: v });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
export const plainText = (text, facts) => fillText(text, facts).map((p) => p.text).join('');

// Symbols as words. Order matters: longer marks first.
const SAY = [
  [/f′/g, 'f prime '], [/′/g, ' prime '], [/₀/g, ' zero '], [/_x/g, ' sub x '], [/_y/g, ' sub y '],
  [/\^\{?[−-]2iφ\}?/g, ' to the minus 2 i phi '], [/\^\{?iθ\}?/g, ' to the i theta '], [/\^\{?(\d+)\}?/g, ' to the $1 '],
  [/²/g, ' squared '], [/√/g, ' root '], [/°/g, ' degrees '], [/π/g, ' pi '], [/θ/g, ' theta '], [/φ/g, ' phi '], [/ρ/g, ' rho '], [/Δ/g, ' delta '],
  [/≈/g, ' about '], [/×/g, ' times '], [/·/g, ' times '], [/=/g, ' equals '], [/\+/g, ' plus '], [/(^|[\s(])[−-](?=[\d.]|[a-zA-Z√(])/g, '$1minus '],
  [/[−]/g, ' minus '], [/\|([^|]+)\|/g, ' the size of $1 '], [/z̄/g, 'z bar'], [/∞/g, ' infinity '], [/\//g, ' over '],
  [/\bcos\b/g, 'cosine'], [/\bsin\b/g, 'sine'], [/\btan\b/g, 'tan'], [/\bRe\b/g, 'Re'], [/\bIm\b/g, 'Im'],
];
export function spoken(str) {
  let s = String(str);
  for (const [re, w] of SAY) s = s.replace(re, w);
  return s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}

const NUMBER_WORDS = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12',
  second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', eighth: '8', tenth: '10', twelfth: '12' };
// Small words that carry no content: a missing one is not a change of meaning.
const FILLER = new Set(('a an and the of is it its that this these those so now here there then with are to in on at by for ' +
  'we you your our as be was were from up down into out or but not no do does what which who how why when where once ' +
  'every each all just only same new same over under far away close look watch see').split(' '));

export function wordsOf(str) {
  const s = spoken(str).toLowerCase().replace(/[’']/g, '').replace(/(\d)([a-z])/g, '$1 $2').replace(/[^a-z0-9.]+/g, ' ');
  const out = [];
  for (let w of s.split(' ')) {
    w = w.replace(/^\.+|\.+$/g, '');
    if (!w) continue;
    if (NUMBER_WORDS[w]) w = NUMBER_WORDS[w];
    if (w.endsWith('s') && w.length > 3 && !/ss$/.test(w)) w = w.slice(0, -1); // plurals match singulars
    out.push(w);
  }
  return out;
}
const isContent = (w) => !FILLER.has(w) && (w.length > 2 || /^\d/.test(w));

export function cueCoverage(cue, text, trimmed = []) {
  const have = new Set(wordsOf(text));
  const cut = new Set(trimmed.flatMap((x) => wordsOf(x)));
  const missing = [], dropped = [];
  for (const w of new Set(wordsOf(cue).filter(isContent))) {
    if (have.has(w)) continue;
    if (cut.has(w)) dropped.push(w); else missing.push(w);
  }
  return { missing, dropped };
}

export function parseVtt(src) {
  const out = [];
  const blocks = String(src).replace(/\r/g, '').split(/\n\n+/);
  const sec = (s) => { const [h, m, x] = s.split(':'); return Number(h) * 3600 + Number(m) * 60 + Number(x); };
  for (const b of blocks) {
    const lines = b.split('\n');
    const k = lines.findIndex((l) => l.includes('-->'));
    if (k < 0) continue;
    const [a, z] = lines[k].split('-->').map((x) => x.trim());
    out.push({ n: Number(lines[k - 1]) || out.length + 1, start: sec(a), end: sec(z), text: lines.slice(k + 1).join(' ').trim() });
  }
  return out;
}

