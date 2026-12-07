# Setting up accounts, credits and the model proxy

Written 2026-12-07. Nothing in this folder has been deployed. No cloud account, key or provider app was created while building it. This page is the list of things only the owner can do.

Read `LEGAL_FLAGS.md` before step 6 (Stripe). Taking money is the step that cannot be undone casually.

The pieces:

- `functions/` Cloudflare Pages Functions (the server).
- `migrations/` the D1 database schema.
- `js/account/`, `css/account.css` the account button and sheet.
- `tests/platform/`, `tools/check-platform.mjs` the tests (`node tools/check-platform.mjs`).
- `docs/platform/` this folder: `api.md` (client contract), `THREAT_MODEL.md`, `LEGAL_FLAGS.md`, `RESEARCH.md` (sources).

Until the steps below are done the site behaves exactly as it does today: the account button stays hidden.

## 0. Decisions to make first

| Decision | Default in the code | Where |
|---|---|---|
| Price of a credit | 100 credits per US dollar | `CREDITS_PER_USD` |
| Packs | $5, $10, $20, $50; custom $5 to $200 | `PACKS_CENTS`, `MIN_PURCHASE_CENTS`, `MAX_PURCHASE_CENTS` |
| Most one account may buy in a day | $500 | `MAX_PURCHASE_DAY_CENTS` |
| Clearing period before bought credits can be gifted or earn a bounty | 21 days | `CLEARING_DAYS` (see THREAT_MODEL.md for why, and why no number is fully safe) |
| Markup on model list prices | 30% | `LLM_MARKUP_BPS` (13000 = ×1.30). It must cover Stripe fees, tax handling, failed calls and disputes |
| Which models to offer | all four in `functions/_lib/pricing.js` | `LLM_MODELS` (comma list) |
| Daily model budget, per user and for the whole site | $20 and $200 of credits | `LLM_USER_DAY_CENTS`, `LLM_GLOBAL_DAY_CENTS` |
| Gift limits | min 1 credit-dollar, $20 a day, $100 a month, 5 gifts a day, both accounts 7 days old | `GIFT_*` |
| Bounty | $5 of credits when a referee's first purchase over $5 clears; 10 per referrer per 30 days; 100 lifetime | `BOUNTY_*` |
| Wallet-only accounts | cannot earn a referrer a bounty and cannot receive gifts | `WALLET_ONLY_RESTRICTED` (`0` turns the rule off) |
| Which sign-ins to offer | whichever have keys set | see step 5. Recommended to start: Google and GitHub. Instagram: see `RESEARCH.md` before bothering |
| Facebook mode | `oidc` | `FACEBOOK_MODE`. Choose before launch and never change it |
| Refund policy, terms, privacy policy, minimum age | none written | LEGAL_FLAGS.md |
| Free plan or Workers Paid ($5 a month) | untested on either | step 1 |

## 1. Cloudflare Pages project

The handoff (`docs/HANDOFF.md`, "Cloudflare") covers connecting the project to GitHub: production branch `main`, no framework, no build command, output directory `/`.

Then:

1. **Plan.** The Free plan allows 10 ms of CPU per request and 50 subrequests. Wallet signature checking costs about 2 ms on a laptop (measured in Node, not on Workers). Everything else is I/O. It should fit, but it is unmeasured on Cloudflare: watch the first days, and move to Workers Paid if you see "exceeded CPU" errors.
2. **Functions are picked up automatically** from `functions/`. Because there is no `functions/_middleware.js` at the top level, only `/api/*`, `/auth/*` and `/js/account/probe/*` invoke a Function. Every other request is a plain static file and costs nothing.
3. **`wrangler.jsonc` becomes the source of truth** for bindings once it is in the repo (the dashboard fields go read-only). Edit `name` if your project is not called `complexanalysis`.
4. **Add `.dev.vars` and `.wrangler/` to `.gitignore`.** The repo has no such entries today. This is the one edit outside the platform files that must happen before anyone types a secret on this machine.
5. Know that the output directory is the repo root, so Cloudflare also serves `functions/*.js`, `migrations/`, `tests/` and `docs/` as files. They contain no secrets. If you prefer them private, add a build step that copies only the site into a `dist` folder; that is a change to the no-build rule, so it is left to you.

