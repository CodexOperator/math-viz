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
@media ${PHONE}{
  .mc-btn{min-width:var(--tap);min-height:var(--tap)}
  .mc-lod{left:.4rem;top:.5rem;max-height:calc(100% - 1rem)}
  .mc-lod-range{height:5.5rem}
  .mc-zoom{left:auto;right:.5rem;top:.5rem;bottom:auto;justify-content:flex-end}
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

export function mapControls(map, { levels, reduced = () => false, say = () => {}, onAll = null, d3 = true, loose = true, extra = [], id = 'map' } = {}) {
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
  const el = h('div', { class: 'mc' }, lod, zoom);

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
    inset() { return isPhone() ? { l: 50, t: 56, r: 6, b: 6 } : { l: (lod.offsetWidth || 44) + 14, t: 0, r: 0, b: 0 }; },
    destroy() { el.remove(); if (typeof off === 'function') off(); },
  };
}
