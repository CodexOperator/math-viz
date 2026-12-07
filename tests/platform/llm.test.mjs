// The metered model proxy: hold, forward, capture, release. The provider is a fake.

import { BEDROCK_ENV, BEDROCK_URL, baseEnv, test, runAll, eq, ok, interleave, rng } from './fakes.mjs';
import { Jar, PROVIDER_ENV, call, getJson, postJson, providerWorld, signIn } from './harness.mjs';
import { cfg } from '../../functions/_lib/config.js';
import { costMicro, findModel, maxCostMicro, priceFactor } from '../../functions/_lib/pricing.js';
import { inputBound } from '../../functions/_lib/llm.js';
import { adjust, verifyLedger } from '../../functions/_lib/ledger.js';

const KEY = BEDROCK_ENV.BEDROCK_SECRET_ACCESS_KEY;      // made up; must never show up in an answer, a header we return, or the database
const CENT = 1_000_000;
const enc = new TextEncoder();

function sse(events) { return events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(''); }
const START = (input = 25) => ({ type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], usage: { input_tokens: input, output_tokens: 1 } } });
const DELTA = (text) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } });
const END = (output) => [{ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: output } }, { type: 'message_stop' }];

function setup(upstream, extra = {}) {
  const world = providerWorld();
  const calls = [];
  const env = baseEnv({
    ...PROVIDER_ENV, ...BEDROCK_ENV, ...extra,
    __fetch: async (u, i) => {
      if (String(u).startsWith('https://bedrock-mantle.')) { calls.push({ url: String(u), headers: new Headers(i.headers), body: JSON.parse(i.body) }); return upstream(calls.length, JSON.parse(i.body)); }
      return world.fetch(u, i);
    },
  });
  return { env, world, calls };
}
async function user(env, world, credits = 1000) {
  const jar = new Jar();
  await signIn(env, world, jar, 'google', `u-${Math.random()}`);
  const me = (await getJson(env, '/api/me', { jar })).body;
  const id = env.DB.q('SELECT id FROM users ORDER BY rowid DESC LIMIT 1')[0].id;
  if (credits) await adjust(env.DB, { userId: id, amount: credits * CENT, reason: 'test grant', admin: 't', idem: `g-${id}`, now: Math.floor(Date.now() / 1000) });
  return { jar, csrf: me.csrf, id };
}
const bal = async (env, u) => (await getJson(env, '/api/me', { jar: u.jar })).body.balances;
const ask = (env, u, body) => call(env, 'POST', '/api/llm', { jar: u.jar, csrf: u.csrf, json: body });
const BODY = { model: 'claude-haiku-5-5', max_tokens: 200, messages: [{ role: 'user', content: 'What is a residue?' }] };
const jsonAnswer = (usage) => () => new Response(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: 'A coefficient.' }], stop_reason: 'end_turn', usage }), { status: 200, headers: { 'content-type': 'application/json' } });
const openHolds = (env) => env.DB.q("SELECT COUNT(*) AS n FROM holds WHERE state = 'open'")[0].n;
const clean = async (env) => eq(await verifyLedger(env.DB), []);

