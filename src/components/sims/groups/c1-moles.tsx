// Counting by mass (group c1): the mole map, percent composition and empirical
// formulas, and the composition of two-component mixtures from elemental analysis.

import { Shuffle } from "lucide-react";
import { useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { ATOMIC_MASS, elStyle, molarMass, parseFormula, sci, sub, subs } from "./c1-chemdata";

const W = 480;
export const NA = 6.02214076e23;

const Select = ({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) => (
  <label className="block text-sm font-semibold">
    {label}
    <select className="mt-1 block w-full rounded-md border border-line bg-surface p-2 font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

const SEG_COLORS = ["var(--chem)", "var(--primary)", "var(--danger)", "var(--physics)", "var(--math)"];
const elFill = (el: string, i: number) => (el === "H" ? "#9aa6bd" : el === "C" ? "#3a4255" : elStyle(el).fill.startsWith("var(--muted") ? SEG_COLORS[i % SEG_COLORS.length] : elStyle(el).fill);

// ---------------------------------------------------------------------------
// Mole map
// ---------------------------------------------------------------------------

type Given = "mass" | "moles" | "particles";
export const MOLE_SUBSTANCES = [
  { f: "H2O", name: "water", unit: "molecules" },
  { f: "CO2", name: "carbon dioxide", unit: "molecules" },
  { f: "NaCl", name: "sodium chloride", unit: "formula units" },
  { f: "C6H12O6", name: "glucose", unit: "molecules" },
  { f: "Fe", name: "iron", unit: "atoms" },
  { f: "O2", name: "oxygen gas", unit: "molecules" },
  { f: "NH3", name: "ammonia", unit: "molecules" },
  { f: "CaCO3", name: "calcium carbonate", unit: "formula units" },
];

/** Convert any one of mass (g), moles or particles to all three. */
export function moleConvert(formula: string, given: Given, value: number) {
  const M = molarMass(formula);
  const n = given === "mass" ? value / M : given === "moles" ? value : value / NA;
  return { M, n, mass: n * M, particles: n * NA };
}

export function MoleMap({ params }: SimProps) {
  const f0 = MOLE_SUBSTANCES.find((s) => s.f === params?.substance)?.f ?? "H2O";
  const g0 = (["mass", "moles", "particles"].includes(String(params?.given)) ? params?.given : "mass") as Given;
  const ranges: Record<Given, [number, number, number, number]> = { mass: [0.1, 500, 0.01, 36.04], moles: [0.01, 10, 0.001, 2], particles: [0.1, 60, 0.01, 12.04] };
  const v0 = num(params, "value", ranges[g0][3], ranges[g0][0], ranges[g0][1]);
  const [f, setF] = useState(f0);
  const [given, setGiven] = useState<Given>(g0);
  const [value, setValue] = useState(v0);
  const sub0 = MOLE_SUBSTANCES.find((s) => s.f === f)!;
  const r = moleConvert(f, given, given === "particles" ? value * 1e23 : value);
  const counts = parseFormula(f);
  const atomsPer = Object.values(counts).reduce((a, b) => a + b, 0);
  const H = 290;
  const nodes: { id: Given; x: number; title: string; val: string; unit: string }[] = [
    { id: "mass", x: 82, title: "Mass", val: fmt(r.mass, r.mass < 1 ? 3 : 2), unit: "g" },
    { id: "moles", x: 240, title: "Moles", val: sci(r.n, 4), unit: "mol" },
    { id: "particles", x: 398, title: "Particles", val: sci(r.particles, 4), unit: sub0.unit },
  ];
  const idx = (g: Given) => nodes.findIndex((n) => n.id === g);
  const gi = idx(given);
  // arrow i connects node i and i+1; direction away from the given node
  const arrow = (i: number) => {
    const forward = gi <= i; // pointing right
    const x1 = nodes[i].x + 68, x2 = nodes[i + 1].x - 68, y = 64;
    const label = i === 0 ? (forward ? `÷ ${fmt(r.M, 2)}` : `× ${fmt(r.M, 2)}`) : forward ? "× 6.022×10²³" : "÷ 6.022×10²³";
    const sublabel = i === 0 ? "g/mol" : "per mol";
    return (
      <g key={i}>
        <line x1={forward ? x1 : x2} y1={y} x2={forward ? x2 - 6 : x1 + 6} y2={y} stroke="var(--primary)" strokeWidth={3} />
        <polygon points={forward ? `${x2},${y} ${x2 - 9},${y - 6} ${x2 - 9},${y + 6}` : `${x1},${y} ${x1 + 9},${y - 6} ${x1 + 9},${y + 6}`} fill="var(--primary)" />
        <text x={(x1 + x2) / 2} y={124} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--primary)">{label}</text>
        <text x={(x1 + x2) / 2} y={140} textAnchor="middle" fontSize="12" fill="var(--muted)">{sublabel}</text>
      </g>
    );
  };
  const segs = Object.entries(counts).map(([el, n]) => ({ el, n, m: n * ATOMIC_MASS[el] }));
  const sx = scale(0, r.M, 20, W - 20);
  let acc = 0;
  const ranges2 = ranges[given];
  return (
    <SimShell
      subject="chemistry"
      title="The mole map"
      onReset={() => { setF(f0); setGiven(g0); setValue(v0); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${subs(f)}, molar mass ${fmt(r.M, 2)} g/mol: ${fmt(r.mass, 3)} g = ${sci(r.n, 4)} mol = ${sci(r.particles, 4)} ${sub0.unit}.`} className="block h-auto w-full select-none">
          {nodes.map((n) => (
            <g key={n.id}>
              <rect x={n.x - 68} y={26} width={136} height={76} rx={12} fill={n.id === given ? "var(--chem-soft)" : "var(--surface)"} stroke={n.id === given ? "var(--chem)" : "var(--line)"} strokeWidth={2} />
              <text x={n.x} y={46} textAnchor="middle" fontSize="13" fontWeight={600} fill="var(--muted)">{n.title}{n.id === given ? " (given)" : ""}</text>
              <text x={n.x} y={72} textAnchor="middle" fontSize="17" fontWeight={700} fill="var(--ink)">{n.val}</text>
              <text x={n.x} y={93} textAnchor="middle" fontSize="13" fill="var(--muted)">{n.unit}</text>
            </g>
          ))}
          {[0, 1].map(arrow)}
          <text x={20} y={176} fontSize="12" fontWeight={600} fill="var(--ink)">Molar mass of {subs(f)}: {fmt(r.M, 2)} g/mol</text>
          {segs.map((s, i) => {
            const x = sx(acc); acc += s.m; const w = sx(acc) - x;
            return (
              <g key={s.el}>
                <rect x={x} y={186} width={Math.max(0, w - 1)} height={34} rx={4} fill={elFill(s.el, i)} />
                {w > 44 && <text x={x + w / 2} y={208} textAnchor="middle" fontSize="11" fontWeight={700} fill={s.el === "Cu" || s.el === "S" ? "#17233b" : "#fff"}>{s.el} {s.n}×{fmt(ATOMIC_MASS[s.el], 2)}</text>}
              </g>
            );
          })}
          <text x={20} y={244} fontSize="13" fill="var(--muted)">M = {segs.map((s) => { const m = ATOMIC_MASS[s.el].toFixed(ATOMIC_MASS[s.el] < 10 ? 3 : 2); return s.n > 1 ? `${s.n}(${m})` : m; }).join(" + ")}</text>
          <text x={20} y={266} fontSize="13" fill="var(--muted)">Each particle has {atomsPer} atom{atomsPer > 1 ? "s" : ""}, so the sample holds {sci(r.particles * atomsPer, 3)} atoms.</text>
        </svg>
      }
      controls={
        <>
          <Select label="Substance" value={f} options={MOLE_SUBSTANCES.map((s) => ({ value: s.f, label: `${subs(s.f)} ${s.name}` }))} onChange={setF} />
          <Segmented label="I know the…" value={given} options={[{ value: "mass", label: "Mass" }, { value: "moles", label: "Moles" }, { value: "particles", label: "Particles" }]} onChange={(g) => {
            // keep the same amount when switching which quantity is given
            const v = g === "mass" ? r.mass : g === "moles" ? r.n : r.particles / 1e23;
            setGiven(g); setValue(Math.min(ranges[g][1], Math.max(ranges[g][0], Number(v.toPrecision(4)))));
          }} />
          <Slider label={given === "mass" ? "Mass" : given === "moles" ? "Amount" : "Particles (× 10²³)"} value={value} min={ranges2[0]} max={ranges2[1]} step={ranges2[2]} unit={given === "mass" ? "g" : given === "moles" ? "mol" : ""} format={(v) => (given === "moles" ? fmt(v, 3) : fmt(v, 2))} onChange={setValue} />
        </>
      }
      readouts={[
        { label: "Molar mass", value: `${fmt(r.M, 2)} g/mol` },
        { label: "Moles", value: `${sci(r.n, 4)} mol`, emphasis: true },
        { label: "Mass", value: `${sci(r.mass, 4)} g` },
        { label: sub0.unit[0].toUpperCase() + sub0.unit.slice(1), value: sci(r.particles, 4) },
      ]}
      assumptions={[
        "One mole is 6.022 × 10²³ particles (Avogadro's number). Molar mass in g/mol equals the formula mass in u.",
        "grams ÷ molar mass = moles; moles × 6.022 × 10²³ = particles; reverse the operations to go back.",
        "Atomic masses are periodic-table averages; results are shown to 4 significant figures.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Percent composition and empirical formula
// ---------------------------------------------------------------------------

export function percentComposition(formula: string) {
  const M = molarMass(formula);
  return Object.entries(parseFormula(formula)).map(([el, n]) => ({ el, n, mass: n * ATOMIC_MASS[el], pct: (100 * n * ATOMIC_MASS[el]) / M }));
}

/** Empirical formula from mass percents: moles → divide by smallest → smallest multiplier that gives whole numbers. */
export function empirical(els: string[], pcts: number[], tol = 0.1) {
  const rows = els.map((el, i) => ({ el, g: pcts[i], mol: pcts[i] / ATOMIC_MASS[el] })).filter((r) => r.g > 0);
  if (!rows.length) return null;
  const min = Math.min(...rows.map((r) => r.mol));
  const ratios = rows.map((r) => r.mol / min);
  let k = 0, bestK = 1, bestErr = Infinity;
  for (let m = 1; m <= 8; m++) {
    const err = Math.max(...ratios.map((x) => Math.abs(x * m - Math.round(x * m))));
    if (err < bestErr - 1e-9) { bestErr = err; bestK = m; }
    if (err <= tol) { k = m; break; }
  }
  const mult = k || bestK;
  const subsN = ratios.map((x) => Math.max(1, Math.round(x * mult)));
  const formula = rows.map((r, i) => `${r.el}${sub(subsN[i])}`).join("");
  const plainF = rows.map((r, i) => `${r.el}${subsN[i] === 1 ? "" : subsN[i]}`).join("");
  return { rows: rows.map((r, i) => ({ ...r, ratio: ratios[i], scaled: ratios[i] * mult, n: subsN[i] })), k: mult, clean: k > 0, formula, plain: plainF, M: molarMass(plainF), subs: subsN };
}

export function molecularFromEmpirical(emp: { rows: { el: string }[]; subs: number[]; M: number }, Mmol: number) {
  const ratio = Mmol / emp.M;
  const n = Math.max(1, Math.round(ratio));
  return { ratio, n, formula: emp.rows.map((r, i) => `${r.el}${sub(emp.subs[i] * n)}`).join(""), close: Math.abs(ratio - n) <= 0.1 };
}

const PRESETS = [
  { id: "glucose", label: "Sugar: 40.0% C, 6.7% H, rest O", els: ["C", "H", "O"], pcts: [40.0, 6.7], M: 180.2 },
  { id: "ethanol", label: "52.1% C, 13.1% H, rest O", els: ["C", "H", "O"], pcts: [52.1, 13.1], M: 46.1 },
  { id: "benzene", label: "92.3% C, rest H", els: ["C", "H"], pcts: [92.3], M: 78.1 },
  { id: "butene", label: "85.6% C, rest H", els: ["C", "H"], pcts: [85.6], M: 56.1 },
  { id: "n2o4", label: "30.4% N, rest O", els: ["N", "O"], pcts: [30.4], M: 92.0 },
  { id: "rust", label: "69.9% Fe, rest O", els: ["Fe", "O"], pcts: [69.9], M: 159.7 },
  { id: "p4o10", label: "43.6% P, rest O", els: ["P", "O"], pcts: [43.6], M: 283.9 },
];
const COMP_FORMULAS = ["H2O", "CO2", "NH3", "C6H12O6", "NaCl", "Fe2O3", "CaCO3", "H2SO4", "C2H6O", "Ca3(PO4)2"];

export function EmpiricalFormula({ params }: SimProps) {
  const mode0 = params?.mode === "percent" ? "percent" : "data";
  const p0 = PRESETS.find((p) => p.id === params?.preset) ?? PRESETS[0];
  const cf0 = COMP_FORMULAS.includes(String(params?.formula)) ? String(params?.formula) : "H2O";
  const [mode, setMode] = useState<"data" | "percent">(mode0);
  const [pid, setPid] = useState(p0.id);
  const preset = PRESETS.find((p) => p.id === pid)!;
  const [pcts, setPcts] = useState<number[]>(p0.pcts);
  const [M, setM] = useState(num(params, "molarMass", p0.M, 10, 400));
  const [cf, setCf] = useState(cf0);
  const choose = (id: string) => { const p = PRESETS.find((x) => x.id === id)!; setPid(id); setPcts(p.pcts); setM(p.M); };
  const reset = () => { setMode(mode0); choose(p0.id); setM(num(params, "molarMass", p0.M, 10, 400)); setCf(cf0); };
  const H = 200;

  if (mode === "percent") {
    const comp = percentComposition(cf);
    const Mf = molarMass(cf);
    const sx = scale(0, 100, 20, W - 20);
    let acc = 0;
    return (
      <SimShell
        subject="chemistry"
        title="Percent composition and empirical formulas"
        onReset={reset}
        visual={
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Percent by mass in ${subs(cf)}: ${comp.map((c) => `${c.el} ${fmt(c.pct, 2)}%`).join(", ")}.`} className="block h-auto w-full select-none">
            <text x={W / 2} y={34} textAnchor="middle" fontSize="24" fontWeight={700} fill="var(--ink)" fontFamily="var(--font-display)">{subs(cf)}</text>
            <text x={W / 2} y={56} textAnchor="middle" fontSize="12" fill="var(--muted)">molar mass {fmt(Mf, 2)} g/mol</text>
            {comp.map((c, i) => { const x = sx(acc); acc += c.pct; const w = sx(acc) - x; return (
              <g key={c.el}>
                <rect x={x} y={72} width={Math.max(0, w - 1)} height={46} rx={4} fill={elFill(c.el, i)} />
                {w > 40 && <text x={x + w / 2} y={100} textAnchor="middle" fontSize="12" fontWeight={700} fill="#fff">{c.el}</text>}
              </g>
            ); })}
            {comp.map((c, i) => <text key={c.el} x={20} y={142 + i * 16} fontSize="12" fill="var(--ink)">{c.el}: {c.n} × {fmt(ATOMIC_MASS[c.el], 2)} = {fmt(c.mass, 2)} g → {fmt(c.mass, 2)} / {fmt(Mf, 2)} = {fmt(c.pct, 2)}%</text>)}
          </svg>
        }
        controls={
          <>
            <Segmented label="Direction" value={mode} options={[{ value: "data", label: "Lab data → formula" }, { value: "percent", label: "Formula → percent" }]} onChange={setMode} />
            <Select label="Compound" value={cf} options={COMP_FORMULAS.map((x) => ({ value: x, label: subs(x) }))} onChange={setCf} />
          </>
        }
        readouts={comp.map((c, i) => ({ label: `% ${c.el}`, value: `${fmt(c.pct, 2)}%`, emphasis: i === 0 }))}
        assumptions={[
          "% element = (mass of that element in one mole) ÷ (molar mass) × 100%. The percents add to 100%.",
          "Percent composition depends only on the formula, never on the sample size (law of definite proportions).",
        ]}
      />
    );
  }

  const els = preset.els;
  const last = 100 - pcts.reduce((a, b) => a + b, 0);
  const all = [...pcts, Math.max(0, last)];
  const emp = empirical(els, all);
  const mol = emp ? molecularFromEmpirical(emp, M) : null;
  const setPct = (i: number, v: number) => setPcts((p) => p.map((x, k) => (k === i ? Math.min(v, 100 - p.reduce((s, y, j) => (j === i ? s : s + y), 0)) : x)));
  const totalAtoms = mol && emp ? emp.subs.reduce((a, b) => a + b, 0) * mol.n : 0;
  const atomsRow = mol && emp ? emp.rows.flatMap((r, i) => Array.from({ length: Math.min(24, emp.subs[i] * mol.n) }, () => r.el)) : [];
  const nRows = atomsRow.length > 12 ? 2 : 1, nCols = Math.ceil(atomsRow.length / nRows);
  const per = Math.min(16, (W - 40) / Math.max(1, nCols) / 2.2);
  return (
    <SimShell
      subject="chemistry"
      title="Percent composition and empirical formulas"
      onReset={reset}
      visual={
        <div className="p-3 sm:p-4">
          <svg viewBox={`0 0 ${W} 120`} role="img" aria-label={emp ? `Empirical formula ${emp.formula}; molecular formula ${mol!.formula} (molar mass ${fmt(M, 1)} is ${fmt(mol!.ratio, 2)} times ${fmt(emp.M, 2)}).` : "No data"} className="block h-auto w-full select-none">
            <text x={W / 2} y={22} textAnchor="middle" fontSize="14" fill="var(--muted)">Empirical <tspan fontWeight={700} fill="var(--ink)">{emp?.formula}</tspan> ({fmt(emp?.M ?? NaN, 2)} g/mol) × {mol?.n} = molecular <tspan fontWeight={700} fill="var(--ink)">{mol?.formula}</tspan></text>
            {atomsRow.map((el, i) => { const row = Math.floor(i / nCols), col = i % nCols; const x = W / 2 + (col - (nCols - 1) / 2) * per * 2.2, y = nRows === 1 ? 64 : 48 + row * 34; return <g key={i}><circle cx={x} cy={y} r={per} fill={elFill(el, els.indexOf(el))} stroke="var(--ink)" strokeOpacity={0.3} />{per > 9 && <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fontWeight={700} fill="#fff">{el}</text>}</g>; })}
            <text x={W / 2} y={110} textAnchor="middle" fontSize="12" fill="var(--muted)">atoms in one molecule{totalAtoms > atomsRow.length ? ` (${atomsRow.length} of ${totalAtoms} shown)` : ""}</text>
          </svg>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full text-sm tabular-nums">
              <thead><tr className="text-left text-xs text-muted"><th className="py-1 pr-2">Element</th><th className="pr-2">Mass in 100 g</th><th className="pr-2">÷ molar mass</th><th className="pr-2">÷ smallest</th><th>× {emp?.k ?? 1}</th></tr></thead>
              <tbody>
                {emp?.rows.map((r) => (
                  <tr key={r.el} className="border-t border-line">
                    <td className="py-1.5 pr-2 font-semibold">{r.el}</td>
                    <td className="pr-2">{fmt(r.g, 1)} g</td>
                    <td className="pr-2">{fmt(r.mol, 3)} mol</td>
                    <td className="pr-2">{fmt(r.ratio, 2)}</td>
                    <td className="whitespace-nowrap font-semibold">{fmt(r.scaled, 2)} → {r.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {emp && !emp.clean && <p className="mt-2 text-sm font-semibold text-warning">These ratios aren't close to simple whole numbers: real data rounding, or a wrong percentage?</p>}
        </div>
      }
      controls={
        <>
          <Segmented label="Direction" value={mode} options={[{ value: "data", label: "Lab data → formula" }, { value: "percent", label: "Formula → percent" }]} onChange={setMode} />
          <Select label="Lab data" value={pid} options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} onChange={choose} />
          {pcts.map((p, i) => <Slider key={`${pid}${i}`} label={`% ${els[i]} by mass`} value={p} min={0} max={100} step={0.1} unit="%" format={(v) => fmt(v, 1)} onChange={(v) => setPct(i, v)} />)}
          <p className="text-sm text-muted">% {els[els.length - 1]} (the rest): <strong className="text-ink">{fmt(Math.max(0, last), 1)}%</strong></p>
          <Slider label="Measured molar mass" value={M} min={10} max={400} step={0.1} unit="g/mol" format={(v) => fmt(v, 1)} onChange={setM} />
        </>
      }
      readouts={[
        { label: "Empirical formula", value: emp?.formula ?? "—", emphasis: true },
        { label: "Empirical formula mass", value: `${fmt(emp?.M ?? NaN, 2)} g/mol` },
        { label: "Molar mass ÷ empirical", value: mol ? fmt(mol.ratio, 2) : "—" },
        { label: "Molecular formula", value: mol ? `${mol.formula}${mol.close ? "" : " (?)"}` : "—" },
      ]}
      assumptions={[
        "Assume a 100 g sample, so each percent becomes grams; divide by atomic mass for moles; divide by the smallest number of moles.",
        "If a ratio ends near .5, .33 or .25, multiply every ratio by 2, 3 or 4. The sim uses the smallest multiplier (up to 8) that brings every ratio within 0.1 of a whole number.",
        "Molecular formula = empirical formula × n, where n = molar mass ÷ empirical formula mass, rounded to a whole number. A (?) means n is not close to a whole number.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Composition of a two-component mixture
// ---------------------------------------------------------------------------

export const MIXTURES = [
  { id: "nacl-kcl", A: "NaCl", B: "KCl", measured: "chlorine", short: "Cl", pA: (100 * ATOMIC_MASS.Cl) / molarMass("NaCl"), pB: (100 * ATOMIC_MASS.Cl) / molarMass("KCl"), how: "chlorine found by elemental analysis" },
  { id: "limestone", A: "CaCO3", B: "SiO2", measured: "CO₂ released on heating", short: "CO₂", pA: (100 * molarMass("CO2")) / molarMass("CaCO3"), pB: 0, how: "mass lost as CO₂ when the sample is heated (CaCO₃ → CaO + CO₂; sand doesn't react)" },
  { id: "iron-oxides", A: "FeO", B: "Fe2O3", measured: "iron", short: "Fe", pA: (100 * ATOMIC_MASS.Fe) / molarMass("FeO"), pB: (100 * 2 * ATOMIC_MASS.Fe) / molarMass("Fe2O3"), how: "iron found by elemental analysis" },
];

/** Measured percent for a mixture with mass fraction x of A: a mass-weighted average of the pure values. */
export const mixturePercent = (x: number, pA: number, pB: number) => x * pA + (1 - x) * pB;
/** Solve for the mass fraction of A from a measured percent. */
export const solveFraction = (measured: number, pA: number, pB: number) => (measured - pB) / (pA - pB);

export function MixtureComposition({ params }: SimProps) {
  const m0 = MIXTURES.find((m) => m.id === params?.mixture)?.id ?? "nacl-kcl";
  const s0 = num(params, "sampleMass", 10, 1, 20);
  const x0 = num(params, "percentA", 56.8, 0, 100);
  const [mid, setMid] = useState(m0);
  const [mass, setMass] = useState(s0);
  const [xA, setXA] = useState(x0);
  const [mystery, setMystery] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const mix = MIXTURES.find((m) => m.id === mid)!;
  const truth = mystery ?? xA;
  const measuredPct = mixturePercent(truth / 100, mix.pA, mix.pB);
  const guessPct = mixturePercent(xA / 100, mix.pA, mix.pB);
  const solved = 100 * solveFraction(measuredPct, mix.pA, mix.pB);
  const H = 290;
  const yLo = Math.max(0, Math.floor((Math.min(mix.pA, mix.pB) - 5) / 5) * 5), yHi = Math.min(100, Math.ceil((Math.max(mix.pA, mix.pB) + 5) / 5) * 5);
  const sx = scale(0, 100, 56, W - 24), sy = scale(yLo, yHi, 200, 24);
  const hidden = mystery !== null && !reveal;
  const mA = (mass * truth) / 100, mB = mass - mA;
  const elemMass = (mass * measuredPct) / 100;
  const close = mystery !== null && Math.abs(guessPct - measuredPct) < 0.25;
  const bx = scale(0, mass, 56, W - 24);
  return (
    <SimShell
      subject="chemistry"
      title="What's in the mixture?"
      onReset={() => { setMid(m0); setMass(s0); setXA(x0); setMystery(null); setReveal(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mixture of ${mix.A} and ${mix.B}. Measured ${mix.measured}: ${fmt(measuredPct, 2)}% of the sample. The line runs from pure ${mix.B} (${fmt(mix.pB, 2)}%) to pure ${mix.A} (${fmt(mix.pA, 2)}%).${hidden ? "" : ` The sample is ${fmt(truth, 1)}% ${mix.A}.`}`} className="block h-auto w-full select-none">
          <line x1={sx(0)} y1={sy(yLo)} x2={sx(100)} y2={sy(yLo)} stroke="var(--muted)" />
          <line x1={sx(0)} y1={sy(yLo)} x2={sx(0)} y2={sy(yHi)} stroke="var(--muted)" />
          {[0, 25, 50, 75, 100].map((v) => <text key={v} x={sx(v)} y={sy(yLo) + 15} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}%</text>)}
          {Array.from({ length: Math.floor((yHi - yLo) / 5) + 1 }, (_, i) => yLo + i * 5).filter((v, _i, a) => a.length <= 8 || v % 10 === 0).map((v) => <text key={v} x={sx(0) - 6} y={sy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}%</text>)}
          <text x={sx(50)} y={sy(yLo) + 30} textAnchor="middle" fontSize="11" fill="var(--muted)">mass percent {subs(mix.A)} in the mixture</text>
          <text x={14} y={16} fontSize="11" fill="var(--muted)">% {mix.short} by mass</text>
          <line x1={sx(0)} y1={sy(mix.pB)} x2={sx(100)} y2={sy(mix.pA)} stroke="var(--chem)" strokeWidth={3} />
          <text x={sx(0) + 4} y={sy(mix.pB) + (mix.pB < mix.pA ? 16 : -8)} fontSize="11" fill="var(--chem)">pure {subs(mix.B)}: {fmt(mix.pB, 2)}%</text>
          <text x={sx(100) - 4} y={sy(mix.pA) + (mix.pB < mix.pA ? -8 : 16)} textAnchor="end" fontSize="11" fill="var(--chem)">pure {subs(mix.A)}: {fmt(mix.pA, 2)}%</text>
          <line x1={sx(0)} y1={sy(measuredPct)} x2={sx(100)} y2={sy(measuredPct)} stroke="var(--primary)" strokeDasharray="5 4" />
          <text x={sx(100) - 4} y={sy(measuredPct) + (mix.pB < mix.pA ? 14 : -6)} textAnchor="end" fontSize="11" fontWeight={600} fill="var(--primary)">measured {fmt(measuredPct, 2)}%</text>
          {!hidden && <line x1={sx(truth)} y1={sy(measuredPct)} x2={sx(truth)} y2={sy(yLo)} stroke="var(--primary)" strokeDasharray="3 3" />}
          {!hidden && <circle cx={sx(truth)} cy={sy(measuredPct)} r={6} fill="var(--primary)" />}
          {mystery !== null && <circle cx={sx(xA)} cy={sy(guessPct)} r={6} fill="none" stroke={close ? "var(--success)" : "var(--warning)"} strokeWidth={3} />}
          <text x={56} y={242} fontSize="11" fill="var(--muted)">{fmt(mass, 2)} g sample{hidden ? " (composition hidden)" : ""}</text>
          <rect x={bx(0)} y={250} width={bx(mass) - bx(0)} height={26} rx={5} fill="var(--sunken)" />
          {!hidden && <rect x={bx(0)} y={250} width={bx(mA) - bx(0)} height={26} rx={5} fill="var(--chem)" opacity={0.75} />}
          {!hidden && bx(mA) - bx(0) > 70 && <text x={bx(0) + 6} y={267} fontSize="11" fontWeight={600} fill="#17233b">{subs(mix.A)} {fmt(mA, 2)} g</text>}
          {!hidden && bx(mass) - bx(mA) > 70 && <text x={bx(mass) - 6} y={267} textAnchor="end" fontSize="11" fontWeight={600} fill="var(--ink)">{subs(mix.B)} {fmt(mB, 2)} g</text>}
        </svg>
      }
      controls={
        <>
          <Select label="Mixture" value={mid} options={MIXTURES.map((m) => ({ value: m.id, label: `${subs(m.A)} + ${subs(m.B)} (measure ${m.short})` }))} onChange={(v) => { setMid(v); setMystery(null); setReveal(false); }} />
          <Slider label="Sample mass" value={mass} min={1} max={20} step={0.01} unit="g" onChange={setMass} />
          <Slider label={mystery !== null ? `Your guess: % ${subs(mix.A)}` : `% ${subs(mix.A)} by mass`} value={xA} min={0} max={100} step={0.1} unit="%" format={(v) => fmt(v, 1)} onChange={setXA} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => { setMystery(Math.round((10 + Math.random() * 80) * 10) / 10); setReveal(false); setXA(50); }}><Shuffle aria-hidden className="size-4" /> Mystery sample</Button>
            {mystery !== null && <Button variant="secondary" size="sm" aria-pressed={reveal} onClick={() => setReveal((r) => !r)}>{reveal ? "Hide answer" : "Show answer"}</Button>}
            {mystery !== null && <Button variant="ghost" size="sm" onClick={() => { setXA(mystery); setMystery(null); setReveal(false); }}>Back to free mode</Button>}
          </div>
          {mystery !== null && <p className="text-sm" aria-live="polite">{close ? <strong className="text-success">Your guess predicts {fmt(guessPct, 2)}% {mix.short}: it matches the measurement.</strong> : `Your guess predicts ${fmt(guessPct, 2)}% ${mix.short}; the lab measured ${fmt(measuredPct, 2)}%. Slide until the ring sits on the dashed line.`}</p>}
          <p className="text-xs text-muted">Measured: {mix.how}.</p>
        </>
      }
      readouts={[
        { label: `${mix.short} measured`, value: `${fmt(elemMass, 3)} g (${fmt(measuredPct, 2)}%)` },
        { label: `Pure ${subs(mix.A)} / ${subs(mix.B)}`, value: `${fmt(mix.pA, 2)}% / ${fmt(mix.pB, 2)}%` },
        { label: `% ${subs(mix.A)} = (meas − pB) ÷ (pA − pB)`, value: hidden ? "solve it" : `${fmt(solved, 1)}%`, emphasis: true },
        { label: `Mass of ${subs(mix.A)}`, value: hidden ? "?" : `${fmt(mA, 2)} g` },
      ]}
      assumptions={[
        "Each pure compound has a fixed mass percent of the measured element (law of definite proportions), computed from atomic masses.",
        "A mixture's measured percent is the mass-weighted average of the two pure values, so it lies on the straight line between them; reading the line backward gives the composition.",
        "Only the two named substances are present, and the measurement is exact. For limestone, the impurity (sand, SiO₂) gives off no gas.",
      ]}
    />
  );
}
