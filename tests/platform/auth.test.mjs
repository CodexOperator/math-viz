// OAuth sign-in, sessions, CSRF, linking, deletion: through the real route files with fake providers.

import { BEDROCK_ENV, baseEnv, test, runAll, eq, ok, fakeFetch } from './fakes.mjs';
import { Jar, ORIGIN, PROVIDER_ENV, call, getJson, postJson, providerWorld, signIn, wrongKey } from './harness.mjs';

function setup(extra = {}) {
  const world = providerWorld();
  const env = baseEnv({ ...PROVIDER_ENV, __fetch: world.fetch, ...extra });
  return { env, world };
}
const landed = (res) => new URL(res.headers.get('location'), ORIGIN).searchParams.get('account');
const me = async (env, jar) => (await getJson(env, '/api/me', { jar })).body;

test('Google: the authorize request carries state, nonce and an S256 challenge, and asks for no email', async () => {
  const { env } = setup();
  const jar = new Jar();
  const res = await call(env, 'GET', '/auth/google/start', { jar });
  eq(res.status, 302);
  const u = new URL(res.headers.get('location'));
  eq(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  eq(u.searchParams.get('response_type'), 'code');
  eq(u.searchParams.get('redirect_uri'), `${ORIGIN}/auth/google/callback`);
  eq(u.searchParams.get('code_challenge_method'), 'S256');
  ok(u.searchParams.get('code_challenge').length >= 43 && u.searchParams.get('state').length >= 40 && u.searchParams.get('nonce').length >= 20);
  eq(u.searchParams.get('scope'), 'openid profile');
  ok(jar.get('__Host-mv_bind'), 'the attempt is bound to this browser');
  // nothing secret is in the redirect, and the state is stored only as a hash
  ok(!res.headers.get('location').includes('secret'));
  eq(env.DB.q('SELECT COUNT(*) AS n FROM auth_tx WHERE key_hash = ?', u.searchParams.get('state'))[0].n, 0);
});

test('every provider signs in and stores only the subject id and a name', async () => {
  const { env, world } = setup();
  const subs = { google: 'g-1001', github: '583231', x: '2244994945', facebook: 'fb-777', instagram: '178414' };
  for (const [provider, sub] of Object.entries(subs)) {
    const jar = new Jar();
    const res = await signIn(env, world, jar, provider, sub);
    eq([res.status, landed(res)], [302, 'welcome'], provider);
    const m = await me(env, jar);
    ok(m.signedIn && m.csrf && m.user.code, `${provider} session`);
    eq(m.identities.map((i) => i.provider), [provider]);
  }
  eq(env.DB.q('SELECT provider, subject FROM identities ORDER BY provider').map((r) => `${r.provider}:${r.subject}`),
    ['facebook:fb-777', 'github:583231', 'google:g-1001', 'instagram:178414', 'x:2244994945']);
  eq(env.DB.q('SELECT COUNT(*) AS n FROM users')[0].n, 5);
  const cols = env.DB.q("SELECT name FROM pragma_table_info('users')").map((r) => r.name);
  ok(!cols.some((n) => /mail|token|secret|password/.test(n)), 'no email or token columns exist');
  const xCall = world.calls.find((cc) => cc.provider === 'x');
  ok(/^Basic /.test(xCall.auth) && !xCall.params.client_secret, 'X uses HTTP Basic client auth');
  ok(world.calls.find((cc) => cc.provider === 'google').params.code_verifier.length >= 43, 'the verifier is sent on the token call');
  ok(!world.calls.find((cc) => cc.provider === 'instagram').params.code_verifier, 'Instagram has no PKCE, so none is sent');
});

test('a tampered, replayed or foreign state is refused', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  const start = await call(env, 'GET', '/auth/google/start', { jar });
  const { url } = world.approve(start.headers.get('location'), { sub: 'g-1', provider: 'google' });
  const bad = url.replace(/state=[^&]{6}/, 'state=AAAAAA');
  eq(landed(await call(env, 'GET', bad, { jar })), 'failed');
  ok(!(await me(env, jar)).signedIn);
  eq(landed(await call(env, 'GET', url, { jar })), 'welcome');
  const again = new Jar(); again.c = new Map(jar.c);
  eq(landed(await call(env, 'GET', url, { jar: again })), 'failed', 'a state works once');
  // a state issued for Google is no use at the GitHub callback (mix-up defence)
  const s2 = await call(env, 'GET', '/auth/google/start', { jar });
  const a2 = world.approve(s2.headers.get('location'), { sub: 'g-1', provider: 'google' });
  eq(landed(await call(env, 'GET', a2.url.replace('/auth/google/', '/auth/github/'), { jar })), 'failed');
});

