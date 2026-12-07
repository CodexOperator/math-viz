// POST /api/invite/redeem { code, turnstile? } -> { granted, expiresAt, balances }
import { route } from '../../_lib/route.js';
import { readJson } from '../../_lib/http.js';
import { redeemInvite } from '../../_lib/invites.js';

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 3000);
  return redeemInvite(env, request, c, session, value, now);
}, { write: 'csrf' });
