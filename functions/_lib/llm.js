// The metered model proxy behind POST /api/llm. Contract: docs/platform/api.md.
//
//   1. check the request (allowed model, size caps, no server-side tools, no unknown fields)
//   2. work out the MOST it can cost and place a hold for that
//   3. call the configured upstream (Amazon Bedrock, with the site's own AWS identity)
//   4. pass the answer through; read the provider's own usage numbers
//   5. capture the real cost, release the rest of the hold
// If the provider fails before it reports any usage, the whole hold is released.
// If the stream breaks part-way, the input is charged as reported and the output is estimated
// from what was actually sent.
//
// UPSTREAM. LLM_UPSTREAM picks who serves platform-paid calls. Today the only choice is 'bedrock'
// (functions/_lib/bedrock.js). When it is unset, or its credentials are missing, this route
// answers 503 `byo_key_only`: nothing is held or charged, and the page falls back to the visitor's
// own key, which is used straight from the browser and never sent here. There is no fallback to
// any other key: a personal provider key must never pay for other people's requests.

import { cfg } from './config.js';
import { HttpError } from './http.js';
import { limit } from './guardrails.js';
import * as L from './ledger.js';
import { DEFAULT_PROVIDER, costMicro, findModel, maxCostMicro } from './pricing.js';
import { bedrockReady, bedrockRequest } from './bedrock.js';
import { randomToken } from './util.js';

// The upstream that serves platform-paid calls, or null (bring your own key).
// One entry per upstream: { id, request(env, model, body) -> { url, init } }.
export function upstreamFor(env) {
  const c = cfg(env);
  if (c.llmUpstream === 'bedrock' && bedrockReady(env)) return { id: 'bedrock', request: (model, body) => bedrockRequest(env, model, body) };
  return null;
}
export const llmOn = (env) => !!upstreamFor(env);

const fx = (env) => env.__fetch || fetch;

const TOP = new Set(['provider', 'model', 'system', 'messages', 'tools', 'tool_choice', 'max_tokens', 'stream', 'thinking', 'output_config', 'stop_sequences']);
const EFFORTS = new Set(['low', 'medium', 'high', 'xhigh', 'max']);
const IMAGE_TOKENS = 6000;       // allowance per image: more than any model charges for one
const OVERHEAD_TOKENS = 1500;    // message framing and the tool-use system prompt

const bad = (code, message) => new HttpError(400, code, message);

