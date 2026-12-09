import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "composition-mixtures",
  title: "Composition of mixtures",
  summary: "Use elemental analysis to find the composition and purity of mixtures, solving with mass percent and mole relationships.",
  minutes: 35,
  objectives: [
    "Distinguish pure substances (fixed composition) from mixtures (variable).",
    "Find percent purity from a measured product.",
    "Solve for the composition of a two-component mixture from elemental analysis.",
  ],
  concepts: [
    { slug: "the-mole", name: "The mole", description: "6.022 × 10²³ particles; the chemist's counting unit.", subject: "subj_chem" },
  ],
  formulas: ["molar-mass-moles"],
  blocks: [
    def("Pure vs mixture", r`A pure compound always has the same mass percent of each element (law of definite proportions). A mixture's composition varies, so measuring one element's mass tells you the proportions.`),
    example(r`Heating a 2.00 g sample of impure limestone releases 0.86 g of CO₂ (CaCO₃ → CaO + CO₂). Find the percent CaCO₃`, [
      [r`m_{\text{CaCO}_3} = 0.86\ \text{g CO}_2\times\tfrac{100.09}{44.01} = 1.96\ \text{g}`, "1 : 1 mole ratio."],
      [r`\tfrac{1.96}{2.00}\times100\% \approx 98\%`, ""],
    ]),
    example(r`A 10.00 g mixture of NaCl and KCl contains 5.50 g of chlorine. Find the mass of NaCl`, [
      [r`x\tfrac{35.45}{58.44} + (10.00 - x)\tfrac{35.45}{74.55} = 5.50`, "x = grams of NaCl."],
      [r`x \approx 5.68\ \text{g NaCl}`, ""],
    ]),
    callout("application", "Where this shows up", r`Assaying ores, checking drug purity, and food labs measuring protein from nitrogen content.`),
    activity("mixture-composition", {
      "title": "Find what's in a mixture from one measurement",
      "params": {
        "mixture": "nacl-kcl",
        "sampleMass": 10,
        "percentA": 56.8
      }
    }),
    activity("mixture-composition", {
      "title": "Walkthrough: reading the mixing line backward",
      "steps": [
        {
          "title": "Pure compounds are fixed",
          "body": "Pure NaCl is always 60.66% Cl and pure KCl 47.55% Cl; every mixture lies on the line between them.",
          "params": {
            "mixture": "nacl-kcl",
            "sampleMass": 10,
            "percentA": 100
          }
        },
        {
          "title": "The lesson's mixture",
          "body": "10.00 g containing 5.50 g Cl is 55.0% Cl, which sits at 56.8% NaCl: 5.68 g of NaCl.",
          "params": {
            "mixture": "nacl-kcl",
            "sampleMass": 10,
            "percentA": 56.8
          }
        },
        {
          "title": "Purity of limestone",
          "body": "A 2.00 g sample losing 0.86 g of CO₂ lost 43% of its mass; pure CaCO₃ would lose 43.97%, so it is about 98% CaCO₃.",
          "params": {
            "mixture": "limestone",
            "sampleMass": 2,
            "percentA": 97.8
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    num(2, r`A 5.00 g sample of impure NaCl gives 11.48 g of AgCl (143.32 g/mol). Find the percent NaCl, to the nearest percent.`, 94, { tolerance: 1, unit: "%" }, ["All the Cl in the AgCl came from NaCl, one Cl per formula unit.", "Moles AgCl = moles NaCl; convert to grams of NaCl and divide by 5.00 g."], r`$\frac{11.48}{143.32} = 0.0801$ mol; ×58.44 = 4.68 g; 93.6%.`),
    mc(2, r`Which always has the same composition by mass?`, ["air", "brass", "water", "seawater"], 2, ["Mixtures can vary in composition; pure compounds can't.", "Look for the choice that is a single substance with a fixed chemical formula."], r`A pure compound.`),
    num(3, r`A mixture of CaCO₃ and inert sand (5.00 g) loses 1.10 g as CO₂ when heated. Find the mass of CaCO₃, to two decimal places.`, 2.5, { tolerance: 0.01, unit: "g" }, ["Only the CaCO₃ releases CO₂: CaCO₃ → CaO + CO₂, 1 : 1.", "Moles CO₂ lost = moles CaCO₃ present."], r`$1.10\times\frac{100.09}{44.01} = 2.50$.`),
    mc(3, r`Elemental analysis of a mixture can find its composition because…`, ["each component has a fixed element percent", "mixtures are compounds", "mass isn't conserved", "elements change"], 0, ["Think about what is fixed for each pure component, even when the mixture's proportions vary.", "If you measure the mixture's overall percent of one element, what must you know about each component to solve for the amounts?"], r`The components' fixed compositions set up equations.`, "review"),
  ],
});
