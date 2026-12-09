import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "multistep-energy-profile",
  title: "Multistep reaction energy profile",
  summary: "Interpret energy profiles with several peaks: count steps, locate intermediates in the valleys, and identify the rate-determining step from the largest barrier.",
  minutes: 25,
  objectives: [
    "Count elementary steps from the number of peaks.",
    "Locate intermediates (valleys) and transition states (peaks).",
    "Identify the rate-determining step as the one with the largest activation energy.",
  ],
  concepts: [
    { slug: "kinetics", name: "Chemical kinetics", description: "Reaction rates, rate laws and what controls how fast reactions go.", subject: "subj_chem" },
  ],
  blocks: [
    def("Reading the curve", r`Each peak is a transition state, one per elementary step. Valleys between peaks are intermediates, which are short-lived but real. The step with the biggest climb from its own starting valley is the slowest: the rate-determining step.`),
    example(r`A profile has two peaks: 40 kJ above the reactants, then 70 kJ above the intermediate valley`, [
      [r`2\ \text{peaks} \Rightarrow 2\ \text{steps},\ 1\ \text{intermediate}`, ""],
      [r`E_{a,2} > E_{a,1}`, "Step 2 has the larger barrier, so it's rate-determining."],
    ]),
    callout("application", "Where this shows up", r`Enzyme diagrams have several humps, and catalysts change the shape by replacing one big hump with several small ones.`),
    activity("reaction-profile", {"title": "Read a multistep energy profile", "steps": [{"title": "Two peaks, two steps", "body": "Two transition states mean two elementary steps and one intermediate in the valley between them.", "params": {"steps": 2, "dH": -50, "Ea1": 40, "Ea2": 70, "I1": 20, "catalyst": false, "bonds": false}}, {"title": "Biggest climb", "body": "Step 2 climbs 70 kJ/mol from its own valley, more than step 1's 40, so step 2 is rate-determining. Raise Eₐ1 above 70 and watch the label move.", "params": {"steps": 2, "dH": -50, "Ea1": 90, "Ea2": 70, "I1": 20}}, {"title": "Three steps", "body": "Three peaks: three steps and two intermediates. Find the rate-determining step.", "params": {"steps": 3, "dH": -80, "Ea1": 50, "Ea2": 30, "Ea3": 65, "I1": 10, "I2": -20}}, {"title": "Catalyst", "body": "A catalyst replaces tall humps with lower ones (dashed) without changing ΔH.", "params": {"steps": 2, "dH": -50, "Ea1": 40, "Ea2": 70, "I1": 20, "catalyst": true}}]}),
  ],
  questions: [
    mc(2, r`An energy profile with three peaks represents…`, ["three intermediates", "three elementary steps", "one step", "two catalysts"], 1, ["Ask what each peak on an energy profile represents.", "Each peak is a transition state, and each elementary step has exactly one."], r`One transition state per step.`),
    mc(2, r`How many intermediates are in a three-step mechanism?`, ["1", "2", "3", "0"], 1, ["Intermediates sit in the valleys between peaks. How many valleys separate three peaks?", "Sketch three peaks in a row and count the minima between them, not counting reactants and products."], r`The valleys between peaks.`),
    mc(2, r`The rate-determining step is the one with…`, ["the highest peak in absolute energy", "the largest activation energy from its own starting point", "the lowest valley", "the most products"], 1, ["Measure each step's climb from the valley it starts in, not from the reactants.", "For each step, subtract the energy of its starting valley from the energy of the peak it climbs to."], r`Measure each climb.`),
    mc(3, r`Overall ΔH in a multistep profile equals…`, ["the sum of the Eₐ values", "the energy of products minus reactants", "the highest peak", "zero"], 1, ["ΔH depends only on where you start and where you end.", "If you add up the ΔH of every step, each intermediate level cancels out."], r`Intermediate steps cancel.`, "review"),
  ],
});
