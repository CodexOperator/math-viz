// Checkout, the webhook, and what refunds, disputes and referrals do to the ledger.
// Stripe is a fake: nothing here talks to the network and no card data exists anywhere.

import crypto from 'node:crypto';
import { SMALL_MONEY, baseEnv, test, runAll, eq, ok, fakeFetch } from './fakes.mjs';
import { Jar, PROVIDER_ENV, call, getJson, postJson, providerWorld, signIn } from './harness.mjs';
import { verifyLedger } from '../../functions/_lib/ledger.js';

const WHSEC = 'whsec_test_0123456789abcdef';
const CENT = 1_000_000;
const DAY = 86400;

function setup(extra = {}) {
  const world = providerWorld();
  const stripe = { sessions: [], calls: [], cards: {}, n: 0 };
  const stripeFetch = fakeFetch([
    ['https://api.stripe.com/v1/checkout/sessions', ({ body, headers, method }) => {
      const p = Object.fromEntries(new URLSearchParams(body));
      stripe.calls.push({ method, params: p, headers });
      stripe.n += 1;
      const s = { id: `cs_test_${stripe.n}`, url: `https://checkout.stripe.com/c/pay/cs_test_${stripe.n}`, params: p };
      stripe.sessions.push(s);
      return { id: s.id, url: s.url };
    }],
    ['https://api.stripe.com/v1/payment_intents/', ({ url }) => {
      const pi = decodeURIComponent(url.split('/payment_intents/')[1].split('?')[0]);
      return { id: pi, latest_charge: { id: `ch_${pi}`, receipt_url: `https://pay.stripe.com/receipts/${pi}`, payment_method_details: { card: { fingerprint: stripe.cards[pi] || `fp_${pi}` } } } };
    }],
  ]);
  const env = baseEnv({
    ...PROVIDER_ENV, ...SMALL_MONEY, STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: WHSEC,
    SESSION_IDLE_SEC: String(400 * 86400), SESSION_ABSOLUTE_SEC: String(400 * 86400),   // these tests jump weeks ahead
    ...extra,
    __fetch: async (u, i) => (String(u).startsWith('https://api.stripe.com') ? stripeFetch(u, i) : world.fetch(u, i)),
  });
  return { env, world, stripe };
}

let evn = 0;
function sign(raw, secret = WHSEC, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')},v0=ignored`;
}
async function hook(env, type, object, { id, secret, header, livemode = false } = {}) {
  evn += 1;
  const raw = JSON.stringify({ id: id || `evt_${evn}`, type, livemode, data: { object } });
  const res = await call(env, 'POST', '/api/pay/webhook', { raw, origin: null, headers: { 'stripe-signature': header || sign(raw, secret), 'content-type': 'application/json' } });
  return { status: res.status, body: await res.json() };
}
async function user(env, world, sub, opts = {}) {
  const jar = new Jar();
  await signIn(env, world, jar, 'google', sub, opts);
  const me = (await getJson(env, '/api/me', { jar })).body;
  const id = env.DB.q('SELECT user_id FROM identities WHERE subject = ?', sub)[0].user_id;
  return { jar, csrf: me.csrf, code: me.user.code, id };
}
const me = async (env, u) => (await getJson(env, '/api/me', { jar: u.jar })).body;
async function checkout(env, stripe, u, cents) {
  const r = await postJson(env, '/api/pay/checkout', { cents }, { jar: u.jar, csrf: u.csrf });
  if (r.status !== 200) return r;
  const s = stripe.sessions[stripe.sessions.length - 1];
  return { ...r, session: { id: s.id, client_reference_id: s.params.client_reference_id, mode: 'payment', currency: 'usd', amount_subtotal: cents, amount_total: cents, payment_status: 'paid', payment_intent: `pi_${s.id}`, metadata: { purchase_id: s.params.client_reference_id } } };
}
async function buy(env, stripe, u, cents, { card } = {}) {
  const c = await checkout(env, stripe, u, cents);
  if (card) stripe.cards[c.session.payment_intent] = card;
  const h = await hook(env, 'checkout.session.completed', c.session);
  eq([h.status, h.body.result], [200, 'fulfilled']);
  return c.session;
}
const age = (env, days) => { env.DB.q('UPDATE users SET created_at = created_at - ?', days * DAY); };
async function later(days, fn) {
  const real = Date.now;
  Date.now = () => real() + days * DAY * 1000;
  try { return await fn(); } finally { Date.now = real; }
}
const clean = async (env) => eq(await verifyLedger(env.DB), []);

