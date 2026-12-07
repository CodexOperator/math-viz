# Multisensory mathematics: what the evidence supports

Research note, written 2026-12-06. Scope: how people have measured the best ways to show complex mathematics, and interfaces spread across sight, sound, touch and AR. It ends with testable design rules for this site.

How to read the citations: **[opened]** means the source (or its abstract/record) was read during this research; **[not opened]** means it is a standard reference cited from memory and its numbers should be checked before quoting. Effect sizes are Cohen's d or Hedges' g; about 0.2 is small, 0.5 medium, 0.8 large.

## 1. Learning from pictures and animation

### Mayer's multimedia principles

Mayer's 2023 summary of his own lab's experiments gives median effect sizes on transfer tests [opened, ref 1]:

| Principle | What to do | Tests in favour | Median d |
|---|---|---|---|
| Coherence | Remove interesting but irrelevant material | 18 of 19 | 0.86 |
| Signalling | Highlight the essential material and its structure | 26 of 28 | 0.70 |
| Redundancy | Do not add on-screen captions to narrated graphics | 8 of 12 | 0.10 |
| Spatial contiguity | Put words next to the part of the picture they describe | 9 of 9 | 0.82 |
| Temporal contiguity | Narrate at the same moment as the picture | 8 of 8 | 1.31 |
| Segmenting | Break into learner-paced parts | 7 of 7 | 0.67 |
| Pre-training | Teach names of the parts first | 10 of 10 | 0.78 |
| Modality | Speak the words rather than print them | 18 of 19 | 1.00 |
| Generative activity | Prompt learners to explain, draw, self-test | 37 of 44 | 0.71 |

Caveats Mayer states himself: most studies are short laboratory lessons with immediate tests; the principles weaken or reverse for high-prior-knowledge learners and for learner-paced material. The modality effect in particular does not hold when the words are technical terms or symbols, when the learner is working in a second language, or when the lesson is learner-paced. That boundary matters here: equations are technical, so equations stay on screen. Independent meta-analyses find smaller numbers than Mayer's medians: the segmenting meta-analysis of Rey et al. (56 studies, 88 comparisons) found small-to-medium effects on retention and transfer [opened, ref 2].

### Animation versus static pictures

- Tversky, Morrison and Bétrancourt (2002) reviewed studies claiming animation beats stills and found most were confounded: the animated condition carried more information or more interactivity. They proposed two tests: the **congruence principle** (the picture's structure should match the concept's structure: animate only what changes) and the **apprehension principle** (it must be perceived accurately; continuous motion is often too fast and too complex to parse, and people think of events as discrete steps anyway). Their suggested remedy is interactivity: stop, restart, replay, zoom [opened via abstract and excerpts, ref 3].
- Höffler and Leutner (2007): 26 studies, 76 comparisons, overall d = 0.37 for animation. Larger when the animation is representational rather than decorative and when the goal is procedural-motor knowledge [numbers confirmed through secondary citation, ref 4].
- Berney and Bétrancourt (2016): 140 comparisons, g = 0.226 [secondary citation, ref 5]. Castro-Alonso et al. (2019): 46 studies, 82 effects, g = 0.23, moderated by sample gender balance and by domain [opened, ref 6].
- Ploetzner, Berney and Bétrancourt (2021) re-analysed the corpus and argue that animation wins when the thing to be learned is itself a change over time [record opened, ref 7].

Reading: animation has a small average advantage (about 0.2 to 0.4) that concentrates where motion is the content. For a derivation or a conformal map, the motion is the content. For decoration, the advantage is zero or negative (coherence principle).

### Learner control, cognitive load, expertise reversal

Cognitive load theory holds that working memory, not the screen, is the bottleneck. Instructional aids that help novices (worked steps, signalling, segmenting, integrated labels) become redundant and can harm learners who already hold the schema: the **expertise-reversal effect** (Kalyuga, Ayres, Chandler and Sweller 2003) [not opened, ref 8]. The practical consequence is that one fixed level of scaffolding is wrong for part of the audience, so scaffolding must fade or be dismissable. Learner pacing is the cheapest fix: it underlies the segmenting effect and also defuses the redundancy and modality problems.

### Embodiment and gesture

