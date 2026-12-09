import { describe, expect, it } from "vitest";
import { accelerate, closestApproach, escapeSpeed, inducedShift, pairEnergy, rub, scopeSplit, settleGround, shareCharge, sphereStats, systemEnergy, touch, turningRadius } from "../src/components/sims/groups/p4-electrostatics";
import { capacitanceOf, deltaV, integrateE, plateCapacitance, plateState } from "../src/components/sims/groups/p4-capacitors";
import { deviceElectric, energyCost, loopWalk, solveKirchhoff, wireModel } from "../src/components/sims/groups/p4-circuits";
import { arcField, chargeForce, loopTorque, segmentField, segmentFieldSum, solenoidField, thickWire, toroid, wireField } from "../src/components/sims/groups/p4-magnetism";
import { lineCrossings, railMotion, tiltFlux, wireLoopFlux, wireLoopFluxSum } from "../src/components/sims/groups/p4-flux";
import { sci } from "../src/components/sims/groups/p4-common";

const close = (a: number, b: number, rel = 1e-3) => expect(Math.abs(a - b)).toBeLessThanOrEqual(Math.abs(b) * rel + 1e-15);

describe("p4 electrostatics", () => {
  it("conserves charge through rubbing, touching and grounding (electroscope induction)", () => {
    let s = { rod: 0, cloth: 0, scope: 0, ground: 0 };
    for (let i = 0; i < 4; i++) s = rub(s, "rubber");
    expect(s.rod).toBe(-8);
    expect(s.cloth).toBe(8);
    expect(rub(s, "rubber")).toBe(s); // capped
    // induction: near, ground, unground, remove rod -> positive electroscope
    expect(inducedShift(s.rod, "near")).toBe(4);
    s = settleGround(s, "near", true);
    expect(scopeSplit(s.scope, inducedShift(s.rod, "near")).leaves).toBe(0);
    expect(s.scope).toBeGreaterThan(0);
    expect(scopeSplit(s.scope, 0).leaves).toBeGreaterThan(0);
    expect(s.rod + s.cloth + s.scope + s.ground).toBe(0);
    // conduction gives the same sign
    let c = { rod: -6, cloth: 6, scope: 0, ground: 0 };
    c = touch(c);
    expect(c.scope).toBe(-3);
    expect(c.rod + c.cloth + c.scope).toBe(0);
  });
  it("shares charge so connected spheres reach one potential (lesson: 10 nC, 0.1 m and 0.3 m)", () => {
    const r = shareCharge(10, 0, 10, 30);
    close(r.q1, 2.5);
    close(r.q2, 7.5);
    close(sphereStats(r.q1, 10).V, sphereStats(r.q2, 30).V);
    // σ ratio = r2/r1 = 3
    close(sphereStats(r.q1, 10).sigma / sphereStats(r.q2, 30).sigma, 3);
    close(sphereStats(2.5, 10).V, 8.99e9 * 2.5e-9 / 0.1);
  });
  it("computes pair and system potential energies", () => {
    close(pairEnergy(2, 3, 0.1), 0.5394); // 8.99e9 · 6e-12 / 0.1
    // equilateral triangle, 0.1 m, 1, 2, 3 μC: k(2 + 3 + 6)e-12/0.1 = 0.989 J
    const h = 0.1 * Math.sqrt(3) / 2;
    const sys = systemEnergy([{ q: 1, x: 0, y: 0 }, { q: 2, x: 0.1, y: 0 }, { q: 3, x: 0.05, y: h }]);
    close(sys.total, 8.99e9 * 11e-12 / 0.1);
  });
  it("gives final speeds after acceleration (lesson: proton through 2000 V ≈ 6.2e5 m/s)", () => {
    close(accelerate("proton", 2000).v, 6.19e5, 5e-3);
    expect(accelerate("alpha", 1000).dKeV).toBe(2000);
    close(accelerate("electron", 100).v, 5.93e6, 5e-3);
    // electron ~43× faster than a proton through the same voltage
    close(accelerate("electron", 500).v / accelerate("proton", 500).v, Math.sqrt(1.673e-27 / 9.109e-31));
    expect(accelerate("proton", 0).v).toBe(0);
  });
  it("finds closest approach and escape speed", () => {
    // alpha (5 MeV) on gold: 2·79·1.44 MeV·fm / 5 MeV ≈ 45.5 fm
    close(closestApproach(2 * 79 * 1.44, 5), 45.504);
    expect(turningRadius(-1, 0.5)).toBe(Infinity); // attractive with E > 0 escapes
    close(turningRadius(-2, -1), 2);
    close(escapeSpeed(-0.018, 1e-3, 0.5), Math.sqrt(72)); // ½mv² = 0.018/0.5 J
  });
});

