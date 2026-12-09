// Group c3: ionic lattices, metals and alloys, and the four types of solids.
import { useMemo, useRef, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { flag, opt, PlayPause, seeded, Select, Toggle, W } from "./c3-common";

// ---------------------------------------------------------------------------
// Ionic lattice
// ---------------------------------------------------------------------------

/** Ionic compounds: charges, ionic radii (pm), measured lattice energy (kJ/mol), melting point (°C). */
export const SALTS: Record<string, { cat: string; an: string; q: [number, number]; r: [number, number]; U: number; mp: number }> = {
  NaCl: { cat: "Na⁺", an: "Cl⁻", q: [1, 1], r: [102, 181], U: 787, mp: 801 },
  NaF: { cat: "Na⁺", an: "F⁻", q: [1, 1], r: [102, 133], U: 923, mp: 993 },
  KCl: { cat: "K⁺", an: "Cl⁻", q: [1, 1], r: [138, 181], U: 715, mp: 770 },
  CaO: { cat: "Ca²⁺", an: "O²⁻", q: [2, 2], r: [100, 140], U: 3401, mp: 2613 },
  MgO: { cat: "Mg²⁺", an: "O²⁻", q: [2, 2], r: [72, 140], U: 3791, mp: 2852 },
};

/** Coulomb's-law ranking factor q₁q₂/(r₊ + r₋), relative to NaCl. */
export function coulombFactor(key: string) {
  const s = SALTS[key], ref = SALTS.NaCl;
  const f = (x: typeof s) => (x.q[0] * x.q[1]) / (x.r[0] + x.r[1]);
  return f(s) / f(ref);
}

/**
 * Electrostatic energy (units of q²/(4πε₀a)) of one ion in a row of alternating ions, interacting with
 * the next row a distance a away when that row is shifted sideways by s spacings. s = 0: opposite charges
 * line up (attraction); s = 1: like charges line up (repulsion).
 */
export function rowEnergy(s: number, terms = 200) {
  // window centred on s/2 with half-weighted end terms, so the alternating sum converges fast and stays symmetric
  let e = 0;
  for (let k = -terms; k <= terms + 1; k++) {
    const w = k === -terms || k === terms + 1 ? 0.5 : 1;
    e += (-w * (-1) ** Math.abs(k)) / Math.hypot(k - s, 1);
  }
  return e;
}

type IonState = "solid" | "molten" | "dissolved";

export function IonicLattice({ params }: SimProps) {
  const init = { salt: opt(params, "salt", Object.keys(SALTS), "NaCl"), shift: num(params, "shift", 0, 0, 1), state: opt<IonState>(params, "state", ["solid", "molten", "dissolved"], "solid") };
  const [salt, setSalt] = useState(init.salt);
  const [shift, setShift] = useState(init.shift);
  const [state, setState] = useState<IonState>(init.state);
  const s = SALTS[salt];
  const H = 270;
  const cols = 7, rows = 4;
  const k = 0.13; // px per pm
  const a = (s.r[0] + s.r[1]) * k; // centre spacing
  const x0 = 150 - ((cols - 1) * a) / 2 + 20, y0 = 52;
  const E = rowEnergy(shift), E0 = rowEnergy(0);
  const g = useMemo(() => seeded(salt.length * 97 + 3), [salt]);
  const jit = useMemo(() => Array.from({ length: cols * rows }, () => [g(), g()]), [g]);
  const ions = [] as { x: number; y: number; plus: boolean; i: number }[];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    const plus = (r + c) % 2 === 0;
    let x = x0 + c * a, y = y0 + r * a;
    if (state === "solid") { if (r < 2) x += shift * a; }
    else { x = 30 + jit[i][0] * 250; y = 40 + jit[i][1] * 160; }
    ions.push({ x, y, plus, i });
  }
  // aligned like charges across the slip plane (rows 1 and 2)
  const clash = state === "solid" && shift > 0.75;
  const ex = scale(0, 1, 330, W - 16), ey = scale(-0.16, 0.16, 180, 50);
  const ePath = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return `${i ? "L" : "M"}${ex(t).toFixed(1)},${ey(rowEnergy(t, 60)).toFixed(1)}`; }).join("");
  const conducts = state !== "solid";
  return (
    <SimShell
      subject="chemistry"
      title="Ionic lattice: charge, size and brittleness"
      onReset={() => { setSalt(init.salt); setShift(init.shift); setState(init.state); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${salt} ${state}: Coulomb factor ${fmt(coulombFactor(salt), 2)} times NaCl, lattice energy ${s.U} kJ/mol. ${state === "solid" ? `Top layers shifted ${fmt(shift * 100, 0)}% of a spacing; ${clash ? "like charges line up and repel" : "opposite charges still face each other"}.` : "Ions are free to move, so it conducts."}`} className="block h-auto w-full select-none">
          {state === "dissolved" && <rect x={20} y={28} width={280} height={190} rx={10} fill="var(--physics)" opacity={0.1} />}
          {state === "solid" && <line x1={20} x2={300} y1={y0 + 1.5 * a} y2={y0 + 1.5 * a} stroke="var(--line)" strokeDasharray="4 4" />}
          {ions.map((p) => (
            <g key={p.i}>
              <circle cx={p.x} cy={p.y} r={(p.plus ? s.r[0] : s.r[1]) * k * 0.92} fill={p.plus ? "var(--physics)" : "var(--chem)"} opacity={0.88}
                stroke={clash && (p.i >= cols && p.i < 3 * cols) ? "var(--danger)" : "none"} strokeWidth={2.5} />
              <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="14" fontWeight={700} fill="#fff">{p.plus ? "+" : "−"}</text>
            </g>
          ))}
          {state === "solid" && shift > 0 && <text x={30} y={y0 - 26} fontSize="12" fill="var(--muted)">top layers pushed → {fmt(shift * 100, 0)}% of a spacing</text>}
          {clash && <text x={160} y={H - 16} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--danger)">like charges line up: repulsion cracks the crystal</text>}
          {state !== "solid" && <text x={160} y={H - 16} textAnchor="middle" fontSize="13" fill="var(--muted)">{state === "molten" ? "melted: ions move freely" : "dissolved: ions spread through water"}</text>}
          {/* energy across the slip plane */}
          <text x={(ex(0) + ex(1)) / 2} y={34} textAnchor="middle" fontSize="12" fill="var(--muted)">energy between layers</text>
          <line x1={ex(0)} x2={ex(1)} y1={ey(0)} y2={ey(0)} stroke="var(--muted)" />
          <text x={ex(0) - 4} y={ey(0.12)} textAnchor="end" fontSize="11" fill="var(--danger)">+</text>
          <text x={ex(0) - 4} y={ey(-0.12)} textAnchor="end" fontSize="11" fill="var(--physics)">−</text>
          <path d={ePath} fill="none" stroke="var(--chem)" strokeWidth={2} />
          {state === "solid" && <circle cx={ex(shift)} cy={ey(E)} r={5} fill="var(--physics)" />}
          <text x={ex(0)} y={ey(-0.16) + 18} fontSize="11" fill="var(--muted)">0</text>
          <text x={ex(1)} y={ey(-0.16) + 18} textAnchor="end" fontSize="11" fill="var(--muted)">1 spacing</text>
          <text x={(ex(0) + ex(1)) / 2} y={ey(-0.16) + 34} textAnchor="middle" fontSize="11" fill="var(--muted)">shift of top layers</text>
          {/* conductivity tester */}
          <circle cx={ex(0.5)} cy={H - 30} r={11} fill={conducts ? "var(--warning)" : "var(--sunken)"} stroke="var(--muted)" />
          <text x={ex(0.5) + 18} y={H - 26} fontSize="12" fill="var(--muted)">{conducts ? "bulb lights" : "no current"}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Compound" value={salt} options={Object.entries(SALTS).map(([k2, v]) => ({ value: k2, label: `${k2} (${v.cat}, ${v.an})` }))} onChange={setSalt} />
          <Segmented label="State" value={state} options={[{ value: "solid", label: "Solid" }, { value: "molten", label: "Melted" }, { value: "dissolved", label: "Dissolved" }]} onChange={setState} />
          <Slider label="Push the top layers sideways" value={shift} min={0} max={1} step={0.05} disabled={state !== "solid"} format={(v) => `${fmt(v * 100, 0)}%`} onChange={setShift} />
        </>
      }
      readouts={[
        { label: "q₁q₂/r, relative to NaCl", value: `${fmt(coulombFactor(salt), 2)}×`, emphasis: true },
        { label: "Lattice energy (measured)", value: `${s.U.toLocaleString()} kJ/mol` },
        { label: "Melting point", value: `${s.mp.toLocaleString()} °C` },
        { label: "Layer energy vs. unshifted", value: state === "solid" ? (E > 0 ? "repulsive" : `${fmt((E / E0) * 100, 0)}% of full attraction`) : "—" },
      ]}
      assumptions={[
        "Ions are drawn to scale with Shannon ionic radii; a real crystal is a 3-D cubic lattice (each ion has 6 neighbours in NaCl), shown here as one 2-D slice.",
        "The Coulomb factor q₁q₂/(r₊ + r₋) ranks lattice energies; measured lattice energies are listed for comparison.",
        "The layer-energy graph sums Coulomb interactions between one ion and an entire neighbouring row of alternating ions as that row slides.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Metals and alloys
// ---------------------------------------------------------------------------

type Alloy = "pure" | "substitutional" | "interstitial";
/** Qualitative force needed to make layers slip, relative to the pure metal. */
export function slipThreshold(kind: Alloy, fraction: number) {
  const f = Math.min(Math.max(fraction, 0), 0.3);
  return kind === "pure" ? 1 : kind === "substitutional" ? 1 + 4 * f : 1 + 9 * f;
}

export function MetalAlloy({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const init = { kind: opt<Alloy>(params, "kind", ["pure", "substitutional", "interstitial"], "pure"), fraction: num(params, "fraction", 15, 0, 30), force: num(params, "force", 0, 0, 3), voltage: flag(params, "voltage", false) };
  const [kind, setKind] = useState<Alloy>(init.kind);
  const [pct, setPct] = useState(init.fraction);
  const [force, setForce] = useState(init.force);
  const [voltage, setVoltage] = useState(init.voltage);
  const [running, setRunning] = useState(!reduce);
  const H = 270, cols = 9, rows = 4, sp = 30, x0 = 40, y0 = 70;
  const thr = slipThreshold(kind, pct / 100);
  const slip = force > thr ? Math.min(1, (force - thr) / 0.6) : 0;
  const g = useMemo(() => seeded(17 + Math.round(pct) * 13 + kind.length), [pct, kind]);
  const special = useMemo(() => {
    const set = new Set<number>();
    const n = Math.round(((kind === "pure" ? 0 : pct) / 100) * cols * rows);
    while (set.size < n) set.add(Math.floor(g() * cols * rows));
    return set;
  }, [g, kind, pct]);
  const electrons = useRef(Array.from({ length: 40 }, (_, i) => ({ x: (i * 37) % (cols * sp), y: ((i * 53) % ((rows - 1) * sp + 20)) - 10, vx: 0, vy: 0 })));
  const [, force2] = useState(0);
  useAnimation(running, (dt) => {
    const gx = seeded(Math.floor(performance.now()));
    for (const e of electrons.current) {
      e.vx += (gx() - 0.5) * 400 * dt + (voltage ? 160 * dt : 0);
      e.vy += (gx() - 0.5) * 400 * dt;
      e.vx *= 0.9; e.vy *= 0.9;
      e.x += e.vx * dt * 6; e.y += e.vy * dt * 6;
      const wx = cols * sp, top = -10, bot = (rows - 1) * sp + 10;
      if (e.x > wx) e.x -= wx; if (e.x < 0) e.x += wx;
      if (e.y < top) { e.y = top; e.vy = Math.abs(e.vy); } if (e.y > bot) { e.y = bot; e.vy = -Math.abs(e.vy); }
    }
    force2((f) => f + 1);
  });
  const hostR = 13;
  const atoms = [] as { x: number; y: number; sub: boolean; i: number }[];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    atoms.push({ x: x0 + c * sp + (r < 2 ? slip * sp : 0), y: y0 + r * sp, sub: kind === "substitutional" && special.has(i), i });
  }
  const holes = kind === "interstitial" ? [...special].map((i) => { const r = i % (rows - 1), c = Math.floor(i / rows) % (cols - 1); return { x: x0 + c * sp + sp / 2 + (r < 1 ? slip * sp : 0), y: y0 + r * sp + sp / 2, i }; }) : [];
  const hardness = thr <= 1.01 ? "soft, malleable" : thr < 1.8 ? "harder" : "much harder, less malleable";
  return (
    <SimShell
      subject="chemistry"
      title="Metals and alloys"
      onReset={() => { setKind(init.kind); setPct(init.fraction); setForce(init.force); setVoltage(init.voltage); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${kind === "pure" ? "Pure metal" : `${kind} alloy with ${fmt(pct, 0)}% added atoms`}. Push ${fmt(force, 1)}, slip needs ${fmt(thr, 2)}: layers ${slip > 0 ? "slide" : "hold"}. ${voltage ? "Voltage applied: electrons drift." : ""}`} className="block h-auto w-full select-none">
          <rect x={x0 - 22} y={y0 - 24} width={cols * sp + 14} height={(rows - 1) * sp + 48} rx={10} fill="var(--math)" opacity={0.08} />
          <line x1={x0 - 22} x2={x0 + cols * sp} y1={y0 + 1.5 * sp} y2={y0 + 1.5 * sp} stroke="var(--line)" strokeDasharray="4 4" />
          {atoms.map((p) => <circle key={p.i} cx={p.x} cy={p.y} r={p.sub ? hostR * 1.12 : hostR} fill={p.sub ? "var(--warning)" : "var(--physics)"} opacity={0.85} />)}
          {holes.map((h) => <circle key={`h${h.i}`} cx={h.x} cy={h.y} r={5.5} fill="var(--ink)" />)}
          {electrons.current.map((e, i) => <circle key={i} cx={x0 - 12 + e.x} cy={y0 + e.y} r={2.4} fill="var(--math)" />)}
          {force > 0 && <g stroke="var(--danger)" strokeWidth={3} markerEnd="url(#c3m)"><line x1={x0 - 30 - force * 6} y1={y0 + sp / 2} x2={x0 - 22} y2={y0 + sp / 2} /></g>}
          <defs><marker id="c3m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--danger)" /></marker></defs>
          <text x={x0 - 22} y={y0 - 34} fontSize="12" fill="var(--muted)">{slip > 0 ? "top layers slide over the bottom ones" : force > 0 ? "layers hold: added atoms pin the slip plane" : "push the top layers to test malleability"}</text>
          {/* legend */}
          <g fontSize="12" fill="var(--muted)">
            <circle cx={360} cy={80} r={8} fill="var(--physics)" /><text x={374} y={84}>host cation</text>
            <circle cx={360} cy={104} r={9} fill="var(--warning)" /><text x={374} y={108}>similar-size atom</text>
            <circle cx={360} cy={128} r={4.5} fill="var(--ink)" /><text x={374} y={132}>small atom in a gap</text>
            <circle cx={360} cy={152} r={2.4} fill="var(--math)" /><text x={374} y={156}>mobile electron</text>
          </g>
          <circle cx={360} cy={H - 40} r={11} fill={voltage ? "var(--warning)" : "var(--sunken)"} stroke="var(--muted)" />
          <text x={378} y={H - 36} fontSize="12" fill="var(--muted)">{voltage ? "current flows" : "no voltage"}</text>
          <text x={x0 - 22} y={H - 14} fontSize="12" fill="var(--muted)">{kind === "substitutional" ? "e.g. brass: Zn replaces Cu" : kind === "interstitial" ? "e.g. steel: C fills gaps between Fe" : "e.g. pure copper or iron"}</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Material" value={kind} options={[{ value: "pure", label: "Pure" }, { value: "substitutional", label: "Substitutional" }, { value: "interstitial", label: "Interstitial" }]} onChange={setKind} />
          <Slider label="Added atoms" value={pct} min={0} max={30} step={1} unit="%" disabled={kind === "pure"} onChange={setPct} />
          <Slider label="Sideways push on the top layers" value={force} min={0} max={3} step={0.1} format={(v) => fmt(v, 1)} onChange={setForce} />
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Apply a voltage" checked={voltage} onChange={setVoltage} />
            <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
          </div>
        </>
      }
      readouts={[
        { label: "Push needed to slip", value: `${fmt(thr, 2)} (pure = 1)`, emphasis: true },
        { label: "Layers", value: slip > 0 ? "slide (deforms)" : "hold" },
        { label: "Behaviour", value: hardness },
        { label: "Electrical conductivity", value: "high: electrons are delocalized" },
      ]}
      assumptions={[
        "Electron-sea model: metal cations sit in a lattice surrounded by delocalized valence electrons, so layers can slide without breaking bonds and electrons carry current.",
        "Substitutional atoms are similar in size to the host; interstitial atoms are much smaller and sit in the gaps.",
        "The push needed to slip is a qualitative index, not a measured strength: it rises with the fraction of added atoms, more steeply for interstitial atoms. The electron motion is illustrative.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Types of solids
// ---------------------------------------------------------------------------

type SolidKind = "ionic" | "molecular" | "network" | "metallic";
export const SOLIDS: Record<string, { name: string; kind: SolidKind; mp: number; particles: string; forces: string; hard: string; condSolid: boolean; condLiquid: boolean; note?: string }> = {
  NaCl: { name: "NaCl (table salt)", kind: "ionic", mp: 801, particles: "Na⁺ and Cl⁻ ions", forces: "ionic bonds", hard: "hard, brittle", condSolid: false, condLiquid: true },
  MgO: { name: "MgO (magnesia)", kind: "ionic", mp: 2852, particles: "Mg²⁺ and O²⁻ ions", forces: "ionic bonds (±2 charges)", hard: "very hard, brittle", condSolid: false, condLiquid: true },
  ice: { name: "H₂O (ice)", kind: "molecular", mp: 0, particles: "H₂O molecules", forces: "hydrogen bonds", hard: "soft", condSolid: false, condLiquid: false },
  I2: { name: "I₂ (iodine)", kind: "molecular", mp: 114, particles: "I₂ molecules", forces: "London dispersion", hard: "soft", condSolid: false, condLiquid: false },
  CO2: { name: "CO₂ (dry ice)", kind: "molecular", mp: -78, particles: "CO₂ molecules", forces: "London dispersion", hard: "soft", condSolid: false, condLiquid: false, note: "sublimes at −78 °C (1 atm)" },
  SiO2: { name: "SiO₂ (quartz)", kind: "network", mp: 1713, particles: "Si and O atoms", forces: "covalent bonds throughout", hard: "very hard", condSolid: false, condLiquid: false },
  Cu: { name: "Cu (copper)", kind: "metallic", mp: 1085, particles: "Cu cations + electron sea", forces: "metallic bonding", hard: "malleable, ductile", condSolid: true, condLiquid: true },
  Na: { name: "Na (sodium)", kind: "metallic", mp: 98, particles: "Na cations + electron sea", forces: "metallic bonding (1 e⁻ per atom)", hard: "soft, malleable", condSolid: true, condLiquid: true },
};

export function SolidTypes({ params }: SimProps) {
  const init = { sub: opt(params, "substance", Object.keys(SOLIDS), "NaCl"), T: num(params, "T", 25, -100, 3000) };
  const [sub, setSub] = useState(init.sub);
  const [T, setT] = useState(init.T);
  const s = SOLIDS[sub];
  const melted = T >= s.mp;
  const conducts = melted ? s.condLiquid : s.condSolid;
  const H = 260;
  const g = useMemo(() => seeded(sub.length * 11 + 5), [sub]);
  const jit = useMemo(() => Array.from({ length: 48 }, () => [g() - 0.5, g() - 0.5, g()]), [g]);
  const cols = 6, rows = 4, sp = 38, x0 = 50, y0 = 60;
  const items = [] as { x: number; y: number; c: number; r: number; i: number; rot: number }[];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    const amp = melted ? (s.kind === "molecular" && sub === "CO2" ? 26 : 16) : 2 + (3 * Math.max(0, T + 100)) / (s.mp + 200);
    items.push({ x: x0 + c * sp + jit[i][0] * amp * 2, y: y0 + r * sp + jit[i][1] * amp * 2 + (melted ? 10 : 0), c, r, i, rot: melted ? jit[i][2] * 180 : 0 });
  }
  const parts = items.map((p) => {
    if (s.kind === "ionic") {
      const plus = (p.r + p.c) % 2 === 0;
      return <g key={p.i}><circle cx={p.x} cy={p.y} r={plus ? 10 : 15} fill={plus ? "var(--physics)" : "var(--chem)"} opacity={0.85} /><text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="12" fontWeight={700} fill="#fff">{plus ? "+" : "−"}</text></g>;
    }
    if (s.kind === "molecular") {
      return <g key={p.i} transform={`rotate(${p.rot} ${p.x} ${p.y})`}><circle cx={p.x - 6} cy={p.y} r={8} fill="var(--math)" opacity={0.8} /><circle cx={p.x + 6} cy={p.y} r={8} fill="var(--math)" opacity={0.8} /></g>;
    }
    if (s.kind === "metallic") return <circle key={p.i} cx={p.x} cy={p.y} r={13} fill="var(--physics)" opacity={0.85} />;
    return <circle key={p.i} cx={p.x} cy={p.y} r={(p.r + p.c) % 2 ? 6 : 10} fill={(p.r + p.c) % 2 ? "var(--danger)" : "var(--warning)"} />;
  });
  const bonds = s.kind === "network" ? items.flatMap((p) => items.filter((q) => (q.i === p.i + 1 && q.c > 0) || q.i === p.i + cols).filter((q) => !melted || Math.hypot(q.x - p.x, q.y - p.y) < sp * 1.15).map((q) => <line key={`${p.i}-${q.i}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--ink)" strokeOpacity={0.5} strokeWidth={2.5} />)) : null;
  const ts = scale(-100, 3000, 330, W - 20);
  return (
    <SimShell
      subject="chemistry"
      title="Types of solids"
      onReset={() => { setSub(init.sub); setT(init.T); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${s.name}, a ${s.kind} solid, at ${fmt(T, 0)} °C: ${melted ? (sub === "CO2" ? "sublimed" : "melted") : "solid"}; melting point ${s.mp} °C; ${conducts ? "conducts electricity" : "does not conduct"}.`} className="block h-auto w-full select-none">
          {bonds}
          {s.kind === "metallic" && Array.from({ length: 30 }, (_, i) => <circle key={`e${i}`} cx={x0 - 10 + ((i * 41) % (cols * sp))} cy={y0 - 10 + ((i * 23) % (rows * sp))} r={2.4} fill="var(--math)" />)}
          {parts}
          <text x={x0 - 20} y={30} fontSize="13" fontWeight={700} fill="var(--ink)">{s.kind === "network" ? "covalent network" : s.kind} solid · {melted ? (sub === "CO2" ? "gas (sublimed)" : "liquid") : "solid"}</text>
          {/* thermometer scale */}
          <line x1={ts(-100)} x2={ts(3000)} y1={90} y2={90} stroke="var(--line)" strokeWidth={6} strokeLinecap="round" />
          <line x1={ts(-100)} x2={ts(T)} y1={90} y2={90} stroke="var(--chem)" strokeWidth={6} strokeLinecap="round" />
          <line x1={ts(s.mp)} x2={ts(s.mp)} y1={78} y2={102} stroke="var(--ink)" strokeWidth={2} />
          <text x={ts(s.mp)} y={72} textAnchor="middle" fontSize="11" fill="var(--ink)">{sub === "CO2" ? "sublimes" : "melts"} {s.mp} °C</text>
          <text x={ts(-100)} y={118} fontSize="11" fill="var(--muted)">−100</text>
          <text x={ts(3000)} y={118} textAnchor="end" fontSize="11" fill="var(--muted)">3000 °C</text>
          <circle cx={ts(-100) + 10} cy={170} r={13} fill={conducts ? "var(--warning)" : "var(--sunken)"} stroke="var(--muted)" />
          <text x={ts(-100) + 30} y={174} fontSize="12" fill="var(--muted)">{conducts ? "conducts" : "no current"}</text>
          <text x={x0 - 20} y={H - 12} fontSize="12" fill="var(--muted)">{s.particles} · {s.forces}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Substance" value={sub} options={Object.entries(SOLIDS).map(([k2, v]) => ({ value: k2, label: `${v.name}: ${v.kind === "network" ? "network" : v.kind}` }))} onChange={setSub} />
          <Slider label="Temperature" value={T} min={-100} max={3000} step={1} unit="°C" onChange={setT} />
        </>
      }
      readouts={[
        { label: "Type", value: s.kind === "network" ? "covalent network" : s.kind, emphasis: true },
        { label: "Melting point (1 atm)", value: s.note ?? `${s.mp.toLocaleString()} °C` },
        { label: "Conducts as solid / liquid", value: `${s.condSolid ? "yes" : "no"} / ${s.condLiquid ? "yes" : "no"}` },
        { label: "Hardness", value: s.hard },
      ]}
      assumptions={[
        "Melting points are at 1 atm; CO₂ sublimes rather than melts at 1 atm.",
        "Conductivity needs mobile charged particles: ions in melted or dissolved ionic compounds, electrons in metals. Molecular and network solids (except graphite) don't conduct.",
        "Pictures are schematic 2-D slices; particle jiggle grows with temperature, and above the melting point long-range order is lost.",
      ]}
    />
  );
}
