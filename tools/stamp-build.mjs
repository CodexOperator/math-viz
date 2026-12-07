#!/usr/bin/env node
// tools/stamp-build.mjs — give a deploy its own, never-changing address for every module.
//
//   node tools/stamp-build.mjs <site-dir> --id <build-id> [--keep 4] [--previous <dir>] [--built <iso time>]
//
// Run by .github/workflows/deploy.yml on the folder it is about to publish. Nothing in the repo is changed, and the
// site still runs unstamped from any static server (python3 -m http.server): this is a deploy step, not a build step.
//
// WHY. The site is plain ES modules with fixed names (js/app.js, js/map/edges.js). GitHub Pages lets a browser keep
// each file for ten minutes, each on its own clock, so for a while after a deploy a returning visitor could run an old
// edges.js under a new engine.js ("does not provide an export named 'ctrlOf'").
//
// WHAT. The code folders (js/, css/, vendor/, and the one module in media/) are copied, byte for byte, into
// <site>/b/<build-id>/, and index.html is
// rewritten to load its styles, its scripts and js/app.js from there. Every import in the site is relative, so every
// module a page loads then comes from the same b/<build-id>/ folder: one page, one build, whatever any cache holds.
// A build folder is never rewritten (its name is the commit), and the folders of the last few builds are kept, so a
// page that was opened before a deploy keeps finding its own files. No source file is edited and no import specifier
// is touched, so there is nothing for the stamp to get wrong inside a module.
//
// PRELOAD LIST. The stamp also reads the import graph of the build and writes it into index.html as
// <script type="application/json" id="mv-preload">: for each station module, the modules it imports (statically, all
// the way down) that the shell has not already loaded. The router (js/app.js) asks the browser for all of them at
// once when it opens a station, instead of leaving it to find them one import level at a time. Unstamped (in the
// repo, on a plain static server) there is no list and the router just imports the station, as before.
//
// ALSO WRITTEN
//   <site>/b/<id>/build.json    { id, built }: what the retention rule sorts by
//   <site>/b/<id>/index.html    sends a browser that lands in the build folder back to the site root, keeping the hash
//   <site>/version.json         { commit, built, build }
//   <site>/404.html             gains a first script: an address under a build folder that is gone (an old share link)
//                               is retried at the site root
//   <site>/_headers             Cloudflare only: build folders may be cached for a year (they never change)
// --previous <dir> is the b/ folder of the site as it is published now; its builds are carried over, newest first,
// until --keep builds exist in all (this one included).
//
// tools/check-build.mjs runs this on a copy of the tree and checks the result.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export const CODE_DIRS = ['js', 'css', 'vendor'];
// Modules that live outside the code folders and are imported from inside them (js/core/media.js imports the video
// list). They are copied to the same place inside the build folder. tools/check-build.mjs fails when one is missing.
export const CODE_FILES = ['media/manifest.js'];
export const BUILD_DIR = 'b';
export const ID_RE = /^[a-z0-9][a-z0-9._-]{3,63}$/;

