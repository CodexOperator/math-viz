# Legal flags, in plain words

Written 2026-12-07.

**This is not legal advice.** It was written by an AI model reading public pages. It is a list of questions to take to a lawyer and an accountant before the site takes anyone's money. Laws differ by country and by US state and change often. Where a rule is named, it is a pointer to what to ask about, not a statement of what applies to you.

Nothing in the code switches on payments by itself. Until Stripe keys are set, none of this is live.

## 1. Selling prepaid credits ("stored value")

What the site does: a person pays once, gets credits, and spends them here on model usage. Credits cannot be turned back into cash and cannot be spent anywhere else.

Why it matters: money held for later use is regulated in many places. Systems usable only with the one seller ("closed loop") are usually treated most lightly; the lines to check:

- **United States, federal.** FinCEN's prepaid-access rule leaves out closed-loop prepaid access where no more than $2,000 can be loaded in a day and it cannot be redeemed for cash. The code caps purchases at $500 a day per account and has no cash-out. Ask: does **gifting between users** change the "closed loop" analysis (a transfer of value from one person to another is what money-transmission rules look at)?
- **United States, gift-card rules.** 12 CFR 1005.20 (Regulation E) and state gift-card laws restrict expiry dates (generally not under five years) and inactivity fees on gift cards and gift certificates. **The code has no expiry and no fees.** Do not add either without advice. Ask whether these credits count as a "gift certificate" at all.
- **United States, unclaimed property.** Many states treat unused prepaid balances as "abandoned" after some years and require them to be reported or handed to the state. Ask which states, and whether keeping no address for the buyer helps or hurts.
- **Some US states** require small remaining balances on gift cards to be redeemable for cash on request (California: under $10). Ask whether that reaches these credits.
- **European Union / United Kingdom.** The payment-services rules exclude instruments usable only "within a limited network" or for a very limited range of goods (PSD2 Article 3(k), and the UK equivalent). Ask whether gifting is compatible with that exclusion and whether any notification threshold applies.
- **Stripe's own rules.** Its restricted-businesses list says: "Seller-maintained stored value or credits may be subject to limits" ([stripe.com/legal/restricted-businesses](https://stripe.com/legal/restricted-businesses)). Tell Stripe what you are doing when you open the account.

Decisions the owner must make and publish: credits never expire (or a lawful expiry); no cash redemption except where the law requires; what happens to credits when an account is deleted (the code forfeits them and the screen says so; a lawyer may want unused purchased credits refunded instead).

## 2. Gifting between users

The code allows gifts only from credits the sender bought, after the clearing period, with daily and monthly caps, and gifted credits cannot be passed on. That is designed against fraud, and also keeps gifts from working like a payment system.

Ask: is a capped, non-redeemable, one-hop gift of credits "money transmission" or "e-money" anywhere your users live? If the answer is unclear, the simplest safe choice is to launch with gifts off (set `GIFT_DAY_CENTS=0`) and turn them on after advice.

## 3. Referral rewards

What the site does: one reward ($5 of credits, not cash) to the person whose link a new user followed, once, when that new user's first purchase over $5 clears. Nothing for referrals of referrals.

Flags:

- **Pyramid and multi-level rules.** One level, a reward tied to a real purchase, and no payment to join keep this far from a pyramid in the usual tests (the FTC looks at whether rewards come from recruiting rather than from real sales). Stripe prohibits "pyramid" and "multi-level marketing" businesses outright. Do not add levels.
- **Disclosure.** In the US the FTC's Endorsement Guides expect a person who is rewarded for recommending something to say so. The invite text in the account sheet should carry a short line such as "I get credits if you buy". Ask the lawyer for the wording; equivalents exist in the UK (CMA/ASA) and EU.
- **Unsolicited messages.** If users send their link by email or text, anti-spam laws (US CAN-SPAM, EU/UK e-privacy rules) can reach the site that rewards the sending. The site sends no messages itself. Do not add a "send invites to your contacts" feature without advice.
- **Tax on rewards.** Credits given as a reward may be income to the person receiving them, and above some yearly value may need reporting (in the US, forms 1099). The lifetime cap is 100 bounties, $500 of credits. Ask the accountant.
- **Local bans.** A few countries restrict paid referral schemes for some products. Ask for the countries you sell to.

## 4. Sales tax, VAT, GST

Selling digital services to consumers is taxed where the **buyer** is in most of the world, often from the first sale:

