// The launch decisions, each as a test against the DEFAULT configuration (no overrides unless a
// test says so): two sign-in providers, cost plus 10%, Bedrock signing, one-off payments only,
// "Spread the knowledge" (gifts and trial invites) and the referral bounty.
// Nothing here talks to the network; Stripe, AWS and the identity providers are fakes.

import crypto from 'node:crypto';
import { baseEnv, test, runAll, eq, ok, fakeFetch, interleave, rng, rejects } from './fakes.mjs';
import { Jar, call, getJson, postJson, providerWorld, signIn } from './harness.mjs';
import { cfg } from '../../functions/_lib/config.js';
import * as L from '../../functions/_lib/ledger.js';
import { amzDate, bedrockReady, bedrockRequest, signV4 } from '../../functions/_lib/bedrock.js';
import { PROVIDERS, PRICES_SOURCE } from '../../functions/_lib/prices.js';
import { chargeFor } from '../../functions/_lib/stripe.js';

const WHSEC = 'whsec_test_0123456789abcdef';
const CENT = 1_000_000;
const DAY = 86400;
const KEYS = {
  GOOGLE_CLIENT_ID: 'google-client', GOOGLE_CLIENT_SECRET: 'google-secret', GITHUB_CLIENT_ID: 'gh-client', GITHUB_CLIENT_SECRET: 'gh-secret',
  X_CLIENT_ID: 'x-client', X_CLIENT_SECRET: 'x-secret', FACEBOOK_APP_ID: 'fb-app', FACEBOOK_APP_SECRET: 'fb-secret', INSTAGRAM_APP_ID: 'ig-app', INSTAGRAM_APP_SECRET: 'ig-secret',
};

function setup(extra = {}) {
  const world = providerWorld();
  const stripe = { sessions: [], calls: [], refunds: [], n: 0 };
  const stripeFetch = fakeFetch([
    ['https://api.stripe.com/v1/checkout/sessions', ({ body }) => {
      const p = Object.fromEntries(new URLSearchParams(body));
      stripe.calls.push(p); stripe.n += 1;
      const s = { id: `cs_test_${stripe.n}`, url: `https://checkout.stripe.com/c/pay/cs_test_${stripe.n}`, params: p };
      stripe.sessions.push(s);
      return { id: s.id, url: s.url };
    }],
    ['https://api.stripe.com/v1/refunds', ({ body, headers }) => {
      const p = Object.fromEntries(new URLSearchParams(body));
      stripe.refunds.push({ ...p, idem: headers.get('idempotency-key') });
      return { id: `re_${stripe.refunds.length}`, status: 'succeeded' };
    }],
    ['https://api.stripe.com/v1/payment_intents/', ({ url }) => {
      const pi = decodeURIComponent(url.split('/payment_intents/')[1].split('?')[0]);
      return { id: pi, latest_charge: { id: `ch_${pi}`, receipt_url: `https://pay.stripe.com/receipts/${pi}`, payment_method_details: { card: { fingerprint: `fp_${pi}` } } } };
    }],
  ]);
  const env = baseEnv({
    ...KEYS, STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: WHSEC,
    SESSION_IDLE_SEC: String(400 * DAY), SESSION_ABSOLUTE_SEC: String(400 * DAY), CHECKOUT_PER_HOUR: '100',   // these tests jump weeks ahead
    ...extra,
    __fetch: async (u, i) => (String(u).startsWith('https://api.stripe.com') ? stripeFetch(u, i) : world.fetch(u, i)),
  });
  return { env, world, stripe };
}

let evn = 0; let ipn = 10;
async function hook(env, type, object) {
  evn += 1;
  const raw = JSON.stringify({ id: `evt_l${evn}`, type, livemode: false, data: { object } });
  const t = Math.floor(Date.now() / 1000);
  const sig = `t=${t},v1=${crypto.createHmac('sha256', WHSEC).update(`${t}.${raw}`).digest('hex')}`;
  const res = await call(env, 'POST', '/api/pay/webhook', { raw, origin: null, headers: { 'stripe-signature': sig, 'content-type': 'application/json' } });
  return { status: res.status, body: await res.json() };
}
// A person: signs in with Google from their own network and (unless told not to) passes the age screen.
async function user(env, world, sub, { query = '', ip, adult = true } = {}) {
  const jar = new Jar();
  ipn += 1;
  const addr = ip || `203.0.113.${ipn}`;
  await signIn(env, world, jar, 'google', sub, { query, ip: addr });
  const m = (await getJson(env, '/api/me', { jar })).body;
  const id = env.DB.q('SELECT user_id FROM identities WHERE subject = ?', sub)[0].user_id;
  const u = { jar, csrf: m.csrf, code: m.user.code, id, ip: addr };
  if (adult) eq((await postJson(env, '/api/account/age', { birthYear: 1990 }, { jar, csrf: u.csrf })).body.adult, true);
  return u;
}
const me = async (env, u) => (await getJson(env, '/api/me', { jar: u.jar })).body;
const post = (env, u, path, json) => postJson(env, path, json, { jar: u.jar, csrf: u.csrf, ip: u.ip });
// Buys `cents` worth of credits. A first purchase may only be a small pack, so a bigger first
// order is made the way a real customer would have to: a $20 pack, then the rest.
async function buy(env, stripe, u, cents) {
  const first = env.DB.q("SELECT COUNT(*) AS n FROM purchases WHERE user_id = ? AND status = 'paid'", u.id)[0].n === 0;
  if (first && cents > 2000) { await buy(env, stripe, u, 2000); return buy(env, stripe, u, cents - 2000); }
  const r = await post(env, u, '/api/pay/checkout', { cents });
  eq(r.status, 200, `checkout of ${cents}: ${r.body && r.body.error ? r.body.error.code : ''}`);
  const s = stripe.sessions[stripe.sessions.length - 1];
  const charge = chargeFor(cfg(env), cents);
  const session = { id: s.id, client_reference_id: s.params.client_reference_id, mode: 'payment', currency: 'usd', amount_subtotal: charge, amount_total: charge, payment_status: 'paid', payment_intent: `pi_${s.id}`, metadata: { purchase_id: s.params.client_reference_id } };
  const h = await hook(env, 'checkout.session.completed', session);
  eq([h.status, h.body.result], [200, 'fulfilled']);
  return session;
}
const age = (env, days, id = null) => { if (id) env.DB.q('UPDATE users SET created_at = created_at - ? WHERE id = ?', days * DAY, id); else env.DB.q('UPDATE users SET created_at = created_at - ?', days * DAY); };
async function later(days, fn) {
  const real = Date.now;
  Date.now = () => real() + days * DAY * 1000;
  try { return await fn(); } finally { Date.now = real; }
}
const nowSec = () => Math.floor(Date.now() / 1000);
const clean = async (env) => eq(await L.verifyLedger(env.DB), []);
const sysBalance = (env, account) => env.DB.q('SELECT COALESCE(SUM(amount), 0) AS s FROM postings WHERE account = ?', account)[0].s;
const key = () => `k-${crypto.randomBytes(8).toString('hex')}`;
const codeOf = (link, name) => new URL(link).searchParams.get(name);

