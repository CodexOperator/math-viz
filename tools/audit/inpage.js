// tools/audit/inpage.js — the sweep for a real browser tab (no Playwright). Serve the repo, open the site, then in
// the console (or through a browser automation tool):
//
//   const A = await import('/tools/audit/inpage.js');
//   await A.install();                      // hooks console, errors, long tasks, resources; loads lib/inspect.js
//   await A.run({ dwell: 700 });            // every station of every focus, plus the deep links; resolves to a digest
//   A.result()                              // the full rows (also kept in sessionStorage 'audit:sweep')
//   await A.save('desktop-light-std')       // hand them to tools/audit/collect.mjs, which writes a JSON file
//   await A.memory(20)                      // visit 20 stations, report the JS heap before and after
//
// The theme, the render mode and the ?gpu= switch are whatever the tab has: set localStorage 'mv:theme', 'mv:render'
// and the query before loading, and call install() again after each reload. The page must stay the front tab for
// animation frames (and so the GPU paths) to run; run() reports how many frames it saw so a hidden tab is visible
// in the numbers.
const DEEP = ['t1/volume-sqrt-circle', 'rh/flow-zeta', 't2/mindmap-cif~motion', 't2/xlab-tank', 't2/xlab-binaural', 't2/xlab-haptics', 't2/xlab-ar', 't2/frontier-nt',
  't2/algebra-morph.geo-sum', 't1/problem-1-4-2', 't1/topic-T2-4', 't1/problem-hw-1-2-4a', 't2/no-such-place'];

const S = (window.__sweep = window.__sweep || { log: [], long: [], rows: [], cur: 'boot', installed: false, frames: 0 });

