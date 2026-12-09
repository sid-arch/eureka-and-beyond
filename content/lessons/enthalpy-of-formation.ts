import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "enthalpy-of-formation",
  title: "Enthalpy of formation",
  summary: "Write formation reactions from standard-state elements, and compute ΔH°rxn from tables of standard enthalpies of formation.",
  minutes: 35,
  objectives: [
    "Write the formation reaction of a compound (1 mol product from standard-state elements).",
    "Recognize that ΔH°f is zero for elements in their standard states.",
    "Use ΔH°rxn = ΣnΔH°f(products) − ΣnΔH°f(reactants).",
  ],
  concepts: [
    { slug: "thermochemistry", name: "Thermochemistry", description: "Heat changes in reactions and physical processes.", subject: "subj_chem" },
  ],
  formulas: ["heat-enthalpy"],
  blocks: [
    def("Formation reactions", r`$\Delta H^\circ_f$ forms exactly 1 mol of a compound from its elements in their standard states (25 °C, 1 bar ≈ 1 atm): for ammonia, $\frac12\text{N}_2(g) + \frac32\text{H}_2(g) \to \text{NH}_3(g)$, $\Delta H^\circ_f$ = −46.1 kJ/mol. Fractions are allowed in formation equations.`),
    example(r`Combustion of ethanol: C₂H₅OH(l) + 3O₂ → 2CO₂ + 3H₂O(l) ($\Delta H^\circ_f$: C₂H₅OH −277.7, CO₂ −393.5, H₂O(l) −285.8 kJ/mol)`, [
      [r`\textstyle\sum_{prod} = 2(-393.5) + 3(-285.8) = -1644.4`, "Products."],
      [r`\Delta H^\circ = -1644.4 - (-277.7)`, "O₂ is zero."],
      [r`\Delta H^\circ = -1366.7\ \text{kJ}`, ""],
    ]),
    callout("application", "Where this shows up", r`Every thermodynamic table in engineering and the energy content of biofuels are computed this way.`),
    activity("formation-enthalpy", {
      "title": "Products minus reactants on an energy diagram",
      "params": {
            "reaction": "ethanol"
      }
    }),
    activity("formation-enthalpy", {
      "title": "Walkthrough: the elements are the zero",
      "steps": [
            {
                  "title": "Ethanol combustion",
                  "body": "Products sum to −1644.4 kJ and reactants to −277.7 kJ (O₂ is 0): ΔH° = −1366.7 kJ.",
                  "params": {
                        "reaction": "ethanol"
                  }
            },
            {
                  "title": "Phase matters",
                  "body": "Make the water a gas (−241.8 instead of −285.8 kJ/mol) and less heat is released: −1234.7 kJ.",
                  "params": {
                        "reaction": "ethanol",
                        "waterGas": true
                  }
            },
            {
                  "title": "Double the equation",
                  "body": "Scaling by 2 doubles every term and doubles ΔH°.",
                  "params": {
                        "reaction": "nh3",
                        "factor": 2
                  }
            },
            {
                  "title": "Endothermic",
                  "body": "CaCO₃ → CaO + CO₂: products lie above reactants, so ΔH° = +178.3 kJ.",
                  "params": {
                        "reaction": "caco3"
                  }
            }
      ]
    }, "watch"),
  ],
  questions: [
    num(2, r`Find ΔH° for CaCO₃(s) → CaO(s) + CO₂(g) ($\Delta H^\circ_f$: CaCO₃ −1207, CaO −635, CO₂ −393.5 kJ/mol), to one decimal place.`, 178.5, { tolerance: 0.1, unit: "kJ" }, ["ΔH° = Σ $\\Delta H^\\circ_f$(products) − Σ $\\Delta H^\\circ_f$(reactants).", "Compute $[(-635) + (-393.5)] - (-1207)$."], r`$-635 - 393.5 + 1207$.`),
    mc(2, r`Which equation represents the standard formation of water?`, ["2H₂ + O₂ → 2H₂O(l)", "H₂(g) + ½O₂(g) → H₂O(l)", "H₂O(l) → H₂ + ½O₂", "2H + O → H₂O"], 1, ["A formation equation makes exactly 1 mol of product from elements in their standard states.", "Check each choice: is the product's coefficient 1, and are H₂ and O₂ written as the gaseous elements?"], r`One mole of product from standard-state elements.`),
    mc(2, r`$\Delta H^\circ_f$ of Br₂(l) is…`, ["0", "positive", "negative", "undefined"], 0, ["What is $\\Delta H^\\circ_f$ for any element in its standard state? What state is bromine in at 25 °C?", "Bromine is one of only two elements that are liquids at 25 °C."], r`Bromine is a liquid at standard conditions.`),
    mc(3, r`Why is $\Delta H^\circ_f$ of Br₂(g) not zero?`, ["it's an element", "gas is not bromine's standard state", "it's unstable", "it's a compound"], 1, ["Compare Br₂(g) with bromine's standard state at 25 °C. What extra step is needed to make the gas?", "$\\Delta H^\\circ_f$ is zero only for an element in its most stable form at 25 °C and 1 bar."], r`It includes vaporization.`, "review"),
  ],
});
