# The Wider Map: sources and how the statuses were checked

Checked on **6 December 2026**. The data is in `js/data/atlas/`. The checker is `tools/check-atlas.mjs`.

This file goes stale. Statuses in mathematics moved fast in 2026. Before trusting a note, run the link check and reread the pages named below.

## What the map claims, and what it does not

- Each box records what is known about one statement, with a dated note and at least one source.
- The map proves nothing and predicts nothing. An open box is a place where no proof is known.
- A status is never stronger than what a source we opened says. Where we could not open a source, the note says "unverified".

## How each kind of source was checked

| Kind | How it was checked | Count |
| --- | --- | --- |
| arXiv papers | Each id was looked up through the arXiv API. The real title and authors were printed next to ours and compared by eye. All matched. One title was corrected (2405.06423). | 81 |
| Journal papers (DOI) | Each DOI was looked up through Crossref and the title, authors, journal and year compared. All 16 matched. | 16 |
| Wikipedia pages | Each title was resolved through the Wikipedia API (exists, not a missing page). They are used as pointers to the standard statement and its references, not as the authority for a recent status. | 395 |
| Other web pages | Each URL was fetched and returned HTTP 200 on the day. The pages behind every 2026 status were also read (list below). | 30 |

Run it again with:

```
node tools/check-atlas.mjs --links            # needs internet; prints DOI comparisons and every failure
node tools/check-atlas.mjs --links --verbose  # also prints every arXiv comparison
node tools/check-atlas.mjs --unverified       # lists the boxes whose note says "unverified" or "not rechecked"
```

Crossref limits bursts. If a DOI reports `429`, run the check again.

