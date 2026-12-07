// js/core/focus.js — the study focus (Test 1 · Test 2 · Final · later RH): hash prefix, resolution, and the switch.
// splitHash / joinHash / resolveFocus are pure (importable from Node). mountFocusSwitch builds the header control.
// Owner: UI agent. Contract: ARCHITECTURE.md section 2.

import { FOCUS_IDS, DEFAULT_FOCUS, FOCUS_STORE_KEY, focusById, enabledFoci, fociOfStation } from '../data/focus.js';

let current = DEFAULT_FOCUS;

// '#t2/exp' -> { focus: 't2', route: 'exp' } ; '#roots' -> { focus: null, route: 'roots' } ; '' -> { focus: null, route: '' }
export function splitHash(hash) {
  let raw = typeof hash === 'string' ? hash : '';
  if (raw.charAt(0) === '#') raw = raw.slice(1);
  const i = raw.indexOf('/');
  if (i < 0) return FOCUS_IDS.includes(raw.toLowerCase()) ? { focus: raw.toLowerCase(), route: '' } : { focus: null, route: raw };   // '#t2' is the Test 2 home
  const head = raw.slice(0, i).toLowerCase();
  const rest = raw.slice(i + 1).replace(/^\/+|\/+$/g, '');
  if (FOCUS_IDS.includes(head)) return { focus: head, route: rest };
  return { focus: null, route: raw };          // not a focus prefix: the router will call it "no such place"
}

export function joinHash(focus, route) {
  const r = String(route == null ? '' : route).replace(/^#/, '') || 'home';
  return focus ? `#${focus}/${r}` : `#${r}`;
}

const usable = (id) => { const f = focusById(id); return !!(f && f.enabled); };

// Resolution order (ARCHITECTURE 2.1): hash prefix, stored value, default; then make sure the station lives in it.
export function resolveFocus({ hashFocus = null, stored = null, stationId = null } = {}) {
  let id = usable(hashFocus) ? hashFocus : usable(stored) ? stored : usable(DEFAULT_FOCUS) ? DEFAULT_FOCUS : (enabledFoci()[0] || {}).id || DEFAULT_FOCUS;
  if (stationId) {
    const homes = fociOfStation(stationId);
    if (homes.length && !homes.includes(id)) id = homes[0];
  }
  return id;
}

export function getFocus() { return current; }

export function setCurrentFocus(id, store) {
  if (!usable(id)) return current;
  current = id;
  try { if (typeof document !== 'undefined') document.documentElement.setAttribute('data-focus', id); } catch { /* no DOM */ }
  try { if (store) store.set(FOCUS_STORE_KEY, id, { persist: true }); } catch { /* storage blocked */ }
  return current;
}

export function storedFocus(store) {
  try { const v = store ? store.get(FOCUS_STORE_KEY, null) : null; return typeof v === 'string' ? v : null; } catch { return null; }
}

// The segmented control. A radiogroup with roving tabindex: Left/Right/Up/Down/Home/End move and select.
// Segments may have different widths (long and short labels, a badge), so the thumb is placed by measuring the
// checked button. Returns { sync(id), destroy() }.
export function mountFocusSwitch(host, { onChange } = {}) {
  if (!host) return { sync() {}, destroy() {} };
  const foci = enabledFoci();
  host.replaceChildren();
  const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const track = mk('div', 'focus-track');
  track.setAttribute('role', 'radiogroup');
  track.setAttribute('aria-label', 'Study focus');
  track.style.setProperty('--focus-n', String(Math.max(1, foci.length)));
  const thumb = mk('span', 'focus-thumb');
  thumb.setAttribute('aria-hidden', 'true');
  track.append(thumb);
  const buttons = foci.map((f) => {
    const b = mk('button', 'focus-seg');
    b.type = 'button';
    b.id = `focus-${f.id}`;
    b.dataset.focus = f.id;
    if (f.experimental) b.dataset.experimental = 'true';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.setAttribute('aria-label', f.aria || `${f.label} focus`);
    b.title = f.experimental ? `${f.title} (experimental)` : f.title || f.label;
    b.tabIndex = -1;
    const short = f.short || f.label;
    if (short !== f.label) b.append(mk('span', 'focus-long', f.label), mk('span', 'focus-short', short));
    else b.append(mk('span', 'focus-label', f.label));
    if (f.badge) {
      const badge = mk('span', 'focus-badge');
      badge.append(mk('span', 'focus-long', f.badge), mk('span', 'focus-short', f.badgeShort || f.badge));
      b.append(badge);
    }
    track.append(b);
    return b;
  });
  host.append(track);
  host.dataset.count = String(foci.length);
  if (foci.length < 2) host.hidden = true;

  let idx = 0;
  let settled = false;
  function place() {
    const b = buttons[idx];
    if (!b || !b.offsetWidth) return;
    // The first placement must not slide in from the left edge.
    if (!settled) thumb.style.transition = 'none';
    thumb.style.width = `${b.offsetWidth}px`;
    thumb.style.transform = `translateX(${b.offsetLeft - track.clientLeft - 3}px)`;
    if (!settled) { void thumb.offsetWidth; thumb.style.transition = ''; settled = true; }
    track.dataset.ready = 'true';
  }
  function sync(id) {
    const i = foci.findIndex((f) => f.id === id);
    idx = i < 0 ? 0 : i;
    buttons.forEach((b, k) => {
      b.setAttribute('aria-checked', String(k === idx));
      b.tabIndex = k === idx ? 0 : -1;
    });
    track.style.setProperty('--focus-i', String(idx));
    track.dataset.focus = foci[idx] ? foci[idx].id : '';
    place();
  }
  function choose(i, focusIt) {
    const n = buttons.length;
    const k = ((i % n) + n) % n;
    if (focusIt) buttons[k].focus();
    if (buttons[k].getAttribute('aria-checked') === 'true') return;
    sync(foci[k].id);
    if (onChange) onChange(foci[k].id);
  }
  const onClick = (e) => {
    const b = e.target instanceof Element ? e.target.closest('.focus-seg') : null;
    if (b) choose(buttons.indexOf(b), false);
  };
  const onKey = (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    let to = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = i + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = i - 1;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = buttons.length - 1;
    else if (e.key === ' ' || e.key === 'Enter') to = i;
    if (to === null) return;
    e.preventDefault();
    choose(to, true);
  };
  track.addEventListener('click', onClick);
  track.addEventListener('keydown', onKey);
  let ro = null;
  try { ro = new ResizeObserver(() => place()); ro.observe(track); } catch { /* old browser: the thumb is placed on sync only */ }
  const onResize = () => place();
  window.addEventListener('resize', onResize);
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(place).catch(() => {}); } catch { /* no font API */ }
  sync(current);
  return {
    sync,
    destroy() {
      track.removeEventListener('click', onClick); track.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
      host.replaceChildren();
    },
  };
}
