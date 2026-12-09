import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "atomic-energy-levels",
  title: "Energy in modern physics",
  summary: "Use energy-level diagrams to explain emission and absorption spectra, compute photon energies and wavelengths for hydrogen transitions, and find ionization energies.",
  minutes: 35,
  objectives: [
    "Explain discrete atomic energy levels and line spectra.",
    "Use Eₙ = −13.6 eV/n² for hydrogen and ΔE = hf for transitions.",
    "Distinguish emission from absorption, and find ionization energy.",
  ],
  concepts: [
    { slug: "modern-physics", name: "Modern physics", description: "Quantum and nuclear phenomena: photons, atoms and radioactivity.", subject: "subj_phys" },
  ],
  formulas: ["modern-physics", "photon-energy"],
  blocks: [
    def("Energy levels", r`Electrons in atoms can only have certain energies. An electron dropping from a higher level to a lower one emits a photon with exactly the energy difference: $hf = E_{upper} - E_{lower}$. An atom absorbs only photons that match a gap. Each element's set of gaps is a unique fingerprint.`),
    def("Hydrogen", r`$E_n = -\frac{13.6\ \text{eV}}{n^2}$: $E_1 = -13.6$ eV (ground state), $E_2 = -3.40$ eV, $E_3 = -1.51$ eV. Ionizing from the ground state takes 13.6 eV. The shortcut $\lambda\ (\text{nm}) = \frac{1240}{E\ (\text{eV})}$ turns energies into wavelengths.`),
    example(r`Hydrogen's n = 3 → n = 2 transition`, [
      [r`\Delta E = 13.6\left(\tfrac14 - \tfrac19\right) \approx 1.89\ \text{eV}`, ""],
      [r`\lambda = \tfrac{1240}{1.89} \approx 656\ \text{nm}`, "The red H-alpha line that colors nebulae."],
    ]),
    example(r`Hydrogen's n = 2 → n = 1 transition`, [
      [r`\Delta E = 13.6\left(1 - \tfrac14\right) = 10.2\ \text{eV}`, ""],
      [r`\lambda = \tfrac{1240}{10.2} \approx 122\ \text{nm}`, "Ultraviolet."],
    ]),
    callout("application", "Where this shows up", r`Neon signs, fireworks colors, sodium streetlights and lasers all come from specific transitions; astronomers read stars' compositions from their absorption lines.`),
    activity("hydrogen-spectrum", { title: "Jump between hydrogen's energy levels and see the photon", params: { upper: 3, lower: 2, mode: "emission" } }),
    activity("hydrogen-spectrum", {
      title: "Walkthrough: one gap, one colour",
      steps: [
        { title: "H-alpha: 3 → 2", body: "The electron drops 1.89 eV and emits a 656 nm red photon, the colour of glowing nebulae.", params: { upper: 3, lower: 2, mode: "emission" } },
        { title: "Lyman-alpha: 2 → 1", body: "A 10.2 eV drop gives a 122 nm ultraviolet photon, invisible to us.", params: { upper: 2, lower: 1, mode: "emission" } },
        { title: "Absorption", body: "Going up from 2 to 3 needs exactly a 1.89 eV photon. Hydrogen gas absorbs that one wavelength and lets others through: a dark line.", params: { upper: 3, lower: 2, mode: "absorption" } },
      ],
    }, "watch"),
  ],
  questions: [
    num(2, r`How much energy ionizes hydrogen from the n = 2 level?`, 3.4, { unit: "eV" }, ["Hydrogen's levels are $E_n = -\\frac{13.6\\text{ eV}}{n^2}$. Ionizing means raising the electron to E = 0.", "Find $E_2 = -\\frac{13.6}{2^2}$ eV. The energy needed is the gap from there up to 0."], r`$\frac{13.6}{4}$.`),
    num(2, r`How many different photon energies can be emitted as hydrogen electrons cascade from n = 4 to n = 1 by all possible routes?`, 6, {}, ["Each photon energy corresponds to a jump between two of the levels n = 1, 2, 3, 4.", "Count the distinct pairs of levels: how many ways can you choose 2 of the 4 levels?"], r`All pairs from 4 levels: $\binom{4}{2} = 6$.`),
    mc(2, r`An atom with levels at −10, −6 and −4 eV absorbs a photon from the ground state. Which energy could be absorbed?`, ["2 eV", "4 eV", "5 eV", "8 eV"], 1, ["An atom can absorb only a photon whose energy exactly matches a gap from its current level to a higher one.", "From the ground state at −10 eV, compute the gaps to −6 eV and to −4 eV. Which option matches one of them?"], r`Only gaps from −10 eV: 4 eV or 6 eV.`),
    mc(3, r`Lines in an emission spectrum appear because…`, ["electrons are particles", "only certain energy gaps exist", "light is a wave", "atoms are hot"], 1, ["An emitted photon's energy equals the difference between two of the atom's energy levels.", "If the atom's levels are discrete, how many photon energies (and so wavelengths) are possible: a continuous range or a set of specific values?"], r`Discrete levels give discrete photon energies.`, "review"),
  ],
});
