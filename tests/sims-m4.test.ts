import { describe, expect, it } from "vitest";
import { continuityReport, ivtReport, SQ_CASES, END_CASES, LH_CASES } from "../src/components/sims/groups/m4-limits";
import { RULES, productPieces, chainStep, invert, quadTangents, quadPoint, bracketEstimate, CTX_CASES } from "../src/components/sims/groups/m4-derivatives";
import { distanceTraveled, motionStatus, rippleRate, sphereRate, ladderRate, coneRate, mvtPoints, candidates, classifyCritical, inflections } from "../src/components/sims/groups/m4-applications";
import { antiC, defInt, averageValue, TANK_CASES, tankAmount, tankExtremes, RAT_CASES, ratIntegral, partsAreas, PARTS_CASES, pIntegral, pIntegralNear0, pLimit } from "../src/components/sims/groups/m4-integrals";
import { AREA_CASES, stripArea, stripSum, revolveVolume, washerRadii, polygonLength, ARC_CASES, polarArea, POLAR_CASES } from "../src/components/sims/groups/m4-geometry";
import { PAR_CASES, paramDerivs, velocityChain, VEC_CASES } from "../src/components/sims/groups/m4-parametric";
import { SERIES_TESTS, partialSums, ratioAt } from "../src/components/sims/groups/m4-series";
import { FAMILIES, residual, MODELS } from "../src/components/sims/groups/m4-de";
import { roots, simpson } from "../src/components/sims/groups/m4-common";

const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe("m4 limits and continuity", () => {
  it("checks continuity of piecewise functions", () => {
    expect(continuityReport("piecewise", { k: 1.5, a: 0, b: 0, defined: true }).continuous).toBe(true);
    expect(continuityReport("piecewise", { k: 0.5, a: 0, b: 0, defined: true }).failing).toBe(2);
    const corner = continuityReport("differentiable", { k: 0, a: 1, b: 0, defined: true });
    expect(corner.continuous).toBe(true); expect(corner.differentiable).toBe(false);
    expect(continuityReport("differentiable", { k: 0, a: 2, b: -1, defined: true }).differentiable).toBe(true);
    expect(continuityReport("removable", { k: 6, a: 0, b: 0, defined: false }).failing).toBe(1);
    expect(continuityReport("removable", { k: 6, a: 0, b: 0, defined: true }).continuous).toBe(true);
    for (const k of [-1, 0, 1, 2, 3]) expect(continuityReport("jump", { k, a: 0, b: 0, defined: true }).continuous).toBe(false);
  });
  it("finds IVT solutions and respects continuity", () => {
    const r = ivtReport("cubic", 0, 1, 0);
    expect(r.guaranteed).toBe(true); expect(r.sols).toHaveLength(1);
    close(r.sols[0] ** 3 + r.sols[0] - 1, 0, 1e-8);
    expect(ivtReport("table", 1, 4, 0).sols).toHaveLength(2);
    const rec = ivtReport("reciprocal", -1, 1, 0);
    expect(rec.guaranteed).toBe(false); expect(rec.sols).toHaveLength(0);
  });
  it("keeps squeezed functions between their bounds", () => {
    for (const c of Object.values(SQ_CASES)) for (const z of [0, 1, 2]) {
      const { xr } = c.window(z);
      for (let i = 1; i < 50; i++) { const x = xr[0] + ((xr[1] - xr[0]) * i) / 50; if (x === 0) continue; expect(c.f(x)).toBeGreaterThanOrEqual(c.g(x) - 1e-12); expect(c.f(x)).toBeLessThanOrEqual(c.h(x) + 1e-12); }
    }
  });
  it("approaches the stated limits at infinity and in 0/0 forms", () => {
    close(END_CASES.equal.f(1e6), 0.6, 1e-5); close(END_CASES.sqrt.f(-1e6), -2, 1e-5); close(END_CASES.growth.f(60), 0, 1e-15);
    for (const c of Object.values(LH_CASES)) { close(c.f(c.a + 1e-4) / c.g(c.a + 1e-4), c.L, 1e-3); close(c.df(c.a + 1e-4) / c.dg(c.a + 1e-4), c.L, 1e-3); }
  });
});