test('a plain call: holds the maximum, charges the provider-reported usage, releases the rest', async () => {
  const usage = { input_tokens: 1200, output_tokens: 800 };
  const { env, world, calls } = setup(jsonAnswer(usage));
  const u = await user(env, world);
  const res = await ask(env, u, { ...BODY, system: 'Be brief.' });
  eq(res.status, 200);
  const data = await res.json();
  eq(data.content[0].text, 'A coefficient.');
  const c = cfg(env); const model = findModel(env, 'bedrock', 'claude-haiku-5-5');
  const want = costMicro(c, model, usage);
  eq(priceFactor(c), 1.21, 'regional Bedrock price (table x 1.10) plus the flat 10% markup');
  eq(want, Math.ceil((1200 * 0.10 + 800 * 0.50) / 1e6 * 100 * 1e6 * 1.21 - 1e-9), 'cost x 1.10 in micro-credits');
  eq(Number(res.headers.get('x-mv-charged-micro')), want);
  ok(Number(res.headers.get('x-mv-held-micro')) >= want, 'the hold covered the cost');
  const b = await bal(env, u);
  eq([b.available, b.held], [1000 * CENT - want, 0]);
  eq(openHolds(env), 0);
  // what went upstream: Bedrock's Messages endpoint, signed with the site's AWS identity, a pinned
  // version, a whitelisted body with the Bedrock model id, and nothing that names the user
  const up = calls[0];
  eq(up.url, BEDROCK_URL);
  ok(/^AWS4-HMAC-SHA256 Credential=AKIDTESTTESTTESTTEST\/\d{8}\/us-east-1\/bedrock-mantle\/aws4_request, SignedHeaders=anthropic-version;content-type;host;x-amz-date, Signature=[0-9a-f]{64}$/.test(up.headers.get('authorization')), up.headers.get('authorization'));
  eq(up.headers.get('x-api-key'), null, 'no API key of any kind is sent');
  ok(/^20\d\d-\d\d-\d\d$/.test(up.headers.get('anthropic-version')));
  eq(up.headers.get('cookie'), null);
  eq(Object.keys(up.body).sort(), ['max_tokens', 'messages', 'model', 'stream', 'system']);
  eq(up.body.model, 'anthropic.claude-haiku-5-5');
  eq(env.DB.q('SELECT micro, requests FROM usage_daily WHERE user_id = ?', u.id)[0], { micro: want, requests: 1 });
  await clean(env);
});

