// js/motion/story.js — the story player: chapters of a silent animation with words, on one clock.
//
//   mountStory(host, story, opts) -> { el, open(), close(), destroy(), state() }
//     story   an entry of js/data/stories.js
//   Play and pause, a chapter rail (tap a title to go there; the current one is marked), a time ruler that can be
//   dragged, the arrow keys step a chapter, and in some chapters the student can grab the point or pick the numbers:
//   the picture, the words and the numbers line follow. "Back to the story's numbers" undoes that.
//   Reduced motion: nothing plays by itself; Next steps through the finished frame of each chapter.
//   A hidden tab or a story scrolled out of sight draws nothing and plays nothing. Nothing flashes.
//
// Read aloud (off by default): the browser's own voice (speechSynthesis) reads the words of each chapter. The clock
// waits at the end of a chapter until the voice has finished it. Voices that never say they are done are timed out.
// Pausing, changing chapter, closing the fold and leaving the page stop the voice. No speechSynthesis: no switch.
// Recorded audio: recordedVoice() below is the one place a file per chapter would come in (media/manifest.js).
import { h, addStyle } from '../core/rich.js';
import { onThemeChange, prefersReducedMotion } from '../core/theme.js';
import { STORY_AUDIO } from '../../media/manifest.js';
import { createPainter, resetPalette, color } from './paint.js';
import { timeline, chapterAt, stillOf, chapterParams, fillText, plainText, spoken } from './story-core.js';
import { CSS } from './story-style.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmtT = (t) => { const s = Math.max(0, Math.round(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------------------------------------------------------------- the voice

// The seam for recorded audio: a URL for chapter i of a story, or null. media/manifest.js STORY_AUDIO is
// { '<story id>': ['media/voice/<story id>-1.mp3', ...] }, one entry per chapter (null for a chapter with none).
export function recordedVoice(storyId, i) {
  const list = STORY_AUDIO && STORY_AUDIO[storyId];
  const url = Array.isArray(list) ? list[i] : null;
  return typeof url === 'string' && url ? url : null;
}

const synth = () => (typeof window !== 'undefined' && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null);

// One voice per player. say(storyId, i, text, onDone) reads chapter i; stop() is silent at once.
function createVoice() {
  let token = 0;
  let busy = false;
  let timer = 0;
  let audio = null;
  const stop = () => {
    token++;
    busy = false;
    clearTimeout(timer);
    if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch { /* gone */ } audio = null; }
    const s = synth();
    if (s) { try { s.cancel(); } catch { /* nothing to stop */ } }
  };
  function say(storyId, i, text, onDone) {
    stop();
    const my = token;
    busy = true;
    const done = () => { if (my !== token) return; busy = false; clearTimeout(timer); if (onDone) onDone(); };
    const url = recordedVoice(storyId, i);
    if (url) {
      audio = new Audio(url);
      audio.addEventListener('ended', done);
      audio.addEventListener('error', done);
      audio.play().catch(done);
      return;
    }
    const s = synth();
    if (!s) { done(); return; }
    // One sentence at a time: long utterances are cut short by some voices, and a stuck one only holds one sentence.
    const parts = (spoken(text).match(/[^.:?!]+[.:?!]*/g) || []).map((x) => x.trim()).filter(Boolean);
    let k = 0;
    const next = () => {
      if (my !== token) return;
      if (k >= parts.length) { done(); return; }
      const sentence = parts[k++];
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = 'en';
      let fin = false;
      const end = () => { if (fin) return; fin = true; clearTimeout(timer); next(); };
      u.onend = end;
      u.onerror = end;
      // A voice that never says it has finished: go on after a generous guess of its length.
      clearTimeout(timer);
      timer = setTimeout(end, 2500 + sentence.split(' ').length * 600);
      try { s.speak(u); } catch { end(); }
    };
    next();
  }
  return { say, stop, get busy() { return busy; }, supported: () => !!synth() };
}

// ---------------------------------------------------------------- words on the page

