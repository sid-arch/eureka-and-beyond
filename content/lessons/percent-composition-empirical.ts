import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "percent-composition-empirical",
  title: "Percent composition and empirical formulas",
  summary: "Compute percent composition by mass, find empirical formulas from percentages or masses, and find molecular formulas from molar mass.",
  minutes: 40,
  objectives: [
    "Compute percent by mass of each element in a compound.",
    "Find an empirical formula: grams → moles → simplest ratio.",
    "Find a molecular formula from the empirical formula and molar mass.",
  ],
  concepts: [
    { slug: "the-mole", name: "The mole", description: "6.022 × 10²³ particles; the chemist's counting unit.", subject: "subj_chem" },
  ],
  formulas: ["molar-mass-moles"],
  blocks: [
    def("Percent composition", r`$\%\ \text{element} = \frac{\text{mass of element in 1 mol}}{\text{molar mass}}\times100\%$. In water, $\frac{2.016}{18.015} \approx 11.19\%$ hydrogen.`),
    def("Empirical formula", r`The simplest whole-number ratio of atoms. Assume 100 g so percentages become grams, convert to moles, divide by the smallest, and multiply to clear simple fractions such as .5 or .33.`),
    example(r`A sugar is 40.0% C, 6.7% H and 53.3% O by mass; its molar mass is 180 g/mol`, [
      [r`\text{C}: \tfrac{40.0}{12.01} = 3.33\ \text{mol}`, "Moles in 100 g."],
      [r`\text{H}: \tfrac{6.7}{1.008} = 6.65\ \text{mol}`, ""],
      [r`\text{O}: \tfrac{53.3}{16.00} = 3.33\ \text{mol}`, ""],
      [r`\div 3.33:\ 1 : 2 : 1 \Rightarrow \text{CH}_2\text{O}`, "Empirical formula, 30.03 g/mol."],
      [r`\tfrac{180}{30.03} \approx 6 \Rightarrow \text{C}_6\text{H}_{12}\text{O}_6`, "Glucose."],
    ]),
    callout("application", "Where this shows up", r`Combustion analysis identifies new compounds in pharmaceutical labs, and fertilizer bags list percent N, P and K.`),
    activity("empirical-formula", {
      "title": "From lab percentages to empirical and molecular formulas",
      "params": {
        "mode": "data",
        "preset": "glucose",
        "molarMass": 180.2
      }
    }),
    activity("empirical-formula", {
      "title": "Walkthrough: grams → moles → ratio",
      "steps": [
        {
          "title": "Percent composition",
          "body": "Water is 2(1.008) ÷ 18.02 = 11.19% hydrogen by mass.",
          "params": {
            "mode": "percent",
            "formula": "H2O"
          }
        },
        {
          "title": "The sugar",
          "body": "40.0% C, 6.7% H, 53.3% O: moles 3.33 : 6.65 : 3.33 → 1 : 2 : 1, CH₂O. 180 ÷ 30.03 ≈ 6, so C₆H₁₂O₆.",
          "params": {
            "mode": "data",
            "preset": "glucose",
            "molarMass": 180.2
          }
        },
        {
          "title": "Clearing a .5",
          "body": "Rust data give Fe : O = 1 : 1.5. Multiply by 2: Fe₂O₃.",
          "params": {
            "mode": "data",
            "preset": "rust",
            "molarMass": 159.7
          }
        },
        {
          "title": "Molecular formula",
          "body": "P : O = 1 : 2.5 → P₂O₅ (141.9 g/mol). A molar mass of 283.9 g/mol doubles it: P₄O₁₀.",
          "params": {
            "mode": "data",
            "preset": "p4o10",
            "molarMass": 283.9
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    num(2, r`Find the percent oxygen in CO₂, to one decimal place.`, 72.7, { tolerance: 0.1, unit: "%" }, ["Percent of an element = (mass of that element in one mole ÷ molar mass) × 100.", "Oxygen contributes 2(16.00) = 32.00 g out of 44.01 g. Compute $\\frac{32.00}{44.01}\\times100$."], r`$\frac{32.00}{44.01}$.`),
    mc(2, r`A compound is 75% C and 25% H by mass. Its empirical formula is…`, ["CH₂", "CH₃", "CH₄", "C₂H₅"], 2, ["Assume 100 g, so you have 75 g C and 25 g H, then convert each to moles.", "Moles: $\\frac{75}{12.01}$ C and $\\frac{25}{1.008}$ H. Divide both by the smaller value to get the whole-number ratio."], r`$\frac{75}{12.01} = 6.24$, $\frac{25}{1.008} = 24.8$: ratio 1 : 4.`),
    num(3, r`A compound with empirical formula CH₂ has molar mass 84.16 g/mol. How many carbon atoms are in its molecular formula?`, 6, {}, ["The molecular formula is a whole-number multiple of the empirical formula.", "The molar mass of CH₂ is 12.01 + 2(1.008) = 14.03 g/mol. Divide 84.16 by 14.03 to find the multiple.", "Multiply the single carbon in CH₂ by that multiple."], r`$\frac{84.16}{14.03} = 6$: C₆H₁₂.`),
    mc(3, r`Which pair has the same empirical formula?`, ["C₂H₂ and C₆H₆", "CO and CO₂", "H₂O and H₂O₂", "CH₄ and C₂H₆"], 0, ["An empirical formula is the simplest whole-number ratio of atoms.", "Reduce each formula's subscripts by their greatest common factor. Which pair gives the same ratio?"], r`Both reduce to CH.`, "review"),
  ],
});