test('streaming: bytes pass through untouched and a billing event closes the stream', async () => {
  const text = sse([START(40), DELTA('The residue '), DELTA('is 2πi.'), ...END(60)]);
  const { env, world } = setup(() => new Response(text, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
  const u = await user(env, world);
  const res = await ask(env, u, { ...BODY, stream: true });
  eq([res.status, res.headers.get('content-type')], [200, 'text/event-stream; charset=utf-8']);
  const got = await res.text();
  ok(got.startsWith(text), 'the provider stream is forwarded byte for byte');
  const tail = got.slice(text.length);
  ok(tail.startsWith('event: mv_billing\ndata: '));
  const bill = JSON.parse(tail.split('data: ')[1]);
  const want = costMicro(cfg(env), findModel(env, 'bedrock', 'claude-haiku-5-5'), { input_tokens: 40, output_tokens: 60 });
  eq([bill.charged, bill.estimated], [want, false]);
  eq((await bal(env, u)).available, 1000 * CENT - want);
  eq(openHolds(env), 0);
  await clean(env);
});

test('upstream fails before answering: the whole hold is released and nothing is charged', async () => {
  for (const [status, want, code] of [[500, 502, 'upstream_error'], [529, 503, 'upstream_busy'], [429, 503, 'upstream_busy'], [401, 502, 'upstream_error'], [400, 400, 'upstream_rejected']]) {
    const { env, world } = setup(() => new Response(JSON.stringify({ type: 'error', error: { type: 'x', message: `bad thing ${KEY}` } }), { status }));
    const u = await user(env, world);
    const res = await ask(env, u, BODY);
    const body = await res.text();
    eq([res.status, JSON.parse(body).error.code], [want, code], `upstream ${status}`);
    if (status !== 400) ok(!body.includes('SECRET'), 'upstream error text is not echoed');
    eq((await bal(env, u)).available, 1000 * CENT);
    eq(openHolds(env), 0);
    eq(env.DB.q("SELECT state FROM holds")[0].state, 'released');
    await clean(env);
  }
  const { env, world } = setup(() => { throw new Error('network down'); });
  const u = await user(env, world);
  eq((await ask(env, u, BODY)).status, 502);
  eq([(await bal(env, u)).available, openHolds(env)], [1000 * CENT, 0]);
  const { env: e2, world: w2 } = setup(() => new Response('<html>gateway</html>', { status: 200 }));
  const u2 = await user(e2, w2);
  eq((await ask(e2, u2, BODY)).status, 502, 'an answer with no usage is not charged');
  eq((await bal(e2, u2)).available, 1000 * CENT);
});

test('upstream fails mid-stream: input is charged as reported, output is estimated from what arrived', async () => {
  const first = sse([START(500), DELTA('x'.repeat(300))]);
  const { env, world } = setup(() => {
    let step = 0;
    return new Response(new ReadableStream({
      pull(ctrl) { step += 1; if (step === 1) ctrl.enqueue(enc.encode(first)); else ctrl.error(new Error('connection reset')); },
    }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  });
  const u = await user(env, world);
  const res = await ask(env, u, { ...BODY, stream: true });
  const got = await res.text();
  ok(got.includes('event: mv_error') && got.includes('upstream_interrupted'));
  const bill = JSON.parse(got.split('event: mv_billing\ndata: ')[1]);
  const want = costMicro(cfg(env), findModel(env, 'bedrock', 'claude-haiku-5-5'), { input_tokens: 500, output_tokens: 100 });
  eq([bill.charged, bill.estimated], [want, true]);
  eq((await bal(env, u)).available, 1000 * CENT - want);
  eq(openHolds(env), 0);
  // a stream that dies before the provider reports anything costs nothing
  const { env: e2, world: w2 } = setup(() => new Response(new ReadableStream({ pull(ctrl) { ctrl.error(new Error('reset')); } }), { status: 200 }));
  const u2 = await user(e2, w2);
  const r2 = await ask(e2, u2, { ...BODY, stream: true });
  await r2.text();
  eq([(await bal(e2, u2)).available, openHolds(e2)], [1000 * CENT, 0]);
  await clean(env); await clean(e2);
});

test('the reader goes away mid-stream: the hold is still settled', async () => {
  const { env, world } = setup(() => {
    let step = 0;
    return new Response(new ReadableStream({
      pull(ctrl) { step += 1; if (step === 1) ctrl.enqueue(enc.encode(sse([START(100), DELTA('abcdef')]))); },   // then silence
    }), { status: 200 });
  });
  const u = await user(env, world);
  const res = await ask(env, u, { ...BODY, stream: true });
  const reader = res.body.getReader();
  await reader.read();
  await reader.cancel();
  await Promise.all(res.waits);
  eq(openHolds(env), 0);
  const want = costMicro(cfg(env), findModel(env, 'bedrock', 'claude-haiku-5-5'), { input_tokens: 100, output_tokens: 2 });
  eq((await bal(env, u)).available, 1000 * CENT - want);
  await clean(env);
});

test('not enough credits: refused before the provider is called', async () => {
  const { env, world, calls } = setup(jsonAnswer({ input_tokens: 1, output_tokens: 1 }));
  const broke = await user(env, world, 0);
  const res = await ask(env, broke, BODY);
  const body = await res.json();
  eq([res.status, body.error.code], [402, 'insufficient_credits']);
  ok(body.error.needed > 0 && body.error.available === 0);
  eq(calls.length, 0);
  eq((await ask(env, { jar: new Jar(), csrf: 'x' }, BODY)).status, 401);
});

test('abuse guard: models, sizes, tools and fields', async () => {
  const { env, world, calls } = setup(jsonAnswer({ input_tokens: 1, output_tokens: 1 }), { LLM_MODELS: 'claude-haiku-5-5,claude-sonnet-5-5' });
  const u = await user(env, world);
  const refuse = async (body, code, status = 400) => { const r = await ask(env, u, body); const j = await r.json(); eq([r.status, j.error.code], [status, code], JSON.stringify(body).slice(0, 80)); };
  await refuse({ ...BODY, model: 'gpt-9' }, 'bad_model');
  await refuse({ ...BODY, model: 'claude-opus-5-5' }, 'bad_model');                       // priced, but not on the allowed list
  await refuse({ ...BODY, model: 'claude-fable-5-2' }, 'bad_model');                      // not served by this upstream
  await refuse({ ...BODY, model: '__proto__' }, 'bad_model');
  await refuse({ ...BODY, provider: 'openai' }, 'unknown_provider');
  await refuse({ ...BODY, max_tokens: 16001 }, 'bad_max_tokens');
  await refuse({ ...BODY, max_tokens: 0 }, 'bad_max_tokens');
  await refuse({ ...BODY, max_tokens: '100' }, 'bad_max_tokens');
  await refuse({ ...BODY, messages: [] }, 'bad_messages');
  await refuse({ ...BODY, messages: [{ role: 'root', content: 'x' }] }, 'bad_messages');
  await refuse({ ...BODY, tools: [{ type: 'web_search_20260209', name: 'web_search' }] }, 'bad_tools');
  await refuse({ ...BODY, tools: [{ type: 'code_execution_20260521', name: 'code_execution' }] }, 'bad_tools');
  await refuse({ ...BODY, tool_choice: { type: 'any' } }, 'bad_tool_choice');
  await refuse({ ...BODY, speed: 'fast' }, 'unknown_field');
  await refuse({ ...BODY, temperature: 0.2 }, 'unknown_field');
  await refuse({ ...BODY, mcp_servers: [{ type: 'url', url: 'https://x' }] }, 'unknown_field');
  await refuse({ ...BODY, metadata: { user_id: 'spoof' } }, 'unknown_field');
  await refuse({ ...BODY, thinking: { type: 'enabled', budget_tokens: 99999 } }, 'bad_thinking');
  await refuse({ ...BODY, output_config: { effort: 'high', task_budget: { type: 'tokens', total: 9e9 } } }, 'bad_output_config');
  await refuse({ ...BODY, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'url', url: 'https://x/y.png' } }] }] }, 'bad_block');
  await refuse({ ...BODY, messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'AA' } }] }] }, 'bad_block');
  await refuse({ ...BODY, messages: [{ role: 'user', content: 'x'.repeat(400_001) }] }, 'too_large', 413);
  const raw = await call(env, 'POST', '/api/llm', { jar: u.jar, csrf: u.csrf, raw: 'not json', headers: { 'content-type': 'application/json' } });
  eq(raw.status, 400);
  const form = await call(env, 'POST', '/api/llm', { jar: u.jar, csrf: u.csrf, raw: 'a=1', headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  eq(form.status, 415);
  eq(calls.length, 0, 'none of those reached the provider');
  // accepted shapes
  const good = { ...BODY, tools: [{ name: 'plot', description: 'draw', input_schema: { type: 'object', properties: {} } }], tool_choice: { type: 'auto' }, thinking: { type: 'adaptive', display: 'summarized' }, output_config: { effort: 'low' },
    messages: [{ role: 'user', content: [{ type: 'text', text: 'see' }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }] }] };
  eq((await ask(env, u, good)).status, 200);
  eq(calls[0].body.thinking, { type: 'adaptive', display: 'summarized' });
  eq((await bal(env, u)).held, 0);
});

