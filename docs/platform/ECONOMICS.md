# Economics: what is sold, what it costs, and why each number is what it is

Written 2026-12-07. Every number here is a default in `functions/_lib/config.js` and can be changed with a variable of the same name (`SETUP.md`, "Settings that are not secrets"). Model prices are in one file, `functions/_lib/prices.js`.

## What is sold

The site sells **its own study actions**: grow a map, make an artifact, ask the helper about the page. Credits pay for those actions. The price of an action is worked out from what the model call behind it cost the site, times 1.10.

It is not a resale of model tokens. Anthropic's terms forbid reselling the service without approval and Stripe refuses businesses that add no value to what they resell, so the interface, receipts and these docs never describe it that way. The Stripe line item reads "credits for study tools on <site>", one-off.

No subscriptions, ever. Checkout is `mode: payment` only; `tools/check-platform.mjs` fails if subscription-like code appears in `functions/`.

## The price of an action

```
credits charged = upstream table price × BEDROCK_PRICE_BPS × LLM_MARKUP_BPS
                = list price          × 1.10              × 1.10
```

- `LLM_MARKUP_BPS` 11000: the owner's rule, cost plus a flat 10%. It is read in one place (`config.js`).
- `BEDROCK_PRICE_BPS` 11000: Bedrock's regional endpoints cost about 10% more than the global list price. The table holds list prices; this factor turns them into the site's real cost. If your AWS bill shows list price, set it to 10000.
- So of every credit spent, 1/1.10 goes to AWS and **9.09% stays** as margin.

**Why Bedrock, if it is not cheaper.** It is not: same price as Anthropic direct at best, about 10% more on a regional endpoint. It was chosen for isolation and terms: a separate AWS account with its own budget alarm, and no way for the owner's personal Anthropic key to end up serving other people. The server has no code that reads an Anthropic key.

**Not verified:** the numbers in `prices.js` are Anthropic's list prices; AWS's price page could not be read by a script. Compare before launch (`SETUP.md` step 6). If AWS charges more than table × 1.10, the 9.09% shrinks by the difference.

## Buying credits: the card fee is on top

Stripe takes 2.9% + $0.30 of each US card payment. A 10% markup cannot absorb that (on $10 it is 6%), so the fee is added at purchase and the button shows the all-in price.

```
charge = round( (credits value + $0.30) / (1 − 0.029) )
```

| Pack | Button says | Stripe keeps | Site receives |
|---|---|---|---|
| 1,000 credits ($10) | $10.61 | $0.61 | $10.00 |
| 2,000 credits ($20) | $20.91 | $0.91 | $20.00 |
| 5,000 credits ($50) | $51.80 | $1.80 | $50.00 (0.2 cent short, rounding) |

- **No $5 pack.** The fixed 30 cents would make it $5.46, a 9% surcharge that looks bad and attracts card testing.
- **Custom amounts** $10 to $200, same formula.
- **Not covered:** international cards (+1.5%) and currency conversion (+1%). Launch is US-only, which keeps this rare. Sales tax, if switched on, is added by Stripe on top.
- Credits bought are recorded at their credit value ($10), the payment at what was charged ($10.61). Bounty thresholds and caps count credit value.

## Limits on buying

| Rule | Default | Why |
|---|---|---|
| First purchase | $10 or $20 pack only | a stolen card is usually tried on a new account; caps the first hit |
| First 30 days | $100 a day | same |
| Any account | $200 a purchase, $500 a day | far under the $2,000-a-day line in the US closed-loop prepaid rule |
| Balance | $1,000 at most | a balance that large is not for studying; refuses purchases and incoming credits above it |
| Failed payments | 3 a day, then stop | card testing |

## Spending and clearing

Bought credits can be **spent at once**, under a $20-a-day spending cap per account (`LLM_USER_DAY_CENTS`) and $200 a day for the whole site (`LLM_GLOBAL_DAY_CENTS`). Making honest buyers wait would be the worse trade.

Sending credits to others and earning a referral reward wait **21 days** (`CLEARING_DAYS`). Cardholders can dispute for about 120 days, so no number is safe; 21 days covers a full statement cycle for most cards and most early fraud warnings. The second line of defence is that a refund or dispute takes credits back wherever they went. After some months of real payments, set it to cover nine in ten of the site's own disputes.

**Early fraud warning:** if Stripe warns about a payment of $20 or less (`EFW_AUTO_REFUND_MAX_CENTS`), the code refunds it at once. Losing $10 or $20 of revenue is cheaper than a dispute (fee of about $15 plus the amount, plus a mark on the dispute rate). Larger payments are frozen and left to the owner.

**Worst case for a stolen card:** $20 of credits a day spent = about $18.18 of AWS cost per account per day until the warning arrives, plus a dispute fee if the payment was over $20.

## Referral reward (bounty)

The owner chose **$10 of credits**, once per referred person, single level.

The arithmetic: $10 of credits costs the site $9.09 at AWS when spent. The site keeps 9.09% of what a referred person spends. So the reward pays for itself only after the referred person has bought and used **$100**. That is the default threshold: `BOUNTY_THRESHOLD_CENTS` 10000, counted over all their cleared, never-refunded purchases together.

- At $100 it breaks even exactly. There is no slack: a referred person who buys $100 and stops has earned the site nothing.
- The reward is promo credit: spend-only, cannot be sent on, expires after 90 days (`BOUNTY_EXPIRY_DAYS`); what expires goes back to the site.
- Paid only after the qualifying purchases have cleared; taken back (as far as unspent) if a refund or dispute drops the clean total under the threshold.
- Caps: 10 per referrer per 30 days, 100 for life. An account that only ever had a trial cannot earn one.
- The alternative considered: 10% of the referred person's first purchase, capped at $5. It can never lose money; set `BOUNTY_CENTS` and the threshold accordingly if $10 proves too generous.

## Trial invites

A paying user can share up to 3 links. A new account that opens one gets **25 credits** ($0.25, about $0.23 of AWS cost) for 14 days, from the site's promo account.

- Worst case per paying customer: 3 × $0.25 = $0.75.
- Worst case for the site: `PROMO_BUDGET_30D_CENTS` $20 in any 30 days, whatever else fails. Also 50 trials a day site-wide.
- A trial is enough for a handful of small actions on the cheapest model; it is a taste, not a free tier.

## Sending credits ("Spread the knowledge")

No fee. It moves credits the sender already paid for, so it costs the site nothing by itself; the risk is fraud and misuse, covered in `SPREAD.md`.

## What can lose money (short list; details in `THREAT_MODEL.md`)

1. Stolen card spent before the warning: up to about $18 a day per account, plus dispute fees.
2. A refund or dispute after sent credits were spent: the debt sits on the sender's account and cannot be collected.
3. Bounty: zero margin at the threshold; a dispute after the reward was spent loses it.
4. Self-referral with two real cards and two networks: $10 of promo credit for $100 of real purchases, a 10% discount.
5. Trials: bounded by the promo budget.
6. Card fees above 2.9% + 30 cents (foreign cards).
7. AWS charging more than the table says.
8. A helper call the platform kills before usage is reported: released, not charged.
