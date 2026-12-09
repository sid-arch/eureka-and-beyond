import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "properties-of-k",
  title: "Properties of the equilibrium constant",
  summary: "Manipulate K when reactions are reversed, multiplied by a factor or added together.",
  minutes: 30,
  objectives: [
    "Reverse a reaction: K' = 1/K.",
    "Multiply coefficients by n: K' = Kⁿ.",
    "Add reactions: multiply their K values.",
  ],
  concepts: [
    { slug: "equilibrium", name: "Chemical equilibrium", description: "The balance of forward and reverse reactions and how it responds to change.", subject: "subj_chem" },
  ],
  formulas: ["equilibrium-constant"],
  blocks: [
    def("Rules", r`Reversing a reaction inverts K. Multiplying all coefficients by n raises K to the nth power (halving the coefficients takes the square root). Adding reactions multiplies their K values; compare Hess's law, where ΔH values add.`),
    example(r`A ⇌ B has K₁ = 4.0; B ⇌ C has K₂ = 0.50`, [
      [r`\text{A} \rightleftharpoons \text{C}:\ K = 4.0(0.50) = 2.0`, ""],
      [r`2\text{A} \rightleftharpoons 2\text{B}:\ K = 4.0^2 = 16`, ""],
      [r`\text{B} \rightleftharpoons \text{A}:\ K = \tfrac{1}{4.0} = 0.25`, ""],
    ]),
    callout("application", "Where this shows up", r`Combining tabulated K values (acid dissociation, solubility, complex formation) gives K for reactions that were never measured directly.`),
    activity("k-algebra", {"title": "Reverse, scale and add reactions: watch K change", "steps": [{"title": "Add reactions", "body": "A ⇌ B (K₁ = 4.0) plus B ⇌ C (K₂ = 0.50) gives A ⇌ C with K = 4.0 × 0.50 = 2.0.", "params": {"logK1": 0.602, "logK2": -0.301, "add": true, "reverse1": false, "n1": "1", "reverse2": false, "n2": "1"}}, {"title": "Multiply", "body": "Doubling A ⇌ B gives 2A ⇌ 2B with K = 4.0² = 16.", "params": {"logK1": 0.602, "logK2": -0.301, "add": false, "reverse1": false, "n1": "2"}}, {"title": "Reverse", "body": "B ⇌ A has K = 1/4.0 = 0.25.", "params": {"logK1": 0.602, "logK2": -0.301, "add": false, "reverse1": true, "n1": "1"}}, {"title": "Combine the rules", "body": "Reverse and double reaction 1, then add reaction 2. Predict K before you look.", "params": {"logK1": 0.602, "logK2": -0.301, "add": true, "reverse1": true, "n1": "2", "reverse2": false, "n2": "1"}}]}),
  ],
  questions: [
    num(2, r`N₂ + 3H₂ ⇌ 2NH₃ has K = 0.50. Find K for 2NH₃ ⇌ N₂ + 3H₂.`, 2, {}, ["Reversing a reaction gives the reciprocal of K.", "Compute $\\frac{1}{0.50}$."], r`$\frac{1}{0.50}$.`),
    num(2, r`N₂ + 3H₂ ⇌ 2NH₃ has K = 0.50. Find K for ½N₂ + 3/2 H₂ ⇌ NH₃, to two decimal places.`, 0.71, { tolerance: 0.01 }, ["This is N₂ + 3H₂ ⇌ 2NH₃ (K = 0.50) with every coefficient halved.", "Halving every coefficient raises K to the power ½: compute $(0.50)^{1/2}$."], r`$\sqrt{0.50}$.`),
    num(3, r`Reaction 1 has K = 1.0 × 10⁻⁵; reaction 2 has K = 2.0 × 10³. Find K for their sum.`, 0.02, { tolerance: 0.0001 }, ["Adding reactions combines their K expressions by multiplication.", "Compute $(1.0\\times10^{-5})(2.0\\times10^{3})$."], r`Multiply.`),
    mc(3, r`When reactions are added, their K values…`, ["add", "multiply", "subtract", "average"], 1, ["Write the two K expressions and multiply them. Do you get the K of the combined reaction?", "Try A ⇌ B with $K_1 = \\frac{[B]}{[A]}$ and B ⇌ C with $K_2 = \\frac{[C]}{[B]}$; the sum is A ⇌ C."], r`Exponent rules from the K expressions.`, "review"),
  ],
});
