import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "acids-bases-definitions",
  title: "Properties and definitions of acids and bases",
  summary: "Describe acid and base properties, apply the Arrhenius and Brønsted–Lowry definitions, identify conjugate pairs, and distinguish strong from weak.",
  minutes: 30,
  objectives: [
    "Describe properties of acids and bases.",
    "Apply Arrhenius (H⁺/OH⁻) and Brønsted–Lowry (proton donor/acceptor) definitions.",
    "Identify conjugate acid–base pairs and strong versus weak acids.",
  ],
  concepts: [
    { slug: "acids-bases", name: "Acids and bases", description: "Proton donors and acceptors, pH and neutralization.", subject: "subj_chem" },
  ],
  blocks: [
    def("Properties", r`Acids taste sour, turn blue litmus red and react with active metals to give H₂. Bases taste bitter, feel slippery and turn red litmus blue. Never taste lab chemicals.`),
    def("Definitions", r`Arrhenius: acids produce H⁺ (as H₃O⁺) in water; bases produce OH⁻. Brønsted–Lowry: acids donate protons; bases accept them. Removing H⁺ from an acid gives its conjugate base.`),
    example(r`NH₃ + H₂O ⇌ NH₄⁺ + OH⁻`, [
      [r`\text{NH}_3 \to \text{NH}_4^+`, "NH₃ accepts H⁺, so it's the base; NH₄⁺ is its conjugate acid."],
      [r`\text{H}_2\text{O} \to \text{OH}^-`, "Water donates H⁺, so it's the acid; OH⁻ is its conjugate base. Water can act as either."],
    ]),
    def("Strong and weak", r`Strong acids ionize completely in water: HCl, HBr, HI, HNO₃, H₂SO₄, HClO₄. Weak acids only partly: acetic acid, HF, carbonic acid. "Strong" describes ionization, not concentration.`),
    callout("application", "Where this shows up", r`Stomach acid (HCl), antacids (bases), vinegar (acetic acid), and ocean acidification from dissolved CO₂.`),
    activity("proton-transfer", {
      "title": "Pass the proton: find the conjugate pairs",
      "params": {
            "reaction": "nh3"
      }
    }),
    activity("proton-transfer", {
      "title": "Walkthrough: donors, acceptors, strong and weak",
      "steps": [
            {
                  "title": "HCl in water",
                  "body": "HCl donates H⁺ to water. HCl/Cl⁻ and H₃O⁺/H₂O are conjugate pairs. It's strong: every HCl ionizes.",
                  "params": {
                        "reaction": "hcl",
                        "logC": -1,
                        "progress": 1
                  }
            },
            {
                  "title": "Acetic acid is weak",
                  "body": "At 0.10 M only about 1.3% of CH₃COOH molecules give up their proton. Strong and weak describe ionization, not concentration.",
                  "params": {
                        "reaction": "acetic",
                        "logC": -1,
                        "progress": 1
                  }
            },
            {
                  "title": "Water as the acid",
                  "body": "With NH₃, water donates the proton and becomes OH⁻: water can be an acid or a base.",
                  "params": {
                        "reaction": "nh3",
                        "logC": -1,
                        "progress": 1
                  }
            },
            {
                  "title": "No water at all",
                  "body": "HCl + NH₃ in the gas phase is a Brønsted–Lowry acid–base reaction but not an Arrhenius one.",
                  "params": {
                        "reaction": "hclnh3",
                        "progress": 1
                  }
            }
      ]
    }, "watch"),
  ],
  questions: [
    mc(1, r`Which is a strong acid?`, ["HF", "CH₃COOH", "HNO₃", "H₂CO₃"], 2, ["The six common strong acids are HCl, HBr, HI, HNO₃, H₂SO₄ and HClO₄.", "Check each option against that list. HF, acetic acid and carbonic acid ionize only partly."], r`One of the six common strong acids.`),
    mc(2, r`What is the conjugate base of HSO₄⁻?`, ["H₂SO₄", "SO₄²⁻", "HSO₃⁻", "OH⁻"], 1, ["A conjugate base is what remains after an acid donates one H⁺.", "Remove one H and lower the charge by one: what is left of HSO₄⁻?"], r`Remove one H⁺.`),
    mc(2, r`In HCl + H₂O → H₃O⁺ + Cl⁻, water acts as…`, ["an acid", "a base", "a salt", "a catalyst"], 1, ["In Brønsted–Lowry terms, an acid donates H⁺ and a base accepts H⁺.", "Water becomes H₃O⁺. Did it gain or lose a proton?"], r`It accepts a proton.`),
    mc(3, r`A dilute solution of a strong acid and a concentrated solution of a weak acid differ mainly in…`, ["nothing", "how much of the acid ionizes versus how much acid there is", "color", "their bases"], 1, ["Acid strength and concentration are different ideas.", "Strength describes the fraction of molecules that ionize; concentration describes how many acid molecules are in each liter."], r`Strength ≠ concentration.`, "review"),
  ],
});
