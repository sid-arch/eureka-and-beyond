// Group p2 rotation simulations: angular kinematics on a wheel, belt drives, a massive pulley
// with a hanging mass, work and power from a torque, and a pivoted rod released from rest.
// The model math is in exported pure functions (tested in tests/sims-p2.test.ts).

import { useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type Params, type SimProps } from "../shell";
import { Arrow, EnergyBars, G, niceMax, RunControls, TAU, W, Wheel } from "./p2-common";

const pick = <T extends string>(p: Params | undefined, key: string, options: readonly T[], fallback: T): T =>
  typeof p?.[key] === "string" && (options as readonly string[]).includes(p[key] as string) ? (p[key] as T) : fallback;
const flag = (p: Params | undefined, key: string, fallback: boolean) => (typeof p?.[key] === "boolean" ? (p[key] as boolean) : fallback);

// ---------------------------------------------------------------------------
// Angular kinematics: a point on a spinning wheel
// ---------------------------------------------------------------------------

/** Angular motion with α(t) = α₀ + k·t (k = 0 is constant angular acceleration). Angles in rad. */
export function angularMotion(w0: number, a0: number, k: number, t: number) {
  return {
    theta: w0 * t + 0.5 * a0 * t * t + (k * t * t * t) / 6,
    omega: w0 + a0 * t + 0.5 * k * t * t,
    alpha: a0 + k * t,
  };
}

/** Linear quantities for a point at radius r: speed, tangential, centripetal and total acceleration. */
export function pointOnWheel(r: number, omega: number, alpha: number) {
  const at = r * alpha, ac = r * omega * omega;
  return { v: r * omega, at, ac, a: Math.hypot(at, ac) };
}

const T_MAX = 6;

