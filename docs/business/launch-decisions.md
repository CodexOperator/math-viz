# Launch decisions: pricing, credit gifting, children, business structure, Stripe

Written 2026-12-07. Extends [compute-and-pricing.md](compute-and-pricing.md), [growth-and-monetization.md](growth-and-monetization.md) and [../platform/LEGAL_FLAGS.md](../platform/LEGAL_FLAGS.md); it does not repeat them.

**This is research, not legal or tax advice.** It was written by an AI model reading public pages. Assumed: the owner is one US individual, a small launch, US buyers only at first. Where a state matters it is named.

**How to read the labels.**

- **[P]** primary source (regulator, statute text, provider's own terms or price page) read through a fetch tool on 2026-12-07. The tool returns a summary with short quotes, so re-read the clause at the link before relying on it.
- **[S]** secondary source (law-firm alert, vendor blog, search summary) read on 2026-12-07.
- **[K]** background knowledge of the author, **not re-read today**. Treat as a pointer to check.
- **DERIVED** is arithmetic from the numbers beside it. **LAWYER** / **ACCOUNTANT** marks a point where a professional is required.

**The five answers in one paragraph each**

1. **Pricing.** Bedrock gives no price advantage: Claude costs the same there as direct at best, and 10% more on regional endpoints. "Cost + 10% on tokens" is the reseller model that Anthropic's terms (direct and on Bedrock) allow only with its express approval, and that Stripe lists as prohibited when no value is added; sell the site's own actions, priced from cost + 10%. A bare 10% loses money under about $5 a pack and keeps 3% at $10 once Stripe is paid. It works if the payment fee is shown and charged at purchase: packs of $10, $20 and $50 of credits at all-in prices of $10.61, $20.91 and $51.80.
2. **Gifting ("Spread the knowledge").** Capped, one-hop, spend-only gifting of purchased-and-cleared credits fits the texts read today: FinCEN's closed-loop exclusion has no ban on user-to-user transfer, and California excludes closed-loop stored value from its Money Transmission Act. The open risks are California's gift-certificate statute (cash-out under $15, no expiry), state unclaimed-property rules and Stripe's own view. Keep the platform's limits, add a balance cap and three more, and get one hour of a payments lawyer before switching it on.
3. **Children.** "No forum" does not settle it. Keep the study content free of accounts and of personal data; make accounts, purchases, gifting, bring-your-own-key and the AI helper 18+ at launch; publish nothing a user typed to the shared map without review. Do not market to under-13s.
4. **Structure and privacy.** The owner's name can be kept off public records; the business cannot be hidden. Federal ownership reporting no longer applies to US companies. Stripe, the bank, the IRS and the state still get the real owner, and customers must be shown the entity's legal name and an address. A single-member LLC taxed as a sole proprietor is enough.
5. **Stripe and bring-your-own-key.** Nothing found blocks launch, on three conditions: describe the credits and gifting to Stripe at onboarding, have the required pages live, and keep disputes very low because Visa's first threshold is five a month.

---

## 1. Pricing

### 1.1 What Claude costs, by route

Direct list prices, per million tokens [P] ([Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)):

| Model | Input | Output | Cache read | Batch in / out |
|---|---|---|---|---|
| Fable 5.2 | $8 | $40 | $0.20 | $4 / $20 |
| Opus 5.5 | $4 | $20 | $0.20 | $2 / $10 |
| Sonnet 5.5 | $2 | $10 | $0.10 | $1 / $5 |
| Haiku 5.5 (prompt up to 100k tokens) | $0.10 | $0.50 | $0.01 | $0.05 / $0.25 |
| Haiku 5.5 (prompt over 100k) | $0.50 | $2.50 | $0.05 | $0.25 / $1.25 |

The same page says of the clouds [P]:

- Bedrock and Google Cloud (Google managed) are "partner-operated": the cloud sets and invoices the price. "Regional and multi-region endpoints include a 10 percent premium over global endpoints."
- **Claude Platform on AWS** and **Claude in Microsoft Foundry** are run by Anthropic and billed through the marketplace at "standard per-model, per-feature rates (same as Model pricing)", postpaid only, discounts only by private offer.
- US-only inference on the direct API is 1.1x.

| Route | Price against direct | Status |
|---|---|---|
| Anthropic API, global | 1.00x | [P] |
| Anthropic API, US-only | 1.10x | [P] |
| Claude Platform on AWS; Microsoft Foundry | 1.00x, postpaid | [P] |
| Amazon Bedrock, global profile | 1.00x for Sonnet 5.5 ($2 / $10) | [S] several calculators agree; AWS's own table still does not render in the fetch tool |
| Amazon Bedrock, regional or geo profile | 1.10x | [P] for the premium (Anthropic's page) |
| Google Cloud Vertex, global | 1.00x for Sonnet 5.5 ($2 / $10) | [S]; Google's price page returned only its title |
| Google Cloud Vertex, multi-region | 1.10x | [P] for the premium |
| OpenRouter | provider's list price, plus the purchase fee below | [P] |

Two facts from AWS's own model card for Sonnet 5.5 [P] ([model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html)):

- It is "a third-party model offered and billed through AWS Marketplace".
- The service-tier table marks **Standard as the only supported tier**: Priority, Flex, Reserved and Batch are all marked not supported. Bedrock's 50%-off Flex tier therefore does not apply to this model. (This corrects the sequence in compute-and-pricing.md section 1.5, now edited.)

**So Bedrock is not a cheaper "base provider" for Claude.** It is the same price or dearer, with fewer discounts than the direct API (which has batch at 50% off and fast mode). Reasons to use it would be AWS startup credits or an existing AWS bill, not price.

### 1.2 What resellers charge

| Service | Token markup | Fee on buying credits | Source |
|---|---|---|---|
| OpenRouter | none: "you'll always pay the same as the provider's listed price" | card: 5.5%, minimum $0.80; crypto: 5%; purchase $5 to $25,000 | [P] [FAQ](https://openrouter.ai/docs/faq), [terms](https://openrouter.ai/terms) (updated 31 Aug 2026) |
| OpenRouter, own key | 5% of list above $25,000 a month | | [P] |
| Cloudflare AI Gateway | none | 5% on credits | [P], in compute-and-pricing.md |
| Vercel AI Gateway | none | card processing only | [P], same |
| Requesty | 5% | | [P], same |

Nobody in this market takes 10% on tokens. The going rate is 0% on tokens and about 5% at purchase. A site that charges cost + 10% is not competing on price with OpenRouter; it is about twice as dear. It can still be the cheapest *maths tutor*, because the comparison buyers make is with subscriptions.

### 1.3 Do the terms allow it?

| Document | What it says | Status |
|---|---|---|
| [Anthropic Commercial Terms](https://www.anthropic.com/legal/commercial-terms) (effective 17 Jun 2025) | A.1: use "to power products and services Customer makes available to its own customers and end users". D.4: may not "resell the Services except as expressly approved by Anthropic". D.3: customer "must notify its Users" that outputs may be wrong. "Services under these Terms are not for consumer use" (the site is the customer; its users are end users) | [P] |
| [Anthropic on Bedrock terms](https://aws.amazon.com/legal/bedrock/third-party-models/) (version 18 Aug 2025) | The same A.1 and D.4 wording. Buying through AWS does not remove the resale clause | [P] |
| [Anthropic Usage Policy](https://www.anthropic.com/legal/aup) (effective 12 Nov 2026) | Do not "Resell, proxy, or otherwise provide access to Claude through unauthorized means"; consumer-facing AI "must disclose" that it is AI | [P] |
| [AWS Service Terms](https://aws.amazon.com/service-terms/) 50.12 | Third-party models are "Third-Party Content" under the provider's terms; AWS is the invoicing party; inputs and outputs may be stored "up to 30 days" for abuse detection; AWS may share information about use (not content) with the provider. No clause about resale to end users was found in 50.12 | [P] |
| [Stripe restricted businesses](https://stripe.com/legal/restricted-businesses) (updated 22 Sep 2026) | Prohibited: "No-value-added services, including the sale or resale of a service without added benefit to the buyer" | [P] |
| OpenRouter terms §7 | May not use it for "reselling API access to Models" | [P] |

**Reading.** A tutor that calls the model and charges for what it does is the permitted case under every document. A product described as "Claude tokens at cost plus 10%" is described as a resale, and three of these documents then bite at once. The fix is in how the thing is built and described, not in the number:

- Sell actions ("grow this map", "check this proof"). The client names an action, never a model or a token count (already the design in compute-and-pricing.md 4.5).
- Set each action's price from measured cost x 1.10. The owner's rule survives as the *method*.
- Showing "provider cost + our 10%" on a receipt is honest and probably fine, but it is also the sentence that makes the product look like resale. **LAWYER or Anthropic sales:** ask in writing whether a cost-plus receipt is acceptable, and keep the answer.

### 1.4 Volume and committed-spend discounts

- Anthropic: "Volume discounts might be available for high-volume users. These are negotiated on a case-by-case basis." No threshold is published [P].
- AWS: private offers through the account team; Bedrock reserved capacity is not offered for Sonnet 5.5 [P]. Savings Plans do not cover Bedrock [P, earlier doc]. The "about $1M a year" figure for AWS private pricing remains hearsay.
- **Uncertain:** the size at which anyone will negotiate. Nothing read supports a number. Plan on list price for the first year.

The discounts that exist at small scale are technical, and they are large against a 10% markup: cache reads cost 2.5% to 10% of input, batch is 50% off. One caution: if actions are priced at "actual cost x 1.10" the saving passes to the user; if actions have flat prices set from uncached cost, caching is where the site's real margin comes from.

### 1.5 The arithmetic of 10%

Stripe, US, standard [P] ([pricing](https://stripe.com/pricing)): 2.9% + $0.30 per card charge; +1.5% international card; +1% currency conversion; dispute $15, plus $15 to counter (returned only on a win); refunds are free to issue but the original fee is not returned; Stripe Tax 0.5% per transaction where registered.

A 10% markup on cost is 9.09% of the price (0.10 / 1.10).

**Plan A, the owner's plan as stated: pay $P, get $P of credits, tokens at cost x 1.10.** DERIVED: kept = P − P/1.10 − (0.029P + 0.30) = 0.0619P − 0.30.

| Pack | Stripe fee | Model cost when spent | Kept | Kept % |
|---|---|---|---|---|
| $5 | $0.45 | $4.55 | $0.01 | 0.2% |
| $10 | $0.59 | $9.09 | $0.32 | 3.2% |
| $20 | $0.88 | $18.18 | $0.94 | 4.7% |
| $50 | $1.75 | $45.45 | $2.80 | 5.6% |
| $100 | $3.20 | $90.91 | $5.89 | 5.9% |

Break-even is $4.85. On a foreign card with conversion (5.4% + $0.30) it is $8.13. That is before disputes, failed-job refunds, tax software and hosting.

**Plan B, the OpenRouter shape: the buyer pays the payment fee at purchase; the 10% is kept whole.** Charge T = (C + 0.30) / 0.971 for C dollars of credits. DERIVED:

| Credits | All-in price | Payment fee shown | Kept (C / 11) | Kept % of price |
|---|---|---|---|---|
| $5 | $5.46 | $0.46 (9.2%) | $0.45 | 8.3% |
| $10 | $10.61 | $0.61 (6.1%) | $0.91 | 8.6% |
| $20 | $20.91 | $0.91 (4.5%) | $1.82 | 8.7% |
| $50 | $51.80 | $1.80 (3.6%) | $4.55 | 8.8% |

For comparison OpenRouter would add $0.80, $1.10 and $2.75 to the $10, $20 and $50 packs.

**What one dispute costs** (plan B, credits already spent). DERIVED: Stripe takes back the price plus $15, and the model bill is already paid.

| Pack | Loss | Good sales needed to earn it back |
|---|---|---|
| $10 | $24.70 | 27 |
| $20 | $34.09 | 19 |
| $50 | $62.25 | 14 |

At a 0.5% dispute rate, about 14% of the margin on $10 packs is gone; at 1%, 28%. Under plan A one dispute on a $10 pack costs 77 good sales. **At 10%, fraud control is the business.**

**Refunds.** Stripe keeps its fee. Refunding an unused $10.61 purchase in full costs $0.61. OpenRouter's answer is "the platform fees are non-refundable" [P]; the same line in the refund policy makes refunds cost nothing.

**Sales tax** is collected on top of the price and passed on, so it is not a cost. Stripe Tax's 0.5% is: about $0.05 on a $10.61 sale, 6% of that sale's margin. See 2.9.

**A month, for scale.** DERIVED, plan B: $1,000 of credits sold as fifty $20 packs keeps about $91. Subtract tax software ($5), failed-job refunds at an assumed 2% of usage ($18) and one dispute ($34): about $34. The yearly fixed costs in section 4.6 are $200 to $1,200. A 10% markup covers its fixed costs somewhere around $5,000 to $15,000 of yearly sales and is a hobby margin below that. That is a fair price to pay for "cheapest and honest"; it should be a decision, not a surprise.

### 1.6 Recommendation: packs, fees, clearing

1. **Use plan B.** Three packs: **$10, $20, $50 of credits at $10.61, $20.91, $51.80.** No $5 pack: the fee is 9% of it and small charges are what card testers look for.
2. **Advertise the all-in price on the button**, with the breakdown under it ("$10.00 credits + $0.61 card processing"). California's hidden-fees law (SB 478, in force 1 July 2024) makes it unlawful to advertise a price that leaves out a mandatory fee; the Attorney General treats a card fee as mandatory when there is no other way to pay [S on the AG's FAQ] ([oag.ca.gov/hiddenfees](https://www.oag.ca.gov/hiddenfees)). A fee added only at checkout is the pattern to avoid. Card-network surcharge rules were **not checked today**; calling the line a processing fee that applies to every payment method, inside an advertised all-in price, is the cautious form. **LAWYER:** confirm the wording.
3. **Refund policy:** unused purchased credits refundable for 14 days to the original payment method, less the processing line; after that, final except where the law says otherwise. (SLOP, LLC and OpenRouter both publish this shape; see 2.2.)
4. **New-account limits.** First purchase: $10 or $20 only. The $50 pack unlocks 14 days after a first purchase with no fraud warning. At most $100 a day per account for the first 30 days, then the existing $500. (`MAX_PURCHASE_DAY_CENTS` is $500 for everyone today.)
5. **Spending is immediate, capped by the existing $20-a-day model budget.** A waiting period on spending your own purchase would punish every honest buyer, and the daily cap already bounds a thief to one day's budget.
6. **Clearing period for anything that leaves the buyer's account (gifts, referral rewards): keep 21 days; 30 is marginally better.** Stripe: networks "typically allow cardholders to initiate disputes within 120 days" [P] ([how disputes work](https://docs.stripe.com/disputes/how-disputes-work)). No period under 120 days is safe and nothing published gives the distribution. Thirty days covers one full card-statement cycle, which is when an owner who did not make the charge first sees it. That is a judgement, not data.
7. **Refund on early fraud warnings for the $10 and $20 packs, automatically, and take the credits back.** Stripe: about 40% of such warnings become disputes; refunding is "most worthwhile on charges at or below your dispute fee" and likely not worthwhile more than 35% above it [P]. With a $15 fee the line is about $20. Review $50 warnings by hand.
8. **Card testing.** Stripe's guidance [P] ([card testing](https://docs.stripe.com/disputes/prevention/card-testing)): use Checkout (rate limits and CAPTCHA are built in), require login before payment, rate-limit by account and by address, watch for a spike in declines. The platform does the first three. Add: an alert when declines pass ten in an hour, and a switch that closes purchases.

---

## 2. Credits, gifting and referral law

### 2.1 What "Spread the knowledge" is, in legal terms

A user who bought credits moves some of them to another user. The recipient can only spend them on this site. Nobody can turn them into money. The questions are whether that makes the site (a) a provider of prepaid access or a money transmitter under federal rules, (b) a money transmitter under state law, California first, (c) an issuer of gift certificates, (d) a holder of unclaimed property, and (e) something Stripe will not support.

### 2.2 What SLOPCANNON actually publishes

Read today on slop.cc: the home page, [terms](https://slop.cc/terms) (effective 18 Nov 2026), [refunds](https://slop.cc/refunds) (effective 3 Dec 2026), FAQ, the credits wiki page and the policies index. All [P] for what SLOP, LLC says; none of it is evidence of what the law requires.

- **The words "dap" and "dap up" appear on none of those pages.** The terms call it "SLOPCANNON's official gift feature". If "dap up" is the in-app label, it could not be seen without an account. How the screen works, and any caps, are **not verified**.
- **Operator:** "SLOP, LLC". No state, address or governing law is given; the terms say they "do not select a governing law". **The claim that it is run from California could not be confirmed from its own pages.**
- **Age:** "You must be at least 18 years old and legally able to enter a contract."
- **Credits:** "Credits are closed-loop service credits", said not to be a bank account, stored-value account, security, cryptocurrency or cash. They "may be moved only through SLOPCANNON's official gift feature" and "cannot be resold". They "have no cash value except where a refund is required by our policy or applicable law". No expiry is set. "Unused credits are forfeited" on termination, except where law requires a refund.
- **Gift mechanics:** the sender names a recipient by exact verified identity (an X account or an email); a gift link does not override that check. A gift to an existing verified account is final at once. Otherwise it is pending, reserves the sender's credits for up to 30 days, can be cancelled, and returns to the sender if unclaimed.
- **Reversal:** gifted credits "may be held or reversed" for fraud, chargebacks, refunds, promotional-grant reversals, account compromise or a mistaken duplicate. "Gifts funded by a purchase that is later refunded or disputed are cancelled or reversed."
- **Refunds:** full refund within 14 days if none of the pack has been "spent, reserved, transferred". Gifting counts as using. "A recipient cannot request cash for gifted credits."
- **Not in its terms:** any daily or monthly cap, any waiting period before a purchase can be gifted, any rule against passing a gift on. The platform here is stricter on all three.
- Prices, for scale: 360 credits for $10, 1,080 for $30, 1,800 for $50.

**Another company doing something is not evidence that it is compliant.** A small company may simply not have been looked at yet. What is worth copying is the drafting, because each phrase answers a known test: "closed-loop", "cannot be resold", "no cash value except where … applicable law", named recipient, reversal on dispute.

### 2.3 How others handle moving credits between users

| Service | Rule | Source |
|---|---|---|
| OpenRouter | "Credits are non-transferable, including between accounts"; not "legal tender or currency"; "do not constitute or confer any personal property right"; may expire 365 days after purchase; 18+ | [P] [terms](https://openrouter.ai/terms) §4 |
| Anthropic, OpenAI API credits | Expire one year after purchase; non-refundable except as law requires; no transfer feature | [S] search summary of their credit terms |
| Twitch Bits | Not a money instrument; cannot be transferred to other users for currency or items of value; what a viewer can give another viewer is a *gift subscription*, a product | [S] summary of [Bits policy](https://legal.twitch.com/legal/bits-acceptable-use/) |
| Fortnite | Gifting is of *items*, five gifts per 24 hours; "V-Bucks … can't be gifted" | [S] summary of Epic's help page |
| Steam Wallet | No value outside Steam, no cash value, non-transferable | [S], from an unofficial mirror; not verified on Valve's site |
| Roblox Robux | No monetary value; not redeemable | [S] third-party summary |
| SLOPCANNON | Credits movable by the gift feature only | [P] above |

The pattern among the large, lawyered platforms is that **the currency itself does not move between users; a product does.** Epic lets you give a skin and not V-Bucks. Twitch lets you give a subscription and not Bits. Moving the balance itself, as SLOP does and as the owner wants, is the less common and less tested design. That does not make it unlawful. It is the reason for the caps below and for the lawyer's hour.

A product-shaped alternative, if the lawyer is uneasy: "Spread the knowledge" sends a *named thing* (say, "20 map growths" or "one proof check") that the sender pays for from their balance at the moment of sending. Functionally close, and it sits with Epic and Twitch.

### 2.4 Federal: FinCEN

Text of 31 CFR 1010.100 [P] ([Cornell LII](https://www.law.cornell.edu/cfr/text/31/1010.100); the eCFR site refused the fetch tool):

- **Closed loop prepaid access** (kkk): "Prepaid access to funds or the value of funds that can be used only for goods or services in transactions involving a defined merchant or location (or set of locations)".
- **Not a prepaid program** (ff)(4)(iii)(A): "closed loop prepaid access to funds not to exceed $2,000 maximum value that can be associated with a prepaid access device or vehicle on any day".
- **The ban on transfers "between or among users" is a condition of a different exclusion**, (D), the $1,000 one for arrangements that are *not* closed loop. Exclusion (A) carries no such condition. On the text, user-to-user gifting does not by itself take a closed-loop balance out of the exclusion.
- **Seller of prepaid access** (ff)(7)(ii): anyone who sells prepaid access, "including closed loop prepaid access", of more than $10,000 "to any person during any one day" without procedures to prevent it.
- **Money transmitter** (ff)(5): excludes a person who "accepts and transmits funds only integral to the sale of goods or the provision of services".

What follows for the design:

- The $2,000 is the **value that can sit on one account on any day**, not what can be bought in a day. A $500-a-day purchase cap does not by itself keep a balance under $2,000 after four days, or after incoming gifts. **Add a balance cap.** $1,000 leaves room.
- The $10,000 rule is far away at these sizes; the caps are the "procedures".
- [K] FinCEN's 2013 virtual-currency guidance (FIN-2013-G001) treats only *convertible* virtual currency, one with an equivalent value in real currency or that substitutes for it, as "value that substitutes for currency". Credits that cannot be redeemed or sold are non-convertible on that test. A secondary market is what would change that. Not re-read today.
- Wilson Sonsini, "How Gaming Companies Can Become Inadvertent Money Services Businesses" (28 May 2020) [S] ([JD Supra copy](https://www.jdsupra.com/legalnews/how-gaming-companies-can-become-67064/)): the risk points are cash-out, player-to-player transfers and secondary markets, which "can function as informal value transfer systems". Its advice for closed-loop currency: keep it to one merchant, cap balances at $2,000, keep any one person under $10,000 a day, and reassess transferability; it cites Valve stopping CS:GO keys from leaving accounts. The firm's analysis of the closed-loop definition and the $2,000 and $10,000 figures matches the rule text above.

**Verified:** the definitions and thresholds. **Uncertain:** how FinCEN would view balance gifting specifically; no ruling on it was found. **LAWYER.**

### 2.5 California

**Money Transmission Act.** Financial Code section 2003 defines money transmission to include "selling or issuing stored value", and excludes closed-loop stored value: value "only redeemable by the issuer for goods or services provided by the issuer or its affiliates" [S for the statute's words, via the DFPI letters below; the statute page itself was not opened].

- DFPI opinion letter, 6 June 2017 [P] ([letter](https://dfpi.ca.gov/rules-enforcement/laws-and-regulations/opinion-letters-by-law-subject/opinion-letter-stored-value)): a "Network Credit" pegged to the dollar was held *not* closed loop and so subject to the Act. Members could transfer it to each other, but the reasons given were that independent merchants, not the issuer, supplied the goods, and that it could be redeemed for cash. The lesson is the two things never to add: **third-party sellers who accept the credits, and cash-out.**
- DFPI letters of 2019 and 2022 [S] apply the closed-loop exclusion where the balance can only buy from the platform itself.
- No DFPI letter on gifting closed-loop credits between users was found. **LAWYER.**
- About 35 states have enacted the model Money Transmission Modernization Act in whole or part [S]. Its definition of closed-loop stored value is, as the author recalls it, the same idea [K]; the text was not retrieved today.

**Digital Financial Assets Law.** Licensing became operative on **1 July 2026**, after a one-year delay; regulations were approved 29 June 2026 and SB 97 amended the law on 30 June [S] ([Orrick](https://infobytes.orrick.com/2026-07-17/california-enacts-amendments-to-digital-financial-assets-law-as-licensing-requirements-take-effect-july-1/), [Jones Day](https://www.jonesday.com/en/insights/2026/02/registration-under-california-digital-financial-assets-law-begins-march-9-law-takes-effect-july-1)). It covers a "digital representation of value used as a medium of exchange, unit of account or store of value" that is not legal tender; summaries say in-game assets and rewards or loyalty assets are excluded [S]. The exclusion wording was **not retrieved**. A dollar-denominated balance in the site's own database that can only buy the site's own service should be outside it, and stays outside only if it is never put on a chain, never made exchangeable, and never accepted by anyone else. **LAWYER:** confirm against Financial Code 3102 and the final regulations.

**Gift certificates, Civil Code 1749.5** [P] ([text](https://california.public.law/codes/civil_code_section_1749.5)). This is the statute most likely to matter in practice.

- Unlawful to sell a gift certificate with "An expiration date" or "A service fee, including … a service fee for dormancy" (a narrow dormancy-fee exception aside).
- A gift certificate with a cash value **under $15** is redeemable in cash. The threshold rose from $10 on 1 April 2026 (SB 22) [S] ([Morgan Lewis](https://www.morganlewis.com/ru/pubs/2026/03/california-raises-gift-card-cash-out-threshold-to-15)).
- Exempt from the expiry rule, if the date is printed plainly: certificates distributed under an "awards, loyalty, or promotional program" with no money given in exchange.
- **Unsettled:** whether a prepaid usage balance is a "gift certificate" at all. The definition is in section 1749.45, **not read today**. The federal analogue (next section) turns on whether the thing is "marketed or labeled as a gift card or gift certificate". A feature that is named and sold as a gift moves towards the statute.
- If it applies, the cost is small and the breach is not: a Californian with under $15 of purchased credits could ask for it in cash, and credits could never expire. Both can be lived with. **LAWYER:** does 1749.5 reach these credits; if yes, who may redeem (buyer or recipient).

**Unclaimed property.** A balance that never expires is, in many states, eventually "abandoned" and reportable. Which states exempt merchant credits, and California's treatment, were **not verified**. Not holding the buyer's address affects which state has the claim. **LAWYER / ACCOUNTANT.**

### 2.6 Federal gift-card rule (Regulation E, 12 CFR 1005.20)

[P] ([CFPB text](https://www.consumerfinance.gov/rules-policy/regulations/1005/20/)). This is the rule that carries out the CARD Act's gift-card provisions.

- Covers a "card, code, or other device" issued on a prepaid basis to a consumer, redeemable at one merchant (gift certificate or store gift card) or many. The commentary reaches an account number or an emailed code.
- **Excluded**, among others: one that is "Reloadable and not marketed or labeled as a gift card or gift certificate"; a "loyalty, award, or promotional" one (with its expiry date and fees disclosed); one "not marketed to the general public".
- If covered: funds may not expire sooner than five years; dormancy fees only after a year of inactivity, and one a month.

A reloadable account balance that is never called a gift card sits in the first exclusion. Promotional credits sit in the second and may expire if the date is shown. **Naming is doing real work here.** The existing design (no expiry, no fees on purchased credits) would comply even if the rule applied.

### 2.7 Stripe

[P] ([restricted businesses](https://stripe.com/legal/restricted-businesses), updated 22 Sep 2026):

- Prohibited: "Peer-to-peer money transmission".
- Restricted: "Sale of stored value or credits maintained, accepted, and issued by anyone other than the seller"; "Preloaded payment cards, gift cards, virtual credits" sit under "Nonfiat currency and stored value"; "Seller-maintained stored value or credits may be subject to limits".
- Restricted: "Sale of in-game currency or game items, unless the business is the operator of the virtual world".
- Prohibited: "Pyramid schemes"; "Multilevel marketing"; "Businesses offering unrealistic incentives or rewards as an inducement to purchase".

Seller-issued, seller-redeemed credits are the supported case, "subject to limits" that Stripe does not publish. Gifting a spend-only credit is not transmission of money, but Stripe decides that, not the site. **Describe the credits, the gift feature and its caps in the onboarding form and in a message to Stripe support, and keep the reply.** An account closed after launch for an undeclared feature is the worst outcome on this page.

### 2.8 Conclusion: the limits, the words, and what is left

**The platform's limits today** (`functions/_lib/config.js`, `docs/platform/SETUP.md`): only purchased credits; 21-day clearing; gifted credits cannot be gifted on; bounty and admin credits cannot be gifted; minimum $1; $20 a day; $100 a month; five gifts a day; both accounts seven days old; purchases capped at $500 a day.

| Limit | Verdict | Why |
|---|---|---|
| Purchased-and-cleared credits only | Keep | Stops a stolen card being emptied into a clean account |
| Spend-only, no cash-out, ever | Keep; the most important one | Cash-out is what made the 2017 DFPI credit open loop and what makes a virtual currency "convertible" |
| One hop, no re-gifting | Keep | A chain of transfers is what a value-transfer system looks like |
| $20 a day, $100 a month, five a day | Keep | Well inside every threshold read; small enough that nobody would build a market on it |
| Both accounts seven days old | Keep | |
| 21-day clearing | Keep, or 30 | See 1.6 item 6 |
| **Balance cap** | **Add: no purchase or incoming gift may take an account above $1,000** | FinCEN's exclusion is $2,000 of value on the account on any day; a purchase cap alone does not ensure it |
| **Incoming cap per recipient** | **Add: $100 a month received, from all senders together** | Without it, many senders can pool into one account, which is the laundering pattern and the secondary-market pattern |
| **Reversal** | **Add: a gift is cancelled or taken back if the purchase that funded it is refunded or disputed, and the terms say so** | Disputes run to 120 days, far past any clearing period. SLOP publishes this |
| **Named recipient** | **Add if missing: the gift goes to an existing account, or to one exact verified sign-in identity; an unclaimed gift returns after 30 days** | A bearer link that anyone can redeem is a gift *code*, which is what gift-card law describes |
| **Adults, US** | **Add: sender and recipient both 18+ and, at launch, both in the US** | Section 3; and each other country is a separate e-money question |
| **No fee on gifts** | Keep it free | A fee for moving value is what a transmitter charges |
| **No free-text message** | Add: a fixed line or none | Free text between strangers is a messaging channel; see section 3 |
| **Nothing in return** | Add to terms: credits may not be sold, traded, or given in exchange for anything | Closes the secondary market in words as well as in code |
| Gifting counts as use | Add: gifted credits are no longer refundable to the sender; the recipient has no refund right | SLOP publishes this |
| Purchase cap $500 a day | Lower to $100 a day for the first 30 days | Section 1.6 |

**Words to use, in the terms and on screen**

- "Credits are closed-loop service credits. They can be used only on [site], for [site]'s own services."
- "Credits are not money, a bank or stored-value account, a gift card or gift certificate, or a digital asset. They have no cash value and cannot be redeemed for cash, **except where the law requires**." Keep the last five words: California may require it under $15.
- "Credits cannot be sold, traded or transferred, except through the Spread the knowledge feature, and never in exchange for money or anything of value."
- "Purchased credits do not expire." Promotional credits: "Promotional credits were not purchased, cannot be shared, and expire on the date shown."
- Screen: "Spread the knowledge", "share credits with", "send 5 credits-dollars of usage to".
- State the caps and the reversal rule on the screen where the gift is sent.

**Words to avoid**

- "gift card", "gift certificate", "voucher", "code" (they name the regulated thing).
- "send money", "pay", "transfer funds", "wallet", "balance transfer", "cash", "withdraw", "payout" (they describe transmission).
- "tip" (a tip is a payment to a person for something; it also invites the tax question of who earned it). "Dap up" is slang for a greeting and carries none of this, but it is another product's label.
- "earn" for anything that came from another user.
- "token" or "coin" for the unit.

**Things never to build without new advice:** cash-out or refund to anyone but the buyer's own card; a place to list, request or trade credits; credits accepted by anyone else; credits on a blockchain; gifts across borders; a fee on gifts; re-gifting.

**For the lawyer (one hour, a payments or fintech lawyer, ideally California-admitted):**

1. Does capped, one-hop, spend-only gifting keep the credits within FinCEN's closed-loop exclusion and outside California's Money Transmission Act and Digital Financial Assets Law? Same question for the owner's home state.
2. Does Civil Code 1749.5 apply to purchased credits or to gifted ones? If so, who can demand cash under $15?
3. May unused credits be forfeited on account deletion?
4. Unclaimed-property reporting for non-expiring balances.
5. Review of the terms wording above.

### 2.9 Promotional invites, referral rewards, tax

**Trial invites with free usage.** A small amount of usage given free, not bought, that expires on a stated date, is a promotional credit. It is in the "loyalty, award, or promotional" exclusions of Regulation E and of California 1749.5 so long as no money is given for it and the expiry is shown [P]. It is not stored value anyone paid for. This is the lowest-risk growth tool on the page. Cost is the only limit: at Haiku 5.5 prices, $0.25 of usage is some hundreds of small actions.

**Referral reward: $10 once, one level, on a real purchase.**

- *Pyramid?* The FTC's test [P] ([business guidance, April 2024](https://www.ftc.gov/business-guidance/resources/business-guidance-concerning-multi-level-marketing)): participants pay for "the right to sell a product" and the right to rewards for recruiting "which are unrelated to the sale of the product to ultimate users". Here nobody pays to take part, there is one level, and the reward follows a real purchase by a real user. It is far from the test. **Confirmed on the text, with one caution from the same page:** the FTC says there is no safe harbour and looks at how a plan works in practice. Do not add levels, and do not let the reward exceed what the friend spent.
- *Disclosure.* FTC's Endorsement Guides FAQ [P] ([page](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)): "It's always safer to disclose"; "Your company is ultimately responsible for what others do on your behalf"; the disclosure belongs with the recommendation. The FAQ does not discuss refer-a-friend links by name; applying it to them is inference. Put the line in the share text the site generates: "I get credits if you buy."
- *Stripe* prohibits "unrealistic incentives or rewards as an inducement to purchase" [P]. $10 for a $10 purchase is close to that description.
- *Economics.* DERIVED: a $10 reward costs $9.09 of model spend when used. The site keeps $0.91 on a $10 pack. The friend must buy about **$100** of credits before the reward is paid back. At a 10% markup a $10 reward does not fit. Options: a reward of 10% of the friend's first purchase, capped at $5; or $2; or a $10 promotional credit that expires in 90 days and is released only when the friend's cleared purchases reach $50.
- *Tax on rewards.* Whether in-kind credits are reportable income, and the form 1099 threshold, were not verified. **ACCOUNTANT.**

**Sales tax and VAT, in brief.**

- No state taxes "credits" as such. The question is whether the service they buy (software as a service, or a digital service) is taxable in the buyer's state, and when. A July 2026 McDermott analysis says AI token products may be classed as SaaS, remotely accessed software or something else depending on the state, and that whether tax falls at sale or at use depends on whether the credit can be spent across differently taxed things [S].
- Remote sellers owe nothing in a state until they pass its threshold, $100,000 of sales a year in most; about 16 states have dropped the old 200-transaction test (Illinois from 1 Jan 2026, Kentucky from 1 Aug 2026) [S]. A small launch will pass no other state's threshold.
- **The owner's home state has no threshold.** If it taxes this kind of service, tax is due from the first sale to a resident. **ACCOUNTANT:** is it taxable at home, and at sale or at use.
- EU and UK VAT applies from the first sale to a consumer there, with no threshold for outside sellers [earlier doc]. **Sell to US billing addresses only at launch** (Stripe Checkout can restrict this).
