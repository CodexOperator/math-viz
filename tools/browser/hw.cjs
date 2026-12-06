// Usage: node hw.cjs <shotDir>  (site served on http://localhost:8123/)
// Opens the "Homework from the book" fold on a Test 1 station on a phone and screenshots the first card.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch();
  const ctx = await b.newContext(devices['iPhone 13']);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8123/#t1/mappings-hw-2-1-3b', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  const info = await p.evaluate(() => {
    const d = [...document.querySelectorAll('details')].find((x) => /Homework from the book/i.test(x.textContent));
    const card = document.querySelector('[id*="hw-2-1-3b"]');
    return { fold: !!d, open: d ? d.open : null, card: !!card, focus: document.documentElement.dataset.focus, raw$: /\$[^$]+\$/.test(d ? d.innerText : '') };
  });
  console.log(JSON.stringify(info));
  const card = await p.$('[id*="hw-2-1-3b"]');
  if (card) await card.screenshot({ path: `${out}/hw-card.png` });
  console.log('errors', errs.length, errs.slice(0, 3));
  await b.close();
})();
