# Step algebra: how each kind of manipulation is shown

Written 2026-12-07 for loop 7 (branch `agent/alg7`). It records the display rules behind the algebra morphs in
`js/morph/lib/contour.js`, `sequences.js` and `elementary.js`, the sources they rest on, and what was rejected.

How to read the evidence labels:

- **read**: the page or PDF was fetched and read in this round (often an abstract or publisher page, not the full paper).
- **secondary**: only a summary by someone else was read (an encyclopedia page, a university news page).
- **not verified**: known from memory or from a search result only. Treat as a pointer, not as evidence.

No effect sizes are quoted unless they were on a page that was read.

## 1. Sources

### Worked examples and how to study them

| Source | Access | What it says, in our words | Rule it supports |
| --- | --- | --- | --- |
| Sweller & Cooper (1985), "The use of worked examples as a substitute for problem solving in learning algebra", *Cognition and Instruction* 2(1). | secondary: https://en.wikipedia.org/wiki/Worked-example_effect (publisher page refused the fetch) | Novices who studied worked algebra examples did better than novices who solved the same problems. | Show the whole derivation, one line at a time. Do not make the student derive first. |
| Atkinson, Renkl & Merrill (2003), "Transitioning from studying examples to solving problems", *J. Educational Psychology* 95(4). | read (abstract): https://asu.elsevierpure.com/en/publications/transitioning-from-studying-examples-to-solving-problems-effects-/ | Fading worked steps, together with prompts to name the principle behind a step, improved transfer without more study time. | Every step carries one sentence that names the rule used (bold lead-in: **Parameterize.**, **Triangle inequality:**). |
| Renkl, Atkinson & Maier (2000), report version of "From example study to problem solving: smooth transitions help learning". | read: https://www.psycharchives.org/handle/20.500.11780/196 . The 2002 journal version (with Staley) is not verified. | Fading from complete to incomplete examples beat example-problem pairs for near transfer. | Not built this round (see section 4: fading). |
| Rittle-Johnson & Star (2007), "Does comparing solution methods facilitate conceptual and procedural knowledge?", *J. Educational Psychology* 99(3). | secondary: https://www.gse.harvard.edu/ideas/usable-knowledge/08/12/developing-flexibility-math-problem-solving | Seeing two solution methods side by side gave more procedural knowledge and flexibility than seeing them one after the other. | Two routes to one answer share a screen: `param-speed` (two parameterizations, two aligned rows), and the "check" line that ends `int-t-cube`, `int-t-square`, `param-segment-exp`, `param-segment-z2`. |

### Multimedia principles

| Source | Access | What it says | Rule it supports |
| --- | --- | --- | --- |
| Mayer, "Principles for reducing extraneous processing in multimedia learning: coherence, signaling, redundancy, spatial contiguity, temporal contiguity", *Cambridge Handbook of Multimedia Learning*. | read (chapter abstract, 2005 edition): https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning-coherence-signaling-redundancy-spatial-contiguity-and-temporal-contiguity-principles/C98AB3A6CE760DD63C048936EA0B3B44 | Cut what is not needed; cue the structure; keep related words and pictures together in space and in time. | The sentence sits directly under the line it explains and changes with it. No decorative motion. |
| Mayer (2009), "Segmenting principle", ch. 9 of *Multimedia Learning*. | read (chapter page): https://cambridge.org/core/books/multimedia-learning/segmenting-principle/37240877DDA0362355ADB39936027982 | Learner-paced segments beat one continuous presentation, most for complex material and novices. | One algebraic move per step. The student presses to go on; "play all" is optional. |
| van Gog (2014), "The signaling (or cueing) principle", *Cambridge Handbook*, ch. 11. | read (chapter abstract): https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/signaling-or-cueing-principle-in-multimedia-learning/E1DB12F23DEC7C6BABF198FB991523F4 | Cues that point at the relevant part help. | Only the pieces that change are tagged and tinted, and only while they move. |
| Jiang & Sweller (2021), "The transient information principle", *Cambridge Handbook*, ch. 21. | read (chapter abstract): https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/transient-information-principle-in-multimedia-learning/670D96C3B9520320CE558AA855A49EE9 | Information that disappears is harder to learn from than information that stays. | The left side of a chain stays on screen through the whole chain (ε chains, ML proof). Each line can be stepped back. The problem's own text stays above the player. |
| Kalyuga (2007), expertise reversal. | secondary: https://en.wikipedia.org/wiki/Expertise_reversal_effect | Guidance that helps novices can slow down people who already know the move. | A step can be jumped to directly (the link opens the morph at the step the problem is on). |