export function RotationKinematics({ params }: SimProps) {
  const init = {
    profile: pick(params, "profile", ["constant", "changing"] as const, "constant"),
    w0: num(params, "w0", 0, -10, 10),
    alpha: num(params, "alpha", 2, -8, 8),
    k: num(params, "k", 1, -2, 4),
    r: num(params, "r", 0.3, 0.05, 0.5),
  };
  const [profile, setProfile] = useState(init.profile);
  const [w0, setW0] = useState(init.w0);
  const [a0, setA0] = useState(init.alpha);
  const [k, setK] = useState(init.k);
  const [r, setR] = useState(init.r);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const kk = profile === "changing" ? k : 0;
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= T_MAX) { setRunning(false); return T_MAX; } return n; }));
  const m = angularMotion(w0, a0, kk, t);
  const p = pointOnWheel(r, m.omega, m.alpha);
  const change = <V,>(fn: (v: V) => void) => (v: V) => { fn(v); setRunning(false); setT(0); };

  const H = 270, cx = 110, cy = 135, RP = 92;
  const rp = (r / 0.5) * RP;
  const th = m.theta;
  const px = cx + rp * Math.cos(th), py = cy - rp * Math.sin(th);
  // unit vectors on screen: tangent (direction of increasing θ) and inward radial
  const tx = -Math.sin(th), ty = -Math.cos(th);
  const ix = -Math.cos(th), iy = Math.sin(th);
  const cap = (v: number, s: number) => Math.max(-80, Math.min(80, v * s));
  const vL = cap(p.v, 14), atL = cap(p.at, 14), acL = cap(p.ac, 14);
  // graph of ω(t)
  const samples = Array.from({ length: 121 }, (_, i) => (i / 120) * T_MAX);
  const ws = samples.map((s) => angularMotion(w0, a0, kk, s).omega);
  const top = niceMax(Math.max(1, ...ws.map(Math.abs)));
  const neg = Math.min(...ws) < 0;
  const gx = scale(0, T_MAX, 262, W - 12), gy = scale(neg ? -top : 0, top, 236, 28);
  const curve = ws.map((w, i) => `${i ? "L" : "M"}${gx(samples[i]).toFixed(1)},${gy(w).toFixed(1)}`).join("");
  const shadeN = Math.max(1, Math.round((t / T_MAX) * 120));
  let area = `M${gx(0)},${gy(0)}`;
  for (let i = 0; i <= shadeN; i++) { const s = (i / shadeN) * t; area += ` L${gx(s).toFixed(1)},${gy(angularMotion(w0, a0, kk, s).omega).toFixed(1)}`; }
  area += ` L${gx(t)},${gy(0)} Z`;
  const rpm = (m.omega * 60) / TAU;

  return (
    <SimShell
      subject="physics"
      title="Angular kinematics on a wheel"
      onReset={() => { setProfile("constant"); setW0(0); setA0(2); setK(1); setR(0.3); setT(0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Wheel at t = ${fmt(t)} s: turned ${fmt(th, 2)} rad, ω = ${fmt(m.omega, 2)} rad/s, α = ${fmt(m.alpha, 2)} rad/s². A point ${fmt(r)} m from the axle moves at ${fmt(p.v, 2)} m/s with tangential acceleration ${fmt(p.at, 2)} and centripetal acceleration ${fmt(p.ac, 2)} m/s².`} className="block h-auto w-full select-none">
          <Wheel cx={cx} cy={cy} r={RP} angle={th} spokes={6} />
          <circle cx={cx} cy={cy} r={rp} fill="none" stroke="var(--muted)" strokeDasharray="3 4" />
          <Arrow x1={px} y1={py} x2={px + tx * vL} y2={py + ty * vL} color="var(--physics)" />
          <Arrow x1={px} y1={py} x2={px + tx * atL} y2={py + ty * atL} color="var(--chem)" width={2.5} />
          <Arrow x1={px} y1={py} x2={px + ix * acL} y2={py + iy * acL} color="var(--math)" width={2.5} />
          <Arrow x1={px} y1={py} x2={px + tx * atL + ix * acL} y2={py + ty * atL + iy * acL} color="var(--danger)" width={2} dashed />
          <circle cx={px} cy={py} r={6} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
          <g fontSize="12" fontWeight="600">
            <text x={8} y={18} fill="var(--physics)">v</text>
            <text x={24} y={18} fill="var(--chem)">aₜ</text>
            <text x={46} y={18} fill="var(--math)">a꜀</text>
            <text x={68} y={18} fill="var(--danger)">a total</text>
          </g>
          <path d={area} fill="var(--physics)" opacity={0.18} />
          <line x1={gx(0)} y1={gy(0)} x2={gx(T_MAX)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(neg ? -top : 0)} x2={gx(0)} y2={gy(top)} stroke="var(--muted)" />
          {[0, 2, 4, 6].map((v) => <text key={v} x={gx(v)} y={252} textAnchor="middle" fontSize="11" fill="var(--muted)">{v} s</text>)}
          <text x={gx(0) - 4} y={gy(top) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(top)}</text>
          {neg && <text x={gx(0) - 4} y={gy(-top) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(-top)}</text>}
          <text x={gx(0) + 4} y={20} fontSize="11" fill="var(--muted)">ω (rad/s); shaded area = Δθ</text>
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <circle cx={gx(t)} cy={gy(m.omega)} r={5} fill="var(--chem)" />
        </svg>
      }
      controls={
        <>
          <Segmented label="Angular acceleration" value={profile} options={[{ value: "constant", label: "Constant α" }, { value: "changing", label: "α = α₀ + kt" }]} onChange={change(setProfile)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Initial ω₀" value={w0} min={-10} max={10} step={0.5} unit="rad/s" onChange={change(setW0)} />
            <Slider label={profile === "changing" ? "α₀" : "α"} value={a0} min={-8} max={8} step={0.25} unit="rad/s²" onChange={change(setA0)} />
          </div>
          {profile === "changing" && <Slider label="k (rate α changes)" value={k} min={-2} max={4} step={0.25} unit="rad/s³" onChange={change(setK)} />}
          <Slider label="Point's distance from axle r" value={r} min={0.05} max={0.5} step={0.05} unit="m" onChange={setR} />
          <Slider label="Time" value={t} min={0} max={T_MAX} step={0.05} unit="s" onChange={(v) => { setRunning(false); setT(v); }} />
          <RunControls running={running} onToggle={() => { if (t >= T_MAX) setT(0); setRunning((x) => !x); }} onRestart={() => { setT(0); setRunning(false); }} restartLabel="Back to t = 0" />
        </>
      }
      readouts={[
        { label: "Angle turned θ", value: `${fmt(th, 2)} rad (${fmt(th / TAU, 2)} rev)` },
        { label: "Angular velocity ω", value: `${fmt(m.omega, 2)} rad/s (${fmt(rpm, 0)} rpm)`, emphasis: true },
        { label: "Angular acceleration α", value: `${fmt(m.alpha, 2)} rad/s²` },
        { label: "Arc length s = rθ", value: `${fmt(r * th, 2)} m` },
        { label: "Speed v = rω", value: `${fmt(p.v, 2)} m/s` },
        { label: "Tangential aₜ = rα", value: `${fmt(p.at, 2)} m/s²` },
        { label: "Centripetal a꜀ = rω²", value: `${fmt(p.ac, 2)} m/s²` },
        { label: "Total |a|", value: `${fmt(p.a, 2)} m/s²` },
      ]}
      assumptions={[
        "Rigid wheel turning about a fixed axle; counterclockwise is positive. Angles are in radians.",
        "Constant α: ω = ω₀ + αt and θ = ω₀t + ½αt². With α = α₀ + kt, integrating gives ω = ω₀ + α₀t + ½kt² and θ = ω₀t + ½α₀t² + kt³/6.",
        "A point at radius r has v = rω and aₜ = rα along the rim, plus a꜀ = rω² toward the axle; the total acceleration is their vector sum.",
        "Arrows are drawn to scale (14 px per m/s or m/s²) but capped at 80 px so they stay in view. The area under the ω–t graph is the angle turned.",
        "At high ω the drawn wheel can appear to turn slowly or backward (the strobe effect of the screen's frame rate); the numbers are exact.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Belt (or chain) drive: no-slip connection between two pulleys
// ---------------------------------------------------------------------------

/** Open-belt drive: same belt speed on both pulleys, r₁ω₁ = r₂ω₂; an optional wheel on the driven axle shares ω₂. */
export function beltDrive(r1: number, w1: number, r2: number, wheelR: number) {
  const v = r1 * w1;
  const w2 = v / r2;
  return { v, w2, ratio: r1 / r2, wheelV: wheelR * w2 };
}

export function BeltDrive({ params }: SimProps) {
  const init = { r1: num(params, "r1", 0.1, 0.03, 0.2), r2: num(params, "r2", 0.04, 0.03, 0.2), w1: num(params, "w1", 6, 0, 8), wheel: flag(params, "wheel", true), R: num(params, "wheelR", 0.35, 0.2, 0.4) };
  const [r1, setR1] = useState(init.r1);
  const [r2, setR2] = useState(init.r2);
  const [w1, setW1] = useState(init.w1);
  const [wheel, setWheel] = useState(init.wheel);
  const [R, setRR] = useState(init.R);
  const reduce = usePrefersReducedMotion();
  const [running, setRunning] = useState(!reduce);
  const [ang, setAng] = useState(0); // driver angle, rad (clockwise on screen)
  useAnimation(running, (dt) => setAng((a) => (a + w1 * dt) % (TAU * 1000)));
  const b = beltDrive(r1, w1, r2, R);
  const H = 270, S = 300; // px per meter
  const c1 = { x: 120, y: 135 }, c2 = { x: 320, y: 135 };
  const p1 = r1 * S, p2 = r2 * S, D = c2.x - c1.x;
  const beta = Math.acos((p1 - p2) / D);
  const pt = (c: { x: number; y: number }, rr: number, a: number) => [c.x + rr * Math.cos(a), c.y + rr * Math.sin(a)] as const;
  const [t1x, t1y] = pt(c1, p1, -beta), [t2x, t2y] = pt(c2, p2, -beta), [b2x, b2y] = pt(c2, p2, beta), [b1x, b1y] = pt(c1, p1, beta);
  const belt = `M${t1x},${t1y} L${t2x},${t2y} A${p2},${p2} 0 ${2 * beta > Math.PI ? 1 : 0} 1 ${b2x},${b2y} L${b1x},${b1y} A${p1},${p1} 0 ${2 * Math.PI - 2 * beta > Math.PI ? 1 : 0} 1 ${t1x},${t1y} Z`;
  const ang2 = (ang * r1) / r2;
  const sPx = ang * p1;
  const vArrow = Math.min(70, b.v * 60);
  const wArrow = Math.min(110, b.wheelV * 14);
  return (
    <SimShell
      subject="physics"
      title="Belt and chain drives"
      onReset={() => { setR1(0.1); setR2(0.04); setW1(6); setWheel(true); setRR(0.35); setAng(0); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Driving pulley radius ${fmt(r1)} m at ${fmt(w1)} rad/s; belt speed ${fmt(b.v, 2)} m/s; driven pulley radius ${fmt(r2)} m turns at ${fmt(b.w2, 2)} rad/s${wheel ? `; a ${fmt(R)} m wheel on the driven axle moves its rim at ${fmt(b.wheelV, 2)} m/s` : ""}.`} className="block h-auto w-full select-none">
          {wheel && <Wheel cx={c2.x} cy={c2.y} r={R * S} angle={-ang2} spokes={8} fill="none" stroke="var(--muted)" />}
          {wheel && <Arrow x1={c2.x} y1={c2.y - R * S} x2={c2.x + wArrow} y2={c2.y - R * S} color="var(--math)" />}
          <Wheel cx={c1.x} cy={c1.y} r={p1} angle={-ang} spokes={3} />
          <Wheel cx={c2.x} cy={c2.y} r={p2} angle={-ang2} spokes={3} fill="var(--chem-soft)" stroke="var(--chem)" />
          <path d={belt} fill="none" stroke="var(--ink)" strokeWidth={4} strokeDasharray="9 7" strokeDashoffset={-sPx} strokeLinejoin="round" />
          <Arrow x1={(t1x + t2x) / 2 - vArrow / 2} y1={Math.min(t1y, t2y) - 14} x2={(t1x + t2x) / 2 + vArrow / 2} y2={Math.min(t1y, t2y) - 14 + ((t2y - t1y) / D) * vArrow} color="var(--physics)" />
          <text x={c1.x} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--physics)">driver ω₁ = {fmt(w1, 1)}</text>
          <text x={c2.x} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--chem)">driven ω₂ = {fmt(b.w2, 1)} rad/s</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Driver radius r₁" value={r1} min={0.03} max={0.2} step={0.01} unit="m" onChange={setR1} />
            <Slider label="Driven radius r₂" value={r2} min={0.03} max={0.2} step={0.01} unit="m" onChange={setR2} />
          </div>
          <Slider label="Driver ω₁" value={w1} min={0} max={8} step={0.25} unit="rad/s" onChange={setW1} />
          <Segmented label="Wheel on the driven axle (a bicycle)" value={wheel ? "on" : "off"} options={[{ value: "on", label: "Show wheel" }, { value: "off", label: "Hide" }]} onChange={(v) => setWheel(v === "on")} />
          {wheel && <Slider label="Wheel radius" value={R} min={0.2} max={0.4} step={0.01} unit="m" onChange={setRR} />}
          <RunControls running={running} onToggle={() => setRunning((x) => !x)} onRestart={() => setAng(0)} restartLabel="Reset marks" />
        </>
      }
      readouts={[
        { label: "Belt speed v = r₁ω₁", value: `${fmt(b.v, 3)} m/s` },
        { label: "Driven ω₂ = r₁ω₁/r₂", value: `${fmt(b.w2, 2)} rad/s`, emphasis: true },
        { label: "Speed ratio ω₂/ω₁", value: `${fmt(b.ratio, 2)}` },
        { label: "Driven rpm", value: `${fmt((b.w2 * 60) / TAU, 0)} rpm` },
        ...(wheel ? [{ label: "Wheel rim speed Rω₂", value: `${fmt(b.wheelV, 2)} m/s` }] : []),
      ]}
      assumptions={[
        "The belt doesn't slip or stretch, so every part of it moves at one speed v, and each pulley's rim matches it: v = r₁ω₁ = r₂ω₂.",
        "Both pulleys of an open belt turn the same way. The wheel is fixed to the driven axle, so it shares ω₂ and its rim moves at Rω₂ (the bike's speed if the tire doesn't slip).",
        "Pulleys are drawn to scale (300 px per meter); the blue arrow shows belt speed, the purple arrow the wheel's rim speed.",
        "Fast pulleys can look like they turn slowly or backward on screen (frame-rate strobing); the readouts are exact.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Massive pulley with a hanging mass
// ---------------------------------------------------------------------------

/** Mass m hangs from a rope wrapped on a pulley of mass M, radius R and I = βMR². */
export function pulleyDrop(m: number, M: number, R: number, beta: number, g = G) {
  const I = beta * M * R * R;
  const a = (m * g) / (m + I / (R * R));
  return { I, a, alpha: a / R, T: m * (g - a) };
}

const DROP = 1.5;

export function PulleyDrop({ params }: SimProps) {
  const init = { m: num(params, "m", 2, 0.1, 5), M: num(params, "M", 4, 0, 10), R: num(params, "R", 0.1, 0.05, 0.3), shape: pick(params, "shape", ["disk", "hoop"] as const, "disk") };
  const [m, setM] = useState(init.m);
  const [M, setMM] = useState(init.M);
  const [R, setR] = useState(init.R);
  const [shape, setShape] = useState(init.shape);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const beta = shape === "hoop" ? 1 : 0.5;
  const p = pulleyDrop(m, M, R, beta);
  const tEnd = Math.sqrt((2 * DROP) / p.a);
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= tEnd) { setRunning(false); return tEnd; } return n; }));
  const tt = Math.min(t, tEnd);
  const y = 0.5 * p.a * tt * tt, v = p.a * tt, w = v / R;
  const U = m * G * (DROP - y), Klin = 0.5 * m * v * v, Krot = 0.5 * p.I * w * w;
  const change = <V,>(fn: (v: V) => void) => (val: V) => { fn(val); setRunning(false); setT(0); };
  const H = 300, cx = 130, cy = 70, RP = R * 200, PXM = 100;
  const side = 22 + m * 5;
  const ropeX = cx + RP;
  const blockTop = cy + 30 + y * PXM;
  return (
    <SimShell
      subject="physics"
      title="Pulley with a hanging mass"
      onReset={() => { setM(2); setMM(4); setR(0.1); setShape("disk"); setT(0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(m)} kg mass hangs from a ${fmt(M)} kg ${shape} pulley of radius ${fmt(R)} m. It accelerates at ${fmt(p.a, 2)} m/s² with rope tension ${fmt(p.T, 2)} N; the pulley's angular acceleration is ${fmt(p.alpha, 1)} rad/s². After falling ${fmt(y, 2)} m: kinetic ${fmt(Klin, 1)} J, rotational ${fmt(Krot, 1)} J.`} className="block h-auto w-full select-none">
          <line x1={cx} y1={8} x2={cx} y2={cy} stroke="var(--muted)" strokeWidth={4} />
          <line x1={cx - 40} y1={8} x2={cx + 40} y2={8} stroke="var(--muted)" strokeWidth={4} />
          <line x1={ropeX} y1={cy} x2={ropeX} y2={blockTop} stroke="var(--ink)" strokeWidth={2} />
          <Wheel cx={cx} cy={cy} r={Math.max(6, RP)} angle={-y / R} spokes={shape === "hoop" ? 4 : 3} hoop={shape === "hoop"} fill="var(--physics-soft)" />
          <rect x={ropeX - side / 2} y={blockTop} width={side} height={side} rx={3} fill="var(--chem)" />
          <text x={ropeX} y={blockTop + side / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{fmt(m, 1)}</text>
          <line x1={20} y1={cy + 30 + DROP * PXM + side + 2} x2={250} y2={cy + 30 + DROP * PXM + side + 2} stroke="var(--line)" strokeWidth={3} />
          <Arrow x1={ropeX + side / 2 + 10} y1={blockTop + side / 2} x2={ropeX + side / 2 + 10} y2={blockTop + side / 2 + Math.min(60, p.a * 6)} color="var(--danger)" />
          <text x={ropeX + side / 2 + 16} y={blockTop + side / 2 + 14} fontSize="12" fill="var(--danger)">a</text>
          <EnergyBars x={300} y0={40} height={190} max={m * G * DROP} total={m * G * DROP} bars={[{ label: "U", value: U, color: "var(--math)" }, { label: "K mass", value: Klin, color: "var(--chem)" }, { label: "K pulley", value: Krot, color: "var(--physics)" }]} />
          <text x={300} y={20} fontSize="11" fill="var(--muted)">energy (J), drop of {DROP} m</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Pulley shape" value={shape} options={[{ value: "disk", label: "Solid disk (½MR²)" }, { value: "hoop", label: "Hoop (MR²)" }]} onChange={change(setShape)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Hanging mass m" value={m} min={0.1} max={5} step={0.1} unit="kg" onChange={change(setM)} />
            <Slider label="Pulley mass M" value={M} min={0} max={10} step={0.5} unit="kg" onChange={change(setMM)} />
          </div>
          <Slider label="Pulley radius R" value={R} min={0.05} max={0.3} step={0.01} unit="m" onChange={change(setR)} />
          <RunControls running={running} playLabel={t > 0 && t < tEnd ? "Resume" : "Release"} onToggle={() => { if (t >= tEnd) setT(0); setRunning((x) => !x); }} onRestart={() => { setT(0); setRunning(false); }} />
        </>
      }
      readouts={[
        { label: "Acceleration a", value: `${fmt(p.a, 2)} m/s²`, emphasis: true },
        { label: "Angular accel. α = a/R", value: `${fmt(p.alpha, 1)} rad/s²` },
        { label: "Rope tension T", value: `${fmt(p.T, 2)} N` },
        { label: "Pulley I", value: `${fmt(p.I, 4)} kg·m²` },
        { label: "Speed v, ω now", value: `${fmt(v, 2)} m/s, ${fmt(w, 1)} rad/s` },
        { label: "Power into pulley TRω", value: `${fmt(p.T * R * w, 1)} W` },
        { label: "Work by rope on pulley TRΔθ", value: `${fmt(p.T * y, 2)} J` },
        { label: "Time to fall 1.5 m", value: `${fmt(tEnd, 2)} s` },
      ]}
      assumptions={[
        "Massless rope that doesn't slip, so a = Rα; frictionless axle; g = 9.8 m/s².",
        "Mass: mg − T = ma. Pulley: TR = Iα with I = ½MR² (disk) or MR² (hoop). Together: a = mg/(m + I/R²).",
        "For a disk or hoop I/R² is a fixed fraction of M, so the radius changes α and ω but not a, T or the energy split.",
        "Energy: the mass's lost potential energy mgΔy becomes ½mv² + ½Iω². The rope's torque does work TRΔθ on the pulley, equal to its ½Iω².",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Work, energy and power from a torque on a flywheel
// ---------------------------------------------------------------------------

export type TorqueProfile = "constant" | "rising" | "spring";

/** Applied torque at angle θ for a drive acting over 0 ≤ θ ≤ Θ (zero afterward). */
export function appliedTorque(profile: TorqueProfile, tau0: number, Th: number, th: number) {
  if (th < 0 || th > Th) return 0;
  if (profile === "rising") return (tau0 * th) / Th;
  if (profile === "spring") return tau0 * (1 - th / Th);
  return tau0;
}

/** Work by the applied torque from 0 to θ: the area under the τ–θ graph. */
export function appliedWork(profile: TorqueProfile, tau0: number, Th: number, th: number) {
  const x = Math.max(0, Math.min(th, Th));
  if (profile === "rising") return (tau0 * x * x) / (2 * Th);
  if (profile === "spring") return tau0 * (x - (x * x) / (2 * Th));
  return tau0 * x;
}

/** Advance a flywheel (I) under an applied torque and a constant friction torque that opposes rotation (ω ≥ 0). */
export function flywheelStep(s: { th: number; w: number }, dt: number, I: number, profile: TorqueProfile, tau0: number, Th: number, tauF: number, sub = 40) {
  let { th, w } = s;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    const ta = appliedTorque(profile, tau0, Th, th);
    if (w <= 0 && ta <= tauF) { w = 0; continue; }
    const a1 = (ta - tauF) / I;
    const wm = Math.max(0, w + 0.5 * h * a1);
    const a2 = (appliedTorque(profile, tau0, Th, th + 0.5 * h * wm) - tauF) / I;
    th += h * wm;
    w = Math.max(0, w + h * a2);
  }
  return { th, w };
}

export function TorqueWork({ params }: SimProps) {
  const init = {
    profile: pick(params, "profile", ["constant", "rising", "spring"] as const, "constant"),
    I: num(params, "I", 2, 0.5, 20),
    tau: num(params, "tau", 4, 0, 20),
    drive: num(params, "drive", 6, 0.5, 40),
    friction: num(params, "friction", 0.5, 0, 5),
    w0: num(params, "w0", 0, 0, 20),
  };
  const [profile, setProfile] = useState<TorqueProfile>(init.profile);
  const [I, setI] = useState(init.I);
  const [tau0, setTau0] = useState(init.tau);
  const [Th, setTh] = useState(init.drive);
  const [tauF, setTauF] = useState(init.friction);
  const [w0, setW0] = useState(init.w0);
  const [s, setS] = useState({ th: 0, w: init.w0, t: 0 });
  const [running, setRunning] = useState(false);
  const K0 = 0.5 * I * w0 * w0;
  const stopped = (st: { th: number; w: number }) => st.w <= 0 && appliedTorque(profile, tau0, Th, st.th) <= tauF;
  useAnimation(running, (dt) => setS((st) => {
    const n = flywheelStep(st, dt, I, profile, tau0, Th, tauF);
    const out = { ...n, t: st.t + dt };
    if ((stopped(n) && out.t > 0.1) || out.t > 60) setRunning(false);
    return out;
  }));
  const restart = () => { setS({ th: 0, w: w0, t: 0 }); setRunning(false); };
  const change = <V,>(fn: (v: V) => void) => (v: V) => { fn(v); setRunning(false); setS({ th: 0, w: w0, t: 0 }); };
  const changeW0 = (v: number) => { setW0(v); setRunning(false); setS({ th: 0, w: v, t: 0 }); };
  const Wapp = appliedWork(profile, tau0, Th, s.th);
  const heat = tauF * s.th;
  const K = 0.5 * I * s.w * s.w;
  const tauNow = appliedTorque(profile, tau0, Th, s.th);
  const Wtot = appliedWork(profile, tau0, Th, Th);
  const H = 300;
  const xMax = Math.max(Th * 1.5, 2);
  const gx = scale(0, xMax, 214, W - 12), yTop = niceMax(Math.max(tau0, tauF, 1));
  const gy = scale(-Math.max(tauF, yTop * 0.25), yTop, 250, 36);
  let curve = "";
  for (let i = 0; i <= 100; i++) { const x = (i / 100) * xMax; curve += `${i ? "L" : "M"}${gx(x).toFixed(1)},${gy(appliedTorque(profile, tau0, Th, x)).toFixed(1)}`; }
  const thC = Math.min(s.th, xMax);
  let area = `M${gx(0)},${gy(0)}`;
  const upto = Math.min(thC, Th);
  for (let i = 0; i <= 60; i++) { const x = (i / 60) * upto; area += ` L${gx(x).toFixed(1)},${gy(appliedTorque(profile, tau0, Th, x)).toFixed(1)}`; }
  area += ` L${gx(upto)},${gy(0)} Z`;
  const bmax = niceMax(Math.max(K0 + Wtot, 1));
  return (
    <SimShell
      subject="physics"
      title="Work and power from a torque"
      onReset={() => { setProfile("constant"); setI(2); setTau0(4); setTh(6); setTauF(0.5); setW0(0); setS({ th: 0, w: 0, t: 0 }); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Flywheel I = ${fmt(I)} kg·m² has turned ${fmt(s.th, 2)} rad and spins at ${fmt(s.w, 2)} rad/s. Applied torque has done ${fmt(Wapp, 1)} J of work, friction has turned ${fmt(heat, 1)} J into heat, and the rotational kinetic energy is ${fmt(K, 1)} J.`} className="block h-auto w-full select-none">
          <Wheel cx={95} cy={88} r={62} angle={s.th} spokes={5} />
          {tauNow > 0 && <text x={95} y={170} textAnchor="middle" fontSize="12" fill="var(--physics)">applied τ = {fmt(tauNow, 2)} N·m</text>}
          <EnergyBars x={22} y0={186} height={80} max={bmax} total={K0 + Wapp} bars={[{ label: "K₀ + W", value: K0 + Wapp, color: "var(--physics)" }, { label: "K now", value: K, color: "var(--math)" }, { label: "Heat", value: heat, color: "var(--chem)" }]} />
          <path d={area} fill="var(--physics)" opacity={0.22} />
          {tauF > 0 && <rect x={gx(0)} y={gy(0)} width={Math.max(0, gx(thC) - gx(0))} height={Math.max(0, gy(-tauF) - gy(0))} fill="var(--chem)" opacity={0.22} />}
          <line x1={gx(0)} y1={gy(0)} x2={gx(xMax)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(-Math.max(tauF, yTop * 0.25))} x2={gx(0)} y2={gy(yTop)} stroke="var(--muted)" />
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          {tauF > 0 && <line x1={gx(0)} y1={gy(-tauF)} x2={gx(xMax)} y2={gy(-tauF)} stroke="var(--chem)" strokeWidth={2} strokeDasharray="5 4" />}
          <line x1={gx(thC)} y1={gy(yTop)} x2={gx(thC)} y2={gy(-Math.max(tauF, yTop * 0.25))} stroke="var(--ink)" strokeDasharray="3 3" />
          <text x={gx(0) - 4} y={gy(yTop) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(yTop)}</text>
          <text x={gx(0) - 4} y={gy(0) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">0</text>
          <text x={gx(xMax)} y={gy(0) + 16} textAnchor="end" fontSize="11" fill="var(--muted)">θ = {fmt(xMax, 1)} rad</text>
          <text x={gx(0) + 2} y={22} fontSize="11" fill="var(--muted)">torque τ (N·m) vs angle θ (rad)</text>
          {tauF > 0 && <text x={gx(xMax)} y={gy(-tauF) + 14} textAnchor="end" fontSize="11" fill="var(--chem)">friction −{fmt(tauF, 2)}</text>}
          {s.th > xMax && <text x={gx(xMax)} y={gy(yTop) + 14} textAnchor="end" fontSize="11" fill="var(--muted)">θ beyond graph</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Applied torque" value={profile} options={[{ value: "constant", label: "Constant" }, { value: "rising", label: "Rising τ ∝ θ" }, { value: "spring", label: "Unwinding spring" }]} onChange={change(setProfile)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={profile === "constant" ? "Torque τ₀" : profile === "rising" ? "Final torque τ₀" : "Starting torque τ₀"} value={tau0} min={0} max={20} step={0.5} unit="N·m" onChange={change(setTau0)} />
            <Slider label="Acts through Θ" value={Th} min={0.5} max={40} step={0.05} unit="rad" onChange={change(setTh)} />
            <Slider label="Rotational inertia I" value={I} min={0.5} max={20} step={0.5} unit="kg·m²" onChange={change(setI)} />
            <Slider label="Friction torque" value={tauF} min={0} max={5} step={0.1} unit="N·m" onChange={change(setTauF)} />
          </div>
          <Slider label="Starting ω₀" value={w0} min={0} max={20} step={0.5} unit="rad/s" onChange={changeW0} />
          <RunControls running={running} playLabel={s.t > 0 ? "Resume" : "Start"} onToggle={() => { if (stopped(s) && s.t > 0) restart(); else setRunning((x) => !x); }} onRestart={restart} />
        </>
      }
      readouts={[
        { label: "Angle turned θ", value: `${fmt(s.th, 2)} rad (${fmt(s.th / TAU, 2)} rev)` },
        { label: "Angular speed ω", value: `${fmt(s.w, 2)} rad/s` },
        { label: "Work by applied torque", value: `${fmt(Wapp, 2)} J`, emphasis: true },
        { label: "Rotational KE ½Iω²", value: `${fmt(K, 2)} J`, emphasis: true },
        { label: "Heat from friction τ_f θ", value: `${fmt(heat, 2)} J` },
        { label: "Power in now τω", value: `${fmt(tauNow * s.w, 2)} W` },
        { label: "Total work available", value: `${fmt(Wtot, 2)} J over Θ` },
        { label: "Check K₀ + W − heat", value: `${fmt(K0 + Wapp - heat, 2)} J` },
      ]}
      assumptions={[
        "Rigid flywheel on a fixed axle. The applied torque acts only for 0 ≤ θ ≤ Θ: constant τ₀, rising linearly to τ₀ (τ = τ₀θ/Θ), or an unwinding torsion spring (τ = κ(Θ − θ) with κ = τ₀/Θ, which stores ½κΘ² = ½τ₀Θ).",
        "Work is the area under the τ–θ graph, W = ∫τ dθ (τΔθ when constant); power is P = τω.",
        "Friction is a constant torque opposing the spin; it turns τ_f θ of energy into heat. Work–energy theorem: ½Iω² = K₀ + W − τ_f θ.",
        "The motion is integrated numerically in small steps; the last readout should match ½Iω² to within rounding.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Pivoted rod released from rest (physical pendulum)
// ---------------------------------------------------------------------------

/** Uniform rod (mass M, length L) pivoted a distance d from its center. */
export function pivotedRod(M: number, L: number, d: number, theta0: number, g = G) {
  const I = (M * L * L) / 12 + M * d * d;
  const alpha0 = (M * g * d * Math.sin(theta0)) / I;
  const tipR = L / 2 + d;
  const wBottom = Math.sqrt((2 * M * g * d * (1 - Math.cos(theta0))) / I);
  const period = d > 0 ? TAU * Math.sqrt(I / (M * g * d)) : Infinity;
  return { I, alpha0, tipR, tipAt0: alpha0 * tipR, wBottom, vTipBottom: wBottom * tipR, period };
}

/** RK4 step for θ'' = −(Mgd/I) sin θ. */
export function rodStep(th: number, w: number, k: number, dt: number) {
  const f = (x: number) => -k * Math.sin(x);
  const k1t = w, k1w = f(th);
  const k2t = w + 0.5 * dt * k1w, k2w = f(th + 0.5 * dt * k1t);
  const k3t = w + 0.5 * dt * k2w, k3w = f(th + 0.5 * dt * k2t);
  const k4t = w + dt * k3w, k4w = f(th + dt * k3t);
  return { th: th + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t), w: w + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w) };
}

export function PivotedRod({ params }: SimProps) {
  const init = { M: num(params, "M", 2, 0.5, 5), L: num(params, "L", 1.5, 0.5, 2), d: num(params, "d", 0.75, 0, 1), angle: num(params, "angle", 90, 10, 170), ball: flag(params, "ball", true) };
  const [M, setM] = useState(init.M);
  const [L, setL] = useState(init.L);
  const [dRaw, setD] = useState(init.d);
  const [ang, setAng] = useState(init.angle);
  const [ball, setBall] = useState(init.ball);
  const d = Math.min(dRaw, L / 2);
  const th0 = (ang * Math.PI) / 180;
  const [s, setS] = useState({ th: th0, w: 0, t: 0 });
  const [running, setRunning] = useState(false);
  const r = pivotedRod(M, L, d, th0);
  const k = (M * G * d) / r.I;
  useAnimation(running, (dt) => setS((st) => {
    let { th, w } = st;
    const n = 10;
    for (let i = 0; i < n; i++) ({ th, w } = rodStep(th, w, k, dt / n));
    return { th, w, t: st.t + dt };
  }));
  const restart = (a = th0) => { setS({ th: a, w: 0, t: 0 }); setRunning(false); };
  const change = (fn: (v: number) => void, isAngle = false) => (v: number) => { fn(v); setRunning(false); setS({ th: isAngle ? (v * Math.PI) / 180 : th0, w: 0, t: 0 }); };
  const H = 300, px = 210, py = 120, S = 65;
  const ux = Math.sin(s.th), uy = Math.cos(s.th);
  const far = d + L / 2, near = L / 2 - d;
  const ex = px + ux * far * S, ey = py + uy * far * S, nx = px - ux * near * S, ny = py - uy * near * S;
  const cmx = px + ux * d * S, cmy = py + uy * d * S;
  const U = M * G * d * (1 - Math.cos(s.th)), K = 0.5 * r.I * s.w * s.w, E = M * G * d * (1 - Math.cos(th0));
  // free-fall ball released beside the far tip
  const bx0 = px + Math.sin(th0) * far * S + 14, by0 = py + Math.cos(th0) * far * S;
  const by = by0 + 0.5 * G * s.t * s.t * S;
  const alphaNow = -k * Math.sin(s.th);
  return (
    <SimShell
      subject="physics"
      title="Pivoted rod released from rest"
      onReset={() => { setM(2); setL(1.5); setD(0.75); setAng(90); setBall(true); setS({ th: Math.PI / 2, w: 0, t: 0 }); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(L)} m, ${fmt(M)} kg rod pivoted ${fmt(d, 2)} m from its center, released ${fmt(ang)}° from hanging straight down. I = ${fmt(r.I, 3)} kg·m², initial α = ${fmt(r.alpha0, 2)} rad/s², far tip's initial tangential acceleration ${fmt(r.tipAt0 / G, 2)} g. Now at ${fmt((s.th * 180) / Math.PI, 0)}° with ω = ${fmt(s.w, 2)} rad/s.`} className="block h-auto w-full select-none">
          <line x1={px} y1={py} x2={px} y2={py + 2.1 * S} stroke="var(--line)" strokeDasharray="4 4" />
          <line x1={nx} y1={ny} x2={ex} y2={ey} stroke="var(--physics)" strokeWidth={10} strokeLinecap="round" />
          <circle cx={cmx} cy={cmy} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
          <circle cx={px} cy={py} r={6} fill="var(--ink)" />
          <path d={`M${px - 12},${py - 16} L${px + 12},${py - 16} L${px},${py} Z`} fill="var(--muted)" />
          {d > 0 && Math.abs(alphaNow) > 1e-6 && <Arrow x1={cmx} y1={cmy} x2={cmx} y2={cmy + 40} color="var(--danger)" width={2.5} />}
          {d > 0 && <text x={cmx + 8} y={cmy + 36} fontSize="12" fill="var(--danger)">Mg</text>}
          {ball && by < H + 20 && <circle cx={bx0} cy={by} r={7} fill="var(--chem)" />}
          <EnergyBars x={370} y0={50} height={190} max={Math.max(E, 1e-6) * 1.05} total={E} bars={[{ label: "U", value: U, color: "var(--math)" }, { label: "K", value: K, color: "var(--physics)" }]} />
          <text x={362} y={30} fontSize="11" fill="var(--muted)">energy (J)</text>
          {ball && <text x={10} y={H - 12} fontSize="11" fill="var(--chem)">orange ball: dropped beside the tip, falls at g</text>}
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Rod length L" value={L} min={0.5} max={2} step={0.05} unit="m" onChange={(v) => { setL(v); setRunning(false); setS({ th: th0, w: 0, t: 0 }); }} />
            <Slider label="Rod mass M" value={M} min={0.5} max={5} step={0.5} unit="kg" onChange={change(setM)} />
          </div>
          <Slider label="Pivot distance from center d" value={d} min={0} max={L / 2} step={0.05} unit="m" onChange={change(setD)} format={(v) => (Math.abs(v - L / 2) < 1e-9 ? `${fmt(v, 2)} (end)` : v === 0 ? "0 (center)" : fmt(v, 2))} />
          <Slider label="Release angle from vertical" value={ang} min={10} max={170} step={5} unit="°" onChange={change(setAng, true)} />
          <Segmented label="Comparison ball" value={ball ? "on" : "off"} options={[{ value: "on", label: "Drop a ball" }, { value: "off", label: "Hide" }]} onChange={(v) => setBall(v === "on")} />
          <RunControls running={running} playLabel={s.t > 0 ? "Resume" : "Release"} onToggle={() => setRunning((x) => !x)} onRestart={() => restart()} />
        </>
      }
      readouts={[
        { label: "I = ML²/12 + Md²", value: `${fmt(r.I, 3)} kg·m²` },
        { label: "α at release", value: `${fmt(r.alpha0, 2)} rad/s²`, emphasis: true },
        { label: "Far tip's aₜ at release", value: `${fmt(r.tipAt0, 2)} m/s² (${fmt(r.tipAt0 / G, 2)} g)` },
        { label: "ω at the bottom", value: `${fmt(r.wBottom, 2)} rad/s` },
        { label: "Tip speed at the bottom", value: `${fmt(r.vTipBottom, 2)} m/s` },
        { label: "Small-swing period", value: Number.isFinite(r.period) ? `${fmt(r.period, 2)} s` : "— (balanced)" },
        { label: "Angle, ω now", value: `${fmt((s.th * 180) / Math.PI, 0)}°, ${fmt(s.w, 2)} rad/s` },
        { label: "U + K now", value: `${fmt(U + K, 2)} J` },
      ]}
      assumptions={[
        "Uniform rod, frictionless pivot, no air drag, g = 9.8 m/s². Angles are measured from hanging straight down.",
        "Parallel-axis theorem: I = ML²/12 + Md². Gravity acts at the center of mass, so its torque is Mgd sin θ and α = Mgd sin θ / I.",
        "Energy: the center of mass drops d(1 − cos θ₀), so ½Iω² = Mgd(1 − cos θ₀) at the bottom. The motion is integrated numerically (RK4).",
        "For a rod pivoted at its end and released horizontally, the far tip starts with aₜ = 3g/2, faster than the free-falling ball.",
      ]}
    />
  );
}
