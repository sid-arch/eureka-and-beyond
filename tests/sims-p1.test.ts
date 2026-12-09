import { describe, expect, it } from "vitest";
import { crateForces, crateStep, pulley, pushOff, pushOffDisp, ropeTension } from "../src/components/sims/groups/p1-forces";
import { banked, circular } from "../src/components/sims/groups/p1-circular";
import { forceInSpace, forceInTime, lift, liftTime, POTENTIALS, potStep, sledWork, turningPoints } from "../src/components/sims/groups/p1-energy";
import { centerOfMass, explode, hit, pulseForce, pulseImpulse, pulsePeak, rodCm, rodCmSlices, twoPucks } from "../src/components/sims/groups/p1-momentum";
import { motion1d, readRuler, roundSig, sigFigs } from "../src/components/sims/groups/p1-measure";

describe("p1 forces", () => {
  it("crate: static friction cancels a small push, kinetic friction acts once sliding", () => {
    const still = crateForces(30, 10, 0, 0.4, 0.3); // max static 39.2 N
    expect(still.f).toBeCloseTo(-30);
    expect(still.a).toBe(0);
    expect(still.kind).toBe("static");
    const slip = crateForces(60, 10, 0, 0.4, 0.3);
    expect(slip.f).toBeCloseTo(-29.4);
    expect(slip.a).toBeCloseTo(3.06);
    // first law: on ice with no push, the velocity never changes
    let s = { x: 0, v: 2 };
    for (let i = 0; i < 100; i++) s = crateStep(s, 0, 5, 0, 0, 0.01);
    expect(s.v).toBe(2);
    expect(s.x).toBeCloseTo(2);
    // constant velocity when the push equals kinetic friction (lesson: 120 N push)
    expect(crateForces(29.4, 10, 1, 0.4, 0.3).net).toBeCloseTo(0);
    // friction stops a sliding crate but never reverses it
    s = { x: 0, v: 0.1 };
    for (let i = 0; i < 100; i++) s = crateStep(s, 0, 10, 0.4, 0.3, 0.01);
    expect(s.v).toBe(0);
  });
  it("push-off: equal and opposite forces, zero total momentum, fixed center of mass", () => {
    const r = pushOff(50, 75, 200, 0.5);
    expect(r.a1).toBeCloseTo(-4);
    expect(r.a2).toBeCloseTo(200 / 75);
    expect(r.v1).toBeCloseTo(-2);
    expect(r.ptot).toBeCloseTo(0);
    for (const t of [0.2, 0.5, 2]) {
      const d = pushOffDisp(50, 75, 200, 0.5, t);
      expect(50 * d.d1 + 75 * d.d2).toBeCloseTo(0);
    }
  });
  it("pulleys match the lesson's worked examples", () => {
    const tbl = pulley("table", 2, 3, 0);
    expect(tbl.a).toBeCloseTo(5.88);
    expect(tbl.T).toBeCloseTo(11.76);
    const atw = pulley("atwood", 3, 5, 0);
    expect(atw.a).toBeCloseTo(2.45);
    expect(atw.T).toBeCloseTo(36.75);
    expect(pulley("atwood", 4, 4, 0).a).toBe(0);
    expect(pulley("atwood", 4, 6, 0).a).toBeCloseTo(1.96);
    // friction strong enough: nothing moves and the tension equals the hanging weight
    const stuck = pulley("table", 10, 1, 0.5);
    expect(stuck.moves).toBe(false);
    expect(stuck.T).toBeCloseTo(9.8);
  });
  it("rope tension rises linearly from the block to the hand", () => {
    expect(ropeTension(20, 3, 1, 2, 0).T).toBeCloseTo(15);
    expect(ropeTension(20, 3, 1, 2, 1).T).toBeCloseTo(17.5);
    expect(ropeTension(20, 3, 1, 2, 2).T).toBeCloseTo(20);
    expect(ropeTension(10, 0, 2, 2, 1).T).toBeCloseTo(5); // lesson question: 2 kg rope, midpoint
    expect(ropeTension(20, 3, 0, 2, 1).T).toBeCloseTo(20); // massless rope: same everywhere
  });
});

describe("p1 circular motion", () => {
  it("gives a = v²/r and the lesson's tension", () => {
    expect(circular(1, 3, 6).ac).toBeCloseTo(12);
    expect(circular(0.2, 0.5, 5).F).toBeCloseTo(10);
    expect(circular(1, 4, 4, 2).a).toBeCloseTo(Math.sqrt(20));
    expect(circular(1, 1.2, 2 * Math.PI * 1.2 / 0.8).period).toBeCloseTo(0.8);
  });
  it("banked curve: no friction at the design speed; flat road needs μ = v²/(rg)", () => {
    const deg = (Math.atan(400 / 980) * 180) / Math.PI;
    expect(deg).toBeCloseTo(22.2, 1);
    const b = banked(1000, deg, 100, 20, 0);
    expect(b.f).toBeCloseTo(0, 6);
    expect(b.design).toBeCloseTo(20);
    expect(b.holds).toBe(true);
    const flat = banked(1000, 0, 50, 20, 1);
    expect(flat.f).toBeCloseTo(8000);
    expect(flat.N).toBeCloseTo(9800);
    expect(banked(1000, 30, 50, 0, 0).f).toBeLessThan(0); // parked: friction must point up the slope
  });
});

