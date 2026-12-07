# Architecture notes

An audit of the site as it stood on 2026-12-07 (branch `unified-map`, `e2b6901`), with the fixes on `agent/audit`.

| File | What is in it |
|---|---|
| [state-machines.md](state-machines.md) | 39 state machines, explicit and implicit, each with a diagram, a states by events table, the file and line of every state, and 32 ranked findings |
| [errors.md](errors.md) | What the site does wrong when run: every station, every focus, desktop and phone, both themes, each GPU path; leaks; router stress |
| [performance.md](performance.md) | Bytes, requests, script time, long tasks, memory, idle work, duplicates, dead code; what was changed, and a ranked plan for the rest |
| `tools/audit/` | The scripts that produced every number, so each can be measured again |

## Module map

Who imports whom, by directory. A number is how many import lines. A dotted arrow is `import()` only (loaded on demand). Made by `node tools/audit/deps.mjs --mermaid`; there are no import cycles (`--cycles`).

```mermaid
graph LR
  app["js/app.js (router)"]
  registry["js/registry.js"]
  core["js/core (29 shared modules)"]
  data["js/data (index, focus, concepts)"]
  datat1["js/data/t1"]
  datat2["js/data/t2"]
  datarh["js/data/rh"]
  dataalg["js/data/algebra"]
  atlas["js/data/atlas (17 fields)"]
  stations["js/stations (38 modules, 57 places)"]
  viz["js/viz (Test 2 pictures)"]
  gpu["js/gpu"]
  motion["js/motion"]
  morph["js/morph"]
  mindmap["js/mindmap"]
  map["js/map"]
  field["js/field"]
  volume["js/volume"]
  xlab["js/xlab"]
  app -->|1| registry
  app -->|1| data
  app -->|12| core
  app -.->|by route| stations
  registry -->|1| datarh
  stations -->|171| core
  stations -->|45| data
  stations -->|26| registry
  stations -->|31| viz
  stations -->|9| mindmap
  stations -->|6| map
  stations -->|5| field
  stations -->|4| gpu
  stations -->|3| volume
  stations -->|2| dataalg
  stations -->|2| atlas
  stations -.->|4| xlab
  stations -.->|1| motion
  stations -->|1| morph
  core -->|8| data
  core -->|2| registry
  core -.->|2| gpu
  core -.->|1| motion
  core -.->|1| morph
  data -->|9| datat2
  data -->|6| datat1
  data -->|2| datarh
  datat1 -->|3| data
  datat2 -->|11| data
  datarh -->|8| data
  datarh -->|1| datat2
  gpu -->|5| core
  gpu -->|1| viz
  motion -->|4| core
  motion -->|3| data
  motion -->|1| viz
  morph -->|6| core
  mindmap -->|7| core
  mindmap -->|6| data
  mindmap -->|1| registry
  mindmap -.->|1| motion
  map -->|2| data
  map -->|1| dataalg
  map -->|1| morph
  viz -->|20| core
  volume -->|5| core
  volume -->|1| data
  xlab -->|16| core
  xlab -->|2| data
  xlab -->|2| gpu
  xlab -->|1| dataalg
```

How to read it:

- **The router loads one station at a time.** `js/app.js` statically imports only the registry, the focus table and twelve small `js/core` helpers. Everything else arrives with the station the reader opens.
- **`js/core/rich.js` is the hub** (41 importers), then `registry.js` (30), `core/complex.js` (29), `core/katex.js` and `core/plane.js` (28 each), `data/index.js` (22).
- **`rich.js` imports `data/index.js`,** and `data/index.js` imports every dataset. That one line is why almost every route fetches 1 MB of data (performance.md, section 1.1).
- **The arrows from `js/data/t1`, `t2` and `rh` back to `js/data`** are imports of `util.js`, `topics.js` and `problems.js`, not of `index.js`: there is no cycle.
- **Two arrows that look odd:** `js/gpu` to `js/viz` and `js/motion` to `js/viz` are both `js/viz/zeta-lib.js` (the ζ maths), which belongs in `js/core`.

## Contracts

Files whose header says "keep these names and shapes; change what is inside". Other code leans on exactly these.

