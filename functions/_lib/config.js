// Every tunable number in one place. Each reads an environment variable of the same name and
// falls back to the default here. docs/platform/SETUP.md lists them for the owner.

export const MICRO = 1_000_000;          // micro-credits in one credit

function int(env, name, dflt, min, max) {
  const raw = env && env[name];
  if (raw == null || raw === '') return dflt;
  const n = Number(raw);
  if (!Number.isFinite(n) || Math.floor(n) !== n) return dflt;
  if (min != null && n < min) return min;
  if (max != null && n > max) return max;
  return n;
}

function list(env, name, dflt) {
  const raw = env && env[name];
  if (typeof raw !== 'string' || !raw.trim()) return dflt;
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function cfg(env) {
  const creditsPerUsd = int(env, 'CREDITS_PER_USD', 100, 1, 100000);   // 1 credit = 1 cent by default
  const microPerCent = (creditsPerUsd * MICRO) / 100;
  const day = 86400;
  return {
    creditsPerUsd,
    microPerCent,                                                      // micro-credits per US cent
    usdToMicro: (usd) => Math.round(usd * creditsPerUsd * MICRO),

    // Sessions
    sessionIdleSec: int(env, 'SESSION_IDLE_SEC', 14 * day, 300),
    sessionAbsoluteSec: int(env, 'SESSION_ABSOLUTE_SEC', 60 * day, 300),
    reauthWindowSec: int(env, 'REAUTH_WINDOW_SEC', 600, 60),
    authTxSec: 600,

    // Sign-in. Launch: Google and GitHub only. The other providers (x, facebook, instagram, and
    // 'ethereum' for wallets) stay in the code and are switched on by naming them here.
    authProviders: list(env, 'AUTH_PROVIDERS', ['google', 'github']).map((s) => s.toLowerCase()),

    // Who may use the paid side (accounts, purchases, gifts, invites, the metered proxy): adults,
    // in the listed countries. AGE_GATE=0 switches the age screen off (tests only: leave it on).
    // ALLOWED_COUNTRIES is a comma list of ISO codes checked against Cloudflare's country header;
    // 'ANY' allows every country. Study content needs no account and is never gated.
    ageGate: !(env && env.AGE_GATE === '0'),
    adultAge: int(env, 'ADULT_AGE', 18, 13, 25),
    countries: list(env, 'ALLOWED_COUNTRIES', ['US']).map((s) => s.toUpperCase()),

    // Purchases. One-off payments only. Reasoning for the defaults: docs/platform/ECONOMICS.md.
    //   A pack is a number of credits; the buyer pays that plus Stripe's fee, shown as one all-in
    //   price: $10 / $20 / $50 of credits cost $10.61 / $20.91 / $51.80. So the site keeps the whole
    //   markup share of what is spent (1 - 1/1.10 = 9.09%) and no pack loses money. No $5 pack.
    currency: (env && env.CURRENCY) || 'usd',
    packsCents: list(env, 'PACKS_CENTS', ['1000', '2000', '5000']).map(Number).filter((n) => n > 0),   // credits, in cents
    minPurchaseCents: int(env, 'MIN_PURCHASE_CENTS', 1000, 50),
    maxPurchaseCents: int(env, 'MAX_PURCHASE_CENTS', 20000, 100),
    maxPurchaseDayCents: int(env, 'MAX_PURCHASE_DAY_CENTS', 50000, 100),
    stripeFeeBps: int(env, 'STRIPE_FEE_BPS', 290, 0, 2000),                    // added on top; 0 and 0 = the site absorbs the fee
    stripeFeeFixedCents: int(env, 'STRIPE_FEE_FIXED_CENTS', 30, 0, 500),
    //   New accounts: the first purchase is one of the small packs, and at most $100 a day for the
    //   first 30 days. This bounds what a stolen card can buy before anyone notices.
    firstPurchaseMaxCents: int(env, 'FIRST_PURCHASE_MAX_CENTS', 2000, 50),
    newAccountSec: int(env, 'NEW_ACCOUNT_DAYS', 30, 0, 365) * day,
    newAccountDayCents: int(env, 'NEW_ACCOUNT_DAY_CENTS', 10000, 100),
    maxBalanceMicro: int(env, 'MAX_BALANCE_CENTS', 100000, 100) * microPerCent,   // $1,000 of credits per account, however they arrive
    //   On an early fraud warning from Stripe, purchases up to this size are refunded at once
    //   (a refund is cheaper than the dispute that would follow). 0 switches it off.
    efwRefundMaxCents: int(env, 'EFW_AUTO_REFUND_MAX_CENTS', 2000, 0),
    //   Clearing: bought credits can be SPENT at once (under the daily spend cap) but cannot be
    //   gifted, and earn nobody a referral reward, until the payment has stood this long. 21 days
    //   covers most fraud disputes; they can still arrive for about 120 days, which is why a late
    //   refund or dispute also takes gifts and rewards back.
    clearingSec: int(env, 'CLEARING_DAYS', 21, 0, 180) * day,
    checkoutPerHour: int(env, 'CHECKOUT_PER_HOUR', 6, 1),
    failedPaymentsPerDay: int(env, 'FAILED_PAYMENTS_PER_DAY', 3, 1),

    // "Spread the knowledge", part 1: gifts. ON at launch; GIFTS=0 is the one kill switch (it
    // stops sending, link-making and claiming at once; unclaimed links then expire back to their
    // senders). Only credits the sender BOUGHT, past the clearing period, can be gifted; a gift
    // cannot be gifted on. Every limit below is here so it can be tuned from legal advice.
    giftsOn: !(env && env.GIFTS === '0'),
    giftMinMicro: int(env, 'GIFT_MIN_CENTS', 100, 1) * microPerCent,
    giftMaxMicro: int(env, 'GIFT_MAX_CENTS', 1000, 1) * microPerCent,          // one gift: at most $10 of credits
    giftDayMicro: int(env, 'GIFT_DAY_CENTS', 2000, 0) * microPerCent,          // per sender per day
    giftMonthMicro: int(env, 'GIFT_MONTH_CENTS', 5000, 0) * microPerCent,      // per sender per 30 days
    giftInMonthMicro: int(env, 'GIFT_IN_MONTH_CENTS', 10000, 0) * microPerCent, // per RECIPIENT per 30 days
    giftSenderAgeSec: int(env, 'GIFT_SENDER_AGE_DAYS', 7, 0) * day,
    giftRecipientAgeSec: int(env, 'GIFT_RECIPIENT_AGE_DAYS', 7, 0) * day,      // direct gifts only; a link can be claimed by a new account
    giftsPerDay: int(env, 'GIFTS_PER_DAY', 5, 1),
    // Claim links (a gift to whoever opens a single-use link first) are built but OFF: at launch a
    // gift goes to a named, existing account only. GIFT_LINKS=1 switches them on.
    giftLinksOn: !!env && env.GIFT_LINKS === '1',
    giftLinkSec: int(env, 'GIFT_LINK_DAYS', 30, 1, 90) * day,                  // an unclaimed link returns to the sender
    giftOpenLinks: int(env, 'GIFT_OPEN_LINKS', 3, 0, 100),                     // unclaimed links one sender may have at once

    // "Spread the knowledge", part 2: trial invites. ON unless TRIAL_INVITES=0. A signed-in user who has
    // paid at least once can mint a few invites; whoever redeems one on a NEW account gets a small
    // promo allowance that expires. The allowance is drawn from sys:promo, inside a site budget.
    invitesOn: !(env && env.TRIAL_INVITES === '0'),
    trialMicro: int(env, 'TRIAL_CENTS', 25, 1, 1000) * microPerCent,           // 25 credits
    trialSec: int(env, 'TRIAL_DAYS', 14, 1, 365) * day,                        // the allowance expires
    inviteSec: int(env, 'INVITE_DAYS', 14, 1, 365) * day,                      // an unredeemed invite expires
    invitesPerUser: int(env, 'INVITES_PER_USER', 3, 0, 1000),                  // lifetime, per inviter
    invitesPerDay: int(env, 'INVITES_PER_DAY', 2, 0, 1000),                    // per inviter
    inviteRedeemsPerDay: int(env, 'INVITE_REDEEMS_PER_DAY', 50, 0),            // whole site
    inviteRedeemWindowSec: int(env, 'INVITE_REDEEM_HOURS', 24, 1, 720) * 3600, // only accounts this new can redeem
    inviterAgeSec: int(env, 'INVITER_AGE_DAYS', 1, 0) * day,
    inviterMustHavePaid: !(env && env.INVITER_MUST_HAVE_PAID === '0'),
    promoBudget30dMicro: int(env, 'PROMO_BUDGET_30D_CENTS', 2000, 0) * microPerCent,   // $20 of trial credit per 30 days

    // Referral reward: one level, once per referred person, paid in promo credit (spend-only,
    // expires). $10 of promo credit costs the site about $9.09 at the provider when it is spent,
    // and the site keeps 9.09% of what a customer spends, so the reward is covered once the
    // referred person's cleared purchases reach $100. See docs/platform/ECONOMICS.md.
    bountyThresholdCents: int(env, 'BOUNTY_THRESHOLD_CENTS', 10000, 0),   // the referred person's cleared purchases must total AT LEAST this
    bountyMicro: int(env, 'BOUNTY_CENTS', 1000, 0) * microPerCent,
    bountySec: int(env, 'BOUNTY_EXPIRY_DAYS', 90, 1, 3650) * day,         // the reward expires if unused
    bountyPer30d: int(env, 'BOUNTY_PER_30_DAYS', 10, 0),
    bountyLifetime: int(env, 'BOUNTY_LIFETIME', 100, 0),
    referrerAgeSec: int(env, 'REFERRER_AGE_DAYS', 1, 0) * day,

    // LLM proxy. THE price rule, in one place: a user pays what the provider charges the site,
    // times LLM_MARKUP_BPS. 11000 = cost x 1.10, a flat 10% markup.
    llmMarkupBps: int(env, 'LLM_MARKUP_BPS', 11000, 10000, 100000),
    llmUpstream: ((env && env.LLM_UPSTREAM) || '').trim().toLowerCase(),   // 'bedrock' or nothing (bring your own key)
    // What the site pays relative to the price table. The table holds AWS's global-endpoint
    // prices; a regional Bedrock endpoint costs 10% more, so the default assumes regional.
    upstreamPriceBps: int(env, 'BEDROCK_PRICE_BPS', 11000, 10000, 100000),
    llmMaxBodyBytes: int(env, 'LLM_MAX_BODY_BYTES', 400_000, 1000),
    llmMaxOutputTokens: int(env, 'LLM_MAX_OUTPUT_TOKENS', 16000, 1),
    llmPerMinute: int(env, 'LLM_PER_MINUTE', 20, 1),
    llmUserDayMicro: int(env, 'LLM_USER_DAY_CENTS', 2000, 1) * microPerCent,
    llmGlobalDayMicro: int(env, 'LLM_GLOBAL_DAY_CENTS', 20000, 1) * microPerCent,
    llmMaxOpenHolds: int(env, 'LLM_MAX_OPEN_HOLDS', 3, 1),
    llmHoldSec: int(env, 'LLM_HOLD_SEC', 900, 60),
    llmModels: list(env, 'LLM_MODELS', null),                          // null = every model in the pricing table

    // Sign in with Ethereum (only when 'ethereum' is in AUTH_PROVIDERS)
    siweChainIds: list(env, 'SIWE_CHAIN_IDS', ['1']).map(Number).filter((n) => n > 0),
    siweTtlSec: int(env, 'SIWE_TTL_SEC', 300, 60, 900),
    walletOnlyRestricted: (env && env.WALLET_ONLY_RESTRICTED) !== '0',  // wallet-only accounts: no bounty, no gifts in

    // Rate limits on sign-in
    signinPerIp10m: int(env, 'SIGNIN_PER_IP_10M', 20, 1),
  };
}

export const providerOn = (env, id) => cfg(env).authProviders.includes(id);
export const walletOn = (env) => providerOn(env, 'ethereum');

export function siteOrigin(env, request) {
  const fixed = env && typeof env.SITE_ORIGIN === 'string' && env.SITE_ORIGIN.trim();
  if (fixed) return fixed.replace(/\/+$/, '');
  return new URL(request.url).origin;
}
