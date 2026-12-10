import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "candidates-test",
  title: "Using the Candidates Test to determine absolute extrema",
  summary: "Find absolute maximum and minimum values on a closed interval by comparing f at critical points and endpoints.",
  minutes: 25,
  objectives: [
    "List the candidates: critical points inside the interval and both endpoints.",
    "Evaluate f at each candidate and compare.",
    "Report the absolute extrema with their locations.",
  ],
  concepts: [
    { slug: "extrema", name: "Extrema", description: "Maximum and minimum values of a function, locally or over its whole domain.", subject: "subj_math" },
  ],
  blocks: [
    def("Candidates Test (closed interval method)", r`For $f$ continuous on $[a, b]$: 1. Find the critical points in $(a, b)$. 2. Evaluate $f$ at them and at $a$ and $b$. 3. The largest value is the absolute maximum; the smallest is the absolute minimum.`),
    example(r`$f(x) = x^3 - 12x + 1$ on $[-3, 5]$`, [
      [r`\text{critical points: } x = \pm 2`, "Both inside."],
      [r`f(-3) = 10,\ f(-2) = 17`, "Endpoint and critical point on the left."],
      [r`f(2) = -15,\ f(5) = 66`, "Critical point and endpoint on the right."],
      [r`\text{abs max } 66 \text{ at } x = 5;\ \text{abs min } -15 \text{ at } x = 2`, "The relative max at −2 isn't the absolute max."],
    ]),
    callout("warning", "Only critical points inside the interval", r`Ignore critical points outside $[a, b]$, and don't forget the endpoints: they're often where the absolute extremes occur.`),
    callout("application", "Where this shows up", r`A business limited to producing between 0 and 500 units checks the profit at each critical point and at 0 and 500 to find the best plan.`),
    activity("extrema-candidates", {"title": "Compare the candidates on a closed interval", "params": {"case": "cubic", "a": -3, "b": 5}, "steps": [{"title": "List the candidates", "body": "f(x) = x³ − 12x + 1 on [−3, 5]: endpoints −3 and 5, critical points −2 and 2.", "params": {"case": "cubic", "a": -3, "b": 5}}, {"title": "Compare values", "body": "f(−3) = 10, f(−2) = 17, f(2) = −15, f(5) = 66. Absolute max 66 at x = 5; absolute min −15 at x = 2.", "params": {"case": "cubic", "a": -3, "b": 5}}, {"title": "Shrink the interval", "body": "On [−3, 3] the endpoint value drops to 10, so the relative max at −2 (value 17) becomes the absolute max.", "params": {"case": "cubic", "a": -3, "b": 3}}]}),
  ],
  questions: [
    num(1, r`Find the absolute maximum value of $f(x) = x^2 - 4x$ on $[0, 5]$.`, 5, {}, ["Candidates test: check the critical points and both endpoints.", "$f'(x) = 2x - 4 = 0$ at $x = 2$. Evaluate $f(0)$, $f(2)$, $f(5)$ and pick the largest."], r`Candidates: $f(0) = 0$, $f(2) = -4$, $f(5) = 5$.`),
    num(1, r`Find the absolute minimum value of $f(x) = x^2 - 4x$ on $[0, 5]$.`, -4, {}, ["Use the same candidates: critical point $x = 2$ and endpoints 0 and 5.", "Evaluate $f(0)$, $f(2)$ and $f(5)$, and pick the smallest."], r`At $x = 2$.`),
    num(2, r`Find the absolute maximum value of $f(x) = \sin x + \cos x$ on $[0, \pi]$, to three decimal places.`, 1.414, { tolerance: 0.001 }, ["Candidates: critical points inside the interval and the endpoints.", "$f' = \\cos x - \\sin x = 0$ at $\\frac{\\pi}{4}$. Compare $f(0)$, $f(\\frac{\\pi}{4})$ and $f(\\pi)$."], r`$f(\frac{\pi}{4}) = \sqrt{2}$; $f(0) = 1$; $f(\pi) = -1$.`),
    mc(3, r`On $[1, 4]$, $f(x) = x + \frac{4}{x}$. Where is the absolute minimum?`, ["x = 1", "x = 2", "x = 4", "x = −2"], 1, ["Check the critical points inside $[1, 4]$ and the endpoints.", "$f'(x) = 1 - \\frac{4}{x^2} = 0$ at $x = \\pm 2$; only 2 is in the interval. Compare $f(1)$, $f(2)$, $f(4)$."], r`$f(1) = 5$, $f(2) = 4$, $f(4) = 5$.`, "review"),
  ],
});
