import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sampling-distribution-means",
  title: "Sampling distributions for sample means",
  summary: "Describe the sampling distribution of x̄ (mean μ, standard deviation σ/√n, shape normal or approximately normal by the CLT) and use it to find probabilities about sample means.",
  minutes: 25,
  objectives: [
    "State the mean and standard deviation of x̄ and the 10% condition.",
    "Decide whether x̄ is normal, approximately normal or neither.",
    "Compute probabilities about x̄ with z-scores.",
  ],
  concepts: [
    { slug: "sampling-distributions", name: "Sampling distributions", description: "The distribution of a statistic's values over all possible samples of the same size.", subject: "subj_math" },
  ],
  formulas: ["z-score"],
  blocks: [
    def("Sampling distribution of x̄", r`Mean $\mu_{\bar{x}} = \mu$; standard deviation $\sigma_{\bar{x}} = \frac{\sigma}{\sqrt{n}}$ when $n \le 10\%$ of the population. Shape: normal if the population is normal; approximately normal if $n \ge 30$ (CLT).`),
    example(r`Adult men's heights are normal with $\mu = 170$ cm and $\sigma = 10$ cm. Find $P(\bar{x} > 173)$ for 25 men.`, [
      [r`\sigma_{\bar{x}} = \frac{10}{5} = 2`, ""],
      [r`z = \frac{173 - 170}{2} = 1.5`, ""],
      [r`P(Z > 1.5) \approx 0.067`, "Compare: one man taller than 173 cm has probability about 0.38."],
    ]),
    callout("tip", "Individuals vs averages", r`Averages vary less than individuals. A single value 3 cm above average is common; a sample mean 3 cm above average is unusual.`),
    callout("application", "Where this shows up", r`Elevator capacity limits are set using the distribution of the mean weight of a group of riders.`),
    activity("sampling-distribution-lab", { title: "Heights: averages vary less than individuals", params: { stat: "mean", shape: "normal", mu1: 170, sigma1: 10, n1: 25, cutoff: 173, direction: "greater" } }),
    activity("sampling-distribution-lab", {
      title: "Walkthrough: center, spread and shape of x̄",
      steps: [
        { title: "σ/√n", body: "Samples of 25 heights: x̄ has mean 170 and SD 10/5 = 2. P(x̄ > 173) = P(Z > 1.5) ≈ 0.067.", params: { stat: "mean", shape: "normal", mu1: 170, sigma1: 10, n1: 25, cutoff: 173, direction: "greater" } },
        { title: "A skewed population, small n", body: "From a strongly skewed population, means of 5 values are still skewed.", params: { stat: "mean", shape: "skewed", mu1: 50, sigma1: 20, n1: 5, cutoff: 60, direction: "greater" } },
        { title: "Central limit theorem", body: "With n = 40 the same skewed population gives a nearly normal distribution of x̄.", params: { stat: "mean", shape: "skewed", mu1: 50, sigma1: 20, n1: 40, cutoff: 55, direction: "greater" } },
      ],
    }, "watch"),
  ],
  questions: [
    num(1, r`$\sigma = 20$, $n = 100$. Find $\sigma_{\bar{x}}$.`, 2, {}, ["The standard deviation of $\\bar{x}$ is $\\frac{\\sigma}{\\sqrt{n}}$.", "$\\sqrt{100} = 10$, so compute $\\frac{20}{10}$."], r`$\frac{20}{10} = 2$.`),
    num(2, r`$\mu = 50$, $\sigma = 8$, $n = 16$, population normal. Find $P(\bar{x} < 47)$ to three decimal places.`, 0.067, { tolerance: 0.002 }, ["$\\sigma_{\\bar{x}} = \\frac{\\sigma}{\\sqrt{n}} = \\frac{8}{4} = 2$.", "$z = \\frac{47 - 50}{2}$; find the area to the left of that z."], r`$z = -1.5$, $P \approx 0.067$.`),
    mc(2, r`A population is skewed and $n = 10$. The sampling distribution of $\bar{x}$ is…`, ["normal", "approximately normal", "not necessarily normal", "uniform"], 2, ["The sampling distribution of $\\bar{x}$ is normal if the population is normal, and approximately normal if n is large (n ≥ 30).", "Here the population is skewed and n = 10. Does either condition hold?"], r`Neither the population is normal nor $n \ge 30$.`),
    mc(3, r`To cut $\sigma_{\bar{x}}$ to one third, multiply the sample size by…`, ["3", "6", "9", "1/3"], 2, ["$\\sigma_{\\bar{x}} = \\frac{\\sigma}{\\sqrt{n}}$, so it shrinks with $\\sqrt{n}$, not n.", "To cut $\\sigma_{\\bar{x}}$ to one third, $\\sqrt{n}$ must become 3 times as large. What must n be multiplied by for that?"], r`$\sqrt{9} = 3$.`, "review"),
  ],
});