### Animation and notation

| Source | Access | What it says | Rule it supports |
| --- | --- | --- | --- |
| Tversky, Morrison & Betrancourt (2002), "Animation: can it facilitate?", *Int. J. Human-Computer Studies* 57. | read (abstract page of the PDF): https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf | Once content is equal, animation has no reliable edge over still pictures; the evidence is "not encouraging". Motion helps when it matches the structure of the idea and can be perceived. | Motion is used only where something really moves in the algebra (a factor leaves an integral, two terms cancel, a term changes side). Everything else cross-fades. With reduced motion the whole line cross-fades. |
| Landy & Goldstone (2007), "How abstract is symbolic thought?", *J. Exp. Psych.: LMC* 33(4). | read (abstract): https://gwern.net/doc/math/2007-landy.pdf | Visual grouping that has nothing to do with the mathematics still changed how people read an expression. | A tagged piece is always a whole operand (a term with its sign, a factor, a bracket), never part of one. Pieces that travel together are tagged together. |
| Manim Community docs, `TransformMatchingTex`, `TransformMatchingShapes`, `TransformMatchingAbstractBase`. | read: https://docs.manim.community/en/stable/reference/manim.animation.transform_matching_parts.TransformMatchingAbstractBase.html | Sub-expressions with the same key are paired and travel; unmatched parts fade out or in; a key map can force a pairing. | This is the engine's model: a key in both lines travels, `from` forces a pairing, the untagged rest cross-fades. A piece keeps its key for the whole morph, so it keeps its identity. |
| Bret Victor, "Kill Math", "Explorable Explanations", "Up and Down the Ladder of Abstraction" (2011). | read: https://worrydream.com/KillMath/ , https://worrydream.com/ExplorableExplanations/ , https://worrydream.com/LadderOfAbstraction/ | Design essays, not experiments. They argue for moving between a general statement and concrete instances with adjustable values. | The symbolic line and the numeric line are the same step. "Plug in values" swaps one for the other in place, with the problem's numbers as the first value set. |
| Ottmar, Landy, Goldstone & Weitnauer (2015), "Getting from here to there!", *Proc. Cognitive Science Society*. | read (first page only): https://escholarship.org/content/qt4wj428kw/qt4wj428kw.pdf . The result is not verified. | A classroom study of a touch-based dynamic algebra notation. | None taken from it. Listed because the brief named it. |
| Weitnauer, Landy & Ottmar (2016), "Graspable Math: towards dynamic algebra notations that support learners better than paper". | not verified (no page could be fetched) | — | None. |
| Özçelik, Arslan-Arı & Çağıltay (2010), "Why does signaling enhance multimedia learning? Evidence from eye movements", *Computers in Human Behavior* 26(1). | read (record page): https://avesis.metu.edu.tr/yayin/4490e6fb-a7aa-48dd-99ee-44fb00a9bce4/why-does-signaling-enhance-multimedia-learning-evidence-from-eye-movements | Colour that came on for the item being discussed improved transfer and helped people find it. The material was a labelled picture, not equations. | Colour is temporary and tied to the move. No study of permanently colour-coded equations was found; that evidence is thin. |

### The standard derivations

