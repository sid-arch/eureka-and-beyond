import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "chain-rule",
  title: "The Chain Rule",
  summary: "Differentiate compositions with the Chain Rule, identify inner and outer functions, and use it with tables, graphs and other rules.",
  minutes: 30,
  objectives: [
    "Identify the inner and outer functions of a composition.",
    "Apply d/dx f(g(x)) = f′(g(x))·g′(x), including repeated use.",
    "Use the Chain Rule with tables of values.",
  ],
  concepts: [
    { slug: "derivatives", name: "Derivatives", description: "The instantaneous rate of change of a function; the slope of its tangent line.", subject: "subj_math" },
  ],
  formulas: ["chain-rule"],
  blocks: [
    def("Chain Rule", r`If $y = f(u)$ and $u = g(x)$, then $\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx}$, that is, $\frac{d}{dx}f(g(x)) = f'(g(x))\,g'(x)$: the derivative of the outside, evaluated at the inside, times the derivative of the inside.`),
    example(r`Common patterns`, [
      [r`\frac{d}{dx}(3x + 1)^5 = 5(3x + 1)^4 \cdot 3`, ""],
      [r`\frac{d}{dx}\sin(x^2) = \cos(x^2) \cdot 2x`, ""],
      [r`\frac{d}{dx}e^{-2x} = -2e^{-2x}`, ""],
      [r`\frac{d}{dx}\ln(x^2 + 1) = \frac{2x}{x^2 + 1}`, ""],
    ]),
    example(r`$h(x) = f(g(x))$ with $g(1) = 3$, $g'(1) = 2$, $f'(3) = -4$`, [
      [r`h'(1) = f'(g(1)) \cdot g'(1) = f'(3) \cdot 2`, ""],
      [r`= -8`, ""],
    ]),
    example(r`$\frac{d}{dx}\cos^3(2x) = \frac{d}{dx}[\cos(2x)]^3$`, [
      [r`3\cos^2(2x) \cdot (-\sin 2x) \cdot 2`, "Three layers: cube, cosine, 2x."],
      [r`= -6\cos^2(2x)\sin(2x)`, ""],
    ]),
    callout("application", "Where this shows up", r`If air temperature changes with altitude and a balloon's altitude changes with time, the rate the balloon's thermometer changes is (°C per meter) × (meters per second).`),
    activity("chain-rule-links", {"title": "Follow a small step through the composition", "params": {"case": "sinx2", "x": 0.8, "dx": 0.1}, "steps": [{"title": "Two stretches", "body": "For sin(x²), a step in x is stretched by du/dx = 2x into a step in u, then by dy/du = cos u into a step in y.", "params": {"case": "sinx2", "x": 0.8, "dx": 0.1}}, {"title": "Smaller steps", "body": "As Δx shrinks, Δy/Δx gets closer to cos(x²)·2x, the Chain Rule value.", "params": {"case": "sinx2", "x": 0.8, "dx": 0.01}}, {"title": "A shrink and a flip", "body": "For e^(−2x) the inner step is multiplied by −2: the u-interval is flipped and doubled.", "params": {"case": "exp", "x": 0, "dx": 0.1}}, {"title": "Logarithm outside", "body": "ln(x² + 1): dy/dx = (1/(x² + 1))·2x. At x = 1 that is 1.", "params": {"case": "log", "x": 1, "dx": 0.05}}]}),
  ],
  questions: [
    num(1, r`Find $\frac{d}{dx}\sqrt{x^2 + 9}$ at $x = 4$.`, 0.8, { tolerance: 0.001 }, ["Chain rule: outer function $\\sqrt{u}$, inner $u = x^2 + 9$.", "The derivative is $\\frac{1}{2\\sqrt{x^2 + 9}} \\cdot 2x = \\frac{x}{\\sqrt{x^2 + 9}}$. At $x = 4$, $\\sqrt{16 + 9} = 5$."], r`$\frac{x}{\sqrt{x^2 + 9}} = \frac{4}{5}$.`),
    num(2, r`$g(2) = 5$, $g'(2) = -3$, $f'(5) = 2$. Find $(f \circ g)'(2)$.`, -6, {}, ["Chain rule: $(f \\circ g)'(2) = f'(g(2)) \\cdot g'(2)$.", "$g(2) = 5$, so you need $f'(5) \\cdot g'(2) = 2 \\cdot (-3)$."], r`$f'(5)g'(2) = -6$.`),
    mc(2, r`$\frac{d}{dx}e^{\sin x}$ is…`, [r`$e^{\sin x}$`, r`$e^{\cos x}$`, r`$\cos x\, e^{\sin x}$`, r`$\sin x\, e^{\sin x - 1}$`], 2, ["Outer function $e^u$, inner function $u = \\sin x$.", "Differentiate the outside (it stays $e^{\\sin x}$) and multiply by the derivative of the inside."], r`Outside $e^u$, inside $\sin x$.`),
    num(3, r`Find $\frac{d}{dx}\ln(\cos x)$ at $x = \frac{\pi}{4}$.`, -1, {}, ["Chain rule: $\\frac{d}{dx}\\ln u = \\frac{u'}{u}$ with $u = \\cos x$.", "The derivative is $\\frac{-\\sin x}{\\cos x} = -\\tan x$. What is $\\tan\\frac{\\pi}{4}$?"], r`$\frac{-\sin x}{\cos x} = -\tan x = -1$.`, "review"),
  ],
});
