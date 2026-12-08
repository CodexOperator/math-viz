// js/stations/tracks.js — the Tracks tab: study runs as a map. Contract: js/data/focus.js, TABS.
// Data: ../one/tracks.js (the tracks, the final's four orders, the Test 1 pairs). Drawing: ../map/engine.js.
//
// The picture. With nothing open the page is the map and nothing more: each group is a big circle (the final, the
// tests, drills, procedures, proof formats, tricks, homework, practice) and each track is a circle inside its group,
// sized by how many stops it has, with a count and a bar from the tick store the bank and the problem index use.
// A picked track opens inside its own circle: what it is, how many stops and how many done, Start, and its stops.
// The final also has an order control there, a text slider with four word stops. Start plays the track: each stop
// opens in the same place with the item's own content (a problem keeps its step-by-step reveal, its pictures and its
// algebra), and one small transport on the map steps along; so do the arrow keys. In "Side by side" a Test 2 problem
// and what it stands on from Test 1 sit next to each other (stacked on a phone).
// While a track is open its stop list is repeated below the map, and the open stop with it.
//
// Routes: #<focus>/tracks · tracks-<track> · tracks-<track>.<stop> · tracks-final~<t1|t2|new|pair>[.<stop>]
// (encodeTrackToken in ../one/tracks.js).
import { h, addStyle, plainOf, rich } from '../core/rich.js';
import { createMap } from '../map/engine.js';
import { mapControls } from '../map/controls.js';
import { sizedPack } from '../map/pack.js';
import { oneContent } from '../map/content.js';
import { renderContent } from '../map/content-view.js';
import { ladder, problemRungs, isTicked, setTicked } from '../core/reveal.js';
import { createStore } from '../core/store.js';
import { ensureData, routeOf } from '../data/index.js';
import { MOMENTS } from '../data/moments.js';
import { buildOne, LAYERS, KIND_WORD, inFocusItem, encodeToken } from '../one/items.js';
import { buildTracks, trackById, stopsOf, progressOf, placeName, ORDERS, encodeTrackToken, decodeTrackToken } from '../one/tracks.js';

