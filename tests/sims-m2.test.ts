import { describe, expect, it } from "vitest";
import { coplanar, collinear3, interiorSum, planeSection, regularInterior, segmentParts, sidesFromExterior, transversalAngles } from "../src/components/sims/groups/m2-basics";
import { circleRegions, eulerPoly, formTrue, isPrime, proofSteps, STATEMENTS } from "../src/components/sims/groups/m2-logic";
import { bisectorSplit, shadowHeight, sideSplit, solveTriangle } from "../src/components/sims/groups/m2-triangles";
import { altitudeParts, classifyBySides, depressionAngle, groundDistance, heron } from "../src/components/sims/groups/m2-right";
import { compositeArea, quadProps, quadVertices, revolveVolume, sectionShape, shoelace, trapMid } from "../src/components/sims/groups/m2-quads";
import { apply, compose, describe as describeT, endpointFrom, fromGeneral, generalForm, lineCircle, makeT, partition, pointStatus, powerOfPoint } from "../src/components/sims/groups/m2-coord";
import { geoProbability, nCr, nPr, treeProbs, twoDraws } from "../src/components/sims/groups/m2-prob";
import { angleFormulas, cosExact, inverse, mulPolar, powPolar, rootsPolar, sinExact, sixTrig, toRect } from "../src/components/sims/groups/m2-trig";
import { avgRates, differences, fitModel, parity, periodFactor, signAnalysis, solveSet, TANDEM } from "../src/components/sims/groups/m2-functions";

describe("m2 geometry foundations", () => {
  it("adds segments and finds midpoints", () => {
    const s = segmentParts(-6, 1, 7);
    expect([s.AB, s.BC, s.AC, s.midpoint]).toEqual([7, 6, 13, 0.5]);
    expect(s.between).toBe(true);
    expect(segmentParts(-6, 9, 7).between).toBe(false);
  });
  it("gives congruent/supplementary transversal angles only when lines are parallel", () => {
    const a = transversalAngles(60, 0);
    expect(a).toEqual([120, 60, 60, 120, 120, 60, 60, 120]);
    const b = transversalAngles(65, 8);
    expect(b[0]).toBe(115);
    expect(b[4]).toBe(123);
    expect(b[3] + b[5]).toBe(115 + 57);
  });
  it("tests collinear and coplanar points on a box", () => {
    expect(collinear3([0, 0, 0], [2, 0, 0], [4, 0, 0])).toBe(true);
    expect(coplanar([[0, 0, 0], [4, 0, 0], [4, 3, 0], [0, 3, 0]])).toBe(true);
    expect(coplanar([[0, 0, 0], [4, 0, 0], [4, 3, 0], [4, 3, 2.5]])).toBe(false);
    // plane through A, B, G cuts the box in the rectangle ABGH
    expect(planeSection([0, 0, 0], [4, 0, 0], [4, 3, 2.5])).toHaveLength(4);
  });
  it("computes polygon angle sums", () => {
    expect(interiorSum(6)).toBe(720);
    expect(regularInterior(8)).toBe(135);
    expect(sidesFromExterior(30)).toBe(12);
  });
});

describe("m2 reasoning", () => {
  it("finds counterexamples to conditionals and keeps contrapositives equivalent", () => {
    const sq = STATEMENTS.square.examples;
    expect(formTrue(sq, "conditional")).toBe(true);
    expect(formTrue(sq, "converse")).toBe(false);
    expect(formTrue(sq, "contrapositive")).toBe(true);
    expect(formTrue(STATEMENTS.square25.examples, "conditional")).toBe(false);
    expect(formTrue(STATEMENTS.equilateral.examples, "converse")).toBe(true);
  });
  it("counts circle regions and finds Euler's prime counterexample", () => {
    expect([1, 2, 3, 4, 5, 6].map(circleRegions)).toEqual([1, 2, 4, 8, 16, 31]);
    expect(isPrime(eulerPoly(39))).toBe(true);
    expect(eulerPoly(40)).toBe(1681);
    expect(isPrime(1681)).toBe(false);
  });
  it("builds proofs whose final step uses the figure's numbers", () => {
    expect(proofSteps("segments", 3, 2).at(-1)!.s).toContain("5");
    expect(proofSteps("vertical", 70, 0)).toHaveLength(5);
  });
});

