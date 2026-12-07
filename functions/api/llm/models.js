// GET /api/llm/models: the models on offer and their prices in credits. Public.
import { route } from '../../_lib/route.js';
import { publicPrices } from '../../_lib/pricing.js';

export const onRequestGet = route(async ({ env, c }) => ({
  enabled: !!env.ANTHROPIC_API_KEY,
  models: publicPrices(env, c),
  limits: { maxBodyBytes: c.llmMaxBodyBytes, maxOutputTokens: c.llmMaxOutputTokens, perMinute: c.llmPerMinute },
}));
