// Group m4 calculus simulations: applications of derivatives. Particle motion,
// related rates, the Mean Value Theorem, the Candidates Test and the first and
// second derivative tests.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, clamp, fnPath, makeScales, Note, Panel, PlayPause, roots, str, W } from "./m4-common";

// ---------------------------------------------------------------------------
// Straight-line motion
// ---------------------------------------------------------------------------

export type MotionCase = "cubic" | "quadratic" | "wave";
export const MOTION_CASES: Record<MotionCase, { label: string; tex: string; s: (t: number) => number; v: (t: number) => number; a: (t: number) => number; T: number; sr: [number, number]; vr: [number, number]; ar: [number, number] }> = {
  cubic: { label: "t³ − 6t² + 9t", tex: "s(t) = t^3 - 6t^2 + 9t", s: (t) => t ** 3 - 6 * t * t + 9 * t, v: (t) => 3 * t * t - 12 * t + 9, a: (t) => 6 * t - 12, T: 5, sr: [-2, 22], vr: [-5, 26], ar: [-13, 20] },
  quadratic: { label: "8t − t²", tex: "s(t) = 8t - t^2", s: (t) => 8 * t - t * t, v: (t) => 8 - 2 * t, a: () => -2, T: 9, sr: [-11, 18], vr: [-11, 9], ar: [-4, 2] },
  wave: { label: "3 sin(πt/4)", tex: "s(t) = 3\\sin\\tfrac{\\pi t}{4}", s: (t) => 3 * Math.sin((Math.PI * t) / 4), v: (t) => ((3 * Math.PI) / 4) * Math.cos((Math.PI * t) / 4), a: (t) => -((3 * Math.PI * Math.PI) / 16) * Math.sin((Math.PI * t) / 4), T: 8, sr: [-3.6, 3.6], vr: [-2.8, 2.8], ar: [-2.2, 2.2] },
};

/** Total distance traveled on [0, t]: split at every turn (v = 0) and add |Δs|. */
export function distanceTraveled(id: MotionCase, t: number) {
  const M = MOTION_CASES[id];
  if (t <= 0) return 0;
  const turns = roots(M.v, 0, t, 800).filter((r) => r > 1e-9 && r < t - 1e-9);
  const pts = [0, ...turns, t];
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.abs(M.s(pts[i]) - M.s(pts[i - 1]));
  return d;
}

export function motionStatus(v: number, a: number) {
  if (Math.abs(v) < 1e-9) return "at rest";
  if (Math.abs(a) < 1e-9) return "constant speed";
  return v * a > 0 ? "speeding up" : "slowing down";
}

