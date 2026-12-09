import { describe, expect, it } from "vitest";
import { BONDS, classifyBond, ionPair, morse, morseA } from "../src/components/sims/groups/c3-bonds";
import { coulombFactor, rowEnergy, slipThreshold } from "../src/components/sims/groups/c3-solids";
import { SUBSTANCES, boilT, iceMeltP, phaseAt, sublimP, vaporP } from "../src/components/sims/groups/c3-phase";
import { photon, region } from "../src/components/sims/groups/c3-spectro";
import { analyzeMechanism, buildProfile, controlRun, energyFraction, lawText, MECHS, predictRateLaw, rateFactorA, sameLaw } from "../src/components/sims/groups/c3-kinetics";
import { eqState, iceTable, ICE_RXNS, reversibleRun, transformK } from "../src/components/sims/groups/c3-equilibrium";
import { dissolveG, molarSolubility, precipitate, solubilityAtPH, solubilityPure } from "../src/components/sims/groups/c3-solubility";
import { fractionIonized, hhRatio } from "../src/components/sims/groups/c3-acids";
import { driverG, COUPLES, reactionEntropy, waterEntropy } from "../src/components/sims/groups/c3-thermo";

describe("c3 bonds", () => {
  it("classifies bonds by electronegativity difference", () => {
    expect(classifyBond("Cl", "Cl").type).toBe("nonpolar covalent");
    const hcl = classifyBond("H", "Cl");
    expect(hcl.d).toBeCloseTo(0.96, 2);
    expect(hcl.type).toBe("polar covalent");
    expect(classifyBond("Na", "Cl").d).toBeCloseTo(2.23, 2);
    expect(classifyBond("Na", "Cl").type).toBe("ionic");
    expect(classifyBond("Cu", "Zn").type).toBe("metallic");
  });
  it("puts the Morse minimum at the bond length with depth D", () => {
    const b = BONDS.H2;
    const a = morseA(b.D, b.k);
    expect(a).toBeCloseTo(0.0199, 3); // 1/pm, from √(575 / (2 × 7.24e-19 J))
    expect(morse(b.re, b.D, b.re, a)).toBeCloseTo(-436, 6);
    expect(morse(1e4, b.D, b.re, a)).toBeCloseTo(0, 3);
    expect(morse(b.re - 20, b.D, b.re, a)).toBeGreaterThan(-436);
  });
  it("gives an ion-pair minimum of (8/9)·1389q₁q₂/r₀", () => {
    const r0 = 283; // NaCl, pm
    expect(ionPair(r0, -1, r0)).toBeCloseTo((-138935 / 283) * (8 / 9), 3);
    const h = 0.01;
    expect((ionPair(r0 + h, -1, r0) - ionPair(r0 - h, -1, r0)) / (2 * h)).toBeCloseTo(0, 4);
  });
});

describe("c3 solids", () => {
  it("ranks lattices by q₁q₂/r", () => {
    expect(coulombFactor("NaCl")).toBe(1);
    expect(coulombFactor("MgO")).toBeCloseTo((4 / 212) / (1 / 283), 6);
    expect(coulombFactor("MgO")).toBeGreaterThan(coulombFactor("NaF"));
    expect(coulombFactor("NaF")).toBeGreaterThan(coulombFactor("NaCl"));
  });
  it("makes shifted ionic layers repulsive", () => {
    expect(rowEnergy(0)).toBeLessThan(0);
    expect(rowEnergy(1)).toBeCloseTo(-rowEnergy(0), 4);
    expect(rowEnergy(0.5)).toBeCloseTo(0, 4);
  });
  it("raises the slip threshold with alloying", () => {
    expect(slipThreshold("pure", 0.2)).toBe(1);
    expect(slipThreshold("interstitial", 0.15)).toBeGreaterThan(slipThreshold("substitutional", 0.15));
  });
});

