import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "direction-reversible",
  title: "Direction of reversible reactions",
  summary: "Predict whether a reversible reaction proceeds forward or in reverse by comparing forward and reverse rates, and connect that to macroscopic observations.",
  minutes: 25,
  objectives: [
    "Decide the net direction from which rate is larger.",
    "Connect net direction to observable changes (color, pressure, pH).",
    "Explain that a reaction can be run from either side to the same equilibrium.",
  ],
  concepts: [
    { slug: "equilibrium", name: "Chemical equilibrium", description: "The balance of forward and reverse reactions and how it responds to change.", subject: "subj_chem" },
  ],
  formulas: ["equilibrium-constant"],
  blocks: [
    def("Net direction", r`If the forward rate is larger, the net reaction goes forward: products accumulate. If the reverse rate is larger, it goes backward. At equilibrium the rates are equal and nothing changes macroscopically.`),
    example(r`Start the N₂O₄ ⇌ 2NO₂ system with pure NO₂ instead`, [
      [r`\text{reverse rate} > \text{forward rate initially}`, "The brown color fades as N₂O₄ forms."],
      [r`K\ \text{is unchanged}`, "Same equilibrium ratio at the same temperature: either starting point works."],
    ]),
    callout("application", "Where this shows up", r`Rechargeable batteries are run forward to discharge and backward to recharge.`),
    activity("reversible-rates", {"title": "Run N₂O₄ ⇌ 2NO₂ forward and backward", "steps": [{"title": "From N₂O₄", "body": "Start with colorless N₂O₄. The forward rate is larger, so NO₂ forms and the brown color deepens until the rates meet.", "params": {"reaction": "N2O4", "start": "reactants", "logK": -2.34, "speed": 1}}, {"title": "From NO₂", "body": "Start with pure NO₂: the reverse rate is larger at first, so the color fades as N₂O₄ forms.", "params": {"reaction": "N2O4", "start": "products", "logK": -2.34, "speed": 1}}, {"title": "Same equilibrium", "body": "From either side the final mixture is the same, because K is the same at the same temperature. A catalyst (speed) only gets there faster.", "params": {"reaction": "N2O4", "start": "mix", "logK": -2.34, "speed": 3}}]}),
  ],
  questions: [
    mc(2, r`Starting with only products, the net reaction initially goes…`, ["forward", "in reverse", "nowhere", "it can't happen"], 1, ["With no reactants present, which reaction is the only one possible at first?", "Only species that are present can collide and react. At the start, those are the products."], r`Only the reverse reaction can occur at first.`),
    mc(2, r`A brown NO₂ sample slowly gets lighter in a sealed flask. The net reaction is…`, ["2NO₂ → N₂O₄", "N₂O₄ → 2NO₂", "at equilibrium", "stopped"], 0, ["NO₂ is the brown gas. If the color fades, is NO₂ being made or used up?", "Look at each equation: which direction consumes NO₂?"], r`NO₂ is being consumed.`),
    mc(3, r`Starting from pure reactants versus pure products (same atoms and temperature), the equilibrium state is…`, ["different", "the same", "reached only from reactants", "random"], 1, ["At a given temperature, K is fixed. Does the route to equilibrium change where it ends up?", "Try A ⇌ B with K = 2, starting from 1 M A or from 1 M B. Where does each mixture settle?"], r`K is fixed at a given temperature.`),
    mc(3, r`When the forward rate exceeds the reverse rate,…`, ["the system is at equilibrium", "products are accumulating", "reactants are accumulating", "K changes"], 1, ["If the forward reaction runs faster than the reverse, what builds up?", "Each second, more reactant molecules become products than products turn back into reactants."], r`Net forward reaction.`, "review"),
  ],
});
