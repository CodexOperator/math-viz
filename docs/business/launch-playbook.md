# Launch playbook

Written 2026-12-07. Companion to `growth-and-monetization.md`, which holds the evidence and sources. Templates here are skeletons: rewrite them in your own words before posting. Hacker News bars generated or AI-edited text, and readers elsewhere can tell.

## 0. Before anything is posted

- [ ] Make https://complexanalysis.pages.dev/ serve `main`. HANDOFF says it still serves an October upload.
- [ ] Open each demo route below on a real phone and in Safari, with sound on. HANDOFF says none of this has been checked on real hardware.
- [ ] Add analytics (section 6).
- [ ] Put a one-line "what this is" on every station; visitors land mid-site.

## 1. The three demo loops to record

Record tall for phones and wide for X and YouTube. Payoff in the first two seconds; under 30 seconds; captions on, sound assumed off.

| # | Station and route | What to capture | Hook line |
|---|---|---|---|
| 1 | **The Function as a Fluid**, `#rh/flow-zeta` (zeta) and `#t2/flow` | Start on the moving flow. Draw a circle contour around a singular point with the contour builder; let the integral walk run; show the total landing on the residue. | "Why does a loop around this point always give the same number?" |
| 2 | **Two Planes, One Volume**, `#t1/volume-sqrt-circle` | Orbit view. The point walks once round the circle below; its image above goes only half way. Press Pulse, then switch to Side view. | "Go round once. The square root only goes half way. Where is the other half?" |
| 3 | **Algebra Map**, `#t2/algebra` | Mandelbrot arrangement, far view. Pull the Detail slider from Families to Steps, open one flash card so the algebra moves, then switch to 3D. | "Every formula in a complex analysis course, on one map." |

Spare loops: the Fluid tank (`#all/xlab-tank`), and the Wider Map (`#all/frontier`) with the proved, conjectured and open colours visible.

## 2. Post templates

**X, Bluesky, Mastodon (native video, link in the same post).**

> Go once round the origin. √z only gets half way round.
> This is the whole reason branch cuts exist. Drag it yourself: [link to the exact view]
> Free, no login, runs in the browser.

On mathstodon.xyz write the maths in LaTeX and skip the pitch; it has a rule against excessive advertising.

**Hacker News (Show HN).** The rules: something people can try, no sign-up barrier, no asking for upvotes. Link one piece, not the home page.

> Title: Show HN: A complex function drawn as a fluid, with contour integrals you can walk
> URL: the exact station
> First comment (yours, plain): what it is in two sentences; how it is built (static site, no build step, WebGPU with a WebGL2 fallback, a GPU expression compiler checked against CPU maths); what is rough (single-precision zeta breaks past |Im s| ≈ 100; untested on some phones); what feedback you want.

Be at the keyboard for three hours after posting. If it gets no attention, try a different piece a few weeks later. Expect a score of 2; the median Show HN gets that.

**Reddit.** Read each subreddit's rules on the day; they could not be verified for this report. Skeleton for r/dataisbeautiful-style communities:

> Title: [OC] The Riemann zeta function as a moving fluid
> First comment: Source: computed in the browser from the function itself. Tool: my own WebGPU renderer (code linked). Interactive version: [link].

For maths subreddits, post the idea, not the product: one picture, one question it answers, the link last.

**Carnival of Mathematics.** Submit one station through the form at aperiodical.com/carnival-of-mathematics; standalone websites are accepted.

## 3. Short-video scripts

**Script A, 25 seconds, loop 2.**

- 0–2 s: the circle already moving. Caption: "Go round once."
- 2–8 s: the image stops half way. Caption: "The square root only got half way."
- 8–16 s: second lap; the image closes. Caption: "It takes two laps to come home."
- 16–22 s: Side view, the two sheets visible. Caption: "So √z needs a cut. This is a branch."
- 22–25 s: Caption: "Drag it yourself. Link in the post."

**Script B, 30 seconds, loop 1, question as title: "Why do loops around a hole all give the same answer?"**

- 0–3 s: the fluid, one red cross. Caption: the question.
- 3–12 s: draw a small circle; the walk runs; the total appears.
- 12–22 s: draw a large, bent loop round the same point; the same total appears.
- 22–27 s: draw a loop that misses the point; total zero. Caption: "Miss the hole: nothing."
- 27–30 s: Caption: "Cauchy's theorem, by hand."

## 4. Outreach list

Keep a sheet with these columns and aim for twenty rows before sending anything.

