import { activity, callout, def, example, lesson, mc } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "verifying-de-solutions",
  title: "Verifying solutions for differential equations",
  summary: "Check whether a function solves a differential equation by substituting it and its derivatives, and distinguish general from particular solutions.",
  minutes: 20,
  objectives: [
    "Verify a solution by substitution.",
    "Recognize that a general solution contains arbitrary constants.",
    "Use an initial condition to pick a particular solution.",
  ],
  concepts: [
    { slug: "differential-equations", name: "Differential equations", description: "Equations relating a function to its derivatives, used to model how quantities change.", subject: "subj_math" },
  ],
  blocks: [
    def("Verifying", r`A function is a solution if substituting it (and its derivatives) makes the equation true for every $x$ in an interval.`),
    example(r`Does $y = Ce^{3x}$ solve $y' = 3y$?`, [
      [r`y' = 3Ce^{3x} = 3y`, "Yes, for every constant C."],
    ]),
    example(r`Does $y = \sin 2x$ solve $y'' + 4y = 0$?`, [
      [r`y'' = -4\sin 2x`, ""],
      [r`-4\sin 2x + 4\sin 2x = 0`, "Yes."],
    ]),
    def("General and particular", r`$y = Ce^{3x}$ is the general solution (a family). The condition $y(0) = 5$ picks the particular solution $y = 5e^{3x}$.`),
    callout("application", "Where this shows up", r`Engineers check a proposed vibration model by substituting it into the equation of motion before trusting its predictions.`),
    activity("solution-family", {"title": "Check a candidate by substitution", "params": {"case": "ky", "x0": 0, "y0": 2}, "steps": [{"title": "A whole family", "body": "y = Ce^(3x) satisfies y′ = 3y for every C: each faint curve follows the slope field.", "params": {"case": "ky", "x0": 0, "y0": 2}}, {"title": "A wrong candidate", "body": "y = e^(3x) + C does not: its derivative 3e^(3x) doesn't equal 3y unless C = 0. The red curve cuts across the segments.", "params": {"case": "ky", "x0": 0, "y0": 2, "wrong": true}}, {"title": "Particular solution", "body": "y(0) = 5 picks y = 5e^(3x).", "params": {"case": "ky", "x0": 0, "y0": 5}}]}),
  ],
  questions: [
    mc(1, r`Is $y = x^2$ a solution of $xy' = 2y$?`, ["Yes", "No", "Only at x = 0", "Only for x > 0"], 0, ["Substitute $y = x^2$ and $y' = 2x$ into both sides of $xy' = 2y$.", "Compare $x(2x)$ with $2(x^2)$. Are they equal for all $x$?"], r`$x(2x) = 2x^2 = 2y$.`),
    mc(2, r`Which solves $y' = -2y$?`, [r`$y = e^{2x}$`, r`$y = 4e^{-2x}$`, r`$y = -2x$`, r`$y = x^{-2}$`], 1, ["For each option, compute $y'$ and check whether it equals $-2y$.", "Exponentials $e^{kx}$ satisfy $y' = ky$. Which value of $k$ do you need?"], r`$y' = -8e^{-2x} = -2y$.`),
    mc(2, r`$y = Ce^{x^2}$ solves $y' = 2xy$. Which particular solution has $y(0) = 3$?`, [r`$y = e^{x^2} + 3$`, r`$y = 3e^{x^2}$`, r`$y = e^{3x^2}$`, r`$y = 3x^2$`], 1, ["Use the initial condition: substitute $x = 0$, $y = 3$ into $y = Ce^{x^2}$.", "$e^0 = 1$, so $3 = C \\cdot 1$. Put that $C$ back into the general solution."], r`$C = 3$.`),
    mc(3, r`Is $y = \cos x$ a solution of $y'' + y = 0$? Of $y'' - y = 0$?`, ["Both", "Only y″ + y = 0", "Only y″ − y = 0", "Neither"], 1, ["Compute $y''$ for $y = \\cos x$, then substitute into each equation.", "$y' = -\\sin x$ and $y'' = -\\cos x$. Simplify $y'' + y$ and $y'' - y$: which is 0 for all $x$?"], r`$y'' = -\cos x$, so $y'' + y = 0$ but $y'' - y = -2\cos x$.`, "review"),
  ],
});
