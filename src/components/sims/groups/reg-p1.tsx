// Simulations added by group p1: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const forces = () => import("./p1-forces");
const circular = () => import("./p1-circular");
const energy = () => import("./p1-energy");
const momentum = () => import("./p1-momentum");
const measure = () => import("./p1-measure");

export const SIMS_P1: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "force-cart": pick(forces, "ForceCart"),
  "push-off": pick(forces, "PushOff"),
  "pulley-system": pick(forces, "PulleySystem"),
  "massive-rope": pick(forces, "MassiveRope"),
  "circular-motion": pick(circular, "CircularMotion"),
  "banked-curve": pick(circular, "BankedCurve"),
  "work-angle": pick(energy, "WorkAngle"),
  "crane-power": pick(energy, "CranePower"),
  "potential-graph": pick(energy, "PotentialGraph"),
  "variable-force": pick(energy, "VariableForce"),
  "impulse-graph": pick(momentum, "ImpulseGraph"),
  "momentum-vectors": pick(momentum, "MomentumVectors"),
  "center-of-mass": pick(momentum, "CenterOfMass"),
  "exploding-shell": pick(momentum, "ExplodingShell"),
  "rod-density": pick(momentum, "RodDensity"),
  "displacement-distance": pick(measure, "DisplacementDistance"),
  "measurement-precision": pick(measure, "MeasurementPrecision"),
};
