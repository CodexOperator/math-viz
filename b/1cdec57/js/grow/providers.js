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
// THE KEY: held in this page's memory (gone on reload) unless the reader ticks "remember on this device", then
// localStorage. It is sent only in the auth header, only to the provider's own API host. It is never logged, never
// put in a URL, never in error text, never stored with a map, an export or a share link. forgetAll() removes it.
//
// BRING YOUR OWN KEY: connectKey({ key }) reads the provider off the key's shape (detectProvider), makes one tiny
// real call (5 output tokens) and answers { ok, provider, model, usage } or { ok: false, code, message, fix, detail }.
//
// Model ids, prices, key pages and request shapes were read from the providers' documentation on 2026-12-07:
//   Anthropic Messages API, version 2026-10-21: system as text blocks with cache_control, stream: true,
//     output_config.format json_schema, output_config.effort; no temperature (a 400 on this version); no forced
//     tool_choice (a 400 on Sonnet 5.5, Opus 5.5 and Fable 5.2); refusal fallbacks behind a beta header; a browser
//     call needs anthropic-dangerous-direct-browser-access: true.
//   OpenAI-compatible chat completions (OpenAI, OpenRouter, local servers): stream, stream_options.include_usage,
//     response_format json_schema. Both hosted services answer browser (CORS) preflights.

export class ProviderError extends Error {
  constructor(message, code = 'provider', status = 0, more = {}) { super(message); this.name = 'ProviderError'; this.code = code; this.status = status; Object.assign(this, more); }
}

