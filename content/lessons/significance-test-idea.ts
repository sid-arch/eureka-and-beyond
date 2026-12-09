import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "significance-test-idea",
  title: "The idea of a significance test",
  summary: "State null and alternative hypotheses, interpret a P-value as the probability of results at least as extreme if the null is true, and draw conclusions using a significance level.",
  minutes: 30,
  objectives: [
    "Write hypotheses H₀ and Hₐ about a parameter.",
    "Interpret a P-value in context.",
    "Make and state a conclusion by comparing the P-value with α.",
  ],
  concepts: [
    { slug: "significance-tests", name: "Significance tests", description: "Procedures that use sample data to weigh evidence against a claim about a population parameter.", subject: "subj_math" },
  ],
  formulas: ["z-score"],
  blocks: [
    def("Hypotheses", r`The null hypothesis $H_0$ is the claim of "no effect" or "no difference," such as $p = 0.5$. The alternative $H_a$ is what we're looking for evidence of, such as $p > 0.5$. Hypotheses are always about parameters.`),
    def("P-value", r`Assuming $H_0$ is true, the P-value is the probability of getting a statistic at least as extreme as the one observed. Small P-values are evidence against $H_0$.`),
    def("Conclusions", r`Choose a significance level $\alpha$ (often 0.05) in advance. If P-value $< \alpha$, reject $H_0$: there is convincing evidence for $H_a$. Otherwise, fail to reject $H_0$: the evidence isn't convincing. We never "accept" $H_0$.`),
    example(r`Is a coin biased toward heads? 100 flips give 61 heads.`, [
      [r`H_0: p = 0.5,\ H_a: p > 0.5`, ""],
      [r`\text{SD of } \hat{p} \text{ under } H_0 = \sqrt{\tfrac{0.5 \cdot 0.5}{100}} = 0.05`, ""],
      [r`z = \frac{0.61 - 0.5}{0.05} = 2.2,\ \text{P-value} = P(Z \ge 2.2) \approx 0.014`, ""],
      [r`0.014 < 0.05 \Rightarrow \text{reject } H_0`, "Convincing evidence the coin favors heads."],
    ]),
    callout("warning", "What a P-value is not", r`A P-value of 0.014 doesn't mean there's a 1.4% chance $H_0$ is true. It's the chance of data this extreme if $H_0$ were true.`),
    callout("application", "Where this shows up", r`Drug trials, A/B tests on websites, and quality audits all use significance tests to decide whether an observed difference is bigger than chance alone would produce.`),
    activity("significance-test-lab", { title: "Is the coin biased? Simulate flips assuming it's fair", params: { test: "one-prop", p0: 0.5, n1: 100, x1: 61, tail: "greater", alpha: 0.05 } }),
    activity("significance-test-lab", {
      title: "Walkthrough: from evidence to a P-value",
      steps: [
        { title: "61 heads in 100", body: "If the coin is fair, p̂ varies around 0.5 with SD 0.05. 61 heads is z = 2.2; the P-value 0.014 is the shaded tail.", params: { test: "one-prop", p0: 0.5, n1: 100, x1: 61, tail: "greater", alpha: 0.05 } },
        { title: "55 heads", body: "z = 1: results this extreme happen about 16% of the time with a fair coin. Not convincing.", params: { test: "one-prop", p0: 0.5, n1: 100, x1: 55, tail: "greater", alpha: 0.05 } },
        { title: "Same proportion, more flips", body: "550 heads in 1000 flips is the same p̂ = 0.55, but now z ≈ 3.2 and P ≈ 0.0008.", params: { test: "one-prop", p0: 0.5, n1: 1000, x1: 550, tail: "greater", alpha: 0.05 } },
      ],
    }, "watch"),
  ],
  questions: [
    mc(1, r`A company claims 90% of customers are satisfied; you suspect fewer are. The alternative hypothesis is…`, [r`$p = 0.9$`, r`$p > 0.9$`, r`$p < 0.9$`, r`$\hat{p} < 0.9$`], 2, ["Hypotheses are always about the population parameter p, not the sample statistic $\\hat{p}$.", "The alternative hypothesis states what you suspect. Do you suspect the true proportion is above or below 0.9?"], r`$H_a$ states what you're seeking evidence for, about the parameter $p$.`),
    mc(2, r`P-value = 0.08 and $\alpha = 0.05$. The conclusion is…`, ["Reject H₀", "Fail to reject H₀", "Accept H₀", "Accept Hₐ"], 1, ["Compare the P-value with α: reject $H_0$ only when the P-value is less than α.", "Is 0.08 less than 0.05? Then decide what that says about the evidence against $H_0$."], r`$0.08 > 0.05$: the evidence isn't convincing at that level.`),
    num(2, r`Under $H_0: p = 0.5$ with $n = 100$, a sample gives $\hat{p} = 0.58$. Find $z$.`, 1.6, { tolerance: 0.001 }, ["Use $z = \\frac{\\hat{p} - p_0}{\\sqrt{p_0(1-p_0)/n}}$, with the standard error built from $p_0$.", "Standard error $= \\sqrt{0.5 \\cdot 0.5/100} = 0.05$. Compute $\\frac{0.58 - 0.5}{0.05}$."], r`$\frac{0.58 - 0.5}{0.05} = 1.6$.`),
    mc(3, r`A P-value of 0.003 means…`, ["H₀ has a 0.3% chance of being true", "If H₀ were true, results this extreme would happen about 0.3% of the time", "The effect is large", "The sample is biased"], 1, ["A P-value is computed assuming $H_0$ is true.", "Use that idea: a P-value isn't the chance that $H_0$ is true. What does a tiny value say about how often results like these would occur under $H_0$?"], r`The P-value is computed assuming $H_0$ is true; it says nothing directly about effect size.`, "review"),
  ],
});
