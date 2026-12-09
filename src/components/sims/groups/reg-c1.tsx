// Simulations added by group c1: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const particles = () => import("./c1-particles");
const measure = () => import("./c1-measure");
const atoms = () => import("./c1-atoms");
const isotopes = () => import("./c1-isotopes");
const naming = () => import("./c1-naming");
const moles = () => import("./c1-moles");

export const SIMS_C1: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "matter-particles": pick(particles, "MatterClassifier"),
  "physical-chemical-change": pick(particles, "PhysicalChemicalChange"),
  "reaction-types-particles": pick(particles, "ReactionTypes"),
  "scale-reading": pick(measure, "ScaleReading"),
  "sig-fig-calculator": pick(measure, "SigFigCalculator"),
  "atom-builder": pick(atoms, "AtomBuilder"),
  "gold-foil": pick(atoms, "GoldFoil"),
  "isotope-spectrum": pick(isotopes, "IsotopeAverage"),
  "mass-spectrometer": pick(isotopes, "MassSpectrometer"),
  "ionic-formula-builder": pick(naming, "IonicFormula"),
  "molecular-acid-namer": pick(naming, "MolecularAcidNamer"),
  "mole-map": pick(moles, "MoleMap"),
  "empirical-formula": pick(moles, "EmpiricalFormula"),
  "mixture-composition": pick(moles, "MixtureComposition"),
};
