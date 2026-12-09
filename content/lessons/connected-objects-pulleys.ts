import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "connected-objects-pulleys",
  title: "Connected objects and pulleys",
  summary: "Apply Newton's second law to systems of objects joined by strings or contact, including blocks on tables and Atwood machines.",
  minutes: 35,
  objectives: [
    "Treat connected objects as a system to find a common acceleration.",
    "Draw separate free-body diagrams to find tensions and contact forces.",
    "Analyze a table-and-hanging-mass system and an Atwood machine.",
  ],
  concepts: [
    { slug: "newtons-laws", name: "Newton's laws of motion", description: "Three laws relating forces to changes in motion.", subject: "subj_phys" },
  ],
  blocks: [
    def("Strategy", r`Objects tied by an ideal (massless, unstretchable) string over a frictionless, massless pulley share the same acceleration magnitude, and the tension is the same all along the string. First treat the whole system as one object to find $a$; then use one object's free-body diagram to find the tension.`),
    example(r`A 2 kg cart on a frictionless table is tied over a pulley to a hanging 3 kg mass`, [
      [r`a = \tfrac{m_2 g}{m_1 + m_2} = \tfrac{3(9.8)}{5} = 5.88\ \text{m/s}^2`, "Only the hanging weight drives the system."],
      [r`T = m_1 a = 2(5.88) \approx 11.8\ \text{N}`, "The string is the only horizontal force on the cart."],
    ], r`Check: on the hanging mass, $m_2 g - T = 29.4 - 11.76 = 17.64 = m_2 a$. ✓`),
    example(r`Atwood machine: 5 kg and 3 kg hang over a pulley`, [
      [r`a = \tfrac{(m_1 - m_2)g}{m_1 + m_2} = \tfrac{2(9.8)}{8} = 2.45\ \text{m/s}^2`, ""],
      [r`T = m_2(g + a) = 3(12.25) = 36.75\ \text{N}`, "The lighter mass accelerates upward."],
    ]),
    callout("warning", "A common mistake", r`The tension in the table example is not 29.4 N (the hanging weight). If it were, the hanging mass wouldn't accelerate.`),
    callout("application", "Where this shows up", r`Elevators use a counterweight like an Atwood machine, so the motor only supplies the difference in weights.`),
    activity("pulley-system", {
      title: "Release connected masses and read the tension",
      steps: [
        { title: "Cart and hanging mass", body: "A 2 kg cart on a frictionless table and a 3 kg hanging mass: a = 3(9.8)/5 = 5.88 m/s² and T = 11.8 N, much less than the 29.4 N hanging weight.", params: { mode: "table", m1: 2, m2: 3, mu: 0 } },
        { title: "Add friction", body: "With μ = 0.3 the friction on the cart (5.9 N) fights the hanging weight, and the acceleration drops.", params: { mode: "table", m1: 2, m2: 3, mu: 0.3 } },
        { title: "Atwood machine", body: "5 kg and 3 kg hang over a pulley: a = 2(9.8)/8 = 2.45 m/s² and T = 36.75 N, between the two weights.", params: { mode: "atwood", m1: 3, m2: 5, mu: 0 } },
        { title: "Equal masses", body: "Make the masses equal: the net force on the system is zero, so nothing accelerates.", params: { mode: "atwood", m1: 4, m2: 4, mu: 0 } },
      ],
    }),
  ],
  questions: [
    num(2, r`A 10 N push acts on a 2 kg block that pushes a 3 kg block across a frictionless floor. Find the acceleration.`, 2, { unit: "m/s²" }, ["Both blocks move together, so treat them as one 5 kg system pushed by 10 N.", "Use $a = \\frac{F}{m_{total}} = \\frac{10}{2 + 3}$."], r`$\frac{10}{5}$.`),
    num(2, r`A 10 N push acts on a 2 kg block that pushes a 3 kg block across a frictionless floor. Find the contact force on the 3 kg block.`, 6, { unit: "N" }, ["Look only at the 3 kg block. The contact force from the 2 kg block is the only horizontal force on it.", "Both blocks accelerate at 10/(2 + 3) = 2 m/s². Use $F = ma$ with the 3 kg mass."], r`$F = 3 \times 2$.`),
    num(3, r`An Atwood machine holds 4 kg and 6 kg. Find the acceleration.`, 1.96, { tolerance: 0.01, unit: "m/s²" }, ["In an Atwood machine, the net force is the difference of the two weights, and it moves the total mass.", "Use $a = \\frac{(m_2 - m_1)g}{m_1 + m_2}$.", "Substitute: $\\frac{(6 - 4)(9.8)}{4 + 6}$."], r`$\frac{2(9.8)}{10}$.`),
    mc(3, r`If the two masses on an Atwood machine are equal, the system…`, ["accelerates at g", "accelerates at g/2", "stays at rest or keeps a constant velocity", "can't be analyzed"], 2, ["For an Atwood machine, $a = \\frac{(m_2 - m_1)g}{m_1 + m_2}$.", "With $m_1 = m_2$, what is the net force on the system, and what does Newton's first law say then?"], r`$a = 0$ when $m_1 = m_2$.`, "review"),
  ],
});
