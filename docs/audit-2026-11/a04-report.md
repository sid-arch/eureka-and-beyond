Checked 67 lessons; changed 7 lessons; 7 errors fixed.

Questions: 298 solved independently, 0 answer keys wrong (fixed), 7 other errors fixed; 0 data values source-checked; 6 items for human review.

All 298 practice questions were solved independently before I looked at the answer keys. Every mc index, num answer/tolerance and short accepted-answer list matched my own answer. One Python batch recomputed 103 numeric results from the num questions and examples (A/C). Separate Python runs covered the worked-example numbers in number-e, properties/exponential-log, geometric/arithmetic series, normal-distribution, margin-of-error, oblique-triangles, vectors, dot-product and parametric. Tolerances were checked against the grader in worker/lib/practice.ts (the default is an absolute 1e-9 when no tolerance is given; every non-integer num answer has a tolerance).

Data values: normal-table values, z* and e were computed with Python (A). Earth's orbital eccentricity (0.017), the Richter and decibel facts and the 68-95-99.7 rule come from knowledge. I tried to open the NASA Earth fact sheet but the fetch failed, so no data value is source-checked (S = 0).

## Fixes

- number-e-continuous-growth: the plain-text summary and objectives used LaTeX-style `A = Pe^{rt}`, `(1 + 1/n)^n` and `P(1 + r/n)^{nt}`. They are now `A = Peʳᵗ`, `(1 + 1/n)ⁿ` and `P(1 + r/n)ⁿᵗ` (notation rule 6).
- logarithms-as-inverses: the objective "Convert between y = log_b x and b^y = x" is now "Convert between logarithmic form (y = log base b of x) and exponential form (bʸ = x)". Unicode has no subscript b, so the base is written out in words.
- arithmetic-series: `S_n` in the objective is now `Sₙ`.
- geometric-series: `S_n` in the objective is now `Sₙ`.
- exponential-manipulation: `b^(x + k) = b^k · b^x` in the objective is now `bˣ⁺ᵏ = bᵏ · bˣ`.
- inverses-exponential-functions: `a·b^x + k` in the objective is now `a·bˣ + k`.
- normal-distribution: the note under the N(500, 100) example said 6.7% is "a little less than" the 16% beyond 1σ, which understates the gap. It now says "less than half of". Python: 1 − Φ(1.5) = 0.0668, compared with 0.16.

Checks: `npm run -s content:check` printed the Outlines line with no errors. The KaTeX check reported 19597 segments and 0 problems.

## Uncertain / for a human

1. The concept description "Exponents: log_b x is the power of b that gives x." is plain text with LaTeX-style `log_b`. It appears in 5 of my lessons and in log-scales-modeling (another group). I did not edit it, so the shared concept stays consistent everywhere.
2. finding-polynomial-zeros Q4 accepts only "-3,1/2,2". A student typing "-3,0.5,2" is marked wrong. Its hints ("Try x = 2." and "Then 2x² + 5x − 3.") give most of the work away, but not the final answer.
3. finding-polynomial-zeros Q3 accepts "0,±3i", "0,3i,-3i" and "-3i,0,3i". Other orderings, such as "0,-3i,3i", are not accepted.
4. The ellipses summary says the lesson covers "convert from general form", but no block teaches this. The summary overstates the content.
5. analyzing-functions Q2: the second hint gives f(3) = 15 and f(0) = 0, so only one division is left. This is borderline for giving the answer away; I left it.
6. function-model-selection Q3 calls perceived loudness "logarithmic ... without bound". This is the standard Weber–Fechner / decibel framing used in AP Precalculus, but psychophysics often uses a power law (Stevens) instead. Pedagogical judgment.

No self-containment problems found: every question restates its function, model or data.