test('login CSRF: a callback in a browser that did not start the attempt is refused', async () => {
  const { env, world } = setup();
  const attacker = new Jar(); const victim = new Jar();
  const start = await call(env, 'GET', '/auth/google/start', { jar: attacker });
  const { url } = world.approve(start.headers.get('location'), { sub: 'attacker', provider: 'google' });
  eq(landed(await call(env, 'GET', url, { jar: victim })), 'failed');
  ok(!(await me(env, victim)).signedIn, 'the victim is not signed in as the attacker');
});

test('PKCE: a code stolen from one attempt cannot be redeemed through another', async () => {
  const { env, world } = setup();
  const victim = new Jar(); const attacker = new Jar();
  const vs = await call(env, 'GET', '/auth/github/start', { jar: victim });
  const stolen = world.approve(vs.headers.get('location'), { sub: '42', provider: 'github' });
  const as = await call(env, 'GET', '/auth/github/start', { jar: attacker });
  const state = new URL(as.headers.get('location')).searchParams.get('state');
  const res = await call(env, 'GET', `/auth/github/callback?code=${stolen.code}&state=${state}`, { jar: attacker });
  eq(landed(res), 'failed');
  ok(!(await me(env, attacker)).signedIn);
});

test('ID token checks: nonce, audience, issuer, expiry, signature and algorithm', async () => {
  const cases = {
    nonce: { idToken: (c) => ({ ...c, nonce: 'not-the-nonce' }) },
    'missing nonce': { idToken: (c) => { const d = { ...c }; delete d.nonce; return d; } },
    audience: { idToken: (c) => ({ ...c, aud: 'someone-else' }) },
    issuer: { idToken: (c) => ({ ...c, iss: 'https://evil.example' }) },
    expired: { idToken: (c) => ({ ...c, exp: Math.floor(Date.now() / 1000) - 3600 }) },
    'authorized party': { idToken: (c) => ({ ...c, azp: 'another-client' }) },
    'no subject': { idToken: (c) => ({ ...c, sub: '' }) },
    signature: { signWith: wrongKey },
    'alg none': { alg: 'none' },
  };
  for (const [name, tamper] of Object.entries(cases)) {
    const { env, world } = setup();
    world.tamper = tamper;
    const jar = new Jar();
    const res = await signIn(env, world, jar, 'google', 'g-9');
    eq(landed(res), 'failed', name);
    ok(!(await me(env, jar)).signedIn, name);
    eq(env.DB.q('SELECT COUNT(*) AS n FROM users')[0].n, 0, name);
  }
});

test('cancel, unknown provider, and the return address cannot leave the site', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  const start = await call(env, 'GET', '/auth/google/start?return=//evil.example/x', { jar });
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const cancelled = await call(env, 'GET', `/auth/google/callback?error=access_denied&state=${state}`, { jar });
  eq(landed(cancelled), 'cancelled');
  ok(cancelled.headers.get('location').startsWith('/?'), 'lands on the site root');
  for (const ret of ['https://evil.example', '/auth/logout', '/api/me', '/\\evil', '/ok#t1/flow']) {
    const res = await signIn(env, world, new Jar(), 'google', 'g-2', { query: `?return=${encodeURIComponent(ret)}` });
    const loc = res.headers.get('location');
    ok(loc.startsWith('/') && !loc.startsWith('//') && !loc.startsWith('/auth') && !loc.startsWith('/api'), `safe landing for ${ret}: ${loc}`);
    if (ret === '/ok#t1/flow') eq(loc, '/ok?account=signed_in#t1/flow');
  }
  eq((await call(env, 'GET', '/auth/myspace/start', { jar })).status, 404);
  const { env: bare } = setup({ GITHUB_CLIENT_ID: '' });
  eq((await call(bare, 'GET', '/auth/github/start', { jar: new Jar() })).status, 404);
});

