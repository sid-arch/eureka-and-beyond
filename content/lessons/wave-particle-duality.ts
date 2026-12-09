import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "wave-particle-duality",
  title: "Quantum theory and wave-particle duality",
  summary: "See how light shows particle behavior and matter shows wave behavior, compute de Broglie wavelengths, and explain electron diffraction.",
  minutes: 30,
  objectives: [
    "Describe evidence that light acts as both a wave and a particle.",
    "Compute de Broglie wavelengths, λ = h/p, and photon momentum p = h/λ.",
    "Explain why wave behavior shows up for electrons but not baseballs.",
  ],
  concepts: [
    { slug: "modern-physics", name: "Modern physics", description: "Quantum and nuclear phenomena: photons, atoms and radioactivity.", subject: "subj_phys" },
  ],
  formulas: ["modern-physics", "photon-energy"],
  blocks: [
    def("Duality", r`Light interferes and diffracts like a wave, but in the photoelectric effect and Compton scattering it delivers energy in packets, like particles. In 1924 de Broglie proposed that matter does the reverse: a particle with momentum $p$ has wavelength $\lambda = \frac{h}{p}$. Photons carry momentum too: $p = \frac{h}{\lambda}$.`),
    example(r`An electron at 1 × 10⁶ m/s and a baseball (0.145 kg) at 40 m/s`, [
      [r`\lambda_e = \tfrac{6.626\times10^{-34}}{(9.11\times10^{-31})(10^6)}`, ""],
      [r`\lambda_e \approx 7.3\times10^{-10}\ \text{m}`, "Comparable to atomic spacing, so crystals diffract electrons."],
      [r`\lambda_{ball} = \tfrac{6.626\times10^{-34}}{(0.145)(40)}`, ""],
      [r`\lambda_{ball} \approx 1.1\times10^{-34}\ \text{m}`, "Unmeasurably small."],
    ]),
    def("Evidence", r`In 1927 Davisson and Germer saw electrons diffract off a nickel crystal, exactly as de Broglie predicted. Fired one at a time through two slits, electrons still build up an interference pattern: each one's arrival point is random, but the probabilities follow the wave.`),
    callout("application", "Where this shows up", r`Electron microscopes resolve detail far finer than light microscopes because electrons' wavelengths are thousands of times shorter than visible light's.`),
    activity("matter-waves", { title: "Fire electrons one at a time through two slits", params: { particle: "electron", speed: 1000000, separation: 500 } }),
    activity("matter-waves", {
      title: "Walkthrough: particles that land like waves",
      steps: [
        { title: "Electrons at 10⁶ m/s", body: "λ = h/mv ≈ 0.73 nm. Each electron lands at a random spot, but after hundreds of hits the bright and dark fringes of a wave appear.", params: { particle: "electron", speed: 1000000, separation: 500 } },
        { title: "Slower electrons, longer wavelength", body: "At 3 × 10⁵ m/s the wavelength more than triples, so the fringes spread out.", params: { particle: "electron", speed: 300000, separation: 500 } },
        { title: "Neutrons show it too", body: "Thermal neutrons at 2200 m/s have λ ≈ 0.18 nm: wave behaviour is not just for electrons.", params: { particle: "neutron", speed: 2200, separation: 200 } },
        { title: "A baseball", body: "At 40 m/s, λ ≈ 1.1 × 10⁻³⁴ m. The fringes would be far smaller than an atom, so a baseball just behaves like a particle.", params: { particle: "baseball", speed: 40, separation: 500 } },
      ],
    }, "watch"),
    activity("photoelectric", { title: "Particle evidence: light frees electrons one photon at a time", params: { metal: "potassium", wavelength: 450, intensity: 60 } }),
  ],
  questions: [
    num(2, r`Find the momentum of a 500 nm photon, in units of $10^{-27}$ kg·m/s, to two decimal places.`, 1.33, { tolerance: 0.01 }, ["A photon's momentum is $p = \\frac{h}{\\lambda}$.", "Use h = 6.626 × 10⁻³⁴ J·s and λ = 5 × 10⁻⁷ m, then write the answer in units of $10^{-27}$ kg·m/s."], r`$\frac{6.626\times10^{-34}}{5\times10^{-7}}$.`),
    num(3, r`Find the de Broglie wavelength of a proton at 1 × 10⁴ m/s, in nm, to two decimal places.`, 0.04, { tolerance: 0.001, unit: "nm" }, ["The de Broglie wavelength is $\\lambda = \\frac{h}{mv}$.", "Compute $\\frac{6.626\\times10^{-34}}{(1.67\\times10^{-27})(10^4)}$ in meters.", "Convert meters to nanometers (1 nm = 10⁻⁹ m) and round to two decimal places."], r`$\frac{6.626\times10^{-34}}{1.67\times10^{-27}(10^4)} \approx 3.97\times10^{-11}$ m.`),
    mc(2, r`If an electron's speed doubles, its de Broglie wavelength…`, ["doubles", "halves", "stays the same", "quadruples"], 1, ["The de Broglie wavelength is $\\lambda = \\frac{h}{p} = \\frac{h}{mv}$.", "λ is inversely proportional to v. If v doubles, by what factor does λ change?"], r`$\lambda \propto \frac{1}{p}$.`),
    mc(3, r`Which experiment showed the wave nature of electrons?`, ["photoelectric effect", "Davisson–Germer electron diffraction", "Rutherford scattering", "Millikan oil drop"], 1, ["To show something is a wave, you need a wave-only effect such as diffraction or interference.", "Which experiment in the list scattered electrons off a crystal and found a diffraction pattern?"], r`Diffraction is wave behavior.`, "review"),
  ],
});
