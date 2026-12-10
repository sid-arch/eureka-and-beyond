import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "equivalent-representations",
  title: "Equivalent representations of polynomial and rational expressions",
  summary: "Rewrite polynomial and rational expressions in standard, factored and quotient-plus-remainder forms, and choose the form that reveals what you need.",
  minutes: 25,
  objectives: [
    "Choose standard or factored form to reveal end behavior, intercepts or zeros.",
    "Use polynomial division to rewrite a rational expression as quotient plus remainder over divisor.",
    "Use the Binomial Theorem to expand powers of binomials.",
  ],
  concepts: [
    { slug: "polynomials", name: "Polynomials", description: "Sums of terms of the form axⁿ with whole-number exponents.", subject: "subj_math" },
    { slug: "rational-functions", name: "Rational functions", description: "Functions that are ratios of polynomials, with asymptotes and holes.", subject: "subj_math" },
  ],
  formulas: ["binomial-theorem"],
  blocks: [
    def("Which form shows what", r`Standard form shows the degree, leading coefficient and $y$-intercept. Factored form shows zeros and their multiplicities. For a rational expression, the form $q(x) + \frac{r(x)}{d(x)}$ shows the end behavior through the quotient $q$.`),
    example(r`$f(x) = 2x^3 - 8x$`, [
      [r`f(x) = 2x(x - 2)(x + 2)`, "Factored: zeros at 0, 2 and −2."],
      [r`\text{leading term } 2x^3`, "Standard: rises to the right, falls to the left."],
    ]),
    example(r`Rewrite $\dfrac{x^3 - 2x^2 + 4}{x - 2}$`, [
      [r`x^3 - 2x^2 = x^2(x - 2)`, ""],
      [r`\frac{x^3 - 2x^2 + 4}{x - 2} = x^2 + \frac{4}{x - 2}`, "For large |x| it behaves like the parabola y = x²."],
    ]),
    example(r`Expand $(x + 2)^4$ with the Binomial Theorem`, [
      [r`\binom{4}{0}x^4 + \binom{4}{1}x^3 \cdot 2 + \binom{4}{2}x^2 \cdot 4 + \binom{4}{3}x \cdot 8 + 16`, "Coefficients 1, 4, 6, 4, 1."],
      [r`x^4 + 8x^3 + 24x^2 + 32x + 16`, ""],
    ], r`Check at $x = 1$: $3^4 = 81$ and $1 + 8 + 24 + 32 + 16 = 81$.`),
    callout("application", "Where this shows up", r`Engineers rewrite transfer functions as quotient plus remainder to separate long-run behavior from short-lived effects.`),
    activity("polynomial-zeros", {
      title: "Factored form reveals zeros and end behavior",
      params: { a: 0.25, r1: -3, m1: 1, r2: 1, m2: 2, r3: 4, m3: 1 },
      steps: [
        { title: "Zeros and multiplicity", body: "0.25(x + 3)(x − 1)²(x − 4): zeros −3, 1, 4. At 1 (even power) the graph touches.", params: { a: 0.25, r1: -3, m1: 1, r2: 1, m2: 2, r3: 4, m3: 1 } },
        { title: "End behavior", body: "Degree 4 with a positive leading factor rises at both ends; make it negative and both ends fall.", params: { a: -0.25, r1: -3, m1: 1, r2: 1, m2: 2, r3: 4, m3: 1 } },
      ],
    }),
    activity("rational-graph", {
      title: "Quotient plus remainder: y = k + a/(x − h)",
      params: { a: 2, h: 1, k: -1 },
      steps: [
        { title: "Division form", body: "(−x + 3)/(x − 1) = −1 + 2/(x − 1). The quotient −1 is the horizontal asymptote; the remainder term shrinks for large x.", params: { a: 2, h: 1, k: -1 } },
        { title: "Another quotient", body: "(3x − 4)/(x − 2) = 3 + 2/(x − 2).", params: { a: 2, h: 2, k: 3 } },
      ],
    }),
  ],
  questions: [
    num(1, r`In the expansion of $(x + 1)^3$, what is the coefficient of $x$?`, 3, {}, ["Use Pascal's triangle or the binomial theorem.", "Expand $(x + 1)^3 = (x + 1)(x^2 + 2x + 1)$ and collect the x terms."], r`$x^3 + 3x^2 + 3x + 1$.`),
    mc(2, r`$\dfrac{2x^2 + 3x - 5}{x - 1}$ simplifies to…`, [r`$2x + 5$, for $x \ne 1$`, r`$2x - 5$`, r`$2x + 1 + \frac{4}{x - 1}$`, r`$2x^2 + 5$`], 0, ["Try factoring the numerator; one factor may match $x - 1$.", "$2(1)^2 + 3(1) - 5 = 0$, so $x - 1$ is a factor. Find the other factor and note the restriction."], r`$2x^2 + 3x - 5 = (2x + 5)(x - 1)$, so the quotient is $2x + 5$ with a hole at $x = 1$.`),
    mc(2, r`Which form of $f(x) = x^2 - 6x + 8$ shows its zeros directly?`, [r`$x^2 - 6x + 8$`, r`$(x - 3)^2 - 1$`, r`$(x - 2)(x - 4)$`, r`$x(x - 6) + 8$`], 2, ["Zeros are the x-values where $f(x) = 0$.", "Which form lets you set each piece equal to zero and read off x without any work?"], r`Factored form: zeros 2 and 4. (Vertex form shows the vertex (3, −1).)`),
    num(3, r`In the expansion of $(x - 3)^4$, what is the coefficient of $x^2$?`, 54, {}, ["Binomial theorem: the terms are $\\binom{4}{k}x^{4-k}(-3)^k$.", "For $x^2$, take $k = 2$: $\\binom{4}{2}x^2(-3)^2$."], r`$6 \cdot 9 = 54$.`, "review"),
  ],
});
