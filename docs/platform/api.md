# Platform API (for client code)

Everything here is same-origin, JSON, and cookie-authenticated. On plain static hosting none of it exists; test for it first (see "Is the service there?").

Amounts are **micro-credits**: 1 credit = 1,000,000 micro-credits. By default 100 credits cost 1 US dollar, so 1 credit is 1 cent.

## Is the service there?

```js
// js/account/boot.js does this for you and then sets window.mvAccount.
const r = await fetch('js/account/probe/status.json');   // a static file says {"platform": false}
const { platform } = await r.json();                      // Cloudflare answers {"platform": true}
```

When the service exists, `window.mvAccount` is set:

| Call | What it does |
|---|---|
| `mvAccount.state()` | the last `/api/me` answer |
| `mvAccount.open(view?)` | opens the account sheet (`'home'`, `'buy'`, `'spread'`, `'invite'`, `'history'`, `'manage'`) |
| `mvAccount.refresh()` | re-reads `/api/me`; call it after a metered request to show the new balance |
| `mvAccount.llm(body, { signal })` | `fetch('/api/llm', ...)` with the CSRF header set; returns the `Response` |
| `document` event `mv:account` | fired with `detail = state` whenever the state changes |

If `window.mvAccount` is undefined, there is no service: use the bring-your-own-key path only.

## Rules for every request

- **Reads** are `GET`. They never change anything.
- **Writes** are `POST` with `content-type: application/json`, the header `x-csrf-token: <csrf from /api/me>`, and they must come from the site's own origin. Anything else is `403`.
- **Errors** are `{ "ok": false, "error": { "code": "...", "message": "plain words", ... } }`. Show `message`; switch on `code`.
- Status codes: `400` bad request, `401` signed out, `402` not enough credits, `403` CSRF/origin/frozen/re-auth, `404` unknown, `409` conflict, `413` too large, `415` not JSON, `429` rate limit, `502/503` upstream or not configured.

## GET /api/me

Signed out:

```json
{ "ok": true, "platform": 1, "signedIn": false,
  "providers": [{ "id": "google", "label": "Google", "professionalOnly": false }, { "id": "github", "label": "GitHub", "professionalOnly": false }],
  "wallet": { "enabled": false, "chainIds": [1] },
  "turnstileSitekey": null,
  "payments": { "currency": "usd", "creditsPerUsd": 100,
    "packs": [{ "cents": 1000, "credits": 1000, "chargeCents": 1061, "feeCents": 61 }],
    "custom": { "minCents": 1000, "maxCents": 20000 }, "firstPurchaseMaxCents": 2000, "clearingDays": 21 },
  "llm": false,
  "features": { "gifts": true, "giftLinks": false, "invites": true, "referral": true },
  "age": { "required": true, "adultAge": 18 }, "region": true,
  "unit": { "microPerCredit": 1000000, "creditsPerUsd": 100 } }
```

- `providers` lists only the sign-ins that are switched on (`AUTH_PROVIDERS`, default Google and GitHub) **and** have keys. Show a button per entry and nothing else.
- `payments` is `null` until Stripe keys are set. `chargeCents` is what the card is charged (card fee included); show that on the button.
- `llm` is `false` when the site pays for no model calls: use the visitor's own key (see "Bring your own key").
- `region` is `false` when the visitor is outside `ALLOWED_COUNTRIES`: accounts and credits are not offered; the study pages are.

Signed in, the same plus:

```json
{ "signedIn": true, "csrf": "…",
  "user": { "name": "Ada", "code": "R5WWERAWLN", "createdAt": 1796000000, "frozen": null, "adult": true, "trial": false },
  "identities": [{ "provider": "google", "display": "Ada", "linkedAt": 1796000000 }],
  "confirmedRecently": true,
  "balances": { "available": 25000000, "pending": 0, "giftable": 0, "bonus": 25000000, "held": 0, "debt": 0 },
  "firstPurchase": true,
  "limits": { "giftMin": 100000000, "giftMax": 1000000000, "giftDay": 2000000000, "giftMonth": 5000000000, "clearingDays": 21,
    "bounty": 1000000000, "bountyThresholdCents": 10000, "gift": { "…": "every send rule, see GET /api/gift" } } }
```

`balances.available` is what can be spent now. `pending` (bought, still clearing) and `bonus` (received, trial and reward credits) are parts of it. `giftable` is the cleared, purchased part: the only credits that can be sent to someone.

`user.adult` false means the age question has not been answered: every paid-side call answers `403 age_required` until `POST /api/account/age` succeeds.

## Age and country

The paid side (buying, the metered helper, sending credits, trials, rewards) is for adults in the allowed countries. Study pages need no account and are never gated.

| Route | Body | Answer |
|---|---|---|
| `POST /api/account/age` | `{ birthYear: 1990 }` | `{ adult: true }`, or `{ adult: false }`: the account has been deleted, the session ended, and this browser cannot sign in again for a year. The year is not stored; only "adult: yes" is |

