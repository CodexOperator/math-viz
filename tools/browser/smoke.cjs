// Usage: node smoke.cjs <baseURL> [shotDir]
// Opens every station, then the addresses of the layout round (the landing page, the tabs, an open Lab node, the old
// home). Counts console errors, failed requests and shell slips: a bar that is not one thin row, a tab page that is
// not bare, an old page that is.
const { chromium } = require('playwright');
(async () => {
  const base = process.argv[2]; const shots = process.argv[3];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; const failed = [];
  let cur = 'boot';
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${cur}] console: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', e => errors.push(`[${cur}] pageerror: ${String(e).slice(0, 300)}`));
  page.on('requestfailed', r => failed.push(`[${cur}] ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', r => { if (r.status() >= 400) failed.push(`[${cur}] ${r.status()} ${r.url()}`); });
  await page.goto(base, { waitUntil: 'networkidle' });
  const { ids, bare, tabs } = await page.evaluate(async () => {
    const m = await import('./js/registry.js');
    const f = await import('./js/data/focus.js');
    const list = m.ALL_STATIONS || m.STATIONS;
    return { ids: list.map(s => s.id), bare: list.filter(s => s.bare).map(s => s.id), tabs: f.TABS.map(t => ({ id: t.id, route: t.route, experimental: !!t.experimental })) };
  });
  console.log('stations:', ids.length, ids.join(' '));
  const shell = () => page.evaluate(() => {
    const hd = document.getElementById('site-header').getBoundingClientRect();
    const shown = (s) => { const n = document.querySelector(s); return !!n && getComputedStyle(n).display !== 'none'; };
    return {
      title: document.title, h1: (document.querySelector('#view h1, main h1, h1') || {}).textContent || '', len: (document.querySelector('#view') || document.body).innerText.length,
      hash: location.hash, station: document.getElementById('view').dataset.station || '', bare: document.documentElement.dataset.bare === 'true', barH: Math.round(hd.height),
      lit: [...document.querySelectorAll('#tabs .tab[aria-current="page"]')].map(a => a.dataset.tab).join(','), footer: shown('#site-footer'), places: shown('#nav-toggle'),
      overflow: document.scrollingElement.scrollWidth - innerWidth,
    };
  });
  // What the shell must look like on the station now on screen.
  const judge = (info) => {
    const isBare = bare.includes(info.station);
    const tab = tabs.find(t => t.route === info.station);
    if (info.barH < 44 || info.barH > 48) errors.push(`[${cur}] shell: the bar is ${info.barH}px tall`);
    if (info.overflow > 0) errors.push(`[${cur}] shell: the page is ${info.overflow}px wider than the window`);
    if (info.bare !== isBare) errors.push(`[${cur}] shell: data-bare is ${info.bare}, the station ${isBare ? 'is' : 'is not'} bare`);
    if (isBare && (info.footer || info.places)) errors.push(`[${cur}] shell: a bare page shows the footer or the places button`);
    if (!isBare && info.station && !info.footer) errors.push(`[${cur}] shell: an old page lost its footer`);
    const want = tab && !tab.experimental ? tab.id : '';
    if (info.lit !== want) errors.push(`[${cur}] shell: lit tab "${info.lit}", expected "${want}"`);
  };
  for (const id of ids) {
    cur = id;
    await page.evaluate(h => { location.hash = h; }, id);
    await page.waitForTimeout(700);
    const info = await shell();
    judge(info);
    console.log(id.padEnd(18), String(info.len).padStart(6), '|', info.title.slice(0, 60), '|', info.h1.trim().slice(0, 50));
    if (shots) await page.screenshot({ path: `${shots}/${id}.png` });
  }
  // The addresses of the layout round: [address, the station it must show, the address it must end on (or null)].
  const routes = [
    ['', 'one', /^#(t1|t2|all|rh)\/one$/], ['t2', 'one', /^#t2\/one$/], ['all/one', 'one', /^#all\/one/], ['t2/tracks', 'tracks', null], ['t2/turn', 'turn', null],
    ['t2/explore', 'explore', /^#t2\/explore$/], ['t2/explore-flow', 'explore', /^#t2\/explore-flow$/], ['all/explore-staircase', 'explore', /^#all\/explore-staircase$/],
    ['t2/explore-home', 'explore', /^#t2\/explore-home$/], ['rh/explore', 'explore', null], ['t2/home', 'home', /^#t2\/home$/], ['t1/home', 'home', /^#t1\/home$/], ['t2/staircase', 'staircase', null],
  ];
  console.log('\nroutes of the layout round');
  for (const [hash, station, end] of routes) {
    cur = `#${hash}`;
    await page.evaluate(h => { if (h === '') { history.replaceState(null, '', location.pathname); window.dispatchEvent(new HashChangeEvent('hashchange')); } else location.hash = h; }, hash);
    await page.waitForTimeout(900);
    const info = await shell();
    judge(info);
    if (info.station !== station) errors.push(`[${cur}] route: station "${info.station}", expected "${station}"`);
    if (end && !end.test(info.hash)) errors.push(`[${cur}] route: ended on "${info.hash}"`);
    const open = await page.evaluate(() => ({ under: !!document.querySelector('#lab-under'), links: [...document.querySelectorAll('.lab-root .mp-content:not(.is-warm) a.cv-link, #lab-under a.cv-link')].map(a => a.getAttribute('href')) }));
    const node = /explore-(.+)$/.exec(hash);
    if (node && !(open.under && open.links.length === 2 && open.links.every(h => h.endsWith(`/${node[1]}`)))) errors.push(`[${cur}] lab: the open node has no Open link to "${node[1]}" in the map and below it`);
    if (station === 'explore' && !node && open.under) errors.push(`[${cur}] lab: there is a block below the map with no node open`);
    console.log(`#${hash}`.padEnd(24), info.hash.padEnd(26), '| bare', String(info.bare).padEnd(5), '| lit', (info.lit || '-').padEnd(6), '| bar', info.barH);
    if (shots) await page.screenshot({ path: `${shots}/route-${hash.replace(/\W+/g, '_') || 'empty'}.png` });
  }
  console.log('\nERRORS', errors.length); errors.slice(0, 40).forEach(e => console.log(e));
  console.log('\nFAILED', failed.length); failed.slice(0, 40).forEach(e => console.log(e));
  await browser.close();
  process.exit(errors.length || failed.length ? 1 : 0);
})();
