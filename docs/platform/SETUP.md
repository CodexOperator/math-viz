# Setup checklist: accounts, credits, model helper

> **The account service is switched off in the repo so the site can deploy.** Cloudflare Pages reads `wrangler.jsonc` and `functions/` on every push and fails the whole deploy on a placeholder database id. Until the steps below are done, the config is kept as `wrangler.example.jsonc` and `_routes.json` routes no address to the functions. To switch on: `cp wrangler.example.jsonc wrangler.jsonc`, put the real D1 id in it, delete `_routes.json`, push.


Written 2026-12-07. Nothing here is deployed. No cloud account, key or provider app was made while building it, and no real value appears in this repo. Until the steps below are done the site behaves as it does today: the account button stays hidden.

Other pages in this folder: `ECONOMICS.md` (why the numbers are what they are), `SPREAD.md` (gift and trial rules), `api.md` (client contract), `THREAT_MODEL.md`, `LEGAL_FLAGS.md` (what to ask a lawyer, and which limits to tune), `RESEARCH.md`.

## Doppler project `math-viz`

Create one Doppler project named `math-viz` with configs `prd` (live keys) and `dev` (test keys). Put exactly these names in it. Values come from the step named in the last column.

Required for launch:

| Name | What it is | Where it comes from |
|---|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id (used by Wrangler only) | step 1 |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token: Pages edit + D1 edit (used by Wrangler only) | step 1 |
| `D1_DATABASE_ID` | id of the D1 database; copied into `wrangler.example.jsonc` (not read by the server) | step 2 |
| `SITE_ORIGIN` | the public address, e.g. `https://complexanalysis.pages.dev` | step 1 |
| `HASH_SECRET` | 32+ random characters; keys the hashes of IP addresses and card fingerprints | `openssl rand -base64 32`, once, never changed |
| `ADMIN_TOKEN` | 32+ random characters; without it `/api/admin/*` answers 404 | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` | Google sign-in | step 3 |
| `GOOGLE_CLIENT_SECRET` | Google sign-in | step 3 |
| `GITHUB_CLIENT_ID` | GitHub sign-in | step 3 |
| `GITHUB_CLIENT_SECRET` | GitHub sign-in | step 3 |
| `TURNSTILE_SITEKEY` | bot check (public) | step 4 |
| `TURNSTILE_SECRET` | bot check | step 4 |
| `STRIPE_SECRET_KEY` | Stripe restricted key | step 5 |
| `STRIPE_WEBHOOK_SECRET` | signing secret of the Stripe webhook | step 5 |
| `LLM_UPSTREAM` | the word `bedrock` (not a secret; it is the switch that turns the paid helper on) | step 6 |
| `BEDROCK_ACCESS_KEY_ID` | AWS access key of a user made only for this site | step 6 |
| `BEDROCK_SECRET_ACCESS_KEY` | its secret | step 6 |
| `BEDROCK_REGION` | AWS region, e.g. `us-east-1` | step 6 |

Optional (leave out unless needed):

| Name | When |
|---|---|
| `STRIPE_WEBHOOK_SECRET_OLD` | only while rotating the webhook secret |
| `BEDROCK_SESSION_TOKEN` | only if the AWS credentials are temporary ones |
| `ETH_RPC_1` | only if the dormant wallet sign-in is switched on and smart-contract wallets should work |
| `X_CLIENT_ID`, `X_CLIENT_SECRET`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | only if that dormant provider is added to `AUTH_PROVIDERS` |

There is no Anthropic key in this list on purpose. The server has no code that reads one. A personal key cannot be used to serve other people, even by mistake.

Getting the values from Doppler into Cloudflare (not tried; check Doppler's current docs): either Doppler's Cloudflare Pages integration, or `doppler secrets download --no-file --format json -p math-viz -c prd | wrangler pages secret bulk --project-name complexanalysis`. Do not write them to a file in the repo.

## Steps

### 1. Cloudflare

- [ ] Pages project connected to the repo (see `docs/HANDOFF.md`): branch `main`, no build command, output directory `/`.
- [ ] Note the account id → `CLOUDFLARE_ACCOUNT_ID`. Make an API token (Pages: edit, D1: edit) → `CLOUDFLARE_API_TOKEN`.
- [ ] `SITE_ORIGIN` = the production address. It is also in `wrangler.example.jsonc`; keep the two the same. Leave it unset in Preview.
- [ ] Add `.dev.vars` and `.wrangler/` to `.gitignore` (the one edit outside the platform files).
- [ ] Wrangler 4.59.1 or newer.

### 2. Database

- [ ] `wrangler d1 create mathviz` → printed id → `D1_DATABASE_ID` → paste into `wrangler.example.jsonc` (`database_id`).
- [ ] `wrangler d1 migrations apply mathviz --remote` (applies `0001_init.sql` and `0002_launch.sql`). Always pass `--local` or `--remote`.

### 3. Sign-in: Google and GitHub only

Redirect address for both: `https://<site>/auth/<provider>/callback` with `<provider>` = `google` or `github`. Use separate test apps for `http://localhost:8788`.

