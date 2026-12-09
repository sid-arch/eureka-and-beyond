import { activity, callout, def, example, lesson, mc, num } from "../lib.ts";
const r = String.raw;

export default lesson({
  slug: "spectroscopy-em",
  title: "Spectroscopy and the electromagnetic spectrum",
  summary: "Match regions of the electromagnetic spectrum to the molecular transitions they cause, and compute photon energies per photon and per mole.",
  minutes: 30,
  objectives: [
    "Match microwave, infrared and UV-visible radiation to rotational, vibrational and electronic transitions.",
    "Compute photon energy E = hc/λ, per photon and per mole.",
    "Decide whether a photon has enough energy to break a bond.",
  ],
  concepts: [
    { slug: "atomic-structure", name: "Atomic structure", description: "The particles inside atoms and how electrons are arranged.", subject: "subj_chem" },
  ],
  formulas: ["photon-energy"],
  blocks: [
    def("What absorbs what", r`Microwaves change molecular rotation; infrared changes bond vibration (the basis of IR spectroscopy and the greenhouse effect); visible and UV light move electrons to higher energy levels; high-energy UV and X-rays can break bonds and ionize.`),
    example(r`254 nm UV light`, [
      [r`E = \tfrac{(6.626\times10^{-34})(3.00\times10^8)}{254\times10^{-9}}`, ""],
      [r`E = 7.83\times10^{-19}\ \text{J}`, "Per photon."],
      [r`\times 6.022\times10^{23} \approx 471\ \text{kJ/mol}`, "More than a C–C bond (347 kJ/mol), which is why UV sterilizes."],
    ]),
    callout("application", "Where this shows up", r`Microwave ovens spin water molecules; IR spectra identify functional groups; UV lamps disinfect water; sunscreen absorbs UV before it reaches skin.`),
    activity("em-spectroscopy", {"title": "Sweep the spectrum: what each kind of light does to a molecule", "steps": [{"title": "Microwaves rotate", "body": "At 12 cm (a microwave oven) photons carry only about 0.001 kJ/mol: enough to set molecules rotating.", "params": {"logLambda": -0.92, "bond": "CC"}}, {"title": "Infrared vibrates", "body": "At 10 µm, infrared photons make bonds stretch and bend: the basis of IR spectroscopy and the greenhouse effect.", "params": {"logLambda": -5, "bond": "CC"}}, {"title": "Visible light excites electrons", "body": "At 500 nm photons carry about 239 kJ/mol, enough to move valence electrons but not to break a C–C bond.", "params": {"logLambda": -6.301, "bond": "CC"}}, {"title": "UV breaks bonds", "body": "254 nm UV gives 471 kJ/mol, more than the 347 kJ/mol of a C–C bond, which is why UV lamps sterilize. Find the longest wavelength that can break Cl–Cl.", "params": {"logLambda": -6.595, "bond": "CC"}}]}),
  ],
  questions: [
    mc(2, r`Infrared radiation mainly causes…`, ["electronic transitions", "bond vibrations", "molecular rotation", "ionization"], 1, ["Each region of the spectrum has a different photon energy, and each causes a different kind of molecular change.", "UV and visible photons move electrons, and microwaves make molecules rotate. IR energy falls in between."], r`IR spectroscopy measures vibrations.`),
    num(2, r`Find the energy per mole of 600 nm photons, to the nearest kJ/mol.`, 199, { tolerance: 1, unit: "kJ/mol" }, ["E = hc/λ per photon; multiply by Avogadro's number and convert to kJ.", "Per photon: $E = \\frac{(6.626\\times10^{-34})(3.00\\times10^{8})}{600\\times10^{-9}}$ J.", "Multiply that by $6.022\\times10^{23}$ mol⁻¹, then divide by 1000 for kJ/mol."], r`$\frac{hc}{600\ \text{nm}}N_A \approx 199$.`),
    mc(2, r`Which radiation is energetic enough to break a 400 kJ/mol bond?`, ["microwave", "infrared", "red light (650 nm)", "UV at 250 nm"], 3, ["Convert each wavelength to energy per mole with $E = hcN_A/\\lambda$.", "Shorter wavelength means more energy per photon."], r`About 479 kJ/mol.`),
    mc(3, r`Greenhouse gases warm the planet because they absorb…`, ["visible light", "infrared radiation", "UV", "radio waves"], 1, ["Earth's warm surface radiates mostly long-wavelength light. Which region is that?", "Greenhouse-gas molecules have bonds that vibrate at the frequencies of that radiation, so they absorb it."], r`Their bonds vibrate at IR frequencies.`, "review"),
  ],
});
