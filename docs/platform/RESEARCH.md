# Research notes and sources

Gathered 2026-12-07 from public pages. Everything here goes stale: re-read the source before relying on a number. Items marked **UNCONFIRMED** could not be verified from a primary source.

## Design choices and why

| Choice | Why | Source |
|---|---|---|
| Cloudflare Pages Functions + D1, no Durable Object | A Pages project cannot define a Durable Object (it needs a separate Worker) and has no cron triggers and no rate-limit binding. D1's `batch()` is an atomic transaction; there are no interactive transactions. So every balance change is one batch that also bumps a per-user version and aborts if the version moved | developers.cloudflare.com/pages/functions/, /d1/worker-api/d1-database/#batch, /durable-objects/ |
| Limits to watch | Free: 10 ms CPU per request, 50 subrequests, 100,000 requests a day. Paid: 30 s CPU, 10,000 subrequests. D1 Free: 500 MB, 5 M row reads and 100 k row writes a day | developers.cloudflare.com/workers/platform/limits/, /d1/platform/limits/, /d1/platform/pricing/ |
| Wrangler version | CVE-2026-0933 (fixed in 4.59.1 and 3.114.17) and CVE-2025-59427: use a current Wrangler; never direct-upload a folder holding `.dev.vars` | github.com/cloudflare/workers-sdk/security/advisories |
| OAuth shape | Authorization code + PKCE (S256) + `state` + exact redirect URIs, per RFC 9700 (OAuth security best current practice). The server is a confidential client; tokens never reach the browser (the backend-for-frontend pattern of the browser-based-apps guidance). OAuth 2.1 is still an IETF draft | rfc-editor.org/rfc/rfc9700, rfc7636, rfc9207; datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/, draft-ietf-oauth-browser-based-apps |
| Provider tokens are thrown away | Only the stable user id and a display name are kept. No refresh tokens are stored, so there is nothing to steal and nothing to revoke | design decision |
| Sessions | Opaque token, hash stored, `__Host-` cookie, HttpOnly, Secure, SameSite=Lax, rotation on sign-in, idle 14 days, absolute 60 days | cheatsheetseries.owasp.org (Session Management, CSRF Prevention) |
| Sign-In with Ethereum | ERC-4361 message built on the server; ERC-191 `personal_sign`; smart wallets through ERC-1271, undeployed ones through ERC-6492; wallet discovery through EIP-6963 | eips.ethereum.org/EIPS/eip-4361, eip-191, eip-1271, eip-6492, eip-6963 |
| No WalletConnect | Reown AppKit needs a project id from their cloud, an SDK bundle and a build step. Left out; injected wallets only | docs.reown.com |
| Own keccak and secp256k1 | No npm install and no build step are allowed, and Web Crypto has neither. About 250 lines in `functions/_lib/eth.js`, checked against known address vectors and against signatures made by OpenSSL in the tests. It only **verifies**; it never holds a key | tests/platform/eth.test.mjs |
| Stripe Checkout, `mode: payment` only | Hosted page: no card data on the site (PCI SAQ A). One-time prices are sent inline, so there is nothing recurring to create | docs.stripe.com/payments/checkout, docs.stripe.com/api/checkout/sessions/create |
| Stripe API version pinned | `2026-11-18.endive`. Since `2026-09-30.endive` the `payment_method_types` parameter is rejected: methods are chosen in the dashboard | docs.stripe.com/upgrades, docs.stripe.com/changelog |
| Webhooks | Signature with 5-minute tolerance; retries for up to 3 days; **no ordering guarantee**, so the handler stores facts per payment and reconciles from state, not from event order | docs.stripe.com/webhooks |
| Disputes | Cardholders can typically dispute up to 120 days after payment. Fee $15 per dispute, plus $15 if countered (US pricing). Roughly 40% of early fraud warnings become disputes | docs.stripe.com/disputes, docs.stripe.com/disputes/how-disputes-work, docs.stripe.com/radar/early-fraud-warnings **(the 40% figure and the fee are from Stripe's pages as read; check your country's pricing)** |
| Clearing period 21 days | **No source gives a "safe after N days" number.** It is a judgement inside the 14 to 30 days asked for; see THREAT_MODEL.md. Measure the site's own disputes and adjust | none |
| Radar | Plans and rule syntax vary by account; custom rules need the paid tier | docs.stripe.com/radar/rules, docs.stripe.com/radar/rules/reference |
| Stripe Tax | 0.5% per taxed transaction (pay-as-you-go). Codes: `txcd_10000000` electronically supplied services (general), `txcd_10103000` SaaS personal use, `txcd_10105001`, `txcd_10502000` | docs.stripe.com/tax, docs.stripe.com/tax/tax-codes |
| Model API | Anthropic Messages API, header `anthropic-version: 2026-10-21`. Prices per million tokens in/out as read: Fable 5.2 $8/$40, Opus 5.5 $4/$20, Sonnet 5.5 $2/$10, Haiku 5.5 $0.10/$0.50 (above 100k input tokens $0.50/$2.50) | anthropic.com/pricing, docs.anthropic.com |

