// Group p2 angular-momentum and rotational-inertia simulations: angular impulse on a disk,
// conservation with a spinning skater or merry-go-round, a clay–rod collision, the cross
// products r × F and r × p in a 3D view, and rotational inertia built from mass elements.
// The model math is in exported pure functions (tested in tests/sims-p2.test.ts).

import { useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type Params, type SimProps } from "../shell";
import { Arrow, G, niceMax, RunControls, TAU, W, Wheel } from "./p2-common";

const pick = <T extends string>(p: Params | undefined, key: string, options: readonly T[], fallback: T): T =>
  typeof p?.[key] === "string" && (options as readonly string[]).includes(p[key] as string) ? (p[key] as T) : fallback;

// ---------------------------------------------------------------------------
// Angular impulse: a torque pulse on a disk
// ---------------------------------------------------------------------------

export type PulseShape = "pulse" | "triangle";
export const PULSE_START = 0.5;

/** Torque at time t for a pulse of peak τ₀ lasting Δt that starts at PULSE_START. */
export function torquePulse(shape: PulseShape, tau0: number, dur: number, t: number) {
  const u = t - PULSE_START;
  if (u < 0 || u > dur) return 0;
  if (shape === "triangle") return tau0 * (1 - Math.abs((2 * u) / dur - 1));
  return tau0;
}

/** Angular impulse ∫τ dt from 0 to t (= ΔL). */
export function angularImpulse(shape: PulseShape, tau0: number, dur: number, t: number) {
  const u = Math.max(0, Math.min(t - PULSE_START, dur));
  if (shape === "pulse") return tau0 * u;
  const half = dur / 2;
  if (u <= half) return (tau0 * u * u) / dur; // ∫ 2τ₀u/dur du
  const rest = dur - u;
  return (tau0 * dur) / 2 - (tau0 * rest * rest) / dur;
}

const IMP_T = 6;

