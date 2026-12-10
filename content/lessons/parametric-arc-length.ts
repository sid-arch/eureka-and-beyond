import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "parametric-arc-length",
  title: "Finding arc lengths of curves given by parametric equations",
  summary: "Compute the length of a parametric curve with L = ∫√((dx/dt)² + (dy/dt)²) dt, and interpret it as distance traveled.",
  minutes: 25,
  objectives: [
    "Set up L = ∫ₐᵇ √(x′(t)² + y′(t)²) dt.",
    "Evaluate it exactly or with technology.",
    "Distinguish distance traveled from displacement.",
  ],
  concepts: [
    { slug: "parametric-curves", name: "Parametric curves", description: "Curves traced by (x(t), y(t)) as a parameter t varies.", subject: "subj_math" },
  ],
  blocks: [
    def("Parametric arc length", r`If the curve is traced once for $a \le t \le b$: $L = \int_a^b \sqrt{\left(\frac{dx}{dt}\right)^2 + \left(\frac{dy}{dt}\right)^2}\,dt$. The integrand is the speed, so $L$ is the distance traveled.`),
    example(r`$x = \cos t$, $y = \sin t$, $0 \le t \le 2\pi$`, [
      [r`\sqrt{\sin^2 t + \cos^2 t} = 1`, "Constant speed."],
      [r`L = \int_0^{2\pi} 1\,dt = 2\pi`, "The circumference."],
    ]),
    example(r`$x = t^2$, $y = \tfrac{2}{3}t^3$, $0 \le t \le 1$`, [
      [r`\sqrt{4t^2 + 4t^4} = 2t\sqrt{1 + t^2}`, ""],
      [r`L = \tfrac{2}{3}\left[(1 + t^2)^{3/2}\right]_0^1`, "Substitute u = 1 + t²."],
      [r`= \tfrac{2}{3}(2\sqrt{2} - 1) \approx 1.219`, ""],
    ]),
    callout("warning", "Traced twice?", r`If the parameter interval traces part of the curve twice (like $0 \le t \le 4\pi$ for a circle), the integral counts it twice: that's distance traveled, not the length of the curve.`),
    callout("application", "Where this shows up", r`A car's odometer reports the arc length of its path, while the displacement shown by GPS is the straight-line change in position.`),
    activity("arc-length", {"title": "Length of a parametric path", "params": {"case": "param", "end": 1, "n": 8}, "steps": [{"title": "x = t², y = (2/3)t³", "body": "The speed is 2t√(1 + t²); its integral from 0 to 1 is about 1.219.", "params": {"case": "param", "end": 1, "n": 32}}, {"title": "A circle", "body": "x = cos t, y = sin t has speed 1, so the length up to 2π is the circumference 2π.", "params": {"case": "circle", "end": 6.2832, "n": 32}}, {"title": "Traced twice", "body": "Go past 2π and the integral counts the circle again: distance traveled, not the curve's length.", "params": {"case": "circle", "end": 12.5, "n": 64}}]}),
  ],
  questions: [
    num(1, r`Find the length of $x = 3t$, $y = 4t$ for $0 \le t \le 2$.`, 10, {}, ["Parametric length is $\\int \\sqrt{(dx/dt)^2 + (dy/dt)^2}\\,dt$.", "dx/dt = 3 and dy/dt = 4, so the speed is constant at $\\sqrt{9 + 16}$. Multiply by the time interval."], r`Speed 5, time 2.`),
    num(2, r`Find the distance traveled by $x = 2\cos t$, $y = 2\sin t$ for $0 \le t \le \pi$, to three decimal places.`, 6.283, { tolerance: 0.002 }, ["Distance traveled is $\\int_0^\\pi \\sqrt{(x')^2 + (y')^2}\\,dt$.", "$x' = -2\\sin t$ and $y' = 2\\cos t$, so the speed is $\\sqrt{4\\sin^2 t + 4\\cos^2 t} = 2$. Multiply by the length of the interval."], r`Speed 2, time $\pi$: $2\pi$.`),
    mc(2, r`Which integral gives the length of $x = e^t$, $y = t$ on $[0, 1]$?`, [r`$\int_0^1 \sqrt{e^{2t} + 1}\,dt$`, r`$\int_0^1 (e^t + 1)\,dt$`, r`$\int_0^1 \sqrt{e^t + t}\,dt$`, r`$\int_0^1 \sqrt{1 + e^t}\,dt$`], 0, ["Parametric length is $\\int_0^1 \\sqrt{(x')^2 + (y')^2}\\,dt$.", "Find $x' $ for $x = e^t$ and $y'$ for y = t, square each, and match the integrand."], r`$x' = e^t$, $y' = 1$.`),
    num(3, r`A particle moves with $x = \cos t$, $y = \sin t$ for $0 \le t \le 4\pi$. What total distance does it travel? Three decimal places.`, 12.566, { tolerance: 0.003 }, ["Distance traveled integrates speed over the whole time, even if the path repeats.", "The speed is $\\sqrt{\\sin^2 t + \\cos^2 t} = 1$. Multiply by the length of $[0, 4\\pi]$."], r`Twice around: $4\pi$ (the curve itself has length $2\pi$).`, "review"),
  ],
});
