// GET /api/llm/models: the models on offer and their prices in credits. Public.
import { route } from '../../_lib/route.js';
import { PRICES_SOURCE, publicPrices } from '../../_lib/pricing.js';
import { llmOn } from '../../_lib/llm.js';

export const onRequestGet = route(async ({ env, c }) => ({
  enabled: llmOn(env),                    // false: bring your own key (it stays in the browser)
  markupBps: c.llmMarkupBps,
  pricesFrom: PRICES_SOURCE,
  models: publicPrices(env, c),
  limits: { maxBodyBytes: c.llmMaxBodyBytes, maxOutputTokens: c.llmMaxOutputTokens, perMinute: c.llmPerMinute },
}));
