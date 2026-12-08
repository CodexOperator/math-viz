// js/core/settings-menu.js — the header's "Picture and sound" button and its small popover: three switches.
//   Rich graphics   js/core/render-mode.js. Disabled, with the reason, when the browser has no WebGPU and no WebGL2.
//   Sound           js/core/sound.js. The click that turns it on is the user gesture that unlocks the AudioContext.
//                   A volume slider shows under the switch while sound is on.
//   Beat            js/core/sound.js getStereoMode / setStereoMode: Off, Stereo beat (a different pitch in each ear,
//                   for headphones) or Speaker beat (the two mixed, for any speaker). Kept in localStorage
//                   ('mv:stereo') by sound.js. Shown while sound is on, with a "Best with headphones" bubble.
//                   Its few style rules are added from here (STEREO_CSS), not from css/shell.css.
//   Experimental views   shows the Turn tab in the top bar (js/data/focus.js, TABS). Kept in the store
//                   (createStore('mv:'), key 'experimental': '1' or absent). A change fires 'mv:experimental' on
//                   window with detail { on }. experimentalOn() reads it.
// The markup (#settings, #settings-toggle, #settings-panel) is in index.html; this module fills the panel and wires it.
//   mountSettingsMenu() -> dispose()
import { getRenderMode, setRenderMode, onRenderModeChange, gpuSupport } from './render-mode.js';
import { createStore } from './store.js';
import { EXPERIMENTAL_STORE_KEY, EXPERIMENTAL_EVENT } from '../data/focus.js';
import { isSoundOn, setSoundOn, onSoundChange, getVolume, setVolume, cue, getStereoMode, setStereoMode, onStereoModeChange } from './sound.js';

const NO_GPU = 'Your browser has no WebGPU or WebGL2';

const STEREO_CHOICES = [['off', 'Off'], ['binaural', 'Stereo beat'], ['speaker', 'Speaker beat']];
const STEREO_TIP = 'Stereo beat plays a slightly different pitch in each ear. Your hearing makes the beat, so it needs headphones. Speaker beat mixes the two pitches first, so any speaker plays it.';
const STEREO_CSS = `
.settings-stereo{display:grid;gap:.3rem;padding:0 .5rem .35rem}
.settings-stereo[hidden]{display:none}
.settings-stereo-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem;min-height:var(--tap)}
.settings-stereo-label{color:var(--text-muted);font-size:.86rem;font-weight:600}
.settings-info{display:inline-flex;align-items:center;gap:.35rem;min-height:var(--tap);padding:0 .2rem;border:0;background:transparent;color:var(--text-muted);font:600 .8rem/1.2 var(--font);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.settings-info-dot{display:inline-grid;place-items:center;flex:none;width:1.25rem;height:1.25rem;border:1.5px solid var(--border-strong);border-radius:50%;font:italic 700 .8rem/1 var(--font-display)}
.settings-info:hover,.settings-info[aria-expanded="true"]{color:var(--text)}
.settings-info[aria-expanded="true"] .settings-info-dot{border-color:var(--text);background:var(--surface-2)}
.settings-seg{display:grid;grid-template-columns:auto 1fr 1fr;border:1.5px solid var(--border-strong);border-radius:var(--radius-sm);overflow:hidden}
.settings-seg button{min-width:0;min-height:var(--tap);padding:0 .45rem;border:0;border-left:1px solid var(--border);background:transparent;color:var(--text);font:600 .84rem/1.15 var(--font);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.settings-seg button:first-child{border-left:0;padding:0 .7rem}
.settings-seg button:hover{background:var(--surface-2)}
.settings-seg button[aria-checked="true"]{background:var(--accent);color:var(--on-accent)}
.settings-seg button:focus-visible{outline:2px solid var(--focus);outline-offset:-3px}
.settings-tip{margin:0;padding:.45rem .55rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-2);color:var(--text);font-size:.84rem;line-height:1.35}
.settings-tip[hidden]{display:none}
`;