test('checkout is a one-time Stripe-hosted payment: never a subscription, never card data', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  const r = await checkout(env, stripe, u, 1000);
  eq(r.status, 200);
  ok(r.body.url.startsWith('https://checkout.stripe.com/'));
  const c = stripe.calls[0];
  eq(c.params.mode, 'payment');
  ok(!Object.keys(c.params).some((k) => /subscription|recurring|card|payment_method_types/.test(k)), 'no subscription, recurring or card fields');
  eq([c.params['line_items[0][price_data][unit_amount]'], c.params['line_items[0][price_data][currency]'], c.params['line_items[0][quantity]']], ['1000', 'usd', '1']);
  eq(c.params['line_items[0][price_data][product_data][name]'], '1000 credits');
  eq(c.params.client_reference_id, r.body.purchaseId);
  eq(c.params['payment_intent_data[metadata][purchase_id]'], r.body.purchaseId);
  eq(c.headers.get('authorization'), 'Bearer sk_test_fake');
  eq(c.headers.get('idempotency-key'), `checkout-${r.body.purchaseId}`);
  ok(/^20\d\d-\d\d-\d\d/.test(c.headers.get('stripe-version')), 'the API version is pinned');
  ok(c.params.success_url.startsWith('https://site.test/') && !c.params.automatic_tax, 'tax is off unless configured');
  ok(!JSON.stringify(r.body).includes('sk_test'), 'the key never reaches the browser');
  const row = env.DB.q('SELECT * FROM purchases')[0];
  eq([row.status, row.amount_cents, row.credits, row.stripe_session], ['created', 1000, 1000 * CENT, 'cs_test_1']);
  eq((await me(env, u)).balances.available, 0, 'nothing is credited until Stripe says it is paid');
  const { env: taxed, world: w2, stripe: s2 } = setup({ STRIPE_TAX: '1', STRIPE_TAX_CODE: 'txcd_10000000' });
  await checkout(taxed, s2, await user(taxed, w2, 'b2'), 500);
  eq([s2.calls[0].params['automatic_tax[enabled]'], s2.calls[0].params['line_items[0][price_data][product_data][tax_code]']], ['true', 'txcd_10000000']);
});

