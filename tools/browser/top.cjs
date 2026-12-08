// Usage: node top.cjs [baseURL] <shotDir> <route...>     (baseURL defaults to http://localhost:8123/)
// Phone screenshots of the top of a page, with a sideways-overflow check and a check of the thin top bar: one row,
// 44 to 48 px tall, nothing wrapped, at 390 px and at 360 px wide.
// Example: node top.cjs http://localhost:8131/ /tmp/shots all/one t2/explore t2/staircase
const { chromium, devices } = require('playwright');
(async () => {
  const args = process.argv.slice(2);
  const base = /^https?:/.test(args[0] || '') ? args.shift() : 'http://localhost:8123/';
  const [out, ...ids] = args;
  const b = await chromium.launch();
  const errs = [];
  let bad = 0;
  for (const width of [390, 360]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width, height: width === 390 ? 844 : 740 } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    for (const id of ids) {
      await p.goto(base + '#' + id, { waitUntil: 'networkidle' });
      await p.waitForTimeout(1200);
      const info = await p.evaluate(() => {
        const hd = document.getElementById('site-header').getBoundingClientRect();
        const kids = [...document.querySelector('.site-header-inner').children].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
        // One row: every piece of the bar starts inside the bar and none is pushed past the right edge.
        const oneRow = kids.every((r) => r.top >= hd.top - 1 && r.bottom <= hd.bottom + 1 && r.right <= innerWidth + 0.5);
        const tabs = document.getElementById('tabs');
        return { ow: document.scrollingElement.scrollWidth - innerWidth, barH: Math.round(hd.height), oneRow, tabsScroll: tabs ? tabs.scrollWidth - tabs.clientWidth : 0, bare: document.documentElement.dataset.bare === 'true' };
      });
      const fine = info.ow <= 0 && info.oneRow && info.barH >= 44 && info.barH <= 48;
      if (!fine) bad++;
      console.log(`${width}px`, id, 'overflow px:', info.ow, '| bar', `${info.barH}px`, info.oneRow ? 'one row' : 'WRAPPED', '| tabs scroll', info.tabsScroll, '| bare', info.bare, fine ? '' : '  <-- look');
      await p.screenshot({ path: `${out}/top-${width}-${id.replace(/\W+/g, '_')}.png` });
    }
    await ctx.close();
  }
  console.log('errors', errs.length, errs.slice(0, 3), '| bar or overflow slips', bad);
  await b.close();
  process.exit(errs.length || bad ? 1 : 0);
})();
