import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "calc-connecting-linear-rotational",
  title: "Connecting linear and rotational motion",
  summary: "Differentiate s = rθ to link linear and angular quantities, and combine tangential and centripetal acceleration for points on spinning objects.",
  minutes: 30,
  objectives: [
    "Derive v = rω and aₜ = rα by differentiating s = rθ.",
    "Find total acceleration from the tangential (rα) and centripetal (rω²) parts.",
    "Apply the no-slip condition to strings, spools and gears.",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["rotational-dynamics"],
  blocks: [
    def("Differentiating arc length", r`For a point at fixed radius $r$, $s = r\theta$. Differentiating: $v = \frac{ds}{dt} = r\omega$ and $a_t = \frac{dv}{dt} = r\alpha$. The point also has $a_c = \frac{v^2}{r} = r\omega^2$ toward the axis.`),
    example(r`A string unwinds from a spool (R = 0.05 m) with θ(t) = 4t² rad`, [
      [r`s = R\theta = 0.2t^2,\ v = 0.4t`, ""],
      [r`t = 2:\ v = 0.8\ \text{m/s},\ a_t = 0.4\ \text{m/s}^2`, ""],
      [r`a_c = \tfrac{0.8^2}{0.05} = 12.8\ \text{m/s}^2`, "For a point on the rim. The string itself has only $a_t$."],
    ]),
    callout("application", "Where this shows up", r`Film reels and tape drives must adjust ω as the radius of wound material changes to keep v steady.`),
    activity("wheel-kinematics", {
      title: "A string unwinding from a spool: v = rω, aₜ = rα, a꜀ = rω²",
      params: { profile: "constant", w0: 0, alpha: 8, r: 0.05 },
      steps: [
        { title: "θ = 4t² on a 0.05 m spool", body: "Differentiating, ω = 8t and α = 8 rad/s². At t = 1 s the string moves at v = Rω = 0.4 m/s with aₜ = Rα = 0.4 m/s², while the rim also has a꜀ = Rω² = 3.2 m/s².", params: { profile: "constant", w0: 0, alpha: 8, r: 0.05 } },
        { title: "Later", body: "At t = 2 s, ω = 16 rad/s: v = 0.8 m/s, aₜ is still 0.4 m/s², but a꜀ = 12.8 m/s² now dominates the total acceleration.", params: { profile: "constant", w0: 0, alpha: 8, r: 0.05 } },
      ],
    }),
    activity("belt-drive", {
      title: "No-slip connections: r₁ω₁ = r₂ω₂",
      params: { r1: 0.1, r2: 0.04, w1: 6, wheel: true, wheelR: 0.35 },
    }),
  ],
  questions: [
    num(2, r`A wheel of radius 0.3 m has ω(t) = 2t rad/s. Find the tangential acceleration of its rim.`, 0.6, { unit: "m/s²" }, ["$a_t$ = rα, with α = dω/dt.", "α = d(2t)/dt = 2 rad/s². Multiply by r = 0.3 m."], r`$r\alpha = 0.3(2)$.`),
    num(3, r`A wheel of radius 0.3 m has ω(t) = 2t rad/s. At t = 1 s, find the magnitude of a rim point's total acceleration, to two decimal places.`, 1.34, { tolerance: 0.01, unit: "m/s²" }, ["Combine $a_t$ = rα and $a_c$ = rω² at right angles.", "At t = 1 s: ω = 2 rad/s, so $a_c$ = 0.3(2²) = 1.2 m/s²; $a_t$ = 0.6 m/s².", "a = $\\sqrt{a_t^2 + a_c^2}$ = √(0.6² + 1.2²)."], r`$a_c = 0.3(4) = 1.2$; $\sqrt{0.6^2 + 1.2^2} \approx 1.34$.`),
    mc(2, r`A string wound on a spool doesn't slip. Its linear acceleration equals…`, ["α", "Rα", "Rω²", "α/R"], 1, ["No slipping links the string's motion to the rim.", "Arc length s = Rθ. Differentiate twice with respect to time."], r`$a = R\alpha$.`),
    mc(3, r`For a wheel spinning at constant ω, a rim point's acceleration is…`, ["zero", "tangential only", "centripetal only", "both"], 2, ["Constant ω means α = 0, so $a_t$ = rα is zero.", "Is a rim point still changing direction? What acceleration does that need?"], r`$\alpha = 0$.`, "review"),
  ],
});
