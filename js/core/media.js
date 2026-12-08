// js/core/media.js — the Watch panels: a narrated video or a short film, on the places that have one.
//
// The router calls mountMedia(section, stationId) after a station has mounted. A place with nothing to
// watch gets nothing. A place with a video (media/manifest.js) or a film (js/data/films.js) gets one
// closed fold per item, right under the station header.
//
//   * Lazy. A closed fold holds no <video> and no <iframe>. Opening it builds the player. The video
//     asks for metadata only until the student presses play. A film loads its page (and GSAP) then.
//   * One clock per film. The film page never animates on its own. This panel seeks it from one
//     requestAnimationFrame loop, so Pause freezes it, a hidden tab draws nothing, and reduced motion
//     steps from one finished frame to the next instead of playing.
//   * The numbers a film computes are copied next to it as text for screen readers. A narrow screen
//     gets the film's own stacked layout, with every line at 15px or more.
//   * Closing a fold, or leaving the place, stops the sound and the clock. The panel cleans up after
//     itself when its station section leaves the page, so the router needs no unmount hook.
//
// createFilmPlayer and filmStops are the clock and the labels with no DOM, so Node can import them.

import { VIDEOS } from '../../media/manifest.js';
import { filmsFor } from '../data/films.js';
import { storiesFor } from '../data/stories.js';
import { getTheme, onThemeChange, prefersReducedMotion } from './theme.js';

const END_EPS = 1e-3;
const FPS = 30;
const DESIGN_W = 1280;
const CROP_H = 600;
const PORTRAIT_W = 835; // below this the film page stacks itself (films/shared/stack.js uses the same cut)
const VIDEO_ERROR_TEXT = 'The video did not load. Everything else on this page works without it.';
const FILM_ERROR_TEXT = 'The animation did not load. Everything else on this page works without it.';

// ---------------------------------------------------------------- pure helpers

export function videosFor(stationId) {
  return (Array.isArray(VIDEOS) ? VIDEOS : []).filter((v) => v && v.station === stationId && typeof v.src === 'string' && v.src);
}

export function hasMedia(stationId) {
  return storiesFor(stationId).length > 0 || videosFor(stationId).length > 0 || filmsFor(stationId).length > 0;
}

// 165 -> '2 min 45 s', 8 -> '8 s', 11.6 -> '12 s'.
export function fmtLength(seconds) {
  const s = Math.round(Number(seconds) || 0);
  if (s <= 0) return '';
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (!m) return `${r} s`;
  return r ? `${m} min ${r} s` : `${m} min`;
}

function fmtTime(t) {
  const tenths = Math.round(Number(t) * 10 + 1e-6);
  return `${(tenths / 10).toFixed(1)} s`;
}

// The finished frames a reduced-motion reader steps through: just before each beat after the first, then the end.
export function filmStops(duration, beats) {
  const D = Math.max(0, Number(duration) || 0);
  const b = (Array.isArray(beats) ? beats : []).map(Number).filter((x) => Number.isFinite(x) && x > 0.1 && x < D - 0.1).sort((x, y) => x - y);
  const stops = b.map((x) => Math.max(0, x - 0.05));
  stops.push(D);
  return [...new Set(stops.map((x) => Math.round(x * 1000) / 1000))];
}

