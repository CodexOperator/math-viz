// POST /api/gift/cancel { id }: take back a gift link nobody has claimed.
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { cancelGiftLink } from '../../_lib/gifts.js';

export const onRequestPost = route(async ({ request, env, session, now }) => {
  const { value } = await readJson(request, 500);
  return cancelGiftLink(env, session, value, now);
}, { write: 'csrf' });
