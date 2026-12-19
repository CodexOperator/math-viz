// js/data/atlas/agents.js — atlas field: conscious-agent theory (Hoffman and Prakash) and "fitness beats truth".
// Rule of this file: separate three things. (1) Mathematics inside the model: definitions, and theorems proved from
// them. (2) Results of evolutionary-game models, which are theorems or simulations about those models.
// (3) Interpretation: what the authors say the mathematics means for perception, consciousness and physics.
// (3) is never marked proved. Links to physics are the authors' proposals and are drawn as analogies.
import { N, E, ax, wp, doi } from './_h.js';
const R = String.raw;
const { root, area, node } = N('agents');

const HP2014 = doi('10.3389/fpsyg.2014.00577', 'Hoffman, Prakash: Objects of consciousness (Frontiers in Psychology 5:577)', 2014);
const FBT2021 = doi('10.1007/s10441-020-09400-0', 'Prakash, Stephens, Hoffman, Singh, Fields: Fitness beats truth in the evolution of perception (Acta Biotheoretica 69)', 2021);
const ITP2015 = doi('10.3758/s13423-015-0890-8', 'Hoffman, Singh, Prakash: The interface theory of perception (Psychonomic Bulletin & Review 22)', 2015);
const FUSIONS = doi('10.3390/e25010129', 'Hoffman, Prakash, Prentner: Fusions of consciousness (Entropy 25:129)', 2023);

export const NODES = [
  root('Conscious-agent theory', 'A proposal by Hoffman and Prakash to model consciousness with Markov chains, and to treat perception as an interface shaped by evolution. Part mathematics, part interpretation; this map keeps the two apart.', wp('Donald_D._Hoffman', 'Donald D. Hoffman')),

  area('cat-model', 'The formal model', 'Definitions, and what is proved from them. This part is ordinary probability theory.', HP2014),
  node('conscious-agent', 'cat-model', 'definition', 'not-a-theorem', 'A conscious agent',
    'Six parts: a space of experiences $X$, a space of actions $G$, three Markov kernels for perceiving ($P$), deciding ($D$) and acting ($A$), and a counter $N$.',
    'A definition (Hoffman and Prakash, 2014). Calling it “conscious” is a naming choice: the mathematics is a pair of measurable spaces joined by Markov kernels.',
    [HP2014], { tex: R`C = (X,\ G,\ P,\ D,\ A,\ N)`, since: 2014 }),
  node('ca-dynamics', 'cat-model', 'theorem', 'proved', 'Interacting agents form a Markov chain',
    'When two agents act on each other, the joint system of their experiences and actions is a Markov chain, so its long-run behaviour follows from standard theory.', 'Follows from the definition by composing the kernels (Hoffman and Prakash, 2014). A theorem inside the model.',
    [HP2014], { since: 2014 }),
  node('ca-join', 'cat-model', 'theorem', 'proved', 'Two agents combine into one',
    'Joining two interacting agents gives an object that again satisfies the definition of an agent.', 'The “join theorems” of the 2014 paper, proved by explicit construction. Inside the model this is a theorem; that it solves the philosophical “combination problem” for minds is the authors’ interpretation.',
    [HP2014], { since: 2014 }),
  node('ca-combination-conjecture', 'cat-model', 'conjecture', 'conjecture', 'The combination conjecture',
    'The same for any network of agents, not just a pair.', 'Stated in the 2014 paper and not proved there. Not rechecked against later papers (unverified for 2026).',
    [HP2014], { since: 2014, level: 3, parent: 'ca-join' }),
  node('ca-universality', 'cat-model', 'conjecture', 'heuristic', 'Networks of agents can compute anything',
    'The claim that systems of conscious agents are computationally universal.', 'Asserted in the 2014 paper with a citation, not demonstrated there. Unverified; treat as a claim, not a theorem.',
    [HP2014], { since: 2014 }),
  node('ca-harmonic', 'cat-model', 'theorem', 'proved', 'Harmonic functions of the chain look like a free-particle wave',
    'For the Markov chain of two agents, certain harmonic functions have the same mathematical form as the wave function of a free particle.', 'Derived in the 2014 paper from standard Markov chain theory. The identity of form is mathematics. That it says anything about quantum physics is a proposal: see the next area.',
    [HP2014], { since: 2014 }),

  area('cat-fitness', 'Fitness against truth', 'Evolutionary-game models of perception. The results are theorems and simulations about those models.', FBT2021),
  node('fbt-theorem', 'cat-fitness', 'theorem', 'proved', 'The fitness-beats-truth theorem',
    'In an evolutionary game where one strategy perceives the true state of the world and another perceives only fitness payoffs, the fitness strategy wins for almost all payoff functions: the probability tends to $1$ as the number of perceptual states grows.',
    'Prakash, Stephens, Hoffman, Singh and Fields, 2021. A theorem inside its model: finite sets of world states and perceptions, a fixed payoff function, and two specified strategies. The exact probability bound is in the paper. We could not open its text or abstract, so this wording is from memory of the abstract and from papers that cite it (unverified in detail).',
    [FBT2021], { since: 2021 }),
  node('fbt-simulations', 'cat-fitness', 'application', 'heuristic', 'Simulations: interface strategies drive truth to extinction',
    'Computer simulations of evolutionary games in which strategies that see only fitness out-compete strategies that see the world.', 'Mark, Marion and Hoffman, 2010. Simulation results for particular games and parameters, not a general theorem.',
    [doi('10.1016/j.jtbi.2010.07.020', 'Mark, Marion, Hoffman: Natural selection and veridical perceptions (Journal of Theoretical Biology 266)', 2010)], { since: 2010 }),
  node('fbt-critique', 'cat-fitness', 'application', 'disputed', 'Does the result survive changing goals?',
    'A counter-model: when an organism must serve many goals that change, perceptions that track the world do better.', 'Berke, Walter-Terrill, Jara-Ettinger and Scholl, 2022, by evolutionary simulation. So the conclusion depends on modelling assumptions, and those are in dispute.',
    [doi('10.1111/cogs.13195', 'Berke, Walter-Terrill, Jara-Ettinger, Scholl: Flexible goals require that inflexible perceptual systems produce veridical representations (Cognitive Science 46)', 2022)], { since: 2022 }),
  node('interface-theory', 'cat-fitness', 'framework', 'disputed', 'The interface theory of perception',
    'The claim that our perceptions are like icons on a desktop: useful for survival, and not a picture of what is really there.', 'An interpretation (Hoffman, Singh and Prakash, 2015), argued from the game-theory results. It is not itself a theorem, and it is disputed in the journal’s own commentaries and elsewhere.',
    [ITP2015], { since: 2015 }),

  area('cat-interpretation', 'Interpretation and proposed links to physics', 'What the authors suggest the model means. None of this is an established result.', FUSIONS),
  node('conscious-realism', 'cat-interpretation', 'framework', 'disputed', 'Conscious realism',
    'The hypothesis that the world consists entirely of conscious agents and their experiences.', 'A metaphysical hypothesis (Hoffman, 2008; Hoffman and Prakash, 2014), not a mathematical statement. The authors themselves write that it might be precisely wrong. It is one position among many in the philosophy of mind.',
    [HP2014], { since: 2008 }),
  node('ca-physics', 'cat-interpretation', 'framework', 'heuristic', 'Particles as patterns of interacting agents',
    'The suggestion that position, momentum and energy can be re-read as properties of the agents’ Markov chain.', 'A proposal in the 2014 paper, described there as a direction to explore. Not an established result of physics, and it makes no confirmed new prediction that we know of.',
    [HP2014], { since: 2014 }),
  node('ca-spacetime', 'cat-interpretation', 'framework', 'heuristic', 'Spacetime from agent dynamics',
    'The proposal that the long-run dynamics of agents can be mapped, through decorated permutations, to the structures physicists use to compute particle scattering.', 'Proposed by Hoffman, Prakash and Prentner, 2023. A research programme. We could not open the paper itself; this summary rests on its title and abstract (unverified in detail). The link to physics is a proposal, not an established result.',
    [FUSIONS], { since: 2023 }),
  node('positive-grassmannian', 'cat-interpretation', 'theorem', 'proved', 'Decorated permutations and the positive Grassmannian',
    'The cells of the totally non-negative Grassmannian are labelled exactly by decorated permutations.', 'Postnikov, 2006. Established mathematics, independent of conscious-agent theory, which borrows it.',
    [ax('math/0609764', 'Postnikov: Total positivity, Grassmannians, and networks', 2006)], { since: 2006 }),
  node('amplituhedron', 'cat-interpretation', 'framework', 'conjecture', 'The amplituhedron',
    'A geometric object whose volume is conjectured to give scattering amplitudes in one highly symmetric quantum field theory.', 'Arkani-Hamed and Trnka, 2013. Physics research, supported by many checks and partly proved; it concerns a model theory, not the real world’s particles.',
    [ax('1312.2007', 'Arkani-Hamed, Trnka: The amplituhedron', 2013)], { since: 2013 }),
  node('hard-problem', 'cat-interpretation', 'open-problem', 'open', 'The hard problem of consciousness',
    'Why is there experience at all, and how does it relate to physical processes?', 'A philosophical problem (named by Chalmers, 1995), not a mathematical one. No theory, including this one, is generally accepted as solving it.',
    [wp('Hard_problem_of_consciousness')], { since: 1995 }),
];

