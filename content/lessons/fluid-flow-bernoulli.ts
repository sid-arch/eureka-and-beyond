import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "fluid-flow-bernoulli",
  title: "Fluid flow and Bernoulli's equation",
  summary: "Use the continuity equation for flow through pipes of changing size, and apply Bernoulli's equation to relate pressure, speed and height.",
  minutes: 35,
  objectives: [
    "Apply the continuity equation A₁v₁ = A₂v₂.",
    "State and apply Bernoulli's equation.",
    "Find the speed of fluid draining from a tank (Torricelli's result).",
  ],
  concepts: [
    { slug: "fluids", name: "Fluids", description: "Pressure, buoyancy and flow in liquids and gases.", subject: "subj_phys" },
  ],
  formulas: ["fluids"],
  blocks: [
    def("Continuity", r`For an incompressible fluid, the volume flow rate $Q = Av$ is the same everywhere along a pipe: $A_1 v_1 = A_2 v_2$. Where the pipe narrows, the fluid speeds up.`),
    example(r`Water leaves a 2 cm² hose at 1.5 m/s into a 0.5 cm² nozzle`, [
      [r`v_2 = \tfrac{A_1 v_1}{A_2} = \tfrac{2(1.5)}{0.5} = 6\ \text{m/s}`, ""],
    ]),
    def("Bernoulli's equation", r`Along a streamline of steady, non-viscous, incompressible flow: $P + \frac12\rho v^2 + \rho g h = \text{constant}$. It's conservation of energy per unit volume, and where fluid moves faster its pressure is lower.`),
    example(r`Water speeds up from 2 m/s to 6 m/s in a horizontal pipe`, [
      [r`P_1 - P_2 = \tfrac12\rho(v_2^2 - v_1^2)`, ""],
      [r`P_1 - P_2 = \tfrac12(1000)(36 - 4) = 16{,}000\ \text{Pa}`, "The pressure is lower in the narrow, fast section."],
    ]),
    example(r`Water drains from a hole 5 m below the surface of an open tank`, [
      [r`v = \sqrt{2gh} = \sqrt{2(9.8)(5)} \approx 9.9\ \text{m/s}`, "The same speed as an object dropped 5 m."],
    ]),
    callout("note", "Lift", r`Bernoulli's principle explains part of airplane lift (faster air over the wing, lower pressure), along with the wing deflecting air downward (Newton's third law).`),
    callout("application", "Where this shows up", r`Putting your thumb over a hose, perfume atomizers, carburetors and a shower curtain drawn inward by the moving spray.`),
    activity("bernoulli-pipe", { title: "Squeeze the pipe: faster flow, lower pressure", params: { mode: "pipe", a1: 8, a2: 2, v1: 1.5 } }),
    activity("bernoulli-pipe", {
      title: "Walkthrough: continuity, Bernoulli and Torricelli",
      steps: [
        { title: "The hose nozzle", body: "Like the example's 2 cm² hose and 0.5 cm² nozzle, going from 4 cm² to 1 cm² cuts the area by 4, so 1.5 m/s becomes 6 m/s.", params: { mode: "pipe", a1: 4, a2: 1, v1: 1.5, rise: 0 } },
        { title: "2 m/s to 6 m/s", body: "Speeding up from 2 to 6 m/s in a level pipe lowers the pressure by ½(1000)(36 − 4) = 16 kPa.", params: { mode: "pipe", a1: 6, a2: 2, v1: 2, p1: 150, rise: 0 } },
        { title: "Going uphill", body: "Raise the narrow section by 2 m and the pressure there drops by another ρgh ≈ 19.6 kPa.", params: { mode: "pipe", a1: 6, a2: 2, v1: 2, p1: 150, rise: 2 } },
        { title: "Draining a tank", body: "Water 5 m above a hole leaves at √(2 × 9.8 × 5) ≈ 9.9 m/s, the same speed as something dropped 5 m.", params: { mode: "tank", depth: 5, hole: 3 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(2, r`A pipe's radius halves. By what factor does the water speed change?`, 4, {}, ["Continuity: $A_1v_1 = A_2v_2$, and a pipe's area is $\\pi r^2$.", "Halving $r$ multiplies the area by $\\left(\\frac{1}{2}\\right)^2$. The speed changes by the reciprocal of that factor."], r`Area scales as $r^2$, so the area is ¼ and the speed ×4.`),
    num(2, r`Find the drain speed from a hole 1.25 m below the water surface.`, 4.95, { tolerance: 0.02, unit: "m/s" }, ["Torricelli's law: water drains from a hole a depth $h$ below the surface at $v = \\sqrt{2gh}$.", "Compute $\\sqrt{2(9.8)(1.25)}$."], r`$\sqrt{2(9.8)(1.25)} \approx 4.95$.`),
    num(3, r`Air (ρ = 1.2 kg/m³) flows over a wing at 70 m/s and under it at 60 m/s. Find the pressure difference.`, 780, { tolerance: 1, unit: "Pa" }, ["By Bernoulli's equation at roughly equal heights, faster air has lower pressure: $\\Delta P = \\frac{1}{2}\\rho(v_1^2 - v_2^2)$.", "Substitute: $\\frac{1}{2}(1.2)(70^2 - 60^2)$, with $70^2 = 4900$ and $60^2 = 3600$."], r`$\frac12(1.2)(4900 - 3600) = 780$ Pa.`),
    mc(3, r`Two ships sailing close side by side tend to…`, ["drift apart", "be pushed together", "speed up", "sink lower"], 1, ["Water squeezed through the narrow gap between the ships has to flow faster than water on their outer sides.", "Bernoulli's principle: where fluid moves faster, its pressure is lower. Compare the pressure between the ships with the pressure outside."], r`Water between them moves faster, so its pressure is lower.`, "review"),
  ],
});
