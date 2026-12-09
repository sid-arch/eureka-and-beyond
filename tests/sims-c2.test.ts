import { describe, expect, it } from "vitest";
import { classifySolution, colligative, dilute, ionConcentrations, mixResult, molarityFromMass, rf, solubilityAt } from "../src/components/sims/groups/c2-solutions";
import { bondEstimate, calorimeterDeltaT, combineSteps, finalTemperature, FORMATION, formationDH, H2O_GAS, HESS, heatFromMass, heatingSegments, heatingState, rxnVector, sameReaction } from "../src/components/sims/groups/c2-thermo";
import { fractionIonized, indicatorColor, INDICATORS, strongPH } from "../src/components/sims/groups/c2-acids";
import { electronsGained, electronsLost, faraday, OX_COMPOUNDS, oxSum, REDOX, solveUnknown, timeForMass } from "../src/components/sims/groups/c2-redox";
import { coef, sci } from "../src/components/sims/groups/c2-common";

describe("c2 solutions", () => {
  it("reads solubility curves and classifies solutions", () => {
    expect(solubilityAt("KNO3", 40)).toBeCloseTo(63.9);
    expect(solubilityAt("KNO3", 45)).toBeCloseTo((63.9 + 85.5) / 2);
    expect(solubilityAt("CO2", 20, 2)).toBeCloseTo(0.338);
    expect(classifySolution(50, 63.9, false).status).toBe("Unsaturated");
    const sat = classifySolution(50, 31.6, false);
    expect(sat.status).toBe("Saturated");
    expect(sat.solid).toBeCloseTo(18.4);
    expect(classifySolution(50, 31.6, true).status).toBe("Supersaturated");
  });
  it("gives ion concentrations from formula ratios", () => {
    expect(ionConcentrations("CaCl2", 0.1).anion).toBeCloseTo(0.2);
    const al = ionConcentrations("Al2SO43", 0.1);
    expect(al.cation).toBeCloseTo(0.2);
    expect(al.anion).toBeCloseTo(0.3);
    expect(al.total).toBeCloseTo(0.5);
    expect(ionConcentrations("sugar", 0.1).i).toBe(1);
  });
  it("computes molarity and dilution", () => {
    expect(molarityFromMass(5.85, 58.44, 250)).toBeCloseTo(0.4004, 3);
    expect(dilute(2.0, 50, 200)).toBeCloseTo(0.5);
    expect(dilute(2.0, 50, 0)).toBeNaN();
  });
  it("finds precipitate mass and the limiting ion", () => {
    const ag = mixResult("agcl", 0.1, 50, 0.2, 50);
    expect(ag.product).toBeCloseTo(0.005);
    expect(ag.mass).toBeCloseTo(0.7166, 3);
    expect(ag.limiting).toBe("Ag⁺");
    const pb = mixResult("pbi2", 0.1, 50, 0.1, 50);
    expect(pb.product).toBeCloseTo(0.0025);
    expect(pb.limiting).toBe("I⁻");
    expect(pb.leftA).toBeCloseTo(0.0025);
    expect(mixResult("none", 0.1, 50, 0.1, 50).product).toBe(0);
  });
  it("gives Rf between 0 and 1 and reverses order with the phases", () => {
    const paper = [0.2, 0.5, 0.85].map((p) => rf(p, 0, 1));
    expect(paper[0]).toBeGreaterThan(paper[1]);
    expect(paper[1]).toBeGreaterThan(paper[2]);
    expect(paper[1]).toBeCloseTo(0.5);
    const rev = [0.2, 0.5, 0.85].map((p) => rf(p, 0.9, 0));
    expect(rev[2]).toBeGreaterThan(rev[0]);
    for (const v of [...paper, ...rev]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(1); }
  });
  it("computes colligative properties", () => {
    const c = colligative(58.44, 58.44, 0.5, 2);
    expect(c.molality).toBeCloseTo(2);
    expect(c.dTf).toBeCloseTo(7.44);
    expect(c.Tb).toBeCloseTo(102.048);
    expect(colligative(0, 58.44, 0.5, 2).dTf).toBe(0);
    expect(colligative(1, 58.44, 0.15 * 0 + 1, 2, 310).osm).toBeCloseTo(2 * (1 / 58.44) * 0.082057 * 310);
  });
});

