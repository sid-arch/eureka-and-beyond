import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "rotational-inertia-angular-momentum",
  title: "Rotational inertia and angular momentum",
  summary: "Understand rotational inertia, apply τ = Iα, compute rotational kinetic energy, and use conservation of angular momentum.",
  minutes: 35,
  objectives: [
    "Explain how rotational inertia depends on mass and its distance from the axis.",
    "Apply Newton's second law for rotation, τ = Iα.",
    "Use K = ½Iω² and conservation of angular momentum, L = Iω.",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["rotational-dynamics"],
  blocks: [
    def("Rotational inertia", r`$I = \sum m r^2$: mass far from the axis counts more. Common shapes of mass $M$ and radius $R$: hoop $MR^2$; solid disk $\frac12 MR^2$; solid sphere $\frac25 MR^2$. Newton's second law for rotation: $\tau_{net} = I\alpha$.`),
    example(r`A 2 kg solid disk of radius 0.5 m with a 1 N·m net torque`, [
      [r`I = \tfrac12(2)(0.5)^2 = 0.25\ \text{kg·m}^2`, ""],
      [r`\alpha = \tfrac{\tau}{I} = \tfrac{1}{0.25} = 4\ \text{rad/s}^2`, ""],
      [r`\text{at}\ \omega = 4\ \text{rad/s: } K = \tfrac12(0.25)(4^2) = 2\ \text{J}`, ""],
    ]),
    def("Angular momentum", r`$L = I\omega$. With no external torque, $L$ is conserved: $I_1\omega_1 = I_2\omega_2$.`),
    example(r`A skater pulls in her arms, reducing I from 4 to 1.6 kg·m² while spinning at 2 rad/s`, [
      [r`\omega_2 = \tfrac{I_1\omega_1}{I_2} = \tfrac{4(2)}{1.6} = 5\ \text{rad/s}`, "She spins 2.5 times faster."],
    ]),
    callout("note", "Rolling races", r`Rolling down a ramp, a solid sphere beats a solid disk, which beats a hoop. Shapes with less of their mass far out put less energy into spinning and more into moving forward, whatever their mass or radius.`),
    callout("application", "Where this shows up", r`Divers tuck to spin faster, cats right themselves in midair, and a collapsing star's spin speeds up enormously to form a pulsar.`),
    activity("inertia-elements", {
      title: "Where the mass sits: hoop, disk and sphere",
      params: { shape: "disk", M: 2, size: 0.5, n: 40 },
      steps: [
        { title: "Hoop", body: "All 2 kg sits at R = 0.5 m, so every piece contributes m R² and I = MR² = 0.5 kg·m².", params: { shape: "hoop", M: 2, size: 0.5, n: 40 } },
        { title: "Solid disk", body: "Same mass and radius, but much of the mass is near the axle, where r² is small. The rings add up to ½MR² = 0.25 kg·m².", params: { shape: "disk", M: 2, size: 0.5, n: 40 } },
        { title: "Solid sphere", body: "Even more mass is close to the axis: I = ⅖MR² = 0.2 kg·m². The bars on the right rank the shapes; this is why a sphere wins a rolling race.", params: { shape: "sphere", M: 2, size: 0.5, n: 40 } },
      ],
    }),
    activity("spin-conservation", {
      title: "Pull the arms in: L stays fixed, ω climbs",
      params: { mode: "skater", hand: 2, r: 0.85, w0: 2 },
      steps: [
        { title: "Arms out", body: "Hands with 2 kg each at 0.85 m: I = 1 + 2(2)(0.85²) ≈ 3.89 kg·m², spinning at 2 rad/s, so L ≈ 7.8 kg·m²/s.", params: { mode: "skater", hand: 2, r: 0.85, w0: 2 } },
        { title: "Arms in", body: "Now drag the hands' distance slider down to 0.3 m. I drops to 1.36 kg·m², and since L can't change, ω rises to about 5.7 rad/s. The K bar grows almost three times: her muscles did that work.", params: { mode: "skater", hand: 2, r: 0.85, w0: 2 } },
      ],
    }),
  ],
  questions: [
    num(2, r`Find the rotational inertia of a 3 kg hoop of radius 0.2 m.`, 0.12, { tolerance: 0.001, unit: "kg·m²" }, ["For a thin hoop, all the mass is at radius $R$, so $I = MR^2$.", "Substitute: $3 \\times 0.2^2$."], r`$MR^2 = 3(0.04)$.`),
    num(2, r`A wheel with I = 0.5 kg·m² gets a 2 N·m net torque. Find α.`, 4, { unit: "rad/s²" }, ["Newton's second law for rotation: $\\tau = I\\alpha$.", "Solve for $\\alpha = \\frac{\\tau}{I} = \\frac{2}{0.5}$."], r`$\frac{2}{0.5}$.`),
    num(3, r`A spinning stool (I = 3 kg·m²) turns at 2 rad/s. The rider extends weights so I = 6 kg·m². Find the new ω.`, 1, { unit: "rad/s" }, ["No outside torque acts, so angular momentum $L = I\\omega$ is conserved.", "Set $3 \\times 2 = 6\\omega$ and solve for ω."], r`$\frac{3(2)}{6}$.`),
    mc(3, r`A spinning skater pulls her arms in. Her rotational kinetic energy…`, ["stays the same", "increases", "decreases", "becomes zero"], 1, ["Angular momentum $L$ is conserved, and rotational KE can be written $K = \\frac{L^2}{2I}$.", "With $L$ fixed, what happens to $K$ as $I$ gets smaller? Her muscles do work pulling her arms in."], r`$K = \frac{L^2}{2I}$: same $L$, smaller $I$. The extra energy comes from the work her muscles do.`, "review"),
  ],
});
