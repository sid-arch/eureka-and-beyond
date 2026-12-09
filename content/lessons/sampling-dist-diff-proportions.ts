import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sampling-dist-diff-proportions",
  title: "Sampling distributions for differences in sample proportions",
  summary: "Describe the sampling distribution of p̂₁ − p̂₂ from independent samples: its center, its standard deviation from adding variances, and when it is approximately normal.",
  minutes: 25,
  objectives: [
    "State the mean of p̂₁ − p̂₂.",
    "Compute its standard deviation √(p₁(1 − p₁)/n₁ + p₂(1 − p₂)/n₂).",
    "Check the Large Counts condition in both groups and find probabilities.",
  ],
  concepts: [
    { slug: "sampling-distributions", name: "Sampling distributions", description: "The distribution of a statistic's values over all possible samples of the same size.", subject: "subj_math" },
  ],
  blocks: [
    def("The distribution", r`For independent random samples: mean $p_1 - p_2$; standard deviation $\sqrt{\frac{p_1(1 - p_1)}{n_1} + \frac{p_2(1 - p_2)}{n_2}}$ (variances add); approximately normal if $n_1p_1$, $n_1(1 - p_1)$, $n_2p_2$, $n_2(1 - p_2)$ are all at least 10.`),
    example(r`60% of city A residents and 50% of city B residents support a plan. Random samples: 100 from A, 150 from B.`, [
      [r`\text{mean} = 0.6 - 0.5 = 0.1`, ""],
      [r`\text{SD} = \sqrt{\tfrac{0.24}{100} + \tfrac{0.25}{150}} = \sqrt{0.004067} \approx 0.0638`, ""],
      [r`P(\hat{p}_A - \hat{p}_B < 0) = P\left(Z < \tfrac{-0.1}{0.0638}\right) = P(Z < -1.57) \approx 0.058`, "About a 6% chance the samples show B ahead."],
    ]),
    callout("application", "Where this shows up", r`Comparing two polls, two treatment groups or two web designs always involves a difference of proportions and its variability.`),
    activity("sampling-distribution-lab", { title: "Two cities: the difference of two sample proportions", params: { stat: "diffProps", p1: 0.6, n1: 100, p2: 0.5, n2: 150, cutoff: 0, direction: "less" } }),
    activity("sampling-distribution-lab", {
      title: "Walkthrough: center, spread and shape of p̂₁ − p̂₂",
      steps: [
        { title: "The example", body: "Mean 0.6 − 0.5 = 0.1, SD √(0.24/100 + 0.25/150) ≈ 0.0638. P(p̂A − p̂B < 0) ≈ 0.058.", params: { stat: "diffProps", p1: 0.6, n1: 100, p2: 0.5, n2: 150, cutoff: 0, direction: "less" } },
        { title: "Large counts fail", body: "With p₂ = 0.05 and n₂ = 40, n₂p₂ = 2: the simulated distribution is lumpy and skewed, so the normal model is poor.", params: { stat: "diffProps", p1: 0.1, n1: 40, p2: 0.05, n2: 40, cutoff: 0, direction: "less" } },
      ],
    }, "watch"),
  ],
  questions: [
    num(1, r`$p_1 = 0.7$, $p_2 = 0.55$. Find the mean of $\hat{p}_1 - \hat{p}_2$.`, 0.15, { tolerance: 0.001 }, ["The mean of $\\hat{p}_1 - \\hat{p}_2$ is $p_1 - p_2$.", "Compute $0.7 - 0.55$."], r`$0.7 - 0.55 = 0.15$.`),
    num(2, r`$p_1 = p_2 = 0.5$, $n_1 = n_2 = 100$. Find the SD of $\hat{p}_1 - \hat{p}_2$ to four decimal places.`, 0.0707, { tolerance: 0.0002 }, ["Use $\\sigma = \\sqrt{\\frac{p_1(1-p_1)}{n_1} + \\frac{p_2(1-p_2)}{n_2}}$.", "Each term is $\\frac{0.5 \\cdot 0.5}{100} = 0.0025$. Take $\\sqrt{0.0025 + 0.0025}$ and round to four decimal places."], r`$\sqrt{0.0025 + 0.0025} = \sqrt{0.005} \approx 0.0707$.`),
    mc(2, r`Why do the variances add for a difference?`, ["Because p₁ > p₂", "Because the samples are independent, and both sources of variability remain", "They don't", "Because n is large"], 1, ["Think about where the variability in $\\hat{p}_1 - \\hat{p}_2$ comes from.", "Each sample proportion varies on its own. When the samples are independent, does subtracting cancel either source of variation?"], r`The variance of a difference of independent variables is the sum of variances.`),
    mc(3, r`$n_1 = 40$, $p_1 = 0.1$; $n_2 = 200$, $p_2 = 0.3$. Is the normal model reasonable?`, ["Yes", "No: n₁p₁ = 4 < 10", "No: n₂p₂ < 10", "Only if p₁ = p₂"], 1, ["The normal model needs Large Counts in both groups: $np \\ge 10$ and $n(1-p) \\ge 10$.", "Compute $n_1p_1 = 40(0.1)$ and $n_2p_2 = 200(0.3)$. Which, if any, is below 10?"], r`One group fails the Large Counts condition.`, "review"),
  ],
});
