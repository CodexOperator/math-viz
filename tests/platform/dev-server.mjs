#!/usr/bin/env node
// A local preview of the account UI with NO cloud account, NO wrangler and NO real provider:
//   node --no-warnings tests/platform/dev-server.mjs 8156      then open http://localhost:8156/
// It serves the static site, runs the Pages Functions in-process against an in-memory database,
// and adds /__dev/login?as=<name>&credits=<n>, which signs a pretend person in. Everything is
// forgotten when the process stops. Never deploy this file's behaviour: it is test scaffolding.
// (For the real local stack, with real bindings, use `wrangler pages dev` as SETUP.md describes.)

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, baseEnv } from './fakes.mjs';
import { handle } from './harness.mjs';
import { completeLogin } from '../../functions/_lib/users.js';
import { adjust, creditPurchase } from '../../functions/_lib/ledger.js';
import { cfg } from '../../functions/_lib/config.js';

const port = Number(process.argv[2] || 8156);
const origin = `http://localhost:${port}`;
// Launch defaults, except that waiting periods are zero so every screen can be reached at once.
// No payment keys and no model upstream are set: the buy screen says so and the helper is "your own key".
const env = baseEnv({ SITE_ORIGIN: origin, CLEARING_DAYS: '0', GIFT_SENDER_AGE_DAYS: '0', GIFT_RECIPIENT_AGE_DAYS: '0', INVITER_AGE_DAYS: '0', ...(process.env.DEV_ENV ? JSON.parse(process.env.DEV_ENV) : {}) });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

async function devLogin(request, url) {
  const name = (url.searchParams.get('as') || 'Ada').slice(0, 30);
  const now = Math.floor(Date.now() / 1000);
  const done = await completeLogin(env, request, { provider: 'google', subject: `dev-${name.toLowerCase()}`, display: name }, { intent: 'login', ref_code: null }, now);
  const n = Number(url.searchParams.get('credits') || 0);
  if (n > 0) await adjust(env.DB, { userId: done.userId, amount: Math.round(n * 1e6), reason: 'dev preview grant', admin: 'dev', idem: `dev-${done.userId}-${now}`, now });
  // &adult=1 answers the age screen; &bought=<credits> pretends a paid, cleared purchase (so gifts and trial links can be tried)
  if (url.searchParams.get('adult') === '1') env.DB.q('UPDATE users SET adult = 1 WHERE id = ?', done.userId);
  const b = Number(url.searchParams.get('bought') || 0);
  if (b > 0) {
    const pid = `dev-p-${done.userId}-${now}`;
    env.DB.q('INSERT INTO purchases (id, user_id, amount_cents, currency, credits, payment_intent, card_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', pid, done.userId, b, 'usd', Math.round(b * 1e6), `pi_${pid}`, `card-${pid}`, now - 86400);
    await creditPurchase(env.DB, cfg(env), pid, now - 86400);
  }
  const headers = new Headers({ location: `/?account=${done.notice}` });
  for (const c of done.cookies) headers.append('set-cookie', c);
  return new Response(null, { status: 302, headers });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    const request = new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    let out;
    if (url.pathname === '/__dev/login') out = await devLogin(request, url);
    else if (/^\/(api|auth)\//.test(url.pathname) || url.pathname === '/js/account/probe/status.json') out = await handle(env, request);
    if (out) {
      const h = {};
      out.headers.forEach((v, k) => { if (k !== 'set-cookie') h[k] = v; });
      const cookies = out.headers.getSetCookie();
      if (cookies.length) h['set-cookie'] = cookies;
      res.writeHead(out.status, h);
      res.end(Buffer.from(await out.arrayBuffer()));
      return;
    }
    const rel = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
    const file = path.join(ROOT, rel === '' ? 'index.html' : rel);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  } catch (err) {
    res.writeHead(err && err.code === 'ENOENT' ? 404 : 500, { 'content-type': 'text/plain' });
    res.end(err && err.code === 'ENOENT' ? 'not found' : 'error');
  }
}).listen(port, '127.0.0.1', () => console.log(`preview on ${origin}  (pretend sign-in: ${origin}/__dev/login?as=Ada&adult=1&bought=3000)`));
