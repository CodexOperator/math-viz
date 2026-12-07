// tools/audit/css-coverage.cjs — which rules of css/*.css never matched on any page as it first appears?
//
//   NODE_PATH=<dir with playwright> node tools/audit/css-coverage.cjs http://localhost:8155/ [--json out.json]
//
// Walks every station of every focus on a desktop and on a phone, in both themes, with Chromium's CSS coverage on,
// and lists the rules no page used. "Never matched" here means on first view: a rule for a hover, an open panel, a
// pressed button or an error state shows up as unused until someone does that, so read the list as candidates and
// check each against tools/audit/css-unused.mjs (which is certain) before deleting anything.
const fs = require('fs');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8155/';
const jsonAt = args.indexOf('--json');
(async () => {
  const browser = await chromium.launch();
  const used = new Map();     // url -> { text, ranges: [[s,e]] }
  for (const [screen, theme] of [['desktop', 'light'], ['phone', 'dark']]) {
    const context = await browser.newContext(screen === 'phone' ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: theme } : { viewport: { width: 1280, height: 800 }, colorScheme: theme });
    await context.addInitScript((t) => { try { localStorage.setItem('mv:theme', t); } catch {} }, theme);
    const page = await context.newPage();
    await page.coverage.startCSSCoverage({ resetOnNavigation: false });
    await page.goto(base + '#t2/home', { waitUntil: 'networkidle' });
    const routes = await page.evaluate(async () => { const f = await import('./js/data/focus.js'); const out = []; for (const focus of f.enabledFoci()) for (const id of f.focusStations(focus.id)) out.push(`${focus.id}/${id}`); return out; });
    routes.push('t2/no-such-place', 't1/problem-1-4-2', 't2/mindmap-cif~motion', 't2/algebra-morph.geo-sum', 't2/xlab-tank', 't2/frontier-nt');
    for (const r of routes) {
      await page.evaluate((h) => { location.hash = h; }, '#' + r);
      await page.waitForFunction(() => /ready|error|nosuchplace/.test(document.getElementById('view').dataset.state), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(250);
      // open what can be opened without knowing the station: every <details>, the menu, the settings popover
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await page.waitForTimeout(60);
    }
    for (const sel of ['#nav-toggle', '#settings-toggle', '#theme-toggle']) { const b = await page.$(sel); if (b) { await b.click({ force: true }).catch(() => {}); await page.waitForTimeout(150); } }
    for (const e of await page.coverage.stopCSSCoverage()) {
      if (!/\/css\/[\w-]+\.css/.test(e.url)) continue;
      const u = used.get(e.url) || { text: e.text, ranges: [] };
      u.ranges.push(...e.ranges.map((x) => [x.start, x.end])); used.set(e.url, u);
    }
    await context.close();
  }
  const out = [];
  for (const [url, u] of used) {
    const mark = new Uint8Array(u.text.length);
    for (const [s, e] of u.ranges) mark.fill(1, s, e);
    // rules: top-level and inside @media; a rule is used when any byte of its selector..block is marked
    const src = u.text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    const unusedRules = []; let usedBytes = 0, ruleBytes = 0;
    const re = /([^{}@;]+)\{([^{}]*)\}/g; let m;
    while ((m = re.exec(src))) {
      const s = m.index + (m[1].length - m[1].trimStart().length); const e = m.index + m[0].length;
      let hit = false; for (let i = s; i < e; i++) if (mark[i]) { hit = true; break; }
      ruleBytes += e - s;
      if (hit) usedBytes += e - s; else unusedRules.push({ line: src.slice(0, s).split('\n').length, selector: m[1].trim().replace(/\s+/g, ' ').slice(0, 120), bytes: e - s });
    }
    const file = url.replace(base, '');
    out.push({ file, bytes: u.text.length, ruleBytes, usedBytes, unused: unusedRules });
    console.log(`${file}: ${u.text.length} bytes; rules used on first view ${usedBytes} of ${ruleBytes} bytes (${Math.round((100 * usedBytes) / ruleBytes)} %); ${unusedRules.length} rules never matched`);
  }
  if (jsonAt >= 0) fs.writeFileSync(args[jsonAt + 1], JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