// Returns the body to send upstream, built field by field (nothing unknown passes through).
export function checkRequest(env, c, body) {
  for (const k of Object.keys(body)) if (!TOP.has(k)) throw bad('unknown_field', `Field "${k}" is not accepted.`);
  // `provider` names the model family. Only Claude is offered; 'anthropic' is the name clients
  // already send, 'bedrock' is accepted too. Which cloud serves it is the site's business.
  if (body.provider != null && body.provider !== 'anthropic' && body.provider !== DEFAULT_PROVIDER) throw bad('unknown_provider', 'That provider is not available through the site.');
  if (typeof body.model !== 'string') throw bad('bad_model', 'Name a model.');
  const model = findModel(env, DEFAULT_PROVIDER, body.model);
  if (!model || (c.llmModels && !c.llmModels.includes(body.model))) throw bad('bad_model', 'That model is not available.');
  const cap = Math.min(c.llmMaxOutputTokens, model.maxOutput || c.llmMaxOutputTokens);
  if (!Number.isSafeInteger(body.max_tokens) || body.max_tokens < 1 || body.max_tokens > cap) throw bad('bad_max_tokens', `max_tokens must be a whole number from 1 to ${cap}.`);
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 400) throw bad('bad_messages', 'messages must be a list of 1 to 400 turns.');
  let images = 0;
  const checkBlocks = (content, where) => {
    if (typeof content === 'string') return;
    if (!Array.isArray(content) || content.length > 200) throw bad('bad_messages', `${where}: content must be text or a list of blocks.`);
    for (const b of content) {
      if (!b || typeof b !== 'object' || typeof b.type !== 'string') throw bad('bad_messages', `${where}: a block has no type.`);
      if (b.type === 'image') {
        if (!b.source || b.source.type !== 'base64') throw bad('bad_block', 'Images must be sent inline (base64), not by URL or file id.');
        images += 1;
      } else if (b.type === 'tool_result') {
        if (b.content != null) checkBlocks(b.content, where);
      } else if (!['text', 'tool_use', 'thinking', 'redacted_thinking'].includes(b.type)) {
        throw bad('bad_block', `Blocks of type "${b.type}" are not accepted.`);
      }
    }
  };
  for (const [i, m] of body.messages.entries()) {
    if (!m || typeof m !== 'object' || !['user', 'assistant', 'system'].includes(m.role)) throw bad('bad_messages', `Turn ${i + 1} needs a role of user or assistant.`);
    checkBlocks(m.content, `Turn ${i + 1}`);
  }
  if (images > 20) throw bad('bad_block', 'At most 20 images per request.');
  const out = { model: body.model, max_tokens: body.max_tokens, messages: body.messages, stream: body.stream === true };
  if (body.system != null) {
    if (typeof body.system !== 'string') {
      if (!Array.isArray(body.system) || body.system.some((b) => !b || b.type !== 'text' || typeof b.text !== 'string')) throw bad('bad_system', 'system must be text.');
    }
    out.system = body.system;
  }
  if (body.tools != null) {
    if (!Array.isArray(body.tools) || body.tools.length > 64) throw bad('bad_tools', 'tools must be a list of at most 64.');
    for (const t of body.tools) {
      // Only tools the CLIENT runs. Provider-hosted tools (web search, code execution ...) bill extra and are refused.
      if (!t || typeof t !== 'object' || (t.type != null && t.type !== 'custom') || typeof t.name !== 'string' || !t.input_schema || typeof t.input_schema !== 'object') {
        throw bad('bad_tools', 'Only client-side tools with a name and an input_schema are accepted.');
      }
    }
    out.tools = body.tools;
  }
  if (body.tool_choice != null) {
    if (!body.tool_choice || !['auto', 'none'].includes(body.tool_choice.type)) throw bad('bad_tool_choice', 'tool_choice may be auto or none.');
    out.tool_choice = { type: body.tool_choice.type };
  }
  if (body.thinking != null) {
    const t = body.thinking;
    if (!t || t.type !== 'adaptive' || (t.display != null && !['summarized', 'omitted'].includes(t.display))) throw bad('bad_thinking', 'thinking may only be {"type":"adaptive"} with an optional display.');
    out.thinking = t.display ? { type: 'adaptive', display: t.display } : { type: 'adaptive' };
  }
  if (body.output_config != null) {
    const e = body.output_config && body.output_config.effort;
    if (!EFFORTS.has(e) || Object.keys(body.output_config).length !== 1) throw bad('bad_output_config', 'output_config may only set effort.');
    out.output_config = { effort: e };
  }
  if (body.stop_sequences != null) {
    if (!Array.isArray(body.stop_sequences) || body.stop_sequences.length > 8 || body.stop_sequences.some((s) => typeof s !== 'string' || s.length > 100)) throw bad('bad_stop', 'stop_sequences must be up to 8 short strings.');
    out.stop_sequences = body.stop_sequences;
  }
  return { model, upstream: out, images };
}

// An upper bound on input tokens without calling a tokenizer: a token is never shorter than one
// byte of the request, so the byte count bounds the text; images get a fixed allowance each.
export function inputBound(bytes, images) {
  return bytes + images * IMAGE_TOKENS + OVERHEAD_TOKENS;
}