| Source | Access | Used for |
| --- | --- | --- |
| Brown & Churchill, *Complex Variables and Applications*, 8th ed. | read (full text): https://www.math.utoronto.ca/~jeffrey/matd34/churchillbrown.pdf | Order and form of the standard steps: sec. 21 (Cauchy-Riemann: $u_x = v_y$, $u_y = -v_x$, $f' = u_x + i v_x$), sec. 40 (contour integral through $z(t)$: $\int_C f\,dz = \int_a^b f(z(t))\,z'(t)\,dt$), sec. 43 (upper bounds, the ML bound), sec. 50 and 51 (Cauchy's integral formula and its extension to derivatives), sec. 53 (Liouville). |
| Stein & Shakarchi, *Complex Analysis*. | contents page only: https://press.princeton.edu/books/hardcover/9780691113852/complex-analysis | Chapter order only (holomorphic functions, power series, integration along curves; then Goursat, Cauchy's theorem and formulas). Nothing in the morphs depends on it. |
| The course's own problems and procedures (`js/data/`). | read | The morphs follow the course's steps, step titles and numbers. Where the course and a textbook order differ, the course wins. |

## 2. Rules for every morph

1. **One move per step.** A step changes one thing. Its sentence names the rule in a bold lead-in and is at most two short sentences.
2. **A piece keeps its key.** A term that survives a step has the same key before and after, so it travels and is never redrawn from nothing. A tagged piece is a whole operand.
3. **Only real motion moves.** Travel, cancel, merge and copy are used for a term that the algebra really moves, cancels, merges or copies. The rest cross-fades.
4. **A marked relation.** The relation sign of a chain is its own piece (`rel`). It stays `=` while only identities are used and turns into `\le` at the step that uses an inequality, and the sentence says which inequality. Implications are written with $\Longrightarrow$ or $\iff$, never with `=`.
5. **Values go in last, in place.** The symbolic track is the general statement. The value track is the same steps with the problem's numbers, and its first value set is the problem the morph was built for. Exact forms are kept where they are short ($\sqrt3$, $\tfrac{5\pi}{6}$, $32\pi i$); otherwise three decimals.
6. **Every line is checked.** Each equality is an `eq` held at 24 random points. Each inequality is an `le` held at 24 random points of the stated domain. A limit is checked at a far point with a stated tolerance. A general statement about an arbitrary $f$ is checked on a named instance, and the sentence says so.
7. **Reduced motion.** With reduced motion a line swaps in at once. Nothing travels and nothing fades.

## 2a. Beats: one act per press

The owner's note: the animations skipped steps and flashed through the big ones. So a step is now made of beats. A beat is one algebraic act. The step keeps its number; links, the One Map and the algebra map still name steps by number. The beats sit inside the step, and the step's own line is its last beat. The fields are listed at the top of `js/morph/beats.js`.

1. **Look first.** Before a beat moves, its focus is lit and the rest dims for about 0.85 s (the slower "calm" speed, the default). Only the focus moves.
2. **One act.** Every beat has a label of at most about eight words ("Call $z^2$ by the name $u$"). The player shows it and reads it out once (`aria-live="polite"`).
3. **Named but not yet consistent.** A beat may wrap a piece into a new name before the rest agrees (the $u$ of a substitution while $z\,dz$ and the limits are still in $z$). Those parts are marked `stale` and drawn in a quiet warning style. This is the one state that is not true mathematics, and the player says so.
4. **Nothing auto-advances.** "Play" plays the beats of one step and stops. Next and back step by beat; Shift and the arrows jump a step. The step dots group the beats.
5. **The measure.** A move is split into its changed tokens (TeX tokens, spacing and grouping marks dropped). Changes that fall inside the same focus key, or inside keys nested in it, are one region. A beat may change one region. `pair` allows two places for one act (both sides, top and bottom). `every` is one substitution at every place it applies. `fresh` is a new line, not a rewrite of the one before (a new equation, a regrouping); it is still labelled and checked by numbers, but its regions are not counted.
6. **Checked by numbers.** Each beat has `v` (its value) or `eq` / `le`. A `v` must equal the last consistent `v` before it. Stale beats are skipped, and the next consistent line is checked against the last consistent one.
7. **What the measure cannot see.** One key whose whole content is replaced counts as one region, even when several rules were used inside it. So a key that wraps a big piece is a way to hide two acts. Keys wrap one operand, and the split steps were read by eye as well.

