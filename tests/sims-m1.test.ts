import { describe, expect, it } from "vitest";
import { decimalExpansion, decimalOp, factorize, smallestSet, successive, terminates } from "../src/components/sims/groups/m1-numbers";
import { classifyPoly, combinePoly, evaluate, monomialGcf, parseExpr, quotientExp, rationalPower, simplifyRoot } from "../src/components/sims/groups/m1-expressions";
import { combineEq, fitQuadratic, lcdCandidates, logCandidates, quadRoots, radicalCandidates, runChain, solve2, solveLinear, standardInfo } from "../src/components/sims/groups/m1-equations";
import { analyzeRational, combineFns, evalPiecewise, fromRoots, polyDivide, solveNumeric, transformPoint, trigInfo } from "../src/components/sims/groups/m1-functions";
import { drawSample, linreg, population, sse, twoWay } from "../src/components/sims/groups/m1-data";
import { arithSum, choose, complexOp, det2, det3, expFit, geoSum, inv2, mmul, rationalCandidates, sigma, syntheticDivide } from "../src/components/sims/groups/m1-advanced";
import { horner, polyLatex, rng } from "../src/components/sims/groups/m1-common";

describe("m1 number sense", () => {
  it("long-divides fractions and finds the repeating block", () => {
    const e7 = decimalExpansion(1, 7);
    expect(e7.digits.join("")).toBe("142857");
    expect(e7.cycleStart).toBe(0);
    expect(e7.cycleLen).toBe(6);
    const e8 = decimalExpansion(3, 8);
    expect(e8.terminates).toBe(true);
    expect(e8.digits).toEqual([3, 7, 5]);
    const e6 = decimalExpansion(5, 6);
    expect(e6.digits.join("")).toBe("83");
    expect(e6.cycleStart).toBe(1);
    expect(e6.cycleLen).toBe(1);
    expect(decimalExpansion(7, 4).intPart).toBe(1);
  });
  it("predicts termination from the reduced denominator", () => {
    expect(terminates(3, 8)).toBe(true);
    expect(terminates(3, 12)).toBe(true); // 3/12 = 1/4
    expect(terminates(1, 12)).toBe(false);
    expect(terminates(3, 6)).toBe(true); // 3/6 = 1/2
    expect(factorize(40)).toEqual([2, 2, 2, 5]);
  });
  it("does exact decimal arithmetic", () => {
    expect(decimalOp("add", 12.5, 3.75)).toBe(16.25);
    expect(decimalOp("subtract", 0.3, 0.1)).toBe(0.2);
    expect(decimalOp("multiply", 1.3, 0.6)).toBe(0.78);
    expect(decimalOp("divide", 4.5, 1.5)).toBe(3);
    expect(decimalOp("divide", 4.5, 0)).toBeNaN();
  });
  it("applies successive percent changes as multipliers", () => {
    const s = successive(100, 20, -20);
    expect(s.after2).toBeCloseTo(96);
    expect(s.net).toBeCloseTo(-4);
    expect(successive(60, -25, 8).after2).toBeCloseTo(48.6);
  });
  it("finds the innermost number set", () => {
    expect(smallestSet(["W", "Z", "Q"])).toBe("W");
    expect(smallestSet(["I"])).toBe("I");
  });
});

