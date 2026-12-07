// Usage: node hwlinks.cjs  (site served on http://localhost:8123/)
// For every homework/practice problem (ids hw-* and pr-*), open its routeOf link in the t1 focus and in the Final focus,
// and check that a card with that id is on the page.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8123/#t1/home', { waitUntil: 'networkidle' });
  const list = await p.evaluate(async () => {
    const m = await import('/js/data/index.js');
    await m.ensureData('all');
    return m.PROBLEMS_T1_HW.map((x) => ({ id: x.id, route: m.routeOf('problem', x.id) }));
  });
  console.log('problems', list.length);
  const bad = [];
  for (const focus of ['t1', 'all']) {
    for (const it of list) {
      await p.goto(`http://localhost:8123/#${focus}/${it.route}`, { waitUntil: 'domcontentloaded' });
      const ok = await p.waitForFunction((id) => !!document.querySelector(`[id$="${id}"], [data-id="${id}"]`), it.id, { timeout: 6000 }).then(() => true, () => false);
      const where = await p.evaluate(() => location.hash);
      if (!ok) bad.push(`${focus} ${it.id} -> ${it.route} (now ${where})`);
    }
  }
  console.log('bad', bad.length, bad.slice(0, 10));
  console.log('errors', errs.length, errs.slice(0, 3));
  await b.close();
})();