describe("p1 work, power and energy", () => {
  it("work by each force", () => {
    const w = sledWork(50, 30, 10, 10, 0);
    expect(w.WF).toBeCloseTo(433.0, 1);
    const fr = sledWork(20, 0, 3, 10, 0.2); // friction 19.6 N
    expect(fr.Wf).toBeCloseTo(-58.8);
    expect(sledWork(100, 60, 4, 50, 0).WF).toBeCloseTo(200);
    expect(sledWork(10, 90, 5, 1, 0).WF).toBeCloseTo(0);
  });
  it("lifting power P = Fv", () => {
    const s = lift("steady", 50, 1.5, 0, 2);
    expect(s.P).toBeCloseTo(735);
    expect(s.W).toBeCloseTo(1470);
    expect(liftTime("steady", 3, 1.5, 0)).toBeCloseTo(2);
    const a = lift("accelerate", 10, 0, 2, 3);
    expect(a.F).toBeCloseTo(118);
    expect(a.P).toBeCloseTo(118 * 6);
    expect(a.W).toBeCloseTo(118 * 9);
  });
  it("potential graphs: equilibria where dU/dx = 0, energy conserved, turning points at U = E", () => {
    for (const p of Object.values(POTENTIALS)) for (const e of p.eq) expect(p.dU(e.x)).toBeCloseTo(0);
    const cubic = POTENTIALS.cubic;
    expect(-cubic.dU(2)).toBeCloseTo(-18);
    const dw = POTENTIALS.double;
    expect(-dw.dU(0.5)).toBeCloseTo(1.5);
    let s = { x: 0.3, v: 0 };
    const E0 = dw.U(0.3);
    for (let i = 0; i < 20000; i++) s = potStep(dw, s, 0.0005);
    expect(dw.U(s.x) + 0.5 * s.v * s.v).toBeCloseTo(E0, 4);
    const tp = turningPoints(POTENTIALS.spring, 4);
    expect(tp[0]).toBeCloseTo(-2, 6);
    expect(tp[1]).toBeCloseTo(2, 6);
    // numerical derivative check for the bond potential
    const b = POTENTIALS.bond;
    const h = 1e-6;
    expect(b.dU(1.7)).toBeCloseTo((b.U(1.7 + h) - b.U(1.7 - h)) / (2 * h), 5);
  });
  it("variable forces: lesson examples for F(t) and F(x)", () => {
    const r = forceInTime([0, 6, 0], 2, 0, 2);
    expect(r.v).toBeCloseTo(6);
    expect(r.x).toBeCloseTo(4);
    expect(forceInTime([12, -3, 0], 3, 0, 4).v).toBeCloseTo(8);
    expect(forceInTime([0, -1, 0], 0.5, 2, Math.SQRT2).v).toBeCloseTo(0); // lesson: at rest at t ≈ 1.41 s
    const w = forceInSpace([0, 0, 3], 2, 0, 2);
    expect(w.W).toBeCloseTo(8);
    expect(w.v).toBeCloseTo(Math.sqrt(8));
    expect(forceInSpace([10, -2, 0], 1, 0, 5).v).toBeCloseTo(Math.sqrt(50));
    expect(Number.isNaN(forceInSpace([0, -4, 0], 1, 1, 2).v)).toBe(true);
  });
});

