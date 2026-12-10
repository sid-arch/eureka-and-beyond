// Simulations added by group m1: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const m1Advanced = () => import("./m1-advanced");
const m1Data = () => import("./m1-data");
const m1Equations = () => import("./m1-equations");
const m1Expressions = () => import("./m1-expressions");
const m1Functions = () => import("./m1-functions");
const m1Numbers = () => import("./m1-numbers");

export const SIMS_M1: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "real-number-sets": pick(m1Numbers, "RealNumberSets"),
  "fraction-decimal": pick(m1Numbers, "DecimalExpansion"),
  "decimal-ops": pick(m1Numbers, "DecimalOps"),
  "integer-multiply": pick(m1Numbers, "IntegerMultiply"),
  "percent-bar": pick(m1Numbers, "PercentBar"),
  "scale-drawing": pick(m1Numbers, "ScaleDrawing"),
  "expression-tree": pick(m1Expressions, "ExpressionTree"),
  "algebra-tiles": pick(m1Expressions, "AlgebraTiles"),
  "real-properties": pick(m1Expressions, "PropertyArrays"),
  "exponent-tiles": pick(m1Expressions, "ExponentTiles"),
  "radical-squares": pick(m1Expressions, "RootSquares"),
  "gcf-factoring": pick(m1Expressions, "GcfFactor"),
  "two-sided-balance": pick(m1Equations, "TwoSidedBalance"),
  "formula-rearranger": pick(m1Equations, "FormulaRearranger"),
  "standard-form-line": pick(m1Equations, "StandardFormLine"),
  "elimination-lines": pick(m1Equations, "EliminationLines"),
  "graph-solve": pick(m1Equations, "GraphSolve"),
  "complete-square": pick(m1Equations, "CompleteSquare"),
  "quadratic-models": pick(m1Equations, "QuadraticModels"),
  "vertical-line-test": pick(m1Functions, "VerticalLineTest"),
  "function-machine": pick(m1Functions, "FunctionMachine"),
  "function-operations": pick(m1Functions, "FunctionOps"),
  "piecewise-graph": pick(m1Functions, "PiecewiseGraph"),
  "parent-transform": pick(m1Functions, "ParentTransform"),
  "trig-reciprocal": pick(m1Functions, "TrigReciprocal"),
  "rational-holes": pick(m1Functions, "RationalFunction"),
  "scatter-line-fit": pick(m1Data, "ScatterFit"),
  "sampling-school": pick(m1Data, "SamplingGrid"),
  "two-way-mosaic": pick(m1Data, "TwoWayTable"),
  "complex-plane-ops": pick(m1Advanced, "ComplexPlane"),
  "matrix-lab": pick(m1Advanced, "MatrixLab"),
  "synthetic-division": pick(m1Advanced, "SyntheticDivision"),
  "pascal-binomial": pick(m1Advanced, "PascalTriangle"),
  "sequence-series": pick(m1Advanced, "SequenceSum"),
  "sigma-sum": pick(m1Advanced, "SigmaSum"),
  "induction-dominoes": pick(m1Advanced, "Induction"),
  "log-ruler": pick(m1Advanced, "LogRuler"),
  "log-scale-data": pick(m1Advanced, "LogScaleData"),
};
