// Formulas and names (group c1): build an ionic compound by balancing charges,
// and name binary molecular compounds and acids.

import { useState } from "react";
import { Button, cx } from "../../ui";
import { num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { ANIONS, CATIONS, chargeSup, findIon, gcd, ionPart, ionRatio, ionicFormula, ionicName, sub, type Ion } from "./c1-chemdata";

const W = 480;

const Select = ({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) => (
  <label className="block text-sm font-semibold">
    {label}
    <select className="mt-1 block w-full rounded-md border border-line bg-surface p-2 font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

const ionLabel = (i: Ion) => `${i.sym}${chargeSup(i.charge)}`;

/** Why the ion has its charge, in words. */
export function chargeReason(i: Ion) {
  if (i.poly) return `${i.name} is a polyatomic ion: the group of atoms carries the ${i.charge > 0 ? "+" : "−"}${Math.abs(i.charge)} charge together and stays together in formulas.`;
  if (i.roman) return `${i.sym} is a transition metal that can form more than one ion, so the name gives its charge as a Roman numeral.`;
  if (i.group && i.charge > 0) return `${i.sym} is in group ${i.group}: it loses ${i.charge} electron${i.charge > 1 ? "s" : ""} to reach a noble-gas configuration.`;
  if (i.group && i.charge < 0) return `${i.sym} is in group ${i.group}: it gains ${-i.charge} electron${i.charge < -1 ? "s" : ""} to fill its outer shell (8 electrons).`;
  return `${i.sym} forms only the ${ionLabel(i)} ion.`;
}

// ---------------------------------------------------------------------------
// Ionic formula builder
// ---------------------------------------------------------------------------

export function IonicFormula({ params }: SimProps) {
  const c0 = findIon(CATIONS, String(params?.cation ?? "Al")).id;
  const a0 = findIon(ANIONS, String(params?.anion ?? "O")).id;
  const nc0 = num(params, "nCation", 1, 1, 6), na0 = num(params, "nAnion", 1, 1, 6);
  const [catId, setCat] = useState(c0);
  const [anId, setAn] = useState(a0);
  const [nc, setNc] = useState(nc0);
  const [na, setNa] = useState(na0);
  const cat = findIon(CATIONS, catId), an = findIon(ANIONS, anId);
  const plus = nc * cat.charge, minus = na * -an.charge, net = plus - minus;
  const balanced = net === 0;
  const lowest = balanced && gcd(nc, na) === 1;
  const ratio = ionRatio(cat, an);
  const formula = ionicFormula(cat, an);
  const yours = ionPart(cat, nc) + ionPart(an, na);
  const unit = 24; // px per unit of charge
  const total = Math.max(plus, minus);
  const sc = Math.min(1, (W - 60) / (total * unit));
  const u = unit * sc;
  const x0 = 30, H = 250;
  const tile = (n: number, q: number, y: number, fill: string, label: string, sign: string) => Array.from({ length: n }, (_, i) => (
    <g key={`${y}-${i}`}>
      <rect x={x0 + i * q * u + 1} y={y} width={q * u - 2} height={44} rx={8} fill={fill} />
      <text x={x0 + i * q * u + (q * u) / 2} y={y + 20} textAnchor="middle" fontSize={q * u > 40 ? 14 : 11} fontWeight={700} fill="#fff">{label}</text>
      <text x={x0 + i * q * u + (q * u) / 2} y={y + 36} textAnchor="middle" fontSize="11" fill="#fff">{sign.repeat(q)}</text>
    </g>
  ));
  return (
    <SimShell
      subject="chemistry"
      title="Build an ionic compound"
      onReset={() => { setCat(c0); setAn(a0); setNc(nc0); setNa(na0); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nc} ${ionLabel(cat)} ion${nc > 1 ? "s" : ""} give +${plus}; ${na} ${ionLabel(an)} ion${na > 1 ? "s" : ""} give −${minus}. ${balanced ? `Balanced: ${yours}${lowest ? "" : `, which reduces to ${formula}`}.` : `Net charge ${net > 0 ? "+" : ""}${net}: not balanced.`}`} className="block h-auto w-full select-none">
          <text x={x0} y={26} fontSize="12" fill="var(--muted)">positive charge: +{plus}</text>
          {tile(nc, cat.charge, 34, "var(--primary)", ionLabel(cat), "+")}
          <text x={x0} y={106} fontSize="12" fill="var(--muted)">negative charge: −{minus}</text>
          {tile(na, -an.charge, 114, "var(--danger)", ionLabel(an), "−")}
          {net !== 0 && <rect x={x0 + Math.min(plus, minus) * u} y={net > 0 ? 34 : 114} width={Math.abs(net) * u} height={44} rx={8} fill="none" stroke="var(--warning)" strokeWidth={3} strokeDasharray="6 4" />}
          <line x1={x0 + total * u} y1={28} x2={x0 + total * u} y2={166} stroke={balanced ? "var(--success)" : "var(--warning)"} strokeWidth={2} strokeDasharray={balanced ? undefined : "4 3"} />
          <text x={W / 2} y={208} textAnchor="middle" fontSize="30" fontWeight={700} fill={balanced ? "var(--ink)" : "var(--muted)"} fontFamily="var(--font-display)">{yours}</text>
          <text x={W / 2} y={236} textAnchor="middle" fontSize="13" fontWeight={600} fill={balanced ? (lowest ? "var(--success)" : "var(--warning)") : "var(--danger)"}>
            {balanced ? (lowest ? `Balanced: ${ionicName(cat, an)}` : `Balanced, but reduce to the lowest ratio: ${formula}`) : `Net charge ${net > 0 ? "+" : "−"}${Math.abs(net)}: add ${net > 0 ? "anions" : "cations"}`}
          </text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-2">
            <Select label="Cation" value={catId} options={CATIONS.map((c) => ({ value: c.id, label: `${ionLabel(c)} ${c.name}` }))} onChange={setCat} />
            <Select label="Anion" value={anId} options={ANIONS.map((a) => ({ value: a.id, label: `${ionLabel(a)} ${a.name}` }))} onChange={setAn} />
          </div>
          <Slider label={`Number of ${cat.sym} ions`} value={nc} min={1} max={6} step={1} onChange={setNc} />
          <Slider label={`Number of ${an.sym} ions`} value={na} min={1} max={6} step={1} onChange={setNa} />
          <Button variant="secondary" size="sm" onClick={() => { setNc(ratio.nCat); setNa(ratio.nAn); }}>Balance for me</Button>
          <p className="text-sm text-muted">{chargeReason(cat)} {chargeReason(an)}</p>
        </>
      }
      readouts={[
        { label: "Net charge", value: net === 0 ? "0" : `${net > 0 ? "+" : "−"}${Math.abs(net)}` },
        { label: "Charges", value: `${nc}(+${cat.charge}) + ${na}(−${-an.charge})` },
        { label: "Formula", value: balanced ? formula : "—", emphasis: true },
        { label: "Name", value: balanced ? ionicName(cat, an) : "—" },
      ]}
      assumptions={[
        "A formula unit of an ionic compound has zero net charge, written with the lowest whole-number ratio of ions; the cation comes first.",
        "Each tile's width is its charge, so the rows match exactly when the charges cancel.",
        "Polyatomic ions keep their own subscripts and get parentheses when more than one is needed, as in Ca₃(PO₄)₂. Metals with several possible charges take a Roman numeral, as in iron(III) oxide.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Molecular compounds and acids
// ---------------------------------------------------------------------------

export const PREFIX = ["", "mono", "di", "tri", "tetra", "penta", "hexa", "hepta", "octa", "nona", "deca"];
export const ROOTS: Record<string, string> = { O: "ox", F: "fluor", Cl: "chlor", Br: "brom", I: "iod", S: "sulf", N: "nitr", P: "phosph", C: "carb", Se: "selen", H: "hydr" };
export const NAME1: Record<string, string> = { B: "boron", C: "carbon", N: "nitrogen", P: "phosphorus", S: "sulfur", Si: "silicon", Xe: "xenon", Cl: "chlorine", Se: "selenium" };
const KNOWN = new Set(["CO", "CO2", "NO", "NO2", "N2O", "N2O3", "N2O4", "N2O5", "SO2", "SO3", "P4O10", "P4O6", "SF6", "SF4", "CCl4", "PCl3", "PCl5", "SiO2", "BF3", "BCl3", "XeF2", "XeF4", "XeF6", "CS2", "NF3", "ClF3", "ClO2", "Cl2O", "SiCl4", "PF5", "SeO2", "N2F2", "P2O5", "CF4", "SiF4", "Cl2O7", "NCl3", "PBr3", "SCl2", "S2Cl2", "CBr4", "IF5", "IF7", "BrF3", "BrF5"]);

/** Name a binary molecular compound: drop mono- on the first element, and the final a/o of a prefix before "oxide". */
export function molecularName(e1: string, n1: number, e2: string, n2: number) {
  const first = `${n1 === 1 ? "" : PREFIX[n1]}${NAME1[e1] ?? e1}`;
  let p2 = PREFIX[n2];
  const root = `${ROOTS[e2] ?? e2}ide`;
  if (/^o/.test(root) && /[ao]$/.test(p2)) p2 = p2.slice(0, -1);
  return { name: `${first} ${p2}${root}`, parts: { p1: n1 === 1 ? "" : PREFIX[n1], e1: NAME1[e1] ?? e1, p2, root } };
}

export const molecularFormula = (e1: string, n1: number, e2: string, n2: number) => `${e1}${sub(n1)}${e2}${sub(n2)}`;

export interface AcidAnion { id: string; sym: string; charge: number; anion: string; root: string; kind: "ide" | "ate" | "ite" }
export const ACID_ANIONS: AcidAnion[] = [
  { id: "Cl", sym: "Cl", charge: -1, anion: "chloride", root: "chlor", kind: "ide" },
  { id: "Br", sym: "Br", charge: -1, anion: "bromide", root: "brom", kind: "ide" },
  { id: "I", sym: "I", charge: -1, anion: "iodide", root: "iod", kind: "ide" },
  { id: "F", sym: "F", charge: -1, anion: "fluoride", root: "fluor", kind: "ide" },
  { id: "S", sym: "S", charge: -2, anion: "sulfide", root: "sulfur", kind: "ide" },
  { id: "CN", sym: "CN", charge: -1, anion: "cyanide", root: "cyan", kind: "ide" },
  { id: "NO3", sym: "NO₃", charge: -1, anion: "nitrate", root: "nitr", kind: "ate" },
  { id: "NO2", sym: "NO₂", charge: -1, anion: "nitrite", root: "nitr", kind: "ite" },
  { id: "SO4", sym: "SO₄", charge: -2, anion: "sulfate", root: "sulfur", kind: "ate" },
  { id: "SO3", sym: "SO₃", charge: -2, anion: "sulfite", root: "sulfur", kind: "ite" },
  { id: "PO4", sym: "PO₄", charge: -3, anion: "phosphate", root: "phosphor", kind: "ate" },
  { id: "CO3", sym: "CO₃", charge: -2, anion: "carbonate", root: "carbon", kind: "ate" },
  { id: "C2H3O2", sym: "C₂H₃O₂", charge: -1, anion: "acetate", root: "acet", kind: "ate" },
  { id: "ClO4", sym: "ClO₄", charge: -1, anion: "perchlorate", root: "perchlor", kind: "ate" },
  { id: "ClO3", sym: "ClO₃", charge: -1, anion: "chlorate", root: "chlor", kind: "ate" },
  { id: "ClO2", sym: "ClO₂", charge: -1, anion: "chlorite", root: "chlor", kind: "ite" },
  { id: "ClO", sym: "ClO", charge: -1, anion: "hypochlorite", root: "hypochlor", kind: "ite" },
];

/** -ide → hydro-…-ic acid; -ate → -ic acid; -ite → -ous acid. */
export function acidName(a: AcidAnion) {
  if (a.kind === "ide") return `hydro${a.root}ic acid`;
  return `${a.root}${a.kind === "ate" ? "ic" : "ous"} acid`;
}
export const acidFormula = (a: AcidAnion) => `H${sub(-a.charge)}${a.sym}`;

const ELS1 = ["B", "C", "N", "P", "S", "Si", "Se", "Xe", "Cl"];
const ELS2 = ["O", "F", "Cl", "Br", "I", "S", "N"];
const KIND_RULE: Record<AcidAnion["kind"], string> = { ide: "-ide → hydro- … -ic acid", ate: "-ate → -ic acid", ite: "-ite → -ous acid" };

export function MolecularAcidNamer({ params }: SimProps) {
  const mode0 = params?.mode === "acid" ? "acid" : "molecular";
  const e10 = ELS1.includes(String(params?.first)) ? String(params?.first) : "N";
  const e20 = ELS2.includes(String(params?.second)) ? String(params?.second) : "O";
  const n10 = num(params, "n1", 2, 1, 10), n20 = num(params, "n2", 5, 1, 10);
  const acid0 = ACID_ANIONS.find((a) => a.id === params?.anion)?.id ?? "NO3";
  const [mode, setMode] = useState<"molecular" | "acid">(mode0);
  const [e1, setE1] = useState(e10);
  const [e2, setE2] = useState(e20);
  const [n1, setN1] = useState(n10);
  const [n2, setN2] = useState(n20);
  const [acidId, setAcid] = useState(acid0);
  const H = 250;
  const reset = () => { setMode(mode0); setE1(e10); setE2(e20); setN1(n10); setN2(n20); setAcid(acid0); };

  if (mode === "molecular") {
    const { name, parts } = molecularName(e1, n1, e2, n2);
    const formula = molecularFormula(e1, n1, e2, n2);
    const known = KNOWN.has(`${e1}${n1 === 1 ? "" : n1}${e2}${n2 === 1 ? "" : n2}`);
    const same = e1 === e2;
    const atom = (el: string, i: number, n: number, x0: number, color: string) => {
      const cols = Math.min(n, 5), row = Math.floor(i / 5), col = i % 5;
      return <g key={`${el}${i}${x0}`}><circle cx={x0 + col * 34 - ((cols - 1) * 34) / 2} cy={70 + row * 34} r={15} fill={color} /><text x={x0 + col * 34 - ((cols - 1) * 34) / 2} y={75} dy={row * 34} textAnchor="middle" fontSize="12" fontWeight={700} fill="#fff">{el}</text></g>;
    };
    return (
      <SimShell
        subject="chemistry"
        title="Name molecular compounds and acids"
        onReset={reset}
        visual={
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${formula}: ${n1} ${NAME1[e1]} atom${n1 > 1 ? "s" : ""} and ${n2} ${e2} atom${n2 > 1 ? "s" : ""}. Name: ${name}.`} className="block h-auto w-full select-none">
            {Array.from({ length: n1 }, (_, i) => atom(e1, i, n1, 125, "var(--primary)"))}
            {Array.from({ length: n2 }, (_, i) => atom(e2, i, n2, 355, "var(--danger)"))}
            <text x={125} y={30} textAnchor="middle" fontSize="13" fontWeight={600} fill="var(--primary)">{n1} × {e1} → {parts.p1 ? `${parts.p1}-` : "(no mono-)"}</text>
            <text x={355} y={30} textAnchor="middle" fontSize="13" fontWeight={600} fill="var(--danger)">{n2} × {e2} → {PREFIX[n2]}-</text>
            <text x={W / 2} y={180} textAnchor="middle" fontSize="30" fontWeight={700} fill="var(--ink)" fontFamily="var(--font-display)">{formula}</text>
            <text x={W / 2} y={216} textAnchor="middle" fontSize="18" fontWeight={600}>
              <tspan fill="var(--primary)">{parts.p1}</tspan><tspan fill="var(--ink)">{parts.e1} </tspan><tspan fill="var(--danger)">{parts.p2}</tspan><tspan fill="var(--ink)">{parts.root}</tspan>
            </text>
          </svg>
        }
        controls={
          <>
            <Segmented label="Kind of compound" value={mode} options={[{ value: "molecular", label: "Molecular (two nonmetals)" }, { value: "acid", label: "Acid" }]} onChange={setMode} />
            <div className="grid grid-cols-2 gap-2">
              <Select label="First element" value={e1} options={ELS1.map((e) => ({ value: e, label: `${e} ${NAME1[e]}` }))} onChange={setE1} />
              <Select label="Second element" value={e2} options={ELS2.map((e) => ({ value: e, label: `${e} ${ROOTS[e]}ide` }))} onChange={setE2} />
            </div>
            <Slider label={`${e1} atoms`} value={n1} min={1} max={10} step={1} onChange={setN1} />
            <Slider label={`${e2} atoms`} value={n2} min={1} max={10} step={1} onChange={setN2} />
          </>
        }
        readouts={[
          { label: "Formula", value: formula },
          { label: "Name", value: same ? "pick two different elements" : name, emphasis: true },
          { label: "Prefixes", value: `${n1} = ${PREFIX[n1]}, ${n2} = ${PREFIX[n2]}` },
          { label: "Real compound?", value: known ? "Yes, a known compound" : "Not a common compound" },
        ]}
        assumptions={[
          "Prefixes: 1 mono, 2 di, 3 tri, 4 tetra, 5 penta, 6 hexa, 7 hepta, 8 octa, 9 nona, 10 deca. Mono- is dropped on the first element.",
          "The second element takes its root plus -ide. A prefix ending in a or o drops that vowel before 'oxide' (monoxide, pentoxide, decoxide).",
          "Prefixes are only for molecular compounds of two nonmetals; ionic compounds never use them. The rule names any formula, but not every formula is a real substance.",
        ]}
      />
    );
  }

  const a = ACID_ANIONS.find((x) => x.id === acidId)!;
  const nH = -a.charge;
  const anionSuffix = a.anion.slice(-3);
  const acid = acidName(a);
  const acidSuffix = a.kind === "ite" ? "ous acid" : "ic acid";
  return (
    <SimShell
      subject="chemistry"
      title="Name molecular compounds and acids"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nH} H⁺ ion${nH > 1 ? "s" : ""} plus the ${a.anion} ion make ${acidFormula(a)}, ${acid}. Rule: ${KIND_RULE[a.kind]}.`} className="block h-auto w-full select-none">
          {Array.from({ length: nH }, (_, i) => <g key={i}><circle cx={60 + i * 40} cy={70} r={16} fill="var(--surface)" stroke="var(--ink)" strokeOpacity={0.4} /><text x={60 + i * 40} y={75} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--ink)">H⁺</text></g>)}
          <text x={60 + nH * 40} y={76} fontSize="22" fill="var(--muted)">+</text>
          <rect x={100 + nH * 40} y={46} width={Math.max(90, a.sym.length * 18 + 30)} height={48} rx={24} fill="var(--danger)" />
          <text x={100 + nH * 40 + Math.max(90, a.sym.length * 18 + 30) / 2} y={77} textAnchor="middle" fontSize="18" fontWeight={700} fill="#fff">{a.sym}{chargeSup(a.charge)}</text>
          <text x={W / 2} y={130} textAnchor="middle" fontSize="16">
            <tspan fill="var(--ink)">{a.anion.slice(0, -3)}</tspan><tspan fill="var(--chem)" fontWeight={700}>{anionSuffix}</tspan>
            <tspan fill="var(--muted)">{"  →  "}</tspan>
            {a.kind === "ide" && <tspan fill="var(--chem)" fontWeight={700}>hydro</tspan>}<tspan fill="var(--ink)">{a.root}</tspan><tspan fill="var(--chem)" fontWeight={700}>{acidSuffix}</tspan>
          </text>
          <text x={W / 2} y={184} textAnchor="middle" fontSize="32" fontWeight={700} fill="var(--ink)" fontFamily="var(--font-display)">{acidFormula(a)}</text>
          <text x={W / 2} y={220} textAnchor="middle" fontSize="13" fill="var(--muted)">{nH} H⁺ cancel{nH === 1 ? "s" : ""} the {a.charge}{" "}charge · rule: {KIND_RULE[a.kind]}</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Kind of compound" value={mode} options={[{ value: "molecular", label: "Molecular (two nonmetals)" }, { value: "acid", label: "Acid" }]} onChange={setMode} />
          <Select label="Anion" value={acidId} options={ACID_ANIONS.map((x) => ({ value: x.id, label: `${x.sym}${chargeSup(x.charge)} ${x.anion}` }))} onChange={setAcid} />
          <div className="flex flex-wrap gap-1" role="group" aria-label="Jump to an example of each rule">
            {(["ide", "ate", "ite"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={a.kind === k} onClick={() => setAcid(ACID_ANIONS.find((x) => x.kind === k && (k !== "ide" || x.id === "Cl") && (k !== "ate" || x.id === "SO4") && (k !== "ite" || x.id === "SO3"))!.id)}
                className={cx("min-h-8 rounded-md border px-2.5 text-sm font-semibold", a.kind === k ? "border-chem bg-chem-soft" : "border-line bg-surface hover:bg-sunken")}>-{k} anion</button>
            ))}
          </div>
        </>
      }
      readouts={[
        { label: "Anion", value: `${a.anion}, ${a.sym}${chargeSup(a.charge)}` },
        { label: "Formula", value: acidFormula(a) },
        { label: "Acid name", value: acid, emphasis: true },
        { label: "Rule", value: KIND_RULE[a.kind] },
      ]}
      assumptions={[
        "An acid here is a compound of hydrogen ions with an anion, dissolved in water. Enough H⁺ ions are added to cancel the anion's charge.",
        "Binary acids (anion ending in -ide) are named hydro- + root + -ic acid. Oxyacids keep no hydro-: -ate anions give -ic acids and -ite anions give -ous acids.",
        "Some roots change slightly: sulfate → sulfuric, phosphate → phosphoric.",
      ]}
    />
  );
}
