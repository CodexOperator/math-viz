// Usage: node tools/browser/bank-watch.cjs <outdir> <width>x<height> [count]
// Opens the Problem Bank (#bank) on http://localhost:8137, reveals cards until it finds "Watch the algebra"
// buttons, presses the first few, and steps each player by beat with the arrow key. Screenshots each beat and logs
// the act labels and any console errors.
const { chromium } = require('playwright');
(async () => {
  const [out, size, count = '2'] = process.argv.slice(2);
  const [width, height] = size.split('x').map(Number);
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width, height } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8137/#bank', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  // Reveal every rung we can find, so the step buttons exist.
  for (let round = 0; round < 3; round++) {
    const n = await p.$$eval('button', (bs) => {
      let k = 0;
      for (const x of bs) if (/^Show all$/i.test(x.textContent.trim()) && x.offsetParent) { x.click(); k++; if (k > 60) break; }
      return k;
    });
    if (!n) break;
    await p.waitForTimeout(600);
  }
  const btns = p.locator('.sx-btn[data-kind="algebra"]');
  console.log('watch buttons', await btns.count());
  for (let k = 0; k < Math.min(Number(count), await btns.count()); k++) {
    const btn = btns.nth(k);
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await p.waitForTimeout(2500);
    const player = p.locator('.mo[data-compact="true"]').first();
    const id = await player.getAttribute('data-morph');
    await player.focus();
    for (let n = 0; n < 30; n++) {
      await player.screenshot({ path: `${out}/bank-${k}-${id}-${String(n).padStart(2, '0')}.png` });
      const label = await player.locator('.mo-act').innerText().catch(() => '');
      console.log(`${id} ${n}: ${label.replace(/\s+/g, ' ')}`);
      const fwd = player.locator('.mo-fwd');
      if (!(await fwd.count()) || (await fwd.isDisabled())) break;
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(1900);
    }
    await btn.click();
    await p.waitForTimeout(500);
  }
  console.log('errors', errs.length, errs.slice(0, 5));
  await b.close();
})();
