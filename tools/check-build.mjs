#!/usr/bin/env node
// tools/check-build.mjs — the deploy stamp (tools/stamp-build.mjs) gives one page one build.
//
//   node tools/check-build.mjs            one line per check group, exit 1 on any failure
//   node tools/check-build.mjs --quiet    the last line only
//   node tools/check-build.mjs --keep     leave the stamped copy on disk and print where it is (to serve and look at)
//
// It copies the files the deploy publishes into a temporary folder, stamps the copy, and asserts:
//   1. index.html loads every style, script and module from b/<id>/ and nothing from the site root;
//   2. starting from what index.html loads, every import in every module (static, dynamic, the station modules the
//      registry names, new URL(…, import.meta.url)) resolves to a file that exists and lies inside the same b/<id>/:
//      every import carries the same version;
//   3. no module names code by a root or page-relative address ('/js/…', 'js/…'), which would step outside the build;
//   4. the build folder is a byte-for-byte copy of the source folders, and the unstamped tree is untouched;
//   5. older builds are carried over and pruned by the --keep rule, and a build folder is never rewritten;
//   6. the 404 redirect maps an address in a dropped build folder to the site root;
//   7. the self-repair script in index.html reloads once, never twice within its quiet time, and never while offline.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stamp, stampHtml, rootPathOf, staticClosure, CODE_DIRS, CODE_FILES, BUILD_DIR } from './stamp-build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const keepCopy = process.argv.includes('--keep');

let checks = 0;
const failures = [];
const lines = [];
const ok = (cond, msg) => { checks++; if (!cond) failures.push(msg); return !!cond; };
const section = async (name, fn) => { const c0 = checks; const f0 = failures.length; await fn(); lines.push(`${name}: ${checks - c0} checks, ${failures.length - f0} failed`); };

// ---- a copy of what the deploy publishes (the code and the pages; media is left out, the stamp does not touch it)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-build-'));
const copy = (from, to) => { const st = fs.statSync(from); if (st.isDirectory()) { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from)) copy(path.join(from, e), path.join(to, e)); } else fs.copyFileSync(from, to); };
const PUBLISHED = [...CODE_DIRS, ...CODE_FILES, 'index.html', '404.html', '_headers', 'version.json'];
function freshSite(name) {
  const site = path.join(tmp, name);
  fs.mkdirSync(site, { recursive: true });
  for (const f of PUBLISHED) if (fs.existsSync(path.join(root, f))) { fs.mkdirSync(path.dirname(path.join(site, f)), { recursive: true }); copy(path.join(root, f), path.join(site, f)); }
  return site;
}
const walk = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else out.push(p); } return out; };
const hashOf = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const treeHash = (dir) => walk(dir).sort().map((f) => `${path.relative(dir, f)}:${hashOf(f)}`).join('\n');

const ID = 'aaa1111';
const site = freshSite('site1');
const sourceBefore = CODE_DIRS.map((d) => treeHash(path.join(root, d))).join('\n');
const result = await stamp({ site, id: ID, keep: 3, built: '2026-12-07T00:00:00Z' });
const buildRel = `${BUILD_DIR}/${ID}`;
const buildDir = path.join(site, BUILD_DIR, ID);
const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const rel = (abs) => path.relative(site, abs).split(path.sep).join('/');
const inBuild = (abs) => rel(abs).startsWith(`${buildRel}/`) || rel(abs) === buildRel;

