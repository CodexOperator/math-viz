// js/grow/providers.js — who answers when the map asks a question. Bring your own key; the call goes straight from
// this browser to the provider. Pure except for fetch and Web Storage, both passed in, so Node can test the shapes.
//
// THE NEUTRAL REQUEST (the engine builds it; every provider takes it; it is also the body of POST /api/llm):
//   { op, system, messages: [{ role: 'user' | 'assistant', content: string }], schema: { name, description, schema },
//     maxTokens, effort: 'low' | 'medium' | 'high', ctx }        ctx is the structured context; only the mock reads it
// THE NEUTRAL ANSWER:
//   { text, usage: { input, output, cacheRead, cacheWrite }, model, stop: 'end' | 'max_tokens' | 'refusal' | 'other' }
//
// provider.call(request, { signal, onDelta(textSoFar) }) -> Promise<answer>. It throws ProviderError.
//
// THE KEY: kept in sessionStorage (gone when the tab closes) unless the reader ticks "remember on this device", then
// localStorage. It is sent only in the provider's own auth header. It is never logged, never put in a URL, never
// stored with a map, an export or a share link. forget() removes it from both stores.
//
// Request shapes were checked against the providers' documentation on 2026-12-07:
//   Anthropic Messages API, version 2026-10-21: system as text blocks with cache_control, stream: true,
//     output_config.format json_schema, output_config.effort; no temperature (a 400 on this version); no forced
//     tool_choice (a 400 on Sonnet 5.5, Opus 5.5 and Fable 5.2); refusal fallbacks behind a beta header.
//   OpenAI-compatible chat completions: stream, stream_options.include_usage, response_format json_schema.
// Nothing here has been run against a live provider: there was no key to test with.

export class ProviderError extends Error {
  constructor(message, code = 'provider', status = 0) { super(message); this.name = 'ProviderError'; this.code = code; this.status = status; }
}

