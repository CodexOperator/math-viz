# State machines

Every state machine in the site, written down. Some are explicit (a `mode` string, a `tool` name). Most are implicit: a handful of booleans, a ticket number, a timer handle and a CSS class that together decide what the page does next. This file reconstructs each one from the code.

- **Read from:** branch `unified-map` at `e2b6901` (2026-12-07). All `file:line` references are for that commit. Lines in `js/app.js`, `js/stations/bank.js`, `js/gpu/shared.js`, `js/gpu/view.js`, `js/core/settings-menu.js`, `js/core/step-extras.js`, `js/core/domaincolor.js`, `js/core/rangefill.js`, `js/motion/index.js` and `js/morph/player.js` moved by a few lines in the fixes on `agent/audit`.
- **How it was made:** by reading the code. The findings marked "fixed" below were then checked in a browser. Findings in files this audit could not edit are written up for their owners and were not reproduced, unless the text says so.
- **Diagrams:** Mermaid `stateDiagram-v2`. They render on GitHub. `node tools/audit/mermaid-lint.mjs docs/architecture/state-machines.md` checks their syntax (48 blocks, 0 problems).
- **Tables:** rows are states, columns are events. A cell is the state the code moves to. "same" or "ignored (ok)" means nothing needs to happen. **UNHANDLED** means nothing listens and something goes wrong; a footnote says what.

## Contents

| Part | Machines |
|---|---|
| A. The shell, the picture, the sound and the cards | A1 router ticket, A2 route parsing and deep links, A3 focus switch, A4 scroll memory, A5 menu drawer and compact header, A6 theme, A7 reduced motion, A8 settings popover, A9 render mode and backend, A10 GPU views, A11 sound engine, A12 voices and probes, A13 reveal ladder, A14 problem lists, A15 Watch panels |
| B. Players and maps | B1 moment player, B2 morph player, B3 the two buttons under a step, B4 map viewport gestures, B5 mind map, B6 Algebra Map |
| C. Flow, Two Planes, the Lab | C.1 to C.7 flow tools, gesture, contour editor, integral walk, pulse, picture, formula; C.8 to C.13 Two Planes input, handles, pulse, projection, formula, rich light; C.14 to C.18 Lab tab loader, tank, stereo sound, touch feedback, star map |

## All findings, ranked by what the reader meets

Status: **fixed** means fixed on `agent/audit` (commit in brackets). **open** means in a file this audit may edit, left for a later round. **owner** means in a file another agent owns; the fix is proposed in the section named.

| # | Impact | Where | What the reader sees | Status |
|---|---|---|---|---|
| 1 | High | `js/xlab/ar.js:739`, `:296`, `:199` | Star map walk: after Stop, a second Start cannot draw. Stop loses the WebGL context of the one canvas and Start reuses that canvas. | owner (C.18) |
| 2 | High | `js/stations/bank.js:558, 572` | Problem Bank: switching focus while scrolled threw inside the Bank's own restore (`const off` hid the cleanup list), so two scroll placers fought for 3.2 s. | **fixed** (`5016332`), checked: card `rev-seq-1` at y 138 before and after the switch, no warning |
| 3 | Med | `js/stations/flow.js:1317-1321`, `:1331` | Flow, Draw tool, closed loop: the first finger of a pinch wipes the loop. Undo brings it back. | owner (C.2) |
| 4 | Med | `js/morph/player.js:217, 231, 235` | Morph player: a resize or a typed value during Play left "Pause" showing with nothing playing. | **fixed** (`077dcf7`) |
| 5 | Med | `js/core/sound.js:280-299, 213-256` | Sound: cues asked for while the audio context sleeps (page loaded with sound on, before the first touch; a hidden tab) all sound at once when it wakes. | owner (A11) |
| 6 | Med | `js/stations/algebra.js:1117`, `:897`, `:1591` | Algebra Map: while a tour runs, zoom, Fit, search and breadcrumbs do nothing visible, because the tour sets the view every frame. | owner (B6) |
| 7 | Med | `js/app.js:512-530` | A `#problem-hw-…` link left the old page on screen, dead, while the homework data loaded. | **fixed** (`ad1728f`) |
| 8 | Med | `js/xlab/ar.js:666-679` | Star map walk: a Stop or an ended session during `await setSession` throws, or leaves the AR look on with no session. | owner (C.18) |
| 9 | Med | `js/stations/volume.js:408`, `:280` | Two Planes: a resize during Slow orbit snaps the camera back to where the orbit began. | owner (C.11) |
| 10 | Med | `js/stations/volume.js:930`, `:914` | Two Planes: a bad typed formula presses "Your own" while the old function is still drawn, and the error stays after a preset is chosen. | owner (C.12) |
| 11 | Med | `js/stations/flow.js:339`, `:1303`, `:1259` | Flow: after the walk marker or the dial is moved by hand, the walk never resumes while the button says Pause. | owner (C.4) |
| 12 | Med | `js/xlab/binaural.js:302` | Lab, Stereo sound: Start sound turns the whole site's sound on; Stop and leaving do not turn it back off. | owner (C.16) |
| 13 | Med | `js/morph/player.js:299-305, 314-316` | Morph player: "Plug in values" opened on a number that does not parse; fixing the number changed nothing. | **fixed** (`077dcf7`) |
| 14 | Med | `js/core/settings-menu.js:93-95`, `js/gpu/device.js:36-39` | Settings: the note said "drawn with WebGPU" after WebGPU had failed for the visit. | **fixed** (`10b4bb1`): the note asks again when the popover opens. The switch still shows on when every backend failed: open |
| 15 | Med | `js/xlab/tank.js:447-458` | Fluid tank: Start pressed before a lost context is restored fails and hides the Start box for good. Timing unverified. | owner (C.15) |
| 16 | Med | `js/stations/algebra.js:1276-1284` | Algebra Map: cards are not in the route; a line with no morph is written as its `from` form. | owner (B6) |
| 17 | Med, unverified | `js/mindmap/viewport.js:195-198` | Map viewport: no `lostpointercapture` listener; a touch that ends with no up or cancel leaves a ghost pointer and every later drag reads as a pinch. | owner (B4) |
| 18 | Med | `js/core/sound.js:191-194` | Sound: the audio context is never suspended when sound is switched off, so the audio thread runs for the rest of the visit. | owner (A11) |
| 19 | Med | `js/core/domaincolor.js:390-403` | Rich mode: the colour drift loop asked for every frame while its canvas was off screen. | **fixed** (see performance.md): it now looks four times a second while out of sight, and stops when reduced motion is turned on |
| 20 | Low | `js/gpu/shared.js:30, 65`, `js/gpu/view.js:70-74` | A GPU loss while a view is being built left a dead shared view; rich mode then drew on the CPU for the visit with no message. | **fixed** (`10b4bb1`) |
| 21 | Low | `js/core/step-extras.js:77-87` | A player that finished loading after its card left the page was never cleaned up. | **fixed** (`077dcf7`) |
| 22 | Low | `js/motion/index.js:250`, `:175-178`, `:314` | Moment player: a scrub during the end hold snapped back; `aria-valuetext` was rewritten every frame. | **fixed** (`077dcf7`) |
| 23 | Low | `js/app.js:476`, `:682` | Router: a stale scroll hook from an overtaken mount; a bare async `render()` on hashchange. | **fixed** (`ad1728f`) |
| 24 | Low | `js/app.js:612-620` | A station whose `mount()` throws half way keeps the listeners it had already added. No station does today (smoke: 0 errors); this is a contract gap. | open (A1) |
| 25 | Low | `js/app.js:548-554` | The remembered scroll offset is overwritten with 0 when a Back render fails to load. | open (A4) |
| 26 | Low | `js/core/theme.js` | No way back to the automatic theme from the header button; two tabs do not sync. | open (A6) |
| 27 | Low | `js/stations/volume.js:348`, `:355`, `:660` | Two Planes: a cancelled projection tween leaves the wrong chip pressed; Repeat does nothing under reduced motion. | owner (C.10, C.11) |
| 28 | Low | `js/stations/flow.js:1388-1398`, `js/mindmap/viewport.js:158-177` | Three fingers, then two: the pinch baseline is stale and the picture jumps (both the flow picture and the map viewport). | owner (C.2, B4) |
| 29 | Low | `js/field/contour-editor.js:114`, `:217-229` | Cancelling a drag while "let go to close" shows leaves the end on the start but the contour open. | owner (C.3) |
| 30 | Low | `js/stations/xlab.js:57-65`, `:33-38` | Lab: a failed tab load has no retry that can work; the tabs have no arrow keys. | owner (C.14) |
| 31 | Low | `js/stations/algebra.js:900, 1111, 1516, 1615` | Algebra Map: 3D and tours ignore reduced motion turned on mid-session; `play()` has no `try`; resize re-centres only a selected form. | owner (B6) |
| 32 | Low, perf | `js/stations/volume.js:1061-1112`, `js/core/three-view.js:1742` | Two Planes keeps an animation-frame loop alive while idle (measured in performance.md). | owner (C.13) |

The same races were looked for everywhere. What the code already gets right, so nobody re-audits it:

- **Async import finishing after unmount.** The router's `seq` ticket (A1) covers every station module, the homework fold and the scroll restore. `stepExtras`, the Lab tab loader, the mind-map lenses and the flow GPU rebuild each have their own ticket. The one hole (a player mounted into a page that had gone) is fixed.
- **Double mount.** `start()` is idempotent (`js/app.js:184`); `render()` always tears down first.
- **Rapid route changes.** 300 hash changes at 0 to 40 ms gaps end on the right station with one `<section>`, 0 errors, 0 listeners on long-lived targets left, 0 style tags left, every WebGL context handed back (errors.md, "Router stress").
- **Leaks.** Mounting and unmounting each of the 57 stations ten times leaves nothing that grows (errors.md, "Leaks").

---

<!-- Slice A of state-machines.md: router, theme, settings, render mode and GPU, sound, cards. Line numbers are for branch unified-map at e2b6901. -->

## Part A. The shell, the picture, the sound and the cards

How to read the tables. Rows are states, columns are events. A cell is the state the code moves to. "same" means the event is handled and the state stays. "ignored (ok)" means nothing listens and nothing needs to. "UNHANDLED" means nothing listens and something goes wrong; the footnote says what.

Severity tags: [High] a reader loses work or sees a broken page. [Med] a visible glitch, a wrong label or wasted power. [Low] a narrow race or a cosmetic slip.

---

### A1. Router: one render ticket per navigation

Every navigation calls `render()`. It takes a ticket (`state.seq`), tears the old station down at once, then waits for the station module and for `mount()`. After every wait it checks the ticket. A render that is no longer the newest stops quietly, and if its `mount()` had already finished it is unmounted on the spot. The view carries the visible state in `data-state`: `loading`, `ready`, `error` or `nosuchplace`.

```mermaid
stateDiagram-v2
  [*] --> Idle : start
  Idle --> TornDown : hashchange or navigate or setFocus
  TornDown --> HwLookup : route is problem-hw or problem-pr
  HwLookup --> TornDown : found, address replaced, render again
  HwLookup --> NoSuchPlace : not found
  TornDown --> NoSuchPlace : no station for the route
  TornDown --> Loading : station known
  Loading --> Spinner : 150 ms pass
  Spinner --> Mounting : module arrives
  Loading --> Mounting : module arrives
  Mounting --> Ready : mount returns
  Loading --> ErrorPanel : import fails
  Spinner --> ErrorPanel : import fails
  Mounting --> ErrorPanel : mount throws
  Ready --> TornDown : next navigation
  ErrorPanel --> TornDown : next navigation
  NoSuchPlace --> TornDown : next navigation
  Loading --> Superseded : newer ticket
  Spinner --> Superseded : newer ticket
  Mounting --> Superseded : newer ticket
  HwLookup --> Superseded : newer ticket
  Superseded --> [*] : late mount is unmounted at once
  Ready --> Stopped : stop
  Stopped --> [*]
```

Where it lives (all `js/app.js`):

- Ticket: `state.seq` 201, taken 510, checked 525, 572, 579, 586, 598, 606, 614, bumped by `stop()` 691.
- Idle to TornDown: `teardown()` 489-496, called 512. It stops the id watcher, the scroll placer and runs the station's unmount inside try/catch (480-487).
- HwLookup: 522-530. Loading: 565-575. Spinner timer: 571-575 (`LOADING_DELAY_MS` 33), cleared 511, 581, 615, 690.
- Mounting: 578-585. Ready: 590-600 (`data-state=ready` 594). Late mount unmounted: 586-589.
- ErrorPanel: 612-620, panel built 397-414. Retry is a page reload (398-402).
- NoSuchPlace: 557-563, panel 371-395.
- Entry points: `hashchange` 682, `navigate()` 419-424, `setFocus()` 427-450, first render 700.
- After Ready: Watch panels 593 (`js/core/media.js:539`, self-guarded by `section.isConnected`), homework fold 597-599 (ticket checked), pager 595.

| state \ event | hashchange | navigate to same hash | module arrives | import fails | mount returns | mount throws | 150 ms timer | stop() |
|---|---|---|---|---|---|---|---|---|
| Idle / Ready | TornDown | TornDown (remount) | n/a | n/a | n/a | n/a | n/a | Stopped |
| HwLookup | Superseded, new render | Superseded, new render | TornDown | NoSuchPlace | n/a | n/a | n/a | Stopped |
| Loading | Superseded | Superseded | Mounting | ErrorPanel | n/a | n/a | Spinner | Stopped |
| Spinner | Superseded | Superseded | Mounting | ErrorPanel | n/a | n/a | same | Stopped |
| Mounting | Superseded | Superseded | n/a | n/a | Ready | ErrorPanel [1] | cleared before mount | Stopped |
| Superseded | n/a | n/a | dropped | dropped | unmount at once | dropped [2] | ignored (ticket) | n/a |
| ErrorPanel | TornDown | TornDown | n/a | n/a | n/a | n/a | n/a | Stopped |
| NoSuchPlace | TornDown | TornDown | n/a | n/a | n/a | n/a | n/a | Stopped |

[1] UNHANDLED in part. A mount that throws half way has already added listeners, timers or a style tag. It returned no unmount function, so nothing removes them (612-620). See A1-3.
[2] UNHANDLED in part. Same leak, and no message either (614).

Findings

- **A1-1 [Med] The old page stays on screen, dead, during a homework redirect.** `js/app.js:512` tears the station down, then 524 awaits `import('./core/homework.js')` (which pulls `js/data/index.js`, about 1 MB on a cold cache) before `view.replaceChildren()` at 551. Until then the old station is still drawn but unmounted: sliders and drags do nothing, and no spinner shows because the timer starts at 571. Reproduce: throttle the network, open `#t1/roots`, then go to `#problem-hw-1-2-4a`. Fix: before the await at 524 run `view.replaceChildren(); view.dataset.state = 'loading';` and start the spinner timer there.
- **A1-2 [Low] The focus-switch anchor is dropped by the homework redirect.** `state.anchor` is read and cleared at 515-516, then 528 calls `render()` again with nothing left. Only matters if a focus switch lands on a `problem-hw-` address, which the switch never writes. No fix needed; noted for completeness.
- **A1-3 [Med] A mount that throws leaks whatever it had set up.** 612-620 replace the section with the error panel. Listeners on `window`, rAF loops and `<style>` tags made before the throw stay for the life of the page. Reproduce: make any station throw after its first `window.addEventListener`. Fix (contract, not router): stations should build their cleanup list first and wrap the body in `try { ... } catch (e) { cleanup(); throw e; }`. A router-side guard cannot know what was added.
- **A1-4 [Low] A late `ctx.scrollAnchor()` call can install a stale hook.** `makeCtx` (476) writes `state.anchorHook` with no ticket check. A superseded async mount that registers its hook after the newer render's `teardown()` (492) leaves the old station's hook in place. The next focus switch then calls `capture()` on detached DOM (444). It is inside try/catch, so the worst case is a wrong scroll position. Fix: pass `seq` into `makeCtx` and write `if (seq === state.seq) state.anchorHook = hook`.
- **A1-5 [Low] `render()` is an async function called bare from the `hashchange` listener (682).** Anything that throws before the `try` at 577 (for example `applyShell`) becomes an unhandled rejection and leaves `data-state` stale. Not seen in practice. Fix: `listen(window, 'hashchange', () => { render().catch((e) => console.error('[mv] render failed', e)); })`.
- Checked and fine: double `start()` (184), rapid hash changes (ticket), unmount that throws (480-487), `stop()` during a load (691), the spinner appended after a newer render (572), Watch panels after leaving (`media.js:540`, 575-577), homework after leaving (598 and `homework.js:54`).

---

### A2. Route parsing and deep links

The address is `#<focus>/<route>`. `splitHash` peels the focus. `parseRoute` turns the rest into a station and a preset. A bare old address such as `#roots` still works and is rewritten to `#t1/roots` without a new history entry.

```mermaid
stateDiagram-v2
  [*] --> Split
  Split --> Home : empty route
  Split --> Miss : too long or bad characters
  Split --> ProblemLink : starts with problem-
  Split --> TopicLink : starts with topic-
  Split --> Exact : equals a station id
  Split --> Prefixed : station id then a dash
  Split --> Miss : none of these
  ProblemLink --> StationWithPreset : known Test 1 problem
  ProblemLink --> HwRedirect : hw or pr id, looked up in render
  ProblemLink --> Miss : unknown id
  TopicLink --> StationWithPreset : known topic
  TopicLink --> Miss : unknown topic
  Prefixed --> StationWithPreset : token preset
  Exact --> Station
  Home --> Station
  HwRedirect --> Prefixed : address replaced
  HwRedirect --> Miss : id not in the homework data
  Station --> Canonical : focus resolved, address rewritten
  StationWithPreset --> Canonical : focus resolved, address rewritten
  Miss --> [*] : No such place
  Canonical --> [*] : mount
```

Where it lives:

- Split: `js/core/focus.js:10-19`. Join: 21-24.
- Home `js/app.js:61`; bad token 31-32, 63; ProblemLink 68-75; TopicLink 78-85; Exact 87-88; Prefixed (longest id wins) 91-95; Miss 97.
- HwRedirect: `js/app.js:522-530`, `js/core/homework.js:27-30`.
- Focus resolution: `js/core/focus.js:29-36` (hash, then stored, then default, then the first focus that has the station). Stored and stamped: 40-46. Called at `js/app.js:533`.
- Canonical rewrite: `js/app.js:539-544` (`replaceState`, no `hashchange`).

| input \ check | focus prefix known | focus prefix unknown | station in that focus | station only in another focus |
|---|---|---|---|---|
| `#t2/roots` style | route parsed | whole string is the route, then Miss (contains `/`) | mount | focus changes to the station's first home (focus.js:32-34), address rewritten |
| `#roots` style | n/a | stored focus, else default | mount, address gains the prefix | same as left |
| `#t2` | home of t2 (focus.js:14) | n/a | mount | n/a |
| `#T2/Roots` | lower-cased (focus.js:15, app.js:65) | n/a | mount | as above |

Findings

- **A2-1 [Low] A link into a focus that does not hold the station silently changes the focus.** `resolveFocus` (focus.js:32-34) picks `homes[0]` and `setCurrentFocus` stores it (44). A Test 2 reader who follows `#t2/arithmetic` is moved to Test 1 for good, and the status line announces the new focus only when the shell had a focus before (app.js:535). This is by design; the missing piece is a visible note. No code change proposed.
- Checked and fine: `problems-...` is not caught by the `problem-` branch (the `s` breaks the prefix); tokens are capped at 120 characters; a sandboxed `history` falls back without throwing (527, 542).

---

### A3. Focus switch and "what was I looking at"

The switch keeps the reader on the same place when the new focus has it. A pixel offset means nothing on a page of another height, so the router remembers what was under the header: the station's own answer (through `ctx.scrollAnchor`) and, as a fall-back, a chain of element ids. After the new mount it asks the station to restore; if the station does not say `true`, the id chain is used.

```mermaid
stateDiagram-v2
  [*] --> Resting
  Resting --> Captured : switch pressed, same place exists, scrolled past 4 px
  Resting --> NoAnchor : switch pressed, other cases
  Captured --> Rendering : hash set or render called
  NoAnchor --> Rendering : hash set or render called
  Rendering --> OwnRestore : station has a hook and a key
  Rendering --> DomRestore : no hook or no key
  Rendering --> TopOfPage : anchor was for another station
  OwnRestore --> Placed : hook returns true
  OwnRestore --> DomRestore : hook returns anything else or throws
  DomRestore --> Placing : chain found
  Placing --> Placed : 1.6 s pass
  Placing --> Placed : reader touches the page
  Placed --> Resting
  TopOfPage --> Resting
```

Where it lives:

- Switch control: `js/core/focus.js:55-158` (radiogroup, roving tabindex 105-116, keys 128-140, thumb placement 95-104).
- Capture: `js/app.js:427-450` (hook capture 443-444, DOM capture 445, `js/core/anchor.js:29-53`).
- Anchor consumed: `js/app.js:515-516`. Restore: 601-611. Own hook result awaited 605, ticket 606. DOM restore `js/core/anchor.js:57-90`.
- Hook registration: `js/app.js:476`. Three stations use it: `js/stations/bank.js:536-575`, `js/stations/guide.js:632`, `js/stations/proofs.js:391`.
- Keeps focus inside the switch after render: `js/app.js:505-506`.

| state \ event | switch click | arrow key in switch | hashchange from elsewhere | reader scrolls | teardown |
|---|---|---|---|---|---|
| Resting | Captured or NoAnchor | Captured or NoAnchor | Rendering with no anchor | same | same |
| Captured (hash set, render pending) | re-captured | re-captured | Rendering; anchor used only if the station matches (601) | same | same |
| OwnRestore (awaiting hook) | new render, old one dropped (606) | same | same | hook's own placer decides | hook result dropped |
| Placing | new render; `stopAnchor` (493) | same | same | Placed (stop on wheel, touch, pointer, key) | Placed |

Findings

- **A3-1 [High within the Bank] The Bank's restore hook always throws.** `js/stations/bank.js:558` declares `const off = Math.min(key.off | 0, card.offsetHeight - 8);` inside `restore`. That shadows the station's cleanup array `off` (line 116). Line 572 then runs `off.push(stop)` on a number and throws `TypeError: off.push is not a function`. The router catches it (`js/app.js:605`), logs "scrollAnchor.restore threw", and falls back to the id chain. Two things go wrong. The Bank's own placer (timers at 570, four capture listeners on `window` at 568) is already running and is never registered for cleanup, so it fights the router's DOM placer for up to 3.2 s, and leaving the page inside that window leaves the timers and listeners behind until they expire. Reproduce: open `#t2/bank`, scroll down a few cards, switch to Final; watch the console warning. Fix: rename the inner constant, for example `const inset = Math.min(key.off | 0, card.offsetHeight - 8);` and use `inset` at 565.
- **A3-2 [Low] Home to home never keeps the place.** `js/app.js:441` excludes `home` on purpose (every focus has its own home page). Listed so the table is complete.
- Checked and fine: the thumb's first placement does not slide (focus.js:99-103); resize and font load re-place it (144-147); `destroy()` removes every listener (151-156).

---

### A4. Scroll memory for Back, Forward and reload

Each history entry gets a key in `history.state`. Scroll events write the offset under the key of the entry on screen. When a render finds a key it has seen before, it puts the page back there and keeps placing it for a second and a half, because lazy parts are still growing.

