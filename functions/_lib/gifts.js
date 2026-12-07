// "Spread the knowledge", part 1: gifts. The money rules are in ledger.js (gift, giftLink,
// claimGiftLink, returnGiftLink); this file is the HTTP side: the kill switch, rate limits,
// Turnstile, and the single-use link code.
//
// There is no message between users: a gift may carry one preset note id (ledger.GIFT_NOTES) and
// nothing else. Requests with any free-text field are refused.

import { siteOrigin } from './config.js';
import { HttpError } from './http.js';
import { limit, requireTurnstile } from './guardrails.js';
import { requirePaidSide } from './age.js';
import * as L from './ledger.js';
import { randomCode, sha256Hex } from './util.js';

const fx = (env) => env.__fetch || fetch;
const CODE_RE = /^[A-Z2-9]{20}$/;

export function requireGifts(c, links = false) {
  if (!c.giftsOn) throw new HttpError(404, 'gifts_off', 'Gifts are switched off.');
  if (links && !c.giftLinksOn) throw new HttpError(404, 'gift_links_off', 'Gift links are switched off.');
}

// Reads { credits, key, note?, turnstile? } and refuses anything else, so no free text can ride along.
function parse(value, allowed) {
  for (const k of Object.keys(value)) if (!allowed.includes(k)) throw new HttpError(400, 'unknown_field', `Field "${k}" is not accepted.`);
  const credits = Number(value.credits);
  if (!Number.isFinite(credits) || credits <= 0 || credits > 1e9) throw new HttpError(400, 'bad_amount', 'Enter how many credits to send.');
  const key = typeof value.key === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(value.key) ? value.key : null;
  if (!key) throw new HttpError(400, 'bad_key', 'Missing request key.');
  if (value.note != null && !L.GIFT_NOTES.includes(value.note)) throw new HttpError(400, 'bad_note', 'Choose one of the preset notes.');
  return { amount: Math.round(credits * 1e6), key, note: value.note || null };
}

async function guard(env, request, c, session, value, now) {
  requirePaidSide(request, session, c);
  await limit(env, `gift:${session.userId}`, 20, 3600, now);
  await requireTurnstile(env, request, value.turnstile, fx(env));
}

export function giftRules(c) {
  return { min: c.giftMinMicro, max: c.giftMaxMicro, day: c.giftDayMicro, month: c.giftMonthMicro, inMonth: c.giftInMonthMicro, maxBalance: c.maxBalanceMicro, links: c.giftLinksOn, fee: 0, perDay: c.giftsPerDay, clearingDays: c.clearingSec / 86400, linkDays: c.giftLinkSec / 86400, openLinks: c.giftOpenLinks, senderAgeDays: c.giftSenderAgeSec / 86400, notes: L.GIFT_NOTES };
}

// POST /api/gift { to, credits, key, note?, turnstile? }
export async function sendGift(env, request, c, session, value, now) {
  requireGifts(c);
  const g = parse(value, ['to', 'credits', 'key', 'note', 'turnstile']);
  await guard(env, request, c, session, value, now);
  const out = await L.gift(env.DB, c, { fromId: session.userId, toCode: String(value.to || '').trim().toUpperCase(), amount: g.amount, idem: g.key, note: g.note, now });
  return { sent: g.amount, duplicate: !!out.duplicate, balances: await L.getBalances(env.DB, session.userId, now) };
}

// POST /api/gift/link { credits, key, note?, turnstile? } -> { link, expiresAt }. Shown this once.
export async function makeGiftLink(env, request, c, session, value, now) {
  requireGifts(c, true);
  const g = parse(value, ['credits', 'key', 'note', 'turnstile']);
  await guard(env, request, c, session, value, now);
  const code = randomCode(20);
  const out = await L.giftLink(env.DB, c, { fromId: session.userId, amount: g.amount, idem: g.key, codeHash: await sha256Hex(`gift:${code}`), note: g.note, now });
  if (out.duplicate) return { duplicate: true, balances: await L.getBalances(env.DB, session.userId, now) };
  return { link: `${siteOrigin(env, request)}/?gift=${code}`, id: out.linkId, sent: g.amount, expiresAt: out.expiresAt, balances: await L.getBalances(env.DB, session.userId, now) };
}

// POST /api/gift/claim { code } -> { received, note, balances }
export async function claimGift(env, request, c, session, value, now) {
  requireGifts(c, true);
  requirePaidSide(request, session, c);
  await limit(env, `giftclaim:${session.userId}`, 10, 3600, now);
  const code = String(value.code || '').trim().toUpperCase();
  if (!CODE_RE.test(code)) throw new HttpError(404, 'bad_link', 'That gift link is not valid any more.');
  const out = await L.claimGiftLink(env.DB, c, { codeHash: await sha256Hex(`gift:${code}`), toId: session.userId, now });
  return { received: out.amount, note: out.note, balances: await L.getBalances(env.DB, session.userId, now) };
}

// POST /api/gift/cancel { id }: the sender takes an unclaimed link back.
export async function cancelGiftLink(env, session, value, now) {
  const out = await L.returnGiftLink(env.DB, { linkId: String(value.id || ''), now, state: 'cancelled', onlyUser: session.userId });
  return { returned: out.returned || 0, balances: await L.getBalances(env.DB, session.userId, now) };
}

// GET /api/gift: the rules and the sender's unclaimed links (never their codes).
export async function giftStatus(env, c, session, now) {
  await L.returnGiftLinks(env.DB, now, { userId: session.userId, limit: 10 });
  const links = (await env.DB.prepare("SELECT id, amount, note, created_at, expires_at FROM gift_links WHERE from_user = ? AND state = 'open' ORDER BY created_at DESC").bind(session.userId).all()).results;
  return { enabled: c.giftsOn, rules: giftRules(c), links: links.map((l) => ({ id: l.id, amount: l.amount, note: l.note, createdAt: l.created_at, expiresAt: l.expires_at })) };
}