Install Wrangler when you are ready (`npm i -g wrangler`, version 4.59.1 or newer: older ones have CVE-2026-0933). `wrangler login` opens a browser.

## 2. Database (D1)

```
wrangler d1 create mathviz
```

Copy the printed `database_id` into `wrangler.jsonc`. Then:

```
wrangler d1 migrations apply mathviz --local     # your machine
wrangler d1 migrations apply mathviz --remote    # production (do this before the first deploy that has secrets)
```

Always pass `--local` or `--remote`. D1 Free: 500 MB, 5 million row reads and 100,000 row writes a day; when the cap is reached queries fail until the next day. A signed-in page view costs a handful of reads; a model call about 15 writes.

Backups: D1 has Time Travel (point-in-time restore, 30 days on paid, 7 on free). The ledger is append-only, so a restore loses the newest rows but cannot corrupt older ones. Decide who may run `wrangler d1` against production.

## 3. KV (optional)

Only caches Google's and Facebook's public signing keys for an hour. Skip it at first. To add: `wrangler kv namespace create KV`, then uncomment `kv_namespaces` in `wrangler.jsonc`.

Durable Objects are **not** used. A Pages project cannot define one (it needs a second Worker), and D1's atomic batch plus a per-user version number does the job; `RESEARCH.md` explains the choice.

## 4. Secrets and variables

Secrets go in with `wrangler pages secret put NAME --project-name complexanalysis` (or dashboard: Workers & Pages → the project → Settings → Variables and Secrets → type "Secret"). Set them for Production and, with different values, for Preview. Plain variables go in `wrangler.jsonc` → `vars`.

**Required for anything to switch on**

| Name | Kind | What |
|---|---|---|
| `DB` | binding | the D1 database (step 2) |
| `HASH_SECRET` | secret | 32+ random characters. Keys the hashes of IP addresses and card fingerprints. Generate: `openssl rand -base64 32`. Never change it later, or self-referral checks lose their memory |
| `SITE_ORIGIN` | var | `https://complexanalysis.pages.dev` (or your domain). Fixes the redirect addresses and the wallet message's domain. Leave it unset in Preview so preview hosts use their own address |

**Sign-in providers** (each pair switches that button on)

