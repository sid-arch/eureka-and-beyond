// Simulations added by group c2: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const solutions = () => import("./c2-solutions");
const thermo = () => import("./c2-thermo");
const acids = () => import("./c2-acids");
const redox = () => import("./c2-redox");

export const SIMS_C2: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "solubility-curve": pick(solutions, "SolubilityCurve"),
  "dissolving-ions": pick(solutions, "DissolvingIons"),
  "molarity-dilution": pick(solutions, "MolarityDilution"),
  "net-ionic": pick(solutions, "NetIonic"),
  "paper-chromatography": pick(solutions, "Chromatography"),
  colligative: pick(solutions, "Colligative"),
  "metal-calorimeter": pick(thermo, "MetalCalorimeter"),
  "coffee-cup-calorimeter": pick(thermo, "ReactionCalorimeter"),
  "molar-heating-curve": pick(thermo, "HeatingCurve"),
  "hess-cycle": pick(thermo, "HessCycle"),
  "formation-enthalpy": pick(thermo, "FormationEnthalpy"),
  "bond-enthalpy": pick(thermo, "BondEnthalpy"),
  "reaction-heat": pick(thermo, "ReactionHeat"),
  "ph-scale": pick(acids, "PhScale"),
  "proton-transfer": pick(acids, "ProtonTransfer"),
  electrolysis: pick(redox, "Electrolysis"),
  "oxidation-numbers": pick(redox, "OxidationNumbers"),
};