// ---- 1. index.html
const entries = [];
await section('index.html', () => {
  ok(result.id === ID && fs.existsSync(path.join(buildDir, 'js', 'app.js')), 'the stamp did not write the build folder');
  ok(html.includes(`<meta name="mv-build" content="${ID}">`), 'index.html does not carry the build id');
  const refs = [...html.matchAll(/\b(?:href|src)=["']([^"'#]+)["']/g)].map((m) => m[1]).concat([...html.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]));
  for (const r of refs) {
    if (/^(?:[a-z]+:)?\/\//i.test(r) || r.startsWith('data:')) continue;
    const abs = path.resolve(site, r);
    const isCode = /\.(?:js|mjs|css|woff2?)$/.test(r);
    if (isCode) {
      ok(inBuild(abs), `index.html loads ${r} from outside ${buildRel}/`);
      ok(fs.existsSync(abs), `index.html loads ${r}, which does not exist`);
      if (/\.(?:js|mjs)$/.test(r)) entries.push(abs);
    }
  }
  ok(entries.some((e) => rel(e) === `${buildRel}/js/app.js`), 'index.html does not import the router from the build folder');
  ok(!/(["'(=]\s*)(?:\.\/)?(?:js|css|vendor)\//.test(html.replace(new RegExp(`${BUILD_DIR}/${ID}/(?:js|css|vendor)/`, 'g'), 'X/')), 'index.html still names a code folder at the site root');
  let threw = false; try { stampHtml(html, 'bbb2222'); } catch { threw = true; }
  ok(threw, 'stamping an already stamped index.html must fail');
  threw = false; try { stampHtml('<html><meta name="mv-build" content="dev"><script src="js/a.js"></script><script>fetch("js/b.js")</script>', 'bbb2222'); } catch { threw = true; }
  ok(threw, 'a code reference the stamp cannot rewrite must fail the stamp');
});

// ---- 2 and 3. the module graph
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const STATIC = /(?:^|[\n;])\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s*)?(['"])([^'"\n]+)\1/g;
const DYNAMIC = /\bimport\(\s*(['"])([^'"\n]+)\1\s*\)/g;
const DYNAMIC_ANY = /\bimport\(\s*([^'")\s][^)]*)\)/g;
const TEMPLATE = /\bimport\(\s*`([^`$]*)\$\{/g;
const META_URL = /new URL\(\s*(['"])([^'"\n]+)\1\s*,\s*import\.meta\.url\s*\)/g;
const seen = new Map();          // abs file -> { static, dynamic }
let edges = 0; let variableImports = 0; let urlRefs = 0;
const queue = [...entries];
function resolveFrom(file, spec, what) {
  if (!/^\.{1,2}\//.test(spec)) { ok(false, `${rel(file)}: ${what} '${spec}' is not a relative address, so it does not stay in the build folder`); return null; }
  const abs = path.resolve(path.dirname(file), spec.split(/[?#]/)[0]);
  edges++;
  ok(inBuild(abs), `${rel(file)}: ${what} '${spec}' leaves ${buildRel}/ (it resolves to ${rel(abs)})`);
  return abs;
}
// The station modules: js/app.js imports them by a value read from the registry and the focus table.
const registry = await import(pathToFileURL(path.join(buildDir, 'js', 'registry.js')).href);
const focus = await import(pathToFileURL(path.join(buildDir, 'js', 'data', 'focus.js')).href);
const viaRouter = [...new Set([...registry.ALL_STATIONS.map((s) => s.module), ...focus.FOCI.map((f) => f.home)])];
await section('module graph', () => {
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.set(file, true);
    if (!ok(fs.existsSync(file) && fs.statSync(file).isFile(), `${rel(file)} is imported but does not exist`)) continue;
    if (!/\.(?:js|mjs)$/.test(file)) continue;
    const src = strip(fs.readFileSync(file, 'utf8'));
    for (const m of src.matchAll(STATIC)) { const to = resolveFrom(file, m[2], 'import'); if (to) queue.push(to); }
    for (const m of src.matchAll(DYNAMIC)) { const to = resolveFrom(file, m[2], 'import()'); if (to) queue.push(to); }
    for (const m of src.matchAll(TEMPLATE)) {
      // import(`../data/atlas/${id}.js`): the folder must be in the build; every module in it is reachable.
      const dir = path.resolve(path.dirname(file), m[1]);
      ok(inBuild(dir) && fs.existsSync(dir), `${rel(file)}: import(\`${m[1]}…\`) leaves ${buildRel}/ or names a folder that does not exist`);
      if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) for (const f of fs.readdirSync(dir)) if (/\.js$/.test(f)) queue.push(path.join(dir, f));
      edges++;
    }
    for (const m of src.matchAll(DYNAMIC_ANY)) {
      if (m[1].startsWith('`')) continue;
      variableImports++;
      // An import of a value: the './x.js' strings of the same file are what it can name (js/app.js is handled below).
      if (rel(file) === `${buildRel}/js/app.js`) continue;
      const names = [...src.matchAll(/(['"])(\.{1,2}\/[^'"\n]+\.js)\1/g)].map((x) => x[2]);
      ok(names.length > 0, `${rel(file)}: import(${m[1].trim().slice(0, 40)}) names a module this check cannot follow`);
      for (const n of names) { const to = resolveFrom(file, n, 'import(value)'); if (to) queue.push(to); }
    }
    for (const m of src.matchAll(META_URL)) {
      urlRefs++;
      const to = path.resolve(path.dirname(file), m[2].split(/[?#]/)[0]);
      ok(inBuild(to), `${rel(file)}: new URL('${m[2]}', import.meta.url) leaves ${buildRel}/`);
      const target = fs.existsSync(to) && fs.statSync(to).isDirectory() ? path.join(to, 'index.html') : to;
      ok(fs.existsSync(target), `${rel(file)}: new URL('${m[2]}', import.meta.url) names ${rel(target)}, which does not exist`);
    }
    if (rel(file) === `${buildRel}/js/app.js`) for (const spec of viaRouter) { const to = resolveFrom(file, spec, 'station module'); if (to) queue.push(to); }
    // 3. Code named by a root or page-relative address would be fetched from the site root: another build.
    for (const m of src.matchAll(/(['"`])(\/?(?:js|css|vendor)\/[\w./-]+\.(?:js|mjs|css))\1/g)) ok(false, `${rel(file)}: '${m[2]}' names code by a page address, outside the build folder`);
  }
  ok(seen.size > 150, `only ${seen.size} modules were reached: the crawl is broken`);
  for (const f of seen.keys()) ok(inBuild(f), `${rel(f)} is loaded from outside ${buildRel}/`);
  // Every module of the site is reachable, so every module was checked.
  const all = walk(path.join(buildDir, 'js')).filter((f) => /\.js$/.test(f));
  const missed = all.filter((f) => !seen.has(f) && !/\/(?:test|selftest|validate)\.m?js$|\.test\.js$/.test(f));
  ok(missed.length <= 8, `${missed.length} modules were not reached by the crawl: ${missed.slice(0, 6).map(rel).join(', ')}`);
  lines.push(`  ${seen.size} files reached, ${edges} imports resolved, ${variableImports} imports of a value, ${urlRefs} import.meta.url addresses${missed.length ? `, not reached: ${missed.map(rel).join(', ')}` : ''}`);
  // The style sheets: every url() stays in the build too.
  for (const css of walk(path.join(buildDir, 'css')).concat(walk(path.join(buildDir, 'vendor'))).filter((f) => /\.css$/.test(f))) {
    for (const m of fs.readFileSync(css, 'utf8').matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
      if (/^(?:data:|#|https?:)/.test(m[2])) continue;
      const to = path.resolve(path.dirname(css), m[2].split(/[?#]/)[0]);
      ok(inBuild(to) && fs.existsSync(to), `${rel(css)}: url(${m[2]}) leaves ${buildRel}/ or does not exist`);
    }
  }
});

// ---- the preload list written into index.html
await section('preload list', () => {
  const m = /<script type="application\/json" id="mv-preload">([\s\S]*?)<\/script>/.exec(html);
  if (!ok(!!m, 'the stamped index.html has no preload list')) return;
  const list = JSON.parse(m[1]);
  const js = path.join(buildDir, 'js');
  const shell = staticClosure(path.join(js, 'app.js'));
  ok(viaRouter.every((spec) => Array.isArray(list.stations[spec])), 'a station module has no preload entry');
  for (const f of list.files) { const abs = path.resolve(js, f); ok(inBuild(abs) && fs.existsSync(abs), `the preload list names ${f}, which is not in the build`); }
  let total = 0;
  for (const spec of viaRouter) {
    const entry = path.resolve(js, spec);
    const want = [...staticClosure(entry)].filter((f) => f !== entry && !shell.has(f)).map((f) => path.relative(js, f).split(path.sep).join('/')).sort();
    const got = (list.stations[spec] || []).map((i) => list.files[i]).sort();
    total += got.length;
    ok(want.join() === got.join(), `the preload list for ${spec} is not its import closure`);
  }
  lines.push(`  ${Object.keys(list.stations).length} station modules, ${list.files.length} files named, ${total} hints in all, ${m[1].length} bytes in index.html`);
});

// ---- 4. copies
await section('byte-for-byte', () => {
  for (const d of CODE_DIRS) {
    ok(treeHash(path.join(buildDir, d)) === treeHash(path.join(root, d)), `${buildRel}/${d}/ is not a byte-for-byte copy of ${d}/`);
    ok(treeHash(path.join(site, d)) === treeHash(path.join(root, d)), `the stamp changed ${d}/ at the site root`);
  }
  ok(CODE_DIRS.map((d) => treeHash(path.join(root, d))).join('\n') === sourceBefore, 'the stamp changed the repo');
  ok(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('<meta name="mv-build" content="dev">'), 'the repo index.html must stay unstamped (content="dev")');
  const v = JSON.parse(fs.readFileSync(path.join(site, 'version.json'), 'utf8'));
  ok(v.build === ID && v.commit === ID, 'version.json does not carry the build id');
  ok(fs.readFileSync(path.join(buildDir, 'index.html'), 'utf8').includes("location.replace('../../'"), 'the build folder has no way back to the site root');
});

// ---- 5. retention
await section('older builds', async () => {
  const before = treeHash(buildDir);
  const site2 = freshSite('site2');
  const r2 = await stamp({ site: site2, id: 'bbb2222', keep: 3, previous: path.join(site, BUILD_DIR), built: '2026-12-08T00:00:00Z' });
  ok(r2.kept.join() === 'bbb2222,aaa1111' && fs.existsSync(path.join(site2, BUILD_DIR, ID, 'js', 'app.js')), 'the previous build was not carried over');
  ok(treeHash(path.join(site2, BUILD_DIR, ID)) === before, 'a carried-over build folder changed');
  const site3 = freshSite('site3');
  const r3 = await stamp({ site: site3, id: 'ccc3333', keep: 3, previous: path.join(site2, BUILD_DIR), built: '2026-12-09T00:00:00Z' });
  ok(r3.kept.join() === 'ccc3333,bbb2222,aaa1111', 'three builds should be kept');
  const site4 = freshSite('site4');
  const r4 = await stamp({ site: site4, id: 'ddd4444', keep: 3, previous: path.join(site3, BUILD_DIR), built: '2026-12-10T00:00:00Z' });
  ok(r4.kept.join() === 'ddd4444,ccc3333,bbb2222' && r4.dropped.join() === 'aaa1111' && !fs.existsSync(path.join(site4, BUILD_DIR, ID)), 'the oldest build was not dropped');
  // The same commit deployed again: the same folder, the same bytes.
  const site5 = freshSite('site5');
  const r5 = await stamp({ site: site5, id: 'ddd4444', keep: 3, previous: path.join(site4, BUILD_DIR), built: '2026-12-10T00:00:00Z' });
  ok(r5.kept.join() === 'ddd4444,ccc3333,bbb2222' && treeHash(path.join(site5, BUILD_DIR, 'ddd4444')) === treeHash(path.join(site4, BUILD_DIR, 'ddd4444')), 'a second deploy of one commit changed its build folder');
  let threw = false; try { await stamp({ site: freshSite('site6'), id: '../x' }); } catch { threw = true; }
  ok(threw, 'a build id with a slash must be refused');
});

// ---- 6. the 404 redirect
await section('404 redirect', () => {
  ok(rootPathOf('/math-viz/b/abc1234/js/grow/share.html') === '/math-viz/js/grow/share.html', 'a GitHub Pages address in a build folder');
  ok(rootPathOf('/b/abc1234/js/app.js') === '/js/app.js', 'a root address in a build folder');
  ok(rootPathOf('/b/abc1234/') === '/', 'the build folder itself');
  ok(rootPathOf('/js/app.js') === null && rootPathOf('/math-viz/bank') === null && rootPathOf('/b/') === null, 'an address outside a build folder must be left alone');
  ok(rootPathOf(rootPathOf('/b/abc1234/js/x.js')) === null, 'the redirect must not fire twice');
  const page = fs.readFileSync(path.join(site, '404.html'), 'utf8');
  ok(page.includes('rootPathOf(location.pathname)'), '404.html did not get the redirect');
  const m = /<script>\s*\/\* Added by tools\/stamp-build\.mjs[\s\S]*?<\/script>/.exec(page);
  let went = null;
  if (ok(!!m, '404.html redirect script not found')) {
    vm.runInNewContext(m[0].replace(/<\/?script>/g, ''), { location: { pathname: '/math-viz/b/old1234/js/grow/share.html', search: '', hash: '#abc', replace: (u) => { went = u; } } });
    ok(went === '/math-viz/js/grow/share.html#abc', `the 404 redirect went to ${went}`);
  }
});

// ---- 7. the self-repair script
await section('self-repair', () => {
  const m = /\/\* mv-recover:start \*\/([\s\S]*?)\/\* mv-recover:end \*\//.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
  if (!ok(!!m, 'index.html has no self-repair script (mv-recover:start … mv-recover:end)')) return;
  const world = (over = {}) => {
    const store = over.store || new Map();
    const w = {
      reloads: 0, fetched: [], now: over.now || 1_000_000_000,
      navigator: { onLine: over.onLine !== false },
      location: { origin: 'https://x.test', pathname: '/math-viz/', search: '', hash: '#t2/home', reload: () => { w.reloads++; } },
      sessionStorage: over.noStorage ? { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } } : { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
      performance: { getEntriesByType: () => [{ name: 'https://x.test/math-viz/js/app.js' }, { name: 'https://x.test/math-viz/js/map/edges.js' }, { name: 'https://other.test/x.js' }, { name: 'https://x.test/math-viz/media/a.mp4' }] },
      fetch: (u, o) => { w.fetched.push([u, o && o.cache]); return over.fetchFails ? Promise.reject(new Error('offline')) : Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }); },
      console: { warn() {}, error() {} }, setTimeout, clearTimeout, Promise, Date: { now: () => w.now }, Number, String, Object, addEventListener() {},
    };
    w.window = w;
    vm.runInNewContext(m[1], w);
    return w;
  };
  return (async () => {
    const tick = () => new Promise((r) => setTimeout(r, 20));
    const store = new Map();
    let w = world({ store });
    ok(typeof w.__mvRecover === 'function', 'window.__mvRecover is not defined');
    ok(w.__mvRecover('test') === true, 'the first failure must start a reload');
    ok(w.__mvRecover('the same failure, reported by a second listener') === true, 'while a reload is on its way the answer stays true');
    await tick();
    ok(w.reloads === 1, `the first failure reloaded ${w.reloads} times`);
    ok(w.fetched.length === 3 && w.fetched.every((f) => f[1] === 'reload'), 'the reload must first refetch the page and the modules it loaded, past the cache, once each');
    ok(w.fetched.some((f) => f[0] === '/math-viz/') && w.fetched.some((f) => /edges\.js$/.test(f[0])) && !w.fetched.some((f) => /other\.test|\.mp4/.test(f[0])), 'it refetched the wrong files');
    // The page after the reload: the same tab (the same session storage), a new document. It fails again.
    w = world({ store, now: 1_000_000_000 + 5_000 });
    ok(w.__mvRecover('again') === false, 'a second failure straight after the reload must not reload again');
    await tick();
    ok(w.reloads === 0 && w.fetched.length === 0, 'a second failure reloaded the page: that is a reload loop');
    w = world({ store, now: 1_000_000_000 + 9 * 60 * 1000 });
    ok(w.__mvRecover('nine minutes later') === false && w.reloads === 0, 'a failure inside the quiet time must not reload');
    w = world({ store, now: 1_000_000_000 + 11 * 60 * 1000 });
    ok(w.__mvRecover('eleven minutes later') === true, 'a failure after the quiet time may reload once more');
    w = world({ store, now: 1_000_000_000 + 12 * 60 * 1000 });
    ok(w.__mvRecover('asked', true) === true, 'the reader pressing the button must always reload');
    await tick();
    ok(w.reloads === 1, 'the button must reload exactly once');
    w = world({ onLine: false });
    ok(w.__mvRecover('offline') === false && w.reloads === 0, 'no automatic reload while offline');
    w = world({ noStorage: true });
    ok(w.__mvRecover('no storage') === false, 'without session storage there is no way to count reloads, so no automatic reload');
    ok(w.__mvRecover('asked', true) === true, 'the button still works without session storage');
    w = world({ fetchFails: true });
    ok(w.__mvRecover('flaky') === true, 'a failure with a flaky network');
    await tick();
    ok(w.reloads === 1, 'a refetch that fails must still end in exactly one reload');
  })();
});

if (keepCopy) console.log(`stamped copy kept at ${site}`); else fs.rmSync(tmp, { recursive: true, force: true });
if (!quiet) {
  for (const l of lines) console.log(l);
  for (const f of failures.slice(0, 60)) console.log(`FAIL ${f}`);
  if (failures.length > 60) console.log(`… and ${failures.length - 60} more`);
}
console.log(`check-build: ${checks} checks, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