- Goldin-Meadow, Cook and Mitchell (2009): children told to make a grouping gesture during a lesson on equivalence learned more than children told to say the words only; the gesture created new knowledge [record opened, ref 9].
- Novack et al. (2014): acting on objects, concrete gesture and abstract gesture all taught the procedure, but abstract gesture transferred best and physical action worst [record opened, ref 10]. Direct manipulation is therefore not automatically better; the gesture should carry the structure of the idea, not the surface.
- Abrahamson's embodied design and the Mathematics Imagery Trainer: learners move two hands (or cursors) and the screen turns green only while the heights keep a hidden ratio; they find a motor strategy first and then, when a grid and numbers are overlaid, re-describe it mathematically. Evidence is mostly design research and eye-tracking with small samples (one replication used eight children), not controlled trials [opened, refs 11, 12].
- Nathan and Walkington's grounded and embodied mathematical cognition gives the theory for directed actions in proof [not opened, ref 13].

### Dynamic geometry and explorables

GeoGebra meta-analyses report medium to large effects on achievement: g = 0.65 across 14 studies and 1,334 students, larger for calculus and geometry, for interventions under four weeks and for groups under 50 (Zhang et al. 2023); 0.96 across 29 studies (Juandi et al. 2021) [records opened, refs 14, 15]. The moderators are the warning: short interventions and small samples giving larger effects is the signature of novelty and publication bias. Treat the true effect as positive and smaller.

### 3Blue1Brown-style explanatory animation

No controlled study of 3Blue1Brown's own videos was found. What exists concerns Manim in classrooms: survey-based pilots, and one 2026 preprint with a within-subject design comparing LLM-generated Manim animations with slides (post-test 83% against 78%, d = 0.67 on gains, lower reported load) [records opened, refs 16, 17]. The style is consistent with Mayer's principles (narration with tightly synchronised, signalled, uncluttered motion), which is the best available argument for it, but that is inference, not measurement.

## 2. Level of detail and zoom

- Shneiderman's mantra, "overview first, zoom and filter, then details on demand", is a design heuristic drawn from practice, not an experimental result [not opened, ref 18]. Furnas's degree-of-interest function (a-priori importance minus distance from the focus) is the standard rule for what to show at each zoom level [not opened, ref 19].
- Cockburn, Karlson and Bederson (2008) reviewed the evaluations [opened, ref 20]. Their conclusions: (a) overview+detail is the most often preferred and is unbeaten for comprehension, at the cost of screen space and of mentally linking two views; (b) zooming "is easy to do badly": users must re-assimilate the scene after every change of scale, and abrupt jumps force re-orientation; animated transitions reduce that load markedly, and durations of 0.3 to 1.0 s are appropriate; van Wijk and Nuij's smooth zoom-pan path is the reference trajectory; (c) distortion (fisheye) views have "largely failed to provide evidence of performance enhancements" and harm target acquisition; (d) concurrent one-handed control of pan and zoom helps. Bederson and Boltman found that animated zoom helps users build a spatial model without a task-time penalty (via ref 20).
- Node-link readability: Purchase's experiments found that minimising edge crossings matters most, then bends; symmetry was inconclusive [record opened, ref 21]. Edge bundling reduces clutter but makes individual paths ambiguous, since edges are merged by proximity rather than connectivity (Holten 2006; Bach et al. 2017) [records opened, refs 22, 23].
- 2D against 3D graphs: Ware and Franck found that head-coupled stereo with motion let people trace paths in graphs about three times larger than in 2D; Ware and Mitchell (2008), with a very high-resolution stereo display, reached 1,000 nodes at under 10% error, an order of magnitude over 2D [records opened, ref 24]. The benefit comes from stereo plus motion parallax. A 3D layout on a flat screen without continuous motion gives occlusion and foreshortening without the depth cues. Kraus et al.'s survey of immersive analytics found only 58 papers on abstract 3D visualisation in immersive settings up to 2020, with mixed task-dependent results [record opened, ref 25].

Reading for a unified map: 2D layout by default; semantic zoom (change what a node is at each scale, not only its size); always-visible overview or breadcrumb; animated zoom; no fisheye; 3D only where the third axis means something and the user can rotate it.

## 3. Sonification

