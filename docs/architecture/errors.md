# Error sweep

What the site gets wrong when it is run, as opposed to read. Done on 2026-12-07 against branch `unified-map` at `e2b6901`, then again on `agent/audit` after the fixes.

**The short answer.** No station throws. No request fails. Nothing leaks that grows. The errors that exist are logic slips in state handling (state-machines.md lists 32; ten are fixed) and a handful of small tap targets on phones.

## What was run, and where

| Check | Tool | Browser | Result |
|---|---|---|---|
| Node checkers (all eight in the handoff) | `sh tools/audit/checks.sh` | none | all pass, before and after the fixes |
| Every station, every focus, desktop, standard mode, light | `tools/audit/inpage.js` | **the owner's Chrome 158, real GPU** | 139 routes, 0 console errors, 0 warnings, 0 unhandled rejections, 0 failed requests |
| Same, rich mode, WebGPU, dark | `tools/audit/inpage.js` | **real Chrome, real WebGPU** | 139 routes, 0 / 0 / 0 / 0 |
| Same, rich mode, `?gpu=webgl2`, light | `tools/audit/inpage.js` | **real Chrome, real WebGL2** | 139 routes, 0 / 0 / 0 / 0 |
| Same, `?gpu=none`, dark | `tools/audit/inpage.js` | **real Chrome** | 139 routes, 0 / 0 / 0 / 0 |
| Phone (390 by 844, touch), standard light and dark, rich, `?gpu=webgl2`, `?gpu=none` | `tools/audit/sweep.cjs` | Playwright shim (headless Chromium) | 0 site errors; one headless-only GPU crash, below |
| Desktop standard light and dark, with a Tab-key walk | `tools/audit/sweep.cjs --tab` | Playwright shim | 0 site errors, 0 focus traps |
| Leaks: every station mounted and unmounted 10 times | `tools/audit/leaks.cjs` | Playwright shim (needs CDP for a forced GC and listener counts) | nothing grows |
| Router stress: 300 hash changes, 0 to 40 ms apart | `tools/audit/leaks.cjs --stress 300` | Playwright shim | ends on the last route, 0 errors |
| Idle work | `tools/audit/idle.cjs` | Playwright shim | 5 routes animate while idle; see performance.md |

The 139 routes are: every station of every focus (t1 29, t2 26, all 46, rh 25) plus 13 deep links (`volume-sqrt-circle`, `flow-zeta`, `mindmap-cif~motion`, four `xlab-<id>`, `frontier-nt`, `algebra-morph.geo-sum`, `problem-1-4-2`, `topic-T2-4`, `problem-hw-1-2-4a`, and one address that does not exist).

**Which browser did what.** The sweeps for errors ran in the owner's real Chrome, in one tab of its own, driven through `tools/audit/inpage.js` (results handed to disk by `tools/audit/collect.mjs`). The phone screen, the Tab walk, the leak loop, the stress run and the idle counts stayed on the Playwright shim, because they need touch emulation, real key presses, a forced garbage collection or CDP counters that a page cannot reach.

**A limit of the real-Chrome runs.** Other agents were using the same Chrome, so the audit tab was in front only part of the time. A hidden tab gets no animation frames. Of 139 routes, 75 drew frames in the standard run, 37 in the rich WebGPU run and 75 in the WebGL2 run. Every GPU station (flow, flow-zeta, Mapping Lab, mappings, Two Planes, 4D graph, all four Lab tabs) drew at least 19 frames in at least one focus in each of the three runs, so each GPU path was really exercised; but not every route in every focus was.

## Findings

Each has a reproduction and a fix. Logic errors found by reading the code are in state-machines.md and are not repeated here, except the ones this sweep confirmed in a browser.

### E1. Problem Bank: the focus-switch restore threw every time. Fixed.

- **Reproduce (before):** open `#t2/bank`, scroll down 1800 px, press "Whole class" in the header. Console: `[mv] scrollAnchor.restore threw TypeError: off.push is not a function`.
- **Cause:** `js/stations/bank.js:558` declared `const off = Math.min(...)` inside `restore`, hiding the station's cleanup list `off` (line 116). Line 572 then called `off.push(stop)` on a number. The router caught it and started its own placer while the Bank's kept running, unregistered.
- **Fix:** commit `5016332`. The constant is now `inset`.
- **Checked:** card `rev-seq-1` sat at y = 138 before the switch and y = 138 after it, with no warning.

### E2. Phone tap targets under 44 px

Measured at 390 by 844 with touch on, on the first view of each route. Links inside a sentence are exempt (WCAG 2.5.8) and are not listed.

