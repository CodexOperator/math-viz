// js/core/rangefill.js — the filled part of a slider's track (critic r2, N12). The custom track in components.css
// reads --fill (0 to 1) from the input; this keeps it in step with the value, also when a station sets .value itself.
// Owner: UI agent. Browser only.

export function fillOf(input) {
  const min = Number(input.min === '' ? 0 : input.min);
  const max = Number(input.max === '' ? 100 : input.max);
  const v = Number(input.value);
  if (!(max > min) || !Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, (v - min) / (max - min)));
}

export function watchRangeFill(root) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  let raf = 0;
  const sync = () => {
    raf = 0;
    for (const input of root.querySelectorAll('input[type="range"]')) {
      const f = fillOf(input).toFixed(4);
      if (input.dataset.fill !== f) { input.dataset.fill = f; input.style.setProperty('--fill', f); }
    }
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(sync); };
  const mo = new MutationObserver(later);
  mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['min', 'max', 'value', 'aria-pressed'] });
  const events = ['input', 'change', 'click', 'keyup', 'pointerup'];
  for (const ev of events) root.addEventListener(ev, later, { capture: true, passive: true });
  // A value set from an animation clock fires nothing: look again a few times a second while the page is visible.
  // The look itself asks for no animation frame: `inputs` is a live list, and a frame is requested only when some
  // slider's value has in fact moved away from its painted fill. (The header's volume slider is always in the page,
  // so asking for a frame on every look kept every page producing frames, 2.5 a second, for the whole visit.)
  const inputs = root.getElementsByTagName('input');
  const stale = () => {
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];
      if (input.type === 'range' && input.dataset.fill !== fillOf(input).toFixed(4)) return true;
    }
    return false;
  };
  const tick = setInterval(() => { if (!document.hidden && !raf && stale()) later(); }, 400);
  later();
  return () => {
    mo.disconnect();
    for (const ev of events) root.removeEventListener(ev, later, true);
    clearInterval(tick);
    if (raf) cancelAnimationFrame(raf);
  };
}
