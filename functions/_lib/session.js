// Server-side sessions. The cookie holds an opaque random id; the database holds its SHA-256.
// A stolen database dump therefore contains no usable session ids.
//   - a new id on every sign-in (rotation), the old one deleted
//   - idle timeout and absolute timeout, both checked on every request
//   - "sign out everywhere" deletes every row of the user
//   - each session carries a CSRF token; state-changing routes require it (see requireCsrf)

import { cfg } from './config.js';
import { HttpError, SESSION_COOKIE, clearCookie, readCookie, sameOrigin, setCookie } from './http.js';
import { randomToken, safeEqual, sha256Hex } from './util.js';

const TOUCH_EVERY_SEC = 300;

export async function createSession(env, userId, now, oldToken = '') {
  const c = cfg(env);
  const token = randomToken(32);
  const csrf = randomToken(24);
  const stmts = [];
  if (oldToken) stmts.push(env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256Hex(oldToken)));
  stmts.push(env.DB.prepare('INSERT INTO sessions (id_hash, user_id, csrf, created_at, last_seen_at, expires_at, reauth_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(await sha256Hex(token), userId, csrf, now, now, now + c.sessionAbsoluteSec, now));
  stmts.push(env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now));
  await env.DB.batch(stmts);
  return { token, csrf, cookie: setCookie(SESSION_COOKIE, token, c.sessionAbsoluteSec) };
}

// Returns { userId, csrf, reauthAt, idHash, user } or null. Expired rows are removed on sight.
export async function readSession(env, request, now) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || token.length < 20 || token.length > 100) return null;
  const c = cfg(env);
  const idHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    'SELECT s.user_id, s.csrf, s.created_at, s.last_seen_at, s.expires_at, s.reauth_at, u.display_name, u.code, u.created_at AS user_created, u.frozen, u.deleted_at, u.adult '
    + 'FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?',
  ).bind(idHash).first();
  if (!row) return null;
  if (row.deleted_at || now >= row.expires_at || now - row.last_seen_at > c.sessionIdleSec) {
    await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(idHash).run();
    return null;
  }
  if (now - row.last_seen_at > TOUCH_EVERY_SEC) {
    await env.DB.prepare('UPDATE sessions SET last_seen_at = ? WHERE id_hash = ?').bind(now, idHash).run();
  }
  return {
    idHash, token, userId: row.user_id, csrf: row.csrf, reauthAt: row.reauth_at, createdAt: row.created_at,
    user: { id: row.user_id, name: row.display_name, code: row.code, createdAt: row.user_created, frozen: row.frozen, adult: row.adult === 1 },
  };
}

export async function requireSession(env, request, now) {
  const s = await readSession(env, request, now);
  if (!s) throw new HttpError(401, 'signed_out', 'Sign in first.');
  return s;
}

// Every state-changing route calls this: same origin, and the session's CSRF token in a header.
export function requireCsrf(env, request, session) {
  if (!sameOrigin(env, request)) throw new HttpError(403, 'bad_origin', 'This request did not come from the site.');
  const sent = request.headers.get('x-csrf-token') || '';
  if (!session || !safeEqual(sent, session.csrf)) throw new HttpError(403, 'bad_csrf', 'Reload the page and try again.');
}

export function recentlyReauthed(env, session, now) {
  return now - session.reauthAt <= cfg(env).reauthWindowSec;
}

export function requireReauth(env, session, now) {
  if (!recentlyReauthed(env, session, now)) throw new HttpError(403, 'reauth_required', 'Sign in again to confirm it is you.');
}

export async function destroySession(env, session) {
  if (session) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(session.idHash).run();
  return clearCookie(SESSION_COOKIE);
}

export async function destroyAllSessions(env, userId) {
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
  return clearCookie(SESSION_COOKIE);
}