test('checkout limits: amounts, frozen accounts, rate, Turnstile, and off when no keys', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  for (const cents of [0, 499, 20001, 5.5, '1000x', -5, null]) {
    eq((await postJson(env, '/api/pay/checkout', { cents }, { jar: u.jar, csrf: u.csrf })).status, 400, `amount ${cents}`);
  }
  eq((await postJson(env, '/api/pay/checkout', { cents: 500 }, { jar: new Jar() })).status, 401);
  let last;
  for (let i = 0; i < 7; i += 1) last = await checkout(env, stripe, u, 500);
  eq([last.status, last.body.error.code], [429, 'rate_limited']);
  env.DB.q("UPDATE users SET frozen = 'dispute'");
  const v = await user(env, world, 'buyer');
  eq((await postJson(env, '/api/pay/checkout', { cents: 500 }, { jar: v.jar, csrf: v.csrf })).body.error.code, 'frozen');
  const { env: off, world: w2 } = setup({ STRIPE_SECRET_KEY: '' });
  const x = await user(off, w2, 'x');
  eq((await postJson(off, '/api/pay/checkout', { cents: 500 }, { jar: x.jar, csrf: x.csrf })).status, 503);
  eq((await me(off, x)).payments, null);
  const seen = [];
  const { env: ts, world: w3, stripe: s3 } = setup();
  const inner = ts.__fetch;
  ts.__fetch = async (url, init) => (String(url).includes('turnstile') ? new Response(JSON.stringify({ success: (seen.push(1), new URLSearchParams(init.body.toString()).get('response') === 'ok') })) : inner(url, init));
  const y = await user(ts, w3, 'y');
  ts.TURNSTILE_SECRET = 's'; ts.TURNSTILE_SITEKEY = 'k';
  eq((await postJson(ts, '/api/pay/checkout', { cents: 500 }, { jar: y.jar, csrf: y.csrf })).body.error.code, 'turnstile_required');
  eq((await postJson(ts, '/api/pay/checkout', { cents: 500, turnstile: 'nope' }, { jar: y.jar, csrf: y.csrf })).body.error.code, 'turnstile_failed');
  eq((await postJson(ts, '/api/pay/checkout', { cents: 500, turnstile: 'ok' }, { jar: y.jar, csrf: y.csrf })).status, 200);
  eq(s3.sessions.length, 1);
});

test('webhook: only Stripe-signed, fresh, untampered events are accepted', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  const c = await checkout(env, stripe, u, 1000);
  const raw = JSON.stringify({ id: 'evt_sig', type: 'checkout.session.completed', livemode: false, data: { object: c.session } });
  const post = (header, body = raw) => call(env, 'POST', '/api/pay/webhook', { raw: body, origin: null, headers: header ? { 'stripe-signature': header } : {} });
  eq((await post(null)).status, 400, 'no signature');
  eq((await post('t=1,v1=abc')).status, 400, 'garbage');
  eq((await post(sign(raw, 'whsec_wrong_secret_000'))).status, 400, 'wrong secret');
  eq((await post(sign(raw, WHSEC, Math.floor(Date.now() / 1000) - 600))).status, 400, 'ten minutes old');
  eq((await post(sign(raw), raw.replace('1000', '9000'))).status, 400, 'body changed after signing');
  const live = JSON.stringify({ id: 'evt_live', type: 'checkout.session.completed', livemode: true, data: { object: c.session } });
  eq((await post(sign(live), live)).status, 400, 'a live event against test keys');
  eq((await me(env, u)).balances.available, 0, 'none of those issued credits');
  eq(env.DB.q('SELECT COUNT(*) AS n FROM stripe_events')[0].n, 0);
  eq((await post(sign(raw))).status, 200);
  eq((await me(env, u)).balances.available, 1000 * CENT);
  // during a secret rotation both secrets work
  env.STRIPE_WEBHOOK_SECRET_OLD = WHSEC; env.STRIPE_WEBHOOK_SECRET = 'whsec_new_secret_abcdef';
  eq((await hook(env, 'charge.succeeded', { id: 'ch_x' }, { secret: WHSEC })).status, 200);
  eq((await hook(env, 'charge.succeeded', { id: 'ch_y' }, { secret: 'whsec_new_secret_abcdef' })).status, 200);
});