describe("c3 phase diagram", () => {
  const w = SUBSTANCES.water, c = SUBSTANCES.co2;
  it("passes the vapor curve through its fitted points", () => {
    expect(vaporP(w, 373.15)).toBeCloseTo(1, 6);
    expect(vaporP(w, 647.1)).toBeCloseTo(217.7, 3);
    expect(vaporP(c, 216.58)).toBeCloseTo(5.11, 6);
    expect(boilT(w, 1)).toBeCloseTo(373.15, 2);
  });
  it("boils water near 71 °C on Everest and sublimes CO₂ at 1 atm", () => {
    expect(boilT(w, 0.33) - 273.15).toBeGreaterThan(68);
    expect(boilT(w, 0.33) - 273.15).toBeLessThan(74);
    expect(sublimP(c, 194.65)).toBeCloseTo(1, 4);
    expect(phaseAt(c, 190, 1)).toBe("solid");
    expect(phaseAt(c, 200, 1)).toBe("gas");
  });
  it("uses the IAPWS melting curve: ice at −10 °C melts near 1100 atm", () => {
    expect(iceMeltP(273.16)).toBeCloseTo(0.006037, 5);
    expect(iceMeltP(263.15)).toBeCloseTo(1098, -1);
    expect(phaseAt(w, 263.15, 1)).toBe("solid");
    expect(phaseAt(w, 263.15, 1300)).toBe("liquid");
    expect(w.melt(1)).toBeCloseTo(273.15, 2);
  });
  it("classifies everyday points", () => {
    expect(phaseAt(w, 298, 1)).toBe("liquid");
    expect(phaseAt(w, 400, 1)).toBe("gas");
    expect(phaseAt(w, 680, 300)).toBe("supercritical fluid");
    expect(phaseAt(c, 230, 10)).toBe("liquid");
  });
});

describe("c3 spectroscopy", () => {
  it("computes photon energy for 254 nm", () => {
    const p = photon(254e-9);
    expect(p.J).toBeCloseTo(7.82e-19, 21);
    expect(p.kJmol).toBeCloseTo(471, 0);
    expect(region(254e-9)).toBe("ultraviolet");
    expect(region(10e-6)).toBe("infrared");
    expect(region(0.12)).toBe("microwave");
    expect(region(500e-9)).toBe("visible");
  });
});

describe("c3 kinetics", () => {
  it("gives the e^(−Ea/RT) fractions in the lesson", () => {
    expect(energyFraction(50, 298)).toBeCloseTo(1.7e-9, 10);
    expect(energyFraction(50, 308) / energyFraction(50, 298)).toBeCloseTo(1.93, 1);
    expect(rateFactorA("di", 2)).toBe(4);
    expect(rateFactorA("bi", 2)).toBe(2);
  });
  it("picks the step with the largest barrier from its own valley", () => {
    const p = buildProfile([0, 20, -50], [40, 70]);
    expect(p.rds).toBe(1);
    expect(p.peaks).toEqual([40, 90]);
    const raised = buildProfile([0, 100], [20]);
    expect(raised.barriers[0]).toBe(105); // peak must sit above the products
  });
  it("analyzes mechanisms and predicts rate laws", () => {
    const a = analyzeMechanism(MECHS.no2co.steps);
    expect(a.intermediates).toEqual(["NO₃"]);
    expect(sameLaw(predictRateLaw(MECHS.no2co.steps, 0).law, { "NO₂": 2 })).toBe(true);
    const pre = predictRateLaw(MECHS.no_o2.steps, 1);
    expect(sameLaw(pre.law, { NO: 2, "O₂": 1 })).toBe(true);
    expect(lawText(pre.consts.join(""), pre.law)).toBe("rate = k2K1[O₂][NO]²");
    const oz = analyzeMechanism(MECHS.ozone.steps);
    expect(oz.catalysts).toEqual(["Cl"]);
    expect(oz.intermediates).toEqual(["ClO"]);
    expect(sameLaw(predictRateLaw(MECHS.no2co.steps, 1).law, { "NO₂": 2 })).toBe(false);
  });
  it("forms the kinetic product first and the thermodynamic product later", () => {
    const run = controlRun(300, 60, 90, -10, -30);
    const at = (lt: number) => run.out.reduce((best, p) => (Math.abs(Math.log10(p.t) - lt) < Math.abs(Math.log10(best.t) - lt) ? p : best));
    expect(at(0).B).toBeGreaterThan(0.9);
    const late = at(10);
    expect(late.C).toBeGreaterThan(0.99);
    expect(late.C / late.B).toBeCloseTo(run.eqCB, -2);
    expect(run.eqCB).toBeCloseTo(Math.exp(20000 / (8.314 * 300)), 0);
    const cold = controlRun(220, 60, 90, -10, -30);
    const coldAt = cold.out.find((p) => p.t >= 1e7)!;
    expect(coldAt.C).toBeLessThan(0.01);
    expect(coldAt.B).toBeGreaterThan(0.95);
  });
});

