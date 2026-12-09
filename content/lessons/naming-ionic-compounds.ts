import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "naming-ionic-compounds",
  title: "Naming ionic compounds",
  summary: "Name and write formulas for binary ionic compounds, transition-metal compounds with Roman numerals, and compounds with polyatomic ions.",
  minutes: 30,
  objectives: [
    "Name binary ionic compounds: metal name + nonmetal root + -ide.",
    "Use Roman numerals for metals with more than one possible charge.",
    "Recognize common polyatomic ions and use parentheses in formulas.",
  ],
  concepts: [
    { slug: "nomenclature", name: "Chemical nomenclature", description: "Systematic names and formulas for compounds.", subject: "subj_chem" },
  ],
  blocks: [
    def("Binary ionic", r`Name the cation (the metal), then the anion with -ide: NaCl is sodium chloride, CaO calcium oxide, Al₂S₃ aluminum sulfide.`),
    def("Variable charges", r`Transition metals often have several charges; a Roman numeral gives it: FeCl₃ is iron(III) chloride (Fe³⁺), FeCl₂ is iron(II) chloride, Cu₂O is copper(I) oxide. Find the charge by balancing the anions.`),
    def("Polyatomic ions", r`Memorize the common ones: NH₄⁺ ammonium, OH⁻ hydroxide, NO₃⁻ nitrate, SO₄²⁻ sulfate, CO₃²⁻ carbonate, PO₄³⁻ phosphate. Use parentheses when you need more than one: Ca₃(PO₄)₂.`),
    example(r`Write formulas for calcium phosphate and copper(II) sulfate`, [
      [r`\text{Ca}^{2+},\ \text{PO}_4^{3-} \Rightarrow \text{Ca}_3(\text{PO}_4)_2`, "3(+2) + 2(−3) = 0."],
      [r`\text{Cu}^{2+},\ \text{SO}_4^{2-} \Rightarrow \text{CuSO}_4`, ""],
    ]),
    callout("application", "Where this shows up", r`Ingredient labels (sodium bicarbonate, calcium carbonate), fertilizers (ammonium nitrate) and the iron(II) sulfate in iron supplements.`),
    activity("ionic-formula-builder", {
      "title": "Build and name ionic compounds, including polyatomic ions",
      "params": {
        "cation": "Fe3",
        "anion": "Cl",
        "nCation": 1,
        "nAnion": 1
      }
    }),
    activity("ionic-formula-builder", {
      "title": "Walkthrough: Roman numerals and parentheses",
      "steps": [
        {
          "title": "Iron(III) chloride",
          "body": "Fe³⁺ needs three Cl⁻: FeCl₃. The Roman numeral says which iron ion it is.",
          "params": {
            "cation": "Fe3",
            "anion": "Cl",
            "nCation": 1,
            "nAnion": 3
          }
        },
        {
          "title": "Iron(II) chloride",
          "body": "Fe²⁺ needs only two: FeCl₂, iron(II) chloride.",
          "params": {
            "cation": "Fe2",
            "anion": "Cl",
            "nCation": 1,
            "nAnion": 2
          }
        },
        {
          "title": "Calcium phosphate",
          "body": "3 Ca²⁺ (+6) balance 2 PO₄³⁻ (−6). More than one polyatomic ion needs parentheses: Ca₃(PO₄)₂.",
          "params": {
            "cation": "Ca",
            "anion": "PO4",
            "nCation": 3,
            "nAnion": 2
          }
        },
        {
          "title": "Ammonium sulfate",
          "body": "The cation can be polyatomic too: (NH₄)₂SO₄.",
          "params": {
            "cation": "NH4",
            "anion": "SO4",
            "nCation": 2,
            "nAnion": 1
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    mc(1, r`Name K₂O.`, ["potassium oxide", "dipotassium oxide", "potassium(II) oxide", "potassium oxygen"], 0, ["Ionic compounds are named metal first, then the nonmetal with an -ide ending.", "Potassium is in group 1 and has only one possible charge. Do ionic names use prefixes like di-, or a Roman numeral here?"], r`Group 1 has only one charge.`),
    mc(2, r`Name Fe₂O₃.`, ["iron(II) oxide", "iron(III) oxide", "diiron trioxide", "iron oxide(III)"], 1, ["Iron can have more than one charge, so the name needs a Roman numeral showing its charge.", "Three oxide ions give 3(−2) = −6. Split that charge over the two Fe ions to find each one's charge."], r`3(−2) = −6 shared by 2 Fe: +3 each.`),
    mc(2, r`What is the formula of ammonium sulfate?`, ["NH₄SO₄", "(NH₄)₂SO₄", "NH₄(SO₄)₂", "(NH₄)₃SO₄"], 1, ["Ammonium is NH₄⁺ and sulfate is SO₄²⁻. The total charge must be zero.", "How many NH₄⁺ ions balance one SO₄²⁻? Use parentheses when a polyatomic ion appears more than once."], r`Two +1 ions balance one −2 ion.`),
    mc(3, r`Which needs a Roman numeral in its name?`, ["NaCl", "MgO", "CuCl₂", "Al₂O₃"], 2, ["A Roman numeral is needed only for metals that can form more than one charge, mostly transition metals.", "Na, Mg and Al each have a single charge. Which compound contains a transition metal?"], r`Copper can be +1 or +2.`, "review"),
  ],
});