const PHONE = '(max-width: 47.99rem)';
const CSS = `
.tk-root{display:block;min-width:0}
.tk-wrap{position:relative;height:var(--bare-h,100dvh);min-height:20rem;overflow:hidden;background:var(--bg)}
.tk-frame{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.tk-frame.is-dragging,.tk-frame.is-moving{cursor:grabbing}
/* Reduced motion gives every element a 0.01 ms transition (css/theme.css); a face must be measured with none. */
.tk-frame .mp-face,.tk-frame .mp-face *{transition-property:none!important}
.tk-frame:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.tk-frame .mp-c.d1{stroke-width:2.4}
.tk-frame .mp-c.d2{stroke-width:2.6;fill:color-mix(in srgb,var(--tone) 16%,var(--surface))}
.tk-load{margin:0;padding:1rem;color:var(--text-muted)}
.tk-f{gap:4px;text-align:center}
.tk-f b{display:block;font:700 30px/1.08 var(--font-display);max-width:270px;text-wrap:balance}
.tk-f span{display:block;font:500 19px/1.15 var(--font);color:var(--text-muted)}
.tk-f-group{width:292px}
.tk-f-group.is-brief span{display:none}
.tk-f-solo{width:292px;gap:6px}
.tk-f-solo .tk-n{font-size:19px}
.tk-f-solo .tk-bar{width:150px;height:9px;margin:4px auto 0;border-radius:5px;background:color-mix(in srgb,var(--tone) 24%,var(--surface))}
.tk-f-solo .tk-bar i{display:block;height:9px;border-radius:5px;background:var(--tone)}
.tk-f-solo.is-brief .tk-n,.tk-f-solo.is-brief .tk-bar{display:none}
.tk-f-track{width:108px;gap:2px}
.tk-f-track b{font:650 13px/1.12 var(--font);max-width:102px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tk-f-track .tk-n{font-size:10px}
.tk-f-track .tk-bar{width:60px;height:5px;margin:2px auto 0;border-radius:3px;background:color-mix(in srgb,var(--tone) 24%,var(--surface))}
.tk-f-track .tk-bar i{display:block;height:5px;border-radius:3px;background:var(--tone)}
.tk-f-track .tk-mark{display:none;font:700 38px/1 var(--font-display);color:var(--tone)}
.tk-f-track.is-brief b,.tk-f-track.is-brief .tk-n,.tk-f-track.is-brief .tk-bar{display:none}
.tk-f-track.is-brief .tk-mark{display:block}
.tk-box{display:grid;gap:.55rem;align-content:start;min-width:0;padding:.15rem .1rem;font-size:.92rem;line-height:1.35;text-align:left}
.tk-box>*{min-width:0}
.tk-box p{margin:0}
.tk-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:.1rem .15rem;font-size:.78rem;color:var(--text-muted)}
.tk-crumb{min-height:1.7rem;padding:0 .4rem;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);font:600 .76rem/1 var(--font);cursor:pointer}
.tk-crumb:hover{background:var(--surface-2)}
.tk-head{display:flex;align-items:flex-start;gap:.5rem}
.tk-head>div{flex:1;min-width:0}
.tk-kicker{margin:0;font:700 .7rem/1.2 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--tone,var(--text-muted))}
.tk-title{margin:.1rem 0 0;font:700 1.25rem/1.2 var(--font-display);text-wrap:balance}
.tk-x{flex:none;width:2.2rem;height:2.2rem;border:1px solid var(--border);border-radius:50%;background:var(--surface);color:var(--text);font-size:1.2rem;line-height:1;cursor:pointer}
.tk-x:hover{background:var(--surface-2)}
.tk-muted{color:var(--text-muted)}
.tk-go{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .7rem}
.tk-go .btn{min-height:var(--tap)}
.tk-meter{display:flex;align-items:center;gap:.6rem;font-size:.86rem;color:var(--text-muted)}
.tk-meter i{flex:0 0 6rem;height:.45rem;border-radius:999px;background:linear-gradient(to right,var(--tone,var(--accent)) var(--p,0%),color-mix(in srgb,var(--tone,var(--accent)) 20%,var(--surface)) var(--p,0%))}
.tk-links{display:flex;flex-wrap:wrap;gap:.3rem}
.tk-link{display:inline-flex;align-items:center;min-height:2rem;padding:0 .6rem;border:1px solid var(--border);border-radius:999px;color:var(--text);text-decoration:none;font-size:.82rem;background:var(--surface)}
.tk-link:hover{background:var(--surface-2);border-color:var(--border-strong)}
.tk-part{margin:.5rem 0 .1rem;font:700 .7rem/1.2 var(--font);letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted)}
.tk-stops{display:grid;gap:.3rem;margin:0;padding:0;list-style:none}
.tk-stopbtn{display:grid;grid-template-columns:1.9rem minmax(0,1fr) auto;align-items:baseline;gap:.05rem .5rem;width:100%;min-height:var(--tap);padding:.3rem .6rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;text-align:left;cursor:pointer}
.tk-stopbtn:hover{border-color:var(--tone,var(--border-strong));background:var(--surface-2)}
.tk-stopbtn[aria-current="step"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.tk-stopbtn b{font:700 .82rem/1.3 var(--font);color:var(--text-muted);font-variant-numeric:tabular-nums}
.tk-stopbtn small{grid-column:2;color:var(--text-muted);font-size:.8rem}
.tk-stopbtn em{grid-column:3;grid-row:1;font-style:normal;font-weight:700;color:var(--ok)}
.tk-why{grid-column:1/-1;padding:.35rem .55rem;border-left:3px solid var(--tone,var(--seam));background:var(--surface-2);border-radius:0 var(--radius-sm) var(--radius-sm) 0;font-size:.88rem}
.tk-tick{display:inline-flex;align-items:center;gap:.45rem;min-height:var(--tap);font-weight:600;cursor:pointer}
.tk-tick input{width:1.15rem;height:1.15rem;accent-color:var(--ok)}
.tk-pair{display:grid;gap:.9rem;align-content:start;align-items:start;min-width:0;text-align:left}
.tk-pair.is-wide{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.1rem}
.tk-pair>*{min-width:0}
.tk-pair-b{display:grid;gap:.5rem;align-content:start;padding-top:.6rem;border-top:3px solid var(--cart)}
.tk-pair.is-wide .tk-pair-b{padding:0 0 0 1rem;border-top:0;border-left:3px solid var(--cart)}
.tk-pair-b p{margin:0}
.tk-pair-h{font:700 .7rem/1.2 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted)}
.tk-cands{display:flex;flex-wrap:wrap;gap:.3rem}
.tk-cand{display:inline-grid;justify-items:start;max-width:100%;min-height:2.3rem;padding:.2rem .6rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;font-size:.82rem;line-height:1.2;text-align:left;cursor:pointer}
.tk-cand small{color:var(--text-muted);font-size:.7rem;letter-spacing:.04em;text-transform:uppercase}
.tk-cand span{max-width:15rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tk-cand:hover{background:var(--surface-2)}
.tk-cand[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,var(--surface));box-shadow:inset 0 0 0 1px var(--accent)}
.tk-pair-b .cv.is-flow{padding:0;border:0;background:none}
.tk-pair-b .cv.is-flow.is-wide{grid-template-columns:minmax(0,1fr)}
.cv .tk-links-row{grid-column:1/-1}
.tk-slider{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0;padding:.15rem 0 1.15rem;border-radius:var(--radius-sm);cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;outline:none}
.tk-slider:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.tk-slider span{display:grid;place-items:center;min-height:2.3rem;padding:.1rem .2rem;font:600 .84rem/1.15 var(--font);color:var(--text-muted);text-align:center;text-wrap:balance}
.tk-slider span[data-on="true"]{color:var(--text)}
.tk-slider::before{content:"";position:absolute;left:calc(50% / var(--n));right:calc(50% / var(--n));bottom:.5rem;height:3px;border-radius:2px;background:var(--border-strong)}
.tk-slider i{position:absolute;bottom:calc(.5rem - 2px);width:7px;height:7px;margin-left:-3.5px;border-radius:50%;background:var(--border-strong)}
.tk-slider u{position:absolute;bottom:calc(.5rem - 6.5px);left:calc((var(--i) + .5) * 100% / var(--n));width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--surface)}
@media (prefers-reduced-motion:no-preference){.tk-slider u{transition:left .18s ease}}
.tk-slider-name{font:700 .7rem/1.2 var(--font);letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted)}
.tk-bar-play{position:absolute;right:.6rem;bottom:.6rem;z-index:7;display:flex;align-items:center;gap:.3rem;padding:.25rem .35rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 94%,transparent);box-shadow:var(--shadow)}
.tk-bar-play[hidden]{display:none}
.tk-bar-play span{padding:0 .35rem;font:600 .82rem/1 var(--font);white-space:nowrap;font-variant-numeric:tabular-nums}
.tk-bar-play button{min-width:2.4rem;min-height:2.4rem;padding:0 .5rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 .9rem/1 var(--font);cursor:pointer}
.tk-bar-play button:hover{background:var(--surface-2)}
.tk-bar-play button[disabled]{opacity:.4;cursor:default}
.tk-under{display:grid;gap:.7rem;min-width:0;max-width:72rem;margin:0 auto;padding:1rem clamp(.8rem,3vw,1.6rem) 2rem}
.tk-under[hidden]{display:none}
.tk-under h2{margin:0;font:700 1.2rem/1.2 var(--font-display)}
.tk-under h3{margin:.3rem 0 0;font-size:1rem}
.tk-under p{margin:0;max-width:70ch}
@media ${PHONE}{.tk-wrap .mc-lod{display:none}.tk-bar-play{right:.5rem;bottom:.5rem}.tk-bar-play button{min-width:var(--tap);min-height:var(--tap)}.tk-crumb,.tk-link{min-height:2.3rem}.tk-x{width:2.75rem;height:2.75rem}.tk-slider span{font-size:.78rem}}
`;

