// js/mindmap/lenses.js — the three lenses of the mind map: Ideas (the map as it was), Motion (every bubble shows a
// still of its animation, and the one under the pointer plays), Algebra (bubbles coloured by algebra family).
// This file holds the parts that do not need the station's state: the lens list, the route suffix, the poster
// queue, the one live canvas, the algebra lookup and the block a lens adds to the side panel.
import { h, titleEl, safe } from '../core/rich.js';
import { getTheme } from '../core/theme.js';
import { MOMENTS } from '../data/moments.js';
import { MORPH_LINKS, ALGEBRA_FAMILIES } from '../data/morph-links.js';
import { stepExtras } from '../core/step-extras.js';

export const LENSES = [
  { id: 'ideas', name: 'Ideas', hint: 'What each idea needs and what it powers.' },
  { id: 'motion', name: 'Motion', hint: 'Every bubble shows its animation. Point at one, or pick one, to play it.' },
  { id: 'algebra', name: 'Algebra', hint: 'Colour is the kind of algebra move behind each idea.' },
];
export const isLens = (x) => LENSES.some((l) => l.id === x);

// The Motion lens makes every bubble taller and puts a poster under the title.
export const NODE_H_MOTION = 138;
export const POSTER = { x: 8, y: 58, w: 168, h: 72 };

// Route tokens carry the lens as a suffix: 'cif~motion'. No suffix means "the lens you used last".
export function splitLens(token) {
  const s = token == null ? '' : String(token);
  const i = s.lastIndexOf('~');
  if (i >= 0 && isLens(s.slice(i + 1))) return { token: s.slice(0, i) || null, lens: s.slice(i + 1) };
  return { token: s || null, lens: null };
}
export const withLens = (route, lens) => {
  const bare = String(route).replace(/~(ideas|motion|algebra)$/, '');
  return lens && lens !== 'ideas' && bare !== 'mindmap' ? `${bare}~${lens}` : bare;
};

export const hasMoment = (id) => !!MOMENTS[`concept:${id}`];

// ---- algebra: which family a concept belongs to, and where its node is on the algebra map
export function algebraOf(id) {
  const link = MORPH_LINKS[`concept:${id}`] || null;
  const family = link && link.family ? ALGEBRA_FAMILIES.find((f) => f.id === link.family) || null : null;
  return { link, family, node: link && link.node ? link.node : null };
}
export const algebraFamilies = () => ALGEBRA_FAMILIES;
export const toneVar = (family) => (family && /^--[\w-]+$/.test(String(family.tone || '')) ? `var(${family.tone})` : null);

