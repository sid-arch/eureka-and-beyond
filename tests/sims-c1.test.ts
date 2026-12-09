import { describe, expect, it } from "vitest";
import { ANIONS, CATIONS, findIon, ionicFormula, ionicName, molarMass, parseFormula, sci } from "../src/components/sims/groups/c1-chemdata";
import { PROCESSES, SAMPLES, classifyScene, countAtoms, doubleReplacement, isPhysical, mapAtoms, massOf, replaces, singleReplacement, soluble } from "../src/components/sims/groups/c1-particles";
import { combine, countSigFigs, decimalPlaces, judgeReading, scaleReading, toSigFigs } from "../src/components/sims/groups/c1-measure";
import { alphaForce, alphaPath, closestFm, describeAtom, mostCommonA, shells } from "../src/components/sims/groups/c1-atoms";
import { ISO_DATA, averageMass, diatomicPeaks, ionRadius, lighterFraction, setAbundance } from "../src/components/sims/groups/c1-isotopes";
import { ACID_ANIONS, acidFormula, acidName, molecularName } from "../src/components/sims/groups/c1-naming";
import { MIXTURES, empirical, mixturePercent, molecularFromEmpirical, moleConvert, percentComposition, solveFraction } from "../src/components/sims/groups/c1-moles";

const cat = (id: string) => findIon(CATIONS, id);
const an = (id: string) => findIon(ANIONS, id);

describe("c1 chemistry data", () => {
  it("parses formulas with parentheses and computes molar masses", () => {
    expect(parseFormula("Ca3(PO4)2")).toEqual({ Ca: 3, P: 2, O: 8 });
    expect(molarMass("H2O")).toBeCloseTo(18.016, 3); // 2(1.008) + 16.00
    expect(molarMass("NaCl")).toBeCloseTo(58.44, 2);
    expect(molarMass("C6H12O6")).toBeCloseTo(180.156, 2);
    expect(molarMass("CaCO3")).toBeCloseTo(100.09, 2);
  });
  it("formats scientific notation", () => {
    expect(sci(1.2044e24, 4)).toBe("1.204 × 10²⁴");
    expect(sci(2, 4)).toBe("2.000");
  });
});

describe("c1 particle sims", () => {
  it("conserves atoms and mass in every process and maps every atom", () => {
    for (const p of PROCESSES) {
      expect(mapAtoms(p.before, p.after)).not.toBeNull();
      expect(massOf(p.before)).toBeCloseTo(massOf(p.after), 9);
    }
  });
  it("calls melting, boiling and dissolving physical; burning and electrolysis chemical", () => {
    const phys = Object.fromEntries(PROCESSES.map((p) => [p.id, isPhysical(p)]));
    expect(phys).toEqual({ melt: true, boil: true, dissolve: true, burn: false, electrolysis: false });
    const burn = PROCESSES.find((p) => p.id === "burn")!;
    expect(countAtoms(burn.before)).toEqual({ C: 3, H: 12, O: 12 });
  });
  it("classifies pure-substance samples from their particles, and each mixture has a separation method", () => {
    for (const s of SAMPLES) {
      if (s.kind === "element" || s.kind === "compound") { expect(classifyScene(s.scene(), false)).toBe(s.kind); expect(Object.keys(s.separate)).toHaveLength(0); }
      else expect(Object.values(s.separate).some((t) => t && !t.startsWith("Does not"))).toBe(true);
    }
  });
  it("uses the activity series for single replacement and balances the equations", () => {
    expect(replaces("Zn", "Cu")).toBe(true);
    expect(replaces("Cu", "Zn")).toBe(false);
    expect(replaces("Cu", "H")).toBe(false);
    const zn = singleReplacement({ el: "Zn", charge: 2, name: "zinc" }, { id: "CuSO4", el: "Cu", cat: "Cu2", an: "SO4", label: "" })!;
    expect(zn.equation).toBe("Zn(s) + CuSO₄(aq) → ZnSO₄(aq) + Cu(s)");
    const al = singleReplacement({ el: "Al", charge: 3, name: "aluminum" }, { id: "CuSO4", el: "Cu", cat: "Cu2", an: "SO4", label: "" })!;
    expect(al.coeffs).toEqual([2, 3, 1, 3]); // 2Al + 3CuSO4 → Al2(SO4)3 + 3Cu
    const mg = singleReplacement({ el: "Mg", charge: 2, name: "magnesium" }, { id: "HCl", el: "H", cat: "H", an: "Cl", label: "" })!;
    expect(mg.equation).toBe("Mg(s) + 2 HCl(aq) → MgCl₂(aq) + H₂(g)");
    const cu = singleReplacement({ el: "Cu", charge: 2, name: "copper" }, { id: "AgNO3", el: "Ag", cat: "Ag", an: "NO3", label: "" })!;
    expect(cu.coeffs).toEqual([1, 2, 1, 2]);
    expect(singleReplacement({ el: "Cu", charge: 2, name: "copper" }, { id: "ZnSO4", el: "Zn", cat: "Zn", an: "SO4", label: "" })).toBeNull();
  });
  it("predicts precipitates with the solubility rules and balances double replacements", () => {
    expect(soluble("Ag", "Cl")).toBe(false);
    expect(soluble("Na", "NO3")).toBe(true);
    expect(soluble("Ba", "SO4")).toBe(false);
    const r1 = doubleReplacement({ id: "AgNO3", cat: "Ag", an: "NO3" }, { id: "NaCl", cat: "Na", an: "Cl" });
    expect(r1.reaction).toBe(true);
    expect(r1.equation).toBe("AgNO₃(aq) + NaCl(aq) → AgCl(s) + NaNO₃(aq)");
    const r2 = doubleReplacement({ id: "Pb(NO3)2", cat: "Pb2", an: "NO3" }, { id: "KI", cat: "K", an: "I" });
    expect(r2.coeffs).toEqual([1, 2, 1, 2]);
    expect(r2.equation).toContain("PbI₂(s)");
    const r3 = doubleReplacement({ id: "CuSO4", cat: "Cu2", an: "SO4" }, { id: "NaOH", cat: "Na", an: "OH" });
    expect(r3.equation).toBe("CuSO₄(aq) + 2 NaOH(aq) → Cu(OH)₂(s) + Na₂SO₄(aq)");
    expect(doubleReplacement({ id: "NaCl", cat: "Na", an: "Cl" }, { id: "KNO3", cat: "K", an: "NO3" }).reaction).toBe(false);
  });
});

