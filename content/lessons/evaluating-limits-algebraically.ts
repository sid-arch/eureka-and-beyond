import { activity, callout, def, example, lesson, num, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "evaluating-limits-algebraically",
  title: "Evaluating limits algebraically",
  summary: "Evaluate limits by direct substitution, factoring, rationalizing and simplifying complex fractions, and find limits at infinity of rational functions.",
  minutes: 30,
  objectives: [
    "Use limit laws and direct substitution.",
    "Resolve 0/0 forms by factoring, rationalizing or simplifying.",
    "Find limits at infinity of rational functions by comparing degrees.",
  ],
  concepts: [
    { slug: "limits", name: "Limits", description: "The value a function approaches as the input approaches a point.", subject: "subj_math" },
  ],
  blocks: [
    def("Direct substitution", r`If $f$ is a polynomial, or a rational function defined at $a$, then $\lim_{x \to a} f(x) = f(a)$. If substitution gives $\frac{0}{0}$, the limit may still exist: simplify first.`),
    example(r`$\lim_{x \to 3} \dfrac{x^2 - 9}{x^2 - 3x}$`, [
      [r`\frac{(x - 3)(x + 3)}{x(x - 3)} = \frac{x + 3}{x}`, "Factor and cancel."],
      [r`\to \tfrac{6}{3} = 2`, ""],
    ]),
    example(r`$\lim_{x \to 0} \dfrac{\sqrt{x + 9} - 3}{x}$`, [
      [r`\frac{(\sqrt{x + 9} - 3)(\sqrt{x + 9} + 3)}{x(\sqrt{x + 9} + 3)} = \frac{1}{\sqrt{x + 9} + 3}`, "Multiply by the conjugate."],
      [r`\to \tfrac{1}{6}`, ""],
    ]),
    def("Limits at infinity", r`For a rational function, compare degrees: numerator lower → 0; equal → ratio of leading coefficients; numerator higher → the function grows without bound. These match horizontal asymptotes.`),
    example(r`$\lim_{x \to \infty} \dfrac{4x^2 - x}{2x^2 + 5}$`, [
      [r`= \tfrac{4}{2} = 2`, "Equal degrees."],
    ]),
    callout("application", "Where this shows up", r`The derivative is defined as a limit of difference quotients, which almost always start as 0/0 and need exactly these algebraic tricks.`),
    activity("limits", {
      title: "Approach a hole from both sides",
      params: { case: "hole" },
    }),
    activity("sign-chart", {
      title: "Limits at infinity: compare degrees",
      params: { a: 2, r1: -2, m1: 1, r2: 3, m2: 0, p: 1, n: 1, rel: ">" },
      steps: [
        { title: "Equal degrees", body: "2(x + 2)/(x − 1): degrees 1 over 1, so y → 2 as x → ±∞.", params: { a: 2, r1: -2, m1: 1, r2: 3, m2: 0, p: 1, n: 1, rel: ">" } },
        { title: "Bigger on top", body: "2(x + 2)(x − 3)/(x − 1): degree 2 over 1, so there is no horizontal asymptote.", params: { a: 2, r1: -2, m1: 1, r2: 3, m2: 1, p: 1, n: 1, rel: ">" } },
        { title: "Bigger on the bottom", body: "2(x + 2)/(x − 1)²: degree 1 over 2, so y → 0.", params: { a: 2, r1: -2, m1: 1, r2: 3, m2: 0, p: 1, n: 2, rel: ">" } },
        { title: "0/0 means a hole", body: "(x + 2)(x − 3)/(x − 3) is 0/0 at x = 3. Cancel the factor: the limit there is 3 + 2 = 5.", params: { a: 1, r1: -2, m1: 1, r2: 3, m2: 1, p: 3, n: 1, rel: ">" } },
      ],
    }),
  ],
  questions: [
    num(1, r`Evaluate $\lim_{x \to 2} (x^3 - 4x + 1)$.`, 1, {}, ["Polynomials are continuous, so you can substitute directly.", "Compute $2^3 - 4(2) + 1$."], r`$8 - 8 + 1 = 1$.`),
    num(2, r`Evaluate $\lim_{x \to -4} \dfrac{x^2 + 7x + 12}{x + 4}$.`, -1, {}, ["Direct substitution gives $\\frac{0}{0}$, so factor the numerator.", "$x^2 + 7x + 12 = (x + 3)(x + 4)$. Cancel, then substitute x = −4."], r`$x + 3 \to -1$.`),
    num(2, r`Evaluate $\lim_{x \to 4} \dfrac{\sqrt{x} - 2}{x - 4}$. Enter a decimal.`, 0.25, {}, ["Substitution gives $\\frac{0}{0}$. Rationalize the numerator.", "Multiply by $\\frac{\\sqrt{x} + 2}{\\sqrt{x} + 2}$; the numerator becomes $x - 4$, which cancels."], r`$\frac{1}{\sqrt{x} + 2} \to \frac{1}{4}$.`),
    num(2, r`Evaluate $\lim_{x \to \infty} \dfrac{3x + 1}{x^2 - 2}$.`, 0, {}, ["For a rational function as x → ∞, compare the degrees of the numerator and denominator.", "The numerator has degree 1 and the denominator degree 2. Divide everything by $x^2$: what happens to each term?"], r`Numerator degree lower: 0.`),
    short(3, r`Evaluate $\lim_{h \to 0} \dfrac{(2 + h)^2 - 4}{h}$.`, ["4"], ["Expand $(2 + h)^2$ and simplify the numerator.", "The numerator is $4h + h^2$. Factor out h, cancel, then let h → 0."], r`4. (This is the slope of $x^2$ at $x = 2$.)`, "review"),
  ],
});
