// Simulations added by group m4: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const limits = () => import("./m4-limits");
const derivs = () => import("./m4-derivatives");
const apps = () => import("./m4-applications");
const ints = () => import("./m4-integrals");
const geo = () => import("./m4-geometry");
const par = () => import("./m4-parametric");
const ser = () => import("./m4-series");
const de = () => import("./m4-de");

export const SIMS_M4: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "continuity-lab": pick(limits, "ContinuityLab"),
  "ivt-explorer": pick(limits, "IvtExplorer"),
  "squeeze-theorem": pick(limits, "SqueezeTheorem"),
  "end-behavior": pick(limits, "EndBehavior"),
  "lhopital-zoom": pick(limits, "LhopitalZoom"),
  "derivative-rules": pick(derivs, "DerivativeRules"),
  "product-rule-area": pick(derivs, "ProductRuleArea"),
  "chain-rule-links": pick(derivs, "ChainRuleLinks"),
  "inverse-slopes": pick(derivs, "InverseSlopes"),
  "implicit-tangents": pick(derivs, "ImplicitTangents"),
  "rate-in-context": pick(derivs, "RateInContext"),
  "particle-motion": pick(apps, "ParticleMotion"),
  "related-rates": pick(apps, "RelatedRates"),
  "mvt-explorer": pick(apps, "MvtExplorer"),
  "extrema-candidates": pick(apps, "ExtremaCandidates"),
  "sign-charts": pick(apps, "SignCharts"),
  "antiderivative-family": pick(ints, "AntiderivativeFamily"),
  "integral-properties": pick(ints, "IntegralProperties"),
  "average-value": pick(ints, "AverageValue"),
  "tank-flow": pick(ints, "TankFlow"),
  "rational-split": pick(ints, "RationalSplit"),
  "parts-area": pick(ints, "PartsArea"),
  "improper-integral": pick(ints, "ImproperIntegral"),
  "area-between": pick(geo, "AreaBetween"),
  "revolve-axis": pick(geo, "RevolveAxis"),
  "arc-length": pick(geo, "ArcLength"),
  "polar-area": pick(geo, "PolarArea"),
  "parametric-motion": pick(par, "ParametricMotion"),
  "vector-integral": pick(par, "VectorIntegral"),
  "series-tests": pick(ser, "SeriesTests"),
  "solution-family": pick(de, "SolutionFamily"),
  "de-models": pick(de, "DeModels"),
};
