// js/morph/engine.js — typeset one step of algebra and move its tokens into the next step.
//
// A step is TeX in which the pieces that should be followed are tagged:  «key:tex»  (tags may nest). The tag becomes
// KaTeX's \htmlData{mk=key}{tex}, so every tagged piece is a real box in the page that can be measured. Going from
// step A to step B:
//   a key in both      the piece travels from its old box to its new one along a gentle arc; when what it shows has
//                      changed (+b became -b, a factor became a denominator) the old picture fades into the new one
//                      on the way, and a piece that crossed the equals sign (the piece keyed '=') arcs over it
//   cancel: [[a, b]]   two pieces of A fly together and dissolve
//   from: { c: [a, b] }  pieces a and b of A fly into the new piece c (like terms merge)
//   from: { c: 'a' }   the new piece c starts out of a's place (a copy), a itself may stay
//   a key only in A    fades out and shrinks;   a key only in B   grows in
// Everything that is not tagged crossfades. With reduced motion the whole line crossfades and nothing moves.
//
// Four copies of the two lines are stacked for the length of one move: the untagged rest of A, the tagged pieces of A,
// the untagged rest of B and the tagged pieces of B. Each piece then moves inside its own typeset line, so a piece in
// an exponent or a fraction keeps its size and its place in the line; nothing is cloned out of context.
import { cue } from '../core/sound.js';

const MACROS = { '\\Re': '\\operatorname{Re}', '\\Im': '\\operatorname{Im}', '\\Arg': '\\operatorname{Arg}', '\\cj': '\\overline{#1}' };
const KEY_OK = /^(?:=|[A-Za-z0-9][A-Za-z0-9._-]*)$/;
const cache = new Map();

// «key:tex» -> \htmlData{mk=key}{tex}. Returns { tex, keys } and throws on a malformed tag.
export function prepare(src) {
  const s = String(src == null ? '' : src);
  let out = '';
  const keys = [];
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '«') {
      const j = s.indexOf(':', i);
      const key = j > i ? s.slice(i + 1, j) : '';
      if (!KEY_OK.test(key)) throw new Error(`bad morph key "${key.slice(0, 20)}" in: ${s.slice(0, 60)}`);
      keys.push(key === '=' ? 'eq' : key);
      out += `\\htmlData{mk=${key === '=' ? 'eq' : key}}{`;
      depth++;
      i = j;
    } else if (c === '»') {
      if (!depth) throw new Error(`a » without its « in: ${s.slice(0, 60)}`);
      depth--;
      out += '}';
    } else out += c;
  }
  if (depth) throw new Error(`a « that is never closed in: ${s.slice(0, 60)}`);
  return { tex: out, keys };
}
// The same step with the tags taken away: plain TeX.
export function plainTex(src) {
  return String(src == null ? '' : src).replace(/«[^:«»]*:/g, '{').replace(/»/g, '}');
}

const trust = (c) => c.command === '\\htmlData';
export function renderStep(src, { mathml = false } = {}) {
  const key = (mathml ? 'M' : 'H') + src;
  if (cache.has(key)) return cache.get(key);
  const katex = globalThis.katex;
  let html;
  try {
    if (!katex) throw new Error('KaTeX is not loaded');
    html = mathml
      ? katex.renderToString(plainTex(src), { displayMode: true, throwOnError: true, strict: 'ignore', output: 'mathml', macros: { ...MACROS } })
      : katex.renderToString(prepare(src).tex, { displayMode: true, throwOnError: true, strict: 'ignore', trust, output: 'html', macros: { ...MACROS } })
        .replace(/<svg /g, '<svg aria-hidden="true" focusable="false" ');
  } catch (err) {
    const pre = document.createElement('code');
    pre.textContent = plainTex(src);
    html = pre.outerHTML;
    console.warn('[morph] a step did not typeset', err);
  }
  cache.set(key, html);
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  return html;
}

