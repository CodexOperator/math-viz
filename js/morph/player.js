// js/morph/player.js — the player around one morph: the stage, the act and the sentence for the step, the controls,
// the values.
//
// It walks BEATS (js/morph/beats.js): one algebraic act per press. A step of the morph is a short run of beats; its
// number stays what links and maps name. Before a beat moves, its focus lights and the rest of the line dims for a
// readable moment, so the eye is already there; then only the focus moves; then the dimming fades away and the focus
// stays softly marked. Parts a beat leaves inconsistent ("stale") are marked in a quiet warning tone until a later
// beat fixes them. Nothing advances to the next step on its own.
// Keyboard (focus anywhere in the player): Left / Right one beat, Shift + Left / Right one step, Space or Enter plays
// the beats of the step, R replays this step, V plugs in values, S changes the speed, Home / End jump.
// Touch: tap the maths for the next beat, swipe it left or right, or use the buttons.
// Reduced motion: nothing tweens; each press shows the next beat's finished line with its focus and its act.
import { h, addStyle, rich, plainOf } from '../core/rich.js';
import { prefersReducedMotion } from '../core/theme.js';
import { cue } from '../core/sound.js';
import { renderStep, runMove, plainTex, layerOf, mark } from './engine.js';
import { frames as framesOf, changedKeys, keysOf, fallbackAct } from './beats.js';
import { parseValue } from './calc.js';
import { F } from './fmt.js';