test('two providers with the same name are two accounts: nothing merges by itself', async () => {
  const { env, world } = setup();
  await signIn(env, world, new Jar(), 'google', 'g-5', { name: 'Ada Lovelace' });
  await signIn(env, world, new Jar(), 'github', '5', { name: 'Ada Lovelace' });
  eq(env.DB.q('SELECT COUNT(*) AS n FROM users')[0].n, 2);
});

test('signing in again rotates the session id; the old id stops working', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  await signIn(env, world, jar, 'google', 'g-1');
  const first = jar.get('__Host-mv_sid');
  ok(first && first.length >= 40);
  eq(env.DB.q('SELECT COUNT(*) AS n FROM sessions WHERE id_hash = ?', first)[0].n, 0, 'the id itself is not stored');
  const old = new Jar(); old.c.set('__Host-mv_sid', first);
  await signIn(env, world, jar, 'google', 'g-1');
  const second = jar.get('__Host-mv_sid');
  ok(second !== first, 'a new id after sign-in');
  ok(!(await me(env, old)).signedIn, 'the previous id is dead');
  ok((await me(env, jar)).signedIn);
  eq(env.DB.q('SELECT COUNT(*) AS n FROM sessions')[0].n, 1);
});

test('sessions end after the idle time and after the absolute time', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  await signIn(env, world, jar, 'google', 'g-1');
  env.DB.q('UPDATE sessions SET last_seen_at = last_seen_at - ?', 15 * 86400);
  ok(!(await me(env, jar)).signedIn, 'idle for 15 days');
  eq(env.DB.q('SELECT COUNT(*) AS n FROM sessions')[0].n, 0, 'the row is removed');
  await signIn(env, world, jar, 'google', 'g-1');
  env.DB.q('UPDATE sessions SET expires_at = ?', Math.floor(Date.now() / 1000) - 1);
  ok(!(await me(env, jar)).signedIn, 'past the absolute end');
  // a garbage cookie is simply signed out
  const junk = new Jar(); junk.c.set('__Host-mv_sid', 'x'.repeat(43));
  ok(!(await me(env, junk)).signedIn);
});

test('sign out here, and sign out everywhere', async () => {
  const { env, world } = setup();
  const phone = new Jar(); const laptop = new Jar();
  await signIn(env, world, phone, 'google', 'g-1');
  await signIn(env, world, laptop, 'google', 'g-1');
  eq(env.DB.q('SELECT COUNT(*) AS n FROM sessions')[0].n, 2);
  const m = await me(env, phone);
  eq((await postJson(env, '/auth/logout', {}, { jar: phone, csrf: m.csrf })).status, 200);
  ok(!(await me(env, phone)).signedIn);
  ok((await me(env, laptop)).signedIn, 'the other device stays in');
  await signIn(env, world, phone, 'google', 'g-1');
  const m2 = await me(env, phone);
  eq((await postJson(env, '/auth/logout', { everywhere: true }, { jar: phone, csrf: m2.csrf })).status, 200);
  ok(!(await me(env, laptop)).signedIn, 'every device is out');
  eq(env.DB.q('SELECT COUNT(*) AS n FROM sessions')[0].n, 0);
});

