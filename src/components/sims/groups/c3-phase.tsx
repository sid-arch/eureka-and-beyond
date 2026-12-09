// Group c3: phase diagram with a movable pressure–temperature point (water and CO2).
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { opt, PlayPause, sci, seeded, W } from "./c3-common";

const R = 8.314;

/** Solve for (a, b, c) in ln P = a + b/T + c ln T through three (T, P) points (Cramer's rule). */
export function fitVapor(pts: [number, number][]) {
  const M = pts.map(([T]) => [1, 1 / T, Math.log(T)]);
  const y = pts.map(([, P]) => Math.log(P));
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(M);
  const col = (k: number) => det(M.map((row, i) => row.map((v, j) => (j === k ? y[i] : v))));
  return { a: col(0) / D, b: col(1) / D, c: col(2) / D };
}

interface Substance {
  name: string;
  Ttp: number; Ptp: number; Tc: number; Pc: number;
  vap: { a: number; b: number; c: number };
  dHsub: number; // J/mol, for the sublimation curve through the triple point
  melt: (P: number) => number; // melting temperature (K) at pressure P (atm), for P ≥ Ptp
  Tmin: number; Tmax: number; logPmin: number; logPmax: number;
}

const ATM = 101325;
/** IAPWS melting curve of ice Ih: pressure (atm) at temperature T (251.165–273.16 K). */
export function iceMeltP(T: number) {
  const th = T / 273.16;
  const pi = 1 - 0.626e6 * (1 - th ** -3) + 0.197135e6 * (1 - th ** 21.2);
  return (pi * 611.657) / ATM;
}
function bisect(f: (x: number) => number, lo: number, hi: number) {
  let flo = f(lo);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2, fm = f(mid);
    if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid;
  }
  return (lo + hi) / 2;
}

export const SUBSTANCES: Record<"water" | "co2", Substance> = {
  water: {
    name: "Water", Ttp: 273.16, Ptp: 0.006037, Tc: 647.1, Pc: 217.7,
    vap: fitVapor([[273.16, 0.006037], [373.15, 1], [647.1, 217.7]]),
    dHsub: 51060,
    melt: (P) => bisect((T) => iceMeltP(T) - P, 251.2, 273.16),
    Tmin: 200, Tmax: 700, logPmin: -4, logPmax: Math.log10(2000),
  },
  co2: {
    name: "Carbon dioxide", Ttp: 216.58, Ptp: 5.11, Tc: 304.13, Pc: 72.8,
    vap: fitVapor([[216.58, 5.11], [250, 17.6], [304.13, 72.8]]),
    dHsub: (R * Math.log(5.11)) / (1 / 194.65 - 1 / 216.58),
    // Span–Wagner melting curve: P = Pt[1 + 1955.539x + 2055.4593x²], x = T/Tt − 1
    melt: (P) => { const k = P / 5.11 - 1; const x = (-1955.539 + Math.sqrt(1955.539 ** 2 + 4 * 2055.4593 * k)) / (2 * 2055.4593); return 216.58 * (1 + x); },
    Tmin: 150, Tmax: 350, logPmin: -1, logPmax: 3,
  },
};

export const vaporP = (s: Substance, T: number) => Math.exp(s.vap.a + s.vap.b / T + s.vap.c * Math.log(T));
export const sublimP = (s: Substance, T: number) => s.Ptp * Math.exp((-s.dHsub / R) * (1 / T - 1 / s.Ttp));
/** Boiling temperature at pressure P (Ptp ≤ P ≤ Pc). */
export const boilT = (s: Substance, P: number) => bisect((T) => vaporP(s, T) - P, s.Ttp, s.Tc);
const sublimT = (s: Substance, P: number) => 1 / (1 / s.Ttp - (R / s.dHsub) * Math.log(P / s.Ptp));

export type Phase = "solid" | "liquid" | "gas" | "supercritical fluid";
export function phaseAt(s: Substance, T: number, P: number): Phase {
  if (T >= s.Tc && P >= s.Pc) return "supercritical fluid";
  if (P < s.Ptp) return T < sublimT(s, P) ? "solid" : "gas";
  if (T < s.melt(P)) return "solid";
  if (T >= s.Tc) return "gas";
  return P > vaporP(s, T) ? "liquid" : "gas";
}

