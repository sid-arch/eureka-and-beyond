import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "confidence-intervals-mean",
  title: "Confidence intervals for a mean",
  summary: "Construct and interpret a t interval for a population mean, use t distributions with n − 1 degrees of freedom, and check the conditions.",
  minutes: 30,
  objectives: [
    "Explain why we use t* instead of z* when σ is unknown.",
    "Compute x̄ ± t*·s/√n with n − 1 degrees of freedom.",
    "Check the Random, 10% and Normal/Large Sample conditions.",
  ],
  concepts: [
    { slug: "confidence-intervals", name: "Confidence intervals", description: "Intervals of plausible values for a population parameter, built from sample data with a stated confidence level.", subject: "subj_math" },
  ],
  blocks: [
    def("t distributions", r`When we estimate $\sigma$ with the sample SD $s$, the standardized statistic follows a $t$ distribution with $n - 1$ degrees of freedom. It's bell-shaped like the normal but with heavier tails, so $t^* > z^*$; as $n$ grows it approaches the normal.`),
    def("The interval", r`$\bar{x} \pm t^*\frac{s}{\sqrt{n}}$. Conditions: Random; $n \le 10\%$ of the population; and the population is approximately normal, or $n \ge 30$, or the sample shows no strong skew or outliers.`),
    example(r`A random sample of 16 batteries lasts a mean of 52 hours with $s = 8$. Build a 95% interval.`, [
      [r`df = 15,\ t^* = 2.131`, "From a t table or technology."],
      [r`SE = \frac{8}{\sqrt{16}} = 2`, ""],
      [r`52 \pm 2.131(2) = 52 \pm 4.26`, ""],
      [r`(47.7,\ 56.3) \text{ hours}`, "We are 95% confident the true mean battery life is in this interval."],
    ]),
    callout("tip", "Width depends on three things", r`Larger confidence → wider. Larger $s$ → wider. Larger $n$ → narrower (by a factor of $\sqrt{n}$).`),
    callout("application", "Where this shows up", r`Manufacturers estimate mean product lifetimes, and researchers report mean blood pressure changes, with t intervals.`),
    activity("ci-capture", { title: "Battery life: t intervals for a mean", params: { kind: "mean", mu: 52, sigma: 8, n: 16, conf: 0.95 } }),
    activity("ci-capture", {
      title: "Walkthrough: why t and not z",
      steps: [
        { title: "t intervals work", body: "Samples of 16 batteries: x̄ ± 2.131·s/√16. About 95% of the intervals capture μ = 52.", params: { kind: "mean", mu: 52, sigma: 8, n: 16, conf: 0.95, useZ: false } },
        { title: "z* with s falls short", body: "Using z* = 1.96 with s ignores how much s varies: with n = 5 the capture rate drops to around 88%.", params: { kind: "mean", mu: 52, sigma: 8, n: 5, conf: 0.95, useZ: true } },
        { title: "Larger n", body: "With n = 64 the intervals are about half as wide as with 16 (√64 = 2√16).", params: { kind: "mean", mu: 52, sigma: 8, n: 64, conf: 0.95 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(1, r`Find the standard error $\frac{s}{\sqrt{n}}$ for $s = 10$ and $n = 25$.`, 2, {}, ["Substitute into $\\frac{s}{\\sqrt{n}}$.", "$\\sqrt{25} = 5$, so compute $\\frac{10}{5}$."], r`$\frac{10}{5} = 2$.`),
    mc(2, r`For the same confidence level, $t^*$ with 5 degrees of freedom is…`, [r`smaller than $z^*$`, r`larger than $z^*$`, r`equal to $z^*$`, "negative"], 1, ["t distributions have heavier tails than the standard normal, especially with few degrees of freedom.", "With heavier tails, do you need to go farther out or less far to capture the same middle area?"], r`Heavier tails mean larger critical values.`),
    num(2, r`A 95% t interval uses $t^* = 2.064$, $\bar{x} = 30$ and $SE = 1.5$. Find the upper bound to two decimal places.`, 33.1, { tolerance: 0.01 }, ["The upper bound is $\\bar{x} + t^* \\cdot SE$.", "Compute $30 + 2.064(1.5)$ and round to two decimal places."], r`$30 + 2.064(1.5) = 33.096 \approx 33.10$.`),
    mc(3, r`A sample of 12 has a strongly skewed dot plot with an outlier. Is a t interval appropriate?`, ["Yes, always", "No: the Normal/Large Sample condition isn't met", "Yes, because n < 30", "Only at 99% confidence"], 1, ["A t interval needs the Normal/Large Sample condition: n ≥ 30, or a roughly symmetric sample with no outliers.", "Here n = 12, under 30. Does a strongly skewed dot plot with an outlier meet the condition?"], r`With a small sample, strong skew and outliers make the t procedure unreliable.`, "review"),
  ],
});
