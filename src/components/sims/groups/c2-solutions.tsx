// Group c2 chemistry simulations: solutions. Solubility curves, dissolving at the particle
// level, molarity and dilution, net ionic equations, paper chromatography and colligative
// properties. Model math lives in exported pure functions (tested in tests/sims-c2.test.ts).

import { useMemo, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { choice, PlayButton, rng } from "./c2-common";

const W = 480;
const CAT = "var(--physics)";
const AN = "var(--math)";

// ---------------------------------------------------------------------------
// Solubility curves
// ---------------------------------------------------------------------------

/** Solubility in g per 100 g water at 0, 10, …, 100 °C (CO₂ at 1 atm, 0–60 °C). */
export const SOLUBILITY: Record<string, { name: string; data: number[]; gas?: boolean; max: number }> = {
  KNO3: { name: "KNO₃", data: [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110, 138, 169, 202, 246], max: 250 },
  NH4Cl: { name: "NH₄Cl", data: [29.4, 33.3, 37.2, 41.4, 45.8, 50.4, 55.2, 60.2, 65.6, 71.3, 77.3], max: 80 },
  KCl: { name: "KCl", data: [27.6, 31.0, 34.0, 37.0, 40.0, 42.6, 45.5, 48.3, 51.1, 54.0, 56.7], max: 60 },
  NaCl: { name: "NaCl", data: [35.7, 35.8, 36.0, 36.3, 36.6, 37.0, 37.3, 37.8, 38.4, 39.0, 39.8], max: 50 },
  CO2: { name: "CO₂ (gas)", data: [0.335, 0.232, 0.169, 0.126, 0.0973, 0.0761, 0.0576], gas: true, max: 1.0 },
};
type SoluteKey = keyof typeof SOLUBILITY;
const SOLUTE_KEYS = Object.keys(SOLUBILITY) as SoluteKey[];

/** Solubility (g/100 g water) by linear interpolation of the table; gases scale with pressure (Henry's law). */
export function solubilityAt(key: string, T: number, pressureAtm = 1) {
  const s = SOLUBILITY[key];
  const tMax = (s.data.length - 1) * 10;
  const t = Math.min(tMax, Math.max(0, T));
  const i = Math.min(s.data.length - 2, Math.floor(t / 10));
  const f = (t - i * 10) / 10;
  const v = s.data[i] + (s.data[i + 1] - s.data[i]) * f;
  return s.gas ? v * pressureAtm : v;
}

export function classifySolution(mass: number, solubility: number, keptDissolved: boolean) {
  if (mass < solubility - 1e-9) return { status: "Unsaturated" as const, dissolved: mass, solid: 0 };
  if (mass <= solubility + 1e-9) return { status: "Saturated" as const, dissolved: mass, solid: 0 };
  return keptDissolved ? { status: "Supersaturated" as const, dissolved: mass, solid: 0 } : { status: "Saturated" as const, dissolved: solubility, solid: mass - solubility };
}

export function SolubilityCurve({ params }: SimProps) {
  const init = {
    solute: choice(params?.solute, SOLUTE_KEYS, "KNO3"),
    T: num(params, "temperature", 40, 0, 100),
    mass: num(params, "mass", 50, 0, 250),
    pressure: num(params, "pressure", 1, 1, 4),
  };
  const [solute, setSolute] = useState<SoluteKey>(init.solute);
  const s = SOLUBILITY[solute];
  const tMax = s.gas ? 60 : 100;
  const [T, setT] = useState(Math.min(init.T, tMax));
  const [mass, setMass] = useState(Math.min(init.mass, s.max));
  const [P, setP] = useState(init.pressure);
  const [gentle, setGentle] = useState(params?.supersaturated === true);
  const t = Math.min(T, tMax);
  const m = Math.min(mass, s.max);
  const sol = solubilityAt(solute, t, P);
  const c = classifySolution(m, sol, gentle);
  const gas = !!s.gas;
  const unit = gas ? "g" : "g";
  const digits = gas ? 3 : 1;

  // Particle picture: each drawn formula unit stands for s.max/36 grams.
  const per = s.max / 36;
  const nDis = Math.round(c.dissolved / per);
  const nSolid = Math.round(c.solid / per);
  const layout = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 40 }, () => ({ x: 28 + r() * 134, y: 92 + r() * 120, a: r() * Math.PI * 2 }));
  }, []);
  const H = 280;
  const gx = scale(0, tMax, 236, W - 14), gy = scale(0, s.max, 236, 24);
  const curvePts = Array.from({ length: 61 }, (_, i) => (i * tMax) / 60).map((x) => `${gx(x).toFixed(1)},${gy(Math.min(s.max, solubilityAt(solute, x, P))).toFixed(1)}`);
  const curve = `M${curvePts.join("L")}`;
  const under = `${curve}L${gx(tMax)},${gy(0)}L${gx(0)},${gy(0)}Z`;
  const statusColor = c.status === "Unsaturated" ? "var(--physics)" : c.status === "Saturated" ? "var(--chem)" : "var(--danger)";
  const changeSolute = (k: SoluteKey) => {
    setSolute(k);
    const ns = SOLUBILITY[k];
    setT((v) => Math.min(v, ns.gas ? 60 : 100));
    setMass(Number((ns.max * 0.4).toFixed(ns.gas ? 2 : 0)));
    setGentle(false);
  };
  const xTicks = gas ? [0, 20, 40, 60] : [0, 20, 40, 60, 80, 100];
  const yTicks = [0, s.max / 2, s.max];
  return (
    <SimShell
      subject="chemistry"
      title="Solubility curves"
      onReset={() => { setSolute(init.solute); setT(Math.min(init.T, SOLUBILITY[init.solute].gas ? 60 : 100)); setMass(Math.min(init.mass, SOLUBILITY[init.solute].max)); setP(init.pressure); setGentle(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(m, digits)} g of ${s.name} in 100 g of water at ${fmt(t, 0)} °C. Solubility is ${fmt(sol, digits)} g per 100 g, so the solution is ${c.status.toLowerCase()}${c.solid > 0 ? ` with ${fmt(c.solid, digits)} g left undissolved` : ""}.`} className="block h-auto w-full select-none">
          {/* beaker */}
          <text x={95} y={22} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">100 g water, {fmt(t, 0)} °C</text>
          <rect x={22} y={84} width={146} height={160} fill="var(--physics-soft)" opacity={0.8} />
          <path d="M18,40 L22,44 L22,244 Q22,250 28,250 L162,250 Q168,250 168,244 L168,44 L172,40" fill="none" stroke="var(--muted)" strokeWidth={2.5} />
          {gas && <text x={95} y={70} textAnchor="middle" fontSize="12" fill="var(--muted)">gas above at {fmt(P, 1)} atm</text>}
          {layout.slice(0, Math.min(36, nDis)).map((p, i) =>
            gas ? (
              <g key={i}>
                <circle cx={p.x - 5} cy={p.y} r={3} fill="var(--danger)" /><circle cx={p.x} cy={p.y} r={3.5} fill="var(--ink)" /><circle cx={p.x + 5} cy={p.y} r={3} fill="var(--danger)" />
              </g>
            ) : (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={4.5} fill={CAT} />
                <circle cx={p.x + 7 * Math.cos(p.a) + 4} cy={p.y + 7 * Math.sin(p.a)} r={5} fill={AN} />
              </g>
            ),
          )}
          {Array.from({ length: Math.min(36, nSolid) }, (_, i) => {
            const col = i % 9, row = Math.floor(i / 9);
            return <rect key={i} x={44 + col * 11 + (row % 2) * 5} y={238 - row * 9} width={10} height={8} rx={1.5} fill="var(--chem)" stroke="var(--surface)" />;
          })}
          {c.status === "Supersaturated" && <text x={95} y={268} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--danger)">unstable: a seed crystal will set it off</text>}
          {c.solid > 0 && <text x={95} y={268} textAnchor="middle" fontSize="12" fill="var(--muted)">orange: undissolved solid</text>}
          {/* graph */}
          <path d={under} fill="var(--physics-soft)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(tMax)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(s.max)} stroke="var(--muted)" />
          {xTicks.map((v) => <text key={v} x={gx(v)} y={gy(0) + 15} textAnchor="middle" fontSize="11" fill="var(--muted)">{v}</text>)}
          <text x={(gx(0) + gx(tMax)) / 2} y={gy(0) + 30} textAnchor="middle" fontSize="11" fill="var(--muted)">temperature (°C)</text>
          {yTicks.map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(v, gas ? 2 : 0)}</text>)}
          <text x={gx(0) + 4} y={14} fontSize="11" fill="var(--muted)">g per 100 g water</text>
          <path d={curve} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <text x={gx(tMax * 0.08)} y={gy(0) - 8} fontSize="11" fill="var(--physics)">unsaturated</text>
          <line x1={gx(t)} y1={gy(0)} x2={gx(t)} y2={gy(s.max)} stroke="var(--line)" strokeDasharray="3 4" />
          <circle cx={gx(t)} cy={gy(m)} r={6} fill={statusColor} stroke="var(--surface)" strokeWidth={2} />
        </svg>
      }
      controls={
        <>
          <Segmented label="Solute" value={solute} options={SOLUTE_KEYS.map((k) => ({ value: k, label: SOLUBILITY[k].name }))} onChange={changeSolute} />
          <Slider label="Temperature" value={t} min={0} max={tMax} step={1} unit="°C" onChange={setT} />
          <Slider label={`${s.name} added to 100 g water`} value={m} min={0} max={s.max} step={gas ? 0.01 : 1} unit={unit} format={(v) => fmt(v, gas ? 2 : 0)} onChange={setMass} />
          {gas && <Slider label="Gas pressure above the water" value={P} min={1} max={4} step={0.1} unit="atm" onChange={setP} />}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--chem)]" checked={gentle} onChange={(e) => setGentle(e.target.checked)} />
            Cool slowly without disturbing (no seed crystal)
          </label>
          {c.status === "Supersaturated" && <Button variant="secondary" size="sm" onClick={() => setGentle(false)}>Drop in a seed crystal</Button>}
        </>
      }
      readouts={[
        { label: "Solution is", value: c.status, emphasis: true },
        { label: `Solubility at ${fmt(t, 0)} °C`, value: `${fmt(sol, digits)} g/100 g` },
        { label: "Dissolved", value: `${fmt(c.dissolved, digits)} g` },
        { label: c.solid > 0 ? "Undissolved solid" : "Could still dissolve", value: `${fmt(c.solid > 0 ? c.solid : Math.max(0, sol - m), digits)} g` },
      ]}
      assumptions={[
        "Solubility data (g per 100 g water) are standard table values at 10 °C intervals, joined by straight lines.",
        "CO₂ data are for 1 atm of CO₂ above the water; by Henry's law the solubility of a gas is proportional to its pressure.",
        "A supersaturated solution forms only if a warm saturated solution is cooled without disturbance; any seed crystal makes the excess crystallize.",
        "Each pair of dots (or CO₂ molecule) stands for many formula units; the count is to scale with the dissolved mass.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Dissolving at the particle level: ions, ratios and water orientation
// ---------------------------------------------------------------------------

interface Compound { name: string; kind: "ionic" | "molecular" | "nonpolar"; cat?: [string, number]; an?: [string, number]; units: number }
export const COMPOUNDS: Record<string, Compound> = {
  NaCl: { name: "NaCl", kind: "ionic", cat: ["Na⁺", 1], an: ["Cl⁻", 1], units: 8 },
  CaCl2: { name: "CaCl₂", kind: "ionic", cat: ["Ca²⁺", 1], an: ["Cl⁻", 2], units: 6 },
  Na2SO4: { name: "Na₂SO₄", kind: "ionic", cat: ["Na⁺", 2], an: ["SO₄²⁻", 1], units: 5 },
  Al2SO43: { name: "Al₂(SO₄)₃", kind: "ionic", cat: ["Al³⁺", 2], an: ["SO₄²⁻", 3], units: 3 },
  sugar: { name: "Sugar (C₁₂H₂₂O₁₁)", kind: "molecular", units: 8 },
  oil: { name: "Oil (nonpolar)", kind: "nonpolar", units: 8 },
};
const COMPOUND_KEYS = Object.keys(COMPOUNDS);

/** Ion concentrations for a strong electrolyte at formula concentration C (complete dissociation). */
export function ionConcentrations(key: string, C: number) {
  const k = COMPOUNDS[key];
  if (k.kind !== "ionic" || !k.cat || !k.an) return { cation: 0, anion: 0, total: k.kind === "molecular" ? C : 0, i: k.kind === "molecular" ? 1 : 0 };
  return { cation: k.cat[1] * C, anion: k.an[1] * C, total: (k.cat[1] + k.an[1]) * C, i: k.cat[1] + k.an[1] };
}

type Particle = { kind: "cat" | "an" | "mol" | "oil"; label: string; x0: number; y0: number; x1: number; y1: number; t: number };

function buildParticles(key: string): Particle[] {
  const k = COMPOUNDS[key];
  const r = rng(11);
  const out: Particle[] = [];
  if (k.kind === "ionic" && k.cat && k.an) {
    const ions: { kind: "cat" | "an"; label: string }[] = [];
    for (let u = 0; u < k.units; u++) {
      for (let j = 0; j < k.cat[1]; j++) ions.push({ kind: "cat", label: k.cat[0] });
      for (let j = 0; j < k.an[1]; j++) ions.push({ kind: "an", label: k.an[0] });
    }
    // Lattice: alternate cations and anions on a grid at the bottom centre.
    const cats = ions.filter((i) => i.kind === "cat"), ans = ions.filter((i) => i.kind === "an");
    const cols = 6, n = ions.length, rows = Math.ceil(n / cols);
    const cells: { x: number; y: number; parity: number }[] = [];
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) cells.push({ x: 240 - (cols - 1) * 14 + col * 28, y: 236 - row * 28, parity: (row + col) % 2 });
    // fill parity-0 cells with the more numerous ion first so neighbours alternate where possible
    const byLevel = (a: { y: number; x: number }, b: { y: number; x: number }) => b.y - a.y || Math.abs(a.x - 240) - Math.abs(b.x - 240);
    const p0 = cells.filter((c) => c.parity === 0).sort(byLevel), p1 = cells.filter((c) => c.parity === 1).sort(byLevel);
    const majority = cats.length >= ans.length ? cats : ans, minority = majority === cats ? ans : cats;
    // majority ions on one colour of the checkerboard, minority on the other; any overflow takes the remaining cells
    const minCells = p1.slice(0, minority.length);
    const majCells = [...p0, ...p1.slice(minority.length)].slice(0, majority.length);
    const push = (ion: { kind: "cat" | "an"; label: string }, c: { x: number; y: number }) => out.push({ ...ion, x0: c.x, y0: c.y, x1: 30 + r() * 420, y1: 26 + r() * 170, t: 0 });
    majority.forEach((ion, i) => push(ion, majCells[i]));
    minority.forEach((ion, i) => push(ion, minCells[i]));
  } else {
    for (let u = 0; u < k.units; u++) {
      const col = u % 4, row = Math.floor(u / 4);
      const x0 = 198 + col * 28, y0 = 236 - row * 26;
      out.push({ kind: k.kind === "nonpolar" ? "oil" : "mol", label: "", x0, y0, x1: k.kind === "nonpolar" ? 150 + (u % 8) * 26 + r() * 6 : 30 + r() * 420, y1: k.kind === "nonpolar" ? 26 + (u % 2) * 18 : 30 + r() * 170, t: 0 });
    }
  }
  // Particles on the outside of the crystal leave first: order release times by height and distance from centre.
  const ranked = out.map((p, i) => ({ i, s: -p.y0 + Math.abs(p.x0 - 240) * 0.6 })).sort((a, b) => b.s - a.s);
  ranked.forEach((v, rank) => { out[v.i].t = (rank / Math.max(1, out.length - 1)) * 0.65; });
  return out;
}

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Draws a water molecule: O (red) with two H. `pointHIn` turns an H toward the target. */
function Water({ x, y, ang, pointHIn }: { x: number; y: number; ang: number; pointHIn: boolean }) {
  // ang = direction from the ion outward to this water
  if (!pointHIn) {
    // O faces the ion (cation): H atoms point away
    const h1 = { x: x + 5.5 * Math.cos(ang + 0.65), y: y + 5.5 * Math.sin(ang + 0.65) };
    const h2 = { x: x + 5.5 * Math.cos(ang - 0.65), y: y + 5.5 * Math.sin(ang - 0.65) };
    return <g><circle cx={h1.x} cy={h1.y} r={2.6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={0.8} /><circle cx={h2.x} cy={h2.y} r={2.6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={0.8} /><circle cx={x} cy={y} r={4.4} fill="var(--danger)" /></g>;
  }
  // one H faces the ion (anion): O sits farther out
  const ox = x + 5.5 * Math.cos(ang), oy = y + 5.5 * Math.sin(ang);
  const h2 = { x: ox + 5.5 * Math.cos(ang + 1.9), y: oy + 5.5 * Math.sin(ang + 1.9) };
  return <g><circle cx={x} cy={y} r={2.6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={0.8} /><circle cx={h2.x} cy={h2.y} r={2.6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={0.8} /><circle cx={ox} cy={oy} r={4.4} fill="var(--danger)" /></g>;
}

export function DissolvingIons({ params }: SimProps) {
  const init = { compound: choice(params?.compound, COMPOUND_KEYS, "NaCl"), C: num(params, "concentration", 0.1, 0.01, 1), progress: num(params, "progress", 0, 0, 1) };
  const [key, setKey] = useState(init.compound);
  const [C, setC] = useState(init.C);
  const [p, setP] = useState(init.progress);
  const [running, setRunning] = useState(false);
  const [shells, setShells] = useState(true);
  const reduce = usePrefersReducedMotion();
  useAnimation(running, (dt) => {
    setP((v) => {
      const nv = Math.min(1, v + dt / 5);
      if (nv >= 1) setRunning(false);
      return nv;
    });
  });
  const k = COMPOUNDS[key];
  const parts = useMemo(() => buildParticles(key), [key]);
  const ions = ionConcentrations(key, C);
  const H = 290;
  const free = useMemo(() => { const r = rng(3); return Array.from({ length: 26 }, () => ({ x: 20 + r() * 440, y: 20 + r() * 215, a: r() * 6.28 })); }, []);
  const released = parts.filter((q) => ease((p - q.t) / 0.35) > 0.99).length;
  const nodes = parts.map((q, i) => {
    const e = ease((p - q.t) / 0.35);
    const x = q.x0 + (q.x1 - q.x0) * e, y = q.y0 + (q.y1 - q.y0) * e;
    const out = e > 0.5;
    const R = q.kind === "oil" ? 0 : 12;
    let shell = null;
    if (shells && out && (q.kind === "cat" || q.kind === "an" || q.kind === "mol")) {
      const nW = q.kind === "mol" ? 3 : 5;
      shell = Array.from({ length: nW }, (_, j) => {
        const a = (j / nW) * Math.PI * 2 + i;
        const d = R + (q.kind === "an" ? 3 : 5.5);
        return <Water key={j} x={x + d * Math.cos(a)} y={y + d * Math.sin(a)} ang={a} pointHIn={q.kind === "an" || (q.kind === "mol" && j % 2 === 0)} />;
      });
    }
    return (
      <g key={i} opacity={0.5 + 0.5 * Math.max(e, q.kind === "oil" ? 1 : 0.6)}>
        {shell}
        {q.kind === "oil" ? (
          <ellipse cx={x} cy={y} rx={13} ry={8} fill="var(--warning)" stroke="var(--surface)" />
        ) : q.kind === "mol" ? (
          <g><rect x={x - 11} y={y - 8} width={22} height={16} rx={7} fill="var(--success)" /><text x={x} y={y + 3.5} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">sugar</text></g>
        ) : (
          <g><circle cx={x} cy={y} r={R} fill={q.kind === "cat" ? CAT : AN} /><text x={x} y={y + 3.5} textAnchor="middle" fontSize={q.label.length > 3 ? 7.5 : 9} fontWeight="700" fill="#fff">{q.label}</text></g>
        )}
      </g>
    );
  });
  const reset = () => { setKey(init.compound); setC(init.C); setP(init.progress); setRunning(false); setShells(true); };
  const desc = k.kind === "ionic"
    ? `${k.name} dissolving: each formula unit gives ${k.cat![1]} ${k.cat![0]} and ${k.an![1]} ${k.an![0]}. Water's oxygen ends face the cations and hydrogen ends face the anions. ${released} of ${parts.length} ions have left the crystal.`
    : k.kind === "molecular" ? `Sugar dissolves as whole molecules, which stay intact and are surrounded by water. ${released} of ${parts.length} molecules dissolved.` : "Oil is nonpolar and does not dissolve in water; it gathers in a separate layer on top.";
  return (
    <SimShell
      subject="chemistry"
      title="Dissolving at the particle level"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc} className="block h-auto w-full select-none">
          <rect x={10} y={10} width={460} height={244} rx={8} fill="var(--physics-soft)" opacity={0.55} stroke="var(--line)" />
          {free.map((w, i) => <g key={i} opacity={0.35}><Water x={w.x} y={w.y} ang={w.a} pointHIn={false} /></g>)}
          {nodes}
          <g fontSize="11.5" fill="var(--muted)">
            {k.kind === "ionic" ? (
              <>
                <circle cx={22} cy={272} r={6} fill={CAT} /><text x={32} y={276}>cation {k.cat![0]}</text>
                <circle cx={118} cy={272} r={6} fill={AN} /><text x={128} y={276}>anion {k.an![0]}</text>
              </>
            ) : <text x={14} y={276}>{k.kind === "molecular" ? "green: sugar molecules" : "yellow: oil molecules"}</text>}
            <circle cx={232} cy={272} r={4.4} fill="var(--danger)" /><text x={240} y={276}>O of water (δ−)</text>
            <circle cx={346} cy={272} r={2.8} fill="var(--surface)" stroke="var(--muted)" /><text x={353} y={276}>H of water (δ+)</text>
          </g>
        </svg>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-dis-compound">Solute</label>
          <select id="c2-dis-compound" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(e) => { setKey(e.target.value); setP(0); setRunning(false); }}>
            {COMPOUND_KEYS.map((c) => <option key={c} value={c}>{COMPOUNDS[c].name}</option>)}
          </select>
          <Slider label="Dissolving progress" value={Math.round(p * 100)} min={0} max={100} step={1} unit="%" onChange={(v) => { setRunning(false); setP(v / 100); }} />
          <div className="flex flex-wrap items-center gap-2">
            <PlayButton running={running} done={p >= 1} labels={["Dissolve", "Pause", "Start again"]}
              onToggle={() => { if (reduce) { setP(1); return; } setRunning((r) => !r); }} onRestart={() => { setP(0); setRunning(!reduce); }} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--chem)]" checked={shells} onChange={(e) => setShells(e.target.checked)} /> Show hydration shells</label>
          </div>
          {k.kind === "ionic" && <Slider label={`Concentration of ${k.name}`} value={C} min={0.01} max={1} step={0.01} unit="M" onChange={setC} />}
        </>
      }
      readouts={k.kind === "ionic" ? [
        { label: `[${k.cat![0]}]`, value: `${fmt(ions.cation, 3)} M`, emphasis: true },
        { label: `[${k.an![0]}]`, value: `${fmt(ions.anion, 3)} M`, emphasis: true },
        { label: "Ions per formula unit (i)", value: `${k.cat![1]} + ${k.an![1]} = ${ions.i}` },
        { label: "Total ion concentration", value: `${fmt(ions.total, 3)} M` },
      ] : [
        { label: "Dissolves in water?", value: k.kind === "molecular" ? "Yes, as molecules" : "No: separate layer", emphasis: true },
        { label: "Particles per formula unit", value: k.kind === "molecular" ? "1 (no ions)" : "—" },
        { label: "Conducts electricity?", value: "No (no ions)" },
        { label: "Rule", value: k.kind === "molecular" ? "Polar dissolves in polar" : "Nonpolar doesn't mix with polar" },
      ]}
      assumptions={[
        "Ionic solutes are strong electrolytes and dissociate completely; ion concentration = formula concentration × ions of that kind per formula unit.",
        "Water is polar: its O end is partly negative (δ−) and is attracted to cations; its H ends are partly positive (δ+) and are attracted to anions.",
        "Sugar is polar but molecular: it dissolves as intact molecules hydrogen-bonded to water and gives no ions. Oil is nonpolar, so like dissolves like keeps it out.",
        "The drawing shows only a few formula units and a few water molecules; real hydration shells hold more water and constantly exchange molecules.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Molarity and dilution
// ---------------------------------------------------------------------------

export const MOLAR_MASS: Record<string, { name: string; M: number; color: string }> = {
  CuSO4: { name: "CuSO₄", M: 159.61, color: "#2f6fd6" },
  KMnO4: { name: "KMnO₄", M: 158.03, color: "#8a2fb8" },
  NaCl: { name: "NaCl", M: 58.44, color: "#9aa5b8" },
};
const MM_KEYS = Object.keys(MOLAR_MASS);

export const molarityFromMass = (grams: number, molarMass: number, mL: number) => (grams / molarMass) / (mL / 1000);
export const dilute = (M1: number, V1: number, V2: number) => (V2 > 0 ? (M1 * V1) / V2 : NaN);

/** Pick a "each dot = unit mmol" size so that between about 6 and 60 dots are drawn. */
export function dotUnit(mmol: number) {
  if (mmol <= 0) return 1;
  return 10 ** Math.ceil(Math.log10(mmol / 60));
}

function Beaker({ x, w, top, bottom, frac, color, alpha, dots, seed, label, sub }: { x: number; w: number; top: number; bottom: number; frac: number; color: string; alpha: number; dots: number; seed: number; label: string; sub: string }) {
  const liquidTop = bottom - (bottom - top) * Math.max(0.02, Math.min(1, frac));
  const r = rng(seed);
  const pts = Array.from({ length: dots }, () => ({ x: x + 8 + r() * (w - 16), y: liquidTop + 6 + r() * Math.max(2, bottom - liquidTop - 12) }));
  return (
    <g>
      <rect x={x} y={liquidTop} width={w} height={bottom - liquidTop} fill={color} opacity={alpha} />
      {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3.2} fill="var(--ink)" opacity={0.75} />)}
      <path d={`M${x - 4},${top - 4} L${x},${top} L${x},${bottom} L${x + w},${bottom} L${x + w},${top} L${x + w + 4},${top - 4}`} fill="none" stroke="var(--muted)" strokeWidth={2.5} />
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={x} x2={x + 10} y1={bottom - (bottom - top) * f} y2={bottom - (bottom - top) * f} stroke="var(--muted)" />)}
      <text x={x + w / 2} y={bottom + 18} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">{label}</text>
      <text x={x + w / 2} y={bottom + 34} textAnchor="middle" fontSize="12" fill="var(--muted)">{sub}</text>
    </g>
  );
}

