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
| `mvAccount.open(view?)` | opens the account sheet (`'home'`, `'buy'`, `'gift'`, `'invite'`, `'history'`, `'manage'`) |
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
  "providers": [{ "id": "google", "label": "Google", "professionalOnly": false }],
  "wallet": { "enabled": true, "chainIds": [1] },
  "turnstileSitekey": null,
  "payments": { "currency": "usd", "creditsPerUsd": 100, "packs": [{ "cents": 500, "credits": 500 }], "custom": { "minCents": 500, "maxCents": 20000 }, "clearingDays": 21 },
  "llm": true,
  "unit": { "microPerCredit": 1000000, "creditsPerUsd": 100 } }
```

Signed in, the same plus:

```json
{ "signedIn": true, "csrf": "…",
  "user": { "name": "Ada", "code": "R5WWERAWLN", "createdAt": 1796000000, "frozen": null },
  "identities": [{ "provider": "google", "display": "Ada", "linkedAt": 1796000000 }],
  "confirmedRecently": true,
  "balances": { "available": 25000000, "pending": 0, "giftable": 0, "bonus": 25000000, "held": 0, "debt": 0 },
  "limits": { "giftMin": 100000000, "giftDay": 2000000000, "giftMonth": 10000000000, "clearingDays": 21, "bounty": 500000000, "bountyThresholdCents": 500 } }
```

`balances.available` is what can be spent now. `pending` (bought, still clearing) and `bonus` (gifts, rewards) are parts of it. `giftable` is the cleared, purchased part.

## POST /api/llm — the metered model call

The seam for the AI helper. The server holds the most the call could cost, calls the provider with the site's key, charges what the provider reports, and releases the rest.

### Request

```json
{
  "provider": "anthropic",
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
| `provider` | optional; only `"anthropic"` today |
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

The provider's answer, passed through unchanged. For Anthropic that is the Messages API shape; other providers will be adapted to this shape on the server, so the client reads one format.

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
| 503 | `site_budget`, `upstream_busy`, `llm_off` | the site's daily budget is used; the provider is busy; no provider key is configured |
| 400 | `upstream_rejected` | the provider refused the request; `message` is the provider's reason |
| 502 | `upstream_error` | the provider failed. Nothing was charged |

### What a call costs

`GET /api/llm/models` lists each model with `creditsPerMTokIn` and `creditsPerMTokOut` (credits per million tokens, markup included) and `maxOutput`. The charge is

```
ceil( (input × in + cache read × read + cache write × write + output × out) × markup )
```

from the provider's own `usage` numbers. Thinking tokens are output tokens. The hold is the same formula with input replaced by an upper bound (the request's byte length, plus an allowance per image) and output replaced by `max_tokens`. So a smaller `max_tokens` means a smaller hold.

### Bring your own key

Using the user's own provider key costs no credits and **must not go through `/api/llm`**. Call the provider straight from the browser with the user's key, kept on the device. The server never accepts, sees or stores user keys.

## Other routes

| Route | Body | Answer |
|---|---|---|
| `GET /api/llm/models` | | `{ enabled, models: [...], limits }` |
| `GET /api/pay/packs` | | `{ enabled, currency, packs, custom, clearingDays }` |
| `POST /api/pay/checkout` | `{ cents, turnstile? }` | `{ url }`: go to it. It is Stripe's page |
| `POST /api/gift` | `{ to: "<account code>", credits, key }` | `{ sent, duplicate, balances }`. `key` is a random string you make once per gift, so a retry cannot send twice |
| `GET /api/referral` | | `{ code, link, counts, rules }` |
| `GET /api/history` | | `{ history: [{ id, kind, at, delta }], purchases: [...] }` |
| `GET /api/account/export` | | a JSON file with everything held about the account |
| `POST /api/account/unlink` | `{ provider }` | needs a recent sign-in (`403 reauth_required` otherwise) |
| `POST /api/account/delete` | `{ confirm: "DELETE" }` | needs a recent sign-in |
| `GET /auth/<provider>/start` | query: `intent=login\|link\|reauth`, `return=/path#hash`, `ref=CODE`, `ts=<turnstile token>` | a redirect to the provider. Use a plain link |
| `POST /auth/siwe/nonce` | `{ address, chainId, intent?, ref?, turnstile? }` | `{ message }` to pass to `personal_sign` |
| `POST /auth/siwe/verify` | `{ message, signature }` | `{ notice }` and the session cookie |
| `POST /auth/logout` | `{ everywhere?: true }` | |
| `POST /api/pay/webhook` | Stripe only (signed) | |
| `POST /api/admin/adjust`, `/freeze`, `/sweep` | `Authorization: Bearer ADMIN_TOKEN` | owner tools; see SETUP.md |

After a sign-in or a payment the browser lands back on the page with `?account=<notice>` (for example `welcome`, `linked`, `cancelled`, `paid`). `js/account/account.js` shows the message and removes the parameter.
