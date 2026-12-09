import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "density-pressure",
  title: "Density and pressure",
  summary: "Use density and pressure, compute pressure at depth in a fluid, and explain hydraulic systems with Pascal's principle.",
  minutes: 30,
  objectives: [
    "Compute density ρ = m/V and pressure P = F/A.",
    "Find pressure at depth, P = P₀ + ρgh, and tell gauge pressure from absolute pressure.",
    "Apply Pascal's principle to hydraulic lifts.",
  ],
  concepts: [
    { slug: "fluids", name: "Fluids", description: "Pressure, buoyancy and flow in liquids and gases.", subject: "subj_phys" },
  ],
  formulas: ["fluids"],
  blocks: [
    def("Density and pressure", r`Density $\rho = \frac{m}{V}$ (water: 1000 kg/m³). Pressure is force per area: $P = \frac{F}{A}$, in pascals (1 Pa = 1 N/m²). Atmospheric pressure at sea level is about 101,300 Pa.`),
    def("Pressure at depth", r`In a fluid at rest, $P = P_0 + \rho g h$. The term $\rho g h$ is the gauge pressure; $P$ is the absolute pressure. Pressure depends on depth only, not on the container's shape.`),
    example(r`A diver 10 m below the surface of fresh water`, [
      [r`P_{gauge} = 1000(9.8)(10) = 98{,}000\ \text{Pa}`, ""],
      [r`P = 101{,}300 + 98{,}000 = 199{,}300\ \text{Pa}`, "About twice atmospheric pressure."],
    ]),
    def("Pascal's principle", r`Pressure applied to an enclosed fluid is transmitted undiminished everywhere in it. A hydraulic lift gives $\frac{F_1}{A_1} = \frac{F_2}{A_2}$: a small force on a small piston lifts a large load on a large piston, through a shorter distance.`),
    example(r`A 100 N push on a piston; the output piston has 50 times the area`, [
      [r`F_2 = 100 \times 50 = 5000\ \text{N}`, ""],
    ]),
    callout("application", "Where this shows up", r`Car brakes and lifts are hydraulic; dams are thicker at the bottom where the pressure is highest; your ears pop as outside pressure changes.`),
    activity("fluid-pressure", { title: "Dive with a pressure probe: P = P₀ + ρgh", params: { mode: "depth", fluid: "water", depth: 5 } }),
    activity("fluid-pressure", {
      title: "Walkthrough: depth, density, shape and Pascal's principle",
      steps: [
        { title: "The diver at 10 m", body: "Gauge pressure ρgh = 98 kPa; adding the atmosphere's 101.3 kPa gives 199.3 kPa, about twice atmospheric.", params: { mode: "depth", fluid: "water", depth: 10, shape: "straight" } },
        { title: "Shape doesn't matter", body: "Same 10 m depth in a funnel-shaped tank: exactly the same pressure. Only depth and density count.", params: { mode: "depth", fluid: "water", depth: 10, shape: "funnel" } },
        { title: "Denser fluid", body: "Mercury is 13.6 times denser, so just 1 m of it gives about 133 kPa of gauge pressure.", params: { mode: "depth", fluid: "mercury", depth: 1, shape: "straight" } },
        { title: "Hydraulic lift", body: "A 100 N push on a piston with 1/50 the area of the output lifts 5000 N. The load rises only 1/50 as far, so work in equals work out.", params: { mode: "hydraulic", force: 100, a1: 10, a2: 500, push: 10 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(1, r`A 2.7 kg block has a volume of 0.001 m³. Find its density.`, 2700, { unit: "kg/m³" }, ["Density is mass divided by volume: $\\rho = \\frac{m}{V}$.", "Divide 2.7 kg by 0.001 m³."], r`$\frac{2.7}{0.001}$ (aluminum).`),
    num(2, r`A 600 N person stands on 0.04 m² of shoe soles. Find the pressure.`, 15000, { unit: "Pa" }, ["Pressure is force divided by area: $P = \\frac{F}{A}$.", "Divide 600 N by 0.04 m²."], r`$\frac{600}{0.04}$.`),
    num(2, r`Find the gauge pressure 3 m deep in a pool.`, 29400, { unit: "Pa" }, ["Gauge pressure at depth $h$ in a fluid is $P = \\rho gh$.", "Use water's density 1000 kg/m³: $1000 \\times 9.8 \\times 3$."], r`$1000(9.8)(3)$.`),
    mc(3, r`Three containers of different shapes are filled with water to the same depth. The pressure at the bottom is…`, ["greatest in the widest", "greatest in the narrowest", "the same in all three", "greatest in the one with most water"], 2, ["Fluid pressure at a depth is $P = \\rho gh$. Which quantities in that formula differ between the containers?", "Shape, width and total amount of water don't appear in $\\rho gh$. Compare the depths."], r`Only depth matters.`, "review"),
  ],
});
