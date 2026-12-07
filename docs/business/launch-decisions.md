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

---

## 3. Children

### 3.1 The owner's reasoning, checked

"No person-to-person forum, only knowledge maps, so it is safe for school children without age checks." Half right.

- **Right:** with no messaging, no profiles and no comments, the worst child-safety risk (a stranger contacting a child) has no channel. That matters and should be kept.
- **Not covered by it:** (a) privacy law cares about what the site *collects* from a child, not about forums; (b) a shared global map that users add to is user content, forum or not; (c) an AI helper that answers a child is a product "serving minors" under the model provider's rules; (d) a child cannot make a binding purchase; (e) a gift feature with a message field is a person-to-person channel.

### 3.2 COPPA

- The amended rule was published 22 April 2025, effective 23 June 2025, with compliance due **22 April 2026** for almost everything; that date has passed and no extension was found [S, several law firms; the Federal Register text is at [90 FR 16918](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule), not opened today]. Additions: separate parental consent for disclosure to third parties, a written security programme, a written retention policy with no indefinite retention.
- FTC's COPPA FAQ [P] ([page](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions); its body predates the amendments):
  - The rule applies to operators that collect, use or disclose personal information from children under 13. A site that collects none has nothing to get consent for.
  - A general-audience site need not "ask the age of visitors"; it is caught when it has actual knowledge.
  - A site **directed to children** is judged on subject matter, visual content, language, and (added in 2025 [S]) marketing materials, reviews, and the ages of users of similar services. Such a site must treat every visitor as a child.
  - A **mixed-audience** site (child-directed, but children are not the primary audience) may use a neutral age screen and apply COPPA only to those who say they are under 13. It "may not block children from participating altogether". The screen must not default to 13 or over.
  - A persistent identifier alone is personal information, but needs no consent when used only for "support for internal operations" (running and analysing the site); behavioural advertising is excluded from that.
  - Schools "may act as the parent's agent" only "in the educational context", and only if the operator lets the school review and delete the data.
- **Where this site falls is a judgement.** University-level content (the atlas maps a 400-level course) points to a general audience. Marketing it "for school kids", cartoon styling or primary-school topics would point to child-directed. **Marketing copy is evidence.** Say "students", "learners", "high school and up"; do not say "kids".
- **LAWYER:** general audience, mixed audience or child-directed, given the actual content and copy.

### 3.3 State laws on minors

