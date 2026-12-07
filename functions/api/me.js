// GET /api/me: who is signed in, what they have, and what the sign-in sheet may offer.

import { route } from '../_lib/route.js';
import { providerFlags, OAUTH } from '../_lib/oauth.js';
import { turnstileOn } from '../_lib/guardrails.js';
import { recentlyReauthed } from '../_lib/session.js';
import { listIdentities } from '../_lib/users.js';
import { getBalances, sweepExpiredHolds } from '../_lib/ledger.js';
import { packs, settleDue, stripeReady } from '../_lib/stripe.js';

export const onRequestGet = route(async ({ env, session, now, c }) => {
  const flags = providerFlags(env);
  const base = {
    platform: 1,
    providers: Object.entries(OAUTH).filter(([id]) => flags[id]).map(([id, p]) => ({ id, label: p.label, professionalOnly: !!p.professionalOnly })),
    wallet: { enabled: env.SIWE !== '0', chainIds: c.siweChainIds },
    turnstileSitekey: turnstileOn(env) ? env.TURNSTILE_SITEKEY : null,
    payments: stripeReady(env) ? packs(env) : null,
    llm: !!env.ANTHROPIC_API_KEY,
    unit: { microPerCredit: 1_000_000, creditsPerUsd: c.creditsPerUsd },
  };
  if (!session) return { ...base, signedIn: false };
  await sweepExpiredHolds(env.DB, now, 5, session.userId);
  await settleDue(env, now, session.userId);
  return {
    ...base,
    signedIn: true,
    csrf: session.csrf,
    user: { name: session.user.name, code: session.user.code, createdAt: session.user.createdAt, frozen: session.user.frozen || null },
    identities: await listIdentities(env, session.userId),
    confirmedRecently: recentlyReauthed(env, session, now),
    balances: await getBalances(env.DB, session.userId, now),
    limits: { giftMin: c.giftMinMicro, giftDay: c.giftDayMicro, giftMonth: c.giftMonthMicro, clearingDays: c.clearingSec / 86400, bounty: c.bountyMicro, bountyThresholdCents: c.bountyThresholdCents },
  };
});
