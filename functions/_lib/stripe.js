// Stripe, by plain HTTPS (no SDK runs on Pages Functions without a build step).
// Only Checkout Sessions in mode=payment are ever created: one-time purchases of credits.
// There is no subscription code path, and there never will be: tools/check-platform.mjs fails if
// anything that renews, saves a card or starts a trial period appears in this file. Card details are typed on Stripe's page, never on the site.
//
// Events can arrive late, twice, or out of order. So handlers do not "apply" events. They record
// what Stripe said about a payment (table pi_facts, values only ever grow) and then call
// reconcile(), which brings the ledger in line with those facts. Running it again changes nothing.

import { cfg, siteOrigin } from './config.js';
import { HttpError, ipHash } from './http.js';
import { hit, limit, requireTurnstile } from './guardrails.js';
import { requirePaidSide } from './age.js';
import * as L from './ledger.js';
import { hmacHex, keyedHash, randomToken, safeEqual } from './util.js';

const fx = (env) => env.__fetch || fetch;
const API = 'https://api.stripe.com/v1';

export function stripeReady(env) {
  return typeof env.STRIPE_SECRET_KEY === 'string' && /^(sk|rk)_(test|live)_/.test(env.STRIPE_SECRET_KEY)
    && typeof env.STRIPE_WEBHOOK_SECRET === 'string' && env.STRIPE_WEBHOOK_SECRET.length > 8;
}

function form(obj, prefix, out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v == null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out); else out.set(key, String(v));
  }
  return out;
}

async function stripe(env, method, path, params, idemKey) {
  const headers = {
    authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
    'stripe-version': env.STRIPE_API_VERSION || '2026-11-18.endive',
  };
  let url = `${API}${path}`;
  const init = { method, headers };
  if (method === 'GET') { if (params) url += `?${form(params)}`; } else {
    headers['content-type'] = 'application/x-www-form-urlencoded';
    if (idemKey) headers['idempotency-key'] = idemKey;
    init.body = form(params || {}).toString();
  }
  const res = await fx(env)(url, init);
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new HttpError(502, 'stripe_error', 'The payment service did not answer. Nothing was charged.');
  return data;
}

// The all-in price of `cents` worth of credits: the credits plus the card-processing fee, so that
// after Stripe takes its share the site receives `cents`. $10 -> $10.61, $20 -> $20.91, $50 -> $51.80.
export function chargeFor(c, cents) {
  return Math.round((cents + c.stripeFeeFixedCents) / (1 - c.stripeFeeBps / 10000));
}

export function packs(env) {
  const c = cfg(env);
  return {
    currency: c.currency,
    creditsPerUsd: c.creditsPerUsd,
    // cents: the credits, as money. chargeCents: what the button says and the card pays (fee included).
    packs: c.packsCents.filter((n) => n >= c.minPurchaseCents && n <= c.maxPurchaseCents).map((cents) => ({ cents, credits: (cents * c.microPerCent) / 1e6, chargeCents: chargeFor(c, cents) })),
    custom: { minCents: c.minPurchaseCents, maxCents: c.maxPurchaseCents },
    fee: { bps: c.stripeFeeBps, fixedCents: c.stripeFeeFixedCents },
    firstPurchaseMaxCents: c.firstPurchaseMaxCents,
    clearingDays: c.clearingSec / 86400,
  };
}

