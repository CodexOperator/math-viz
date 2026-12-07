// POST /api/gift/claim { code } -> { received, note, balances }
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { claimGift } from '../../_lib/gifts.js';

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 500);
  return claimGift(env, request, c, session, value, now);
}, { write: 'csrf' });