- The Sonification Handbook (Hermann, Hunt and Neuhoff 2011) is the standard text; chapter 15 covers parameter-mapping sonification [not opened, ref 26].
- Pitch is the workhorse. Dubus and Bresin's review of 179 papers (495 mappings) found pitch by far the most used dimension, spatial audio used almost only for position and motion, and proper evaluation rare [opened, ref 27].
- Polarity and scaling depend on what the listener thinks the sound means. Walker's magnitude-estimation studies showed that the same tones are scaled differently when said to represent temperature, pressure, size or money; rising frequency for "more" is common but not universal (size often runs the other way) [record opened, ref 28]. Walker and Mauney (2010) found blind and sighted listeners broadly agree, with exceptions: for frequency-to-dollars, early-blind listeners preferred the opposite polarity [opened, ref 29]. A later test found that polarity choice did not change objective performance on a simple task [record opened, ref 30], so labelling the mapping matters more than guessing the "natural" one.
- Auditory graphs work: pitch for y, time for x, with clicks or reference tones for context, is the pattern used by Desmos Audio Trace (which also pans left to right with x) and the SAS Graphics Accelerator [Desmos opened, ref 31; SAS not opened, ref 32]. Added context tones improve point estimation but slow listening.
- Capacity, as rules of thumb from the handbook and psychoacoustics rather than a single measured study: pitch carries a continuous trend well and perhaps five to seven absolute levels without a reference; loudness about three, and it interacts with pitch and with the user's volume setting; timbre is categorical (three to five streams); stereo pan about three to five positions over headphones, fewer on a phone speaker; tempo and rhythm are robust for a few levels. Humans judge pitch change well and absolute pitch badly, so give a reference tone.
- Binaural beats: a 2023 systematic review of EEG studies found the evidence for brainwave entrainment "inconclusive at best" [opened, ref 33]. An older meta-analysis (22 studies) reported g = 0.45 across memory, attention, anxiety and pain, with high heterogeneity [record opened, ref 34]. There is no support for a claim that binaural beats improve learning of mathematics. If offered, they are an ambience option, off by default, with no cognitive claim.

## 4. Haptics and multisensory integration