test('no key leakage: the key appears in no response, header or database row', async () => {
  const { env, world } = setup(jsonAnswer({ input_tokens: 5, output_tokens: 5 }));
  const u = await user(env, world);
  const res = await ask(env, u, BODY);
  const dump = JSON.stringify([...res.headers]) + (await res.text()) + JSON.stringify((await getJson(env, '/api/llm/models', {})).body) + JSON.stringify((await getJson(env, '/api/me', { jar: u.jar })).body);
  ok(!dump.includes(KEY) && !dump.includes('sk-ant') && !dump.includes(BEDROCK_ENV.BEDROCK_ACCESS_KEY_ID));
  for (const t of env.DB.q("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")) {
    ok(!JSON.stringify(env.DB.q(`SELECT * FROM ${t.name}`)).includes(KEY), `table ${t.name}`);
  }
  ok((await ask(env, u, { ...BODY, provider: 'anthropic' })).status === 200 && (await ask(env, u, { ...BODY, provider: 'bedrock' })).status === 200, 'both names for the Claude family are accepted');
});

test('no upstream configured: a clear "bring your own key" answer, nothing held, and no other key is ever tried', async () => {
  const personal = 'sk-ant-PERSONAL-key-that-must-never-be-used';
  const cases = [
    { LLM_UPSTREAM: '' },                                             // nothing chosen
    { BEDROCK_SECRET_ACCESS_KEY: '' },                                // chosen, credentials missing
    { BEDROCK_REGION: 'not a region' },
    { LLM_UPSTREAM: 'anthropic' },                                    // not an upstream this site has
  ];
  for (const extra of cases) {
    const { env, world, calls } = setup(jsonAnswer({ input_tokens: 1, output_tokens: 1 }), { ...extra, ANTHROPIC_API_KEY: personal, ANTHROPIC_AUTH_TOKEN: personal });
    const seen = [];
    const inner = env.__fetch;
    env.__fetch = async (u, i) => { seen.push(String(u)); return inner(u, i); };
    const u = await user(env, world);
    seen.length = 0;
    const res = await ask(env, u, BODY);
    const j = await res.json();
    eq([res.status, j.error.code, j.error.byoKey], [503, 'byo_key_only', true], JSON.stringify(extra));
    ok(/your own API key/.test(j.error.message) && /never sent/.test(j.error.message), 'the message says what to do');
    eq([calls.length, seen.length], [0, 0], 'no provider of any kind was called');
    eq(openHolds(env), 0);
    eq((await bal(env, u)).available, 1000 * CENT, 'nothing was charged');
    const m = (await getJson(env, '/api/me', { jar: u.jar })).body;
    eq([m.llm, (await getJson(env, '/api/llm/models', {})).body.enabled], [false, false]);
    ok(m.signedIn && m.balances, 'the rest of the account service still works');
  }
});