Errors on paid-side routes: `403 age_required`, `403 region`. A sign-in from a blocked browser lands on `?account=age_blocked`.

## POST /api/llm — the metered model call

The seam for the AI helper. The server holds the most the call could cost, calls the site's upstream (Claude on AWS Bedrock, when `LLM_UPSTREAM=bedrock` and its credentials are set), charges what the upstream reports, and releases the rest. There is no fallback to any other key: with no upstream the route answers `503 byo_key_only`.

### Request

```json
{
  "model": "claude-sonnet-5-5",
  "system": "You are a patient complex-analysis tutor.",
  "messages": [{ "role": "user", "content": "Why is the residue at a simple pole a limit?" }],
  "tools": [{ "name": "plot", "description": "…", "input_schema": { "type": "object", "properties": {} } }],
  "max_tokens": 1024,
  "stream": true
}
```

| Field | Rule |
|---|---|
| `provider` | optional; `"bedrock"` (or `"anthropic"`, meaning the same Claude models). It names the model family, not whose key is used |
| `model` | required; one of `GET /api/llm/models` |
| `system` | optional; a string, or a list of `{ "type": "text", "text": … }` blocks |
| `messages` | required; 1 to 400 turns; `role` is `user`, `assistant` or `system` (mid-conversation); `content` is a string or a list of blocks |
| blocks allowed | `text`, `image` (**base64 only**, at most 20), `tool_use`, `tool_result`, `thinking`, `redacted_thinking` |
| `tools` | optional; at most 64; **client-side tools only** (`name` + `input_schema`). Provider-hosted tools (web search, code execution, …) are refused |
| `tool_choice` | optional; `{ "type": "auto" }` or `{ "type": "none" }` |
| `max_tokens` | required; 1 to the model's cap (16,000 by default) |
| `stream` | optional boolean |
| `thinking` | optional; only `{ "type": "adaptive" }` with optional `"display": "summarized" \| "omitted"` |
| `output_config` | optional; only `{ "effort": "low" \| "medium" \| "high" \| "xhigh" \| "max" }` |
| `stop_sequences` | optional; up to 8 short strings |

Any other top-level field is refused with `400 unknown_field` (so `temperature`, `speed`, `metadata`, `mcp_servers`, `inference_geo` and friends never reach the provider). The whole body may be at most 400,000 bytes.

### Response

The provider's answer, passed through unchanged. That is the Claude Messages API shape (Bedrock returns the same shape); any later provider will be adapted to it on the server, so the client reads one format.

**Not streaming** (`stream` false): the JSON message, plus headers

- `x-mv-request-id`
- `x-mv-held-micro` — what was reserved
- `x-mv-charged-micro` — what was charged

**Streaming** (`stream` true): `text/event-stream`. Every provider event arrives byte for byte (`message_start`, `content_block_delta`, `message_delta`, `message_stop`, …). Then the server adds one last event:

```
event: mv_billing
data: {"requestId":"…","charged":3120,"held":1466000,"estimated":false}
```

If the provider breaks off mid-answer, the server first adds

```
event: mv_error
data: {"code":"upstream_interrupted","message":"The answer was cut off."}
```

and then `mv_billing` with `"estimated": true` (input charged as reported, output estimated from the text that arrived). Ignore event types you do not know.

Always check `stop_reason` before reading `content`: newer models can answer `200` with `stop_reason: "refusal"`.

### Errors specific to this route

| Status | `code` | Meaning |
|---|---|---|
| 402 | `insufficient_credits` | `error.needed` and `error.available` are micro-credits. Offer `mvAccount.open('buy')` or the own-key path. Note that `needed` is the hold (the maximum), not the likely cost |
| 402 | `debt` | the account owes credits after a refund or dispute |
| 429 | `rate_limited`, `too_many_requests`, `daily_limit` | slow down; too many at once; today's personal budget is used |
| 503 | `byo_key_only` | the site pays for no model calls (`error.byoKey` is `true`). Use the visitor's own key in the browser |
| 503 | `site_budget`, `upstream_busy` | the site's daily budget is used; the provider is busy |
| 403 | `age_required`, `region` | see "Age and country" |
| 400 | `upstream_rejected` | the provider refused the request; `message` is the provider's reason |
| 502 | `upstream_error` | the provider failed. Nothing was charged |

### What a call costs

`GET /api/llm/models` lists each model with `creditsPerMTokIn` and `creditsPerMTokOut` (credits per million tokens, everything included) and `maxOutput`, plus `markupBps` and `pricesFrom` (the source link and date of the price table). The charge is

```
ceil( (input × in + cache read × read + cache write × write + output × out) × upstream factor × markup )
```