// A text slider: one control, a few word stops. The Map tab is adding a shared textSlider to js/map/controls.js; this
// local one takes the same kind of arguments so it can be swapped for that one.
//   textSlider({ stops: [{ id, label }], value, onChange(id), label }) -> { el, set(id), value() }
function textSlider({ stops, value, onChange, label }) {
  let at = Math.max(0, stops.findIndex((s) => s.id === value));
  const words = stops.map((s) => h('span', { 'aria-hidden': 'true' }, s.label));
  const el = h('div', { class: 'tk-slider', role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(stops.length - 1), 'aria-orientation': 'horizontal', style: `--n:${stops.length}` },
    words, stops.map((_, i) => h('i', { 'aria-hidden': 'true', style: `left:${((i + 0.5) * 100) / stops.length}%` })), h('u', { 'aria-hidden': 'true' }));
  const paint = () => {
    el.style.setProperty('--i', String(at));
    el.setAttribute('aria-valuenow', String(at));
    el.setAttribute('aria-valuetext', stops[at].label);
    words.forEach((w, i) => { w.dataset.on = i === at ? 'true' : 'false'; });
  };
  const go = (i, fire = true) => {
    i = Math.max(0, Math.min(stops.length - 1, i));
    if (i === at) return;
    at = i; paint();
    if (fire && onChange) onChange(stops[at].id);
  };
  el.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (d) go(at + d); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(stops.length - 1); else return;
    e.preventDefault(); e.stopPropagation();
  });
  const fromX = (e) => { const r = el.getBoundingClientRect(); return r.width > 0 ? Math.floor(((e.clientX - r.left) / r.width) * stops.length) : at; };
  let down = false;
  el.addEventListener('pointerdown', (e) => { down = true; try { el.setPointerCapture(e.pointerId); } catch { /* no capture */ } go(fromX(e)); });
  el.addEventListener('pointermove', (e) => { if (down) go(fromX(e)); });
  const up = () => { down = false; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  paint();
  return { el, set: (id) => go(stops.findIndex((s) => s.id === id), false), value: () => stops[at].id };
}

const SRC_TAG = { review: 'Review', hw: 'Homework', practice: 'Practice', lecture: 'Lecture', text: 'Book' };
const PAIR_WORD = { easier: 'Test 1 problem, same idea', bridge: 'Bridge', idea: 'Test 1 idea', setup: 'First step' };
const AT_KEY = 'tracks-at';          // { '<track>[~<order>]': the stop last played }, persisted
const ORDER_KEY = 'tracks-order';    // the order last chosen for the final, persisted

