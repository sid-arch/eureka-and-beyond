import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "elementary-reactions",
  title: "Elementary reactions and collision model",
  summary: "Write rate laws directly from elementary steps using molecularity, and use the collision model to explain orientation and energy requirements.",
  minutes: 30,
  objectives: [
    "Define elementary reactions and molecularity (uni-, bi-, termolecular).",
    "Write the rate law of an elementary step from its coefficients.",
    "Explain the energy and orientation requirements of the collision model, including the fraction exp(−Eₐ/RT).",
  ],
  concepts: [
    { slug: "kinetics", name: "Chemical kinetics", description: "Reaction rates, rate laws and what controls how fast reactions go.", subject: "subj_chem" },
  ],
  formulas: ["rate-laws"],
  blocks: [
    def("Elementary steps", r`An elementary reaction happens in a single collision, exactly as written. Only for elementary steps does the rate law follow from the coefficients: A → products, rate = k[A]; A + B → products, rate = k[A][B]; 2A → products, rate = k[A]². Three-particle collisions are rare.`),
    def("Collision model", r`Particles must collide with enough energy (at least Eₐ) and the right orientation. The fraction with enough energy is about $e^{-E_a/RT}$.`),
    example(r`Eₐ = 50 kJ/mol: fraction of collisions with enough energy`, [
      [r`298\ \text{K}: e^{-50{,}000/(8.314\cdot 298)} \approx 1.7\times10^{-9}`, ""],
      [r`308\ \text{K}: \approx 3.3\times10^{-9}`, "A 10 K rise nearly doubles it."],
    ]),
    callout("application", "Where this shows up", r`Atmospheric chemists model ozone with dozens of elementary steps; enzyme active sites work partly by holding reactants in the right orientation.`),
    activity("collision-model", {"title": "Collide particles: energy, orientation and rate laws", "steps": [{"title": "A + B collisions", "body": "Only collisions between A and B count. A collision reacts if it has at least Eₐ and the right orientation; the rate law is k[A][B].", "params": {"step": "bi", "nA": 12, "nB": 12, "T": 300, "Ea": 8, "orientation": true}}, {"title": "Raise the temperature", "body": "At 600 K the distribution spreads out and the shaded fraction above Eₐ, e^(−Eₐ/RT), grows, so more collisions succeed.", "params": {"step": "bi", "nA": 12, "nB": 12, "T": 600, "Ea": 8, "orientation": true}}, {"title": "Orientation", "body": "Turn off the orientation requirement: every energetic collision now reacts, about three times as many.", "params": {"step": "bi", "nA": 12, "nB": 12, "T": 300, "Ea": 8, "orientation": false}}, {"title": "2A → products", "body": "For a step where two A collide, rate = k[A]²: doubling [A] quadruples the rate.", "params": {"step": "di", "nA": 16, "T": 300, "Ea": 8, "orientation": true}}]}),
  ],
  questions: [
    mc(2, r`What is the rate law for the elementary step NO + O₃ → NO₂ + O₂?`, ["k[NO]", "k[NO][O₃]", "k[NO]²[O₃]", "k[NO₂][O₂]"], 1, ["For an elementary step, each reactant's coefficient becomes its exponent in the rate law.", "NO and O₃ each have coefficient 1, and products never appear in a rate law."], r`Bimolecular.`),
    mc(2, r`Why can't you write an overall reaction's rate law from its coefficients?`, ["coefficients are wrong", "the overall reaction may involve several steps", "rates are constant", "it's always first order"], 1, ["The balanced overall equation may hide several steps. Which steps' coefficients actually set the rate law?"], r`Only elementary steps work that way.`),
    num(3, r`What fraction of collisions exceed Eₐ = 75 kJ/mol at 298 K? Give it in units of $10^{-14}$, to one decimal place.`, 7.1, { tolerance: 0.1 }, ["The fraction of collisions with at least Eₐ is $e^{-E_a/RT}$. Use Eₐ in J/mol.", "Compute $\\frac{E_a}{RT} = \\frac{75{,}000}{(8.314)(298)}$.", "Raise e to the negative of that value, then express the result in units of $10^{-14}$."], r`$e^{-75{,}000/(8.314\cdot298)} \approx 7.1\times10^{-14}$.`),
    mc(3, r`A collision with enough energy but the wrong orientation…`, ["always reacts", "doesn't react", "reacts slowly", "reverses"], 1, ["A successful collision needs two things: enough energy and the right…?"], r`Both requirements must be met.`, "review"),
  ],
});
