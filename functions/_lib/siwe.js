// Sign-In with Ethereum (ERC-4361).
//
// What the wallet is asked for: ONE plain-text message signature (personal_sign). Never a
// transaction, never a token approval, never typed data, never a network switch. No key touches
// the site. The server writes the message, so every field is known in advance:
//   - the nonce is made here, kept hashed with a 5 minute life, tied to the browser by a cookie,
//     and deleted on first use whether or not the signature turns out valid;
//   - the message that comes back must be byte-for-byte the message that was issued;
//   - domain, URI, version, chain id, issued-at and expiry are also parsed and checked on their own,
//     so a message built for another site, chain or time is refused with a clear reason.

import { cfg, siteOrigin } from './config.js';
import { HttpError, clientIp } from './http.js';
import { ageBlocked } from './age.js';
import { limit, requireTurnstile } from './guardrails.js';
import { openAttempt, resolveIntent, takeAttempt } from './oauth.js';
import { completeLogin } from './users.js';
import { isAddress, toChecksum, verifyWalletSignature } from './eth.js';
import { keyedHash, randomAlnum } from './util.js';

const fx = (env) => env.__fetch || fetch;

export const STATEMENT = 'Sign in to One Point, Two Addresses. This only proves you hold this address. It is not a transaction, costs no gas and approves no spending.';

function siteParts(env, request) {
  const origin = siteOrigin(env, request);
  const u = new URL(origin);
  return { origin, host: u.host, prefix: u.protocol === 'https:' ? u.host : `${u.protocol}//${u.host}` };
}

export function buildMessage({ prefix, address, uri, chainId, nonce, issuedAt, expirationTime }) {
  return `${prefix} wants you to sign in with your Ethereum account:\n${address}\n\n${STATEMENT}\n\nURI: ${uri}\nVersion: 1\nChain ID: ${chainId}\nNonce: ${nonce}\nIssued At: ${issuedAt}\nExpiration Time: ${expirationTime}`;
}

const ISO = '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:\\d{2})';
const MESSAGE_RE = new RegExp(
  '^(?:(?<scheme>[a-zA-Z][a-zA-Z0-9+.-]*)://)?(?<domain>[^\\s/?#]+) wants you to sign in with your Ethereum account:\\n'
  + '(?<address>0x[0-9a-fA-F]{40})\\n\\n'
  + '(?:(?<statement>[^\\n]+)\\n)?\\n'
  + 'URI: (?<uri>[^\\s]+)\\n'
  + 'Version: (?<version>[^\\n]+)\\n'
  + 'Chain ID: (?<chainId>\\d{1,20})\\n'
  + 'Nonce: (?<nonce>[a-zA-Z0-9]{8,64})\\n'
  + `Issued At: (?<issuedAt>${ISO})`
  + `(?:\\nExpiration Time: (?<expirationTime>${ISO}))?`
  + `(?:\\nNot Before: (?<notBefore>${ISO}))?`
  + '(?:\\nRequest ID: (?<requestId>[^\\n]*))?'
  + '(?:\\nResources:(?<resources>(?:\\n- [^\\s]+)*))?$',
);

// Strict ERC-4361 parse. Returns the fields or null. No trailing newline, no extra lines.
export function parseMessage(text) {
  if (typeof text !== 'string' || text.length > 2000 || /\r/.test(text)) return null;
  const m = MESSAGE_RE.exec(text);
  if (!m) return null;
  const g = m.groups;
  const t = (s) => (s ? Date.parse(s) : null);
  const issued = t(g.issuedAt); const exp = t(g.expirationTime); const nbf = t(g.notBefore);
  if (Number.isNaN(issued) || Number.isNaN(exp) || Number.isNaN(nbf)) return null;
  return {
    scheme: g.scheme || null, domain: g.domain, address: g.address, statement: g.statement || null, uri: g.uri, version: g.version,
    chainId: Number(g.chainId), nonce: g.nonce, issuedAt: issued, expirationTime: exp, notBefore: nbf,
    requestId: g.requestId == null ? null : g.requestId, resources: g.resources ? g.resources.split('\n- ').slice(1) : [],
  };
}

