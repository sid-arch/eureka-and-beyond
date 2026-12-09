import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "net-ionic-equations",
  title: "Net ionic equations",
  summary: "Write molecular, complete ionic and net ionic equations, identify spectator ions, and use them in precipitation stoichiometry.",
  minutes: 35,
  objectives: [
    "Split strong electrolytes into ions; keep solids, liquids, gases and weak electrolytes together.",
    "Cancel spectator ions to write net ionic equations.",
    "Compute precipitate masses from net ionic equations.",
  ],
  concepts: [
    { slug: "chemical-reactions", name: "Chemical reactions", description: "How substances rearrange into new ones, described by balanced equations.", subject: "subj_chem" },
  ],
  blocks: [
    def("Three levels", r`Molecular: AgNO₃(aq) + NaCl(aq) → AgCl(s) + NaNO₃(aq). Complete ionic: split every soluble strong electrolyte into ions. Net ionic: remove the spectator ions that appear unchanged on both sides.`),
    example(r`Silver nitrate plus sodium chloride`, [
      [r`\text{Ag}^+ + \text{NO}_3^- + \text{Na}^+ + \text{Cl}^- \to`, "Complete ionic equation."],
      [r`\text{AgCl}(s) + \text{Na}^+ + \text{NO}_3^-`, ""],
      [r`\text{Ag}^+(aq) + \text{Cl}^-(aq) \to \text{AgCl}(s)`, "Net ionic: Na⁺ and NO₃⁻ are spectators."],
    ]),
    example(r`Mass of AgCl from 50.0 mL of 0.100 M AgNO₃ with excess NaCl`, [
      [r`n_{\text{Ag}^+} = 0.0500(0.100) = 0.00500\ \text{mol}`, ""],
      [r`m = 0.00500(143.32) \approx 0.717\ \text{g}`, ""],
    ]),
    callout("application", "Where this shows up", r`Removing lead from water by precipitation, gravimetric analysis, and kidney stones (calcium oxalate precipitating).`),
    activity("net-ionic", {
      "title": "Mix two solutions and find the spectators",
      "params": {
            "reaction": "agcl"
      }
    }),
    activity("net-ionic", {
      "title": "Walkthrough: what really reacts",
      "steps": [
            {
                  "title": "Silver chloride",
                  "body": "Ag⁺ and Cl⁻ meet and form solid AgCl; Na⁺ and NO₃⁻ drift around unchanged. They are spectators.",
                  "params": {
                        "reaction": "agcl",
                        "concA": 0.1,
                        "volA": 50,
                        "concB": 0.1,
                        "volB": 50,
                        "progress": 1
                  }
            },
            {
                  "title": "Lead iodide needs 2 I⁻",
                  "body": "Pb²⁺ + 2I⁻ → PbI₂(s). With equal moles of Pb(NO₃)₂ and KI, I⁻ runs out first and Pb²⁺ is left over.",
                  "params": {
                        "reaction": "pbi2",
                        "concA": 0.1,
                        "volA": 50,
                        "concB": 0.1,
                        "volB": 50,
                        "progress": 1
                  }
            },
            {
                  "title": "Neutralization",
                  "body": "For HCl + NaOH the net ionic equation is H⁺ + OH⁻ → H₂O: water is the product, Na⁺ and Cl⁻ are spectators.",
                  "params": {
                        "reaction": "water",
                        "progress": 1
                  }
            },
            {
                  "title": "No reaction",
                  "body": "NaCl + KNO₃: no solid, no water, no gas. Every ion is a spectator, so there is no net ionic equation.",
                  "params": {
                        "reaction": "none",
                        "progress": 1
                  }
            }
      ]
    }, "watch"),
  ],
  questions: [
    mc(2, r`What is the net ionic equation for HCl(aq) + NaOH(aq)?`, ["HCl + NaOH → NaCl + H₂O", "H⁺ + OH⁻ → H₂O", "Na⁺ + Cl⁻ → NaCl", "H⁺ + Cl⁻ → HCl"], 1, ["Split the strong acid, strong base and soluble salt into ions, then cancel ions that appear on both sides.", "Complete ionic equation: H⁺ + Cl⁻ + Na⁺ + OH⁻ → Na⁺ + Cl⁻ + H₂O. Now cancel."], r`Na⁺ and Cl⁻ are spectators.`),
    mc(2, r`In Pb(NO₃)₂(aq) + 2KI(aq) → PbI₂(s) + 2KNO₃(aq), the spectators are…`, ["Pb²⁺ and I⁻", "K⁺ and NO₃⁻", "Pb²⁺ and K⁺", "none"], 1, ["Spectators are ions that are dissolved both before and after the reaction.", "PbI₂ is a solid precipitate. Which ions end up in it, and which stay in solution?"], r`They stay dissolved.`),
    num(3, r`How many grams of PbI₂ (461.0 g/mol) form from 25.0 mL of 0.200 M Pb(NO₃)₂ with excess KI? Two decimal places.`, 2.31, { tolerance: 0.01, unit: "g" }, ["Moles Pb²⁺ = 0.0250 L × 0.200 M; each Pb²⁺ makes one PbI₂.", "Convert moles of PbI₂ to grams."], r`$0.00500$ mol $\times 461.0 = 2.305$.`),
    mc(3, r`Why is acetic acid written as a molecule (CH₃COOH) in a net ionic equation?`, ["it's insoluble", "it's a weak electrolyte, mostly un-ionized", "it's a gas", "it's a strong acid"], 1, ["Only strong electrolytes are written as separate ions. How much does acetic acid ionize?", "Acetic acid is a weak acid: only about 1% of its molecules ionize in water."], r`Only strong electrolytes are split.`, "review"),
  ],
});