test('fulfilment happens once however many times and ways Stripe says "paid"', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  const c = await checkout(env, stripe, u, 1000);
  const a = await hook(env, 'checkout.session.completed', c.session, { id: 'evt_A' });
  eq(a.body.result, 'fulfilled');
  const replay = await hook(env, 'checkout.session.completed', c.session, { id: 'evt_A' });
  eq([replay.status, replay.body.duplicate], [200, true]);
  await hook(env, 'checkout.session.completed', c.session, { id: 'evt_B' });                      // a second event for the same session
  await hook(env, 'checkout.session.async_payment_succeeded', c.session);
  await hook(env, 'payment_intent.succeeded', { id: c.session.payment_intent, status: 'succeeded', currency: 'usd', amount_received: 1000, metadata: { purchase_id: c.session.client_reference_id } });
  const m = await me(env, u);
  eq([m.balances.available, m.balances.pending, m.balances.giftable], [1000 * CENT, 1000 * CENT, 0]);
  eq(env.DB.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'purchase'")[0].n, 1);
  const h = (await getJson(env, '/api/history', { jar: u.jar })).body;
  eq(h.history.map((x) => [x.kind, x.delta]), [['purchase', 1000 * CENT]]);
  ok(h.purchases[0].receipt_url.startsWith('https://pay.stripe.com/receipts/'), 'the receipt link is Stripe\'s');
  eq(env.DB.q('SELECT card_hash FROM purchases')[0].card_hash.length, 32, 'only a keyed hash of the card fingerprint is kept');
  await clean(env);
});

test('payment_intent.succeeded alone is enough, and events for other amounts or sessions are not', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  const c = await checkout(env, stripe, u, 1000);
  eq((await hook(env, 'checkout.session.completed', { ...c.session, amount_subtotal: 100 })).body.result, 'amount_mismatch');
  eq((await hook(env, 'checkout.session.completed', { ...c.session, currency: 'jpy' })).body.result, 'amount_mismatch');
  eq((await hook(env, 'checkout.session.completed', { ...c.session, id: 'cs_other' })).body.result, 'session_mismatch');
  eq((await hook(env, 'checkout.session.completed', { ...c.session, mode: 'subscription' })).body.result, 'not_a_payment');
  eq((await hook(env, 'checkout.session.completed', { ...c.session, payment_status: 'unpaid' })).body.result, 'unpaid');
  eq((await hook(env, 'checkout.session.completed', { ...c.session, client_reference_id: 'nope', metadata: {} })).body.result, 'no_purchase');
  eq((await hook(env, 'payment_intent.succeeded', { id: 'pi_z', status: 'succeeded', currency: 'usd', amount_received: 999, metadata: { purchase_id: c.session.client_reference_id } })).body.result, 'amount_mismatch');
  eq((await me(env, u)).balances.available, 0);
  eq((await hook(env, 'payment_intent.succeeded', { id: c.session.payment_intent, status: 'succeeded', currency: 'usd', amount_received: 1080, metadata: { purchase_id: c.session.client_reference_id } })).body.result, 'fulfilled');
  eq((await me(env, u)).balances.available, 1000 * CENT, 'tax on top does not buy more credits');
  const d = await checkout(env, stripe, u, 500);
  await hook(env, 'checkout.session.expired', d.session);
  eq(env.DB.q('SELECT status FROM purchases WHERE id = ?', d.session.client_reference_id)[0].status, 'expired');
});

test('out of order: a refund or dispute that arrives before "paid" still nets out', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  const c = await checkout(env, stripe, u, 1000);
  const pi = c.session.payment_intent;
  eq((await hook(env, 'charge.refunded', { id: 'ch_1', payment_intent: pi, amount: 1000, amount_refunded: 1000 })).body.result, 'noted');
  await hook(env, 'checkout.session.completed', c.session);
  let m = await me(env, u);
  eq([m.balances.available, m.balances.debt], [0, 0]);
  const c2 = await checkout(env, stripe, u, 2000);
  await hook(env, 'charge.dispute.created', { id: 'dp_1', payment_intent: c2.session.payment_intent, status: 'needs_response' });
  await hook(env, 'checkout.session.completed', c2.session);
  m = await me(env, u);
  eq([m.balances.available, m.user.frozen], [0, 'dispute']);
  // "closed: won" delivered BEFORE its "created": the late "created" must not reopen it
  const { env: e2, world: w2, stripe: s2 } = setup();
  const v = await user(e2, w2, 'v');
  const s = await buy(e2, s2, v, 1000);
  await hook(e2, 'charge.dispute.closed', { id: 'dp_9', payment_intent: s.payment_intent, status: 'won' });
  await hook(e2, 'charge.dispute.created', { id: 'dp_9', payment_intent: s.payment_intent, status: 'needs_response' });
  const mv = await me(e2, v);
  eq([mv.balances.available, mv.user.frozen], [1000 * CENT, null]);
  await clean(env); await clean(e2);
});

