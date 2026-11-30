import { activity, callout, def, example, lesson, mc, num, text } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "sine-cosine-graphs",
  title: "Graphs of sine and cosine",
  summary: "Build the sine and cosine graphs from the unit circle and identify their period, amplitude, midline, zeros, maximums and minimums.",
  minutes: 25,
  objectives: [
    "Generate the graphs of y = sin x and y = cos x from the unit circle.",
    "Identify period, amplitude, midline, zeros and extrema of the parent graphs.",
    "Relate sine and cosine as horizontal shifts of each other.",
  ],
  concepts: [
    { slug: "trig-functions", name: "Trigonometric functions", description: "Sine, cosine and related functions of an angle, defined on the unit circle.", subject: "subj_math" },
  ],
  formulas: ["sinusoid"],
  blocks: [
    text(r`As an angle $x$ (in radians) turns around the unit circle, $\sin x$ is the height of the point and $\cos x$ is its horizontal position. Plot those values against $x$ and you get waves that repeat every $2\pi$.`),
    activity("unit-circle", { title: "Trace sine and cosine on the unit circle" }),
    def("Key features", r`Both have period $2\pi$, amplitude 1, midline $y = 0$ and range $[-1, 1]$. $\sin x$: zeros at $0, \pi, 2\pi$; max at $\frac{\pi}{2}$; min at $\frac{3\pi}{2}$. $\cos x$: max at $0$; zeros at $\frac{\pi}{2}, \frac{3\pi}{2}$; min at $\pi$.`),
    text(r`The cosine graph is the sine graph shifted left by $\frac{\pi}{2}$: $\cos x = \sin\left(x + \frac{\pi}{2}\right)$. Sine is odd (symmetric about the origin) and cosine is even (symmetric about the y-axis).`),
    activity("sinusoid", { title: "Switch between sin and cos", params: { A: 1, B: 1, C: 0, D: 0 } }),
    example(r`Where on $[0, 2\pi]$ is $\sin x = -1$, and what is $\cos\pi$?`, [
      [r`x = \tfrac{3\pi}{2}`, "The bottom of the unit circle."],
      [r`\cos\pi = -1`, "The leftmost point."],
    ]),
    callout("application", "Where this shows up", r`Sound waves, alternating current, tides, daylight hours over a year and circular motion are all modeled by sine and cosine.`),
  ],
  questions: [
    num(1, r`What is the period of $y = \sin x$, as a multiple of π? Enter the coefficient (for 2π, enter 2).`, 2, {}, ["The period is how far x moves before the graph repeats.", "One full trip around the unit circle brings sine back to its starting value. What angle is one full trip?"], r`$2\pi$.`),
    mc(2, r`Where on $[0, 2\pi)$ does $\cos x = 0$?`, [r`$0, \pi$`, r`$\frac{\pi}{2}, \frac{3\pi}{2}$`, r`$\frac{\pi}{4}, \frac{5\pi}{4}$`, r`$\pi$ only`], 1, ["On the unit circle, $\\cos x$ is the x-coordinate.", "Where on the unit circle is the x-coordinate 0? Name those angles between 0 and $2\\pi$."], r`At the top and bottom of the unit circle.`),
    mc(2, r`Which is true?`, [r`$\sin x = \cos\left(x - \frac{\pi}{2}\right)$`, r`$\sin x = \cos x$ for all x`, r`$\cos x = -\sin x$`, r`$\sin(-x) = \sin x$`], 0, ["Test each option at a convenient angle such as $x = 0$ or $x = \\frac{\\pi}{2}$.", "Remember that sine and cosine have the same shape, just shifted by a quarter period, $\\frac{\\pi}{2}$."], r`Cosine shifted right by $\frac{\pi}{2}$ is sine.`),
    num(3, r`What is the maximum value of $y = \cos x$ on $[0, 2\pi]$, and at how many points does it occur? Enter the number of points.`, 2, {}, ["The maximum of $\\cos x$ is 1. Where on $[0, 2\\pi]$ does $\\cos x = 1$?", "Cosine is 1 where the unit-circle point is $(1, 0)$. Count those angles in the closed interval, including both endpoints."], r`Two points: $0$ and $2\pi$.`, "review"),
  ],
});
