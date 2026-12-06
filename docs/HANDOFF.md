# Handoff: the explore round (written 2026-12-06)

Read this first if you are a new session picking up this work. Delete this file once its last step is done.

## Where things stand

- **`main` is at `0948ff9`.** That is what is live. Pushing to `main` runs `.github/workflows/deploy.yml`, which copies the site to `gh-pages` (GitHub Pages). It also deploys to Cloudflare Pages, but only if the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets exist; they do not, on purpose (see Cloudflare below).
- **The work branch is `claude/admiring-darwin-vtfkeg`, at `18e786b` plus this handoff commit.** It holds the whole explore round, about 14,000 added lines, which is **not on `main` yet**. `git merge-base --is-ancestor origin/main HEAD` holds, so it fast-forwards.
- **The user asked for this round to be pushed to `main`** once it is fixed and reviewed. The two steps below come first.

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

## Next steps, in order

1. **Apply the maths review below.** It was done on `18e786b` and nothing from it is applied yet.
2. **Run a code review of `git diff 0948ff9..HEAD`.** One was started but did not finish, so nothing came back. The scope is in the next section.
3. **Run every check** (see Checks) and fix what fails.
4. **Push to `main`.** Run `git push origin HEAD:main` from the work branch: it is a fast-forward, and the user gave permission. Then watch the "Deploy site" run: `gh api "repos/CodexOperator/math-viz/actions/runs?head_sha=<sha>"`. GitHub has been slow to start runs, up to about 8 minutes. Then confirm `version.json` on `gh-pages` names the new commit.
5. **Cloudflare:** see below.
6. **Then the known gaps** listed at the end, as the user wants.

## The maths review (to apply)

It found no errors in the 195 general morph steps, the algebra map's identities apart from missing conditions, `js/volume/words.js`, or the flow notes. Line numbers refer to `18e786b`. If an item turns out wrong when you look, skip it and say why.

**(a) Wrong mathematics**

- **a1.** `js/morph/lib/series.js` :48, :55 and :56 (geo-sum), and :93 (geo-expand):
  - `${F.p(z)}^k` does not bracket a pure imaginary z, so z = i/2 renders `\sum 0.5i^k`, a different and divergent series.
  - Fix: use `const zp = F.isReal(z) && z.re >= 0 ? F.n(z.re) : R\`\left(${F.c(z)}\right)\`` (adapt to the helper names in `js/morph/fmt.js`) and `${zp}^k` / `${zp}^n`.
  - Then check every values track for a negative or non-real base under a power.
- **a2.** `series.js:36-37`: geo-sum with n = 2 prints the z² term twice, because the template is `1 + z + z² + ⋯ + zⁿ`.
  - Presets: `[{ z: '1/2', n: '4' }, { z: 'i/2', n: '4' }, { z: '-1/3', n: '3' }, { z: '0.9', n: '10' }]`
  - `ok`: n from 3 to 40, with the message "Choose n from 3 to 40."
- **a3.** `js/morph/lib/complex.js:170` (complex-power). The caption justifies z^c = e^{c Log z} by "a power of a power multiplies the exponents", which is false in ℂ. Replace it with:
  `'**Define** $z^c$ to be $e^{c\\operatorname{Log} z}$: the principal value. It copies the real rule $(e^a)^b = e^{ab}$, but in $\\mathbb{C}$ that rule is not a theorem: $(e^{2\\pi i})^{1/2} = 1$ while $e^{\\pi i} = -1$.'`

**(b) Misleading or loose**

- **b1.** `series.js:70`: `'After $N + 1$ rounds: the terms $1$ to $z^N$ and the remainder $\\dfrac{z^{N+1}}{1 - z}$.'`
- **b2.** The book defines sin z and cos z by power series, not by exponentials.
  - `js/morph/lib/calculus.js:15`: `'Divide by $2i$: the factor crosses and drops underneath. This is the exponential form of $\\sin z$, true for every complex $z$.'` Check cos-from-exp for the same claim.
  - `js/data/algebra/index.js:205`: `'The two coordinates of a point going round the unit circle. For complex $z$ the book defines them by power series; the exponential forms below are equivalent.'`