// Prices in US dollars per million tokens, read on 2026-12-07. They change: the page calls the figure an estimate.
export const MODELS = Object.freeze({
  anthropic: [
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (fast)', in: 2, out: 10, cacheRead: 0.1 },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (cheapest)', in: 0.1, out: 0.5, cacheRead: 0.01 },
    { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', in: 4, out: 20, cacheRead: 0.2 },
    { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 (most capable)', in: 8, out: 40, cacheRead: 0.2 },
  ],
});
export const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
export const ANTHROPIC_VERSION = '2026-10-21';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
const FALLBACK_MODELS = new Set(['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-fable-5-2']);

const dropLimits = (schema) => {              // structured-output modes reject length and range keywords
  if (Array.isArray(schema)) return schema.map(dropLimits);
  if (!schema || typeof schema !== 'object') return schema;
  const out = {};
  for (const [k, v] of Object.entries(schema)) {
    if (['maxLength', 'minLength', 'minimum', 'maximum', 'maxItems'].includes(k)) continue;
    out[k] = k === 'minItems' ? Math.min(1, v) : k === 'properties' ? Object.fromEntries(Object.entries(v).map(([p, s]) => [p, dropLimits(s)])) : dropLimits(v);
  }
  return out;
};

// ---------------------------------------------------------------- request builders (pure)
export function buildAnthropicRequest(req, { key, model = 'claude-sonnet-5-5', structured = 'json_schema', fallbacks = true } = {}) {
  const headers = {
    'content-type': 'application/json',
    'x-api-key': String(key || ''),
    'anthropic-version': ANTHROPIC_VERSION,
    'anthropic-dangerous-direct-browser-access': 'true',      // the opt-in a browser call needs (CORS)
  };
  const body = {
    model,
    max_tokens: Math.max(256, Math.min(64000, req.maxTokens || 8000)),
    stream: true,
    // The system text is the same for every call of a session, so it is the cached prefix.
    system: [{ type: 'text', text: req.system, cache_control: { type: 'ephemeral' } }],
    messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
    output_config: { effort: req.effort || 'low' },
  };
  if (req.schema && structured === 'json_schema') body.output_config.format = { type: 'json_schema', schema: dropLimits(req.schema.schema) };
  if (req.schema && structured === 'tool') {
    body.tools = [{ name: req.schema.name, description: req.schema.description, strict: true, input_schema: dropLimits(req.schema.schema) }];
    body.tool_choice = { type: 'auto' };
    body.messages = [...body.messages.slice(0, -1), { role: 'user', content: `${body.messages[body.messages.length - 1].content}\n\nAnswer by calling the tool ${req.schema.name} once.` }];
  }
  if (fallbacks && FALLBACK_MODELS.has(model)) { headers['anthropic-beta'] = FALLBACK_BETA; body.fallbacks = 'default'; }
  return { url: ANTHROPIC_URL, method: 'POST', headers, body };
}

export function buildOpenAIRequest(req, { baseUrl = 'https://api.openai.com/v1', key = '', model, jsonMode = 'schema' } = {}) {
  const base = String(baseUrl).replace(/\/+$/, '');
  const headers = { 'content-type': 'application/json' };
  if (key) headers.authorization = `Bearer ${key}`;             // a local server (Ollama, LM Studio) needs no key
  const body = {
    model,
    stream: true,
    stream_options: { include_usage: true },
    messages: [{ role: 'system', content: req.system }, ...req.messages.map((m) => ({ role: m.role, content: m.content }))],
  };
  const cap = Math.max(256, Math.min(32000, req.maxTokens || 8000));
  if (/(^|\.)openai\.com$/.test(hostOf(base))) body.max_completion_tokens = cap; else body.max_tokens = cap;
  if (req.schema && jsonMode === 'schema') body.response_format = { type: 'json_schema', json_schema: { name: req.schema.name, strict: true, schema: dropLimits(req.schema.schema) } };
  if (req.schema && jsonMode === 'object') body.response_format = { type: 'json_object' };
  return { url: `${base}/chat/completions`, method: 'POST', headers, body };
}

/** The site-account seam: the same neutral request, same origin, paid in platform tokens. See docs/platform/grow.md. */
export function buildSiteRequest(req, { origin = '' } = {}) {
  return {
    url: `${origin}/api/llm`, method: 'POST', headers: { 'content-type': 'application/json', accept: 'text/event-stream' }, credentials: 'include',
    body: { v: 1, purpose: req.op, system: req.system, messages: req.messages, schema: req.schema || null, maxTokens: req.maxTokens || 8000, effort: req.effort || 'low', stream: true },
  };
}

function hostOf(u) { try { return new URL(u).hostname; } catch { return ''; } }

// ---------------------------------------------------------------- server-sent events (pure)
export function createSSEParser(onEvent) {
  let buf = '';
  const emit = (block) => {
    let event = 'message';
    const data = [];
    for (const line of block.split('\n')) {
      if (!line || line[0] === ':') continue;
      const i = line.indexOf(':');
      const field = i < 0 ? line : line.slice(0, i);
      const value = i < 0 ? '' : line.slice(i + 1).replace(/^ /, '');
      if (field === 'event') event = value; else if (field === 'data') data.push(value);
    }
    if (data.length) onEvent({ event, data: data.join('\n') });
  };
  return {
    push(chunk) {
      buf += String(chunk).replace(/\r\n?/g, '\n');
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) { emit(buf.slice(0, i)); buf = buf.slice(i + 2); }
    },
    end() { if (buf.trim()) emit(buf); buf = ''; },
  };
}

const emptyUsage = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
const json = (s) => { try { return JSON.parse(s); } catch { return null; } };

