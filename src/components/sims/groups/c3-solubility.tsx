// Group c3: Ksp and molar solubility, the common-ion effect, precipitation, pH and solubility, and ΔG of dissolving.
import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { opt, sci, seeded, Select, sup, W } from "./c3-common";

// ---------------------------------------------------------------------------
// Ksp, molar solubility, common ions and precipitation
// ---------------------------------------------------------------------------

/** Salt MₐXᵦ: Ksp = [M]ᵃ[X]ᵇ. */
export const KSP_SALTS: Record<string, { name: string; cat: string; an: string; a: number; b: number; Ksp: number }> = {
  AgCl: { name: "AgCl", cat: "Ag⁺", an: "Cl⁻", a: 1, b: 1, Ksp: 1.8e-10 },
  BaSO4: { name: "BaSO₄", cat: "Ba²⁺", an: "SO₄²⁻", a: 1, b: 1, Ksp: 1.1e-10 },
  CaF2: { name: "CaF₂", cat: "Ca²⁺", an: "F⁻", a: 1, b: 2, Ksp: 3.9e-11 },
  PbI2: { name: "PbI₂", cat: "Pb²⁺", an: "I⁻", a: 1, b: 2, Ksp: 7.1e-9 },
  MgOH2: { name: "Mg(OH)₂", cat: "Mg²⁺", an: "OH⁻", a: 1, b: 2, Ksp: 5.6e-12 },
  Ag2CrO4: { name: "Ag₂CrO₄", cat: "Ag⁺", an: "CrO₄²⁻", a: 2, b: 1, Ksp: 1.1e-12 },
};

/** Molar solubility s with background cation cM and anion cX: (a s + cM)ᵃ (b s + cX)ᵇ = Ksp. */
export function molarSolubility(Ksp: number, a: number, b: number, cM = 0, cX = 0) {
  const f = (s: number) => a * Math.log(a * s + cM) + b * Math.log(b * s + cX) - Math.log(Ksp);
  let lo = -40, hi = 2; // log10 s
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (f(10 ** mid) > 0) hi = mid; else lo = mid; }
  return 10 ** ((lo + hi) / 2);
}
/** Amount precipitated (mol/L of salt) when ion concentrations M and X are mixed; 0 if Q ≤ Ksp. */
export function precipitate(Ksp: number, a: number, b: number, M: number, X: number) {
  const Q = M ** a * X ** b;
  if (Q <= Ksp) return { Q, p: 0 };
  const pMax = Math.min(M / a, X / b);
  const f = (p: number) => a * Math.log(Math.max(M - a * p, 1e-300)) + b * Math.log(Math.max(X - b * p, 1e-300)) - Math.log(Ksp);
  let lo = 0, hi = pMax;
  for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  return { Q, p: (lo + hi) / 2 };
}

type KspMode = "dissolve" | "mix";
type Common = "none" | "cation" | "anion";

