// p1 mechanics, part 4: momentum, impulse and center of mass. A force–time graph whose
// area is the impulse, momentum vectors of two pucks, a center-of-mass explorer, an
// exploding projectile and the center of mass of a rod with varying density.

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, G, PlayControls, Plot, W, pickParam } from "./p1-common";

// ---------------------------------------------------------------------------
// Impulse: force–time graph of a collision
// ---------------------------------------------------------------------------

export type PulseShape = "rectangle" | "triangle" | "smooth";

/** Force at time t (0 ≤ t ≤ dt) of a pulse with total impulse J lasting dt. */
export function pulseForce(shape: PulseShape, J: number, dt: number, t: number) {
  if (t < 0 || t > dt) return 0;
  if (shape === "rectangle") return J / dt;
  if (shape === "triangle") { const pk = (2 * J) / dt; return t <= dt / 2 ? (pk * 2 * t) / dt : (pk * 2 * (dt - t)) / dt; }
  return (6 * J * t * (dt - t)) / dt ** 3;
}
/** Impulse delivered from 0 to t. */
export function pulseImpulse(shape: PulseShape, J: number, dt: number, t: number) {
  const u = Math.min(dt, Math.max(0, t));
  if (shape === "rectangle") return (J * u) / dt;
  if (shape === "triangle") { const pk = (2 * J) / dt; return u <= dt / 2 ? (pk * u * u) / dt : J - (pk * (dt - u) ** 2) / dt; }
  return ((6 * J) / dt ** 3) * ((dt * u * u) / 2 - u ** 3 / 3);
}
export const pulsePeak = (shape: PulseShape, J: number, dt: number) => (shape === "rectangle" ? J / dt : shape === "triangle" ? (2 * J) / dt : (1.5 * J) / dt);

/** A mass m hits a barrier at speed v and rebounds at e·v. Impulse magnitude, average force and final velocity. */
export function hit(m: number, v: number, e: number, dt: number) {
  const J = m * v * (1 + e);
  return { J, pBefore: m * v, pAfter: -e * m * v, vAfter: -e * v, Favg: J / dt };
}

