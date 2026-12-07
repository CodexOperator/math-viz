// Turns the price table (prices.js) and the provider's usage numbers into micro-credits.
// The table lives in prices.js and the multipliers in config.js; this file holds no numbers.

import { PROVIDERS } from './prices.js';

export { PROVIDERS, JOBS, PRICES_SOURCE } from './prices.js';

export const DEFAULT_PROVIDER = 'bedrock';

export function priceTable(env) {
  if (env && typeof env.PRICES_JSON === 'string' && env.PRICES_JSON.trim()) {
    try {
      const t = JSON.parse(env.PRICES_JSON);
      if (t && typeof t === 'object') return t;
    } catch { /* fall through to the built-in table */ }
  }
  return PROVIDERS;
}

export function findModel(env, provider, model) {
  const table = priceTable(env);
  const pid = provider || DEFAULT_PROVIDER;
  const prov = Object.prototype.hasOwnProperty.call(table, pid) ? table[pid] : null;
  if (!prov || !prov.models || !Object.prototype.hasOwnProperty.call(prov.models, model)) return null;
  return { provider: pid, providerInfo: prov, id: model, ...prov.models[model] };
}

function rates(model, inputTokens) {
  let r = model;
  for (const t of model.tiers || []) if (inputTokens > t.aboveInput) r = { ...model, ...t };
  return r;
}

// The one multiplier between a table price and what a user pays:
// (what the site pays relative to the table) x (the flat markup), both in basis points.
// 11000 x 11000 = x1.21 of the global list price = x1.10 of the site's regional cost.
export const priceFactor = (c) => (c.upstreamPriceBps * c.llmMarkupBps) / 1e8;

// Micro-credits for table dollars. Always rounded UP, so rounding never undercharges.
function toMicro(c, usd) {
  const x = usd * c.creditsPerUsd * 1e6 * priceFactor(c);
  return Math.ceil(x - Math.max(1e-9, x * 1e-12));   // the slack only absorbs floating-point noise (far less than one micro-credit)
}

// What a finished call costs, from the provider's own usage numbers.
export function costMicro(c, model, usage) {
  const u = usage || {};
  const n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const input = n(u.input_tokens); const read = n(u.cache_read_input_tokens); const write = n(u.cache_creation_input_tokens);
  const output = n(u.output_tokens);
  const cc = u.cache_creation || {};
  const w5 = n(cc.ephemeral_5m_input_tokens); const w1 = n(cc.ephemeral_1h_input_tokens);
  const r = rates(model, input + read + write);
  // if the 5-minute / 1-hour split is missing, the dearer rate is assumed
  const writeUsd = (w5 + w1 === write) ? w5 * r.cacheWrite5m + w1 * r.cacheWrite1h : write * r.cacheWrite1h;
  const usd = (input * r.input + read * r.cacheRead + writeUsd + output * r.output) / 1e6;
  return toMicro(c, usd);
}

// The most a call can cost: every input token at the dearest input rate, every allowed output token.
export function maxCostMicro(c, model, inputTokensBound, maxTokens) {
  const all = [model, ...(model.tiers || []).map((t) => ({ ...model, ...t }))];
  const inRate = Math.max(...all.map((r) => Math.max(r.input, r.cacheWrite1h || 0, r.cacheWrite5m || 0)));
  const outRate = Math.max(...all.map((r) => r.output));
  return toMicro(c, (inputTokensBound * inRate + maxTokens * outRate) / 1e6);
}

// For the client: what each model costs in credits per million tokens, markup included.
export function publicPrices(env, c) {
  const out = [];
  for (const [pid, prov] of Object.entries(priceTable(env))) {
    for (const [id, m] of Object.entries(prov.models || {})) {
      if (c.llmModels && !c.llmModels.includes(id)) continue;
      const credits = (usd) => Math.round(usd * c.creditsPerUsd * priceFactor(c) * 100) / 100;
      out.push({ provider: pid, model: id, label: m.label || id, creditsPerMTokIn: credits(m.input), creditsPerMTokOut: credits(m.output), maxOutput: Math.min(m.maxOutput || c.llmMaxOutputTokens, c.llmMaxOutputTokens) });
    }
  }
  return out;
}
