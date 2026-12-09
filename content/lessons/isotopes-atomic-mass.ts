import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "isotopes-atomic-mass",
  title: "Isotopes and average atomic mass",
  summary: "Define isotopes, write isotope notation, and compute the weighted-average atomic mass on the periodic table from isotope abundances.",
  minutes: 30,
  objectives: [
    "Define isotopes and write isotope symbols.",
    "Compute average atomic mass as an abundance-weighted average.",
    "Work backward from an average mass to an isotope abundance.",
  ],
  concepts: [
    { slug: "atomic-structure", name: "Atomic structure", description: "The particles inside atoms and how electrons are arranged.", subject: "subj_chem" },
  ],
  blocks: [
    def("Isotopes", r`Isotopes are atoms of the same element (same number of protons) with different numbers of neutrons, such as carbon-12 and carbon-14. They behave almost identically in chemical reactions.`),
    def("Average atomic mass", r`The atomic mass on the periodic table is the weighted average of the isotopes' masses: $\bar m = \sum(\text{fraction})\times(\text{isotope mass})$.`),
    example(r`Chlorine: 75.78% Cl-35 (34.969 u) and 24.22% Cl-37 (36.966 u)`, [
      [r`\bar m = 0.7578(34.969) + 0.2422(36.966)`, ""],
      [r`\bar m \approx 35.45\ \text{u}`, "Closer to 35 because Cl-35 is more common."],
    ]),
    example(r`Boron (10.81 u) is B-10 (10.013 u) and B-11 (11.009 u). Find the B-10 fraction x`, [
      [r`10.013x + 11.009(1 - x) = 10.81`, ""],
      [r`x = \tfrac{11.009 - 10.81}{0.996} \approx 0.20`, "About 20% B-10."],
    ]),
    callout("application", "Where this shows up", r`Carbon-14 dating, uranium enrichment and isotope-ratio tests that catch counterfeit honey and doping athletes.`),
    activity("isotope-spectrum", {
      "title": "Slide isotope abundances and watch the average atomic mass move",
      "params": {
        "element": "Cl"
      }
    }),
    activity("atom-builder", {
      "title": "Make isotopes of carbon: change only the neutrons",
      "params": {
        "protons": 6,
        "neutrons": 6,
        "electrons": 6
      }
    }),
    activity("isotope-spectrum", {
      "title": "Walkthrough: a weighted average is a balance point",
      "steps": [
        {
          "title": "Chlorine",
          "body": "75.78% Cl-35 and 24.22% Cl-37 balance at 35.45 u: closer to 35 because Cl-35 is more common.",
          "params": {
            "element": "Cl"
          }
        },
        {
          "title": "Equal abundances",
          "body": "At 50% each the average would sit exactly halfway, at about 35.97 u.",
          "params": {
            "element": "Cl",
            "lighter": 50
          }
        },
        {
          "title": "Working backward",
          "body": "Boron's average is 10.81 u. Slide B-10's abundance until the average matches: about 20% B-10.",
          "params": {
            "element": "B",
            "lighter": 19.9
          }
        },
        {
          "title": "Three isotopes",
          "body": "Magnesium has three isotopes; the same weighted sum gives 24.31 u.",
          "params": {
            "element": "Mg"
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    num(2, r`Copper is 69.15% Cu-63 (62.930 u) and 30.85% Cu-65 (64.928 u). Find its average atomic mass, to two decimal places.`, 63.55, { tolerance: 0.01, unit: "u" }, ["Average atomic mass is a weighted average: multiply each isotope's mass by its fractional abundance and add.", "Compute 0.6915 × 62.930 + 0.3085 × 64.928, then round to two decimal places."], r`$0.6915(62.930) + 0.3085(64.928)$.`),
    num(3, r`Gallium (69.72 u) is Ga-69 (68.926 u) and Ga-71 (70.925 u). Find the percent of Ga-69, to the nearest percent.`, 60, { tolerance: 1, unit: "%" }, ["Let x be the fraction of Ga-69; then Ga-71 is 1 − x. Set up a weighted average equal to 69.72.", "Solve $68.926x + 70.925(1 - x) = 69.72$. This rearranges to $x = \\frac{70.925 - 69.72}{70.925 - 68.926}$.", "Evaluate that fraction and convert it to a percent."], r`$x = \frac{70.925 - 69.72}{1.999} \approx 0.603$.`),
    mc(2, r`Carbon-12 and carbon-14 differ in…`, ["protons", "electrons", "neutrons", "chemical behavior"], 2, ["Isotopes are atoms of the same element. What does 'same element' fix?", "The numbers 12 and 14 are mass numbers (protons + neutrons). Carbon always has 6 protons, so which count must differ?"], r`Same element.`),
    mc(3, r`Why is no atom of chlorine exactly 35.45 u?`, ["rounding", "it's an average of isotopes", "electrons have mass", "measurement error"], 1, ["Chlorine has two common isotopes, chlorine-35 and chlorine-37.", "Is 35.45 u the mass of a single atom, or something calculated from many atoms of both isotopes?"], r`Individual atoms are 35 or 37.`, "review"),
  ],
});
