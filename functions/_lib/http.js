// Response, cookie and request helpers shared by every route.

import { siteOrigin } from './config.js';
import { keyedHash } from './util.js';

export const SESSION_COOKIE = '__Host-mv_sid';
export const BIND_COOKIE = '__Host-mv_bind';   // ties a sign-in attempt to the browser that began it
export const REF_COOKIE = '__Host-mv_ref';

export class HttpError extends Error {
  constructor(status, code, message, extra) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.extra = extra || null;
  }
}

export function json(data, status = 200, headers) {
  const h = new Headers(headers || {});
  h.set('content-type', 'application/json; charset=utf-8');
  h.set('cache-control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers: h });
}

export function fail(status, code, message, extra) {
  return json({ ok: false, error: { code, message: message || code, ...(extra || {}) } }, status);
}

export function redirect(location, cookies = []) {
  const h = new Headers({ location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(null, { status: 302, headers: h });
}

export function readCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try { return decodeURIComponent(part.slice(eq + 1).trim()); } catch { return ''; }
  }
  return '';
}

// Every cookie here is host-only (__Host- prefix: Secure, Path=/, no Domain), HttpOnly, SameSite=Lax.
export function setCookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearCookie(name) {
  return setCookie(name, '', 0);
}

export function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || '';
}

export async function ipHash(env, request) {
  return keyedHash(env, 'ip', clientIp(request));
}

// Same-origin check for state-changing requests. Browsers send Origin on every cross-origin
// request and on same-origin POSTs; Sec-Fetch-Site is the fallback.
export function sameOrigin(env, request) {
  const origin = request.headers.get('origin');
  const site = siteOrigin(env, request);
  if (origin) return origin === site || origin === new URL(request.url).origin;
  const sfs = request.headers.get('sec-fetch-site');
  return sfs === 'same-origin';
}

export async function readBodyLimited(request, max) {
  const declared = request.headers.get('content-length');
  if (declared != null && (!/^\d+$/.test(declared.trim()) || Number(declared) > max)) throw new HttpError(413, 'too_large', 'The request is too large.');
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      try { await reader.cancel(); } catch { /* already failing */ }
      throw new HttpError(413, 'too_large', 'The request is too large.');
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
  return buf;
}

export async function readJson(request, max = 16_384) {
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new HttpError(415, 'bad_content_type', 'Send JSON.');
  const bytes = await readBodyLimited(request, max);
  try {
    const v = JSON.parse(new TextDecoder().decode(bytes));
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('shape');
    return { value: v, bytes };
  } catch {
    throw new HttpError(400, 'bad_json', 'The request body is not a JSON object.');
  }
}

// Only a path on this site, never an API or auth route, never another origin.
export function safeReturn(raw, origin) {
  const home = '/';
  if (typeof raw !== 'string' || !raw || raw.length > 400) return home;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /[\u0000-\u001f\u007f]/.test(raw)) return home;
  try {
    const url = new URL(raw, origin);
    if (url.origin !== origin) return home;
    const p = decodeURIComponent(url.pathname).toLowerCase();
    if (p.startsWith('//') || p.startsWith('/auth/') || p.startsWith('/api/')) return home;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return home;
  }
}

export function securityHeaders(response) {
  const h = new Headers(response.headers);
  if (!h.has('cache-control')) h.set('cache-control', 'no-store');
  h.set('x-content-type-options', 'nosniff');
  h.set('referrer-policy', 'no-referrer');
  h.set('x-frame-options', 'DENY');
  h.set('cross-origin-resource-policy', 'same-origin');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}

export function configured(env) {
  return !!(env && env.DB && typeof env.DB.prepare === 'function' && typeof env.HASH_SECRET === 'string' && env.HASH_SECRET.length >= 16);
}
