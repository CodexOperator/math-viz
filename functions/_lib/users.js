// Accounts and identities.
// An account can have several identities (Google, GitHub, a wallet ...). They are only ever joined
// by the signed-in owner linking a new one after re-authenticating. Two identities are never
// merged because they share an email address: no email is requested or stored at all.

import { cfg, providerOn } from './config.js';
import { BIND_COOKIE, HttpError, clearCookie, ipHash } from './http.js';
import { createSession, readSession, recentlyReauthed } from './session.js';
import { cleanName, randomCode, randomToken } from './util.js';
import { forfeitAll, getBalances, history } from './ledger.js';

export const PROVIDERS = ['google', 'github', 'x', 'facebook', 'instagram', 'ethereum'];

export async function audit(env, userId, event, detail, now) {
  await env.DB.prepare('INSERT INTO audit (at, user_id, event, detail) VALUES (?, ?, ?, ?)').bind(now, userId, event, detail ? String(detail).slice(0, 200) : null).run();
}

async function createUser(env, request, { provider, subject, display, refCode }, now) {
  const c = cfg(env);
  const id = randomToken(16);
  const iph = await ipHash(env, request);
  let referrer = null;
  if (refCode && /^[A-Z0-9]{6,16}$/.test(refCode)) {
    const r = await env.DB.prepare('SELECT id, created_at, frozen, deleted_at, signup_ip_hash FROM users WHERE code = ?').bind(refCode).first();
    // A referral only counts when the referrer is an older, healthy account on another network.
    if (r && !r.deleted_at && !r.frozen && now - r.created_at >= c.referrerAgeSec && !(iph && iph === r.signup_ip_hash)) referrer = r.id;
  }
  const stmts = [
    env.DB.prepare('INSERT INTO users (id, code, display_name, created_at, last_login_at, referred_by, signup_ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, randomCode(10), cleanName(display, 'Student'), now, now, referrer, iph),
    env.DB.prepare('INSERT INTO identities (provider, subject, user_id, display, created_at) VALUES (?, ?, ?, ?, ?)').bind(provider, subject, id, cleanName(display), now),
    env.DB.prepare('INSERT INTO audit (at, user_id, event, detail) VALUES (?, ?, ?, ?)').bind(now, id, 'signup', provider),
  ];
  if (referrer) stmts.push(env.DB.prepare("INSERT INTO referrals (referee_id, referrer_id, state, created_at) VALUES (?, ?, 'pending', ?)").bind(id, referrer, now));
  await env.DB.batch(stmts);   // the identity's primary key makes a racing second sign-up fail as a whole
  return id;
}

// Finish a sign-in attempt whose identity has been proved. `tx` is the auth_tx row.
// Returns { cookies, notice } on success and throws HttpError otherwise.
export async function completeLogin(env, request, identity, tx, now) {
  const { provider, subject } = identity;
  if (!providerOn(env, provider)) throw new HttpError(404, 'no_provider', 'That sign-in is not available.');
  if (!PROVIDERS.includes(provider) || typeof subject !== 'string' || !subject || subject.length > 128) throw new HttpError(400, 'bad_identity', 'The provider did not return an id.');
  const session = await readSession(env, request, now);
  const existing = await env.DB.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?').bind(provider, subject).first();
  const cookies = [clearCookie(BIND_COOKIE)];

  if (tx.intent === 'link') {
    if (!session || session.userId !== tx.user_id) throw new HttpError(403, 'link_session', 'Sign in again, then link the account.');
    if (!recentlyReauthed(env, session, now)) throw new HttpError(403, 'reauth_required', 'Confirm it is you first, then link.');
    if (existing && existing.user_id !== session.userId) throw new HttpError(409, 'identity_in_use', 'That sign-in already belongs to another account. Accounts are not merged.');
    if (!existing) {
      await env.DB.batch([
        env.DB.prepare('INSERT INTO identities (provider, subject, user_id, display, created_at) VALUES (?, ?, ?, ?, ?)').bind(provider, subject, session.userId, cleanName(identity.display), now),
        env.DB.prepare('INSERT INTO audit (at, user_id, event, detail) VALUES (?, ?, ?, ?)').bind(now, session.userId, 'link', provider),
      ]);
    }
    return { cookies, notice: 'linked', userId: session.userId };
  }

  if (tx.intent === 'reauth') {
    if (!session || session.userId !== tx.user_id) throw new HttpError(403, 'link_session', 'Sign in again.');
    if (!existing || existing.user_id !== session.userId) throw new HttpError(403, 'wrong_identity', 'That is not one of the sign-ins on this account.');
    const fresh = await createSession(env, session.userId, now, session.token);
    cookies.push(fresh.cookie);
    await audit(env, session.userId, 'reauth', provider, now);
    return { cookies, notice: 'confirmed', userId: session.userId };
  }

  let userId = existing ? existing.user_id : null;
  if (!userId) {
    try {
      userId = await createUser(env, request, { ...identity, refCode: tx.ref_code }, now);
    } catch (err) {
      const again = await env.DB.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?').bind(provider, subject).first();
      if (!again) throw err;
      userId = again.user_id;
    }
  } else {
    const u = await env.DB.prepare('SELECT deleted_at, frozen FROM users WHERE id = ?').bind(userId).first();
    if (!u || u.deleted_at) throw new HttpError(403, 'account_closed', 'This account was closed.');
    await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now, userId).run();
  }
  const fresh = await createSession(env, userId, now, session ? session.token : '');   // always a new id
  cookies.push(fresh.cookie);
  return { cookies, notice: existing ? 'signed_in' : 'welcome', userId };
}