- [ ] Google Cloud console → Google Auth Platform → Branding (name, privacy and terms addresses) → Audience External → Data Access `openid`, `profile` only → Clients → Web application → redirect address → publish to "In production". → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
- [ ] GitHub → Settings → Developer settings → GitHub Apps → New: callback URL as above, webhooks off, no permissions, "Any account". → `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`.

Only providers named in `AUTH_PROVIDERS` (default `google,github`) exist. The others (`x`, `facebook`, `instagram`, `ethereum`) are in the code but answer 404 and show no button until they are named there and have keys.

### 4. Turnstile

- [ ] Cloudflare dashboard → Turnstile → Add widget → hostnames: the site and `localhost` → Managed. → `TURNSTILE_SITEKEY`, `TURNSTILE_SECRET`.

With both set, a check is required to start a sign-in, start a checkout, send credits, make or open a trial link.

### 5. Stripe (test mode first)

- [ ] Account. Describe the business as it is: one-off purchases of credits used for the site's own study features (grow a map, make an artifact). No subscriptions. Credits have no cash value.
- [ ] Restricted key with: Checkout Sessions write, PaymentIntents read, Charges read, Refunds write. → `STRIPE_SECRET_KEY`.
- [ ] Payment methods: cards (and Apple Pay, Google Pay, Link). Bank debits and delayed methods off.
- [ ] Webhook → `https://<site>/api/pay/webhook`, events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`, `radar.early_fraud_warning.created`. → `STRIPE_WEBHOOK_SECRET`.
- [ ] No products or prices to create. Every checkout is `mode: payment` with its own one-time amount.
- [ ] Radar: block on CVC failure; request 3D Secure when risk is not normal (consider: always).
- [ ] Receipts on for payments and refunds.
- [ ] Tax decided with an accountant (`STRIPE_TAX`, see below).

### 6. Bedrock (the paid helper's upstream)

- [ ] AWS account → Bedrock → get access to the Claude models in `functions/_lib/prices.js` in one region. → `BEDROCK_REGION`.
- [ ] IAM user made only for this site, with one policy: allow `bedrock-mantle:CreateInference` on those models. Nothing else. → `BEDROCK_ACCESS_KEY_ID`, `BEDROCK_SECRET_ACCESS_KEY`.
- [ ] AWS Budgets alarm on that account (the site's own brake is `LLM_GLOBAL_DAY_CENTS`).
- [ ] `LLM_UPSTREAM` = `bedrock`.
- [ ] Open AWS's price page (link in `functions/_lib/prices.js`) and compare every number in that file. The table was NOT checked against AWS's page (it could not be read by a script). If AWS charges list price in your region, set `BEDROCK_PRICE_BPS=10000`.
- [ ] Ask Anthropic/AWS in writing whether a credit-metered study helper is fine under their terms (`LEGAL_FLAGS.md`).

If `LLM_UPSTREAM` or any Bedrock value is missing, the helper answers `byo_key_only`: people use their own key, which stays in their browser and never reaches this server.

### 7. Timer

Pages has no cron. Call once an hour from any scheduler:

```
curl -X POST https://<site>/api/admin/sweep -H "Authorization: Bearer $ADMIN_TOKEN"
```

It releases dead holds, pays cleared bounties, returns unclaimed gift links, expires promo credit. Watch `ledgerOk` in the answer.

### 8. Go live

- [ ] `node tools/check-platform.mjs` passes on the commit being deployed.
- [ ] Terms, privacy and refund pages published; they contain the sentence shown in the account sheet (no cash value except where the law requires; no sale or trade of credits) and the 18+/US rule.
- [ ] Test mode end to end: sign in, answer the age question, buy the $10 pack (button says $10.61), see 1,000 credits, refund in the dashboard, see them go.
- [ ] One helper call: the charge equals what `x-mv-charged-micro` says.
- [ ] Live Stripe keys go in last.

## Settings that are not secrets

Each has a default in `functions/_lib/config.js`. Set one as a plain variable only to change it. Reasons for the defaults: `ECONOMICS.md`, `SPREAD.md`.

| Group | Names (default) |
|---|---|
| Sign-in | `AUTH_PROVIDERS` (`google,github`), `SESSION_IDLE_SEC`, `SESSION_ABSOLUTE_SEC`, `REAUTH_WINDOW_SEC`, `SIGNIN_PER_IP_10M` |
| Dormant providers | `FACEBOOK_MODE`, `FACEBOOK_GRAPH_VERSION`, `SIWE_CHAIN_IDS`, `SIWE_TTL_SEC`, `WALLET_ONLY_RESTRICTED`, `ETH_RPC_<chain>`, `ERC6492_VALIDATOR_<chain>` |
| Age and region | `AGE_GATE` (on; `0` is for tests only), `ADULT_AGE` (18), `ALLOWED_COUNTRIES` (`US`; `ANY` lifts it) |
| Credits and packs | `CREDITS_PER_USD` (100), `CURRENCY` (usd), `PACKS_CENTS` (`1000,2000,5000`), `MIN_PURCHASE_CENTS` (1000), `MAX_PURCHASE_CENTS` (20000), `MAX_PURCHASE_DAY_CENTS` (50000), `MAX_BALANCE_CENTS` (100000) |
| Card fee on top | `STRIPE_FEE_BPS` (290), `STRIPE_FEE_FIXED_CENTS` (30) |
| New accounts | `FIRST_PURCHASE_MAX_CENTS` (2000), `NEW_ACCOUNT_DAYS` (30), `NEW_ACCOUNT_DAY_CENTS` (10000), `CHECKOUT_PER_HOUR`, `FAILED_PAYMENTS_PER_DAY` |
| Fraud | `CLEARING_DAYS` (21), `EFW_AUTO_REFUND_MAX_CENTS` (2000) |
| Stripe extras | `STRIPE_API_VERSION`, `STRIPE_TAX`, `STRIPE_TAX_CODE`, `STRIPE_TAX_BEHAVIOR`, `STRIPE_REQUIRE_TOS`, `STRIPE_INVOICES` |
| Helper | `LLM_MARKUP_BPS` (11000 = cost × 1.10), `BEDROCK_PRICE_BPS` (11000 = regional endpoint costs list × 1.10), `LLM_MODELS`, `LLM_USER_DAY_CENTS` (2000), `LLM_GLOBAL_DAY_CENTS` (20000), `LLM_PER_MINUTE`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_MAX_BODY_BYTES`, `LLM_MAX_OPEN_HOLDS`, `LLM_HOLD_SEC`, `PRICES_JSON`, `BEDROCK_MODEL_PREFIX`, `BEDROCK_ANTHROPIC_VERSION` |
| Spread the knowledge: credits | `GIFTS` (on; `0` is the kill switch), `GIFT_MIN_CENTS` (100), `GIFT_MAX_CENTS` (1000), `GIFT_DAY_CENTS` (2000), `GIFT_MONTH_CENTS` (5000), `GIFT_IN_MONTH_CENTS` (10000), `GIFTS_PER_DAY` (5), `GIFT_SENDER_AGE_DAYS` (7), `GIFT_RECIPIENT_AGE_DAYS` (7), `GIFT_LINKS` (off; `1` turns claim links on), `GIFT_LINK_DAYS` (30), `GIFT_OPEN_LINKS` (3) |
| Spread the knowledge: trial | `TRIAL_INVITES` (on; `0` is the kill switch), `TRIAL_CENTS` (25), `TRIAL_DAYS` (14), `INVITE_DAYS` (14), `INVITES_PER_USER` (3), `INVITES_PER_DAY` (2), `INVITE_REDEEMS_PER_DAY` (50), `INVITE_REDEEM_HOURS` (24), `INVITER_AGE_DAYS` (1), `INVITER_MUST_HAVE_PAID` (on), `PROMO_BUDGET_30D_CENTS` (2000) |
| Bounty | `BOUNTY_CENTS` (1000), `BOUNTY_THRESHOLD_CENTS` (10000), `BOUNTY_EXPIRY_DAYS` (90), `BOUNTY_PER_30_DAYS` (10), `BOUNTY_LIFETIME` (100), `REFERRER_AGE_DAYS` |

## Local work (no cloud account)

```
node tools/check-platform.mjs                           # every suite plus the static checks
node --no-warnings tests/platform/dev-server.mjs 8167   # the site and the account service, in memory
# pretend sign-in: http://localhost:8167/__dev/login?as=Ada&adult=1&bought=3000
```

With Wrangler: put test values (never live ones) in `.dev.vars`, then `wrangler d1 migrations apply mathviz --local` and `wrangler pages dev . --port 8788`. Turnstile's always-pass test keys: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`. Do not run `wrangler pages deploy .` from a folder holding `.dev.vars`; deploy through Git.

## Owner calls

```
# add or remove credits, with a reason
curl -X POST https://<site>/api/admin/adjust -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" \
  -d '{"user":"<account code>","credits":10,"reason":"goodwill after outage","key":"2026-12-07-ada-1"}'
# pause sending and buying ("admin"), stop spending too ("locked"), or lift (null)
curl -X POST https://<site>/api/admin/freeze -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" -d '{"user":"<code>","state":"admin"}'
```

Refunds are made in the Stripe dashboard; the code takes the credits back, following them to people they were sent to. A lost dispute leaves the account frozen until you lift it.
