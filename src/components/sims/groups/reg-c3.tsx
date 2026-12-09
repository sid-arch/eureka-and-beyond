// Simulations added by group c3: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const bonds = () => import("./c3-bonds");
const solids = () => import("./c3-solids");
const phase = () => import("./c3-phase");
const spectro = () => import("./c3-spectro");
const kinetics = () => import("./c3-kinetics");
const equil = () => import("./c3-equilibrium");
const solub = () => import("./c3-solubility");
const acids = () => import("./c3-acids");
const thermo = () => import("./c3-thermo");

export const SIMS_C3: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "bond-polarity": pick(bonds, "BondPolarity"),
  "bond-pe-curve": pick(bonds, "BondCurve"),
  "ionic-lattice": pick(solids, "IonicLattice"),
  "metal-alloy": pick(solids, "MetalAlloy"),
  "solid-types": pick(solids, "SolidTypes"),
  "phase-diagram": pick(phase, "PhaseDiagram"),
  "em-spectroscopy": pick(spectro, "EmSpectroscopy"),
  "collision-model": pick(kinetics, "CollisionModel"),
  "reaction-profile": pick(kinetics, "ReactionProfile"),
  "mechanism-explorer": pick(kinetics, "MechanismExplorer"),
  "kinetic-thermo-control": pick(kinetics, "KineticThermoControl"),
  "reversible-rates": pick(equil, "ReversibleRates"),
  "ice-table": pick(equil, "IceTable"),
  "k-algebra": pick(equil, "KAlgebra"),
  "ksp-solubility": pick(solub, "KspSolubility"),
  "ph-solubility": pick(solub, "PhSolubility"),
  "dissolving-energy": pick(solub, "DissolvingEnergy"),
  "acid-strength": pick(acids, "AcidStrength"),
  "acid-ratio": pick(acids, "AcidRatio"),
  "entropy-sum": pick(thermo, "EntropySum"),
  "coupled-reactions": pick(thermo, "CoupledReactions"),
};
