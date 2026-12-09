import { describe, expect, it } from "vitest";
import {
  betaI, binomCdf, binomPmf, chiSqCdf, chiSquareGof, chiSquareTable, drawShape, fiveNumber, gammaP, geomCdf, geomPmf, invNorm,
  linReg, makeRng, mean, normalCdf, pValue, sampleSd, shapeDensity, tCdf, tInv, tStar, welchDf, zStar, niceTicks, binCounts,
} from "../src/components/sims/groups/m3-core";

describe("m3 core distributions", () => {
  it("matches standard normal table values", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 10);
    expect(normalCdf(1.96)).toBeCloseTo(0.9750021, 6);
    expect(normalCdf(-2.2)).toBeCloseTo(0.0139034, 6);
    expect(normalCdf(110, 100, 15)).toBeCloseTo(0.7475075, 6);
    expect(invNorm(0.975)).toBeCloseTo(1.959964, 5);
    expect(invNorm(0.05)).toBeCloseTo(-1.644854, 5);
    expect(zStar(0.9)).toBeCloseTo(1.644854, 5);
    expect(zStar(0.99)).toBeCloseTo(2.575829, 5);
  });
  it("matches t-table critical values and CDF", () => {
    expect(tCdf(0, 7)).toBeCloseTo(0.5, 10);
    expect(tStar(0.95, 1)).toBeCloseTo(12.706, 2);
    expect(tStar(0.95, 10)).toBeCloseTo(2.228, 3);
    expect(tStar(0.95, 29)).toBeCloseTo(2.045, 3);
    expect(tStar(0.99, 5)).toBeCloseTo(4.032, 3);
    expect(tInv(0.9, 20)).toBeCloseTo(1.325, 3);
    expect(1 - tCdf(2.0, 15)).toBeCloseTo(0.03197, 4);
    // t with 1 df is Cauchy: F(t) = 1/2 + atan(t)/π
    expect(tCdf(1.5, 1)).toBeCloseTo(0.5 + Math.atan(1.5) / Math.PI, 8);
  });
  it("matches chi-square table values", () => {
    expect(1 - chiSqCdf(3.841, 1)).toBeCloseTo(0.05, 3);
    expect(1 - chiSqCdf(11.07, 5)).toBeCloseTo(0.05, 3);
    expect(1 - chiSqCdf(9.488, 4)).toBeCloseTo(0.05, 3);
    // df = 2 is exponential: P(X > x) = e^{-x/2}
    expect(1 - chiSqCdf(4, 2)).toBeCloseTo(Math.exp(-2), 8);
    expect(gammaP(1, 2)).toBeCloseTo(1 - Math.exp(-2), 10);
    expect(betaI(0.3, 1, 1)).toBeCloseTo(0.3, 10);
  });
  it("computes binomial and geometric probabilities", () => {
    expect(binomPmf(3, 10, 0.5)).toBeCloseTo(120 / 1024, 10);
    expect(binomPmf(0, 5, 0)).toBe(1);
    expect(binomPmf(5, 5, 1)).toBe(1);
    expect(binomCdf(2, 4, 0.3)).toBeCloseTo(0.2401 + 4 * 0.3 * 0.343 + 6 * 0.09 * 0.49, 10);
    let s = 0;
    for (let k = 0; k <= 20; k++) s += binomPmf(k, 20, 0.37);
    expect(s).toBeCloseTo(1, 10);
    expect(geomPmf(3, 0.2)).toBeCloseTo(0.8 * 0.8 * 0.2, 10);
    expect(geomCdf(3, 0.2)).toBeCloseTo(0.2 + 0.16 + 0.128, 10);
  });
});

describe("m3 core descriptive statistics and inference", () => {
  it("computes five-number summaries and outliers", () => {
    const f = fiveNumber([2, 3, 3, 4, 4, 4, 5, 5, 6, 19]);
    expect(f.median).toBe(4);
    expect(f.q1).toBe(3);
    expect(f.q3).toBe(5);
    expect(f.outliers).toEqual([19]);
    expect(f.highWhisker).toBe(6);
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(sampleSd([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(Math.sqrt(32 / 7), 10);
  });
  it("fits the least-squares line", () => {
    const x = [1, 2, 3, 4, 5];
    const y = [2, 4, 5, 4, 5];
    const f = linReg(x, y);
    expect(f.b).toBeCloseTo(0.6, 10);
    expect(f.a).toBeCloseTo(2.2, 10);
    expect(f.r).toBeCloseTo(0.7745967, 6);
    expect(f.sse).toBeCloseTo(2.4, 10);
    expect(f.s).toBeCloseTo(Math.sqrt(0.8), 10);
    expect(f.seb).toBeCloseTo(Math.sqrt(0.8) / Math.sqrt(10), 10);
    expect(f.resid.reduce((s, e) => s + e, 0)).toBeCloseTo(0, 10);
  });
  it("computes P-values for each alternative", () => {
    const z = (x: number) => normalCdf(x);
    expect(pValue(2.2, "greater", z)).toBeCloseTo(0.0139, 4);
    expect(pValue(-1.5, "less", z)).toBeCloseTo(0.0668, 4);
    expect(pValue(-1.96, "two", z)).toBeCloseTo(0.05, 4);
    expect(welchDf(4, 10, 4, 10)).toBeCloseTo(18, 8);
  });
  it("computes chi-square tables and goodness of fit", () => {
    const t = chiSquareTable([[20, 30], [30, 20]]);
    expect(t.expected[0][0]).toBe(25);
    expect(t.stat).toBeCloseTo(4, 10);
    expect(t.df).toBe(1);
    expect(t.p).toBeCloseTo(0.0455, 4);
    const g = chiSquareGof([18, 22, 20, 25, 15, 20], [1, 1, 1, 1, 1, 1]);
    expect(g.expected[0]).toBe(20);
    expect(g.stat).toBeCloseTo((4 + 4 + 0 + 25 + 25 + 0) / 20, 10);
    expect(g.df).toBe(5);
  });
  it("draws standardized population shapes with mean 0 and SD 1", () => {
    for (const shape of ["normal", "skewed", "uniform", "bimodal"] as const) {
      const rng = makeRng(42);
      const xs = Array.from({ length: 40000 }, () => drawShape(shape, rng));
      expect(Math.abs(mean(xs))).toBeLessThan(0.03);
      expect(Math.abs(sampleSd(xs) - 1)).toBeLessThan(0.03);
      // density integrates to 1
      let area = 0;
      for (let z = -6; z < 8; z += 0.001) area += shapeDensity(shape, z) * 0.001;
      expect(area).toBeCloseTo(1, 2);
    }
  });
  it("makes tidy ticks and bins", () => {
    expect(niceTicks(0, 10, 5)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(binCounts([0, 0.5, 1, 9.9, 10, 12], 0, 10, 10)).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0, 3]);
  });
});
