// Group p3 thermal simulations: heating curve of water and calorimetry, conduction through
// a slab, and entropy as particles spreading out and as heat flowing.

import { useMemo, useRef, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { ArrowDef, lnChoose, PlayButton, rng, sci, W } from "./p3-common";

// ---------------------------------------------------------------------------
// Heating curve of water, and mixing (calorimetry)
// ---------------------------------------------------------------------------

export const WATER = { cIce: 2090, cWater: 4186, cSteam: 2010, Lf: 3.34e5, Lv: 2.26e6 };
export const T_START = -30, T_END = 130;

/** Heat (J) needed for each stage of taking m kg of ice at −30 °C to steam at 130 °C. */
export function heatingStages(m: number) {
  return [
    { name: "warming ice", Q: m * WATER.cIce * (0 - T_START), from: T_START, to: 0, phase: "solid" },
    { name: "melting at 0 °C", Q: m * WATER.Lf, from: 0, to: 0, phase: "melting" },
    { name: "warming water", Q: m * WATER.cWater * 100, from: 0, to: 100, phase: "liquid" },
    { name: "boiling at 100 °C", Q: m * WATER.Lv, from: 100, to: 100, phase: "boiling" },
    { name: "warming steam", Q: m * WATER.cSteam * (T_END - 100), from: 100, to: T_END, phase: "gas" },
  ] as const;
}

/** Temperature, stage and fractions of ice and steam after adding heat Q (J) to m kg of ice at −30 °C. */
export function heatingState(m: number, Q: number) {
  const st = heatingStages(m);
  let left = Math.max(0, Q);
  for (let i = 0; i < st.length; i++) {
    const s = st[i];
    if (left <= s.Q || i === st.length - 1) {
      const f = s.Q > 0 ? Math.min(1, left / s.Q) : 1;
      const T = s.from + (s.to - s.from) * f;
      const ice = i === 0 ? 1 : i === 1 ? 1 - f : 0;
      const steam = i < 3 ? 0 : i === 3 ? f : 1;
      return { T, stage: i, name: s.name, ice, steam, water: 1 - ice - steam };
    }
    left -= s.Q;
  }
  return { T: T_END, stage: 4, name: st[4].name, ice: 0, steam: 1, water: 0 };
}

/** Final temperature when two bodies exchange heat with no phase change and no losses. */
export function mixTemperature(m1: number, c1: number, T1: number, m2: number, c2: number, T2: number) {
  return (m1 * c1 * T1 + m2 * c2 * T2) / (m1 * c1 + m2 * c2);
}

export const SPECIFIC_HEATS = { copper: { name: "Copper", c: 385 }, iron: { name: "Iron", c: 450 }, aluminum: { name: "Aluminum", c: 900 }, water: { name: "Water", c: 4186 } } as const;
type Material = keyof typeof SPECIFIC_HEATS;

export function HeatingCurve({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState<"heat" | "mix">(params?.mode === "mix" ? "mix" : "heat");
  const [m, setM] = useState(num(params, "mass", 1, 0.1, 2));
  const [P, setP] = useState(num(params, "power", 1000, 200, 2000));
  const stages = heatingStages(m);
  const Qtot = stages.reduce((s, x) => s + x.Q, 0);
  const [frac, setFrac] = useState(num(params, "heat", 0, 0, 1));
  const [running, setRunning] = useState(false);
  const [jig, setJig] = useState(0);
  useAnimation(running, (dt) => { setJig((j) => j + dt); setFrac((f) => { const n = f + dt / 16; if (n >= 1) { setRunning(false); return 1; } return n; }); });
  const Q = frac * Qtot;
  const s = heatingState(m, Q);
  const initMat = (typeof params?.material === "string" && params.material in SPECIFIC_HEATS ? params.material : "copper") as Material;
  const [mat, setMat] = useState<Material>(initMat);
  const [m1, setM1] = useState(num(params, "objMass", 0.5, 0.1, 2));
  const [T1, setT1] = useState(num(params, "objTemp", 100, 0, 100));
  const [m2, setM2] = useState(num(params, "waterMass", 0.3, 0.1, 2));
  const [T2, setT2] = useState(num(params, "waterTemp", 20, 0, 100));
  const c1 = SPECIFIC_HEATS[mat].c;
  const Tf = mixTemperature(m1, c1, T1, m2, WATER.cWater, T2);
  const lost = m1 * c1 * (T1 - Tf);
  const H = 290;
  const gx = scale(0, Qtot / 1000, 200, W - 14), gy = scale(-40, 140, 250, 24);
  let acc = 0;
  const curvePts = [`M${gx(0)},${gy(T_START)}`];
  for (const st of stages) { acc += st.Q; curvePts.push(`L${gx(acc / 1000).toFixed(1)},${gy(st.to).toFixed(1)}`); }
  // Particles: a fixed set; each is ice, water or steam by index.
  const parts = useMemo(() => { const r = rng(17); return Array.from({ length: 48 }, (_, i) => ({ gx: i % 8, gy: Math.floor(i / 8), a: r() * 6.28, b: r() * 6.28, rx: r(), ry: r() })); }, []);
  const nIce = Math.round(s.ice * 48), nSteam = Math.round(s.steam * 48);
  const amp = 1 + Math.max(0, s.T + 40) / 25;
  const beaker = { x0: 30, x1: 170, y0: 60, y1: 250 };
  const time = Q / P;
  // Mix graph
  const mgx = scale(0, 1, 220, W - 14), mgy = scale(0, 100, 250, 40);
  const tau = 0.25;
  const mixCurve = (T0: number) => Array.from({ length: 41 }, (_, i) => { const t = i / 40; return `${i ? "L" : "M"}${mgx(t).toFixed(1)},${mgy(Tf + (T0 - Tf) * Math.exp(-t / tau)).toFixed(1)}`; }).join("");
  return (
    <SimShell
      subject="physics"
      title={mode === "heat" ? "Heating curve of water" : "Mixing: heat lost = heat gained"}
      onReset={() => { setMode("heat"); setM(1); setP(1000); setFrac(0); setRunning(false); setMat("copper"); setM1(0.5); setT1(100); setM2(0.3); setT2(20); }}
      visual={mode === "heat" ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(m, 2)} kg of water substance after ${fmt(Q / 1000, 0)} kJ: ${fmt(s.T, 1)} °C, ${s.name}. ${fmt(s.ice * 100, 0)}% ice, ${fmt(s.water * 100, 0)}% liquid, ${fmt(s.steam * 100, 0)}% steam.`} className="block h-auto w-full select-none">
          <path d={`M${beaker.x0},${beaker.y0} V${beaker.y1} H${beaker.x1} V${beaker.y0}`} fill="none" stroke="var(--muted)" strokeWidth={3} />
          {parts.map((p, i) => {
            let x: number, y: number, fill: string;
            if (i < nIce) { x = beaker.x0 + 22 + p.gx * 14 + Math.sin(jig * 9 + p.a) * 0.8 * amp * 0.4; y = beaker.y1 - 16 - p.gy * 14 + Math.cos(jig * 9 + p.b) * 0.8 * amp * 0.4; fill = "var(--primary)"; }
            else if (i >= 48 - nSteam) { x = beaker.x0 + 10 + ((p.rx * 120 + jig * 60 * (0.5 + p.ry)) % 120); y = beaker.y0 - 40 + ((p.ry * 170 + jig * 47 * (0.5 + p.rx)) % 170); fill = "var(--muted)"; }
            else { x = beaker.x0 + 14 + p.rx * 112 + Math.sin(jig * 3 + p.a) * 3 * amp; y = beaker.y1 - 12 - p.ry * 80 + Math.cos(jig * 3 + p.b) * 3 * amp; fill = "var(--physics)"; }
            return <circle key={i} cx={x} cy={y} r={5} fill={fill} />;
          })}
          <text x={(beaker.x0 + beaker.x1) / 2} y={beaker.y1 + 22} textAnchor="middle" fontSize="11" fill="var(--muted)">{s.name}</text>
          <rect x={beaker.x0 + 10} y={beaker.y1 + 30} width={beaker.x1 - beaker.x0 - 20} height={6} fill="var(--danger)" opacity={0.3 + 0.7 * (P / 2000)} rx={3} />
          <line x1={gx(0)} y1={gy(-40)} x2={gx(Qtot / 1000)} y2={gy(-40)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(-40)} x2={gx(0)} y2={gy(140)} stroke="var(--muted)" />
          {[-30, 0, 50, 100, 130].map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}</text>)}
          {[0, 0.5, 1].map((f) => <text key={f} x={gx((Qtot * f) / 1000)} y={gy(-40) + 14} textAnchor={f === 1 ? "end" : "middle"} fontSize="10" fill="var(--muted)">{fmt((Qtot * f) / 1000, 0)}</text>)}
          <text x={gx(Qtot / 2000)} y={gy(-40) + 30} textAnchor="middle" fontSize="11" fill="var(--muted)">heat added (kJ)</text>
          <text x={gx(0) + 4} y={gy(140) + 4} fontSize="10" fill="var(--muted)">temperature (°C)</text>
          <path d={curvePts.join("")} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <circle cx={gx(Q / 1000)} cy={gy(s.T)} r={6} fill="var(--chem)" stroke="var(--ink)" />
          <text x={gx((stages[0].Q + stages[1].Q / 2) / 1000)} y={gy(0) - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">melt</text>
          <text x={gx((stages[0].Q + stages[1].Q + stages[2].Q + stages[3].Q / 2) / 1000)} y={gy(100) - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">boil</text>
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(m1, 2)} kg of ${SPECIFIC_HEATS[mat].name.toLowerCase()} at ${fmt(T1, 0)} °C dropped into ${fmt(m2, 2)} kg of water at ${fmt(T2, 0)} °C reach ${fmt(Tf, 1)} °C; ${fmt(Math.abs(lost) / 1000, 2)} kJ flows ${lost >= 0 ? "from the object to the water" : "from the water to the object"}.`} className="block h-auto w-full select-none">
          <path d="M30,90 V250 H190 V90" fill="none" stroke="var(--muted)" strokeWidth={3} />
          <rect x={32} y={250 - Math.min(150, 40 + m2 * 60)} width={156} height={Math.min(150, 40 + m2 * 60) - 2} fill="var(--physics)" opacity={0.2} />
          <rect x={110 - 14 - m1 * 10} y={226 - m1 * 20} width={28 + m1 * 20} height={20 + m1 * 20} rx={3} fill="var(--chem)" />
          <text x={110} y={274} textAnchor="middle" fontSize="11" fill="var(--muted)">{SPECIFIC_HEATS[mat].name} in water</text>
          <line x1={mgx(0)} y1={mgy(0)} x2={mgx(1)} y2={mgy(0)} stroke="var(--muted)" />
          <line x1={mgx(0)} y1={mgy(0)} x2={mgx(0)} y2={mgy(100)} stroke="var(--muted)" />
          {[0, 50, 100].map((v) => <text key={v} x={mgx(0) - 4} y={mgy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}</text>)}
          <text x={mgx(0.5)} y={mgy(0) + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">time →</text>
          <text x={mgx(0) + 4} y={mgy(100) - 6} fontSize="10" fill="var(--muted)">temperature (°C)</text>
          <path d={mixCurve(T1)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <path d={mixCurve(T2)} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <line x1={mgx(0)} y1={mgy(Tf)} x2={mgx(1)} y2={mgy(Tf)} stroke="var(--ink)" strokeDasharray="4 3" />
          <text x={mgx(1)} y={mgy(Tf) - 6} textAnchor="end" fontSize="11" fill="var(--ink)">T_f = {fmt(Tf, 1)} °C</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Experiment" value={mode} options={[{ value: "heat", label: "Heating curve" }, { value: "mix", label: "Mixing" }]} onChange={(v) => { setMode(v); setRunning(false); }} />
          {mode === "heat" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Mass" value={m} min={0.1} max={2} step={0.1} unit="kg" onChange={setM} />
                <Slider label="Heater power" value={P} min={200} max={2000} step={50} unit="W" onChange={setP} />
              </div>
              <Slider label="Heat added" value={frac} min={0} max={1} step={0.002} onChange={(v) => { setFrac(v); setRunning(false); }} format={(v) => `${fmt((v * Qtot) / 1000, 0)} kJ`} />
              <PlayButton running={running} done={frac >= 1} onToggle={() => setRunning((r) => !r)} onRestart={() => { setFrac(0); setRunning(!reduce); }} playLabel="Heat" />
            </>
          ) : (
            <>
              <Segmented label="Hot object" value={mat} options={(Object.keys(SPECIFIC_HEATS) as Material[]).map((k) => ({ value: k, label: SPECIFIC_HEATS[k].name }))} onChange={setMat} />
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Object mass" value={m1} min={0.1} max={2} step={0.05} unit="kg" onChange={setM1} />
                <Slider label="Object temp." value={T1} min={0} max={100} step={1} unit="°C" onChange={setT1} />
                <Slider label="Water mass" value={m2} min={0.1} max={2} step={0.05} unit="kg" onChange={setM2} />
                <Slider label="Water temp." value={T2} min={0} max={100} step={1} unit="°C" onChange={setT2} />
              </div>
            </>
          )}
        </>
      }
      readouts={mode === "heat" ? [
        { label: "Temperature", value: `${fmt(s.T, 1)} °C`, emphasis: true },
        { label: "Stage", value: s.name },
        { label: "Heat added", value: `${fmt(Q / 1000, 1)} kJ` },
        { label: `Time at ${fmt(P, 0)} W`, value: time < 120 ? `${fmt(time, 0)} s` : `${fmt(time / 60, 1)} min` },
        { label: "Melting takes", value: `${fmt(stages[1].Q / 1000, 0)} kJ` },
        { label: "Boiling takes", value: `${fmt(stages[3].Q / 1000, 0)} kJ` },
      ] : [
        { label: "Final temperature", value: `${fmt(Tf, 1)} °C`, emphasis: true },
        { label: "Heat lost by object", value: `${fmt(lost / 1000, 2)} kJ` },
        { label: "Heat gained by water", value: `${fmt((m2 * WATER.cWater * (Tf - T2)) / 1000, 2)} kJ` },
        { label: "Specific heat of object", value: `${c1} J/(kg·°C)` },
      ]}
      assumptions={mode === "heat" ? [
        "Starts as ice at −30 °C and ends as steam at 130 °C, at atmospheric pressure, with all heater energy going into the sample.",
        "Q = mcΔT within a phase (ice 2090, water 4186, steam 2010 J/(kg·°C)); Q = mL at the plateaus (L_f = 3.34 × 10⁵ J/kg, L_v = 2.26 × 10⁶ J/kg).",
        "During melting and boiling the temperature stays constant while the mix of phases changes. Animation time is compressed; the readout gives the real time at this power.",
      ] : [
        "An insulated container: no heat is lost, so heat lost by the hot body = heat gained by the cold one; T_f = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂).",
        "No phase changes: temperatures stay between 0 and 100 °C, and the container's own heat capacity is ignored.",
        "The time axis is schematic: it shows both temperatures approaching T_f, not how long that takes.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Heat conduction through a slab
// ---------------------------------------------------------------------------

export const CONDUCTIVITY = { copper: { name: "Copper", k: 400 }, aluminum: { name: "Aluminum", k: 237 }, steel: { name: "Steel", k: 50 }, glass: { name: "Glass", k: 0.8 }, wood: { name: "Wood", k: 0.1 }, fiberglass: { name: "Fiberglass", k: 0.04 }, air: { name: "Still air", k: 0.025 } } as const;
type Conductor = keyof typeof CONDUCTIVITY;

/** Conduction rate P = kAΔT/L (W), thermal resistance L/(kA) (K/W) and R-value L/k (m²·K/W). */
export function conduction(k: number, A: number, L: number, dT: number) {
  return { P: (k * A * dT) / L, resistance: L / (k * A), rValue: L / k };
}

export function HeatConduction({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const initMat = (typeof params?.material === "string" && params.material in CONDUCTIVITY ? params.material : "glass") as Conductor;
  const [mat, setMat] = useState<Conductor>(initMat);
  const [A, setA] = useState(num(params, "area", 1, 0.1, 10));
  const [Lmm, setL] = useState(num(params, "thickness", 4, 1, 200));
  const [Tin, setTin] = useState(num(params, "inside", 20, -10, 40));
  const [Tout, setTout] = useState(num(params, "outside", 0, -20, 40));
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(!reduce);
  useAnimation(running, (dt) => setPhase((p) => (p + dt) % 1000));
  const k = CONDUCTIVITY[mat].k;
  const dT = Tin - Tout;
  const c = conduction(k, A, Lmm / 1000, dT);
  const H = 300;
  const slabW = 20 + Math.sqrt(Lmm) * 9, slabH = 40 + Math.sqrt(A) * 40;
  const sx0 = 240 - slabW / 2, sy0 = 100 - slabH / 2;
  const tColor = (T: number) => (T >= 10 ? "var(--danger)" : "var(--primary)");
  const logP = Math.log10(Math.max(1e-3, Math.abs(c.P)));
  const rate = Math.max(0, Math.min(14, 2 + logP * 2.2)); // dots in flight
  const dir = dT >= 0 ? 1 : -1;
  const dots = dT === 0 ? [] : Array.from({ length: Math.round(rate) }, (_, i) => {
    const f = ((phase * 0.35 + i / Math.max(1, Math.round(rate))) % 1);
    const x = dir > 0 ? sx0 - 30 + f * (slabW + 60) : sx0 + slabW + 30 - f * (slabW + 60);
    return { x, y: sy0 + 12 + ((i * 37) % Math.max(1, slabH - 24)) };
  });
  const all = (Object.keys(CONDUCTIVITY) as Conductor[]).map((m) => ({ m, P: conduction(CONDUCTIVITY[m].k, A, Lmm / 1000, Math.abs(dT)).P }));
  const bx = scale(-1, 7, 110, W - 70);
  const bLog = (P: number) => Math.max(-1, Math.min(7, Math.log10(Math.max(P, 0.1))));
  const fmtP = (P: number) => (Math.abs(P) >= 1e5 ? `${sci(P, 3)} W` : Math.abs(P) >= 1000 ? `${fmt(P / 1000, 2)} kW` : `${fmt(P, Math.abs(P) < 10 ? 2 : 0)} W`);
  return (
    <SimShell
      subject="physics"
      title="Heat conduction through a slab"
      onReset={() => { setMat("glass"); setA(1); setL(4); setTin(20); setTout(0); setRunning(!reduce); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${CONDUCTIVITY[mat].name} slab (k = ${k} W/(m·K)), ${fmt(A, 1)} m², ${fmt(Lmm, 0)} mm thick, ${fmt(Tin, 0)} °C on one side and ${fmt(Tout, 0)} °C on the other: heat flows at ${fmtP(Math.abs(c.P))}${dT === 0 ? " (no temperature difference)" : dT > 0 ? " from inside to outside" : " from outside to inside"}.`} className="block h-auto w-full select-none">
          <defs>
            <linearGradient id="hc-grad" x1="0" x2="1">
              <stop offset="0" stopColor={tColor(Tin)} stopOpacity={0.55} />
              <stop offset="1" stopColor={tColor(Tout)} stopOpacity={0.55} />
            </linearGradient>
            <ArrowDef id="hc-arrow" color="var(--chem)" />
          </defs>
          <rect x={20} y={10} width={sx0 - 20} height={180} fill={tColor(Tin)} opacity={0.08} />
          <rect x={sx0 + slabW} y={10} width={W - 20 - sx0 - slabW} height={180} fill={tColor(Tout)} opacity={0.08} />
          <text x={30} y={30} fontSize="12" fontWeight="700" fill="var(--ink)">inside {fmt(Tin, 0)} °C</text>
          <text x={W - 30} y={30} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--ink)">outside {fmt(Tout, 0)} °C</text>
          <rect x={sx0} y={sy0} width={slabW} height={slabH} fill="url(#hc-grad)" stroke="var(--muted)" strokeWidth={2} />
          {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={3.5} fill="var(--chem)" />)}
          {dT !== 0 && <line x1={240 - dir * 70} y1={182} x2={240 + dir * 70} y2={182} stroke="var(--chem)" strokeWidth={2.5} markerEnd="url(#hc-arrow)" />}
          <text x={240} y={sy0 - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">L = {fmt(Lmm, 0)} mm, A = {fmt(A, 1)} m²</text>
          <text x={10} y={214} fontSize="11" fill="var(--muted)">Same slab in other materials (log scale):</text>
          {all.map((r, i) => (
            <g key={r.m}>
              <text x={104} y={232 + i * 10} textAnchor="end" fontSize="9" fill={r.m === mat ? "var(--ink)" : "var(--muted)"} fontWeight={r.m === mat ? 700 : 400}>{CONDUCTIVITY[r.m].name}</text>
              <rect x={bx(-1)} y={225 + i * 10} width={Math.max(1, bx(bLog(r.P)) - bx(-1))} height={7} fill={r.m === mat ? "var(--chem)" : "var(--muted)"} opacity={r.m === mat ? 1 : 0.35} />
              <text x={bx(bLog(r.P)) + 4} y={232 + i * 10} fontSize="9" fill="var(--muted)">{fmtP(r.P)}</text>
            </g>
          ))}
        </svg>
      }
      controls={
        <>
          <Segmented label="Material" value={mat} options={(Object.keys(CONDUCTIVITY) as Conductor[]).map((m) => ({ value: m, label: CONDUCTIVITY[m].name }))} onChange={setMat} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Area A" value={A} min={0.1} max={10} step={0.1} unit="m²" onChange={setA} />
            <Slider label="Thickness L" value={Lmm} min={1} max={200} step={1} unit="mm" onChange={setL} />
            <Slider label="Inside" value={Tin} min={-10} max={40} step={1} unit="°C" onChange={setTin} />
            <Slider label="Outside" value={Tout} min={-20} max={40} step={1} unit="°C" onChange={setTout} />
          </div>
          <PlayButton running={running} onToggle={() => setRunning((r) => !r)} />
        </>
      }
      readouts={[
        { label: "Heat flow P = kAΔT/L", value: dT === 0 ? "0 W" : fmtP(Math.abs(c.P)), emphasis: true },
        { label: "Direction", value: dT === 0 ? "none (ΔT = 0)" : dT > 0 ? "inside → outside" : "outside → inside" },
        { label: "Heat in one hour", value: `${fmt((Math.abs(c.P) * 3600) / 1e6, 3)} MJ` },
        { label: "R-value L/k", value: `${fmt(c.rValue, 4)} m²·K/W` },
      ]}
      assumptions={[
        "Steady one-dimensional conduction: P = kAΔT/L, with k in W/(m·K). The temperature falls linearly across the slab.",
        "Conductivities: copper 400, aluminum 237, steel 50, glass 0.8, wood 0.1, fiberglass 0.04, still air 0.025 W/(m·K).",
        "Only conduction through the slab itself: the still-air layers on real surfaces, convection and radiation are ignored, so real windows lose less heat.",
        "Moving dots show the direction of heat flow; their number grows with the log of the rate.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Entropy: a gas spreading out, and heat flowing between reservoirs
// ---------------------------------------------------------------------------

/** Entropy changes (J/K) when heat Q leaves a reservoir at T_from and enters one at T_to. */
export function heatEntropy(Q: number, Tfrom: number, Tto: number) {
  const from = -Q / Tfrom, to = Q / Tto;
  return { from, to, total: from + to };
}

type Gas = { x: Float64Array; y: Float64Array; vx: Float64Array; vy: Float64Array };
const BOX = { x0: 20, x1: 300, y0: 20, y1: 160 };
function makeGas(N: number, seed: number): Gas {
  const r = rng(seed);
  const g: Gas = { x: new Float64Array(N), y: new Float64Array(N), vx: new Float64Array(N), vy: new Float64Array(N) };
  const mid = (BOX.x0 + BOX.x1) / 2;
  for (let i = 0; i < N; i++) {
    g.x[i] = BOX.x0 + 5 + r() * (mid - BOX.x0 - 10);
    g.y[i] = BOX.y0 + 5 + r() * (BOX.y1 - BOX.y0 - 10);
    const a = r() * 2 * Math.PI, s = 50 + r() * 70;
    g.vx[i] = s * Math.cos(a); g.vy[i] = s * Math.sin(a);
  }
  return g;
}

export function EntropySpread({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState<"gas" | "heat">(params?.mode === "heat" ? "heat" : "gas");
  const [N, setN] = useState(Math.round(num(params, "particles", 60, 10, 200)));
  const gas = useRef<Gas>(makeGas(N, 3));
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [t, setT] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const mid = (BOX.x0 + BOX.x1) / 2;
  const step = (dt: number) => {
    const g = gas.current;
    for (let i = 0; i < g.x.length; i++) {
      g.x[i] += g.vx[i] * dt; g.y[i] += g.vy[i] * dt;
      const right = open ? BOX.x1 : mid;
      if (g.x[i] < BOX.x0 + 3) { g.x[i] = BOX.x0 + 3; g.vx[i] = Math.abs(g.vx[i]); }
      if (g.x[i] > right - 3) { g.x[i] = right - 3; g.vx[i] = -Math.abs(g.vx[i]); }
      if (g.y[i] < BOX.y0 + 3) { g.y[i] = BOX.y0 + 3; g.vy[i] = Math.abs(g.vy[i]); }
      if (g.y[i] > BOX.y1 - 3) { g.y[i] = BOX.y1 - 3; g.vy[i] = -Math.abs(g.vy[i]); }
    }
  };
  const countLeft = () => { let n = 0; const g = gas.current; for (let i = 0; i < g.x.length; i++) if (g.x[i] < mid) n++; return n; };
  const sampleRef = useRef(0);
  useAnimation(running, (dt) => {
    step(dt);
    setT((x) => x + dt);
    sampleRef.current += dt;
    if (sampleRef.current >= 0.1) { sampleRef.current = 0; const n = countLeft(); setHistory((h) => (h.length >= 200 ? [...h.slice(1), n] : [...h, n])); }
  });
  const jump = (sec: number) => { for (let i = 0; i < sec * 60; i++) { step(1 / 60); if (i % 6 === 0) { const n = countLeft(); setHistory((h) => (h.length >= 200 ? [...h.slice(1), n] : [...h, n])); } } setT((x) => x + sec); };
  const restart = (n = N) => { gas.current = makeGas(n, 3 + n); setOpen(false); setRunning(false); setT(0); setHistory([]); };
  const nL = countLeft();
  const lnW = lnChoose(N, nL);
  const lnWmax = lnChoose(N, Math.floor(N / 2));
  // Heat mode
  const [Th, setTh] = useState(num(params, "hot", 400, 250, 600));
  const [Tc, setTc] = useState(num(params, "cold", 300, 200, 400));
  const [Q, setQ] = useState(num(params, "heat", 1000, 100, 5000));
  const [reverse, setReverse] = useState(params?.reverse === true);
  const he = reverse ? heatEntropy(Q, Tc, Th) : heatEntropy(Q, Th, Tc);
  const dSh = reverse ? he.to : he.from, dSc = reverse ? he.from : he.to;
  const copMax = Th > Tc ? Tc / (Th - Tc) : Infinity;
  const H = 300;
  const hx = scale(0, 199, 330, W - 12), hy = scale(0, N, 160, 20);
  const hist = history.map((n, i) => `${i ? "L" : "M"}${hx(i).toFixed(1)},${hy(n).toFixed(1)}`).join("");
  const g = gas.current;
  const sMax = Math.max(2, Math.abs(dSh), Math.abs(dSc), Math.abs(he.total)) * 1.1;
  const by = scale(-sMax, sMax, 270, 40);
  return (
    <SimShell
      subject="physics"
      title={mode === "gas" ? "Entropy: a gas spreads out" : "Entropy and the direction of heat flow"}
      onReset={() => { setMode("gas"); setN(60); restart(60); setTh(400); setTc(300); setQ(1000); setReverse(false); }}
      visual={mode === "gas" ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${N} gas particles, ${nL} on the left and ${N - nL} on the right; the partition is ${open ? "removed" : "in place"}. ln W = ${fmt(lnW, 1)}, the maximum is ${fmt(lnWmax, 1)}.`} className="block h-auto w-full select-none">
          <rect x={BOX.x0} y={BOX.y0} width={BOX.x1 - BOX.x0} height={BOX.y1 - BOX.y0} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={2} />
          {open ? <line x1={mid} y1={BOX.y0} x2={mid} y2={BOX.y1} stroke="var(--line)" strokeDasharray="3 4" /> : <rect x={mid - 3} y={BOX.y0} width={6} height={BOX.y1 - BOX.y0} fill="var(--ink)" />}
          {Array.from(g.x, (x, i) => <circle key={i} cx={x} cy={g.y[i]} r={3.2} fill={i % 2 ? "var(--physics)" : "var(--chem)"} />)}
          <text x={(BOX.x0 + mid) / 2} y={BOX.y1 + 18} textAnchor="middle" fontSize="12" fill="var(--ink)">left {nL}</text>
          <text x={(mid + BOX.x1) / 2} y={BOX.y1 + 18} textAnchor="middle" fontSize="12" fill="var(--ink)">right {N - nL}</text>
          <line x1={hx(0)} y1={hy(0)} x2={hx(199)} y2={hy(0)} stroke="var(--muted)" />
          <line x1={hx(0)} y1={hy(0)} x2={hx(0)} y2={hy(N)} stroke="var(--muted)" />
          <line x1={hx(0)} y1={hy(N / 2)} x2={hx(199)} y2={hy(N / 2)} stroke="var(--line)" strokeDasharray="3 3" />
          <text x={hx(0) - 3} y={hy(N) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{N}</text>
          <text x={hx(0) - 3} y={hy(N / 2) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{N / 2}</text>
          <text x={hx(0) - 3} y={hy(0) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">0</text>
          <text x={hx(100)} y={hy(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">number on the left (last 20 s)</text>
          {hist && <path d={hist} fill="none" stroke="var(--physics)" strokeWidth={2} />}
          <text x={20} y={220} fontSize="12" fill="var(--ink)">S/k = ln W = ln C({N}, {nL}) = {fmt(lnW, 2)}</text>
          <rect x={20} y={232} width={W - 40} height={12} rx={6} fill="var(--sunken)" />
          <rect x={20} y={232} width={(W - 40) * (lnWmax > 0 ? lnW / lnWmax : 0)} height={12} rx={6} fill="var(--physics)" />
          <text x={20} y={262} fontSize="11" fill="var(--muted)">entropy, from 0 (all on one side) to the maximum (even split, ln W = {fmt(lnWmax, 1)})</text>
          <text x={20} y={284} fontSize="11" fill="var(--muted)">Chance all {N} are on the left at a random moment: (½)^{N} = {sci(Math.pow(0.5, N), 2)}</text>
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(Q, 0)} J flows from the ${reverse ? "cold" : "hot"} reservoir to the ${reverse ? "hot" : "cold"} one. ΔS hot ${fmt(dSh, 2)} J/K, ΔS cold ${fmt(dSc, 2)} J/K, total ${fmt(he.total, 2)} J/K: ${he.total >= 0 ? "allowed" : "forbidden by the second law"}.`} className="block h-auto w-full select-none">
          <defs><ArrowDef id="en-arrow" color="var(--chem)" /></defs>
          <rect x={20} y={40} width={120} height={80} rx={8} fill="var(--danger)" opacity={0.2} stroke="var(--danger)" />
          <text x={80} y={76} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">hot</text>
          <text x={80} y={96} textAnchor="middle" fontSize="12" fill="var(--ink)">{fmt(Th, 0)} K</text>
          <rect x={20} y={180} width={120} height={80} rx={8} fill="var(--primary)" opacity={0.2} stroke="var(--primary)" />
          <text x={80} y={216} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">cold</text>
          <text x={80} y={236} textAnchor="middle" fontSize="12" fill="var(--ink)">{fmt(Tc, 0)} K</text>
          <line x1={80} y1={reverse ? 176 : 124} x2={80} y2={reverse ? 126 : 174} stroke="var(--chem)" strokeWidth={4} markerEnd="url(#en-arrow)" />
          <text x={92} y={154} fontSize="12" fill="var(--chem)">Q = {fmt(Q, 0)} J</text>
          <line x1={190} y1={by(0)} x2={W - 14} y2={by(0)} stroke="var(--muted)" />
          {[{ l: "ΔS hot", v: dSh, c: "var(--danger)" }, { l: "ΔS cold", v: dSc, c: "var(--primary)" }, { l: "ΔS total", v: he.total, c: he.total >= 0 ? "var(--success)" : "var(--danger)" }].map((b, i) => {
            const x = 210 + i * 88;
            return (
              <g key={b.l}>
                <rect x={x} y={Math.min(by(0), by(b.v))} width={60} height={Math.max(1, Math.abs(by(b.v) - by(0)))} fill={b.c} opacity={0.8} />
                <text x={x + 30} y={b.v >= 0 ? by(b.v) - 6 : by(b.v) + 14} textAnchor="middle" fontSize="11" fill="var(--ink)">{b.v >= 0 ? "+" : ""}{fmt(b.v, 2)}</text>
                <text x={x + 30} y={290} textAnchor="middle" fontSize="11" fill="var(--muted)">{b.l}</text>
              </g>
            );
          })}
          <text x={190} y={24} fontSize="12" fontWeight="700" fill={he.total >= 0 ? "var(--success)" : "var(--danger)"}>{he.total > 1e-9 ? "Total entropy rises: this happens on its own" : he.total < -1e-9 ? "Total entropy would fall: never happens on its own" : "No change: reservoirs at the same temperature"}</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Experiment" value={mode} options={[{ value: "gas", label: "Gas spreading" }, { value: "heat", label: "Heat flow" }]} onChange={(v) => { setMode(v); setRunning(false); }} />
          {mode === "gas" ? (
            <>
              <Slider label="Particles N" value={N} min={10} max={200} step={10} onChange={(v) => { setN(v); restart(v); }} />
              <div className="flex flex-wrap gap-2">
                {!open ? <Button onClick={() => { setOpen(true); setRunning(!reduce); }}>Remove the partition</Button> : <PlayButton running={running} onToggle={() => setRunning((r) => !r)} />}
                <Button variant="secondary" onClick={() => { if (!open) setOpen(true); jump(5); }}>Jump 5 s</Button>
                <Button variant="secondary" onClick={() => restart()}>Start again</Button>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Hot reservoir" value={Th} min={250} max={600} step={5} unit="K" onChange={setTh} />
                <Slider label="Cold reservoir" value={Tc} min={200} max={400} step={5} unit="K" onChange={setTc} />
              </div>
              <Slider label="Heat Q" value={Q} min={100} max={5000} step={50} unit="J" onChange={setQ} />
              <Segmented label="Heat flows" value={reverse ? "up" : "down"} options={[{ value: "down", label: "Hot → cold" }, { value: "up", label: "Cold → hot (by itself)" }]} onChange={(v) => setReverse(v === "up")} />
            </>
          )}
        </>
      }
      readouts={mode === "gas" ? [
        { label: "Left : right", value: `${nL} : ${N - nL}`, emphasis: true },
        { label: "Microstates W", value: sci(Math.exp(lnW), 3) },
        { label: "Entropy S/k = ln W", value: fmt(lnW, 2) },
        { label: "Time since opening", value: `${fmt(t, 1)} s` },
      ] : [
        { label: "ΔS hot", value: `${fmt(dSh, 3)} J/K` },
        { label: "ΔS cold", value: `${fmt(dSc, 3)} J/K` },
        { label: "ΔS total", value: `${fmt(he.total, 3)} J/K`, emphasis: true },
        { label: "Best fridge COP T_c/(T_h − T_c)", value: Number.isFinite(copMax) && copMax > 0 ? fmt(copMax, 2) : "—" },
      ]}
      assumptions={mode === "gas" ? [
        "Particles move in straight lines and bounce off the walls; they do not interact, like an ideal gas.",
        "W = C(N, n) counts the arrangements with n particles on the left; Boltzmann's S = k ln W. Starting with all on the left, W = 1 and S = 0.",
        "The count keeps fluctuating around N/2 but almost never returns to all-left: for N = 100 the chance is about 10⁻³⁰. Real gases have about 10²³ particles.",
      ] : [
        "Reservoirs are large enough that their temperatures do not change: ΔS = Q/T for each (T in kelvin).",
        "Second law: the total entropy of an isolated system never decreases, so heat flows on its own only from hot to cold.",
        "Moving heat from cold to hot needs work (a refrigerator); the best possible coefficient of performance is T_c/(T_h − T_c).",
      ]}
    />
  );
}