test('limits: per-minute rate, daily user budget, site budget, parallel requests', async () => {
  const one = setup(jsonAnswer({ input_tokens: 10, output_tokens: 10 }), { LLM_PER_MINUTE: '3' });
  const u = await user(one.env, one.world);
  const codes = [];
  for (let i = 0; i < 5; i += 1) codes.push((await ask(one.env, u, BODY)).status);
  eq(codes, [200, 200, 200, 429, 429]);

  const two = setup(jsonAnswer({ input_tokens: 100000, output_tokens: 16000 }), { LLM_USER_DAY_CENTS: '2' });
  const v = await user(two.env, two.world);
  const BIG = { ...BODY, max_tokens: 16000 };
  eq((await ask(two.env, v, BIG)).status, 200);
  const blocked = await ask(two.env, v, BIG);
  eq([blocked.status, (await blocked.json()).error.code], [429, 'daily_limit']);

  const three = setup(jsonAnswer({ input_tokens: 100000, output_tokens: 16000 }), { LLM_GLOBAL_DAY_CENTS: '2' });
  const a = await user(three.env, three.world); const b = await user(three.env, three.world);
  eq((await ask(three.env, a, BIG)).status, 200);
  const site = await ask(three.env, b, BIG);
  eq([site.status, (await site.json()).error.code], [503, 'site_budget']);

  // more streams at once than allowed: the extra ones are refused, none overspends
  const hang = setup(() => new Response(new ReadableStream({ pull() {} }), { status: 200 }), { LLM_MAX_OPEN_HOLDS: '2' });
  const w = await user(hang.env, hang.world);
  const rs = [];
  for (let i = 0; i < 4; i += 1) rs.push(await ask(hang.env, w, { ...BODY, stream: true }));
  eq(rs.map((r) => r.status), [200, 200, 429, 429]);
  eq(openHolds(hang.env), 2);
  for (const r of rs.slice(0, 2)) { await r.body.cancel(); await Promise.all(r.waits); }
  eq([openHolds(hang.env), (await bal(hang.env, w)).available], [0, 1000 * CENT]);
});

test('parallel calls on a small balance never overspend it', async () => {
  for (let seed = 1; seed <= 8; seed += 1) {
    const usage = { input_tokens: 3000, output_tokens: 200 };
    const { env, world } = setup(jsonAnswer(usage), { LLM_MAX_OPEN_HOLDS: '50', LLM_PER_MINUTE: '100' });
    const c = cfg(env); const model = findModel(env, 'bedrock', 'claude-sonnet-5-5');
    const body = { ...BODY, model: 'claude-sonnet-5-5', max_tokens: 2000 };
    const holdSize = maxCostMicro(c, model, inputBound(enc.encode(JSON.stringify(body)).length, 0), 2000);
    const u = await user(env, world, 0);
    await adjust(env.DB, { userId: u.id, amount: holdSize * 3 + 5, reason: 'three holds fit', admin: 't', idem: `s${seed}`, now: Math.floor(Date.now() / 1000) });
    const res = await interleave(env.DB, rng(seed), Array.from({ length: 9 }, () => () => ask(env, u, body)));
    const statuses = res.map((r) => r.value.status).sort();
    ok(statuses.every((s) => s === 200 || s === 402), `statuses ${statuses}`);
    const okCount = statuses.filter((s) => s === 200).length;
    ok(okCount >= 3, 'at least the three that fit ran');
    const b = await bal(env, u);
    eq(b.available, holdSize * 3 + 5 - okCount * costMicro(c, model, usage));
    ok(b.available >= 0 && b.held === 0 && b.debt === 0);
    await clean(env);
  }
});

