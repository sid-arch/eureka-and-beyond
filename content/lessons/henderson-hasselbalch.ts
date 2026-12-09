import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "henderson-hasselbalch",
  title: "Henderson–Hasselbalch equation",
  summary: "Derive the Henderson–Hasselbalch equation from Ka, use it to find buffer pH, and design a buffer to hit a target pH.",
  minutes: 35,
  objectives: [
    "Derive pH = pKa + log([A⁻]/[HA]) from the Ka expression.",
    "Use moles or concentrations in the ratio, since both share one volume.",
    "Design a buffer: choose an acid by pKa and calculate the base-to-acid ratio and mass of salt needed.",
  ],
  concepts: [
    { slug: "acids-bases", name: "Acids and bases", description: "Proton donors and acceptors, pH and neutralization.", subject: "subj_chem" },
  ],
  formulas: ["weak-acids-buffers"],
  blocks: [
    def("Derivation", r`Start from $K_a = \frac{[\text{H}_3\text{O}^+][\text{A}^-]}{[\text{HA}]}$, take $-\log$ of both sides and rearrange: $\text{pH} = \text{p}K_a + \log\frac{[\text{A}^-]}{[\text{HA}]}$. It assumes the initial amounts barely change by ionization, which holds when both are much larger than $K_a$.`),
    example(r`Design a pH 5.00 acetate buffer from 1.00 L of 0.10 M acetic acid`, [
      [r`\log\tfrac{[\text{A}^-]}{[\text{HA}]} = 5.00 - 4.74`, "= 0.26."],
      [r`\tfrac{[\text{A}^-]}{[\text{HA}]} = 10^{0.26} = 1.82`, ""],
      [r`n_{\text{A}^-} = 1.82(0.10) = 0.182\ \text{mol}`, ""],
      [r`m = 0.182 \times 82.03 = 14.9\ \text{g}`, "Mass of NaCH₃COO to dissolve."],
    ]),
    example(r`pH of 0.30 M NH₃ with 0.20 M NH₄Cl (NH₄⁺ pKa 9.25)`, [
      [r`\text{pH} = 9.25 + \log\tfrac{0.30}{0.20}`, "NH₃ is the base, NH₄⁺ the acid."],
      [r`= 9.43`, ""],
    ]),
    callout("warning", "Common mistake", r`Put the base on top. Writing $\log\frac{[\text{HA}]}{[\text{A}^-]}$ flips the sign of the correction. Sanity check: more base than acid must give pH above pKa.`),
    callout("application", "Where this shows up", r`Blood: the H₂CO₃/HCO₃⁻ pair has pKa 6.10 at body temperature, so pH 7.40 needs [HCO₃⁻]/[H₂CO₃] = 20. Doctors read acid–base disorders straight from this ratio.`),
    activity("acid-ratio", {"title": "Design a buffer with Henderson–Hasselbalch", "steps": [{"title": "Target pH 5.00", "body": "With 0.10 M acetic acid in 1.00 L, pH 5.00 needs [A⁻]/[HA] = 10^0.26 = 1.82: 0.182 mol, or 14.9 g, of sodium acetate.", "params": {"acid": "acetic", "pH": 5.0, "acidConc": 0.1}}, {"title": "Base on top", "body": "More base than acid must give pH above pKa. NH₃/NH₄⁺ with a ratio of 1.5 gives pH 9.43.", "params": {"acid": "ammonium", "pH": 9.43, "acidConc": 0.2}}, {"title": "Blood", "body": "At 37 °C the H₂CO₃/HCO₃⁻ pKa is 6.10, so pH 7.40 needs a bicarbonate-to-carbonic-acid ratio of 20.", "params": {"acid": "carbonic", "pH": 7.4, "acidConc": 0.01}}, {"title": "Choose the right acid", "body": "A good buffer has pKa within 1 of the target. For pH 7.2 pick phosphate, not acetate.", "params": {"acid": "phosphate", "pH": 7.2, "acidConc": 0.1}}]}),
    activity("buffer", {"title": "Test the buffer: add strong acid or base", "params": {"acid": 0.1, "base": 0.182, "added": 0.02}}),
  ],
  questions: [
    num(2, r`Find the pH of 0.30 M NH₃ with 0.20 M NH₄Cl (pKa 9.25), to two decimal places.`, 9.43, { tolerance: 0.01 }, ["Use pH = pKa + log([base]/[acid]), with NH₃ as the base and NH₄⁺ as the acid.", "Compute $9.25 + \\log\\frac{0.30}{0.20}$."], r`$9.25 + \log 1.5 = 9.43$.`),
    num(3, r`Blood buffer: pKa 6.10, pH 7.40. Find [HCO₃⁻]/[H₂CO₃], to the nearest whole number.`, 20, { tolerance: 0.5 }, ["Use pH = pKa + log([HCO₃⁻]/[H₂CO₃]) and solve for the ratio.", "Ratio = $10^{(7.40 - 6.10)}$."], r`$10^{1.30} = 20$.`),
    num(3, r`How many grams of NaCH₃COO (82.03 g/mol) must be added to 1.00 L of 0.10 M acetic acid to make a pH 5.00 buffer? One decimal place.`, 14.9, { tolerance: 0.2, unit: "g" }, ["Ratio 1.82.", "Moles × molar mass."], r`$0.182 \times 82.03 = 14.9$ g.`),
    mc(2, r`To make a pH 9.0 buffer, the best acid has pKa…`, ["4.74 (acetic)", "7.2 (H₂PO₄⁻)", "9.25 (NH₄⁺)", "3.2 (HF)"], 2, ["A buffer works best when its pKa is close to the target pH, within about 1 unit."], r`Within 1 unit of the target pH.`),
    mc(3, r`A buffer has [A⁻]/[HA] = 0.1. Its pH is…`, ["pKa + 1", "pKa − 1", "pKa", "10 × pKa"], 1, ["Use pH = pKa + log([A⁻]/[HA]). What is log 0.1?"], r`log 0.1 = −1.`, "review"),
  ],
});