/** Folds Anthropic stream events into the neutral answer. Text blocks and tool inputs both count as the answer text. */
export function anthropicAccumulator(onDelta = () => {}) {
  let text = '';
  let tool = '';
  let stop = 'other';
  let model = '';
  const usage = emptyUsage();
  const takeUsage = (u) => {
    if (!u) return;
    if (u.input_tokens != null) usage.input = u.input_tokens;
    if (u.output_tokens != null) usage.output = u.output_tokens;             // cumulative in message_delta
    if (u.cache_read_input_tokens != null) usage.cacheRead = u.cache_read_input_tokens;
    if (u.cache_creation_input_tokens != null) usage.cacheWrite = u.cache_creation_input_tokens;
  };
  return {
    event({ data }) {
      const d = json(data);
      if (!d) return;
      if (d.type === 'message_start') { model = (d.message && d.message.model) || ''; takeUsage(d.message && d.message.usage); }
      else if (d.type === 'content_block_delta' && d.delta) {
        if (d.delta.type === 'text_delta') { text += d.delta.text || ''; onDelta(text); }
        else if (d.delta.type === 'input_json_delta') { tool += d.delta.partial_json || ''; onDelta(tool); }
      } else if (d.type === 'message_delta') {
        takeUsage(d.usage);
        const r = d.delta && d.delta.stop_reason;
        stop = r === 'end_turn' || r === 'tool_use' || r === 'stop_sequence' ? 'end' : r === 'max_tokens' ? 'max_tokens' : r === 'refusal' ? 'refusal' : 'other';
      } else if (d.type === 'error') {
        const e = d.error || {};
        throw new ProviderError(e.type === 'overloaded_error' ? 'The provider is overloaded. Try again in a moment.' : `The provider stopped the answer (${e.type || 'error'}).`, e.type || 'stream');
      }
    },
    result: () => ({ text: tool || text, usage, model, stop }),
  };
}

export function openaiAccumulator(onDelta = () => {}) {
  let text = '';
  let stop = 'other';
  let model = '';
  const usage = emptyUsage();
  return {
    event({ data }) {
      if (data === '[DONE]') return;
      const d = json(data);
      if (!d) return;
      if (d.error) throw new ProviderError(`The provider stopped the answer (${String(d.error.type || d.error.code || 'error')}).`, 'stream');
      if (d.model) model = d.model;
      const c = d.choices && d.choices[0];
      if (c && c.delta && typeof c.delta.content === 'string') { text += c.delta.content; onDelta(text); }
      if (c && c.finish_reason) stop = c.finish_reason === 'stop' ? 'end' : c.finish_reason === 'length' ? 'max_tokens' : c.finish_reason === 'content_filter' ? 'refusal' : 'other';
      if (d.usage) {
        const cached = (d.usage.prompt_tokens_details && d.usage.prompt_tokens_details.cached_tokens) || 0;
        usage.input = Math.max(0, (d.usage.prompt_tokens || 0) - cached);
        usage.cacheRead = cached;
        usage.output = d.usage.completion_tokens || 0;
      }
    },
    result: () => ({ text, usage, model, stop }),
  };
}

/** The site proxy speaks its own small event set: delta, usage, done, error (docs/platform/grow.md). */
export function siteAccumulator(onDelta = () => {}) {
  let text = '';
  let stop = 'other';
  let model = '';
  let balance = null;
  const usage = emptyUsage();
  return {
    event({ event, data }) {
      const d = json(data) || {};
      if (event === 'delta') { text += d.text || ''; onDelta(text); }
      else if (event === 'usage') { Object.assign(usage, { input: d.input || 0, output: d.output || 0, cacheRead: d.cacheRead || 0, cacheWrite: d.cacheWrite || 0 }); if (d.balance != null) balance = d.balance; }
      else if (event === 'done') { stop = d.stop || 'end'; model = d.model || model; }
      else if (event === 'error') throw new ProviderError(String(d.message || 'The site could not answer.').slice(0, 200), d.code || 'site');
    },
    result: () => ({ text, usage, model, stop, balance }),
  };
}

// ---------------------------------------------------------------- usage, cost, budget
export function costOf(usage, price) {
  if (!price || !(price.in >= 0) || !(price.out >= 0)) return null;
  const read = price.cacheRead != null ? price.cacheRead : price.in * 0.1;
  const write = price.cacheWrite != null ? price.cacheWrite : price.in * 1.25;
  return (usage.input * price.in + usage.output * price.out + usage.cacheRead * read + usage.cacheWrite * write) / 1e6;
}

