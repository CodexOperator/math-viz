// tools/audit/idle.cjs — what keeps running when the reader is doing nothing?
//
//   NODE_PATH=<dir with playwright> node tools/audit/idle.cjs http://localhost:8155/ [--rich] [--gpu webgl2|none] [--only id,id] [--json out.json] [--trace]
//
// For every station: open it, wait for it to settle, then count animation frames asked for, timers fired and main
// thread time over two seconds (a) with the top of the page on screen and (b) scrolled to the very bottom, where the
// pictures at the top are out of sight. A station that is still asking for 60 frames a second in (b) is drawing
// something nobody can see. --trace prints where the frames were asked for.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8155/';
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const rich = !!opt('rich', false); const gpu = opt('gpu', null); const only = opt('only', null); const jsonOut = opt('json', null); const trace = !!opt('trace', false);
const DEEP = ['t1/volume-sqrt-circle', 'rh/flow-zeta', 't2/mindmap-cif~motion', 't2/xlab-tank', 't2/algebra-morph.geo-sum'];
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript({ path: path.join(__dirname, 'lib', 'instrument.js') });
  if (rich) await context.addInitScript(() => { try { localStorage.setItem('mv:render', 'rich'); } catch {} });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page); await cdp.send('Performance.enable');
  await page.goto(base + (gpu ? `?gpu=${gpu}` : '') + '#t2/home', { waitUntil: 'networkidle' });
  let routes = await page.evaluate(async () => {
    const f = await import('./js/data/focus.js'); const seen = new Set(); const out = [];
    for (const focus of f.enabledFoci()) { out.push(`${focus.id}/home`); for (const id of f.focusStations(focus.id)) if (id !== 'home' && !seen.has(id)) { seen.add(id); out.push(`${focus.id}/${id}`); } }
    return out;
  });
  routes.push(...DEEP);
  if (only) { const want = String(only).split(','); routes = routes.filter((r) => want.includes(r) || want.includes(r.split('/')[1])); }
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const window2s = async () => {
    await page.evaluate((t) => { window.__audit.traceRaf = t; window.__audit.rafByStack.clear(); }, trace);
    const m0 = await metrics(); const r0 = await page.evaluate(() => window.__audit.rafCalls);
    await page.waitForTimeout(2000);
    const m1 = await metrics(); const r1 = await page.evaluate(() => window.__audit.rafCalls);
    const where = trace ? await page.evaluate(() => [...window.__audit.rafByStack].sort((a, b) => b[1] - a[1]).slice(0, 3)) : [];
    return { raf: Math.round((r1 - r0) / 2), cpuMs: Math.round((m1.TaskDuration - m0.TaskDuration) * 500), scriptMs: Math.round((m1.ScriptDuration - m0.ScriptDuration) * 500), where };
  };
  const rows = [];
  for (const route of routes) {
    await page.evaluate((h) => { location.hash = h; }, '#' + route);
    await page.waitForFunction(() => /ready|error|nosuchplace/.test(document.getElementById('view').dataset.state), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const top = await window2s();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(600);
    const bottom = await window2s();
    const tall = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight * 1.8);
    rows.push({ route, top, bottom, tall });
    const flag = top.raf > 5 || bottom.raf > 5 || top.cpuMs > 40;
    console.log(route.padEnd(30), `top ${String(top.raf).padStart(3)} fps ${String(top.cpuMs).padStart(4)} ms/s`, `| bottom ${String(bottom.raf).padStart(3)} fps ${String(bottom.cpuMs).padStart(4)} ms/s`, tall ? '' : '(short page)', flag ? ' <-' : '');
    if (trace) for (const [w, n] of [...top.where.map((x) => ['top', ...x]), ...bottom.where.map((x) => ['bottom', ...x])].map(([k, s, c]) => [`${k}: ${s}`, c])) console.log('      ', n, w.slice(0, 200));
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ base, rich, gpu, rows }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