// ---- posters: one small PNG per concept, drawn a few per frame so the map never stalls. Cached per theme.
let motion = null;
const loadMotion = () => motion || (motion = import('../motion/index.js'));
const cache = new Map();
let cacheTheme = null;
export function createPosters() {
  let jobs = [];
  let raf = 0;
  let alive = true;
  function pump(mod) {
    raf = 0;
    if (!alive) return;
    const theme = getTheme();
    if (theme !== cacheTheme) { cache.clear(); cacheTheme = theme; safe(() => mod.newPalette()); }
    const t0 = performance.now();
    while (jobs.length && performance.now() - t0 < 6) {
      const j = jobs.shift();
      let url = cache.get(j.id);
      if (url === undefined) { url = safe(() => mod.posterURL(`concept:${j.id}`, { w: POSTER.w, h: POSTER.h, scale: 2 }), null) || null; cache.set(j.id, url); }
      if (url) safe(() => j.cb(j.id, url));
    }
    if (jobs.length) raf = requestAnimationFrame(() => pump(mod));
  }
  return {
    // ids in the order they should appear; cb(id, url) once for each concept that has a moment
    request(ids, cb) {
      jobs = ids.map((id) => ({ id, cb }));
      loadMotion().then((mod) => { if (alive && !raf && jobs.length) raf = requestAnimationFrame(() => pump(mod)); }).catch(() => {});
    },
    cached: (id) => (cacheTheme === getTheme() ? cache.get(id) || null : null),
    stop() { jobs = []; },
    destroy() { alive = false; jobs = []; if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}

// ---- the one live canvas: it sits over the poster of one bubble and loops a short stretch around the moment.
export function createLive(frame, { reduced }) {
  const canvas = h('canvas', { class: 'mm-live', 'aria-hidden': 'true', hidden: true });
  frame.append(canvas);
  let cur = null;       // { id, spec, lo, hi }
  let box = null;       // { left, top, k } in frame pixels
  let mod = null;
  let raf = 0;
  let last = 0;
  let u = 0.5;
  let dir = 1;
  let alive = true;
  let ticket = 0;
  const still = () => { try { return !!reduced(); } catch { return false; } };
  function paint(t) {
    if (!cur || !box || !mod) return;
    safe(() => mod.drawFrame(canvas, cur.spec, t, { mini: true, w: POSTER.w, h: POSTER.h, scale: Math.max(0.6, Math.min(2.5, box.k)) }));
  }
  function tick(now) {
    raf = 0;
    if (!alive || !cur || !box || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    u += (dir * dt * 0.55) / Math.max(1, (cur.hi - cur.lo) * 1.1);
    if (u >= 1) { u = 1; dir = -1; } else if (u <= 0) { u = 0; dir = 1; }
    paint(cur.lo + ((cur.hi - cur.lo) * (1 - Math.cos(Math.PI * u))) / 2);
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (!raf && cur && box && !still() && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  function place(b) {
    box = b || null;
    if (!box || !cur) { canvas.hidden = true; stop(); return; }
    canvas.hidden = false;
    canvas.style.left = `${box.left.toFixed(1)}px`;
    canvas.style.top = `${box.top.toFixed(1)}px`;
    canvas.style.width = `${(POSTER.w * box.k).toFixed(1)}px`;
    canvas.style.height = `${(POSTER.h * box.k).toFixed(1)}px`;
    start();
  }
  const onVis = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVis);
  return {
    id: () => (cur ? cur.id : null),
    // Play the moment of this concept at this box. null hides the canvas.
    show(id, b) {
      if (!id || still() || !hasMoment(id)) { ticket++; cur = null; place(null); return; }
      if (cur && cur.id === id) { place(b); return; }
      const mine = ++ticket;
      box = b || null;
      loadMotion().then((m) => {
        if (!alive || mine !== ticket) return;
        mod = m;
        const spec = m.momentOf(`concept:${id}`);
        const scene = spec ? m.sceneOf(spec) : null;
        if (!spec || !scene) { cur = null; place(null); return; }
        const span = Math.max(spec.span || 0.6, 0.9);
        const lo = Math.max(0, spec.t - span), hi = Math.min(scene.duration, spec.t + span);
        cur = { id, spec, lo, hi };
        u = hi > lo ? Math.acos(Math.max(-1, Math.min(1, 1 - (2 * (spec.t - lo)) / (hi - lo)))) / Math.PI : 0;
        dir = 1;
        place(box);
        paint(spec.t);
      }).catch(() => {});
    },
    place,
    repaint() { safe(() => mod && mod.newPalette()); },
    destroy() { alive = false; stop(); document.removeEventListener('visibilitychange', onVis); canvas.remove(); },
  };
}

// ---- the block a lens adds to the side panel, between the formula and the statement.
// Returns { el, destroy() }. The Motion lens mounts the moment player; the others add the small buttons.
export function lensBlock(lens, node, env) {
  const id = node.id;
  const ref = `concept:${id}`;
  const box = h('div', { class: 'mm-lensbox', 'data-lens': lens });
  let handle = null;
  let dead = false;
  if (lens === 'motion') {
    if (!hasMoment(id)) box.append(h('p', { class: 'muted' }, 'No animation for this concept yet.'));
    else {
      loadMotion().then((m) => (dead ? null : m.mountMoment(box, ref, { compact: true }))).then((made) => {
        if (!made) return;
        if (dead) made.destroy(); else { handle = made; if (env.formulaFitted) env.formulaFitted(); }
      }).catch(() => { if (!dead) box.append(h('p', { class: 'muted' }, 'This animation could not be loaded.')); });
    }
  } else if (lens === 'algebra') {
    const { link, family, node: algNode } = algebraOf(id);
    const head = h('div', { class: 'mm-alg-head' }, h('span', { class: 'kicker' }, 'Algebra'));
    if (family) {
      const chip = h('span', { class: 'mm-alg-chip' }, h('span', { class: 'mm-alg-dot', 'aria-hidden': 'true' }), titleEl('span', null, family.name || family.id));
      const tone = toneVar(family);
      if (tone) chip.style.setProperty('--tone', tone);
      head.append(chip);
    }
    box.append(head);
    if (!link) box.append(h('p', { class: 'muted mm-alg-none' }, 'No algebra link yet.'));
    else {
      if (link.caption) box.append(titleEl('p', { class: 'mm-alg-caption' }, link.caption));
      else if (family && family.blurb) box.append(titleEl('p', { class: 'mm-alg-caption' }, family.blurb));
      if (algNode) box.append(h('a', { class: 'btn mm-alg-go', href: env.ctx.href(`algebra-${algNode}`) }, 'Open it on the algebra map'));
    }
    const extras = safe(() => stepExtras(ref, { ctx: env.ctx }), null);
    if (extras) box.append(extras);
  } else {
    const extras = safe(() => stepExtras(ref, { ctx: env.ctx }), null);
    if (!extras) return null;
    box.append(extras);
  }
  return { el: box, destroy() { dead = true; if (handle) safe(() => handle.destroy()); handle = null; box.remove(); } };
}
