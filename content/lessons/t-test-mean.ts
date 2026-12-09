import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "t-test-mean",
  title: "Carrying out a test for a population mean",
  summary: "Carry out a one-sample t test for μ: hypotheses, conditions, t = (x̄ − μ₀)/(s/√n) with n − 1 df, P-value and conclusion. Paired data use the same test on differences.",
  minutes: 30,
  objectives: [
    "State hypotheses about μ and check the Random, 10% and Normal/Large Sample conditions.",
    "Compute the t statistic and P-value with n − 1 degrees of freedom.",
    "Apply the one-sample t test to paired differences.",
  ],
  concepts: [
    { slug: "significance-tests", name: "Significance tests", description: "Procedures that use sample data to weigh evidence against a claim about a population parameter.", subject: "subj_math" },
  ],
  blocks: [
    def("The test statistic", r`$t = \frac{\bar{x} - \mu_0}{s/\sqrt{n}}$, with $df = n - 1$. Find the P-value from a t table or technology.`),
    example(r`A machine should fill bottles with 500 mL. A random sample of 25 bottles has $\bar{x} = 497.8$ mL, $s = 5$ mL. Is the mean fill different from 500? $\alpha = 0.05$.`, [
      [r`H_0: \mu = 500,\ H_a: \mu \ne 500`, ""],
      [r`\text{Random; } n = 25 < 30 \text{, so check the sample's dot plot for strong skew or outliers}`, "Assume none."],
      [r`t = \frac{497.8 - 500}{5/\sqrt{25}} = -2.2,\ df = 24`, ""],
      [r`\text{P-value} = 2P(t_{24} \le -2.2) \approx 0.038`, ""],
      [r`0.038 < 0.05 \Rightarrow \text{reject } H_0`, "Convincing evidence the machine's mean fill differs from 500 mL."],
    ]),
    def("Paired t test", r`For paired data, compute the differences and test $H_0: \mu_{\text{diff}} = 0$ with a one-sample t test on the differences.`),
    callout("application", "Where this shows up", r`Regulators test whether mean emissions exceed a limit; coaches test whether training changed mean sprint times (paired, before and after).`),
    activity("significance-test-lab", { title: "Bottle fills: a one-sample t test", params: { test: "one-mean", mu0: 500, mean1: 497.8, sd1: 5, n1: 25, tail: "two", alpha: 0.05 } }),
    activity("significance-test-lab", {
      title: "Walkthrough: what drives t",
      steps: [
        { title: "The example", body: "t = (497.8 − 500)/(5/√25) = −2.2 with df = 24; two-sided P ≈ 0.038 < 0.05.", params: { test: "one-mean", mu0: 500, mean1: 497.8, sd1: 5, n1: 25, tail: "two", alpha: 0.05 } },
        { title: "More variable fills", body: "With s = 10 the standard error doubles, t = −1.1 and the same 2.2 mL gap is no longer convincing.", params: { test: "one-mean", mu0: 500, mean1: 497.8, sd1: 10, n1: 25, tail: "two", alpha: 0.05 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(1, r`$\bar{x} = 52$, $\mu_0 = 50$, $s = 6$, $n = 36$. Find $t$.`, 2, {}, ["Use $t = \\frac{\\bar{x} - \\mu_0}{s/\\sqrt{n}}$.", "Substitute: $t = \\frac{52 - 50}{6/\\sqrt{36}}$."], r`$\frac{2}{6/6} = 2$.`),
    mc(2, r`With $t = 2$ and $df = 35$, $H_a: \mu > 50$, the P-value is about…`, ["0.027", "0.05", "0.27", "0.0027"], 0, ["For $H_a: \\mu > 50$, the P-value is the area to the right of t = 2 in a t distribution with 35 df.", "Use tcdf (lower 2, a large upper bound, df 35). It should be a bit more than $P(Z \\ge 2) \\approx 0.023$."], r`$P(t_{35} \ge 2) \approx 0.027$.`),
    mc(2, r`Ten students' scores are measured before and after a course. The right test is…`, ["Two-sample t", "One-sample t on the 10 differences", "Two-proportion z", "Chi-square"], 1, ["Are the before and after scores from two separate groups, or from the same students?", "With two linked measurements per student, compute each student's difference first. How many samples do you then have?"], r`Paired data.`),
    mc(3, r`A t test with $n = 8$ is planned, and the data's dot plot shows a strong outlier. What should you do?`, ["Proceed normally", "Be cautious: the Normal condition is questionable, so the P-value may be unreliable", "Use z instead", "Double the sample"], 1, ["A t procedure with n < 30 needs the data to look roughly symmetric with no outliers.", "Here n = 8 and there's a strong outlier. Is the Normal/Large Sample condition clearly met?"], r`Small samples need roughly symmetric data without outliers.`, "review"),
  ],
});
