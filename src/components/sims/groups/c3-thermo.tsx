// Group c3: absolute entropy (third law, ΔS° from tabulated S°) and coupled reactions.
import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { opt, Select, W } from "./c3-common";

// ---------------------------------------------------------------------------
// Absolute entropy
// ---------------------------------------------------------------------------

/**
 * Model molar entropy of H₂O from 0 K (third law: S = 0 for a perfect crystal): ice Cp ≈ 0.14·T J/(mol·K),
 * ΔS_fus = 6010/273.15, liquid Cp 75.3, ΔS_vap = 40 660/373.15, steam Cp 33.6 (all at 1 atm).
 */
export function waterEntropy(T: number) {
  const Tm = 273.15, Tb = 373.15;
  const sIce = (t: number) => 0.14 * t;
  if (T < Tm) return { S: sIce(T), phase: "solid" };
  const sMelt = sIce(Tm) + 6010 / Tm;
  if (T < Tb) return { S: sMelt + 75.3 * Math.log(T / Tm), phase: "liquid" };
  const sBoil = sMelt + 75.3 * Math.log(Tb / Tm) + 40660 / Tb;
  return { S: sBoil + 33.6 * Math.log(T / Tb), phase: "gas" };
}

type Sp = [string, number, number, "s" | "l" | "g"]; // name, coefficient, S°, phase
export const S_RXNS: Record<string, { name: string; react: Sp[]; prod: Sp[] }> = {
  nh3: { name: "N₂ + 3H₂ → 2NH₃", react: [["N₂", 1, 191.6, "g"], ["H₂", 3, 130.7, "g"]], prod: [["NH₃", 2, 192.5, "g"]] },
  caco3: { name: "CaCO₃ → CaO + CO₂", react: [["CaCO₃", 1, 92.9, "s"]], prod: [["CaO", 1, 38.1, "s"], ["CO₂", 1, 213.8, "g"]] },
  water: { name: "2H₂ + O₂ → 2H₂O(l)", react: [["H₂", 2, 130.7, "g"], ["O₂", 1, 205.2, "g"]], prod: [["H₂O(l)", 2, 69.9, "l"]] },
  vap: { name: "H₂O(l) → H₂O(g)", react: [["H₂O(l)", 1, 69.9, "l"]], prod: [["H₂O(g)", 1, 188.8, "g"]] },
  no2: { name: "2NO₂ → N₂O₄", react: [["NO₂", 2, 240.1, "g"]], prod: [["N₂O₄", 1, 304.4, "g"]] },
  propane: { name: "C₃H₈ + 5O₂ → 3CO₂ + 4H₂O(g)", react: [["C₃H₈", 1, 270.3, "g"], ["O₂", 5, 205.2, "g"]], prod: [["CO₂", 3, 213.8, "g"], ["H₂O(g)", 4, 188.8, "g"]] },
};
export function reactionEntropy(key: string) {
  const r = S_RXNS[key];
  const sum = (s: Sp[]) => s.reduce((a, [, n, S]) => a + n * S, 0);
  const gas = (s: Sp[]) => s.reduce((a, [, n, , ph]) => a + (ph === "g" ? n : 0), 0);
  return { products: sum(r.prod), reactants: sum(r.react), dS: sum(r.prod) - sum(r.react), dnGas: gas(r.prod) - gas(r.react) };
}

type EMode = "third" | "reaction";
const SP_COLORS = ["var(--physics)", "var(--math)", "var(--chem)", "var(--warning)"];

