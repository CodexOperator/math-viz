# "Spread the knowledge": sending credits and sharing a trial

Written 2026-12-07. Two features under one heading in the account sheet. Both are on at launch. Each has one kill switch. Code: `functions/_lib/gifts.js`, `functions/_lib/invites.js`, `functions/_lib/ledger.js`. Tests: `tests/platform/launch.test.mjs` (one test per rule below). Limits to tune after legal advice: the table in `LEGAL_FLAGS.md`.

In the code the first feature is called "gift". In what users read it is "send credits"; the words gift card, voucher, send money, tip, wallet and cash never appear (a static check enforces it).

## Kill switches

| Set | Effect |
|---|---|
| `GIFTS=0` | every send route answers 404 `gifts_off`; the section disappears; open links can still be cancelled and still return to the sender |
| `TRIAL_INVITES=0` | no new trial links, none can be opened; trial credit already given stays until it expires |
| `GIFT_LINKS=1` | turns on claim links (off by default, see below) |

## 1. Sending credits

### Rules (all enforced on the server)

| Rule | Default | Setting |
|---|---|---|
| Only credits the sender **bought**, past the clearing period | 21 days | `CLEARING_DAYS` |
| Never promo credit: trial, referral reward, received credits, owner adjustments | fixed | lot kind |
| **One hop.** Received credits cannot be sent on | fixed | lot kind `gift` |
| Spend-only: no route refunds, withdraws or exchanges received credits | fixed | |
| No fee | 0 | |
| Per send | 100 to 1,000 credits ($1 to $10) | `GIFT_MIN_CENTS`, `GIFT_MAX_CENTS` |
| Per sender | $20 a day, $50 in 30 days, 5 sends a day | `GIFT_DAY_CENTS`, `GIFT_MONTH_CENTS`, `GIFTS_PER_DAY` |
| Sender | account 7 days old, not frozen, no debt, 18+ confirmed, allowed country | `GIFT_SENDER_AGE_DAYS` |
| Recipient | a **named existing account** (by account code), 7 days old, 18+ confirmed, not frozen, not self | `GIFT_RECIPIENT_AGE_DAYS` |
| Recipient may receive | $100 in 30 days | `GIFT_IN_MONTH_CENTS` |
| No account may hold more than | $1,000 | `MAX_BALANCE_CENTS` |
| Received credits never count as a purchase | fixed | the referral reward looks only at `purchases` |
| Rate limit and Turnstile on send | 20 an hour; Turnstile when keys are set | |
| A retry cannot send twice | idempotency key per send | |

### No messages between people

The site has no person-to-person channel and must not grow one (child safety). A send may carry one **preset note id** from a fixed list (`GIFT_NOTES`: thanks, keep going, good luck, welcome, well done) or nothing. The server refuses any other field (`unknown_field`) and any other note (`bad_note`). The words for each id live in the page. There is no text column for it in the database. Do not add a memo field.

The sender must know the recipient's account code, which the recipient reads from their own account sheet and passes on outside the site. The recipient sees the amount and the note, never the sender's name.

### When the money behind it goes away

If the purchase that paid for sent credits is refunded or disputed (`stripe.js` `reconcile` → `ledger.js` `clawback`):

1. open claim links from that sender are returned first;
2. the sender's own remaining credits from that purchase are taken;
3. then the credits that were sent, **from the recipients, as far as unspent** (sent lots remember their purchase);
4. what is still missing becomes a **debt on the sender**, and the sender's account is frozen (dispute) or blocked from spending and sending until the debt is paid by a new purchase.

If a dispute is won, everything is put back.

### Books

Double entry, own journal kinds: `gift` (sender → recipient), `gift_link` (sender → `sys:gift_escrow`), `gift_claim` (escrow → recipient), `gift_return` (escrow → sender, same lots). `/api/admin/sweep` checks that the escrow account equals the sum of open links.

### Claim links (built, off)

A single-use link that expires back to the sender after 30 days; at most 3 open per sender; the credits wait in escrow; only the hash of the code is stored; the claimer must pass every recipient rule. It is off because the launch rule is "recipient must be a named existing account": a link can be posted anywhere, so it is closer to a transferable instrument. Turn it on (`GIFT_LINKS=1`) only after the lawyer has seen `LEGAL_FLAGS.md` section 2.

## 2. Sharing a trial

A paying user makes up to 3 single-use links. A **new** account that opens one gets 25 credits for 14 days, paid from the site's promo account (`sys:promo`), not from the inviter.

| Rule | Default | Setting |
|---|---|---|
| Inviter has a paid purchase never refunded or disputed, no debt, not frozen, not a trial account | on | `INVITER_MUST_HAVE_PAID` |
| Inviter account age | 1 day | `INVITER_AGE_DAYS` |
| Links per inviter | 3 for life, 2 a day (an unused expired link is given back) | `INVITES_PER_USER`, `INVITES_PER_DAY` |
| Link lifetime | 14 days | `INVITE_DAYS` |
| Who can open | account under 24 hours old, no purchase, no earlier trial, 18+ confirmed, allowed country | `INVITE_REDEEM_HOURS` |
| Not your own link, not from the inviter's network | fixed | keyed IP hash |
| One trial per network per day; 50 a day site-wide | | `INVITE_REDEEMS_PER_DAY` |
| Site promo budget | $20 in any 30 days | `PROMO_BUDGET_30D_CENTS` |
| Trial credit | 25 credits, expires after 14 days, spent first, cannot be sent on, no refund | `TRIAL_CENTS`, `TRIAL_DAYS` |
| A trial account cannot make invites or earn a referral reward until it buys | fixed | |
| Turnstile on making and opening | when keys are set | |

Journal kinds: `trial` (promo → account), `promo_expire` (account → promo).

Sharing a trial earns the inviter nothing, and the page says so. The account records who invited it (`users.invited_by`) only so abuse can be traced; it does not create a referral. The referral reward has its own link (`?ref=`) and its own rules (`ECONOMICS.md`).

## Remaining risks

| Risk | Bound | Not covered |
|---|---|---|
| Stolen card → wait 21 days → send to a clean account | sender caps ($20 a day, $50 a month), clawback from recipients | what the recipient already spent; disputes can come up to about 120 days later |
| Pooling: many senders feed one account | $100 a month incoming, $1,000 balance cap; each sender needed a cleared purchase | several receiving accounts |
| A market for credits outside the site | terms ban sale and trade; one hop; small caps; spend-only | nothing detects off-site deals. Watch for accounts that receive the cap every month |
| Refund after sent credits were spent | debt and freeze on the sender | the debt cannot be collected |
| Trial farming with fresh accounts and networks | 3 per paying inviter, promo budget $20 a month, 50 a day | within the budget, some trials go to the same person twice |
| Age and country are self-declared / IP-based | neutral screen, cookie block, deletion of under-age accounts | a false year or a VPN |
| Preset notes used as a signal | five fixed ids | a sender can still signal by amount or timing; no text is possible |
| Account code as an identifier | codes are random, not searchable, never listed | a code shared publicly lets strangers send credits (harmless) |
