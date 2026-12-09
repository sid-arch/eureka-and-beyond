import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "colligative-properties",
  title: "Colligative properties",
  summary: "Use molality and the van 't Hoff factor to compute freezing-point depression, boiling-point elevation and osmotic pressure.",
  minutes: 35,
  objectives: [
    "Calculate molality, m = mol solute / kg solvent.",
    "Use the van 't Hoff factor i for ionic solutes.",
    "Compute ΔTf = iKf·m, ΔTb = iKb·m and Π = iMRT.",
  ],
  concepts: [
    { slug: "solutions", name: "Solutions", description: "Homogeneous mixtures, their concentrations and properties.", subject: "subj_chem" },
  ],
  formulas: ["colligative"],
  blocks: [
    def("Counting particles", r`Colligative properties depend only on how many solute particles there are, not what they are. Molality $m = \frac{\text{mol solute}}{\text{kg solvent}}$ doesn't change with temperature. The van 't Hoff factor $i$ counts particles per formula unit: 1 for sugar, about 2 for NaCl, about 3 for CaCl₂.`),
    def("The effects", r`Freezing point drops: $\Delta T_f = iK_fm$ (water $K_f = 1.86$ °C/m). Boiling point rises: $\Delta T_b = iK_bm$ ($K_b = 0.512$ °C/m). Osmotic pressure: $\Pi = iMRT$.`),
    example(r`58.44 g of NaCl dissolved in 500. g of water`, [
      [r`m = \tfrac{1.00\ \text{mol}}{0.500\ \text{kg}} = 2.00\ m`, ""],
      [r`\Delta T_f = 2(1.86)(2.00) = 7.44\ °\text{C}`, ""],
      [r`T_f = -7.44\ °\text{C}`, ""],
    ]),
    example(r`Osmotic pressure of 0.15 M NaCl at body temperature (310 K)`, [
      [r`\Pi = 2(0.15)(0.08206)(310) \approx 7.6\ \text{atm}`, "Why IV fluids must match blood's concentration."],
    ]),
    callout("application", "Where this shows up", r`Road salt, antifreeze, salting pasta water (a small effect, actually), and the swelling or shrinking of cells in the wrong solution.`),
    activity("colligative", {
      "title": "Lower the freezing point, raise the boiling point",
      "params": {
            "solute": "NaCl",
            "grams": 29.2,
            "water": 500
      }
    }),
    activity("colligative", {
      "title": "Walkthrough: it's the number of particles",
      "steps": [
            {
                  "title": "Sugar, i = 1",
                  "body": "0.50 mol of sugar per kg of water (171 g in 1 kg) lowers the freezing point by 1.86 × 0.50 = 0.93 °C.",
                  "params": {
                        "solute": "sugar",
                        "grams": 42.8,
                        "water": 250
                  }
            },
            {
                  "title": "NaCl, i = 2",
                  "body": "The same 0.50 m of NaCl makes twice as many particles: ΔTf = 2 × 1.86 × 0.50 = 1.86 °C.",
                  "params": {
                        "solute": "NaCl",
                        "grams": 7.3,
                        "water": 250
                  }
            },
            {
                  "title": "CaCl₂, i = 3",
                  "body": "Three particles per formula unit triple the effect: ΔTf = 2.79 °C at 0.50 m. That's why CaCl₂ is a strong road salt.",
                  "params": {
                        "solute": "CaCl2",
                        "grams": 13.9,
                        "water": 250
                  }
            },
            {
                  "title": "Lesson example",
                  "body": "58.44 g of NaCl in 500 g of water is 2.00 m: ΔTf = 2(1.86)(2.00) = 7.44 °C, and the boiling point rises by 2.05 °C.",
                  "params": {
                        "solute": "NaCl",
                        "grams": 58.44,
                        "water": 500
                  }
            }
      ]
    }, "watch"),
  ],
  questions: [
    num(2, r`Find the freezing point of 1.00 m NaCl in water.`, -3.72, { tolerance: 0.01, unit: "°C" }, ["Use $\\Delta T_f = iK_fm$ with $K_f$ = 1.86 °C/m for water.", "NaCl splits into Na⁺ and Cl⁻, so i = 2. Compute $2(1.86)(1.00)$ and subtract it from 0 °C."], r`$2(1.86)(1.00)$.`),
    num(2, r`Find the boiling point of 0.50 m glucose in water, to two decimal places.`, 100.26, { tolerance: 0.01, unit: "°C" }, ["Use $\\Delta T_b = iK_bm$ with $K_b$ = 0.512 °C/m for water.", "Glucose doesn't ionize, so i = 1. Compute $0.512(0.50)$ and add it to 100 °C."], r`$0.512(0.50) = 0.256$.`),
    mc(2, r`Which lowers water's freezing point most, at the same molality?`, ["glucose", "NaCl", "CaCl₂", "ethanol"], 2, ["Freezing-point depression is $\\Delta T_f = iK_fm$, so at equal molality the larger van 't Hoff factor i wins.", "Glucose and ethanol stay as molecules (i = 1). Count the ions each salt releases when it dissolves."], r`i ≈ 3.`),
    mc(3, r`Molality is preferred over molarity here because…`, ["it's easier to say", "it doesn't change with temperature", "it uses liters", "it counts ions"], 1, ["Molarity uses liters of solution, while molality uses kilograms of solvent.", "Freezing and boiling point experiments change the temperature. Which of volume or mass changes when a liquid is heated?"], r`Mass doesn't expand with heat.`, "review"),
  ],
});