/** One meter per session. budget is in tokens (all kinds added up); 0 means no limit. */
export function createMeter({ budget = 0 } = {}) {
  const total = emptyUsage();
  let cost = 0;
  let priced = true;
  let calls = 0;
  const subs = new Set();
  const meter = {
    budget,
    add(usage, price) {
      for (const k of Object.keys(total)) total[k] += Math.max(0, Number(usage && usage[k]) || 0);
      const c = costOf(usage || emptyUsage(), price);
      if (c == null) priced = false; else cost += c;
      calls++;
      subs.forEach((cb) => cb(meter.read()));
    },
    tokens: () => total.input + total.output + total.cacheRead + total.cacheWrite,
    left: () => (meter.budget > 0 ? Math.max(0, meter.budget - meter.tokens()) : Infinity),
    spent: () => meter.budget > 0 && meter.tokens() >= meter.budget,
    setBudget(n) { meter.budget = Math.max(0, Math.floor(Number(n) || 0)); subs.forEach((cb) => cb(meter.read())); },
    read: () => ({ ...total, tokens: meter.tokens(), cost: priced ? cost : null, calls, budget: meter.budget }),
    subscribe(cb) { subs.add(cb); return () => subs.delete(cb); },
  };
  return meter;
}

// ---------------------------------------------------------------- the key
const KEY_NAME = (provider) => `mv:grow.key.${provider}`;
export function createKeyStore({ session = null, local = null } = {}) {
  const read = (s, k) => { try { return s ? s.getItem(k) : null; } catch { return null; } };
  const write = (s, k, v) => { try { if (s) s.setItem(k, v); return !!s; } catch { return false; } };
  const drop = (s, k) => { try { if (s) s.removeItem(k); } catch { /* blocked storage */ } };
  let memory = new Map();                                     // when storage is blocked the key lives for the page only
  return {
    get: (provider) => read(session, KEY_NAME(provider)) || read(local, KEY_NAME(provider)) || memory.get(provider) || '',
    where: (provider) => (read(local, KEY_NAME(provider)) ? 'device' : read(session, KEY_NAME(provider)) ? 'tab' : memory.has(provider) ? 'page' : 'none'),
    set(provider, key, { remember = false } = {}) {
      const k = String(key || '').trim();
      drop(session, KEY_NAME(provider)); drop(local, KEY_NAME(provider)); memory.delete(provider);
      if (!k) return 'none';
      if (remember && write(local, KEY_NAME(provider), k)) return 'device';
      if (write(session, KEY_NAME(provider), k)) return 'tab';
      memory.set(provider, k);
      return 'page';
    },
    forget(provider) { drop(session, KEY_NAME(provider)); drop(local, KEY_NAME(provider)); memory.delete(provider); },
    forgetAll() { for (const p of ['anthropic', 'openai']) this.forget(p); memory = new Map(); },
  };
}

// ---------------------------------------------------------------- calling
const scrub = (s, key) => (key && key.length > 5 ? String(s).split(key).join('[key]') : String(s));