describe("m4 derivatives", () => {
  it("every rule formula matches a numerical derivative", () => {
    for (const fam of Object.values(RULES)) for (const [k, c] of Object.entries(fam.cases)) {
      for (let i = 1; i < 10; i++) {
        const x = c.x[0] + ((c.x[1] - c.x[0]) * i) / 10;
        if (k === "twothirds" && Math.abs(x) < 0.1) continue;
        const h = 1e-6, num = (c.f(x + h) - c.f(x - h)) / (2 * h);
        expect(Math.abs(num - c.d(x))).toBeLessThan(1e-4 * Math.max(1, Math.abs(c.d(x))));
      }
      const last = c.pieces(c.a0).filter((p) => Number.isFinite(p.value)).pop()!;
      if (!["power"].includes(k)) close(last.value, c.d(c.a0), 1e-9);
    }
  });
  it("product rule pieces add up and chain rule multiplies", () => {
    const p = productPieces((x) => x, (x) => x, 1.5, 0.3);
    close(p.dA, p.gdf + p.fdg + p.corner, 1e-12); close(p.dA, 1.8 ** 2 - 1.5 ** 2, 1e-12);
    const s = chainStep("log", 1, 1e-6);
    close(s.rate, 1, 1e-12); close(s.dy / 1e-6, 1, 1e-5);
  });
  it("inverse and implicit tangents", () => {
    close(invert((x) => x ** 3 + x, 2, -3, 3), 1, 1e-10);
    const T = quadTangents(1, 1, 3);
    const hs = T.horizontal.map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]);
    expect(hs).toEqual(expect.arrayContaining([[1, -2], [-1, 2]]));
    const vs = T.vertical.map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]);
    expect(vs).toEqual(expect.arrayContaining([[2, -1], [-2, 1]]));
    const [x, y] = quadPoint(0, 1, 25, 0.7); close(x * x + y * y, 25, 1e-9);
  });
  it("table estimates and context rates", () => {
    const e = bracketEstimate((t) => t * t, 7, 5, 0, 30);
    expect([e.x1, e.x2]).toEqual([5, 10]); close(e.est, 15, 1e-12);
    expect(bracketEstimate((t) => t, 10, 5, 0, 30).x1).toBe(5);
    close(CTX_CASES.tank.d(3), -2, 1e-12); close(CTX_CASES.cost.d(200), 11, 1e-12); close(CTX_CASES.bacteria.d(5), 100 * Math.E, 1e-9);
  });
});

describe("m4 applications", () => {
  it("particle motion: distance vs displacement and status", () => {
    close(distanceTraveled("cubic", 3), 8, 1e-9);
    close(distanceTraveled("quadratic", 8), 32, 1e-9);
    expect(motionStatus(-3, -6)).toBe("speeding up"); expect(motionStatus(3, -6)).toBe("slowing down");
  });
  it("related rates match the lesson's worked examples", () => {
    close(rippleRate(5, 2), 20 * Math.PI, 1e-12);
    close(ladderRate(6, 1), -0.75, 1e-12);
    close(coneRate(3, 2), 8 / (9 * Math.PI), 1e-12);
    close(sphereRate(2, 100), 100 / (16 * Math.PI), 1e-12);
  });
  it("MVT and Candidates Test", () => {
    const m = mvtPoints("cubic", 0, 2); close(m.m, 1); expect(m.cs).toHaveLength(1); close(m.cs[0], 2 / Math.sqrt(3), 1e-8);
    const car = mvtPoints("car", 0, 2); close(car.m, 60); expect(car.cs.map((c) => Math.round(c * 1e6) / 1e6)).toEqual([0.5, 1.5]);
    const abs = mvtPoints("abs", -1, 1); expect(abs.differentiable).toBe(false); expect(abs.cs).toHaveLength(0);
    const c = candidates("cubic", -3, 5); close(c.max.y, 66); close(c.max.x, 5); close(c.min.y, -15, 1e-8); close(c.min.x, 2, 1e-8);
  });
  it("first and second derivative tests and inflections", () => {
    expect(classifyCritical("cubic").map((c) => [c.fdt, c.sdt])).toEqual([["relative max", "relative max"], ["relative min", "relative min"]]);
    expect(classifyCritical("fdt").map((c) => c.fdt)).toEqual(["relative min", "no extremum"]);
    expect(classifyCritical("x4")[0]).toMatchObject({ fdt: "relative min", sdt: "inconclusive (f″ = 0)" });
    expect(classifyCritical("x3")[0].fdt).toBe("no extremum");
    expect(inflections("quartic").map((x) => Math.round(x * 1e6) / 1e6)).toEqual([0, 2]);
    expect(inflections("x4")).toHaveLength(0);
  });
});

