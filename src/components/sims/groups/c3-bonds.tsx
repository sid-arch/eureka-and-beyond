// Group c3: bond polarity on the electronegativity continuum, and the bond potential-energy curve.
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { opt, Select, W } from "./c3-common";

// ---------------------------------------------------------------------------
// Bond polarity
// ---------------------------------------------------------------------------

/** Pauling electronegativities. */
export const EN: Record<string, number> = {
  H: 2.2, Li: 0.98, Na: 0.93, K: 0.82, Mg: 1.31, Ca: 1.0, Al: 1.61, Fe: 1.83, Cu: 1.9, Zn: 1.65,
  C: 2.55, Si: 1.9, N: 3.04, P: 2.19, O: 3.44, S: 2.58, F: 3.98, Cl: 3.16, Br: 2.96, I: 2.66,
};
const METALS = new Set(["Li", "Na", "K", "Mg", "Ca", "Al", "Fe", "Cu", "Zn"]);
const ELEMENTS = Object.keys(EN);
export type BondType = "nonpolar covalent" | "polar covalent" | "ionic" | "metallic";

export function classifyBond(a: string, b: string) {
  const d = Math.abs((EN[a] ?? 2) - (EN[b] ?? 2));
  const ionicPct = 100 * (1 - Math.exp(-(d * d) / 4)); // Pauling's estimate of ionic character
  let type: BondType;
  if (METALS.has(a) && METALS.has(b)) type = "metallic";
  else if (d < 0.4) type = "nonpolar covalent";
  else if (d < 1.8) type = "polar covalent";
  else type = "ionic";
  return { d, ionicPct, type };
}