test('CSRF: every state-changing route needs the same origin and the session token', async () => {
  const { env, world } = setup({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_test_1234', ...BEDROCK_ENV });
  const jar = new Jar();
  await signIn(env, world, jar, 'google', 'g-1');
  const m = await me(env, jar);
  const posts = [
    ['/auth/logout', {}], ['/api/gift', { to: 'ABCDEFGHJK', credits: 1, key: 'k12345678' }], ['/api/pay/checkout', { cents: 500 }],
    ['/api/llm', { model: 'claude-haiku-5-5', max_tokens: 5, messages: [{ role: 'user', content: 'hi' }] }],
    ['/api/account/delete', { confirm: 'DELETE' }], ['/api/account/unlink', { provider: 'google' }],
  ];
  for (const [path, body] of posts) {
    const none = await postJson(env, path, body, { jar });
    eq([none.status, none.body.error.code], [403, 'bad_csrf'], `${path} without a token`);
    const wrong = await postJson(env, path, body, { jar, csrf: 'A'.repeat(32) });
    eq([wrong.status, wrong.body.error.code], [403, 'bad_csrf'], `${path} with a wrong token`);
    const cross = await postJson(env, path, body, { jar, csrf: m.csrf, origin: 'https://evil.example' });
    eq([cross.status, cross.body.error.code], [403, 'bad_origin'], `${path} from another origin`);
    const noOrigin = await postJson(env, path, body, { jar, csrf: m.csrf, origin: null });
    eq(noOrigin.status, 403, `${path} with no Origin header`);
  }
  ok((await me(env, jar)).signedIn, 'nothing above signed the user out or deleted the account');
  const signedOut = await postJson(env, '/api/gift', { to: 'X', credits: 1, key: 'k12345678' }, { jar: new Jar(), csrf: m.csrf });
  eq(signedOut.status, 401);
  // sign-in steps that run before a session exists are still same-origin only
  eq((await postJson(env, '/auth/siwe/nonce', { address: '0x' + '1'.repeat(40), chainId: 1 }, { jar: new Jar(), origin: 'https://evil.example' })).status, 403);
  // reads carry no CORS headers, so another origin cannot read them
  const res = await call(env, 'GET', '/api/me', { jar, headers: { origin: 'https://evil.example' } });
  eq(res.headers.get('access-control-allow-origin'), null);
  eq(res.headers.get('cache-control'), 'no-store');
});

test('linking needs a fresh confirmation, never merges, and then both sign-ins reach one account', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  await signIn(env, world, jar, 'google', 'g-1');
  const before = jar.get('__Host-mv_sid');
  env.DB.q('UPDATE sessions SET reauth_at = reauth_at - 3600');
  const refused = await call(env, 'GET', '/auth/github/start?intent=link', { jar });
  eq([refused.status, (await refused.json()).error.code], [403, 'reauth_required']);
  // confirm with an identity that is NOT on the account: refused
  const wrong = await signIn(env, world, jar, 'github', '77', { query: '?intent=reauth' });
  eq(landed(wrong), 'wrong_identity');
  // confirm with the one that is: the session id rotates
  const conf = await signIn(env, world, jar, 'google', 'g-1', { query: '?intent=reauth' });
  eq(landed(conf), 'confirmed');
  ok(jar.get('__Host-mv_sid') !== before, 'confirmation rotates the session id');
  const linked = await signIn(env, world, jar, 'github', '77', { query: '?intent=link' });
  eq(landed(linked), 'linked');
  eq((await me(env, jar)).identities.map((i) => i.provider), ['google', 'github']);
  const viaGithub = new Jar();
  eq(landed(await signIn(env, world, viaGithub, 'github', '77')), 'signed_in');
  eq((await me(env, viaGithub)).user.code, (await me(env, jar)).user.code, 'same account through either sign-in');
  // an identity that already has its own account cannot be pulled in
  await signIn(env, world, new Jar(), 'x', '900');
  const clash = await signIn(env, world, jar, 'x', '900', { query: '?intent=link' });
  eq(landed(clash), 'identity_in_use');
  eq(env.DB.q('SELECT COUNT(*) AS n FROM users')[0].n, 2);
  eq(env.DB.q("SELECT COUNT(*) AS n FROM identities WHERE provider = 'x'")[0].n, 1);
  // a link attempt cannot be finished from a different account's browser
  const other = new Jar();
  await signIn(env, world, other, 'x', '900');
  const s = await call(env, 'GET', '/auth/facebook/start?intent=link', { jar });
  const ap = world.approve(s.headers.get('location'), { sub: 'fb-1', provider: 'facebook' });
  other.c.set('__Host-mv_bind', jar.get('__Host-mv_bind'));
  eq(landed(await call(env, 'GET', ap.url, { jar: other })), 'link_session');
  eq(env.DB.q("SELECT COUNT(*) AS n FROM identities WHERE provider = 'facebook'")[0].n, 0);
});

test('unlinking: needs confirmation, and the last sign-in cannot be removed', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  await signIn(env, world, jar, 'google', 'g-1');
  const m = await me(env, jar);
  eq((await postJson(env, '/api/account/unlink', { provider: 'google' }, { jar, csrf: m.csrf })).body.error.code, 'last_identity');
  await signIn(env, world, jar, 'github', '5', { query: '?intent=link' });
  const m2 = await me(env, jar);
  env.DB.q('UPDATE sessions SET reauth_at = reauth_at - 3600');
  eq((await postJson(env, '/api/account/unlink', { provider: 'google' }, { jar, csrf: m2.csrf })).body.error.code, 'reauth_required');
  env.DB.q('UPDATE sessions SET reauth_at = ?', Math.floor(Date.now() / 1000));
  eq((await postJson(env, '/api/account/unlink', { provider: 'google' }, { jar, csrf: m2.csrf })).status, 200);
  eq((await me(env, jar)).identities.map((i) => i.provider), ['github']);
});

