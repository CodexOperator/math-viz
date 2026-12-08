// tools/browser/tracks.cjs — the Tracks tab in a real browser: screenshots at phone and laptop width, and a few
// things only a browser can tell (the address follows, the arrow keys step, a step reveals, nothing overflows).
//   python3 -m http.server 8133 --directory .
//   node tools/browser/tracks.cjs <out dir> [base url] [--bare]
// --bare hides the header, the menu and the footer and removes #view's padding for the pictures only, to show the
// look the thin top bar will give. Nothing is saved to the site.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const bare = process.argv.includes('--bare');
const out = args[0] || 'tracks-shots';
const base = (args[1] || 'http://localhost:8133/').replace(/\/?$/, '/');
const BARE_CSS = 'body{display:block!important}.stop-pager,.station-links{display:none!important}body>header,.site-header,#site-header,nav#places,#places,.site-nav,footer,.site-footer,#colour-key{display:none!important}#view,main{padding:0!important;margin:0!important;max-width:none!important}html{--bare-h:100dvh}';
const SIZES = { phone: { width: 390, height: 844 }, wide: { width: 1440, height: 900 } };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  const notes = [];
  let fails = 0;
  const ok = (cond, msg) => { if (!cond) fails++; notes.push(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); };

  async function page(size, theme = 'light', reducedMotion = 'no-preference') {
    const ctx = await browser.newContext({ viewport: SIZES[size], colorScheme: theme, reducedMotion, deviceScaleFactor: size === 'phone' ? 2 : 1, hasTouch: size === 'phone' });
    const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`${size}: ${m.text()}`); });
    p.on('pageerror', (e) => errors.push(`${size}: ${e.message}`));
    await p.addInitScript((t) => { try { localStorage.setItem('mv:theme', t); } catch { /* blocked */ } }, theme);
    return { p, ctx };
  }
  async function go(p, hash) {
    await p.goto(`${base}#${hash}`);
    await p.reload();
    await p.waitForSelector('#tracks-frame canvas', { timeout: 20000 });
    if (bare) await p.addStyleTag({ content: BARE_CSS });
    await p.waitForTimeout(1400);
  }
  const shot = async (p, name) => { await p.screenshot({ path: path.join(out, `${name}.png`) }); };
  const settle = (p, ms = 1100) => p.waitForTimeout(ms);
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  for (const size of ['phone', 'wide']) {
    const { p, ctx } = await page(size);
    // 1. nothing open: the page is the map
    await go(p, 'all/tracks');
    await shot(p, `${size}-1-map`);
    ok(await p.locator('#tracks-under').isHidden(), `${size}: nothing below the map while nothing is open`);
    ok((await overflow(p)) <= 0, `${size}: no sideways overflow on the map`);
    const h = await p.evaluate(() => { const w = document.querySelector('.tk-wrap').getBoundingClientRect(); return [Math.round(w.width), Math.round(w.height), innerWidth, innerHeight]; });
    ok(h[0] === h[2] || !bare, `${size}: the map is full width (${h[0]} of ${h[2]})`);
    notes.push(`     ${size}: map box ${h[0]}x${h[1]} in a ${h[2]}x${h[3]} window`);

    // 2. a track open
    await go(p, 'all/tracks-rev-t2');
    await shot(p, `${size}-2-track-open`);
    ok(await p.locator('.mp-content:not(.is-warm) .tk-box [data-act="start"]').isVisible(), `${size}: an open track shows Start`);
    ok(await p.locator('#tracks-under .tk-stopbtn').count() === 23, `${size}: the stop list is repeated below the map (23)`);
    await p.locator('.mp-content:not(.is-warm) .tk-box [data-act="start"]').click();
    await settle(p);
    ok(/tracks-rev-t2\.1$/.test(p.url()), `${size}: Start plays stop 1 and the address follows (${p.url().split('#')[1]})`);

    // 3. playing: a problem stop with a step revealed
    await p.locator('.mp-content:not(.is-warm) .ladder .btn-primary').first().click();
    await p.waitForTimeout(250);
    await p.locator('.mp-content:not(.is-warm) .ladder .btn-primary').first().click();
    await settle(p, 900);
    await shot(p, `${size}-3-playing-step`);
    ok(await p.locator('.mp-content:not(.is-warm) .ladder .step-card').count() === 2, `${size}: two rungs of the reveal are open inside the node`);
    await p.keyboard.press('ArrowRight');
    await settle(p);
    ok(/tracks-rev-t2\.2$/.test(p.url()), `${size}: the right arrow goes to stop 2`);
    await p.locator('.tk-bar-play button').first().click();
    await settle(p);
    ok(/tracks-rev-t2\.1$/.test(p.url()), `${size}: the transport's back button goes to stop 1`);
    ok((await p.locator('#tracks-under .tk-stopbtn[aria-current="step"]').getAttribute('data-stop')) === '1', `${size}: the current stop is marked in the list below`);
    // a tick reaches the store the bank uses
    await p.locator('.mp-content:not(.is-warm) .tk-tick input').check();
    const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('mv:progress2') || '{}'));
    ok(stored['rev-ct-1'] === true, `${size}: ticking Done writes the bank's own tick store`);
    await p.keyboard.press('Escape');
    await settle(p);
    ok(/tracks-rev-t2$/.test(p.url()), `${size}: Escape steps back to the track`);
    ok(/1 of 23 problems done/.test(await p.locator('.mp-content:not(.is-warm) .tk-box .tk-meter').innerText()), `${size}: the track counts the tick`);

    // 4. a procedure track on its first stop
    await go(p, 'all/tracks-p-apply-cif.1');
    await shot(p, `${size}-4-procedure-stop`);

    // 5. the final, each order
    for (const ord of ['t1', 't2', 'new', 'pair']) {
      await go(p, `all/tracks-final~${ord}`);
      await shot(p, `${size}-5-final-${ord}`);
    }
    const n = async () => p.locator('#tracks-under .tk-stopbtn').count();
    ok((await n()) === 23, `${size}: Side by side lists the 23 Test 2 review problems`);
    await p.locator('.mp-content:not(.is-warm) .tk-slider').focus();
    await p.keyboard.press('Home');
    await settle(p, 400);
    ok(/tracks-final~t1$/.test(p.url()) && (await n()) === 75, `${size}: the slider's first stop is Test 1 first, 75 stops, and the address says so`);
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    await settle(p, 400);
    ok(/tracks-final~new$/.test(p.url()) && (await n()) === 74, `${size}: Not ticked yet leaves out the one ticked problem (74)`);

    // 6. Side by side, playing
    await go(p, 'all/tracks-final~pair.15');
    await p.locator('.mp-content:not(.is-warm) .ladder .btn-primary').first().click();
    await settle(p, 700);
    await shot(p, `${size}-6-pair`);
    const cols = await p.evaluate(() => { const a = document.querySelector('.mp-content:not(.is-warm) .tk-pair > :first-child').getBoundingClientRect(); const b = document.querySelector('.mp-content:not(.is-warm) .tk-pair-b').getBoundingClientRect(); return { beside: b.left >= a.right - 1, below: b.top >= a.bottom - 1 }; });
    ok(size === 'wide' ? cols.beside : cols.below, `${size}: the Test 1 partner is ${size === 'wide' ? 'beside' : 'below'} the problem`);
    await p.locator('.mp-content:not(.is-warm) .tk-cand').nth(3).click();
    await settle(p, 700);
    await shot(p, `${size}-6-pair-bridge`);
    ok((await overflow(p)) <= 0, `${size}: no sideways overflow while playing`);
    // the block below the map
    await p.evaluate(() => document.querySelector('#tracks-under').scrollIntoView());
    await settle(p, 500);
    await shot(p, `${size}-7-below`);
    await ctx.close();
  }

  // dark theme, and reduced motion
  for (const size of ['phone', 'wide']) {
    const { p, ctx } = await page(size, 'dark', 'reduce');
    await go(p, 'all/tracks');
    await shot(p, `${size}-dark-1-map`);
    await go(p, 'all/tracks-final~pair.15');
    await shot(p, `${size}-dark-6-pair`);
    await go(p, 't2/tracks');
    await shot(p, `${size}-dark-8-t2-focus`);
    await ctx.close();
  }
  await browser.close();
  for (const l of notes) console.log(l);
  console.log(`tracks.cjs: ${errors.length} console errors, ${fails} failed checks; pictures in ${out}`);
  for (const e of errors.slice(0, 12)) console.log(`  error: ${e}`);
  process.exit(errors.length || fails ? 1 : 0);
})();
