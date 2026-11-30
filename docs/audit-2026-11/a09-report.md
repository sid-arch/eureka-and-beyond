Checked 67 lessons; changed 26 lessons; 28 errors fixed.

Questions: 270 solved independently, 1 answer key wrong (fixed), 27 other errors fixed (5 content/accuracy, 22 lessons with plain-text/math notation fixes, counted one per lesson); 0 data values source-checked (all checked from knowledge, no web source opened); 8 items for human review.

How I checked: (C) I solved every practice question on my own before reading its key. (A) I reran every numeric answer and worked-example number with python3 (123 numeric questions plus every example step). (A) A node script loaded each lesson and flagged raw `_`/`^` outside `$…$` in rich-text fields and any LaTeX in the summary and objectives; it reports nothing now. Tabulated data (constants, Ka, E°, ΔH°f, Kf/Kb, resistivities, etc.) were checked against my own knowledge only, so their sources are recorded as "knowledge", not (S). `content:check` printed the Outlines line with no errors. The KaTeX check reported 0 problems.

## Fixes

### em-energy-conservation
- Answer key was wrong. The proton speed was 5.88 (×10⁵ m/s); it is now 5.87. Python: sqrt(2·8.99e9·1.6e-19·2e-9/(1.67e-27·0.01))/1e5 = 5.870. The tolerance of 0.02 is unchanged.
- Objective "K_i + qV_i = K_f + qV_f" is now "K₁ + qV₁ = K₂ + qV₂".
- Step note "q_α" is now "qα". Step notes show as plain text; see below.
- Hints: "r_min" is now `$r_{min}$`.

### em-magnetic-flux-calculus
- Q1 called the loop "square" but gave it as 2 m by 1 m. It now says "rectangular loop"; the answer (0.6 Wb) is unchanged.
- Objective "Φ_B = ∫B·dA" is now "the magnetic flux Φ = ∫B·dA".
- Hints: r_far/r_near are now in `$…$`.

### Overstated real-world claims
- **em-faraday-lenz:** "Every power station… runs on Faraday's law" was false, because solar PV does not. It now reads "Power-station generators, bike dynamos, induction chargers and electric guitar pickups all run on Faraday's law."
  - Also: objective "dΦ_B/dt" is now "dΦ/dt", and the prompt "0.5e^{−2t}" is now `$B(t) = 0.5e^{-2t}$`.
- **limiting-reactant:** "Rocket engines are tuned to a fuel-oxidizer ratio for the same reason" (that is, cost) was inaccurate. Rockets run fuel-rich for performance and cooling, not to save an expensive reagent. It now reads "also tuned to a deliberate fuel-oxidizer ratio, usually with some fuel in excess."
- **em-coulomb-vectors:** "Every molecular-dynamics simulation… exactly like this" was overstated, since large simulations use Ewald/PME methods. It now reads "using this same superposition principle."
- **weak-acids-ka:** "aspirin's pKa decides where… it's absorbed" is now "affects."

### Notation-only fixes
LaTeX-style text in summaries and objectives became Unicode; raw subscripts and exponents in prompts, hints, options and solutions became `$…$`. Accepted answers were not touched.
- **em-continuous-distributions:** hints with (x² + R²)^{3/2}.
- **em-electric-flux:** hint Q_enclosed.
- **em-gauss-law:** objective Q_enc is now Q(enc).
- **em-potential-energy:** objective W_field is now W(field).
- **em-potential-field:** E_x and V_B − V_A in the prompts and a hint.
- **em-charge-redistribution:** hint r_sphere….
- **em-current-density:** summary and objective "J = nqv_d" are now "J = nqv (v the drift speed)"; the prompt I(t) = 4e^{−t}; hints with v_d.
- **em-rc-calculus:** objective e^(−t/RC) is now exp(−t/RC); hints with e^(−t/τ).
- **em-magnetic-force-vectors:** hints with v_∥.
- **em-ampere-law:** objective I_enc; hints I_enclosed.
- **em-induced-forces:** hint v₀e^(−t/τ).
- **em-inductance:** objective NΦ_B/I and ε_L.
- **em-lr-circuits:** objectives e^(−t/τ) are now exp(…).
- **em-lc-circuits:** hint LI_max².
- **enthalpy-calorimetry:** objective q_rxn and q_solution.
- **ph-poh:** objective 10^(−pH) is now 10⁻ᵖᴴ.
- **quantum-numbers-orbitals:**
  - objective m_ℓ/m_s are now mₗ/mₛ;
  - step note "$n^2$ and $2n^2$." showed literal dollar signs and is now "n² and 2n²";
  - example title;
  - mc2 solution;
  - mc3 options m_ℓ/m_s are now `$m_\ell$`/`$m_s$`.
- **daltons-law-gas-stoichiometry:** objective P_total/P_i/X_i.
- **colligative-properties:** objective ΔT_f = iK_fm is now ΔTf = iKf·m (and the same for b).
- **hess-law-formation:** objective, definition body, example title, 3 prompts and 1 hint with ΔH°_f.

## Uncertain / for a human
1. **Renderer differs from PROMPT.md.** In src/components/lesson/blocks.tsx, worked-example step notes (`explanation`) are drawn as plain text (`{s.explanation}`), not RichText. So `$…$` in a step note shows literally. I used Unicode in notes for that reason. Other agents following PROMPT.md may be adding `$…$` to notes.
2. **ice-tables:** an objective promises "Kp from Kc", but the lesson never teaches it.
3. **em-conductors:** the callout says "lightning rods are sharp because the field… is strongest at points." That was Franklin's reasoning, but field studies (Moore et al.) found blunt rods work at least as well. Possibly misleading.
4. **em-lc-circuits:** "Every radio tuner is an LC circuit" is arguably overstated (modern digital tuners). Left unchanged.
5. **em-gauss-law:** "Gauss's law explains why a car shields you from lightning" is a Faraday-cage simplification. Left unchanged.
6. **daltons-law-gas-stoichiometry:** the example gives V ≈ 0.789 L from the rounded intermediates; unrounded, it is 0.788 L. Left unchanged.
7. **polarity-imfs:** the electronegativity cutoffs (0.4 / 1.7) vary by textbook. Same for HF Ka 6.8e-4 versus 7.2e-4 in weak-acids-ka. Both are acceptable.
8. **em-magnetic-flux-calculus Q2:** the solution says "The ratio is still 3: same flux", which refers back to the worked example. The prompt itself stands alone.

Evidence log: /home/claude/audit/a09-log.tsv
