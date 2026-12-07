// js/core/step-extras.js — the two small buttons under a step, a trick or a concept.
//
//   stepExtras(ref, { ctx }) -> HTMLElement | null
//     ref   'concept:<id>' | 'trick:<id>' | 'proc:<id>/<n>' | 'problem:<id>/<n>'
//   "See it move"        when js/data/moments.js has the ref. Opens the moment player (js/motion/index.js) under the step.
//   "Watch the algebra"  when js/data/morph-links.js has the ref with a morph. Opens mountMorph() from js/morph/index.js.
//   Press a button again to close what it opened. Only one of the two is open at a time. Returns null when the ref has
//   neither, so a caller can write: const x = stepExtras(ref, { ctx }); if (x) li.append(x);
//   The players are imported only when a button is pressed, so pages that never use them pay nothing.
import { h, sv, addStyle, richEl } from './rich.js';
import { MOMENTS } from '../data/moments.js';
import { MORPH_LINKS } from '../data/morph-links.js';

const CSS = `
.sx { display: grid; gap: var(--space-2); min-width: 0; margin-top: var(--space-2); }
.sx-row { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.sx-btn { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.3rem; padding: 0 0.8rem; border: 1.5px solid var(--border-strong); border-radius: 999px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.9rem; font-weight: 600; line-height: 1.2; cursor: pointer; }
.sx-btn:hover { background: var(--surface-2); }
.sx-btn:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.sx-btn[aria-expanded="true"] { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.sx-btn svg { width: 1rem; height: 1rem; flex: none; }
.sx-btn[data-kind="move"] svg { color: var(--output); }
.sx-btn[data-kind="algebra"] svg { color: var(--polar); }
.sx-btn[aria-expanded="true"] svg { color: inherit; }
.sx-host { min-width: 0; }
.sx-host:empty { display: none; }
.sx-note { margin: 0; }
@media (max-width: 47.99rem) { .sx-btn { min-height: var(--tap); } }
@media print { .sx { display: none !important; } }
`;

function ensureStyle() {
  if (typeof document === 'undefined' || document.querySelector('style[data-for="step-extras"]')) return;
  addStyle('step-extras', CSS);
}

let seq = 0;
const playIcon = () => sv('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, sv('path', { d: 'M4 2.5v11l9-5.5z', fill: 'currentColor' }));
const algebraIcon = () => sv('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' },
  sv('path', { d: 'M2 5h5M2 11h5M9.5 4.5l4 7M13.5 4.5l-4 7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' }));

export const hasStepExtras = (ref) => !!(MOMENTS[ref] || (MORPH_LINKS[ref] && MORPH_LINKS[ref].morph));

export function stepExtras(ref, { ctx } = {}) {
  const moment = MOMENTS[ref] || null;
  const link = MORPH_LINKS[ref] && MORPH_LINKS[ref].morph ? MORPH_LINKS[ref] : null;
  if (!moment && !link) return null;
  ensureStyle();
  const n = ++seq;
  const host = h('div', { class: 'sx-host', id: `sx-${n}-host` });
  const row = h('div', { class: 'sx-row' });
  const root = h('div', { class: 'sx no-print', 'data-ref': ref }, row, host);

  let open = null;      // 'move' | 'algebra' | null
  let handle = null;    // what the open player returned
  let ticket = 0;       // guards against a slow import finishing after a second press
  const buttons = {};

  function close() {
    ticket++;
    if (handle && typeof handle.destroy === 'function') { try { handle.destroy(); } catch { /* already gone */ } }
    handle = null;
    host.replaceChildren();
    open = null;
    for (const b of Object.values(buttons)) b.setAttribute('aria-expanded', 'false');
  }

  async function show(kind) {
    if (open === kind) { close(); return; }
    close();
    open = kind;
    buttons[kind].setAttribute('aria-expanded', 'true');
    const mine = ++ticket;
    try {
      let made;
      if (kind === 'move') {
        const mod = await import('../motion/index.js');
        if (mine !== ticket) return;
        made = await mod.mountMoment(host, ref, { compact: true, ctx });
      } else {
        const mod = await import('../morph/index.js');
        if (mine !== ticket) return;
        if (link.caption) host.append(richEl('p', { class: 'sx-note' }, link.caption));   // captions carry $TeX$
        made = await mod.mountMorph(host, link.morph, { step: link.step, compact: true });
      }
      // Superseded, or the card left the page while the player was loading (the station unmounted): a player mounted
      // into a detached host never sees itself removed, so take it down here.
      if (mine !== ticket || !root.isConnected) { if (made && made.destroy) made.destroy(); if (mine === ticket) close(); return; }
      handle = made;
    } catch (err) {
      if (mine !== ticket) return;
      console.warn('[mv] step extra failed to open:', ref, err);
      host.replaceChildren(h('p', { class: 'muted sx-note' }, 'This animation could not be loaded.'));
    }
  }

  const add = (kind, label, icon) => {
    const b = h('button', { type: 'button', class: 'sx-btn', 'data-kind': kind, 'aria-expanded': 'false', 'aria-controls': host.id }, icon, label);
    b.addEventListener('click', () => show(kind));
    buttons[kind] = b;
    row.append(b);
  };
  if (moment) add('move', 'See it move', playIcon());
  if (link) add('algebra', 'Watch the algebra', algebraIcon());
  return root;
}