- **App-store laws** (Texas SB 2420, enforceable since the Supreme Court declined on 6 July 2026 to lift the appeals court's stay; Utah's developer duties from 6 May 2027; Louisiana from 1 July 2027; Alabama enacted, under challenge) [S] ([InfoLawGroup](https://www.infolawgroup.com/insights/2026/7/7/supreme-court-clears-the-way-texass-app-store-accountability-act-is-now-enforceable), [FPF comparison](https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/)). They bind app stores and the developers of apps sold through them. A website that is not in an app store is, on these summaries, outside them. **Shipping a native app would bring them in.**
- **California AB 1043** (Digital Age Assurance Act), in force **1 January 2027** [S] ([Kelley Drye FAQ](https://www.kelleydrye.com/viewpoints/blogs/ad-law-access/faq-digital-age-assurance-act-california-youth-safety-on-the-internet)): operating systems must offer developers an age-bracket signal; a developer who receives one is treated as having "actual knowledge" of the bracket. Whether and how it reaches a plain website was **not determined**. If the site ever requests the signal, it will know who is under 13. **LAWYER.**
- State design-code laws, state laws on AI chatbots and minors, and state comprehensive privacy laws' rules on teenagers were **not reached today**. Most privacy laws have size thresholds a small launch will not meet [K]. **LAWYER:** a short list for the home state and California.

### 3.4 Schools

[K] throughout, apart from the FTC lines above; not re-read today.

- FERPA binds schools, not vendors. It reaches a vendor when a school shares student records with it or directs students to make accounts, usually by contract terms.
- Many states add their own student-data laws that bind the vendor directly once a school uses the service for a school purpose, and districts ask for a signed data agreement.
- **Least burden:** at launch, nothing for schools that involves student accounts or student data. A teacher may show the free maps on a projector or link to them; that collects nothing. "Class packs" (growth doc, section 7) wait for a lawyer and a data agreement.

### 3.5 What the providers and sign-in services require

| Who | Rule | Source |
|---|---|---|
| Anthropic, usage policy | A minor is anyone under 18. "Products serving minors, including organizations providing minors with the ability to directly interact" with the model must follow the extra guidelines and all applicable laws | [P] [AUP](https://www.anthropic.com/legal/aup) |
| Anthropic, guidelines for organisations serving minors (updated 16 Mar 2026) | Suggested measures: "Age verification systems", "Content moderation and filtering", "Monitoring and reporting mechanisms", a child-safety system prompt. Must comply with child-privacy law such as COPPA and state that compliance publicly. "Organizations must disclose to their users that they are interacting with an AI system". Anthropic "will periodically audit"; a high violation rate "may lead to the suspension or termination of your account" | [P] [article](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors) |
| OpenRouter (the suggested bring-your-own-key route) | "You must be at least 18 years of age to use the Service" | [P] |
| Stripe | Its age rule is for the *account holder* (13+, with an adult representative under 18). Nothing was found on the age of a merchant's customers | [S] summary of Stripe's agreement and support page |
| Contract law | A minor's purchase is generally voidable, and a parent's dispute of a child's charge is a chargeback like any other | [K] |
| Google sign-in | Children under 13 can hold supervised accounts and, with a parent's approval, sign in to third-party sites | [S] Google Family Link help, and a 2021 news report |
| GitHub sign-in | Minimum age 13 | [K]; not found in today's search |

**So sign-in alone does not prove a user is 13, and nothing proves 18.** An AI helper open to anyone who signs in is, on Anthropic's wording, a product that may serve minors, with the safeguards and the audit that go with it.

### 3.6 Least-burden design: build and avoid

**Build**

1. **The study content needs no account and collects nothing personal.** No sign-up prompt, no email box, no free-text field that is sent to the server, no third-party scripts, cookieless analytics only (launch-playbook.md section 6). State preferences stay in the browser. This part is then outside COPPA whatever the audience.
2. **Accounts, purchases, gifting, the AI helper and bring-your-own-key are for adults (18+)** at launch. One screen before the first sign-in: a neutral question for year of birth (no default, no hint), and a tick for the terms. Under 18: no account is made, nothing is stored, and the message is "the maps are free and need no account". Keep only an "is an adult" flag, not the year.
3. **Say it in the terms and the privacy policy:** accounts are 18+; the site does not knowingly collect personal information from children under 13; how a parent can ask for deletion.
4. **Delete on knowledge.** If the site learns an account belongs to a child, close it, delete its data, and refund unused purchased credits to the card.
5. **The AI helper says it is an AI** at the start of each session (Anthropic requires this for every consumer product, adults included), carries a system prompt that keeps it to mathematics, and has a report button.
6. **The shared map: nothing a user typed goes public unreviewed.** Three workable forms, in order of safety: (a) only model-written nodes are shared, and the user's prompt is never shown; (b) user text passes a moderation model and then a human queue before it is public; (c) user additions stay private to the account. No images or uploads from users. No author names on public nodes beyond a chosen display name that is itself screened; no links in user text. A "report this node" control on every shared node and a way to take a node down within a day.
7. **Gifts carry no free text** (section 2.8).

**Avoid**

- A forum, comments, direct messages, public profiles, "friends" or follower lists.
- Age *verification* (documents, face scans). It is not required for this design and would create the sensitive data the design avoids.
- Advertising and third-party trackers of any kind.
- Marketing to under-13s, or copy that says "kids".
- A native app in an app store, until the app-store laws are understood.
- School or classroom accounts, until there is a lawyer-reviewed data agreement.

**Later, if the owner wants under-18s to use the AI helper:** it is possible. It needs Anthropic's safeguards for minors, a public compliance statement, parental consent under 13, and a parent paying. That is a project, not a launch setting.

**Not verified:** the federal duty to report child sexual abuse material once aware of it (18 U.S.C. 2258A) and the 2025 TAKE IT DOWN Act's notice-and-removal duty for platforms hosting user content are [K]; with no user images or uploads the exposure is small. **LAWYER:** what a text-only shared map owes.

---

## 4. Business structure and privacy

### 4.1 What "anonymous" can and cannot mean

"Monetize anonymously without revealing any actual business structure" splits into three things.

| Aim | Achievable? |
|---|---|
| The owner's personal name absent from public records and from the site | Yes, lawfully, with care |
| The business having no visible identity | No. Buyers must be told who the seller is, and Stripe shows them |
| The owner unknown to Stripe, the bank, the IRS or the state | No, and it must not be attempted |

### 4.2 Federal beneficial-ownership reporting: checked today

FinCEN's own page [P] ([fincen.gov/boi](https://www.fincen.gov/boi)): an alert updated **11 August 2026** says FinCEN finalised its rule, effective **14 August 2026**: "U.S. companies are exempt from BOI reporting requirements and therefore, are no longer required to file BOI reports." US persons need not provide the information to reporting companies. This makes permanent the interim rule published 26 March 2025. Foreign companies registered in the US still report [S].

- **Verified:** a US-formed LLC owned by a US individual files nothing with FinCEN under the Corporate Transparency Act today.
- **Still true:** banks and payment companies collect beneficial ownership under their own rules [S]. The exemption changes nothing at Stripe or the bank.
- This area reversed several times in 2024 to 2026. Re-read the page on the day of forming the company.

### 4.3 States that keep owners off the public record

[S] ([Wolters Kluwer, 12 Nov 2025](https://www.wolterskluwer.com/en/expert-insights/anonymous-llcs-privacy-states-and-formation-steps)); fees are from that page and a commercial blog. **Check each Secretary of State's site before filing.**

| State | To form | Each year | Owners on the public filing? |
|---|---|---|---|
| New Mexico | $50 | no annual report | No |
| Wyoming | $100 | $60 minimum annual report | No |
| Delaware | $110 | $300 tax | No |
| Nevada | higher | annual list | A manager or member is listed |

What is public in all of them: the company's name, its registered agent's name and address, and whoever signs as organiser. Use a commercial registered agent and let the agent or a lawyer sign as organiser; do not act as your own agent, because the agent's address is public.

**The catch that matters most [K; confirm].** A company formed in Wyoming but run from the owner's home in another state is usually "doing business" in the home state and must register there as a foreign LLC, pay that state's fees, and file whatever that state makes public. Some home states list managers or members publicly; California does, and charges a minimum franchise tax of about $800 a year. In that case the out-of-state LLC adds cost and buys little privacy. Lawyers sometimes use two layers (a private-state holding LLC as the listed manager). **LAWYER:** what the home state publishes, and whether a second layer is worth it.

### 4.4 Who still learns who the owner is

- **Stripe.** "Know Your Customer" obligations "require us to collect and maintain this information for all users" [P] ([account set-up](https://docs.stripe.com/get-started/account/set-up)). For an LLC expect the EIN, the legal name and address, and for the representative and any 25% owner: name, date of birth, home address, Social Security number [K for the list of fields].
- **The bank**, on opening the business account: the same. An LLC whose public record shows no owner may be asked for its operating agreement [S].
- **The IRS**: the EIN application names a "responsible party" with their Social Security number [K]. Stripe reports the business's gross payments on form 1099-K above the federal threshold [K; threshold not checked].
- **The state**: tax registrations; the registered agent holds a contact.
- **Courts**: a subpoena to the registered agent, the registrar, Stripe or the host reveals the owner. Privacy here is from the public, not from legal process.

### 4.5 What customers see, and what must be shown

**Stripe shows customers** [P]: "Business name and website URL", "Support email address, phone number, and address", "Support site URL", "Statement descriptor text", on card statements or email receipts. The statement descriptor must reflect the "Doing Business As (DBA) name", 5 to 22 characters [P] ([descriptors](https://docs.stripe.com/get-started/account/statement-descriptors)). So: use the brand or the LLC name, a role email (support@), a business phone number that is not a personal mobile, and a business address that is not a home. An unrecognisable descriptor causes disputes, so the brand name buyers saw is the right one.

**The site must show** (Stripe's website checklist [P], [page](https://docs.stripe.com/get-started/checklist/website)): what is sold; the currency; "Customer service contact information" (more than a form); a refund policy; a privacy policy; terms of any promotion; that payment data is handled securely. A business address is recommended "if you have a physical address".

**The law requires more than Stripe does.**

- California Business and Professions Code 17538(d): for a buyer in California, a seller on the internet must, before accepting payment, disclose its refund policy and "the legal name under which the business is conducted", with a street address [S] ([FindLaw summary](https://corporate.findlaw.com/law-library/new-california-law-california-business-amp-professions-code.html); the statute text was not opened). It reaches sellers outside California. So **the LLC's legal name and an address belong in the terms or the footer.** Whether a registered agent's or a mail-service address satisfies it: **LAWYER.**
- A privacy policy is required by California law for any site collecting personal information from Californians [K], and by every sign-in provider.
- EU and UK rules require the seller's name and geographic address before purchase [earlier doc]; not in scope while sales are US-only.

**The domain.** Registrars redact an individual's contact details in public WHOIS by default or for a small fee; registering the domain to the LLC at its business address is cleaner still [K]. A domain leaks in other ways [K]: old WHOIS history if it was ever registered openly, certificate-transparency logs that list every hostname, the mail provider in DNS records, analytics or ad identifiers shared with the owner's other sites, a public code repository under a personal account, commit author names and emails, the "from" address on receipts, and the name on app-store or social accounts. These, not the state filing, are how small sites are usually traced. Put the site behind a proxy host (it already is), keep the repository private or under the LLC, and check each item before launch.

### 4.6 Tax, liability and yearly cost

- **Tax [K; ACCOUNTANT].** A single-member LLC is ignored for federal income tax by default: profit goes on the owner's own return and bears self-employment tax. The LLC gets its own EIN (free) so the owner's Social Security number is not given to vendors. A C-corporation pays its own tax and the owner pays again on dividends, with payroll and a corporate return to run; at this size it costs more than it saves. Revisit an S-corporation election only when profit is well into five figures.
- **Prepaid credits are a liability until used** [S, Aprio]: money for unspent credits is owed service. Keep it in the business account and do not treat it as profit. **ACCOUNTANT:** when revenue is recognised, and sales tax (2.9).
- **Liability.** An LLC separates business debts from personal assets only if it is treated as separate: its own bank account, no mixing of money, contracts and terms in the LLC's name, records kept. It does not shield the owner from their own wrongful acts or from anything personally guaranteed [K]. It is the entity that should hold the Stripe account, the provider accounts and the domain.
- **Insurance.** A small cyber and general-liability policy was not priced. **Ask a broker.**

| Yearly cost, small launch | Low | High | Basis |
|---|---|---|---|
| State fees | $0 (New Mexico) to $60 (Wyoming) | $300 (Delaware), or about $800 where the home state charges a franchise tax | [S], [K] |
| Registered agent | $50 | $150 | estimate, not priced today |
| Business address or mail service | $0 | $200 | estimate |
| Domain with privacy | $15 | $50 | estimate |
| Accountant (return, sales-tax set-up) | $300 | $1,000 | estimate |
| Lawyer, once (terms, privacy policy, sections 2 and 3) | $500 | $3,000 | estimate |
| Stripe | no fixed fee | Stripe Tax 0.5% where registered | [P] |

### 4.7 Recommendation and checklist

**Recommendation.** One single-member LLC, taxed by default, with a brand name as its trading name. Form it in the home state if that state keeps members off the public record or if it would require foreign registration anyway; otherwise New Mexico or Wyoming through a commercial registered agent. Be fully open with Stripe, the bank, the IRS and the state. Be private towards the public by using the LLC's name, a business address, a role email and a clean domain. Do not spend on layered structures before there is revenue.

1. Ask a lawyer or the Secretary of State's site: what does the home state publish about LLC members and managers, and does a foreign LLC run from home have to register?
2. Form the LLC with a commercial registered agent; the agent or lawyer signs as organiser. Write a one-page operating agreement.
3. Get an EIN from the IRS (free, online).
4. Open a business bank account in the LLC's name. Fund it; never pay personal bills from it.
5. Register for state tax accounts as the accountant directs.
6. Move the domain to the LLC with WHOIS privacy; set up support@ and a business phone number and address.
7. Open the model-provider account and the Stripe account in the LLC's name, with true owner details. In Stripe's public settings use the brand name, the role email, the business address and a descriptor buyers will recognise.
8. Publish terms, privacy policy and refund policy naming the LLC and its address.
9. Run the leak check in 4.5.
10. Re-read [fincen.gov/boi](https://www.fincen.gov/boi) and note the date.

---

## 5. Anything else that would stop Stripe and bring-your-own-key at launch

### 5.1 Stripe

**Restricted-business list** [P] (updated 22 Sep 2026), the lines that touch this product:

| Line | Meaning here |
|---|---|
| "Seller-maintained stored value or credits may be subject to limits" | Supported, with limits Stripe does not publish. Declare it |
| "Peer-to-peer money transmission" (prohibited) | The gift feature must be, and be described as, sharing a service credit, never sending money. Declare it |
| "No-value-added services, including the sale or resale of a service without added benefit" (prohibited) | A second reason not to sell raw model access at cost plus 10% |
| "Pyramid schemes", "Multilevel marketing", "unrealistic incentives or rewards as an inducement to purchase" (prohibited) | One level only; keep the referral reward small against the purchase |
| Adult content, including "artificial-intelligence generated content" of that kind (prohibited) | A general-purpose prompt box could produce it. Keep the helper to mathematics by system prompt and action allow-list |

Nothing on the list is specific to AI products beyond that line.

**Dispute thresholds** [P] ([monitoring programmes](https://docs.stripe.com/disputes/monitoring-programs)): Visa's VAMP counts disputes *and* early fraud warnings together. "Non-compliant" is a count of **5** in a month with a ratio of **0.5%** of payments; "excessive" is 1,500 and 1.5% in the US. Mastercard's programme starts at 100 chargebacks and 1.5%. For a site making a few hundred sales a month, five fraud reports in a month is not far away: one card-testing run can do it. Visa "may assess fees" at the lower level. Refunds do not remove a fraud warning already raised.

**Handling disputes.**

- Prevent first: a recognisable descriptor; a receipt that says what was bought; the refund policy linked at checkout; a support address that is answered within a day; "contact us before disputing" in the receipt.
- On a warning: refund small packs at once and take the credits back (1.6 item 7).
- On a dispute: freeze the account's credits, reverse any gift funded by that purchase, and decide whether to counter. Countering costs another $15, returned only on a win [P]. For a $10 or $20 pack, accept unless the evidence is strong.
- Evidence worth keeping for digital goods: the account's sign-in records, the timestamps and addresses of the purchase and of each use of the credits, the terms accepted at checkout, earlier undisputed purchases on the same card.
- Reply to every inquiry: an unanswered one "can escalate to a chargeback that you likely can't win" [P].
- Watch the count weekly (launch-playbook.md section 5 already lists disputes).

**Before going live:** the required pages (4.5); Checkout restricted to US billing addresses; the Stripe Tax decision made with the accountant; webhooks verified; a kill switch for purchases; the onboarding description sent and Stripe's answer filed.

### 5.2 Bring your own key

No money passes through the site, so Stripe is not involved and none of sections 1 or 2 applies. What can still go wrong:

- **Provider terms.** A key belongs to the account that made it. OpenAI's terms forbid transferring keys; Anthropic's guidance is that usage is billed to the key's owner and that subscription logins must not be routed through other products (compute-and-pricing.md 1.4). A user typing *their own* key into *their own* browser, with calls going from the browser to the provider, is the cleanest form. The OpenRouter sign-in flow, where the site never sees a provider key, remains the first choice.
- **Never let the key reach the server.** Keep it in the browser only, send it only to the provider's address, never write it to logs, analytics or error reports, and set a content-security policy that allows connections to the provider and nowhere else (see byo-compute-and-security.md). A key that leaks from this site is the owner's reputation, even if no law is broken.
- **Age.** A person holding a provider key agreed to that provider's terms, which are for adults (OpenRouter states 18 [P]). Keep bring-your-own-key behind the same 18+ screen as accounts.
- **Usage rules still apply.** The site's helper prompt and action list should be the same on a user's key as on the platform's; the site is still the product.
- **Do not charge for it.** A fee on bring-your-own-key traffic would be payment for access to someone else's model with nothing bought from the site.

### 5.3 Could not verify today

- Claude's per-token table on AWS's and Google's own price pages (neither renders in the fetch tool). Parity on global endpoints rests on third-party calculators.
- Any public threshold for negotiated discounts.
- Card-network rules on surcharges and on fees added at checkout.
- "Dap up": the label, the screen and any caps on slop.cc; SLOP, LLC's state.
- The text of California Civil Code 1749.45, Financial Code 2003 and 3102, and Business and Professions Code 17538, read only through summaries or opinion letters.
- The Money Transmission Modernization Act's closed-loop wording; FinCEN's 2013 guidance; any FinCEN or state ruling on gifting closed-loop credits.
- State unclaimed-property treatment of usage credits.
- Whether California AB 1043 reaches websites; state AI-chatbot and design-code laws; state privacy laws' teen rules.
- Stripe's position on the age of a merchant's customers; GitHub's minimum age; the 1099-K threshold.
- Home-state foreign-registration rules and what each state publishes; registered-agent, insurance and professional fees (estimates only).

## For the professionals

**Payments or fintech lawyer (about an hour, before gifting is switched on)**

1. Gifting: FinCEN closed-loop exclusion, California Money Transmission Act and Digital Financial Assets Law, and the home state's equivalents (2.4, 2.5).
2. California Civil Code 1749.5: does it apply; cash-out under $15; who may claim (2.5).
3. Forfeiture of credits on account deletion; unclaimed-property duties (2.5).
4. Terms wording for credits and gifting (2.8).
5. The processing-fee line and all-in price display (1.6).

**General or privacy lawyer**

6. Is the site general audience, mixed audience or child-directed under COPPA; the age screen; AB 1043; what a text-only shared map owes (section 3).
7. Terms, privacy policy, refund policy; the seller-identity disclosure and which address satisfies it (4.5).
8. Home-state LLC privacy and foreign registration (4.3).
9. Referral reward wording and disclosure (2.9).

**Accountant**

10. Is the service taxable in the home state, at sale or at use; Stripe Tax set-up (2.9).
11. Entity tax treatment; books for unspent credits as a liability (4.6).
12. Reporting of referral rewards (2.9).

**In writing from providers**

13. Anthropic sales: is a cost-plus receipt and action-priced helper acceptable, and what is required if under-18s ever use it (1.3, 3.5).
14. Stripe support: the credits, the gift feature and its caps, the referral reward (2.7, 5.1).
