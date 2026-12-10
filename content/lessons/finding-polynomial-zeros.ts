import { activity, callout, def, example, lesson, mc, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "finding-polynomial-zeros",
  title: "Finding zeros of polynomials",
  summary: "Use the Rational Root Theorem to list candidates, test them, reduce the polynomial, and finish with factoring or the quadratic formula.",
  minutes: 30,
  objectives: [
    "List possible rational zeros with the Rational Root Theorem.",
    "Find all zeros, real and complex, by testing, dividing and solving the remaining quadratic.",
    "Use graphs to choose which candidates to test.",
  ],
  concepts: [
    { slug: "polynomial-functions", name: "Polynomial functions", description: "Functions built from sums of powers of x with whole-number exponents.", subject: "subj_math" },
  ],
  formulas: ["quadratic-formula"],
  blocks: [
    def("Rational Root Theorem", r`If $P(x)$ has integer coefficients, every rational zero has the form $\frac{p}{q}$, where $p$ divides the constant term and $q$ divides the leading coefficient.`),
    example(r`Find all zeros of $P(x) = 2x^3 - 3x^2 - 8x - 3$`, [
      [r`\pm 1, \pm 3, \pm \tfrac{1}{2}, \pm \tfrac{3}{2}`, "p divides 3, q divides 2."],
      [r`P(3) = 54 - 27 - 24 - 3 = 0`, "3 is a zero."],
      [r`P(x) = (x - 3)(2x^2 + 3x + 1) = (x - 3)(2x + 1)(x + 1)`, "Divide, then factor."],
      [r`x = 3,\ -\tfrac{1}{2},\ -1`, ""],
    ]),
    example(r`Find all zeros of $x^3 - x^2 + 4x - 4$`, [
      [r`x^2(x - 1) + 4(x - 1) = (x - 1)(x^2 + 4)`, "Grouping works here."],
      [r`x = 1,\ \pm 2i`, "x² = −4 gives complex zeros."],
    ]),
    callout("tip", "Let the graph narrow the list", r`A quick graph shows roughly where the real zeros are, so you test only the nearby candidates.`),
    callout("application", "Where this shows up", r`Solving for when a box reaches a target volume, or when a polynomial cost model breaks even, means finding polynomial zeros. Software uses numerical methods, but exact rational zeros come from these theorems.`),
    activity("synthetic-division", {"title": "Test rational-root candidates and find every zero", "params": {"poly": "p2", "c": 1}, "steps": [{"title": "List candidates", "body": "For 2x³ + 3x² − 8x + 3, candidates are ±1, ±3, ±1/2, ±3/2 (factors of 3 over factors of 2).", "params": {"poly": "p2", "c": -1}}, {"title": "Use the graph to choose", "body": "The graph crosses near 1: testing c = 1 gives remainder 0, so x − 1 is a factor.", "params": {"poly": "p2", "c": 1}}, {"title": "Solve the quotient", "body": "The quotient 2x² + 5x − 3 = (2x − 1)(x + 3) gives the other zeros 1/2 and −3.", "params": {"poly": "p2", "c": 0.5}}, {"title": "Complex zeros", "body": "x³ − 2x² + x − 2 = (x − 2)(x² + 1): one real zero, 2, and the complex pair ±i.", "params": {"poly": "p4", "c": 2}}]}),
  ],
  questions: [
    mc(1, r`Which is NOT a possible rational zero of $3x^3 + x - 4$?`, ["1", "4/3", "3", "−1/3"], 2, ["Rational Root Theorem: possible zeros are $\\pm\\frac{p}{q}$, where $p$ divides the constant 4 and $q$ divides the leading coefficient 3.", "List $p$: 1, 2, 4 and $q$: 1, 3. Which option can't be written as $\\frac{p}{q}$?"], r`Candidates are $\pm 1, \pm 2, \pm 4, \pm \frac{1}{3}, \pm \frac{2}{3}, \pm \frac{4}{3}$. 3 isn't on the list because 3 doesn't divide 4.`),
    short(2, r`Find all zeros of $x^3 - 7x - 6$, smallest first.`, ["-2,-1,3"], ["Find one zero by testing small integers that divide 6.", "$x = -1$ works. Divide by $x + 1$ to get a quadratic.", "Factor $x^2 - x - 6$ for the other two zeros, then list all three from smallest."], r`$(x + 1)(x^2 - x - 6) = (x + 1)(x - 3)(x + 2)$: $-2, -1, 3$.`),
    short(2, r`Find all zeros of $x^3 + 9x$. Enter like 0,±3i.`, ["0,±3i", "0,3i,-3i", "-3i,0,3i"], ["Factor out the common x first: $x(x^2 + 9)$.", "One zero comes from $x = 0$. For the others, solve $x^2 = -9$ using $\\sqrt{-1} = i$."], r`$x(x^2 + 9)$: $0, \pm 3i$.`),
    short(3, r`Find all real zeros of $2x^3 + x^2 - 13x + 6$, smallest first.`, ["-3,1/2,2"], ["Try x = 2.", "Then 2x² + 5x − 3."], r`$(x - 2)(2x^2 + 5x - 3) = (x - 2)(2x - 1)(x + 3)$: $-3, \frac{1}{2}, 2$.`, "review"),
  ],
});
