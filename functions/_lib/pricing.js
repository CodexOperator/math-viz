// The price table, as data. To add a model, a provider or a new kind of metered job, add rows here.
//
// Token prices are the provider's list prices in US dollars per million tokens, read from
// https://platform.claude.com/docs/en/about-claude/pricing on 2026-12-07. They change: check them
// before launch and whenever a model is added. What a user pays is list price x LLM_MARKUP_BPS.
//
// PRICES_JSON (an environment variable holding the same shape as PROVIDERS) replaces this table
// without a deploy.

export const PROVIDERS = {
  anthropic: {
    label: 'Anthropic',
    keyEnv: 'ANTHROPIC_API_KEY',
    models: {
      'claude-haiku-5-5': {
        label: 'Claude Haiku 5.5', input: 0.10, output: 0.50, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.20, maxOutput: 128000,
        // prompts over 100k input tokens are billed at the higher tier
        tiers: [{ aboveInput: 100000, input: 0.50, output: 2.50, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1.0 }],
      },
      'claude-sonnet-5-5': { label: 'Claude Sonnet 5.5', input: 2, output: 10, cacheRead: 0.10, cacheWrite5m: 2.5, cacheWrite1h: 4, maxOutput: 128000 },
      'claude-opus-5-5': { label: 'Claude Opus 5.5', input: 4, output: 20, cacheRead: 0.20, cacheWrite5m: 5, cacheWrite1h: 8, maxOutput: 128000 },
      'claude-fable-5-2': { label: 'Claude Fable 5.2', input: 8, output: 40, cacheRead: 0.20, cacheWrite5m: 10, cacheWrite1h: 16, maxOutput: 128000 },
    },
  },
};

// Other metered work (heavier renders, later). Priced per unit in US dollars; charged with the
// same hold -> capture pattern through chargeUnits() in functions/_lib/llm.js.
export const JOBS = {
  // 'render-hd': { label: 'High-detail render', unit: 'second', usdPerUnit: 0.002, maxUnits: 600 },
};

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
  const prov = table[provider || 'anthropic'];
  if (!prov || !prov.models || !Object.prototype.hasOwnProperty.call(prov.models, model)) return null;
  return { provider: provider || 'anthropic', providerInfo: prov, id: model, ...prov.models[model] };
}

function rates(model, inputTokens) {
  let r = model;
  for (const t of model.tiers || []) if (inputTokens > t.aboveInput) r = { ...model, ...t };
  return r;
}

// Micro-credits for dollars: usd x creditsPerUsd x 1e6. Always rounded UP, so rounding never
// undercharges; the markup is in basis points (13000 = x1.30).
function toMicro(c, usd) {
  return Math.ceil((usd * c.creditsPerUsd * 1e6 * c.llmMarkupBps) / 10000 - 1e-9);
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
      const credits = (usd) => Math.round(usd * c.creditsPerUsd * c.llmMarkupBps / 100) / 100;
      out.push({ provider: pid, model: id, label: m.label || id, creditsPerMTokIn: credits(m.input), creditsPerMTokOut: credits(m.output), maxOutput: Math.min(m.maxOutput || c.llmMaxOutputTokens, c.llmMaxOutputTokens) });
    }
  }
  return out;
}
