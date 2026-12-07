# Compute and pricing: what things cost and how to charge for them

Written 2026-12-07. Companion: [byo-compute-and-security.md](byo-compute-and-security.md).

**How to read this.** Every price was read from the linked page on **2026-12-07** through a fetch tool that turns the page into text; nothing is from memory. Prices move weekly, so treat each number as "true on that day" and re-read the link before you publish a price. Labels: **SECONDARY** means a third-party page, **HEARSAY** means no page supports it, **DERIVED** means my arithmetic. Quoted contract clauses are short fragments returned by the fetch tool: re-read the clause at its link before relying on it. Nothing here is legal advice. Prices are US dollars; "per M" means per million tokens.

**Three findings that shape everything else**

1. Every model provider lets you build a product for end users and charge for it. Almost none lets you resell raw API access without written approval. The platform must sell *its own actions* (grow a map, check a proof, make a model), not "Claude by the token".
2. The cheapest frontier-family models are now very cheap (Claude Haiku 5.5 and GPT-6 Luna at $0.10 in / $0.50 out), and the best open-weight models are not (Kimi K3 at $3 / $15 costs more than Claude Sonnet 5.5). "Find a niche provider" saves little on text; it matters for media.
3. For music, video and 3D, a pay-per-result API is cheaper than renting a GPU until a GPU can be kept busy. The user's own machine is the only free option, and for the fractal renders this site already does on WebGPU it is the right default.

---

## 1. Text models

### 1.1 Anthropic (Claude 5 family)

