// js/stations/xlab.js — station "The Experimental Lab": experiments, one tab each, loaded only when opened.
//
// CONTRACT for an experiment module (js/xlab/<id>.js):
//   export function mount(host, ctx) -> destroy()      draw into host; ctx is the station ctx (focus, href, theme)
//   It must not start a camera, a sensor, audio or a GPU context until the reader presses a button inside it.
// Nothing here is imported until its tab is opened, so the rest of the site pays nothing for the experiments.
//
// Routes: #<focus>/xlab and #<focus>/xlab-<id>.
import { h, addStyle } from '../core/rich.js';

export const EXPERIMENTS = Object.freeze([
  { id: 'tank', label: 'Fluid tank', module: '../xlab/tank.js', blurb: 'A tank of coloured water that sloshes the way a function moves.' },
  { id: 'binaural', label: 'Stereo sound', module: '../xlab/binaural.js', blurb: 'Hear a value with both ears: pitch, side and a true stereo beat. Best with headphones.' },
  { id: 'haptics', label: 'Touch feedback', module: '../xlab/haptics.js', blurb: 'Feel a value under your finger, where the device allows it.' },
  { id: 'ar', label: 'Star map walk', module: '../xlab/ar.js', blurb: 'The map as constellations around you. Turn and step with the phone to move through it.' },
]);

const CSS = `
.xl-root{display:grid;gap:.75rem;min-width:0}
.xl-tabs{display:flex;gap:.4rem;overflow-x:auto;padding:.1rem 0 .3rem;scrollbar-width:thin}
.xl-tab{flex:none;min-height:var(--tap);padding:0 .9rem;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);font:500 .9rem/1 var(--font);cursor:pointer;white-space:nowrap}
.xl-tab[aria-selected="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.xl-host{min-width:0;min-height:16rem}
.xl-note{margin:0;color:var(--text-muted)}
`;

export function mount(el, ctx) {
  const off = addStyle('xlab', CSS);
  const focus = ctx.focus || 'all';
  let destroy = null;
  let ticket = 0;
  let dead = false;
  const host = h('div', { class: 'xl-host', role: 'tabpanel', id: 'xlab-panel' });
  const blurb = h('p', { class: 'xl-note' });
  const tabs = h('div', { class: 'xl-tabs', role: 'tablist', 'aria-label': 'Experiments' });
  const btn = new Map();
  for (const x of EXPERIMENTS) {
    const b = h('button', { type: 'button', class: 'xl-tab', role: 'tab', id: `xlab-tab-${x.id}`, 'aria-selected': 'false', 'aria-controls': 'xlab-panel' }, x.label);
    b.addEventListener('click', () => open(x.id));
    btn.set(x.id, b);
    tabs.append(b);
  }
  // The tab pattern: one Tab stop for the row; Left, Right, Home and End move between the tabs and open them.
  tabs.addEventListener('keydown', (e) => {
    const list = [...btn.values()];
    const at = list.indexOf(document.activeElement);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: list.length - 1 }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    const next = list[(to + list.length) % list.length];
    next.focus();
    next.click();
  });
  const roving = (id) => { let first = true; for (const [k, b] of btn) { b.tabIndex = (id ? k === id : first) ? 0 : -1; first = false; } };
  roving(null);
  const root = h('div', { class: 'xl-root' },
    h('header', { class: 'station-header' }, h('h1', null, 'The Experimental Lab'),
      h('p', { class: 'station-lede' }, 'Experiments. Each one loads only when you open it, and asks before it uses the camera, motion sensors or sound.')),
    tabs, blurb, host);
  el.append(root);

  async function open(id) {
    const x = EXPERIMENTS.find((e) => e.id === id) || EXPERIMENTS[0];
    const mine = ++ticket;
    if (destroy) { try { destroy(); } catch { /* already gone */ } destroy = null; }
    host.replaceChildren();
    for (const [k, b] of btn) b.setAttribute('aria-selected', k === x.id ? 'true' : 'false');
    roving(x.id);
    host.setAttribute('aria-labelledby', `xlab-tab-${x.id}`);
    blurb.textContent = x.blurb;
    try { const want = `#${focus}/xlab-${x.id}`; if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
    try {
      const mod = await import(x.module);
      if (mine !== ticket || dead) return;
      destroy = mod.mount(host, ctx) || null;
    } catch (err) {
      if (mine !== ticket || dead) return;
      // A module that failed to load stays failed for this visit of the page, so the way back is a reload.
      const again = h('button', { type: 'button', class: 'btn' }, 'Reload the page');
      again.addEventListener('click', () => location.reload());
      host.replaceChildren(h('p', { class: 'xl-note' }, 'This experiment could not start. If the connection dropped, reload and open it again.'), again);
      console.warn('xlab', x.id, err);
    }
  }
  const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
  if (token && btn.has(token)) open(token);
  else blurb.textContent = 'Pick an experiment.';

  return () => {
    dead = true;
    ticket++;
    if (destroy) { try { destroy(); } catch { /* already gone */ } }
    root.remove();
    off();
  };
}
