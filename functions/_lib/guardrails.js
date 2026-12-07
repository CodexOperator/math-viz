// Rate limits (fixed windows in D1) and the Turnstile check.
// Pages Functions cannot use the Workers rate-limiting binding, and KV counters are not atomic,
// so the counter is one atomic D1 upsert.

import { HttpError, clientIp } from './http.js';

export async function hit(env, key, limit, windowSec, now) {
  const win = Math.floor(now / windowSec);
  const row = await env.DB.prepare(
    'INSERT INTO rate (key, win, n) VALUES (?, ?, 1) ON CONFLICT(key, win) DO UPDATE SET n = n + 1 RETURNING n',
  ).bind(`${key}:${windowSec}`, win).first();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM rate WHERE key LIKE ? AND win < ?').bind(`%:${windowSec}`, win - 2).run();
  return { ok: row.n <= limit, n: row.n, retryAfter: (win + 1) * windowSec - now };
}

export async function limit(env, key, max, windowSec, now) {
  const r = await hit(env, key, max, windowSec, now);
  if (!r.ok) throw new HttpError(429, 'rate_limited', 'Too many tries. Wait a little and try again.', { retryAfter: r.retryAfter });
}

// Turnstile is on when TURNSTILE_SECRET is set. Then a token is required wherever this is called.
export function turnstileOn(env) {
  return !!(env && env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY);
}

export async function requireTurnstile(env, request, token, fetchFn = fetch) {
  if (!turnstileOn(env)) return;
  if (typeof token !== 'string' || !token || token.length > 2048) throw new HttpError(403, 'turnstile_required', 'Complete the check and try again.');
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
  const ip = clientIp(request);
  if (ip) body.set('remoteip', ip);
  let out = null;
  try {
    const res = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    out = await res.json();
  } catch { /* treated as a failed check below */ }
  if (!out || out.success !== true) throw new HttpError(403, 'turnstile_failed', 'The check did not pass. Try again.');
}
