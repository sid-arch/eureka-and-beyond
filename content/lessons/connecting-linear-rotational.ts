import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "connecting-linear-rotational",
  title: "Connecting linear and rotational motion",
  summary: "Relate a point's linear motion to the rotation of the body it rides on, combine tangential and centripetal acceleration, and analyze belts, gears and unwinding strings.",
  minutes: 30,
  objectives: [
    "Use s = rθ, v = rω and aₜ = rα for points on a rotating body.",
    "Combine tangential and centripetal acceleration into total acceleration.",
    "Analyze belts, chains, gears and strings that don't slip.",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["rotational-dynamics"],
  blocks: [
    def("Two kinds of acceleration", r`A point at radius $r$ on a body with angular speed $\omega$ and angular acceleration $\alpha$ has a tangential acceleration $a_t = r\alpha$ (changing its speed) and a centripetal acceleration $a_c = r\omega^2$ (changing its direction). They are perpendicular: $a = \sqrt{a_t^2 + a_c^2}$.`),
    example(r`A point 0.3 m from the axis when ω = 4 rad/s and α = 2 rad/s²`, [
      [r`a_t = 0.3(2) = 0.6\ \text{m/s}^2`, ""],
      [r`a_c = 0.3(4^2) = 4.8\ \text{m/s}^2`, ""],
      [r`a = \sqrt{0.6^2 + 4.8^2} \approx 4.84\ \text{m/s}^2`, ""],
    ]),
    def("No-slip connections", r`A belt, chain or rope that doesn't slip moves at one linear speed everywhere along it. Where it meets two wheels, $r_1\omega_1 = r_2\omega_2$: the smaller wheel spins faster. A string unwinding from a spool has $v = R\omega$ and $a = R\alpha$.`),
    example(r`A bicycle: front sprocket 0.10 m turning at 6 rad/s; rear sprocket 0.04 m; wheel radius 0.35 m`, [
      [r`v_{chain} = 0.10(6) = 0.6\ \text{m/s}`, ""],
      [r`\omega_{rear} = \tfrac{0.6}{0.04} = 15\ \text{rad/s}`, "The rear sprocket and wheel share this ω."],
      [r`v_{bike} = 0.35(15) = 5.25\ \text{m/s}`, ""],
    ]),
    callout("application", "Where this shows up", r`Gear shifting trades pedaling speed for force, car transmissions do the same for engines, and centrifuges are rated by the acceleration at their rim.`),
    activity("wheel-kinematics", {
      title: "A point on a turning wheel: tangential and centripetal acceleration",
      params: { profile: "constant", w0: 4, alpha: 2, r: 0.3 },
      steps: [
        { title: "The lesson's example at t = 0", body: "r = 0.3 m, ω = 4 rad/s, α = 2 rad/s²: v = 1.2 m/s, aₜ = 0.6 m/s² along the rim and a꜀ = 4.8 m/s² toward the axle, for a total of about 4.84 m/s².", params: { profile: "constant", w0: 4, alpha: 2, r: 0.3 } },
        { title: "Let it run", body: "Press Play. aₜ = rα stays the same, but a꜀ = rω² grows with the square of ω, so the total acceleration swings toward the axle.", params: { profile: "constant", w0: 4, alpha: 2, r: 0.3 } },
        { title: "Steady spin", body: "With α = 0 there is no tangential acceleration at all; the point still accelerates toward the center because its direction keeps changing.", params: { profile: "constant", w0: 4, alpha: 0, r: 0.3 } },
      ],
    }),
    activity("belt-drive", {
      title: "Chain drive: the small sprocket spins faster",
      params: { r1: 0.1, r2: 0.04, w1: 6, wheel: true, wheelR: 0.35 },
      steps: [
        { title: "The bicycle example", body: "Front sprocket 0.10 m at 6 rad/s moves the chain at 0.6 m/s. The 0.04 m rear sprocket must match that speed, so ω₂ = 0.6/0.04 = 15 rad/s, and the 0.35 m wheel's rim moves at 5.25 m/s.", params: { r1: 0.1, r2: 0.04, w1: 6, wheel: true, wheelR: 0.35 } },
        { title: "Swap the sprockets", body: "Now the rear sprocket is the big one. Same chain speed, but ω₂ = 0.6/0.1 = 2.4 rad/s and the bike crawls at 0.84 m/s: an easy climbing gear.", params: { r1: 0.04, r2: 0.1, w1: 15, wheel: true, wheelR: 0.35 } },
        { title: "Equal pulleys", body: "With equal radii the driven pulley turns at the same ω as the driver. Only the ratio of radii matters.", params: { r1: 0.08, r2: 0.08, w1: 4, wheel: false } },
      ],
    }),
  ],
  questions: [
    num(2, r`Two gears mesh: a 0.05 m gear at 20 rad/s drives a 0.2 m gear. Find the large gear's ω.`, 5, { unit: "rad/s" }, ["Meshed gears share the same rim speed: v = ωr for both.", "The rim speed is 0.05 × 20 m/s; divide it by the large gear's radius, 0.2 m."], r`$\frac{0.05(20)}{0.2}$.`),
    num(2, r`A bucket's rope unwinds from a 0.1 m radius winch as the bucket falls with a = 2 m/s². Find the winch's α.`, 20, { unit: "rad/s²" }, ["The rope's linear acceleration equals the winch rim's tangential acceleration: a = αR.", "Solve for α: divide a = 2 m/s² by R = 0.1 m."], r`$\frac{a}{R}$.`),
    mc(2, r`A wheel spins at constant ω. A point on its rim has…`, ["no acceleration", "only tangential acceleration", "only centripetal acceleration", "both"], 2, ["A rim point can have tangential acceleration $a_t = \\alpha r$ (changes speed) and centripetal $a_c = \\omega^2 r$ (changes direction).", "With constant ω, α = 0. Which of $\\alpha r$ and $\\omega^2 r$ is zero?"], r`$\alpha = 0$, so $a_t = 0$.`),
    mc(3, r`Shifting a bike to a smaller rear sprocket (same pedaling) makes the bike…`, ["slower", "faster but harder to pedal", "easier to pedal", "unchanged"], 1, ["The chain moves both sprockets' rims at the same speed: v = ωr. A smaller rear sprocket then spins at what rate?", "The wheel turns with the rear sprocket. Also compare the torque the chain tension T gives on a smaller radius: τ = Tr."], r`Smaller $r_{rear}$, larger $\omega_{rear}$.`, "review"),
  ],
});
