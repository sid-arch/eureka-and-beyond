import { describe, expect, it } from "vitest";
import { angularMotion, appliedTorque, appliedWork, beltDrive, flywheelStep, pivotedRod, pointOnWheel, pulleyDrop, rodStep } from "../src/components/sims/groups/p2-rotation";
import { angularImpulse, clayRod, crossZ, exactInertia, inertiaElements, leverArm, project, spinChange, torquePulse, SHAPES, PULSE_START } from "../src/components/sims/groups/p2-momentum";
import { ellipsePosition, EARTH, fieldAt, GM_EARTH, keplerE, orbitFromLaunch, orbitStep, PLANETS } from "../src/components/sims/groups/p2-gravity";

describe("p2 rotation models", () => {
  it("angular kinematics: constant α (lesson example: from rest, α = 2 rad/s² for 5 s)", () => {
    const m = angularMotion(0, 2, 0, 5);
    expect(m.omega).toBeCloseTo(10);
    expect(m.theta).toBeCloseTo(25);
  });
  it("angular kinematics: α(t) = 4t from rest integrates to ω = 2t², θ = 2t³/3", () => {
    const m = angularMotion(0, 0, 4, 3);
    expect(m.alpha).toBeCloseTo(12);
    expect(m.omega).toBeCloseTo(18);
    expect(m.theta).toBeCloseTo(18);
  });
  it("point on a wheel: r = 0.3 m, ω = 4, α = 2 (lesson example)", () => {
    const p = pointOnWheel(0.3, 4, 2);
    expect(p.v).toBeCloseTo(1.2);
    expect(p.at).toBeCloseTo(0.6);
    expect(p.ac).toBeCloseTo(4.8);
    expect(p.a).toBeCloseTo(Math.sqrt(0.36 + 23.04));
  });
  it("belt drive: bicycle example gives 15 rad/s and 5.25 m/s", () => {
    const b = beltDrive(0.1, 6, 0.04, 0.35);
    expect(b.v).toBeCloseTo(0.6);
    expect(b.w2).toBeCloseTo(15);
    expect(b.wheelV).toBeCloseTo(5.25);
  });
  it("massive pulley: 2 kg on a 4 kg disk gives a = 4.9 m/s², T = 9.8 N, α = 49 rad/s²; massless pulley gives g", () => {
    const p = pulleyDrop(2, 4, 0.1, 0.5);
    expect(p.a).toBeCloseTo(4.9);
    expect(p.T).toBeCloseTo(9.8);
    expect(p.alpha).toBeCloseTo(49);
    expect(pulleyDrop(2, 0, 0.1, 0.5).a).toBeCloseTo(9.8);
    // a is independent of R for a given shape
    expect(pulleyDrop(2, 4, 0.3, 1).a).toBeCloseTo(pulleyDrop(2, 4, 0.05, 1).a);
    // energy: m g h = ½ m v² + ½ I ω² after falling h
    const h = 1.5, v2 = 2 * p.a * h;
    expect(2 * 9.8 * h).toBeCloseTo(0.5 * 2 * v2 + 0.5 * p.I * (v2 / 0.01));
  });
  it("torque work: areas under the τ–θ graph", () => {
    expect(appliedWork("constant", 20, 10 * Math.PI, 10 * Math.PI)).toBeCloseTo(628.3, 1); // 20 N·m through 5 rev
    expect(appliedWork("rising", 2 * Math.PI, Math.PI, Math.PI)).toBeCloseTo(Math.PI ** 2); // τ = 2θ from 0 to π
    expect(appliedWork("spring", 6, 3, 3)).toBeCloseTo(0.5 * (6 / 3) * 9); // ½κΘ²
    expect(appliedTorque("constant", 5, 2, 3)).toBe(0);
    // numerical integral of the torque matches the analytic work
    let sum = 0; const n = 10000;
    for (let i = 0; i < n; i++) sum += appliedTorque("spring", 6, 3, ((i + 0.5) / n) * 2) * (2 / n);
    expect(sum).toBeCloseTo(appliedWork("spring", 6, 3, 2), 6);
  });
  it("flywheel: work–energy theorem holds and friction stops a 50 J wheel after 25 rad", () => {
    let s = { th: 0, w: 0 };
    for (let i = 0; i < 400; i++) s = flywheelStep(s, 0.01, 2, "constant", 4, 6, 0.5);
    const K = 0.5 * 2 * s.w * s.w;
    const predicted = appliedWork("constant", 4, 6, s.th) - 0.5 * s.th;
    expect(Math.abs(K / predicted - 1)).toBeLessThan(5e-4); // small error only from the step that crosses θ = Θ
    let c = { th: 0, w: Math.sqrt(10) }; // I = 10 kg·m², K = 50 J
    for (let i = 0; i < 4000; i++) c = flywheelStep(c, 0.01, 10, "constant", 0, 1, 2);
    expect(c.w).toBe(0);
    expect(c.th).toBeCloseTo(25, 2);
  });
  it("pivoted rod: end pivot released horizontally gives α = 3g/(2L), tip at 1.5 g and ω = √(3g/L)", () => {
    const r = pivotedRod(2, 1.5, 0.75, Math.PI / 2);
    expect(r.I).toBeCloseTo((2 * 1.5 * 1.5) / 3);
    expect(r.alpha0).toBeCloseTo(9.8);
    expect(r.tipAt0 / 9.8).toBeCloseTo(1.5);
    expect(r.wBottom).toBeCloseTo(Math.sqrt((3 * 9.8) / 1.5));
    const c = pivotedRod(2, 1.5, 0, Math.PI / 2);
    expect(c.alpha0).toBe(0);
    expect(c.period).toBe(Infinity);
    // RK4 conserves energy over a swing
    const k = (2 * 9.8 * 0.75) / r.I;
    let th = Math.PI / 2, w = 0;
    for (let i = 0; i < 2000; i++) ({ th, w } = rodStep(th, w, k, 0.001));
    expect(0.5 * w * w - k * Math.cos(th)).toBeCloseTo(0, 6);
  });
});

