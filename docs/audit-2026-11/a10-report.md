Checked 56 lessons; changed 18 lessons; 27 errors fixed.

Questions: 240 solved independently, 0 answer keys wrong (fixed), 27 other errors fixed; 0 data values source-checked; 6 items for human review.

Method: I read every lesson in full. I solved each of the 240 practice questions myself before comparing with the key (C). I recomputed every num answer (79) and every worked-example number in Python (A/C), including mass spectra, vdW, photon energies, Arrhenius, catalysis ratios, calorimetry, heating curve, ΔH/ΔS/ΔG, K, Ksp, pH, titration, buffer, Nernst and Faraday values. I checked tolerances against the grader in worker/lib/practice.ts (the default is exact, 1e-9). No web tool was used, so tabulated data (Ksp, pKa, S°, ΔH°f, E°, bond enthalpies, constants) were checked from knowledge only, not against a cited source. I found no data value that was wrong. The evidence log is /home/claude/audit/a10-log.tsv. content:check passes (Outlines line, no errors) and katex-check reports 0 problems.

Note: worked-example step notes are rendered as plain text (src/components/lesson/blocks.tsx shows `s.explanation` with no RichText), so I used Unicode in notes, not $…$.

## Fixes

- real-gases: q3 prompt had raw `P_vdW`; now `$P_{\text{vdW}}$`. (notation)
- spectroscopy-em: q3 hint had raw `E = hcN_A/λ`; now `$E = hcN_A/\lambda$`. (notation)
- thermal-equilibrium-chem: objective `q_lost = −q_gained` is now `q(lost) = −q(gained)`. (plain-text field)
- phase-change-energy:
  - Objectives: `ΔH_fus`/`ΔH_vap` are now `ΔHfus`/`ΔHvap`.
  - q1/q2 hints: raw `ΔH_fus`/`ΔH_vap` are now `$\Delta H_{fus}$`/`$\Delta H_{vap}$`.
  - q4 prompt: `ΔH_vap` is now `$\Delta H_{vap}$`.
  - q2 solution said "0.50 mol × 40.7 = 20.35", which disagreed with the key 20.3 (20.35 would round to 20.4). It now reads "0.499 mol × 40.7 ≈ 20.3". Python: 9.0/18.02*40.7 = 20.33.
- enthalpy-of-reaction: summary `ΔH_rxn` is now `ΔHrxn`.
- bond-enthalpies:
  - Summary `ΔH_rxn` is now `ΔHrxn`.
  - q2 was not self-contained: the bond enthalpies appeared only in the lesson text. I added "(H–H 436, O=O 498, O–H 463 kJ/mol)" to the prompt. Python: 2*436+498−4*463 = −482, which matches the key.
- enthalpy-of-formation:
  - Summary and objectives: `ΔH°_rxn`/`ΔH°_f` are now `ΔH°rxn`/`ΔH°f`.
  - Def, example title, q1/q3/q4 prompts and hints: raw `ΔH°_f` is now `$\Delta H^\circ_f$`.
- catalysis:
  - Objective `e^(ΔEₐ/RT)` is now `exp(ΔEₐ/RT)`.
  - q1 hints: `e^(…)` is now `$e^{-E_a/RT}$` / `$e^{\Delta E_a/RT}$`.
- elementary-reactions:
  - Objective `e^(−Eₐ/RT)` is now `exp(−Eₐ/RT)`.
  - q3 hint is now `$e^{-E_a/RT}$`.
- calculating-k:
  - Objective "Convert Kp = Kc(RT)^Δn." is now "Convert between Kc and Kp: Kp = Kc·(RT) raised to the power Δn."
  - q3 hint is now `$K_p = K_c(RT)^{\Delta n}$`.
- strong-acid-base-ph:
  - Objectives `pK_w`/`K_w` are now `pKw`/`Kw`.
  - q5 solution: raw `K_w` is now `$K_w$`.
- ap-acid-base-titrations: example note `K_b = 5.6 × 10⁻¹⁰` is now `Kb = …` (notes are plain text).
- acid-strength-structure: example note `K_a` is now `Ka`.
- beer-lambert-law: q2 hint `T = 10^(−A)` is now `$T = 10^{-A}$`.
- reaction-energy-profile: q4 hint `k = Ae^(−Eₐ/RT)` is now `$k = Ae^{-E_a/RT}$`.
- free-energy-equilibrium: q1 hint `K = e^(−ΔG°/RT)` is now `$K = e^{-\Delta G^\circ/RT}$`.
- nernst-equation: q2 was not self-contained because E° was missing. I added "(E° = 1.10 V)". Python: 1.10 − 0.0296·log 50 = 1.0497, which matches the key 1.05.
- ph-solubility: q1 was not self-contained because Ksp was missing from the prompt and hints. I added "(Ksp = 5.6 × 10⁻¹²)". Python: 5.6e-12/1e-10 = 0.056 M, which matches the key 5.6 (×10⁻² M).

No answer keys, mc indices, tolerances or short() accepted answers were wrong.

## Uncertain / for a human

1. enthalpy-of-reaction q1: "How much heat comes from 8.02 g of CH₄?" expects −445 (the system's sign convention). A student who types 445 gets only the "check your sign" feedback. Hint 2 does state the convention. Is this the convention you want? (H)
2. enthalpy-of-formation: the def gives the standard state as "25 °C, 1 atm" but the q4 hint says "1 bar". Both are used in textbooks (AP uses 1 atm). Should they be made consistent? (H)
3. magnitude-of-k callout: "Car engines produce NO **only because** the high temperature raises K". This is slightly overstated, since the faster rate at high T matters too. I left it unchanged. (H)
4. ph-solubility callout calls tooth enamel "a hydroxide mineral". It is hydroxyapatite, Ca₅(PO₄)₃OH. That is loose wording but not false. (H)
5. spectroscopy-em example note: "More than a C–C bond … which is why UV sterilizes". Germicidal UV works mainly through DNA photodamage (thymine dimers), so this is a simplification. (H)
6. phase-change-energy q1/q2: the prompts rely on ΔHfus/ΔHvap values that appear only in the hints and the lesson. That is fine when hints are shown, but these questions are borderline self-contained in review sessions. (H)
