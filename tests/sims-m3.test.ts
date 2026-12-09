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

// ---------------------------------------------------------------------------
// Sim models
// ---------------------------------------------------------------------------
import { apparentRatio, describeComparison, COLUMNS } from "../src/components/sims/groups/m3-data";
import { simulateTableUnderH0 } from "../src/components/sims/groups/m3-tables";
import { transformPts, sampleRegression, slopeInterval } from "../src/components/sims/groups/m3-regression";
import { probRules, pabRange, rvSummary, drawDiscrete, combineMoments, distMoments, eventProb } from "../src/components/sims/groups/m3-probability";
import { makeTown, selectSample, runSurvey, stratumOf, ESTIMATORS, drawSerials, samplingTheory, POP } from "../src/components/sims/groups/m3-sampling";
import { propInterval, meanInterval, sampleSizeForMe, runTest, zTestPower, type TestInput } from "../src/components/sims/groups/m3-inference";
import { assign, responses, estimateEffect, rerandomize, FITNESS } from "../src/components/sims/groups/m3-design";

describe("m3 describing-data models", () => {
  it("measures how displays distort ratios", () => {
    expect(apparentRatio(60, 15, "bar", 0)).toBe(4);
    expect(apparentRatio(60, 15, "bar", 14)).toBe(46);
    expect(apparentRatio(60, 15, "picto", 0)).toBe(16);
    expect(apparentRatio(60, 15, "pie", 0)).toBe(4);
  });
  it("classifies the data-table variables", () => {
    expect(COLUMNS.find((c) => c.key === "bus")?.kind).toBe("categorical");
    expect(COLUMNS.find((c) => c.key === "absences")?.kind).toBe("discrete");
    expect(COLUMNS.find((c) => c.key === "commute")?.kind).toBe("continuous");
    for (const c of COLUMNS) expect(c.values).toHaveLength(16);
  });
  it("writes comparative statements", () => {
    const c = describeComparison([64, 68, 70, 72, 74, 76, 77, 78, 78, 80, 82, 84, 85, 88, 92], [31, 52, 58, 62, 66, 68, 70, 72, 74, 75, 77, 78, 80, 82, 84], ["Class A", "Class B"]);
    expect(c.center).toContain("Class A's median is 6 points higher");
    expect(c.spread).toContain("Class B is more variable");
    expect(c.outliers).toContain("31");
  });
});

describe("m3 table and regression models", () => {
  it("keeps row totals when simulating tables under H0", () => {
    const rng = makeRng(1);
    const t = simulateTableUnderH0([[50, 30], [50, 70]], rng);
    expect(t[0][0] + t[0][1]).toBe(80);
    expect(t[1][0] + t[1][1]).toBe(120);
    // Lesson example: chi-square 8.33 with df 1, P about 0.004
    const s = chiSquareTable([[50, 30], [50, 70]]);
    expect(s.stat).toBeCloseTo(8.333, 3);
    expect(s.p).toBeCloseTo(0.0039, 4);
    expect(chiSquareGof([8, 9, 12, 11, 6, 14], [1, 1, 1, 1, 1, 1]).stat).toBeCloseTo(4.2, 10);
  });
  it("log-transforms exponential data into a line", () => {
    const pts: [number, number][] = [0, 1, 2, 3].map((x) => [x, 3 * Math.exp(0.5 * x)]);
    const t = transformPts(pts, "logy");
    const f = linReg(t.map((p) => p[0]), t.map((p) => p[1]));
    expect(f.b).toBeCloseTo(0.5, 10);
    expect(f.a).toBeCloseTo(Math.log(3), 10);
    const pw = transformPts([[1, 2], [2, 16], [3, 54]], "loglog");
    expect(linReg(pw.map((p) => p[0]), pw.map((p) => p[1])).b).toBeCloseTo(3, 10);
  });
  it("builds slope intervals that capture β about 95% of the time", () => {
    const ci = slopeInterval(2.4, 0.8, 12, 0.95);
    expect(ci.lo).toBeCloseTo(0.618, 2);
    expect(ci.hi).toBeCloseTo(4.182, 2);
    const rng = makeRng(3);
    let hit = 0;
    for (let i = 0; i < 2000; i++) {
      const { xs, ys } = sampleRegression(5, 2.4, 9.6, 12, 1, 12, rng);
      const f = linReg(xs, ys);
      const c = slopeInterval(f.b, f.seb, 12, 0.95);
      if (c.lo <= 2.4 && 2.4 <= c.hi) hit++;
    }
    expect(hit / 2000).toBeGreaterThan(0.93);
    expect(hit / 2000).toBeLessThan(0.97);
  });
});