export function BondPolarity({ params }: SimProps) {
  const initA = opt(params, "a", ELEMENTS, "H");
  const initB = opt(params, "b", ELEMENTS, "Cl");
  const [a, setA] = useState(initA);
  const [b, setB] = useState(initB);
  const { d, ionicPct, type } = classifyBond(a, b);
  const ea = EN[a], eb = EN[b];
  const neg = ea > eb ? "a" : eb > ea ? "b" : null; // which atom is δ−
  const H = 270;
  const ax = 170, bx = 310, cy = 105;
  const shift = Math.min(1, d / 2.4) * 55 * (neg === "a" ? -1 : 1);
  const bar = scale(0, 3.3, 30, W - 30);
  const zones = [
    { from: 0, to: 0.4, label: "nonpolar", color: "var(--physics)" },
    { from: 0.4, to: 1.8, label: "polar covalent", color: "var(--math)" },
    { from: 1.8, to: 3.3, label: "ionic", color: "var(--chem)" },
  ];
  const label = (s: string, x: number, y: number, small = false) => <text x={x} y={y} textAnchor="middle" fontSize={small ? 13 : 20} fontWeight={700} fill="var(--ink)">{s}</text>;
  let pic;
  if (type === "metallic") {
    const dots = Array.from({ length: 22 }, (_, i) => ({ x: 120 + ((i * 47) % 240), y: 55 + ((i * 29) % 100) }));
    pic = (
      <g>
        <rect x={110} y={40} width={260} height={130} rx={12} fill="var(--math)" opacity={0.12} />
        {[0, 1, 2, 3].map((c) => [0, 1].map((r) => {
          const el = (c + r) % 2 ? b : a;
          return <g key={`${c}${r}`}><circle cx={150 + c * 60} cy={80 + r * 55} r={20} fill="var(--physics)" opacity={0.85} />{label(`${el}⁺`, 150 + c * 60, 85 + r * 55, true)}</g>;
        }))}
        {dots.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3} fill="var(--math)" />)}
        <text x={W / 2} y={190} textAnchor="middle" fontSize="13" fill="var(--muted)">cations in a sea of delocalized electrons</text>
      </g>
    );
  } else if (type === "ionic") {
    const cat = neg === "a" ? b : a, an = neg === "a" ? a : b;
    pic = (
      <g>
        <circle cx={ax} cy={cy} r={30} fill="var(--physics)" opacity={0.85} />
        <circle cx={bx + 10} cy={cy} r={46} fill="var(--chem)" opacity={0.85} />
        {label(`${cat}`, ax, cy + 7)}
        {label(`${an}`, bx + 10, cy + 7)}
        <text x={ax} y={cy - 40} textAnchor="middle" fontSize="18" fontWeight={700} fill="var(--physics)">+</text>
        <text x={bx + 10} y={cy - 56} textAnchor="middle" fontSize="20" fontWeight={700} fill="var(--chem)">−</text>
        <path d={`M${ax + 18},${cy + 42} Q${(ax + bx) / 2},${cy + 80} ${bx - 18},${cy + 50}`} fill="none" stroke="var(--math)" strokeWidth={2} markerEnd="url(#c3arrow)" />
        <text x={(ax + bx) / 2} y={cy + 92} textAnchor="middle" fontSize="12" fill="var(--muted)">electron transferred: ions held by attraction</text>
      </g>
    );
  } else {
    const mid = (ax + bx) / 2 + shift;
    pic = (
      <g>
        <ellipse cx={mid} cy={cy} rx={150 - Math.abs(shift) * 0.4} ry={52} fill="var(--math)" opacity={0.12} />
        <ellipse cx={mid + shift * 0.5} cy={cy} rx={70} ry={42} fill="var(--math)" opacity={0.18} />
        <circle cx={ax} cy={cy} r={30} fill="var(--physics)" opacity={0.85} />
        <circle cx={bx} cy={cy} r={30} fill="var(--physics)" opacity={0.85} />
        {label(a, ax, cy + 7)}
        {label(b, bx, cy + 7)}
        {neg && <>
          <text x={neg === "a" ? ax : bx} y={cy - 44} textAnchor="middle" fontSize="15" fontWeight={700} fill="var(--chem)">δ−</text>
          <text x={neg === "a" ? bx : ax} y={cy - 44} textAnchor="middle" fontSize="15" fontWeight={700} fill="var(--physics)">δ+</text>
          {type === "polar covalent" && (() => {
            const from = neg === "a" ? bx : ax, to = neg === "a" ? ax : bx, y = cy + 62;
            return <g stroke="var(--ink)" strokeWidth={2}>
              <line x1={from} y1={y} x2={to} y2={y} markerEnd="url(#c3arrow)" />
              <line x1={from + (to > from ? 10 : -10)} y1={y - 7} x2={from + (to > from ? 10 : -10)} y2={y + 7} />
            </g>;
          })()}
        </>}
        <text x={W / 2} y={cy + 92} textAnchor="middle" fontSize="12" fill="var(--muted)">{neg ? "shared electron density pulled toward the more electronegative atom" : "electrons shared equally"}</text>
      </g>
    );
  }
  return (
    <SimShell
      subject="chemistry"
      title="Bond polarity and the electronegativity continuum"
      onReset={() => { setA(initA); setB(initB); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${a}–${b} bond: electronegativities ${ea} and ${eb}, difference ${fmt(d, 2)}, classified as ${type}.`} className="block h-auto w-full select-none">
          <defs>
            <marker id="c3arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" /></marker>
          </defs>
          {pic}
          {zones.map((z) => (
            <g key={z.label}>
              <rect x={bar(z.from)} y={222} width={bar(z.to) - bar(z.from)} height={14} fill={z.color} opacity={0.35} />
              <text x={(bar(z.from) + bar(z.to)) / 2} y={216} textAnchor="middle" fontSize="12" fill="var(--muted)">{z.label}</text>
            </g>
          ))}
          {[0, 1, 2, 3].map((t) => <text key={t} x={bar(t)} y={252} textAnchor="middle" fontSize="11" fill="var(--muted)">{t}</text>)}
          <text x={W - 30} y={266} textAnchor="end" fontSize="11" fill="var(--muted)">Δχ (electronegativity difference)</text>
          {type !== "metallic" && <polygon points={`${bar(d)},236 ${bar(d) - 7},248 ${bar(d) + 7},248`} transform={`translate(0 -14)`} fill="var(--ink)" />}
        </svg>
      }
      controls={
        <div className="grid grid-cols-2 gap-3">
          <Select label="Atom 1" value={a} options={ELEMENTS.map((e) => ({ value: e, label: `${e} (χ ${EN[e]})` }))} onChange={setA} />
          <Select label="Atom 2" value={b} options={ELEMENTS.map((e) => ({ value: e, label: `${e} (χ ${EN[e]})` }))} onChange={setB} />
        </div>
      }
      readouts={[
        { label: "Δχ", value: fmt(d, 2), emphasis: true },
        { label: "Bond type", value: type },
        { label: "Partial negative end", value: type === "metallic" ? "none (delocalized)" : neg ? (neg === "a" ? a : b) : "neither" },
        { label: "Ionic character (Pauling)", value: type === "metallic" ? "—" : `${fmt(ionicPct, 0)}%` },
      ]}
      assumptions={[
        "Pauling electronegativities. Cut-offs used here: Δχ below 0.4 nonpolar, 0.4 to 1.8 polar covalent, above 1.8 mostly ionic; two metals bond metallically.",
        "The cut-offs are conventions: bond character is a continuum, and some metal–nonmetal pairs (such as Al–Cl) are largely covalent.",
        "Ionic character estimate: 1 − exp(−Δχ²/4) (Pauling). The pictures are schematic, not to scale.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Bond potential-energy curve
// ---------------------------------------------------------------------------

const NA = 6.022e23;
/** Covalent bonds: length re (pm), energy D (kJ/mol), force constant k (N/m). */
export const BONDS: Record<string, { name: string; re: number; D: number; k: number }> = {
  H2: { name: "H–H", re: 74, D: 436, k: 575 },
  HF: { name: "H–F", re: 92, D: 567, k: 966 },
  HCl: { name: "H–Cl", re: 127, D: 431, k: 516 },
  HBr: { name: "H–Br", re: 141, D: 366, k: 412 },
  HI: { name: "H–I", re: 161, D: 299, k: 314 },
  Cl2: { name: "Cl–Cl", re: 199, D: 242, k: 323 },
  I2: { name: "I–I", re: 267, D: 151, k: 172 },
  CC: { name: "C–C", re: 154, D: 347, k: 450 },
  CdC: { name: "C=C", re: 134, D: 614, k: 950 },
  CtC: { name: "C≡C", re: 120, D: 839, k: 1600 },
  O2: { name: "O=O", re: 121, D: 498, k: 1177 },
  N2: { name: "N≡N", re: 110, D: 945, k: 2294 },
};
/** Ion pairs: charges and ionic radii (pm). */
export const IONS: Record<string, { name: string; q: [number, number]; r: [number, number] }> = {
  NaCl: { name: "Na⁺ Cl⁻", q: [1, -1], r: [102, 181] },
  NaF: { name: "Na⁺ F⁻", q: [1, -1], r: [102, 133] },
  KCl: { name: "K⁺ Cl⁻", q: [1, -1], r: [138, 181] },
  CaO: { name: "Ca²⁺ O²⁻", q: [2, -2], r: [100, 140] },
  MgO: { name: "Mg²⁺ O²⁻", q: [2, -2], r: [72, 140] },
};

/** Morse width parameter a (1/pm) from the force constant: a = √(k / 2D), D per molecule. */
export const morseA = (D: number, k: number) => Math.sqrt(k / (2 * ((D * 1000) / NA))) * 1e-12;
/** Morse potential in kJ/mol, zero for separated atoms. */
export const morse = (r: number, D: number, re: number, a: number) => D * ((1 - Math.exp(-a * (r - re))) ** 2 - 1);
const COUL = 138935; // kJ·pm/mol per unit charge product (1389.35 kJ·Å/mol)
const BORN_N = 9;
/** Ion-pair energy (kJ/mol, relative to separated ions): Coulomb attraction plus Born repulsion B/rⁿ with the minimum at r0. */
export function ionPair(r: number, q1q2: number, r0: number) {
  const B = (-COUL * q1q2 * r0 ** (BORN_N - 1)) / BORN_N;
  return (COUL * q1q2) / r + B / r ** BORN_N;
}

type BondMode = "covalent" | "ionic";

export function BondCurve({ params }: SimProps) {
  const init = {
    mode: opt<BondMode>(params, "mode", ["covalent", "ionic"], "covalent"),
    bond: opt(params, "bond", Object.keys(BONDS), "H2"),
    compare: opt(params, "compare", ["none", ...Object.keys(BONDS)], "none"),
    pair: opt(params, "pair", Object.keys(IONS), "NaCl"),
    pair2: opt(params, "pair2", ["none", ...Object.keys(IONS)], "MgO"),
  };
  const [mode, setMode] = useState(init.mode);
  const [bond, setBond] = useState(init.bond);
  const [compare, setCompare] = useState(init.compare);
  const [pair, setPair] = useState(init.pair);
  const [pair2, setPair2] = useState(init.pair2);
  const rMax = mode === "covalent" ? 400 : 600;
  const [r, setR] = useState(num(params, "r", 250, 40, 600));
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const curve = (key: string) => {
    if (mode === "covalent") {
      const b = BONDS[key];
      const a = morseA(b.D, b.k);
      return { name: b.name, re: b.re, D: b.D, E: (x: number) => morse(x, b.D, b.re, a) };
    }
    const p = IONS[key];
    const r0 = p.r[0] + p.r[1], q = p.q[0] * p.q[1];
    return { name: p.name, re: r0, D: -ionPair(r0, q, r0), E: (x: number) => ionPair(x, q, r0) };
  };
  const main = curve(mode === "covalent" ? bond : pair);
  const otherKey = mode === "covalent" ? compare : pair2;
  const other = otherKey !== "none" && otherKey !== (mode === "covalent" ? bond : pair) ? curve(otherKey) : null;
  const rr = Math.min(Math.max(r, 40), rMax);
  const H = 290;
  const depth = Math.max(main.D, other?.D ?? 0);
  const yMin = -depth * 1.15, yMax = depth * 0.7;
  const sx = scale(0, rMax, 52, W - 14), sy = scale(yMin, yMax, H - 34, 66);
  const path = (E: (x: number) => number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 300; i++) {
      const x = 20 + ((rMax - 20) * i) / 300;
      const e = E(x);
      if (e > yMax) continue;
      pts.push(`${pts.length ? "L" : "M"}${sx(x).toFixed(1)},${sy(e).toFixed(1)}`);
    }
    return pts.join("");
  };
  const mainPath = useMemo(() => path(main.E), [mode, bond, pair, rMax, depth]); // eslint-disable-line react-hooks/exhaustive-deps
  const E = main.E(rr);
  const h = 0.5;
  const force = -(main.E(rr + h) - main.E(rr - h)) / (2 * h); // positive = pushes apart
  const forceText = Math.abs(force) < depth * 0.002 ? "almost none" : force > 0 ? "repulsion (pushes apart)" : "attraction (pulls together)";
  const Eshown = Math.min(E, yMax);

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging.current || !svgRef.current) return;
    const box = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    setR(Math.round(Math.min(rMax, Math.max(40, sx.invert(x)))));
  };
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 2 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -2 : 0;
    if (d) { e.preventDefault(); setR((v) => Math.min(rMax, Math.max(40, v + d))); }
  };
  const atomY = 30;
  const bondName = main.name;
  return (
    <SimShell
      subject="chemistry"
      title="Bond potential-energy curve"
      onReset={() => { setMode(init.mode); setBond(init.bond); setCompare(init.compare); setPair(init.pair); setPair2(init.pair2); setR(250); }}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${bondName}: at ${fmt(rr, 0)} pm the potential energy is ${fmt(E, 0)} kJ/mol. Minimum at ${fmt(main.re, 0)} pm, depth ${fmt(main.D, 0)} kJ/mol.`}
          className="block h-auto w-full touch-none select-none" onPointerMove={onMove} onPointerUp={() => (dragging.current = false)} onPointerCancel={() => (dragging.current = false)}>
          <line x1={sx(0)} y1={sy(0)} x2={sx(rMax)} y2={sy(0)} stroke="var(--muted)" />
          <line x1={sx(0)} y1={sy(yMin)} x2={sx(0)} y2={sy(yMax)} stroke="var(--muted)" />
          <text x={sx(0) - 4} y={sy(0) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">0</text>
          <text x={sx(0) - 4} y={sy(-main.D) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">−{fmt(main.D, 0)}</text>
          {[100, 200, 300, 400, 500, 600].filter((t) => t <= rMax).map((t) => <text key={t} x={sx(t)} y={sy(0) - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{t}</text>)}
          <text x={W - 14} y={H - 6} textAnchor="end" fontSize="12" fill="var(--muted)">internuclear distance r (pm); energy in kJ/mol</text>
          {other && <path d={path(other.E)} fill="none" stroke="var(--math)" strokeWidth={2} strokeDasharray="6 4" />}
          {other && <text x={sx(other.re)} y={sy(-other.D) + 16} textAnchor="middle" fontSize="11" fill="var(--math)">{other.name}</text>}
          <line x1={sx(main.re)} y1={sy(-main.D)} x2={sx(main.re)} y2={sy(0)} stroke="var(--line)" strokeDasharray="3 3" />
          <line x1={sx(main.re) + 8} y1={sy(0)} x2={sx(main.re) + 8} y2={sy(-main.D)} stroke="var(--chem)" strokeWidth={1.5} />
          <text x={sx(main.re) + 12} y={sy(-main.D / 2)} fontSize="11" fill="var(--chem)">bond energy {fmt(main.D, 0)}</text>
          <text x={sx(main.re)} y={sy(-main.D) + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">bond length {fmt(main.re, 0)} pm</text>
          <path d={mainPath} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          {E <= yMax && <circle cx={sx(rr)} cy={sy(Eshown)} r={5} fill="var(--physics)" />}
          {/* the two atoms, drawn to the same distance scale along the top */}
          <circle cx={sx(0)} cy={atomY} r={12} fill="var(--physics)" opacity={0.85} />
          <line x1={sx(0)} y1={atomY} x2={sx(rr)} y2={atomY} stroke="var(--muted)" strokeDasharray="2 3" />
          {Math.abs(force) >= depth * 0.002 && (
            <line x1={sx(rr)} y1={atomY + 22} x2={sx(rr) + (force > 0 ? 28 : -28)} y2={atomY + 22} stroke="var(--danger)" strokeWidth={2.5} markerEnd="url(#c3arrowF)" />
          )}
          <defs><marker id="c3arrowF" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--danger)" /></marker></defs>
          <g tabIndex={0} role="slider" aria-label="Second atom: drag or use arrow keys to change the distance" aria-valuemin={40} aria-valuemax={rMax} aria-valuenow={rr} aria-valuetext={`${fmt(rr, 0)} pm`}
            className="cursor-grab outline-none [&:focus-visible>circle]:stroke-primary" onKeyDown={onKey}
            onPointerDown={(e) => { dragging.current = true; svgRef.current?.setPointerCapture(e.pointerId); }}>
            <circle cx={sx(rr)} cy={atomY} r={14} fill="var(--chem)" stroke="var(--surface)" strokeWidth={3} />
            <circle cx={sx(rr)} cy={atomY} r={26} fill="transparent" />
          </g>
          
        </svg>
      }
      controls={
        <>
          <Segmented label="Bond type" value={mode} options={[{ value: "covalent", label: "Covalent" }, { value: "ionic", label: "Ion pair" }]} onChange={(m) => { setMode(m); setR(m === "covalent" ? 250 : 400); }} />
          {mode === "covalent" ? (
            <div className="grid grid-cols-2 gap-3">
              <Select label="Bond" value={bond} options={Object.entries(BONDS).map(([k, b]) => ({ value: k, label: b.name }))} onChange={setBond} />
              <Select label="Compare with" value={compare} options={[{ value: "none", label: "None" }, ...Object.entries(BONDS).map(([k, b]) => ({ value: k, label: b.name }))]} onChange={setCompare} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Select label="Ion pair" value={pair} options={Object.entries(IONS).map(([k, p]) => ({ value: k, label: p.name }))} onChange={setPair} />
              <Select label="Compare with" value={pair2} options={[{ value: "none", label: "None" }, ...Object.entries(IONS).map(([k, p]) => ({ value: k, label: p.name }))]} onChange={setPair2} />
            </div>
          )}
          <Slider label="Distance between nuclei" value={rr} min={40} max={rMax} step={1} unit="pm" onChange={setR} />
        </>
      }
      readouts={[
        { label: "Potential energy at r", value: `${E > 9999 ? "> 9999" : fmt(E, 0)} kJ/mol`, emphasis: true },
        { label: "Net force on the atoms", value: forceText },
        { label: "Bond length", value: `${fmt(main.re, 0)} pm` },
        { label: "Bond energy", value: `${fmt(main.D, 0)} kJ/mol` },
      ]}
      assumptions={[
        "Covalent bonds use a Morse curve V = D[(1 − e^(−a(r − rₑ)))² − 1] with tabulated bond lengths, bond energies and force constants (C–C bond values are averages).",
        "Ion pairs use Coulomb's law, E = 1389 q₁q₂/r (kJ/mol, r in Å), plus a Born repulsion B/r⁹ placing the minimum at the sum of the ionic radii. Energies are relative to separated gaseous ions, not lattice energies.",
        "Energy is zero when the particles are far apart. The force is minus the slope of the curve: repulsive left of the minimum, attractive to its right.",
      ]}
    />
  );
}
