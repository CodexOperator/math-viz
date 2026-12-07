// tools/audit/firstload.cjs — what a first visit costs, per focus (or per route).
//
//   NODE_PATH=<dir with playwright> node tools/audit/firstload.cjs http://localhost:8155/ [--routes t2/home,t1/roots] [--json out.json] [--slow]
//
// Each route is opened in a fresh browser context (cold cache). Reported: requests, bytes as served and bytes after
// gzip (worked out from the files on disk, because the local test server does not compress; GitHub Pages and
// Cloudflare do), split into data (js/data/**), other script, styles, fonts and the rest; the time until the router
// says the page is ready; main-thread script time; long tasks; and the depth of the import chain (how many
// round trips a browser needs before it knows about the last module). --slow repeats the timing on an emulated
// "fast 4G" link (150 ms round trip, 1.6 Mbit/s down) where the chain depth is what hurts.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8155/';
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const routes = String(opt('routes', 't1/home,t2/home,all/home,rh/home')).split(',');
const slow = !!opt('slow', false);
const jsonOut = opt('json', null);
const ROOT = process.cwd();
const gz = new Map();
const gzipOf = (rel) => { if (!gz.has(rel)) { try { gz.set(rel, zlib.gzipSync(fs.readFileSync(path.join(ROOT, rel)), { level: 6 }).length); } catch { gz.set(rel, null); } } return gz.get(rel); };
const kindOf = (rel) => (/^js\/data\//.test(rel) ? 'data' : /\.js$/.test(rel) ? 'script' : /\.css$/.test(rel) ? 'style' : /\.(woff2?|ttf)$/.test(rel) ? 'font' : /\.(png|jpg|svg|ico|webp|mp4|webm)$/.test(rel) ? 'media' : 'other');

async function visit(browser, route, throttle) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Network.enable');
  if (throttle) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await page.addInitScript(() => { window.__long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch {} });
  const reqs = []; const initiator = new Map();
  cdp.on('Network.requestWillBeSent', (e) => { const u = e.request.url; const from = e.initiator && (e.initiator.url || (e.initiator.stack && e.initiator.stack.callFrames[0] && e.initiator.stack.callFrames[0].url)); initiator.set(u, from || null); });
  page.on('response', (r) => { const u = r.url(); if (u.startsWith(base)) reqs.push(u.slice(base.length).split('#')[0].split('?')[0] || 'index.html'); });
  const t0 = Date.now();
  await page.goto(base + '#' + route, { waitUntil: 'commit' });
  await page.waitForFunction(() => { const v = document.getElementById('view'); return v && /ready|error|nosuchplace/.test(v.dataset.state || ''); }, null, { timeout: 120000 });
  const ready = Date.now() - t0;
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(throttle ? 300 : 800);
  const settled = Date.now() - t0;
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const long = await page.evaluate(() => window.__long);
  const atReady = await page.evaluate(() => performance.getEntriesByType('resource').length);
  // import depth: the longest chain script -> script in the initiator map
  const depth = (u, seen = new Set()) => { const f = initiator.get(u); if (!f || seen.has(u) || !f.startsWith(base) || f === u) return 1; seen.add(u); return 1 + depth(f, seen); };
  let maxDepth = 0; for (const u of initiator.keys()) if (/\.js(\?|$)/.test(u)) maxDepth = Math.max(maxDepth, depth(u));
  await context.close();
  const files = [...new Set(reqs)];
  const by = {};
  for (const f of files) { const k = kindOf(f); const raw = fs.existsSync(path.join(ROOT, f)) ? fs.statSync(path.join(ROOT, f)).size : 0; by[k] = by[k] || { n: 0, raw: 0, gzip: 0 }; by[k].n++; by[k].raw += raw; by[k].gzip += /\.(woff2|png|jpg|mp4|webm|ico)$/.test(f) ? raw : (gzipOf(f) || 0); }
  const total = Object.values(by).reduce((a, x) => ({ n: a.n + x.n, raw: a.raw + x.raw, gzip: a.gzip + x.gzip }), { n: 0, raw: 0, gzip: 0 });
  return { route, throttle: !!throttle, requests: total.n, raw: total.raw, gzip: total.gzip, by, readyMs: ready, settledMs: settled, scriptMs: Math.round(m.ScriptDuration * 1000), taskMs: Math.round(m.TaskDuration * 1000), heapKB: Math.round(m.JSHeapUsedSize / 1024), longTasks: long, importDepth: maxDepth, files };
}

(async () => {
  const browser = await chromium.launch();
  const out = [];
  const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
  for (const route of routes) {
    const runs = []; for (let i = 0; i < 3; i++) runs.push(await visit(browser, route, false));
    runs.sort((a, b) => a.readyMs - b.readyMs); const r = runs[1];      // the median of three
    out.push(r);
    console.log(`${route.padEnd(22)} ${String(r.requests).padStart(3)} requests  ${kb(r.raw).padStart(8)} raw  ${kb(r.gzip).padStart(7)} gzip   ready ${String(r.readyMs).padStart(5)} ms  script ${String(r.scriptMs).padStart(4)} ms  long tasks ${r.longTasks.length} (${r.longTasks.reduce((a, b) => a + b, 0)} ms)  import depth ${r.importDepth}  heap ${kb(r.heapKB * 1024)}`);
    console.log('   ' + Object.entries(r.by).map(([k, v]) => `${k} ${v.n}: ${kb(v.raw)} raw, ${kb(v.gzip)} gzip`).join(' | '));
    if (slow) { const s = await visit(browser, route, true); out.push(s); console.log(`   on fast 4G (150 ms, 1.6 Mbit/s): ready ${s.readyMs} ms, settled ${s.settledMs} ms`); }
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