// ---------------------------------------------------------------------------------------------
// 1. Sign-in: Google and GitHub only
// ---------------------------------------------------------------------------------------------
test('sign-in: only Google and GitHub are offered by default, even with every provider key set', async () => {
  const { env, world } = setup();
  const m = (await getJson(env, '/api/me', {})).body;
  eq(m.providers.map((p) => p.id), ['google', 'github']);
  eq(m.wallet.enabled, false, 'no wallet button');
  for (const p of ['x', 'facebook', 'instagram']) {
    eq((await call(env, 'GET', `/auth/${p}/start`, { jar: new Jar() })).status, 404, `${p} start`);
    eq((await call(env, 'GET', `/auth/${p}/callback?code=c&state=s`, { jar: new Jar() })).status, 404, `${p} callback`);
  }
  eq((await postJson(env, '/auth/siwe/nonce', { address: `0x${'ab'.repeat(20)}`, chainId: 1 }, { jar: new Jar() })).status, 404);
  eq((await postJson(env, '/auth/siwe/verify', { message: 'm', signature: '0x00' }, { jar: new Jar() })).status, 404);
  const jar = new Jar();
  eq((await signIn(env, world, jar, 'github', '42')).status, 302);
  eq((await getJson(env, '/api/me', { jar })).body.signedIn, true);
  // the flag brings a dormant provider back without a code change
  const { env: wide, world: w2 } = setup({ AUTH_PROVIDERS: 'google,github,x,ethereum' });
  const m2 = (await getJson(wide, '/api/me', {})).body;
  eq([m2.providers.map((p) => p.id), m2.wallet.enabled], [['google', 'github', 'x'], true]);
  eq((await signIn(wide, w2, new Jar(), 'x', '7')).status, 302);
});

// ---------------------------------------------------------------------------------------------
// 2. Pricing and packs
// ---------------------------------------------------------------------------------------------
test('pricing: cost plus a flat 10%, packs priced all-in with the card fee on top, prices from one dated table', async () => {
  const c = cfg({});
  eq(c.llmMarkupBps, 11000);
  eq([c.packsCents, c.minPurchaseCents, c.clearingSec / DAY], [[1000, 2000, 5000], 1000, 21]);
  ok(PRICES_SOURCE.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(PRICES_SOURCE.read), 'the table names its source and date');
  for (const m of Object.values(PROVIDERS.bedrock.models)) ok(/^anthropic\.claude-/.test(m.bedrockId) && m.input > 0 && m.output > 0);
  eq([1000, 2000, 5000].map((x) => chargeFor(c, x)), [1061, 2091, 5180], '$10.61 / $20.91 / $51.80');
  // After Stripe's 2.9% + 30c the site receives the credits' worth (to the cent), so every pack
  // earns the full markup share of what is later spent and none loses money.
  for (const p of c.packsCents) {
    const received = chargeFor(c, p) * (1 - 0.029) - 30;
    ok(Math.abs(received - p) < 1, `a ${p}c pack leaves ${received.toFixed(2)}c after the card fee`);
    ok(received - p * (10000 / c.llmMarkupBps) > 0, 'and that is more than the provider cost of spending it');
  }
  ok(!c.packsCents.includes(500) && c.minPurchaseCents > 500, 'no $5 pack');
  const { env } = setup();
  const packs = (await getJson(env, '/api/pay/packs', {})).body;
  eq([packs.enabled, packs.packs.map((p) => [p.cents, p.credits, p.chargeCents]), packs.custom.minCents], [true, [[1000, 1000, 1061], [2000, 2000, 2091], [5000, 5000, 5180]], 1000]);
});

test('payments are one-off: a Checkout Session is mode=payment and a subscription-shaped event credits nothing', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'payer');
  const r = await post(env, u, '/api/pay/checkout', { cents: 1000 });
  eq(r.status, 200);
  const sent = stripe.calls[0];
  eq(sent.mode, 'payment');
  eq([sent['line_items[0][price_data][unit_amount]'], sent['line_items[0][price_data][product_data][name]']], ['1061', '1000 credits'], 'the card pays the all-in price for 1000 credits');
  const words = sent['line_items[0][price_data][product_data][description]'];
  ok(/no cash value except where the law requires/.test(words) && !/token/i.test(words), 'what is sold is the site\'s own tools, never "tokens"');
  ok(!Object.keys(sent).some((k) => /subscription|recurring|setup_future_usage|trial|billing_cycle/.test(k)), Object.keys(sent).join(','));
  eq((await post(env, u, '/api/pay/checkout', { cents: 999 })).status, 400, 'below the smallest pack');
  const s = stripe.sessions[0];
  const fake = { id: s.id, client_reference_id: s.params.client_reference_id, mode: 'subscription', currency: 'usd', amount_subtotal: 1061, payment_status: 'paid', subscription: 'sub_1', metadata: {} };
  eq((await hook(env, 'checkout.session.completed', fake)).body.result, 'not_a_payment');
  eq((await hook(env, 'customer.subscription.created', { id: 'sub_1' })).body.result, 'ignored');
  eq((await hook(env, 'invoice.paid', { id: 'in_1', subscription: 'sub_1' })).body.result, 'ignored');
  eq((await hook(env, 'checkout.session.completed', { ...fake, mode: 'payment', amount_subtotal: 1000 })).body.result, 'amount_mismatch', 'paying the credits\' worth without the fee is not the price');
  eq((await me(env, u)).balances.available, 0);
});

test('purchases: a first purchase is a small pack, new accounts have a daily cap, and no account holds more than $1,000', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'newbie');
  const first = await post(env, u, '/api/pay/checkout', { cents: 5000 });
  eq([first.status, first.body.error.code], [400, 'first_purchase']);
  await buy(env, stripe, u, 2000);
  eq((await me(env, u)).balances.available, 2000 * CENT, 'spendable at once');
  await buy(env, stripe, u, 5000);
  await buy(env, stripe, u, 3000);
  const capped = await post(env, u, '/api/pay/checkout', { cents: 1000 });
  eq([capped.status, capped.body.error.code], [429, 'daily_purchase_limit'], '$100 a day in the first 30 days');
  await later(31, async () => {
    for (let i = 0; i < 2; i += 1) await buy(env, stripe, u, 20000);
    eq((await post(env, u, '/api/pay/checkout', { cents: 10000 })).status, 200, 'an older account has the ordinary $500 cap');
  });
  await later(33, async () => {
    for (let i = 0; i < 2; i += 1) await buy(env, stripe, u, 20000);
    await buy(env, stripe, u, 5000);                     // $950 of credits now
    const full = await post(env, u, '/api/pay/checkout', { cents: 10000 });
    eq([full.status, full.body.error.code], [409, 'balance_cap']);
    eq((await post(env, u, '/api/pay/checkout', { cents: 5000 })).status, 200, 'exactly $1,000 is allowed');
  });
});

