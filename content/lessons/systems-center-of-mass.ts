import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "systems-center-of-mass",
  title: "Systems and center of mass",
  summary: "Choose systems, locate the center of mass of several objects, and use the fact that only external forces change the motion of the center of mass.",
  minutes: 30,
  objectives: [
    "Define a system and tell internal forces from external ones.",
    "Compute the center of mass of point masses: xcm = Σmx/Σm.",
    "Explain why the center of mass moves as if all external forces acted on a single particle.",
  ],
  concepts: [
    { slug: "newtons-laws", name: "Newton's laws of motion", description: "Three laws relating forces to changes in motion.", subject: "subj_phys" },
  ],
  blocks: [
    def("Systems", r`A system is whatever collection of objects you choose to analyze. Forces between objects inside the system are internal and cancel in pairs (Newton's third law). Only external forces change the motion of the system as a whole: $\sum \vec F_{ext} = M\vec a_{cm}$.`),
    def("Center of mass", r`For point masses along a line, $x_{cm} = \frac{m_1x_1 + m_2x_2 + \cdots}{m_1 + m_2 + \cdots}$, and likewise for $y$. For a uniform symmetric object, the center of mass is at its geometric center. It lies closer to the heavier mass.`),
    example(r`2 kg at x = 0 and 3 kg at x = 5 m`, [
      [r`x_{cm} = \tfrac{2(0) + 3(5)}{5} = 3\ \text{m}`, "Closer to the 3 kg mass."],
    ]),
    example(r`The Earth–Moon system (Earth 5.97 × 10²⁴ kg, Moon 7.35 × 10²² kg, 3.84 × 10⁸ m apart)`, [
      [r`x_{cm} = \tfrac{m_M d}{M_E + m_M}`, "Measured from Earth's center, where Earth's own term is zero."],
      [r`x_{cm} = \tfrac{(7.35\times10^{22})(3.84\times10^8)}{6.04\times10^{24}}`, ""],
      [r`x_{cm} \approx 4.67\times10^6\ \text{m}`, "Inside Earth (radius 6.37 × 10⁶ m); both bodies orbit this point."],
    ]),
    callout("note", "Explosions", r`If a firework shell bursts in midair, the internal forces can't change the center of mass's motion: it keeps following the original parabola until fragments hit the ground.`),
    callout("application", "Where this shows up", r`High jumpers arch over the bar so their center of mass can pass below it; trucks tip when their center of mass moves outside the base of support formed by their wheels.`),
    activity("center-of-mass", {
      title: "Find the balance point",
      steps: [
        { title: "Two masses on a rod", body: "2 kg at x = 0 and 3 kg at x = 5 m: x_cm = 15/5 = 3 m, closer to the heavier mass. Drag the masses to see it move.", params: { mode: "rod", mA: 2, xA: 0, mB: 3, xB: 5, mC: 0, xC: 8, yA: 0, yB: 0, yC: 0 } },
        { title: "Three masses in a plane", body: "2 kg at (0, 0), 2 kg at (4, 0) and 4 kg at (2, 3): y_cm = 12/8 = 1.5 m.", params: { mode: "plane", mA: 2, xA: 0, yA: 0, mB: 2, xB: 4, yB: 0, mC: 4, xC: 2, yC: 3 } },
      ],
    }),
    activity("exploding-shell", {
      title: "Burst a shell in midair: the center of mass doesn't notice",
      steps: [
        { title: "Burst at the top", body: "The shell splits at the peak. The fragments fly apart, but their center of mass keeps following the dashed parabola.", params: { speed: 20, angle: 60, when: 0.5, split: 0.5, blast: 8, direction: 0 } },
        { title: "Unequal pieces", body: "A small fragment (25%) is blasted up and back. The big piece barely changes course, and the center of mass still rides the parabola until a piece lands.", params: { speed: 22, angle: 55, when: 0.4, split: 0.25, blast: 14, direction: 135 } },
      ],
    }),
  ],
  questions: [
    num(1, r`1 kg sits at x = 0 and 4 kg at x = 10 m. Find the center of mass.`, 8, { unit: "m" }, ["$x_{cm} = \\frac{m_1x_1 + m_2x_2}{m_1 + m_2}$.", "Substitute: $x_{cm} = \\frac{1(0) + 4(10)}{1 + 4}$ m."], r`$\frac{4(10)}{5}$.`),
    num(2, r`Masses of 2 kg at (0, 0), 2 kg at (4, 0) and 4 kg at (2, 3). Find $y_{cm}$.`, 1.5, { unit: "m" }, ["Only the y-coordinates matter: $y_{cm} = \\frac{\\sum my}{\\sum m}$.", "Two of the masses sit at y = 0."], r`$\frac{4(3)}{8}$.`),
    mc(2, r`Two skaters push off each other on frictionless ice. Their center of mass…`, ["moves toward the heavier skater", "stays at rest", "moves toward the lighter skater", "accelerates"], 1, ["With no external horizontal force, what happens to the velocity of the center of mass?", "The pushes between the skaters are internal forces. How was the center of mass moving before the push?"], r`Only internal forces act horizontally.`),
    mc(3, r`Choosing "both carts" as the system in a collision means the collision forces are…`, ["external", "internal, so they don't change the total momentum", "zero", "unbalanced"], 1, ["Are the collision forces exerted by something inside or outside the chosen system?", "Both carts are in the system, so the forces form a third-law pair. What does an equal-and-opposite pair do to the total momentum?"], r`Internal forces cancel in pairs.`, "review"),
  ],
});