| Names | Kind |
|---|---|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | var, secret |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | var, secret |
| `X_CLIENT_ID`, `X_CLIENT_SECRET` | var, secret |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_MODE`, `FACEBOOK_GRAPH_VERSION` | var, secret, var (`oidc` or `graph`), var (default `v27.0`) |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | var, secret |
| `SIWE` | var. Wallet sign-in is on by default; `0` turns it off |
| `SIWE_CHAIN_IDS` | var, default `1` (Ethereum mainnet) |
| `ETH_RPC_1` | secret (the URL may carry a key). Optional. A JSON-RPC endpoint for chain 1. Without it only ordinary wallets (key signatures) can sign in; smart-contract wallets are refused |
| `ERC6492_VALIDATOR_1` | var, optional. Address of a deployed ERC-6492 validator on chain 1, for not-yet-deployed smart wallets. Verify the contract yourself before trusting an address |

**Bots**

| Names | What |
|---|---|
| `TURNSTILE_SITEKEY` (var), `TURNSTILE_SECRET` (secret) | When both are set, a Turnstile check is required to start a sign-in, to get a wallet nonce and to start a checkout |

**Payments**

| Name | Kind | What |
|---|---|---|
| `STRIPE_SECRET_KEY` | secret | `sk_test_…` first. Better: a **restricted key** (`rk_…`) with only Checkout Sessions: write and PaymentIntents: read |
| `STRIPE_WEBHOOK_SECRET` | secret | `whsec_…` of the endpoint in step 6 |
| `STRIPE_WEBHOOK_SECRET_OLD` | secret | only while rotating the webhook secret |
| `STRIPE_API_VERSION` | var | default `2026-11-18.endive`. Pin it; change it on purpose |
| `STRIPE_TAX` | var | `1` turns on `automatic_tax` (needs Stripe Tax set up) |
| `STRIPE_TAX_CODE`, `STRIPE_TAX_BEHAVIOR` | var | for example `txcd_10000000` and `exclusive`. Ask the accountant |
| `STRIPE_REQUIRE_TOS` | var | `1` makes Checkout require a terms tick (needs a terms URL in Stripe) |
| `STRIPE_INVOICES` | var | `1` makes Stripe create an invoice per payment (Stripe charges for this) |

**Model proxy**

| Name | Kind | What |
|---|---|---|
| `ANTHROPIC_API_KEY` | secret | a key from a workspace made only for this site, with a monthly spend limit set in the Anthropic Console |
| `ANTHROPIC_VERSION` | var | default `2026-10-21` |
| `PRICES_JSON` | var | optional; replaces the built-in price table without a deploy |
| the `LLM_*` names in step 0 | var | limits |

**Owner tools**

| Name | Kind | What |
|---|---|---|
| `ADMIN_TOKEN` | secret | 32+ random characters. Without it the `/api/admin/*` routes answer 404 |

Every number in `functions/_lib/config.js` can be overridden by a variable of the same name.

## 5. Sign-in providers

For every provider the redirect address is exactly

```
https://complexanalysis.pages.dev/auth/<provider>/callback
```

with `<provider>` one of `google`, `github`, `x`, `facebook`, `instagram`. For local work also register `http://localhost:8788/auth/<provider>/callback` on a **separate test app**, never on the production app. Each provider needs a privacy-policy address and a terms address before it lets strangers in, so write those pages first.

### Google

1. Google Cloud console → new project → Google Auth Platform → Branding (app name, support email, home page, privacy policy, terms) → Audience: External.
2. Data Access: only `openid` and `profile`. Do not add email.
3. Clients → Create client → Web application → the redirect address above.
4. Publish to "In production". While it is in "Testing" only 100 listed test users can sign in. Brand verification may be asked for (logo, domain ownership); the non-sensitive scopes used here need no security review.

### GitHub

GitHub recommends a GitHub App over an OAuth app; either works with this code. For sign-in only:

1. Settings → Developer settings → GitHub Apps → New. Callback URL as above. Tick "Request user authorization (OAuth) during installation" off, webhooks off, no repository permissions, no account permissions. "Where can this be installed": Any account.
2. Copy the client id; generate a client secret.

No scope is requested, so GitHub shows "public profile, read-only". No review step.

### X

1. developer.x.com → a project and an app → User authentication settings → OAuth 2.0, type "Web App" (a confidential client), callback as above.
2. Scopes used: `users.read tweet.read` (both are required just to read who signed in).
3. Copy the OAuth 2.0 client id and client secret (not the API key and secret).
4. **Cost.** X's API is pay-per-use. Reading the signed-in user is a billed "user read" (about one US cent, deduplicated per user per day, as of December 2026; check the developer console). Put a spending cap on the X project. Decide whether an X button is worth a cent a sign-in.

### Facebook

1. developers.facebook.com → Create app → use case "Authenticate and request data from users with Facebook Login" → Consumer.
2. Facebook Login → Settings → Valid OAuth Redirect URIs: the address above. Turn on "Enforce HTTPS", "Use Strict Mode for redirect URIs".
3. App settings → Basic: privacy policy URL, terms URL, app icon, category, and **a data deletion instructions URL** (a page saying "open the account sheet → Sign-ins and data → Delete my account" is accepted; a callback URL is the alternative).
4. Permissions: only `public_profile` (and `openid`). Switch `public_profile` to Advanced Access. Meta may demand Business Verification first; allow weeks.
5. Switch the app to Live.
6. Leave `FACEBOOK_MODE` unset (`oidc`). Test on a test app that the sign-in works; if Meta's OIDC answer is missing an `id_token`, set `FACEBOOK_MODE=graph` **before any real user signs in**. The two modes may give different ids for the same person, so the choice is permanent.

### Instagram

Read `RESEARCH.md` first. In short: ordinary Instagram accounts cannot sign in to third-party sites any more. Only professional (business or creator) accounts can, through "Instagram API with Instagram Login", which has no PKCE. If you still want the button: Meta app → add the Instagram product → "API setup with Instagram login" → Business login settings → redirect address above → scope `instagram_business_basic` → App Review for that permission. The button is labelled "Professional accounts only". Recommended: leave it off.

### Wallets

Nothing to register. Optional: an RPC endpoint (`ETH_RPC_1`) if smart-contract wallets should work. WalletConnect/Reown (for phone wallets by QR code) is not included: it needs their SDK, a project id and a build step.

### Turnstile

Cloudflare dashboard → Turnstile → Add widget → hostnames `complexanalysis.pages.dev` and `localhost` → Managed mode. Copy the site key and the secret. Test keys for local work: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA` (always passes).

## 6. Stripe

Do all of this in **test mode** first.

1. Create the account. Describe the business truthfully: prepaid credits for metered AI features on an educational site; not redeemable for cash; users may gift credits to other users. Stripe's restricted-business list says "Seller-maintained stored value or credits may be subject to limits", so say it up front rather than be surprised later.
2. **Payment methods** (Settings → Payments → Payment methods): turn on cards (and the wallets that ride on cards: Apple Pay, Google Pay, Link). Turn **off** bank debits and anything "delayed notification" until you have read about their longer dispute windows. The code does not choose payment methods; Stripe's dashboard does.
3. **Webhook** (Developers → Webhooks → Add destination): URL `https://complexanalysis.pages.dev/api/pay/webhook`, API version the same as `STRIPE_API_VERSION`, events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`, `radar.early_fraud_warning.created`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
4. **No products or prices to create.** Each checkout carries its own one-time price. There is no subscription object anywhere and the code cannot create one.
5. **Receipts**: Settings → Business → Customer emails → "Successful payments" on, "Refunds" on. Stripe collects the email on its own page; the site never stores it.
6. **Radar** (Radar → Rules). Turn on, at least:
   - Block if CVC verification fails. Block if postal code verification fails.
   - Request 3D Secure if the card supports it and `:risk_level: != 'normal'`. For a product like this (digital, instantly usable, giftable) consider requesting 3D Secure on **every** payment: a 3DS-authenticated payment shifts most fraud-chargeback liability to the card issuer.
   - If you buy Radar's custom rules: `Block if :total_charges_per_ip_address_hourly: > 3`, `Block if :card_count_for_ip_address_daily: > 3`, block when `:ip_country:` differs from `:card_country:` and the amount is above a pack.
   - Turn on early fraud warnings handling (the webhook event above). The code freezes gifts on an account as soon as one arrives.
7. **Tax**: set up Stripe Tax (origin address, registrations) with the accountant, then `STRIPE_TAX=1` and a tax code. See LEGAL_FLAGS.md.
8. **Refunds** are made by you in the Stripe dashboard. Before refunding, look at what the user has spent (`/api/admin/…` or the database): the code takes back the refunded share of the credits, and what was already spent becomes a debt on the account. A policy of "we refund the unspent part" avoids that.
9. **Disputes**: Stripe emails you. The code takes the credits back at once (including from people they were gifted to), freezes the account, and restores everything if you win. Answer every dispute with the evidence Stripe asks for.
10. Going live: swap in live keys and a live webhook secret. Never put a live key in `.dev.vars`.

## 7. Model provider (Anthropic)

1. console.anthropic.com → a workspace just for this site → a key → `ANTHROPIC_API_KEY`.
2. Set a **monthly spend limit** on that workspace. The site's own daily budget (`LLM_GLOBAL_DAY_CENTS`) is the first brake; the provider's limit is the second.
3. Read the lines quoted in LEGAL_FLAGS.md ("Reselling model access") and ask Anthropic in writing whether a credit-metered tutor is fine under them. The model ids and prices in `functions/_lib/pricing.js` were read from Anthropic's pricing page on 2026-12-07; check them again before launch.
4. The proxy sends each request with a hashed, opaque user id (`metadata.user_id`) so the provider can act on abuse without learning who anyone is.

## 8. Housekeeping (no cron on Pages)

Pages Functions have no scheduled triggers. Two things want a timer: releasing holds whose request died, and paying bounties that have cleared. Both also happen lazily whenever the user concerned opens the site, so nothing breaks without a timer. For tidiness call once an hour:

```
curl -X POST https://complexanalysis.pages.dev/api/admin/sweep -H "Authorization: Bearer $ADMIN_TOKEN"
```

from any scheduler (a five-line cron Worker, a monitoring service). The answer includes `ledgerOk`; alert yourself if it is ever `false`.

Other owner calls:

```
# add 10 credits with a reason (negative removes)
curl -X POST …/api/admin/adjust -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" \
  -d '{"user":"<account code>","credits":10,"reason":"goodwill after outage","key":"2026-12-07-ada-1"}'
# pause gifts and purchases ("admin"), stop spending too ("locked"), or lift (null)
curl -X POST …/api/admin/freeze -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" -d '{"user":"<code>","state":"admin"}'
```

A lost dispute leaves the account frozen until you lift it.

## 9. Local development

Without any cloud account (what the tests and this build used):

```
node tools/check-platform.mjs                           # all suites plus static checks
node --no-warnings tests/platform/dev-server.mjs 8167   # the site plus the account service, in memory
# open http://localhost:8167/ ; pretend sign-in: http://localhost:8167/__dev/login?as=Ada&credits=25
```

With Wrangler (the real runtime, local data):

```
# .dev.vars (never commit it)
HASH_SECRET=local-only-0123456789abcdef0123456789
SITE_ORIGIN=http://localhost:8788
STRIPE_SECRET_KEY=sk_test_...          # test mode only
STRIPE_WEBHOOK_SECRET=whsec_...        # printed by `stripe listen`
TURNSTILE_SITEKEY=1x00000000000000000000AA
TURNSTILE_SECRET=1x0000000000000000000000000000000AA

wrangler d1 migrations apply mathviz --local
wrangler pages dev . --port 8788
stripe listen --forward-to localhost:8788/api/pay/webhook     # Stripe CLI, test mode
```

Cookies here use the `__Host-` prefix and `Secure`. Chrome and Firefox accept that on `http://localhost`; Safari does not, so test sign-in in Safari on a deployed preview.

Do **not** run `wrangler pages deploy .` from a folder that holds `.dev.vars`: a direct upload sends the folder as it is. Deploy through Git.

## 10. Go-live checklist

- [ ] `.gitignore` has `.dev.vars` and `.wrangler/`.
- [ ] `node tools/check-platform.mjs` passes on the commit being deployed.
- [ ] D1 migration applied to production; `wrangler.jsonc` has the real `database_id`.
- [ ] `HASH_SECRET`, `SITE_ORIGIN`, `ADMIN_TOKEN` set in Production; different values in Preview.
- [ ] Each provider you offer: production app, exact redirect address, published/live, privacy and terms addresses filled in.
- [ ] Sign in and out with each provider on the production address, on a phone, in Safari and Chrome.
- [ ] Link a second sign-in; export data; delete a test account.
- [ ] Turnstile keys set; a sign-in without the check is refused.
- [ ] Stripe test mode end to end: buy a pack with a test card on Stripe's page, see credits arrive, refund it in the dashboard, see credits go.
- [ ] Stripe: webhook shows 2xx; Radar rules on; receipts on; payment methods limited to cards; tax decided.
- [ ] Anthropic: workspace spend limit set; a test call charges what `x-mv-charged-micro` says; `LLM_GLOBAL_DAY_CENTS` set to a number you can afford to lose in a day.
- [ ] Terms, privacy policy, refund policy and the credit rules are published and linked from the site (LEGAL_FLAGS.md).
- [ ] The lawyer and accountant items in LEGAL_FLAGS.md are answered.
- [ ] `/api/admin/sweep` is on a timer and its `ledgerOk` is watched.
- [ ] Live Stripe keys go in last.
- [ ] `https://complexanalysis.pages.dev/js/account/probe/status.json` says `{"platform": true}`; on GitHub Pages it still says `false` and shows no account button.
