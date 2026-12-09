import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "conservation-electric-energy",
  title: "Conservation of electric energy",
  summary: "Use conservation of energy, ΔK = −qΔV, to find speeds of charged particles accelerated through potential differences.",
  minutes: 30,
  objectives: [
    "Apply Ki + qVi = Kf + qVf to charged particles.",
    "Find final speeds after acceleration through a potential difference.",
    "Compare protons, electrons and alpha particles accelerated through the same voltage.",
  ],
  concepts: [
    { slug: "electrostatics", name: "Electrostatics", description: "Forces and fields produced by electric charges at rest.", subject: "subj_phys" },
  ],
  formulas: ["electric-potential"],
  blocks: [
    def("Energy conservation", r`With only electric forces doing work, $K_i + qV_i = K_f + qV_f$, so $\Delta K = -q\Delta V$. Positive charges speed up moving toward lower potential; negative charges speed up moving toward higher potential. In eV: a charge $ne$ through $V$ volts gains $nV$ eV.`),
    example(r`A proton accelerated from rest through 2000 V`, [
      [r`K = 2000\ \text{eV} = 3.20\times10^{-16}\ \text{J}`, ""],
      [r`v = \sqrt{\tfrac{2(3.20\times10^{-16})}{1.67\times10^{-27}}}`, ""],
      [r`v \approx 6.2\times10^5\ \text{m/s}`, ""],
    ]),
    example(r`An alpha particle (charge +2e) through 1000 V`, [
      [r`K = 2(1000) = 2000\ \text{eV}`, "Same energy as the proton above, from half the voltage."],
    ]),
    callout("note", "Why use eV", r`Through the same voltage, an electron and a proton gain the same energy (in eV), but the electron is about 43 times faster: $\sqrt{1836} \approx 43$.`),
    callout("application", "Where this shows up", r`X-ray tubes accelerate electrons through tens of kilovolts, and particle accelerators and mass spectrometers start by accelerating ions through known voltages.`),
    activity("charge-accelerator", {"title": "Release a charge between plates and track K + qV", "params": {"particle": "proton", "voltage": 2000}}),
    activity("charge-accelerator", {"title": "Walkthrough: same voltage, different particles", "steps": [{"title": "Proton through 2000 V", "body": "The proton gains 2000 eV = 3.2 × 10⁻¹⁶ J and reaches about 6.2 × 10⁵ m/s. Kinetic energy rises exactly as qV falls.", "params": {"particle": "proton", "voltage": 2000}}, {"title": "Alpha through 1000 V", "body": "Charge 2e through 1000 V also gives 2000 eV, from half the voltage. It is heavier, so it ends slower than the proton did.", "params": {"particle": "alpha", "voltage": 1000}}, {"title": "Electron through 2000 V", "body": "An electron starts at the low-potential plate and gains the same 2000 eV, but it is about 43 times faster than the proton.", "params": {"particle": "electron", "voltage": 2000}}, {"title": "The gap doesn't matter", "body": "Widen the gap: the field gets weaker and the trip takes longer, but the final speed depends only on ΔV.", "params": {"particle": "proton", "voltage": 2000, "gap": 5}}]}, "watch"),
  ],
  questions: [
    num(2, r`An electron accelerates from rest through 500 V. Find its kinetic energy, in units of $10^{-17}$ J.`, 8.01, { tolerance: 0.01 }, ["The work done by the field becomes kinetic energy: $K = |q|\\Delta V$.", "Multiply 1.602 × 10⁻¹⁹ C by 500 V, then express the result in units of $10^{-17}$ J."], r`$500 \times 1.602\times10^{-19}$.`),
    num(3, r`A proton starts at 3 × 10⁵ m/s and moves through a potential rise of 300 V. Find its final speed, in units of $10^5$ m/s, to one decimal place.`, 1.8, { tolerance: 0.05 }, ["A proton moving to higher potential gains potential energy, so it loses kinetic energy: $\\Delta K = -e\\Delta V$.", "Start with $K_i = \\frac12 (1.67\\times10^{-27})(3\\times10^5)^2$. Subtract $(1.602\\times10^{-19})(300)$ J.", "Solve $K_f = \\frac12 mv^2$ for $v = \\sqrt{\\frac{2K_f}{m}}$ and express it in units of $10^5$ m/s."], r`$K_i = 7.52\times10^{-17}$ J; it loses $4.81\times10^{-17}$ J, leaving $2.71\times10^{-17}$ J, so $v \approx 1.8\times10^5$ m/s.`),
    mc(2, r`An electron released between charged plates moves toward…`, ["the negative plate", "the positive plate (higher potential)", "neither", "the edge"], 1, ["Which way does the force on a negative charge point compared with the field direction?", "The field points from the positive plate to the negative plate. An electron feels a force opposite to the field."], r`Negative charges move toward higher potential.`),
    mc(3, r`An electron and a proton are accelerated through the same voltage. They gain the same…`, ["speed", "kinetic energy", "momentum", "acceleration"], 1, ["The energy gained when a charge moves through a voltage is $K = |q|\\Delta V$.", "An electron and a proton have equal-size charges but very different masses. Which quantity depends only on |q| and ΔV?"], r`$K = |q|\Delta V$ with equal |q|.`, "review"),
  ],
});
