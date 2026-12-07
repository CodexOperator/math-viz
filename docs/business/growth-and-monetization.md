# Growth and monetization: avenues, evidence and caveats

Written 2026-12-07. Every web source was accessed on 2026-12-07. This is research, not legal, tax or accounting advice; the legal sections say where a professional is needed.

**Evidence tags.** **[S]** strong (primary or peer-reviewed source, opened). **[M]** moderate (reputable secondary, one firm's data, a third-party tracker). **[W]** weak (aggregator, unnamed source, conflicting figures). **[A]** anecdote (a founder's account, no control). A dagger (†) means seen only in a search snippet, page not opened. "Mine" marks my own arithmetic or inference. Bracketed keys point to the references.

**The plan being tested.** A model-grown knowledge-graph explorer leading to artifacts, with a shared global graph. Money: prepaid credits only, free bring-your-own-key (BYOK) use, gifting, a one-time one-level $5 referral bounty, no subscriptions.

**Three findings that change the plan** (details below):

1. The bounty as worded loses money on every minimum purchase and lets one person halve their own price with two accounts (section 4).
2. The site uses hash routes (`#t2/flow`). Google does not index those separately, so the public graph earns no search traffic until pages have real paths (section 3).
3. The closest look-alikes (complex-analysis sites, domain-colouring tools) scored 2 to 3 points on Hacker News, while single, deep, polished explorables scored 800 to 4,300. Lead with one finished piece, not with "a platform" (section 3).

---

## 1. Positioning: who pays and why

| Segment | Why they would pay | Fit with credits | Main problem |
|---|---|---|---|
| Students cramming a course | Deadline; the site already maps MAT 412 | Good: bursty use suits pay-as-you-go | Low budgets; minors; academic-integrity worries |
| Self-learners | Curiosity, long horizon | Fair | Many prefer flat rates even when dearer (section 2) |
| Teachers | Class demos | Poor for personal payment; good for a class pack | Need no login, privacy paperwork |
| Researchers hunting gaps | The Wider Map (504 statements with status) | Good if statuses are trustworthy | Trust collapses on one wrong "open" label |
| Makers wanting artifacts | A printable or playable result | Good: a clear price per artifact | Artifact pipeline does not exist yet |
| Explorable-explanation fans | Love of the craft | Donation-like | Small group, but they are the ones who share |

**What happened to comparable products.**

*Maths and explorables.*

- **Brilliant**: subscription, $20/month or $16/month billed yearly [S][brilliant]. Revenue is not public.
- **Desmos**: calculators free to students and teachers, paid for by licensing to 75+ organisations; in May 2022 Amplify bought the curriculum arm and the calculators moved into Desmos Studio PBC [S][amplify-desmos]. Price undisclosed.
- **GeoGebra**: bought by BYJU'S in December 2021, about $100M per one unnamed source [M][tc-geogebra]. After BYJU'S insolvency it remained a standalone unit with its fate unclear (October 2024) [M][tt-geogebra].
- **Mathigon**: bought by Amplify in October 2021 at 600,000+ monthly users, price undisclosed [S][amplify-mathigon]. Two of the three maths-explorable exits went to the same curriculum publisher.
- **3Blue1Brown**: "We do not do brand integrations or sponsorships in videos" [S][3b1b-faq]; 6,367 paying Patreon members per a tracker, earnings hidden [M][gt-3b1b].
- **Khan Academy / Khanmigo**: $4/month or $44/year for learners; $15 per student for districts (250 minimum) [S][khanmigo][khan-district]. The district price fell from $60 to $35 in November 2023 as compute costs fell [S][thejournal]. Khan Academy's FY2025 revenue was $117.5M, 77% of it donations [S][propublica-khan]. A donor-funded giant sets the price ceiling for AI tutoring at about $4/month.
- **Wolfram|Alpha**: Pro at $60/year [S][wolfram]. **Math Academy**: $49/month [S][mathacademy].
- **Observable**: its February 2024 pricing change charged viewers as well as editors, drew a public backlash, and was walked back [S][observable-forum].
- **ShaderToy**: 101 paying patrons, an estimated $159 to $823/month [M][gt-shadertoy]. **Nicky Case**: 625 patrons, about $1,900/month [M][gt-ncase]. **Bartosz Ciechanowski**: 541 patrons, an estimated $730 to $5,000/month [M][gt-ciechanowski]. Base rate for beloved free explorables funded by fans: hundreds to low thousands of dollars a month.

*Knowledge tools.*

- **Obsidian**: free app, paid Sync ($4/month) and Publish ($8/month), a $25 one-time supporter tier, "100% supported by our users, not investors", seven named staff [S][obsidian-pricing][obsidian-about]. The tool is free; the hosted service costs money.
- **Kinopio** (solo developer): $8/month, $80/year, or $250 lifetime. The founder priced lifetime at about three times yearly "because that was the average churn length" and treats one-time sales as supplementary revenue [S][kinopio][pketh].
- **tldraw**: moved from Apache-2.0 to a non-commercial licence in December 2023 [S][tldraw]. Choose a licence once.
- **TypingMind**: one-time licence ($39 to $99) where users bring their own API key [S][typingmind]; relayed founder figures of about $500K in the first year [W†]. This is the best evidence that a one-time-purchase, BYOK product can earn real money.
- **Kagi**: tried per-search billing in March 2023 and dropped it six months later to simplify billing [S][kagi-1][kagi-2].

*Research tools.* All sell subscriptions: Elicit $49/month [S][elicit]; Consensus $20/month [S][consensus]; Connected Papers free for 5 graphs/month [S][connectedpapers]; ResearchRabbit, once fully free, was acquired by Litmaps in May 2025 and now has a $10/month tier [S][rr-pricing][M][itbrief]. Perplexity ($20/month) and NotebookLM (inside Google plans) set expectations at $0 to $20/month.

*AI usage platforms.* OpenRouter, the provider consoles, Replicate and fal sell prepaid credits (section 2). Midjourney, Suno and Udio sell top-ups only to subscribers [M†]. **No well-known consumer AI product was found that is credits-only.** The model is common for developer platforms and rare for consumer products: an opening and a warning.

**Positioning options.**

- **A. "The free visual maths site, with a paid growing edge."** Hand-made material stays free and no-login. Credits pay only for new generation and artifacts. Lowest risk to today's reputation.
- **B. "Research-gap explorer."** Lead with the Wider Map. Highest willingness to pay per user, smallest audience, highest correctness burden.
- **C. "Map to artifact."** Lead with makers. Clear per-item pricing, but the most unbuilt.

