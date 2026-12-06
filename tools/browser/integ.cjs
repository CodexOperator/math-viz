// Usage: node integ.cjs <shotDir>  (site served on http://localhost:8123/)
// Checks that the five explore pieces work together after the merge:
//  1. a procedure step shows both "See it move" and "Watch the algebra", and each opens
//  2. a trick card shows both buttons
//  3. a problem card step shows the extras
//  4. the mind map's Algebra lens colours bubbles and links to the algebra map
//  5. the algebra map opens a node route; the volume and flow places mount
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch();
  for (const [name, opts] of [['desk', { viewport: { width: 1280, height: 800 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext(opts);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const go = async (hash, wait = 1500) => { await p.goto('http://localhost:8123/#' + hash, { waitUntil: 'networkidle' }); await p.waitForTimeout(wait); };
    const btnCount = (re) => p.evaluate((src) => [...document.querySelectorAll('button')].filter((x) => new RegExp(src, 'i').test(x.textContent)).length, re.source);

    // 1. procedures
    await go('t2/procedures');
    const see = await btnCount(/See it move/), alg = await btnCount(/Watch the algebra/);
    console.log(name, 'procedures: see-it-move buttons', see, 'watch-the-algebra buttons', alg);
    const algBtn = p.locator('button', { hasText: /Watch the algebra/i }).first();
    await algBtn.scrollIntoViewIfNeeded(); await algBtn.click(); await p.waitForTimeout(2500);
    const morphOpen = await p.evaluate(() => !!document.querySelector('.mo-layer, [class*="morph"] .katex'));
    console.log(name, 'procedures: morph opened', morphOpen);
    if (name === 'desk') { const box = await algBtn.evaluateHandle((x) => x.closest('li, .proc-step, section, article') || x.parentElement); await box.asElement().screenshot({ path: `${out}/integ-proc-morph-${name}.png` }).catch(() => {}); }
    const seeBtn = p.locator('button', { hasText: /See it move/i }).first();
    await seeBtn.scrollIntoViewIfNeeded(); await seeBtn.click(); await p.waitForTimeout(2000);
    console.log(name, 'procedures: moment canvas', await p.evaluate(() => document.querySelectorAll('canvas').length));

    // 2. tricks
    await go('t2/tricks');
    console.log(name, 'tricks: see', await btnCount(/See it move/), 'algebra', await btnCount(/Watch the algebra/));

    // 3. a problem card (bank) with steps revealed
    await go('t2/bank-rev-seq-1', 2500);
    console.log(name, 'bank card: see', await btnCount(/See it move/), 'algebra', await btnCount(/Watch the algebra/));

    // 4. mind map Algebra lens
    await go('t2/mindmap-geometric-series~algebra', 2500);
    const lens = await p.evaluate(() => {
      const links = [...document.querySelectorAll('a[href*="algebra-"]')].map((a) => a.getAttribute('href'));
      const tones = new Set([...document.querySelectorAll('[style*="--alg-"], [data-family]')].map((x) => x.getAttribute('data-family') || x.getAttribute('style')));
      return { links: links.length, sample: links.slice(0, 3), families: tones.size, grey: document.body.innerText.includes('no algebra link yet') };
    });
    console.log(name, 'mindmap algebra lens', JSON.stringify(lens));
    await p.screenshot({ path: `${out}/integ-lens-${name}.png` });
    if (lens.sample[0]) {
      await go(lens.sample[0].replace(/^#/, ''), 2500);
      console.log(name, 'followed', lens.sample[0], '->', await p.evaluate(() => location.hash), 'h1', await p.evaluate(() => (document.querySelector('h1') || {}).textContent));
      await p.screenshot({ path: `${out}/integ-algebra-node-${name}.png` });
    }

    // 5. the other two places
    for (const r of ['t1/volume-sq-circle', 'all/flow-recip', 'rh/flow', 't2/algebra-thread.inverse']) {
      await go(r, 2500);
      console.log(name, r, 'h1', await p.evaluate(() => (document.querySelector('h1') || {}).textContent), 'overflow', await p.evaluate(() => document.scrollingElement.scrollWidth - innerWidth));
    }
    console.log(name, 'errors', errs.length, errs.slice(0, 4));
    await ctx.close();
  }
  await b.close();
})();
