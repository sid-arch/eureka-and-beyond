// Simulations added by group m3: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const data = () => import("./m3-data");
const tables = () => import("./m3-tables");
const regression = () => import("./m3-regression");
const probability = () => import("./m3-probability");
const sampling = () => import("./m3-sampling");
const inference = () => import("./m3-inference");
const design = () => import("./m3-design");

export const SIMS_M3: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "variable-types": pick(data, "VariableTypes"),
  "categorical-displays": pick(data, "CategoricalDisplays"),
  "parallel-distributions": pick(data, "ParallelDistributions"),
  "two-way-table": pick(tables, "TwoWayTable"),
  "chi-square-gof": pick(tables, "ChiSquareGof"),
  "regression-lab": pick(regression, "RegressionLab"),
  "slope-inference": pick(regression, "SlopeInference"),
  "probability-rules-venn": pick(probability, "ProbabilityRules"),
  "discrete-random-variable": pick(probability, "DiscreteRandomVariable"),
  "combine-random-variables": pick(probability, "CombineRandomVariables"),
  "binomial-geometric": pick(probability, "BinomialGeometric"),
  "survey-sampling": pick(sampling, "SurveySampling"),
  "estimator-bias": pick(sampling, "EstimatorBias"),
  "sampling-distribution-lab": pick(sampling, "SamplingDistributionLab"),
  "ci-capture": pick(inference, "CiCapture"),
  "t-distribution": pick(inference, "TDistribution"),
  "significance-test-lab": pick(inference, "SignificanceTest"),
  "power-explorer": pick(inference, "PowerExplorer"),
  "random-assignment": pick(design, "RandomAssignment"),
  "randomization-test": pick(design, "RandomizationTest"),
};