describe("m3 probability models", () => {
  it("applies the addition and multiplication rules", () => {
    const p = probRules(13 / 52, 12 / 52, 3 / 52);
    expect(p.or).toBeCloseTo(22 / 52, 10);
    expect(p.bGivenA).toBeCloseTo(3 / 13, 10);
    expect(p.independent).toBe(true);
    expect(probRules(0.3, 0.4, 0).exclusive).toBe(true);
    expect(probRules(0.3, 0.4, 0).independent).toBe(false);
    expect(pabRange(0.7, 0.6)[0]).toBeCloseTo(0.3, 10);
    expect(pabRange(0.7, 0.6)[1]).toBe(0.6);
  });
  it("computes expected values and SDs", () => {
    const h = rvSummary([0, 1, 2], [0.25, 0.5, 0.25]);
    expect(h.mu).toBe(1);
    expect(h.sd).toBeCloseTo(Math.sqrt(0.5), 10);
    expect(rvSummary([-5, 15, 95], [0.93, 0.05, 0.02]).mu).toBeCloseTo(-2, 10);
    const rng = makeRng(5);
    const xs = Array.from({ length: 20000 }, () => drawDiscrete([0, 1, 2, 3], [0.1, 0.35, 0.4, 0.15], rng));
    expect(mean(xs)).toBeCloseTo(1.6, 1);
  });
  it("combines random variables", () => {
    expect(combineMoments("sum", 8, 2, 5, 1.5, 0, 1)).toEqual({ mu: 13, sd: 2.5 });
    expect(combineMoments("diff", 8, 2, 5, 1.5, 0, 1)).toEqual({ mu: 3, sd: 2.5 });
    const f = combineMoments("linear", 20, 5, 0, 0, 32, 1.8);
    expect(f.mu).toBeCloseTo(68, 10);
    expect(f.sd).toBeCloseTo(9, 10);
    expect(combineMoments("linear", 20, 5, 0, 0, 0, -2).sd).toBe(10);
  });
  it("gives binomial and geometric moments and event probabilities", () => {
    expect(eventProb("binomial", "eq", 2, 5, 0.3, )).toBeCloseTo(0.3087, 4);
    expect(eventProb("binomial", "ge", 1, 5, 0.3)).toBeCloseTo(1 - 0.7 ** 5, 10);
    expect(distMoments("binomial", 50, 0.4).sd).toBeCloseTo(Math.sqrt(12), 10);
    expect(eventProb("geometric", "eq", 3, 0, 1 / 6)).toBeCloseTo(25 / 216, 10);
    expect(eventProb("geometric", "ge", 6, 0, 0.2)).toBeCloseTo(0.8 ** 5, 10);
    expect(distMoments("geometric", 0, 0.25)).toEqual({ mu: 4, sd: Math.sqrt(0.75) / 0.25 });
    expect(binomPmf(27, 50, 0.4)).toBeGreaterThan(0);
  });
});