// ------------------------------------------------------------------------------------------------ measuring
function tokensOf(layer, origin) {
  const map = new Map();
  for (const el of layer.querySelectorAll('[data-mk]')) {
    const r = el.getBoundingClientRect();
    const key = el.dataset.mk;
    if (map.has(key)) continue;
    map.set(key, { key, el, w: r.width, h: r.height, cx: r.left + r.width / 2 - origin.left, cy: r.top + r.height / 2 - origin.top, html: el.innerHTML });
  }
  return map;
}
function parentKey(el) {
  const p = el.parentElement ? el.parentElement.closest('[data-mk]') : null;
  return p ? p.dataset.mk : null;
}

// ------------------------------------------------------------------------------------------------ small maths
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const win = (t, a, b) => ease(clamp01((t - a) / (b - a)));
const lerp = (a, b, u) => a + (b - a) * u;

function rgbOf(css, probe) {
  try {
    probe.style.color = css;
    const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(probe).color);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).map(Number);
    return [p[0], p[1], p[2]];
  } catch { return null; }
}
const mix = (a, b, w) => `rgb(${Math.round(lerp(a[0], b[0], w))} ${Math.round(lerp(a[1], b[1], w))} ${Math.round(lerp(a[2], b[2], w))})`;
const lerp3 = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
// How far a dimmed piece goes towards the background (0 none, 1 gone).
export const DIM = 0.6;

// One typeset line as a layer of the stage. part: { html, scale, left } (left: px from the stage's left edge, so the
// lines of one step share a left edge and untouched pieces do not slide). lit / stale: keys to mark.
export function layerOf(cls, part, { lit = null, stale = null, dim = false } = {}) {
  const d = document.createElement('div');
  d.className = `mo-layer ${cls}${dim ? ' mo-dim' : ''}`;
  d.setAttribute('aria-hidden', 'true');
  d.style.fontSize = `${part.scale}em`;
  if (part.left != null) { d.style.justifySelf = 'start'; d.style.marginLeft = `${Math.max(0, part.left)}px`; }
  d.innerHTML = part.html;
  mark(d, lit, stale);
  return d;
}
// Light the focus keys and mark the stale keys of a layer (classes only; the player's CSS draws them).
export function mark(layer, lit, stale) {
  const L = lit ? new Set(lit) : null;
  const S = stale ? new Set(stale) : null;
  for (const el of layer.querySelectorAll('[data-mk]')) {
    el.classList.toggle('mo-lit', !!(L && L.has(el.dataset.mk)));
    el.classList.toggle('mo-stale', !!(S && S.has(el.dataset.mk)));
  }
}

