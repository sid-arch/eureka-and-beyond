import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "disc-method-other-axes",
  title: "Volume with disc method: revolving around other axes",
  summary: "Revolve regions about horizontal or vertical lines other than the axes by measuring each radius as a distance to that line.",
  minutes: 25,
  objectives: [
    "Write the radius as |curve − axis| for a line y = k or x = h.",
    "Set up disc integrals about other lines.",
    "Check the region touches the axis (otherwise it's a washer).",
  ],
  concepts: [
    { slug: "volume-integrals", name: "Volume by integration", description: "Finding volumes by adding up the areas of thin slices with an integral.", subject: "subj_math" },
  ],
  blocks: [
    def("Radius to a line", r`Revolving about $y = k$, the radius at $x$ is the vertical distance from the curve to the line: $R(x) = |f(x) - k|$. Revolving about $x = h$, use $R(y) = |g(y) - h|$.`),
    example(r`Revolve the region between $y = \sqrt{x}$ and $y = 2$, $0 \le x \le 4$, about $y = 2$`, [
      [r`R(x) = 2 - \sqrt{x}`, "Distance from the curve up to the line."],
      [r`V = \pi\int_0^4 (4 - 4\sqrt{x} + x)\,dx`, ""],
      [r`= \pi\left(16 - \tfrac{64}{3} + 8\right) = \tfrac{8\pi}{3} \approx 8.38`, ""],
    ]),
    callout("warning", "Disc or washer?", r`A disc needs the region to touch the axis of rotation along the whole interval. If there's a gap, the solid has a hole: use washers.`),
    callout("application", "Where this shows up", r`Designers revolve a profile about an offset line to model hollow rings and grooved wheels; the radius is always measured to the actual axis.`),
    activity("revolve-axis", {"title": "Revolve about the line y = 2", "params": {"case": "disc", "k": 2, "x": 1}, "steps": [{"title": "Discs about y = 2", "body": "The region between y = √x and y = 2 touches the axis y = 2 all along, so each slice is a disc of radius 2 − √x. V = 8π/3.", "params": {"case": "disc", "k": 2, "x": 1}}, {"title": "Move the axis", "body": "Revolve the same region about y = 3: now there is a gap, so each slice is a washer.", "params": {"case": "disc", "k": 3, "x": 1}}, {"title": "Classic disc", "body": "The region under y = √x revolved about the x-axis gives discs of radius √x: V = 8π.", "params": {"case": "under", "k": 0, "x": 2}}, {"title": "Axis below", "body": "About y = −1 the radii become √x + 1 and 1: a washer again.", "params": {"case": "under", "k": -1, "x": 2}}]}),
  ],
  questions: [
    num(2, r`Revolve the region between $y = x^2$ and $y = 1$ about $y = 1$. Find the volume, to three decimal places.`, 3.351, { tolerance: 0.002 }, ["Discs: $V = \\pi\\int R^2\\,dx$, with R the distance from the curve to $y = 1$.", "$R = 1 - x^2$ on $[-1, 1]$: $V = \\pi\\int_{-1}^{1}(1 - x^2)^2\\,dx$."], r`$\pi\int_{-1}^{1}(1 - x^2)^2\,dx = \frac{16\pi}{15}$.`),
    mc(2, r`About the line $y = -1$, a curve point at height $y = 3$ has radius…`, ["2", "3", "4", "−4"], 2, ["The radius is the distance from the point to the axis of rotation.", "Distance between heights 3 and −1 is $3 - (-1)$."], r`$3 - (-1) = 4$.`),
    num(2, r`Revolve the region between $x = y^2$ and $x = 4$ about $x = 4$. Find the volume, to two decimal places.`, 107.23, { tolerance: 0.05 }, ["Integrate in y: the radius is the horizontal distance from $x = y^2$ to $x = 4$.", "$R(y) = 4 - y^2$ for $-2 \\le y \\le 2$: $V = \\pi\\int_{-2}^{2}(4 - y^2)^2\\,dy$.", "Expand to $16 - 8y^2 + y^4$; by symmetry, use $2\\pi\\int_0^2$."], r`$\pi\int_{-2}^{2}(4 - y^2)^2\,dy = 2\pi\int_0^2 (16 - 8y^2 + y^4)\,dy = 2\pi\left(32 - \frac{64}{3} + \frac{32}{5}\right) = \frac{512\pi}{15} \approx 107.23$.`),
    mc(3, r`The region under $y = \sqrt{x}$ on $[0, 4]$ is revolved about $y = -1$. Discs or washers?`, ["Discs: radius √x + 1", "Washers: outer √x + 1, inner 1", "Discs: radius √x", "Washers: outer √x, inner 1"], 1, ["Does the region touch the axis $y = -1$? Its lowest edge is $y = 0$.", "There is a gap between $y = -1$ and the region, so there's a hole. Measure each radius from $y = -1$: to the curve $\\sqrt{x}$, and to the bottom edge $y = 0$."], r`The region doesn't touch $y = -1$, so there's a hole of radius 1.`, "review"),
  ],
});