Source: [platform.claude.com pricing](https://platform.claude.com/docs/en/about-claude/pricing) (full page text read).

| Model | Input | Output | Cache write 5 min / 1 h | Cache read | Batch in / out |
|---|---|---|---|---|---|
| Fable 5.2 | $8 | $40 | $10 / $16 | $0.20 | $4 / $20 |
| Opus 5.5 | $4 | $20 | $5 / $8 | $0.20 | $2 / $10 |
| Sonnet 5.5 | $2 | $10 | $2.50 / $4 | $0.10 | $1 / $5 |
| Haiku 5.5 (prompt up to 100k tokens) | $0.10 | $0.50 | $0.125 / $0.20 | $0.01 | $0.05 / $0.25 |
| Haiku 5.5 (prompt over 100k) | $0.50 | $2.50 | $0.625 / $1 | $0.05 | $0.25 / $1.25 |

- Cache writes cost 1.25x (5 minutes) or 2x (1 hour) of input; batch is 50% off and stacks with caching; fast mode is 2x (Fable 5.2 $16 / $80, Opus 5.5 $8 / $40) and cannot be batched; US-only inference is 1.1x.
- The 1M-token context is at standard price on all four; only Haiku 5.5 has a surcharge (5x above a 100k-token prompt).
- There is no free tier; minimum credit purchase is $5. Discounts: "Volume discounts might be available for high-volume users. These are negotiated on a case-by-case basis." No threshold is published.
- Rate limits ([page](https://platform.claude.com/docs/en/api/rate-limits)): tiers Start, Build, Scale with **monthly spend caps of $500, $1,000 and $200,000**, assigned automatically from usage history (no published thresholds; an increase can be requested in the Console). Start gives 4,000 requests/min and 2M input / 400k output tokens/min on Opus, Sonnet and Haiku 5.5 (500k / 100k on Fable 5.2). Cache reads do not count against the input limit. A new account's $500 cap is a hard ceiling on what the platform can resell in a month.
- Data: inputs and outputs deleted within 30 days by default; no training on customer content ([privacy article](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)).

### 1.2 Other first-party providers

| Provider and model | Input | Output | Cached input | Batch | Notes |
|---|---|---|---|---|---|
| OpenAI gpt-6.2-astra | $8 | $40 | $0.40 | 50% off | over 272k input tokens: 2x input, 1.5x output |
| OpenAI gpt-6.2-sol | $2 | $10 | $0.10 | 50% off | cache writes charged 1.25x (30 min) / 2.5x (12 h) |
| OpenAI gpt-6.1-terra | $1 | $5 | $0.05 | 50% off | |
| OpenAI gpt-6-luna | $0.10 | $0.50 | $0.01 | 50% off | |
| Gemini 4 Carbon | $4 | $20 | $0.20 | 50% off | no free tier |
| Gemini 4 Neon | $3 | $15 | $0.15 | 50% off | |
| Gemini 4 Hydrogen | $1.50 | $7.50 | $0.075 | 50% off | has a free tier |
| Gemini 3.8 Flash | $0.75 | $3.75 | $0.075 | 50% off | **doubles to $1.50 / $7.50 on 1 Jan 2027** |
| Gemini 2.5 Flash-Lite | $0.10 | $0.40 | $0.01 | 50% off | |
| Mistral Large 4 | $0.70 | $2.10 | $0.07 | "50%" (marketing page) | marketing page says $0.50 / $1.50 for "Mistral Large": unresolved |
| Mistral Small 4 | $0.15 | $0.60 | not listed | | |
| xAI grok-4.7 | $2 | $6 | $0.50 | 20% off | doubles at prompts of 200k tokens or more |
| xAI grok-4.3 | $1.25 | $2.50 | $0.20 | 20% off | |
| DeepSeek v4-pro (peak) | $1.32 | $3.96 | $0.044 | none | half price off-peak (outside 01:00–04:00 and 06:00–10:00 UTC weekdays) |
| DeepSeek flash (peak) | $0.30 | $1.20 | $0.006 | none | |

Sources: [OpenAI](https://developers.openai.com/api/docs/pricing) (openai.com/api/pricing showed no token prices), [Gemini](https://aistudio.google.com/docs/pricing), [Mistral docs](https://docs.mistral.ai/inference/pricing), [xAI](https://docs.grok.com/docs/models), [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing).

Spend tiers. OpenAI ([rate limits](https://developers.openai.com/api/docs/guides/rate-limits)): Build after $5 of purchases ($500/month cap; 5,000 requests/min, 1M tokens/min), Launch after $100 ($5,000), Grow after $500 ($200,000). Gemini ([rate limits](https://aistudio.google.com/docs/rate-limits)): Tier 1 on linking billing ($250 cap), Tier 2 after $100 paid and 3 days ($2,000), Tier 3 after $1,000 and 30 days. Mistral and DeepSeek publish no numeric limits on the pages read.

### 1.3 Open-weight hosts and aggregators

| Host | Small model | Mid | Large | Extras |
|---|---|---|---|---|
| [DeepInfra](https://deepinfra.com/pricing) | Llama 3.1 8B $0.02 / $0.04 | Llama 3.3 70B $0.10 / $0.32 | Kimi K3 $2.85 / $14.25; GLM-5.3 $0.56 / $2.50 (discounted) | embeddings bge-m3 $0.01 per M; 200 concurrent requests per model |
| [Together](https://www.together.ai/pricing) | Qwen3.5 9B $0.17 / $0.25 | gpt-oss-120B $0.15 / $0.60 | Kimi K3 $3 / $15; GLM-5.3 $1.40 / $4.40 | LLM batch discount effectively gone (only two speech models get 50%) |
| [Fireworks](https://fireworks.ai/pricing) | Nemotron 3.5 30B $0.05 / $0.20 | gpt-oss-120B $0.15 / $0.60 | Kimi K3 $3 / $15 | cached input 50% off or better; batch paused |
| [Groq](https://console.groq.com/docs/models) | gpt-oss-20b $0.17 / $0.36 (1,000 tokens/s) | gpt-oss-120b $0.33 / $0.71 (500 tokens/s) | Qwen3.8-27B $0.80 / $4.00 | batch 50% off; Llama prices now "contact sales" |
| Cerebras | gpt-oss-120b about 3,000 tokens/s | qwen-3.8-27b about 1,850 tokens/s | | prices did not render; $0.35 / $0.75 is SECONDARY |

Aggregator fees, from their own pages:

- [OpenRouter](https://openrouter.ai/docs/faq): no markup on inference; "5.5% ($0.80 minimum) fee on card credit purchases"; bring-your-own-key free up to $25,000 a month of list-price usage, then 5%; may expire unused credits after a year.
- [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/pricing): "charges no markup and no platform fee on tokens"; you pay card processing.
- [Cloudflare AI Gateway unified billing](https://developers.cloudflare.com/ai-gateway/features/unified-billing/): "A 5% fee is applied to all credits purchased".
- [Requesty](https://www.requesty.ai/pricing): "5% markup", also on your own keys.
- [Hugging Face Inference Providers](https://huggingface.co/docs/inference-providers/pricing): "no markup from Hugging Face".

### 1.4 What the terms allow

| Provider | Product for your end users | Reselling raw access | Clause and link |
|---|---|---|---|
| Anthropic | Yes | Only with express approval | Use "to power products and services Customer makes available to its own customers and end users"; may not "resell the Services except as expressly approved by Anthropic" ([Commercial Terms](https://www.anthropic.com/legal/commercial-terms)). Usage policy bars "Resell, proxy, or otherwise provide access to Claude through unauthorized means" ([AUP](https://www.anthropic.com/legal/aup), effective 12 Nov 2026) |
| OpenAI | Yes | No | "Customer may not resell or lease access to its Account"; will not "buy, sell, or transfer API keys from, to, or with a third party" ([Services Agreement](https://openai.com/policies/services-agreement/)). A service that lets third parties "directly access OpenAI models" needs prior approval ([usage policies](https://openai.com/policies/usage-policies/)) |
| Google Gemini | Yes; paid tier required for users in the EEA, UK and Switzerland | No clause found in the Additional Terms; the base Google APIs terms were not opened | [Additional Terms](https://aistudio.google.com/docs/terms) |
| Mistral | Yes ("non-sublicensable (except to its End Users)") | Needs "prior written authorization" | [Commercial Terms](https://legal.mistral.ai/terms/commercial-terms-of-service) §2.2 |
| xAI | Probably, as a bundled product | Not standalone | terms page returned 403; SECONDARY snippets only |
| DeepSeek | Yes, with joint liability for your users; PRC law governs | No explicit clause | [Open Platform Terms](https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-service.html) |
| Groq | Yes (integrate into a "Customer Application") | "except as expressly approved by Groq" | [Services Agreement](https://console.groq.com/docs/legal/services-agreement) §3.1, §6.3 |
| Cerebras | Yes ("allow access to your integration of the APIs within your applications to end users") | No | [terms](https://www.cerebras.ai/terms-of-service) |
| Together | Implied | Not "on a standalone basis" | [terms](https://www.together.ai/terms-of-service) §4.3 |
| Fireworks | Unclear ("internal business purposes") | No, without written consent | [terms PDF](https://cdn.sanity.io/files/pv37i0yn/production/60909f1a2f0cae74deb6ba7fc0f6eda8ab3bac4b.pdf) §2 |
| DeepInfra | Ambiguous | Only if "expressly permitted" | [terms](https://deepinfra.com/terms) §11 |
| OpenRouter | Yes | May not use it "for purposes of reselling API access to Models" | [terms](https://openrouter.ai/terms) §7 |

**What this means for the owner's plan.**

- *Prepaid platform credits spent on platform actions* (expand this node, write this document) are a product powered by the model: allowed everywhere above.
- *A box where a user types anything and the platform's key answers, billed per token* is a proxy. Under Anthropic's and OpenAI's wording that needs written approval. Ask Anthropic sales in writing before offering anything that looks like it; keep the reply.
- *Bring your own key:* Anthropic's Claude Code legal page says developers "should use API key authentication" and that usage must be billed to the key owner; routing through a user's Claude subscription login is prohibited ([page](https://code.claude.com/docs/en/legal-and-compliance)). OpenAI has no official statement and its "transfer API keys" clause is the risk. The cleanest route today is [OpenRouter's OAuth PKCE flow](https://openrouter.ai/docs/use-cases/oauth-pkce): the user approves in OpenRouter, the site receives a key tied to *their* account, "requests are billed to their own OpenRouter credits", and the site never handles a raw provider key. Offer that first, a pasted Anthropic key second, held only in the browser.

### 1.5 Cloud routes and discounts

- **Amazon Bedrock** ([pricing](https://aws.amazon.com/bedrock/pricing/), [tiers](https://docs.aws.amazon.com/bedrock/latest/userguide/service-tiers-inference.html)): Standard (on demand); Flex "at 50% discount to Standard"; Priority "at 75% premium"; Batch 50% lower; Reserved capacity for 1 or 3 months with a minimum of 100,000 input and 10,000 output tokens per minute, through the account team. Claude's per-token table did not render, so **price parity with Anthropic is likely but unconfirmed** from AWS itself (third-party calculators give $2 / $10 for Sonnet 5.5 on the global profile); Anthropic says regional endpoints cost 10% more than global. **Correction, later the same day:** these tiers are per model. AWS's [model card for Claude Sonnet 5.5](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html) marks Standard as the only supported tier (Priority, Flex, Reserved and Batch not supported), so Flex is not a discount on that model; the other Claude cards were not checked. See [launch-decisions.md](launch-decisions.md) section 1.1.
- **Claude Platform on AWS** ([docs](https://platform.claude.com/docs/en/build-with-claude/claude-platform-on-aws)): run by Anthropic, billed through AWS Marketplace at first-party rates, postpaid only, discounts by private offer.
- **Google Vertex**: the pricing page could not be opened. Docs confirm pay-as-you-go or Provisioned Throughput ordered through an account representative (minimum 1 unit for Sonnet 5.5 or Haiku 5.5, 35 for Opus 4.8).
- **AWS Savings Plans** do not name Bedrock in any plan type ([FAQ](https://aws.amazon.com/savingsplans/faqs/)). **Google committed-use discounts** do not list Vertex generative AI ([docs](https://docs.cloud.google.com/docs/cuds)).
- **AWS private pricing (EDP)**: AWS publishes no minimum ([page](https://aws.amazon.com/pricing/enterprise/)). HEARSAY: around $1M a year of committed spend, with small discounts at the low end and third-party models often excluded. No page read today supports a number.
- **Startup credits**: [AWS Activate](https://aws.amazon.com/startups/credits) gives $1,000 (Founders) or up to $200,000 (Portfolio, needs an investor or accelerator ID). The [terms](https://aws.amazon.com/activate/terms) say credits cover third-party models on Bedrock, Anthropic included, and that credits "cannot be passed on to any end customers": use them to cut your own bill, never advertise them as user credit. [Microsoft for Startups](https://www.microsoft.com/en-us/startups) lists up to $150,000. [Anthropic's programme](https://claude.com/programs/startups) lists up to $100,000 through a VC; the current cohort is closed. [Cloudflare for Startups](https://www.cloudflare.com/forstartups/) ($10k to $350k) excludes Workers AI and AI Gateway. Google's page could not be opened.

**Realistic sequence.** At under roughly $10,000 a month nobody negotiates. The discounts actually on the table are, in order: prompt caching (cache reads at 2.5–10% of input), batch (50%, on the direct API), then startup credits (Bedrock Flex is not offered for Claude Sonnet 5.5; see the correction above). Ask Anthropic for a tier increase and resale approval at the same time; revisit a private offer when monthly spend is consistently five figures.

---

## 2. Generation beyond text

Latency is almost never published; design every job as asynchronous. Licence cells say only what the page read today says.

### 2.1 Images

| Service | Price per image | Output licence / notes | API |
|---|---|---|---|
| [BFL FLUX 3.1 Fast](https://bfl.ai/pricing) | 1K $0.015, 2K $0.04, 4K $0.11 (half price until 17 Dec) | terms not read | official, pay as you go |
| BFL FLUX 3 Klein | 1K $0.009, 4K $0.036 | open weights exist | official |
| [Gemini nano-banana-2.1](https://aistudio.google.com/docs/pricing) | 1K $0.034, 2K $0.050, 4K $0.113; batch half | Imagen is no longer on this page | official |
| [OpenAI gpt-image-2](https://developers.openai.com/api/docs/guides/image-generation) | 1024² low $0.006, medium $0.053, high $0.211 | up to 2 minutes | official |
| [Ideogram 4.6](https://ideogram.ai/features/api-pricing) | $0.008 to $0.20 by quality | not read | official |
| [Recraft V4.1](https://www.recraft.ai/docs/api-reference/pricing) | raster $0.035; **native SVG $0.08**; Flash $0.007 | "You own the images you create with the API and can use them commercially, except to train AI models." | official |

Recraft is the only one with vector output, which suits diagrams and laser or plotter work.

### 2.2 Music

| Service | Price | Licence statement | API |
|---|---|---|---|
| Suno | none | paid consumer plans only give commercial rights | **no official API**; in July 2026 it was "exploring" one ([DMN](https://www.digitalmusicnews.com/2026/07/03/suno-is-opening-an-api-partner-program/), SECONDARY). "Suno API" sites are unofficial wrappers: do not use |
| Udio | unverified | unverified | site would not load |
| [Google Lyria 3.5](https://aistudio.google.com/docs/music-generation) | **$0.08 per song**, $0.04 per 30 s clip | SynthID watermark on all audio; licence not stated | official |
| [ElevenLabs Music](https://elevenlabs.io/pricing/api) | **$0.15 per minute** | "cleared for nearly all commercial uses"; needs a paid plan | official |
| [Stable Audio 2.5 / 3.0](https://docs.stability.ai/pricing) | $0.08 per generation | not on pricing page | official |
| ACE-Step 1.5 on [fal](https://fal.ai/pricing) | $0.0002 per second ($0.024 for 2 minutes) | MIT code; training data not described | third party; self-hostable |
| [Stable Audio Open 1.0](https://huggingface.co/stabilityai/stable-audio-open-1.0) | free weights | free commercially under $1M annual revenue; trained on CC-licensed audio; 47 s maximum | self-host |

The legal position on AI music is in the companion document, section 4.

### 2.3 Speech

Per million characters: Kokoro on [DeepInfra](https://deepinfra.com/hexgrad/Kokoro-82M) $0.99; OpenAI tts-1 $15; [Deepgram](https://deepgram.com/pricing) Aura-2 $30; ElevenLabs Flash $40 and v3 $80; [Cartesia](https://cartesia.ai/pricing) about $37–65. Gemini 3.8 Flash TTS is token-priced and doubles on 1 Jan 2027. A 1,000-character narration costs $0.001 to $0.08.

### 2.4 Video

| Service | Price per second | Status |
|---|---|---|
| OpenAI Sora 2 | none | **API shut down 24 Sep 2026**, no replacement ([docs](https://developers.openai.com/api/docs/guides/video-generation)) |
| Google Veo 3.1 | official price unreadable; resold at $0.15 (Fast, fal) to $0.40 (Runway, with audio) | removed from the Gemini API 22 Oct 2026; Vertex only |
| [Gemini Omni 1.2 Flash](https://aistudio.google.com/docs/video) | about $0.07 at 720p, $0.10 at 1080p | official; 3–15 s clips with audio |
| [Runway](https://docs.dev.runwayml.com/guides/pricing/) gen4_turbo / gen4.5 | $0.05 / $0.12 | official |
| BFL FLUX 3 Video | $0.15 HD, $0.06 draft | official |
| Wan 3.0 on fal | $0.05 | open family |
| Kling v3 on fal | $0.14 | Kling's own price page unreadable |
| PixVerse V6 on fal | $0.005 | cheapest listed |

Two flagship video APIs vanished or moved within three months. Never promise users a named video model; promise a result at a price.

### 2.5 3D and CAD

| Service | Price per model | Output and licence | API |
|---|---|---|---|
| [Meshy](https://docs.meshy.ai/en/api/pricing) | about $0.25–0.40 untextured, $0.38–0.60 textured (DERIVED from plan credits) | STL and 3MF export; printability check free, repair 10 credits; paid output "Private & Customer owned"; free tier CC BY 4.0 | official, Pro plan ($20/month) or higher |
| [Tripo](https://developers.tripo3d.ai/) | text $0.10–0.20, image $0.20–0.30 | licence not stated | official, usage-based |
| Hyper3D Rodin | $0.40 on fal | direct API needs a $120/month plan | official / fal |
| TRELLIS.2 | $0.05 on fal | MIT; needs 24 GB VRAM to self-host | fal / self-host |
| Hunyuan3D | $0.02 on fal | weights licence **excludes the EU, UK and South Korea** ([licence](https://raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan3D-2/main/LICENSE)) | fal |
| [Zoo Text-to-CAD](https://zoo.dev/pricing) | could not be read | failed calls not charged | official |

Generated meshes are not guaranteed watertight; only Meshy lists print-repair endpoints.

**Code-CAD is the better fit for a maths site.** The model writes a short program and a geometry kernel runs it, so output is exact, parametric and printable, and the only paid step is text.

| Kernel | Licence | Where it runs |
|---|---|---|
| [manifold-3d](https://registry.npmjs.org/manifold-3d/latest) 3.5.5 | Apache-2.0, 2.79 MB unpacked | browser WASM; robust booleans |
| [JSCAD](https://github.com/jscad/OpenJSCAD.org) | MIT | pure JavaScript; exports STL, 3MF, SVG |
| [replicad](https://github.com/sgenoud/replicad) | MIT (over OpenCascade) | browser WASM; real STEP export |
| [OCP.wasm](https://github.com/yeicor/OCP.wasm) (build123d in Pyodide) | MIT | browser; young, Chrome-tested |
| [openscad-wasm](https://github.com/openscad/openscad-wasm) | **GPL-2.0** | shipping the binary to browsers triggers copyleft; run it server-side or pick another kernel |

Recommendation: manifold-3d or JSCAD in the browser first (it matches the site's vendored, no-CDN rule), CadQuery or build123d in a server container later for STEP.

---

## 3. GPU rental and a worked cost model

### 3.1 Prices per GPU-hour

| GPU | RunPod pod (community / secure) | RunPod serverless | Modal | fal | Replicate | Lambda |
|---|---|---|---|---|---|---|
| RTX 4090 | $0.34 / $0.89 | $1.34 | | | | |
| L4 | $0.44 / $0.69 | $0.75 | $0.74 | | | |
| L40S | $0.79 / $1.09 | $1.89 | $1.99 | | $3.51 | |
| A100 80 GB | $1.19–1.39 / $2.09–2.19 | $2.99 | $2.69 | | $5.04 | $3.19 |
| H100 | $1.99–2.69 / $2.89–4.39 | $5.89 | $4.29 | $4.50 | $5.49 | $3.79–4.89 |
| B200 | $5.98 / $8.99 | $12.19 | $7.49 | $7.99 | | $7.99 |

Sources: [RunPod](https://www.runpod.io/pricing), [Modal](https://modal.com/pricing), [fal](https://fal.ai/pricing), [Replicate](https://replicate.com/pricing), [Lambda](https://lambda.com/pricing). [Baseten](https://www.baseten.co/pricing/) and [CoreWeave](https://www.coreweave.com/pricing) are dearer per GPU (H100 $6.50 and $8.07). Vast.ai's live prices were unreadable; SECONDARY snippets suggest 4090 $0.27–0.50 and H100 $1.70–2.50. Hyperscalers, SECONDARY ([Vantage](https://instances.vantage.sh/aws/ec2/g5.xlarge)): AWS g5.xlarge (A10G) $1.006 on demand, $0.899 spot; g6.xlarge (L4) $0.805 / $0.705. GCP tables could not be read. RunPod's flex-versus-active serverless split was not visible.

**Cold starts are the hidden cost.** RunPod bills from worker start, including loading the model into GPU memory, plus a 5-second idle tail. Modal bills load time and a 60-second idle window by default, and offers $30 a month of free credit. fal bills setup and idle but not image pull. Replicate bills setup, idle and active time on private models. A 4 GB music model that takes 30 seconds to load costs more to wake than to run.

### 3.2 Four jobs, three ways

Compute times come from model READMEs and papers ([ACE-Step](https://github.com/ace-step/ACE-Step), [Wan2.1](https://github.com/Wan-Video/Wan2.1), [Wan2.2](https://github.com/Wan-Video/Wan2.2), [HunyuanVideo](https://github.com/Tencent-Hunyuan/HunyuanVideo), [TRELLIS.2](https://github.com/microsoft/TRELLIS.2)). All rented-GPU costs are DERIVED. "Cold" assumes 45 billed seconds of load plus idle, my assumption.

**A. A 2-minute song**

| Route | Arithmetic | Cost |
|---|---|---|
| API, Lyria 3.5 | flat per song | $0.08 |
| API, ElevenLabs | 2 min x $0.15 | $0.30 |
| API, ACE-Step on fal | 120 s x $0.0002 | $0.024 |
| Rented 4090, warm | 1.74 s per audio minute x 2 = 3.5 s x $0.000372/s | $0.0013 |
| Rented 4090, cold | (3.5 + 45) s x $0.000372 | $0.018 |
| User's machine | ACE-Step 1.5 needs under 4 GB VRAM; about 53 s on an M2 Max (v1 figure) | $0 |

Self-hosting saves at most six cents a song against Lyria and carries the legal risk of an open model with undocumented training data. Use an API with a stated licence.

**B. A 5-second video clip**

| Route | Arithmetic | Cost |
|---|---|---|
| API, Wan 3.0 on fal or Runway gen4_turbo | 5 x $0.05 | $0.25 |
| API, Gemini Omni Flash 720p | 5 x $0.07 | $0.35 |
| API, Kling v3 on fal | 5 x $0.14 | $0.70 |
| Rented 4090, Wan2.1 1.3B at 480p | about 240 s x $0.000372 | $0.089 (pod: $0.023) |
| Rented 4090, Wan2.2 5B at 720p | under 540 s x $0.000372 | up to $0.20 |
| Rented H100, HunyuanVideo 720p | 1,904 s x $0.001192 | $2.27 |
| User's machine | 4 to 9 minutes on a 24 GB card | $0 |

Renting is cheaper only for the small, older models, at a four-minute wait and lower quality. APIs win until volume fills a pod.

**C. A 3D mesh**

| Route | Arithmetic | Cost |
|---|---|---|
| API, TRELLIS.2 on fal | flat | $0.05 |
| API, Tripo / Meshy | flat | $0.20–0.60 |
| Rented H100, TRELLIS.2 at 1024³, warm | 17 s x $0.001192 | $0.020 |
| Rented H100, cold | (17 + 45) s x $0.001192 | $0.074 |
| Code-CAD | Opus 5.5, 10k in + 4k out = $0.04 + $0.08 | $0.12, kernel runs free in the browser |
| User's machine | needs 24 GB VRAM: few users | $0 |

**D. A 4K render of a fractal zoom** (10 seconds at 30 frames a second = 300 frames at 3840x2160)

No market API exists; this is the site's own shader. Frame time depends on zoom depth and iteration count, and I have no measured figure: the range below (0.5 to 5 seconds per frame on a 4090-class card) is an **assumption to be replaced by a measurement** using `js/gpu/` and `tools/check-gpu.mjs`.

| Route | Arithmetic | Cost |
|---|---|---|
| Rented 4090 serverless | 150–1,500 s x $0.000372 | $0.06–0.56 |
| Rented 4090 community pod | 150–1,500 s x $0.34/3600 | $0.014–0.14 |
| User's browser (WebGPU) | same shader, their GPU, frames encoded locally | $0 |

Render in the user's browser by default. Offer a server render as a paid convenience for phones.

---

## 4. A pricing method for platform credits

### 4.1 The unit

Call them **credits**, not tokens, so nobody confuses them with model tokens. Fix the unit to money, not to any model:

> **1 credit = US$0.001 of purchase value. $10 buys 10,000 credits. Always.**

Upstream price changes then alter how many credits an action costs, never what a credit is worth. The Gemini 3.8 Flash doubling on 1 January and Sora's shutdown are this month's proof that pegging the unit to a model would break.

### 4.2 Cost-plus with a visible fee

Value pricing (charging what a finished artifact is worth) needs demand data a new platform does not have, and it sits badly with "no subscriptions, pay for what you use". Start with cost-plus and show it:

> **Price in credits = upstream cost in dollars x 1.30 x 1,000, rounded up, minimum 1.**

What the 30% covers, on a $10 top-up:

| Item | Share | Basis |
|---|---|---|
| Card processing | 5.9% | Stripe 2.9% + $0.30 on $10 ([pricing](https://stripe.com/pricing)); 4.1% on $25 |
| Refunded failed jobs and estimate error | about 5% | assumption; measure it |
| Broker, storage, egress, support | about 5% | assumption |
| Margin | about 14% | remainder |

What others take, for scale. Token aggregators take 0–8% (section 1.3). Media resellers take far more: Ideogram resells Google's image model at exactly 2.0x Google's list ($0.0672 against $0.0336 at 1K); Runway resells ElevenLabs Music at $0.196 a minute against $0.15 direct (1.31x); Bedrock lists Kimi K3.1 Pro at $4.00 input against $2.00 at Together (2x). A flat 30% is modest and defensible. Set a **$10 minimum top-up** so the fixed 30 cents stays under 3%; consider no fee at all on bring-your-own-key use, which costs the platform nothing.

Show each receipt as: provider cost, platform fee, total. [Stripe's token billing](https://docs.stripe.com/billing/token-billing) (public preview) syncs provider prices and lets you "set your own margin"; it adds 0.7–0.8% and is worth a look once volume justifies it. A merchant of record (Paddle, 5% + 50 cents) handles sales tax at double the cost.

### 4.3 Two kinds of price

- **Flat prices** for small, predictable actions. The user sees "1 credit" before clicking. Set from the 95th-percentile cost, reviewed monthly.
- **Metered with a ceiling** for large jobs: quote "up to N credits", charge the actual.

Publish the price sheet as a dated, versioned file (`prices-2026-12-07.json`). Change it at most monthly, never retroactively, and show the last change date in the interface.

### 4.4 Holds, captures and refunds

1. **Quote.** Estimate the ceiling from input size and output cap. Media jobs are fixed per unit, so the quote is exact.
2. **Hold.** Move the ceiling from the balance to a hold. If the balance is short, the job does not start. Balances never go negative.
3. **Run with a hard stop.** Pass the cap upstream as well: `max_tokens` on every call, and for long agent loops Anthropic's task budget, which lets the model pace itself to a token ceiling. The broker kills any job that reaches its hold.
4. **Capture** the actual cost; release the rest.
5. **Refund automatically** when the provider failed, timed out or returned nothing usable. Several providers do not charge for failures (fal for 5xx errors, Zoo for failed calls), so most such refunds cost nothing. A safety-filter refusal after real compute is refunded once, then counted.
6. **"I don't like it" is not a refund.** Offer a cheap draft first (360p video at about a third of the price, a 30-second music clip at half) so the expensive render is a considered choice.

All of it sits in an append-only ledger: purchase, hold, capture, release, refund, each with job id and price-sheet version.

### 4.5 Guardrails against loss

- **Prepay only.** No credit, no negative balances, no post-paid plans.
- **Per-user caps**: daily spend (say 5,000 credits until an account is a week old), concurrent jobs (2), and one heavy job at a time.
- **Platform cap**: provider-side monthly limits set below what the bank account can absorb. Anthropic's tier cap does this by default; use per-workspace limits.
- **Model allow-list**: a short list of model ids in the broker; the client names an action, never a model or a token count.
- **Card-testing defence**: Stripe Checkout, login before purchase, rate-limited top-ups ([Stripe guidance](https://docs.stripe.com/disputes/prevention/card-testing)).
- **Credits are non-transferable and non-cashable**, with no expiry. US rules bite hardest on balances that expire or charge fees: Regulation E [§1005.20](https://www.consumerfinance.gov/rules-policy/regulations/1005/20/) sets a five-year minimum for gift cards, and [14 jurisdictions appear to require escheat](https://www.alston.com/en/insights/publications/2025/10/gift-card-regulatory-landscape) (SECONDARY). Whether usage credits count as gift cards is unsettled, and no EU source could be opened. Get an hour of counsel before launch.

### 4.6 First price sheet, 2026-12-07

Upstream cost is DERIVED from the prices above with assumed sizes; replace them with measured ones.

| Action | Upstream route | Arithmetic | Cost | Credits (x1.30) |
|---|---|---|---|---|
| Expand one node | Haiku 5.5: 2k fresh + 4k cached in, 0.8k out | 2k x $0.10/M + 4k x $0.01/M + 0.8k x $0.50/M | $0.00064 | **1** |
| Dedupe or classify a batch of 50 | bge-m3 embeddings, 10k tokens | 10k x $0.01/M | $0.0001 | **1** (or free in the browser) |
| Grow a 20-node map | Sonnet 5.5: 10k fresh + 10k cached in, 6k out | $0.020 + $0.001 + $0.060 | $0.081 | **106** |
| Check a proof | Opus 5.5: 30k in, 8k out | $0.12 + $0.16 | $0.28 | **364** |
| Ten-page document | Sonnet 5.5: 40k in, 15k out | $0.08 + $0.15 | $0.23 | **299** |
| Printable model, code-CAD | Opus 5.5: 10k in, 4k out; kernel in browser | $0.04 + $0.08 | $0.12 | **156** |
| Image, 1K | FLUX 3.1 Fast at list | flat | $0.015 | **20** |
| Vector diagram | Recraft V4.1 SVG | flat | $0.08 | **104** |
| Narration, 1,000 characters | Kokoro / ElevenLabs Flash | $0.001 / $0.04 | | **2 / 52** |
| Song, about 2 minutes | Lyria 3.5 / ElevenLabs | $0.08 / $0.30 | | **104 / 390** |
| Video, 5 s, 720p | Wan 3.0 on fal / Gemini Omni Flash | $0.25 / $0.35 | | **325 / 455** |
| Generated mesh | TRELLIS.2 on fal / Meshy | $0.05 / about $0.40 | | **65 / 520** |
| Fractal zoom, 4K, in the browser | user's GPU | | $0 | **0** |
| Fractal zoom, 4K, server render | rented 4090, metered | per second of GPU | $0.06–0.56 (assumed) | **metered, ceiling 750** |
| Anything on the user's own key or machine | | | $0 | **0** |

A $10 top-up therefore buys roughly 10,000 node expansions, or 94 small maps, or 27 proof checks, or 30 video clips.

---

## 5. "Niche providers better suited"

### 5.1 Where a small model is enough

| Task | Good enough | Cost guide |
|---|---|---|
| Near-duplicate nodes | embeddings plus a similarity threshold | bge-m3 $0.01 per M; or all-MiniLM (23 MB) in the browser for nothing |
| Classify a node (field, level, kind) | smallest tier | Llama 3.1 8B $0.02 / $0.04; Haiku 5.5 or GPT-6 Luna $0.10 / $0.50 |
| Suggest neighbouring topics | small tier with a cached system prompt | Haiku 5.5, cache reads $0.01 per M |

The honest arithmetic: a node expansion costs about $0.0006 on Haiku 5.5 and perhaps $0.0001 on an 8B open model. The saving is a twentieth of a cent per action, bought with a second provider, a second set of terms, a second failure mode and a second eval. Not worth it until node expansions number in the millions. Speed is the better reason to look at Groq or Cerebras (500–3,000 tokens a second makes a map feel live).

### 5.2 Where to pay for the frontier

Proof checking, CAD reasoning (dimensions, tolerances, printability), and anything stored in the map as a *fact*. A wrong "proved" label costs the site its credibility; the gap between a $0.001 call and a $0.28 call is trivial beside that. The atlas already tracks a status and sources for 504 statements: only a frontier model, with a human in the loop for anything contested, should write to that field.

### 5.3 Routing and cascades: what the evidence says

| Work | Claim | Condition |
|---|---|---|
| FrugalGPT ([2305.05176](https://arxiv.org/abs/2305.05176)) | "up to 98% cost reduction" matching the best model | upper bound, 2023 |
| RouteLLM ([2406.18665](https://arxiv.org/abs/2406.18665), [blog](https://www.lmsys.org/blog/2024-07-01-routellm/)) | 85% saving on MT Bench, 45% on MMLU, 35% on GSM8K at 95% of GPT-4 quality | two models, in-distribution |
| Hybrid LLM ([2404.14618](https://arxiv.org/abs/2404.14618)) | "up to 40% fewer calls to the large model" | |
| AutoMix ([2310.12963](https://arxiv.org/abs/2310.12963)) | "over 50%" | |
| LLMRouterBench ([2601.07206](https://arxiv.org/abs/2601.07206), Jan 2026) | several recent routers "fail to reliably outperform a simple baseline" | 21 datasets, 33 models |

The early headline savings were measured against "always use the most expensive model" on benchmark traffic. The 2026 benchmark finds learned routers often lose to simply picking the best single model, and vendor routers ([OpenRouter Auto](https://openrouter.ai/docs/guides/routing/routers/auto-router), [Azure model router](https://learn.microsoft.com/en-us/azure/ai-foundry/openai/concepts/model-router)) publish no savings figures.

**So do not buy or train a router. Route by task type, which the platform already knows.** The button the user pressed says whether this is a node expansion or a proof check; a lookup table from action to model is a router with perfect accuracy. One cascade is worth having: for proof checks, let Sonnet 5.5 try first and escalate to Opus 5.5 only when it reports doubt or a formal check fails, and measure whether it actually saves.

### 5.4 Savings to take first, in order

1. **Prompt caching.** Keep the system prompt, map schema and tool list byte-identical and first; cache reads cost 2.5–10% of input on Claude, up to 95% off at OpenAI, 90–95% at Gemini. For map growth, where every call repeats the same context, this is the largest saving available.
2. **Batch** for anything the user is not waiting on (overnight map enrichment, alt text, re-checking the atlas): 50% off at Anthropic, OpenAI, Gemini and Groq.
3. **Lower effort before a smaller model.** Anthropic's own cost guidance says to measure the most capable model at lower effort before building a multi-model cascade, because it often matches the older tier and keeps one cache (caches are per model).
4. **Output caps and short formats.** Output costs five times input everywhere above.
5. Only then a second provider.

### 5.5 Evals before any switch

A model change ships only with a number attached.

- **Node expansion**: 200 nodes with human-accepted expansions. Score: fraction accepted by a blind grader; duplicate rate; invented-reference rate.
- **Dedupe**: 500 labelled pairs. Score: precision and recall at the chosen threshold.
- **Proof checking**: the atlas statements plus deliberately broken proofs (the checks in `tools/check-math.mjs` are a start). Score: false "valid" rate first; it must not rise.
- **CAD**: 50 prompts with stated dimensions. Score: compiles; is manifold; bounding box within tolerance; prints without supports where asked.
- **Cost**: dollars per *accepted* output, not per call, with retries counted.

Rule: switch only if quality is not worse beyond the noise of the set and cost per accepted output falls by at least 20%. Re-run the set whenever a provider renames or reprices a model, which this month's tables show is constant.

---

## Could not verify (2026-12-07)

- Claude prices on Bedrock and everything on the Vertex pricing page (Claude, Veo, Imagen, Lyria 2); Cerebras prices on a primary page; Google startup credits; Zoo Text-to-CAD prices and formats; Udio's product and API; Kling's and Luma's direct dollar prices; Vast.ai, GCP and hyperscaler spot prices from primary pages; RunPod's flex/active split.
- xAI's terms (403); Google's base API terms; any official OpenAI statement on bring-your-own-key; output-licence terms for BFL, OpenAI, Ideogram, Google and Tripo.
- Any public threshold for negotiated discounts at Anthropic, OpenAI or AWS.
- Fractal render time per frame (assumed, not measured); the 5% allowances in section 4.2.
- EU rules on prepaid credit.
- One fetched page (RunPod's docs) contained text addressed to AI agents asking them to send feedback to the vendor; it was ignored.
