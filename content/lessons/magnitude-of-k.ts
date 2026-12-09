import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "magnitude-of-k",
  title: "Magnitude of the equilibrium constant",
  summary: "Interpret very large and very small K values, decide when a reaction essentially goes to completion, and separate equilibrium position from reaction rate.",
  minutes: 25,
  objectives: [
    "Interpret K ≫ 1 (products favored) and K ≪ 1 (reactants favored).",
    "Recognize when a reaction effectively goes to completion.",
    "Explain why a large K says nothing about how fast equilibrium is reached.",
  ],
  concepts: [
    { slug: "equilibrium", name: "Chemical equilibrium", description: "The balance of forward and reverse reactions and how it responds to change.", subject: "subj_chem" },
  ],
  formulas: ["equilibrium-constant"],
  blocks: [
    def("Reading K", r`K ≫ 1 (say above 10³): mostly products at equilibrium. K ≪ 1 (below 10⁻³): mostly reactants. In between, significant amounts of both.`),
    example(r`Two reactions at 25 °C`, [
      [r`\text{N}_2 + \text{O}_2 \rightleftharpoons 2\text{NO},\ K \approx 10^{-30}`, "Air doesn't turn into NO on its own."],
      [r`\text{H}^+ + \text{OH}^- \rightleftharpoons \text{H}_2\text{O},\ K = 10^{14}`, "Neutralization goes essentially to completion."],
    ]),
    callout("warning", "K isn't speed", r`Burning sugar has an enormous K, yet sugar sits in air for years: the activation energy is high. Thermodynamics says where a reaction ends; kinetics says how fast it gets there.`),
    callout("application", "Where this shows up", r`Car engines produce NO only because the high temperature raises K for N₂ + O₂; catalytic converters then help it decompose.`),
    activity("reversible-rates", {"title": "How big is K? Equilibrium mixtures from 10⁻¹⁰ to 10¹⁰", "steps": [{"title": "K = 1", "body": "For A ⇌ B with K = 1, equilibrium has equal amounts of A and B.", "params": {"reaction": "AB", "logK": 0, "start": "reactants", "speed": 1}}, {"title": "K ≫ 1", "body": "With K = 10⁴ the reaction is essentially complete: more than 99.99% B.", "params": {"reaction": "AB", "logK": 4, "start": "reactants", "speed": 1}}, {"title": "K ≪ 1", "body": "With K = 10⁻⁴ almost nothing reacts: about 0.01% B.", "params": {"reaction": "AB", "logK": -4, "start": "reactants", "speed": 1}}, {"title": "K isn't speed", "body": "Keep K = 10⁴ but lower the speed: the same final mixture takes much longer to reach. K says where, not how fast.", "params": {"reaction": "AB", "logK": 4, "start": "reactants", "speed": 0.2}}]}),
  ],
  questions: [
    mc(2, r`A reaction has K = 2 × 10⁻⁸. At equilibrium the mixture is…`, ["mostly products", "mostly reactants", "equal amounts", "empty"], 1, ["K is products over reactants. What does a tiny ratio tell you?", "$2 \\times 10^{-8}$ is far less than 1, so the denominator must be much larger than the numerator."], r`K ≪ 1.`),
    mc(2, r`K = 4 × 10¹⁵ means the reaction…`, ["is fast", "essentially goes to completion", "barely happens", "is at equilibrium immediately"], 1, ["A huge K tells you about the equilibrium mixture, not the speed.", "A products-to-reactants ratio of $4 \\times 10^{15}$ means how much reactant is left at equilibrium?"], r`Says nothing about rate.`),
    mc(2, r`If K for A ⇌ B is 10⁵, then K for B ⇌ A is…`, ["10⁵", "10⁻⁵", "−10⁵", "1"], 1, ["Reversing the reaction flips the K expression upside down.", "So $K_\\text{reverse} = \\frac{1}{K_\\text{forward}}$. Evaluate $\\frac{1}{10^5}$ as a power of ten."], r`Reciprocal.`),
    mc(3, r`Gasoline and oxygen coexist in a tank despite a huge K for combustion because…`, ["K is small", "the activation energy is high", "it's at equilibrium", "oxygen is inert"], 1, ["K says products are favored. What else does a reaction need before it actually happens?", "K describes where a reaction ends up, not how fast it gets there. What controls the speed?"], r`Kinetic stability.`, "review"),
  ],
});
