// POST /api/llm: the metered model call. Contract in docs/platform/api.md.
import { route } from '../_lib/route.js';
import { readJson } from '../_lib/http.js';
import { proxy } from '../_lib/llm.js';

export const onRequestPost = route(async ({ context, request, session, now, c }) => {
  const raw = await readJson(request, c.llmMaxBodyBytes);
  return proxy(context, session, raw, now);
}, { write: 'csrf' });