export async function install() {
  if (S.installed) return 'already installed';
  S.installed = true;
  for (const kind of ['error', 'warn']) {
    const native = console[kind].bind(console);
    console[kind] = (...a) => { S.log.push({ route: S.cur, kind: `console.${kind}`, text: a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 300) }); native(...a); };
  }
  window.addEventListener('error', (e) => S.log.push({ route: S.cur, kind: e.target && e.target !== window ? 'resource error' : 'pageerror', text: e.target && e.target !== window ? (e.target.src || e.target.href || e.target.tagName) : String(e.message).slice(0, 300) }), true);
  window.addEventListener('unhandledrejection', (e) => S.log.push({ route: S.cur, kind: 'unhandledrejection', text: String(e.reason && e.reason.message ? e.reason.message : e.reason).slice(0, 300) }));
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) S.long.push({ route: S.cur, ms: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: false }); } catch { /* no long task API */ }
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.responseStatus >= 400) S.log.push({ route: S.cur, kind: `http ${e.responseStatus}`, text: e.name.replace(location.origin, '') });
    }).observe({ type: 'resource', buffered: false });
  } catch { /* no resource timing */ }
  const tick = () => { S.frames++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/tools/audit/lib/inspect.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  return 'installed';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(hash, dwell) {
  const view = document.getElementById('view');
  location.hash = hash;
  await sleep(30);
  const t0 = performance.now();
  while (performance.now() - t0 < 15000) { const s = view.dataset.state; if ((s === 'ready' || s === 'error' || s === 'nosuchplace') && location.hash.length > 1) break; await sleep(40); }
  await sleep(dwell);
  return view.dataset.state;
}

export async function routes() {
  const f = await import('/js/data/focus.js');
  const out = [];
  for (const focus of f.enabledFoci()) for (const id of f.focusStations(focus.id)) out.push(`${focus.id}/${id}`);
  return [...out, ...DEEP];
}

export async function run({ dwell = 700, only = null, inspect = true, phone = innerWidth < 600 } = {}) {
  let list = await routes();
  if (only) list = list.filter((r) => only.includes(r) || only.includes(r.split('/')[1]));
  const d = await import('/js/gpu/device.js'); const r = await import('/js/core/render-mode.js');
  const meta = { when: new Date().toISOString(), ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, theme: document.documentElement.dataset.theme || 'auto', query: location.search,
    mode: r.getRenderMode(), backend: await d.getBackend(), visibility: document.visibilityState };
  S.rows = []; S.log = []; S.long = [];
  const f0 = S.frames; const t0 = performance.now();
  for (const route of list) {
    S.cur = route;
    const n0 = S.log.length; const l0 = S.long.length; const fr = S.frames;
    const state = await go('#' + route, dwell);
    const row = { route, state, hash: location.hash, len: document.getElementById('view').innerText.length, frames: S.frames - fr,
      log: S.log.slice(n0).length, longMs: S.long.slice(l0).map((x) => x.ms) };
    if (inspect && window.__auditInspect) Object.assign(row, window.__auditInspect(phone));
    S.rows.push(row);
  }
  S.meta = { ...meta, seconds: Math.round((performance.now() - t0) / 1000), frames: S.frames - f0 };
  try { sessionStorage.setItem('audit:sweep', JSON.stringify(result())); } catch { /* too big */ }
  return digest();
}

// Post the full result to tools/audit/collect.mjs (text/plain, so no preflight is needed).
export async function save(name, port = 8156) {
  const r = await fetch(`http://localhost:${port}/${encodeURIComponent(name)}`, { method: 'POST', body: JSON.stringify(result()) });
  return `${name}: ${r.status}`;
}

export function result() { return { meta: S.meta, log: S.log, rows: S.rows, digest: digest() }; }

export function digest() {
  const by = new Map();
  for (const l of S.log) { const k = `${l.kind}: ${l.text}`; const e = by.get(k) || { n: 0, routes: new Set() }; e.n++; e.routes.add(l.route); by.set(k, e); }
  const agg = (key, name) => { const m = new Map(); for (const r of S.rows) for (const x of r[key] || []) { const k = typeof x === 'string' ? x : x[name]; const e = m.get(k) || { n: 0, eg: r.route, x }; e.n++; m.set(k, e); } return [...m].sort((a, b) => b[1].n - a[1].n).slice(0, 40).map(([k, e]) => ({ k, routes: e.n, eg: e.eg, ...(typeof e.x === 'object' ? e.x : {}) })); };
  return {
    meta: S.meta,
    notReady: S.rows.filter((r) => r.state !== 'ready' && !/no-such-place/.test(r.route)).map((r) => `${r.route}:${r.state}`),
    log: [...by].map(([k, e]) => ({ n: e.n, text: k, routes: [...e.routes].slice(0, 8) })),
    longTasks: S.rows.filter((r) => r.longMs.length).map((r) => ({ route: r.route, n: r.longMs.length, max: Math.max(...r.longMs), sum: r.longMs.reduce((a, b) => a + b, 0) })).sort((a, b) => b.sum - a.sum).slice(0, 25),
    overflow: S.rows.filter((r) => r.overflow).map((r) => ({ route: r.route, ...r.overflow })),
    unnamed: agg('unnamed'), small: agg('small', 'el'), contrast: agg('contrast', 'el'),
  };
}

// Visit n stations and report the JS heap (Chrome only: performance.memory, coarse unless the page is cross-origin isolated).
export async function memory(n = 20, dwell = 500) {
  const list = (await routes()).filter((r) => !/home$/.test(r)).slice(0, 400);
  const pick = []; for (let i = 0; i < n; i++) pick.push(list[Math.floor((i * list.length) / n)]);
  const mem = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1024) : null);
  await go('#t2/home', 800);
  const before = { heapKB: mem(), nodes: document.getElementsByTagName('*').length, styles: document.querySelectorAll('style').length };
  for (const r of pick) await go('#' + r, dwell);
  await go('#t2/home', 1500);
  const after = { heapKB: mem(), nodes: document.getElementsByTagName('*').length, styles: document.querySelectorAll('style').length };
  return { visited: pick, before, after };
}