// One requestAnimationFrame loop. A gap longer than a few frames (a hidden tab, a stalled page) moves nothing.
function createMotion() {
  let raf = 0;
  return {
    run(ms, onStep, onDone) {
      this.cancel();
      let elapsed = 0;
      let last = null;
      const tick = (now) => {
        const dt = last === null ? 0 : now - last;
        last = now;
        if (dt > 0 && dt < 250) elapsed += dt;
        if (elapsed >= ms) {
          raf = 0;
          onDone();
          return;
        }
        onStep(elapsed / ms);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    },
    cancel() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

// env: { duration, beats, seek(t), onChange(state), reduced(), motion }.
export function createFilmPlayer(env) {
  const D = Math.max(0.001, Number(env.duration) || 0.001);
  const motion = env.motion || createMotion();
  const reduced = typeof env.reduced === 'function' ? env.reduced : prefersReducedMotion;
  const stops = filmStops(D, env.beats);
  let t = D;               // a film opens on its last, finished frame
  let playing = false;
  let watched = false;     // false until the reader has started it once
  let dead = false;

  const atEnd = () => t >= D - END_EPS;
  const emit = () => { if (typeof env.onChange === 'function') env.onChange(state()); };
  function put(v) {
    t = Math.min(D, Math.max(0, v));
    if (typeof env.seek === 'function') env.seek(t);
  }
  function label() {
    if (reduced()) return atEnd() && watched ? 'Start again' : 'Next step';
    if (playing) return 'Pause';
    return atEnd() && watched ? 'Play again' : 'Play';
  }
  function state() {
    return { t, duration: D, playing, watched, atEnd: atEnd(), label: label(), reduced: !!reduced() };
  }
  function pause() {
    if (!playing) return;
    motion.cancel();
    playing = false;
    emit();
  }
  function play() {
    if (dead) return;
    const from = atEnd() ? 0 : t;
    watched = true;
    playing = true;
    put(from);
    const span = D - from;
    motion.run(span * 1000, (u) => {
      put(from + u * span);
      emit();
    }, () => {
      playing = false;
      put(D);
      emit();
    });
    emit();
  }
  function step() {
    if (dead) return;
    motion.cancel();
    playing = false;
    if (!watched || atEnd()) {
      watched = true;
      put(stops[0]);
    } else {
      const next = stops.find((s) => s > t + END_EPS);
      put(next === undefined ? D : next);
    }
    emit();
  }
  function toggle() {
    if (reduced()) return step();
    if (playing) return pause();
    return play();
  }
  function nearestStop(v) {
    let best = stops.length ? stops[stops.length - 1] : D;
    let bestD = Infinity;
    for (const s of stops) {
      const d = Math.abs(s - v);
      if (d < bestD) { best = s; bestD = d; }
    }
    return best;
  }
  function scrub(v) {
    if (dead) return;
    if (playing) {
      motion.cancel();
      playing = false;
    }
    watched = true;
    put(reduced() ? nearestStop(Number(v)) : v);
    emit();
  }
  // The OS motion setting can change while the panel is open. A film that was playing stops where it is.
  function noteMotion() {
    if (dead) return;
    if (reduced() && playing) {
      motion.cancel();
      playing = false;
    }
    emit();
  }
  function destroy() {
    dead = true;
    motion.cancel();
    playing = false;
  }
  return { toggle, play, pause, step, scrub, noteMotion, destroy, state, stops, get t() { return t; }, get playing() { return playing; } };
}

// ---------------------------------------------------------------- DOM (browser only)

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) n.append(typeof c === 'string' ? document.createTextNode(c) : c);
  return n;
}

const PLAY_ICON = '<svg class="media-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/></svg>';

// One closed fold. build(body) runs the first time it opens and returns { close(), destroy() }.
function fold(id, kind, title, meta, build) {
  const icon = el('span', { class: 'media-icon-wrap' });
  icon.innerHTML = PLAY_ICON;
  const summary = el('summary', { id: `${id}-toggle`, class: 'media-summary' },
    icon,
    el('span', { class: 'media-head' },
      el('span', { class: 'media-kind' }, kind),
      el('span', { class: 'media-title', id: `${id}-title` }, title),
      meta ? el('span', { class: 'media-meta' }, meta) : null));
  const body = el('div', { class: 'media-body', id: `${id}-body` });
  const details = el('details', { class: 'panel media-item', id, 'data-media': kind.toLowerCase() }, summary, body);
  let api = null;
  const onToggle = () => {
    if (details.open) {
      if (!api) api = build(body) || {};
      else if (typeof api.open === 'function') api.open();
    } else if (api && typeof api.close === 'function') api.close();
  };
  details.addEventListener('toggle', onToggle);
  return {
    node: details,
    destroy() {
      details.removeEventListener('toggle', onToggle);
      if (api && typeof api.destroy === 'function') api.destroy();
      api = null;
    },
  };
}

function buildVideo(body, id, v) {
  const sum = el('p', { class: 'media-lede', id: `${id}-summary` }, v.summary || '');
  const video = el('video', {
    class: 'media-video', id: `${id}-player`, controls: true, playsinline: true, preload: 'metadata',
    'aria-describedby': `${id}-summary`, 'aria-label': `Video: ${v.title}`,
    ...(v.poster ? { poster: v.poster } : {}),
  });
  video.playsInline = true;
  video.append(el('source', { src: v.src, type: /\.webm(?:[?#]|$)/i.test(v.src) ? 'video/webm' : 'video/mp4' }));
  // Captions are shown under the picture as page text, so they never cover the mathematics and stay
  // readable on a phone. The track is loaded 'hidden': the cues fire, the browser draws nothing.
  const caption = el('p', { class: 'media-caption', id: `${id}-caption`, hidden: true });
  let track = null;
  const onCue = () => {
    const cues = track && track.track && track.track.activeCues ? [...track.track.activeCues] : [];
    caption.textContent = cues.map((c) => String(c.text || '').replace(/<[^>]*>/g, '')).join(' ');
  };
  if (v.captions) {
    track = el('track', { kind: 'captions', src: v.captions, srclang: 'en', label: 'English' });
    video.append(track);
    track.track.mode = 'hidden';
    track.addEventListener('cuechange', onCue);
    // Safari: 'cuechange' is only sure to fire on the TextTrack itself, and its own caption chooser can put a track that
    // was set to 'hidden' before the video loaded back to 'disabled' (no cues, so no caption text). Listen on both, and
    // put 'hidden' back once the video knows its tracks. A track the viewer turned on in the player ('showing') stays on.
    try { track.track.addEventListener('cuechange', onCue); } catch { /* no TextTrack events */ }
    const keepCues = () => { try { if (track.track.mode === 'disabled') track.track.mode = 'hidden'; } catch { /* gone */ } };
    video.addEventListener('loadedmetadata', keepCues);
    video.addEventListener('play', keepCues);
    caption.hidden = false;
  }
  video.append('Your browser cannot play this video.');
  const error = el('p', { class: 'muted media-error', id: `${id}-error`, role: 'alert', hidden: true }, VIDEO_ERROR_TEXT);
  const onFail = () => { error.hidden = false; video.hidden = true; caption.hidden = true; };
  video.addEventListener('error', onFail);
  video.querySelector('source').addEventListener('error', onFail);
  body.append(sum, video, caption, error);
  const stop = () => { try { video.pause(); } catch { /* gone */ } };
  return {
    close: stop,
    destroy() {
      stop();
      try { video.removeAttribute('src'); video.replaceChildren(); video.load(); } catch { /* gone */ }
    },
  };
}

// A story: chapters of a silent animation with words (js/motion/story.js, loaded when the fold first opens).
function buildStory(body, id, story) {
  const lede = el('p', { class: 'media-lede', id: `${id}-lede` }, story.summary || '');
  const wait = el('p', { class: 'film-wait muted', id: `${id}-wait`, role: 'status' }, 'Loading the animation.');
  body.append(lede, wait);
  let player = null;
  let dead = false;
  let open = true;
  import('../motion/story.js').then((m) => {
    if (dead) return;
    wait.remove();
    player = m.mountStory(body, story);
    if (!open) player.close();
  }).catch((err) => {
    console.warn('[mv] story did not load', err);
    wait.textContent = FILM_ERROR_TEXT;
    wait.setAttribute('role', 'alert');
  });
  return {
    open() { open = true; if (player) player.open(); },
    close() { open = false; if (player) player.close(); },
    destroy() { dead = true; if (player) player.destroy(); player = null; },
  };
}

function buildFilm(body, id, film) {
  const cleanups = [];
  let player = null;
  let win = null;
  let D = 0;
  let lastReadout = '';

  const lede = el('p', { class: 'media-lede', id: `${id}-lede` }, film.lede || '');
  const stage = el('div', { class: 'film-stage', id: `${id}-stage` });
  const scaler = el('div', { class: 'film-scaler' });
  const frame = el('iframe', {
    class: 'film-frame', id: `${id}-frame`, title: `Animation: ${film.title}`,
    width: '1280', height: '720', tabindex: '-1', 'aria-hidden': 'true', scrolling: 'no',
  });
  frame.style.visibility = 'hidden'; // hidden until the end frame has been sought, so the first picture is a finished one
  const wait = el('p', { class: 'film-wait muted', id: `${id}-wait`, role: 'status' }, 'Loading the animation.');
  scaler.append(frame);
  stage.append(scaler, wait);

  const btn = el('button', { type: 'button', class: 'btn btn-primary film-play', id: `${id}-play`, disabled: true }, 'Play');
  const range = el('input', { type: 'range', id: `${id}-scrub`, min: '0', max: '0', step: '1', value: '0', 'aria-label': 'Animation time', disabled: true });
  const out = el('output', { id: `${id}-time`, for: `${id}-scrub` }, '');
  const controls = el('div', { class: 'film-controls slider-row' }, btn, range, out);

  let chips = null;
  const chipButtons = [];
  const options = film.choices && Array.isArray(film.choices.options) ? film.choices.options : [];
  let choice = film.choices && Number.isInteger(film.choices.start) && options[film.choices.start] ? film.choices.start : 0;
  if (options.length > 1) {
    chips = el('div', { class: 'film-choices chips', role: 'group', id: `${id}-choices`, 'aria-label': film.choices.label || 'Numbers' });
    options.forEach((opt, i) => {
      const b = el('button', { type: 'button', class: 'chip', id: `${id}-choice-${i}`, 'aria-pressed': i === choice ? 'true' : 'false' }, opt.label);
      const onPick = () => {
        choice = i;
        chipButtons.forEach((x, k) => x.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
        pushParams();
        // New numbers: show the finished picture for them, ready to play from the start.
        if (player) player.scrub(D);
      };
      b.addEventListener('click', onPick);
      cleanups.push(() => b.removeEventListener('click', onPick));
      chipButtons.push(b);
      chips.append(b);
    });
  }

  const readout = el('div', { class: 'film-readout sr-only', id: `${id}-readout`, 'aria-live': 'off' });
  let links = null;
  if (Array.isArray(film.links) && film.links.length) {
    links = el('nav', { class: 'film-links', id: `${id}-links`, 'aria-label': 'The same move elsewhere' });
    links.append(el('span', { class: 'film-links-label muted' }, 'The same move:'));
    for (const [href, label] of film.links) links.append(el('a', { class: 'chip', href }, label));
  }
  body.append(...[lede, stage, controls, chips, readout, links].filter(Boolean));

  // Wide: scale the 1280 x 720 page to the stage and crop it to its top 600 rows. Narrow: the page
  // stacks itself and the stage is exactly as tall as that stack. Neither one scrolls sideways.
  let fittedW = -1;
  let fittedMode = '';
  let fittedH = -1;
  function rootHeight() {
    try {
      const root = win && win.document && win.document.getElementById('root');
      return root && root.scrollHeight > 40 ? root.scrollHeight + 8 : 0;
    } catch { return 0; }
  }
  function fit() {
    const w = stage.clientWidth || 0;
    if (w < 2) return;
    if (w < PORTRAIT_W) {
      const widthChanged = fittedMode !== 'portrait' || Math.abs(w - fittedW) >= 1;
      if (widthChanged) {
        frame.style.width = '100%';
        frame.style.transform = 'none';
        scaler.style.width = '100%';
        try { if (win && typeof win.__fit === 'function') win.__fit(); } catch { /* unloaded */ }
      }
      const h = rootHeight() || Math.round(w * 1.45);
      if (!widthChanged && Math.abs(h - fittedH) < 2) return;
      fittedW = w;
      fittedMode = 'portrait';
      fittedH = h;
      frame.style.height = `${h}px`;
      scaler.style.height = `${h}px`;
      stage.style.height = `${h}px`;
      return;
    }
    if (fittedMode === 'wide' && Math.abs(w - fittedW) < 1) return;
    fittedW = w;
    fittedMode = 'wide';
    fittedH = -1;
    const scale = w / DESIGN_W;
    frame.style.width = `${DESIGN_W}px`;
    frame.style.height = '720px';
    frame.style.transform = `scale(${scale})`;
    scaler.style.width = `${w}px`;
    scaler.style.height = `${CROP_H * scale}px`;
    stage.style.height = `${CROP_H * scale}px`;
    try { if (win && typeof win.__fit === 'function') win.__fit(); } catch { /* unloaded */ }
  }
  // fit() writes the stage height, so it watches a zero-height strip that is only as wide as the stage.
  const probe = el('div', { class: 'film-probe', 'aria-hidden': 'true' });
  stage.append(probe);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => { fit(); if (player && !player.playing) mirror(true); });
    ro.observe(probe);
    cleanups.push(() => ro.disconnect());
  } else {
    addEventListener('resize', fit);
    cleanups.push(() => removeEventListener('resize', fit));
  }

  let motionMedia = null;
  try { motionMedia = matchMedia('(prefers-reduced-motion: reduce)'); } catch { motionMedia = null; }
  if (motionMedia && typeof motionMedia.addEventListener === 'function') {
    const onMotion = () => { if (player) player.noteMotion(); };
    motionMedia.addEventListener('change', onMotion);
    cleanups.push(() => motionMedia.removeEventListener('change', onMotion));
  }

  function theme() {
    try {
      if (win && win.document) win.document.documentElement.setAttribute('data-theme', getTheme() === 'light' ? 'light' : 'dark');
    } catch { /* the page is gone */ }
  }
  cleanups.push(onThemeChange(theme));

  function mirror(final) {
    if (!win) return;
    let lines = [];
    try {
      const hc = win.__hostclock;
      if (hc && typeof hc.readouts === 'function') lines = hc.readouts();
    } catch { return; }
    const text = lines.join('\n');
    if (text !== lastReadout) {
      lastReadout = text;
      readout.replaceChildren(...lines.map((s) => el('div', null, s)));
    }
    readout.hidden = !lines.length;
    readout.setAttribute('aria-live', final ? 'polite' : 'off');
  }

  function seek(t) {
    try {
      const hc = win.__hostclock;
      if (hc && typeof hc.seek === 'function') {
        hc.seek(t);
        return;
      }
      win.__tl.progress(D > 0 ? t / D : 1);
      if (win.gsap && win.gsap.ticker && typeof win.gsap.ticker.sleep === 'function') win.gsap.ticker.sleep();
    } catch { /* unloaded */ }
  }

  // The film's own numbers (film.params) and the chip the student picked. The page redraws the frame it is on.
  function pushParams() {
    if (!win) return;
    const hc = win.__hostclock;
    if (!hc || typeof hc.setParams !== 'function') return;
    const params = { ...(film.params || {}), ...((options[choice] && options[choice].params) || {}) };
    try {
      const res = hc.setParams(params);
      if (!res || res.ok !== true) console.warn('[mv] film params refused:', res && res.error);
    } catch (err) {
      console.warn('[mv] film params threw', err);
    }
    if (fittedMode === 'portrait') fit();
  }

  function sync(s) {
    btn.textContent = s.label;
    range.value = String(Math.round(s.t * FPS));
    out.textContent = `${fmtTime(s.t)} / ${fmtTime(s.duration)}`;
    body.dataset.state = s.playing ? 'playing' : (s.atEnd ? 'end' : 'paused');
    mirror(!s.playing);
    if (fittedMode === 'portrait' && !s.playing) fit();
  }

  function fail() {
    wait.textContent = FILM_ERROR_TEXT;
    wait.setAttribute('role', 'alert');
  }

  function ready() {
    try {
      win = frame.contentWindow;
      if (!win || !win.location || win.location.href === 'about:blank') return;
      const tl = win.__tl;
      if (!tl || typeof tl.progress !== 'function') throw new Error('no timeline');
      D = tl.duration();
    } catch {
      win = null;
      fail();
      return;
    }
    if (player) player.destroy();
    theme();
    const beats = Array.isArray(win.__beats) ? win.__beats : [];
    player = createFilmPlayer({ duration: D, beats, seek, onChange: sync, reduced: prefersReducedMotion });
    range.max = String(Math.round(D * FPS));
    btn.disabled = false;
    range.disabled = false;
    fit();
    seek(D);
    pushParams();
    sync(player.state());
    let shown = false;
    const show = () => {
      if (shown || !player) return;
      shown = true;
      frame.style.visibility = 'visible';
      if (wait.isConnected) wait.remove();
      fittedW = -1;
      fit();
    };
    let fonts = null;
    try { fonts = win.document.fonts; } catch { fonts = null; }
    if (fonts && fonts.status !== 'loaded' && fonts.ready && typeof fonts.ready.then === 'function') {
      fonts.ready.then(show, show);
      const timer = setTimeout(show, 1500);
      cleanups.push(() => clearTimeout(timer));
    } else show();
  }

  const onLoad = () => ready();
  const onClick = () => { if (player) player.toggle(); };
  const onInput = () => { if (player) player.scrub(Number(range.value) / FPS); };
  frame.addEventListener('load', onLoad);
  btn.addEventListener('click', onClick);
  range.addEventListener('input', onInput);
  cleanups.push(() => frame.removeEventListener('load', onLoad), () => btn.removeEventListener('click', onClick), () => range.removeEventListener('input', onInput));
  frame.src = film.src;
  fit();

  return {
    open() { fittedW = -1; fit(); },
    close() { if (player) player.pause(); },
    destroy() {
      if (player) player.destroy();
      player = null;
      for (const fn of cleanups.splice(0)) {
        try { fn(); } catch { /* keep going */ }
      }
      win = null;
      try { frame.src = 'about:blank'; } catch { /* gone */ }
    },
  };
}

// Builds the Watch block for a station, or nothing. Returns an unmount function; it also runs by itself
// when `section` leaves the page.
export function mountMedia(section, stationId) {
  if (!section || !section.isConnected || !hasMedia(stationId)) return () => {};
  if (section.querySelector(':scope > .media-block')) return () => {};
  const videos = videosFor(stationId);
  const films = filmsFor(stationId);
  const stories = storiesFor(stationId);
  const block = el('section', { class: 'media-block', id: `${stationId}-watch`, 'aria-label': 'Watch' });
  const folds = [];
  for (const s of stories) {
    const id = `${stationId}-story-${s.id}`;
    const meta = `${s.chapters.length} chapters · no sound, words on screen`;
    folds.push(fold(id, 'Animation', s.title, meta, (body) => buildStory(body, id, s)));
  }
  for (const v of videos) {
    const id = `${stationId}-video-${v.id}`;
    const meta = [fmtLength(v.seconds), v.narrated ? (v.captions ? 'voice and captions' : 'voice') : (v.captions ? 'silent, with captions' : 'silent')].filter(Boolean).join(' · ');
    folds.push(fold(id, 'Video', v.title, meta, (body) => buildVideo(body, id, v)));
  }
  for (const f of films) {
    const id = `${stationId}-film-${f.id}`;
    const meta = [fmtLength(f.seconds), 'no sound'].filter(Boolean).join(' · ');
    folds.push(fold(id, 'Animation', f.title, meta, (body) => buildFilm(body, id, f)));
  }
  for (const f of folds) block.append(f.node);

  const header = section.querySelector(':scope > .station-header');
  const nav = section.querySelector(':scope > nav.station-links');
  if (header) header.after(block);
  else if (nav) nav.before(block);
  else section.append(block);

  let done = false;
  let watcher = null;
  function unmount() {
    if (done) return;
    done = true;
    if (watcher) watcher.disconnect();
    for (const f of folds) f.destroy();
    block.remove();
  }
  // The router empties #view when the student leaves. A detached <video> keeps playing its sound, so stop it then.
  const parent = section.parentNode;
  if (parent && typeof MutationObserver === 'function') {
    watcher = new MutationObserver(() => { if (!section.isConnected) unmount(); });
    watcher.observe(parent, { childList: true });
  }
  return unmount;
}
