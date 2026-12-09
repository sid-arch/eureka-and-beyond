import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "classifying-matter",
  title: "Classifying matter",
  summary: "Sort matter into elements, compounds and mixtures, tell homogeneous from heterogeneous mixtures, and choose separation methods.",
  minutes: 25,
  objectives: [
    "Distinguish elements, compounds and mixtures.",
    "Tell homogeneous mixtures (solutions) from heterogeneous ones.",
    "Choose a method to separate a mixture: filtration, distillation, evaporation or chromatography.",
  ],
  concepts: [
    { slug: "matter", name: "Matter", description: "Anything with mass and volume, classified as pure substances or mixtures.", subject: "subj_chem" },
  ],
  blocks: [
    def("Pure substances", r`An element contains only one kind of atom (iron, oxygen gas). A compound has two or more elements chemically combined in a fixed ratio (water is always 2 H : 1 O by atoms) and can only be separated by chemical reactions.`),
    def("Mixtures", r`A mixture is a physical combination in any proportion. Homogeneous mixtures (solutions such as salt water, air or brass) look uniform throughout. Heterogeneous mixtures (salad, sand in water) have visibly different parts.`),
    def("Separating mixtures", r`Filtration removes undissolved solids; evaporation recovers a dissolved solid; distillation separates liquids by boiling point; chromatography separates by how strongly components stick to a surface.`),
    example(r`A mixture contains 20 g of salt dissolved in 80 g of water`, [
      [r`\text{mass percent salt} = \tfrac{20}{20 + 80}\times100\% = 20\%`, "A homogeneous mixture; evaporation recovers the salt."],
    ]),
    callout("application", "Where this shows up", r`Water treatment plants filter, settle and disinfect; oil refineries use fractional distillation; forensic labs use chromatography to identify inks and drugs.`),
    activity("matter-particles", {
      "title": "Zoom into nine samples: element, compound or mixture?",
      "params": {
        "sample": "water"
      }
    }),
    activity("matter-particles", {
      "title": "Walkthrough: what the particles tell you",
      "steps": [
        {
          "title": "One kind of atom",
          "body": "Helium: every particle is the same single atom, so it is an element.",
          "params": {
            "sample": "helium"
          }
        },
        {
          "title": "Molecules can still be an element",
          "body": "Oxygen gas is made of O₂ molecules, but there is only one kind of atom: still an element.",
          "params": {
            "sample": "oxygen"
          }
        },
        {
          "title": "Compound or mixture?",
          "body": "Iron(II) sulfide has iron and sulfur bonded in a fixed 1 : 1 ratio, a compound. Compare iron filings mixed with sulfur: separate grains, a heterogeneous mixture a magnet can sort.",
          "params": {
            "sample": "iron-sulfide"
          }
        },
        {
          "title": "Solutions look uniform",
          "body": "In salt water the ions spread evenly among the water molecules: a homogeneous mixture, separated by evaporation or distillation, not filtration.",
          "params": {
            "sample": "salt-water"
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    mc(1, r`Which is a compound?`, ["oxygen gas", "salt water", "carbon dioxide", "brass"], 2, ["A compound is two or more different elements chemically bonded in a fixed ratio.", "For each option, ask: is it one element, a mixture you could separate physically, or a single substance made of several elements?"], r`CO₂ has two elements chemically combined.`),
    mc(2, r`Air is best classified as…`, ["an element", "a compound", "a homogeneous mixture", "a heterogeneous mixture"], 2, ["Air is nitrogen, oxygen, argon and other gases. Are they chemically bonded, or just mixed in varying amounts?", "If it's a mixture, decide whether its composition looks the same throughout or has visibly different parts."], r`Uniform, with variable composition.`),
    num(2, r`15 g of sugar dissolves in 135 g of water. Find the mass percent of sugar.`, 10, { unit: "%" }, ["Mass percent = (mass of solute ÷ total mass of solution) × 100.", "The solution's total mass is the sugar plus the water: 15 g + 135 g. Divide the sugar's mass by that total."], r`$\frac{15}{150}\times100$.`),
    mc(3, r`To separate ethanol (bp 78 °C) from water, the best method is…`, ["filtration", "distillation", "a magnet", "decanting"], 1, ["Ethanol and water are both liquids that mix completely, so which property differs between them?", "Ethanol boils at 78 °C and water at 100 °C. Which method separates liquids by heating and collecting the vapor?"], r`Different boiling points.`, "review"),
  ],
});
