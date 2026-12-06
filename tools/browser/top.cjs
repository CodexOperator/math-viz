// Usage: node top.cjs <shotDir> <id...>  (site served on http://localhost:8123/)
const { chromium, devices } = require('playwright');
(async () => {
  const [out, ...ids] = process.argv.slice(2);
  const b = await chromium.launch();
  const ctx = await b.newContext(devices['iPhone 13']);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  for (const id of ids) {
    await p.goto('http://localhost:8123/#' + id, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1200);
    const ow = await p.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
    console.log(id, 'overflow px:', ow);
    await p.screenshot({ path: `${out}/top-${id}.png` });
  }
  console.log('errors', errs.length, errs.slice(0, 3));
  await b.close();
})();
