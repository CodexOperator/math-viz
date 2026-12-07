#!/usr/bin/env node
// Runs the platform tests with plain Node (no npm install). Needs Node 22.13 or newer for node:sqlite.
//   node tools/check-platform.mjs            every suite, then the static checks
//   node tools/check-platform.mjs ledger     one suite
//   LEDGER_SEEDS=500 node tools/check-platform.mjs ledger     more random interleavings

import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [maj, min] = process.versions.node.split('.').map(Number);
if (maj < 22 || (maj === 22 && min < 13)) {
  console.error(`Node ${process.versions.node} is too old: the D1 stand-in needs node:sqlite (Node 22.13+).`);
  process.exit(2);
}

const dir = path.join(root, 'tests/platform');
const want = process.argv.slice(2);
const suites = readdirSync(dir).filter((f) => f.endsWith('.test.mjs')).map((f) => f.replace('.test.mjs', '')).filter((s) => !want.length || want.includes(s)).sort();
let pass = 0; let fail = 0;
for (const s of suites) {
  const r = spawnSync(process.execPath, ['--no-warnings', path.join(dir, `${s}.test.mjs`)], { cwd: root, encoding: 'utf8' });
  const line = r.stdout.trim().split('\n').pop();
  let out = null;
  try { out = JSON.parse(line); } catch { /* crashed */ }
  if (r.stderr.trim()) console.error(r.stderr.trimEnd());
  if (!out) { console.log(`  ${s.padEnd(8)} CRASHED`); fail += 1; continue; }
  pass += out.pass; fail += out.fail;
  console.log(`  ${s.padEnd(8)} ${String(out.pass).padStart(3)} passed${out.fail ? `, ${out.fail} FAILED` : ''}`);
}

// ---- static checks -----------------------------------------------------------------------------
const problems = [];
const note = (okay, text) => { if (okay) pass += 1; else { fail += 1; problems.push(text); } };
function walk(d, out = []) {
  for (const n of readdirSync(d)) {
    const f = path.join(d, n);
    if (statSync(f).isDirectory()) walk(f, out); else out.push(f);
  }
  return out;
}
if (!want.length) {
  const owned = [...walk(path.join(root, 'functions')), ...walk(path.join(root, 'js/account')), ...walk(path.join(root, 'migrations')), ...walk(path.join(root, 'docs/platform')).filter((f) => !f.endsWith('grow.md')), path.join(root, 'wrangler.jsonc'), path.join(root, 'css/account.css')].filter(existsSync);
  const text = Object.fromEntries(owned.map((f) => [path.relative(root, f), readFileSync(f, 'utf8')]));
  // 1. no live keys or real-looking secrets anywhere
  const secret = /(sk_live_|rk_live_|pk_live_|whsec_[A-Za-z0-9]{24,}|sk-ant-api[0-9A-Za-z-]{20,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY)/;
  for (const [f, t] of Object.entries(text)) note(!secret.test(t), `${f}: looks like it contains a live secret`);
  // 2. the only Stripe mode ever sent is "payment"
  const stripe = text['functions/_lib/stripe.js'] || '';
  note(/mode: 'payment'/.test(stripe) && !/mode: 'subscription'|mode: 'setup'|\/subscriptions|\/prices|recurring/.test(stripe), 'functions/_lib/stripe.js must only create mode=payment sessions');
  // 3. no route reads a card, and no client code asks a wallet for anything but a signature
  const fnText = Object.entries(text).filter(([f]) => f.startsWith('functions/')).map(([, t]) => t).join('\n');
  note(!/card\[number\]|card_number|cvc|exp_month/.test(fnText), 'functions/** must never handle card fields');
  const client = Object.entries(text).filter(([f]) => f.startsWith('js/account/')).map(([, t]) => t).join('\n');
  note(!/eth_sendTransaction|eth_signTypedData|wallet_switchEthereumChain|wallet_addEthereumChain|eth_sign\b|approve\(/.test(client), 'js/account/** may only call eth_requestAccounts, eth_chainId and personal_sign');
  const methods = [...client.matchAll(/request\(\{\s*method:\s*'([a-z_A-Z0-9]+)'/g)].map((m) => m[1]);
  note(methods.every((m) => ['eth_requestAccounts', 'eth_chainId', 'personal_sign'].includes(m)), `wallet methods used: ${[...new Set(methods)].join(', ')}`);
  // 4. no private-key handling outside the test wallet
  note(!/privateKey|private_key|mnemonic|secretKey/i.test(fnText + client) && methods.length === 3, 'no private-key handling in site code');
  // 5. every state-changing route goes through the CSRF wrapper (or is one of the two documented exceptions)
  for (const [f, t] of Object.entries(text)) {
    if (!f.startsWith('functions/') || f.includes('/_lib/') || f.endsWith('_middleware.js')) continue;
    if (!/onRequestPost|onRequestPut|onRequestDelete|onRequestPatch/.test(t)) continue;
    const exempt = f === 'functions/api/pay/webhook.js' || f.startsWith('functions/api/admin/');
    const guarded = /write: 'csrf'|write: 'origin'/.test(t);
    note(exempt ? /webhook\(|requireAdmin/.test(t) : guarded, `${f}: a POST route without CSRF protection`);
  }
  note(!/onRequestGet[^]*?(UPDATE users|DELETE FROM identities)/.test(text['functions/api/account/delete.js'] || ''), 'delete must not be a GET');
  // 6. the page hook is exactly one mount and one script
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  note((html.match(/id="account-mount"/g) || []).length === 1, 'index.html: exactly one #account-mount');
  note((html.match(/js\/account\/boot\.js/g) || []).length === 1, 'index.html: exactly one js/account/boot.js script');
  // 7. the static probe says "off"
  note(JSON.parse(readFileSync(path.join(root, 'js/account/probe/status.json'), 'utf8')).platform === false, 'js/account/probe/status.json must say platform:false');
  // 8. every relative import in functions/** and js/account/** resolves
  for (const [f, t] of Object.entries(text)) {
    if (!f.endsWith('.js')) continue;
    for (const m of t.matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g)) note(existsSync(path.resolve(root, path.dirname(f), m[1])), `${f}: import ${m[1]} does not exist`);
  }
  for (const p of problems) console.log(`  static   FAILED: ${p}`);
  if (!problems.length) console.log('  static   checks passed');
}

console.log(`platform: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
