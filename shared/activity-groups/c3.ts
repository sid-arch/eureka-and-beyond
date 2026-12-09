// Activity definitions added by group c3 (see shared/activities.ts for the shape).
import type { ActivityDef } from "../activities.ts";

const ELEMENTS = ["H", "Li", "Na", "K", "Mg", "Ca", "Al", "Fe", "Cu", "Zn", "C", "Si", "N", "P", "O", "S", "F", "Cl", "Br", "I"];
const BONDS = ["H2", "HF", "HCl", "HBr", "HI", "Cl2", "I2", "CC", "CdC", "CtC", "O2", "N2"];
const IONS = ["NaCl", "NaF", "KCl", "CaO", "MgO"];

export const DEFS_C3: ActivityDef[] = [
  {
    id: "bond-polarity", title: "Bond polarity and electronegativity", subject: "chemistry",
    summary: "Pick two atoms and see the electronegativity difference, partial charges, dipole arrow and where the bond sits on the nonpolar–polar–ionic continuum (or metallic).",
    params: [
      { key: "a", label: "Atom 1", type: "select", default: "H", options: ELEMENTS },
      { key: "b", label: "Atom 2", type: "select", default: "Cl", options: ELEMENTS },
    ],
  },
  {
    id: "bond-pe-curve", title: "Bond potential-energy curve", subject: "chemistry",
    summary: "Drag one atom toward another and read the potential energy, bond length, bond energy and the force; compare bond orders, atom sizes and ion charges.",
    params: [
      { key: "mode", label: "Bond type", type: "select", default: "covalent", options: ["covalent", "ionic"] },
      { key: "bond", label: "Covalent bond", type: "select", default: "H2", options: BONDS },
      { key: "compare", label: "Compare with", type: "select", default: "none", options: ["none", ...BONDS] },
      { key: "pair", label: "Ion pair", type: "select", default: "NaCl", options: IONS },
      { key: "pair2", label: "Compare ion pair", type: "select", default: "MgO", options: ["none", ...IONS] },
      { key: "r", label: "Distance (pm)", type: "number", default: 250, min: 40, max: 600, step: 1 },
    ],
  },
  {
    id: "ionic-lattice", title: "Ionic lattice: charge, size and brittleness", subject: "chemistry",
    summary: "Compare lattice strength with Coulomb's law, shift a layer of ions to see why ionic crystals shatter, and melt or dissolve them to make them conduct.",
    params: [
      { key: "salt", label: "Compound", type: "select", default: "NaCl", options: ["NaCl", "NaF", "KCl", "CaO", "MgO"] },
      { key: "shift", label: "Layer shift (fraction of spacing)", type: "number", default: 0, min: 0, max: 1, step: 0.05 },
      { key: "state", label: "State", type: "select", default: "solid", options: ["solid", "molten", "dissolved"] },
    ],
  },
  {
    id: "metal-alloy", title: "Metals and alloys", subject: "chemistry",
    summary: "Push on layers of metal atoms in an electron sea, then add similar-size (substitutional) or small (interstitial) atoms and see the layers lock.",
    params: [
      { key: "kind", label: "Material", type: "select", default: "pure", options: ["pure", "substitutional", "interstitial"] },
      { key: "fraction", label: "Added atoms (%)", type: "number", default: 15, min: 0, max: 30, step: 1 },
      { key: "force", label: "Sideways push", type: "number", default: 0, min: 0, max: 3, step: 0.1 },
      { key: "voltage", label: "Voltage applied", type: "boolean", default: false },
    ],
  },
  {
    id: "solid-types", title: "Types of solids", subject: "chemistry",
    summary: "Heat ionic, molecular, covalent-network and metallic solids, watch them melt at very different temperatures, and test which conduct as solid or liquid.",
    params: [
      { key: "substance", label: "Substance", type: "select", default: "NaCl", options: ["NaCl", "MgO", "ice", "I2", "CO2", "SiO2", "Cu", "Na"] },
      { key: "T", label: "Temperature (°C)", type: "number", default: 25, min: -100, max: 3000, step: 1 },
    ],
  },
  {
    id: "phase-diagram", title: "Phase diagram", subject: "chemistry",
    summary: "Drag a point around the phase diagram of water or CO₂, watch the particles change phase, and read boiling point, melting point and vapor pressure.",
    params: [
      { key: "substance", label: "Substance", type: "select", default: "water", options: ["water", "co2"] },
      { key: "T", label: "Temperature (K)", type: "number", default: 298, min: 150, max: 700, step: 1 },
      { key: "logP", label: "log₁₀ pressure (atm)", type: "number", default: 0, min: -4, max: 3.3, step: 0.01 },
    ],
  },
  {
    id: "em-spectroscopy", title: "Spectroscopy and photon energy", subject: "chemistry",
    summary: "Sweep from X-rays to microwaves, see which molecular motion each region drives, and compare photon energy per mole with a bond energy.",
    params: [
      { key: "logLambda", label: "log₁₀ wavelength (m)", type: "number", default: -6.595, min: -10, max: 0, step: 0.01 },
      { key: "bond", label: "Bond to compare", type: "select", default: "CC", options: ["ClCl", "CC", "CH", "OH", "OO", "NN"] },
    ],
  },
  {
    id: "collision-model", title: "Collision model and elementary steps", subject: "chemistry",
    summary: "Watch particles collide; only those with enough energy and the right orientation react. See the energy distribution, e^(−Ea/RT) and the rate law of each elementary step.",
    params: [
      { key: "step", label: "Elementary step", type: "select", default: "bi", options: ["uni", "bi", "di"] },
      { key: "nA", label: "A particles", type: "number", default: 12, min: 2, max: 20, step: 1 },
      { key: "nB", label: "B particles", type: "number", default: 12, min: 2, max: 20, step: 1 },
      { key: "T", label: "Temperature (K)", type: "number", default: 300, min: 200, max: 600, step: 10 },
      { key: "Ea", label: "Activation energy (kJ/mol)", type: "number", default: 8, min: 2, max: 30, step: 1 },
      { key: "orientation", label: "Orientation matters", type: "boolean", default: true },
    ],
  },
  {
    id: "reaction-profile", title: "Reaction energy profile", subject: "chemistry",
    summary: "Build a one-, two- or three-step energy profile: set ΔH, barriers and intermediates, find the rate-determining step, add a catalyst, or show bonds broken and formed.",
    params: [
      { key: "steps", label: "Steps", type: "number", default: 1, min: 1, max: 3, step: 1 },
      { key: "dH", label: "ΔH (kJ/mol)", type: "number", default: -60, min: -200, max: 200, step: 5 },
      { key: "Ea1", label: "Eₐ step 1 (kJ/mol)", type: "number", default: 80, min: 5, max: 250, step: 5 },
      { key: "Ea2", label: "Eₐ step 2 (kJ/mol)", type: "number", default: 60, min: 5, max: 250, step: 5 },
      { key: "Ea3", label: "Eₐ step 3 (kJ/mol)", type: "number", default: 40, min: 5, max: 250, step: 5 },
      { key: "I1", label: "Intermediate 1 (kJ/mol)", type: "number", default: 30, min: -150, max: 200, step: 5 },
      { key: "I2", label: "Intermediate 2 (kJ/mol)", type: "number", default: 10, min: -150, max: 200, step: 5 },
      { key: "catalyst", label: "Catalyst", type: "boolean", default: false },
      { key: "bonds", label: "Show bonds broken/formed", type: "boolean", default: false },
      { key: "broken", label: "Energy to break bonds (kJ/mol)", type: "number", default: 400, min: 50, max: 1500, step: 10 },
    ],
  },
  {
    id: "mechanism-explorer", title: "Reaction mechanisms", subject: "chemistry",
    summary: "Pick a mechanism and which step is slow: intermediates and catalysts cancel, the steps add up, and the predicted rate law (with pre-equilibria) is checked against the data.",
    params: [
      { key: "mechanism", label: "Mechanism", type: "select", default: "no2co", options: ["no2co", "no_o2", "no2f2", "ozone", "h2icl"] },
      { key: "slow", label: "Slow step", type: "number", default: 1, min: 1, max: 2, step: 1 },
    ],
  },
  {
    id: "kinetic-thermo-control", title: "Kinetic vs thermodynamic control", subject: "chemistry",
    summary: "A can become B (low barrier) or C (more stable). Change temperature, barriers and time to see the kinetic product form first and the thermodynamic product win later.",
    params: [
      { key: "T", label: "Temperature (K)", type: "number", default: 300, min: 200, max: 500, step: 5 },
      { key: "EaB", label: "Eₐ to B (kJ/mol)", type: "number", default: 60, min: 30, max: 150, step: 5 },
      { key: "EaC", label: "Eₐ to C (kJ/mol)", type: "number", default: 90, min: 30, max: 150, step: 5 },
      { key: "GB", label: "G of B (kJ/mol)", type: "number", default: -10, min: -60, max: 20, step: 1 },
      { key: "GC", label: "G of C (kJ/mol)", type: "number", default: -30, min: -60, max: 20, step: 1 },
      { key: "logTime", label: "log₁₀ time (s)", type: "number", default: 0, min: -4, max: 10, step: 0.05 },
    ],
  },
  {
    id: "reversible-rates", title: "Forward and reverse rates", subject: "chemistry",
    summary: "Run N₂O₄ ⇌ 2NO₂ or A ⇌ B from either side, watch the forward and reverse rates meet at equilibrium, and see how the size of K sets the final mixture.",
    params: [
      { key: "reaction", label: "Reaction", type: "select", default: "N2O4", options: ["N2O4", "AB"] },
      { key: "logK", label: "log₁₀ K", type: "number", default: -2.34, min: -10, max: 10, step: 0.05 },
      { key: "speed", label: "Speed (s⁻¹)", type: "number", default: 1, min: 0.1, max: 5, step: 0.1 },
      { key: "start", label: "Start with", type: "select", default: "reactants", options: ["reactants", "products", "mix"] },
    ],
  },
  {
    id: "ice-table", title: "ICE table: finding K", subject: "chemistry",
    summary: "Set initial concentrations and one measured equilibrium concentration; the ICE table fills in and gives Kc, and Kp = Kc(RT)^Δn at any temperature.",
    params: [
      { key: "reaction", label: "Reaction", type: "select", default: "HI", options: ["HI", "SO3", "NH3", "PCl5"] },
      { key: "c1", label: "Initial reactant 1 (M)", type: "number", default: 1, min: 0.1, max: 4, step: 0.05 },
      { key: "c2", label: "Initial reactant 2 (M)", type: "number", default: 1, min: 0.1, max: 4, step: 0.05 },
      { key: "measured", label: "Measured equilibrium product (M)", type: "number", default: 1.56, min: 0, max: 10, step: 0.01 },
      { key: "T", label: "Temperature (K)", type: "number", default: 500, min: 200, max: 1500, step: 10 },
    ],
  },
  {
    id: "k-algebra", title: "Manipulating equilibrium constants", subject: "chemistry",
    summary: "Reverse, scale and add two reactions and watch the overall equation and its K follow the rules 1/K, Kⁿ and K₁K₂.",
    params: [
      { key: "logK1", label: "log₁₀ K₁", type: "number", default: 0.602, min: -6, max: 6, step: 0.05 },
      { key: "logK2", label: "log₁₀ K₂", type: "number", default: -0.301, min: -6, max: 6, step: 0.05 },
      { key: "reverse1", label: "Reverse reaction 1", type: "boolean", default: false },
      { key: "n1", label: "Multiply reaction 1 by", type: "select", default: "1", options: ["0.5", "1", "2", "3"] },
      { key: "add", label: "Add reaction 2", type: "boolean", default: true },
      { key: "reverse2", label: "Reverse reaction 2", type: "boolean", default: false },
      { key: "n2", label: "Multiply reaction 2 by", type: "select", default: "1", options: ["0.5", "1", "2", "3"] },
    ],
  },
  {
    id: "ksp-solubility", title: "Solubility equilibria (Ksp)", subject: "chemistry",
    summary: "Dissolve slightly soluble salts to find molar solubility, add a common ion to suppress it, or mix two solutions and compare Q with Ksp to predict a precipitate.",
    params: [
      { key: "salt", label: "Salt", type: "select", default: "AgCl", options: ["AgCl", "BaSO4", "CaF2", "PbI2", "MgOH2", "Ag2CrO4"] },
      { key: "mode", label: "Experiment", type: "select", default: "dissolve", options: ["dissolve", "mix"] },
      { key: "common", label: "Common ion", type: "select", default: "none", options: ["none", "cation", "anion"] },
      { key: "logCommon", label: "log₁₀ common-ion concentration (M)", type: "number", default: -1, min: -5, max: 0, step: 0.05 },
      { key: "logM", label: "log₁₀ [cation] after mixing", type: "number", default: -4, min: -8, max: -1, step: 0.05 },
      { key: "logX", label: "log₁₀ [anion] after mixing", type: "number", default: -4, min: -8, max: -1, step: 0.05 },
    ],
  },
  {
    id: "ph-solubility", title: "pH and solubility", subject: "chemistry",
    summary: "Change the pH and watch hydroxides, fluorides and carbonates dissolve in acid while a chloride stays the same.",
    params: [
      { key: "salt", label: "Salt", type: "select", default: "MgOH2", options: ["MgOH2", "FeOH3", "CaF2", "CaCO3", "AgCl"] },
      { key: "pH", label: "pH", type: "number", default: 10, min: 0, max: 14, step: 0.1 },
    ],
  },
  {
    id: "dissolving-energy", title: "Free energy of dissolving", subject: "chemistry",
    summary: "Break dissolving into separating the solute and hydrating it, then weigh ΔH against TΔS to see why cold packs dissolve and gases dissolve less when warm.",
    params: [
      { key: "substance", label: "Solute", type: "select", default: "NH4NO3", options: ["NH4NO3", "NaCl", "KNO3", "CaCl2", "O2"] },
      { key: "T", label: "Temperature (K)", type: "number", default: 298, min: 250, max: 400, step: 1 },
    ],
  },
  {
    id: "acid-strength", title: "Acid strength and molecular structure", subject: "chemistry",
    summary: "Compare pKa values across hydrogen halides, period 2 hydrides, oxyacids and chloroacetic acids, and see how many molecules ionize at 0.10 M.",
    params: [
      { key: "family", label: "Family", type: "select", default: "hx", options: ["hx", "period", "hox", "oxo", "acetic"] },
      { key: "member", label: "Member (0 = first)", type: "number", default: 0, min: 0, max: 3, step: 1 },
    ],
  },
  {
    id: "acid-ratio", title: "pH, pKa and the buffer ratio", subject: "chemistry",
    summary: "Slide the pH past an acid's pKa to see the HA/A⁻ ratio and percentages, and design a buffer: the base-to-acid ratio and mass of salt for a target pH.",
    params: [
      { key: "acid", label: "Conjugate pair", type: "select", default: "acetic", options: ["acetic", "formic", "carbonic", "phosphate", "ammonium"] },
      { key: "pH", label: "pH", type: "number", default: 5.74, min: 0, max: 14, step: 0.01 },
      { key: "acidConc", label: "Acid concentration for design (M)", type: "number", default: 0.1, min: 0.01, max: 1, step: 0.01 },
    ],
  },
  {
    id: "entropy-sum", title: "Absolute entropy and ΔS°", subject: "chemistry",
    summary: "Watch a substance's entropy climb from zero at 0 K, then stack tabulated S° values to calculate ΔS° for reactions and check the sign from moles of gas.",
    params: [
      { key: "mode", label: "View", type: "select", default: "reaction", options: ["reaction", "third"] },
      { key: "T", label: "Temperature (K)", type: "number", default: 298, min: 0, max: 500, step: 1 },
      { key: "reaction", label: "Reaction", type: "select", default: "nh3", options: ["nh3", "caco3", "water", "vap", "no2", "propane"] },
    ],
  },
  {
    id: "coupled-reactions", title: "Coupled reactions", subject: "chemistry",
    summary: "Drive an uphill reaction with a downhill one, with electrical work or with light, and watch the free energies add to an overall ΔG°.",
    params: [
      { key: "process", label: "Process", type: "select", default: "copper", options: ["copper", "glutamine", "glucose", "electrolysis", "photo"] },
      { key: "amount", label: "Driver amount (runs, volts or mol photons)", type: "number", default: 1, min: 0, max: 80, step: 0.01 },
    ],
  },
];
