// js/stations/turn.js — station "Turn the Map" (experimental tab): the same items seen from different sides.
// Data: ../one/items.js (the One Map's items and links). Layer 0: ../turn/embedding.js gives every item a mix of six
// sides of understanding (algebra, geometry, motion, limit, structure, proof). Maths: ../turn/rotate.js. Drawing:
// ../map/engine.js, with a `layout` that places each item where its mix is seen from the current side.
//
// The picture. Every item is a point in a six-dimensional space. The screen shows three directions of it at a time:
// two across the screen and one towards the reader (near items are bigger and brighter). Each stop of the slider is a
// side: "Algebra" puts the algebra axis towards you, with the two directions that spread the rest most across the
// screen; "All round" shows the three directions of largest spread. Moving between two stops is one rotation of the
// whole space: every item travels on an arc and the cloud turns as one body. Distances in the full space never change.
// A drag sideways turns towards the next side by hand; up and down tilts the cloud to show its depth. Let go near a
// side and it settles there. The small axes in the corner turn with the cloud.
// At each side, circles that would cover each other are nudged apart a little (the same way every time). While
// turning the places are the plain projection, so circles may pass over one another.
// The large ideas (rows of the owner's table in ../turn/embedding.js) are labelled; the rest are dots until zoomed.
// A picked item opens inside its own circle (map.expand), with its mix as one bar per side, and again below the map.
//
// Routes: #<focus>/turn · turn-<side> · turn-<side>.<item id>. The focus decides which items are shown.
// Bare station (js/data/focus.js, TABS): the map is the page; the copy below appears only while an item is open.
import { h, sv, addStyle, plainOf } from '../core/rich.js';
import { createMap } from '../map/engine.js';
import { oneContent } from '../map/content.js';
import { renderContent } from '../map/content-view.js';
import { ladder, problemRungs } from '../core/reveal.js';
import { ensureData, routeOf } from '../data/index.js';
import { MOMENTS } from '../data/moments.js';
import { buildOne, KIND_WORD, inFocusItem } from '../one/items.js';
import { embed, AXES } from '../turn/embedding.js';
import { sides as makeSides, turn as makeTurn, tilt as tiltFrame, project, relax, centroid, encodeToken, decodeToken } from '../turn/rotate.js';

const PHONE = '(max-width: 47.99rem)';
const R0 = 1000;                // the engine's world: the root circle has this radius
const LARGE_PX = 9;             // radius of a large idea at the whole-map zoom, in px
const SMALL_PX = 3.2;           // radius of every other item there: a dot until zoomed in about twice
const FACE_R = 17;              // the radius the faces of large ideas are designed for
const FACE_RS = 7;              // ... and of the rest
// Zoomed in, circles grow more slowly than the map (zoom to the power GROW), so the cloud opens up and more names
// find room. The rest get their names from about four times the whole-map zoom.
const GROW_L = 0.3;
const GROW_S = 0.62;
const PERSP = 3.2 * R0;         // how far away the eye is (mild perspective)
const CSS = `
.tn-root{display:grid;min-width:0}
.tn-wrap{position:relative;height:var(--bare-h,100dvh);min-height:22rem;overflow:hidden;background:var(--bg)}
.tn-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.tn-frame.is-turning{cursor:grabbing}
.tn-frame:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.tn-frame .mp-c.tn-small{stroke-width:1}
.tn-frame .mp-c.tn-large:not(.is-focus){stroke-width:2.2;fill:color-mix(in srgb,var(--tone) 55%,var(--surface))}
.tn-f{display:grid;justify-items:center;gap:0;width:max-content;max-width:250px}
.tn-f .tn-gap{display:block;width:${2 * FACE_R}px;height:${2 * FACE_R + 5}px}
.tn-f .tn-lab{display:block;max-width:230px;padding:2px 9px 3px;border-radius:9px;background:color-mix(in srgb,var(--bg) 82%,transparent);color:var(--text);font:600 22px/1.15 var(--font);text-align:center;text-wrap:balance}
.tn-f.is-small{max-width:150px}
.tn-f.is-small .tn-gap{width:${2 * FACE_RS}px;height:${2 * FACE_RS + 3}px}
.tn-f.is-small .tn-lab{max-width:140px;padding:1px 5px 2px;border-radius:5px;font-weight:500;font-size:11.5px;color:var(--text-muted)}
.tn-f .tn-ghost{visibility:hidden}
.tn-f.is-brief .tn-lab{display:none}
.tn-ui{position:absolute;inset:0;pointer-events:none;z-index:6}
.tn-ui>*{pointer-events:auto}
.tn-cap{position:absolute;left:.6rem;top:.5rem;max-width:min(26rem,calc(100% - 9.5rem));margin:0;padding:.3rem .6rem;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--bg) 84%,transparent);pointer-events:none;font-size:.8rem;line-height:1.3;color:var(--text-muted)}
.tn-cap b{display:block;font:700 1rem/1.2 var(--font-display);color:var(--text)}
.tn-cap span{display:block}
.tn-cap .tn-cap-how{font-size:.92em;opacity:.85}
.tn-gno{position:absolute;right:.5rem;top:.5rem;width:124px;height:124px;pointer-events:none}
.tn-gno text{font:600 11px/1 var(--font);fill:var(--text)}
.tn-gno line{stroke-width:2.2;stroke-linecap:round}
.tn-gno circle{fill:color-mix(in srgb,var(--bg) 80%,transparent);stroke:var(--border)}
.tn-btns{position:absolute;right:.5rem;top:calc(.5rem + 128px);display:flex;flex-direction:column;gap:.3rem}
.tn-btn{min-width:var(--tap);min-height:var(--tap);padding:0 .6rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 92%,transparent);color:var(--text);font:600 .9rem/1 var(--font);cursor:pointer}
.tn-btn:hover{background:var(--surface-2)}
.tn-slider{position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);width:min(44rem,calc(100% - 1rem))}
.ts{display:grid;gap:.15rem;padding:.25rem .35rem .3rem;border:1px solid var(--border-strong);border-radius:16px;background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow);touch-action:none;outline:none}
.ts:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.ts-stops{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}
.ts-stop{min-height:var(--tap);padding:0 .1rem;border:0;border-radius:12px;background:none;color:var(--text-muted);font:600 .8rem/1.1 var(--font);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ts-stop:hover{color:var(--text);background:var(--surface-2)}
.ts-stop[aria-current="true"]{color:var(--text)}
.ts-track{position:relative;height:6px;margin:0 calc(50% / var(--n));border-radius:3px;background:var(--border)}
.ts-thumb{position:absolute;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--surface)}
.ts-tick{position:absolute;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--border-strong)}
.tn-under{display:grid;gap:.7rem;padding:1rem clamp(.8rem,3vw,1.6rem) 2rem;max-width:72rem;min-width:0}
.tn-under:empty{display:none}
.tn-under h2{margin:0;font:700 1.15rem/1.2 var(--font-display)}
.tn-mix{display:grid;grid-template-columns:auto minmax(4rem,1fr) auto;gap:.15rem .5rem;align-items:center;margin:0;font-size:.8rem}
.tn-mix dt{color:var(--text-muted)}
.tn-mix dd{margin:0;height:.55rem;border-radius:.3rem;background:var(--border);overflow:hidden}
.tn-mix dd i{display:block;height:100%;background:var(--tone)}
.tn-mix span{font-variant-numeric:tabular-nums;color:var(--text-muted);min-width:2.2em;text-align:right}
.tn-mixbox{display:grid;gap:.3rem;padding:.45rem .6rem;border:1px solid var(--border);border-radius:var(--radius-sm)}
.tn-mixbox p{margin:0;font-size:.82rem;color:var(--text-muted)}
@media ${PHONE}{
  .tn-cap{font-size:.74rem;max-width:calc(100% - 8.6rem)}
  .tn-cap b{font-size:.92rem}
  .tn-gno{width:104px;height:104px}
  .tn-btns{top:auto;bottom:calc(.6rem + var(--ts-h,4rem) + .4rem);flex-direction:row}
  .ts-stop{font-size:.7rem;padding:0}
}
`;
const EDGE_KINDS = {
  needs: { tone: 'var(--text)', dash: '' }, uses: { tone: 'var(--text-muted)', dash: '' }, example: { tone: 'var(--input)', dash: '2 6' },
  form: { tone: 'var(--output)', dash: '9 6' }, op: { tone: 'var(--seam)', dash: '' },
};
const SRC_TAG = { review: 'Review', hw: 'Homework', practice: 'Practice', lecture: 'Lecture', text: 'Book' };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => t * t * (3 - 2 * t);

