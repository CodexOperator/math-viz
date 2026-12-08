// js/map/controls.js — the buttons every map of js/map/engine.js shares: zoom, All, Tidy, the Detail slider with Auto,
// and 3D. They sit over the picture, on its left edge; on a phone the zoom buttons move to the top right.
//
//   const c = mapControls(map, {
//     levels,            names of the detail levels, coarsest first (['Fields', 'Areas', 'Results'])
//     reduced(),         is reduced motion on
//     say(text),         a line for the screen reader's status region
//     onAll(),           what the All button does (default: map.fitAll)
//     d3,                false to leave out the 3D button
//     extra,             more buttons for the picture row (elements)
//     id,                a prefix for element ids
//     on3d(on),          called after 3D was switched on or off (a map whose flat and 3D pictures differ in size fits again)
//     fold,              true: a bare, whole-page map. Everything sits in one dock at the bottom left. Only All and a
//                        small "more" button show at first (and + and − on a wide screen); the more button unfolds the
//                        rest in place: the Detail slider, 3D, Loose, Entropy.
//   })
//   c.el                 append it to the element that holds the frame
//   c.shown(depth)       call from the map's onShown: moves the slider while Auto is on
//   c.tidy()             show or hide Tidy after a drag (call from onDrop)
//   c.inset()            how much of the frame's left edge (and top, on a phone) the controls cover: { l, t, r, b }
//   c.set3d(on)          switch the 3D button and the map together
//   c.loose              the Loose button (see looseButton below); `loose: false` leaves it out
//
//   looseButton(map, { id, reduced, say, cls })   a toggle for any map: Loose lets the circles inside every group push
//       apart and settle like soft balls (./loose.js); pressed again, they ease back into the packing. The choice is
//       remembered for each map (by id) in localStorage, and a map that was left loose opens already settled.
//       -> { el, dial, set(on, { animate, quiet }), setEntropy(0..100), sync(), on() }   dial: the Entropy slider that
//       goes beside the button (shown while Loose is on): how far the small circles go towards a sunflower spread.
//
//   textSlider({ stops, value, onChange, label, caption, id, compact, reduced })   a slider whose stops are words.
//       stops      [{ text, full, hint }] or plain strings. text is the word on the track; full is what a screen
//                  reader hears (default: text); hint becomes the tooltip while that stop is chosen.
//       value      the index of the stop chosen at the start (default 0; -1: none)
//       onChange(index, stop)   called when the reader moves it (not when the page calls set)
//       label      the accessible name ("Sort the map"); caption: the small word shown before the stops ("Sort by")
//       compact    false: every word along one track, with a thumb that slides under the chosen word. Drag along the
//                  track or tap a word. true: only the chosen word, between two chevrons: tap its left or right half,
//                  or swipe, to step. 'auto' (default): compact at phone width.
//       reduced()  is reduced motion on (the thumb then jumps)
//       Keys in both shapes: arrows step, Home and End jump, as role="slider" asks. The target is 44 px tall on a phone.
//       -> { el, value(), set(index, { text }), setCompact(on), destroy() }
//       set(-1, { text }) shows a state that is not one of the stops (the words `text`), with no thumb.
//   sliderStep(at, n, key) -> the stop a key moves a text slider to, or null when the key is not one of its keys
import { h, addStyle } from '../core/rich.js';

