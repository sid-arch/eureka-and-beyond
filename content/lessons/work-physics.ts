import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "work-physics",
  title: "Work",
  summary: "Compute the work done by a constant force, including the angle between force and displacement, and recognize positive, negative and zero work.",
  minutes: 25,
  objectives: [
    "Compute W = Fd cos θ in joules.",
    "Decide when work is positive, negative or zero.",
    "Find total work as the sum of works by each force.",
  ],
  concepts: [
    { slug: "energy", name: "Work and energy", description: "Work, kinetic and potential energy, conservation of energy and power.", subject: "subj_phys" },
  ],
  formulas: ["work-energy"],
  blocks: [
    def("Work", r`A constant force $F$ acting over a displacement $d$ at angle $\theta$ does work $W = Fd\cos\theta$, measured in joules (1 J = 1 N·m). Only the component of force along the motion does work.`),
    example(r`A 50 N pull at 30° above horizontal drags a sled 10 m`, [
      [r`W = 50(10)\cos 30° \approx 433\ \text{J}`, ""],
    ]),
    example(r`Lifting a 10 kg box 2 m at constant speed`, [
      [r`W_{\text{you}} = mgh = 10(9.8)(2) = 196\ \text{J}`, ""],
      [r`W_{\text{gravity}} = -196\ \text{J}`, "Force opposite the motion."],
    ]),
    callout("tip", "Zero work", r`A force perpendicular to motion does no work: the normal force on a sliding box, or gravity on a satellite in a circular orbit.`),
    callout("application", "Where this shows up", r`Food energy is work capacity: 1 food Calorie = 4184 J, about enough to lift a 10 kg box up a 43 m building.`),
    activity("work-angle", {
      title: "Pull a sled: positive, negative and zero work",
      steps: [
        { title: "Pull at an angle", body: "50 N at 30° over 10 m: only F cos θ = 43.3 N acts along the motion, so the pull does 433 J. Press Pull to watch the work build up.", params: { force: 50, angle: 30, distance: 10, mass: 10, mu: 0 } },
        { title: "Friction does negative work", body: "Add friction. It points against the motion, so its work is negative. The normal force and gravity are perpendicular to the motion and do zero work.", params: { force: 50, angle: 0, distance: 10, mass: 10, mu: 0.3 } },
        { title: "Straight up does nothing", body: "Pull at 90°: the force is perpendicular to the motion and does no work at all, however hard you pull.", params: { force: 40, angle: 90, distance: 10, mass: 10, mu: 0 } },
        { title: "Pull backward", body: "At 180° the force opposes the motion and does negative work, like a brake.", params: { force: 50, angle: 180, distance: 10, mass: 10, mu: 0 } },
      ],
    }),
  ],
  questions: [
    num(1, r`A 20 N horizontal force pushes a cart 5 m. How much work does it do, in joules?`, 100, { unit: "J" }, ["When the force points along the displacement, work is $W = Fd$.", "Multiply the 20 N force by the 5 m distance."], r`$20 \times 5$.`),
    num(2, r`How much work does friction (8 N) do on a box sliding 3 m?`, -24, { unit: "J" }, ["Work is $W = Fd\\cos\\theta$. Friction points opposite the motion, so $\\theta = 180°$.", "Since $\\cos 180° = -1$, compute $8 \\times 3 \\times (-1)$."], r`Friction opposes motion: $-24$ J.`),
    mc(2, r`You carry a heavy bag horizontally at constant velocity. The work done by your upward force on the bag is…`, ["positive", "negative", "zero", "equal to mgh"], 2, ["Work is $W = Fd\\cos\\theta$, where θ is the angle between the force and the displacement.", "Your force on the bag is upward and the bag moves horizontally. What is $\\cos 90°$?"], r`Upward force, horizontal displacement: $\cos 90° = 0$.`),
    num(3, r`A 100 N force at 60° to the displacement acts over 4 m. Find the work, in joules.`, 200, { unit: "J" }, ["Only the component of force along the displacement does work: $W = Fd\\cos\\theta$.", "Substitute: $100 \\times 4 \\times \\cos 60°$, where $\\cos 60° = 0.5$."], r`$100 \cdot 4 \cdot 0.5$.`, "review"),
  ],
});