describe("m1 expressions", () => {
  it("evaluates with the order of operations and strictly left to right", () => {
    expect(evaluate("2 + 3*4 - 5")).toBe(9);
    expect(evaluate("2 + 3*4 - 5", {}, true)).toBe(15);
    expect(evaluate("24 ÷ 4*2")).toBe(12);
    expect(evaluate("18 - 2*(7 - 4)^2")).toBe(0);
    expect(evaluate("(12 + 6)/(5 - 2) + 1")).toBe(7);
    expect(evaluate("|3 - 10| + 2*3")).toBe(13);
    expect(evaluate("2^3^2")).toBe(512); // right-associative
  });
  it("handles negatives, implicit products and substitution", () => {
    expect(evaluate("-x^2", { x: -3 })).toBe(-9);
    expect(evaluate("(-x)^2", { x: -3 })).toBe(9);
    expect(evaluate("3x - 2y", { x: 4, y: -5 })).toBe(22);
    expect(evaluate("5(F - 32)/9", { F: 68 })).toBe(20);
    expect(evaluate("-16t^2 + 48t + 5", { t: 1.5 })).toBe(41);
    expect(evaluate("x^2 - 3x + 2", { x: -2 })).toBe(12);
    expect(parseExpr("4n + 3").t).toBe("bin");
  });
  it("combines polynomials and classifies the result", () => {
    expect(combinePoly([3, 2, -4], [1, -3, 2], "subtract")).toEqual([2, 5, -6]);
    expect(combinePoly([0, 7, 4], [0, -2, 9], "add")).toEqual([0, 5, 13]);
    expect(classifyPoly([2, 5, -6])).toEqual({ terms: 3, deg: 2, name: "trinomial" });
    expect(classifyPoly([0, 0, 0]).name).toBe("zero polynomial");
  });
  it("computes exponent and radical results", () => {
    expect(quotientExp(2, 5).result).toBe(-3);
    expect(rationalPower(8, 2, 3).value).toBeCloseTo(4);
    expect(rationalPower(16, 3, 2).value).toBeCloseTo(64);
    expect(simplifyRoot(72)).toEqual({ k: 6, m: 2 });
    expect(simplifyRoot(48)).toEqual({ k: 4, m: 3 });
    expect(simplifyRoot(30)).toEqual({ k: 1, m: 30 });
    expect(simplifyRoot(54, 3)).toEqual({ k: 3, m: 2 });
  });
  it("finds the GCF of monomials", () => {
    expect(monomialGcf([{ c: 12, e: 3 }, { c: 18, e: 2 }, { c: -6, e: 1 }])).toEqual({ g: 6, e: 1 });
    expect(monomialGcf([{ c: -8, e: 2 }, { c: 20, e: 1 }])).toEqual({ g: -4, e: 1 });
  });
});

describe("m1 equations", () => {
  it("solves linear equations with variables on both sides", () => {
    expect(solveLinear(5, -3, 2, 9)).toEqual({ kind: "one", x: 4 });
    expect(solveLinear(3, 2, 3, -5).kind).toBe("none");
    expect(solveLinear(2, 4, 2, 4).kind).toBe("all");
  });
  it("runs a formula's operation chain and its inverse", () => {
    const f = runChain(4, [{ op: "×", v: 2 }, { op: "+", v: 14 }]);
    expect(f[2]).toBe(22);
    const b = runChain(22, [{ op: "−", v: 14 }, { op: "÷", v: 2 }]);
    expect(b[2]).toBe(4);
  });
  it("reads standard form", () => {
    const s = standardInfo(2, 3, 12);
    expect(s.xInt).toBe(6);
    expect(s.yInt).toBe(4);
    expect(s.slope).toBeCloseTo(-2 / 3);
    expect(standardInfo(3, 0, 6).kind).toBe("vertical");
  });
  it("eliminates a variable and solves 2×2 systems", () => {
    expect(combineEq([2, 3, 12], [4, -1, 10], 1, 3)).toEqual([14, 0, 42]);
    expect(solve2([2, 3, 12], [4, -1, 10])).toEqual({ x: 3, y: 2 });
    expect(solve2([1, 2, 4], [2, 4, 3])).toBeNull();
    expect(combineEq([1, 2, 4], [2, 4, 3], -2, 1)).toEqual([0, 0, -5]);
  });
  it("flags extraneous candidates", () => {
    const r = radicalCandidates(4, -2);
    expect(r.map((c) => c.x)).toEqual([0, 5]);
    expect(r.map((c) => c.valid)).toEqual([false, true]);
    expect(radicalCandidates(6, 4).filter((c) => c.valid).map((c) => c.x)).toEqual([-2]);
    expect(lcdCandidates(6).map((c) => c.x)).toEqual([-2, 3]);
    expect(lcdCandidates(0).map((c) => c.valid)).toEqual([false, true]);
    const l = logCandidates(3, 10);
    expect(l.map((c) => c.x)).toEqual([-2, 5]);
    expect(l.map((c) => c.valid)).toEqual([false, true]);
  });
  it("matches the quadratic formula and fits a quadratic through three points", () => {
    expect(quadRoots(1, 6, 5).roots).toEqual([-5, -1]);
    expect(quadRoots(1, 2, 5).roots).toEqual([]);
    expect(quadRoots(2, -4, -6).roots).toEqual([-1, 3]);
    const q = fitQuadratic([[1, 2], [3, 6], [5, 4]])!;
    // y = -0.75x² + 5x - 2.25 passes through all three points
    expect(q.a).toBeCloseTo(-0.75);
    expect(q.b).toBeCloseTo(5);
    expect(q.c).toBeCloseTo(-2.25);
  });
});