const CSS = `
.mo{-webkit-text-size-adjust:100%;text-size-adjust:100%;--mo-move:var(--cart);--mo-flip:var(--polar);--mo-cancel:var(--danger);--mo-grow:var(--input);--mo-size:1.22rem;
  --mo-lit:color-mix(in srgb,var(--mo-move) 20%,transparent);
  position:relative;display:grid;gap:.55rem;padding:.9rem 1rem 1rem;border:1px solid var(--border);border-radius:var(--radius);
  background:var(--surface);color:var(--text);min-width:0;outline-offset:3px}
.mo[data-compact="true"]{--mo-size:1.02rem;padding:.6rem .65rem .7rem;gap:.4rem}
.mo-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:.25rem .75rem;margin:0}
.mo-title{margin:0;font:600 1.05rem/1.25 var(--font-display)}
.mo-blurb{margin:0;color:var(--text-muted);font-size:.92rem;flex:1 1 16rem}
.mo>*{min-width:0}
.mo-stage{position:relative;display:grid;min-width:0;contain:inline-size;place-items:center;min-height:4.2rem;font-size:var(--mo-size);padding:.5rem 0;
  border-radius:var(--radius-sm);background:color-mix(in srgb,var(--surface-2) 55%,transparent);overflow-x:clip;touch-action:pan-y;cursor:pointer;
  -webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.mo-layer{grid-area:1/1;max-width:none;white-space:nowrap;line-height:1.2}
.mo-layer .katex-display{margin:0;padding:0;max-width:none;overflow:visible}
.mo-layer .katex-display>.katex{white-space:nowrap}
.mo-layer [data-mk]{display:inline-block;transform-origin:50% 50%;will-change:transform,opacity}
.mo-rest [data-mk]{visibility:hidden}
.mo-tok{visibility:hidden}
.mo-tok [data-mk]{visibility:visible}
.mo-box{position:relative;min-width:0}
/* The site shortens every transition to 0.01ms under reduced motion; a ruler must not transition at all. */
.mo-measure,.mo-layer,.mo-layer *{transition:none !important}
/* Focus and dimming fade in and out gently: only colour and the soft mark change, nothing moves. */
.mo-stage .mo-layer.mo-cur{transition:color .5s ease !important}
.mo-stage .mo-layer.mo-cur [data-mk]{transition:background-color .5s ease,box-shadow .5s ease !important}
.mo-dim{color:color-mix(in srgb,var(--text) 40%,var(--surface))}
.mo-layer .mo-lit{color:var(--text);background:var(--mo-lit);box-shadow:0 0 0 .14em var(--mo-lit);border-radius:.22em}
.mo-layer .mo-lit .mo-lit{background:none;box-shadow:none}
.mo-layer .mo-stale{color:var(--warn);box-shadow:inset 0 -.1em 0 color-mix(in srgb,var(--warn) 65%,transparent);border-radius:0}
.mo-ruler{position:absolute;left:0;top:0;width:0;height:0;overflow:hidden}
.mo-measure{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:max-content;white-space:nowrap}
.mo-measure .katex-display{margin:0}
.mo-act{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem .6rem;margin:0;min-height:1.6em;font:600 .98rem/1.35 var(--font)}
.mo-act-text{color:var(--text)}
.mo-act-text:empty{display:none}
.mo-pips{display:inline-flex;gap:.25rem;align-items:center}
.mo-pip{width:.45rem;height:.45rem;border-radius:50%;background:var(--border-strong);opacity:.5}
.mo-pip[data-on="true"]{background:var(--mo-move);opacity:1}
.mo-stalenote{font:500 .8rem/1.2 var(--font);color:var(--warn);border-bottom:2px solid color-mix(in srgb,var(--warn) 65%,transparent)}
.mo-stalenote[hidden]{display:none}
.mo-note{margin:0;min-height:2.6em;font-size:.95rem;line-height:1.35;color:var(--text-muted)}
.mo[data-compact="true"] .mo-note{font-size:.88rem;min-height:2.5em}
.mo[data-compact="true"] .mo-act{font-size:.92rem}
.mo-count{font:600 .72rem/1 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted);white-space:nowrap}
.mo-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem .4rem}
.mo-btn{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-width:var(--tap);min-height:var(--tap);padding:0 .7rem;
  border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:inherit;font:600 .86rem/1 var(--font);cursor:pointer}
.mo-btn:hover{background:var(--surface-2)}
.mo-btn:disabled{opacity:.45;cursor:default}
.mo-btn[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.mo-btn svg{width:1.05rem;height:1.05rem;fill:currentColor;flex:none}
.mo-btn.mo-play{padding:0 1rem;background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.mo-btn.mo-play:hover{filter:brightness(1.12)}
.mo-btn.mo-speed{font-weight:500}
.mo[data-compact="true"] .mo-word{display:none}
.mo[data-compact="true"] .mo-btn{padding:0 .5rem}
.mo-dots{display:flex;flex-wrap:wrap;gap:0;margin:0 0 0 auto;padding:0;list-style:none}
.mo-dot{min-width:1.5rem;height:var(--tap);border:0;background:none;padding:0 .1rem;cursor:pointer;display:grid;place-items:center}
.mo-dot::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--border-strong);opacity:.55;transition:transform .2s,background .2s,opacity .2s}
.mo-dot[data-beats]::before{width:calc(.32rem * var(--nb) + .2rem);border-radius:.3rem}
.mo-dot[aria-current="step"]::before{background:var(--mo-move);opacity:1;transform:scale(1.35)}
.mo-dot[data-seen="true"]::before{opacity:1}
.mo-vals{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .8rem;font-size:.9rem}
.mo-vals[hidden]{display:none}
.mo-val{display:inline-flex;align-items:center;gap:.3rem}
.mo-val input{width:6.5rem;min-height:2.25rem;padding:.2rem .5rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);
  background:var(--surface);color:var(--mo-grow);font:600 .95rem/1.2 var(--font-mono)}
.mo-val input[aria-invalid="true"]{border-color:var(--danger);color:var(--danger)}
.mo-try{display:inline-flex;flex-wrap:wrap;align-items:center;gap:.3rem}
.mo-try button{min-height:2.25rem;padding:0 .6rem;border:1px dashed var(--border-strong);border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer}
.mo-try button:hover{background:var(--surface-2)}
.mo-warn{color:var(--danger);margin:0;font-size:.88rem}
.mo-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-width:47.99rem){.mo-val input{font-size:1rem}.mo-try button{min-height:var(--tap)}}
@media (max-width:30rem){.mo{padding:.7rem .6rem .8rem}.mo-word{display:none}.mo-btn{padding:0 .5rem}.mo-btn.mo-play{padding:0 .8rem}}
`;
let styleUsers = 0;
let dropStyle = null;

