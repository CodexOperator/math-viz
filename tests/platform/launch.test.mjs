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

const WHSEC = 'whsec_test_0123456789abcdef';
const CENT = 1_000_000;
const DAY = 86400;
const KEYS = {
  GOOGLE_CLIENT_ID: 'google-client', GOOGLE_CLIENT_SECRET: 'google-secret', GITHUB_CLIENT_ID: 'gh-client', GITHUB_CLIENT_SECRET: 'gh-secret',
  X_CLIENT_ID: 'x-client', X_CLIENT_SECRET: 'x-secret', FACEBOOK_APP_ID: 'fb-app', FACEBOOK_APP_SECRET: 'fb-secret', INSTAGRAM_APP_ID: 'ig-app', INSTAGRAM_APP_SECRET: 'ig-secret',
};

function setup(extra = {}) {
  const world = providerWorld();
  const stripe = { sessions: [], calls: [], n: 0 };
  const stripeFetch = fakeFetch([
    ['https://api.stripe.com/v1/checkout/sessions', ({ body }) => {
      const p = Object.fromEntries(new URLSearchParams(body));
      stripe.calls.push(p); stripe.n += 1;
      const s = { id: `cs_test_${stripe.n}`, url: `https://checkout.stripe.com/c/pay/cs_test_${stripe.n}`, params: p };
      stripe.sessions.push(s);
      return { id: s.id, url: s.url };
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
// A person: signs in with Google from their own network.
async function user(env, world, sub, { query = '', ip } = {}) {
  const jar = new Jar();
  ipn += 1;
  const addr = ip || `203.0.113.${ipn}`;
  await signIn(env, world, jar, 'google', sub, { query, ip: addr });
  const m = (await getJson(env, '/api/me', { jar })).body;
  const id = env.DB.q('SELECT user_id FROM identities WHERE subject = ?', sub)[0].user_id;
  return { jar, csrf: m.csrf, code: m.user.code, id, ip: addr };
}
const me = async (env, u) => (await getJson(env, '/api/me', { jar: u.jar })).body;
const post = (env, u, path, json) => postJson(env, path, json, { jar: u.jar, csrf: u.csrf, ip: u.ip });
async function buy(env, stripe, u, cents) {
  const r = await post(env, u, '/api/pay/checkout', { cents });
  eq(r.status, 200, `checkout of ${cents}`);
  const s = stripe.sessions[stripe.sessions.length - 1];
  const session = { id: s.id, client_reference_id: s.params.client_reference_id, mode: 'payment', currency: 'usd', amount_subtotal: cents, amount_total: cents, payment_status: 'paid', payment_intent: `pi_${s.id}`, metadata: { purchase_id: s.params.client_reference_id } };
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
test('pricing: cost plus a flat 10%, one-off packs that clear the Stripe fee, prices from one dated table', async () => {
  const c = cfg({});
  eq(c.llmMarkupBps, 11000);
  eq([c.packsCents, c.minPurchaseCents, c.clearingSec / DAY], [[1000, 2000, 5000, 10000], 1000, 30]);
  ok(PRICES_SOURCE.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(PRICES_SOURCE.read), 'the table names its source and date');
  for (const m of Object.values(PROVIDERS.bedrock.models)) ok(/^anthropic\.claude-/.test(m.bedrockId) && m.input > 0 && m.output > 0);
  // What the site keeps from a purchase of P cents: the markup share, minus Stripe's 2.9% + 30c.
  const net = (cents) => cents * (1 - 10000 / c.llmMarkupBps) - (cents * 0.029 + 30);
  for (const p of c.packsCents) ok(net(p) > 0, `a ${p}c pack must not lose money (nets ${net(p).toFixed(1)}c)`);
  ok(net(500) < 5 && net(400) < 0, 'which is why there is no $5 pack');
  const { env } = setup();
  const packs = (await getJson(env, '/api/pay/packs', {})).body;
  eq([packs.enabled, packs.packs.map((p) => p.cents), packs.custom.minCents], [true, [1000, 2000, 5000, 10000], 1000]);
});

test('payments are one-off: a Checkout Session is mode=payment and a subscription-shaped event credits nothing', async () => {
  const { env, world, stripe } = setup();
  const u = await user(env, world, 'payer');
  const r = await post(env, u, '/api/pay/checkout', { cents: 1000 });
  eq(r.status, 200);
  const sent = stripe.calls[0];
  eq(sent.mode, 'payment');
  ok(!Object.keys(sent).some((k) => /subscription|recurring|setup_future_usage|trial|billing_cycle/.test(k)), Object.keys(sent).join(','));
  eq((await post(env, u, '/api/pay/checkout', { cents: 999 })).status, 400, 'below the smallest pack');
  const s = stripe.sessions[0];
  const fake = { id: s.id, client_reference_id: s.params.client_reference_id, mode: 'subscription', currency: 'usd', amount_subtotal: 1000, payment_status: 'paid', subscription: 'sub_1', metadata: {} };
  eq((await hook(env, 'checkout.session.completed', fake)).body.result, 'not_a_payment');
  eq((await hook(env, 'customer.subscription.created', { id: 'sub_1' })).body.result, 'ignored');
  eq((await hook(env, 'invoice.paid', { id: 'in_1', subscription: 'sub_1' })).body.result, 'ignored');
  eq((await me(env, u)).balances.available, 0);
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
  eq([m.limits.gift.max, m.limits.gift.day, m.limits.gift.month, m.limits.gift.linkDays, m.limits.gift.clearingDays], [1000 * CENT, 2000 * CENT, 5000 * CENT, 7, 30]);
  eq((await getJson(env, '/api/gift', { jar: u.jar })).body.enabled, true);
  const { env: off, world: w2 } = setup({ GIFTS: '0' });
  const v = await user(off, w2, 'g-off');
  eq((await me(off, v)).features.gifts, false);
  for (const [path, body] of [['/api/gift', { to: 'ABCDEFGHJK', credits: 1, key: key() }], ['/api/gift/link', { credits: 1, key: key() }], ['/api/gift/claim', { code: 'A'.repeat(20) }]]) {
    const r = await post(off, v, path, body);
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
  await later(29, async () => eq((await send(alice, bob, 500)).body.error.code, 'not_giftable', 'day 29: still clearing'));
  // promo credits (a referral reward, a trial allowance, an admin grant) can never be gifted, however old
  const t0 = nowSec();
  await L.adjust(env.DB, { userId: promo.id, amount: 900 * CENT, reason: 'test grant', admin: 't', idem: 'grant-promo', now: t0 });
  env.DB.q("INSERT INTO lots (id, user_id, kind, amount, remaining, clears_at, status, created_at) VALUES ('lot-bounty', ?, 'bounty', 0, 0, ?, 'active', ?)", promo.id, t0, t0);
  await later(31, async () => {
    eq((await send(promo, bob, 100)).body.error.code, 'not_giftable', 'promo credits');
    eq([(await send(alice, bob, 1001)).body.error.code, (await send(alice, bob, 0.5)).body.error.code], ['too_big', 'too_small']);
    eq((await send(alice, bob, 100, { message: 'call me on 555 0100' })).body.error.code, 'unknown_field', 'no free text between users');
    eq((await send(alice, bob, 100, { note: 'call me on 555 0100' })).body.error.code, 'bad_note');
    eq((await send(alice, alice, 100)).body.error.code, 'self');
    const first = await send(alice, bob, 500, { note: 'thanks' });
    eq([first.status, first.body.sent], [200, 500 * CENT]);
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
  await later(33, async () => { eq((await send(alice, bob, 1000)).status, 200); eq((await send(alice, bob, 1000)).status, 200); });
  await later(35, async () => { eq((await send(alice, bob, 1000)).status, 200); eq((await send(alice, bob, 100)).body.error.code, 'gift_cap', 'the 30-day cap is 5000 credits'); });
  eq(env.DB.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'gift'")[0].n, 6, 'each gift is its own ledger entry');
  await clean(env);
});

test('gifts: sender must be an aged account in good standing; Turnstile guards sending when it is set', async () => {
  const { env, world, stripe } = setup();
  const young = await user(env, world, 'young'); const bob = await user(env, world, 'bob2');
  age(env, 40, bob.id);
  await buy(env, stripe, young, 2000);
  await later(31, async () => {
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

test('gift links: single use, claimable by a new account, expire or cancel back to the sender, capped', async () => {
  const { env, world, stripe } = setup();
  const dana = await user(env, world, 'dana');
  age(env, 40);
  await buy(env, stripe, dana, 5000);
  const link = (credits, extra = {}) => post(env, dana, '/api/gift/link', { credits, key: key(), ...extra });
  eq((await link(500)).body.error.code, 'not_giftable');
  await later(31, async () => {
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
    await later(8, async () => {
      eq((await post(env, frank, '/api/gift/claim', { code: codeOf(third.body.link, 'gift') })).status, 404, 'expired');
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
  const { env, world, stripe } = setup();
  const gina = await user(env, world, 'gina'); const hal = await user(env, world, 'hal'); const jon = await user(env, world, 'jon');
  age(env, 40);
  const s = await buy(env, stripe, gina, 2000);
  const sj = await buy(env, stripe, jon, 1000);
  await later(31, async () => {
    eq((await post(env, gina, '/api/gift', { to: hal.code, credits: 600, key: key() })).status, 200);
    const made = await post(env, gina, '/api/gift/link', { credits: 400, key: key() });
    const ivy = await user(env, world, 'ivy');
    eq((await post(env, ivy, '/api/gift/claim', { code: codeOf(made.body.link, 'gift') })).status, 200);
    const h = await L.placeHold(env.DB, { userId: hal.id, amount: 200 * CENT, idem: 'hal-spend', now: nowSec() });
    await L.captureHold(env.DB, { holdId: h.holdId, actual: 200 * CENT, now: nowSec() });
    // the owner refunds the whole purchase in Stripe
    await hook(env, 'charge.refunded', { id: 'ch_g', payment_intent: s.payment_intent, amount: 2000, amount_refunded: 2000 });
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
  await later(31, async () => {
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
  await hook(env, 'charge.refunded', { id: 'ch_ray', payment_intent: s.payment_intent, amount: 1000, amount_refunded: 1000 });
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
test('bounty: $10 of promo credit, once, when the referee\'s cleared purchases reach $300, and the margin on them covers it', async () => {
  const c = cfg({});
  eq([c.bountyMicro, c.bountyThresholdCents], [1000 * CENT, 30000]);
  // The reward costs the site what it costs at the provider when spent: bounty / 1.10.
  const cost = (c.bountyMicro / c.microPerCent) * (10000 / c.llmMarkupBps);
  const net = (cents) => cents * (1 - 10000 / c.llmMarkupBps) - (cents * 0.029 + 30);
  const worst = (c.bountyThresholdCents / c.minPurchaseCents) * net(c.minPurchaseCents);   // reached in the smallest packs: most Stripe fees
  ok(worst >= cost, `margin on the triggering purchases (${worst.toFixed(0)}c) covers the reward (${cost.toFixed(0)}c)`);

  const { env, world, stripe } = setup();
  const ref = await user(env, world, 'ref-b');
  age(env, 40);
  const kid = await user(env, world, 'kid-b', { query: `?ref=${ref.code}` });
  const rules = (await getJson(env, '/api/referral', { jar: ref.jar })).body.rules;
  eq([rules.rewardCredits, rules.thresholdCents, rules.levels, rules.promo], [1000, 30000, 1, true]);
  await buy(env, stripe, kid, 20000);
  await later(31, async () => {
    await me(env, ref);
    eq((await me(env, ref)).balances.available, 0, '$200 cleared is not $300');
    await buy(env, stripe, kid, 9000);
  });
  await later(62, async () => { await me(env, ref); eq((await me(env, ref)).balances.available, 0, '$290 is not $300'); });
  let last;
  await later(63, async () => { last = await buy(env, stripe, kid, 1000); await me(env, ref); eq((await me(env, ref)).balances.available, 0, 'reached, but the last purchase is still clearing'); });
  await later(94, async () => {
    await me(env, ref);
    const m = await me(env, ref);
    eq([m.balances.available, m.balances.bonus, m.balances.giftable], [1000 * CENT, 1000 * CENT, 0], 'paid in promo credit: spendable, not giftable');
    await buy(env, stripe, kid, 20000);
  });
  await later(130, async () => {
    await me(env, ref);
    eq((await me(env, ref)).balances.available, 1000 * CENT, 'once per referee, whatever they buy later');
    // one level: the referee's own referrals pay the referee, never the referrer above
    eq(env.DB.q("SELECT COUNT(*) AS n FROM journal WHERE kind = 'bounty'")[0].n, 1);
    // a chargeback on any purchase the bounty stood on takes back what is left of it
    await hook(env, 'charge.dispute.created', { id: 'dp_b', payment_intent: last.payment_intent, status: 'needs_response' });
    const after = await me(env, ref);
    eq([after.balances.available, after.balances.debt], [0, 0]);
  });
  await clean(env);
});

const out = await runAll('launch');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