describe("p2 angular momentum models", () => {
  it("angular impulse equals the area under τ–t (5 N·m for 2 s on I = 0.5 gives ω = 20 rad/s)", () => {
    const J = angularImpulse("pulse", 5, 2, 10);
    expect(J).toBeCloseTo(10);
    expect(J / 0.5).toBeCloseTo(20);
    expect(angularImpulse("triangle", 6, 2, 10)).toBeCloseTo(6);
    expect(angularImpulse("triangle", 6, 2, PULSE_START + 1)).toBeCloseTo(3);
    let sum = 0; const n = 20000;
    for (let i = 0; i < n; i++) sum += torquePulse("triangle", 6, 2, ((i + 0.5) / n) * 2) * (2 / n);
    expect(sum).toBeCloseTo(angularImpulse("triangle", 6, 2, 2), 4);
  });
  it("conservation: skater example 4 → 1.6 kg·m² at 2 rad/s gives 5 rad/s; merry-go-round with child gives 0.556 rad/s", () => {
    const s = spinChange(4, 2, 1.6);
    expect(s.w2).toBeCloseTo(5);
    expect(s.K2 / s.K1).toBeCloseTo(2.5);
    const p = spinChange(200, 1, 200 + 40 * 4);
    expect(p.w2).toBeCloseTo(0.5556, 3);
  });
  it("clay–rod collision: lesson example ω = 2 rad/s, 80% KE lost; no pivot impulse at 2L/3", () => {
    const c = clayRod(0.05, 10, 0.6, 1, 1);
    expect(c.Li).toBeCloseTo(0.5);
    expect(c.I).toBeCloseTo(0.25);
    expect(c.w).toBeCloseTo(2);
    expect(c.Kf).toBeCloseTo(0.5);
    expect(1 - c.Kf / c.Ki).toBeCloseTo(0.8);
    expect(clayRod(0.2, 7, 1.3, 1.5, 1).pivotImpulse).toBeCloseTo(0, 10);
    expect(clayRod(0.05, 10, 0.6, 1, 0.3).pivotImpulse).toBeLessThan(0);
  });
  it("cross products: r = (1,2), F = (3,1) gives τz = −5; r = (3,0), p = (0,8) gives L = 24", () => {
    expect(crossZ(1, 2, 3, 1)).toBe(-5);
    expect(crossZ(2, 0, 0, 3)).toBe(6);
    expect(crossZ(3, 0, 0, 8)).toBe(24);
    expect(leverArm(1, 2, 3, 1) * Math.hypot(3, 1)).toBeCloseTo(5);
    // a particle in straight-line motion keeps the same lever arm
    expect(leverArm(3 + 0 * 2, 0 + 4 * 2, 0, 4)).toBeCloseTo(3);
    const top = project(1, 2, 3, 0, Math.PI / 2);
    expect(top.X).toBeCloseTo(1);
    expect(top.Y).toBeCloseTo(2);
  });
  it("mass elements converge to the exact rotational inertia", () => {
    for (const s of SHAPES) {
      const els = inertiaElements(s.value, 2, 0.5, 400);
      const sum = els.reduce((t, e) => t + e.dI, 0);
      expect(Math.abs(sum / exactInertia(s.value, 2, 0.5) - 1)).toBeLessThan(1e-3);
      for (const n of [1, 2, 7]) expect(inertiaElements(s.value, 2, 0.5, n).every((e) => Number.isFinite(e.dI) && e.dI >= 0)).toBe(true);
    }
    // rod about its center with N midpoint segments: (ML²/12)(1 − 1/N²)
    const rc = inertiaElements("rod-center", 3, 2, 10).reduce((t, e) => t + e.dI, 0);
    expect(rc).toBeCloseTo(((3 * 4) / 12) * (1 - 1 / 100));
    // hoop is exact for any N; λ = 3x rod of length 2 (M = 6) has I = 12
    expect(inertiaElements("hoop", 2, 0.5, 3).reduce((t, e) => t + e.dI, 0)).toBeCloseTo(0.5);
    expect(exactInertia("rod-linear", 6, 2)).toBeCloseTo(12);
  });
});

