// tools/audit/leaks.cjs — what does each station leave behind when the reader leaves it?
//
//   NODE_PATH=<dir with playwright> node tools/audit/leaks.cjs http://localhost:8155/ [--only id,id] [--cycles 5]
//        [--rich] [--gpu none|webgl2] [--phone] [--json out.json] [--stress 300]
//
// For every station: open it once and leave (the warm-up: modules, style tags and caches that are kept on purpose),
// then mount and unmount it N times, take a snapshot at the focus home, do N more visits and take a second snapshot.
// The difference, divided by N, is what one visit leaks (one-off retention falls in the first round and is not counted). Counted: all JS event listeners (CDP), listeners on window / document /
// body / html / visualViewport / media queries, live observers, intervals, pending timeouts and animation frames,
// DOM nodes (CDP, after a forced GC), <style> tags, WebGL contexts created and not handed back, audio nodes, JS heap.
// --stress N then fires N hash changes at random stations with 0 to 40 ms between them and checks that the router
// ends on the last one with nothing thrown.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8155/';
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const CYCLES = Number(opt('cycles', 5));
const only = opt('only', null);
const rich = !!opt('rich', false);
const gpu = opt('gpu', null);
const phone = !!opt('phone', false);
const jsonOut = opt('json', null);
const stress = Number(opt('stress', 0));
const SETTLE = Number(opt('settle', 400));       // ms to wait at home before the second snapshot
const DEEP = ['t1/volume-sqrt-circle', 'rh/flow-zeta', 't2/mindmap-cif~motion', 't2/xlab-tank', 't2/xlab-binaural', 't2/xlab-haptics', 't2/xlab-ar', 't2/frontier-nt', 't2/algebra-morph.geo-sum'];

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--js-flags=--expose-gc', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } });
  await context.addInitScript({ path: path.join(__dirname, 'lib', 'instrument.js') });
  if (rich) await context.addInitScript(() => { try { localStorage.setItem('mv:render', 'rich'); } catch {} });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const errors = [];
  let cur = 'boot';
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${cur}] ${m.type()}: ${m.text().slice(0, 240)}`); });
  page.on('pageerror', (e) => errors.push(`[${cur}] pageerror: ${String(e).slice(0, 240)}`));

  const url = base + (gpu ? `?gpu=${gpu}` : '');
  await page.goto(url + '#t2/home', { waitUntil: 'networkidle' });
  const routes = await page.evaluate(async () => {
    const f = await import('./js/data/focus.js');
    const seen = new Set(); const out = [];
    for (const focus of f.enabledFoci()) {
      out.push(`${focus.id}/home`);
      for (const id of f.focusStations(focus.id)) if (id !== 'home' && !seen.has(id)) { seen.add(id); out.push(`${focus.id}/${id}`); }
    }
    return out;
  });
  let list = [...routes, ...DEEP];
  if (only) { const want = String(only).split(','); list = list.filter((r) => want.some((w) => r === w || r.split('/')[1] === w || r.split('/')[1].startsWith(w + '-'))); }

  const go = async (hash, wait) => {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForFunction(() => { const s = document.getElementById('view').dataset.state; return s === 'ready' || s === 'error' || s === 'nosuchplace'; }, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(wait);
  };
  const measure = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    await page.waitForTimeout(120);
    await cdp.send('HeapProfiler.collectGarbage');
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const s = await page.evaluate(() => window.__audit.snapshot());
    return { ...s, listeners: m.JSEventListeners, nodes: m.Nodes, documents: m.Documents, heapKB: Math.round(m.JSHeapUsedSize / 1024) };
  };
  const KEYS = ['listeners', 'globalTotal', 'nodes', 'domNodes', 'styleTags', 'headNodes', 'bodyChildren', 'intervals', 'timeouts', 'rafsPending', 'glAliveNotLost', 'audioNodes', 'audioPlaying', 'heapKB'];

  const rows = [];
  for (const route of list) {
    cur = route;
    const focus = route.split('/')[0];
    const home = `#${focus}/home`;
    const before = errors.length;
    await go(home, 250);
    await go('#' + route, 600);                      // warm-up
    const state = await page.evaluate(() => document.getElementById('view').dataset.state);
    await go(home, 350);
    // Two rounds of N visits. Only the second round is counted: something kept once (the last page the browser
    // still holds for focus, a cache that fills on the second visit) shows in the first round and not in the second;
    // a real leak shows in both.
    for (let i = 0; i < CYCLES; i++) { await go('#' + route, 450); await go(home, 250); }
    await page.waitForTimeout(SETTLE);
    const a = await measure();
    for (let i = 0; i < CYCLES; i++) { await go('#' + route, 450); await go(home, 250); }
    await page.waitForTimeout(SETTLE);
    let b = await measure();
    // One page still held by the browser at the moment of the snapshot (a pending frame, the last focused element)
    // looks like a leak of a few hundred nodes. Look again after a pause before believing it.
    for (let tries = 0; tries < 2 && (b.nodes - a.nodes >= 5 * CYCLES || b.listeners - a.listeners >= CYCLES); tries++) { await page.waitForTimeout(1500); b = await measure(); }
    // idle animation at home after leaving: frames asked for in one second
    const r0 = await page.evaluate(() => window.__audit.rafCalls); await page.waitForTimeout(1000);
    const rafIdle = (await page.evaluate(() => window.__audit.rafCalls)) - r0;
    const d = {};
    for (const k of KEYS) d[k] = +(((b[k] || 0) - (a[k] || 0)) / CYCLES).toFixed(2);
    for (const k of Object.keys(b.observers)) d[k] = +((b.observers[k] - a.observers[k]) / CYCLES).toFixed(2);
    const globalDiff = {};
    for (const k of new Set([...Object.keys(a.global), ...Object.keys(b.global)])) { const v = (b.global[k] || 0) - (a.global[k] || 0); if (v) globalDiff[k] = v / CYCLES; }
    const row = { route, state, perVisit: d, globalDiff, rafIdleAtHome: rafIdle, glCreated: b.glCreated - a.glCreated, glLost: b.glLost - a.glLost, errors: errors.slice(before) };
    rows.push(row);
    const flags = [];
    if (d.listeners >= 1) flags.push(`listeners +${d.listeners}`);
    if (d.globalTotal > 0) flags.push(`global +${d.globalTotal} ${JSON.stringify(globalDiff)}`);
    if (d.nodes >= 5) flags.push(`nodes +${d.nodes}`);
    if (d.styleTags > 0) flags.push(`style +${d.styleTags}`);
    if (d.bodyChildren > 0) flags.push(`body children +${d.bodyChildren}`);
    if (d.intervals > 0) flags.push(`intervals +${d.intervals}`);
    for (const k of Object.keys(b.observers)) if (d[k] > 0) flags.push(`${k} +${d[k]}`);
    if (d.glAliveNotLost > 0) flags.push(`gl contexts kept +${d.glAliveNotLost}`);
    if (d.audioPlaying > 0) flags.push(`audio sources playing +${d.audioPlaying}`);
    if (rafIdle > 5) flags.push(`rAF at home ${rafIdle}/s`);
    if (d.heapKB > 200) flags.push(`heap +${d.heapKB} KB`);
    if (row.errors.length) flags.push(`console ${row.errors.length}`);
    row.flags = flags;
    console.log(route.padEnd(30), state.padEnd(6), flags.length ? flags.join(' | ') : 'clean');
  }

  let stressOut = null;
  if (stress > 0) {
    cur = 'stress';
    const before = errors.length;
    await go('#t2/home', 400);
    const a = await measure();
    const last = await page.evaluate(async ({ list, n }) => {
      let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      let h = '';
      for (let i = 0; i < n; i++) {
        h = '#' + list[Math.floor(rnd() * list.length)];
        location.hash = h;
        const gap = Math.floor(rnd() * 5) * 10;      // 0, 10, 20, 30 or 40 ms
        if (gap) await new Promise((r) => setTimeout(r, gap)); else await Promise.resolve();
      }
      return h;
    }, { list, n: stress });
    await page.waitForTimeout(2500);
    const end = await page.evaluate(() => ({ hash: location.hash, state: document.getElementById('view').dataset.state, station: document.getElementById('view').dataset.station, sections: document.querySelectorAll('#view > section.station').length }));
    await go('#t2/home', 600);
    const b = await measure();
    stressOut = { changes: stress, lastHash: last, end, errors: errors.slice(before), delta: Object.fromEntries(KEYS.map((k) => [k, (b[k] || 0) - (a[k] || 0)])), observers: Object.fromEntries(Object.keys(b.observers).map((k) => [k, b.observers[k] - a.observers[k]])), glCreated: b.glCreated - a.glCreated, glLost: b.glLost - a.glLost };
    console.log('\nSTRESS', JSON.stringify(stressOut, null, 1));
  }

  const leaky = rows.filter((r) => r.flags.length);
  console.log(`\n${rows.length} routes, ${leaky.length} with something left behind, ${errors.length} console errors or warnings`);
  errors.slice(0, 30).forEach((e) => console.log(e));
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ base: url, cycles: CYCLES, rich, gpu, phone, rows, stress: stressOut }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