export function MolarityDilution({ params }: SimProps) {
  const init = {
    mode: choice(params?.mode, ["dilute", "solid"] as const, "dilute"),
    solute: choice(params?.solute, MM_KEYS, "CuSO4"),
    mass: num(params, "mass", 8, 0, 40),
    volume: num(params, "volume", 250, 50, 1000),
    M1: num(params, "M1", 2, 0.1, 6),
    V1: num(params, "V1", 50, 1, 100),
    V2: num(params, "V2", 200, 1, 1000),
  };
  const [mode, setMode] = useState<"dilute" | "solid">(init.mode);
  const [solute, setSolute] = useState(init.solute);
  const [mass, setMass] = useState(init.mass);
  const [vol, setVol] = useState(init.volume);
  const [M1, setM1] = useState(init.M1);
  const [V1, setV1] = useState(init.V1);
  const [V2, setV2] = useState(Math.max(init.V1, init.V2));
  const s = MOLAR_MASS[solute];
  const H = 290;
  const alpha = (M: number) => (solute === "NaCl" ? 0.18 : Math.min(0.9, 0.08 + 0.55 * Math.sqrt(M / 2)));
  const reset = () => { setMode(init.mode); setSolute(init.solute); setMass(init.mass); setVol(init.volume); setM1(init.M1); setV1(init.V1); setV2(Math.max(init.V1, init.V2)); };
  let visual, controls, readouts, label;
  if (mode === "solid") {
    const n = mass / s.M;
    const M = molarityFromMass(mass, s.M, vol);
    const u = dotUnit(n * 1000);
    const dots = Math.min(70, Math.round((n * 1000) / u));
    label = `${fmt(mass, 2)} g of ${s.name} (${fmt(n, 4)} mol) dissolved and diluted to ${fmt(vol, 0)} mL gives ${fmt(M, 3)} M.`;
    visual = (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full select-none">
        <rect x={40} y={200} width={130} height={10} rx={3} fill="var(--muted)" />
        <rect x={100} y={210} width={10} height={30} fill="var(--muted)" />
        <rect x={60} y={240} width={90} height={12} rx={3} fill="var(--muted)" />
        <path d={`M${105 - 8 - Math.sqrt(mass) * 7},200 Q105,${198 - Math.sqrt(mass) * 9} ${105 + 8 + Math.sqrt(mass) * 7},200 Z`} fill={s.color} opacity={0.9} />
        <text x={105} y={274} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">{fmt(mass, 2)} g {s.name}</text>
        <text x={105} y={30} textAnchor="middle" fontSize="12" fill="var(--muted)">{fmt(mass, 2)} g ÷ {fmt(s.M, 2)} g/mol</text>
        <text x={105} y={48} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">= {fmt(n * 1000, 2)} mmol</text>
        <path d="M190,150 L250,150" stroke="var(--muted)" strokeWidth={2} markerEnd="url(#c2-mol-arrow)" />
        <defs><marker id="c2-mol-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" /></marker></defs>
        <text x={220} y={140} textAnchor="middle" fontSize="11" fill="var(--muted)">dissolve,</text>
        <text x={220} y={170} textAnchor="middle" fontSize="11" fill="var(--muted)">fill to mark</text>
        <Beaker x={290} w={150} top={30} bottom={240} frac={vol / 1000} color={s.color} alpha={alpha(M)} dots={dots} seed={5} label={`${fmt(vol, 0)} mL of solution`} sub={`each dot = ${fmt(u, 3)} mmol`} />
      </svg>
    );
    controls = (
      <>
        <Segmented label="Solute" value={solute} options={MM_KEYS.map((k) => ({ value: k, label: MOLAR_MASS[k].name }))} onChange={setSolute} />
        <Slider label="Mass of solute" value={mass} min={0} max={40} step={0.05} unit="g" onChange={setMass} />
        <Slider label="Final volume of solution" value={vol} min={50} max={1000} step={10} unit="mL" onChange={setVol} />
      </>
    );
    readouts = [
      { label: "Molarity", value: `${fmt(M, 3)} M`, emphasis: true },
      { label: "Moles of solute", value: `${fmt(n, 4)} mol` },
      { label: "Molar mass", value: `${fmt(s.M, 2)} g/mol` },
      { label: "Volume", value: `${fmt(vol / 1000, 3)} L` },
    ];
  } else {
    const v2 = Math.max(V1, V2);
    const M2 = dilute(M1, V1, v2);
    const n = (M1 * V1) / 1000;
    const u = dotUnit(n * 1000);
    const dots = Math.min(70, Math.max(1, Math.round((n * 1000) / u)));
    label = `${fmt(V1, 0)} mL of ${fmt(M1, 2)} M ${s.name} diluted to ${fmt(v2, 0)} mL: still ${fmt(n * 1000, 2)} mmol of solute, now ${fmt(M2, 3)} M.`;
    visual = (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full select-none">
        <defs><marker id="c2-dil-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" /></marker></defs>
        <Beaker x={40} w={110} top={70} bottom={240} frac={V1 / 100} color={s.color} alpha={alpha(M1)} dots={dots} seed={9} label={`${fmt(V1, 0)} mL of stock`} sub={`${fmt(M1, 2)} M (scale 0–100 mL)`} />
        <path d="M170,150 L262,150" stroke="var(--muted)" strokeWidth={2} markerEnd="url(#c2-dil-arrow)" />
        <text x={216} y={140} textAnchor="middle" fontSize="12" fill="var(--muted)">add {fmt(v2 - V1, 0)} mL water</text>
        <text x={216} y={172} textAnchor="middle" fontSize="11" fill="var(--muted)">same dots</text>
        <Beaker x={290} w={160} top={30} bottom={240} frac={v2 / 1000} color={s.color} alpha={alpha(M2)} dots={dots} seed={13} label={`${fmt(v2, 0)} mL diluted`} sub={`${fmt(M2, 3)} M (scale 0–1000 mL)`} />
        <text x={W / 2} y={22} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">M₁V₁ = {fmt(M1, 2)} × {fmt(V1, 0)} = {fmt(M2, 3)} × {fmt(v2, 0)} = M₂V₂</text>
        <text x={W / 2} y={286} textAnchor="middle" fontSize="11" fill="var(--muted)">each dot = {fmt(u, 3)} mmol of solute</text>
      </svg>
    );
    controls = (
      <>
        <Segmented label="Solute" value={solute} options={MM_KEYS.map((k) => ({ value: k, label: MOLAR_MASS[k].name }))} onChange={setSolute} />
        <Slider label="Stock concentration M₁" value={M1} min={0.1} max={6} step={0.05} unit="M" onChange={setM1} />
        <Slider label="Volume of stock V₁" value={V1} min={1} max={100} step={1} unit="mL" onChange={(v) => { setV1(v); setV2((x) => Math.max(x, v)); }} />
        <Slider label="Final volume V₂" value={v2} min={V1} max={1000} step={1} unit="mL" onChange={setV2} />
      </>
    );
    readouts = [
      { label: "Diluted concentration M₂", value: `${fmt(M2, 4)} M`, emphasis: true },
      { label: "Moles of solute (unchanged)", value: `${fmt(n, 4)} mol` },
      { label: "Water added", value: `${fmt(v2 - V1, 0)} mL` },
      { label: "Dilution factor", value: `× ${fmt(v2 / V1, 2)}` },
    ];
  }
  return (
    <SimShell
      subject="chemistry"
      title="Molarity and dilution"
      onReset={reset}
      visual={visual}
      controls={<><Segmented label="Task" value={mode} options={[{ value: "solid", label: "Make from a solid" }, { value: "dilute", label: "Dilute a stock" }]} onChange={setMode} />{controls}</>}
      readouts={readouts}
      assumptions={[
        "Molarity M = moles of solute ÷ liters of solution (the final volume after dissolving and filling to the mark).",
        "Dilution adds only solvent, so moles of solute are unchanged: M₁V₁ = M₂V₂ (any volume unit, as long as both sides match).",
        "Colour intensity grows with concentration (Beer–Lambert idea); NaCl solutions are colourless and are tinted grey only so you can see the liquid.",
        "Molar masses: CuSO₄ 159.61, KMnO₄ 158.03, NaCl 58.44 g/mol. Volumes are taken as additive.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Net ionic equations: mixing two solutions
// ---------------------------------------------------------------------------

interface IonSpec { label: string; per: number; charge: 1 | -1 }
interface Mix {
  name: string;
  A: { formula: string; cat: IonSpec; an: IonSpec };
  B: { formula: string; cat: IonSpec; an: IonSpec };
  /** Which ion of A and of B react, how many of each per product unit, and the product. */
  react?: { a: "cat" | "an"; b: "cat" | "an"; na: number; nb: number; product: string; state: "s" | "l"; molarMass: number; color: string };
  molecular: string;
  complete: { t: string; spect?: boolean }[][];
  net: string;
}
export const MIXES: Record<string, Mix> = {
  agcl: {
    name: "AgNO₃ + NaCl",
    A: { formula: "AgNO₃", cat: { label: "Ag⁺", per: 1, charge: 1 }, an: { label: "NO₃⁻", per: 1, charge: -1 } },
    B: { formula: "NaCl", cat: { label: "Na⁺", per: 1, charge: 1 }, an: { label: "Cl⁻", per: 1, charge: -1 } },
    react: { a: "cat", b: "an", na: 1, nb: 1, product: "AgCl", state: "s", molarMass: 143.32, color: "#e8e8e8" },
    molecular: "AgNO₃(aq) + NaCl(aq) → AgCl(s) + NaNO₃(aq)",
    complete: [[{ t: "Ag⁺(aq)" }, { t: "NO₃⁻(aq)", spect: true }, { t: "Na⁺(aq)", spect: true }, { t: "Cl⁻(aq)" }], [{ t: "AgCl(s)" }, { t: "Na⁺(aq)", spect: true }, { t: "NO₃⁻(aq)", spect: true }]],
    net: "Ag⁺(aq) + Cl⁻(aq) → AgCl(s)",
  },
  baso4: {
    name: "BaCl₂ + Na₂SO₄",
    A: { formula: "BaCl₂", cat: { label: "Ba²⁺", per: 1, charge: 1 }, an: { label: "Cl⁻", per: 2, charge: -1 } },
    B: { formula: "Na₂SO₄", cat: { label: "Na⁺", per: 2, charge: 1 }, an: { label: "SO₄²⁻", per: 1, charge: -1 } },
    react: { a: "cat", b: "an", na: 1, nb: 1, product: "BaSO₄", state: "s", molarMass: 233.39, color: "#f4f4f4" },
    molecular: "BaCl₂(aq) + Na₂SO₄(aq) → BaSO₄(s) + 2NaCl(aq)",
    complete: [[{ t: "Ba²⁺(aq)" }, { t: "2Cl⁻(aq)", spect: true }, { t: "2Na⁺(aq)", spect: true }, { t: "SO₄²⁻(aq)" }], [{ t: "BaSO₄(s)" }, { t: "2Na⁺(aq)", spect: true }, { t: "2Cl⁻(aq)", spect: true }]],
    net: "Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s)",
  },
  pbi2: {
    name: "Pb(NO₃)₂ + KI",
    A: { formula: "Pb(NO₃)₂", cat: { label: "Pb²⁺", per: 1, charge: 1 }, an: { label: "NO₃⁻", per: 2, charge: -1 } },
    B: { formula: "KI", cat: { label: "K⁺", per: 1, charge: 1 }, an: { label: "I⁻", per: 1, charge: -1 } },
    react: { a: "cat", b: "an", na: 1, nb: 2, product: "PbI₂", state: "s", molarMass: 461.0, color: "#f2c200" },
    molecular: "Pb(NO₃)₂(aq) + 2KI(aq) → PbI₂(s) + 2KNO₃(aq)",
    complete: [[{ t: "Pb²⁺(aq)" }, { t: "2NO₃⁻(aq)", spect: true }, { t: "2K⁺(aq)", spect: true }, { t: "2I⁻(aq)" }], [{ t: "PbI₂(s)" }, { t: "2K⁺(aq)", spect: true }, { t: "2NO₃⁻(aq)", spect: true }]],
    net: "Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)",
  },
  water: {
    name: "HCl + NaOH",
    A: { formula: "HCl", cat: { label: "H⁺", per: 1, charge: 1 }, an: { label: "Cl⁻", per: 1, charge: -1 } },
    B: { formula: "NaOH", cat: { label: "Na⁺", per: 1, charge: 1 }, an: { label: "OH⁻", per: 1, charge: -1 } },
    react: { a: "cat", b: "an", na: 1, nb: 1, product: "H₂O", state: "l", molarMass: 18.02, color: "#ffffff" },
    molecular: "HCl(aq) + NaOH(aq) → H₂O(l) + NaCl(aq)",
    complete: [[{ t: "H⁺(aq)" }, { t: "Cl⁻(aq)", spect: true }, { t: "Na⁺(aq)", spect: true }, { t: "OH⁻(aq)" }], [{ t: "H₂O(l)" }, { t: "Na⁺(aq)", spect: true }, { t: "Cl⁻(aq)", spect: true }]],
    net: "H⁺(aq) + OH⁻(aq) → H₂O(l)",
  },
  none: {
    name: "NaCl + KNO₃",
    A: { formula: "NaCl", cat: { label: "Na⁺", per: 1, charge: 1 }, an: { label: "Cl⁻", per: 1, charge: -1 } },
    B: { formula: "KNO₃", cat: { label: "K⁺", per: 1, charge: 1 }, an: { label: "NO₃⁻", per: 1, charge: -1 } },
    molecular: "NaCl(aq) + KNO₃(aq) → no reaction",
    complete: [[{ t: "Na⁺(aq)", spect: true }, { t: "Cl⁻(aq)", spect: true }, { t: "K⁺(aq)", spect: true }, { t: "NO₃⁻(aq)", spect: true }], [{ t: "Na⁺(aq)", spect: true }, { t: "Cl⁻(aq)", spect: true }, { t: "K⁺(aq)", spect: true }, { t: "NO₃⁻(aq)", spect: true }]],
    net: "No net ionic equation: every ion is a spectator",
  },
};
const MIX_KEYS = Object.keys(MIXES);

/** Moles of product and leftover reacting ions when solution A (C_A, V_A mL) is mixed with B. */
export function mixResult(key: string, CA: number, VA: number, CB: number, VB: number) {
  const m = MIXES[key];
  const nA = (CA * VA) / 1000, nB = (CB * VB) / 1000;
  if (!m.react) return { product: 0, mass: 0, limiting: "none", leftA: 0, leftB: 0, nIonA: 0, nIonB: 0 };
  const ionA = m.A[m.react.a], ionB = m.B[m.react.b];
  const nIonA = nA * ionA.per, nIonB = nB * ionB.per;
  const product = Math.min(nIonA / m.react.na, nIonB / m.react.nb);
  const leftA = nIonA - product * m.react.na, leftB = nIonB - product * m.react.nb;
  const limiting = Math.abs(leftA) < 1e-12 && Math.abs(leftB) < 1e-12 ? "neither (exact amounts)" : leftA < 1e-12 ? ionA.label : ionB.label;
  return { product, mass: product * m.react.molarMass, limiting, leftA, leftB, nIonA, nIonB };
}

type MixIon = { label: string; color: string; x0: number; y0: number; x1: number; y1: number; role: "spect" | "react" | "left"; delay: number };

function buildMix(key: string, unitsA: number, unitsB: number) {
  const m = MIXES[key];
  const r = rng(21 + unitsA * 7 + unitsB);
  const A: { label: string; kind: "cat" | "an" }[] = [], B: { label: string; kind: "cat" | "an" }[] = [];
  for (let u = 0; u < unitsA; u++) { for (let j = 0; j < m.A.cat.per; j++) A.push({ label: m.A.cat.label, kind: "cat" }); for (let j = 0; j < m.A.an.per; j++) A.push({ label: m.A.an.label, kind: "an" }); }
  for (let u = 0; u < unitsB; u++) { for (let j = 0; j < m.B.cat.per; j++) B.push({ label: m.B.cat.label, kind: "cat" }); for (let j = 0; j < m.B.an.per; j++) B.push({ label: m.B.an.label, kind: "an" }); }
  const ions: MixIon[] = [];
  const products: { x: number; y: number }[] = [];
  let pairs = 0;
  if (m.react) {
    const ra = A.filter((i) => i.kind === m.react!.a).length, rb = B.filter((i) => i.kind === m.react!.b).length;
    pairs = Math.min(Math.floor(ra / m.react.na), Math.floor(rb / m.react.nb));
  }
  // product slots: a tight pile on the floor (solid) or scattered (water)
  const perUnit = m.react ? m.react.na + m.react.nb : 0;
  for (let k = 0; k < pairs; k++) {
    if (m.react?.state === "s") { const col = k % 9, row = Math.floor(k / 9); products.push({ x: 240 - 4 * 24 + col * 24 + (row % 2) * 12, y: 228 - row * 20 }); }
    else products.push({ x: 30 + r() * 420, y: 30 + r() * 180 });
  }
  let usedA = 0, usedB = 0;
  const place = (list: typeof A, side: 0 | 1) => list.forEach((ion) => {
    const color = ion.kind === "cat" ? CAT : AN;
    const x0 = side === 0 ? 22 + r() * 200 : 258 + r() * 200, y0 = 28 + r() * 200;
    const isReact = m.react && ion.kind === (side === 0 ? m.react.a : m.react.b);
    if (isReact) {
      const need = side === 0 ? m.react!.na : m.react!.nb;
      const used = side === 0 ? usedA : usedB;
      const slot = Math.floor(used / need);
      if (slot < pairs) {
        const p = products[slot];
        const idx = side === 0 ? used % need : m.react!.na + (used % need);
        const off = (idx - (perUnit - 1) / 2) * (m.react!.state === "s" ? 8 : 6);
        ions.push({ label: ion.label, color, x0, y0, x1: p.x + off, y1: p.y, role: "react", delay: 0.15 + r() * 0.2 });
        if (side === 0) usedA++; else usedB++;
        return;
      }
      ions.push({ label: ion.label, color, x0, y0, x1: 22 + r() * 436, y1: 28 + r() * 170, role: "left", delay: r() * 0.2 });
      return;
    }
    ions.push({ label: ion.label, color, x0, y0, x1: 22 + r() * 436, y1: 28 + r() * 170, role: "spect", delay: r() * 0.2 });
  });
  place(A, 0); place(B, 1);
  return { ions, products, pairs };
}

export function NetIonic({ params }: SimProps) {
  const init = { mix: choice(params?.reaction, MIX_KEYS, "agcl"), CA: num(params, "concA", 0.1, 0.05, 0.5), VA: num(params, "volA", 50, 10, 100), CB: num(params, "concB", 0.1, 0.05, 0.5), VB: num(params, "volB", 50, 10, 100), progress: num(params, "progress", 0, 0, 1) };
  const [key, setKey] = useState(init.mix);
  const [CA, setCA] = useState(init.CA);
  const [VA, setVA] = useState(init.VA);
  const [CB, setCB] = useState(init.CB);
  const [VB, setVB] = useState(init.VB);
  const [p, setP] = useState(init.progress);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  useAnimation(running, (dt) => setP((v) => { const nv = Math.min(1, v + dt / 3.5); if (nv >= 1) setRunning(false); return nv; }));
  const m = MIXES[key];
  const res = mixResult(key, CA, VA, CB, VB);
  // mmol per drawn formula unit: a round number chosen so the larger solution shows about 10 units
  const UNIT = [0.25, 0.5, 1, 2.5, 5].find((u) => Math.max(CA * VA, CB * VB) / u <= 12) ?? 5;
  const uA = Math.max(1, Math.round((CA * VA) / UNIT)), uB = Math.max(1, Math.round((CB * VB) / UNIT));
  const scene = useMemo(() => buildMix(key, uA, uB), [key, uA, uB]);
  const H = 262;
  const divider = Math.max(0, 1 - p / 0.15);
  const pe = (d: number) => ease((p - d) / 0.6);
  const solid = m.react?.state === "s";
  const productShown = m.react ? ease((p - 0.75) / 0.2) : 0;
  const changed = (q: { t: string; spect?: boolean }[]) => q.map((x, i) => <span key={i}>{i > 0 && " + "}<span className={x.spect ? "text-muted line-through decoration-2" : "font-semibold"}>{x.t}</span></span>);
  const reset = () => { setKey(init.mix); setCA(init.CA); setVA(init.VA); setCB(init.CB); setVB(init.VB); setP(init.progress); setRunning(false); };
  const changeAnd = <T,>(f: (v: T) => void) => (v: T) => { f(v); setP(0); setRunning(false); };
  const spectators = m.react ? `${m.A[m.react.a === "cat" ? "an" : "cat"].label}, ${m.B[m.react.b === "cat" ? "an" : "cat"].label}` : `all: ${m.A.cat.label}, ${m.A.an.label}, ${m.B.cat.label}, ${m.B.an.label}`;
  const leftover = !m.react ? "—" : res.leftA > 1e-12 ? `${fmt(res.leftA * 1000, 2)} mmol ${m.A[m.react.a].label}` : res.leftB > 1e-12 ? `${fmt(res.leftB * 1000, 2)} mmol ${m.B[m.react.b].label}` : "none";
  return (
    <SimShell
      subject="chemistry"
      title="Net ionic equations"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mixing ${m.A.formula} with ${m.B.formula}. ${m.react ? `${m.A[m.react.a].label} and ${m.B[m.react.b].label} combine to form ${m.react.product}; the spectator ions ${spectators} stay dissolved and unchanged.` : "No product forms; every ion is a spectator."} Mixing ${Math.round(p * 100)}% complete.`} className="block h-auto w-full select-none">
            <rect x={12} y={18} width={456} height={226} rx={6} fill="var(--physics-soft)" opacity={0.55} stroke="var(--muted)" strokeWidth={2} />
            <text x={120} y={13} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--ink)">{m.A.formula}(aq)</text>
            <text x={360} y={13} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--ink)">{m.B.formula}(aq)</text>
            {divider > 0 && <rect x={237} y={18 + (1 - divider) * 226} width={6} height={226 * divider} fill="var(--muted)" />}
            {scene.ions.map((q, i) => {
              const e = pe(q.delay);
              const x = q.x0 + (q.x1 - q.x0) * e, y = q.y0 + (q.y1 - q.y0) * e;
              const asWater = q.role === "react" && !solid && productShown > 0.5;
              if (asWater) return null;
              const r = q.label.length > 3 ? 12 : 10.5;
              return (
                <g key={i} opacity={q.role === "spect" && p >= 1 ? 0.55 : 1}>
                  <circle cx={x} cy={y} r={r} fill={q.color} stroke={q.role === "react" && productShown > 0 ? (m.react?.color ?? "#fff") : "none"} strokeWidth={2} />
                  <text x={x} y={y + 3} textAnchor="middle" fontSize={q.label.length > 3 ? 7.5 : 8.5} fontWeight="700" fill="#fff">{q.label}</text>
                </g>
              );
            })}
            {m.react && !solid && productShown > 0.5 && scene.products.map((pt, i) => (
              <g key={`w${i}`}><circle cx={pt.x - 5} cy={pt.y - 4} r={3} fill="var(--surface)" stroke="var(--muted)" /><circle cx={pt.x + 5} cy={pt.y - 4} r={3} fill="var(--surface)" stroke="var(--muted)" /><circle cx={pt.x} cy={pt.y} r={5.5} fill="var(--danger)" /></g>
            ))}
            {m.react && solid && productShown > 0 && scene.pairs > 0 && (
              <text x={240} y={240 - Math.ceil(scene.pairs / 9) * 20 - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink)" opacity={productShown}>{m.react.product}(s) precipitate</text>
            )}
            <text x={W / 2} y={258} textAnchor="middle" fontSize="11" fill="var(--muted)">teal: cations · purple: anions · each drawn formula unit ≈ {UNIT} mmol</text>
          </svg>
          <div className="space-y-1 border-t border-line px-3 py-2 text-[13px] leading-snug sm:px-4">
            <p><span className="text-xs font-semibold text-muted">Molecular: </span>{m.molecular}</p>
            <p><span className="text-xs font-semibold text-muted">Complete ionic: </span>{changed(m.complete[0])} → {changed(m.complete[1])}</p>
            <p><span className="text-xs font-semibold text-muted">Net ionic: </span><span className="font-semibold text-[var(--chem)]">{m.net}</span></p>
          </div>
        </div>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-net-mix">Solutions to mix</label>
          <select id="c2-net-mix" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(e) => { setKey(e.target.value); setP(0); setRunning(false); }}>
            {MIX_KEYS.map((k) => <option key={k} value={k}>{MIXES[k].name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <Slider label={`[${m.A.formula}]`} value={CA} min={0.05} max={0.5} step={0.05} unit="M" onChange={changeAnd(setCA)} />
            <Slider label={`Volume ${m.A.formula}`} value={VA} min={10} max={100} step={5} unit="mL" onChange={changeAnd(setVA)} />
            <Slider label={`[${m.B.formula}]`} value={CB} min={0.05} max={0.5} step={0.05} unit="M" onChange={changeAnd(setCB)} />
            <Slider label={`Volume ${m.B.formula}`} value={VB} min={10} max={100} step={5} unit="mL" onChange={changeAnd(setVB)} />
          </div>
          <Slider label="Mixing progress" value={Math.round(p * 100)} min={0} max={100} step={1} unit="%" onChange={(v) => { setRunning(false); setP(v / 100); }} />
          <PlayButton running={running} done={p >= 1} labels={["Mix", "Pause", "Pour again"]} onToggle={() => { if (reduce) { setP(1); return; } setRunning((r) => !r); }} onRestart={() => { setP(0); setRunning(!reduce); }} />
        </>
      }
      readouts={[
        { label: m.react?.state === "s" ? `${m.react.product} precipitate` : m.react ? "Water formed" : "Product", value: m.react ? (m.react.state === "s" ? `${fmt(res.mass, 3)} g` : `${fmt(res.product * 1000, 2)} mmol`) : "none", emphasis: true },
        { label: "Spectator ions", value: spectators },
        { label: "Limiting ion", value: m.react ? res.limiting : "—" },
        { label: "Reacting ion left over", value: leftover },
      ]}
      assumptions={[
        "Soluble ionic compounds, strong acids and strong bases are written as separate ions; solids, liquids (water), gases and weak electrolytes stay together.",
        "Spectator ions appear unchanged on both sides of the complete ionic equation and cancel out of the net ionic equation.",
        "The product forms until the limiting ion runs out: moles of product = smaller of (moles of each reacting ion ÷ its coefficient). Precipitates are treated as completely insoluble.",
        "Molar masses: AgCl 143.32, BaSO₄ 233.39, PbI₂ 461.0 g/mol. The drawing is rounded to whole formula units; readouts use exact amounts.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Paper chromatography
// ---------------------------------------------------------------------------

export const DYES = [
  { key: "yellow", name: "Yellow", polarity: 0.2, color: "#e0a800" },
  { key: "red", name: "Red", polarity: 0.5, color: "#d1435b" },
  { key: "blue", name: "Blue", polarity: 0.85, color: "#3866d6" },
] as const;
export const SOLVENTS = { hexane: { name: "Hexane", polarity: 0 }, ethylacetate: { name: "Ethyl acetate", polarity: 0.3 }, ethanol: { name: "Ethanol", polarity: 0.65 }, water: { name: "Water", polarity: 0.9 } } as const;
type SolventKey = keyof typeof SOLVENTS;
const SOLVENT_KEYS = Object.keys(SOLVENTS) as SolventKey[];

/**
 * Retention factor from a two-phase partition model: a dye spends a fraction 1/(1 + k) of its
 * time in the moving solvent. ln k = a[(p − m)² − (p − σ)²] compares how unlike the dye is to the
 * mobile phase (polarity m) and to the stationary phase (polarity σ).
 */
export function rf(dyePolarity: number, mobile: number, stationary: number, a = 4) {
  const lnk = a * ((dyePolarity - mobile) ** 2 - (dyePolarity - stationary) ** 2);
  return 1 / (1 + Math.exp(lnk));
}

const SAMPLES: Record<string, { name: string; dyes: string[] }> = {
  black: { name: "Black ink", dyes: ["yellow", "red", "blue"] },
  green: { name: "Green ink", dyes: ["yellow", "blue"] },
  purple: { name: "Purple ink", dyes: ["red", "blue"] },
};

export function Chromatography({ params }: SimProps) {
  const init = {
    solvent: choice(params?.solvent, SOLVENT_KEYS, "hexane"),
    phase: choice(params?.stationary, ["paper", "reversed"] as const, "paper"),
    sample: choice(params?.sample, Object.keys(SAMPLES), "black"),
    front: num(params, "front", 0, 0, 8),
  };
  const [solvent, setSolvent] = useState<SolventKey>(init.solvent);
  const [phase, setPhase] = useState<"paper" | "reversed">(init.phase);
  const [sample, setSample] = useState(init.sample);
  const [front, setFront] = useState(init.front);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  // The front slows as it climbs (capillary rise: distance grows like √t), so step in d².
  useAnimation(running, (dt) => setFront((d) => { const nd = Math.min(8, Math.sqrt(d * d + dt * 12)); if (nd >= 8) setRunning(false); return nd; }));
  const sigma = phase === "paper" ? 1 : 0;
  const m = SOLVENTS[solvent].polarity;
  const rfs = DYES.map((d) => ({ ...d, rf: rf(d.polarity, m, sigma) }));
  const H = 300;
  const cm = 26, base = 270, origin = base - cm; // paper bottom at 270, origin line 1 cm up
  const y = (d: number) => origin - d * cm;
  const lanes = [{ label: SAMPLES[sample].name, dyes: SAMPLES[sample].dyes }, ...DYES.map((d) => ({ label: d.name, dyes: [d.key as string] }))];
  const laneX = (i: number) => 150 + i * 80;
  const reset = () => { setSolvent(init.solvent); setPhase(init.phase); setSample(init.sample); setFront(init.front); setRunning(false); };
  const restart = <T,>(f: (v: T) => void) => (v: T) => { f(v); setFront(0); setRunning(false); };
  return (
    <SimShell
      subject="chemistry"
      title="Paper chromatography and Rf"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${phase === "paper" ? "Polar paper" : "Nonpolar reversed-phase plate"} with ${SOLVENTS[solvent].name}. Solvent front at ${fmt(front, 1)} cm. Rf values: ${rfs.map((d) => `${d.name} ${fmt(d.rf, 2)}`).join(", ")}.`} className="block h-auto w-full select-none">
          {/* ruler */}
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <line x1={74} x2={84} y1={y(i)} y2={y(i)} stroke="var(--muted)" />
              <text x={70} y={y(i) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{i} cm</text>
            </g>
          ))}
          <line x1={84} x2={84} y1={y(0)} y2={y(8)} stroke="var(--muted)" />
          {/* paper */}
          <rect x={106} y={10} width={350} height={base - 10} fill={phase === "paper" ? "var(--surface)" : "var(--sunken)"} stroke="var(--line)" />
          <rect x={106} y={y(front)} width={350} height={base - y(front)} fill="var(--primary-soft)" opacity={0.7} />
          <rect x={96} y={base - 8} width={370} height={24} rx={4} fill="var(--primary)" opacity={0.25} />
          <line x1={106} x2={456} y1={origin} y2={origin} stroke="var(--muted)" strokeDasharray="4 3" />
          <text x={452} y={origin + 14} textAnchor="end" fontSize="11" fill="var(--muted)">origin (pencil line)</text>
          {front > 0.05 && <><line x1={106} x2={456} y1={y(front)} y2={y(front)} stroke="var(--primary)" strokeWidth={1.5} /><text x={452} y={y(front) - 5} textAnchor="end" fontSize="11" fill="var(--primary)">solvent front {fmt(front, 1)} cm</text></>}
          {lanes.map((ln, i) => (
            <g key={ln.label}>
              <text x={laneX(i)} y={H - 4} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink)">{ln.label}</text>
              {ln.dyes.map((k) => {
                const d = rfs.find((q) => q.key === k)!;
                const dist = d.rf * front;
                const r = 6 + Math.min(5, dist * 0.6);
                return <ellipse key={k} cx={laneX(i)} cy={y(dist)} rx={r} ry={r * 0.8} fill={d.color} opacity={0.78} style={{ mixBlendMode: "multiply" }} />;
              })}
            </g>
          ))}
        </svg>
      }
      controls={
        <>
          <Segmented label="Stationary phase" value={phase} options={[{ value: "paper", label: "Paper (polar)" }, { value: "reversed", label: "Coated (nonpolar)" }]} onChange={restart(setPhase)} />
          <Segmented label="Solvent (mobile phase)" value={solvent} options={SOLVENT_KEYS.map((k) => ({ value: k, label: SOLVENTS[k].name }))} onChange={restart(setSolvent)} />
          <Segmented label="Sample in the first lane" value={sample} options={Object.keys(SAMPLES).map((k) => ({ value: k, label: SAMPLES[k].name }))} onChange={setSample} />
          <Slider label="Solvent front distance" value={front} min={0} max={8} step={0.1} unit="cm" onChange={(v) => { setRunning(false); setFront(v); }} />
          <PlayButton running={running} done={front >= 8} labels={["Develop", "Pause", "Run again"]} onToggle={() => { if (reduce) { setFront(8); return; } setRunning((r) => !r); }} onRestart={() => { setFront(0); setRunning(!reduce); }} />
        </>
      }
      readouts={rfs.map((d) => ({ label: `${d.name} dye (${d.polarity < 0.35 ? "least polar" : d.polarity < 0.7 ? "medium" : "most polar"})`, value: `Rf ${fmt(d.rf, 2)} · ${fmt(d.rf * front, 1)} cm` })).concat([{ label: "Rf = spot ÷ front", value: front > 0 ? `front ${fmt(front, 1)} cm` : "develop first" }])}
      assumptions={[
        "Rf = distance moved by the spot ÷ distance moved by the solvent front, both measured from the origin line; it is between 0 and 1 and does not change as the front rises.",
        "Partition model: a dye moves only while dissolved in the solvent, so Rf = 1/(1 + k), where k grows the more alike the dye and the stationary phase are in polarity compared with the dye and the solvent.",
        "Polarities are on a 0 (nonpolar) to 1 (very polar) scale chosen for illustration; real Rf values depend on the exact dyes, paper and solvent.",
        "The solvent front rises quickly at first and then slows (distance grows roughly with √time).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Colligative properties
// ---------------------------------------------------------------------------

export const COLLIGATIVE_SOLUTES: Record<string, { name: string; M: number; i: number; ions: string[] }> = {
  sugar: { name: "Sucrose", M: 342.3, i: 1, ions: ["C₁₂H₂₂O₁₁"] },
  glycol: { name: "Ethylene glycol", M: 62.07, i: 1, ions: ["C₂H₆O₂"] },
  NaCl: { name: "NaCl", M: 58.44, i: 2, ions: ["Na⁺", "Cl⁻"] },
  CaCl2: { name: "CaCl₂", M: 110.98, i: 3, ions: ["Ca²⁺", "Cl⁻", "Cl⁻"] },
};
const COLL_KEYS = Object.keys(COLLIGATIVE_SOLUTES);
export const KF_WATER = 1.86, KB_WATER = 0.512;

export function colligative(grams: number, molarMass: number, kgSolvent: number, i: number, T = 298.15) {
  const molality = grams / molarMass / kgSolvent;
  const dTf = i * KF_WATER * molality;
  const dTb = i * KB_WATER * molality;
  // Osmotic pressure with molarity ≈ molality (dilute aqueous solution, density ≈ 1 kg/L)
  const osm = i * molality * 0.082057 * T;
  return { molality, dTf, dTb, Tf: -dTf, Tb: 100 + dTb, osm };
}

export function Colligative({ params }: SimProps) {
  const init = { solute: choice(params?.solute, COLL_KEYS, "NaCl"), grams: num(params, "grams", 29.2, 0, 60), water: num(params, "water", 500, 200, 1000) };
  const [key, setKey] = useState(init.solute);
  const [g, setG] = useState(init.grams);
  const [wg, setWg] = useState(init.water);
  const s = COLLIGATIVE_SOLUTES[key];
  const c = colligative(g, s.M, wg / 1000, s.i);
  const H = 290;
  // freezing panel: −20 … 2 °C ; boiling panel: 99 … 106 °C
  const fx = scale(-20, 2, 30, 300), bx = scale(99, 106, 30, 300);
  const units = Math.min(12, Math.round(c.molality * 4));
  const box = useMemo(() => { const r = rng(17); return Array.from({ length: 40 }, () => ({ x: 326 + r() * 132, y: 40 + r() * 200 })); }, []);
  const solPos = useMemo(() => { const r = rng(29); return Array.from({ length: 12 }, () => ({ x: 340 + r() * 104, y: 54 + r() * 172, a: r() * 6.28 })); }, []);
  const panel = (y0: number, title: string, sx: (v: number) => number, ticks: number[], pure: number, sol: number, d: number, color: string) => (
    <g>
      <text x={30} y={y0 - 8} fontSize="13" fontWeight="600" fill="var(--ink)">{title}</text>
      <line x1={sx(ticks[0])} x2={sx(ticks[ticks.length - 1])} y1={y0 + 30} y2={y0 + 30} stroke="var(--muted)" />
      {ticks.map((t) => <g key={t}><line x1={sx(t)} x2={sx(t)} y1={y0 + 26} y2={y0 + 34} stroke="var(--muted)" /><text x={sx(t)} y={y0 + 48} textAnchor="middle" fontSize="11" fill="var(--muted)">{t}</text></g>)}
      <line x1={sx(pure)} x2={sx(pure)} y1={y0} y2={y0 + 30} stroke="var(--muted)" strokeWidth={2} />
      <text x={sx(pure)} y={y0 - 2 + 70} textAnchor="middle" fontSize="11" fill="var(--muted)">pure water</text>
      <line x1={sx(sol)} x2={sx(sol)} y1={y0} y2={y0 + 30} stroke={color} strokeWidth={3} />
      <circle cx={sx(sol)} cy={y0 + 30} r={5} fill={color} />
      {d > 0.02 && <line x1={sx(pure)} x2={sx(sol)} y1={y0 + 12} y2={y0 + 12} stroke={color} strokeWidth={2} markerEnd="url(#c2-col-arrow)" />}
      <text x={sx(sol) + (sol < pure ? -6 : 6)} y={y0 + 8} textAnchor={sol < pure ? "end" : "start"} fontSize="12" fontWeight="600" fill={color}>{fmt(sol, 2)} °C</text>
    </g>
  );
  return (
    <SimShell
      subject="chemistry"
      title="Freezing-point depression and boiling-point elevation"
      onReset={() => { setKey(init.solute); setG(init.grams); setWg(init.water); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(g, 1)} g of ${s.name} in ${fmt(wg, 0)} g of water: molality ${fmt(c.molality, 3)} m, i = ${s.i}. Freezing point ${fmt(c.Tf, 2)} °C, boiling point ${fmt(c.Tb, 2)} °C.`} className="block h-auto w-full select-none">
          <defs><marker id="c2-col-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
          {panel(40, `Freezing point: ΔTf = ${fmt(c.dTf, 2)} °C lower`, fx, [-20, -15, -10, -5, 0], 0, Math.max(-20, c.Tf), c.dTf, "var(--primary)")}
          {panel(170, `Boiling point: ΔTb = ${fmt(c.dTb, 2)} °C higher`, bx, [99, 100, 101, 102, 103, 104, 105, 106], 100, Math.min(106, c.Tb), c.dTb, "var(--danger)")}
          <rect x={318} y={30} width={148} height={218} rx={6} fill="var(--physics-soft)" opacity={0.6} stroke="var(--line)" />
          {box.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3} fill="var(--danger)" opacity={0.3} />)}
          {solPos.slice(0, units).map((p, i) => (
            <g key={i}>
              {s.ions.map((ion, j) => {
                const a = p.a + (j * 2 * Math.PI) / s.ions.length;
                const d = s.i > 1 ? 11 : 0;
                const charge = ion.includes("⁺") ? CAT : ion.includes("⁻") ? AN : "var(--success)";
                return <circle key={j} cx={p.x + d * Math.cos(a)} cy={p.y + d * Math.sin(a)} r={s.i > 1 ? 6 : 8} fill={charge} />;
              })}
            </g>
          ))}
          <text x={392} y={22} textAnchor="middle" fontSize="12" fill="var(--muted)">{s.i} particle{s.i > 1 ? "s" : ""} per formula unit</text>
          <text x={392} y={266} textAnchor="middle" fontSize="11" fill="var(--muted)">{s.i > 1 ? "teal: cations · purple: anions" : "green: solute molecules"}</text>
          <text x={392} y={281} textAnchor="middle" fontSize="11" fill="var(--muted)">faint red: water</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Solute" value={key} options={COLL_KEYS.map((k) => ({ value: k, label: `${COLLIGATIVE_SOLUTES[k].name} (i = ${COLLIGATIVE_SOLUTES[k].i})` }))} onChange={setKey} />
          <Slider label="Mass of solute" value={g} min={0} max={60} step={0.1} unit="g" onChange={setG} />
          <Slider label="Mass of water" value={wg} min={200} max={1000} step={10} unit="g" onChange={setWg} />
        </>
      }
      readouts={[
        { label: "Molality m", value: `${fmt(c.molality, 3)} mol/kg`, emphasis: true },
        { label: "Particle molality i·m", value: `${fmt(s.i * c.molality, 3)} mol/kg` },
        { label: "Freezing point", value: `${fmt(c.Tf, 2)} °C` },
        { label: "Boiling point", value: `${fmt(c.Tb, 2)} °C` },
        { label: "Osmotic pressure at 25 °C", value: `${fmt(c.osm, 1)} atm` },
        { label: "Moles of solute", value: `${fmt(g / s.M, 3)} mol` },
      ]}
      assumptions={[
        "ΔTf = i·Kf·m and ΔTb = i·Kb·m, with water's Kf = 1.86 °C/m and Kb = 0.512 °C/m; molality m = mol solute ÷ kg water.",
        "The ideal van 't Hoff factor is used (NaCl 2, CaCl₂ 3). Ion pairing makes measured values a little smaller, e.g. about 1.9 for NaCl.",
        "Osmotic pressure Π = iMRT uses R = 0.08206 L·atm/(mol·K), T = 298 K and molarity ≈ molality, which holds only for dilute water solutions.",
        "The equations are accurate for dilute solutions; at several mol/kg they only estimate the effect. The particle box shows the ratio of particles, not their true numbers.",
      ]}
    />
  );
}
