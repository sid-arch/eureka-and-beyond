// Simulations added by group m2: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

const basics = () => import("./m2-basics");
const logic = () => import("./m2-logic");
const triangles = () => import("./m2-triangles");
const right = () => import("./m2-right");
const quads = () => import("./m2-quads");
const coord = () => import("./m2-coord");
const prob = () => import("./m2-prob");
const trig = () => import("./m2-trig");
const funcs = () => import("./m2-functions");

export const SIMS_M2: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {
  "measure-lab": pick(basics, "MeasureLab"),
  "transversal-angles": pick(basics, "TransversalAngles"),
  "box-points-planes": pick(basics, "CubePoints"),
  "polygon-angle-sum": pick(basics, "PolygonAngles"),
  "conditional-venn": pick(logic, "ConditionalVenn"),
  "conjecture-tester": pick(logic, "ConjectureTester"),
  "proof-builder": pick(logic, "ProofFigure"),
  "congruence-builder": pick(triangles, "CongruenceBuilder"),
  "isosceles-triangle": pick(triangles, "IsoscelesTriangle"),
  "similarity-builder": pick(triangles, "SimilarityBuilder"),
  "triangle-proportions": pick(triangles, "TriangleProportionality"),
  "pythagoras-squares": pick(right, "PythagorasSquares"),
  "special-right-triangles": pick(right, "SpecialRight"),
  "altitude-hypotenuse": pick(right, "AltitudeHypotenuse"),
  "elevation-depression": pick(right, "ElevationDepression"),
  "oblique-triangle": pick(right, "ObliqueTriangle"),
  "quadrilateral-lab": pick(quads, "QuadrilateralLab"),
  "composite-area": pick(quads, "CompositeArea"),
  "cross-section-solids": pick(quads, "CrossSection"),
  "partition-segment": pick(coord, "PartitionSegment"),
  "coordinate-proof": pick(coord, "CoordinateProof"),
  "circle-equation": pick(coord, "CircleEquation"),
  "chord-secant-tangent": pick(coord, "ChordSecant"),
  "compose-transformations": pick(coord, "ComposeTransform"),
  "geometric-probability": pick(prob, "GeometricProbability"),
  "probability-tree": pick(prob, "ProbabilityTree"),
  "permutations-combinations": pick(prob, "Arrangements"),
  "six-trig-functions": pick(trig, "SixTrig"),
  "angle-sum-formulas": pick(trig, "AngleAddition"),
  "inverse-trig": pick(trig, "InverseTrig"),
  "complex-polar": pick(trig, "ComplexPlane"),
  "change-in-tandem": pick(funcs, "TandemChange"),
  "difference-table": pick(funcs, "RateTable"),
  "even-odd-symmetry": pick(funcs, "SymmetryTest"),
  "exponent-rewrite": pick(funcs, "ExponentShift"),
  "sign-chart": pick(funcs, "SignChart"),
  "model-fit": pick(funcs, "ModelFit"),
};
