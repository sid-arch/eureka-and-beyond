import { describe, expect, it } from "vitest";
import { boundaryCoefficients, doppler, polarizerChain, thinFilmOrders, thinFilmR } from "../src/components/sims/groups/p3-waves";
import { compton, deBroglie, emPhoton, PARTICLES, photoelectric, planck, twoSlitIntensity, WIEN_B } from "../src/components/sims/groups/p3-light";
import { bindingInfo, nucleusSize, nucleusStatus, notation, reactionEnergy } from "../src/components/sims/groups/p3-nuclear";
import { bernoulli, hydraulic, pressureAtDepth, torricelli } from "../src/components/sims/groups/p3-fluids";
import { conduction, heatEntropy, heatingStages, heatingState, mixTemperature } from "../src/components/sims/groups/p3-thermal";
import { lnChoose, spectrumColor, wavelengthColor } from "../src/components/sims/groups/p3-common";

/** Wavelength (m) where B_λ(T) is largest, found by golden-section search. */
function blackbodyPeakCheck(B: (l: number, T: number) => number, T: number) {
  let a = 1e-8, b = 1e-4;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 200; i++) {
    const c = b - g * (b - a), d = a + g * (b - a);
    if (B(c, T) > B(d, T)) b = d; else a = c;
  }
  return (a + b) / 2;
}

describe("p3 wave models", () => {
  it("gives the lesson's ambulance Doppler shifts and the Mach cone angle", () => {
    const d = doppler(700, 30 / 343);
    expect(d.ahead).toBeCloseTo((700 * 343) / 313, 6); // ≈ 767 Hz
    expect(d.ahead).toBeCloseTo(767.1, 0);
    expect(d.behind).toBeCloseTo((700 * 343) / 373, 6); // ≈ 644 Hz
    expect(doppler(500, 2).coneHalfAngle).toBeCloseTo(30, 6);
    expect(doppler(500, 1).ahead).toBe(Infinity);
    expect(doppler(500, 0).ahead).toBe(500);
  });
  it("reflects pulses inverted from fixed ends and slower media, upright from free ends", () => {
    expect(boundaryCoefficients(1, 0)).toEqual({ r: -1, t: 0 });
    expect(boundaryCoefficients(1, Infinity)).toEqual({ r: 1, t: 0 });
    const slow = boundaryCoefficients(2, 1);
    expect(slow.r).toBeCloseTo(-1 / 3);
    expect(slow.t).toBeCloseTo(2 / 3);
    expect(1 + slow.r).toBeCloseTo(slow.t); // continuity of the string at the junction
    expect(boundaryCoefficients(1, 3).r).toBeCloseTo(0.5);
  });
  it("follows Malus's law, including the three-polarizer surprise", () => {
    expect(polarizerChain(100, [0, 60])).toEqual([50, expect.closeTo(12.5, 9)]);
    expect(polarizerChain(100, [0, 90])[1]).toBe(0);
    expect(polarizerChain(100, [0, 45, 90])[2]).toBeCloseTo(12.5, 9);
  });
  it("matches the soap-film and anti-reflection examples", () => {
    expect(thinFilmOrders(100, 1.33, true).cons[0]).toBeCloseTo(532, 6);
    // Soap film in air: reflectance peaks at 532 nm for t = 100 nm
    const R = (l: number) => thinFilmR(l, 100, 1, 1.33, 1);
    expect(R(532)).toBeGreaterThan(R(450));
    expect(R(532)).toBeGreaterThan(R(700));
    // Quarter-wave coating n = 1.38 on glass 1.5 at 550 nm: minimum reflectance ((1·1.5 − 1.38²)/(1·1.5 + 1.38²))²
    const t = 550 / (4 * 1.38);
    const Rmin = ((1.5 - 1.38 ** 2) / (1.5 + 1.38 ** 2)) ** 2;
    expect(thinFilmR(550, t, 1, 1.38, 1.5)).toBeCloseTo(Rmin, 9);
    // Bare glass reflects 4%; the coating reduces it
    expect(thinFilmR(550, 0, 1, 1.38, 1.5)).toBeCloseTo(0.04, 9);
    // Zero-thickness soap film reflects nothing (the "black film")
    expect(thinFilmR(550, 0, 1, 1.33, 1)).toBeCloseTo(0, 12);
  });
  it("produces sensible colours", () => {
    expect(spectrumColor(() => 1)).toBe("rgb(255,255,255)");
    expect(spectrumColor(() => 0)).toBe("rgb(0,0,0)");
    expect(wavelengthColor(300)).toBeNull();
    const red = wavelengthColor(650)!.match(/\d+/g)!.map(Number);
    expect(red[0]).toBeGreaterThan(red[2]);
  });
});