describe("p1 momentum and center of mass", () => {
  it("impulse pulses all have area J and the stated peaks", () => {
    for (const sh of ["rectangle", "triangle", "smooth"] as const) {
      const n = 4000, dt = 0.01;
      let area = 0;
      for (let i = 0; i < n; i++) area += pulseForce(sh, 1, dt, ((i + 0.5) * dt) / n) * (dt / n);
      expect(area).toBeCloseTo(1, 4);
      expect(pulseImpulse(sh, 1, dt, dt)).toBeCloseTo(1);
      expect(pulseImpulse(sh, 1, dt, dt / 2)).toBeCloseTo(0.5);
    }
    expect(pulsePeak("smooth", 1, 0.01)).toBeCloseTo(150); // bat example
    expect(pulseForce("smooth", 1, 0.01, 0.005)).toBeCloseTo(150);
    expect(pulsePeak("triangle", 5, 0.05)).toBeCloseTo(200); // triangle question: 200 N, 0.05 s → 5 N·s
    const h = hit(0.15, 40, 0, 0.01);
    expect(h.J).toBeCloseTo(6);
    expect(h.Favg).toBeCloseTo(600);
    expect(hit(0.15, 40, 1, 0.01).J).toBeCloseTo(12);
  });
  it("momentum vectors and center-of-mass velocity", () => {
    const r = twoPucks(2, [3, 0], 1, [0, 4]);
    expect(r.p).toEqual([6, 4]);
    expect(r.pMag).toBeCloseTo(7.21, 2);
    expect(twoPucks(3, [2, 0], 1, [-4, 0]).vcm[0]).toBeCloseTo(0.5);
    expect(twoPucks(2, [3, 0], 4, [-1.5, 0]).vcm[0]).toBeCloseTo(0);
    expect(twoPucks(4, [3, 0], 2, [0, 0]).vcm[0]).toBeCloseTo(2);
  });
  it("center of mass of point masses", () => {
    expect(centerOfMass([{ m: 2, x: 0, y: 0 }, { m: 3, x: 5, y: 0 }])!.x).toBeCloseTo(3);
    expect(centerOfMass([{ m: 1, x: 0, y: 0 }, { m: 4, x: 10, y: 0 }])!.x).toBeCloseTo(8);
    expect(centerOfMass([{ m: 2, x: 0, y: 0 }, { m: 2, x: 4, y: 0 }, { m: 4, x: 2, y: 3 }])!.y).toBeCloseTo(1.5);
    expect(centerOfMass([{ m: 0, x: 1, y: 1 }])).toBeNull();
  });
  it("exploding shell: momentum conserved and the center of mass stays on the parabola until a landing", () => {
    const e = explode({ v0: 20, deg: 60, frac: 0.4, f1: 0.3, dv: 10, dir: 120 });
    const p = [0.3 * e.v1[0] + 0.7 * e.v2[0], 0.3 * e.v1[1] + 0.7 * e.v2[1]];
    expect(p[0]).toBeCloseTo(e.ve[0]);
    expect(p[1]).toBeCloseTo(e.ve[1]);
    for (const t of [e.te + 0.1, (e.te + e.firstLand) / 2, e.firstLand - 1e-6]) {
      const a = e.at(t), s = e.shellAt(t);
      expect(a.cm[0]).toBeCloseTo(s[0], 5);
      expect(a.cm[1]).toBeCloseTo(s[1], 5);
    }
    expect(e.at(e.t1).p1[1]).toBeCloseTo(0, 6);
  });
  it("rod center of mass by integration matches the lesson and the slice sum converges", () => {
    expect(rodCm(0, 3, 1, 2).M).toBeCloseTo(6);
    expect(rodCm(0, 3, 1, 2).x).toBeCloseTo(4 / 3);
    expect(rodCm(2, 1, 1, 2).M).toBeCloseTo(6);
    expect(rodCm(2, 1, 1, 2).x).toBeCloseTo(10 / 9);
    expect(rodCm(0, 6, 2, 1).x).toBeCloseTo(0.75);
    expect(rodCm(5, 0, 1, 3).x).toBeCloseTo(1.5);
    expect(rodCmSlices(0, 6, 2, 1, 400).x).toBeCloseTo(0.75, 4);
    expect(Number.isNaN(rodCm(0, 0, 1, 2).x)).toBe(true);
  });
});

describe("p1 measurement and 1D motion", () => {
  it("displacement versus distance", () => {
    const m = motion1d(3, -1, 0, 6);
    expect(m.disp).toBeCloseTo(0);
    expect(m.dist).toBeCloseTo(9);
    const w = motion1d(-3, 0, 2, 2);
    expect(w.x).toBeCloseTo(-4);
    expect(w.dist).toBeCloseTo(6);
    expect(Number.isNaN(motion1d(1, 0, 0, 0).avgVel)).toBe(true);
  });
  it("counts and rounds significant figures", () => {
    expect(sigFigs("0.00450")).toBe(3);
    expect(sigFigs("1200")).toBe(2);
    expect(sigFigs("1200.")).toBe(4);
    expect(sigFigs("8.40")).toBe(3);
    expect(sigFigs("105")).toBe(3);
    expect(roundSig(8.55, 2)).toBe("8.6");
    expect(roundSig(0.0044999, 2)).toBe("0.0045");
    expect(roundSig(9.96, 2)).toBe("10");
    expect(roundSig(1234, 2)).toBe("1200");
    expect(roundSig(43.9922, 4)).toBe("43.99");
    expect(roundSig(2.5 * 3.42, 2)).toBe("8.6");
    expect(readRuler(8.437, "cm")).toBe("8.4");
    expect(readRuler(8.437, "mm")).toBe("8.44");
  });
});
