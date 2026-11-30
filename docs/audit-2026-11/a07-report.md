Checked 67 lessons; changed 21 lessons; 34 errors fixed.

Questions: 275 solved independently, 0 answer keys wrong (fixed), 34 other errors fixed (3 content, 31 notation); 0 data values source-checked; 3 items for human review.

How the checks were done: (C) I solved every practice question myself from the prompt alone and then compared it with the key. (A) I recomputed every numeric answer and every worked-example number with python3 and checked the tolerances. (H) For data values (constants, densities, specific heats, latent heats, half-lives and similar), the source is "knowledge" only. I did not open any web source, so none of these count as source-checked (S). I also read the sim source in two places to confirm what a lesson says the sim shows: the half-life sim really has N0 = 400, and the electric-field and collision sims really show the force and momentum readouts. `npm run -s content:check` printed the Outlines line with no errors. The KaTeX check reported 0 problems.

Note: there are 67 lessons in the list (I first counted 66, but that was a miscount). All 67 were read in full.

## Fixes

### Content errors
- **constant-acceleration-equations** (def "The four equations"): it said each equation leaves out one of v, Δx, t, v₀ (or a). In fact no equation leaves out v₀. The four leave out Δx, v, t and a. It now reads "Each leaves out one of $\Delta x$, $v$, $t$, $a$." (C: checked each equation by hand.)
- **acceleration-motion-graphs** (application callout): it said 0–100 km/h times "are" average accelerations. A time is not an acceleration, so it now says "which give average accelerations".
- **momentum-vectors-systems** (mc 3, solution): the hint sets the initial momentum to +mv and the final to −mv, but the solution wrote Δp = mv − (−mv), which has the opposite sign. The solution is now `Δp = (−mv) − mv = −2mv: a change of size 2mv`. The keyed option ("changes by 2mv") was right and is unchanged.

### Notation (raw LaTeX-style text in plain-text objectives, or outside $…$ in rendered fields)
- vector-components-physics, objective: A_y → Ay
- friction-forces, objective: μₛF_N / μₖF_N → μₛFₙ / μₖFₙ
- uniform-circular-motion, objective: a_c = v²/r → "centripetal acceleration a = v²/r"
- kinetic-potential-energy, objective: W_net → Wₙₑₜ
- series-parallel-circuits, example note: "V/R_p" → "$V/R_p$"
- rotational-kinematics, objective: a_t, a_c → aₜ, "centripetal a"
- buoyancy-archimedes, objective: F_b → "the buoyant force"
- laws-of-thermodynamics, objective: T_c/T_h → Tc/Th
- photoelectric-effect, objective: λ_max T → λₘₐₓT
- systems-center-of-mass: objective x_cm → xcm; hint y_cm → $y_{cm} = \frac{\sum my}{\sum m}$
- spring-forces: 3 hints with k_eff wrapped in $…$
- momentum-vectors-systems: objective p_total/v_cm → ptotal = M·vcm; 2 hints (v_cm, p_final − p_initial) wrapped in $…$
- connecting-linear-rotational, objective: a_t → aₜ
- rotational-second-law, objectives: τ_net → τnet; I_cm → Icm
- rotational-kinetic-energy-work, objectives: K_rot → Krot; W_net = ΔK_rot → Wnet = ΔKrot
- conservation-angular-momentum, hint: ω_f → $I_1\omega_1 = (I_1 + I_2)\omega_f$
- rolling-motion, hint: K_rot / K_total → $\frac{K_{rot}}{K_{total}} = \frac{\beta}{1+\beta}$ …
- shm-graphs-analysis: objective v_max/a_max → vₘₐₓ/aₘₐₓ; 1 prompt, 1 mc prompt and 2 hints → $v_{max}$
- shm-energy: 1 prompt and 1 hint → $v_{max}$, $\frac12 mv_{max}^2 = E$

No accepted answers of short() questions were touched (there are none in this group). No questions, blocks or steps were added, removed or reordered.

### Sample recomputations (Python)
- free-fall: √(90/9.8) = 3.03 s
- projectile-motion: 8·√(40/9.8) = 16.16 m (key 16.2, tolerance 0.1)
- gravitation-orbits (ISS): v = 7657 m/s, T = 92.9 min
- potential-energy-systems: ΔU = 3.69e9 J vs mgh = 3.92e9 J (6%)
- photoelectric-effect: f₀ = 5.51e14 Hz
- orbiting-satellites: v = 7672 m/s, T = 92.4 min, v_esc = 11.18 km/s
- pendulum-period: k = 4π²(0.4)/0.25 = 63.2
- rotational-equilibrium: ladder N_w = 56.6 N, μ ≥ 0.289
- torque-work-power: 400/(20π) = 6.37
- conservation-angular-momentum: 30.3·1.47/1.52 = 29.30

All other keys matched as well.

## Uncertain / for a human
1. **nuclear-decay-half-life:** the beta-decay equation ¹⁴C → ¹⁴N + e⁻ leaves out the antineutrino. This is a common high-school simplification. It is fine for balancing A and Z, but a teacher may want it mentioned.
2. **orbiting-satellites:** the application callout says geostationary satellites "take 24 hours". gravitation-orbits correctly says one sidereal day (≈23 h 56 min). That's a small inconsistency between the two lessons, and I left it as is.
3. **orbiting-satellites, mc 2:** the solution ("Gravity there is still about 90% of surface gravity") explains why the "no gravity" option is wrong. It doesn't explain the keyed answer (free fall together). It is not wrong, so I didn't change it. A pedagogy call.

Also noted, not changed: several hints spell out nearly the whole calculation, for example constant-acceleration Q4 ("which gives 900/12") and the friction Q3 hint. The prompt says hints were just reviewed, so I judged these as not giving the final answer away. Some tight tolerances are a judgment call too: position-velocity 26.67 ± 0.02 rejects "26.7".
