import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "calc-torque-work",
  title: "Torque and work",
  summary: "Compute the work done by torques that vary with angle as W = ∫τ dθ, including torsion springs, and relate rotational power to τω.",
  minutes: 30,
  objectives: [
    "Compute W = ∫τ dθ for torques that vary with angle.",
    "Find the energy stored in a torsion spring, ½κθ².",
    "Use P = τω and the rotational work–energy theorem.",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["rotational-dynamics"],
  blocks: [
    def("Work by a varying torque", r`As a torque turns an object through $d\theta$, it does work $dW = \tau\,d\theta$, so $W = \int_{\theta_1}^{\theta_2}\tau\,d\theta$. Power is $P = \frac{dW}{dt} = \tau\omega$, and $W_{net} = \Delta(\frac12I\omega^2)$.`),
    example(r`τ(θ) = 2θ N·m from θ = 0 to π`, [
      [r`W = \int_0^\pi 2\theta\,d\theta = \pi^2 \approx 9.87\ \text{J}`, ""],
    ]),
    def("Torsion springs", r`A twisted wire or coil exerts $\tau = -\kappa\theta$. Twisting it to angle $\theta$ stores $\int_0^\theta\kappa\theta'\,d\theta' = \frac12\kappa\theta^2$.`),
    callout("application", "Where this shows up", r`Mousetraps, clothespins and mechanical watch balance springs are torsion springs; Cavendish measured G with a torsion balance.`),
    activity("flywheel-work", {
      title: "W = ∫τ dθ for torques that vary with angle",
      params: { profile: "rising", tau: 6.28, drive: 3.14, I: 1, friction: 0, w0: 0 },
      steps: [
        { title: "τ = 2θ from 0 to π", body: "The torque rises linearly to 2π ≈ 6.28 N·m at θ = π. W = ∫₀^π 2θ dθ = π² ≈ 9.87 J, the triangle's area, all of which becomes ½Iω².", params: { profile: "rising", tau: 6.28, drive: 3.14, I: 1, friction: 0, w0: 0 } },
        { title: "A torsion spring unwinds", body: "A spring with κ = 2 N·m/rad twisted by 3 rad starts at τ = 6 N·m and falls to zero. It releases ½κθ² = 9 J.", params: { profile: "spring", tau: 6, drive: 3, I: 1, friction: 0, w0: 0 } },
        { title: "Power", body: "A steady 5 N·m on a 2 kg·m² wheel: the power readout P = τω climbs in step with ω even though τ is constant.", params: { profile: "constant", tau: 5, drive: 20, I: 2, friction: 0, w0: 0 } },
      ],
    }),
  ],
  questions: [
    num(2, r`A torsion spring (κ = 0.8 N·m/rad) is twisted through 1.5 rad. Find the stored energy.`, 0.9, { unit: "J" }, ["Torsion spring: U = ½κθ², like ½kx² for a linear spring.", "U = ½(0.8)(1.5²), with 1.5² = 2.25."], r`$\frac12(0.8)(2.25)$.`),
    num(3, r`τ(θ) = 3θ² N·m acts on a wheel (I = 0.5 kg·m²) from rest, from θ = 0 to 2 rad. Find ω.`, 5.66, { tolerance: 0.01, unit: "rad/s" }, ["W = ∫τ dθ from 0 to 2, and W = ½Iω².", "∫3θ² dθ = θ³, so W = 8 J.", "Solve 8 = ½(0.5)ω² for ω."], r`$W = \theta^3 = 8$ J $= \frac12(0.5)\omega^2$, so $\omega = \sqrt{32}$.`),
    mc(2, r`A torque opposes a wheel's rotation. The work it does is…`, ["positive", "negative", "zero", "infinite"], 1, ["W = ∫τ dθ.", "If τ and dθ point opposite ways, what is the sign of their product?"], r`$\tau$ and $d\theta$ have opposite signs.`),
    mc(3, r`On a τ–θ graph, the work done is…`, ["the slope", "the area under the curve", "the maximum torque", "τ times ω"], 1, ["W = ∫τ dθ.", "Geometrically, what does an integral of a function over an interval represent on its graph?"], r`$W = \int\tau\,d\theta$.`, "review"),
  ],
});
