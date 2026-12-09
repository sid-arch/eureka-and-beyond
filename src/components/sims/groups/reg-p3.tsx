// Simulations added by group p3: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const waves = () => import("./p3-waves");
const light = () => import("./p3-light");
const nuclear = () => import("./p3-nuclear");
const fluids = () => import("./p3-fluids");
const thermal = () => import("./p3-thermal");

export const SIMS_P3: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "doppler-wavefronts": pick(waves, "DopplerWavefronts"),
  "pulse-boundary": pick(waves, "PulseBoundary"),
  polarizers: pick(waves, "Polarizers"),
  "thin-film": pick(waves, "ThinFilm"),
  "em-spectrum": pick(light, "EMSpectrum"),
  blackbody: pick(light, "Blackbody"),
  photoelectric: pick(light, "Photoelectric"),
  "compton-scattering": pick(light, "ComptonScattering"),
  "matter-waves": pick(light, "MatterWaves"),
  "nucleus-builder": pick(nuclear, "NucleusBuilder"),
  "binding-energy": pick(nuclear, "BindingEnergy"),
  "fluid-pressure": pick(fluids, "FluidPressure"),
  "bernoulli-pipe": pick(fluids, "BernoulliPipe"),
  "heating-curve": pick(thermal, "HeatingCurve"),
  "heat-conduction": pick(thermal, "HeatConduction"),
  "entropy-spread": pick(thermal, "EntropySpread"),
};
