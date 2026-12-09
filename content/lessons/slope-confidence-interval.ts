import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "slope-confidence-interval",
  title: "Confidence intervals for the slope of a regression model",
  summary: "Construct and interpret a t interval for the true slope β of a population regression line, using b ± t*·SEb with n − 2 degrees of freedom, and check the LINER conditions.",
  minutes: 30,
  objectives: [
    "Distinguish the sample slope b from the population slope β.",
    "Check the conditions: Linear, Independent, Normal, Equal SD, Random.",
    "Compute and interpret b ± t*·SEb with df = n − 2.",
  ],
  concepts: [
    { slug: "regression", name: "Linear regression", description: "Fitting the least-squares line ŷ = a + bx to predict a response variable from an explanatory variable.", subject: "subj_math" },
    { slug: "confidence-intervals", name: "Confidence intervals", description: "Intervals of plausible values for a population parameter, built from sample data with a stated confidence level.", subject: "subj_math" },
  ],
  formulas: ["least-squares-line"],
  blocks: [
    def("Model", r`The population regression line $\mu_y = \alpha + \beta x$ describes the mean response at each $x$. The sample slope $b$ estimates $\beta$, and varies from sample to sample with standard error $SE_b$ (from computer output).`),
    def("Conditions (LINER)", r`Linear: the residual plot shows no pattern. Independent: observations are independent (10% condition when sampling). Normal: responses vary normally about the line (check a histogram of residuals). Equal SD: the residual plot shows no fan shape. Random: random sample or random assignment.`),
    example(r`A random sample of 12 used cars: price drop vs age, $b = 2.4$ (thousand dollars lost per year), $SE_b = 0.8$. Build a 95% interval.`, [
      [r`df = 10,\ t^* = 2.228`, ""],
      [r`2.4 \pm 2.228(0.8) = 2.4 \pm 1.78`, ""],
      [r`(0.62,\ 4.18)`, "We are 95% confident the true mean price drop is between about 620 and 4,180 dollars per year of age."],
    ]),
    callout("tip", "Reading computer output", r`Regression output lists the slope in the row for the explanatory variable: 'Coef' is $b$ and 'SE Coef' is $SE_b$. The value labeled S is the residual standard deviation, not $SE_b$.`),
    callout("application", "Where this shows up", r`Economists report intervals for slopes such as the effect of an extra year of education on earnings.`),
    activity("slope-inference", { title: "Sample many regression lines and build t intervals for β", params: { beta: 2.4, sigma: 9.6, n: 12, conf: 0.95, mode: "interval" } }),
    activity("slope-inference", {
      title: "Walkthrough: what changes the interval",
      steps: [
        { title: "Sample slopes vary", body: "Each sample of 12 cars gives a different slope b. About 95% of the intervals b ± t*·SE capture the true β = 2.4.", params: { beta: 2.4, sigma: 9.6, n: 12, conf: 0.95, mode: "interval" } },
        { title: "More data", body: "With 40 cars the slopes vary much less and the intervals are narrower, yet still capture β about 95% of the time.", params: { beta: 2.4, sigma: 9.6, n: 40, conf: 0.95, mode: "interval" } },
        { title: "Less scatter", body: "When points sit closer to the line (smaller σ), SE of b shrinks and intervals tighten.", params: { beta: 2.4, sigma: 3, n: 12, conf: 0.95, mode: "interval" } },
      ],
    }, "watch"),
  ],
  questions: [
    num(1, r`How many degrees of freedom for slope inference with $n = 20$?`, 18, {}, ["Inference for a regression slope uses df = n − 2.", "Compute 20 − 2."], r`$n - 2 = 18$.`),
    num(2, r`$b = 1.5$, $SE_b = 0.5$, $t^* = 2.145$. Find the upper bound of the interval to three decimal places.`, 2.573, { tolerance: 0.001 }, ["The upper bound is $b + t^* \\cdot SE_b$.", "Compute $1.5 + 2.145(0.5)$ and round to three decimal places."], r`$1.5 + 2.145(0.5) = 2.5725 \approx 2.573$.`),
    mc(2, r`A 95% interval for $\beta$ is (−0.3, 1.2). What does this suggest?`, ["Convincing evidence of a positive slope", "No convincing evidence of a linear relationship; 0 is plausible", "The slope is 0", "The interval is wrong"], 1, ["Check whether 0 is inside the interval. A slope of 0 means no linear relationship.", "The interval runs from −0.3 to 1.2. Is 0 a plausible value of β?"], r`0 is inside the interval.`),
    mc(3, r`A residual plot shows a fan shape. Which condition is violated?`, ["Linear", "Independent", "Normal", "Equal SD"], 3, ["A fan shape means the residuals spread out more as x changes.", "Which condition is about the spread of y around the line staying the same for every x?"], r`The spread of residuals changes with $x$.`, "review"),
  ],
});