describe("c3 equilibrium", () => {
  it("solves equilibrium for A ⇌ B and N₂O₄ ⇌ 2NO₂", () => {
    expect(eqState("AB", 4).p).toBeCloseTo(0.8, 10);
    const n = eqState("N2O4", 4.6e-3);
    expect((n.p * n.p) / n.r).toBeCloseTo(4.6e-3, 10);
    expect(n.r + n.p / 2).toBeCloseTo(0.1, 10);
  });
  it("reaches the same equilibrium from either side", () => {
    const f = reversibleRun("N2O4", 4.6e-3, 1, "reactants", 10);
    const b = reversibleRun("N2O4", 4.6e-3, 1, "products", 10);
    const eq = eqState("N2O4", 4.6e-3);
    expect(f[f.length - 1].p).toBeCloseTo(eq.p, 3);
    expect(b[b.length - 1].p).toBeCloseTo(eq.p, 3);
    expect(f[0].fwd).toBeGreaterThan(f[0].rev);
    expect(b[0].rev).toBeGreaterThan(b[0].fwd);
    const last = f[f.length - 1];
    expect(last.fwd).toBeCloseTo(last.rev, 4);
  });
  it("fills an ICE table: HI example gives K ≈ 50", () => {
    const t = iceTable(ICE_RXNS.HI, [1, 1], 1.56, 500);
    expect(t.x).toBeCloseTo(0.78, 10);
    expect(t.Kc).toBeCloseTo(1.56 ** 2 / 0.22 ** 2, 6);
    expect(t.Kp).toBeCloseTo(t.Kc, 10);
    const s = iceTable(ICE_RXNS.SO3, [1, 0.6], 0.8, 1000);
    expect(s.dn).toBe(-1);
    expect(s.Kp).toBeCloseTo(s.Kc / (0.08206 * 1000), 8);
  });
  it("manipulates K", () => {
    expect(transformK(4, false, 1) * transformK(0.5, false, 1)).toBeCloseTo(2);
    expect(transformK(4, false, 2)).toBeCloseTo(16);
    expect(transformK(4, true, 1)).toBeCloseTo(0.25);
    expect(transformK(4, false, 0.5)).toBeCloseTo(2);
  });
});

