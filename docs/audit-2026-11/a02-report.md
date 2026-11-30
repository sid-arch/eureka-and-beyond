Checked 53 lessons; changed 5 lessons; 7 errors fixed.

Questions: 333 solved independently, 0 answer keys wrong (fixed), 7 other errors fixed; 2 data values source-checked; 10 items for human review.

Method: I read every lesson file in full. I solved each practice question myself (C) before comparing it with the key. I recomputed every num() answer key and the numeric worked examples in Python (A), with 99 values checked against the keys. I also checked the tolerances against the grader logic in worker/lib/practice.ts (default absolute tolerance 1e-9; short answers are compared without whitespace and without case). Two data values were checked against sources I opened (S):
- Speed of light, 299,792,458 m/s exact: https://physics.nist.gov/cuu/Constants/Value/c.html
- Magnitude scale, 10× amplitude and about 32× energy per unit: https://www.usgs.gov/programs/earthquake-hazards/earthquake-magnitude-energy-release-and-shaking-intensity

All other data values come from knowledge: red blood cell size, hydrogen atom size, body temperature range, pH of lemon juice and milk, Kepler and Kleiber exponents, 2^(1/12), the 16 and 4.9 gravity coefficients, and the 1.5×IQR rule. The evidence log is /home/claude/audit/a02-log.tsv.

## Fixes

point-slope-form
- Q1's prompt said "Use the format y-6=4(x-1)", which is the exact answer. It now says "Use a format like y-2=5(x+3)". The accepted answer is unchanged.
- In the gym-membership solution, "$m = \frac{120}{4} = 30$" used m for the slope, but in that question m is the number of months. It now reads "The slope is $\frac{120}{4} = 30$." Verified: (285−165)/(7−3) = 30, and C = 30m + 75.

zero-negative-exponents
- Q4's prompt said "Use the format y^2/x^4", which is the exact answer. It now says "Use a format like a^3/b^2".
- Q8's prompt said "Use the format m^6/(4n^4)", which is the exact answer. It now says "Use a format like a^3/(5b^2)". Verified: (2m⁻³n²)⁻² = 2⁻²m⁶n⁻⁴ = m⁶/(4n⁴).

slant-asymptotes-holes
- Q1's prompt said "Use the format y=x+2", which is the exact answer. It now says "Use the format y=mx+b". Verified by synthetic division with −1: coefficients 1, 2, remainder 3, so the asymptote is y = x + 2.

binomial-theorem
- The plain-text objective had "(a + b)^n". It is now "(a + b)ⁿ".

rational-exponents-radicals
- The plain-text objective had "a^(1/n)". It now reads "a to the power 1/n".

After the edits, `npm run -s content:check` printed the Outlines line with no errors, and the KaTeX check reported 0 problems in 19,614 segments.

## Uncertain / for a human

1. Some accepted short answers are ambiguous under the usual order of operations:
   - "m^6/4n^4" (zero-negative-exponents) reads strictly as m⁶n⁴/4.
   - "a^5/6" (rational-exponents-radicals) reads strictly as a⁵/6.
   - "3/10x" (simplifying-expressions) could also be read as 3/(10x).

   I did not change them because students who type them almost certainly mean the right thing.
2. completing-the-square, Q4: the format "y=(x+h)^2+k" uses +h. In this lesson's own vertex form, a(x−h)²+k, h is −3 for this answer. Students could be confused.
3. arithmetic-sequences, Q4: the prompt keeps the raw "a_n=…n+…" because it tells students what to type, like the other "Use the format" strings. Hint 1, "a_n = 8 + (n − 1)5", is close to giving the answer away.
4. matrix-systems, Q2: the hints solve the system with Cramer's rule, which the lesson never teaches (it teaches X = A⁻¹B). The answer (13/7, 11/7) is correct. Hint 2 also assumes a 2×2 system ("the two lines").
5. Some obvious correct forms are not accepted:
   - "5<x" for x>5, and similar reversed inequalities (solving-linear-inequalities)
   - "2.4" for 12/5 (pythagorean-identity)
   - "x=-k+y" (literal-equations)

   I did not add them because the rules limit changes to accepted answers.
6. Hints that nearly give the answer away:
   - parallel-perpendicular-lines, Q6 (both hints)
   - two-way-frequency-tables, Q2 (hint 2 is "54/200")
   - systems-by-substitution, Q5
   - systems-by-elimination, Q4
7. comparing-linear-exponential: the B salary values are rounded inconsistently. 48,176 is to the nearest dollar, but 68,340 is to the nearest 10 (exact: 68,338.75). 64,470 and 72,440 also look like nearest-10 roundings. None of this changes the conclusion.
8. log-scales-modeling: the intro says "each step of 1 means a multiplication by 10". That is not literally true for decibels, where 10 dB is a factor of 10.
9. properties-real-numbers: the floating-point sentence could be read as blaming 0.1 + 0.2 = 0.30000000000000004 on non-associativity. The actual cause is binary rounding.
10. relations-and-functions: the example title "Is x = y² a function of x?" is informal. The intended meaning is "does it define y as a function of x?"

All practice questions are self-contained. The two-way-table questions repeat the full table.
