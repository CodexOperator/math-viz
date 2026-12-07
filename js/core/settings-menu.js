// js/core/settings-menu.js — the header's "Picture and sound" button and its small popover: two switches.
//   Rich graphics   js/core/render-mode.js. Disabled, with the reason, when the browser has no WebGPU and no WebGL2.
//   Sound           js/core/sound.js. The click that turns it on is the user gesture that unlocks the AudioContext.
//                   A volume slider shows under the switch while sound is on.
// The markup (#settings, #settings-toggle, #settings-panel) is in index.html; this module fills the panel and wires it.
//   mountSettingsMenu() -> dispose()
import { getRenderMode, setRenderMode, onRenderModeChange, gpuSupport } from './render-mode.js';
import { isSoundOn, setSoundOn, onSoundChange, getVolume, setVolume, cue } from './sound.js';

const NO_GPU = 'Your browser has no WebGPU or WebGL2';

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
  panel.replaceChildren(el('p', { class: 'settings-title', id: 'settings-title' }, 'Picture and sound'), rich.btn, sound.btn, volumeRow);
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
    volume.value = String(getVolume());
    toggle.dataset.sound = String(on);
  };
  syncRich();
  syncSound();
  gpuSupport().then((s) => { support = s; syncRich(); }).catch(() => { support = { webgpu: false, webgl2: false }; syncRich(); });
  off.push(onRenderModeChange(syncRich));
  off.push(onSoundChange(syncSound));

  listen(rich.btn, 'click', () => {
    if (rich.btn.getAttribute('aria-disabled') === 'true') return;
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

  const isOpen = () => !panel.hidden;
  const setOpen = (open, { restoreFocus = false } = {}) => {
    if (open === isOpen()) return;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) cue('open', { gain: 0.6 }); else if (restoreFocus) toggle.focus();
  };
  listen(toggle, 'click', () => setOpen(!isOpen()));
  listen(document, 'keydown', (e) => { if (e.key === 'Escape' && isOpen()) setOpen(false, { restoreFocus: wrap.contains(document.activeElement) }); });
  listen(document, 'pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target)) setOpen(false); });
  listen(wrap, 'focusout', (e) => { if (isOpen() && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });
  listen(window, 'hashchange', () => setOpen(false));
  // On a phone the button leaves with the title row when the page scrolls (css/shell.css). Shut the popover with it,
  // so that it is not still marked open while out of sight and does not come back by itself on the way up.
  try {
    const mo = new MutationObserver(() => { if (isOpen() && document.documentElement.dataset.compact === 'true') setOpen(false); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-compact'] });
    off.push(() => mo.disconnect());
  } catch { /* no observer: the popover stays as it was */ }

  return () => {
    for (const fn of off.splice(0)) { try { fn(); } catch { /* gone */ } }
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };
}