export function ParticleMotion({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(MOTION_CASES) as MotionCase[]);
  const [id, setId] = useState<MotionCase>(init);
  const M = MOTION_CASES[id];
  const [t0, setT] = useState(num(params, "t", 0.5, 0, 10));
  const [running, setRunning] = useState(false);
  const t = clamp(t0, 0, M.T);
  useAnimation(running, (dt) => setT((x) => { const n = Math.min(M.T, x + dt * 0.5); if (n >= M.T) setRunning(false); return n; }));
  const s = M.s(t), v = M.v(t), a = M.a(t);
  const status = motionStatus(v, a);
  const TR = 80;
  const st = makeScales([M.sr[0], M.sr[1]], [0, 1], TR);
  const xr: [number, number] = [0, M.T];
  const H1 = 130, H2 = 120, H3 = 105;
  const p1 = makeScales(xr, M.sr, H1), p2 = makeScales(xr, M.vr, H2), p3 = makeScales(xr, M.ar, H3);
  // Background bands: green where speeding up, orange where slowing down.
  const bands: ReactNode[] = [];
  const N = 100;
  for (let i = 0; i < N; i++) {
    const tm = (M.T * (i + 0.5)) / N;
    const prod = M.v(tm) * M.a(tm);
    if (Math.abs(prod) < 1e-12) continue;
    bands.push(<rect key={i} x={p2.sx((M.T * i) / N)} width={p2.sx(M.T / N) - p2.sx(0) + 0.5} y={0} height={H2} fill={prod > 0 ? "var(--success)" : "var(--chem)"} opacity={0.1} />);
  }
  const cursor = (sx: (x: number) => number, h: number) => <line x1={sx(t)} x2={sx(t)} y1={0} y2={h} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="4 4" />;
  const vLen = clamp(v * 10, -120, 120), aLen = clamp(a * 6, -100, 100);
  return (
    <SimShell
      subject="mathematics"
      title="Motion along a line"
      onReset={() => { setId(init); setT(num(params, "t", 0.5, 0, 10)); setRunning(false); }}
      visual={
        <div className="divide-y divide-line">
          <svg viewBox={`0 0 ${W} ${TR}`} role="img" aria-label={`A particle on a number line at position ${fmt(s, 2)} m, velocity ${fmt(v, 2)} m/s, acceleration ${fmt(a, 2)} m/s²: ${status}.`} className="block h-auto w-full">
            <line x1={0} x2={W} y1={46} y2={46} stroke="var(--muted)" strokeWidth={2} />
            {M.sr[0] < 0 && <><line x1={st.sx(0)} x2={st.sx(0)} y1={40} y2={52} stroke="var(--muted)" strokeWidth={2} /><text x={st.sx(0)} y={66} textAnchor="middle" fontSize="12" fill="var(--muted)">0</text></>}
            <Arrow x1={st.sx(s)} y1={24} x2={st.sx(s) + vLen} y2={24} color="var(--physics)" />
            <Arrow x1={st.sx(s)} y1={72} x2={st.sx(s) + aLen} y2={72} color="var(--chem)" width={2.5} />
            <circle cx={st.sx(s)} cy={46} r={9} fill="var(--math)" />
          </svg>
          <Panel xr={xr} yr={M.sr} h={H1} title={<Tex latex={M.tex} />} label={`Position against time; s(${fmt(t)}) = ${fmt(s, 2)}.`}>
            <path d={fnPath(M.s, 0, M.T, p1.sx, p1.sy, M.sr)} stroke="var(--math)" strokeWidth={3} fill="none" />
            {cursor(p1.sx, H1)}
            <circle cx={p1.sx(t)} cy={p1.sy(s)} r={5} fill="var(--math)" />
          </Panel>
          <Panel xr={xr} yr={M.vr} h={H2} title={<span className="text-xs">Velocity v = s′ (green band: speeding up, orange: slowing down)</span>} label={`Velocity against time; v(${fmt(t)}) = ${fmt(v, 2)}.`}>
            {bands}
            <path d={fnPath(M.v, 0, M.T, p2.sx, p2.sy, M.vr)} stroke="var(--physics)" strokeWidth={3} fill="none" />
            {cursor(p2.sx, H2)}
            <circle cx={p2.sx(t)} cy={p2.sy(v)} r={5} fill="var(--physics)" />
          </Panel>
          <Panel xr={xr} yr={M.ar} h={H3} title={<span className="text-xs">Acceleration a = v′</span>} label={`Acceleration against time; a(${fmt(t)}) = ${fmt(a, 2)}.`}>
            <path d={fnPath(M.a, 0, M.T, p3.sx, p3.sy, M.ar)} stroke="var(--chem)" strokeWidth={3} fill="none" />
            {cursor(p3.sx, H3)}
            <circle cx={p3.sx(t)} cy={p3.sy(a)} r={5} fill="var(--chem)" />
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Position function" value={id} options={(Object.keys(MOTION_CASES) as MotionCase[]).map((k) => ({ value: k, label: MOTION_CASES[k].label }))} onChange={(k) => { setId(k); setT(0); setRunning(false); }} />
          <Slider label={<>Time <Tex latex="t" /></>} value={t} min={0} max={M.T} step={0.01} unit="s" onChange={(x) => { setT(x); setRunning(false); }} />
          <PlayPause running={running} onToggle={() => { if (!running && t >= M.T) setT(0); setRunning((r) => !r); }} />
          <Note tone="muted"><span className="font-semibold text-physics">Blue arrow</span>: velocity. <span className="font-semibold text-chem">Orange arrow</span>: acceleration. Same direction means speeding up; opposite directions mean slowing down.</Note>
        </>
      }
      readouts={[
        { label: "Position s", value: `${fmt(s, 2)} m` },
        { label: "Velocity v", value: `${fmt(v, 2)} m/s` },
        { label: "Acceleration a", value: `${fmt(a, 2)} m/s²` },
        { label: "Speed |v|", value: `${fmt(Math.abs(v), 2)} m/s` },
        { label: "The particle is", value: status, emphasis: true },
        { label: "Moving", value: Math.abs(v) < 1e-9 ? "neither way" : v > 0 ? "right (v > 0)" : "left (v < 0)" },
        { label: "Displacement", value: `${fmt(s - M.s(0), 2)} m` },
        { label: "Distance traveled", value: `${fmt(distanceTraveled(id, t), 2)} m`, emphasis: true },
      ]}
      assumptions={[
        "Units: s in meters and t in seconds. v(t) = s′(t) and a(t) = v′(t) are exact derivatives of the position formula.",
        "Speeding up when v and a have the same sign, slowing down when the signs differ.",
        "Distance traveled splits [0, t] at each turn (v = 0) and adds |Δs| on each piece; displacement is just s(t) − s(0).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Related rates
// ---------------------------------------------------------------------------

export const rippleRate = (r: number, drdt: number) => 2 * Math.PI * r * drdt;
export const sphereRate = (r: number, dVdt: number) => dVdt / (4 * Math.PI * r * r);
export const ladderRate = (x: number, dxdt: number, L = 10) => (-x * dxdt) / Math.sqrt(L * L - x * x);
/** Inverted cone of radius 3 and height 6 (r = h/2): dh/dt from dV/dt at depth h. */
export const coneRate = (h: number, dVdt: number) => (4 * dVdt) / (Math.PI * h * h);

export type RrCase = "ripple" | "balloon" | "ladder" | "cone";
interface RrState { t: number; rate: number; main: number; other: number; wanted: number }
const RR: Record<RrCase, { label: string; given: string; unit: string; range: [number, number, number]; rate0: number; tMax: (rate: number) => number; state: (rate: number, t: number) => RrState; wantedLabel: string; wantedUnit: string; mainLabel: string; otherLabel: string; mainUnit: string; otherUnit: string; eq: (s: RrState) => string; note: string }> = {
  ripple: {
    label: "Ripple", given: "dr/dt", unit: "cm/s", range: [0.5, 4, 0.5], rate0: 2, tMax: (k) => 14 / k,
    state: (k, t) => { const r = 1 + k * t; return { t, rate: k, main: r, other: Math.PI * r * r, wanted: rippleRate(r, k) }; },
    wantedLabel: "dA/dt", wantedUnit: "cm²/s", mainLabel: "radius r", otherLabel: "area A", mainUnit: "cm", otherUnit: "cm²",
    eq: (s) => `\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt} = 2\\pi(${fmt(s.main, 2)})(${fmt(s.rate, 2)}) \\approx ${fmt(s.wanted, 1)}`,
    note: "The radius grows steadily, but the area grows faster and faster: each new ring has a longer circumference.",
  },
  balloon: {
    label: "Balloon", given: "dV/dt", unit: "cm³/s", range: [50, 300, 10], rate0: 100, tMax: (k) => (4 / 3) * Math.PI * (12 ** 3 - 8) / k,
    state: (k, t) => { const V = (4 / 3) * Math.PI * 8 + k * t; const r = Math.cbrt((3 * V) / (4 * Math.PI)); return { t, rate: k, main: r, other: V, wanted: sphereRate(r, k) }; },
    wantedLabel: "dr/dt", wantedUnit: "cm/s", mainLabel: "radius r", otherLabel: "volume V", mainUnit: "cm", otherUnit: "cm³",
    eq: (s) => `\\frac{dV}{dt} = 4\\pi r^2\\frac{dr}{dt} \\Rightarrow \\frac{dr}{dt} = \\frac{${fmt(s.rate, 0)}}{4\\pi(${fmt(s.main, 2)})^2} \\approx ${fmt(s.wanted, 3)}`,
    note: "Air goes in at a steady rate, but the radius grows more and more slowly: the same volume spreads over a bigger surface.",
  },
  ladder: {
    label: "Ladder", given: "dx/dt", unit: "ft/s", range: [0.25, 2, 0.25], rate0: 1, tMax: (k) => (9.8 - 2) / k,
    state: (k, t) => { const x = 2 + k * t; return { t, rate: k, main: x, other: Math.sqrt(100 - x * x), wanted: ladderRate(x, k) }; },
    wantedLabel: "dy/dt", wantedUnit: "ft/s", mainLabel: "foot distance x", otherLabel: "top height y", mainUnit: "ft", otherUnit: "ft",
    eq: (s) => `2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0 \\Rightarrow \\frac{dy}{dt} = -\\frac{(${fmt(s.main, 2)})(${fmt(s.rate, 2)})}{${fmt(s.other, 2)}} \\approx ${fmt(s.wanted, 3)}`,
    note: "The foot slides out at a constant rate, yet the top falls faster and faster as it nears the floor.",
  },
  cone: {
    label: "Cone tank", given: "dV/dt", unit: "ft³/min", range: [0.5, 4, 0.5], rate0: 2, tMax: (k) => (18 * Math.PI - Math.PI / 96) / k,
    state: (k, t) => { const V = Math.PI / 96 + k * t; const h = Math.cbrt((12 * V) / Math.PI); return { t, rate: k, main: h, other: V, wanted: coneRate(h, k) }; },
    wantedLabel: "dh/dt", wantedUnit: "ft/min", mainLabel: "depth h", otherLabel: "volume V", mainUnit: "ft", otherUnit: "ft³",
    eq: (s) => `V = \\frac{\\pi h^3}{12},\\ \\frac{dV}{dt} = \\frac{\\pi h^2}{4}\\frac{dh}{dt} \\Rightarrow \\frac{dh}{dt} = \\frac{4(${fmt(s.rate, 1)})}{\\pi(${fmt(s.main, 2)})^2} \\approx ${fmt(s.wanted, 3)}`,
    note: "Water pours in steadily, but the level rises slowly near the top, where the cone is wide.",
  },
};

export function RelatedRates({ params }: SimProps) {
  const init = str(params, "case", "ladder", Object.keys(RR) as RrCase[]);
  const [id, setId] = useState<RrCase>(init);
  const S0 = RR[id];
  const [rate, setRate] = useState(num(params, "rate", S0.rate0, S0.range[0], S0.range[1]));
  const [t0, setT] = useState(num(params, "t", 0, 0, 1000));
  const [running, setRunning] = useState(false);
  const tMax = S0.tMax(rate);
  const t = clamp(t0, 0, tMax);
  useAnimation(running, (dt) => setT((x) => { const n = Math.min(tMax, x + (dt * tMax) / 8); if (n >= tMax) setRunning(false); return n; }));
  const s = S0.state(rate, t);
  const H = 250;
  let pic: ReactNode;
  if (id === "ripple" || id === "balloon") {
    const maxR = id === "ripple" ? 15 : 12;
    const k = 110 / maxR;
    pic = (
      <g>
        {id === "ripple" && [0.25, 0.5, 0.75].map((f) => <circle key={f} cx={150} cy={H / 2} r={s.main * k * f} fill="none" stroke="var(--physics)" opacity={0.35} />)}
        <circle cx={150} cy={H / 2} r={s.main * k} fill={id === "ripple" ? "var(--physics)" : "var(--chem)"} opacity={0.2} stroke={id === "ripple" ? "var(--physics)" : "var(--chem)"} strokeWidth={3} />
        <line x1={150} y1={H / 2} x2={150 + s.main * k} y2={H / 2} stroke="var(--ink)" strokeWidth={2} />
        <text x={150 + (s.main * k) / 2} y={H / 2 - 8} textAnchor="middle" fontSize="13" fill="var(--ink)">r</text>
      </g>
    );
  } else if (id === "ladder") {
    const k = 21, ox = 60, oy = H - 20;
    pic = (
      <g>
        <line x1={ox} y1={10} x2={ox} y2={oy} stroke="var(--muted)" strokeWidth={4} />
        <line x1={ox} y1={oy} x2={ox + 230} y2={oy} stroke="var(--muted)" strokeWidth={4} />
        <line x1={ox + s.main * k} y1={oy} x2={ox} y2={oy - s.other * k} stroke="var(--chem)" strokeWidth={6} strokeLinecap="round" />
        <text x={ox + (s.main * k) / 2} y={oy + 16} textAnchor="middle" fontSize="13" fill="var(--ink)">x = {fmt(s.main, 2)}</text>
        <text x={ox - 6} y={oy - (s.other * k) / 2} textAnchor="end" fontSize="13" fill="var(--ink)">y</text>
        <text x={ox + (s.main * k) / 2 + 10} y={oy - (s.other * k) / 2 - 4} fontSize="13" fill="var(--chem)">10 ft</text>
      </g>
    );
  } else {
    const k = 36, cx = 150, top = 15, apex = top + 6 * k;
    const wr = (s.main / 2) * k, wy = apex - s.main * k;
    pic = (
      <g>
        <polygon points={`${cx - wr},${wy} ${cx + wr},${wy} ${cx},${apex}`} fill="var(--physics)" opacity={0.35} />
        <polygon points={`${cx - 3 * k},${top} ${cx + 3 * k},${top} ${cx},${apex}`} fill="none" stroke="var(--muted)" strokeWidth={3} />
        <line x1={cx - wr} x2={cx + wr} y1={wy} y2={wy} stroke="var(--physics)" strokeWidth={3} />
        <line x1={cx + 3 * k + 14} x2={cx + 3 * k + 14} y1={apex} y2={wy} stroke="var(--ink)" strokeWidth={1.5} />
        <text x={cx + 3 * k + 20} y={(apex + wy) / 2 + 4} fontSize="13" fill="var(--ink)">h</text>
        <text x={cx} y={top - 3} textAnchor="middle" fontSize="12" fill="var(--muted)">radius 3 ft, height 6 ft</text>
      </g>
    );
  }
  // Wanted rate over the whole run, with the current moment marked.
  const gx0 = 300, gw = W - gx0 - 10, gy0 = 30, gh = H - 70;
  const samples = Array.from({ length: 101 }, (_, i) => S0.state(rate, (tMax * i) / 100).wanted);
  const wMax = Math.max(...samples.map(Math.abs)) || 1;
  const sgn = samples[50] < 0 ? -1 : 1;
  const gy = (w: number) => gy0 + gh - (Math.min(Math.abs(w), wMax) / wMax) * gh;
  const gpath = samples.map((w, i) => `${i ? "L" : "M"}${(gx0 + (gw * i) / 100).toFixed(1)},${gy(w).toFixed(1)}`).join("");
  return (
    <SimShell
      subject="mathematics"
      title="Related rates"
      onReset={() => { setId(init); setRate(num(params, "rate", RR[init].rate0, RR[init].range[0], RR[init].range[1])); setT(num(params, "t", 0, 0, 1000)); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${S0.label}: ${S0.mainLabel} = ${fmt(s.main, 2)} ${S0.mainUnit}, ${S0.otherLabel} = ${fmt(s.other, 2)} ${S0.otherUnit}. With ${S0.given} = ${fmt(rate, 2)} ${S0.unit}, ${S0.wantedLabel} = ${fmt(s.wanted, 3)} ${S0.wantedUnit}.`} className="block h-auto w-full select-none">
          {pic}
          <rect x={gx0} y={gy0} width={gw} height={gh} fill="var(--sunken)" rx={6} />
          <text x={gx0 + gw / 2} y={gy0 - 10} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{sgn < 0 ? "|" : ""}{S0.wantedLabel}{sgn < 0 ? "|" : ""} over time</text>
          <path d={gpath} stroke="var(--math)" strokeWidth={2.5} fill="none" />
          <circle cx={gx0 + (gw * t) / tMax} cy={gy(s.wanted)} r={5} fill="var(--chem)" />
          <text x={gx0 + gw / 2} y={gy0 + gh + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">time →</text>
          <text x={gx0 + 4} y={gy0 + 14} fontSize="11" fill="var(--muted)">{fmt(wMax, 2)}</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Situation" value={id} options={(Object.keys(RR) as RrCase[]).map((k) => ({ value: k, label: RR[k].label }))} onChange={(k) => { setId(k); setRate(RR[k].rate0); setT(0); setRunning(false); }} />
          <Slider label={<>Given rate <Tex latex={S0.given.replace("/", "/")} /></>} value={rate} min={S0.range[0]} max={S0.range[1]} step={S0.range[2]} unit={S0.unit} onChange={setRate} />
          <Slider label="Time" value={t} min={0} max={tMax} step={tMax / 400} format={(v) => fmt(v, 2)} unit={id === "cone" ? "min" : "s"} onChange={(v) => { setT(v); setRunning(false); }} />
          <PlayPause running={running} onToggle={() => { if (!running && t >= tMax) setT(0); setRunning((r) => !r); }} />
          <Note><Tex fit latex={S0.eq(s)} /></Note>
          <Note tone="muted">{S0.note}</Note>
        </>
      }
      readouts={[
        { label: S0.mainLabel, value: `${fmt(s.main, 3)} ${S0.mainUnit}` },
        { label: S0.otherLabel, value: `${fmt(s.other, 3)} ${S0.otherUnit}` },
        { label: `Given ${S0.given}`, value: `${fmt(rate, 2)} ${S0.unit}` },
        { label: `Wanted ${S0.wantedLabel}`, value: `${fmt(s.wanted, 3)} ${S0.wantedUnit}`, emphasis: true },
      ]}
      assumptions={[
        "The given rate is held constant; every other quantity follows from the geometry at each instant.",
        "Differentiate the equation linking the quantities with respect to t first, then substitute the values at that instant.",
        "Ripple and balloon: A = πr², V = (4/3)πr³. Ladder: x² + y² = 10². Cone (point down, radius 3 ft, height 6 ft): r = h/2, so V = πh³/12. A negative rate means that quantity is decreasing.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Mean Value Theorem
// ---------------------------------------------------------------------------

export type MvtCase = "cubic" | "sqrt" | "sin" | "car" | "abs";
export const MVT_CASES: Record<MvtCase, { label: string; tex: string; f: (x: number) => number; d: (x: number) => number; dom: [number, number]; yr: [number, number]; a: number; b: number; corner?: number }> = {
  cubic: { label: "x³ − 3x", tex: "f(x) = x^3 - 3x", f: (x) => x ** 3 - 3 * x, d: (x) => 3 * x * x - 3, dom: [-2.5, 2.5], yr: [-4, 4], a: 0, b: 2 },
  sqrt: { label: "√x", tex: "f(x) = \\sqrt{x}", f: Math.sqrt, d: (x) => 0.5 / Math.sqrt(x), dom: [0, 9], yr: [-0.5, 3.5], a: 0, b: 4 },
  sin: { label: "sin x", tex: "f(x) = \\sin x", f: Math.sin, d: Math.cos, dom: [0, 6.3], yr: [-1.5, 1.5], a: 0.5, b: 4 },
  car: { label: "Car trip", tex: "s(t) = 60t + 10\\sin(\\pi t)", f: (t) => 60 * t + 10 * Math.sin(Math.PI * t), d: (t) => 60 + 10 * Math.PI * Math.cos(Math.PI * t), dom: [0, 2], yr: [-10, 130], a: 0, b: 2 },
  abs: { label: "|x|", tex: "f(x) = |x|", f: Math.abs, d: (x) => (x === 0 ? NaN : Math.sign(x)), dom: [-2, 2], yr: [-0.5, 2.5], a: -1, b: 1, corner: 0 },
};

/** Average rate of change on [a, b] and every c in (a, b) with f′(c) equal to it. */
export function mvtPoints(id: MvtCase, a: number, b: number) {
  const C = MVT_CASES[id];
  const m = (C.f(b) - C.f(a)) / (b - a);
  const lo = a + (b - a) * 1e-6, hi = b - (b - a) * 1e-6;
  const cs = roots((x) => C.d(x) - m, lo, hi, 1500);
  const differentiable = C.corner === undefined || C.corner <= a || C.corner >= b;
  return { m, cs, differentiable };
}

export function MvtExplorer({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(MVT_CASES) as MvtCase[]);
  const [id, setId] = useState<MvtCase>(init);
  const C = MVT_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a, -5, 10));
  const [b0, setB] = useState(num(params, "b", C.b, -5, 10));
  const [p0, setP] = useState(num(params, "probe", (C.a + C.b) / 2, -5, 10));
  const span = C.dom[1] - C.dom[0];
  const a = clamp(a0, C.dom[0], C.dom[1] - span * 0.05);
  const b = clamp(b0, a + span * 0.05, C.dom[1]);
  const probe = clamp(p0, a, b);
  const R = mvtPoints(id, a, b);
  const H = 320;
  const { sx, sy } = makeScales(C.dom, C.yr, H);
  const fa = C.f(a), fb = C.f(b);
  const pd = C.d(probe);
  const parallel = (x0: number, m: number) => fnPath((x) => C.f(x0) + m * (x - x0), x0 - span * 0.22, x0 + span * 0.22, sx, sy, C.yr, 2);
  const pick = (v: MvtCase) => { setId(v); setA(MVT_CASES[v].a); setB(MVT_CASES[v].b); setP((MVT_CASES[v].a + MVT_CASES[v].b) / 2 + 0.1); };
  const units = id === "car" ? " mph" : "";
  return (
    <SimShell
      subject="mathematics"
      title="The Mean Value Theorem"
      onReset={() => pick(init)}
      visual={
        <Panel xr={C.dom} yr={C.yr} h={H} title={<Tex latex={C.tex} />}
          label={`Graph of f with the secant from x = ${fmt(a)} to x = ${fmt(b)}, slope ${fmt(R.m, 3)}. ${R.cs.length ? `Tangent lines parallel to it at c = ${R.cs.map((c) => fmt(c, 3)).join(", ")}.` : "No tangent line is parallel to it."}`}>
          <path d={fnPath(C.f, C.dom[0], C.dom[1], sx, sy, C.yr, 400)} stroke="var(--math)" strokeWidth={1.5} opacity={0.4} fill="none" />
          <path d={fnPath(C.f, a, b, sx, sy, C.yr, 400)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <line x1={sx(a)} y1={sy(fa)} x2={sx(b)} y2={sy(fb)} stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="8 5" />
          {R.cs.map((c) => <path key={c} d={parallel(c, R.m)} stroke="var(--success)" strokeWidth={2.5} fill="none" />)}
          {R.cs.map((c) => <circle key={`p${c}`} cx={sx(c)} cy={sy(C.f(c))} r={6} fill="var(--success)" />)}
          {Number.isFinite(pd) && <path d={parallel(probe, pd)} stroke="var(--ink)" strokeWidth={1.5} fill="none" />}
          <circle cx={sx(probe)} cy={sy(C.f(probe))} r={5} fill="var(--ink)" />
          <circle cx={sx(a)} cy={sy(fa)} r={5.5} fill="var(--chem)" />
          <circle cx={sx(b)} cy={sy(fb)} r={5.5} fill="var(--chem)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(MVT_CASES) as MvtCase[]).map((v) => ({ value: v, label: MVT_CASES[v].label }))} onChange={pick} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={<>Start <Tex latex="a" /></>} value={a} min={C.dom[0]} max={C.dom[1] - span * 0.05} step={0.05} onChange={setA} />
            <Slider label={<>End <Tex latex="b" /></>} value={b} min={C.dom[0] + span * 0.05} max={C.dom[1]} step={0.05} onChange={setB} />
          </div>
          <Slider label="Hunt for c: slide the black tangent" value={probe} min={a} max={b} step={0.01} onChange={setP} />
          <p className={R.differentiable ? "text-sm font-semibold text-success" : "text-sm font-semibold text-chem"}>
            {R.differentiable ? "Hypotheses hold: continuous on [a, b], differentiable on (a, b). Some c must work." : "f is not differentiable at 0, inside (a, b): the MVT does not apply."}
          </p>
        </>
      }
      readouts={[
        { label: "Average rate (secant slope)", value: `${fmt(R.m, 4)}${units}`, emphasis: true },
        { label: "f′ at the black point", value: Number.isFinite(pd) ? `${fmt(pd, 4)}${units}` : "undefined" },
        { label: "Values of c", value: R.cs.length ? R.cs.map((c) => fmt(c, 4)).join(", ") : "none", emphasis: true },
      ]}
      assumptions={[
        "MVT: if f is continuous on [a, b] and differentiable on (a, b), some c in (a, b) has f′(c) = (f(b) − f(a))/(b − a).",
        "Green lines are tangent lines parallel to the orange secant; c is found numerically by solving f′(c) = average rate.",
        "Car trip: 120 miles in 2 hours averages 60 mph, so at some instant the speedometer read exactly 60 mph.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Candidates Test on a closed interval
// ---------------------------------------------------------------------------

export type CandCase = "cubic" | "quartic" | "trig";
export const CAND_CASES: Record<CandCase, { label: string; tex: string; f: (x: number) => number; d: (x: number) => number; dom: [number, number]; yr: [number, number]; a: number; b: number }> = {
  cubic: { label: "x³ − 12x + 1", tex: "f(x) = x^3 - 12x + 1", f: (x) => x ** 3 - 12 * x + 1, d: (x) => 3 * x * x - 12, dom: [-4, 6], yr: [-25, 120], a: -3, b: 5 },
  quartic: { label: "x⁴ − 4x³", tex: "f(x) = x^4 - 4x^3", f: (x) => x ** 4 - 4 * x ** 3, d: (x) => 4 * x ** 3 - 12 * x * x, dom: [-1.5, 4.5], yr: [-32, 50], a: -1, b: 4 },
  trig: { label: "x + 2cos x", tex: "f(x) = x + 2\\cos x", f: (x) => x + 2 * Math.cos(x), d: (x) => 1 - 2 * Math.sin(x), dom: [0, 6.3], yr: [-1, 8.5], a: 0, b: 6.28 },
};

/** Endpoints and interior critical points with their values, plus the absolute extremes. */
export function candidates(id: CandCase, a: number, b: number) {
  const C = CAND_CASES[id];
  const crit = id === "quartic" ? [0, 3].filter((x) => x > a && x < b) : roots(C.d, a, b, 1500).filter((x) => x > a + 1e-9 && x < b - 1e-9);
  const list = [{ x: a, kind: "endpoint" }, ...crit.map((x) => ({ x, kind: "critical point" })), { x: b, kind: "endpoint" }].map((c) => ({ ...c, y: C.f(c.x) }));
  const max = list.reduce((m, c) => (c.y > m.y ? c : m), list[0]);
  const min = list.reduce((m, c) => (c.y < m.y ? c : m), list[0]);
  return { list, max, min };
}

export function ExtremaCandidates({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(CAND_CASES) as CandCase[]);
  const [id, setId] = useState<CandCase>(init);
  const C = CAND_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a, -5, 7));
  const [b0, setB] = useState(num(params, "b", C.b, -5, 7));
  const span = C.dom[1] - C.dom[0];
  const a = clamp(a0, C.dom[0], C.dom[1] - span * 0.05);
  const b = clamp(b0, a + span * 0.05, C.dom[1]);
  const R = candidates(id, a, b);
  const H = 320;
  const { sx, sy } = makeScales(C.dom, C.yr, H);
  const pick = (v: CandCase) => { setId(v); setA(CAND_CASES[v].a); setB(CAND_CASES[v].b); };
  return (
    <SimShell
      subject="mathematics"
      title="The Candidates Test"
      onReset={() => pick(init)}
      visual={
        <Panel xr={C.dom} yr={C.yr} h={H} title={<Tex latex={`${C.tex},\\ [${fmt(a, 2)}, ${fmt(b, 2)}]`} />}
          label={`Graph of f on [${fmt(a)}, ${fmt(b)}]. Candidates: ${R.list.map((c) => `${c.kind} x = ${fmt(c.x, 3)}, f = ${fmt(c.y, 3)}`).join("; ")}. Absolute maximum ${fmt(R.max.y, 3)} at x = ${fmt(R.max.x, 3)}; absolute minimum ${fmt(R.min.y, 3)} at x = ${fmt(R.min.x, 3)}.`}>
          <rect x={sx(a)} width={sx(b) - sx(a)} y={0} height={H} fill="var(--math)" opacity={0.06} />
          <path d={fnPath(C.f, C.dom[0], C.dom[1], sx, sy, C.yr, 400)} stroke="var(--math)" strokeWidth={1.5} opacity={0.35} fill="none" />
          <path d={fnPath(C.f, a, b, sx, sy, C.yr, 400)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <line x1={0} x2={W} y1={sy(R.max.y)} y2={sy(R.max.y)} stroke="var(--success)" strokeDasharray="6 5" />
          <line x1={0} x2={W} y1={sy(R.min.y)} y2={sy(R.min.y)} stroke="var(--chem)" strokeDasharray="6 5" />
          {R.list.map((c, i) => c.kind === "endpoint"
            ? <rect key={i} x={sx(c.x) - 6} y={sy(c.y) - 6} width={12} height={12} fill={c === R.max ? "var(--success)" : c === R.min ? "var(--chem)" : "var(--surface)"} stroke="var(--ink)" strokeWidth={2} />
            : <circle key={i} cx={sx(c.x)} cy={sy(c.y)} r={7} fill={c === R.max ? "var(--success)" : c === R.min ? "var(--chem)" : "var(--surface)"} stroke="var(--ink)" strokeWidth={2} />)}
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(CAND_CASES) as CandCase[]).map((v) => ({ value: v, label: CAND_CASES[v].label }))} onChange={pick} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={<>Left end <Tex latex="a" /></>} value={a} min={C.dom[0]} max={C.dom[1] - span * 0.05} step={0.05} onChange={setA} />
            <Slider label={<>Right end <Tex latex="b" /></>} value={b} min={C.dom[0] + span * 0.05} max={C.dom[1]} step={0.05} onChange={setB} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="text-left text-muted"><th className="py-1 font-semibold">Candidate</th><th className="font-semibold">x</th><th className="font-semibold">f(x)</th></tr></thead>
              <tbody>{R.list.map((c, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="py-1">{c.kind}{c === R.max ? ", abs max" : ""}{c === R.min ? ", abs min" : ""}</td>
                  <td>{fmt(c.x, 3)}</td>
                  <td className={c === R.max ? "font-bold text-success" : c === R.min ? "font-bold text-chem" : ""}>{fmt(c.y, 3)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <Note tone="muted">Squares are endpoints, circles are critical points inside the interval. Critical points outside [a, b] are ignored.</Note>
        </>
      }
      readouts={[
        { label: "Absolute maximum", value: `${fmt(R.max.y, 3)} at x = ${fmt(R.max.x, 3)}`, emphasis: true },
        { label: "Absolute minimum", value: `${fmt(R.min.y, 3)} at x = ${fmt(R.min.x, 3)}`, emphasis: true },
      ]}
      assumptions={[
        "For a continuous f on a closed interval, the absolute extremes occur at endpoints or at critical points inside the interval (Extreme Value Theorem).",
        "Critical points are found numerically where f′ = 0 (for x⁴ − 4x³ they are the exact values 0 and 3; f′ does not change sign at 0).",
        "Compare the values of f; the largest is the absolute maximum, the smallest the absolute minimum.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// f, f′ and f″ with sign charts: the first and second derivative tests
// ---------------------------------------------------------------------------

export type SignCase = "cubic" | "fdt" | "quartic" | "x4" | "negx4" | "x3";
export const SIGN_CASES: Record<SignCase, { label: string; tex: string; f: (x: number) => number; d: (x: number) => number; d2: (x: number) => number; xr: [number, number]; yr: [number, number]; dr: [number, number]; d2r: [number, number]; crit: number[]; a0: number }> = {
  cubic: { label: "x³ − 12x + 1", tex: "f(x) = x^3 - 12x + 1", f: (x) => x ** 3 - 12 * x + 1, d: (x) => 3 * x * x - 12, d2: (x) => 6 * x, xr: [-4, 4], yr: [-20, 22], dr: [-15, 36], d2r: [-26, 26], crit: [-2, 2], a0: -1 },
  fdt: { label: "f′ = (x − 1)²(x + 3)", tex: "f'(x) = (x - 1)^2(x + 3)", f: (x) => x ** 4 / 4 + x ** 3 / 3 - 2.5 * x * x + 3 * x, d: (x) => (x - 1) ** 2 * (x + 3), d2: (x) => (x - 1) * (3 * x + 5), xr: [-4.5, 2.5], yr: [-20, 12], dr: [-30, 25], d2r: [-12, 40], crit: [-3, 1], a0: 0 },
  quartic: { label: "x⁴ − 4x³", tex: "f(x) = x^4 - 4x^3", f: (x) => x ** 4 - 4 * x ** 3, d: (x) => 4 * x ** 3 - 12 * x * x, d2: (x) => 12 * x * x - 24 * x, xr: [-1.5, 4.5], yr: [-32, 25], dr: [-40, 60], d2r: [-15, 70], crit: [0, 3], a0: 1 },
  x4: { label: "x⁴", tex: "f(x) = x^4", f: (x) => x ** 4, d: (x) => 4 * x ** 3, d2: (x) => 12 * x * x, xr: [-1.6, 1.6], yr: [-1, 6], dr: [-16, 16], d2r: [-5, 31], crit: [0], a0: 0.5 },
  negx4: { label: "−x⁴", tex: "f(x) = -x^4", f: (x) => -(x ** 4), d: (x) => -4 * x ** 3, d2: (x) => -12 * x * x, xr: [-1.6, 1.6], yr: [-6, 1], dr: [-16, 16], d2r: [-31, 5], crit: [0], a0: 0.5 },
  x3: { label: "x³", tex: "f(x) = x^3", f: (x) => x ** 3, d: (x) => 3 * x * x, d2: (x) => 6 * x, xr: [-1.8, 1.8], yr: [-6, 6], dr: [-2, 10], d2r: [-11, 11], crit: [0], a0: 0.5 },
};

/** First and Second Derivative Test verdicts at each critical point. */
export function classifyCritical(id: SignCase) {
  const C = SIGN_CASES[id];
  const h = (C.xr[1] - C.xr[0]) * 1e-3;
  return C.crit.map((c) => {
    const l = Math.sign(C.d(c - h)), r = Math.sign(C.d(c + h));
    const fdt = l > 0 && r < 0 ? "relative max" : l < 0 && r > 0 ? "relative min" : "no extremum";
    const s2 = C.d2(c);
    const sdt = Math.abs(s2) < 1e-9 ? "inconclusive (f″ = 0)" : s2 > 0 ? "relative min" : "relative max";
    return { x: c, y: C.f(c), fdt, sdt, f2: s2 };
  });
}

/** x-values where f″ changes sign (points of inflection). */
export function inflections(id: SignCase) {
  const C = SIGN_CASES[id];
  const h = (C.xr[1] - C.xr[0]) * 1e-3;
  return roots(C.d2, C.xr[0], C.xr[1], 1000).filter((r) => Math.sign(C.d2(r - h)) * Math.sign(C.d2(r + h)) < 0);
}

export function SignCharts({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(SIGN_CASES) as SignCase[]);
  const [id, setId] = useState<SignCase>(init);
  const C = SIGN_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a0, -5, 5));
  const a = clamp(a0, C.xr[0], C.xr[1]);
  const crit = classifyCritical(id);
  const infl = inflections(id);
  const H1 = 200, H2 = 130, H3 = 130;
  const s1 = makeScales(C.xr, C.yr, H1), s2 = makeScales(C.xr, C.dr, H2), s3 = makeScales(C.xr, C.d2r, H3);
  const signFill = (g: (x: number) => number, s: { sx: (x: number) => number; sy: (y: number) => number }, h: number) => {
    const out: ReactNode[] = [];
    const n = 120, dx = (C.xr[1] - C.xr[0]) / n;
    for (let i = 0; i < n; i++) {
      const v = g(C.xr[0] + (i + 0.5) * dx);
      if (Math.abs(v) < 1e-12) continue;
      out.push(<rect key={i} x={s.sx(C.xr[0] + i * dx)} width={s.sx(dx) - s.sx(0) + 0.5} y={0} height={h} fill={v > 0 ? "var(--success)" : "var(--chem)"} opacity={0.09} />);
    }
    return out;
  };
  const marks = (h: number, sx: (x: number) => number) => (
    <>
      {crit.map((c) => <line key={`c${c.x}`} x1={sx(c.x)} x2={sx(c.x)} y1={0} y2={h} stroke="var(--physics)" strokeDasharray="3 4" />)}
      {infl.map((x) => <line key={`i${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={h} stroke="var(--chem)" strokeDasharray="1 4" strokeWidth={2} />)}
      <line x1={sx(a)} x2={sx(a)} y1={0} y2={h} stroke="var(--ink)" strokeWidth={1.5} />
    </>
  );
  const fa = C.f(a), da = C.d(a), d2a = C.d2(a);
  const z = (v: number) => Math.abs(v) < 1e-9;
  const shape = `${z(da) ? "flat (f′ = 0)" : da > 0 ? "increasing" : "decreasing"}, ${z(d2a) ? "f″ = 0" : d2a > 0 ? "concave up" : "concave down"}`;
  return (
    <SimShell
      subject="mathematics"
      title="Reading f from f′ and f″"
      onReset={() => { setId(init); setA(num(params, "a", SIGN_CASES[init].a0, -5, 5)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={C.xr} yr={C.yr} h={H1} title={<Tex latex={C.tex} />} label={`Graph of f. ${crit.map((c) => `At x = ${fmt(c.x, 2)}: ${c.fdt}`).join(". ")}. ${infl.length ? `Inflection at x = ${infl.map((x) => fmt(x, 2)).join(", ")}.` : "No inflection points."}`}>
            {marks(H1, s1.sx)}
            <path d={fnPath(C.f, C.xr[0], C.xr[1], s1.sx, s1.sy, C.yr, 300)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            {crit.map((c) => <circle key={c.x} cx={s1.sx(c.x)} cy={s1.sy(c.y)} r={6} fill={c.fdt === "relative max" ? "var(--success)" : c.fdt === "relative min" ? "var(--chem)" : "var(--surface)"} stroke="var(--ink)" strokeWidth={2} />)}
            {infl.map((x) => <rect key={x} x={s1.sx(x) - 5} y={s1.sy(C.f(x)) - 5} width={10} height={10} fill="var(--chem)" transform={`rotate(45 ${s1.sx(x)} ${s1.sy(C.f(x))})`} />)}
            <circle cx={s1.sx(a)} cy={s1.sy(fa)} r={5} fill="var(--ink)" />
          </Panel>
          <Panel xr={C.xr} yr={C.dr} h={H2} title={<span className="text-xs">f′: green where positive (f rises), orange where negative (f falls)</span>} label={`Graph of f′; f′(${fmt(a, 2)}) = ${fmt(da, 3)}.`}>
            {signFill(C.d, s2, H2)}
            {marks(H2, s2.sx)}
            <path d={fnPath(C.d, C.xr[0], C.xr[1], s2.sx, s2.sy, C.dr, 300)} stroke="var(--physics)" strokeWidth={3} fill="none" />
            <circle cx={s2.sx(a)} cy={s2.sy(da)} r={5} fill="var(--ink)" />
          </Panel>
          <Panel xr={C.xr} yr={C.d2r} h={H3} title={<span className="text-xs">f″: green where positive (concave up), orange where negative (concave down)</span>} label={`Graph of f″; f″(${fmt(a, 2)}) = ${fmt(d2a, 3)}.`}>
            {signFill(C.d2, s3, H3)}
            {marks(H3, s3.sx)}
            <path d={fnPath(C.d2, C.xr[0], C.xr[1], s3.sx, s3.sy, C.d2r, 300)} stroke="var(--chem)" strokeWidth={3} fill="none" />
            <circle cx={s3.sx(a)} cy={s3.sy(d2a)} r={5} fill="var(--ink)" />
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(SIGN_CASES) as SignCase[]).map((v) => ({ value: v, label: SIGN_CASES[v].label }))} onChange={(v) => { setId(v); setA(SIGN_CASES[v].a0); }} />
          <Slider label={<>Point <Tex latex="x" /></>} value={a} min={C.xr[0]} max={C.xr[1]} step={0.05} onChange={setA} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[16rem] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-1 font-semibold">c</th><th className="font-semibold">1st deriv. test</th><th className="font-semibold">2nd deriv. test</th></tr></thead>
              <tbody>{crit.map((c) => <tr key={c.x} className="border-t border-line"><td className="py-1 tabular-nums">{fmt(c.x, 2)}</td><td>{c.fdt}</td><td>{c.sdt}</td></tr>)}</tbody>
            </table>
          </div>
          <Note tone="muted">Blue dashed lines: critical points (f′ = 0). Orange dotted lines and diamonds: inflection points, where f″ changes sign.</Note>
        </>
      }
      readouts={[
        { label: "f′(x)", value: fmt(da, 3) },
        { label: "f″(x)", value: fmt(d2a, 3) },
        { label: "Here f is", value: shape, emphasis: true },
      ]}
      assumptions={[
        "First Derivative Test: f′ changing + to − gives a relative max, − to + a relative min, no sign change gives neither.",
        "Second Derivative Test at f′(c) = 0: f″(c) > 0 means relative min, f″(c) < 0 relative max, f″(c) = 0 tells you nothing.",
        "Every derivative is the exact formula. An inflection point needs f″ to change sign, not just f″ = 0.",
      ]}
    />
  );
}
