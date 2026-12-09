import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "rotational-inertia-integration",
  title: "Rotational inertia by integration",
  summary: "Derive rotational inertias of rods, hoops and disks with I = ∫r² dm, handle non-uniform density, and use the parallel-axis theorem.",
  minutes: 40,
  objectives: [
    "Set up I = ∫r² dm with dm = λ dx or dm = σ dA.",
    "Derive I for a rod (center and end) and a solid disk.",
    "Use the parallel-axis theorem, I = Icm + Md².",
  ],
  concepts: [
    { slug: "rotation", name: "Rotational motion", description: "Angular kinematics, torque, rotational inertia and angular momentum.", subject: "subj_phys" },
  ],
  formulas: ["calculus-rotation"],
  blocks: [
    def("Definition", r`For a continuous object, $I = \int r^2\,dm$, where $r$ is each piece's distance from the axis. Choose $dm$ so every bit of it sits at the same $r$.`),
    example(r`A uniform rod (mass M, length L) about one end`, [
      [r`dm = \tfrac{M}{L}dx`, ""],
      [r`I = \int_0^L x^2\tfrac{M}{L}\,dx = \tfrac13 ML^2`, ""],
    ]),
    example(r`A uniform solid disk (mass M, radius R) about its center`, [
      [r`dm = \sigma(2\pi r\,dr),\ \sigma = \tfrac{M}{\pi R^2}`, "Thin rings of radius r."],
      [r`I = \int_0^R r^2\,\sigma 2\pi r\,dr = \tfrac{\pi\sigma R^4}{2}`, ""],
      [r`I = \tfrac12 MR^2`, ""],
    ]),
    example(r`A 2 m rod with density λ = 3x kg/m, about x = 0`, [
      [r`I = \int_0^2 x^2(3x)\,dx`, ""],
      [r`I = \tfrac34 x^4\Big|_0^2 = 12\ \text{kg·m}^2`, ""],
    ]),
    def("Parallel-axis theorem", r`$I = I_{cm} + Md^2$ for an axis a distance $d$ from a parallel axis through the center of mass. Check: rod about its center, $\frac{1}{12}ML^2 + M\left(\frac L2\right)^2 = \frac13ML^2$.`),
    callout("application", "Where this shows up", r`Engineers compute I for turbine blades, flywheels and figure skaters' body positions; rims are made light because $r^2$ weights them heavily.`),
    activity("inertia-elements", {
      title: "Build I = ∫r² dm from slices",
      params: { shape: "rod-end", M: 2, size: 1, n: 4 },
      steps: [
        { title: "A rod about one end, 4 pieces", body: "Four 0.5 kg pieces at their midpoints: Σmr² = 0.65625 kg·m², about 1.6% below the exact ML²/3 ≈ 0.6667 kg·m².", params: { shape: "rod-end", M: 2, size: 1, n: 4 } },
        { title: "100 pieces", body: "As N grows the sum becomes the integral ∫₀ᴸ x² λ dx = ML²/3; the error is now a few thousandths of a percent.", params: { shape: "rod-end", M: 2, size: 1, n: 100 } },
        { title: "A disk from rings", body: "Each thin ring at radius r has mass (2M r dr)/R² and adds r² dm. The rings sum to ½MR².", params: { shape: "disk", M: 2, size: 0.5, n: 20 } },
        { title: "Density λ = 3x", body: "A 2 m rod with λ = 3x has M = 6 kg, with most of it at the far end. ∫₀² 3x · x² dx = 12 kg·m², as in the lesson's example.", params: { shape: "rod-linear", M: 6, size: 2, n: 50 } },
      ],
    }),
    activity("pivoted-rod", {
      title: "Parallel-axis theorem: I = ML²/12 + Md²",
      params: { M: 2, L: 1.5, d: 0.75, angle: 90, ball: false },
    }),
  ],
  questions: [
    num(2, r`Find I of a 4 kg, 3 m uniform rod about its center.`, 3, { unit: "kg·m²" }, ["A rod about its center: I = (1/12)ML².", "I = (1/12)(4)(3²)."], r`$\frac{1}{12}(4)(9)$.`),
    num(3, r`A 1 m rod has λ = 6x kg/m. Find I about x = 0.`, 1.5, { unit: "kg·m²" }, ["I = ∫x² dm = ∫x²λ dx from 0 to 1.", "x²λ = 6x³. Its antiderivative is 1.5x⁴; evaluate from 0 to 1."], r`$\int_0^1 6x^3\,dx = 1.5$.`),
    num(2, r`A 2 kg disk of radius 0.5 m rotates about a parallel axis through its rim. Find I.`, 0.75, { unit: "kg·m²" }, ["Parallel-axis theorem: I = $I_{cm}$ + Md², with d = R here.", "$I_{cm}$ = ½MR² = ½(2)(0.5²) for the disk. Add Md² = 2(0.5²)."], r`$\frac12(2)(0.25) + 2(0.25)$.`),
    mc(3, r`Of these 1 kg, 1 m radius objects, which has the largest I about its central axis?`, ["solid sphere", "solid disk", "thin hoop", "thin rod along a diameter"], 2, ["I sums mr². Mass farther from the axis counts more.", "For each object, ask how much of its mass sits at the full distance R from the axis."], r`All of a hoop's mass is at r = R.`, "review"),
  ],
});