test('refund after spending: only the unspent part comes back, the rest is a debt', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer');
  const s = await buy(env, stripe, u, 1000);
  env.DB.q('UPDATE lots SET remaining = remaining - ?', 700 * CENT);       // stand-in for 7.00 of usage
  env.DB.q('UPDATE ledger_heads SET avail = avail - ?', 700 * CENT);
  env.DB.q("INSERT INTO journal (id, idem_key, kind, user_id, created_at) VALUES ('j-spend', 'spend-x', 'capture', ?, 1)", u.id);
  env.DB.q("INSERT INTO postings (journal_id, account, user_id, lot_id, amount) SELECT 'j-spend', 'u:avail', ?, id, ? FROM lots", u.id, -700 * CENT);
  env.DB.q("INSERT INTO postings (journal_id, account, amount) VALUES ('j-spend', 'sys:revenue', ?)", 700 * CENT);
  // a partial refund of half the charge, where the charge included 8% tax
  await hook(env, 'charge.refunded', { id: 'ch_1', payment_intent: s.payment_intent, amount: 1080, amount_refunded: 540 });
  let m = await me(env, u);
  eq([m.balances.available, m.balances.debt], [0, 200 * CENT], 'half of 1000 is owed; 300 was left');
  await hook(env, 'charge.refunded', { id: 'ch_1', payment_intent: s.payment_intent, amount: 1080, amount_refunded: 540 }, { id: 'evt_again' });
  eq((await me(env, u)).balances.debt, 200 * CENT, 'the same refund amount again changes nothing');
  await hook(env, 'charge.refunded', { id: 'ch_1', payment_intent: s.payment_intent, amount: 1080, amount_refunded: 1080 });
  m = await me(env, u);
  eq([m.balances.available, m.balances.debt], [0, 700 * CENT]);
  // while in debt nothing can be spent or gifted, and the next purchase pays the debt first
  await buy(env, stripe, u, 1000);
  m = await me(env, u);
  eq([m.balances.available, m.balances.debt], [300 * CENT, 0]);
  await clean(env);
});

test('stolen card, then gift it away: blocked while pending, and a dispute follows the gift', async () => {
  const { env, world, stripe } = setup();
  const thief = await user(env, world, 'thief'); const mule = await user(env, world, 'mule');
  age(env, 30);
  const s = await buy(env, stripe, thief, 5000);
  const tryGift = (k) => postJson(env, '/api/gift', { to: mule.code, credits: 1000, key: `gift-key-${k}` }, { jar: thief.jar, csrf: thief.csrf });
  const now = await tryGift(1);
  eq([now.status, now.body.error.code], [400, 'not_giftable']);
  eq((await later(13, () => tryGift(2))).body.error.code, 'not_giftable', 'still pending on day 13');
  await later(22, async () => {
    const sent = await tryGift(3);
    eq([sent.status, sent.body.sent], [200, 1000 * CENT]);
    eq((await tryGift(3)).body.duplicate, true, 'the same key is not sent twice');
    eq((await me(env, mule)).balances.available, 1000 * CENT);
    eq((await me(env, mule)).balances.giftable, 0, 'a received gift cannot be passed on');
    const pass = await postJson(env, '/api/gift', { to: thief.code, credits: 500, key: 'gift-key-pass' }, { jar: mule.jar, csrf: mule.csrf });
    eq(pass.body.error.code, 'not_giftable');
    // the cardholder disputes the charge
    await hook(env, 'charge.dispute.created', { id: 'dp_1', payment_intent: s.payment_intent, status: 'needs_response' });
    eq((await me(env, mule)).balances.available, 0, 'the gifted credits are taken back');
    const t = await me(env, thief);
    eq([t.balances.available, t.user.frozen], [0, 'dispute']);
    eq((await tryGift(4)).body.error.code, 'frozen');
    eq((await postJson(env, '/api/pay/checkout', { cents: 500 }, { jar: thief.jar, csrf: thief.csrf })).body.error.code, 'frozen');
    await hook(env, 'charge.dispute.closed', { id: 'dp_1', payment_intent: s.payment_intent, status: 'lost' });
    eq((await me(env, thief)).user.frozen, 'dispute', 'a lost dispute stays frozen');
  });
  await clean(env);
});

