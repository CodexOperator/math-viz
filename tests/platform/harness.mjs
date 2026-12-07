// Calls the Pages Functions the way Cloudflare would: file-based routes, [param] segments and the
// _middleware.js of the folder. Also a cookie jar that obeys Set-Cookie, and fake identity providers.

import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ALL_PROVIDERS, NO_AGE_GATE, ROOT, fakeFetch } from './fakes.mjs';

const FN = path.join(ROOT, 'functions');
const routes = [];
(function walk(dir, parts) {
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) { if (name !== '_lib') walk(full, [...parts, name]); continue; }
    if (!name.endsWith('.js') || name.startsWith('_')) continue;
    const segs = [...parts, name.slice(0, -3)];
    const params = [];
    const re = new RegExp(`^/${segs.map((s) => { const m = /^\[(.+)\]$/.exec(s); if (m) { params.push(m[1]); return '([^/]+)'; } return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('/')}$`);
    routes.push({ re, params, file: full, dynamic: params.length });
  }
})(FN, []);
routes.sort((a, b) => a.dynamic - b.dynamic);

export class Jar {
  constructor() { this.c = new Map(); }
  take(res) {
    for (const line of res.headers.getSetCookie ? res.headers.getSetCookie() : []) {
      const [pair, ...attrs] = line.split(';').map((s) => s.trim());
      const i = pair.indexOf('=');
      const name = pair.slice(0, i); const value = pair.slice(i + 1);
      const maxAge = attrs.find((a) => /^max-age=/i.test(a));
      if (name.startsWith('__Host-')) {
        const lower = attrs.map((a) => a.toLowerCase());
        if (!lower.includes('secure') || !lower.includes('path=/') || lower.some((a) => a.startsWith('domain='))) throw new Error(`cookie ${name} breaks the __Host- rules`);
        if (!lower.includes('httponly') || !lower.includes('samesite=lax')) throw new Error(`cookie ${name} must be HttpOnly and SameSite=Lax`);
      }
      if ((maxAge && Number(maxAge.split('=')[1]) <= 0) || value === '') this.c.delete(name); else this.c.set(name, value);
    }
  }
  header() { return [...this.c].map(([k, v]) => `${k}=${v}`).join('; '); }
  get(name) { return this.c.get(name); }
}

export const ORIGIN = 'https://site.test';

// call(env, 'POST', '/api/gift', { jar, json, csrf, origin, headers })
export async function call(env, method, target, opts = {}) {
  const url = new URL(target, ORIGIN);
  const headers = new Headers(opts.headers || {});
  if (opts.jar && opts.jar.header()) headers.set('cookie', opts.jar.header());
  if (method !== 'GET' && opts.origin !== null) headers.set('origin', opts.origin || ORIGIN);
  if (opts.csrf) headers.set('x-csrf-token', opts.csrf);
  if (opts.ip) headers.set('cf-connecting-ip', opts.ip);
  let body;
  if (opts.json !== undefined) { headers.set('content-type', 'application/json'); body = JSON.stringify(opts.json); }
  if (opts.raw !== undefined) body = opts.raw;
  const request = new Request(url, { method, headers, body });
  const res = await handle(env, request);
  if (opts.jar) opts.jar.take(res);
  return res;
}

// Route one Request the way Pages would. Returns the Response (with .waits = waitUntil promises).
export async function handle(env, request) {
  const url = new URL(request.url);
  const method = request.method;
  const hit = routes.find((r) => r.re.test(url.pathname));
  const waits = [];
  const context = { request, env, params: {}, waitUntil: (p) => waits.push(p), next: async () => new Response('not found', { status: 404 }) };
  let handler = async () => new Response('not found', { status: 404 });
  if (hit) {
    const m = hit.re.exec(url.pathname);
    hit.params.forEach((p, i) => { context.params[p] = decodeURIComponent(m[i + 1]); });
    const mod = await import(pathToFileURL(hit.file).href);
    const fn = mod[`onRequest${method[0]}${method.slice(1).toLowerCase()}`] || mod.onRequest;
    handler = fn ? () => fn(context) : async () => new Response('method not allowed', { status: 405 });
  }
  const top = url.pathname.split('/')[1];
  let res;
  if (top === 'api' || top === 'auth') {
    const mw = await import(pathToFileURL(path.join(FN, top, '_middleware.js')).href);
    res = await mw.onRequest({ ...context, next: handler });
  } else res = await handler();
  res.waits = waits;
  return res;
}

export async function getJson(env, target, opts) {
  const res = await call(env, 'GET', target, opts);
  return { status: res.status, body: await res.json() };
}
export async function postJson(env, target, json, opts = {}) {
  const res = await call(env, 'POST', target, { ...opts, json });
  let body = null;
  try { body = await res.json(); } catch { /* not JSON */ }
  return { status: res.status, body, res };
}

// ---- Fake identity providers --------------------------------------------------------------------
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-key-1', alg: 'RS256', use: 'sig' };
const b64u = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

export function makeIdToken(claims, { key = privateKey, kid = 'test-key-1', alg = 'RS256' } = {}) {
  const head = b64u({ alg, kid, typ: 'JWT' });
  const body = b64u(claims);
  const sig = alg === 'none' ? '' : crypto.sign('sha256', Buffer.from(`${head}.${body}`), key).toString('base64url');
  return `${head}.${body}.${sig}`;
}
export const wrongKey = other.privateKey;