type Sub = "water" | "co2";

export function PhaseDiagram({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const initSub = opt<Sub>(params, "substance", ["water", "co2"], "water");
  const init = { T: num(params, "T", initSub === "water" ? 298 : 195, 150, 700), logP: num(params, "logP", 0, -4, 3.3) };
  const [sub, setSub] = useState<Sub>(initSub);
  const s = SUBSTANCES[sub];
  const [T0, setT] = useState(init.T);
  const [lp0, setLp] = useState(init.logP);
  const T = Math.min(s.Tmax, Math.max(s.Tmin, T0));
  const logP = Math.min(s.logPmax, Math.max(s.logPmin, lp0));
  const P = 10 ** logP;
  const phase = phaseAt(s, T, P);
  const [running, setRunning] = useState(!reduce);
  const H = 300, px0 = 54, px1 = 330, py0 = H - 40, py1 = 16;
  const sx = scale(s.Tmin, s.Tmax, px0, px1), sy = scale(s.logPmin, s.logPmax, py0, py1);
  const lines = useMemo(() => {
    const path = (pts: [number, number][]) => pts.filter(([t, p]) => t >= s.Tmin && t <= s.Tmax && p > 0 && Math.log10(p) >= s.logPmin && Math.log10(p) <= s.logPmax)
      .map(([t, p], i) => `${i ? "L" : "M"}${sx(t).toFixed(1)},${sy(Math.log10(p)).toFixed(1)}`).join("");
    const n = 80;
    const vap = Array.from({ length: n + 1 }, (_, i) => { const t = s.Ttp + ((s.Tc - s.Ttp) * i) / n; return [t, vaporP(s, t)] as [number, number]; });
    const subl = Array.from({ length: n + 1 }, (_, i) => { const t = s.Tmin + ((s.Ttp - s.Tmin) * i) / n; return [t, sublimP(s, t)] as [number, number]; });
    const melt = Array.from({ length: n + 1 }, (_, i) => { const lp = Math.log10(s.Ptp) + ((s.logPmax - Math.log10(s.Ptp)) * i) / n; const p = 10 ** lp; return [s.melt(p), p] as [number, number]; });
    return { vap: path(vap), subl: path(subl), melt: path(melt) };
  }, [sub]); // eslint-disable-line react-hooks/exhaustive-deps
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const onMove = (e: PointerEvent<Element>) => {
    if (!dragging.current || !svgRef.current) return;
    const b = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H;
    setT(Math.round(Math.min(s.Tmax, Math.max(s.Tmin, sx.invert(x)))));
    setLp(Math.round(Math.min(s.logPmax, Math.max(s.logPmin, sy.invert(y))) * 100) / 100);
  };
  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] };
    const d = map[e.key];
    if (d) { e.preventDefault(); setT(Math.min(s.Tmax, Math.max(s.Tmin, T + d[0]))); setLp(Math.min(s.logPmax, Math.max(s.logPmin, logP + d[1]))); }
  };

  // particle box
  const N = 24, bx = 352, by = 40, bw = 116, bh = 150;
  const homes = useMemo(() => Array.from({ length: N }, (_, i) => ({ x: 14 + (i % 6) * 18, y: bh - 14 - Math.floor(i / 6) * 18 })), []);
  const parts = useRef(Array.from({ length: N }, (_, i) => { const g = seeded(i * 7919 + 104729); g(); g(); return { x: 10 + g() * (bw - 20), y: 10 + g() * (bh - 20), vx: g() - 0.5, vy: g() - 0.5, ph: g() * 6.28 }; }));
  const [, tick] = useState(0);
  const tRef = useRef(0);
  useAnimation(running, (dt) => {
    tRef.current += dt;
    const speed = phase === "gas" || phase === "supercritical fluid" ? 90 * Math.sqrt(T / 300) : phase === "liquid" ? 30 : 0;
    const top = 6;
    for (const p of parts.current) {
      if (phase === "solid") continue;
      const m = Math.hypot(p.vx, p.vy) || 1;
      p.vx += (Math.random() - 0.5) * (phase === "liquid" ? 1.5 : 0.2);
      p.vy += (Math.random() - 0.5) * (phase === "liquid" ? 1.5 : 0.2);
      p.x += (p.vx / m) * speed * dt; p.y += (p.vy / m) * speed * dt;
      if (p.x < 6 || p.x > bw - 6) { p.vx *= -1; p.x = Math.min(bw - 6, Math.max(6, p.x)); }
      if (p.y < top || p.y > bh - 6) { p.vy *= -1; p.y = Math.min(bh - 6, Math.max(top, p.y)); }
    }
    tick((k) => k + 1);
  });
  const shown = parts.current.map((p, i) => {
    if (phase === "solid") { const j = 1.5 * Math.sin(tRef.current * 12 + p.ph); return { x: homes[i].x + j, y: homes[i].y + j * 0.6 }; }
    if (phase === "liquid") return { x: p.x, y: bh * 0.45 + ((p.y - 6) / (bh - 12)) * (bh * 0.55 - 6) };
    return p;
  });
  const cP = (p: number) => (p >= 100 ? fmt(p, 0) : p >= 1 ? fmt(p, 2) : sci(p, 2));
  const pTicks = Array.from({ length: Math.floor(s.logPmax) - Math.ceil(s.logPmin) + 1 }, (_, i) => Math.ceil(s.logPmin) + i);
  const tb = P >= s.Ptp && P <= s.Pc ? boilT(s, P) : NaN;
  const tm = P >= s.Ptp ? s.melt(P) : NaN;
  const vp = T >= s.Ttp && T <= s.Tc ? vaporP(s, T) : NaN;
  const regionLabel = (t: number, lp: number, text: string) => <text x={sx(t)} y={sy(lp)} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--muted)" opacity={0.75}>{text}</text>;
  return (
    <SimShell
      subject="chemistry"
      title="Phase diagram"
      onReset={() => { setSub(initSub); setT(init.T); setLp(init.logP); }}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${s.name} at ${fmt(T, 0)} K and ${cP(P)} atm: ${phase}. Triple point ${s.Ttp} K, ${cP(s.Ptp)} atm; critical point ${s.Tc} K, ${s.Pc} atm.`}
          className="block h-auto w-full touch-none select-none" onPointerMove={onMove} onPointerUp={() => (dragging.current = false)} onPointerCancel={() => (dragging.current = false)}>
          <rect x={px0} y={py1} width={px1 - px0} height={py0 - py1} fill="var(--surface)" opacity={0.5} />
          {sub === "water" ? <>{regionLabel(225, 1.5, "SOLID")}{regionLabel(420, 2.2, "LIQUID")}{regionLabel(520, -2.5, "GAS")}</> : <>{regionLabel(180, 2, "SOLID")}{regionLabel(262, 2.5, "LIQUID")}{regionLabel(300, -0.4, "GAS")}</>}
          <rect x={sx(s.Tc)} y={sy(s.logPmax)} width={px1 - sx(s.Tc)} height={sy(Math.log10(s.Pc)) - sy(s.logPmax)} fill="var(--math)" opacity={0.08} />
          <line x1={px0} x2={px1} y1={py0} y2={py0} stroke="var(--muted)" />
          <line x1={px0} x2={px0} y1={py0} y2={py1} stroke="var(--muted)" />
          {pTicks.map((k) => <g key={k}><line x1={px0 - 4} x2={px0} y1={sy(k)} y2={sy(k)} stroke="var(--muted)" /><text x={px0 - 6} y={sy(k) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{k >= 0 ? (10 ** k).toLocaleString() : `10${["⁻¹", "⁻²", "⁻³", "⁻⁴"][-k - 1]}`}</text></g>)}
          <line x1={px0} x2={px1} y1={sy(0)} y2={sy(0)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={px1 - 2} y={sy(0) - 4} textAnchor="end" fontSize="10" fill="var(--muted)">1 atm</text>
          {[0, 0.5, 1].map((f) => { const t = s.Tmin + f * (s.Tmax - s.Tmin); return <text key={f} x={sx(t)} y={py0 + 15} textAnchor="middle" fontSize="11" fill="var(--muted)">{fmt(t, 0)} K</text>; })}
          <text x={(px0 + px1) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">temperature; pressure in atm (log scale)</text>
          <path d={lines.subl} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <path d={lines.melt} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <path d={lines.vap} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <circle cx={sx(s.Ttp)} cy={sy(Math.log10(s.Ptp))} r={4.5} fill="var(--ink)" />
          <text x={sx(s.Ttp) + 6} y={sy(Math.log10(s.Ptp)) + 14} fontSize="11" fill="var(--ink)">triple point</text>
          <circle cx={sx(s.Tc)} cy={sy(Math.log10(s.Pc))} r={4.5} fill="var(--ink)" />
          <text x={sx(s.Tc) + 6} y={sy(Math.log10(s.Pc)) - 6} fontSize="11" fill="var(--ink)">critical point</text>
          <g tabIndex={0} role="slider" aria-label="State point: drag, or use arrow keys (left/right temperature, up/down pressure)" aria-valuetext={`${fmt(T, 0)} K, ${cP(P)} atm, ${phase}`} aria-valuenow={T} aria-valuemin={s.Tmin} aria-valuemax={s.Tmax}
            className="cursor-grab outline-none [&:focus-visible>circle]:stroke-primary" onKeyDown={onKey}
            onPointerDown={(e) => { dragging.current = true; svgRef.current?.setPointerCapture(e.pointerId); onMove(e); }}>
            <circle cx={sx(T)} cy={sy(logP)} r={22} fill="transparent" />
            <circle cx={sx(T)} cy={sy(logP)} r={8} fill="var(--danger)" stroke="var(--surface)" strokeWidth={3} />
          </g>
          {/* particle view */}
          <rect x={bx} y={by} width={bw} height={bh} rx={6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={2} />
          {shown.map((p, i) => <circle key={i} cx={bx + p.x} cy={by + p.y} r={6} fill="var(--math)" opacity={0.85} />)}
          <text x={bx + bw / 2} y={by + bh + 22} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--ink)">{phase}</text>
          <text x={bx + bw / 2} y={by - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">particle view</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Substance" value={sub} options={[{ value: "water", label: "Water" }, { value: "co2", label: "CO₂" }]} onChange={(v) => { setSub(v); setT(v === "water" ? 298 : 195); setLp(0); }} />
          <Slider label="Temperature" value={T} min={s.Tmin} max={s.Tmax} step={1} unit="K" format={(v) => `${fmt(v, 0)} (${fmt(v - 273.15, 0)} °C)`} onChange={setT} />
          <Slider label="Pressure" value={logP} min={s.logPmin} max={s.logPmax} step={0.01} format={(v) => `${cP(10 ** v)} atm`} onChange={setLp} />
          <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
        </>
      }
      readouts={[
        { label: "Phase", value: phase, emphasis: true },
        { label: "Boiling point at this P", value: Number.isFinite(tb) ? `${fmt(tb, 1)} K (${fmt(tb - 273.15, 1)} °C)` : P > s.Pc ? "above critical P" : "no liquid: below triple point" },
        { label: "Melting point at this P", value: Number.isFinite(tm) ? `${fmt(tm, 2)} K` : "sublimes instead" },
        { label: "Vapor pressure at this T", value: Number.isFinite(vp) ? `${cP(vp)} atm` : T > s.Tc ? "above critical T" : "below triple point" },
      ]}
      assumptions={[
        "Liquid–gas line: ln P = a + b/T + c ln T fitted through the triple point, the normal boiling point (water) or a measured point (CO₂), and the critical point.",
        "Solid–gas line: Clausius–Clapeyron from the triple point (ΔH_sub = 51.1 kJ/mol for water; for CO₂ chosen so it sublimes at 194.7 K at 1 atm).",
        "Solid–liquid lines are the measured melting curves (IAPWS for ice Ih, up to 2000 atm; Span–Wagner for CO₂). Water's line leans left only slightly: about −0.0074 K per atm.",
        "Pressure is on a log scale so the triple point and the critical point fit on one graph. The particle box is a qualitative picture.",
      ]}
    />
  );
}
