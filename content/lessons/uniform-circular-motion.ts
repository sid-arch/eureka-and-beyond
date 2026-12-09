import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "uniform-circular-motion",
  title: "Uniform circular motion",
  summary: "Explain why motion in a circle at constant speed is accelerated, compute centripetal acceleration and force, and identify which real force provides it.",
  minutes: 30,
  objectives: [
    "Compute v = 2πr/T and centripetal acceleration a = v²/r.",
    "Explain that the net force points toward the center.",
    "Identify the force supplying the centripetal force (tension, friction, gravity, normal force).",
  ],
  concepts: [
    { slug: "circular-motion", name: "Circular motion and gravitation", description: "Motion in circles, centripetal force and universal gravitation.", subject: "subj_phys" },
  ],
  formulas: ["centripetal-acceleration"],
  blocks: [
    def("Centripetal acceleration", r`At constant speed in a circle, velocity keeps changing direction, so the object accelerates toward the center: $a_c = \frac{v^2}{r}$. By Newton's second law the net force is also inward: $F_c = \frac{mv^2}{r}$.`),
    example(r`A 1000 kg car rounds a curve of radius 50 m at 20 m/s`, [
      [r`a_c = \tfrac{20^2}{50} = 8\ \text{m/s}^2`, ""],
      [r`F_c = 1000(8) = 8000\ \text{N}`, "Supplied by friction between tires and road."],
    ]),
    example(r`A 0.5 kg ball on a 1.2 m string makes one turn every 0.8 s`, [
      [r`v = \tfrac{2\pi(1.2)}{0.8} \approx 9.42\ \text{m/s}`, ""],
      [r`T_{\text{string}} = \tfrac{0.5(9.42)^2}{1.2} \approx 37\ \text{N}`, "Ignoring gravity's small effect."],
    ]),
    callout("warning", "No outward force", r`"Centrifugal force" isn't a real force on the object. If the string breaks, the ball flies off along the tangent, not outward along the radius.`),
    callout("application", "Where this shows up", r`Highway curves are banked and given speed limits so that friction plus the tilted normal force can supply $\frac{mv^2}{r}$; centrifuges spin samples to separate them.`),
    activity("circular-motion", {
      title: "Whirl a ball, then cut the string",
      steps: [
        { title: "Velocity is tangent", body: "At constant speed the velocity arrow is always tangent to the circle, while the acceleration v²/r points to the center. Press Play.", params: { radius: 1.2, speed: 4, mass: 0.5, at: 0 } },
        { title: "Double the speed", body: "At 8 m/s on the same circle the centripetal acceleration and the tension become four times as large: F = mv²/r.", params: { radius: 1.2, speed: 8, mass: 0.5, at: 0 } },
        { title: "Cut the string", body: "Press Play, then Cut the string. With no inward force the ball moves off in a straight line along the tangent. It does not fly outward.", params: { radius: 1.5, speed: 3, mass: 0.5, at: 0 } },
      ],
    }),
  ],
  questions: [
    num(1, r`Find the centripetal acceleration of a point moving at 6 m/s on a circle of radius 3 m.`, 12, { unit: "m/s²" }, ["Centripetal acceleration is $a_c = \\frac{v^2}{r}$.", "Substitute $v = 6$ m/s and $r = 3$ m: $\\frac{6^2}{3}$."], r`$\frac{36}{3}$.`),
    mc(2, r`If the speed doubles on the same circle, the centripetal force…`, ["doubles", "quadruples", "halves", "stays the same"], 1, ["Centripetal force is $F = \\frac{mv^2}{r}$. How does it depend on $v$?", "Since $F \\propto v^2$, replace $v$ with $2v$ and see what factor comes out."], r`$F \propto v^2$.`),
    num(2, r`A 0.2 kg stone whirls at 5 m/s on a 0.5 m string (horizontal circle). Find the tension, in newtons.`, 10, { unit: "N" }, ["The string's tension provides the centripetal force: $T = \\frac{mv^2}{r}$.", "Substitute: $T = \\frac{0.2 \\times 5^2}{0.5}$."], r`$\frac{0.2 \cdot 25}{0.5}$.`),
    mc(3, r`What supplies the centripetal force for the Moon orbiting Earth?`, ["Tension", "Friction", "Earth's gravity", "The Moon's inertia"], 2, ["The centripetal force must be a real force pulling the Moon toward Earth's center.", "There's no string and no surface between Earth and the Moon. Which force acts across empty space?"], r`Gravity points toward Earth's center.`, "review"),
  ],
});