// index.html: every reference to a code folder, in the three forms the file uses.
//   href="css/theme.css"  src="vendor/katex/katex.min.js"  import('./js/app.js')
const ATTR_RE = /\b(href|src)=(["'])(?:\.\/)?(js|css|vendor)\//g;
const IMPORT_RE = /\bimport\(\s*(["'])\.\/(js|css|vendor)\//g;
// Anything that still names a code folder at the site root after the rewrite is a reference the stamp missed.
const LEFTOVER_RE = /(["'(=]\s*)(?:\.\/)?(?:js|css|vendor)\/[\w./-]+/g;
const META_RE = /<meta name="mv-build" content="[^"]*">/;

export function stampHtml(html, id, preload = null) {
  const prefix = `${BUILD_DIR}/${id}/`;
  let out = html.replace(ATTR_RE, (m, attr, q, dir) => `${attr}=${q}${prefix}${dir}/`).replace(IMPORT_RE, (m, q, dir) => `import(${q}./${prefix}${dir}/`);
  if (!html.includes('<meta name="mv-build" content="dev">')) throw new Error('index.html has no <meta name="mv-build" content="dev"> to stamp (is it stamped already?)');
  out = out.replace(META_RE, `<meta name="mv-build" content="${id}">`);
  if (preload) {
    if (!out.includes('</head>')) throw new Error('index.html has no </head>');
    out = out.replace('</head>', `  <script type="application/json" id="mv-preload">${JSON.stringify(preload).replace(/</g, '\\u003c')}</script>\n</head>`);
  }
  const left = [...out.matchAll(LEFTOVER_RE)].map((m) => m[0]).filter((s) => !s.includes(prefix));
  if (left.length) throw new Error(`index.html still names code outside the build folder: ${left.slice(0, 5).join(', ')}`);
  return out;
}

// The address to retry when a path under a build folder was not found: the same path at the site root.
//   /math-viz/b/abc1234/js/grow/share.html -> /math-viz/js/grow/share.html      (null when the path is not in a build folder)
export function rootPathOf(pathname) {
  const m = /^(.*?\/)b\/[a-z0-9][a-z0-9._-]{3,63}\/(.*)$/.exec(String(pathname));
  return m ? m[1] + m[2] : null;
}
const REDIRECT_404 = `<script>
    /* Added by tools/stamp-build.mjs. An address inside a build folder that is no longer kept: try the same file at the site root. */
    (function () {
      var rootPathOf = ${rootPathOf.toString().replace(/\n/g, '\n      ')};
      var to = rootPathOf(location.pathname);
      if (to) location.replace(to + location.search + location.hash);
    })();
  </script>`;
const STUB = `<!doctype html>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>One Point, Two Addresses</title>
<script>location.replace('../../' + location.search + location.hash);</script>
<p><a href="../../">Go to the site</a></p>
`;

// ---- the preload list
const strip = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const STATIC_IMPORT = /(?:^|[\n;])\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s*)?(['"])(\.{1,2}\/[^'"\n]+)\1/g;
export function staticClosure(entry, known = new Map()) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    if (!known.has(f)) {
      let deps = [];
      try { deps = [...strip(fs.readFileSync(f, 'utf8')).matchAll(STATIC_IMPORT)].map((m) => path.resolve(path.dirname(f), m[2].split(/[?#]/)[0])); } catch { deps = []; }
      known.set(f, deps);
    }
    stack.push(...known.get(f));
  }
  return seen;
}
// { files: ['core/rich.js', …], stations: { './stations/bank.js': [0, 4, 7], … } }: paths are relative to the build's js/.
export async function preloadList(buildDir) {
  const js = path.join(buildDir, 'js');
  // A query on the address: Node keeps one copy of a module per address, and this must read the build's own files.
  const tag = `?stamp=${createHash('sha1').update(buildDir).digest('hex').slice(0, 8)}`;
  const registry = await import(pathToFileURL(path.join(js, 'registry.js')).href + tag);
  const focus = await import(pathToFileURL(path.join(js, 'data', 'focus.js')).href + tag);
  const specs = [...new Set([...registry.ALL_STATIONS.map((x) => x.module), ...focus.FOCI.map((f) => f.home)])];
  const known = new Map();
  const shell = staticClosure(path.join(js, 'app.js'), known);
  const files = []; const index = new Map(); const stations = {};
  for (const spec of specs) {
    const entry = path.resolve(js, spec);
    if (!fs.existsSync(entry)) continue;
    const list = [...staticClosure(entry, known)].filter((f) => f !== entry && !shell.has(f) && fs.existsSync(f)).map((f) => path.relative(js, f).split(path.sep).join('/')).sort();
    stations[spec] = list.map((f) => { if (!index.has(f)) { index.set(f, files.length); files.push(f); } return index.get(f); });
  }
  return { files, stations };
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name); const b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else if (e.isFile()) fs.copyFileSync(a, b);
  }
}
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };

// stamp({ site, id, keep, previous, built }) -> { id, dir, kept: [ids], dropped: [ids] }
export async function stamp({ site, id, keep = 4, previous = null, built = new Date().toISOString() }) {
  if (!ID_RE.test(String(id))) throw new Error(`build id "${id}" must be 4 to 64 of a-z 0-9 . _ - and start with a letter or digit`);
  if (!(Number.isInteger(keep) && keep >= 1)) throw new Error('--keep must be a whole number, 1 or more');
  const indexFile = path.join(site, 'index.html');
  if (!fs.existsSync(indexFile)) throw new Error(`${site} has no index.html`);
  const html = fs.readFileSync(indexFile, 'utf8');
  stampHtml(html, id);          // fails early, before anything is written, when index.html cannot be stamped

  const dir = path.join(site, BUILD_DIR, id);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const d of CODE_DIRS) if (fs.existsSync(path.join(site, d))) copyDir(path.join(site, d), path.join(dir, d));
  for (const f of CODE_FILES) if (fs.existsSync(path.join(site, f))) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(site, f), path.join(dir, f)); }
  fs.writeFileSync(path.join(dir, 'build.json'), `${JSON.stringify({ id, built }, null, 2)}\n`);
  fs.writeFileSync(path.join(dir, 'index.html'), STUB);
  fs.writeFileSync(indexFile, stampHtml(html, id, await preloadList(dir)));
  fs.writeFileSync(path.join(site, 'version.json'), `${JSON.stringify({ commit: id, built, build: id }, null, 2)}\n`);

  const notFound = path.join(site, '404.html');
  if (fs.existsSync(notFound)) {
    const page = fs.readFileSync(notFound, 'utf8');
    if (!page.includes('tools/stamp-build.mjs') && /<head[^>]*>/.test(page)) fs.writeFileSync(notFound, page.replace(/<head[^>]*>/, (m) => `${m}\n  ${REDIRECT_404}`));
  }
  const headers = path.join(site, '_headers');
  if (fs.existsSync(headers) && !fs.readFileSync(headers, 'utf8').includes(`/${BUILD_DIR}/*`)) {
    fs.appendFileSync(headers, `\n# Added by tools/stamp-build.mjs: a build folder never changes.\n/${BUILD_DIR}/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
  }

  // Carry over the builds that are published now, newest first, until `keep` exist.
  const kept = [id]; const dropped = [];
  if (previous && fs.existsSync(previous)) {
    const old = fs.readdirSync(previous, { withFileTypes: true }).filter((e) => e.isDirectory() && ID_RE.test(e.name) && e.name !== id)
      .map((e) => ({ id: e.name, info: readJson(path.join(previous, e.name, 'build.json')) }))
      .filter((x) => x.info && x.info.id === x.id && fs.existsSync(path.join(previous, x.id, 'js', 'app.js')))
      .sort((a, b) => String(b.info.built).localeCompare(String(a.info.built)));
    for (const x of old) {
      if (kept.length < keep) { copyDir(path.join(previous, x.id), path.join(site, BUILD_DIR, x.id)); kept.push(x.id); } else dropped.push(x.id);
    }
  }
  return { id, dir, kept, dropped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const val = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1]; };
  const site = args[0] && !args[0].startsWith('--') ? args[0] : null;
  if (!site || !val('id')) {
    console.error('usage: node tools/stamp-build.mjs <site-dir> --id <build-id> [--keep 4] [--previous <dir>] [--built <iso time>]');
    process.exit(2);
  }
  try {
    const r = await stamp({ site: path.resolve(site), id: val('id'), keep: val('keep') ? Number(val('keep')) : 4, previous: val('previous') ? path.resolve(val('previous')) : null, built: val('built') || undefined });
    console.log(`stamped build ${r.id}: ${BUILD_DIR}/${r.id}/ written; builds kept: ${r.kept.join(', ')}${r.dropped.length ? `; dropped: ${r.dropped.join(', ')}` : ''}`);
  } catch (err) {
    console.error(`stamp-build: ${err.message}`);
    process.exit(1);
  }
}
