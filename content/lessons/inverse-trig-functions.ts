import { activity, callout, def, example, lesson, mc, num, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "inverse-trig-functions",
  title: "Inverse trigonometric functions",
  summary: "Define arcsine, arccosine and arctangent on restricted domains, evaluate them exactly and with a calculator, and evaluate compositions.",
  minutes: 30,
  objectives: [
    "Explain why sine, cosine and tangent need restricted domains to have inverses.",
    "Evaluate inverse trig functions, giving answers in the correct range.",
    "Evaluate compositions such as sin(arccos x) using right triangles.",
  ],
  concepts: [
    { slug: "inverse-trig", name: "Inverse trigonometric functions", description: "Functions that return an angle from a trigonometric ratio.", subject: "subj_math" },
  ],
  blocks: [
    def("Restricted ranges", r`$\sin^{-1} x$ (arcsin) returns an angle in $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$ for $x \in [-1, 1]$. $\cos^{-1} x$ returns an angle in $[0, \pi]$. $\tan^{-1} x$ returns an angle in $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$ for any real $x$.`),
    example(r`Evaluate $\sin^{-1}\left(-\tfrac{1}{2}\right)$, $\cos^{-1}\left(-\tfrac{\sqrt{2}}{2}\right)$, $\tan^{-1}\sqrt{3}$`, [
      [r`-\tfrac{\pi}{6}`, "In [−π/2, π/2]: not 7π/6."],
      [r`\tfrac{3\pi}{4}`, "In [0, π]."],
      [r`\tfrac{\pi}{3}`, ""],
    ]),
    example(r`Evaluate $\sin\left(\cos^{-1}\tfrac{3}{5}\right)$`, [
      [r`\theta = \cos^{-1}\tfrac{3}{5},\ \text{adj } 3,\ \text{hyp } 5`, "θ is in Quadrant I."],
      [r`\text{opp} = 4 \Rightarrow \sin\theta = \tfrac{4}{5}`, ""],
    ]),
    callout("warning", "sin(sin⁻¹ x) vs sin⁻¹(sin x)", r`$\sin(\sin^{-1} x) = x$ for $x \in [-1, 1]$, but $\sin^{-1}(\sin x) = x$ only for $x \in \left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$. For example $\sin^{-1}(\sin \pi) = 0$.`),
    callout("application", "Where this shows up", r`Navigation and robotics compute headings with arctangent (often atan2), and surveying finds angles from measured lengths.`),
    activity("inverse-trig", {
      title: "Restrict, reflect and evaluate inverse trig functions",
      params: { fn: "sin", x: 0.5 },
      steps: [
        { title: "arcsin", body: "Restrict sine to [−π/2, π/2] and reflect over y = x. arcsin 0.5 = π/6 ≈ 0.5236.", params: { fn: "sin", x: 0.5 } },
        { title: "arccos", body: "Cosine is restricted to [0, π], so arccos(−0.5) = 2π/3, a second-quadrant angle.", params: { fn: "cos", x: -0.5 } },
        { title: "arctan", body: "arctan accepts any input; its outputs stay between −π/2 and π/2. arctan 1 = π/4.", params: { fn: "tan", x: 1 } },
        { title: "A composition", body: "cos(arcsin 0.6) = √(1 − 0.36) = 0.8, from a right triangle with hypotenuse 1.", params: { fn: "sin", x: 0.6 } },
      ],
    }),
  ],
  questions: [
    short(1, r`Evaluate $\cos^{-1} 0$. Use the format pi/2.`, ["pi/2", "π/2"], ["$\\cos^{-1} 0$ asks: which angle in $[0, \\pi]$ has cosine 0?", "On the unit circle, cosine is the x-coordinate. Where in $[0, \\pi]$ is the x-coordinate 0?"], r`$\frac{\pi}{2}$.`),
    short(2, r`Evaluate $\sin^{-1}\left(\frac{\sqrt{3}}{2}\right)$. Use the format pi/3.`, ["pi/3", "π/3"], ["$\\sin^{-1}$ returns an angle in $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$ whose sine is the given value.", "Which special angle in Quadrant I has sine $\\frac{\\sqrt{3}}{2}$? Think of the 30-60-90 triangle."], r`$\frac{\pi}{3}$.`),
    mc(2, r`What is $\tan^{-1}(-1)$?`, [r`$\frac{3\pi}{4}$`, r`$-\frac{\pi}{4}$`, r`$\frac{7\pi}{4}$`, r`$\frac{\pi}{4}$`], 1, ["The range of $\\tan^{-1}$ is $(-\\frac{\\pi}{2}, \\frac{\\pi}{2})$.", "Find the angle in that range where $\\sin$ and $\\cos$ have equal size but opposite signs."], r`$-\frac{\pi}{4}$.`),
    short(2, r`Evaluate $\cos\left(\tan^{-1}\frac{5}{12}\right)$. Enter a fraction.`, ["12/13"], ["Let $\\theta = \\tan^{-1}\\frac{5}{12}$ and draw a right triangle with opposite 5 and adjacent 12.", "Find the hypotenuse with the Pythagorean theorem, then cos θ = adjacent / hypotenuse."], r`Opp 5, adj 12, hyp 13: $\frac{12}{13}$.`),
    num(3, r`Evaluate $\sin^{-1}(\sin\frac{5\pi}{6})$ as a decimal multiple of π (for π/6, enter 0.1667).`, 1 / 6, { tolerance: 0.001 }, ["$\\sin^{-1}$ returns an angle in $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$, and $\\frac{5\\pi}{6}$ is outside it.", "$\\sin\\frac{5\\pi}{6} = \\frac{1}{2}$. Which angle in that range has sine $\\frac{1}{2}$? Divide it by π."], r`$\sin^{-1}\frac{1}{2} = \frac{\pi}{6}$, not $\frac{5\pi}{6}$.`, "review"),
  ],
});