```mermaid
stateDiagram-v2
  [*] --> NoKey
  NoKey --> Keyed : render stamps a key into history state
  Keyed --> Recording : reader scrolls, entry on screen matches
  Recording --> Dirty : value changed
  Dirty --> Saved : 250 ms pass or page hidden or left
  Saved --> Recording : reader scrolls
  Keyed --> Restoring : render finds an older key with an offset above 4
  Restoring --> Recording : 1.6 s pass or reader touches the page
  Recording --> Skipping : address changed, new page not drawn yet
  Skipping --> Keyed : render
```

Where it lives:

- Key: `js/app.js:219-230`. Recording guard: 232-236. Look-up and restore: 546-548, 609-611.
- Store: `js/core/scroll-memory.js` (load 38-47, `set` 60-69 with a 60-entry cap, `flush` 49-54, hide and leave 72-79, `dispose` 81-88).
- Placer: `js/core/anchor.js:94-116`.

| state \ event | scroll | render (new entry) | render (Back or Forward) | reload | tab hidden | storage blocked |
|---|---|---|---|---|---|---|
| Keyed | Recording | Keyed | Restoring | key survives in history.state | flush | memory only (scroll-memory.js:27-29) |
| Recording / Dirty | same | Skipping then Keyed | Restoring | flushed by pagehide (76-77) | flush | memory only |
| Restoring | Recording (programmatic scrolls are recorded too) | stopped by teardown (app.js:493) | restarted | n/a | flush | same |

Findings

- **A4-1 [Low] The remembered offset of an entry is overwritten with 0 when the render does not restore.** `js/app.js:554` scrolls to the top after `state.entry` is set (548), so the scroll event that follows records 0 for that entry. On the normal path the placer (610) scrolls back and records the right value again. If the station fails to load (ErrorPanel) or the entry is a "no such place", the old offset is lost. Reproduce: scroll down a page, break the network, go Back to it, restore the network, reload. Fix: record nothing until `data-state` is `ready`, or skip the write when `backTo > 4` and the placer has not run.
- Checked and fine: scrolls between the address change and the render are skipped (232-236); a focus switch does not use the pixel offset (547, `!anchor`).

---

### A5. Menu drawer and the compact phone header

Two small shell machines. The drawer is open or closed and makes the page inert while open. The phone header is expanded or compact and follows scroll direction.

```mermaid
stateDiagram-v2
  state "Drawer closed" as Closed
  state "Drawer open, page inert" as Open
  [*] --> Closed
  Closed --> Open : menu button
  Open --> Closed : menu button
  Open --> Closed : Escape, focus back to the button
  Open --> Closed : pointer down outside
  Open --> Closed : a place link is chosen
  Open --> Closed : any render
  Open --> Closed : screen becomes wide
```

```mermaid
stateDiagram-v2
  state "Header expanded" as Expanded
  state "Header compact" as Compact
  [*] --> Expanded
  Expanded --> Compact : phone, scrolled down past 72 px
  Compact --> Expanded : scrolled up 48 px
  Compact --> Expanded : near the top or drawer open or not a phone
  Compact --> Expanded : keyboard focus in the hidden row
```

Where it lives:

- Drawer: `js/app.js:350-367` (state in `body[data-nav-open]`, `inert` 364), button 636-638, link click 642-648, Escape 649-651, outside pointer 652-654, wide screen 655-666, render 550, skip link 669-675, `stop()` 693.
- Header: `js/core/anchor.js:119-153` (rule 131-139, focus 142, cleanup 146-152). The settings popover closes when the header goes compact (`js/core/settings-menu.js:163-166`).

| state \ event | menu button | Escape | pointer outside | render | wide screen | focus switch key |
|---|---|---|---|---|---|---|
| Closed | Open | ignored (ok) | ignored (ok) | same | same | render |
| Open | Closed | Closed, focus to button | Closed | Closed | Closed | render, Closed |

Findings

- **A5-1 [Low] Escape closes the drawer and the settings popover together.** Both listen on `document` (`js/app.js:649`, `js/core/settings-menu.js:157`). They cannot both be open by pointer (each closes on a pointer down outside itself), but keyboard focus can open the popover and then Tab is trapped out of the drawer, so the double close is harmless. No fix needed.
- Checked and fine: the drawer cannot stay open with the page inert after a route change (550); `stop()` clears `inert` (693).

---

### A6. Theme

Three stored modes exist: follow the system, light, dark. The header button only flips between light and dark, so once a reader presses it the page stops following the system.

```mermaid
stateDiagram-v2
  state "Auto, system light" as AutoLight
  state "Auto, system dark" as AutoDark
  state "Chosen light" as Light
  state "Chosen dark" as Dark
  [*] --> AutoLight : nothing stored
  [*] --> AutoDark : nothing stored, system dark
  [*] --> Light : stored light
  [*] --> Dark : stored dark
  AutoLight --> AutoDark : system changes
  AutoDark --> AutoLight : system changes
  AutoLight --> Dark : toggle
  AutoDark --> Light : toggle
  Light --> Dark : toggle
  Dark --> Light : toggle
  Light --> AutoLight : setTheme auto, no button calls it
  Dark --> AutoDark : setTheme auto, no button calls it
```

Where it lives:

- Before first paint: `index.html` inline script (reads `mv:theme`).
- `js/core/theme.js`: `getTheme` 31-40, `setTheme` 71-93, `announce` 66-69 (fires `themechange` on `document`), `onThemeChange` 95-105, `initTheme` 117-137 (system listener 124-130), browser chrome colour 54-64.
- Toggle: `js/app.js:627-632`. Stations get the API through `ctx.theme` (`js/app.js:179`, 466). 19 files listen for `themechange`; canvases repaint, CSS-variable pages need nothing.

| state \ event | toggle click | system scheme changes | `storage` event from another tab | setTheme('auto') |
|---|---|---|---|---|
| Auto | Chosen (opposite of what shows) | other Auto state, `themechange` fired (125) | UNHANDLED [1] | same |
| Chosen | other Chosen | ignored (ok), attribute wins | UNHANDLED [1] | Auto |

[1] A second tab keeps its old theme until reload. Nothing listens for `storage`. Cosmetic.

Findings

- **A6-1 [Low] No way back to "follow the system" from the page.** `setTheme('auto')` exists (theme.js:77-83) but nothing calls it. Fix if wanted: a third state on the toggle, or a row in the settings popover.
- **A6-2 [Low] Two tabs drift apart.** See [1]. Fix: in `initTheme`, `window.addEventListener('storage', (e) => { if (e.key === 'mv:theme') { apply stored; announce } })`.
- Checked and fine: `themechange` is not fired at start (116); a listener that throws does not stop the others (97-101); `initTheme` is single-use until disposed (112-119, 132).

---

### A7. Reduced motion

There is no stored switch. The state is the system setting, read when needed. CSS shortens every transition and animation; each animated widget asks `prefersReducedMotion()` (or `matchMedia` itself) when it starts.

```mermaid
stateDiagram-v2
  state "Motion allowed" as Full
  state "Motion reduced" as Reduced
  [*] --> Full
  [*] --> Reduced : system asks for less motion
  Full --> Reduced : system setting changes
  Reduced --> Full : system setting changes
```

Where it lives:

- CSS: `css/theme.css:237-246` (every transition and animation set to 0.01 ms).
- `js/core/theme.js:107-110`. Readers of the query at call time: `js/core/rich.js:199-201`, `js/stations/bank.js:133`, `js/core/domaincolor.js:361-363`, `js/stations/roots.js:618`, `js/stations/principal-root.js:429`, and others.
- Listeners for a change while the page is open: `js/core/media.js:399-404` (a playing film stops), `js/core/explainer.js:570-571`, `js/core/three-view.js:1506`, `js/stations/lab.js:2411`.

| consumer \ event | setting turns on while idle | setting turns on mid-animation | setting turns off |
|---|---|---|---|
| CSS transitions | applied at once | cut short | applied at once |
| Film player (`media.js`) | button reads "Next step" | paused where it is (`noteMotion`, media.js:180-187) | button reads "Play" |
| Domain-colouring drift (`domaincolor.js:389-403`) | no loop starts | UNHANDLED [1] | loop starts at the next render |
| Widgets that read once per action | next action obeys | the running tween finishes | next action obeys |

[1] The rAF loop checks `destroyed`, `gpuOn`, `richActive()` and `isConnected`, not `still()`. A drift that is running keeps running until the next `render()`.

Findings

- **A7-1 [Low] The rich-mode colour drift does not stop when the setting changes mid-visit.** `js/core/domaincolor.js:391`. Fix: add `|| still()` to the stop test in `tick`.
- **A7-2 [Low, known] Measuring a style in the same tick as setting it reads a stale value under reduced motion** because the 0.01 ms transition has not run (`css/theme.css:243`; listed in the handoff).

---

### A8. Settings popover ("Picture and sound")

A small popover with two switches, a volume slider and a three-way beat choice. It is open or closed; inside it the rich switch can be unknown, available or unavailable, and the sound rows show only while sound is on.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open : button
  Open --> Closed : button
  Open --> Closed : Escape
  Open --> Closed : pointer down outside
  Open --> Closed : focus leaves the popover
  Open --> Closed : hashchange
  Open --> Closed : phone header goes compact
  state Open {
    [*] --> Probing
    Probing --> RichAvailable : WebGPU or WebGL2 found
    Probing --> RichUnavailable : neither found
    RichAvailable --> RichAvailable : rich switch pressed, mode flips
    RichUnavailable --> RichUnavailable : rich switch pressed, ignored
    --
    [*] --> SoundOff
    SoundOff --> SoundOn : sound switch, the click unlocks audio
    SoundOn --> SoundOff : sound switch
    SoundOn --> SoundOn : volume or beat changed
  }
```

Where it lives (all `js/core/settings-menu.js`):

- Open and close: 149-155; triggers 156-160; compact header 163-166; dispose 169-173.
- Rich row: `syncRich` 87-97, probe 118, click 122-126 (disabled check 123).
- Sound row: `syncSound` 98-105, click 127-131, volume 132-133, beat radios 134-143, tip 144-147.

| state \ event | button | Escape | outside pointer | hashchange | rich click | sound click | mode changed elsewhere |
|---|---|---|---|---|---|---|---|
| Closed | Open | ignored (ok) | ignored (ok) | same | n/a | n/a | rows synced (119-120) |
| Open, probing | Closed | Closed | Closed | Closed | mode flips; may flip back when the probe says no GPU (render-mode.js:76) | on or off | synced |
| Open, available | Closed | Closed | Closed | Closed | mode flips | on or off | synced |
| Open, unavailable | Closed | Closed | Closed | Closed | ignored (ok) | on or off | synced |

Findings

- **A8-1 [Low] The note under "Rich graphics" names the backend the probe found, not the one in use.** `syncRich` (93-95) reads `gpuSupport()`. If WebGPU started and then failed (`failBackend('webgpu')`, `js/gpu/device.js:36-39, 56`), pictures are drawn with WebGL2 or on the CPU while the note still says "drawn with WebGPU". Fix: ask `getBackend()` from `js/gpu/device.js` when the popover opens and write that name, or "not available right now" when it answers `null`.
- **A8-2 [Low] `setSoundOn(true)` reports "on" even with no Web Audio.** `js/core/sound.js:182-197` sets `on` before `ensure()` can fail (105-106). The switch shows on and nothing sounds. Old browsers only. Fix belongs to the owner of `sound.js`.
- Checked and fine: focus returns to the button on Escape (157); the popover cannot stay marked open while scrolled away on a phone (163-166).

---

### A9. Render mode and which backend draws

The reader's choice is `standard` or `rich`. Rich pictures try WebGPU, then WebGL2, then fall back to the CPU. A backend that fails is struck off for the visit. The testing switches `?gpu=webgl2`, `?gpu=none` and `?gpu=webgpu` narrow what the probe reports.

```mermaid
stateDiagram-v2
  state "Standard, CPU and three.js" as Standard
  state "Rich, probing" as Probing
  state "Rich on WebGPU" as OnWebGPU
  state "Rich on WebGL2" as OnWebGL2
  state "Rich chosen, drawn on the CPU" as RichOnCpu
  [*] --> Standard : nothing stored
  [*] --> Probing : stored rich
  Standard --> Probing : switch on
  Probing --> OnWebGPU : adapter and device found
  Probing --> OnWebGL2 : no WebGPU, WebGL2 context found
  Probing --> Standard : neither found, for this visit only
  OnWebGPU --> OnWebGPU : device lost, new device, fewer than 3 losses
  OnWebGPU --> OnWebGL2 : pipeline fails or third loss
  OnWebGL2 --> OnWebGL2 : context lost, new canvas
  OnWebGL2 --> RichOnCpu : context cannot be made
  OnWebGPU --> RichOnCpu : WebGPU fails and no WebGL2
  OnWebGPU --> Standard : switch off
  OnWebGL2 --> Standard : switch off
  RichOnCpu --> Standard : switch off
```

Where it lives:

- Choice: `js/core/render-mode.js:23-26` (load, stamp `data-render`), `apply` 31-38, `setRenderMode` 40-42, subscribers 44-47.
- Probe: 56-80 (override 49-54, WebGPU 63-65, WebGL2 66-75, saved rich with no GPU falls back 76).
- Backend choice and strike-off: `js/gpu/device.js:20-25`, `failBackend` 36-39. Shared device and loss counting: 46-67 (loss 53-58, three strikes 56).
- One view: `js/gpu/view.js:62-93` (WebGPU try 68-81, WebGL2 try 82-91, `onLost` once 66-67).
- Context loss: `js/gpu/view-webgl.js:221-223`; context handed back on destroy 380-395. WebGPU view death: `js/gpu/view-webgpu.js:247, 361-367`.
- Consumers: `js/core/domaincolor.js:356-410` (through `js/gpu/shared.js`), `js/stations/flow.js:473-680, 1527` (own view, rebuild with a ticket), `js/stations/volume.js:1120-1127`, `js/xlab/tank.js:18`.
- Standard mode's own WebGL (three.js) handles loss separately: `js/core/three-view.js:1934-1935, 2012-2025`.

| state \ event | switch flipped | device or context lost | pipeline or shader fails | probe says no GPU | tab hidden |
|---|---|---|---|---|---|
| Standard | Probing | ignored (ok) for the GPU layer; three.js restores itself | n/a | stays Standard, switch disabled | n/a |
| Probing | Standard | n/a | n/a | Standard for the visit, stored choice kept (76) | same |
| OnWebGPU | Standard | view dies, owner rebuilds; third loss strikes WebGPU | WebGPU struck, WebGL2 next (view.js:75-79) | n/a | rAF stops |
| OnWebGL2 | Standard | view dies, owner rebuilds | function drawn on the CPU; twice and it is marked unusable (shared.js:75) | n/a | rAF stops |
| RichOnCpu | Standard | n/a | n/a | n/a | n/a |

Findings

- **A9-1 [Med] `data-render="rich"` and the switch stay on when every backend has failed.** After `failBackend` empties the list, `getBackend()` answers `null` and pictures fall to the CPU, but `mode` stays `rich` (`js/core/render-mode.js:31-38` is never told). The Fluid page says so in its own hint (`js/stations/flow.js:687-688`); the Mapping Lab and the settings popover do not. CSS keyed on `data-render="rich"` still applies. Fix: `device.js` gains `onBackendChange(cb)`, fired from `failBackend`; `settings-menu.js` re-syncs on it (see A8-1).
- **A9-2 [Low] Rich turned on before the probe answers is undone without a word when there is no GPU.** `apply('standard', false)` at 76 fires subscribers, so the switch flips back, but nothing explains why until the note text updates (settings-menu.js:94). Acceptable.
- Checked and fine: the probe hands its WebGL context back at once (72-73); the override is read from the query first, then storage (51-52).

---

### A10. GPU views: the shared painter, one field view, the colouring drift

Three layered machines. A field view is alive until it is destroyed or its device or context is lost. The shared painter owns one hidden view for every domain colouring on the page and restarts it up to five times. Each domain-colouring canvas runs a slow drift loop while it shows a GPU picture.

```mermaid
stateDiagram-v2
  state "No shared view" as NoView
  state "Shared view starting" as Starting
  state "Shared view ready" as ViewReady
  state "Shader building for this function" as Building
  state "Function marked unusable" as Unusable
  state "Painter broken for the visit" as Broken
  [*] --> NoView
  NoView --> Starting : first paint in rich mode
  Starting --> ViewReady : view made, callers woken
  Starting --> Broken : no backend started
  ViewReady --> Building : function not compiled yet
  Building --> ViewReady : built, caller woken
  Building --> Unusable : build failed twice
  ViewReady --> NoView : device or context lost
  NoView --> Broken : five restarts used up
  Unusable --> [*] : that function is drawn on the CPU
  Broken --> [*] : everything is drawn on the CPU
```

```mermaid
stateDiagram-v2
  state "CPU picture" as Cpu
  state "Waiting for the GPU, CPU picture shown" as Waiting
  state "GPU picture, drifting" as Drift
  state "GPU picture, still" as Still
  [*] --> Cpu : standard mode
  Cpu --> Waiting : rich mode on, render
  Waiting --> Drift : painter says drawn
  Waiting --> Cpu : painter says no
  Drift --> Drift : every 40 ms while on screen
  Drift --> Waiting : a paint fails, render again
  Drift --> Cpu : rich mode off
  Waiting --> Still : drawn, reduced motion
  Still --> Cpu : rich mode off
  Drift --> [*] : destroy or canvas removed
  Cpu --> [*] : destroy
```

Where it lives:

- Shared painter: `js/gpu/shared.js` (state 15-23, `start` 25-35 with the loss handler at 30, restart cap 63-65, wake 67, build and strikes 70-77, draw and copy 86-109).
- Field view: `js/gpu/view.js:117-171` (`destroyed` 106, 166-171; `render` refuses when destroyed, not compiled or backend not ready 147).
- Pipeline caches of eight: `js/gpu/view-webgpu.js:280-282`, `js/gpu/view-webgl.js:311-313`.
- Colouring: `js/core/domaincolor.js` (`richPaint` 366-379, lazy import 373-376, `setGpu` and the drift loop 381-403, mode change 405-409, destroy 427-437).
- Flow's own stage: `js/stations/flow.js:473-500` (stage), 653-680 (`rebuild` with `stageToken`), unmount 1538-1549.

| state \ event | render() | mode off | view lost | shader fails | canvas removed | destroy() | tab hidden |
|---|---|---|---|---|---|---|---|
| Cpu | Cpu or Waiting | same | n/a | n/a | idle | destroyed | n/a |
| Waiting | CPU picture drawn in full, then woken | Cpu | restart (shared.js:61-68) | Cpu for that function after two tries | wake finds `renders` and repaints off-page [1] | destroyed | same |
| Drift | Drift | Cpu, loop cancelled (385-387) | Waiting, then Drift again | Cpu | loop stops at the next frame (391) | destroyed | rAF paused by the browser |
| Still | Still | Cpu | next render restarts | Cpu | idle | destroyed | same |

[1] UNHANDLED in part: a canvas that left the page without `destroy()` keeps its `onRenderModeChange` subscription (405) and is repainted on every mode change. See A10-3.

Findings

- **A10-1 [Med, resource] The drift loop keeps a requestAnimationFrame running for every rich canvas that is off screen.** `js/core/domaincolor.js:390-403`: when the canvas is not "seen" the loop still re-arms every frame and calls `getBoundingClientRect()` every 40 ms. On a long page with several pictures that is constant work while the reader looks elsewhere. Fix: use one `IntersectionObserver` per canvas to start and stop the loop (stop on `isIntersecting === false`, start again on true), and drop the rect test.
- **A10-2 [Low, unverified in practice] A loss that lands before the shared view is stored leaves a dead view in place for the whole visit.** `js/gpu/shared.js:30`: the handler runs `if (view === v)`, but `view = v` is only set later in `starting.then` (65). If the context dies in between, nothing clears it; every later `paint` finds a dead view, each build fails twice and each function is marked unusable (75), so rich mode silently draws on the CPU. Fix: keep a `lost` flag in `start()`; set it in the handler; after `createFieldView` returns, `if (lost) { v.destroy(); continue; }`.
- **A10-3 [Low] A domain-colouring canvas dropped without `destroy()` stays subscribed to mode changes.** `js/core/domaincolor.js:405-409` guards only on `destroyed` and `renders`. Each such canvas is a retained closure and a wasted CPU render per mode flip. Fix: add `|| !canvas.isConnected` to the guard at 406 and call `stopMode()` there.
- **A10-4 [Low, unverified] More than eight different functions on one page thrash the shader cache in rich mode.** Both backends evict the oldest of eight entries. The shared view serves every canvas, and each visible canvas repaints 25 times a second, so a ninth function forces a rebuild on every round. No page was confirmed to show nine at once. Fix if it is ever seen: raise the cap to 16 or evict least recently used.
- **A10-5 [Low] WebGPU loss between device and subscription is missed.** `js/gpu/view.js:70-74` subscribes to `onDeviceLost` after the pipelines are built. A loss in that window never fires `onLost`; the view draws nothing and nobody rebuilds. Fix: subscribe before `createWebGPUView` and unsubscribe in the catch.
- **A10-6 [Low] Concurrent shader builds share one WebGPU error-scope stack.** `js/gpu/view-webgpu.js:269-283` pushes a validation scope, awaits, then pops. Two builds running together (the shared painter starts one per function, `shared.js:70-76`) can pop each other's scope, so a failure may be blamed on the wrong function. Effect: one extra CPU fallback or one extra retry. Fix: chain `setFunction` calls on a promise queue.
- Checked and fine: a view that fails over from WebGPU returns `null` so the caller retries on a fresh canvas (view.js:79, shared.js:26-33, flow.js:660-663); flow's `rebuild` drops a stage that arrives after unmount or after a newer rebuild (flow.js:658, 662, 667); WebGL contexts are given back on destroy (view-webgl.js:391-393).

---

### A11. Sound engine: the switch and the audio context

Two things combine: the reader's switch (off or on, stored) and the browser's audio context (none yet, suspended, running). The context is made at the first sound, not at the switch. A page that loads with sound already on has a suspended context until the first touch. Hiding the tab fades the master and suspends after 400 ms.

```mermaid
stateDiagram-v2
  state "Off, no context" as OffNone
  state "Off, context running at zero gain" as OffRunning
  state "On, no context yet" as OnNone
  state "On, context suspended, waiting for a touch" as OnWaiting
  state "On, running" as OnRunning
  state "On, tab hidden, fading" as HiddenFading
  state "On, tab hidden, suspended" as HiddenAsleep
  [*] --> OffNone : nothing stored
  [*] --> OnNone : stored on
  OffNone --> OnRunning : switch on, the click unlocks audio
  OnNone --> OnWaiting : first cue or voice before any touch
  OnNone --> OnRunning : first cue after a touch
  OnWaiting --> OnRunning : pointer down, pointer up or key
  OnRunning --> OffRunning : switch off, master ramps to zero, voices released
  OffRunning --> OnRunning : switch on, voices rebuilt
  OnRunning --> HiddenFading : tab hidden
  HiddenFading --> HiddenAsleep : 400 ms pass
  HiddenFading --> OnRunning : tab shown
  HiddenAsleep --> OnRunning : tab shown
  OffRunning --> OffRunning : tab hidden then shown, see A11-2
