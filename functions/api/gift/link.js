// POST /api/gift/link { credits, key, note?, turnstile? } -> { link, expiresAt }
// A single-use link that whoever opens first (signed in) can claim. It expires back to the sender.
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { makeGiftLink } from '../../_lib/gifts.js';

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 3000);
  return makeGiftLink(env, request, c, session, value, now);
}, { write: 'csrf' });