describe("c1 measurement", () => {
  it("counts significant figures by the lesson's rules", () => {
    expect(countSigFigs("0.00450")).toBe(3);
    expect(countSigFigs("1200")).toBe(2);
    expect(countSigFigs("1200.")).toBe(4);
    expect(countSigFigs("1.20e3")).toBe(3);
    expect(countSigFigs("100.050")).toBe(6);
    expect(decimalPlaces("12.30")).toBe(2);
  });
  it("rounds calculations: fewest sig figs for × ÷, fewest decimals for + −", () => {
    expect(combine("50.0", "13.6", "divide").rounded).toBe("3.68"); // mercury example
    expect(combine("12.11", "18.0", "add").rounded).toBe("30.1");
    expect(combine("2.5", "3.42", "multiply").rounded).toBe("8.6");
    expect(toSigFigs(28.6, 1)).toBe("3 × 10¹");
  });
  it("reads a scale to one estimated digit past the marks", () => {
    expect(scaleReading(4.372, 1)).toMatchObject({ text: "4.4", sig: 2 });
    expect(scaleReading(4.372, 0.1)).toMatchObject({ text: "4.37", sig: 3 });
    expect(judgeReading("4.37", 4.372, 0.1).ok).toBe(true);
    expect(judgeReading("4.4", 4.372, 0.1).ok).toBe(false);
    expect(judgeReading("4.372", 4.372, 0.1).ok).toBe(false);
  });
});

describe("c1 atoms", () => {
  it("counts particles in atoms and ions", () => {
    const cl = describeAtom(17, 20, 17);
    expect(cl).toMatchObject({ sym: "Cl", A: 37, charge: 0, stable: true });
    const mg = describeAtom(12, 12, 10);
    expect(mg.charge).toBe(2);
    expect(mg.ion).toBe("Mg²⁺");
    expect(describeAtom(6, 8, 6).stable).toBe(false); // carbon-14
    expect(shells(11)).toEqual([2, 8, 1]);
    expect(shells(20)).toEqual([2, 8, 8, 2]);
    expect(mostCommonA(18)).toBe(40);
  });
  it("Rutherford scattering: head-on alphas bounce back from a nucleus, never from a plum pudding", () => {
    expect(closestFm(5)).toBeCloseTo(45.5, 1);
    const head = alphaPath(22, "nuclear", 3, [{ x: 240, y: 22 }]);
    expect(head.angle).toBeGreaterThan(170);
    const plum = alphaPath(22, "plum", 3, [{ x: 240, y: 22 }]);
    expect(plum.angle).toBeLessThan(5);
    const miss = alphaPath(80, "nuclear", 3, [{ x: 240, y: 22 }]);
    expect(miss.angle).toBeLessThan(1e-9);
    expect(alphaForce(30, "nuclear", 1)).toBe(0);
    expect(alphaForce(26 - 1e-9, "nuclear", 1)).toBeCloseTo(0, 6); // screened at the atom's edge
  });
});

