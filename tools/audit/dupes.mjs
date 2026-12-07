// tools/audit/dupes.mjs — functions that were written more than once. No dependencies.
//
//   node tools/audit/dupes.mjs [--min 80] [--json out.json] [--near]
//
// Finds every top-level-ish function in js/ (function declarations, and const name = (...) => ... / function
// expressions), normalises its body (comments and whitespace out, local names kept) and groups:
//   EXACT   bodies that are the same text after normalising, whatever the function is called
//   NAME    the same name defined in three or more files with different bodies (a helper that drifted)
//   --near  also pairs whose token sets overlap by 85 % or more (slower, noisier)
// --min is the smallest normalised body, in characters, worth reporting (default 80).
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const MIN = Number(val('min', 80));
const NEAR = args.includes('--near');
const ROOT = process.cwd();
const walk = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else if (/\.js$/.test(e.name)) out.push(path.relative(ROOT, p)); } return out; };
const files = walk(path.join(ROOT, 'js')).filter((f) => !/^js\/data\//.test(f) || /index\.js$|util\.js$/.test(f));

// Blank out comments, strings, template literals and regex-looking literals are left alone (good enough to match braces).
function mask(src) {
  let out = ''; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') { out += ' '; i++; } continue; }
    if (c === '/' && d === '*') { while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i++; } out += '  '; i += 2; continue; }
    if (c === '"' || c === "'") { const q = c; out += q; i++; while (i < n && src[i] !== q && src[i] !== '\n') { if (src[i] === '\\') { out += '_'; i++; } out += src[i] === '{' || src[i] === '}' || src[i] === '(' || src[i] === ')' ? '_' : src[i]; i++; } out += q; i++; continue; }
    if (c === '`') { out += c; i++; let depth = 0; while (i < n && !(src[i] === '`' && depth === 0)) { if (src[i] === '\\') { out += '_'; i++; out += '_'; i++; continue; } if (src[i] === '$' && src[i + 1] === '{') { depth++; out += '$_'; i += 2; continue; } if (src[i] === '}' && depth > 0) { depth--; out += '_'; i++; continue; } out += depth === 0 && (src[i] === '{' || src[i] === '}' || src[i] === '(' || src[i] === ')') ? '_' : src[i]; i++; } out += '`'; i++; continue; }
    out += c; i++;
  }
  return out;
}
function matchClose(s, open, a, b) { let depth = 0; for (let i = open; i < s.length; i++) { if (s[i] === a) depth++; else if (s[i] === b) { depth--; if (depth === 0) return i; } } return -1; }

const fns = [];
for (const file of files) {
  const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const src = mask(raw);
  const lineOf = (idx) => raw.slice(0, idx).split('\n').length;
  let m;
  const decl = /\b(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g;
  while ((m = decl.exec(src))) {
    const po = m.index + m[0].length - 1; const pc = matchClose(src, po, '(', ')'); if (pc < 0) continue;
    const bo = src.indexOf('{', pc); if (bo < 0 || /\S/.test(src.slice(pc + 1, bo))) continue;
    const bc = matchClose(src, bo, '{', '}'); if (bc < 0) continue;
    fns.push({ file, name: m[1], line: lineOf(m.index), params: src.slice(po, pc + 1), body: src.slice(bo, bc + 1) });
  }
  const arrow = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*/g;
  while ((m = arrow.exec(src))) {
    const at = m.index + m[0].length; let body;
    if (src[at] === '{') { const bc = matchClose(src, at, '{', '}'); if (bc < 0) continue; body = src.slice(at, bc + 1); }
    else { let i = at, depth = 0; for (; i < src.length; i++) { const ch = src[i]; if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) { if (depth === 0) break; depth--; } else if ((ch === ';' || ch === ',') && depth === 0) break; else if (ch === '\n' && depth === 0 && !/^\s*[?:.&|+\-*/]/.test(src.slice(i + 1, i + 30))) break; } body = src.slice(at, i); }
    fns.push({ file, name: m[1], line: lineOf(m.index), params: m[2], body });
  }
}
const norm = (f) => (f.params + '=>' + f.body).replace(/\s+/g, ' ').replace(/\s*([{}()[\];,=+\-*/<>!?:&|.])\s*/g, '$1').trim();
for (const f of fns) { f.norm = norm(f); f.size = f.norm.length; }

