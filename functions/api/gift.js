// "Spread the knowledge": gifts of purchased credits. Rules: docs/platform/SPREAD.md.
//   GET  /api/gift                                       -> { enabled, rules, links }
//   POST /api/gift { to: "<account code>", credits, key, note?, turnstile? }
import { route } from '../_lib/route.js';
import { readJson } from '../_lib/http.js';
import { giftStatus, sendGift } from '../_lib/gifts.js';

export const onRequestGet = route(async ({ env, session, now, c }) => giftStatus(env, c, session, now), { auth: true });

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 3000);
  return sendGift(env, request, c, session, value, now);
}, { write: 'csrf' });
