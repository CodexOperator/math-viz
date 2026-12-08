// tools/check-shell.mjs — the shell contract of the layout round, checked in Node (no browser).
//   node tools/check-shell.mjs [--quiet]
//
//   1. every tab of TABS (js/data/focus.js) opens a registered bare station, and lights on it; only Turn is experimental;
//   2. every focus lists every tab station, so changing focus on a tab page stays on that tab;
//   3. every station of every focus is a node of the Lab tree of that focus (js/data/lab-tree.js), exactly once; the
//      tab stations are the only ones left out, and every node is a station of that focus;
//   4. the empty address resolves to the Map tab ('one') in every focus, and 'home' is still the old home page;
//   5. parseRoute (js/app.js) still parses the old addresses;
//   6. the shell files hold the pieces of the contract: data-bare, --bare-h, the store key and the event.
// Prints one summary line. Exit code 1 when a check fails.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

let n = 0;
const fails = [];
const ok = (cond, msg) => { n++; if (!cond) fails.push(msg); };

const focus = await import('../js/data/focus.js');
const registry = await import('../js/registry.js');
const plan = await import('../js/data/plan.js');
const lab = await import('../js/data/lab-tree.js');
const core = await import('../js/core/focus.js');
const app = await import('../js/app.js');

const { TABS, FOCUS_IDS, focusStations, focusById } = focus;
const { stationById, ALL_STATIONS } = registry;

// ---- 1. the tabs
ok(TABS.length >= 3, 'TABS has fewer than three tabs');
ok(JSON.stringify(TABS.slice(0, 3).map((t) => t.id)) === JSON.stringify(['map', 'tracks', 'lab']), 'the first three tabs are not Map, Tracks, Lab');
ok(new Set(TABS.map((t) => t.id)).size === TABS.length, 'two tabs share an id');
ok(new Set(TABS.map((t) => t.route)).size === TABS.length, 'two tabs share a route');
for (const t of TABS) {
  const st = stationById(t.route);
  ok(!!st, `tab ${t.id}: its route '${t.route}' is not a registered station`);
  ok(!!st && st.bare === true, `tab ${t.id}: station '${t.route}' is not bare`);
  ok(Array.isArray(t.match) && t.match.includes(t.route), `tab ${t.id}: its own route does not light it`);
  for (const m of t.match || []) ok(!!stationById(m), `tab ${t.id}: match '${m}' is not a station`);
  ok(typeof t.label === 'string' && t.label.length > 0 && t.label.length <= 8, `tab ${t.id}: its label must be short for a 360px bar`);
  ok(focus.tabFor(t.route) === t, `tabFor('${t.route}') is not the ${t.id} tab`);
  ok(!!st && !!plan && (plan.planFor({ focus: 't2', station: t.route }) === null || Array.isArray(plan.planFor({ focus: 't2', station: t.route }))), `tab ${t.id}: no data plan`);
}
ok(TABS.filter((t) => t.experimental).map((t) => t.id).join() === 'turn', 'Turn must be the one experimental tab');
ok(focus.tabFor('staircase') === null && focus.tabFor('home') === null && focus.tabFor('lab') === null, 'an old page lights a tab');
ok(ALL_STATIONS.filter((s) => s.bare).every((s) => TABS.some((t) => t.route === s.id)), 'a bare station is not a tab');
ok(focus.LANDING === 'one', "the landing route is not 'one'");
ok(focus.EXPERIMENTAL_STORE_KEY === 'experimental' && focus.EXPERIMENTAL_EVENT === 'mv:experimental', 'the experimental store key or event name changed');
ok(plan.planFor({ focus: 't2', station: 'explore' }) === null, 'the Lab tab should load no course data');