## What each sign-in provider actually allows today

### Google: works, straightforward

OpenID Connect. Scope `openid profile` (no email asked). Authorization `accounts.google.com/o/oauth2/v2/auth`, token `oauth2.googleapis.com/token`, keys `www.googleapis.com/oauth2/v3/certs`. PKCE supported. The `sub` claim is the stable id. Apps in "Testing" are limited to 100 listed users; publishing is needed for the public. Source: developers.google.com/identity/openid-connect/openid-connect.

### GitHub: works, straightforward

OAuth 2.0, not OpenID Connect. PKCE supported since 14 July 2025. No scope is needed to read the public profile. The numeric `id` is stable; the login name can change, so it is used only for display. Source: docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps, github.blog/changelog (2025-07-14).

### X: works, costs money per sign-in

OAuth 2.0 with PKCE, confidential client (HTTP Basic auth at the token endpoint). Authorize at `x.com/i/oauth2/authorize`, token at `api.x.com/2/oauth2/token`, identity from `GET api.x.com/2/users/me`. Scopes `users.read tweet.read` are both required. **Not OpenID Connect**: there is no id_token. **There is no free tier**: the API is pay-per-use, and reading the signed-in user is billed (about $0.01 per user read, deduplicated per day, as read on the developer pricing page). Source: docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code, docs.x.com/x-api/getting-started/pricing.

### Facebook: works after review; one open question

Facebook Login supports a manual OpenID Connect flow with PKCE and nonce, returning an id_token signed with keys at `www.facebook.com/.well-known/oauth/openid/jwks/`. Meta's own page for it still shows old-version examples. Graph API version at the time of writing: v27.0. For the public to sign in, the app must be Live, `public_profile` must have Advanced Access, a privacy policy and a data-deletion URL are required, and Business Verification may be demanded.

**UNCONFIRMED**: whether the id_token's `sub` equals the app-scoped user id that the Graph API `/me` returns. Because of that, the code has two modes (`FACEBOOK_MODE=oidc` or `graph`) that must not be switched after launch. Sources: developers.facebook.com/docs/facebook-login/guides/advanced/oidc-token, /docs/facebook-login/guides/advanced/manual-flow, /docs/development/release/data-deletion.

### Instagram: only professional accounts; not recommended

The Instagram Basic Display API, which let ordinary accounts sign in to third-party sites, was shut down on 4 December 2024. What remains is "Instagram API with Instagram Login": for **professional (business or creator) accounts only**, scope `instagram_business_basic`, App Review required, **no PKCE documented**, and no id_token. Ordinary personal accounts cannot use it. The code implements it honestly: the button says "Professional accounts only", and it is off unless keys are set. Meta positions this API for managing professional accounts, not as a general sign-in. Recommendation: leave it off; people with Instagram accounts can use Facebook. Sources: developers.facebook.com/blog/post/2024/09/04/update-on-instagram-basic-display-api/, developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login.

### Wallets: works with browser wallets

