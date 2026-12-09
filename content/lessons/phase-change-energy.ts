import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "phase-change-energy",
  title: "Energy of phase changes",
  summary: "Use molar enthalpies of fusion and vaporization, read heating curves, and compute the total energy to take a substance through several phases.",
  minutes: 35,
  objectives: [
    "Use ΔHfus and ΔHvap per mole.",
    "Interpret flat (phase change) and sloped (warming) regions of a heating curve.",
    "Add up the energy for multi-step heating, and relate ΔHvap to IMF strength.",
  ],
  concepts: [
    { slug: "thermochemistry", name: "Thermochemistry", description: "Heat changes in reactions and physical processes.", subject: "subj_chem" },
  ],
  formulas: ["heat-enthalpy"],
  blocks: [
    def("Molar enthalpies", r`For water, $\Delta H_{fus} = 6.01$ kJ/mol and $\Delta H_{vap} = 40.7$ kJ/mol. Vaporizing takes far more energy than melting because it separates molecules completely, overcoming all their intermolecular forces.`),
    example(r`Heat 18.0 g (1.00 mol) of ice at −10 °C into steam at 110 °C`, [
      [r`\text{ice: } 18.0(2.09)(10) = 0.38\ \text{kJ}`, ""],
      [r`6.01\ \text{kJ}`, "Melting."],
      [r`18.0(4.184)(100) = 7.53\ \text{kJ}`, "Warming the water to 100 °C."],
      [r`40.7\ \text{kJ}`, "Boiling."],
      [r`18.0(2.01)(10) = 0.36\ \text{kJ}`, "Warming the steam."],
      [r`q_{total} \approx 55.0\ \text{kJ}`, "Boiling is three-quarters of it."],
    ]),
    callout("application", "Where this shows up", r`Sweating cools you by evaporation; steam burns are worse than boiling-water burns; refrigerators move heat by evaporating and condensing a refrigerant.`),
    activity("molar-heating-curve", {
      "title": "Heat ice into steam",
      "params": {
            "mass": 18,
            "startTemp": -10,
            "endTemp": 110
      }
    }),
    activity("molar-heating-curve", {
      "title": "Walkthrough: the flat parts cost the most",
      "steps": [
            {
                  "title": "Warming the ice",
                  "body": "18.0 g of ice from −10 °C to 0 °C takes only 0.38 kJ: the line slopes up.",
                  "params": {
                        "mass": 18,
                        "startTemp": -10,
                        "endTemp": 110,
                        "heat": 0.38
                  }
            },
            {
                  "title": "Melting",
                  "body": "At 0 °C the temperature stops rising while 6.01 kJ per mole breaks the ice lattice.",
                  "params": {
                        "mass": 18,
                        "startTemp": -10,
                        "endTemp": 110,
                        "heat": 3.4
                  }
            },
            {
                  "title": "Boiling",
                  "body": "At 100 °C, 40.7 kJ per mole separates the molecules completely. Boiling takes about three-quarters of the 55 kJ total.",
                  "params": {
                        "mass": 18,
                        "startTemp": -10,
                        "endTemp": 110,
                        "heat": 30
                  }
            },
            {
                  "title": "All steam",
                  "body": "The last 10 °C of steam needs only 0.36 kJ.",
                  "params": {
                        "mass": 18,
                        "startTemp": -10,
                        "endTemp": 110,
                        "heat": 54.9
                  }
            }
      ]
    }, "watch"),
  ],
  questions: [
    num(2, r`How much energy melts 36.0 g of ice at 0 °C, in kJ?`, 12.01, { tolerance: 0.02, unit: "kJ" }, ["Convert grams to moles (18.02 g/mol), then multiply by $\\Delta H_{fus} = 6.01$ kJ/mol.", "Compute $\\frac{36.0}{18.02} \\times 6.01$."], r`2.00 mol × 6.01 ≈ 12.0.`),
    num(2, r`How much energy vaporizes 9.0 g of water at 100 °C, in kJ, to one decimal place?`, 20.3, { tolerance: 0.1, unit: "kJ" }, ["Convert grams to moles, then multiply by $\\Delta H_{vap} = 40.7$ kJ/mol.", "Compute $\\frac{9.0}{18.02} \\times 40.7$ and round to one decimal place."], r`0.499 mol × 40.7 ≈ 20.3.`),
    mc(2, r`On a heating curve, a flat segment means…`, ["no heat is added", "a phase change is happening", "the substance is cooling", "the temperature is rising fast"], 1, ["During a flat segment the temperature isn't changing. Where is the added energy going?", "Added energy can speed particles up (raising temperature) or pull them apart against their attractions."], r`Energy goes into separating particles.`),
    mc(3, r`Which has the highest $\Delta H_{vap}$?`, ["CH₄", "H₂O", "Ne", "N₂"], 1, ["Vaporizing means overcoming intermolecular forces. Which substance has the strongest?", "Rank IMFs: London dispersion < dipole–dipole < hydrogen bonding. Find the strongest IMF in each choice."], r`Hydrogen bonding.`, "review"),
  ],
});
