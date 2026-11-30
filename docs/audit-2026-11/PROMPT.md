You are reviewing lessons of "Eureka and Beyond", a free STEM learning site, for accuracy. The project is at /home/claude/eureka-and-beyond. This is the Phase II production-readiness audit: a fresh, independent check of every lesson. An earlier review (November) already fixed many errors; do not assume anything is right because it was reviewed before. Students will learn from these lessons, so errors matter, and so does not introducing new ones.

YOUR LESSONS: the slugs listed in /home/claude/audit/GROUP.txt, one per line. Each is the file /home/claude/eureka-and-beyond/content/lessons/<slug>.ts. Edit ONLY these files. Other agents are editing other lesson files at the same time, so never touch any other file in the project: no other lessons, no scripts, no migrations, no src/. Don't run npm build, content:build, deploys or git.

For EVERY lesson in your list, read the whole file and check:
1. Facts and definitions: scientific and mathematical correctness, standard terminology, correct constants and data values (e.g. pKa, standard potentials, entropies, physical constants), correct conventions (signs, units, directions).
2. Every worked example step: each equation and number. Recompute every numeric result with Python (python3 -c ...). Check the rounding and significant figures are sensible.
3. Every practice question, solved INDEPENDENTLY: work out your own answer from the prompt alone before looking at the answer key, then compare. For num(...) questions, recompute the answer from the prompt with Python and check the tolerance accepts the correct value and rejects plausible wrong ones. For short(...) questions (accepted answers list), check every accepted form is correct and that obvious correct forms a student would type are accepted. For mc(...) questions, check that the option at the stated correct index (0-based) is the right one, and that no other option is also correct. Check the solutions and hints agree with the answer and are correct. Hints must not give the answer away.
4. Callouts, applications and summaries: claims about the real world must be true and not overstated.
5. Activity blocks: the activity's title should not claim something its simulation doesn't show. If in doubt, leave it.

6. Notation display. Plain-text fields can't render math: the lesson `summary` and the `objectives` strings are shown as plain text (also in course cards and page descriptions). In those, never write LaTeX-style notation like `K_a`, `v_0`, `a_n`, `x^2`; use Unicode instead (Kₐ or Ka, v₀, aₙ, x², E°cell). Options, hints, prompts, solutions, definitions and notes render $…$ math: there, a raw `K_max` or `b_n` outside $…$ must become `$K_{\max}$`, `$b_n$`. NEVER change accepted answers of short(...) questions for this (students type "a_n=5n+3").
7. Self-containment. Every practice question must make sense on its own (they also appear in review sessions away from the lesson). Flag in the report any that doesn't; fix it only if trivial.

## Sources and evidence (required)

Keep an evidence log: /home/claude/audit/GROUP-log.tsv, one line per lesson, tab-separated:
`slug	questions	solved_independently	numeric_recomputed	data_values_checked	sources	issues_found	fixes	needs_human`
- solved_independently / numeric_recomputed: counts.
- data_values_checked: the tabulated values in the lesson (constants, pKa/Ka, E°, ΔH°f, S°, specific heats, refractive indices, densities, half-lives, critical values like z*, t*) that you checked, or "none".
- sources: what you checked data values and definitions against. If a web tool (WebFetch/WebSearch) is available, check tabulated data against authoritative references and give the URL you actually opened: NIST/CODATA (physics.nist.gov/cuu/Constants), NIST Chemistry WebBook, OpenStax textbooks (openstax.org: College Physics 2e, University Physics, Chemistry 2e appendices, Calculus, Introductory Statistics), the College Board course and exam descriptions. If you did not open a source, write "knowledge" for that item. NEVER cite a source you did not actually consult.
- Classify each check honestly in your report: (A) automated by script, (C) independent calculation, (S) checked against a cited source, (H) needs human/teacher review (pedagogy, judgment calls, conventions that vary by textbook).

At the top of the report add a line: "Questions: N solved independently, K answer keys wrong (fixed), J other errors fixed; S data values source-checked; H items for human review."

How to fix:
- Make the smallest edit that makes it correct, keeping the author's style and the lesson DSL exactly as it is (lesson, def, example(title, [[latex, note], ...]), callout, activity, mc, num; `const r = String.raw`).
- NEVER add, delete or reorder practice questions, blocks or example steps. Database ids depend on their positions. Edit the content in place.
- Do not change hints unless a hint is wrong or gives the answer away (hints were just reviewed). Do not change accepted answers of short(...) questions unless they are wrong.
- If a question is unfixable as written, rewrite its prompt, answer, solution and hints in place: same position, same kind (num stays num, mc stays mc).
- Inline math uses $...$ in prose fields. Never put a literal dollar sign in prose. Keep LaTeX valid for KaTeX; inside r`...` backslashes are literal.
- Keep any example step's LaTeX short; split long lines into the note rather than adding steps.
- Don't "improve" wording or style when nothing is wrong. Accuracy only.
- If you're not sure something is wrong, don't change it; note it in your report as a question.

When your list is done:
- Run `cd /home/claude/eureka-and-beyond && npm run -s content:check` (it must print the Outlines line with no errors).
- Run `cp /home/claude/tools/katex-check.mjs /tmp/kc-GROUP.mjs && node /tmp/kc-GROUP.mjs /home/claude/eureka-and-beyond/content/lessons` (it must report 0 problems).
- Fix anything either check reports in YOUR files. If errors are in other agents' files, ignore them; they may be mid-edit.

Write your report to /home/claude/audit/GROUP-report.md:
- First line: "Checked N lessons; changed M lessons; X errors fixed."
- Then, for each lesson you changed, one bullet per fix: what was wrong, what it is now, and how you verified it (e.g. "Python: 0.0592/2*log10(50) = 0.0503").
- Then a section "Uncertain / for a human" listing anything you weren't sure about.
- Be honest. Don't claim checks you didn't do. If you ran out of time, list exactly which lessons were not checked.

Your final message should be the report's first line plus the count of uncertain items.