describe("p4 capacitors", () => {
  it("matches the parallel-plate examples", () => {
    close(plateCapacitance(100, 1, 1), 88.5e-12); // 0.01 m², 1 mm
    // half-filled with κ = 4 and C0 = 10 pF → 16 pF
    const C0 = plateCapacitance(100, 2, 1);
    close(plateCapacitance(100, 2, 4, 0.5) / C0, 1.6);
    const s = plateState(100, 2, 1, 1, { V: 9 });
    close(s.U, 0.5 * s.C * 81);
    // isolated, add dielectric: V and U fall by κ
    const iso = plateState(100, 2, 3, 1, { Q: s.Q });
    close(iso.V, 3);
    close(iso.U, s.U / 3);
    // battery connected: Q triples
    close(plateState(100, 2, 3, 1, { V: 9 }).Q, 3 * s.Q);
  });
  it("integrates E to get ΔV and C for each geometry", () => {
    const Q = 5e-9;
    for (const g of ["parallel", "spherical", "cylindrical"] as const) {
      close(integrateE(g, Q, 0.04, 0.12), deltaV(g, Q, 0.04, 0.12), 1e-4);
      close(Q / deltaV(g, Q, 0.04, 0.12), capacitanceOf(g, 0.04, 0.12));
    }
    close(capacitanceOf("spherical", 0.04, 0.12), 4 * Math.PI * 8.85e-12 * 0.04 * 0.12 / 0.08);
    close(capacitanceOf("cylindrical", 0.01, 0.01 * Math.E), 2 * Math.PI * 8.85e-12);
  });
});

describe("p4 circuits", () => {
  it("solves the lesson's two-loop circuit (10 V/2 Ω, 4 Ω, 4 V/2 Ω)", () => {
    const s = solveKirchhoff(10, 4, 2, 2, 4);
    close(s.VA, 5.6);
    close(s.I1, 2.2);
    close(s.I2, -0.8);
    close(s.I3, 1.4);
    for (const loop of ["left", "right", "outer"] as const) expect(Math.abs(loopWalk(loop, 10, 4, 2, 2, 4).sum)).toBeLessThan(1e-12);
  });
  it("solves the single loop with opposing batteries (12 V, 3 V, 1 Ω, 2 Ω → 3 A)", () => {
    const s = solveKirchhoff(12, 3, 1, 2, null);
    close(s.I1, 3);
    close(s.I2, -3);
    expect(Math.abs(loopWalk("outer", 12, 3, 1, 2, null).sum)).toBeLessThan(1e-12);
  });
  it("computes device current, resistance and monthly cost (60 W bulb, 120 V)", () => {
    const e = deviceElectric(60, 120);
    close(e.I, 0.5);
    close(e.R, 240);
    const c = energyCost(60, 5, 30, 0.15);
    close(c.kWh, 9);
    close(c.cost, 1.35);
    close(c.J, 9 * 3.6e6);
  });
  it("gives drift speed and resistance (copper examples)", () => {
    // 10 A through 1 mm² copper: 7.35e-4 m/s
    const d = 2 * Math.sqrt(1 / Math.PI); // mm, area 1 mm²
    const w = wireModel("copper", 10, d, d, 10, 0);
    close(w.v1, 10 / (8.5e28 * 1.602e-19 * 1e-6));
    close(w.R, 0.168);
    close(wireModel("copper", 10, d, d, 10, 50).R, 0.168 * (1 + 0.0039 * 50));
    // cone: R = ρL/(π r1 r2)
    const cone = wireModel("copper", 1, 1, 3, 2, 0);
    close(cone.R, 1.68e-8 * 2 / (Math.PI * 0.0005 * 0.0015));
    close(w.E1 * 10, w.V);
  });
});