// POST /api/pay/checkout  { cents, turnstile? }  ->  { url }
export async function createCheckout(env, request, session, body, now) {
  if (!stripeReady(env)) throw new HttpError(503, 'payments_off', 'Buying credits is not set up yet.');
  const c = cfg(env);
  requirePaidSide(request, session, c);
  const cents = Number(body.cents);                    // how many cents' worth of credits; the card pays chargeFor(c, cents)
  if (!Number.isSafeInteger(cents) || cents < c.minPurchaseCents || cents > c.maxPurchaseCents) {
    throw new HttpError(400, 'bad_amount', 'Choose an amount inside the limits.', { minCents: c.minPurchaseCents, maxCents: c.maxPurchaseCents });
  }
  if (session.user.frozen) throw new HttpError(403, 'frozen', 'Purchases are paused on this account. Contact support.');
  const paidBefore = await env.DB.prepare("SELECT COUNT(*) AS n FROM purchases WHERE user_id = ? AND status = 'paid'").bind(session.userId).first();
  if (paidBefore.n === 0 && cents > c.firstPurchaseMaxCents) throw new HttpError(400, 'first_purchase', 'A first purchase is one of the smaller packs.', { maxCents: c.firstPurchaseMaxCents });
  const head = await env.DB.prepare('SELECT avail, held FROM ledger_heads WHERE user_id = ?').bind(session.userId).first();
  if ((head ? head.avail + head.held : 0) + cents * c.microPerCent > c.maxBalanceMicro) throw new HttpError(409, 'balance_cap', 'That would put more credits on this account than an account may hold.');
  const fails = await env.DB.prepare('SELECT n FROM rate WHERE key = ? AND win = ?').bind(`payfail:${session.userId}:86400`, Math.floor(now / 86400)).first();
  if (fails && fails.n >= c.failedPaymentsPerDay) throw new HttpError(429, 'too_many_failures', 'Several payments failed today. Try again tomorrow.');
  await limit(env, `checkout:${session.userId}`, c.checkoutPerHour, 3600, now);
  const iph = await ipHash(env, request);
  if (iph) await limit(env, `checkoutip:${iph}`, c.checkoutPerHour * 2, 3600, now);
  const today = await env.DB.prepare("SELECT COALESCE(SUM(credits), 0) AS s FROM purchases WHERE user_id = ? AND status = 'paid' AND created_at > ?").bind(session.userId, now - 86400).first();
  const dayCap = now - session.user.createdAt < c.newAccountSec ? Math.min(c.maxPurchaseDayCents, c.newAccountDayCents) : c.maxPurchaseDayCents;
  if (today.s / c.microPerCent + cents > dayCap) throw new HttpError(429, 'daily_purchase_limit', 'That is over the daily purchase limit.');
  await requireTurnstile(env, request, body.turnstile, fx(env));

  const id = randomToken(16);
  const credits = cents * c.microPerCent;
  const charge = chargeFor(c, cents);                  // amount_cents is what the card pays, before tax
  await env.DB.prepare('INSERT INTO purchases (id, user_id, amount_cents, currency, credits, status, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, session.userId, charge, c.currency, credits, 'created', iph, now).run();
  const origin = siteOrigin(env, request);
  const params = {
    mode: 'payment',                                   // never 'subscription'
    client_reference_id: id,
    success_url: `${origin}/?account=paid`,
    cancel_url: `${origin}/?account=pay_cancelled`,
    expires_at: now + 1800,
    submit_type: 'pay',
    line_items: { 0: {
      quantity: 1,
      price_data: {
        currency: c.currency,
        unit_amount: charge,
        tax_behavior: env.STRIPE_TAX_BEHAVIOR || undefined,
        // What is sold is the site's own study tools, metered in credits; never "tokens".
        product_data: { name: `${credits / 1e6} credits`, description: 'Credits for this site\'s own study tools (growing a map, making an explainer). The price includes card processing. For use on this site only; no cash value except where the law requires.', tax_code: env.STRIPE_TAX_CODE || undefined },
      },
    } },
    metadata: { purchase_id: id, user_id: session.userId },
    payment_intent_data: { metadata: { purchase_id: id, user_id: session.userId }, description: `Credits purchase ${id}` },
  };
  if (env.STRIPE_TAX === '1') params.automatic_tax = { enabled: 'true' };
  if (env.STRIPE_REQUIRE_TOS === '1') params.consent_collection = { terms_of_service: 'required' };
  if (env.STRIPE_INVOICES === '1') params.invoice_creation = { enabled: 'true' };
  const s = await stripe(env, 'POST', '/checkout/sessions', params, `checkout-${id}`);
  if (!s.id || typeof s.url !== 'string' || !/^https:\/\//.test(s.url)) throw new HttpError(502, 'stripe_error', 'The payment service did not answer. Nothing was charged.');
  await env.DB.prepare('UPDATE purchases SET stripe_session = ? WHERE id = ?').bind(s.id, id).run();
  return { url: s.url, purchaseId: id };
}

// ---- Webhook signature (Stripe-Signature: t=...,v1=...,v1=...) ------------------------------------
export async function verifyWebhook(env, rawText, header, now, tolerance = 300) {
  const bad = () => new HttpError(400, 'bad_signature', 'Bad signature.');
  if (typeof header !== 'string' || header.length > 2000) throw bad();
  let t = null; const v1 = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim(); const v = part.slice(i + 1).trim();
    if (k === 't') t = v; else if (k === 'v1') v1.push(v);
  }
  if (!t || !/^\d{1,12}$/.test(t) || !v1.length) throw bad();
  if (Math.abs(now - Number(t)) > tolerance) throw new HttpError(400, 'stale_signature', 'Stale signature.');
  const secrets = [env.STRIPE_WEBHOOK_SECRET, env.STRIPE_WEBHOOK_SECRET_OLD].filter(Boolean);   // two during a rotation
  let good = false;
  for (const secret of secrets) {
    const want = await hmacHex(secret, `${t}.${rawText}`);
    for (const got of v1) if (safeEqual(got, want)) good = true;
  }
  if (!good) throw bad();
  let event;
  try { event = JSON.parse(rawText); } catch { throw bad(); }
  if (!event || typeof event.id !== 'string' || typeof event.type !== 'string' || !event.data || !event.data.object) throw bad();
  const testKey = /_test_/.test(env.STRIPE_SECRET_KEY || '');
  if (typeof event.livemode === 'boolean' && event.livemode === testKey) throw new HttpError(400, 'wrong_mode', 'Live/test mode mismatch.');
  return event;
}

// ---- Facts --------------------------------------------------------------------------------------
async function noteFacts(env, pi, { refunded = 0, charge = 0, disputeId = null, dispute = null, warning = 0 }, now) {
  if (!pi) return;
  await env.DB.prepare(
    'INSERT INTO pi_facts (payment_intent, refunded_cents, charge_cents, dispute_id, dispute_status, fraud_warning, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) '
    + 'ON CONFLICT(payment_intent) DO UPDATE SET '
    + 'refunded_cents = MAX(refunded_cents, excluded.refunded_cents), '
    + 'charge_cents = MAX(charge_cents, excluded.charge_cents), '
    + 'fraud_warning = MAX(fraud_warning, excluded.fraud_warning), '
    // a closed dispute (won/lost) is never reopened by a late "created" event for the same dispute
    + "dispute_status = CASE WHEN excluded.dispute_status IS NULL THEN dispute_status "
    + "WHEN dispute_status IN ('won', 'lost') AND excluded.dispute_status = 'open' AND dispute_id IS excluded.dispute_id THEN dispute_status ELSE excluded.dispute_status END, "
    + 'dispute_id = COALESCE(excluded.dispute_id, dispute_id), updated_at = excluded.updated_at',
  ).bind(pi, refunded, charge, disputeId, dispute, warning, now).run();
}

async function purchaseByPi(env, pi) {
  return pi ? env.DB.prepare('SELECT * FROM purchases WHERE payment_intent = ?').bind(pi).first() : null;
}

async function bindPi(env, purchaseId, pi) {
  if (!purchaseId || !pi) return;
  try { await env.DB.prepare('UPDATE purchases SET payment_intent = ? WHERE id = ? AND payment_intent IS NULL').bind(pi, purchaseId).run(); } catch { /* another purchase already holds this intent */ }
}

// Card fingerprint (hashed), charge id and receipt link. Best effort: the purchase stands without them.
export async function enrich(env, purchaseId) {
  const p = await env.DB.prepare('SELECT * FROM purchases WHERE id = ?').bind(purchaseId).first();
  if (!p || !p.payment_intent || p.card_hash || !stripeReady(env)) return;
  try {
    const pi = await stripe(env, 'GET', `/payment_intents/${encodeURIComponent(p.payment_intent)}`, { expand: { 0: 'latest_charge' } });
    const ch = pi && pi.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null;
    if (!ch) return;
    const card = ch.payment_method_details && ch.payment_method_details.card;
    const fp = card && card.fingerprint ? await keyedHash(env, 'card', card.fingerprint) : await keyedHash(env, 'pm', ch.payment_method || ch.id);
    await env.DB.prepare('UPDATE purchases SET card_hash = ?, charge_id = ?, receipt_url = ? WHERE id = ?')
      .bind(fp, ch.id || null, typeof ch.receipt_url === 'string' && ch.receipt_url.startsWith('https://') ? ch.receipt_url : null, p.id).run();
  } catch { /* try again when the bounty is due */ }
}

async function fulfil(env, purchaseId, now) {
  const c = cfg(env);
  await L.creditPurchase(env.DB, c, purchaseId, now);
  await enrich(env, purchaseId);
  await reconcile(env, purchaseId, now);
}

// Bring the ledger in line with what Stripe has said about this purchase. Idempotent.
export async function reconcile(env, purchaseId, now) {
  const db = env.DB;
  const p = await db.prepare('SELECT * FROM purchases WHERE id = ?').bind(purchaseId).first();
  if (!p || p.status !== 'paid' || !p.payment_intent) return;
  const f = await db.prepare('SELECT * FROM pi_facts WHERE payment_intent = ?').bind(p.payment_intent).first();
  if (!f) return;
  // The buyer may be someone's referee: any of their purchases going bad can undo a bounty.
  const referral = await db.prepare('SELECT referee_id, state FROM referrals WHERE referee_id = ?').bind(p.user_id).first();
  const bad = f.refunded_cents > 0 || f.dispute_status === 'open' || f.dispute_status === 'lost';
  // Credits of this purchase that sit in unclaimed gift links go back to the buyer first, so the
  // clawback below finds them.
  if (bad && p.lot_id) await L.returnGiftLinks(db, now, { lotId: p.lot_id });
  if (f.refunded_cents > 0) {
    const whole = Math.max(f.charge_cents, f.refunded_cents, 1);
    const target = Math.floor((p.credits * Math.min(f.refunded_cents, whole)) / whole);
    await L.clawback(db, { purchaseId: p.id, kind: 'refund', target, now });
    if (referral && referral.state === 'paid') {
      // a paid bounty stands only while the referee's clean purchases still reach the threshold
      const still = await L.cleanPurchases(db, cfg(env), referral.referee_id, now);
      if (still.total < cfg(env).bountyThresholdCents) await L.voidBounty(db, referral.referee_id, 'refunded', now);
    }
  }
  if (f.dispute_status === 'open' || f.dispute_status === 'lost') {
    await L.clawback(db, { purchaseId: p.id, kind: 'dispute', target: p.credits, now });
    await db.prepare("UPDATE users SET frozen = 'dispute' WHERE id = ? AND (frozen IS NULL OR frozen = 'fraud_warning')").bind(p.user_id).run();
    if (referral) await L.voidBounty(db, referral.referee_id, 'disputed', now);
  } else if (f.dispute_status === 'won') {
    await L.restoreDispute(db, p.id, now);
    const open = await db.prepare("SELECT COUNT(*) AS n FROM purchases q JOIN pi_facts g ON g.payment_intent = q.payment_intent WHERE q.user_id = ? AND g.dispute_status IN ('open', 'lost')").bind(p.user_id).first();
    if (open.n === 0) await db.prepare("UPDATE users SET frozen = NULL WHERE id = ? AND frozen = 'dispute'").bind(p.user_id).run();
  }
  if (f.fraud_warning && !f.dispute_status) {
    await db.prepare("UPDATE users SET frozen = 'fraud_warning' WHERE id = ? AND frozen IS NULL").bind(p.user_id).run();
    if (referral) await L.voidBounty(db, referral.referee_id, 'disputed', now);
  }
}

// ---- Events -------------------------------------------------------------------------------------
async function onSession(env, s, now) {
  const id = s.client_reference_id || (s.metadata && s.metadata.purchase_id);
  if (typeof id !== 'string') return 'no_purchase';
  const p = await env.DB.prepare('SELECT * FROM purchases WHERE id = ?').bind(id).first();
  if (!p) return 'no_purchase';
  if (s.mode !== 'payment') return 'not_a_payment';
  if (p.stripe_session && s.id !== p.stripe_session) return 'session_mismatch';
  if (String(s.currency || '').toLowerCase() !== p.currency || s.amount_subtotal !== p.amount_cents) return 'amount_mismatch';   // our row sets the credits, not Stripe's metadata
  const pi = typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent && s.payment_intent.id);
  await bindPi(env, p.id, pi);
  if (s.payment_status !== 'paid') return 'unpaid';
  await fulfil(env, p.id, now);
  return 'fulfilled';
}