```

Where it lives (all `js/core/sound.js`, read-only for this audit):

- Switch: `on` 49-51, `setSoundOn` 182-197, subscribers 205-208. Volume 199-203.
- Context: `ensure` 103-146 (graph 108-135, one-time hooks 136-144), `ready` 171-180, master target 98-101, ramp 148-153.
- Tab hidden: `onVisibility` 155-169.
- Stereo mode: 399-406 (live voices re-route), subscribers 408-411.
- Cues: `note` 213-256 (cap of 28 live notes at 214), `cue` 280-299 (tick throttle 286-290).

| state \ event | switch | cue() | voice.set() | tab hidden | tab shown | first touch | context interrupted (iOS) |
|---|---|---|---|---|---|---|---|
| OffNone / OffRunning | On | ignored (ok) | wanted values stored, silent | fade, suspend | not resumed while off (163) | n/a | n/a |
| OnNone | Off | context made, notes scheduled [1] | voice built | n/a | n/a | n/a | n/a |
| OnWaiting | Off | notes pile up [1] | built on a sleeping context | fade | resume tried | OnRunning | n/a |
| OnRunning | OffRunning | plays | follows | HiddenFading | n/a | same | UNHANDLED [2] |
| HiddenFading / HiddenAsleep | Off | notes pile up [1] | follows silently | same | OnRunning | n/a | n/a |

[1] UNHANDLED: see A11-1. [2] UNHANDLED: see A11-3.

Findings

- **A11-1 [Med] Cues asked for while the context is asleep all play together when it wakes.** `cue()` (280-299) and `note()` (213-256) schedule at `ctx.currentTime + 0.012`. While the context is suspended (before the first touch on a page that loads with sound on, or while the tab is hidden) `currentTime` does not move, so every cue gets the same start time. `live` only falls in `onended`, which cannot fire, so up to 28 notes queue. On the first touch or when the tab comes back they sound at once, at full master gain in the first case. Reproduce: turn sound on, reload, let any page that cues on its own run (a looping moment, a morph on autoplay), then click. Fix (for the owner of `sound.js`): in `cue()`, after `ready()`, `if (ctx.state !== 'running') return;`.
- **A11-2 [Med, resource] Turning sound off never suspends the context.** `setSoundOn(false)` (191-194) ramps the master to zero and releases the voices, but the context stays `running`, so the audio thread keeps rendering silence for the rest of the visit. On phones this costs battery and can keep the audio session. Fix: after the ramp (about 200 ms) call `ac.suspend()` when `!on`; `ready()` already resumes.
- **A11-3 [Med on iOS, unverified on a device] An interrupted context is not resumed.** Safari reports `interrupted` after a call or Siri. `ready()` (175) and the wake handler (140) test only for `suspended`. Sound stays dead until the tab is hidden and shown again (`onVisibility` does resume, 164). Fix: test `ctx.state !== 'running'`.
- **A11-4 [Low] A stereo voice past the cap is not started when a place frees.** `build()` returns at 485 and nothing retries; the voice starts only at its next `set()` (569). A probe that is fed every frame recovers at once; a held voice that is not fed stays silent. Fix: on `release`, wake the first waiting voice.
- **A11-5 [Low] The cap can be passed for a moment.** `release` lowers `stereoLive` at once (535) while the old voice still fades for about 0.26 s, so a seventh voice can sound over the tail. The shared gain is recomputed from the count, so the level can jump slightly.
- **A11-6 [Low] Chromium logs "The AudioContext was not allowed to start" when a page that loads with sound on cues before a touch.** `ensure()` at 107. It is a console warning, not an error; expect it in the error sweep.
- Checked and fine: nothing throws (every public entry is wrapped); a quick hide and show inside 400 ms cancels the suspend (159); voices are rebuilt when the switch comes back on (190); stations that hold a voice stop it on unmount (`js/stations/flow.js:1542`).

---

### A12. Held voices and probes

A voice is a handle that outlives its audio nodes. While sound is off the handle stores what it wants and has no nodes. When sound comes on the engine wakes every live handle. A probe owns at most one stereo voice and adds a rest state.

```mermaid
stateDiagram-v2
  state "Handle, no nodes" as Silent
  state "Sounding" as Sounding
  state "Waiting for a free place" as Waiting
  state "Fading, nodes on their way out" as Fading
  [*] --> Silent : made while sound is off
  [*] --> Sounding : made while sound is on
  [*] --> Waiting : stereo voice made at the cap
  Silent --> Sounding : sound switched on
  Silent --> Sounding : set while sound is on
  Waiting --> Sounding : set after a place frees
  Sounding --> Sounding : set, values glide
  Sounding --> Sounding : stereo mode changed, re-routed
  Sounding --> Silent : sound switched off
  Sounding --> Fading : stop
  Silent --> Stopped : stop
  Waiting --> Stopped : stop
  Fading --> Stopped : oscillators end
  Stopped --> [*]
```

Where it lives:

- Plain voice: `js/core/sound.js:305-395` (`build` 315-345, `release` 347-360, `set` 368-384, `stop` 385-390, registry 76, 392).
- Stereo voice: 434-584 (cap 485, `build` 483-529, `release` 531-546, `reroute` 551, `set` 555-573, `stop` 574-579).
- Probe: `js/core/probe.js:134-254` (voice made lazily 204, dropped 169-171, `rest` 217-226, `destroy` 245-250).
- Users: `js/stations/flow.js:804`, `js/stations/volume.js:598`, `js/xlab/binaural.js:218`.

| state \ event | set() | stop() | sound on | sound off | stereo mode change | tab hidden |
|---|---|---|---|---|---|---|
| Silent | stored; builds if sound is on | Stopped | Sounding | same | same | same |
| Waiting | builds if a place is free | Stopped | tries again (190) | same | same | same |
| Sounding | glides | Fading | same | Silent | re-routed if mode is auto | master fades, context suspends |
| Fading | ignored (stopped) | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) | tail finishes on resume |
| Stopped | ignored (ok) | ignored (ok) | not in the registry | same | same | same |

Findings

- **A12-1 [Low] A station that forgets `stop()` leaves a handle in the registry for good.** `voices` (sound.js:76) only shrinks in `stop()`. The handle is woken on every "sound on" and would sound with no page behind it. The three users were checked and all stop on unmount. A guard would need a weak link to an element; not proposed.
- See A11-4 and A11-5 for the stereo cap.

---

### A13. Reveal ladder and the two buttons under a step

A problem card shows its rungs one click at a time. "Show all" jumps to the end and "Hide" goes back to none. Under a step, "See it move" and "Watch the algebra" open one player at a time; the player is imported on the first press, and a ticket drops an import that arrives after a second press.

```mermaid
stateDiagram-v2
  state "Nothing shown" as None
  state "Some rungs shown" as Some
  state "All shown" as All
  [*] --> None
  [*] --> Some : opened from a deep link
  None --> Some : next
  Some --> Some : next
  Some --> All : next on the last rung
  None --> All : show all
  Some --> All : show all
  Some --> None : hide
  All --> None : hide
```

```mermaid
stateDiagram-v2
  state "Both closed" as Closed
  state "Loading the motion player" as LoadMove
  state "Motion open" as Move
  state "Loading the algebra player" as LoadAlg
  state "Algebra open" as Alg
  state "Could not load" as Failed
  [*] --> Closed
  Closed --> LoadMove : See it move
  Closed --> LoadAlg : Watch the algebra
  LoadMove --> Move : import and mount finish
  LoadAlg --> Alg : import and mount finish
  LoadMove --> Failed : import or mount fails
  LoadAlg --> Failed : import or mount fails
  LoadMove --> Closed : same button again
  LoadAlg --> Closed : same button again
  Move --> Closed : same button again
  Alg --> Closed : same button again
  Move --> LoadAlg : other button
  Alg --> LoadMove : other button
  LoadMove --> LoadAlg : other button
  LoadAlg --> LoadMove : other button
  Failed --> Closed : same button again
```

Where it lives:

- Ladder: `js/core/reveal.js:36-76` (`shown` 44, `show` 64-69, buttons 70-72, `data-shown` 62). Rungs: 79-108. Card: 113-151 (tick 124-128). `focusCard` 226-233.
- Step extras: `js/core/step-extras.js:44-104` (`open`, `handle`, `ticket` 54-56; `close` 59-66; `show` 68-93; ticket checks 78, 82, 86, 89).
- Players clean themselves up when dropped from the page: `js/motion/index.js:190-191`, `js/morph/player.js:372-373`.

| state \ event | next | show all | hide | See it move | Watch the algebra | card removed from the page |
|---|---|---|---|---|---|---|
| None / Some / All | one more rung | All | None; open players inside are dropped [1] | n/a | n/a | n/a |
| Closed | n/a | n/a | n/a | LoadMove | LoadAlg | same |
| Loading | n/a | n/a | n/a | Closed or other load; late import dropped (78, 82) | same | late mount lands in a detached host [2] |
| Open | n/a | n/a | n/a | Closed or switch; `destroy()` called (61) | same | no `destroy()` call [1] |
| Failed | n/a | n/a | n/a | Closed | LoadAlg | same |

[1] Not a leak today: "Hide" (`reveal.js:66`) and a station unmount remove the rungs without calling the player's `destroy()`, but both players notice they are detached and destroy themselves at their next frame or observer callback. The `stepExtras` closure keeps `handle` until it is collected with the card.
[2] The ticket does not change when the card is removed, so a slow import still mounts into a host that is off the page. The player's own detached check then stops it.

Findings

- **A13-1 [Low] `stepExtras` has no teardown and relies on the players noticing they are detached.** `js/core/step-extras.js:44-104` returns only the element. If a player is paused and off screen when its card is removed, cleanup waits for the next observer callback. Fix: have `show()` check `root.isConnected` after each await (lines 78, 82, 86) and return, destroying `made`, when it is false.
- **A13-2 [Low] The same problem ticked in two cards on one page does not sync.** `problemCard` (reveal.js:124-128) writes the store but no card subscribes. The homework fold and the bank never show the same problem on one page today.
- **A13-3 [Low, a11y] `aria-live="polite"` on the whole rung list** (reveal.js:38) makes "Show all" read every step aloud. Consider announcing only the count.
- Checked and fine: a second press during a slow import closes cleanly (69, 78); a failed load leaves a message and the button can be pressed again (88-92).

---

### A14. Problem Index, the Bank list and the homework fold

Three page-level card machines. The Problem Index keeps a set of open answers and a two-step "Clear all ticks". The Bank draws its list in batches under a draw ticket and has a list view and a one-at-a-time view. The homework fold builds its cards the first time it opens.

```mermaid
stateDiagram-v2
  state "Answer hidden" as Hidden
  state "Answer shown" as Shown
  [*] --> Hidden
  Hidden --> Shown : Show the answer, built on first use
  Shown --> Hidden : Hide the answer
  Shown --> Hidden : Hide all
```

```mermaid
stateDiagram-v2
  state "Clear button resting" as Rest
  state "Clear button armed" as Armed
  [*] --> Rest
  Rest --> Armed : first click
  Armed --> Rest : second click, ticks cleared
  Armed --> Rest : timeout
```

```mermaid
stateDiagram-v2
  state "Bank list, drawing in batches" as Drawing
  state "Bank list, all drawn" as Drawn
  state "Bank, one at a time" as One
  [*] --> Drawing
  Drawing --> Drawn : queue empty
  Drawing --> Drawing : filter changed, new ticket
  Drawn --> Drawing : filter changed
  Drawing --> One : view switch
  Drawn --> One : view switch
  One --> Drawing : view switch
  One --> One : previous, next or random
```

Where it lives:

- Problem Index (`js/stations/problems.js`): `setOpen` 457-482, hide all 489-491, armed clear 513-532 (`armed`, `armTimer` 296-297), unmount 705-716 (clears the timer, the rAF and the resize listener), late homework list guarded by `alive` 642-655.
- Bank (`js/stations/bank.js`): ticket and queue 341-342, batches 411-421 (cleanup 421), one-at-a-time 424-433, view switch 490-498, search debounce 479-481, address kept in step by `replaceState` 585-587, focus-switch hook 536-575, unmount 582.
- Homework fold (`js/core/homework.js`): mounted once per section 54, built on first open 73-84, opened for a short page or a linked card 91-92.

| state \ event | reveal click | hide all | filter change | focus switch | unmount | resize |
|---|---|---|---|---|---|---|
| Index: Hidden | Shown | same | card may hide, state kept | remount | cleaned | n/a |
| Index: Shown | Hidden | Hidden | card may hide while open, stays in `openIds` | remount, all closed | cleaned | scroll hint recomputed |
| Index: Armed | same | same | stays armed | remount | timer cleared (710) | same |
| Bank: Drawing | card ladder | n/a | new ticket, old batch loop stops (414) | hook captures; restore throws [1] | ticket bumped, timer cleared (421) | n/a |
| Bank: One | card ladder | n/a | redraw | hook captures; restore throws [1] | cleaned | n/a |

[1] See A3-1.

Findings

- **A14-1** is A3-1 (the Bank's restore hook throws, `js/stations/bank.js:558, 572`). It is the one clear bug in this slice.
- **A14-2 [Low] The Bank rewrites the address with `replaceState` (585-587), so the router's `state.route` goes stale.** The router knows this and reads the live hash on a focus switch (`js/app.js:435`). `view.dataset.route` stays at the mount-time value; nothing reads it for logic. No fix needed.
- Checked and fine: the Index's late homework import does nothing after unmount (643); the Bank's batch loop cannot draw into a list that a newer filter replaced (414).

---

### A15. Watch panels and the film player

Each station may get a "Watch" block of closed folds. A fold builds its player the first time it opens. A film opens on its finished last frame; Play runs it from the start. Under reduced motion the same button steps from beat to beat.

```mermaid
stateDiagram-v2
  state "Fold closed, nothing built" as Unbuilt
  state "At the last frame, not watched" as Fresh
  state "Playing" as Playing
  state "Paused part way" as Paused
  state "At the last frame, watched" as Done
  state "Destroyed" as Dead
  [*] --> Unbuilt
  Unbuilt --> Fresh : fold opened, film loaded
  Fresh --> Playing : play, starts from zero
  Fresh --> Paused : step under reduced motion, or scrub
  Playing --> Paused : pause
  Playing --> Paused : fold closed
  Playing --> Paused : reduced motion turned on
  Playing --> Paused : scrub
  Playing --> Done : reaches the end
  Paused --> Playing : play
  Paused --> Paused : step or scrub
  Paused --> Done : step past the last beat
  Done --> Playing : play again
  Done --> Paused : step, back to the first beat
  Fresh --> Dead : section leaves the page
  Playing --> Dead : section leaves the page
  Paused --> Dead : section leaves the page
  Done --> Dead : section leaves the page
```

Where it lives (all `js/core/media.js`):

- Block and self-unmount: `mountMedia` 539-580 (connected check 540, once per section 541, observer 575-577). Called from `js/app.js:593`.
- Fold: 210-237 (build on first open 224).
- Film player: 95-193 (`t`, `playing`, `watched`, `dead` 100-103; `play` 125-141; `pause` 119-124; `step` 142-154; `toggle` 155-159; `scrub` 169-178; `noteMotion` 180-187; `destroy` 188-192). Clock: 66-92 (a gap over 250 ms moves nothing).
- Film frame: ready 476-510, theme 407-412, reduced-motion listener 399-404, destroy 525-534.
- Video: 240-285 (pause on close 277-278, source dropped on destroy 280-283, error panel 272-275).

| state \ event | button | scrub | fold closed | reduced motion on | tab hidden | section removed | film fails to load |
|---|---|---|---|---|---|---|---|
| Unbuilt | n/a | n/a | n/a | n/a | n/a | folds destroyed | n/a |
| Fresh | Playing (or first beat) | Paused | same | label changes | same | Dead | error text |
| Playing | Paused | Paused | Paused | Paused | clock holds, still "playing" [1] | Dead | n/a |
| Paused | Playing (or next beat) | Paused | same | label changes | same | Dead | n/a |
| Done | Playing from zero (or first beat) | Paused | same | label changes | same | Dead | n/a |

[1] Fine: the clock ignores long gaps (76), so the film continues from the same frame when the tab returns; the rAF itself is paused by the browser.

Findings

- No bugs found. Two notes. A video that fails shows the error text with no retry (272-275); a reload is the way back. `mountMedia` is called without a router ticket (`js/app.js:593`) and relies on `section.isConnected` (540); that is sound because a superseded section has already been removed from `#view` (551).

---

### Part A ranked findings