test('export returns the account data; delete needs confirmation and leaves nothing personal', async () => {
  const { env, world } = setup();
  const jar = new Jar();
  await signIn(env, world, jar, 'google', 'g-1', { name: 'Grace Hopper', ip: '203.0.113.9' });
  const uid = env.DB.q('SELECT id FROM users')[0].id;
  const exp = await call(env, 'GET', '/api/account/export', { jar });
  eq(exp.status, 200);
  const data = await exp.json();
  eq(data.identities[0].subject, 'g-1');
  eq(data.account.display_name, 'Grace Hopper');
  ok(Array.isArray(data.history) && data.balances && Array.isArray(data.securityLog));
  ok(!JSON.stringify(data).includes('203.0.113.9'), 'the raw IP address is nowhere');
  eq((await call(env, 'GET', '/api/account/export', { jar: new Jar() })).status, 401);
  const m = await me(env, jar);
  eq((await postJson(env, '/api/account/delete', { confirm: 'yes' }, { jar, csrf: m.csrf })).body.error.code, 'confirm');
  env.DB.q('UPDATE sessions SET reauth_at = reauth_at - 3600');
  eq((await postJson(env, '/api/account/delete', { confirm: 'DELETE' }, { jar, csrf: m.csrf })).body.error.code, 'reauth_required');
  env.DB.q('UPDATE sessions SET reauth_at = ?', Math.floor(Date.now() / 1000));
  eq((await postJson(env, '/api/account/delete', { confirm: 'DELETE' }, { jar, csrf: m.csrf })).status, 200);
  ok(!(await me(env, jar)).signedIn);
  const row = env.DB.q('SELECT * FROM users WHERE id = ?', uid)[0];
  eq([row.display_name, row.signup_ip_hash, !!row.deleted_at], ['', null, true]);
  eq(env.DB.q('SELECT COUNT(*) AS n FROM identities')[0].n, 0);
  eq(env.DB.q('SELECT COUNT(*) AS n FROM sessions')[0].n, 0);
  eq(env.DB.q('SELECT COUNT(*) AS n FROM audit WHERE user_id = ?', uid)[0].n, 0);
  // the same Google account can come back, as a brand new account
  eq(landed(await signIn(env, world, jar, 'google', 'g-1')), 'welcome');
  ok(env.DB.q('SELECT id FROM users WHERE deleted_at IS NULL')[0].id !== uid);
});

