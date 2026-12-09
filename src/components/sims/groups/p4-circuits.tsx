// Group p4 circuit simulations: Kirchhoff's rules on one- and two-loop circuits with live
// currents and a potential map, household power and cost, and drift velocity, current
// density and resistivity in a wire.

import { useMemo, useRef, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { Button } from "../../ui";
import { Arrow, ArrowDefs, E_CHARGE, W, pickBool, pickOpt, pointAlong, polyLength, sci } from "./p4-common";

// ===========================================================================
// 1. Kirchhoff's loop and junction rules
// ===========================================================================

/**
 * Three branches join node A (top) and node B (bottom, 0 V). Branch 1: emf e1 (signed, + toward A)
 * with R1; branch 2: emf e2 with R2; branch 3: R3 alone (null = open, a single loop).
 * I1, I2 flow up their battery branches toward A; I3 flows down the middle from A to B.
 */
export function solveKirchhoff(e1: number, e2: number, R1: number, R2: number, R3: number | null) {
  const VA = (e1 / R1 + e2 / R2) / (1 / R1 + 1 / R2 + (R3 ? 1 / R3 : 0));
  const I1 = (e1 - VA) / R1, I2 = (e2 - VA) / R2;
  const I3 = R3 ? VA / R3 : 0;
  return { VA, I1, I2, I3 };
}

export type LoopName = "left" | "right" | "outer";
export interface LoopStep { label: string; dV: number }
/** Potential changes walking a loop clockwise, starting at node B. Sums to zero. */
export function loopWalk(loop: LoopName, e1: number, e2: number, R1: number, R2: number, R3: number | null) {
  const s = solveKirchhoff(e1, e2, R1, R2, R3);
  const b1: LoopStep[] = [{ label: "ε₁", dV: e1 }, { label: "R₁", dV: -s.I1 * R1 }];
  const b2rev: LoopStep[] = [{ label: "R₂", dV: s.I2 * R2 }, { label: "ε₂", dV: -e2 }];
  const b3fwd: LoopStep[] = R3 ? [{ label: "R₃", dV: -s.I3 * R3 }] : [];
  const b3rev: LoopStep[] = R3 ? [{ label: "R₃", dV: s.I3 * R3 }] : [];
  const steps = loop === "left" ? [...b1, ...b3fwd] : loop === "right" ? [...b3rev, ...b2rev] : [...b1, ...b2rev];
  return { steps, sum: steps.reduce((a, x) => a + x.dV, 0), ...s };
}

const NA: [number, number] = [240, 46], NB: [number, number] = [240, 206];
const PATH1: [number, number][] = [NB, [60, 206], [60, 46], NA];
const PATH2: [number, number][] = [NB, [420, 206], [420, 46], NA];
const PATH3: [number, number][] = [NA, NB];

function Resistor({ x, y, vertical, label, hl }: { x: number; y: number; vertical?: boolean; label: string; hl?: boolean }) {
  const pts: string[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = -24 + i * 6, o = i === 0 || i === 8 ? 0 : i % 2 ? 7 : -7;
    pts.push(vertical ? `${x + o},${y + t}` : `${x + t},${y + o}`);
  }
  return (
    <g>
      {vertical ? <rect x={x - 10} y={y - 26} width={20} height={52} fill="var(--canvas)" /> : <rect x={x - 26} y={y - 10} width={52} height={20} fill="var(--canvas)" />}
      <polyline points={pts.join(" ")} fill="none" stroke={hl ? "var(--chem)" : "var(--ink)"} strokeWidth={2.5} />
      <text x={vertical ? x + 14 : x} y={vertical ? y + 4 : y - 14} fontSize="12" textAnchor={vertical ? "start" : "middle"} fill="var(--ink)">{label}</text>
    </g>
  );
}
function Battery({ x, y, plusUp, label, hl }: { x: number; y: number; plusUp: boolean; label: string; hl?: boolean }) {
  const long = plusUp ? y - 5 : y + 5, short = plusUp ? y + 5 : y - 5;
  const col = hl ? "var(--chem)" : "var(--ink)";
  return (
    <g>
      <rect x={x - 18} y={y - 12} width={36} height={24} fill="var(--canvas)" />
      <line x1={x - 16} x2={x + 16} y1={long} y2={long} stroke={col} strokeWidth={2.5} />
      <line x1={x - 8} x2={x + 8} y1={short} y2={short} stroke={col} strokeWidth={5} />
      <text x={x + 20} y={long + 4} fontSize="12" fill={col}>+</text>
      <text x={x - 22} y={y + 4} fontSize="12" textAnchor="end" fill="var(--ink)">{label}</text>
    </g>
  );
}

export function KirchhoffCircuit({ params }: SimProps) {
  const p0 = {
    mode: pickOpt<"single" | "two">(params, "mode", "two", ["single", "two"]),
    e1: num(params, "emf1", 10, 0, 24), e2: num(params, "emf2", 4, 0, 24),
    R1: num(params, "r1", 2, 1, 20), R2: num(params, "r2", 2, 1, 20), R3: num(params, "r3", 4, 1, 20),
    f1: pickBool(params, "flip1", false), f2: pickBool(params, "flip2", false),
    loop: pickOpt<LoopName>(params, "loop", "left", ["left", "right", "outer"]),
  };
  const [mode, setMode] = useState(p0.mode);
  const [e1, setE1] = useState(p0.e1);
  const [e2, setE2] = useState(p0.e2);
  const [R1, setR1] = useState(p0.R1);
  const [R2, setR2] = useState(p0.R2);
  const [R3, setR3] = useState(p0.R3);
  const [f1, setF1] = useState(p0.f1);
  const [f2, setF2] = useState(p0.f2);
  const [loopSel, setLoop] = useState<LoopName>(p0.loop);
  const [phase, setPhase] = useState([0, 0, 0]);
  const [running, setRunning] = useState(true);
  const reduce = usePrefersReducedMotion();
  const single = mode === "single";
  const loop: LoopName = single ? "outer" : loopSel;
  const se1 = f1 ? -e1 : e1, se2 = f2 ? -e2 : e2;
  const r3 = single ? null : R3;
  const w = loopWalk(loop, se1, se2, R1, R2, r3);
  useAnimation(running && !reduce, (dt) => setPhase((ph) => [ph[0] + w.I1 * dt * 14, ph[1] + w.I2 * dt * 14, ph[2] + w.I3 * dt * 14]));
  const dots = (path: [number, number][], ph: number, I: number, key: string) => {
    if (Math.abs(I) < 1e-6) return null;
    const L = polyLength(path), gap = 22, n = Math.floor(L / gap);
    return Array.from({ length: n }, (_, k) => {
      const [x, y] = pointAlong(path, k * gap + ph);
      return <circle key={`${key}${k}`} cx={x} cy={y} r={3} fill="var(--warning)" />;
    });
  };
  const inLoop = (b: 1 | 2 | 3) => (loop === "left" ? b !== 2 : loop === "right" ? b !== 1 : b !== 3);
  const loopPath = (loop === "left" ? [NB, [60, 206], [60, 46], NA, NB] : loop === "right" ? [NB, NA, [420, 46], [420, 206], NB] : [NB, [60, 206], [60, 46], [420, 46], [420, 206], NB]) as [number, number][];
  // potential map
  const pts: { x: number; V: number; label?: string }[] = [{ x: 0, V: 0 }];
  let V = 0;
  w.steps.forEach((st, i) => { V += st.dV; pts.push({ x: i + 1, V, label: st.label }); });
  const nSteps = w.steps.length;
  const Vs = pts.map((p) => p.V);
  const vmin = Math.min(0, ...Vs), vmax = Math.max(1, ...Vs);
  const px = scale(0, nSteps + 1, 60, 450), py = scale(vmin, vmax, 352, 262);
  let stair = `M${px(0)},${py(0)}`;
  pts.slice(1).forEach((p, i) => { stair += ` L${px(i + 1)},${py(pts[i].V)} L${px(i + 1)},${py(p.V)}`; });
  stair += ` L${px(nSteps + 1)},${py(V)}`;
  const H = 372;
  const arrowFor = (path: [number, number][], I: number, at: number, key: string) => {
    if (Math.abs(I) < 1e-6) return null;
    const L = polyLength(path);
    const a = pointAlong(path, L * at), b = pointAlong(path, L * at + (I > 0 ? 1 : -1) * 14);
    return <Arrow key={key} id="kc" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} color="chem" width={3} />;
  };
  const A = (I: number) => `${fmt(I, 2)} A`;
  const reset = () => { setMode(p0.mode); setE1(p0.e1); setE2(p0.e2); setR1(p0.R1); setR2(p0.R2); setR3(p0.R3); setF1(p0.f1); setF2(p0.f2); setLoop(p0.loop); setPhase([0, 0, 0]); };
  return (
    <SimShell
      subject="physics"
      title={single ? "Kirchhoff's loop rule" : "Kirchhoff's rules: two loops"}
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${single ? "Single loop" : "Two-loop circuit"}. ε₁ = ${fmt(se1, 1)} V, ε₂ = ${fmt(se2, 1)} V (positive means + toward node A). I₁ = ${A(w.I1)} up through ε₁, I₂ = ${A(w.I2)} up through ε₂${single ? "" : `, I₃ = ${A(w.I3)} down the middle`}. Node A at ${fmt(w.VA, 2)} V. Walking the ${loop} loop: ${w.steps.map((s) => `${s.label} ${s.dV >= 0 ? "+" : ""}${fmt(s.dV, 2)} V`).join(", ")}; sum ${fmt(w.sum, 2)} V.`} className="block h-auto w-full select-none">
          <ArrowDefs id="kc" />
          <polyline points={loopPath.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--chem)" strokeWidth={9} opacity={0.15} strokeLinejoin="round" />
          <polyline points={PATH1.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} />
          <polyline points={PATH2.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} />
          {!single && <polyline points={PATH3.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} />}
          {dots(PATH1, phase[0], w.I1, "a")}
          {dots(PATH2, phase[1], w.I2, "b")}
          {!single && dots(PATH3, phase[2], w.I3, "c")}
          <Battery x={60} y={126} plusUp={!f1} label="ε₁" hl={inLoop(1)} />
          <Battery x={420} y={126} plusUp={!f2} label="" hl={inLoop(2)} />
          <text x={446} y={110} fontSize="12" fill="var(--ink)">ε₂</text>
          <Resistor x={150} y={46} label={`R₁ ${fmt(R1, 0)} Ω`} hl={inLoop(1)} />
          <Resistor x={330} y={46} label={`R₂ ${fmt(R2, 0)} Ω`} hl={inLoop(2)} />
          {!single && <Resistor x={240} y={126} vertical label={`R₃ ${fmt(R3, 0)} Ω`} hl={inLoop(3)} />}
          {arrowFor(PATH1, w.I1, 0.2, "i1")}
          {arrowFor(PATH2, w.I2, 0.2, "i2")}
          {!single && arrowFor(PATH3, w.I3, 0.18, "i3")}
          <text x={100} y={226} fontSize="12" fill="var(--chem)">I₁ = {A(Math.abs(w.I1))}</text>
          <text x={300} y={226} fontSize="12" fill="var(--chem)">I₂ = {A(Math.abs(w.I2))}</text>
          {!single && <text x={250} y={180} fontSize="12" fill="var(--chem)">I₃ = {A(Math.abs(w.I3))}</text>}
          {!single && <circle cx={NA[0]} cy={NA[1]} r={4.5} fill="var(--ink)" />}
          {!single && <circle cx={NB[0]} cy={NB[1]} r={4.5} fill="var(--ink)" />}
          <text x={NA[0]} y={NA[1] - 10} fontSize="12" textAnchor="middle" fill="var(--ink)">A ({fmt(w.VA, 2)} V)</text>
          <text x={NB[0]} y={NB[1] + 16} fontSize="12" textAnchor="middle" fill="var(--ink)">B (0 V)</text>
          {/* potential map */}
          <text x={10} y={250} fontSize="11" fill="var(--muted)">Potential walking the {loop} loop clockwise from B</text>
          <line x1={60} x2={450} y1={py(0)} y2={py(0)} stroke="var(--line)" />
          <text x={54} y={py(0) + 4} fontSize="10" textAnchor="end" fill="var(--muted)">0 V</text>
          <path d={stair} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          {pts.slice(1).map((p, i) => (
            <text key={i} x={px(i + 1) + 3} y={Math.min(py(p.V), py(pts[i].V)) - 4} fontSize="10" fill="var(--ink)">{p.label} {w.steps[i].dV >= 0 ? "+" : ""}{fmt(w.steps[i].dV, 1)}</text>
          ))}
        </svg>
      }
      controls={
        <>
          <Segmented label="Circuit" value={mode} options={[{ value: "single", label: "One loop" }, { value: "two", label: "Two loops" }]} onChange={setMode} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="ε₁" value={e1} min={0} max={24} step={1} unit="V" onChange={setE1} />
            <Slider label="ε₂" value={e2} min={0} max={24} step={1} unit="V" onChange={setE2} />
            <Slider label="R₁" value={R1} min={1} max={20} step={1} unit="Ω" onChange={setR1} />
            <Slider label="R₂" value={R2} min={1} max={20} step={1} unit="Ω" onChange={setR2} />
          </div>
          {!single && <Slider label="R₃ (middle)" value={R3} min={1} max={20} step={1} unit="Ω" onChange={setR3} />}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" aria-pressed={f1} onClick={() => setF1(!f1)}>Flip ε₁</Button>
            <Button size="sm" variant="secondary" aria-pressed={f2} onClick={() => setF2(!f2)}>Flip ε₂</Button>
            {!reduce && <Button size="sm" variant="secondary" onClick={() => setRunning(!running)}>{running ? "Pause flow" : "Show flow"}</Button>}
          </div>
          {!single && <Segmented label="Walk the loop" value={loopSel} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }, { value: "outer", label: "Outer" }]} onChange={setLoop} />}
        </>
      }
      readouts={[
        { label: "I₁ (up through ε₁)", value: A(w.I1), emphasis: true },
        { label: "I₂ (up through ε₂)", value: A(w.I2), emphasis: true },
        ...(single ? [] : [{ label: "I₃ (down the middle)", value: A(w.I3), emphasis: true }, { label: "Junction A: I₁ + I₂ = I₃", value: `${fmt(w.I1 + w.I2, 2)} = ${fmt(w.I3, 2)}` }]),
        { label: `Loop sum ΣΔV (${loop})`, value: `${fmt(Math.abs(w.sum) < 1e-9 ? 0 : w.sum, 2)} V` },
        { label: "Node A potential", value: `${fmt(w.VA, 2)} V` },
      ]}
      assumptions={[
        "Ideal batteries (no internal resistance) and ideal wires. Positive currents flow the way the labels say; a negative value means the current really flows the other way (orange arrows and moving dots show the real direction of conventional current).",
        "Sign rules for the walk: battery − to + is +ε, through a resistor with the current is −IR, against it +IR. Every loop sums to zero.",
        "When a battery's current is negative it is being charged by the other battery.",
      ]}
    />
  );
}

// ===========================================================================
// 2. Household power, energy and cost
// ===========================================================================

export const DEVICES = [
  { id: "led", label: "LED bulb", P: 9, h: 5 },
  { id: "bulb", label: "Incandescent bulb", P: 60, h: 5 },
  { id: "laptop", label: "Laptop", P: 60, h: 6 },
  { id: "tv", label: "TV", P: 100, h: 4 },
  { id: "fridge", label: "Refrigerator (avg)", P: 150, h: 24 },
  { id: "microwave", label: "Microwave", P: 1100, h: 0.3 },
  { id: "dryer", label: "Hair dryer", P: 1800, h: 0.2 },
  { id: "heater", label: "Space heater", P: 1500, h: 6 },
] as const;
export type DeviceId = (typeof DEVICES)[number]["id"];

/** Current (A) and resistance (Ω) of a device drawing P watts at V volts. */
export const deviceElectric = (P: number, V: number) => ({ I: P / V, R: (V * V) / P });
/** Energy and cost: P watts for h hours a day over `days` days at `price` dollars per kWh. */
export function energyCost(P: number, h: number, days: number, price: number) {
  const kWh = (P * h * days) / 1000;
  return { kWh, J: kWh * 3.6e6, cost: kWh * price };
}

export function HouseholdPower({ params }: SimProps) {
  const ids = DEVICES.map((d) => d.id);
  const p0 = { dev: pickOpt<DeviceId>(params, "device", "bulb", ids), hours: num(params, "hours", 5, 0, 24), price: num(params, "price", 15, 5, 40), volts: pickOpt<"120" | "230">(params, "voltage", "120", ["120", "230"] as const) };
  const [dev, setDev] = useState<DeviceId>(p0.dev);
  const [hours, setHours] = useState(p0.hours);
  const [price, setPrice] = useState(p0.price); // cents/kWh
  const [volts, setVolts] = useState(p0.volts);
  const [phase, setPhase] = useState(0);
  const reduce = usePrefersReducedMotion();
  const d = DEVICES.find((x) => x.id === dev)!;
  const V = Number(volts);
  const el = deviceElectric(d.P, V);
  const ec = energyCost(d.P, hours, 30, price / 100);
  const day = energyCost(d.P, hours, 1, price / 100);
  useAnimation(!reduce, (dt) => setPhase((p) => (p + dt * 18 * Math.min(el.I, 16)) % 1000));
  const rows = DEVICES.map((x) => ({ ...x, cost: energyCost(x.P, x.id === dev ? hours : x.h, 30, price / 100).cost }));
  const maxCost = Math.max(...rows.map((r) => r.cost), 0.01);
  const H = 320;
  const bx = scale(0, maxCost, 150, 400);
  const loop: [number, number][] = [[60, 30], [300, 30], [300, 100], [60, 100], [60, 30]];
  const breaker = 15;
  return (
    <SimShell
      subject="physics"
      title="Household power and cost"
      onReset={() => { setDev(p0.dev); setHours(p0.hours); setPrice(p0.price); setVolts(p0.volts); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${d.label}: ${d.P} W on ${V} V draws ${fmt(el.I, 2)} A, resistance ${fmt(el.R, 1)} Ω. ${fmt(hours, 1)} hours a day for 30 days uses ${fmt(ec.kWh, 2)} kWh costing $${fmt(ec.cost, 2)}.`} className="block h-auto w-full select-none">
          <polyline points={loop.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} />
          {!reduce && Array.from({ length: 22 }, (_, k) => { const [x, y] = pointAlong(loop, k * 28 + phase); return <circle key={k} cx={x} cy={y} r={2.6} fill="var(--warning)" />; })}
          <rect x={36} y={45} width={48} height={40} rx={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} />
          <text x={60} y={63} fontSize="11" textAnchor="middle" fill="var(--ink)">outlet</text>
          <text x={60} y={77} fontSize="11" textAnchor="middle" fill="var(--ink)">{V} V</text>
          <rect x={250} y={45} width={100} height={40} rx={6} fill="var(--physics)" opacity={0.15} stroke="var(--physics)" />
          <text x={300} y={63} fontSize="11" textAnchor="middle" fill="var(--ink)">{d.label}</text>
          <text x={300} y={78} fontSize="11" textAnchor="middle" fill="var(--ink)">{d.P} W</text>
          <text x={180} y={22} fontSize="11" textAnchor="middle" fill="var(--muted)">I = P/V = {fmt(el.I, 2)} A</text>
          {/* breaker gauge */}
          <text x={372} y={34} fontSize="11" fill="var(--muted)">vs 15 A breaker</text>
          <rect x={372} y={42} width={96} height={12} rx={6} fill="var(--sunken)" />
          <rect x={372} y={42} width={Math.min(96, (el.I / breaker) * 96)} height={12} rx={6} fill={el.I > breaker ? "var(--danger)" : "var(--success)"} />
          <text x={372} y={72} fontSize="11" fill={el.I > breaker ? "var(--danger)" : "var(--muted)"}>{fmt((el.I / breaker) * 100, 0)}% of limit</text>
          {/* cost bars */}
          <text x={10} y={132} fontSize="11" fill="var(--muted)">Cost per month at {fmt(price, 0)}¢/kWh (others at typical hours)</text>
          {rows.map((r, i) => (
            <g key={r.id}>
              <text x={144} y={154 + i * 20} fontSize="11" textAnchor="end" fill={r.id === dev ? "var(--ink)" : "var(--muted)"} fontWeight={r.id === dev ? 700 : 400}>{r.label}</text>
              <rect x={150} y={144 + i * 20} width={Math.max(1, bx(r.cost) - 150)} height={13} rx={3} fill={r.id === dev ? "var(--physics)" : "var(--line)"} />
              <text x={bx(r.cost) + 4} y={154 + i * 20} fontSize="11" fill="var(--ink)">${fmt(r.cost, 2)}</text>
            </g>
          ))}
        </svg>
      }
      controls={
        <>
          <label className="block text-sm font-semibold">Device
            <select className="mt-1 block w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm" value={dev} onChange={(e) => { const nd = DEVICES.find((x) => x.id === e.target.value)!; setDev(nd.id); setHours(nd.h); }}>
              {DEVICES.map((x) => <option key={x.id} value={x.id}>{x.label} ({x.P} W)</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Hours per day" value={hours} min={0} max={24} step={0.1} unit="h" onChange={setHours} />
            <Slider label="Price" value={price} min={5} max={40} step={1} unit="¢/kWh" onChange={setPrice} />
          </div>
          <Segmented label="Supply voltage" value={volts} options={[{ value: "120", label: "120 V (US)" }, { value: "230", label: "230 V (Europe)" }]} onChange={setVolts} />
        </>
      }
      readouts={[
        { label: "Current I = P/V", value: `${fmt(el.I, 2)} A` },
        { label: "Resistance R = V²/P", value: `${fmt(el.R, 1)} Ω` },
        { label: "Energy per day", value: `${fmt(day.kWh, 3)} kWh = ${sci(day.J)} J` },
        { label: "Energy per 30 days", value: `${fmt(ec.kWh, 2)} kWh` },
        { label: "Cost per 30 days", value: `$${fmt(ec.cost, 2)}`, emphasis: true },
        { label: "Check: I²R", value: `${fmt(el.I * el.I * el.R, 1)} W` },
      ]}
      assumptions={[
        "Each device is treated as a resistor that draws its rated power at the supply voltage (rms values for AC). The refrigerator's power is an average over its on/off cycles.",
        "1 kWh = 3.6 × 10⁶ J. Cost = kWh × price. Typical hours are estimates for comparison.",
        "The same device would draw less current on 230 V: P = IV, so a higher voltage needs less current for the same power.",
      ]}
    />
  );
}

