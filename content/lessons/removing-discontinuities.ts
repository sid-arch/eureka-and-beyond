import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "removing-discontinuities",
  title: "Removing discontinuities",
  summary: "Recognize removable discontinuities, where the limit exists but the function is undefined or has the wrong value, and redefine the function at one point to make it continuous.",
  minutes: 20,
  objectives: [
    "Identify a removable discontinuity by checking that the limit exists.",
    "Redefine a function at a point to remove a discontinuity.",
    "Explain why jump and infinite discontinuities can't be removed.",
  ],
  concepts: [
    { slug: "continuity", name: "Continuity", description: "A function is continuous at c when its limit at c exists and equals f(c).", subject: "subj_math" },
  ],
  blocks: [
    def("Removable discontinuity", r`A discontinuity at $c$ is removable if $\lim_{x \to c} f(x)$ exists. Defining (or redefining) $f(c)$ to equal that limit makes $f$ continuous at $c$.`),
    example(r`Remove the discontinuity of $g(x) = \dfrac{x^2 - 9}{x - 3}$`, [
      [r`\lim_{x \to 3} g(x) = \lim_{x \to 3} (x + 3) = 6`, ""],
      [r`\text{define } g(3) = 6`, "Now g equals x + 3 everywhere."],
    ]),
    example(r`$f(x) = \dfrac{\sin x}{x}$ is undefined at 0`, [
      [r`\lim_{x \to 0} \frac{\sin x}{x} = 1`, ""],
      [r`\text{define } f(0) = 1`, "The extended function is continuous everywhere."],
    ]),
    callout("warning", "Not every discontinuity is removable", r`At a jump the one-sided limits differ, and at a vertical asymptote the function is unbounded. No single value fixes either one.`),
    callout("application", "Where this shows up", r`The function $\frac{\sin x}{x}$, extended with value 1 at 0, is the "sinc" function used in signal processing.`),
    activity("continuity-lab", {"title": "Fix the hole, or find you can't", "params": {"case": "removable", "k": 4, "defined": false}, "steps": [{"title": "A hole", "body": "g(x) = (x² − 9)/(x − 3) is undefined at 3, but both sides approach 6.", "params": {"case": "removable", "k": 4, "defined": false}}, {"title": "Wrong value", "body": "Defining g(3) = 4 still leaves a discontinuity: the limit is 6.", "params": {"case": "removable", "k": 4, "defined": true}}, {"title": "Removed", "body": "Defining g(3) = 6 makes g continuous: it now equals x + 3 everywhere.", "params": {"case": "removable", "k": 6, "defined": true}}, {"title": "Not removable", "body": "At a jump the one-sided limits differ, so no single value works.", "params": {"case": "jump", "k": 1}}]}),
  ],
  questions: [
    num(1, r`What value should $h(5)$ have so $h(x) = \dfrac{x^2 - 25}{x - 5}$ is continuous at 5?`, 10, {}, ["To remove the hole, $h(5)$ must equal $\\lim_{x \\to 5} h(x)$.", "Factor $x^2 - 25 = (x - 5)(x + 5)$, cancel $x - 5$, and substitute $x = 5$."], r`$x + 5 \to 10$.`),
    num(2, r`What value makes $f(x) = \dfrac{\sqrt{x + 4} - 2}{x}$ continuous at 0? Give a decimal.`, 0.25, { tolerance: 0.001 }, ["The value must equal $\\lim_{x \\to 0} f(x)$; substitution gives $\\frac{0}{0}$.", "Rationalize: multiply top and bottom by $\\sqrt{x + 4} + 2$; the numerator becomes x, which cancels."], r`$\frac{1}{\sqrt{x + 4} + 2} \to \frac{1}{4}$.`),
    mc(2, r`Which discontinuity is removable?`, [r`$\frac{1}{x}$ at 0`, r`$\frac{x^2 - x}{x}$ at 0`, r`$\frac{|x|}{x}$ at 0`, r`$\tan x$ at $\frac{\pi}{2}$`], 1, ["A discontinuity is removable when the limit exists there (a hole), not a jump or vertical asymptote.", "Try simplifying each expression for $x \\ne 0$. Which one becomes a polynomial with a finite limit at 0?"], r`$\frac{x^2 - x}{x} = x - 1$ for $x \ne 0$; the limit is −1.`),
    mc(3, r`$\lim_{x \to 2^-} f(x) = 1$, $\lim_{x \to 2^+} f(x) = 5$. Can redefining $f(2)$ make $f$ continuous at 2?`, ["Yes, set f(2) = 3", "Yes, set f(2) = 1", "No: the two-sided limit doesn't exist", "Yes, set f(2) = 5"], 2, ["Redefining one value can only fix a hole, where the two-sided limit exists.", "Here the left limit is 1 and the right limit is 5. Does $\\lim_{x \\to 2} f(x)$ exist?"], r`A jump can't be removed.`, "review"),
  ],
});