Any injected wallet that announces itself through EIP-6963 (or `window.ethereum`). Ordinary accounts are verified with no network call. Smart-contract wallets need `ETH_RPC_1`; undeployed ones also need a trusted ERC-6492 validator address. Phone wallets without an in-app browser need WalletConnect, which is not included.

## Provider terms lines (quoted in LEGAL_FLAGS.md)

- Anthropic Commercial Terms: A.1 "including to power products and services Customer makes available to its own customers and end users"; D.4 no "resell the Services except as expressly approved by Anthropic". anthropic.com/legal/commercial-terms
- Anthropic Usage Policy: "Resell, proxy, or otherwise provide access to Claude through unauthorized means"; AI disclosure; added duties when minors use the product. anthropic.com/legal/aup
- Stripe restricted businesses: "Seller-maintained stored value or credits may be subject to limits"; pyramid and multi-level marketing prohibited. stripe.com/legal/restricted-businesses
- OpenAI and Google Gemini API terms have comparable end-user and no-resale clauses; not wired in, so not quoted. openai.com/policies, ai.google.dev/gemini-api/terms

## Legal pointers (for the lawyer; see LEGAL_FLAGS.md)

12 CFR 1005.20 (gift cards); 31 CFR 1010.100(ff)(4)(iii) and FinCEN's prepaid access rule (closed loop, $2,000 a day); state unclaimed-property laws; PSD2 Article 3(k) limited-network exclusion; EU VAT rules for electronically supplied services and Directive (EU) 2016/1065 (vouchers); Consumer Rights Directive 2011/83/EU (14-day withdrawal); FTC Endorsement Guides (16 CFR 255), FTC business guidance on multi-level marketing, CAN-SPAM; COPPA (16 CFR 312); GDPR Articles 6, 8, 13, 15, 17, 28; UK Age Appropriate Design Code; CCPA/CPRA; OFAC sanctions compliance guidance for the virtual currency industry and FAQs 560 to 562 and 594; Tornado Cash delisting, 21 March 2025.

## Not verified by running it

- Nothing was deployed. `wrangler` is not installed on the build machine, so `wrangler pages dev` was never run: the Functions were exercised only through the Node harness in `tests/platform/` (a fake D1 on `node:sqlite`, fake providers, fake Stripe, fake model API).
- CPU time on Workers for the wallet signature check (about 2 ms in Node on a laptop) is unmeasured.
- No real provider, Stripe account or model API was called.
- D1's behaviour under real concurrency is modelled by the fake (a failed statement aborts the batch). The real thing should behave the same, but that is an inference from the documentation.

## Bedrock as the upstream (added 2026-12-07)

What the code assumes, and how sure each point is. Verify all of it on an AWS account before launch; nothing here was run against AWS.

| Point | In the code | Status |
|---|---|---|
| Endpoint | `POST https://bedrock-mantle.<region>.api.aws/anthropic/v1/messages`, Claude Messages API body, server-sent events when streaming (`functions/_lib/bedrock.js`) | read in AWS's Bedrock docs on 2026-12-07; not called |
| Signing | AWS Signature Version 4 with Web Crypto, service name `bedrock-mantle`, no SDK | the signer reproduces AWS's published SigV4 example and matches a second, independent implementation in the tests; the service name is from the docs, not from a live call |
| Permission | IAM action `bedrock-mantle:CreateInference` | from the docs; not tried |
| Model ids | `anthropic.claude-haiku-5-5`, `anthropic.claude-sonnet-5-5`, `anthropic.claude-opus-5-5` (`functions/_lib/prices.js`) | from the docs; account access to each model must be requested |
| Regional premium | regional endpoints about 10% over the global list price (`BEDROCK_PRICE_BPS`) | from the research summary; whether this endpoint in your region bills the premium is not confirmed |
| Prices | Anthropic list prices | **not checked against AWS's price page** (it is drawn by script and could not be read) |
| `BEDROCK_MODEL_PREFIX` | optional prefix for inference-profile ids (for example `us.`) | untested guess at what some accounts need |

Why Bedrock and not Anthropic direct: not price (it is the same or about 10% more). A separate AWS account isolates the bill, has its own budget alarm, and makes it impossible for the owner's personal Anthropic key to serve other people.