// The words with their marks: x_y is x with y below, e^{iθ} is e with iθ above. Slots are the scene's numbers.
function richWords(parts, changed) {
  const out = [];
  for (const p of parts) {
    const nodes = [];
    const re = /\^\{([^}]*)\}|_([A-Za-z0-9])/g;
    let last = 0;
    let m;
    while ((m = re.exec(p.text))) {
      if (m.index > last) nodes.push(p.text.slice(last, m.index));
      nodes.push(m[1] != null ? h('sup', null, m[1]) : h('sub', null, m[2]));
      last = re.lastIndex;
    }
    if (last < p.text.length) nodes.push(p.text.slice(last));
    out.push(p.slot ? h('span', { class: `story-num${changed ? ' story-num-changed' : ''}` }, ...nodes) : nodes);
  }
  return out.flat();
}

// ---------------------------------------------------------------- the player

export function mountStory(host, story, opts = {}) {
  if (typeof document !== 'undefined' && !document.querySelector('style[data-for="story"]')) addStyle('story', CSS);
  const tl = timeline(story);
  const N = story.chapters.length;
  const reduced = typeof opts.reduced === 'function' ? opts.reduced : prefersReducedMotion;
  const voice = createVoice();
  const canSpeak = voice.supported() || story.chapters.some((_, i) => recordedVoice(story.id, i));
  const uid = `story-${story.id}`;

  const st = {
    t: reduced() ? stillOf(tl, 0) : stillOf(tl, 0), // the first picture is a finished one
    fresh: true,          // nothing has been played or moved yet: Play starts chapter 1 from its beginning
    atStill: false,       // paused on a chapter's finished frame by the rail or the step buttons
    playing: false,
    cur: 0,
    over: story.chapters.map(() => null),
    voiceOn: false,
    spokenFor: -1,        // the chapter the voice has started on in this pass
    visible: true,
    dead: false,
  };

  // ---- DOM
  const canvas = h('canvas', { class: 'story-canvas', role: 'img', id: `${uid}-canvas` });
  const stage = h('div', { class: 'story-stage' }, canvas);
  const hint = h('p', { class: 'story-hint', id: `${uid}-hint`, hidden: true });
  const chips = h('div', { class: 'story-chips chips', role: 'group', hidden: true });
  const head = h('span', { class: 'story-head' });
  const segs = tl.scenes.map((s, i) => h('span', { class: 'story-seg', style: `flex-grow:${s.duration}`, title: story.chapters[i].title }));
  const track = h('div', { class: 'story-track', role: 'slider', tabindex: '0', id: `${uid}-ruler`, 'aria-label': 'Time in the story', 'aria-valuemin': '0', 'aria-valuemax': String(Math.round(tl.total)) }, ...segs, head);
  const timeOut = h('span', { class: 'story-time', 'aria-hidden': 'true' });
  const playBtn = h('button', { type: 'button', class: 'btn btn-primary story-play', id: `${uid}-play` }, 'Play');
  const prevBtn = h('button', { type: 'button', class: 'btn story-step', 'aria-label': 'Previous chapter' }, '◀');
  const nextBtn = h('button', { type: 'button', class: 'btn story-step', 'aria-label': 'Next chapter' }, '▶');
  const voiceBtn = h('button', { type: 'button', class: 'btn story-voice', id: `${uid}-voice`, 'aria-pressed': 'false', hidden: !canSpeak }, 'Read aloud');
  const resetBtn = h('button', { type: 'button', class: 'btn btn-quiet story-reset', id: `${uid}-reset`, hidden: true }, 'Back to the story’s numbers');
  const controls = h('div', { class: 'story-controls' }, prevBtn, playBtn, nextBtn, timeOut, voiceBtn, resetBtn);
  const main = h('div', { class: 'story-main' }, stage, hint, chips, track, controls);

  const count = h('p', { class: 'story-count', id: `${uid}-count` });
  const title = h('h4', { class: 'story-title', id: `${uid}-title` });
  const words = h('p', { class: 'story-words', id: `${uid}-words` });
  const live = h('p', { class: 'story-live', id: `${uid}-live`, hidden: true });
  const now = h('div', { class: 'story-now', 'aria-live': 'polite' }, count, title, words, live);
  const railBtns = story.chapters.map((c, i) => h('button', { type: 'button', class: 'story-rail-btn', 'data-i': String(i) }, h('span', { class: 'story-rail-n' }, String(i + 1)), h('span', null, c.title)));
  const rail = h('ol', { class: 'story-rail', 'aria-label': 'Chapters' }, ...railBtns.map((b) => h('li', null, b)));
  const side = h('div', { class: 'story-side' }, now, rail);
  const root = h('div', { class: 'story', role: 'group', tabindex: '-1', id: uid, 'aria-label': `${story.title}. Arrow keys go to the next or previous chapter. Space plays and pauses.` }, main, side);
  host.append(root);

  // ---- numbers of the current chapter
  const sceneOf = (i) => tl.scenes[i];
  const paramsOf = (i) => chapterParams(sceneOf(i), st.over[i]);
  const factsOf = (i) => { const s = sceneOf(i); return s.facts ? s.facts(paramsOf(i)) : {}; };
  const textOf = (i) => plainText(story.chapters[i].text, factsOf(i));
  const changed = () => st.over.some((o) => o && Object.keys(o).length);

  // ---- drawing
  let cssW = 0, cssH = 0;
  let panels = [];
  function size() {
    const w = Math.max(200, stage.clientWidth || 320);
    const s = sceneOf(st.cur);
    const two = (s && s.panels === 2);
    let hh;
    if (w < 560) hh = two ? w * 1.3 : w * 0.95;
    else hh = w / (two ? 2 : 1.6);
    hh = Math.min(hh, Math.max(300, (window.innerHeight || 800) * 0.78));
    cssW = w;
    cssH = Math.round(hh);
    canvas.style.height = `${cssH}px`;
  }
  function draw() {
    if (st.dead) return;
    const i = st.cur;
    const s = sceneOf(i);
    if (!cssW) size();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(cssW * dpr)), H = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cssW, cssH);
    const g = createPainter(c, cssW, cssH, {});
    const panel = g.panel;
    panels = [];
    // Remember where each panel put its plane, so a pointer can be turned back into a point.
    g.panel = (k, n, frame, ttl) => {
      panel(k, n, frame, ttl);
      const o = g.px([0, 0]), e = g.px([1, 1]);
      const b = g.bounds();
      const tl0 = g.px([b.x0, b.y1]), br = g.px([b.x1, b.y0]);
      panels[k] = { ox: o[0], oy: o[1], sx: e[0] - o[0], sy: o[1] - e[1], x0: tl0[0], y0: tl0[1], x1: br[0], y1: br[1] };
      return g;
    };
    const p = paramsOf(i);
    const local = clamp(st.t - tl.starts[i], 0, s.duration);
    try { s.draw(g, local, p); } finally { g.end(); }
    // Rings round what can be grabbed.
    for (const d of s.drag || []) {
      const P = panels[d.panel || 0];
      if (!P) continue;
      const z = d.at(p);
      const x = P.ox + z[0] * P.sx, y = P.oy - z[1] * P.sy;
      if (x < P.x0 || x > P.x1 || y < P.y0 || y > P.y1) continue;
      c.save();
      c.strokeStyle = color('text', 0.85);
      c.lineWidth = 2;
      c.setLineDash([4, 3]);
      c.beginPath();
      c.arc(x, y, dragging && dragging.key === d.key ? 17 : 14, 0, 2 * Math.PI);
      c.stroke();
      c.restore();
    }
    // The ruler and the time.
    head.style.left = `${((st.t / tl.total) * 100).toFixed(3)}%`;
    timeOut.textContent = `${fmtT(st.t)} / ${fmtT(tl.total)}`;
    const sec = String(Math.round(st.t));
    if (track.getAttribute('aria-valuenow') !== sec) {
      track.setAttribute('aria-valuenow', sec);
      track.setAttribute('aria-valuetext', `Chapter ${i + 1}, ${story.chapters[i].title}, ${fmtT(st.t)}`);
    }
  }

  // The words, the chips and the buttons for the current chapter.
  function showChapter() {
    const i = st.cur;
    const ch = story.chapters[i];
    const s = sceneOf(i);
    const p = paramsOf(i);
    const mine = !!(st.over[i] && Object.keys(st.over[i]).length);
    count.textContent = `Chapter ${i + 1} of ${N}`;
    title.textContent = ch.title;
    words.replaceChildren(...richWords(fillText(ch.text, s.facts ? s.facts(p) : {}), mine));
    const line = s.live ? s.live(p) : '';
    live.hidden = !line;
    live.replaceChildren(...(line ? [h('span', { class: 'story-live-k' }, mine ? 'Your numbers: ' : 'The numbers: '), ...richWords([{ text: line }], false)] : []));
    canvas.setAttribute('aria-label', `${ch.title}. ${line || ''}`);
    railBtns.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    const grabs = (s.drag || []).map((d) => d.label || d.key);
    hint.hidden = !grabs.length;
    hint.textContent = grabs.length ? `Drag ${grabs.join(' or ')} in the picture.` : '';
    canvas.style.touchAction = grabs.length ? 'none' : 'pan-y';
    canvas.classList.toggle('story-grab', !!grabs.length);
    chips.replaceChildren();
    chips.hidden = !(s.chips && s.chips.length);
    for (const c of s.chips || []) {
      chips.append(h('span', { class: 'story-chips-label' }, c.label));
      c.options.forEach((o) => {
        const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(JSON.stringify(p[c.key]) === JSON.stringify(o.value)) }, o.label);
        b.addEventListener('click', () => { setOver(i, { [c.key]: o.value }); });
        chips.append(b);
      });
    }
    resetBtn.hidden = !changed();
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === N - 1;
    syncPlay();
  }
  function syncPlay() {
    const atEnd = st.t >= tl.total - 0.05;
    if (reduced()) playBtn.textContent = st.cur === N - 1 && !st.fresh ? 'Start again' : st.fresh ? 'Begin' : 'Next chapter';
    else playBtn.textContent = st.playing ? 'Pause' : atEnd ? 'Play again' : 'Play';
    root.dataset.state = st.playing ? 'playing' : 'paused';
    voiceBtn.setAttribute('aria-pressed', String(st.voiceOn));
  }
  function setOver(i, patch) {
    st.over[i] = { ...(st.over[i] || {}), ...patch };
    st.fresh = false;
    showChapter();
    draw();
  }

  // ---- the clock
  let raf = 0, last = 0;
  const running = () => st.playing && st.visible && !document.hidden && !st.dead;
  function enter(i) {
    if (i === st.cur) return;
    voice.stop();
    st.spokenFor = -1;
    st.cur = i;
    size();
    showChapter();
  }
  function speakNow() {
    if (!st.voiceOn || st.spokenFor === st.cur) return;
    st.spokenFor = st.cur;
    const i = st.cur;
    voice.say(story.id, i, textOf(i), () => { if (st.playing) kick(); });
  }
  function frame(now) {
    raf = 0;
    if (st.dead) return;
    if (!host.isConnected) { api.destroy(); return; }
    const dt = (now - last) / 1000;
    last = now;
    if (running()) {
      const step = dt > 0 && dt < 0.25 ? dt : 0;   // a long gap (a stalled page) moves nothing
      const i = st.cur;
      const end = tl.ends[i];
      let t = st.t + step;
      if (t >= end - 1e-3 && st.voiceOn && voice.busy) t = end - 1e-3;   // wait for the voice
      if (t >= tl.total) { t = tl.total; st.playing = false; voice.stop(); }
      st.t = t;
      const k = chapterAt(tl, Math.min(t, tl.total - 1e-6));
      if (k !== i) enter(k);
      if (st.playing) speakNow();
      syncPlay();
    }
    draw();
    if (running()) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && running()) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function play() {
    if (reduced()) return;
    // From a chapter's finished frame (where a tap on the rail lands), play that chapter from its beginning.
    if (st.fresh || st.atStill || st.t >= tl.total - 0.05) { st.t = st.fresh || st.atStill ? tl.starts[st.cur] : 0; enter(chapterAt(tl, st.t)); }
    st.fresh = false;
    st.atStill = false;
    st.playing = true;
    speakNow();
    syncPlay();
    kick();
  }
  function pause() {
    st.playing = false;
    voice.stop();
    st.spokenFor = -1;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    syncPlay();
    draw();
  }
  function seek(t, { keepPlaying = true } = {}) {
    st.fresh = false;
    st.atStill = false;
    st.t = clamp(t, 0, tl.total);
    const k = chapterAt(tl, Math.min(st.t, tl.total - 1e-6));
    if (k !== st.cur) enter(k);
    if (!keepPlaying && st.playing) pause();
    syncPlay();
    draw();
  }
  // Go to chapter i: its start when playing, its finished frame otherwise (and always under reduced motion).
  function goto(i) {
    i = clamp(i, 0, N - 1);
    const t = reduced() || !st.playing ? stillOf(tl, i) : tl.starts[i];
    voice.stop();
    st.spokenFor = -1;
    seek(t);
    st.atStill = !st.playing;
    if (st.playing) speakNow();
    else if (st.voiceOn && reduced()) speakNow();
  }
  function toggle() {
    if (reduced()) {
      if (st.fresh) { st.fresh = false; goto(0); return; }
      goto(st.cur === N - 1 ? 0 : st.cur + 1);
      return;
    }
    if (st.playing) pause(); else play();
  }

  // ---- input
  const off = [];
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
  on(playBtn, 'click', toggle);
  on(prevBtn, 'click', () => goto(st.cur - 1));
  on(nextBtn, 'click', () => goto(st.cur + 1));
  railBtns.forEach((b, i) => on(b, 'click', () => goto(i)));
  on(voiceBtn, 'click', () => {
    st.voiceOn = !st.voiceOn;
    if (!st.voiceOn) { voice.stop(); st.spokenFor = -1; }
    else if (st.playing || reduced()) { st.spokenFor = -1; speakNow(); }
    syncPlay();
  });
  on(resetBtn, 'click', () => { st.over = story.chapters.map(() => null); showChapter(); draw(); });

  // The ruler: drag anywhere on it. Under reduced motion it lands on a chapter's finished frame.
  let scrubbing = false;
  const tAt = (e) => { const r = track.getBoundingClientRect(); return clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1) * tl.total; };
  const scrubTo = (t) => { if (reduced()) goto(chapterAt(tl, Math.min(t, tl.total - 1e-6))); else seek(t); };
  on(track, 'pointerdown', (e) => { scrubbing = true; try { track.setPointerCapture(e.pointerId); } catch { /* none */ } voice.stop(); st.spokenFor = -1; scrubTo(tAt(e)); e.preventDefault(); });
  on(track, 'pointermove', (e) => { if (scrubbing) scrubTo(tAt(e)); });
  const endScrub = () => { if (!scrubbing) return; scrubbing = false; if (st.playing) speakNow(); };
  on(track, 'pointerup', endScrub);
  on(track, 'pointercancel', endScrub);
  on(track, 'keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (d) { e.preventDefault(); e.stopPropagation(); if (reduced()) goto(st.cur + d); else seek(st.t + d * 2); return; }
    if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); goto(0); }
    if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); goto(N - 1); }
  });

  // Grab a point in the picture. A tap that grabs nothing plays or pauses.
  let dragging = null;
  let downAt = null;
  const toPlane = (e, P) => { const r = canvas.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; return [(x - P.ox) / P.sx, (P.oy - y) / P.sy]; };
  const handleAt = (e) => {
    const s = sceneOf(st.cur);
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const reach = e.pointerType === 'touch' ? 30 : 20;
    let best = null, bd = reach;
    for (const d of s.drag || []) {
      const P = panels[d.panel || 0];
      if (!P) continue;
      const z = d.at(paramsOf(st.cur));
      const dd = Math.hypot(P.ox + z[0] * P.sx - x, P.oy - z[1] * P.sy - y);
      if (dd < bd) { bd = dd; best = d; }
    }
    return best;
  };
  on(canvas, 'pointerdown', (e) => {
    const d = handleAt(e);
    downAt = [e.clientX, e.clientY];
    if (!d) return;
    dragging = d;
    if (st.playing) pause();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* none */ }
    e.preventDefault();
    draw();
  });
  on(canvas, 'pointermove', (e) => {
    if (!dragging) { canvas.style.cursor = handleAt(e) ? 'grab' : ''; return; }
    const P = panels[dragging.panel || 0];
    if (!P) return;
    const z = toPlane(e, P);
    setOver(st.cur, dragging.set(paramsOf(st.cur), z));
  });
  const endDrag = (e) => {
    const was = dragging;
    dragging = null;
    if (was) { draw(); return; }
    if (e.type === 'pointerup' && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6 && !reduced()) toggle();
    downAt = null;
  };
  on(canvas, 'pointerup', endDrag);
  on(canvas, 'pointercancel', endDrag);

  on(root, 'keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const inButton = e.target instanceof Element && e.target.closest('button');
    if (e.key === 'ArrowRight') { e.preventDefault(); goto(st.cur + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goto(st.cur - 1); }
    else if ((e.key === ' ' || e.key === 'k') && !inButton) { e.preventDefault(); toggle(); }
  });

  // ---- the page around it
  let ro = null;
  try { ro = new ResizeObserver(() => { const w = stage.clientWidth; if (w && Math.abs(w - cssW) > 1) { size(); draw(); } }); ro.observe(stage); } catch { ro = null; }
  let io = null;
  try {
    io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        st.visible = en.isIntersecting;
        if (!st.visible && st.playing) pause();
        if (st.visible) draw();
      }
    }, { threshold: 0.05 });
    io.observe(root);
  } catch { io = null; }
  const onVis = () => { if (document.hidden && st.playing) pause(); };
  on(document, 'visibilitychange', onVis);
  on(window, 'pagehide', () => pause());
  off.push(onThemeChange(() => { resetPalette(); draw(); }));
  let mq = null;
  try { mq = matchMedia('(prefers-reduced-motion: reduce)'); } catch { mq = null; }
  if (mq && mq.addEventListener) on(mq, 'change', () => { if (reduced() && st.playing) pause(); goto(st.cur); syncPlay(); });

  const api = {
    el: root,
    open() { size(); draw(); },
    close() { pause(); },
    state: () => ({ t: st.t, chapter: st.cur, playing: st.playing, voiceOn: st.voiceOn, changed: changed(), total: tl.total }),
    // For tests: where a handle is on the screen (client pixels), or null.
    handle(key) {
      const d = (sceneOf(st.cur).drag || []).find((x) => x.key === key);
      const P = d && panels[d.panel || 0];
      if (!P) return null;
      const z = d.at(paramsOf(st.cur));
      const r = canvas.getBoundingClientRect();
      return [r.left + P.ox + z[0] * P.sx, r.top + P.oy - z[1] * P.sy];
    },
    // For tests: go to a chapter and a time inside it, paused.
    show(i, local) { pause(); seek(tl.starts[clamp(i, 0, N - 1)] + (local == null ? sceneOf(i).duration - 0.02 : local)); },
    destroy() {
      if (st.dead) return;
      st.dead = true;
      st.playing = false;
      voice.stop();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      for (const f of off.splice(0)) { try { f(); } catch { /* gone */ } }
      root.remove();
    },
  };
  root.__story = api;
  st.cur = chapterAt(tl, st.t);
  size();
  showChapter();
  draw();
  return api;
}
