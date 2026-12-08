# Handoff: through loop 8 (written 2026-12-08)

Read this first if you are a new session picking up this work.

## Resume here (state on 2026-12-08)

- **Work branch:** `claude/site-layout-navigation-nv8a1m`, pushed, tree clean, all 18 checks pass. It is 40-odd commits ahead of `main`. `main` and both live sites still show loop 7. Nothing is in flight; every builder branch (`round/*`, local only) is merged.
- **Preview for the owner:** https://codexoperator.github.io/math-viz/preview/ is a stamped copy of the work branch in `preview/` on `gh-pages`. A cloud session cannot reach `github.io`, so it was never confirmed live from a session. The next deploy from `main` removes the folder. To refresh it: `git archive HEAD` into a folder, delete what the deploy workflow leaves out, `node tools/stamp-build.mjs <folder> --id <sha> --keep 4`, copy it to `preview/` on `gh-pages`, push.
- **Waiting on the owner:** a look at the preview, then the word to put the branch on `main` (fast-forward `main`, push, keep `unified-map` equal). Do not push `main` before that.
- **What the owner asked for in this round, in their words, and where it went:**
  1. "the node view [should] be the whole page and have no other elements outside the initial graph node view until you start opening up nodes or picking a study track"; "2-3 primary views". Done: tabs and bare stations (Loop 8 below).
  2. The final prep "bounces around". Their choice of orders: Test 1 first, Test 2 first, not ticked yet, and "a combined mode that does both at once side by side". Done: the final track.
  3. An experimental slider where each stop "rotates the same set of nodes", with "a layer-0 raw fully manual embedding". Done as a first draft: Turn. The `HAND` table is theirs to edit.
  4. Polya: "not obvious how the polya field ties into the integral"; colour the contour by the result; show it "via sound or haptics ... or visual flashes". Done: the verdict. They named red twice; red is used only for "not defined".
  5. The videos have "horrible white noise"; make them "silent animations with text" with optional voiceover. Done: stories. No voice service is available to a session; "Read aloud" uses the browser's voice.
  6. Algebra animations "skip too many steps ... animate 2-3 actual steps per step"; the u-sub should first show the part alone, wrap it into u, show that the rest is now wrong, then fix it. Done: beats.
  7. They are low on Fable credits: use Opus subagents for big work.
- **Next, in order of value** (details in the Loop 8 "Rough" list):
  1. Whatever the owner reports from the preview.
  2. Open nodes are too small on a phone: lift the 1.35 to 1 cap in `bubbleRoom` (`js/map/engine.js`) for tall frames, then recheck Map, Tracks, Lab and Turn. The final's Start control should be visible without scrolling the bubble.
  3. Split the frames that still hold more than one act, and review the `fresh` beats by eye (lists in the Loop 8 beats line and below).
  4. Swap the local text sliders in Tracks and Turn for `textSlider` in `js/map/controls.js`.
  5. Thin out the fluid picture on a phone. Put the side-by-side partner in the address.
  6. Reduced motion on every engine map (the Tracks fix is `transition-property: none` on the faces).
  7. Wrap the five GSAP films in `films/` in the story player. Keyboard control for story drag handles.
  8. The loop 7 list under "Next (state on 2026-12-07...)" still stands, except One Map items 1, 4 and 7, which are done, and item 2, done as "tap a neighbour to play its step".
