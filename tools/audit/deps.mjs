// tools/audit/deps.mjs — the import graph, read from the source text. No dependencies.
//
//   node tools/audit/deps.mjs                 a summary: unreachable files, unused exports, directory graph
//   node tools/audit/deps.mjs --json out.json everything, for other scripts
//   node tools/audit/deps.mjs --mermaid       the directory-level graph as a Mermaid block
//   node tools/audit/deps.mjs --closure js/stations/t2-home.js   what one entry pulls in (static imports), with bytes
//
// Roots: index.html (its <script> and modulepreload tags), js/app.js, every station module named in js/registry.js
// and js/data/rh/places.js, the focus home modules in js/data/focus.js, and every string literal passed to import().
// import(`dir/${x}.js`) counts as reaching every module in dir; import(variable) reaches the './x.js' strings of that file.
// A file nobody reaches from a root is "unreachable". An export nobody imports by name (and no file imports the
// module as a namespace or re-exports * from it) is "unused"; exports used only inside tools/ are listed apart.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const val = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1]; };

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.(js|mjs)$/.test(e.name)) out.push(path.relative(ROOT, p));
  }
  return out;
};
const siteFiles = walk(path.join(ROOT, 'js'));
const toolFiles = fs.existsSync(path.join(ROOT, 'tools')) ? walk(path.join(ROOT, 'tools')) : [];
const fnFiles = fs.existsSync(path.join(ROOT, 'functions')) ? walk(path.join(ROOT, 'functions')) : [];

// Strip comments (keeping string contents) so that commented-out imports do not count.
function strip(src) {
  let out = ''; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; out += c; i++;
      while (i < n && src[i] !== q) { if (src[i] === '\\') { out += src[i++]; } out += src[i++]; }
      out += q; i++; continue;
    }
    out += c; i++;
  }
  return out;
}

