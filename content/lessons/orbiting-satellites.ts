import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "orbiting-satellites",
  title: "Motion of orbiting satellites",
  summary: "Analyze circular and elliptical orbits with forces, energy and angular momentum; compute orbital speed, period, orbital energy and escape speed.",
  minutes: 35,
  objectives: [
    "Derive v = √(GM/r) and T = 2πr/v for circular orbits.",
    "Use total orbital energy E = −GMm/(2r).",
    "Compute escape speed, and apply Kepler's laws.",
  ],
  concepts: [
    { slug: "circular-motion", name: "Circular motion and gravitation", description: "Motion in circles, centripetal force and universal gravitation.", subject: "subj_phys" },
  ],
  formulas: ["universal-gravitation"],
  blocks: [
    def("Circular orbits", r`Gravity provides the centripetal force: $\frac{GMm}{r^2} = \frac{mv^2}{r}$, so $v = \sqrt{\frac{GM}{r}}$ and $T = \frac{2\pi r}{v}$. Squaring gives Kepler's third law, $T^2 = \frac{4\pi^2}{GM}r^3$.`),
    example(r`The ISS at 400 km altitude (r = 6.77 × 10⁶ m)`, [
      [r`v = \sqrt{\tfrac{(6.674\times10^{-11})(5.97\times10^{24})}{6.77\times10^6}}`, ""],
      [r`v \approx 7670\ \text{m/s}`, ""],
      [r`T = \tfrac{2\pi(6.77\times10^6)}{7670}`, ""],
      [r`T \approx 5540\ \text{s} \approx 92\ \text{min}`, ""],
    ]),
    def("Orbital energy", r`$K = \frac{GMm}{2r}$ and $U = -\frac{GMm}{r}$, so $E = -\frac{GMm}{2r}$. A lower orbit has less total energy but more kinetic energy: drag makes a satellite spiral down and speed up. To escape completely, $E \ge 0$: $v_{esc} = \sqrt{\frac{2GM}{R}} \approx 11.2$ km/s from Earth's surface.`),
    def("Elliptical orbits", r`In an ellipse, energy and angular momentum about the central body are both conserved. The satellite is fastest at closest approach, where $U$ is most negative.`),
    callout("application", "Where this shows up", r`GPS satellites orbit at about 20,200 km with 12-hour periods; geostationary satellites at r ≈ 42,200 km take one sidereal day (about 23 h 56 min) and appear fixed in the sky.`),
    activity("orbit-launcher", {
      title: "Launch a satellite: circular, elliptical or escape",
      params: { r0: 6.77, v: 7.67, areas: false },
      steps: [
        { title: "The ISS", body: "At r = 6.77 × 10⁶ m the circular speed is √(GM/r) ≈ 7.67 km/s, giving a period of about 92 minutes. K is exactly half the size of U, and E = −GMm/(2r).", params: { r0: 6.77, v: 7.67, areas: false } },
        { title: "A little faster", body: "Launch at 8.5 km/s from 7 × 10⁶ m: E is still negative, so the path is a closed ellipse reaching about 5800 km altitude. Turn on the equal-time areas: the satellite is fastest at closest approach.", params: { r0: 7, v: 8.5, areas: true } },
        { title: "Escape", body: "At 7 × 10⁶ m the escape speed is √(2GM/r) ≈ 10.67 km/s. At 10.7 km/s, E > 0 and the satellite never returns.", params: { r0: 7, v: 10.7, areas: false } },
        { title: "Geostationary", body: "At r = 42,160 km the circular speed is about 3.07 km/s and the period is one sidereal day, about 23.9 h.", params: { r0: 42.16, v: 3.07, areas: false } },
      ],
    }),
  ],
  questions: [
    num(2, r`A satellite's orbital radius is multiplied by 4. By what factor does its period change?`, 8, {}, ["Kepler's third law: T² ∝ r³, so T ∝ r^(3/2).", "Evaluate $4^{3/2}$: take the square root of 4, then cube it."], r`$T \propto r^{3/2} = 4^{1.5}$.`),
    num(2, r`A satellite's orbital radius is multiplied by 4. By what factor does its orbital speed change?`, 0.5, {}, ["For a circular orbit, $v = \\sqrt{GM/r}$, so $v \\propto \\frac{1}{\\sqrt r}$.", "The radius is multiplied by 4, so the speed is multiplied by $\\frac{1}{\\sqrt 4}$."], r`$v \propto \frac{1}{\sqrt r}$.`),
    mc(2, r`Astronauts on the ISS float because…`, ["there's no gravity in orbit", "they and the station are in free fall together", "the station spins", "air pressure holds them"], 1, ["Gravity at ISS altitude is still about 90% of surface gravity, so it hasn't disappeared.", "Gravity is the only force on both the astronauts and the station. What motion does that make them share?"], r`Gravity there is still about 90% of surface gravity.`),
    mc(3, r`To move a satellite to a higher circular orbit, its total energy must…`, ["decrease", "increase", "stay the same", "become zero"], 1, ["Orbital total energy is $E = -\\frac{GMm}{2r}$.", "As r grows, the fraction gets smaller. Is a smaller negative number more or less energy?"], r`$E = -\frac{GMm}{2r}$ rises toward zero as r grows, even though the final speed is lower.`, "review"),
  ],
});