const byBody = new Map();
for (const f of fns) { if (f.size < MIN) continue; if (!byBody.has(f.norm)) byBody.set(f.norm, []); byBody.get(f.norm).push(f); }
const exact = [...byBody.values()].filter((g) => new Set(g.map((f) => f.file)).size > 1).map((g) => ({ names: [...new Set(g.map((f) => f.name))], size: g[0].size, copies: g.length, saved: g[0].size * (g.length - 1), where: g.map((f) => `${f.file}:${f.line}`) })).sort((a, b) => b.saved - a.saved);

const byName = new Map();
for (const f of fns) { if (f.size < 30) continue; if (!byName.has(f.name)) byName.set(f.name, []); byName.get(f.name).push(f); }
const drift = [...byName].map(([name, g]) => ({ name, files: [...new Set(g.map((f) => f.file))], variants: new Set(g.map((f) => f.norm)).size, bytes: g.reduce((a, f) => a + f.size, 0), where: g.map((f) => `${f.file}:${f.line}`) }))
  .filter((d) => d.files.length >= 3).sort((a, b) => b.files.length - a.files.length || b.bytes - a.bytes);

let near = [];
if (NEAR) {
  const toks = (s) => new Set(s.split(/[^\w$.]+/).filter((t) => t.length > 1));
  const big = fns.filter((f) => f.size >= Math.max(MIN, 200)).map((f) => ({ f, t: toks(f.norm) }));
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
    const a = big[i], b = big[j];
    if (a.f.file === b.f.file || a.f.norm === b.f.norm) continue;
    if (Math.min(a.f.size, b.f.size) / Math.max(a.f.size, b.f.size) < 0.7) continue;
    let inter = 0; for (const t of a.t) if (b.t.has(t)) inter++;
    const jac = inter / (a.t.size + b.t.size - inter);
    if (jac >= 0.85) near.push({ sim: +jac.toFixed(2), size: Math.min(a.f.size, b.f.size), a: `${a.f.file}:${a.f.line} ${a.f.name}`, b: `${b.f.file}:${b.f.line} ${b.f.name}` });
  }
  near.sort((x, y) => y.size - x.size);
}

if (val('json')) fs.writeFileSync(val('json'), JSON.stringify({ functions: fns.length, exact, drift, near }, null, 1));
console.log(`${fns.length} functions in ${files.length} files`);
console.log(`\nEXACT copies in more than one file: ${exact.length} groups, ${exact.reduce((a, g) => a + g.saved, 0)} characters that a shared module would remove`);
for (const g of exact.slice(0, 60)) console.log(`  ${String(g.saved).padStart(6)}  ${g.names.join('/')}  x${g.copies}  ${g.where.slice(0, 6).join('  ')}${g.where.length > 6 ? '  ...' : ''}`);
console.log(`\nSAME NAME in three or more files (variants = different bodies): ${drift.length}`);
for (const d of drift.slice(0, 60)) console.log(`  ${d.name.padEnd(18)} ${String(d.files.length).padStart(2)} files, ${d.variants} variants, ${d.bytes} chars   ${d.files.slice(0, 5).map((f) => f.replace(/^js\//, '')).join(' ')}${d.files.length > 5 ? ' ...' : ''}`);
if (NEAR) { console.log(`\nNEAR copies (85 % of tokens shared): ${near.length}`); for (const n of near.slice(0, 50)) console.log(`  ${n.sim}  ${String(n.size).padStart(5)}  ${n.a}  ~  ${n.b}`); }