// A slider of words: role="slider", one stop per word, the arrow keys, Home and End, a tap on a word.
// The same signature as the shared one another builder is adding to js/map/controls.js
// (textSlider({ stops, value, onChange, label })), so this one can be swapped for it later. Extra here: scrub(pos)
// shows a place between two stops while the map is turned by hand.
export function textSlider({ stops, value, onChange = () => {}, label = '' }) {
  const n = stops.length;
  let i = Math.max(0, stops.findIndex((s) => s.id === value));
  const thumb = h('span', { class: 'ts-thumb', 'aria-hidden': 'true' });
  const track = h('div', { class: 'ts-track', 'aria-hidden': 'true' }, stops.map((_, k) => h('span', { class: 'ts-tick', style: `left:${n > 1 ? (100 * k) / (n - 1) : 50}%` })), thumb);
  const btns = stops.map((s, k) => {
    const b = h('button', { type: 'button', class: 'ts-stop', tabindex: '-1', title: s.hint || s.label }, s.label);
    b.addEventListener('click', () => go(k));
    return b;
  });
  const el = h('div', { class: 'ts', role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(n - 1), style: `--n:${n}` }, h('div', { class: 'ts-stops' }, btns), track);
  const paint = (pos) => {
    thumb.style.left = `${n > 1 ? (100 * pos) / (n - 1) : 50}%`;
    const k = Math.round(pos);
    el.setAttribute('aria-valuenow', String(k));
    el.setAttribute('aria-valuetext', stops[k].label);
    btns.forEach((b, j) => b.setAttribute('aria-current', j === k ? 'true' : 'false'));
  };
  const go = (k) => { k = clamp(k, 0, n - 1); i = k; paint(k); onChange(stops[k].id, k); };
  el.addEventListener('keydown', (e) => {
    const k = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (k == null) return;
    e.preventDefault();
    if (k !== i && k >= 0 && k < n) go(k);
  });
  paint(i);
  return {
    el,
    set(id) { const k = stops.findIndex((s) => s.id === id); if (k >= 0) { i = k; paint(k); } },
    scrub(pos) { paint(clamp(pos, 0, n - 1)); },
    value: () => stops[i].id,
  };
}

