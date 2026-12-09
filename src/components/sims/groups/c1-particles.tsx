// Particle-level chemistry (group c1): a small engine that places molecules and
// ions in a box and morphs one arrangement into another, plus three sims built
// on it: classifying matter, physical vs chemical change, and reaction types.

import { Pause, Play } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button, cx } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { ATOMIC_MASS, CATIONS, ANIONS, chargeSup, elStyle, findIon, gcd, ionPart, ionRatio, sub, type Ion } from "./c1-chemdata";

const W = 480;
/** Drawing scale for molecules (offsets and radii), so particles stay readable on phones. */
const S = 1.25;

// ---------------------------------------------------------------------------
// Engine: templates, layouts, atom mapping
// ---------------------------------------------------------------------------

export interface TAtom { el: string; dx: number; dy: number; label?: string; r?: number; fill?: string; text?: string }
export interface Template { atoms: TAtom[]; bonds: [number, number][]; name: string }

const single = (el: string, name: string): Template => ({ atoms: [{ el, dx: 0, dy: 0 }], bonds: [], name });
const ionT = (el: string, label: string, name: string, r?: number, fill?: string, text?: string): Template => ({ atoms: [{ el, dx: 0, dy: 0, label, r, fill, text }], bonds: [], name });

export const TEMPLATES: Record<string, Template> = {
  He: single("He", "He"),
  Ar: single("Ar", "Ar"),
  Fe: single("Fe", "Fe"),
  Cu: single("Cu", "Cu"),
  Zn: single("Zn", "Zn"),
  Ag: single("Ag", "Ag"),
  Mg: single("Mg", "Mg"),
  Al: { atoms: [{ el: "Al", dx: 0, dy: 0, fill: "#a7b4c8", text: "#17233b" }], bonds: [], name: "Al" },
  S: single("S", "S"),
  H2: { atoms: [{ el: "H", dx: -6, dy: 0 }, { el: "H", dx: 6, dy: 0 }], bonds: [[0, 1]], name: "H₂" },
  O2: { atoms: [{ el: "O", dx: -9, dy: 0 }, { el: "O", dx: 9, dy: 0 }], bonds: [[0, 1]], name: "O₂" },
  N2: { atoms: [{ el: "N", dx: -9, dy: 0 }, { el: "N", dx: 9, dy: 0 }], bonds: [[0, 1]], name: "N₂" },
  H2O: { atoms: [{ el: "O", dx: 0, dy: -2 }, { el: "H", dx: -11, dy: 7 }, { el: "H", dx: 11, dy: 7 }], bonds: [[0, 1], [0, 2]], name: "H₂O" },
  H2O2: { atoms: [{ el: "H", dx: -21, dy: -7 }, { el: "O", dx: -9, dy: 0 }, { el: "O", dx: 9, dy: 0 }, { el: "H", dx: 21, dy: 7 }], bonds: [[0, 1], [1, 2], [2, 3]], name: "H₂O₂" },
  CO2: { atoms: [{ el: "O", dx: -18, dy: 0 }, { el: "C", dx: 0, dy: 0 }, { el: "O", dx: 18, dy: 0 }], bonds: [[0, 1], [1, 2]], name: "CO₂" },
  CH4: { atoms: [{ el: "C", dx: 0, dy: 0 }, { el: "H", dx: 0, dy: -14 }, { el: "H", dx: 14, dy: 0 }, { el: "H", dx: 0, dy: 14 }, { el: "H", dx: -14, dy: 0 }], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]], name: "CH₄" },
  FeS: { atoms: [{ el: "Fe", dx: -10, dy: 0 }, { el: "S", dx: 10, dy: 0 }], bonds: [[0, 1]], name: "FeS" },
  SiO2: { atoms: [{ el: "O", dx: -17, dy: 0 }, { el: "Si", dx: 0, dy: 0 }, { el: "O", dx: 17, dy: 0 }], bonds: [[0, 1], [1, 2]], name: "SiO₂" },
  "Na+": ionT("Na", "Na⁺", "Na⁺"),
  "Cl-": ionT("Cl", "Cl⁻", "Cl⁻"),
};

/** A single-circle ion for solution chemistry (polyatomic ions drawn as one particle). */
const POLY_FILL: Record<string, string> = { NO3: "#5b7bd5", SO4: "#d9b310", OH: "#e07b8a", CO3: "#7a8699", Cl: "var(--success)", I: "#8b5fbf", Br: "#a0522d", PO4: "#c27c0e", C2H3O2: "#7a8699" };
export function ionTemplate(ion: Ion): Template {
  const key = `ion:${ion.id}`;
  if (!TEMPLATES[key]) {
    const el = ion.sym.replace(/[₀-₉]/g, "");
    const label = `${ion.sym}${chargeSup(ion.charge)}`;
    const base = elStyle(ion.poly ? "" : ion.sym);
    const fill = POLY_FILL[ion.id] ?? (ion.charge < 0 ? "var(--muted)" : base.fill);
    TEMPLATES[key] = { atoms: [{ el: ion.poly ? ion.id : el, dx: 0, dy: 0, label, r: ion.poly ? 15 : 12, fill, text: ion.id === "SO4" || ion.id === "Ag" || ion.id === "Cu2" || ion.id === "Zn" ? "#17233b" : "#fff" }], bonds: [], name: label };
  }
  return TEMPLATES[key];
}

export interface Placed { sp: string; x: number; y: number; rot?: number; jig?: number }
export interface Box { x0: number; y0: number; x1: number; y1: number }

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scatter species at random but non-overlapping positions (deterministic for a seed). */
export function scatter(list: string[], box: Box, seed: number, jig = 3, minDist = 34): Placed[] {
  const r = rng(seed);
  const out: Placed[] = [];
  for (const sp of list) {
    let best = { x: 0, y: 0, d: -1 };
    for (let k = 0; k < 60; k++) {
      const x = box.x0 + r() * (box.x1 - box.x0), y = box.y0 + r() * (box.y1 - box.y0);
      const d = out.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.y - y)), Infinity);
      if (d > best.d) best = { x, y, d };
      if (d >= minDist) break;
    }
    out.push({ sp, x: best.x, y: best.y, rot: r() * 360, jig });
  }
  return out;
}

/** Place species on a grid, left to right, top to bottom. */
export function lattice(list: string[], x0: number, y0: number, cols: number, dx: number, dy: number, jig = 1, rot = 0): Placed[] {
  return list.map((sp, i) => ({ sp, x: x0 + (i % cols) * dx, y: y0 + Math.floor(i / cols) * dy, rot, jig }));
}