test('referral codes bind only at sign-up, from another network, to an older account', async () => {
  const { env, world } = setup();
  await signIn(env, world, new Jar(), 'google', 'referrer', { ip: '198.51.100.1' });
  const code = env.DB.q('SELECT code FROM users')[0].code;
  env.DB.q('UPDATE users SET created_at = created_at - 5 * 86400');
  await signIn(env, world, new Jar(), 'google', 'friend', { query: `?ref=${code}`, ip: '198.51.100.2' });
  await signIn(env, world, new Jar(), 'google', 'sock', { query: `?ref=${code}`, ip: '198.51.100.1' });       // same network as the referrer
  await signIn(env, world, new Jar(), 'google', 'nocode', { ip: '198.51.100.3' });
  await signIn(env, world, new Jar(), 'google', 'nocode', { query: `?ref=${code}`, ip: '198.51.100.3' });     // existing account, code added later
  await signIn(env, world, new Jar(), 'google', 'badcode', { query: '?ref=ZZZZZZZZZZ', ip: '198.51.100.4' });
  const refs = env.DB.q("SELECT i.subject FROM referrals r JOIN identities i ON i.user_id = r.referee_id");
  eq(refs.map((r) => r.subject), ['friend']);
  // a brand-new referrer does not count yet
  await signIn(env, world, new Jar(), 'google', 'newref', { ip: '198.51.100.5' });
  const fresh = env.DB.q("SELECT u.code FROM users u JOIN identities i ON i.user_id = u.id WHERE i.subject = 'newref'")[0].code;
  await signIn(env, world, new Jar(), 'google', 'friend2', { query: `?ref=${fresh}`, ip: '198.51.100.6' });
  eq(env.DB.q('SELECT COUNT(*) AS n FROM referrals')[0].n, 1);
});

test('sign-in starts are rate limited per network, and Turnstile is enforced when configured', async () => {
  const { env } = setup();
  let last = 0;
  for (let i = 0; i < 22; i += 1) last = (await call(env, 'GET', '/auth/google/start', { jar: new Jar(), ip: '192.0.2.1' })).status;
  eq(last, 429);
  eq((await call(env, 'GET', '/auth/google/start', { jar: new Jar(), ip: '192.0.2.2' })).status, 302, 'another network is unaffected');

  const world = providerWorld();
  const seen = [];
  const f = fakeFetch([['https://challenges.cloudflare.com/turnstile/v0/siteverify', ({ body }) => { const p = new URLSearchParams(body.toString()); seen.push(p.get('response')); return { success: p.get('response') === 'good-token' }; }]]);
  const env2 = baseEnv({ ...PROVIDER_ENV, TURNSTILE_SECRET: 'ts-secret', TURNSTILE_SITEKEY: 'ts-site', __fetch: async (u, i) => (String(u).includes('turnstile') ? f(u, i) : world.fetch(u, i)) });
  eq((await call(env2, 'GET', '/auth/google/start', { jar: new Jar() })).status, 403);
  eq((await call(env2, 'GET', '/auth/google/start?ts=bad-token', { jar: new Jar() })).status, 403);
  eq((await call(env2, 'GET', '/auth/google/start?ts=good-token', { jar: new Jar() })).status, 302);
  eq(seen, ['bad-token', 'good-token']);
  eq((await getJson(env2, '/api/me', {})).body.turnstileSitekey, 'ts-site');
});

test('without bindings the routes answer 503 and the probe says the platform is off', async () => {
  const res = await call({}, 'GET', '/api/me', {});
  eq(res.status, 503);
  const probe = await call({}, 'GET', '/js/account/probe/status.json', {});
  eq(await probe.json(), { platform: false, v: 1 });
  const { env } = setup();
  eq((await (await call(env, 'GET', '/js/account/probe/status.json', {})).json()).platform, true);
  const m = (await getJson(env, '/api/me', {})).body;
  eq([m.ok, m.platform, m.signedIn], [true, 1, false]);
  eq(m.providers.map((p) => p.id), ['google', 'github', 'x', 'facebook', 'instagram']);
  ok(m.providers.find((p) => p.id === 'instagram').professionalOnly);
});

const out = await runAll('auth');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