describe("p3 light and quantum models", () => {
  it("converts wavelength to frequency, photon energy and region", () => {
    const fm = emPhoton(3);
    expect(fm.f).toBeCloseTo(9.993e7, -4);
    expect(fm.region.name).toBe("Radio waves");
    const green = emPhoton(550e-9);
    expect(green.f).toBeCloseTo(5.45e14, -12);
    expect(green.eV).toBeCloseTo(2.254, 2);
    expect(green.region.name).toBe("Visible light");
    expect(emPhoton(1e-12).region.name).toBe("Gamma rays");
    expect(emPhoton(0.125).region.name).toBe("Microwaves");
  });
  it("follows Wien's law and Planck's law", () => {
    expect((WIEN_B / 5800) * 1e9).toBeCloseTo(499.6, 0);
    expect((WIEN_B / 310) * 1e6).toBeCloseTo(9.35, 1);
    expect(blackbodyPeakCheck(planck, 5800)).toBeCloseTo(WIEN_B / 5800, 9);
  });
  it("gives the photoelectric example values", () => {
    const na = photoelectric(250, 2.28);
    expect(na.E).toBeCloseTo(4.96, 2);
    expect(na.Kmax).toBeCloseTo(2.68, 2);
    expect(na.stopping).toBeCloseTo(2.68, 2);
    expect(photoelectric(500, 2.28).E).toBeCloseTo(2.48, 2);
    expect(photoelectric(700, 2.28).ejects).toBe(false);
    expect(photoelectric(700, 2.28).Kmax).toBe(0);
    expect(na.thresholdNm).toBeCloseTo(1239.84 / 2.28, 6);
  });
  it("gives the Compton shift and conserves energy", () => {
    const c = compton(71, 90);
    expect(c.shift).toBeCloseTo(2.43, 2);
    expect(c.out).toBeCloseTo(73.43, 2);
    expect(compton(71, 180).shift).toBeCloseTo(4.85, 2);
    expect(compton(71, 0).shift).toBe(0);
    expect(compton(71, 0).phi).toBeNull();
    expect(c.Ein - c.Eout - c.Ke).toBeCloseTo(0, 12);
    // Recoil angle from momentum conservation: tan φ = (sin θ/λ′)/(1/λ − cos θ/λ′)
    expect(c.phi!).toBeCloseTo((Math.atan2(1 / 73.42631, 1 / 71) * 180) / Math.PI, 6);
  });
  it("gives the de Broglie wavelengths in the lesson", () => {
    expect(deBroglie(9.11e-31, 1e6)).toBeCloseTo(7.27e-10, 12);
    expect(deBroglie(0.145, 40)).toBeCloseTo(1.14e-34, 36);
    expect(deBroglie(PARTICLES.neutron.mass, 2200) * 1e9).toBeCloseTo(0.18, 2);
  });
  it("has bright fringes at multiples of λL/d and a dark one halfway", () => {
    const lam = 7.27e-10, d = 5e-7;
    const dy = (lam * 1) / d;
    expect(twoSlitIntensity(0, lam, d)).toBe(1);
    expect(twoSlitIntensity(dy / 2, lam, d)).toBeLessThan(1e-6);
    expect(twoSlitIntensity(dy, lam, d)).toBeGreaterThan(0.8);
  });
});

