// "Spread the knowledge": trial invites. Rules: docs/platform/SPREAD.md.
//   GET  /api/invite                 -> { enabled, canMint, why, left, open, redeemed, rules }
//   POST /api/invite { turnstile? }  -> { link, expiresAt, left }   (the link is shown once)
import { route } from '../_lib/route.js';
import { readJson } from '../_lib/http.js';
import { inviteStatus, mintInvite } from '../_lib/invites.js';

export const onRequestGet = route(async ({ env, session, now, c }) => inviteStatus(env, c, session, now), { auth: true });

export const onRequestPost = route(async ({ request, env, session, now, c }) => {
  const { value } = await readJson(request, 3000);
  return mintInvite(env, request, c, session, value, now);
}, { write: 'csrf' });
