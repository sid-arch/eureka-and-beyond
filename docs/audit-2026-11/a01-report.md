Checked 51 lessons; changed 4 lessons; 5 errors fixed.

Questions: 355 solved independently, 0 answer keys wrong (fixed), 5 other errors fixed; 0 data values source-checked; 8 items for human review.

How the checks were done:
- (C) I read all 51 files in full. I solved all 355 practice questions from the prompt alone before looking at the keys, and checked every mc index, every short() accepted list and every num tolerance.
- (A) I recomputed all 180 num() answers in one Python script (/tmp/a01work/recompute.py), and checked each against its key and tolerance: 0 mismatches. I also recomputed the trig worked examples in Python (Law of Sines and Law of Cosines, SSA angle, Heron), plus the Bayes example, the cereal unit prices and the geometric-sequence terms.
- (S) None. I opened no web sources. The few real-world data values were checked from knowledge only (Death Valley about −86 m, Denver about 1609 m, Earth about 29% land, g/2 = 4.9 m/s², 1 cm³ = 1 mL).

## Fixes

### variables-and-expressions
- Q1 (mc, "7 less than x"), hint 1: the string was `"\\\"Less than\\\" ..."`. Hints are shown as plain text with $…$ math and no markdown (src/components/ui/Math.tsx, RichText), so students saw a literal `\"Less than\"`. It now uses plain quotes. Verified: the KaTeX check reports 0 problems.

### writing-graphing-inequalities
- Q4 (short, w<50), hints 1 and 2: same bug with literal backslash-quotes around "Less than" and "less than". Fixed to plain quotes.
- Q5 (short, p≥85), hints 1 and 2: same bug around "At least 85" and "greater than or equal to". Fixed. (I count the two questions as 2 fixes.)

### geometric-sequences
- Q4 (short, recursive rule for 7, 21, 63, …): accepted only `a_n=3a_(n-1)`, `a_n=3*a_(n-1)` and `an=3a(n-1)`. A student typing the LaTeX-style `a_n=3a_{n-1}` was marked wrong. I added `a_n=3a_{n-1}` and `a_n=3*a_{n-1}`. Existing answers are unchanged.

### simplifying-radicals
- Q3 (short, cube root of −40 = −2cbrt(5)): the answer format appeared only in hint 2, so the question did not stand on its own. I added "Use the format -3cbrt(2)." to the prompt, matching the style of the other prompts in the lesson. The hint and the accepted answers are unchanged.

Final checks: `npm run -s content:check` printed the Outlines line with no errors. The KaTeX check reported "checked 19584 math segments; 0 problems". To run it I had to symlink /tmp/node_modules to the project's node_modules, because the copied script could not resolve `katex` from /tmp. No project files were touched for this.

All other lessons were checked and needed no change. The answer keys, worked examples, callouts and summaries in all 51 lessons are correct.

## Uncertain / for a human

1. (H) proof-with-properties, Q4 (counterexample to "sum of two primes is even"): only "2,p" for odd primes up to 47 are accepted. A correct answer such as "2,53" is marked wrong. Consider a note in the prompt, such as "use a prime under 50".
2. (H) geometric-sequences Q4 and parabola-focus-directrix Q1: the prompts show the typing format (`a_n=…a_(n-1)`, `x^2=…y`) as raw text outside $…$. I left them because they show what to type.
3. (H) Tips I could not check against the simulations: unit-rates (whether `a: 4, b: 10` really shows "4 pounds for 10 dollars"), distributive-property (which part of the area model is the "top row"), transformations-linear-absolute-value ("dragging the hollow point") and one-step-equations (balance `a/b/c` meaning a·x + b = c).
4. (H) Some hints give most of the answer away, for example the review questions in integers-number-line and multiplying-dividing-integers, the one-line reflection hints in plotting-points-four-quadrants, and hint 2 of the √30 question in exponents-square-roots. Hints were just reviewed, so I left them.
5. (H) operations-with-decimals callout "Dividing by a number between 0 and 1 makes the result larger": this is true only for positive dividends. It is fine in context but not stated.
6. (H) displaying-data finds quartiles by leaving out the median (the "exclusive" method). Some textbooks and calculators use other conventions, and these give slightly different Q1/Q3 values.
7. (H) The short() inequality answers in solving-simple-inequalities accept only the variable-first form (for example x<-4, not -4>x). This matches the lesson's convention, but only Q1 asks for that form in its prompt.
8. (S missing) No real-world data value was checked against a web source; all are from knowledge, as listed in /home/claude/audit/a01-log.tsv.

Evidence log: /home/claude/audit/a01-log.tsv (51 rows).
