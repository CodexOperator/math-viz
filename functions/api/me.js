// GET /api/me: who is signed in, what they have, and what the sign-in sheet may offer.

import { route } from '../_lib/route.js';
import { providerFlags, OAUTH } from '../_lib/oauth.js';
import { turnstileOn } from '../_lib/guardrails.js';
import { recentlyReauthed } from '../_lib/session.js';
import { listIdentities } from '../_lib/users.js';
import { expirePromo, getBalances, isTrialAccount, returnGiftLinks, sweepExpiredHolds } from '../_lib/ledger.js';
import { packs, settleDue, stripeReady } from '../_lib/stripe.js';
import { walletOn } from '../_lib/config.js';
import { llmOn } from '../_lib/llm.js';
import { giftRules } from '../_lib/gifts.js';
import { regionAllowed } from '../_lib/age.js';

export const onRequestGet = route(async ({ request, env, session, now, c }) => {
  const flags = providerFlags(env);
  const base = {
    platform: 1,
    providers: Object.entries(OAUTH).filter(([id]) => flags[id]).map(([id, p]) => ({ id, label: p.label, professionalOnly: !!p.professionalOnly })),
    wallet: { enabled: walletOn(env), chainIds: c.siweChainIds },
    turnstileSitekey: turnstileOn(env) ? env.TURNSTILE_SITEKEY : null,
    payments: stripeReady(env) ? packs(env) : null,
    llm: llmOn(env),                       // false: the site pays for no model calls; use your own key
    features: { gifts: c.giftsOn, giftLinks: c.giftsOn && c.giftLinksOn, invites: c.invitesOn, referral: c.bountyMicro > 0 },
    // the paid side is for adults in the listed countries; `region` false means this visitor is outside them
    age: { required: c.ageGate, adultAge: c.adultAge }, region: regionAllowed(request, c),
    unit: { microPerCredit: 1_000_000, creditsPerUsd: c.creditsPerUsd },
  };
  if (!session) return { ...base, signedIn: false };
  await sweepExpiredHolds(env.DB, now, 5, session.userId);
  await expirePromo(env.DB, now, { userId: session.userId, limit: 5 });
  await returnGiftLinks(env.DB, now, { userId: session.userId, limit: 5 });
  await settleDue(env, now, session.userId);
  return {
    ...base,
    signedIn: true,
    csrf: session.csrf,
    user: { name: session.user.name, code: session.user.code, createdAt: session.user.createdAt, frozen: session.user.frozen || null, adult: !c.ageGate || session.user.adult, trial: await isTrialAccount(env.DB, session.userId) },
    identities: await listIdentities(env, session.userId),
    confirmedRecently: recentlyReauthed(env, session, now),
    balances: await getBalances(env.DB, session.userId, now),
    firstPurchase: !(await env.DB.prepare("SELECT 1 AS x FROM purchases WHERE user_id = ? AND status = 'paid' LIMIT 1").bind(session.userId).first()),
    limits: { giftMin: c.giftMinMicro, giftMax: c.giftMaxMicro, giftDay: c.giftDayMicro, giftMonth: c.giftMonthMicro, clearingDays: c.clearingSec / 86400, bounty: c.bountyMicro, bountyThresholdCents: c.bountyThresholdCents, gift: giftRules(c) },
  };
});