A is the default; B and C are experiments inside it.

---

## 2. Prepaid usage credits without subscriptions

**How the platforms do it.**

| Platform | Fee or markup | Minimum | Expiry | Auto-reload | Refunds |
|---|---|---|---|---|---|
| OpenRouter [S][or-faq][or-terms] | 5.5% on card purchases, $0.80 minimum; "no markup on inference pricing"; BYOK free up to $25,000/month | not stated | may expire 365 days after purchase | yes | within 24 hours; fee not refundable |
| Anthropic Console [S][anthropic-billing] | n/a | not stated | one year, cannot be extended | yes, at a threshold | non-refundable |
| OpenAI API [S][openai-billing] | n/a | $5 (default $10) | one year | yes, optional monthly limit | non-refundable unless law requires |
| Replicate [S][replicate] | n/a | reload at least $15 | one year | yes | non-refundable |
| fal [S][fal] | n/a | not found | 365 days | n/a | not found |

The norm is a one-year expiry and no refunds. No expiry and refundable unused balance would be distinctive, and safer once gifting exists (below).

**Margins.** OpenRouter reportedly ran at about $140M annualised revenue with cost of revenue at 28.5% in mid-2026 [M][pymnts]; its revenue is the fee, not the inference. AI applications that bundle model usage into flat prices do worse: Bessemer's 2025 benchmark put fast-growing "Supernovas" at about 25% gross margin, "often negative" [S][bvp]; ICONIQ's 2026 survey put average AI product gross margin at 45% in 2025 [S][iconiq]; Replit went from minus 14% to 23% within 2025 [M][sacra-replit]. Kyle Poyar estimates 70 to 80% of token use comes from 10% of users [M, his estimate][poyar]: heavy users break flat plans. Prepaid credits cannot go margin-negative. This is the strongest argument for the owner's model.