`node tools/audit-morphs.mjs` prints, per library, the moves that still change more than one region, and how many moves are declared `fresh`, `pair` or `every`. `--lib <dir>` audits an older copy of `js/morph/lib`.

## 3. Rules by family

| Family | Morphs | What moves | What stays | When values go in | Source of the form |
| --- | --- | --- | --- | --- | --- |
| Parameterize a contour | `param-circle-zbar`, `param-circle-clockwise`, `param-segment-zbar`, `param-segment-exp`, `param-segment-z2`, `param-speed` | $dz$ turns into $z'(t)\,dt$ and $f(z)$ into $f(z(t))$; constants leave the integral; equal factors cancel. | The integral on the left, with $z(t)$ and $z'(t)$ written beside it until they are used. | Radius or end points from the start. | Brown & Churchill sec. 40; course procedure "Contour integral by parameterization" (four steps: parameterize, differentiate, substitute, integrate). |
| Proofs from the parameterization formula | `param-int-one`, `param-int-z` | $z'(t)$ splits into $x' + iy'$; the product $z z'$ folds into $\tfrac{d}{dt}[z^2/2]$. | — | No values: checked on $z(t) = t + it^2$. | Course proofs (review Proofs #5, practice). |
| Integrals in $t$ | `int-t-cube`, `int-t-square` | The four (three) terms of the expansion; real terms and imaginary terms sort into two integrals. | The $i$ outside the second integral. | $b$ (and $a$) from the start. | Course procedure "Integrate f(t) = u + iv", both routes shown. |
| Antiderivatives | `ftc-ends`, `ftc-sum` | The two ends drop into $F$; like terms pair. | The integrand's name. | The end points. | Brown & Churchill sec. 44-45 (antiderivatives; section numbers not re-read, **not verified**); course procedure "Open-path integral". |
| ML bounds | `ml-proof`, `ml-triangle`, `ml-segment` | $M$ and $L$ are found separately and then meet. | The left side $\lvert\int_C f\,dz\rvert$ and the relation sign. | $n$, $r$, $c$ for the circle. | Brown & Churchill sec. 43; lecture proof of the ML inequality. |
| Cauchy's integral formula | `cif-poly`, `cif-derivative`, `cif-deriv-chain`, `cif-two-inside` | The bottom $(z - z_0)^{n+1}$ gives $n$; the top becomes $f$; the loop becomes $\tfrac{2\pi i}{n!}$ and "evaluate at $z_0$". | $2\pi i$. | $z_0$ and the constants of $f$. | Brown & Churchill sec. 50-51; course procedure "Apply Cauchy's integral formula". |
| Limits of sequences | `seq-parts`, `seq-euler`, `seq-fraction`, `divide-by-n` | Terms sort into $x_n$ and $y_n$; $\tfrac1n$ multiplies top and bottom. | $z_n =$. | Constants of the fraction. | Course procedure "Limit of a sequence" (Theorem 4.1.4). |
| Short proof chains | `liouville-bound`, `liouville-proof`, `terms-grow`, `loop-power-n` | Only the side being bounded or rewritten moves; each line is marked $=$, $\le$ or $\Rightarrow$. | The quantity under study on the left. | None: `liouville-proof` is checked on $f = e^z$, the others at random points. | Brown & Churchill (Liouville, Cauchy's inequality); course review proofs. |
| ε chains | `eps-conj`, `eps-im`, `eps-triangle`, `eps-concrete` | The right side is rewritten link by link. | The left side (the distance to be made small) and the relation sign. | None. | Course proofs for section 4.1. |
| Sums | `telescope`, `geo-value`, `geo-negative` | Middle terms cancel in pairs; the conjugate is copied to top and bottom. | — | The ratio $q$ or $z$. | Course Theorem 4.3.1 and Corollary 4.3.2. |
| Ratio and root tests | `ratio-geometric`, `ratio-n-fact-c`, `ratio-2n-fact`, `ratio-n-fact`, `ratio-central`, `ratio-nn`, `root-test`, `ratio-z2n` | The term is copied, flipped and regrouped like with like; each pair cancels to one factor. | The left side $\lvert\zeta_{n+1}/\zeta_n\rvert$. | Centre and base of the geometric coefficient. | Course procedure "Radius of convergence"; same seven-line pattern as the existing `ratio-exp`. |
| Log and exp | `log-compute`, `exp-log-cancel`, `exp-modulus`, `exp-image-rect`, `log-image-halfplane`, `exp-induction`, `demoivre-induction` | $x$ and $y$ go to the modulus and to the reference angle; the exponent peels; ranges of $x$ and $y$ become ranges of $\lvert w\rvert$ and $\arg w$. | The quadrant table, shown whole. | $z$, $w$, $\theta$, the four ends of the rectangle. | Course procedures "Compute Log z (the tan method)", "Image under w = e^z", "Image under w = Log z". |
| $x + iy$ algebra | `mult-cartesian`, `square-cartesian`, `uv-split`, `uv-cube` | Products are born from the two factors; $i^2$ flips one sign; real and imaginary terms collect. | — | The two numbers. | Course Test 1 review. |
| Derivatives | `cr-check-exp`, `diff-quotient-poly`, `quotient-modsq` | $u$ and $v$ each give two partials; terms without $h$ cancel. | The left side of the quotient. | None. | Brown & Churchill sec. 21 (form $f' = u_x + iv_x$); course Test 1 review. |
| Limits along paths | `limit-along-line`, `limit-along-parabola` | The common power is factored and cancelled. | $f(z) =$. | The slope $m$. | Course HW 2.3 #7. |
| Roots | `nth-roots` | $z$ becomes $re^{i\theta}$; $n$ drops under the angle. | The equals sign. | $w$ and $n$. | Same six steps as the existing `roots-unity`, with $w$ in place of 1. |

## 4. Rejected

- **Permanent colour per symbol** (every $z_0$ red everywhere). No evidence for equations was found, the site already uses colour for the eight algebra families, and a second colour code would compete with it. Colour stays temporary.
- **Morphing glyph outlines** (Manim's shape matching). It looks impressive and says nothing true: $e^{it}$ does not turn into $16i$. A piece whose content changes fades through, it does not melt.
- **Fading (the student fills in the last steps).** Supported by the Renkl line of work, and wanted, but it needs input checking and a new control in the player. Not attempted days before the exam. A cheap stand-in exists already: stop on a line and predict the next one before pressing on.
- **Self-explanation prompts as questions** ("which rule was used?"). Same reason. The sentence under each step names the rule instead.
- **Autoplay of a whole derivation as the default.** Against the segmenting evidence. The player still offers it on request.
- **One morph per problem.** Sixty morphs (most of them parameterised) serve 222 more problem steps and 8 more procedure steps. A one-off was written only where the problem's shape is its own (`ml-segment`, `cif-deriv-chain`, `cif-two-inside`, `telescope`, `seq-euler`).
- **Linking a step to a morph that only resembles it without saying so.** Where a link is a model and not the step's own algebra, its caption says "The same move on a model example." or names the substitution to make.

## 5. Not verified, to check later

- Renkl, Atkinson, Maier & Staley (2002), the journal version.
- Mayer & Chandler (2001) and Spanjers et al. on segmented animation (only described inside the Mayer chapter that was read).
- The Graspable Math outcome studies.
- Signalling meta-analyses (Richter et al. 2016; Schneider et al. 2018; Alpizar et al. 2020).
- Brown & Churchill section numbers for antiderivatives (44-45).

## Second-way check of plugged-in answers

Twenty value tracks name an `expr` (the quantity, for the checker's calculator, which integrates and sums numerically) and an `answer` (the closed form the last line shows). `tools/check-morphs.mjs` compares the two for every preset. This guards the numbers a student reads off, not just the symbolic identities.
