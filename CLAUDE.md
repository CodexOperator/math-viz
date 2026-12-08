# math-viz: notes for a Claude session

Read `docs/HANDOFF.md` first. It says what each loop added, what is rough, and what is next. This file holds the standing rules that do not change from loop to loop.

## What this is
A static, no-build, ES-module study site for an undergraduate complex-analysis course, plus experimental maps, 3D, fluid and language-model features, and an account service that exists as code only. The complex-analysis core (stations, Problem Bank, Study Guide, Mind-Map) is the owner's exam tool: it must stay correct and polished, and it outranks every experiment.

## Working rules
- **Deploy:** pushing `main` deploys. GitHub Actions stamps a build folder and publishes to `gh-pages` (https://codexoperator.github.io/math-viz/); Cloudflare Pages builds `main` directly (https://complexanalysis.pages.dev). `unified-map` is kept equal to `main`. Run the checks before every push to `main`.
- **Checks** (Node 22.12 or newer; all must pass):
  ```
  node tools/check-math.mjs --rh; git checkout -- dist/
  node tools/check-moments.mjs; node tools/check-morphs.mjs; node tools/check-gpu.mjs; node tools/check-volume.mjs
  node tools/check-map.mjs; node tools/check-atlas.mjs; node tools/check-grow.mjs; node tools/check-platform.mjs
  node tools/check-data.mjs; node tools/check-build.mjs; node tools/check-one.mjs; node js/cosmos/test.mjs
  node tools/check-shell.mjs; node tools/check-tracks.mjs; node tools/check-turn.mjs; node tools/check-flow.mjs; node tools/check-stories.mjs
  ```
  `check-build` checks the module graph and the per-route data plan (`js/data/plan.js`); a new module or station must satisfy it.
- **Commits:** one plain sentence, a blank line, then the co-author line of the model that wrote it.
- **Maths:** never invent course content and never change the course's own text silently. If something looks wrong, list it for the owner. Every new picture or derivation needs a numeric check in its checker.
- **Layout:** three tabs in one thin bar (Map, Tracks, Lab) and one experimental (Turn). A tab page shows only its map until a node or track is open. The contract is the `TABS` comment in `js/data/focus.js`. Do not add page chrome around a tab's map.
- **Maps:** detail opens inside the node (the node grows to fill the map) and is repeated in a block below the map. No cards, panels or sheets over or beside the map; only small controls may sit on it. All maps use the one engine in `js/map/` (`createMap`, `content.js`, `content-view.js`, `controls.js`); do not write a second engine.
- **Safety controls:** `js/cosmos/governor.js` (flash limiter) is never weakened. Respect reduced motion. Never leave Vertigo mode running.
- **Secrets and money:** no real secrets in the repo. The account service stays switched off (`wrangler.example.jsonc`, `_routes.json`) until the owner turns it on following `docs/platform/SETUP.md`. No subscriptions, ever: token cost plus 10% only. No referral pyramids. Legal and tax notes in `docs/business/` and `docs/platform/LEGAL_FLAGS.md` are research, not advice. The owner's own model key is for their personal testing only and is pasted by them, never by a session.
- **Prose:** plain short sentences in UI text, captions, comments and docs.

## Where a session runs
- **Owner's Mac:** the repo sits in iCloud Drive, where recursive search and git are slow or time out. Work in a git worktree under a local temp folder, push from there, then `git merge --ff-only main` in the iCloud checkout. Show every round of web work in the owner's real Chrome (Claude in Chrome), rough stages included.
- **Cloud environment:** clone is fast; none of the iCloud advice applies. There is no owner's Chrome there. Use the Node checkers, and if a browser is available, `tools/browser/*.cjs` with Playwright (`NODE_PATH` pointing at an install) against `python3 -m http.server 8123 --directory .`. Say plainly in the report what was looked at in a browser and what was only checked by numbers; the owner will look on the live site.
- **Parallel agents:** give each its own worktree and its own files; two writers never touch the same file. Merge one at a time and run every check after each merge.
