import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "vector-valued-derivatives",
  title: "Defining and differentiating vector-valued functions",
  summary: "Describe motion with position vectors r(t) = ⟨x(t), y(t)⟩, and find velocity, speed and acceleration by differentiating each component.",
  minutes: 25,
  objectives: [
    "Write position as a vector-valued function.",
    "Compute v(t) = r′(t) and a(t) = r″(t) component by component.",
    "Compute speed |v(t)| and interpret the direction of v.",
  ],
  concepts: [
    { slug: "parametric-curves", name: "Parametric curves", description: "Curves traced by (x(t), y(t)) as a parameter t varies.", subject: "subj_math" },
    { slug: "vectors", name: "Vectors", description: "Quantities with magnitude and direction, written in component form.", subject: "subj_math" },
  ],
  blocks: [
    def("Vector-valued function", r`$\mathbf{r}(t) = \langle x(t), y(t)\rangle$. Velocity $\mathbf{v}(t) = \langle x'(t), y'(t)\rangle$ points along the path; speed is $|\mathbf{v}(t)| = \sqrt{x'(t)^2 + y'(t)^2}$; acceleration $\mathbf{a}(t) = \langle x''(t), y''(t)\rangle$.`),
    example(r`$\mathbf{r}(t) = \langle t^2, \sin t\rangle$`, [
      [r`\mathbf{v}(t) = \langle 2t, \cos t\rangle`, ""],
      [r`\mathbf{a}(t) = \langle 2, -\sin t\rangle`, ""],
      [r`|\mathbf{v}(0)| = |\langle 0, 1\rangle| = 1`, "Speed at t = 0."],
    ]),
    callout("application", "Where this shows up", r`Flight trackers display an aircraft's velocity vector: its direction is the heading and its length is the ground speed.`),
    activity("parametric-motion", {"title": "Velocity and acceleration vectors", "params": {"case": "vector", "focus": "vectors", "t": 0}, "steps": [{"title": "r(t) = ⟨t², sin t⟩", "body": "v(t) = ⟨2t, cos t⟩. At t = 0, v = ⟨0, 1⟩ and the speed is 1.", "params": {"case": "vector", "focus": "vectors", "t": 0}}, {"title": "Later", "body": "At t = 1.5 the velocity points mostly right: x is changing much faster than y.", "params": {"case": "vector", "focus": "vectors", "t": 1.5}}, {"title": "An ellipse", "body": "For ⟨3 cos t, 2 sin t⟩ the acceleration always points toward the center.", "params": {"case": "ellipse", "focus": "vectors", "t": 0.8}}]}),
  ],
  questions: [
    num(1, r`$\mathbf{r}(t) = \langle 3t, t^2\rangle$. Find the speed at $t = 2$.`, 5, {}, ["Velocity is $\\mathbf{r}'(t)$ and speed is its magnitude.", "$\\mathbf{v}(t) = \\langle 3, 2t \\rangle$, so $\\mathbf{v}(2) = \\langle 3, 4 \\rangle$. Find its length."], r`$\mathbf{v}(2) = \langle 3, 4\rangle$.`),
    mc(2, r`$\mathbf{r}(t) = \langle e^t, t^3\rangle$. Find $\mathbf{a}(1)$.`, [r`$\langle e, 3\rangle$`, r`$\langle e, 6\rangle$`, r`$\langle 1, 6\rangle$`, r`$\langle e, 1\rangle$`], 1, ["Acceleration is the second derivative of each component of $\\mathbf{r}(t)$.", "Differentiate $e^t$ twice and $t^3$ twice, then substitute t = 1."], r`$\mathbf{a} = \langle e^t, 6t\rangle$.`),
    num(2, r`$\mathbf{r}(t) = \langle \cos 2t, \sin 2t\rangle$. Find the speed.`, 2, {}, ["Velocity is $\\mathbf{v}(t) = \\langle -2\\sin 2t, 2\\cos 2t \\rangle$ (chain rule).", "Speed is $\\sqrt{4\\sin^2 2t + 4\\cos^2 2t}$. Use $\\sin^2 + \\cos^2 = 1$."], r`$|\langle -2\sin 2t, 2\cos 2t\rangle| = 2$.`),
    mc(3, r`At $t = 1$, $\mathbf{v} = \langle -3, 0\rangle$. The particle is moving…`, ["up", "down", "left", "right"], 2, ["The velocity's x-component gives horizontal motion; its y-component gives vertical motion.", "Here the x-component is −3 and the y-component is 0. What does a negative x-velocity mean?"], r`Negative $x$-component, no vertical motion.`, "review"),
  ],
});