- **Beats still loose** (from the builder; none is wrong, each does more than its label says): ftc-ends step 5 values line (squares b and sets e^0 = 1 together); ratio-exp, ratio-nzn, ratio-zn-over-n step 4; geo-sum 4; exp-derivative 2; cr-two-directions 2 and 3; telescope 2. `fresh` frames to review: log-compute 4 and 5, nth-roots 4 and 6, roots-unity 4 and 6, quotient-modsq 5, solve-exp 6, euler-series 4 and 5. Sixteen morphs still have no values track.
- **How this round was run:** a contract commit first (`TABS` in `js/data/focus.js`, placeholder stations), then seven builders in parallel worktrees (Agent tool, `isolation: worktree`), each with its own file list, a port of its own for `python3 -m http.server`, and Playwright screenshots it had to read. Merged one at a time with `--no-ff`, every check after each merge. Three ran on Fable, four on Opus. Lessons: tell each builder to `git fetch origin <work branch> && git checkout -B round/<name> FETCH_HEAD`; give each its own scratch subfolder (they overwrote each other's scripts in the shared scratchpad); `rsync` is not installed in the cloud container (use `git archive | tar -x`); the builders' worktrees live in `.claude/worktrees/`, which is excluded in `.git/info/exclude` and must not be committed.

## Where things stand

- **Loops 1 to 7 are on `main` and live. Loop 8 is on its work branch (see Resume here).** Older work branch: `unified-map`. Pushing to `main` runs `.github/workflows/deploy.yml` (GitHub Pages).
- **Remote branches were pruned on 2026-12-07.** Only `main`, `gh-pages` and `unified-map` remain. The old `cursor/*`, `council/*` and `claude/*` branches shared no history with `main`; their 18 distinct tips are kept as tags `archive/<name>` (playground levels, practice engine, book chapters, sign-in, films, the study-site kit, council write-ups).
- **Playwright is not installed on the owner's Mac.** `tools/browser/*.cjs` need `NODE_PATH` pointing at a Playwright install, or check by hand in a browser (`python3 -m http.server 8140`).

## Loop 2 (2026-12-07), on `main`

- **One map engine** (`js/map/engine.js` and friends; contracts at the top of each file): children packed in hexagonal rings inside their parent, lines end on the border of the coarsest drawn unit, parallel lines bundle with a count and fan out, fine lines go behind nodes. The Algebra Map and the Wider Map run on it; the mind map has a "Circles" view on it (Graph and List are still the old renderer). Panel links fly between the three maps (`js/map/through.js`); they are not yet one world space. A "Graph" lens on the Algebra Map (degrees, bridges, Euler trail). Check: `node tools/check-map.mjs` (184).
- **Inside the Map** (`js/stations/cosmos.js`, `js/cosmos/*`, route `cosmos`): all three maps as one 3D space, continuous zoom, view angles, and Vertigo mode behind a confirmation sheet. Its flash governor (`js/cosmos/governor.js`) is a safety control: keep the limits. Check: `node js/cosmos/test.mjs` (637).
- **Grow a Map** (`js/stations/grow.js`, `js/grow/*`, route `grow`): a language model grows a map along the reader's own axes; own key in the browser, or sample answers with no key; artifacts (note, diagram, function, melody, 3D part as STL and OpenSCAD). No real provider has been called yet. Server seam and the shared-graph contract: `docs/platform/grow.md`. Check: `node tools/check-grow.mjs` (264).
- **Account service, code only** (`functions/**`, `migrations/`, `js/account/*`, `docs/platform/`): sign-in, credit ledger, Stripe one-time purchases, gifts, a one-level bounty, a metered model proxy. Not deployed; the account button stays hidden until `/api/me` answers. The owner's steps: `docs/platform/SETUP.md`; `LEGAL_FLAGS.md` goes to a lawyer first. Check: `node tools/check-platform.mjs` (260). The GitHub Pages copy leaves `functions/`, `migrations/`, `tests/` out.
- **Audit** (`docs/architecture/`, `tools/audit/`): 39 state machines drawn, error sweep, eight fixes. Its open findings for other files are listed in `docs/architecture/README.md` (it read `algebra.js` before the engine rewrite, so recheck those).
- **Business research** (`docs/business/`): growth and monetization, launch playbook, compute and pricing with a first price sheet, bring-your-own compute and a dated security advisory list (recheck before relying on it).
- **Owner rule:** show every round in the owner's Chrome (Claude in Chrome), rough stages included; no separate headless browser. Module files are cached by the browser: after a merge, reload with the cache bypassed, and note that returning visitors can get mixed old and new modules for about ten minutes after a deploy (versioned module URLs would fix it).

## Loop 3 (2026-12-07), on `main`

- **The working copy moved** to the owner's iCloud Drive, `app-dev/math-viz/math-viz`. Work on it from one machine only and push `unified-map` after every merge: iCloud can damage a repository that two devices touch. GitHub is the source of truth.
- **One folder per deploy.** The workflow runs `tools/check-build.mjs`, then `tools/stamp-build.mjs` copies `js/`, `css/`, `vendor/` and `media/manifest.js` into `b/<commit>/` and points `index.html` there, keeping the last four builds. A page can only load modules from its own build. `window.__mvRecover` (inline in `index.html`) reloads once past the cache if a module fails to load. The repo itself stays unstamped and runs from a plain static server. Cloudflare serving `main` from Git gets no stamp unless its build command runs the stamp.
- **Data loads per route** (`js/data/plan.js`, `js/data/refs.js`, `js/data/index.js`): five groups fetched on demand in the browser, everything at import under Node (needs Node 22.12 or newer). Checks: `node tools/check-data.mjs` (4,382), `node tools/check-build.mjs` (1,417). `js/data/guide.js` still pulls Test 1 data into the Test 2 home; splitting it is the next saving.
- **Loose toggle** on every engine map (`js/map/loose.js`): packed circles are released as soft bodies and settle in about 0.7 s; packed again eases back. The parent does not grow, so the loose group is drawn about 11% smaller; no squash and stretch; hidden in the Mandelbrot arrangement. The owner has not yet judged the feel by eye. Check: `node tools/check-map.mjs` (203).
- **Mind map** opens as Circles on wide screens (Graph is still the old renderer). Fly-through dark gap is about 0.3 s. The full Wider Map still misses 60 fps (about 900 SVG paths to paint).
- **Audit fixes** in flow, Two Planes, sound, the Lab: star map restarts, a pinch keeps a closed loop, no frames at rest, sound cues no longer pile up. Verified in Chrome where possible; AR sessions, a lost GPU, reduced motion and real touch were not. `docs/architecture/*` still lists them as open.
- **Course-core pass**: all 241 bank problems reworked independently, no wrong answer; one wrong sign fixed in the clockwise 1/z picture (`js/viz/loop.js`), six imprecise statements tightened, typesetting slips fixed, printable guides rebuilt. Left open: literal `u_x`, `v_y` in three Test 1 aha lines (fix belongs in `prose()` in `js/core/katex.js`), the loose "singular point" definition (`js/data/concepts.js`), book citation numbers unverified (`resources/` is not in the repo).
- **Grow a Map key strip** (`js/grow/keystrip.js`): paste a key, provider read from its shape, a 5-token test call, plain-word failures, key in memory unless "Remember on this device". The site's own Anthropic request code was run against the real API from Node (all four models, both structured modes). No real key has been pasted in a browser; OpenAI and OpenRouter were never called. Check: `node tools/check-grow.mjs` (330).
- **Account service launch rules**, still code only (`functions/**`, `docs/platform/`): Google and GitHub sign-in only; cost x 1.10 with the card fee on top, packs $10 / $20 / $50; Bedrock as the model upstream and no server code that reads an Anthropic key; "Spread the knowledge" (sending cleared credits with caps, and trial invites); a $10 bounty after $100 of cleared purchases; an 18+ screen on everything paid. Owner's checklist and the Doppler secret list: `docs/platform/SETUP.md`. Leaks and limits: `docs/platform/ECONOMICS.md`, `SPREAD.md`. Never run on Cloudflare, Stripe, Google, GitHub or Bedrock. Check: `node tools/check-platform.mjs` (399).
- **Launch research**: `docs/business/launch-decisions.md` (pricing, credits and gifting law, children, entity and privacy, Stripe), with the list for a lawyer and an accountant. Several statutes were read through summaries only.
- **Owner decisions on record**: no subscriptions ever; no pyramid shapes; the owner's own Anthropic key never serves other users; gifting on at launch; show every round in the owner's Chrome.

## Loop 4 (2026-12-07), on `main`

- **Cloudflare deploys again.** Cloudflare Pages reads `wrangler.jsonc` and `functions/` on every push and failed the whole deploy on the placeholder D1 id, so pages.dev was stuck on an October upload. The config is now `wrangler.example.jsonc` and `_routes.json` routes nothing to the functions. Switching the account service on: top of `docs/platform/SETUP.md`. Cloudflare serves `main` unstamped (no `b/<commit>/` folders) unless its build command runs `tools/stamp-build.mjs`.
- **A picked node opens inside itself** on every engine map (`map.expand(N)` in `js/map/engine.js`): it grows into a bubble holding its content (statement, steps, players, hop arrows), neighbours hug the rim by relevance, the rest go small. Escape, a tap outside, breadcrumbs and arrows navigate. No pop-up cards or side panels remain; a plain copy of the details sits below the map. Owner rule: nothing over or beside the map except the node itself and small controls.
- **One content model** (`js/map/content.js`, renderer `js/map/content-view.js`): what a node shows at each depth. The mind map's Circles and Inside the Map (`js/cosmos/*`) do not use it yet; the map agent's notes on adopting it are in the loop-4 commit messages.
- **Loose** is now a burst: circles repel and spread across the visible frame (no shrinking), settle in about 1.5 s. **3D is a turntable**: sideways spins about the map's own normal, up and down tilts, Level or double-click faces it on. 3D is hidden in the Mandelbrot arrangement. Values travel in along lines as small tokens when a node opens.
- **Still slow:** the Parts level in 3D and in Loose (16 to 23 fps): about 510 SVG circles, 193 HTML faces, 100 lines. The fix is drawing circles and lines on a canvas.
- **Parity gaps:** no Tour on the Wider Map; no Graph lens or Tour on the mind map's Circles. The single slider that morphs between maps is not built; the engine treats maps as node sets so it can be.
- **Two Planes hosts the fluid** (`js/volume/fluid.js`, shared `js/field/{loop,drift,icons}.js`): a Fluid chip paints the z-plane, "Draw a path" brings the contour builder and the running integral, one pulse with two modes that always starts clean. Routes `volume-<fn>-draw` and a trailing `-fluid`. Integral readouts match the fluid page on six test contours. The fluid page stays until Two Planes has its GPU particles, Flow and Newton fields, zeta, the f'(z) pulse and keyboard drawing. The Lab tank is not joined (its pulse now starts from flat water).

## Loop 5 (2026-12-07), on `main`

- **One-canvas map.** `js/map/paint.js` and `js/map/raster.js` draw circles, hulls, lines, counts, names and node faces on one Canvas 2D surface; the engine does its own hit-testing (`hitAt`). The SVG path is gone (last commit with it: `ad18d0d`). Still real elements: the open bubble's content, lit-line labels, travelling tokens, and one unseen button per face for focus and screen readers.
- **Speed.** Algebra Map holds about 16.7 ms a frame for drag, zoom, spin, Loose and opening a node at every level (Parts in 3D was 55 to 83 ms). Content is built on hover, pointer-down and focus, so the blow-up starts at once. Zero frames at rest.
- **Loose is a hive.** Bubbles stay where they are, breathe slightly apart inside their family (travel at most 35% of a diameter), and spread evenly only round an opened node. No solver; it is analytic.
- **Not done:** no WebGL painter (not needed so far; the painter takes plain numbers, so one can be swapped in), big faces are redrawn as vector text while zooming (occasional 33 ms frame on wide frames and on the Wider Map in 3D), a first tap with no hover still builds content on the click, context-loss recovery is untested, reduced motion only checked in Node.

## Loop 6 (2026-12-07), on `main`

- **Entropy dial** beside Loose (`looseButton` in `js/map/controls.js` returns `{ el, dial }`; `map.setEntropy(0..1)`; `mix`/`mixPlan` in `js/map/loose.js`). The groups two levels down leave their families and head for one golden-angle sunflower over the whole map; family outlines and name tags fade. Remembered per map in `mv:map-entropy`.
- **One Map** (`#<focus>/one`, `js/stations/one.js`, `js/one/items.js`, `tools/check-one.mjs`). 447 items (100 concepts, 16 tricks, 18 procedures, 16 proof formats, 241 problems, 56 forms) and 2,042 relations, one id each. Four layers (Ideas, Moves, Forms, Practice), a Flat/Layered switch, five projections (topic, kind, source, form, what it uses); `map.reproject()` flies the same nodes to their new places. Layers stack as planes in 3D. 275 walk-throughs (1,065 steps) step through the map with the step's morph and moment players. Deep link: `one-<proj>[~<layers>][.<item>[.<step>]]`.
- **Rough:** an open item shows no lit lines outside a walk-through; a step's bubble has two sets of next/back controls; 811 of 1,065 steps have no animation of their own (501 borrow the idea's); forms carry no focus tag, so all 56 show under Test 1; no Tour or Graph lens on the One Map; only checked at a 466 px wide frame; reduced motion, touch and screen reader not exercised; the RH tables are not on it.