export const EDGES = [
  E('ca-dynamics', 'uses', 'conscious-agent'),
  E('ca-dynamics', 'uses', 'markov-convergence'),
  E('ca-join', 'uses', 'conscious-agent'),
  E('ca-combination-conjecture', 'generalizes', 'ca-join'),
  E('ca-harmonic', 'uses', 'ca-dynamics'),
  E('ca-universality', 'analogy', 'life-universal', 'a universality claim, here without a full proof'),
  E('fbt-theorem', 'uses', 'ess', 'it is stated in evolutionary game theory'),
  E('fbt-simulations', 'analogy', 'fbt-theorem', 'the simulations came first and suggested the theorem'),
  E('fbt-critique', 'applies', 'fbt-theorem', 'it changes the model’s assumptions'),
  E('fbt-theorem', 'analogy', 'interface-theory', 'the theorem is about a model; the theory is a claim about us'),
  E('interface-theory', 'analogy', 'conscious-realism', 'the authors’ motivation for it'),
  E('ca-harmonic', 'analogy', 'ca-physics', 'a likeness of form, proposed as a link'),
  E('ca-dynamics', 'analogy', 'ca-spacetime', 'the authors’ proposed mapping'),
  E('positive-grassmannian', 'analogy', 'ca-spacetime', 'borrowed mathematics; the link is a proposal'),
  E('positive-grassmannian', 'applies', 'amplituhedron'),
  E('amplituhedron', 'analogy', 'ca-spacetime', 'the physics the proposal hopes to reach'),
  E('conscious-realism', 'analogy', 'hard-problem', 'offered as a response to it'),
  E('conscious-agent', 'uses', 'kolmogorov-axioms', 'the model is ordinary probability theory with new names'),
];