describe("m3 sampling models", () => {
  const support = makeTown();
  it("builds a town with 80/60/40/20% support by neighborhood", () => {
    expect(support.filter(Boolean).length).toBe(POP / 2);
    for (let s = 0; s < 4; s++) expect(support.filter((v, i) => v && stratumOf(i) === s).length).toBe([48, 36, 24, 12][s]);
  });
  it("selects samples of the right size and structure", () => {
    const rng = makeRng(9);
    const frame = Array.from({ length: POP }, (_, i) => i);
    expect(new Set(selectSample("srs", 24, frame, rng)).size).toBe(24);
    const st = selectSample("stratified", 24, frame, rng);
    expect([0, 1, 2, 3].map((s) => st.filter((i) => stratumOf(i) === s).length)).toEqual([6, 6, 6, 6]);
    expect(selectSample("cluster", 24, frame, rng)).toHaveLength(24);
    const sy = selectSample("systematic", 24, frame, rng);
    expect(sy).toHaveLength(24);
    expect(sy[1] - sy[0]).toBe(10);
    expect(selectSample("convenience", 24, frame, rng).every((i) => stratumOf(i) === 0)).toBe(true);
  });
  it("shows SRS is unbiased and undercoverage is biased", () => {
    const rng = makeRng(11);
    const avg = (problem: "none" | "undercoverage" | "nonresponse") => mean(Array.from({ length: 3000 }, () => runSurvey("srs", problem, 40, support, rng).phat));
    expect(avg("none")).toBeCloseTo(0.5, 1);
    expect(avg("undercoverage")).toBeCloseTo(0.6, 1);
    expect(avg("nonresponse")).toBeGreaterThan(0.65);
  });
  it("shows which estimators are biased", () => {
    const rng = makeRng(13);
    const reps = (target: "max" | "variance", j: number) => mean(Array.from({ length: 6000 }, () => ESTIMATORS[target][j].f(drawSerials(10, target === "variance", rng))));
    expect(reps("max", 0)).toBeLessThan(93);
    expect(reps("max", 1)).toBeCloseTo(100, 0);
    expect(Math.abs(reps("max", 2) - 100)).toBeLessThan(1);
    expect(reps("variance", 0)).toBeCloseTo(833.25 * 0.9, -1);
    expect(Math.abs(reps("variance", 1) - 833.25)).toBeLessThan(15);
  });
  it("gives sampling-distribution centers and spreads from the lessons", () => {
    const base = { mu1: 170, s1: 10, n1: 25, mu2: 0, s2: 1, n2: 1, p1: 0.6, p2: 0.5 };
    expect(samplingTheory("mean", base).sd).toBe(2);
    expect(samplingTheory("diffMeans", { ...base, mu1: 40, s1: 6, n1: 36, mu2: 38, s2: 8, n2: 64 }).sd).toBeCloseTo(Math.SQRT2, 10);
    expect(samplingTheory("diffProps", { ...base, n1: 100, n2: 150 }).sd).toBeCloseTo(0.0638, 4);
    expect(samplingTheory("prop", { ...base, n1: 100 }).sd).toBeCloseTo(Math.sqrt(0.24 / 100), 10);
  });
});