test('a won dispute restores the credits and lifts the freeze; an early fraud warning pauses gifts', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'buyer'); const friend = await user(env, world, 'friend');
  age(env, 30);
  const s = await buy(env, stripe, u, 2000);
  await hook(env, 'charge.dispute.created', { id: 'dp_1', payment_intent: s.payment_intent, status: 'needs_response' });
  eq((await me(env, u)).balances.available, 0);
  await hook(env, 'charge.dispute.closed', { id: 'dp_1', payment_intent: s.payment_intent, status: 'won' });
  const m = await me(env, u);
  eq([m.balances.available, m.user.frozen], [2000 * CENT, null]);
  const s2 = await buy(env, stripe, u, 1000);
  await hook(env, 'radar.early_fraud_warning.created', { id: 'issfr_1', charge: `ch_${s2.payment_intent}`, actionable: true });
  eq((await me(env, u)).user.frozen, 'fraud_warning');
  await later(25, async () => {
    const g = await postJson(env, '/api/gift', { to: friend.code, credits: 100, key: 'gift-key-efw' }, { jar: u.jar, csrf: u.csrf });
    eq(g.body.error.code, 'frozen');
  });
  await clean(env);
});

test('referral bounty end to end: paid once after clearing, in credits that cannot be gifted', async () => {
  const { env, world, stripe } = setup();
  const ref = await user(env, world, 'referrer', { ip: '198.51.100.1' });
  age(env, 30);
  const kid = await user(env, world, 'kid', { query: `?ref=${ref.code}`, ip: '198.51.100.2' });
  const info = (await getJson(env, '/api/referral', { jar: ref.jar })).body;
  eq([info.link, info.counts.pending, info.rules.levels], [`https://site.test/?ref=${ref.code}`, 1, 1]);
  await buy(env, stripe, kid, 501);
  eq((await me(env, ref)).balances.available, 0, 'nothing during the clearing period');
  await later(20, async () => eq((await me(env, ref)).balances.available, 0));
  await later(22, async () => {
    const m = await me(env, ref);
    eq([m.balances.available, m.balances.giftable, m.balances.bonus], [500 * CENT, 0, 500 * CENT]);
    await buy(env, stripe, kid, 5000);
  });
  await later(60, async () => {
    eq((await me(env, ref)).balances.available, 500 * CENT, 'one bounty per referee, ever');
    const g = await postJson(env, '/api/gift', { to: kid.code, credits: 100, key: 'gift-key-bounty' }, { jar: ref.jar, csrf: ref.csrf });
    eq(g.body.error.code, 'not_giftable', 'bounty credits cannot be gifted');
  });
  eq(env.DB.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'bounty'")[0].n, 1);
  // the kid's own referrals pay the kid, never the original referrer: one level only
  age(env, 30);
  const grandkid = await user(env, world, 'grandkid', { query: `?ref=${kid.code}`, ip: '198.51.100.3' });
  await buy(env, stripe, grandkid, 900);
  await later(100, async () => {
    await me(env, kid); await me(env, ref);
    eq((await me(env, ref)).balances.bonus, 500 * CENT, 'no second-level payout');
    eq(env.DB.q("SELECT user_id FROM journal WHERE kind = 'bounty' ORDER BY created_at DESC LIMIT 1")[0].user_id, kid.id);
  });
  await clean(env);
});

test('bounty farming: $5.01 then refund, shared cards and late disputes earn nothing', async () => {
  const { env, world, stripe } = setup();
  const ref = await user(env, world, 'referrer', { ip: '198.51.100.1' });
  age(env, 30);
  const mk = async (name, n) => user(env, world, name, { query: `?ref=${ref.code}`, ip: `198.51.100.${n}` });
  const refunder = await mk('refunder', 11); const twin1 = await mk('twin1', 12); const twin2 = await mk('twin2', 13); const late = await mk('late', 14); const own = await mk('own', 15);
  await buy(env, stripe, ref, 1000, { card: 'fp_ref_card' });
  const s1 = await buy(env, stripe, refunder, 501);
  await hook(env, 'charge.refunded', { id: 'ch_r', payment_intent: s1.payment_intent, amount: 501, amount_refunded: 501 });
  await buy(env, stripe, twin1, 501, { card: 'fp_shared' }); await buy(env, stripe, twin2, 501, { card: 'fp_shared' });
  await buy(env, stripe, own, 600, { card: 'fp_ref_card' });
  const sLate = await buy(env, stripe, late, 700);
  await later(22, async () => {
    const m = await me(env, ref);
    eq(m.balances.bonus, 500 * CENT, 'only the honest-looking referee paid');
    eq(env.DB.q('SELECT i.subject AS who, r.state, r.void_reason FROM referrals r JOIN identities i ON i.user_id = r.referee_id ORDER BY i.subject').map((r) => `${r.who}:${r.state}:${r.void_reason || ''}`),
      ['late:paid:', 'own:void:same_card', 'refunder:pending:', 'twin1:void:same_card', 'twin2:void:same_card']);
    await buy(env, stripe, refunder, 2000);                         // a refunded purchase never counts; this new one can, once it clears and stands
    // a dispute after the payout takes the bounty back (what is left of it), without debt
    await hook(env, 'charge.dispute.created', { id: 'dp_l', payment_intent: sLate.payment_intent, status: 'needs_response' });
    const after = await me(env, ref);
    eq([after.balances.bonus, after.balances.debt], [0, 0]);
  });
  await later(40, async () => { await me(env, ref); eq((await me(env, ref)).balances.bonus, 0, 'still clearing'); });
  await later(80, async () => { await me(env, ref); eq((await me(env, ref)).balances.bonus, 500 * CENT, 'the real, kept purchase earned the one bounty'); });
  await clean(env);
});

test('card testing: repeated failed payments shut checkout for the day', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'tester');
  for (let i = 0; i < 3; i += 1) {
    const c = await checkout(env, stripe, u, 500);
    await hook(env, 'payment_intent.payment_failed', { id: `pi_f${i}`, metadata: { purchase_id: c.session.client_reference_id, user_id: u.id } });
  }
  const blocked = await postJson(env, '/api/pay/checkout', { cents: 500 }, { jar: u.jar, csrf: u.csrf });
  eq([blocked.status, blocked.body.error.code], [429, 'too_many_failures']);
  eq((await me(env, u)).balances.available, 0);
});

test('the daily purchase cap holds', async () => {
  const { env, world, stripe } = setup({ MAX_PURCHASE_DAY_CENTS: '3000', CHECKOUT_PER_HOUR: '50' });
  const u = await user(env, world, 'whale');
  await buy(env, stripe, u, 2000);
  eq((await postJson(env, '/api/pay/checkout', { cents: 1001 }, { jar: u.jar, csrf: u.csrf })).body.error.code, 'daily_purchase_limit');
  eq((await postJson(env, '/api/pay/checkout', { cents: 1000 }, { jar: u.jar, csrf: u.csrf })).status, 200);
});

const out = await runAll('stripe');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
