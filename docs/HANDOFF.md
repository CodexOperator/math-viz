# Handoff: the explore round (written 2026-12-06)

Read this first if you are a new session picking up this work. Delete this file once its last step is done.

## Where things stand

- **The explore round is on `main` and live** (pushed 2026-12-07). The maths review is applied and the code review is done: its fixes are merged. Pushing to `main` runs `.github/workflows/deploy.yml`, which copies the site to `gh-pages` (GitHub Pages).
- **What is left:** Cloudflare (below), then the known gaps at the end, including the ones the review left open.

## What the explore round added (all on the work branch)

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