// ---- 2 and 3. each focus: the tabs are there; the Lab tree holds everything else
const tabIds = new Set(TABS.map((t) => t.route));
for (const id of FOCUS_IDS) {
  const stations = focusStations(id);
  for (const t of TABS) ok(stations.includes(t.route), `focus ${id} does not list the tab station '${t.route}'`);
  const tree = lab.labTree(id);
  const leaves = lab.labLeaves(tree);
  const ids = leaves.map((l) => l.id);
  ok(tree.length >= 3, `focus ${id}: the Lab tree has fewer than three groups`);
  ok(new Set(ids).size === ids.length, `focus ${id}: a station is in the Lab tree twice`);
  for (const s of stations) {
    if (tabIds.has(s)) { ok(!ids.includes(s), `focus ${id}: the tab station '${s}' is a Lab node`); continue; }
    ok(ids.includes(s), `focus ${id}: station '${s}' is not a node of the Lab tree`);
  }
  for (const l of leaves) {
    ok(stations.includes(l.station) && !!stationById(l.station), `focus ${id}: Lab node '${l.id}' is not a station of the focus`);
    ok(typeof l.title === 'string' && l.title.length > 0, `focus ${id}: Lab node '${l.id}' has no title`);
    ok(typeof l.summary === 'string' && l.summary.length > 0, `focus ${id}: Lab node '${l.id}' has no summary`);
    ok(lab.labPath(tree, l.station).length >= 1, `focus ${id}: Lab node '${l.id}' is in no group`);
    // 'explore-<id>' must come back to the Lab with that node named.
    const r = app.parseRoute(`explore-${l.id}`);
    ok(r.station === 'explore' && r.preset && r.preset.token === l.id, `focus ${id}: 'explore-${l.id}' does not open that node`);
  }
  const groups = [];
  const walk = (g) => { if (g.kids) { groups.push(g); g.kids.forEach(walk); } };
  tree.forEach(walk);
  ok(new Set(groups.map((g) => g.id)).size === groups.length, `focus ${id}: two Lab groups share an id`);
  ok(groups.every((g) => g.kids.length > 0 && g.title), `focus ${id}: an empty or nameless Lab group`);
  ok(groups.every((g) => !ids.includes(g.id)), `focus ${id}: a Lab group id is also a station id`);
  const titles = tree.map((g) => g.title);
  for (const want of ['Course pictures', 'Toolkit', 'Experiments', 'Front pages']) ok(titles.includes(want), `focus ${id}: the Lab tree has no "${want}" group`);
  const home = leaves.find((l) => l.id === 'home');
  ok(!!home && home.group === 'Front pages' && home.title === focusById(id).title, `focus ${id}: the old home is not under Front pages with the focus title`);
}

// ---- 4. the landing page
{
  const r = app.parseRoute('');
  ok(r.station === 'one' && r.preset === null, "parseRoute('') is not the Map tab");
  ok(app.parseRoute('#').station === 'one', "parseRoute('#') is not the Map tab");
  for (const id of FOCUS_IDS) {
    const sp = core.splitHash(`#${id}`);
    ok(sp.focus === id && app.parseRoute(sp.route).station === 'one', `'#${id}' does not land on the Map tab`);
    const sp2 = core.splitHash(`#${id}/`);
    ok(sp2.focus === id && app.parseRoute(sp2.route).station === 'one', `'#${id}/' does not land on the Map tab`);
    ok(core.joinHash(id, focus.LANDING) === `#${id}/one`, `the landing address of ${id} is not '#${id}/one'`);
    const h = core.splitHash(`#${id}/home`);
    ok(app.parseRoute(h.route).station === 'home', `'#${id}/home' is no longer the old home page`);
    ok(core.resolveFocus({ hashFocus: id, stationId: 'one' }) === id, `focus ${id} does not keep the Map tab`);
  }
}

// ---- 5. the old addresses
{
  const same = (hash, station, preset) => {
    const r = app.parseRoute(hash);
    ok(r.station === station, `parseRoute('${hash}'): station ${r.station}, expected ${station}`);
    ok(JSON.stringify(r.preset) === JSON.stringify(preset), `parseRoute('${hash}'): preset ${JSON.stringify(r.preset)}, expected ${JSON.stringify(preset)}`);
  };
  same('#roots', 'roots', null);
  same('home', 'home', null);
  same('#staircase', 'staircase', null);
  same('#Roots', 'roots', null);
  same('#problem-1-4-2', 'roots', { kind: 'problem', id: '1.4.2' });
  same('#problem-P3', 'linear', { kind: 'problem', id: 'P3' });
  same('#problem-p3', 'linear', { kind: 'problem', id: 'P3' });
  same('#topic-T2-4', 'staircase', { kind: 'topic', id: 'T2.4' });
  same('#tricks-ml', 'tricks', { kind: 'token', token: 'ml' });
  same('#bank-t1-1-4-2', 'bank', { kind: 'token', token: 't1-1-4-2' });
  same('#principal-root-x', 'principal-root', { kind: 'token', token: 'x' });
  same('#volume-sqrt-circle', 'volume', { kind: 'token', token: 'sqrt-circle' });
  same('#flow-zeta', 'flow', { kind: 'token', token: 'zeta' });
  same('#one-topic', 'one', { kind: 'token', token: 'topic' });
  same('#explore', 'explore', null);
  same('#explore-flow', 'explore', { kind: 'token', token: 'flow' });
  same('#lab', 'lab', null);
  same('#tracks', 'tracks', null);
  same('#turn', 'turn', null);
  same('#mindmap-cif~motion', 'mindmap', { kind: 'token', token: 'cif~motion' });
  same('#no-such-thing', null, null);
  same('#a b', null, null);
  same(`#${'x'.repeat(200)}`, null, null);
  for (const st of ALL_STATIONS) ok(app.parseRoute(`#${st.id}`).station === st.id, `parseRoute('#${st.id}') does not find the station`);
  const sp = core.splitHash('#t2/exp');
  ok(sp.focus === 't2' && sp.route === 'exp', "splitHash('#t2/exp') changed");
  ok(core.splitHash('#roots').focus === null && core.splitHash('#roots').route === 'roots', "splitHash('#roots') changed");
}

