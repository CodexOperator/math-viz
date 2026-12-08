// Usage: node tools/browser/story-behaviour.cjs [--base http://localhost:8136/]
// Checks how one story behaves, not how it looks: reduced motion does not autoplay and steps through finished
// frames, arrow keys move between chapters, a closed fold stops the clock, and the voice switch is off by default.
// NODE_PATH must reach Playwright. Prints one line per check and exits 1 on a failure.
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const bi = args.indexOf('--base');
const base = bi >= 0 ? args[bi + 1] : 'http://localhost:8136/';
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'ok  ' : 'FAIL'}  ${msg}`); if (!c) fails++; };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const reduced of [true, false]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(`${base}#t1/addresses`, { waitUntil: 'networkidle' });
    await p.click('#addresses-story-two-addresses-toggle');
    await p.waitForSelector('#story-two-addresses', { timeout: 8000 });
    const st = () => p.evaluate(() => document.getElementById('story-two-addresses').__story.state());
    await p.waitForTimeout(800);
    const s0 = await st();
    const tag = reduced ? 'reduced motion' : 'full motion';
    ok(!s0.playing, `${tag}: nothing plays on open`);
    const playText = await p.textContent('#story-two-addresses-play');
    if (reduced) ok(/Begin|Next chapter/.test(playText), `${tag}: the button steps ("${playText.trim()}")`);
    await p.click('#story-two-addresses-play');
    await p.waitForTimeout(700);
    const s1 = await st();
    if (reduced) ok(!s1.playing && s1.chapter >= 0, `${tag}: one press shows a finished frame, no clock runs (chapter ${s1.chapter + 1}, playing ${s1.playing})`);
    else ok(s1.playing && s1.t > 0.3, `${tag}: Play runs the clock (t = ${s1.t.toFixed(2)})`);
    // Arrow keys.
    await p.focus('#story-two-addresses');
    const before = (await st()).chapter;
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(200);
    const after = (await st()).chapter;
    ok(after === before + 1, `${tag}: ArrowRight goes to the next chapter (${before + 1} to ${after + 1})`);
    await p.keyboard.press('ArrowLeft');
    await p.waitForTimeout(200);
    ok((await st()).chapter === before, `${tag}: ArrowLeft goes back`);
    // Voice switch: off by default; hidden only when speechSynthesis is missing.
    const voice = await p.evaluate(() => { const el = document.getElementById('story-two-addresses-voice'); return { has: 'speechSynthesis' in window, shown: !!el && !el.hidden, pressed: el && el.getAttribute('aria-pressed') }; });
    ok(voice.has ? voice.shown && voice.pressed !== 'true' : !voice.shown, `${tag}: voice switch ${voice.shown ? 'shown' : 'hidden'}, off by default (speechSynthesis ${voice.has ? 'present' : 'missing'})`);
    // Closing the fold stops the clock.
    if (!reduced) {
      await p.click('#story-two-addresses-play').catch(() => {});
      if (!(await st()).playing) await p.click('#story-two-addresses-play');
      await p.click('#addresses-story-two-addresses-toggle');
      await p.waitForTimeout(300);
      const s2 = await st();
      await p.waitForTimeout(500);
      const s3 = await st();
      ok(!s3.playing && Math.abs(s3.t - s2.t) < 1e-6, `${tag}: a closed fold stops the clock`);
    }
    await ctx.close();
  }
  ok(errs.length === 0, `console errors: ${errs.length} ${errs.slice(0, 3).join(' | ')}`);
  await b.close();
  console.log(`story behaviour: ${fails ? fails + ' failed' : 'all passed'}`);
  process.exit(fails ? 1 : 0);
})();
