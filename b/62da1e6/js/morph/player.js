// js/morph/player.js — the player around one morph: the stage, the sentence for the step, the controls, the values.
// Keyboard (focus anywhere in the player): Left / Right step, Space plays all, R loops the step, V plugs in values,
// Home / End jump. Touch: tap the maths to step on, swipe it left or right, or use the buttons.
import { h, addStyle, rich } from '../core/rich.js';
import { prefersReducedMotion } from '../core/theme.js';
import { cue } from '../core/sound.js';
import { renderStep, runMove, plainTex } from './engine.js';
import { parseValue } from './calc.js';
import { F } from './fmt.js';

const CSS = `
.mo{-webkit-text-size-adjust:100%;text-size-adjust:100%;--mo-move:var(--cart);--mo-flip:var(--polar);--mo-cancel:var(--danger);--mo-grow:var(--input);--mo-size:1.22rem;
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
.mo-ruler{position:absolute;left:0;top:0;width:0;height:0;overflow:hidden}
.mo-measure{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:max-content;white-space:nowrap}
.mo-measure .katex-display{margin:0}
.mo-note{margin:0;min-height:2.6em;font-size:.95rem;line-height:1.35}
.mo[data-compact="true"] .mo-note{font-size:.88rem;min-height:2.5em}
.mo-count{font:600 .72rem/1 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted);margin-right:.5rem;white-space:nowrap}
.mo-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem .4rem}
.mo-btn{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-width:var(--tap);min-height:var(--tap);padding:0 .7rem;
  border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:inherit;font:600 .86rem/1 var(--font);cursor:pointer}
.mo-btn:hover{background:var(--surface-2)}
.mo-btn:disabled{opacity:.45;cursor:default}
.mo-btn[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.mo-btn svg{width:1.05rem;height:1.05rem;fill:currentColor;flex:none}
.mo-btn.mo-play{padding:0 1rem;background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.mo-btn.mo-play:hover{filter:brightness(1.12)}
.mo[data-compact="true"] .mo-word{display:none}
.mo[data-compact="true"] .mo-btn{padding:0 .5rem}
.mo-dots{display:flex;flex-wrap:wrap;gap:0;margin:0 0 0 auto;padding:0;list-style:none}
.mo-dot{width:1.5rem;height:var(--tap);border:0;background:none;padding:0;cursor:pointer;display:grid;place-items:center}
.mo-dot::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--border-strong);opacity:.55;transition:transform .2s,background .2s,opacity .2s}
.mo-dot[aria-current="step"]::before{background:var(--mo-move);opacity:1;transform:scale(1.5)}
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
.mo-key{display:flex;flex-wrap:wrap;gap:.2rem .9rem;margin:0;padding:0;list-style:none;font-size:.78rem;color:var(--text-muted)}
.mo-key li::before{content:"";display:inline-block;width:.6rem;height:.6rem;border-radius:50%;margin-right:.35rem;background:var(--k)}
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

export function mountPlayer(host, morph, { step = 0, compact = false, onStep = null, autoplay = false } = {}) {
  if (!styleUsers++) dropStyle = addStyle('morph', CSS);
  const steps = morph.steps;
  const last = steps.length - 1;
  const sub = morph.sub || null;
  const state = { i: Math.max(0, Math.min(last, step ? step - 1 : 0)), values: false, vals: {}, num: null, busy: null, run: 0, playing: false, looping: false, dead: false };
  const reduced = () => { try { return prefersReducedMotion(); } catch { return false; } };

  // ---------------------------------------------------------------- skeleton
  const stage = h('div', { class: 'mo-stage', title: 'Tap to step on' });
  const measure = h('div', { class: 'mo-layer mo-measure', 'aria-hidden': 'true' });
  const sr = h('div', { class: 'mo-sr', 'aria-live': 'polite' });
  const count = h('span', { class: 'mo-count' });
  const noteText = h('span', null);
  const note = h('p', { class: 'mo-note' }, count, noteText);
  const btn = (cls, label, ic, word) => h('button', { type: 'button', class: `mo-btn ${cls}`, 'aria-label': label, title: label }, icon(ic), word ? h('span', { class: 'mo-word' }, word) : null);
  const bBack = btn('mo-back', 'Step back (Left arrow)', 'back');
  const bPlay = btn('mo-play', 'Play all the steps (Space)', 'play', 'Play');
  const bFwd = btn('mo-fwd', 'Step on (Right arrow)', 'fwd');
  const bLoop = btn('mo-loop', 'Replay this step back and forth (R)', 'loop', 'Replay');
  bLoop.setAttribute('aria-pressed', 'false');
  const bVals = sub ? h('button', { type: 'button', class: 'mo-btn mo-values', 'aria-pressed': 'false', title: 'Run the same steps with numbers (V)' }, 'Plug in values') : null;
  const dots = h('ol', { class: 'mo-dots', 'aria-label': 'Steps' });
  const dotEls = steps.map((_, k) => {
    const d = h('button', { type: 'button', class: 'mo-dot', 'aria-label': `Step ${k + 1} of ${steps.length}` });
    d.addEventListener('click', () => { stopAuto(); go(k); });
    dots.append(h('li', null, d));
    return d;
  });
  const vals = h('div', { class: 'mo-vals', hidden: true });
  const warn = h('p', { class: 'mo-warn', hidden: true, role: 'status' });
  const bar = h('div', { class: 'mo-bar' }, bBack, bPlay, bFwd, bLoop, bVals, dots);
  const root = h('section', { class: 'mo', 'data-compact': compact ? 'true' : 'false', 'data-morph': morph.id, tabindex: '0', role: 'group', 'aria-label': `Algebra animation: ${morph.title}` },
    compact ? null : h('header', { class: 'mo-head' }, h('h3', { class: 'mo-title' }, morph.title), morph.blurb ? rich(h('p', { class: 'mo-blurb' }), morph.blurb) : null),
    vals, warn, h('div', { class: 'mo-box' }, h('div', { class: 'mo-ruler' }, measure), stage), note, bar, sr);
  host.append(root);

  // ---------------------------------------------------------------- the two tracks and their sizes
  const texOf = (i) => (state.values && state.num && state.num[i] ? state.num[i] : steps[i].tex);
  const sizes = new Map();   // tex -> { w, h } at the stage's font size
  let avail = 0;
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
  const scaleOf = (tex) => { const s = sizeOf(tex); return s.w > 0 && avail > 0 ? Math.max(0.42, Math.min(1, (avail - 8) / s.w)) : 1; };
  const part = (i) => { const tex = texOf(i); return { html: renderStep(tex), scale: scaleOf(tex) }; };
  function layout() {
    avail = stage.clientWidth;
    let hi = 0;
    for (let i = 0; i <= last; i++) { const tex = texOf(i); hi = Math.max(hi, sizeOf(tex).h * scaleOf(tex)); }
    if (hi > 0) stage.style.minHeight = `${Math.ceil(hi + 18)}px`;
  }
  function show() {
    const p = part(state.i);
    const d = h('div', { class: 'mo-layer mo-cur', 'aria-hidden': 'true', style: `font-size:${p.scale}em` });
    d.innerHTML = p.html;
    stage.replaceChildren(d);
    paintMeta();
  }
  function paintMeta() {
    const st = steps[state.i];
    count.textContent = `Step ${state.i + 1} of ${steps.length}`;
    rich(noteText, st.say || '');
    dotEls.forEach((d, k) => { if (k === state.i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); d.dataset.seen = k <= state.i ? 'true' : 'false'; });
    bBack.disabled = state.i === 0;
    bFwd.disabled = state.i === last;
    sr.innerHTML = renderStep(texOf(state.i), { mathml: true });
    stage.title = state.i === last ? 'The last step' : 'Tap to step on';
    if (onStep) { try { onStep(state.i + 1); } catch { /* the host's business */ } }
  }

  // ---------------------------------------------------------------- moving
  function settleNow() { if (state.busy) { const b = state.busy; state.busy = null; b.cancel(); } }
  // Adjacent steps use the choreography written on the later step; anything else is a plain move between two lines.
  async function move(to, { flow = null, a = null, quick = false } = {}) {
    settleNow();
    const from = state.i;
    const A = a || part(from);
    state.i = to;
    const B = part(to);
    paintMeta();
    let handle;
    const opts = { reduced: reduced(), compact, duration: quick ? 620 : compact ? 1000 : 1150 };
    if (to === from + 1) handle = runMove(stage, A, B, steps[to], opts);
    else if (to === from - 1) handle = runMove(stage, B, A, steps[from], { ...opts, reverse: true });
    else handle = runMove(stage, A, B, flow ? { flow } : {}, opts);
    state.busy = handle;
    const ok = await handle.finished;
    if (state.busy === handle) state.busy = null;
    return ok;
  }
  function go(i) {
    const to = Math.max(0, Math.min(last, i));
    if (to === state.i || state.dead) return Promise.resolve(false);
    return move(to).then((ok) => { if (ok && to === last) cue('arrive'); return ok; });
  }
  function stopAuto() {
    state.run++;
    state.playing = false;
    state.looping = false;
    paintButtons();
  }
  function paintButtons() {
    bPlay.replaceChildren(icon(state.playing ? 'pause' : 'play'), h('span', { class: 'mo-word' }, state.playing ? 'Pause' : 'Play'));
    bPlay.setAttribute('aria-label', state.playing ? 'Pause' : 'Play all the steps (Space)');
    bLoop.setAttribute('aria-pressed', state.looping ? 'true' : 'false');
  }
  const readTime = (i) => Math.min(2800, 650 + String(steps[i].say || '').length * 22);
  async function playAll() {
    if (state.playing) { stopAuto(); return; }
    stopAuto();
    const run = ++state.run;
    state.playing = true;
    paintButtons();
    if (state.i === last) { await move(0, { quick: true }); if (run !== state.run) return; await wait(500); }
    while (run === state.run && state.i < last && !state.dead) {
      const ok = await go(state.i + 1);
      if (run !== state.run) return;
      if (!ok) { stopAuto(); return; }       // the tween was cut short (a resize, new numbers): do not leave "Pause" showing
      await wait(readTime(state.i));
    }
    if (run === state.run) stopAuto();
  }
  async function loopStep() {
    if (state.looping) { stopAuto(); return; }
    stopAuto();
    const run = ++state.run;
    state.looping = true;
    paintButtons();
    if (state.i === 0) { await go(1); if (run !== state.run) return; await wait(700); }
    const top = state.i;
    for (let n = 0; n < 12 && run === state.run && !state.dead; n++) {
      // A tween that was cut short (a resize, new numbers) ends the replay: do not leave the button pressed.
      if (!(await move(top - 1))) { if (run === state.run) stopAuto(); return; }
      if (run !== state.run) return;
      await wait(380);
      if (run !== state.run) return;
      if (!(await move(top))) { if (run === state.run) stopAuto(); return; }
      await wait(900);
    }
    if (run === state.run) stopAuto();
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
      if (out && out.some((t) => t && /NaN|undefined|Infinity/.test(t))) { bad = 'These values lead to a division by zero.'; out = null; }
    }
    warn.hidden = !bad;
    warn.textContent = bad || '';
    if (out) state.num = out;
    return !!out;
  }
  function flowBoxes() {
    const boxes = {};
    const d = document.createElement('div');
    d.innerHTML = renderStep(texOf(state.i));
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
  // New numbers: the line on screen changes into the same step with the new values.
  async function applyVals() {
    settleNow();
    const before = part(state.i);
    if (!compute()) return;
    // The panel was opened on a number that did not parse, so the values track never came on: it does now.
    if (!state.values && !vals.hidden) {
      state.values = true;
      bVals.setAttribute('aria-pressed', 'true');
      bVals.textContent = 'Back to symbols';
    }
    layout();
    await move(state.i, { a: before, quick: true });
  }
  async function toggleVals() {
    if (!sub) return;
    stopAuto();
    settleNow();
    const before = part(state.i);
    if (!state.values) {
      if (!Object.keys(state.vals).length) for (const s of sub.vars) state.vals[s.sym] = (sub.presets && sub.presets[0] ? sub.presets[0] : {})[s.sym] || s.value || '1';
      buildVals();
      vals.hidden = false;
      if (!compute()) return;
      state.values = true;
      layout();
      bVals.setAttribute('aria-pressed', 'true');
      bVals.textContent = 'Back to symbols';
      cue('open');
      await move(state.i, { a: before, flow: flowBoxes() });
    } else {
      state.values = false;
      vals.hidden = true;
      warn.hidden = true;
      layout();
      bVals.setAttribute('aria-pressed', 'false');
      bVals.textContent = 'Plug in values';
      cue('close');
      await move(state.i, { a: before, quick: true });
    }
  }

  // ---------------------------------------------------------------- input
  bBack.addEventListener('click', () => { stopAuto(); go(state.i - 1); });
  bFwd.addEventListener('click', () => { stopAuto(); go(state.i + 1); });
  bPlay.addEventListener('click', playAll);
  bLoop.addEventListener('click', loopStep);
  if (bVals) bVals.addEventListener('click', toggleVals);
  root.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const onButton = e.target instanceof Element && e.target.closest('button, input, a');
    const k = e.key;
    if (k === 'ArrowRight') { stopAuto(); go(state.i + 1); }
    else if (k === 'ArrowLeft') { stopAuto(); go(state.i - 1); }
    else if (k === 'Home') { stopAuto(); go(0); }
    else if (k === 'End') { stopAuto(); go(last); }
    else if ((k === ' ' || k === 'Enter') && !onButton) playAll();
    else if (k === 'r' || k === 'R') loopStep();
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
    if (dx > 36) go(state.i - 1);
    else if (state.i < last) go(state.i + 1);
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

  layout();
  // Opened on a step from a link: start one step earlier and play into it, so the move itself is seen.
  if (step > 1 && !reduced()) {
    const target = state.i;
    state.i = target - 1;
    show();
    setTimeout(() => { if (!state.dead && state.i === target - 1) go(target); }, 500);
  } else {
    show();
    if (autoplay) setTimeout(() => { if (!state.dead) playAll(); }, 450);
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
    go: (n) => go(n - 1),
    play: playAll,
    step: () => state.i + 1,
    plain: () => plainTex(texOf(state.i)),
    destroy,
  };
}
