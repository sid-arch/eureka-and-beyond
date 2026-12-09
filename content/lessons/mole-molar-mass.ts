import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "mole-molar-mass",
  title: "The mole and molar mass",
  summary: "Count particles with the mole, compute molar masses from the periodic table, and convert among grams, moles and particles.",
  minutes: 35,
  objectives: [
    "Define the mole: 6.022 × 10²³ particles.",
    "Compute molar mass from a formula.",
    "Convert between mass, moles and number of particles.",
  ],
  concepts: [
    { slug: "the-mole", name: "The mole", description: "6.022 × 10²³ particles; the chemist's counting unit.", subject: "subj_chem" },
  ],
  formulas: ["molar-mass-moles"],
  blocks: [
    def("The mole", r`One mole is $6.022\times10^{23}$ particles (Avogadro's number), chosen so that one mole of an element has a mass in grams equal to its atomic mass. Molar mass (g/mol) of a compound is the sum of its atoms' masses: H₂O is $2(1.008) + 16.00 = 18.02$ g/mol.`),
    def("Conversions", r`grams $\xrightarrow{\div M}$ moles $\xrightarrow{\times N_A}$ particles, and back the other way.`),
    example(r`How many moles and molecules are in 36.04 g of water?`, [
      [r`n = \tfrac{36.04}{18.02} = 2.000\ \text{mol}`, ""],
      [r`N = 2.000(6.022\times10^{23}) = 1.204\times10^{24}`, ""],
    ]),
    example(r`What is the mass of 0.250 mol of NaCl?`, [
      [r`M = 22.99 + 35.45 = 58.44\ \text{g/mol}`, ""],
      [r`m = 0.250(58.44) = 14.6\ \text{g}`, ""],
    ]),
    callout("application", "Where this shows up", r`Every recipe in a chemistry lab, drug dosages calculated per mole, and the reason a teaspoon of water holds roughly as many molecules as there are stars in the observable universe.`),
    activity("mole-map", {
      "title": "Convert grams, moles and particles on the mole map",
      "params": {
        "substance": "H2O",
        "given": "mass",
        "value": 36.04
      }
    }),
    activity("mole-map", {
      "title": "Walkthrough: two conversions, both directions",
      "steps": [
        {
          "title": "Grams to moles to molecules",
          "body": "36.04 g of water ÷ 18.02 g/mol = 2.000 mol, and × 6.022 × 10²³ gives about 1.20 × 10²⁴ molecules.",
          "params": {
            "substance": "H2O",
            "given": "mass",
            "value": 36.04
          }
        },
        {
          "title": "Moles to grams",
          "body": "0.250 mol of NaCl × 58.44 g/mol = 14.6 g.",
          "params": {
            "substance": "NaCl",
            "given": "moles",
            "value": 0.25
          }
        },
        {
          "title": "Particles to grams",
          "body": "6.022 × 10²³ glucose molecules is one mole: 180.16 g.",
          "params": {
            "substance": "C6H12O6",
            "given": "particles",
            "value": 6.022
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    num(1, r`Find the molar mass of CO₂ (C 12.01, O 16.00).`, 44.01, { tolerance: 0.01, unit: "g/mol" }, ["Molar mass is the sum of the atomic masses of all atoms in the formula.", "CO₂ has one C and two O: add 12.01 + 2(16.00)."], r`$12.01 + 2(16.00)$.`),
    num(2, r`How many molecules are in 0.500 mol of O₂, in units of $10^{23}$?`, 3.011, { tolerance: 0.001 }, ["One mole contains Avogadro's number, $6.022\\times10^{23}$, of particles.", "Multiply 0.500 mol by $6.022\\times10^{23}$ molecules/mol and give the coefficient of $10^{23}$."], r`$0.5 \times 6.022$.`),
    num(2, r`How many moles are in 100. g of CaCO₃ (100.09 g/mol)? Give three decimal places.`, 0.999, { tolerance: 0.0005, unit: "mol" }, ["To convert mass to moles, divide by the molar mass.", "Compute $\\frac{100.\\text{ g}}{100.09\\text{ g/mol}}$ and round to three decimal places."], r`$\frac{100}{100.09}$.`),
    mc(3, r`Which contains the most atoms?`, ["1 mol of He", "1 mol of H₂O", "1 mol of CH₄", "1 mol of NaCl"], 2, ["Each option has 1 mol of formula units, so compare how many atoms are in one formula unit.", "Count atoms: He is 1, H₂O is 3. Now count CH₄ and NaCl."], r`CH₄ has 5 atoms per molecule.`, "review"),
  ],
});