const PHONE = '(max-width: 47.99rem)';
const CSS = `
.mc{position:absolute;inset:0;pointer-events:none;z-index:6}
.mc>*{pointer-events:auto}
.mc-lod{position:absolute;left:.6rem;top:.6rem;max-height:calc(100% - 4.6rem);display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.4rem .25rem;border:1px solid var(--border-strong);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow)}
.mc-lod-name{writing-mode:vertical-rl;transform:rotate(180deg);font:600 .72rem/1 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);min-height:4.4rem;text-align:center;flex:none}
.mc-lod .mc-btn{flex:none}
.mc-lod-range{writing-mode:vertical-lr;direction:rtl;width:1.9rem;height:6.5rem;min-height:2.5rem;flex:0 1 6.5rem;margin:0;accent-color:var(--accent);cursor:pointer;touch-action:none}
.mc-btn{min-width:2.6rem;min-height:2.6rem;padding:0 .6rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 92%,transparent);color:var(--text);font:600 .82rem/1 var(--font);cursor:pointer}
.mc-btn:hover{background:var(--surface-2)}
.mc-btn[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.mc-btn[hidden]{display:none}
.mc-zoom{position:absolute;left:.6rem;bottom:.6rem;display:flex;flex-wrap:wrap;gap:.3rem;max-width:calc(100% - 1.2rem)}
.mc-zoom .mc-btn{border-radius:var(--radius-sm);font-size:1rem}
.mc-dock{position:absolute;left:.6rem;bottom:.6rem;max-width:calc(100% - 1.2rem);max-height:calc(100% - 1.2rem);display:flex;flex-direction:column;align-items:flex-start;gap:.4rem;pointer-events:none}
.mc-dock>*{pointer-events:auto}
.mc-dock .mc-lod,.mc-dock .mc-zoom{position:static;max-width:100%}
.mc-dock .mc-lod{min-height:0;flex:0 1 auto}
.mc-dock .mc-zoom{flex:none}
.mc.is-fold:not(.is-more) .mc-fold,.mc.is-fold:not(.is-more) .mc-lod{display:none}
.mc-more{letter-spacing:.08em}
.mc-more[aria-expanded="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
@media ${PHONE}{
  .mc-btn{min-width:var(--tap);min-height:var(--tap)}
  .mc-lod{left:.4rem;top:.5rem;max-height:calc(100% - 1rem)}
  .mc-lod-range{height:5.5rem}
  .mc-zoom{left:auto;right:.5rem;top:.5rem;bottom:auto;justify-content:flex-end}
  .mc-dock{left:.5rem;bottom:.5rem;max-width:calc(100% - 1rem)}
  .mc-dock .mc-zoom{justify-content:flex-start}
  .mc.is-fold:not(.is-more) .mc-key{display:none}
}
`;