// The checks that do not need the database. Throws HttpError with a specific code.
export function checkMessage(env, request, fields, nowMs) {
  const c = cfg(env);
  const site = siteParts(env, request);
  const bad = (code, message) => new HttpError(400, code, message);
  if (!fields) throw bad('siwe_format', 'That is not a valid sign-in message.');
  if (fields.domain !== site.host) throw bad('siwe_domain', 'That message was written for another site.');
  const scheme = new URL(site.origin).protocol.replace(':', '');
  if ((fields.scheme || 'https') !== scheme) throw bad('siwe_domain', 'That message was written for another site.');
  if (fields.uri !== site.origin) throw bad('siwe_uri', 'That message was written for another address.');
  if (fields.version !== '1') throw bad('siwe_version', 'Unknown sign-in message version.');
  if (!c.siweChainIds.includes(fields.chainId)) throw bad('siwe_chain', 'That network is not accepted here.');
  if (fields.address !== toChecksum(fields.address)) throw bad('siwe_address', 'The address is not in checksum form.');
  if (fields.expirationTime == null) throw bad('siwe_expired', 'The message has no expiry.');
  if (nowMs >= fields.expirationTime) throw bad('siwe_expired', 'That sign-in message has expired. Start again.');
  if (fields.expirationTime - fields.issuedAt > (c.siweTtlSec + 60) * 1000) throw bad('siwe_expired', 'That sign-in message lives too long.');
  if (fields.issuedAt > nowMs + 60_000) throw bad('siwe_time', 'That sign-in message is dated in the future.');
  if (fields.notBefore != null && nowMs < fields.notBefore) throw bad('siwe_time', 'That sign-in message is not valid yet.');
  if (fields.requestId != null || fields.resources.length) throw bad('siwe_format', 'Unexpected fields in the sign-in message.');
}

// POST /auth/siwe/nonce  { address, chainId, intent?, ref?, turnstile? }  ->  { message }
export async function issueNonce(context, body) {
  if (cfg(context.env).ageGate && ageBlocked(context.request)) throw new HttpError(403, 'age_blocked', 'Accounts are for adults.');
  const { request, env } = context;
  const c = cfg(env);
  const now = Math.floor(Date.now() / 1000);
  await limit(env, `signin:${await keyedHash(env, 'ip', clientIp(request))}`, c.signinPerIp10m, 600, now);
  await requireTurnstile(env, request, body.turnstile, fx(env));
  if (!isAddress(body.address)) throw new HttpError(400, 'siwe_address', 'That is not an Ethereum address.');
  const chainId = Number(body.chainId);
  if (!c.siweChainIds.includes(chainId)) throw new HttpError(400, 'siwe_chain', 'That network is not accepted here.', { chains: c.siweChainIds });
  const url = new URL(request.url);
  if (body.intent) url.searchParams.set('intent', String(body.intent));
  if (body.ref) url.searchParams.set('ref', String(body.ref));
  const { intent, userId, refCode } = await resolveIntent(env, request, url, now);
  const site = siteParts(env, request);
  const nonce = randomAlnum(24);
  const message = buildMessage({
    prefix: site.prefix, address: toChecksum(body.address), uri: site.origin, chainId, nonce,
    issuedAt: new Date(now * 1000).toISOString(), expirationTime: new Date((now + c.siweTtlSec) * 1000).toISOString(),
  });
  // The nonce store is its own namespace ('siwe:' prefix) and its own kind, apart from OAuth states.
  const cookie = await openAttempt(env, { kind: 'siwe', key: nonce, provider: 'ethereum', nonce, intent, userId, refCode, data: message }, now);
  return { message, cookie };
}

// POST /auth/siwe/verify  { message, signature }
export async function verifySiwe(context, body) {
  const { request, env } = context;
  const nowMs = Date.now();
  const now = Math.floor(nowMs / 1000);
  await limit(env, `siwev:${await keyedHash(env, 'ip', clientIp(request))}`, cfg(env).signinPerIp10m, 600, now);
  const fields = parseMessage(body.message);
  checkMessage(env, request, fields, nowMs);
  const tx = await takeAttempt(env, request, 'siwe', fields.nonce, now);       // single use, even if what follows fails
  if (!tx) throw new HttpError(400, 'siwe_nonce', 'That sign-in message was already used or has expired. Start again.');
  if (tx.data !== body.message) throw new HttpError(400, 'siwe_mismatch', 'That is not the message this site issued.');
  const res = await verifyWalletSignature({ address: fields.address, message: body.message, signature: body.signature, chainId: fields.chainId, env, fetchFn: fx(env) });
  if (!res.ok) throw new HttpError(401, 'siwe_signature', res.how === 'contract_wallets_off' ? 'Smart-contract wallets are not enabled on this site yet.' : 'The signature does not match that address.');
  const addr = fields.address.toLowerCase();
  const done = await completeLogin(env, request, { provider: 'ethereum', subject: addr, display: `${fields.address.slice(0, 6)}…${fields.address.slice(-4)}` }, tx, now);
  return done;
}
