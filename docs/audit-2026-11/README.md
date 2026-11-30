# Phase II academic audit (2026-11-30)

A fresh, independent check of all 634 lessons, done by ten AI helpers working
to `PROMPT.md` (one per course group, no shared files). Each group's report
(`aNN-report.md`) lists every fix with how it was verified, and every item left
for a human; `aNN-log.tsv` has one evidence line per lesson.

## Results

| | |
|---|---|
| Lessons checked | 634 of 634 |
| Practice questions solved independently (before reading the key) | 2,944 |
| Answer keys found wrong | 1 (em-energy-conservation: 5.88 → 5.87 ×10⁵ m/s) |
| Other errors fixed by the helpers | 214 (about 180 are math/notation display; the rest are content: wrong or overstated claims, missing givens in prompts, solution/key mismatches, a definition error, accepted-answer gaps) |
| Further fixes made by the coordinator from the reports | 19 (listed below) |
| Data values checked against a source that was actually opened | 3 (speed of light: NIST; earthquake magnitude scale: USGS; carbon-14 half-life: NIST) |
| Items left for human (teacher) review | 62 across the reports |

## How checks are classified

- **(A) automated:** content:check, KaTeX render check of every math segment (19,712), hint checker, giveaway scan, content typecheck (new: `tsconfig.content.json`).
- **(C) independent calculation:** every numeric answer and worked-example number recomputed in Python/sympy/scipy.
- **(S) source-based:** only the three values above. The helpers had no approved web access, so tabulated data (constants, Ka/pKa, E°, ΔH°f, S°, specific heats, refractive indices) were checked **from knowledge, not against a source**. This is a known gap; see "Open" below.
- **(H) human review:** pedagogy, conventions that vary by textbook, real-world claims in callouts, a few hints that leave little to do. Listed in each report under "Uncertain / for a human".

## Coordinator fixes (from the reports)

- Grader: short answers now accept equivalent forms: `5<x` for `x>5`, `≤`/`≥` for `<=`/`>=`, superscripts (`x²`) for `^`. Before, a typed `x²` was normalized to `x2` and never matched. A question can opt out with `short(..., { exactForm: true })` when the form is what is being tested (used once). Tests added.
- Worked-example notes now render inline math (89 notes in 68 lessons had `$…$` showing literally); one note had a JavaScript escape bug (`"\approx"` displayed as "approx").
- Tolerances at the edge of rounding: calc-gravitational-force (key 2.455), compton-scattering 60° (key 1.215 ± 0.011).
- enthalpy-of-reaction q1 asked "how much heat comes from…" but keyed −445; the prompt now asks for ΔH with its sign.
- Claims: geostationary period is one sidereal day; beta-minus equation includes the antineutrino; standard state 1 bar (≈ 1 atm); dividing a *positive* number by 0 < d < 1; epicenter location by distance circles (phone-tower claim removed); calculators "series-based approximations"; numerical error bounds wording; Euler's-method hint no longer uses an undefined f.
- Summaries/objectives promising untaught content: matrices-transformations (shears), ellipses (general form), ice-tables (Kp from Kc).
- daltons-law example 0.789 → 0.788 L; dilations tolerance accepts 0.67.

## Open (needs the owner or a teacher)

1. **Source check of tabulated data.** Needs approval for web access (NIST CODATA table, NIST WebBook, OpenStax Chemistry 2e appendices). Values to check first: physical constants used in physics lessons; Ka/pKa, Kb, Ksp tables; standard reduction potentials; ΔH°f and S° tables in AP Chemistry.
2. **Teacher review** of the 62 "for a human" items and a sample of hints.
