// tools/audit/sweep.cjs — every station in every focus, on a desktop and a phone, in both themes, with each GPU path.
//
//   NODE_PATH=<dir with playwright> node tools/audit/sweep.cjs http://localhost:8155/ [--json out.json] [--quick]
//        [--only t2/flow,...] [--configs desktop-light-std,...] [--tab]
//
// A config is <screen>-<theme>-<gpu>: screen desktop|phone, theme light|dark, gpu std (standard mode), rich (rich mode,
// the browser's best backend), webgl2 (rich mode with ?gpu=webgl2), none (rich mode with ?gpu=none).
// Collected on every route: console errors and warnings, page errors and unhandled rejections, failed requests and
// HTTP status 400 and up. On the std configs also: sideways overflow, controls with no accessible name, text whose
// contrast is under 4.5 (3 for large text), and on the phone tap targets under 44 px. --tab also walks the page
// with the Tab key (desktop-light-std only) and reports a focus trap when the walk never gets back to the header.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8155/';
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const jsonOut = opt('json', null);
const only = opt('only', null);
const quick = !!opt('quick', false);
const tabWalk = !!opt('tab', false);
const DEEP = ['t1/volume-sqrt-circle', 'rh/flow-zeta', 't2/mindmap-cif~motion', 't2/xlab-tank', 't2/xlab-binaural', 't2/xlab-haptics', 't2/xlab-ar', 't2/frontier-nt',
  't2/algebra-morph.geo-sum', 't1/problem-1-4-2', 't1/topic-T2-4', 't1/problem-hw-1-2-4a', 't2/no-such-place'];
const ALL_CONFIGS = [];
for (const screen of ['desktop', 'phone']) for (const theme of ['light', 'dark']) for (const g of ['std', 'rich', 'webgl2', 'none']) ALL_CONFIGS.push(`${screen}-${theme}-${g}`);
const configs = opt('configs', null) ? String(opt('configs')).split(',') : quick ? ['desktop-light-std', 'phone-dark-std'] : ALL_CONFIGS;

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu'] });
  const results = [];
  let routes = null;
  for (const config of configs) {
    const [screen, theme, g] = config.split('-');
    const isPhone = screen === 'phone';
    const context = await browser.newContext(isPhone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: theme } : { viewport: { width: 1280, height: 800 }, colorScheme: theme });
    await context.addInitScript(([theme, rich]) => {
      try { localStorage.setItem('mv:theme', theme); if (rich) localStorage.setItem('mv:render', 'rich'); } catch {}
      window.__rej = [];
      window.addEventListener('unhandledrejection', (e) => window.__rej.push(String(e.reason && e.reason.message ? e.reason.message : e.reason).slice(0, 200)));
    }, [theme, g !== 'std']);
    await context.addInitScript({ path: path.join(__dirname, 'lib', 'inspect.js') });
    const page = await context.newPage();
    let cur = 'boot';
    const log = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push({ route: cur, kind: `console.${m.type()}`, text: m.text().slice(0, 300) }); });
    page.on('pageerror', (e) => log.push({ route: cur, kind: 'pageerror', text: String(e).slice(0, 300) }));
    page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '') || !/\.(mp4|webm)(\?|$)/.test(r.url())) log.push({ route: cur, kind: 'requestfailed', text: `${r.url().replace(base, '')} ${r.failure()?.errorText}` }); });
    page.on('response', (r) => { if (r.status() >= 400) log.push({ route: cur, kind: `http ${r.status()}`, text: r.url().replace(base, '') }); });
    const url = base + (g === 'webgl2' || g === 'none' ? `?gpu=${g}` : '');
    await page.goto(url + '#t2/home', { waitUntil: 'networkidle' });
    if (!routes) {
      routes = await page.evaluate(async () => {
        const f = await import('./js/data/focus.js');
        const out = [];
        for (const focus of f.enabledFoci()) for (const id of f.focusStations(focus.id)) out.push(`${focus.id}/${id}`);
        return out;
      });
      routes.push(...DEEP);
      if (only) { const want = String(only).split(','); routes = routes.filter((r) => want.includes(r) || want.includes(r.split('/')[1])); }
    }
    const backend = await page.evaluate(async () => { const d = await import('./js/gpu/device.js'); const r = await import('./js/core/render-mode.js'); return `${r.getRenderMode()}/${await d.getBackend()}`; });
    const full = g === 'std';
    const perRoute = [];
    for (const route of routes) {
      cur = route;
      await page.evaluate((h) => { location.hash = h; }, '#' + route);
      await page.waitForFunction(() => { const s = document.getElementById('view').dataset.state; return s === 'ready' || s === 'error' || s === 'nosuchplace'; }, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(full ? 550 : 450);
      const info = await page.evaluate(() => ({ state: document.getElementById('view').dataset.state, hash: location.hash, len: document.getElementById('view').innerText.length, rej: window.__rej.splice(0) }));
      for (const r of info.rej) log.push({ route, kind: 'unhandledrejection', text: r });
      const row = { route, state: info.state, hash: info.hash, len: info.len };
      if (full) Object.assign(row, await page.evaluate((p) => window.__auditInspect(p), isPhone));
      if (tabWalk && config === 'desktop-light-std') {
        await page.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement) document.activeElement.blur(); });
        const seen = []; let trap = null; let back = false;
        for (let i = 0; i < 500; i++) {
          await page.keyboard.press('Tab');
          const k = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return 'BODY'; return (a.id ? '#' + a.id : a.tagName + '.' + String(a.className).split(' ')[0]) + '|' + (a.closest('#view') ? 'view' : a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : 'other'); });
          if (k === 'BODY' || (seen.length > 3 && k === seen[0])) { back = true; break; }
          const at = seen.indexOf(k);
          if (at > 0 && k.includes('#')) { trap = { at: k, cycle: seen.length - at }; break; }
          seen.push(k);
        }
        row.tab = { stops: seen.length, back, trap };
      }
      perRoute.push(row);
    }
    const bad = perRoute.filter((r) => r.state !== 'ready' && !/no-such-place/.test(r.route));
    console.log(config.padEnd(22), backend.padEnd(16), `routes ${perRoute.length}`, `log ${log.length}`, `not-ready ${bad.length}`,
      full ? `overflow ${perRoute.filter((r) => r.overflow).length} unnamed ${perRoute.filter((r) => r.unnamed.length).length} small ${perRoute.filter((r) => r.small.length).length} contrast ${perRoute.filter((r) => r.contrast.length).length}` : '');
    results.push({ config, backend, log, routes: perRoute });
    await context.close();
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ base, results }, null, 1));
  // a short digest
  const byText = new Map();
  for (const r of results) for (const l of r.log) { const k = `${l.kind}: ${l.text}`; const e = byText.get(k) || { n: 0, routes: new Set(), configs: new Set() }; e.n++; e.routes.add(l.route); e.configs.add(r.config); byText.set(k, e); }
  console.log(`\n${byText.size} distinct log lines`);
  for (const [k, e] of [...byText].sort((a, b) => b[1].n - a[1].n).slice(0, 60)) console.log(`${String(e.n).padStart(4)}x  ${k.slice(0, 220)}\n       routes: ${[...e.routes].slice(0, 6).join(' ')}${e.routes.size > 6 ? ' ...' : ''}  configs: ${[...e.configs].slice(0, 4).join(' ')}${e.configs.size > 4 ? ' ...' : ''}`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
