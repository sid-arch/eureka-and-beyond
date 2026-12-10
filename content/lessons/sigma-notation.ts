import { activity, callout, def, example, lesson, num, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sigma-notation",
  title: "Sigma notation",
  summary: "Read and write sums with Σ notation, evaluate them, and use properties of sums and the series formulas.",
  minutes: 25,
  objectives: [
    "Read the index, limits and expression in Σ notation.",
    "Write a series in Σ notation.",
    "Evaluate sums by listing terms or using series formulas.",
  ],
  concepts: [
    { slug: "series", name: "Series", description: "The sum of the terms of a sequence.", subject: "subj_math" },
  ],
  formulas: ["series-sums"],
  blocks: [
    def("Sigma notation", r`$\displaystyle\sum_{k=1}^{n} a_k = a_1 + a_2 + \cdots + a_n$. The index $k$ starts at the lower limit and goes up by 1 to the upper limit.`),
    example(r`Evaluate $\displaystyle\sum_{k=1}^{5} (2k + 1)$`, [
      [r`3 + 5 + 7 + 9 + 11`, ""],
      [r`35`, r`Or: arithmetic with 5 terms, $\frac{5(3 + 11)}{2} = 35$.`],
    ]),
    example(r`Write $4 + 8 + 16 + \cdots + 1024$ in sigma notation`, [
      [r`4 = 2^2,\ 1024 = 2^{10}`, ""],
      [r`\sum_{k=2}^{10} 2^k`, r`Or equivalently $\sum_{k=1}^{9} 4 \cdot 2^{k-1}$.`],
    ]),
    def("Properties", r`$\sum (a_k + b_k) = \sum a_k + \sum b_k$, $\sum c\,a_k = c\sum a_k$, and $\sum_{k=1}^{n} c = cn$. Also $\sum_{k=1}^{n} k = \frac{n(n + 1)}{2}$.`),
    callout("application", "Where this shows up", r`Statistics formulas (the mean is $\frac{1}{n}\sum x_i$), spreadsheet SUM functions, and the integrals of calculus all use sigma notation.`),
    activity("sigma-sum", {"title": "Expand and evaluate Σ notation", "params": {"f": "k", "L": 1, "U": 6}, "steps": [{"title": "Read the parts", "body": "Σ from k = 1 to 6 of k: substitute k = 1, 2, …, 6 and add: 21.", "params": {"f": "k", "L": 1, "U": 6}}, {"title": "Odd numbers", "body": "Σ(2k − 1) from 1 to 5 = 1 + 3 + 5 + 7 + 9 = 25 = 5².", "params": {"f": "odd", "L": 1, "U": 5}}, {"title": "Different lower limit", "body": "Σk² from 3 to 6 has 6 − 3 + 1 = 4 terms: 9 + 16 + 25 + 36 = 86.", "params": {"f": "sq", "L": 3, "U": 6}}, {"title": "A constant", "body": "Σ 3 from 1 to 8 adds 3 eight times: 24.", "params": {"f": "const", "L": 1, "U": 8}}]}),
  ],
  questions: [
    num(1, r`Evaluate $\sum_{k=1}^{4} k^2$.`, 30, {}, ["Substitute $k = 1, 2, 3, 4$ into $k^2$ and add the results.", "The terms are $1^2 + 2^2 + 3^2 + 4^2$. Square each and add."], r`$1 + 4 + 9 + 16 = 30$.`),
    num(2, r`Evaluate $\sum_{k=1}^{100} 3$.`, 300, {}, ["The expression 3 doesn't depend on k, so every term is 3.", "How many terms are there from $k = 1$ to $k = 100$? Multiply that count by 3."], r`300.`),
    num(2, r`Evaluate $\sum_{k=1}^{20} (4k - 1)$.`, 820, {}, ["Split the sum: $\\sum (4k - 1) = 4\\sum k - \\sum 1$.", "$\\sum_{k=1}^{20} k = \\frac{20 \\cdot 21}{2} = 210$, and adding 1 twenty times gives 20. Compute $4 \\cdot 210 - 20$."], r`$840 - 20 = 820$.`),
    short(3, r`Write $5 + 10 + 15 + \cdots + 100$ in sigma notation, using k from 1. Use the format sum_(k=1)^20 5k.`, ["sum_(k=1)^205k", "sum_(k=1)^(20)5k"], ["Each term is a multiple of 5, so the general term is $5k$. How many terms are there?", "The last term is $100 = 5k$; solve for $k$ to get the upper limit."], r`$\sum_{k=1}^{20} 5k$ (sum 1050).`, "review"),
  ],
});