- **EU and UK**: VAT is due in the buyer's country on digital services sold to consumers, with no small-seller threshold for sellers outside the EU/UK. The EU has a one-stop registration (OSS); the UK needs its own.
- **United States**: sales tax by state once sales pass that state's threshold; states differ on whether software-as-a-service or digital goods are taxed.
- **Credits are a wrinkle**: under EU voucher rules, tax can be due when a "single-purpose" credit is **sold**, or when a "multi-purpose" one is **used**. Which kind these are decides when the tax is counted.
- Other countries (Canada, Australia, India, and more) have their own digital-services rules.

The code has a switch for Stripe Tax (`STRIPE_TAX=1`, about 0.5% of each taxed payment), which works out and collects the tax at checkout. It does **not** register you anywhere or file returns. The accountant must choose: the tax code (`txcd_10000000` is the general "electronically supplied services" code; `txcd_10103000` is software as a service for personal use), whether prices include tax, and where to register. Until that is done, consider selling only in your own country (Stripe Checkout can restrict by billing country in Radar rules).

## 5. Refunds and the right to cancel

- **EU/UK consumers** have 14 days to withdraw from an online purchase. For digital content supplied at once, that right can be waived only if the buyer expressly agrees and acknowledges losing it **before** paying. Credits that are unused arguably stay refundable for 14 days. The simplest policy: unused credits are refundable for 14 days, used ones are not.
- **Elsewhere**: a clear, published policy is what card networks expect. A missing policy makes disputes harder to win.
- The code supports any policy: refunds are made in Stripe's dashboard, and the ledger takes back the refunded share.
- Stripe Checkout can show the policy text and require a tick for the terms (`STRIPE_REQUIRE_TOS=1`).

## 6. Terms of service and privacy policy

Both are required in practice: every sign-in provider and Stripe ask for their addresses, and privacy law requires the notice.

