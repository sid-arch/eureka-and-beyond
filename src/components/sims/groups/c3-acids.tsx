// Group c3: acid strength from molecular structure, and the pH–pKa ratio rule / Henderson–Hasselbalch buffer design.
import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { opt, sci, Select, W } from "./c3-common";

// ---------------------------------------------------------------------------
// Acid strength and structure
// ---------------------------------------------------------------------------

interface AcidM { f: string; pKa: number; prop: string }
export const ACID_FAMILIES: Record<string, { name: string; factor: string; propLabel: string; members: AcidM[] }> = {
  hx: { name: "Hydrogen halides (down a group)", factor: "H–X bond gets longer and weaker", propLabel: "H–X bond energy", members: [
    { f: "HF", pKa: 3.17, prop: "567 kJ/mol" }, { f: "HCl", pKa: -6.3, prop: "431 kJ/mol" }, { f: "HBr", pKa: -8.7, prop: "366 kJ/mol" }, { f: "HI", pKa: -9.3, prop: "298 kJ/mol" }] },
  period: { name: "Across period 2", factor: "electronegativity of the atom holding H", propLabel: "Electronegativity", members: [
    { f: "CH₄", pKa: 50, prop: "C 2.55" }, { f: "NH₃", pKa: 38, prop: "N 3.04" }, { f: "H₂O", pKa: 15.7, prop: "O 3.44" }, { f: "HF", pKa: 3.17, prop: "F 3.98" }] },
  hox: { name: "Hypohalous acids H–O–X", factor: "electronegativity of X pulls density from O–H", propLabel: "Electronegativity of X", members: [
    { f: "HOI", pKa: 10.6, prop: "I 2.66" }, { f: "HOBr", pKa: 8.6, prop: "Br 2.96" }, { f: "HOCl", pKa: 7.5, prop: "Cl 3.16" }] },
  oxo: { name: "Chlorine oxyacids", factor: "more O atoms spread the conjugate base's charge", propLabel: "O atoms sharing the − charge", members: [
    { f: "HClO", pKa: 7.5, prop: "1" }, { f: "HClO₂", pKa: 2.0, prop: "2" }, { f: "HClO₃", pKa: -1, prop: "3" }, { f: "HClO₄", pKa: -8, prop: "4" }] },
  acetic: { name: "Chloroacetic acids", factor: "inductive pull of Cl atoms stabilizes COO⁻", propLabel: "Cl atoms on the carbon", members: [
    { f: "CH₃COOH", pKa: 4.74, prop: "0" }, { f: "ClCH₂COOH", pKa: 2.85, prop: "1" }, { f: "Cl₂CHCOOH", pKa: 1.29, prop: "2" }, { f: "Cl₃CCOOH", pKa: 0.65, prop: "3" }] },
};

/** Fraction ionized for a weak acid HA at concentration C (exact quadratic, water ignored). */
export function fractionIonized(pKa: number, C: number) {
  const Ka = 10 ** -pKa;
  const x = (2 * Ka * C) / (Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)); // stable form of the quadratic root
  return x / C;
}