export function AngularImpulse({ params }: SimProps) {
  const init = { shape: pick(params, "shape", ["pulse", "triangle"] as const, "pulse"), tau: num(params, "tau", 5, -10, 10), dur: num(params, "dur", 2, 0.5, 4), I: num(params, "I", 0.5, 0.2, 5), w0: num(params, "w0", 0, -10, 10) };
  const [shape, setShape] = useState<PulseShape>(init.shape);
  const [tau0, setTau0] = useState(init.tau);
  const [dur, setDur] = useState(init.dur);
  const [I, setI] = useState(init.I);
  const [w0, setW0] = useState(init.w0);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= IMP_T) { setRunning(false); return IMP_T; } return n; }));
  const change = <V,>(fn: (v: V) => void) => (v: V) => { fn(v); setRunning(false); setT(0); };
  const L0 = I * w0;
  const J = angularImpulse(shape, tau0, dur, t);
  const L = L0 + J, w = L / I;
  const Jtot = angularImpulse(shape, tau0, dur, PULSE_START + dur);
  // angle turned: integrate ω(t) numerically (trapezoid)
  let th = 0;
  const n = 200;
  for (let i = 0; i < n; i++) { const a = (i / n) * t, b = ((i + 1) / n) * t; th += ((L0 + angularImpulse(shape, tau0, dur, a) + L0 + angularImpulse(shape, tau0, dur, b)) / (2 * I)) * (b - a); }
  const H = 290;
  const gx = scale(0, IMP_T, 212, W - 12);
  const tTop = niceMax(Math.max(Math.abs(tau0), 1));
  const gyT = scale(-tTop, tTop, 128, 28);
  const Lmax = niceMax(Math.max(Math.abs(L0), Math.abs(L0 + Jtot), 1));
  const gyL = scale(-Lmax, Lmax, 262, 162);
  const ts = Array.from({ length: 241 }, (_, i) => (i / 240) * IMP_T);
  const tauPath = ts.map((s, i) => `${i ? "L" : "M"}${gx(s).toFixed(1)},${gyT(torquePulse(shape, tau0, dur, s)).toFixed(1)}`).join("");
  const LPath = ts.map((s, i) => `${i ? "L" : "M"}${gx(s).toFixed(1)},${gyL(L0 + angularImpulse(shape, tau0, dur, s)).toFixed(1)}`).join("");
  const shadeTs = ts.filter((s) => s <= t).concat([t]);
  const shade = `M${gx(0)},${gyT(0)} ` + shadeTs.map((s) => `L${gx(s).toFixed(1)},${gyT(torquePulse(shape, tau0, dur, s)).toFixed(1)}`).join(" ") + ` L${gx(t)},${gyT(0)} Z`;
  const tauNow = torquePulse(shape, tau0, dur, t);
  return (
    <SimShell
      subject="physics"
      title="Angular impulse on a disk"
      onReset={() => { setShape("pulse"); setTau0(5); setDur(2); setI(0.5); setW0(0); setT(0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${shape === "pulse" ? "constant" : "triangular"} torque pulse peaking at ${fmt(tau0)} N·m for ${fmt(dur)} s acts on a disk with I = ${fmt(I)} kg·m². At t = ${fmt(t)} s the angular impulse so far is ${fmt(J, 2)} N·m·s, so L = ${fmt(L, 2)} kg·m²/s and ω = ${fmt(w, 2)} rad/s.`} className="block h-auto w-full select-none">
          <Wheel cx={95} cy={130} r={70} angle={th} spokes={4} />
          {tauNow !== 0 && <Arrow x1={95 + 70 * 0.7} y1={130 + 70 * 0.7 * (tauNow > 0 ? 1 : -1)} x2={95 + 70 * 0.7 + 30} y2={130 + 70 * 0.7 * (tauNow > 0 ? 1 : -1) - 30 * (tauNow > 0 ? 1 : -1)} color="var(--danger)" />}
          {tauNow !== 0 && <text x={95} y={225} textAnchor="middle" fontSize="12" fill="var(--danger)">torque on: {fmt(tauNow, 2)} N·m</text>}
          <text x={95} y={245} textAnchor="middle" fontSize="12" fill="var(--muted)">ω = {fmt(w, 2)} rad/s</text>
          <path d={shade} fill="var(--danger)" opacity={0.2} />
          <line x1={gx(0)} y1={gyT(0)} x2={gx(IMP_T)} y2={gyT(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gyT(-tTop)} x2={gx(0)} y2={gyT(tTop)} stroke="var(--muted)" />
          <path d={tauPath} fill="none" stroke="var(--danger)" strokeWidth={2.5} />
          <text x={gx(0) + 4} y={20} fontSize="11" fill="var(--muted)">torque τ (N·m); shaded area = ∫τ dt</text>
          <text x={gx(0) - 4} y={gyT(tTop) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(tTop)}</text>
          <text x={gx(0) - 4} y={gyT(-tTop) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(-tTop)}</text>
          <line x1={gx(0)} y1={gyL(0)} x2={gx(IMP_T)} y2={gyL(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gyL(-Lmax)} x2={gx(0)} y2={gyL(Lmax)} stroke="var(--muted)" />
          <path d={LPath} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <text x={gx(0) + 4} y={154} fontSize="11" fill="var(--muted)">angular momentum L (kg·m²/s)</text>
          <text x={gx(0) - 4} y={gyL(Lmax) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(Lmax)}</text>
          <text x={gx(0) - 4} y={gyL(-Lmax) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(-Lmax)}</text>
          {[0, 2, 4, 6].map((v) => <text key={v} x={gx(v)} y={280} textAnchor="middle" fontSize="11" fill="var(--muted)">{v} s</text>)}
          <line x1={gx(t)} y1={24} x2={gx(t)} y2={264} stroke="var(--ink)" strokeDasharray="3 3" />
          <circle cx={gx(t)} cy={gyL(L)} r={5} fill="var(--physics)" />
        </svg>
      }
      controls={
        <>
          <Segmented label="Torque pulse" value={shape} options={[{ value: "pulse", label: "Constant" }, { value: "triangle", label: "Triangle" }]} onChange={change(setShape)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Peak torque τ₀" value={tau0} min={-10} max={10} step={0.5} unit="N·m" onChange={change(setTau0)} />
            <Slider label="Duration Δt" value={dur} min={0.5} max={4} step={0.25} unit="s" onChange={change(setDur)} />
            <Slider label="Disk inertia I" value={I} min={0.2} max={5} step={0.1} unit="kg·m²" onChange={change(setI)} />
            <Slider label="Starting ω₀" value={w0} min={-10} max={10} step={0.5} unit="rad/s" onChange={change(setW0)} />
          </div>
          <Slider label="Time" value={t} min={0} max={IMP_T} step={0.05} unit="s" onChange={(v) => { setRunning(false); setT(v); }} />
          <RunControls running={running} onToggle={() => { if (t >= IMP_T) setT(0); setRunning((x) => !x); }} onRestart={() => { setT(0); setRunning(false); }} restartLabel="Back to t = 0" />
        </>
      }
      readouts={[
        { label: "Impulse so far ∫τ dt", value: `${fmt(J, 2)} N·m·s` },
        { label: "Total impulse of the pulse", value: `${fmt(Jtot, 2)} N·m·s` },
        { label: "L = L₀ + ∫τ dt", value: `${fmt(L, 2)} kg·m²/s`, emphasis: true },
        { label: "ω = L/I", value: `${fmt(w, 2)} rad/s` },
        { label: "Final ω after the pulse", value: `${fmt((L0 + Jtot) / I, 2)} rad/s` },
        { label: "Angle turned so far", value: `${fmt(th, 1)} rad` },
      ]}
      assumptions={[
        "A rigid disk on a frictionless axle; the only torque is the pulse. Counterclockwise is positive.",
        "Angular impulse–momentum theorem: ΔL = ∫τ dt, the signed area under the τ–t graph. A constant pulse gives τ₀Δt; a triangle gives ½τ₀Δt.",
        "L = Iω with fixed I, so ω changes only while the torque acts and stays constant afterward.",
        "The pulse starts at t = 0.5 s. At very high ω the drawn disk may look like it turns slowly (frame-rate strobing); the numbers are exact.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Conservation of angular momentum: skater and merry-go-round
// ---------------------------------------------------------------------------

/** No external torque: L is unchanged, so ω₂ = I₁ω₁/I₂, and K changes by the factor I₁/I₂. */
export function spinChange(I1: number, w1: number, I2: number) {
  const L = I1 * w1;
  const w2 = L / I2;
  return { L, w2, K1: 0.5 * I1 * w1 * w1, K2: 0.5 * I2 * w2 * w2 };
}

export const SKATER_BODY = 1.0; // kg·m², torso and legs about the spin axis

export function SpinConservation({ params }: SimProps) {
  const mode0 = pick(params, "mode", ["skater", "platform"] as const, "skater");
  const init = {
    hand: num(params, "hand", 2, 0.5, 5), r: num(params, "r", 0.85, 0.15, 0.9), w0: num(params, "w0", 2, 0.5, 4),
    Ip: num(params, "Ip", 200, 50, 400), child: num(params, "child", 40, 10, 80), rc: num(params, "rc", 2, 0.5, 2.5), wp: num(params, "wp", 1, 0.2, 3),
  };
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState(mode0);
  const [hand, setHand] = useState(init.hand);
  const [r, setR] = useState(init.r);
  const Isk = (h: number, rr: number) => SKATER_BODY + 2 * h * rr * rr;
  const [skRef, setSkRef] = useState({ I: Isk(init.hand, init.r), w: init.w0 }); // the state where L was set
  const [Ip, setIp] = useState(init.Ip);
  const [child, setChild] = useState(init.child);
  const [rc, setRc] = useState(init.rc);
  const [wp, setWp] = useState(init.wp);
  const [on, setOn] = useState(false);
  const [ang, setAng] = useState(0);
  const [running, setRunning] = useState(!reduce);
  const skater = mode === "skater";
  const I1 = skater ? skRef.I : Ip;
  const w1 = skater ? skRef.w : wp;
  const I2 = skater ? Isk(hand, r) : Ip + (on ? child * rc * rc : 0);
  const s = spinChange(I1, w1, I2);
  useAnimation(running, (dt) => setAng((a) => (a + s.w2 * dt) % (TAU * 1000)));
  const resetAll = () => { setMode(mode0); setHand(init.hand); setR(init.r); setSkRef({ I: Isk(init.hand, init.r), w: init.w0 }); setIp(init.Ip); setChild(init.child); setRc(init.rc); setWp(init.wp); setOn(false); setAng(0); };
  const H = 280, cx = 130, cy = 140;
  // Bars relative to the starting value
  const bars = [
    { label: "I", v: I2 / I1, color: "var(--math)" },
    { label: "ω", v: s.w2 / w1, color: "var(--physics)" },
    { label: "L", v: 1, color: "var(--success)" },
    { label: "K", v: s.K2 / s.K1, color: "var(--chem)" },
  ];
  const bmax = Math.max(2, ...bars.map((b) => b.v));
  const by = scale(0, bmax, 250, 40);
  const rot = (x: number, y: number) => [cx + x * Math.cos(-ang) - y * Math.sin(-ang), cy + x * Math.sin(-ang) + y * Math.cos(-ang)] as const;
  let figure;
  if (skater) {
    const S = 105; // px per m
    const [hx1, hy1] = rot(r * S, 0), [hx2, hy2] = rot(-r * S, 0);
    const hs = 6 + hand * 2;
    figure = (
      <g>
        <circle cx={cx} cy={cy} r={0.9 * S + 12} fill="none" stroke="var(--line)" strokeDasharray="3 5" />
        <line x1={hx1} y1={hy1} x2={hx2} y2={hy2} stroke="var(--physics)" strokeWidth={6} strokeLinecap="round" />
        <ellipse cx={cx} cy={cy} rx={26} ry={26} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={2.5} />
        {(() => { const [nx, ny] = rot(0, -22); return <circle cx={nx} cy={ny} r={7} fill="var(--physics)" />; })()}
        <circle cx={hx1} cy={hy1} r={hs} fill="var(--chem)" />
        <circle cx={hx2} cy={hy2} r={hs} fill="var(--chem)" />
        <text x={cx} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--muted)">top view: skater with {fmt(hand, 1)} kg in each hand</text>
      </g>
    );
  } else {
    const S = 48;
    const R = 2.5 * S;
    const spokes = [0, 1, 2, 3, 4, 5].map((k) => { const a = (k * Math.PI) / 3; const [x, y] = rot(R * Math.cos(a), R * Math.sin(a)); return <line key={k} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--physics)" strokeWidth={1.5} opacity={0.5} />; });
    const [kx, ky] = on ? rot(rc * S, 0) : [cx + R + 14, cy - R + 10];
    figure = (
      <g>
        <circle cx={cx} cy={cy} r={R} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={3} />
        {spokes}
        <circle cx={kx} cy={ky} r={6 + child / 10} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />
        <circle cx={cx} cy={cy} r={4} fill="var(--ink)" />
        <text x={cx} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--muted)">{on ? `child riding ${fmt(rc, 1)} m from the axis` : "child standing beside it"}</text>
      </g>
    );
  }
  return (
    <SimShell
      subject="physics"
      title="Conservation of angular momentum"
      onReset={resetAll}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${skater ? `Skater with hands ${fmt(r, 2)} m from the axis` : on ? `Merry-go-round with a ${fmt(child)} kg child ${fmt(rc, 1)} m out` : "Merry-go-round before the child steps on"}: I = ${fmt(I2, 2)} kg·m², ω = ${fmt(s.w2, 2)} rad/s, L = ${fmt(s.L, 2)} kg·m²/s (unchanged), kinetic energy ${fmt(s.K2, 1)} J compared with ${fmt(s.K1, 1)} J at the start.`} className="block h-auto w-full select-none">
          {figure}
          <text x={290} y={24} fontSize="11" fill="var(--muted)">compared with the start (1 = same)</text>
          <line x1={286} y1={by(1)} x2={470} y2={by(1)} stroke="var(--ink)" strokeDasharray="4 3" />
          <text x={470} y={by(1) - 4} textAnchor="end" fontSize="11" fill="var(--muted)">start</text>
          <line x1={286} y1={by(0)} x2={470} y2={by(0)} stroke="var(--muted)" />
          {bars.map((b, i) => (
            <g key={b.label}>
              <rect x={296 + i * 44} y={by(b.v)} width={32} height={Math.max(0, by(0) - by(b.v))} rx={3} fill={b.color} />
              <text x={312 + i * 44} y={268} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--muted)">{b.label}</text>
              <text x={312 + i * 44} y={by(b.v) - 5} textAnchor="middle" fontSize="11" fill="var(--ink)">×{fmt(b.v, 2)}</text>
            </g>
          ))}
        </svg>
      }
      controls={
        <>
          <Segmented label="System" value={mode} options={[{ value: "skater", label: "Spinning skater" }, { value: "platform", label: "Merry-go-round" }]} onChange={(v) => { setMode(v); setOn(false); }} />
          {skater ? (
            <>
              <Slider label="Hands' distance from axis" value={r} min={0.15} max={0.9} step={0.05} unit="m" onChange={setR} />
              <Slider label="Mass in each hand" value={hand} min={0.5} max={5} step={0.5} unit="kg" onChange={(v) => { setHand(v); setSkRef({ I: Isk(v, r), w: skRef.w }); }} />
              <Slider label="Spin when you set it" value={skRef.w} min={0.5} max={4} step={0.1} unit="rad/s" onChange={(v) => setSkRef({ I: Isk(hand, r), w: v })} />
              <p className="text-xs text-muted">Changing the hand mass or the spin starts a new run from the current arm position; moving the arms keeps L.</p>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Platform I" value={Ip} min={50} max={400} step={10} unit="kg·m²" onChange={(v) => { setIp(v); setOn(false); }} />
                <Slider label="Starting ω" value={wp} min={0.2} max={3} step={0.1} unit="rad/s" onChange={(v) => { setWp(v); setOn(false); }} />
                <Slider label="Child's mass" value={child} min={10} max={80} step={5} unit="kg" onChange={(v) => { setChild(v); setOn(false); }} />
                <Slider label="Child's distance" value={rc} min={0.5} max={2.5} step={0.1} unit="m" onChange={setRc} />
              </div>
              <Segmented label="Child" value={on ? "on" : "off"} options={[{ value: "off", label: "Beside it" }, { value: "on", label: "Steps on" }]} onChange={(v) => setOn(v === "on")} />
            </>
          )}
          <RunControls running={running} onToggle={() => setRunning((x) => !x)} onRestart={() => setAng(0)} restartLabel="Reset angle" />
        </>
      }
      readouts={[
        { label: "Rotational inertia I", value: `${fmt(I2, 2)} kg·m²` },
        { label: "Angular speed ω", value: `${fmt(s.w2, 2)} rad/s`, emphasis: true },
        { label: "Angular momentum L = Iω", value: `${fmt(s.L, 2)} kg·m²/s` },
        { label: "Kinetic energy ½Iω²", value: `${fmt(s.K2, 1)} J (start ${fmt(s.K1, 1)} J)` },
      ]}
      assumptions={[
        "No external torque about the vertical axis (frictionless ice or bearing), so L = Iω stays constant while I changes.",
        `Skater: body ${SKATER_BODY} kg·m² plus the two hand masses as point masses, I = ${SKATER_BODY} + 2mr²; the arms themselves are treated as massless.`,
        "Merry-go-round: the child steps on from rest straight down (no angular momentum of their own) and is a point mass, adding mr².",
        "Kinetic energy is not conserved: K = L²/(2I) rises when the skater pulls in (her muscles do work) and falls when the child steps on (friction at their feet turns it into heat).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Clay hits a pivoted rod and sticks
// ---------------------------------------------------------------------------

/** Clay (m, speed v) hits a rod (M, length L, pivoted at its top end) at distance d from the pivot and sticks. */
export function clayRod(m: number, v: number, M: number, L: number, d: number, g = G) {
  const Li = m * v * d;
  const I = (M * L * L) / 3 + m * d * d;
  const w = Li / I;
  const Ki = 0.5 * m * v * v, Kf = 0.5 * I * w * w;
  const pBefore = m * v, pAfter = (M * L / 2 + m * d) * w;
  const torqueArm = g * (M * L / 2 + m * d); // restoring torque per unit sin θ
  const c = 1 - Kf / torqueArm; // cos θmax
  return { Li, I, w, Ki, Kf, pBefore, pAfter, pivotImpulse: pAfter - pBefore, k: torqueArm / I, overTop: c < -1, maxAngle: c < -1 ? Infinity : Math.acos(Math.max(-1, Math.min(1, c))) };
}

export function RodCollision({ params }: SimProps) {
  const init = { m: num(params, "m", 0.05, 0.01, 0.5), v: num(params, "v", 10, 1, 20), M: num(params, "M", 0.6, 0.1, 2), L: num(params, "L", 1, 0.5, 2), d: num(params, "d", 1, 0.05, 2) };
  const [m, setM] = useState(init.m);
  const [v, setV] = useState(init.v);
  const [M, setMM] = useState(init.M);
  const [L, setL] = useState(init.L);
  const [dRaw, setD] = useState(init.d);
  const d = Math.min(dRaw, L);
  const c = clayRod(m, v, M, L, d);
  const APPROACH = 0.8;
  const [s, setS] = useState({ t: -APPROACH, th: 0, w: 0 });
  const [running, setRunning] = useState(false);
  useAnimation(running, (dt) => setS((st) => {
    let { t, th, w } = st;
    if (t < 0) {
      t += dt;
      if (t >= 0) { w = c.w; th = 0; }
      return { t, th, w };
    }
    const n = 10, h = dt / n;
    for (let i = 0; i < n; i++) {
      const f = (x: number) => -c.k * Math.sin(x);
      const k1t = w, k1w = f(th), k2t = w + 0.5 * h * k1w, k2w = f(th + 0.5 * h * k1t), k3t = w + 0.5 * h * k2w, k3w = f(th + 0.5 * h * k2t), k4t = w + h * k3w, k4w = f(th + h * k3t);
      th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t); w += (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    }
    return { t: t + dt, th, w };
  }));
  const restart = () => { setS({ t: -APPROACH, th: 0, w: 0 }); setRunning(false); };
  const change = (fn: (x: number) => void) => (x: number) => { fn(x); restart(); };
  const H = 290, px = 230, py = 34, S = 110;
  const ux = Math.sin(s.th), uy = Math.cos(s.th);
  const ex = px + ux * L * S, ey = py + uy * L * S;
  const hitY = py + d * S;
  const before = s.t < 0;
  const clayX = before ? px - 6 + (s.t / APPROACH) * 200 : px + ux * d * S - 6;
  const clayY = before ? hitY : py + uy * d * S;
  const sweet = (2 * L) / 3;
  return (
    <SimShell
      subject="physics"
      title="Clay hits a pivoted rod"
      onReset={() => { setM(0.05); setV(10); setMM(0.6); setL(1); setD(1); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(m, 2)} kg lump of clay at ${fmt(v)} m/s hits a ${fmt(M, 2)} kg, ${fmt(L, 2)} m rod ${fmt(d, 2)} m below its pivot and sticks. Angular momentum about the pivot ${fmt(c.Li, 3)} kg·m²/s before and after; the rod starts swinging at ${fmt(c.w, 2)} rad/s. Kinetic energy falls from ${fmt(c.Ki, 2)} J to ${fmt(c.Kf, 2)} J.`} className="block h-auto w-full select-none">
          <line x1={px - 40} y1={py - 10} x2={px + 40} y2={py - 10} stroke="var(--muted)" strokeWidth={4} />
          <line x1={px} y1={py} x2={px} y2={py + L * S + 10} stroke="var(--line)" strokeDasharray="4 4" />
          <line x1={px - 10} y1={py + sweet * S} x2={px + 10} y2={py + sweet * S} stroke="var(--success)" strokeWidth={2} />
          <text x={px + 14} y={py + sweet * S + 4} fontSize="11" fill="var(--success)">2L/3</text>
          <line x1={px} y1={py} x2={ex} y2={ey} stroke="var(--physics)" strokeWidth={9} strokeLinecap="round" />
          <circle cx={px} cy={py} r={6} fill="var(--ink)" />
          <circle cx={clayX} cy={clayY} r={6 + m * 14} fill="var(--chem)" />
          {before && <Arrow x1={clayX - 50} y1={clayY} x2={clayX - 14} y2={clayY} color="var(--chem)" />}
          <text x={14} y={H - 30} fontSize="12" fill="var(--muted)">{before ? `before: L = mvd = ${fmt(c.Li, 3)} kg·m²/s` : `after: L = Iω = ${fmt(c.I * c.w, 3)} kg·m²/s at impact`}</text>
          <text x={14} y={H - 12} fontSize="12" fill="var(--muted)">{c.overTop ? "enough energy to swing over the top" : `max swing ${fmt((c.maxAngle * 180) / Math.PI, 0)}°`}</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Clay mass m" value={m} min={0.01} max={0.5} step={0.01} unit="kg" onChange={change(setM)} />
            <Slider label="Clay speed v" value={v} min={1} max={20} step={0.5} unit="m/s" onChange={change(setV)} />
            <Slider label="Rod mass M" value={M} min={0.1} max={2} step={0.1} unit="kg" onChange={change(setMM)} />
            <Slider label="Rod length L" value={L} min={0.5} max={2} step={0.1} unit="m" onChange={change(setL)} />
          </div>
          <Slider label="Impact distance from pivot d" value={d} min={0.05} max={L} step={0.05} unit="m" onChange={change(setD)} />
          <RunControls running={running} playLabel={s.t > -APPROACH ? "Resume" : "Throw"} onToggle={() => setRunning((x) => !x)} onRestart={restart} />
        </>
      }
      readouts={[
        { label: "L before = mvd", value: `${fmt(c.Li, 3)} kg·m²/s` },
        { label: "I after = ML²/3 + md²", value: `${fmt(c.I, 3)} kg·m²` },
        { label: "ω just after", value: `${fmt(c.w, 3)} rad/s`, emphasis: true },
        { label: "Kinetic energy", value: `${fmt(c.Ki, 2)} → ${fmt(c.Kf, 2)} J (${fmt(100 * (1 - c.Kf / c.Ki), 0)}% lost)` },
        { label: "Linear momentum", value: `${fmt(c.pBefore, 3)} → ${fmt(c.pAfter, 3)} kg·m/s` },
        { label: "Impulse from pivot", value: `${fmt(c.pivotImpulse, 3)} N·s` },
      ]}
      assumptions={[
        "The collision is instantaneous and the clay sticks. The pivot can push on the rod, so linear momentum is not conserved, but the pivot force has no torque about the pivot, so angular momentum about it is: mvd = (ML²/3 + md²)ω.",
        "The pivot's impulse equals the change in linear momentum, (ML/2 + md)ω − mv. It is zero when d = 2L/3 (the center of percussion, the 'sweet spot'), for any clay mass.",
        "After the collision gravity (g = 9.8 m/s²) swings the rod and clay as a physical pendulum; the pivot is frictionless. The clay's approach is slowed down for display.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Cross products in 3D: τ = r × F and L = r × p
// ---------------------------------------------------------------------------

/** z-component of a × b for vectors in the xy-plane. */
export const crossZ = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;

/** Perpendicular distance from the origin to the line through r with direction b (the lever arm). */
export function leverArm(rx: number, ry: number, bx: number, by: number) {
  const b = Math.hypot(bx, by);
  return b === 0 ? 0 : Math.abs(crossZ(rx, ry, bx, by)) / b;
}

/** Oblique projection of a 3D point: azimuth φ about z, elevation e above the xy-plane. Returns screen offsets (y up). */
export function project(x: number, y: number, z: number, az: number, el: number) {
  const X = x * Math.cos(az) - y * Math.sin(az);
  const depth = x * Math.sin(az) + y * Math.cos(az);
  return { X, Y: z * Math.cos(el) + depth * Math.sin(el) };
}

export function CrossProduct3D({ params }: SimProps) {
  const init = {
    mode: pick(params, "mode", ["torque", "momentum"] as const, "torque"),
    rx: num(params, "rx", 1, -3, 3), ry: num(params, "ry", 2, -3, 3),
    bx: num(params, "Fx", num(params, "vx", 3, -8, 8), -8, 8), by: num(params, "Fy", num(params, "vy", 1, -8, 8), -8, 8),
    mass: num(params, "mass", 2, 0.5, 4), az: num(params, "az", 30, -180, 180), el: num(params, "el", 25, 5, 90),
  };
  const [mode, setMode] = useState(init.mode);
  const [rx, setRx] = useState(init.rx);
  const [ry, setRy] = useState(init.ry);
  const [bx, setBx] = useState(init.bx);
  const [by, setBy] = useState(init.by);
  const [mass, setMass] = useState(init.mass);
  const [az, setAz] = useState(init.az);
  const [el, setEl] = useState(init.el);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const torque = mode === "torque";
  // In momentum mode the sliders set velocity; p = m v and the particle drifts along v.
  const px_ = torque ? bx : mass * bx, py_ = torque ? by : mass * by;
  const speed = Math.hypot(bx, by);
  useAnimation(running && !torque, (dt) => setT((x) => {
    const n = x + dt * 0.5;
    const cx = rx + bx * n, cy = ry + by * n;
    return Math.hypot(cx, cy) > 5.5 || n > 20 ? 0 : n; // loop back to the start
  }));
  const tt = torque ? 0 : t;
  const Rx = rx + (torque ? 0 : bx * tt), Ry = ry + (torque ? 0 : by * tt);
  const tz = crossZ(Rx, Ry, px_, py_);
  const arm = leverArm(Rx, Ry, px_, py_);
  const rMag = Math.hypot(Rx, Ry), bMag = Math.hypot(px_, py_);
  const angle = rMag && bMag ? (Math.acos(Math.max(-1, Math.min(1, (Rx * px_ + Ry * py_) / (rMag * bMag)))) * 180) / Math.PI : 0;
  const H = 300, cx = 240, cy = 168, U = 31;
  const A = (az * Math.PI) / 180, E = (el * Math.PI) / 180;
  const P = (x: number, y: number, z: number) => { const q = project(x, y, z, A, E); return [cx + q.X * U, cy - q.Y * U] as const; };
  const bScale = torque ? 0.45 : 0.3; // world units per N (or per kg·m/s)
  const zScale = 0.25;
  const zLen = Math.max(-4.2, Math.min(4.2, tz * zScale));
  const [ox, oy] = P(0, 0, 0);
  const [rX, rY] = P(Rx, Ry, 0);
  const [fX, fY] = P(Rx + px_ * bScale, Ry + py_ * bScale, 0);
  const [f0X, f0Y] = P(px_ * bScale, py_ * bScale, 0);
  const [zX, zY] = P(0, 0, zLen);
  const grid = [];
  for (let k = -4; k <= 4; k++) {
    const [a1, a2] = P(k, -4, 0), [b1, b2] = P(k, 4, 0), [c1, c2] = P(-4, k, 0), [d1, d2] = P(4, k, 0); // 1 m grid
    grid.push(<line key={`a${k}`} x1={a1} y1={a2} x2={b1} y2={b2} stroke="var(--line)" strokeWidth={k === 0 ? 0 : 1} />);
    grid.push(<line key={`b${k}`} x1={c1} y1={c2} x2={d1} y2={d2} stroke="var(--line)" strokeWidth={k === 0 ? 0 : 1} />);
  }
  // line of action and lever arm foot
  const bm = Math.hypot(px_, py_);
  const ux = bm ? px_ / bm : 0, uy = bm ? py_ / bm : 0;
  const along = Rx * ux + Ry * uy;
  const footX = Rx - along * ux, footY = Ry - along * uy;
  const [l1x, l1y] = P(Rx - ux * 8, Ry - uy * 8, 0), [l2x, l2y] = P(Rx + ux * 8, Ry + uy * 8, 0);
  const [ftX, ftY] = P(footX, footY, 0);
  // rotation-sense arc in the plane
  const arcPts: string[] = [];
  const sgn = Math.sign(tz);
  for (let i = 0; i <= 24; i++) { const a = sgn * (i / 24) * 1.5 * Math.PI + Math.atan2(Ry, Rx); const [x, y] = P(0.9 * Math.cos(a), 0.9 * Math.sin(a), 0); arcPts.push(`${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`); }
  const aEnd = sgn * 1.5 * Math.PI + Math.atan2(Ry, Rx), aPrev = sgn * (23 / 24) * 1.5 * Math.PI + Math.atan2(Ry, Rx);
  const [ae1, ae2] = P(0.9 * Math.cos(aEnd), 0.9 * Math.sin(aEnd), 0), [ap1, ap2] = P(0.9 * Math.cos(aPrev), 0.9 * Math.sin(aPrev), 0);
  const axisLabel = (x: number, y: number, z: number, s: string) => { const [a, b] = P(x, y, z); return <text x={a} y={b} fontSize="12" fill="var(--muted)" textAnchor="middle">{s}</text>; };
  const axis = (x: number, y: number, z: number) => { const [a, b] = P(-x, -y, -z), [c, d] = P(x, y, z); return <line x1={a} y1={b} x2={c} y2={d} stroke="var(--muted)" strokeWidth={1.2} />; };
  const sym = torque ? { b: "F", out: "τ", unitB: "N", unitOut: "N·m" } : { b: "p", out: "L", unitB: "kg·m/s", unitOut: "kg·m²/s" };
  const dir = tz > 1e-9 ? "+z (counterclockwise seen from above)" : tz < -1e-9 ? "−z (clockwise seen from above)" : "zero";
  return (
    <SimShell
      subject="physics"
      title={torque ? "Torque as a cross product" : "Angular momentum of a particle"}
      onReset={() => { setMode(init.mode); setRx(init.rx); setRy(init.ry); setBx(init.bx); setBy(init.by); setMass(init.mass); setAz(init.az); setEl(init.el); setT(0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`3D view: r = (${fmt(Rx, 2)}, ${fmt(Ry, 2)}, 0) m and ${sym.b} = (${fmt(px_, 2)}, ${fmt(py_, 2)}, 0) ${sym.unitB}. ${sym.out} = r × ${sym.b} = (0, 0, ${fmt(tz, 2)}) ${sym.unitOut}, pointing ${dir}. Lever arm ${fmt(arm, 2)} m.`} className="block h-auto w-full select-none">
          {grid}
          {axis(4.4, 0, 0)}{axis(0, 4.4, 0)}{axis(0, 0, 4.4)}
          {axisLabel(4.8, 0, 0, "x")}{axisLabel(0, 4.8, 0, "y")}{axisLabel(0, 0, 4.7, "z")}
          {bm > 0 && <path d={`M${ox},${oy} L${rX},${rY} L${fX},${fY} L${f0X},${f0Y} Z`} fill="var(--success)" opacity={0.12} />}
          {bm > 0 && <line x1={l1x} y1={l1y} x2={l2x} y2={l2y} stroke="var(--danger)" strokeDasharray="2 4" opacity={0.7} />}
          {bm > 0 && arm > 0.01 && <line x1={ox} y1={oy} x2={ftX} y2={ftY} stroke="var(--math)" strokeWidth={2.5} strokeDasharray="5 3" />}
          {sgn !== 0 && <path d={arcPts.join("")} fill="none" stroke="var(--success)" strokeWidth={2} opacity={0.8} />}
          {sgn !== 0 && <Arrow x1={ap1} y1={ap2} x2={ae1} y2={ae2} color="var(--success)" width={2} head={8} />}
          <Arrow x1={ox} y1={oy} x2={rX} y2={rY} color="var(--physics)" />
          <Arrow x1={rX} y1={rY} x2={fX} y2={fY} color="var(--danger)" />
          <Arrow x1={ox} y1={oy} x2={zX} y2={zY} color="var(--success)" width={4} head={12} />
          <circle cx={ox} cy={oy} r={4} fill="var(--ink)" />
          {!torque && <circle cx={rX} cy={rY} r={7} fill="var(--chem)" />}
          <g fontSize="13" fontWeight="700">
            <text x={10} y={20} fill="var(--physics)">r</text>
            <text x={26} y={20} fill="var(--danger)">{sym.b}</text>
            <text x={44} y={20} fill="var(--success)">{sym.out} = r × {sym.b}</text>
            <text x={10} y={38} fill="var(--math)" fontWeight="600" fontSize="12">lever arm r⊥</text>
          </g>
        </svg>
      }
      controls={
        <>
          <Segmented label="Cross product" value={mode} options={[{ value: "torque", label: "Torque r × F" }, { value: "momentum", label: "Angular momentum r × p" }]} onChange={(v) => { setMode(v); setT(0); setRunning(false); }} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={torque ? "r x" : "start x"} value={rx} min={-3} max={3} step={0.5} unit="m" onChange={(v) => { setRx(v); setT(0); }} />
            <Slider label={torque ? "r y" : "start y"} value={ry} min={-3} max={3} step={0.5} unit="m" onChange={(v) => { setRy(v); setT(0); }} />
            <Slider label={torque ? "F x" : "v x"} value={bx} min={-8} max={8} step={0.5} unit={torque ? "N" : "m/s"} onChange={(v) => { setBx(v); setT(0); }} />
            <Slider label={torque ? "F y" : "v y"} value={by} min={-8} max={8} step={0.5} unit={torque ? "N" : "m/s"} onChange={(v) => { setBy(v); setT(0); }} />
          </div>
          {!torque && <Slider label="Particle mass" value={mass} min={0.5} max={4} step={0.5} unit="kg" onChange={setMass} />}
          <div className="grid grid-cols-2 gap-3">
            <Slider label="View: turn" value={az} min={-180} max={180} step={5} unit="°" onChange={setAz} />
            <Slider label="View: tilt" value={el} min={5} max={90} step={5} unit="°" onChange={setEl} format={(v) => (v === 90 ? "90 (top)" : fmt(v))} />
          </div>
          {!torque && <RunControls running={running} disabled={speed === 0} playLabel="Move the particle" onToggle={() => setRunning((x) => !x)} onRestart={() => { setT(0); setRunning(false); }} restartLabel="Back to start" />}
        </>
      }
      readouts={[
        { label: `${sym.out}z = x${sym.b}y − y${sym.b}x`, value: `${fmt(tz, 2)} ${sym.unitOut}`, emphasis: true },
        { label: "Direction", value: dir },
        { label: `|r|, |${sym.b}|, angle`, value: `${fmt(rMag, 2)} m, ${fmt(bMag, 2)} ${sym.unitB}, ${fmt(angle, 0)}°` },
        { label: `|r||${sym.b}| sin θ`, value: `${fmt(rMag * bMag * Math.sin((angle * Math.PI) / 180), 2)} ${sym.unitOut}` },
        { label: "Lever arm r⊥", value: `${fmt(arm, 2)} m` },
        { label: `r⊥ × |${sym.b}|`, value: `${fmt(arm * bMag, 2)} ${sym.unitOut}` },
      ]}
      assumptions={[
        `r runs from the pivot (origin) to where the ${torque ? "force acts" : "particle is"}; both r and ${sym.b} lie in the xy-plane, so ${sym.out} = r × ${sym.b} points along z with ${sym.out}z = x${sym.b}y − y${sym.b}x.`,
        `Right-hand rule: curl your fingers from r toward ${sym.b}; your thumb gives the direction. |${sym.out}| = r${sym.b} sin θ = r⊥${sym.b}, the area of the shaded parallelogram (drawn with ${sym.b} scaled to fit).`,
        torque ? "The dashed red line is the force's line of action; the lever arm r⊥ is the perpendicular distance from the pivot to it." : "A free particle moves in a straight line at constant velocity. Its lever arm r⊥ stays the same as it moves, so L is constant: no force, no torque.",
        `Drawn scales: 1 grid square = 1 m; ${sym.b} at ${bScale} squares per ${sym.unitB}; ${sym.out} at ${zScale} squares per ${sym.unitOut}, capped at 4.2. Use the view sliders to turn and tilt the picture (tilt 90° is the top view).`,
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Rotational inertia from mass elements
// ---------------------------------------------------------------------------

export type InertiaShape = "hoop" | "disk" | "sphere" | "rod-center" | "rod-end" | "rod-linear";
export const SHAPES: { value: InertiaShape; label: string; coef: number; exact: string }[] = [
  { value: "hoop", label: "Hoop", coef: 1, exact: "MR²" },
  { value: "disk", label: "Disk", coef: 0.5, exact: "½MR²" },
  { value: "sphere", label: "Sphere", coef: 0.4, exact: "⅖MR²" },
  { value: "rod-center", label: "Rod (center)", coef: 1 / 12, exact: "ML²/12" },
  { value: "rod-end", label: "Rod (end)", coef: 1 / 3, exact: "ML²/3" },
  { value: "rod-linear", label: "Rod λ ∝ x (end)", coef: 0.5, exact: "½ML²" },
];

/** Exact rotational inertia (size S is R for round shapes and L for rods). */
export function exactInertia(shape: InertiaShape, M: number, S: number) {
  return (SHAPES.find((s) => s.value === shape)?.coef ?? 0) * M * S * S;
}

/** Farthest distance of any mass from the axis. */
export function reach(shape: InertiaShape, S: number) {
  return shape === "rod-center" ? S / 2 : S;
}

/** Split the object into N elements; each has mass m, a representative distance r and its contribution dI. */
export function inertiaElements(shape: InertiaShape, M: number, S: number, N: number) {
  const out: { m: number; r: number; dI: number; a: number; b: number }[] = [];
  for (let i = 0; i < N; i++) {
    if (shape === "hoop") { const m = M / N; out.push({ m, r: S, dI: m * S * S, a: i / N, b: (i + 1) / N }); continue; }
    if (shape === "disk") {
      const r1 = (i * S) / N, r2 = ((i + 1) * S) / N, rm = (r1 + r2) / 2;
      const m = (M * (r2 * r2 - r1 * r1)) / (S * S);
      out.push({ m, r: rm, dI: m * rm * rm, a: r1, b: r2 }); continue;
    }
    if (shape === "sphere") {
      const z1 = -S + (2 * S * i) / N, z2 = z1 + (2 * S) / N, zm = (z1 + z2) / 2;
      const a2 = S * S - zm * zm;
      const m = (M * 3 * a2 * (z2 - z1)) / (4 * S * S * S);
      out.push({ m, r: Math.sqrt(a2), dI: 0.5 * m * a2, a: z1, b: z2 }); continue;
    }
    const x0 = shape === "rod-center" ? -S / 2 : 0;
    const x1 = x0 + (i * S) / N, x2 = x0 + ((i + 1) * S) / N, xm = (x1 + x2) / 2;
    const m = shape === "rod-linear" ? (M * (x2 * x2 - x1 * x1)) / (S * S) : M / N;
    out.push({ m, r: Math.abs(xm), dI: m * xm * xm, a: x1, b: x2 });
  }
  return out;
}

export function InertiaExplorer({ params }: SimProps) {
  const init = { shape: pick(params, "shape", SHAPES.map((s) => s.value), "disk"), M: num(params, "M", 2, 0.5, 10), S: num(params, "size", 0.5, 0.1, 2), N: Math.round(num(params, "n", 6, 1, 100)) };
  const [shape, setShape] = useState<InertiaShape>(init.shape);
  const [M, setM] = useState(init.M);
  const [S, setS] = useState(init.S);
  const [N, setN] = useState(init.N);
  const els = inertiaElements(shape, M, S, N);
  const sum = els.reduce((t, e) => t + e.dI, 0);
  const msum = els.reduce((t, e) => t + e.m, 0);
  const exact = exactInertia(shape, M, S);
  const rmax = reach(shape, S);
  const rod = shape.startsWith("rod");
  const maxdI = Math.max(...els.map((e) => e.dI), 1e-12);
  const shade = (dI: number) => 0.15 + 0.85 * (dI / maxdI);
  const H = 300;
  // Drawing area for the object: x 20–250, y 14–150 (drawn to fit, not to scale)
  let body;
  if (rod) {
    const x0 = 30, x1 = 240, y = 82;
    const X = scale(shape === "rod-center" ? -S / 2 : 0, shape === "rod-center" ? S / 2 : S, x0, x1);
    body = (
      <g>
        {els.map((e, i) => {
          const hgt = shape === "rod-linear" ? 6 + 34 * (((e.a + e.b) / 2) / S) : 22;
          return <rect key={i} x={X(e.a)} y={y - hgt / 2} width={Math.max(0.5, X(e.b) - X(e.a))} height={hgt} fill="var(--physics)" opacity={shade(e.dI)} stroke="var(--surface)" strokeWidth={N > 40 ? 0 : 1} />;
        })}
        <line x1={X(0)} y1={22} x2={X(0)} y2={142} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 4" />
        <text x={X(0)} y={154} textAnchor="middle" fontSize="11" fill="var(--muted)">axis</text>
      </g>
    );
  } else if (shape === "disk" || shape === "hoop") {
    const cx = 135, cy = 82, RP = 66;
    body = (
      <g>
        {shape === "disk"
          ? els.map((e, i) => <circle key={i} cx={cx} cy={cy} r={(((e.a + e.b) / 2) / S) * RP} fill="none" stroke="var(--physics)" strokeWidth={Math.max(0.5, ((e.b - e.a) / S) * RP - (N > 30 ? 0 : 1))} opacity={shade(e.dI)} />)
          : els.map((e, i) => {
              const a1 = e.a * TAU, a2 = e.b * TAU - (N > 1 && N < 60 ? 0.04 : 0);
              const p = (a: number) => `${cx + RP * Math.cos(a)},${cy + RP * Math.sin(a)}`;
              return <path key={i} d={N === 1 ? `M${cx + RP},${cy} A${RP},${RP} 0 1 1 ${cx + RP - 0.01},${cy}` : `M${p(a1)} A${RP},${RP} 0 ${a2 - a1 > Math.PI ? 1 : 0} 1 ${p(a2)}`} fill="none" stroke="var(--physics)" strokeWidth={8} />;
            })}
        <circle cx={cx} cy={cy} r={4} fill="var(--ink)" />
        <text x={cx} y={162} textAnchor="middle" fontSize="11" fill="var(--muted)">axis through the center, out of the page</text>
      </g>
    );
  } else {
    const cx = 135, cy = 82, RP = 66;
    body = (
      <g>
        <circle cx={cx} cy={cy} r={RP} fill="none" stroke="var(--line)" />
        {els.map((e, i) => {
          const halfW = (e.r / S) * RP;
          return <rect key={i} x={cx - halfW} y={cy + (e.a / S) * RP} width={2 * halfW} height={Math.max(0.5, ((e.b - e.a) / S) * RP)} fill="var(--physics)" opacity={shade(e.dI)} stroke="var(--surface)" strokeWidth={N > 40 ? 0 : 1} />;
        })}
        <line x1={cx} y1={cy - RP - 8} x2={cx} y2={cy + RP + 8} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 4" />
        <text x={cx} y={162} textAnchor="middle" fontSize="11" fill="var(--muted)">axis (vertical); slices are thin disks</text>
      </g>
    );
  }
  // Contribution chart: each element's dI at its distance r
  const gx = scale(0, rmax, 40, W - 16);
  const gy = scale(0, maxdI, 272, 188);
  const bw = Math.max(1.5, Math.min(24, ((W - 56) / Math.max(1, rod && shape === "rod-center" ? N / 2 : N)) * 0.7));
  // Shape comparison bars: I / (M r_max²)
  const cmpX = scale(0, 1, 330, 470);
  return (
    <SimShell
      subject="physics"
      title="Rotational inertia from mass elements"
      onReset={() => { setShape("disk"); setM(2); setS(0.5); setN(6); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${SHAPES.find((s) => s.value === shape)?.label} of mass ${fmt(M)} kg and ${rod ? "length" : "radius"} ${fmt(S)} m split into ${N} elements. Sum of m r² = ${fmt(sum, 4)} kg·m²; exact integral ${fmt(exact, 4)} kg·m².`} className="block h-auto w-full select-none">
          {body}
          <text x={330} y={18} fontSize="11" fill="var(--muted)">I ÷ (M × reach²)</text>
          {SHAPES.map((s, i) => {
            const y = 28 + i * 21;
            const v = s.value === "rod-center" ? 1 / 3 : s.coef;
            return (
              <g key={s.value}>
                <rect x={cmpX(0)} y={y} width={cmpX(v) - cmpX(0)} height={14} rx={2} fill={s.value === shape ? "var(--physics)" : "var(--line)"} />
                <text x={cmpX(0) - 4} y={y + 11} textAnchor="end" fontSize="11" fill="var(--muted)">{s.label.replace(" (end)", "").replace("Rod λ ∝ x", "λ∝x rod").replace("Rod (center)", "rod, mid")}</text>
                <text x={cmpX(v) + 3} y={y + 11} fontSize="11" fill="var(--ink)">{fmt(v, 2)}</text>
              </g>
            );
          })}
          <line x1={gx(0)} y1={gy(0)} x2={gx(rmax)} y2={gy(0)} stroke="var(--muted)" />
          {els.map((e, i) => <rect key={i} x={gx(e.r) - bw / 2} y={gy(e.dI)} width={bw} height={Math.max(0, gy(0) - gy(e.dI))} fill="var(--physics)" opacity={0.75} />)}
          <text x={gx(0)} y={184} fontSize="11" fill="var(--muted)">each element's m r² (bar height) at its distance r from the axis</text>
          <text x={gx(0)} y={288} fontSize="11" fill="var(--muted)">0</text>
          <text x={gx(rmax)} y={288} textAnchor="end" fontSize="11" fill="var(--muted)">r = {fmt(rmax, 2)} m</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Object and axis" value={shape} options={SHAPES.map((s) => ({ value: s.value, label: s.label }))} onChange={setShape} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Mass M" value={M} min={0.5} max={10} step={0.5} unit="kg" onChange={setM} />
            <Slider label={rod ? "Length L" : "Radius R"} value={S} min={0.1} max={2} step={0.05} unit="m" onChange={setS} />
          </div>
          <Slider label="Number of elements N" value={N} min={1} max={100} step={1} onChange={(v) => setN(Math.round(v))} />
        </>
      }
      readouts={[
        { label: `Sum of ${N} elements`, value: `${fmt(sum, 4)} kg·m²` },
        { label: `Exact ∫r² dm = ${SHAPES.find((s) => s.value === shape)?.exact}`, value: `${fmt(exact, 4)} kg·m²`, emphasis: true },
        { label: "Error of the sum", value: `${fmt((100 * (sum - exact)) / exact, 2)}%` },
        { label: "Mass of the elements", value: `${fmt(msum, 3)} kg` },
      ]}
      assumptions={[
        "Uniform objects (except the λ ∝ x rod, whose density grows linearly from zero at the axis end). Elements: rod segments, thin rings for the disk, pieces of the hoop, and thin disks (each ½ m a²) for the sphere.",
        "Each element's contribution uses its midpoint distance, so the sum is a midpoint Riemann sum; as N grows it approaches the integral I = ∫r² dm.",
        "Darker elements contribute more. Mass far from the axis counts most because of the r².",
        "The right-hand bars compare shapes with the same mass and the same reach (the farthest any mass is from the axis); a rod about its middle reaches only L/2. Objects are drawn to fit, not to scale.",
      ]}
    />
  );
}
