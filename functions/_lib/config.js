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

    // Purchases
    currency: (env && env.CURRENCY) || 'usd',
    packsCents: list(env, 'PACKS_CENTS', ['500', '1000', '2000', '5000']).map(Number).filter((n) => n > 0),
    minPurchaseCents: int(env, 'MIN_PURCHASE_CENTS', 500, 50),
    maxPurchaseCents: int(env, 'MAX_PURCHASE_CENTS', 20000, 100),
    maxPurchaseDayCents: int(env, 'MAX_PURCHASE_DAY_CENTS', 50000, 100),
    clearingSec: int(env, 'CLEARING_DAYS', 21, 0, 180) * day,
    checkoutPerHour: int(env, 'CHECKOUT_PER_HOUR', 6, 1),
    failedPaymentsPerDay: int(env, 'FAILED_PAYMENTS_PER_DAY', 3, 1),

    // Gifts (only from cleared, purchased credits)
    giftMinMicro: int(env, 'GIFT_MIN_CENTS', 100, 1) * microPerCent,
    giftDayMicro: int(env, 'GIFT_DAY_CENTS', 2000, 0) * microPerCent,
    giftMonthMicro: int(env, 'GIFT_MONTH_CENTS', 10000, 0) * microPerCent,
    giftSenderAgeSec: int(env, 'GIFT_SENDER_AGE_DAYS', 7, 0) * day,
    giftRecipientAgeSec: int(env, 'GIFT_RECIPIENT_AGE_DAYS', 7, 0) * day,
    giftsPerDay: int(env, 'GIFTS_PER_DAY', 5, 1),

    // Referral bounty: one level, once per referee
    bountyThresholdCents: int(env, 'BOUNTY_THRESHOLD_CENTS', 500, 0),   // the purchase must be MORE than this
    bountyMicro: int(env, 'BOUNTY_CENTS', 500, 0) * microPerCent,
    bountyPer30d: int(env, 'BOUNTY_PER_30_DAYS', 10, 0),
    bountyLifetime: int(env, 'BOUNTY_LIFETIME', 100, 0),
    referrerAgeSec: int(env, 'REFERRER_AGE_DAYS', 1, 0) * day,

    // LLM proxy
    llmMarkupBps: int(env, 'LLM_MARKUP_BPS', 13000, 10000, 100000),     // 13000 = cost x 1.30
    llmMaxBodyBytes: int(env, 'LLM_MAX_BODY_BYTES', 400_000, 1000),
    llmMaxOutputTokens: int(env, 'LLM_MAX_OUTPUT_TOKENS', 16000, 1),
    llmPerMinute: int(env, 'LLM_PER_MINUTE', 20, 1),
    llmUserDayMicro: int(env, 'LLM_USER_DAY_CENTS', 2000, 1) * microPerCent,
    llmGlobalDayMicro: int(env, 'LLM_GLOBAL_DAY_CENTS', 20000, 1) * microPerCent,
    llmMaxOpenHolds: int(env, 'LLM_MAX_OPEN_HOLDS', 3, 1),
    llmHoldSec: int(env, 'LLM_HOLD_SEC', 900, 60),
    llmModels: list(env, 'LLM_MODELS', null),                          // null = every model in the pricing table

    // Sign in with Ethereum
    siweChainIds: list(env, 'SIWE_CHAIN_IDS', ['1']).map(Number).filter((n) => n > 0),
    siweTtlSec: int(env, 'SIWE_TTL_SEC', 300, 60, 900),
    walletOnlyRestricted: (env && env.WALLET_ONLY_RESTRICTED) !== '0',  // wallet-only accounts: no bounty, no gifts in

    // Rate limits on sign-in
    signinPerIp10m: int(env, 'SIGNIN_PER_IP_10M', 20, 1),
  };
}

export function siteOrigin(env, request) {
  const fixed = env && typeof env.SITE_ORIGIN === 'string' && env.SITE_ORIGIN.trim();
  if (fixed) return fixed.replace(/\/+$/, '');
  return new URL(request.url).origin;
}