test('pricing: tiers, cache tokens, markup, and the maximum really is a maximum', async () => {
  const c = cfg({});
  const haiku = findModel({}, 'bedrock', 'claude-haiku-5-5'); const sonnet = findModel({}, 'bedrock', 'claude-sonnet-5-5');
  const micro = (usd) => Math.ceil(usd * 100 * 1e6 * 1.21 - 1e-9);
  eq(costMicro(c, sonnet, { input_tokens: 1_000_000, output_tokens: 0 }), micro(2));
  eq(costMicro(c, sonnet, { input_tokens: 0, output_tokens: 1_000_000 }), micro(10));
  eq(costMicro(c, sonnet, { input_tokens: 0, cache_read_input_tokens: 1_000_000 }), micro(0.10));
  eq(costMicro(c, sonnet, { cache_creation_input_tokens: 1_000_000, cache_creation: { ephemeral_5m_input_tokens: 1_000_000, ephemeral_1h_input_tokens: 0 } }), micro(2.5));
  eq(costMicro(c, sonnet, { cache_creation_input_tokens: 1_000_000 }), micro(4), 'an unlabelled cache write is charged at the dearer rate');
  eq(costMicro(c, haiku, { input_tokens: 100_000, output_tokens: 1000 }), micro((100_000 * 0.10 + 1000 * 0.50) / 1e6));
  eq(costMicro(c, haiku, { input_tokens: 100_001, output_tokens: 1000 }), micro((100_001 * 0.50 + 1000 * 2.50) / 1e6), 'over 100k input moves the whole call to the higher tier');
  eq(costMicro(c, sonnet, { input_tokens: 1, output_tokens: 0 }), 242, 'rounding is up, to whole micro-credits');
  eq(costMicro(c, sonnet, {}), 0);
  eq(costMicro(c, sonnet, { input_tokens: -5, output_tokens: NaN }), 0);
  eq(costMicro({ ...c, llmMarkupBps: 10000, upstreamPriceBps: 10000 }, sonnet, { input_tokens: 1_000_000 }), 200 * CENT, 'no markup, global price: $2 is 200 credits');
  eq(costMicro({ ...c, upstreamPriceBps: 10000 }, sonnet, { input_tokens: 1_000_000 }), 220 * CENT, 'global price: cost plus exactly 10%');
  eq(cfg({}).llmMarkupBps, 11000, 'the default markup is a flat 10%');
  eq(findModel({}, 'bedrock', 'constructor'), null);
  eq(findModel({ PRICES_JSON: JSON.stringify({ bedrock: { models: { 'm-x': { input: 1, output: 1, cacheRead: 1, cacheWrite5m: 1, cacheWrite1h: 1 } } } }) }, 'anthropic', 'm-x').input, 1);
  const rand = rng(42);
  for (const model of [haiku, sonnet, findModel({}, 'bedrock', 'claude-opus-5-5')]) {
    for (let i = 0; i < 300; i += 1) {
      const bound = Math.floor(rand() * 300_000) + 1; const maxOut = Math.floor(rand() * 16000) + 1;
      const total = Math.floor(rand() * bound); const read = Math.floor(rand() * total); const write = Math.floor(rand() * (total - read));
      const w1 = Math.floor(rand() * write);
      const usage = { input_tokens: total - read - write, cache_read_input_tokens: read, cache_creation_input_tokens: write, cache_creation: { ephemeral_5m_input_tokens: write - w1, ephemeral_1h_input_tokens: w1 }, output_tokens: Math.floor(rand() * maxOut) };
      ok(costMicro(c, model, usage) <= maxCostMicro(c, model, bound, maxOut), `${model.id}: cost within the hold`);
    }
  }
});

test('the models list shows prices in credits with the markup applied', async () => {
  const { env } = setup(jsonAnswer({}));
  const list = (await getJson(env, '/api/llm/models', {})).body;
  eq(list.models.map((m) => m.model), ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5']);
  eq([list.enabled, list.markupBps, list.pricesFrom.url.startsWith('https://aws.amazon.com/')], [true, 11000, true]);
  const s = list.models.find((m) => m.model === 'claude-sonnet-5-5');
  eq([s.creditsPerMTokIn, s.creditsPerMTokOut], [242, 1210]);
});

const out = await runAll('llm');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
