// Sign-In with Ethereum through the real routes, with a throwaway test wallet.

import { ALL_PROVIDERS, baseEnv, test, runAll, eq, ok, fakeFetch } from './fakes.mjs';
import { Jar, getJson, postJson } from './harness.mjs';
import { signPersonal, walletFromKey } from './wallet.mjs';
import { parseMessage, STATEMENT } from '../../functions/_lib/siwe.js';
import { bytesToHex } from '../../functions/_lib/util.js';
import { keccak256, personalHash } from '../../functions/_lib/eth.js';

const W = walletFromKey(0xa11ce5a11ce5a11ce5a11ce5a11ce5a11ce5a11ce5a11ce5a11ce5a11ce5a11cen);
const MALLORY = walletFromKey(0xbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbn);

async function begin(env, jar, wallet = W, extra = {}) {
  const r = await postJson(env, '/auth/siwe/nonce', { address: wallet.address, chainId: 1, ...extra }, { jar });
  return r;
}
const verify = (env, jar, message, signature) => postJson(env, '/auth/siwe/verify', { message, signature }, { jar });
const code = (r) => (r.body && r.body.error ? r.body.error.code : null);
async function withClock(offsetMs, fn) {
  const real = Date.now;
  Date.now = () => real() + offsetMs;
  try { return await fn(); } finally { Date.now = real; }
}

test('the issued message follows ERC-4361 and says plainly what signing does', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const r = await begin(env, jar);
  eq(r.status, 200);
  const f = parseMessage(r.body.message);
  ok(f, 'parses');
  eq([f.domain, f.uri, f.version, f.chainId, f.address], ['site.test', 'https://site.test', '1', 1, W.address]);
  eq(f.statement, STATEMENT);
  ok(/not a transaction/.test(f.statement) && /approves no spending/.test(f.statement));
  ok(f.nonce.length >= 16 && /^[A-Za-z0-9]+$/.test(f.nonce));
  ok(f.expirationTime - f.issuedAt === 300_000, 'five minute life');
  eq(r.body.message.split('\n')[0], 'site.test wants you to sign in with your Ethereum account:');
  ok(!r.body.message.endsWith('\n'));
  eq(env.DB.q('SELECT COUNT(*) AS n FROM auth_tx WHERE key_hash = ? OR nonce IS NULL', f.nonce)[0].n, 0, 'the nonce is looked up by hash');
});

test('a signed message signs the wallet in, once', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const { body } = await begin(env, jar);
  const sig = signPersonal(W, body.message);
  const v = await verify(env, jar, body.message, sig);
  eq([v.status, v.body.notice], [200, 'welcome']);
  const me = (await getJson(env, '/api/me', { jar })).body;
  ok(me.signedIn);
  eq(me.identities[0].provider, 'ethereum');
  eq(env.DB.q('SELECT subject FROM identities')[0].subject, W.address.toLowerCase());
  ok(/^0x[0-9a-fA-F]{4}…[0-9a-fA-F]{4}$/.test(me.user.name), 'the name is a shortened address');
  // the same message and signature again: the nonce is spent
  const again = await verify(env, jar, body.message, sig);
  eq([again.status, code(again)], [400, 'siwe_nonce']);
  const other = await verify(env, new Jar(), body.message, sig);
  eq(code(other), 'siwe_nonce');
});

test('wrong domain, wrong URI, wrong chain, wrong version are each refused', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const { body } = await begin(env, jar);
  const m = body.message;
  const cases = {
    siwe_domain: m.replace('site.test wants', 'evil.example wants'),
    siwe_uri: m.replace('URI: https://site.test', 'URI: https://evil.example'),
    siwe_chain: m.replace('Chain ID: 1', 'Chain ID: 5'),
    siwe_version: m.replace('Version: 1', 'Version: 2'),
  };
  for (const [want, text] of Object.entries(cases)) {
    const r = await verify(env, jar, text, signPersonal(W, text));
    eq([r.status, code(r)], [400, want]);
  }
  // an http:// scheme prefix for an https site is another origin
  const schemed = `http://${m}`;
  eq(code(await verify(env, jar, schemed, signPersonal(W, schemed))), 'siwe_domain');
  // none of those spent the nonce, and none signed anyone in
  ok(!(await getJson(env, '/api/me', { jar })).body.signedIn);
  eq((await verify(env, jar, m, signPersonal(W, m))).status, 200);
  // the nonce endpoint refuses other chains and bad addresses
  eq(code(await begin(env, new Jar(), W, { chainId: 137 })), 'siwe_chain');
  eq(code(await postJson(env, '/auth/siwe/nonce', { address: '0x123', chainId: 1 }, { jar: new Jar() })), 'siwe_address');
});