describe("m2 triangles", () => {
  it("solves triangles from each criterion", () => {
    const t = solveTriangle("SSS", { a: 3, b: 4, c: 5 })[0];
    expect(t.C).toBeCloseTo(90);
    const aas = solveTriangle("AAS", { A: 40, B: 60, a: 6 })[0];
    expect(aas.b).toBeCloseTo(8.084, 2);
    expect(aas.c).toBeCloseTo(9.193, 2);
    expect(solveTriangle("SAS", { b: 8, c: 7, A: 40 })[0].a).toBeCloseTo(5.216, 2);
    expect(solveTriangle("ASA", { A: 100, B: 95, c: 5 })).toHaveLength(0);
    expect(solveTriangle("HL", { c: 8, a: 5 })[0].b).toBeCloseTo(Math.sqrt(39));
  });
  it("handles the ambiguous SSA case", () => {
    const two = solveTriangle("SSA", { A: 35, b: 8, a: 5 });
    expect(two).toHaveLength(2);
    expect(two[0].B).toBeCloseTo(66.6, 1);
    expect(two[1].B).toBeCloseTo(113.4, 1);
    expect(solveTriangle("SSA", { A: 35, b: 8, a: 4 })).toHaveLength(0);
    expect(solveTriangle("SSA", { A: 35, b: 8, a: 9 })).toHaveLength(1);
  });
  it("gives proportional segments and similar-triangle heights", () => {
    expect(sideSplit(0.4, 0.4).ADoverDB).toBeCloseTo(2 / 3);
    expect(sideSplit(0.3, 0.6).parallel).toBe(false);
    expect(bisectorSplit(6, 9, 10)).toBeCloseTo(4);
    expect(shadowHeight(1.6, 2, 15)).toBeCloseTo(12);
  });
});

describe("m2 right and oblique triangles", () => {
  it("classifies triangles by their sides", () => {
    expect(classifyBySides(6, 8, 10)).toBe("right");
    expect(classifyBySides(4, 5, 7)).toBe("obtuse");
    expect(classifyBySides(5, 6, 7)).toBe("acute");
    expect(classifyBySides(1, 2, 3)).toBe("not a triangle");
  });
  it("uses geometric means for the altitude to the hypotenuse", () => {
    const m = altitudeParts(4, 9);
    expect(m.h).toBeCloseTo(6);
    expect(m.legP ** 2 + m.legQ ** 2).toBeCloseTo(13 ** 2);
  });
  it("solves elevation problems and Heron's formula", () => {
    expect(groundDistance(40, 30)).toBeCloseTo(69.282, 2);
    expect(depressionAngle(40, 40)).toBeCloseTo(45);
    expect(heron(3, 4, 5)).toBeCloseTo(6);
    expect(heron(6, 8, 7)).toBeCloseTo(20.333, 2);
  });
});

describe("m2 quadrilaterals and solids", () => {
  it("measures quadrilateral properties", () => {
    const p = quadProps(quadVertices("parallelogram", [6, 4, 60]));
    expect(p.name).toBe("parallelogram");
    expect(p.bisect).toBe(true);
    expect(quadProps(quadVertices("rectangle", [6, 3.5])).congruentDiagonals).toBe(true);
    expect(quadProps(quadVertices("rhombus", [4.5, 0, 60])).perp).toBe(true);
    expect(quadProps(quadVertices("square", [4])).name).toBe("square");
    expect(quadProps(quadVertices("kite", [2.5, 1.5, 4])).name).toBe("kite");
    expect(quadProps(quadVertices("isosceles", [8, 4, 3.5])).name).toBe("isosceles trapezoid");
    expect(trapMid(quadVertices("trapezoid", [8, 4, 3.5, 1]))).toBeCloseTo(6);
  });
  it("computes composite areas and solid volumes", () => {
    expect(compositeArea("house", 8, 5, 3)).toBeCloseTo(52);
    expect(compositeArea("frame", 8, 6, 2)).toBeCloseTo(48 - 4 * Math.PI);
    expect(compositeArea("track", 8, 4, 0)).toBeCloseTo(32 + 4 * Math.PI);
    expect(revolveVolume("triangle", 3, 6)).toBeCloseTo(18 * Math.PI);
    expect(revolveVolume("semicircle", 3, 0)).toBeCloseTo(36 * Math.PI);
  });
  it("finds cross sections", () => {
    expect(shoelace(sectionShape("cone", "horizontal", 1).pts)).toBeCloseTo(Math.PI * 0.25, 2);
    expect(shoelace(sectionShape("pyramid", "vertical", 0).pts)).toBeCloseTo(2);
    expect(sectionShape("pyramid", "vertical", 0.4).name).toBe("trapezoid");
    expect(shoelace(sectionShape("cylinder", "vertical", 0.6).pts)).toBeCloseTo(2 * 0.8 * 2);
    expect(shoelace(sectionShape("cone", "vertical", 0).pts)).toBeCloseTo(2, 2);
  });
});

