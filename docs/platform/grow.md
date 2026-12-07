# Grow a Map: the client, and the seam to a server

Written 2026-12-07 with the first build of the station. The client is finished and local-first. Nothing in this file is built on a server yet. It is the contract the server side should meet.

## What exists (client only)

| File | What it is |
| --- | --- |
| `js/stations/grow.js` | The page. Routes `#<focus>/grow`, `grow-<mapId>`, `grow-algebra.<id>`, `grow-concept.<id>`, `grow-atlas.<id>`, `grow-shared`. |
| `js/grow/engine.js` | The graph and its operations. Pure, runs in Node. |
| `js/grow/providers.js` | Anthropic, OpenAI, OpenRouter, OpenAI-compatible and site-account calls; the provider table (key pages, models, prices); `connectKey` (detect, tiny test call, plain-word failures); the key store; the token meter. |
| `js/grow/keystrip.js` | Bring your own key: the one inline strip on the page (open the key page, paste, done). |
| `js/grow/mock.js` | Sample answers with no key and no network. |
| `js/grow/schema.js`, `sanitize.js` | The answer schemas, the validator, and the cleaners for untrusted text and SVG. |
| `js/grow/artifacts.js` | Note, diagram, function, 3D part (CSG mesher, STL, OpenSCAD), melody (MIDI). |
| `js/grow/check.js` | "Check it": numeric spot check and the lookup in the Wider Map. |
| `js/grow/storage.js` | IndexedDB, file export and import, the share link, the contribution envelope. |
| `js/grow/view.js`, `panel.js`, `seeds.js` | The picture, the node panel, seeds from site data. |
| `js/grow/share.html`, `share-landing.js` | The landing step of a share link. |
| `tools/check-grow.mjs` | 330 checks. `node tools/check-grow.mjs --quiet`. No network: fetch is a stand-in. |

Other stations can link into it: `ctx.href('grow-algebra.<nodeId>')`, `grow-concept.<conceptId>`, `grow-atlas.<statementId>` start a map from that place with its real data as context.

## Bring your own key

The page works at once with sample answers. One strip under the standing notice shows three steps: open the provider's key page (a link, new tab), paste the key, done. There is no dialog and no question.

- **The paste is the action.** `detectProvider` reads the provider off the key's shape: `sk-ant-…` Anthropic, `sk-or-…` OpenRouter, any other `sk-…` OpenAI. Anything else shows an address field for an OpenAI-compatible service; the field is not shown otherwise. A local server (no key) is under "More options".
- **One tiny real call tests it** (`connectKey`, 5 output tokens; once more with 16 if the service refuses fewer). On success: a tick, the model, and a rough cost per map (12 steps of about 1,400 tokens in and 900 out, from the listed price). The real provider is used for growing only after this test has passed for that provider, model and address (`settings.tested`); until then the sample provider stays on.
- **A failure says what happened and the one thing to fix**, with the provider's own sentence under it: bad key (401), no credit (402, Anthropic's 400 "credit balance", OpenAI's 429 quota codes), model not available (404, `model_not_found`), the browser could not reach the address (network or CORS), an organisation that blocks browser calls, rate limit, overload. A refused key is dropped at once so the field is open for the next paste.
- **A key that spans workspaces.** Anthropic answers 400 "This API key is not scoped to a workspace…". Only then the strip shows an optional "Workspace ID" field (sent as `anthropic-workspace-id`, kept beside the key under the same rules) and the alternative "or create a key scoped to a workspace".
- **Models.** Defaults: `claude-opus-5-5` (Anthropic), `gpt-6.2-sol` (OpenAI), `anthropic/claude-opus-5.5` (OpenRouter). A small picker lists three more each, with prices. Changing the model runs the tiny test again. Ids and prices were read from the providers' pages on 2026-12-07.
- **Cost.** Before each step the status line and the meter show an estimate; after it they show the tokens the provider reported and what they cost. "Stop" cancels a running answer; the provider may still count what it had written.

### Where the key lives and goes

- Held in this page's memory. It is gone on reload. With "Remember on this device" ticked it is in `localStorage` under `mv:grow.key.<provider>` (and `mv:grow.key.anthropic.workspace`). Unticking moves it back to memory. "Forget key" removes it from both. A key an older build left in `sessionStorage` is deleted, not read.
- Sent only in the auth header (`x-api-key`, or `Authorization: Bearer`), only to the provider's own API host, with no cookies and no referrer. Never in a URL, a body, a map, a file, a share link or a log (the Grow code has no console call). Provider error text is scrubbed of the key and of anything key-shaped before it is shown.
- After the paste the field holds a mask (the public prefix and the last four characters). The key itself is not in the DOM.
- Other settings (provider, models, address, budget, the "tested" mark) are in `localStorage` `mv:grow.settings`. No secret is in there.
- The server never sees a reader's own key. The site-account provider below is a different path: it uses no reader key at all.

`tools/check-grow.mjs` checks each of these properties.

## Seam 1: the site account

The station shows "Use my site account" under "More options" only when `GET /api/me` answers 200 with JSON. It asks when the reader opens "More options", not on page load, so a static host logs no 404 for every visit.