| File | What it promises | Who leans on it |
|---|---|---|
| `js/core/render-mode.js` | `getRenderMode`, `setRenderMode`, `onRenderModeChange`, `richActive`, `gpuSupport`; `<html data-render>`; `localStorage['mv:render']` | settings menu, `js/gpu/device.js`, domain colouring, flow, Two Planes |
| `js/core/sound.js` | `cue`, `voice`, `stereoVoice`, on/off, volume, stereo mode | moment player, morph player, Two Planes, settings menu, the Lab |
| `js/core/probe.js` | probes that turn f and f′ into pitch, pan, beat, colour and a haptic hook | `js/xlab/binaural.js` only, so far |
| `js/morph/index.js` | `mountMorph(host, id, opts)` and its handle | `js/core/step-extras.js`, the Algebra Map |
| `js/field/contour.js` | the contour model: pieces, snapping shut, sampling | the flow station; meant for Two Planes next |
| `js/stations/xlab.js` | what an experiment module in `js/xlab/` must export: `mount(host, ctx)` returning a stop function, no output before a button press | the four Lab tabs |

Contracts that exist in prose but are not marked as such, and should be:

- **The station contract** (`js/app.js:454-478`): `mount(section, ctx)` returns an unmount function or a promise of one; `ctx` is frozen; `ctx.scrollAnchor({ capture, restore })` is optional. Missing from it: what a station must do if `mount` throws half way (state-machines.md, A1).
- **The data API** (`js/data/index.js:1-3`): "keep the exported names and return shapes stable".
- **Scene and moment shapes** (`js/data/moments.js`, `js/motion/scene.js`), checked by `tools/check-moments.mjs`.
- **`window.__mv`**: `app`, `planes`, `views3d` are read by the browser tools.

## The top ten things to fix next

Ranked by what a reader gains. Details and line numbers are in the file named.

1. **Star map walk cannot start twice.** Stop loses the WebGL context of the one canvas and Start reuses it (`js/xlab/ar.js:739`, `:296`). Make a fresh canvas on Start. (state-machines.md, C.18)
2. **Load data by focus.** Nearly every first visit fetches 1,028 KB of data, about 300 KB gzipped, and shows a fraction of it. First cut `js/core/rich.js` loose from the tables, then split `js/data/index.js` into groups. Up to 22 % of the first load in Test 2, and about half for pages that show no course item. (performance.md, section 3)
3. **Flow, Draw tool: a pinch wipes a closed loop.** The first finger of a two-finger gesture counts as a tap on empty space (`js/stations/flow.js:1317-1321`). Wait for the gesture to be known before clearing. (C.2)
4. **Two Planes runs at full frame rate while nothing moves,** and snaps the camera back on a resize during Slow orbit (`js/stations/volume.js:636`, `:408`). (performance.md 1.4; C.11)
5. **Sound: cues pile up while the audio context sleeps and all sound at once on wake; the context is never suspended when sound is switched off** (`js/core/sound.js:280-299`, `:191-194`). (A11)
6. **Algebra Map: controls are dead during a tour, and cards are not in the address** (`js/stations/algebra.js:1117`, `:1276-1284`). (B6)
7. **Preload the station's modules.** The import chain is seven steps deep and `index.html` preloads only the router's. A list per focus home, generated by `tools/audit/deps.mjs --closure`, removes about four round trips. (performance.md, section 3)
8. **Phone tap targets:** chips at 32 px, fold summaries at 26 px, card buttons and the 3D reset at 40 px, the plane zoom buttons 38 px wide. One `@media (pointer: coarse)` rule each. (errors.md, E2)
9. **A station kit for the Test 1 pages.** 75 groups of copied functions, 24.6 KB, in 17 stations. One shared module for the header, the link rows, the problem callout, `mk`, `injectStyle`, `setHash`. (performance.md 1.6)
10. **Lab and flow loose ends:** Stereo sound leaves the site's sound on after Stop (`js/xlab/binaural.js:302`); the fluid tank can lose its Start button after a context loss (`js/xlab/tank.js:447-458`); the flow walk does not resume after its marker is moved while the button says Pause (`js/stations/flow.js:339`). (C.16, C.15, C.4)

Already fixed in this audit (so not in the list): the Problem Bank's focus-switch restore, the morph player's stuck Pause and values panel, the dead page during a homework redirect, GPU loss during a view build, the stale settings note, a player mounted into a page that had gone, idle frames on every page, the off-screen colour drift, the Study Guide's held nodes, the GPU probe on every load.