// ===========================================================================
// 3. Drift velocity, current density and resistivity in a wire
// ===========================================================================

export const METALS = {
  copper: { label: "Copper", rho: 1.68e-8, alpha: 0.0039, n: 8.5e28 },
  aluminum: { label: "Aluminum", rho: 2.65e-8, alpha: 0.0043, n: 18.1e28 },
  silver: { label: "Silver", rho: 1.59e-8, alpha: 0.0038, n: 5.86e28 },
  gold: { label: "Gold", rho: 2.44e-8, alpha: 0.0034, n: 5.9e28 },
} as const;
export type Metal = keyof typeof METALS;

/**
 * Wire of length L (m) whose diameter changes linearly from d1 to d2 (mm), carrying I amps at a
 * temperature dT above 20 °C. Resistance of a cone: R = ρL/(π r₁ r₂).
 */
export function wireModel(metal: Metal, I: number, d1: number, d2: number, L: number, dT: number) {
  const m = METALS[metal];
  const r1 = d1 / 2000, r2 = d2 / 2000;
  const A1 = Math.PI * r1 * r1, A2 = Math.PI * r2 * r2;
  const rho = m.rho * (1 + m.alpha * dT);
  const R = (rho * L) / (Math.PI * r1 * r2);
  const J1 = I / A1, J2 = I / A2;
  const v1 = J1 / (m.n * E_CHARGE), v2 = J2 / (m.n * E_CHARGE);
  return { A1, A2, rho, R, V: I * R, J1, J2, v1, v2, E1: rho * J1, E2: rho * J2, P: I * I * R };
}