export async function listIdentities(env, userId) {
  const rows = await env.DB.prepare('SELECT provider, display, created_at FROM identities WHERE user_id = ? ORDER BY created_at').bind(userId).all();
  return rows.results.map((r) => ({ provider: r.provider, display: r.display, linkedAt: r.created_at }));
}

export async function unlinkIdentity(env, userId, provider, now) {
  const rows = await env.DB.prepare('SELECT provider, subject FROM identities WHERE user_id = ?').bind(userId).all();
  const mine = rows.results.filter((r) => r.provider === provider);
  if (!mine.length) throw new HttpError(404, 'not_linked', 'That sign-in is not on this account.');
  if (rows.results.length - mine.length < 1) throw new HttpError(409, 'last_identity', 'This is your only way in. Link another sign-in first.');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM identities WHERE user_id = ? AND provider = ?').bind(userId, provider),
    env.DB.prepare('INSERT INTO audit (at, user_id, event, detail) VALUES (?, ?, ?, ?)').bind(now, userId, 'unlink', provider),
  ]);
}

// Everything the site holds about one account, as plain data.
export async function exportAccount(env, userId, now) {
  const db = env.DB;
  const one = (sql, ...b) => db.prepare(sql).bind(...b).first();
  const all = async (sql, ...b) => (await db.prepare(sql).bind(...b).all()).results;
  return {
    exportedAt: now,
    account: await one('SELECT id, code, display_name, created_at, last_login_at, frozen, (referred_by IS NOT NULL) AS was_referred FROM users WHERE id = ?', userId),
    identities: await all('SELECT provider, subject, display, created_at FROM identities WHERE user_id = ?', userId),
    sessions: await all('SELECT created_at, last_seen_at, expires_at FROM sessions WHERE user_id = ?', userId),
    balances: await getBalances(db, userId, now),
    lots: await all('SELECT kind, amount, remaining, clears_at, expires_at, status, created_at FROM lots WHERE user_id = ? ORDER BY created_at', userId),
    history: await history(db, userId, 200),
    purchases: await all('SELECT id, amount_cents, currency, credits, status, created_at, paid_at, clawed_refund, clawed_dispute, receipt_url FROM purchases WHERE user_id = ? ORDER BY created_at', userId),
    giftsSent: await all('SELECT amount, note, created_at FROM gifts WHERE from_user = ? ORDER BY created_at', userId),
    giftsReceived: await all('SELECT amount, note, created_at FROM gifts WHERE to_user = ? ORDER BY created_at', userId),
    giftLinks: await all('SELECT amount, note, state, created_at, expires_at, claimed_at FROM gift_links WHERE from_user = ? ORDER BY created_at', userId),
    invitesMade: await all('SELECT created_at, expires_at, redeemed_at FROM invites WHERE inviter_id = ? ORDER BY created_at', userId),
    trial: await one('SELECT trial_at, (invited_by IS NOT NULL) AS was_invited FROM users WHERE id = ?', userId),
    referralsMade: await all('SELECT state, created_at, paid_at FROM referrals WHERE referrer_id = ? ORDER BY created_at', userId),
    usage: await all('SELECT day, micro, requests FROM usage_daily WHERE user_id = ? ORDER BY day DESC LIMIT 400', userId),
    securityLog: await all('SELECT at, event, detail FROM audit WHERE user_id = ? ORDER BY at DESC LIMIT 200', userId),
    notes: 'Amounts are micro-credits (1 credit = 1,000,000). IP addresses and card numbers are never stored; only keyed hashes used to spot abuse.',
  };
}

// Close an account: give up the balance, remove every way to sign in, blank the profile.
// Ledger rows and purchase records stay (they are accounting records) but now point at an id with no person attached.
export async function deleteAccount(env, userId, now) {
  const out = await forfeitAll(env.DB, userId, now);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM identities WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM auth_tx WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM audit WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM usage_daily WHERE user_id = ?').bind(userId),
    env.DB.prepare("UPDATE referrals SET state = 'void', void_reason = 'account_gone' WHERE (referee_id = ? OR referrer_id = ?) AND state IN ('pending', 'qualified')").bind(userId, userId),
    env.DB.prepare('UPDATE purchases SET ip_hash = NULL, receipt_url = NULL WHERE user_id = ?').bind(userId),
    env.DB.prepare('DELETE FROM invites WHERE inviter_id = ? AND redeemed_by IS NULL').bind(userId),
    env.DB.prepare("UPDATE users SET display_name = '', code = ?, signup_ip_hash = NULL, referred_by = NULL, invited_by = NULL, deleted_at = ? WHERE id = ?").bind(`X${randomCode(15)}`, now, userId),
    env.DB.prepare('INSERT INTO audit (at, user_id, event, detail) VALUES (?, NULL, ?, NULL)').bind(now, 'account_deleted'),
  ]);
  return out;
}