describe("p4 magnetism", () => {
  it("matches field and force examples", () => {
    close(wireField(10, 0.02), 1e-4); // 2 cm from 10 A
    expect(chargeForce(1, 1, 1, 90)).toBeLessThan(0); // +q, v up, B right → into page
    close(Math.abs(chargeForce(2e-6, 500, 0.4, 30)), 2e-6 * 500 * 0.4 * 0.5);
    expect(Math.abs(chargeForce(1, 1, 1, 0))).toBeLessThan(1e-15);
    close(3 * 0.2 * 0.4, 0.24);
  });
  it("computes loop moment and torque (50 turns, 0.01 m², 2 A, 0.2 T)", () => {
    const t = loopTorque(50, 2, 0.01, 0.2, 90);
    close(t.mu, 1);
    close(t.tau, 0.2);
    close(loopTorque(50, 2, 0.01, 0.2, 0).U, -0.2);
  });
  it("computes solenoid fields with cores", () => {
    close(solenoidField(1000, 2), 2.513e-3);
    close(solenoidField(1000, 2, 200), 0.5027);
  });
  it("adds Biot–Savart contributions", () => {
    close(arcField(5, 0.05, 2 * Math.PI), (4e-7 * Math.PI * 5) / (2 * 0.05));
    close(segmentFieldSum(5, 0.05, -0.1, 0.1, 400), segmentField(5, 0.05, -0.1, 0.1), 1e-4);
    close(segmentField(5, 0.05, -1e4, 1e4), wireField(5, 0.05), 1e-6);
  });
  it("applies Ampère's law (thick wire R = 4 mm, 10 A, r = 2 mm → 0.25 mT)", () => {
    close(thickWire(10, 0.004, 0.002).B, 2.5e-4);
    close(thickWire(10, 0.004, 0.008).B, wireField(10, 0.008));
    expect(toroid(500, 2, 0.1, 0.15, 0.05).B).toBe(0);
    close(toroid(500, 2, 0.1, 0.15, 0.12).B, (4e-7 * Math.PI * 1000) / (2 * Math.PI * 0.12));
  });
});

describe("p4 flux and induction", () => {
  it("computes tilted flux (lesson: 0.4 T, 0.05 m², 60° → 0.01 Wb; 500 N/C, 0.02 m², 30°)", () => {
    close(tiltFlux(0.4, 0.05, 60), 0.01);
    close(tiltFlux(500, 0.02, 30), 8.66, 1e-3);
  });
  it("counts net field lines through a closed surface", () => {
    expect(lineCrossings(150, 135, 2, 150, 135, 70).net).toBe(16);
    expect(lineCrossings(150, 135, -1, 150, 135, 70).net).toBe(-8);
    expect(lineCrossings(280, 135, 3, 150, 135, 70).net).toBe(0);
  });
  it("integrates the flux beside a wire (lesson: 10 A, h = 0.2 m, 0.05 → 0.15 m)", () => {
    const exact = wireLoopFlux(10, 0.2, 0.05, 0.1);
    close(exact, 2e-7 * 10 * 0.2 * Math.log(3)); // μ0/(2π) = 2e-7
    close(wireLoopFluxSum(10, 0.2, 0.05, 0.1, 500), exact, 1e-5);
  });
  it("solves the sliding rod (lesson: τ = 1.25 s, v(τ) ≈ 1.47 m/s; terminal speed)", () => {
    const s = railMotion("coast", 0.8, 0.5, 2, 0.1, 4, 0, 1.25);
    close(s.tau, 1.25);
    close(s.v, 4 / Math.E);
    const p = railMotion("pull", 0.8, 0.5, 2, 0.1, 0, 0.2, 100);
    close(p.vT, (0.2 * 2) / 0.16);
    close(p.v, p.vT);
    // steady: ε = BLv = 0.3 V for 0.5 T, 0.2 m, 3 m/s
    close(0.5 * 0.2 * railMotion("steady", 0.5, 0.2, 2, 0.1, 3, 0, 1).v, 0.3);
  });
  it("formats scientific numbers", () => {
    expect(sci(6.19e5)).toBe("6.19 × 10⁵");
    expect(sci(0)).toBe("0");
    expect(sci(NaN)).toBe("—");
  });
});