const LOOSE_KEY = 'mv:map-loose';
const ENT_KEY = 'mv:map-entropy';
const DIAL_CSS = `
.mc-ent{display:inline-flex;align-items:center;gap:.45rem;padding:.2rem .7rem;border:1px solid var(--border-strong);border-radius:999px;font-size:.8rem;color:var(--text-muted,inherit);vertical-align:middle}
.mc-ent[hidden]{display:none}
.mc-ent-name{letter-spacing:.06em;text-transform:uppercase;font-size:.68rem}
.mc-ent-range{width:6.5rem;accent-color:var(--accent,currentColor)}
.mc-ent-num{min-width:2.4em;text-align:right;font-variant-numeric:tabular-nums}
.mc-ent-rule{font-family:var(--font-math,serif);font-style:italic;white-space:nowrap;opacity:.85}
.mc-ent-rule[hidden]{display:none}
.mc-zoom .mc-ent{background:var(--surface,transparent)}
.mc-zoom .mc-ent-rule{display:none}
`;
const looseSaved = () => { try { const o = JSON.parse(localStorage.getItem(LOOSE_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
export function looseButton(map, { id = 'map', reduced = () => false, say = () => {}, cls = '' } = {}) {
  const el = h('button', { type: 'button', class: cls || null, id: `${id}-loose`, 'aria-pressed': 'false', title: 'Let the circles inside each group loose: they push apart and settle. Press again to pack them.' }, 'Loose');
  const set = (on, { animate = true, quiet = false } = {}) => {
    on = !!on;
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    map.setLoose(on, { animate: animate && !reduced() });
    if (quiet) return;
    try { const all = looseSaved(); if (on) all[id] = 1; else delete all[id]; localStorage.setItem(LOOSE_KEY, JSON.stringify(all)); } catch { /* private mode */ }
    say(on ? 'Loose: the circles push apart and settle. Drag one to shove the others.' : 'Packed again.');
  };
  // Entropy: how well mixed the smaller circles are. A sunflower, not dice: circle k heads for sqrt(k)·e^{ikγ}.
  const offDial = addStyle('map-entropy', DIAL_CSS);
  const range = h('input', { type: 'range', class: 'mc-ent-range', id: `${id}-entropy`, min: '0', max: '100', step: '1', value: '0', 'aria-label': 'Entropy: how well mixed the small circles are' });
  const num = h('span', { class: 'mc-ent-num', 'aria-hidden': 'true' }, '0%');
  const rule = h('span', { class: 'mc-ent-rule', 'aria-hidden': 'true' }, 'z\u2096 = \u221ak \u00b7 e^(2\u03c0i\u00b7k/\u03c6\u00b2)');
  const dial = h('label', { class: 'mc-ent', hidden: true, title: 'Entropy: how well mixed the small circles are. Not dice: circle k goes to \u221ak \u00b7 e^(2\u03c0i\u00b7k/\u03c6\u00b2). Each step turns by the golden angle (about 137.5\u00b0), a turn that never repeats, so the circles fill the room evenly without making a grid. Sunflower seeds do the same.' }, h('span', { class: 'mc-ent-name' }, 'Entropy'), range, num, rule);
  const entSaved = () => { try { const o = JSON.parse(localStorage.getItem(ENT_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  const setEntropy = (v, { animate = true, quiet = false } = {}) => {
    v = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    range.value = String(v); num.textContent = `${v}%`; rule.hidden = v === 0;
    range.setAttribute('aria-valuetext', v === 0 ? 'none: hives' : `${v} percent mixed`);
    map.setEntropy(v / 100, { animate: animate && !reduced() });
    if (quiet) return;
    try { const all = entSaved(); if (v) all[id] = v; else delete all[id]; localStorage.setItem(ENT_KEY, JSON.stringify(all)); } catch { /* private mode */ }
  };
  range.addEventListener('input', () => setEntropy(range.value));
  range.addEventListener('change', () => say(Number(range.value) ? `Entropy ${range.value} percent: each circle turns by the golden angle from the last, so they spread evenly without a grid.` : 'Entropy none: hives.'));
  const sync = () => { dial.hidden = el.hidden || !map.isLoose(); };
  el.addEventListener('click', () => { set(!map.isLoose()); sync(); });
  if (looseSaved()[id]) set(true, { animate: false, quiet: true });
  setEntropy(entSaved()[id] || 0, { animate: false, quiet: true });
  sync();
  return { el, dial, set: (on, o) => { set(on, o); sync(); }, setEntropy, sync, on: () => map.isLoose(), destroy() { if (typeof offDial === 'function') offDial(); } };
}

export function mapControls(map, { levels, reduced = () => false, say = () => {}, onAll = null, d3 = true, loose = true, extra = [], id = 'map', fold = false, on3d = null } = {}) {
  const off = addStyle('map-controls', CSS);
  const isPhone = () => { try { return matchMedia(PHONE).matches; } catch { return false; } };
  const st = { force: null, shown: 0 };
  const zIn = h('button', { type: 'button', class: 'mc-btn', 'aria-label': 'Zoom in', title: 'Zoom in (+)' }, '+');
  const zOut = h('button', { type: 'button', class: 'mc-btn', 'aria-label': 'Zoom out', title: 'Zoom out (−)' }, '−');
  const zFit = h('button', { type: 'button', class: 'mc-btn', 'aria-label': 'Show the whole map', title: 'Show the whole map (0)' }, 'All');
  const zTidy = h('button', { type: 'button', class: 'mc-btn', hidden: true, 'aria-label': 'Put everything back where it was', title: 'Put everything back' }, 'Tidy');
  const name = h('span', { class: 'mc-lod-name', 'aria-hidden': 'true' }, levels[0]);
  const range = h('input', { type: 'range', class: 'mc-lod-range', id: `${id}-lod`, min: '0', max: String(levels.length - 1), step: '1', value: '0', 'aria-label': 'Detail', 'aria-valuetext': levels[0], 'aria-orientation': 'vertical' });
  const auto = h('button', { type: 'button', class: 'mc-btn', id: `${id}-lod-auto`, 'aria-pressed': 'true', title: 'Let the zoom choose the detail' }, 'Auto');
  const d3Btn = d3 ? h('button', { type: 'button', class: 'mc-btn', id: `${id}-3d`, 'aria-pressed': 'false', title: 'Lift the map into 3D: a turntable. Drag sideways to spin it about its own axis, up or down to tilt it; double-click to level it. Hold Shift to slide it.' }, '3D') : null;
  const levelBtn = d3 ? h('button', { type: 'button', class: 'mc-btn', id: `${id}-level`, hidden: true, title: 'Bring the tilt back (or double-click the background)' }, 'Level') : null;
  const lod = h('div', { class: 'mc-lod', role: 'group', 'aria-label': 'Detail' }, name, range, auto);
  const looseBtn = loose ? looseButton(map, { id, reduced, say, cls: 'mc-btn' }) : null;
  const zoom = h('div', { class: 'mc-zoom', role: 'group', 'aria-label': 'Zoom and picture' }, zIn, zOut, zFit, zTidy, d3Btn, levelBtn, looseBtn ? looseBtn.el : null, looseBtn ? looseBtn.dial : null, extra);
  // Folded: one dock at the bottom left; a "more" button unfolds the rarely used controls in place.
  const more = fold ? h('button', { type: 'button', class: 'mc-btn mc-more', id: `${id}-more`, 'aria-expanded': 'false', 'aria-label': 'More map controls', title: 'More controls: detail, 3D, loose' }, '\u22ef') : null;
  if (fold) {
    for (const b of [zIn, zOut]) b.classList.add('mc-key');
    for (const b of [d3Btn, levelBtn, looseBtn && looseBtn.el, looseBtn && looseBtn.dial]) if (b) b.classList.add('mc-fold');
    zFit.after(more);
  }
  const el = fold ? h('div', { class: 'mc is-fold' }, h('div', { class: 'mc-dock' }, lod, zoom)) : h('div', { class: 'mc' }, lod, zoom);
  if (more) more.addEventListener('click', () => {
    const open = !el.classList.contains('is-more');
    el.classList.toggle('is-more', open);
    more.setAttribute('aria-expanded', open ? 'true' : 'false');
    say(open ? 'More controls are shown: detail, 3D and loose.' : 'The extra controls are folded away.');
  });

  const show = (level) => {
    range.value = String(level);
    range.setAttribute('aria-valuetext', levels[level]);
    name.textContent = levels[level];
  };
  const setForce = (level) => {
    st.force = level;
    auto.setAttribute('aria-pressed', level == null ? 'true' : 'false');
    map.setForce(level == null ? null : level + 1);
    if (level != null) show(level);
    say(level == null ? 'Detail follows the zoom.' : `Detail: ${levels[level]}.`);
  };
  const set3d = (on) => {
    if (on && reduced()) { say('3D is off while reduced motion is on.'); on = false; }
    if (d3Btn) d3Btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (levelBtn) levelBtn.hidden = !on;
    map.set3d(on);
    if (on) say('3D. Drag sideways to spin the map, up or down to tilt it.');
    if (on3d) on3d(on);
  };
  range.addEventListener('input', () => setForce(Number(range.value)));
  auto.addEventListener('click', () => setForce(st.force == null ? st.shown : null));
  zIn.addEventListener('click', () => map.vp.zoomBy(1.35));
  zOut.addEventListener('click', () => map.vp.zoomBy(1 / 1.35));
  zFit.addEventListener('click', () => (onAll ? onAll() : map.fitAll({ animate: true })));
  zTidy.addEventListener('click', () => { map.tidy(); zTidy.hidden = true; });
  if (d3Btn) d3Btn.addEventListener('click', () => set3d(!map.is3d()));
  if (levelBtn) levelBtn.addEventListener('click', () => map.level());
  zTidy.hidden = !map.moved();

  return {
    el, set3d, loose: looseBtn,
    shown(depth) { st.shown = Math.max(0, Math.min(levels.length - 1, depth - 1)); if (st.force == null) show(st.shown); },
    tidy() { zTidy.hidden = !map.moved(); },
    inset() {
      if (fold) return { l: 0, t: 0, r: 0, b: (zoom.offsetHeight || 44) + 16 };
      return isPhone() ? { l: 50, t: 56, r: 6, b: 6 } : { l: (lod.offsetWidth || 44) + 14, t: 0, r: 0, b: 0 };
    },
    destroy() { el.remove(); if (typeof off === 'function') off(); },
  };
}

// ---- a slider whose stops are words
const TS_CSS = `
.ts{position:relative;display:inline-flex;align-items:center;gap:.15rem;min-width:0;max-width:100%;min-height:2.6rem;padding:.2rem .3rem .2rem .7rem;border:1px solid var(--border-strong);border-radius:999px;
  background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow);color:var(--text);font:600 .82rem/1 var(--font);user-select:none;-webkit-user-select:none}
.ts-cap{flex:none;margin-right:.25rem;font:700 .66rem/1 var(--font);letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted);white-space:nowrap}
.ts-track{position:relative;display:flex;align-items:stretch;min-width:0;min-height:2.1rem;border-radius:999px;cursor:pointer;touch-action:none;outline:none}
.ts-track:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.ts-thumb{position:absolute;top:0;bottom:0;left:0;width:0;border-radius:999px;background:color-mix(in srgb,var(--accent) 18%,var(--surface));box-shadow:inset 0 0 0 1.5px var(--accent);transition:left .22s ease,width .22s ease;pointer-events:none}
.ts.is-still .ts-thumb{transition:none}
.ts-thumb[hidden]{display:none}
.ts-stop{position:relative;display:grid;place-items:center;padding:0 .62rem;white-space:nowrap;color:var(--text-muted);pointer-events:none}
.ts-stop.is-on{color:var(--text)}
.ts-odd,.ts-dots{display:none}
.ts.is-compact{display:inline-grid;grid-template-columns:minmax(0,1fr);gap:0;min-height:var(--tap,2.75rem);padding:0;min-width:6.6rem}
.ts.is-compact .ts-cap{position:absolute;left:0;right:0;top:.34rem;margin:0;text-align:center;font-size:.58rem;pointer-events:none}
.ts.is-compact .ts-track{display:grid;place-items:end center;min-height:var(--tap,2.75rem);padding:0 1.35rem .5rem}
.ts.is-compact .ts-track::before,.ts.is-compact .ts-track::after{position:absolute;top:50%;transform:translateY(-50%);font:600 1.05rem/1 var(--font);color:var(--text-muted)}
.ts.is-compact .ts-track::before{content:"\\2039";left:.55rem}
.ts.is-compact .ts-track::after{content:"\\203A";right:.55rem}
.ts.is-compact.at-first .ts-track::before,.ts.is-compact.at-last .ts-track::after{opacity:.3}
.ts.is-compact .ts-thumb{display:none}
.ts.is-compact .ts-stop{grid-area:1/1;padding:0;visibility:hidden;font-size:.86rem;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:block}
.ts.is-compact .ts-stop.is-on{visibility:visible}
.ts.is-compact .ts-odd{display:block;grid-area:1/1;font-size:.8rem;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.ts-odd[hidden],.ts.is-compact .ts-odd[hidden]{display:none}
.ts.is-compact .ts-dots{position:absolute;left:0;right:0;bottom:.22rem;display:flex;justify-content:center;gap:3px;pointer-events:none}
.ts-dots i{width:4px;height:4px;border-radius:50%;background:var(--border-strong)}
.ts-dots i.is-on{background:var(--accent)}
@media (prefers-reduced-motion:reduce){.ts-thumb{transition:none}}
`;
export function sliderStep(at, n, key) {
  const to = key === 'ArrowRight' || key === 'ArrowUp' ? at + 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? (at < 0 ? 0 : at - 1)
    : key === 'Home' ? 0 : key === 'End' ? n - 1 : key === 'PageUp' ? at + 2 : key === 'PageDown' ? at - 2 : null;
  return to == null ? null : Math.max(0, Math.min(n - 1, to));
}
export function textSlider({ stops = [], value = 0, onChange = () => {}, label = '', caption = '', id = '', compact = 'auto', reduced = () => false } = {}) {
  const off = addStyle('map-text-slider', TS_CSS);
  const list = stops.map((s) => (typeof s === 'string' ? { text: s } : s));
  const n = list.length;
  let at = Math.max(-1, Math.min(n - 1, value | 0));
  let odd = '';
  const thumb = h('i', { class: 'ts-thumb', 'aria-hidden': 'true' });
  const words = list.map((s) => h('span', { class: 'ts-stop', 'aria-hidden': 'true' }, s.text));
  const oddEl = h('span', { class: 'ts-odd', 'aria-hidden': 'true', hidden: true });
  const dots = h('span', { class: 'ts-dots', 'aria-hidden': 'true' }, list.map(() => h('i')));
  const track = h('div', { class: 'ts-track', id: id || null, role: 'slider', tabindex: '0', 'aria-label': label || caption || null, 'aria-orientation': 'horizontal', 'aria-valuemin': '0', 'aria-valuemax': String(Math.max(0, n - 1)) }, thumb, words, oddEl);
  const el = h('div', { class: 'ts' }, caption ? h('span', { class: 'ts-cap', 'aria-hidden': 'true' }, caption) : null, track, dots);
  let mq = null;
  try { mq = compact === 'auto' ? matchMedia(PHONE) : null; } catch { mq = null; }
  let isCompact = compact === 'auto' ? !!(mq && mq.matches) : !!compact;
  const place = () => {
    const w = words[at];
    if (isCompact || !w) { thumb.hidden = true; return; }
    thumb.hidden = false;
    thumb.style.left = `${w.offsetLeft}px`;
    thumb.style.width = `${w.offsetWidth}px`;
  };
  const paint = () => {
    words.forEach((w, i) => w.classList.toggle('is-on', i === at));
    [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === at));
    const s = list[at];
    oddEl.hidden = !!s; oddEl.textContent = s ? '' : odd;
    track.setAttribute('aria-valuenow', String(Math.max(0, at)));
    track.setAttribute('aria-valuetext', s ? s.full || s.text : odd || 'none');
    track.title = s && s.hint ? s.hint : '';
    el.classList.toggle('is-compact', isCompact);
    el.classList.toggle('at-first', at <= 0);
    el.classList.toggle('at-last', at >= n - 1);
    el.classList.toggle('is-still', !!reduced());
    place();
  };
  const move = (i) => {
    i = Math.max(0, Math.min(n - 1, i));
    if (i === at) return;
    at = i; odd = '';
    paint();
    onChange(at, list[at]);
  };
  // Full shape: the stop whose word is nearest the pointer. Compact shape: a tap on a half, or a swipe, steps by one.
  const nearest = (x) => { let best = 0; let d = Infinity; words.forEach((w, i) => { const r = w.getBoundingClientRect(); const c = Math.abs(x - (r.left + r.width / 2)); if (c < d) { d = c; best = i; } }); return best; };
  let down = null;
  const onDown = (e) => {
    if (e.button != null && e.button > 0) return;
    down = { x: e.clientX };
    try { track.setPointerCapture(e.pointerId); } catch { /* no capture */ }
    if (!isCompact) move(nearest(e.clientX));
  };
  const onMove = (e) => { if (down && !isCompact) move(nearest(e.clientX)); };
  const onUp = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    down = null;
    try { track.releasePointerCapture(e.pointerId); } catch { /* none held */ }
    if (!isCompact) return;
    const r = track.getBoundingClientRect();
    const fwd = Math.abs(dx) > 24 ? dx < 0 : e.clientX > r.left + r.width / 2;
    move((at < 0 ? (fwd ? -1 : n) : at) + (fwd ? 1 : -1));
  };
  const onCancel = () => { down = null; };
  const onKey = (e) => {
    const to = sliderStep(at, n, e.key);
    if (to == null) return;
    e.preventDefault(); e.stopPropagation();
    move(to);
  };
  track.addEventListener('pointerdown', onDown);
  track.addEventListener('pointermove', onMove);
  track.addEventListener('pointerup', onUp);
  track.addEventListener('pointercancel', onCancel);
  track.addEventListener('keydown', onKey);
  const onMq = () => { isCompact = mq.matches; paint(); };
  if (mq) { try { mq.addEventListener('change', onMq); } catch { /* old browser */ } }
  // The thumb is measured from the words, so it is placed again whenever the track changes size (fonts, a resize).
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
  if (ro) ro.observe(track);
  paint();
  return {
    el,
    value: () => at,
    set(i, { text = '' } = {}) { at = Math.max(-1, Math.min(n - 1, i | 0)); odd = at < 0 ? String(text) : ''; paint(); },
    setCompact(on) { isCompact = !!on; paint(); },
    destroy() { if (ro) ro.disconnect(); if (mq) { try { mq.removeEventListener('change', onMq); } catch { /* old browser */ } } el.remove(); if (typeof off === 'function') off(); },
  };
}
