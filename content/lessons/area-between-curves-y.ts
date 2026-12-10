import { activity, callout, def, example, figure, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "area-between-curves-y",
  title: "Finding the area between curves expressed as functions of y",
  summary: "Integrate with respect to y, using (right − left) and horizontal strips, when a region is easier to describe with x as a function of y.",
  minutes: 25,
  objectives: [
    "Recognize when horizontal strips need fewer integrals.",
    "Rewrite curves as x = g(y) and find y-limits.",
    "Evaluate ∫ (right − left) dy.",
  ],
  concepts: [
    { slug: "integrals", name: "Definite integrals", description: "The accumulated (signed) change of a quantity over an interval: area under a rate curve.", subject: "subj_math" },
  ],
  blocks: [
    def("Horizontal strips", r`If $f(y) \ge g(y)$ for $c \le y \le d$, the area is $\int_c^d [f(y) - g(y)]\,dy$, with $f$ the right curve and $g$ the left.`),
    figure("/figures/area-between-curves.svg", "Two shaded regions. Left: the region between y = x above and y = x squared below, from x = 0 to 1, with one thin vertical rectangle. Right: the region between the parabola x = y squared on the left and the line x = y + 2 on the right, from y = −1 to 2, with one thin horizontal rectangle.", "The right-hand region would need two integrals with vertical strips, but only one with horizontal strips."),
    example(r`Region between $x = y^2$ and $x = y + 2$`, [
      [r`y^2 = y + 2 \Rightarrow y = -1, 2`, ""],
      [r`\int_{-1}^{2} (y + 2 - y^2)\,dy`, "Right minus left."],
      [r`= \tfrac{10}{3} - \left(-\tfrac{7}{6}\right) = 4.5`, ""],
    ]),
    callout("tip", "Why switch?", r`With vertical strips, this region's bottom boundary changes from the parabola to the line at $x = 1$, which would need two integrals. With horizontal strips, right and left never switch.`),
    callout("application", "Where this shows up", r`Areas of regions like riverbanks or dam cross sections are often measured from depth (y) rather than horizontal position.`),
    activity("area-between", {"title": "Horizontal strips: right minus left", "params": {"case": "ystrips", "strips": "horizontal", "n": 10}, "steps": [{"title": "Horizontal strips", "body": "Between x = y² and x = y + 2, each horizontal strip runs from the parabola (left) to the line (right). One integral in y gives 4.5.", "params": {"case": "ystrips", "strips": "horizontal", "n": 10, "pos": 0.5}}, {"title": "Vertical strips", "body": "With vertical strips the bottom boundary switches from the parabola to the line at x = 1, so you need two integrals.", "params": {"case": "ystrips", "strips": "vertical", "n": 10, "pos": 0.6}}, {"title": "Either way", "body": "Both setups give the same area; horizontal strips just need less work here.", "params": {"case": "ystrips", "strips": "horizontal", "n": 40, "pos": 0.3}}]}),
  ],
  questions: [
    num(2, r`Find the area between $x = 4 - y^2$ and $x = 0$, to three decimal places.`, 10.667, { tolerance: 0.002 }, ["Use horizontal strips: right curve $x = 4 - y^2$, left curve $x = 0$.", "The parabola meets $x = 0$ where $4 - y^2 = 0$, at $y = \\pm 2$. Compute $\\int_{-2}^{2} (4 - y^2)\\,dy$."], r`$\int_{-2}^{2} (4 - y^2)\,dy = \frac{32}{3}$.`),
    mc(2, r`For horizontal strips, the integrand is…`, ["top − bottom", "right − left", "left − right", "outer² − inner²"], 1, ["A horizontal strip runs left to right across the region.", "Its length is the larger $x$-value minus the smaller $x$-value."], r`Strip length is right minus left.`),
    num(2, r`Find the area between $x = y^2$ and $x = 1$, to three decimal places.`, 1.333, { tolerance: 0.002 }, ["Horizontal strips: right boundary $x = 1$, left boundary $x = y^2$.", "They meet where $y^2 = 1$, at $y = \\pm 1$. Compute $\\int_{-1}^{1} (1 - y^2)\\,dy$."], r`$\int_{-1}^{1} (1 - y^2)\,dy = \frac{4}{3}$.`),
    mc(3, r`Region: $y = \sqrt{x}$, $y = 0$, $x = 4$. As a $dy$ integral, the area is…`, [r`$\int_0^2 (4 - y^2)\,dy$`, r`$\int_0^4 (4 - y^2)\,dy$`, r`$\int_0^2 y^2\,dy$`, r`$\int_0^2 (y^2 - 4)\,dy$`], 0, ["For a $dy$ integral, write each boundary as $x$ in terms of $y$: $y = \\sqrt{x}$ becomes $x = y^2$.", "Find the $y$-range: at $x = 4$, $y = \\sqrt{4}$. Which boundary is on the right, and which on the left?"], r`Right $x = 4$, left $x = y^2$, for $0 \le y \le 2$; value $\frac{16}{3}$.`, "review"),
  ],
});
