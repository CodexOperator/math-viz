// Authorization Code flow with PKCE (S256), a one-time state bound to the browser, and an OIDC
// nonce where the provider is OpenID Connect. The site is a confidential client: tokens are used
// once on the server to read the user's id and are then thrown away. Nothing is stored but the id
// and a display name. See docs/platform/auth.md for each provider's quirks.

import { cfg, providerOn, siteOrigin } from './config.js';
import { BIND_COOKIE, HttpError, clientIp, readCookie, redirect, safeReturn, setCookie } from './http.js';
import { ageBlocked } from './age.js';
import { limit, requireTurnstile } from './guardrails.js';
import { readSession, recentlyReauthed } from './session.js';
import { completeLogin } from './users.js';
import { b64urlToBytes, cleanName, hmacHex, keyedHash, randomToken, safeEqual, sha256B64url, sha256Hex } from './util.js';

const fx = (env) => env.__fetch || fetch;
const has = (env, ...names) => names.every((n) => typeof env[n] === 'string' && env[n].length > 0);

// ---- Provider table ----------------------------------------------------------------------------
export const OAUTH = {
  google: {
    label: 'Google',
    ready: (env) => has(env, 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'),
    client: (env) => [env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET],
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    scope: 'openid profile',                       // no email: the site does not need one
    pkce: true,
    oidc: { jwks: 'https://www.googleapis.com/oauth2/v3/certs', issuers: ['https://accounts.google.com', 'accounts.google.com'] },
    extra: { prompt: 'select_account' },
    identity: async ({ claims }) => ({ subject: String(claims.sub), display: claims.name || claims.given_name || 'Google account' }),
  },
  github: {
    label: 'GitHub',
    ready: (env) => has(env, 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'),
    client: (env) => [env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET],
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    scope: '',                                     // empty scope: public profile only, read-only
    pkce: true,
    identity: async ({ env, token }) => {
      const res = await fx(env)('https://api.github.com/user', {
        headers: { authorization: `Bearer ${token.access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'mathviz-sign-in' },
      });
      if (!res.ok) return null;
      const u = await res.json();
      if (typeof u.id !== 'number' && typeof u.id !== 'string') return null;
      return { subject: String(u.id), display: u.name || u.login || 'GitHub account' };   // the numeric id is stable; the login is not
    },
  },
  x: {
    label: 'X',
    ready: (env) => has(env, 'X_CLIENT_ID', 'X_CLIENT_SECRET'),
    client: (env) => [env.X_CLIENT_ID, env.X_CLIENT_SECRET],
    authorize: 'https://x.com/i/oauth2/authorize',
    token: 'https://api.x.com/2/oauth2/token',
    scope: 'users.read tweet.read',
    pkce: true,
    basicAuth: true,
    identity: async ({ env, token }) => {
      const res = await fx(env)('https://api.x.com/2/users/me', { headers: { authorization: `Bearer ${token.access_token}`, accept: 'application/json' } });
      if (!res.ok) return null;
      const j = await res.json();
      if (!j || !j.data || !j.data.id) return null;
      return { subject: String(j.data.id), display: j.data.name || (j.data.username ? `@${j.data.username}` : 'X account') };
    },
  },
  facebook: {
    label: 'Facebook',
    ready: (env) => has(env, 'FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'),
    client: (env) => [env.FACEBOOK_APP_ID, env.FACEBOOK_APP_SECRET],
    authorize: (env) => `https://www.facebook.com/${env.FACEBOOK_GRAPH_VERSION || 'v27.0'}/dialog/oauth`,
    token: (env) => `https://graph.facebook.com/${env.FACEBOOK_GRAPH_VERSION || 'v27.0'}/oauth/access_token`,
    // 'oidc' (default): scope openid, id_token checked with nonce. 'graph': /me with appsecret_proof.
    // Pick one before launch and keep it: the two modes may not return the same id for a person.
    scope: (env) => (env.FACEBOOK_MODE === 'graph' ? 'public_profile' : 'openid public_profile'),
    pkce: true,
    oidc: { jwks: 'https://www.facebook.com/.well-known/oauth/openid/jwks/', issuers: ['https://www.facebook.com'], when: (env) => env.FACEBOOK_MODE !== 'graph' },
    identity: async ({ env, token, claims }) => {
      if (claims) return { subject: String(claims.sub), display: claims.name || 'Facebook account' };
      const proof = await hmacHex(env.FACEBOOK_APP_SECRET, token.access_token);
      const url = `https://graph.facebook.com/${env.FACEBOOK_GRAPH_VERSION || 'v27.0'}/me?fields=id,name&appsecret_proof=${proof}`;
      const res = await fx(env)(url, { headers: { authorization: `Bearer ${token.access_token}` } });
      if (!res.ok) return null;
      const u = await res.json();
      if (!u || !u.id) return null;
      return { subject: String(u.id), display: u.name || 'Facebook account' };
    },
  },
  // "Instagram API with Instagram Login". Only Instagram PROFESSIONAL accounts (business or creator)
  // can use it; personal accounts cannot sign in to third-party sites since the Basic Display API
  // closed on 4 December 2024. No PKCE and no OIDC are documented, so this flow rests on state alone.
  instagram: {
    label: 'Instagram',
    professionalOnly: true,
    ready: (env) => has(env, 'INSTAGRAM_APP_ID', 'INSTAGRAM_APP_SECRET'),
    client: (env) => [env.INSTAGRAM_APP_ID, env.INSTAGRAM_APP_SECRET],
    authorize: 'https://www.instagram.com/oauth/authorize',
    token: 'https://api.instagram.com/oauth/access_token',
    scope: 'instagram_business_basic',
    pkce: false,
    identity: async ({ env, token }) => {
      const t = Array.isArray(token.data) && token.data[0] ? token.data[0] : token;
      if (!t.access_token) return null;
      const res = await fx(env)('https://graph.instagram.com/me?fields=user_id,username', { headers: { authorization: `Bearer ${t.access_token}` } });
      if (!res.ok) return null;
      const u = await res.json();
      const id = u && (u.user_id || u.id);
      if (!id) return null;
      if (t.user_id && String(t.user_id) !== String(id)) return null;
      return { subject: String(id), display: u.username ? `@${u.username}` : 'Instagram account' };
    },
  },
};

const val = (v, env) => (typeof v === 'function' ? v(env) : v);

// A provider is offered only when it is switched on (AUTH_PROVIDERS; Google and GitHub by default)
// AND its keys are set. Everything else (x, facebook, instagram) stays in this file, dormant.
export const providerLive = (env, id) => Object.prototype.hasOwnProperty.call(OAUTH, id) && providerOn(env, id) && OAUTH[id].ready(env);

export function providerFlags(env) {
  const out = {};
  for (const id of Object.keys(OAUTH)) out[id] = providerLive(env, id);
  return out;
}

export function redirectUri(env, request, provider) {
  return `${siteOrigin(env, request)}/auth/${provider}/callback`;   // one fixed URI per provider (mix-up defence)
}

// ---- Shared by OAuth and SIWE: the one-time, browser-bound attempt row ---------------------------
export async function openAttempt(env, { kind, key, provider, verifier = null, nonce = null, intent, userId = null, refCode = null, returnTo = null, data = null }, now) {
  const bind = randomToken(24);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM auth_tx WHERE expires_at < ?').bind(now),
    env.DB.prepare('INSERT INTO auth_tx (key_hash, kind, provider, verifier, nonce, binding_hash, intent, user_id, ref_code, return_to, data, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(await sha256Hex(`${kind}:${key}`), kind, provider, verifier, nonce, await sha256Hex(bind), intent, userId, refCode, returnTo, data, now + cfg(env).authTxSec),
  ]);
  return setCookie(BIND_COOKIE, bind, cfg(env).authTxSec);
}

// Deletes and returns the attempt in one statement, so a state or nonce works exactly once.
export async function takeAttempt(env, request, kind, key, now) {
  if (typeof key !== 'string' || !key || key.length > 200) return null;
  const row = await env.DB.prepare('DELETE FROM auth_tx WHERE key_hash = ? AND kind = ? RETURNING *').bind(await sha256Hex(`${kind}:${key}`), kind).first();
  if (!row || row.expires_at <= now) return null;
  const bind = readCookie(request, BIND_COOKIE);
  if (!bind || !safeEqual(await sha256Hex(bind), row.binding_hash)) return null;   // not the browser that began it
  return row;
}

export async function resolveIntent(env, request, url, now) {
  const intent = ['login', 'link', 'reauth'].includes(url.searchParams.get('intent')) ? url.searchParams.get('intent') : 'login';
  let userId = null;
  if (intent !== 'login') {
    const session = await readSession(env, request, now);
    if (!session) throw new HttpError(401, 'signed_out', 'Sign in first.');
    if (intent === 'link' && !recentlyReauthed(env, session, now)) throw new HttpError(403, 'reauth_required', 'Confirm it is you first, then link.');
    userId = session.userId;
  }
  const ref = (url.searchParams.get('ref') || '').toUpperCase();
  return { intent, userId, refCode: /^[A-Z0-9]{6,16}$/.test(ref) ? ref : null };
}

// ---- Start ------------------------------------------------------------------------------------
export async function beginOAuth(context, provider) {
  const { request, env } = context;
  const p = providerLive(env, provider) ? OAUTH[provider] : null;
  if (!p) throw new HttpError(404, 'no_provider', 'That sign-in is not available.');
  const now = Math.floor(Date.now() / 1000);
  const url = new URL(request.url);
  if (cfg(env).ageGate && ageBlocked(request)) return redirect('/?account=age_blocked');
  await limit(env, `signin:${await keyedHash(env, 'ip', clientIp(request))}`, cfg(env).signinPerIp10m, 600, now);
  await requireTurnstile(env, request, url.searchParams.get('ts'), fx(env));
  const { intent, userId, refCode } = await resolveIntent(env, request, url, now);
  const origin = siteOrigin(env, request);
  const state = randomToken(32);
  const verifier = randomToken(48);
  const useOidc = p.oidc && (!p.oidc.when || p.oidc.when(env));
  const nonce = useOidc ? randomToken(24) : null;
  const bindCookie = await openAttempt(env, {
    kind: 'oauth', key: state, provider, verifier, nonce, intent, userId, refCode,
    returnTo: safeReturn(url.searchParams.get('return') || '/', origin),
  }, now);
  const q = new URLSearchParams({ response_type: 'code', client_id: p.client(env)[0], redirect_uri: redirectUri(env, request, provider), state });
  const scope = val(p.scope, env);
  if (scope) q.set('scope', scope);
  if (p.pkce) { q.set('code_challenge', await sha256B64url(verifier)); q.set('code_challenge_method', 'S256'); }
  if (nonce) q.set('nonce', nonce);
  for (const [k, v] of Object.entries(p.extra || {})) q.set(k, v);
  return redirect(`${val(p.authorize, env)}?${q}`, [bindCookie]);
}

// ---- ID token (OIDC) ----------------------------------------------------------------------------
const jwksMemo = new Map();

async function loadJwks(env, url, force) {
  const memo = jwksMemo.get(url);
  const fresh = (m) => m && Date.now() - m.at < 3600_000;
  if (!force && fresh(memo)) return memo.keys;
  if (!force && env.KV) {
    try {
      const cached = await env.KV.get(`jwks:${url}`, 'json');
      if (cached && fresh(cached)) { jwksMemo.set(url, cached); return cached.keys; }
    } catch { /* the cache is optional */ }
  }
  const res = await fx(env)(url, { headers: { accept: 'application/json' } });
  if (!res.ok) return memo ? memo.keys : [];
  const j = await res.json();
  const entry = { at: Date.now(), keys: Array.isArray(j.keys) ? j.keys : [] };
  jwksMemo.set(url, entry);
  if (env.KV) { try { await env.KV.put(`jwks:${url}`, JSON.stringify(entry), { expirationTtl: 3600 }); } catch { /* optional */ } }
  return entry.keys;
}

export async function verifyIdToken(env, idToken, { jwks, issuers, audience, nonce }, nowMs = Date.now()) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) return null;
  let header; let claims; let sig;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
    sig = b64urlToBytes(parts[2]);
  } catch { return null; }
  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string') return null;   // one algorithm, never "none"
  if (!claims || typeof claims !== 'object') return null;
  let keys = await loadJwks(env, jwks, false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) { keys = await loadJwks(env, jwks, true); jwk = keys.find((k) => k.kid === header.kid); }
  if (!jwk || jwk.kty !== 'RSA') return null;
  let good = false;
  try {
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    good = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  } catch { return null; }
  if (!good) return null;
  if (!issuers.includes(claims.iss)) return null;
  const audOk = claims.aud === audience || (Array.isArray(claims.aud) && claims.aud.includes(audience));
  if (!audOk) return null;
  if (Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== audience) return null;
  if (claims.azp != null && claims.azp !== audience) return null;
  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= nowMs - 60_000) return null;
  if (typeof claims.iat === 'number' && claims.iat * 1000 > nowMs + 300_000) return null;
  if (typeof nonce !== 'string' || typeof claims.nonce !== 'string' || !safeEqual(claims.nonce, nonce)) return null;
  if (claims.sub == null || claims.sub === '') return null;
  return claims;
}

// ---- Callback ----------------------------------------------------------------------------------
function landing(env, request, returnTo, code, cookies = []) {
  const origin = siteOrigin(env, request);
  const dest = new URL(safeReturn(returnTo || '/', origin), origin);
  dest.searchParams.set('account', code);
  return redirect(`${dest.pathname}${dest.search}${dest.hash}`, cookies);
}

export async function finishOAuth(context, provider) {
  const { request, env } = context;
  const p = providerLive(env, provider) ? OAUTH[provider] : null;
  if (!p) throw new HttpError(404, 'no_provider', 'That sign-in is not available.');
  const now = Math.floor(Date.now() / 1000);
  const url = new URL(request.url);
  const tx = await takeAttempt(env, request, 'oauth', url.searchParams.get('state') || '', now);
  if (!tx || tx.provider !== provider) return landing(env, request, '/', 'failed');
  if (url.searchParams.get('error')) return landing(env, request, tx.return_to, url.searchParams.get('error') === 'access_denied' ? 'cancelled' : 'failed');
  const code = url.searchParams.get('code') || '';
  if (!code || code.length > 2000) return landing(env, request, tx.return_to, 'failed');
  const useOidc = p.oidc && (!p.oidc.when || p.oidc.when(env));
  // RFC 9207: when the provider names itself in the response, it must be the one we asked.
  const iss = url.searchParams.get('iss');
  if (iss && p.oidc && !p.oidc.issuers.includes(iss)) return landing(env, request, tx.return_to, 'failed');
  try {
    const [clientId, clientSecret] = p.client(env);
    const body = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(env, request, provider) });
    if (p.pkce) body.set('code_verifier', tx.verifier);
    const headers = { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' };
    if (p.basicAuth) headers.authorization = `Basic ${btoa(`${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`)}`;
    else { body.set('client_id', clientId); body.set('client_secret', clientSecret); }
    const res = await fx(env)(val(p.token, env), { method: 'POST', headers, body });
    if (!res.ok) return landing(env, request, tx.return_to, 'failed');
    const token = await res.json();
    let claims = null;
    if (useOidc) {
      claims = await verifyIdToken(env, token.id_token, { jwks: p.oidc.jwks, issuers: p.oidc.issuers, audience: clientId, nonce: tx.nonce });
      if (!claims) return landing(env, request, tx.return_to, 'failed');
    } else if (!token.access_token && !(Array.isArray(token.data) && token.data[0])) {
      return landing(env, request, tx.return_to, 'failed');
    }
    const who = await p.identity({ env, token, claims });
    if (!who || !who.subject || !/^[A-Za-z0-9._:-]{1,128}$/.test(who.subject)) return landing(env, request, tx.return_to, 'failed');
    const done = await completeLogin(env, request, { provider, subject: who.subject, display: cleanName(who.display) }, tx, now);
    return landing(env, request, tx.return_to, done.notice, done.cookies);
  } catch (err) {
    if (err instanceof HttpError) return landing(env, request, tx.return_to, err.code);
    console.error(`[mv] ${provider} sign-in failed`);   // never log tokens or codes
    return landing(env, request, tx.return_to, 'failed');
  }
}
