import { activity, callout, def, example, lesson, mc, num, short } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "de-moivres-theorem",
  title: "De Moivre's Theorem",
  summary: "Raise complex numbers to powers with De Moivre's Theorem and find all nth roots of a complex number.",
  minutes: 30,
  objectives: [
    "Use De Moivre's Theorem to compute powers of complex numbers.",
    "Find the n distinct nth roots of a complex number.",
    "Describe the roots geometrically as vertices of a regular polygon.",
  ],
  concepts: [
    { slug: "complex-numbers", name: "Complex numbers", description: "Numbers a + bi with real a and b, where i² = −1.", subject: "subj_math" },
  ],
  formulas: ["de-moivre"],
  blocks: [
    def("De Moivre's Theorem", r`$[r(\cos\theta + i\sin\theta)]^n = r^n(\cos n\theta + i\sin n\theta)$. It follows from multiplying in polar form $n$ times.`),
    example(r`Compute $(1 + i)^8$`, [
      [r`1 + i = \sqrt{2}\left(\cos\tfrac{\pi}{4} + i\sin\tfrac{\pi}{4}\right)`, ""],
      [r`(\sqrt{2})^8(\cos 2\pi + i\sin 2\pi) = 16`, ""],
    ]),
    def("nth roots", r`The $n$ nth roots of $r(\cos\theta + i\sin\theta)$ are $\sqrt[n]{r}\left[\cos\frac{\theta + 2\pi k}{n} + i\sin\frac{\theta + 2\pi k}{n}\right]$ for $k = 0, 1, \dots, n - 1$. They're evenly spaced around a circle, forming a regular $n$-gon.`),
    example(r`Find the cube roots of $8$`, [
      [r`8 = 8(\cos 0 + i\sin 0)`, ""],
      [r`2\left(\cos\tfrac{2\pi k}{3} + i\sin\tfrac{2\pi k}{3}\right),\ k = 0, 1, 2`, ""],
      [r`2,\ -1 + i\sqrt{3},\ -1 - i\sqrt{3}`, "An equilateral triangle of points."],
    ]),
    callout("application", "Where this shows up", r`Roots of unity are central to the Fast Fourier Transform, the algorithm behind audio compression, image processing and fast multiplication of huge numbers.`),
    activity("complex-polar", {
      title: "Powers spiral and roots form polygons",
      params: { mode: "powers", r: 1.2, t: 40, n: 5 },
      steps: [
        { title: "Powers", body: "z = 1.2 at 40°: each power multiplies the modulus by 1.2 and adds 40°. z⁵ has modulus 2.49 at 200°.", params: { mode: "powers", r: 1.2, t: 40, n: 5 } },
        { title: "On the unit circle", body: "With |z| = 1 the powers stay on the circle and just rotate.", params: { mode: "powers", r: 1, t: 45, n: 8 } },
        { title: "Cube roots", body: "The three cube roots of 1 have modulus 1 and lie 120° apart: the vertices of an equilateral triangle.", params: { mode: "roots", r: 1, t: 0, n: 3 } },
        { title: "Sixth roots", body: "Six roots, 60° apart, form a regular hexagon.", params: { mode: "roots", r: 2, t: 60, n: 6 } },
      ],
    }),
  ],
  questions: [
    num(2, r`Compute the modulus of $(1 + i\sqrt{3})^5$.`, 32, {}, ["The modulus of a power is the power of the modulus: $|z^n| = |z|^n$.", "$|1 + i\\sqrt{3}| = \\sqrt{1 + 3} = 2$. Raise it to the 5th power."], r`$2^5 = 32$.`),
    mc(2, r`What is $i^{100}$ by De Moivre?`, ["1", "i", "−1", "−i"], 0, ["Write $i = \\cos\\frac{\\pi}{2} + i\\sin\\frac{\\pi}{2}$, then multiply the angle by 100.", "$\\cos(50\\pi) + i\\sin(50\\pi)$. Is $50\\pi$ a multiple of $2\\pi$?"], r`$50\pi$ is a multiple of $2\pi$: 1.`),
    num(2, r`How many distinct fifth roots does any nonzero complex number have?`, 5, {}, ["A nonzero complex number has exactly n distinct nth roots, spaced evenly around a circle.", "Apply that with n = 5."], r`5.`),
    short(3, r`Find the square roots of $i$. Use the format ±(sqrt(3)/2+1/2i).`, ["±(sqrt(2)/2+sqrt(2)/2i)", "±(√2/2+√2/2i)"], ["$i = \\cos\\frac{\\pi}{2} + i\\sin\\frac{\\pi}{2}$; a square root halves the angle.", "One root has angle $\\frac{\\pi}{4}$ and the other is its negative. Write $\\cos\\frac{\\pi}{4} + i\\sin\\frac{\\pi}{4}$ as a + bi."], r`$\pm\left(\frac{\sqrt{2}}{2} + \frac{\sqrt{2}}{2}i\right)$.`, "review"),
  ],
});