| Control | Size | Routes | Where | Note |
|---|---|---|---|---|
| Plane zoom buttons `.plane-btn` | 34 by 34 | 67 | `js/core/plane.js:105-106` | On purpose: the compact style adds an invisible `::after` that grows the hit area to 38 by 44. The width is still 6 px short. Fix: `inset:-5px -5px`. |
| Problem chips `.chip.problem-chip` | 72 by 32 | 23 | home pages, `css/components.css` `.chip` | Fix: `@media (pointer: coarse) { .chip { min-height: var(--tap) } }` or a taller hit area with `::after`, as the plane buttons do. |
| Staircase rows `.stair-row` | 322 by 40 | 12 | `js/core/staircase.js` | 4 px short. |
| 3D reset `.three-reset` | 94 by 40 | 9 | `js/core/three-view.js:1435` | The rule sets `min-height: 40px` for coarse pointers; make it 44. |
| Fold summaries `summary` | 324 by 26 | 8 | several stations | Full width, 26 px tall. Fix: `summary { min-height: var(--tap) }` on coarse pointers. |
| Card buttons `.btn` (Show a hint, Got it) | 71 to 131 by 40 | 1 (every problem card) | `css/components.css:575` | 4 px short. |
| Procedure references `.proc-ref` | 110 by 22 | 3 | `js/stations/procedures.js` | A chip in a row of chips, not in a sentence. |
| Morph step dots `.mo-dot` | 24 by 44 | 5 | `js/morph/player.js` | Already in the handoff. |
| Algebra Map detail slider `.am-lod-range`, crumbs `.am-crumb`, nodes `.am-node` | 30 by 96, 28 by 44, 81 by 41 | 5, 1, 2 | `js/stations/algebra.js` (owner) | |
| Mind map sheet grip, level button, concept chip | 358 by 26, 164 by 27, 319 by 34 | 1 each | `js/stations/mindmap.js`, `js/mindmap/panel.js` (owner) | Already in the handoff. |
| Moment ruler tracks `.mom-track` | 343 by 14 and 343 by 30 | 1 | `js/motion/index.js` | A slider; the thumb is what is dragged. Fix: pad the track to 44 px of hit height. |
| Skip link | 161 by 42 | all | `css/components.css:39` | Keyboard only; not a touch target. |

None of these was changed in this audit: each is a visible design change and the brief says to change behaviour only to fix a bug. The proposed one-line fixes are above.

### E3. Headless only: a WebGPU crash takes WebGL down with it

- **Seen in:** Playwright shim, phone screen, rich mode, software WebGPU. Not seen in real Chrome on any run.
- **What happens:** at `#t1/flow` the software WebGPU device dies (`Failed to create WebGPU Context Provider`). The site falls back as designed (`[mv] WebGPU did not start; trying WebGL2`), but Chromium then refuses every new WebGL context for the rest of the visit ("Web page caused context loss and was blocked"). 63 `console.error` lines from three.js follow on the nine 3D routes.
- **What the reader would see if this happened on real hardware** (a GPU process crash): every station still reaches `ready`; the 3D views show their no-WebGL message; the flow picture is drawn on the CPU. So the fallback chain holds. The noise is three.js logging at error level.
- **Proposed fix (low priority):** in `js/core/three-view.js` near line 1582, test `canvas.getContext('webgl2')` before constructing `THREE.WebGLRenderer`, and go straight to the fallback panel when it is null, so that three.js does not log.

### E4. Chrome's own warning when there is no GPU adapter

- **Reproduce:** any page in a browser with `navigator.gpu` but no adapter (headless without the WebGPU flag). Console warning: `No available adapters.`
- **Cause:** `js/core/render-mode.js:64` calls `navigator.gpu.requestAdapter()` once at start, in every mode, to fill in the settings note. The warning is Chrome's.
- **Proposed fix:** ask only when the popover is first opened or when rich mode is on. Saves one adapter request on every standard-mode visit as well.

### E5. Accessibility basics

