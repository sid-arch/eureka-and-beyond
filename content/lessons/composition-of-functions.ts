import { activity, callout, def, example, lesson, mc, num, short, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "composition-of-functions",
  title: "Composition of functions",
  summary: "Evaluate and write compositions f(g(x)), see that order matters, find domains of compositions, and decompose a function into simpler pieces.",
  minutes: 25,
  objectives: [
    "Evaluate f(g(a)) from equations, tables and graphs.",
    "Write a formula for f ∘ g and g ∘ f and compare them.",
    "Find the domain of a composition and decompose a function as a composition.",
  ],
  concepts: [
    { slug: "function-operations", name: "Function operations", description: "Combining functions by adding, subtracting, multiplying, dividing or composing.", subject: "subj_math" },
  ],
  blocks: [
    def("Composition", r`$(f \circ g)(x) = f(g(x))$: apply $g$ first, then $f$ to the result. Read it inside out.`),
    example(r`$f(x) = x^2 + 1$ and $g(x) = 2x - 3$. Find $f(g(2))$, $f(g(x))$ and $g(f(x))$.`, [
      [r`g(2) = 1,\ f(1) = 2`, "Inside first."],
      [r`f(g(x)) = (2x - 3)^2 + 1 = 4x^2 - 12x + 10`, ""],
      [r`g(f(x)) = 2(x^2 + 1) - 3 = 2x^2 - 1`, "Different: order matters."],
    ]),
    text(r`The domain of $f \circ g$ is all $x$ in the domain of $g$ for which $g(x)$ is in the domain of $f$. For $f(x) = \sqrt{x}$ and $g(x) = x - 5$, $f(g(x)) = \sqrt{x - 5}$ needs $x \ge 5$.`),
    example(r`Decompose $h(x) = \sqrt{3x + 7}$`, [
      [r`g(x) = 3x + 7,\ f(x) = \sqrt{x}`, "The inner operation and the outer one."],
      [r`h = f \circ g`, ""],
    ]),
    callout("application", "Where this shows up", r`Unit conversions chain as compositions (inches → centimeters → meters), a discount then a tax is a composition, and computer programs pass one function's output into another constantly.`),
    activity("function-machine", {"title": "Follow an input through f(g(x))", "params": {"mode": "compose", "pair": "A", "x": 1}, "steps": [{"title": "Inner function first", "body": "With f(x) = x² and g(x) = x + 2, start at x = 1: g(1) = 3.", "params": {"mode": "compose", "pair": "A", "x": 1}}, {"title": "Output becomes input", "body": "Slide across to y = x to move 3 onto the x-axis, then up to f: f(3) = 9.", "params": {"mode": "compose", "pair": "A", "x": 1}}, {"title": "Order matters", "body": "f(g(x)) = (x + 2)² but g(f(x)) = x² + 2. Switch the order and compare values.", "params": {"mode": "compose", "pair": "A", "x": 1}}, {"title": "Domain of a composition", "body": "f(x) = √x and g(x) = x − 3: f(g(x)) = √(x − 3) needs x ≥ 3. Try x = 2.", "params": {"mode": "compose", "pair": "B", "x": 2}}]}),
  ],
  questions: [
    num(1, r`$f(x) = x + 4$, $g(x) = 3x$. Find $f(g(2))$.`, 10, {}, ["Work from the inside out: evaluate $g(2)$ first.", "$g(2) = 3 \\cdot 2 = 6$. Now put 6 into f."], r`$g(2) = 6$, $f(6) = 10$.`),
    num(1, r`$f(x) = x + 4$, $g(x) = 3x$. Find $g(f(2))$.`, 18, {}, ["This time f is on the inside, so find $f(2)$ first.", "$f(2) = 2 + 4 = 6$. Now put 6 into $g(x) = 3x$."], r`$f(2) = 6$, $g(6) = 18$.`),
    short(2, r`$f(x) = x^2$, $g(x) = x - 1$. Write $f(g(x))$ expanded.`, ["x^2-2x+1"], ["$f(g(x))$ means you put $g(x)$ into f in place of x.", "That gives $(x - 1)^2$. Expand it as $(x - 1)(x - 1)$ and combine like terms."], r`$(x - 1)^2 = x^2 - 2x + 1$.`),
    short(2, r`$f(x) = x^2$, $g(x) = x - 1$. Write $g(f(x))$.`, ["x^2-1"], ["Now f is on the inside: replace the x in $g(x) = x - 1$ with $f(x)$.", "Since $f(x) = x^2$, write g's rule with $x^2$ where the x was."], r`$x^2 - 1$.`),
    mc(3, r`A store takes 20% off ($d(p) = 0.8p$) and then adds 8% tax ($t(p) = 1.08p$). Which composition gives the final price?`, [r`Only $d(t(p))$`, r`Only $t(d(p))$`, r`$d(p) + t(p)$`, "Both orders give the same, 0.864p"], 3, ["Find both compositions, $t(d(p))$ and $d(t(p))$, and compare.", "$t(d(p)) = 1.08(0.8p)$ and $d(t(p)) = 0.8(1.08p)$. Multiply the factors in each. Are they different?"], r`Both compositions equal $0.864p$ because multiplication is commutative; here order doesn't matter.`, "review"),
  ],
});