describe("m2 coordinate geometry", () => {
  it("partitions a directed segment", () => {
    expect(partition({ x: -6, y: -4 }, { x: 6, y: 5 }, 1, 2).P).toEqual({ x: -2, y: -1 });
    expect(endpointFrom({ x: 0, y: 0 }, { x: 2, y: 1 }, 1, 3)).toEqual({ x: 8, y: 4 });
  });
  it("converts circle equations and tests points", () => {
    expect(generalForm(2, -1, 5)).toEqual({ D: -4, E: 2, F: -20 });
    expect(fromGeneral(-4, 2, -20)).toEqual({ h: 2, k: -1, r: 5 });
    expect(pointStatus(2, -1, 5, 5, 3)).toBe("on");
    expect(pointStatus(2, -1, 5, 0, 0)).toBe("inside");
  });
  it("keeps chord and secant products equal to the power of the point", () => {
    const E = { x: 1, y: 0.5 };
    for (const a of [0.3, 1.2, 2.5]) {
      const [t1, t2] = lineCircle(E, a, 4);
      expect(Math.abs(t1 * t2)).toBeCloseTo(-powerOfPoint(E, 4));
    }
    const P = { x: -7, y: 1 };
    const [n1, f1] = lineCircle(P, 0.05, 4);
    expect(n1 * f1).toBeCloseTo(powerOfPoint(P, 4));
  });
  it("composes rigid motions", () => {
    const T = compose(makeT("ry", { a: 0, b: 0, c: 0 }), makeT("rxc", { a: 0, b: 0, c: 3 }));
    expect(apply(T, { x: 1, y: 1 })).toEqual({ x: 7, y: 1 });
    expect(describeT(T)).toBe("translation by ⟨6, 0⟩");
    const R = compose(makeT("ry", { a: 0, b: 0, c: 0 }), makeT("ryx", { a: 0, b: 0, c: 0 }));
    expect(describeT(R)).toContain("rotation 270°");
  });
});

describe("m2 probability", () => {
  it("computes geometric probabilities", () => {
    expect(geoProbability("segment", { a: 3, b: 7, r: 0, T: 1, w: 0 })).toBeCloseTo(0.4);
    expect(geoProbability("area", { a: 0, b: 0, r: 3, T: 1, w: 0 })).toBeCloseTo((9 * Math.PI) / 100);
    expect(geoProbability("wait", { a: 0, b: 0, r: 0, T: 15, w: 5 })).toBeCloseTo(1 / 3);
  });
  it("computes conditional probabilities and independence", () => {
    const t = treeProbs(0.3, 0.8, 0.2);
    expect(t.AB).toBeCloseTo(0.24);
    expect(t.pB).toBeCloseTo(0.38);
    expect(t.pAgB).toBeCloseTo(0.24 / 0.38);
    expect(treeProbs(0.3, 0.5, 0.5).independent).toBe(true);
    const d = twoDraws(3, 2, false);
    expect(d.bothRed).toBeCloseTo(0.3);
    expect(d.atLeastOne).toBeCloseTo(0.9);
    expect(twoDraws(3, 2, true).bothRed).toBeCloseTo(0.36);
  });
  it("counts permutations and combinations", () => {
    expect(nPr(4, 2)).toBe(12);
    expect(nCr(4, 2)).toBe(6);
    expect(nCr(5, 3)).toBe(10);
    expect(nPr(6, 6)).toBe(720);
  });
});