// A pretend world of providers. `people` maps an authorization code to who is signing in.
// The token endpoints check PKCE the way a real provider does.
export function providerWorld() {
  const world = {
    codes: new Map(),            // code -> { provider, sub, name, challenge, nonce, redirect_uri }
    tamper: {},                  // knobs tests flip: { idToken(claims) -> claims, signWith, alg, skipPkceCheck }
    calls: [],
  };
  const pkceOk = async (c, verifier) => {
    if (!c.challenge) return true;
    const d = crypto.createHash('sha256').update(verifier || '').digest('base64url');
    return d === c.challenge;
  };
  const tokenFor = (provider) => async ({ body, headers }) => {
    const p = new URLSearchParams(body);
    world.calls.push({ provider, params: Object.fromEntries(p), auth: headers.get('authorization') });
    const c = world.codes.get(p.get('code'));
    world.codes.delete(p.get('code'));                 // codes are single use
    if (!c || c.provider !== provider) return new Response('{"error":"invalid_grant"}', { status: 400 });
    if (p.get('redirect_uri') !== c.redirect_uri) return new Response('{"error":"redirect_mismatch"}', { status: 400 });
    if (!(await pkceOk(c, p.get('code_verifier')))) return new Response('{"error":"invalid_grant","error_description":"pkce"}', { status: 400 });
    const out = { access_token: `at-${provider}-${c.sub}`, token_type: 'bearer' };
    if (provider === 'google' || provider === 'facebook') {
      let claims = {
        iss: provider === 'google' ? 'https://accounts.google.com' : 'https://www.facebook.com',
        aud: provider === 'google' ? 'google-client' : 'fb-app', sub: c.sub, name: c.name, nonce: c.nonce,
        iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 600,
      };
      if (world.tamper.idToken) claims = world.tamper.idToken(claims);
      out.id_token = makeIdToken(claims, { key: world.tamper.signWith || privateKey, alg: world.tamper.alg || 'RS256' });
    }
    if (provider === 'instagram') out.user_id = c.sub;
    return out;
  };
  const who = (auth) => { const m = /^Bearer at-([a-z]+)-(.+)$/.exec(auth || ''); return m ? m[2] : null; };
  world.fetch = fakeFetch([
    ['https://www.googleapis.com/oauth2/v3/certs', () => ({ keys: [jwk] })],
    ['https://www.facebook.com/.well-known/oauth/openid/jwks/', () => ({ keys: [jwk] })],
    ['https://oauth2.googleapis.com/token', tokenFor('google')],
    ['https://github.com/login/oauth/access_token', tokenFor('github')],
    ['https://api.x.com/2/oauth2/token', tokenFor('x')],
    [/^https:\/\/graph\.facebook\.com\/v[\d.]+\/oauth\/access_token/, tokenFor('facebook')],
    ['https://api.instagram.com/oauth/access_token', tokenFor('instagram')],
    ['https://api.github.com/user', ({ headers }) => ({ id: Number(who(headers.get('authorization'))), login: 'octo', name: 'Octo Cat' })],
    ['https://api.x.com/2/users/me', ({ headers }) => ({ data: { id: who(headers.get('authorization')), username: 'xuser', name: 'X User' } })],
    [/^https:\/\/graph\.facebook\.com\/v[\d.]+\/me/, ({ headers }) => ({ id: who(headers.get('authorization')), name: 'FB User' })],
    ['https://graph.instagram.com/me', ({ headers }) => ({ user_id: who(headers.get('authorization')), username: 'ig.pro' })],
  ]);
  // Play the provider's side of the redirect: read the authorize URL, mint a code, return the callback URL.
  world.approve = (location, { sub, name = 'Test Person', provider }) => {
    const u = new URL(location);
    const code = `code-${crypto.randomBytes(6).toString('hex')}`;
    world.codes.set(code, { provider, sub: String(sub), name, challenge: u.searchParams.get('code_challenge'), nonce: u.searchParams.get('nonce'), redirect_uri: u.searchParams.get('redirect_uri') });
    const back = new URL(u.searchParams.get('redirect_uri'));
    back.searchParams.set('code', code);
    back.searchParams.set('state', u.searchParams.get('state'));
    return { url: `${back.pathname}${back.search}`, authorize: u, code };
  };
  return world;
}

export const PROVIDER_ENV = {
  ...ALL_PROVIDERS, ...NO_AGE_GATE,
  GOOGLE_CLIENT_ID: 'google-client', GOOGLE_CLIENT_SECRET: 'google-secret',
  GITHUB_CLIENT_ID: 'gh-client', GITHUB_CLIENT_SECRET: 'gh-secret',
  X_CLIENT_ID: 'x-client', X_CLIENT_SECRET: 'x-secret',
  FACEBOOK_APP_ID: 'fb-app', FACEBOOK_APP_SECRET: 'fb-secret',
  INSTAGRAM_APP_ID: 'ig-app', INSTAGRAM_APP_SECRET: 'ig-secret',
};

// Full sign-in through a fake provider. Returns the final landing response.
export async function signIn(env, world, jar, provider, sub, { query = '', name, ip } = {}) {
  const start = await call(env, 'GET', `/auth/${provider}/start${query}`, { jar, ip });
  if (start.status !== 302) return start;
  const { url } = world.approve(start.headers.get('location'), { sub, name, provider });
  return call(env, 'GET', url, { jar, ip });
}
