import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "rates-change-linear-quadratic",
  title: "Rates of change in linear and quadratic functions",
  summary: "Compare average rates of change of linear and quadratic functions over equal-length intervals: constant for linear, changing at a constant rate for quadratic.",
  minutes: 25,
  objectives: [
    "Compute average rates of change over consecutive equal-length intervals.",
    "Recognize linear functions by constant rates and quadratics by rates that change by a constant amount.",
    "Use second differences to identify and build quadratic models.",
  ],
  concepts: [
    { slug: "rate-of-change", name: "Average rate of change", description: "The change in output divided by the change in input over an interval.", subject: "subj_math" },
  ],
  blocks: [
    def("Linear and quadratic patterns", r`Over consecutive equal-length input intervals, a linear function has a constant average rate of change. A quadratic function's average rates of change form an arithmetic sequence: the second differences are constant. For $y = ax^2 + bx + c$ with step 1, the second difference is $2a$.`),
    example(r`$f(x) = 3x^2 - x$ on $[0, 1], [1, 2], [2, 3]$`, [
      [r`f: 0, 2, 10, 24`, ""],
      [r`\text{rates: } 2, 8, 14`, "The rate increases by 6 each step."],
      [r`6 = 2a \Rightarrow a = 3`, "Second difference 2a."],
    ]),
    callout("application", "Where this shows up", r`A falling object's average velocity changes by a constant amount each second (constant acceleration), which is exactly the quadratic pattern.`),
    activity("difference-table", {
      title: "First and second differences",
      params: { source: "linear", p: 2, c: 1 },
      steps: [
        { title: "Linear", body: "y = 2x + 1: the first differences are all 2, a constant rate of change.", params: { source: "linear", p: 2, c: 1 } },
        { title: "Quadratic", body: "y = x² − 2x + 1: the first differences change by 2 each step, so the second differences are constant (2a = 2).", params: { source: "quadratic", p: 1, q: -2, c: 1 } },
        { title: "From data", body: "Stopping distances 2, 5, 10, 17, 26, 37 have second differences of 2: a quadratic model fits.", params: { source: "dataB" } },
      ],
    }),
  ],
  questions: [
    num(1, r`Find the average rate of change of $g(x) = 4x - 7$ on $[2, 10]$.`, 4, {}, ["Average rate of change is $\\frac{g(10) - g(2)}{10 - 2}$.", "For a linear function, the average rate of change on any interval equals the slope. What is the slope of $4x - 7$?"], r`Linear: always 4.`),
    num(2, r`For $f(x) = x^2$, find the average rate of change on $[3, 5]$.`, 8, {}, ["Average rate of change is $\\frac{f(5) - f(3)}{5 - 3}$.", "Compute $f(5) = 25$ and $f(3) = 9$, then substitute into the formula."], r`$\frac{25 - 9}{2} = 8$.`),
    mc(2, r`A table has outputs 1, 4, 11, 22, 37 at x = 0, 1, 2, 3, 4. What kind of function fits?`, ["Linear", "Quadratic", "Exponential", "None"], 1, ["Compute the first differences, then the second differences.", "First differences 3, 7, 11, 15. What are the differences of these?"], r`Second differences are all 4: quadratic (with $a = 2$).`),
    num(3, r`The second differences of a quadratic table with step 1 are all −6. What is the leading coefficient?`, -3, {}, ["For $y = ax^2 + bx + c$ with x-steps of 1, the second differences are always $2a$.", "Set $2a = -6$ and solve for a."], r`$2a = -6$, $a = -3$.`, "review"),
  ],
});