## Loop 7 (2026-12-07), on `main`

- **Step pictures.** Eight new scenes (`js/motion/scenes/steps-*.js`: `path-int`, `curve-image`, `seq-terms`, `ratio-test`, `approach`, `ml-area`, `disc-points`, `two-cuts`), each drawn from the step's own numbers; problem-step moments 53 to 523. `check-moments` ends with 180 numeric checks of what the pictures claim. Why each picture: `docs/research/step-pictures.md`.
- **Step algebra.** Sixty new morphs (`js/morph/lib/contour.js`, `sequences.js`, `elementary.js`, `proofs.js`), linked in `js/data/morph-links.js`; `check-morphs` 836 checks, and it recomputes 66 final answers. Display rules: `docs/research/step-algebra.md`.
- **Count (check-one):** of 1,065 walk-through steps, 678 now have their own animation (79 algebra, 253 picture, 346 both); 387 have neither, 163 of those text only. Before the loop: 254 and 811.
- **Not done:** about 400 pictures and 54 morphs were checked by numbers only, never looked at; captions for Test 2 practice and Test 1 homework/practice were written from statements and step titles; a link cannot carry a preset, so a step opens the symbolic derivation and the student presses "Plug in values"; no pictures of region images; CIF proof chain and `pr-reverse-path` have no morph; in a dev server `__mvRecover(true)` may not refresh module files (refetch with `cache: 'reload'`).
- **Working copy:** searching or running git inside the iCloud folder often times out. Work in a worktree under a local temp folder and fast-forward the iCloud checkout afterwards.

