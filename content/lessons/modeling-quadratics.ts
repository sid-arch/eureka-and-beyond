import { activity, callout, example, lesson, num, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "modeling-quadratics",
  title: "Modeling with quadratic functions",
  summary: "Build quadratic models for projectiles, areas and revenue, fit a quadratic through three points, and interpret the vertex and zeros in context.",
  minutes: 30,
  objectives: [
    "Model projectile height with h(t) = −16t² + v₀t + h₀ (feet) or −4.9t² + v₀t + h₀ (meters).",
    "Maximize area and revenue with the vertex.",
    "Find a quadratic through three points with a system of equations, and judge reasonable domains.",
  ],
  concepts: [
    { slug: "quadratic-functions", name: "Quadratic functions", description: "Functions of the form f(x) = ax² + bx + c with a ≠ 0, whose graphs are parabolas.", subject: "subj_math" },
  ],
  formulas: ["quadratic-formula", "vertex-form"],
  blocks: [
    text(r`Quadratics model situations where something changes at a steadily changing rate: falling objects (gravity), areas (length × width), and revenue (price × quantity when quantity drops as price rises).`),
    example(r`A ball is thrown up from 6 ft at 48 ft/s: $h = -16t^2 + 48t + 6$. When does it land?`, [
      [r`t = \frac{-48 - \sqrt{48^2 + 4(16)(6)}}{-32} = \frac{-48 - \sqrt{2688}}{-32}`, "Quadratic formula with a = −16; take the positive root."],
      [r`t \approx \frac{-48 - 51.85}{-32} \approx 3.12 \text{ s}`, ""],
    ], "The other root is negative and has no meaning here."),
    example(r`A theater sells 300 tickets at 20 dollars; each 1-dollar increase loses 10 sales. What price maximizes revenue?`, [
      [r`R(x) = (20 + x)(300 - 10x)`, "x = number of 1-dollar increases."],
      [r`\text{zeros at } x = -20,\ x = 30 \Rightarrow \text{vertex at } x = 5`, "Halfway between the zeros."],
      [r`\text{price } 25,\ R = 25 \cdot 250 = 6250`, ""],
    ]),
    example(r`Find the quadratic through $(0, 3)$, $(1, 2)$, $(2, 5)$`, [
      [r`c = 3`, "From (0, 3)."],
      [r`a + b = -1,\ 4a + 2b = 2`, "From the other points."],
      [r`a = 2,\ b = -3 \Rightarrow y = 2x^2 - 3x + 3`, ""],
    ]),
    callout("application", "Where this shows up", r`Sports analytics, bridge cables (approximately parabolic), pricing strategy and the design of satellite dishes all use quadratic models.`),
    activity("quadratic-models", {"title": "Find the vertex in real situations", "params": {"mode": "projectile"}, "steps": [{"title": "Projectile", "body": "h(t) = −16t² + 64t + 6: peak at t = 64/32 = 2 s, height 70 ft. Press Launch.", "params": {"mode": "projectile", "v0": 64, "h0": 6}}, {"title": "Maximize area", "body": "80 ft of fence: A = w(40 − w) is largest at w = 20, a square, 400 ft².", "params": {"mode": "fence", "P": 80}}, {"title": "Maximize revenue", "body": "Selling 400 − 20p tickets at price p: R is largest at a price of 10 dollars.", "params": {"mode": "revenue", "q0": 400, "k": 20}}, {"title": "Three points", "body": "Points (1, 2), (3, 6), (5, 4) give a system of three equations with one quadratic solution.", "params": {"mode": "fit", "y1": 2, "y2": 6, "y3": 4}}]}),
  ],
  questions: [
    num(2, r`A stone is dropped from 64 ft: $h = -16t^2 + 64$. When does it hit the ground, in seconds?`, 2, { unit: "s" }, ["The stone hits the ground when the height h is 0.", "Solve $0 = -16t^2 + 64$: move the $t^2$ term over, divide by 16, then take the positive square root."], r`$16t^2 = 64$, $t = 2$.`),
    num(2, r`For $h = -16t^2 + 32t + 5$, what is the maximum height in feet?`, 21, { unit: "ft" }, ["The maximum is at the vertex, $t = -\\frac{b}{2a}$.", "$t = -\\frac{32}{2(-16)} = 1$. Substitute $t = 1$ into $h$."], r`$h(1) = -16 + 32 + 5 = 21$.`),
    num(2, r`A rectangle has perimeter 40 m. What is its maximum possible area in m²?`, 100, { unit: "m²" }, ["If one side is $x$, then two sides add to half the perimeter, so the other side is $20 - x$.", "Area $A = x(20 - x)$ is a downward parabola. Find its vertex (midway between the zeros 0 and 20), then the area there."], r`Vertex at $x = 10$: a 10 by 10 square, area 100.`),
    num(3, r`A quadratic passes through $(0, 1)$, $(1, 4)$ and $(2, 11)$. Find its leading coefficient $a$.`, 2, {}, ["Substitute each point into $y = ax^2 + bx + c$. The point $(0, 1)$ gives $c = 1$ right away.", "The other points give $a + b = 3$ and $4a + 2b = 10$.", "Eliminate $b$: subtract twice the first equation from the second."], r`$2a = 4$, $a = 2$ (and $b = 1$).`, "review"),
  ],
});
