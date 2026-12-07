// js/map/through.js — fly through: one map hands the reader to another.
//
// The three maps (Algebra Map, mind map, Wider Map) are three pictures, each with its own coordinates. They are not one
// world space yet. This module joins them with a camera move instead: the map you leave dives into the thing you were
// reading, the route changes, and the map you reach starts close in and rises out to where its route puts it.
//
//   throughLinks(el, map, { frame, from, reduced })   watch el for clicks on links to another map. `from()` gives the
//       engine node to dive into (or null: no dive, the link works as a plain link). Returns an off() function.
//   arrive(map, { reduced })                          call once when a map is built. If the reader just flew out of
//       another map it plays the rise and returns true.
//   isMapRoute(hash) -> 'algebra' | 'mindmap' | 'frontier' | null     which map a link goes to (pure).
//   stamp() / fresh(now)                              the hand-over note (pure apart from sessionStorage).

const KEY = 'mv:map-through';
const DIVE_MS = 300;
const RISE_MS = 560;
const SHOW_MS = 180;      // the picture is back at full strength well before the rise ends
const STILL = 3;          // frames the pose must hold still before the rise starts
const WINDOW_MS = 4000;

export function isMapRoute(hash) {
  const m = /^#?[^/]*\/(algebra|mindmap|frontier)(?:[-.].*)?$/.exec(String(hash || ''));
  return m ? m[1] : null;
}

const store = () => { try { return globalThis.sessionStorage || null; } catch { return null; } };
export function stamp(now = Date.now()) { const s = store(); if (s) { try { s.setItem(KEY, String(now)); } catch { /* full or blocked */ } } }
export function fresh(now = Date.now()) {
  const s = store();
  if (!s) return false;
  let t = 0;
  try { t = Number(s.getItem(KEY)) || 0; s.removeItem(KEY); } catch { return false; }
  return t > 0 && now - t >= 0 && now - t < WINDOW_MS;
}

export function throughLinks(el, map, { frame, from, here, reduced = () => false } = {}) {
  let timer = 0;
  const onClick = (ev) => {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a || !el.contains(a)) return;
    const to = a.getAttribute('href');
    const kind = isMapRoute(to);
    if (!kind || kind === here) return;
    stamp();
    if (reduced()) return;                       // the link works as a link; the next map still knows where you came from
    const N = from ? from() : null;
    if (!N) return;
    ev.preventDefault();
    const c = map.circleOf(N);
    const p = map.pose();
    const size = map.frameSize ? map.frameSize() : null;
    const k = size ? Math.max(p.k * 1.5, (0.9 * Math.min(size.w, size.h)) / Math.max(1e-6, c.r)) : p.k * 5;
    map.setPose({ x: c.x, y: c.y, k }, { animate: true, ms: DIVE_MS });
    if (frame) { frame.style.transition = `opacity ${DIVE_MS}ms ease-in`; frame.style.opacity = '0.3'; }
    clearTimeout(timer);
    timer = setTimeout(() => {
      stamp();
      try { location.hash = to; } catch { /* no location */ }
      if (frame) { frame.style.transition = ''; frame.style.opacity = ''; }
    }, DIVE_MS);
  };
  el.addEventListener('click', onClick);
  return () => { clearTimeout(timer); el.removeEventListener('click', onClick); };
}

export function arrive(map, { reduced = () => false, frame = null } = {}) {
  if (!fresh() || reduced()) return false;
  const raf = globalThis.requestAnimationFrame || ((f) => setTimeout(f, 16));
  if (frame) frame.style.opacity = '0';
  // Wait until the station has put the camera where its route says (the pose holds still for a few frames), then
  // start close in and rise to that place. The picture stays hidden while it settles: a few frames, no more.
  // If the station is already flying the camera somewhere (it opened on a form, say), that flight is the arrival:
  // show the picture at once and leave the camera alone.
  let last = '', still = 0, moving = 0, n = 0;
  const show = () => { if (frame) { frame.style.transition = `opacity ${SHOW_MS}ms ease-out`; frame.style.opacity = ''; setTimeout(() => { frame.style.transition = ''; }, SHOW_MS + 40); } };
  const step = () => {
    const p = map.pose();
    const key = `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.k.toFixed(4)}`;
    still = key === last ? still + 1 : 0;
    moving = last && key !== last ? moving + 1 : 0;
    last = key;
    if (moving >= 3) { show(); return; }
    if (still < STILL && ++n < 45) { raf(step); return; }
    map.setPose({ x: p.x, y: p.y, k: p.k * 3.2 });
    if (frame) { frame.style.transition = `opacity ${SHOW_MS}ms ease-out`; frame.style.opacity = ''; setTimeout(() => { frame.style.transition = ''; }, SHOW_MS + 40); }
    raf(() => map.setPose(p, { animate: true, ms: RISE_MS }));
  };
  raf(step);
  return true;
}
