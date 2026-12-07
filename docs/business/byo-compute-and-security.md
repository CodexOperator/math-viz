# Bring-your-own compute, and the security check

Written 2026-12-07. Companion: [compute-and-pricing.md](compute-and-pricing.md).

**How to read this.** Every fact was read from the linked page on **2026-12-07** through a fetch tool; nothing is from memory. Advisory ids, versions and dates come from the primary record linked beside them. Web search was unavailable for most of the session, so news coverage and "exploited in the wild" status were **not** checked. "Could not confirm" means exactly that.

**The short answer.** Run what you can in the user's browser. For a user's own box, a small worker program dials *out* to a broker over HTTPS: no VPN, no open ports. Keep WireGuard or Tailscale for the owner's own machines; both had fixes this autumn, and the job runners behind them (Ollama, ComfyUI, vLLM) had far worse ones.

---

## 1. Compute in the browser

### 1.1 Where WebGPU works today

From the [gpuweb implementation-status wiki](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) (edited 2 Oct 2026) and [caniuse](https://caniuse.com/webgpu):

| Browser | On by default | Not yet |
|---|---|---|
| Chrome, Edge | Windows, macOS, ChromeOS since 113; Android 12+ since 121; Linux on recent Intel (144) and NVIDIA under Wayland (147) | Windows on ARM; other Linux hardware |
| Safari | version 26 on macOS, iOS, iPadOS, visionOS | iOS 18 and older |
| Firefox | Windows since 141; Apple-Silicon macOS since 145/147 | Linux, Intel Macs, Android |

caniuse reports 88.46% global support: one visitor in nine still needs the existing WebGL2 path. Chrome's built-in Gemini Nano ([Prompt API](https://developer.chrome.com/docs/ai/prompt-api)) is desktop-only and needs 22 GB of free disk: an optional extra at most.

### 1.2 What can run

| Stack | Licence | Runs | Notes |
|---|---|---|---|
| [WebLLM](https://github.com/mlc-ai/web-llm) 0.2.89 | Apache-2.0 | about 173 prebuilt chat models on WebGPU | weights and runtime can be self-hosted; no speed figures published |
| [transformers.js](https://huggingface.co/blog/transformersjs-v4) 4.3.2 | Apache-2.0 | embeddings, Whisper, small chat models (ONNX) | v4 claims "~4x speedup" on embedding models; 10 MB package |
| [wllama](https://github.com/ngxson/wllama) | MIT | any GGUF file | now uses WebGPU with CPU fallback; threads need two response headers |

Download sizes and WebLLM's stated GPU memory: all-MiniLM embeddings 23 MB; SmolLM2-360M 273 MB (376 MB of GPU memory, Apache-2.0 per a SECONDARY source); Gemma 3 1B about 0.8 GB (711 MB, Gemma terms); Llama 3.2 1B 0.8 GB (879 MB) and 3B 2.0 GB (2.3 GB, Llama community licence); Phi-4-mini 2.5 GB (3.4 GB).

No speed figures for small models were found, and per-tab memory limits on phones could not be verified. **Measure on real devices before promising anything.**

### 1.3 What it is good for here

- **Embeddings for duplicate detection and search**: a 23 MB model, cached, replaces a paid call.
- **Rendering**: fractal zooms and fluid simulations already run on `js/gpu/`; a 4K sequence rendered in the user's tab costs the platform nothing.
- **Geometry**: [manifold-3d](https://registry.npmjs.org/manifold-3d/latest) (Apache-2.0, 2.8 MB) does robust mesh booleans in WASM, so code-CAD output can be built and exported as STL locally. three.js has an STL exporter but no 3MF exporter.
- **Small-model node expansion on capable desktops**, as an opt-in free mode with visibly weaker results; say so.

### 1.4 Limits

- **Download size.** Ask before fetching anything over about 50 MB.
- **Storage.** Chromium and Safari allow about 60% of disk per site, Firefox 10% or 10 GiB. Safari deletes script-written data after seven days without a visit ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)): returning iPhone users will re-download.
- **GPU limits.** WebGPU's default largest buffer is 256 MB; larger must be requested.
- **Threads.** WASM threads need `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` ([web.dev](https://web.dev/articles/coop-coep)). Cloudflare Pages can set them in `_headers`. **Stripe does not support cross-origin-isolated pages**, so keep checkout outside isolation.
- **Licences when you host the weights.** Serving Gemma or Llama files from your own origin makes you a distributor: Gemma requires passing on its terms and a notice file ([terms](https://gemma.ai/resources/terms/)); Llama 3.2 requires the licence, a notice file and a visible "Built with Llama" ([licence](https://dev.meta.ai/llama/llama3_2/license)). Apache and MIT models need only their notice. Prefer those.

---

## 2. User-run worker nodes

### 2.1 Connectivity options

| Option | Cost and limits read today | Inbound port? | Fit |
|---|---|---|---|
| **Worker dials out to a broker (HTTPS or WebSocket)** | your own broker | **No** | **Best for strangers' machines.** Used by GitHub runners ("outbound HTTPS connections over port 443"), [Buildkite](https://buildkite.com/docs/agent) ("no need to forward ports"), AI Horde, Salad |
| [Tailscale](https://tailscale.com/pricing) | free: 6 users, 50 tagged devices, 1,000 ephemeral minutes a month | No | Best for the owner's own machines. [Funnel](https://tailscale.com/kb/1223/funnel) gives a public HTTPS name on ports 443, 8443 or 10000; relays "do not decrypt the traffic" |
| [Headscale](https://github.com/juanfont/headscale) | free, self-hosted | server must be reachable | removes the Tailscale account, adds a server to patch |
| [Plain WireGuard](https://www.wireguard.com/) | free | Yes, one side needs a reachable UDP port | key distribution is "out of scope": you build it |
| Cloudflare Tunnel | outbound only; quick tunnels have no streaming events | No | Cloudflare sits in the path; [terms](https://www.cloudflare.com/service-specific-terms-application-services/) restrict bulk media on non-Enterprise plans, so not for weights or renders |
| [Nebula](https://github.com/slackhq/nebula) | free, MIT | lighthouse needs UDP 4242 | you run your own certificate authority |
| ZeroTier, NetBird, Twingate | free tiers of 10 devices (non-commercial), 5 users, 5 users | not read | no advantage here; see section 3 |

A mesh VPN joins machines into one trusted network, which is the wrong shape for strangers. The outbound broker gives each side one narrow channel.

### 2.2 Job runners

| Runner | Default exposure | Authentication | Verdict |
|---|---|---|---|
| Ollama | 127.0.0.1:11434 | **none documented** ([FAQ](https://docs.ollama.com/faq)) | fine behind the worker on loopback; never exposed |
| llama.cpp `llama-server` | 127.0.0.1 | `--api-key` | smallest surface; treat every model file as untrusted input |
| vLLM | server | `--api-key` | datacentre tool; 100+ advisories in 2026 |
| ComfyUI | HTTP + WebSocket | none in the routes doc | custom nodes are arbitrary Python: allow-listed workflows only |

Running arbitrary containers on volunteers' machines is out at this scale: containers with a GPU share the host's NVIDIA driver, and gVisor says it is "much less effective at mitigating vulnerabilities within the NVIDIA GPU drivers themselves" ([doc](https://gvisor.dev/docs/user_guide/gpu/)).

### 2.3 What existing networks teach

| Network | Connects by | Verifies by | Pays in | Lesson |
|---|---|---|---|---|
| [AI Horde](https://raw.githubusercontent.com/Haidra-Org/haidra-assets/main/docs/workers.md) | outbound polling; workers "never listen on a port" | safety checks; timeouts and reassignment; no correctness proof | kudos, which "cannot be bought or sold"; new workers' kudos held in escrow until trusted | the closest model to copy |
| [BOINC](https://github.com/BOINC/boinc/wiki/Job-replication) | client pulls work | replication: valid when "2 hosts return results that agree"; adaptive by each host's error rate | credit only | "cheaters can falsify elapsed time or device attributes" |
| Salad, Vast.ai | tray app with containers; Vast needs **inbound ports** | compatibility check, retries; reliability tiers | money | real payouts need vetting; Vast says "provider security varies significantly" |

Three patterns hold across the friendly networks: workers dial out; credit is not money; and nobody ships arbitrary code to volunteers, only *parameters* to a fixed worker running known models. (Also surveyed: Folding@home pays points only; Akash and Render Network pay tokens and need Kubernetes or a waitlist, far too heavy here; Petals looks dead, with no commits since Sept 2024. The reported 2024 fake-GPU incident at io.net could not be verified.) Cryptographic proof of remote inference ([arXiv 2501.16007](https://arxiv.org/abs/2501.16007)) is not needed at this scale.

### 2.4 Recommended architecture

**Stage 0: your own box, your own jobs.** A user's worker serves only that user. No verification, no privacy problem, no credits. Ship this first.

**Stage 1: shared workers earning credits**, only once stage 0 is solid.

1. **Broker.** A small always-on service (a Cloudflare Worker with a Durable Object or queue is enough; the static site cannot be one). It holds the job queue, the ledger and worker records.
2. **Worker.** One small signed program. It makes an outbound TLS connection, long-polls for jobs, and talks to a local runner on loopback. It listens on nothing.
3. **Enrolment.** The user creates a worker in their account and receives a one-time code; the worker exchanges it for a **per-worker token** scoped to "fetch jobs of types X, post results". Tokens are revocable and rate-limited.
4. **Jobs are data, not code**: `{type, model id from an allow-list, parameters, seed}`. The worker refuses anything else. No shell, no container pull, no custom nodes, no URLs to fetch other than content-addressed weights whose hash the broker supplies.
5. **Weights** are downloaded by hash from an allow-list, in safetensors or GGUF, never pickle.
6. **Verification by job type.** Deterministic jobs (fractal frames, mesh booleans): recompute a random 1–2% elsewhere and compare hashes. Model jobs: known-answer canaries, and a sample duplicated to a trusted worker. New workers are checked often, established ones rarely.
7. **Credits.** Earned credits are a separate, non-cashable, non-transferable balance, held in escrow until the worker has a clean history. No payouts, ever.
8. **Owner's own machines** join over Tailscale with tagged keys and rules exposing only the runner port. Leave Tailscale SSH, Serve and Funnel off unless needed: this year's bulletins cluster there.

### 2.5 Threat model

| Threat | Control |
|---|---|
| Worker returns wrong or poisoned output | spot checks, canaries, duplication for new workers; results are content, never executed; meshes re-validated; nothing from a shared worker is stored as a fact |
| Job attacks the worker's machine or network | jobs are parameters to a fixed program; no code, no arbitrary URLs; runner bound to loopback; worker runs as an unprivileged user; signed releases |
| Prompts seen by strangers | shared workers only receive jobs the requester marked public; default is own-box or the paid API; say plainly "the person running this machine can read this request" |
| Model-weight licences | allow-list of Apache/MIT weights; Hunyuan3D excludes the EU, UK and South Korea; YuE weights are non-commercial |
| Crypto-mining or illegal content | no arbitrary compute is offered; requests pass the content filter before dispatch; image jobs on shared workers start disabled |
| Sybil farming of credits | credits cannot be cashed or transferred; escrow; per-account worker cap; credit only for jobs a real user paid for |
| Stolen worker token, or broker compromise | tokens are scoped, revocable and bound to one worker; provider keys live only in the broker's secret store and never reach a worker |

---

## 3. Security advisory check (read 2026-12-07)

The owner's question, directly: **yes, fixes have landed recently in both WireGuard and Tailscale.** Neither is a reason to avoid them; both are reasons to pin a minimum version.

### 3.1 Network tools

| Tool | Latest | Most recent advisories | Safe minimum |
|---|---|---|---|
| **WireGuard, Linux kernel** | 7.3.8; LTS 6.18.67, 6.12.121, 6.6.164 ([kernel.org](https://www.kernel.org/releases.json)) | [CVE-2026-99059](https://www.cve.org/CVERecord?id=CVE-2026-99059), 23 Oct 2026, 7.7 high, handshake race. [CVE-2026-52945](https://www.cve.org/CVERecord?id=CVE-2026-52945), 24 Jun, 7.5, receive stall. [CVE-2026-31579](https://www.cve.org/CVERecord?id=CVE-2026-31579), 24 Apr, 5.5, hung task | 6.18.57, 6.12.114, 6.6.160, 6.1.191, or 7.2.11 and later |
| WireGuard on FreeBSD | | [CVE-2026-58085](https://security.freebsd.org/advisories/FreeBSD-SA-26:52.if_wg.asc), 29 Jul: forged packets accepted | 15.1-p2, 15.0-p12, 14.4-p8 |
| wireguard-go, tools, Windows, Android | go 0.0.20250522; tools 1.0.20260223; Windows 1.1.1; WireGuardNT 1.1 | no CVEs found. Open mailing-list reports: a [WireGuardNT 1.1 crash](https://lists.zx2c4.com/pipermail/wireguard/2026-October/009737.html) and a wireguard-go memory crash on 32-bit ARM, no fix confirmed | latest listed |
| **Tailscale client** | 1.106.4, 3 Dec ([bulletins](https://tailscale.com/security-bulletins)) | 19 bulletins in 2026; Tailscale publishes no severities or CVE ids. TS-2026-019 (2 Dec) and -018 (12 Nov): node impersonation in the Kubernetes API proxy. TS-2026-014 to -017 (26 Oct): Tailscale SSH and Serve reaching root-only sockets, memory exhaustion. TS-2026-004 to -009 (Jun–Jul): root SSH despite access rules; unauthenticated CPU exhaustion through Funnel. TS-2026-013 (21 Oct): compromised TLS intermediates. Coordination-server items were fixed server-side | **1.104.7** (1.106.3 with the Kubernetes proxy) |
| Tailscale Android | | [CVE-2026-107060](https://www.cve.org/CVERecord?id=CVE-2026-107060), 29 Oct, scored 9.1 by CISA: any app can disconnect the VPN. No vendor bulletin, no fix version: **could not confirm** | unknown |
| Headscale | 0.29.8, 26 Nov | no CVEs; [0.29.7](https://github.com/juanfont/headscale/releases/tag/v0.29.7) (30 Oct) is a declared security release | 0.29.7, clients on 1.104.4+ |
| cloudflared, ZeroTier | 2026.12.0; 1.16.2 | no product advisories found in 2025–2026 (cloudflared: dependency fixes only) | cloudflared 2026.11.2; ZeroTier latest |
| Nebula | 1.12.0 | [CVE-2026-25793](https://github.com/slackhq/nebula/security/advisories/GHSA-69x3-g4r3-p962), 6 Feb, high, blocklist bypass with P256 certificates | 1.10.3 |
| NetBird | 0.84.1 | [14 advisories](https://github.com/netbirdio/netbird/security/advisories) Jul–Nov 2026; worst CVE-2026-115576, 8.8, local root through the daemon socket | 0.80.0; dashboard 2.96.0 |

### 3.2 Job runners

| Tool | Latest | Most recent advisories | Safe minimum |
|---|---|---|---|
| **Ollama** | 0.40.21, 4 Dec | [CVE-2026-103663](https://cert.pl/en/posts/2026/10/CVE-2026-103663/), 8 Oct, **9.4 critical**: unauthenticated path traversal in `/api/pull`, root code execution in default Docker images. [CVE-2026-108836](https://nvd.nist.gov/vuln/detail/CVE-2026-108836), 12 Oct, SSRF. [CVE-2025-63389](https://nvd.nist.gov/vuln/detail/CVE-2025-63389), 9.8: no authentication, by design. Windows updater pair CVE-2026-42248/-42249: no fix stated | **0.35.0**; run latest; never expose 11434 |
| llama.cpp | builds b13043 | [CVE-2026-34159](https://github.com/ggml-org/llama.cpp/security/advisories), 26 Mar, 9.8: RPC backend code execution, **no patched build recorded**. CVE-2026-27940, 12 Mar, 7.8, GGUF heap overflow | build b8146; never expose `rpc-server` |
| vLLM | 0.34.0, 16 Nov | [100+ advisories](https://github.com/vllm-project/vllm/security/advisories) in 2026, including API auth bypass CVE-2026-48746 (9.1) and video code execution CVE-2026-22778 (9.8); latest 29 Nov | 0.34.0 (older versions each carry an unfixed high) |
| ComfyUI | 0.47.0, 2 Dec | [CVE-2026-92816](https://www.vulncheck.com/advisories/comfyui-before-0.30.0-path-traversal-via-dataset-save-nodes), 16 Sep, 8.5: workflow writes arbitrary files. CVE-2026-68771, 31 Jul, 9.3: unauthenticated pickle code execution | 0.30.0; Manager 3.39.2 or 4.0.5 |
| LocalAI | 5.2.0, 5 Dec | CVE-2026-114493, 21 Oct, 9.2, SSRF in 4.6.0–4.11.0; fixed release not stated | latest |

### 3.3 Containers

| Tool | Latest | Most recent advisories | Safe minimum |
|---|---|---|---|
| Docker Engine | 29.10.1, 24 Nov | [CVE-2026-135124](https://github.com/moby/moby/security/advisories), 24 Nov: `docker cp` race writes through read-only mounts. CVE-2026-41567, 18 May, 7.2: container binary run on host. 28.x has no fix for the May items | 29.10.1 |
| Docker Desktop | 4.101.0, 30 Nov | [announcements](https://docs.docker.com/security/security-announcements/): CVE-2026-114409 (26 Oct), API keys written to logs | 4.101.0 |
| runc | 1.6.0, 27 Nov | [CVE-2026-119101](https://github.com/opencontainers/runc/security/advisories), 12 Nov, 7.9: image mounts a host directory across checkpoint/restore | 1.3.7, 1.4.4, 1.5.3 or 1.6.0 |
| containerd | 2.4.3, 3 Dec | [five critical or high](https://github.com/containerd/containerd/security/advisories) Jun–Sep 2026, including CVE-2026-53488: image label to host-root command execution | 2.4.2, 2.3.7, 2.2.10, 2.0.14 or 1.7.36 |
| NVIDIA Container Toolkit | 1.20.2 | [CVE-2026-24260](https://github.com/NVIDIA/product-security/tree/main/2026/5850), 30 Jun, 8.5: race to code execution. 2025: CVE-2025-23266 (9.0), CVE-2025-23359 (8.3) | toolkit 1.19.1; GPU Operator 26.3.2 |

### 3.4 Web platform

- **Cloudflare.** Outage post-mortems: [18 Nov 2025](https://blog.cloudflare.com/18-november-2025-outage/) (Workers KV and Access down about two hours), [5 Dec 2025](https://blog.cloudflare.com/5-december-2025-outage/), [20 Feb 2026](https://blog.cloudflare.com/cloudflare-outage-february-20-2026/). One security incident: a model on Workers AI [leaked text between customers' requests](https://blog.cloudflare.com/kv-cache-exposure-remediation/) in Aug–Sep 2026. Plan for the broker being down: holds release on timeout, and the static site keeps working without it.
- **Stripe.** No compromise of Stripe.js was found (absence not confirmed). Stripe.js must "always be loaded directly from `https://js.stripe.com`" ([docs](https://docs.stripe.com/js/including)); Checkout or Elements keeps you at the lightest PCI level. A **redirect to Stripe Checkout** honours the no-CDN rule: no third-party script runs on the site.
- **Wallet libraries** (viem, wagmi, ethers, RainbowKit, Reown AppKit): no advisories published. Their risk is the supply chain: the front-end incidents below went after wallets. If wallet payment is added, isolate it on its own page.
- **npm supply chain**, from primary write-ups:

| Date | Incident | Detail |
|---|---|---|
| Sept 2025 | chalk, debug and 16 more ([Aikido](https://www.aikido.dev/blog/npm-debug-and-chalk-packages-compromised)) | browser payload rewrote wallet transactions |
| Sept and Nov 2025 | Shai-Hulud worm, then 2.0 ([CISA](https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem), [Wiz](https://www.wiz.io/blog/shai-hulud-2-0-ongoing-supply-chain-attack)) | 500+ then about 700–800 packages; stole cloud and GitHub credentials |
| 17 Feb 2026 | Cline CLI 2.3.0 ([post-mortem](https://cline.bot/blog/post-mortem-unauthorized-cline-cli-npm)) | caused by prompt injection of an AI triage workflow |
| 4 Aug 2026 | keyv and cacheable families ([advisories](https://github.com/advisories?query=type%3Amalware+keyv+OR+cacheable)) | 26 malware advisories, including `@keyv/cloudflare-kv` |
| 8 Oct 2026 | `tensorlake` 0.5.144 ([Socket](https://socket.dev/blog/tensorlake-compromise)) | revoking the stolen token can trigger a home-directory wipe |
| 9 Nov 2026 | `@ethersphere/bee-js` 13.3.0 ([Socket](https://socket.dev/blog/bee-js-compromise)) | web3 key theft |
| 2–6 Dec 2026 | Pipedream platform breach ([StepSecurity](https://www.stepsecurity.io/blog/pipedream-security-incident)), still open | rotate any key ever stored there |

This list is incomplete: about ten further 2026 items were seen only as titles.

### 3.5 Needs action

1. Anything running **Ollama below 0.35.0**, or with port 11434 reachable from another machine: upgrade and bind to loopback.
2. **Tailscale below 1.104.7** on any machine using Tailscale SSH, Serve or Funnel.
3. **Linux kernels** below the WireGuard floors above, on any WireGuard endpoint.
4. **Docker Engine below 29.10.1, runc and containerd** below their floors, **NVIDIA Container Toolkit below 1.19.1**, on any GPU host.
5. **ComfyUI below 0.30.0** and **vLLM below 0.34.0**, if used at all.
6. Keys ever stored in **Pipedream**: rotate.
7. Before adding any npm dependency to the broker: a release-age gate and install scripts off (below).

### 3.6 Re-check before each release

1. **Read five feeds**: [Tailscale bulletins](https://tailscale.com/security-bulletins); the [WireGuard list](https://lists.zx2c4.com/pipermail/wireguard/) and kernel.org; the GitHub Security tab of each runner in use; [Docker announcements](https://docs.docker.com/security/security-announcements/); [GitHub's malware advisories](https://github.com/advisories?query=type%3Amalware) for npm.
2. **Query NVD by keyword** for each tool (`services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=ollama`).
3. **Pin and verify.** Record the exact version and checksum of everything vendored, as `vendor/` already does for KaTeX and three.js; pin container images by digest, not tag; pin GitHub Actions by commit hash.
4. **Keep the no-dependency rule.** The site ships no npm packages to browsers, so none of the incidents above could reach it. For the broker and the tools: commit the lockfile, install with `npm ci`, set a release-age gate (npm `min-release-age`, pnpm `minimumReleaseAge`, default one day) and `ignore-scripts`. Most compromised versions were pulled within hours.
5. **Keep a one-page inventory** (a plain software bill of materials) of vendored files, broker dependencies, runners and the minimum versions above. Re-date it each release.
6. **Rotate** the Cloudflare deploy token and provider keys on a schedule and after any incident.

---

## 4. Third-party generation services ("slop cannon")

### 4.1 What was found

A product named **SLOPCANNON** exists at [slop.cc](https://slop.cc/), run by SLOP, LLC: an "AI Music Video Workstation". It makes *videos for a song you upload* ("Your song or audio file is required"), at eight credits per finished second, about $0.22 a second. Its [terms](https://slop.cc/terms) say it "does not clear rights for you". A community repository describes an MCP server at `api.slop.cc/mcp` with browser sign-in. **No public REST API and no music-creation API by that name was found**; the home page's "Make a song" link could not be inspected. The npm package `slopcannon` is an unrelated coding tool.

So, plainly: if this is the service the owner means, its music creation is not public and nothing can be integrated against today. The contract below lets it, or any other service, plug in later.

### 4.2 Adapter contract

Each service gets one small adapter that implements:

- `describe()` → **capabilities**: kinds (`music`, `video`, `image`, `mesh`, `speech`), inputs, limits, drafts.
- `quote(request)` → **pricing metadata**: unit (per second, per item), upstream cost in dollars, whether failures are charged, price valid-until date.
- `submit(request, idempotency_key)` → job id. `poll(id)` → queued, running, done, failed, with progress. Optional **webhook** with a signature the platform verifies.
- `result(id)` → file URLs, fetched once and stored by the platform.
- **Licence block** (required, shown to the user before paying): who owns the output, commercial use yes/no, attribution, bans (such as "not for training models"), territory limits, link to terms, date read.
- **Safety block**: which filters the service applies, what a refusal looks like, whether a refusal is billed.
- **Provenance block**: whether output carries a watermark (SynthID) or C2PA manifest; the platform keeps them intact and adds its own record (service, model, date, job id). The EU AI Act's Article 50 duty to mark generated content in machine-readable form [applies from 2 August 2026](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content).
- **Auth mode**: platform key, user's own key, or OAuth to the user's account (free to the user on the platform side).

Adapters without a licence block are not listed.

### 4.3 The platform's own tracks, and the law as it stands

- **United States.** Warner settled with Suno (Nov 2025) and with Udio; Universal settled with Udio (Oct 2025). Universal and Sony have **not** settled with Suno and filed a second suit on 18 Sept 2026 over 60,202 recordings ([MBW](https://www.musicbusinessworldwide.com/universal-and-sony-sue-suno-for-a-second-time-claiming-platforms-v6-models-are-the-fruit-of-the-same-poisoned-tree/), SECONDARY). An independent artists' class action survived dismissal on 20 Aug 2026. No fair-use ruling was found.
- **Germany.** On 31 July 2026 the Munich regional court ruled for GEMA against Suno ([press release, 42 O 763/25](https://www.justiz.bayern.de/gerichte-und-behoerden/landgericht/muenchen-1/presse/2026/16.php), not final): the models had memorised songs, hosting them in Germany was reproduction, and **the service, not the user, was responsible for the outputs**. Koda's Danish case is pending.
- **Copyright in the output.** The US Copyright Office's Part 2 report (29 Jan 2025) covers this; it was not re-read today. Assume a purely generated track may have no copyright, and say so.

What follows for this platform:

1. **Do not host an open music model with undocumented training data** (ACE-Step's is not described). After Munich, the operator carries the risk.
2. **Use a service that states its licence**: ElevenLabs Music ("cleared for nearly all commercial uses") or Lyria (watermarked). Never an unofficial Suno wrapper.
3. **Prefer music made from mathematics.** The site has a sound engine (`js/core/sound.js`): have the text model write a score as data and synthesise it in the browser. No training-data question and no per-track fee.

---

## 5. What could go wrong with money

| Risk | What it looks like | Control |
|---|---|---|
| Runaway job | an agent loops; a render never ends | hold the ceiling before starting; pass the cap upstream; broker kills at the hold; hard wall-clock limit per job type |
| Stolen platform key | someone else spends your provider balance | keys only in the broker's secret store; provider-side monthly cap; separate keys per provider workspace; alert at 50% of cap; rotate on schedule |
| Stolen user key | the user's bill, your reputation | keep it in the browser only; prefer OAuth with a spending limit |
| Prompt-injected spending | a web page or uploaded file tells the model to "generate 50 videos" | the model can *propose* paid actions; only a user click can start one; per-job and per-day caps apply regardless of who asked |
| Refund abuse on expensive renders | "it failed" after downloading the result | automatic refunds only on provider-reported failure; drafts before finals; refunds return credits, never cash |
| Card testing and chargebacks | bursts of small top-ups from stolen cards | Stripe Checkout, login first, $10 minimum, top-up rate limit; a chargeback freezes the balance it bought |

---

## Could not confirm (2026-12-07)

- Exploitation status and news coverage for every advisory (no search available).
- Tailscale Android CVE-2026-107060: vendor position and fix. Tailscale publishes no severities.
- Fixed versions for several Ollama and LocalAI CVEs, the ComfyUI pickle fix, and llama.cpp's RPC bug.
- ZeroTier and Twingate have no advisory feed: no advisories is not proof of no fixes. vLLM's 2025 advisories were not read.
- A complete list of 2026 npm incidents; any past Stripe.js compromise.
- Phone memory limits; in-browser model speeds; licences of Qwen, Phi and MiniLM; Petals' liveness; the io.net incident.
- Whether SLOPCANNON generates songs; Sony v. Udio; the GEMA v. OpenAI appeal; the Copyright Office Part 2 conclusions.