describe("m4 integrals", () => {
  it("antiderivative constants and integral properties", () => {
    close(antiC("poly", 1, 5), 3); close(antiC("cos", 0, 1), 1);
    close(defInt("abs", -2, 3), 6.5); close(defInt("abs", -2, 1) + defInt("abs", 1, 3), defInt("abs", -2, 3));
    close(defInt("line", 0, 4), 0); close(defInt("abs", 3, -2), -6.5);
  });
  it("average value", () => {
    const a = averageValue((x) => x * x, 0, 3); close(a.avg, 3, 1e-9); close(a.cs[0], Math.sqrt(3), 1e-8);
    close(averageValue((t) => 60 + 10 * Math.sin((Math.PI * t) / 12), 0, 24).avg, 60, 1e-8);
  });
  it("tank accumulation", () => {
    close(TANK_CASES.drain.A(10), 200); close(TANK_CASES.drain.A(15), 175); close(TANK_CASES.fill.A(3), 77);
    for (const id of ["drain", "fill", "wave"] as const) close(tankAmount(id, TANK_CASES[id].T * 0.7), TANK_CASES[id].A(TANK_CASES[id].T * 0.7), 1e-6);
    const e = tankExtremes("drain"); close(e.max.t, 10, 1e-8); close(e.max.A, 200, 1e-8);
  });
  it("rational decompositions add up and integrate correctly", () => {
    for (const [id, c] of Object.entries(RAT_CASES)) {
      for (let i = 0; i <= 10; i++) { const x = c.lo + 0.01 + ((c.hi - c.lo - 0.02) * i) / 10; close(c.pieces.reduce((s, p) => s + p.f(x), 0), c.f(x), 1e-10); }
      close(ratIntegral(id as keyof typeof RAT_CASES, c.a, c.b), simpson(c.f, c.a, c.b, 2000), 1e-8);
    }
    close(ratIntegral("partial2", 0, 1), Math.log(4 / 3), 1e-12);
    close(ratIntegral("arctan", 0, 3), Math.PI / 12, 1e-12);
  });
  it("integration by parts areas", () => {
    for (const [id, c] of Object.entries(PARTS_CASES)) {
      const b = c.b0, R = partsAreas(id as keyof typeof PARTS_CASES, b);
      close(R.I1, simpson((x) => c.u(x) * c.dv(x), c.a, b, 2000), 1e-9);
      close(R.I2, simpson((x) => c.v(x) * c.du(x), c.a, b, 2000), 1e-9);
      close(R.I1 + R.I2, R.uv, 1e-12);
    }
  });
  it("p-integrals", () => {
    close(pIntegral(2, 1e6), 1 - 1e-6); close(pLimit(2, "infinity"), 1); expect(pLimit(1, "infinity")).toBe(Infinity);
    close(pIntegralNear0(0.5, 1e-8), 2 - 2e-4, 1e-12); close(pLimit(0.5, "zero"), 2); close(pIntegral(1, Math.E), 1);
  });
});

describe("m4 geometry", () => {
  it("areas between curves", () => {
    close(stripArea(AREA_CASES.linequad.vertical!), 1 / 6, 1e-9); close(stripArea(AREA_CASES.linequad.horizontal!), 1 / 6, 1e-4); // √y has an infinite slope at 0, so Simpson converges slowly
    close(stripArea(AREA_CASES.parabolaline.vertical!), 4.5, 1e-9);
    close(stripArea(AREA_CASES.ystrips.horizontal!), 4.5, 1e-9); close(stripArea(AREA_CASES.ystrips.vertical!), 4.5, 1e-5);
    close(stripArea(AREA_CASES.cubic.vertical!), 0.5, 1e-9); close(stripArea(AREA_CASES.sincos.vertical!), 2 * Math.SQRT2, 1e-9);
    close(stripSum(AREA_CASES.parabolaline.vertical!, 400), 4.5, 1e-4);
  });
  it("volumes about other axes", () => {
    close(revolveVolume("disc", 2)!, (8 * Math.PI) / 3, 1e-4);
    close(revolveVolume("washer", -1)!, (7 * Math.PI) / 15, 1e-8);
    close(revolveVolume("washer", 2)!, (8 * Math.PI) / 15, 1e-8);
    close(revolveVolume("under", 0)!, 8 * Math.PI, 1e-8);
    expect(revolveVolume("washer", 0.5)).toBeNull();
    expect(washerRadii("washer", -1, 0.5)).toEqual({ R: 1.5, r: 1.25 });
  });
  it("arc length", () => {
    close(ARC_CASES.x32.L(3), 14 / 3); close(ARC_CASES.param.L(1), (2 / 3) * (2 * Math.SQRT2 - 1));
    for (const c of Object.values(ARC_CASES)) close(polygonLength(c.x, c.y, 0, c.T0, 20000), c.L(c.T0), 1e-5);
    for (const c of Object.values(ARC_CASES)) close(simpson(c.speed, 0, c.T0, 2000), c.L(c.T0), 1e-4);
  });
  it("polar areas", () => {
    for (const [id, c] of Object.entries(POLAR_CASES)) close(polarArea(id as keyof typeof POLAR_CASES, c.beta), c.exact, 1e-8);
  });
});

