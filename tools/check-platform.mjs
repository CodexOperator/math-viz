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
  const owned = [...walk(path.join(root, 'functions')), ...walk(path.join(root, 'js/account')), ...walk(path.join(root, 'migrations')), ...walk(path.join(root, 'docs/platform')).filter((f) => !f.endsWith('grow.md')), path.join(root, 'wrangler.example.jsonc'), path.join(root, 'css/account.css')].filter(existsSync);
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
  // 9. nothing subscription-like anywhere in the server code (comments are stripped first, so a
  //    comment may say "never a subscription"; code may not)
  const code = (t) => t.replace(/\/\*[^]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const fnCode = Object.entries(text).filter(([f]) => f.startsWith('functions/')).map(([, t]) => code(t)).join('\n');
  for (const bad of ['subscription', 'recurring', 'setup_future_usage', 'trial_period', 'billing_cycle', 'payment_method_collection', "mode: 'setup'", '/v1/prices', '/v1/plans', '/v1/invoices']) {
    note(!fnCode.toLowerCase().includes(bad), `functions/**: "${bad}" appears in code; payments are one-off only`);
  }
  // 10. no code path to a personal Anthropic key: the platform-paid upstream is Bedrock or nothing
  for (const bad of ['ANTHROPIC_API_KEY', 'api.anthropic.com', 'x-api-key', 'CLAUDE_API_KEY']) {
    note(!fnCode.includes(bad) && !code(client).includes(bad), `"${bad}" appears in site code; a personal key must never serve other users`);
  }
  note(/byo_key_only/.test(text['functions/_lib/llm.js'] || ''), 'functions/_lib/llm.js must answer byo_key_only when no upstream is set');
  // 11. prices live in one table and the markup default in one place
  const priceFiles = Object.entries(text).filter(([f, t]) => f.startsWith('functions/') && /\b(inPerM|outPerM|input|output):\s*[0-9.]+\s*[,}]/.test(code(t))).map(([f]) => f);
  note(priceFiles.length === 1 && priceFiles[0] === 'functions/_lib/prices.js', `model prices must live only in functions/_lib/prices.js (found in: ${priceFiles.join(', ') || 'nowhere'})`);
  note(/PRICES_SOURCE\s*=\s*\{[^}]*url:\s*'https:\/\/[^']+'[^}]*read:\s*'\d{4}-\d{2}-\d{2}'/.test(text['functions/_lib/prices.js'] || ''), 'functions/_lib/prices.js must name its source link and the date it was read');
  const markupAt = Object.entries(text).filter(([f, t]) => f.startsWith('functions/') && /'LLM_MARKUP_BPS'/.test(code(t))).map(([f]) => f);
  note(markupAt.length === 1 && markupAt[0] === 'functions/_lib/config.js', `LLM_MARKUP_BPS must be read in config.js only (found in: ${markupAt.join(', ')})`);
  note(/'LLM_MARKUP_BPS', 11000,/.test(text['functions/_lib/config.js'] || ''), 'the default markup must be a flat 10% (11000 bps)');
  note(!/LLM_MARKUP_BPS|CLEARING_DAYS/.test(code(text['wrangler.example.jsonc'] || '')), 'wrangler.example.jsonc must not override money defaults; they live in config.js');
  // 12. the words the account sheet must and must not use (string literals only; the sign-in
  //     method behind AUTH_PROVIDERS keeps its wording in wallet.js, which is off by default)
  const sheet = code(text['js/account/account.js'] || '').split('\n').filter((l) => !/^\s*import\s/.test(l)).join('\n');
  const strings = [...sheet.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).join('\n');
  note(strings.includes('no cash value except where the law requires'), 'js/account/account.js must say "no cash value except where the law requires"');
  note(strings.includes('may not be sold or traded'), 'js/account/account.js must say credits may not be sold or traded');
  const words = strings.replace(/no cash value except where the law requires/g, '');
  for (const [name, re] of [['gift card', /gift\s*card/i], ['voucher', /voucher/i], ['send money', /send\s+money/i], ['tip', /\btip(s|ped|ping)?\b/i], ['wallet', /wallet/i], ['cash', /cash/i], ['token resale', /resell|resale|tokens? (at|for) cost/i]]) {
    note(!re.test(words), `js/account/account.js: the word "${name}" must not appear in what users read`);
  }
  // 13. no person-to-person text: a gift carries a preset note id or nothing
  const gifts = code(text['functions/_lib/gifts.js'] || '');
  note(/GIFT_NOTES\.includes\(value\.note\)/.test(gifts) && /unknown_field|Object\.keys\(value\)/.test(gifts), 'functions/_lib/gifts.js must reject free text and unknown fields');
  note(!/message|memo|comment/i.test(code(text['migrations/0002_launch.sql'] || '').replace(/--.*$/gm, '')), 'migrations/0002_launch.sql must not add a free-text column between users');
  note(!/<textarea|h\('textarea'/.test(sheet), 'js/account/account.js must not offer a free-text box');
  // 14. launch sign-in is two providers; the rest are behind AUTH_PROVIDERS
  note(/'AUTH_PROVIDERS', \['google', 'github'\]\)/.test(text['functions/_lib/config.js'] || ''), 'config.js must default AUTH_PROVIDERS to google,github');
  // 15. the setup checklist names every launch secret under the Doppler heading
  const setup = text['docs/platform/SETUP.md'] || '';
  const doppler = (setup.split(/^## Doppler project `math-viz`.*$/m)[1] || '').split(/^## /m)[0];
  for (const k of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'TURNSTILE_SITEKEY', 'TURNSTILE_SECRET', 'HASH_SECRET', 'ADMIN_TOKEN', 'SITE_ORIGIN', 'LLM_UPSTREAM', 'BEDROCK_ACCESS_KEY_ID', 'BEDROCK_SECRET_ACCESS_KEY', 'BEDROCK_REGION', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'D1_DATABASE_ID']) {
    note(doppler.includes(`\`${k}\``), `docs/platform/SETUP.md: the Doppler section must list ${k}`);
  }
  // every env name the server reads is written down in SETUP.md
  const envNames = new Set([...fnCode.matchAll(/env\.([A-Z][A-Z0-9_]{2,})\b/g), ...fnCode.matchAll(/\(env, '([A-Z][A-Z0-9_]{2,})'/g)].map((m) => m[1]));
  for (const k of ['DB', 'KV', 'GET', 'POST']) envNames.delete(k);
  const missing = [...envNames].filter((k) => !setup.includes(k)).sort();
  note(missing.length === 0, `docs/platform/SETUP.md does not mention: ${missing.join(', ')}`);
  for (const p of problems) console.log(`  static   FAILED: ${p}`);
  if (!problems.length) console.log('  static   checks passed');
}

console.log(`platform: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