describe("c2 thermochemistry", () => {
  it("finds the thermal equilibrium temperature (lesson example 27.7 °C)", () => {
    expect(finalTemperature(50, 0.897, 100, 100, 4.184, 20)).toBeCloseTo(27.7, 1);
    const Tf = finalTemperature(80, 0.385, 120, 200, 4.184, 15);
    expect(80 * 0.385 * (Tf - 120) + 200 * 4.184 * (Tf - 15)).toBeCloseTo(0, 6);
  });
  it("gives coffee-cup temperature changes", () => {
    expect(calorimeterDeltaT(0.05, -55.8, 100)).toBeCloseTo(6.668, 2);
    expect(calorimeterDeltaT(0.1, 25.7, 108)).toBeLessThan(0);
  });
  it("adds heating-curve segments (18 g, −10 → 110 °C ≈ 55 kJ)", () => {
    const s = heatingSegments(18, -10, 110);
    expect(s.map((x) => x.kind)).toEqual(["warm", "melt", "warm", "boil", "warm"]);
    const total = s.reduce((a, x) => a + x.q, 0);
    expect(total).toBeCloseTo(0.3762 + (18 / 18.02) * (6.01 + 40.7) + 7.5312 + 0.3618, 3);
    expect(total).toBeCloseTo(54.93, 1);
    expect(heatingState(s, 3).T).toBe(0);
    expect(heatingState(s, 30).T).toBe(100);
    expect(heatingSegments(10, 20, 80)).toHaveLength(1);
  });
  it("combines Hess's law steps", () => {
    const co = HESS.co;
    const r = combineSteps(co.steps, [1, -1]);
    expect(r.dH).toBeCloseTo(-110.5);
    expect(sameReaction(r.v, rxnVector(co.target, 1))).toBe(true);
    expect(sameReaction(combineSteps(co.steps, [1, 1]).v, rxnVector(co.target, 1))).toBe(false);
    const so3 = combineSteps(HESS.so3.steps, [1, -0.5]);
    expect(so3.dH).toBeCloseTo(-395.7);
    expect(sameReaction(so3.v, rxnVector(HESS.so3.target, 1))).toBe(true);
    const c2h2 = combineSteps(HESS.c2h2.steps, [-1, 2, 1]);
    expect(c2h2.dH).toBeCloseTo(226.8, 1);
    expect(sameReaction(c2h2.v, rxnVector(HESS.c2h2.target, 1))).toBe(true);
    const no2 = combineSteps(HESS.no2.steps, [1, 1]);
    expect(no2.dH).toBeCloseTo(66.4);
    expect(sameReaction(no2.v, rxnVector(HESS.no2.target, 1))).toBe(true);
  });
  it("computes ΔH° from formation enthalpies", () => {
    const f = FORMATION.ch4;
    expect(formationDH(f.r, f.p).dH).toBeCloseTo(-890.3);
    expect(formationDH(FORMATION.ethanol.r, FORMATION.ethanol.p).dH).toBeCloseTo(-1366.7);
    const gas = FORMATION.ethanol.p.map((x) => (x.f === "H₂O" ? { ...x, dHf: H2O_GAS } : x));
    expect(formationDH(FORMATION.ethanol.r, gas).dH).toBeCloseTo(-1234.7);
    expect(formationDH(FORMATION.caco3.r, FORMATION.caco3.p).dH).toBeCloseTo(178.3);
    expect(formationDH(FORMATION.nh3.r, FORMATION.nh3.p, 2).dH).toBeCloseTo(-184.4);
  });
  it("estimates ΔH from bond enthalpies (CH₄ combustion −802 kJ)", () => {
    const e = bondEstimate([["C–H", 4], ["O=O", 2]], [["C=O", 2], ["O–H", 4]]);
    expect(e.broken).toBe(2648);
    expect(e.formed).toBe(3450);
    expect(e.dH).toBe(-802);
    expect(bondEstimate([["H–H", 1], ["Cl–Cl", 1]], [["H–Cl", 2]]).dH).toBe(-183);
  });
  it("converts grams to heat with the coefficients", () => {
    const h = heatFromMass(10, 2.016, 2, -571.6);
    expect(h.n).toBeCloseTo(4.960, 3);
    expect(h.q).toBeCloseTo(-1417.7, 0);
    expect(heatFromMass(0, 2.016, 2, -571.6).q).toBeCloseTo(0);
  });
});

