// Group p3 fluid simulations: pressure at depth and hydraulic lifts; continuity, Bernoulli and Torricelli.

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { ArrowDef, G, PlayButton, W } from "./p3-common";

export const P_ATM = 101300;
export const FLUID_DENSITY = { water: 1000, seawater: 1025, oil: 920, mercury: 13600 } as const;
type FluidName = keyof typeof FLUID_DENSITY;

/** Gauge and absolute pressure (Pa) at depth h (m) in a fluid of density ρ open to the atmosphere. */
export function pressureAtDepth(rho: number, h: number) {
  const gauge = rho * G * h;
  return { gauge, absolute: P_ATM + gauge };
}

/** Hydraulic lift: output force and distance for input force F1 pushed d1 with piston areas A1, A2. */
export function hydraulic(F1: number, A1: number, A2: number, d1: number) {
  return { F2: (F1 * A2) / A1, d2: (d1 * A1) / A2, P: F1 / A1 };
}

const SHAPES = {
  straight: "M60,30 H190 V270 H60 Z",
  funnel: "M20,30 H230 L160,270 H90 Z",
  bottle: "M105,30 H145 V110 H225 V270 H25 V110 H105 Z",
} as const;
type Shape = keyof typeof SHAPES;

export function FluidPressure({ params }: SimProps) {
  const [mode, setMode] = useState<"depth" | "hydraulic">(params?.mode === "hydraulic" ? "hydraulic" : "depth");
  const initFluid = (typeof params?.fluid === "string" && params.fluid in FLUID_DENSITY ? params.fluid : "water") as FluidName;
  const [fluid, setFluid] = useState<FluidName>(initFluid);
  const [shape, setShape] = useState<Shape>((typeof params?.shape === "string" && params.shape in SHAPES ? params.shape : "straight") as Shape);
  const [h, setH] = useState(num(params, "depth", 5, 0, 10));
  const [F1, setF1] = useState(num(params, "force", 100, 10, 500));
  const [A1, setA1] = useState(num(params, "a1", 10, 1, 50));
  const [A2, setA2] = useState(num(params, "a2", 500, 50, 2000));
  const [d1, setD1] = useState(num(params, "push", 10, 0, 20));
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const rho = FLUID_DENSITY[fluid];
  const p = pressureAtDepth(rho, h);
  const hy = hydraulic(F1, A1 * 1e-4, A2 * 1e-4, d1 / 100);
  const H = 300;
  const top = 30, py = (d: number) => top + 24 * d, cx = 125;
  const gyD = scale(0, 10, top, 270);
  const pmax = P_ATM + rho * G * 10;
  const gxP = scale(0, Math.max(300000, pmax), 290, W - 16);
  const fromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const y = ((e.clientY - r.top) / r.height) * H;
    setH(Math.round(Math.min(10, Math.max(0, (y - top) / 24)) * 10) / 10);
  };
  const arrow = Math.min(30, 6 + (p.gauge / (rho * G * 10 || 1)) * 24);
  // Hydraulic geometry
  const w1 = 12 + Math.sqrt(A1) * 5, w2 = 12 + Math.sqrt(A2) * 5;
  const lx = 70, rx = 320, base = 250, lvl = 120;
  const dpx1 = d1 * 3, dpx2 = Math.max(hy.d2 * 100 * 3, 0);
  return (
    <SimShell
      subject="physics"
      title={mode === "depth" ? "Pressure at depth" : "Hydraulic lift (Pascal's principle)"}
      onReset={() => { setMode("depth"); setFluid("water"); setShape("straight"); setH(5); setF1(100); setA1(10); setA2(500); setD1(10); }}
      visual={mode === "depth" ? (
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Probe ${fmt(h, 1)} m deep in ${fluid} (${rho} kg/m³): gauge pressure ${fmt(p.gauge / 1000, 1)} kPa, absolute ${fmt(p.absolute / 1000, 1)} kPa. Drag the probe or use the depth slider.`}
          className="block h-auto w-full select-none"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); fromPointer(e); }}
          onPointerMove={(e) => { if (dragging.current) fromPointer(e); }}
          onPointerUp={() => { dragging.current = false; }}
          onPointerCancel={() => { dragging.current = false; }}
        >
          <defs><ArrowDef id="fp-arrow" color="var(--danger)" /></defs>
          <path d={SHAPES[shape]} fill={fluid === "mercury" ? "var(--muted)" : fluid === "oil" ? "var(--warning)" : "var(--physics)"} opacity={0.22} stroke="var(--muted)" strokeWidth={2.5} />
          {[0, 2, 4, 6, 8, 10].map((d) => <text key={d} x={10} y={py(d) + 4} fontSize="10" fill="var(--muted)">{d} m</text>)}
          <line x1={cx} y1={top} x2={cx} y2={py(h)} stroke="var(--ink)" strokeDasharray="3 3" />
          {[0, 90, 180, 270].map((a) => (
            <line key={a} x1={cx} y1={py(h)} x2={cx} y2={py(h) - arrow - 10} stroke="var(--danger)" strokeWidth={2.5} markerEnd="url(#fp-arrow)" transform={`rotate(${a} ${cx} ${py(h)})`} />
          ))}
          <circle cx={cx} cy={py(h)} r={8} fill="var(--chem)" stroke="var(--ink)" strokeWidth={1.5} style={{ cursor: "ns-resize" }} />
          <line x1={gxP(0)} y1={gyD(0)} x2={gxP(0)} y2={gyD(10)} stroke="var(--muted)" />
          <line x1={gxP(0)} y1={gyD(0)} x2={W - 14} y2={gyD(0)} stroke="var(--muted)" />
          {[0, 100, 200, 300].filter((k) => k * 1000 <= Math.max(300000, pmax)).map((k) => <text key={k} x={gxP(k * 1000)} y={gyD(0) - 6} textAnchor="middle" fontSize="10" fill="var(--muted)">{k}</text>)}
          {pmax > 300000 && <text x={gxP(pmax)} y={gyD(0) - 6} textAnchor="end" fontSize="10" fill="var(--muted)">{fmt(pmax / 1000, 0)}</text>}
          <text x={(gxP(0) + W - 14) / 2} y={gyD(10) + 20} textAnchor="middle" fontSize="11" fill="var(--muted)">absolute pressure (kPa) vs depth</text>
          <line x1={gxP(P_ATM)} y1={gyD(0)} x2={gxP(pmax)} y2={gyD(10)} stroke="var(--physics)" strokeWidth={2.5} />
          <line x1={gxP(P_ATM)} y1={gyD(0)} x2={gxP(P_ATM)} y2={gyD(10)} stroke="var(--line)" strokeDasharray="4 4" />
          <text x={gxP(P_ATM) + 4} y={gyD(10) - 4} fontSize="10" fill="var(--muted)">P₀</text>
          <circle cx={gxP(p.absolute)} cy={gyD(h)} r={5} fill="var(--chem)" />
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(F1, 0)} N push on a ${fmt(A1, 0)} cm² piston makes ${fmt(hy.P / 1000, 1)} kPa everywhere in the fluid, lifting ${fmt(hy.F2, 0)} N on the ${fmt(A2, 0)} cm² piston. Pushing ${fmt(d1, 1)} cm raises the load ${fmt(hy.d2 * 100, 2)} cm.`} className="block h-auto w-full select-none">
          <defs><ArrowDef id="hy-arrow" color="var(--danger)" /></defs>
          <path d={`M${lx - w1 / 2},${lvl - 60} V${base} H${rx + w2 / 2} V${lvl - 60}`} fill="none" stroke="var(--muted)" strokeWidth={3} />
          <path d={`M${lx + w1 / 2},${lvl - 60} V${base - 40} H${rx - w2 / 2} V${lvl - 60}`} fill="none" stroke="var(--muted)" strokeWidth={3} />
          <path d={`M${lx - w1 / 2},${lvl + dpx1} H${lx + w1 / 2} V${base - 40} H${rx - w2 / 2} V${lvl - dpx2} H${rx + w2 / 2} V${base} H${lx - w1 / 2} Z`} fill="var(--physics)" opacity={0.22} />
          <rect x={lx - w1 / 2} y={lvl + dpx1 - 8} width={w1} height={8} fill="var(--ink)" />
          <rect x={rx - w2 / 2} y={lvl - dpx2 - 8} width={w2} height={8} fill="var(--ink)" />
          <line x1={lx} y1={lvl + dpx1 - 60} x2={lx} y2={lvl + dpx1 - 12} stroke="var(--danger)" strokeWidth={3} markerEnd="url(#hy-arrow)" />
          <text x={lx} y={lvl + dpx1 - 66} textAnchor="middle" fontSize="11" fill="var(--danger)">F₁ = {fmt(F1, 0)} N</text>
          <rect x={rx - Math.min(w2, 80) / 2} y={lvl - dpx2 - 8 - 40} width={Math.min(w2, 80)} height={40} rx={4} fill="var(--chem)" />
          <text x={rx} y={lvl - dpx2 - 8 - 46} textAnchor="middle" fontSize="11" fill="var(--ink)">lifts F₂ = {fmt(hy.F2, 0)} N ({fmt(hy.F2 / G, 0)} kg)</text>
          <text x={lx} y={base + 20} textAnchor="middle" fontSize="11" fill="var(--muted)">A₁ = {fmt(A1, 0)} cm²</text>
          <text x={rx} y={base + 20} textAnchor="middle" fontSize="11" fill="var(--muted)">A₂ = {fmt(A2, 0)} cm²</text>
          <text x={(lx + rx) / 2} y={base - 14} textAnchor="middle" fontSize="11" fill="var(--ink)">P = {fmt(hy.P / 1000, 1)} kPa everywhere</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Experiment" value={mode} options={[{ value: "depth", label: "Pressure at depth" }, { value: "hydraulic", label: "Hydraulic lift" }]} onChange={setMode} />
          {mode === "depth" ? (
            <>
              <Segmented label="Fluid" value={fluid} options={[{ value: "water", label: "Water" }, { value: "seawater", label: "Seawater" }, { value: "oil", label: "Oil" }, { value: "mercury", label: "Mercury" }]} onChange={setFluid} />
              <Segmented label="Container" value={shape} options={[{ value: "straight", label: "Straight" }, { value: "funnel", label: "Funnel" }, { value: "bottle", label: "Bottle" }]} onChange={setShape} />
              <Slider label="Probe depth h" value={h} min={0} max={10} step={0.1} unit="m" onChange={setH} />
            </>
          ) : (
            <>
              <Slider label="Input force F₁" value={F1} min={10} max={500} step={5} unit="N" onChange={setF1} />
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Small area A₁" value={A1} min={1} max={50} step={1} unit="cm²" onChange={setA1} />
                <Slider label="Large area A₂" value={A2} min={50} max={2000} step={10} unit="cm²" onChange={setA2} />
              </div>
              <Slider label="Push the small piston" value={d1} min={0} max={20} step={0.5} unit="cm" onChange={setD1} />
            </>
          )}
        </>
      }
      readouts={mode === "depth" ? [
        { label: "Gauge pressure ρgh", value: `${fmt(p.gauge / 1000, 1)} kPa`, emphasis: true },
        { label: "Absolute P₀ + ρgh", value: `${fmt(p.absolute / 1000, 1)} kPa` },
        { label: "In atmospheres", value: `${fmt(p.absolute / P_ATM, 2)} atm` },
        { label: "Density ρ", value: `${rho} kg/m³` },
      ] : [
        { label: "Output force F₂", value: `${fmt(hy.F2, 0)} N`, emphasis: true },
        { label: "Force multiplied by", value: `${fmt(A2 / A1, 1)} ×` },
        { label: "Load rises", value: `${fmt(hy.d2 * 100, 2)} cm` },
        { label: "Work in = work out", value: `${fmt(F1 * (d1 / 100), 2)} J = ${fmt(hy.F2 * hy.d2, 2)} J` },
      ]}
      assumptions={mode === "depth" ? [
        "Fluid at rest and incompressible, open to the air at the top: P = P₀ + ρgh with P₀ = 101.3 kPa and g = 9.8 m/s².",
        "Pressure depends only on depth, not on the container's shape or how much fluid is above the side: try the funnel and bottle.",
        "At a point, pressure pushes equally in every direction (red arrows).",
      ] : [
        "Pascal's principle: pressure F₁/A₁ is transmitted undiminished, so F₂ = F₁A₂/A₁.",
        "The fluid is incompressible, so the volume pushed in equals the volume pushed out: A₁d₁ = A₂d₂. Work in equals work out; there is no free energy.",
        "Pistons are frictionless and massless; the small height difference between the pistons is ignored. Piston motion is drawn exaggerated.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Continuity, Bernoulli and Torricelli
// ---------------------------------------------------------------------------

/** Steady incompressible flow of water from section 1 to section 2 raised by dh: speeds, flow rate and pressures (gauge, Pa). */
export function bernoulli(A1: number, A2: number, v1: number, P1: number, dh: number, rho = 1000) {
  const v2 = (A1 * v1) / A2;
  const P2 = P1 + 0.5 * rho * (v1 * v1 - v2 * v2) - rho * G * dh;
  return { v2, Q: A1 * v1, P2, cavitates: P2 + P_ATM < 0 };
}

/** Torricelli: speed of water leaving a hole a depth h below the surface, and how far it lands from a hole y above the ground. */
export function torricelli(h: number, y: number) {
  const v = Math.sqrt(2 * G * h);
  const t = Math.sqrt((2 * y) / G);
  return { v, t, range: v * t };
}

export function BernoulliPipe({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState<"pipe" | "tank">(params?.mode === "tank" ? "tank" : "pipe");
  const [A1, setA1] = useState(num(params, "a1", 8, 2, 20));
  const [A2, setA2] = useState(num(params, "a2", 2, 1, 20));
  const [v1, setV1] = useState(num(params, "v1", 1.5, 0.5, 4));
  const [P1k, setP1] = useState(num(params, "p1", 150, 50, 300));
  const [dh, setDh] = useState(num(params, "rise", 0, 0, 5));
  const [depth, setDepth] = useState(num(params, "depth", 5, 0.5, 10));
  const [holeY, setHoleY] = useState(num(params, "hole", 3, 0.5, 5));
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(!reduce);
  useAnimation(running, (dt) => setPhase((p) => (p + dt) % 1000));
  const b = bernoulli(A1 * 1e-4, A2 * 1e-4, v1, P1k * 1000, dh);
  const tq = torricelli(depth, holeY);
  const H = 300;
  // Pipe geometry: centreline y and half-width as functions of x.
  const X0 = 16, X1 = W - 16, T0 = 180, T1 = 260;
  const yc1 = 210, yc2 = 210 - dh * 14;
  const hw1 = 6 + Math.sqrt(A1) * 7, hw2 = 6 + Math.sqrt(A2) * 7;
  const ease = (x: number) => (x <= T0 ? 0 : x >= T1 ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * (x - T0)) / (T1 - T0)));
  const yc = (x: number) => yc1 + (yc2 - yc1) * ease(x);
  const hw = (x: number) => hw1 + (hw2 - hw1) * ease(x);
  const areaAt = (x: number) => A1 + (A2 - A1) * ease(x);
  const vmax = Math.max(v1, b.v2);
  const k = Math.min(40, 260 / vmax); // px/s per m/s for the drawn particles
  const travel = useMemo(() => {
    const xs: number[] = [], ts: number[] = [];
    let t = 0;
    for (let x = X0; x <= X1; x += 2) { xs.push(x); ts.push(t); const v = (A1 * v1) / areaAt(x); t += 2 / (k * v); }
    return { xs, ts, total: t };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [A1, A2, v1, k]);
  const xAtTime = (t: number) => {
    const { xs, ts } = travel;
    let lo = 0, hi = ts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m] <= t) lo = m; else hi = m; }
    return xs[lo];
  };
  const dots: { x: number; y: number }[] = [];
  const LANES = [-0.7, -0.35, 0, 0.35, 0.7], PER = 9;
  if (mode === "pipe") {
    LANES.forEach((f, li) => {
      for (let i = 0; i < PER; i++) {
        const t = (((phase + (i + li * 0.37) * (travel.total / PER)) % travel.total) + travel.total) % travel.total;
        const x = xAtTime(t);
        dots.push({ x, y: yc(x) + f * hw(x) });
      }
    });
  }
  const outline = (sgn: 1 | -1) => Array.from({ length: 113 }, (_, i) => { const x = X0 + (i * (X1 - X0)) / 112; return `${i ? "L" : "M"}${x.toFixed(1)},${(yc(x) + sgn * hw(x)).toFixed(1)}`; }).join("");
  const colPx = 0.4; // px per kPa
  const col = (x: number, Pg: number) => {
    const ytop = yc(x) - hw(x);
    const hgt = Math.max(0, Pg / 1000) * colPx;
    return (
      <g>
        <rect x={x - 5} y={ytop - 130} width={10} height={130} fill="none" stroke="var(--muted)" />
        <rect x={x - 5} y={ytop - Math.min(130, hgt)} width={10} height={Math.min(130, hgt)} fill="var(--physics)" opacity={0.6} />
        <text x={x + 10} y={ytop - Math.min(130, hgt) + 4} fontSize="10" fill="var(--ink)">{Pg < 0 ? "below atm." : `${fmt(Pg / 1000, 1)} kPa`}</text>
      </g>
    );
  };
  const fillPath = (() => {
    const xs = Array.from({ length: 113 }, (_, i) => X0 + (i * (X1 - X0)) / 112);
    return `M${xs.map((x) => `${x.toFixed(1)},${(yc(x) - hw(x)).toFixed(1)}`).join(" L")} L${xs.reverse().map((x) => `${x.toFixed(1)},${(yc(x) + hw(x)).toFixed(1)}`).join(" L")} Z`;
  })();
  // Tank geometry
  const s = 15; // px per m
  const ground = 280, tankX0 = 30, tankX1 = 110;
  const holePx = ground - holeY * s, surfPx = holePx - depth * s;
  const stream = Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * tq.t; return `${i ? "L" : "M"}${(tankX1 + tq.v * t * s).toFixed(1)},${(holePx + 0.5 * G * t * t * s).toFixed(1)}`; }).join("");
  const drops = Array.from({ length: 8 }, (_, i) => { const t = ((phase * 0.6 + (i * tq.t) / 8) % tq.t); return { x: tankX1 + tq.v * t * s, y: holePx + 0.5 * G * t * t * s }; });
  return (
    <SimShell
      subject="physics"
      title={mode === "pipe" ? "Continuity and Bernoulli in a pipe" : "Draining a tank (Torricelli)"}
      onReset={() => { setMode("pipe"); setA1(8); setA2(2); setV1(1.5); setP1(150); setDh(0); setDepth(5); setHoleY(3); setRunning(!reduce); }}
      visual={mode === "pipe" ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Water enters a ${fmt(A1, 1)} cm² pipe at ${fmt(v1, 2)} m/s and ${fmt(P1k, 0)} kPa gauge, and flows into a ${fmt(A2, 1)} cm² section${dh > 0 ? ` ${fmt(dh, 1)} m higher` : ""} at ${fmt(b.v2, 2)} m/s, where the gauge pressure is ${fmt(b.P2 / 1000, 1)} kPa.`} className="block h-auto w-full select-none">
                    <path d={fillPath} fill="var(--physics)" opacity={0.12} />
          <path d={outline(-1)} fill="none" stroke="var(--muted)" strokeWidth={2.5} />
          <path d={outline(1)} fill="none" stroke="var(--muted)" strokeWidth={2.5} />
          {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={2.6} fill="var(--physics)" />)}
          {col(95, P1k * 1000)}
          {col(370, b.P2)}
          <text x={95} y={yc1 + hw1 + 18} textAnchor="middle" fontSize="11" fill="var(--muted)">1: {fmt(v1, 2)} m/s</text>
          <text x={370} y={yc2 + hw2 + 18} textAnchor="middle" fontSize="11" fill="var(--muted)">2: {fmt(b.v2, 2)} m/s</text>
          {b.cavitates && <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--danger)">Pressure would drop below zero: the water would boil (cavitate)</text>}
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Water ${fmt(depth, 1)} m above a hole ${fmt(holeY, 1)} m above the ground leaves at ${fmt(tq.v, 2)} m/s and lands ${fmt(tq.range, 2)} m from the tank.`} className="block h-auto w-full select-none">
          <line x1={0} y1={ground} x2={W} y2={ground} stroke="var(--muted)" strokeWidth={2} />
          <rect x={tankX0} y={surfPx} width={tankX1 - tankX0} height={ground - surfPx} fill="var(--physics)" opacity={0.22} />
          <path d={`M${tankX0},${surfPx - 20} V${ground} H${tankX1} V${surfPx - 20}`} fill="none" stroke="var(--muted)" strokeWidth={3} />
          <line x1={tankX1 - 4} y1={holePx} x2={tankX1 + 4} y2={holePx} stroke="var(--surface)" strokeWidth={4} />
          <path d={stream} fill="none" stroke="var(--physics)" strokeWidth={3} opacity={0.5} />
          {drops.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={3} fill="var(--physics)" />)}
          <line x1={tankX0 - 10} y1={surfPx} x2={tankX0 - 10} y2={holePx} stroke="var(--ink)" />
          <text x={tankX0 - 14} y={(surfPx + holePx) / 2 + 4} textAnchor="end" fontSize="11" fill="var(--ink)">h</text>
          <line x1={tankX1} y1={ground + 10} x2={tankX1 + tq.range * s} y2={ground + 10} stroke="var(--chem)" strokeWidth={2} />
          <text x={tankX1 + (tq.range * s) / 2} y={ground + 2 - 6} textAnchor="middle" fontSize="11" fill="var(--chem)">{fmt(tq.range, 2)} m</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Experiment" value={mode} options={[{ value: "pipe", label: "Pipe" }, { value: "tank", label: "Draining tank" }]} onChange={setMode} />
          {mode === "pipe" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Area A₁" value={A1} min={2} max={20} step={0.5} unit="cm²" onChange={setA1} />
                <Slider label="Area A₂" value={A2} min={1} max={20} step={0.5} unit="cm²" onChange={setA2} />
              </div>
              <Slider label="Speed v₁" value={v1} min={0.5} max={4} step={0.1} unit="m/s" onChange={setV1} />
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Pressure P₁ (gauge)" value={P1k} min={50} max={300} step={5} unit="kPa" onChange={setP1} />
                <Slider label="Section 2 higher by" value={dh} min={0} max={5} step={0.1} unit="m" onChange={setDh} />
              </div>
            </>
          ) : (
            <>
              <Slider label="Water above the hole h" value={depth} min={0.5} max={10} step={0.1} unit="m" onChange={setDepth} />
              <Slider label="Hole above the ground" value={holeY} min={0.5} max={5} step={0.1} unit="m" onChange={setHoleY} />
            </>
          )}
          <PlayButton running={running} onToggle={() => setRunning((r) => !r)} />
        </>
      }
      readouts={mode === "pipe" ? [
        { label: "Speed v₂ = A₁v₁/A₂", value: `${fmt(b.v2, 2)} m/s`, emphasis: true },
        { label: "Flow rate Q = Av", value: `${fmt(b.Q * 1000, 3)} L/s` },
        { label: "Pressure P₂ (gauge)", value: `${fmt(b.P2 / 1000, 1)} kPa` },
        { label: "P₁ − P₂", value: `${fmt(P1k - b.P2 / 1000, 1)} kPa` },
      ] : [
        { label: "Exit speed √(2gh)", value: `${fmt(tq.v, 2)} m/s`, emphasis: true },
        { label: "Fall time", value: `${fmt(tq.t, 2)} s` },
        { label: "Lands from the tank", value: `${fmt(tq.range, 2)} m` },
        { label: "Same as dropping", value: `${fmt(depth, 1)} m` },
      ]}
      assumptions={mode === "pipe" ? [
        "Water (ρ = 1000 kg/m³) in steady, non-viscous, incompressible flow along a streamline.",
        "Continuity A₁v₁ = A₂v₂; Bernoulli P + ½ρv² + ρgh = constant, so P₂ = P₁ + ½ρ(v₁² − v₂²) − ρgΔh.",
        "Dots move at speeds proportional to the real flow speed (scaled down to fit). Columns show gauge pressure (0.4 px per kPa).",
      ] : [
        "Torricelli: the surface falls slowly compared with the jet, so v = √(2gh), the speed of something dropped through h.",
        "After leaving the hole the water is a projectile: it falls the hole height in √(2y/g) while moving across at v.",
        "No viscosity and no narrowing of the jet; the water level is held fixed.",
      ]}
    />
  );
}
