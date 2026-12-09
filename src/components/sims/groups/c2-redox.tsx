// Group c2 chemistry simulations: redox. Electrolysis with Faraday's law (current × time →
// mass deposited) and oxidation numbers with electron transfer in redox reactions.

import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { choice, PlayButton, rng, signed } from "./c2-common";

const W = 480;
export const FARADAY = 96485;

// ---------------------------------------------------------------------------
// Electrolysis and Faraday's law
// ---------------------------------------------------------------------------

export const PLATING: Record<string, { name: string; ion: string; z: number; M: number; cell: string; anode: string; color: string; molten?: boolean }> = {
  Cu: { name: "Copper", ion: "Cu²⁺", z: 2, M: 63.55, cell: "CuSO₄(aq)", anode: "O₂ (water is oxidized)", color: "#c46a2d" },
  Ag: { name: "Silver", ion: "Ag⁺", z: 1, M: 107.87, cell: "AgNO₃(aq)", anode: "O₂ (water is oxidized)", color: "#a9b1bd" },
  Ni: { name: "Nickel", ion: "Ni²⁺", z: 2, M: 58.69, cell: "NiSO₄(aq)", anode: "O₂ (water is oxidized)", color: "#8c8f7a" },
  Cr: { name: "Chromium", ion: "Cr³⁺", z: 3, M: 52.0, cell: "Cr³⁺(aq) plating bath", anode: "O₂ (water is oxidized)", color: "#7d93a8" },
  Al: { name: "Aluminum", ion: "Al³⁺", z: 3, M: 26.98, cell: "molten Al₂O₃ in cryolite", anode: "O₂ (burns the carbon anode to CO₂)", color: "#b9c2cc", molten: true },
  Na: { name: "Sodium", ion: "Na⁺", z: 1, M: 22.99, cell: "molten NaCl", anode: "Cl₂ gas", color: "#d9d2b0", molten: true },
};
const PLATE_KEYS = Object.keys(PLATING);

/** Faraday's law: q = I·t, n(e⁻) = q/F, n(metal) = n(e⁻)/z, m = n·M. t in seconds. */
export function faraday(I: number, seconds: number, z: number, M: number) {
  const q = I * seconds;
  const ne = q / FARADAY;
  const n = ne / z;
  return { q, ne, n, mass: n * M };
}
export const timeForMass = (grams: number, I: number, z: number, M: number) => (I > 0 ? ((grams / M) * z * FARADAY) / I : Infinity);

