# Resource use and code size

Measured first, then changed. Numbers are from 2026-12-07, branch `unified-map` at `e2b6901` unless a line says "after". Every number names the tool that produced it, so it can be measured again.

**The short answer.**

- The site is cheap once loaded: 55 of the 57 places ask for no animation frames at all when nothing moves (all but Two Planes and the flow station), and nothing leaks.
- The first visit is the cost: 62 to 70 requests and about 1.9 MB (about 600 KB after gzip) for almost every route, because `js/core/rich.js` imports `js/data/index.js`, which imports every dataset. Half of that is data most routes never show.
- Four safe changes were made here (below). The big one, loading data by focus, is designed and measured but not done, because it changes what `get()` returns in files this audit could not edit or test.

## 1. What was measured

### 1.1 First load, per focus

`tools/audit/firstload.cjs` (Playwright shim, cold cache, median of three). gzip sizes are worked out from the files, because the local test server does not compress and GitHub Pages and Cloudflare do.

| Route | Requests | As served | After gzip | Of which data (`js/data/**`) | Import depth | Ready, local | Ready on emulated fast 4G* |
|---|---|---|---|---|---|---|---|
| `#t1/home` | 37 | 942 KB | 317 KB | 5 files, 95 KB (31 KB gzip) | 4 | 91 ms | 5.3 s |
| `#t2/home` | 68 | 1,879 KB | 596 KB | 31 files, 1,028 KB (301 KB gzip) | 7 | 113 ms | 9.1 s |
| `#all/home` | 67 | 1,875 KB | 591 KB | 31 files, 1,028 KB (301 KB gzip) | 6 | 79 ms | 9.1 s |
| `#rh/home` | 70 | 1,920 KB | 608 KB | 31 files, 1,028 KB (301 KB gzip) | 7 | 106 ms | 9.3 s |
| `#t1/roots` | 65 | 1,890 KB | 591 KB | 31 files, 1,028 KB | 6 | 85 ms | not run |
| `#t2/flow` | 68 | 1,792 KB | 564 KB | 29 files, 959 KB | 7 | 138 ms | not run |
| `#t2/bank` | 62 | 1,671 KB | 527 KB | 31 files, 1,028 KB | 6 | 76 ms | not run |

\* 150 ms round trip, 1.6 Mbit/s. The emulation moved the uncompressed bytes, so a real host with gzip would be roughly three times faster on the byte part (about 3 to 4 s). The round trips stay: "import depth 7" means the browser learns about the last module only after seven request-and-parse steps, about 1 s at 150 ms each. `index.html` preloads 17 modules, which covers the router but not the station or the data.

What the 1,028 KB of data is (`node tools/audit/deps.mjs --closure js/data/index.js`):

| Group | Files | As served | gzip | Needed by |
|---|---|---|---|---|
| Course core: concepts, T2 places, tricks, procedures, proofs, guide, topics, index | 9 | 261 KB | 82 KB | t2, all, rh |
| Test 2 problems | 6 | 243 KB | 66 KB | t2, all, rh |
| Test 1 problems, solutions, homework Ch 1 and Ch 2 | 4 | 246 KB | 67 KB | t1, all; in t2 only through cross-links |
| RH tables | 8 | 192 KB | 63 KB | rh only (`rh/places.js`, 24 KB, is also needed by the registry) |
| Moments, morph links, focus, films, functions, algebra index | 6 | 148 KB | 41 KB | by station |
| Wider Map atlas (already loaded per field) | 19 | 239 KB | 86 KB | frontier only |

Why nearly every route pays: `js/core/rich.js` (imported by 41 modules) imports `resolveRef` from `js/data/index.js`. `#t1/roots` needs no course data to draw, but the homework fold (`js/core/homework.js`, loaded after mount) brings all of it. Only the Test 1 home escapes.

### 1.2 Script time and long tasks

- **Parse and execute on first load:** 9 ms (`#t1/home`) to 19 ms (`#t2/home`) of main-thread script time, 165 ms on `#t2/flow` (the particle field starts). Playwright shim on this Mac (Apple silicon class desktop). No long task during first load on any focus home. A mid-range phone is roughly 4 to 6 times slower; that was not measured.
- **Long tasks while moving between stations** (real Chrome 158, `tools/audit/inpage.js`, a block of main-thread work over 50 ms):

| Run | Long tasks | Total | Worst single block |
|---|---|---|---|
| standard, light | 90 | 7.5 s over 139 routes | 267 ms, `t1/staircase` |
| rich / WebGPU, dark | 30 | 2.4 s | 131 ms, `algebra-morph.geo-sum` |
| rich / WebGL2 | 60 | 5.6 s | 354 ms, `all/guide` |
| `?gpu=none`, dark | 70 | 6.3 s | 434 ms, `all/guide` |