describe("m3 inference models", () => {
  it("builds the lesson intervals", () => {
    const p = propInterval(0.54, 500, 0.95);
    expect(p.lo).toBeCloseTo(0.496, 3);
    expect(p.hi).toBeCloseTo(0.584, 3);
    const m = meanInterval(52, 8, 16, 0.95);
    expect(m.lo).toBeCloseTo(47.74, 2);
    expect(m.hi).toBeCloseTo(56.26, 2);
    expect(sampleSizeForMe(0.03, 0.95)).toBe(1068);
  });
  const base: TestInput = { p0: 0.5, x1: 0, n1: 1, x2: 0, n2: 1, mu0: 0, m1: 0, s1: 1, m2: 0, s2: 1, tail: "two", alpha: 0.05 };
  it("reproduces the lesson tests", () => {
    const coin = runTest("one-prop", { ...base, x1: 61, n1: 100, tail: "greater" });
    expect(coin.stat).toBeCloseTo(2.2, 10);
    expect(coin.p).toBeCloseTo(0.0139, 4);
    const bike = runTest("one-prop", { ...base, p0: 0.3, x1: 72, n1: 200, tail: "two" });
    expect(bike.stat).toBeCloseTo(1.85, 2);
    expect(bike.p).toBeCloseTo(0.064, 3);
    const fill = runTest("one-mean", { ...base, mu0: 500, m1: 497.8, s1: 5, n1: 25 });
    expect(fill.stat).toBeCloseTo(-2.2, 10);
    expect(fill.p).toBeCloseTo(0.0376, 3);
    const drug = runTest("two-prop", { ...base, x1: 120, n1: 200, x2: 90, n2: 200, tail: "greater" });
    expect(drug.stat).toBeCloseTo(3.0, 1);
    expect(drug.p).toBeCloseTo(0.0013, 3);
    const drugCi = runTest("two-prop", { ...base, x1: 120, n1: 200, x2: 90, n2: 200, tail: "two" });
    expect(drugCi.ci[0]).toBeCloseTo(0.053, 3);
    expect(drugCi.ci[1]).toBeCloseTo(0.247, 3);
    const plant = runTest("two-mean", { ...base, m1: 15.2, s1: 3, n1: 20, m2: 13, s2: 4, n2: 20 });
    expect(plant.stat).toBeCloseTo(1.968, 3);
    expect(plant.df).toBeCloseTo(35.2, 1);
    expect(plant.p).toBeCloseTo(0.057, 3);
    const plantC = runTest("two-mean", { ...base, m1: 15.2, s1: 3, n1: 20, m2: 13, s2: 4, n2: 20, conservative: true });
    expect(plantC.df).toBe(19);
    expect(plantC.p).toBeCloseTo(0.064, 3);
  });
  it("computes power for a one-sided and two-sided z test", () => {
    expect(zTestPower(500, 503, 10, 25, 0.05, "greater").power).toBeCloseTo(0.442, 3);
    expect(zTestPower(500, 503, 10, 100, 0.05, "greater").power).toBeCloseTo(0.912, 3);
    expect(zTestPower(500, 500, 10, 25, 0.05, "two").power).toBeCloseTo(0.05, 6);
    expect(zTestPower(500, 500, 10, 25, 0.05, "greater").power).toBeCloseTo(0.05, 6);
  });
});

describe("m3 design models", () => {
  it("assigns treatments by design", () => {
    const rng = makeRng(17);
    expect(assign("random", rng).filter(Boolean).length).toBe(12);
    const b = assign("block", rng);
    expect(b.slice(0, 12).filter(Boolean).length).toBe(6);
    const p = assign("pairs", rng);
    for (let i = 0; i < 24; i += 2) expect(Number(p[i]) + Number(p[i + 1])).toBe(1);
  });
  it("shows self-selection is biased and randomization is not", () => {
    const rng = makeRng(19);
    const avg = (d: "self" | "random" | "pairs") => {
      const e = Array.from({ length: 2000 }, () => { const t = assign(d, rng); return estimateEffect(t, responses(t, 5, 20, rng)); }).filter(Number.isFinite);
      return { m: mean(e), sd: sampleSd(e) };
    };
    const self = avg("self");
    const rand = avg("random");
    const pairs = avg("pairs");
    expect(self.m - 5).toBeGreaterThan(4);
    expect(Math.abs(rand.m - 5)).toBeLessThan(0.3);
    expect(pairs.sd).toBeLessThan(rand.sd);
    expect(FITNESS[0]).toBe(0);
  });
  it("re-randomizes with the fixed totals", () => {
    const rng = makeRng(23);
    const d = Array.from({ length: 4000 }, () => rerandomize(30, 30, 27, rng));
    expect(Math.abs(mean(d))).toBeLessThan(0.01);
    const p = d.filter((x) => x >= 0.3 - 1e-9).length / d.length;
    expect(p).toBeGreaterThan(0.01);
    expect(p).toBeLessThan(0.03); // exact hypergeometric tail ≈ 0.0185
  });
});