// "Experimental views": on or off. One store for this module, so a read after a write sees the write.
let store = null;
const theStore = () => store || (store = createStore('mv:'));
export function experimentalOn() {
  try { return theStore().get(EXPERIMENTAL_STORE_KEY, null) === '1'; } catch { return false; }
}
export function setExperimental(on) {
  const next = !!on;
  if (next === experimentalOn()) return;
  try { if (next) theStore().set(EXPERIMENTAL_STORE_KEY, '1', { persist: true }); else theStore().remove(EXPERIMENTAL_STORE_KEY); } catch { /* storage blocked: the switch still works for this page */ }
  try { window.dispatchEvent(new CustomEvent(EXPERIMENTAL_EVENT, { detail: { on: next } })); } catch { /* no window */ }
}

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) n.append(kid);
  return n;
}

function switchRow(id, label, note) {
  const noteEl = el('span', { class: 'settings-note', id: `${id}-note` }, note);
  const btn = el('button', { type: 'button', class: 'settings-switch', id, role: 'switch', 'aria-checked': 'false', 'aria-describedby': `${id}-note` },
    el('span', { class: 'settings-text' }, el('span', { class: 'settings-label' }, label), noteEl),
    el('span', { class: 'settings-knob', 'aria-hidden': 'true' }));
  return { btn, noteEl };
}

