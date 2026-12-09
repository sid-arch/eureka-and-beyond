import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "photoelectric-effect",
  title: "The photoelectric effect",
  summary: "Connect blackbody radiation to quantized energy, explain the photoelectric effect with photons, compute photon energies, and use Kₘₐₓ = hf − φ and the threshold frequency.",
  minutes: 30,
  objectives: [
    "Describe blackbody radiation and use Wien's law, λₘₐₓT = 2.898 × 10⁻³ m·K.",
    "Describe the photoelectric experiment and why the wave model fails to explain it.",
    "Compute photon energy E = hf = hc/λ in joules and electron-volts.",
    "Use Kₘₐₓ = hf − φ and find the threshold frequency.",
  ],
  concepts: [
    { slug: "modern-physics", name: "Modern physics", description: "Quantum and nuclear phenomena: photons, atoms and radioactivity.", subject: "subj_phys" },
  ],
  formulas: ["photon-energy"],
  blocks: [
    def("Blackbody radiation", r`Every object glows with a spectrum set by its temperature. A hotter object emits more in total and peaks at a shorter wavelength: Wien's law $\lambda_{max}T = 2.898\times10^{-3}$ m·K. Classical physics predicted infinite ultraviolet emission; Planck fixed it in 1900 by assuming energy comes in packets $E = hf$, the start of quantum physics.`),
    example(r`Peak wavelengths of the Sun (5800 K) and a person (310 K)`, [
      [r`\lambda_{Sun} = \tfrac{2.898\times10^{-3}}{5800} \approx 500\ \text{nm}`, "Visible light."],
      [r`\lambda_{person} = \tfrac{2.898\times10^{-3}}{310} \approx 9.3\ \mu\text{m}`, "Infrared, which is why thermal cameras see people in the dark."],
    ]),
    def("The puzzle", r`Light shining on a metal can eject electrons. Experiments showed that below a threshold frequency no electrons come out, however bright the light; above it, electrons emerge instantly; and brighter light ejects more electrons, but not faster ones. Waves can't explain this.`),
    def("Einstein's photons", r`Light comes in packets (photons) of energy $E = hf$, with $h = 6.626\times10^{-34}$ J·s. One photon gives its energy to one electron, which needs at least the work function $\phi$ to escape: $K_{max} = hf - \phi$. 1 eV $= 1.602\times10^{-19}$ J.`),
    example(r`Energy of a 500 nm (green) photon`, [
      [r`E = \tfrac{hc}{\lambda}`, ""],
      [r`E = \tfrac{(6.626\times10^{-34})(3\times10^8)}{5\times10^{-7}}`, ""],
      [r`E \approx 3.98\times10^{-19}\ \text{J} \approx 2.48\ \text{eV}`, ""],
    ]),
    example(r`250 nm UV light on sodium (φ = 2.28 eV)`, [
      [r`E = \tfrac{1240\ \text{eV·nm}}{250\ \text{nm}} \approx 4.96\ \text{eV}`, "The shortcut hc ≈ 1240 eV·nm."],
      [r`K_{max} = 4.96 - 2.28 \approx 2.68\ \text{eV}`, ""],
    ]),
    callout("application", "Where this shows up", r`Solar cells, camera sensors and the photomultipliers in medical scanners all rely on photons freeing electrons. Einstein's 1921 Nobel Prize was for this explanation.`),
    activity("photoelectric", { title: "Shine light on a metal: find the threshold and the stopping voltage", params: { metal: "sodium", wavelength: 400, intensity: 50, voltage: 0 } }),
    activity("photoelectric", {
      title: "Walkthrough: why brightness can't replace frequency",
      steps: [
        { title: "Below threshold", body: "Bright red 700 nm light on sodium: each photon has only 1.77 eV, less than the 2.28 eV work function. No electrons leave, however bright the light.", params: { metal: "sodium", wavelength: 700, intensity: 100, voltage: 0 } },
        { title: "Above threshold", body: "Dim 400 nm light: each 3.10 eV photon frees an electron with up to 0.82 eV, instantly.", params: { metal: "sodium", wavelength: 400, intensity: 20, voltage: 0 } },
        { title: "Brighter means more electrons, not faster ones", body: "Same 400 nm light at full brightness: many more electrons, but K_max is still 0.82 eV.", params: { metal: "sodium", wavelength: 400, intensity: 100, voltage: 0 } },
        { title: "The example: 250 nm UV", body: "Each photon carries 4.96 eV, so K_max = 2.68 eV. An opposing voltage of 2.68 V stops even the fastest electrons; the current drops to zero.", params: { metal: "sodium", wavelength: 250, intensity: 100, voltage: 2.68 } },
      ],
    }, "watch"),
    activity("blackbody", { title: "Heat a blackbody: watch the peak shift with Wien's law", params: { temperature: 5800 } }),
  ],
  questions: [
    num(2, r`Find the threshold frequency for sodium (φ = 2.28 eV), in units of $10^{14}$ Hz.`, 5.51, { tolerance: 0.02 }, ["At the threshold frequency, a photon's energy just equals the work function: $hf_0 = \\phi$.", "Convert φ to joules ($1\\text{ eV} = 1.602 \\times 10^{-19}$ J), then divide by $h = 6.626 \\times 10^{-34}$ J·s.", "Compute $\\frac{2.28 \\times 1.602 \\times 10^{-19}}{6.626 \\times 10^{-34}}$ and write it in units of $10^{14}$ Hz."], r`$f_0 = \frac{\phi}{h} = \frac{2.28(1.602\times10^{-19})}{6.626\times10^{-34}}$.`),
    num(2, r`Find the energy of a 620 nm photon, in eV.`, 2, { tolerance: 0.01, unit: "eV" }, ["A handy shortcut: photon energy in eV is $E = \\frac{1240}{\\lambda}$ with λ in nm.", "Compute $\\frac{1240}{620}$."], r`$\frac{1240}{620}$.`),
    mc(2, r`Red light (700 nm, 1.77 eV) shines on sodium. Electrons are…`, ["ejected slowly", "not ejected, however bright the light", "ejected only if the light is bright", "ejected at 1.77 eV"], 1, ["An electron is ejected only if a single photon's energy is at least the work function. Sodium's is 2.28 eV.", "Compare the red photon's 1.77 eV to 2.28 eV. Does brighter light change the energy of each photon?"], r`$1.77 < 2.28$ eV.`),
    mc(3, r`Doubling the intensity of light above the threshold frequency…`, [r`doubles $K_{\max}$`, "doubles the number of electrons ejected", "halves the wavelength", "has no effect"], 1, ["Intensity sets how many photons arrive per second; frequency sets each photon's energy.", "Each photon ejects at most one electron. What changes if twice as many photons arrive, each with the same energy?"], r`More photons, same energy each.`, "review"),
  ],
});
