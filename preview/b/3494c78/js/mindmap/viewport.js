// js/mindmap/viewport.js — pan and zoom for one SVG layer: drag, wheel, pinch, buttons, animated "fly to".
// Owner: UI-C (mind-map). No dependencies.
//
//   const vp = createViewport(svg, layer, { reduced: () => boolean, onChange(view), onTap(target, event) })
//   vp.setContent(width, height)            the size of the drawing in its own units
//   vp.get() -> { k, x, y }                 screen = k * world + (x, y)
//   vp.set({ k, x, y }, { animate })
//   vp.zoomBy(factor, [px, py])             about a screen point (default: the centre of the visible part)
//   vp.fit(rect, { inset, pad, maxK, minK, animate, align })   rect = { x, y, w, h } in world units
//   vp.centerOn(wx, wy, { k, inset, animate })
//   vp.reveal(rect, { inset, pad })         pan the least needed to bring a world rect into view
//   vp.panBy(dx, dy)                        screen pixels
//   vp.size() -> { w, h }
//   vp.rescale(f, [px, py])                 the drawing grew by f about its origin: keep the point under (px, py) still,
//                                           in the view and in any flight in progress (no clamping)
//   vp.setMaxK(k)                           change the deepest zoom allowed
//   vp.setSlack(px)                         let the drawing slide this much further out of the frame (a map turned in
//                                           3D is not where the flat limits think it is)
//   vp.destroy()
// Options (all optional; the mind map uses none of the last three):
//   onGrab(target, event) -> { move(dx, dy), end() } | null: when it returns a handle, a one-finger drag moves that
//       thing instead of the map. dx and dy are screen pixels since the press.
//   onWheel(event) -> true when the caller has used the wheel itself (a map turned in 3D spins on a sideways scroll)
//   maxK   the deepest zoom (default 2.2)
//   deep   true for a map that zooms over many orders of magnitude: a flight then slides its far end in at a steady
//          pace instead of sweeping across the world, takes longer the further it zooms, and the wheel zooms faster
// `layer` may be null: then nothing is transformed here and the caller draws from onChange(view) itself.
//
// One transform attribute per frame (requestAnimationFrame), so dragging stays smooth with a few hundred elements.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const NO_INSET = Object.freeze({ l: 0, t: 0, r: 0, b: 0 });

