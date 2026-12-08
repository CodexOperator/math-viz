// tools/browser/turn.cjs — look at the Turn view (#all/turn) in Chromium: every side, three frames in the middle of a
// turn, an open node, both themes, a phone and a laptop frame; measure frame times while turning.
// Usage: node tools/browser/turn.cjs <shotDir> [port]   (site served with python3 -m http.server <port> --directory .)
// The shell's thin top bar may not be built yet: this script hides the header, menu and footer for the pictures
// (a style added in the page only, never committed), so the map is seen the way the bare tab will show it.
const { chromium } = require('playwright');
const fs = require('fs');

const SIDES = ["round", "algebra", "geometry", "motion", "limit", "structure", "proof"];
const BARE = `#pager-top,header,.site-header,nav.places,#places,footer,.site-footer,#colour-key,.colour-key{display:none!important}
#view,main{padding:0!important;max-width:none!important;margin:0!important}`;

(async () => {
  const out = process.argv[2] || '/tmp/turn-shots';
  const port = process.argv[3] || '8134';
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const errs = [];
  const sizes = [['phone', 390, 844], ['laptop', 1440, 900]];
  const report = {};
  for (const [name, w, hgt] of sizes) {
    for (const theme of name === 'phone' ? ['light', 'dark'] : ['light']) {
      const ctx = await b.newContext({ viewport: { width: w, height: hgt }, deviceScaleFactor: name === 'phone' ? 2 : 1, colorScheme: theme });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(`${name}: ${e}`));
      p.on('console', (m) => { if (m.type() === 'error') errs.push(`${name}: ${m.text()}`); });
      await p.addInitScript(([css]) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, [BARE]);
      await p.goto(`http://localhost:${port}/#all/turn`, { waitUntil: 'networkidle' });
      await p.waitForSelector('.tn-frame canvas', { timeout: 20000 });
      await p.waitForTimeout(1500);
      const tag = `${name}-${theme}`;
      if (theme === 'dark') {
        await p.screenshot({ path: `${out}/${tag}-round.png` });
        // a node open in the dark theme too
        await openOne(p);
        await p.screenshot({ path: `${out}/${tag}-open.png` });
        await ctx.close();
        continue;
      }
      for (const s of SIDES) {
        await p.evaluate((sd) => { location.hash = `#all/turn-${sd}`; }, s);
        await p.waitForTimeout(1600);
        await p.screenshot({ path: `${out}/${tag}-${s}.png` });
      }
      // Mid-turn: from All round to Proof (a large turn), three frames, with frame times.
      await p.evaluate(() => { location.hash = '#all/turn'; });
      await p.waitForTimeout(1500);
      const tSlider = await p.$('.ts-stop:nth-child(7)');
      await p.evaluate(() => { window.__ft = []; let last = performance.now(); const f = (t) => { window.__ft.push(t - last); last = t; if (window.__ft.length < 120) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      await tSlider.click();
      for (const ms of [250, 300, 300]) { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/${tag}-mid-${Date.now() % 100000}.png` }); }
      await p.waitForTimeout(1500);
      const ft = await p.evaluate(() => window.__ft.slice(0, 60));
      const sorted = [...ft].sort((x, y) => x - y);
      report[tag] = { frames: ft.length, median: sorted[Math.floor(sorted.length / 2)].toFixed(1), p90: sorted[Math.floor(sorted.length * 0.9)].toFixed(1), max: sorted[sorted.length - 1].toFixed(1) };
      // Frames at rest: none should be asked for.
      const rest = await p.evaluate(() => new Promise((res) => { let n = 0; const orig = window.requestAnimationFrame; window.requestAnimationFrame = (cb) => { n++; return orig(cb); }; setTimeout(() => { window.requestAnimationFrame = orig; res(n); }, 1500); }));
      report[tag].rafAtRest = rest;
      // A drag by hand: sideways and down, held, then a picture, then let go.
      const box = await p.$eval('.tn-frame', (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
      const sx = box.x + box.w * 0.35; const sy = box.y + box.h * 0.6;
      await p.mouse.move(sx, sy); await p.mouse.down();
      for (let i = 1; i <= 10; i++) { await p.mouse.move(sx - (box.w * 0.12 * i) / 10, sy + 6 * i); await p.waitForTimeout(16); }
      await p.screenshot({ path: `${out}/${tag}-drag.png` });
      await p.mouse.up();
      await p.waitForTimeout(1600);
      await p.screenshot({ path: `${out}/${tag}-after-drag.png` });
      report[tag].afterDrag = await p.evaluate(() => location.hash);
      await openOne(p);
      await p.screenshot({ path: `${out}/${tag}-open.png` });
      report[tag].openHash = await p.evaluate(() => location.hash);
      await p.screenshot({ path: `${out}/${tag}-open-full.png`, fullPage: true });
      // Zoomed in: small items get their labels.
      await p.keyboard.press('Escape');
      await p.waitForTimeout(800);
      await p.evaluate(() => { location.hash = '#all/turn-algebra'; });
      await p.waitForTimeout(1500);
      for (let i = 0; i < 3; i++) { await p.click('button[aria-label="Zoom in"]'); await p.waitForTimeout(400); }
      await p.waitForTimeout(800);
      await p.screenshot({ path: `${out}/${tag}-zoom.png` });
      await ctx.close();
    }
  }
  // Reduced motion: a side change is a jump.
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`reduced: ${e}`));
    await p.addInitScript(([css]) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, [BARE]);
    await p.goto(`http://localhost:${port}/#all/turn`, { waitUntil: 'networkidle' });
    await p.waitForSelector('.tn-frame canvas');
    await p.waitForTimeout(1200);
    await p.click('.ts-stop:nth-child(4)');
    await p.waitForTimeout(120);
    report.reduced = { hash: await p.evaluate(() => location.hash), status: await p.$eval('[role=status]', (e) => e.textContent) };
    await p.screenshot({ path: `${out}/reduced-motion.png` });
    await ctx.close();
  }
  console.log(JSON.stringify(report, null, 1));
  console.log('errors', errs.length, errs.slice(0, 5));
  await b.close();
})();

async function openOne(p) {
  // Tap the label of the first large idea that is on show.
  const pt = await p.evaluate(() => {
    const f = document.querySelector('.tn-frame'); const r = f.getBoundingClientRect();
    const b = [...document.querySelectorAll('.tn-f.is-big')].find((x) => x.isConnected);
    if (!b) return null;
    const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(b.style.transform || '');
    return m ? { x: r.left + Number(m[1]), y: r.top + Number(m[2]) } : null;
  });
  if (pt) await p.mouse.click(pt.x, pt.y);
  await p.waitForTimeout(1500);
}
