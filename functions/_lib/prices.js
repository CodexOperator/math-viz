// THE price table. Nothing else in the code holds a token price.
//
// What it is: US dollars per MILLION tokens for Claude models served through Amazon Bedrock's
// `bedrock-mantle` endpoint, at the GLOBAL-endpoint rate.
//
// Sources, read on 2026-12-07:
//   https://platform.claude.com/docs/en/about-claude/pricing              (per-model table)
//   https://platform.claude.com/docs/en/build-with-claude/claude-in-amazon-bedrock   (model ids, regions)
//   https://aws.amazon.com/bedrock/pricing/                               (AWS's own price list: the bill follows THIS page)
//
// NOT VERIFIED AGAINST AWS: the AWS pricing page renders its Anthropic table with scripts and
// could not be read when this file was written. The numbers below are Anthropic's published
// per-model prices, which Bedrock's global endpoints have matched for earlier models. Before
// launch, open the AWS page, compare every row, and fix this file (or set PRICES_JSON).
//
// Regional Bedrock endpoints cost 10% more than global ones (same sources). That premium is NOT
// in this table: it is BEDROCK_PRICE_BPS in config.js (default 11000 = table x 1.10).
// What a user pays = table x BEDROCK_PRICE_BPS x LLM_MARKUP_BPS (config.js, default a flat +10%).
//
// `bedrockId` is the id sent to Bedrock. Claude Fable 5.2 is not listed: Bedrock serves it only on
// the older bedrock-runtime endpoint (InvokeModel, AWS event-stream), which this site does not call.
//
// PRICES_JSON (an environment variable holding the same shape as PROVIDERS) replaces this table
// without a deploy.

export const PRICES_SOURCE = { url: 'https://aws.amazon.com/bedrock/pricing/', read: '2026-12-07' };

export const PROVIDERS = {
  bedrock: {
    label: 'Claude on Amazon Bedrock',
    models: {
      'claude-haiku-5-5': {
        label: 'Claude Haiku 5.5', bedrockId: 'anthropic.claude-haiku-5-5',
        input: 0.10, output: 0.50, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.20, maxOutput: 128000,
        // prompts over 100k input tokens are billed at the higher tier
        tiers: [{ aboveInput: 100000, input: 0.50, output: 2.50, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1.0 }],
      },
      'claude-sonnet-5-5': { label: 'Claude Sonnet 5.5', bedrockId: 'anthropic.claude-sonnet-5-5', input: 2, output: 10, cacheRead: 0.10, cacheWrite5m: 2.5, cacheWrite1h: 4, maxOutput: 128000 },
      'claude-opus-5-5': { label: 'Claude Opus 5.5', bedrockId: 'anthropic.claude-opus-5-5', input: 4, output: 20, cacheRead: 0.20, cacheWrite5m: 5, cacheWrite1h: 8, maxOutput: 128000 },
    },
  },
};

// Other metered work (heavier renders, later). Priced per unit in US dollars; charged with the
// same hold -> capture pattern through chargeUnits() in functions/_lib/llm.js.
export const JOBS = {
  // 'render-hd': { label: 'High-detail render', unit: 'second', usdPerUnit: 0.002, maxUnits: 600 },
};
