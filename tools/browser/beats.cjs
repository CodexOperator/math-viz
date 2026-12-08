// Usage: node tools/browser/beats.cjs <outdir> <width>x<height> <morph-id> [<morph-id> ...] [--values] [--dark] [--reduced] [--hold]
// Opens each morph on the Algebra Map (#t2/algebra-morph.<id>), steps through every beat with the Right arrow and
// takes a screenshot of the player after each beat has landed. --values turns on "Plug in values" first. --hold also
// shoots the moment the next beat's focus is lit, before it moves. Serve the site on port 8137 first:
//   python3 -m http.server 8137 --directory .
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
(async () => {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith('--')));
  const [out, size, ...ids] = args.filter((a) => !a.startsWith('--'));
  const [width, height] = size.split('x').map(Number);
  mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width, height }, reducedMotion: flags.has('--reduced') ? 'reduce' : 'no-preference', colorScheme: flags.has('--dark') ? 'dark' : 'light' });
  await ctx.addInitScript(() => { try { localStorage.setItem('mv.morph.speed', 'brisk'); } catch { /* none */ } });
  const errs = [];
  for (const id of ids) {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`${id}: ${e}`));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(`${id}: ${m.text()}`); });
    await p.goto(`http://localhost:8137/#t2/algebra-morph.${id}`, { waitUntil: 'networkidle' });
    await p.waitForSelector(`.mo[data-morph="${id}"][data-compact="false"] .mo-stage .katex`, { timeout: 15000 });
    await p.waitForTimeout(1200);
    const player = p.locator(`.mo[data-morph="${id}"][data-compact="false"]`).first();
    await player.scrollIntoViewIfNeeded();
    if (flags.has('--values')) {
      const v = player.locator('.mo-values');
      if (await v.count()) { await v.click(); await p.waitForTimeout(1500); }
    }
    await player.focus();
    let n = 0;
    const shot = async (tag) => player.screenshot({ path: `${out}/${id}${flags.has('--values') ? '-v' : ''}-${String(n).padStart(2, '0')}${tag}.png` });
    await shot('');
    for (;;) {
      const fwd = player.locator('.mo-fwd');
      if (await fwd.isDisabled()) break;
      await p.keyboard.press('ArrowRight');
      n++;
      if (flags.has('--hold')) { await p.waitForTimeout(250); await shot('-hold'); }
      await p.waitForTimeout(flags.has('--reduced') ? 300 : 1900);
      const label = await player.locator('.mo-act').innerText();
      const size = await player.locator('.mo-stage .mo-cur').first().evaluate((el) => el.style.fontSize).catch(() => '?');
      console.log(`${id} ${n}: [${size}] ${label.replace(/\s+/g, ' ')}`);
      await shot('');
      if (n > 80) break;
    }
    await p.close();
  }
  console.log('errors', errs.length, errs.slice(0, 5));
  await b.close();
})();