export async function mount(el, ctx = {}) {
  const removeStyle = addStyle('turn-map', CSS);
  const href = ctx.href || ((r) => `#${r}`);
  const focus = ctx.focus || 'all';
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const frame = h('div', { class: 'tn-frame', tabindex: '0', role: 'application', 'aria-label': 'The course seen from one side. Drag sideways to turn to the next side, up and down to tilt. Pinch or scroll to zoom. Tab moves through what is on screen, Enter opens it, Escape steps back out.' });
  const ui = h('div', { class: 'tn-ui' });
  const wrap = h('div', { class: 'tn-wrap' }, frame, ui);
  const under = h('section', { class: 'tn-under', 'aria-label': 'The open item' });
  const root = h('div', { class: 'tn-root' }, wrap, under, status);
  el.append(root);
  const say = (t) => { status.textContent = t; };
  const loading = h('p', { class: 'tn-cap' }, 'Loading the map…');
  ui.append(loading);

  let dead = false;
  let cleanup = () => {};
  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };
  const unmount = () => { dead = true; cleanup(); off.forEach((f) => f()); removeStyle(); root.remove(); };
  try { await ensureData('all'); } catch (err) {
    loading.textContent = 'The map could not be loaded. Reload the page to try again.';
    console.error('[turn]', err);
    return unmount;
  }
  if (dead) return unmount;
  loading.remove();

  // ---- the items, their mixes and the sides
  const one = buildOne();
  const E = embed(one);
  const shown = (it) => inFocusItem(it, focus);
  const mine = one.items.filter(shown);
  const vs = mine.map((it) => Array.from(E.vec.get(it.id)));
  const mean = centroid(vs);
  const SIDES = makeSides(vs, AXES);
  const sideIds = SIDES.map((s) => s.id);
  const STOPS = SIDES.map((s) => ({ id: s.id, label: s.id === 'round' ? 'All round' : s.name, hint: s.id === 'round' ? 'The three directions in which the items spread most.' : `${s.name} towards you: ${AXES[s.axis].blurb}` }));
  // One scale for every side (a turn never stretches the cloud). Every item at every side, with its label, must
  // stay inside the map's world (radius R0), or the map cannot zoom out far enough to show it all.
  const Sc = (() => {
    let q = 0;
    const p = [0, 0, 0];
    for (const s of SIDES) for (const v of vs) { project(s.frame, v, mean, p); q = Math.max(q, Math.hypot(p[0], p[1], p[2])); }
    return (0.66 * R0) / (q || 1);
  })();
  const isLarge = (it) => E.large.has(it.id);
  const mixOf = (it) => Array.from(E.vec.get(it.id));
  const topAxis = (it) => { const v = E.vec.get(it.id); let b = 0; for (let k = 1; k < v.length; k++) if (v[k] > v[b]) b = k; return b; };
  const toneOf = (it) => AXES[topAxis(it)].tone;
  const kindWord = (it) => (it.kind === 'problem' ? `${SRC_TAG[(it.row.source || {}).kind] || 'Problem'}${it.sub === 'proof' ? ' · proof' : ''}` : KIND_WORD[it.sub] || KIND_WORD[it.kind]);
  const nameOf = (it) => plainOf(it.kind === 'problem' && it.short ? it.short : it.title);

  // ---- state and route
  const state = { side: sideIds[0], open: null };
  {
    const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
    const got = decodeToken(token, sideIds, (id) => { const it = one.byId.get(id); return !!it && shown(it); });
    state.side = got.side; state.open = got.open;
  }
  const routeNow = () => { const t = encodeToken({ side: state.side, open: state.open }, sideIds); return t ? `turn-${t}` : 'turn'; };
  const setRoute = () => { const want = href(routeNow()); try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ } };

  // ---- the view: which frame is on show. base is a side's frame, or a frame on the way between two; tiltA tilts it.
  const sideAt = (id) => SIDES.find((s) => s.id === id);
  const view = { base: sideAt(state.side).frame, tiltA: 0, pos: sideIds.indexOf(state.side), anim: null, scrub: null };
  const turnCache = new Map();
  const turnOf = (a, b) => { const k = `${a}>${b}`; if (!turnCache.has(k)) turnCache.set(k, makeTurn(SIDES[a].frame, SIDES[b].frame)); return turnCache.get(k); };
  const frameNow = () => tiltFrame(view.base, view.tiltA);

  // ---- where each item is drawn. Radii are in px at the whole-map zoom, turned into world units by kFit.
  let kFit = 0.2;
  const pos = new Map();      // id -> { x, y, r, a, d }
  for (const it of mine) pos.set(it.id, { x: R0, y: R0, r: 1, a: 1, d: 0 });
  const P3 = [0, 0, 0];
  // A tall frame (a phone held upright) shows the cloud a quarter turn round, when that lets it fill the frame:
  // the same picture, turned on the screen, for every side alike.
  let upright = false;
  const wideness = (() => {
    const p = [0, 0, 0]; let a = 0;
    for (const s of SIDES) {
      const q = (k) => { const r = vs.map((v) => { project(s.frame, v, mean, p); return Math.abs(p[k]); }).sort((x, y) => x - y); return r[Math.floor(r.length * 0.95)] || 1; };
      a += Math.log(q(0) / q(1));
    }
    return Math.exp(a / SIDES.length);
  })();
  const rawAt = (F, i, out) => {
    project(F, vs[i], mean, P3);
    const z = P3[2] * Sc;
    const f = PERSP / (PERSP - z);
    const x = P3[0] * Sc * f; const y = -P3[1] * Sc * f;
    if (upright) { out.x = y; out.y = -x; } else { out.x = x; out.y = y; }
    out.z = z; out.f = f;
    return out;
  };
  // How big an item is drawn, in px at the whole-map zoom: large ideas change little with depth, the rest more.
  const pxOf = (big, z, f) => { const near = (clamp(z / (0.55 * R0), -1, 1) + 1) / 2; return big ? LARGE_PX * (0.94 + 0.12 * near) * Math.sqrt(f) : SMALL_PX * (0.7 + 0.6 * near) * f; };
  // At each side, circles and labels that would cover each other are nudged apart (../turn/rotate.js, relax). The
  // nudges are kept per side and blended while turning, so nothing jumps.
  const offCache = new Map();
  const boxOf = (it) => {
    if (!isLarge(it)) { const r = (SMALL_PX * 1.4) / kFit; return { hw: r, hh: r, w: 1 }; }
    const chars = Math.min(nameOf(it).length, 22);
    const lines = nameOf(it).length > 22 ? 2 : 1;
    const s = LARGE_PX / FACE_R;      // face px -> screen px at the whole-map zoom
    const hw = Math.max(LARGE_PX, (chars * 11.5 + 18) * s * 0.5) / kFit;
    const hh = (LARGE_PX + (lines * 25 + 8) * s * 0.5 + 2) / kFit;
    return { hw, hh, w: 4 };
  };
  function offsetsOf(k) {
    if (offCache.has(k)) return offCache.get(k);
    const F = SIDES[k].frame;
    const o = {};
    const boxes = mine.map((it, i) => { rawAt(F, i, o); const b = boxOf(it); return { x: o.x, y: o.y + (isLarge(it) ? b.hh * 0.45 : 0), hw: b.hw, hh: b.hh, w: b.w }; });
    const got = relax(boxes, { iters: 30, cap: 0.1 * R0, pad: 1 / kFit });
    offCache.set(k, got);
    return got;
  }
  // Which labels are drawn at a side: nearest first, each only where it does not cover one already placed (in world
  // units, so the choice does not depend on the zoom). Large ideas first, then the rest (theirs show once zoomed in).
  // While turning, the labels of the side being turned to are the ones drawn: they change once, as the turn starts.
  const labCache = new Map();
  // An item's radius in world units at zoom zf (times the whole-map zoom).
  const radOf = (big, z, f, zf) => (pxOf(big, z, f) * Math.pow(zf, big ? GROW_L : GROW_S)) / (kFit * zf);
  const labBox = (it, p, z, f, zf) => {
    const big = isLarge(it);
    const name = nameOf(it);
    const fr = big ? FACE_R : FACE_RS;
    const s = radOf(big, z, f, zf) / fr;      // face px -> world units
    const per = big ? 18 : 20;      // about this many letters fit on one line of a label
    const chars = Math.min(name.length, per);
    const lines = Math.min(3, Math.ceil(name.length / per));
    const hw = ((chars * (big ? 11.8 : 6.4) + (big ? 18 : 10)) / 2) * s;
    const hh = ((lines * (big ? 25 : 13.5) + (big ? 5 : 3)) / 2) * s;
    const cy = p.y + (fr + (big ? 2.5 : 1.5)) * s + hh;
    return { x0: p.x - hw, x1: p.x + hw, y0: cy - hh, y1: cy + hh };
  };
  // The zoom is counted in half steps of a doubling, so a choice of names holds over a range of zooms.
  const zBucket = () => Math.round(Math.log2(Math.max(1, zf)) * 2) / 2;
  function labelsOf(k, F0 = null, offs0 = null) {
    const zb = zBucket();
    const key = `${k}|${zb}`;
    if (!F0 && labCache.has(key)) return labCache.get(key);
    const F = F0 || SIDES[k].frame;
    const offs = offs0 || offsetsOf(k);
    const zq = Math.pow(2, zb);
    const o = {};
    const all = mine.map((it, i) => { rawAt(F, i, o); return { it, z: o.z, b: labBox(it, { x: o.x + offs[i].dx, y: o.y + offs[i].dy }, o.z, o.f, zq) }; });
    all.sort((a, b) => (isLarge(b.it) - isLarge(a.it)) || b.z - a.z || (a.it.n - b.it.n));
    const cell = 160 / kFit;
    const grid = new Map();
    const keep = new Set();
    // The large dots are there first: no label is laid over one.
    const put = (B) => { for (let gx = Math.floor(B.x0 / cell); gx <= Math.floor(B.x1 / cell); gx++) for (let gy = Math.floor(B.y0 / cell); gy <= Math.floor(B.y1 / cell); gy++) { const key = `${gx},${gy}`; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(B); } };
    for (const L of all) {
      const B = L.b;
      let hit = false;
      for (let gx = Math.floor(B.x0 / cell); gx <= Math.floor(B.x1 / cell) && !hit; gx++) for (let gy = Math.floor(B.y0 / cell); gy <= Math.floor(B.y1 / cell) && !hit; gy++) {
        for (const C of grid.get(`${gx},${gy}`) || []) if (C.own !== L.it.id && B.x0 < C.x1 && C.x0 < B.x1 && B.y0 < C.y1 && C.y0 < B.y1) { hit = true; break; }
      }
      if (hit) continue;
      keep.add(L.it.id);
      put(B);
    }
    if (!F0) labCache.set(key, keep);
    return keep;
  }
  let labelOn = new Set();
  let zf = 1;
  const setLabels = (k) => { const next = labelsOf(k); if (next !== labelOn) { labelOn = next; map.invalidate(); } };
  // At rest: the names for exactly what is on show (a side, or a side tilted by hand), at this zoom.
  const settleLabels = () => {
    if (view.anim || view.scrub) return;
    const k = sideIds.indexOf(state.side);
    const next = Math.abs(view.tiltA) > 0.02 ? labelsOf(k, frameNow(), currentOffsets()) : labelsOf(k);
    if (next !== labelOn) { labelOn = next; map.invalidate(); }
  };
  // The nudges on show: those of the side, of the two sides being scrubbed between, or a blend during a turn.
  let offFrom = null; let offTo = null; let offU = 1;
  const O = {};
  function place() {
    const F = frameNow();
    const fade = clamp(1 - Math.abs(view.tiltA) / 0.45, 0, 1);
    const u = offU;
    for (let i = 0; i < mine.length; i++) {
      const it = mine[i];
      rawAt(F, i, O);
      const a = offFrom ? offFrom[i] : null; const b = offTo ? offTo[i] : null;
      const dx = ((a ? a.dx : 0) * (1 - u) + (b ? b.dx : 0) * u) * fade;
      const dy = ((a ? a.dy : 0) * (1 - u) + (b ? b.dy : 0) * u) * fade;
      const zn = clamp(O.z / (0.55 * R0), -1, 1);
      const near = (zn + 1) / 2;
      const big = isLarge(it);
      const p = pos.get(it.id);
      p.x = R0 + O.x + dx; p.y = R0 + O.y + dy;
      p.px = pxOf(big, O.z, O.f); p.big = big; p.zv = -1;
      p.a = big ? 0.72 + 0.28 * near : 0.28 + 0.72 * near;
      p.d = -O.z + (big ? -2 * R0 : 0);      // large ideas are painted over the dots
    }
    paintGnomon(F);
  }

  // ---- the gnomon: the six axes, turning with the cloud
  const gno = sv('svg', { class: 'tn-gno', viewBox: '-62 -62 124 124', 'aria-hidden': 'true', focusable: 'false' });
  const gnoBack = sv('circle', { cx: 0, cy: 0, r: 60 });
  gno.append(gnoBack);
  const gnoAxes = AXES.map((A) => {
    const line = sv('line', { x1: 0, y1: 0, x2: 0, y2: 0, style: `stroke:${A.tone}` });
    const text = sv('text', { x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, A.name);
    gno.append(line, text);
    return { line, text };
  });
  const gl = AXES.map(() => ({ x: 0, y: 0, hw: 1, hh: 1 }));
  function paintGnomon(F) {
    const order = AXES.map((_, k) => k).sort((a, b) => F[2][a] - F[2][b]);      // far ones first
    for (const k of order) {
      const g = gnoAxes[k];
      const x0 = F[0][k] * 38; const y0 = -F[1][k] * 38; const z = F[2][k];
      const x = upright ? y0 : x0; const y = upright ? -x0 : y0;
      const op = (0.35 + 0.65 * (z + 1) / 2).toFixed(2);
      g.line.setAttribute('x2', x.toFixed(1)); g.line.setAttribute('y2', y.toFixed(1));
      g.line.setAttribute('stroke-opacity', op);
      g.line.setAttribute('stroke-dasharray', z < -0.15 ? '3 3' : '');
      const len = Math.hypot(x, y);
      gl[k] = { x: len > 4 ? x + (x / len) * 12 : x, y: len > 4 ? y + (y / len) * 8 : y + (z >= 0 ? -7 : 7), hw: AXES[k].name.length * 3.1 + 1, hh: 6.5, w: 1 };
    }
    // The names are kept from covering one another (an axis seen end-on has its name next to the others).
    const nudge = relax(gl, { iters: 12 });
    for (const k of order) {
      const g = gnoAxes[k];
      const op = (0.35 + 0.65 * (F[2][k] + 1) / 2).toFixed(2);
      g.text.setAttribute('x', clamp(gl[k].x + nudge[k].dx, -60 + gl[k].hw, 60 - gl[k].hw).toFixed(1)); g.text.setAttribute('y', clamp(gl[k].y + nudge[k].dy, -55, 55).toFixed(1));
      g.text.setAttribute('fill-opacity', op);
      g.text.style.fontWeight = F[2][k] > 0.6 ? '800' : '600';
      gno.append(g.line, g.text);
    }
  }

  // ---- edges: every link between items on show (for the lit lines of an open item); at rest only the links
  // between two large ideas are drawn, faintly, so the turning cloud shows its bones.
  const idx = new Map(mine.map((it, i) => [it.id, i]));
  const edges = one.relations.filter((r) => idx.has(r.from) && idx.has(r.to)).map((r) => ({ from: r.from, to: r.to, kind: r.kind }));
  const restEdge = edges.map((e) => E.large.has(e.from) && E.large.has(e.to));
  const edgesOf = new Map();
  edges.forEach((e, i) => { for (const id of [e.from, e.to]) { if (!edgesOf.has(id)) edgesOf.set(id, []); edgesOf.get(id).push(i); } });

  // ---- faces: a label under the dot (large ideas always; the rest once zoomed in)
  function faceOf(N) {
    const it = N.data.it;
    const big = isLarge(it);
    const name = nameOf(it);
    const b = h('button', { type: 'button', class: `tn-f ${big ? 'is-big' : 'is-small'}`, 'data-id': it.id, 'aria-label': `${kindWord(it)}: ${plainOf(it.title)}${it.kind === 'problem' && it.short ? `, ${plainOf(it.short)}` : ''}` },
      h('span', { class: 'tn-lab tn-ghost', 'aria-hidden': 'true' }, name), h('span', { class: 'tn-gap', 'aria-hidden': 'true' }), h('span', { class: 'tn-lab' }, name));
    b.addEventListener('click', (ev) => { if (ev.detail === 0) tapItem(it); });      // the keyboard; pointers go through the map
    return b;
  }

  // ---- what an open item holds: the One Map's content, its mix, and why
  let ladderSeq = 0;
  const contentCtx = {
    byId: one.byId, uses: one.uses, usedBy: one.usedBy, shown, kindWord, toneOf,
    hasMoment: (ref) => !!MOMENTS[ref],
    pathLen: () => 0,
    crumbs: () => [],
    where: () => '',
    links: (it) => {
      const r = it.row;
      const own = [{ text: 'Open on the One Map', href: href(`one-topic.${it.id}`) }];
      if (it.kind === 'concept') return [...own, { text: 'Open in the mind map', href: href(routeOf('concept', r.id)) }];
      if (it.kind === 'trick') return [...own, { text: 'Open on the Tricks page', href: href(routeOf('trick', r.id)) }];
      if (it.kind === 'proc') return [...own, { text: 'Open on the Procedures page', href: href(routeOf('proc', r.id)) }];
      if (it.kind === 'proof') return [...own, { text: 'Open in Proof Practice', href: href(routeOf('proof', r.id)) }];
      if (it.kind === 'form') return [...own, { text: 'Open in the Algebra Map', href: href(`algebra-${r.id}`) }];
      return [...own, { text: 'Open in the Problem Bank', href: href(`bank-${r.id}`) }];
    },
  };
  const contentEnv = {
    reduced,
    go: (id) => { if (id == null) close(); else if (one.byId.has(id)) open(id); },
    out: () => close(),
    hop: () => {},
    ladder: (id) => { const it = one.byId.get(`q-${id}`); return it ? ladder(problemRungs(it.row, ctx), { id: `tn-lad-${++ladderSeq}` }).el : null; },
    mountMoment: (host, ref, opts) => import('../motion/index.js').then((m) => m.mountMoment(host, ref, opts)),
    mountMorph: (host, id, opts) => import('../morph/index.js').then((m) => m.mountMorph(host, id, opts)),
  };
  function mixEl(it) {
    const v = mixOf(it);
    const w = E.why(it.id);
    const box = h('div', { class: 'tn-mixbox' },
      h('dl', { class: 'tn-mix', 'aria-label': 'Its mix of the six sides' }, AXES.flatMap((A, k) => [h('dt', null, A.name), h('dd', { style: `--tone:${A.tone}` }, h('i', { style: `width:${Math.round(v[k] * 100)}%` })), h('span', null, v[k].toFixed(2))])));
    if (w.hand) box.append(h('p', null, `Why this mix (the owner's table): ${w.reason}.`));
    else box.append(h('p', null, `Worked out from ${w.links} links to other items${w.words.length ? `, and because ${w.words.join(', ')}` : ''}. Not hand-placed.`));
    return box;
  }
  function described(it) {
    const desc = oneContent(it, contentCtx);
    desc.kicker = `${desc.kicker} · seen from ${sideName()}`;
    return desc;
  }
  const withMix = (made, it) => { const m = mixEl(it); const main = made.el.querySelector('.cv-main'); if (main) main.prepend(m); else made.el.append(m); return made; };
  const sideName = () => (state.side === 'round' ? 'all round' : `the ${AXES[sideAt(state.side).axis].name.toLowerCase()} side`);

  // The whole map, for fitting: the box round the dots and labels of every side, so that one fit holds the cloud
  // at each stop and the camera does not move while the cloud turns.
  function homeCircle() {
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    const o = {};
    for (let k = 0; k < SIDES.length; k++) {
    const keep = labelsOf(k);
    const F = SIDES[k].frame; const offs = offsetsOf(k);
    mine.forEach((it, i) => {
      rawAt(F, i, o);
      const x = R0 + o.x + offs[i].dx; const y = R0 + o.y + offs[i].dy; const r = pxOf(isLarge(it), o.z, o.f) / kFit;
      let b = { x0: x - r, x1: x + r, y0: y - r, y1: y + r };
      if (isLarge(it) && keep.has(it.id)) { const L = labBox(it, { x, y }, o.z, o.f, 1); b = { x0: Math.min(b.x0, L.x0), x1: Math.max(b.x1, L.x1), y0: b.y0, y1: Math.max(b.y1, L.y1) }; }
      x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); y0 = Math.min(y0, b.y0); y1 = Math.max(y1, b.y1);
    });
    }
    // The frame is a rectangle: fit the box to it, not a circle round the box.
    const aw = Math.max(120, frame.clientWidth || 360); const ah = Math.max(120, (frame.clientHeight || 600) - sliderH - capH);
    const r = Math.max((x1 - x0) / 2, ((y1 - y0) / 2) * (Math.min(aw, ah) / ah), ((x1 - x0) / 2) * (Math.min(aw, ah) / aw)) * 1.03;
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0, r };
  }
  // The zoom: how much the circles grow with it (see GROW_L, GROW_S). Names are chosen again once it rests.
  let gL = 1; let gS = 1; let zStamp = 0; let zTimer = 0;
  const onZoom = (k) => {
    const z = Math.max(1e-3, k / kFit);
    if (Math.abs(z - zf) < 1e-9) return;
    zf = z; gL = Math.pow(zf, GROW_L - 1); gS = Math.pow(zf, GROW_S - 1); zStamp++;
    clearTimeout(zTimer); zTimer = setTimeout(() => { if (!dead) settleLabels(); }, 160);
  };
  // ---- the map
  const inset = () => ({ l: 0, t: capH, r: 0, b: sliderBox() });
  let sliderH = 0; let capH = 0;
  const sliderBox = () => sliderH;
  const map = createMap({
    frame, root: { t: 'root' }, eager: 2, world: R0,
    id: (d) => (d.t === 'root' ? 'root' : d.it.id),
    kids: (d) => (d.t === 'root' ? mine.map((it) => ({ t: 'item', it })) : []),
    edges, kinds: EDGE_KINDS, edgeShown: (i) => restEdge[i],
    face: faceOf, faceR: (N) => (isLarge(N.data.it) ? FACE_R : FACE_RS),
    briefAt: (N) => (state.open ? (nearOpen.has(N.id) ? (isLarge(N.data.it) ? 0 : 7.4) : Infinity) : !labelOn.has(N.id) ? Infinity : isLarge(N.data.it) ? 0 : 7.4),
    // Round an open item: its own links a little bigger, with their names; everything else a small dot.
    floatR: (N, ring) => (N.data.t !== 'item' ? 2 : ring === 1 ? (isLarge(N.data.it) ? LARGE_PX : 7.6) : ring === 2 ? 3.6 : 2.4),
    pill: () => '',
    tone: (N) => (N.data.t === 'item' ? `--tone:${toneOf(N.data.it)}` : ''),
    cls: (N) => (N.data.t === 'item' ? (isLarge(N.data.it) ? 'tn-large' : 'tn-small') : ''),
    home: () => homeCircle(),
    layout: {
      circle: (N) => {
        const p = pos.get(N.id);
        if (!p) return { x: R0, y: R0, r: 1 };
        if (p.zv !== zStamp) { p.zv = zStamp; p.r = (p.px * (p.big ? gL : gS)) / kFit; }
        return p;
      },
      reach: 1, kidR: () => 0.01, order: true,
    },
    openAt: () => 1e9, draggable: () => false,
    reduced, inset, maxK: 30,
    content: (N, box) => {
      if (N.data.t !== 'item') return null;
      return withMix(renderContent(described(N.data.it), { ...contentEnv, mode: 'bubble', box, lazy: true }), N.data.it);
    },
    onNav: (N) => { if (N && N.data.t === 'item') open(N.data.it.id); else close(); },
    onTap: (N) => { if (N.data.t === 'item') tapItem(N.data.it); },
    onMiss: (ev) => { const it = labelAt(ev); if (it) tapItem(it); },
    onEdge: (i) => { const e = edges[i]; const o = state.open; open(o && e.from === o ? e.to : e.from); },
    onBundle: (list) => { const e = edges[list[0]]; open(e.from); },
    tick: (dt) => tick(dt),
    onView: (v) => onZoom(v.k),
    grab: (N, ev) => grabTurn(ev),
  });
  cleanup = () => { if (ro) ro.disconnect(); if (underView) underView.destroy(); map.destroy(); };

  // ---- small controls on the map
  const cap = h('p', { class: 'tn-cap' });
  const slider = textSlider({ stops: STOPS, value: state.side, label: 'Side of the map', onChange: (id) => toSide(id) });
  const sliderWrap = h('div', { class: 'tn-slider' }, slider.el);
  const zin = h('button', { type: 'button', class: 'tn-btn', 'aria-label': 'Zoom in', title: 'Zoom in (+)' }, '+');
  const zout = h('button', { type: 'button', class: 'tn-btn', 'aria-label': 'Zoom out', title: 'Zoom out (−)' }, '−');
  const reset = h('button', { type: 'button', class: 'tn-btn', title: 'Back to the side, level, the whole map (0)' }, 'Reset');
  on(zin, 'click', () => map.vp.zoomBy(1.4));
  on(zout, 'click', () => map.vp.zoomBy(1 / 1.4));
  on(reset, 'click', () => resetView());
  const btns = h('div', { class: 'tn-btns' }, zin, zout, reset);
  ui.append(cap, gno, btns, sliderWrap);
  // What the controls along the bottom cover: the slider, and on a phone the row of buttons above it.
  const measure = () => {
    const sh = sliderWrap.offsetHeight || 60;
    wrap.style.setProperty('--ts-h', `${sh}px`);
    const fh = frame.clientHeight || 600;
    const top = Math.min(sliderWrap.offsetTop || fh - sh, btns.offsetTop + btns.offsetHeight > fh / 2 ? btns.offsetTop : Infinity);
    sliderH = Math.max(sh + 14, fh - top + 8);
    // The caption at the top left: keep the cloud below it.
    capH = Math.min(fh * 0.25, (cap.offsetTop || 0) + (cap.offsetHeight || 0) + 4);
  };

  function paintCap() {
    const s = sideAt(state.side);
    const turned = Math.abs(view.tiltA) > 0.02 || view.scrub;
    const head = s.id === 'round' ? 'All round' : `${s.name} side`;
    const line = s.id === 'round' ? 'The three ways the items spread most. Near is bigger.' : `The more ${s.name.toLowerCase()}, the nearer and bigger.`;
    cap.replaceChildren(h('b', null, turned ? `${head}, turned by hand` : head), h('span', null, line), h('span', { class: 'tn-cap-how' }, 'Drag to turn. Places are projections and may cross while turning.'));
  }

  // ---- turning
  // A turn from whatever is on show to side k: one rotation of the whole space (../turn/rotate.js, turn).
  function toSide(id, { animate = !reduced() } = {}) {
    const k = sideIds.indexOf(id);
    if (k < 0) return;
    const wasOpen = state.open;
    if (wasOpen) { map.expand(null, { animate: false }); map.mark({ any: false }); }
    const from = frameNow();
    const fromOff = currentOffsets();
    state.side = id;
    view.scrub = null;
    offFrom = fromOff; offTo = offsetsOf(k); offU = 0;
    setLabels(k);
    slider.set(id);
    if (!animate) {
      view.base = SIDES[k].frame; view.tiltA = 0; view.pos = k; view.anim = null; offU = 1;
      place(); map.invalidate(); paintCap(); setRoute();
      if (wasOpen) reopen(wasOpen);
      say(`${STOPS[k].label}${id === 'round' ? '' : ' side'}. ${STOPS[k].hint}`);
      return;
    }
    const T = makeTurn(from, SIDES[k].frame);
    // A quarter turn takes about a second; a small one less.
    const dur = clamp(500 + (T.angle / (Math.PI / 2)) * 650, 450, 1500);
    view.tiltA = 0; view.base = from;
    view.anim = { T, t: 0, dur, k, reopen: wasOpen };
    frame.classList.add('is-turning');
    paintCap(); setRoute();
    say(`Turning to ${STOPS[k].label}${id === 'round' ? '' : ' side'}.`);
    map.invalidate();
  }
  function currentOffsets() {
    // The nudges as they are drawn now (a blend), so the next turn starts from exactly what is on screen.
    const fade = clamp(1 - Math.abs(view.tiltA) / 0.45, 0, 1);
    return mine.map((_, i) => {
      const a = offFrom ? offFrom[i] : null; const b = offTo ? offTo[i] : null;
      return { dx: ((a ? a.dx : 0) * (1 - offU) + (b ? b.dx : 0) * offU) * fade, dy: ((a ? a.dy : 0) * (1 - offU) + (b ? b.dy : 0) * offU) * fade };
    });
  }
  function tick(dt) {
    const A = view.anim;
    if (!A) return false;
    A.t = Math.min(1, A.t + dt / A.dur);
    const e = ease(A.t);
    view.base = A.T.at(e);
    offU = e;
    if (A.t >= 1) {
      view.base = SIDES[A.k].frame; view.pos = A.k; view.anim = null; offU = 1;
      view.tiltA = A.tiltAfter || 0;      // a turn that ends tilted keeps the tilt as a tilt, so a further drag starts from it
      frame.classList.remove('is-turning');
      place(); paintCap(); settleLabels();
      say(`${STOPS[A.k].label}${SIDES[A.k].id === 'round' ? '' : ' side'}. ${STOPS[A.k].hint}`);
      if (A.reopen) setTimeout(() => { if (!dead) reopen(A.reopen); }, 0);
      return true;
    }
    place();
    return true;
  }
  function reopen(id) { state.open = null; open(id); }

  // By hand: sideways scrubs along the slider, from side to side (the rotation between the two neighbours);
  // up and down tilts the cloud about the screen's horizontal, to show its depth. Let go: it settles on the nearest
  // side (and level, if the tilt is small).
  function grabTurn(ev) {
    if (reduced() || state.open || (ev && ev.shiftKey)) return null;
    const w = frame.clientWidth || 400;
    const start = { pos: view.anim ? view.anim.k : view.pos, tilt: view.tiltA };
    if (view.anim) { view.base = frameNow(); view.anim = null; }
    let moved = false;
    let capTurned = false;
    return {
      move(dx, dy) {
        if (!moved) { moved = true; frame.classList.add('is-turning'); offFrom = offsetsOf(Math.round(start.pos)); offTo = offFrom; offU = 1; }
        const p = clamp(start.pos - (dx / w) * 2.2, 0, SIDES.length - 1);
        const i = Math.min(Math.floor(p), SIDES.length - 2);
        const u = p - i;
        view.scrub = { i, u };
        view.pos = p;
        view.base = u <= 0 ? SIDES[i].frame : u >= 1 ? SIDES[i + 1].frame : turnOf(i, i + 1).at(u);
        view.tiltA = clamp(start.tilt + dy * 0.006, -1.2, 1.2);
        offFrom = offsetsOf(i); offTo = offsetsOf(i + 1); offU = u;
        setLabels(Math.round(p));
        slider.scrub(p);
        place(); map.invalidate();
        if (!capTurned) { capTurned = true; paintCap(); }
      },
      end() {
        frame.classList.remove('is-turning');
        if (!moved) return;
        const k = Math.round(view.pos);
        const keepTilt = Math.abs(view.tiltA) > 0.3 ? view.tiltA : 0;
        view.scrub = null;
        if (keepTilt) {
          // Tilted far: settle the side, keep the tilt.
          const from = frameNow();
          state.side = sideIds[k]; slider.set(state.side);
          offFrom = currentOffsets(); offTo = offsetsOf(k); offU = 0;
          const target = tiltFrame(SIDES[k].frame, keepTilt);
          const T = makeTurn(from, target);
          view.base = from; view.tiltA = 0;
          view.anim = { T, t: 0, dur: 450, k, tiltAfter: keepTilt };
          frame.classList.add('is-turning');
          paintCap(); setRoute(); map.invalidate();
          return;
        }
        toSide(sideIds[k]);
      },
    };
  }
  function resetView() {
    if (state.open) close();
    if (Math.abs(view.tiltA) > 0 || view.scrub) toSide(state.side);
    map.fitAll({ inset: inset(), animate: !reduced() });
    say(`Back to ${STOPS[sideIds.indexOf(state.side)].label}, the whole map.`);
  }

  // ---- opening an item
  function labelAt(ev) {
    if (!ev || !Number.isFinite(ev.clientX)) return null;
    const r = frame.getBoundingClientRect();
    const x = ev.clientX - r.left; const y = ev.clientY - r.top;
    let best = null; let bd = Infinity;
    for (const it of mine) {
      const N = map.node(it.id);
      if (!N || !N.shown || !N.face || !(N.rho >= 7)) continue;
      const k = N.rho / FACE_R;
      const hw = (N.face.offsetWidth || 100) * k * 0.5;
      const top = N.sy + N.rho;
      const bot = N.sy + (N.face.offsetHeight || 100) * k * 0.5;
      if (Math.abs(x - N.sx) <= hw && y >= top && y <= bot) { const d = Math.abs(x - N.sx) + (N.ld || 0) * 1e-4; if (d < bd) { bd = d; best = it; } }
    }
    return best;
  }
  function tapItem(it) { if (state.open === it.id) close(); else open(it.id); }
  let nearOpen = new Set();
  function markSelection() {
    const sel = state.open;
    if (!sel) { nearOpen = new Set(); map.mark({ any: false }); return; }
    const lit = new Set(); const near = new Set([sel]);
    for (const i of edgesOf.get(sel) || []) { const e = edges[i]; lit.add(i); near.add(e.from === sel ? e.to : e.from); }
    nearOpen = near;
    map.mark({ any: true, isOn: (N) => near.has(N.id) || N.id === 'root', sel, lit, ends: near });
  }
  let underView = null;
  function paintUnder() {
    if (underView) { underView.destroy(); underView = null; }
    under.replaceChildren();
    const it = state.open ? one.byId.get(state.open) : null;
    if (!it) return;
    underView = renderContent(described(it), { ...contentEnv, mode: 'flow', wide: !matchMedia(PHONE).matches });
    withMix(underView, it);
    under.append(h('h2', null, 'The open item, again'), underView.el);
  }
  function open(id) {
    const it = one.byId.get(id);
    if (!it || !shown(it)) return;
    if (view.anim) { view.anim.reopen = id; return; }      // it opens when the turn arrives
    state.open = id;
    const N = map.node(id) || null;
    map.expand(N, { animate: !reduced() });
    markSelection(); paintUnder(); setRoute();
    say(`${kindWord(it)}: ${plainOf(it.title)}. Its mix and details are in the map and below it.`);
  }
  function close() {
    if (!state.open) return;
    const N = map.node(state.open);
    state.open = null;
    map.expand(null, { animate: !reduced() });
    markSelection(); paintUnder(); setRoute();
    try { if (N && N.face && N.face.parentNode) N.face.focus({ preventScroll: true }); else frame.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }

  on(frame, 'keydown', (e) => {
    if (e.target !== frame) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') resetView();
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !state.open) { const k = clamp(sideIds.indexOf(state.side) + (e.key === 'ArrowRight' ? 1 : -1), 0, sideIds.length - 1); if (sideIds[k] !== state.side) toSide(sideIds[k]); }
    else return;
    e.preventDefault();
  });

  // ---- size: the radii are px at the whole-map zoom, so they depend on the frame
  const fitK = () => { const w = frame.clientWidth || 360; const hh = (frame.clientHeight || 600) - sliderH - capH; return (0.97 * Math.max(120, Math.min(w, hh))) / (2 * R0); };
  function resize() {
    measure();
    upright = (frame.clientHeight - sliderH - capH) > 1.15 * frame.clientWidth && wideness > 1.1;
    kFit = fitK();
    // Twice: the radii are px at the zoom the fit gives, and the fit depends a little on the labels.
    for (let pass = 0; pass < 2; pass++) {
      offCache.clear(); labCache.clear();
      map.resize();
      map.fitAll({ inset: inset(), animate: false });
      const k = map.vp.get().k;
      if (Number.isFinite(k) && k > 0) kFit = k;
      zf = 1; gL = 1; gS = 1; zStamp++;
    }
    offCache.clear(); labCache.clear();
    const k = sideIds.indexOf(state.side);
    labelOn = labelsOf(k);
    offFrom = offTo = view.scrub || view.anim ? null : offsetsOf(k); offU = 1;
    place();
  }
  let lastSize = '';
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const key = `${frame.clientWidth}x${frame.clientHeight}`;
    if (key === lastSize || dead) return;
    lastSize = key;
    resize();
    map.resize();
    if (!state.open) map.fitAll({ inset: inset(), animate: false });
  }) : null;
  if (ro) ro.observe(frame);

  lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  paintCap();
  resize();
  map.relayout();
  map.fitAll({ inset: inset(), animate: false });
  if (state.open) { const id = state.open; state.open = null; open(id); }
  setRoute();
  say(`${STOPS[sideIds.indexOf(state.side)].label}. ${STOPS[sideIds.indexOf(state.side)].hint}`);
  // In idle time, one side at a time: the nudges and labels of every side, so a turn starts without a hitch.
  const idle = (fn) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 60));
  let warm = 0;
  const warmNext = () => { if (dead || warm >= SIDES.length) return; offsetsOf(warm); labelsOf(warm); warm++; idle(warmNext); };
  idle(warmNext);
  return unmount;
}
