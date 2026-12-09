import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "compton-scattering",
  title: "Compton scattering",
  summary: "Explain Compton scattering as a photon–electron collision, compute the wavelength shift, and see why it confirms photon momentum.",
  minutes: 30,
  objectives: [
    "Describe Compton scattering as an elastic collision between a photon and an electron.",
    "Compute Δλ = (h/mₑc)(1 − cos θ).",
    "Explain how the result supports photons carrying momentum p = h/λ.",
  ],
  concepts: [
    { slug: "modern-physics", name: "Modern physics", description: "Quantum and nuclear phenomena: photons, atoms and radioactivity.", subject: "subj_phys" },
  ],
  formulas: ["modern-physics"],
  blocks: [
    def("The effect", r`In 1923 Compton aimed X-rays at graphite and found the scattered X-rays had longer wavelengths, more so at larger angles. Waves can't do that, but a photon colliding with an electron, conserving energy and momentum like billiard balls, does: the photon loses energy to the electron, so its wavelength grows.`),
    def("Shift", r`$\Delta\lambda = \frac{h}{m_ec}(1 - \cos\theta)$, with $\frac{h}{m_ec} = 2.43$ pm (the Compton wavelength). The shift ranges from 0 (no scattering) to 4.85 pm (straight back).`),
    example(r`71 pm X-rays scattered at 90°`, [
      [r`\Delta\lambda = 2.43(1 - \cos 90°) = 2.43\ \text{pm}`, ""],
      [r`\lambda' = 71 + 2.43 \approx 73.4\ \text{pm}`, ""],
    ]),
    callout("note", "Why X-rays?", r`A 2.43 pm shift is about 3% of an X-ray's wavelength but only 0.0005% of visible light's, so the effect is only noticeable for very short wavelengths.`),
    callout("application", "Where this shows up", r`Compton scattering dominates how X-rays and gamma rays deposit energy in tissue, which matters in radiation therapy and medical imaging.`),
    activity("compton-scattering", { title: "Scatter an X-ray photon off an electron", params: { wavelength: 71, angle: 90 } }),
    activity("compton-scattering", {
      title: "Walkthrough: the shift depends only on the angle",
      steps: [
        { title: "Glancing blow", body: "At 30° the photon barely changes: Δλ = 2.43(1 − cos 30°) ≈ 0.33 pm.", params: { wavelength: 71, angle: 30 } },
        { title: "The example: 90°", body: "Δλ = 2.43 pm, so 71 pm becomes about 73.4 pm. The photon has given about 0.6 keV to the electron.", params: { wavelength: 71, angle: 90 } },
        { title: "Straight back", body: "At 180° the shift is largest, 4.85 pm: twice the Compton wavelength.", params: { wavelength: 71, angle: 180 } },
        { title: "Shorter X-rays, same shift", body: "With 10 pm photons the shift at 90° is still 2.43 pm, but now it is 24% of the wavelength. The shift would be unnoticeable for visible light.", params: { wavelength: 10, angle: 90 } },
      ],
    }, "watch"),
  ],
  questions: [
    num(2, r`Find the Compton shift at 180°, in pm, to two decimal places.`, 4.85, { tolerance: 0.02, unit: "pm" }, ["The Compton shift is $\\Delta\\lambda = \\frac{h}{m_ec}(1 - \\cos\\theta)$, where $\\frac{h}{m_ec}$ ≈ 2.426 pm (use the extra digit for two-decimal accuracy).", "At 180°, $\\cos\\theta = -1$, so $1 - \\cos\\theta = 2$. Multiply by 2.426 pm."], r`$2.426 \times 2 = 4.852 \approx 4.85$ pm. (Using the rounded 2.43 gives 4.86, which is also accepted.)`),
    num(2, r`Find the shift at 60°, in pm, to two decimal places.`, 1.215, { tolerance: 0.011, unit: "pm" }, ["Use $\\Delta\\lambda = \\frac{h}{m_ec}(1 - \\cos\\theta)$ with $\\frac{h}{m_ec}$ ≈ 2.43 pm.", "At 60°, $\\cos\\theta = 0.5$. Evaluate $2.43(1 - 0.5)$."], r`$2.43(1 - 0.5)$.`),
    mc(2, r`After Compton scattering, the photon's energy is…`, ["greater", "smaller", "unchanged", "zero"], 1, ["In Compton scattering the photon gives some energy to the electron it hits, and its wavelength increases.", "A photon's energy is $E = \\frac{hc}{\\lambda}$. What happens to E when λ gets longer?"], r`Longer wavelength means less energy.`),
    mc(3, r`Compton scattering is strong evidence that photons…`, ["have mass", "carry momentum", "are waves only", "travel slower than c"], 1, ["Compton explained the wavelength shift by treating the photon and electron as colliding particles.", "His analysis conserved energy and one other quantity in the collision. Which property must photons have for that to work?"], r`Momentum conservation in the collision explains the shift.`, "review"),
  ],
});