The terms should cover at least: what credits are and are not (no cash value, not transferable except by the gift feature, no interest); expiry (none); refunds; what happens on deletion and on a chargeback (credits taken back, account frozen); the referral rules and the right to withhold rewards for abuse; acceptable use of the AI helper (it must pass on the model provider's usage rules); that answers are AI-generated and may be wrong; age limits; who the seller is and how to reach them.

The privacy policy should say what is held (see THREAT_MODEL.md, "Privacy"): a display name, the sign-in provider's id or a wallet address, hashed network and card fingerprints for fraud checks, the credit ledger; that prompts go to the model provider and are not stored by the site; that Stripe handles payment details; how to export and delete; how long ledger and payment records are kept after deletion and why (tax and fraud); the legal bases (GDPR) and the "do not sell" position (CCPA); the processors (Cloudflare, Stripe, the model provider, the sign-in providers).

Under GDPR, expect to need: a record of processing, data-processing agreements with Cloudflare, Stripe and the model provider (all three publish them), and an answer on international transfers.

## 7. Age limits

The site teaches mathematics, so some visitors will be under 18. That is fine for the free site. It is a problem for accounts, payments and the AI helper:

- **Model provider rules.** Anthropic's usage policy has specific requirements for products that serve minors, and its consumer products are 18+. Its usage policy says organisations whose products are used by minors must follow added safeguards (age checks, content filtering, monitoring and reporting, and telling Anthropic). Read the section on minors at [anthropic.com/legal/aup](https://www.anthropic.com/legal/aup) and decide: either the AI helper is 18+ only, or the safeguards are built.
- **US COPPA**: collecting personal data from children under 13 needs verified parental consent. **GDPR Article 8**: consent for online services from a child is valid only from 13 to 16 depending on the country. **UK Children's Code**: design duties for services likely to be accessed by children.
- **Payments**: a minor generally cannot make a binding purchase; card disputes by parents are common.
- Sign-in providers have their own minimum ages (usually 13).

The simplest defensible launch: accounts, purchases and the AI helper are for adults (18+), stated in the terms and on the sign-in sheet; the free lessons stay open to everyone with no account. **The code does not ask for or check age.** That is a gap to close before launch, with a lawyer's wording.

## 8. Wallet sign-in and sanctions

Signing in with a wallet is only a way to prove "I am the same person as last time". No crypto is accepted as payment; no token is issued; the site never asks the wallet for a transaction.

Flags:

- **Sanctions.** US persons may not provide services to sanctioned people, and OFAC publishes some wallet addresses on its sanctions list. OFAC's guidance for the virtual-currency industry expects risk-based screening. Because money here comes only through Stripe (which screens payers), the risk is low, but a wallet address is the one identifier the site holds that can be on a list. **The code does no screening.** Ask whether a check of wallet addresses against OFAC's published list at sign-in is needed. Note that listings change (Tornado Cash addresses were delisted on 21 March 2025).
- **Geography.** Sanctions also cover whole regions. Stripe and Cloudflare block some of this; ask whether more is needed.
- **Do not** add crypto payments, tokens, or rewards paid on chain without separate advice: each would change the picture completely.

## 9. Reselling model access

The AI helper sends the user's messages to a model provider using **the owner's** key and charges credits for it. The provider's terms decide whether that is allowed. Lines read on 2026-12-07; read the current pages before launch.

**Anthropic, Commercial Terms of Service** ([anthropic.com/legal/commercial-terms](https://www.anthropic.com/legal/commercial-terms)):

- Section A.1 allows use of the services "including to power products and services Customer makes available to its own customers and end users".
- Section D.4 says a customer may not "resell the Services except as expressly approved by Anthropic".

**Anthropic, Usage Policy** ([anthropic.com/legal/aup](https://www.anthropic.com/legal/aup)) lists among things not to do: "Resell, proxy, or otherwise provide access to Claude through unauthorized means". It also expects products to tell users they are talking to an AI.

What that means in plain words: building a tutor that uses the model is the allowed case. Selling raw, general-purpose access to the model is the forbidden case. A metered proxy at `/api/llm` that accepts any system prompt and any conversation sits **between** the two. The route today is deliberately narrow (no hosted tools, fixed model list, signed-in users, small daily budgets), but it does not force a tutoring prompt.

To do before launch:

1. Ask Anthropic in writing whether a credit-metered AI helper inside an educational site, priced per use, is fine under D.4 and the usage policy, and keep the answer.
2. Strongly consider having the server set the system prompt (or a fixed preamble) so the route can only be a maths tutor. That moves the product clearly to the allowed side. It is a small change in `functions/_lib/llm.js`, left for the owner's decision because the AI helper's design belongs to another part of the project.
3. Say in the interface that answers come from an AI model and name the provider if its terms require it.
4. Pass the provider's usage rules on to users in the site's terms. The owner is answerable to the provider for what users do.
5. Check the provider's rules on showing its name and marks.

Other providers (OpenAI, Google Gemini) are not wired in. Their terms have similar clauses about end users and about not reselling keys or raw access; read them before adding either.

**Bring-your-own-key** use never touches the server: the user's key calls the provider straight from the browser under the user's own agreement with the provider. Say so in the terms, and never store those keys on the server.

## 10. Smaller items

- **Receipts and invoices.** Many countries require a receipt or VAT invoice with specific content. Stripe's emailed receipts cover the basics; `STRIPE_INVOICES=1` creates invoices (for a fee).
- **Seller identity.** EU and UK rules require the seller's name, address and contact to be shown before purchase.
- **Price display.** Consumer law in many places requires the total price including tax before payment. Stripe Checkout shows it; the pack buttons on the site show pre-tax prices unless `STRIPE_TAX_BEHAVIOR=inclusive`.
- **Accessibility.** Selling to the public online brings accessibility duties in the EU (European Accessibility Act, in force since June 2025) and expectations elsewhere. The account sheet was built keyboard- and screen-reader-first but has not been audited.
- **Record keeping.** Payment and tax records usually must be kept for six to ten years. The ledger keeps anonymous rows after deletion for this reason.
- **Business form and insurance.** Taking payments as an individual exposes personal assets. Ask about a company and about cover for chargebacks and data incidents.

## One-page list for the lawyer and the accountant

1. Are these credits regulated stored value, e-money or gift certificates where we sell? Does user-to-user gifting change that?
2. May credits be forfeited on account deletion? Must small balances be redeemable?
3. Unclaimed-property duties for unused balances.
4. Is the one-level referral credit lawful where we sell? Disclosure wording. Tax reporting on rewards.
5. Where must we register for VAT/sales tax, from what date, and are credits taxed on sale or on use?
6. Refund and 14-day withdrawal wording.
7. Terms and privacy policy drafts; data-processing agreements; transfers.
8. Minimum age and how to state or check it; duties if minors use the AI helper.
9. Is wallet-address sanctions screening needed?
10. Written confirmation from the model provider that the metered helper is permitted.