const info = new Map();   // file -> { bytes, imports: [{ to, names|'*', dynamic }], exports: Set, reexportAll: [to] }
function parse(file) {
  const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const src = strip(raw);
  const rec = { bytes: Buffer.byteLength(raw), imports: [], exports: new Set(), reexportAll: [], unresolved: [] };
  const resolve = (spec) => {
    if (!spec.startsWith('.') && !spec.startsWith('/')) return null;
    const p = spec.startsWith('/') ? spec.slice(1) : path.normalize(path.join(path.dirname(file), spec));
    if (fs.existsSync(path.join(ROOT, p))) return p;
    rec.unresolved.push(spec); return null;
  };
  let m;
  const stat = /(?:^|[;\n])\s*import\s+([^'"`;]*?)\s*from\s*(['"])([^'"]+)\2/g;
  while ((m = stat.exec(src))) {
    const to = resolve(m[3]); if (!to) continue;
    const clause = m[1].trim(); const names = [];
    if (/\*\s+as\s+/.test(clause)) names.push('*');
    const def = /^([A-Za-z_$][\w$]*)\s*(,|$)/.exec(clause); if (def) names.push('default');
    const br = /\{([^}]*)\}/.exec(clause);
    if (br) for (const part of br[1].split(',')) { const nm = part.trim().split(/\s+as\s+/)[0].trim(); if (nm) names.push(nm); }
    rec.imports.push({ to, names, dynamic: false });
  }
  const side = /(?:^|[;\n])\s*import\s*(['"])([^'"]+)\1/g;
  while ((m = side.exec(src))) { const to = resolve(m[2]); if (to) rec.imports.push({ to, names: [], dynamic: false }); }
  const dyn = /\bimport\s*\(\s*(['"`])([^'"`$]+)\1\s*\)/g;
  while ((m = dyn.exec(src))) { const to = resolve(m[2]); if (to) rec.imports.push({ to, names: ['*'], dynamic: true }); }
  const reex = /(?:^|[;\n])\s*export\s+(\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s*from\s*(['"])([^'"]+)\2/g;
  while ((m = reex.exec(src))) {
    const to = resolve(m[3]); if (!to) continue;
    if (m[1].startsWith('*')) { rec.reexportAll.push(to); rec.imports.push({ to, names: ['*'], dynamic: false }); const as = /as\s+([\w$]+)/.exec(m[1]); if (as) rec.exports.add(as[1]); }
    else {
      const names = [];
      for (const part of m[1].slice(1, -1).split(',')) { const [a, b] = part.trim().split(/\s+as\s+/).map((x) => x && x.trim()); if (a) { names.push(a); rec.exports.add(b || a); } }
      rec.imports.push({ to, names, dynamic: false });
    }
  }
  const decl = /(?:^|[;\n}])\s*export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g;
  while ((m = decl.exec(src))) rec.exports.add(m[1]);
  const list = /(?:^|[;\n}])\s*export\s*\{([^}]*)\}\s*(?!\s*from)/g;
  while ((m = list.exec(src))) { const after = src.slice(m.index + m[0].length, m.index + m[0].length + 12); if (/^\s*from/.test(after)) continue; for (const part of m[1].split(',')) { const b = part.trim().split(/\s+as\s+/).pop().trim(); if (b) rec.exports.add(b); } }
  if (/(?:^|[;\n}])\s*export\s+default\b/.test(src)) rec.exports.add('default');
  // import(`../viz/${name}.js`): every module in that folder. import(x.module): the './x.js' strings of this file.
  const tpl = /\bimport\s*\(\s*`([^`$]*)\$\{[^`]*`\s*\)/g;
  while ((m = tpl.exec(src))) {
    const dir = path.normalize(path.join(path.dirname(file), m[1]));
    if (fs.existsSync(path.join(ROOT, dir)) && fs.statSync(path.join(ROOT, dir)).isDirectory()) {
      for (const e of fs.readdirSync(path.join(ROOT, dir))) if (/\.js$/.test(e)) rec.imports.push({ to: path.join(dir, e), names: ['*'], dynamic: true, pattern: true });
    }
  }
  if (/\bimport\s*\(\s*[A-Za-z_$][\w$.]*\s*\)/.test(src)) {
    for (const x of src.matchAll(/(['"`])(\.{1,2}\/[\w./-]+\.js)\1/g)) {
      const p = path.normalize(path.join(path.dirname(file), x[2]));
      if (fs.existsSync(path.join(ROOT, p))) rec.imports.push({ to: p, names: ['*'], dynamic: true, pattern: true });
    }
  }
  // module paths kept as data: './stations/x.js' strings in the registry and the focus table
  rec.strings = [...src.matchAll(/(['"`])(\.{1,2}\/[\w./-]+\.js)\1/g)].map((x) => x[2]);
  info.set(file, rec);
}
for (const f of [...siteFiles, ...toolFiles, ...fnFiles]) parse(f);

// ---- roots
const roots = new Set(['js/app.js']);
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const m of html.matchAll(/(?:src|href)="(js\/[^"]+\.js)"/g)) roots.add(m[1]);
for (const m of html.matchAll(/import\s*(?:[^'"]*from\s*)?['"]\.?\/?(js\/[^'"]+\.js)['"]/g)) roots.add(m[1]);
// module strings in the registry, the RH places and the focus table are relative to js/ (the router imports them)
for (const f of ['js/registry.js', 'js/data/rh/places.js', 'js/data/focus.js']) {
  if (!info.has(f)) continue;
  for (const s of info.get(f).strings) { const p = path.normalize(path.join('js', s)); if (info.has(p)) roots.add(p); }
}

// ---- reach
const reach = new Set();
const stack = [...roots].filter((r) => info.has(r));
while (stack.length) { const f = stack.pop(); if (reach.has(f)) continue; reach.add(f); for (const im of info.get(f).imports) if (info.has(im.to) && !reach.has(im.to)) stack.push(im.to); }
const unreachable = siteFiles.filter((f) => !reach.has(f)).sort();
const toolOnly = unreachable.filter((f) => toolFiles.some((t) => { const seen = new Set(); const st = [t]; while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x); if (x === f) return true; for (const im of (info.get(x) || { imports: [] }).imports) st.push(im.to); } return false; }));

// ---- unused exports
const used = new Map();       // file -> Set(names) used by site files ; '*' means everything
const usedByTools = new Map();
for (const [f, rec] of info) {
  const target = siteFiles.includes(f) ? used : usedByTools;
  for (const im of rec.imports) { if (!target.has(im.to)) target.set(im.to, new Set()); for (const n of im.names) target.get(im.to).add(n); }
}
const entryExports = new Set(['mount', 'start', 'default']);   // called by the router or index.html by convention
const unused = [];
for (const f of siteFiles) {
  if (!reach.has(f)) continue;
  const rec = info.get(f); const u = used.get(f) || new Set(); const t = usedByTools.get(f) || new Set();
  if (u.has('*')) continue;
  const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const name of rec.exports) {
    if (u.has(name)) continue;
    if (entryExports.has(name) && (roots.has(f) || /stations\//.test(f))) continue;
    const local = (raw.match(new RegExp(`\\b${name.replace(/\$/g, '\\$')}\\b`, 'g')) || []).length;
    unused.push({ file: f, name, tools: t.has(name) || t.has('*'), usedInside: local > 1 });
  }
}

// ---- static closure of an entry (what one page pulls in without any import())
function closure(entry) {
  const seen = new Set(); const st = [entry];
  while (st.length) { const f = st.pop(); if (seen.has(f) || !info.has(f)) continue; seen.add(f); for (const im of info.get(f).imports) if (!im.dynamic) st.push(im.to); }
  return [...seen];
}

// ---- cycles among static imports (Tarjan's strongly connected components)
function cycles() {
  let idx = 0; const open = []; const on = new Set(); const ix = new Map(); const low = new Map(); const found = [];
  const visit = (v) => {
    ix.set(v, idx); low.set(v, idx); idx++; open.push(v); on.add(v);
    for (const im of info.get(v).imports) {
      if (im.dynamic || !info.has(im.to)) continue;
      if (!ix.has(im.to)) { visit(im.to); low.set(v, Math.min(low.get(v), low.get(im.to))); }
      else if (on.has(im.to)) low.set(v, Math.min(low.get(v), ix.get(im.to)));
    }
    if (low.get(v) === ix.get(v)) { const c = []; let w; do { w = open.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) found.push(c); }
  };
  for (const f of siteFiles) if (!ix.has(f)) visit(f);
  return found;
}

// ---- directory graph
const dirOf = (f) => { const p = f.split('/'); return p.length <= 2 ? p[0] + '/' + (p[1] === 'app.js' || p[1] === 'registry.js' ? p[1] : '') : p.slice(0, p[1] === 'data' && p.length > 3 ? 3 : 2).join('/'); };
const edges = new Map();
for (const f of siteFiles) for (const im of info.get(f).imports) { const a = dirOf(f), b = dirOf(im.to); if (a === b || !siteFiles.includes(im.to)) continue; const k = `${a} -> ${b}`; const e = edges.get(k) || { n: 0, dyn: 0 }; e.n++; if (im.dynamic) e.dyn++; edges.set(k, e); }

const out = {
  files: siteFiles.length, bytes: siteFiles.reduce((a, f) => a + info.get(f).bytes, 0),
  roots: [...roots].sort(), unreachable, unreachableButUsedByTools: toolOnly,
  unresolved: [...info].filter(([, r]) => r.unresolved.length).map(([f, r]) => ({ file: f, specs: r.unresolved })),
  unusedExports: unused, edges: [...edges].map(([k, e]) => ({ edge: k, ...e })),
  importers: Object.fromEntries(siteFiles.map((f) => [f, siteFiles.filter((g) => info.get(g).imports.some((im) => im.to === f)).length])),
};

if (flag('cycles')) {         // --cycles : import cycles and the most imported modules
  const found = cycles();
  console.log(`static import cycles: ${found.length}`);
  for (const c of found) console.log(`  ${c.join('  <->  ')}`);
  const top = Object.entries(out.importers).sort((a, b) => b[1] - a[1]).slice(0, 15);
  console.log(`\nmost imported: ${top.map(([f, n]) => `${f.replace(/^js\//, '')} ${n}`).join(', ')}`);
  process.exit(0);
}
if (flag('edges')) {          // --edges js/gpu js/viz : the file-level imports behind one arrow of the directory graph
  const [a, b] = args.slice(args.indexOf('--edges') + 1);
  for (const f of siteFiles) if (f.startsWith(a)) for (const im of info.get(f).imports) if (im.to.startsWith(b)) console.log(`${f} -> ${im.to}${im.dynamic ? ' (dynamic)' : ''}`);
  process.exit(0);
}
if (val('json')) fs.writeFileSync(val('json'), JSON.stringify({ ...out, graph: Object.fromEntries([...info].map(([f, r]) => [f, { bytes: r.bytes, imports: r.imports, exports: [...r.exports] }])) }, null, 1));
if (val('closure')) {
  const list = closure(val('closure')).map((f) => ({ f, bytes: info.get(f).bytes })).sort((a, b) => b.bytes - a.bytes);
  console.log(`${val('closure')}: ${list.length} files, ${list.reduce((a, x) => a + x.bytes, 0)} bytes (static imports only)`);
  for (const x of list) console.log(String(x.bytes).padStart(8), x.f);
} else if (flag('mermaid')) {
  const id = (d) => d.replace(/[^\w]/g, '_');
  console.log('```mermaid\ngraph LR');
  const dirs = new Set(); for (const k of edges.keys()) k.split(' -> ').forEach((d) => dirs.add(d));
  for (const d of dirs) console.log(`  ${id(d)}["${d}"]`);
  for (const [k, e] of edges) { const [a, b] = k.split(' -> '); console.log(`  ${id(a)} ${e.dyn === e.n ? '-.->' : '-->'}|${e.n}| ${id(b)}`); }
  console.log('```');
} else {
  console.log(`${out.files} site modules, ${out.bytes} bytes; ${out.roots.length} roots`);
  console.log(`\nUNREACHABLE from the site (${unreachable.length}):`);
  for (const f of unreachable) console.log(`  ${f}  ${info.get(f).bytes} B${toolOnly.includes(f) ? '  (used by tools/)' : ''}`);
  if (out.unresolved.length) { console.log('\nIMPORTS THAT DO NOT RESOLVE:'); for (const u of out.unresolved) console.log(`  ${u.file}: ${u.specs.join(', ')}`); }
  const dead = unused.filter((u) => !u.tools && !u.usedInside), inner = unused.filter((u) => !u.tools && u.usedInside), tools = unused.filter((u) => u.tools);
  const group = (list) => { const m = new Map(); for (const u of list) { if (!m.has(u.file)) m.set(u.file, []); m.get(u.file).push(u.name); } return [...m].sort(); };
  console.log(`\nEXPORTS NOBODY IMPORTS AND THE FILE ITSELF DOES NOT USE (${dead.length}): dead code`);
  for (const [f, names] of group(dead)) console.log(`  ${f}: ${names.join(', ')}`);
  console.log(`\nEXPORTS NOBODY IMPORTS BUT THE FILE USES ITSELF (${inner.length}): the word "export" can go`);
  for (const [f, names] of group(inner)) console.log(`  ${f}: ${names.join(', ')}`);
  console.log(`\nEXPORTS USED ONLY BY tools/ (${tools.length}): keep`);
  for (const [f, names] of group(tools)) console.log(`  ${f}: ${names.join(', ')}`);
}