function ledgerToHttp(err) {
  if (!(err instanceof L.LedgerError)) return err;
  if (err.code === 'insufficient') return new HttpError(402, 'insufficient_credits', 'Not enough credits for this request.', err.extra);
  if (err.code === 'debt') return new HttpError(402, 'debt', err.message, err.extra);
  if (err.code === 'too_many_holds') return new HttpError(429, 'too_many_requests', err.message);
  if (err.code === 'frozen') return new HttpError(403, 'frozen', err.message);
  return new HttpError(409, err.code, err.message);
}

// Reads the provider's server-sent events as they pass and keeps the usage numbers.
export class UsageMeter {
  constructor() { this.buf = ''; this.usage = null; this.started = false; this.finished = false; this.sawFinalUsage = false; this.chars = 0; this.dec = new TextDecoder(); }
  push(chunk) {
    this.buf += this.dec.decode(chunk, { stream: true });
    let i;
    while ((i = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, i).replace(/\r$/, '');
      this.buf = this.buf.slice(i + 1);
      if (line.startsWith('data:')) this.event(line.slice(5).trim());
    }
    if (this.buf.length > 1_000_000) this.buf = '';
  }
  event(text) {
    let e; try { e = JSON.parse(text); } catch { return; }
    if (!e || typeof e !== 'object') return;
    if (e.type === 'message_start' && e.message && e.message.usage) { this.started = true; this.usage = { ...e.message.usage }; }
    else if (e.type === 'message_delta' && e.usage) { this.usage = { ...(this.usage || {}), ...e.usage }; this.sawFinalUsage = true; }
    else if (e.type === 'content_block_delta' && e.delta) {
      const d = e.delta;
      this.chars += (d.text || d.partial_json || d.thinking || '').length;
    } else if (e.type === 'message_stop') this.finished = true;
  }
  // { usage, estimated } or null when the provider never reported anything
  result() {
    if (!this.started || !this.usage) return null;
    if (this.sawFinalUsage) return { usage: this.usage, estimated: false };
    const guess = Math.ceil(this.chars / 3);
    return { usage: { ...this.usage, output_tokens: Math.max(this.usage.output_tokens || 0, guess) }, estimated: true };
  }
}

function upstreamError(status, detail) {
  if (status === 400 || status === 413 || status === 422) return new HttpError(400, 'upstream_rejected', (detail && detail.error && typeof detail.error.message === 'string' ? detail.error.message : 'The model rejected the request.').slice(0, 300));
  if (status === 429 || status === 529 || status === 503) return new HttpError(503, 'upstream_busy', 'The model is busy. Try again shortly. You were not charged.');
  return new HttpError(502, 'upstream_error', 'The model did not answer. You were not charged.');   // 401/403 included: never echo credential problems
}