const N_ELECTRONS = 70;
export function DriftWire({ params }: SimProps) {
  const p0 = {
    focus: pickOpt<"current" | "resistance">(params, "focus", "current", ["current", "resistance"]),
    metal: pickOpt<Metal>(params, "metal", "copper", ["copper", "aluminum", "silver", "gold"]),
    I: num(params, "current", 10, 0, 20),
    d1: num(params, "diameter", 1.13, 0.5, 4),
    d2: num(params, "diameter2", NaN, 0.5, 4),
    L: num(params, "length", 10, 0.1, 50),
    T: num(params, "temperature", 20, -50, 300),
  };
  const [focus, setFocus] = useState(p0.focus);
  const [metal, setMetal] = useState<Metal>(p0.metal);
  const [I, setI] = useState(p0.I);
  const [d1, setD1] = useState(p0.d1);
  const [d2raw, setD2] = useState(Number.isFinite(p0.d2) ? p0.d2 : p0.d1);
  const [L, setL] = useState(p0.L);
  const [T, setT] = useState(p0.T);
  const reduce = usePrefersReducedMotion();
  const d2 = focus === "current" ? d1 : d2raw;
  const w = wireModel(metal, I, d1, d2, L, focus === "current" ? 0 : T - 20);
  // electrons: x in [0,1] along the wire, y in [-1,1] across it
  const els = useMemo(() => Array.from({ length: N_ELECTRONS }, (_, i) => ({ x: (i * 0.6180339) % 1, y: ((i * 0.7548776) % 1) * 1.8 - 0.9, ph: i * 1.7 })), []);
  const state = useRef(els);
  const [t, setTime] = useState(0);
  const x0 = 24, x1 = 344, len = x1 - x0, cyW = 120;
  const rad = (dmm: number) => 8 + dmm * 9;
  const radAt = (f: number) => rad(d1 + (d2 - d1) * f);
  const pxPerS = (v: number) => Math.min(400, v * 1000 * 80); // 80 px/s per mm/s
  useAnimation(!reduce && I > 0, (dt) => {
    for (const e of state.current) {
      const local = w.v1 * (d1 / (d1 + (d2 - d1) * e.x)) ** 2;
      e.x -= (pxPerS(local) * dt) / len;
      if (e.x < 0) e.x += 1;
    }
    setTime((x) => x + dt);
  });
  const H = 250;
  const top = (f: number) => cyW - radAt(f), bot = (f: number) => cyW + radAt(f);
  const outline = `M${x0},${top(0)} L${x1},${top(1)} L${x1},${bot(1)} L${x0},${bot(0)} Z`;
  const ions: [number, number][] = [];
  for (let i = 0; i < 16; i++) for (let j = -3; j <= 3; j++) { const f = (i + 0.5) / 16; const yy = (j / 3.6) * radAt(f); ions.push([x0 + f * len, cyW + yy]); }
  const fmtV = (v: number) => (v < 1e-3 ? `${fmt(v * 1e6, 1)} μm/s` : `${fmt(v * 1000, 3)} mm/s`);
  const Amm = (A: number) => A * 1e6;
  return (
    <SimShell
      subject="physics"
      title={focus === "current" ? "Drift velocity and current density" : "Resistance and resistivity"}
      onReset={() => { setFocus(p0.focus); setMetal(p0.metal); setI(p0.I); setD1(p0.d1); setD2(Number.isFinite(p0.d2) ? p0.d2 : p0.d1); setL(p0.L); setT(p0.T); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${METALS[metal].label} wire carrying ${fmt(I, 1)} A. Diameter ${fmt(d1, 2)} mm${d2 !== d1 ? ` narrowing or widening to ${fmt(d2, 2)} mm` : ""}. Current density ${sci(w.J1)} A/m², drift speed ${fmtV(w.v1)}. Resistance ${sci(w.R)} Ω, voltage ${sci(w.V)} V.`} className="block h-auto w-full select-none">
          <ArrowDefs id="dw" />
          <path d={outline} fill="var(--warning)" opacity={0.14} stroke="var(--warning)" strokeWidth={2} />
          {ions.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill="var(--muted)" opacity={0.45} />)}
          {state.current.map((e, i) => {
            const r = radAt(e.x) - 4;
            const jx = reduce ? 0 : Math.sin(t * 9 + e.ph) * 2.5, jy = reduce ? 0 : Math.cos(t * 11 + e.ph * 1.3) * 2.5;
            return <circle key={i} cx={x0 + e.x * len + jx} cy={cyW + e.y * r + jy} r={2.8} fill="var(--primary)" />;
          })}
          <Arrow id="dw" x1={x0 + 40} x2={x0 + 130} y1={24} y2={24} color="chem" width={3} />
          <text x={x0 + 136} y={28} fontSize="12" fill="var(--chem)">current I and field E</text>
          <Arrow id="dw" x1={x1 - 30} x2={x1 - 110} y1={H - 22} y2={H - 22} color="primary" width={3} />
          <text x={x1 - 116} y={H - 18} fontSize="12" textAnchor="end" fill="var(--primary)">electrons drift</text>
          {/* cross-section */}
          <circle cx={412} cy={cyW} r={radAt(0)} fill="var(--warning)" opacity={0.2} stroke="var(--warning)" strokeWidth={2} />
          <text x={412} y={cyW + 4} fontSize="11" textAnchor="middle" fill="var(--ink)">A₁</text>
          <text x={412} y={cyW + radAt(0) + 16} fontSize="11" textAnchor="middle" fill="var(--muted)">{fmt(Amm(w.A1), 2)} mm²</text>
          <text x={412} y={cyW - radAt(0) - 8} fontSize="11" textAnchor="middle" fill="var(--muted)">cross-section</text>
          <text x={x0} y={H - 42} fontSize="11" fill="var(--muted)">length {fmt(L, 1)} m (not to scale) · drift shown ~10⁵× faster</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Focus" value={focus} options={[{ value: "current", label: "Drift and J" }, { value: "resistance", label: "Resistance" }]} onChange={setFocus} />
          <Segmented label="Metal" value={metal} options={(Object.keys(METALS) as Metal[]).map((k) => ({ value: k, label: METALS[k].label }))} onChange={setMetal} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Current I" value={I} min={0} max={20} step={0.5} unit="A" onChange={setI} />
            <Slider label={focus === "current" ? "Diameter" : "Diameter, left end"} value={d1} min={0.5} max={4} step={0.01} unit="mm" onChange={setD1} />
            {focus === "resistance" && <Slider label="Diameter, right end" value={d2} min={0.5} max={4} step={0.01} unit="mm" onChange={setD2} />}
            {focus === "resistance" && <Slider label="Length L" value={L} min={0.1} max={50} step={0.1} unit="m" onChange={setL} />}
            {focus === "resistance" && <Slider label="Temperature" value={T} min={-50} max={300} step={5} unit="°C" onChange={setT} />}
          </div>
        </>
      }
      readouts={focus === "current" ? [
        { label: "Current density J = I/A", value: `${sci(w.J1)} A/m²` },
        { label: "Drift speed v = J/(nq)", value: fmtV(w.v1), emphasis: true },
        { label: "Free electrons n", value: `${sci(METALS[metal].n)} m⁻³` },
        { label: "Time to drift 1 m", value: w.v1 > 0 ? `${fmt(1 / w.v1 / 60, 1)} min` : "never" },
        { label: "Charge per second", value: `${fmt(I, 1)} C/s = ${sci(I / E_CHARGE)} e/s` },
      ] : [
        { label: `Resistivity ρ = ρ₀(1 + αΔT)`, value: `${sci(w.rho)} Ω·m` },
        { label: d1 === d2 ? "R = ρL/A" : "R = ρL/(π r₁ r₂)", value: `${sci(w.R)} Ω`, emphasis: true },
        { label: "Voltage V = IR", value: `${sci(w.V)} V` },
        { label: d1 === d2 ? "Field E = ρJ" : "E = ρJ at left / right", value: d1 === d2 ? `${sci(w.E1)} V/m` : `${sci(w.E1)} / ${sci(w.E2)} V/m` },
        { label: "Heating P = I²R", value: `${sci(w.P)} W` },
        { label: d1 === d2 ? "Check: E·L" : "J at left / right", value: d1 === d2 ? `${sci(w.E1 * L)} V` : `${sci(w.J1)} / ${sci(w.J2)} A/m²` },
      ]}
      assumptions={[
        "Free-electron densities: Cu 8.5 × 10²⁸, Al 1.81 × 10²⁹ (3 per atom), Ag 5.86 × 10²⁸, Au 5.90 × 10²⁸ m⁻³. Resistivities at 20 °C; α is the temperature coefficient (linear model).",
        "Electrons (blue) jiggle randomly and drift slowly against the current; the drift on screen is sped up hugely. In a narrower part the same current means a larger J, so electrons drift faster there.",
        "For a wire whose radius changes linearly from r₁ to r₂, adding thin slices in series gives R = ∫ρ dx/A(x) = ρL/(π r₁ r₂).",
      ]}
    />
  );
}