test('early fraud warning: small packs are refunded at once, and the refund takes the credits back', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'efw');
  const small = await buy(env, stripe, u, 2000);
  const big = await buy(env, stripe, u, 5000);
  eq((await hook(env, 'radar.early_fraud_warning.created', { id: 'issfr_big', charge: `ch_${big.payment_intent}`, payment_intent: big.payment_intent })).body.result, 'reconciled');
  eq(stripe.refunds.length, 0, 'a $50 pack is left for the owner to judge');
  eq((await hook(env, 'radar.early_fraud_warning.created', { id: 'issfr_small', payment_intent: small.payment_intent })).body.result, 'refund_requested');
  eq(stripe.refunds.map((r) => [r.payment_intent, r.reason, r.idem.startsWith('efw-refund-')]), [[small.payment_intent, 'fraudulent', true]]);
  eq((await me(env, u)).user.frozen, 'fraud_warning');
  await hook(env, 'charge.refunded', { id: 'ch_s', payment_intent: small.payment_intent, amount: 2091, amount_refunded: 2091 });
  eq((await me(env, u)).balances.available, 5000 * CENT);
  await hook(env, 'radar.early_fraud_warning.created', { id: 'issfr_small2', payment_intent: small.payment_intent });
  eq(stripe.refunds.length, 1, 'never refunded twice');
  await clean(env);
});

// ---------------------------------------------------------------------------------------------
// 2b. Adults, in the countries that are open
// ---------------------------------------------------------------------------------------------
test('age screen: the paid side is locked until a year of birth is given; only one bit is kept; a minor is not kept at all', async () => {
  const { env, world } = setup({ ...{ LLM_UPSTREAM: 'bedrock', BEDROCK_REGION: 'us-east-1', BEDROCK_ACCESS_KEY_ID: 'AKIDTESTTESTTESTTEST', BEDROCK_SECRET_ACCESS_KEY: 'made-up-secret-0123456789abcdef' } });
  const u = await user(env, world, 'unasked', { adult: false });
  const m = await me(env, u);
  eq([m.age.required, m.age.adultAge, m.user.adult, m.region], [true, 18, false, true]);
  const locked = [
    ['/api/pay/checkout', { cents: 1000 }], ['/api/gift', { to: 'ABCDEFGHJK', credits: 100, key: key() }], ['/api/invite', {}],
    ['/api/invite/redeem', { code: 'A'.repeat(16) }], ['/api/llm', { model: 'claude-haiku-5-5', max_tokens: 5, messages: [{ role: 'user', content: 'hi' }] }],
  ];
  for (const [path, body] of locked) { const r = await post(env, u, path, body); eq([r.status, r.body.error.code], [403, 'age_required'], path); }
  for (const bad of ['1990', 1899, 3000, 19.5, null]) eq((await post(env, u, '/api/account/age', { birthYear: bad })).status, 400, `year ${bad}`);
  const year = new Date().getUTCFullYear();
  eq((await post(env, u, '/api/account/age', { birthYear: year - 30 })).body.adult, true);
  eq((await me(env, u)).user.adult, true);
  eq((await post(env, u, '/api/invite', {})).body.error.code, 'invite_no_purchase', 'unlocked: the ordinary rules apply now');
  const row = env.DB.q('SELECT * FROM users WHERE id = ?', u.id)[0];
  eq(row.adult, 1);
  ok(!JSON.stringify(env.DB.q('SELECT * FROM users')).includes(String(year - 30)) && !Object.keys(row).some((k) => /birth|year|dob/i.test(k)), 'the year is not stored anywhere');
  // someone who may be under 18 (turning 18 this year counts: the birthday may not have come yet)
  for (const [sub, by] of [['kid-15', year - 15], ['maybe-18', year - 18]]) {
    const k = await user(env, world, sub, { adult: false });
    const r = await post(env, k, '/api/account/age', { birthYear: by });
    eq([r.status, r.body.adult], [200, false]);
    eq(env.DB.q('SELECT COUNT(*) AS n FROM identities WHERE user_id = ?', k.id)[0].n, 0, 'the account is gone');
    eq(env.DB.q('SELECT display_name, deleted_at IS NOT NULL AS gone, adult FROM users WHERE id = ?', k.id)[0], { display_name: '', gone: 1, adult: null });
    eq((await me(env, k)).signedIn, false);
    const again = await call(env, 'GET', '/auth/google/start', { jar: k.jar });
    eq([again.status, again.headers.get('location')], [302, '/?account=age_blocked'], 'the same browser cannot simply answer again');
  }
  eq((await call(env, 'GET', '/auth/google/start', { jar: new Jar() })).headers.get('location').startsWith('https://accounts.google.com/'), true);
});

test('region: the paid side is US-only by default; the list is config', async () => {
  const { env, world } = setup();
  const u = await user(env, world, 'traveller');
  const from = (cc, path, body) => postJson(env, path, body, { jar: u.jar, csrf: u.csrf, headers: { 'cf-ipcountry': cc } });
  for (const cc of ['DE', 'GB', 'XX', 'T1']) {
    const r = await from(cc, '/api/pay/checkout', { cents: 1000 });
    eq([r.status, r.body.error.code], [403, 'region'], cc);
    eq((await from(cc, '/api/gift', { to: 'ABCDEFGHJK', credits: 100, key: key() })).body.error.code, 'region');
    eq((await from(cc, '/api/invite', {})).body.error.code, 'region');
  }
  eq((await getJson(env, '/api/me', { jar: u.jar, headers: { 'cf-ipcountry': 'DE' } })).body.region, false);
  eq((await from('US', '/api/pay/checkout', { cents: 1000 })).status, 200);
  const { env: wide, world: w2 } = setup({ ALLOWED_COUNTRIES: 'US,CA' });
  const v = await user(wide, w2, 'canadian');
  eq((await postJson(wide, '/api/pay/checkout', { cents: 1000 }, { jar: v.jar, csrf: v.csrf, headers: { 'cf-ipcountry': 'CA' } })).status, 200);
});