export function mountSettingsMenu() {
  const wrap = document.getElementById('settings');
  const toggle = document.getElementById('settings-toggle');
  const panel = document.getElementById('settings-panel');
  if (!wrap || !toggle || !panel) return () => {};
  const off = [];
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    off.push(() => target.removeEventListener(type, fn, opts));
  };

  const rich = switchRow('settings-rich', 'Rich graphics', 'Live colour and particle flows, drawn on the GPU.');
  const sound = switchRow('settings-sound', 'Sound', 'Soft tones that follow the animations.');
  const volume = el('input', { type: 'range', id: 'settings-volume', min: '0', max: '1', step: '0.05', 'aria-label': 'Volume' });
  const volumeRow = el('label', { class: 'settings-volume', for: 'settings-volume' }, el('span', { class: 'settings-volume-label' }, 'Volume'), volume);
  // The beat choice: three radio buttons in one row, and a bubble that says what they are for.
  const style = el('style', { 'data-for': 'settings-menu' }, STEREO_CSS);
  document.head.append(style);
  off.push(() => style.remove());
  const tip = el('p', { class: 'settings-tip', id: 'settings-stereo-tip', hidden: true }, STEREO_TIP);
  const info = el('button', { type: 'button', class: 'settings-info', id: 'settings-stereo-info', 'aria-expanded': 'false', 'aria-controls': 'settings-stereo-tip' },
    el('span', { class: 'settings-info-dot', 'aria-hidden': 'true' }, 'i'), 'Best with headphones');
  const seg = el('div', { class: 'settings-seg', role: 'radiogroup', 'aria-labelledby': 'settings-stereo-label' });
  const radios = STEREO_CHOICES.map(([mode, label]) => el('button', { type: 'button', role: 'radio', 'data-mode': mode, 'aria-checked': 'false', tabindex: '-1' }, label));
  seg.append(...radios);
  const stereoRow = el('div', { class: 'settings-stereo', id: 'settings-stereo' },
    el('div', { class: 'settings-stereo-head' }, el('span', { class: 'settings-stereo-label', id: 'settings-stereo-label' }, 'Beat'), info), seg, tip);
  const views = switchRow('settings-experimental', 'Experimental views', 'Adds the Turn tab: the same ideas from different sides.');
  panel.replaceChildren(el('p', { class: 'settings-title', id: 'settings-title' }, 'Picture and sound'), rich.btn, sound.btn, volumeRow, stereoRow,
    el('p', { class: 'settings-title settings-title-next' }, 'Views'), views.btn);
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-labelledby', 'settings-title');

  let support = null;   // null until the probe answers
  const syncRich = () => {
    const available = !support || support.webgpu || support.webgl2;
    const checked = available && getRenderMode() === 'rich';
    rich.btn.setAttribute('aria-checked', String(checked));
    rich.btn.setAttribute('aria-disabled', String(!available));
    rich.btn.classList.toggle('is-disabled', !available);
    rich.noteEl.textContent = !support ? 'Live colour and particle flows, drawn on the GPU.'
      : !available ? `${NO_GPU}.`
        : `Live colour and particle flows, drawn with ${support.webgpu ? 'WebGPU' : 'WebGL2'}.`;
    toggle.dataset.rich = String(checked);
  };
  const syncSound = () => {
    const on = isSoundOn();
    sound.btn.setAttribute('aria-checked', String(on));
    volumeRow.hidden = !on;
    stereoRow.hidden = !on;
    volume.value = String(getVolume());
    toggle.dataset.sound = String(on);
  };
  const syncStereo = () => {
    const mode = getStereoMode();
    for (const r of radios) {
      const mine = r.dataset.mode === mode;
      r.setAttribute('aria-checked', String(mine));
      r.tabIndex = mine ? 0 : -1;
    }
  };
  const syncViews = () => views.btn.setAttribute('aria-checked', String(experimentalOn()));
  syncRich();
  syncSound();
  syncStereo();
  syncViews();
  listen(window, EXPERIMENTAL_EVENT, syncViews);
  listen(views.btn, 'click', () => { setExperimental(!experimentalOn()); cue('flip'); });
  off.push(onStereoModeChange(syncStereo));
  // Asking what the GPU can do makes a WebGL2 context and requests a WebGPU adapter. A reader in standard mode who
  // never opens this popover does not need the answer, so ask when rich mode is on, or the first time it matters.
  let probed = false;
  const probe = () => {
    if (probed) return;
    probed = true;
    gpuSupport().then((s) => { support = s; syncRich(); }).catch(() => { support = { webgpu: false, webgl2: false }; syncRich(); });
  };
  if (getRenderMode() === 'rich') probe();
  off.push(onRenderModeChange(syncRich));
  off.push(onSoundChange(syncSound));

  listen(rich.btn, 'click', async () => {
    if (rich.btn.getAttribute('aria-disabled') === 'true') return;
    if (!support) {            // pressed before the probe has answered: wait for it, so a browser with no GPU cannot be switched to rich
      probed = true;
      try { support = await gpuSupport(); } catch { support = { webgpu: false, webgl2: false }; }
      syncRich();
      if (!support.webgpu && !support.webgl2) return;
    }
    setRenderMode(getRenderMode() === 'rich' ? 'standard' : 'rich');
    cue('flip');
  });
  listen(sound.btn, 'click', () => {
    const next = !isSoundOn();
    setSoundOn(next);                      // inside the click: this is what unlocks the AudioContext
    if (next) cue('open');
  });
  listen(volume, 'input', () => { setVolume(parseFloat(volume.value)); cue('tick'); });
  listen(volume, 'change', () => cue('step'));
  for (const r of radios) listen(r, 'click', () => { setStereoMode(r.dataset.mode); cue('step'); });
  listen(seg, 'keydown', (e) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = Math.max(0, radios.findIndex((r) => r.dataset.mode === getStereoMode()));
    const next = radios[(i + step + radios.length) % radios.length];
    setStereoMode(next.dataset.mode);
    next.focus();
  });
  listen(info, 'click', () => {
    tip.hidden = !tip.hidden;
    info.setAttribute('aria-expanded', String(!tip.hidden));
  });

  const isOpen = () => !panel.hidden;
  const setOpen = (open, { restoreFocus = false } = {}) => {
    if (open === isOpen()) return;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) cue('open', { gain: 0.6 }); else if (restoreFocus) toggle.focus();
    // The note names the backend. A backend can fail during the visit (a shader that will not build, a device that
    // keeps dying: js/gpu/device.js failBackend), so ask again each time the popover opens.
    if (open) probe();
    if (open && support) {
      import('../gpu/device.js').then((d) => d.getBackend()).then((kind) => {
        if (!support || (kind === 'webgpu') === support.webgpu) return;
        support = { webgpu: kind === 'webgpu', webgl2: kind === 'webgl2' || support.webgl2 };
        syncRich();
      }).catch(() => { /* the note keeps what the probe said */ });
    }
  };
  listen(toggle, 'click', () => setOpen(!isOpen()));
  listen(document, 'keydown', (e) => { if (e.key === 'Escape' && isOpen()) setOpen(false, { restoreFocus: wrap.contains(document.activeElement) }); });
  listen(document, 'pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target)) setOpen(false); });
  listen(wrap, 'focusout', (e) => { if (isOpen() && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });
  listen(window, 'hashchange', () => setOpen(false));
  return () => {
    for (const fn of off.splice(0)) { try { fn(); } catch { /* gone */ } }
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };
}