## Loop 8, the layout round (2026-12-08), on branch `claude/site-layout-navigation-nv8a1m`

Not on `main` yet: the owner looks first. The owner's brief: the site felt spread out; the map should be the whole page; two or three primary views that everything unfolds from.

- **Three tabs in one thin bar** (46 px, every page): Map (`one`), Tracks (`tracks`), Lab (`explore`), plus Turn (`turn`) when "Experimental views" is on in the picture-and-sound popover. The contract is the `TABS` comment in `js/data/focus.js`. An empty address lands on the Map tab. The old homes stay at `#<focus>/home`.
- **Bare stations** (registry `bare: true`): the shell sets `html[data-bare]` and `--bare-h`, hides the menu, footer and colour key. The station draws only its map until a node or track is open. The permanent desktop sidebar is gone; old pages keep a Places drawer from 35rem up, and phones have no hamburger. Check: `node tools/check-shell.mjs` (1,018).
- **Map tab** (`js/stations/one.js`): no title or chips. Two text sliders on the map, Sort (topic, kind, source, form, what it uses, place) and Show (All, Ideas, Moves, Forms, Practice, Flat), a search button, a folded dock. `textSlider` in `js/map/controls.js` is the shared control. "By place" is new (29 places). Forms now take a focus from the ideas and places they name. An open item lists where it lives elsewhere. One pair of step buttons.
- **Tracks tab** (`js/stations/tracks.js`, `js/one/tracks.js`): 66 tracks and 751 stops in the whole-class focus, all derived from existing rows. The final is one run of 75 stops with four orders: Test 1 first, Test 2 first, Not ticked yet, Side by side. `pairsFor` pairs a Test 2 problem with a Test 1 idea, bridge, same-idea problem or its own first step. Check: `node tools/check-tracks.mjs` (55).
- **Lab tab** (`js/stations/explore.js`, `js/data/lab-tree.js`): every station of the focus as a node; a node opens with its summary and one Open link.
- **Turn, experimental** (`js/stations/turn.js`, `js/turn/*`): six axes (Algebra, Geometry, Motion, Limit, Structure, Proof). 53 large concepts have hand-written mixes in the `HAND` table of `js/turn/embedding.js`: a first draft for the owner to edit. Each slider stop is a side; moving between sides is a rigid rotation. Five optional hooks were added to `js/map/engine.js`. Notes: `docs/research/turn-embedding.md`. Check: `node tools/check-turn.mjs` (77).
- **Polya verdict** (`js/field/verdict.js`, `js/field/loop.js`, `js/stations/flow.js`): a closed loop is green (comes home), white (does not), or red hatch (runs through a singular point), each with a mark. A blue band shows the push along the path and a pink band the flow across; two bars hold the running total. Polya is the default field; the bars go grey on Flow and Newton. A Listen button (off by default) adds pitch, pan, a chord and haptic ticks. Two Planes shares it. Check: `node tools/check-flow.mjs` (444).
- **Stories replace the videos** (`js/motion/story.js`, `js/core/media.js`): the five narrated MP4s are gone. Each is a silent chaptered animation with the words on screen, draggable parts, and an optional "Read aloud" (the browser's own voice). 37 chapters. Recorded audio can be dropped in through `STORY_AUDIO` in `media/manifest.js`. The scripts are in `media/narration/`. Check: `node tools/check-stories.mjs` (2,421). The five GSAP films in `films/` still use their own player.
- **Algebra beats** (`js/morph/*`): a step is now a short run of beats, one algebraic act each. The focus lights and the rest dims before a move; parts left stale by a substitution are underlined until fixed; next and back step by beat; a speed control. Step numbers did not change, so every link still resolves. 108 steps were split; 584 moves, none changing more than one region by the audit (`node tools/audit-morphs.mjs`). `check-morphs` is now 2,237 checks and the 66 answers are unchanged. Rules: `docs/research/step-algebra.md` section 2a. Still one frame with more than one act: geo-sum 4, the ratio template step 4 (three morphs), exp-derivative 2, cr-two-directions 2 and 3, telescope 2. 112 beats are marked `fresh` (a new line) and the audit does not count regions on those. About 16 morphs were watched beat by beat; the rest were checked by numbers. Some lines shrink to 0.44 to 0.59 scale on a phone.
- **Preview:** a stamped copy of this branch sits in `preview/` on `gh-pages` (https://codexoperator.github.io/math-viz/preview/). The next deploy from `main` removes it.
- **Looked at:** each builder read headless Chromium screenshots at 390 and 1440 px. The merged branch was looked at on the four tabs, the final track, the fluid page and one old page at both widths, and `tools/browser/smoke.cjs` gave 0 errors. Not tried: real phones, Safari, Firefox, sound, speech, haptics, a screen reader.
- **Rough:**
  - An open node on a phone is about 300 by 400 px (`bubbleRoom` in `js/map/engine.js` caps the shape at 1.35 to 1), so long content scrolls inside it. On Tracks the Start control can be below the fold of the bubble.
  - Tracks and Turn each have a local text slider; swap them for the shared one.
  - The fluid picture is crowded on a phone: legend, walk box and fading labels can cover a loop.
  - Turn on a phone: crowded labels; "Geometry" is cut short on the slider; small items bunch in the middle.
  - Reduced motion makes engine maps measure faces mid-transition (`css/theme.css`); fixed for Tracks only.
  - With the Turn tab on, the tab row scrolls sideways at 360 px. Place labels in the whole-class Lab are tiny at laptop width.
  - The side-by-side partner is not in the address.
  - Story drag handles have no keyboard control.
  - `css/account.css` still has phone rules for the old two-row header. `watchCompactHeader` in `js/core/anchor.js` is unused. `docs/architecture/performance.md` and comments in `css/media.css` still mention the MP4s.
- **For the owner (course content, not changed):**
  - Test 1 review problem rows carry `concepts: []`, so they pair with Test 2 problems only through bridges and places.
  - Narration lines kept as they were: motion-time cue 4 ("circles stay circles and rays stay rays" under z^2 holds only for circles centred at 0); shadows-4d cue 4 (after the quarter turn the colour is -u, not u); staircase cue 9 (does not say which end of 0 to 360 is included); staircase cue 5 (does not say which way the cut is crossed).

## Next (state on 2026-12-07; ready to continue in a cloud session)

Everything is on GitHub: `main` and `unified-map` are the same commit, both live sites serve it, all 13 checks pass, no work is in flight and no agent branch holds anything unmerged. Standing rules for a session are in `CLAUDE.md` at the repo root. A cloud session should start from `main`.

**Waiting on the owner**
- Fill the Doppler project `math-viz` (names in `docs/platform/SETUP.md`), then the first real run of the account service: Cloudflare deploy with Stripe in test mode and one live Bedrock call. An hour with a payments lawyer before gifting takes real money.
- Paste a workspace-scoped, spend-limited key into Grow a Map to try real answers.

**One Map (`#all/one`), in order of value**
1. Look at it at laptop width. Everything so far was seen in a 470 px wide frame.
2. Lit lines for an ordinary open item (today they light only during a walk-through), so tapping any line plays its step.
3. Let a step's link carry a preset, so a step opens with that problem's numbers already plugged in (`js/data/morph-links.js`, `js/one/items.js`).
4. One set of next/back controls in a step bubble, not two.
5. Watch the pictures and derivations that were only checked by numbers (about 400 pictures, 54 derivations); fix any caption that does not match its step's wording, first in Test 2 practice and Test 1 homework/practice.
6. Fill the steps that still have nothing: region images (rectangle, half-plane, root branches on sectors), the Cauchy integral formula proof chain, `pr-reverse-path`, Test 1 homework.
7. Give forms a focus tag (all 56 show under Test 1); tidy group names in 3D; the one hitch on entering 3D.
8. Tour and Graph lens on the One Map; reduced motion, touch and screen reader passes.

**Maps in general**
- Entropy dial: frame times were never measured; check at Parts level and on the Wider Map.
- Cache big faces as bitmaps while zooming (occasional 33 ms frames on wide frames and the Wider Map in 3D).
- Tour on the Wider Map; lens and Tour on Circles; Circles and Inside the Map onto `js/map/content.js`.
- The one slider: Algebra Map, Wider Map, Riemann material and the One Map as slots of one control that morphs one picture (`map.reproject` is the piece to build on).

**Fluid and volume**
- Finish the fluid join (GPU floor, the extra fields, zeta), then make the fluid page a shell over Two Planes; join the tank. Phone-width overlaps in the Two Planes draw tools.

**Housekeeping**
- Split `js/data/guide.js`; `prose()` subscripts (literal `u_x`, `v_y` in three Test 1 lines); mark the fixed audit findings in `docs/architecture/`.
- Real hardware checks: Safari, Firefox, phones, sound by ear.
- Saved settings an agent cleared on the owner's browser (`mv:map-loose`, `mv:algebra-places`) were not restored.

## What the unified-map round added

- **Algebra Map** (`js/stations/algebra.js`, `js/map/*`, `js/mindmap/viewport.js`): lines end exactly on node borders; forms and family labels drag (saved, Tidy resets); a Detail slider with Auto (Families, Forms, Round, Parts, Steps); parts and steps open flash cards with the moving algebra and a moment, arrows hop card to card, with a breadcrumb; a Mandelbrot arrangement with local detail levels; a 3D projection and tours. Check: `node tools/check-map.mjs` (109).
- **The Function as a Fluid** (`js/stations/flow.js`, `js/field/*`): contour builder (line, bend, arc, circle, snapping shut), the integral as a walk with residues and Polya circulation and flux, a pulse tool, controls inside the picture. `js/field/contour.js` is reusable; its contract is at the top of the file. Check: `tools/browser/flow.cjs`.
- **Two Planes, One Volume** (`js/stations/volume.js`, `js/volume/*`): Disk, Annulus and Patch inputs, derivative discs in the volume, Pulse and Repeat, projections Orbit, Side, Front, Top, Flat, handles and popovers in the picture. Check: `node tools/check-volume.mjs` (179).
- **Sound** (`js/core/sound.js`, `js/core/probe.js`, `js/core/settings-menu.js`): `stereoVoice` (true binaural or speaker beat), probes that turn f and f' into pitch, pan, beat, colour, brightness and a haptic hook, a Beat row with a "Best with headphones" bubble.
- **The Experimental Lab** (`js/stations/xlab.js`, `js/xlab/*`, route `xlab-<id>`): Fluid tank, Stereo sound, Touch feedback, Star map walk. Each loads only when opened. `js/xlab/haptics.js` exports `hapticTick` and `hapticPulse`.
- **The Wider Map** (`js/stations/frontier.js`, `js/data/atlas/*`, route `frontier-<field>`): 504 statements in 17 fields with a status and sources each. Check: `node tools/check-atlas.mjs`. Statuses were checked on the web on 2026-12-06 and will go stale; `docs/research/frontier-sources.md` lists the judgement calls (chiefly the Riemann hypothesis as machine-checked but not refereed).
- **Research notes:** `docs/research/multisensory-math.md` (24 design rules with evidence strength) and `docs/research/web-3d-stack.md`.

## What the explore round added (the round before)

The routes below are hash routes: `#<focus>/<place>-<detail>`, where focus is `t1`, `t2`, `all` or `rh`. The new places are in an "Explore" part of every focus menu (`js/data/focus.js`, `EXPLORE`).

- **The motion atlas** (`js/motion/`, `js/data/moments.js`, `js/core/step-extras.js`):
  - 47 scenes, each a pure function of time.
  - 278 moments: every concept (125), trick (24) and procedure step (76), plus 53 problem steps.
  - "See it move" sits under each procedure step, trick card and problem step. It snaps to the moment and loops forward and back with a magnified time ruler.
  - The mind map has three lenses: Ideas, Motion and Algebra (`#t2/mindmap-cif~motion`).
  - Check: `node tools/check-moments.mjs`.
- **The Algebra Map and equation morphs** (`js/morph/`, `js/stations/algebra.js`, `js/data/algebra/`, `js/data/morph-links.js`):
  - 8 colour families, 56 forms and 6 threads.
  - 38 animated derivations with 195 steps; 22 of them have a "Plug in values" track.
  - "Watch the algebra" sits under the steps and tricks that have a link.
  - Routes: `#t2/algebra`, `algebra-<node>`, `algebra-<node>.<morph>`, `algebra-thread.<id>`, `algebra-morph.<id>`.
  - Check: `node tools/check-morphs.mjs`.
- **Two Planes, One Volume** (`js/stations/volume.js`, `js/volume/`): the z-plane below and the w-plane above, with rays from z to f(z), ray curtains, grid flight and a rich-mode light along the rays.
  - Routes: `#t1/volume-<fn>-<path>`, for example `volume-sqrt-circle`.
  - Check: `node tools/check-volume.mjs`.
- **GPU rich mode, sound and the header's "Picture and sound" popover** (`js/gpu/`, `js/core/render-mode.js`, `js/core/sound.js`, `js/core/settings-menu.js`):
  - "The Function as a Fluid" (`#t2/flow`, `#rh/flow-zeta`).
  - In rich mode the Mapping Lab's domain colouring is drawn on the GPU.
  - Testing switches: `?gpu=webgl2` and `?gpu=none`.
  - Check: `node tools/check-gpu.mjs` (add `--browser` for real-GPU readback).
- **The fixes round:**
  - the e^z label overlap
  - scroll memory across reloads (`js/core/scroll-memory.js`)
  - Safari fold triangles, captions and search fields
  - phone tap targets
  - the RH home overflow
  - the regex lookbehind removed from `js/app.js` (it would blank the site on Safari before 16.4)
- **The contracts** the pieces share are documented at the top of each file: `js/core/sound.js`, `js/core/render-mode.js`, `js/data/moments.js`, `js/data/morph-links.js`, `js/morph/index.js` and `js/core/step-extras.js`.

## Checks

```
node tools/check-math.mjs --rh --quiet      # 398/398, RH 43/43
node tools/check-moments.mjs --quiet        # 748 moments, then 180 numeric checks of the step pictures
node tools/check-morphs.mjs --quiet         # 836 checks (98 morphs)
node tools/check-gpu.mjs                    # 21044 checks
node tools/check-volume.mjs                 # 229 of 229
node tools/check-map.mjs; node tools/check-atlas.mjs; node tools/check-grow.mjs --quiet; node tools/check-platform.mjs
node tools/check-data.mjs --quiet; node tools/check-build.mjs --quiet; node tools/check-one.mjs; node js/cosmos/test.mjs
node tools/check-shell.mjs; node tools/check-tracks.mjs; node tools/check-turn.mjs; node tools/check-flow.mjs; node tools/check-stories.mjs
node -e "import('./js/data/index.js').then(m=>console.log(JSON.stringify(m.validate())))"   # no errors
for a in "--focus t1" "--focus t2" "--focus all" "--focus all --with-rh" "--only-rh" "--focus rh"; do node tools/build-guide.mjs $a; done
git checkout -- dist/   # only if a tool rewrote reports you did not mean to change
```

Browser checks are in `tools/browser/`. Serve the repo with `python3 -m http.server 8123 --directory .`, then:

- `node tools/browser/smoke.cjs http://localhost:8123/`: every station; expect 0 errors and 0 failed requests.
- `node tools/browser/integ.cjs <dir>`: the explore pieces working together.
- `node tools/browser/hwlinks.cjs`: every Test 1 homework link opens its card.
- `node tools/browser/card2.cjs <hash> <cardId> <shot>`: reveal a problem card's steps and count its buttons.
- `node tools/browser/top.cjs <dir> <route...>`: phone screenshots and a sideways-overflow check.

Playwright is preinstalled: use `require('playwright')` and do not install browsers. For WebGPU, launch with `chromium.launch({ args: ['--enable-unsafe-webgpu'] })` (SwiftShader). Headless WebGPU cannot present to a visible canvas, so check shaders by reading pixels back.

## Cloudflare (complexanalysis.pages.dev)

- **Today it serves a hand upload from 2026-10-16** (commit `fa0f69f` of an old branch). It does not follow this repo.
- **The user is connecting the Pages project to GitHub.** The settings to give them:
  - production branch: `main`
  - framework preset: None
  - build command: empty (or `exit 0`)
  - build output directory: `/`
- **A hand-uploaded project cannot be switched to Git.** They may need to delete the old project and create a new one with the same name to keep the address.
- **With Git connected, do not add the Cloudflare secrets to GitHub,** or every push deploys twice.
- **To check:** once connected, a push to `main` should change what complexanalysis.pages.dev serves. Since Cloudflare serves `main` as it is, there is no `version.json` there; compare a changed file instead.

## Known gaps (from the builders; do after the steps above)

- **Volume:**
  - In the Side view the labels near the w-plane pile up.
  - The plane-name labels are pinned to a corner.
  - A typed formula is not carried in the URL.
  - Log shows only its principal value.
- **GPU:**
  - WebGPU presenting directly to a canvas is untested.
  - Single-precision zeta is wrong past |Im s| ≈ 100; the page says so.
  - The 4D graph and the RH zeta charts are not upgraded by rich mode.
  - Nobody has listened to the sound.
- **Motion:**
  - The five films in `films/` are not wrapped as scenes.
  - A few poster frames are sparse.
  - The lens is not in the route when no concept is selected.
- **Algebra:**
  - 21 of the 76 procedure steps have no morph.
  - 16 morphs have no values track.
  - Thread dashes look solid in the far view.
  - On phones two values lines shrink to about 0.59 scale.
- **Fixes agent leftovers:**
  - The MP4s lack `+faststart` (`ffmpeg -c copy -movflags +faststart`; adds about 40 MB to history, so ask first).
  - The scrollbar rule for `#tricks-threads` belongs in `js/stations/tricks.js:51`.
  - First load of Test 2 fetches about 1 MB of data (`js/data/index.js` loads every dataset); splitting it by focus is the real speed win.
  - "Got it" and "Done" are used inconsistently on cards.
- **Left open by the code review:**
  - Algebra Map edge labels sit at edge midpoints and cover neighbouring nodes when zoomed in.
  - On phones: the morph player's step dots are 24 px wide; the mind map sheet's concept chips, level button and grip are under 44 px.
  - Unconfirmed: trackpad pinch on the flow picture in desktop Safari; a focused moment ruler updating `aria-valuetext` every frame.
  - `js/mindmap/panel.js` `formulaEl` leaves one ResizeObserver and one font listener after the mind map unmounts (it does not grow).
  - Essential singularities (`exp(1/z)`) are marked as poles in Two Planes.
  - lec-geo-proof step 3 links geo-sum with the same off-by-one S_n as steps 1 and 2, without the caption.
  - In a calculator formula a number cannot be the right factor (`z 2`): write `2z`.
- **Reduced motion:** `css/theme.css` sets `transition-duration: 0.01ms !important`, so code that sets a style and measures it in the same tick reads a stale value.

## How the round was run (if you use agents again)

- **The user likes large rounds done by parallel Fable agents** (Agent tool, `model: fable`, `isolation: worktree`), each owning separate files, with shared contracts committed first.
- **Agent worktrees are cut from `main`, not from the work branch.** Tell each agent to run `git checkout -B <name> claude/admiring-darwin-vtfkeg`, or to fast-forward, before starting.
- **Commits:**
  - Agent commits: one plain sentence, then a blank line and the `Claude-Session:` line, with no model names.
  - Merges onto the work branch: `git merge --no-ff`.
- **The site's writing style:** short, plain sentences that say what to look at; both themes; phone first; reduced motion respected.