export function KspSolubility({ params }: SimProps) {
  const init = {
    salt: opt(params, "salt", Object.keys(KSP_SALTS), "AgCl"), mode: opt<KspMode>(params, "mode", ["dissolve", "mix"], "dissolve"),
    common: opt<Common>(params, "common", ["none", "cation", "anion"], "none"), logC: num(params, "logCommon", -1, -5, 0),
    logM: num(params, "logM", -4, -8, -1), logX: num(params, "logX", -4, -8, -1),
  };
  const [salt, setSalt] = useState(init.salt);
  const [mode, setMode] = useState<KspMode>(init.mode);
  const [common, setCommon] = useState<Common>(init.common);
  const [logC, setLogC] = useState(init.logC);
  const [logM, setLogM] = useState(init.logM);
  const [logX, setLogX] = useState(init.logX);
  const s = KSP_SALTS[salt];
  const c = 10 ** logC;
  const s0 = molarSolubility(s.Ksp, s.a, s.b);
  const sc = molarSolubility(s.Ksp, s.a, s.b, common === "cation" ? c : 0, common === "anion" ? c : 0);
  const M = 10 ** logM, X = 10 ** logX;
  const pr = precipitate(s.Ksp, s.a, s.b, M, X);
  const H = 270;
  const g = useMemo(() => seeded(salt.length * 7 + 1), [salt]);
  const spots = useMemo(() => Array.from({ length: 60 }, () => [g(), g()]), [g]);
  const bx = 24, by = 40, bw = 180, bh = 190;
  // dissolved-ion picture: dot count tracks s relative to pure water (qualitative)
  const frac = mode === "dissolve" ? Math.min(1, sc / s0) : 0;
  const nDiss = mode === "dissolve" ? Math.round(2 + 18 * frac) : 0;
  const nCommon = mode === "dissolve" && common !== "none" ? Math.min(30, Math.round(6 + 6 * (logC + 5))) : 0;
  const nM = mode === "mix" ? Math.round(Math.max(0, (logM + 8) * 3)) : 0, nX = mode === "mix" ? Math.round(Math.max(0, (logX + 8) * 3)) : 0;
  const solid = mode === "dissolve" ? 12 : pr.p > 0 ? Math.min(14, 3 + Math.round(Math.log10(pr.Q / s.Ksp) * 2)) : 0;
  const dot = (i: number, color: string, r: number) => { const [u, v] = spots[i % 60]; return <circle key={`${color}${i}`} cx={bx + 12 + u * (bw - 24)} cy={by + 30 + v * (bh - 70)} r={r} fill={color} />; };
  // log bar comparison
  const ly = scale(-12, 0, 236, 40);
  const bars = mode === "dissolve"
    ? [{ v: s0, label: "s, pure water", color: "var(--muted)" }, { v: sc, label: common === "none" ? "s now" : "s with common ion", color: "var(--chem)" }]
    : [{ v: pr.Q, label: "Q", color: pr.Q > s.Ksp ? "var(--danger)" : "var(--success)" }, { v: s.Ksp, label: "Ksp", color: "var(--muted)" }];
  const expr = `Ksp = [${s.cat}]${s.a > 1 ? sup(s.a) : ""}[${s.an}]${s.b > 1 ? sup(s.b) : ""}`;
  const sForm = s.a === 1 && s.b === 1 ? "s²" : `${s.a ** s.a * s.b ** s.b}s³`;
  return (
    <SimShell
      subject="chemistry"
      title="Solubility equilibria (Ksp)"
      onReset={() => { setSalt(init.salt); setMode(init.mode); setCommon(init.common); setLogC(init.logC); setLogM(init.logM); setLogX(init.logX); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mode === "dissolve" ? `${s.name}, Ksp ${sci(s.Ksp, 2)}: molar solubility ${sci(sc, 3)} M${common !== "none" ? ` with ${sci(c, 2)} M ${common === "cation" ? s.cat : s.an} already present (pure water ${sci(s0, 3)} M)` : ""}.` : `Mixed ${sci(M, 2)} M ${s.cat} and ${sci(X, 2)} M ${s.an}: Q = ${sci(pr.Q, 2)} ${pr.Q > s.Ksp ? "> Ksp, precipitate forms" : "≤ Ksp, no precipitate"}.`} className="block h-auto w-full select-none">
          <path d={`M${bx},${by} L${bx},${by + bh} L${bx + bw},${by + bh} L${bx + bw},${by}`} fill="none" stroke="var(--muted)" strokeWidth={3} />
          <rect x={bx + 2} y={by + 14} width={bw - 4} height={bh - 16} fill="var(--physics)" opacity={0.1} />
          {Array.from({ length: nDiss }, (_, i) => dot(i * 2, "var(--physics)", 5))}
          {Array.from({ length: nDiss * (s.b / s.a) }, (_, i) => dot(i * 2 + 1, "var(--chem)", 4))}
          {Array.from({ length: nCommon }, (_, i) => dot(i * 3 + 7, common === "cation" ? "var(--physics)" : "var(--chem)", 4))}
          {Array.from({ length: Math.min(30, nM) }, (_, i) => dot(i * 2, "var(--physics)", 5))}
          {Array.from({ length: Math.min(30, nX) }, (_, i) => dot(i * 2 + 1, "var(--chem)", 4))}
          {Array.from({ length: solid }, (_, i) => <rect key={`s${i}`} x={bx + bw / 2 - 40 + (i % 7) * 12} y={by + bh - 12 - Math.floor(i / 7) * 10} width={11} height={9} fill="var(--ink)" opacity={0.75} rx={1} />)}
          <text x={bx + bw / 2} y={by - 12} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--ink)">{expr}</text>
          <g fontSize="11" fill="var(--muted)">
            <circle cx={bx + 6} cy={H - 22} r={5} fill="var(--physics)" /><text x={bx + 14} y={H - 18}>{s.cat}</text>
            <circle cx={bx + 64} cy={H - 22} r={4} fill="var(--chem)" /><text x={bx + 72} y={H - 18}>{s.an}</text>
            <rect x={bx + 116} y={H - 27} width={10} height={9} fill="var(--ink)" opacity={0.75} /><text x={bx + 130} y={H - 18}>solid</text>
          </g>
          {/* log scale bars */}
          <line x1={250} x2={250} y1={ly(0)} y2={ly(-12)} stroke="var(--muted)" />
          {[0, -3, -6, -9, -12].map((k) => <text key={k} x={246} y={ly(k) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">10{sup(k)}</text>)}
          {bars.map((b, i) => {
            const v = Math.max(-12, Math.min(0, Math.log10(b.v)));
            return <g key={b.label}><rect x={268 + i * 100} y={ly(v)} width={52} height={ly(-12) - ly(v)} fill={b.color} opacity={0.85} rx={3} /><text x={294 + i * 100} y={ly(v) - 6} textAnchor="middle" fontSize="11" fill="var(--ink)">{sci(b.v, 2)}</text><text x={294 + i * 100} y={ly(-12) + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">{b.label}</text></g>;
          })}
          <text x={W - 10} y={H - 4} textAnchor="end" fontSize="10" fill="var(--muted)">{mode === "dissolve" ? "mol/L, log scale" : "log scale"}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Salt" value={salt} options={Object.entries(KSP_SALTS).map(([k, v]) => ({ value: k, label: `${v.name} (Ksp ${sci(v.Ksp, 2)})` }))} onChange={setSalt} />
          <Segmented label="Experiment" value={mode} options={[{ value: "dissolve", label: "Dissolve the solid" }, { value: "mix", label: "Mix two solutions" }]} onChange={setMode} />
          {mode === "dissolve" ? (
            <>
              <Segmented label="Ion already in the water" value={common} options={[{ value: "none", label: "None" }, { value: "cation", label: s.cat }, { value: "anion", label: s.an }]} onChange={setCommon} />
              <Slider label="Common-ion concentration" value={logC} min={-5} max={0} step={0.05} disabled={common === "none"} format={(v) => `${sci(10 ** v, 2)} M`} onChange={setLogC} />
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Slider label={`[${s.cat}] after mixing`} value={logM} min={-8} max={-1} step={0.05} format={(v) => `${sci(10 ** v, 2)} M`} onChange={setLogM} />
              <Slider label={`[${s.an}] after mixing`} value={logX} min={-8} max={-1} step={0.05} format={(v) => `${sci(10 ** v, 2)} M`} onChange={setLogX} />
            </div>
          )}
        </>
      }
      readouts={mode === "dissolve" ? [
        { label: "Molar solubility s", value: `${sci(sc, 3)} M`, emphasis: true },
        { label: `Pure water (Ksp = ${sForm})`, value: `${sci(s0, 3)} M` },
        { label: "Lowered by a factor of", value: common === "none" ? "—" : sci(s0 / sc, 3) },
        { label: "Grams per liter", value: `${sci(sc * ({ AgCl: 143.32, BaSO4: 233.39, CaF2: 78.07, PbI2: 461.0, MgOH2: 58.32, Ag2CrO4: 331.73 } as Record<string, number>)[salt], 3)} g/L` },
      ] : [
        { label: "Q = ion product", value: sci(pr.Q, 3), emphasis: true },
        { label: "Compare with Ksp", value: pr.Q > s.Ksp ? "Q > Ksp: precipitate forms" : pr.Q === s.Ksp ? "saturated" : "Q < Ksp: no precipitate" },
        { label: "Precipitate formed", value: pr.p > 0 ? `${sci(pr.p, 3)} mol/L` : "none" },
        { label: "Ksp", value: sci(s.Ksp, 2) },
      ]}
      assumptions={[
        "Ksp values at 25 °C; activities taken equal to concentrations. The solid doesn't appear in the Ksp expression.",
        "s is found exactly from (a·s + c_cation)ᵃ(b·s + c_anion)ᵇ = Ksp, so it stays correct even when the common ion is dilute; the shortcut s ≈ Ksp/cᵇ works when c is large.",
        "Side reactions (hydrolysis, complex ions) are ignored. Dot counts in the beaker are qualitative; the numbers are exact for the model.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// pH and solubility
// ---------------------------------------------------------------------------

type PhSalt = "MgOH2" | "FeOH3" | "CaF2" | "CaCO3" | "AgCl";
export const PH_SALTS: Record<PhSalt, { name: string; Ksp: number; note: string }> = {
  MgOH2: { name: "Mg(OH)₂", Ksp: 5.6e-12, note: "OH⁻ + H⁺ → H₂O" },
  FeOH3: { name: "Fe(OH)₃", Ksp: 2.8e-39, note: "OH⁻ + H⁺ → H₂O" },
  CaF2: { name: "CaF₂", Ksp: 3.9e-11, note: "F⁻ + H⁺ → HF (Ka 6.8 × 10⁻⁴)" },
  CaCO3: { name: "CaCO₃", Ksp: 4.5e-9, note: "CO₃²⁻ + H⁺ → HCO₃⁻ → H₂CO₃" },
  AgCl: { name: "AgCl", Ksp: 1.8e-10, note: "Cl⁻ is not basic: no effect" },
};
const S_CAP = 10; // mol/L, display cap for "dissolves freely"

/** Solubility (M) in a solution buffered at the given pH, capped at 10 M. */
export function solubilityAtPH(salt: PhSalt, pH: number) {
  const H = 10 ** -pH, OH = 1e-14 / H;
  const { Ksp } = PH_SALTS[salt];
  let s: number;
  if (salt === "MgOH2") s = Ksp / OH ** 2;
  else if (salt === "FeOH3") s = Ksp / OH ** 3;
  else if (salt === "CaF2") { const a = 6.8e-4 / (6.8e-4 + H); s = Math.cbrt(Ksp / (4 * a * a)); }
  else if (salt === "CaCO3") { const k1 = 4.3e-7, k2 = 4.8e-11; const a2 = (k1 * k2) / (H * H + k1 * H + k1 * k2); s = Math.sqrt(Ksp / a2); }
  else s = Math.sqrt(Ksp);
  return Math.min(S_CAP, s);
}
/** Solubility in pure water (no buffering, ignoring hydrolysis of the anion). */
export function solubilityPure(salt: PhSalt) {
  const { Ksp } = PH_SALTS[salt];
  if (salt === "MgOH2" || salt === "CaF2") return Math.cbrt(Ksp / 4);
  if (salt === "FeOH3") return (Ksp / 27) ** 0.25;
  return Math.sqrt(Ksp);
}

export function PhSolubility({ params }: SimProps) {
  const init = { salt: opt<PhSalt>(params, "salt", ["MgOH2", "FeOH3", "CaF2", "CaCO3", "AgCl"], "MgOH2"), pH: num(params, "pH", 10, 0, 14) };
  const [salt, setSalt] = useState<PhSalt>(init.salt);
  const [pH, setPH] = useState(init.pH);
  const s = solubilityAtPH(salt, pH);
  const s0 = solubilityPure(salt);
  const H = 260;
  const sx = scale(0, 14, 52, 300), sy = scale(-14, 1, 230, 20);
  const curve = useMemo(() => Array.from({ length: 141 }, (_, i) => { const p = i / 10; return `${i ? "L" : "M"}${sx(p).toFixed(1)},${sy(Math.max(-14, Math.log10(solubilityAtPH(salt, p)))).toFixed(1)}`; }).join(""), [salt]); // eslint-disable-line react-hooks/exhaustive-deps
  const capped = s >= S_CAP;
  // beaker: solid pile shrinks as log s rises
  const pile = Math.max(0, Math.min(20, Math.round((-Math.log10(s) / 12) * 20)));
  const tint = pH < 7 ? "var(--danger)" : pH > 7 ? "var(--math)" : "var(--muted)";
  return (
    <SimShell
      subject="chemistry"
      title="pH and solubility"
      onReset={() => { setSalt(init.salt); setPH(init.pH); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${PH_SALTS[salt].name} at pH ${fmt(pH, 1)}: solubility ${capped ? "above 10 M (dissolves freely)" : `${sci(s, 3)} M`}; in pure water ${sci(s0, 3)} M.`} className="block h-auto w-full select-none">
          <line x1={sx(0)} x2={sx(14)} y1={sy(-14)} y2={sy(-14)} stroke="var(--muted)" />
          <line x1={sx(0)} x2={sx(0)} y1={sy(-14)} y2={sy(1)} stroke="var(--muted)" />
          {[0, -4, -8, -12].map((k) => <text key={k} x={sx(0) - 4} y={sy(k) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">10{sup(k)}</text>)}
          {[0, 7, 14].map((p) => <text key={p} x={sx(p)} y={sy(-14) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">pH {p}</text>)}
          <line x1={sx(0)} x2={sx(14)} y1={sy(Math.log10(s0))} y2={sy(Math.log10(s0))} stroke="var(--muted)" strokeDasharray="4 4" />
          <text x={sx(14)} y={sy(Math.log10(s0)) - 4} textAnchor="end" fontSize="10" fill="var(--muted)">pure water</text>
          <path d={curve} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <circle cx={sx(pH)} cy={sy(Math.max(-14, Math.log10(s)))} r={6} fill="var(--physics)" stroke="var(--surface)" strokeWidth={2} />
          <text x={(sx(0) + sx(14)) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">molar solubility (log scale) against pH</text>
          {/* beaker */}
          <path d="M340,60 L340,220 L460,220 L460,60" fill="none" stroke="var(--muted)" strokeWidth={3} />
          <rect x={342} y={80} width={116} height={138} fill={tint} opacity={0.12} />
          {Array.from({ length: pile }, (_, i) => <rect key={i} x={360 + (i % 7) * 12} y={206 - Math.floor(i / 7) * 10} width={11} height={9} rx={1} fill="var(--ink)" opacity={0.75} />)}
          <text x={400} y={50} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--ink)">{PH_SALTS[salt].name}</text>
          <text x={400} y={240} textAnchor="middle" fontSize="11" fill="var(--muted)">{pile === 0 ? "all dissolved" : "undissolved solid"}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Salt" value={salt} options={Object.entries(PH_SALTS).map(([k, v]) => ({ value: k as PhSalt, label: `${v.name} (Ksp ${sci(v.Ksp, 2)})` }))} onChange={setSalt} />
          <Slider label="pH (buffered)" value={pH} min={0} max={14} step={0.1} onChange={setPH} />
        </>
      }
      readouts={[
        { label: "Molar solubility", value: capped ? "> 10 M (dissolves freely)" : `${sci(s, 3)} M`, emphasis: true },
        { label: "Compared with pure water", value: capped ? "far more soluble" : `${sci(s / s0, 3)}×` },
        { label: "[OH⁻] / [H⁺]", value: `${sci(10 ** (pH - 14), 2)} / ${sci(10 ** -pH, 2)} M` },
        { label: "Why", value: PH_SALTS[salt].note },
      ]}
      assumptions={[
        "The pH is fixed by a buffer. Hydroxides: s = Ksp/[OH⁻]ⁿ. CaF₂ and CaCO₃: only the fraction of F⁻ or CO₃²⁻ left unprotonated counts in Ksp (HF Ka 6.8 × 10⁻⁴; H₂CO₃ Ka₁ 4.3 × 10⁻⁷, Ka₂ 4.8 × 10⁻¹¹).",
        "Solubilities above 10 M are shown as 'dissolves freely' (real limits are set by other factors). The pure-water line ignores hydrolysis and CO₂ escaping.",
        "Salts of strong-acid anions such as Cl⁻ are unaffected by pH.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Free energy of dissolution
// ---------------------------------------------------------------------------

/** ΔH_soln (kJ/mol), ΔS_soln (J/(mol·K)), lattice energy U (kJ/mol, 0 for a gas). Hydration = ΔH_soln − U. */
export const DISSOLVE: Record<string, { name: string; dH: number; dS: number; U: number }> = {
  NH4NO3: { name: "NH₄NO₃ (cold pack)", dH: 25.7, dS: 108.7, U: 676 },
  NaCl: { name: "NaCl", dH: 3.9, dS: 43.4, U: 787 },
  KNO3: { name: "KNO₃", dH: 34.9, dS: 116.1, U: 685 },
  CaCl2: { name: "CaCl₂ (hot pack)", dH: -81.3, dS: -44.7, U: 2255 },
  O2: { name: "O₂ gas", dH: -12.0, dS: -95, U: 0 },
};
export const dissolveG = (dH: number, dS: number, T: number) => dH - (T * dS) / 1000;

export function DissolvingEnergy({ params }: SimProps) {
  const init = { sub: opt(params, "substance", Object.keys(DISSOLVE), "NH4NO3"), T: num(params, "T", 298, 250, 400) };
  const [sub, setSub] = useState(init.sub);
  const [T, setT] = useState(init.T);
  const d = DISSOLVE[sub];
  const hyd = d.dH - d.U;
  const TdS = (T * d.dS) / 1000;
  const dG = dissolveG(d.dH, d.dS, T);
  const cross = d.dS !== 0 ? (d.dH * 1000) / d.dS : NaN;
  const H = 280;
  // left: enthalpy ladder
  const top = Math.max(d.U, 50);
  const ey = scale(Math.min(hyd, d.dH, 0) - 20, top + 20, 240, 40);
  // right: ΔG = ΔH − TΔS
  const gLim = Math.max(40, Math.abs(d.dH), Math.abs(TdS), Math.abs(dG)) * 1.15;
  const gy = scale(-gLim, gLim, 240, 40);
  const col = (x: number, v0: number, v1: number, color: string, label: string, sy: (v: number) => number) => (
    <g>
      <rect x={x} y={Math.min(sy(v0), sy(v1))} width={34} height={Math.max(2, Math.abs(sy(v1) - sy(v0)))} fill={color} opacity={0.8} rx={2} />
      <text x={x + 17} y={Math.min(sy(v0), sy(v1)) - 4} textAnchor="middle" fontSize="11" fill="var(--ink)">{label}</text>
    </g>
  );
  return (
    <SimShell
      subject="chemistry"
      title="Free energy of dissolving"
      onReset={() => { setSub(init.sub); setT(init.T); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${d.name}: ΔH_soln ${fmt(d.dH, 1)} kJ/mol, ΔS_soln ${fmt(d.dS, 1)} J/(mol·K). At ${T} K, ΔG = ${fmt(dG, 1)} kJ/mol: dissolving is ${dG < 0 ? "favorable" : "not favorable"}.`} className="block h-auto w-full select-none">
          <text x={120} y={20} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--ink)">enthalpy steps (kJ/mol)</text>
          <line x1={20} x2={230} y1={ey(0)} y2={ey(0)} stroke="var(--line)" strokeDasharray="3 4" />
          {d.U > 0 ? col(30, 0, d.U, "var(--danger)", `+${d.U}`, ey) : <text x={47} y={ey(0) - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">0</text>}
          {col(100, d.U, d.U + hyd, "var(--success)", `${fmt(hyd, 0)}`, ey)}
          {col(170, 0, d.dH, d.dH > 0 ? "var(--danger)" : "var(--success)", `${d.dH > 0 ? "+" : ""}${fmt(d.dH, 1)}`, ey)}
          <g fontSize="10" fill="var(--muted)" textAnchor="middle">
            <text x={47} y={256}>1. break</text><text x={47} y={268}>lattice</text>
            <text x={117} y={256}>2+3. separate</text><text x={117} y={268}>water, hydrate</text>
            <text x={187} y={256}>= ΔH</text><text x={187} y={268}>soln</text>
          </g>
          <line x1={250} x2={250} y1={30} y2={H - 10} stroke="var(--line)" />
          <text x={365} y={20} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--ink)">ΔG = ΔH − TΔS at {T} K</text>
          <line x1={262} x2={W - 8} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          {col(275, 0, d.dH, d.dH > 0 ? "var(--danger)" : "var(--success)", "ΔH", gy)}
          {col(345, 0, -TdS, -TdS > 0 ? "var(--danger)" : "var(--success)", "−TΔS", gy)}
          {col(415, 0, dG, dG > 0 ? "var(--danger)" : "var(--success)", "ΔG", gy)}
          <text x={292} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">{fmt(d.dH, 1)}</text>
          <text x={362} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">{fmt(-TdS, 1)}</text>
          <text x={432} y={H - 12} textAnchor="middle" fontSize="11" fontWeight={700} fill="var(--ink)">{fmt(dG, 1)}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Solute" value={sub} options={Object.entries(DISSOLVE).map(([k, v]) => ({ value: k, label: v.name }))} onChange={setSub} />
          <Slider label="Temperature" value={T} min={250} max={400} step={1} unit="K" onChange={setT} />
        </>
      }
      readouts={[
        { label: "ΔG of dissolving", value: `${fmt(dG, 1)} kJ/mol`, emphasis: true },
        { label: "Verdict", value: dG < 0 ? (d.dH > 0 ? "favorable: entropy wins" : "favorable") : "not favorable" },
        { label: "Solution gets", value: d.dH > 0 ? "colder (endothermic)" : "warmer (exothermic)" },
        { label: "ΔS soln / crossover T", value: `${fmt(d.dS, 1)} J/(mol·K) / ${Number.isFinite(cross) && cross > 0 ? `${fmt(cross, 0)} K` : "none"}` },
      ]}
      assumptions={[
        "Standard ΔH and ΔS of solution at 25 °C, treated as constant with temperature.",
        "Step 1 is the lattice energy (0 for a gas, whose molecules are already apart). Steps 2 and 3 can't be measured separately, so they are shown together as the hydration enthalpy, ΔH_soln − lattice energy.",
        "Favorable (ΔG < 0) refers to standard conditions; it says how far dissolving goes, not how fast.",
      ]}
    />
  );
}
