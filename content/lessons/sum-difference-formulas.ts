import { activity, callout, def, example, lesson, mc, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sum-difference-formulas",
  title: "Sum and difference formulas",
  summary: "Use the sum and difference formulas for sine, cosine and tangent to find exact values and verify identities.",
  minutes: 30,
  objectives: [
    "State the sum and difference formulas for sine, cosine and tangent.",
    "Find exact values such as sin 75° and cos 15°.",
    "Use the formulas to simplify expressions and verify identities.",
  ],
  concepts: [
    { slug: "trig-identities", name: "Trigonometric identities", description: "Equations involving trig functions that are true for every allowed angle.", subject: "subj_math" },
  ],
  formulas: ["trig-identities"],
  blocks: [
    def("Formulas", r`$\sin(A \pm B) = \sin A\cos B \pm \cos A\sin B$. $\cos(A \pm B) = \cos A\cos B \mp \sin A\sin B$. $\tan(A \pm B) = \frac{\tan A \pm \tan B}{1 \mp \tan A\tan B}$.`),
    callout("warning", "Not distributive", r`$\sin(A + B) \ne \sin A + \sin B$. Check: $\sin(30^\circ + 60^\circ) = 1$, but $\sin 30^\circ + \sin 60^\circ \approx 1.37$.`),
    example(r`Find $\sin 75^\circ$ exactly`, [
      [r`\sin(45^\circ + 30^\circ) = \sin 45^\circ\cos 30^\circ + \cos 45^\circ\sin 30^\circ`, ""],
      [r`= \tfrac{\sqrt{2}}{2}\cdot\tfrac{\sqrt{3}}{2} + \tfrac{\sqrt{2}}{2}\cdot\tfrac{1}{2} = \tfrac{\sqrt{6} + \sqrt{2}}{4}`, r`$\approx 0.9659$.`],
    ]),
    example(r`Verify $\cos\left(x - \tfrac{\pi}{2}\right) = \sin x$`, [
      [r`\cos x\cos\tfrac{\pi}{2} + \sin x\sin\tfrac{\pi}{2}`, ""],
      [r`= \cos x \cdot 0 + \sin x \cdot 1 = \sin x`, "∎"],
    ]),
    callout("application", "Where this shows up", r`Adding waves (sound, light, AC power) with phase differences uses these formulas, and they're how rotation matrices combine two rotations.`),
    activity("angle-sum-formulas", {
      title: "Rotate twice: the sum and difference formulas",
      params: { mode: "sum", a: 45, b: 30 },
      steps: [
        { title: "sin 75°", body: "45° + 30°: sin 75° = sin 45° cos 30° + cos 45° sin 30° = (√6 + √2)/4 ≈ 0.9659.", params: { mode: "sum", a: 45, b: 30 } },
        { title: "cos 15°", body: "45° − 30°: cos 15° = cos 45° cos 30° + sin 45° sin 30° = (√6 + √2)/4.", params: { mode: "difference", a: 45, b: 30 } },
        { title: "Not additive", body: "sin(60° + 30°) = 1, but sin 60° + sin 30° ≈ 1.37.", params: { mode: "sum", a: 60, b: 30 } },
      ],
    }),
  ],
  questions: [
    short(2, r`Find $\cos 15^\circ$ exactly. Use the format (sqrt(6)+sqrt(2))/4.`, ["(sqrt(6)+sqrt(2))/4", "(√6+√2)/4"], ["Write 15° as a difference of known angles: $45^\\circ - 30^\\circ$.", "Use $\\cos(A - B) = \\cos A\\cos B + \\sin A\\sin B$ with the exact values for 45° and 30°."], r`$\frac{\sqrt{6} + \sqrt{2}}{4}$.`),
    short(2, r`Find $\sin 15^\circ$ exactly. Use the format (sqrt(6)-sqrt(2))/4.`, ["(sqrt(6)-sqrt(2))/4", "(√6-√2)/4"], ["Write 15° as a difference of special angles: $45^\\circ - 30^\\circ$.", "Use $\\sin(A - B) = \\sin A\\cos B - \\cos A\\sin B$ with A = 45°, B = 30°.", "Substitute $\\frac{\\sqrt{2}}{2}\\cdot\\frac{\\sqrt{3}}{2} - \\frac{\\sqrt{2}}{2}\\cdot\\frac{1}{2}$ and combine over 4."], r`$\sin(45^\circ - 30^\circ) = \frac{\sqrt{6} - \sqrt{2}}{4}$.`),
    mc(2, r`Simplify $\sin 50^\circ\cos 10^\circ + \cos 50^\circ\sin 10^\circ$.`, [r`$\sin 40^\circ$`, r`$\sin 60^\circ$`, r`$\cos 60^\circ$`, r`$\cos 40^\circ$`], 1, ["The pattern sin A cos B + cos A sin B is one of the sum formulas.", "It equals $\\sin(A + B)$. Here A = 50° and B = 10°, so add them."], r`$\sin(50^\circ + 10^\circ) = \sin 60^\circ = \frac{\sqrt{3}}{2}$.`),
    short(3, r`Find $\tan 105^\circ$ exactly. Use the format -2-sqrt(3).`, ["-2-sqrt(3)", "-2-√3"], ["Write 105° as $60^\\circ + 45^\\circ$ and use $\\tan(A + B) = \\frac{\\tan A + \\tan B}{1 - \\tan A\\tan B}$.", "$\\tan(60^\\circ + 45^\\circ) = \\frac{\\sqrt{3} + 1}{1 - \\sqrt{3}}$.", "Rationalize: multiply the top and bottom by $1 + \\sqrt{3}$, then simplify."], r`Rationalizing gives $-2 - \sqrt{3} \approx -3.732$.`, "review"),
  ],
});