export async function mount(el, ctx = {}) {
  const removeStyle = addStyle('tracks-map', CSS);
  const href = ctx.href || ((r) => `#${r}`);
  const focus = ctx.focus || 'all';
  const store = ctx.store || createStore('mv:');
  const reduced = () => {
    try { if (ctx.theme && ctx.theme.prefersReducedMotion && ctx.theme.prefersReducedMotion()) return true; } catch { /* fall through */ }
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  };
  const frame = h('div', { class: 'tk-frame', id: 'tracks-frame', tabindex: '0', role: 'application', 'aria-label': 'The tracks as a map. Drag to move, pinch or scroll to zoom. Tab moves through what is on screen, Enter opens it, Escape steps back out, 0 shows the whole map.' });
  const wrapEl = h('div', { class: 'tk-wrap' }, h('p', { class: 'tk-load' }, 'Loading the tracks…'));
  const under = h('section', { class: 'tk-under', id: 'tracks-under', 'aria-label': 'The open track', hidden: true });
  const status = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const root = h('div', { class: 'tk-root' }, wrapEl, under, status);
  el.append(root);
  const say = (t) => { status.textContent = t; };

  let dead = false;
  let cleanupMap = () => {};
  const off = [];
  const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); off.push(() => target.removeEventListener(type, fn, opt)); };
  const unmount = () => { dead = true; cleanupMap(); off.forEach((f) => f()); removeStyle(); root.remove(); };

  try { await ensureData('all'); } catch (err) {
    wrapEl.replaceChildren(h('p', { class: 'tk-load' }, 'The tracks could not be loaded. Reload the page to try again.'));
    console.error('[tracks]', err);
    return unmount;
  }
  if (dead) return unmount;
  const one = buildOne();
  const groups = buildTracks(one, { focus });
  const groupOf = (tr) => groups.find((g) => g.id === tr.group);
  const shown = (it) => inFocusItem(it, focus);
  const ticked = (it) => !!it && it.kind === 'problem' && isTicked(store, it.row);
  const toneOf = (it) => LAYERS.find((L) => L.id === it.layer).tone;
  const kindWord = (it) => (it.kind === 'problem' ? `${SRC_TAG[(it.row.source || {}).kind] || 'Problem'}${it.sub === 'proof' ? ' · proof' : ''}` : KIND_WORD[it.sub] || KIND_WORD[it.kind]);
  const nameOf = (it) => plainOf(it.kind === 'problem' ? it.short || it.title : it.title);
  const tagOf = (it) => (it.kind === 'problem' ? plainOf(it.title) : kindWord(it));
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const readMap = (key) => { try { const v = store.get(key, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };

  // ---- state and route
  // open: the id of the open track. order: the final's order. stops: what is played, fixed when the track or the
  // order is chosen (a tick while playing does not move the list). play: { i } while a stop is open.
  const state = { open: null, order: '', stops: [], play: null, partner: new Map() };
  const orderFor = (tr, want) => (tr.orders ? (tr.orders.includes(want) ? want : tr.orders.includes(readMap(ORDER_KEY)[tr.id]) ? readMap(ORDER_KEY)[tr.id] : tr.orders[0]) : '');
  const stopsFor = (tr, order) => stopsOf(one, tr, { order, isTicked: ticked });
  const track = () => (state.open ? trackById(groups, state.open) : null);
  const atKey = () => `${state.open}${state.order ? `~${state.order}` : ''}`;
  const routeNow = () => { const t = encodeTrackToken({ track: state.open, order: state.order, stop: state.play ? state.play.i + 1 : 0 }); return t ? `tracks-${t}` : 'tracks'; };
  const setRoute = () => {
    const want = href(routeNow());
    try { if (location.hash !== want) history.replaceState(history.state, '', want); } catch { /* sandboxed history */ }
  };
  {
    const token = ctx.preset && ctx.preset.kind === 'token' ? String(ctx.preset.token) : '';
    const got = decodeTrackToken(token, groups);
    const tr = got.track ? trackById(groups, got.track) : null;
    if (tr) {
      state.open = tr.id;
      state.order = orderFor(tr, token.includes('~') ? got.order : '');
      state.stops = stopsFor(tr, state.order);
      if (got.stop > 0 && state.stops.length) state.play = { i: Math.min(state.stops.length, got.stop) - 1 };
    }
  }

  // ---- the tree the engine draws: the map -> groups -> tracks
  const gid = (g) => `G:${g.id}`;
  const tid = (tr) => `T:${tr.id}`;
  // A group with one track (the final) is drawn as that track itself, at the top level.
  const solo = (g) => g.tracks.length === 1 && g.id === 'final';
  const weight = (tr) => Math.pow(tr.stops.length + 4, 0.25);
  const packOf = (g) => sizedPack(g.tracks.map(weight), { gap: 0.12 });
  // How big each top-level circle is: a group by what it holds, evened out; the final as big as the biggest group.
  const topRadii = () => { const r = groups.map((g) => (solo(g) ? 0 : Math.pow(packOf(g).R, 0.62))); const big = Math.max(1, ...r); return r.map((x) => x || big * 1.05); };
  // The top level fills the frame: a packing in the frame's own shape (tall on a phone, wide on a laptop).
  const isPhone = () => { try { return matchMedia(PHONE).matches; } catch { return false; } };
  const freeBox = () => { const i = baseInset(); return { w: Math.max(40, (frame.clientWidth || 800) - i.l - i.r), h: Math.max(40, (frame.clientHeight || 600) - i.t - i.b) }; };
  let top = null;      // { aspect, pts, R, hw, hh } in the packing's own units
  const topPack = () => top || repack();
  function repack() {
    const f = freeBox();
    const aspect = Math.max(0.5, Math.min(2, f.h / f.w));
    if (top && Math.abs(top.aspect - aspect) < 0.04) return top;
    const radii = topRadii();
    const mean = radii.reduce((a, b) => a + b, 0) / radii.length;
    const gap = 0.22 * mean;
    // Start from a staggered grid whose shape is the frame's, the biggest circle nearest the middle; then draw it in.
    const n = radii.length;
    const D = 2 * Math.max(...radii) + gap;
    let grid = null;
    for (let c = 1; c <= n; c++) { const rows = Math.ceil(n / c); const a = ((rows - 1) * 0.87 + 1) / (Math.min(c, n) + (rows > 1 ? 0.5 : 0)); const err = Math.abs(Math.log(a / aspect)); if (!grid || err < grid.err) grid = { c, rows, err }; }
    const cells = [];
    for (let k = 0; k < n; k++) { const r = Math.floor(k / grid.c); const q = k % grid.c; const inRow = r === grid.rows - 1 ? n - r * grid.c : grid.c; cells.push({ x: (q - (inRow - 1) / 2 + (r % 2 ? 0.25 : -0.25) * (grid.rows > 1 ? 1 : 0)) * D, y: (r - (grid.rows - 1) / 2) * D * 0.87 }); }
    cells.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    const order = radii.map((_, i) => i).sort((a, b) => radii[b] - radii[a] || a - b);
    const pts = new Array(n);
    order.forEach((i, k) => { pts[i] = { x: cells[k].x, y: cells[k].y, r: radii[i] }; });
    const apart = (times) => { for (let k = 0; k < times; k++) for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i]; const b = pts[j]; let dx = b.x - a.x; let dy = b.y - a.y; let d = Math.hypot(dx, dy); const want = a.r + b.r + gap;
      if (d >= want) continue;
      if (d < 1e-9) { dx = 1; dy = 0; d = 1; }
      const m = (want - d) / 2; a.x -= (dx / d) * m; a.y -= (dy / d) * m; b.x += (dx / d) * m; b.y += (dy / d) * m;
    } };
    // The pull is stronger across the frame's short side, so the packing keeps the frame's shape as it tightens.
    const fx = aspect > 1 ? aspect * aspect : 1; const fy = aspect > 1 ? 1 : 1 / (aspect * aspect);
    for (let it = 0; it < 240; it++) { for (const q of pts) { q.x -= q.x * 0.008 * fx; q.y -= q.y * 0.008 * fy; } apart(3); }
    apart(80);
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const q of pts) { x0 = Math.min(x0, q.x - q.r); x1 = Math.max(x1, q.x + q.r); y0 = Math.min(y0, q.y - q.r); y1 = Math.max(y1, q.y + q.r); }
    const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
    let R = 0;
    for (const q of pts) { q.x -= cx; q.y -= cy; R = Math.max(R, Math.hypot(q.x, q.y) + q.r); }
    top = { aspect, pts, R, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 };
    return top;
  }
  const progress = (tr) => progressOf(one, tr.stops, ticked);
  const faces = new Map();      // track id -> a function that brings its face up to date

  function faceOf(N) {
    const d = N.data;
    let b;
    if (d.t === 'group') {
      b = h('button', { type: 'button', class: 'tk-f tk-f-group', 'aria-label': `${d.g.title}: ${count(d.g.tracks.length, 'track')}. ${d.g.blurb}` }, h('b', null, d.g.title), h('span', null, count(d.g.tracks.length, 'track')));
    } else {
      const tr = d.tr;
      const n = h('span', { class: 'tk-n' });
      const fill = h('i');
      const bar = h('span', { class: 'tk-bar' }, fill);
      b = h('button', { type: 'button', class: `tk-f ${N.depth === 1 ? 'tk-f-solo' : 'tk-f-track'}`, 'data-track': tr.id }, N.depth === 1 ? null : h('span', { class: 'tk-mark', 'aria-hidden': 'true' }, String(tr.stops.length)), h('b', null, plainOf(tr.title)), n, bar);
      const barW = N.depth === 1 ? 150 : 60;
      const paint = () => {
        const p = progress(tr);
        n.textContent = p.of ? `${p.done} of ${p.of} done` : count(tr.stops.length, 'stop');
        if (N.depth === 1) n.textContent = `${count(tr.stops.length, 'stop')} · ${n.textContent}`;
        bar.style.display = p.of ? '' : 'none';
        fill.style.width = `${p.of ? Math.round((barW * p.done) / p.of) : 0}px`;
        b.setAttribute('aria-label', `${plainOf(tr.title)}: ${count(tr.stops.length, 'stop')}${p.of ? `, ${p.done} of ${count(p.of, 'problem')} done` : ''}`);
      };
      paint();
      faces.set(tr.id, paint);
    }
    b.addEventListener('click', (ev) => { if (ev.detail === 0) tapNode(N); });      // the keyboard; pointers go through the map
    return b;
  }

  // ---- the page: the map, one transport, the block below
  const prevBtn = h('button', { type: 'button', 'aria-label': 'Previous stop', title: 'Previous stop (←)' }, '←');
  const nextBtn = h('button', { type: 'button', 'aria-label': 'Next stop', title: 'Next stop (→)' }, '→');
  const listBtn = h('button', { type: 'button', title: 'The stop list, below the map' }, 'Stops ↓');
  const playLabel = h('span', null, '');
  const playBar = h('div', { class: 'tk-bar-play', role: 'group', 'aria-label': 'Play the track', hidden: true }, prevBtn, playLabel, nextBtn, listBtn);
  on(prevBtn, 'click', () => step(-1));
  on(nextBtn, 'click', () => step(1));
  on(listBtn, 'click', () => { under.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); });
  wrapEl.replaceChildren(frame, playBar);

  // ---- what a stop shows (../map/content.js says what, ../map/content-view.js draws it)
  let ladderSeq = 0;
  let tickSeq = 0;
  const ownLinks = (it) => {
    const r = it.row;
    if (it.kind === 'concept') return [{ text: 'Open in the mind map', href: href(routeOf('concept', r.id)) }];
    if (it.kind === 'trick') return [{ text: 'Open on the Tricks page', href: href(routeOf('trick', r.id)) }];
    if (it.kind === 'proc') return [{ text: 'Open on the Procedures page', href: href(routeOf('proc', r.id)) }];
    if (it.kind === 'proof') return [{ text: 'Open in Proof Practice', href: href(routeOf('proof', r.id)) }];
    if (it.kind === 'problem') return [{ text: 'Open in the Problem Bank', href: href(`bank-${r.id}`) }];
    return [];
  };
  const contentCtx = { byId: one.byId, uses: one.uses, usedBy: one.usedBy, shown, kindWord, toneOf, hasMoment: (ref) => !!MOMENTS[ref], pathLen: () => 0, crumbs: () => [], where: () => '', links: () => [] };
  const contentEnv = {
    reduced,
    go: (id) => { if (id == null) close(); else if (String(id).startsWith('G:')) { const N = map.node(id); close(); if (N) map.flyNode(N, { fill: 0.9, inset: inset() }); } else overview(); },
    out: () => overview(),
    hop: (dir) => step(dir),
    ladder: (id) => { const it = one.byId.get(`q-${id}`); return it ? ladder(problemRungs(it.row, ctx), { id: `tk-lad-${++ladderSeq}` }).el : null; },
    mountMoment: (host, ref, opts) => import('../motion/index.js').then((m) => m.mountMoment(host, ref, opts)),
    mountMorph: (host, id, opts) => import('../morph/index.js').then((m) => m.mountMorph(host, id, opts)),
  };
  // The item's own content, without its lists of relations: a stop is for reading and doing, the Map is for wandering.
  function descOf(it, { crumbs = [], kicker = '' } = {}) {
    const d = oneContent(it, contentCtx);
    d.crumbs = crumbs;
    if (kicker) d.kicker = `${kicker} · ${d.kicker}`;
    d.where = ''; d.tokens = [];
    d.blocks = d.blocks.filter((b) => b.type !== 'moves' && b.type !== 'links');
    d.blocks.push({ title: '', type: 'links', items: [{ text: 'See it on the Map', href: href(`one-${encodeToken({ open: it.id })}`), title: 'Open this item on the One Map' }, ...ownLinks(it)] });
    return d;
  }
  const tickBox = (it) => {
    const input = h('input', { type: 'checkbox', id: `tk-tick-${++tickSeq}`, 'data-item': it.id });
    input.checked = ticked(it);
    input.addEventListener('change', () => { setTicked(store, it.row, input.checked); ticksChanged(); say(input.checked ? 'Ticked as done.' : 'Tick removed.'); });
    return h('label', { class: 'tk-tick', for: input.id }, input, h('span', null, 'Done'));
  };
  // One item as a view. mode 'bubble' inside the node, 'flow' below the map. Returns { el, start(), destroy() }.
  function itemView(it, { mode, box, crumbs, kicker, why, wide }) {
    const d = descOf(it, { crumbs, kicker });
    const twoCols = d.blocks.length > 1;      // more than the links: the steps of a procedure, traps
    const view = renderContent(d, { ...contentEnv, mode, lazy: true, wide: !!wide && twoCols, box: box ? { w: twoCols ? box.w : Math.min(box.w, 499), h: box.h } : undefined });
    const headEl = view.el.querySelector('.cv-head');
    if (why && headEl) headEl.after(rich(h('p', { class: 'tk-why' }), String(why)));
    let started = false;
    return {
      el: view.el,
      start() { if (started) return; started = true; view.start(); if (it.kind === 'problem') { const m = view.el.querySelector('.cv-main'); if (m) m.append(tickBox(it)); } },
      destroy() { view.destroy(); },
    };
  }
  // The Test 1 side of a pair: the candidates as small buttons, the reason in plain words, and the partner itself.
  function partnerSide(stop, mode) {
    const host = h('div', { class: 'tk-pair-b' });
    let cur = null;
    const pairs = stop.pairs || [];
    if (!pairs.length) { host.append(h('p', { class: 'tk-pair-h' }, 'From Test 1'), h('p', { class: 'tk-muted' }, 'The course data links nothing from Test 1 to this problem. It stands alone.')); return { el: host, start() {}, destroy() {} }; }
    const because = h('p', { class: 'tk-why' });
    const slot = h('div');
    const btns = pairs.map((c, i) => {
      const it = one.byId.get(c.item);
      const b = h('button', { type: 'button', class: 'tk-cand', 'aria-pressed': 'false', title: plainOf(c.because) }, h('small', null, PAIR_WORD[c.kind]), h('span', null, c.kind === 'bridge' ? `${placeName(c.from)}: ${nameOf(it)}` : it.kind === 'problem' ? `${tagOf(it)}: ${nameOf(it)}` : nameOf(it)));
      b.addEventListener('click', () => { state.partner.set(stop.item, i); pick(i, true); });
      return b;
    });
    let live = false;
    const pick = (i, startNow) => {
      const c = pairs[i];
      if (cur) cur.destroy();
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
      rich(because, String(c.because));
      cur = itemView(one.byId.get(c.item), { mode: 'flow', wide: false });
      slot.replaceChildren(cur.el);
      if (startNow || live) cur.start();
    };
    host.append(h('p', { class: 'tk-pair-h' }, 'What it stands on, from Test 1'), h('div', { class: 'tk-cands', role: 'group', 'aria-label': 'Choose what to put beside the problem' }, btns), because, slot);
    pick(Math.min(pairs.length - 1, state.partner.get(stop.item) || 0), false);
    return { el: host, start() { live = true; if (cur) cur.start(); }, destroy() { if (cur) cur.destroy(); } };
  }
  // A stop of the open track, as what the open node holds (mode 'bubble') or as the copy below the map ('flow').
  function stopView(i, mode, box) {
    const tr = track();
    const s = state.stops[i];
    const it = one.byId.get(s.item);
    const crumbs = mode === 'bubble' ? [...(solo(groupOf(tr)) ? [] : [{ id: gid(groupOf(tr)), text: groupOf(tr).title }]), { id: tid(tr), text: plainOf(tr.title) }] : [];
    const kicker = `Stop ${i + 1} of ${state.stops.length}`;
    if (!s.pairs) {
      const v = itemView(it, { mode, box, crumbs, kicker, why: s.why, wide: mode === 'flow' && !matchMedia(PHONE).matches });
      return { el: v.el, tokens: [], start: v.start, land() {}, destroy: v.destroy };
    }
    const wide = mode === 'bubble' ? !!box && box.w >= 720 : !matchMedia(PHONE).matches;
    const a = itemView(it, { mode, box: box ? { w: Math.min(499, wide ? box.w / 2 : box.w), h: box.h } : undefined, crumbs, kicker, wide: false });
    const b = partnerSide(s, mode);
    const elp = h('div', { class: `tk-pair${wide ? ' is-wide' : ''}` }, a.el, b.el);
    return { el: elp, tokens: [], start() { a.start(); b.start(); }, land() {}, destroy() { a.destroy(); b.destroy(); elp.remove(); } };
  }

  // ---- the stop list: in the open track's node, and again below the map
  function stopList(tr, stops, current, pick) {
    const out = [];
    let ol = null;
    stops.forEach((s, i) => {
      const it = one.byId.get(s.item);
      if (s.part || !ol) { if (s.part) out.push(h('p', { class: 'tk-part' }, s.part)); ol = h('ol', { class: 'tk-stops' }); out.push(ol); }
      const partner = s.pairs && s.pairs.length ? one.byId.get(s.pairs[Math.min(s.pairs.length - 1, state.partner.get(s.item) || 0)].item) : null;
      const sub = s.pairs ? (partner ? `${tagOf(it)} · beside ${nameOf(partner)}` : `${tagOf(it)} · alone`) : tagOf(it);
      const b = h('button', { type: 'button', class: 'tk-stopbtn', 'aria-current': i === current ? 'step' : null, 'data-stop': String(i + 1) }, h('b', null, String(i + 1)), h('span', null, nameOf(it)), ticked(it) ? h('em', { title: 'Ticked as done', 'aria-label': 'done' }, '✓') : null, h('small', null, sub));
      b.addEventListener('click', () => pick(i));
      ol.append(h('li', null, b));
    });
    return out;
  }
  const meterOf = (stops) => { const p = progressOf(one, stops, ticked); return { text: `${count(stops.length, 'stop')}${p.of ? ` · ${p.done} of ${count(p.of, 'problem')} done` : ''}`, pct: p.of ? Math.round((100 * p.done) / p.of) : 0, any: p.of > 0 }; };

  // What an open track holds before it is played: what it is, the order control (the final), Start, the stops.
  let ovSync = null;      // brings the open overview up to date (an order was chosen, a tick changed)
  function overviewView(tr) {
    const g = groupOf(tr);
    const mine = state.open === tr.id;
    const order = mine ? state.order : orderFor(tr, '');
    const crumbs = h('nav', { class: 'tk-crumbs', 'aria-label': 'Where you are' });
    const allB = h('button', { type: 'button', class: 'tk-crumb' }, 'All');
    const gB = h('button', { type: 'button', class: 'tk-crumb' }, g.title);
    allB.addEventListener('click', () => close());
    gB.addEventListener('click', () => contentEnv.go(gid(g)));
    crumbs.append(allB);
    if (!solo(g)) crumbs.append(h('span', { 'aria-hidden': 'true' }, '›'), gB);
    const x = h('button', { type: 'button', class: 'tk-x', 'aria-label': 'Step back out', title: 'Step back out (Esc)' }, '×');
    x.addEventListener('click', () => close());
    const head = h('header', { class: 'tk-head' }, h('div', null, h('p', { class: 'tk-kicker' }, `${solo(g) ? 'Track' : g.title}${tr.minutes ? ` · about ${tr.minutes} minutes` : ''}`), h('h3', { class: 'tk-title' }, plainOf(tr.title))), x);
    const meter = h('p', { class: 'tk-meter' }, h('i', { 'aria-hidden': 'true' }), h('span', null, ''));
    const orderSay = h('p', { class: 'tk-muted' });
    const start = h('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'start' }, 'Start');
    const resume = h('button', { type: 'button', class: 'btn', 'data-act': 'resume', hidden: true }, '');
    const list = h('div', { class: 'tk-list' });
    const box = h('article', { class: 'tk-box', style: `--tone:${g.tone}`, tabindex: '-1', 'aria-label': plainOf(tr.title) }, crumbs, head, rich(h('p', null), String(tr.blurb || '')));
    let slider = null;
    if (tr.orders && tr.orders.length > 1) {
      const stops = tr.orders.map((id) => { const o = ORDERS.find((q) => q.id === id); return { id, label: tr.orders.length < ORDERS.length && id !== 'new' ? 'Course order' : o.label }; });
      slider = textSlider({ stops, value: order, label: 'The order of the final', onChange: (id) => setOrder(tr, id) });
      box.append(h('p', { class: 'tk-slider-name', 'aria-hidden': 'true' }, 'Order'), slider.el, orderSay);
    }
    box.append(meter, h('div', { class: 'tk-go' }, start, resume));
    if (tr.links && tr.links.length) box.append(h('div', { class: 'tk-links' }, tr.links.map((l) => h('a', { class: 'tk-link', href: href(l.route) }, l.text))));
    box.append(list);
    const sync = () => {
      const ord = state.open === tr.id ? state.order : order;
      const stops = state.open === tr.id ? state.stops : stopsFor(tr, ord);
      const m = meterOf(stops);
      meter.lastChild.textContent = m.text;
      meter.firstChild.style.display = m.any ? '' : 'none';
      meter.style.setProperty('--p', `${m.pct}%`);
      if (slider) { slider.set(ord); const o = ORDERS.find((q) => q.id === ord); orderSay.textContent = stops.length ? o.say : 'Every review problem is ticked. Nothing is left in this order.'; }
      start.disabled = !stops.length;
      const was = Number(readMap(AT_KEY)[`${tr.id}${ord ? `~${ord}` : ''}`]) || 0;
      resume.hidden = !(was > 1 && was <= stops.length);
      resume.textContent = `Go on at stop ${was}`;
      resume.onclick = () => play(tr.id, was - 1);
      list.replaceChildren(...stopList(tr, stops, -1, (i) => play(tr.id, i)));
    };
    start.addEventListener('click', () => play(tr.id, 0));
    sync();
    if (mine) ovSync = sync;
    return { el: box, tokens: [], start() {}, land() {}, destroy() { if (ovSync === sync) ovSync = null; box.remove(); } };
  }

  // ---- the map
  let controls = null;
  const baseInset = () => (isPhone() ? { l: 2, t: 56, r: 2, b: 6 } : controls ? controls.inset() : { l: 58, t: 0, r: 0, b: 0 });
  const inset = () => { const c = baseInset(); return state.play ? { ...c, b: c.b + 58 } : c; };
  const map = createMap({
    frame, root: { t: 'root' }, eager: 2,
    id: (d) => (d.t === 'root' ? 'root' : d.t === 'group' ? gid(d.g) : tid(d.tr)),
    kids: (d) => (d.t === 'root' ? groups.map((g) => (solo(g) ? { t: 'track', tr: g.tracks[0], g } : { t: 'group', g })) : d.t === 'group' ? d.g.tracks.map((tr) => ({ t: 'track', tr, g: d.g })) : []),
    edges: [], kinds: {},
    face: faceOf, faceR: (N) => (N.depth === 1 ? 150 : 58), briefAt: (N) => (N.depth === 1 ? 36 : 30),
    pill: (N) => (N.depth === 1 && N.data.t === 'group' ? N.data.g.title : ''),
    tone: (N) => `--tone:${N.data.g.tone}`,
    arrange: (N) => { if (N.depth) return packOf(N.data.g); const t = topPack(); return { pts: t.pts, R: t.R }; },
    // The whole map, as the circle to fit: the packing's own box, so a tall frame is filled top to bottom.
    home: () => { const t = topPack(); const f = freeBox(); const s = 1000 / t.R; const m = Math.min(f.w, f.h); return { x: 1000, y: 1000, z: 0, r: s * Math.max((t.hw * m) / f.w, (t.hh * m) / f.h) }; },
    openAt: () => 40,
    draggable: (N) => N.depth >= 1,
    reduced, inset, maxK: 30,
    content: (N, box) => {
      if (N.data.t !== 'track') return null;
      if (state.open === N.data.tr.id && state.play) return stopView(state.play.i, 'bubble', box);
      return overviewView(N.data.tr);
    },
    onNav: (N, how) => {
      if (how === 'out') { if (state.play) overview(); else close(); return; }
      if (state.play) { step(how === 'next' ? 1 : -1); return; }
      if (N && N.data.t === 'track') open(N.data.tr.id); else close();
    },
    onTap: (N) => tapNode(N),
    onShown: (depth) => { if (controls) controls.shown(depth); },
    onDrop: () => { if (controls) controls.tidy(); },
  });
  controls = mapControls(map, { levels: ['Groups', 'Tracks'], reduced, say, id: 'tracks', d3: false, loose: false, onAll: () => { close(); map.fitAll({ inset: inset(), animate: true }); } });
  wrapEl.append(controls.el);

  function tapNode(N) {
    if (N.data.t === 'track') { if (state.open === N.data.tr.id && !state.play) close(); else open(N.data.tr.id); return; }
    if (state.open) close();
    map.flyNode(N, { fill: 0.9, inset: inset() });
    say(`${N.data.g.title}: ${count(N.data.g.tracks.length, 'track')}.`);
  }
  // The open node shows something else now: build its content again, in the same place.
  function reshow(animate = true) {
    const tr = track();
    const N = tr ? map.node(tid(tr)) || null : null;
    map.forget();
    if (N && map.expanded() === N) map.resize(); else map.expand(N, { animate: animate && !reduced() });
  }
  function paintPlay() {
    playBar.hidden = !state.play;
    if (!state.play) return;
    playLabel.textContent = `${state.play.i + 1} of ${state.stops.length}`;
    prevBtn.disabled = state.play.i <= 0;
    nextBtn.disabled = state.play.i >= state.stops.length - 1;
  }
  let underViews = [];
  function paintUnder() {
    for (const v of underViews) v.destroy();
    underViews = [];
    const tr = track();
    under.hidden = !tr;
    under.replaceChildren();
    if (!tr) return;
    const m = meterOf(state.stops);
    const o = tr.orders ? ORDERS.find((q) => q.id === state.order) : null;
    under.append(h('h2', null, plainOf(tr.title)), rich(h('p', null), String(tr.blurb || '')), h('p', { class: 'tk-muted' }, `${o && tr.orders.length === ORDERS.length ? `${o.label}. ` : ''}${m.text}.`));
    if (state.play) {
      const v = stopView(state.play.i, 'flow', null);
      underViews.push(v);
      under.append(h('h3', null, `Stop ${state.play.i + 1}, again`), v.el);
      v.start();
    }
    const back = h('button', { type: 'button', class: 'btn' }, 'Back to the map ↑');
    back.addEventListener('click', () => { wrapEl.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); try { frame.focus({ preventScroll: true }); } catch { /* nothing to focus */ } });
    under.append(h('h3', null, 'Every stop'), ...stopList(tr, state.stops, state.play ? state.play.i : -1, (i) => { play(tr.id, i); wrapEl.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); }), h('p', null, back));
  }
  function ticksChanged() {
    for (const paint of faces.values()) paint();
    for (const tr of groups.flatMap((g) => g.tracks)) map.touch(tid(tr));
    if (ovSync) ovSync();
    // The list below the map is rebuilt, but not the open stop's copy: the reader may be in the middle of it.
    for (const b of under.querySelectorAll('.tk-stopbtn')) {
      const s = state.stops[Number(b.dataset.stop) - 1];
      const done = s && ticked(one.byId.get(s.item));
      const mark = b.querySelector('em');
      if (done && !mark) b.querySelector('span').after(h('em', { title: 'Ticked as done', 'aria-label': 'done' }, '✓')); else if (!done && mark) mark.remove();
    }
    for (const box of root.querySelectorAll('.tk-tick input')) box.checked = ticked(one.byId.get(box.dataset.item));
  }

  function open(id, { animate = true } = {}) {
    const tr = trackById(groups, id);
    if (!tr) return;
    state.open = tr.id; state.play = null;
    state.order = orderFor(tr, '');
    state.stops = stopsFor(tr, state.order);
    reshow(animate);
    paintPlay(); paintUnder(); setRoute();
    say(`${plainOf(tr.title)}: ${meterOf(state.stops).text}. Its stops are in the map and below it.`);
  }
  // Back from a stop to the track itself.
  function overview() {
    if (!state.open) return;
    if (!state.play) { close(); return; }
    state.play = null;
    state.stops = stopsFor(track(), state.order);
    reshow();
    paintPlay(); paintUnder(); setRoute();
    say(`${plainOf(track().title)}. Its stops are in the map and below it.`);
  }
  function setOrder(tr, id) {
    if (state.open !== tr.id || !tr.orders.includes(id) || id === state.order) return;
    state.order = id;
    state.stops = stopsFor(tr, id);
    try { store.set(ORDER_KEY, { ...readMap(ORDER_KEY), [tr.id]: id }, { persist: true }); } catch { /* memory only */ }
    if (ovSync) ovSync();
    paintUnder(); setRoute();
    const o = ORDERS.find((q) => q.id === id);
    say(`${o.label}. ${o.say} ${count(state.stops.length, 'stop')}.`);
  }
  function play(id, i) {
    const tr = trackById(groups, id);
    if (!tr) return;
    if (state.open !== tr.id) { state.open = tr.id; state.order = orderFor(tr, ''); state.stops = stopsFor(tr, state.order); }
    if (!state.stops.length) return;
    state.play = { i: Math.max(0, Math.min(state.stops.length - 1, i)) };
    try { store.set(AT_KEY, { ...readMap(AT_KEY), [atKey()]: state.play.i + 1 }, { persist: true }); } catch { /* memory only */ }
    reshow();
    paintPlay(); paintUnder(); setRoute();
    const s = state.stops[state.play.i];
    const it = one.byId.get(s.item);
    say(`Stop ${state.play.i + 1} of ${state.stops.length}: ${kindWord(it)}, ${nameOf(it)}.${s.pairs ? ` ${s.pairs.length ? 'Its Test 1 partner is beside it.' : 'It stands alone.'}` : ''}`);
  }
  function step(d) {
    if (!state.play) return;
    const i = state.play.i + d;
    if (i < 0 || i >= state.stops.length) { say(i < 0 ? 'This is the first stop.' : 'This is the last stop.'); return; }
    play(state.open, i);
  }
  function close() {
    if (!state.open) return;
    const N = map.node(tid(track()));
    state.open = null; state.play = null; state.stops = []; state.order = '';
    map.forget();
    map.expand(null);
    paintPlay(); paintUnder(); setRoute();
    try { if (N && N.face && N.face.parentNode) N.face.focus({ preventScroll: true }); else frame.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  }

  // The arrow keys step along while a track plays, wherever the keyboard is, unless a control of its own has them.
  on(window, 'keydown', (e) => {
    if (!state.play || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest('input, textarea, select, [role="slider"], .mo, .mom')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    step(e.key === 'ArrowRight' ? 1 : -1);
  }, true);
  on(frame, 'keydown', (e) => {
    if (e.target !== frame) return;
    if (e.key === '+' || e.key === '=') map.vp.zoomBy(1.35);
    else if (e.key === '-' || e.key === '_') map.vp.zoomBy(1 / 1.35);
    else if (e.key === '0') { close(); map.fitAll({ inset: inset(), animate: true }); }
    else if (e.key.startsWith('Arrow') && !state.open) map.vp.panBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
    else return;
    e.preventDefault();
  });
  let lastSize = `${frame.clientWidth}x${frame.clientHeight}`;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const key = `${frame.clientWidth}x${frame.clientHeight}`;
    if (key === lastSize || dead) return;
    lastSize = key;
    const was = top;
    if (repack() !== was) map.relayout();
    map.resize();
    if (!state.open) map.fitAll({ inset: inset(), animate: false });
  }) : null;
  if (ro) ro.observe(frame);
  cleanupMap = () => { if (ro) ro.disconnect(); for (const v of underViews) v.destroy(); controls.destroy(); map.destroy(); };

  map.fitAll({ inset: inset(), animate: false });
  if (state.open) reshow(false);
  paintPlay(); paintUnder(); setRoute();
  return unmount;
}
