import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "enthalpy-calorimetry",
  title: "Enthalpy and calorimetry",
  summary: "Use enthalpy change ΔH with thermochemical equations, measure ΔH with a coffee-cup calorimeter, and combine reactions with Hess's law.",
  minutes: 40,
  objectives: [
    "Interpret ΔH and its sign in thermochemical equations.",
    "Calculate ΔH from calorimetry data: q(rxn) = −q(solution).",
    "Use Hess's law to add reactions and their ΔH values.",
  ],
  concepts: [
    { slug: "thermochemistry", name: "Thermochemistry", description: "Heat changes in reactions and physical processes.", subject: "subj_chem" },
  ],
  formulas: ["heat-enthalpy"],
  blocks: [
    def("Enthalpy", r`ΔH is the heat absorbed by a reaction at constant pressure; negative means exothermic. In $\text{CH}_4 + 2\text{O}_2 \to \text{CO}_2 + 2\text{H}_2\text{O}$, ΔH = −890 kJ: that much heat per mole of CH₄ as written. Doubling the equation doubles ΔH; reversing it flips the sign.`),
    def("Calorimetry", r`In a coffee-cup calorimeter, the reaction's heat goes into the solution: $q_{rxn} = -q_{soln} = -mc\Delta T$. Then $\Delta H = \frac{q_{rxn}}{n}$.`),
    example(r`50.0 mL of 1.00 M HCl and 50.0 mL of 1.00 M NaOH mix; the temperature rises 6.7 °C`, [
      [r`q_{soln} = 100.0(4.184)(6.7) \approx 2800\ \text{J}`, "About 100 g of solution."],
      [r`n = 0.0500\ \text{mol of water formed}`, ""],
      [r`\Delta H = \tfrac{-2.80\ \text{kJ}}{0.0500\ \text{mol}} \approx -56\ \text{kJ/mol}`, ""],
    ]),
    def("Hess's law", r`If a reaction is the sum of steps, its ΔH is the sum of their ΔH values, whatever the path.`),
    callout("application", "Where this shows up", r`Food calorie values come from bomb calorimetry; engineers compare fuels by kJ per gram; Hess's law gives ΔH for reactions too slow or dangerous to measure.`),
    activity("coffee-cup-calorimeter", {
      "title": "Measure ΔH of neutralization",
      "params": {
            "process": "neut",
            "volA": 50,
            "volB": 50
      }
    }),
    activity("coffee-cup-calorimeter", {
      "title": "Walkthrough: from ΔT to ΔH",
      "steps": [
            {
                  "title": "The lesson's experiment",
                  "body": "50.0 mL of 1.00 M HCl + 50.0 mL of 1.00 M NaOH: 100 g of solution warms by about 6.7 °C.",
                  "params": {
                        "process": "neut",
                        "volA": 50,
                        "volB": 50
                  }
            },
            {
                  "title": "q_rxn = −q_soln",
                  "body": "The solution gains about 2.79 kJ, so the reaction released 2.79 kJ while forming 0.0500 mol of water: ΔH ≈ −55.8 kJ/mol.",
                  "params": {
                        "process": "neut",
                        "volA": 50,
                        "volB": 50
                  }
            },
            {
                  "title": "Excess acid changes nothing",
                  "body": "With 100 mL of HCl but only 50 mL of NaOH, still only 0.0500 mol of water forms; the extra liquid just dilutes the heat, so ΔT is smaller but ΔH is the same.",
                  "params": {
                        "process": "neut",
                        "volA": 100,
                        "volB": 50
                  }
            }
      ]
    }, "watch"),
    activity("hess-cycle", {
      "title": "Hess's law: build C + ½O₂ → CO from two combustions",
      "params": {
            "target": "co"
      }
    }),
  ],
  questions: [
    num(2, r`2H₂ + O₂ → 2H₂O has ΔH = −572 kJ. Find ΔH for forming 1 mol of water.`, -286, { unit: "kJ" }, ["ΔH scales with the amount of reaction: changing the coefficients changes ΔH by the same factor.", "The given equation makes 2 mol of water. Divide the equation, and its ΔH, by 2."], r`Halve the equation.`),
    num(3, r`Dissolving 2.00 g of NH₄NO₃ (80.04 g/mol) in water drops the temperature of 100. g of solution by 1.53 °C. Find ΔH in kJ/mol, to one decimal place.`, 25.6, { tolerance: 0.1, unit: "kJ/mol" }, ["The solution's heat change is $q = mc\\Delta T$; the reaction's heat is the opposite sign.", "$q_{soln} = 100.(4.184)(-1.53)$ J, so $q_{rxn}$ is positive. Moles NH₄NO₃ = $\\frac{2.00}{80.04}$.", "Divide $q_{rxn}$, in kJ, by the moles to get ΔH in kJ/mol."], r`$q_{soln} = 100(4.184)(-1.53) = -640$ J, so $q_{rxn} = +640$ J; $n = \frac{2.00}{80.04} = 0.0250$ mol; $\Delta H = \frac{0.640}{0.0250} \approx +25.6$ kJ/mol (endothermic).`),
    mc(2, r`If A → B has ΔH = +40 kJ, then B → A has ΔH =`, ["+40 kJ", "−40 kJ", "0", "+80 kJ"], 1, ["Reversing a reaction reverses the direction of heat flow.", "If A → B absorbs 40 kJ, what happens to the size and sign of ΔH when B → A?"], r`Reversing flips the sign.`),
    mc(3, r`A calorimeter's temperature rises. The reaction is…`, ["endothermic", "exothermic", "neither", "impossible to tell"], 1, ["In a calorimeter the surrounding solution's temperature tracks heat gained or lost by the reaction.", "If the solution got warmer, did the reaction give heat to it or take heat from it?"], r`It released heat into the solution.`, "review"),
  ],
});