| Name | Role and where | Why this piece fits them (one specific line) | Contact route | Date sent | Reply | Next step |
|---|---|---|---|---|---|---|

Rows to fill: lecturers teaching complex analysis next term; authors of open complex-analysis texts and applets; maths-video makers who cover complex functions; past Summer of Math Exposition entrants; your own department.

**Email to a lecturer (under 90 words).**

> Subject: A free visual for [their course code], branch cuts
>
> Dear Dr [name],
> I built a free, no-login page where students drag a point round the origin and watch √z come back on the other sheet: [link]. It follows a standard first course (Chapters 1 to 6). No accounts, no tracking of students, works on a phone.
> If one picture is wrong or unclear for your class, I would like to know. If it is useful, you are welcome to link it.
> [name]

**Message to a video maker (under 60 words).**

> I made an interactive version of [the idea in their video]: [link to exact view]. It is free and open source (MIT). If you ever want a custom view or a clip for a video, I can make one. No ask beyond that.

Send five a week at most, each with a hand-written "why this fits" line.

## 5. Weekly metrics sheet

| Metric | Source | Why |
|---|---|---|
| Visitors, and visitors per station | analytics | Which piece earns attention |
| Referrer by post (use a `?ref=hn` style tag) | analytics | Which channel works |
| Share-link opens (visits that arrive on a deep route) | analytics | The core loop |
| "Add funds" clicks on the pricing page ÷ visitors | custom event | Demand before building payments |
| Tip-jar clicks and tips | custom event, payment page | Willingness to pay |
| Replies from outreach ÷ messages sent | the sheet | Teacher loop |
| Hours spent this week | you | The real budget |

Once credits exist: buyers ÷ visitors, second top-up within 30 days, disputes, and model cost ÷ credits spent.

## 6. Analytics choice (all cookieless; checked 2026-12-07)

| | Plausible | Fathom | GoatCounter | Cloudflare Web Analytics |
|---|---|---|---|---|
| Price | $9/month at 10k page views | $15/month up to 100k | Free for reasonable public use; donations | Free |
| Custom events | Yes | Yes | Yes | No ("not yet") |
| Open source, self-hostable | Yes | Not stated | Yes | No |
| Data location | EU only | EU isolation offered | Not stated | Not stated |
| Notes | 2.5 KB script | 7-day trial needs a card | About 3.5 KB script | Six months of data; sampled after seven days |

**Pick:** GoatCounter. It is free, has no cookies, and has the custom events the fake-door test needs. Cloudflare Web Analytics is the zero-effort fallback since the site is on Cloudflare Pages, but it cannot count button clicks. The site uses hash routes, so send the route as the page path on each hash change; check the tool's docs for single-page apps.

## 7. Pricing-page draft (no subscription)

> # Pay for what you grow. Nothing else.
>
> Everything on this site that was made by hand is free, with no account. It stays that way.
>
> When you ask the model to grow a new part of a map, or to make something from it, that costs real computing. You pay for that, and only that.
>
> **No subscription. No renewal. Nothing is charged unless you press a button.**
>
> | Add funds | You get |
> |---|---|
> | $10 | $10 of balance |
> | $25 | $25 of balance |
> | $50 | $50 of balance |
>
> - **Your balance is in dollars.** No points, no coins.
> - **You see the price before each action.** "Grow this branch: about $0.04."
> - **Models at cost, plus a [X]% service fee** shown on every receipt. That fee is how this site is paid for.
> - **Your balance does not expire.** Unused balance you bought can be refunded.
> - **Bring your own key, free.** Paste a key from a model provider and pay them directly. Your key stays in your browser.
> - **What others have already grown is free to read.**
> - **Gift a balance.** Buy $10 for a friend. Gifts cannot be refunded or passed on.
> - **Tell a friend.** They get 10% extra on their first top-up, and you get the same amount, up to $5. You are told when; they are told you benefit.
> - **Accounts are for adults.** The free site needs no account.
>
> [Add funds] [Use my own key] [Just explore]

**Decisions this draft assumes, to confirm before launch:** the fee percentage; a $10 minimum (card fees take 8.9% of a $5 payment); no expiry and refundable balance (ask an accountant about unclaimed-property rules); gifting through your own ledger after checking the payment processor's terms on stored value; the two-sided, capped referral in place of a flat $5; no automatic top-up at launch.

**Fake-door version for the first test:** publish the page with the three buttons; "Add funds" opens "Not open yet. Leave nothing; we only count the click." Count clicks for four weeks. Under 1% of pricing-page visitors clicking is the signal to stop.