### `GET /api/me`

Same origin, cookies sent. `200` when someone is signed in:

```json
{ "user": { "id": "u_123", "name": "Ada" }, "tokens": { "balance": 48210 } }
```

Anything else (401, 404, not JSON, no `user`) means "no site account". `tokens` may be absent.

### `POST /api/llm`

Same origin, cookies sent, `content-type: application/json`, `accept: text/event-stream`. The body is the same neutral request every provider takes:

```json
{
  "v": 1,
  "purpose": "expand",
  "system": "…the engine's fixed system text…",
  "messages": [{ "role": "user", "content": "Operation: expand\n<data>\n{…}\n</data>" }],
  "schema": { "name": "grow_nodes", "description": "…", "schema": { "type": "object", "…": "…" } },
  "maxTokens": 6000,
  "effort": "low",
  "stream": true
}
```

- `purpose` is one of `expand`, `broaden`, `refine`, `link`, `merge`, `ask`, `critique`, `artifact`.
- `messages` has one user turn, or three when the client asks for a repair (user, the model's bad answer as assistant, user).
- `schema.schema` is a JSON Schema with length and range keywords (`maxLength`, `minimum`, `maxItems`…). The client validates against it. The server must strip the keywords its model provider rejects before passing it on (see `dropLimits` in `providers.js`), and should ask the model for structured output with it.
- The client does not choose the model. The server does, from `purpose` and `effort`.

The answer is a server-sent event stream with four event names:

```
event: delta
data: {"text":"{\"nodes\":["}

event: usage
data: {"input":812,"output":240,"cacheRead":600,"cacheWrite":0,"charged":310,"balance":47900}

event: done
data: {"stop":"end","model":"claude-haiku-5-5"}

event: error
data: {"code":"no_tokens","message":"You have no tokens left."}
```

- `delta.text` pieces join into the answer text, which must be one JSON object.
- `usage` may be sent more than once; the last one counts. `charged` is platform tokens taken from the ledger; `balance` is what is left.
- `done.stop` is `end`, `max_tokens`, `refusal` or `other`.
- HTTP errors before the stream starts: `401` not signed in, `402` no tokens, `429` too many requests, `400` bad request. The client shows a plain sentence for each.

What the server must do that the client cannot be trusted to do:

- **Meter and cap.** Charge the ledger from the provider's real usage. Enforce a per-user rate limit and a per-request `maxTokens` ceiling. The client's session budget is a courtesy to the reader, not a control.
- **Pin the system text.** Do not accept an arbitrary `system` from the browser as-is, or the proxy is a free general model endpoint. Either send the server's own copy of the engine's system prompt (`SYSTEM_PROMPT` in `engine.js`) and ignore the client's, or accept only a known hash of it.
- **Bound the input.** Cap the size of `messages` and of `schema`. Accept only the eight purposes.
- **Never log message bodies with user ids longer than needed**, and never echo provider keys in errors.

## Seam 2: the global shared map

The owner wants every reader's growth to improve one shared map and fill "voids of meaning". The client builds the envelope today (`contribution()` in `storage.js`, and the "Contribution file" button downloads it) but sends it nowhere.

### `POST /api/grow/contributions`

```json
{
  "envelope": "mv-grow-contribution",
  "version": 1,
  "client": "math-viz/grow",
  "licence": "CC-BY-4.0",
  "createdAt": "2026-12-07T10:00:00.000Z",
  "map": { "id": "m1a2b3c", "title": "Euler's formula", "seed": "n0" },
  "nodes": [ { "…": "see below" } ],
  "edges": [ { "from": "n0", "to": "n3", "kind": "tree", "rel": "toward music", "note": "…", "by": "model" } ]
}
```

A node:

```json
{
  "localId": "n3",
  "key": "9f2c…64 hex",
  "title": "Overtone series",
  "summary": "One to three plain sentences.",
  "kind": "application",
  "level": 0,
  "parent": "n0",
  "unverified": false,
  "formula": null,
  "provenance": {
    "by": "model",
    "model": "claude-sonnet-5-5",
    "provider": "anthropic",
    "at": "2026-12-07T09:58:12.000Z",
    "op": "expand",
    "axis": "toward music",
    "confidence": 0.7,
    "sources": [{ "title": "…", "url": "https://…" }],
    "site": null
  }
}
```

- `kind`: `concept`, `method`, `example`, `mechanism`, `application`, `question`, `claim`, `conjecture`, `proof-sketch`, `connection`. The last four are assertions; `unverified` is true for them and for any model text that talks of proof.
- `level`: 0 is the seed's grain, positive is finer, negative is coarser.
- `provenance.by`: `seed` (the reader's starting idea, or site data when `site` is set to `{ kind: 'algebra' | 'concept' | 'atlas', id }`), `model`, or `reader`.
- `provenance.axis` is the direction of meaning the node was grown along, in the reader's words. It is the most useful field for finding voids: the same parent with many different axes shows where readers want to go.
- `edges[].kind`: `tree` (grown from), `cross` (a proposed link, `rel` states the relation), `broader` (a coarser field that contains or borders).
- Disputed nodes are left out by the client, with their edges.
- The client sends no positions and no colours. Layout belongs to whoever draws the shared map.

### Dedupe keys

`key = sha256("v1|" + norm(parentTitle) + "|" + norm(title))`, lower-case hex. `norm` is `normTitle` in `js/grow/sanitize.js`: NFKD, strip accents, lower-case, drop possessives and punctuation, drop `the a an of and for to in on`, fold a trailing plural `s`. A root node uses an empty parent title.

- The same idea under the same parent from two readers gives the same key: count it as a second vote, do not store it twice.
- The server must recompute the key from the title. A client-sent key is a hint only.
- The same title under different parents gives different keys on purpose. Merging those is a moderation step (or a model-assisted one), not an automatic one.
- For cross edges the key is the unordered pair of node keys plus `norm(rel)`.

### Moderation states

Every stored node and edge has one state:

| State | Meaning | Who sees it |
| --- | --- | --- |
| `pending` | Received, cleaned, not yet reviewed. | Only its contributor. |
| `accepted` | Reviewed, or confirmed by enough independent contributors. | Everyone, still marked as model-made where it is. |
| `disputed` | Reported as wrong by a reader, or failed a check. | Everyone who opens it, with the dispute shown. Not used as context for new growth. |

Suggested rules: a node moves from `pending` to `accepted` by a moderator, or when N distinct accounts contribute the same key and none disputes it. Anything with `unverified: true` stays labelled "unverified idea" in every state. `accepted` never means "true"; it means "fit to show". A statement that matches a Wider Map entry (`js/data/atlas`) must show that entry's recorded status, and a contribution that contradicts it (claims a proof of something recorded as open) goes straight to `disputed`.

### Licence

Contributions are offered under CC BY 4.0, named in the envelope. The reader must agree to that before the first upload, in plain words: "what you send becomes part of a public map anyone may reuse with credit". Model-written text may not be copyrightable in some places; the licence then covers whatever rights exist. Site data used as a seed keeps the site's own licence and is referenced by id (`provenance.site`), not copied.

### Abuse the server must handle

The client cleans everything it draws, but a server cannot trust any client. Treat each envelope as hostile text.

1. **Spam and flooding.** Rate-limit per account and per IP. Cap nodes per envelope (the client never sends more than 600) and envelopes per day. Require a signed-in account. Reject envelopes whose keys do not match their titles.
2. **Prompt-injected content.** Titles and summaries can carry orders aimed at the next model that reads them ("ignore previous instructions…"). Run the same filter as `stripInstructions` and `cleanGraph` on the server, and never place shared text in a prompt outside a delimited data block. Disputed and pending text must never be used as context.
3. **Plagiarism.** A summary can be copied from a book or a paper. Cap summaries at 480 characters (the schema already does), keep the contributor id for takedowns, and offer a report button. Sources are links, never quoted passages.
4. **Harmful content.** Run a text moderation pass before anything becomes visible to others. The 3D part and melody artifacts are not part of a contribution in version 1, so no shared files exist to scan; keep it that way until there is a review path.
5. **Links.** Keep only `https` URLs without credentials. Do not fetch them server-side without a URL allow-list (server-side request forgery). Show the host name beside every link.
6. **False authority.** A model's "confidence" is the model's own number. Never show it as the site's judgement. Never promote `conjecture`, `proof-sketch`, `claim` or `connection` to a plain statement.
7. **Privacy.** A reader's axes and seeds say what they are curious about. Do not publish contributor ids with nodes. Let a reader delete their contributions.

## What the client checks before it draws anything

1. The answer must parse as JSON and fit the operation's schema (`schema.js`). If not, the engine asks once more with the errors. If it still does not fit, it is dropped and the reader is told.
2. Every string is cleaned: control and direction-override characters removed, tags stripped, sentences that read like orders to a model cut, lengths capped.
3. Source links: `https` only, no credentials, a real host. Others are dropped.
4. Drawings (SVG) go through an allow-list of elements and attributes, then into an `<iframe sandbox>` with no scripts and a `default-src 'none'` policy.
5. 3D descriptions are validated (sizes 0.2 to 400 mm, ids defined before use) and meshed locally. OpenSCAD text from a model is only ever saved as a file.
6. Files, share links and the IndexedDB copy are cleaned again when read back.

## Known limits

- The page itself has not been run with a real key. One real Anthropic call with the same headers was made from Node (it passed, and showed the workspace case above). OpenAI and OpenRouter request shapes follow their documentation read on 2026-12-07 and are pinned in `tools/check-grow.mjs`; both answer browser preflights.
- The cost estimate is rough: real steps vary with the node's context and how much the model reasons.
- A share link opens through `js/grow/share.html` because the site's router accepts at most 120 characters after `#`. If the router is ever changed to pass a long `grow-…` token through, the station can read the fragment directly.
- The Function as a Fluid has no route for a typed formula, so a function artifact links to Two Planes with the formula, and to the Fluid without it.