export function createViewport(svg, layer, { reduced = () => false, onChange = () => {}, onTap = () => {}, onGrab = null, onWheel = null, maxK: maxK0 = 2.2, deep = false } = {}) {
  let maxK = maxK0;
  const view = { k: 1, x: 0, y: 0 };
  const content = { w: 1, h: 1 };
  let minK = 0.2;
  let slack = 0;
  let raf = 0;
  let anim = 0;
  let flight = null;
  let dead = false;

  const size = () => ({ w: svg.clientWidth || 1, h: svg.clientHeight || 1 });
  const limit = (v) => {
    const s = size();
    const keep = Math.min(120, s.w * 0.4, s.h * 0.4) - slack;       // never let the whole drawing leave the frame
    v.k = clamp(v.k, minK, maxK);
    v.x = clamp(v.x, keep - content.w * v.k, s.w - keep);
    v.y = clamp(v.y, keep - content.h * v.k, s.h - keep);
    return v;
  };
  const paint = () => {
    raf = 0;
    if (dead) return;
    if (layer) layer.setAttribute('transform', `translate(${view.x.toFixed(2)} ${view.y.toFixed(2)}) scale(${view.k.toFixed(4)})`);
    onChange({ ...view });
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const stopAnim = () => { if (anim) cancelAnimationFrame(anim); anim = 0; flight = null; };

  function set(next, { animate = false, ms = 420 } = {}) {
    const to = limit({ k: next.k ?? view.k, x: next.x ?? view.x, y: next.y ?? view.y });
    stopAnim();
    if (!animate || reduced()) { Object.assign(view, to); schedule(); return; }
    const from = { ...view };
    flight = { from, to };
    const t0 = performance.now();
    const ratio = to.k / from.k;
    const far = deep && (ratio > 3 || ratio < 1 / 3);
    if (deep) ms = Math.min(1500, ms + 150 * Math.abs(Math.log2(ratio)));
    const step = (now) => {
      const t = clamp((now - t0) / ms, 0, 1);
      const e = ease(t);
      // Interpolate the zoom geometrically and the screen position of the world centre linearly: no swooping.
      const k = from.k * Math.pow(to.k / from.k, e);
      const s = size();
      const cFrom = { x: (s.w / 2 - from.x) / from.k, y: (s.h / 2 - from.y) / from.k };
      const cTo = { x: (s.w / 2 - to.x) / to.k, y: (s.h / 2 - to.y) / to.k };
      // A deep flight: the end that is zoomed in further crosses the screen at a steady pace.
      const g = !far ? e : ratio > 1 ? 1 - (from.k * (1 - e)) / k : (to.k * e) / k;
      const cx = cFrom.x + (cTo.x - cFrom.x) * g;
      const cy = cFrom.y + (cTo.y - cFrom.y) * g;
      view.k = k;
      view.x = s.w / 2 - cx * k;
      view.y = s.h / 2 - cy * k;
      schedule();
      anim = t < 1 ? requestAnimationFrame(step) : 0;
      if (t >= 1) { Object.assign(view, to); flight = null; }
    };
    anim = requestAnimationFrame(step);
  }

  function zoomBy(factor, px, py) {
    const s = size();
    const cx = px ?? s.w / 2;
    const cy = py ?? s.h / 2;
    const k = clamp(view.k * factor, minK, maxK);
    const f = k / view.k;
    return { k, x: cx - (cx - view.x) * f, y: cy - (cy - view.y) * f };
  }

  function fit(rect, { inset = NO_INSET, pad = 24, maxK: cap = 1, minK: floor = 0, animate = false, align = 'center' } = {}) {
    const s = size();
    const w = Math.max(40, s.w - inset.l - inset.r - 2 * pad);
    const hh = Math.max(40, s.h - inset.t - inset.b - 2 * pad);
    let k = Math.min(w / rect.w, hh / rect.h, cap);
    k = clamp(Math.max(k, floor), minK, maxK);
    const x = inset.l + pad + (w - rect.w * k) / 2 - rect.x * k;
    let y = inset.t + pad + (hh - rect.h * k) / 2 - rect.y * k;
    if (rect.h * k > hh) y = align === 'bottom' ? inset.t + pad + hh - (rect.y + rect.h) * k : align === 'top' ? inset.t + pad - rect.y * k : y;
    set({ k, x, y }, { animate });
  }

  function centerOn(wx, wy, { k = view.k, inset = NO_INSET, animate = false } = {}) {
    const s = size();
    const kk = clamp(k, minK, maxK);
    const cx = inset.l + (s.w - inset.l - inset.r) / 2;
    const cy = inset.t + (s.h - inset.t - inset.b) / 2;
    set({ k: kk, x: cx - wx * kk, y: cy - wy * kk }, { animate });
  }

  function reveal(rect, { inset = NO_INSET, pad = 16, animate = false } = {}) {
    const s = size();
    const l = rect.x * view.k + view.x;
    const t = rect.y * view.k + view.y;
    const r = l + rect.w * view.k;
    const b = t + rect.h * view.k;
    let dx = 0;
    let dy = 0;
    if (l < inset.l + pad) dx = inset.l + pad - l; else if (r > s.w - inset.r - pad) dx = s.w - inset.r - pad - r;
    if (t < inset.t + pad) dy = inset.t + pad - t; else if (b > s.h - inset.b - pad) dy = s.h - inset.b - pad - b;
    if (dx || dy) set({ x: view.x + dx, y: view.y + dy }, { animate });
    return !!(dx || dy);
  }

  // ---- pointers: one finger or the mouse pans, two fingers pinch
  const pts = new Map();
  let tap = null;
  let pinch = null;
  // Where the picture sits on the page. Asking the browser forces a layout, so one answer serves a whole gesture:
  // it is asked again on a new press, after a pause, and after the page scrolls or resizes.
  let box = null;
  let boxAt = 0;
  const dropBox = () => { box = null; };
  const win = typeof window !== 'undefined' && window.addEventListener ? window : null;
  if (win) { win.addEventListener('scroll', dropBox, { passive: true, capture: true }); win.addEventListener('resize', dropBox, { passive: true }); }
  const local = (e, fresh = false) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (fresh || !box || now - boxAt > 400) box = svg.getBoundingClientRect();
    boxAt = now;
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const startPinch = () => {
    const [a, b] = [...pts.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, view: { ...view } };
  };
  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopAnim();
    const p = local(e, true);
    pts.set(e.pointerId, p);
    try { svg.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    if (pts.size === 1) tap = { id: e.pointerId, x: p.x, y: p.y, target: e.target, moved: false, t: performance.now(), grab: onGrab ? onGrab(e.target, e) || null : null };
    else { if (tap && tap.grab && tap.moved) tap.grab.end(); tap = null; if (pts.size === 2) startPinch(); }
  };
  const move = (e) => {
    const prev = pts.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    pts.set(e.pointerId, p);
    if (pts.size === 1) {
      if (tap && !tap.moved && Math.hypot(p.x - tap.x, p.y - tap.y) > 6) { tap.moved = true; svg.classList.add('is-dragging'); }
      if (tap && tap.moved && tap.grab) tap.grab.move(p.x - tap.x, p.y - tap.y);
      else if (!tap || tap.moved) { Object.assign(view, limit({ k: view.k, x: view.x + p.x - prev.x, y: view.y + p.y - prev.y })); schedule(); }
    } else if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const k = clamp(pinch.view.k * (d / pinch.d), minK, maxK);
      const f = k / pinch.view.k;
      Object.assign(view, limit({ k, x: mx - (pinch.mx - pinch.view.x) * f, y: my - (pinch.my - pinch.view.y) * f }));
      schedule();
    }
  };
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    try { svg.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (pts.size < 2) pinch = null;
    if (pts.size === 0) {
      svg.classList.remove('is-dragging');
      const t = tap;
      tap = null;
      if (t && t.moved && t.grab) t.grab.end();
      else if (t && !t.moved && e.type === 'pointerup') onTap(t.target, e);
    }
  };
  const wheel = (e) => {
    e.preventDefault();
    if (onWheel && onWheel(e)) return;
    stopAnim();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    const dy = clamp(e.deltaY * unit, -240, 240);
    const p = local(e);
    Object.assign(view, limit(zoomBy(Math.exp(-dy * (e.ctrlKey ? 0.01 : deep ? 0.003 : 0.0018)), p.x, p.y)));
    schedule();
  };
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('wheel', wheel, { passive: false });

  return {
    get: () => ({ ...view }),
    set,
    size,
    setContent(w, h) {
      content.w = w;
      content.h = h;
      const s = size();
      minK = Math.min(0.5, Math.min(s.w / w, s.h / h) * 0.85);
    },
    zoomBy(factor, px, py) { set(zoomBy(factor, px, py), { animate: true, ms: 180 }); },
    fit, centerOn, reveal,
    panBy(dx, dy) { set({ x: view.x + dx, y: view.y + dy }); },
    rescale(f, px, py) {
      const s = size();
      const cx = px ?? s.w / 2;
      const cy = py ?? s.h / 2;
      const move = (v) => { v.x = cx - (cx - v.x) * f; v.y = cy - (cy - v.y) * f; };
      move(view);
      if (flight) { move(flight.from); move(flight.to); }
      schedule();
    },
    setMaxK(k) { maxK = k; },
    setSlack(px) { slack = Math.max(0, px || 0); },
    destroy() {
      dead = true;
      stopAnim();
      if (raf) cancelAnimationFrame(raf);
      svg.removeEventListener('pointerdown', down);
      svg.removeEventListener('pointermove', move);
      svg.removeEventListener('pointerup', up);
      svg.removeEventListener('pointercancel', up);
      svg.removeEventListener('wheel', wheel);
      if (win) { win.removeEventListener('scroll', dropBox, { capture: true }); win.removeEventListener('resize', dropBox); }
    },
  };
}