describe("m4 parametric, series and differential equations", () => {
  it("parametric derivatives", () => {
    const d = paramDerivs(PAR_CASES.cubic, 2); close(d.dydx, 9 / 4);
    const d1 = paramDerivs(PAR_CASES.cubic, 1); close(d1.d2, 1.5); close(d1.wrong, 3);
    close(paramDerivs(PAR_CASES.vector, 0).speed, 1);
    expect(roots(PAR_CASES.cubic.dy, -2, 2).map((t) => Math.round(t * 1e9) / 1e9)).toEqual([-1, 1]);
  });
  it("velocity chains approach the exact position", () => {
    const end = velocityChain("example", 3, 3000)[3000]; close(end[0], 5, 1e-9); close(end[1], 10, 1e-2);
    for (const c of Object.values(VEC_CASES)) { const e = velocityChain(Object.keys(VEC_CASES).find((k) => VEC_CASES[k as keyof typeof VEC_CASES] === c) as keyof typeof VEC_CASES, c.b0, 20000)[20000]; close(e[0], c.rx(c.b0), 5e-3); close(e[1], c.ry(c.b0), 5e-3); }
  });
  it("series facts", () => {
    close(ratioAt(SERIES_TESTS.ratio.series.twoFact.a, 10), 2 / 11, 1e-12);
    close(partialSums(SERIES_TESTS.absolute.series.altHarm.a, 1, 200000).pop()!, Math.LN2, 1e-5);
    close(partialSums(SERIES_TESTS.ratio.series.nThree.a, 1, 60).pop()!, 0.75, 1e-12);
    close(partialSums(SERIES_TESTS.ratio.series.twoFact.a, 1, 40).pop()!, Math.exp(2) - 1, 1e-12);
    close(SERIES_TESTS.integral.series.p2.integral!(1, 11), 1 - 1 / 11, 1e-12);
    const S = SERIES_TESTS.integral.series.p2, Sn = partialSums(S.a, 1, 10).pop()!;
    const R = S.sum! - Sn; expect(R).toBeGreaterThanOrEqual(S.tail!(11)); expect(R).toBeLessThanOrEqual(S.tail!(10));
    for (const c of Object.values(SERIES_TESTS.compare.series)) close(c.a(1e5) / c.bench!.b(1e5), c.bench!.L, 1e-4);
  });
  it("solution families solve their equations and wrong candidates do not", () => {
    for (const F of Object.values(FAMILIES)) {
      const C = F.solve(F.x0, F.y0), s = Math.sign(F.y0);
      close(F.y(F.x0, C, s), F.y0, 1e-12);
      const d = F.domain(C, F.x0), lo = Math.max(F.xr[0], d[0] + 0.05), hi = Math.min(F.xr[1], d[1] - 0.05);
      expect(residual(F, (x) => F.y(x, C, s), lo, hi)).toBeLessThan(1e-5);
      const wC = F.wrong.solve(F.x0, F.y0);
      expect(residual(F, (x) => F.wrong.y(x, wC), F.xr[0], F.xr[1])).toBeGreaterThan(1e-2);
    }
    close(FAMILIES.xy.y(2, FAMILIES.xy.solve(0, 3), 1), 3 * Math.exp(2), 1e-9);
    close(FAMILIES.twoxovery.y(1, FAMILIES.twoxovery.solve(0, -2), -1), -Math.sqrt(6), 1e-12);
    expect(FAMILIES.ysq.domain(FAMILIES.ysq.solve(0, 1), 0)).toEqual([-Infinity, 1]);
  });
  it("model solutions satisfy their differential equations", () => {
    const p = { k: 0.6, y0: 10, extra: 150 };
    for (const M of Object.values(MODELS)) for (const t of [1, 3, 7]) {
      const q = { ...p, k: Math.min(M.kRange[1], Math.max(M.kRange[0], p.k)), y0: Math.min(M.y0Range[1], Math.max(M.y0Range[0], p.y0)), extra: M.extraRange ? 20 + (M.label === "Logistic" ? 130 : 0) : 0 };
      const h = 1e-5, d = (M.sol(t + h, q) - M.sol(t - h, q)) / (2 * h);
      if (M.sol(t, q) > 1e-6) close(d, M.rate(M.sol(t, q), q), 1e-5 * Math.max(1, Math.abs(d)));
    }
    close(MODELS.logistic.rate(75, p), (0.6 * 150) / 4, 1e-12);
  });
});