export async function handleEvent(env, event, now) {
  const o = event.data.object;
  const db = env.DB;
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      return onSession(env, o, now);
    case 'checkout.session.async_payment_failed':
    case 'checkout.session.expired': {
      const id = o.client_reference_id || (o.metadata && o.metadata.purchase_id);
      if (typeof id === 'string') await db.prepare("UPDATE purchases SET status = ? WHERE id = ? AND status = 'created'").bind(event.type.endsWith('expired') ? 'expired' : 'failed', id).run();
      return 'closed';
    }
    case 'payment_intent.succeeded': {
      const id = o.metadata && o.metadata.purchase_id;
      if (typeof id !== 'string') return 'no_purchase';
      const p = await db.prepare('SELECT * FROM purchases WHERE id = ?').bind(id).first();
      if (!p) return 'no_purchase';
      if (o.status !== 'succeeded' || String(o.currency || '').toLowerCase() !== p.currency || !(o.amount_received >= p.amount_cents)) return 'amount_mismatch';
      await bindPi(env, p.id, o.id);
      await fulfil(env, p.id, now);
      return 'fulfilled';
    }
    case 'payment_intent.payment_failed': {
      const uid = o.metadata && o.metadata.user_id;
      const id = o.metadata && o.metadata.purchase_id;
      if (typeof id === 'string') await bindPi(env, id, o.id);
      if (typeof uid === 'string') await hit(env, `payfail:${uid}`, 1e9, 86400, now);   // counted; createCheckout reads it
      return 'counted';
    }
    case 'charge.refunded': {
      const pi = typeof o.payment_intent === 'string' ? o.payment_intent : null;
      await noteFacts(env, pi, { refunded: Number(o.amount_refunded) || 0, charge: Number(o.amount) || 0 }, now);
      const p = await purchaseByPi(env, pi);
      if (p) await reconcile(env, p.id, now);
      return p ? 'reconciled' : 'noted';
    }
    case 'charge.dispute.created':
    case 'charge.dispute.closed': {
      const pi = typeof o.payment_intent === 'string' ? o.payment_intent : null;
      let status = 'open';
      if (event.type === 'charge.dispute.closed') {
        if (o.status === 'won' || o.status === 'warning_closed') status = 'won';
        else if (o.status === 'lost') status = 'lost';
        else return 'ignored';
      }
      await noteFacts(env, pi, { disputeId: o.id || null, dispute: status }, now);
      const p = await purchaseByPi(env, pi);
      if (p) await reconcile(env, p.id, now);
      return p ? 'reconciled' : 'noted';
    }
    case 'radar.early_fraud_warning.created': {
      let pi = typeof o.payment_intent === 'string' ? o.payment_intent : null;
      if (!pi && typeof o.charge === 'string') {
        const row = await db.prepare('SELECT payment_intent FROM purchases WHERE charge_id = ?').bind(o.charge).first();
        pi = row ? row.payment_intent : null;
      }
      await noteFacts(env, pi, { warning: 1 }, now);
      const p = await purchaseByPi(env, pi);
      if (p) await reconcile(env, p.id, now);
      // Small purchases are refunded at once: cheaper than the dispute that usually follows. The
      // refund comes back as charge.refunded, which takes the credits back like any refund.
      const c = cfg(env);
      if (p && p.status === 'paid' && p.credits <= c.efwRefundMaxCents * c.microPerCent) {
        const f = await db.prepare('SELECT refunded_cents, dispute_status FROM pi_facts WHERE payment_intent = ?').bind(pi).first();
        if (f && f.refunded_cents === 0 && !f.dispute_status) {
          await stripe(env, 'POST', '/refunds', { payment_intent: pi, reason: 'fraudulent', metadata: { purchase_id: p.id, why: 'early_fraud_warning' } }, `efw-refund-${p.id}`);
          return 'refund_requested';
        }
      }
      return p ? 'reconciled' : 'noted';
    }
    default:
      return 'ignored';
  }
}

