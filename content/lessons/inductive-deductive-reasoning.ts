import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "inductive-deductive-reasoning",
  title: "Inductive and deductive reasoning",
  summary: "Make conjectures from patterns, test them with counterexamples, and reach certain conclusions with deductive laws (detachment and syllogism).",
  minutes: 25,
  objectives: [
    "Use inductive reasoning to make a conjecture from a pattern.",
    "Disprove a conjecture with a counterexample.",
    "Apply the Law of Detachment and the Law of Syllogism to draw valid conclusions.",
  ],
  concepts: [
    { slug: "logical-reasoning", name: "Logical reasoning", description: "Inductive reasoning from patterns and deductive reasoning from accepted statements.", subject: "subj_math" },
  ],
  blocks: [
    def("Inductive reasoning", r`Reasoning from observed patterns to a general conjecture. It suggests what is probably true but can't guarantee it.`),
    example(r`Make a conjecture: $1 = 1$, $1 + 3 = 4$, $1 + 3 + 5 = 9$, $1 + 3 + 5 + 7 = 16$`, [
      [r`1, 4, 9, 16 \text{ are perfect squares}`, ""],
      [r`\text{Conjecture: the sum of the first } n \text{ odd numbers is } n^2`, "This one is true, but the pattern alone doesn't prove it."],
    ]),
    def("Counterexample", r`A single case where the hypothesis is true but the conclusion is false. One counterexample proves a conjecture false.`),
    example(r`Conjecture: "The sum of two numbers is always greater than either number."`, [
      [r`-3 + 2 = -1`, "−1 is less than 2."],
      [r`\text{False}`, "The conjecture fails for negative numbers."],
    ]),
    def("Deductive reasoning", r`Reasoning from facts, definitions, properties and accepted rules to a conclusion that must be true if the starting statements are true.`),
    def("Law of Detachment", r`If $p \rightarrow q$ is true and $p$ is true, then $q$ is true.`),
    def("Law of Syllogism", r`If $p \rightarrow q$ and $q \rightarrow r$ are true, then $p \rightarrow r$ is true.`),
    example(r`Draw conclusions`, [
      [r`\text{If an angle is right, it measures } 90^\circ.\ \angle A \text{ is right.}`, "Detachment: m∠A = 90°."],
      [r`\text{If } x > 5 \text{ then } x > 3.\ \text{If } x > 3 \text{ then } x > 0.`, "Syllogism: if x > 5, then x > 0."],
    ]),
    callout("warning", "Affirming the conclusion is invalid", r`"If it rains, the grass is wet. The grass is wet." doesn't let you conclude it rained; a sprinkler might be on. Detachment works only when the hypothesis is known to be true.`),
    callout("application", "Where this shows up", r`Scientists use induction to form hypotheses and deduction to test their consequences. Lawyers, programmers debugging code and doctors making diagnoses all switch between the two.`),
    activity("conjecture-tester", {
      title: "Find the counterexample: test patterns case by case",
      params: { mode: "circle", n: 5 },
      steps: [
        { title: "A tempting pattern", body: "With 1 to 5 points on a circle, the regions are 1, 2, 4, 8, 16. Inductive reasoning suggests they double each time.", params: { mode: "circle", n: 5 } },
        { title: "The counterexample", body: "With 6 points there are only 31 regions, not 32. One counterexample disproves the conjecture.", params: { mode: "circle", n: 6 } },
        { title: "Primes that run out", body: "n² + n + 41 is prime from n = 0 to 39, but at n = 40 it is 1681 = 41 × 41.", params: { mode: "euler", n: 40 } },
        { title: "A pattern that holds", body: "1 + 3 + 5 + … gives perfect squares. Each new L-shaped layer turns a k × k square into a (k + 1) × (k + 1) square: a deductive reason it always works.", params: { mode: "odds", n: 6 } },
      ],
    }),
    activity("conditional-venn", {
      title: "Chain conditionals with the Law of Syllogism",
      params: { statement: "rain" },
    }),
  ],
  questions: [
    num(1, r`Find the next term by inductive reasoning: 3, 7, 11, 15, …`, 19, {}, ["Find the difference between consecutive terms.", "Each term is 4 more than the one before. Add that to 15."], r`$15 + 4 = 19$.`),
    num(2, r`Find the next term: 2, 6, 18, 54, …`, 162, {}, ["Divide each term by the one before it to find the pattern.", "Each term is 3 times the previous one. Multiply 54 by 3."], r`$54 \cdot 3 = 162$.`),
    mc(2, r`Which is a counterexample to "Every prime number is odd"?`, ["3", "9", "2", "15"], 2, ["A counterexample would be a prime number that is not odd.", "For each option ask: is it prime? Is it odd? You need one that is prime and even."], r`2 is prime and even.`),
    mc(2, r`Given: "If a polygon is a triangle, its angles sum to 180°." Polygon P is a triangle. What follows?`, ["P has 3 sides only if it's equilateral", "P's angles sum to 180°", "P is a square", "Nothing can be concluded"], 1, ["Law of Detachment: if \"if p, then q\" is true and p is true, then q is true.", "Here p is \"the polygon is a triangle,\" which is true for P. What is q?"], r`The hypothesis is true for P, so the conclusion holds.`),
    mc(2, r`Given "If I study, I pass" and "If I pass, I graduate." Which follows by the Law of Syllogism?`, ["If I graduate, I studied", "If I study, I graduate", "If I pass, I studied", "If I don't study, I don't graduate"], 1, ["The Law of Syllogism chains two conditionals: from $p \\rightarrow q$ and $q \\rightarrow r$ you get $p \\rightarrow r$.", "Here $p$ is \"I study,\" $q$ is \"I pass,\" and $r$ is \"I graduate.\" Write $p \\rightarrow r$ in words."], r`Chain the statements: $p \rightarrow q$ and $q \rightarrow r$ give $p \rightarrow r$.`),
    mc(3, r`"If a figure is a square, it has four sides. Figure F has four sides." What can you conclude?`, ["F is a square", "F is not a square", "Nothing certain about F being a square", "F is a rectangle"], 2, ["Is this detachment, or affirming the conclusion?", "The given fact matches the conclusion, not the hypothesis. Do other figures besides squares have four sides?"], r`Many figures have four sides, so F might not be a square. The argument is invalid.`, "review"),
  ],
});