The mounts worth looking at: the Study Guide in the whole-class focus (434 to 844 ms in up to five blocks; it typesets every section), the flow station on ζ (651 ms in nine blocks), the staircase (267 ms), the Mapping Lab (182 to 206 ms).

### 1.3 Memory after visiting 20 stations

Playwright shim with a forced garbage collection (`performance.memory` in real Chrome is too coarse and cannot force a collection; it read 67 MB before and 48 MB after, which only shows that a collection happened in between).

| | JS heap | DOM nodes alive | Event listeners | Modules loaded |
|---|---|---|---|---|
| `#t2/home`, fresh | 5.2 MB | 3,600 | 92 | 68 |
| after 20 stations, back at `#t2/home` | 12.5 MB | 21,887 | 236 | 141 |
| the same, after the guide fix below, 21 s later | 12.5 MB | 3,607 | 92 | 141 |

The 7 MB of heap is module code and the datasets, which stay for the visit by design. The 18,280 extra nodes were all one thing: the Study Guide's kept bodies (fixed, 2.3).

### 1.4 Idle work

`tools/audit/idle.cjs --trace` (Playwright shim): frames asked for per second and main-thread time per second with nothing being touched, with the top of the page on screen and with the page scrolled to its end.

| Route | Top: frames/s, CPU ms/s | Scrolled away: frames/s, CPU ms/s | Who asks | Owner |
|---|---|---|---|---|
| 55 other places (every Test 1 and Test 2 station, the homes, the toolkit, the mind map, the Wider Map, the Algebra Map, the Lab before Start) | 0, 0 to 8 | 0, 0 to 7 | nobody | |
| `volume` (Two Planes) | 84, 798 | 60, 17 | `js/stations/volume.js:636` `setLift` calls `requestRender` every frame through the frame callback at `:1061-1112`; `js/core/three-view.js:1742` keeps the loop alive while any frame callback is registered | volume owner |
| `flow`, `flow-zeta` | 105, 359 | 60, 6 | `js/stations/flow.js:1488` `tick`; the particles are the point of the page while on screen, but the loop keeps asking for frames when the picture is out of sight | flow owner |
| `mindmap-cif~motion` (Motion lens) | 180, 119 | 61, 24 | `js/mindmap/lenses.js:106` `tick` and the moment player's own loop: two loops, and one keeps running off screen | mind map owner |

CPU numbers for `volume` and `flow` are inflated by the shim's software GL; the frame counts are not. Before the slider fix (2.1) every one of the 57 places asked for 2.5 to 3 frames a second for ever.

Two shell watchers do work on every frame while a station rewrites text each frame (seen on `flow`: 44 calls a second each): `js/core/rangefill.js` and `js/core/fitmath.js` both watch the whole page with a `MutationObserver` and run a `querySelectorAll`. Cheap next to the animation itself; listed in section 3.

### 1.5 Images and video

| | Size | Loaded when |
|---|---|---|
| 5 MP4 files in `media/video/` | 6.2, 6.8, 8.1, 10.2 and 11.2 MB (42.5 MB) | only when a Watch fold is opened (`preload="metadata"`, `js/core/media.js:243`) |
| 5 poster JPEGs | 26 to 62 KB (225 KB) | with the fold |
| KaTeX | 275 KB script, 21 KB CSS, 2 to 4 fonts (42 to 52 KB) | every page |
| three.js | 692 KB in `vendor/three` | 3D stations only |
| Icons | 3.6, 3.7 and 13.5 KB | by the browser |

The MP4s lack `+faststart`, so a browser must fetch the end of the file before it can start playing (already in the handoff: `ffmpeg -c copy -movflags +faststart`, adds about 40 MB to git history, ask first). Not rewritten here.

### 1.6 Code: duplicates, dead code, CSS