describe("p3 nuclear models", () => {
  it("reproduces the helium-4 mass defect example", () => {
    const he = bindingInfo(2, 4, 28.2957);
    expect(he.parts).toBeCloseTo(4.031882, 6);
    expect(he.mass).toBeCloseTo(4.001506, 5);
    expect(he.defect).toBeCloseTo(0.030376, 5);
    expect(he.perNucleon).toBeCloseTo(7.07, 2);
  });
  it("releases the expected energy in fission and fusion", () => {
    expect(reactionEnergy("dt").Q).toBeCloseTo(17.59, 2);
    expect(reactionEnergy("dd").Q).toBeCloseTo(3.27, 2);
    expect(reactionEnergy("pli").Q).toBeCloseTo(17.35, 2);
    const f = reactionEnergy("fission");
    expect(f.Q).toBeGreaterThan(165);
    expect(f.Q).toBeLessThan(180);
    // per kg of U-235: N = 1/(235 u) nuclei × Q
    expect(f.perKg).toBeCloseTo((f.Q * 1.602e-13) / (235 * 1.6605e-27), -12);
    expect(f.fraction).toBeCloseTo(0.0008, 4); // about 0.1% of the mass
  });
  it("sizes nuclei and labels them", () => {
    expect(nucleusSize(27).R).toBeCloseTo(3.6, 6);
    expect(nucleusSize(27).density / nucleusSize(238).density).toBeCloseTo(1, 9);
    expect(nucleusSize(1).density).toBeCloseTo(2.29e17, -15);
    expect(notation(92, 238)).toBe("²³⁸₉₂U");
    expect(nucleusStatus(6, 6)).toBe("stable");
    expect(nucleusStatus(6, 8)).toMatch(/radioactive/);
    expect(nucleusStatus(92, 146)).toMatch(/radioactive/);
  });
});

describe("p3 fluid models", () => {
  it("matches the diver and hydraulic examples", () => {
    const p = pressureAtDepth(1000, 10);
    expect(p.gauge).toBe(98000);
    expect(p.absolute).toBe(199300);
    const h = hydraulic(100, 1, 50, 0.1);
    expect(h.F2).toBe(5000);
    expect(100 * 0.1).toBeCloseTo(h.F2 * h.d2, 9);
  });
  it("matches the continuity, Bernoulli and Torricelli examples", () => {
    expect(bernoulli(2, 0.5, 1.5, 0, 0).v2).toBe(6);
    const b = bernoulli(3, 1, 2, 100000, 0);
    expect(b.v2).toBe(6);
    expect(100000 - b.P2).toBe(16000);
    expect(bernoulli(1, 1, 2, 100000, 1).P2).toBeCloseTo(100000 - 9800, 9);
    expect(torricelli(5, 3).v).toBeCloseTo(9.9, 1);
    expect(torricelli(5, 3).range).toBeCloseTo(2 * Math.sqrt(15), 9);
    expect(bernoulli(20, 1, 4, 50000, 0).cavitates).toBe(true);
  });
});

describe("p3 thermal models", () => {
  it("adds up the heating curve stages", () => {
    const s = heatingStages(2);
    expect(s[2].Q).toBe(2 * 4186 * 100);
    expect(heatingStages(0.5)[1].Q).toBe(167000);
    expect(heatingStages(0.1)[3].Q).toBeCloseTo(226000, 6);
    const before = s[0].Q + s[1].Q / 2;
    const mid = heatingState(2, before);
    expect(mid.T).toBe(0);
    expect(mid.ice).toBeCloseTo(0.5);
    expect(heatingState(2, 0).T).toBe(-30);
    expect(heatingState(2, 1e12).T).toBe(130);
  });
  it("solves the mixing example", () => {
    expect(mixTemperature(0.2, 4186, 80, 0.3, 4186, 20)).toBeCloseTo(44, 9);
  });
  it("matches the window and fiberglass conduction examples", () => {
    expect(conduction(0.8, 1, 0.004, 20).P).toBeCloseTo(4000, 9);
    expect(conduction(0.04, 10, 0.1, 20).P).toBeCloseTo(80, 9);
    expect(conduction(0.04, 10, 0.1, 0).P).toBe(0);
  });
  it("gives the entropy example and counts microstates", () => {
    const e = heatEntropy(1000, 400, 300);
    expect(e.from).toBe(-2.5);
    expect(e.to).toBeCloseTo(3.333, 3);
    expect(e.total).toBeCloseTo(0.833, 3);
    expect(heatEntropy(1000, 300, 400).total).toBeLessThan(0);
    expect(Math.exp(lnChoose(10, 5))).toBeCloseTo(252, 6);
    expect(lnChoose(10, 0)).toBe(0);
    expect(Number.isFinite(lnChoose(200, 100))).toBe(true);
  });
});
