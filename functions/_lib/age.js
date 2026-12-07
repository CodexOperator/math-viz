// Who may use the paid side of the site: adults, in the countries the owner has opened.
//
// "The paid side" is everything that needs an account: buying credits, spending them through the
// metered proxy, gifts, trial invites, referral rewards. Study content needs no account, collects
// nothing, and is never gated.
//
// THE AGE SCREEN IS NEUTRAL AND KEEPS ALMOST NOTHING.
//   - It asks one question, the year of birth, with no hint of which answer "passes".
//   - The year is used once, in memory, and thrown away. What is stored is one bit on the account:
//     adult = 1.
//   - Someone whose year makes them possibly under age is not stored at all: the account that was
//     just created is deleted on the spot, and a cookie remembers only that this browser did not
//     pass, so the question cannot simply be answered again. Nothing about a minor is kept.
//   - Being exactly ADULT_AGE this calendar year is ambiguous from a year alone (the birthday may
//     not have happened yet), so it counts as not yet an adult.
//
// THE COUNTRY CHECK reads Cloudflare's `cf-ipcountry` header. It is a launch scope control, not an
// identity check: a VPN defeats it. When the header is absent (local development, tests) the
// request is allowed; behind Cloudflare the header is always present.

import { HttpError, SESSION_COOKIE, clearCookie, json, readCookie, setCookie } from './http.js';
import { deleteAccount } from './users.js';

export const AGE_COOKIE = '__Host-mv_age';
const YEAR = 365 * 86400;

export function regionAllowed(request, c) {
  if (c.countries.includes('ANY')) return true;
  const cc = (request.headers.get('cf-ipcountry') || '').toUpperCase();
  if (!cc) return true;
  return c.countries.includes(cc);                       // 'XX' (unknown) and 'T1' (Tor) are not in any list
}

export const ageBlocked = (request) => readCookie(request, AGE_COOKIE) === 'no';

// Call at the top of every paid-side action.
export function requirePaidSide(request, session, c) {
  if (!regionAllowed(request, c)) throw new HttpError(403, 'region', 'Accounts and credits are not available in your country yet. The study material is open to everyone.');
  if (c.ageGate && !(session && session.user && session.user.adult)) throw new HttpError(403, 'age_required', 'Confirm your year of birth first.');
}

// POST /api/account/age { birthYear }
export async function answerAge(env, c, session, body, now) {
  const thisYear = new Date(now * 1000).getUTCFullYear();
  const y = body.birthYear;
  if (!Number.isInteger(y) || y < 1900 || y > thisYear) throw new HttpError(400, 'bad_year', 'Enter the year you were born, as four digits.');
  if (session.user.adult) return json({ ok: true, adult: true });
  if (thisYear - y > c.adultAge) {
    await env.DB.prepare('UPDATE users SET adult = 1 WHERE id = ?').bind(session.userId).run();
    return json({ ok: true, adult: true });
  }
  // Not certainly an adult: keep nothing. The account goes, and only this browser remembers.
  await deleteAccount(env, session.userId, now);
  const h = new Headers();
  h.append('set-cookie', clearCookie(SESSION_COOKIE));
  h.append('set-cookie', setCookie(AGE_COOKIE, 'no', YEAR));
  return json({ ok: true, adult: false }, 200, h);
}
