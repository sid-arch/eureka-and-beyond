import { activity, callout, def, example, lesson, mc, short, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "combining-like-terms",
  title: "Combining like terms",
  summary: "Identify like terms and simplify expressions by combining them, including after distributing.",
  minutes: 20,
  objectives: [
    "Identify like terms by their variable parts.",
    "Combine like terms by adding or subtracting their coefficients.",
    "Simplify expressions that require distributing first, including subtracting a group.",
  ],
  concepts: [
    { slug: "like-terms", name: "Like terms", description: "Terms with exactly the same variables raised to the same powers.", subject: "subj_math" },
  ],
  blocks: [
    def("Like terms", r`Terms whose variable parts are identical: same variables, same exponents. $5x$ and $-2x$ are like terms. $3x^2$ and $3x$ are not, and neither are $4xy$ and $4x$. All constants are like terms with each other.`),
    text(r`Combining like terms is the distributive property in reverse: $5x + 3x = (5 + 3)x = 8x$. Think of $x$ as a unit, like "apples": 5 apples plus 3 apples is 8 apples. But 5 apples plus 3 oranges stays $5a + 3o$.`),
    example(r`Simplify $7x + 4 - 2x + 9$`, [
      [r`(7x - 2x) + (4 + 9)`, "Group like terms, keeping each term's sign with it."],
      [r`5x + 13`, ""],
    ]),
    example(r`Simplify $3a^2 - 5a + a^2 + 8a - 6$`, [
      [r`(3a^2 + a^2) + (-5a + 8a) - 6`, r`$a^2$ means $1a^2$.`],
      [r`4a^2 + 3a - 6`, "Write the highest power first by convention."],
    ]),
    example(r`Simplify $5(2y - 3) - (4y - 7)$`, [
      [r`10y - 15 - 4y + 7`, "Distribute 5 and −1. Subtracting the group changes the sign of every term in it."],
      [r`6y - 8`, "Combine: 10y − 4y and −15 + 7."],
    ], r`Check with $y = 2$: $5(1) - (1) = 4$ and $6(2) - 8 = 4$. ✓`),
    callout("warning", "Exponents don't change when combining", r`$4x^2 + 3x^2 = 7x^2$, not $7x^4$. You add the coefficients; the variable part stays the same. Also, $x + x = 2x$, while $x \cdot x = x^2$.`),
    callout("tip", "Check by substituting", r`Pick an easy value like $x = 2$ and evaluate both the original and your simplified expression. If they disagree, there is an error. (If they agree, you are very likely right.)`),
    callout("application", "Where this shows up", r`A rectangle with length $2x + 5$ and width $x - 1$ has perimeter $2(2x + 5) + 2(x - 1) = 4x + 10 + 2x - 2 = 6x + 8$. Simplifying makes formulas easier to use and compare.`),
    activity("algebra-tiles", {"title": "Combine like terms with tiles: 7x + 4 − 2x + 9", "params": {"op": "add", "p2": 0, "p1": 7, "p0": 4, "q2": 0, "q1": -2, "q0": 9}, "steps": [{"title": "Tiles for each term", "body": "7x + 4 and −2x + 9. Long bars are x-terms, small squares are constants, red is negative.", "params": {"stage": "written", "p2": 0, "p1": 7, "p0": 4, "q2": 0, "q1": -2, "q0": 9}}, {"title": "Group like terms", "body": "x-bars go with x-bars and squares with squares. Two positive and two negative x-bars make zero pairs.", "params": {"stage": "grouped", "p2": 0, "p1": 7, "p0": 4, "q2": 0, "q1": -2, "q0": 9}}, {"title": "Simplified", "body": "5x + 13: add the coefficients, keep the variable part.", "params": {"stage": "simplified", "p2": 0, "p1": 7, "p0": 4, "q2": 0, "q1": -2, "q0": 9}}, {"title": "Unlike terms stay apart", "body": "3x² + 2x cannot become 5x³ or 5x²: different shapes never combine.", "params": {"stage": "simplified", "p2": 3, "p1": 2, "p0": 0, "q2": 0, "q1": 0, "q0": 0}}]}),
  ],
  questions: [
    short(1, r`Simplify $9m + 4m - 3m$.`, ["10m"], ["All three terms are like terms; combine their coefficients.", "Compute $9 + 4 - 3$ and keep the $m$."], r`$(9 + 4 - 3)m = 10m$.`),
    short(1, r`Simplify $6x + 5 - 2x - 8$.`, ["4x-3", "-3+4x"], ["Combine the x-terms and the constants separately.", "$6x - 2x$ for the x-terms, and $5 - 8$ for the constants."], r`$4x - 3$.`),
    mc(1, r`Which pair are like terms?`, [r`$3x$ and $3y$`, r`$5x^2$ and $5x$`, r`$-7ab$ and $2ab$`, r`$4$ and $4x$`], 2,
      ["Like terms have identical variable parts, with the same exponents.", "The coefficients don't matter. $x$ and $y$ differ, and $x^2$ and $x$ differ. Which pair matches exactly?"], r`$-7ab$ and $2ab$ both have the variable part $ab$.`),
    short(2, r`Simplify $2p^2 + 3p - 5p^2 + p$.`, ["-3p^2+4p", "4p-3p^2"], [r`$2p^2 - 5p^2 = -3p^2$.`, r`$3p + p = 4p$.`], r`$-3p^2 + 4p$.`),
    short(2, r`Simplify $4(x + 2) + 3(x - 1)$.`, ["7x+5", "5+7x"], ["Distribute both products, then combine like terms.", "$4(x + 2) = 4x + 8$ and $3(x - 1) = 3x - 3$. Now add the x-terms and the constants."], r`$4x + 8 + 3x - 3 = 7x + 5$.`),
    short(2, r`Simplify $8 - (3n - 2)$.`, ["10-3n", "-3n+10"], ["The minus sign in front of the parentheses changes the sign of each term inside.", "$-(3n - 2) = -3n + 2$, so you have $8 - 3n + 2$. Combine the constants."], r`$8 - 3n + 2 = 10 - 3n$.`),
    short(3, r`Simplify $\tfrac{1}{2}(4a - 6) - 2(a - 5)$.`, ["7"], ["Distribute each product first, watching the signs.", "$\\tfrac{1}{2}(4a - 6) = 2a - 3$ and $-2(a - 5) = -2a + 10$.", "Combine $2a - 3 - 2a + 10$: what happens to the $a$-terms?"], r`The $a$-terms cancel: $2a - 2a = 0$, leaving $-3 + 10 = 7$.`, "review"),
    short(3, r`A triangle has sides $x + 3$, $2x - 1$ and $3x$. Write its perimeter in simplest form.`, ["6x+2", "2+6x"], ["Perimeter is the sum of all three sides.", "Add $(x + 3) + (2x - 1) + 3x$: combine the x-terms, then the constants."], r`$(x + 2x + 3x) + (3 - 1) = 6x + 2$.`, "review"),
  ],
});