describe("p2 gravitation models", () => {
  it("circular orbit at the ISS radius: v ≈ 7.67 km/s, T ≈ 92 min", () => {
    const r = 6.77e6;
    const o = orbitFromLaunch(r, Math.sqrt(GM_EARTH / r));
    expect(o.type).toBe("circular");
    expect(o.vCirc / 1000).toBeCloseTo(7.67, 2);
    expect(o.T / 60).toBeCloseTo(92.4, 0);
    expect(o.e).toBeLessThan(1e-9);
  });
  it("escape speed at Earth's surface is about 11.2 km/s, and E = 0 there", () => {
    const o = orbitFromLaunch(EARTH.R, Math.sqrt((2 * GM_EARTH) / EARTH.R));
    expect(o.vEsc / 1000).toBeCloseTo(11.18, 1);
    expect(o.type).toBe("escape");
  });
  it("perigee 7e6 m at 8.5 km/s: apogee and apogee speed satisfy both conservation laws", () => {
    const o = orbitFromLaunch(7e6, 8500);
    expect(o.type).toBe("elliptical");
    expect(o.atPeri).toBe(true);
    const va = o.h / o.ra;
    expect(0.5 * va * va - GM_EARTH / o.ra).toBeCloseTo(o.E, 3);
    // independent: r_a = r_p v_p² / (2GM/r_p − v_p²) ≈ 1.215 × 10⁷ m (the lesson rounds to 1.2 × 10⁷)
    expect(o.ra / 1e7).toBeCloseTo((7e6 * 8500 ** 2) / ((2 * GM_EARTH) / 7e6 - 8500 ** 2) / 1e7, 6);
    expect(o.ra / 1e7).toBeCloseTo(1.215, 2);
    expect(va / 1000).toBeCloseTo(4.9, 1);
    expect((o.T ** 2) / o.a ** 3).toBeCloseTo((4 * Math.PI ** 2) / GM_EARTH, 20);
  });
  it("slow launches fall back to Earth", () => {
    expect(orbitFromLaunch(7e6, 4000).type).toBe("crash");
  });
  it("numerical orbit closes after one period and Kepler's equation is solved", () => {
    const o = orbitFromLaunch(7e6, 8500);
    let s = { x: 7e6, y: 0, vx: 0, vy: 8500, t: 0 };
    s = orbitStep(s, o.T, GM_EARTH, 1e7);
    expect(Math.hypot(s.x - 7e6, s.y) / 7e6).toBeLessThan(2e-3);
    const E = keplerE(1.2, 0.7);
    expect(E - 0.7 * Math.sin(E)).toBeCloseTo(1.2, 10);
    expect(ellipsePosition(o.a, o.e, Math.PI, 0).r).toBeCloseTo(o.ra, 0);
  });
  it("uniform-planet field: 9.82 N/kg at the surface, half inside at R/2, a quarter at 2R, zero at the center", () => {
    const { M, R } = PLANETS.earth;
    const gs = fieldAt(M, R, R);
    expect(gs).toBeCloseTo(9.82, 2);
    expect(fieldAt(M, R, R / 2) / gs).toBeCloseTo(0.5);
    expect(fieldAt(M, R, 2 * R) / gs).toBeCloseTo(0.25);
    expect(fieldAt(M, R, 0)).toBe(0);
    expect(fieldAt(PLANETS.moon.M, PLANETS.moon.R, PLANETS.moon.R)).toBeCloseTo(1.62, 2);
  });
});