export const rep = (sp: string, n: number) => Array.from({ length: n }, () => sp);
/** Interleave lists: [a,a],[b] → a,b,a */
export function interleave(...lists: string[][]) {
  const out: string[] = [];
  const max = Math.max(...lists.map((l) => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

export interface AtomPos { el: string; x: number; y: number; mol: number; t: TAtom; jig: number }

export function atomsOf(placed: Placed[]): AtomPos[] {
  const out: AtomPos[] = [];
  placed.forEach((p, mol) => {
    const tpl = TEMPLATES[p.sp];
    const a = ((p.rot ?? 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    for (const t of tpl.atoms) out.push({ el: t.el, x: p.x + S * (t.dx * c - t.dy * s), y: p.y + S * (t.dx * s + t.dy * c), mol, t, jig: p.jig ?? 2 });
  });
  return out;
}

/** Count atoms of each element (or each single-particle ion) in an arrangement. */
export function countAtoms(placed: Placed[]) {
  const out: Record<string, number> = {};
  for (const a of atomsOf(placed)) out[a.el] = (out[a.el] ?? 0) + 1;
  return out;
}

export function speciesCounts(placed: Placed[]) {
  const out: Record<string, number> = {};
  for (const p of placed) out[p.sp] = (out[p.sp] ?? 0) + 1;
  return out;
}

export const sameCounts = (a: Record<string, number>, b: Record<string, number>) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if ((a[k] ?? 0) !== (b[k] ?? 0)) return false;
  return true;
};

/** Mass in atomic mass units, using element masses (ions are treated by their element). */
export const massOf = (placed: Placed[]) => Object.entries(countAtoms(placed)).reduce((m, [el, n]) => m + (ATOMIC_MASS[el] ?? 0) * n, 0);

/**
 * For each atom of `after`, the index of the atom of `before` it came from.
 * Whole molecules are matched when the same species exist on both sides
 * (a physical change); otherwise atoms are matched by element, nearest first.
 * Returns null when the atoms are not conserved.
 */
export function mapAtoms(before: Placed[], after: Placed[]): number[] | null {
  if (!sameCounts(countAtoms(before), countAtoms(after))) return null;
  const A = atomsOf(before), B = atomsOf(after);
  const map: number[] = new Array(B.length).fill(-1);
  const used = new Array(A.length).fill(false);
  // first offset of each molecule's atoms
  const startA: number[] = [], startB: number[] = [];
  { let k = 0; before.forEach((p, i) => { startA[i] = k; k += TEMPLATES[p.sp].atoms.length; }); }
  { let k = 0; after.forEach((p, i) => { startB[i] = k; k += TEMPLATES[p.sp].atoms.length; }); }
  const molUsed = new Array(before.length).fill(false);
  after.forEach((p, j) => {
    let best = -1, bd = Infinity;
    before.forEach((q, i) => {
      if (molUsed[i] || q.sp !== p.sp) return;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) {
      molUsed[best] = true;
      const n = TEMPLATES[p.sp].atoms.length;
      for (let k = 0; k < n; k++) { map[startB[j] + k] = startA[best] + k; used[startA[best] + k] = true; }
    }
  });
  B.forEach((b, j) => {
    if (map[j] >= 0) return;
    let best = -1, bd = Infinity;
    A.forEach((a, i) => {
      if (used[i] || a.el !== b.el) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bd) { bd = d; best = i; }
    });
    map[j] = best;
    if (best >= 0) used[best] = true;
  });
  return map.every((m) => m >= 0) ? map : null;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

/** Draw the morph between two arrangements at progress t (0–1); clock drives thermal jiggle. */
function Morph({ before, after, t, clock, labels = true }: { before: Placed[]; after: Placed[]; t: number; clock: number; labels?: boolean }) {
  const A = useMemo(() => atomsOf(before), [before]);
  const B = useMemo(() => atomsOf(after), [after]);
  const map = useMemo(() => mapAtoms(before, after), [before, after]);
  if (!map) return <text x={W / 2} y={120} textAnchor="middle" fill="var(--danger)">Atoms not conserved</text>;
  const e = ease(Math.min(1, Math.max(0, t)));
  // positions of each "after" atom
  const pos = B.map((b, j) => {
    const a = A[map[j]];
    const jig = a.jig + (b.jig - a.jig) * e;
    const ph = j * 1.7;
    return {
      x: a.x + (b.x - a.x) * e + jig * Math.sin(clock * 3.1 + ph),
      y: a.y + (b.y - a.y) * e + jig * Math.cos(clock * 2.6 + ph * 1.3),
    };
  });
  // inverse map so "before" bonds can be drawn at the moving atoms
  const inv: number[] = [];
  map.forEach((i, j) => { inv[i] = j; });
  const bondFade = Math.min(1, Math.max(0, (t - 0.3) / 0.3));
  const lines: ReactNode[] = [];
  const bondsOf = (placed: Placed[], first: (k: number) => number, op: number, key: string) => {
    let k = 0;
    placed.forEach((p, m) => {
      const tpl = TEMPLATES[p.sp];
      for (const [u, v] of tpl.bonds) {
        const pu = pos[first(k + u)], pv = pos[first(k + v)];
        if (op > 0.01) lines.push(<line key={`${key}${m}-${u}-${v}`} x1={pu.x} y1={pu.y} x2={pv.x} y2={pv.y} stroke="var(--ink)" strokeOpacity={0.55 * op} strokeWidth={4} strokeLinecap="round" />);
      }
      k += tpl.atoms.length;
    });
  };
  const same = before === after;
  bondsOf(before, (i) => inv[i], same ? 1 : 1 - bondFade, "b");
  if (!same) bondsOf(after, (j) => j, bondFade, "a");
  return (
    <g>
      {lines}
      {B.map((b, j) => {
        const src = A[map[j]].t, dst = b.t;
        const t2 = e > 0.5 ? dst : src;
        const st = elStyle(b.el);
        const r = (t2.r ?? st.r) * S;
        return (
          <g key={j}>
            <circle cx={pos[j].x} cy={pos[j].y} r={r} fill={t2.fill ?? st.fill} stroke="var(--ink)" strokeOpacity={0.35} strokeWidth={1} />
            {labels && <text x={pos[j].x} y={pos[j].y + (r > 11 ? 4 : 3.2)} textAnchor="middle" fontSize={t2.label && t2.label.length > 3 ? 9.5 : r > 11 ? 11 : 9} fontWeight={700} fill={t2.text ?? st.text}>{t2.label ?? b.el}</text>}
          </g>
        );
      })}
    </g>
  );
}

/** Progress + play control for a change that runs from 0 to 1. */
function useRun(initial = 0, seconds = 3) {
  const reduce = usePrefersReducedMotion();
  const [t, setT] = useState(initial);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const [motion, setMotion] = useState(!reduce);
  useAnimation(running || (motion && !reduce), (dt) => {
    setClock((c) => c + dt);
    if (running) setT((x) => {
      const n = Math.min(1, x + dt / seconds);
      if (n >= 1) setRunning(false);
      return n;
    });
  });
  const play = () => {
    if (reduce) { setT(1); return; }
    if (t >= 1) setT(0);
    setRunning((r) => !(r && t < 1));
  };
  return { t, setT: (v: number) => { setRunning(false); setT(v); }, running, play, clock, motion, setMotion, reduce, reset: () => { setRunning(false); setT(initial); } };
}

function RunControls({ run, label }: { run: ReturnType<typeof useRun>; label: string }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={run.play}>{run.running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> {run.t >= 1 ? "Replay" : "Run"}</>}</Button>
        {!run.reduce && (
          <Button variant="secondary" onClick={() => run.setMotion(!run.motion)} aria-pressed={run.motion}>
            {run.motion ? "Freeze jiggle" : "Thermal jiggle"}
          </Button>
        )}
      </div>
      <Slider label={label} value={Math.round(run.t * 100)} min={0} max={100} step={1} unit="%" onChange={(v) => run.setT(v / 100)} />
    </div>
  );
}

const Select = ({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) => (
  <label className="block text-sm font-semibold">
    {label}
    <select className="mt-1 block w-full rounded-md border border-line bg-surface p-2 font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

const fmtCounts = (c: Record<string, number>) => Object.entries(c).map(([k, v]) => `${v} ${TEMPLATES[k]?.name ?? k}`).join(", ");
const atomList = (c: Record<string, number>) => Object.entries(c).map(([k, v]) => `${k.length > 2 ? findIon(ANIONS, k).sym : k} ${v}`).join(" · ");

const BOX: Box = { x0: 30, y0: 30, x1: W - 30, y1: 225 };
const H = 250;

// ---------------------------------------------------------------------------
// Classifying matter
// ---------------------------------------------------------------------------

type Kind = "element" | "compound" | "homogeneous" | "heterogeneous";
type Method = "filtration" | "evaporation" | "distillation" | "chromatography" | "magnet";
export interface Sample {
  id: string;
  name: string;
  kind: Kind;
  scene: () => Placed[];
  why: string;
  separate: Partial<Record<Method, string>>;
}

const clump = (sp: string[], cx: number, cy: number, cols: number, dx: number, dy: number, jig = 0.8) => lattice(sp, cx - ((cols - 1) * dx) / 2, cy, cols, dx, dy, jig);

export const SAMPLES: Sample[] = [
  { id: "helium", name: "Helium gas", kind: "element", scene: () => scatter(rep("He", 12), BOX, 3, 6), why: "Every particle is the same single kind of atom.", separate: {} },
  { id: "oxygen", name: "Oxygen gas (O₂)", kind: "element", scene: () => scatter(rep("O2", 10), BOX, 5, 6), why: "The particles are molecules, but every atom in them is oxygen: still an element.", separate: {} },
  { id: "water", name: "Pure water", kind: "compound", scene: () => scatter(rep("H2O", 12), BOX, 7, 3), why: "One kind of particle, each made of two different elements bonded in a fixed 2 H : 1 O ratio.", separate: {} },
  { id: "iron-sulfide", name: "Iron(II) sulfide", kind: "compound", scene: () => lattice(rep("FeS", 15), 85, 60, 5, 78, 50, 1), why: "Iron and sulfur are chemically bonded in a fixed 1 : 1 ratio. A magnet cannot pull the iron out.", separate: {} },
  { id: "air", name: "Air", kind: "homogeneous", scene: () => scatter([...rep("N2", 8), ...rep("O2", 3), "Ar"], BOX, 11, 6), why: "Several kinds of particles (N₂, O₂, Ar) spread evenly: a homogeneous mixture of elements.", separate: { distillation: "Cooling air until it liquefies, then distilling it separates nitrogen (boils at −196 °C) from oxygen (−183 °C) and argon." } },
  { id: "salt-water", name: "Salt water", kind: "homogeneous", scene: () => scatter([...rep("H2O", 10), "Na+", "Cl-", "Na+", "Cl-"], BOX, 13, 3), why: "Water molecules with Na⁺ and Cl⁻ ions spread evenly: a solution (homogeneous mixture). Its saltiness can vary.", separate: { evaporation: "Boil off the water and solid salt is left behind.", distillation: "Boil the water and condense the vapor: you collect pure water and the salt stays in the flask.", filtration: "Does not work: dissolved ions pass straight through filter paper." } },
  { id: "brass", name: "Brass (alloy)", kind: "homogeneous", scene: () => lattice(["Cu", "Zn", "Cu", "Cu", "Zn", "Cu", "Cu", "Cu", "Zn", "Cu", "Zn", "Cu", "Cu", "Cu", "Zn", "Cu", "Cu", "Zn", "Cu", "Cu", "Cu", "Zn", "Cu", "Cu", "Cu", "Zn", "Cu", "Cu", "Zn", "Cu", "Cu", "Cu"], 72, 52, 8, 48, 46, 1), why: "Copper and zinc atoms are mixed evenly but not bonded in a fixed ratio: a solid solution.", separate: { distillation: "Very hot, but it works: zinc boils at 907 °C, far below copper (2562 °C), so zinc vapor can be boiled off molten brass.", magnet: "Does not work: neither copper nor zinc is magnetic." } },
  { id: "iron-sulfur", name: "Iron filings + sulfur powder", kind: "heterogeneous", scene: () => [...clump(rep("Fe", 6), 110, 150, 3, 29, 29), ...clump(rep("S", 6), 260, 70, 3, 29, 29), ...clump(rep("Fe", 4), 370, 165, 2, 29, 29), ...clump(rep("S", 4), 380, 55, 2, 29, 29), ...clump(rep("Fe", 4), 230, 175, 2, 29, 29)], why: "Separate grains of iron and of sulfur that you could pick apart: a heterogeneous mixture.", separate: { magnet: "A magnet pulls out the iron grains; the sulfur stays behind.", filtration: "Does not work: both are solids that don't dissolve in water." } },
  { id: "sand-water", name: "Sand in water", kind: "heterogeneous", scene: () => [...scatter(rep("H2O", 9), { x0: 40, y0: 35, x1: W - 40, y1: 140 }, 17, 3), ...clump(rep("SiO2", 6), 150, 175, 2, 44, 22), ...clump(rep("SiO2", 4), 330, 185, 2, 44, 22)], why: "Sand grains sit in clumps that settle out: visibly different regions.", separate: { filtration: "Filter paper traps the sand; water runs through.", evaporation: "Works, but slowly: the water boils away and the sand is left." } },
];

const KIND_LABEL: Record<Kind, string> = { element: "Element", compound: "Compound", homogeneous: "Homogeneous mixture", heterogeneous: "Heterogeneous mixture" };
const METHODS: { value: Method; label: string }[] = [
  { value: "filtration", label: "Filtration" },
  { value: "evaporation", label: "Evaporation" },
  { value: "distillation", label: "Distillation" },
  { value: "magnet", label: "Magnet" },
];

/** Classify from the particle picture: one kind of particle with one element → element, etc. */
export function classifyScene(placed: Placed[], clumped: boolean): Kind {
  const species = Object.keys(speciesCounts(placed));
  if (species.length === 1) {
    const els = new Set(TEMPLATES[species[0]].atoms.map((a) => a.el));
    return els.size === 1 ? "element" : "compound";
  }
  return clumped ? "heterogeneous" : "homogeneous";
}

export function MatterClassifier({ params }: SimProps) {
  const start = SAMPLES.find((s) => s.id === params?.sample)?.id ?? "water";
  const [id, setId] = useState(start);
  const [guess, setGuess] = useState<Kind | null>(null);
  const [method, setMethod] = useState<Method | null>(null);
  const run = useRun(0);
  const sample = SAMPLES.find((s) => s.id === id)!;
  const scene = useMemo(() => sample.scene(), [sample]);
  const species = speciesCounts(scene);
  const elements = Object.keys(countAtoms(scene));
  const isMix = sample.kind === "homogeneous" || sample.kind === "heterogeneous";
  const choose = (v: string) => { setId(v); setGuess(null); setMethod(null); };
  const sep = method ? sample.separate[method] ?? (isMix ? "Does not separate this mixture." : "") : "";
  return (
    <SimShell
      subject="chemistry"
      title="Classify matter from its particles"
      onReset={() => { choose(start); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H + 20}`} role="img" aria-label={`Particle view of ${sample.name}: ${fmtCounts(species)}. Elements present: ${elements.join(", ")}.${guess ? ` It is ${KIND_LABEL[sample.kind].toLowerCase()}.` : ""}`} className="block h-auto w-full select-none">
          <rect x={14} y={14} width={W - 28} height={H - 14} rx={14} fill="var(--surface)" stroke="var(--line)" strokeWidth={2} />
          <Morph before={scene} after={scene} t={0} clock={run.clock} />
          <text x={W / 2} y={H + 14} textAnchor="middle" fontSize="12" fill="var(--muted)">{sample.name}: {fmtCounts(species)}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Sample" value={id} options={SAMPLES.map((s) => ({ value: s.id, label: s.name }))} onChange={choose} />
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Your call: what is it?</legend>
            <div className="grid grid-cols-2 gap-1">
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <button key={k} type="button" aria-pressed={guess === k} onClick={() => setGuess(k)}
                  className={cx("min-h-9 rounded-md border px-2 py-1 text-sm font-semibold", guess === k ? (k === sample.kind ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-line bg-surface hover:bg-sunken")}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
            {guess && <p className="mt-2 text-sm" aria-live="polite"><strong>{guess === sample.kind ? "Correct." : `Not quite: it is ${KIND_LABEL[sample.kind].toLowerCase()}.`}</strong> {sample.why}</p>}
          </fieldset>
          {isMix && (
            <fieldset>
              <legend className="mb-1 text-sm font-semibold">Try a separation method</legend>
              <div className="flex flex-wrap gap-1 rounded-lg bg-sunken p-1">
                {METHODS.map((m) => (
                  <button key={m.value} type="button" aria-pressed={method === m.value} onClick={() => setMethod(m.value)} className={cx("flex-1 rounded-md px-2 py-1 text-sm font-semibold", method === m.value ? "bg-surface shadow-[var(--shadow-card)]" : "text-muted hover:text-ink")}>{m.label}</button>
                ))}
              </div>
              {sep && <p className="mt-2 text-sm" aria-live="polite">{sep}</p>}
            </fieldset>
          )}
          {!run.reduce && <Button variant="secondary" size="sm" onClick={() => run.setMotion(!run.motion)} aria-pressed={run.motion}>{run.motion ? <><Pause aria-hidden className="size-4" /> Freeze particles</> : <><Play aria-hidden className="size-4" /> Animate particles</>}</Button>}
        </>
      }
      readouts={[
        { label: "Kinds of particles", value: Object.keys(species).length },
        { label: "Elements present", value: elements.join(", ") },
        { label: "Classification", value: guess ? KIND_LABEL[sample.kind] : "Make your call", emphasis: true },
        { label: "Separable physically?", value: guess ? (isMix ? "Yes" : sample.kind === "compound" ? "Only by reaction" : "No") : "?" },
      ]}
      assumptions={[
        "Each circle is one atom (or ion, marked + or −); lines are chemical bonds. Sizes and spacing are not to scale.",
        "Element: one kind of atom. Compound: one kind of particle containing two or more elements in a fixed ratio. Mixture: two or more substances physically together, in any proportion.",
        "A real sample has around 10²³ particles; the box shows a tiny magnified region.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Physical vs chemical change
// ---------------------------------------------------------------------------

export interface Process { id: string; name: string; before: Placed[]; after: Placed[]; beforeLabel: string; afterLabel: string; evidence: string; flame?: boolean }

const lower: Box = { x0: 50, y0: 120, x1: W - 50, y1: 222 };
export const PROCESSES: Process[] = [
  { id: "melt", name: "Melting ice", before: lattice(rep("H2O", 12), 110, 60, 4, 86, 52, 1), after: scatter(rep("H2O", 12), lower, 21, 2.5, 30), beforeLabel: "H₂O(s)", afterLabel: "H₂O(l)", evidence: "Shape and state change, but every particle is still H₂O." },
  { id: "boil", name: "Boiling water", before: scatter(rep("H2O", 12), lower, 22, 2.5, 30), after: scatter(rep("H2O", 12), BOX, 23, 6, 60), beforeLabel: "H₂O(l)", afterLabel: "H₂O(g)", evidence: "Bubbles form, but they are water vapor: the molecules are unchanged, just far apart." },
  { id: "dissolve", name: "Dissolving salt", before: [...lattice(["Na+", "Cl-", "Na+", "Cl-", "Na+", "Cl-"], 200, 170, 3, 32, 32, 0.6), ...scatter(rep("H2O", 8), { x0: 40, y0: 35, x1: W - 40, y1: 130 }, 24, 3)], after: scatter([...rep("H2O", 8), ...rep("Na+", 3), ...rep("Cl-", 3)], BOX, 25, 3), beforeLabel: "NaCl(s) + H₂O(l)", afterLabel: "Na⁺(aq) + Cl⁻(aq)", evidence: "The solid disappears, yet the ions are the same and evaporating the water gets the salt back." },
  { id: "burn", name: "Burning methane", before: scatter([...rep("CH4", 3), ...rep("O2", 6)], BOX, 26, 4, 44), after: scatter([...rep("CO2", 3), ...rep("H2O", 6)], BOX, 27, 4, 44), beforeLabel: "CH₄ + O₂", afterLabel: "CO₂ + H₂O", evidence: "Heat and light are given off and new substances form: CH₄ + 2 O₂ → CO₂ + 2 H₂O.", flame: true },
  { id: "electrolysis", name: "Splitting water (electrolysis)", before: scatter(rep("H2O", 6), lower, 28, 2.5, 34), after: scatter([...rep("H2", 6), ...rep("O2", 3)], BOX, 29, 6, 40), beforeLabel: "H₂O(l)", afterLabel: "H₂(g) + O₂(g)", evidence: "Gas bubbles at both electrodes: hydrogen and oxygen, new substances: 2 H₂O → 2 H₂ + O₂." },
];

/** Physical when the same kinds of particle are present before and after. */
export const isPhysical = (p: Process) => sameCounts(speciesCounts(p.before), speciesCounts(p.after));

export function PhysicalChemicalChange({ params }: SimProps) {
  const start = PROCESSES.find((p) => p.id === params?.process)?.id ?? "melt";
  const [id, setId] = useState(start);
  const run = useRun(num(params, "progress", 0, 0, 1));
  const p = PROCESSES.find((x) => x.id === id)!;
  const phys = isPhysical(p);
  const mB = massOf(p.before), mA = massOf(p.after);
  const done = run.t >= 1;
  const glow = p.flame ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (run.t - 0.15) / 0.7)))) : 0;
  const shown = run.t < 0.5 ? p.before : p.after;
  return (
    <SimShell
      subject="chemistry"
      title="Physical or chemical change?"
      onReset={() => { setId(start); run.reset(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H + 20}`} role="img" aria-label={`${p.name}, ${Math.round(run.t * 100)}% complete. Before: ${fmtCounts(speciesCounts(p.before))}. After: ${fmtCounts(speciesCounts(p.after))}. ${done ? (phys ? "Same particles: a physical change." : "New particles: a chemical change.") : ""}`} className="block h-auto w-full select-none">
          <defs>
            <radialGradient id="c1-flame"><stop offset="0" stopColor="var(--chem)" stopOpacity={0.55} /><stop offset="1" stopColor="var(--chem)" stopOpacity={0} /></radialGradient>
          </defs>
          <rect x={14} y={14} width={W - 28} height={H - 14} rx={14} fill="var(--surface)" stroke="var(--line)" strokeWidth={2} />
          {glow > 0 && <ellipse cx={W / 2} cy={H / 2} rx={210} ry={110} fill="url(#c1-flame)" opacity={glow} />}
          <Morph before={p.before} after={p.after} t={run.t} clock={run.clock} />
          <text x={W / 2} y={H + 14} textAnchor="middle" fontSize="12" fill="var(--muted)">{run.t < 0.5 ? "Before" : "After"}: {fmtCounts(speciesCounts(shown))}</text>
        </svg>
      }
      controls={
        <>
          <Select label="Change" value={id} options={PROCESSES.map((x) => ({ value: x.id, label: x.name }))} onChange={(v) => { setId(v); run.reset(); }} />
          <RunControls run={run} label="Progress of the change" />
          <p className="text-sm text-muted">{p.evidence}</p>
        </>
      }
      readouts={[
        { label: "Before", value: p.beforeLabel },
        { label: "After", value: p.afterLabel },
        { label: "New substances?", value: done ? (phys ? "No" : "Yes") : "Run it" },
        { label: "Kind of change", value: done ? (phys ? "Physical" : "Chemical") : "Run it to see", emphasis: true },
        { label: "Atoms before → after", value: <span className="text-sm">{atomList(countAtoms(p.before))} → {sameCounts(countAtoms(p.before), countAtoms(p.after)) ? "same" : atomList(countAtoms(p.after))}</span> },
        { label: "Mass before → after", value: `${fmt(mB, 2)} → ${fmt(mA, 2)} u` },
      ]}
      assumptions={[
        "Atoms are never created or destroyed: the sim matches each atom after the change to one before it, so mass is conserved exactly.",
        "Physical change: the same kinds of particle before and after (only their arrangement or spacing changes). Chemical change: bonds break and new kinds of particle form.",
        "Positions and the path between them are illustrative; real reactions happen through many collisions, and ions in water are surrounded by many more water molecules than shown.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Reaction types
// ---------------------------------------------------------------------------

type RType = "synthesis" | "decomposition" | "single" | "double" | "combustion";

/** Activity series used in the lesson, most active first. "H" stands for hydrogen in acids. */
export const ACTIVITY = ["K", "Na", "Ca", "Mg", "Al", "Zn", "Fe", "Pb", "H", "Cu", "Ag", "Au"];
export const replaces = (metal: string, ionEl: string) => ACTIVITY.indexOf(metal) < ACTIVITY.indexOf(ionEl);

interface Metal { el: string; charge: number; name: string }
const METALS: Metal[] = [
  { el: "Mg", charge: 2, name: "magnesium" },
  { el: "Al", charge: 3, name: "aluminum" },
  { el: "Zn", charge: 2, name: "zinc" },
  { el: "Fe", charge: 2, name: "iron" },
  { el: "Cu", charge: 2, name: "copper" },
  { el: "Ag", charge: 1, name: "silver" },
];
interface Soln { id: string; el: string; cat: string; an: string; label: string }
const SOLNS: Soln[] = [
  { id: "CuSO4", el: "Cu", cat: "Cu2", an: "SO4", label: "Copper(II) sulfate, CuSO₄" },
  { id: "AgNO3", el: "Ag", cat: "Ag", an: "NO3", label: "Silver nitrate, AgNO₃" },
  { id: "ZnSO4", el: "Zn", cat: "Zn", an: "SO4", label: "Zinc sulfate, ZnSO₄" },
  { id: "FeSO4", el: "Fe", cat: "Fe2", an: "SO4", label: "Iron(II) sulfate, FeSO₄" },
  { id: "MgSO4", el: "Mg", cat: "Mg", an: "SO4", label: "Magnesium sulfate, MgSO₄" },
  { id: "HCl", el: "H", cat: "H", an: "Cl", label: "Hydrochloric acid, HCl" },
];
const H_ION: Ion = { id: "H", sym: "H", charge: 1, name: "hydrogen" };
const catOf = (id: string) => (id === "H" ? H_ION : findIon(CATIONS, id));
const metalCation = (m: Metal): Ion => CATIONS.find((c) => c.sym === m.el && c.charge === m.charge) ?? { id: m.el, sym: m.el, charge: m.charge, name: m.name };
const saltFormula = (cat: Ion, an: Ion) => { const r = ionRatio(cat, an); return { f: ionPart(cat, r.nCat) + ionPart(an, r.nAn), nCat: r.nCat, nAn: r.nAn }; };
const coef = (n: number, s: string) => `${n === 1 ? "" : `${n} `}${s}`;

/** Balanced single replacement: metal + salt solution → new salt + element. Returns null if no reaction. */
export function singleReplacement(metal: Metal, soln: Soln) {
  if (metal.el === soln.el || !replaces(metal.el, soln.el)) return null;
  const an = findIon(ANIONS, soln.an);
  const oldCat = catOf(soln.cat), newCat = metalCation(metal);
  const a = metal.charge, b = oldCat.charge, g = gcd(a, b);
  const nM = b / g, nIon = a / g; // b M + a N^b+ → b M^a+ + a N
  const oldSalt = saltFormula(oldCat, an), newSalt = saltFormula(newCat, an);
  const perElem = soln.el === "H" ? 2 : 1;
  const raw = [nM, nIon / oldSalt.nCat, nM / newSalt.nCat, nIon / perElem];
  let k = 1;
  while (k < 12 && !raw.every((x) => Math.abs(x * k - Math.round(x * k)) < 1e-9)) k++;
  const c = raw.map((x) => Math.round(x * k));
  const product = soln.el === "H" ? "H₂" : soln.el;
  return { coeffs: c, nM: nM * k, nIon: nIon * k, equation: `${coef(c[0], metal.el)}(s) + ${coef(c[1], oldSalt.f)}(aq) → ${coef(c[2], newSalt.f)}(aq) + ${coef(c[3], product)}${soln.el === "H" ? "(g)" : "(s)"}`, newCat, oldCat };
}

// Double replacement
interface Comp { id: string; cat: string; an: string }
const COMPOUNDS: Comp[] = [
  { id: "AgNO3", cat: "Ag", an: "NO3" }, { id: "NaCl", cat: "Na", an: "Cl" }, { id: "BaCl2", cat: "Ba", an: "Cl" }, { id: "Na2SO4", cat: "Na", an: "SO4" },
  { id: "Pb(NO3)2", cat: "Pb2", an: "NO3" }, { id: "KI", cat: "K", an: "I" }, { id: "NaOH", cat: "Na", an: "OH" }, { id: "CuSO4", cat: "Cu2", an: "SO4" },
  { id: "CaCl2", cat: "Ca", an: "Cl" }, { id: "Na2CO3", cat: "Na", an: "CO3" }, { id: "KNO3", cat: "K", an: "NO3" },
];

/** Solubility rules from the lesson (simplified for school use). */
export function soluble(catId: string, anId: string): boolean {
  if (["Li", "Na", "K", "NH4"].includes(catId)) return true;
  if (["NO3", "C2H3O2"].includes(anId)) return true;
  if (["Cl", "Br", "I"].includes(anId)) return !["Ag", "Pb2", "Cu1"].includes(catId);
  if (anId === "SO4") return !["Ba", "Pb2", "Ca"].includes(catId);
  if (anId === "OH") return catId === "Ba";
  return false; // CO3, PO4, S, O: insoluble except group 1 / ammonium
}

/** Balance AB + CD → AD + CB by searching small whole-number coefficients. */
export function doubleReplacement(x: Comp, y: Comp) {
  const A = findIon(CATIONS, x.cat), B = findIon(ANIONS, x.an), C = findIon(CATIONS, y.cat), D = findIon(ANIONS, y.an);
  if (x.cat === y.cat || x.an === y.an) return { reaction: false as const, reason: "Both solutions share an ion, so swapping partners makes nothing new." };
  const r1 = ionRatio(A, B), r2 = ionRatio(C, D), p1 = ionRatio(A, D), p2 = ionRatio(C, B);
  let best: number[] | null = null;
  for (let a = 1; a <= 6 && !best; a++) for (let b = 1; b <= 6 && !best; b++) for (let c = 1; c <= 6 && !best; c++) for (let d = 1; d <= 6 && !best; d++) {
    if (a * r1.nCat === c * p1.nCat && b * r2.nCat === d * p2.nCat && a * r1.nAn === d * p2.nAn && b * r2.nAn === c * p1.nAn) best = [a, b, c, d];
  }
  const c = best!;
  const f = (cat: Ion, an: Ion) => ionPart(cat, ionRatio(cat, an).nCat) + ionPart(an, ionRatio(cat, an).nAn);
  const s1 = soluble(A.id, D.id), s2 = soluble(C.id, B.id);
  const st = (s: boolean) => (s ? "(aq)" : "(s)");
  const equation = `${coef(c[0], f(A, B))}(aq) + ${coef(c[1], f(C, D))}(aq) → ${coef(c[2], f(A, D))}${st(s1)} + ${coef(c[3], f(C, B))}${st(s2)}`;
  const ppt = [!s1 ? f(A, D) : null, !s2 ? f(C, B) : null].filter(Boolean) as string[];
  return { reaction: ppt.length > 0, coeffs: c, equation, precipitate: ppt, ions: { A, B, C, D }, ratios: { r1, r2, p1, p2 }, solubleAD: s1, solubleCB: s2, reason: ppt.length ? `${ppt.join(" and ")} is insoluble and precipitates.` : "Both possible products are soluble: the ions just stay mixed in solution (no reaction)." };
}

const nameOf = (id: string) => COMPOUNDS.find((c) => c.id === id)!;
const pretty = (id: string) => id.replace(/[0-9]/g, (d) => sub(Number(d)) || "₁");

export function ReactionTypes({ params }: SimProps) {
  const t0 = (["synthesis", "decomposition", "single", "double", "combustion"].includes(String(params?.type)) ? params?.type : "synthesis") as RType;
  const m0 = METALS.find((m) => m.el === params?.metal)?.el ?? "Zn";
  const s0 = SOLNS.find((s) => s.id === params?.solution)?.id ?? "CuSO4";
  const a0 = COMPOUNDS.find((c) => c.id === params?.solA)?.id ?? "AgNO3";
  const b0 = COMPOUNDS.find((c) => c.id === params?.solB)?.id ?? "NaCl";
  const [type, setType] = useState<RType>(t0);
  const [metal, setMetal] = useState(m0);
  const [soln, setSoln] = useState(s0);
  const [solA, setSolA] = useState(a0);
  const [solB, setSolB] = useState(b0);
  const run = useRun(num(params, "progress", 0, 0, 1), 3.5);

  const view = useMemo(() => {
    const top: Box = { x0: 40, y0: 35, x1: W - 40, y1: 150 };
    if (type === "synthesis") return { before: scatter([...rep("H2", 4), ...rep("O2", 2)], BOX, 31, 4, 50), after: scatter(rep("H2O", 4), BOX, 32, 3, 50), eq: "2 H₂(g) + O₂(g) → 2 H₂O(l)", pattern: "A + B → AB", letters: "A = H₂, B = O₂", note: "Two substances combine into one product.", ok: true };
    if (type === "decomposition") return { before: scatter(rep("H2O2", 4), BOX, 33, 3, 60), after: scatter([...rep("H2O", 4), ...rep("O2", 2)], BOX, 34, 4, 50), eq: "2 H₂O₂(aq) → 2 H₂O(l) + O₂(g)", pattern: "AB → A + B", letters: "AB = H₂O₂", note: "One substance breaks into simpler ones; oxygen bubbles off.", ok: true };
    if (type === "combustion") return { before: scatter([...rep("CH4", 2), ...rep("O2", 4)], BOX, 35, 4, 50), after: scatter([...rep("CO2", 2), ...rep("H2O", 4)], BOX, 36, 4, 50), eq: "CH₄(g) + 2 O₂(g) → CO₂(g) + 2 H₂O(g)", pattern: "fuel + O₂ → CO₂ + H₂O", letters: "fuel = methane, CH₄", note: "A hydrocarbon burns in oxygen, releasing heat and light.", ok: true };
    if (type === "single") {
      const m = METALS.find((x) => x.el === metal)!, s = SOLNS.find((x) => x.id === soln)!;
      const r = singleReplacement(m, s);
      const stripCols = 2;
      const ionEl = s.el;
      const oldIon = catOf(s.cat);
      const ionSp = (ion: Ion) => { const tpl = ionTemplate(ion.id === "H" ? { ...ion, id: "Hp" } : ion); return Object.keys(TEMPLATES).find((k) => TEMPLATES[k] === tpl)!; };
      const an = findIon(ANIONS, s.an);
      const anLabel = `${an.sym}${chargeSup(an.charge)}`;
      if (!r) {
        const before = [...lattice(rep(m.el, 6), 44, 70, stripCols, 30, 30, 0.8), ...scatter(rep(ionSp(oldIon), 5), { x0: 140, y0: 40, x1: W - 40, y1: 215 }, 37, 3, 50)];
        return { before, after: before, eq: m.el === s.el ? "Same metal: nothing to swap." : `${m.el}(s) + ${pretty(s.id)}(aq) → no reaction`, pattern: "A + BC → AC + B", letters: `A = ${m.el}, B = ${ionEl === "H" ? "H" : ionEl}, C = ${anLabel}`, note: m.el === s.el ? "The metal is already the one in solution." : `${m.name[0].toUpperCase()}${m.name.slice(1)} is below ${ionEl === "H" ? "hydrogen" : ionEl} in the activity series, so it cannot replace it.`, ok: false };
      }
      const k = Math.max(1, Math.floor(10 / (r.nM + r.nIon)));
      const nM = r.nM * k, nI = r.nIon * k;
      const before = [...lattice(rep(m.el, nM), 44, 228 - Math.ceil(nM / stripCols) * 30, stripCols, 30, 30, 0.8), ...scatter(rep(ionSp(oldIon), nI), { x0: 150, y0: 40, x1: W - 40, y1: 215 }, 38, 3, 44)];
      const after = [
        ...scatter(rep(ionSp(r.newCat), nM), { x0: 150, y0: 40, x1: W - 40, y1: 215 }, 39, 3, 44),
        ...(ionEl === "H" ? scatter(rep("H2", nI / 2), { x0: 60, y0: 30, x1: 200, y1: 90 }, 40, 5, 36) : lattice(rep(ionEl, nI), 44, 228 - Math.ceil(nI / stripCols) * 30, stripCols, 30, 30, 0.8)),
      ];
      return { before, after, eq: r.equation, pattern: "A + BC → AC + B", letters: `A = ${m.el}, B = ${ionEl}, C = ${anLabel} (spectator ion, not drawn)`, note: `${m.name[0].toUpperCase()}${m.name.slice(1)} is more active than ${ionEl === "H" ? "hydrogen" : ionEl}: its atoms give electrons to the ${oldIon.sym}${chargeSup(oldIon.charge)} ions.`, ok: true };
    }
    // double replacement
    const x = nameOf(solA), y = nameOf(solB);
    const r = doubleReplacement(x, y);
    if (!("ions" in r) || !r.ions) {
      const A = findIon(CATIONS, x.cat), B = findIon(ANIONS, x.an), C = findIon(CATIONS, y.cat), D = findIon(ANIONS, y.an);
      const sp = (i: Ion) => { ionTemplate(i); return `ion:${i.id}`; };
      const before = [...scatter([sp(A), sp(B), sp(A), sp(B)], { x0: 40, y0: 40, x1: W / 2 - 20, y1: 215 }, 41, 3, 44), ...scatter([sp(C), sp(D), sp(C), sp(D)], { x0: W / 2 + 20, y0: 40, x1: W - 40, y1: 215 }, 42, 3, 44)];
      return { before, after: scatter(before.map((p) => p.sp), BOX, 43, 3, 44), eq: `${pretty(x.id)}(aq) + ${pretty(y.id)}(aq) → no reaction`, pattern: "AB + CD → AD + CB", letters: "", note: r.reason, ok: false };
    }
    const { A, B, C, D } = r.ions;
    const sp = (i: Ion) => { ionTemplate(i); return `ion:${i.id}`; };
    const [c1, c2] = r.coeffs!;
    const { r1, r2 } = r.ratios!;
    const perEq = c1 * (r1.nCat + r1.nAn) + c2 * (r2.nCat + r2.nAn);
    const k = Math.max(1, Math.floor(14 / perEq));
    const nA = c1 * r1.nCat * k, nB = c1 * r1.nAn * k, nC = c2 * r2.nCat * k, nD = c2 * r2.nAn * k;
    const before = [
      ...scatter([...rep(sp(A), nA), ...rep(sp(B), nB)], { x0: 40, y0: 40, x1: W / 2 - 22, y1: 215 }, 44, 3, 38),
      ...scatter([...rep(sp(C), nC), ...rep(sp(D), nD)], { x0: W / 2 + 22, y0: 40, x1: W - 40, y1: 215 }, 45, 3, 38),
    ];
    const pptAD = !r.solubleAD, pptCB = !r.solubleCB;
    const solid: string[] = [], free: string[] = [];
    if (pptAD) solid.push(...interleave(rep(sp(A), nA), rep(sp(D), nD))); else free.push(...rep(sp(A), nA), ...rep(sp(D), nD));
    if (pptCB) solid.push(...interleave(rep(sp(C), nC), rep(sp(B), nB))); else free.push(...rep(sp(C), nC), ...rep(sp(B), nB));
    const cols = Math.min(10, Math.max(3, Math.ceil(solid.length / 2)));
    const after = r.reaction
      ? [...scatter(free, { x0: 40, y0: 35, x1: W - 40, y1: 150 }, 46, 3, 38), ...lattice(solid, W / 2 - ((cols - 1) * 38) / 2, 232 - Math.ceil(solid.length / cols) * 36 + 4, cols, 38, 36, 0.6)]
      : scatter(before.map((p) => p.sp), BOX, 47, 3, 38);
    return { before, after, eq: r.equation, pattern: "AB + CD → AD + CB", letters: `A = ${A.sym}${chargeSup(A.charge)}, B = ${B.sym}${chargeSup(B.charge)}, C = ${C.sym}${chargeSup(C.charge)}, D = ${D.sym}${chargeSup(D.charge)}`, note: r.reason, ok: r.reaction, top };
  }, [type, metal, soln, solA, solB]);

  const typeName: Record<RType, string> = { synthesis: "Synthesis", decomposition: "Decomposition", single: "Single replacement", double: "Double replacement", combustion: "Combustion" };
  const glow = type === "combustion" ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (run.t - 0.15) / 0.7)))) : 0;
  const changeType = (v: RType) => { setType(v); run.reset(); };
  return (
    <SimShell
      subject="chemistry"
      title="Types of chemical reactions"
      onReset={() => { setType(t0); setMetal(m0); setSoln(s0); setSolA(a0); setSolB(b0); run.reset(); }}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H + 4}`} role="img" aria-label={`${typeName[type]}: ${view.eq}. ${view.note} Progress ${Math.round(run.t * 100)}%.`} className="block h-auto w-full select-none">
            <defs>
              <radialGradient id="c1-flame2"><stop offset="0" stopColor="var(--chem)" stopOpacity={0.55} /><stop offset="1" stopColor="var(--chem)" stopOpacity={0} /></radialGradient>
            </defs>
            <rect x={14} y={14} width={W - 28} height={H - 14} rx={14} fill="var(--surface)" stroke="var(--line)" strokeWidth={2} />
            {(type === "double") && run.t < 0.3 && <line x1={W / 2} y1={24} x2={W / 2} y2={H - 10} stroke="var(--line)" strokeDasharray="5 5" strokeWidth={2} />}
            {type === "single" && <rect x={24} y={30} width={70} height={210} rx={4} fill="var(--sunken)" opacity={0.6} />}
            {glow > 0 && <ellipse cx={W / 2} cy={H / 2} rx={210} ry={110} fill="url(#c1-flame2)" opacity={glow} />}
            <Morph key={`${type}${metal}${soln}${solA}${solB}`} before={view.before} after={view.after} t={run.t} clock={run.clock} />
          </svg>
          <p className="px-3 pb-3 text-center font-display text-base font-semibold sm:text-lg" aria-hidden>{view.eq}</p>
        </div>
      }
      controls={
        <>
          <Segmented label="Reaction type" value={type} options={(Object.keys(typeName) as RType[]).map((k) => ({ value: k, label: typeName[k] }))} onChange={changeType} />
          {type === "single" && (
            <div className="grid grid-cols-2 gap-2">
              <Select label="Metal" value={metal} options={METALS.map((m) => ({ value: m.el, label: `${m.name} (${m.el})` }))} onChange={(v) => { setMetal(v); run.reset(); }} />
              <Select label="Solution" value={soln} options={SOLNS.map((s) => ({ value: s.id, label: s.label }))} onChange={(v) => { setSoln(v); run.reset(); }} />
            </div>
          )}
          {type === "double" && (
            <div className="grid grid-cols-2 gap-2">
              <Select label="Solution 1" value={solA} options={COMPOUNDS.map((c) => ({ value: c.id, label: pretty(c.id) }))} onChange={(v) => { setSolA(v); run.reset(); }} />
              <Select label="Solution 2" value={solB} options={COMPOUNDS.map((c) => ({ value: c.id, label: pretty(c.id) }))} onChange={(v) => { setSolB(v); run.reset(); }} />
            </div>
          )}
          <RunControls run={run} label="Progress of the reaction" />
          <p className="text-sm text-muted">{view.note}</p>
        </>
      }
      readouts={[
        { label: "Pattern", value: view.pattern, emphasis: true },
        { label: "Reacts?", value: view.ok ? "Yes" : "No" },
        ...(view.letters ? [{ label: "Here", value: <span className="text-sm">{view.letters}</span> }] : []),
        { label: "Equation", value: <span className="text-sm">{view.eq}</span> },
      ]}
      assumptions={[
        "Equations are balanced; the particle picture shows a small whole-number multiple of them. Atoms and ions are conserved and matched one-to-one.",
        "Single replacement uses the activity series K > Na > Ca > Mg > Al > Zn > Fe > Pb > H > Cu > Ag > Au; iron is taken to form Fe²⁺.",
        "Double replacement uses simplified solubility rules: Group 1, ammonium, nitrate and acetate compounds dissolve; chlorides, bromides and iodides dissolve except with Ag⁺ and Pb²⁺; sulfates dissolve except with Ba²⁺, Pb²⁺ and Ca²⁺; hydroxides, carbonates, sulfides and phosphates do not dissolve except with Group 1, ammonium (and Ba²⁺ for hydroxide).",
        "Spectator ions in single replacement are not drawn. Ions in solution are really surrounded by water molecules, not shown.",
      ]}
    />
  );
}