export function EntropySum({ params }: SimProps) {
  const init = { mode: opt<EMode>(params, "mode", ["third", "reaction"], "reaction"), T: num(params, "T", 298, 0, 500), rxn: opt(params, "reaction", Object.keys(S_RXNS), "nh3") };
  const [mode, setMode] = useState<EMode>(init.mode);
  const [T, setT] = useState(init.T);
  const [rxn, setRxn] = useState(init.rxn);
  const H = 270;
  const w = waterEntropy(T);
  const r = S_RXNS[rxn];
  const e = reactionEntropy(rxn);
  const sx = scale(0, 500, 50, W - 16), sy = scale(0, 220, 230, 20);
  const sPath = useMemo(() => {
    let d = "";
    for (let i = 0; i <= 500; i += 2) d += `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(waterEntropy(i).S).toFixed(1)}`;
    return d;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const maxSum = Math.max(e.products, e.reactants);
  const by = scale(0, maxSum * 1.15, 220, 40);
  const stack = (sp: Sp[], x: number) => {
    let acc = 0;
    return sp.map(([name, n, S], i) => {
      const y0 = acc; acc += n * S;
      return <g key={name}><rect x={x} y={by(acc)} width={90} height={by(y0) - by(acc)} fill={SP_COLORS[i % 4]} opacity={0.8} stroke="var(--surface)" />
        {by(y0) - by(acc) > 16 && <text x={x + 45} y={(by(acc) + by(y0)) / 2 + 4} textAnchor="middle" fontSize="11" fill="#fff">{n > 1 ? `${n}×` : ""}{name} {fmt(n * S, 1)}</text>}</g>;
    });
  };
  const predicted = e.dnGas > 0 ? "positive (more gas)" : e.dnGas < 0 ? "negative (less gas)" : "small; same moles of gas";
  return (
    <SimShell
      subject="chemistry"
      title="Absolute entropy and ΔS°"
      onReset={() => { setMode(init.mode); setT(init.T); setRxn(init.rxn); }}
      visual={mode === "third" ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Model molar entropy of water at ${fmt(T, 0)} K: ${fmt(w.S, 1)} J/(mol·K), ${w.phase}. S = 0 at 0 K and jumps at melting and boiling.`} className="block h-auto w-full select-none">
          <line x1={sx(0)} x2={sx(500)} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
          <line x1={sx(0)} x2={sx(0)} y1={sy(0)} y2={sy(220)} stroke="var(--muted)" />
          {[0, 100, 200].map((s) => <text key={s} x={sx(0) - 4} y={sy(s) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{s}</text>)}
          {[0, 100, 200, 300, 400, 500].map((t) => <text key={t} x={sx(t)} y={sy(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{t}</text>)}
          <text x={sx(500)} y={H - 6} textAnchor="end" fontSize="11" fill="var(--muted)">temperature (K); S in J/(mol·K)</text>
          <path d={sPath} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <text x={sx(273) + 4} y={sy(50)} fontSize="11" fill="var(--math)">melting: +22.0</text>
          <text x={sx(373) + 4} y={sy(140)} fontSize="11" fill="var(--math)">boiling: +109.0</text>
          <text x={sx(4)} y={sy(0) - 8} fontSize="11" fill="var(--ink)">S = 0 at 0 K (perfect crystal)</text>
          <circle cx={sx(T)} cy={sy(w.S)} r={6} fill="var(--physics)" stroke="var(--surface)" strokeWidth={2} />
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${r.name}: products ${fmt(e.products, 1)}, reactants ${fmt(e.reactants, 1)} J/K, ΔS° = ${fmt(e.dS, 1)} J/K. Predicted from gas moles: ${predicted}.`} className="block h-auto w-full select-none">
          <text x={W / 2} y={22} textAnchor="middle" fontSize="15" fontWeight={700} fill="var(--ink)">{r.name}</text>
          <line x1={40} x2={W - 20} y1={by(0)} y2={by(0)} stroke="var(--muted)" />
          {stack(r.react, 70)}
          {stack(r.prod, 300)}
          <text x={115} y={by(e.reactants) - 6} textAnchor="middle" fontSize="12" fill="var(--ink)">Σ nS° = {fmt(e.reactants, 1)}</text>
          <text x={345} y={by(e.products) - 6} textAnchor="middle" fontSize="12" fill="var(--ink)">Σ nS° = {fmt(e.products, 1)}</text>
          <text x={115} y={by(0) + 16} textAnchor="middle" fontSize="12" fill="var(--muted)">reactants</text>
          <text x={345} y={by(0) + 16} textAnchor="middle" fontSize="12" fill="var(--muted)">products</text>
          <line x1={230} x2={230} y1={by(e.reactants)} y2={by(e.products)} stroke={e.dS >= 0 ? "var(--success)" : "var(--danger)"} strokeWidth={3} markerEnd="url(#c3s)" />
          <defs><marker id="c3s" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
          <text x={230} y={H - 12} textAnchor="middle" fontSize="13" fontWeight={700} fill={e.dS >= 0 ? "var(--success)" : "var(--danger)"}>ΔS° = {e.dS > 0 ? "+" : ""}{fmt(e.dS, 1)} J/K</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="View" value={mode} options={[{ value: "reaction", label: "Reaction ΔS°" }, { value: "third", label: "S from 0 K (water)" }]} onChange={setMode} />
          {mode === "third"
            ? <Slider label="Temperature" value={T} min={0} max={500} step={1} unit="K" onChange={setT} />
            : <Select label="Reaction" value={rxn} options={Object.entries(S_RXNS).map(([k, v]) => ({ value: k, label: v.name }))} onChange={setRxn} />}
        </>
      }
      readouts={mode === "third" ? [
        { label: "Molar entropy S", value: `${fmt(w.S, 1)} J/(mol·K)`, emphasis: true },
        { label: "Phase", value: w.phase },
        { label: "At 0 K", value: "0 (third law)" },
        { label: "Tabulated S° at 298 K", value: "69.9 J/(mol·K)" },
      ] : [
        { label: "ΔS° = ΣnS°(prod) − ΣnS°(react)", value: `${e.dS > 0 ? "+" : ""}${fmt(e.dS, 1)} J/K`, emphasis: true },
        { label: "Δn(gas)", value: `${e.dnGas > 0 ? "+" : ""}${e.dnGas}` },
        { label: "Prediction from gas moles", value: predicted },
        { label: "Species S° (J/(mol·K))", value: [...r.react, ...r.prod].map(([n, , S]) => `${n} ${S}`).join(", ") },
      ]}
      assumptions={[
        "Standard molar entropies S° at 298 K and 1 bar from standard tables; elements do not have S° = 0.",
        "ΔS° multiplies each S° by its coefficient. ΔS° is in J/K; convert to kJ/K before combining it with ΔH° in ΔG°.",
        "The water curve is a simplified model (ice heat capacity taken proportional to T) that ignores ice's small residual entropy, so it lands near, not exactly on, the tabulated 69.9 J/(mol·K).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Coupled reactions
// ---------------------------------------------------------------------------

export const F_CONST = 96485;
interface Couple { name: string; up: string; dGup: number; driver: string; dGdriver: number; link: string; kind: "chem" | "electric" | "light"; n?: number; photon?: number }
export const COUPLES: Record<string, Couple> = {
  copper: { name: "Smelting copper", up: "Cu₂S → 2Cu + S", dGup: 86.2, driver: "S + O₂ → SO₂", dGdriver: -300.1, link: "shared intermediate: S", kind: "chem" },
  glutamine: { name: "Glutamine synthesis (cells)", up: "Glu + NH₃ → Gln", dGup: 14.2, driver: "ATP → ADP + Pᵢ", dGdriver: -30.5, link: "phosphorylated intermediate", kind: "chem" },
  glucose: { name: "Glucose phosphorylation", up: "glucose + Pᵢ → glucose-6-P", dGup: 13.8, driver: "ATP → ADP + Pᵢ", dGdriver: -30.5, link: "enzyme couples the two (shared Pᵢ)", kind: "chem" },
  electrolysis: { name: "Electrolysis of water", up: "2H₂O(l) → 2H₂ + O₂", dGup: 474.4, driver: "electrical work (n = 4 e⁻)", dGdriver: 0, link: "electrons pushed by the power supply", kind: "electric", n: 4 },
  photo: { name: "Photosynthesis", up: "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", dGup: 2880, driver: "absorbed 680 nm light", dGdriver: 0, link: "chlorophyll captures photons", kind: "light", photon: 176 },
};

/** Free energy supplied by the driver (kJ, negative = drives): n runs, volts or moles of photons. */
export function driverG(c: Couple, amount: number) {
  if (c.kind === "chem") return c.dGdriver * amount;
  if (c.kind === "electric") return (-(c.n ?? 1) * F_CONST * amount) / 1000;
  return -(c.photon ?? 0) * amount;
}

export function CoupledReactions({ params }: SimProps) {
  const init = { c: opt(params, "process", Object.keys(COUPLES), "copper"), amount: num(params, "amount", 1, 0, 80) };
  const [key, setKey] = useState(init.c);
  const c = COUPLES[key];
  const range = c.kind === "chem" ? { min: 0, max: 3, step: 1, def: 1, unit: "×", label: "Times the driving reaction runs" } : c.kind === "electric" ? { min: 0, max: 2.5, step: 0.01, def: 1.5, unit: "V", label: "Applied voltage" } : { min: 0, max: 80, step: 1, def: 48, unit: "mol", label: "Photons absorbed" };
  const [amount, setAmount] = useState(Math.min(range.max, init.amount));
  const amt = Math.min(range.max, Math.max(range.min, amount));
  const dGd = driverG(c, amt);
  const total = c.dGup + dGd;
  const go = total < 0;
  const H = 260;
  const lim = Math.max(c.dGup, Math.abs(dGd), Math.abs(total), 20) * 1.15;
  const gy = scale(-lim, lim, 230, 30);
  const bar = (x: number, v0: number, v1: number, color: string, label: string, val: number) => (
    <g>
      <rect x={x} y={Math.min(gy(v0), gy(v1))} width={70} height={Math.max(2, Math.abs(gy(v1) - gy(v0)))} rx={3} fill={color} opacity={0.85} />
      <text x={x + 35} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{label}</text>
      <text x={x + 35} y={(v1 >= v0 ? gy(v1) : gy(v1)) + (v1 >= v0 ? -6 : 14)} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--ink)">{val > 0 ? "+" : ""}{fmt(val, 1)}</text>
    </g>
  );
  const emin = c.kind === "electric" ? (c.dGup * 1000) / ((c.n ?? 1) * F_CONST) : NaN;
  return (
    <SimShell
      subject="chemistry"
      title="Coupled reactions"
      onReset={() => { setKey(init.c); setAmount(init.amount); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.up}: ΔG° = +${c.dGup} kJ. Driver supplies ${fmt(dGd, 1)} kJ. Overall ΔG° = ${fmt(total, 1)} kJ: ${go ? "the coupled process is favorable" : "still unfavorable"}.`} className="block h-auto w-full select-none">
          <text x={20} y={20} fontSize="13" fill="var(--ink)">{c.up}</text>
          <text x={20} y={38} fontSize="13" fill="var(--ink)">{c.driver}</text>
          <text x={W - 20} y={38} textAnchor="end" fontSize="11" fill="var(--muted)">{c.link}</text>
          <line x1={20} x2={W - 20} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <text x={W - 20} y={gy(0) - 4} textAnchor="end" fontSize="10" fill="var(--muted)">ΔG° = 0</text>
          {bar(40, 0, c.dGup, "var(--danger)", "uphill step", c.dGup)}
          {bar(150, c.dGup, c.dGup + dGd, "var(--success)", "driver", dGd)}
          {bar(300, 0, total, go ? "var(--success)" : "var(--danger)", "overall", total)}
          <line x1={110} x2={150} y1={gy(c.dGup)} y2={gy(c.dGup)} stroke="var(--line)" strokeDasharray="3 3" />
          <line x1={220} x2={300} y1={gy(total)} y2={gy(total)} stroke="var(--line)" strokeDasharray="3 3" />
          <text x={410} y={gy(total) + 4} fontSize="13" fontWeight={700} fill={go ? "var(--success)" : "var(--danger)"}>{go ? "runs" : "won't run"}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Process" value={key} options={Object.entries(COUPLES).map(([k, v]) => ({ value: k, label: v.name }))} onChange={(k) => { setKey(k); const cc = COUPLES[k]; setAmount(cc.kind === "chem" ? 1 : cc.kind === "electric" ? 1.5 : 48); }} />
          <Slider label={range.label} value={amt} min={range.min} max={range.max} step={range.step} unit={range.unit} onChange={setAmount} />
        </>
      }
      readouts={[
        { label: "Overall ΔG°", value: `${fmt(total, 1)} kJ`, emphasis: true },
        { label: "Uphill step ΔG°", value: `+${fmt(c.dGup, 1)} kJ` },
        { label: c.kind === "electric" ? "Electrical work −nFE" : c.kind === "light" ? "Light energy supplied" : "Driver ΔG°", value: `${fmt(dGd, 1)} kJ` },
        { label: c.kind === "electric" ? "Minimum voltage" : "Verdict", value: c.kind === "electric" ? `${fmt(emin, 2)} V` : go ? "favorable overall" : "not favorable" },
      ]}
      assumptions={[
        "Free energies of coupled steps add, like enthalpies in Hess's law. Coupling needs a real link: a shared intermediate, an enzyme, an electric circuit or absorbed light.",
        "Standard ΔG° values at 25 °C (biochemical ones at pH 7). Electrical work is −nFE with F = 96 485 C/mol; 680 nm photons carry 176 kJ/mol.",
        "The light case treats all absorbed photon energy as available free energy, an upper limit; real photosynthesis is much less efficient.",
      ]}
    />
  );
}