from the upstream's own `usage` numbers. Markup is a flat 10% (`LLM_MARKUP_BPS`); the upstream factor is what the regional endpoint costs over list price (`BEDROCK_PRICE_BPS`). See `ECONOMICS.md`. Thinking tokens are output tokens. The hold is the same formula with input replaced by an upper bound (the request's byte length, plus an allowance per image) and output replaced by `max_tokens`. So a smaller `max_tokens` means a smaller hold.

### Bring your own key

Using the user's own provider key costs no credits and **must not go through `/api/llm`**. Call the provider straight from the browser with the user's key, kept on the device. The server never accepts, sees or stores user keys.

## Spread the knowledge

Rules and reasons: `SPREAD.md`. All POSTs need the CSRF header. `key` is a random string (8 to 64 characters) you make once per send, so a retry cannot send twice. `note` is optional and must be one of `rules.notes` (`thanks`, `keep_going`, `good_luck`, `welcome`, `well_done`); there is no free text, and any unknown field is refused.

| Route | Body | Answer |
|---|---|---|
| `GET /api/gift` | | `{ enabled, rules, links }`: every limit, and the sender's open links (no codes) |
| `POST /api/gift` | `{ to: "<account code>", credits, key, note?, turnstile? }` | `{ sent, duplicate, balances }` |
| `POST /api/gift/link` | `{ credits, key, note?, turnstile? }` | `{ link, expiresAt }`; shown once. Off unless `features.giftLinks` |
| `POST /api/gift/claim` | `{ code }` | `{ received, note, balances }` |
| `POST /api/gift/cancel` | `{ id }` | takes back an unclaimed link |
| `GET /api/invite` | | `{ enabled, canMint, why, left, open, redeemed, rules }` |
| `POST /api/invite` | `{ turnstile? }` | `{ link, expiresAt, left }`; shown once |
| `POST /api/invite/redeem` | `{ code, turnstile? }` | `{ granted, expiresAt, balances }` |

Error codes: `gifts_off`, `gift_links_off`, `invites_off` (404, switched off); `not_giftable` (only bought, cleared credits can be sent), `too_small`, `too_big`, `gift_cap` (sender limits; `error.left` when known), `recipient_cap`, `recipient_unavailable`, `recipient_too_new`, `no_recipient`, `self`, `sender_too_new`, `debt`, `frozen`, `bad_note`, `bad_key`, `unknown_field`, `bad_link`; for trials `invite_no_purchase`, `invite_trial`, `invite_too_new`, `invite_none_left`, `invite_daily_limit`, `bad_invite`, `already_trial`, `own_invite`, `not_new`, `same_network`, `invites_paused`, `promo_budget`.

Links the page understands: `/?gift=<code>` and `/?invite=<code>`. `js/account/account.js` keeps the code for the tab, asks the visitor to sign in, and claims it.

## Other routes

| Route | Body | Answer |
|---|---|---|
| `GET /api/llm/models` | | `{ enabled, markupBps, pricesFrom, models: [...], limits }` |
| `GET /api/pay/packs` | | `{ enabled, currency, packs, custom, firstPurchaseMaxCents, clearingDays }` |
| `POST /api/pay/checkout` | `{ cents, turnstile? }` | `{ url }`: go to it. It is Stripe's page. `cents` is the credit value (1000 for the $10 pack); the card is charged `chargeCents`. Errors: `first_purchase`, `balance_cap`, `daily_purchase_limit`, `too_many_failures`, `payments_off` |
| `GET /api/referral` | | `{ code, link, counts, rules }` |
| `GET /api/history` | | `{ history: [{ id, kind, at, delta }], purchases: [...] }`. Kinds include `purchase`, `gift`, `gift_link`, `gift_claim`, `gift_return`, `trial`, `bounty`, `bounty_void`, `promo_expire`, `adjust`, `forfeit` and the usage and take-back kinds; show an unknown kind in a generic way |
| `GET /api/account/export` | | a JSON file with everything held about the account |
| `POST /api/account/unlink` | `{ provider }` | needs a recent sign-in (`403 reauth_required` otherwise) |
| `POST /api/account/delete` | `{ confirm: "DELETE" }` | needs a recent sign-in |
| `GET /auth/<provider>/start` | query: `intent=login\|link\|reauth`, `return=/path#hash`, `ref=CODE`, `ts=<turnstile token>` | a redirect to the provider. Use a plain link. `404` for a provider that is not switched on |
| `POST /auth/siwe/nonce`, `/auth/siwe/verify` | | only when `ethereum` is in `AUTH_PROVIDERS` (off at launch); `404` otherwise |
| `POST /auth/logout` | `{ everywhere?: true }` | |
| `POST /api/pay/webhook` | Stripe only (signed) | |
| `POST /api/admin/adjust`, `/freeze`, `/sweep` | `Authorization: Bearer ADMIN_TOKEN` | owner tools; see SETUP.md |

After a sign-in or a payment the browser lands back on the page with `?account=<notice>` (for example `welcome`, `linked`, `cancelled`, `paid`, `age_blocked`). `js/account/account.js` shows the message and removes the parameter.
