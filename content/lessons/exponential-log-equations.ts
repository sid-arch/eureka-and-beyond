import { activity, callout, example, lesson, num, short, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "exponential-log-equations",
  title: "Solving exponential and logarithmic equations",
  summary: "Solve exponential equations with common bases or logarithms, solve logarithmic equations by exponentiating, and check domain restrictions.",
  minutes: 30,
  objectives: [
    "Solve exponential equations by rewriting with a common base or by taking logarithms.",
    "Solve logarithmic equations by rewriting in exponential form.",
    "Reject extraneous solutions that make a log argument nonpositive, and solve doubling-time problems.",
  ],
  concepts: [
    { slug: "logarithms", name: "Logarithms", description: "Exponents: log_b x is the power of b that gives x.", subject: "subj_math" },
  ],
  formulas: ["log-properties", "continuous-growth"],
  blocks: [
    text(r`To solve for an unknown exponent, take a logarithm of both sides; the power rule brings the exponent down. To solve for something inside a logarithm, rewrite in exponential form.`),
    example(r`Solve $8^{x + 1} = 32$`, [
      [r`2^{3(x + 1)} = 2^5`, "Common base 2."],
      [r`3x + 3 = 5 \Rightarrow x = \tfrac{2}{3}`, ""],
    ]),
    example(r`Solve $5 \cdot 3^{x} = 80$`, [
      [r`3^x = 16`, "Isolate the power."],
      [r`x = \frac{\ln 16}{\ln 3} \approx 2.524`, "Take ln of both sides."],
    ]),
    example(r`How long does money take to double at 6% compounded continuously?`, [
      [r`2 = e^{0.06t}`, ""],
      [r`t = \frac{\ln 2}{0.06} \approx 11.55 \text{ years}`, "The 'rule of 70': about 70 ÷ 6."],
    ]),
    example(r`Solve $\log_2 x + \log_2(x - 2) = 3$`, [
      [r`\log_2[x(x - 2)] = 3 \Rightarrow x^2 - 2x = 8`, ""],
      [r`(x - 4)(x + 2) = 0`, ""],
      [r`x = 4`, "x = −2 is extraneous: log₂(−2) is undefined."],
    ]),
    callout("application", "Where this shows up", r`Carbon dating, half-life calculations, how long until a loan doubles, and when a population reaches a target all require solving for an exponent.`),
    activity("graph-solve", {"title": "Solve exponential and log equations by graphing both sides", "params": {"mode": "exp", "base": 2, "c": 10}, "steps": [{"title": "Take logs", "body": "2ˣ = 10: x = log 10 / log 2 ≈ 3.32, where the curve meets the line y = 10.", "params": {"mode": "exp", "base": 2, "c": 10}}, {"title": "Doubling time", "body": "1.05ᵗ = 2 asks when 5% growth doubles: t = ln 2 / ln 1.05 ≈ 14.2.", "params": {"mode": "exp", "base": 1.05, "c": 2}}, {"title": "Log equation", "body": "log x + log(x − 3) = 1 becomes x(x − 3) = 10, with candidates 5 and −2.", "params": {"mode": "log", "la": 3, "lc": 10}}, {"title": "Reject the extraneous one", "body": "x = −2 lies only on the dashed condensed curve: log(−2) is undefined, so only x = 5 works.", "params": {"mode": "log", "la": 3, "lc": 10}}]}),
  ],
  questions: [
    num(1, r`Solve $2^{x} = 64$.`, 6, {}, ["Write 64 as a power of 2.", "Keep doubling from 2 until you reach 64 and count the factors of 2."], r`6.`),
    num(2, r`Solve $9^{x} = 27$. Enter a decimal or fraction.`, 1.5, {}, ["Write both sides as powers of the same base, 3.", "$9^x = (3^2)^x = 3^{2x}$ and $27 = 3^3$. Set the exponents equal and solve."], r`$x = 1.5$.`),
    num(2, r`Solve $4e^{x} = 20$ to three decimals.`, 1.609, { tolerance: 0.0006 }, ["Isolate $e^x$ first by dividing both sides by 4.", "From $e^x = 5$, take the natural log of both sides and evaluate $\\ln 5$ on a calculator."], r`$x = \ln 5 \approx 1.609$.`),
    num(2, r`Solve $\log_3(2x + 1) = 4$.`, 40, {}, ["Rewrite the log equation in exponential form: $\\log_3 A = 4$ means $A = 3^4$.", "Solve $2x + 1 = 81$."], r`$x = 40$.`),
    num(3, r`A sample decays as $A = 500e^{-0.0231t}$. When is it 250 (its half-life)? Round to the nearest tenth.`, 30, { tolerance: 0.06 }, ["Set $A = 250$ and divide by 500: $e^{-0.0231t} = 0.5$.", "Take $\\ln$ of both sides: $-0.0231t = \\ln 0.5$, so $t = \\frac{\\ln 2}{0.0231}$. Evaluate and round."], r`$0.6931 / 0.0231 \approx 30.0$.`, "review"),
    short(3, r`Solve $\log(x) + \log(x - 3) = 1$. Enter the valid solution.`, ["5", "x=5"], ["Combine the logs with the product rule: $\\log[x(x - 3)] = 1$.", "Rewrite in exponential form: $x^2 - 3x = 10$. Rearrange and factor.", "Reject any root that makes $x$ or $x - 3$ negative, since logs need positive inputs."], r`$(x - 5)(x + 2) = 0$; $x = -2$ is extraneous, so $x = 5$.`, "review"),
  ],
});