- **Names:** 0 controls without an accessible name on any route, desktop or phone. 0 images without `alt`.
- **Sideways overflow:** 0 routes, desktop or phone, either theme.
- **Focus traps:** 0. The Tab walk gets back to the header on every route. `#all/bank` has more than 500 tab stops (every problem card's buttons); it is long, not a trap. A "skip to the filters" link would help keyboard readers there.
- **Contrast:** the checker reports four items. Three are false alarms: the pressed focus segment (its white label sits on a coloured thumb that is a sibling, which the checker cannot see), the explainer table's corner header (transparent on purpose; it is there for screen readers), and the experimental badge on the same thumb. One is real but intended: `.am-fam.is-dim` on the Algebra Map is 1.89 to 1 in light and 2.49 to 1 in dark while another family is selected. It is a dimmed label that still carries a name; the owner may want 3 to 1.
- **Not covered:** text inside SVG, canvas and KaTeX; states that need an interaction (open cards, error messages); real screen readers; Safari and Firefox.

### E6. Leaks

`tools/audit/leaks.cjs` opens each station once, visits it N more times, snapshots, visits it N times again and snapshots again; only the second round counts. Counted: all JS event listeners and DOM nodes (CDP, after a forced GC), listeners on `window`, `document`, `body`, `html`, `visualViewport` and media queries, live observers, intervals, pending timeouts and frames, `<style>` tags, WebGL contexts created and not handed back, audio nodes, heap.

| Mode | Routes | Listeners on long-lived targets left | Style tags left | Observers left | Intervals left | WebGL contexts kept | Audio sources left playing |
|---|---|---|---|---|---|---|---|
| Standard | 69 | 0 | 0 | 0 | 0 | 0 | 0 |
| Rich, `?gpu=webgl2` | 69 | 0 | 0 | 0 | 0 | 0 | 0 |
| Rich, default backend | 69 | 0 | 0 | 0 | 0 | 0 | 0 |

- **Nothing grows.** A few routes show "+2.6 listeners, +273.6 nodes per visit" in one run and not the next (always the same 13 listeners and 1368 nodes: one copy of a home page that the browser still held at the moment of the snapshot). `tools/audit/retained.cjs` settles it: `t1/cosmos` holds 2023 nodes and 82 listeners after 4, 12 and 24 visits; `t1/lab` holds one extra page after 16 visits, the same as after 5.
- **The handoff's known leftover stands:** `js/mindmap/panel.js` `formulaEl` keeps one ResizeObserver and one font listener after the mind map unmounts. It does not grow, so the counter does not flag it.
- **A warning about the tool.** The first version of the instrumentation kept every removed listener alive in its own table and so reported thousands of leaked nodes per visit on every Test 1 station. That was the tool, not the site; it is fixed, and the comment in `tools/audit/lib/instrument.js` says why. If the counter ever reports a leak on every station at once, suspect the counter first.

### E7. Router stress

300 hash changes to random routes, 0 to 40 ms apart, then a 2.5 s wait.

- Ends on the last route asked for (`#t2/bank`), state `ready`, exactly one `<section>` in `#view`.
- 0 console errors, 0 page errors.
- 0 listeners left on long-lived targets, 0 style tags, 0 observers, 0 intervals.
- 15 WebGL contexts were created along the way and 15 were handed back (24 and 24 in rich mode with `?gpu=webgl2`).
- 144 listeners and 694 nodes more than before the run, once: one unmounted page awaiting collection, as in E6.

### E8. Console noise that is not an error

- `GL Driver Message ... GPU stall due to ReadPixels` on staircase, branches and reciprocal: headless software GL only. Not seen in real Chrome.

## Real Chrome runs

| Run | Mode / backend | Routes | Errors | Warnings | Rejections | HTTP 400+ | Long tasks (count, total, worst) | Routes that drew frames |
|---|---|---|---|---|---|---|---|---|
| desktop, light | standard | 139 | 0 | 0 | 0 | 0 | 90, 7.5 s, 267 ms (`t1/staircase`) | 75 |
| desktop, dark | rich / WebGPU | 139 | 0 | 0 | 0 | 0 | 30, 2.4 s, 131 ms (`algebra-morph.geo-sum`) | 37 |
| desktop, light | rich / WebGL2 (`?gpu=webgl2`) | 139 | 0 | 0 | 0 | 0 | 60, 5.6 s, 354 ms (`all/guide`) | 75 |
| desktop, dark | standard, `?gpu=none` (no backend) | 139 | 0 | 0 | 0 | 0 | 70, 6.3 s, 434 ms (`all/guide`) | 95 |
| desktop, system theme, **after all fixes** (`agent/audit`) | standard | 139 | 0 | 0 | 0 | 0 | 46, 3.7 s, 142 ms | 63 |

Long tasks are main-thread blocks over 50 ms while a route mounts. The worst mounts are the Study Guide (`all/guide`, up to 354 ms in one block, 844 ms in all), the flow station on ζ (`rh/flow-zeta`, 651 ms in nine blocks), the staircase (267 ms) and the Mapping Lab (206 ms).

## To run it again

```
python3 -m http.server 8155 --directory .
sh tools/audit/checks.sh
# real browser: open http://localhost:8155/, then in the console
#   const A = await import('/tools/audit/inpage.js'); await A.install(); await A.run();
# Playwright shim:
export NODE_PATH=<dir with playwright>/node_modules
node tools/audit/sweep.cjs http://localhost:8155/ --tab --json sweep.json
node tools/audit/leaks.cjs http://localhost:8155/ --stress 300
node tools/audit/leaks.cjs http://localhost:8155/ --rich --gpu webgl2
node tools/audit/retained.cjs http://localhost:8155/ t1/lab --visits 16
node tools/audit/idle.cjs http://localhost:8155/ --trace
```