**Payment costs set the minimum top-up (mine, from Stripe's list prices [S][stripe]).** Stripe charges 2.9% + $0.30 on a US card: 8.9% of a $5 top-up, 5.9% of $10, 4.4% of $20. International cards add 1.5%. A merchant of record that handles worldwide VAT and sales tax costs about 5% + $0.50 (Paddle, Polar) [S][paddle][polar], which is 10% of a $10 top-up. Lemon Squeezy has closed sign-ups [S][lemonsqueezy]. **A $10 minimum is the practical floor.**

**Pass-through with a visible fee, or a hidden markup?**

- *Visible fee* (OpenRouter's way): "models at cost, plus X% when you add funds". Easy to explain, survives provider price cuts, consistent with free BYOK. No controlled study was found on whether transparent pricing raises conversion; the trust argument is reasoned, not measured.
- *Price per action* ("grow this branch: $0.04"): the markup sits inside a product price. It suits artifacts.
- Recommended: a visible fee for generation, product prices for artifacts. Provider terms point the same way: Anthropic allows powering "products and services Customer makes available to its own customers" but not reselling the service unless approved [S][anthropic-terms]; OpenAI forbids reselling account access and buying, selling or transferring API keys [S][openai-terms]. A product with its own value is allowed; a thin pass-through is the risk area (mine). For BYOK, keep the user's key in their browser and never on the server.

**The shared graph is a cache (mine).** The first explorer pays for a node; everyone after reads it at nearly no cost. So reading can be free (it feeds search and sharing), new generation costs credits, and the first explorer is credited by name.

**What the research says about pay-as-you-go versus flat rates.**

- People enjoy prepaid consumption "as if free" (Prelec and Loewenstein 1998) [S†, mostly hypothetical choices][prelec].
- The pull to use what you paid for fades with time (Gourville and Soman 1998) [S†]: stale balances go unused.
- **Flat-rate bias**: many customers choose a flat rate when paying per use would be cheaper, and they do not churn more for it (Lambrecht and Skiera 2006, one German internet provider) [S for existence, M for generality †]. This cuts against credits-only: some people will not buy because a meter is running. Mitigations that are not subscriptions: show the price before every action, offer a per-session cap, and sell one-time fixed-price packs (a course map).
- People spend more freely with scrip than with cash; the effect shrinks when the real cost is made salient (Raghubir and Srivastava 2008, small lab studies) [M†]. Regulators treat this as a harm (below). **Show balances in dollars, not in an invented unit.**
- The decoy effect is contested (Frederick, Lee and Baskin 2014) [M†]; anchoring replicated very strongly in Many Labs 1 [S][manylabs].
- No study was found comparing credits-only with subscription on conversion or retention for consumer AI. This is the central unknown.

**Pack sizing.** Three packs ($10, $25, $50), no odd sizes, no bonus tiers that leave remainders. The EU consumer-protection network's 2025 principles on virtual currencies ask for clear real-money prices and no forced over-purchase [S, non-binding][eu-cpc]; the FTC's $20M HoYoverse order targeted "confusing systems of virtual currency" [S, children and loot boxes][ftc-hoyo].

**Breakage, law and accounting.**

- Under ASC 606 expected breakage is recognised in proportion to use, and not at all on amounts owed to a state as unclaimed property [S][pwc-breakage].
- The US federal gift-card rule requires funds to last five years, but excludes reloadable products "not marketed or labeled as a gift card" [S][reg-e]. Self-bought usage credits probably fit the exclusion; **gifted credits marketed as gifts may not** (mine; no authority found either way). California gift certificates generally cannot expire, and its cash-out threshold rose to $15 in April 2026 [S][ml-california].
- Stripe's own billing-credit feature may not be used "as gift cards" or "as stored value" [S][stripe-credits]. Gifting needs the site's own ledger and a check with Stripe.
- Simplest safe design (mine): credits never expire; unused purchased balance is refundable; gifted and bonus credits cannot be refunded or passed on.
- EU regulators argue the 14-day withdrawal right cannot be waived for unused virtual currency [M†].
- Money-transmission: credits usable only on the site, never redeemable for cash, stay on the "closed loop" side of FinCEN's rules (under $2,000 per day) [S][fincen-faq][fincen-2013]. Gifting should be "buy for a friend", not a transferable balance.

**Auto-reload: is it a subscription in spirit?** It is a recurring merchant-initiated charge on a stored card [M†]. The FTC's click-to-cancel rule was vacated in July 2025, but ROSCA and stricter state auto-renewal laws still govern recurring charges [S][gibson-dunn]. Whether auto-reload legally counts as a "negative option" was not found. Options, most faithful to "no subscriptions" first:

1. **None.** A low-balance notice with a one-tap "add $10". Recommended default.
2. **Session budget.** "Let this session spend up to $2" from the balance. No recurring charge.
3. **Opt-in automatic top-up.** Off by default, monthly cap, a receipt each time, one tap to turn off, never bundled into checkout.

---

## 3. Growth loops without paid ads

**Shareable artifacts.** A link that opens the exact map view is the core loop. Today's routes are hash routes; they work for sharing but not for search or rich link previews, because servers and crawlers never see the fragment. Each shareable state needs a real path and a preview image.

**Short video.** A 2025 scoping review of science short-video research found shorter beats longer; about 30 seconds for demonstrations and about a minute for lecture-style; "climax first"; 70% of top videos in one sample used a question as the title; demonstrations, subtitles and fast pacing correlate with views [M, correlational][jcom]. No study was found comparing silent loops with narrated clips for maths. On X, the product head said in October 2025 that link posts "tend to get lower reach" because people leave before engaging, and in July 2026 the stated position was that links are no longer penalised [S][niemanlab][M][ppcland]. Safer format either way: native video, link in the same post.

**SEO from a public graph.**

- Google: "Don't use fragments to change the content of a page, as Google Search generally doesn't support URL fragments... use the History API instead" [S][google-url]. The 504 statements need pre-rendered pages with real paths.
- Google's spam policy targets pages "generated for the primary purpose of manipulating search rankings... no matter how it's created", naming generative-AI pages "without adding value" [S][google-spam]. A statement page with a status, dated sources and a working figure adds value; thousands of model-written stubs do not. Publish only reviewed nodes to the index.
- Expect less than the old playbooks promise. Pew found users clicked a result in 8% of visits when an AI summary appeared versus 15% without; 60% of question-style searches produced a summary [S][pew-ai]. Ahrefs estimates a 58% lower click-through for the top result when an AI Overview appears, and almost all such queries are informational [M, vendor model][ahrefs]. "What is theorem X" pages get summarised away; interactive pieces cannot be.

**Hacker News.** Show HN is for "something you've made that other people can play with", easy to try "ideally without barriers such as signups"; "don't ask friends to upvote"; "don't post quickly-generated one-offs" [S][showhn]. The guidelines bar generated or AI-edited text [S][hn-guidelines]. Base rates: across 188,085 Show HN posts the median score is 2 and about 6% reach 50 points [M, one analyst][danfking]; 2025 was worse than earlier years [M][sturdy].

| Comparable thread | Points | Date |
|---|---|---|
| Ciechanowski, Mechanical Watch ([thread](https://news.ycombinator.com/item?id=31261533)) | 4,298 | 2022-05 |
| Ciechanowski, Curves and Surfaces ([thread](https://news.ycombinator.com/item?id=29083349)) | 876 | 2021-11 |
| Immersive Linear Algebra ([thread](https://news.ycombinator.com/item?id=19264048)) | 1,269 | 2019-02 |
| Show HN: Strange Attractors ([thread](https://news.ycombinator.com/item?id=45777810)) | 804 | 2025-10 |
| Quanta, A Map of Mathematics ([thread](https://news.ycombinator.com/item?id=22328516)) | 414 | 2020-02 |
| Mathigon, resubmitted ten days later ([thread](https://news.ycombinator.com/item?id=19477868)) | 920 | 2019-03 |
| Show HN: Mathigon, first submission ([thread](https://news.ycombinator.com/item?id=19388304)) | 22 | 2019-03 |
| complex-analysis.com, five submissions | 2 each | 2020–2025 |
| Show HN: The Map of Mathematics ([thread](https://news.ycombinator.com/item?id=49309954)) | 2 | 2026-08 |

All from the official HN search API [S]. The same site scored 22, then 920: luck is large, so plan several attempts. One blog's year of data: its best HN post brought 9,700 visitors who stayed 9 to 23 seconds [A][schmalbach].

**Reddit.** Rule pages could not be opened. Snippets say r/dataisbeautiful requires "[OC]" plus source and tool in a first comment [M†]; r/mathematics called self-promotion "a strict no-no" [W†, 2021]. Read each subreddit's rules on the day.

**Lobsters.** Invitation-only; no self-promotion in a new user's first 70 days; computing focus [S][lobsters].

**Product Hunt.** A third-of-the-day launch brought 1,305 visitors and $543 [A][ph-indiemerger]; one analysis flags over 60% of sign-ups as bots [M, one author's heuristic][wakatime]. Low priority.

**Teachers.** PhET reports 250M+ simulation runs in 2025 [M†]. Desmos spread through teacher fellows presenting at conferences and lets students join by code without accounts [M†]. The free site already has what teachers need most: no login, no data collection.

**Communities.** Summer of Math Exposition ran in 2026 (SoME5) [S][some5]; SoME1 drew over 1,200 entries [S][some1]; non-video entries are archived [M][some-site]. The Carnival of Mathematics accepts "standalone websites" monthly by form [S][aperiodical]. Mathstodon has about 3,800 monthly active users and LaTeX rendering [S][mathstodon].

**Open source.** The repo is already MIT. Manim has about 97,000 stars [S][gh-api], but no causal evidence was found that open-sourcing drives traffic [W].

**A 90-day plan at about 8 hours a week.**

- *Days 1–14 (16 h).* Put the Cloudflare address on `main` (HANDOFF says it serves an October upload). Add cookieless analytics. Give three hero pieces real paths and preview images. Check them on a real phone and in Safari (never done, per HANDOFF).
- *Days 15–45 (32 h).* Record three loops (see the playbook). Post one a week natively. Submit one piece to Show HN; a different one three weeks later. Submit to the Carnival of Mathematics. Email ten lecturers.
- *Days 46–75 (32 h).* Ship the smallest paid thing: a tip jar and a "fake door" pricing page that measures clicks. Pre-render the Wider Map as static pages.
- *Days 76–90 (16 h).* Read the numbers against section 9's kill metrics. Decide whether to build credits.

---

## 4. Referral and gifting programmes

**Case studies (all self-reported, no controls).** Dropbox's two-sided reward "permanently increased signups by 60%", with 35% of daily sign-ups from referrals in April 2010 [A][dropbox]. PayPal paid $20, then $10, then $5 per sign-up, $60 to $70M in total by its founders' accounts [A, secondary][paypal]. Airbnb reported a 300% lift [A†]. The counter-example matters most: Duolingo's referral programme raised new users "only 3%"; retention work drove its growth [A][lenny-duolingo].

**Academic evidence.**

- Referred customers were at least 16% more valuable and churned about 18% less at a German bank; the reward was a €25 voucher to the referrer only (Schmitt, Skiera and Van den Bulte 2011) [S, one firm, observational][schmitt].
- Referrers themselves became more loyal: defection fell from 19% to 7% (Garnefeld et al. 2013, telecom) [S–M][garnefeld].
- Rewards matter most for weak ties and weaker brands; reward size mattered little; for close friends "reward both" beats "reward me" (Ryu and Feick 2007, lab scenarios) [M†].
- With the incentive held fixed, wording the invitation around the friend's benefit raised the chance of any referral by 60% and conversion by 86% (Jung et al. 2020, field experiment, 100,000 customers) [S][jung].
- A reward can make the referrer worry how the friend sees them; the net effect can be negative (Wirtz et al. 2013) [M].
- Theory: a linear reward plus a threshold bonus bounds the loss (Lobel, Sadler and Varshney 2017) [theory †].
- Content spreads when it evokes high-arousal emotion: awe raised the odds of a New York Times article being most-emailed by 30% (Berger and Milkman 2012, one outlet, correlational) [S][berger]. No replication of the wider STEPPS framework was found. Awe is what this site produces.

**Cialdini's principles, replication status.** Social proof: mixed; hotel-towel norm messages failed a direct replication [S][bohner], while home-energy reports cut use 2% at scale [S†]. Commitment (foot-in-the-door): small, r about .09 to .17 [M†]. Scarcity: small, r = .12 [M†]. Reciprocity: Many Labs replicated only a survey-order version [S][manylabs]. Authority and liking: not checked.

**Fraud.** Stripe lists self-referral, multiple accounts, leaked codes and automated redemption, and advises to "require a real purchase before the promo credit releases" and to allow one promotion per verified identity [M, vendor][stripe-promo]. Small payments attract card testing; Stripe advises hosted checkout, login before payment and velocity limits [S][stripe-cardtesting].

**The law.**

- *US.* The FTC's pyramid test (Koscot) is paying for the right to earn rewards for recruiting "unrelated to the sale of the product to ultimate users" [S][ftc-mlm]. A one-level bounty with no fee to join, paid on a real purchase, lacks that element (mine). Two duties remain: a compensated recommender should disclose it [S text; application to private links is inference][ftc-endorse], and if the site rewards forwarding email it may be responsible under CAN-SPAM [S][canspam].
- *UK.* A pyramid scheme needs consideration paid for the chance of compensation "derived primarily from the introduction of other consumers" (DMCC Act 2024, Schedule 20, in force April 2025) [S][dmcc]. The ICO says a firm that encourages refer-a-friend emails is "instigating" them and cannot rely on the soft opt-in [S][ico-raf]. So: give users a link; never collect friends' addresses.
- *EU.* Court of Justice cases require a consumer contribution linked to existing members' compensation [M, law-firm summaries †][vbb].
- *Tax.* The US 1099 threshold rose to $2,000 for 2026 [M†]: 400 bounties. Whether in-kind credits count was not verified.

**The owner's rule, evaluated (mine).** "$5 in credits to the referrer when a referred user first buys more than $5."

- *Legal:* fine in shape; not a pyramid.
- *Economics:* on a $5.01 purchase Stripe takes about $0.45. With a 20% platform fee the site keeps about $0.55 and then grants credits that cost about $4 in model spend. Each minimum referral loses about $3.50 unless the friend later buys $30 or more.
- *Abuse:* one person with two accounts buys $5.01 and receives $5: a standing 50% discount. With a stolen card the bounty is spent before the chargeback.
- *Evidence:* framing and two-sidedness matter more than a one-sided $5.

**Safer variants.**

1. **Proportional and two-sided.** The friend gets 10% extra on a first purchase; the referrer gets 10% of that purchase, capped at $5.
2. **Threshold later.** $5 only once the friend's cumulative purchases reach $25 (the threshold-bonus shape).
3. **Hold, claw back, cap.** Release after 30 days with no dispute; revoke on chargeback; ten bounties per referrer per month; one per payment card; bounty credits cannot be gifted.
4. **Credit by name, not money.** "First charted by" on graph nodes costs nothing and cannot be farmed for cash.
5. **Word it for the friend** ("give a friend a head start"), per Jung et al.

---

## 5. Engagement psychology without dark patterns

| Mechanism | Evidence | Use here |
|---|---|---|
| Streaks | Duolingo: a 7-day streak goes with 3.6 times higher course completion, but that is correlation [A][duolingo-streak]. Highlighting a broken streak lowers later engagement (Silverman and Barasch 2023) [M–S†]. | Skip daily streaks. The UK children's code suggests nudging children towards breaks, not longer use [S][ico-nudge]. |
| Progress and goal gradient | People speed up near a goal (Kivetz et al. 2006) [S originally; replications not checked]. | Show a map filling in. Do not fake a head start. |
| Curiosity gap | High-curiosity items were recalled 71% versus 54% (Gruber et al. 2014, n about 19) [M, small sample][gruber]. | Open questions at the frontier of a map are honest curiosity gaps. |
| Making things | Active learning raised exam scores 0.47 SD across 225 studies [S][freeman]. The IKEA effect (valuing what you build) has a supporting conceptual replication [M†]. | "Grow your own map" is well grounded. |
| Rewards | Tangible rewards undermined intrinsic motivation, d about −0.3 to −0.4 (Deci et al. 1999, 128 studies) [S][deci]; a later meta-analysis finds incentives not always opposed [S†]. | Do not pay credits for learning actions. |
| Gamification | Gains of g about 0.25 to 0.5, very heterogeneous [S†][sailer]. | Optional and light. |
| Loss aversion | Contested (Gal and Rucker 2018) [S][gal]; gain–loss framing replicated at half size [S][manylabs]. | No "you will lose your..." messages. |

**The legal line.** The FTC's 2022 report names four dark-pattern families: disguised ads, hard-to-cancel charges, buried terms and fees, and tricks to extract data [S][ftc-dark]. Epic paid $245M in refunds over one-button charges [S][ftc-epic]; Amazon paid $2.5B in 2025 over Prime enrolment and cancellation [S][ftc-amazon]. EU DSA Article 25 bars manipulative interface design on platforms [M, unofficial mirror][dsa25]; a Digital Fairness Act covering addictive design and in-app currencies was expected in late 2026 [S for the briefing][eprs-dfa].

**Children.** The amended US COPPA rule took effect in June 2025 with compliance due by April 2026; it adds separate parental consent for third-party disclosure and bars indefinite retention [S][coppa]. GDPR Article 8 sets digital consent at 16, which states may lower to 13 [S][gdpr8]. Google's Gemini API terms bar services directed at under-18s [M][gemini-terms]. Practical line (mine): the free site stays no-login and collects nothing; accounts and payments are for adults.

---

## 6. Community-contributed knowledge graphs

**What produced quality.**

- **Machine-checked contributions.** The Equational Theories Project settled 22 million implications with a crowd, automated provers and a proof checker [S][ett]. mathlib has 298,000 theorems from 772 contributors [S][mathlib-stats].
- **Review before merge, and firm rules on model output.** mathlib requires AI use to be declared, insists "you understand all the content written by an AI", and will "summarily close without comment any low quality PR produced using LLMs" [S][mathlib-contrib]. MathOverflow deletes AI-generated mathematics [M†].
- **Process for automation.** OpenStreetMap requires automated edits to be documented, discussed, tested on a small batch and tagged, and treats violations as vandalism [S][osm-auto].

**What went wrong.**

- **Tools that reject fast drive away newcomers.** Wikipedia's editor decline from 2007 came from good-faith newcomers being reverted by quality-control tools, not from worse newcomers [S][halfaker].
- **Paying for volume.** Quora paid for questions until 2022; critics say it rewarded quantity [W†]. MakerWorld estimated a quarter of reward vouchers went to non-contributors [M†][makerworld].
- **Model output flooding a commons.** Wikipedia adopted a speedy-deletion rule for LLM pages in August 2025 and has 565 open cleanup cases [S][wp-g15][wp-aic]. curl ended its bug bounty in January 2026 after confirmed-report rates fell from above 15% to below 5% [S][curl]. arXiv restricted CS review papers after "hundreds" of LLM submissions a month [S][arxiv-blog]. Stack Overflow's monthly questions fell 78% in a year [M][devclass]; Wikipedia's human page views fell about 8% [S][wm-diff].
- **In mathematics specifically.** In October 2025 a claim that GPT-5 "found solutions" to Erdős problems turned out to be literature search [M†]. By mid-2026 genuine AI solutions existed (a DeepMind paper reports 5 novel solutions among 13 problems addressed [S][dm-erdos]), but the site's maintainer said of 100-page AI papers that "no human has read it, and no human is going to read it" [S][quanta-erdos]. **Verification, not generation, is the scarce resource.**

**Design consequences (mine).**

- Three visible tiers per node: *unreviewed model output* (private to its explorer by default), *community-reviewed*, and *checked* (hand-verified with dated sources, or linked to a formal statement). Only the last two enter the public graph and the search index.
- Reward verification and correction, never node count.
- **Licence.** The US Copyright Office says prompts alone do not make output protectable [S][usco], so share-alike may be unenforceable on raw model output (mine). CC BY-SA text cannot be relicensed into Apache-2.0 projects such as mathlib [S][cc-compat]. Precedents: Wikidata CC0 [S][wikidata]; DeepMind's Formal Conjectures Apache-2.0 plus CC BY 4.0 [S][formal-conj]. Suggested: CC BY 4.0 for human-reviewed text, CC0 for bare graph data, MIT for code as now.
- **Liability.** Section 230 protects hosting "another person's" content; its authors say it does not cover generative AI output, and no court has extended it [M†]. The site's own model output is probably the site's speech (mine). The EU DSA requires a notice mechanism from every host regardless of size [S, unofficial mirror][dsa16]. The UK Online Safety Act covers user-to-user services with no size floor [S][osa]. Launch with structured contributions only: no comments, no messaging.

---

## 7. Other revenue avenues, ranked by fit and effort

1. **Donations and a one-time supporter tier.** Lowest effort. Base rates in section 1. In a field experiment plain pay-what-you-want averaged $0.92, but $6.50 when half went to charity (Gneezy et al. 2010) [M, via summary][pwyw]. Gumroad takes 10% + $0.50; itch.io 10% by default [S][gumroad][itch].
2. **Grants.** The AI for Math Fund gives seed grants up to $100K on a rolling basis, "open to individuals and teams worldwide", outputs open [S][aimath]. NLnet gives €5,000 to €50,000 to individuals and requires human-written proposals [S][nlnet]. Emergent Ventures takes one form from individuals worldwide [S][ev]. Sloan does not fund individuals [S][sloan]. NSF programmes could not be verified. Summer of Math Exposition prizes were five of $1,000 [S][some4-prizes]. One seed grant would exceed years of plausible credit revenue at current scale.
3. **Class packs.** A teacher or department buys a one-time pack of credits or a fixed course map. Khanmigo's $15 per student is the anchor [S][khan-district]. Procurement figures were not verified.
4. **Custom explorables for departments, publishers or labs.** High fit with existing skill. Distill's 2021 hiatus names the cost: "the primary bottleneck is the amount of effort" [S][distill]. The Pudding funds its free work through a client studio [S][pudding].
5. **Paid artifacts** (a printable model, a poster of a map). Price per item.
6. **API and embeds.** Mathpix sells at $0.002 per image, pay-as-you-go [S][mathpix]; Desmos licenses its API privately [S]. Later.
7. **Affiliate links.** Amazon pays 4.5% on books [S][amazon-assoc]. Pennies at this scale; other programmes were not verified.
8. **Sponsored fields or maps.** Precedents are philanthropic (Quanta by Simons [S]). Commercial sponsorship of mathematical content risks trust; 3Blue1Brown refuses it [S][3b1b-faq].
9. **Marketplace cut on user artifacts.** Needs moderation and payouts. Shapeways went bankrupt in 2024 [M].
10. **Compute for credits.** Lowest fit. Marketplaces verify machines, not results [S][vast]; checking untrusted results needs re-execution [M†][verif]. Not for a solo founder.

---

## 8. Risks and honest caveats

- **Unit economics.** At 10,000 monthly visitors, a 2% purchase rate and $10 average (both assumptions, not measurements), top-ups are $2,000 a month and the site keeps about $280 after a 20% fee and card costs. On the same assumptions a modest salary needs roughly 150,000 to 200,000 visitors a month.
- **Demand is unproven** (section 2): no credits-only consumer precedent, flat-rate bias, Kagi's retreat.
- **Provider terms.** Reselling is permitted as a product, not as raw access; under-18 limits exist on at least one provider. Terms change; re-read before launch.
- **Moderation and liability** for a shared graph fall on one person (section 6).
- **Academic integrity.** 95% of UK undergraduates use AI and 94% for assessed work [S][hepi]. Unguarded AI help raised practice scores and lowered exam scores by 17%; guardrails largely removed the harm (Bastani et al. 2025) [M†][bastani]. A scaffolded tutor beat active-learning classes by 0.63 SD (Kestin et al. 2025) [S][kestin]. Generate explanations and pictures, not homework answers.
- **Reputation.** "Slop" was a 2025 word of the year [S][macquarie]. The site's asset is that 398 maths checks pass and every Wider Map status has a source. One visibly wrong generated "theorem" on a public page spends that.
- **Founder time.** Accounts, payments, tax, fraud and moderation are each a product, and the handoff already lists unbuilt work.

---

## 9. Decision table

Upside is per month at 12 months, order of magnitude, reasoning in brackets. BYOK and gifting earn nothing directly; defer gifting until credits work.

| Avenue | Upside | Effort | Risk | Evidence | First experiment | Kill metric |
|---|---|---|---|---|---|---|
| Short loops + real share links | 10k–100k visits (HN and SoME comparables) | Low | Low | M | Three native clips, three weeks | Under 500 site visits from all three |
| Show HN of one polished piece | 0 or 5k–10k visits in a day (median score 2) | Low | Low | S base rates | Two submissions, different pieces | Both under 10 points: stop, do not repost further |
| Static pages for the Wider Map | 1k–10k visits (AI summaries halve clicks) | Medium | Low | S | Pre-render 504 pages | Under 300 search clicks a month after 90 days |
| Tip jar / supporter tier | $100–$2,000 (patron base rates) | Low | Low | M | Link in footer and after each station | Under 0.1% of visitors click |
| Prepaid credits | $100–$1,000 at 10k visits (mine) | High | Medium | W (no direct study) | Fake-door pricing page, then a 50-person paid pilot | Under 1% click "add funds"; under 20% of pilot users top up twice |
| Referral bounty (safer variant) | +3% to +35% sign-ups (Duolingo to Dropbox) | Medium | Medium (fraud) | A to S | Enable for pilot buyers only | Under 5% of buyers share; any fraud above 10% of bounties |
| Seed grant | $20k–$100k once | Medium (weeks of writing) | Low | S on eligibility | One AI for Math seed application, one NLnet | Two rejections with no invitation to revise |
| Class packs | $500–$5,000 | Medium | Medium (privacy paperwork) | W | Offer to ten lecturers | No pilot class after 20 contacts |
| Custom explorables | $2k–$10k per job | High (time) | Low | A | One paid pilot for a department | No paid inquiry in 90 days |
| Paid artifacts | $100–$1,000 | High | Low | W | One Algebra Map poster | Under 10 sales in 60 days |
| Shared community graph | Indirect (content, trust) | Very high | High | S on failure modes | Invite-only review of 50 nodes | Review takes longer than writing the node by hand |
| Compute for credits | Negligible | Very high | High | M | None | Do not start |

---

## References

All accessed 2026-12-07. Items marked † were seen as search-result snippets only.

**Comparables**
- [brilliant] https://brilliant.org/subscribe/
- [amplify-desmos] https://amplify.com/news/amplify-acquires-desmos-curriculum-to-build-the-future-of-math-instruction-desmos-calculators-to-remain-independent-and-free-to-all/
- [tc-geogebra] https://techcrunch.com/2021/12/08/byjus-geogebra-austria/
- [tt-geogebra] https://www.trendingtopics.eu/byjus-mutter-der-oesterreichischen-geogebra-laut-gruender-nichts-mehr-wert/
- [amplify-mathigon] https://amplify.com/news/amplify-acquires-k-12-mathematics-education-innovator-mathigon/
- [3b1b-faq] https://www.3blue1brown.com/faq
- [gt-3b1b] https://graphtreon.com/creator/3blue1brown
- [khanmigo] https://www.khanmigo.ai/pricing
- [khan-district] https://blog.khanacademy.org/?p=18400
- [thejournal] https://thejournal.com/articles/2023/11/16/khan-academy-cuts-district-price-of-khanmigo-ai-teaching-assistant.aspx
- [propublica-khan] https://projects.propublica.org/nonprofits/organizations/261544963
- [wolfram] https://www.wolframalpha.com/pro/pricing/
- [mathacademy] https://mathacademy.com/
- [observable-forum] https://talk.observablehq.com/t/concerns-of-the-new-pricing-model-might-be-too-expensive-and-have-to-move-away/9211
- [gt-shadertoy] https://graphtreon.com/creator/shadertoy
- [gt-ncase] https://graphtreon.com/creator/ncase
- [gt-ciechanowski] https://graphtreon.com/creator/ciechanowski
- [obsidian-pricing] https://obsidian.md/pricing
- [obsidian-about] https://obsidian.md/about
- [kinopio] https://kinopio.club/help/posts/how-much-does-kinopio-cost/
- [pketh] https://pketh.org/lifetime-plans.html
- [tldraw] https://tldraw.dev/blog/license-update-for-the-tldraw-sdk
- [typingmind] https://www.typingmind.com/buy (revenue figures †: https://starterstory.com/typingmind-breakdown)
- [kagi-1] https://blog.kagi.com/update-kagi-search-pricing
- [kagi-2] https://blog.kagi.com/unlimited-searches-for-10
- [elicit] https://elicit.com/pricing
- [consensus] https://intercom.help/consensus-d118a252369c/en/articles/10087865-subscription-plans
- [connectedpapers] https://connectedpapers.substack.com/p/announcing-premium-accounts-multi-22-07-28
- [rr-pricing] https://www.researchrabbit.ai/pricing
- [itbrief] https://itbrief.co.nz/story/litmaps-acquires-researchrabbit-raises-1-million-for-ai

**Credits, margins, payments, law**
- [or-faq] https://openrouter.ai/docs/faq
- [or-terms] https://openrouter.ai/terms
- [pymnts] https://pymnts.com/news/artificial-intelligence/2026/stripe-openrouter-bid-70-times-annual-revenue
- [anthropic-billing] https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage
- [openai-billing] https://help.openai.com/en/articles/8264644-how-can-i-set-up-prepaid-billing
- [replicate] https://replicate.com/docs/topics/billing/prepaid-credit
- [fal] https://fal.ai/docs/documentation/model-apis/faq
- [bvp] https://www.bvp.com/atlas/the-state-of-ai-2025
- [iconiq] https://www.iconiq.com/growth/insights/state-of-ai-2026
- [sacra-replit] https://sacra.com/research/replit-at-253m-arr-growing-2352-yoy/
- [poyar] https://kylepoyar.substack.com/p/ai-credit-pricing
- [stripe] https://stripe.com/pricing
- [stripe-credits] https://docs.stripe.com/billing/subscriptions/usage-based/billing-credits
- [paddle] https://www.paddle.com/pricing
- [polar] https://polar.sh/docs/fees
- [lemonsqueezy] https://www.lemonsqueezy.com/pricing
- [anthropic-terms] https://www.anthropic.com/legal/commercial-terms
- [openai-terms] https://openai.com/policies/services-agreement/
- [gemini-terms] https://aistudio.google.com/docs/terms
- [prelec] † Prelec and Loewenstein (1998), Marketing Science 17(1):4–28. https://ideas.repec.org/a/inm/ormksc/v17y1998i1p4-28.html
- † Gourville and Soman (1998), Journal of Consumer Research 25(2):160–174. No URL opened.
- † Lambrecht and Skiera (2006), "Paying Too Much and Being Happy About It", Journal of Marketing Research. No URL opened.
- † Raghubir and Srivastava (2008), Journal of Experimental Psychology: Applied 14(3):213–225. No URL opened.
- † Frederick, Lee and Baskin (2014), "The Limits of Attraction", Journal of Marketing Research 51(4). No URL opened.
- [pwc-breakage] https://viewpoint.pwc.com/dt/us/en/pwc/accounting_guides/revenue_from_contrac/revenue_from_contrac_US/chapter_7_options_to_US/74unexercised_rights_US.html
- [reg-e] https://www.law.cornell.edu/cfr/text/12/1005.20
- [ml-california] https://www.morganlewis.com/pubs/2026/03/california-raises-gift-card-cash-out-threshold-to-15
- [gibson-dunn] https://www.gibsondunn.com/ftc-restarts-negative-option-rulemaking-after-eighth-circuit-vacatur-enforcement-under-rosca-continues/
- [eu-cpc] https://commission.europa.eu/topics/consumers/consumer-rights-and-complaints/enforcement-consumer-protection/coordinated-actions/social-media-online-games-and-search-engines_en
- [ftc-hoyo] https://www.ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse
- [fincen-faq] https://www.fincen.gov/resources/statutes-regulations/guidance/frequently-asked-questions-regarding-prepaid-access
- [fincen-2013] https://www.fincen.gov/resources/statutes-regulations/guidance/application-fincens-regulations-persons-administering

**Growth**
- [showhn] https://news.ycombinator.com/showhn.html
- [hn-guidelines] https://news.ycombinator.com/newsguidelines.html
- HN threads are linked in the section 3 table; scores from the official Algolia HN API
- [danfking] https://danfking.github.io/blog/2026/04/23/show-hn-by-the-numbers/
- [sturdy] https://blog.sturdystatistics.com/posts/show_hn
- [schmalbach] https://www.vincentschmalbach.com/analyzing-a-year-of-hacker-news-traffic/
- [lobsters] https://lobste.rs/about
- [ph-indiemerger] https://www.producthunt.com/p/indiemerger/we-placed-3rd-on-product-hunt-and-earned-543
- [wakatime] https://wakatime.com/blog/67-bots-so-many-bots
- [jcom] https://jcom.sissa.it/article/pubid/JCOM_2403_2025_V01/
- [niemanlab] https://www.niemanlab.org/2025/10/x-makes-overtures-to-journalists-with-new-feature-designed-to-improve-reach-for-links/
- [ppcland] https://ppc.land/x-drops-year-old-link-penalty-musk-tells-zuckerberg-on-platform/
- [google-url] https://developers.google.com/search/docs/crawling-indexing/url-structure
- [google-spam] https://developers.google.com/search/docs/essentials/spam-policies
- [pew-ai] https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/
- [ahrefs] https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/
- [some1] https://www.3blue1brown.com/blog/some1-results
- [some5] https://3blue1brown.substack.com/p/peer-review-for-some5
- [some-site] https://some.3b1b.co/
- [some4-prizes] https://3blue1brown.substack.com/p/some4-prizes
- [aperiodical] https://aperiodical.com/carnival-of-mathematics/
- [mathstodon] https://mathstodon.xyz/api/v2/instance
- [gh-api] https://api.github.com/repos/3b1b/manim
- † PhET Impact Report 2025: https://phet.colorado.edu/publications/PhET_Impact_Report_2025.pdf

**Referrals, psychology, regulation**
- [dropbox] https://www.slideshare.net/slideshow/dropbox-startup-lessons-learned-3836587/3836587 (a repost of Drew Houston's 2010 slides)
- [paypal] https://www.referralcandy.com/blog/paypal-referrals/ (secondary)
- [lenny-duolingo] https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth
- [schmitt] https://faculty.wharton.upenn.edu/wp-content/uploads/2012/04/Schmitt-Skiera-vandenBulte-2011-Referral-Programs-Customer-Value.pdf (DOI 10.1509/jm.75.1.46)
- [garnefeld] https://csl.wpcarey.asu.edu/growing-existing-customers-revenue-streams-through-customer-referral-programs
- † Ryu and Feick (2007), Journal of Marketing 71(1):84–94. No URL opened.
- [jung] https://knowledge.wharton.upenn.edu/article/how-to-increase-word-of-mouth-referrals/ (Jung, Bapna, Golden and Sun 2020, Information Systems Research 31(1))
- Wirtz et al. (2013), Journal of Service Research 16(1):82–98, DOI 10.1177/1094670512462138
- † Lobel, Sadler and Varshney (2017), Management Science 63(10), DOI 10.1287/mnsc.2016.2476
- [berger] https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf
- [manylabs] Klein et al. (2014), Social Psychology 45(3), DOI 10.1027/1864-9335/a000178
- [bohner] https://pmc.ncbi.nlm.nih.gov/articles/PMC4118982
- [stripe-promo] https://stripe.com/resources/more/promo-abuse
- [stripe-cardtesting] https://docs.stripe.com/disputes/prevention/card-testing
- [ftc-mlm] https://www.ftc.gov/business-guidance/resources/business-guidance-concerning-multi-level-marketing
- [ftc-endorse] https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
- [canspam] https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business
- [dmcc] https://www.legislation.gov.uk/ukpga/2024/13/schedule/20
- [ico-raf] https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-direct-marketing-using-electronic-mail/how-do-we-comply-with-the-pecr-electronic-mail-marketing-rules/
- [vbb] † https://www.vbb.com/insights/corporate-commercial/corporate-commercial/ecj-rules-on-definition-of-pyramid-promotional-schemes
- † 1099 threshold: https://www.cpapracticeadvisor.com/2025/07/30/one-big-beautiful-bill-act-changes-1099-thresholds/165863/
- [duolingo-streak] https://blog.duolingo.com/how-duolingo-streak-builds-habit/
- † Silverman and Barasch (2023), Journal of Consumer Research 49(6), DOI 10.1093/jcr/ucac029
- Kivetz, Urminsky and Zheng (2006), Journal of Marketing Research 43(1), DOI 10.1509/jmkr.43.1.39
- [gruber] https://pmc.ncbi.nlm.nih.gov/articles/PMC4252494/
- [freeman] https://pmc.ncbi.nlm.nih.gov/articles/PMC4060654/
- [deci] https://depts.washington.edu/techdocs/papers/deciExtrinsicRewardsAndIntrinsicMotivation99.pdf
- [sailer] † Sailer and Homner (2020), Educational Psychology Review, DOI 10.1007/s10648-019-09498-w
- [gal] Gal and Rucker (2018), Journal of Consumer Psychology 28(3), DOI 10.1002/jcpy.1047
- [ftc-dark] https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers
- [ftc-epic] https://www.ftc.gov/news-events/news/press-releases/2022/12/fortnite-video-game-maker-epic-games-pay-more-half-billion-dollars-over-ftc-allegations
- [ftc-amazon] https://www.ftc.gov/news-events/news/press-releases/2025/09/ftc-secures-historic-25-billion-settlement-against-amazon
- [dsa25] https://www.eu-digital-services-act.com/Digital_Services_Act_Article_25.html (unofficial mirror)
- [eprs-dfa] https://research.europarl.europa.eu/contents/publications/EPRS/2026/10/EPRS_BRI(2026)791529.html
- [coppa] https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm
- [gdpr8] https://gdpr-info.eu/art-8-gdpr/
- [ico-nudge] https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/

**Commons, AI mathematics, other revenue**
- [halfaker] https://meta.wikimedia.org/wiki/Research:The_Rise_and_Decline
- [wp-g15] https://en.wikipedia.org/wiki/Wikipedia:Speedy_deletion
- [wp-aic] https://en.wikipedia.org/wiki/Wikipedia:WikiProject_AI_Cleanup
- [wm-diff] https://diff.wikimedia.org/2025/10/17/new-user-trends-on-wikipedia/
- [wikidata] https://www.wikidata.org/wiki/Wikidata:Copyright
- [osm-auto] https://wiki.openstreetmap.org/wiki/Automated_Edits_code_of_conduct
- [devclass] https://devclass.com/ai-ml/2026/01/05/dramatic-drop-in-stack-overflow-questions-as-devs-look-elsewhere-for-help/4079575
- [mathlib-stats] https://mathlib.org/mathlib_stats.html
- [mathlib-contrib] https://mathlib.org/contribute/index.html
- [ett] https://teorth.github.io/equational_theories/
- [quanta-erdos] https://www.quantamagazine.org/how-ai-tore-through-a-mathematical-community-20260803/
- [dm-erdos] https://arxiv.org/abs/2601.22401
- [formal-conj] https://github.com/google-deepmind/formal-conjectures
- [arxiv-blog] https://blog.arxiv.org/2025/10/31/attention-authors-updated-practice-for-review-articles-and-position-papers-in-arxiv-cs-category/
- [curl] https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/
- [macquarie] https://www.macquariedictionary.com.au/word-of-the-year/word-of-the-year-2025/
- [usco] https://www.copyright.gov/newsnet/2025/1060.html
- [cc-compat] https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/
- [dsa16] https://www.eu-digital-services-act.com/Digital_Services_Act_Article_16.html (unofficial mirror)
- [osa] https://www.gov.uk/government/publications/online-safety-act-explainer/online-safety-act-explainer
- [hepi] https://www.hepi.ac.uk/reports/student-generative-ai-survey-2026/
- [bastani] † Bastani et al. (2025), PNAS, DOI 10.1073/pnas.2422633122
- [kestin] https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/
- [aimath] https://www.renaissancephilanthropy.org/ai-for-math-fund
- [nlnet] https://nlnet.nl/propose/
- [ev] https://mercatus.org/emergent-ventures
- [sloan] https://sloan.org/grants/apply
- [pwyw] https://en.wikipedia.org/wiki/Pay_what_you_want (summary of Gneezy et al. 2010, Science)
- [gumroad] https://gumroad.com/pricing
- [itch] https://itch.io/docs/creators/payments
- [amazon-assoc] https://affiliate-program.amazon.com/help/node/topic/GRXPHT8U84RAYDXZ
- [makerworld] https://blog.bambulab.com/rethinking-rewards-makerworld-boost-system
- [mathpix] https://mathpix.com/pricing/api
- [vast] https://docs.vast.ai/documentation/host/verification-stages
- [verif] † https://arxiv.org/html/2502.19405v1
- [distill] https://distill.pub/2021/distill-hiatus/
- [pudding] https://pudding.cool/about/

## Not verified (do not rely on these without checking)

- Reddit rule text for r/math, r/learnmath, r/InternetIsBeautiful and others; any example Reddit thread with vote counts.
- View and follower numbers for individual maths short-video creators; official TikTok and Reels guidance.
- Traffic for MathWorld, ProofWiki, nLab, Metaculus, Mathpix; any penalised programmatic-SEO case.
- Revenue for Brilliant, Math Academy, Obsidian, Kinopio, Desmos Studio; acquisition prices for Desmos and Mathigon.
- Whether auto-reload is a "negative option" in law; whether gift-card statutes reach giftable usage credits; UK and EU e-money treatment of transferable credits.
- NSF programme fit; school procurement cycles; affiliate programmes for 3D-printing services; print-on-demand margins.
- Replications of Berger's STEPPS, of Kivetz et al. and of Nunes and Drèze; evidence on variable rewards; authority and liking.
- Any controlled comparison of credits-only against subscription pricing for a consumer AI product.
- The web-search budget ran out during research, so the items above were not reached, not searched and found absent.
