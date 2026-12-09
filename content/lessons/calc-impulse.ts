import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "calc-impulse",
  title: "Change in momentum and impulse",
  summary: "Compute impulse as the time integral of force, find peak and average forces in collisions, and read impulse from force–time graphs.",
  minutes: 30,
  objectives: [
    "Compute J = ∫F dt and use J = Δp.",
    "Find average force Favg = J/Δt and peak force from a force function.",
    "Read impulse as area under an F–t graph.",
  ],
  concepts: [
    { slug: "momentum", name: "Momentum", description: "Mass times velocity; conserved in isolated systems.", subject: "subj_phys" },
  ],
  formulas: ["calculus-mechanics"],
  blocks: [
    def("Impulse", r`Integrating $F = \frac{dp}{dt}$ over time gives the impulse–momentum theorem: $\vec J = \int_{t_1}^{t_2}\vec F\,dt = \Delta\vec p$. The average force over the contact is $F_{avg} = \frac{J}{\Delta t}$.`),
    example(r`A bat's force on a 0.1 kg ball is F(t) = 6 × 10⁶ t(0.01 − t) N for 0 ≤ t ≤ 0.01 s; the ball starts at rest`, [
      [r`J = 6\times10^6\int_0^{0.01}(0.01t - t^2)\,dt`, ""],
      [r`J = 6\times10^6\left(\tfrac{10^{-6}}{2} - \tfrac{10^{-6}}{3}\right) = 1.0\ \text{N·s}`, ""],
      [r`v = \tfrac{J}{m} = 10\ \text{m/s}`, ""],
      [r`F_{peak} = F(0.005) = 150\ \text{N}`, "The force peaks halfway through the contact."],
      [r`F_{avg} = \tfrac{1.0}{0.01} = 100\ \text{N}`, ""],
    ]),
    callout("application", "Where this shows up", r`Airbags and crumple zones stretch the collision time so the same impulse comes with a smaller average force; force plates in sports labs integrate F(t) to measure jump impulses.`),
    activity("impulse-graph", {
      title: "Impulse is the area under F(t)",
      steps: [
        { title: "A smooth hit", body: "F(t) = 6J·t(Δt − t)/Δt³ with J = 1 N·s over 10 ms: the peak is 150 N and the average 100 N, like the bat example (0.1 kg, 10 m/s).", params: { mass: 0.1, speed: 10, time: 0.01, bounce: 0, shape: "smooth" } },
        { title: "Same impulse, other shapes", body: "Switch between constant, triangle and smooth: the area (impulse) and average force stay the same while the peak changes.", params: { mass: 0.1, speed: 10, time: 0.01, bounce: 0, shape: "triangle" } },
        { title: "Twice as long", body: "Double the contact time: the same impulse needs half the average force.", params: { mass: 0.1, speed: 10, time: 0.02, bounce: 0, shape: "smooth" } },
      ],
    }),
  ],
  questions: [
    num(2, r`F(t) = 4t² N acts from t = 0 to 3 s. Find the impulse.`, 36, { unit: "N·s" }, ["Impulse J = ∫F dt.", "The antiderivative of 4t² is (4/3)t³. Evaluate from 0 to 3."], r`$\frac43t^3$ from 0 to 3.`),
    num(2, r`A force–time graph is a triangle with peak 200 N lasting 0.05 s. Find the impulse.`, 5, { unit: "N·s" }, ["Impulse is the area under the F–t graph; this one is a triangle.", "Triangle area = ½ × base × height = ½(0.05 s)(200 N)."], r`$\frac12(0.05)(200)$.`),
    num(3, r`A 0.5 kg ball moving at 8 m/s receives F(t) = −120t N for 0 ≤ t ≤ 0.5 s. Find its final velocity.`, -22, { unit: "m/s" }, ["Find J = ∫F dt over 0.5 s, then Δv = J/m.", "J = ∫−120t dt from 0 to 0.5 = −60(0.5)² = −15 N·s.", "Δv = −15/0.5. Add it to the initial 8 m/s."], r`$J = -60(0.25) = -15$, so $v = 8 - 30$.`),
    mc(3, r`Two collisions deliver the same impulse, one lasting twice as long. Its average force is…`, ["twice as large", "half as large", "the same", "four times as large"], 1, ["Impulse J = $F_{avg}$ Δt.", "Keep J fixed and double Δt. What must happen to $F_{avg}$?"], r`$F_{avg} = \frac{J}{\Delta t}$.`, "review"),
  ],
});