- **Duplicates** (`node tools/audit/dupes.mjs --near`): 3,863 functions in 145 files. 75 groups are the same text in more than one file, 24.6 KB in all. Almost all of it is the Test 1 stations copying their page furniture from each other: `mk` (10 copies), `injectStyle` (6), `buildLinks`, `buildHeader`, `buildNav`, `stationLinks`, `renderProblemCallout`, `reduced` (5 + 3 + 2), `setHash` (5), `deepFreeze` (4, and `js/data/util.js` already exports it), `texNum`, `polarText`, `angleText`. Station pairs that share the most: `powermap` and `reciprocal`, `principal-root` and `roots`, `curves` and `linear`, `distance` and `sets`, `addresses` and `arithmetic`, `cauchy-riemann` and `mappings`. 176 function names are defined in three or more files with different bodies (`clamp` in 27 files with 5 bodies, `ensureStyle` in 12 with 12).
- **Unreachable files** (`node tools/audit/deps.mjs`): none. `js/gpu/selftest.js` and `js/motion/validate.js` are used only by `tools/`, which is right.
- **Exports nobody imports and the file does not use** (dead code, 32): `hueOf` (domaincolor), `renderBlocks` (homekit), `clearTexCache` (katex), `bounds` (mapping), `evaluate` (parse), `internals` (plane), `reverse` (shapes), `CUE_NAMES` and `soundInfo` (sound), `argSteps` (staircase), `hasStepExtras` (step-extras), `reImSurface` (three-view), `filmById` (films), `topicsForStation`, `idFromRoute`, `topicFromRoute`, `ADDRESS_CODES` (data/problems), `ID_RE` (data/util), `stats` (mindmap/layout), `rampColor` (motion/paint), `pulse`, `cpow`, `walk`, `upTo` (motion/util), `orientWords`, `texAngleDual` (curves), `loopIntegral` (flow), `threadStops` (home), `composeReadout` (linear), `THREAD_WORD` (powers), `sweepTrace` (principal-root), `inRegion` (volume/maths).
- **Exports used only inside their own file** (555): mostly Test 1 stations that export their model functions for unit tests that are no longer in the repo. The word `export` can go; nothing is saved at run time.
- **Import cycles:** none (`deps.mjs --cycles`).
- **CSS** (`node tools/audit/css-unused.mjs`, `tools/audit/css-coverage.cjs`): the four files are 64 KB. Rules that can never match: 0. Dead selectors inside live rules: 2 (`.slider-row .slider-value` at `css/components.css:650`, `.mini-summary` at `:1051`), about 40 bytes. On first view of every route 85 to 96 % of each file's rules match (64 % of `shell.css`); the rest are hover, focus, open, error and print rules. There is nothing to win in the CSS.

## 2. What was changed here

Each is its own commit with the numbers in the message. All eight node checkers pass and the smoke is at 0 errors and 0 failed requests after them.

| # | Change | Measured | Risk | Commit |
|---|---|---|---|---|
| 2.1 | `js/core/rangefill.js`: the slider-fill watcher compares values in its timer and asks for a frame only when a fill is stale | idle frames asked for per second on every place: 3 before, 0 after (`idle.cjs`) | none seen: fills still follow values set by an animation clock | `c91c2c6` |
| 2.2 | `js/core/domaincolor.js`: the rich-mode colour drift rests while its canvas is off screen, and stops when reduced motion is turned on | Mapping Lab, rich, two pictures below the fold: 120 frames/s before, 8 after; on screen the drift is unchanged | low | `2e5085b` |
| 2.3 | `js/stations/guide.js`: the kept section bodies are released 20 s after the reader leaves the guide | DOM nodes alive after 20 stations, back at the Test 2 home: 21,887 for the rest of the visit before; 3,607 after (21 s later). Focus switch on the guide still adopts them (91 ms) | low: a reader who leaves the guide and comes back after 20 s pays the typesetting again, as on a first visit | `fcc48e5` |
| 2.4 | `js/core/settings-menu.js`: ask what the GPU can do when rich mode is on or the popover opens, not on every load | standard-mode load: 1 WebGPU adapter request and 1 WebGL2 context before, 0 and 0 after; 13.6 ms of main thread and 7 ms async in real Chrome | low: the switch waits for the answer when pressed first | `1188734` |

Also fixed as bugs, with a resource side: the Bank's restore no longer leaves its timers and listeners unregistered; a moment player no longer rewrites four ARIA attributes on every frame.

## 3. What is left, ranked

Saving, then risk, then who. "Owner" means a file this audit could not edit.

