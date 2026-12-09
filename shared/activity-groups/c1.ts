// Activity definitions added by group c1 (see shared/activities.ts for the shape).
import type { ActivityDef } from "../activities.ts";

export const DEFS_C1: ActivityDef[] = [
  {
    id: "matter-particles",
    title: "Classify matter from its particles",
    subject: "chemistry",
    summary: "Look at the particles in a sample, decide whether it is an element, a compound or a homogeneous or heterogeneous mixture, and try separation methods.",
    params: [
      { key: "sample", label: "Sample", type: "select", default: "water", options: ["helium", "oxygen", "water", "iron-sulfide", "air", "salt-water", "brass", "iron-sulfur", "sand-water"] },
    ],
  },
  {
    id: "physical-chemical-change",
    title: "Physical or chemical change?",
    subject: "chemistry",
    summary: "Run melting, boiling, dissolving, burning and electrolysis at the particle level; see whether new substances form and that atoms and mass are conserved.",
    params: [
      { key: "process", label: "Change", type: "select", default: "melt", options: ["melt", "boil", "dissolve", "burn", "electrolysis"] },
      { key: "progress", label: "Starting progress (0–1)", type: "number", default: 0, min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    id: "reaction-types-particles",
    title: "Types of chemical reactions",
    subject: "chemistry",
    summary: "Animate synthesis, decomposition, single and double replacement and combustion with particles; predict products with the activity series and solubility rules.",
    params: [
      { key: "type", label: "Reaction type", type: "select", default: "synthesis", options: ["synthesis", "decomposition", "single", "double", "combustion"] },
      { key: "metal", label: "Metal (single replacement)", type: "select", default: "Zn", options: ["Mg", "Al", "Zn", "Fe", "Cu", "Ag"] },
      { key: "solution", label: "Solution (single replacement)", type: "select", default: "CuSO4", options: ["CuSO4", "AgNO3", "ZnSO4", "FeSO4", "MgSO4", "HCl"] },
      { key: "solA", label: "Solution 1 (double replacement)", type: "select", default: "AgNO3", options: ["AgNO3", "NaCl", "BaCl2", "Na2SO4", "Pb(NO3)2", "KI", "NaOH", "CuSO4", "CaCl2", "Na2CO3", "KNO3"] },
      { key: "solB", label: "Solution 2 (double replacement)", type: "select", default: "NaCl", options: ["AgNO3", "NaCl", "BaCl2", "Na2SO4", "Pb(NO3)2", "KI", "NaOH", "CuSO4", "CaCl2", "Na2CO3", "KNO3"] },
      { key: "progress", label: "Starting progress (0–1)", type: "number", default: 0, min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    id: "scale-reading",
    title: "Read a scale to the right precision",
    subject: "chemistry",
    summary: "Read a ruler or graduated cylinder to one estimated digit past the marks, type your reading, and see how the markings set the significant figures.",
    params: [
      { key: "tool", label: "Instrument", type: "select", default: "ruler", options: ["ruler", "cylinder"] },
      { key: "marks", label: "Smallest marks", type: "select", default: "coarse", options: ["coarse", "fine"] },
      { key: "value", label: "True value", type: "number", default: 4.37, min: 0.3, max: 9.7, step: 0.001 },
    ],
  },
  {
    id: "sig-fig-calculator",
    title: "Significant figures in calculations",
    subject: "chemistry",
    summary: "Type two measurements, see which digits are significant and why, and round a product, quotient, sum or difference correctly.",
    params: [
      { key: "op", label: "Operation", type: "select", default: "divide", options: ["multiply", "divide", "add", "subtract"] },
    ],
  },
  {
    id: "atom-builder",
    title: "Build an atom",
    subject: "chemistry",
    summary: "Add protons, neutrons and electrons; watch the element, mass number, charge, isotope symbol and stability update.",
    params: [
      { key: "protons", label: "Protons", type: "number", default: 6, min: 1, max: 20, step: 1 },
      { key: "neutrons", label: "Neutrons", type: "number", default: 6, min: 0, max: 30, step: 1 },
      { key: "electrons", label: "Electrons", type: "number", default: 6, min: 0, max: 23, step: 1 },
    ],
  },
  {
    id: "gold-foil",
    title: "Rutherford's gold-foil experiment",
    subject: "chemistry",
    summary: "Fire alpha particles at gold atoms in the plum-pudding and nuclear models and count how many pass straight, deflect or bounce back.",
    params: [
      { key: "model", label: "Model", type: "select", default: "nuclear", options: ["nuclear", "plum"] },
      { key: "energy", label: "Alpha energy (MeV)", type: "number", default: 5, min: 2, max: 10, step: 0.5 },
    ],
  },
  {
    id: "isotope-spectrum",
    title: "Isotopes, mass spectrum and average atomic mass",
    subject: "chemistry",
    summary: "Adjust isotope abundances and watch the mass spectrum and its balance point, the weighted-average atomic mass; see the 1 : 2 : 1 peaks of Br₂ and Cl₂.",
    params: [
      { key: "element", label: "Element", type: "select", default: "Cl", options: ["H", "Li", "B", "C", "Ne", "Mg", "Si", "Cl", "Cu", "Br"] },
      { key: "view", label: "Particles", type: "select", default: "atom", options: ["atom", "molecule"] },
      { key: "lighter", label: "Abundance of lightest isotope (%)", type: "number", default: 75.78, min: 0, max: 100, step: 0.01 },
    ],
  },
  {
    id: "mass-spectrometer",
    title: "Inside a mass spectrometer",
    subject: "chemistry",
    summary: "Accelerate ions and bend them in a magnetic field: lighter isotopes curve more, and the hits at the detector build the spectrum.",
    params: [
      { key: "element", label: "Element", type: "select", default: "Mg", options: ["H", "Li", "B", "C", "Ne", "Mg", "Si", "Cl", "Cu", "Br"] },
      { key: "voltage", label: "Accelerating voltage (V)", type: "number", default: 2000, min: 500, max: 5000, step: 100 },
      { key: "field", label: "Magnetic field (T)", type: "number", default: 0.3, min: 0.1, max: 1, step: 0.01 },
    ],
  },
  {
    id: "ionic-formula-builder",
    title: "Build an ionic compound",
    subject: "chemistry",
    summary: "Pick a cation and an anion, add ions until the charges cancel, and read the formula and name, including polyatomic ions and Roman numerals.",
    params: [
      { key: "cation", label: "Cation", type: "select", default: "Al", options: ["Li", "Na", "K", "Mg", "Ca", "Ba", "Al", "Zn", "Ag", "Fe2", "Fe3", "Cu1", "Cu2", "Pb2", "NH4"] },
      { key: "anion", label: "Anion", type: "select", default: "O", options: ["F", "Cl", "Br", "I", "O", "S", "N", "OH", "NO3", "NO2", "C2H3O2", "SO4", "SO3", "CO3", "PO4"] },
      { key: "nCation", label: "Number of cations", type: "number", default: 1, min: 1, max: 6, step: 1 },
      { key: "nAnion", label: "Number of anions", type: "number", default: 1, min: 1, max: 6, step: 1 },
    ],
  },
  {
    id: "molecular-acid-namer",
    title: "Name molecular compounds and acids",
    subject: "chemistry",
    summary: "Build two-nonmetal compounds and name them with Greek prefixes, or turn an anion into an acid with the -ide, -ate and -ite rules.",
    params: [
      { key: "mode", label: "Kind", type: "select", default: "molecular", options: ["molecular", "acid"] },
      { key: "first", label: "First element", type: "select", default: "N", options: ["B", "C", "N", "P", "S", "Si", "Se", "Xe", "Cl"] },
      { key: "second", label: "Second element", type: "select", default: "O", options: ["O", "F", "Cl", "Br", "I", "S", "N"] },
      { key: "n1", label: "First element atoms", type: "number", default: 2, min: 1, max: 10, step: 1 },
      { key: "n2", label: "Second element atoms", type: "number", default: 5, min: 1, max: 10, step: 1 },
      { key: "anion", label: "Anion (acid mode)", type: "select", default: "NO3", options: ["Cl", "Br", "I", "F", "S", "CN", "NO3", "NO2", "SO4", "SO3", "PO4", "CO3", "C2H3O2", "ClO4", "ClO3", "ClO2", "ClO"] },
    ],
  },
  {
    id: "mole-map",
    title: "The mole map",
    subject: "chemistry",
    summary: "Give a mass, an amount in moles or a number of particles and convert to the other two through molar mass and Avogadro's number.",
    params: [
      { key: "substance", label: "Substance", type: "select", default: "H2O", options: ["H2O", "CO2", "NaCl", "C6H12O6", "Fe", "O2", "NH3", "CaCO3"] },
      { key: "given", label: "Given quantity", type: "select", default: "mass", options: ["mass", "moles", "particles"] },
      { key: "value", label: "Value (g, mol or ×10²³)", type: "number", default: 36.04, min: 0.01, max: 500, step: 0.01 },
    ],
  },
  {
    id: "empirical-formula",
    title: "Percent composition and empirical formulas",
    subject: "chemistry",
    summary: "Turn mass percents into an empirical formula step by step and scale it to the molecular formula, or compute a compound's percent composition.",
    params: [
      { key: "mode", label: "Direction", type: "select", default: "data", options: ["data", "percent"] },
      { key: "preset", label: "Lab data", type: "select", default: "glucose", options: ["glucose", "ethanol", "benzene", "butene", "n2o4", "rust", "p4o10"] },
      { key: "molarMass", label: "Measured molar mass (g/mol)", type: "number", default: 180.2, min: 10, max: 400, step: 0.1 },
      { key: "formula", label: "Compound (percent mode)", type: "select", default: "H2O", options: ["H2O", "CO2", "NH3", "C6H12O6", "NaCl", "Fe2O3", "CaCO3", "H2SO4", "C2H6O", "Ca3(PO4)2"] },
    ],
  },
  {
    id: "mixture-composition",
    title: "What's in the mixture?",
    subject: "chemistry",
    summary: "Relate a mixture's composition to its measured element percent on a straight mixing line, and solve mystery samples for purity and composition.",
    params: [
      { key: "mixture", label: "Mixture", type: "select", default: "nacl-kcl", options: ["nacl-kcl", "limestone", "iron-oxides"] },
      { key: "sampleMass", label: "Sample mass (g)", type: "number", default: 10, min: 1, max: 20, step: 0.01 },
      { key: "percentA", label: "Mass percent of first component", type: "number", default: 56.8, min: 0, max: 100, step: 0.1 },
    ],
  },
];
