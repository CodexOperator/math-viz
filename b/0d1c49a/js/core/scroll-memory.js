// js/core/scroll-memory.js — where each history entry was scrolled to, kept across a reload.
//
// The router (js/app.js) gives every history entry a key in history.state and asks this memo for the offset of the
// entry it is about to draw. history.state survives a reload and comes back on Back and Forward, so:
//   reload, Back, Forward  -> the entry has its old key -> get(key) is where the reader was -> the router puts it back
//   a link, a typed address -> a new entry with a new key -> get(key) is undefined -> the page starts at the top, or at
//                              the card its address names (a station scrolls to that itself)
// When both apply (a reload of '#t1/arithmetic-hw-1-2-4a' after scrolling away from the card), the remembered offset
// wins: the router places it again for a second and a half, after the card's own scroll.
//
// The offsets live in memory and are copied to sessionStorage (one small JSON object, this tab only), shortly after
// the last scroll and when the page is hidden or left. With no sessionStorage (private mode, a sandboxed frame) the
// memo still works for Back and Forward and forgets on reload, as before.
//
//   scrollMemory({ key = 'mv:scroll', max = 60, delay = 250, storage }) -> { get(k), set(k, y), flush(), dispose(), size }
//
// No top-level DOM access, so the module imports in Node (pass `storage` to test it there).

function sessionStore() {
  try {
    const s = globalThis.sessionStorage;
    if (!s) return null;
    const probe = 'mv:scroll:probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;                                    // Safari private mode on old versions, storage turned off, sandbox
  }
}

export function scrollMemory({ key = 'mv:scroll', max = 60, delay = 250, storage } = {}) {
  const store = storage === undefined ? sessionStore() : storage;
  const memo = new Map();                           // entry key -> y, oldest first
  let timer = 0;
  let dirty = false;

  if (store) {
    try {
      const saved = JSON.parse(store.getItem(key) || 'null');
      if (Array.isArray(saved)) {
        for (const row of saved) {
          if (Array.isArray(row) && typeof row[0] === 'string' && Number.isFinite(row[1]) && row[1] >= 0) memo.set(row[0], row[1]);
        }
      }
    } catch { /* unreadable: start empty */ }
  }

  function flush() {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (!dirty || !store) return;
    dirty = false;
    try { store.setItem(key, JSON.stringify([...memo])); } catch { /* full or blocked: memory only */ }
  }

  function get(k) {
    return typeof k === 'string' ? memo.get(k) : undefined;
  }

  function set(k, y) {
    if (typeof k !== 'string' || !Number.isFinite(y)) return;
    const v = Math.max(0, Math.round(y));
    if (memo.get(k) === v) return;
    memo.delete(k);                                 // move to the end: the entry used last is dropped last
    memo.set(k, v);
    while (memo.size > max) memo.delete(memo.keys().next().value);
    dirty = true;
    if (store && !timer) timer = setTimeout(() => { timer = 0; flush(); }, delay);
  }

  // A reload gives no time for the timer: write when the page is hidden (the only event iOS Safari always sends) or left.
  const onHide = () => flush();
  const onVisibility = () => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') flush(); };
  const canListen = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
  if (canListen) {
    window.addEventListener('pagehide', onHide);
    window.addEventListener('beforeunload', onHide);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
  }

  function dispose() {
    flush();
    if (canListen) {
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('beforeunload', onHide);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
    }
  }

  return { get, set, flush, dispose, get size() { return memo.size; } };
}
