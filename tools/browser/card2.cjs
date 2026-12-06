// Usage: node card2.cjs <hash> <cardIdPart> <shot> — reveal every step of one card and count its step extras.
const { chromium } = require('playwright');
(async () => {
  const [hash, id, shot] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8123/#' + hash, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  const card = p.locator(`[id$="${id}"]`).first();
  await card.locator('button', { hasText: /Show all/i }).first().click({ timeout: 3000 });
  await p.waitForTimeout(800);
  const n = await card.evaluate((c) => ({
    see: [...c.querySelectorAll('button')].filter((x) => /See it move/i.test(x.textContent)).length,
    alg: [...c.querySelectorAll('button')].filter((x) => /Watch the algebra/i.test(x.textContent)).length,
  }));
  console.log(id, 'extras', JSON.stringify(n));
  const a = card.locator('button', { hasText: /Watch the algebra/i }).first();
  if (await a.count()) { await a.click(); await p.waitForTimeout(3000); }
  await card.screenshot({ path: shot });
  console.log('errors', errs.length, errs.slice(0, 3));
  await b.close();
})();