describe("c3 solubility", () => {
  it("converts Ksp to molar solubility", () => {
    expect(molarSolubility(1.8e-10, 1, 1)).toBeCloseTo(1.342e-5, 8);
    expect(molarSolubility(3.9e-11, 1, 2)).toBeCloseTo(Math.cbrt(3.9e-11 / 4), 9);
    expect(molarSolubility(1.1e-12, 2, 1)).toBeCloseTo(Math.cbrt(1.1e-12 / 4), 9);
  });
  it("shows the common-ion effect", () => {
    expect(molarSolubility(1.8e-10, 1, 1, 0, 0.1)).toBeCloseTo(1.8e-9, 12);
    expect(molarSolubility(3.9e-11, 1, 2, 0, 0.1)).toBeCloseTo(3.9e-9, 11);
  });
  it("predicts precipitation from Q vs Ksp", () => {
    expect(precipitate(1.8e-10, 1, 1, 1e-6, 1e-6).p).toBe(0);
    const p = precipitate(1.8e-10, 1, 1, 1e-4, 1e-4);
    expect(p.Q).toBeCloseTo(1e-8, 15);
    expect((1e-4 - p.p) ** 2).toBeCloseTo(1.8e-10, 14);
  });
  it("raises solubility of basic-anion salts in acid", () => {
    expect(solubilityAtPH("MgOH2", 10)).toBeCloseTo(5.6e-4, 8);
    expect(solubilityPure("MgOH2")).toBeCloseTo(1.12e-4, 6);
    expect(solubilityAtPH("MgOH2", 9) / solubilityAtPH("MgOH2", 10)).toBeCloseTo(100, 6);
    expect(solubilityAtPH("AgCl", 1)).toBeCloseTo(solubilityAtPH("AgCl", 13), 12);
    expect(solubilityAtPH("CaF2", 2)).toBeGreaterThan(solubilityAtPH("CaF2", 7));
    expect(solubilityAtPH("CaCO3", 5)).toBeGreaterThan(solubilityAtPH("CaCO3", 9));
    expect(solubilityAtPH("FeOH3", 0)).toBe(10); // capped, finite
  });
  it("computes ΔG of dissolving NH₄NO₃", () => {
    expect(dissolveG(25.7, 108.7, 298)).toBeCloseTo(-6.69, 2);
  });
});

describe("c3 acids", () => {
  it("computes percent ionized and HH ratios", () => {
    const f = fractionIonized(4.74, 0.1);
    const Ka = 10 ** -4.74, x = f * 0.1;
    expect((x * x) / (0.1 - x)).toBeCloseTo(Ka, 12);
    expect(fractionIonized(-9, 0.1)).toBeCloseTo(1, 6);
    expect(fractionIonized(50, 0.1)).toBeGreaterThan(0);
    expect(hhRatio(5.74, 4.74).fracA).toBeCloseTo(10 / 11, 10);
    expect(hhRatio(5.0, 4.74).R).toBeCloseTo(1.82, 2);
    expect(hhRatio(5.0, 4.74).R * 0.1 * 82.03).toBeCloseTo(14.9, 1);
  });
});

describe("c3 thermodynamics", () => {
  it("adds tabulated entropies", () => {
    expect(reactionEntropy("nh3").dS).toBeCloseTo(-198.7, 6);
    expect(reactionEntropy("caco3").dS).toBeCloseTo(159.0, 6);
    expect(reactionEntropy("nh3").dnGas).toBe(-2);
    expect(reactionEntropy("propane").dS).toBeGreaterThan(0);
  });
  it("starts entropy at zero and jumps at phase changes", () => {
    expect(waterEntropy(0).S).toBe(0);
    expect(waterEntropy(273.16).S - waterEntropy(273.14).S).toBeCloseTo(22.0, 0);
    expect(waterEntropy(373.16).S - waterEntropy(373.14).S).toBeCloseTo(109.0, 0);
    expect(waterEntropy(298.15).S).toBeGreaterThan(60);
    expect(waterEntropy(298.15).S).toBeLessThan(72);
  });
  it("adds coupled free energies and gives 1.23 V for water", () => {
    expect(COUPLES.copper.dGup + driverG(COUPLES.copper, 1)).toBeCloseTo(-213.9, 6);
    expect(COUPLES.glutamine.dGup + driverG(COUPLES.glutamine, 1)).toBeCloseTo(-16.3, 6);
    expect(COUPLES.electrolysis.dGup + driverG(COUPLES.electrolysis, 1.229)).toBeCloseTo(0, 0);
  });
});
