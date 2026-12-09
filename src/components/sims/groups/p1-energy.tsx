// p1 mechanics, part 3: work, power and energy. Work done by each force on a pulled sled,
// a motor lifting a load (P = Fv), motion on a potential-energy curve U(x), and
// Newton's second law with forces that vary with time or position.

import { useMemo, useState } from "react";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, G, PlayControls, Plot, W, niceDomain, pickParam } from "./p1-common";

// ---------------------------------------------------------------------------
// Work by each force on a sled pulled at an angle
// ---------------------------------------------------------------------------

/** Work done by each force when a sled of mass m is pulled with F at deg above the direction of motion through d. */
export function sledWork(F: number, deg: number, d: number, m: number, mu: number, g = G) {
  const th = (deg * Math.PI) / 180;
  const Fx = F * Math.cos(th), Fy = F * Math.sin(th);
  const N = Math.max(0, m * g - Fy);
  const f = mu * N;
  const WF = Fx * d, Wf = -f * d;
  return { Fx, Fy, N, f, WF, Wf, WN: 0, Wg: 0, net: WF + Wf, lifts: Fy > m * g };
}

export function WorkAngle({ params }: SimProps) {
  const init = { F: num(params, "force", 50, 10, 200), deg: num(params, "angle", 30, 0, 180), d: num(params, "distance", 10, 1, 20), m: num(params, "mass", 10, 1, 50), mu: num(params, "mu", 0, 0, 0.8) };
  const [F, setF] = useState(init.F);
  const [deg, setDeg] = useState(init.deg);
  const [d, setD] = useState(init.d);
  const [m, setM] = useState(init.m);
  const [mu, setMu] = useState(init.mu);
  const [prog, setProg] = useState(0); // fraction of d covered
  const [running, setRunning] = useState(false);
  useAnimation(running, (dt) => setProg((p) => { const n = p + dt / 2.5; if (n >= 1) { setRunning(false); return 1; } return n; }));
  const restart = () => { setProg(0); setRunning(false); };
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); restart(); };
  const full = sledWork(F, deg, d, m, mu);
  const now = sledWork(F, deg, d * prog, m, mu);
  const H = 320, floor = 120, ppm = 18, x0 = 50;
  const sx = x0 + d * prog * ppm;
  const th = (deg * Math.PI) / 180;
  const k = 60 / Math.max(m * G, F, 1);
  const cx = sx + 22, cy = floor - 14;
  const bars = [
    { label: "Pull", w: now.WF, max: full.WF, color: "var(--primary)" },
    { label: "Friction", w: now.Wf, max: full.Wf, color: "var(--chem)" },
    { label: "Normal", w: 0, max: 0, color: "var(--success)" },
    { label: "Gravity", w: 0, max: 0, color: "var(--ink)" },
    { label: "Net", w: now.net, max: full.net, color: "var(--danger)" },
  ];
  const wMax = Math.max(1, ...bars.map((b) => Math.abs(b.max)));
  const by0 = 250, bh = 60, bw = 56, bgap = (W - 40 - 5 * bw) / 4;
  return (
    <SimShell
      subject="physics"
      title="Work done by each force"
      onReset={() => { setF(init.F); setDeg(init.deg); setD(init.d); setM(init.m); setMu(init.mu); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(F)} N pull at ${fmt(deg)}° moves a ${fmt(m)} kg sled ${fmt(d)} m. Work by the pull ${fmt(full.WF, 1)} J, by friction ${fmt(full.Wf, 1)} J, by the normal force and gravity 0 J; net work ${fmt(full.net, 1)} J.`} className="block h-auto w-full select-none">
          <line x1={0} y1={floor} x2={W} y2={floor} stroke="var(--muted)" strokeWidth={2} />
          <line x1={x0 + 22} y1={floor + 14} x2={x0 + 22 + d * ppm} y2={floor + 14} stroke="var(--muted)" strokeDasharray="4 3" />
          <text x={x0 + 22 + (d * ppm) / 2} y={floor + 28} textAnchor="middle" fontSize="11" fill="var(--muted)">d = {fmt(d)} m (moving right)</text>
          <rect x={sx} y={floor - 28} width={44} height={24} rx={6} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={2} />
          <Arrow x1={cx} y1={cy} x2={cx + Math.cos(th) * F * k} y2={cy - Math.sin(th) * F * k} color="var(--primary)" label="F" />
          {Math.abs(Math.cos(th)) > 0.02 && Math.abs(Math.sin(th)) > 0.02 && (
            <>
              <line x1={cx} y1={cy} x2={cx + Math.cos(th) * F * k} y2={cy} stroke="var(--primary)" strokeDasharray="3 3" />
              <line x1={cx + Math.cos(th) * F * k} y1={cy} x2={cx + Math.cos(th) * F * k} y2={cy - Math.sin(th) * F * k} stroke="var(--primary)" strokeDasharray="3 3" />
            </>
          )}
          <Arrow x1={cx} y1={cy} x2={cx} y2={cy - full.N * k} color="var(--success)" label="N" labelDx={-12} labelDy={8} />
          <Arrow x1={cx} y1={cy} x2={cx} y2={cy + m * G * k} color="var(--ink)" label="mg" labelDx={-16} labelDy={-6} />
          <Arrow x1={sx} y1={floor - 4} x2={sx - full.f * k} y2={floor - 4} color="var(--chem)" label="f" labelPos="mid" labelDy={-22} />
          {full.lifts && <text x={W / 2} y={20} textAnchor="middle" fontSize="12" fill="var(--danger)">The upward part of F exceeds mg: the sled would lift off.</text>}
          <line x1={20} y1={by0} x2={W - 20} y2={by0} stroke="var(--muted)" />
          <text x={20} y={by0 - bh - 8} fontSize="11" fill="var(--muted)">work so far (J): above the line positive, below negative</text>
          {bars.map((b, i) => {
            const x = 20 + i * (bw + bgap);
            const h = (b.w / wMax) * bh;
            return (
              <g key={b.label}>
                <rect x={x} y={h >= 0 ? by0 - h : by0} width={bw} height={Math.abs(h)} fill={b.color} opacity={0.8} rx={2} />
                <text x={x + bw / 2} y={by0 + (h < 0 ? Math.abs(h) + 13 : 13)} textAnchor="middle" fontSize="10" fill="var(--muted)">{b.label}</text>
                <text x={x + bw / 2} y={h >= 0 ? by0 - h - 4 : by0 + Math.abs(h) + 25} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">{fmt(b.w, 0)}</text>
              </g>
            );
          })}
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Pull F" value={F} min={10} max={200} step={5} unit="N" onChange={change(setF)} />
            <Slider label="Angle θ" value={deg} min={0} max={180} step={5} unit="°" onChange={change(setDeg)} />
            <Slider label="Distance d" value={d} min={1} max={20} step={1} unit="m" onChange={change(setD)} />
            <Slider label="Mass" value={m} min={1} max={50} step={1} unit="kg" onChange={change(setM)} />
          </div>
          <Slider label="Friction μk" value={mu} min={0} max={0.8} step={0.05} onChange={change(setMu)} />
          <PlayControls running={running} playLabel="Pull" done={prog >= 1} onToggle={() => setRunning((q) => !q)} onRestart={() => { setProg(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Work by pull Fd cos θ", value: `${fmt(full.WF, 1)} J`, emphasis: true },
        { label: "Work by friction", value: `${fmt(full.Wf, 1)} J` },
        { label: "Work by N and mg", value: "0 J" },
        { label: "Net work", value: `${fmt(full.net, 1)} J`, emphasis: true },
        { label: "F cos θ (along motion)", value: `${fmt(full.Fx, 1)} N` },
        { label: "Normal force", value: `${fmt(full.N, 1)} N` },
      ]}
      assumptions={[
        "The sled is moved a distance d to the right along level ground; W = Fd cos θ for each constant force, with θ measured from the direction of motion.",
        "Normal force and gravity are perpendicular to the motion, so they do zero work. The upward part of the pull reduces N = mg − F sin θ, and kinetic friction is μk·N.",
        "The bars fill in as the sled moves; their heights share one scale. g = 9.8 m/s².",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Motor lifting a load: power = force × velocity
// ---------------------------------------------------------------------------

export type LiftMode = "steady" | "accelerate";

/** State of a load lifted from rest (accelerate) or at constant speed (steady) after time t. */
export function lift(mode: LiftMode, m: number, v: number, a: number, t: number, g = G) {
  if (mode === "steady") {
    const F = m * g, y = v * t;
    return { y, vel: v, F, P: F * v, W: F * y };
  }
  const F = m * (g + a), vel = a * t, y = 0.5 * a * t * t;
  return { y, vel, F, P: F * vel, W: F * y };
}

export const liftTime = (mode: LiftMode, h: number, v: number, a: number) => (mode === "steady" ? h / v : Math.sqrt((2 * h) / a));

export function CranePower({ params }: SimProps) {
  const init = {
    mode: pickParam(params, "mode", ["steady", "accelerate"] as const, "steady"),
    m: num(params, "mass", 50, 10, 1000), v: num(params, "speed", 1.5, 0.2, 5), a: num(params, "accel", 1, 0.2, 3), h: num(params, "height", 3, 2, 20),
  };
  const [mode, setMode] = useState<LiftMode>(init.mode);
  const [m, setM] = useState(init.m);
  const [v, setV] = useState(init.v);
  const [a, setA] = useState(init.a);
  const [h, setH] = useState(init.h);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const T = liftTime(mode, h, v, a);
  const rate = Math.max(1, T / 6);
  useAnimation(running, (dt) => setT((x) => { const n = x + dt * rate; if (n >= T) { setRunning(false); return T; } return n; }));
  const restart = () => { setT(0); setRunning(false); };
  const change = <V,>(fn: (x: V) => void) => (x: V) => { fn(x); restart(); };
  const s = lift(mode, m, v, a, t);
  const end = lift(mode, m, v, a, T);
  const H = 300;
  const base = 270, topY = 40, ppm = (base - topY - 40) / 20;
  const ly = base - s.y * ppm;
  const box = 22 + Math.sqrt(m) * 1.2;
  const pts: [number, number][] = Array.from({ length: 41 }, (_, i) => { const tt = (T * i) / 40; return [tt, lift(mode, m, v, a, tt).P]; });
  const done = pts.filter(([tt]) => tt <= t).concat([[t, s.P]]);
  const pMax = Math.max(...pts.map(([, p]) => p), 1);
  const unitP = (p: number) => (p >= 1000 ? `${fmt(p / 1000, 2)} kW` : `${fmt(p, 0)} W`);
  return (
    <SimShell
      subject="physics"
      title="Motor power: P = Fv"
      onReset={() => { setMode(init.mode); setM(init.m); setV(init.v); setA(init.a); setH(init.h); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A motor lifts ${fmt(m)} kg ${fmt(h)} m ${mode === "steady" ? `at a steady ${fmt(v, 1)} m/s` : `from rest with acceleration ${fmt(a, 1)} m/s²`}. Cable force ${fmt(s.F, 0)} N, speed ${fmt(s.vel, 2)} m/s, power ${unitP(s.P)}; work so far ${fmt(s.W, 0)} J, the area under the power–time graph.`} className="block h-auto w-full select-none">
          <rect x={20} y={topY - 24} width={120} height={20} rx={4} fill="var(--muted)" />
          <circle cx={110} cy={topY - 14} r={13} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
          <text x={50} y={topY - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">MOTOR</text>
          <line x1={20} y1={base} x2={200} y2={base} stroke="var(--muted)" strokeWidth={2} />
          <line x1={170} y1={base} x2={170} y2={base - h * ppm} stroke="var(--success)" strokeDasharray="4 3" />
          <text x={176} y={base - h * ppm + 4} fontSize="10" fill="var(--success)">{fmt(h)} m</text>
          <line x1={123} y1={topY - 14} x2={123} y2={ly - box} stroke="var(--ink)" strokeWidth={1.5} />
          <rect x={123 - box / 2} y={ly - box} width={box} height={box} rx={3} fill="var(--physics)" />
          <Arrow x1={123 - box / 2 - 10} y1={ly - box / 2} x2={123 - box / 2 - 10} y2={ly - box / 2 - 40} color="var(--primary)" label="F" labelDx={-10} />
          {s.vel > 0 && <Arrow x1={123 + box / 2 + 10} y1={ly - box / 2} x2={123 + box / 2 + 10} y2={ly - box / 2 - Math.min(50, s.vel * 12)} color="var(--success)" label="v" labelDx={10} />}
          <Plot x={262} y={40} w={200} h={200} xDom={[0, T]} yDom={[0, pMax * 1.15]} xLabel="time (s)" yLabel="power (W)" xTicks={[0, Number(T.toFixed(2))]} yTicks={[0, Math.round(pMax)]}
            series={[{ pts, color: "var(--physics)", width: 2.5 }]} fill={[{ pts: done, color: "var(--physics)", opacity: 0.3 }]}>
            {(px, py) => <circle cx={px(t)} cy={py(s.P)} r={5} fill="var(--danger)" />}
          </Plot>
          <text x={362} y={292} textAnchor="middle" fontSize="11" fill="var(--muted)">shaded area = work done = {fmt(s.W, 0)} J</text>
          {rate > 1 && <text x={10} y={H - 6} fontSize="10" fill="var(--muted)">playback {fmt(rate, 1)}× real time</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Lift" value={mode} options={[{ value: "steady", label: "Constant speed" }, { value: "accelerate", label: "Speeding up from rest" }]} onChange={change(setMode)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Load mass" value={m} min={10} max={1000} step={10} unit="kg" onChange={change(setM)} />
            <Slider label="Lift height" value={h} min={2} max={20} step={1} unit="m" onChange={change(setH)} />
          </div>
          {mode === "steady"
            ? <Slider label="Lifting speed" value={v} min={0.2} max={5} step={0.1} unit="m/s" onChange={change(setV)} />
            : <Slider label="Acceleration" value={a} min={0.2} max={3} step={0.1} unit="m/s²" onChange={change(setA)} />}
          <PlayControls running={running} playLabel="Lift" done={t >= T} onToggle={() => setRunning((q) => !q)} onRestart={() => { setT(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Cable force F", value: `${fmt(s.F, 0)} N` },
        { label: "Speed v", value: `${fmt(s.vel, 2)} m/s` },
        { label: "Power P = Fv", value: unitP(s.P), emphasis: true },
        { label: "In horsepower", value: `${fmt(s.P / 746, 2)} hp` },
        { label: "Work so far", value: `${fmt(s.W, 0)} J` },
        { label: "Whole lift: W/t", value: `${fmt(end.W, 0)} J in ${fmt(T, 2)} s = ${unitP(end.W / T)}`, emphasis: true },
      ]}
      assumptions={[
        "g = 9.8 m/s²; the cable is massless and there is no friction or air resistance.",
        "Constant speed: F = mg, so P = mgv stays constant. Speeding up from rest: F = m(g + a) and v = at, so P = Fv grows linearly with time.",
        "Work done by the motor is W = Fy = ∫P dt, the shaded area under the power–time graph. 1 hp ≈ 746 W.",
        "Long lifts are played back faster than real time (shown in the corner); all readouts use real time.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Motion on a potential-energy curve U(x)
// ---------------------------------------------------------------------------

export type Potential = "spring" | "ball" | "double" | "cubic" | "bond";

interface PotDef { label: string; U: (x: number) => number; dU: (x: number) => number; dom: [number, number]; yr: [number, number]; eq: { x: number; stable: boolean }[]; x0: number; v0: number; floor?: boolean; formula: string; xName: string }

export const POTENTIALS: Record<Potential, PotDef> = {
  spring: { label: "Spring", formula: "U = ½kx², k = 2 N/m", U: (x) => x * x, dU: (x) => 2 * x, dom: [-3, 3], yr: [-0.5, 9], eq: [{ x: 0, stable: true }], x0: 2, v0: 0, xName: "x" },
  ball: { label: "Ball and Earth", formula: "U = mgy (m = 1 kg)", U: (x) => G * x, dU: () => G, dom: [0, 5], yr: [-2, 50], eq: [], x0: 4, v0: 0, floor: true, xName: "height y" },
  double: { label: "Double well", formula: "U = x⁴ − 2x²", U: (x) => x ** 4 - 2 * x * x, dU: (x) => 4 * x ** 3 - 4 * x, dom: [-2, 2], yr: [-1.5, 8], eq: [{ x: -1, stable: true }, { x: 0, stable: false }, { x: 1, stable: true }], x0: 0.3, v0: 0, xName: "x" },
  cubic: { label: "Cubic", formula: "U = 2x³ − 6x", U: (x) => 2 * x ** 3 - 6 * x, dU: (x) => 6 * x * x - 6, dom: [-2.5, 2.3], yr: [-8, 10], eq: [{ x: -1, stable: false }, { x: 1, stable: true }], x0: 0, v0: 0, xName: "x" },
  bond: { label: "Chemical bond", formula: "U = 4(1 − e^(−1.5(x−1)))² − 4", U: (x) => 4 * (1 - Math.exp(-1.5 * (x - 1))) ** 2 - 4, dU: (x) => 12 * (1 - Math.exp(-1.5 * (x - 1))) * Math.exp(-1.5 * (x - 1)), dom: [0.5, 5], yr: [-4.5, 3], eq: [{ x: 1, stable: true }], x0: 0.75, v0: 0, xName: "separation x" },
};

/** Points where U(x) = E inside the domain (turning points), found by bisection on a grid. */
export function turningPoints(p: PotDef, E: number) {
  const out: number[] = [];
  const n = 400;
  const [a, b] = p.dom;
  let xPrev = a, fPrev = p.U(a) - E;
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n, f = p.U(x) - E;
    if (fPrev === 0) out.push(xPrev);
    else if (fPrev * f < 0) {
      let lo = xPrev, hi = x;
      for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if ((p.U(lo) - E) * (p.U(mid) - E) <= 0) hi = mid; else lo = mid; }
      out.push((lo + hi) / 2);
    }
    xPrev = x; fPrev = f;
  }
  return out;
}

/** Velocity-Verlet step for a 1 kg particle on U(x); a floor at x = 0 reflects it elastically. */
export function potStep(p: PotDef, s: { x: number; v: number }, dt: number) {
  const a0 = -p.dU(s.x);
  let x = s.x + s.v * dt + 0.5 * a0 * dt * dt;
  let v = s.v + 0.5 * (a0 - p.dU(x)) * dt;
  if (p.floor && x < 0) { x = -x; v = -v; }
  return { x, v };
}

export function PotentialGraph({ params }: SimProps) {
  const initKind = pickParam(params, "potential", ["spring", "ball", "double", "cubic", "bond"] as const, "double");
  const startFor = (kind: Potential, x?: number, v?: number) => {
    const P = POTENTIALS[kind];
    return { x: Math.min(P.dom[1], Math.max(P.dom[0], x ?? P.x0)), v: v ?? P.v0 };
  };
  const init0 = startFor(initKind, num(params, "x0", POTENTIALS[initKind].x0), num(params, "v0", POTENTIALS[initKind].v0, -5, 5));
  const [kind, setKind] = useState<Potential>(initKind);
  const [x0, setX0] = useState(init0.x);
  const [v0, setV0] = useState(init0.v);
  const [s, setS] = useState({ x: init0.x, v: init0.v, out: false });
  const [running, setRunning] = useState(false);
  const P = POTENTIALS[kind];
  const E = P.U(x0) + 0.5 * v0 * v0;
  useAnimation(running, (dt) => setS((q) => {
    let st = { x: q.x, v: q.v };
    const n = 30;
    for (let i = 0; i < n; i++) st = potStep(P, st, dt / n);
    const out = st.x < P.dom[0] || st.x > P.dom[1];
    if (out) { setRunning(false); st.x = Math.min(P.dom[1], Math.max(P.dom[0], st.x)); }
    return { ...st, out };
  }));
  const restartWith = (x: number, v: number) => { setRunning(false); setS({ x, v, out: false }); };
  const U = P.U(s.x), K = Math.max(0, E - U), F = -P.dU(s.x);
  const tps = useMemo(() => turningPoints(P, E), [P, E]);
  const H = 320;
  const gx = 50, gy = 30, gw = W - 70, gh = 220;
  const curve: [number, number][] = Array.from({ length: 201 }, (_, i) => { const x = P.dom[0] + ((P.dom[1] - P.dom[0]) * i) / 200; return [x, Math.min(P.yr[1], Math.max(P.yr[0], P.U(x)))]; });
  const eqText = P.eq.length ? P.eq.map((e) => `${e.stable ? "stable" : "unstable"} at ${fmt(e.x, 2)}`).join("; ") : "none (the force never vanishes)";
  const fScale = 60 / Math.max(...curve.map(([x]) => Math.abs(P.dU(x))).filter((v) => v < 1e6), 1);
  return (
    <SimShell
      subject="physics"
      title="Energy on a potential-energy graph"
      onReset={() => { setKind(initKind); setX0(init0.x); setV0(init0.v); restartWith(init0.x, init0.v); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${P.label}: ${P.formula}. Total energy ${fmt(E, 2)} J. At x = ${fmt(s.x, 2)} m, U = ${fmt(U, 2)} J, kinetic ${fmt(K, 2)} J, force ${fmt(F, 2)} N. Turning points: ${tps.length ? tps.map((t) => fmt(t, 2)).join(", ") : "none on the graph"}. Equilibria: ${eqText}.`} className="block h-auto w-full select-none">
          <Plot x={gx} y={gy} w={gw} h={gh} xDom={P.dom} yDom={P.yr} xLabel={`${P.xName} (m)`} yLabel="energy (J)" xTicks={[P.dom[0], 0, P.dom[1]].filter((v, i, arr) => v >= P.dom[0] && arr.indexOf(v) === i)} yTicks={[P.yr[0], 0, P.yr[1]]}
            series={[{ pts: curve, color: "var(--math)", width: 2.5 }]}>
            {(px, py) => {
              const Ey = py(Math.min(P.yr[1], E));
              return (
                <>
                  {E <= P.yr[1] && <line x1={px(P.dom[0])} y1={Ey} x2={px(P.dom[1])} y2={Ey} stroke="var(--danger)" strokeDasharray="6 4" strokeWidth={1.5} />}
                  {E <= P.yr[1] && <text x={px(P.dom[1]) - 4} y={Ey - 5} textAnchor="end" fontSize="11" fill="var(--danger)">E = {fmt(E, 2)} J</text>}
                  {tps.map((tp) => <line key={tp} x1={px(tp)} y1={gy} x2={px(tp)} y2={gy + gh} stroke="var(--danger)" strokeOpacity={0.4} />)}
                  {P.eq.map((e) => <circle key={e.x} cx={px(e.x)} cy={py(P.U(e.x))} r={5} fill={e.stable ? "var(--success)" : "var(--surface)"} stroke="var(--success)" strokeWidth={2} />)}
                  {K > 0 && E <= P.yr[1] && <line x1={px(s.x)} y1={py(Math.min(P.yr[1], U))} x2={px(s.x)} y2={Ey} stroke="var(--physics)" strokeWidth={6} strokeOpacity={0.5} />}
                  <circle cx={px(s.x)} cy={py(Math.max(P.yr[0], Math.min(P.yr[1], U)))} r={8} fill="var(--physics)" />
                  <Arrow x1={px(s.x)} y1={gy + gh + 34} x2={px(s.x) + F * fScale} y2={gy + gh + 34} color="var(--chem)" label="F = −dU/dx" labelPos="mid" labelDy={20} />
                </>
              );
            }}
          </Plot>
          {s.out && <text x={W / 2} y={20} textAnchor="middle" fontSize="12" fill="var(--danger)">The particle left the graph: nothing turns it back on this side.</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Potential" value={kind} options={(Object.keys(POTENTIALS) as Potential[]).map((key) => ({ value: key, label: POTENTIALS[key].label }))}
            onChange={(k) => { const st = startFor(k); setKind(k); setX0(st.x); setV0(st.v); restartWith(st.x, st.v); }} />
          <p className="text-sm text-muted">{P.formula}</p>
          <Slider label="Start position" value={x0} min={P.dom[0]} max={P.dom[1]} step={0.05} unit="m" onChange={(x) => { setX0(x); restartWith(x, v0); }} />
          <Slider label="Start velocity" value={v0} min={-5} max={5} step={0.25} unit="m/s" onChange={(v) => { setV0(v); restartWith(x0, v); }} />
          <PlayControls running={running} playLabel="Release" onToggle={() => setRunning((q) => !q && !s.out)} onRestart={() => restartWith(x0, v0)} />
        </>
      }
      readouts={[
        { label: "Potential U", value: `${fmt(U, 2)} J` },
        { label: "Kinetic K = E − U", value: `${fmt(K, 2)} J` },
        { label: "Total E", value: `${fmt(E, 2)} J`, emphasis: true },
        { label: "Force −dU/dx", value: `${fmt(F, 2)} N`, emphasis: true },
        { label: "Turning points", value: tps.length ? tps.map((t) => fmt(t, 2)).join(", ") + " m" : "none on graph" },
        { label: "Equilibria", value: eqText },
      ]}
      assumptions={[
        "A 1 kg particle moves along x with only this conservative force, so E = K + U stays constant (integrated with small velocity-Verlet steps).",
        "The force is minus the slope: F = −dU/dx. It always points downhill on the graph, toward lower U.",
        "The particle can only be where U ≤ E; it turns around where U = E. Flat spots are equilibria: minima (filled dots) are stable, maxima (open dots) unstable.",
        "'Ball and Earth' is the Earth–ball system near the surface with an elastic floor at y = 0. The bond curve is a Morse potential in made-up units.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Newton's second law with a force that varies in time or position
// ---------------------------------------------------------------------------

export type ForceMode = "time" | "position";
interface ForcePreset { label: string; c: [number, number, number]; m: number; v0: number; end: number }

export const TIME_PRESETS: Record<string, ForcePreset> = {
  ramp: { label: "F = 6t", c: [0, 6, 0], m: 2, v0: 0, end: 2 },
  fade: { label: "F = 12 − 3t", c: [12, -3, 0], m: 3, v0: 0, end: 4 },
  brake: { label: "F = −t", c: [0, -1, 0], m: 0.5, v0: 2, end: 3 },
  steady: { label: "F = 4", c: [4, 0, 0], m: 2, v0: 0, end: 4 },
};
export const POSITION_PRESETS: Record<string, ForcePreset> = {
  square: { label: "F = 3x²", c: [0, 0, 3], m: 2, v0: 0, end: 2 },
  decrease: { label: "F = 10 − 2x", c: [10, -2, 0], m: 1, v0: 0, end: 5 },
  spring: { label: "F = −4x", c: [0, -4, 0], m: 1, v0: 4, end: 2 },
  steady: { label: "F = 4", c: [4, 0, 0], m: 2, v0: 0, end: 4 },
};

export const poly = (c: [number, number, number], s: number) => c[0] + c[1] * s + c[2] * s * s;
/** ∫₀ˢ F, and ∫₀ˢ∫₀ᵘ F (for x(t)). */
export const polyInt = (c: [number, number, number], s: number) => c[0] * s + (c[1] * s * s) / 2 + (c[2] * s ** 3) / 3;
export const polyInt2 = (c: [number, number, number], s: number) => (c[0] * s * s) / 2 + (c[1] * s ** 3) / 6 + (c[2] * s ** 4) / 12;

/** Time mode: velocity and position after time t from x = 0. */
export function forceInTime(c: [number, number, number], m: number, v0: number, t: number) {
  return { F: poly(c, t), J: polyInt(c, t), v: v0 + polyInt(c, t) / m, x: v0 * t + polyInt2(c, t) / m };
}
/** Position mode: work and speed at position x (from x = 0). v is NaN where K would be negative. */
export function forceInSpace(c: [number, number, number], m: number, v0: number, x: number) {
  const Wk = polyInt(c, x), K = 0.5 * m * v0 * v0 + Wk;
  return { F: poly(c, x), W: Wk, K, v: K >= 0 ? Math.sqrt((2 * K) / m) : NaN };
}

export function VariableForce({ params }: SimProps) {
  const initMode = pickParam(params, "mode", ["time", "position"] as const, "time");
  const presetsFor = (md: ForceMode) => (md === "time" ? TIME_PRESETS : POSITION_PRESETS);
  const initKey = (() => { const k = params?.preset; const P = presetsFor(initMode); return typeof k === "string" && k in P ? k : Object.keys(P)[0]; })();
  const ip = presetsFor(initMode)[initKey];
  const init = { m: num(params, "mass", ip.m, 0.5, 5), v0: num(params, "v0", ip.v0, -5, 5), end: num(params, "end", ip.end, 0.5, 6) };
  const [mode, setMode] = useState<ForceMode>(initMode);
  const [key, setKey] = useState(initKey);
  const [m, setM] = useState(init.m);
  const [v0, setV0] = useState(init.v0);
  const [end, setEnd] = useState(init.end);
  const [s, setS] = useState(init.end);
  const [running, setRunning] = useState(false);
  const P = presetsFor(mode)[key] ?? Object.values(presetsFor(mode))[0];
  const c = P.c;
  useAnimation(running, (dt) => setS((x) => { const n = x + (dt * end) / 4; if (n >= end) { setRunning(false); return end; } return n; }));
  const choose = (md: ForceMode, k: string) => { const pr = presetsFor(md)[k]; setMode(md); setKey(k); setM(pr.m); setV0(pr.v0); setEnd(pr.end); setS(pr.end); setRunning(false); };
  const N = 80;
  const grid = Array.from({ length: N + 1 }, (_, i) => (end * i) / N);
  const fPts: [number, number][] = grid.map((g) => [g, poly(c, g)]);
  const fDone: [number, number][] = grid.filter((g) => g <= s).map((g) => [g, poly(c, g)] as [number, number]).concat([[s, poly(c, s)]]);
  const isTime = mode === "time";
  const second: [number, number][] = grid.map((g) => [g, isTime ? forceInTime(c, m, v0, g).v : forceInSpace(c, m, v0, g).K]);
  const T = forceInTime(c, m, v0, s), X = forceInSpace(c, m, v0, s);
  const xs = isTime ? grid.map((g) => forceInTime(c, m, v0, g).x) : [0, end];
  const xDom = niceDomain(xs, 1);
  const blockX = isTime ? T.x : s;
  const fDom = niceDomain(fPts.map(([, f]) => f), 1);
  const sDom = niceDomain(second.map(([, y]) => y), 1);
  const H = 320;
  const tx = (x: number) => 30 + ((x - xDom[0]) / (xDom[1] - xDom[0])) * (W - 60);
  const area = isTime ? T.J : X.W;
  const turned = !isTime && !Number.isFinite(X.v);
  return (
    <SimShell
      subject="physics"
      title={isTime ? "Force that changes with time" : "Force that changes with position"}
      onReset={() => choose(initMode, initKey)}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={isTime
          ? `${P.label} on ${fmt(m, 1)} kg starting at ${fmt(v0, 1)} m/s. At t = ${fmt(s, 2)} s: impulse ${fmt(T.J, 2)} N·s (area under F–t), velocity ${fmt(T.v, 2)} m/s, position ${fmt(T.x, 2)} m.`
          : `${P.label} on ${fmt(m, 1)} kg starting at ${fmt(v0, 1)} m/s. At x = ${fmt(s, 2)} m: work ${fmt(X.W, 2)} J (area under F–x), kinetic energy ${fmt(X.K, 2)} J${turned ? "; the object turns back before reaching here" : `, speed ${fmt(X.v, 2)} m/s`}.`} className="block h-auto w-full select-none">
          <line x1={20} y1={60} x2={W - 20} y2={60} stroke="var(--muted)" strokeWidth={2} />
          {(() => { const ticks = []; const step = xDom[1] - xDom[0] > 12 ? 5 : xDom[1] - xDom[0] > 4 ? 1 : 0.5; for (let v = Math.ceil(xDom[0] / step) * step; v <= xDom[1]; v += step) ticks.push(v); return ticks.map((v) => <g key={v}><line x1={tx(v)} y1={60} x2={tx(v)} y2={66} stroke="var(--muted)" /><text x={tx(v)} y={78} textAnchor="middle" fontSize="9" fill="var(--muted)">{fmt(v, 1)}</text></g>); })()}
          <rect x={tx(blockX) - 14} y={36} width={28} height={24} rx={4} fill="var(--physics)" opacity={turned ? 0.35 : 0.9} />
          <Arrow x1={tx(blockX)} y1={26} x2={tx(blockX) + Math.max(-60, Math.min(60, (isTime ? T.F : X.F) * 4))} y2={26} color="var(--primary)" label="F" labelPos="mid" labelDy={-20} />
          <text x={W - 20} y={18} textAnchor="end" fontSize="11" fill="var(--muted)">{isTime ? `t = ${fmt(s, 2)} s` : `x = ${fmt(s, 2)} m`}</text>
          <Plot x={50} y={110} w={170} h={160} xDom={[0, end]} yDom={fDom} xLabel={isTime ? "t (s)" : "x (m)"} yLabel="F (N)" xTicks={[0, end]} yTicks={[Number(fDom[0].toFixed(1)), Number(fDom[1].toFixed(1))]}
            series={[{ pts: fPts, color: "var(--primary)", width: 2.5 }]} fill={[{ pts: fDone, color: "var(--primary)", opacity: 0.3 }]}>
            {(px, py) => <circle cx={px(s)} cy={py(poly(c, s))} r={4.5} fill="var(--danger)" />}
          </Plot>
          <Plot x={295} y={110} w={170} h={160} xDom={[0, end]} yDom={sDom} xLabel={isTime ? "t (s)" : "x (m)"} yLabel={isTime ? "v (m/s)" : "K (J)"} xTicks={[0, end]} yTicks={[Number(sDom[0].toFixed(1)), Number(sDom[1].toFixed(1))]}
            series={[{ pts: second, color: "var(--physics)", width: 2.5 }]}>
            {(px, py) => <circle cx={px(s)} cy={py(isTime ? T.v : X.K)} r={4.5} fill="var(--danger)" />}
          </Plot>
          <text x={135} y={305} textAnchor="middle" fontSize="11" fill="var(--muted)">shaded area = {isTime ? "impulse" : "work"} {fmt(area, 2)} {isTime ? "N·s" : "J"}</text>
          <text x={380} y={305} textAnchor="middle" fontSize="11" fill="var(--muted)">{isTime ? "v = v₀ + (1/m)∫F dt" : "K = K₀ + ∫F dx"}</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Force depends on" value={mode} options={[{ value: "time", label: "Time F(t)" }, { value: "position", label: "Position F(x)" }]} onChange={(md) => choose(md, Object.keys(presetsFor(md))[0])} />
          <Segmented label="Force" value={key} options={Object.entries(presetsFor(mode)).map(([k, p]) => ({ value: k, label: p.label }))} onChange={(k) => choose(mode, k)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Mass" value={m} min={0.5} max={5} step={0.5} unit="kg" onChange={setM} />
            <Slider label="Start velocity" value={v0} min={isTime ? -5 : 0} max={5} step={0.5} unit="m/s" onChange={setV0} />
          </div>
          <Slider label={isTime ? "Graph to time" : "Graph to position"} value={end} min={0.5} max={6} step={0.5} unit={isTime ? "s" : "m"} onChange={(v) => { setEnd(v); setS((x) => Math.min(x, v)); }} />
          <Slider label={isTime ? "Time t" : "Position x"} value={s} min={0} max={end} step={0.01} unit={isTime ? "s" : "m"} onChange={(v) => { setRunning(false); setS(v); }} />
          <PlayControls running={running} playLabel="Play" done={s >= end} onToggle={() => setRunning((q) => !q)} onRestart={() => { setS(0); setRunning(true); }} />
        </>
      }
      readouts={isTime ? [
        { label: "Force now", value: `${fmt(T.F, 2)} N` },
        { label: "Impulse ∫F dt", value: `${fmt(T.J, 2)} N·s`, emphasis: true },
        { label: "Velocity v", value: `${fmt(T.v, 2)} m/s`, emphasis: true },
        { label: "Position x", value: `${fmt(T.x, 2)} m` },
        { label: "Acceleration F/m", value: `${fmt(T.F / m, 2)} m/s²` },
        { label: "Momentum mv", value: `${fmt(m * T.v, 2)} kg·m/s` },
      ] : [
        { label: "Force now", value: `${fmt(X.F, 2)} N` },
        { label: "Work ∫F dx", value: `${fmt(X.W, 2)} J`, emphasis: true },
        { label: "Kinetic energy K", value: turned ? "—" : `${fmt(X.K, 2)} J` },
        { label: "Speed", value: turned ? "turns back earlier" : `${fmt(X.v, 2)} m/s`, emphasis: true },
      ]}
      assumptions={isTime ? [
        "Only this net force acts along x, starting at x = 0. Newton's second law m dv/dt = F(t) is integrated exactly: v = v₀ + (1/m)∫₀ᵗF dt, x = ∫₀ᵗ v dt.",
        "The area under the F–t graph (negative below the axis) is the impulse, which equals the change in momentum.",
        "Play sweeps time at a steady rate; the block's position is to scale on the track.",
      ] : [
        "Only this net force acts along x. The work–energy theorem gives K(x) = ½mv₀² + ∫₀ˣF dx, so the speed follows without solving for time.",
        "If K would be negative, the object stopped and turned back before reaching that position.",
        "Play sweeps the position at a steady rate, so the animation's timing is not the real motion's timing.",
      ]}
    />
  );
}
