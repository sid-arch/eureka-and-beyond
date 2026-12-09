import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "hess-law-formation",
  title: "Hess's law and enthalpies of formation",
  summary: "Combine thermochemical equations with Hess's law, and compute reaction enthalpies from standard enthalpies of formation.",
  minutes: 40,
  objectives: [
    "Manipulate thermochemical equations: reverse (flip sign) and scale (multiply ΔH).",
    "Add steps to reach a target reaction (Hess's law).",
    "Use ΔH°rxn = ΣnΔH°f(products) − ΣnΔH°f(reactants).",
  ],
  concepts: [
    { slug: "thermochemistry", name: "Thermochemistry", description: "Heat changes in reactions and physical processes.", subject: "subj_chem" },
  ],
  formulas: ["heat-enthalpy"],
  blocks: [
    def("Hess's law", r`Enthalpy is a state function, so ΔH depends only on the start and end, not the path. Reverse a reaction: flip the sign of ΔH. Multiply a reaction: multiply ΔH.`),
    example(r`Find ΔH for C(s) + ½O₂ → CO(g)`, [
      [r`\text{C} + \text{O}_2 \to \text{CO}_2\quad \Delta H = -393.5`, ""],
      [r`\text{CO}_2 \to \text{CO} + \tfrac12\text{O}_2\quad \Delta H = +283.0`, "The CO combustion, reversed."],
      [r`\Delta H = -393.5 + 283.0 = -110.5\ \text{kJ}`, ""],
    ]),
    def("Formation enthalpies", r`$\Delta H^\circ_f$ is the enthalpy change to form 1 mol of a compound from its elements in standard states. It's zero for elements in standard state (O₂, C graphite). Then $\Delta H^\circ_{rxn} = \sum n\Delta H^\circ_f(\text{products}) - \sum n\Delta H^\circ_f(\text{reactants})$.`),
    example(r`CH₄ + 2O₂ → CO₂ + 2H₂O(l), with $\Delta H^\circ_f$: CH₄ −74.8, CO₂ −393.5, H₂O(l) −285.8 kJ/mol`, [
      [r`\textstyle\sum_{prod} = -393.5 + 2(-285.8) = -965.1`, "Products."],
      [r`\Delta H^\circ = -965.1 - (-74.8)`, "O₂ is zero."],
      [r`\Delta H^\circ = -890.3\ \text{kJ}`, ""],
    ]),
    callout("application", "Where this shows up", r`Fuel energy ratings and rocket propellant design are computed from formation-enthalpy tables; food calories are combustion enthalpies too, measured by burning food in a calorimeter.`),
    activity("hess-cycle", {
      "title": "Assemble a target reaction from steps",
      "params": {
            "target": "c2h2"
      }
    }),
    activity("hess-cycle", {
      "title": "Walkthrough: reverse, scale, add",
      "steps": [
            {
                  "title": "Two steps, one target",
                  "body": "Target C + ½O₂ → CO. Step A (burn C) is already pointing the right way.",
                  "params": {
                        "target": "co",
                        "s1": 1,
                        "s2": 0
                  }
            },
            {
                  "title": "Reverse step B",
                  "body": "Reversing CO + ½O₂ → CO₂ flips its sign to +283.0 kJ. CO₂ and ½O₂ cancel, and the path lands on −110.5 kJ.",
                  "params": {
                        "target": "co",
                        "s1": 1,
                        "s2": -1
                  }
            },
            {
                  "title": "Scale a step",
                  "body": "For S + 3/2 O₂ → SO₃, reverse step B and take half of it: +197.8 becomes −98.9 kJ, giving −395.7 kJ in all.",
                  "params": {
                        "target": "so3",
                        "s1": 1,
                        "s2": -0.5
                  }
            },
            {
                  "title": "Three steps",
                  "body": "C₂H₂ from its elements: reverse the acetylene combustion, double the carbon step, keep the hydrogen step: +226.8 kJ.",
                  "params": {
                        "target": "c2h2",
                        "s1": -1,
                        "s2": 2,
                        "s3": 1
                  }
            }
      ]
    }, "watch"),
    activity("formation-enthalpy", {
      "title": "ΔH°rxn from formation enthalpies: methane",
      "params": {
            "reaction": "ch4"
      }
    }),
  ],
  questions: [
    num(2, r`Find ΔH° for 2CO + O₂ → 2CO₂ using $\Delta H^\circ_f$(CO) = −110.5 and $\Delta H^\circ_f$(CO₂) = −393.5 kJ/mol.`, -566, { unit: "kJ" }, ["$\\Delta H^\\circ = \\sum \\Delta H^\\circ_f(\\text{products}) - \\sum \\Delta H^\\circ_f(\\text{reactants})$, and O₂ is 0.", "Substitute with coefficients: $2(-393.5) - [2(-110.5) + 0]$."], r`$2(-393.5) - 2(-110.5)$.`),
    num(3, r`Find ΔH° for C₂H₄ + H₂ → C₂H₆ ($\Delta H^\circ_f$: C₂H₄ +52.3, C₂H₆ −84.7 kJ/mol).`, -137, { unit: "kJ" }, ["$\\Delta H^\\circ = \\sum \\Delta H^\\circ_f(\\text{products}) - \\sum \\Delta H^\\circ_f(\\text{reactants})$; H₂ is an element, so its value is 0.", "Substitute: $(-84.7) - (52.3 + 0)$."], r`$-84.7 - 52.3$.`),
    mc(2, r`$\Delta H^\circ_f$ of O₂(g) is…`, ["−249 kJ/mol", "0", "+498 kJ/mol", "undefined"], 1, ["$\\Delta H^\\circ_f$ is the enthalpy change to form a substance from its elements in their standard states.", "O₂ gas is how oxygen naturally exists at standard conditions. How much enthalpy change does forming O₂ from O₂ involve?"], r`An element in its standard state.`),
    mc(3, r`Hess's law works because enthalpy is…`, ["always negative", "a state function", "path-dependent", "measured in joules"], 1, ["Hess's law lets you add any set of steps that start and end at the same place.", "What kind of quantity depends only on the initial and final states, not on the route taken?"], r`Only start and end states matter.`, "review"),
  ],
});
