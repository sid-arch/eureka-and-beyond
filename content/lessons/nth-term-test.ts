import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "nth-term-test",
  title: "The nth term test for divergence",
  summary: "Use the nth term test to show a series diverges when its terms don't approach 0, and understand why the test can never prove convergence.",
  minutes: 20,
  objectives: [
    "State the nth term test.",
    "Apply it to show divergence.",
    "Explain why lim aₙ = 0 is inconclusive.",
  ],
  concepts: [
    { slug: "infinite-series", name: "Infinite series", description: "Sums of infinitely many terms, defined as limits of partial sums.", subject: "subj_math" },
  ],
  blocks: [
    def("nth term test", r`If $\lim_{n \to \infty} a_n \ne 0$ (or the limit doesn't exist), then $\sum a_n$ diverges. If $\lim a_n = 0$, the test says nothing.`),
    example(r`$\sum_{n=1}^{\infty} \dfrac{2n}{3n + 1}$`, [
      [r`\lim \frac{2n}{3n + 1} = \tfrac{2}{3} \ne 0`, ""],
      [r`\text{diverges by the nth term test}`, "Adding terms near 2/3 forever grows without bound."],
    ]),
    example(r`$\sum (-1)^n$`, [
      [r`\lim (-1)^n \text{ does not exist}`, "Diverges."],
    ]),
    callout("warning", "One direction only", r`The test can show divergence but never convergence. $\frac{1}{n} \to 0$, yet $\sum \frac{1}{n}$ diverges.`),
    callout("application", "Where this shows up", r`A quick first check before any harder test: if the pieces you're adding don't shrink to nothing, the total can't settle down.`),
    activity("series-tests", {"title": "Do the terms go to 0?", "params": {"test": "nth", "series": "ratio23", "n": 30}, "steps": [{"title": "Terms approach 2/3", "body": "Adding terms near 2/3 forever makes the partial sums grow without bound: diverges.", "params": {"test": "nth", "series": "ratio23", "n": 30}}, {"title": "No limit", "body": "(−1)ⁿ keeps flipping, so the limit doesn't exist and the series diverges.", "params": {"test": "nth", "series": "alt1", "n": 20}}, {"title": "Inconclusive", "body": "1/n → 0, yet Σ1/n diverges. Terms going to 0 is necessary, not sufficient.", "params": {"test": "nth", "series": "harmonic", "n": 80}}]}),
  ],
  questions: [
    mc(1, r`$\sum_{n=1}^{\infty} \frac{n^2}{n^2 + 5}$…`, ["converges", "diverges by the nth term test", "the test is inconclusive", "converges to 1"], 1, ["The nth term test: if $a_n$ does not approach 0, the series diverges.", "Find $\\lim_{n \\to \\infty} \\frac{n^2}{n^2 + 5}$ by dividing the top and bottom by $n^2$."], r`Terms approach 1.`),
    mc(2, r`$\sum_{n=1}^{\infty} \frac{1}{\sqrt{n}}$: what does the nth term test say?`, ["Converges", "Diverges", "Inconclusive", "Sum is 0"], 2, ["The nth term test only gives a conclusion when $a_n$ does not approach 0.", "Find $\\lim \\frac{1}{\\sqrt{n}}$. If it is 0, what does the test tell you?"], r`Terms → 0. (It's a divergent p-series, shown by another test.)`),
    mc(2, r`$\sum_{n=1}^{\infty} \cos\frac{1}{n}$…`, ["converges", "diverges, since cos(1/n) → 1", "is inconclusive", "converges to 0"], 1, ["Check the limit of the terms: as n → ∞, $\\frac{1}{n} \\to 0$.", "So $\\cos\\frac{1}{n} \\to \\cos 0$. Is that 0? What does the nth term test then say?"], r`$\cos 0 = 1$.`),
    mc(3, r`$\sum a_n$ converges. Which must be true?`, [r`$a_n \to 0$`, r`$a_n$ is decreasing`, r`$a_n > 0$`, r`$\sum |a_n|$ converges`], 0, ["The nth term test says: if $a_n \\not\\to 0$, the series diverges. Turn that around.", "The contrapositive: if $\\sum a_n$ converges, what must happen to $a_n$? Check the others against an alternating series like $\\sum \\frac{(-1)^n}{n}$."], r`This is the contrapositive of the nth term test.`, "review"),
  ],
});
