// Simulations added by group p2: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const rotation = () => import("./p2-rotation");
const momentum = () => import("./p2-momentum");
const gravity = () => import("./p2-gravity");

export const SIMS_P2: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "wheel-kinematics": pick(rotation, "RotationKinematics"),
  "belt-drive": pick(rotation, "BeltDrive"),
  "massive-pulley": pick(rotation, "PulleyDrop"),
  "flywheel-work": pick(rotation, "TorqueWork"),
  "pivoted-rod": pick(rotation, "PivotedRod"),
  "angular-impulse": pick(momentum, "AngularImpulse"),
  "spin-conservation": pick(momentum, "SpinConservation"),
  "clay-rod-collision": pick(momentum, "RodCollision"),
  "cross-product-3d": pick(momentum, "CrossProduct3D"),
  "inertia-elements": pick(momentum, "InertiaExplorer"),
  "orbit-launcher": pick(gravity, "OrbitSimulator"),
  "planet-gravity-field": pick(gravity, "GravityField"),
};