// ------------------------------------------------------------------------------------------------ the move
// stage: a positioned grid cell. a, b: { html, scale } already typeset; spec: { from, cancel, flow } of step B.
// flow: { key: DOMRect } gives a piece of B a starting box outside the line (a value arriving from its box).
// Returns { finished: Promise, cancel() }. When finished (or cancelled) the stage holds one plain layer showing
// `reverse ? a : b`.
// Beats (js/morph/beats.js) add: litA, litB (keys of a and b to light: the focus), dim (the rest of both lines is dimmed
// while the move runs, so only the focus is seen to move) and staleA, staleB (keys marked as not yet consistent).
export function runMove(stage, a, b, spec = {}, { reverse = false, duration = 1150, reduced = false, compact = false, sound = true, litA = null, litB = null, staleA = null, staleB = null, dim = false } = {}) {
  const mk = (cls, part, lit, stale) => layerOf(cls, part, { lit, stale, dim });
  const target = reverse ? a : b;
  const settle = () => {
    stage.replaceChildren(mk('mo-cur', target, reverse ? litA : litB, reverse ? staleA : staleB));
  };
  const anims = [];
  const timers = [];
  let done = false;
  let resolve;
  const finished = new Promise((r) => { resolve = r; });
  const finish = (ok) => {
    if (done) return;
    done = true;
    for (const t of timers) clearTimeout(t);
    for (const an of anims) { try { an.cancel(); } catch { /* already gone */ } }
    settle();
    resolve(ok);
  };

  if (reduced || typeof stage.animate !== 'function') {
    // Reduced motion: no tween. The next line simply stands there; the focus and the label say what changed.
    if (sound) cue('step');
    finish(true);
    return { finished, cancel: () => {} };
  }

  const aRest = mk('mo-rest', a, litA, staleA);
  const aTok = mk('mo-tok', a, litA, staleA);
  const bRest = mk('mo-rest', b, litB, staleB);
  const bTok = mk('mo-tok', b, litB, staleB);
  stage.replaceChildren(aRest, aTok, bRest, bTok);
  const origin = stage.getBoundingClientRect();
  const A = tokensOf(aTok, origin);
  const B = tokensOf(bTok, origin);
  const from = spec.from || {};
  const cancelPairs = spec.cancel || [];
  const flow = spec.flow || {};

  const probe = document.createElement('span');
  probe.style.display = 'none';
  stage.append(probe);
  const base = rgbOf(getComputedStyle(stage).color, probe) || [128, 128, 128];
  const tone = (name) => rgbOf(`var(${name})`, probe) || base;
  const TONE = { move: tone('--mo-move'), flip: tone('--mo-flip'), cancel: tone('--mo-cancel'), grow: tone('--mo-grow') };
  // The colour a piece rests at: faint when the rest is dimmed and the piece is not lit, the warning tone when stale.
  const faint = lerp3(base, tone('--surface'), DIM);
  const warnTone = tone('--warn');
  const baseOf = (el) => (el.closest('.mo-stale') ? warnTone : dim && !el.closest('.mo-lit') ? faint : base);
  probe.remove();

  // Each item: { el, f(t) -> { x, y, s, o, w, tone } } with x, y an absolute shift in px.
  const items = { a: new Map(), b: new Map() };
  const eqA = A.get('eq');
  const eqB = B.get('eq');
  const crosses = (ta, tb) => !!(eqA && eqB && ta.key !== 'eq' && Math.sign(ta.cx - eqA.cx) !== Math.sign(tb.cx - eqB.cx) && Math.abs(ta.cy - eqA.cy) < eqA.h && Math.abs(tb.cy - eqB.cy) < eqB.h);
  const maxBulge = compact ? 40 : 64;
  const path = (dx, dy, over) => {
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5) return () => [0, 0];
    let nx = dy / dist;
    let ny = -dx / dist;
    let amp = Math.min(maxBulge * 0.7, dist * 0.22);
    if (over) { nx = 0; ny = -1; amp = Math.min(maxBulge, Math.max(26, dist * 0.3)); }
    else if (Math.abs(dx) < 4) { nx = dy > 0 ? 1 : -1; ny = 0; amp = Math.min(18, dist * 0.2); }
    return (u) => { const k = 4 * u * (1 - u) * amp; return [dx * u + nx * k, dy * u + ny * k]; };
  };
  const cues = [];

  // Pieces that are in both lines.
  const movers = [...B.values()].filter((tb) => A.has(tb.key)).sort((p, q) => p.cx - q.cx);
  const moving = movers.filter((tb) => { const ta = A.get(tb.key); return Math.hypot(ta.cx - tb.cx, ta.cy - tb.cy) > 0.75 || Math.abs(ta.h - tb.h) > 0.5; });
  const stagger = moving.length > 1 ? Math.min(0.03, 0.12 / (moving.length - 1)) : 0;
  let order = 0;
  for (const tb of movers) {
    const ta = A.get(tb.key);
    const changed = ta.html !== tb.html;
    const moves = moving.includes(tb);
    if (!moves && !changed) continue;
    const t0 = 0.14 + (moves ? order++ * stagger : 0);
    const t1 = t0 + 0.68;
    const over = crosses(ta, tb);
    const dx = tb.cx - ta.cx;
    const dy = tb.cy - ta.cy;
    const p = path(dx, dy, over);
    const sAB = ta.h > 0 && tb.h > 0 ? tb.h / ta.h : 1;
    const tint = over ? 'flip' : 'move';
    const bell = (u) => (moves ? Math.sin(Math.PI * u) : 0);
    if (changed) {
      // The old picture travels and fades out; the new one travels and fades in.
      items.a.set(ta.key, { el: ta.el, f: (t) => { const u = win(t, t0, t1); const [x, y] = p(u); return { x, y, s: lerp(1, sAB, u), o: 1 - win(t, t0 + 0.2, t0 + 0.5), w: bell(u), tone: tint }; } });
      items.b.set(tb.key, { el: tb.el, f: (t) => { const u = win(t, t0, t1); const [x, y] = p(u); return { x: x - dx, y: y - dy, s: lerp(1 / sAB, 1, u), o: win(t, t0 + 0.2, t0 + 0.5), w: Math.max(bell(u), over ? 1 - win(t, t1, t1 + 0.14) : 0), tone: tint }; } });
      if (over) cues.push([t0 + 0.34, 'flip']);
    } else {
      ta.el.style.visibility = 'hidden';
      items.b.set(tb.key, { el: tb.el, f: (t) => { const u = win(t, t0, t1); const [x, y] = p(u); return { x: x - dx, y: y - dy, s: lerp(1 / sAB, 1, u), o: 1, w: bell(u), tone: tint }; } });
    }
  }
  // Movers that neither move nor change: the copy in A hides so only one is drawn.
  for (const tb of movers) if (!items.b.has(tb.key) && !items.a.has(tb.key)) A.get(tb.key).el.style.visibility = 'hidden';

  // Pieces only in A.
  const sourcesOf = new Map(); // old key -> new key it flies into
  for (const [nk, src] of Object.entries(from)) for (const ok of [].concat(src)) if (!B.has(ok) && A.has(ok) && B.has(nk)) sourcesOf.set(ok, nk);
  const cancelled = new Map();
  for (const pair of cancelPairs) {
    const ts = pair.map((k) => A.get(k)).filter((t) => t && !B.has(t.key));
    if (ts.length < 2) continue;
    const mx = ts.reduce((s2, t) => s2 + t.cx, 0) / ts.length;
    const my = ts.reduce((s2, t) => s2 + t.cy, 0) / ts.length;
    for (const t of ts) cancelled.set(t.key, [mx - t.cx, my - t.cy]);
  }
  if (cancelled.size) cues.push([0.3, 'cancel']);
  let merges = 0;
  for (const ta of A.values()) {
    if (B.has(ta.key)) continue;
    if (cancelled.has(ta.key)) {
      const [dx, dy] = cancelled.get(ta.key);
      const p = path(dx, dy, false);
      items.a.set(ta.key, { el: ta.el, f: (t) => { const u = win(t, 0.02, 0.4); const [x, y] = p(u); return { x, y, s: lerp(1, 0.25, win(t, 0.24, 0.44)), o: 1 - win(t, 0.26, 0.44), w: win(t, 0, 0.16), tone: 'cancel' }; } });
    } else if (sourcesOf.has(ta.key)) {
      const tb = B.get(sourcesOf.get(ta.key));
      const p = path(tb.cx - ta.cx, tb.cy - ta.cy, crosses(ta, tb));
      const sAB = ta.h > 0 ? Math.min(1.4, Math.max(0.6, tb.h / ta.h)) : 1;
      items.a.set(ta.key, { el: ta.el, f: (t) => { const u = win(t, 0.14, 0.76); const [x, y] = p(u); return { x, y, s: lerp(1, sAB, u), o: 1 - win(t, 0.58, 0.8), w: Math.sin(Math.PI * u), tone: 'grow' }; } });
      merges++;
    } else {
      items.a.set(ta.key, { el: ta.el, f: (t) => ({ x: 0, y: 0, s: lerp(1, 0.7, win(t, 0, 0.34)), o: 1 - win(t, 0, 0.32), w: 0, tone: 'move' }) });
    }
  }
  if (merges) cues.push([0.7, 'merge']);

  // Pieces only in B.
  for (const tb of B.values()) {
    if (A.has(tb.key)) continue;
    const src = [].concat(from[tb.key] || []).map((k) => A.get(k)).filter(Boolean);
    const box = flow[tb.key];
    if (box) {
      const dx = tb.cx - (box.left + box.width / 2 - origin.left);
      const dy = tb.cy - (box.top + box.height / 2 - origin.top);
      const p = path(dx, dy, false);
      const s0 = box.height > 0 && tb.h > 0 ? Math.min(1.5, Math.max(0.5, box.height / tb.h)) : 1;
      items.b.set(tb.key, { el: tb.el, f: (t) => { const u = win(t, 0.1, 0.8); const [x, y] = p(u); return { x: x - dx, y: y - dy, s: lerp(s0, 1, u), o: win(t, 0.1, 0.3), w: 1 - win(t, 0.8, 1), tone: 'grow' }; } });
    } else if (src.length === 1 && B.has(src[0].key)) {
      // A copy leaves a piece that stays.
      const ta = src[0];
      const dx = tb.cx - ta.cx;
      const dy = tb.cy - ta.cy;
      const p = path(dx, dy, crosses(ta, tb));
      items.b.set(tb.key, { el: tb.el, f: (t) => { const u = win(t, 0.16, 0.84); const [x, y] = p(u); return { x: x - dx, y: y - dy, s: 1, o: win(t, 0.14, 0.3), w: Math.sin(Math.PI * u), tone: 'grow' }; } });
    } else if (src.length) {
      items.b.set(tb.key, { el: tb.el, f: (t) => ({ x: 0, y: 0, s: lerp(1.25, 1, win(t, 0.62, 0.96)), o: win(t, 0.58, 0.82), w: 1 - win(t, 0.8, 1), tone: 'grow' }) });
    } else {
      items.b.set(tb.key, { el: tb.el, f: (t) => ({ x: 0, y: 0, s: lerp(0.55, 1, win(t, 0.6, 0.98)), o: win(t, 0.6, 0.92), w: 1 - win(t, 0.78, 1), tone: 'grow' }) });
    }
  }

  // Sample every piece on one clock; a piece inside another piece moves relative to it.
  const N = 34;
  const opts = { duration, easing: 'linear', fill: 'both', direction: reverse ? 'reverse' : 'normal' };
  const play = (el, frames) => { try { anims.push(el.animate(frames, opts)); } catch { /* a detached piece */ } };
  for (const side of ['a', 'b']) {
    const set = items[side];
    const abs = (key, t) => { const it = set.get(key); return it ? it.f(t) : null; };
    for (const [key, it] of set) {
      const chain = [];
      for (let pk = parentKey(it.el); pk; pk = parentKey((side === 'a' ? A : B).get(pk).el)) chain.push(pk);
      const b0 = baseOf(it.el);
      const frames = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const st = it.f(t);
        let { x, y } = st;
        const near = chain.find((pk) => set.has(pk));
        if (near) { const ps = abs(near, t); x -= ps.x; y -= ps.y; }
        const frame = { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${st.s.toFixed(4)})`, opacity: st.o.toFixed(3) };
        frame.color = mix(b0, TONE[st.tone] || b0, clamp01(st.w));
        frames.push(frame);
      }
      play(it.el, frames);
    }
  }
  const fade = (el, t0, t1, up) => {
    const frames = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; const u = win(t, t0, t1); frames.push({ opacity: up ? u : 1 - u }); }
    play(el, frames);
  };
  fade(aRest, 0, 0.36, false);
  fade(bRest, 0.56, 0.98, true);

  if (sound) {
    cue('step');
    for (const [t, name] of cues) timers.push(setTimeout(() => cue(name), duration * (reverse ? 1 - t : t)));
  }
  const last = anims[anims.length - 1];
  if (last) last.finished.then(() => finish(true), () => {});
  else finish(true);
  timers.push(setTimeout(() => finish(true), duration + 400));
  return { finished, cancel: () => finish(false) };
}