// POST /api/pay/webhook
export async function webhook(env, rawText, header, now) {
  if (!stripeReady(env)) throw new HttpError(503, 'payments_off', 'Payments are not set up.');
  const event = await verifyWebhook(env, rawText, header, now);
  const seen = await env.DB.prepare('INSERT INTO stripe_events (id, type, received_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET received_at = received_at RETURNING done_at').bind(event.id, event.type, now).first();
  if (seen && seen.done_at) return { duplicate: true };        // replayed event: already handled
  const result = await handleEvent(env, event, now);             // throws -> HTTP 500 -> Stripe retries; handlers are idempotent
  await env.DB.prepare('UPDATE stripe_events SET done_at = ? WHERE id = ?').bind(now, event.id).run();
  return { result };
}

// Pay the bounties that are due; where the card is not known yet, ask Stripe once and try again.
export async function settleDue(env, now, userId = null) {
  const c = cfg(env);
  const first = await L.settleBounties(env.DB, c, now, { userId });
  for (const r of first.filter((x) => x.wait === 'card_unknown')) {
    const missing = await env.DB.prepare("SELECT id FROM purchases WHERE user_id = ? AND status = 'paid' AND card_hash IS NULL LIMIT 10").bind(r.referee).all();
    for (const m of missing.results) await enrich(env, m.id);
    await L.payBounty(env.DB, c, r.referee, now);
  }
  return first.length;
}
