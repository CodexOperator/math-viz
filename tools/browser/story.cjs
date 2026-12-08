// Usage: node tools/browser/story.cjs <shotDir> [storyId ...] [--base http://localhost:8136/] [--light] [--wide-only] [--phone-only]
// Opens each story's Watch fold, screenshots several chapters at 390x844 and 1440x900, one mid-drag frame, and a
// played stretch; prints console errors and sideways overflow. NODE_PATH must reach Playwright.
const { chromium } = require('playwright');
const STORIES = { 'two-addresses': 'addresses', 'staircase-roots': 'staircase', 'motion-time': 'mappings', 'zoom-cr': 'derivative', 'shadows-4d': 'graph4d' };
(async () => {
  const args = process.argv.slice(2);
  const out = args[0];
  const flag = (k) => args.includes(k);
  const bi = args.indexOf('--base');
  const base = bi > 0 ? args[bi + 1] : 'http://localhost:8136/';
  const ids = args.slice(1).filter((a, i, all) => !a.startsWith('--') && all[i] !== base);
  const list = ids.length ? ids : Object.keys(STORIES);
  const b = await chromium.launch();
  const sizes = [];
  if (!flag('--wide-only')) sizes.push(['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }]);
  if (!flag('--phone-only')) sizes.push(['wide', { viewport: { width: 1440, height: 900 } }]);
  let errors = 0;
  for (const [name, opt] of sizes) {
    const ctx = await b.newContext({ ...opt, colorScheme: flag('--light') ? 'light' : 'dark' });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    for (const id of list) {
      const st = STORIES[id];
      await p.goto(`${base}#t1/${st}`, { waitUntil: 'networkidle' });
      if (flag('--light')) await p.evaluate(() => { document.documentElement.setAttribute('data-theme', 'light'); document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: 'light' } })); });
      await p.waitForTimeout(600);
      const sum = await p.$(`#${st}-story-${id}-toggle`);
      if (!sum) { console.log(name, id, 'no fold'); errors++; continue; }
      await sum.scrollIntoViewIfNeeded();
      await sum.click();
      await p.waitForSelector(`#story-${id}`, { timeout: 8000 });
      await p.waitForTimeout(300);
      const n = await p.$$eval(`#story-${id} .story-rail-btn`, (x) => x.length);
      const theme = flag('--light') ? 'light' : 'dark';
      for (let i = 0; i < n; i++) {
        await p.click(`#story-${id} .story-rail-btn[data-i="${i}"]`);
        await p.waitForTimeout(150);
        const el = await p.$(`#story-${id}`);
        await el.scrollIntoViewIfNeeded();
        await el.screenshot({ path: `${out}/${id}-${name}-${theme}-c${i + 1}.png` });
        // A drag: grab the first handle and move it.
        const handle = await p.evaluate((sid) => {
          const api = document.getElementById(sid).__story;
          const s = api && api.state();
          for (const k of ['z', 'w', 'th', 'y', 'a', 'z0', 'phi', 'q', 'x', 'yaw', 'view']) { const at = api.handle(k); if (at) return { k, at }; }
          return s ? null : null;
        }, `story-${id}`);
        if (handle && i % 2 === 0) {
          const [x, y] = handle.at;
          await p.mouse.move(x, y);
          await p.mouse.down();
          await p.mouse.move(x + 25, y - 18, { steps: 4 });
          await el.screenshot({ path: `${out}/${id}-${name}-${theme}-c${i + 1}-drag-${handle.k}.png` });
          await p.mouse.up();
          await p.click(`#story-${id}-reset`).catch(() => {});
        }
      }
      // Play a stretch from the start: the clock moves, the chapter text follows.
      await p.click(`#story-${id} .story-rail-btn[data-i="0"]`);
      await p.click(`#story-${id}-play`);
      await p.waitForTimeout(2500);
      const s1 = await p.evaluate((sid) => document.getElementById(sid).__story.state(), `story-${id}`);
      await p.click(`#story-${id}-play`);
      const ow = await p.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
      console.log(name, id, `chapters ${n}`, `played to ${s1.t.toFixed(2)} s (playing ${s1.playing})`, `overflow ${ow}px`);
    }
    console.log(name, 'errors', errs.length, errs.slice(0, 5));
    errors += errs.length;
    await ctx.close();
  }
  await b.close();
  process.exit(errors ? 1 : 0);
})();