async function send(built, { fetchFn, signal, key }) {
  let res;
  try {
    res = await fetchFn(built.url, { method: built.method, headers: built.headers, body: JSON.stringify(built.body), signal, credentials: built.credentials || 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new ProviderError('Could not reach the provider from this browser. Check the address, the network, and that the provider allows browser calls.', 'network');
  }
  if (!res.ok) {
    let detail = '';
    try { const j = await res.json(); detail = (j && j.error && (j.error.message || j.error.type)) || (j && j.message) || ''; } catch { /* no JSON body */ }
    const s = res.status;
    const base = s === 401 || s === 403 ? 'The provider refused the key.' : s === 402 ? 'The account has no credit left.' : s === 404 ? 'The provider does not know that address or model.'
      : s === 429 ? 'The provider says: too many requests. Wait and try again.' : s >= 500 ? 'The provider had an error. Try again in a moment.' : 'The provider rejected the request.';
    throw new ProviderError(detail ? `${base} (${scrub(detail, key).slice(0, 160)})` : base, s === 401 || s === 403 ? 'auth' : s === 429 ? 'rate' : 'http', s);
  }
  return res;
}

async function readStream(res, acc, signal) {
  const parser = createSSEParser((ev) => acc.event(ev));
  if (!res.body || !res.body.getReader) { parser.push(await res.text()); parser.end(); return acc.result(); }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  try {
    for (;;) {
      if (signal && signal.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(dec.decode(value, { stream: true }));
    }
    parser.end();
  } finally { try { reader.cancel(); } catch { /* already closed */ } }
  return acc.result();
}

/**
 * kind: 'anthropic' | 'openai' | 'site'. cfg: { key, model, baseUrl, structured, jsonMode, fallbacks, price, origin }.
 * deps: { fetchFn }. The mock provider is in ./mock.js and has the same call().
 */
export function createProvider(kind, cfg = {}, { fetchFn = (...a) => globalThis.fetch(...a) } = {}) {
  if (kind === 'anthropic') {
    const model = cfg.model || 'claude-sonnet-5-5';
    const price = MODELS.anthropic.find((m) => m.id === model) || null;
    return {
      id: 'anthropic', label: (price && price.label) || model, model, price, sample: false,
      async call(req, { signal, onDelta } = {}) {
        if (!cfg.key) throw new ProviderError('Add your Anthropic API key first.', 'no-key');
        const res = await send(buildAnthropicRequest(req, cfg), { fetchFn, signal, key: cfg.key });
        const out = await readStream(res, anthropicAccumulator(onDelta), signal);
        if (out.stop === 'refusal') throw new ProviderError('The model declined this request.', 'refusal');
        return { ...out, model: out.model || model };
      },
    };
  }
  if (kind === 'openai') {
    const model = cfg.model || '';
    let jsonMode = cfg.jsonMode || 'schema';
    return {
      id: 'openai', label: model || 'OpenAI-compatible', model, price: cfg.price || null, sample: false,
      async call(req, { signal, onDelta } = {}) {
        if (!model) throw new ProviderError('Name a model first.', 'no-model');
        if (!/^https:\/\//.test(cfg.baseUrl || '') && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(cfg.baseUrl || '')) {
          throw new ProviderError('The address must start with https://, or be a server on this computer (http://localhost).', 'bad-url');
        }
        let res;
        try { res = await send(buildOpenAIRequest(req, { ...cfg, jsonMode }), { fetchFn, signal, key: cfg.key }); }
        catch (err) {
          // Some servers do not know response_format json_schema. Fall back once to plain JSON mode; we validate anyway.
          if (!(err instanceof ProviderError) || err.status !== 400 || jsonMode !== 'schema' || !req.schema) throw err;
          jsonMode = 'object';
          res = await send(buildOpenAIRequest(req, { ...cfg, jsonMode }), { fetchFn, signal, key: cfg.key });
        }
        const out = await readStream(res, openaiAccumulator(onDelta), signal);
        if (out.stop === 'refusal') throw new ProviderError('The model declined this request.', 'refusal');
        return { ...out, model: out.model || model };
      },
    };
  }
  if (kind === 'site') {
    return {
      id: 'site', label: 'Site account', model: 'site', price: null, sample: false,
      async call(req, { signal, onDelta } = {}) {
        const res = await send(buildSiteRequest(req, { origin: cfg.origin || '' }), { fetchFn, signal });
        return readStream(res, siteAccumulator(onDelta), signal);
      },
    };
  }
  throw new ProviderError(`Unknown provider ${kind}.`, 'config');
}

/** Is there a site account? GET /api/me answers 200 with JSON when someone is signed in. Anything else: no. */
export async function probeSite(fetchFn = (...a) => globalThis.fetch(...a), origin = '') {
  try {
    const res = await fetchFn(`${origin}/api/me`, { method: 'GET', credentials: 'include', headers: { accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) return null;
    const me = await res.json();
    if (!me || typeof me !== 'object' || !me.user) return null;
    return { user: { id: String(me.user.id || ''), name: String(me.user.name || '').slice(0, 60) }, tokens: me.tokens && Number.isFinite(me.tokens.balance) ? { balance: me.tokens.balance } : null };
  } catch { return null; }
}