const ICON = {
  back: 'M15.5 5.5v13L6 12z',
  fwd: 'M8.5 5.5v13L18 12z',
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z',
  loop: 'M12 5a7 7 0 0 1 6.6 4.7l1.6-.6-.8 4.5-3.7-2.8 1.5-.5A5.2 5.2 0 1 0 17.2 13h1.8A7 7 0 1 1 12 5z',
};
const icon = (name) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICON[name]);
  s.append(p);
  return s;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

// Speeds: how long the focus holds before a beat moves, how long the move takes, how long a played step rests on
// each beat. "Calm" is the default: slower than the player used to be.
const SPEEDS = [
  { id: 'calm', word: 'Calm', hold: 850, move: 1450, rest: 1.25 },
  { id: 'normal', word: 'Normal', hold: 700, move: 1150, rest: 1 },
  { id: 'brisk', word: 'Brisk', hold: 450, move: 750, rest: 0.7 },
];
const SPEED_KEY = 'mv.morph.speed';
const savedSpeed = () => { try { return localStorage.getItem(SPEED_KEY); } catch { return null; } };
const saveSpeed = (id) => { try { localStorage.setItem(SPEED_KEY, id); } catch { /* private mode */ } };

export function mountPlayer(host, morph, { step = 0, compact = false, onStep = null, autoplay = false } = {}) {
  if (!styleUsers++) dropStyle = addStyle('morph', CSS);
  const steps = morph.steps;
  const sub = morph.sub || null;
  const state = { f: 0, values: false, vals: {}, num: null, busy: null, run: 0, playing: false, dead: false, lit: false,
    speed: Math.max(0, SPEEDS.findIndex((s) => s.id === savedSpeed())) };
  let fr = framesOf(morph);
  const lastF = () => fr.length - 1;
  const firstOf = (si) => fr.findIndex((x) => x.si === si);
  const lastOf = (si) => { for (let k = fr.length - 1; k >= 0; k--) if (fr[k].si === si) return k; return 0; };
  const reduced = () => { try { return prefersReducedMotion(); } catch { return false; } };
  const speed = () => SPEEDS[state.speed];

  // ---------------------------------------------------------------- skeleton
  const stage = h('div', { class: 'mo-stage', title: 'Tap for the next move' });
  const measure = h('div', { class: 'mo-layer mo-measure', 'aria-hidden': 'true' });
  const sr = h('div', { class: 'mo-sr', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const count = h('span', { class: 'mo-count' });
  const pips = h('span', { class: 'mo-pips', 'aria-hidden': 'true' });
  const actText = h('span', { class: 'mo-act-text' });
  const staleNote = h('span', { class: 'mo-stalenote', hidden: true }, 'marked: not rewritten yet');
  const act = h('p', { class: 'mo-act' }, count, pips, actText, staleNote);
  const noteText = h('span', null);
  const note = h('p', { class: 'mo-note' }, noteText);
  const btn = (cls, label, ic, word) => h('button', { type: 'button', class: `mo-btn ${cls}`, 'aria-label': label, title: label }, icon(ic), word ? h('span', { class: 'mo-word' }, word) : null);
  const bBack = btn('mo-back', 'Back one move (Left arrow)', 'back');
  const bPlay = btn('mo-play', 'Play this step (Space)', 'play', 'Play step');
  const bFwd = btn('mo-fwd', 'Next move (Right arrow)', 'fwd');
  const bLoop = btn('mo-loop', 'Replay this step (R)', 'loop', 'Replay');
  const bSpeed = h('button', { type: 'button', class: 'mo-btn mo-speed', title: 'Speed (S)' });
  const bVals = sub ? h('button', { type: 'button', class: 'mo-btn mo-values', 'aria-pressed': 'false', title: 'Run the same steps with numbers (V)' }, 'Plug in values') : null;
  const dots = h('ol', { class: 'mo-dots', 'aria-label': 'Steps' });
  const dotEls = steps.map((st, k) => {
    const nb = (st.beats || []).length + 1;
    const d = h('button', { type: 'button', class: 'mo-dot', 'aria-label': `Step ${k + 1} of ${steps.length}${nb > 1 ? `, ${nb} moves` : ''}` });
    if (nb > 1) { d.dataset.beats = String(nb); d.style.setProperty('--nb', String(Math.min(nb, 6))); }
    d.addEventListener('click', () => { stopAuto(); openStep(k); });
    dots.append(h('li', null, d));
    return d;
  });
  const vals = h('div', { class: 'mo-vals', hidden: true });
  const warn = h('p', { class: 'mo-warn', hidden: true, role: 'status' });
  const bar = h('div', { class: 'mo-bar' }, bBack, bPlay, bFwd, bLoop, bSpeed, bVals, dots);
  const root = h('section', { class: 'mo', 'data-compact': compact ? 'true' : 'false', 'data-morph': morph.id, tabindex: '0', role: 'group', 'aria-label': `Algebra animation: ${morph.title}` },
    compact ? null : h('header', { class: 'mo-head' }, h('h3', { class: 'mo-title' }, morph.title), morph.blurb ? rich(h('p', { class: 'mo-blurb' }), morph.blurb) : null),
    vals, warn, h('div', { class: 'mo-box' }, h('div', { class: 'mo-ruler' }, measure), stage), act, note, bar, sr);
  host.append(root);

  // ---------------------------------------------------------------- frames: the act, the focus, the stale keys
  const actOf = (k) => fr[k].act || fallbackAct(fr[k].say);
  // The focus of frame k in its own line: its focus keys, or (for a step not split into beats) the pieces that changed.
  function focusOf(k) {
    const x = fr[k];
    const own = keysOf(x.tex);
    if (x.focus.length) return x.focus.filter((key) => own.includes(key));
    if (k === 0) return [];
    return changedKeys(fr[k - 1].tex, x.tex).now;
  }
  // What to light in frame k - 1 before moving into frame k: the focus keys that are there, what flies or cancels.
  function lookOf(k) {
    const x = fr[k];
    const before = keysOf(fr[k - 1].tex);
    const want = new Set(x.focus);
    for (const src of Object.values(x.spec.from || {})) for (const s of [].concat(src)) want.add(s);
    for (const pair of x.spec.cancel || []) for (const s of pair) want.add(s);
    if (!x.focus.length) { const ck = changedKeys(fr[k - 1].tex, x.tex); for (const s of ck.gone) want.add(s); for (const s of ck.now) want.add(s); }
    return before.filter((key) => want.has(key));
  }
  const staleOf = (k) => { const own = keysOf(fr[k].tex); return fr[k].stale.filter((key) => own.includes(key)); };

  // ---------------------------------------------------------------- sizes: the lines of one step share a scale and a left edge
  const sizes = new Map();   // tex -> { w, h } at the stage's font size
  let avail = 0;
  let group = new Map();     // step index -> { scale, w }
  function sizeOf(tex) {
    if (sizes.has(tex)) return sizes.get(tex);
    measure.style.fontSize = getComputedStyle(stage).fontSize;
    measure.innerHTML = renderStep(tex);
    const r = measure.getBoundingClientRect();
    const s = { w: r.width, h: r.height };
    measure.textContent = '';
    if (s.w > 0) sizes.set(tex, s);
    return s;
  }
  const ownScale = (tex) => { const s = sizeOf(tex); return s.w > 0 && avail > 0 ? Math.max(0.42, Math.min(1, (avail - 8) / s.w)) : 1; };
  function part(k) {
    const x = fr[k];
    const g = group.get(x.si);
    const own = ownScale(x.tex);
    // A beat never makes a line smaller than it would be alone by more than a tenth; past that it keeps its own size.
    const scale = g && g.scale >= own * 0.9 ? Math.min(own, g.scale) : own;
    const w = sizeOf(x.tex).w * scale;
    const left = g && avail > 0 && scale === g.scale ? (avail - g.w * scale) / 2 : avail > 0 ? (avail - w) / 2 : null;
    return { html: renderStep(x.tex), scale, left: left == null ? null : Math.max(0, left) };
  }
  function layout() {
    avail = stage.clientWidth;
    group = new Map();
    let hi = 0;
    for (let k = 0; k <= lastF(); k++) {
      const x = fr[k];
      const s = ownScale(x.tex);
      const g = group.get(x.si) || { scale: 1, w: 0 };
      g.scale = Math.min(g.scale, s);
      g.w = Math.max(g.w, sizeOf(x.tex).w);
      group.set(x.si, g);
      hi = Math.max(hi, sizeOf(x.tex).h * s);
    }
    if (hi > 0) stage.style.minHeight = `${Math.ceil(hi + 18)}px`;
  }
  function show() {
    const d = layerOf('mo-cur', part(state.f), { lit: focusOf(state.f), stale: staleOf(state.f) });
    stage.replaceChildren(d);
    paintMeta();
  }

  // ---------------------------------------------------------------- the words around the line
  let lastStep = -1;
  function paintMeta(k = state.f, announce = true) {
    const x = fr[k];
    count.textContent = `Step ${x.si + 1} of ${steps.length}${x.nb > 1 ? ` · move ${x.bi + 1} of ${x.nb}` : ''}`;
    pips.replaceChildren(...(x.nb > 1 ? Array.from({ length: x.nb }, (_, k) => h('span', { class: 'mo-pip', 'data-on': k <= x.bi ? 'true' : 'false' })) : []));
    const a = k === 0 && !x.act ? '' : actOf(k);
    rich(actText, a);
    const stale = staleOf(k).length > 0;
    staleNote.hidden = !stale;
    rich(noteText, x.say || '');
    dotEls.forEach((d, k) => { if (k === x.si) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); d.dataset.seen = k <= x.si ? 'true' : 'false'; });
    bBack.disabled = k === 0;
    bFwd.disabled = k === lastF();
    stage.title = k === lastF() ? 'The last step' : 'Tap for the next move';
    if (announce) {
      // One message per beat: where we are, the act, a warning if parts are stale, then the line itself.
      const words = `${count.textContent}. ${a ? `${plainOf(a)}. ` : ''}${stale ? 'The marked parts are not rewritten yet. ' : ''}`;
      sr.replaceChildren(document.createTextNode(words));
      const m = h('span', null);
      m.innerHTML = renderStep(x.tex, { mathml: true });
      sr.append(m);
    }
    if (onStep && x.si !== lastStep) { lastStep = x.si; try { onStep(x.si + 1); } catch { /* the host's business */ } }
  }
  function paintSpeed() {
    const s = speed();
    bSpeed.replaceChildren(h('span', { class: 'mo-word' }, 'Speed: '), s.word);
    bSpeed.setAttribute('aria-label', `Speed: ${s.word}. Press to change (S)`);
  }

  // ---------------------------------------------------------------- moving
  function settleNow() { if (state.busy) { const b = state.busy; state.busy = null; b.cancel(); } }
  // Light the focus of the next beat in the line on screen and dim the rest: the eye goes there before anything moves.
  function lightAhead(k) {
    const cur = stage.querySelector('.mo-cur');
    if (!cur) return;
    mark(cur, lookOf(k), staleOf(k - 1));
    cur.classList.add('mo-dim');
    state.lit = true;
  }
  // After a move lands: the dimming fades out, the focus stays softly marked.
  async function undim() {
    const cur = stage.querySelector('.mo-cur');
    if (!cur || !cur.classList.contains('mo-dim')) return;
    await nextFrame();
    if (cur.isConnected) cur.classList.remove('mo-dim');
  }
  // Move to frame `to`. Next beat: its act shows, its focus lights and the rest dims for a moment, then only the focus
  // moves. Back one: the same move, reversed, without the hold. Anything else: a plain move between two lines.
  // A press while a move is under way skips the hold of the next one, so quick presses are never slowed down.
  async function move(to, { flow = null, a = null, quick = false, hold = true } = {}) {
    const wasBusy = !!state.busy;
    settleNow();
    const from = state.f;
    const red = reduced();
    const sp = speed();
    const fwd = to === from + 1;
    const back = to === from - 1;
    paintMeta(to);
    if (fwd && hold && !red && !a && !wasBusy) {
      const held = { cut: false, cancel() { this.cut = true; } };
      state.busy = held;
      lightAhead(to);
      await wait(quick ? sp.hold * 0.6 : sp.hold);
      if (state.busy === held) state.busy = null;
      if (held.cut || state.dead) return false;
    }
    const A = a || part(from);
    state.f = to;
    const B = part(to);
    const opts = { reduced: red, compact, duration: quick ? Math.min(620, sp.move) : sp.move };
    let handle;
    if (fwd) handle = runMove(stage, A, B, fr[to].spec, { ...opts, litA: lookOf(to), litB: focusOf(to), staleA: staleOf(from), staleB: staleOf(to), dim: !red });
    else if (back) handle = runMove(stage, B, A, fr[from].spec, { ...opts, reverse: true, litA: focusOf(to), litB: focusOf(from), staleA: staleOf(to), staleB: staleOf(from) });
    else handle = runMove(stage, A, B, flow ? { flow } : {}, { ...opts, litB: focusOf(to), staleB: staleOf(to) });
    state.busy = handle;
    const ok = await handle.finished;
    if (state.busy === handle) state.busy = null;
    undim();
    return ok;
  }
  function go(k, opts) {
    const to = Math.max(0, Math.min(lastF(), k));
    if (to === state.f || state.dead) return Promise.resolve(false);
    return move(to, opts).then((ok) => { if (ok && to === lastF()) cue('arrive'); return ok; });
  }
  function stopAuto() {
    state.run++;
    state.playing = false;
    paintButtons();
  }
  function paintButtons() {
    bPlay.replaceChildren(icon(state.playing ? 'pause' : 'play'), h('span', { class: 'mo-word' }, state.playing ? 'Pause' : 'Play step'));
    bPlay.setAttribute('aria-label', state.playing ? 'Pause' : 'Play this step (Space)');
  }
  const readTime = (k) => speed().rest * Math.min(2600, 900 + String(plainOf(actOf(k)) || '').length * 30);
  // Play the beats of one step with their holds and stop at the end of it. At the end of a step: play the next one.
  async function playStep() {
    if (state.playing) { stopAuto(); return; }
    stopAuto();
    const run = ++state.run;
    state.playing = true;
    paintButtons();
    if (state.f === lastF()) { await move(0, { quick: true }); if (run !== state.run) return; await wait(500); }
    const x = fr[state.f];
    const si = state.f === lastOf(x.si) ? x.si + 1 : x.si;
    const end = lastOf(si);
    while (run === state.run && state.f < end && !state.dead) {
      const ok = await go(state.f + 1);
      if (run !== state.run) return;
      if (!ok) { stopAuto(); return; }
      if (state.f < end) await wait(readTime(state.f));
    }
    if (run === state.run) stopAuto();
  }
  // Replay this step: back to the line before it, then its beats again.
  async function replayStep() {
    stopAuto();
    const x = fr[state.f];
    const si = x.si === 0 ? Math.min(1, steps.length - 1) : x.si;
    const start = Math.max(0, firstOf(si) - 1);
    const run = state.run;
    if (state.f !== start) { await move(start, { quick: true }); if (run !== state.run || state.dead) return; await wait(400); }
    if (run === state.run) playStep();
  }
  // A step dot: the line before the step, then the step's first move (reduced motion: straight to the first move).
  async function openStep(si) {
    const first = firstOf(si);
    if (reduced() || si === 0) { await go(first); return; }
    if (state.f !== first - 1) await go(first - 1, { quick: true, hold: false });
    if (!state.dead) await go(first);
  }

  // ---------------------------------------------------------------- values
  const inputs = new Map();
  function compute() {
    if (!sub) return false;
    const v = {};
    let bad = null;
    for (const spec of sub.vars) {
      const z = parseValue(state.vals[spec.sym]);
      const okKind = z && (!spec.real || Math.abs(z.im) < 1e-12) && (!spec.int || (Math.abs(z.im) < 1e-12 && Number.isInteger(z.re)));
      const inp = inputs.get(spec.sym);
      if (inp) inp.setAttribute('aria-invalid', okKind ? 'false' : 'true');
      if (!okKind) bad = spec.int ? `${spec.sym} needs a whole number.` : spec.real ? `${spec.sym} needs a real number.` : `${spec.sym} is not a number I can read.`;
      v[spec.sym] = z;
    }
    if (!bad && sub.ok) { const r = sub.ok(v); if (r !== true) bad = r || 'These values do not work here.'; }
    let out = null;
    if (!bad) {
      try { out = sub.steps(v, F); } catch (err) { bad = 'These values do not work here.'; console.warn('[morph] values', err); }
      if (out && out.flat().some((t) => t && /NaN|undefined|Infinity/.test(t))) { bad = 'These values lead to a division by zero.'; out = null; }
    }
    warn.hidden = !bad;
    warn.textContent = bad || '';
    if (out) state.num = out;
    return !!out;
  }
  function useTrack() {
    const f = state.f;
    fr = framesOf(morph, state.values ? state.num : null);
    state.f = Math.min(f, lastF());
  }
  function flowBoxes() {
    const boxes = {};
    const d = document.createElement('div');
    d.innerHTML = renderStep(fr[state.f].tex);
    for (const el of d.querySelectorAll('[data-mk]')) {
      const key = el.dataset.mk;
      for (const spec of sub.vars) if (key === spec.sym || key.startsWith(`${spec.sym}.`)) { const inp = inputs.get(spec.sym); if (inp) boxes[key] = inp.getBoundingClientRect(); }
    }
    return boxes;
  }
  function buildVals() {
    vals.replaceChildren();
    inputs.clear();
    for (const spec of sub.vars) {
      const lab = h('span', null);
      lab.innerHTML = `${globalThis.katex ? globalThis.katex.renderToString(`${spec.tex || spec.sym} =`, { throwOnError: false }) : `${spec.sym} =`}`;
      const inp = h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: state.vals[spec.sym], 'aria-label': `Value of ${spec.sym}` });
      inp.addEventListener('change', () => { state.vals[spec.sym] = inp.value; applyVals(); });
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
      inputs.set(spec.sym, inp);
      vals.append(h('label', { class: 'mo-val' }, lab, inp));
    }
    if (sub.presets && sub.presets.length > 1) {
      const tryRow = h('span', { class: 'mo-try' }, h('span', { class: 'mo-count', style: 'margin:0' }, 'Try'));
      sub.presets.forEach((pre) => {
        const b = h('button', { type: 'button' }, sub.vars.map((s) => pre[s.sym]).join(', '));
        b.addEventListener('click', () => { for (const s of sub.vars) { state.vals[s.sym] = pre[s.sym]; inputs.get(s.sym).value = pre[s.sym]; } applyVals(); });
        tryRow.append(b);
      });
      vals.append(tryRow);
    }
  }
  // New numbers: the line on screen changes into the same beat with the new values.
  async function applyVals() {
    settleNow();
    const before = part(state.f);
    if (!compute()) return;
    // The panel was opened on a number that did not parse, so the values track never came on: it does now.
    if (!state.values && !vals.hidden) {
      state.values = true;
      bVals.setAttribute('aria-pressed', 'true');
      bVals.textContent = 'Back to symbols';
    }
    useTrack();
    layout();
    await move(state.f, { a: before, quick: true });
  }
  async function toggleVals() {
    if (!sub) return;
    stopAuto();
    settleNow();
    const before = part(state.f);
    if (!state.values) {
      if (!Object.keys(state.vals).length) for (const s of sub.vars) state.vals[s.sym] = (sub.presets && sub.presets[0] ? sub.presets[0] : {})[s.sym] || s.value || '1';
      buildVals();
      vals.hidden = false;
      if (!compute()) return;
      state.values = true;
      useTrack();
      layout();
      bVals.setAttribute('aria-pressed', 'true');
      bVals.textContent = 'Back to symbols';
      cue('open');
      await move(state.f, { a: before, flow: flowBoxes() });
    } else {
      state.values = false;
      vals.hidden = true;
      warn.hidden = true;
      useTrack();
      layout();
      bVals.setAttribute('aria-pressed', 'false');
      bVals.textContent = 'Plug in values';
      cue('close');
      await move(state.f, { a: before, quick: true });
    }
  }
  function cycleSpeed() {
    state.speed = (state.speed + 1) % SPEEDS.length;
    saveSpeed(speed().id);
    paintSpeed();
  }

  // ---------------------------------------------------------------- input
  // Shift + arrows: a whole step. Back lands on the line before this step; on lands on the next step's first move.
  const stepBy = (dir) => {
    const x = fr[state.f];
    if (dir > 0) { if (x.si + 1 < steps.length) openStep(x.si + 1); }
    else go(Math.max(0, firstOf(x.si) - 1), { quick: true });
  };
  bBack.addEventListener('click', () => { stopAuto(); go(state.f - 1); });
  bFwd.addEventListener('click', () => { stopAuto(); go(state.f + 1); });
  bPlay.addEventListener('click', playStep);
  bLoop.addEventListener('click', replayStep);
  bSpeed.addEventListener('click', cycleSpeed);
  if (bVals) bVals.addEventListener('click', toggleVals);
  root.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const onButton = e.target instanceof Element && e.target.closest('button, input, a');
    const k = e.key;
    if (k === 'ArrowRight') { stopAuto(); if (e.shiftKey) stepBy(1); else go(state.f + 1); }
    else if (k === 'ArrowLeft') { stopAuto(); if (e.shiftKey) stepBy(-1); else go(state.f - 1); }
    else if (k === 'Home') { stopAuto(); go(0, { quick: true }); }
    else if (k === 'End') { stopAuto(); go(lastF(), { quick: true }); }
    else if ((k === ' ' || k === 'Enter') && !onButton) playStep();
    else if (k === 'r' || k === 'R') replayStep();
    else if (k === 's' || k === 'S') cycleSpeed();
    else if ((k === 'v' || k === 'V') && sub) toggleVals();
    else return;
    e.preventDefault();
  });
  let down = null;
  stage.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) return;
    stopAuto();
    if (dx > 36) go(state.f - 1);
    else if (state.f < lastF()) go(state.f + 1);
  });
  stage.addEventListener('pointercancel', () => { down = null; });

  let ro = null;
  let lastW = 0;
  try {
    ro = new ResizeObserver(() => {
      // A caller may drop the player from the page without calling destroy() (a station that unmounts). Clean up then.
      if (!root.isConnected) { destroy(); return; }
      const w = stage.clientWidth;
      if (!w || Math.abs(w - lastW) < 2) return;
      lastW = w;
      settleNow();
      layout();
      show();
    });
    ro.observe(stage);
  } catch { /* no ResizeObserver: the first layout stands */ }

  paintSpeed();
  paintButtons();
  layout();
  // Opened on a step from a link: start on the line before it and play the step's moves, so each act is seen.
  // Reduced motion: open on the step's first move, finished.
  const si0 = Math.max(0, Math.min(steps.length - 1, step ? step - 1 : 0));
  if (step > 1 && !reduced()) {
    state.f = firstOf(si0) - 1;
    show();
    setTimeout(() => { if (!state.dead && state.f === firstOf(si0) - 1) playStep(); }, 500);
  } else {
    state.f = si0 > 0 ? firstOf(si0) : 0;
    show();
    if (autoplay) setTimeout(() => { if (!state.dead) playStep(); }, 450);
  }

  // KaTeX's fonts arrive after the first measurement; widths taken in the fallback font are too small.
  const refit = () => {
    if (state.dead) return;
    sizes.clear();
    layout();
    if (!state.busy) show();
  };
  try {
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(refit);
      document.fonts.addEventListener('loadingdone', refit);
    }
  } catch { /* no font loading API */ }

  function destroy() {
    if (state.dead) return;
    state.dead = true;
    stopAuto();
    settleNow();
    if (ro) ro.disconnect();
    try { if (document.fonts) document.fonts.removeEventListener('loadingdone', refit); } catch { /* nothing to remove */ }
    root.remove();
    if (!--styleUsers && dropStyle) { dropStyle(); dropStyle = null; }
  }

  return {
    el: root,
    go: (n) => openStep(Math.max(0, Math.min(steps.length - 1, n - 1))),
    play: playStep,
    step: () => fr[state.f].si + 1,
    beat: () => fr[state.f].bi + 1,
    plain: () => plainTex(fr[state.f].tex),
    destroy,
  };
}