export function ImpulseGraph({ params }: SimProps) {
  const init = {
    m: num(params, "mass", 0.5, 0.05, 5), v: num(params, "speed", 10, 1, 40), dt: num(params, "time", 0.05, 0.005, 0.5), e: num(params, "bounce", 0, 0, 1),
    shape: pickParam(params, "shape", ["rectangle", "triangle", "smooth"] as const, "smooth"),
  };
  const [m, setM] = useState(init.m);
  const [v, setV] = useState(init.v);
  const [dt, setDt] = useState(init.dt);
  const [e, setE] = useState(init.e);
  const [shape, setShape] = useState<PulseShape>(init.shape);
  const [cmp, setCmp] = useState<null | { shape: PulseShape; J: number; dt: number }>(null);
  const [u, setU] = useState(0); // visual time: 0–1 approach, 1–3 contact, 3–4 leave
  const [running, setRunning] = useState(false);
  useAnimation(running, (d) => setU((x) => { const n = x + d; if (n >= 4) { setRunning(false); return 4; } return n; }));
  const restart = () => { setU(0); setRunning(false); };
  const change = <V,>(fn: (x: V) => void) => (x: V) => { fn(x); restart(); };
  const h = hit(m, v, e, dt);
  const tau = Math.min(dt, Math.max(0, ((u - 1) / 2) * dt));
  const Jnow = u <= 1 ? 0 : pulseImpulse(shape, h.J, dt, tau);
  const vNow = v - Jnow / m;
  const peak = pulsePeak(shape, h.J, dt);
  const cmpPeak = cmp ? pulsePeak(cmp.shape, cmp.J, cmp.dt) : 0;
  const tMax = Math.max(dt, cmp?.dt ?? 0) * 1.1;
  const fMax = Math.max(peak, cmpPeak, 1e-9) * 1.15;
  const curve = (sh: PulseShape, J: number, d: number): [number, number][] => Array.from({ length: 121 }, (_, i) => { const t = (tMax * i) / 120; return [t, pulseForce(sh, J, d, t)]; });
  const now = curve(shape, h.J, dt);
  const shaded = u > 1 ? now.filter(([t]) => t <= tau).concat([[tau, pulseForce(shape, h.J, dt, tau)]]) : [];
  // Compression of the cushion during contact: integrate v(t) through the pulse.
  const depth = useMemo(() => {
    const n = 200; let x = 0; const out: number[] = [0];
    for (let i = 1; i <= n; i++) { const t = (dt * i) / n; x += (v - pulseImpulse(shape, h.J, dt, t) / m) * (dt / n); out.push(x); }
    return out;
  }, [dt, v, shape, h.J, m]);
  const maxDepth = Math.max(...depth, 1e-9);
  const padW = 8 + (dt / 0.5) * 70;
  const wallX = 330, H = 320, by = 80, r = 16;
  const pad0 = wallX - padW;
  const squash = u <= 1 ? 0 : u <= 3 ? depth[Math.round((tau / dt) * 200)] / maxDepth : depth[200] / maxDepth;
  const contactX = pad0 - r + squash * padW * 0.8;
  const ballX = u <= 1 ? contactX - (1 - u) * 260 : u <= 3 ? contactX : contactX - (u - 3) * 260 * e;
  const unitF = (F: number) => (Math.abs(F) >= 1000 ? `${fmt(F / 1000, 2)} kN` : `${fmt(F, 1)} N`);
  return (
    <SimShell
      subject="physics"
      title="Impulse: force × time"
      onReset={() => { setM(init.m); setV(init.v); setDt(init.dt); setE(init.e); setShape(init.shape); setCmp(null); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(m, 2)} kg object hits at ${fmt(v)} m/s and ${e === 0 ? "stops" : `rebounds at ${fmt(e * v, 1)} m/s`}. Impulse ${fmt(h.J, 2)} N·s spread over ${fmt(dt * 1000, 0)} ms: average force ${unitF(h.Favg)}, peak ${unitF(peak)}.`} className="block h-auto w-full select-none">
          <line x1={0} y1={by + r} x2={wallX} y2={by + r} stroke="var(--muted)" />
          <rect x={wallX} y={by - 50} width={16} height={70} fill="var(--muted)" />
          <rect x={pad0} y={by - 40} width={padW} height={56} rx={4} fill="var(--warning)" opacity={0.45} />
          <text x={wallX + 22} y={by - 30} fontSize="11" fill="var(--muted)">{dt <= 0.02 ? "hard wall" : dt >= 0.1 ? "soft cushion" : "padding"}</text>
          <circle cx={ballX} cy={by} r={r} fill="var(--physics)" />
          {Math.abs(vNow) > 0.01 && u < 4 && <Arrow x1={ballX} y1={by - r - 10} x2={ballX + (u > 3 ? -e * v : vNow) * 3} y2={by - r - 10} color="var(--success)" label="v" labelPos="mid" labelDy={-20} />}
          <text x={10} y={20} fontSize="12" fill="var(--muted)">{u <= 1 ? "approaching" : u <= 3 ? `in contact (slow motion), t = ${fmt(tau * 1000, 1)} ms` : "after"} · v = {fmt(u > 3 ? -e * v : vNow, 2)} m/s</text>
          <Plot x={60} y={140} w={W - 80} h={140} xDom={[0, tMax]} yDom={[0, fMax]} xLabel="time (s)" yLabel="force (N)" xTicks={[0, Number(dt.toFixed(3)), ...(cmp && cmp.dt !== dt ? [Number(cmp.dt.toFixed(3))] : [])]} yTicks={[0, Number(peak.toPrecision(3)), ...(cmp ? [Number(cmpPeak.toPrecision(3))] : [])]}
            series={[...(cmp ? [{ pts: curve(cmp.shape, cmp.J, cmp.dt), color: "var(--muted)", dashed: true, width: 2 }] : []), { pts: now, color: "var(--danger)", width: 2.5 }]}
            fill={[{ pts: shaded, color: "var(--danger)", opacity: 0.3 }]}>
            {(px, py) => <line x1={px(h.Favg ? 0 : 0)} y1={py(h.Favg)} x2={px(dt)} y2={py(h.Favg)} stroke="var(--primary)" strokeDasharray="4 3" />}
          </Plot>
          <text x={W - 20} y={312} textAnchor="end" fontSize="11" fill="var(--muted)">shaded area = impulse so far {fmt(Jnow, 3)} N·s · blue dashes = average force{cmp ? " · grey = kept comparison" : ""}</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Mass" value={m} min={0.05} max={5} step={0.05} unit="kg" onChange={change(setM)} />
            <Slider label="Speed" value={v} min={1} max={40} step={1} unit="m/s" onChange={change(setV)} />
            <Slider label="Contact time Δt" value={dt} min={0.005} max={0.5} step={0.005} format={(x) => `${fmt(x * 1000, 0)} ms`} onChange={change(setDt)} />
            <Slider label="Bounce e" value={e} min={0} max={1} step={0.05} format={(x) => (x === 0 ? "0 (stops)" : x === 1 ? "1 (full rebound)" : fmt(x, 2))} onChange={change(setE)} />
          </div>
          <Segmented label="Force shape" value={shape} options={[{ value: "rectangle", label: "Constant" }, { value: "triangle", label: "Triangle" }, { value: "smooth", label: "Smooth" }]} onChange={change(setShape)} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCmp({ shape, J: h.J, dt })}>Keep as comparison</Button>
            {cmp && <Button variant="ghost" size="sm" onClick={() => setCmp(null)}>Clear comparison</Button>}
          </div>
          <PlayControls running={running} playLabel="Crash" done={u >= 4} onToggle={() => setRunning((q) => !q)} onRestart={() => { setU(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Impulse J = Δp (area)", value: `${fmt(h.J, 3)} N·s`, emphasis: true },
        { label: "Average force J/Δt", value: unitF(h.Favg), emphasis: true },
        { label: "Peak force", value: unitF(peak) },
        { label: "Momentum before → after", value: `${fmt(h.pBefore, 2)} → ${fmt(h.pAfter, 2)} kg·m/s` },
      ]}
      assumptions={[
        "Toward the wall is positive. The object arrives at speed v and leaves at e·v, so the wall's impulse has size J = mv(1 + e) and points away from the wall.",
        "J = ∫F dt is the area under the force–time graph. For the same J, a longer contact time means a smaller average force: F_avg = J/Δt.",
        "Shapes: constant (peak = J/Δt), triangle (peak = 2J/Δt), smooth parabola F = 6J·t(Δt − t)/Δt³ (peak = 1.5J/Δt).",
        "The contact is shown in slow motion; the cushion's squash is drawn to fit, not to scale. Other forces (gravity, friction) are ignored during the brief contact.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Momentum vectors of two pucks; center-of-mass velocity
// ---------------------------------------------------------------------------

const MEET = 1; // s: the pucks are placed so they meet at the origin at t = MEET

/** Momenta, total momentum and center-of-mass velocity for two pucks. */
export function twoPucks(m1: number, v1: [number, number], m2: number, v2: [number, number]) {
  const p1: [number, number] = [m1 * v1[0], m1 * v1[1]], p2: [number, number] = [m2 * v2[0], m2 * v2[1]];
  const p: [number, number] = [p1[0] + p2[0], p1[1] + p2[1]];
  const M = m1 + m2;
  const ke = 0.5 * m1 * (v1[0] ** 2 + v1[1] ** 2) + 0.5 * m2 * (v2[0] ** 2 + v2[1] ** 2);
  const vcm: [number, number] = [p[0] / M, p[1] / M];
  return { p1, p2, p, pMag: Math.hypot(p[0], p[1]), vcm, M, ke, keStuck: 0.5 * M * (vcm[0] ** 2 + vcm[1] ** 2) };
}

export function MomentumVectors({ params }: SimProps) {
  const init = {
    m1: num(params, "m1", 2, 0.5, 5), m2: num(params, "m2", 1, 0.5, 5),
    v1x: num(params, "v1x", 3, -4, 4), v1y: num(params, "v1y", 0, -4, 4), v2x: num(params, "v2x", 0, -4, 4), v2y: num(params, "v2y", 4, -4, 4),
    stick: pickParam(params, "stick", ["pass", "stick"] as const, "stick"),
  };
  const [m1, setM1] = useState(init.m1);
  const [m2, setM2] = useState(init.m2);
  const [v1, setV1] = useState<[number, number]>([init.v1x, init.v1y]);
  const [v2, setV2] = useState<[number, number]>([init.v2x, init.v2y]);
  const [stick, setStick] = useState<"pass" | "stick">(init.stick);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const TEND = 2.4;
  useAnimation(running, (dt) => setT((x) => { const n = x + dt * 0.6; if (n >= TEND) { setRunning(false); return TEND; } return n; }));
  const restart = () => { setT(0); setRunning(false); };
  const r = twoPucks(m1, v1, m2, v2);
  const same = Math.hypot(v1[0] - v2[0], v1[1] - v2[1]) < 1e-9;
  const off = same ? 0.8 : 0; // identical velocities: run side by side instead of on top of each other
  const pos = (v: [number, number], dy: number): [number, number] => [v[0] * (t - MEET), v[1] * (t - MEET) + dy];
  const stuck = stick === "stick" && !same && t >= MEET;
  const q1 = stuck ? [r.vcm[0] * (t - MEET), r.vcm[1] * (t - MEET)] as [number, number] : pos(v1, off);
  const q2 = stuck ? q1 : pos(v2, -off);
  const cm: [number, number] = [(m1 * q1[0] + m2 * q2[0]) / r.M, (m1 * q1[1] + m2 * q2[1]) / r.M];
  const cmStart: [number, number] = [r.vcm[0] * -MEET, r.vcm[1] * -MEET + (m1 * off - m2 * off) / r.M];
  const cmEnd: [number, number] = [r.vcm[0] * (TEND - MEET), r.vcm[1] * (TEND - MEET) + (m1 * off - m2 * off) / r.M];
  const H = 300, ppm = 28, ox = 170, oy = 150;
  const P = (p: [number, number]) => [ox + p[0] * ppm, oy - p[1] * ppm] as const;
  const vk = 10;
  const rad = (m: number) => 8 + m * 2.4;
  // momentum inset
  const ix = 330, iy = 20, iw = 140, ih = 140, icx = ix + iw / 2, icy = iy + ih / 2;
  const pk = 60 / Math.max(Math.hypot(...r.p1) + Math.hypot(...r.p2), 1);
  const ang = (Math.atan2(r.p[1], r.p[0]) * 180) / Math.PI;
  const puck = (q: [number, number], m: number, v: [number, number], color: string, label: string) => {
    const [x, y] = P(q);
    return (
      <g>
        <circle cx={x} cy={y} r={rad(m)} fill={color} opacity={0.85} />
        <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{label}</text>
        <Arrow x1={x} y1={y} x2={x + v[0] * vk} y2={y - v[1] * vk} color={color} width={2} />
      </g>
    );
  };
  const vel = (d: [number, number], set: (v: [number, number]) => void, i: 0 | 1) => (x: number) => { const n: [number, number] = [...d]; n[i] = x; set(n); restart(); };
  return (
    <SimShell
      subject="physics"
      title="Momentum is a vector"
      onReset={() => { setM1(init.m1); setM2(init.m2); setV1([init.v1x, init.v1y]); setV2([init.v2x, init.v2y]); setStick(init.stick); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Puck A: ${fmt(m1, 1)} kg, momentum (${fmt(r.p1[0], 1)}, ${fmt(r.p1[1], 1)}) kg·m/s. Puck B: ${fmt(m2, 1)} kg, momentum (${fmt(r.p2[0], 1)}, ${fmt(r.p2[1], 1)}). Total momentum (${fmt(r.p[0], 1)}, ${fmt(r.p[1], 1)}), magnitude ${fmt(r.pMag, 2)} kg·m/s. The center of mass moves in a straight line at (${fmt(r.vcm[0], 2)}, ${fmt(r.vcm[1], 2)}) m/s${stick === "stick" ? ", even after the pucks stick together" : ""}.`} className="block h-auto w-full select-none">
          {Array.from({ length: 11 }, (_, i) => i - 5).map((g) => <line key={`v${g}`} x1={ox + g * ppm} y1={oy - 5 * ppm} x2={ox + g * ppm} y2={oy + 5 * ppm} stroke="var(--line)" strokeWidth={0.6} />)}
          {Array.from({ length: 11 }, (_, i) => i - 5).map((g) => <line key={`h${g}`} x1={ox - 5 * ppm} y1={oy + g * ppm} x2={ox + 5 * ppm} y2={oy + g * ppm} stroke="var(--line)" strokeWidth={0.6} />)}
          <line x1={P(cmStart)[0]} y1={P(cmStart)[1]} x2={P(cmEnd)[0]} y2={P(cmEnd)[1]} stroke="var(--ink)" strokeDasharray="3 4" strokeOpacity={0.5} />
          {stuck ? (
            <g>
              <circle cx={P(q1)[0]} cy={P(q1)[1]} r={rad(m1 + m2)} fill="var(--chem)" opacity={0.85} />
              <text x={P(q1)[0]} y={P(q1)[1] + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">A+B</text>
              <Arrow x1={P(q1)[0]} y1={P(q1)[1]} x2={P(q1)[0] + r.vcm[0] * vk} y2={P(q1)[1] - r.vcm[1] * vk} color="var(--chem)" width={2} />
            </g>
          ) : (
            <>
              {puck(q1, m1, v1, "var(--physics)", "A")}
              {puck(q2, m2, v2, "var(--math)", "B")}
            </>
          )}
          <g transform={`translate(${P(cm)[0]} ${P(cm)[1]})`}>
            <circle r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
            <path d="M-6,0 H6 M0,-6 V6" stroke="var(--ink)" strokeWidth={1.5} />
          </g>
          <rect x={ix} y={iy} width={iw} height={ih} rx={8} fill="var(--surface)" stroke="var(--line)" />
          <text x={ix + 8} y={iy + 16} fontSize="11" fontWeight="700" fill="var(--ink)">momentum (tip to tail)</text>
          <Arrow x1={icx} y1={icy} x2={icx + r.p1[0] * pk} y2={icy - r.p1[1] * pk} color="var(--physics)" width={2.5} label="pA" />
          <Arrow x1={icx + r.p1[0] * pk} y1={icy - r.p1[1] * pk} x2={icx + r.p[0] * pk} y2={icy - r.p[1] * pk} color="var(--math)" width={2.5} label="pB" />
          <Arrow x1={icx} y1={icy} x2={icx + r.p[0] * pk} y2={icy - r.p[1] * pk} color="var(--danger)" width={3} dashed label="total" labelPos="mid" />
          {r.pMag < 1e-9 && <text x={icx} y={iy + ih - 10} textAnchor="middle" fontSize="11" fill="var(--danger)">total = 0</text>}
          <text x={10} y={H - 10} fontSize="11" fill="var(--muted)">grid: 1 m · arrows on pucks: velocity · ⊕ = center of mass · t = {fmt(t, 2)} s</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Mass A" value={m1} min={0.5} max={5} step={0.5} unit="kg" onChange={(x) => { setM1(x); restart(); }} />
            <Slider label="Mass B" value={m2} min={0.5} max={5} step={0.5} unit="kg" onChange={(x) => { setM2(x); restart(); }} />
            <Slider label="A: vx" value={v1[0]} min={-4} max={4} step={0.5} unit="m/s" onChange={vel(v1, setV1, 0)} />
            <Slider label="A: vy" value={v1[1]} min={-4} max={4} step={0.5} unit="m/s" onChange={vel(v1, setV1, 1)} />
            <Slider label="B: vx" value={v2[0]} min={-4} max={4} step={0.5} unit="m/s" onChange={vel(v2, setV2, 0)} />
            <Slider label="B: vy" value={v2[1]} min={-4} max={4} step={0.5} unit="m/s" onChange={vel(v2, setV2, 1)} />
          </div>
          <Segmented label="When they meet" value={stick} options={[{ value: "pass", label: "Pass through" }, { value: "stick", label: "Stick together" }]} onChange={(x) => { setStick(x); restart(); }} />
          <PlayControls running={running} done={t >= TEND} onToggle={() => setRunning((q) => !q)} onRestart={() => { setT(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "pA = mA·vA", value: `(${fmt(r.p1[0], 1)}, ${fmt(r.p1[1], 1)}) kg·m/s` },
        { label: "pB = mB·vB", value: `(${fmt(r.p2[0], 1)}, ${fmt(r.p2[1], 1)}) kg·m/s` },
        { label: "Total momentum", value: `(${fmt(r.p[0], 1)}, ${fmt(r.p[1], 1)}) kg·m/s`, emphasis: true },
        { label: "|p| and direction", value: r.pMag < 1e-9 ? "0" : `${fmt(r.pMag, 2)} kg·m/s at ${fmt(ang, 0)}°` },
        { label: "v_cm = p_total / M", value: `(${fmt(r.vcm[0], 2)}, ${fmt(r.vcm[1], 2)}) m/s`, emphasis: true },
        { label: "Kinetic energy", value: stuck ? `${fmt(r.ke, 1)} → ${fmt(r.keStuck, 1)} J` : `${fmt(r.ke, 1)} J` },
      ]}
      assumptions={[
        "Frictionless ice seen from above; x points right, y up, angles measured from +x. No external force acts.",
        "Momentum p = mv is a vector: add x and y components separately. The total equals M·v_cm.",
        "The pucks are aimed to meet at the center after 1 s. Sticking together is a perfectly inelastic collision: momentum is conserved, kinetic energy is not, and the center of mass keeps moving at the same velocity.",
        "Animation at 0.6× real time. The momentum inset is scaled to fit; velocity arrows are 10 px per m/s.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Center of mass of point masses on a rod or in a plane
// ---------------------------------------------------------------------------

export interface PointMass { m: number; x: number; y: number }

/** Center of mass of point masses; null when the total mass is zero. */
export function centerOfMass(ps: PointMass[]) {
  const M = ps.reduce((s, p) => s + p.m, 0);
  if (M <= 0) return null;
  return { M, x: ps.reduce((s, p) => s + p.m * p.x, 0) / M, y: ps.reduce((s, p) => s + p.m * p.y, 0) / M, mx: ps.reduce((s, p) => s + p.m * p.x, 0) };
}

const COLORS = ["var(--physics)", "var(--math)", "var(--chem)"];
const NAMES = ["A", "B", "C"];

export function CenterOfMass({ params }: SimProps) {
  const initMode = pickParam(params, "mode", ["rod", "plane"] as const, "rod");
  const initPts: PointMass[] = [
    { m: num(params, "mA", 2, 0, 10), x: num(params, "xA", 0, 0, 10), y: num(params, "yA", 0, 0, 6) },
    { m: num(params, "mB", 3, 0, 10), x: num(params, "xB", 5, 0, 10), y: num(params, "yB", 0, 0, 6) },
    { m: num(params, "mC", 0, 0, 10), x: num(params, "xC", 2, 0, 10), y: num(params, "yC", 3, 0, 6) },
  ];
  const [mode, setMode] = useState<"rod" | "plane">(initMode);
  const [pts, setPts] = useState<PointMass[]>(initPts);
  const [sel, setSel] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const rod = mode === "rod";
  const shown = pts.map((p) => (rod ? { ...p, y: 0 } : p));
  const c = centerOfMass(shown);
  const H = 300, x0 = 40, ppm = 40, yBase = rod ? 160 : 270;
  const P = (x: number, y: number) => [x0 + x * ppm, yBase - y * ppm] as const;
  const set = (i: number, patch: Partial<PointMass>) => setPts((a) => a.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const snap = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v * 2) / 2));
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current == null || !svgRef.current) return;
    const ctm = svgRef.current.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    set(drag.current, rod ? { x: snap((pt.x - x0) / ppm, 10) } : { x: snap((pt.x - x0) / ppm, 10), y: snap((yBase - pt.y) / ppm, 6) });
  };
  const onKey = (i: number) => (e: KeyboardEvent) => {
    const p = pts[i];
    const d = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }[e.key];
    if (!d) return;
    e.preventDefault();
    setSel(i);
    set(i, { x: snap(p.x + d[0], 10), y: rod ? p.y : snap(p.y + d[1], 6) });
  };
  const s = pts[sel];
  return (
    <SimShell
      subject="physics"
      title={rod ? "Balance point of masses on a rod" : "Center of mass in a plane"}
      onReset={() => { setMode(initMode); setPts(initPts); setSel(0); }}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${shown.map((p, i) => `${NAMES[i]}: ${fmt(p.m)} kg at (${fmt(p.x)}, ${fmt(p.y)}) m`).join("; ")}. ${c ? `Center of mass at x = ${fmt(c.x, 2)} m${rod ? "" : `, y = ${fmt(c.y, 2)} m`}.` : "No mass yet."}`}
          className="block h-auto w-full touch-none select-none" onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
          {rod ? (
            <>
              <rect x={P(0, 0)[0] - 6} y={yBase - 4} width={10 * ppm + 12} height={8} rx={3} fill="var(--muted)" />
              {Array.from({ length: 11 }, (_, i) => <text key={i} x={P(i, 0)[0]} y={yBase + 52} textAnchor="middle" fontSize="10" fill="var(--muted)">{i}</text>)}
              <text x={W - 12} y={yBase + 68} textAnchor="end" fontSize="11" fill="var(--muted)">x (m)</text>
              {c && <path d={`M${P(c.x, 0)[0]},${yBase + 4} l-14,30 h28 Z`} fill="var(--ink)" />}
              {c && <text x={P(c.x, 0)[0]} y={yBase - 60} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">balances at {fmt(c.x, 2)} m</text>}
            </>
          ) : (
            <>
              {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={P(i, 0)[0]} y1={P(0, 0)[1]} x2={P(i, 6)[0]} y2={P(i, 6)[1]} stroke="var(--line)" strokeWidth={0.7} />)}
              {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1={P(0, i)[0]} y1={P(0, i)[1]} x2={P(10, i)[0]} y2={P(10, i)[1]} stroke="var(--line)" strokeWidth={0.7} />)}
              {Array.from({ length: 11 }, (_, i) => <text key={`xl${i}`} x={P(i, 0)[0]} y={yBase + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{i}</text>)}
              {Array.from({ length: 7 }, (_, i) => <text key={`yl${i}`} x={x0 - 8} y={P(0, i)[1] + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{i}</text>)}
            </>
          )}
          {shown.map((p, i) => p.m > 0 && c && <line key={`l${i}`} x1={P(p.x, p.y)[0]} y1={P(p.x, p.y)[1]} x2={P(c.x, c.y)[0]} y2={P(c.x, c.y)[1]} stroke={COLORS[i]} strokeOpacity={0.4} strokeDasharray="3 3" />)}
          {shown.map((p, i) => {
            const [x, y] = P(p.x, p.y);
            const rr = p.m > 0 ? 7 + Math.sqrt(p.m) * 5 : 7;
            return (
              <g key={i} tabIndex={0} role="button" aria-label={`Mass ${NAMES[i]}, ${fmt(p.m)} kg at x ${fmt(p.x)}${rod ? "" : `, y ${fmt(p.y)}`} m. Arrow keys move it.`} className="cursor-grab outline-none [&:focus-visible>circle]:stroke-[var(--ink)] [&:focus-visible>circle]:stroke-[3px]"
                onPointerDown={(e) => { drag.current = i; setSel(i); svgRef.current?.setPointerCapture(e.pointerId); }} onKeyDown={onKey(i)} onFocus={() => setSel(i)}>
                <circle cx={x} cy={rod ? y - rr - 4 : y} r={rr} fill={p.m > 0 ? COLORS[i] : "var(--surface)"} stroke={COLORS[i]} strokeWidth={2} strokeDasharray={p.m > 0 ? undefined : "3 3"} />
                <text x={x} y={(rod ? y - rr - 4 : y) + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={p.m > 0 ? "#fff" : COLORS[i]}>{NAMES[i]}</text>
              </g>
            );
          })}
          {c && (
            <g transform={`translate(${P(c.x, c.y)[0]} ${P(c.x, c.y)[1] + (rod ? 0 : 0)})`}>
              <circle r={7} fill="var(--surface)" stroke="var(--danger)" strokeWidth={2.5} />
              <path d="M-7,0 H7 M0,-7 V7" stroke="var(--danger)" strokeWidth={2} />
            </g>
          )}
          {!c && <text x={W / 2} y={40} textAnchor="middle" fontSize="12" fill="var(--danger)">Give at least one object some mass.</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Layout" value={mode} options={[{ value: "rod", label: "On a rod (1D)" }, { value: "plane", label: "In a plane (2D)" }]} onChange={setMode} />
          <Segmented label="Edit mass" value={String(sel)} options={NAMES.map((n, i) => ({ value: String(i), label: n }))} onChange={(v) => setSel(Number(v))} />
          <Slider label={`Mass ${NAMES[sel]}`} value={s.m} min={0} max={10} step={0.5} unit="kg" onChange={(v) => set(sel, { m: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={`x of ${NAMES[sel]}`} value={s.x} min={0} max={10} step={0.5} unit="m" onChange={(v) => set(sel, { x: v })} />
            {!rod && <Slider label={`y of ${NAMES[sel]}`} value={s.y} min={0} max={6} step={0.5} unit="m" onChange={(v) => set(sel, { y: v })} />}
          </div>
          <p className="text-xs text-muted">Drag a mass, or focus it and use the arrow keys.</p>
        </>
      }
      readouts={[
        { label: "Total mass M", value: `${fmt(c?.M ?? 0, 1)} kg` },
        { label: "Σ m·x", value: `${fmt(c?.mx ?? 0, 2)} kg·m` },
        { label: "x_cm = Σmx / M", value: c ? `${fmt(c.x, 3)} m` : "—", emphasis: true },
        { label: "y_cm = Σmy / M", value: c ? (rod ? "0 m (on the rod)" : `${fmt(c.y, 3)} m`) : "—", emphasis: true },
      ]}
      assumptions={[
        "Point masses; the rod itself is treated as massless.",
        "x_cm = (m₁x₁ + m₂x₂ + m₃x₃)/(m₁ + m₂ + m₃), and likewise for y. A mass of 0 kg does not count.",
        "On the rod, the support placed under x_cm balances it: the torques of the weights about that point cancel.",
        "Positions snap to 0.5 m.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Exploding projectile: the center of mass keeps its parabola
// ---------------------------------------------------------------------------

export interface ShellSetup { v0: number; deg: number; frac: number; f1: number; dv: number; dir: number; g?: number }

/** Shell trajectory, fragment velocities after the blast, and positions at time t. */
export function explode(s: ShellSetup) {
  const g = s.g ?? G;
  const th = (s.deg * Math.PI) / 180;
  const vx = s.v0 * Math.cos(th), vy = s.v0 * Math.sin(th);
  const flight = (2 * vy) / g;
  const te = s.frac * flight;
  const pe: [number, number] = [vx * te, vy * te - 0.5 * g * te * te];
  const ve: [number, number] = [vx, vy - g * te];
  const u = [Math.cos((s.dir * Math.PI) / 180), Math.sin((s.dir * Math.PI) / 180)];
  const f2 = 1 - s.f1;
  const v1: [number, number] = [ve[0] + f2 * s.dv * u[0], ve[1] + f2 * s.dv * u[1]];
  const v2: [number, number] = [ve[0] - s.f1 * s.dv * u[0], ve[1] - s.f1 * s.dv * u[1]];
  const land = (v: [number, number]) => te + (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * pe[1])) / g;
  const t1 = land(v1), t2 = land(v2);
  const shellAt = (t: number): [number, number] => [vx * t, vy * t - 0.5 * g * t * t];
  const fragAt = (v: [number, number], tl: number, t: number): [number, number] => {
    const tt = Math.min(t, tl) - te;
    return [pe[0] + v[0] * tt, Math.max(0, pe[1] + v[1] * tt - 0.5 * g * tt * tt)];
  };
  const at = (t: number) => {
    if (t <= te) { const p = shellAt(t); return { p1: p, p2: p, cm: p, exploded: false }; }
    const p1 = fragAt(v1, t1, t), p2 = fragAt(v2, t2, t);
    return { p1, p2, cm: [s.f1 * p1[0] + f2 * p2[0], s.f1 * p1[1] + f2 * p2[1]] as [number, number], exploded: true };
  };
  return { te, pe, ve, v1, v2, t1, t2, flight, firstLand: Math.min(t1, t2), end: Math.max(t1, t2), shellAt, at, range: vx * flight };
}

export function ExplodingShell({ params }: SimProps) {
  const init: ShellSetup = {
    v0: num(params, "speed", 20, 10, 30), deg: num(params, "angle", 60, 20, 80), frac: num(params, "when", 0.5, 0.1, 0.9),
    f1: num(params, "split", 0.4, 0.2, 0.8), dv: num(params, "blast", 8, 0, 20), dir: num(params, "direction", 30, 0, 360),
  };
  const [cfg, setCfg] = useState<ShellSetup>(init);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const e = explode(cfg);
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= e.end) { setRunning(false); return e.end; } return n; }));
  const upd = (k: keyof ShellSetup) => (v: number) => { setCfg((c) => ({ ...c, [k]: v })); setT(0); setRunning(false); };
  const now = e.at(t);
  // world → screen with equal scales
  const samples: [number, number][] = [];
  for (let i = 0; i <= 60; i++) { const tt = (e.end * i) / 60; const a = e.at(tt); samples.push(a.p1, a.p2); }
  for (let i = 0; i <= 30; i++) samples.push(e.shellAt((e.flight * i) / 30));
  const xMin = Math.min(0, ...samples.map((p) => p[0])), xMax = Math.max(1, ...samples.map((p) => p[0]));
  const yMax = Math.max(1, ...samples.map((p) => p[1]));
  const H = 300, gx = 20, gy = 30, gw = W - 40, gh = H - 70;
  const k = Math.min(gw / (xMax - xMin), gh / yMax);
  const S = (p: [number, number]) => [gx + (p[0] - xMin) * k, gy + gh - p[1] * k] as const;
  const path = (f: (tt: number) => [number, number], t0: number, t1: number, n = 50) => Array.from({ length: n + 1 }, (_, i) => { const p = S(f(t0 + ((t1 - t0) * i) / n)); return `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join("");
  const f2 = 1 - cfg.f1;
  const showCm = t <= e.firstLand + 1e-9;
  const pBefore = [e.ve[0], e.ve[1]];
  const pAfter = [cfg.f1 * e.v1[0] + f2 * e.v2[0], cfg.f1 * e.v1[1] + f2 * e.v2[1]];
  return (
    <SimShell
      subject="physics"
      title="Exploding projectile"
      onReset={() => { setCfg(init); setT(0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A shell launched at ${fmt(cfg.v0)} m/s and ${fmt(cfg.deg)}° bursts at ${fmt(e.te, 2)} s into fragments of ${fmt(cfg.f1 * 100)}% and ${fmt(f2 * 100)}% of its mass. Until the first fragment lands at ${fmt(e.firstLand, 2)} s, their center of mass follows the original parabola, which would land at ${fmt(e.range, 1)} m.`} className="block h-auto w-full select-none">
          <line x1={0} y1={gy + gh} x2={W} y2={gy + gh} stroke="var(--muted)" strokeWidth={2} />
          <path d={path(e.shellAt, 0, e.flight)} fill="none" stroke="var(--ink)" strokeDasharray="5 5" strokeOpacity={0.5} />
          <text x={S([e.range, 0])[0]} y={gy + gh + 16} textAnchor="middle" fontSize="10" fill="var(--muted)">{fmt(e.range, 1)} m</text>
          {t > e.te && <path d={path((tt) => e.at(tt).p1, e.te, Math.min(t, e.t1))} fill="none" stroke="var(--physics)" strokeWidth={2} />}
          {t > e.te && <path d={path((tt) => e.at(tt).p2, e.te, Math.min(t, e.t2))} fill="none" stroke="var(--math)" strokeWidth={2} />}
          <path d={path(e.shellAt, 0, Math.min(t, e.te), 30)} fill="none" stroke="var(--chem)" strokeWidth={2} />
          {t >= e.te && <circle cx={S(e.pe)[0]} cy={S(e.pe)[1]} r={10} fill="var(--warning)" opacity={0.5} />}
          {!now.exploded ? (
            <circle cx={S(now.p1)[0]} cy={S(now.p1)[1]} r={7} fill="var(--chem)" />
          ) : (
            <>
              <circle cx={S(now.p1)[0]} cy={S(now.p1)[1]} r={4 + cfg.f1 * 6} fill="var(--physics)" />
              <circle cx={S(now.p2)[0]} cy={S(now.p2)[1]} r={4 + f2 * 6} fill="var(--math)" />
            </>
          )}
          {showCm && now.exploded && (
            <g transform={`translate(${S(now.cm)[0]} ${S(now.cm)[1]})`}>
              <circle r={6} fill="var(--surface)" stroke="var(--danger)" strokeWidth={2.5} />
              <path d="M-6,0 H6 M0,-6 V6" stroke="var(--danger)" strokeWidth={2} />
            </g>
          )}
          <text x={10} y={18} fontSize="12" fill="var(--muted)">t = {fmt(t, 2)} s · dashed: the unexploded parabola · ⊕ center of mass{!showCm ? " (hidden after a fragment lands: the ground now pushes on it)" : ""}</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Launch speed" value={cfg.v0} min={10} max={30} step={1} unit="m/s" onChange={upd("v0")} />
            <Slider label="Launch angle" value={cfg.deg} min={20} max={80} step={1} unit="°" onChange={upd("deg")} />
            <Slider label="Burst time" value={cfg.frac} min={0.1} max={0.9} step={0.05} format={(v) => `${fmt(v * 100)}% of flight`} onChange={upd("frac")} />
            <Slider label="Fragment A share" value={cfg.f1} min={0.2} max={0.8} step={0.05} format={(v) => `${fmt(v * 100)}%`} onChange={upd("f1")} />
            <Slider label="Blast speed" value={cfg.dv} min={0} max={20} step={1} unit="m/s" onChange={upd("dv")} />
            <Slider label="Blast direction" value={cfg.dir} min={0} max={360} step={15} unit="°" onChange={upd("dir")} />
          </div>
          <PlayControls running={running} playLabel="Launch" done={t >= e.end} onToggle={() => setRunning((q) => !q)} onRestart={() => { setT(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Fragment A velocity", value: `(${fmt(e.v1[0], 1)}, ${fmt(e.v1[1], 1)}) m/s` },
        { label: "Fragment B velocity", value: `(${fmt(e.v2[0], 1)}, ${fmt(e.v2[1], 1)}) m/s` },
        { label: "Momentum per kg before → after burst", value: `(${fmt(pBefore[0], 1)}, ${fmt(pBefore[1], 1)}) → (${fmt(pAfter[0], 1)}, ${fmt(pAfter[1], 1)})`, emphasis: true },
        { label: "Center of mass vs parabola", value: showCm ? (now.exploded ? `off by ${fmt(Math.hypot(now.cm[0] - e.shellAt(t)[0], now.cm[1] - e.shellAt(t)[1]), 3)} m` : "same point") : "a fragment has landed", emphasis: true },
      ]}
      assumptions={[
        "No air resistance; g = 9.8 m/s². The burst is instantaneous and its forces are internal, so the fragments' total momentum is unchanged.",
        "Blast speed is the fragments' speed relative to each other, shared so that A gets (1 − share)·Δv and B gets share·Δv in opposite directions. Direction is measured from +x (0° = forward, 90° = up).",
        "Gravity is the only external force, so the center of mass follows the original parabola until a fragment hits the ground; then the ground's force changes the system's motion.",
        "Both axes use the same scale, which zooms to fit the fragments' paths.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Rod with varying density: center of mass by integration
// ---------------------------------------------------------------------------

/** λ(x) = a + b·xⁿ on [0, L]: exact mass and center of mass. */
export function rodCm(a: number, b: number, n: number, L: number) {
  const M = a * L + (b * L ** (n + 1)) / (n + 1);
  const Mx = (a * L * L) / 2 + (b * L ** (n + 2)) / (n + 2);
  return { M, x: M > 0 ? Mx / M : NaN };
}
/** Same, approximated by N slices treated as point masses at their midpoints. */
export function rodCmSlices(a: number, b: number, n: number, L: number, N: number) {
  const dx = L / N;
  let M = 0, Mx = 0;
  for (let i = 0; i < N; i++) { const x = (i + 0.5) * dx; const m = (a + b * x ** n) * dx; M += m; Mx += m * x; }
  return { M, x: M > 0 ? Mx / M : NaN };
}

export function RodDensity({ params }: SimProps) {
  const init = { a: num(params, "a", 0, 0, 6), b: num(params, "b", 3, 0, 6), n: Math.round(num(params, "power", 1, 1, 2)), L: num(params, "length", 2, 1, 4), N: Math.round(num(params, "slices", 8, 1, 40)) };
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [n, setN] = useState(init.n);
  const [L, setL] = useState(init.L);
  const [N, setNs] = useState(init.N);
  const ex = rodCm(a, b, n, L);
  const ap = rodCmSlices(a, b, n, L, N);
  const lam = (x: number) => a + b * x ** n;
  const lamMax = Math.max(lam(L), a, 0.5);
  const H = 300, x0 = 50, x1 = W - 30;
  const sx = (x: number) => x0 + (x / 4) * (x1 - x0);
  const dx = L / N;
  const rodY = 220;
  const curve: [number, number][] = Array.from({ length: 81 }, (_, i) => { const x = (L * i) / 80; return [x, lam(x)]; });
  const formula = `λ(x) = ${a ? `${fmt(a, 1)}` : ""}${a && b ? " + " : ""}${b ? `${fmt(b, 1)}x${n === 2 ? "²" : ""}` : ""}${!a && !b ? "0" : ""} kg/m`;
  return (
    <SimShell
      subject="physics"
      title="Center of mass of a nonuniform rod"
      onReset={() => { setA(init.a); setB(init.b); setN(init.n); setL(init.L); setNs(init.N); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(L, 1)} m rod with ${formula}. Mass ${fmt(ex.M, 3)} kg, center of mass at ${Number.isFinite(ex.x) ? fmt(ex.x, 3) : "—"} m; the geometric center is at ${fmt(L / 2, 2)} m. ${N} slices give ${Number.isFinite(ap.x) ? fmt(ap.x, 3) : "—"} m.`} className="block h-auto w-full select-none">
          <Plot x={x0} y={24} w={x1 - x0} h={120} xDom={[0, 4]} yDom={[0, lamMax * 1.15]} xLabel="x (m)" yLabel="density λ (kg/m)" xTicks={[0, 1, 2, 3, 4]} yTicks={[0, Number(lamMax.toFixed(1))]}
            series={[{ pts: curve, color: "var(--physics)", width: 2.5 }]}>
            {(px, py) => Array.from({ length: N }, (_, i) => {
              const xm = (i + 0.5) * dx;
              return <rect key={i} x={px(i * dx)} y={py(lam(xm))} width={Math.max(0.5, px(dx) - px(0) - 1)} height={py(0) - py(lam(xm))} fill="var(--physics)" opacity={0.22} />;
            })}
          </Plot>
          {Array.from({ length: N }, (_, i) => {
            const xm = (i + 0.5) * dx;
            return <rect key={i} x={sx(i * dx)} y={rodY - 10} width={Math.max(0.5, sx(dx) - sx(0))} height={20} fill="var(--physics)" opacity={0.15 + (0.85 * lam(xm)) / lamMax} />;
          })}
          <rect x={sx(0)} y={rodY - 10} width={sx(L) - sx(0)} height={20} fill="none" stroke="var(--ink)" />
          <line x1={sx(L / 2)} y1={rodY - 22} x2={sx(L / 2)} y2={rodY + 22} stroke="var(--muted)" strokeDasharray="3 3" />
          <text x={sx(L / 2)} y={rodY - 26} textAnchor="middle" fontSize="10" fill="var(--muted)">middle</text>
          {Number.isFinite(ex.x) && (
            <>
              <path d={`M${sx(ex.x)},${rodY + 10} l-12,26 h24 Z`} fill="var(--danger)" />
              <text x={sx(ex.x)} y={rodY + 52} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--danger)">x_cm = {fmt(ex.x, 3)} m</text>
            </>
          )}
          {Number.isFinite(ap.x) && <circle cx={sx(ap.x)} cy={rodY} r={4} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />}
          {!Number.isFinite(ex.x) && <text x={W / 2} y={rodY + 40} textAnchor="middle" fontSize="12" fill="var(--danger)">The rod has no mass: raise a or b.</text>}
          <text x={x0} y={H - 6} fontSize="11" fill="var(--muted)">{formula} · darker = denser · ○ = estimate from {N} slices</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Constant part a" value={a} min={0} max={6} step={0.5} unit="kg/m" onChange={setA} />
            <Slider label="Growth b" value={b} min={0} max={6} step={0.5} onChange={setB} />
          </div>
          <Segmented label="Power of x" value={String(n)} options={[{ value: "1", label: "a + bx" }, { value: "2", label: "a + bx²" }]} onChange={(v) => setN(Number(v))} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Rod length" value={L} min={1} max={4} step={0.5} unit="m" onChange={setL} />
            <Slider label="Slices" value={N} min={1} max={40} step={1} onChange={setNs} />
          </div>
        </>
      }
      readouts={[
        { label: "Mass M = ∫λ dx", value: `${fmt(ex.M, 3)} kg` },
        { label: "x_cm = (1/M)∫xλ dx", value: Number.isFinite(ex.x) ? `${fmt(ex.x, 3)} m` : "—", emphasis: true },
        { label: `Estimate from ${N} slices`, value: Number.isFinite(ap.x) ? `${fmt(ap.x, 3)} m` : "—" },
        { label: "Geometric middle", value: `${fmt(L / 2, 2)} m` },
      ]}
      assumptions={[
        "A thin rod from x = 0 to x = L with linear density λ(x) = a + bxⁿ (kg/m); dm = λ dx.",
        "M = ∫₀ᴸ λ dx and x_cm = (1/M)∫₀ᴸ xλ dx, computed exactly. The estimate treats each slice as a point mass at its midpoint, Σmᵢxᵢ/Σmᵢ, and approaches the integral as slices get thinner.",
        "The support drawn under x_cm would balance the rod. With b > 0, x_cm sits past the middle, toward the denser end.",
      ]}
    />
  );
}
