import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "product-rule",
  title: "The Product Rule",
  summary: "Differentiate products of functions with (fg)′ = f′g + fg′, including from tables of values, and avoid the common mistake of multiplying derivatives.",
  minutes: 25,
  objectives: [
    "Apply the Product Rule to products of two functions.",
    "Use the Product Rule with values from a table.",
    "Explain why (fg)′ ≠ f′g′.",
  ],
  concepts: [
    { slug: "derivatives", name: "Derivatives", description: "The instantaneous rate of change of a function; the slope of its tangent line.", subject: "subj_math" },
  ],
  formulas: ["derivative-rules"],
  blocks: [
    def("Product Rule", r`$\frac{d}{dx}[f(x)g(x)] = f'(x)g(x) + f(x)g'(x)$.`),
    example(r`$\frac{d}{dx}\left[x^2 \sin x\right]$`, [
      [r`2x \sin x + x^2 \cos x`, ""],
    ]),
    example(r`Where does $y = xe^x$ have a horizontal tangent?`, [
      [r`y' = e^x + xe^x = e^x(1 + x)`, ""],
      [r`e^x > 0 \Rightarrow x = -1`, ""],
    ]),
    example(r`$h(x) = f(x)g(x)$ with $f(2) = 3$, $f'(2) = -1$, $g(2) = 4$, $g'(2) = 5$`, [
      [r`h'(2) = (-1)(4) + (3)(5) = 11`, ""],
    ]),
    callout("warning", "Not the product of derivatives", r`For $x \cdot x = x^2$, multiplying derivatives would give $1 \cdot 1 = 1$, but the derivative is $2x$.`),
    callout("application", "Where this shows up", r`Revenue = price × quantity. If both change over time, the rate of change of revenue uses the Product Rule.`),
    activity("product-rule-area", {"title": "The Product Rule as a growing rectangle", "params": {"case": "xx", "x": 1.5, "dx": 0.3}, "steps": [{"title": "Two strips and a corner", "body": "For x · x, growing x adds two strips of area x·Δx and a tiny corner Δx².", "params": {"case": "xx", "x": 1.5, "dx": 0.3}}, {"title": "Shrink the step", "body": "With a small Δx the corner is negligible: ΔA/Δx ≈ 2x, while f′g′ would give 1.", "params": {"case": "xx", "x": 1.5, "dx": 0.02}}, {"title": "x² sin x", "body": "The strips are sin x·Δ(x²) and x²·Δ(sin x): the derivative is 2x sin x + x² cos x.", "params": {"case": "x2sin", "x": 1, "dx": 0.05}}]}),
    activity("derivative-rules", {"title": "Check the Product Rule on the graph", "params": {"rule": "product", "case": "xex", "a": -1}}),
  ],
  questions: [
    num(1, r`Find $\frac{d}{dx}[x^3 \ln x]$ at $x = 1$.`, 1, {}, ["Use the product rule with $f = x^3$ and $g = \\ln x$: $f'g + fg'$.", "The derivative is $3x^2\\ln x + x^3 \\cdot \\frac{1}{x}$. Evaluate at $x = 1$, remembering $\\ln 1 = 0$."], r`$3x^2\ln x + x^2 = 0 + 1$.`),
    num(2, r`$f(2) = 3$, $f'(2) = -1$, $g(2) = 4$ and $g'(2) = -2$. Find $(fg)'(2)$.`, -10, {}, ["Use $(fg)'(2) = f'(2)g(2) + f(2)g'(2)$.", "Substitute $f(2) = 3$, $f'(2) = -1$, $g(2) = 4$ and $g'(2) = -2$: $(-1)(4) + 3(-2)$."], r`$(-1)(4) + 3(-2) = -10$.`),
    mc(2, r`$\frac{d}{dx}[e^x \cos x]$ is…`, [r`$-e^x \sin x$`, r`$e^x(\cos x - \sin x)$`, r`$e^x(\cos x + \sin x)$`, r`$e^x \cos x$`], 1, ["Product rule with $f = e^x$ and $g = \\cos x$.", "$f' = e^x$ and $g' = -\\sin x$. Write $e^x\\cos x + e^x(-\\sin x)$ and factor out $e^x$."], r`$e^x\cos x + e^x(-\sin x)$.`),
    num(3, r`A store's price is $p = 20$ dollars, falling at 0.5 dollars per week; sales are $q = 300$ items per week, rising by 10 per week. How fast is revenue $pq$ changing, in dollars per week per week?`, 50, { unit: "dollars/week²" }, ["Revenue is $R = pq$, so its rate of change uses the product rule: $R' = p'q + pq'$.", "Here $p = 20$, $p' = -0.5$, $q = 300$, $q' = 10$.", "Compute $(-0.5)(300) + (20)(10)$."], r`$p'q + pq' = (-0.5)(300) + (20)(10) = -150 + 200 = 50$.`, "review"),
  ],
});
