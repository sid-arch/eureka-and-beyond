// Group p3 nuclear simulations: building a nucleus, and binding energy with fission and fusion.

import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { ArrowDef, rng, sci, W } from "./p3-common";

export const M_P = 1.007276; // u
export const M_N = 1.008665; // u
export const U_MEV = 931.494; // MeV per u
const MEV_J = 1.602176634e-13;
const U_KG = 1.66053907e-27;

export const SYMBOLS = ["n", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr", "Rb", "Sr", "Y", "Zr", "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd", "In", "Sn", "Sb", "Te", "I", "Xe", "Cs", "Ba", "La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu", "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg", "Tl", "Pb", "Bi", "Po", "At", "Rn", "Fr", "Ra", "Ac", "Th", "Pa", "U"];
const NAMES: Record<number, string> = { 1: "hydrogen", 2: "helium", 3: "lithium", 4: "beryllium", 5: "boron", 6: "carbon", 7: "nitrogen", 8: "oxygen", 9: "fluorine", 10: "neon", 11: "sodium", 12: "magnesium", 13: "aluminum", 14: "silicon", 15: "phosphorus", 16: "sulfur", 17: "chlorine", 18: "argon", 19: "potassium", 20: "calcium", 26: "iron", 28: "nickel", 29: "copper", 30: "zinc", 36: "krypton", 47: "silver", 50: "tin", 53: "iodine", 55: "cesium", 56: "barium", 79: "gold", 82: "lead", 86: "radon", 88: "radium", 90: "thorium", 92: "uranium" };

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUB = "₀₁₂₃₄₅₆₇₈₉";
export const notation = (Z: number, A: number) => `${String(A).replace(/\d/g, (d) => SUP[+d])}${String(Z).replace(/\d/g, (d) => SUB[+d])}${SYMBOLS[Z] ?? "?"}`;

// ---------------------------------------------------------------------------
// Nucleus builder
// ---------------------------------------------------------------------------

/** Stable mass numbers for Z = 1…30 (isotopes with no observed decay, plus the practically stable Ca-48). */
export const STABLE: Record<number, number[]> = {
  1: [1, 2], 2: [3, 4], 3: [6, 7], 4: [9], 5: [10, 11], 6: [12, 13], 7: [14, 15], 8: [16, 17, 18], 9: [19], 10: [20, 21, 22],
  11: [23], 12: [24, 25, 26], 13: [27], 14: [28, 29, 30], 15: [31], 16: [32, 33, 34, 36], 17: [35, 37], 18: [36, 38, 40], 19: [39, 41], 20: [40, 42, 43, 44, 46, 48],
  21: [45], 22: [46, 47, 48, 49, 50], 23: [51], 24: [50, 52, 53, 54], 25: [55], 26: [54, 56, 57, 58], 27: [59], 28: [58, 60, 61, 62, 64], 29: [63, 65], 30: [64, 66, 67, 68, 70],
};

/** Nuclear radius R ≈ 1.2 fm · A^(1/3) and the resulting density (kg/m³). */
export function nucleusSize(A: number) {
  const R = 1.2 * Math.cbrt(A);
  const V = (4 / 3) * Math.PI * (R * 1e-15) ** 3;
  return { R, density: A > 0 ? (A * U_KG) / V : 0 };
}

/** Neutron number along the valley of stability for a given Z (liquid-drop estimate). */
export function valleyN(Z: number) {
  let A = 2 * Z;
  for (let i = 0; i < 30; i++) A = Z * (2 + 0.0154 * Math.pow(A, 2 / 3));
  return A - Z;
}

export function nucleusStatus(Z: number, N: number) {
  const A = Z + N;
  if (Z === 0 || A === 0) return "no nucleus";
  if (Z <= 30) return STABLE[Z]?.includes(A) ? "stable" : "radioactive (unstable)";
  if (Z === 43 || Z === 61) return "radioactive: this element has no stable isotopes";
  if (Z > 82) return "radioactive: nothing past lead is truly stable";
  return Math.abs(N - valleyN(Z)) <= 2 ? "near the valley of stability" : "radioactive (far from the valley)";
}

export function NucleusBuilder({ params }: SimProps) {
  const [Z, setZ] = useState(Math.round(num(params, "protons", 6, 1, 92)));
  const [N, setN] = useState(Math.round(num(params, "neutrons", 6, 0, 146)));
  const A = Z + N;
  const { R, density } = nucleusSize(A);
  const status = nucleusStatus(Z, N);
  const H = 280, cx = 110, cy = 130, PXFM = 12;
  const Rpx = R * PXFM;
  const nucleons = useMemo(() => {
    const r = rng(A * 131 + Z);
    const kinds = Array.from({ length: A }, (_, i) => i < Z);
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const ga = Math.PI * (3 - Math.sqrt(5));
    return kinds.map((p, i) => { const rr = Math.sqrt((i + 0.5) / A); return { x: Math.cos(i * ga) * rr, y: Math.sin(i * ga) * rr, p }; });
  }, [A, Z]);
  const dotR = Math.max(3, Math.min(14, (0.95 * Rpx) / Math.sqrt(A)));
  const gx = scale(0, 92, 240, W - 12), gy = scale(0, 146, 250, 24);
  const valley = Array.from({ length: 93 }, (_, z) => `${z ? "L" : "M"}${gx(z).toFixed(1)},${gy(Math.min(146, valleyN(Math.max(z, 0.01)))).toFixed(1)}`).join("");
  const stableDots = Object.entries(STABLE).flatMap(([z, as]) => as.map((a) => ({ z: +z, n: a - +z })));
  const name = NAMES[Z];
  const stable = status === "stable";
  return (
    <SimShell
      subject="physics"
      title="Build a nucleus"
      onReset={() => { setZ(6); setN(6); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${notation(Z, A)}: ${Z} protons, ${N} neutrons, mass number ${A}. Radius about ${fmt(R, 2)} fm. ${status}.`} className="block h-auto w-full select-none">
          <circle cx={cx} cy={cy} r={Rpx + dotR * 0.4} fill="none" stroke="var(--line)" strokeDasharray="3 3" />
          {nucleons.map((d, i) => <circle key={i} cx={cx + d.x * Rpx} cy={cy + d.y * Rpx} r={dotR} fill={d.p ? "var(--danger)" : "var(--muted)"} stroke="var(--surface)" strokeWidth={0.8} />)}
          <text x={cx} y={36} textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--ink)">{notation(Z, A)}</text>
          <line x1={cx - 5 * PXFM} y1={250} x2={cx + 5 * PXFM} y2={250} stroke="var(--ink)" strokeWidth={2} />
          <text x={cx} y={266} textAnchor="middle" fontSize="10" fill="var(--muted)">10 fm (10⁻¹⁴ m)</text>
          <circle cx={20} cy={262} r={5} fill="var(--danger)" /><text x={28} y={266} fontSize="10" fill="var(--muted)">p</text>
          <circle cx={44} cy={262} r={5} fill="var(--muted)" /><text x={52} y={266} fontSize="10" fill="var(--muted)">n</text>
          <line x1={gx(0)} y1={gy(0)} x2={gx(92)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(146)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(92)} y2={gy(92)} stroke="var(--line)" strokeDasharray="4 4" />
          <text x={gx(88)} y={gy(92) + 14} textAnchor="end" fontSize="10" fill="var(--muted)">N = Z</text>
          <path d={valley} fill="none" stroke="var(--success)" strokeWidth={6} opacity={0.25} />
          {stableDots.map((s, i) => <circle key={i} cx={gx(s.z)} cy={gy(s.n)} r={1.8} fill="var(--success)" />)}
          <circle cx={gx(Z)} cy={gy(N)} r={5} fill={stable ? "var(--success)" : "var(--chem)"} stroke="var(--ink)" strokeWidth={1.2} />
          {[0, 30, 60, 90].map((v) => <text key={v} x={gx(v)} y={gy(0) + 13} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}</text>)}
          {[0, 50, 100, 140].map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}</text>)}
          <text x={gx(46)} y={gy(0) + 26} textAnchor="middle" fontSize="10" fill="var(--muted)">protons Z</text>
          <text x={gx(2)} y={gy(146) + 4} fontSize="10" fill="var(--muted)">neutrons N; green band: valley of stability</text>
        </svg>
      }
      controls={
        <>
          <Slider label="Protons Z" value={Z} min={1} max={92} step={1} onChange={setZ} />
          <Slider label="Neutrons N" value={N} min={0} max={146} step={1} onChange={setN} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Examples">
            {[["C-12", 6, 6], ["C-14", 6, 8], ["He-4", 2, 2], ["Al-27", 13, 14], ["Fe-56", 26, 30], ["U-238", 92, 146]].map(([n, z, nn]) => (
              <button key={n} type="button" onClick={() => { setZ(z as number); setN(nn as number); }} className="min-h-7 rounded-md bg-sunken px-2 py-1 text-xs font-semibold text-muted hover:text-ink">{n}</button>
            ))}
          </div>
        </>
      }
      readouts={[
        { label: "Element (set by Z)", value: name ? `${name} (${SYMBOLS[Z]})` : SYMBOLS[Z], emphasis: true },
        { label: "Mass number A = Z + N", value: `${A}` },
        { label: "Radius 1.2 fm·A^(1/3)", value: `${fmt(R, 2)} fm` },
        { label: "Density", value: `${sci(density, 2)} kg/m³` },
        { label: "Stability", value: status },
        { label: "Neutrons per proton", value: fmt(N / Z, 2) },
      ]}
      assumptions={[
        "Z (protons) fixes the element; isotopes of an element have the same Z but different N.",
        "R ≈ (1.2 fm)A^(1/3): volume grows in proportion to A, so every nucleus has roughly the same density, about 2.3 × 10¹⁷ kg/m³.",
        "The drawing is a flat projection with randomly mixed protons and neutrons, drawn to the scale bar; real nucleons are not hard balls.",
        "Stability is looked up for Z ≤ 30 (green dots). For heavier elements only the distance from the liquid-drop valley of stability is shown; nothing beyond lead (Z = 82) is truly stable.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Binding energy per nucleon, fission and fusion
// ---------------------------------------------------------------------------

/** Total binding energies in MeV (rounded from the Atomic Mass Evaluation). */
export const NUCLIDES = [
  { id: "H-2", Z: 1, A: 2, BE: 2.2246 },
  { id: "H-3", Z: 1, A: 3, BE: 8.4818 },
  { id: "He-3", Z: 2, A: 3, BE: 7.718 },
  { id: "He-4", Z: 2, A: 4, BE: 28.2957 },
  { id: "Li-6", Z: 3, A: 6, BE: 31.994 },
  { id: "Li-7", Z: 3, A: 7, BE: 39.245 },
  { id: "Be-9", Z: 4, A: 9, BE: 58.165 },
  { id: "C-12", Z: 6, A: 12, BE: 92.162 },
  { id: "N-14", Z: 7, A: 14, BE: 104.659 },
  { id: "O-16", Z: 8, A: 16, BE: 127.619 },
  { id: "Ne-20", Z: 10, A: 20, BE: 160.645 },
  { id: "Mg-24", Z: 12, A: 24, BE: 198.257 },
  { id: "Si-28", Z: 14, A: 28, BE: 236.537 },
  { id: "S-32", Z: 16, A: 32, BE: 271.781 },
  { id: "Ca-40", Z: 20, A: 40, BE: 342.052 },
  { id: "Fe-56", Z: 26, A: 56, BE: 492.254 },
  { id: "Ni-62", Z: 28, A: 62, BE: 545.259 },
  { id: "Kr-92", Z: 36, A: 92, BE: 783.18 },
  { id: "Sn-120", Z: 50, A: 120, BE: 1020.546 },
  { id: "Ba-141", Z: 56, A: 141, BE: 1173.98 },
  { id: "Pb-208", Z: 82, A: 208, BE: 1636.43 },
  { id: "U-235", Z: 92, A: 235, BE: 1783.87 },
  { id: "U-238", Z: 92, A: 238, BE: 1801.69 },
] as const;
type NuclideId = (typeof NUCLIDES)[number]["id"] | "n" | "p";
const nuc = (id: NuclideId) => id === "n" ? { id, Z: 0, A: 1, BE: 0 } : id === "p" ? { id, Z: 1, A: 1, BE: 0 } : NUCLIDES.find((x) => x.id === id)!;

/** Mass defect (u), nuclear mass (u) and binding energy per nucleon for a nucleus. */
export function bindingInfo(Z: number, A: number, BE: number) {
  const parts = Z * M_P + (A - Z) * M_N;
  const defect = BE / U_MEV;
  return { parts, mass: parts - defect, defect, perNucleon: BE / A };
}

export const REACTIONS = {
  fission: { label: "U-235 + n → Ba-141 + Kr-92 + 3n", kind: "fission", in: ["U-235", "n"], out: ["Ba-141", "Kr-92", "n", "n", "n"], fuel: ["U-235"] },
  dt: { label: "D + T → He-4 + n", kind: "fusion", in: ["H-2", "H-3"], out: ["He-4", "n"], fuel: ["H-2", "H-3"] },
  dd: { label: "D + D → He-3 + n", kind: "fusion", in: ["H-2", "H-2"], out: ["He-3", "n"], fuel: ["H-2", "H-2"] },
  pli: { label: "p + Li-7 → 2 He-4", kind: "fusion", in: ["p", "Li-7"], out: ["He-4", "He-4"], fuel: ["p", "Li-7"] },
} as const satisfies Record<string, { label: string; kind: string; in: readonly NuclideId[]; out: readonly NuclideId[]; fuel: readonly NuclideId[] }>;
type ReactionId = keyof typeof REACTIONS;

/** Energy released (MeV) by a reaction = total binding energy after − before, and energy per kg of fuel. */
export function reactionEnergy(id: ReactionId) {
  const r = REACTIONS[id];
  const sum = (l: readonly NuclideId[]) => l.reduce((s, x) => s + nuc(x).BE, 0);
  const before = sum(r.in), after = sum(r.out);
  const Q = after - before;
  const fuelMass = r.fuel.reduce((s, x) => { const n = nuc(x); return s + bindingInfo(n.Z, n.A, n.BE).mass; }, 0);
  return { before, after, Q, perKg: (Q * MEV_J) / (fuelMass * U_KG), massLost: Q / U_MEV, fraction: Q / U_MEV / fuelMass };
}

/** Liquid-drop binding energy per nucleon along the valley of stability (smooth trend). */
export function semfPerNucleon(A: number) {
  const Z = A / (2 + 0.0154 * Math.pow(A, 2 / 3));
  const B = 15.75 * A - 17.8 * Math.pow(A, 2 / 3) - (0.711 * Z * (Z - 1)) / Math.cbrt(A) - (23.7 * (A - 2 * Z) ** 2) / A;
  return B / A;
}

type BEMode = "nucleus" | "fission" | "fusion";
const COAL_J_PER_KG = 3e7;

export function BindingEnergy({ params }: SimProps) {
  const initMode = (["nucleus", "fission", "fusion"].includes(String(params?.mode)) ? params?.mode : "nucleus") as BEMode;
  const [mode, setMode] = useState<BEMode>(initMode);
  const initIdx = Math.max(0, NUCLIDES.findIndex((n) => n.id === params?.nuclide));
  const [idx, setIdx] = useState(params?.nuclide ? initIdx : 3);
  const initFusion = (typeof params?.reaction === "string" && params.reaction in REACTIONS && params.reaction !== "fission" ? params.reaction : "dt") as ReactionId;
  const [fusion, setFusion] = useState<ReactionId>(initFusion);
  const n = NUCLIDES[idx];
  const info = bindingInfo(n.Z, n.A, n.BE);
  const rid: ReactionId = mode === "fission" ? "fission" : fusion;
  const rx = REACTIONS[rid];
  const re = reactionEnergy(rid);
  const H = 320;
  const gx = scale(0, 245, 46, W - 12), gy = scale(0, 9.2, 196, 20);
  const trend = Array.from({ length: 116 }, (_, i) => { const A = 10 + i * 2; return `${i ? "L" : "M"}${gx(A).toFixed(1)},${gy(semfPerNucleon(A)).toFixed(1)}`; }).join("");
  const pt = (id: string) => { const x = nuc(id as NuclideId); return { x: gx(x.A), y: gy(x.A > 1 ? x.BE / x.A : 0) }; };
  const inN: string[] = mode === "nucleus" ? [] : rx.in.filter((x) => x !== "n" && x !== "p");
  const outN: string[] = mode === "nucleus" ? [] : rx.out.filter((x) => x !== "n");
  const barX = scale(0, Math.max(info.parts, 1), 120, W - 16);
  const eX = scale(0, re.after * 1.02, 120, W - 16);
  return (
    <SimShell
      subject="physics"
      title="Binding energy, fission and fusion"
      onReset={() => { setMode("nucleus"); setIdx(3); setFusion("dt"); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mode === "nucleus" ? `${n.id}: separate nucleons ${fmt(info.parts, 6)} u, nucleus ${fmt(info.mass, 6)} u, mass defect ${fmt(info.defect, 6)} u, binding energy ${fmt(n.BE, 1)} MeV, ${fmt(info.perNucleon, 3)} MeV per nucleon.` : `${rx.label}: binding energy goes from ${fmt(re.before, 1)} to ${fmt(re.after, 1)} MeV, releasing ${fmt(re.Q, 2)} MeV.`} className="block h-auto w-full select-none">
          <defs><ArrowDef id="be-arrow" color="var(--chem)" /></defs>
          <rect x={gx(50)} y={gy(9.2)} width={gx(70) - gx(50)} height={gy(0) - gy(9.2)} fill="var(--success)" opacity={0.08} />
          <text x={gx(60)} y={gy(4.5)} textAnchor="middle" fontSize="10" fill="var(--success)">peak (Fe, Ni)</text>
          <text x={gx(14)} y={gy(1)} fontSize="10" fill="var(--muted)">← fusion releases energy</text>
          <text x={gx(240)} y={gy(1)} textAnchor="end" fontSize="10" fill="var(--muted)">fission releases energy →</text>
          <line x1={gx(0)} y1={gy(0)} x2={gx(245)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(9.2)} stroke="var(--muted)" />
          {[0, 50, 100, 150, 200].map((v) => <text key={v} x={gx(v)} y={gy(0) + 13} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}</text>)}
          {[0, 3, 6, 9].map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}</text>)}
          <text x={gx(244)} y={gy(0) - 4} textAnchor="end" fontSize="10" fill="var(--muted)">mass number A</text>
          <text x={gx(3)} y={gy(9.2) + 2} fontSize="10" fill="var(--muted)">MeV per nucleon</text>
          <path d={trend} fill="none" stroke="var(--line)" strokeWidth={3} />
          {NUCLIDES.map((x, i) => {
            const on = mode === "nucleus" ? i === idx : inN.includes(x.id) || outN.includes(x.id);
            return <circle key={x.id} cx={gx(x.A)} cy={gy(x.BE / x.A)} r={on ? 5.5 : 3} fill={on ? (mode === "nucleus" || inN.includes(x.id) ? "var(--physics)" : "var(--chem)") : "var(--muted)"} />;
          })}
          {mode === "nucleus" && <text x={Math.min(W - 60, gx(n.A) + 8)} y={gy(n.BE / n.A) - 8} fontSize="11" fontWeight="700" fill="var(--ink)">{n.id}</text>}
          {mode !== "nucleus" && inN.flatMap((a) => outN.filter((b, j) => outN.indexOf(b) === j).map((b) => { const p = pt(a), q = pt(b); return <line key={`${a}${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--chem)" strokeWidth={1.5} strokeDasharray="4 3" markerEnd="url(#be-arrow)" />; }))}
          {mode !== "nucleus" && [...new Set([...inN, ...outN])].map((id) => { const p = pt(id); return <text key={id} x={p.x + 6} y={p.y + (outN.includes(id) ? -8 : 14)} fontSize="10" fontWeight="700" fill="var(--ink)">{id}</text>; })}
          {mode === "nucleus" ? (
            <g>
              <text x={10} y={234} fontSize="11" fill="var(--muted)">separate nucleons</text>
              <rect x={barX(0)} y={222} width={barX(info.parts) - barX(0)} height={16} fill="var(--muted)" opacity={0.5} />
              <text x={10} y={262} fontSize="11" fill="var(--muted)">nucleus</text>
              <rect x={barX(0)} y={250} width={barX(info.parts - 20 * info.defect) - barX(0)} height={16} fill="var(--physics)" />
              <text x={120} y={290} fontSize="11" fill="var(--ink)">Δm = {fmt(info.parts, 6)} − {fmt(info.mass, 6)} = {fmt(info.defect, 6)} u</text>
              <text x={120} y={308} fontSize="11" fill="var(--ink)">E_B = Δm × 931.5 MeV/u = {fmt(n.BE, 2)} MeV</text>
              <text x={10} y={290} fontSize="10" fill="var(--muted)">gap drawn ×20</text>
            </g>
          ) : (
            <g>
              <text x={10} y={234} fontSize="11" fill="var(--muted)">binding before</text>
              <rect x={eX(0)} y={222} width={eX(re.before) - eX(0)} height={16} fill="var(--physics)" />
              <text x={10} y={262} fontSize="11" fill="var(--muted)">binding after</text>
              <rect x={eX(0)} y={250} width={eX(re.after) - eX(0)} height={16} fill="var(--chem)" />
              <rect x={eX(re.before)} y={250} width={Math.max(1.5, eX(re.after) - eX(re.before))} height={16} fill="var(--danger)" />
              <text x={120} y={292} fontSize="11" fill="var(--ink)">Q = {fmt(re.after, 2)} − {fmt(re.before, 2)} = {fmt(re.Q, 2)} MeV released (red)</text>
            </g>
          )}
        </svg>
      }
      controls={
        <>
          <Segmented label="Show" value={mode} options={[{ value: "nucleus", label: "One nucleus" }, { value: "fission", label: "Fission" }, { value: "fusion", label: "Fusion" }]} onChange={setMode} />
          {mode === "nucleus" && <Slider label="Nucleus" value={idx} min={0} max={NUCLIDES.length - 1} step={1} onChange={setIdx} format={(v) => NUCLIDES[v].id} />}
          {mode === "fusion" && <Segmented label="Reaction" value={fusion} options={(["dt", "dd", "pli"] as ReactionId[]).map((k) => ({ value: k, label: REACTIONS[k].label }))} onChange={setFusion} />}
          {mode === "fission" && <p className="text-sm text-muted">{REACTIONS.fission.label}: one of many ways U-235 splits.</p>}
        </>
      }
      readouts={mode === "nucleus" ? [
        { label: "Mass defect Δm", value: `${fmt(info.defect, 6)} u` },
        { label: "Binding energy", value: `${fmt(n.BE, 2)} MeV`, emphasis: true },
        { label: "Per nucleon", value: `${fmt(info.perNucleon, 3)} MeV` },
        { label: "Protons, neutrons", value: `${n.Z}, ${n.A - n.Z}` },
      ] : [
        { label: "Energy released Q", value: `${fmt(re.Q, 2)} MeV`, emphasis: true },
        { label: "Mass converted", value: `${fmt(re.massLost, 5)} u (${fmt(re.fraction * 100, 3)}%)` },
        { label: "Per kg of fuel", value: `${sci(re.perKg, 3)} J` },
        { label: "Compared with coal", value: `${sci(re.perKg / COAL_J_PER_KG, 2)} ×` },
      ]}
      assumptions={[
        "Binding energy E_B = Δm c², with Δm = (Z m_p + N m_n) − m_nucleus, m_p = 1.007276 u, m_n = 1.008665 u and 1 u = 931.5 MeV/c². Values are rounded from measured masses.",
        "Energy released = total binding energy after − before (free neutrons and protons have none). Reactions that move toward the iron–nickel peak release energy.",
        "The fission Q here is the prompt energy from this split (about 173 MeV); the fragments' later decays bring the usual total to about 200 MeV.",
        "The grey band is the smooth liquid-drop trend; light nuclei such as He-4 sit off it. Coal is taken as 3 × 10⁷ J/kg.",
      ]}
    />
  );
}