describe("m2 trigonometry and complex numbers", () => {
  it("evaluates the six trig functions with undefined values", () => {
    const v = sixTrig(60);
    expect(v.sec).toBeCloseTo(2);
    expect(v.csc).toBeCloseTo(2 / Math.sqrt(3));
    expect(Number.isNaN(sixTrig(90).tan)).toBe(true);
    expect(Number.isNaN(sixTrig(180).cot)).toBe(true);
    expect(1 + sixTrig(40).tan ** 2).toBeCloseTo(sixTrig(40).sec ** 2);
  });
  it("agrees with the sum and double-angle formulas", () => {
    const f = angleFormulas(45, 30);
    expect(f.sinSum).toBeCloseTo((Math.sqrt(6) + Math.sqrt(2)) / 4);
    expect(f.cosDiff).toBeCloseTo((Math.sqrt(6) + Math.sqrt(2)) / 4);
    const g = angleFormulas(60, 60);
    expect(g.cos2[0]).toBeCloseTo(-0.5);
    expect(g.cos2[1]).toBeCloseTo(-0.5);
    expect(g.cos2[2]).toBeCloseTo(-0.5);
    expect(sinExact(75)).toContain("sqrt{6}+");
    expect(cosExact(120)).toBe("-\\tfrac{1}{2}");
    expect(sinExact(17)).toBeNull();
  });
  it("evaluates inverse trig in the principal range", () => {
    expect(inverse("sin", 0.5)).toBeCloseTo(Math.PI / 6);
    expect(inverse("cos", -0.5)).toBeCloseTo((2 * Math.PI) / 3);
    expect(inverse("tan", 1)).toBeCloseTo(Math.PI / 4);
  });
  it("multiplies, raises and roots complex numbers in polar form", () => {
    const p = mulPolar({ r: 2, t: 30 }, { r: 1.5, t: 60 });
    expect(toRect(p).x).toBeCloseTo(0);
    expect(toRect(p).y).toBeCloseTo(3);
    expect(powPolar({ r: 1.2, t: 40 }, 5).r).toBeCloseTo(2.48832);
    expect(powPolar({ r: 1.2, t: 40 }, 5).t).toBeCloseTo(200);
    const roots = rootsPolar({ r: 8, t: 0 }, 3);
    expect(roots.map((z) => z.t)).toEqual([0, 120, 240]);
    expect(roots[0].r).toBeCloseTo(2);
  });
});

describe("m2 functions", () => {
  it("measures average rates of change", () => {
    expect(avgRates((x) => x * x, 0, 1, 3)).toEqual([1, 3, 5]);
    expect(avgRates(TANDEM.cubic.f, -2, 0.5, 2)[0]).toBeCloseTo(((-1.5) ** 3 / 3 + 1.5 - (-8 / 3 + 2)) / 0.5);
  });
  it("identifies linear, quadratic and exponential patterns", () => {
    expect(differences([3, 5.5, 8, 10.5]).kind).toBe("linear");
    expect(differences([2, 5, 10, 17, 26]).kind).toBe("quadratic");
    expect(differences([40, 60, 90, 135]).kind).toBe("exponential");
    expect(differences([3, 5, 3, 1, 3]).kind).toBe("none of these");
  });
  it("classifies even and odd functions", () => {
    expect(parity((x) => x * x)).toBe("even");
    expect(parity((x) => x ** 3 - 4 * x)).toBe("odd");
    expect(parity((x) => x * x + 2 * x)).toBe("neither");
  });
  it("converts growth factors", () => {
    expect(periodFactor(1.08, 12) ** 12).toBeCloseTo(1.08);
    expect(periodFactor(1.08, 12)).toBeCloseTo(1.006434, 5);
  });
  it("builds sign charts with holes, asymptotes and end behavior", () => {
    const an = signAnalysis(1, [{ c: -2, e: 1 }, { c: 3, e: 1 }], [{ c: 1, e: 1 }]);
    expect(an.intervals.map((i) => i.sign)).toEqual([-1, 1, -1, 1]);
    expect(an.points.find((p) => p.c === 1)!.kind).toBe("vertical asymptote");
    expect(an.endBehavior).toBe("|y| → ∞");
    const hole = signAnalysis(1, [{ c: -2, e: 1 }, { c: 3, e: 1 }], [{ c: 3, e: 1 }]);
    expect(hole.points.find((p) => p.c === 3)!.kind).toBe("hole");
    const sol = solveSet(signAnalysis(1, [{ c: -2, e: 1 }], [{ c: 1, e: 1 }]), "≤");
    expect(sol.ivs).toHaveLength(1);
    expect(sol.zerosIn).toEqual([-2]);
    expect(signAnalysis(2, [{ c: -2, e: 1 }], [{ c: 1, e: 1 }]).endBehavior).toBe("y → 2");
  });
  it("fits least-squares models", () => {
    const lin = fitModel("linear", [0, 1, 2, 3], [1, 3, 5, 7]);
    expect(lin.params[0]).toBeCloseTo(2);
    expect(lin.params[1]).toBeCloseTo(1);
    const q = fitModel("quadratic", [0, 1, 2, 3, 4], [1, 2, 5, 10, 17]);
    expect(q.params[0]).toBeCloseTo(1);
    expect(q.params[1]).toBeCloseTo(0);
    expect(q.params[2]).toBeCloseTo(1);
    const e = fitModel("exponential", [0, 1, 2, 3], [5, 10, 20, 40]);
    expect(e.params[0]).toBeCloseTo(5);
    expect(e.params[1]).toBeCloseTo(2);
  });
});