| # | Change | Saving (measured or bounded) | Risk | Files |
|---|---|---|---|---|
| 1 | **Load data by focus** (design below) | Test 2 first load: up to 414 KB as served, 122 KB gzip and 11 requests fewer (22 %). Test 1 stations: up to 780 KB as served fewer once the homework fold asks only for homework | medium: `get()` and `usesOfConcept()` return less until a focus is loaded; 27 importers to check | `js/data/index.js`, `js/app.js`, then every importer of `data/index.js` |
| 2 | **Preload the station's modules** | import depth 7 down to about 3: roughly 0.6 s on a 150 ms link, on every first visit | low: a stale list only wastes a request | `index.html` (owner), a list generated by `node tools/audit/deps.mjs --closure <module>` |
| 3 | **Two Planes: stop the frame loop when nothing moves** | 84 frames/s and most of a core while the page just sits there | low | `js/stations/volume.js:636, 1061-1112` (owner) |
| 4 | **Flow and the Motion lens: stop asking for frames off screen** | 60 frames/s each while scrolled away | low: an `IntersectionObserver`, as `js/motion/index.js:314` already does | `js/stations/flow.js:1488`, `js/mindmap/lenses.js:106` (owners) |
| 5 | **Sound: suspend the audio context when sound is switched off** | an audio thread for the rest of the visit | low | `js/core/sound.js:191-194` (owner) |
| 6 | **A station kit for the Test 1 pages** | 24.6 KB of source in 75 groups; one place to fix a header or a link row instead of ten | medium: 17 stations touched; do it pair by pair with the smoke after each | new `js/core/station-kit.js` exporting `mk`, `injectStyle`, `stationHeader`, `stationLinks`, `problemCallout`, `reducedMotion`, `setHash`; then `addresses`, `arithmetic`, `branches`, `cauchy-riemann`, `curves`, `derivative`, `distance`, `graph4d`, `linear`, `mappings`, `powermap`, `powers`, `principal-root`, `reciprocal`, `roots`, `sets`, and `bank`, `guide`, `procedures`, `proofs`, `tricks` for `setHash` |
| 7 | **Study Guide mount in slices** | the 354 to 434 ms block when the whole-class guide opens | low | `js/stations/guide.js` `build()` |
| 8 | **Delete the 32 dead exports** | small (not measured); mostly clarity | low | the list in 1.6 |
| 9 | **One `clamp`, one `ensureStyle`** | 27 and 12 copies | low | `js/core/` and callers |
| 10 | **MP4 `+faststart`** | the first frame of each video arrives after one request instead of two or three | none to the site; 40 MB of git history | `media/video/*.mp4` (ask first) |
| 11 | **Scope the shell watchers** | two `querySelectorAll` per frame on pages that rewrite text every frame | low | `js/core/rangefill.js`, `js/core/fitmath.js`: skip mutations inside `[aria-live]` readouts, or observe only added nodes |
| 12 | **Drop `export` from 555 names used only in their own file** | nothing at run time | none | Test 1 stations |

### Design for item 1: data by focus, same public API

Why it was not done here: the API is synchronous and the importers read whole tables. In the Test 2 focus `usesOfConcept(id, 't2')` walks `TABLES.problem`, which today includes the Test 1 homework; the mind-map panel (owner file) shows what comes back. With Test 1 data absent, those rows would silently vanish. That is a change a reader would notice, in files this audit could neither edit nor test, while their owners are rewriting them.

The plan, in steps that can each ship alone:

1. **Homework first (safe, small).** `js/core/homework.js` needs only `PROBLEMS_T1_HW` and `inFocus`. Export those from a small `js/data/t1/hw.js` and import that. But `js/core/reveal.js` (the problem card) and `js/core/rich.js` still import `data/index.js`, so nothing is saved until step 2.
2. **Cut `rich.js` loose from the tables.** `rich.js` uses only `resolveRef`. Give it a resolver that the data module registers (`setRefResolver(fn)`), with a plain fallback that shows the id. Then a page that shows no course item loads no course data: Test 1 stations, flow, Two Planes and the Lab would drop from about 1.9 MB to about 0.9 MB as served (an estimate: today's bytes minus the data files).
3. **Split `index.js` into groups** behind the same names: `core` (always), `t2problems`, `t1`, `rh`. `index.js` keeps every export. The tables become live bindings (`export let`) filled by `await ensureFocus(focus)`; under Node, and in the `all` focus, everything loads at once, so `validate()` and every checker see what they see today.
4. **The router waits.** `js/app.js` calls `ensureFocus(focusId)` before `mount()` when the data module is present (it registers itself on `window.__mv.data`, so the router still imports nothing new). A focus switch awaits the missing group once.
5. **Cross-focus lookups.** `get(kind, id)` for an id whose group is not loaded returns `null` today's way ("the UI skips nulls"). Before shipping, grep each importer for lookups that cross a focus (`usesOfConcept`, `usesOfTrick`, `problems()` with no focus, RH ids under a course focus such as `#t2/tricks-rh-mirror`) and either pass the focus or `await ensureFocus('all')` there.

Check for each step: `sh tools/audit/checks.sh`, `tools/browser/smoke.cjs`, `tools/browser/hwlinks.cjs`, and `node tools/audit/firstload.cjs` for the before and after bytes.

## 4. What could not be measured

- A real phone: CPU time, GPU load, battery, sensors. All phone numbers here are a 390 by 844 emulated screen on a desktop CPU.
- GPU time. No tool in reach reads it; frame counts stand in for it.
- Safari and Firefox: nothing here ran in either.
- Transfer over a real network with real compression. The gzip column is computed, not observed; brotli would be about 15 % smaller again.
- Idle CPU in real Chrome for the three animated stations: the shim's software GL inflates it.
