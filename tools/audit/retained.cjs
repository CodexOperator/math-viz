// tools/audit/retained.cjs — is a station's page still in memory after the reader has left it?
//
//   NODE_PATH=<dir with playwright> node tools/audit/retained.cjs <base> <focus/route> [--home t2/home] [--block file.js,file.js] [--visits 4]
//
// Visits the route a few times, keeps a WeakRef to each visit's <section>, forces a garbage collection and prints
// which sections survived ("1") and which were freed ("0"). The last visit may survive for honest reasons (the
// browser keeps the last focused element); earlier ones should not. --block aborts the request for a module, to find
// the one that holds on (the station must still mount without it, so this suits optional add-ons such as media.js).
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) || 'http://localhost:8155/';
const route = args.find((a) => !a.startsWith('--') && !/^https?:/.test(a) && a.includes('/')) || 't1/roots';
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : args[i + 1]; };
const block = String(opt('block', '')).split(',').filter(Boolean);
const home = opt('home', 't2/home');
const visits = Number(opt('visits', 4));
(async () => {
  const browser = await chromium.launch({ args: process.env.AUDIT_FLAGS ? ['--enable-unsafe-webgpu', '--js-flags=--expose-gc', '--autoplay-policy=no-user-gesture-required'] : ['--js-flags=--expose-gc'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (process.env.AUDIT_INST) await context.addInitScript({ path: require('path').join(__dirname, 'lib', 'instrument.js') });
  const page = await context.newPage();
  if (process.env.AUDIT_CONSOLE) page.on('console', () => {});
  for (const b of block) await page.route('**/' + b, (r) => r.abort());
  const cdp = await context.newCDPSession(page); await cdp.send('Performance.enable');
  await page.goto(base + '#' + home, { waitUntil: 'networkidle' });
  await page.evaluate(() => { window.__refs = []; });
  const go = async (h, w) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(w); };
  for (let i = 0; i < visits; i++) {
    await go('#' + route, 600);
    await page.evaluate(() => window.__refs.push(new WeakRef(document.querySelector('#view > section'))));
    await go('#' + home, 300);
  }
  await page.waitForTimeout(500);
  for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(150); }
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const alive = await page.evaluate(() => window.__refs.map((r) => (r.deref() ? 1 : 0)).join(''));
  console.log(route.padEnd(26), 'home', home, 'blocked', JSON.stringify(block), 'sections alive', alive, 'nodes', m.Nodes, 'listeners', m.JSEventListeners);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
