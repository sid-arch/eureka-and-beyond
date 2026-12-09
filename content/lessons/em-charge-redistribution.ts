import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "em-charge-redistribution",
  title: "Redistribution of charge between conductors",
  summary: "Find how charge divides between connected conductors by equalizing their potentials, and explain why smaller spheres get higher surface densities.",
  minutes: 30,
  objectives: [
    "Use the condition that connected conductors reach the same potential.",
    "Divide charge between connected spheres: q₁/r₁ = q₂/r₂.",
    "Compare surface charge densities and fields: σ ∝ 1/r.",
  ],
  concepts: [
    { slug: "electrostatics", name: "Electrostatics", description: "Forces and fields produced by electric charges at rest.", subject: "subj_phys" },
  ],
  formulas: ["electric-potential"],
  blocks: [
    def("Equal potentials", r`When conductors are joined by a wire, charge flows until they're at the same potential. For two distant spheres, $\frac{kq_1}{r_1} = \frac{kq_2}{r_2}$, together with charge conservation $q_1 + q_2 = Q$.`),
    example(r`10 nC shared between spheres of radius 0.1 m and 0.3 m, far apart and joined by a thin wire`, [
      [r`q_1 = Q\tfrac{r_1}{r_1 + r_2} = 10\tfrac{0.1}{0.4} = 2.5\ \text{nC}`, ""],
      [r`q_2 = 7.5\ \text{nC}`, "The bigger sphere takes more charge."],
      [r`\tfrac{\sigma_1}{\sigma_2} = \tfrac{q_1/r_1^2}{q_2/r_2^2} = \tfrac{r_2}{r_1} = 3`, "But the small sphere has 3 times the surface density and field."],
    ]),
    callout("application", "Where this shows up", r`This is why charge (and sparking) concentrates at sharp tips, and why grounding a charged object drains nearly all its charge to the enormous Earth.`),
    activity("charge-sharing", {"title": "Connect two spheres and watch the charge redistribute", "params": {"r1": 10, "r2": 30, "q1": 10, "q2": 0}}),
    activity("charge-sharing", {"title": "Walkthrough: equal potentials, unequal densities", "steps": [{"title": "Before", "body": "10 nC sits on the 0.1 m sphere; the 0.3 m sphere is neutral. Their potentials differ.", "params": {"r1": 10, "r2": 30, "q1": 10, "q2": 0}}, {"title": "Connected", "body": "Joined by a wire, charge flows until V₁ = V₂, so q₁/r₁ = q₂/r₂: 2.5 nC and 7.5 nC.", "params": {"r1": 10, "r2": 30, "q1": 10, "q2": 0, "connected": true}}, {"title": "Sharper is denser", "body": "The small sphere ends with less charge but three times the surface density (σ ∝ 1/r) and a stronger surface field: why charge crowds at sharp points.", "params": {"r1": 3, "r2": 30, "q1": 10, "q2": 0, "connected": true}}]}, "watch"),
  ],
  questions: [
    num(2, r`Spheres of radii 2 cm and 6 cm are joined and share 16 nC. Find the charge on the small sphere.`, 4, { unit: "nC" }, ["Joined spheres reach equal potential kQ/r, so each charge is proportional to its radius.", "The small sphere gets the fraction $\\frac{2}{2 + 6}$ of the 16 nC."], r`$16\cdot\frac{2}{8}$.`),
    num(2, r`10 nC is shared between spheres of radius 0.1 m and 0.3 m, far apart and joined by a thin wire. Find their common potential, to the nearest volt.`, 225, { tolerance: 1, unit: "V" }, ["Use V = kQ/r for either sphere with its final charge.", "The small sphere gets $\\frac{0.1}{0.1 + 0.3}$ of the 10 nC, so 2.5 nC on r = 0.1 m: $V = \\frac{(8.99\\times10^9)(2.5\\times10^{-9})}{0.1}$."], r`$\frac{k(2.5\times10^{-9})}{0.1}$.`),
    mc(2, r`A charged sphere touches a large grounded object. Afterward the sphere is nearly…`, ["fully charged", "neutral", "doubly charged", "opposite charge"], 1, ["Charge splits in proportion to size. How big is the Earth compared with the sphere?", "The sphere's share is $r_{sphere}/(r_{sphere} + r_{Earth})$. What is that fraction close to?"], r`Earth's huge size takes almost everything.`),
    mc(3, r`Two charged spheres of different radii, far apart, are joined by a thin wire. Afterward, which sphere has the stronger field at its surface?`, ["the larger", "the smaller", "equal", "neither has a field"], 1, ["They share V, and at a sphere's surface E = kQ/r² = V/r.", "With V the same, E ∝ 1/r. Which sphere has the smaller r?"], r`$E = \frac{V}{r}$ with V shared.`, "review"),
  ],
});