export function Electrolysis({ params }: SimProps) {
  const init = { metal: choice(params?.metal, PLATE_KEYS, "Cu"), I: num(params, "current", 2, 0.1, 10), minutes: num(params, "minutes", 0, 0, 120) };
  const [metal, setMetal] = useState(init.metal);
  const [I, setI] = useState(init.I);
  const [tmin, setTmin] = useState(init.minutes);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const TMAX = 120;
  useAnimation(running, (dt) => setTmin((v) => { const nv = Math.min(TMAX, v + dt * 8); if (nv >= TMAX) setRunning(false); return nv; }));
  const P = PLATING[metal];
  const f = faraday(I, tmin * 60, P.z, P.M);
  const fMax = faraday(10, TMAX * 60, P.z, P.M);
  const H = 290;
  const gx = scale(0, TMAX, 312, 466), gy = scale(0, fMax.mass, 236, 34);
  const coat = 14 * Math.sqrt(f.mass / fMax.mass);
  // electron dots along the wire: anode → supply (+) … supply (−) → cathode
  const path: [number, number][] = [[62, 92], [62, 30], [118, 30], [170, 30], [218, 30], [218, 92]];
  const segLen = path.slice(1).map((pt, i) => Math.hypot(pt[0] - path[i][0], pt[1] - path[i][1]));
  const total = segLen.reduce((a, b) => a + b, 0);
  const at = (s: number) => {
    let d = ((s % total) + total) % total;
    for (let i = 0; i < segLen.length; i++) {
      if (d <= segLen[i]) { const k = d / segLen[i]; return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]; }
      d -= segLen[i];
    }
    return path[path.length - 1];
  };
  const phase = tmin * 6 * (0.4 + I / 5) * 10;
  const nE = 8;
  const ions = useMemo(() => { const r = rng(12); return Array.from({ length: 12 }, () => ({ x: r(), y: 150 + r() * 100 })); }, []);
  const ionShift = running ? (tmin * 0.4 * (0.3 + I / 5)) % 1 : 0;
  const reset = () => { setMetal(init.metal); setI(init.I); setTmin(init.minutes); setRunning(false); };
  const curve = `M${gx(0)},${gy(0)}L${gx(TMAX)},${gy(faraday(I, TMAX * 60, P.z, P.M).mass)}`;
  return (
    <SimShell
      subject="chemistry"
      title="Electrolysis and Faraday's law"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Electrolysis of ${P.cell} at ${fmt(I, 1)} A for ${fmt(tmin, 1)} min: ${fmt(f.q, 0)} C, ${fmt(f.ne, 4)} mol of electrons, ${fmt(f.mass, 3)} g of ${P.name.toLowerCase()} deposited on the cathode.`} className="block h-auto w-full select-none">
          {/* power supply */}
          <polyline points={path.map((q) => q.join(",")).join(" ")} fill="none" stroke="var(--muted)" strokeWidth={2.5} />
          <rect x={118} y={14} width={52} height={32} rx={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
          <text x={131} y={37} textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--danger)">+</text>
          <text x={157} y={37} textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--primary)">−</text>
          {Array.from({ length: nE }, (_, i) => {
            const [x, y] = at(phase + (i * total) / nE);
            if (x > 118 && x < 170 && y < 47) return null;
            return <g key={i}><circle cx={x} cy={y} r={5} fill="var(--primary)" /><text x={x} y={y + 3} textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">e⁻</text></g>;
          })}
          {/* cell */}
          <path d="M30,96 L30,262 Q30,270 38,270 L242,270 Q250,270 250,262 L250,96" fill="none" stroke="var(--muted)" strokeWidth={2.5} />
          <rect x={32} y={130} width={216} height={138} fill={P.molten ? "var(--chem-soft)" : "var(--physics-soft)"} opacity={0.8} />
          <rect x={54} y={92} width={16} height={160} rx={2} fill="var(--ink)" opacity={0.75} />
          <rect x={210} y={92} width={16} height={160} rx={2} fill="var(--ink)" opacity={0.75} />
          {f.mass > 0 && <rect x={210 - coat} y={134} width={16 + 2 * coat} height={118 + coat / 2} rx={3} fill={P.color} />}
          <text x={62} y={86} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--danger)">anode (+)</text>
          <text x={218} y={86} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--primary)">cathode (−)</text>
          {ions.map((q, i) => {
            const x = 84 + ((q.x + ionShift) % 1) * 110;
            return <g key={i}><circle cx={x} cy={q.y} r={8} fill="var(--physics)" /><text x={x} y={q.y + 3} textAnchor="middle" fontSize={P.ion.length > 2 ? 6.5 : 7.5} fontWeight="700" fill="#fff">{P.ion}</text></g>;
          })}
          {tmin > 0 && <g>{[0, 1, 2].map((k) => <circle key={k} cx={74 + (k % 2) * 6} cy={240 - ((tmin * 7 + k * 30) % 100)} r={3} fill="none" stroke="var(--muted)" />)}</g>}
          <text x={140} y={286} textAnchor="middle" fontSize="11" fill="var(--muted)">{P.cell} · cathode: {P.ion} + {P.z}e⁻ → {metal}</text>
          {/* graph */}
          <line x1={gx(0)} x2={gx(TMAX)} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} x2={gx(0)} y1={gy(0)} y2={gy(fMax.mass)} stroke="var(--muted)" />
          {[0, 60, 120].map((v) => <text key={v} x={gx(v)} y={gy(0) + 14} textAnchor="middle" fontSize="11" fill="var(--muted)">{v}</text>)}
          <text x={gx(TMAX)} y={gy(0) + 28} textAnchor="end" fontSize="11" fill="var(--muted)">time (min)</text>
          {[0, fMax.mass / 2, fMax.mass].map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="10.5" fill="var(--muted)">{fmt(v, 0)}</text>)}
          <text x={gx(0)} y={22} fontSize="11" fill="var(--muted)">mass deposited (g)</text>
          <path d={curve} stroke="var(--chem)" strokeWidth={1.5} opacity={0.35} fill="none" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(tmin)} y2={gy(f.mass)} stroke="var(--chem)" strokeWidth={3} />
          <circle cx={gx(tmin)} cy={gy(f.mass)} r={5} fill="var(--chem)" />
        </svg>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-el-metal">Metal deposited</label>
          <select id="c2-el-metal" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={metal} onChange={(e) => { setMetal(e.target.value); setTmin(0); setRunning(false); }}>
            {PLATE_KEYS.map((k) => <option key={k} value={k}>{PLATING[k].name} from {PLATING[k].cell}</option>)}
          </select>
          <Slider label="Current I" value={I} min={0.1} max={10} step={0.1} unit="A" onChange={setI} />
          <Slider label="Time" value={tmin} min={0} max={TMAX} step={0.5} unit="min" onChange={(v) => { setRunning(false); setTmin(v); }} />
          <PlayButton running={running} done={tmin >= TMAX} labels={["Switch on", "Pause", "Start again"]} onToggle={() => { if (reduce) { setTmin(TMAX); return; } setRunning((r) => !r); }} onRestart={() => { setTmin(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: "Mass deposited", value: `${fmt(f.mass, 3)} g`, emphasis: true },
        { label: "Charge q = It", value: `${fmt(f.q, 0)} C` },
        { label: "Electrons q/F", value: `${fmt(f.ne, 4)} mol` },
        { label: `${metal} = electrons ÷ ${P.z}`, value: `${fmt(f.n, 4)} mol` },
        { label: "Time for 1.00 g at this current", value: `${fmt(timeForMass(1, I, P.z, P.M) / 60, 1)} min` },
        { label: "At the anode", value: P.anode },
      ]}
      assumptions={[
        "q = I·t (coulombs = amperes × seconds); moles of electrons = q/F with F = 96,485 C/mol; moles of metal = moles of electrons ÷ electrons per ion (z).",
        "100% current efficiency: every electron reduces a metal ion at the cathode. Real cells lose some current to side reactions such as H₂ formation.",
        "The power supply pushes electrons from the anode (+) through the wire to the cathode (−); oxidation happens at the anode and reduction at the cathode.",
        "Molar masses (g/mol): Cu 63.55, Ag 107.87, Ni 58.69, Cr 52.00, Al 26.98, Na 22.99. The animation runs 8 minutes of cell time per second.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Oxidation numbers and electron transfer
// ---------------------------------------------------------------------------

interface Atom { el: string; n: number; ox: number; rule?: string }
interface Compound { label: string; atoms: Atom[]; charge: number; unknown: number }
export const OX_COMPOUNDS: Record<string, Compound> = {
  H2SO4: { label: "H₂SO₄", atoms: [{ el: "H", n: 2, ox: 1, rule: "H with nonmetals: +1" }, { el: "S", n: 1, ox: 6 }, { el: "O", n: 4, ox: -2, rule: "O is usually −2" }], charge: 0, unknown: 1 },
  KMnO4: { label: "KMnO₄", atoms: [{ el: "K", n: 1, ox: 1, rule: "Group 1 metal: +1" }, { el: "Mn", n: 1, ox: 7 }, { el: "O", n: 4, ox: -2, rule: "O is usually −2" }], charge: 0, unknown: 1 },
  Cr2O7: { label: "Cr₂O₇²⁻", atoms: [{ el: "Cr", n: 2, ox: 6 }, { el: "O", n: 7, ox: -2, rule: "O is usually −2" }], charge: -2, unknown: 0 },
  NH4: { label: "NH₄⁺", atoms: [{ el: "N", n: 1, ox: -3 }, { el: "H", n: 4, ox: 1, rule: "H with nonmetals: +1" }], charge: 1, unknown: 0 },
  NO3: { label: "NO₃⁻", atoms: [{ el: "N", n: 1, ox: 5 }, { el: "O", n: 3, ox: -2, rule: "O is usually −2" }], charge: -1, unknown: 0 },
  CH4: { label: "CH₄", atoms: [{ el: "C", n: 1, ox: -4 }, { el: "H", n: 4, ox: 1, rule: "H with nonmetals: +1" }], charge: 0, unknown: 0 },
  H2O2: { label: "H₂O₂", atoms: [{ el: "H", n: 2, ox: 1, rule: "H with nonmetals: +1" }, { el: "O", n: 2, ox: -1 }], charge: 0, unknown: 1 },
  NaH: { label: "NaH", atoms: [{ el: "Na", n: 1, ox: 1, rule: "Group 1 metal: +1" }, { el: "H", n: 1, ox: -1 }], charge: 0, unknown: 1 },
  OF2: { label: "OF₂", atoms: [{ el: "O", n: 1, ox: 2 }, { el: "F", n: 2, ox: -1, rule: "F is always −1" }], charge: 0, unknown: 0 },
};
const OXC_KEYS = Object.keys(OX_COMPOUNDS);

export const oxSum = (c: Compound, guess?: number) => c.atoms.reduce((a, at, i) => a + at.n * (i === c.unknown && guess !== undefined ? guess : at.ox), 0);
/** Solve the unknown oxidation number from the sum rule: Σ n·ox = overall charge. */
export function solveUnknown(c: Compound) {
  const known = c.atoms.reduce((a, at, i) => (i === c.unknown ? a : a + at.n * at.ox), 0);
  return (c.charge - known) / c.atoms[c.unknown].n;
}

interface Change { el: string; from: number; to: number; atoms: number; species: string }
export const REDOX: Record<string, { name: string; eq: { t: string; ox?: number; el?: string }[][]; oxidized: Change; reduced: Change; reducingAgent: string; oxidizingAgent: string }> = {
  zncu: {
    name: "Zn + Cu²⁺",
    eq: [[{ t: "Zn", ox: 0, el: "Zn" }], [{ t: "Cu", ox: 2, el: "Cu" }, { t: "²⁺" }], [{ t: "→" }], [{ t: "Zn", ox: 2, el: "Zn" }, { t: "²⁺" }], [{ t: "Cu", ox: 0, el: "Cu" }]],
    oxidized: { el: "Zn", from: 0, to: 2, atoms: 1, species: "Zn" }, reduced: { el: "Cu", from: 2, to: 0, atoms: 1, species: "Cu²⁺" },
    reducingAgent: "Zn", oxidizingAgent: "Cu²⁺",
  },
  nacl: {
    name: "2Na + Cl₂",
    eq: [[{ t: "2" }, { t: "Na", ox: 0, el: "Na" }], [{ t: "Cl", ox: 0, el: "Cl" }, { t: "₂" }], [{ t: "→" }], [{ t: "2" }, { t: "Na", ox: 1, el: "Na" }, { t: "Cl", ox: -1, el: "Cl" }]],
    oxidized: { el: "Na", from: 0, to: 1, atoms: 2, species: "Na" }, reduced: { el: "Cl", from: 0, to: -1, atoms: 2, species: "Cl₂" },
    reducingAgent: "Na", oxidizingAgent: "Cl₂",
  },
  ch4: {
    name: "CH₄ + 2O₂",
    eq: [[{ t: "C", ox: -4, el: "C" }, { t: "H", ox: 1 }, { t: "₄" }], [{ t: "2" }, { t: "O", ox: 0, el: "O" }, { t: "₂" }], [{ t: "→" }], [{ t: "C", ox: 4, el: "C" }, { t: "O", ox: -2, el: "O" }, { t: "₂" }], [{ t: "2" }, { t: "H", ox: 1 }, { t: "₂" }, { t: "O", ox: -2, el: "O" }]],
    oxidized: { el: "C", from: -4, to: 4, atoms: 1, species: "CH₄" }, reduced: { el: "O", from: 0, to: -2, atoms: 4, species: "O₂" },
    reducingAgent: "CH₄", oxidizingAgent: "O₂",
  },
  mno4: {
    name: "MnO₄⁻ + 5Fe²⁺ (acid)",
    eq: [[{ t: "Mn", ox: 7, el: "Mn" }, { t: "O", ox: -2 }, { t: "₄⁻" }], [{ t: "5" }, { t: "Fe", ox: 2, el: "Fe" }, { t: "²⁺" }], [{ t: "8" }, { t: "H", ox: 1 }, { t: "⁺" }], [{ t: "→" }], [{ t: "Mn", ox: 2, el: "Mn" }, { t: "²⁺" }], [{ t: "5" }, { t: "Fe", ox: 3, el: "Fe" }, { t: "³⁺" }], [{ t: "4" }, { t: "H", ox: 1 }, { t: "₂" }, { t: "O", ox: -2 }]],
    oxidized: { el: "Fe", from: 2, to: 3, atoms: 5, species: "Fe²⁺" }, reduced: { el: "Mn", from: 7, to: 2, atoms: 1, species: "MnO₄⁻" },
    reducingAgent: "Fe²⁺", oxidizingAgent: "MnO₄⁻",
  },
  cuno3: {
    name: "3Cu + 2NO₃⁻ (acid)",
    eq: [[{ t: "3" }, { t: "Cu", ox: 0, el: "Cu" }], [{ t: "2" }, { t: "N", ox: 5, el: "N" }, { t: "O", ox: -2 }, { t: "₃⁻" }], [{ t: "8" }, { t: "H", ox: 1 }, { t: "⁺" }], [{ t: "→" }], [{ t: "3" }, { t: "Cu", ox: 2, el: "Cu" }, { t: "²⁺" }], [{ t: "2" }, { t: "N", ox: 2, el: "N" }, { t: "O", ox: -2 }], [{ t: "4" }, { t: "H", ox: 1 }, { t: "₂" }, { t: "O", ox: -2 }]],
    oxidized: { el: "Cu", from: 0, to: 2, atoms: 3, species: "Cu" }, reduced: { el: "N", from: 5, to: 2, atoms: 2, species: "NO₃⁻" },
    reducingAgent: "Cu", oxidizingAgent: "NO₃⁻",
  },
  h2o2: {
    name: "2H₂O₂ → 2H₂O + O₂",
    eq: [[{ t: "2" }, { t: "H", ox: 1 }, { t: "₂" }, { t: "O", ox: -1, el: "O" }, { t: "₂" }], [{ t: "→" }], [{ t: "2" }, { t: "H", ox: 1 }, { t: "₂" }, { t: "O", ox: -2, el: "O" }], [{ t: "O", ox: 0, el: "O" }, { t: "₂" }]],
    oxidized: { el: "O", from: -1, to: 0, atoms: 2, species: "H₂O₂" }, reduced: { el: "O", from: -1, to: -2, atoms: 2, species: "H₂O₂" },
    reducingAgent: "H₂O₂", oxidizingAgent: "H₂O₂ (it does both: disproportionation)",
  },
};
const REDOX_KEYS = Object.keys(REDOX);

export const electronsLost = (c: Change) => c.atoms * (c.to - c.from);
export const electronsGained = (c: Change) => c.atoms * (c.from - c.to);

export function OxidationNumbers({ params }: SimProps) {
  const init = { mode: choice(params?.mode, ["compound", "reaction"] as const, "compound"), compound: choice(params?.compound, OXC_KEYS, "H2SO4"), reaction: choice(params?.reaction, REDOX_KEYS, "zncu"), progress: num(params, "progress", 0, 0, 1) };
  const [mode, setMode] = useState<"compound" | "reaction">(init.mode);
  const [ck, setCk] = useState(init.compound);
  const [guess, setGuess] = useState(0);
  const [rk, setRk] = useState(init.reaction);
  const [p, setP] = useState(init.progress);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  useAnimation(running, (dt) => setP((v) => { const nv = Math.min(1, v + dt / 3); if (nv >= 1) setRunning(false); return nv; }));
  const reset = () => { setMode(init.mode); setCk(init.compound); setGuess(0); setRk(init.reaction); setP(init.progress); setRunning(false); };
  const H = 280;

  if (mode === "compound") {
    const c = OX_COMPOUNDS[ck];
    const ans = solveUnknown(c);
    const sum = oxSum(c, guess);
    const right = Math.abs(guess - ans) < 1e-9;
    const u = c.atoms[c.unknown];
    const contributions = c.atoms.map((a, i) => ({ el: a.el, v: a.n * (i === c.unknown ? guess : a.ox), unknown: i === c.unknown }));
    const bx = scale(-16, 16, 40, 440);
    let pos = 0, neg = 0;
    const colors = ["var(--chem)", "var(--math)", "var(--physics)"];
    const eqStr = c.atoms.map((a, i) => (i === c.unknown ? `${a.n > 1 ? a.n : ""}${a.el}` : `${a.n > 1 ? `${a.n}(${signed(a.ox, 0)})` : signed(a.ox, 0)}`)).join(" + ");
    return (
      <SimShell
        subject="chemistry"
        title="Oxidation numbers and redox"
        onReset={reset}
        visual={
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.label}: ${eqStr} = ${c.charge}. Your value for ${u.el} is ${signed(guess, 0)}, so the sum is ${fmt(sum, 0)}${right ? ", which matches the charge" : ""}.`} className="block h-auto w-full select-none">
            {c.atoms.map((a, i) => {
              const x = W / 2 + (i - (c.atoms.length - 1) / 2) * 120;
              const isU = i === c.unknown;
              return (
                <g key={i}>
                  <circle cx={x} cy={64} r={30} fill={colors[i % 3]} opacity={0.9} />
                  <text x={x} y={72} textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff">{a.el}</text>
                  <text x={x + 34} y={92} fontSize="14" fontWeight="600" fill="var(--ink)">{a.n > 1 ? `×${a.n}` : ""}</text>
                  <rect x={x - 26} y={4} width={52} height={22} rx={6} fill={isU ? (right ? "var(--success-soft)" : "var(--warning-soft)") : "var(--sunken)"} stroke={isU ? (right ? "var(--success)" : "var(--warning)") : "none"} />
                  <text x={x} y={20} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{isU ? signed(guess, 0) : signed(a.ox, 0)}</text>
                  <text x={x} y={118} textAnchor="middle" fontSize="11" fill="var(--muted)">{isU ? "your value" : a.rule}</text>
                </g>
              );
            })}
            <text x={W / 2} y={150} textAnchor="middle" fontSize="13.5" fontWeight="600" fill="var(--ink)">{c.atoms.map((a, i) => `${a.n > 1 ? `${a.n}(` : ""}${signed(i === c.unknown ? guess : a.ox, 0)}${a.n > 1 ? ")" : ""}`).join(" + ")} = {fmt(sum, 0)} {right ? "=" : "≠"} {fmt(c.charge, 0)} (overall charge)</text>
            {/* balance bar: positive contributions right of zero, negative left */}
            <line x1={bx(0)} x2={bx(0)} y1={170} y2={232} stroke="var(--ink)" strokeWidth={2} />
            {contributions.map((k, i) => {
              if (k.v === 0) return null;
              const x0 = k.v > 0 ? bx(pos) : bx(neg + k.v);
              const w = Math.abs(bx(k.v) - bx(0));
              if (k.v > 0) pos += k.v; else neg += k.v;
              return <g key={i}><rect x={x0} y={k.v > 0 ? 178 : 204} width={w} height={22} fill={colors[i % 3]} opacity={k.unknown ? 0.6 : 0.9} stroke="var(--surface)" />{w > 22 && <text x={x0 + w / 2} y={(k.v > 0 ? 178 : 204) + 15} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{k.el} {signed(k.v, 0)}</text>}</g>;
            })}
            <line x1={bx(c.charge)} x2={bx(c.charge)} y1={168} y2={236} stroke="var(--danger)" strokeWidth={2} strokeDasharray="4 3" />
            <text x={bx(c.charge)} y={250} textAnchor="middle" fontSize="11" fill="var(--danger)">target sum {fmt(c.charge, 0)}</text>
            <text x={W / 2} y={272} textAnchor="middle" fontSize="12.5" fontWeight="600" fill={right ? "var(--success)" : "var(--muted)"}>{right ? `Balanced: ${u.el} is ${signed(ans, 0)} in ${c.label}` : "Positive and negative parts must add up to the overall charge"}</text>
          </svg>
        }
        controls={
          <>
            <Segmented label="Explore" value={mode} options={[{ value: "compound", label: "One compound" }, { value: "reaction", label: "A redox reaction" }]} onChange={setMode} />
            <label className="block text-sm font-semibold" htmlFor="c2-ox-c">Compound or ion</label>
            <select id="c2-ox-c" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={ck} onChange={(e) => { setCk(e.target.value); setGuess(0); }}>
              {OXC_KEYS.map((k) => <option key={k} value={k}>{OX_COMPOUNDS[k].label}</option>)}
            </select>
            <Slider label={`Your oxidation number for ${u.el}`} value={guess} min={-4} max={8} step={1} format={(v) => signed(v, 0)} onChange={setGuess} />
          </>
        }
        readouts={[
          { label: "Sum of oxidation numbers", value: fmt(sum, 0), emphasis: true },
          { label: "Needed (overall charge)", value: fmt(c.charge, 0) },
          { label: `${u.el} in ${c.label}`, value: right ? signed(ans, 0) : "keep trying" },
          { label: "Check", value: right ? "Correct" : sum > c.charge ? "Too high" : "Too low" },
        ]}
        assumptions={[
          "Rules: elements are 0; monatomic ions equal their charge; F is always −1; O is usually −2 (−1 in peroxides, +2 in OF₂); H is +1 with nonmetals and −1 with metals; group 1 metals are +1.",
          "The oxidation numbers of all atoms, each times its count, add up to the overall charge of the molecule or ion.",
          "Oxidation numbers are bookkeeping charges, not real charges on the atoms.",
        ]}
      />
    );
  }

  const R = REDOX[rk];
  const eLost = electronsLost(R.oxidized), eGain = electronsGained(R.reduced);
  const lineX = scale(-4, 8, 40, 440);
  const nE = Math.min(10, eLost);
  const e = p * p * (3 - 2 * p);
  const numberLine = (y: number, c: Change, color: string, title: string) => (
    <g>
      <text x={40} y={y - 22} fontSize="12.5" fontWeight="600" fill={color}>{title}: {c.el} {signed(c.from, 0)} → {signed(c.to, 0)}</text>
      <line x1={lineX(-4)} x2={lineX(8)} y1={y} y2={y} stroke="var(--muted)" />
      {Array.from({ length: 13 }, (_, i) => i - 4).map((v) => <g key={v}><line x1={lineX(v)} x2={lineX(v)} y1={y - 4} y2={y + 4} stroke="var(--muted)" /><text x={lineX(v)} y={y + 17} textAnchor="middle" fontSize="10.5" fill="var(--muted)">{signed(v, 0)}</text></g>)}
      <circle cx={lineX(c.from)} cy={y} r={6} fill="var(--surface)" stroke={color} strokeWidth={2.5} />
      <line x1={lineX(c.from)} x2={lineX(c.from + (c.to - c.from) * e)} y1={y - 9} y2={y - 9} stroke={color} strokeWidth={3} markerEnd="url(#c2-ox-arrow)" />
      <circle cx={lineX(c.from + (c.to - c.from) * e)} cy={y} r={6} fill={color} />
    </g>
  );
  return (
    <SimShell
      subject="chemistry"
      title="Oxidation numbers and redox"
      onReset={reset}
      visual={
        <div>
          <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-1 px-3 pt-3 text-lg" aria-label={`Balanced equation with oxidation numbers above each element. ${R.oxidized.el} goes from ${signed(R.oxidized.from, 0)} to ${signed(R.oxidized.to, 0)} (oxidized); ${R.reduced.el} goes from ${signed(R.reduced.from, 0)} to ${signed(R.reduced.to, 0)} (reduced).`} role="img">
            {R.eq.map((sp, i) => (
              <span key={i} className="inline-flex items-end">
                {i > 0 && sp[0].t !== "→" && R.eq[i - 1][0].t !== "→" && <span className="mx-1 pb-0.5 text-muted">+</span>}
                {sp.map((part, j) => part.ox !== undefined ? (
                  <span key={j} className="inline-flex flex-col items-center leading-tight">
                    <span className={`rounded px-1 text-xs font-bold tabular-nums ${part.el === R.oxidized.el && part.ox !== undefined && (part.ox === R.oxidized.from || part.ox === R.oxidized.to) && part.el ? "bg-danger-soft text-[var(--danger)]" : part.el === R.reduced.el && (part.ox === R.reduced.from || part.ox === R.reduced.to) ? "bg-primary-soft text-[var(--primary)]" : "text-muted"}`}>{signed(part.ox, 0)}</span>
                    <span className="font-semibold">{part.t}</span>
                  </span>
                ) : (
                  <span key={j} className={part.t === "→" ? "mx-2 pb-0.5" : "pb-0.5 font-semibold"}>{part.t}</span>
                ))}
              </span>
            ))}
          </div>
          <svg viewBox={`0 0 ${W} ${H - 40}`} role="img" aria-label={`${R.reducingAgent} loses ${eLost} electrons and ${R.oxidizingAgent} gains ${eGain}, per reaction as written.`} className="block h-auto w-full select-none">
            <defs><marker id="c2-ox-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
            {numberLine(46, R.oxidized, "var(--danger)", "Oxidized (number rises, loses e⁻)")}
            {numberLine(112, R.reduced, "var(--primary)", "Reduced (number falls, gains e⁻)")}
            <rect x={20} y={160} width={150} height={52} rx={10} fill="var(--danger-soft)" stroke="var(--danger)" />
            <text x={95} y={182} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{R.oxidized.species}</text>
            <text x={95} y={200} textAnchor="middle" fontSize="11" fill="var(--muted)">reducing agent</text>
            <rect x={310} y={160} width={150} height={52} rx={10} fill="var(--primary-soft)" stroke="var(--primary)" />
            <text x={385} y={182} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{R.reduced.species}</text>
            <text x={385} y={200} textAnchor="middle" fontSize="11" fill="var(--muted)">oxidizing agent</text>
            {Array.from({ length: nE }, (_, i) => {
              const delay = (i / Math.max(1, nE)) * 0.4;
              const k = Math.min(1, Math.max(0, (p - delay) / 0.6));
              const x = 150 + (330 - 150) * k * k * (3 - 2 * k);
              const y = 186 + (i - (nE - 1) / 2) * 5 - Math.sin(Math.PI * k) * 26;
              return <g key={i}><circle cx={x} cy={y} r={7} fill="var(--warning)" /><text x={x} y={y + 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#fff">e⁻</text></g>;
            })}
            <text x={240} y={232} textAnchor="middle" fontSize="12" fill="var(--muted)">{eLost} e⁻ transferred per reaction as written</text>
          </svg>
        </div>
      }
      controls={
        <>
          <Segmented label="Explore" value={mode} options={[{ value: "compound", label: "One compound" }, { value: "reaction", label: "A redox reaction" }]} onChange={setMode} />
          <label className="block text-sm font-semibold" htmlFor="c2-ox-r">Reaction</label>
          <select id="c2-ox-r" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={rk} onChange={(ev) => { setRk(ev.target.value); setP(0); setRunning(false); }}>
            {REDOX_KEYS.map((k) => <option key={k} value={k}>{REDOX[k].name}</option>)}
          </select>
          <Slider label="Electron transfer" value={Math.round(p * 100)} min={0} max={100} step={1} unit="%" onChange={(v) => { setRunning(false); setP(v / 100); }} />
          <PlayButton running={running} done={p >= 1} labels={["Transfer electrons", "Pause", "Again"]} onToggle={() => { if (reduce) { setP(1); return; } setRunning((r) => !r); }} onRestart={() => { setP(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: "Oxidized", value: `${R.oxidized.el}: ${signed(R.oxidized.from, 0)} → ${signed(R.oxidized.to, 0)}`, emphasis: true },
        { label: "Reduced", value: `${R.reduced.el}: ${signed(R.reduced.from, 0)} → ${signed(R.reduced.to, 0)}`, emphasis: true },
        { label: "Reducing agent", value: R.reducingAgent },
        { label: "Oxidizing agent", value: R.oxidizingAgent },
        { label: "Electrons lost", value: `${eLost}` },
        { label: "Electrons gained", value: `${eGain}` },
      ]}
      assumptions={[
        "Oxidation is loss of electrons (oxidation number rises); reduction is gain of electrons (it falls): OIL RIG.",
        "The reducing agent is the reactant that is oxidized; the oxidizing agent is the reactant that is reduced.",
        "In a balanced redox equation electrons lost = electrons gained. Counts here are per reaction as written (oxidation-number change × number of atoms).",
        "H and O that keep the same oxidation number (H⁺ → H₂O, for example) are not oxidized or reduced.",
      ]}
    />
  );
}
