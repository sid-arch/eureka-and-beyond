// Simulations added by group p4: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const estat = () => import("./p4-electrostatics");
const caps = () => import("./p4-capacitors");
const circ = () => import("./p4-circuits");
const magn = () => import("./p4-magnetism");
const flux = () => import("./p4-flux");

export const SIMS_P4: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "charging-electroscope": pick(estat, "ChargingElectroscope"),
  "charge-sharing": pick(estat, "ChargeSharing"),
  "charge-assembly": pick(estat, "ChargeAssembly"),
  "charge-accelerator": pick(estat, "ChargeAccelerator"),
  "closest-approach": pick(estat, "ClosestApproach"),
  "capacitor-lab": pick(caps, "CapacitorLab"),
  "capacitor-geometry": pick(caps, "CapacitorGeometry"),
  "kirchhoff-circuit": pick(circ, "KirchhoffCircuit"),
  "household-power": pick(circ, "HouseholdPower"),
  "drift-wire": pick(circ, "DriftWire"),
  "wire-field-force": pick(magn, "WireFieldForce"),
  "dipole-torque": pick(magn, "DipoleTorque"),
  "solenoid-core": pick(magn, "SolenoidCore"),
  "biot-savart": pick(magn, "BiotSavart"),
  "ampere-loop": pick(magn, "AmpereLoop"),
  "flux-tilt": pick(flux, "FluxTilt"),
  "gauss-count": pick(flux, "GaussCount"),
  "wire-loop-flux": pick(flux, "WireLoopFlux"),
  "rail-rod": pick(flux, "RailRod"),
};