describe("c2 acids and bases", () => {
  it("gives strong acid and base pH, including very dilute acid", () => {
    expect(strongPH(0.02, 1, false).pH).toBeCloseTo(1.699, 2);
    expect(strongPH(0.005, 2, true).pH).toBeCloseTo(12.0, 2);
    expect(strongPH(1e-8, 1, false).pH).toBeCloseTo(6.98, 2);
    const w50 = strongPH(1e-12, 1, false, 5.5e-14);
    expect(w50.pH).toBeCloseTo(6.63, 2);
    expect(strongPH(1, 1, false).pH).toBeCloseTo(0, 6);
  });
  it("finds the fraction ionized for weak acids", () => {
    expect(fractionIonized(0.1, 1.8e-5)).toBeCloseTo(0.01333, 4);
    expect(fractionIonized(0.1, null)).toBe(1);
    expect(fractionIonized(0.001, 1.8e-5)).toBeGreaterThan(fractionIonized(0.1, 1.8e-5));
  });
  it("switches indicator colour across its range", () => {
    const pp = INDICATORS[3];
    expect(indicatorColor(pp, 7)).toBe(pp.acid);
    expect(indicatorColor(pp, 12)).toBe(pp.base);
  });
});

describe("c2 redox", () => {
  it("applies Faraday's law (2.00 A, 30 min → 1.19 g Cu)", () => {
    const f = faraday(2, 1800, 2, 63.55);
    expect(f.q).toBe(3600);
    expect(f.ne).toBeCloseTo(0.03731, 4);
    expect(f.mass).toBeCloseTo(1.186, 2);
    expect(timeForMass(1000, 100000, 3, 26.98)).toBeCloseTo(107.3, 0);
    expect(faraday(2, 0, 2, 63.55).mass).toBe(0);
  });
  it("assigns oxidation numbers that sum to the charge", () => {
    expect(solveUnknown(OX_COMPOUNDS.H2SO4)).toBe(6);
    expect(solveUnknown(OX_COMPOUNDS.KMnO4)).toBe(7);
    expect(solveUnknown(OX_COMPOUNDS.Cr2O7)).toBe(6);
    expect(solveUnknown(OX_COMPOUNDS.NH4)).toBe(-3);
    expect(solveUnknown(OX_COMPOUNDS.OF2)).toBe(2);
    for (const c of Object.values(OX_COMPOUNDS)) {
      expect(oxSum(c)).toBe(c.charge);
      expect(solveUnknown(c)).toBe(c.atoms[c.unknown].ox);
    }
  });
  it("balances electrons lost and gained in every reaction", () => {
    for (const r of Object.values(REDOX)) {
      expect(electronsLost(r.oxidized)).toBeGreaterThan(0);
      expect(electronsLost(r.oxidized)).toBe(electronsGained(r.reduced));
    }
    expect(electronsLost(REDOX.mno4.oxidized)).toBe(5);
    expect(electronsLost(REDOX.cuno3.oxidized)).toBe(6);
  });
});

describe("c2 formatting helpers", () => {
  it("formats scientific notation and coefficients", () => {
    expect(sci(3.2e-5)).toBe("3.2 × 10⁻⁵");
    expect(sci(9.99e-3)).toBe("1.0 × 10⁻²");
    expect(coef(1)).toBe("");
    expect(coef(0.5)).toBe("½");
    expect(coef(1.5)).toBe("3/2");
    expect(coef(2)).toBe("2");
  });
});
