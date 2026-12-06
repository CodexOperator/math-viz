// Usage: node smoke.cjs <baseURL> [shotDir]
const { chromium } = require('playwright');
(async () => {
  const base = process.argv[2]; const shots = process.argv[3];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; const failed = [];
  let cur = 'boot';
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${cur}] console: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', e => errors.push(`[${cur}] pageerror: ${String(e).slice(0, 300)}`));
  page.on('requestfailed', r => failed.push(`[${cur}] ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', r => { if (r.status() >= 400) failed.push(`[${cur}] ${r.status()} ${r.url()}`); });
  await page.goto(base, { waitUntil: 'networkidle' });
  const ids = await page.evaluate(async () => {
    const m = await import('./js/registry.js');
    const list = m.ALL_STATIONS || m.STATIONS;
    return list.map(s => s.id);
  });
  console.log('stations:', ids.length, ids.join(' '));
  for (const id of ids) {
    cur = id;
    await page.evaluate(h => { location.hash = h; }, id);
    await page.waitForTimeout(700);
    const info = await page.evaluate(() => ({ title: document.title, h1: (document.querySelector('#view h1, main h1, h1')||{}).textContent || '', len: (document.querySelector('#view')||document.body).innerText.length }));
    console.log(id.padEnd(18), String(info.len).padStart(6), '|', info.title.slice(0, 60), '|', info.h1.trim().slice(0, 50));
    if (shots) await page.screenshot({ path: `${shots}/${id}.png` });
  }
  console.log('\nERRORS', errors.length); errors.slice(0, 40).forEach(e => console.log(e));
  console.log('\nFAILED', failed.length); failed.slice(0, 40).forEach(e => console.log(e));
  await browser.close();
})();
