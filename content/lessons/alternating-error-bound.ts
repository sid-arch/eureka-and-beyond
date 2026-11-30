import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "alternating-error-bound",
  title: "Alternating series error bound",
  summary: "Bound the error in approximating an alternating series by a partial sum: it is at most the size of the first omitted term.",
  minutes: 25,
  objectives: [
    "State the alternating series error bound |S − Sₙ| ≤ bₙ₊₁.",
    "Find how many terms guarantee a given accuracy.",
    "Tell whether Sₙ overestimates or underestimates S.",
  ],
  concepts: [
    { slug: "infinite-series", name: "Infinite series", description: "Sums of infinitely many terms, defined as limits of partial sums.", subject: "subj_math" },
  ],
  formulas: ["series-error-bounds"],
  blocks: [
    def("Error bound", r`If $\sum (-1)^{n+1}b_n$ satisfies the alternating series test, then $|S - S_n| \le b_{n+1}$. The error has the same sign as the first omitted term.`),
    example(r`Approximate $\ln 2 = 1 - \tfrac{1}{2} + \tfrac{1}{3} - \tfrac{1}{4} + \cdots$ with $S_4$`, [
      [r`S_4 = \tfrac{7}{12} \approx 0.583`, ""],
      [r`|\ln 2 - S_4| \le b_5 = \tfrac{1}{5} = 0.2`, "Actual error ≈ 0.110."],
      [r`\text{first omitted term is } +\tfrac{1}{5} \Rightarrow S_4 \text{ underestimates}`, ""],
    ]),
    example(r`How many terms of $\sum \frac{(-1)^{n+1}}{n^2}$ guarantee error below 0.01?`, [
      [r`b_{n+1} = \frac{1}{(n + 1)^2} < 0.01 \Rightarrow n + 1 > 10`, ""],
      [r`n = 10 \text{ terms}`, ""],
    ]),
    activity("series", { title: "Watch the error shrink", params: { series: "alternating", n: 8 } }),
    callout("application", "Where this shows up", r`Numerical programs that sum alternating series can decide when to stop adding terms with error bounds like this one, guaranteeing the accuracy they need.`),
  ],
  questions: [
    num(1, r`Bound the error of $S_3$ for $\sum \frac{(-1)^{n+1}}{n^2}$.`, 0.0625, { tolerance: 0.0001 }, ["For a convergent alternating series, the error of $S_n$ is at most the first omitted term, $b_{n+1}$.", "For $S_3$ the first omitted term is $b_4 = \\frac{1}{4^2}$. Write it as a decimal."], r`$b_4 = \frac{1}{16}$.`),
    num(2, r`How many terms of $\sum \frac{(-1)^{n+1}}{n}$ guarantee error at most 0.001?`, 999, {}, ["Alternating series error bound: the error is at most the first omitted term.", "After n terms, the first omitted term is $\\frac{1}{n + 1}$. Solve $\\frac{1}{n + 1} \\le 0.001$."], r`$n + 1 \ge 1000$, so 999 terms.`),
    mc(2, r`For $\sum \frac{(-1)^{n+1}}{n!}$, $S_3$ compared with the sum is…`, ["an overestimate", "an underestimate", "exact", "can't tell"], 0, ["For an alternating series, the sign of the first omitted term gives the error's direction.", "$S_3 = 1 - \\frac{1}{2} + \\frac{1}{6}$; the first omitted term is $-\\frac{1}{4!}$."], r`A negative omitted term means $S_3$ is too high.`),
    mc(3, r`Why can't you use this bound for $\sum \frac{1}{n^2}$?`, ["Its terms don't approach 0", "It isn't alternating", "It diverges", "It's geometric"], 1, ["The alternating series error bound only applies to series whose terms alternate in sign and pass the AST.", "Look at the signs of the terms of $\\sum \\frac{1}{n^2}$. Which requirement is missing?"], r`Use an integral bound instead.`, "review"),
  ],
});
