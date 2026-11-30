Checked 77 lessons; changed 11 lessons; 15 errors fixed.

Questions: 313 solved independently, 0 answer keys wrong (fixed), 15 other errors fixed; 0 data values source-checked; 3 items for human review.

Method: I read every lesson in full and solved every question myself before reading the answer key. That is 313 questions: 176 mc and 137 num, with no short questions. All 137 num answers were recomputed from the prompts by one Python script, /tmp/a05/verify.py, which read the keys from the lesson modules (A). All 137 match within their tolerances, and I checked by hand that the tolerances reject plausible wrong answers (C). Worked-example numbers were recomputed with Python or scipy, or by hand (A/C). Tabulated values were checked against my own knowledge and scipy calculations: z*, t* for df 5/10/15/24/30/14, the chi-square critical value 7.81, normal, t and chi-square tail probabilities, ln 2, π²/6 and e^0.5. No web source was opened, so none are marked (S). For one "Runge–Kutta" claim and one activity title I read the simulator code to confirm them. `content:check` prints the Outlines line, and the KaTeX check reports 0 problems.

## Fixes
All are notation, display or overstatement fixes. No answer key was wrong.

- least-squares-regression: an objective (plain text) had LaTeX `s_y/s_x`. It is now "sy/sx". The example step note "Same as r · s_y / s_x" had a raw `s_y` outside `$`. It is now `$r \cdot s_y / s_x$`. Verified by the KaTeX check.
- expected-value-random-variables: objectives had `μ_X` and `σ_X` in plain text. They are now μX and σX.
- geometric-distributions: an objective had `(1 − p)^(k − 1)·p` and `(1 − p)^k`. They are now (1 − p)ᵏ⁻¹·p and (1 − p)ᵏ.
- slope-confidence-interval: the summary and an objective had `SE_b`. Both are now SEb.
- slope-t-test: the summary and an objective had `SE_b`. Both are now SEb.
- improper-integrals: an objective had `∫₁^∞ 1/xᵖ dx`. It now reads "∫ 1/xᵖ dx over [1, ∞) and over (0, 1]".
- comparison-tests: the example note "Choose b_n = 1/n²." had a raw `b_n`. It is now `$b_n = 1/n^2$`.
- alternating-series-test: in the mc options "b_n > 0", "b_n → 0" and "b_n decreasing", `b_n` was raw. They are now `$b_n > 0$`, `$b_n \to 0$` and `$b_n$ decreasing`. The answer index is unchanged.
- lagrange-error-bound: the example note "Use M = e^0.5 < 2." had a raw caret. It is now `$M = e^{0.5} < 2$`.
- taylor-maclaurin-series: an objective had `e^(−x²)`. It is now e⁻ˣ².
- alternating-error-bound: the application callout overstated how calculators work. It said calculators stop adding terms using this bound and that this guarantees the digits they display. Calculators typically use CORDIC or fixed polynomial approximations, so it now says numerical programs that sum alternating series can use the bound. This is a judgment from knowledge, not a source check.

## Uncertain / for a human
1. convergent-divergent-series, application callout: "calculators evaluate eˣ and sin x with series". Many calculators use CORDIC or minimax polynomials. This may be an overstatement. Left unchanged.
2. lagrange-error-bound, application callout: "Numerical libraries choose how many series terms to use with bounds like this, guaranteeing results to the last displayed digit". This is roughly true at design time but may be overstated. Left unchanged.
3. eulers-method Q2 (num, y(1.1)): the hint writes "f'(1)" but no function f is defined; it means dy/dx at x = 1. Hints are only to be edited if wrong, so I left it.

Not checked against web sources: every tabulated value is marked "knowledge" plus Python/scipy in /home/claude/audit/a05-log.tsv. All practice questions are self-contained; none were flagged.
