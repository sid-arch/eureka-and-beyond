import { activity, callout, def, example, lesson, mc, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "simplifying-rational-expressions",
  title: "Simplifying rational expressions",
  summary: "Simplify rational expressions by factoring and canceling common factors, and state the values excluded from the domain.",
  minutes: 25,
  objectives: [
    "Identify excluded values of a rational expression.",
    "Simplify by factoring numerator and denominator and canceling common factors.",
    "Recognize opposite factors such as (a − b) and (b − a).",
  ],
  concepts: [
    { slug: "rational-expressions", name: "Rational expressions", description: "Ratios of polynomials, defined where the denominator is not zero.", subject: "subj_math" },
  ],
  blocks: [
    def("Rational expression", r`A ratio $\frac{P(x)}{Q(x)}$ of polynomials. It is undefined where $Q(x) = 0$; those values are excluded from the domain.`),
    example(r`Simplify $\dfrac{x^2 - 9}{x^2 + 5x + 6}$`, [
      [r`\frac{(x - 3)(x + 3)}{(x + 2)(x + 3)}`, "Factor both."],
      [r`\frac{x - 3}{x + 2},\quad x \ne -2,\ -3`, "Cancel the common factor; keep both excluded values from the original."],
    ]),
    example(r`Simplify $\dfrac{4 - x}{x^2 - 16}$`, [
      [r`\frac{-(x - 4)}{(x - 4)(x + 4)}`, r`$4 - x = -(x - 4)$.`],
      [r`-\frac{1}{x + 4},\quad x \ne \pm 4`, ""],
    ]),
    callout("warning", "Cancel factors, never terms", r`In $\frac{x + 5}{x}$ nothing cancels: the $x$ in the numerator is a term, not a factor. Only factors of the entire numerator and denominator can be divided out.`),
    callout("application", "Where this shows up", r`Average cost $\frac{C(x)}{x}$, rates of work, and lens and circuit formulas are rational expressions; simplifying makes them easier to evaluate and analyze.`),
    activity("rational-holes", {"title": "Cancel common factors, keep the excluded values", "params": {"degN": 2, "degD": 2, "n1": 1, "n2": -2, "d1": 1, "d2": 3}, "steps": [{"title": "Excluded values", "body": "(x − 1)(x + 2)/((x − 1)(x − 3)) is undefined at x = 1 and x = 3.", "params": {"degN": 2, "degD": 2, "n1": 1, "n2": -2, "d1": 1, "d2": 3}}, {"title": "Cancel and keep the hole", "body": "It simplifies to (x + 2)/(x − 3) with x ≠ 1: the graph has a hole at x = 1.", "params": {"degN": 2, "degD": 2, "n1": 1, "n2": -2, "d1": 1, "d2": 3}}, {"title": "Nothing cancels", "body": "(x − 2)/(x + 1): no common factor, so the expression is already simplest.", "params": {"degN": 1, "degD": 1, "n1": 2, "d1": -1}}, {"title": "Opposite factors", "body": "(2 − x)/(x − 2) = −1: set k = −1 to model the minus sign, and see a constant graph with a hole.", "params": {"degN": 1, "degD": 1, "n1": 2, "d1": 2, "k": -1}}]}),
  ],
  questions: [
    short(1, r`Simplify $\dfrac{6x^3}{9x}$ for $x \ne 0$. Use the format 2x^2/3.`, ["2x^2/3", "(2/3)x^2"], ["Simplify the numbers and the powers of x separately.", "Reduce $\\frac{6}{9}$, and use $\\frac{x^3}{x} = x^{3-1}$."], r`$\frac{2x^2}{3}$.`),
    short(2, r`Simplify $\dfrac{x^2 - 4x}{x^2 - 16}$. Use the format x/(x+4).`, ["x/(x+4)"], ["Factor top and bottom: pull out x on top, and use a difference of squares on the bottom.", "You get $\\frac{x(x - 4)}{(x - 4)(x + 4)}$. Which factor cancels?"], r`$\frac{x(x - 4)}{(x - 4)(x + 4)} = \frac{x}{x + 4}$.`),
    short(2, r`Simplify $\dfrac{x^2 + x - 12}{x^2 - 9}$.`, ["(x+4)/(x+3)"], ["Factor the numerator as a trinomial and the denominator as a difference of squares.", "$x^2 + x - 12 = (x + 4)(x - 3)$ and $x^2 - 9 = (x - 3)(x + 3)$. Cancel the shared factor."], r`$\frac{(x + 4)(x - 3)}{(x - 3)(x + 3)} = \frac{x + 4}{x + 3}$.`),
    mc(2, r`Which values are excluded from $\dfrac{x + 1}{x^2 - 5x + 6}$?`, ["−1", "2 and 3", "−2 and −3", "none"], 1, ["Excluded values make the denominator zero.", "Factor $x^2 - 5x + 6$: two numbers multiply to 6 and add to −5. Set each factor to zero."], r`$(x - 2)(x - 3) = 0$ at 2 and 3.`),
    short(3, r`Simplify $\dfrac{5 - x}{x^2 - 25}$. Use the format -1/(x+5).`, ["-1/(x+5)"], ["Factor the bottom as a difference of squares, $(x - 5)(x + 5)$.", "Rewrite the top as $5 - x = -(x - 5)$ so it matches a factor below.", "Cancel $x - 5$, keeping the −1 that you pulled out of the numerator."], r`$\frac{-(x - 5)}{(x - 5)(x + 5)} = -\frac{1}{x + 5}$.`, "review"),
  ],
});
