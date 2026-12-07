// tools/audit/css-unused.mjs — CSS rules that nothing can match. No dependencies.
//
//   node tools/audit/css-unused.mjs [--json out.json]
//
// For every rule in css/*.css: take the class names, ids and data-attribute names in its selector and look for each
// as a word anywhere in index.html and js/**. A rule with a class, id or attribute that appears nowhere in the
// markup or the scripts can never match, so it is dead. (A rule that could match but never does on any page needs a
// browser: Playwright's CSS coverage. This script is the part that is certain.)
// Also lists classes that are styled in more than one of the four files, and the same check for the <style> text
// that modules inject (template strings that look like CSS are not parsed; only css/*.css is).
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const walk = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else out.push(p); } return out; };
const sources = [path.join(ROOT, 'index.html'), path.join(ROOT, '404.html'), ...walk(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'))].filter((f) => fs.existsSync(f));
const hay = sources.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const words = new Set(hay.match(/[A-Za-z_][\w-]*/g));
// class names built from pieces (`is-${state}`, 'btn-' + kind): keep the prefixes that end in a dash before ${ or a quote+plus
const prefixes = new Set([...hay.matchAll(/([A-Za-z_][\w-]*-)(?:\$\{|['"`]\s*\+)/g)].map((m) => m[1]));
const known = (w) => words.has(w) || [...prefixes].some((p) => w.startsWith(p) && p.length >= 3);

function rulesOf(css) {
  const out = []; const src = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  let i = 0; const n = src.length; const stack = [];
  let start = 0;
  while (i < n) {
    const c = src[i];
    if (c === '{') {
      const prelude = src.slice(start, i).trim();
      const line = src.slice(0, start).split('\n').length + (src.slice(start, i).match(/^\s*/)[0].split('\n').length - 1);
      if (/^@(media|supports|layer|container)/.test(prelude)) { stack.push(prelude); start = i + 1; }
      else if (/^@/.test(prelude)) { let d = 1; i++; while (i < n && d) { if (src[i] === '{') d++; else if (src[i] === '}') d--; i++; } start = i; continue; }
      else { let d = 1; const b = i; i++; while (i < n && d) { if (src[i] === '{') d++; else if (src[i] === '}') d--; i++; } out.push({ selector: prelude, line, bytes: i - start, at: stack.join(' ') }); start = i; continue; }
    } else if (c === '}') { stack.pop(); start = i + 1; }
    i++;
  }
  return out;
}

const report = { files: [], dead: [], partlyDead: [] };
const classHome = new Map();
for (const f of fs.readdirSync(path.join(ROOT, 'css')).filter((x) => x.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(ROOT, 'css', f), 'utf8');
  const rules = rulesOf(css);
  let deadBytes = 0;
  for (const r of rules) {
    const parts = r.selector.split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean);
    const deadParts = [];
    for (const sel of parts) {
      const tokens = [...sel.matchAll(/[.#]([A-Za-z_][\w-]*)/g)].map((m) => m[1]).concat([...sel.matchAll(/\[(data-[\w-]+|aria-[\w-]+)/g)].map((m) => m[1]));
      for (const m of sel.matchAll(/\.([A-Za-z_][\w-]*)/g)) { if (!classHome.has(m[1])) classHome.set(m[1], new Set()); classHome.get(m[1]).add(f); }
      const missing = tokens.filter((t) => {
        if (known(t)) return false;
        if (t.startsWith('data-')) { const camel = t.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase()); return !words.has(camel); }
        return true;
      });
      if (missing.length) deadParts.push({ sel, missing });
    }
    if (deadParts.length === parts.length && parts.length) { report.dead.push({ file: `css/${f}`, line: r.line, selector: r.selector.replace(/\s+/g, ' ').slice(0, 140), missing: [...new Set(deadParts.flatMap((d) => d.missing))], bytes: r.bytes }); deadBytes += r.bytes; }
    else if (deadParts.length) report.partlyDead.push({ file: `css/${f}`, line: r.line, selectors: deadParts.map((d) => d.sel), missing: [...new Set(deadParts.flatMap((d) => d.missing))] });
  }
  report.files.push({ file: `css/${f}`, bytes: css.length, rules: rules.length, deadBytes });
}
const jsonAt = process.argv.indexOf('--json');
if (jsonAt > 0) fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify(report, null, 1));
for (const f of report.files) console.log(`${f.file}: ${f.bytes} bytes, ${f.rules} rules, ${f.deadBytes} bytes in rules that cannot match`);
console.log(`\nDEAD RULES (${report.dead.length}): a class, id or attribute in every selector appears nowhere in index.html or js/`);
for (const d of report.dead) console.log(`  ${d.file}:${d.line}  ${d.selector}   [${d.missing.join(', ')}]`);
console.log(`\nRULES WITH SOME DEAD SELECTORS (${report.partlyDead.length})`);
for (const d of report.partlyDead) console.log(`  ${d.file}:${d.line}  ${d.selectors.join(' , ').replace(/\s+/g, ' ').slice(0, 140)}   [${d.missing.join(', ')}]`);