// POST /api/llm
export async function proxy(context, session, raw, now) {
  const { env } = context;
  const c = cfg(env);
  const body = raw.value;
  const up = upstreamFor(env);
  if (!up) throw new HttpError(503, 'byo_key_only', 'This site does not pay for model calls right now. Add your own API key in the helper settings: it stays in your browser and is never sent to this site.', { byoKey: true });
  const { model, upstream, images } = checkRequest(env, c, body);
  await limit(env, `llm:${session.userId}`, c.llmPerMinute, 60, now);
  const day = Math.floor(now / 86400);
  const used = await env.DB.prepare("SELECT user_id, micro FROM usage_daily WHERE day = ? AND user_id IN (?, '*')").bind(day, session.userId).all();
  for (const r of used.results) {
    if (r.user_id === '*' && r.micro >= c.llmGlobalDayMicro) throw new HttpError(503, 'site_budget', 'The site has reached its budget for today. Try tomorrow, or use your own key.');
    if (r.user_id !== '*' && r.micro >= c.llmUserDayMicro) throw new HttpError(429, 'daily_limit', 'You have reached today\'s spending limit.');
  }
  await L.sweepExpiredHolds(env.DB, now, 5, session.userId);
  await L.expirePromo(env.DB, now, { userId: session.userId });
  const maxCost = maxCostMicro(c, model, inputBound(raw.bytes.byteLength, images), upstream.max_tokens);
  const requestId = randomToken(12);
  let hold;
  try {
    hold = await L.placeHold(env.DB, { userId: session.userId, amount: maxCost, idem: `llm:${requestId}`, job: `llm:${model.id}`, now, ttlSec: c.llmHoldSec, maxOpen: c.llmMaxOpenHolds });
  } catch (err) { throw ledgerToHttp(err); }

  let closed = null;
  const close = (actual, memo) => {
    if (!closed) closed = L.closeHold(env.DB, { holdId: hold.holdId, actual, now: Math.floor(Date.now() / 1000), memo }).catch(() => null);
    return closed;
  };
  const billing = async (usage, estimated) => {
    const cost = usage ? costMicro(c, model, usage) : 0;
    const out = await close(cost, estimated ? 'estimated' : null);
    const charged = out ? out.captured : 0;
    return { requestId, charged, held: maxCost, estimated: !!estimated };
  };

  let res;
  try {
    const req = await up.request(model, upstream);
    res = await fx(env)(req.url, req.init);
  } catch {
    await close(0, 'upstream unreachable');
    throw upstreamError(502);
  }
  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    await close(0, `upstream ${res.status}`);
    throw upstreamError(res.status, detail);
  }

  const headers = new Headers({ 'cache-control': 'no-store', 'x-mv-request-id': requestId, 'x-mv-held-micro': String(maxCost) });

  if (!upstream.stream) {
    let data = null;
    try { data = await res.json(); } catch { /* handled below */ }
    if (!data || !data.usage) { await close(0, 'no usage reported'); throw upstreamError(502); }
    const bill = await billing(data.usage, false);
    headers.set('content-type', 'application/json; charset=utf-8');
    headers.set('x-mv-charged-micro', String(bill.charged));
    return new Response(JSON.stringify(data), { status: 200, headers });
  }

  // Streaming: pass bytes through untouched, meter them on the way, settle when the stream ends
  // for any reason (finished, provider error, or the reader going away).
  const meter = new UsageMeter();
  const reader = res.body.getReader();
  const enc = new TextEncoder();
  let settled = null;
  const settle = () => {
    if (!settled) {
      const r = meter.result();
      settled = billing(r ? r.usage : null, r ? r.estimated : false);
      if (context.waitUntil) context.waitUntil(settled);
    }
    return settled;
  };
  const stream = new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          const bill = await settle();
          controller.enqueue(enc.encode(`event: mv_billing\ndata: ${JSON.stringify(bill)}\n\n`));
          controller.close();
          return;
        }
        meter.push(value);
        controller.enqueue(value);
      } catch {
        const bill = await settle();
        try {
          controller.enqueue(enc.encode(`event: mv_error\ndata: ${JSON.stringify({ code: 'upstream_interrupted', message: 'The answer was cut off.' })}\n\nevent: mv_billing\ndata: ${JSON.stringify(bill)}\n\n`));
          controller.close();
        } catch { /* the reader is gone too */ }
      }
    },
    async cancel() {
      try { await reader.cancel(); } catch { /* already closed */ }
      await settle();
    },
  });
  headers.set('content-type', 'text/event-stream; charset=utf-8');
  return new Response(stream, { status: 200, headers });
}

// The same hold -> capture pattern for other metered jobs (see JOBS in pricing.js).
export async function chargeUnits(env, { userId, job, maxMicro, idem, now, run }) {
  let hold;
  try { hold = await L.placeHold(env.DB, { userId, amount: maxMicro, idem, job, now, ttlSec: cfg(env).llmHoldSec }); } catch (err) { throw ledgerToHttp(err); }
  try {
    const { result, costMicro: actual } = await run();
    const out = await L.closeHold(env.DB, { holdId: hold.holdId, actual, now });
    return { result, charged: out.captured };
  } catch (err) {
    await L.closeHold(env.DB, { holdId: hold.holdId, actual: 0, now, memo: 'job failed' });
    throw err;
  }
}