| # | Sev | Where | What | Editable here |
|---|---|---|---|---|
| A3-1 | High (Bank) | `js/stations/bank.js:558, 572` | `const off` shadows the cleanup array; the focus-switch restore throws, two placers fight, timers and listeners are not registered | yes |
| A11-1 | Med | `js/core/sound.js:280-299, 213-256` | cues queued on a sleeping context all sound at once on wake | no (sound.js) |
| A1-1 | Med | `js/app.js:512-530` | dead old page stays visible during the homework redirect import | yes |
| A10-1 | Med | `js/core/domaincolor.js:390-403` | rich drift loop polls every frame for off-screen canvases | yes |
| A11-2 | Med | `js/core/sound.js:191-194` | context never suspended when sound is switched off | no |
| A11-3 | Med (iOS) | `js/core/sound.js:140, 175` | `interrupted` context not resumed (unverified on a device) | no |
| A9-1 / A8-1 | Med | `js/core/render-mode.js:31-38`, `js/core/settings-menu.js:93-95`, `js/gpu/device.js:36-39` | switch and note say rich or WebGPU after the backends failed | yes |
| A1-3 | Med | `js/app.js:612-620` | a mount that throws leaks its listeners (contract issue) | stations |
| A10-2 | Low | `js/gpu/shared.js:30, 65` | loss before the shared view is stored leaves a dead view | yes |
| A10-3 | Low | `js/core/domaincolor.js:405-409` | dropped canvas stays subscribed to mode changes | yes |
| A10-5 | Low | `js/gpu/view.js:70-74` | device loss during pipeline build is missed | yes |
| A1-4 | Low | `js/app.js:476` | stale scroll hook from a superseded mount | yes |
| A1-5 | Low | `js/app.js:682` | bare async `render()` on hashchange | yes |
| A4-1 | Low | `js/app.js:548-554` | remembered offset overwritten with 0 when a Back render fails | yes |
| A7-1 | Low | `js/core/domaincolor.js:391` | drift ignores a reduced-motion change mid-visit | yes |
| A13-1 | Low | `js/core/step-extras.js:78-86` | no connected check after the import | yes |
| A6-1, A6-2 | Low | `js/core/theme.js` | no way back to auto; tabs do not sync | yes |
| A11-4, A11-5 | Low | `js/core/sound.js:485, 535` | stereo cap: waiting voice not woken; brief overshoot | no |
| A10-4, A10-6 | Low, unverified | `js/gpu/view-webgpu.js:269-283`, `js/gpu/view-webgl.js:311` | shader cache of eight; shared error-scope stack | yes |
<!-- Fragment B of state-machines.md. Read from the code on branch unified-map (e2b6901). Line numbers are for that commit.
     js/stations/algebra.js, js/stations/mindmap.js, js/mindmap/** and js/map/** were read-only for this audit and are being
     rewritten by other agents, so their line numbers will drift first. -->

## Players and maps

Severity tags: **[High]** the reader is stuck or loses work, **[Med]** a visible wrong state the reader can get out of, **[Low]** a leak, a rare race or a cosmetic slip. "Unverified" means it was reasoned from the code and not reproduced in a browser.

---

### B1. The moment player ("See it move")

One player is a clock over a scene. It has two modes: `loop` (a short stretch around the moment, forward then back) and `whole` (the whole animation once, then a short hold, then back to the loop). On top of the mode sits a frozen flag, and three gates that stop the clock without changing what the buttons say: off screen, tab hidden, reduced motion. There is no explicit state variable: the state is `state.mode`, `state.frozen`, `state.hold`, `state.visible`, `raf`, `mounted` and `dead` together.

```mermaid
stateDiagram-v2
    [*] --> Missing: no spec or no scene
    [*] --> LoopPlaying: mount
    [*] --> LoopFrozen: mount with reduced motion or autoplay false
    state "Loop, playing" as LoopPlaying
    state "Loop, frozen" as LoopFrozen
    state "Whole, playing" as WholePlaying
    state "Whole, frozen" as WholeFrozen
    state "Whole, holding at the end" as WholeHold
    state "Gated (off screen or tab hidden)" as Gated
    state "Dead" as Dead

    LoopPlaying --> LoopFrozen: Freeze, canvas click, Space, scrub inside window
    LoopFrozen --> LoopPlaying: Play, canvas click, Space, speed button
    LoopPlaying --> WholePlaying: Play the whole thing
    LoopFrozen --> WholePlaying: Play the whole thing
    LoopPlaying --> WholeFrozen: scrub or step outside window
    LoopFrozen --> WholeFrozen: scrub or step outside window
    WholePlaying --> WholeFrozen: Freeze, scrub, step
    WholeFrozen --> WholePlaying: Play, speed button
    WholePlaying --> WholeHold: t reaches the end
    WholeHold --> LoopPlaying: 0.9 s pass
    WholePlaying --> LoopPlaying: Back to the moment, Home
    WholeFrozen --> LoopFrozen: Back to the moment, Home (still frozen)
    LoopPlaying --> Gated: leaves the screen or tab hidden
    WholePlaying --> Gated: leaves the screen or tab hidden
    Gated --> LoopPlaying: back in view
    Gated --> WholePlaying: back in view
    LoopPlaying --> Dead: destroy or root left the page
    LoopFrozen --> Dead: destroy or root left the page
    WholePlaying --> Dead: destroy or root left the page
    WholeFrozen --> Dead: destroy or root left the page
    Gated --> Dead: destroy
    Missing --> [*]: destroy
    Dead --> [*]
```

**Where it lives** (all `js/motion/index.js` unless said)

- State record: `:95-98` (`t, mode, frozen, speed, u, dir, zoomOn, zoom, visible, hold, beat`). Clock flags `raf, last, mounted, dead`: `:189`.
- Missing: `:81-85`.
- Initial frozen: `:96` (`reduced || opts.autoplay === false`). `reduced` is read once at `:91`.
- The gate `running()`: `:192`. The frame: `:193-217`. `kick()`: `:218`.
- Freeze / Play: `setFrozen` `:219-225`; wired at `:261` (button), `:278` (canvas), `:303` (Space or k).
- Speed button unfreezes: `:262-267`.
- Loop to Whole: `toWhole` `:238-248`, wired `:274`. Whole to Loop: `toLoop` `:226-237`, wired `:274`, `:275` (snap), `:306` (Home), and from the frame after the hold `:202`.
- End of the whole run and the hold: `:204-205`, `:202`.
- Scrub and step: `seek` `:250-256`; tracks `:281-298`; step buttons `:276-277`; arrow keys `:304-305`. Seeking outside the window flips `loop` to `whole` at `:253`.
- Zoom tween (independent of the mode): `:198-199`, `:268-273`.
- Off screen: IntersectionObserver `:312-316`. Tab hidden: `:192` (`document.hidden`) and `onVis` `:317-319`.
- Resize: ResizeObserver `:311` and `window resize` `:321`. Theme: `:320`.
- Self-clean when the root leaves the page: `gone()` `:191`, called from the frame, the ResizeObserver, `onVis`, the theme listener and `window resize`.
- `destroy`: `:328-338`.
- The host that opens it: `js/core/step-extras.js:59-93` (see B3).

**States × events**

| State | Freeze/Play, Space, canvas | Speed | Whole button | Scrub or step inside window | Scrub or step outside window | Home / snap | t reaches end | off screen / hidden | back in view | resize | reduced motion toggled in the OS | destroy |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Loop, playing | Loop, frozen | same | Whole, playing | Loop, frozen | Whole, frozen | Loop, playing (reset to the moment) | n/a | Gated | n/a | same, redrawn | UNHANDLED (1) | Dead |
| Loop, frozen | Loop, playing | Loop, playing | Whole, playing | same | Whole, frozen | same (reset) | n/a | same | redraw | same, redrawn | UNHANDLED (1) | Dead |
| Whole, playing | Whole, frozen | same | Loop, playing | Whole, frozen | Whole, frozen | Loop, playing | Whole, holding | Gated | n/a | same | UNHANDLED (1) | Dead |
| Whole, frozen | Whole, playing | Whole, playing | Loop, frozen (2) | same | same | Loop, frozen (2) | n/a | same | redraw | same | UNHANDLED (1) | Dead |
| Whole, holding | frozen with hold kept | same | Loop, playing | UNHANDLED (3) | UNHANDLED (3) | Loop, playing | n/a | Gated, hold kept | resumes hold | same | UNHANDLED (1) | Dead |
| Gated | flag flips, no frame | flag flips | mode flips, one draw | one draw | one draw | one draw | n/a | same | previous state | same | UNHANDLED (1) | Dead |
| Reduced (always frozen) | ignored (ok) (`:278`, `:303`) | no button | no button | same | Whole, frozen, snap shown | Loop, frozen | n/a | same | redraw | same | UNHANDLED (1) | Dead |
| Dead | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) | n/a | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) (`:329`) |

1. `reduced` is a constant captured at mount (`:91`). A player that is open when the setting changes keeps its old behaviour and its old controls until it is reopened.
2. `toLoop()` does not touch `state.frozen`, so "Back to the moment" from a frozen whole run lands on the moment and stays frozen. This reads as intended.
3. See finding B1-1.

**Findings**

- **B1-1 [Low] A scrub during the end hold is undone.** `seek()` (`:250-256`) never clears `state.hold`. Reproduction: press "Play the whole thing", wait for the end, and inside the 0.9 s hold drag the top track back to the middle (this freezes). Press Play. The frame at `:202` finishes the old hold and calls `toLoop()`, so the picture jumps to the moment instead of playing on from where the reader put it. Fix: `state.hold = 0;` as the first line of `seek()`.
- **B1-2 [Low] A frozen player that is dropped from the page keeps four listeners until the next resize, theme change or tab switch.** `gone()` is only called from the frame, the ResizeObserver, `onVis`, the theme listener and `window resize`. A frozen (or reduced-motion) player has no frame running. The ResizeObserver callback does fire when the stage leaves the page, but it only runs when the callback is delivered, and the IntersectionObserver callback at `:314` sets `visible = false` without calling `gone()`. In practice the ResizeObserver usually cleans up within a frame, so this is a belt-and-braces fix: start the IntersectionObserver callback with `if (gone()) return;`. Callers that rely on self-clean: `js/core/step-extras.js` (no destroy on the returned element), `js/mindmap/lenses.js:183-190` (the box is removed, an open step-extras player inside it is not destroyed).
- **B1-3 [Low] `mounted` is sampled once.** `mounted = root.isConnected` at `:347`. If a caller mounts into a host that is not yet in the page, `gone()` can never fire (`:191` needs `mounted`), so the player never self-cleans, and it also never gets a first size. No current caller does this (step-extras, the mind map panel and the Algebra Map card all mount into connected hosts), so this is a contract note: say "the host must be in the page" in the header comment, or set `mounted = true` the first time a frame sees `root.isConnected`.
- **B1-4 [Low] Scrub without pointer capture can stick.** `dragging` (`:282`) is cleared on `pointerup` and `pointercancel` on the track (`:287-288`). When `setPointerCapture` throws (`:284` swallows it) and the button is released outside the track, `dragging` stays true and a later hover scrubs. Add `lostpointercapture` and a `pointerleave` with `e.buttons === 0` to `end`. Unverified in a browser.
- **B1-5 [Low] Known from the handoff, confirmed:** `aria-valuetext` on both sliders is rewritten every frame in `draw()` (`:175-178`), also while a slider has focus. A screen reader may announce it continuously. Fix: only write when the tenth of a second shown changes, or only when frozen.
- **No contradiction found** between `mode` and `data-mode`, or `frozen` and the button word: every writer of `state.mode` also writes `root.dataset.mode` and the button text (`:227-233`, `:239-243`, `:253`), and `setFrozen` is the only writer of `state.frozen` after mount.
- **Double mount** is safe: each call owns its closure; the shared style is added once (`:32-35`).

---

### B2. The morph player ("Watch the algebra")

A morph is a list of steps. The player shows one step, and a move animates from one step to another. On top of that there are two automatic runs (Play all, Replay this step), which are never on together, and a values track that swaps every step for the same step with numbers. The state is `state.i`, `state.busy` (the move in flight), `state.run` (a ticket that cancels automatic runs), `state.playing`, `state.looping`, `state.values` and `state.dead`.

```mermaid
stateDiagram-v2
    [*] --> Idle: mount
    [*] --> Entering: mount on step n above 1
    state "Idle on a step" as Idle
    state "Entering (waits 500 ms, then plays into the step)" as Entering
    state "Moving (one tween)" as Moving
    state "Playing all" as Playing
    state "Replaying one step" as Looping
    state "Dead" as Dead

    Entering --> Moving: timer
    Idle --> Moving: step, dot, tap, swipe, Home, End
    Moving --> Idle: tween ends or is cancelled
    Moving --> Moving: another step request (old tween settles at once)
    Idle --> Playing: Play, Space
    Playing --> Idle: Pause, last step reached, any manual step
    Idle --> Looping: Replay, R
    Looping --> Idle: Replay again, 12 rounds done, any manual step
    Playing --> Looping: Replay
    Looping --> Playing: Play
    Idle --> Idle: values on or off (one quick tween)
    Idle --> Dead: destroy or root left the page
    Moving --> Dead: destroy
    Playing --> Dead: destroy
    Looping --> Dead: destroy
    Dead --> [*]
```

The values track is a second, independent machine:

```mermaid
stateDiagram-v2
    [*] --> Symbols
    state "Symbols" as Symbols
    state "Values" as Values
    state "Values, input rejected (old numbers stay)" as ValuesBad
    state "Panel open, track still symbols" as HalfOpen
    Symbols --> Values: Plug in values, V (numbers accepted)
    Symbols --> HalfOpen: Plug in values, V (numbers rejected)
    Values --> Symbols: Back to symbols, V
    Values --> ValuesBad: a bad number is typed
    ValuesBad --> Values: a good number is typed
    ValuesBad --> Symbols: Back to symbols, V
    HalfOpen --> Values: press the button again after fixing the number
    HalfOpen --> HalfOpen: a good number is typed (nothing changes on screen)
```

**Where it lives** (all `js/morph/player.js` unless said)

- State record: `:98`. Style refcount shared by all players: `styleUsers` at `:94` and `:418`.
- Idle paint: `show()` `:152-158`, `paintMeta()` `:159-169`.
- Moving: `move()` `:174-190`; the tween is `runMove()` in `js/morph/engine.js:115-322`, which returns `{ finished, cancel }`; `cancel` resolves `finished` with `false` (`engine.js:133-140`, `:152`, `:321`). `settleNow()` `:172`.
- Step requests: `go()` `:191-195`; buttons `:335-336`; dots `:118`; keys `:340-353`; tap and swipe `:354-366`.
- Playing: `playAll()` `:208-221`. Looping: `loopStep()` `:222-239`. `stopAuto()` `:196-201` bumps `state.run`. Buttons repaint in `paintButtons()` `:202-206`.
- Entering: `:386-391`. Autoplay: `:393`.
- Values: `compute()` `:243-265`, `buildVals()` `:276-297`, `applyVals()` `:299-305`, `toggleVals()` `:306-332`.
- Resize: ResizeObserver `:368-382` (also the self-clean when the root leaves the page, `:373`). Fonts: `refit` `:397-408`.
- `destroy`: `:410-419`.
- `mountMorph` and its "not in the library" branch: `js/morph/index.js:25-36`.

**States × events**

| State | Step fwd/back, dot, Home/End, tap | Play / Space | Replay / R | Values / V | Value typed | Resize of the stage | Fonts arrive | destroy |
|---|---|---|---|---|---|---|---|---|
| Idle | Moving | Playing | Looping | quick tween, Idle | quick tween, Idle | relayout, Idle | refit, Idle | Dead |
| Moving | Moving (old tween settles) | Playing | Looping | settles, then tween | settles, then tween | settles, relayout, Idle | sizes refreshed, no redraw (`:401`) | Dead |
| Playing | Idle then Moving (`stopAuto` first) | Idle (pause) | Looping | Idle then tween (`stopAuto` at `:308`) | UNHANDLED (1) | UNHANDLED (1) | ok | Dead |
| Looping | Idle then Moving | Playing | Idle | Idle then tween | UNHANDLED (1) | UNHANDLED (1) | ok | Dead |
| Entering | Moving; the timer then does nothing (`:390` checks `state.i`) | Playing | Looping | tween | n/a | relayout | ok | Dead |
| Dead | `go` ignored (ok) (`:193`) | UNHANDLED (2) | UNHANDLED (2) | UNHANDLED (2) | n/a | ignored (ok) | ignored (ok) (`:398`) | ignored (ok) (`:411`) |

1. See finding B2-1.
2. See finding B2-4.

**Findings**

- **B2-1 [Med] A resize, or a typed value, during Play or Replay leaves the button saying "Pause" (or Replay pressed) while nothing is playing.** The ResizeObserver (`:377`) and `applyVals()` (`:300`) call `settleNow()`, which cancels the tween in flight. `runMove`'s `finished` then resolves `false`. In `playAll()` the loop does `if (!ok || run !== state.run) return;` (`:217`) and in `loopStep()` `if (!(await move(...))) return;` (`:231`, `:235`). Both return without calling `stopAuto()`, so `state.playing` / `state.looping` stay true and the button keeps its "on" face. The `run` ticket is unchanged, so nothing else corrects it. Reproduction: open any morph, press Play, and while a step is moving rotate the phone, drag the window edge, or open the mobile address bar (anything that changes the stage width by 2 px or more). Play stops; the button still reads "Pause"; the reader has to press it twice to start again. The same happens with Replay, and with Play plus a click on a "Try" preset. Fix (two lines): in both places, when the move was cancelled but the ticket is still mine, stop cleanly: `if (!ok) { if (run === state.run) stopAuto(); return; }`. A gentler variant for the resize case is to retry the step instead of stopping.
- **B2-2 [Med] The values panel can be open while the track is still symbols, and typing a good number then does nothing visible.** `toggleVals()` shows the panel (`:314`) before `compute()`; when `compute()` rejects the numbers it returns at `:315` with `state.values === false`, the button still reading "Plug in values" and unpressed. `applyVals()` (`:299-305`) then accepts a corrected number, stores `state.num`, and animates a move from the step to itself, but `texOf()` (`:131`) still returns symbols because `state.values` is false. Reproduction: turn values on, type a bad value (letters) into a box, press "Back to symbols", press "Plug in values" again (the stored bad value is rejected, panel open, warning shown), then fix the number: the warning clears and the line stays symbolic. Pressing the button once more recovers. Fix: in `applyVals()`, after a successful `compute()`, if `!state.values` then set `state.values = true`, set the button to pressed with "Back to symbols", exactly as `toggleVals()` does at `:316-319`. Better: factor those four lines into one `setValuesOn()` used by both.
- **B2-3 [Low] Resize during a tween is handled, with one visible cut.** The observer settles the tween (the stage jumps to the target step), relays out and redraws (`:377-379`). That is correct; the only cost is the jump, and finding B2-1.
- **B2-4 [Low] `play()`, values and the keyboard still act on a dead player.** `go()` checks `state.dead` (`:193`), but `playAll()`, `loopStep()`, `toggleVals()` and `applyVals()` do not. After `destroy()` the root is out of the page so no input event reaches it; the only way in is a caller that keeps the handle and calls `handle.play()` after destroy. `playAll()` then sets `playing = true` and calls `move(0)` on a detached stage when `i === last`. No caller does this today. Fix: `if (state.dead) return;` at the top of the four functions.
- **B2-5 [Low] Fonts arriving during a tween are not applied to the final layout.** `refit` (`:397-402`) clears the size cache and relays out but skips `show()` while `state.busy` is set; the tween then settles with the scale computed before the fonts arrived. The next step or resize corrects it. Fix: when busy, redo `show()` after `await state.busy.finished`. Unverified visually.
- **B2-6 [Low] A dropped player that never resizes leaks the style refcount.** A player removed from the page without `destroy()` is cleaned up only from the ResizeObserver callback (`:373`). Without ResizeObserver (the `catch` at `:382`) it is never cleaned up and `styleUsers` never returns to zero. All supported browsers have ResizeObserver, so this is a note, not a bug.
- **B2-7 [Low] The step dots are 24 px wide on phones** (handoff, confirmed in the CSS at the top of the file). Not a state issue.
- **Contradictions checked and not reachable:** `playing && looping` (both writers call `stopAuto()` first, `:210`, `:224`); two tweens at once (`move()` always calls `settleNow()` first, `:175`); a stale `busy` (`:188` only clears its own handle). The minimum step count in the library is 3, so `loopStep()` at step 0 with a single-step morph (which would walk to step -1) cannot happen with today's data; `tools/check-morphs.mjs` should keep asserting at least 2 steps.

---

### B3. The two buttons under a step (`stepExtras`)

Each step, trick or concept can carry two buttons. At most one of the two players is open. The machine is `open` (`null`, `move`, `algebra`), `handle` and a `ticket` that makes a slow import harmless.

```mermaid
stateDiagram-v2
    [*] --> Closed
    state "Closed" as Closed
    state "Loading the moment player" as LoadingMove
    state "Moment open" as Move
    state "Loading the morph player" as LoadingAlgebra
    state "Morph open" as Algebra
    state "Failed (a sentence is shown)" as Failed
    Closed --> LoadingMove: See it move
    Closed --> LoadingAlgebra: Watch the algebra
    LoadingMove --> Move: import done, ticket still mine
    LoadingAlgebra --> Algebra: import done, ticket still mine
    LoadingMove --> Failed: import or mount threw
    LoadingAlgebra --> Failed: import or mount threw
    LoadingMove --> Closed: same button again
    LoadingAlgebra --> Closed: same button again
    Move --> Closed: See it move again
    Algebra --> Closed: Watch the algebra again
    Move --> LoadingAlgebra: Watch the algebra
    Algebra --> LoadingMove: See it move
    LoadingMove --> LoadingAlgebra: Watch the algebra
    LoadingAlgebra --> LoadingMove: See it move
    Failed --> Closed: the pressed button again
    Failed --> LoadingMove: See it move (when the other one failed)
    Failed --> LoadingAlgebra: Watch the algebra (when the other one failed)
```

**Where it lives:** `js/core/step-extras.js`. State `:54-56`. `close()` `:59-66`. `show()` `:68-93`; ticket checks `:78`, `:82`, `:86`, `:89`. Buttons `:95-102`.

| State | See it move | Watch the algebra | the element is removed from the page |
|---|---|---|---|
| Closed | Loading move | Loading algebra | nothing to clean |
| Loading (either) | toggles or switches; the stale import is dropped by the ticket | same | UNHANDLED (1) |
| Move open | Closed | Loading algebra | player self-cleans (B1-2) |
| Algebra open | Loading move | Closed | player self-cleans (`player.js:373`) |
| Failed | as Closed, but `open` is still set, so the same button first closes | same | nothing to clean |

1. See B3-1.

**Findings**

- **B3-1 [Low] There is no way to dispose a `stepExtras` element.** It returns a bare element (`:103`). When a station unmounts while an import is in flight, the import resolves, the player mounts into a host that is no longer in the page, and `handle` is set. The morph player then cleans itself up on its first ResizeObserver callback (`player.js:373`). The moment player does not: `mounted` is false (B1-3), so it keeps one `visibilitychange`, one `resize`, one theme listener and two observers until the page is reloaded. Reproduction: on a slow connection press "See it move" on `#t2/procedures` and at once follow a link to another place. Fix in `step-extras.js` (two lines after each `await import`): `if (mine !== ticket || !root.isConnected) return;`, and after the mount `if (!root.isConnected) { made.destroy(); return; }`. Unverified in a browser (needs a throttled network).
- **B3-2 [Low] After a failure the same button needs two presses.** On failure `open` stays `kind` (`:71`, `:89-91`), so the next press on the same button runs `close()` and the one after that retries. Fix: set `open = null` and `aria-expanded="false"` in the `catch`, or leave it and treat the sentence as the open content (then it is consistent). Cosmetic.
- **The double-press race is handled.** `close()` bumps the ticket (`:60`), and each `await` re-checks it. A morph player that finished mounting after the ticket moved on is destroyed at `:86`.

---

### B4. The map viewport gestures (`js/mindmap/viewport.js`, read-only)

One viewport serves the mind map and the Algebra Map. The gesture state is not named anywhere: it is the pointer table `pts`, the `tap` record (with `moved` and an optional `grab` handle from the caller), the `pinch` record, and the flight handles `anim` and `flight`. Reconstructed, there are seven states.

```mermaid
stateDiagram-v2
    [*] --> Idle
    state "Idle" as Idle
    state "Press (one pointer down, under 6 px)" as Press
    state "Pan (one pointer, map moves)" as Pan
    state "Grab (one pointer, the caller's thing moves)" as Grab
    state "Pinch (two pointers)" as Pinch
    state "Coast (one pointer left after a pinch, pans, no tap)" as Coast
    state "Flight (animated set)" as Flight
    state "Dead" as Dead

    Idle --> Press: pointerdown
    Flight --> Press: pointerdown (flight stops where it is)
    Press --> Idle: pointerup fires onTap
    Press --> Idle: pointercancel (no tap)
    Press --> Pan: moved 6 px, no grab handle
    Press --> Grab: moved 6 px, caller gave a handle
    Pan --> Idle: pointerup or cancel
    Grab --> Idle: pointerup or cancel, grab end
    Press --> Pinch: second pointer down
    Pan --> Pinch: second pointer down
    Grab --> Pinch: second pointer down, grab end
    Pinch --> Coast: one pointer lifts
    Coast --> Pinch: second pointer down again
    Coast --> Idle: last pointer lifts
    Idle --> Flight: set with animate, fit, centerOn, reveal, zoomBy
    Flight --> Idle: flight lands
    Flight --> Flight: a new animated set replaces it
    Flight --> Idle: wheel, or a set without animate
    Idle --> Idle: wheel zooms about the cursor
    Idle --> Dead: destroy
    Flight --> Dead: destroy
    Pan --> Dead: destroy
    Dead --> [*]
```

**Where it lives** (all `js/mindmap/viewport.js`)

- Variables: `view`, `content`, `minK`, `raf`, `anim`, `flight`, `dead` `:34-40`; `pts`, `tap`, `pinch` `:136-138`.
- Press: `down` `:144-152`; the `tap` record with the grab handle at `:150`.
- Press to Pan or Grab: `:159` (6 px threshold, adds class `is-dragging`); Grab moves at `:160`; Pan at `:161`.
- Second pointer: `:151` (ends a moved grab, drops `tap`, starts the pinch at exactly two pointers). Pinch maths: `:162-171`; `startPinch` `:140-143`.
- Pointer up and cancel share `up` `:173-185`: pinch dropped under two pointers `:177`; at zero pointers the class is removed and either `grab.end()` or `onTap` runs `:178-184`; a cancel never taps (`:183`).
- Wheel: `:186-194` (always `preventDefault`, stops a flight).
- Flight: `set` `:60-90`; `stopAnim` `:58`; reduced motion skips the flight `:63`; deep flights `:68-69`, `:79`.
- `rescale` moves a flight in progress `:214-222`.
- `destroy` `:224-233`. Painting is one rAF per change: `schedule` `:57`, `paint` `:51-56`.
- Keyboard is not in this file. The mind map pans and zooms with keys at `js/stations/mindmap.js:788-806`; the Algebra Map at `js/stations/algebra.js:1594-1604`.

**States × events**

| State | pointerdown (first) | pointerdown (second) | pointerdown (third) | pointermove | pointerup | pointercancel | lostpointercapture | wheel | animated set | destroy |
|---|---|---|---|---|---|---|---|---|---|---|
| Idle | Press | n/a | n/a | ignored (ok) (`:155`) | ignored (ok) (`:174`) | ignored (ok) | UNHANDLED (1) | zoom, Idle | Flight | Dead |
| Press | n/a | Pinch (grab handle dropped unused) | n/a | Press, Pan or Grab | Idle + onTap | Idle, no tap | UNHANDLED (1) | zoom, still Press | Flight under the finger (2) | Dead (3) |
| Pan | n/a | Pinch | n/a | Pan | Idle | Idle | UNHANDLED (1) | zoom, still Pan | Flight fights the drag (2) | Dead (3) |
| Grab | n/a | Pinch, `grab.end()` | n/a | Grab | Idle, `grab.end()` | Idle, `grab.end()` | UNHANDLED (1) | zoom while grabbing (4) | Flight while grabbing | Dead, `grab.end()` never called (3) |
| Pinch | n/a | n/a | UNHANDLED (5) | Pinch | Coast | Coast | UNHANDLED (1) | zoom (ctrl+wheel from a trackpad) | Flight fights (2) | Dead |
| Coast | n/a | Pinch (new baseline) | n/a | pans | Idle, no tap | Idle | UNHANDLED (1) | zoom | Flight fights (2) | Dead |
| Flight | Press (flight stops) | n/a | n/a | ignored (ok) | ignored (ok) | ignored (ok) | n/a | Idle, zoom | Flight (replaced) | Dead |
| Dead | ignored (ok): listeners removed | | | | | | | | `set` still writes `view` (6) | ignored (ok) |

1. No `lostpointercapture` listener. See B4-1.
2. See B4-3.
3. See B4-4.
4. The wheel changes `view.k`; the Algebra Map's grab divides by the current `k` each move (`algebra.js:925`), so a wheel turn during a drag makes the dragged form jump. Rare (mouse only, needs both hands). Low.
5. See B4-2.
6. After `destroy()` a late caller can still call `set()`: with `animate` it starts a new rAF chain (`:89`) that `paint` ignores (`:53`) but that runs to its end. Harmless; `set` could start with `if (dead) return;`.

**Findings**

- **B4-1 [Med, unverified] A pointer that ends without `pointerup` or `pointercancel` leaves a ghost in `pts`.** Capture is taken on the SVG (`:149`) and the failure is swallowed. If capture is lost another way (the element is hidden with `hidden` mid-drag, a browser gesture takes over, or capture never worked), the entry stays in `pts`. For a mouse the next press reuses the same pointer id and overwrites it. For touch every finger has a new id, so the table then holds two entries on the next one-finger press and every later one-finger drag is read as a pinch against a point that is not there: the map zooms wildly instead of panning, until the station is left. A concrete path on this site: the mind map hides the SVG's frame when the view switches to List (`mindmap.js:938`) and a hidden element loses capture. Switching views needs a tap elsewhere, so the finger would have to be on the map at the same time; that makes it rare. Fix (for the owner of `viewport.js`): `svg.addEventListener('lostpointercapture', up)`; and in `down`, when `pts.size === 0` is expected (`e.isPrimary`), clear `pts` first.
- **B4-2 [Low] Three fingers freeze the map, and going back to two can jump.** With three pointers neither branch of `move` runs (`:158`, `:162`). When one lifts, `pinch` still holds the baseline of the first two fingers (`:177` only clears it under two pointers), but the two left may be a different pair, so the first move after that jumps the zoom. Fix: in `down`, call `startPinch()` whenever `pts.size >= 2` using the first two; in `up`, when `pts.size === 2`, call `startPinch()` again.
- **B4-3 [Low] A flight started by code while a finger is down fights the finger.** `down` stops any flight (`:146`), but nothing stops a new flight from starting during Press, Pan, Pinch or Coast. Callers that do start one from a non-pointer event: the mind map's ResizeObserver (`mindmap.js:1121-1128`, for example the panel docking while the reader is still dragging), `setSheet` (`mindmap.js:242`), the Algebra Map's level tween `done()` re-flight (`algebra.js:877`) and its tour (`algebra.js:1117`, which calls `set` every frame). During the overlap `move` adds deltas to a `view` that the flight overwrites each frame, so the map slides away under the finger and then lands where the flight wanted. Fix: in `set`, when `animate` and `pts.size > 0`, apply the target without animating, or skip the flight.
- **B4-4 [Low] `destroy()` in the middle of a gesture does not end it.** Listeners are removed (`:228-232`) but `grab.end()` is not called, `is-dragging` stays on the SVG and the pointer capture is not released. Both maps throw the SVG away right after, so nothing is seen, but the Algebra Map's `end()` is where a dragged position is saved (`algebra.js:926`): a form being dragged at the moment of a route change (a keyboard Back while dragging) is not saved. Fix: in `destroy`, `if (tap && tap.moved && tap.grab) tap.grab.end();`.
- **B4-5 [Low] The wheel always takes the scroll.** `wheel` calls `preventDefault()` unconditionally (`:187`). A reader scrolling the page with the wheel or a trackpad stops as soon as the cursor is over a map and zooms instead. This is a design choice, written here because it is the one event with no "ignored" state: there is no idle or modifier-key escape.
- **B4-6 [Low] A long press is a tap.** `tap.t` is recorded (`:150`) and never read. Holding a finger still for any time and lifting selects. Fine today; note it if a long-press menu is ever added.
- **`is-dragging` cannot stick** in normal use: it is added only at `:159` and removed whenever the pointer count reaches zero (`:179`), including after a pinch. It can only stick with the ghost of B4-1.
- **Reduced motion** is read at the start of every `set` (`:63`), so toggling it mid-session works; a flight already in the air finishes.

---

### B5. The mind map station (`js/stations/mindmap.js`, `js/mindmap/*`, read-only)

The station holds four small machines that are mostly independent: the view (Graph or List), the lens (Ideas, Motion, Algebra), what is selected (nothing, a concept, a pair being compared, a traced chain, or a concept this focus does not draw), and on phones the bottom sheet (hidden, peek, open). The address is rewritten with `history.replaceState`, so the router never re-mounts for a change inside the map.

```mermaid
stateDiagram-v2
    state "Selection" as Sel {
        [*] --> Nothing
        state "Nothing selected, panel closed" as Nothing
        state "Concept, panel open" as Concept
        state "Pair compared, panel open" as Pair
        state "Chain traced, a rung selected" as Trace
        state "Concept not in this focus, panel offers the other map" as Hidden
        Nothing --> Concept: tap a bubble, Enter, search pick, chip, deep link
        Concept --> Concept: another bubble or chip
        Concept --> Nothing: same bubble again, Escape, tap the background, close
        Nothing --> Pair: not-equal badge, pair button, deep link vs
        Concept --> Pair: badge or pair button
        Pair --> Nothing: same pair again, Escape, background
        Pair --> Concept: tap a bubble
        Concept --> Trace: pick a target in the panel, deep link with to
        Trace --> Trace: tap a rung on the path
        Trace --> Concept: clear the trace, or tap a bubble off the path
        Trace --> Nothing: Escape, background
        Nothing --> Hidden: deep link to a concept outside this focus
        Hidden --> Concept: tap a bubble
        Hidden --> Nothing: close
    }
```

```mermaid
stateDiagram-v2
    state "Phone sheet" as Sheet {
        [*] --> Closed
        state "Closed (panel hidden)" as Closed
        state "Peek (title and formula)" as Peek
        state "Open (full sheet)" as Open
        Closed --> Peek: something is selected
        Peek --> Open: tap the peek, swipe up, Details
        Open --> Peek: swipe down, Less
        Peek --> Closed: selection cleared
        Open --> Closed: selection cleared
        Closed --> Open: Motion lens, List view, a concept picked
        Peek --> Peek: tap within 450 ms of appearing is swallowed
    }
    state "Lens" as Lens {
        [*] --> Ideas
        Ideas --> Motion: lens button
        Motion --> Ideas: lens button
        Ideas --> Algebra: lens button
        Algebra --> Ideas: lens button
        Motion --> Algebra: lens button
        Algebra --> Motion: lens button
    }
    state "View" as View {
        [*] --> Graph: wide screen, or stored
        [*] --> List: phone, or stored
        Graph --> List: List button
        List --> Graph: Graph button
    }
```

**Where it lives** (`js/stations/mindmap.js` unless said)

- State record: `:129-130` (`sel, pair, trace, view, lens, hover, kbd, lod, band, depth, sheet, roving`). Note `state.sheet` is the "exam sheet" filter (`:899-903`), not the bottom sheet; the bottom sheet lives in `panel.dataset.sheet` and `panel.hidden`.
- Selection: `select()` `:587-636`; the not-in-this-focus branch `:590-598`; `compare()` `:638-659`; trace set at `:273-289` and from the route at `:1088-1101`; trace dropped when the new id is off the path `:589`.
- Tap on the map: `onTap` `:718-729`. Keys: `:796-801`, panel Escape `:824-830`. Links and chips: `onLink` `:814-822`. Search: `pick` `:851`.
- Panel open or closed: `openPanel()` `:578-585`. Bottom sheet: `setSheet()` `:229-243`; grip swipe `:988-999`; tap on the peek `:1000-1008` (with the 450 ms guard at `:1004` and the swipe guard at `:1001`); auto-open in Motion + List `:615`; from a traced deep link `:1099`.
- Lens: `setLens()` `:475-508`; initial lens from the route, then storage `:124-130`; the panel's lens block `dressPanel()` `:454-463` and `js/mindmap/lenses.js:153-191`; the one live bubble `placeLive()` `:445-453` and `js/mindmap/lenses.js:95-148`.
- View: `setView()` `:931-962`; first view from storage or phone `:1077-1081`.
- Level of detail from the zoom: `onView` `:698-717` (`near`, `mid`, `far`).
- Route: `setHash()` `:574-577` (`replaceState`), written from `select` `:604`, `:619`, `compare` `:645`, `:649`, `setLens` `:505`. Read once at mount `:1086-1104`.
- Unmount: `:1134-1144`.

**States × events** (selection machine)

| State | tap bubble | tap same bubble | tap background / Escape | badge / pair button | pick a trace target | lens button | view button | focus switch (router) | hashchange from outside |
|---|---|---|---|---|---|---|---|---|---|
| Nothing | Concept | n/a | ignored (ok) (`:725`) | Pair | n/a | lens changes; route NOT updated (1) | view changes | re-mount at the same route | re-mount |
| Concept | Concept | Nothing | Nothing | Pair | Trace | lens changes, route updated, panel block rebuilt | view changes, selection kept | re-mount, concept kept through the route | re-mount |
| Pair | Concept | n/a | Nothing | Pair or Nothing | n/a | lens changes, route updated | kept | re-mount | re-mount |
| Trace | Trace if on the path, else Concept | Nothing | Nothing | Pair | Trace | lens changes; route rewritten from the live hash | kept, sheet forced to peek on Graph (`:948`) | re-mount | re-mount |
| Hidden | Concept | n/a | Nothing | Pair | n/a | UNHANDLED (2) | kept | re-mount | re-mount |

1. Known gap from the handoff, confirmed at `:505`: the lens is only written when the route already starts with `mindmap-`. With nothing selected, a reload or a shared link loses the lens unless it is also the stored one.
2. In Hidden, `state.sel` is null (`:592`) but the panel is open. `setLens` calls `dressPanel()` (`:502`), which finds no node and adds nothing: correct. But `select(null)` is never called, so the route still names the hidden concept: also correct. No bug; listed because the state is implicit (panel open with `state.sel === null && state.pair === null`).

**Findings**

- **B5-1 [Low] `panelBlock` teardown is repeated in six places.** `:455`, `:580`, `:594`, `:610`, `:643`, `:1135` all carry the same line. It works today. One `dropPanelBlock()` would remove the chance of a seventh path forgetting it (the cost of forgetting is a moment player that keeps running under a replaced panel).
- **B5-2 [Low] The lens block's players rely on self-clean.** `lensBlock().destroy()` (`js/mindmap/lenses.js:190`) destroys the Motion lens player it mounted itself, but in the Ideas and Algebra lenses the block holds a `stepExtras` element, and a player opened from it is only dropped from the page. Cleanup then depends on B1-2 and `player.js:373`. See B3-1 for the fix on the step-extras side.
- **B5-3 [Low] Async guards are in place.** `lensBlock` has its own `dead` flag (`lenses.js:158-165`); the live bubble has `alive` and a `ticket` (`lenses.js:126-143`); both check after the dynamic import. No race found on rapid selection.
- **B5-4 [Low] `swiped` and the 450 ms tap guard are timers, not states.** `swiped` is cleared by a `setTimeout` of 250 ms (`:997`) that is not cancelled on unmount (it only writes a local). The 450 ms guard (`:1004`) swallows any click on the panel after it appears, including a deliberate fast tap on "Details". Cosmetic.
- **B5-5 [Low] Known from the handoff, confirmed:** `js/mindmap/panel.js:87-97` keeps one module-level ResizeObserver and one `document.fonts` listener for the life of the page. They do not grow with mounts.
- **B5-6 [Low] The router does not know the map's route.** Because the map uses `replaceState`, `state.route` in `js/app.js` is stale after the first selection. The focus switch copes by reading the live hash (`js/app.js:435`). Scroll memory is keyed by history entry, not route, so it is unaffected. Nothing breaks; it is a contract worth writing down: "a station may rewrite its own token with replaceState; it must keep `<station>-` as the prefix".
- **Viewport findings B4-1 to B4-3 apply here.** The mind map passes no `onGrab`, so B4-4 does not.

---

### B6. The Algebra Map (`js/stations/algebra.js`, `js/map/*`, read-only)

The Algebra Map stacks six machines on one viewport: the selection (nothing, family, form, line, thread), the flash card (closed, a part, a step), the derivation on the stage (which morph is playing), the detail level (Auto or forced; Families, Forms, Round, Parts, Steps), the picture (wheel or Mandelbrot set, flat or 3D), and the tour. Each has its own flag or ticket in one `state` record; nothing ties them together except the functions that happen to reset each other.

```mermaid
stateDiagram-v2
    state "Selection and card" as S {
        [*] --> None
        state "Nothing selected" as None
        state "Family" as Family
        state "Form" as Form
        state "Line (its derivation plays)" as Edge
        state "Thread lit" as Thread
        state "Card on a part" as CardPart
        state "Card on a step" as CardStep
        None --> Family: tap a family, search, crumb
        None --> Form: tap a form, search, deep link
        Family --> Form: tap a form
        Form --> Family: tap its family, crumb
        Form --> Edge: tap a line, a move button
        Edge --> Form: tap a form
        None --> Thread: thread button, search, deep link
        Thread --> Form: tap a form (thread stays lit)
        Family --> None: All, Fit, Escape, 0
        Form --> None: All, Fit, Escape, 0
        Edge --> None: All, Fit, Escape, 0
        Thread --> None: All, Fit, Escape, 0
        Form --> CardPart: tap a small circle
        Family --> CardPart: tap a small circle
        None --> CardPart: tap a small circle
        CardPart --> CardStep: Open its steps, right arrow past the part
        CardStep --> CardStep: arrows
        CardStep --> CardPart: left arrow at the first step, crumb
        CardPart --> CardPart: arrows (next part, then next form)
        CardPart --> Form: crumb, close
        CardStep --> Form: close
    }
```

```mermaid
stateDiagram-v2
    state "Detail" as D {
        [*] --> Auto
        state "Auto (level follows the zoom)" as Auto
        state "Forced (the slider holds a level)" as Forced
        Auto --> Forced: move the slider, or press Auto while on
        Forced --> Auto: press Auto
        Forced --> Forced: move the slider
    }
    state "Picture" as P {
        [*] --> WheelFlat
        state "Wheel, flat" as WheelFlat
        state "Wheel, 3D" as Wheel3D
        state "Set, flat" as SetFlat
        state "Set, 3D" as Set3D
        WheelFlat --> Wheel3D: 3D
        Wheel3D --> WheelFlat: 3D
        SetFlat --> Set3D: 3D
        Set3D --> SetFlat: 3D
        WheelFlat --> SetFlat: arrangement button
        SetFlat --> WheelFlat: arrangement button
        Wheel3D --> Set3D: arrangement button
        Set3D --> Wheel3D: arrangement button
    }
    state "Tour" as T {
        [*] --> Off
        state "Off" as Off
        state "Flying a leg" as Leg
        state "Holding at a stop" as Hold
        Off --> Leg: Tour
        Leg --> Hold: leg done
        Hold --> Leg: 1.1 s pass
        Leg --> Off: last stop, Stop, pointer down, wheel, key, arrangement change
        Hold --> Off: Stop, pointer down, wheel, key, arrangement change
    }
```

**Where it lives** (`js/stations/algebra.js`)

- State record: `:350-352` (`sel, thread, morph, player, playSeq, card, cardSeq, level, force, lod, layout, d3, tour, tween, raf, dead, off, famOff, refly, pivot`).
- Selection: `selectNode` `:1286-1295`, `selectFamily` `:1296-1305`, `selectThread` `:1306-1317`, `selectEdge` `:1318-1328`, `clearSel` `:1329-1337`. Taps: `onTap` `:929-949`. Search: `pick` `:1551-1559`. Keys: `:1594-1604`. From the route at mount: `:1635-1647`.
- Card: `openCard` `:1377-1427`, `closeCard` `:1343-1355`, `hop` `:1429-1447`, keys `:1448-1455`; ticket `state.cardSeq` checked at `:1419-1420`. Breadcrumb: `crumbs` `:1458-1488`.
- Stage: `play` `:1506-1521` with ticket `state.playSeq` at `:1509`, `:1517`.
- Detail: `setForce` `:1493-1500`; slider `:1501`; Auto button `:1502`; `syncLevel` `:890-895` (wheel only); `setLevel` and its spread tween `:866-888`; `showLevel` `:653-660`. On the set each form has its own level from its size on screen: `:698` with `levelFromScale` (`js/map/levels.js:10-16`, hysteresis `slack`), steps open at `:622`, the slider label at `:850`.
- Picture: `setLayout` `:1045-1066`; `set3d` `:1067-1076`; `is3d` `:900`; saved in `localStorage` `:1036`, restored `:1629-1633`.
- Tour: `startTour` `:1080-1103`, `stepTour` `:1111-1127`, `stopTour` `:1105-1110`; stopped by `onGrab` `:909`, wheel `:1131`, a key on the frame `:1595`, `setLayout` `:1047`; driven from `render` `:669`.
- Drag of a form or a family label: `onGrab` `:908-928` (returns the handle the viewport calls); class `is-moving` `:925-926`; saved per picture `:1012-1033`; Tidy `:1503`.
- Flights: `flyTo` and the re-flight after a level settles `:877`, `:897`; `flyNode`, `flyFamily`, `flyEdge`, `flyCard`, `fitAll`.
- Route: `setRoute` `:1272-1275` (`replaceState`), `routeNow` `:1276-1284`.
- Resize: `:1605-1618`. Unmount: `:1650-1662`.

**States × events** (the cross-machine pairs; within each machine every pair is handled as in the diagrams)

| While this is on | tap / drag on the map | zoom buttons, Fit | search pick, crumb, panel button | slider / Auto | arrangement button | 3D button | reduced motion turned on in the OS | resize | route change (unmount) |
|---|---|---|---|---|---|---|---|---|---|
| Tour | Off (`:909`) | UNHANDLED (1) | UNHANDLED (1) | level changes, tour goes on | Off (`:1047`) | tour goes on; yaw frozen or freed | UNHANDLED (2) | goes on with old sizes | Off (`:1657`) |
| Card open | card stays; selection changes under it | card stays | crumbs close it first (`:1464-1477`); search does not | card stays; a forced low level hides its circle | card stays, re-flown (`:1039`) | stays | stays | stays, not re-centred | closed (`:1654`) |
| Morph loading (`playSeq`) | a second `play` wins (`:1517`) | n/a | second `play` wins | n/a | n/a | n/a | n/a | n/a | dropped (`:1652`) |
| Level tween (`state.tween`) | goes on | goes on | re-flight after it lands (`:877`) | restarts (`:873`) | cancelled (`:1052`) | goes on | finishes | goes on | cancelled (`:1655`) |
| Grab in flight | n/a | zoom changes mid-drag (B4 note 4) | selection flies while dragging (B4-3) | n/a | n/a | n/a | n/a | n/a | position NOT saved (B4-4) |
| 3D | drag turns; Shift-drag pans (`:915`) | ok | ok | ok | ok | flat | UNHANDLED (3) | ok | ok |

1. See B6-1.
2. See B6-3.
3. See B6-2.

**Findings**

- **B6-1 [Med] During a tour, the zoom buttons, Fit, search, the breadcrumb and every panel button do nothing visible.** The tour calls `vp.set(...)` every frame (`:1117`), and `set` cancels any flight (`viewport.js:62`). Only pointer down on the map (`:909`), the wheel (`:1131`), a key on the frame (`:1595`) and the arrangement button (`:1047`) stop the tour. So with a tour running: `+` and `-` (`:1591-1592`) start a 180 ms flight that is cancelled one frame later; "Fit" clears the selection but the fit never lands; picking a search result (`:1551-1559`) selects the form, opens its panel and updates the route, and the camera carries on with the tour. Reproduction: press Tour, then press `+`, or type in the search box and pick a form. Fix (owner of `algebra.js`): call `stopTour()` at the top of `flyTo()` (`:897`), in `fitAll`, and in the zoom button handlers; or have the tour yield whenever `state.refly` is newer than its own last frame.
- **B6-2 [Low] 3D can be shown while 3D behaviour is off.** `is3d()` is `state.d3 && !reduced()` (`:900`), but `state.d3`, `data-proj="3d"`, the pressed button and the tilted camera targets (`:1072-1073`) only change in `set3d`. If reduced motion is turned on in the OS while 3D is on, the picture stays tilted, the button stays pressed, and a drag no longer turns the map: it pans, or drags a form using flat maths on a tilted picture. Reproduction: turn 3D on, switch on "Reduce motion" in the OS, drag a form. Fix: listen for the media query change (or check in `render`) and call `set3d(false, { quiet: true })`.
- **B6-3 [Low] A tour does not stop when reduced motion is turned on.** `startTour` refuses under reduced motion (`:1081`); a running tour never re-checks. `vp.set` without `animate` still moves the view every frame, so the motion continues. Fix: in `stepTour`, `if (reduced()) { stopTour(); return; }`.
- **B6-4 [Med] The card is not in the route, and a line without a derivation is not either.** Known from the handoff for cards, confirmed: `routeNow()` (`:1276-1284`) has no card branch, so a reload or a shared link drops the card. Also at `:1281` a selected line with no morph is written as its `from` form, so a reload shows the form's panel, not the line's. Fix: add `~card.<j>[.<i>]` and `~edge.<i>` suffixes and read them at `:1635-1647`.
- **B6-5 [Low] A thread stays lit after a form is picked, but leaves the route.** `selectNode` does not clear `state.thread` (`:1286-1295`), `paint` keeps the thread's lines lit, and `routeNow` returns the form (`:1279`). A reload shows the form without the thread. `crumbs` also hides the thread crumb when a form is selected (`:1472`). Decide which it is: clear the thread on select, or carry both in the route.
- **B6-6 [Low] `play()` has no failure path.** `await mountMorph(...)` at `:1516` is not in a `try`. If `js/morph/player.js` fails to load, the promise rejects with nobody listening (an `unhandledrejection` in the console), the stage keeps its new title and stays empty, and `state.player` stays null. Fix: `try/catch` with a sentence in `stageHost`, as `step-extras.js:89-91` does.
- **B6-7 [Low] The slider label and the forced level can disagree on the set.** On the Mandelbrot arrangement `syncLevel` is skipped (`:904`, `:1497`), `state.level` is pinned to 1 by `setLayout` (`:1057`), and what is drawn comes from each form's own `R.want` (`:698`). `showLevel` then shows "the highest level any form has reached" (`:850`). With Auto on and one deep bulb open, the slider reads "Steps" while most of the picture is at "Families". Pressing Auto at that moment forces level 4 for every form (`:1502` uses `state.shown`). That is the documented behaviour of "local detail levels", but it surprises: pressing Auto to "hold what I see" changes what is seen. Proposed: when leaving Auto on the set, force `top` (the commonest level), not `state.shown`.
- **B6-8 [Low] Resize re-centres only a form.** In the ResizeObserver (`:1615`) a selected family, line or open card is not re-flown when the frame changes shape (a phone rotating); only "nothing selected" and "a form" are handled. `refocus(false)` (`:1037-1044`) already knows all five cases and could be called instead.
- **B6-9 [Low] Tickets are sound.** `playSeq` (`:1509`, `:1517`, `:1652`) and `cardSeq` (`:1345`, `:1387`, `:1419-1420`) are bumped before the await and re-checked after, and both check `state.dead`. A player that resolves late is destroyed. Double mount is not reachable through the router (`js/app.js:586-589` unmounts a superseded mount).
- **B6-10 [Low] Timers left at unmount.** The search blur timer (`:1588`) and the `document.fonts.ready` callback (`:1625`, guarded by `state.dead`) outlive the station by at most 120 ms and write only to detached elements. `frame` listeners are not removed (`:1131`, `:1491-1492`, `:1594`) but the root is, so they are collected with it. No leak that grows.
- **Viewport findings B4-1 to B4-4 apply here, B4-4 most of all:** this is the only caller with an `onGrab` whose `end()` saves state.

---

### Ranked across this fragment

| # | Finding | Impact | File | Editable in this audit |
|---|---|---|---|---|
| 1 | B2-1 Play or Replay left "on" after a resize or a typed value | Med | `js/morph/player.js:217,231,235` | yes |
| 2 | B6-1 Buttons and search dead during a tour | Med | `js/stations/algebra.js:897,1117,1591` | no |
| 3 | B2-2 Values panel open with the symbol track; a fixed number does nothing | Med | `js/morph/player.js:299-305,314-316` | yes |
| 4 | B6-4 Card and derivation-less line missing from the route | Med | `js/stations/algebra.js:1276-1284` | no |
| 5 | B4-1 Ghost pointer turns every drag into a pinch (unverified) | Med | `js/mindmap/viewport.js:149,195-198` | no |
| 6 | B3-1 Moment player mounted after its host left the page is never cleaned | Low | `js/core/step-extras.js:77-87` | yes |
| 7 | B1-1 Scrub during the end hold is undone | Low | `js/motion/index.js:250` | yes |
| 8 | B6-2 / B6-3 3D and tours ignore reduced motion turned on mid-session | Low | `js/stations/algebra.js:900,1111` | no |
| 9 | B4-3 / B4-4 Flight under a finger; destroy mid-drag loses the dragged position | Low | `js/mindmap/viewport.js:60,224` | no |
| 10 | B1-2, B1-4, B1-5, B2-4, B2-5 small guards and the per-frame `aria-valuetext` | Low | `js/motion/index.js`, `js/morph/player.js` | yes |
<!-- Fragment C of state-machines.md: the flow station, Two Planes, the Experimental Lab.
     Every file here is owned by another agent, so each finding is a write-up for that owner. Read on branch unified-map (e2b6901).
     "Verified" means read in the code at the cited lines. Nothing in this fragment was run in a browser. -->

## Part C. The Function as a Fluid, Two Planes, the Experimental Lab (read-only write-ups)

Ranking used below: **[High]** a reader meets it in normal use and something visibly breaks; **[Med]** a normal
gesture gives a wrong or stuck state that the reader can get out of; **[Low]** rare, cosmetic, or self-healing.

### Summary of findings in this part (ranked)

| # | Rank | Where | What |
|---|------|-------|------|
| C1 | High | `js/xlab/ar.js:739`, `:296`, `:708` | Star map: Stop forces the WebGL context of the one canvas to be lost, and Start reuses that canvas. A second Start cannot draw. |
| C2 | Med | `js/stations/flow.js:1317-1321`, `:1331` | Flow, Draw tool, closed loop: the first finger of a pinch (or any touch on empty space) wipes the loop. |
| C3 | Med | `js/xlab/ar.js:666-679` | Star map: no check after `await setSession`. A session that ends, or a Stop, during that await leaves the AR look on with no session, or throws on `gl` null. |
| C4 | Med | `js/stations/volume.js:408`, `:271-286`, `:341` | Two Planes: a resize while Slow orbit runs snaps the camera back to where the orbit began. |
| C5 | Med | `js/stations/volume.js:930-931`, `:914` | Two Planes: a formula error stays on screen after another function is chosen, and the "Your own" chip is pressed while the old function is drawn. |
| C6 | Med | `js/stations/flow.js:339`, `:1303`, `:1259` | Flow: after the walk marker or its dial is moved by hand the walk never resumes, while the button still says Pause. |
| C7 | Med | `js/xlab/binaural.js:302`, `:300-309`, `:331-336` | Stereo sound: Start sound turns the whole site's sound on. Stop sound and leaving the Lab do not turn it back off. |
| C8 | Med | `js/xlab/tank.js:447-458`, `:423-430` | Fluid tank: after a context loss, Start can be pressed before the browser restores the context. That start fails and hides the Start button for good. |
| C9 | Low | `js/stations/volume.js:348`, `:355`, `:746`, `:988` | Two Planes: a projection tween cancelled by a zoom, pan, handle press or sketch leaves the Side/Front/Top chip pressed for a pose the camera never reached, and the Top layout is never applied. |
| C10 | Low | `js/stations/volume.js:660`, `:221` | Two Planes: with reduced motion the Repeat button is live but does nothing. |
| C11 | Low | `js/stations/flow.js:1384-1399` | Flow: with three fingers down, lifting one keeps `pinch` with a stale distance, so the picture jumps. |
| C12 | Low | `js/field/contour-editor.js:114`, `:217-229` | Contour editor: cancelling a drag while "let go to close" shows leaves the end exactly on the start but the contour open. |
| C13 | Low | `js/stations/volume.js:337-344` | Two Planes: Slow orbit turns the camera away from Side or Front while that chip stays pressed. |
| C14 | Low | `js/stations/xlab.js:38-46`, `:57-65` | Lab: the tabs have no arrow keys and no `aria-controls`; a failed load has no retry that can work. |
| C15 | Low | `js/stations/flow.js:497` | Flow: one function the GPU refuses puts the whole visit on the CPU, also for functions the GPU can draw. |
| C16 | Low | `js/stations/volume.js:1061-1112`, `js/core/three-view.js:1742` | Two Planes: the frame callback keeps a rAF loop alive at all times while on screen, also when nothing moves (idle CPU; see performance.md). |

---

### C.1 Flow: the tool in use (Look, Draw, Pulse) and the Draw piece

Three buttons choose what a touch on the empty picture does. `state.mode` holds the choice and `wrap.dataset.mode`
mirrors it for the CSS that shows the right dock. In Draw a second choice, `state.tool`, is the piece the next touch
adds. Menus and the options box close on any mode change. The mode is not in the route: a reload starts in Look.

```mermaid
stateDiagram-v2
  [*] --> Look
  Look --> Draw: Draw button
  Look --> Pulse: Pulse button
  Draw --> Look: Look button
  Draw --> Pulse: Pulse button
  Pulse --> Look: Look button
  Pulse --> Draw: Draw button
  state Draw {
    [*] --> Line
    Line --> Bend: tool button
    Bend --> Arc: tool button
    Arc --> Circle: tool button
    Circle --> Line: tool button
  }
  state Pulse {
    [*] --> Manual
    Manual --> Auto: Auto button
    Auto --> Manual: Auto button
  }
```

Where it lives

- State: `state.mode`, `state.tool` at `js/stations/flow.js:224-225`; `kbTarget` at `:1194`; `wrap.dataset.mode` at `:244`, `:1200`.
- Mode change: `setMode` at `:1195-1208` (closes menus `:1198`, drops a live pulse `:1199`, sets `editor.tool` `:1202`, moves the keyboard target `:1203-1204`). Buttons wired at `:1209`.
- Piece change: `:1210-1217`. The editor only accepts a known piece name (`js/field/contour-editor.js:516`).
- Auto pulse flag: `:1240`; it only fires while `state.mode === 'pulse'` and motion is not reduced (`:1514`).
- Menus: `closeMenus` at `:329-332`; options box at `:1241-1248`.

States × events

| State | Look button | Draw button | Pulse button | Piece button | Escape | Route change |
|---|---|---|---|---|---|---|
| Look | ignored (ok) `:1196` | Draw | Pulse | not shown | closes menus and popover | remount, Look |
| Draw | Look | ignored (ok) | Pulse | sets piece | closes menus and popover | remount, Look |
| Pulse | Look | Draw | ignored (ok) | not shown | closes menus and popover | remount, Look |
| any, while a drag is in progress | UNHANDLED [1] | UNHANDLED [1] | UNHANDLED [1] | UNHANDLED [1] | ignored (ok) | unmount |

[1] `setMode` does not look at `drag`. A second finger on a mode button (it is `.flow-ui`, so `:1286` lets the click
through) changes `editor.tool` in the middle of an editor drag. The drag carries on with the old kind. Low.

Findings

- [Low] The mode and the piece are not in the route or the store, so a shared link always opens in Look (`:224`, no write anywhere). Missing transition only if the owner wants deep links to a tool.
- [Low] `state.pulse.auto` stays true when the reader leaves Pulse (`:1240`, `:1514`). It resumes without a word on return. The Auto button shows the right state, so this reads as designed.
- [Low] Reduced motion is read once per call (`:205`); `autoBtn.disabled` is only refreshed in `syncPulseUi` (`:957`). A system change while the page is open leaves the button stale until the next pulse option is touched.

---

### C.2 Flow: the pointer gesture on the picture

One variable, `drag`, names what the current gesture is, and a map `pointers` counts the fingers. The first pointer
picks a kind by what it lands on, in a fixed order. A second pointer turns anything into a pinch. When one of two
fingers lifts, the other becomes a pan. The class `is-dragging` is on from the first press to the last release.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> March: down on walk marker
  Idle --> Radius: down on pulse rim
  Idle --> Emitter: down on pulse centre
  Idle --> Probe: down on probe
  Idle --> Editor: editor takes it
  Idle --> Editor: Draw on a closed loop, new path
  Idle --> Live: Pulse mode, empty space
  Idle --> Pan: anything else
  March --> Idle: up or cancel
  Radius --> Idle: up or cancel
  Emitter --> Idle: up or cancel
  Probe --> Idle: up or cancel
  Editor --> Idle: up or cancel
  Live --> Idle: up or cancel
  Pan --> Idle: up or cancel
  March --> Pinch: second finger
  Radius --> Pinch: second finger
  Emitter --> Pinch: second finger
  Probe --> Pinch: second finger
  Editor --> Pinch: second finger, editor cancel
  Live --> Pinch: second finger
  Pan --> Pinch: second finger
  Pinch --> Pan: one finger lifts
  Pinch --> Pinch: third finger down or up
```

Where it lives

- `pointers`, `drag`, `live`: `js/stations/flow.js:1272-1274`.
- Press and the order of the hit tests: `:1285-1339` (march `:1301`, radius `:1304`, emitter `:1306`, probe `:1309`, editor `:1314`, new path on a closed loop `:1317-1321`, live pulse `:1322-1326`, pan `:1327`). Second finger: `:1329-1335`.
- Move: `:1340-1383`. Release and cancel: `:1384-1401`. Capture: `:1291`. `is-dragging`: `:1336`, `:1396`.
- Wheel and Safari gesture events (no state): `:1402-1428`. Keys: `:1438-1468`.

States × events

| State | down (1st) | down (2nd) | down (3rd) | move | up, last finger | up, one of two | up, one of three | cancel | mode button | unmount |
|---|---|---|---|---|---|---|---|---|---|---|
| Idle | picks a kind | n/a | n/a | ignored (ok) `:1341` | n/a | n/a | n/a | ignored (ok) | setMode | listeners removed |
| March, Radius, Emitter, Probe, Pan | n/a | Pinch | n/a | handled | Idle | n/a | n/a | Idle | UNHANDLED [1] | removed |
| Editor | n/a | Pinch, `editor.cancel()` | n/a | `editor.pointerMove` | Idle, `editor.pointerUp` | n/a | n/a | Idle, `editor.cancel()` | UNHANDLED [1] | removed |
| Live | n/a | Pinch, `live = null` | n/a | moves centre | Idle | n/a | n/a | Idle | `live = null` `:1199` but `drag` stays Live [2] | removed |
| Pinch | n/a | n/a | stays Pinch | zoom and pan | n/a | Pan | UNHANDLED [3] | Pan or Idle | UNHANDLED [1] | removed |

[1] See C.1 note 1. [2] Harmless: a Live drag with `live` null only moves the centre. [3] Finding C11.

Findings

- **[Med] C2. A pinch in Draw wipes a closed loop.** `:1317-1321`: in Draw, with a closed contour, a first touch that misses every handle calls `newContour()` at once. If a second finger follows (a pinch to zoom), `:1331` calls `editor.cancel()`, which removes the fresh piece and clears the contour (`js/field/contour-editor.js:223-227`). The loop is gone and the readout says "No path yet". Repro: phone, Draw, close a loop, pinch on empty space. Undo brings it back (`prevContour`, `:1219`, `:1228`), which is why this is not High. Fix: do not clear on press. Start the new path on release, or on the first move past the 5 px slop, and only when no second pointer arrived.
- **[Low] C11. Three fingers.** `release` handles `pointers.size === 1` and `=== 0` only (`:1388-1398`). Going from three to two leaves `drag.kind === 'pinch'` with `drag.d`, `drag.mx`, `drag.my` measured from a pair that may no longer be the first two map entries. The next move zooms by the ratio of two unrelated distances. Fix: on any release that leaves two or more pointers, recompute `d`, `mx`, `my` from the remaining pair.
- [Low] `Probe` to `Pinch` skips `hush()` (`:1392` only runs when the last finger lifts with `drag.kind === 'probe'`, but `drag` was replaced at `:1334`). The 900 ms `hushTimer` (`:806-807`) silences the voice anyway. Self-healing.
- [Low] `March` to `Pinch` leaves `march.auto` false (`:1303`). See C6.
- [Low] No `lostpointercapture` listener. With capture set (`:1291`) the browser still sends `pointerup` or `pointercancel` to `wrap`, so the map empties. Where `setPointerCapture` throws (the code allows for it), a release outside `wrap` is never seen and `drag`, `pointers` and `is-dragging` stick until the next full press and release. Fix: also listen for `lostpointercapture`, or listen for `pointerup` on `window`.
- Verified safe: unmount during a drag (`:1540-1549` removes every listener; nothing global is held).

---

### C.3 Contour editor (`js/field/contour-editor.js`)

The editor is told about one gesture at a time by its host. Its own `drag` says what is being moved: a vertex, a
handle, the whole contour, or a new circle. While an end of an open chain is dragged near the other end, `nearClose`
and `will` say that letting go would snap the contour shut. A tap on a piece opens a popover with its numbers.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> DragVertex: down on a vertex
  Idle --> DragHandle: down on a bend, arc or circle handle
  Idle --> DragPiece: down on a piece
  Idle --> NewPiece: down on empty space, tool set, open
  Idle --> NewCircle: down on empty space, circle tool
  NewPiece --> DragVertex: same gesture, fresh vertex
  DragVertex --> NearClose: end within 3 snap radii of start
  NearClose --> WillClose: end within the snap radius
  WillClose --> NearClose: moved away
  NearClose --> DragVertex: moved away
  WillClose --> Closed: up
  DragVertex --> Idle: up
  DragVertex --> Closed: tap on the start point while drawing
  DragVertex --> StartOnly: tap on an empty plane
  StartOnly --> Idle: next gesture
  DragHandle --> Idle: up
  DragPiece --> Idle: up after a move
  DragPiece --> Popover: up without a move
  NewCircle --> Idle: up
  Popover --> Idle: Done, Close, Escape, Delete
  Popover --> Closed: Close loop
  Closed --> Idle: host clears or undoes
  DragVertex --> Idle: cancel
  WillClose --> Idle: cancel
  NewCircle --> Idle: cancel, piece removed
```

Where it lives

- Flags: `tool`, `drag`, `will`, `nearClose`, `active`, `pop` at `js/field/contour-editor.js:63-68`.
- Press: `pointerDown` `:120-163` (vertex or handle `:124-135`, piece `:137-142`, new piece `:144-161`).
- Move: `pointerMove` `:165-182`, with a 5 px slop at `:167`. Snap test: `movePt` `:104-118`.
- Release: `pointerUp` `:184-215` (start only `:188-193`, popover `:194-195`, tap on start closes `:196-201`, snap closes `:202-208`).
- Cancel: `:217-229`. Keyboard path: `addByKey` `:232-248`, `nudge` `:249-259` (a nudge into the snap radius closes at once, `:255`), `cycle` `:265-273`.
- Popover: `openPopover` `:320-400`, `syncPop` `:420-429`, `closePopover` `:430-437`, placed every draw `:511`.
- Closed is a property of the contour, not of the editor: `js/field/contour.js:293`, `close` at `:325-340`.
- Host calls: `js/stations/flow.js:903-908`, `:1314`, `:1349`, `:1393`, `:1331`.

States × events

| State | down | move | up | cancel | key nudge | host Undo or New | contour changed elsewhere |
|---|---|---|---|---|---|---|---|
| Idle | picks a drag, or false | ignored (ok) `:166` | ignored (ok) `:185` | ignored (ok) `:218` | moves active handle | fine | `syncPop` if popover |
| DragVertex, DragHandle, DragPiece | n/a (host owns pointers) | handled | Idle or Popover or Closed | Idle, the move is kept [1] | UNHANDLED [2] | UNHANDLED [2] | n/a |
| NearClose | n/a | handled | Idle | Idle | UNHANDLED [2] | UNHANDLED [2] | n/a |
| WillClose | n/a | handled | Closed | Idle, end left on start, open [3] | UNHANDLED [2] | UNHANDLED [2] | n/a |
| NewPiece, NewCircle (fresh) | n/a | handled | Idle | Idle, piece removed | UNHANDLED [2] | UNHANDLED [2] | n/a |
| Popover | host closes menus; popover stays | n/a | n/a | n/a | fields refresh | host closes it `flow.js:1220`, `:1227` | closes if its piece is gone `:422` |

[1] `cancel()` only undoes a fresh piece. A cancelled move of an old vertex stays where the finger left it. [2] The
editor's `drag` holds indices (`j`, `i`). Keys and the Undo and New buttons can change the contour under a live drag.
`contour.movePoint` and `setHandle` refuse an index that no longer exists (`js/field/contour.js:361`, `:375`), so
nothing throws, but after `compact()` the same index can name another vertex. Needs a second input device or a second
finger on a dock button, so Low. [3] Finding C12.

Findings

- **[Low] C12. A cancelled snap leaves a contour that looks shut but is open.** `movePt` moves the end exactly onto the start while `will` is true (`:114`). `cancel()` clears `will` but does not move the end back and does not close (`:217-229`). Repro: drag the end onto the start until "let go to close" shows, then put a second finger down. The picture shows a loop; the readout says "along the path" and the residue line is missing. The Close loop button repairs it (`contour.js:331` falls through to the index merge). Fix: in `cancel()`, restore the vertex to where the drag began (keep `q0` in z units), or treat a cancel in WillClose as a close.
- [Low] The popover's fields close over the piece index `i` (`:276-318`). `Reverse` reopens with the mirrored index (`:387`); delete closes. Verified consistent.
- [Low] Style tag `style[data-for="field-contour"]` is reference counted (`:47-48`, `:60-61`, `:535-539`). Verified: `flow.js:908` calls `destroy()`.

---

### C.4 Flow: the integral as a walk

A marker walks along the contour and the running total is drawn beside it. `march.t` runs from 0 to 1, rests until
1.22, and starts again. `march.auto` says whether the clock moves it. The Play button owns `state.playing`, which
also freezes the particles. With reduced motion the walk starts parked at the end.

```mermaid
stateDiagram-v2
  [*] --> Walking: motion allowed
  [*] --> ParkedAtEnd: reduced motion
  Walking --> Resting: t reaches 1
  Resting --> Walking: t passes 1.22, back to 0
  Walking --> Paused: Pause
  Resting --> Paused: Pause
  Paused --> Walking: Play
  Walking --> Scrubbed: drag marker or turn dial
  Resting --> Scrubbed: drag marker or turn dial
  Scrubbed --> Paused: Pause
  ParkedAtEnd --> Walking: Play
  Walking --> NoPath: contour emptied
  NoPath --> Walking: a piece is added
  Walking --> Frozen: tab hidden or off screen
  Frozen --> Walking: shown again
```

Where it lives

- `march` at `js/stations/flow.js:228`; `state.playing` at `:221`.
- Clock: `:1506-1511` (needs `state.playing && march.auto && contour.count`, and no march or editor drag).
- Rest and restart: `:1508`. Dial: `:336-343` (`onInput` sets `march.auto = false`, `:339`). Marker drag: `:1301-1303`, `:1350-1353`.
- Play and Pause: `:1257-1263` (Play sets `march.auto = true` and rewinds from the end).
- New path resets `t`: `:1223`. Hidden or off screen: `:1491`, observer at `:1482-1486`.
- The numbers: `integral()` `:843-855` keyed on `contour.version` and the formula; `readLoop` `:857-891`.

States × events

| State | Play/Pause | drag marker | turn dial | contour edited | New | hidden | shown |
|---|---|---|---|---|---|---|---|
| Walking | Paused | Scrubbed | Scrubbed | keeps walking; drag of the editor holds the clock `:1506` | t = 0 | Frozen | n/a |
| Resting | Paused | Scrubbed | Scrubbed | keeps resting | t = 0 | Frozen | n/a |
| Paused | Walking | t moves, stays paused | t moves | fine | t = 0 | ignored (ok) | ignored (ok) |
| Scrubbed (`playing` true, `auto` false) | Paused | t moves | t moves | fine | t = 0, still not walking | ignored (ok) | UNHANDLED [1] |
| ParkedAtEnd | Walking | t moves | t moves | fine | t = 1 | ignored (ok) | ignored (ok) |

[1] There is no way from Scrubbed back to Walking except Pause then Play.

Findings

- **[Med] C6. The walk does not resume after a scrub.** `march.auto` is cleared by the dial (`:339`) and by a marker drag (`:1303`) and set again only inside the Play handler (`:1259`). After one touch of the marker the walk stands still while the button shows the Pause icon and the particles still move. The reader has to press Pause and then Play. Fix: set `march.auto = true` again on release of the marker and on the dial's final input (`{ final: true }` is already passed, `js/field/dial.js:82`, `:94`), or show the parked state on the button.
- [Low] `integKey` is cleared in `setFn` (`:749`) and the key includes `state.fn.src` (`:844`). Verified: no stale total after a function change.

---

### C.5 Flow: the pulse (bright dots)

A pulse is a batch of particles in one pool (`js/field/pulse.js`). It can be sent once (button, Space, a tap), held
(a finger held down sends a small one every 0.17 s), or repeated by Auto. The dots are carried by the flow, or fly from
z to f(z), or show the turn and stretch of f′. With reduced motion a pulse is drawn at its end place and never moves.

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> Flying: Send, Space, tap, live hold, Auto tick
  Flying --> Flying: another pulse, pool recycles oldest tenth
  Flying --> Empty: every dot has aged out
  Flying --> Empty: function changed with a view reset
  Flying --> Held: tab hidden or off screen
  Held --> Flying: shown again
  Empty --> Still: Send with reduced motion
  Still --> Empty: aged out
```

Where it lives

- Pool: `js/field/pulse.js:88-91`, `emit` `:94-130` (recycle at `:106`), `step` `:150-185`, `draw` `:189-245`, `count` and `clear` `:247-248`. Lifetimes `:25-27`. Reduced motion: `still` at `:125`.
- Send: `firePulse` at `js/stations/flow.js:931-945`. Triggers: button `:1239`, Space or Enter `:1465`, tap `:1324`, live hold `:1325`, `:1513`, Auto `:1514`.
- Shape fallbacks when there is no path: `pulseKind` `:912-917`.
- Step and draw each frame: `:1515-1523`. Cleared on a function change with reset: `:744`.

States × events

| State | Send | live hold tick | Auto tick | mode leaves Pulse | function change | hidden | theme change |
|---|---|---|---|---|---|---|---|
| Empty | Flying (or Still) | Flying | Flying | ignored (ok) | ignored (ok) | ignored (ok) | ignored (ok) |
| Flying | Flying | Flying | Flying | dots fly on (by design) | Empty when the view resets `:744`; else dots keep old targets [1] | Held `:1491` | next draw uses new ink |
| Still | Still | n/a | Auto is off `:1514` | stays | Empty or stays | Held | fine |

[1] `setFn(f, false, …)` is not called with `resetView` false anywhere in the file today (`:407`, `:762` both pass true), so the stale-target case cannot be reached now. Unverified for callers added later.

Findings

- [Low] A live hold with `carry === 'deriv'` at a point where f′ is 0 or undefined emits nothing and, being a "small" pulse, says nothing (`:940-944`). The first tap does say so. Fine.
- [Low] The pool size is fixed at mount from `(pointer: coarse)` (`:213`, `:234`). No transition if an external mouse is plugged in. Fine.

---

### C.6 Flow: the picture underneath (CPU or GPU stage)

The colour and the particles are drawn by a "stage": either a GPU view (WebGPU or WebGL2) or a CPU canvas pair.
`rebuild()` builds the next stage and swaps it in. Every await inside is guarded by a ticket (`stageToken`) and the
`unmounted` flag. A lost device, or a function the GPU refuses, marks that stage dead and rebuilds.

```mermaid
stateDiagram-v2
  [*] --> Building
  Building --> Cpu: standard mode, or no backend, or 5 failures
  Building --> Gpu: rich mode and the view started
  Gpu --> Building: device lost, failures plus 1
  Gpu --> Building: shader refused this function, failures set to 99
  Gpu --> Building: render mode changed
  Cpu --> Building: render mode changed
  Building --> Building: newer rebuild supersedes
  Gpu --> Gone: unmount
  Cpu --> Gone: unmount
  Building --> Gone: unmount
```

Where it lives

- `stage`, `stageToken`, `gpuFailures`: `js/stations/flow.js:455-457`. `unmounted`: `:231`.
- `rebuild` `:652-678` (ticket checks at `:658`, `:662`, `:668`; two attempts `:660`; swap `:669-675`).
- GPU stage: `makeGpuStage` `:473-520`; `onLost` `:477`; refused function `:488-500`; `destroy` `:518`.
- CPU stage: `makeCpuStage` `:522-650`.
- Triggers: start `:1537`, render mode `:1527`, theme (options only) `:1528`.
- Resize: `resize` `:1173-1186` calls `stage.resize()`; observer `:1187-1191`.
- Hint and badge: `syncHint` `:680-696` (guarded `:692`).
- Unmount: `:1540-1549`.

States × events

| State | render mode change | device lost | shader refused | resize | theme | function change | unmount |
|---|---|---|---|---|---|---|---|
| Building (old stage still drawing) | newer Building | old stage marks dead, newer Building | newer Building | old stage resized; new one is sized at swap `:673` | options on old stage | `setFunction` on old stage; new one reads `compiled` at swap `:675` | token bumped, late stage destroyed |
| Cpu | Building | n/a | n/a | handled | redraw `:1528` | handled | destroyed |
| Gpu | Building | Building | Building, CPU for the visit | handled | options | handled, async, guarded by `fnToken` `:489-494` | destroyed |

No unhandled pair found.

Findings

- **[Low] C15. One refused function puts the visit on the CPU.** `:497` sets `gpuFailures = 99`. After that `rebuild` never tries the GPU again in this mount (`:656`), also for the other functions and also when the reader presses the rich button. The hint then says the graphics card "did not start" (`:688`), which is not what happened. Repro: rich mode, type a formula the shader compiler rejects, then pick `z^2`. Fix: remember the refusal per formula, and try the GPU again on the next `setFn`.
- [Low] Between a device loss and the swap, `tick` still calls `stage.frame` on the dead stage (`:1498`). Whether `view.frame` on a lost device is a quiet no-op is in `js/gpu/view*.js`, outside this slice. Unverified.
- [Low] `tick` re-arms `requestAnimationFrame` on every frame, also when hidden or off screen (`:1488-1491`). It returns at once in that case, so the cost is one empty callback per frame while visible-but-scrolled-away, and nothing while the tab is hidden (the browser stops rAF). Could cancel and re-arm from the observer instead.
- Verified safe: unmount while `rebuild` is awaiting (`:658`, `:662`, `:668` destroy the late stage); double `rebuild` from fast render-mode toggles (ticket).

---

### C.7 Flow: the typed formula

The "your own" chip opens a small form. A formula that parses becomes the function; one that does not shows an error
and leaves the old function drawn.

```mermaid
stateDiagram-v2
  [*] --> Preset
  Preset --> FormOpen: your own chip
  FormOpen --> Custom: Draw it, formula parses
  FormOpen --> FormError: Draw it, formula fails
  FormError --> Custom: fixed and drawn
  FormError --> Preset: a preset chip
  Custom --> Preset: a preset chip
  Custom --> FormError: new formula fails, old custom stays drawn
```

Where it lives: form and chip `js/stations/flow.js:238-242`; `drawCustom` `:757-763`; `setFn` `:719-756` (error path `:725-729`, error cleared `:730`); preset chips `:407`.

| State | Draw it, ok | Draw it, bad | preset chip | route change |
|---|---|---|---|---|
| Preset | Custom | FormError | Preset | remount |
| FormError | Custom | FormError | Preset, error cleared `:730` | remount |
| Custom | Custom | FormError (old custom stays) | Preset | remount; the formula is not in the route |

Findings

- [Low] A typed formula is not carried in the flow route (only the function id and the contour are read, `:208-212`), so a reload of a custom picture falls back to the default function. Two Planes does carry it (`volume.js:958-961`).
- Verified: unlike Two Planes (C5), the error line is cleared on every successful `setFn` (`:730`).

---

### C.8 Two Planes: the input shape and the Sketch arm

`state.path.kind` is the input: a point, a curve, a region (disk, annulus, patch), a grid, a sketch, or curves from
the Lab. Choosing Sketch "arms" the picture: handles hide, the cursor is a cross, and the next drag on the lower plane
is the path. Pressing the chip of the shape already on show opens its numbers instead.

```mermaid
stateDiagram-v2
  [*] --> Shape
  Shape --> Shape: another input chip
  Shape --> ShapeNumbers: chip of the shape on show
  ShapeNumbers --> Shape: close, Escape, press outside
  Shape --> Armed: Sketch chip
  Armed --> Sketching: press on the lower plane
  Sketching --> Sketched: release or cancel, two or more points
  Sketching --> Armed0: release with under two points
  Armed0 --> Shape: disarmed, old sketch or nothing shown
  Sketched --> Armed: Sketch chip again
  Armed --> Shape: another input chip
  Sketched --> Shape: another input chip
```

Where it lives

- `state.path`, `state.sketch`, `state.armed`: `js/stations/volume.js:170-174`.
- `chooseInput` `:888-905` (same chip opens numbers `:890`; arm `:892`; handles rebuilt `:901`; pulse `:904`). Chips `:194-196`.
- `arm` `:875-879` (class `vol-armed`, `touch-action`). Handles hidden while armed `:780`.
- Sketch gesture: press `:983-992`, move `:1000-1006`, release `:1018-1025`, `finishSketch` `:1050-1056`, live preview each frame `:1098-1105`.
- `setFn` keeps a sketch, a Lab drawing or a region across a function change (`:917-919`) and disarms (`:920`).
- Route token to input: `:165`, `:1137-1138` (`flight` means the grid, with the opening pulse).

States × events

| State | input chip | Sketch chip | press on plane | release | pointercancel | function change | projection change | Escape | unmount |
|---|---|---|---|---|---|---|---|---|---|
| Shape | Shape or ShapeNumbers | Armed | tap places z `:1026-1031` | n/a | tap dropped `:1026` | Shape, pulse | fine | n/a | cleaned |
| Armed | Shape | Armed (re-armed) | Sketching | n/a | n/a | disarmed `:920`, sketch kind kept | stays armed | UNHANDLED [1] | cleaned |
| Sketching | UNHANDLED [2] | UNHANDLED [2] | n/a | Sketched | Sketched with what was drawn [3] | UNHANDLED [2] | UNHANDLED [2] | ignored (ok) | window listeners removed `:1042-1048` |
| Sketched | Shape | Armed | tap places z | n/a | n/a | kept | fine | n/a | cleaned |

[1] There is no key that leaves Armed. The reader must pick another input. Low. [2] A chip pressed with another
finger during a sketch drag changes `state.path` while `drag.kind === 'sketch'` lives on. On release `finishSketch`
stores the points in `state.sketch` and calls `rebuildInput()` for whatever kind is now chosen, so the drawing is kept
but not shown. `view.controls.enabled` is restored at `:1023`. Nothing breaks. Low. [3] A cancelled sketch is accepted
as drawn (`:1040` routes `pointercancel` to `onUp`). Low; arguably right on a phone.

Findings

- [Low] Missing transition: Escape does not disarm Sketch (`:841` only handles Escape inside a popover).
- [Low] A handle key press rebuilds the whole input synchronously on every key (`:718`), while a handle drag defers to the frame clock (`:725`, `:1078`). For a region at high zoom (up to 3600 samples, `:421`) key repeat does more work than a drag. Performance note for the owner.

---

### C.9 Two Planes: handles and popovers

Handles are real buttons laid over the picture, moved every frame to where their point projects. A press goes to
the handle nearest the finger. A drag moves it; a press without a move opens a popover with the numbers. One popover
exists at a time (`pop`): shape numbers, the point z, or Show. A press anywhere else closes it.

```mermaid
stateDiagram-v2
  [*] --> Rest
  Rest --> Pressed: down on a handle
  Pressed --> Dragging: moved 5 px
  Pressed --> PopOpen: up without a move, click
  Dragging --> Rest: up or cancel, route synced
  Rest --> PopOpen: Enter on a handle, Show button, chip of the shape on show
  PopOpen --> Rest: close, Escape, press outside
  PopOpen --> PopOpen: a Show option, popover rebuilt
  PopOpen --> Pressed: down on a handle, popover closes
  Rest --> Hidden: Sketch armed or point off screen
  Hidden --> Rest: disarmed or back on screen
```

Where it lives

- `handles`, `hDrag`, `suppressClick`, `clickFor`: `js/stations/volume.js:701`, `:728`.
- Build: `buildHandles` `:703-724` (called only from `chooseInput`, `:901`). Definitions `:669-699`.
- Press, move, release: `:739-768`; nearest handle `:730-738`; capture `:747`; probe tone `:748`, `:765`.
- The click after a drag is swallowed: `:763`, `:710`, cleared by a zero timeout `:767`.
- Placement each frame: `placeHandles` `:777-786`.
- Popover: `pop` `:789`; `openPop` `:814-845`; `closePop` `:806-813`; values refreshed `:846-849` from `:725` and `:585`; outside press `:870-872`; Show body `:850-869`.

States × events

| State | down on handle | move | up | cancel | click | arrow key on handle | input chip | press outside | unmount |
|---|---|---|---|---|---|---|---|---|---|
| Rest | Pressed | ignored (ok) | ignored (ok) | ignored (ok) | PopOpen | moves it, rebuilds | handles rebuilt | n/a | `closePop`, DOM removed |
| Pressed | n/a | Dragging after 5 px | Rest, then click opens PopOpen | Rest | n/a | n/a | UNHANDLED [1] | n/a | removed |
| Dragging | n/a | handled | Rest, click swallowed | Rest, click swallowed, route synced [2] | swallowed | n/a | UNHANDLED [1] | n/a | removed |
| PopOpen | Pressed (outside press closes first) | n/a | n/a | n/a | n/a | values refresh | closed `:891` | Rest | closed `:1156` |

[1] `chooseInput` replaces every handle button (`:704`). The captured button leaves the page, capture is released,
and no `pointerup` reaches `handleHost`. `hDrag` keeps pointing at the old handle until the next press overwrites it.
`toneOff()` is called by `chooseInput` (`:898`), so no sound is left on. Needs a second finger on a chip. Low.
[2] A cancelled drag keeps the moved value and writes it to the route (`:764`). Low.

Findings

- [Low] `suppressClick` is cleared by `setTimeout(…, 0)` (`:767`). If the click event is delivered after that timeout (a slow frame), the popover opens at the end of a drag. Unverified in a browser. Fix: clear it inside the click handler only, and on the next `pointerdown`.
- Verified: popover field closures hold the `state.path` object of the moment (`:791`), and every path that replaces `state.path` goes through `chooseInput`, which closes the popover first (`:891`).

---

### C.10 Two Planes: Pulse and Repeat

A pulse is a wave: a clock from 0 to 1 that lifts the input's points up their rays, then holds until 1.3. Up to three
waves fly at once. The height slider follows the youngest rising wave. Repeat sends a new wave every 1.7 s. Moving the
slider by hand stops Repeat and every wave. With reduced motion a pulse steps the slider 0, 0.5, 1 instead.

```mermaid
stateDiagram-v2
  [*] --> Still
  Still --> Flying: Pulse, new input, new function, tap in Point mode
  Flying --> Flying: Pulse again, up to three waves, oldest reused
  Flying --> Landed: youngest wave reaches 1
  Landed --> Still: every wave past 1.3, slider back to 0
  Flying --> Still: slider moved by hand, new input
  Still --> Repeating: Repeat on
  Repeating --> Repeating: every 1.7 s
  Repeating --> Still: Repeat off, slider moved by hand
  Still --> Stepped: Pulse with reduced motion
  Stepped --> Stepped: Pulse, 0.5 then 1 then 0
  Flying --> Paused: off screen or tab hidden
  Paused --> Flying: shown again
```

Where it lives

- `waves`, `repeatClock`, `byWave`: `js/stations/volume.js:626-627`. `state.repeat`, `state.lift`: `:172`.
- `pulse` `:643-658` (reduced branch `:645-651`; slot choice `:652-653`). `setRepeat` `:659-664`. `stopWaves` `:638-642`.
- Clock: `:1080-1097` (`WAVE_SECONDS` `:49`, `REPEAT_SECONDS` `:50`; landing cue `:1086`; slider follows `:1092-1093`).
- Slider by hand: `:968-973`. Buttons: `:220-221`; disabled without WebGL `:257`.
- Who pulses: `:904`, `:921`, `:1030`, `:1055`, `:1143`.
- The frame clock only runs while the view is on screen (`js/core/three-view.js:1708`, `:1947-1952`).

States × events

| State | Pulse | Repeat | slider by hand | new input | new function | reduced motion | hidden |
|---|---|---|---|---|---|---|---|
| Still | Flying | Repeating | lift set | Flying | Flying | Stepped on Pulse | n/a |
| Flying, Landed | Flying | Repeating | Still | waves stopped, then Flying | Flying | n/a | Paused |
| Repeating | Flying, clock reset `:656` | Still (waves finish) | Still, Repeat off `:969` | waves stopped; Repeat stays on | stays on | n/a | Paused |
| Stepped | Stepped | UNHANDLED [1] | lift set | lift 0 | lift 0 | n/a | n/a |

[1] Finding C10.

Findings

- **[Low] C10. Repeat is a dead button under reduced motion.** `setRepeat` forces `state.repeat` to false when motion is reduced (`:660`), but the button is only disabled when WebGL is missing (`:257`). The reader presses it and nothing happens; `aria-pressed` stays false. Fix: disable it with a title, as the flow station does for Auto (`flow.js:957-958`).
- [Low] `pulse()` reads `stage` and `view` without a `disposed` check, and `mv.volume.pulse` is public (`:1149`). After unmount the `mv.volume` entry is deleted (`:1161`), so only a caller that kept the function can reach it. Fine.
- Verified: a new input calls `stopWaves()` and `setLift(0)` before the new pulse (`:896-897`, `:904`), so no wave from the old shape lifts the new one.

---

### C.11 Two Planes: projection, the camera tween, Slow orbit, Flat

Five chips choose where the camera stands. Orbit, Side and Front move the camera along a 0.8 s tween; Top ends by
switching the layout so only the input plane shows; Flat turns the orbit controls off and draws the two planes side by
side with fixed cameras. Turning by hand always ends a tween and presses Orbit. Slow orbit is the controls' own
auto-rotate.

```mermaid
stateDiagram-v2
  [*] --> Orbit
  Orbit --> Tween: Side, Front or Top chip
  Tween --> Side: tween ends
  Tween --> Front: tween ends
  Tween --> Top: tween ends, top layout applied
  Side --> Tween: another chip
  Front --> Tween: another chip
  Top --> Tween: another chip
  Tween --> Orbit: turned by hand
  Side --> Orbit: turned by hand
  Front --> Orbit: turned by hand
  Top --> Orbit: turned by hand, volume layout back
  Tween --> Stale: zoom, pan, handle press or sketch press
  Stale --> Tween: any chip
  Stale --> Orbit: turned by hand
  Orbit --> Flat: Flat chip
  Side --> Flat: Flat chip
  Flat --> Orbit: Orbit chip, instant
  Flat --> Side: Side chip, instant
  Orbit --> Orbiting: Slow orbit on
  Orbiting --> Orbit: Slow orbit off, Top or Flat chosen
```

Where it lives

- `cam` (with `cam.tween`) at `js/stations/volume.js:260`; `state.view`, `state.orbit` at `:172`; `VIEWS` at `:39-45`.
- `goView` `:301-336` (Flat `:310-319`; instant when reduced, forced, or leaving Flat `:323-331`; tween start `:332-335`). Chips `:212-215`.
- Tween step: `:1064-1077` (layout applied at the end, `:1075`).
- Hand turn: `onStart` `:376-380`, `onEnd` `:381`. Keys `:385-392`. Wheel `:396-405`.
- Tween cancelled by: `:311`, `:324`, `:348` (zoom), `:355` (pan), `:377` (hand), `:391` (keys), `:746` (handle press), `:988` (sketch press).
- Slow orbit: `setOrbit` `:337-344`; turned off for Top and Flat `:309`; leaves Top or Flat when turned on `:340`.
- Resize: `:407-411` (skipped during a tween). `applyCam` `:271-286`; `readCam` `:287-296`.
- Flat pan and pinch on the canvas: `:993-996`, `:1007-1016`.

States × events

| State | chip Orbit/Side/Front | chip Top | chip Flat | turn by hand | zoom or pan | handle or sketch press | Slow orbit | resize | reduced motion |
|---|---|---|---|---|---|---|---|---|---|
| Orbit, Side, Front | Tween | Tween | Flat | Orbit | pose kept, chip kept | fine | Orbiting | `applyCam` | chips jump, no tween `:323` |
| Top | Tween | Top | Flat | Orbit, volume layout `:378` | zoom in Top | fine | Orbit first `:340` | `applyCam` | jump |
| Tween | new Tween from the pose now | new Tween | Flat | Orbit | UNHANDLED [1] | UNHANDLED [1] | orbit and tween fight [2] | skipped `:408`; the next tween frame uses the new aspect | n/a |
| Flat | instant | instant, top layout `:328` | Flat | controls off | flat window moves | fine | Orbit first | stage lays out panes each frame | fine |
| Orbiting | Tween while rotating [2] | Tween, orbit off | Flat, orbit off | Orbit, still rotating | fine | fine | off | UNHANDLED [3] | not checked [4] |

[1] Finding C9. [2] `controls.update()` applies auto-rotate each frame (`three-view.js:1735`) and `applyCam` then
overwrites the camera from the tween, so the tween wins until it ends; then the orbit carries on from the end pose.
Reads as fine. [3] Finding C4. [4] `setOrbit` does not look at reduced motion (`:337-344`). The reader asked for it
by hand, so this is a judgement call for the owner.

Findings

- **[Med] C4. A resize during Slow orbit snaps the view back.** Auto-rotate moves the camera inside the controls. `cam.theta` and `cam.phi` are only read back in `readCam`, which runs on the controls' `end` event, in `zoomBy`, `panBy` and at the start of a tween (`:287`, `:332`, `:349`, `:367`, `:381`). The resize observer calls `applyCam()` (`:408`), which places the camera from the stale `cam.theta` (`:280-281`). Repro: turn Slow orbit on, wait a few seconds, resize the window or rotate the phone. The box jumps back to the angle where the orbit began. Fix: in the observer, call `readCam()` before `applyCam()` when `state.orbit` is on (or whenever no tween runs).
- **[Low] C9. A cancelled tween leaves the wrong chip pressed.** `goView('side')` presses the chip at once (`:305`) and starts the tween (`:335`). A wheel zoom (`:348`), a pan (`:355`), a press on a handle (`:746`) or a sketch press (`:988`) sets `cam.tween = null` and nothing else. The camera stops part of the way, the Side chip stays pressed, and for Top the `top` layout at `:1075` is never applied, so both planes show under a chip that says "the input plane only". Only a hand turn re-presses Orbit (`:379`). Repro: press Top and scroll the wheel within 0.8 s. Fix: one `cancelTween()` that either jumps to the end (`goView(state.view, true)`) or calls `pressView('three')`.
- **[Low] C13. Slow orbit under Side or Front.** Auto-rotate does not fire the controls' `start` event, so `pressView('three')` at `:379` never runs. The camera leaves the Side pose while Side stays pressed. Fix: `setOrbit(true)` should press Orbit for every view, not only for Top and Flat (`:340`).
- **[Low] C16. Always-on frame loop.** `view.onFrame` registers a callback (`:1061`), and three-view keeps scheduling frames while any callback exists (`three-view.js:1742`). Each frame runs `stage.applyLayout()`, `updateMatrixWorld()`, `placeLabels()` and `placeHandles()` (`:1108-1111`) even when nothing changed. It stops off screen. Fix for the owner: run those four only when the camera, the layout or the size changed, and let the loop go idle.

---

### C.12 Two Planes: the typed formula and the route

"Your own" opens a form. A formula that parses becomes the function, is saved in the store and is written into the
address when it fits. The station rewrites the address with `history.replaceState` on every choice, without telling
the router.

```mermaid
stateDiagram-v2
  [*] --> Preset
  Preset --> CustomOk: Your own chip, stored formula parses
  Preset --> CustomBad: Your own chip, stored formula fails
  CustomOk --> CustomBad: submit a formula that fails
  CustomBad --> CustomOk: submit a formula that parses
  CustomOk --> Preset: a preset chip
  CustomBad --> PresetWithStaleError: a preset chip
  PresetWithStaleError --> CustomOk: Your own chip, parses
  [*] --> SilentFallback: route names a custom formula that fails
  SilentFallback --> Preset: any chip
```

Where it lives

- Form and error line: `js/stations/volume.js:203-204`. `chooseFn` `:923-927`. `applyCustom` `:928-936`. `setFn` `:910-922` (hides the form at `:914`, never touches the error line).
- Opening state from the route: `:165-167`, `:1131-1138`.
- `syncUrl` `:953-964` (formula in the address under 100 characters, `:958-961`). Called from `:764`, `:832`, `:903`, `:921`.
- The router copes with the rewritten address on a focus switch (`js/app.js:435`).

States × events

| State | preset chip | Your own chip | submit ok | submit bad | reload | focus switch |
|---|---|---|---|---|---|---|
| Preset | Preset | CustomOk or CustomBad | n/a | n/a | same from route | same route kept |
| CustomOk | Preset | CustomOk | CustomOk | CustomBad | same when the formula fit the address, else the stored one | kept |
| CustomBad | UNHANDLED [1] | CustomBad | CustomOk | CustomBad | route still names the last good function | kept |
| SilentFallback | Preset | CustomOk or CustomBad | n/a | n/a | same | kept |

[1] Finding C5.

Findings

- **[Med] C5. The error outlives the form.** `applyCustom` shows the error and presses the "Your own" chip while `state.fn` is still the old function (`:930-931`). Two contradictions follow. First, chip and picture disagree until the formula is fixed. Second, choosing a preset calls `setFn`, which hides the form (`:914`) but not `customError`, so a red "cannot read…" line stays under the chips for a function that is fine. Repro: Your own, type `z^`, press the submit button, then press `z²`. Fix: set `customError.hidden = true` at the top of `setFn`, and keep the old function's chip pressed (or mark the custom chip `aria-invalid`) while the formula is bad.
- [Low] SilentFallback: a link whose custom formula fails to parse opens the first function with no message (`:1132-1138`), and the address keeps the bad token until the next choice. Fix: show the same error line and open the form.
- [Low] `syncUrl` is not called by `goView`, `setShade`, the slider or Repeat. By design those are not in the route (handoff: "A typed formula is not carried in the URL" is now out of date, see `:958-961`).

---

### C.13 Two Planes: rich drawing and the light along the rays

Rich mode gives the stage more samples and, when "Light along the rays" is on, a field of sparks that run up the rays.
`syncRich` awaits the GPU probe, guarded by a ticket and `disposed`.

```mermaid
stateDiagram-v2
  [*] --> Standard
  Standard --> Probing: rich mode asked, at mount or on change
  Probing --> Rich: WebGL2 or WebGPU present
  Probing --> Standard: none, or superseded, or unmounted
  Rich --> Probing: render mode changed
  state Rich {
    [*] --> SparksOn: flow flag true
    SparksOn --> SparksOff: Light chip off
    SparksOff --> SparksOn: Light chip on
    SparksOn --> SparksFrozen: reduced motion and not asked by hand
  }
```

Where it lives: `state.rich`, `state.flow` at `js/stations/volume.js:172`; `syncRich` `:1116-1127` (ticket `richSeq`, guard `:1123`); densities `:416`; `syncSparks` `:547-552`; tick `:1106` (`flowAsked` at `:1059`, set by the chip at `:864`); stage side `js/volume/stage.js:913-979`.

| State | render mode change | Light chip | reduced motion | unmount during probe |
|---|---|---|---|---|
| Standard | Probing | chip hidden `:864` | n/a | ignored (ok) `:1123` |
| Probing | newer Probing wins | n/a | n/a | ignored (ok) |
| Rich | Probing, then Standard, input rebuilt | sparks built or dropped | sparks drawn but not ticked unless asked by hand | disposed |

Findings

- [Low] `state.flow` starts as `!reduced()` (`:172`). When the system setting changes while the page is open, nothing updates it. The tick test at `:1106` reads `reduced()` live, so sparks freeze at once, which is the safe direction.
- [Low] A lost WebGL context is handled by `js/core/three-view.js` (message at `:58`, loop goes dormant at `:1724`). Whether the stage's own spark shader and painted textures come back after a restore is not visible in this slice. Unverified.
- Verified: unmount order is tone off, popover closed, listeners, stage, view (`:1152-1164`); `syncRich` cannot write after that (`:1123`).

---

### C.14 The Experimental Lab: the tab loader

Four tabs. Nothing is imported until a tab is opened. `ticket` makes a slow import lose to a newer click, and `dead`
makes it lose to an unmount. The tab is written into the address with `replaceState`, so it is not a history entry.

```mermaid
stateDiagram-v2
  [*] --> NoTab: route xlab
  [*] --> Loading: route xlab-id
  NoTab --> Loading: tab click
  Loading --> Mounted: import done, mount returned
  Loading --> Failed: import or mount threw
  Loading --> Loading: another tab click, ticket bumped
  Mounted --> Loading: tab click, old experiment destroyed
  Failed --> Loading: tab click
  Mounted --> Gone: unmount
  Loading --> Gone: unmount, late import dropped
  Failed --> Gone: unmount
```

Where it lives

- `destroy`, `ticket`, `dead`: `js/stations/xlab.js:30-32`. `open` `:49-66` (destroy old `:52`; address `:56`; import `:58`; guard `:59`, `:62`; failure note `:63`).
- Start from the route: `:67-69`. Unmount: `:71-77`. Contract for experiments: `:3-6`.

States × events

| State | tab click | same tab click | import resolves | import rejects | hash change to another xlab id | unmount |
|---|---|---|---|---|---|---|
| NoTab | Loading | n/a | n/a | n/a | router remounts the station | Gone |
| Loading | Loading (newer wins) | Loading again | Mounted | Failed | remount | Gone, result dropped |
| Mounted | Loading | destroyed and mounted again | n/a | n/a | remount | Gone |
| Failed | Loading | UNHANDLED [1] | n/a | n/a | remount | Gone |

[1] A second `import()` of a module that failed to load returns the same failure in Chromium (the router's own
comment says so, `js/app.js:398-400`). Clicking the tab again cannot recover. The note does not say to reload.

Findings

- **[Low] C14a. No working retry.** See [1]. Fix: the failure note should offer a reload button, as the router's panel does.
- **[Low] C14b. Tab semantics are half there.** The buttons have `role="tab"` and `aria-selected` (`:38`) but no `aria-controls`, the panel has no `aria-labelledby` (`:33`), every tab is a Tab stop, and there are no arrow keys. Either finish the pattern (roving tabindex, Left and Right) or use plain buttons with `aria-pressed`.
- [Low] If `mod.mount` throws half way, `destroy` stays null and whatever listeners or timers the experiment had already started are not undone (`:60-64`). The four experiments build their DOM before starting anything, so today this is theory. Unverified.
- [Low] A tab click writes the address with `replaceState` (`:56`), so Back leaves the Lab instead of going to the tab before. By design, but it differs from every other deep link on the site.
- Verified safe: tab switch during a slow import (ticket, `:59`); unmount during a slow import (`dead`, `:59`); double click on a tab (the first mount is destroyed before the second starts, `:52`).

---

### C.15 Fluid tank (`js/xlab/tank.js`, `tank-gl.js`)

Before Start the tank is a still picture drawn on a 2D canvas. Start imports the WebGL2 code and makes the tank.
The loop then runs every frame but only steps the water while it is "awake" (always, for the Flow drive; for nine
seconds after a touch otherwise). Slow frames lower the resolution. A lost context goes back to the still picture.

```mermaid
stateDiagram-v2
  [*] --> Poster
  [*] --> NoGL: no WebGL2 or gpu none
  Poster --> Starting: Start
  Starting --> Running: tank made
  Starting --> Failed: import or WebGL2 failed
  Starting --> Gone: unmounted while loading
  Running --> Sleeping: no touch for 9 s, drive is not Flow
  Sleeping --> Running: touch, pulse, new function
  Running --> Hidden: off screen or tab hidden
  Hidden --> Running: shown again
  Running --> Lost: webglcontextlost
  Sleeping --> Lost: webglcontextlost
  Lost --> Starting: Start
  Running --> Gone: unmount
  Lost --> Gone: unmount
  Failed --> Gone: unmount
```

Where it lives

- Flags: `state.started`, `tank`, `dead`, `raf`, `seen`, `dirty`, `awakeUntil`, `scale` at `js/xlab/tank.js:69-83`.
- `start` `:413-446` (button disabled `:415`; guards `:418`, `:424`; failure `:423-431`). No-WebGL note `:470-473`.
- Loop: `tick` `:390-410` (hidden or off screen `:392`; live test `:397`; auto pulse `:400`; downscale `:409`). `wake` `:236`.
- Context lost: `:447-458`. Destroy in the GL layer: `js/xlab/tank-gl.js:546-556` (forces a context loss, `:554-555`).
- Pointer: `:326-359` (stir or turn chosen on press, `:332-335`; pinch `:348-355`).
- Unmount: `:490-503` (AbortController drops every listener, `:62-63`, `:494`).

States × events

| State | Start | function or drive chip | touch | context lost | context restored | hidden | theme | unmount |
|---|---|---|---|---|---|---|---|---|
| Poster | Starting | poster redrawn | ignored (canvas hidden) | n/a | n/a | n/a | poster redrawn | Gone |
| Starting | ignored (ok) `:415` | field rebaked, poster redrawn | ignored | n/a | n/a | n/a | fine | Gone `:418` |
| Running, Sleeping | n/a (hidden) | rebake, clear, pulse | stir or turn, wake | Lost | n/a | Hidden | params | Gone |
| Lost | Starting | poster redrawn | ignored | ignored (ok) `:449` | UNHANDLED [1] | n/a | poster | Gone |
| Failed | UNHANDLED [2] | poster redrawn | ignored | n/a | n/a | n/a | poster | Gone |

[1], [2] Finding C8.

Findings

- **[Med] C8. Start after a lost context can dead-end.** The handler calls `preventDefault()` so the browser may restore the context later, shows the Start button again and says "Press Start to fill it again" (`:447-458`). There is no `webglcontextrestored` listener. If the reader presses Start before the browser has restored the context, `createTankGL` runs on a lost context, throws, and the catch hides the Start box and leaves the button disabled (`:423-430`, `:415`). From Failed there is no way back but a reload, and the note now says the device cannot run the tank. Fix: keep the Start button disabled until `webglcontextrestored` fires (or swap in a fresh canvas on restart), and in the catch re-enable the button when the failure came after a loss. Timing against a real GPU reset is unverified; the path through the code is verified.
- [Low] `scale` only ever goes down (`:409`). After one slow spell (another tab's work, a thermal dip) the tank stays soft for the rest of the visit. Fix: raise it again after a run of fast frames.
- [Low] After Lost, `tick` keeps re-arming rAF and returning at `:392` because `tank` is null. One empty callback per frame until unmount or restart.
- [Low] With the Flow drive the water never sleeps (`:397`): the simulation runs at full rate for as long as the tank is on screen. That is the design; it does stop when hidden or scrolled away (`:392`, `:464-467`).
- Verified safe: unmount while `import('./tank-gl.js')` is pending (`:418`); double press of Start (`:414-415`); second finger during a stir (`:335`).

---

### C.16 Stereo sound (`js/xlab/binaural.js`)

Up to four probes, one per finger, each with its own voice. `armed` is the experiment's own sound switch. Arming
also turns the site's sound on, because that is what unlocks audio inside the click. When the site's sound is turned
off elsewhere the experiment disarms itself.

```mermaid
stateDiagram-v2
  [*] --> Silent
  Silent --> Armed: Start sound, site sound forced on
  Armed --> Silent: Stop sound
  Armed --> Silent: site sound turned off elsewhere
  state Armed {
    [*] --> NoProbe
    NoProbe --> Sounding: finger or key puts a probe down
    Sounding --> Resting: finger lifts, key idle 1.5 s, blur, capture lost
    Resting --> Sounding: probe taken again
  }
  Silent --> Gone: unmount, probes destroyed
  Armed --> Gone: unmount, probes destroyed
```

Where it lives

- `armed`, slots and `byPointer`: used at `js/xlab/binaural.js:210-243`; `arm` `:300-309`; button `:310`; site sound listener `:311`; stereo mode listener `:312`; `sync` `:289-298`.
- Probes: `take` `:210-233`, `lift` `:235-243`. Pointer events `:252-260` (lift on `pointerup`, `pointercancel` and `lostpointercapture`, `:259`). Keyboard probe `:263-277`.
- Function change drops resting readings: `:280-287`. Unmount `:331-336`.
- The AudioContext itself (suspended, running) lives in `js/core/sound.js`, outside this slice.

States × events

| State | Start/Stop | site sound off | site sound on | stereo mode change | probe down | probe up | tab hidden | unmount |
|---|---|---|---|---|---|---|---|---|
| Silent | Armed, site sound on | ignored (ok) | ignored (ok): stays Silent | status line | readouts only | rest | n/a | Gone |
| Armed | Silent, site sound stays on [1] | Silent | n/a | status line | sounds | rests | UNHANDLED [2] | Gone, site sound stays on [1] |

[1] Finding C7. [2] No `visibilitychange` handling here. A probe held by a mouse button while the tab is switched keeps
its slot. Whether it keeps sounding depends on `js/core/sound.js` suspending when hidden. Unverified.

Findings

- **[Med] C7. The experiment's switch changes a site setting and does not put it back.** `arm(true)` calls `setSoundOn(true)` (`:302`). `arm(false)` and the unmount do not call `setSoundOn(false)` (`:300-309`, `:331-336`). A reader who had sound off, tries Start sound, presses Stop sound and leaves now hears cues on every station. Contradictory pair the code can reach: `armed === false` with the site's sound on because of this page. Fix: remember whether this page turned the site sound on, and turn it back off on Stop and on unmount; or say in the status line that the header switch was turned on.
- [Low] `armed` true does not prove audio is running: if the context stays suspended after the click (autoplay policy, an interrupted iOS session) the status still says "Sound is on" (`:294-297`). Needs a state from `sound.js`. Unverified.
- Verified safe: more than four fingers (`:213-214` ignores the fifth); lost capture (`:259`); unmount with a probe held (`:332`).

---

### C.17 Touch feedback (`js/xlab/haptics.js`, `haptics-out.js`)

The device has one of three backends, found once: vibration, the iOS switch tick, or none (a ring and a soft click).
The experiment makes its own output object with output off, so nothing buzzes until "Turn feedback on". A drag runs a
pulse train whose rate follows the value; crossings fire single ticks. The train stops on release, on a hidden tab,
and 0.7 s after the last key.

```mermaid
stateDiagram-v2
  [*] --> OutputOff
  OutputOff --> OutputOn: Turn feedback on
  OutputOn --> OutputOff: Turn feedback off, train stopped first
  OutputOff --> OutputOff: Try one tick, output on for one call
  state OutputOn {
    [*] --> Quiet
    Quiet --> Train: drag starts or arrow key
    Train --> Train: value changes, rate follows
    Train --> Quiet: release, cancel, capture lost, hidden, 0.7 s after a key
    Train --> Quiet: rate or intensity is 0
  }
  OutputOn --> Released: unmount
  OutputOff --> Released: unmount
```

Where it lives

- Backend choice: `hapticCaps` `js/xlab/haptics-out.js:63-92`. Output object: `createHaptics` `:94-201` (`out` `:96`; train `fire` `:143-150`; `pulse` `:168-181`; `stop` `:182-187`; hidden hook `:151-156`; `release` `:193-198`).
- Shared instance for other modules, output on by default: `:203-209`.
- Experiment: flags `js/xlab/haptics.js:83-94`; own output object, off, `:81`; drag `:316-327`; `endDrag` `:310-315`; key `:329-337`; switch `:348-355`; try `:356-361`; hidden `:363`; animation `frame` `:279-294`; unmount `:370-381`.
- Draw loop state is mirrored to `data-running` on the root (`:287`).

States × events

| State | feedback switch | Try one tick | drag | release | key | hidden | function chip | unmount |
|---|---|---|---|---|---|---|---|---|
| OutputOff, Quiet | OutputOn, one tick | one tick | ring only (train runs, output muted) | train stopped | ring only | stopped | readout | Released |
| OutputOn, Quiet | OutputOff | one tick | Train | n/a | Train for 0.7 s | n/a | readout | Released |
| OutputOn, Train | OutputOff, `stop()` first `:350` | tick, train resumes `:162-166` | rate follows | Quiet | Train, timer reset | Quiet (both hooks) | `near` reset `:342`; train keeps old rate until next move [1] | Released |

[1] After a function or quantity change the train keeps the old rate until the point moves (`:339-345` does not call
`moveTo`). Only reachable from the keyboard inside the 0.7 s window, or with a second finger. Low.

Findings

- [Low] Two fingers: the second press jumps the point; lifting either finger ends the drag for both (`:310-327` keeps one boolean, not a pointer id). The finger still down does nothing until pressed again.
- [Low] The double tick at a zero uses an untracked `setTimeout` (`:172`). It is guarded by `dead`, and after `release()` the output object has no label and no listeners, so nothing leaks. It can fire after the finger lifted, which is harmless.
- [Low] The shared instance (`haptics-out.js:203-209`) has output on from the first call, with no page switch. `js/core/probe.js` imports the hook. Whether a probe elsewhere on the site can vibrate a phone without the reader asking is in `probe.js`, outside this slice. Unverified; worth a look by the owner of sound and probes, because the Lab's contract (`xlab.js:5`) promises no output before a button press.
- Verified safe: tab hidden during a train (two independent stops, `haptics-out.js:156` and `haptics.js:363`); unmount during a train (`:373`).

---

### C.18 Star map walk (`js/xlab/ar.js`)

Several small machines share one screen. The picture is either stopped or started (`gl`). When started, looking
around is by drag, by the phone's motion sensors (`motionOn`), or inside a WebXR session (`xr`). The rear camera
(`stream`) is an optional backdrop. Each of the three device features has its own permission prompt and its own
ticket or guard.

```mermaid
stateDiagram-v2
  [*] --> Stopped
  Stopped --> Plain: Start, drag only
  Stopped --> AskMotion: Start with motion
  Stopped --> AskXR: Start in AR
  AskMotion --> Motion: allowed
  AskMotion --> Plain: refused or cannot ask
  Motion --> Plain: Motion off, or no readings in 2.5 s
  Plain --> AskMotion: Motion button
  AskXR --> XR: session started
  AskXR --> Plain: refused
  XR --> Plain: Leave AR, session ended
  Plain --> Stopped: Stop, context lost
  Motion --> Stopped: Stop, context lost
  XR --> Stopped: Stop
  Plain --> Paused: tab hidden or off screen
  Paused --> Plain: shown again
  Stopped --> Gone: unmount
  Plain --> Gone: unmount
  XR --> Gone: unmount
```

The camera, as its own small machine:

```mermaid
stateDiagram-v2
  [*] --> CamOff
  CamOff --> CamAsking: Camera button
  CamAsking --> CamOn: allowed, still started, still visible
  CamAsking --> CamOff: refused, or stopped, or hidden, or superseded
  CamOn --> CamOff: Camera button, Stop, tab hidden, AR session starts
```

Where it lives

- Flags: `dead`, `gl`, `raf`, `running`, `visible`, `motionOn`, `stream`, `camTicket`, `xr`, `walkHeld`, `noMotionTimer`, `motionSeen`, `xrOk` at `js/xlab/ar.js:186-187`, `:253-277`.
- Start and stop: `start` `:706-725`; `stop` `:726-748` (forces a context loss at `:739`); buttons `:751-757`. The renderer is made on the one shared `canvas` (`:199`, `:296`).
- Draw loop: `loop` `:495-500` (wants `gl`, no `xr`, not hidden, on screen, not dead); `tick` `:474-494`; `data-running` `:497`.
- Motion: `motionStart` `:562-594` (prompt `:565-572`; guard `:573`; no-readings timer `:585-592`); `motionStop` `:595-611`.
- Camera: `cameraStart` `:614-632` (ticket `:616`, guard `:624`); `cameraStop` `:633-643`; hidden tab `:832-835`.
- AR session: `xrStart` `:650-680` (guard after the first await `:656`; no guard after the second, `:666`); `xrEnded` `:687-703`; `Leave AR` `:755`.
- Context lost: `:830`. Observers: `:837-844`. Unmount: `:856-866`.
- Sensors and sky maths are pure helpers: `js/xlab/ar-sense.js:26-69`, `js/xlab/ar-sky.js:25-88`.

States × events

| State | Start buttons | Stop | Motion button | Camera button | Leave AR | context lost | hidden | prompt answered late | unmount |
|---|---|---|---|---|---|---|---|---|---|
| Stopped | Plain, AskMotion or AskXR | n/a (hidden) | n/a | n/a | n/a | ignored (ok) `:830` | n/a | dropped (`!gl`) | Gone |
| Stopped, after one run | UNHANDLED [1] | n/a | n/a | n/a | n/a | n/a | n/a | n/a | Gone |
| Plain | ignored (ok) `:707` | Stopped | AskMotion | CamAsking | n/a | Stopped | Paused, camera off | handled by guards | Gone |
| AskMotion | ignored (ok) | Stopped; late answer dropped `:573` | second prompt [2] | CamAsking | n/a | Stopped | Paused | n/a | Gone, dropped `:573` |
| Motion | ignored (ok) | Stopped | Plain | CamAsking | n/a | Stopped | Paused (sensors stay subscribed, silent) | n/a | Gone |
| AskXR | ignored (ok) | Stopped; late session ended `:656` | AskMotion | CamAsking | n/a | Stopped | Paused | n/a | Gone, session ended `:656` |
| XR, during `setSession` | ignored (ok) | UNHANDLED [3] | n/a | n/a | UNHANDLED [3] | UNHANDLED [3] | n/a | n/a | UNHANDLED [3] |
| XR | ignored (ok) | Stopped | hidden by the overlay | camera was turned off `:657` | Plain | Stopped | loop already off | n/a | Gone |

[1] Finding C1. [2] A second press while the prompt is open asks again; the two answers both run the tail of
`motionStart`. Adding the same listener twice is a no-op and the first no-readings timer handle is overwritten, so at
worst `motionStop` runs once from the orphan timer. On iOS the prompt is modal, so this needs a desktop test double.
Low. [3] Finding C3.

Findings

- **[High] C1. Stop, then Start, cannot draw.** `stop()` disposes the renderer and calls `forceContextLoss()` (`:738-739`). The canvas element is created once (`:199`) and `makeGL()` hands the same element to a new `THREE.WebGLRenderer` (`:296`). A context lost through the lose-context extension is not restored by the browser on its own, and `getContext` on that canvas returns the same lost context. So the second start either throws inside three.js (caught at `:708-713`: "This device could not make the 3D picture") or draws nothing. The same path runs after a real context loss, where the message even says "Press Start to bring it back" (`:830`). Repro: open the Star map, Start, Stop, Start again. Verified by reading; not run. Fix: make a fresh `<canvas>` in `start()` and replace the old one in the stage (move the `webglcontextlost` listener with it), or keep the forced loss for the unmount only and just dispose on Stop.
- **[Med] C3. Missing guard after `await setSession`.** `xrStart` checks `dead` and `gl` after `requestSession` (`:656`) but not after `gl.renderer.xr.setSession(session)` (`:666`). Two things can happen during that await. (a) Stop or unmount: `gl` becomes null and `:669` throws on `gl.group`, as an unhandled rejection out of `start()`. (b) The session ends at once (the reader refuses the camera inside the AR prompt, or the system ends it): `xrEnded` runs, sets `xr = null` and clears the AR look; then `:669-679` put it all back: the sky shrunk to 0.2, the stage transparent (`is-xr`), the HUD hidden, "Leave AR" shown, and the renderer's animation loop pointed at `xrTick`, which returns at once because `xr` is null (`:647`). The page shows the AR state with no session, and "Leave AR" does nothing (`:755` checks `xr`). Fix: after `:666` add `if (dead || !gl || xr !== session) return;`.
- [Low] `stop()` then `dead = true` in the unmount (`:858-859`): `xrEnded` inside `stop()` still sees `dead` false and repaints once (`:702`). Harmless.
- [Low] Motion sensors stay subscribed while the tab is hidden (`:832-835` only stops the camera). Browsers send no sensor events to a hidden page, so nothing runs. Fine.
- [Low] `noMotionTimer` sets `motionSeen = false` for the rest of the mount (`:588`), so the capability line says "no readings came" (`:244`) and a later successful `motionStart` waits without the "Waiting…" hint (`:583` tests `!motionSeen`, which is true for false, so the timer does run again). Reads as fine.
- Verified safe: camera prompt answered after Stop, after a hidden tab, or after a second request (`:624`, ticket bumped in `cameraStop` `:634`); AR prompt answered after unmount (`:656`); `isSessionSupported` resolving after unmount (`:849`); Walk held when the loop stops (`:499`, and `lostpointercapture` at `:763`).