// ---------------------------------------------------------------------------------------------
// 3. Bedrock: SigV4 with Web Crypto
// ---------------------------------------------------------------------------------------------
// An independent SigV4 written with node:crypto, to check the Web Crypto one against.
function refSign({ method, url, headers, body, accessKeyId, secret, region, service, stamp }) {
  const u = new URL(url);
  const h = { ...headers, 'x-amz-date': stamp };
  const names = Object.keys(h).sort();
  const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
  const canonical = [method, u.pathname, '', names.map((n) => `${n}:${h[n]}\n`).join(''), names.join(';'), sha(body)].join('\n');
  const scope = `${stamp.slice(0, 8)}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, sha(canonical)].join('\n');
  const mac = (k, x) => crypto.createHmac('sha256', k).update(x).digest();
  const k = mac(mac(mac(mac(`AWS4${secret}`, stamp.slice(0, 8)), region), service), 'aws4_request');
  return `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${names.join(';')}, Signature=${mac(k, toSign).toString('hex')}`;
}

test('Bedrock: SigV4 matches AWS\'s published example and an independent implementation', async () => {
  // AWS Signature Version 4 test suite, "get-vanilla" (example credentials from the AWS docs).
  const exampleSecret = ['wJalrXUtnFEMI/K7MDENG+', 'bPxRfiCY', 'EXAMPLEKEY'].join('');
  const at = Date.UTC(2015, 7, 30, 12, 36, 0);
  eq(amzDate(at), '20150830T123600Z');
  const out = await signV4({ method: 'GET', url: 'https://example.amazonaws.com/', headers: { host: 'example.amazonaws.com' }, body: '', accessKeyId: 'AKIDEXAMPLE', secretAccessKey: exampleSecret, region: 'us-east-1', service: 'service', nowMs: at });
  eq(out.authorization, 'AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/service/aws4_request, SignedHeaders=host;x-amz-date, Signature=5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31');
  // The request this site really sends.
  const env = { BEDROCK_REGION: 'eu-west-1', BEDROCK_ACCESS_KEY_ID: 'AKIDTESTTESTTESTTEST', BEDROCK_SECRET_ACCESS_KEY: 'made-up-secret-0123456789abcdef' };
  ok(bedrockReady(env));
  const model = { id: 'claude-sonnet-5-5', ...PROVIDERS.bedrock.models['claude-sonnet-5-5'] };
  const now = Date.UTC(2026, 11, 7, 10, 15, 30);
  const req = await bedrockRequest(env, model, { model: 'claude-sonnet-5-5', max_tokens: 5, messages: [{ role: 'user', content: 'héllo' }] }, now);
  eq(req.url, 'https://bedrock-mantle.eu-west-1.api.aws/anthropic/v1/messages');
  eq(JSON.parse(req.init.body).model, 'anthropic.claude-sonnet-5-5');
  const h = req.init.headers;
  eq([h['x-amz-date'], h['anthropic-version'], h['content-type'], h.host, h['x-api-key']], ['20261207T101530Z', '2026-10-21', 'application/json', undefined, undefined]);
  eq(h.authorization, refSign({ method: 'POST', url: req.url, headers: { host: 'bedrock-mantle.eu-west-1.api.aws', 'content-type': 'application/json', 'anthropic-version': '2026-10-21' }, body: req.init.body, accessKeyId: env.BEDROCK_ACCESS_KEY_ID, secret: env.BEDROCK_SECRET_ACCESS_KEY, region: 'eu-west-1', service: 'bedrock-mantle', stamp: '20261207T101530Z' }));
  ok(!h.authorization.includes(env.BEDROCK_SECRET_ACCESS_KEY), 'the secret itself is never sent');
  // temporary credentials: the session token is sent and signed
  const tmp = await bedrockRequest({ ...env, BEDROCK_SESSION_TOKEN: 'tok/abc+def==' }, model, { model: 'x', max_tokens: 1, messages: [] }, now);
  eq(tmp.init.headers['x-amz-security-token'], 'tok/abc+def==');
  ok(/SignedHeaders=anthropic-version;content-type;host;x-amz-date;x-amz-security-token,/.test(tmp.init.headers.authorization));
  for (const bad of [{}, { ...env, BEDROCK_REGION: 'us east' }, { ...env, BEDROCK_REGION: 'evil.example/x' }, { ...env, BEDROCK_SECRET_ACCESS_KEY: '' }]) eq(bedrockReady(bad), false);
});

// ---------------------------------------------------------------------------------------------
// 4. Spread the knowledge, part 1: gifts
// ---------------------------------------------------------------------------------------------
test('gifts: on by default with one kill switch that shuts every gift route', async () => {
  const { env, world } = setup();
  const u = await user(env, world, 'g-on');
  const m = await me(env, u);
  eq([m.features.gifts, m.features.invites], [true, true]);
  eq([m.limits.gift.max, m.limits.gift.day, m.limits.gift.month, m.limits.gift.linkDays, m.limits.gift.clearingDays], [1000 * CENT, 2000 * CENT, 5000 * CENT, 30, 21]);
  eq([m.limits.gift.inMonth, m.limits.gift.maxBalance, m.limits.gift.fee, m.limits.gift.links, m.features.giftLinks], [10000 * CENT, 100000 * CENT, 0, false, false]);
  const lk = await post(env, u, '/api/gift/link', { credits: 100, key: key() });
  eq([lk.status, lk.body.error.code], [404, 'gift_links_off'], 'at launch a gift goes to a named account only');
  eq((await post(env, u, '/api/gift/claim', { code: 'A'.repeat(20) })).body.error.code, 'gift_links_off');
  eq((await getJson(env, '/api/gift', { jar: u.jar })).body.enabled, true);
  const { env: off, world: w2 } = setup({ GIFTS: '0' });
  const v = await user(off, w2, 'g-off');
  eq((await me(off, v)).features.gifts, false);
  for (const [path, body] of [['/api/gift', { to: 'ABCDEFGHJK', credits: 1, key: key() }], ['/api/gift/link', { credits: 1, key: key() }], ['/api/gift/claim', { code: 'A'.repeat(20) }]]) {
    const r = await post({ ...off, GIFT_LINKS: '1' }, v, path, body);
    eq([r.status, r.body.error.code], [404, 'gifts_off'], path);
  }
  await rejects(() => L.gift(off.DB, cfg(off), { fromId: v.id, toCode: 'X', amount: CENT, idem: 'x', now: nowSec() }), 'gifts_off');
});

test('gifts: only bought, cleared credits; per-gift, daily and monthly caps; one hop; preset notes and no free text', async () => {
  const { env, world, stripe } = setup();
  const alice = await user(env, world, 'alice'); const bob = await user(env, world, 'bob'); const promo = await user(env, world, 'promo');
  age(env, 40);
  await buy(env, stripe, alice, 5000);
  const send = (from, to, credits, extra = {}) => post(env, from, '/api/gift', { to: to.code, credits, key: key(), ...extra });
  eq((await send(alice, bob, 500)).body.error.code, 'not_giftable', 'bought today: still clearing');
  await later(20, async () => eq((await send(alice, bob, 500)).body.error.code, 'not_giftable', 'day 20: still clearing'));
  // promo credits (a referral reward, a trial allowance, an admin grant) can never be gifted, however old
  const t0 = nowSec();
  await L.adjust(env.DB, { userId: promo.id, amount: 900 * CENT, reason: 'test grant', admin: 't', idem: 'grant-promo', now: t0 });
  env.DB.q("INSERT INTO lots (id, user_id, kind, amount, remaining, clears_at, status, created_at) VALUES ('lot-bounty', ?, 'bounty', 0, 0, ?, 'active', ?)", promo.id, t0, t0);
  const unasked = await user(env, world, 'unasked-g', { adult: false });
  await later(22, async () => {
    eq((await send(promo, bob, 100)).body.error.code, 'not_giftable', 'promo credits');
    eq((await send(alice, unasked, 100)).body.error.code, 'recipient_unavailable', 'the recipient must be a verified (adult-confirmed) account');
    eq((await send(alice, { code: 'NOSUCHCODE' }, 100)).body.error.code, 'no_recipient', 'and must exist');
    eq([(await send(alice, bob, 1001)).body.error.code, (await send(alice, bob, 0.5)).body.error.code], ['too_big', 'too_small']);
    eq((await send(alice, bob, 100, { message: 'call me on 555 0100' })).body.error.code, 'unknown_field', 'no free text between users');
    eq((await send(alice, bob, 100, { note: 'call me on 555 0100' })).body.error.code, 'bad_note');
    eq((await send(alice, alice, 100)).body.error.code, 'self');
    const first = await send(alice, bob, 500, { note: 'thanks' });
    eq([first.status, first.body.sent], [200, 500 * CENT]);
    eq([(await me(env, alice)).balances.available, (await me(env, bob)).balances.available], [4500 * CENT, 500 * CENT], 'no fee: what leaves is what arrives');
    eq(env.DB.q('SELECT note FROM gifts')[0].note, 'thanks');
    const b = await me(env, bob);
    eq([b.balances.available, b.balances.giftable, b.balances.bonus], [500 * CENT, 0, 500 * CENT], 'spendable, not giftable');
    eq((await send(bob, alice, 100)).body.error.code, 'not_giftable', 'a gift cannot be gifted on');
    eq((await send(bob, promo, 100)).body.error.code, 'not_giftable');
    eq((await send(alice, bob, 1000)).status, 200);
    eq((await send(alice, bob, 500)).status, 200);
    const over = await send(alice, bob, 100);
    eq([over.status, over.body.error.code], [429, 'gift_cap'], 'the daily cap is 2000 credits');
  });
  await later(24, async () => { eq((await send(alice, bob, 1000)).status, 200); eq((await send(alice, bob, 1000)).status, 200); });
  await later(26, async () => { eq((await send(alice, bob, 1000)).status, 200); eq((await send(alice, bob, 100)).body.error.code, 'gift_cap', 'the 30-day cap is 5000 credits'); });
  eq(env.DB.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'gift'")[0].n, 6, 'each gift is its own ledger entry');
  await clean(env);
});

test('gifts: a recipient can take in $100 a month and no account can hold more than $1,000', async () => {
  const { env, world, stripe } = setup({ GIFT_IN_MONTH_CENTS: '1500' });
  const a = await user(env, world, 'cap-a'); const b = await user(env, world, 'cap-b'); const sink = await user(env, world, 'sink');
  eq(cfg({}).giftInMonthMicro, 10000 * CENT, 'the default incoming cap is $100 per 30 days');
  age(env, 40);
  await buy(env, stripe, a, 3000); await buy(env, stripe, b, 3000);
  await later(22, async () => {
    const send = (from, credits) => post(env, from, '/api/gift', { to: sink.code, credits, key: key() });
    eq((await send(a, 1000)).status, 200);
    const over = await send(b, 600);
    eq([over.status, over.body.error.code], [409, 'recipient_cap'], 'many senders cannot pool into one account');
    eq((await send(b, 500)).status, 200);
    // the balance ceiling
    await L.adjust(env.DB, { userId: sink.id, amount: 98400 * CENT, reason: 'test: nearly full', admin: 't', idem: 'fill-sink', now: nowSec() });
    env.DB.q('DELETE FROM gifts');
    eq((await send(a, 200)).body.error.code, 'recipient_cap', '$999 + $2 would pass $1,000');
    eq((await send(a, 100)).status, 200);
  });
  await clean(env);
});

test('gifts: sender must be an aged account in good standing; Turnstile guards sending when it is set', async () => {
  const { env, world, stripe } = setup({ GIFT_LINKS: '1' });
  const young = await user(env, world, 'young'); const bob = await user(env, world, 'bob2');
  age(env, 40, bob.id);
  await buy(env, stripe, young, 2000);
  await later(22, async () => {
    env.DB.q('UPDATE users SET created_at = ? WHERE id = ?', nowSec() - 3 * DAY, young.id);
    eq((await post(env, young, '/api/gift', { to: bob.code, credits: 100, key: key() })).body.error.code, 'sender_too_new');
    env.DB.q('UPDATE users SET created_at = ? WHERE id = ?', nowSec() - 30 * DAY, young.id);
    env.DB.q("UPDATE users SET frozen = 'admin' WHERE id = ?", young.id);
    eq((await post(env, young, '/api/gift', { to: bob.code, credits: 100, key: key() })).body.error.code, 'frozen');
    env.DB.q('UPDATE users SET frozen = NULL WHERE id = ?', young.id);
    const inner = env.__fetch;
    env.__fetch = async (url, init) => (String(url).includes('turnstile') ? new Response(JSON.stringify({ success: new URLSearchParams(init.body.toString()).get('response') === 'ok' })) : inner(url, init));
    env.TURNSTILE_SECRET = 's'; env.TURNSTILE_SITEKEY = 'k';
    eq((await post(env, young, '/api/gift', { to: bob.code, credits: 100, key: key() })).body.error.code, 'turnstile_required');
    eq((await post(env, young, '/api/gift/link', { credits: 100, key: key() })).body.error.code, 'turnstile_required');
    eq((await post(env, young, '/api/gift', { to: bob.code, credits: 100, key: key(), turnstile: 'ok' })).status, 200);
  });
});

test('gift links (off at launch, GIFT_LINKS=1): single use, claimable by a new account, expire or cancel back to the sender, capped', async () => {
  const { env, world, stripe } = setup({ GIFT_LINKS: '1' });
  const dana = await user(env, world, 'dana');
  age(env, 40);
  await buy(env, stripe, dana, 5000);
  const link = (credits, extra = {}) => post(env, dana, '/api/gift/link', { credits, key: key(), ...extra });
  eq((await link(500)).body.error.code, 'not_giftable');
  await later(22, async () => {
    eq((await link(1001)).body.error.code, 'too_big');
    const made = await link(800, { note: 'welcome' });
    eq(made.status, 200);
    const code = codeOf(made.body.link, 'gift');
    ok(made.body.link.startsWith('https://site.test/?gift=') && /^[A-Z2-9]{20}$/.test(code));
    ok(!JSON.stringify(env.DB.q('SELECT * FROM gift_links')).includes(code), 'only a hash of the code is stored');
    eq([(await me(env, dana)).balances.available, sysBalance(env, 'sys:gift_escrow')], [4200 * CENT, 800 * CENT], 'the credits wait in escrow');
    eq((await post(env, dana, '/api/gift/claim', { code })).body.error.code, 'self');
    eq((await postJson(env, '/api/gift/claim', { code }, { jar: new Jar() })).status, 401, 'a claim needs a signed-in account');
    const eve = await user(env, world, 'eve');                       // brand new account
    const got = await post(env, eve, '/api/gift/claim', { code });
    eq([got.status, got.body.received, got.body.note], [200, 800 * CENT, 'welcome']);
    const e = await me(env, eve);
    eq([e.balances.available, e.balances.giftable, sysBalance(env, 'sys:gift_escrow')], [800 * CENT, 0, 0]);
    const frank = await user(env, world, 'frank');
    eq((await post(env, frank, '/api/gift/claim', { code })).status, 404, 'a link works once');
    eq((await post(env, eve, '/api/gift/claim', { code })).status, 404);
    eq((await post(env, frank, '/api/gift/claim', { code: 'Z'.repeat(20) })).status, 404);
    eq((await post(env, eve, '/api/gift/link', { credits: 100, key: key() })).body.error.code, 'sender_too_new', 'and even later a claimed gift cannot be sent on');
    await rejects(() => L.giftLink(env.DB, cfg(env), { fromId: eve.id, amount: 100 * CENT, idem: 'x', codeHash: 'h', now: nowSec() + 30 * DAY }), 'not_giftable');
    // cancel
    const second = await link(300);
    const list = (await getJson(env, '/api/gift', { jar: dana.jar })).body.links;
    eq([list.length, list[0].amount, JSON.stringify(list).includes(codeOf(second.body.link, 'gift'))], [1, 300 * CENT, false]);
    eq((await post(env, frank, '/api/gift/cancel', { id: list[0].id })).status, 404, 'only the sender can cancel');
    eq((await post(env, dana, '/api/gift/cancel', { id: list[0].id })).body.returned, 300 * CENT);
    eq((await post(env, frank, '/api/gift/claim', { code: codeOf(second.body.link, 'gift') })).status, 404);
    eq((await me(env, dana)).balances.available, 4200 * CENT);
    // expiry
    const third = await link(200);
    await later(31, async () => {
      eq((await post(env, frank, '/api/gift/claim', { code: codeOf(third.body.link, 'gift') })).status, 404, 'expired after 30 days');
      const d = await me(env, dana);
      eq([d.balances.available, sysBalance(env, 'sys:gift_escrow')], [4200 * CENT, 0], 'an unclaimed link goes back to its sender');
      eq(env.DB.q("SELECT state FROM gift_links ORDER BY created_at, rowid").map((r) => r.state), ['claimed', 'cancelled', 'expired']);
      // at most 3 unclaimed links at once
      for (let i = 0; i < 3; i += 1) eq((await link(100)).status, 200);
      eq((await link(100)).body.error.code, 'gift_cap');
    });
  });
  const kinds = env.DB.q('SELECT DISTINCT kind FROM journal').map((r) => r.kind);
  for (const k of ['gift_link', 'gift_claim', 'gift_return']) ok(kinds.includes(k), `journal kind ${k}`);
  await clean(env);
});

test('gifts: a refund or chargeback of the funding purchase takes the gift back as far as unspent; the sender owes the rest', async () => {
  const { env, world, stripe } = setup({ GIFT_LINKS: '1' });
  const gina = await user(env, world, 'gina'); const hal = await user(env, world, 'hal'); const jon = await user(env, world, 'jon');
  age(env, 40);
  const s = await buy(env, stripe, gina, 2000);
  const sj = await buy(env, stripe, jon, 1000);
  await later(22, async () => {
    eq((await post(env, gina, '/api/gift', { to: hal.code, credits: 600, key: key() })).status, 200);
    const made = await post(env, gina, '/api/gift/link', { credits: 400, key: key() });
    const ivy = await user(env, world, 'ivy');
    eq((await post(env, ivy, '/api/gift/claim', { code: codeOf(made.body.link, 'gift') })).status, 200);
    const h = await L.placeHold(env.DB, { userId: hal.id, amount: 200 * CENT, idem: 'hal-spend', now: nowSec() });
    await L.captureHold(env.DB, { holdId: h.holdId, actual: 200 * CENT, now: nowSec() });
    // the owner refunds the whole purchase in Stripe
    await hook(env, 'charge.refunded', { id: 'ch_g', payment_intent: s.payment_intent, amount: 2091, amount_refunded: 2091 });
    const g = await me(env, gina);
    eq([(await me(env, hal)).balances.available, (await me(env, ivy)).balances.available], [0, 0], 'unspent gifted credits are taken back');
    eq([g.balances.available, g.balances.debt], [0, 200 * CENT], 'what a recipient already spent is owed by the sender');
    eq((await post(env, gina, '/api/gift', { to: hal.code, credits: 100, key: key() })).body.error.code, 'debt');
    // a chargeback while a link is still unclaimed: the link is pulled back first
    const open = await post(env, jon, '/api/gift/link', { credits: 500, key: key() });
    await hook(env, 'charge.dispute.created', { id: 'dp_j', payment_intent: sj.payment_intent, status: 'needs_response' });
    const j = await me(env, jon);
    eq([j.balances.available, j.balances.debt, j.user.frozen, sysBalance(env, 'sys:gift_escrow')], [0, 0, 'dispute', 0]);
    eq((await post(env, hal, '/api/gift/claim', { code: codeOf(open.body.link, 'gift') })).status, 404);
    eq(env.DB.q("SELECT state FROM gift_links WHERE from_user = ?", jon.id)[0].state, 'returned');
  });
  await clean(env);
});

test('gifts: a received gift is not a purchase and never moves a referral bounty', async () => {
  const { env, world, stripe } = setup({ BOUNTY_THRESHOLD_CENTS: '1000' });
  const ref = await user(env, world, 'ref-g'); const rich = await user(env, world, 'rich');
  age(env, 40);
  const kid = await user(env, world, 'kid-g', { query: `?ref=${ref.code}` });
  age(env, 10, kid.id);
  await buy(env, stripe, rich, 5000);
  await later(22, async () => {
    for (let i = 0; i < 2; i += 1) eq((await post(env, rich, '/api/gift', { to: kid.code, credits: 1000, key: key() })).status, 200);
    eq((await me(env, kid)).balances.available, 2000 * CENT);
  });
  await later(70, async () => {
    await me(env, ref); await me(env, kid);
    eq(env.DB.q('SELECT state FROM referrals WHERE referee_id = ?', kid.id)[0].state, 'pending');
    eq((await me(env, ref)).balances.available, 0);
  });
});

// ---------------------------------------------------------------------------------------------
// 5. Spread the knowledge, part 2: trial invites
// ---------------------------------------------------------------------------------------------
test('trial invites: only a paying, aged account can mint, a few for life and fewer per day', async () => {
  const { env, world, stripe } = setup();
  const ina = await user(env, world, 'ina');
  const mint = (u = ina) => post(env, u, '/api/invite', {});
  eq((await mint()).body.error.code, 'invite_no_purchase');
  await buy(env, stripe, ina, 1000);
  eq((await mint()).body.error.code, 'invite_too_new');
  age(env, 5);
  const minor = await user(env, world, 'not-asked', { adult: false });
  eq((await post(env, minor, '/api/invite/redeem', { code: 'A'.repeat(16) })).body.error.code, 'age_required');
  const st = (await getJson(env, '/api/invite', { jar: ina.jar })).body;
  eq([st.enabled, st.canMint, st.left, st.rules.trialCredits, st.rules.trialDays, st.rules.perUser, st.rules.perDay], [true, true, 3, 25, 14, 3, 2]);
  const a = await mint();
  eq(a.status, 200);
  ok(/^https:\/\/site\.test\/\?invite=[A-Z2-9]{16}$/.test(a.body.link));
  ok(!JSON.stringify(env.DB.q('SELECT * FROM invites')).includes(codeOf(a.body.link, 'invite')), 'only a hash of the code is stored');
  eq((await mint()).status, 200);
  const third = await mint();
  eq([third.status, third.body.error.code], [429, 'invite_daily_limit']);
  await later(2, async () => {
    eq((await mint()).status, 200);
    const fourth = await mint();
    eq([fourth.status, fourth.body.error.code], [409, 'invite_none_left']);
  });
  await later(40, async () => eq((await getJson(env, '/api/invite', { jar: ina.jar })).body.left, 3, 'invites that expired unused are given back'));
  // a refunded customer is not a customer
  const ray = await user(env, world, 'ray');
  age(env, 5, ray.id);
  const s = await buy(env, stripe, ray, 1000);
  await hook(env, 'charge.refunded', { id: 'ch_ray', payment_intent: s.payment_intent, amount: 1061, amount_refunded: 1061 });
  eq((await mint(ray)).body.error.code, 'invite_no_purchase');
  const { env: off, world: w2 } = setup({ TRIAL_INVITES: '0' });
  const v = await user(off, w2, 'inv-off');
  eq([(await post(off, v, '/api/invite', {})).status, (await post(off, v, '/api/invite/redeem', { code: 'A'.repeat(16) })).status, (await me(off, v)).features.invites], [404, 404, false]);
});

test('trial invites: a new account gets a small promo allowance once; it cannot be farmed, gifted, or used to invite or earn', async () => {
  const { env, world, stripe } = setup({ BOUNTY_THRESHOLD_CENTS: '1000' });
  const ina = await user(env, world, 'ina2');
  await buy(env, stripe, ina, 1000);
  age(env, 5);
  const code1 = codeOf((await post(env, ina, '/api/invite', {})).body.link, 'invite');
  const code2 = codeOf((await post(env, ina, '/api/invite', {})).body.link, 'invite');
  const redeem = (u, code) => post(env, u, '/api/invite/redeem', { code });
  eq((await redeem(ina, code1)).body.error.code, 'own_invite');
  const old = await user(env, world, 'old-timer');
  age(env, 3, old.id);
  eq((await redeem(old, code1)).body.error.code, 'not_new', 'an existing account cannot become a trial');
  const neighbour = await user(env, world, 'neighbour', { ip: ina.ip });
  eq((await redeem(neighbour, code1)).body.error.code, 'same_network', 'a second account on the inviter\'s network');
  const buyer = await user(env, world, 'buyer-first');
  await buy(env, stripe, buyer, 1000);
  eq((await redeem(buyer, code1)).body.error.code, 'not_new', 'someone who has bought does not need a trial');
  const ned = await user(env, world, 'ned');
  eq((await redeem(ned, 'A'.repeat(16))).status, 404);
  const got = await redeem(ned, code1);
  eq([got.status, got.body.granted], [200, 25 * CENT]);
  const m = await me(env, ned);
  eq([m.balances.available, m.balances.bonus, m.balances.giftable, m.user.trial], [25 * CENT, 25 * CENT, 0, true]);
  eq(sysBalance(env, 'sys:promo'), -25 * CENT, 'the allowance came out of the platform promo account, not the inviter');
  eq((await me(env, ina)).balances.available, 1000 * CENT, 'the inviter paid nothing and earned nothing');
  eq((await redeem(ned, code2)).body.error.code, 'already_trial');
  const other = await user(env, world, 'other-new');
  eq((await redeem(other, code1)).status, 404, 'an invite works once');
  const sameNet = await user(env, world, 'same-net', { ip: ned.ip });
  eq((await redeem(sameNet, code2)).status, 429, 'one trial per network per day');
  // a trial account cannot mint invites, cannot gift its allowance, cannot earn a bounty
  eq((await post(env, ned, '/api/invite', {})).body.error.code, 'invite_trial');
  await rejects(() => L.gift(env.DB, cfg(env), { fromId: ned.id, toCode: ina.code, amount: 100 * CENT, idem: 'g', now: nowSec() + 8 * DAY }), 'not_giftable');
  await later(2, async () => {
    const zed = await user(env, world, 'zed', { query: `?ref=${ned.code}` });
    await buy(env, stripe, zed, 2000);
    await later(31, async () => {
      await me(env, ned); await me(env, zed);
      const r = env.DB.q('SELECT state, void_reason FROM referrals WHERE referee_id = ?', zed.id)[0];
      eq([r.state, r.void_reason], ['void', 'trial_referrer']);
    });
  });
  await clean(env);
});

test('trial invites: the allowance is spent first, expires, and what is left goes back to the promo account', async () => {
  const { env, world, stripe } = setup();
  const ina = await user(env, world, 'ina3');
  await buy(env, stripe, ina, 1000);
  age(env, 5);
  const code = codeOf((await post(env, ina, '/api/invite', {})).body.link, 'invite');
  const ned = await user(env, world, 'ned3');
  eq((await post(env, ned, '/api/invite/redeem', { code })).status, 200);
  const t = nowSec();
  const h = await L.placeHold(env.DB, { userId: ned.id, amount: 10 * CENT, idem: 'trial-spend', now: t });
  await L.captureHold(env.DB, { holdId: h.holdId, actual: 4 * CENT, now: t });
  eq((await me(env, ned)).balances.available, 21 * CENT);
  // past the date the credits cannot be spent, even before any sweep has run
  await rejects(() => L.placeHold(env.DB, { userId: ned.id, amount: CENT, idem: 'late-spend', now: t + 15 * DAY }), 'insufficient');
  eq((await L.getBalances(env.DB, ned.id, t + 15 * DAY)).available, 0);
  await later(15, async () => {
    const m = await me(env, ned);
    eq([m.balances.available, m.balances.bonus], [0, 0]);
    eq(sysBalance(env, 'sys:promo'), -4 * CENT, 'only what was really used stays spent');
    eq(env.DB.q("SELECT status, remaining FROM lots WHERE kind = 'trial'")[0], { status: 'expired', remaining: 0 });
    // paying turns a trial account into an ordinary one
    await buy(env, stripe, ned, 1000);
    eq((await me(env, ned)).user.trial, false);
  });
  await clean(env);
});

test('trial invites: the site-wide promo budget and a race for one invite both hold', async () => {
  const { env, world, stripe } = setup({ PROMO_BUDGET_30D_CENTS: '30' });
  const ina = await user(env, world, 'ina4');
  await buy(env, stripe, ina, 1000);
  age(env, 5);
  const code1 = codeOf((await post(env, ina, '/api/invite', {})).body.link, 'invite');
  const code2 = codeOf((await post(env, ina, '/api/invite', {})).body.link, 'invite');
  const a = await user(env, world, 'bud-a'); const b = await user(env, world, 'bud-b');
  eq((await post(env, a, '/api/invite/redeem', { code: code1 })).status, 200);
  const second = await post(env, b, '/api/invite/redeem', { code: code2 });
  eq([second.status, second.body.error.code], [429, 'promo_budget'], '$0.30 of budget covers one 25-credit trial, not two');
  eq(sysBalance(env, 'sys:promo'), -25 * CENT);
  // many accounts grabbing the same invite at once: exactly one gets it
  for (let seed = 1; seed <= 12; seed += 1) {
    const { env: e2 } = setup();
    const c = cfg(e2); const t = nowSec();
    e2.DB.q("INSERT INTO users (id, code, display_name, created_at) VALUES ('inv', 'INVITER', 'i', ?)", t);
    e2.DB.q("INSERT INTO invites (id, code_hash, inviter_id, created_at, expires_at) VALUES ('i1', 'h1', 'inv', ?, ?)", t, t + DAY);
    for (const id of ['r1', 'r2', 'r3']) e2.DB.q('INSERT INTO users (id, code, display_name, created_at) VALUES (?, ?, ?, ?)', id, `C${id}`, id, t);
    const res = await interleave(e2.DB, rng(seed), ['r1', 'r2', 'r3', 'r1'].map((id) => () => L.grantTrial(e2.DB, c, { inviteId: 'i1', userId: id, now: t })));
    eq(res.filter((r) => r.ok).length, 1, `seed ${seed}`);
    eq(e2.DB.q("SELECT COUNT(*) AS n FROM lots WHERE kind = 'trial'")[0].n, 1);
    eq(sysBalance(e2, 'sys:promo'), -25 * CENT);
    eq(await L.verifyLedger(e2.DB), []);
  }
});

// ---------------------------------------------------------------------------------------------
// 6. Referral bounty
// ---------------------------------------------------------------------------------------------
test('bounty: $10 of expiring promo credit, once, when the referred person\'s cleared purchases reach $100, which is where it pays for itself', async () => {
  const c = cfg({});
  eq([c.bountyMicro, c.bountyThresholdCents, c.bountySec / DAY], [1000 * CENT, 10000, 90]);
  // The reward costs the site what it costs at the provider when spent: reward / 1.10.
  // The site keeps the markup share of what the referred person buys (the card fee is paid on top).
  const cost = (c.bountyMicro / c.microPerCent) * (10000 / c.llmMarkupBps);
  const margin = c.bountyThresholdCents * (1 - 10000 / c.llmMarkupBps);
  ok(margin >= cost - 1e-6, `margin on the triggering purchases (${margin.toFixed(1)}c) covers the reward (${cost.toFixed(1)}c)`);

  const { env, world, stripe } = setup();
  const ref = await user(env, world, 'ref-b');
  age(env, 40);
  const kid = await user(env, world, 'kid-b', { query: `?ref=${ref.code}` });
  const rules = (await getJson(env, '/api/referral', { jar: ref.jar })).body.rules;
  eq([rules.rewardCredits, rules.thresholdCents, rules.levels, rules.promo], [1000, 10000, 1, true]);
  await buy(env, stripe, kid, 7000);
  await later(22, async () => {
    await me(env, ref);
    eq((await me(env, ref)).balances.available, 0, '$70 cleared is not $100');
    await buy(env, stripe, kid, 2000);
  });
  await later(44, async () => { await me(env, ref); eq((await me(env, ref)).balances.available, 0, '$90 is not $100'); });
  await later(45, async () => { await buy(env, stripe, kid, 1000); await me(env, ref); eq((await me(env, ref)).balances.available, 0, 'reached, but the last purchase is still clearing'); });
  await later(67, async () => {
    await me(env, ref);
    const m = await me(env, ref);
    eq([m.balances.available, m.balances.bonus, m.balances.giftable], [1000 * CENT, 1000 * CENT, 0], 'paid in promo credit: spendable, not giftable');
    eq(sysBalance(env, 'sys:bounty'), -1000 * CENT);
    await buy(env, stripe, kid, 5000);
  });
  await later(100, async () => {
    await me(env, ref);
    eq((await me(env, ref)).balances.available, 1000 * CENT, 'once per referred person, whatever they buy later');
    eq(env.DB.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'bounty'")[0].n, 1);
  });
  await later(160, async () => {
    const m = await me(env, ref);
    eq([m.balances.available, sysBalance(env, 'sys:bounty')], [0, 0], 'unused reward credit expires after 90 days');
  });
  await clean(env);
});

test('bounty: a chargeback on a purchase it stood on takes back what is left; the reward is never paid upward', async () => {
  const { env, world, stripe } = setup();
  const top = await user(env, world, 'top');
  age(env, 40);
  const mid = await user(env, world, 'mid', { query: `?ref=${top.code}` });
  age(env, 5, mid.id);
  const leaf = await user(env, world, 'leaf', { query: `?ref=${mid.code}` });
  await buy(env, stripe, mid, 2000);
  const s = await buy(env, stripe, leaf, 10000);
  await later(22, async () => {
    await me(env, mid); await me(env, top);
    eq([(await me(env, mid)).balances.bonus, (await me(env, top)).balances.bonus], [1000 * CENT, 0], 'one level: the person who invited the inviter gets nothing');
    const h = await L.placeHold(env.DB, { userId: mid.id, amount: 300 * CENT, idem: 'mid-spend', now: nowSec() });
    await L.captureHold(env.DB, { holdId: h.holdId, actual: 300 * CENT, now: nowSec() });
    await hook(env, 'charge.dispute.created', { id: 'dp_leaf', payment_intent: s.payment_intent, status: 'needs_response' });
    const m = await me(env, mid);
    eq([m.balances.bonus, m.balances.available, m.balances.debt], [0, 2000 * CENT, 0], 'promo credit is spent first, so 700 of the reward was left and is taken; the referrer keeps what they bought and owes nothing');
  });
  await clean(env);
});

const out = await runAll('launch');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
