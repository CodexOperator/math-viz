// The Function as a Fluid (#flow): draw a contour with the pointer, close it by snapping, read the integral, send a
// pulse, try the keyboard and the gestures. Run it for both renderers.
//
// Usage: node flow.cjs <baseURL> [shotDir] [query] [rich]
//   node flow.cjs http://localhost:8131/ /tmp/shots                   the standard (CPU) renderer
//   node flow.cjs http://localhost:8131/ /tmp/shots '' rich            rich graphics on: WebGPU, else WebGL2
//   node flow.cjs http://localhost:8131/ /tmp/shots '?gpu=webgl2' rich the WebGL2 path
//   node flow.cjs http://localhost:8131/ /tmp/shots '?gpu=none' rich   rich asked for, no GPU: the CPU fallback
const { chromium } = require('playwright');

(async () => {
  const base = process.argv[2];
  const shots = process.argv[3] || '';
  const query = process.argv[4] || '';
  const rich = process.argv[5] === 'rich';
  const tag = (query.replace(/[^a-z0-9]+/gi, '') || 'default') + (rich ? '-rich' : '');
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu'] });
  const errors = [];
  let fails = 0;
  const ok = (name, pass, detail = '') => { if (!pass) fails += 1; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); };

  async function open(viewport, hash, opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport }, opts));
    if (rich) await ctx.addInitScript(() => { try { localStorage.setItem('mv:render', 'rich'); } catch { /* private */ } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
    page.on('pageerror', (e) => errors.push(`pageerror: ${String(e.stack || e).slice(0, 400)}`));
    await page.goto(`${base}${query}#${hash}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#flow-wrap[data-renderer]');
    await page.evaluate(() => document.querySelector('#flow-wrap').scrollIntoView({ block: 'center' }));
    // the software GPU of a headless browser needs seconds for a frame of 120,000 particles: hold the flow still
    if (rich) await page.evaluate(() => { if (document.querySelector('#flow-wrap').dataset.renderer !== 'cpu') document.querySelector('#flow-play').click(); });
    await page.waitForTimeout(500);
    return { ctx, page };
  }
  // the pixel of a point z, for a window centred on 0 that shows `half` each way in the narrower direction
  async function mapper(page, half) {
    const b = await page.locator('#flow-wrap').boundingBox();
    const hy = half / Math.min(1, b.width / b.height);
    return (re, im) => ({ x: b.x + b.width / 2 + re / hy * (b.height / 2), y: b.y + b.height / 2 - im / hy * (b.height / 2) });
  }
  const loop = (page) => page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const o = document.querySelector('#flow-out-loop');
    const w = document.querySelector('#flow-wrap');
    return { re: Number(o.dataset.re), im: Number(o.dataset.im), closed: o.dataset.closed, text: o.textContent, res: document.querySelector('#flow-out-res').textContent, contour: w.dataset.contour, pulse: Number(w.dataset.pulse || 0), renderer: w.dataset.renderer };
  });
  // a click that does not wait for the page to hold still (the software GPU of a headless browser is slow)
  const press = (page, sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
  const near = (v, re, im, tol = 1e-3) => Math.hypot(v.re - re, v.im - im) < tol;
  const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/flow-${tag}-${name}.png` }); };

  // ----- desktop: mouse -------------------------------------------------------------------------------------------
  {
    const { ctx, page } = await open({ width: 1280, height: 900 }, 'all/flow-recip');
    const px = await mapper(page, 2.2);
    const first = await loop(page);
    console.log(`renderer: ${first.renderer}`);
    ok('opens with a circle around 0 that reads 2πi', first.closed === 'true' && near(first, 0, 2 * Math.PI), first.text);

    await press(page, '#flow-mode-draw');
    await press(page, '#flow-new');
    await press(page, '#flow-tool-line');
    // taps: a start, then three corners
    for (const [re, im] of [[-1, -0.8], [1.1, -0.8], [1.1, 0.9], [-1, 0.9]]) { const p = px(re, im); await page.mouse.click(p.x, p.y); }
    let v = await loop(page);
    ok('three taps make an open path of three lines', v.closed === 'false' && /^M-1~-0\.8_L/.test(v.contour) && v.contour.split('_').length === 4, v.contour);
    // drag a bend from the end towards the start, stop 15 px short of it: it must snap shut
    await press(page, '#flow-tool-bend');
    const end = px(-1, 0.9);
    const start = px(-1, -0.8);
    await page.mouse.move(end.x - 60, end.y + 40);
    await page.mouse.down();
    await page.mouse.move(start.x - 40, start.y - 30, { steps: 6 });
    await page.mouse.move(start.x + 11, start.y - 10, { steps: 6 });
    await page.waitForTimeout(120);
    await shot(page, 'will-close');
    await page.mouse.up();
    v = await loop(page);
    ok('the end snaps onto the start from 15 px away and closes the loop', v.closed === 'true' && /_Z$/.test(v.contour), v.contour);
    ok('∮ 1/z dz around a drawn loop that holds 0 is 2πi (within 1e-3)', near(v, 0, 2 * Math.PI), `${v.re} + ${v.im}i`);
    ok('the residue line agrees', /2πi × \(1\) = 6\.283i/.test(v.res), v.res);
    await page.waitForTimeout(600);
    await shot(page, 'drawn-loop');

    // tap a piece: the numbers popover; type an end point
    const mid = px(0.05, -0.8);
    await page.mouse.click(mid.x, mid.y);
    await page.waitForSelector('.fc-pop');
    const label = await page.getAttribute('.fc-pop', 'aria-label');
    ok('tapping a piece opens its numbers', /Line, piece 1/.test(label), label);
    await shot(page, 'numbers');
    const endRe = page.locator('.fc-pop input[aria-label="End, real part"]');
    await endRe.evaluate((n) => { n.value = '1.5'; n.dispatchEvent(new Event('change', { bubbles: true })); });
    v = await loop(page);
    ok('typing a number moves the corner', /L1\.5~-0\.8/.test(v.contour) && near(v, 0, 2 * Math.PI), v.contour);
    await press(page, '.fc-pop .fc-done');

    // drag the whole loop away from 0: the total drops to 0
    const from = px(0.4, -0.8);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y - 20, { steps: 4 });
    const to = px(0.4 + 0.4, -0.8 + 1.6);
    await page.mouse.move(to.x + 0, to.y, { steps: 8 });
    await page.mouse.up();
    v = await loop(page);
    ok('dragging the loop off the pole: ∮ 1/z dz is 0 (within 1e-3)', v.closed === 'true' && near(v, 0, 0), `${v.re} + ${v.im}i  ${v.contour}`);

    // a loop that misses 0, made of an arc and a line, closed by a tap near the start
    await press(page, '#flow-new');
    await press(page, '#flow-tool-arc');
    let p = px(0.6, 0.5); await page.mouse.click(p.x, p.y);
    p = px(1.6, 0.5); await page.mouse.click(p.x, p.y);
    await press(page, '#flow-tool-line');
    p = px(1.1, 1.3); await page.mouse.click(p.x, p.y);
    p = px(0.6, 0.5); await page.mouse.click(p.x + 16, p.y - 6);
    v = await loop(page);
    ok('a tap 17 px from the start closes the loop', v.closed === 'true', v.contour);
    ok('∮ 1/z dz around a loop that misses 0 is 0 (within 1e-3)', near(v, 0, 0), `${v.re} + ${v.im}i`);
    ok('the residue line says no pole inside', /no marked pole inside/.test(v.res), v.res);

    // a full circle around 0, clockwise by the popover: -2πi
    await press(page, '#flow-new');
    await press(page, '#flow-tool-circle');
    const a = px(-1, 0);
    const b2 = px(1, 0);
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b2.x, b2.y, { steps: 6 }); await page.mouse.up();
    v = await loop(page);
    ok('dragging the circle tool makes a full circle: 2πi', v.closed === 'true' && near(v, 0, 2 * Math.PI), v.contour);
    const top = px(0, 1);
    await page.mouse.click(top.x, top.y);
    await page.waitForSelector('.fc-pop');
    await press(page, '.fc-pop button[aria-label="Flip the direction of this circle"]');
    v = await loop(page);
    ok('flipping the circle gives −2πi', near(v, 0, -2 * Math.PI), `${v.re} + ${v.im}i`);
    await press(page, '.fc-pop .fc-done');

    // keyboard: a square by the A key, closed by C
    await press(page, '#flow-new');
    await press(page, '#flow-tool-line');
    await page.evaluate(() => document.querySelector('#flow-wrap').focus());
    for (let k = 0; k < 3; k++) await page.keyboard.press('a');
    await page.keyboard.press('c');
    v = await loop(page);
    ok('keyboard: A three times and C make a closed loop of four lines', v.closed === 'true' && v.contour.split('_').length === 6, v.contour);

    // pulse
    await press(page, '#flow-mode-pulse');
    await press(page, '#flow-pulse-fire');
    await page.waitForTimeout(250);
    v = await loop(page);
    ok('a pulse releases dots', v.pulse > 100, `${v.pulse} dots`);
    await press(page, '#flow-pulse-carry');
    await press(page, '#flow-pulse-carry-map');
    await press(page, '#flow-pulse-shape');
    await press(page, '#flow-pulse-shape-disk');
    p = px(-0.9, 0.7);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(1300);
    v = await loop(page);
    ok('a tap in Pulse mode sends a disk from that point', v.pulse > 800, `${v.pulse} dots`);
    await shot(page, 'pulse-map');
    const cap = await page.textContent('#flow-caption');
    ok('the caption says what the dots mean', /travels from z to f\(z\)/.test(cap), cap);
    await press(page, '#flow-pulse-carry');
    await press(page, '#flow-pulse-carry-deriv');
    await press(page, '#flow-pulse-fire');
    await page.waitForTimeout(1200);
    await shot(page, 'pulse-deriv');
    ok('the f′ caption gives the turn and the stretch', /turn .*°, stretch ×/.test(await page.textContent('#flow-caption')), await page.textContent('#flow-caption'));

    // wheel: a trackpad pinch (ctrl + wheel) zooms; two fingers move the window once the picture has the focus
    await press(page, '#flow-mode-look');
    await page.evaluate(() => document.querySelector('#flow-wrap').focus());
    const view = () => page.evaluate(() => document.querySelector('#flow-wrap').dataset.view.split(',').map(Number));
    const wheel = (init) => page.evaluate((o) => {
      const w = document.querySelector('#flow-wrap');
      const r = w.getBoundingClientRect();
      w.dispatchEvent(new WheelEvent('wheel', Object.assign({ bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }, o)));
    }, init);
    const v0 = await view();
    await wheel({ deltaX: 30, deltaY: 20 });                       // two fingers on a trackpad
    const v1 = await view();
    ok('trackpad: two fingers move the window', v1[0] > v0[0] && v1[1] < v0[1] && v1[2] === v0[2], `${v0} -> ${v1}`);
    await wheel({ deltaY: -30, ctrlKey: true });                   // a pinch on a trackpad
    const v2 = await view();
    ok('trackpad: a pinch (ctrl + wheel) zooms in', v2[2] < v1[2], `${v1[2]} -> ${v2[2]}`);
    // two fingers on a touch screen: spread them and the picture zooms in
    const pinch = (type, id, x, y) => page.evaluate(([t, i, dx, dy]) => {
      const w = document.querySelector('#flow-wrap');
      const r = w.getBoundingClientRect();
      w.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: i, pointerType: 'touch', isPrimary: i === 11, clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height * 0.75 + dy }));
    }, [type, id, x, y]);
    await pinch('pointerdown', 11, -40, 0);
    await pinch('pointerdown', 12, 40, 0);
    await pinch('pointermove', 11, -80, 0);
    await pinch('pointermove', 12, 80, 0);
    await pinch('pointerup', 11, -80, 0);
    await pinch('pointerup', 12, 80, 0);
    const v3 = await view();
    ok('touch: spreading two fingers zooms in about two times', Math.abs(v2[2] / v3[2] - 2) < 0.05, `${v2[2]} -> ${v3[2]}`);
    await page.waitForTimeout(80);
    await shot(page, 'look');
    await ctx.close();
  }

  // ----- phone: touch ---------------------------------------------------------------------------------------------
  {
    const { ctx, page } = await open({ width: 390, height: 844 }, 'all/flow-recip', { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const px = await mapper(page, 2.2);
    await press(page, '#flow-mode-draw');
    await press(page, '#flow-new');
    for (const [re, im] of [[-1.2, -1], [1.2, -1], [0, 1.3]]) { const p = px(re, im); await page.touchscreen.tap(p.x, p.y); }
    const s = px(-1.2, -1);
    await page.touchscreen.tap(s.x + 12, s.y + 12);
    const v = await loop(page);
    ok('phone: three taps and a tap near the start close a triangle around 0: 2πi', v.closed === 'true' && near(v, 0, 2 * Math.PI), `${v.re} + ${v.im}i  ${v.contour}`);
    await page.waitForTimeout(700);
    await shot(page, 'phone-draw');
    const small = await page.evaluate(() => [...document.querySelectorAll('#flow-wrap button, #flow-wrap [role="slider"]')].filter((b) => b.offsetParent && (b.offsetWidth < 43.5 || b.offsetHeight < 43.5)).map((b) => `${b.id} ${b.offsetWidth}x${b.offsetHeight}`));
    ok('phone: every control in the picture is at least 44 px', small.length === 0, small.join(', '));
    const p = px(0.6, -1);
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForSelector('.fc-pop');
    await shot(page, 'phone-numbers');
    await press(page, '.fc-pop .fc-done');
    await press(page, '#flow-mode-pulse');
    await press(page, '#flow-pulse-shape');
    await press(page, '#flow-pulse-shape-inside');
    await press(page, '#flow-pulse-fire');
    await page.waitForTimeout(900);
    const w = await loop(page);
    ok('phone: a pulse from the inside of the loop', w.pulse > 300, `${w.pulse} dots`);
    await shot(page, 'phone-pulse');
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok('phone: no sideways overflow', over <= 0, `${over}px`);
    await ctx.close();
  }

  // ----- routes -----------------------------------------------------------------------------------------------------
  {
    const { ctx, page } = await open({ width: 1100, height: 800 }, 'rh/flow-zeta');
    let v = await loop(page);
    ok('#rh/flow-zeta opens ζ with a loop around its first zero: 0', v.closed === 'true' && near(v, 0, 0, 1e-6), v.text);
    await page.evaluate(() => { location.hash = '#t2/flow-lorentz~M0~2_O0~1~1'; });
    await page.waitForFunction(() => { const w = document.querySelector('#flow-wrap[data-renderer]'); return !!w && w.dataset.contour === 'M0~2_O0~1~1'; }, null, { timeout: 30000 }).catch(() => {});
    v = await loop(page);
    ok('#flow-lorentz~<contour> opens the contour: the circle about i collects π', near(v, Math.PI, 0, 1e-6), v.text);
    await page.evaluate(() => { location.hash = '#flow'; });
    const plain = await page.waitForFunction(() => { const w = document.querySelector('#flow-wrap[data-renderer]'); return !!w && /^M/.test(w.dataset.contour || '') && w.dataset.contour !== 'M0~2_O0~1~1'; }, null, { timeout: 30000 }).then(() => true, () => false);
    ok('#flow mounts with its own loop', plain);
    await ctx.close();
  }

  // ----- the verdict, the fields and Listen ------------------------------------------------------------------------
  for (const [vw, vh] of [[390, 844], [1440, 900]]) {
    const cases = [
      ['M1~0_O0~0~1_Z', 'away', 'a loop round the pole of 1/z does not come home'],
      ['M1.8~0.6_O1.2~0.6~1_Z', 'home', 'a loop away from the pole comes home'],
      ['M1.6~0_O0.8~0~1_Z', 'undefined', 'a loop through the pole is not defined'],
      ['M-1.5~0_L1.5~0', 'undefined', 'a segment through the pole is not defined'],
      ['M-1.2~-0.8_Q0.5~-0.6~1.2~0.9', 'open', 'an open path gets no verdict'],
    ];
    const { ctx, page } = await open({ width: vw, height: vh }, `t2/flow-recip~${cases[0][0]}`);
    for (const [code, want, name] of cases) {
      await page.evaluate((c) => { location.hash = `#t2/flow-recip~${c}`; }, code);
      await page.waitForFunction((c) => { const w = document.querySelector('#flow-wrap[data-renderer]'); return !!w && w.dataset.contour === c; }, code, { timeout: 30000 }).catch(() => {});
      const got = await page.evaluate(() => ({ v: document.querySelector('#flow-wrap').dataset.verdict, line: document.querySelector('#flow-out-verdict').textContent }));
      ok(`${vw}px: ${name}`, got.v === want, `${got.v}: ${got.line}`);
    }
    const f0 = await page.evaluate(() => ({ field: document.querySelector('#flow-wrap').dataset.field, pressed: document.querySelector('#flow-field-polya').getAttribute('aria-pressed') }));
    ok(`${vw}px: the Pólya field is the default`, f0.field === 'polya' && f0.pressed === 'true', JSON.stringify(f0));
    await press(page, '#flow-field-newton');
    const f1 = await page.evaluate(() => ({ field: document.querySelector('#flow-wrap').dataset.field, cap: document.querySelector('#flow-caption-text').textContent }));
    ok(`${vw}px: Newton is one tap, and the caption says what it shows`, f1.field === 'newton' && /zeros/.test(f1.cap), f1.cap);
    await press(page, '#flow-field-polya');
    await press(page, '#flow-feel');
    const feel = await page.evaluate(() => document.querySelector('#flow-feel').getAttribute('aria-pressed'));
    ok(`${vw}px: Listen is off until pressed, then on`, feel === 'true');
    await press(page, '#flow-feel');
    // no two controls in the picture overlap
    const clash = await page.evaluate(() => {
      const els = [...document.querySelectorAll('#flow-wrap .flow-ui .flow-tool, #flow-wrap .fd-dial')].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none' && !e.closest('[hidden]'));
      const rs = els.map((e) => [e.id || e.className, e.getBoundingClientRect()]);
      const out = [];
      for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
        const a = rs[i][1]; const b = rs[j][1];
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > 2 && iy > 2) out.push(`${rs[i][0]} / ${rs[j][0]}`);
      }
      return out;
    });
    ok(`${vw}px: no two controls in the picture overlap`, clash.length === 0, clash.join(', '));
    await shot(page, `verdict-${vw}`);
    await ctx.close();
  }

  console.log(`\nFAILED CHECKS ${fails}`);
  console.log(`ERRORS ${errors.length}`);
  errors.slice(0, 20).forEach((e) => console.log(e));
  await browser.close();
  process.exit(fails || errors.length ? 1 : 0);
})();
