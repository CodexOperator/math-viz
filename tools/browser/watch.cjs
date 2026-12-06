// Usage: node watch.cjs <shotDir>  (site served on http://localhost:8123/)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const out = process.argv[2];
  const setups = { desk: { viewport: { width: 1280, height: 800 } }, phone: devices['iPhone 13'] };
  for (const name of Object.keys(setups)) {
    const ctx = await b.newContext(setups[name]);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    for (const id of ['addresses', 'arithmetic']) {
      await p.goto('http://localhost:8123/#' + id, { waitUntil: 'networkidle' });
      await p.waitForTimeout(800);
      const summ = await p.$$eval('details > summary', (s) => s.map((x) => x.textContent.trim().slice(0, 60)));
      console.log(name, id, 'summaries:', JSON.stringify(summ.slice(0, 4)));
      const watch = await p.$('.media-fold summary, [class*="watch"] summary, [class*="media"] summary');
      if (watch) { await watch.click(); await p.waitForTimeout(2500); }
      const el = await p.$('.media-fold, [class*="watch"], [class*="media"]');
      if (el) await el.screenshot({ path: `${out}/${name}-${id}.png` });
      else console.log('no media element found on', id);
    }
    console.log(name, 'errors', errs.length, errs.slice(0, 3));
    await ctx.close();
  }
  await b.close();
})();