- **b3.** Conditions missing from identities in `js/data/algebra/index.js`. Keep `tools/check-morphs.mjs` testing each one only where it is true.
  - :176 append `\quad (a, b > 0)`, with the note `'Real and positive only. For $\\operatorname{Log}$ the two sides can differ by $2\\pi i$.'`
  - :177 append `\quad (a > 0,\ x \text{ real})`.
  - :263, d/dz Log z = 1/z: append `\ \ (z \text{ not } 0 \text{ and not on the negative real axis})`, and test it on complex z off the cut, not only positive reals.
  - :116 append `\quad (m, n \text{ integers})`.
  - :117 append `\quad (n \text{ an integer})`.
  - :328, the finite geometric sum: append `\quad (z \ne 1)`.
  - :437, z^c: append `\quad (z \ne 0,\ \text{principal value})`.
  - Add to node `log-z`: `Log(z1 z2) = Log z1 + Log z2 + 2kπi, k ∈ {−1, 0, 1}`, with the note "Equal only when Arg z1 + Arg z2 stays in (−π, π]."
- **b4.** `js/data/morph-links.js:224-235`. rev-ps-1, hw-4-4-3a and pr-4-3-3 have L = 0 and ρ = ∞, but they link `ratio-nzn` steps 5 and 6 (ρ = 1).
  - Point those three at `ratio-exp` steps 2, 5 and 6.
  - hw-4-4-3b (ρ = 0): keep only its step-2 link.
  - rev-ps-2, pr-4-4-3d and pr-4-4-3j are fine as they are.
- **b5.** `morph-links.js:272`: the key `'problem:rev-seq-2/2'` should be `'problem:rev-seq-2/1'` (Euler is used in step 1).
- **b6.** `js/data/moments.js:321` (rev-pf-2/1): `'Bounded means one M works on every circle, however big. The picture uses M = 1; in this problem M = 3, and the squeeze is the same.'`
- **b7.** `moments.js:149` (rh-pnt-error): `'The error ψ(x) − x wiggles. The band is √x (ln x)²/8π. Past about x = 74 the error stays inside it; RH says it does so for ever.'`
- **b8.** Captions in `moments.js`:
  - `concept:greens-theorem` (:123): `'Nothing singular is inside. Green’s theorem (with f′ continuous) turns the loop integral into an integral over the inside, and the Cauchy-Riemann equations make that 0. The picture shows the same 0 by shrinking the loop.'`
  - `concept:morera` (:134): `'This picture is the forward direction: analytic gives total 0. Morera is the converse: if f is continuous and every closed loop in a domain gives 0, then f is analytic.'`
  - `concept:cif-derivatives` (:131): append `' (This picture shows only the n = 0 case.)'`
  - `concept:rh-proof-statistic` (:153): `'Each zero puts one wave into the prime count ψ(x). The proof studies a smoothed version, G(y), where the sum over zeros converges absolutely.'`
  - `concept:rh-proof-landau` (:154): append `' This is only the first idea behind step 3.'`
  - `concept:rh-lean` (:156): `'An analogy only: a checked proof is a chain, and the checker tests every link. (This picture was drawn for induction.)'`
  - rev-pf-1/3: append `' Here L is half a circle; in the problem L = 2π, so ML = 4π.'`
- **b9.** Smaller links and captions:
  - `morph-links.js:198`, `proc:liouville-argument/1`: it links node `cosh-sinh`, an unbounded function. Use node `modulus`, or add the caption "The opposite case: cos z is not bounded."
  - `morph-links.js:183`, `proc:contour-param/3`: use `two-pi-i` step 2.
  - t1-3-1-2 steps 2 and 3, and t1-p6 steps 2 and 3, linked to `cr-two-directions`: add the caption "The same two directions. Here the two answers disagree, so there is no derivative."
  - pr-4-4-12 steps 2 and 4: add the caption "The same move on 1/(z − a); the sign differs."
  - `moments.js:58`, `concept:domain`: `'Connected: a path that stays inside the set joins any two of its points. A domain is connected and open (this set would need its outer circle removed).'`