test('an expired message is refused, and so is one dated in the future', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const { body } = await begin(env, jar);
  const sig = signPersonal(W, body.message);
  const late = await withClock(301_000, () => verify(env, jar, body.message, sig));
  eq([late.status, code(late)], [400, 'siwe_expired']);
  const jar2 = new Jar();
  const b2 = (await withClock(3_600_000, () => begin(env, jar2))).body;
  eq(code(await verify(env, jar2, b2.message, signPersonal(W, b2.message))), 'siwe_time');
  // stretching the expiry is caught twice over: too long a life, and not the issued text
  const stretched = body.message.replace(/Expiration Time: .*/, 'Expiration Time: 2099-01-01T00:00:00.000Z');
  eq(code(await verify(env, jar, stretched, signPersonal(W, stretched))), 'siwe_expired');
  const noExp = body.message.replace(/\nExpiration Time: .*/, '');
  eq(code(await verify(env, jar, noExp, signPersonal(W, noExp))), 'siwe_expired');
});

test('the message must be exactly the one issued, in the browser that asked for it', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const { body } = await begin(env, jar);
  const changed = body.message.replace(STATEMENT, 'I agree to transfer all my tokens.');
  eq(code(await verify(env, jar, changed, signPersonal(W, changed))), 'siwe_mismatch');
  eq(code(await verify(env, jar, body.message, signPersonal(W, body.message))), 'siwe_nonce', 'the failed try spent the nonce');
  const jarB = new Jar();
  const b = (await begin(env, jarB)).body;
  eq(code(await verify(env, new Jar(), b.message, signPersonal(W, b.message))), 'siwe_nonce', 'another browser cannot finish it');
  // a nonce issued for one address cannot sign in another
  const jarC = new Jar();
  const c = (await begin(env, jarC)).body;
  const swapped = c.message.replace(W.address, MALLORY.address);
  eq(code(await verify(env, jarC, swapped, signPersonal(MALLORY, swapped))), 'siwe_mismatch');
});

test('a signature from another key is refused and spends the nonce', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const { body } = await begin(env, jar);
  const r = await verify(env, jar, body.message, signPersonal(MALLORY, body.message));
  eq([r.status, code(r)], [401, 'siwe_signature']);
  eq(code(await verify(env, jar, body.message, signPersonal(W, body.message))), 'siwe_nonce');
  for (const junk of ['0x', '0x1234', 'not hex', `0x${'00'.repeat(65)}`, null]) {
    const j = new Jar(); const b = (await begin(env, j)).body;
    ok([400, 401].includes((await verify(env, j, b.message, junk)).status), `junk signature ${junk}`);
  }
  eq(env.DB.q('SELECT COUNT(*) AS n FROM users')[0].n, 0);
});

test('malformed messages never parse', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const { body } = await begin(env, jar);
  const m = body.message;
  const bads = [
    `${m}\n`, `${m}\nResources:\n- https://evil.example`, `${m}\nRequest ID: 1`, m.replace(W.address, W.address.toLowerCase()),
    m.replace('\n\nURI', '\nextra line\n\nURI'), m.replace(/Nonce: \w+/, 'Nonce: short'), m.replace(/\n/g, '\r\n'), m.replace('Version: 1\n', ''), '', 'hello',
    m.replace(STATEMENT, `${STATEMENT}\nURI: https://evil.example`),
  ];
  for (const text of bads) {
    const r = await verify(env, jar, text, signPersonal(W, String(text)));
    ok(r.status === 400 && ['siwe_format', 'siwe_address', 'siwe_uri'].includes(code(r)), `refused (${code(r)}): ${JSON.stringify(String(text).slice(-40))}`);
  }
  ok(parseMessage(`example.com wants you to sign in with your Ethereum account:\n${W.address}\n\n\nURI: https://example.com\nVersion: 1\nChain ID: 1\nNonce: 32891756aB\nIssued At: 2021-09-30T16:25:24Z`), 'a message with no statement parses (two empty lines, as the ABNF says)');
  ok(parseMessage(`https://example.com:8443 wants you to sign in with your Ethereum account:\n${W.address}\n\nHi there\n\nURI: https://example.com\nVersion: 1\nChain ID: 1\nNonce: 32891756aB\nIssued At: 2021-09-30T16:25:24Z\nExpiration Time: 2021-09-30T16:30:24.000Z\nNot Before: 2021-09-30T16:25:24Z\nRequest ID: abc\nResources:\n- ipfs://x\n- https://example.com/y`), 'every optional field parses');
});

