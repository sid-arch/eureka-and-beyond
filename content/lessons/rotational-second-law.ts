import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "rotational-second-law",
  title: "Newton's second law in rotational form",
  summary: "Apply τ = Iα to rigid bodies, combine it with F = ma for systems with massive pulleys, and use the parallel-axis theorem.",
  minutes: 35,
  objectives: [
    "Apply τnet = Iα to rotating objects.",
    "Solve systems combining linear and rotational motion (massive pulleys).",
    "Use the parallel-axis theorem, I = Icm + Md².",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["rotational-dynamics"],
  blocks: [
    def("Rotational second law", r`$\alpha = \frac{\tau_{net}}{I}$: a net torque produces angular acceleration, resisted by rotational inertia, just as $a = \frac{F_{net}}{m}$. A massive pulley has different tensions on its two sides; their difference times $R$ is its net torque.`),
    example(r`A 2 kg mass hangs from a rope wrapped around a 4 kg solid-disk pulley (R = 0.1 m)`, [
      [r`mg - T = ma \quad\text{and}\quad TR = \tfrac12 MR^2\cdot\tfrac{a}{R}`, "Rope doesn't slip, so α = a/R."],
      [r`T = \tfrac12 Ma`, "From the torque equation."],
      [r`a = \tfrac{mg}{m + M/2} = \tfrac{19.6}{4} = 4.9\ \text{m/s}^2`, "Substituting into the hanging mass's equation."],
      [r`T = \tfrac12(4)(4.9) = 9.8\ \text{N}`, ""],
      [r`\alpha = \tfrac{4.9}{0.1} = 49\ \text{rad/s}^2`, "Half of free fall: the disk's inertia acts like an extra 2 kg."],
    ]),
    def("Parallel-axis theorem", r`For an axis parallel to one through the center of mass, a distance $d$ away: $I = I_{cm} + Md^2$. A uniform rod: $I_{cm} = \frac{1}{12}ML^2$, so about one end $I = \frac{1}{12}ML^2 + M\left(\frac L2\right)^2 = \frac13ML^2$.`),
    callout("application", "Where this shows up", r`Flywheels resist speed changes, and a tightrope walker's long pole has a large I, so a small torque gives a small, correctable wobble.`),
    activity("massive-pulley", {
      title: "A massive pulley slows the fall",
      params: { m: 2, M: 4, R: 0.1, shape: "disk" },
      steps: [
        { title: "The lesson's example", body: "2 kg hangs from a 4 kg solid-disk pulley of radius 0.1 m: a = 4.9 m/s², T = 9.8 N and α = 49 rad/s². Release it and compare the bars.", params: { m: 2, M: 4, R: 0.1, shape: "disk" } },
        { title: "Massless pulley", body: "Set M = 0: no rotational inertia, no tension needed, and the mass falls at g = 9.8 m/s².", params: { m: 2, M: 0, R: 0.1, shape: "disk" } },
        { title: "Hoop pulley", body: "Same 4 kg as a hoop: all its mass is at the rim, so I = MR² and a drops to 19.6/6 ≈ 3.27 m/s².", params: { m: 2, M: 4, R: 0.1, shape: "hoop" } },
        { title: "Bigger radius", body: "Back to the disk with R = 0.2 m. The mass's a and T don't change (I/R² = M/2 either way), but α = a/R is halved to 24.5 rad/s².", params: { m: 2, M: 4, R: 0.2, shape: "disk" } },
      ],
    }),
    activity("pivoted-rod", {
      title: "Parallel-axis theorem: move the pivot along a rod",
      params: { M: 2, L: 1.5, d: 0.75, angle: 90, ball: false },
      steps: [
        { title: "Pivot at the end", body: "d = L/2, so I = ML²/12 + M(L/2)² = ML²/3 = 1.5 kg·m², and released horizontally α = Mgd/I = 9.8 rad/s².", params: { M: 2, L: 1.5, d: 0.75, angle: 90, ball: false } },
        { title: "Pivot closer to the center", body: "d = 0.45 m: gravity's lever arm is shorter, but I falls faster (0.78 kg·m²), so α rises to about 11.3 rad/s².", params: { M: 2, L: 1.5, d: 0.45, angle: 90, ball: false } },
        { title: "Pivot at the center", body: "d = 0: gravity acts at the pivot, there is no torque, and the rod stays where it is released.", params: { M: 2, L: 1.5, d: 0, angle: 90, ball: false } },
      ],
    }),
  ],
  questions: [
    num(2, r`Find the rotational inertia of a 3 kg, 1 m rod about one end.`, 1, { unit: "kg·m²" }, ["A rod about one end: I = ⅓ML².", "Substitute M = 3 kg and L = 1 m."], r`$\frac13(3)(1)^2$.`),
    num(2, r`A grinding wheel (I = 0.2 kg·m²) is slowed by a 0.8 N·m friction torque. Find α.`, -4, { unit: "rad/s²" }, ["Use τ = Iα; a slowing torque is negative.", "Solve for α: divide −0.8 N·m by 0.2 kg·m²."], r`$\frac{-0.8}{0.2}$.`),
    num(3, r`A 2 kg mass hangs from a rope wrapped around a massless pulley (R = 0.1 m). Find the mass's acceleration a.`, 9.8, { unit: "m/s²" }, ["With a solid-disk pulley of mass M, its rotational inertia resists the motion: $a = \\frac{mg}{m + M/2}$.", "Set the pulley's mass M to zero. What is left to resist the hanging mass?"], r`With $M = 0$, $a = g$: nothing else holds the mass back.`),
    mc(3, r`On a massive pulley with an accelerating rope, the tensions on the two sides are…`, ["always equal", "different, and their difference produces the angular acceleration", "zero", "equal to the weights"], 1, ["A pulley with rotational inertia needs a net torque to speed up. Where does that torque come from?", "Each rope tension acts at the rim, a distance R from the axle, on opposite sides. When is their net torque nonzero?"], r`$(T_1 - T_2)R = I\alpha$.`, "review"),
  ],
});