Three sources were dropped because the publisher refused automated reading and we could not open them (AMS Notices articles by Gonthier and by Geelen, Gerards and Whittle, and the AMS authors' page for the classification volumes). The boxes keep their other sources.

## Statuses that changed in 2026, and what we read

These were read on the web on 6 December 2026. News reports and encyclopedia pages are secondary sources. They disagree on details, and several change daily.

| Statement | Status given | What we read |
| --- | --- | --- |
| Riemann hypothesis | proved-formalized, with the note "machine-checked, not yet refereed" | The Lean community's joint statement (URL responds; its content is known to us through reports), Wikipedia's pages on the proof and on the Millennium problems (read), Tao's post of 20 Nov (read), Nature's report (URL responds), Clay's update of 4 Dec (URL responds; quoted by Wikipedia). The course's own record is `js/data/rh/status.js`. |
| Generalized RH for Dirichlet L-functions | proved-formalized, same caveat. Reports say the joint certificate names RH only. | Same sources, and Rubinstein's page. |
| Share of zeros on the critical line: at least 2/3 | proved-formalized (preprint; Lean per its abstract) | arXiv:2608.13637 and arXiv:2609.02882 (abstracts read). |
| No Landau–Siegel zeros | proved (preprints) | arXiv:2610.15483 and arXiv:2610.21099 (abstracts read). |
| Navier–Stokes | contested: two claims of blow-up, neither settled | Wikipedia's page (read), Tao's post (read), arXiv:2610.08144 and arXiv:2609.20803 (abstracts read). |
| Yang–Mills | open: existence part reported verified, mass gap open | Wikipedia's pages (read); the committee statement of 9 Nov (URL responds). |
| Matrix multiplication exponent | proved bound 2.371177; the claim of 9/4 is contested | arXiv:2608.16884 and arXiv:2404.16349 (abstracts read), Wikipedia's page (read), Scientific American, 8 Oct (read). |
| Fermat's last theorem | proved-formalized | Anthropic's announcement (URL responds; content through a web search summary). Reported as reviewed by Kevin Buzzard: second-hand. |
| Sphere packing in dimensions 8 and 24 | proved-formalized | arXiv:2604.23468 (title and authors checked) and web search summaries of the project's and Math Inc.'s announcements. |
| Classification of finite simple groups in Lean | contested (a claim we could not confirm) | Press reports only (IEEE Spectrum URL responds). |
| Invariant subspace problem | contested: claims point both ways | Wikipedia's page (read). |
| Largest factored RSA number: RSA-896 | used as a fact in a note | Wikipedia's "Integer factorization records" (read). |
| NIST post-quantum standards | FIPS 203, 204, 205 final; Falcon and HQC not final | NIST's project page (read) and the three FIPS pages (URLs respond). |
| Carleson's theorem in Lean | proved-formalized (July 2025) | Web search summary of the project's announcements; arXiv:2405.06423. |

### The OpenAI release of September to December 2026

OpenAI published several hundred AI-written manuscripts in a public repository. We listed the repository's titles (766 on the day) and searched them for every open or conjectured statement on this map. Where a title claims one of our statements, the box is marked **contested** and its note says that we found no independent check. We did not read the manuscripts.

Boxes changed for this reason: Koebe's circle domain conjecture, the quasi-Riemann hypothesis, Catalan's constant, Kakeya in dimension four and above, Hilbert's tenth problem over the rationals, Hadwiger's conjecture, the sunflower conjecture, Erdős's conjecture on arithmetic progressions, L versus BPL, VP versus VNP (also claimed by Anthropic), the unique games conjecture, the 9/4 exponent, the optimality of n log n multiplication, critical percolation in three dimensions, the exponential time hypothesis, Crouzeix's conjecture, and Hilbert's sixteenth problem.

Boxes whose notes mention a related claim without a change of status: Birch and Swinnerton-Dyer, Hodge, Artin's primitive roots, the smooth four-dimensional Poincaré conjecture, the chromatic number of the plane, restriction, Kaplansky's zero-divisor conjecture, the Hadamard conjecture, general circuit lower bounds, conformal invariance of percolation.

No title was found for: Goldbach, twin primes, Collatz, Legendre, abc, P versus NP, the existence of one-way functions, the hardness of factoring, discrete logarithms or lattice problems, Schanuel, the Jacobian conjecture, the inverse Galois problem, KPZ, KLS, or the Mandelbrot set. That is a search of titles on one day, not proof that no claim exists.

## What is marked unverified

Run `node tools/check-atlas.mjs --unverified` for the list (44 boxes on the day). They fall into four groups.

1. A 2026 claim that we found listed or reported but that no expert source we read had confirmed (the contested boxes above).
2. A proof that experts treat as correct but whose journal publication we did not confirm: the three-dimensional Kakeya conjecture, Bourgain's slicing problem, the McKay conjecture, geometric Langlands, MIP* = RE, Guth and Maynard's zero-density estimate, the ternary Goldbach theorem.
3. An open problem whose bounds come from a reference page that we did not check further: Bloch's constant, the kissing number in dimension five, Meyniel's conjecture, general Blotto games, PPAD versus P, the Mandelbrot set, Rota's conjecture.
4. Conscious-agent theory: we read the 2014 paper (first half), and the abstracts of the 2022 critique and the 2023 paper. We could not open the text or the abstract of the 2021 "fitness beats truth" paper, so its box states the theorem in words only and says so.

## Judgement calls a reviewer should know about

- **RH is shown as proved and machine-checked.** The note opens with "Machine-checked, not yet refereed". Results that depend on it (Lindelöf, prime gaps under RH, Miller's test) are kept **conditional**, so that nothing downstream is shown as plainly proved on the strength of a proof no person has yet explained.
- **"Contested" covers three cases:** a claimed proof that is unconfirmed, a real dispute among experts (abc), and an empirical claim with contested evidence (CAPM, random-walk prices, scale-free networks, Lanchester fits). The note says which.
- **Cryptography:** every deployed scheme is a "conjecture" box, because its security rests on an unproved hardness assumption. Shor's algorithm is a theorem. AES is a "rule of thumb": it has no security proof of any kind.
- **Markets, strategy and conscious agents:** a theorem there is a theorem inside a stated model. Whether the world fits the model is never marked proved.
- **Analogy links** are not logical links. The checker requires each to say what the likeness is, and the page draws them dotted.
- **Size:** 504 boxes, of which 420 are results. That is above the 250 to 400 that was asked for, because every field also carries one box for itself and one for each area.

## Every source

Generated by `node tools/check-atlas.mjs --quiet --sources`. The last column is the number of boxes that cite the source.

| Source | Year | Link | Boxes |
| --- | --- | --- | --- |
| A formal proof of the irrationality of ζ(3) in Lean 4 (arXiv:2503.07625) | 2025 | <https://arxiv.org/abs/2503.07625> | 1 |
| Agol: The virtual Haken conjecture (arXiv:1204.2810) | 2012 | <https://arxiv.org/abs/1204.2810> | 1 |
| Alman, Duan, Vassilevska Williams, Xu, Xu, Zhou: More asymmetry yields faster matrix multiplication (arXiv:2404.16349) | 2024 | <https://arxiv.org/abs/2404.16349> | 1 |
| Alpöge, Bhargava, Ho, Shnidman: Rank stability in quadratic extensions and Hilbert’s tenth problem for the ring of integers of a number field (arXiv:2501.18774) | 2025 | <https://arxiv.org/abs/2501.18774> | 1 |
| Alpöge, Furman: More than two thirds of the zeta zeros are simple and on the critical line (arXiv:2608.13637) | 2026 | <https://arxiv.org/abs/2608.13637> | 1 |
| Alweiss, Lovett, Wu, Zhang: Improved bounds for the sunflower lemma (arXiv:1908.08483) | 2019 | <https://arxiv.org/abs/1908.08483> | 1 |
| Angeltveit, McKay: R(5,5) ≤ 46 (arXiv:2409.15709) | 2024 | <https://arxiv.org/abs/2409.15709> | 1 |
| Anthropic: Formalizing Fermat’s Last Theorem (2026) | 2026 | <https://www.anthropic.com/research/formalizing-fermats-last-theorem> | 1 |
| Arkani-Hamed, Trnka: The amplituhedron (arXiv:1312.2007) | 2013 | <https://arxiv.org/abs/1312.2007> | 1 |
| Arrow, Debreu: Existence of an equilibrium for a competitive economy (Econometrica 22) | 1954 | <https://doi.org/10.2307/1907353> | 1 |
| Avigad, Donnelly, Gray, Raff: A formally verified proof of the prime number theorem (arXiv:cs/0509025) | 2005 | <https://arxiv.org/abs/cs/0509025> | 1 |
| Avigad, Hölzl, Serafin: A formally verified proof of the central limit theorem (arXiv:1405.7012) | 2014 | <https://arxiv.org/abs/1405.7012> | 1 |
| Babai: Graph isomorphism in quasipolynomial time (arXiv:1512.03547) | 2015 | <https://arxiv.org/abs/1512.03547> | 1 |
| Baek: Optimality of Gerver’s sofa (arXiv:2411.19826) | 2024 | <https://arxiv.org/abs/2411.19826> | 1 |
| Banks: On the OpenAI proof that Landau–Siegel zeros do not exist (arXiv:2610.15483) | 2026 | <https://arxiv.org/abs/2610.15483> | 1 |
| Bastounis, Circelli, Hansen: Navier–Stokes lost in translation (arXiv:2610.08144) | 2026 | <https://arxiv.org/abs/2610.08144> | 1 |
| Becker, van Doorn and co-authors: A blueprint for the formalization of Carleson’s theorem on convergence of Fourier series (arXiv:2405.06423) | 2024 | <https://arxiv.org/abs/2405.06423> | 1 |
| Berke, Walter-Terrill, Jara-Ettinger, Scholl: Flexible goals require that inflexible perceptual systems produce veridical representations (Cognitive Science 46) | 2022 | <https://doi.org/10.1111/cogs.13195> | 1 |
| Black, Scholes: The pricing of options and corporate liabilities (Journal of Political Economy 81) | 1973 | <https://doi.org/10.1086/260062> | 1 |
| Bloom, Sisask: Breaking the logarithmic barrier in Roth’s theorem on arithmetic progressions (arXiv:2007.03528) | 2020 | <https://arxiv.org/abs/2007.03528> | 1 |
| Bourgain: Decoupling, exponential sums and the Riemann zeta function (arXiv:1408.5794) | 2014 | <https://arxiv.org/abs/1408.5794> | 1 |
| Brittenham, Hermiller: Unknotting number is not additive under connected sum (arXiv:2506.24088) | 2025 | <https://arxiv.org/abs/2506.24088> | 1 |
| Broido, Clauset: Scale-free networks are rare (arXiv:1801.03400) | 2018 | <https://arxiv.org/abs/1801.03400> | 1 |
| Burklund, Hahn, Levy, Schlank: K-theoretic counterexamples to Ravenel’s telescope conjecture (arXiv:2310.17459) | 2023 | <https://arxiv.org/abs/2310.17459> | 1 |
| Cabanes, Späth: The McKay conjecture on character degrees (arXiv:2410.20392) | 2024 | <https://arxiv.org/abs/2410.20392> | 1 |
| Campos, Griffiths, Morris, Sahasrabudhe: An exponential improvement for diagonal Ramsey (arXiv:2303.09521) | 2023 | <https://arxiv.org/abs/2303.09521> | 1 |
| Castryck, Decru: An efficient key recovery attack on SIDH (IACR ePrint 2022/975) | 2022 | <https://eprint.iacr.org/2022/975> | 1 |
| Chen, Hou: Stable nearly self-similar blowup of the 2D Boussinesq and 3D Euler equations with smooth data (arXiv:2210.07191) | 2022 | <https://arxiv.org/abs/2210.07191> | 1 |
| Chen: An almost constant lower bound of the isoperimetric coefficient in the KLS conjecture (arXiv:2011.13661) | 2020 | <https://arxiv.org/abs/2011.13661> | 1 |
| Clay Mathematics Institute: Millennium Prize Problems update (4 Dec 2026) | 2026 | <https://www.claymath.org/news/millennium-prize-problems-update/> | 1 |
| Clay Mathematics Institute: P vs NP | 2026 | <https://www.claymath.org/millennium/p-vs-np/> | 1 |
| Clay Mathematics Institute: the Birch and Swinnerton-Dyer conjecture | 2026 | <https://www.claymath.org/millennium/birch-and-swinnerton-dyer-conjecture/> | 1 |
| Clay Mathematics Institute: the Hodge conjecture | 2026 | <https://www.claymath.org/millennium/hodge-conjecture/> | 1 |
| Clay Mathematics Institute: the Navier–Stokes equation | 2026 | <https://www.claymath.org/millennium/navier-stokes-equation/> | 1 |
| Clay Mathematics Institute: the Poincaré conjecture | 2026 | <https://www.claymath.org/millennium/poincare-conjecture/> | 1 |
| Clay Mathematics Institute: the Riemann hypothesis | 2026 | <https://www.claymath.org/millennium/riemann-hypothesis/> | 1 |
| Clay Mathematics Institute: Yang–Mills and the mass gap | 2026 | <https://www.claymath.org/millennium/yang-mills-the-maths-gap/> | 1 |
| Constantin, Ignatova, Vicol: Regularity of asymptotically axisymmetric solutions to the 3D Navier–Stokes equations with analytic forcing (arXiv:2609.20803) | 2026 | <https://arxiv.org/abs/2609.20803> | 1 |
| Dahmen, Hölzl, Lewis: Formalizing the solution to the cap set problem (arXiv:1907.01449) | 2019 | <https://arxiv.org/abs/1907.01449> | 1 |
| Daskalakis, Goldberg, Papadimitriou: The complexity of computing a Nash equilibrium (SIAM Journal on Computing 39) | 2009 | <https://doi.org/10.1137/070699652> | 1 |
| de Grey: The chromatic number of the plane is at least 5 (arXiv:1804.02385) | 2018 | <https://arxiv.org/abs/1804.02385> | 1 |
| Deng, Hani, Ma: Hilbert’s sixth problem: derivation of fluid equations via Boltzmann’s kinetic theory (arXiv:2503.01800) | 2025 | <https://arxiv.org/abs/2503.01800> | 1 |
| Douglas, Gross, Jaffe, Klebanov, Nekrasov: third statement about quantum Yang–Mills theory (9 Nov 2026) | 2026 | <https://www.kitp.ucsb.edu/sites/default/files/3rd-Statement-About-Quantum-YangMills-Theory_Nov-9.pdf> | 1 |
| Dupont et al.: Improving the matrix multiplication exponent with modern optimization and AlphaEvolve (arXiv:2608.16884) | 2026 | <https://arxiv.org/abs/2608.16884> | 1 |
| Elgindi: Finite-time singularity formation for C^{1,α} solutions to the incompressible Euler equations on R^3 (arXiv:1904.04795) | 2019 | <https://arxiv.org/abs/1904.04795> | 1 |
| Ellenberg, Gijswijt: On large subsets of F_q^n with no three-term arithmetic progression (arXiv:1605.09223) | 2016 | <https://arxiv.org/abs/1605.09223> | 1 |
| Enflo: On the invariant subspace problem in Hilbert spaces (arXiv:2305.15442) | 2023 | <https://arxiv.org/abs/2305.15442> | 1 |
| Engel: A verification of Lanchester’s law (Operations Research 2) | 1954 | <https://doi.org/10.1287/opre.2.2.163> | 1 |
| Gaitsgory, Raskin: Proof of the geometric Langlands conjecture I (arXiv:2405.03599) | 2024 | <https://arxiv.org/abs/2405.03599> | 1 |
| Gardam: A counterexample to the unit conjecture for group rings (arXiv:2102.11818) | 2021 | <https://arxiv.org/abs/2102.11818> | 1 |
| Gidney: How to factor 2048 bit RSA integers with less than a million noisy qubits (arXiv:2505.15917) | 2025 | <https://arxiv.org/abs/2505.15917> | 1 |
| Gilmer: A constant lower bound for the union-closed sets conjecture (arXiv:2211.09055) | 2022 | <https://arxiv.org/abs/2211.09055> | 1 |
| Gonthier et al.: A machine-checked proof of the odd order theorem (ITP 2013) | 2013 | <https://doi.org/10.1007/978-3-642-39634-2_14> | 1 |
| Gowers, Green, Manners, Tao: On a conjecture of Marton (arXiv:2311.05762) | 2023 | <https://arxiv.org/abs/2311.05762> | 1 |
| Green, Tao: The primes contain arbitrarily long arithmetic progressions (arXiv:math/0404188) | 2004 | <https://arxiv.org/abs/math/0404188> | 1 |
| Greene, Lobb: The rectangular peg problem (arXiv:2005.09193) | 2020 | <https://arxiv.org/abs/2005.09193> | 1 |
| Gupta, Ndiaye, Norin, Wei: Optimizing the CGMS upper bound on Ramsey numbers (arXiv:2407.19026) | 2024 | <https://arxiv.org/abs/2407.19026> | 1 |
| Guth, Maynard: New large value estimates for Dirichlet polynomials (arXiv:2405.20552) | 2024 | <https://arxiv.org/abs/2405.20552> | 1 |
| Hales and 21 co-authors: A formal proof of the Kepler conjecture (arXiv:1501.02155) | 2015 | <https://arxiv.org/abs/1501.02155> | 1 |
| Han, van Doorn: A formal proof of the independence of the continuum hypothesis (arXiv:2102.02901) | 2021 | <https://arxiv.org/abs/2102.02901> | 1 |
| He, Schramm: Fixed points, Koebe uniformization and circle packings (Annals of Mathematics 137) | 1993 | <https://doi.org/10.2307/2946541> | 1 |
| Helfgott: The ternary Goldbach conjecture is true (arXiv:1312.7748) | 2013 | <https://arxiv.org/abs/1312.7748> | 1 |
| Hill, Hopkins, Ravenel: On the non-existence of elements of Kervaire invariant one (arXiv:0908.3724) | 2009 | <https://arxiv.org/abs/0908.3724> | 1 |
| Hoffman, Prakash, Prentner: Fusions of consciousness (Entropy 25:129) | 2023 | <https://doi.org/10.3390/e25010129> | 2 |
| Hoffman, Prakash: Objects of consciousness (Frontiers in Psychology 5:577) | 2014 | <https://doi.org/10.3389/fpsyg.2014.00577> | 9 |
| Hoffman, Singh, Prakash: The interface theory of perception (Psychonomic Bulletin & Review 22) | 2015 | <https://doi.org/10.3758/s13423-015-0890-8> | 1 |
| Huang: Induced subgraphs of hypercubes and a proof of the sensitivity conjecture (arXiv:1907.00847) | 2019 | <https://arxiv.org/abs/1907.00847> | 1 |
| IEEE Spectrum: AI formalizes the “enormous theorem” (2026) | 2026 | <https://spectrum.ieee.org/enormous-theorem-ai> | 1 |
| Isett: A proof of Onsager’s conjecture (arXiv:1608.08301) | 2016 | <https://arxiv.org/abs/1608.08301> | 1 |
| Ji, Natarajan, Vidick, Wright, Yuen: MIP* = RE (arXiv:2001.04383) | 2020 | <https://arxiv.org/abs/2001.04383> | 1 |
| Kelley, Meka: Strong bounds for 3-progressions (arXiv:2302.05537) | 2023 | <https://arxiv.org/abs/2302.05537> | 1 |
| Kerr: A simpler proof that there are no Landau–Siegel zeros (arXiv:2610.21099) | 2026 | <https://arxiv.org/abs/2610.21099> | 1 |
| Klartag, Lehec: Affirmative resolution of Bourgain’s slicing problem using Guan’s bound (arXiv:2412.15044) | 2024 | <https://arxiv.org/abs/2412.15044> | 1 |
| Klartag: Logarithmic bounds for isoperimetry and slices of convex sets (arXiv:2303.14938) | 2023 | <https://arxiv.org/abs/2303.14938> | 1 |
| Knutson, Tao: The honeycomb model of GL(n) tensor products I: proof of the saturation conjecture (arXiv:math/9807160) | 1998 | <https://arxiv.org/abs/math/9807160> | 1 |
| Kontorovich, Tao and others: the PrimeNumberTheoremAnd project (Lean 4) | 2025 | <https://alexkontorovich.github.io/PrimeNumberTheoremAnd/> | 1 |
| Koymans, Pagano: Hilbert’s tenth problem via additive combinatorics (arXiv:2412.01768) | 2024 | <https://arxiv.org/abs/2412.01768> | 1 |
| Lamzouri: A new proof that more than 2/3 of the zeros of the Riemann zeta function are simple and on the critical line (arXiv:2609.02882) | 2026 | <https://arxiv.org/abs/2609.02882> | 1 |
| Lean FRO and Mathlib Initiative: joint statement on the Riemann Hypothesis (21 Nov 2026) | 2026 | <https://leanprover-community.github.io/blog/posts/riemann-hypothesis/> | 1 |
| Li, Paulson: A formal proof of Cauchy’s residue theorem (ITP 2016) | 2016 | <https://doi.org/10.1007/978-3-319-43144-4_15> | 1 |
| Lin, Wang, Xu: On the last Kervaire invariant problem (arXiv:2412.10879) | 2024 | <https://arxiv.org/abs/2412.10879> | 1 |
| Manolescu: Pin(2)-equivariant Seiberg–Witten Floer homology and the triangulation conjecture (arXiv:1303.2354) | 2013 | <https://arxiv.org/abs/1303.2354> | 1 |
| Marcus, Spielman, Srivastava: Interlacing families II: mixed characteristic polynomials and the Kadison–Singer problem (arXiv:1306.3969) | 2013 | <https://arxiv.org/abs/1306.3969> | 1 |
| Mark, Marion, Hoffman: Natural selection and veridical perceptions (Journal of Theoretical Biology 266) | 2010 | <https://doi.org/10.1016/j.jtbi.2010.07.020> | 1 |
| Marques, Neves: Min-max theory and the Willmore conjecture (arXiv:1202.6036) | 2012 | <https://arxiv.org/abs/1202.6036> | 1 |
| Math Inc.: the strong prime number theorem in Lean | 2025 | <https://math-inc.github.io/strongpnt> | 1 |
| Maynard: Small gaps between primes (arXiv:1311.4600) | 2013 | <https://arxiv.org/abs/1311.4600> | 1 |
| Mochizuki: report on the formalization of inter-universal Teichmüller theory (April 2026) | 2026 | <https://www.kurims.kyoto-u.ac.jp/~motizuki/Formalization%20of%20IUT%20(2026-04).pdf> | 1 |
| Mouhot, Villani: On Landau damping (arXiv:0904.2760) | 2009 | <https://arxiv.org/abs/0904.2760> | 1 |
| Nash: Equilibrium points in n-person games (PNAS 36) | 1950 | <https://doi.org/10.1073/pnas.36.1.48> | 1 |
| Nature: Mathematicians astounded by AI and human-written proofs of iconic Riemann hypothesis (Nov 2026) | 2026 | <https://www.nature.com/articles/d41586-026-03812-7> | 1 |
| Nipkow: Social choice theory in HOL (Journal of Automated Reasoning 43) | 2009 | <https://doi.org/10.1007/s10817-009-9147-4> | 1 |
| NIST: FIPS 203, Module-Lattice-Based Key-Encapsulation Mechanism Standard (final, August 2024) | 2024 | <https://csrc.nist.gov/pubs/fips/203/final> | 1 |
| NIST: FIPS 204, Module-Lattice-Based Digital Signature Standard (final, August 2024) | 2024 | <https://csrc.nist.gov/pubs/fips/204/final> | 1 |
| NIST: FIPS 205, Stateless Hash-Based Digital Signature Standard (final, August 2024) | 2024 | <https://csrc.nist.gov/pubs/fips/205/final> | 1 |
| NIST: HQC selected as fifth algorithm for post-quantum encryption (March 2025) | 2025 | <https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption> | 1 |
| NIST: Post-Quantum Cryptography project page | 2026 | <https://csrc.nist.gov/projects/post-quantum-cryptography> | 1 |
| O’Connor: Essential incompleteness of arithmetic verified by Coq (arXiv:cs/0505034) | 2005 | <https://arxiv.org/abs/cs/0505034> | 1 |
| OpenAI: public repository of AI-written manuscripts, released from September 2026 (claims, mostly unrefereed) | 2026 | <https://github.com/openai/math> | 20 |
| Park, Pham: A proof of the Kahn–Kalai conjecture (arXiv:2203.17207) | 2022 | <https://arxiv.org/abs/2203.17207> | 1 |
| Perelman: The entropy formula for the Ricci flow and its geometric applications (arXiv:math/0211159) | 2002 | <https://arxiv.org/abs/math/0211159> | 1 |
| Platt, Trudgian: The Riemann hypothesis is true up to 3·10^12 (arXiv:2004.09765) | 2020 | <https://arxiv.org/abs/2004.09765> | 1 |
| Postnikov: Total positivity, Grassmannians, and networks (arXiv:math/0609764) | 2006 | <https://arxiv.org/abs/math/0609764> | 1 |
| Prakash, Stephens, Hoffman, Singh, Fields: Fitness beats truth in the evolution of perception (Acta Biotheoretica 69) | 2021 | <https://doi.org/10.1007/s10441-020-09400-0> | 2 |
| Pratt, Robles, Zaharescu, Zeindler: More than five-twelfths of the zeros of zeta are on the critical line (arXiv:1802.10521) | 2018 | <https://arxiv.org/abs/1802.10521> | 1 |
| Progress in formalizing sphere packing in dimension 8 (arXiv:2604.23468) | 2026 | <https://arxiv.org/abs/2604.23468> | 1 |
| Roberson: The Colonel Blotto game (Economic Theory 29) | 2006 | <https://doi.org/10.1007/s00199-005-0071-5> | 1 |
| Rodgers, Tao: The De Bruijn–Newman constant is non-negative (arXiv:1801.05914) | 2018 | <https://arxiv.org/abs/1801.05914> | 1 |
| Royen: A simple proof of the Gaussian correlation conjecture extended to multivariate gamma distributions (arXiv:1408.1028) | 2014 | <https://arxiv.org/abs/1408.1028> | 1 |
| Rubinstein (Waterloo): the Alpöge/Claude proof of the generalized Riemann hypothesis, checks and guides | 2026 | <https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/> | 1 |
| Scholze, Stix: Why abc is still a conjecture (2018; archived copy) | 2018 | <https://web.archive.org/web/20200208075321/http://www.kurims.kyoto-u.ac.jp/~motizuki/SS2018-08.pdf> | 1 |
| Scientific American: The most exciting claims from OpenAI’s heap of new proofs (8 Oct 2026) | 2026 | <https://www.scientificamerican.com/article/the-most-exciting-claims-from-openais-heap-of-new-proofs/> | 6 |
| Shor: Polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer (arXiv:quant-ph/9508027) | 1995 | <https://arxiv.org/abs/quant-ph/9508027> | 1 |
| Smith, Myers, Kaplan, Goodman-Strauss: An aperiodic monotile (arXiv:2303.10798) | 2023 | <https://arxiv.org/abs/2303.10798> | 1 |
| Tao, Vu: Random matrices: universality of local eigenvalue statistics (arXiv:0906.0510) | 2009 | <https://arxiv.org/abs/0906.0510> | 1 |
| Tao: Almost all orbits of the Collatz map attain almost bounded values (arXiv:1909.03562) | 2019 | <https://arxiv.org/abs/1909.03562> | 1 |
| Tao: Sendov’s conjecture for sufficiently high degree polynomials (arXiv:2012.04125) | 2020 | <https://arxiv.org/abs/2012.04125> | 1 |
| Tao: The Erdős discrepancy problem (arXiv:1509.05363) | 2015 | <https://arxiv.org/abs/1509.05363> | 1 |
| Tao: the Lean formalization of the polynomial Freiman–Ruzsa conjecture is complete (5 Dec 2023) | 2023 | <https://terrytao.wordpress.com/2023/12/05/a-slightly-longer-lean-4-proof-tour/> | 1 |
| Terence Tao: Unforced Euler singularity, unforced Navier–Stokes singularity, and the generalized Riemann hypothesis (20 Nov 2026) | 2026 | <https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/> | 4 |
| The bbchallenge Collaboration: Determination of the fifth Busy Beaver value (arXiv:2509.12337) | 2025 | <https://arxiv.org/abs/2509.12337> | 1 |
| The Flypitch project | 2019 | <https://flypitch.github.io/> | 1 |
| The Lean theorem prover | 2026 | <https://lean-lang.org/> | 1 |
| Viazovska: The sphere packing problem in dimension 8 (arXiv:1603.04246) | 2016 | <https://arxiv.org/abs/1603.04246> | 1 |
| Wang, Zahl: Volume estimates for unions of convex sets, and the Kakeya set conjecture in three dimensions (arXiv:2502.17655) | 2025 | <https://arxiv.org/abs/2502.17655> | 1 |
| Wikipedia: abc conjecture | 2026 | <https://en.wikipedia.org/wiki/Abc_conjecture> | 1 |
| Wikipedia: Abel–Ruffini theorem | 2026 | <https://en.wikipedia.org/wiki/Abel%E2%80%93Ruffini_theorem> | 1 |
| Wikipedia: Abstract algebra | 2026 | <https://en.wikipedia.org/wiki/Abstract_algebra> | 1 |
| Wikipedia: ACC0 | 2026 | <https://en.wikipedia.org/wiki/ACC0> | 1 |
| Wikipedia: Additive combinatorics | 2026 | <https://en.wikipedia.org/wiki/Additive_combinatorics> | 1 |
| Wikipedia: Advanced Encryption Standard | 2026 | <https://en.wikipedia.org/wiki/Advanced_Encryption_Standard> | 1 |
| Wikipedia: AKS primality test | 2026 | <https://en.wikipedia.org/wiki/AKS_primality_test> | 1 |
| Wikipedia: Algorithmic game theory | 2026 | <https://en.wikipedia.org/wiki/Algorithmic_game_theory> | 1 |
| Wikipedia: Alpöge’s proof of the Riemann hypothesis | 2026 | <https://en.wikipedia.org/wiki/Alp%C3%B6ge%27s_proof_of_the_Riemann_hypothesis> | 3 |
| Wikipedia: Analysis of algorithms | 2026 | <https://en.wikipedia.org/wiki/Analysis_of_algorithms> | 1 |
| Wikipedia: Analytic continuation | 2026 | <https://en.wikipedia.org/wiki/Analytic_continuation> | 1 |
| Wikipedia: Analytic number theory | 2026 | <https://en.wikipedia.org/wiki/Analytic_number_theory> | 1 |
| Wikipedia: Apéry’s theorem | 2026 | <https://en.wikipedia.org/wiki/Ap%C3%A9ry%27s_theorem> | 1 |
| Wikipedia: Argument principle | 2026 | <https://en.wikipedia.org/wiki/Argument_principle> | 1 |
| Wikipedia: Arms race | 2026 | <https://en.wikipedia.org/wiki/Arms_race> | 1 |
| Wikipedia: Arrow–Debreu model | 2026 | <https://en.wikipedia.org/wiki/Arrow%E2%80%93Debreu_model> | 1 |
| Wikipedia: Arrow’s impossibility theorem | 2026 | <https://en.wikipedia.org/wiki/Arrow%27s_impossibility_theorem> | 1 |
| Wikipedia: Artin’s conjecture on primitive roots | 2026 | <https://en.wikipedia.org/wiki/Artin%27s_conjecture_on_primitive_roots> | 1 |
| Wikipedia: Atiyah–Singer index theorem | 2026 | <https://en.wikipedia.org/wiki/Atiyah%E2%80%93Singer_index_theorem> | 1 |
| Wikipedia: Aumann’s agreement theorem | 2026 | <https://en.wikipedia.org/wiki/Aumann%27s_agreement_theorem> | 1 |
| Wikipedia: Axiom of choice | 2026 | <https://en.wikipedia.org/wiki/Axiom_of_choice> | 1 |
| Wikipedia: Banach fixed-point theorem | 2026 | <https://en.wikipedia.org/wiki/Banach_fixed-point_theorem> | 1 |
| Wikipedia: Banach–Tarski paradox | 2026 | <https://en.wikipedia.org/wiki/Banach%E2%80%93Tarski_paradox> | 1 |
| Wikipedia: Barabási–Albert model | 2026 | <https://en.wikipedia.org/wiki/Barab%C3%A1si%E2%80%93Albert_model> | 1 |
| Wikipedia: Bargaining model of war | 2026 | <https://en.wikipedia.org/wiki/Bargaining_model_of_war> | 1 |
| Wikipedia: Bayes’ theorem | 2026 | <https://en.wikipedia.org/wiki/Bayes%27_theorem> | 1 |
| Wikipedia: Berry–Esseen theorem | 2026 | <https://en.wikipedia.org/wiki/Berry%E2%80%93Esseen_theorem> | 1 |
| Wikipedia: Birch and Swinnerton-Dyer conjecture | 2026 | <https://en.wikipedia.org/wiki/Birch_and_Swinnerton-Dyer_conjecture> | 1 |
| Wikipedia: Black–Scholes model | 2026 | <https://en.wikipedia.org/wiki/Black%E2%80%93Scholes_model> | 1 |
| Wikipedia: Bloch’s theorem (complex analysis) | 2026 | <https://en.wikipedia.org/wiki/Bloch%27s_theorem_(complex_analysis)> | 1 |
| Wikipedia: Blotto game | 2026 | <https://en.wikipedia.org/wiki/Blotto_game> | 3 |
| Wikipedia: Borsuk–Ulam theorem | 2026 | <https://en.wikipedia.org/wiki/Borsuk%E2%80%93Ulam_theorem> | 1 |
| Wikipedia: Brouwer fixed-point theorem | 2026 | <https://en.wikipedia.org/wiki/Brouwer_fixed-point_theorem> | 1 |
| Wikipedia: Burnside problem | 2026 | <https://en.wikipedia.org/wiki/Burnside_problem> | 1 |
| Wikipedia: Burnside’s theorem | 2026 | <https://en.wikipedia.org/wiki/Burnside%27s_theorem> | 1 |
| Wikipedia: Busy beaver | 2026 | <https://en.wikipedia.org/wiki/Busy_beaver> | 1 |
| Wikipedia: Calabi conjecture | 2026 | <https://en.wikipedia.org/wiki/Calabi_conjecture> | 1 |
| Wikipedia: Capital asset pricing model | 2026 | <https://en.wikipedia.org/wiki/Capital_asset_pricing_model> | 1 |
| Wikipedia: Carleson’s theorem | 2026 | <https://en.wikipedia.org/wiki/Carleson%27s_theorem> | 1 |
| Wikipedia: Catalan’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Catalan%27s_conjecture> | 1 |
| Wikipedia: Catalan’s constant | 2026 | <https://en.wikipedia.org/wiki/Catalan%27s_constant> | 1 |
| Wikipedia: Cauchy–Kovalevskaya theorem | 2026 | <https://en.wikipedia.org/wiki/Cauchy%E2%80%93Kovalevskaya_theorem> | 1 |
| Wikipedia: Cauchy’s integral formula | 2026 | <https://en.wikipedia.org/wiki/Cauchy%27s_integral_formula> | 1 |
| Wikipedia: Cauchy’s integral theorem | 2026 | <https://en.wikipedia.org/wiki/Cauchy%27s_integral_theorem> | 2 |
| Wikipedia: Cayley–Hamilton theorem | 2026 | <https://en.wikipedia.org/wiki/Cayley%E2%80%93Hamilton_theorem> | 1 |
| Wikipedia: Cellular automaton | 2026 | <https://en.wikipedia.org/wiki/Cellular_automaton> | 1 |
| Wikipedia: Central limit theorem | 2026 | <https://en.wikipedia.org/wiki/Central_limit_theorem> | 1 |
| Wikipedia: Chaos theory | 2026 | <https://en.wikipedia.org/wiki/Chaos_theory> | 1 |
| Wikipedia: Cheap talk | 2026 | <https://en.wikipedia.org/wiki/Cheap_talk> | 1 |
| Wikipedia: Chicken (game) | 2026 | <https://en.wikipedia.org/wiki/Chicken_(game)> | 1 |
| Wikipedia: Chinese remainder theorem | 2026 | <https://en.wikipedia.org/wiki/Chinese_remainder_theorem> | 1 |
| Wikipedia: Church–Turing thesis | 2026 | <https://en.wikipedia.org/wiki/Church%E2%80%93Turing_thesis> | 1 |
| Wikipedia: Circle packing theorem (history of Koebe’s conjecture) | 2026 | <https://en.wikipedia.org/wiki/Circle_packing_theorem> | 1 |
| Wikipedia: Circuit complexity | 2026 | <https://en.wikipedia.org/wiki/Circuit_complexity> | 3 |
| Wikipedia: Circular law | 2026 | <https://en.wikipedia.org/wiki/Circular_law> | 1 |
| Wikipedia: Classification of finite simple groups | 2026 | <https://en.wikipedia.org/wiki/Classification_of_finite_simple_groups> | 4 |
| Wikipedia: Collatz conjecture | 2026 | <https://en.wikipedia.org/wiki/Collatz_conjecture> | 1 |
| Wikipedia: Combinatorial game theory | 2026 | <https://en.wikipedia.org/wiki/Combinatorial_game_theory> | 1 |
| Wikipedia: Combinatorics | 2026 | <https://en.wikipedia.org/wiki/Combinatorics> | 1 |
| Wikipedia: Complex analysis | 2026 | <https://en.wikipedia.org/wiki/Complex_analysis> | 1 |
| Wikipedia: Complex dynamics | 2026 | <https://en.wikipedia.org/wiki/Complex_dynamics> | 2 |
| Wikipedia: Complex system | 2026 | <https://en.wikipedia.org/wiki/Complex_system> | 1 |
| Wikipedia: Complexity class | 2026 | <https://en.wikipedia.org/wiki/Complexity_class> | 1 |
| Wikipedia: Composition series | 2026 | <https://en.wikipedia.org/wiki/Composition_series> | 1 |
| Wikipedia: Computability theory | 2026 | <https://en.wikipedia.org/wiki/Computability_theory> | 1 |
| Wikipedia: Computational complexity of matrix multiplication | 2026 | <https://en.wikipedia.org/wiki/Computational_complexity_of_matrix_multiplication> | 3 |
| Wikipedia: Computational complexity theory | 2026 | <https://en.wikipedia.org/wiki/Computational_complexity_theory> | 1 |
| Wikipedia: Computational irreducibility | 2026 | <https://en.wikipedia.org/wiki/Computational_irreducibility> | 1 |
| Wikipedia: Concentration of measure | 2026 | <https://en.wikipedia.org/wiki/Concentration_of_measure> | 1 |
| Wikipedia: Conformal map | 2026 | <https://en.wikipedia.org/wiki/Conformal_map> | 1 |
| Wikipedia: Conjugate gradient method | 2026 | <https://en.wikipedia.org/wiki/Conjugate_gradient_method> | 1 |
| Wikipedia: Connes embedding problem | 2026 | <https://en.wikipedia.org/wiki/Connes_embedding_problem> | 2 |
| Wikipedia: Continuum hypothesis | 2026 | <https://en.wikipedia.org/wiki/Continuum_hypothesis> | 1 |
| Wikipedia: Conway’s Game of Life | 2026 | <https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life> | 1 |
| Wikipedia: Cook–Levin theorem | 2026 | <https://en.wikipedia.org/wiki/Cook%E2%80%93Levin_theorem> | 1 |
| Wikipedia: Cooperative bargaining | 2026 | <https://en.wikipedia.org/wiki/Cooperative_bargaining> | 1 |
| Wikipedia: Cop number | 2026 | <https://en.wikipedia.org/wiki/Cop_number> | 1 |
| Wikipedia: Correlated equilibrium | 2026 | <https://en.wikipedia.org/wiki/Correlated_equilibrium> | 1 |
| Wikipedia: Cramér–Rao bound | 2026 | <https://en.wikipedia.org/wiki/Cram%C3%A9r%E2%80%93Rao_bound> | 1 |
| Wikipedia: Cramér’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Cram%C3%A9r%27s_conjecture> | 1 |
| Wikipedia: Cramér’s theorem (large deviations) | 2026 | <https://en.wikipedia.org/wiki/Cram%C3%A9r%27s_theorem_(large_deviations)> | 1 |
| Wikipedia: Crouzeix’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Crouzeix%27s_conjecture> | 1 |
| Wikipedia: Cryptography | 2026 | <https://en.wikipedia.org/wiki/Cryptography> | 1 |
| Wikipedia: De Branges’s theorem | 2026 | <https://en.wikipedia.org/wiki/De_Branges%27s_theorem> | 1 |
| Wikipedia: De Bruijn–Newman constant | 2026 | <https://en.wikipedia.org/wiki/De_Bruijn%E2%80%93Newman_constant> | 1 |
| Wikipedia: Determinant | 2026 | <https://en.wikipedia.org/wiki/Determinant> | 1 |
| Wikipedia: Differential geometry | 2026 | <https://en.wikipedia.org/wiki/Differential_geometry> | 1 |
| Wikipedia: Diffie–Hellman key exchange | 2026 | <https://en.wikipedia.org/wiki/Diffie%E2%80%93Hellman_key_exchange> | 1 |
| Wikipedia: Diophantine equation | 2026 | <https://en.wikipedia.org/wiki/Diophantine_equation> | 1 |
| Wikipedia: Dirichlet L-function | 2026 | <https://en.wikipedia.org/wiki/Dirichlet_L-function> | 1 |
| Wikipedia: Dirichlet’s theorem on arithmetic progressions | 2026 | <https://en.wikipedia.org/wiki/Dirichlet%27s_theorem_on_arithmetic_progressions> | 1 |
| Wikipedia: Discrete geometry | 2026 | <https://en.wikipedia.org/wiki/Discrete_geometry> | 1 |
| Wikipedia: Discrete logarithm | 2026 | <https://en.wikipedia.org/wiki/Discrete_logarithm> | 1 |
| Wikipedia: Divisor function (Robin’s theorem) | 2026 | <https://en.wikipedia.org/wiki/Divisor_function> | 1 |
| Wikipedia: Donald D. Hoffman | 2026 | <https://en.wikipedia.org/wiki/Donald_D._Hoffman> | 1 |
| Wikipedia: Doob’s martingale convergence theorems | 2026 | <https://en.wikipedia.org/wiki/Doob%27s_martingale_convergence_theorems> | 1 |
| Wikipedia: Dynamical system | 2026 | <https://en.wikipedia.org/wiki/Dynamical_system> | 1 |
| Wikipedia: Efficient-market hypothesis | 2026 | <https://en.wikipedia.org/wiki/Efficient-market_hypothesis> | 1 |
| Wikipedia: Eigenvalues and eigenvectors | 2026 | <https://en.wikipedia.org/wiki/Eigenvalues_and_eigenvectors> | 1 |
| Wikipedia: Elliott–Halberstam conjecture | 2026 | <https://en.wikipedia.org/wiki/Elliott%E2%80%93Halberstam_conjecture> | 1 |
| Wikipedia: Elliptic curve | 2026 | <https://en.wikipedia.org/wiki/Elliptic_curve> | 1 |
| Wikipedia: Elliptic-curve cryptography | 2026 | <https://en.wikipedia.org/wiki/Elliptic-curve_cryptography> | 1 |
| Wikipedia: Entire function | 2026 | <https://en.wikipedia.org/wiki/Entire_function> | 1 |
| Wikipedia: Equity premium puzzle | 2026 | <https://en.wikipedia.org/wiki/Equity_premium_puzzle> | 1 |
| Wikipedia: Erdős conjecture on arithmetic progressions | 2026 | <https://en.wikipedia.org/wiki/Erd%C5%91s_conjecture_on_arithmetic_progressions> | 1 |
| Wikipedia: Erdős–Ko–Rado theorem | 2026 | <https://en.wikipedia.org/wiki/Erd%C5%91s%E2%80%93Ko%E2%80%93Rado_theorem> | 1 |
| Wikipedia: Ergodic theory | 2026 | <https://en.wikipedia.org/wiki/Ergodic_theory> | 1 |
| Wikipedia: Euclid’s theorem | 2026 | <https://en.wikipedia.org/wiki/Euclid%27s_theorem> | 1 |
| Wikipedia: Euler characteristic | 2026 | <https://en.wikipedia.org/wiki/Euler_characteristic> | 1 |
| Wikipedia: Euler product | 2026 | <https://en.wikipedia.org/wiki/Euler_product> | 1 |
| Wikipedia: Evolutionarily stable strategy | 2026 | <https://en.wikipedia.org/wiki/Evolutionarily_stable_strategy> | 1 |
| Wikipedia: Exotic sphere | 2026 | <https://en.wikipedia.org/wiki/Exotic_sphere> | 1 |
| Wikipedia: Explicit formulae for L-functions | 2026 | <https://en.wikipedia.org/wiki/Explicit_formulae_for_L-functions> | 2 |
| Wikipedia: Exponential time hypothesis | 2026 | <https://en.wikipedia.org/wiki/Exponential_time_hypothesis> | 1 |
| Wikipedia: Faltings’ theorem | 2026 | <https://en.wikipedia.org/wiki/Faltings%27_theorem> | 1 |
| Wikipedia: Fast Fourier transform | 2026 | <https://en.wikipedia.org/wiki/Fast_Fourier_transform> | 1 |
| Wikipedia: Fat-tailed distribution | 2026 | <https://en.wikipedia.org/wiki/Fat-tailed_distribution> | 1 |
| Wikipedia: Feigenbaum constants | 2026 | <https://en.wikipedia.org/wiki/Feigenbaum_constants> | 1 |
| Wikipedia: Feit–Thompson theorem | 2026 | <https://en.wikipedia.org/wiki/Feit%E2%80%93Thompson_theorem> | 1 |
| Wikipedia: Fermat–Catalan conjecture | 2026 | <https://en.wikipedia.org/wiki/Fermat%E2%80%93Catalan_conjecture> | 1 |
| Wikipedia: Fermat’s little theorem | 2026 | <https://en.wikipedia.org/wiki/Fermat%27s_little_theorem> | 1 |
| Wikipedia: Financial economics | 2026 | <https://en.wikipedia.org/wiki/Financial_economics> | 1 |
| Wikipedia: First Hardy–Littlewood conjecture | 2026 | <https://en.wikipedia.org/wiki/First_Hardy%E2%80%93Littlewood_conjecture> | 1 |
| Wikipedia: Fluid dynamics | 2026 | <https://en.wikipedia.org/wiki/Fluid_dynamics> | 1 |
| Wikipedia: Folk theorem (game theory) | 2026 | <https://en.wikipedia.org/wiki/Folk_theorem_(game_theory)> | 1 |
| Wikipedia: Four color theorem | 2026 | <https://en.wikipedia.org/wiki/Four_color_theorem> | 1 |
| Wikipedia: Functional analysis | 2026 | <https://en.wikipedia.org/wiki/Functional_analysis> | 1 |
| Wikipedia: Fundamental theorem of algebra | 2026 | <https://en.wikipedia.org/wiki/Fundamental_theorem_of_algebra> | 1 |
| Wikipedia: Fundamental theorem of arithmetic | 2026 | <https://en.wikipedia.org/wiki/Fundamental_theorem_of_arithmetic> | 1 |
| Wikipedia: Fundamental theorem of asset pricing | 2026 | <https://en.wikipedia.org/wiki/Fundamental_theorem_of_asset_pricing> | 1 |
| Wikipedia: Fundamental theorem of Galois theory | 2026 | <https://en.wikipedia.org/wiki/Fundamental_theorem_of_Galois_theory> | 1 |
| Wikipedia: Fundamental theorems of welfare economics | 2026 | <https://en.wikipedia.org/wiki/Fundamental_theorems_of_welfare_economics> | 1 |
| Wikipedia: Gale–Shapley algorithm | 2026 | <https://en.wikipedia.org/wiki/Gale%E2%80%93Shapley_algorithm> | 1 |
| Wikipedia: Galois theory | 2026 | <https://en.wikipedia.org/wiki/Galois_theory> | 1 |
| Wikipedia: Game theory | 2026 | <https://en.wikipedia.org/wiki/Game_theory> | 1 |
| Wikipedia: Gamma function | 2026 | <https://en.wikipedia.org/wiki/Gamma_function> | 1 |
| Wikipedia: Gauss–Bonnet theorem | 2026 | <https://en.wikipedia.org/wiki/Gauss%E2%80%93Bonnet_theorem> | 1 |
| Wikipedia: Gaussian elimination | 2026 | <https://en.wikipedia.org/wiki/Gaussian_elimination> | 1 |
| Wikipedia: Gelfond–Schneider theorem | 2026 | <https://en.wikipedia.org/wiki/Gelfond%E2%80%93Schneider_theorem> | 1 |
| Wikipedia: General equilibrium theory | 2026 | <https://en.wikipedia.org/wiki/General_equilibrium_theory> | 2 |
| Wikipedia: General number field sieve | 2026 | <https://en.wikipedia.org/wiki/General_number_field_sieve> | 1 |
| Wikipedia: Generalized Poincaré conjecture | 2026 | <https://en.wikipedia.org/wiki/Generalized_Poincar%C3%A9_conjecture> | 2 |
| Wikipedia: Generalized Riemann hypothesis | 2026 | <https://en.wikipedia.org/wiki/Generalized_Riemann_hypothesis> | 2 |
| Wikipedia: Geometrization conjecture | 2026 | <https://en.wikipedia.org/wiki/Geometrization_conjecture> | 1 |
| Wikipedia: Gershgorin circle theorem | 2026 | <https://en.wikipedia.org/wiki/Gershgorin_circle_theorem> | 1 |
| Wikipedia: Giant component | 2026 | <https://en.wikipedia.org/wiki/Giant_component> | 1 |
| Wikipedia: Gibbard–Satterthwaite theorem | 2026 | <https://en.wikipedia.org/wiki/Gibbard%E2%80%93Satterthwaite_theorem> | 1 |
| Wikipedia: Gödel’s completeness theorem | 2026 | <https://en.wikipedia.org/wiki/G%C3%B6del%27s_completeness_theorem> | 1 |
| Wikipedia: Gödel’s incompleteness theorems | 2026 | <https://en.wikipedia.org/wiki/G%C3%B6del%27s_incompleteness_theorems> | 2 |
| Wikipedia: Goldbach’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Goldbach%27s_conjecture> | 1 |
| Wikipedia: Goldbach’s weak conjecture | 2026 | <https://en.wikipedia.org/wiki/Goldbach%27s_weak_conjecture> | 1 |
| Wikipedia: Graph theory | 2026 | <https://en.wikipedia.org/wiki/Graph_theory> | 1 |
| Wikipedia: Grossman–Stiglitz paradox | 2026 | <https://en.wikipedia.org/wiki/Grossman%E2%80%93Stiglitz_paradox> | 1 |
| Wikipedia: Group (mathematics) | 2026 | <https://en.wikipedia.org/wiki/Group_(mathematics)> | 1 |
| Wikipedia: Group theory | 2026 | <https://en.wikipedia.org/wiki/Group_theory> | 1 |
| Wikipedia: Grover’s algorithm | 2026 | <https://en.wikipedia.org/wiki/Grover%27s_algorithm> | 1 |
| Wikipedia: Hadamard factorization theorem | 2026 | <https://en.wikipedia.org/wiki/Hadamard_factorization_theorem> | 2 |
| Wikipedia: Hadamard matrix | 2026 | <https://en.wikipedia.org/wiki/Hadamard_matrix> | 1 |
| Wikipedia: Hadwiger conjecture (graph theory) | 2026 | <https://en.wikipedia.org/wiki/Hadwiger_conjecture_(graph_theory)> | 1 |
| Wikipedia: Hadwiger–Nelson problem | 2026 | <https://en.wikipedia.org/wiki/Hadwiger%E2%80%93Nelson_problem> | 1 |
| Wikipedia: Hahn–Banach theorem | 2026 | <https://en.wikipedia.org/wiki/Hahn%E2%80%93Banach_theorem> | 1 |
| Wikipedia: Hall’s marriage theorem | 2026 | <https://en.wikipedia.org/wiki/Hall%27s_marriage_theorem> | 1 |
| Wikipedia: Halting problem | 2026 | <https://en.wikipedia.org/wiki/Halting_problem> | 1 |
| Wikipedia: Hard problem of consciousness | 2026 | <https://en.wikipedia.org/wiki/Hard_problem_of_consciousness> | 1 |
| Wikipedia: Hardness of approximation | 2026 | <https://en.wikipedia.org/wiki/Hardness_of_approximation> | 1 |
| Wikipedia: Hardy–Littlewood zeta function conjectures | 2026 | <https://en.wikipedia.org/wiki/Hardy%E2%80%93Littlewood_zeta_function_conjectures> | 1 |
| Wikipedia: Harmonic analysis | 2026 | <https://en.wikipedia.org/wiki/Harmonic_analysis> | 1 |
| Wikipedia: Hilbert–Pólya conjecture | 2026 | <https://en.wikipedia.org/wiki/Hilbert%E2%80%93P%C3%B3lya_conjecture> | 1 |
| Wikipedia: Hilbert’s nineteenth problem | 2026 | <https://en.wikipedia.org/wiki/Hilbert%27s_nineteenth_problem> | 1 |
| Wikipedia: Hilbert’s Nullstellensatz | 2026 | <https://en.wikipedia.org/wiki/Hilbert%27s_Nullstellensatz> | 1 |
| Wikipedia: Hilbert’s sixteenth problem | 2026 | <https://en.wikipedia.org/wiki/Hilbert%27s_sixteenth_problem> | 1 |
| Wikipedia: Hilbert’s sixth problem | 2026 | <https://en.wikipedia.org/wiki/Hilbert%27s_sixth_problem> | 1 |
| Wikipedia: Hilbert’s tenth problem | 2026 | <https://en.wikipedia.org/wiki/Hilbert%27s_tenth_problem> | 2 |
| Wikipedia: Hodge conjecture | 2026 | <https://en.wikipedia.org/wiki/Hodge_conjecture> | 1 |
| Wikipedia: Identity theorem | 2026 | <https://en.wikipedia.org/wiki/Identity_theorem> | 1 |
| Wikipedia: Inscribed square problem | 2026 | <https://en.wikipedia.org/wiki/Inscribed_square_problem> | 1 |
| Wikipedia: Integer factorization | 2026 | <https://en.wikipedia.org/wiki/Integer_factorization> | 1 |
| Wikipedia: Integer factorization records | 2026 | <https://en.wikipedia.org/wiki/Integer_factorization_records> | 2 |
| Wikipedia: Invariant subspace problem | 2026 | <https://en.wikipedia.org/wiki/Invariant_subspace_problem> | 1 |
| Wikipedia: Inverse Galois problem | 2026 | <https://en.wikipedia.org/wiki/Inverse_Galois_problem> | 1 |
| Wikipedia: Itô calculus | 2026 | <https://en.wikipedia.org/wiki/It%C3%B4_calculus> | 1 |
| Wikipedia: Jacobian conjecture | 2026 | <https://en.wikipedia.org/wiki/Jacobian_conjecture> | 1 |
| Wikipedia: James–Stein estimator | 2026 | <https://en.wikipedia.org/wiki/James%E2%80%93Stein_estimator> | 1 |
| Wikipedia: Jensen’s formula | 2026 | <https://en.wikipedia.org/wiki/Jensen%27s_formula> | 1 |
| Wikipedia: Johnson–Lindenstrauss lemma | 2026 | <https://en.wikipedia.org/wiki/Johnson%E2%80%93Lindenstrauss_lemma> | 1 |
| Wikipedia: Jordan curve theorem | 2026 | <https://en.wikipedia.org/wiki/Jordan_curve_theorem> | 1 |
| Wikipedia: Jordan normal form | 2026 | <https://en.wikipedia.org/wiki/Jordan_normal_form> | 1 |
| Wikipedia: Kakeya set | 2026 | <https://en.wikipedia.org/wiki/Kakeya_set> | 2 |
| Wikipedia: Kakutani fixed-point theorem | 2026 | <https://en.wikipedia.org/wiki/Kakutani_fixed-point_theorem> | 1 |
| Wikipedia: Kaplansky’s conjectures | 2026 | <https://en.wikipedia.org/wiki/Kaplansky%27s_conjectures> | 1 |
| Wikipedia: Kardar–Parisi–Zhang equation | 2026 | <https://en.wikipedia.org/wiki/Kardar%E2%80%93Parisi%E2%80%93Zhang_equation> | 1 |
| Wikipedia: Kelly criterion | 2026 | <https://en.wikipedia.org/wiki/Kelly_criterion> | 1 |
| Wikipedia: Kepler conjecture | 2026 | <https://en.wikipedia.org/wiki/Kepler_conjecture> | 1 |
| Wikipedia: Kervaire invariant | 2026 | <https://en.wikipedia.org/wiki/Kervaire_invariant> | 1 |
| Wikipedia: Kissing number | 2026 | <https://en.wikipedia.org/wiki/Kissing_number> | 1 |
| Wikipedia: Koebe quarter theorem | 2026 | <https://en.wikipedia.org/wiki/Koebe_quarter_theorem> | 1 |
| Wikipedia: Kolmogorov–Arnold–Moser theorem | 2026 | <https://en.wikipedia.org/wiki/Kolmogorov%E2%80%93Arnold%E2%80%93Moser_theorem> | 1 |
| Wikipedia: Kuramoto model | 2026 | <https://en.wikipedia.org/wiki/Kuramoto_model> | 1 |
| Wikipedia: Kuratowski’s theorem | 2026 | <https://en.wikipedia.org/wiki/Kuratowski%27s_theorem> | 1 |
| Wikipedia: L-function | 2026 | <https://en.wikipedia.org/wiki/L-function> | 1 |
| Wikipedia: Lagrange’s four-square theorem | 2026 | <https://en.wikipedia.org/wiki/Lagrange%27s_four-square_theorem> | 1 |
| Wikipedia: Lagrange’s theorem (group theory) | 2026 | <https://en.wikipedia.org/wiki/Lagrange%27s_theorem_(group_theory)> | 1 |
| Wikipedia: Lanchester’s laws | 2026 | <https://en.wikipedia.org/wiki/Lanchester%27s_laws> | 4 |
| Wikipedia: Langlands program | 2026 | <https://en.wikipedia.org/wiki/Langlands_program> | 2 |
| Wikipedia: Large cardinal | 2026 | <https://en.wikipedia.org/wiki/Large_cardinal> | 1 |
| Wikipedia: Largest known prime number | 2026 | <https://en.wikipedia.org/wiki/Largest_known_prime_number> | 1 |
| Wikipedia: Lattice problem | 2026 | <https://en.wikipedia.org/wiki/Lattice_problem> | 1 |
| Wikipedia: Laurent series | 2026 | <https://en.wikipedia.org/wiki/Laurent_series> | 1 |
| Wikipedia: Law of large numbers | 2026 | <https://en.wikipedia.org/wiki/Law_of_large_numbers> | 1 |
| Wikipedia: Learning with errors | 2026 | <https://en.wikipedia.org/wiki/Learning_with_errors> | 1 |
| Wikipedia: Legendre’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Legendre%27s_conjecture> | 1 |
| Wikipedia: Li’s criterion | 2026 | <https://en.wikipedia.org/wiki/Li%27s_criterion> | 1 |
| Wikipedia: Lindelöf hypothesis | 2026 | <https://en.wikipedia.org/wiki/Lindel%C3%B6f_hypothesis> | 1 |
| Wikipedia: Lindemann–Weierstrass theorem | 2026 | <https://en.wikipedia.org/wiki/Lindemann%E2%80%93Weierstrass_theorem> | 1 |
| Wikipedia: Linear algebra | 2026 | <https://en.wikipedia.org/wiki/Linear_algebra> | 1 |
| Wikipedia: Linear programming | 2026 | <https://en.wikipedia.org/wiki/Linear_programming> | 1 |
| Wikipedia: Linnik’s theorem | 2026 | <https://en.wikipedia.org/wiki/Linnik%27s_theorem> | 1 |
| Wikipedia: Liouville’s theorem (complex analysis) | 2026 | <https://en.wikipedia.org/wiki/Liouville%27s_theorem_(complex_analysis)> | 1 |
| Wikipedia: List of unsolved problems in mathematics | 2026 | <https://en.wikipedia.org/wiki/List_of_unsolved_problems_in_mathematics> | 1 |
| Wikipedia: Lorenz system | 2026 | <https://en.wikipedia.org/wiki/Lorenz_system> | 1 |
| Wikipedia: Low-rank approximation | 2026 | <https://en.wikipedia.org/wiki/Low-rank_approximation> | 1 |
| Wikipedia: Mandelbrot set | 2026 | <https://en.wikipedia.org/wiki/Mandelbrot_set> | 2 |
| Wikipedia: Manifold | 2026 | <https://en.wikipedia.org/wiki/Manifold> | 1 |
| Wikipedia: Markov chain | 2026 | <https://en.wikipedia.org/wiki/Markov_chain> | 1 |
| Wikipedia: Markov chain Monte Carlo | 2026 | <https://en.wikipedia.org/wiki/Markov_chain_Monte_Carlo> | 1 |
| Wikipedia: Mathematical analysis | 2026 | <https://en.wikipedia.org/wiki/Mathematical_analysis> | 1 |
| Wikipedia: Mathematical finance | 2026 | <https://en.wikipedia.org/wiki/Mathematical_finance> | 1 |
| Wikipedia: Mathematical logic | 2026 | <https://en.wikipedia.org/wiki/Mathematical_logic> | 1 |
| Wikipedia: Mathematical statistics | 2026 | <https://en.wikipedia.org/wiki/Mathematical_statistics> | 1 |
| Wikipedia: Matrix (mathematics) | 2026 | <https://en.wikipedia.org/wiki/Matrix_(mathematics)> | 1 |
| Wikipedia: Max-flow min-cut theorem | 2026 | <https://en.wikipedia.org/wiki/Max-flow_min-cut_theorem> | 1 |
| Wikipedia: Maximum cut | 2026 | <https://en.wikipedia.org/wiki/Maximum_cut> | 1 |
| Wikipedia: Maximum modulus principle | 2026 | <https://en.wikipedia.org/wiki/Maximum_modulus_principle> | 1 |
| Wikipedia: McKay conjecture | 2026 | <https://en.wikipedia.org/wiki/McKay_conjecture> | 1 |
| Wikipedia: Mechanism design | 2026 | <https://en.wikipedia.org/wiki/Mechanism_design> | 1 |
| Wikipedia: Mersenne prime | 2026 | <https://en.wikipedia.org/wiki/Mersenne_prime> | 1 |
| Wikipedia: Mertens conjecture | 2026 | <https://en.wikipedia.org/wiki/Mertens_conjecture> | 1 |
| Wikipedia: Mertens function | 2026 | <https://en.wikipedia.org/wiki/Mertens_function> | 1 |
| Wikipedia: Miller–Rabin primality test | 2026 | <https://en.wikipedia.org/wiki/Miller%E2%80%93Rabin_primality_test> | 1 |
| Wikipedia: Min-max theorem | 2026 | <https://en.wikipedia.org/wiki/Min-max_theorem> | 1 |
| Wikipedia: Minimax theorem | 2026 | <https://en.wikipedia.org/wiki/Minimax_theorem> | 1 |
| Wikipedia: Modern portfolio theory | 2026 | <https://en.wikipedia.org/wiki/Modern_portfolio_theory> | 1 |
| Wikipedia: Modigliani–Miller theorem | 2026 | <https://en.wikipedia.org/wiki/Modigliani%E2%80%93Miller_theorem> | 1 |
| Wikipedia: Modularity theorem | 2026 | <https://en.wikipedia.org/wiki/Modularity_theorem> | 1 |
| Wikipedia: Monster group | 2026 | <https://en.wikipedia.org/wiki/Monster_group> | 1 |
| Wikipedia: Monstrous moonshine | 2026 | <https://en.wikipedia.org/wiki/Monstrous_moonshine> | 1 |
| Wikipedia: Montgomery’s pair correlation conjecture | 2026 | <https://en.wikipedia.org/wiki/Montgomery%27s_pair_correlation_conjecture> | 1 |
| Wikipedia: Mordell–Weil theorem | 2026 | <https://en.wikipedia.org/wiki/Mordell%E2%80%93Weil_theorem> | 1 |
| Wikipedia: Morera’s theorem | 2026 | <https://en.wikipedia.org/wiki/Morera%27s_theorem> | 1 |
| Wikipedia: Moving sofa problem | 2026 | <https://en.wikipedia.org/wiki/Moving_sofa_problem> | 1 |
| Wikipedia: Multiplication algorithm | 2026 | <https://en.wikipedia.org/wiki/Multiplication_algorithm> | 2 |
| Wikipedia: Myerson–Satterthwaite theorem | 2026 | <https://en.wikipedia.org/wiki/Myerson%E2%80%93Satterthwaite_theorem> | 1 |
| Wikipedia: Nash embedding theorems | 2026 | <https://en.wikipedia.org/wiki/Nash_embedding_theorems> | 1 |
| Wikipedia: Nash equilibrium | 2026 | <https://en.wikipedia.org/wiki/Nash_equilibrium> | 2 |
| Wikipedia: Natural proof | 2026 | <https://en.wikipedia.org/wiki/Natural_proof> | 1 |
| Wikipedia: Navier–Stokes existence and smoothness | 2026 | <https://en.wikipedia.org/wiki/Navier%E2%80%93Stokes_existence_and_smoothness> | 2 |
| Wikipedia: Nevanlinna theory | 2026 | <https://en.wikipedia.org/wiki/Nevanlinna_theory> | 1 |
| Wikipedia: Neyman–Pearson lemma | 2026 | <https://en.wikipedia.org/wiki/Neyman%E2%80%93Pearson_lemma> | 1 |
| Wikipedia: No-trade theorem | 2026 | <https://en.wikipedia.org/wiki/No-trade_theorem> | 1 |
| Wikipedia: No-wandering-domain theorem | 2026 | <https://en.wikipedia.org/wiki/No-wandering-domain_theorem> | 1 |
| Wikipedia: Number theory | 2026 | <https://en.wikipedia.org/wiki/Number_theory> | 2 |
| Wikipedia: Numerical linear algebra | 2026 | <https://en.wikipedia.org/wiki/Numerical_linear_algebra> | 1 |
| Wikipedia: One-time pad | 2026 | <https://en.wikipedia.org/wiki/One-time_pad> | 1 |
| Wikipedia: One-way function | 2026 | <https://en.wikipedia.org/wiki/One-way_function> | 1 |
| Wikipedia: OpenAI bulk release of mathematical papers | 2026 | <https://en.wikipedia.org/wiki/OpenAI_bulk_release_of_mathematical_papers> | 7 |
| Wikipedia: Operations research | 2026 | <https://en.wikipedia.org/wiki/Operations_research> | 1 |
| Wikipedia: Oracle machine | 2026 | <https://en.wikipedia.org/wiki/Oracle_machine> | 1 |
| Wikipedia: P versus NP problem | 2026 | <https://en.wikipedia.org/wiki/P_versus_NP_problem> | 2 |
| Wikipedia: P-value | 2026 | <https://en.wikipedia.org/wiki/P-value> | 1 |
| Wikipedia: PageRank | 2026 | <https://en.wikipedia.org/wiki/PageRank> | 1 |
| Wikipedia: Paris–Harrington theorem | 2026 | <https://en.wikipedia.org/wiki/Paris%E2%80%93Harrington_theorem> | 1 |
| Wikipedia: Partial differential equation | 2026 | <https://en.wikipedia.org/wiki/Partial_differential_equation> | 1 |
| Wikipedia: Particular values of the Riemann zeta function | 2026 | <https://en.wikipedia.org/wiki/Particular_values_of_the_Riemann_zeta_function> | 1 |
| Wikipedia: PCP theorem | 2026 | <https://en.wikipedia.org/wiki/PCP_theorem> | 1 |
| Wikipedia: Percolation theory | 2026 | <https://en.wikipedia.org/wiki/Percolation_theory> | 2 |
| Wikipedia: Percolation threshold | 2026 | <https://en.wikipedia.org/wiki/Percolation_threshold> | 1 |
| Wikipedia: Perfect number | 2026 | <https://en.wikipedia.org/wiki/Perfect_number> | 1 |
| Wikipedia: Perron–Frobenius theorem | 2026 | <https://en.wikipedia.org/wiki/Perron%E2%80%93Frobenius_theorem> | 1 |
| Wikipedia: Picard theorem | 2026 | <https://en.wikipedia.org/wiki/Picard_theorem> | 1 |
| Wikipedia: Pivot element | 2026 | <https://en.wikipedia.org/wiki/Pivot_element> | 1 |
| Wikipedia: Plancherel theorem | 2026 | <https://en.wikipedia.org/wiki/Plancherel_theorem> | 1 |
| Wikipedia: Poincaré recurrence theorem | 2026 | <https://en.wikipedia.org/wiki/Poincar%C3%A9_recurrence_theorem> | 1 |
| Wikipedia: Poincaré–Bendixson theorem | 2026 | <https://en.wikipedia.org/wiki/Poincar%C3%A9%E2%80%93Bendixson_theorem> | 1 |
| Wikipedia: Post-quantum cryptography | 2026 | <https://en.wikipedia.org/wiki/Post-quantum_cryptography> | 1 |
| Wikipedia: PPAD (complexity) | 2026 | <https://en.wikipedia.org/wiki/PPAD_(complexity)> | 3 |
| Wikipedia: Price of anarchy | 2026 | <https://en.wikipedia.org/wiki/Price_of_anarchy> | 1 |
| Wikipedia: Prime gap | 2026 | <https://en.wikipedia.org/wiki/Prime_gap> | 1 |
| Wikipedia: Prime number | 2026 | <https://en.wikipedia.org/wiki/Prime_number> | 1 |
| Wikipedia: Prime number theorem | 2026 | <https://en.wikipedia.org/wiki/Prime_number_theorem> | 2 |
| Wikipedia: Prime-counting function | 2026 | <https://en.wikipedia.org/wiki/Prime-counting_function> | 1 |
| Wikipedia: Princess and monster game | 2026 | <https://en.wikipedia.org/wiki/Princess_and_monster_game> | 1 |
| Wikipedia: Prisoner’s dilemma | 2026 | <https://en.wikipedia.org/wiki/Prisoner%27s_dilemma> | 1 |
| Wikipedia: Probabilistic method | 2026 | <https://en.wikipedia.org/wiki/Probabilistic_method> | 1 |
| Wikipedia: Probability axioms | 2026 | <https://en.wikipedia.org/wiki/Probability_axioms> | 1 |
| Wikipedia: Probability theory | 2026 | <https://en.wikipedia.org/wiki/Probability_theory> | 2 |
| Wikipedia: Projective determinacy | 2026 | <https://en.wikipedia.org/wiki/Projective_determinacy> | 1 |
| Wikipedia: Proof assistant | 2026 | <https://en.wikipedia.org/wiki/Proof_assistant> | 1 |
| Wikipedia: Proof theory | 2026 | <https://en.wikipedia.org/wiki/Proof_theory> | 1 |
| Wikipedia: Provable security | 2026 | <https://en.wikipedia.org/wiki/Provable_security> | 1 |
| Wikipedia: Pseudorandom generator | 2026 | <https://en.wikipedia.org/wiki/Pseudorandom_generator> | 1 |
| Wikipedia: Public-key cryptography | 2026 | <https://en.wikipedia.org/wiki/Public-key_cryptography> | 1 |
| Wikipedia: Pursuit–evasion | 2026 | <https://en.wikipedia.org/wiki/Pursuit%E2%80%93evasion> | 1 |
| Wikipedia: Quadratic reciprocity | 2026 | <https://en.wikipedia.org/wiki/Quadratic_reciprocity> | 1 |
| Wikipedia: Quantum computing | 2026 | <https://en.wikipedia.org/wiki/Quantum_computing> | 1 |
| Wikipedia: Ramsey theory | 2026 | <https://en.wikipedia.org/wiki/Ramsey_theory> | 1 |
| Wikipedia: Ramsey’s theorem | 2026 | <https://en.wikipedia.org/wiki/Ramsey%27s_theorem> | 1 |
| Wikipedia: Random matrix | 2026 | <https://en.wikipedia.org/wiki/Random_matrix> | 2 |
| Wikipedia: Random oracle | 2026 | <https://en.wikipedia.org/wiki/Random_oracle> | 1 |
| Wikipedia: Random walk | 2026 | <https://en.wikipedia.org/wiki/Random_walk> | 1 |
| Wikipedia: Random walk hypothesis | 2026 | <https://en.wikipedia.org/wiki/Random_walk_hypothesis> | 1 |
| Wikipedia: Rank–nullity theorem | 2026 | <https://en.wikipedia.org/wiki/Rank%E2%80%93nullity_theorem> | 1 |
| Wikipedia: Rational pricing | 2026 | <https://en.wikipedia.org/wiki/Rational_pricing> | 1 |
| Wikipedia: Reconstruction conjecture | 2026 | <https://en.wikipedia.org/wiki/Reconstruction_conjecture> | 1 |
| Wikipedia: Renormalization group | 2026 | <https://en.wikipedia.org/wiki/Renormalization_group> | 1 |
| Wikipedia: Repeated game | 2026 | <https://en.wikipedia.org/wiki/Repeated_game> | 1 |
| Wikipedia: Residue theorem | 2026 | <https://en.wikipedia.org/wiki/Residue_theorem> | 2 |
| Wikipedia: Restriction conjecture | 2026 | <https://en.wikipedia.org/wiki/Restriction_conjecture> | 1 |
| Wikipedia: Revenue equivalence | 2026 | <https://en.wikipedia.org/wiki/Revenue_equivalence> | 1 |
| Wikipedia: Rice’s theorem | 2026 | <https://en.wikipedia.org/wiki/Rice%27s_theorem> | 1 |
| Wikipedia: Riemann hypothesis | 2026 | <https://en.wikipedia.org/wiki/Riemann_hypothesis> | 6 |
| Wikipedia: Riemann mapping theorem | 2026 | <https://en.wikipedia.org/wiki/Riemann_mapping_theorem> | 1 |
| Wikipedia: Riemann zeta function | 2026 | <https://en.wikipedia.org/wiki/Riemann_zeta_function> | 5 |
| Wikipedia: Riemann–von Mangoldt formula | 2026 | <https://en.wikipedia.org/wiki/Riemann%E2%80%93von_Mangoldt_formula> | 1 |
| Wikipedia: RL (complexity) | 2026 | <https://en.wikipedia.org/wiki/RL_(complexity)> | 1 |
| Wikipedia: Robertson–Seymour theorem | 2026 | <https://en.wikipedia.org/wiki/Robertson%E2%80%93Seymour_theorem> | 1 |
| Wikipedia: Rota’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Rota%27s_conjecture> | 1 |
| Wikipedia: Rouché’s theorem | 2026 | <https://en.wikipedia.org/wiki/Rouch%C3%A9%27s_theorem> | 1 |
| Wikipedia: RSA cryptosystem | 2026 | <https://en.wikipedia.org/wiki/RSA_cryptosystem> | 1 |
| Wikipedia: Rubinstein bargaining model | 2026 | <https://en.wikipedia.org/wiki/Rubinstein_bargaining_model> | 1 |
| Wikipedia: Rule 110 | 2026 | <https://en.wikipedia.org/wiki/Rule_110> | 1 |
| Wikipedia: Sato–Tate conjecture | 2026 | <https://en.wikipedia.org/wiki/Sato%E2%80%93Tate_conjecture> | 1 |
| Wikipedia: Schanuel’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Schanuel%27s_conjecture> | 1 |
| Wikipedia: Schwarz lemma | 2026 | <https://en.wikipedia.org/wiki/Schwarz_lemma> | 1 |
| Wikipedia: Search theory | 2026 | <https://en.wikipedia.org/wiki/Search_theory> | 2 |
| Wikipedia: Secretary problem | 2026 | <https://en.wikipedia.org/wiki/Secretary_problem> | 1 |
| Wikipedia: Self-organized criticality | 2026 | <https://en.wikipedia.org/wiki/Self-organized_criticality> | 1 |
| Wikipedia: Sendov’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Sendov%27s_conjecture> | 1 |
| Wikipedia: Set theory | 2026 | <https://en.wikipedia.org/wiki/Set_theory> | 1 |
| Wikipedia: Sharkovskii’s theorem | 2026 | <https://en.wikipedia.org/wiki/Sharkovskii%27s_theorem> | 1 |
| Wikipedia: Siegel zero | 2026 | <https://en.wikipedia.org/wiki/Siegel_zero> | 1 |
| Wikipedia: Signaling game | 2026 | <https://en.wikipedia.org/wiki/Signaling_game> | 1 |
| Wikipedia: Signalling (economics) | 2026 | <https://en.wikipedia.org/wiki/Signalling_(economics)> | 1 |
| Wikipedia: Singular value decomposition | 2026 | <https://en.wikipedia.org/wiki/Singular_value_decomposition> | 1 |
| Wikipedia: Skewes’s number | 2026 | <https://en.wikipedia.org/wiki/Skewes%27s_number> | 1 |
| Wikipedia: Small-world network | 2026 | <https://en.wikipedia.org/wiki/Small-world_network> | 1 |
| Wikipedia: Smoothed analysis | 2026 | <https://en.wikipedia.org/wiki/Smoothed_analysis> | 1 |
| Wikipedia: Solved game | 2026 | <https://en.wikipedia.org/wiki/Solved_game> | 1 |
| Wikipedia: Solving chess | 2026 | <https://en.wikipedia.org/wiki/Solving_chess> | 1 |
| Wikipedia: Sonnenschein–Mantel–Debreu theorem | 2026 | <https://en.wikipedia.org/wiki/Sonnenschein%E2%80%93Mantel%E2%80%93Debreu_theorem> | 1 |
| Wikipedia: Spectral theorem | 2026 | <https://en.wikipedia.org/wiki/Spectral_theorem> | 2 |
| Wikipedia: Sprague–Grundy theorem | 2026 | <https://en.wikipedia.org/wiki/Sprague%E2%80%93Grundy_theorem> | 1 |
| Wikipedia: Stability of the Solar System | 2026 | <https://en.wikipedia.org/wiki/Stability_of_the_Solar_System> | 1 |
| Wikipedia: Stability theory | 2026 | <https://en.wikipedia.org/wiki/Stability_theory> | 1 |
| Wikipedia: Stackelberg competition | 2026 | <https://en.wikipedia.org/wiki/Stackelberg_competition> | 1 |
| Wikipedia: Stochastic process | 2026 | <https://en.wikipedia.org/wiki/Stochastic_process> | 1 |
| Wikipedia: Stone–Weierstrass theorem | 2026 | <https://en.wikipedia.org/wiki/Stone%E2%80%93Weierstrass_theorem> | 1 |
| Wikipedia: Strassen algorithm | 2026 | <https://en.wikipedia.org/wiki/Strassen_algorithm> | 1 |
| Wikipedia: Strong perfect graph theorem | 2026 | <https://en.wikipedia.org/wiki/Strong_perfect_graph_theorem> | 1 |
| Wikipedia: Surface (topology) | 2026 | <https://en.wikipedia.org/wiki/Surface_(topology)> | 1 |
| Wikipedia: Sylow theorems | 2026 | <https://en.wikipedia.org/wiki/Sylow_theorems> | 1 |
| Wikipedia: Sylvester’s law of inertia | 2026 | <https://en.wikipedia.org/wiki/Sylvester%27s_law_of_inertia> | 1 |
| Wikipedia: Szemerédi’s theorem | 2026 | <https://en.wikipedia.org/wiki/Szemer%C3%A9di%27s_theorem> | 1 |
| Wikipedia: Szpiro’s conjecture | 2026 | <https://en.wikipedia.org/wiki/Szpiro%27s_conjecture> | 1 |
| Wikipedia: Tarski’s undefinability theorem | 2026 | <https://en.wikipedia.org/wiki/Tarski%27s_undefinability_theorem> | 1 |
| Wikipedia: Thomas Schelling (The Strategy of Conflict, 1960) | 2026 | <https://en.wikipedia.org/wiki/Thomas_Schelling> | 1 |
| Wikipedia: Time hierarchy theorem | 2026 | <https://en.wikipedia.org/wiki/Time_hierarchy_theorem> | 1 |
| Wikipedia: Tit for tat | 2026 | <https://en.wikipedia.org/wiki/Tit_for_tat> | 1 |
| Wikipedia: Topology | 2026 | <https://en.wikipedia.org/wiki/Topology> | 2 |
| Wikipedia: Torsion conjecture | 2026 | <https://en.wikipedia.org/wiki/Torsion_conjecture> | 1 |
| Wikipedia: Transcendental number | 2026 | <https://en.wikipedia.org/wiki/Transcendental_number> | 1 |
| Wikipedia: Transcendental number theory | 2026 | <https://en.wikipedia.org/wiki/Transcendental_number_theory> | 1 |
| Wikipedia: Tunnell’s theorem | 2026 | <https://en.wikipedia.org/wiki/Tunnell%27s_theorem> | 1 |
| Wikipedia: Turán’s theorem | 2026 | <https://en.wikipedia.org/wiki/Tur%C3%A1n%27s_theorem> | 1 |
| Wikipedia: Turing pattern | 2026 | <https://en.wikipedia.org/wiki/Turing_pattern> | 1 |
| Wikipedia: Twin prime | 2026 | <https://en.wikipedia.org/wiki/Twin_prime> | 2 |
| Wikipedia: Uncertainty principle | 2026 | <https://en.wikipedia.org/wiki/Uncertainty_principle> | 1 |
| Wikipedia: Uniformization theorem | 2026 | <https://en.wikipedia.org/wiki/Uniformization_theorem> | 1 |
| Wikipedia: Union-closed sets conjecture | 2026 | <https://en.wikipedia.org/wiki/Union-closed_sets_conjecture> | 1 |
| Wikipedia: Unique games conjecture | 2026 | <https://en.wikipedia.org/wiki/Unique_games_conjecture> | 2 |
| Wikipedia: Vickrey auction | 2026 | <https://en.wikipedia.org/wiki/Vickrey_auction> | 1 |
| Wikipedia: Vinogradov’s mean-value theorem | 2026 | <https://en.wikipedia.org/wiki/Vinogradov%27s_mean-value_theorem> | 1 |
| Wikipedia: War of attrition (game) | 2026 | <https://en.wikipedia.org/wiki/War_of_attrition_(game)> | 1 |
| Wikipedia: Weak formulation (Lax–Milgram theorem) | 2026 | <https://en.wikipedia.org/wiki/Weak_formulation> | 1 |
| Wikipedia: Weierstrass factorization theorem | 2026 | <https://en.wikipedia.org/wiki/Weierstrass_factorization_theorem> | 1 |
| Wikipedia: Weil conjectures | 2026 | <https://en.wikipedia.org/wiki/Weil_conjectures> | 2 |
| Wikipedia: Whitehead problem | 2026 | <https://en.wikipedia.org/wiki/Whitehead_problem> | 1 |
| Wikipedia: Wiener process | 2026 | <https://en.wikipedia.org/wiki/Wiener_process> | 1 |
| Wikipedia: Wigner semicircle distribution | 2026 | <https://en.wikipedia.org/wiki/Wigner_semicircle_distribution> | 1 |
| Wikipedia: Wiles’s proof of Fermat’s Last Theorem | 2026 | <https://en.wikipedia.org/wiki/Wiles%27s_proof_of_Fermat%27s_Last_Theorem> | 1 |
| Wikipedia: Word problem for groups | 2026 | <https://en.wikipedia.org/wiki/Word_problem_for_groups> | 1 |
| Wikipedia: Yang–Mills existence and mass gap | 2026 | <https://en.wikipedia.org/wiki/Yang%E2%80%93Mills_existence_and_mass_gap> | 1 |
| Wikipedia: Zermelo–Fraenkel set theory | 2026 | <https://en.wikipedia.org/wiki/Zermelo%E2%80%93Fraenkel_set_theory> | 2 |
| Wikipedia: Zermelo’s theorem (game theory) | 2026 | <https://en.wikipedia.org/wiki/Zermelo%27s_theorem_(game_theory)> | 1 |
| Wikipedia: Zero-knowledge proof | 2026 | <https://en.wikipedia.org/wiki/Zero-knowledge_proof> | 1 |
| Wikipedia: Zero-sum game | 2026 | <https://en.wikipedia.org/wiki/Zero-sum_game> | 1 |
| Williams: Simulating time with square-root space (arXiv:2502.17779) | 2025 | <https://arxiv.org/abs/2502.17779> | 1 |
| Xie: What the machine invented (a survey of the OpenAI release) (arXiv:2610.17090) | 2026 | <https://arxiv.org/abs/2610.17090> | 1 |
