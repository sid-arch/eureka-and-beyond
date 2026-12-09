// Group c2 chemistry simulations: thermochemistry. Metal-in-water calorimetry, coffee-cup
// reaction calorimetry, heating curves, Hess's law cycles, enthalpies of formation, bond
// enthalpies and reaction stoichiometry with ΔH. Model math lives in exported pure functions.

import { useMemo, useRef, useState, type ReactNode } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { choice, coef, mix, PlayButton, rng, signed } from "./c2-common";

const W = 480;
const C_WATER = 4.184;

function Arrowheads({ id }: { id: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker>
    </defs>
  );
}

/** Small line chart used by several thermochemistry sims. */
function LineChart({ x0, y0, w, h, xMax, yMin, yMax, series, xLabel, yLabel, cursor, yTicks }: {
  x0: number; y0: number; w: number; h: number; xMax: number; yMin: number; yMax: number;
  series: { pts: [number, number][]; color: string; upto?: number }[]; xLabel: string; yLabel: string; cursor?: number; yTicks: number[];
}) {
  const sx = scale(0, xMax, x0, x0 + w), sy = scale(yMin, yMax, y0 + h, y0);
  const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("");
  return (
    <g>
      <line x1={x0} y1={y0 + h} x2={x0 + w} y2={y0 + h} stroke="var(--muted)" />
      <line x1={x0} y1={y0} x2={x0} y2={y0 + h} stroke="var(--muted)" />
      {yTicks.map((t) => <g key={t}><line x1={x0} x2={x0 + w} y1={sy(t)} y2={sy(t)} stroke="var(--line)" /><text x={x0 - 4} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(t, 0)}</text></g>)}
      <text x={x0 + w} y={y0 + h + 16} textAnchor="end" fontSize="11" fill="var(--muted)">{xLabel}</text>
      <text x={x0 + 4} y={y0 - 6} fontSize="11" fill="var(--muted)">{yLabel}</text>
      {series.map((s, i) => {
        const shown = s.upto === undefined ? s.pts : s.pts.filter(([x]) => x <= s.upto! + 1e-9);
        return (
          <g key={i}>
            <path d={path(s.pts)} fill="none" stroke={s.color} strokeWidth={1.5} opacity={0.25} />
            {shown.length > 1 && <path d={path(shown)} fill="none" stroke={s.color} strokeWidth={2.5} />}
          </g>
        );
      })}
      {cursor !== undefined && <line x1={sx(cursor)} x2={sx(cursor)} y1={y0} y2={y0 + h} stroke="var(--muted)" strokeDasharray="3 4" />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Hot metal dropped into water: thermal equilibrium
// ---------------------------------------------------------------------------

export const METALS: Record<string, { name: string; c: number; hidden?: boolean }> = {
  Al: { name: "Aluminum", c: 0.897 },
  Fe: { name: "Iron", c: 0.449 },
  Cu: { name: "Copper", c: 0.385 },
  Pb: { name: "Lead", c: 0.129 },
  X: { name: "Unknown metal", c: 0.235, hidden: true },
};
const METAL_KEYS = Object.keys(METALS);

/** Final temperature when two bodies exchange heat only with each other: Σ m c (T_f − T_i) = 0. */
export function finalTemperature(m1: number, c1: number, T1: number, m2: number, c2: number, T2: number) {
  const C1 = m1 * c1, C2 = m2 * c2;
  return C1 + C2 > 0 ? (C1 * T1 + C2 * T2) / (C1 + C2) : NaN;
}

export function MetalCalorimeter({ params }: SimProps) {
  const init = {
    metal: choice(params?.metal, METAL_KEYS, "Al"),
    mMetal: num(params, "metalMass", 50, 10, 200),
    TMetal: num(params, "metalTemp", 100, 30, 150),
    mWater: num(params, "waterMass", 100, 50, 500),
    TWater: num(params, "waterTemp", 20, 5, 40),
  };
  const [metal, setMetal] = useState(init.metal);
  const [m1, setM1] = useState(init.mMetal);
  const [T1, setT1] = useState(init.TMetal);
  const [m2, setM2] = useState(init.mWater);
  const [T2, setT2] = useState(init.TWater);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const TEND = 90, TAU = 12;
  useAnimation(running, (dt) => setT((v) => { const nv = Math.min(TEND, v + dt * 15); if (nv >= TEND) setRunning(false); return nv; }));
  const M = METALS[metal];
  const Tf = finalTemperature(m1, M.c, T1, m2, C_WATER, T2);
  const decay = (x: number) => Math.exp(-x / TAU);
  const Tm = (x: number) => Tf + (T1 - Tf) * decay(x);
  const Tw = (x: number) => Tf + (T2 - Tf) * decay(x);
  const tm = Tm(t), tw = Tw(t);
  const qMetal = m1 * M.c * (tm - T1), qWater = m2 * C_WATER * (tw - T2);
  const done = t >= TEND;
  const cFromData = -(m2 * C_WATER * (Tf - T2)) / (m1 * (Tf - T1));
  const pts = (f: (x: number) => number) => Array.from({ length: 91 }, (_, i) => [i, f(i)] as [number, number]);
  const H = 280;
  const hot = (T: number) => mix("#3c6fd8", "#e0482f", (T - 5) / 145);
  const lattice = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: (i % 4) * 13 + 7, y: Math.floor(i / 4) * 13 + 7 })), []);
  const waterDots = useMemo(() => { const r = rng(4); return Array.from({ length: 18 }, () => ({ x: 34 + r() * 150, y: 120 + r() * 120, p: r() * 6.28 })); }, []);
  const ampM = 1 + 2.2 * ((tm + 273) / 423), ampW = 3 + 6 * ((tw + 273) / 423);
  const flow = Math.abs(tm - tw) > 0.3;
  const change = <T,>(f: (v: T) => void) => (v: T) => { f(v); setT(0); setRunning(false); };
  const reset = () => { setMetal(init.metal); setM1(init.mMetal); setT1(init.TMetal); setM2(init.mWater); setT2(init.TWater); setT(0); setRunning(false); };
  return (
    <SimShell
      subject="chemistry"
      title="Hot metal in water: thermal equilibrium"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(m1, 0)} g of ${M.name.toLowerCase()} at ${fmt(T1, 1)} °C in ${fmt(m2, 0)} g of water at ${fmt(T2, 1)} °C. After ${fmt(t, 0)} s: metal ${fmt(tm, 1)} °C, water ${fmt(tw, 1)} °C. Both end at ${fmt(Tf, 1)} °C.`} className="block h-auto w-full select-none">
          <Arrowheads id="c2-cal-arrow" />
          {/* insulated cup */}
          <path d="M22,84 L30,256 L190,256 L198,84" fill="var(--sunken)" stroke="var(--muted)" strokeWidth={2} />
          <rect x={31} y={112} width={158} height={140} fill={hot(tw)} opacity={0.22} />
          {waterDots.map((d, i) => <circle key={i} cx={d.x + (running ? ampW * Math.sin(t * 2.1 + d.p) : 0)} cy={d.y + (running ? ampW * Math.cos(t * 1.7 + d.p) : 0)} r={3} fill="var(--primary)" opacity={0.55} />)}
          <g transform="translate(78,166)">
            <rect x={0} y={0} width={58} height={58} rx={4} fill={hot(tm)} opacity={0.9} />
            {lattice.map((d, i) => <circle key={i} cx={d.x + 3 + (running ? ampM * Math.sin(t * 3 + i) : 0)} cy={d.y + 3 + (running ? ampM * Math.cos(t * 2.6 + i * 1.3) : 0)} r={3.2} fill="#fff" opacity={0.85} />)}
          </g>
          {flow && [0, 1, 2].map((k) => <line key={k} x1={78 + 29 + 34 * Math.cos(k * 2.1 + 0.4)} y1={195 + 34 * Math.sin(k * 2.1 + 0.4)} x2={78 + 29 + 56 * Math.cos(k * 2.1 + 0.4)} y2={195 + 56 * Math.sin(k * 2.1 + 0.4)} stroke="var(--danger)" strokeWidth={2.5} markerEnd="url(#c2-cal-arrow)" />)}
          <text x={110} y={42} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">metal {fmt(tm, 1)} °C</text>
          <text x={110} y={62} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--primary)">water {fmt(tw, 1)} °C</text>
          <text x={110} y={274} textAnchor="middle" fontSize="11" fill="var(--muted)">{flow ? "heat flows from hot to cold" : "thermal equilibrium: no net flow"}</text>
          <LineChart x0={246} y0={26} w={222} h={210} xMax={TEND} yMin={0} yMax={160} xLabel="time (s)" yLabel="temperature (°C)" cursor={t} yTicks={[0, 40, 80, 120, 160]}
            series={[{ pts: pts(Tm), color: "var(--danger)", upto: t }, { pts: pts(Tw), color: "var(--primary)", upto: t }]} />
          <line x1={246} x2={468} y1={scale(0, 160, 236, 26)(Tf)} y2={scale(0, 160, 236, 26)(Tf)} stroke="var(--success)" strokeDasharray="5 4" />
          <text x={466} y={scale(0, 160, 236, 26)(Tf) - 5} textAnchor="end" fontSize="11" fill="var(--success)">T_final {fmt(Tf, 1)} °C</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Metal" value={metal} options={METAL_KEYS.map((k) => ({ value: k, label: k === "X" ? "Unknown" : METALS[k].name }))} onChange={change(setMetal)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Metal mass" value={m1} min={10} max={200} step={5} unit="g" onChange={change(setM1)} />
            <Slider label="Metal temp" value={T1} min={30} max={150} step={1} unit="°C" onChange={change(setT1)} />
            <Slider label="Water mass" value={m2} min={50} max={500} step={10} unit="g" onChange={change(setM2)} />
            <Slider label="Water temp" value={T2} min={5} max={40} step={1} unit="°C" onChange={change(setT2)} />
          </div>
          <Slider label="Time after dropping in" value={t} min={0} max={TEND} step={1} unit="s" onChange={(v) => { setRunning(false); setT(v); }} />
          <PlayButton running={running} done={done} labels={["Drop it in", "Pause", "Drop again"]} onToggle={() => { if (reduce) { setT(TEND); return; } setRunning((r) => !r); }} onRestart={() => { setT(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: "Final temperature", value: `${fmt(Tf, 2)} °C`, emphasis: true },
        { label: M.hidden ? "Specific heat (from data)" : "Metal specific heat", value: M.hidden ? (done ? `${fmt(cFromData, 3)} J/(g·°C)` : "finish to find") : `${fmt(M.c, 3)} J/(g·°C)` },
        { label: "q metal (so far)", value: `${fmt(qMetal, 0)} J` },
        { label: "q water (so far)", value: `${signed(qWater, 0)} J` },
      ]}
      assumptions={[
        "Insulated cup: heat lost by the metal = heat gained by the water, so m₁c₁(T_f − T₁) + m₂c₂(T_f − T₂) = 0 and T_f = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂).",
        "Specific heats in J/(g·°C): water 4.184, Al 0.897, Fe 0.449, Cu 0.385, Pb 0.129. The unknown is silver (0.235); the sim finds it from c = −q_water/(m ΔT_metal).",
        "The approach to equilibrium is drawn as an exponential with an illustrative time constant of 12 s; real timing depends on stirring and the block's shape. The cup itself absorbs no heat.",
        "In the particle picture, faster jiggling means higher average kinetic energy (higher temperature).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Coffee-cup calorimetry of reactions and dissolving
// ---------------------------------------------------------------------------

export const PROCESSES: Record<string, { name: string; eq: string; dH: number; solid?: { M: number; formula: string } }> = {
  neut: { name: "HCl + NaOH", eq: "HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)", dH: -55.8 },
  NH4NO3: { name: "Dissolve NH₄NO₃", eq: "NH₄NO₃(s) → NH₄⁺(aq) + NO₃⁻(aq)", dH: 25.7, solid: { M: 80.04, formula: "NH₄NO₃" } },
  CaCl2: { name: "Dissolve CaCl₂", eq: "CaCl₂(s) → Ca²⁺(aq) + 2Cl⁻(aq)", dH: -81.3, solid: { M: 110.98, formula: "CaCl₂" } },
  NaOH: { name: "Dissolve NaOH", eq: "NaOH(s) → Na⁺(aq) + OH⁻(aq)", dH: -44.5, solid: { M: 40.0, formula: "NaOH" } },
};
const PROC_KEYS = Object.keys(PROCESSES);

/** Temperature change of the solution: q_soln = −n ΔH, ΔT = q_soln / (m c). ΔH in kJ/mol. */
export function calorimeterDeltaT(nMol: number, dHkJ: number, massSoln: number, c = C_WATER) {
  return (-nMol * dHkJ * 1000) / (massSoln * c);
}

export function ReactionCalorimeter({ params }: SimProps) {
  const init = {
    process: choice(params?.process, PROC_KEYS, "neut"),
    volA: num(params, "volA", 50, 10, 100), volB: num(params, "volB", 50, 10, 100),
    mass: num(params, "mass", 5, 1, 20), water: num(params, "water", 100, 50, 200), Ti: num(params, "startTemp", 22, 15, 30),
  };
  const [proc, setProc] = useState(init.process);
  const [vA, setVA] = useState(init.volA);
  const [vB, setVB] = useState(init.volB);
  const [g, setG] = useState(init.mass);
  const [water, setWater] = useState(init.water);
  const [Ti, setTi] = useState(init.Ti);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const TEND = 60, TAU = 8;
  useAnimation(running, (dt) => setT((v) => { const nv = Math.min(TEND, v + dt * 12); if (nv >= TEND) setRunning(false); return nv; }));
  const P = PROCESSES[proc];
  const n = P.solid ? g / P.solid.M : Math.min(vA, vB) / 1000;
  const mSoln = P.solid ? water + g : vA + vB;
  const dT = calorimeterDeltaT(n, P.dH, mSoln);
  const T = (x: number) => Ti + dT * (1 - Math.exp(-x / TAU));
  const Tnow = T(t);
  const done = t >= TEND;
  const qSoln = mSoln * C_WATER * (Tnow - Ti);
  const exo = P.dH < 0;
  const H = 280;
  const yMin = Math.floor(Math.min(Ti, Ti + dT) / 5) * 5 - 5, yMax = Math.ceil(Math.max(Ti, Ti + dT) / 5) * 5 + 5;
  const yTicks = Array.from({ length: Math.floor((yMax - yMin) / 5) + 1 }, (_, i) => yMin + i * 5).filter((_, i, a) => a.length < 7 || i % 2 === 0);
  const thermo = scale(yMin, yMax, 236, 76);
  const tint = exo ? mix("#9fb8e8", "#e86a4f", Math.min(1, Math.abs(Tnow - Ti) / 15)) : mix("#e8c9a0", "#5f8fe0", Math.min(1, Math.abs(Tnow - Ti) / 15));
  const progress = 1 - Math.exp(-t / TAU);
  const change = <T,>(f: (v: T) => void) => (v: T) => { f(v); setT(0); setRunning(false); };
  const reset = () => { setProc(init.process); setVA(init.volA); setVB(init.volB); setG(init.mass); setWater(init.water); setTi(init.Ti); setT(0); setRunning(false); };
  const arrows: ReactNode[] = [];
  if (t > 0 && !done) for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.6, r1 = 20, r2 = 44;
    const [from, to] = exo ? [r1, r2] : [r2, r1];
    arrows.push(<line key={k} x1={110 + from * Math.cos(a)} y1={180 + from * Math.sin(a)} x2={110 + to * Math.cos(a)} y2={180 + to * Math.sin(a)} stroke={exo ? "var(--danger)" : "var(--primary)"} strokeWidth={2.5} markerEnd="url(#c2-cc-arrow)" />);
  }
  return (
    <SimShell
      subject="chemistry"
      title="Coffee-cup calorimeter"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${P.eq}. ${exo ? "Exothermic: the reaction releases heat and the solution warms" : "Endothermic: the process absorbs heat and the solution cools"} from ${fmt(Ti, 1)} °C to ${fmt(Ti + dT, 2)} °C.`} className="block h-auto w-full select-none">
            <Arrowheads id="c2-cc-arrow" />
            <path d="M28,90 L40,256 L180,256 L192,90" fill="var(--surface)" stroke="var(--muted)" strokeWidth={2} />
            <path d="M36,96 L46,248 L174,248 L184,96" fill="none" stroke="var(--line)" strokeWidth={2} />
            <rect x={46} y={120} width={128} height={128} fill={tint} opacity={0.45} />
            <rect x={22} y={78} width={176} height={14} rx={4} fill="var(--muted)" opacity={0.7} />
            {/* thermometer */}
            <rect x={150} y={66} width={10} height={170} rx={5} fill="var(--surface)" stroke="var(--muted)" />
            <rect x={152} y={thermo(Tnow)} width={6} height={236 - thermo(Tnow)} fill="var(--danger)" />
            <circle cx={155} cy={240} r={8} fill="var(--danger)" />
            <circle cx={110} cy={180} r={16} fill={exo ? "var(--chem)" : "var(--math)"} opacity={0.35 + 0.65 * (1 - progress)} />
            <text x={110} y={184} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">system</text>
            {arrows}
            <text x={110} y={30} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">{fmt(Tnow, 2)} °C</text>
            <text x={110} y={50} textAnchor="middle" fontSize="12" fill={exo ? "var(--danger)" : "var(--primary)"}>{exo ? "exothermic: heat out to the water" : "endothermic: heat in from the water"}</text>
            <text x={110} y={274} textAnchor="middle" fontSize="11" fill="var(--muted)">surroundings: {fmt(mSoln, 0)} g of solution</text>
            <LineChart x0={246} y0={26} w={222} h={210} xMax={TEND} yMin={yMin} yMax={yMax} xLabel="time (s)" yLabel="temperature (°C)" cursor={t} yTicks={yTicks}
              series={[{ pts: Array.from({ length: 61 }, (_, i) => [i, T(i)] as [number, number]), color: exo ? "var(--danger)" : "var(--primary)", upto: t }]} />
          </svg>
          <p className="border-t border-line px-3 py-2 text-[13px] sm:px-4"><span className="text-xs font-semibold text-muted">Process: </span>{P.eq}</p>
        </div>
      }
      controls={
        <>
          <Segmented label="Process in the cup" value={proc} options={PROC_KEYS.map((k) => ({ value: k, label: PROCESSES[k].name }))} onChange={change(setProc)} />
          {P.solid ? (
            <div className="grid grid-cols-2 gap-3">
              <Slider label={`${P.solid.formula} added`} value={g} min={1} max={20} step={0.5} unit="g" onChange={change(setG)} />
              <Slider label="Water" value={water} min={50} max={200} step={5} unit="g" onChange={change(setWater)} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Slider label="1.00 M HCl" value={vA} min={10} max={100} step={5} unit="mL" onChange={change(setVA)} />
              <Slider label="1.00 M NaOH" value={vB} min={10} max={100} step={5} unit="mL" onChange={change(setVB)} />
            </div>
          )}
          <Slider label="Starting temperature" value={Ti} min={15} max={30} step={0.5} unit="°C" onChange={change(setTi)} />
          <Slider label="Time after mixing" value={t} min={0} max={TEND} step={1} unit="s" onChange={(v) => { setRunning(false); setT(v); }} />
          <PlayButton running={running} done={done} labels={["Mix", "Pause", "Mix again"]} onToggle={() => { if (reduce) { setT(TEND); return; } setRunning((r) => !r); }} onRestart={() => { setT(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: "ΔT of solution", value: `${signed(Tnow - Ti, 2)} °C`, emphasis: true },
        { label: "q_soln = mcΔT", value: `${signed(qSoln / 1000, 2)} kJ` },
        { label: "q_rxn = −q_soln", value: `${signed(-qSoln / 1000, 2)} kJ` },
        { label: P.solid ? `Moles of ${P.solid.formula}` : "Moles of water formed", value: `${fmt(n, 4)} mol` },
        { label: "ΔH = q_rxn / n", value: done ? `${signed(-qSoln / 1000 / n, 1)} kJ/mol` : "wait for final T", emphasis: true },
        { label: "Sign", value: exo ? "ΔH < 0, exothermic" : "ΔH > 0, endothermic" },
      ]}
      assumptions={[
        "All heat from the process goes into the solution (the cup absorbs none): q_rxn = −q_soln = −m·c·ΔT, with c = 4.184 J/(g·°C) for every solution.",
        "Solution mass: total volume × 1.00 g/mL for HCl + NaOH; water + solid for dissolving. Both acid and base are 1.00 M, so the smaller volume sets the moles of water formed.",
        "Literature values used: neutralization −55.8 kJ/mol; dissolving NH₄NO₃ +25.7, CaCl₂ −81.3, NaOH −44.5 kJ/mol.",
        "The approach to the final temperature is drawn with an illustrative time constant; the final temperature is what the calculation uses.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Heating curve of water
// ---------------------------------------------------------------------------

export const WATER = { cIce: 2.09, cLiquid: 4.184, cSteam: 2.01, dHfus: 6.01, dHvap: 40.7, M: 18.02, mp: 0, bp: 100 };

export interface Segment { kind: "warm" | "melt" | "boil"; phase: string; q: number; T0: number; T1: number }

/** Heating segments (q in kJ) to take `grams` of H₂O from T0 to T1 (T1 > T0). */
export function heatingSegments(grams: number, T0: number, T1: number): Segment[] {
  const n = grams / WATER.M;
  const segs: Segment[] = [];
  const warm = (phase: string, c: number, a: number, b: number) => { if (b > a) segs.push({ kind: "warm", phase, q: (grams * c * (b - a)) / 1000, T0: a, T1: b }); };
  if (T0 < 0) warm("ice", WATER.cIce, T0, Math.min(0, T1));
  if (T0 <= 0 && T1 > 0) segs.push({ kind: "melt", phase: "melting", q: n * WATER.dHfus, T0: 0, T1: 0 });
  warm("liquid water", WATER.cLiquid, Math.max(0, T0), Math.min(100, T1));
  if (T0 <= 100 && T1 > 100) segs.push({ kind: "boil", phase: "boiling", q: n * WATER.dHvap, T0: 100, T1: 100 });
  if (T1 > 100) warm("steam", WATER.cSteam, Math.max(100, T0), T1);
  return segs;
}

/** Temperature and phase after adding q kJ. */
export function heatingState(segs: Segment[], q: number) {
  let left = q;
  for (const s of segs) {
    if (left <= s.q + 1e-12) {
      const f = s.q > 0 ? left / s.q : 1;
      return { T: s.T0 + (s.T1 - s.T0) * f, seg: s, fraction: f };
    }
    left -= s.q;
  }
  const last = segs[segs.length - 1];
  return { T: last ? last.T1 : 0, seg: last, fraction: 1 };
}

export function HeatingCurve({ params }: SimProps) {
  const init = { mass: num(params, "mass", 18, 5, 100), T0: num(params, "startTemp", -10, -40, 90), T1: num(params, "endTemp", 110, 10, 150), q: num(params, "heat", 0, 0, 400) };
  const [g, setG] = useState(init.mass);
  const [T0, setT0] = useState(init.T0);
  const [T1, setT1] = useState(Math.max(init.T1, init.T0 + 10));
  const [q, setQ] = useState(init.q);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const segs = useMemo(() => heatingSegments(g, T0, T1), [g, T0, T1]);
  const total = segs.reduce((a, s) => a + s.q, 0);
  useAnimation(running, (dt) => setQ((v) => { const nv = Math.min(total, v + (dt * total) / 9); if (nv >= total) setRunning(false); return nv; }));
  const qq = Math.min(q, total);
  const st = heatingState(segs, qq);
  const H = 280;
  const sx = scale(0, total || 1, 50, 330), sy = scale(-40, 150, 240, 22);
  let acc = 0;
  const curve = [`M${sx(0)},${sy(T0)}`];
  for (const s of segs) { acc += s.q; curve.push(`L${sx(acc).toFixed(1)},${sy(s.T1).toFixed(1)}`); }
  // particle box: solid lattice, liquid cluster, gas spread
  const phaseMix = st.seg?.kind === "melt" ? { solid: 1 - st.fraction, liquid: st.fraction, gas: 0 } : st.seg?.kind === "boil" ? { solid: 0, liquid: 1 - st.fraction, gas: st.fraction } : st.T < 0 || (st.T === 0 && qq === 0 && T0 <= 0) ? { solid: 1, liquid: 0, gas: 0 } : st.T <= 100 ? { solid: 0, liquid: 1, gas: 0 } : { solid: 0, liquid: 0, gas: 1 };
  const N = 30;
  const r = useMemo(() => { const rr = rng(8); return Array.from({ length: N }, () => ({ lx: rr(), ly: rr(), gx: rr(), gy: rr(), ph: rr() * 6.28 })); }, []);
  const nSolid = Math.round(N * phaseMix.solid), nGas = Math.round(N * phaseMix.gas);
  const jig = 1 + (st.T + 40) / 40;
  const molecules = r.map((m, i) => {
    let x: number, y: number;
    if (i < nSolid) { x = 368 + (i % 6) * 15; y = 220 - Math.floor(i / 6) * 15; }
    else if (i >= N - nGas) { x = 352 + m.gx * 104; y = 40 + m.gy * 120; }
    else { x = 356 + m.lx * 96; y = 160 + m.ly * 70; }
    const wob = running ? jig * Math.sin(qq * 3 + m.ph) : 0;
    return <circle key={i} cx={x + wob} cy={y + (running ? jig * Math.cos(qq * 2.7 + m.ph) : 0)} r={5} fill="var(--primary)" opacity={0.8} />;
  });
  const change = <T,>(f: (v: T) => void) => (v: T) => { f(v); setQ(0); setRunning(false); };
  const reset = () => { setG(init.mass); setT0(init.T0); setT1(Math.max(init.T1, init.T0 + 10)); setQ(init.q); setRunning(false); };
  const phaseName = st.seg ? (st.seg.kind === "warm" ? `warming ${st.seg.phase}` : `${st.seg.phase} (${Math.round(st.fraction * 100)}% done)`) : "—";
  return (
    <SimShell
      subject="chemistry"
      title="Heating curve of water"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Heating ${fmt(g, 0)} g of water from ${fmt(T0, 0)} to ${fmt(T1, 0)} °C needs ${fmt(total, 2)} kJ. After ${fmt(qq, 2)} kJ the temperature is ${fmt(st.T, 1)} °C: ${phaseName}.`} className="block h-auto w-full select-none">
            <line x1={50} y1={240} x2={330} y2={240} stroke="var(--muted)" />
            <line x1={50} y1={22} x2={50} y2={240} stroke="var(--muted)" />
            {[-40, 0, 50, 100, 150].map((v) => <g key={v}><line x1={50} x2={330} y1={sy(v)} y2={sy(v)} stroke="var(--line)" /><text x={46} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v}</text></g>)}
            <text x={54} y={16} fontSize="11" fill="var(--muted)">temperature (°C)</text>
            <text x={330} y={256} textAnchor="end" fontSize="11" fill="var(--muted)">heat added (kJ), total {fmt(total, 2)}</text>
            <path d={curve.join("")} fill="none" stroke="var(--chem)" strokeWidth={1.5} opacity={0.3} />
            <path d={curve.join("")} fill="none" stroke="var(--chem)" strokeWidth={3} strokeDasharray={`${0} ${0}`} clipPath="url(#c2-heat-clip)" />
            <defs><clipPath id="c2-heat-clip"><rect x={0} y={0} width={sx(qq) + 0.5} height={H} /></clipPath></defs>
            {(() => { let a = 0; return segs.map((s, i) => { const x0 = sx(a); a += s.q; return s.kind !== "warm" && sx(a) - x0 > 24 ? <text key={i} x={(x0 + sx(a)) / 2} y={sy(s.T0) - 8} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted)">{s.kind === "melt" ? "melting" : "boiling"}</text> : null; }); })()}
            <circle cx={sx(qq)} cy={sy(st.T)} r={6} fill="var(--danger)" stroke="var(--surface)" strokeWidth={2} />
            <rect x={344} y={30} width={124} height={210} rx={6} fill="var(--physics-soft)" opacity={0.6} stroke="var(--line)" />
            {molecules}
            <text x={406} y={22} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">{fmt(st.T, 1)} °C</text>
            <text x={406} y={258} textAnchor="middle" fontSize="11" fill="var(--muted)">{phaseMix.solid > 0 && phaseMix.liquid > 0 ? "ice + water" : phaseMix.liquid > 0 && phaseMix.gas > 0 ? "water + steam" : phaseMix.solid ? "ice: fixed lattice" : phaseMix.gas ? "steam: far apart" : "liquid: close, moving"}</text>
          </svg>
          <ol className="grid grid-cols-1 gap-x-4 border-t border-line px-3 py-2 text-[13px] sm:grid-cols-2 sm:px-4">
            {segs.map((s, i) => (
              <li key={i} className="tabular-nums"><span className="text-muted">{i + 1}. </span>{s.kind === "warm" ? `${s.phase} ${fmt(s.T0, 0)}→${fmt(s.T1, 0)} °C` : s.phase}: <span className="font-semibold">{fmt(s.q, 2)} kJ</span></li>
            ))}
          </ol>
        </div>
      }
      controls={
        <>
          <Slider label="Mass of water" value={g} min={5} max={100} step={1} unit="g" onChange={change(setG)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Start" value={T0} min={-40} max={90} step={1} unit="°C" onChange={change((v: number) => { setT0(v); setT1((x) => Math.max(x, v + 10)); })} />
            <Slider label="End" value={T1} min={T0 + 10} max={150} step={1} unit="°C" onChange={change(setT1)} />
          </div>
          <Slider label="Heat added" value={qq} min={0} max={Number(total.toFixed(2))} step={0.01} unit="kJ" onChange={(v) => { setRunning(false); setQ(v); }} />
          <PlayButton running={running} done={qq >= total - 1e-9} labels={["Heat", "Pause", "Heat again"]} onToggle={() => { if (reduce) { setQ(total); return; } setRunning((x) => !x); }} onRestart={() => { setQ(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: "Temperature", value: `${fmt(st.T, 1)} °C`, emphasis: true },
        { label: "Happening now", value: phaseName },
        { label: "Heat added so far", value: `${fmt(qq, 2)} kJ` },
        { label: "Total heat needed", value: `${fmt(total, 2)} kJ` },
      ]}
      assumptions={[
        "Sloped parts: q = m·c·ΔT with c(ice) = 2.09, c(water) = 4.184, c(steam) = 2.01 J/(g·°C).",
        "Flat parts: q = n·ΔH, with ΔHfus = 6.01 kJ/mol at 0 °C and ΔHvap = 40.7 kJ/mol at 100 °C (1 atm); n = mass ÷ 18.02 g/mol.",
        "During melting and boiling the added energy separates molecules (overcomes intermolecular forces) instead of speeding them up, so the temperature stays constant.",
        "Heat is added at a steady rate with no losses. Specific heats are treated as constant within each phase.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Hess's law: assemble a target reaction from steps on an energy diagram
// ---------------------------------------------------------------------------

type Side = [string, number][];
interface Rxn { r: Side; p: Side; dH: number }
export const HESS: Record<string, { name: string; target: Rxn; steps: Rxn[] }> = {
  co: {
    name: "C + ½O₂ → CO",
    target: { r: [["C(s)", 1], ["O₂(g)", 0.5]], p: [["CO(g)", 1]], dH: -110.5 },
    steps: [
      { r: [["C(s)", 1], ["O₂(g)", 1]], p: [["CO₂(g)", 1]], dH: -393.5 },
      { r: [["CO(g)", 1], ["O₂(g)", 0.5]], p: [["CO₂(g)", 1]], dH: -283.0 },
    ],
  },
  no2: {
    name: "N₂ + 2O₂ → 2NO₂",
    target: { r: [["N₂(g)", 1], ["O₂(g)", 2]], p: [["NO₂(g)", 2]], dH: 66.4 },
    steps: [
      { r: [["N₂(g)", 1], ["O₂(g)", 1]], p: [["NO(g)", 2]], dH: 180.5 },
      { r: [["NO(g)", 2], ["O₂(g)", 1]], p: [["NO₂(g)", 2]], dH: -114.1 },
    ],
  },
  so3: {
    name: "S + 3/2 O₂ → SO₃",
    target: { r: [["S(s)", 1], ["O₂(g)", 1.5]], p: [["SO₃(g)", 1]], dH: -395.7 },
    steps: [
      { r: [["S(s)", 1], ["O₂(g)", 1]], p: [["SO₂(g)", 1]], dH: -296.8 },
      { r: [["SO₃(g)", 2]], p: [["SO₂(g)", 2], ["O₂(g)", 1]], dH: 197.8 },
    ],
  },
  c2h2: {
    name: "2C + H₂ → C₂H₂",
    target: { r: [["C(s)", 2], ["H₂(g)", 1]], p: [["C₂H₂(g)", 1]], dH: 226.8 },
    steps: [
      { r: [["C₂H₂(g)", 1], ["O₂(g)", 2.5]], p: [["CO₂(g)", 2], ["H₂O(l)", 1]], dH: -1299.6 },
      { r: [["C(s)", 1], ["O₂(g)", 1]], p: [["CO₂(g)", 1]], dH: -393.5 },
      { r: [["H₂(g)", 1], ["O₂(g)", 0.5]], p: [["H₂O(l)", 1]], dH: -285.8 },
    ],
  },
};
const HESS_KEYS = Object.keys(HESS);

/** Net species vector (products +, reactants −) of a reaction times a signed factor. */
export function rxnVector(x: Rxn, factor: number) {
  const v: Record<string, number> = {};
  for (const [s, c] of x.r) v[s] = (v[s] ?? 0) - c * factor;
  for (const [s, c] of x.p) v[s] = (v[s] ?? 0) + c * factor;
  return v;
}

/** Combine steps with signed factors (negative = reversed). Returns the net equation vector and ΔH. */
export function combineSteps(steps: Rxn[], factors: number[]) {
  const v: Record<string, number> = {};
  let dH = 0;
  steps.forEach((s, i) => {
    const f = factors[i] ?? 0;
    dH += f * s.dH;
    for (const [k, c] of Object.entries(rxnVector(s, f))) v[k] = (v[k] ?? 0) + c;
  });
  for (const k of Object.keys(v)) if (Math.abs(v[k]) < 1e-9) delete v[k];
  return { v, dH };
}

export function sameReaction(a: Record<string, number>, b: Record<string, number>) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if (Math.abs((a[k] ?? 0) - (b[k] ?? 0)) > 1e-9) return false;
  return keys.size > 0;
}

const sideText = (s: Side) => s.map(([n, c]) => `${coef(c)}${coef(c) ? " " : ""}${n}`).join(" + ");
export const rxnText = (x: Rxn, factor = 1) => {
  const f = Math.abs(factor);
  const scaled = (s: Side) => s.map(([n, c]) => [n, c * f] as [string, number]);
  return factor < 0 ? `${sideText(scaled(x.p))} → ${sideText(scaled(x.r))}` : `${sideText(scaled(x.r))} → ${sideText(scaled(x.p))}`;
};
const vecText = (v: Record<string, number>) => {
  const L = Object.entries(v).filter(([, c]) => c < 0).map(([n, c]) => [n, -c] as [string, number]);
  const R = Object.entries(v).filter(([, c]) => c > 0) as [string, number][];
  return L.length + R.length === 0 ? "nothing (everything cancels)" : `${sideText(L) || "—"} → ${sideText(R) || "—"}`;
};

const MULTS = [0, 0.5, 1, 2];
const MULT_LABEL: Record<string, string> = { "0": "off", "0.5": "×½", "1": "×1", "2": "×2" };

export function HessCycle({ params }: SimProps) {
  const target = choice(params?.target, HESS_KEYS, "co");
  const initF = (k: string) => HESS[k].steps.map((_, i) => {
    const v = num(params, `s${i + 1}`, 0, -2, 2);
    return k === target ? v : 0;
  });
  const [key, setKey] = useState(target);
  const [factors, setFactors] = useState<number[]>(initF(target));
  const T = HESS[key];
  const fs = T.steps.map((_, i) => factors[i] ?? 0);
  const res = combineSteps(T.steps, fs);
  const tv = rxnVector(T.target, 1);
  const ok = sameReaction(res.v, tv);
  const H = 270;
  // energy path
  const used = T.steps.map((s, i) => ({ s, f: fs[i], i })).filter((u) => u.f !== 0);
  const levels = [0];
  used.forEach((u) => levels.push(levels[levels.length - 1] + u.f * u.s.dH));
  const all = [...levels, T.target.dH, 0];
  const lo = Math.min(...all), hi = Math.max(...all);
  const pad = Math.max(60, (hi - lo) * 0.12);
  const sy = scale(lo - pad, hi + pad, 236, 26);
  const colW = Math.min(110, 300 / Math.max(1, used.length));
  const stepColors = ["var(--chem)", "var(--math)", "var(--physics)"];
  const setF = (i: number, f: number) => setFactors((a) => { const b = T.steps.map((_, j) => a[j] ?? 0); b[i] = f; return b; });
  const reset = () => { setKey(target); setFactors(initF(target)); };
  return (
    <SimShell
      subject="chemistry"
      title="Hess's law energy cycle"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Target ${rxnText(T.target)}. Your steps add up to ${vecText(res.v)} with ΔH = ${fmt(res.dH, 1)} kJ. ${ok ? "This matches the target." : "This does not match the target yet."}`} className="block h-auto w-full select-none">
            <Arrowheads id="c2-hess-arrow" />
            <text x={14} y={16} fontSize="11" fill="var(--muted)">enthalpy H (kJ), relative to the target's reactants</text>
            <line x1={14} x2={466} y1={sy(0)} y2={sy(0)} stroke="var(--line)" strokeDasharray="2 4" />
            <text x={18} y={sy(0) - 5} fontSize="11" fill="var(--muted)">start: {sideText(T.target.r)}</text>
            {used.map((u, k) => {
              const x = 40 + k * colW, y0 = sy(levels[k]), y1 = sy(levels[k + 1]);
              return (
                <g key={u.i}>
                  <line x1={x - 10} x2={x + colW - 14} y1={y0} y2={y0} stroke="var(--ink)" strokeWidth={2} />
                  <line x1={x + colW / 2 - 12} x2={x + colW / 2 - 12} y1={y0} y2={y1} stroke={stepColors[u.i % 3]} strokeWidth={3} markerEnd="url(#c2-hess-arrow)" />
                  <text x={x + colW / 2 - 6} y={(y0 + y1) / 2 + 4} fontSize="12" fontWeight="600" fill={stepColors[u.i % 3]}>{String.fromCharCode(65 + u.i)}: {signed(u.f * u.s.dH, 1)}</text>
                  {k === used.length - 1 && <line x1={x + colW / 2 - 24} x2={x + colW + 10} y1={y1} y2={y1} stroke="var(--ink)" strokeWidth={2} />}
                </g>
              );
            })}
            <line x1={400} x2={466} y1={sy(T.target.dH)} y2={sy(T.target.dH)} stroke="var(--success)" strokeWidth={2} />
            <line x1={430} x2={430} y1={sy(0)} y2={sy(T.target.dH)} stroke="var(--success)" strokeWidth={2.5} strokeDasharray="6 4" markerEnd="url(#c2-hess-arrow)" />
            <text x={466} y={sy(T.target.dH) + (T.target.dH < 0 ? 16 : -6)} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--success)">target: {ok ? `${signed(T.target.dH, 1)} kJ` : "ΔH = ?"}</text>
            {used.length === 0 && <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="13" fill="var(--muted)">Turn on a step to start the path</text>}
            <text x={14} y={H - 8} fontSize="12" fontWeight="600" fill={ok ? "var(--success)" : "var(--muted)"}>{ok ? "Path reaches the target: same start, same end, same ΔH" : "Path ends somewhere else: keep adjusting"}</text>
          </svg>
          <div className="space-y-1 border-t border-line px-3 py-2 text-[13px] leading-snug sm:px-4">
            <p><span className="text-xs font-semibold text-muted">Target: </span><span className="font-semibold">{rxnText(T.target)}</span></p>
            {T.steps.map((s, i) => (
              <p key={i} className={fs[i] === 0 ? "text-muted" : ""}><span className="font-semibold" style={{ color: stepColors[i % 3] }}>{String.fromCharCode(65 + i)}</span>: {fs[i] === 0 ? `${rxnText(s)}  ΔH = ${signed(s.dH, 1)} kJ (not used)` : `${rxnText(s, fs[i])}  ΔH = ${signed(fs[i] * s.dH, 1)} kJ`}</p>
            ))}
            <p><span className="text-xs font-semibold text-muted">Sum of your steps: </span>{used.length ? vecText(res.v) : "no steps chosen yet"}</p>
          </div>
        </div>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-hess-target">Target reaction</label>
          <select id="c2-hess-target" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(e) => { setKey(e.target.value); setFactors(HESS[e.target.value].steps.map(() => 0)); }}>
            {HESS_KEYS.map((k) => <option key={k} value={k}>{HESS[k].name}</option>)}
          </select>
          {T.steps.map((s, i) => (
            <div key={`${key}${i}`} className="space-y-2 rounded-lg border border-line p-2">
              <p className="text-sm font-semibold"><span style={{ color: stepColors[i % 3] }}>Step {String.fromCharCode(65 + i)}</span> <span className="font-normal text-muted">({signed(s.dH, 1)} kJ as written)</span></p>
              <Segmented label="Direction" value={fs[i] < 0 ? "rev" : "fwd"} options={[{ value: "fwd", label: "As written" }, { value: "rev", label: "Reversed" }]} onChange={(d) => setF(i, (d === "rev" ? -1 : 1) * (Math.abs(fs[i]) || 1))} />
              <Segmented label="Multiply by" value={String(Math.abs(fs[i]))} options={MULTS.map((m) => ({ value: String(m), label: MULT_LABEL[String(m)] }))} onChange={(m) => setF(i, (fs[i] < 0 ? -1 : 1) * Number(m))} />
            </div>
          ))}
        </>
      }
      readouts={[
        { label: "ΔH of your steps", value: `${signed(res.dH, 1)} kJ`, emphasis: true },
        { label: "Matches target?", value: ok ? "Yes" : "Not yet", emphasis: ok },
        { label: "Target ΔH", value: ok ? `${signed(T.target.dH, 1)} kJ` : "find it" },
        { label: "Steps used", value: `${used.length} of ${T.steps.length}` },
      ]}
      assumptions={[
        "Enthalpy is a state function: ΔH depends only on the start and end, so any set of steps that adds up to the target has the same total ΔH.",
        "Reversing a step flips the sign of its ΔH; multiplying a step multiplies its ΔH by the same factor.",
        "Substances that appear on both sides of the sum cancel. Values are standard enthalpies at 25 °C in kJ per reaction as written.",
        "Rounding in the data can make a sum differ from a tabulated value by a few tenths of a kJ.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Enthalpies of formation
// ---------------------------------------------------------------------------

type Sp = { f: string; n: number; dHf: number };
export const FORMATION: Record<string, { name: string; r: Sp[]; p: Sp[]; water?: boolean }> = {
  ch4: { name: "Methane combustion", r: [{ f: "CH₄(g)", n: 1, dHf: -74.8 }, { f: "O₂(g)", n: 2, dHf: 0 }], p: [{ f: "CO₂(g)", n: 1, dHf: -393.5 }, { f: "H₂O", n: 2, dHf: -285.8 }], water: true },
  ethanol: { name: "Ethanol combustion", r: [{ f: "C₂H₅OH(l)", n: 1, dHf: -277.7 }, { f: "O₂(g)", n: 3, dHf: 0 }], p: [{ f: "CO₂(g)", n: 2, dHf: -393.5 }, { f: "H₂O", n: 3, dHf: -285.8 }], water: true },
  propane: { name: "Propane combustion", r: [{ f: "C₃H₈(g)", n: 1, dHf: -103.8 }, { f: "O₂(g)", n: 5, dHf: 0 }], p: [{ f: "CO₂(g)", n: 3, dHf: -393.5 }, { f: "H₂O", n: 4, dHf: -285.8 }], water: true },
  nh3: { name: "Ammonia synthesis", r: [{ f: "N₂(g)", n: 1, dHf: 0 }, { f: "H₂(g)", n: 3, dHf: 0 }], p: [{ f: "NH₃(g)", n: 2, dHf: -46.1 }] },
  caco3: { name: "Limestone decomposition", r: [{ f: "CaCO₃(s)", n: 1, dHf: -1206.9 }], p: [{ f: "CaO(s)", n: 1, dHf: -635.1 }, { f: "CO₂(g)", n: 1, dHf: -393.5 }] },
  thermite: { name: "Thermite", r: [{ f: "Fe₂O₃(s)", n: 1, dHf: -824.2 }, { f: "Al(s)", n: 2, dHf: 0 }], p: [{ f: "Al₂O₃(s)", n: 1, dHf: -1675.7 }, { f: "Fe(s)", n: 2, dHf: 0 }] },
};
const FORM_KEYS = Object.keys(FORMATION);
export const H2O_GAS = -241.8;

export function formationDH(r: Sp[], p: Sp[], factor = 1) {
  const sum = (s: Sp[]) => s.reduce((a, x) => a + x.n * x.dHf, 0) * factor;
  const R = sum(r), P = sum(p);
  return { R, P, dH: P - R };
}

export function FormationEnthalpy({ params }: SimProps) {
  const init = { rxn: choice(params?.reaction, FORM_KEYS, "ch4"), gas: params?.waterGas === true, factor: num(params, "factor", 1, 0.5, 2) };
  const [key, setKey] = useState(init.rxn);
  const [gas, setGas] = useState(init.gas);
  const [factor, setFactor] = useState(init.factor === 0.5 || init.factor === 2 ? init.factor : 1);
  const F = FORMATION[key];
  const fix = (s: Sp[]) => s.map((x) => (x.f === "H₂O" ? { ...x, f: gas ? "H₂O(g)" : "H₂O(l)", dHf: gas ? H2O_GAS : x.dHf } : x));
  const r = fix(F.r), p = fix(F.p);
  const res = formationDH(r, p, factor);
  const H = 270;
  const lo = Math.min(0, res.R, res.P), hi = Math.max(0, res.R, res.P);
  const pad = Math.max(80, (hi - lo) * 0.15);
  const sy = scale(lo - pad, hi + pad, 246, 30);
  const eqSide = (s: Sp[]) => s.map((x) => `${coef(x.n * factor)}${x.f}`).join(" + ");
  const reset = () => { setKey(init.rxn); setGas(init.gas); setFactor(init.factor === 0.5 || init.factor === 2 ? init.factor : 1); };
  const lvl = (x: number, y: number, label: string, color: string) => (
    <g>
      <line x1={x} x2={x + 120} y1={y} y2={y} stroke={color} strokeWidth={3.5} />
      <text x={x + 60} y={y + 17} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink)">{label}</text>
    </g>
  );
  return (
    <SimShell
      subject="chemistry"
      title="Enthalpies of formation"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${eqSide(r)} → ${eqSide(p)}. Sum of nΔH°f for products ${fmt(res.P, 1)} kJ, for reactants ${fmt(res.R, 1)} kJ, so ΔH°rxn = ${fmt(res.dH, 1)} kJ.`} className="block h-auto w-full select-none">
            <Arrowheads id="c2-form-arrow" />
            <text x={12} y={16} fontSize="11" fill="var(--muted)">enthalpy (kJ); elements in standard states = 0</text>
            <line x1={14} x2={466} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" strokeDasharray="6 4" />
            <text x={240} y={sy(0) - 6} textAnchor="middle" fontSize="11.5" fill="var(--muted)">elements in standard states: H = 0</text>
            {lvl(20, sy(res.R), `Reactants ${fmt(res.R, 1)}`, "var(--math)")}
            {lvl(340, sy(res.P), `Products ${fmt(res.P, 1)}`, "var(--chem)")}
            {Math.abs(sy(res.R) - sy(0)) > 14 && <><line x1={46} x2={46} y1={sy(res.R)} y2={sy(0)} stroke="var(--math)" strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#c2-form-arrow)" /><text x={52} y={(sy(res.R) + sy(0)) / 2 + 4} fontSize="11.5" fill="var(--math)">un-form reactants {signed(-res.R, 1)}</text></>}
            {Math.abs(sy(res.P) - sy(0)) > 14 && <><line x1={436} x2={436} y1={sy(0)} y2={sy(res.P)} stroke="var(--chem)" strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#c2-form-arrow)" /><text x={430} y={(sy(res.P) + sy(0)) / 2 + 4} textAnchor="end" fontSize="11.5" fill="var(--chem)">form products {signed(res.P, 1)}</text></>}
            <line x1={144} x2={336} y1={sy(res.R)} y2={sy(res.P)} stroke="var(--danger)" strokeWidth={3} markerEnd="url(#c2-form-arrow)" />
            <text x={240} y={(sy(res.R) + sy(res.P)) / 2 + (res.dH < 0 ? -10 : 22)} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--danger)" transform={`rotate(${(Math.atan2(sy(res.P) - sy(res.R), 192) * 180) / Math.PI} 240 ${(sy(res.R) + sy(res.P)) / 2})`}>ΔH°rxn = {signed(res.dH, 1)} kJ</text>
          </svg>
          <div className="overflow-x-auto border-t border-line px-3 py-2 sm:px-4">
            <p className="mb-1 text-[13px] font-semibold">{eqSide(r)} → {eqSide(p)}</p>
            <table className="w-full text-[13px] tabular-nums">
              <thead><tr className="text-left text-xs text-muted"><th className="pr-2 font-semibold">Substance</th><th className="pr-2 font-semibold">n</th><th className="pr-2 font-semibold">ΔH°f (kJ/mol)</th><th className="font-semibold">n·ΔH°f</th></tr></thead>
              <tbody>
                {[...r.map((x) => ({ ...x, side: "R" })), ...p.map((x) => ({ ...x, side: "P" }))].map((x, i) => (
                  <tr key={i} className={x.dHf === 0 ? "text-muted" : ""}><td className="pr-2">{x.f} <span className="text-xs text-muted">{x.side === "R" ? "reactant" : "product"}</span></td><td className="pr-2">{fmt(x.n * factor, 2)}</td><td className="pr-2">{x.dHf === 0 ? "0 (element)" : fmt(x.dHf, 1)}</td><td>{fmt(x.n * factor * x.dHf, 1)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-form-rxn">Reaction</label>
          <select id="c2-form-rxn" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(e) => setKey(e.target.value)}>
            {FORM_KEYS.map((k) => <option key={k} value={k}>{FORMATION[k].name}</option>)}
          </select>
          {F.water && <Segmented label="Water produced as" value={gas ? "g" : "l"} options={[{ value: "l", label: "Liquid (−285.8)" }, { value: "g", label: "Gas (−241.8)" }]} onChange={(v) => setGas(v === "g")} />}
          <Segmented label="Scale the equation" value={String(factor)} options={[{ value: "0.5", label: "×½" }, { value: "1", label: "×1" }, { value: "2", label: "×2" }]} onChange={(v) => setFactor(Number(v))} />
        </>
      }
      readouts={[
        { label: "ΔH°rxn", value: `${signed(res.dH, 1)} kJ`, emphasis: true },
        { label: "Σ nΔH°f products", value: `${fmt(res.P, 1)} kJ` },
        { label: "Σ nΔH°f reactants", value: `${fmt(res.R, 1)} kJ` },
        { label: "Type", value: res.dH < 0 ? "Exothermic" : "Endothermic" },
      ]}
      assumptions={[
        "ΔH°rxn = Σ n·ΔH°f(products) − Σ n·ΔH°f(reactants), using standard values at 25 °C and 1 bar.",
        "ΔH°f of an element in its standard state (O₂(g), N₂(g), H₂(g), Fe(s), Al(s), C graphite) is zero; that common zero is the middle level.",
        "The route through the elements (dashed) is a Hess's law path: un-form the reactants, then form the products.",
        "Values (kJ/mol): CH₄ −74.8, C₂H₅OH(l) −277.7, C₃H₈ −103.8, CO₂ −393.5, H₂O(l) −285.8, H₂O(g) −241.8, NH₃ −46.1, CaCO₃ −1206.9, CaO −635.1, Fe₂O₃ −824.2, Al₂O₃ −1675.7.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Bond enthalpies
// ---------------------------------------------------------------------------

export const BOND_D: Record<string, number> = { "C–H": 413, "O=O": 498, "C=O": 799, "O–H": 463, "H–H": 436, "Cl–Cl": 243, "H–Cl": 431, "N≡N": 945, "N–H": 391, "C–C": 348, "C=C": 614 };
export const BOND_RXNS: Record<string, { name: string; eq: string; broken: [string, number][]; formed: [string, number][]; measured: number }> = {
  ch4: { name: "CH₄ + 2O₂", eq: "CH₄ + 2O₂ → CO₂ + 2H₂O(g)", broken: [["C–H", 4], ["O=O", 2]], formed: [["C=O", 2], ["O–H", 4]], measured: -802.3 },
  hcl: { name: "H₂ + Cl₂", eq: "H₂ + Cl₂ → 2HCl", broken: [["H–H", 1], ["Cl–Cl", 1]], formed: [["H–Cl", 2]], measured: -184.6 },
  h2o: { name: "2H₂ + O₂", eq: "2H₂ + O₂ → 2H₂O(g)", broken: [["H–H", 2], ["O=O", 1]], formed: [["O–H", 4]], measured: -483.6 },
  nh3: { name: "N₂ + 3H₂", eq: "N₂ + 3H₂ → 2NH₃", broken: [["N≡N", 1], ["H–H", 3]], formed: [["N–H", 6]], measured: -91.8 },
  c2h4: { name: "C₂H₄ + H₂", eq: "C₂H₄ + H₂ → C₂H₆", broken: [["C=C", 1], ["C–H", 4], ["H–H", 1]], formed: [["C–C", 1], ["C–H", 6]], measured: -136.9 },
};
const BOND_KEYS = Object.keys(BOND_RXNS);

export function bondEstimate(broken: [string, number][], formed: [string, number][]) {
  const b = broken.reduce((a, [k, n]) => a + n * BOND_D[k], 0);
  const f = formed.reduce((a, [k, n]) => a + n * BOND_D[k], 0);
  return { broken: b, formed: f, dH: b - f };
}

export function BondEnthalpy({ params }: SimProps) {
  const init = { rxn: choice(params?.reaction, BOND_KEYS, "ch4"), step: num(params, "step", 0, 0, 20) };
  const [key, setKey] = useState(init.rxn);
  const R = BOND_RXNS[key];
  const events = useMemo(() => [
    ...R.broken.flatMap(([b, n]) => Array.from({ length: n }, () => ({ bond: b, d: BOND_D[b], br: true }))),
    ...R.formed.flatMap(([b, n]) => Array.from({ length: n }, () => ({ bond: b, d: -BOND_D[b], br: false }))),
  ], [R]);
  const [k, setK] = useState(Math.min(init.step, events.length));
  const [running, setRunning] = useState(false);
  const acc = useRef(0);
  const reduce = usePrefersReducedMotion();
  const kk = Math.min(k, events.length);
  useAnimation(running, (dt) => {
    acc.current += dt;
    if (acc.current >= 0.6) {
      acc.current = 0;
      setK((v) => { const nv = Math.min(events.length, v + 1); if (nv >= events.length) setRunning(false); return nv; });
    }
  });
  const est = bondEstimate(R.broken, R.formed);
  const cum = [0];
  events.forEach((e) => cum.push(cum[cum.length - 1] + e.d));
  const H = 280;
  const top = Math.max(...cum), bot = Math.min(...cum, 0);
  const sy = scale(bot - 200, top + 300, 250, 24);
  const x0 = 56, colW = Math.min(30, 400 / events.length);
  const now = cum[kk];
  const reset = () => { setKey(init.rxn); setK(init.step); setRunning(false); };
  return (
    <SimShell
      subject="chemistry"
      title="Bond enthalpies: break, then form"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${R.eq}. Breaking bonds takes ${fmt(est.broken, 0)} kJ; forming bonds releases ${fmt(est.formed, 0)} kJ; estimate ΔH ≈ ${fmt(est.dH, 0)} kJ (measured ${fmt(R.measured, 1)} kJ). ${kk} of ${events.length} bond steps shown.`} className="block h-auto w-full select-none">
            <text x={12} y={16} fontSize="11" fill="var(--muted)">enthalpy (kJ) relative to reactants</text>
            <line x1={x0 - 6} x2={x0 + events.length * colW + 6} y1={sy(0)} y2={sy(0)} stroke="var(--ink)" strokeWidth={2} />
            <text x={x0 - 10} y={sy(0) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">0</text>
            <line x1={x0 - 6} x2={x0 + events.length * colW + 6} y1={sy(est.broken)} y2={sy(est.broken)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={x0 - 10} y={sy(est.broken) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(est.broken, 0)}</text>
            <text x={x0 + 2} y={sy(est.broken) - 6} fontSize="11" fill="var(--muted)">separated atoms</text>
            {events.map((e, i) => {
              const a = cum[i], b = cum[i + 1];
              const shown = i < kk;
              return (
                <g key={i} opacity={shown ? 1 : 0.18}>
                  <rect x={x0 + i * colW + 2} y={Math.min(sy(a), sy(b))} width={colW - 4} height={Math.abs(sy(a) - sy(b))} rx={2} fill={e.br ? "var(--danger)" : "var(--success)"} />
                  {colW >= 22 && <text x={x0 + i * colW + colW / 2} y={e.br ? sy(b) - 4 : sy(b) + 13} textAnchor="middle" fontSize="9" fill="var(--ink)">{e.bond}</text>}
                </g>
              );
            })}
            <line x1={x0 + events.length * colW + 6} x2={x0 + events.length * colW + 60} y1={sy(est.dH)} y2={sy(est.dH)} stroke="var(--chem)" strokeWidth={3} opacity={kk === events.length ? 1 : 0.3} />
            <text x={W - 4} y={sy(est.dH) + (est.dH < 0 ? 16 : -6)} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--chem)" opacity={kk === events.length ? 1 : 0.4}>products {signed(est.dH, 0)}</text>
            <circle cx={x0 + kk * colW} cy={sy(now)} r={6} fill="var(--primary)" stroke="var(--surface)" strokeWidth={2} />
            <g fontSize="11.5" fill="var(--muted)">
              <rect x={12} y={H - 18} width={12} height={10} fill="var(--danger)" /><text x={28} y={H - 9}>bond broken (energy in, up)</text>
              <rect x={232} y={H - 18} width={12} height={10} fill="var(--success)" /><text x={248} y={H - 9}>bond formed (energy out, down)</text>
            </g>
          </svg>
          <p className="border-t border-line px-3 py-2 text-[13px] sm:px-4"><span className="text-xs font-semibold text-muted">Reaction: </span>{R.eq} · <span className="text-muted">broken:</span> {R.broken.map(([b, n]) => `${n} ${b}`).join(", ")} · <span className="text-muted">formed:</span> {R.formed.map(([b, n]) => `${n} ${b}`).join(", ")}</p>
        </div>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-bond-rxn">Reaction</label>
          <select id="c2-bond-rxn" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(e) => { setKey(e.target.value); setK(0); setRunning(false); }}>
            {BOND_KEYS.map((x) => <option key={x} value={x}>{BOND_RXNS[x].eq}</option>)}
          </select>
          <Slider label="Bonds processed" value={kk} min={0} max={events.length} step={1} format={(v) => `${v} of ${events.length}`} onChange={(v) => { setRunning(false); setK(v); }} />
          <PlayButton running={running} done={kk >= events.length} labels={["Break and form", "Pause", "Start again"]} onToggle={() => { if (reduce) { setK(events.length); return; } setRunning((r) => !r); }} onRestart={() => { setK(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: "Σ bonds broken", value: `+${fmt(est.broken, 0)} kJ` },
        { label: "Σ bonds formed", value: `−${fmt(est.formed, 0)} kJ` },
        { label: "Estimate ΔH ≈ broken − formed", value: `${signed(est.dH, 0)} kJ`, emphasis: true },
        { label: "Measured ΔH", value: `${signed(R.measured, 1)} kJ (off by ${fmt(Math.abs(est.dH - R.measured), 0)})` },
      ]}
      assumptions={[
        "ΔH ≈ Σ D(bonds broken) − Σ D(bonds formed). Breaking bonds always takes energy; forming them always releases it.",
        "Average bond enthalpies (kJ/mol): C–H 413, O=O 498, C=O (in CO₂) 799, O–H 463, H–H 436, Cl–Cl 243, H–Cl 431, N≡N 945, N–H 391, C–C 348, C=C 614.",
        "Every bond in the reactants is broken and every bond in the products is formed, even those that look unchanged (e.g. the C–H bonds in C₂H₄ + H₂).",
        "Averages ignore each bond's surroundings and apply to gases, so estimates differ from measured ΔH values (from formation enthalpies) by a few to tens of kJ.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Heat from a given amount of reactant (ΔH and stoichiometry)
// ---------------------------------------------------------------------------

export const HEAT_RXNS: Record<string, { name: string; eq: string; dH: number; species: { f: string; coef: number; M: number }[] }> = {
  h2: { name: "Hydrogen burning", eq: "2H₂(g) + O₂(g) → 2H₂O(l)", dH: -571.6, species: [{ f: "H₂", coef: 2, M: 2.016 }, { f: "O₂", coef: 1, M: 32.0 }, { f: "H₂O", coef: 2, M: 18.02 }] },
  ch4: { name: "Methane burning", eq: "CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(l)", dH: -890.3, species: [{ f: "CH₄", coef: 1, M: 16.04 }, { f: "O₂", coef: 2, M: 32.0 }, { f: "CO₂", coef: 1, M: 44.01 }] },
  c3h8: { name: "Propane burning", eq: "C₃H₈(g) + 5O₂(g) → 3CO₂(g) + 4H₂O(l)", dH: -2219.9, species: [{ f: "C₃H₈", coef: 1, M: 44.1 }, { f: "O₂", coef: 5, M: 32.0 }, { f: "CO₂", coef: 3, M: 44.01 }] },
  nh3: { name: "Ammonia synthesis", eq: "N₂(g) + 3H₂(g) → 2NH₃(g)", dH: -92.2, species: [{ f: "N₂", coef: 1, M: 28.02 }, { f: "H₂", coef: 3, M: 2.016 }, { f: "NH₃", coef: 2, M: 17.03 }] },
  caco3: { name: "Limestone decomposition", eq: "CaCO₃(s) → CaO(s) + CO₂(g)", dH: 178.3, species: [{ f: "CaCO₃", coef: 1, M: 100.09 }, { f: "CaO", coef: 1, M: 56.08 }, { f: "CO₂", coef: 1, M: 44.01 }] },
};
const HEAT_KEYS = Object.keys(HEAT_RXNS);

/** Heat q (kJ) for `grams` of a species with coefficient `c` in a reaction with ΔH per mole of reaction. */
export function heatFromMass(grams: number, molarMass: number, c: number, dH: number) {
  const n = grams / molarMass;
  const xi = n / c;
  return { n, xi, q: xi * dH };
}

export function ReactionHeat({ params }: SimProps) {
  const init = { rxn: choice(params?.reaction, HEAT_KEYS, "h2"), species: num(params, "species", 0, 0, 2), grams: num(params, "grams", 10, 0, 100) };
  const [key, setKey] = useState(init.rxn);
  const [si, setSi] = useState(Math.round(init.species));
  const [g, setG] = useState(init.grams);
  const R = HEAT_RXNS[key];
  const s = R.species[Math.min(si, R.species.length - 1)];
  const res = heatFromMass(g, s.M, s.coef, R.dH);
  const maxQ = Math.max(...R.species.map((x) => Math.abs(heatFromMass(100, x.M, x.coef, R.dH).q)));
  const H = 250;
  const exo = R.dH < 0;
  const box = (x: number, top: string, mid: string, color: string) => (
    <g>
      <rect x={x} y={34} width={106} height={58} rx={8} fill="var(--surface)" stroke={color} strokeWidth={2} />
      <text x={x + 53} y={56} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{top}</text>
      <text x={x + 53} y={78} textAnchor="middle" fontSize="11.5" fill="var(--muted)">{mid}</text>
    </g>
  );
  const barW = (Math.abs(res.q) / maxQ) * 400;
  const ratios = R.species.map((x) => ({ f: x.f, perG: Math.abs(R.dH) / x.coef / x.M }));
  return (
    <SimShell
      subject="chemistry"
      title="Heat from a reaction: ΔH and stoichiometry"
      onReset={() => { setKey(init.rxn); setSi(Math.round(init.species)); setG(init.grams); }}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${R.eq}, ΔH = ${fmt(R.dH, 1)} kJ. ${fmt(g, 1)} g of ${s.f} is ${fmt(res.n, 3)} mol, which is ${fmt(res.xi, 3)} mol of reaction, so q = ${fmt(res.q, 1)} kJ.`} className="block h-auto w-full select-none">
            <Arrowheads id="c2-rh-arrow" />
            <text x={W / 2} y={20} textAnchor="middle" fontSize="12" fill="var(--muted)">ΔH = {signed(R.dH, 1)} kJ per mole of reaction as written</text>
            {box(8, `${fmt(g, 1)} g`, s.f, "var(--muted)")}
            {box(130, `${fmt(res.n, 3)} mol`, `÷ ${fmt(s.M, 2)} g/mol`, "var(--math)")}
            {box(252, `${fmt(res.xi, 3)}`, `mol rxn (÷ ${s.coef})`, "var(--physics)")}
            {box(374, `${signed(res.q, 1)} kJ`, `× ${signed(R.dH, 1)}`, exo ? "var(--danger)" : "var(--primary)")}
            {[114, 236, 358].map((x) => <line key={x} x1={x} x2={x + 14} y1={63} y2={63} stroke="var(--muted)" strokeWidth={2} markerEnd="url(#c2-rh-arrow)" />)}
            <text x={40} y={128} fontSize="12" fontWeight="600" fill="var(--ink)">{exo ? "Heat released to the surroundings" : "Heat absorbed from the surroundings"}</text>
            <rect x={40} y={138} width={400} height={26} rx={5} fill="var(--sunken)" />
            <rect x={40} y={138} width={Math.max(0, barW)} height={26} rx={5} fill={exo ? "var(--danger)" : "var(--primary)"} opacity={0.85} />
            <text x={44 + Math.min(330, barW)} y={156} fontSize="12" fontWeight="700" fill={barW > 330 ? "#fff" : "var(--ink)"}>{fmt(Math.abs(res.q), 1)} kJ</text>
            <text x={40} y={184} fontSize="11" fill="var(--muted)">bar full width = heat from 100 g of the species that gives the most</text>
            <text x={40} y={212} fontSize="12" fontWeight="600" fill="var(--ink)">Heat per gram of each species:</text>
            <text x={40} y={232} fontSize="12" fill="var(--muted)">{ratios.map((x) => `${x.f} ${fmt(x.perG, 2)} kJ/g`).join("   ·   ")}</text>
          </svg>
          <p className="border-t border-line px-3 py-2 text-[13px] sm:px-4"><span className="text-xs font-semibold text-muted">Reaction: </span>{R.eq}</p>
        </div>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-rh-rxn">Reaction</label>
          <select id="c2-rh-rxn" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(e) => { setKey(e.target.value); setSi(0); }}>
            {HEAT_KEYS.map((k) => <option key={k} value={k}>{HEAT_RXNS[k].name}</option>)}
          </select>
          <Segmented label="Measure the amount of" value={String(si)} options={R.species.map((x, i) => ({ value: String(i), label: `${x.coef > 1 ? x.coef : ""}${x.f}` }))} onChange={(v) => setSi(Number(v))} />
          <Slider label={`Mass of ${s.f}`} value={g} min={0} max={100} step={0.5} unit="g" onChange={setG} />
        </>
      }
      readouts={[
        { label: "Heat q", value: `${signed(res.q, 1)} kJ`, emphasis: true },
        { label: `Moles of ${s.f}`, value: `${fmt(res.n, 3)} mol` },
        { label: "Moles of reaction", value: `${fmt(res.xi, 3)} mol` },
        { label: `ΔH per mol of ${s.f}`, value: `${signed(R.dH / s.coef, 1)} kJ/mol` },
      ]}
      assumptions={[
        "ΔH is the heat for one mole of reaction as written: the moles of each substance equal its coefficient. q = (n ÷ coefficient) × ΔH.",
        "Negative q means heat released (exothermic); positive q means heat absorbed. The other reactants are assumed to be in excess.",
        "Molar masses (g/mol): H₂ 2.016, O₂ 32.00, H₂O 18.02, CH₄ 16.04, CO₂ 44.01, C₃H₈ 44.10, N₂ 28.02, NH₃ 17.03, CaCO₃ 100.09, CaO 56.08.",
        "Standard ΔH values at 25 °C; water is formed as a liquid in the combustions.",
      ]}
    />
  );
}