// ---- 6. the shell files carry the contract
{
  const html = read('index.html');
  const appSrc = read('js/app.js');
  const shell = read('css/shell.css');
  const theme = read('css/theme.css');
  const comp = read('css/components.css');
  const menu = read('js/core/settings-menu.js');
  const explore = read('js/stations/explore.js');
  ok(/id="tabs"/.test(html) && /id="focus-switch"/.test(html) && /id="focus-pick"/.test(html) && /id="theme-toggle"/.test(html) && /id="settings-toggle"/.test(html), 'index.html: the bar is missing a piece (tabs, focus, theme, picture and sound)');
  ok(/id="skip-link"/.test(html) && /id="route-status"[^>]*aria-live="polite"/.test(html) && /<main id="view" tabindex="-1">/.test(html), 'index.html: the skip link, #route-status or #view changed');
  ok(!/site-title-text/.test(html), 'index.html: the long title text is back in the bar');
  ok(/setAttribute\('data-bare', 'true'\)/.test(html), 'index.html does not mark a tab page before first paint');
  ok(/setAttribute\('data-bare', 'true'\)/.test(appSrc) && /removeAttribute\('data-bare'\)/.test(appSrc), 'js/app.js does not set and clear data-bare');
  ok(/--bare-h:\s*calc\(100vh - var\(--header-h\)\)/.test(theme), 'css/theme.css: no --bare-h fallback in vh');
  ok(/--bare-h:\s*calc\(100dvh - var\(--header-h\)\)/.test(shell), 'css/shell.css: --bare-h does not use dvh');
  for (const sel of ['.site-nav', '.nav-toggle', '.site-footer']) ok(new RegExp(`:root\\[data-bare="true"\\] ${sel.replace('.', '\\.')}[,\\s{]`).test(shell), `css/shell.css: ${sel} is not hidden on a bare page`);
  ok(/:root\[data-bare="true"\] #view \{[^}]*max-width: none;[^}]*padding: 0;/.test(shell), 'css/shell.css: #view keeps padding or a max-width on a bare page');
  ok(!/--header-full|data-compact/.test(comp + shell + theme), 'the two-row phone header is still in the CSS');
  const m = /--header-h:\s*([\d.]+)rem/.exec(theme);
  ok(!!m && Number(m[1]) * 16 >= 44 && Number(m[1]) * 16 <= 48, 'the bar is not 44 to 48 px tall');
  ok((theme + comp + shell).match(/--header-h:/g).length === 1, '--header-h is set in more than one place');
  ok(/flex-wrap:\s*nowrap/.test(comp), 'the bar may wrap');
  ok(!/grid-template-columns:\s*var\(--sidebar-w\)/.test(comp), 'the places sidebar is still a permanent column');
  ok(/EXPERIMENTAL_STORE_KEY/.test(menu) && /EXPERIMENTAL_EVENT/.test(menu) && /createStore\('mv:'\)/.test(menu) && /set\(EXPERIMENTAL_STORE_KEY, '1'/.test(menu) && /remove\(EXPERIMENTAL_STORE_KEY\)/.test(menu), "js/core/settings-menu.js does not keep 'experimental' as '1' or absent in createStore('mv:')");
  ok(/EXPERIMENTAL_EVENT/.test(appSrc) && /experimentalOn\(\)/.test(appSrc), 'js/app.js does not follow the experimental switch');
  ok(/from '\.\.\/map\/engine\.js'/.test(explore) && /from '\.\.\/map\/controls\.js'/.test(explore) && /map\.expand\(/.test(explore), 'js/stations/explore.js does not draw on the one map engine');
  ok(/var\(--bare-h,\s*80vh\)/.test(explore), 'js/stations/explore.js: the map is not var(--bare-h, 80vh) tall');
  ok(!/data\/index\.js/.test(explore), 'js/stations/explore.js imports the course data');
}

if (fails.length && !quiet) for (const f of fails.slice(0, 40)) console.log(`  FAIL ${f}`);
if (fails.length && quiet) for (const f of fails.slice(0, 10)) console.log(`  FAIL ${f}`);
console.log(`check-shell: ${n} checks, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
