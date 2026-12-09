import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "em-magnetic-flux-calculus",
  title: "Magnetic flux",
  summary: "Compute magnetic flux as ∫B·dA, including through a rectangle near a long wire where B varies, and explain why net flux through any closed surface is zero.",
  minutes: 35,
  objectives: [
    "Compute the magnetic flux Φ = ∫B·dA for uniform and non-uniform fields.",
    "Find the flux through a rectangular loop beside a long straight wire.",
    "State Gauss's law for magnetism: ∮B·dA = 0.",
  ],
  concepts: [
    { slug: "magnetism", name: "Magnetism", description: "Magnetic fields from magnets and currents, magnetic forces and electromagnetic induction.", subject: "subj_phys" },
  ],
  formulas: ["magnetism-induction", "induction-circuits"],
  blocks: [
    def("Flux", r`$\Phi_B = \int\vec B\cdot d\vec A$ (webers). For a uniform field through a flat loop, $BA\cos\theta$. Magnetic field lines always close on themselves (there are no magnetic monopoles), so through any closed surface $\oint\vec B\cdot d\vec A = 0$.`),
    example(r`A rectangular loop, b = 0.2 m along a long wire carrying 10 A, spanning 0.05 m to 0.15 m from it`, [
      [r`d\Phi = \tfrac{\mu_0I}{2\pi r}\,b\,dr`, "Strips parallel to the wire, where B is constant."],
      [r`\Phi = \tfrac{\mu_0Ib}{2\pi}\ln\tfrac{0.15}{0.05}`, ""],
      [r`\Phi = (2\times10^{-7})(10)(0.2)\ln 3 \approx 4.39\times10^{-7}\ \text{Wb}`, ""],
    ]),
    callout("application", "Where this shows up", r`Transformer cores are shaped to guide flux through both coils; current clamps measure the flux around a wire without touching it.`),
    activity("wire-loop-flux", {"title": "Slice the loop into strips to find the flux of a non-uniform field", "params": {"current": 10, "near": 0.05, "width": 0.1, "height": 0.2, "strips": 5}}),
    activity("wire-loop-flux", {"title": "Walkthrough: from strips to a logarithm", "steps": [{"title": "One strip", "body": "Using one value of B for the whole loop gives a rough answer: B is not uniform, it falls as 1/x.", "params": {"current": 10, "near": 0.05, "width": 0.1, "height": 0.2, "strips": 1}}, {"title": "More strips", "body": "Ten strips, each with nearly constant B: the sum is within a fraction of a percent.", "params": {"current": 10, "near": 0.05, "width": 0.1, "height": 0.2, "strips": 10}}, {"title": "The integral", "body": "With 40 strips the sum matches Φ = (μ₀Ih/2π) ln(0.15/0.05) ≈ 4.4 × 10⁻⁷ Wb.", "params": {"current": 10, "near": 0.05, "width": 0.1, "height": 0.2, "strips": 40}}]}, "watch"),
  ],
  questions: [
    num(2, r`B = 0.3x T (perpendicular to a rectangular loop from x = 0 to 2 m, height 1 m). Find the flux.`, 0.6, { unit: "Wb" }, ["Φ = ∫B dA with dA = (1 m) dx; integrate from 0 to 2.", "Evaluate $\\int_0^2 0.3x\\,dx = \\left[0.15x^2\\right]_0^2$."], r`$\int_0^2 0.3x\,dx$.`),
    num(3, r`A rectangular loop has side b = 0.2 m parallel to a long wire carrying 10 A and spans 0.1 m to 0.3 m from the wire. Find Φ, in units of $10^{-7}$ Wb, to two decimal places.`, 4.39, { tolerance: 0.01 }, ["For a loop beside a long wire, $\\Phi = \\frac{\\mu_0Ib}{2\\pi}\\ln\\frac{r_{far}}{r_{near}}$; the flux depends only on that ratio.", "Here the ratio is 0.3/0.1 = 3. Compute $\\frac{\\mu_0 I b}{2\\pi} = 2\\times10^{-7}(10)(0.2)$ and multiply by $\\ln 3$."], r`The ratio is still 3: same flux.`),
    mc(2, r`The net magnetic flux through a closed surface around a bar magnet is…`, ["positive", "negative", "zero", "depends on the magnet"], 2, ["Field lines of a magnet are closed loops. Are there magnetic monopoles?", "Every field line that leaves the closed surface must come back in. What is the net flux, then?"], r`No monopoles.`),
    mc(3, r`A rectangular loop lies beside a long straight current-carrying wire. Doubling the loop's distance from the wire (same ratio of far to near edge) changes the flux through it by…`, ["half", "nothing", "a quarter", "double"], 1, ["The flux ∝ $\\ln(r_{far}/r_{near})$. What happens to it if both distances double?", "Write the new ratio as $2r_{far}/(2r_{near})$ and simplify."], r`It depends only on the ratio of distances.`, "review"),
  ],
});
