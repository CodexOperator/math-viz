# Handoff: the unified-map round (written 2026-12-07)

Read this first if you are a new session picking up this work.

## Where things stand

- **The first unified-map round is on `main` and live.** Work branch: `unified-map`. Pushing to `main` runs `.github/workflows/deploy.yml` (GitHub Pages).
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

## Next

- Lazy per-focus data (about 1 MB on nearly every route): plan in `docs/architecture/performance.md` section 3.
- Versioned module URLs, as above.
- Mind map default view onto the engine; one world space for the three maps; graph lens on the other maps; 60 fps on the full Wider Map (now 38 to 46 on large moves).
- Owner findings from the audit: star map cannot start twice (`js/xlab/ar.js`), a pinch wipes a closed loop in the flow's Draw tool, Two Planes draws while idle, sound cues pile up while the audio context sleeps.
- Join flow and Two Planes; probes and haptics outside the Lab; real hardware checks (sound by ear, phones, Safari).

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
node tools/check-moments.mjs --quiet        # 278 moments, 0 errors
node tools/check-morphs.mjs --quiet         # 480 checks
node tools/check-gpu.mjs                    # 21044 checks
node tools/check-volume.mjs                 # 88 of 88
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
