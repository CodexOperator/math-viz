// "Spread the knowledge", part 2: trial invites.
//
// A signed-in user mints a few single-use invite links. Whoever opens one on a NEW account gets a
// small trial allowance: promo credit from the platform's own promo account (sys:promo), not from
// the inviter. The allowance is spend-only, cannot be gifted, refunded or exchanged, and expires.
// A trial account cannot mint invites and cannot earn a referral bounty.
//
// WHY IT IS HARD TO FARM (each line is a check below or in ledger.grantTrial):
//   - the inviter must be a real customer: at least one paid purchase that was never refunded or
//     disputed, no debt, not frozen, account older than INVITER_AGE_DAYS, not itself a trial account;
//   - INVITES_PER_USER for life and INVITES_PER_DAY per inviter (counted in one atomic statement);
//   - only an account younger than INVITE_REDEEM_HOURS, with no purchase and no earlier invite,
//     can redeem, and never the inviter's own account or one from the inviter's network;
//   - one redemption per network per day; INVITE_REDEEMS_PER_DAY for the whole site;
//   - PROMO_BUDGET_30D_CENTS caps what the site hands out in any 30 days, whatever else fails;
//   - Turnstile on minting and redeeming when its keys are set.
// The worst case is therefore a known, small number: see docs/platform/ECONOMICS.md.

import { siteOrigin } from './config.js';
import { HttpError, ipHash } from './http.js';
import { limit, requireTurnstile } from './guardrails.js';
import { requirePaidSide } from './age.js';
import * as L from './ledger.js';
import { randomCode, sha256Hex } from './util.js';

const fx = (env) => env.__fetch || fetch;
const off = () => new HttpError(404, 'invites_off', 'Trial invites are switched off.');
const CODE_RE = /^[A-Z2-9]{16}$/;

async function cleanPaid(db, userId) {
  const row = await db.prepare(
    "SELECT COUNT(*) AS n FROM purchases p LEFT JOIN pi_facts f ON f.payment_intent = p.payment_intent WHERE p.user_id = ? AND p.status = 'paid' "
    + "AND p.clawed_refund = 0 AND p.clawed_dispute = 0 AND COALESCE(f.refunded_cents, 0) = 0 AND f.dispute_status IS NULL AND COALESCE(f.fraud_warning, 0) = 0",
  ).bind(userId).first();
  return row.n;
}

// What the "share a trial" panel shows. Never the codes: only their hashes are kept.
export async function inviteStatus(env, c, session, now) {
  const db = env.DB;
  const rows = await db.prepare(
    'SELECT COUNT(*) AS minted, COALESCE(SUM(redeemed_by IS NOT NULL), 0) AS redeemed, COALESCE(SUM(redeemed_by IS NULL AND expires_at > ?), 0) AS open, '
    + 'COALESCE(SUM(created_at > ?), 0) AS today FROM invites WHERE inviter_id = ?',
  ).bind(now, now - 86400, session.userId).first();
  const used = rows.redeemed + rows.open;                       // an invite that expired unused is given back
  let why = null;
  if (!c.invitesOn) why = 'off';
  else if (session.user.frozen) why = 'frozen';
  else if (await L.isTrialAccount(db, session.userId)) why = 'trial';
  else if (c.inviterMustHavePaid && !(await cleanPaid(db, session.userId))) why = 'no_purchase';
  else if (now - session.user.createdAt < c.inviterAgeSec) why = 'too_new';
  else if (used >= c.invitesPerUser) why = 'none_left';
  else if (rows.today >= c.invitesPerDay) why = 'daily_limit';
  return {
    enabled: c.invitesOn, canMint: !why, why,
    left: Math.max(0, c.invitesPerUser - used), open: rows.open, redeemed: rows.redeemed,
    rules: { trialCredits: c.trialMicro / 1e6, trialDays: c.trialSec / 86400, inviteDays: c.inviteSec / 86400, perUser: c.invitesPerUser, perDay: c.invitesPerDay, redeemHours: c.inviteRedeemWindowSec / 3600 },
  };
}

