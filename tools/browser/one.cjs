// The One Map as a bare, whole-page map: screenshots at phone and laptop width, and a few measured checks.
// Usage: node one.cjs <baseURL> <shotDir> [--css <file>] [--only phone|laptop]
//   --css <file>  a stylesheet to add to the page (to stand in for a shell that is not built yet)
// It prints, for each state: what is visible outside the map, whether any two controls on the map overlap, the
// height of the map against the window, and how many animation frames ran in one second at rest.
const { chromium } = require('playwright');
const fs = require('fs');

const args = process.argv.slice(2);
const base = (args[0] || 'http://localhost:8132/').replace(/#.*$/, '');
const out = args[1] || '.';
const cssFile = args.includes('--css') ? args[args.indexOf('--css') + 1] : '';
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
const extraCss = cssFile ? fs.readFileSync(cssFile, 'utf8') : '';
const SIZES = [{ name: 'phone', width: 390, height: 844, touch: true }, { name: 'laptop', width: 1440, height: 900, touch: false }].filter((s) => !only || s.name === only);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  let fails = 0;
  for (const size of SIZES) for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch, isMobile: size.touch, deviceScaleFactor: size.touch ? 2 : 1 });
    await ctx.addInitScript((t) => {
      try { localStorage.setItem('mv:theme', t); } catch { /* private */ }
      const raf = window.requestAnimationFrame.bind(window);
      window.__frames = 0;
      window.requestAnimationFrame = (f) => raf((x) => { window.__frames++; f(x); });
    }, theme);
    const page = await ctx.newPage();
    let cur = '';
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${size.name} ${theme} ${cur}] ${m.text().slice(0, 240)}`); });
    page.on('pageerror', (e) => errors.push(`[${size.name} ${theme} ${cur}] pageerror ${String(e).slice(0, 240)}`));
    const go = async (hash) => {
      cur = hash;
      await page.goto('about:blank');
      await page.goto(`${base}#${hash}`, { waitUntil: 'networkidle' });
      if (extraCss) await page.addStyleTag({ content: extraCss });
      await page.waitForSelector('#one-frame canvas', { timeout: 15000 });
      await page.waitForTimeout(1600);
    };
    const measure = () => page.evaluate(async () => {
      const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
      const wrap = document.querySelector('.one-wrap');
      const root = document.querySelector('.one-root');
      const outside = [...root.children].filter((e) => e !== wrap && !e.classList.contains('sr-only') && vis(e)).map((e) => e.className);
      const ctl = [...wrap.querySelectorAll('.ts, .one-find, .one-search, .mc-btn, .mc-lod, .mc-ent')].filter((e) => vis(e) && !e.closest('.mc-lod .mc-btn') && !(e.classList.contains('mc-btn') && e.closest('.mc-lod')));
      const hit = [];
      for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
        const a = ctl[i].getBoundingClientRect(); const b = ctl[j].getBoundingClientRect();
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) hit.push(`${ctl[i].className} x ${ctl[j].className}`);
      }
      const off = ctl.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map((e) => e.className);
      const small = matchMedia('(max-width: 47.99rem)').matches ? ctl.filter((e) => e.matches('.ts, .one-find, .mc-btn') && e.getBoundingClientRect().height < 43.5).map((e) => e.className) : [];
      const r = wrap.getBoundingClientRect();
      // Frames in one second. A map that is still settling (fonts, a line finding its way) gets two more seconds first.
      let frames = 0;
      for (let k = 0; k < 3; k++) { window.__frames = 0; await new Promise((res) => setTimeout(res, 1000)); frames = window.__frames; if (!frames) break; }
      return { outside, overlaps: hit, offscreen: off, small, mapW: Math.round(r.width), mapH: Math.round(r.height), win: `${innerWidth}x${innerHeight}`, sideways: document.scrollingElement.scrollWidth - innerWidth, frames, hash: location.hash };
    });
    const shot = async (name, expect = {}) => {
      const m = await measure();
      const bad = [];
      if (m.overlaps.length) bad.push(`controls overlap: ${m.overlaps.join('; ')}`);
      if (m.offscreen.length) bad.push(`controls off the side: ${m.offscreen.join('; ')}`);
      if (m.small.length) bad.push(`targets under 44 px: ${m.small.join('; ')}`);
      if (m.sideways > 0) bad.push(`sideways overflow ${m.sideways}px`);
      if (expect.bare && m.outside.length) bad.push(`outside the map: ${m.outside.join('; ')}`);
      if (expect.under && !m.outside.length) bad.push('the block below the map is missing');
      if (expect.rest && m.frames > 0) bad.push(`${m.frames} frames at rest`);
      fails += bad.length;
      console.log(`${size.name} ${theme} ${name}: map ${m.mapW}x${m.mapH} in ${m.win}, outside [${m.outside.join(', ')}], frames at rest ${m.frames}, ${m.hash}${bad.length ? `\n   FAIL ${bad.join('\n   FAIL ')}` : ''}`);
      await page.screenshot({ path: `${out}/one-${size.name}-${theme}-${name}.png` });
    };
    const key = async (sel, k) => { await page.focus(sel); await page.keyboard.press(k); await page.waitForTimeout(2200); };

    await go('all/one');
    await shot('bare', { bare: true, rest: true });
    if (theme === 'light') {
      // The sort slider: keys, then (laptop) a tap on a word, (phone) a tap on the right half.
      await key('#one-sort', 'ArrowRight');
      await shot('sort-kind', { bare: true, rest: true });
      const box = await page.locator('#one-sort').boundingBox();
      if (size.touch) await page.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height / 2);
      else { const w = await page.locator('#one-sort .ts-stop').nth(3).boundingBox(); await page.mouse.click(w.x + w.width / 2, w.y + w.height / 2); }
      await page.waitForTimeout(1700);
      await shot(size.touch ? 'sort-source' : 'sort-form', { bare: true, rest: true });
      await key('#one-sort', 'End');
      await shot('sort-place', { bare: true, rest: true });
      await key('#one-sort', 'Home');
      // The show slider: Forms alone, then Flat.
      for (let i = 0; i < 3; i++) await key('#one-show', 'ArrowRight');
      await shot('show-forms', { bare: true, rest: true });
      await key('#one-sort', 'ArrowRight'); await key('#one-sort', 'ArrowRight'); await key('#one-sort', 'ArrowRight');
      await shot('show-forms-by-form', { bare: true, rest: true });
      await key('#one-sort', 'Home');
      await key('#one-show', 'End');
      await shot('show-flat', { bare: true, rest: true });
      await key('#one-show', 'Home');
      // More controls, then the search.
      await page.click('#one-more'); await page.waitForTimeout(300);
      await shot('more', { bare: true });
      await page.click('#one-more');
      await page.click('#one-find'); await page.keyboard.type('cauchy'); await page.waitForTimeout(400);
      await shot('search', { bare: true });
      await page.keyboard.press('Enter'); await page.waitForTimeout(2200);
      await shot('search-picked', { under: true });
      await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
      await shot('closed-again', { bare: true, rest: true });
    }
    await go('all/one-topic.c-cauchy-goursat');
    await shot('item', { under: true });
    await go('t2/one-topic.q-rev-ct-1');
    await shot('problem', { under: true });
    await go('t2/one-topic.q-rev-ct-1.2');
    await shot('walk', { under: true });
    const hops = await page.locator('.one-frame .cv-hop:visible, .one-wrap .one-path button:visible').count();
    console.log(`   step controls in the walk-through bubble: ${hops} buttons`);
    if (hops !== 2) { fails++; console.log('   FAIL expected one pair of next and back buttons'); }
    await ctx.close();
  }
  console.log(`errors ${errors.length}`); errors.slice(0, 20).forEach((e) => console.log(`  ${e}`));
  console.log(fails || errors.length ? `FAILED: ${fails} layout failures, ${errors.length} console errors` : 'one.cjs: all states pass');
  await browser.close();
  process.exit(fails || errors.length ? 1 : 0);
})();