**(c) Wording**

- `moments.js:51`: `'The total angle keeps climbing. Arg z jumps back when z crosses the seam, so it stays in (−π, π].'`
- `moments.js:46`: `'The arrow between the two points is z₁ − z₂. Its length |z₁ − z₂| is the distance.'`
- `series.js:94`: `\text{the remainder does not shrink, so there is no series}`
- lec-geo-proof steps 1 and 2 linked to geo-sum: add the caption "Here S_n ends at z^n, one term later than in the problem."
- Plug-in formatting of negatives:
  - `complex.js:26-28` gives `\cos -\tfrac{\pi}{4}` and `e^{i\,-\tfrac{\pi}{4}}`; the same appears in de-moivre, solve-exp and log-def.
  - `complex.js:158` gives `0 + -1.571\,i`.
  - `base.js:78` gives `0 + (-1)\,i`.
  - polar-form gives `\sqrt{18}` instead of 3√2.
  - quadratic with b = 0 gives `z^2 + 0z + (-i)`.
  - Bracket negative angles and use signed parts.
- `js/motion/scenes/sequences.js:172`: the series-walk ratio readout divides by a zero first term for Σ n zⁿ. Guard it with `abs(d.terms[k - 1]) > 0`.
- `js/stations/flow.js:54`: "only poles make a loop collect anything" → "only singular points inside the loop can make it collect anything".

## The code review to run

The scope for the reviewer:

1. **Leaks across navigation:** animation loops, observers, window and document listeners, AudioContext voices, WebGL and WebGPU contexts, three.js resources. Navigate the new places 20 or more times and watch for "Too many active WebGL contexts".
2. **Deep links:**
   - `#t1/procedures`, `#t2/mindmap-cif~motion`, `#t2/algebra-geometric.geo-sum`, `#t2/algebra-thread.inverse`, `#t1/volume-sqrt-circle`, `#rh/flow-zeta`, `#t1/arithmetic-hw-1-2-4a`
   - back and forward, reload, and switching focus on each new place
3. **Races:** a lazy import that resolves after unmount, rapid double clicks on "See it move" and "Watch the algebra", a mode or theme switch mid-animation.
4. **The settings popover:** keyboard, Escape and outside click, the phone header, and a saved "rich" choice on a browser with no GPU.
5. **Accessibility:** names, focus after closing, chatty live regions, and reduced motion (Playwright `reducedMotion: 'reduce'`).
6. **Layout:** iPhone 13 and 1280×800 in both themes, for overflow, overlap and tap targets under 44 px.
7. **Safari 16.4+ hazards in new code.**
8. **Pure helpers the checks miss:** `js/volume/maths.js`, `js/gpu/expr.js`, `js/morph/calc.js`.

## Checks

```
node tools/check-math.mjs --rh --quiet      # 398/398, RH 43/43
node tools/check-moments.mjs --quiet        # 278 moments, 0 errors
node tools/check-morphs.mjs --quiet         # 402 checks
node tools/check-gpu.mjs                    # 20022 checks
node tools/check-volume.mjs                 # 71 of 71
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
- **Reduced motion:** `css/theme.css` sets `transition-duration: 0.01ms !important`, so code that sets a style and measures it in the same tick reads a stale value.

## How the round was run (if you use agents again)

- **The user likes large rounds done by parallel Fable agents** (Agent tool, `model: fable`, `isolation: worktree`), each owning separate files, with shared contracts committed first.
- **Agent worktrees are cut from `main`, not from the work branch.** Tell each agent to run `git checkout -B <name> claude/admiring-darwin-vtfkeg`, or to fast-forward, before starting.
- **Commits:**
  - Agent commits: one plain sentence, then a blank line and the `Claude-Session:` line, with no model names.
  - Merges onto the work branch: `git merge --no-ff`.
- **The site's writing style:** short, plain sentences that say what to look at; both themes; phone first; reduced motion respected.
