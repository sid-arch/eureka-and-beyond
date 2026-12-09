import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "em-induced-forces",
  title: "Induced currents and magnetic forces",
  summary: "Solve the sliding-rod problem with calculus: induced emf, current, magnetic drag force, exponential slowdown and terminal velocity, and connect it to eddy-current braking.",
  minutes: 40,
  objectives: [
    "Find the drag force on a moving conductor, F = B²L²v/R.",
    "Solve m dv/dt = −B²L²v/R for v(t).",
    "Find terminal velocity when a constant force drives the rod.",
  ],
  concepts: [
    { slug: "magnetism", name: "Magnetism", description: "Magnetic fields from magnets and currents, magnetic forces and electromagnetic induction.", subject: "subj_phys" },
  ],
  formulas: ["induction-circuits", "magnetism-induction"],
  blocks: [
    def("Magnetic drag", r`A rod of length L sliding at v on rails through field B has $\varepsilon = BLv$, current $I = \frac{BLv}{R}$, and feels $F = BIL = \frac{B^2L^2v}{R}$ opposing the motion: a drag force proportional to v.`),
    example(r`A 0.1 kg rod (L = 0.5 m) coasts at 4 m/s through 0.8 T on rails joined by a 2 Ω resistor`, [
      [r`m\tfrac{dv}{dt} = -\tfrac{B^2L^2}{R}v`, ""],
      [r`v = v_0e^{-t/\tau}`, ""],
      [r`\tau = \tfrac{mR}{B^2L^2} = \tfrac{0.1(2)}{0.64(0.25)} = 1.25\ \text{s}`, ""],
      [r`v(1.25) \approx 4e^{-1} \approx 1.47\ \text{m/s}`, ""],
    ]),
    def("Terminal velocity", r`If a constant force F pulls the rod (gravity on a vertical rail, say), it speeds up until $F = \frac{B^2L^2v}{R}$: $v_T = \frac{FR}{B^2L^2}$.`),
    callout("application", "Where this shows up", r`Eddy-current brakes on trains and roller coasters, induction cooktops, and the damping of balance needles all use induced currents.`),
    activity("rail-rod", {"title": "Slide a rod on rails: magnetic braking and terminal velocity", "params": {"mode": "coast", "field": 0.8, "length": 0.5, "resistance": 2, "mass": 0.1, "v0": 4}}),
    activity("rail-rod", {"title": "Walkthrough: exponential slowdown and terminal speed", "steps": [{"title": "Coasting", "body": "0.1 kg rod, L = 0.5 m, 0.8 T, 2 Ω, starting at 4 m/s: τ = mR/(B²L²) = 1.25 s. After one τ, v = 4/e ≈ 1.47 m/s.", "params": {"mode": "coast", "field": 0.8, "length": 0.5, "resistance": 2, "mass": 0.1, "v0": 4}}, {"title": "Stronger field", "body": "Drag goes as B², so a stronger field brakes much faster.", "params": {"mode": "coast", "field": 1.5, "length": 0.5, "resistance": 2, "mass": 0.1, "v0": 4}}, {"title": "Constant pull", "body": "Pull with 0.2 N from rest: the rod speeds up until the drag B²L²v/R equals 0.2 N, at v_T = FR/(B²L²) = 2.5 m/s.", "params": {"mode": "pull", "field": 0.8, "length": 0.5, "resistance": 2, "mass": 0.1, "v0": 0, "force": 0.2}}]}, "watch"),
  ],
  questions: [
    num(2, r`A rod (L = 0.5 m) slides on rails joined by a 2 Ω resistor in a 0.8 T field. A constant 0.4 N force pulls the rod. Find its terminal speed.`, 5, { unit: "m/s" }, ["At terminal speed the magnetic drag B²L²v/R equals the applied force.", "With B = 0.8 T, L = 0.5 m, R = 2 Ω, solve $0.4 = \\frac{B^2L^2v}{R}$ for v."], r`$\frac{0.4(2)}{0.16}$.`),
    num(3, r`A 0.1 kg rod (L = 0.5 m) coasts at 4 m/s through 0.8 T on rails joined by a 2 Ω resistor. How far does it travel before stopping?`, 5, { unit: "m" }, ["The speed decays as $v_0e^{-t/\\tau}$, with τ = mR/(B²L²) = 0.1(2)/(0.8²·0.5²) = 1.25 s. Distance is the integral of v over time.", "$\\int_0^\\infty v_0e^{-t/\\tau}\\,dt = v_0\\tau$. Use v₀ = 4 m/s and τ = 1.25 s."], r`$\int_0^\infty v_0e^{-t/\tau}\,dt = v_0\tau = 4(1.25)$.`),
    mc(2, r`A rod coasts on rails joined by a resistor, through a magnetic field, and slows down. Where does its kinetic energy go?`, ["into the magnet", "heat in the resistor", "it's destroyed", "back into the rod"], 1, ["The induced current flows through the resistor. What does current through a resistor produce?", "The power dissipated is I²R. Integrated over the slowdown, which energy must it equal?"], r`$\int I^2R\,dt = \frac12mv_0^2$.`),
    mc(3, r`A rod slides on rails joined by a resistor in a magnetic field B. Doubling B makes the magnetic braking force on it (same v)…`, ["2× larger", "4× larger", "½", "the same"], 1, ["The emf BLv is ∝ B, so the current is ∝ B.", "The force is ILB. With I ∝ B and another factor of B, how does F scale when B doubles?"], r`$F \propto B^2$.`, "review"),
  ],
});