- Cross-modal correspondences are reliable: high pitch with high position, small size and brightness (Spence 2011) [not opened, ref 35]. Mappings that agree with them are learned faster; mappings that fight them cost errors.
- Redundant coding (the same variable on two senses) speeds detection and helps when one channel is unavailable. Independent variables on separate senses compete for attention. Makransky, Terkildsen and Mayer (2019) is the cautionary case: adding immersion raised presence (d = 1.30), raised EEG-measured load (d = 0.59) and lowered learning (d = 0.80) [record opened, ref 36].
- Vibrotactile capacity is small. People identify about three to five frequency levels, three intensity levels on a phone motor, and do much better with two levels of a parameter than three; rhythm is the most robust parameter [secondary sources opened, refs 37, 38]. Use haptics for events (a snap, a boundary, a zero crossing), not for magnitudes.
- Web haptics: the Vibration API works in Chrome and Samsung Internet on Android (about 79% of global use by caniuse's count), was removed from Firefox at version 129, and has never shipped in Safari on any platform [opened, ref 39]. On iOS the only route is a side effect: toggling a hidden `<input type="checkbox" switch>` produces a system tick. It is undocumented, limited to one tick, and WebKit has an open bug about requiring user activation for it [opened, ref 40]. Gamepad rumble exists on desktop Chromium. Design so that nothing depends on haptics.

## 5. AR and VR

- Head-mounted VR against less immersive media: ES = 0.24 (Wu, Yu and Gu 2020); g = 0.38 overall and 0.30 against ordinary computer-based learning (Coban et al. 2022, via secondary summary) [records opened, refs 41, 42].
- AR in mathematics: recent meta-analyses report very large effects (1.1 to 1.4), from small, regionally concentrated, short studies [records opened, ref 43]. A meta-analysis of virtual technologies and spatial ability found 0.62, with AR the largest [record opened, ref 44]; an AR anatomy meta-analysis found no significant difference on test scores [record opened, ref 45].
- Caveats that recur: novelty effects with interventions of days, small samples, weak control conditions (AR against a lecture rather than against the same content on a flat screen), tests written by the tool's authors, and publication bias.

Reading: AR is justified where the content is spatial and the learner can walk around it (the Riemann sphere, the two-planes volume, a Riemann surface). It is not a reason to expect better learning of algebra.

## 6. Accessibility frameworks

- WCAG 2.2 items that bite [opened, ref 46]: **2.5.8 Target Size (Minimum)**, 24 by 24 CSS px (AA); **2.5.7 Dragging Movements**, every drag needs a single-pointer alternative (AA), which covers pan, orbit and sliders; **2.5.1 Pointer Gestures**, pinch needs a one-finger alternative; **2.5.4 Motion Actuation**, tilt or shake needs a control alternative and an off switch; **2.2.2 Pause, Stop, Hide** for motion longer than 5 s; **2.3.1** no more than three flashes a second; **2.3.3 Animation from Interactions** (AAA) and `prefers-reduced-motion`; **1.4.1 Use of Colour** and **1.4.11 Non-text Contrast** (3:1), which bite on colour families and domain colouring; **1.4.2 Audio Control** for sound over 3 s; **2.1.1 Keyboard** for the whole map.
- Chartability (Elavsky, Bennett and Moritz 2022) is an audit of 50 heuristics, 14 critical, organised as WCAG's four principles plus Compromising, Assistive and Flexible [record opened, ref 47]. It is the right checklist for the maps and plots.
- Reduced motion means replacing large-scale motion with a cross-fade or a stepped sequence, not deleting the information.

## 7. Design rules for this site

Strength: **strong** = several meta-analyses or replicated experiments; **moderate** = one meta-analysis or consistent experiments with boundary conditions; **weak** = few or indirect studies; **opinion** = reasoned from the above.

1. **One idea per scene; delete decoration.** Every moving or sounding element must map to a mathematical quantity, and the scene must be able to name it. Test: a reviewer can state the referent of each element. (strong: coherence)
2. **Labels sit on the thing.** Equation terms and plot labels within the same view and within about 100 px of their referent; no legend the eye must travel to. (strong: spatial contiguity)
3. **Signal the one thing that changed.** At each step highlight the changed term or region and nothing else; at most one highlight colour per step. (strong: signalling)
4. **Step by default, play on request.** Derivations and morphs load paused at step 1 with next, back and scrub; continuous play is opt-in; no auto-advance. Segments of about 10 s or one algebraic move. (strong: segmenting; moderate: Tversky's apprehension principle)
5. **Animate only congruent change.** Use motion when the concept is a change (a map deforming a grid, a contour moving, a term being transformed). Use stills or small multiples for comparison of states. (moderate: g about 0.2 to 0.4, concentrated in congruent cases)
6. **Zoom transitions are animated, 300 to 1000 ms, along a smooth zoom-pan path; never a cut.** With reduced motion, cross-fade in 150 ms or less. (moderate: Cockburn et al.)
7. **Keep an overview on screen.** A minimap or breadcrumb showing where the viewport is in the whole map at every zoom level, dismissable. (moderate)
8. **Semantic zoom with a label budget.** At any zoom show at most roughly 30 to 50 labelled nodes; choose them by degree of interest (importance minus distance from focus); the rest become unlabelled marks. Each node has three or four representations (dot, title, title plus formula, full card). (weak for the number; moderate for the principle)
9. **No fisheye or distortion lenses.** (moderate)
10. **Minimise edge crossings before anything else in layout; bundle only at far zoom and unbundle the edges of the hovered or focused node.** (moderate: Purchase; Bach et al.)
11. **2D first. Use 3D only when the third axis is a mathematical quantity, and always with user-driven rotation.** No 3D for the concept graph on a flat screen. (moderate: Ware's results depend on stereo plus motion)
12. **At most one independent variable per non-visual sense, and at most two senses carrying new information at once.** Extra senses may redundantly encode what is already visible. (moderate: redundancy gain; Makransky et al.; opinion for the exact count)
13. **Sonify with pitch for the primary variable, time for the path parameter, pan for left-right position; avoid loudness for data.** Keep the pitch range within about two octaves in the 200 to 2000 Hz region. (moderate)
14. **Every sonification states its mapping in words and offers a reference.** A one-line caption ("higher pitch = larger |f(z)|; left-right = Re z"), a "play the scale" button giving minimum, zero and maximum, and a polarity switch. (moderate: Walker; Walker and Mauney)
15. **Mark events with discrete sounds or ticks:** zeros, poles, branch-cut crossings, step boundaries. Events, not magnitudes, go to haptics; at most two or three distinct haptic patterns, distinguished by rhythm. (weak to moderate)
16. **Sound and haptics are off until the user turns them on, have one visible mute, and nothing is conveyed by them alone.** Haptics are an enhancement on Android only; plan no feature that needs them. (strong for WCAG conformance; fact for platform support)
17. **Scaffolding fades.** Each station has a "less help" state that hides step captions and hints; remember the choice. Offer pre-training (names of the parts) as a collapsible first step, not a gate. (moderate: expertise reversal, pre-training)
18. **Ask for a prediction or an action before revealing.** Before a morph plays, prompt "where does this circle go?" with a drag or a choice; then show. (strong for generative activity in general, d about 0.7; weak for this exact form)
19. **Manipulation should carry the structure.** Prefer gestures that mirror the mathematics (rotate to multiply by e^{iθ}, pinch to scale |z|, two-handed ratio tasks) over generic sliders, and follow them with a symbolic re-description. (weak to moderate: Novack et al.; Abrahamson)
20. **Equations stay printed; narration, if added, is for explanation and is never duplicated verbatim as a caption unless the user asks for captions.** (moderate: modality and redundancy boundary conditions)
21. **Every drag, pinch and tilt has a single-tap or keyboard alternative; all targets are at least 24 px (aim for 44 on touch).** (strong: WCAG 2.2 AA)
22. **Colour is never the only code.** Colour families also differ by shape, label or position; domain colouring offers contour lines. (strong: WCAG 1.4.1)
23. **AR is reserved for spatial objects and ships with an equivalent flat-screen view.** No binaural-beat or "focus" claims anywhere. (moderate; binaural: evidence inconclusive)
24. **Audit with Chartability's 14 critical tests before each release of a new view.** (opinion, based on an expert-built instrument)

### Evaluating with real students

Small studies that a single instructor can run:

- **A/B within one class, between subjects** (about 20 to 30 per arm): the same concept taught with variant A (for example stepped) and B (continuous), random assignment by link. Measures: an immediate post-test with three retention and three transfer items written before the study, and the same test one week later. Report d with a confidence interval; expect to detect only effects near 0.7 at this size, so treat a null as uninformative.
- **Within-subject crossover** over two matched topics (A then B, B then A) to halve the sample needed; check for order effects.
- **Think-aloud usability**, five to eight students per round: time to first correct statement of the idea ("time-to-insight", scored from the recording against a rubric written in advance), errors, and where they get lost when zooming.
- **Workload and usability**: NASA-TLX (six subscales, raw unweighted version) after each task [not opened, ref 48]; SUS once per session, where 68 is the conventional average [not opened, ref 49].
- **Sonification check**: play a trace with the screen hidden and ask the listener to sketch or pick the graph from four; then the reverse. Accuracy above chance (25%) is the minimum bar; compare with and without the reference tones.
- **Novelty control**: repeat a measure in week 1 and week 4; keep the comparison condition as good as you can make it (the same content, flat and silent), not a strawman.
- Log, with consent and without identifiers: steps replayed, scrubbing, zoom depth reached, whether sound was enabled and for how long.

## References

1. Mayer, R. E. (2023). Research-based principles for designing multimedia instruction. In Overson et al. (eds), *In Their Own Words*, APA Division 2. https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
2. Rey, G. D. et al. (2019). A meta-analysis of the segmenting effect. *Educational Psychology Review* 31, 389–419. https://doi.org/10.1007/s10648-018-9456-4
3. Tversky, B., Morrison, J. B., Bétrancourt, M. (2002). Animation: can it facilitate? *IJHCS* 57, 247–262. https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
4. Höffler, T. N., Leutner, D. (2007). Instructional animation versus static pictures: a meta-analysis. *Learning and Instruction* 17, 722–738. https://www.leibniz-ipn.de/en/research/publications/instructional-animation-versus-static-pictures-a-meta-analysis
5. Berney, S., Bétrancourt, M. (2016). Does animation enhance learning? A meta-analysis. *Computers & Education* 101, 150–167. https://tecfa.unige.ch/perso/sandra/pdf/Earli2016_berney_betrancourt_FINAL.pdf (conference version)
6. Castro-Alonso, J. C. et al. (2019). Gender imbalance in instructional dynamic versus static visualizations: a meta-analysis. *Educational Psychology Review* 31, 361–387. https://link.springer.com/article/10.1007/s10648-019-09469-1
7. Ploetzner, R., Berney, S., Bétrancourt, M. (2021). *Instructional Science*. https://link.springer.com/article/10.1007/s11251-021-09541-w
8. Kalyuga, S., Ayres, P., Chandler, P., Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist* 38, 23–31. https://doi.org/10.1207/S15326985EP3801_4
9. Goldin-Meadow, S., Cook, S. W., Mitchell, Z. A. (2009). Gesturing gives children new ideas about math. *Psychological Science* 20, 267–272. https://pmc.ncbi.nlm.nih.gov/articles/PMC2750886
10. Novack, M. A. et al. (2014). From action to abstraction: using the hands to learn math. *Psychological Science* 25, 903–910. https://pmc.ncbi.nlm.nih.gov/articles/PMC3984351
11. Abrahamson, D., Bakker, A. (2016). Making sense of movement in embodied design for mathematics learning. *Cognitive Research: Principles and Implications* 1:33. https://cognitiveresearchjournal.springeropen.com/articles/10.1186/s41235-016-0034-3
12. Kinemathics / Mathematics Imagery Trainer project page. https://edrl.berkeley.edu/projects/kinemathics
13. Nathan, M. J., Walkington, C. (2017). Grounded and embodied mathematical cognition. *Cognitive Research: Principles and Implications* 2:9. https://doi.org/10.1186/s41235-016-0040-5
14. Zhang, Y. et al. (2023). GeoGebra and mathematics achievement: a meta-analysis. *Journal of Research on Technology in Education*. https://doi.org/10.1080/15391523.2023.2250886
15. Juandi, D. et al. (2021). A meta-analysis of GeoGebra software decade of assisted mathematics learning. *Heliyon*. https://wrap.warwick.ac.uk/179035
16. Manim for STEM education (2025 preprint). https://arxiv.org/abs/2510.01187
17. LLM-generated Manim animations against slides (2026 preprint). https://arxiv.org/abs/2604.05266
18. Shneiderman, B. (1996). The eyes have it: a task by data type taxonomy for information visualizations. *IEEE VL*. https://doi.org/10.1109/VL.1996.545307
19. Furnas, G. W. (1986). Generalized fisheye views. *CHI '86*. https://doi.org/10.1145/22627.22342
20. Cockburn, A., Karlson, A., Bederson, B. B. (2008). A review of overview+detail, zooming, and focus+context interfaces. *ACM Computing Surveys* 41(1). https://www.microsoft.com/en-us/research/wp-content/uploads/2008/01/cockburn-ComputingSurveys09.pdf
21. Purchase, H. (1997). Which aesthetic has the greatest effect on human understanding? *Graph Drawing '97*. https://link.springer.com/chapter/10.1007/3-540-63938-1_67
22. Holten, D. (2006). Hierarchical edge bundles. *IEEE TVCG* 12(5), 741–748. https://doi.org/10.1109/TVCG.2006.147
23. Bach, B. et al. (2017). Towards unambiguous edge bundling: investigating confluent drawings for network visualization. *IEEE TVCG*. https://hal-enac.archives-ouvertes.fr/hal-01354270
24. Ware, C., Mitchell, P. (2008). Visualizing graphs in three dimensions. *ACM TAP* 5(1). https://scholars.unh.edu/ccom/467 ; Ware, C., Franck, G. (1996). *ACM TOG* 15(2). https://scholars.unh.edu/ccom/939
25. Kraus, M. et al. (2022). Immersive analytics with abstract 3D visualizations: a survey. *Computer Graphics Forum* 41(1). https://doi.org/10.1111/cgf.14430
26. Hermann, T., Hunt, A., Neuhoff, J. G. (eds) (2011). *The Sonification Handbook*. Logos. https://sonification.de/handbook/
27. Dubus, G., Bresin, R. (2013). A systematic review of mapping strategies for the sonification of physical quantities. *PLOS ONE* 8(12). https://doi.org/10.1371/journal.pone.0082491
28. Walker, B. N. (2002). Magnitude estimation of conceptual data dimensions for use in sonification. *J. Exp. Psychol. Applied* 8, 211–221. https://pubmed.ncbi.nlm.nih.gov/12570096/
29. Walker, B. N., Mauney, L. M. (2010). Universal design of auditory graphs. *ACM TACCESS* 2(3), article 12. https://wirelessrerc.gatech.edu/sites/default/files/publications/walker_et_al_-_a_comparison_of_sonification_mappings.pdf
30. Ferguson, J., Brewster, S. Evaluating the magnitude estimation approach for designing sonification mapping topologies. https://repository.gatech.edu/entities/publication/09c7613e-c3e4-4cfe-92b2-ca71b3d93f6b
31. Desmos. Audio Trace. https://help.desmos.com/hc/en-us/articles/37064105800333-Audio-Trace
32. SAS Graphics Accelerator. https://support.sas.com/software/products/graphics-accelerator/index.html
33. Ingendoh, R. M., Posny, E. S., Heine, A. (2023). Binaural beats to entrain the brain? A systematic review. *PLOS ONE*. https://pmc.ncbi.nlm.nih.gov/articles/PMC10198548
34. Garcia-Argibay, M., Santed, M. A., Reales, J. M. (2019). Efficacy of binaural auditory beats in cognition, anxiety, and pain perception: a meta-analysis. *Psychological Research*. https://pubmed.ncbi.nlm.nih.gov/30073406/
35. Spence, C. (2011). Crossmodal correspondences: a tutorial review. *Attention, Perception, & Psychophysics* 73, 971–995. https://doi.org/10.3758/s13414-010-0073-7
36. Makransky, G., Terkildsen, T. S., Mayer, R. E. (2019). Adding immersive virtual reality to a science lab simulation causes more presence but less learning. *Learning and Instruction* 60, 225–236. https://doi.org/10.1016/j.learninstruc.2017.12.007
37. Brown, L. M., Brewster, S. A., Purchase, H. C. (2006). Multidimensional tactons for non-visual information presentation in mobile devices. *MobileHCI*. https://core.ac.uk/download/1393927.pdf
38. Blum, J. R., Cooperstock, J. R. (2019). Numeric vibrotactile encoding, *World Haptics*. https://srl.mcgill.ca/publications/2019-WHC-Numeric.pdf
39. Can I use: Vibration API. https://caniuse.com/vibration ; W3C implementation report. https://w3c.github.io/vibration/reports/implementation.html
40. WebKit bug 285120 (switch haptics and user activation). https://bugs.webkit.org/show_bug.cgi?id=285120
41. Wu, B., Yu, X., Gu, X. (2020). Effectiveness of immersive virtual reality using head-mounted displays on learning performance: a meta-analysis. *BJET* 51. https://doi.org/10.1111/bjet.13023
42. Coban, M., Bolat, Y. I., Goksu, I. (2022). The potential of immersive virtual reality to enhance learning: a meta-analysis. *Educational Research Review*. Summary: https://www.edtech.tum.de/?p=2606
43. Tamur, M. et al. (2025). Augmented reality as a bridge between culture and technology in mathematics education: a meta-analysis. https://core.ac.uk/outputs/695606313
44. A meta-analysis of the impact of virtual technologies on students' spatial ability (2022). *Educational Technology Research and Development*. Record: https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_journals_2640562020
45. Effectiveness of augmented reality in anatomy education: a meta-analysis (2021). *Scientific Reports*. https://www.nature.com/articles/s41598-021-94721-4
46. W3C. What's new in WCAG 2.2. https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ ; WCAG 2.2. https://www.w3.org/TR/WCAG22/
47. Elavsky, F., Bennett, C., Moritz, D. (2022). How accessible is my visualization? Evaluating visualization accessibility with Chartability. *Computer Graphics Forum* 41(3). https://doi.org/10.1111/cgf.14522
48. Hart, S. G., Staveland, L. E. (1988). Development of NASA-TLX. https://humansystems.arc.nasa.gov/groups/tlx/
49. Brooke, J. (1996). SUS: a quick and dirty usability scale. https://www.usability.gov/how-to-and-tools/methods/system-usability-scale.html

### Not verified

- Refs 8, 13, 18, 19, 26, 32, 35, 48, 49 were cited from memory; their URLs and details were not opened in this session.
- Refs 4, 5, 24 (Ware and Franck), 30, 37, 42: numbers come from abstracts, repository records or later papers that cite them, not from the full text.
- The capacity figures in section 3 (levels per auditory dimension) are rules of thumb, not a measured result from one source.
- Ref 7's exact title, and ref 44's authors, were not confirmed.
- The Desmos help page confirms stereo panning; that pitch follows the y-value is standard knowledge about the feature but was not on the page excerpt read.