describe("c1 isotopes", () => {
  it("weighted averages match the periodic table", () => {
    for (const d of ISO_DATA) expect(Math.abs(averageMass(d.iso) - d.table)).toBeLessThan(0.01);
    expect(averageMass([{ mass: 34.969, pct: 75.78 }, { mass: 36.966, pct: 24.22 }])).toBeCloseTo(35.45, 2);
    expect(lighterFraction(10.81, 10.013, 11.009)).toBeCloseTo(0.2, 2);
  });
  it("keeps abundances summing to 100% and gives 1:2:1 bromine peaks", () => {
    const p = setAbundance([78.99, 10, 11.01], 0, 50);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 9);
    expect(p[1] / p[2]).toBeCloseTo(10 / 11.01, 9);
    const br = diatomicPeaks([{ A: 79, mass: 79, pct: 50 }, { A: 81, mass: 81, pct: 50 }]);
    expect(br.map((x) => x.A)).toEqual([158, 160, 162]);
    expect(br.map((x) => x.pct)).toEqual([25, 50, 25]);
  });
  it("mass spectrometer radius r = sqrt(2mV/q)/B", () => {
    // 24 u, 2000 V, 0.3 T: v = sqrt(2qV/m), r = mv/(qB)
    const m = 23.985 * 1.66054e-27, q = 1.602177e-19, v = Math.sqrt((2 * q * 2000) / m);
    expect(ionRadius(23.985, 2000, 0.3)).toBeCloseTo((m * v) / (q * 0.3), 9);
    expect(ionRadius(23.985, 2000, 0.3)).toBeGreaterThan(0.1);
    expect(ionRadius(25.983, 2000, 0.3)).toBeGreaterThan(ionRadius(23.985, 2000, 0.3));
  });
});

describe("c1 naming", () => {
  it("writes ionic formulas and names by balancing charges", () => {
    expect(ionicFormula(cat("Al"), an("O"))).toBe("Al₂O₃");
    expect(ionicFormula(cat("Ca"), an("N"))).toBe("Ca₃N₂");
    expect(ionicFormula(cat("Ca"), an("PO4"))).toBe("Ca₃(PO₄)₂");
    expect(ionicFormula(cat("NH4"), an("SO4"))).toBe("(NH₄)₂SO₄");
    expect(ionicFormula(cat("Cu2"), an("SO4"))).toBe("CuSO₄");
    expect(ionicName(cat("Fe3"), an("Cl"))).toBe("iron(III) chloride");
    expect(ionicFormula(cat("Cu1"), an("O"))).toBe("Cu₂O");
  });
  it("names molecular compounds with prefixes and acids by suffix", () => {
    expect(molecularName("C", 1, "O", 1).name).toBe("carbon monoxide");
    expect(molecularName("N", 2, "O", 5).name).toBe("dinitrogen pentoxide");
    expect(molecularName("P", 4, "O", 10).name).toBe("tetraphosphorus decoxide");
    expect(molecularName("S", 1, "F", 6).name).toBe("sulfur hexafluoride");
    expect(molecularName("N", 1, "I", 3).name).toBe("nitrogen triiodide");
    const a = (id: string) => ACID_ANIONS.find((x) => x.id === id)!;
    expect(acidName(a("Cl"))).toBe("hydrochloric acid");
    expect(acidName(a("NO3"))).toBe("nitric acid");
    expect(acidName(a("SO4"))).toBe("sulfuric acid");
    expect(acidName(a("SO3"))).toBe("sulfurous acid");
    expect(acidName(a("ClO2"))).toBe("chlorous acid");
    expect(acidName(a("PO4"))).toBe("phosphoric acid");
    expect(acidFormula(a("SO4"))).toBe("H₂SO₄");
  });
});

describe("c1 moles", () => {
  it("converts among mass, moles and particles", () => {
    const r = moleConvert("H2O", "mass", 36.04);
    expect(r.n).toBeCloseTo(36.04 / 18.016, 9);
    expect(r.particles).toBeCloseTo(2.0004 * 6.02214076e23, -21);
    expect(moleConvert("NaCl", "moles", 0.25).mass).toBeCloseTo(14.61, 2);
  });
  it("percent composition and empirical/molecular formulas", () => {
    const w = percentComposition("H2O");
    expect(w.find((x) => x.el === "H")!.pct).toBeCloseTo((100 * 2.016) / 18.016, 6);
    const g = empirical(["C", "H", "O"], [40.0, 6.7, 53.3])!;
    expect(g.plain).toBe("CH2O");
    expect(molecularFromEmpirical(g, 180.2).formula).toBe("C₆H₁₂O₆");
    expect(empirical(["Fe", "O"], [69.9, 30.1])!.plain).toBe("Fe2O3");
    expect(empirical(["C", "H"], [92.3, 7.7])!.plain).toBe("CH");
    expect(empirical(["P", "O"], [43.6, 56.4])!.plain).toBe("P2O5");
    expect(empirical(["C", "H", "O"], [52.1, 13.1, 34.8])!.plain).toBe("C2H6O");
  });
  it("solves mixture composition from the lesson's examples", () => {
    const nacl = MIXTURES[0];
    // 10.00 g of NaCl + KCl containing 5.50 g Cl → 5.68 g NaCl
    expect(10 * solveFraction(55.0, nacl.pA, nacl.pB)).toBeCloseTo(5.68, 2);
    const lime = MIXTURES[1];
    // 2.00 g limestone releasing 0.86 g CO2 → about 98% CaCO3
    expect(100 * solveFraction(43, lime.pA, lime.pB)).toBeCloseTo(97.8, 0);
    expect(mixturePercent(0.5, 60, 40)).toBe(50);
  });
});