// Prices in US dollars per million tokens. They change: the page calls every figure an estimate.
export const MODELS = Object.freeze({
  anthropic: [
    { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', in: 4, out: 20, cacheRead: 0.2 },
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (faster)', in: 2, out: 10, cacheRead: 0.1 },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (cheapest)', in: 0.1, out: 0.5, cacheRead: 0.01 },
    { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 (most capable)', in: 8, out: 40, cacheRead: 0.2 },
  ],
  openai: [
    { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', in: 2, out: 10 },
    { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra (faster)', in: 1, out: 5 },
    { id: 'gpt-6-luna', label: 'GPT-6 Luna (cheapest)', in: 0.1, out: 0.5 },
    { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra (most capable)', in: 8, out: 40 },
  ],
  openrouter: [
    { id: 'anthropic/claude-opus-5.5', label: 'Claude Opus 5.5', in: 4, out: 20 },
    { id: 'anthropic/claude-sonnet-5.5', label: 'Claude Sonnet 5.5 (faster)', in: 2, out: 10 },
    { id: 'openai/gpt-6.2-sol', label: 'GPT-6.2 Sol', in: 2, out: 10 },
    { id: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5 (cheapest)', in: 0.1, out: 0.5 },
  ],
});
// The first model of each list is the default. `prefix` is the key shape; the order matters (sk- is the widest).
export const PROVIDERS = Object.freeze({
  anthropic: { id: 'anthropic', kind: 'anthropic', label: 'Anthropic', prefix: /^sk-ant-/, baseUrl: 'https://api.anthropic.com/v1', keyUrl: 'https://platform.claude.com/keys/api-keys', billingUrl: 'https://platform.claude.com/' },
  openrouter: { id: 'openrouter', kind: 'openai', label: 'OpenRouter', prefix: /^sk-or-/, baseUrl: 'https://openrouter.ai/api/v1', keyUrl: 'https://openrouter.ai/keys', billingUrl: 'https://openrouter.ai/credits' },
  openai: { id: 'openai', kind: 'openai', label: 'OpenAI', prefix: /^sk-/, baseUrl: 'https://api.openai.com/v1', keyUrl: 'https://platform.openai.com/settings/organization/api-keys', billingUrl: 'https://platform.openai.com/settings/organization/billing' },
  custom: { id: 'custom', kind: 'openai', label: 'OpenAI-compatible service', prefix: null, baseUrl: '', keyUrl: '', billingUrl: '' },
});
export const defaultModel = (provider) => (MODELS[provider] && MODELS[provider][0].id) || '';

/** Which provider a pasted key belongs to, from its shape alone. '' for nothing, 'custom' for a shape we do not know. */
export function detectProvider(key) {
  const k = String(key || '').trim();
  if (!k) return '';
  for (const p of Object.values(PROVIDERS)) if (p.prefix && p.prefix.test(k)) return p.id;
  return 'custom';
}
/** Is this plausibly a key at all? A sentence, a URL or a few letters is not. */
export const looksLikeKey = (key) => /^[\x21-\x7e]{12,400}$/.test(String(key || '').trim()) && !/^https?:/i.test(String(key).trim());
/** What the field shows after a paste: the public prefix and the last four characters, nothing between. */
export function maskKey(key) {
  const k = String(key || '').trim();
  if (!k) return '';
  const head = (/^(sk-ant-|sk-or-|sk-)/.exec(k) || [''])[0];
  return `${head}${'•'.repeat(8)}${k.length >= 20 ? k.slice(-4) : ''}`;
}
/** Removes the key, and anything shaped like a key, from text that will be shown. Providers echo keys in errors. */
export function scrub(text, key = '') {
  let s = String(text == null ? '' : text);
  if (key && key.length > 5) s = s.split(key).join('[key]');
  return s.replace(/\b(?:sk-|gsk_|xai-|AIza|Bearer\s+)[\w*.\-]{5,}[\w*]/g, '[key]');
}

// A rough size for one grow step, for the estimate shown before a run: the fixed instructions and schema (about
// 1,200 tokens), the node's context, and three short nodes plus the model's own reasoning on the way out.
export const STEP_ESTIMATE = Object.freeze({ input: 1400, output: 900, cacheRead: 0, cacheWrite: 0 });
export const MAP_STEPS = 12;
export const estimateCost = (price, steps = 1) => { const c = costOf(STEP_ESTIMATE, price); return c == null ? null : c * steps; };
export const money = (c) => (c == null ? '' : c === 0 ? '$0' : c < 0.01 ? 'under $0.01' : `$${c.toFixed(2)}`);
export const about = (c) => (c == null ? '' : c > 0 && c < 0.01 ? 'under $0.01' : `about ${money(c)}`);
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
const anthropicHeaders = ({ key, workspace }) => ({
  'content-type': 'application/json',
  'x-api-key': String(key || ''),
  'anthropic-version': ANTHROPIC_VERSION,
  'anthropic-dangerous-direct-browser-access': 'true',        // the opt-in a browser call needs (CORS)
  ...(workspace ? { 'anthropic-workspace-id': String(workspace) } : {}),   // only for a key that spans workspaces
});

export function buildAnthropicRequest(req, { key, workspace = '', model = defaultModel('anthropic'), structured = 'json_schema', fallbacks = true } = {}) {
  const headers = anthropicHeaders({ key, workspace });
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

/** The smallest real call: it proves the key, the model and the credit in one go, for a handful of tokens. */
export function buildTestRequest(kind, { key = '', workspace = '', model, baseUrl = PROVIDERS.openai.baseUrl } = {}, tokens = 5) {
  const messages = [{ role: 'user', content: 'Say ok.' }];
  if (kind === 'anthropic') return { url: ANTHROPIC_URL, method: 'POST', headers: anthropicHeaders({ key, workspace }), body: { model, max_tokens: tokens, messages, output_config: { effort: 'low' } } };
  const base = String(baseUrl).replace(/\/+$/, '');
  const headers = { 'content-type': 'application/json' };
  if (key) headers.authorization = `Bearer ${key}`;
  return { url: `${base}/chat/completions`, method: 'POST', headers, body: { model, messages, [/(^|\.)openai\.com$/.test(hostOf(base)) ? 'max_completion_tokens' : 'max_tokens']: tokens } };
}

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
export const KEY_SLOTS = Object.freeze(['anthropic', 'openai', 'openrouter', 'custom', 'anthropic.workspace']);
const KEY_NAME = (slot) => `mv:grow.key.${slot}`;
/**
 * Memory first. `local` (localStorage) is written only with remember: true. `legacy` is the sessionStorage an older
 * build used: it is emptied, never read. A slot holds a key, or the Anthropic workspace id that travels with one.
 */
export function createKeyStore({ local = null, legacy = null } = {}) {
  const read = (k) => { try { return local ? local.getItem(k) : null; } catch { return null; } };
  const write = (k, v) => { try { if (local) local.setItem(k, v); return !!local; } catch { return false; } };
  const drop = (s, k) => { try { if (s) s.removeItem(k); } catch { /* blocked storage */ } };
  const memory = new Map();
  for (const slot of KEY_SLOTS) drop(legacy, KEY_NAME(slot));
  const store = {
    get: (slot) => memory.get(slot) || read(KEY_NAME(slot)) || '',
    where: (slot) => (read(KEY_NAME(slot)) ? 'device' : memory.has(slot) ? 'memory' : 'none'),
    set(slot, value, { remember = false } = {}) {
      const v = String(value || '').trim();
      store.forget(slot);
      if (!v) return 'none';
      if (remember && write(KEY_NAME(slot), v)) return 'device';
      memory.set(slot, v);
      return 'memory';
    },
    /** Moves everything held between memory and the device, when the reader flips "remember". */
    remember(on) { for (const slot of KEY_SLOTS) { const v = store.get(slot); if (v) store.set(slot, v, { remember: on }); } },
    forget(slot) { drop(local, KEY_NAME(slot)); memory.delete(slot); },
    forgetAll() { for (const slot of KEY_SLOTS) store.forget(slot); },
  };
  return store;
}

// ---------------------------------------------------------------- calling
/**
 * A failed answer in plain words: what happened, and the one thing to fix. `who` is the provider's label. The
 * provider's own sentence rides along as `detail`, with anything key-shaped removed.
 */
export function diagnose(status, body, { who = 'The provider', model = '', key = '' } = {}) {
  const e = (body && body.error) || {};
  const detail = scrub((typeof e === 'string' ? e : e.message) || (body && body.message) || '', key).slice(0, 220);
  const tag = `${typeof e === 'object' ? `${e.type || ''} ${e.code || ''} ${(e.details && e.details.error_code) || ''}` : ''} ${detail}`;
  const is = (re) => re.test(tag);
  let code, message, fix;
  if (status === 400 && is(/anthropic-workspace-id|not scoped to a workspace/i)) [code, message, fix] = ['workspace', 'This key covers several workspaces, so Anthropic needs to know which one.', 'Add the workspace ID below, or create a key scoped to a workspace.'];
  else if (status === 401 && is(/CORS requests are not allowed/i)) [code, message, fix] = ['cors', `Your ${who} organisation does not allow calls sent straight from a web page.`, 'Use a key from an organisation that allows browser requests.'];
  else if (status === 402 || is(/credit|billing|insufficient_quota|spend_limit|spend limit|usage limits|payment/i)) [code, message, fix] = ['credit', 'The key is fine, but the account has no credit to spend.', `Add credit on the ${who} billing page, then test again.`];
  else if (status === 401) [code, message, fix] = ['auth', `${who} did not accept this key.`, 'Copy the whole key again from the key page and paste it.'];
  else if (status === 404 || is(/model_not_found|not_found_error|no endpoints found/i) || ((status === 400 || status === 403) && is(/model/i) && is(/not (exist|found|available|supported|allowed)|does not exist|no access|invalid model|not a valid model/i))) [code, message, fix] = ['model', `This key cannot use the model ${model || 'you picked'}.`, 'Pick another model.'];
  else if (status === 403) [code, message, fix] = ['permission', `${who} says this key is not allowed to do that.`, 'Check the key’s permissions on the key page, or make a new key.'];
  else if (status === 429) [code, message, fix] = ['rate', `${who} says: too many requests.`, 'Wait a minute, then try again.'];
  else if (status >= 500) [code, message, fix] = ['busy', `${who} is having trouble right now.`, 'Nothing to fix on your side. Try again in a moment.'];
  else [code, message, fix] = ['http', `${who} rejected the request.`, 'Its own words are below.'];
  return { code, status, message, fix, detail };
}
const failure = (d) => new ProviderError(`${d.message} ${d.fix}${d.detail ? ` (${d.detail})` : ''}`, d.code, d.status || 0, { plain: d.message, fix: d.fix, detail: d.detail || '' });
const PROVIDER_HOSTS = new Set(Object.values(PROVIDERS).map((p) => hostOf(p.baseUrl)).filter(Boolean));

async function send(built, { fetchFn, signal, key, who = 'The provider', model = '' }) {
  let res;
  try {
    res = await fetchFn(built.url, { method: built.method, headers: built.headers, body: JSON.stringify(built.body), signal, credentials: built.credentials || 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    const host = hostOf(built.url) || 'that address';
    throw failure({ code: 'network', message: `This browser could not reach ${host}.`, fix: /^(localhost|127\.0\.0\.1|\[::1\])$/.test(host) ? 'Check that the local server is running and allows requests from this page (CORS).' : PROVIDER_HOSTS.has(host) ? 'Check your connection, and that no blocker or firewall stops that address.' : 'Check the address. The service must allow calls from a web page (CORS).' });
  }
  if (!res.ok) {
    let body = null;
    try { body = await res.json(); } catch { /* no JSON body */ }
    throw failure(diagnose(res.status, body, { who, model, key }));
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

const LOCAL_URL = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/;
const TOKEN_FLOOR = /max_(completion_|output_)?tokens|output limit|minimum/i;

/**
 * id: 'anthropic' | 'openai' | 'openrouter' | 'custom' | 'site'. cfg: { key, workspace, model, baseUrl, price,
 * structured, jsonMode, fallbacks, origin }. deps: { fetchFn }. Every key provider has call() and test(); the sample
 * provider is in ./mock.js and has the same call().
 */
export function createProvider(id, cfg = {}, { fetchFn = (...a) => globalThis.fetch(...a) } = {}) {
  if (id === 'site') {
    return {
      id: 'site', label: 'Site account', model: 'site', price: null, sample: false,
      async call(req, { signal, onDelta } = {}) {
        const res = await send(buildSiteRequest(req, { origin: cfg.origin || '' }), { fetchFn, signal, who: 'The site' });
        return readStream(res, siteAccumulator(onDelta), signal);
      },
    };
  }
  const info = PROVIDERS[id];
  if (!info) throw new ProviderError(`Unknown provider ${id}.`, 'config');
  const claude = info.kind === 'anthropic';
  const model = cfg.model || defaultModel(id);
  const listed = (MODELS[id] || []).find((m) => m.id === model) || null;
  const baseUrl = info.baseUrl || String(cfg.baseUrl || '').trim();
  const full = { ...cfg, model, baseUrl };
  const who = id === 'custom' ? (hostOf(baseUrl) || 'The service') : info.label;
  const ctx = (signal) => ({ fetchFn, signal, key: cfg.key, who, model });
  let jsonMode = cfg.jsonMode || 'schema';
  const ready = () => {
    if (id !== 'custom' && !cfg.key) throw new ProviderError(`Paste your ${info.label} key first.`, 'no-key');
    if (!model) throw new ProviderError('Name a model first.', 'no-model', 0, { plain: 'The service needs a model name.', fix: 'Type the model’s name.' });
    if (!/^https:\/\//.test(baseUrl) && !LOCAL_URL.test(baseUrl)) throw new ProviderError('The address must start with https://, or be a server on this computer (http://localhost).', 'bad-url', 0, { plain: 'That address cannot be used.', fix: 'It must start with https://, or be a server on this computer (http://localhost).' });
  };
  return {
    id, label: (listed && listed.label) || model || info.label, model, price: listed || cfg.price || null, sample: false, who,
    async call(req, { signal, onDelta } = {}) {
      ready();
      let res;
      if (claude) res = await send(buildAnthropicRequest(req, full), ctx(signal));
      else {
        try { res = await send(buildOpenAIRequest(req, { ...full, jsonMode }), ctx(signal)); }
        catch (err) {
          // Some servers do not know response_format json_schema. Fall back once to plain JSON mode; we validate anyway.
          if (!(err instanceof ProviderError) || err.status !== 400 || jsonMode !== 'schema' || !req.schema) throw err;
          jsonMode = 'object';
          res = await send(buildOpenAIRequest(req, { ...full, jsonMode }), ctx(signal));
        }
      }
      const out = await readStream(res, claude ? anthropicAccumulator(onDelta) : openaiAccumulator(onDelta), signal);
      if (out.stop === 'refusal') throw new ProviderError('The model declined this request.', 'refusal');
      return { ...out, model: out.model || model };
    },
    /** One tiny call. Resolves { model, usage } or throws ProviderError with plain, fix and detail. */
    async test({ signal } = {}) {
      ready();
      let res;
      try { res = await send(buildTestRequest(info.kind, full), ctx(signal)); }
      catch (err) {                                           // a few services refuse fewer than 16 output tokens
        if (!(err instanceof ProviderError) || err.status !== 400 || !TOKEN_FLOOR.test(err.detail || '')) throw err;
        res = await send(buildTestRequest(info.kind, full, 16), ctx(signal));
      }
      let j = null;
      try { j = await res.json(); } catch { /* an answer with no JSON still proves the key */ }
      const u = (j && j.usage) || {};
      return { model: (j && j.model) || model, usage: { input: u.input_tokens ?? u.prompt_tokens ?? 0, output: u.output_tokens ?? u.completion_tokens ?? 0, cacheRead: 0, cacheWrite: 0 } };
    },
  };
}

/**
 * The whole "paste a key" step with no page around it. Never throws (except AbortError):
 *   { ok: true, provider, model, usage, price, label, who }  |  { ok: false, provider, model, code, message, fix, detail }
 */
export async function connectKey({ key = '', provider = '', model = '', baseUrl = '', workspace = '', price = null } = {}, { fetchFn, signal } = {}) {
  const k = String(key || '').trim();
  const id = provider || detectProvider(k);
  const no = (code, message, fix, detail = '') => ({ ok: false, provider: id, model, code, message, fix, detail });
  if (k && !looksLikeKey(k)) return no('not-a-key', 'That does not look like an API key.', 'Copy the whole key from the key page and paste it again.');
  if (!id) return no('no-key', 'No key yet.', 'Paste a key.');
  if (id === 'custom' && !String(baseUrl).trim()) return no('need-address', 'This is not an Anthropic, OpenAI or OpenRouter key.', 'Give the address of the service it belongs to.');
  const p = createProvider(id, { key: k, model, baseUrl, workspace, price }, fetchFn ? { fetchFn } : undefined);
  try {
    const out = await p.test({ signal });
    return { ok: true, provider: id, model: p.model, usage: out.usage, price: p.price, label: p.label, who: p.who };
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    if (!(err instanceof ProviderError)) return no('unknown', 'The test did not finish.', 'Try again.');
    return { ...no(err.code, err.plain || err.message, err.fix || '', err.detail || ''), model: p.model, who: p.who };
  }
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
