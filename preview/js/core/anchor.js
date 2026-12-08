// js/core/anchor.js — what the reader was looking at, and the phone header that makes room for it.
// captureAnchor / restoreAnchor: the focus switch re-renders the same station with other content, so a pixel offset
// lands on the wrong thing (critic r2, N4). We remember the element under the header (by id, with its ancestors as
// fall-backs) and put it back at the same height once the new page has it. watchCompactHeader: on phones the header
// slides up to its switch row when you scroll down and comes back when you scroll up (critic r2, N6).
// Owner: UI agent. Browser only.

const SKIP = 'a, button, input, select, textarea, label, output, option, summary, svg *, .katex *, [hidden], [aria-hidden="true"]';

function headerBottom() {
  try {
    const hd = document.getElementById('site-header');
    return hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
  } catch { return 0; }
}

// The element and its ancestors that have ids, nearest first, each with where the header edge cut it.
function idChain(node, root, top0) {
  const chain = [];
  for (let n = node; n && n !== root; n = n.parentElement) {
    if (!n.id || /^station-/.test(n.id)) continue;
    const r = n.getBoundingClientRect();
    chain.push({ id: n.id, y: r.top, frac: r.top < top0 - 2 && r.height > 0 ? (top0 - r.top) / r.height : null });
  }
  return chain;
}

// -> { chain: [{ id, y: viewport top, frac: how far down it the header edge was, or null when it started below the edge }] } | null
export function captureAnchor(root) {
  if (!root) return null;
  try {
    const top0 = headerBottom();
    const limit = top0 + (window.innerHeight - top0) * 0.6;
    let first = null;
    let span = null;
    for (const n of root.querySelectorAll('[id]')) {
      if (n.matches(SKIP)) continue;
      const r = n.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.bottom <= top0) continue;
      if (r.top >= top0 - 2) {
        if (r.top < limit) first = n;
        if (first || r.top > window.innerHeight) break;
        continue;
      }
      span = n;                                // starts above the header edge and reaches below it: the deepest one wins
    }
    const pick = first || span;
    if (!pick) return null;
    const chain = idChain(pick, root, top0);
    return chain.length ? { chain } : null;
  } catch { return null; }
}

// Put the anchor back. Lazy pages build their parts late, so we look again for a second and a half, and stop at once
// when the reader touches the page. Returns a stop function.
export function restoreAnchor(root, anchor) {
  if (!root || !anchor || !anchor.chain || !anchor.chain.length) return () => {};
  let alive = true;
  const timers = [];
  const stop = () => {
    if (!alive) return;
    alive = false;
    for (const t of timers) clearTimeout(t);
    for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.removeEventListener(ev, stop, true);
  };
  const visible = (n) => { if (!n || !root.contains(n)) return null; const r = n.getBoundingClientRect(); return r.width || r.height ? r : null; };
  const place = () => {
    if (!alive) return;
    try {
      // The nearest link of the chain that the new page has. The item itself goes back to the pixel; an ancestor (the item
      // is not in this focus, or its section is still closed) is cut by the header at the same fraction as before.
      for (const a of anchor.chain) {
        const r = visible(document.getElementById(a.id));
        if (!r) continue;
        const top0 = headerBottom();
        const want = a.frac == null ? a.y : top0 - Math.min(a.frac, 0.98) * r.height;
        const dy = r.top - want;
        if (Math.abs(dy) > 1) window.scrollTo({ top: Math.max(0, (window.scrollY || 0) + dy), behavior: 'instant' });
        return;
      }
    } catch { /* leave the page where it is */ }
  };
  for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(ev, stop, { capture: true, passive: true });
  place();
  requestAnimationFrame(() => { place(); requestAnimationFrame(place); });
  for (const ms of [120, 300, 600, 1000, 1500]) timers.push(setTimeout(place, ms));
  timers.push(setTimeout(stop, 1600));
  return stop;
}

// Back and Forward: the same page comes back, so the pixel offset is the right thing to restore. The page may still be
// growing (lazy panels, maths), so we place it again for a second and a half and stop when the reader touches the page.
export function restoreScrollY(y) {
  if (!(y > 0)) return () => {};
  let alive = true;
  const timers = [];
  const stop = () => {
    if (!alive) return;
    alive = false;
    for (const t of timers) clearTimeout(t);
    for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.removeEventListener(ev, stop, true);
  };
  const place = () => {
    if (!alive) return;
    try {
      if (Math.abs((window.scrollY || 0) - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
    } catch { /* leave the page where it is */ }
  };
  for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(ev, stop, { capture: true, passive: true });
  place();
  requestAnimationFrame(() => { place(); requestAnimationFrame(place); });
  for (const ms of [120, 300, 600, 1000, 1500]) timers.push(setTimeout(place, ms));
  timers.push(setTimeout(stop, 1600));
  return stop;
}

// Phones only (the CSS decides what "compact" looks like; wide screens ignore the attribute).
export function watchCompactHeader(header) {
  if (!header || typeof window === 'undefined') return () => {};
  const rootEl = document.documentElement;
  let phone = null;
  try { phone = window.matchMedia('(max-width: 34.99rem)'); } catch { return () => {}; }
  let last = window.scrollY || 0;
  let up = 0;
  let raf = 0;
  const set = (on) => {
    if ((rootEl.dataset.compact === 'true') === on) return;
    if (on) rootEl.dataset.compact = 'true'; else delete rootEl.dataset.compact;
  };
  const run = () => {
    raf = 0;
    const y = window.scrollY || 0;
    const dy = y - last;
    last = y;
    if (!phone.matches || y < 24 || document.body.dataset.navOpen === 'true') { up = 0; set(false); return; }
    if (dy > 0) { up = 0; if (y > 72) set(true); }
    else if (dy < 0) { up -= dy; if (up > 48) set(false); }
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(run); };
  // Keyboard focus on something in the hidden row brings the row back.
  const onFocus = (e) => { if (e.target instanceof Element && e.target.closest('.brand, #theme-toggle')) { up = 0; set(false); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  header.addEventListener('focusin', onFocus);
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    header.removeEventListener('focusin', onFocus);
    if (raf) cancelAnimationFrame(raf);
    delete rootEl.dataset.compact;
  };
}