describe("m1 functions", () => {
  it("analyzes rational functions: holes, asymptotes and slant lines", () => {
    const a = analyzeRational(1, [1, -2], [1, 3]);
    expect(a.holes).toEqual([{ x: 1, y: -1.5 }]);
    expect(a.vas).toEqual([3]);
    expect(a.asym).toEqual({ kind: "horizontal", m: 0, b: 1 });
    const s = analyzeRational(1, [1, -2], [3]);
    expect(s.asym.kind).toBe("slant");
    expect(s.asym.m).toBeCloseTo(1);
    expect(s.asym.b).toBeCloseTo(4);
    const d = analyzeRational(1, [1, 1], [1, 1]);
    expect(d.holes).toEqual([{ x: 1, y: 1 }]);
    const v = analyzeRational(1, [1], [1, 1]);
    expect(v.holes).toEqual([]);
    expect(v.vas).toEqual([1]);
  });
  it("expands from roots and divides polynomials", () => {
    expect(fromRoots([1, -2])).toEqual([1, 1, -2]);
    const { q, r } = polyDivide([1, 1, -2], [1, -3]);
    expect(q).toEqual([1, 4]);
    expect(r).toEqual([10]);
  });
  it("evaluates piecewise rules at their endpoints", () => {
    const pieces = [
      { x0: -99, x1: 1, f: (t: number) => -t + 2, c0: true, c1: false, tex: "", cond: "" },
      { x0: 1, x1: 99, f: (t: number) => t - 2, c0: true, c1: true, tex: "", cond: "" },
    ];
    expect(evalPiecewise(pieces, 1)?.y).toBe(-1);
    expect(evalPiecewise(pieces, 0)?.y).toBe(2);
  });
  it("solves f(x) = k numerically and combines functions", () => {
    expect(solveNumeric((x) => x * x - 1, 3).map((x) => Math.round(x * 1e6) / 1e6)).toEqual([-2, 2]);
    expect(combineFns("div", 1, 0)).toBeNaN();
    expect(combineFns("mul", 3, 5)).toBe(15);
    expect(transformPoint(4, 2, -2, -3, 0)).toEqual([1, -4]);
  });
  it("places tangent asymptotes and periods", () => {
    const t = trigInfo("tan", 1, 0, -2 * Math.PI, 2 * Math.PI);
    expect(t.period).toBeCloseTo(Math.PI);
    expect(t.asym.map((x) => x / Math.PI)).toEqual([-1.5, -0.5, 0.5, 1.5]);
    expect(trigInfo("sec", 2, 0, -1, 1).period).toBeCloseTo(Math.PI);
    expect(trigInfo("csc", 1, 0, -0.1, 0.1).asym).toEqual([0]);
  });
});

describe("m1 data", () => {
  it("computes least squares, correlation and squared error", () => {
    const pts: [number, number][] = [[1, 2], [2, 4], [3, 6]];
    const l = linreg(pts);
    expect(l.m).toBeCloseTo(2);
    expect(l.b).toBeCloseTo(0);
    expect(l.r).toBeCloseTo(1);
    expect(sse(pts, 2, 1)).toBe(3);
    const study = linreg([[1, 58], [2, 62], [2.5, 70], [3, 66], [4, 75], [4.5, 72], [5, 81], [6, 84], [6.5, 80], [7, 90], [8, 92]]);
    expect(study.r).toBeGreaterThan(0.95);
  });
  it("builds two-way conditional frequencies", () => {
    const t = twoWay(42, 18, 25, 35);
    expect(t.T).toBe(120);
    expect(t.rowCond[0]).toBeCloseTo(0.7);
    expect(t.rowCond[1]).toBeCloseTo(25 / 60);
  });
  it("draws samples of the right size; convenience sampling is biased low", () => {
    const pop = population();
    const p = pop.filter((q) => q.yes).length / 100;
    const r = rng(3);
    expect(drawSample("random", 20, r)).toHaveLength(20);
    expect(drawSample("stratified", 20, r)).toHaveLength(20);
    expect(drawSample("cluster", 20, r)).toHaveLength(20);
    expect(drawSample("systematic", 20, r)).toHaveLength(20);
    const conv = drawSample("convenience", 20, r);
    const pc = conv.filter((i) => pop[i].yes).length / 20;
    expect(pc).toBeLessThan(p);
    let sum = 0;
    for (let s = 0; s < 400; s++) { const smp = drawSample("random", 20, rng(s + 11)); sum += smp.filter((i) => pop[i].yes).length / 20; }
    expect(sum / 400).toBeCloseTo(p, 1);
  });
});

