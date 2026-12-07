// GET /api/referral: the user's referral link and how their referrals stand. No names are shown.
import { route } from '../_lib/route.js';
import { siteOrigin } from '../_lib/config.js';

export const onRequestGet = route(async ({ request, env, session, c }) => {
  const rows = await env.DB.prepare('SELECT state, COUNT(*) AS n FROM referrals WHERE referrer_id = ? GROUP BY state').bind(session.userId).all();
  const counts = { pending: 0, qualified: 0, paid: 0, void: 0 };
  for (const r of rows.results) counts[r.state] = r.n;
  return {
    code: session.user.code,
    link: `${siteOrigin(env, request)}/?ref=${session.user.code}`,
    counts,
    rules: { rewardCredits: c.bountyMicro / 1e6, thresholdCents: c.bountyThresholdCents, clearingDays: c.clearingSec / 86400, per30Days: c.bountyPer30d, levels: 1, promo: true },
  };
}, { auth: true });