// POST /api/invite { turnstile? } -> { link, expiresAt, left }. The link is shown this once.
export async function mintInvite(env, request, c, session, body, now) {
  if (!c.invitesOn) throw off();
  requirePaidSide(request, session, c);
  const db = env.DB;
  await limit(env, `invite:${session.userId}`, 10, 3600, now);
  const st = await inviteStatus(env, c, session, now);
  if (!st.canMint) {
    const say = {
      frozen: [403, 'This account cannot make invites right now.'],
      trial: [403, 'A trial account cannot make invites. Buy credits once and you can.'],
      no_purchase: [403, 'Invites are for people who have bought credits at least once.'],
      too_new: [403, 'This account is too new to make invites.'],
      none_left: [409, 'You have used all your invites.'],
      daily_limit: [429, 'That is all the invites for today. Try tomorrow.'],
    }[st.why];
    throw new HttpError(say[0], `invite_${st.why}`, say[1]);
  }
  const debt = await db.prepare('SELECT debt FROM ledger_heads WHERE user_id = ?').bind(session.userId).first();
  if (debt && debt.debt > 0) throw new HttpError(403, 'invite_debt', 'This account owes credits.');
  await requireTurnstile(env, request, body.turnstile, fx(env));
  const code = randomCode(16);
  const id = randomCode(16);
  // One statement decides and writes, so two requests at once cannot both slip under the caps.
  const done = await db.prepare(
    'INSERT INTO invites (id, code_hash, inviter_id, created_at, expires_at) SELECT ?, ?, ?, ?, ? WHERE '
    + '(SELECT COUNT(*) FROM invites WHERE inviter_id = ? AND (redeemed_by IS NOT NULL OR expires_at > ?)) < ? '
    + 'AND (SELECT COUNT(*) FROM invites WHERE inviter_id = ? AND created_at > ?) < ?',
  ).bind(id, await sha256Hex(`invite:${code}`), session.userId, now, now + c.inviteSec, session.userId, now, c.invitesPerUser, session.userId, now - 86400, c.invitesPerDay).run();
  if (!done.meta || done.meta.changes !== 1) throw new HttpError(409, 'invite_none_left', 'You have used all your invites for now.');
  return { link: `${siteOrigin(env, request)}/?invite=${code}`, expiresAt: now + c.inviteSec, left: Math.max(0, st.left - 1) };
}

// POST /api/invite/redeem { code, turnstile? } -> { granted, expiresAt, balances }
export async function redeemInvite(env, request, c, session, body, now) {
  if (!c.invitesOn) throw off();
  requirePaidSide(request, session, c);
  const db = env.DB;
  const bad = () => new HttpError(404, 'bad_invite', 'That invite is not valid any more.');   // one answer for unknown, used and expired
  await limit(env, `redeem:${session.userId}`, 10, 3600, now);
  const code = String(body.code || '').trim().toUpperCase();
  if (!CODE_RE.test(code)) throw bad();
  const inv = await db.prepare('SELECT * FROM invites WHERE code_hash = ?').bind(await sha256Hex(`invite:${code}`)).first();
  if (!inv || inv.redeemed_by || inv.expires_at <= now) throw bad();
  const me = await db.prepare('SELECT id, created_at, frozen, trial_at, signup_ip_hash FROM users WHERE id = ?').bind(session.userId).first();
  const not = (code2, message) => new HttpError(403, code2, message);
  if (me.trial_at != null) throw not('already_trial', 'This account has already used an invite.');
  if (inv.inviter_id === me.id) throw not('own_invite', 'You cannot use your own invite.');
  if (me.frozen) throw not('frozen', 'This account cannot use an invite right now.');
  if (now - me.created_at > c.inviteRedeemWindowSec) throw not('not_new', 'Invites are for new accounts only.');
  const bought = await db.prepare("SELECT COUNT(*) AS n FROM purchases WHERE user_id = ? AND status = 'paid'").bind(me.id).first();
  if (bought.n > 0) throw not('not_new', 'Invites are for new accounts only.');
  if (c.walletOnlyRestricted && await L.walletOnlyUnproven(db, me.id)) throw not('not_eligible', 'This account cannot use an invite.');
  const inviter = await db.prepare('SELECT frozen, deleted_at, signup_ip_hash FROM users WHERE id = ?').bind(inv.inviter_id).first();
  if (!inviter || inviter.deleted_at || inviter.frozen) throw bad();
  const iph = await ipHash(env, request);
  if ((me.signup_ip_hash && me.signup_ip_hash === inviter.signup_ip_hash) || (iph && iph === inviter.signup_ip_hash)) throw not('same_network', 'An invite cannot be used from the network of the person who made it.');
  const today = await db.prepare('SELECT COUNT(*) AS n FROM invites WHERE redeemed_at > ?').bind(now - 86400).first();
  if (today.n >= c.inviteRedeemsPerDay) throw new HttpError(429, 'invites_paused', 'Trial invites are paused for today. Try tomorrow.');
  await requireTurnstile(env, request, body.turnstile, fx(env));
  if (iph) await limit(env, `redeemip:${iph}`, 1, 86400, now);      // one trial per network per day
  const out = await L.grantTrial(db, c, { inviteId: inv.id, userId: me.id, now });
  return { granted: out.granted, expiresAt: out.expiresAt, balances: await L.getBalances(db, me.id, now) };
}
