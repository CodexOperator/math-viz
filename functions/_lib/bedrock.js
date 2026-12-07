// The upstream for model calls the SITE pays for: Claude on Amazon Bedrock.
//
// Which endpoint (read from the docs on 2026-12-07, see prices.js for the links):
//   POST https://bedrock-mantle.{region}.api.aws/anthropic/v1/messages
//   - the request and response bodies are the Claude Messages API shape, streaming is plain SSE;
//   - model ids carry an `anthropic.` prefix (prices.js `bedrockId`);
//   - requests are signed with AWS Signature Version 4, service name `bedrock-mantle`;
//   - the IAM identity needs `bedrock-mantle:CreateInference` on the models it may call.
// No AWS SDK: SigV4 is a few HMACs, done here with Web Crypto.
//
// WHOSE KEY. The only credentials this file reads are the BEDROCK_* ones: an AWS identity made
// for this site, billed to the site. There is deliberately no code path to api.anthropic.com and
// no reading of a personal provider key anywhere under functions/: a personal key must never
// serve other people's requests (tools/check-platform.mjs enforces this). When Bedrock is not
// configured the proxy answers "bring your own key" and the browser-side key path still works.

const enc = new TextEncoder();
const SERVICE = 'bedrock-mantle';
export const BEDROCK_API_VERSION = '2026-10-21';

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const sha256Hex = async (data) => hex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? enc.encode(data) : data));
async function hmac(key, text) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
}

// RFC 3986 encoding as SigV4 wants it: everything but A-Z a-z 0-9 - _ . ~ is percent-encoded.
const uriEncode = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);

export function amzDate(nowMs) {
  return new Date(nowMs).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');   // 20261207T101500Z
}

// AWS Signature Version 4 for one request. Returns the headers to send (the given ones plus
// x-amz-date, x-amz-security-token when a session token is used, and authorization).
// `headers` must include `host`. Header names are lower-cased; values are trimmed.
export async function signV4({ method, url, headers, body = '', accessKeyId, secretAccessKey, sessionToken = '', region, service, nowMs }) {
  const u = new URL(url);
  const stamp = amzDate(nowMs);
  const date = stamp.slice(0, 8);
  const all = {};
  for (const [k, v] of Object.entries(headers)) all[k.toLowerCase()] = String(v).trim().replace(/\s+/g, ' ');
  all.host = all.host || u.host;
  all['x-amz-date'] = stamp;
  if (sessionToken) all['x-amz-security-token'] = sessionToken;
  const names = Object.keys(all).sort();
  const canonicalHeaders = names.map((n) => `${n}:${all[n]}\n`).join('');
  const signedHeaders = names.join(';');
  const path = u.pathname.split('/').map((seg) => uriEncode(decodeURIComponent(seg))).join('/') || '/';
  const query = [...u.searchParams.entries()].map(([k, v]) => [uriEncode(k), uriEncode(v)]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('&');
  const canonical = [method.toUpperCase(), path, query, canonicalHeaders, signedHeaders, await sha256Hex(body)].join('\n');
  const scope = `${date}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, await sha256Hex(canonical)].join('\n');
  let key = await hmac(`AWS4${secretAccessKey}`, date);
  for (const part of [region, service, 'aws4_request']) key = await hmac(key, part);
  const signature = hex(await hmac(key, toSign));
  return { ...all, authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}` };
}

const REGION_RE = /^[a-z]{2}(-[a-z]+)+-\d$/;

export function bedrockReady(env) {
  return !!env && typeof env.BEDROCK_ACCESS_KEY_ID === 'string' && env.BEDROCK_ACCESS_KEY_ID.length >= 16
    && typeof env.BEDROCK_SECRET_ACCESS_KEY === 'string' && env.BEDROCK_SECRET_ACCESS_KEY.length >= 16
    && typeof env.BEDROCK_REGION === 'string' && REGION_RE.test(env.BEDROCK_REGION);
}

// Builds the signed request for one Messages call. `body` is the whitelisted upstream body with
// the site's public model id; it is swapped for the Bedrock id here.
export async function bedrockRequest(env, model, body, nowMs = Date.now()) {
  const region = env.BEDROCK_REGION;
  const url = `https://${SERVICE}.${region}.api.aws/anthropic/v1/messages`;
  const text = JSON.stringify({ ...body, model: `${env.BEDROCK_MODEL_PREFIX || ''}${model.bedrockId || `anthropic.${model.id}`}` });
  const headers = await signV4({
    method: 'POST', url, body: text, region, service: SERVICE, nowMs,
    headers: { host: new URL(url).host, 'content-type': 'application/json', 'anthropic-version': env.BEDROCK_ANTHROPIC_VERSION || BEDROCK_API_VERSION },
    accessKeyId: env.BEDROCK_ACCESS_KEY_ID, secretAccessKey: env.BEDROCK_SECRET_ACCESS_KEY, sessionToken: env.BEDROCK_SESSION_TOKEN || '',
  });
  delete headers.host;                                   // fetch sets it from the URL
  return { url, init: { method: 'POST', headers, body: text } };
}