test('smart-contract wallets: ERC-1271 through a configured RPC, off without one', async () => {
  const contract = '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed';
  const calls = [];
  let answer = '0x1626ba7e00000000000000000000000000000000000000000000000000000000';
  const rpc = fakeFetch([['https://rpc.test', ({ body }) => {
    const j = JSON.parse(body); calls.push(j);
    if (j.method === 'eth_getCode') return { jsonrpc: '2.0', id: 1, result: '0x6080' };
    return { jsonrpc: '2.0', id: 1, result: answer };
  }]]);
  const env = baseEnv({ ...ALL_PROVIDERS, ETH_RPC_1: 'https://rpc.test/', __fetch: rpc });
  const jar = new Jar();
  const b = (await begin(env, jar, { address: contract })).body;
  const sig = `0x${'ab'.repeat(100)}`;                       // not a 65-byte key signature
  eq((await verify(env, jar, b.message, sig)).status, 200);
  const callData = calls.find((x) => x.method === 'eth_call').params[0];
  eq(callData.to, contract);
  ok(callData.data.startsWith('0x1626ba7e'), 'isValidSignature(bytes32,bytes)');
  eq(callData.data.slice(10, 74), bytesToHex(personalHash(b.message)), 'the EIP-191 hash of the exact message');
  ok(calls.every((x) => ['eth_call', 'eth_getCode'].includes(x.method)), 'read-only RPC methods only');
  // the contract says no
  answer = '0xffffffff00000000000000000000000000000000000000000000000000000000';
  const j2 = new Jar(); const b2 = (await begin(env, j2, { address: contract })).body;
  eq(code(await verify(env, j2, b2.message, sig)), 'siwe_signature');
  // no RPC configured: contract wallets are simply off
  const env3 = baseEnv(ALL_PROVIDERS); const j3 = new Jar(); const b3 = (await begin(env3, j3, { address: contract })).body;
  eq(code(await verify(env3, j3, b3.message, sig)), 'siwe_signature');
  // ERC-6492 wrapper with a validator contract configured
  answer = `0x${'0'.repeat(63)}1`;
  const env4 = baseEnv({ ...ALL_PROVIDERS, ETH_RPC_1: 'https://rpc.test/', ERC6492_VALIDATOR_1: '0x7dd271fa79df3a5feb99f73bebfa4395b2e4f4be', __fetch: rpc });
  const j4 = new Jar(); const b4 = (await begin(env4, j4, { address: contract })).body;
  calls.length = 0;
  const wrapped = `0x${'11'.repeat(96)}${'6492'.repeat(16)}`;
  eq((await verify(env4, j4, b4.message, wrapped)).status, 200);
  eq(calls[0].params[0].to, '0x7dd271fa79df3a5feb99f73bebfa4395b2e4f4be');
  eq(calls[0].params[0].data.slice(2, 10), bytesToHex(keccak256('isValidSig(address,bytes32,bytes)').slice(0, 4)));
});

test('a wallet can be linked to an account, and a linked wallet signs in to it', async () => {
  const env = baseEnv(ALL_PROVIDERS); const jar = new Jar();
  const first = (await begin(env, jar)).body;
  await verify(env, jar, first.message, signPersonal(W, first.message));
  const b = await begin(env, jar, MALLORY, { intent: 'link' });
  eq(b.status, 200);
  eq((await verify(env, jar, b.body.message, signPersonal(MALLORY, b.body.message))).body.notice, 'linked');
  eq(env.DB.q('SELECT COUNT(*) AS n FROM users')[0].n, 1);
  const j2 = new Jar(); const again = (await begin(env, j2, MALLORY)).body;
  eq((await verify(env, j2, again.message, signPersonal(MALLORY, again.message))).body.notice, 'signed_in');
  eq((await begin(env, new Jar(), W, { intent: 'link' })).status, 401, 'linking needs a session');
});

const out = await runAll('siwe');
console.log(JSON.stringify(out));
process.exit(out.fail ? 1 : 0);