describe("m1 Algebra 2", () => {
  it("does complex arithmetic", () => {
    expect(complexOp("mul", 3, 1, 1, 2)).toEqual([1, 7]);
    const [re, im] = complexOp("div", 3, 1, 1, 2);
    expect(re).toBeCloseTo(1);
    expect(im).toBeCloseTo(-1);
    expect(complexOp("ipow", 3, 1, 0, 0, 1)).toEqual([-1, 3]);
    expect(complexOp("ipow", 3, 1, 0, 0, 4)).toEqual([3, 1]);
    expect(complexOp("div", 1, 1, 0, 0)[0]).toBeNaN();
  });
  it("multiplies matrices and finds determinants and inverses", () => {
    expect(mmul([1, 2, 3, 4], [5, 6, 7, 8])).toEqual([19, 22, 43, 50]);
    expect(mmul([5, 6, 7, 8], [1, 2, 3, 4])).toEqual([23, 34, 31, 46]);
    expect(det2([2, 1, 0, 1])).toBe(2);
    expect(inv2([2, 1, 2, 1])).toBeNull();
    expect(inv2([2, 1, 1, 3])).toEqual([0.6, -0.2, -0.2, 0.4]);
    expect(det3([2, 0, 1, 1, 3, 2, 1, 1, 1])).toBe(0);
    expect(det3([2, 0, 1, 1, 3, 2, 1, 1, 2])).toBe(6);
  });
  it("divides synthetically, matching the Remainder Theorem", () => {
    const s = syntheticDivide([1, -6, 11, -6], 4);
    expect(s.q).toEqual([1, -2, 3]);
    expect(s.r).toBe(6);
    expect(s.r).toBe(horner([1, -6, 11, -6], 4));
    expect(syntheticDivide([1, 1, -4, -4], -1).r).toBe(0);
    expect(rationalCandidates([2, 3, -8, 3])).toEqual([-3, -1.5, -1, -0.5, 0.5, 1, 1.5, 3]);
  });
  it("computes binomial coefficients and series sums", () => {
    expect(choose(5, 2)).toBe(10);
    expect(choose(10, 5)).toBe(252);
    expect(arithSum(2, 3, 6)).toBe(57);
    expect(arithSum(2, 3, 12)).toBe(222);
    expect(geoSum(1, 2, 8)).toBe(255);
    expect(geoSum(4, 1, 5)).toBe(20);
    expect(geoSum(0.9, 0.1, 30)).toBeCloseTo(1);
    expect(sigma((k) => k * k, 3, 6)).toBe(86);
    expect(sigma((k) => 2 * k - 1, 1, 5)).toBe(25);
  });
  it("fits an exponential model through log y", () => {
    const pts: [number, number][] = [0, 1, 2, 3, 4].map((x) => [x, 5 * 3 ** x]);
    const f = expFit(pts);
    expect(f.a).toBeCloseTo(5);
    expect(f.b).toBeCloseTo(3);
    expect(f.r).toBeCloseTo(1);
    const caf = expFit([[0, 200], [1, 171], [2, 144], [3, 124], [4, 104], [5, 89], [6, 76], [7, 64], [8, 55], [9, 46], [10, 39]]);
    expect(Math.log(2) / -Math.log(caf.b)).toBeGreaterThan(4);
    expect(Math.log(2) / -Math.log(caf.b)).toBeLessThan(4.6);
  });
  it("formats polynomials", () => {
    expect(polyLatex([1, -2, 0, 3])).toBe("x^{3} - 2x^{2} + 3");
    expect(polyLatex([0, 0])).toBe("0");
  });
});