export function AcidStrength({ params }: SimProps) {
  const init = { fam: opt(params, "family", Object.keys(ACID_FAMILIES), "hx"), i: Math.round(num(params, "member", 0, 0, 3)) };
  const [fam, setFam] = useState(init.fam);
  const [idx, setIdx] = useState(init.i);
  const F = ACID_FAMILIES[fam];
  const i = Math.min(idx, F.members.length - 1);
  const m = F.members[i];
  const C = 0.1;
  const frac = fractionIonized(m.pKa, C);
  const H = 270;
  const px = scale(-10, 16, 110, W - 20);
  const pctText = frac > 0.999 ? "> 99.9%" : frac < 1e-4 ? `${sci(frac * 100, 2)}%` : `${fmt(frac * 100, 2)}%`;
  const nIon = Math.round(frac * 20);
  return (
    <SimShell
      subject="chemistry"
      title="Acid strength and molecular structure"
      onReset={() => { setFam(init.fam); setIdx(init.i); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${F.name}: ${F.members.map((x) => `${x.f} pKa ${x.pKa}`).join(", ")}. Selected ${m.f}: ${pctText} ionized at 0.10 M. Trend: ${F.factor}.`} className="block h-auto w-full select-none">
          <text x={20} y={20} fontSize="12" fill="var(--muted)">pKa (smaller = stronger acid)</text>
          <line x1={px(-10)} x2={px(16)} y1={30} y2={30} stroke="var(--muted)" />
          {[-10, -5, 0, 5, 10, 15].map((k) => <text key={k} x={px(k)} y={44} textAnchor="middle" fontSize="10" fill="var(--muted)">{k}</text>)}
          {F.members.map((x, j) => {
            const y = 60 + j * 28, v = Math.min(16, x.pKa);
            const sel = j === i;
            return (
              <g key={x.f} onClick={() => setIdx(j)} className="cursor-pointer">
                <text x={100} y={y + 13} textAnchor="end" fontSize="13" fontWeight={sel ? 700 : 400} fill="var(--ink)">{x.f}</text>
                <rect x={Math.min(px(0), px(v))} y={y} width={Math.abs(px(v) - px(0))} height={18} rx={3} fill={sel ? "var(--chem)" : "var(--chem)"} opacity={sel ? 0.95 : 0.4} />
                <text x={px(v) + (v >= 0 ? 4 : -4)} y={y + 13} textAnchor={v >= 0 ? "start" : "end"} fontSize="11" fill="var(--ink)">{x.pKa > 16 ? `≈ ${x.pKa} →` : x.pKa}</text>
              </g>
            );
          })}
          <line x1={px(0)} x2={px(0)} y1={52} y2={60 + F.members.length * 28} stroke="var(--line)" />
          <text x={20} y={60 + F.members.length * 28 + 14} fontSize="11" fill="var(--math)">stronger acid ↑ as {F.factor}</text>
          {/* 20 molecules at 0.10 M */}
          <text x={20} y={H - 54} fontSize="11" fill="var(--muted)">20 molecules of {m.f} in water (0.10 M):</text>
          {Array.from({ length: 20 }, (_, k) => {
            const x = 30 + k * 22, y = H - 28, ion = k < nIon;
            return ion
              ? <g key={k}><circle cx={x - 4} cy={y} r={7} fill="var(--chem)" /><text x={x - 4} y={y + 4} textAnchor="middle" fontSize="10" fill="#fff">−</text><circle cx={x + 6} cy={y - 10} r={3.5} fill="var(--physics)" /></g>
              : <g key={k}><circle cx={x - 2} cy={y} r={7} fill="var(--muted)" opacity={0.7} /><circle cx={x + 6} cy={y} r={3.5} fill="var(--physics)" /></g>;
          })}
          <text x={W - 20} y={H - 6} textAnchor="end" fontSize="10" fill="var(--muted)">grey + teal: HA · orange: A⁻ with H⁺ released</text>
        </svg>
      }
      controls={
        <>
          <Select label="Family" value={fam} options={Object.entries(ACID_FAMILIES).map(([k, v]) => ({ value: k, label: v.name }))} onChange={(v) => { setFam(v); setIdx(0); }} />
          <Segmented label="Acid" value={String(i)} options={F.members.map((x, j) => ({ value: String(j), label: x.f }))} onChange={(v) => setIdx(Number(v))} />
        </>
      }
      readouts={[
        { label: "pKa", value: m.pKa > 16 ? `≈ ${m.pKa}` : fmt(m.pKa, 2), emphasis: true },
        { label: "Ka", value: sci(10 ** -m.pKa, 2) },
        { label: "Ionized at 0.10 M", value: pctText },
        { label: F.propLabel, value: m.prop },
      ]}
      assumptions={[
        "Approximate aqueous pKa values at 25 °C; values below 0 (strong acids) and above 14 can only be estimated and vary between sources. H₂O's pKa is 15.7 on the same scale as the others (14.0 by another convention).",
        "Percent ionized solves x²/(C − x) = Ka exactly for C = 0.10 M, ignoring water's own ionization.",
        "Structural rule: an acid is stronger when its conjugate base is more stable (charge spread out or pulled onto electronegative atoms) or when the H–A bond is weaker.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// pH vs pKa and Henderson–Hasselbalch
// ---------------------------------------------------------------------------

export const BUFFER_ACIDS: Record<string, { name: string; pKa: number; ha: string; a: string; salt: string; M: number }> = {
  acetic: { name: "Acetic acid / acetate", pKa: 4.74, ha: "CH₃COOH", a: "CH₃COO⁻", salt: "NaCH₃COO", M: 82.03 },
  formic: { name: "Formic acid / formate", pKa: 3.75, ha: "HCOOH", a: "HCOO⁻", salt: "HCOONa", M: 68.01 },
  carbonic: { name: "H₂CO₃ / HCO₃⁻ (blood, 37 °C)", pKa: 6.1, ha: "H₂CO₃", a: "HCO₃⁻", salt: "NaHCO₃", M: 84.01 },
  phosphate: { name: "H₂PO₄⁻ / HPO₄²⁻", pKa: 7.21, ha: "H₂PO₄⁻", a: "HPO₄²⁻", salt: "Na₂HPO₄", M: 141.96 },
  ammonium: { name: "NH₄⁺ / NH₃", pKa: 9.25, ha: "NH₄⁺", a: "NH₃", salt: "NH₃", M: 17.03 },
};

/** Base-to-acid ratio and fraction of the base form at a given pH. */
export function hhRatio(pH: number, pKa: number) {
  const R = 10 ** (pH - pKa);
  return { R, fracA: R / (1 + R), fracHA: 1 / (1 + R) };
}

export function AcidRatio({ params }: SimProps) {
  const init = { acid: opt(params, "acid", Object.keys(BUFFER_ACIDS), "acetic"), pH: num(params, "pH", 5.74, 0, 14), conc: num(params, "acidConc", 0.1, 0.01, 1) };
  const [acid, setAcid] = useState(init.acid);
  const [pH, setPH] = useState(init.pH);
  const [conc, setConc] = useState(init.conc);
  const b = BUFFER_ACIDS[acid];
  const { R, fracA, fracHA } = hhRatio(pH, b.pKa);
  const nBase = R * conc; // mol of base form needed per 1.00 L with conc mol of HA
  const H = 270;
  const sx = scale(0, 14, 44, W - 16), sy = scale(0, 1, 170, 26);
  const curve = useMemo(() => Array.from({ length: 141 }, (_, k) => { const p = k / 10; return `${k ? "L" : "M"}${sx(p).toFixed(1)},${sy(hhRatio(p, b.pKa).fracA).toFixed(1)}`; }).join(""), [acid]); // eslint-disable-line react-hooks/exhaustive-deps
  const curveHA = useMemo(() => Array.from({ length: 141 }, (_, k) => { const p = k / 10; return `${k ? "L" : "M"}${sx(p).toFixed(1)},${sy(hhRatio(p, b.pKa).fracHA).toFixed(1)}`; }).join(""), [acid]); // eslint-disable-line react-hooks/exhaustive-deps
  const nA = Math.round(fracA * 20);
  const pct = (f: number) => (f > 0.9999 ? "> 99.99%" : f < 1e-4 ? `${sci(f * 100, 2)}%` : `${fmt(f * 100, f > 0.99 || f < 0.01 ? 2 : 1)}%`);
  const inRange = Math.abs(pH - b.pKa) <= 1;
  return (
    <SimShell
      subject="chemistry"
      title="pH, pKa and the buffer ratio"
      onReset={() => { setAcid(init.acid); setPH(init.pH); setConc(init.conc); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${b.name}, pKa ${b.pKa}, at pH ${fmt(pH, 2)}: [${b.a}]/[${b.ha}] = ${sci(R, 3)}, ${pct(fracA)} as ${b.a}.`} className="block h-auto w-full select-none">
          <rect x={sx(Math.max(0, b.pKa - 1))} y={sy(1)} width={sx(Math.min(14, b.pKa + 1)) - sx(Math.max(0, b.pKa - 1))} height={sy(0) - sy(1)} fill="var(--math)" opacity={0.08} />
          <line x1={sx(0)} x2={sx(14)} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
          <line x1={sx(0)} x2={sx(0)} y1={sy(0)} y2={sy(1)} stroke="var(--muted)" />
          {[0, 0.5, 1].map((f) => <text key={f} x={sx(0) - 4} y={sy(f) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{f * 100}%</text>)}
          {[0, 2, 4, 6, 8, 10, 12, 14].map((p) => <text key={p} x={sx(p)} y={sy(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{p}</text>)}
          <line x1={sx(b.pKa)} x2={sx(b.pKa)} y1={sy(0)} y2={sy(1) - 6} stroke="var(--ink)" strokeDasharray="4 3" />
          <text x={sx(b.pKa)} y={sy(1) - 10} textAnchor="middle" fontSize="11" fill="var(--ink)">pKa {b.pKa}</text>
          <path d={curveHA} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <path d={curve} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <line x1={sx(pH)} x2={sx(pH)} y1={sy(0)} y2={sy(1)} stroke="var(--danger)" strokeWidth={2} />
          <circle cx={sx(pH)} cy={sy(fracA)} r={5} fill="var(--chem)" />
          <circle cx={sx(pH)} cy={sy(fracHA)} r={5} fill="var(--physics)" />
          <text x={W - 16} y={sy(0) + 30} textAnchor="end" fontSize="11" fill="var(--muted)">pH · teal: {b.ha} · orange: {b.a} · shaded: pKa ± 1</text>
          {Array.from({ length: 20 }, (_, k) => {
            const x = 40 + k * 21, y = H - 34, isA = k >= 20 - nA;
            return <g key={k}><circle cx={x} cy={y} r={8} fill={isA ? "var(--chem)" : "var(--physics)"} />{!isA && <circle cx={x + 7} cy={y - 7} r={3} fill="var(--ink)" opacity={0.6} />}</g>;
          })}
          <text x={40} y={H - 8} fontSize="11" fill="var(--muted)">20 molecules: {20 - nA} {b.ha}, {nA} {b.a}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Conjugate pair" value={acid} options={Object.entries(BUFFER_ACIDS).map(([k, v]) => ({ value: k, label: `${v.name} (pKa ${v.pKa})` }))} onChange={setAcid} />
          <Slider label="pH" value={pH} min={0} max={14} step={0.01} onChange={setPH} />
          <Slider label={`Buffer design: [${b.ha}] in 1.00 L`} value={conc} min={0.01} max={1} step={0.01} unit="M" onChange={setConc} />
        </>
      }
      readouts={[
        { label: `[${b.a}]/[${b.ha}] = 10^(pH − pKa)`, value: sci(R, 3), emphasis: true },
        { label: `% as ${b.a} / % as ${b.ha}`, value: `${pct(fracA)} / ${pct(fracHA)}` },
        { label: "pH − pKa = log(ratio)", value: fmt(pH - b.pKa, 2) },
        { label: `${b.salt} needed for this pH`, value: `${sci(nBase, 3)} mol = ${sci(nBase * b.M, 3)} g` },
        { label: "Good buffer here?", value: inRange ? "yes: within pKa ± 1" : "weak: outside pKa ± 1" },
      ]}
      assumptions={[
        "Henderson–Hasselbalch: pH = pKa + log([A⁻]/[HA]), from Ka = [H₃O⁺][A⁻]/[HA]. The species fractions are exact for any pH set by the solution.",
        "Buffer design assumes 1.00 L containing the chosen [HA], with both forms plentiful compared with Ka, so their amounts barely change on dissolving. Moles can replace concentrations because both share one volume.",
        "pKa values at 25 °C except H₂CO₃/HCO₃⁻ (6.10 at 37 °C). For NH₄⁺/NH₃ the base added is NH₃ itself.",
      ]}
    />
  );
}
