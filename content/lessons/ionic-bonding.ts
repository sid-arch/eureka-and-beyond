import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "ionic-bonding",
  title: "Ionic bonding and ionic compounds",
  summary: "Explain ionic bonding as electron transfer, predict ion charges, write formulas by balancing charges, and relate structure to properties.",
  minutes: 30,
  objectives: [
    "Predict common ion charges from group number.",
    "Write formulas of ionic compounds by balancing total charge.",
    "Explain the properties of ionic compounds from their crystal lattice.",
  ],
  concepts: [
    { slug: "chemical-bonding", name: "Chemical bonding", description: "Ionic, covalent and metallic bonds and the shapes and polarity of molecules.", subject: "subj_chem" },
  ],
  blocks: [
    def("Electron transfer", r`Metals lose electrons to reach a noble-gas configuration (Na → Na⁺); nonmetals gain them (Cl → Cl⁻). The oppositely charged ions attract strongly, forming a lattice. Common charges: Group 1 +1, Group 2 +2, Al +3, N −3, O −2, halogens −1.`),
    def("Formulas", r`The formula unit has zero net charge. Use the lowest whole-number ratio: crossing the charge magnitudes often works, then reduce.`),
    example(r`Aluminum oxide and calcium nitride`, [
      [r`\text{Al}^{3+},\ \text{O}^{2-} \Rightarrow \text{Al}_2\text{O}_3`, "2(+3) + 3(−2) = 0."],
      [r`\text{Ca}^{2+},\ \text{N}^{3-} \Rightarrow \text{Ca}_3\text{N}_2`, "3(+2) + 2(−3) = 0."],
    ]),
    def("Properties", r`Ionic solids are hard, brittle and have high melting points (NaCl melts at 801 °C). They conduct electricity when melted or dissolved, when ions are free to move, but not as solids.`),
    callout("application", "Where this shows up", r`Table salt, the calcium phosphate in bones, and electrolytes in sports drinks and batteries.`),
    activity("ionic-formula-builder", {
      "title": "Add ions until the charges cancel",
      "params": {
        "cation": "Al",
        "anion": "O",
        "nCation": 1,
        "nAnion": 1
      }
    }),
    activity("ionic-formula-builder", {
      "title": "Walkthrough: balancing charge",
      "steps": [
        {
          "title": "Sodium chloride",
          "body": "Na (group 1) gives +1 and Cl (group 17) −1: one of each cancels, NaCl.",
          "params": {
            "cation": "Na",
            "anion": "Cl",
            "nCation": 1,
            "nAnion": 1
          }
        },
        {
          "title": "Aluminum oxide",
          "body": "Al³⁺ and O²⁻: 2 × (+3) = +6 matches 3 × (−2) = −6, so Al₂O₃.",
          "params": {
            "cation": "Al",
            "anion": "O",
            "nCation": 2,
            "nAnion": 3
          }
        },
        {
          "title": "Calcium nitride",
          "body": "Ca²⁺ and N³⁻: 3 × (+2) = 2 × (−3), so Ca₃N₂.",
          "params": {
            "cation": "Ca",
            "anion": "N",
            "nCation": 3,
            "nAnion": 2
          }
        },
        {
          "title": "Lowest ratio",
          "body": "Two Mg²⁺ and two O²⁻ also cancel, but the formula uses the lowest ratio: MgO.",
          "params": {
            "cation": "Mg",
            "anion": "O",
            "nCation": 2,
            "nAnion": 2
          }
        }
      ]
    }, "watch"),
  ],
  questions: [
    mc(2, r`What is the formula of magnesium chloride?`, ["MgCl", "MgCl₂", "Mg₂Cl", "Mg₂Cl₃"], 1, ["Magnesium forms Mg²⁺ and chlorine forms Cl⁻. The total charge must be zero.", "How many Cl⁻ ions, each −1, balance one +2 ion?"], r`Mg²⁺ needs two Cl⁻.`),
    num(2, r`How many ions are in one formula unit of Al₂O₃?`, 5, {}, ["The subscripts tell you how many of each ion are in one formula unit.", "Al₂O₃ has 2 aluminum ions and 3 oxide ions. Add them."], r`2 Al³⁺ + 3 O²⁻.`),
    mc(2, r`Solid NaCl doesn't conduct electricity because…`, ["it has no ions", "its ions are locked in place", "it's a metal", "chlorine is a gas"], 1, ["Electric current needs charged particles that can move.", "Solid NaCl does contain ions. What is different about them in the solid compared with molten or dissolved salt?"], r`Ions must be free to move.`),
    mc(3, r`Which pair forms an ionic compound?`, ["C and O", "K and Br", "N and H", "S and O"], 1, ["Ionic compounds usually form between a metal and a nonmetal; two nonmetals share electrons instead.", "Classify each element as metal or nonmetal. Which pair contains a metal?"], r`A metal and a nonmetal.`, "review"),
  ],
});
