// One wrapper for every JSON route: configuration check, session, CSRF, and errors as JSON.

import { cfg } from './config.js';
import { HttpError, configured, fail, json, sameOrigin } from './http.js';
import { LedgerError } from './ledger.js';
import { readSession, requireCsrf } from './session.js';
import { nowSec } from './util.js';

const LEDGER_STATUS = { insufficient: 402, debt: 402, busy: 503, no_account: 404, no_recipient: 404, frozen: 403, gifts_off: 404, bad_link: 404, bad_invite: 404, already_trial: 403, promo_budget: 429, gift_cap: 429, recipient_cap: 409 };

export function errorResponse(err) {
  if (err instanceof HttpError) return fail(err.status, err.code, err.message, err.extra);
  if (err instanceof LedgerError) return fail(LEDGER_STATUS[err.code] || 400, err.code, err.message, err.extra);
  console.error('[mv] route failed:', err && err.message ? err.message : 'unknown');   // message only: no bodies, no tokens
  return fail(500, 'server_error', 'Something went wrong on the server.');
}

// opts.auth: a session is required.  opts.write: 'csrf' (session + CSRF token) or 'origin' (same-origin only, for sign-in steps).
export function route(handler, opts = {}) {
  return async (context) => {
    const { request, env } = context;
    try {
      if (!configured(env)) return fail(503, 'not_configured', 'The account service is not set up.');
      const now = nowSec();
      const session = await readSession(env, request, now);
      if ((opts.auth || opts.write === 'csrf') && !session) throw new HttpError(401, 'signed_out', 'Sign in first.');
      if (opts.write === 'csrf') requireCsrf(env, request, session);
      if (opts.write === 'origin' && !sameOrigin(env, request)) throw new HttpError(403, 'bad_origin', 'This request did not come from the site.');
      const out = await handler({ context, request, env, session, now, c: cfg(env) });
      return out instanceof Response ? out : json({ ok: true, ...(out || {}) });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export function requireAdmin(env, request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const want = env.ADMIN_TOKEN;
  if (typeof want !== 'string' || want.length < 24) throw new HttpError(404, 'not_found', 'Not found.');
  let diff = token.length ^ want.length;
  for (let i = 0; i < Math.max(token.length, want.length); i += 1) diff |= (token.charCodeAt(i) || 0) ^ (want.charCodeAt(i) || 0);
  if (diff !== 0) throw new HttpError(404, 'not_found', 'Not found.');
}
