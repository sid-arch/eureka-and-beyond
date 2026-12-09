import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "rotational-kinetic-energy-work",
  title: "Rotational kinetic energy and work",
  summary: "Compute rotational kinetic energy, the work done by a torque, and apply the work–energy theorem to spinning objects.",
  minutes: 30,
  objectives: [
    "Compute Krot = ½Iω².",
    "Compute the work done by a constant torque, W = τΔθ.",
    "Apply the rotational work–energy theorem, Wnet = ΔKrot.",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["rotational-dynamics"],
  blocks: [
    def("Rotational kinetic energy", r`A spinning object stores $K_{rot} = \frac12 I\omega^2$, the sum of $\frac12 mv^2$ over all its parts. An object that both moves and spins has $K = \frac12 Mv_{cm}^2 + \frac12 I_{cm}\omega^2$.`),
    def("Work by a torque", r`A constant torque turning an object through $\Delta\theta$ (radians) does work $W = \tau\Delta\theta$, and power $P = \tau\omega$. The work–energy theorem becomes $W_{net} = \Delta K_{rot}$.`),
    example(r`A flywheel (I = 10 kg·m²) spins at 100 rad/s`, [
      [r`K = \tfrac12(10)(100^2) = 50{,}000\ \text{J}`, ""],
    ]),
    example(r`A 20 N·m torque turns a wheel through 5 revolutions`, [
      [r`\Delta\theta = 5(2\pi) = 10\pi\ \text{rad}`, ""],
      [r`W = 20(10\pi) \approx 628\ \text{J}`, "If the wheel started at rest with no friction, that's its final kinetic energy."],
    ]),
    callout("application", "Where this shows up", r`Flywheel energy storage smooths power grids, and regenerative braking turns a vehicle's kinetic energy into stored energy instead of heat.`),
    activity("flywheel-work", {
      title: "Work by a torque becomes rotational kinetic energy",
      params: { profile: "constant", tau: 20, drive: 31.4, I: 10, friction: 0, w0: 0 },
      steps: [
        { title: "20 N·m through 5 revolutions", body: "W = τΔθ = 20 × 31.4 ≈ 628 J. With no friction all of it becomes ½Iω², so a 10 kg·m² flywheel ends at about 11.2 rad/s. Press Start.", params: { profile: "constant", tau: 20, drive: 31.4, I: 10, friction: 0, w0: 0 } },
        { title: "Add friction", body: "A 5 N·m friction torque takes 5 J of every radian's 20 J as heat while the motor pushes, then brings the wheel to rest. When it stops, all 628 J has become heat.", params: { profile: "constant", tau: 20, drive: 31.4, I: 10, friction: 5, w0: 0 } },
        { title: "Heavier flywheel", body: "Double I to 20 kg·m² without friction. The same 628 J of work gives the same kinetic energy, but ω is only √(2 × 628/20) ≈ 7.9 rad/s.", params: { profile: "constant", tau: 20, drive: 31.4, I: 20, friction: 0, w0: 0 } },
      ],
    }),
    activity("massive-pulley", {
      title: "Where the energy goes: falling mass and spinning pulley",
      params: { m: 2, M: 4, R: 0.1, shape: "disk" },
    }),
  ],
  questions: [
    num(2, r`A 0.5 kg·m² wheel starts at rest; a 4 N·m torque acts for 2π rad. Find its final ω, to two decimal places.`, 10.03, { tolerance: 0.02, unit: "rad/s" }, ["Work = τθ; it all becomes rotational kinetic energy ½Iω².", "W = 4(2π) = 8π J. Set $8\\pi = \\frac12(0.5)\\omega^2$ and solve for ω."], r`$W = 8\pi \approx 25.1$ J $= \frac12(0.5)\omega^2$, so $\omega = \sqrt{32\pi} \approx 10.03$.`),
    num(2, r`A motor delivers 50 N·m at 120 rad/s. Find its power.`, 6000, { unit: "W" }, ["The rotational version of P = Fv is P = τω.", "Multiply 50 N·m by 120 rad/s."], r`$\tau\omega$.`),
    mc(2, r`Doubling a flywheel's angular speed multiplies its stored energy by…`, ["2", "4", "8", "½"], 1, ["K = ½Iω². How does K scale with ω?", "Replace ω with 2ω in $\\frac12I\\omega^2$ and compare with the original."], r`$K \propto \omega^2$.`),
    mc(3, r`A hoop and a disk of equal mass and radius spin at the same ω. Which has more kinetic energy?`, ["the disk", "the hoop", "equal", "neither has any"], 1, ["Same ω, so K = ½Iω² depends only on the rotational inertia I.", "Compare rotational inertias: hoop MR² vs disk ½MR²."], r`The hoop's I is twice the disk's.`, "review"),
  ],
});
