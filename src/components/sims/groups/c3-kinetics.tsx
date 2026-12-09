// Group c3: collision model, reaction energy profiles, mechanisms, and kinetic vs thermodynamic control.
import { useMemo, useRef, useState, type ReactElement } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { flag, opt, PlayPause, sci, Select, Toggle, W } from "./c3-common";

const R = 8.314;

// ---------------------------------------------------------------------------
// Collision model and elementary steps
// ---------------------------------------------------------------------------

/** Fraction of collisions with at least Ea of energy (kJ/mol) at T (K): e^(−Ea/RT). */
export const energyFraction = (EakJ: number, T: number) => Math.exp((-EakJ * 1000) / (R * T));

type Step = "uni" | "bi" | "di";
const STEP_INFO: Record<Step, { eq: string; law: string; molecularity: string }> = {
  uni: { eq: "A → products", law: "rate = k[A]", molecularity: "unimolecular" },
  bi: { eq: "A + B → products", law: "rate = k[A][B]", molecularity: "bimolecular" },
  di: { eq: "2A → products", law: "rate = k[A]²", molecularity: "bimolecular (two A)" },
};
/** Factor by which the rate of an elementary step changes when [A] is multiplied by f. */
export const rateFactorA = (step: Step, f: number) => (step === "di" ? f * f : f);

interface Ptc { x: number; y: number; vx: number; vy: number; kind: "A" | "B" | "P"; cool: number; flash: number }

export function CollisionModel({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const init = {
    step: opt<Step>(params, "step", ["uni", "bi", "di"], "bi"),
    nA: num(params, "nA", 12, 2, 20), nB: num(params, "nB", 12, 2, 20),
    T: num(params, "T", 300, 200, 600), Ea: num(params, "Ea", 8, 2, 30),
    orient: flag(params, "orientation", true),
  };
  const [step, setStep] = useState<Step>(init.step);
  const [nA, setNA] = useState(init.nA);
  const [nB, setNB] = useState(init.nB);
  const [T, setT] = useState(init.T);
  const [Ea, setEa] = useState(init.Ea);
  const [orient, setOrient] = useState(init.orient);
  const [running, setRunning] = useState(!reduce);
  const [gen, setGen] = useState(0);
  const BW = 260, BH = 200, rad = 7;
  const make = () => {
    const ps: Ptc[] = [];
    const add = (kind: "A" | "B", n: number) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; ps.push({ x: 10 + Math.random() * (BW - 20), y: 10 + Math.random() * (BH - 20), vx: Math.cos(a), vy: Math.sin(a), kind, cool: 0, flash: 0 }); } };
    add("A", nA);
    if (step === "bi") add("B", nB);
    return ps;
  };
  const ps = useRef<Ptc[]>([]);
  const stats = useRef({ hits: 0, good: 0, time: 0 });
  const key = `${step}|${nA}|${nB}|${gen}`;
  const keyRef = useRef("");
  if (keyRef.current !== key) { keyRef.current = key; ps.current = make(); stats.current = { hits: 0, good: 0, time: 0 }; }
  const f = energyFraction(Ea, T);
  const p = orient ? 0.3 : 1;
  const [, tick] = useState(0);
  useAnimation(running, (dt) => {
    const v = 70 * Math.sqrt(T / 300);
    const arr = ps.current;
    stats.current.time += dt;
    for (const q of arr) {
      q.x += q.vx * v * dt; q.y += q.vy * v * dt;
      if (q.x < rad || q.x > BW - rad) { q.vx *= -1; q.x = Math.min(BW - rad, Math.max(rad, q.x)); }
      if (q.y < rad || q.y > BH - rad) { q.vy *= -1; q.y = Math.min(BH - rad, Math.max(rad, q.y)); }
      q.cool = Math.max(0, q.cool - dt); q.flash = Math.max(0, q.flash - dt);
      if (step === "uni" && q.kind === "A" && Math.random() < 3 * f * dt) { q.kind = "P"; q.flash = 0.6; stats.current.good++; }
    }
    if (step !== "uni") {
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i], b = arr[j];
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > 4 * rad * rad || a.cool > 0 || b.cool > 0) continue;
        const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d;
        const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
        a.vx += (vb - va) * nx; a.vy += (vb - va) * ny; b.vx += (va - vb) * nx; b.vy += (va - vb) * ny;
        a.cool = b.cool = 0.15;
        const reactive = step === "bi" ? (a.kind === "A" && b.kind === "B") || (a.kind === "B" && b.kind === "A") : a.kind === "A" && b.kind === "A";
        if (!reactive) continue;
        stats.current.hits++;
        if (Math.random() < f * p) { a.kind = "P"; b.kind = "P"; a.flash = b.flash = 0.6; stats.current.good++; }
        else { a.flash = b.flash = 0.12; }
      }
    }
    tick((k) => k + 1);
  });
  const left = ps.current.filter((q) => q.kind === "A").length;
  const H = 260;
  // 2-D Boltzmann energy distribution: fraction above Ea is exactly e^(−Ea/RT)
  const ex = scale(0, 30, 300, W - 12), ey = scale(0, 1 / (R * 0.2), 200, 40);
  const dist = (TT: number) => Array.from({ length: 61 }, (_, i) => { const E = i * 0.5; return [E, Math.exp((-E * 1000) / (R * TT)) / (R * TT / 1000)] as const; });
  const curve = (TT: number) => dist(TT).map(([E, y], i) => `${i ? "L" : "M"}${ex(E).toFixed(1)},${ey(Math.min(y, 1 / (R * 0.2))).toFixed(1)}`).join("");
  const tail = dist(T).filter(([E]) => E >= Ea);
  const tailPath = tail.length ? `M${ex(Ea)},${ey(0)} ` + tail.map(([E, y]) => `L${ex(E).toFixed(1)},${ey(y).toFixed(1)}`).join(" ") + ` L${ex(30)},${ey(0)} Z` : "";
  const color = (k: Ptc["kind"]) => (k === "A" ? "var(--chem)" : k === "B" ? "var(--physics)" : "var(--success)");
  return (
    <SimShell
      subject="chemistry"
      title="Collision model and elementary steps"
      onReset={() => { setStep(init.step); setNA(init.nA); setNB(init.nB); setT(init.T); setEa(init.Ea); setOrient(init.orient); setGen((g) => g + 1); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${STEP_INFO[step].eq}, ${STEP_INFO[step].law}. At ${T} K with Ea ${Ea} kJ/mol, fraction with enough energy ${sci(f, 3)}. ${stats.current.hits} collisions, ${stats.current.good} successful so far.`} className="block h-auto w-full select-none">
          <rect x={14} y={30} width={BW} height={BH} rx={6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={2} />
          {ps.current.map((q, i) => (
            <g key={i}>
              {q.flash > 0 && <circle cx={14 + q.x} cy={30 + q.y} r={rad + 6} fill="none" stroke={q.kind === "P" ? "var(--success)" : "var(--muted)"} strokeWidth={2} />}
              <circle cx={14 + q.x} cy={30 + q.y} r={rad} fill={color(q.kind)} />
              {q.kind !== "P" && <circle cx={14 + q.x + q.vx * 4} cy={30 + q.y + q.vy * 4} r={2.2} fill="#fff" />}
            </g>
          ))}
          <text x={14} y={20} fontSize="12" fill="var(--muted)">{STEP_INFO[step].eq} · white dot: reactive side</text>
          <g fontSize="11" fill="var(--muted)">
            <circle cx={20} cy={H - 14} r={5} fill="var(--chem)" /><text x={28} y={H - 10}>A</text>
            {step === "bi" && <><circle cx={50} cy={H - 14} r={5} fill="var(--physics)" /><text x={58} y={H - 10}>B</text></>}
            <circle cx={82} cy={H - 14} r={5} fill="var(--success)" /><text x={90} y={H - 10}>product</text>
          </g>
          {/* distribution */}
          <text x={(ex(0) + ex(30)) / 2} y={22} textAnchor="middle" fontSize="12" fill="var(--muted)">collision energies at {T} K</text>
          {tailPath && <path d={tailPath} fill="var(--chem)" opacity={0.35} />}
          <path d={curve(300)} fill="none" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1.5} />
          <path d={curve(T)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <line x1={ex(0)} x2={ex(30)} y1={ey(0)} y2={ey(0)} stroke="var(--muted)" />
          <line x1={ex(Ea)} x2={ex(Ea)} y1={ey(0)} y2={50} stroke="var(--ink)" strokeWidth={2} />
          <text x={ex(Ea) + 4} y={60} fontSize="12" fill="var(--ink)">Eₐ</text>
          {[0, 10, 20, 30].map((e) => <text key={e} x={ex(e)} y={ey(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{e}</text>)}
          <text x={(ex(0) + ex(30)) / 2} y={ey(0) + 30} textAnchor="middle" fontSize="11" fill="var(--muted)">energy (kJ/mol) · dashed: 300 K</text>
          <text x={(ex(0) + ex(30)) / 2} y={ey(0) + 46} textAnchor="middle" fontSize="11" fill="var(--chem)">shaded area = e^(−Eₐ/RT)</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Elementary step" value={step} options={[{ value: "uni", label: "A →" }, { value: "bi", label: "A + B →" }, { value: "di", label: "2A →" }]} onChange={setStep} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="A particles" value={nA} min={2} max={20} step={1} onChange={setNA} />
            <Slider label="B particles" value={nB} min={2} max={20} step={1} disabled={step !== "bi"} onChange={setNB} />
            <Slider label="Temperature" value={T} min={200} max={600} step={10} unit="K" onChange={setT} />
            <Slider label="Activation energy" value={Ea} min={2} max={30} step={1} unit="kJ/mol" onChange={setEa} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Orientation matters" checked={orient} onChange={setOrient} />
            <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
          </div>
        </>
      }
      readouts={[
        { label: "Rate law", value: STEP_INFO[step].law, emphasis: true },
        { label: "Molecularity", value: STEP_INFO[step].molecularity },
        { label: "Fraction with E ≥ Eₐ", value: sci(f, 3) },
        { label: "Double [A]: rate ×", value: fmt(rateFactorA(step, 2), 0) },
        { label: step === "uni" ? "Elapsed" : "Collisions (A with partner)", value: step === "uni" ? `${fmt(stats.current.time, 1)} s` : String(stats.current.hits) },
        { label: "Successful / A left", value: `${stats.current.good} / ${left}` },
      ]}
      assumptions={[
        "Only elementary steps have rate laws read from their coefficients. Real overall reactions need experiments.",
        "A collision reacts with probability e^(−Eₐ/RT) × p, where p = 0.3 when orientation matters (a steric factor) and 1 otherwise. In two dimensions, the fraction of collisions with energy above Eₐ is exactly e^(−Eₐ/RT), the shaded area.",
        "Eₐ here is kept small (2–30 kJ/mol) so successes are visible; typical reactions have 40–200 kJ/mol, making the fraction tiny (e.g. 1.7 × 10⁻⁹ at 50 kJ/mol and 298 K).",
        "Particle speeds scale with √T; the unimolecular case uses a first-order chance 3·e^(−Eₐ/RT) per second for each A.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Reaction energy profile (1–3 steps, catalyst, bond energies)
// ---------------------------------------------------------------------------

export interface Profile { valleys: number[]; peaks: number[]; barriers: number[]; rds: number }
/**
 * Build a profile from valley energies (reactants = 0, intermediates, products = ΔH) and the forward barrier of
 * each step, measured from its own starting valley. Barriers are raised if needed so each peak sits at least
 * 5 kJ above both neighbouring valleys. The rate-determining step has the largest barrier.
 */
export function buildProfile(valleys: number[], barriers: number[]): Profile {
  const peaks: number[] = [], b: number[] = [];
  for (let i = 0; i < valleys.length - 1; i++) {
    const need = Math.max(valleys[i], valleys[i + 1]) + 5 - valleys[i];
    const ea = Math.max(barriers[i], need);
    b.push(ea); peaks.push(valleys[i] + ea);
  }
  let rds = 0;
  b.forEach((v, i) => { if (v > b[rds]) rds = i; });
  return { valleys, peaks, barriers: b, rds };
}
function profilePath(p: Profile, sx: (x: number) => number, sy: (y: number) => number) {
  const pts: [number, number][] = [[0, p.valleys[0]]];
  const n = p.peaks.length;
  for (let i = 0; i < n; i++) { pts.push([(2 * i + 1) / (2 * n), p.peaks[i]]); pts.push([(2 * i + 2) / (2 * n), p.valleys[i + 1]]); }
  const xs = (u: number) => 0.08 + u * 0.84;
  let d = `M${sx(0)},${sy(pts[0][1])} L${sx(xs(0))},${sy(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [u0, e0] = pts[i - 1], [u1, e1] = pts[i];
    for (let k = 1; k <= 16; k++) { const t = k / 16, u = u0 + (u1 - u0) * t, e = e0 + ((e1 - e0) * (1 - Math.cos(Math.PI * t))) / 2; d += ` L${sx(xs(u)).toFixed(1)},${sy(e).toFixed(1)}`; }
  }
  return d + ` L${sx(1)},${sy(pts[pts.length - 1][1])}`;
}

export function ReactionProfile({ params }: SimProps) {
  const init = {
    steps: Math.round(num(params, "steps", 1, 1, 3)),
    dH: num(params, "dH", -60, -200, 200),
    Ea1: num(params, "Ea1", 80, 5, 250), Ea2: num(params, "Ea2", 60, 5, 250), Ea3: num(params, "Ea3", 40, 5, 250),
    I1: num(params, "I1", 30, -150, 200), I2: num(params, "I2", 10, -150, 200),
    catalyst: flag(params, "catalyst", false), bonds: flag(params, "bonds", false), broken: num(params, "broken", 400, 50, 1500),
  };
  const [steps, setSteps] = useState(init.steps);
  const [dH, setDH] = useState(init.dH);
  const [Ea, setEa] = useState([init.Ea1, init.Ea2, init.Ea3]);
  const [I, setI] = useState([init.I1, init.I2]);
  const [cat, setCat] = useState(init.catalyst);
  const [bonds, setBonds] = useState(init.bonds);
  const [broken, setBroken] = useState(init.broken);
  const valleys = [0, ...I.slice(0, steps - 1), dH];
  const prof = buildProfile(valleys, Ea.slice(0, steps));
  const catProf = buildProfile(valleys, Ea.slice(0, steps).map((e) => e * 0.5));
  const top = Math.max(...prof.peaks);
  const brokenE = Math.max(broken, top + 20);
  const formed = brokenE - dH;
  const yMax = (bonds ? brokenE : top) + 30, yMin = Math.min(0, ...valleys) - 40;
  const H = 280;
  const sx = scale(0, 1, 56, W - 16), sy = scale(yMin, yMax, H - 30, 18);
  const xOf = (u: number) => sx(0.08 + u * 0.84);
  const n = steps;
  const setEaAt = (i: number, v: number) => setEa((a) => a.map((x, j) => (j === i ? v : x)));
  const setIAt = (i: number, v: number) => setI((a) => a.map((x, j) => (j === i ? v : x)));
  const exo = dH < 0;
  const reverseEa = prof.peaks[n - 1] - dH;
  return (
    <SimShell
      subject="chemistry"
      title="Reaction energy profile"
      onReset={() => { setSteps(init.steps); setDH(init.dH); setEa([init.Ea1, init.Ea2, init.Ea3]); setI([init.I1, init.I2]); setCat(init.catalyst); setBonds(init.bonds); setBroken(init.broken); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${n}-step profile: ΔH = ${fmt(dH, 0)} kJ/mol (${exo ? "exothermic" : dH > 0 ? "endothermic" : "thermoneutral"}); barriers ${prof.barriers.map((b) => fmt(b, 0)).join(", ")} kJ/mol; rate-determining step ${prof.rds + 1}.${cat ? " Catalyst halves each barrier without changing ΔH." : ""}`} className="block h-auto w-full select-none">
          <defs><marker id="c3pa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
          <line x1={sx(0)} y1={sy(yMin)} x2={sx(0)} y2={sy(yMax)} stroke="var(--muted)" />
          <line x1={sx(0)} y1={sy(yMin)} x2={sx(1)} y2={sy(yMin)} stroke="var(--muted)" />
          <text x={16} y={sy((yMin + yMax) / 2)} fontSize="11" fill="var(--muted)" transform={`rotate(-90 16 ${sy((yMin + yMax) / 2)})`} textAnchor="middle">energy (kJ/mol)</text>
          <text x={sx(1)} y={H - 10} textAnchor="end" fontSize="11" fill="var(--muted)">reaction progress →</text>
          <line x1={sx(0)} x2={sx(1)} y1={sy(0)} y2={sy(0)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={sx(0) - 4} y={sy(0) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">0</text>
          {bonds && <>
            <line x1={sx(0)} x2={sx(1)} y1={sy(brokenE)} y2={sy(brokenE)} stroke="var(--math)" strokeDasharray="6 4" />
            <text x={sx(0.5)} y={sy(brokenE) - 6} textAnchor="middle" fontSize="11" fill="var(--math)">separated atoms (all bonds broken)</text>
            <line x1={sx(0.03)} x2={sx(0.03)} y1={sy(0)} y2={sy(brokenE)} stroke="var(--danger)" strokeWidth={2.5} markerEnd="url(#c3pa)" />
            <text x={sx(0.03) + 6} y={sy(brokenE * 0.55)} fontSize="11" fill="var(--danger)">break: +{fmt(brokenE, 0)}</text>
            <line x1={sx(0.97)} x2={sx(0.97)} y1={sy(brokenE)} y2={sy(dH)} stroke="var(--success)" strokeWidth={2.5} markerEnd="url(#c3pa)" />
            <text x={sx(0.97) - 6} y={sy((brokenE + dH) * 0.45)} textAnchor="end" fontSize="11" fill="var(--success)">form: −{fmt(formed, 0)}</text>
          </>}
          {cat && <path d={profilePath(catProf, sx, sy)} fill="none" stroke="var(--physics)" strokeWidth={2} strokeDasharray="6 4" />}
          <path d={profilePath(prof, sx, sy)} fill="none" stroke="var(--chem)" strokeWidth={3} />
          {prof.peaks.map((pk, i) => {
            const xv = xOf(i / n), xp = xOf((2 * i + 1) / (2 * n));
            const rds = i === prof.rds && n > 1;
            return (
              <g key={i}>
                <line x1={xp} x2={xp} y1={sy(prof.valleys[i])} y2={sy(pk)} stroke={rds ? "var(--danger)" : "var(--ink)"} strokeWidth={1.5} markerEnd="url(#c3pa)" />
                <line x1={xv} x2={xp} y1={sy(prof.valleys[i])} y2={sy(prof.valleys[i])} stroke="var(--line)" strokeDasharray="2 3" />
                <text x={xp + 4} y={sy((prof.valleys[i] + pk) / 2)} fontSize="11" fill={rds ? "var(--danger)" : "var(--ink)"}>Eₐ{n > 1 ? `${i + 1}` : ""} {fmt(prof.barriers[i], 0)}</text>
                <text x={xp} y={sy(pk) - 6} textAnchor="middle" fontSize="10" fill="var(--muted)">TS{n > 1 ? i + 1 : ""}</text>
                {rds && <text x={xp} y={sy(pk) - 18} textAnchor="middle" fontSize="11" fontWeight={700} fill="var(--danger)">rate-determining</text>}
              </g>
            );
          })}
          {valleys.slice(1, -1).map((v, i) => <text key={i} x={xOf((i + 1) / n)} y={sy(v) + 16} textAnchor="middle" fontSize="10" fill="var(--math)">intermediate</text>)}
          <text x={xOf(0)} y={sy(0) + 16} textAnchor="middle" fontSize="11" fill="var(--ink)">reactants</text>
          <text x={xOf(1)} y={sy(dH) + 16} textAnchor="middle" fontSize="11" fill="var(--ink)">products</text>
          {!bonds && <>
            <line x1={xOf(1) + 30} x2={xOf(1) + 30} y1={sy(0)} y2={sy(dH)} stroke={exo ? "var(--success)" : "var(--danger)"} strokeWidth={2} markerEnd="url(#c3pa)" />
            <line x1={xOf(1) - 10} x2={xOf(1) + 36} y1={sy(0)} y2={sy(0)} stroke="var(--line)" strokeDasharray="2 3" />
            <text x={xOf(1) + 24} y={sy(dH / 2) + 4} textAnchor="end" fontSize="11" fill={exo ? "var(--success)" : "var(--danger)"}>ΔH {dH > 0 ? "+" : ""}{fmt(dH, 0)}</text>
          </>}
          {cat && <text x={sx(0.5)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--physics)">dashed: with catalyst</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Elementary steps" value={String(steps)} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }]} onChange={(v) => setSteps(Number(v))} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="ΔH (overall)" value={dH} min={-200} max={200} step={5} unit="kJ/mol" onChange={setDH} />
            {Array.from({ length: n }, (_, i) => <Slider key={`e${i}`} label={n > 1 ? `Eₐ, step ${i + 1}` : "Eₐ (forward)"} value={Ea[i]} min={5} max={250} step={5} unit="kJ/mol" onChange={(v) => setEaAt(i, v)} />)}
            {Array.from({ length: n - 1 }, (_, i) => <Slider key={`i${i}`} label={`Intermediate ${i + 1} energy`} value={I[i]} min={-150} max={200} step={5} unit="kJ/mol" onChange={(v) => setIAt(i, v)} />)}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Toggle label="Add a catalyst" checked={cat} onChange={setCat} />
            <Toggle label="Show bonds broken and formed" checked={bonds} onChange={setBonds} />
          </div>
          {bonds && <Slider label="Energy to break reactant bonds" value={brokenE} min={50} max={1500} step={10} unit="kJ/mol" onChange={setBroken} />}
        </>
      }
      readouts={[
        { label: "ΔH = products − reactants", value: `${dH > 0 ? "+" : ""}${fmt(dH, 0)} kJ/mol (${exo ? "exothermic" : dH > 0 ? "endothermic" : "neither"})`, emphasis: true },
        n === 1
          ? { label: "Eₐ forward / reverse", value: `${fmt(prof.barriers[0], 0)} / ${fmt(reverseEa, 0)} kJ/mol` }
          : { label: "Rate-determining step", value: `step ${prof.rds + 1} (Eₐ ${fmt(prof.barriers[prof.rds], 0)} kJ/mol)` },
        { label: "Steps / intermediates", value: `${n} / ${n - 1}` },
        bonds ? { label: "Broken − formed", value: `${fmt(brokenE, 0)} − ${fmt(formed, 0)} = ${fmt(dH, 0)} kJ/mol` } : { label: cat ? "Catalyzed largest Eₐ" : "Highest point", value: cat ? `${fmt(Math.max(...catProf.barriers), 0)} kJ/mol` : `${fmt(top, 0)} kJ/mol` },
      ]}
      assumptions={[
        "Each peak is a transition state (one per elementary step); each valley between peaks is an intermediate.",
        "Barriers are measured from each step's own starting valley; the step with the largest barrier is taken as rate-determining, as in AP problems. A barrier is raised if needed so every peak sits above both neighbouring valleys.",
        "The catalyst here halves every barrier; real catalysts often change the mechanism. Either way ΔH is unchanged.",
        "Bond view: ΔH = energy to break reactant bonds − energy released forming product bonds. The curve shape between points is schematic.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Reaction mechanisms
// ---------------------------------------------------------------------------

type Side = Record<string, number>;
interface MStep { r: Side; p: Side }
interface Mech { name: string; overall: string; observed: Side; steps: MStep[] }
export const MECHS: Record<string, Mech> = {
  no2co: { name: "NO₂ + CO → NO + CO₂", overall: "NO₂ + CO → NO + CO₂", observed: { "NO₂": 2 }, steps: [{ r: { "NO₂": 2 }, p: { "NO₃": 1, NO: 1 } }, { r: { "NO₃": 1, CO: 1 }, p: { "NO₂": 1, "CO₂": 1 } }] },
  no_o2: { name: "2NO + O₂ → 2NO₂", overall: "2NO + O₂ → 2NO₂", observed: { NO: 2, "O₂": 1 }, steps: [{ r: { NO: 2 }, p: { "N₂O₂": 1 } }, { r: { "N₂O₂": 1, "O₂": 1 }, p: { "NO₂": 2 } }] },
  no2f2: { name: "2NO₂ + F₂ → 2NO₂F", overall: "2NO₂ + F₂ → 2NO₂F", observed: { "NO₂": 1, "F₂": 1 }, steps: [{ r: { "NO₂": 1, "F₂": 1 }, p: { "NO₂F": 1, F: 1 } }, { r: { F: 1, "NO₂": 1 }, p: { "NO₂F": 1 } }] },
  ozone: { name: "O₃ + O → 2O₂ (Cl catalyst)", overall: "O₃ + O → 2O₂", observed: { "O₃": 1, Cl: 1 }, steps: [{ r: { "O₃": 1, Cl: 1 }, p: { ClO: 1, "O₂": 1 } }, { r: { ClO: 1, O: 1 }, p: { Cl: 1, "O₂": 1 } }] },
  h2icl: { name: "H₂ + 2ICl → I₂ + 2HCl", overall: "H₂ + 2ICl → I₂ + 2HCl", observed: { "H₂": 1, ICl: 1 }, steps: [{ r: { "H₂": 1, ICl: 1 }, p: { HI: 1, HCl: 1 } }, { r: { HI: 1, ICl: 1 }, p: { "I₂": 1, HCl: 1 } }] },
};

/** Net equation, intermediates (made then used) and catalysts (used then remade) of a mechanism. */
export function analyzeMechanism(steps: MStep[]) {
  const net: Side = {};
  const firstSeen: Record<string, "r" | "p"> = {};
  for (const s of steps) {
    for (const [k, v] of Object.entries(s.r)) { net[k] = (net[k] ?? 0) - v; firstSeen[k] ??= "r"; }
    for (const [k, v] of Object.entries(s.p)) { net[k] = (net[k] ?? 0) + v; firstSeen[k] ??= "p"; }
  }
  const zero = Object.keys(net).filter((k) => net[k] === 0);
  return {
    reactants: Object.fromEntries(Object.entries(net).filter(([, v]) => v < 0).map(([k, v]) => [k, -v])) as Side,
    products: Object.fromEntries(Object.entries(net).filter(([, v]) => v > 0)) as Side,
    intermediates: zero.filter((k) => firstSeen[k] === "p"),
    catalysts: zero.filter((k) => firstSeen[k] === "r"),
  };
}

/**
 * Rate law predicted when step `slow` is rate-determining. Intermediates in the slow step are replaced using fast
 * pre-equilibria of earlier steps ([X] from K = [products]/[reactants]). Returns species exponents and the constant.
 */
export function predictRateLaw(steps: MStep[], slow: number) {
  const { intermediates } = analyzeMechanism(steps);
  const law: Side = { ...steps[slow].r };
  const consts = [`k${slow + 1}`];
  for (let guard = 0; guard < 6; guard++) {
    const x = Object.keys(law).find((k) => intermediates.includes(k) && law[k] !== 0);
    if (!x) break;
    const j = steps.findIndex((s, idx) => idx < slow && (s.p[x] ?? 0) > 0);
    if (j < 0) break;
    const e = law[x] / steps[j].p[x];
    delete law[x];
    for (const [k, v] of Object.entries(steps[j].r)) law[k] = (law[k] ?? 0) + v * e;
    for (const [k, v] of Object.entries(steps[j].p)) if (k !== x) law[k] = (law[k] ?? 0) - v * e;
    consts.push(e === 1 ? `K${j + 1}` : `K${j + 1}^${fmt(e, 2)}`);
  }
  for (const k of Object.keys(law)) if (Math.abs(law[k]) < 1e-9) delete law[k];
  return { law, consts };
}
export const sameLaw = (a: Side, b: Side) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); return [...ks].every((k) => Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < 1e-9); };

const sideText = (s: Side) => Object.entries(s).map(([k, v]) => `${v === 1 ? "" : v}${k}`).join(" + ");
const supE = (e: number) => (e === 1 ? "" : e === 2 ? "²" : e === 3 ? "³" : e === 0.5 ? "^½" : e === -1 ? "⁻¹" : `^${fmt(e, 2)}`);
export const lawText = (k: string, law: Side) => `rate = ${k}${Object.entries(law).map(([s, e]) => `[${s}]${supE(e)}`).join("")}`;

export function MechanismExplorer({ params }: SimProps) {
  const init = { mech: opt(params, "mechanism", Object.keys(MECHS), "no2co"), slow: Math.round(num(params, "slow", 1, 1, 2)) - 1 };
  const [key, setKey] = useState(init.mech);
  const [slow, setSlow] = useState(init.slow);
  const m = MECHS[key];
  const a = analyzeMechanism(m.steps);
  const { law, consts } = predictRateLaw(m.steps, slow);
  const match = sameLaw(law, m.observed);
  const norm = (eq: string) => eq.split(" → ").map((side) => side.split(" + ").sort().join("+")).join("→");
  const sumOk = norm(`${sideText(a.reactants)} → ${sideText(a.products)}`) === norm(m.overall);
  const special = new Set([...a.intermediates, ...a.catalysts]);
  const H = 290;
  const span = (s: Side, y: number, x0: number) => {
    let x = x0;
    const out = [] as ReactElement[];
    const entries = Object.entries(s);
    entries.forEach(([k, v], i) => {
      const t = `${v === 1 ? "" : v}${k}`;
      const isI = a.intermediates.includes(k), isC = a.catalysts.includes(k);
      out.push(<text key={`${k}${i}`} x={x} y={y} fontSize="15" fontWeight={special.has(k) ? 700 : 400} fill={isI ? "var(--math)" : isC ? "var(--physics)" : "var(--ink)"} textDecoration={special.has(k) ? "line-through" : undefined}>{t}</text>);
      x += t.length * 9 + 6;
      if (i < entries.length - 1) { out.push(<text key={`p${k}${i}`} x={x} y={y} fontSize="15" fill="var(--muted)">+</text>); x += 16; }
    });
    return { out, x };
  };
  // mini energy profile: slow step gets the tall barrier
  const prof = buildProfile([0, 20, -40], slow === 0 ? [90, 30] : [40, 85]);
  const psx = scale(0, 1, 300, W - 12), psy = scale(-60, 120, 270, 160);
  return (
    <SimShell
      subject="chemistry"
      title="Reaction mechanisms"
      onReset={() => { setKey(init.mech); setSlow(init.slow); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${m.overall}. Step ${slow + 1} slow: predicted ${lawText(consts.join(""), law)}; observed ${lawText("k", m.observed)}; ${match ? "consistent" : "not consistent"}. Intermediates: ${a.intermediates.join(", ") || "none"}. Catalysts: ${a.catalysts.join(", ") || "none"}.`} className="block h-auto w-full select-none">
          {m.steps.map((s, i) => {
            const y = 36 + i * 40;
            const L = span(s.r, y, 92);
            const arrow = <text x={L.x} y={y} fontSize="15" fill="var(--muted)">{i === 0 && slow === 1 ? "⇌" : "→"}</text>;
            const Rr = span(s.p, y, L.x + 24);
            return (
              <g key={i}>
                <rect x={10} y={y - 20} width={74} height={28} rx={6} fill={i === slow ? "var(--danger)" : "var(--physics)"} opacity={0.15} />
                <text x={47} y={y - 1} textAnchor="middle" fontSize="12" fontWeight={700} fill={i === slow ? "var(--danger)" : "var(--physics)"}>{i === slow ? "slow" : slow === 1 && i === 0 ? "fast, rev." : "fast"}</text>
                {L.out}{arrow}{Rr.out}
              </g>
            );
          })}
          <line x1={92} x2={W - 16} y1={102} y2={102} stroke="var(--ink)" />
          <text x={92} y={126} fontSize="15" fill="var(--ink)">{sideText(a.reactants)} → {sideText(a.products)}</text>
          <text x={W - 16} y={146} textAnchor="end" fontSize="12" fill={sumOk ? "var(--success)" : "var(--danger)"}>{sumOk ? "steps add up to the overall reaction" : "steps don't add up"}</text>
          <text x={10} y={160} fontSize="12" fill="var(--muted)">predicted</text>
          <text x={10} y={180} fontSize="15" fontWeight={700} fill="var(--ink)">{lawText(consts.join(""), law)}</text>
          <text x={10} y={210} fontSize="12" fill="var(--muted)">observed</text>
          <text x={10} y={230} fontSize="15" fill="var(--ink)">{lawText("k", m.observed)}</text>
          <rect x={10} y={244} width={180} height={28} rx={6} fill={match ? "var(--success)" : "var(--danger)"} opacity={0.15} />
          <text x={100} y={263} textAnchor="middle" fontSize="13" fontWeight={700} fill={match ? "var(--success)" : "var(--danger)"}>{match ? "mechanism is consistent" : "doesn't match the data"}</text>
          <path d={profilePath(prof, psx, psy)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          {prof.peaks.map((pk, i) => <text key={i} x={psx(0.08 + ((2 * i + 1) / 4) * 0.84)} y={psy(pk) - 6} textAnchor="middle" fontSize="11" fill={i === slow ? "var(--danger)" : "var(--muted)"}>step {i + 1}</text>)}
          <text x={(psx(0) + psx(1)) / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">energy profile (schematic)</text>
        </svg>
      }
      controls={
        <>
          <Select label="Mechanism" value={key} options={Object.entries(MECHS).map(([k, v]) => ({ value: k, label: v.name }))} onChange={setKey} />
          <Segmented label="Which step is slow?" value={String(slow)} options={[{ value: "0", label: "Step 1" }, { value: "1", label: "Step 2" }]} onChange={(v) => setSlow(Number(v))} />
        </>
      }
      readouts={[
        { label: "Predicted rate law", value: lawText(consts.join(""), law), emphasis: true },
        { label: "Matches observed?", value: match ? "yes" : "no" },
        { label: "Intermediates", value: a.intermediates.join(", ") || "none" },
        { label: "Catalysts", value: a.catalysts.join(", ") || "none" },
      ]}
      assumptions={[
        "The slow (rate-determining) step's rate law comes straight from its coefficients, because it is elementary.",
        "When a fast reversible step comes first, the intermediate is replaced using that step's equilibrium constant, e.g. [N₂O₂] = K₁[NO]², giving rate = k₂K₁[NO]²[O₂].",
        "Intermediates (struck through, purple) are made and then used up; catalysts (struck through, teal) are used and then regenerated. Neither appears in the overall equation, but a catalyst can appear in the rate law.",
        "A matching rate law makes a mechanism consistent with the data; it doesn't prove it.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Kinetic vs thermodynamic control
// ---------------------------------------------------------------------------

const PREF = 1e13; // s⁻¹, typical Arrhenius pre-exponential factor
/**
 * A ⇌ B (kinetic) and A ⇌ C (thermodynamic), first order both ways. Energies in kJ/mol relative to A.
 * Returns fractions of A, B, C at log-spaced times from implicit-Euler integration (stable for stiff rates).
 */
export function controlRun(T: number, EaB: number, EaC: number, GB: number, GC: number, logT0 = -4, logT1 = 10, n = 1400) {
  const k = (Ea: number) => PREF * Math.exp((-Ea * 1000) / (R * T));
  const kAB = k(EaB), kBA = k(EaB - GB), kAC = k(EaC), kCA = k(EaC - GC);
  let x = [1, 0, 0];
  const out: { t: number; A: number; B: number; C: number }[] = [];
  let tPrev = 0;
  for (let i = 0; i <= n; i++) {
    const t = 10 ** (logT0 + ((logT1 - logT0) * i) / n);
    const h = t - tPrev;
    tPrev = t;
    // (I − hM)x' = x with M the rate matrix
    const a11 = 1 + h * (kAB + kAC), a12 = -h * kBA, a13 = -h * kCA;
    const a21 = -h * kAB, a22 = 1 + h * kBA, a31 = -h * kAC, a33 = 1 + h * kCA;
    // eliminate: x2 = (b2 − a21 x1)/a22, x3 = (b3 − a31 x1)/a33
    const x1 = (x[0] - (a12 * x[1]) / a22 - (a13 * x[2]) / a33) / (a11 - (a12 * a21) / a22 - (a13 * a31) / a33);
    const x2 = (x[1] - a21 * x1) / a22, x3 = (x[2] - a31 * x1) / a33;
    const s = x1 + x2 + x3;
    x = [x1 / s, x2 / s, x3 / s];
    out.push({ t, A: x[0], B: x[1], C: x[2] });
  }
  return { out, kAB, kAC, eqCB: Math.exp(((GB - GC) * 1000) / (R * T)) };
}

export function KineticThermoControl({ params }: SimProps) {
  const init = { T: num(params, "T", 300, 200, 500), EaB: num(params, "EaB", 60, 30, 150), EaC: num(params, "EaC", 90, 30, 150), GB: num(params, "GB", -10, -60, 20), GC: num(params, "GC", -30, -60, 20), logt: num(params, "logTime", 0, -4, 10) };
  const [T, setT] = useState(init.T);
  const [EaB, setEaB] = useState(init.EaB);
  const [EaC, setEaC] = useState(init.EaC);
  const [GB, setGB] = useState(init.GB);
  const [GC, setGC] = useState(init.GC);
  const [logt, setLogt] = useState(init.logt);
  const run = useMemo(() => controlRun(T, EaB, EaC, GB, GC), [T, EaB, EaC, GB, GC]);
  const idx = Math.round(((logt + 4) / 14) * (run.out.length - 1));
  const now = run.out[Math.min(run.out.length - 1, Math.max(0, idx))];
  const H = 300;
  const tx = scale(-4, 10, 50, W - 14), ty = scale(0, 1, 270, 150);
  const line = (key: "A" | "B" | "C") => run.out.filter((_, i) => i % 4 === 0).map((p, i) => `${i ? "L" : "M"}${tx(Math.log10(p.t)).toFixed(1)},${ty(p[key]).toFixed(1)}`).join("");
  // energy diagram: A in the middle, B to the left, C to the right
  const ey = scale(-60, 150, 128, 14);
  const ex = scale(0, 1, 50, W - 14);
  const hump = (x0: number, x1: number, e0: number, top: number, e1: number) => {
    let d = `M${ex(x0)},${ey(e0)}`;
    for (let k = 1; k <= 20; k++) { const t = k / 20; const u = x0 + (x1 - x0) * t; const e = t < 0.5 ? e0 + (top - e0) * (1 - Math.cos(Math.PI * t * 2)) / 2 : top + (e1 - top) * (1 - Math.cos(Math.PI * (t - 0.5) * 2)) / 2; d += ` L${ex(u).toFixed(1)},${ey(e).toFixed(1)}`; }
    return d;
  };
  const kineticWins = now.B > now.C;
  const colors = { A: "var(--muted)", B: "var(--physics)", C: "var(--chem)" };
  const tLabel = (lt: number) => { const s = 10 ** lt; return s < 60 ? `${sci(s, 2)} s` : s < 86400 ? `${fmt(s / 3600, 1)} h` : s < 3.15e7 ? `${fmt(s / 86400, 1)} days` : `${fmt(s / 3.15e7, 1)} years`; };
  return (
    <SimShell
      subject="chemistry"
      title="Kinetic vs thermodynamic control"
      onReset={() => { setT(init.T); setEaB(init.EaB); setEaC(init.EaC); setGB(init.GB); setGC(init.GC); setLogt(init.logt); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`At ${T} K after ${tLabel(logt)}: ${fmt(now.A * 100, 0)}% A, ${fmt(now.B * 100, 0)}% B (kinetic product), ${fmt(now.C * 100, 0)}% C (thermodynamic product). At equilibrium C:B = ${sci(run.eqCB, 2)}.`} className="block h-auto w-full select-none">
          <path d={hump(0.5, 0.08, 0, EaB, GB)} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <path d={hump(0.5, 0.92, 0, EaC, GC)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <text x={ex(0.5)} y={ey(0) + 16} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--ink)">A</text>
          <text x={ex(0.08)} y={ey(GB) + 16} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--physics)">B</text>
          <text x={ex(0.92)} y={ey(GC) + 16} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--chem)">C</text>
          <text x={ex(0.29)} y={ey(EaB) - 6} textAnchor="middle" fontSize="11" fill="var(--physics)">Eₐ {EaB}</text>
          <text x={ex(0.71)} y={ey(EaC) - 6} textAnchor="middle" fontSize="11" fill="var(--chem)">Eₐ {EaC}</text>
          <text x={14} y={ey(45)} fontSize="10" fill="var(--muted)" transform={`rotate(-90 14 ${ey(45)})`} textAnchor="middle">G (kJ/mol)</text>
          {/* composition vs time */}
          <line x1={tx(-4)} x2={tx(10)} y1={ty(0)} y2={ty(0)} stroke="var(--muted)" />
          <line x1={tx(-4)} x2={tx(-4)} y1={ty(0)} y2={ty(1)} stroke="var(--muted)" />
          <text x={tx(-4) - 4} y={ty(1) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">100%</text>
          <text x={tx(-4) - 4} y={ty(0) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">0</text>
          {[-4, 0, 4, 8].map((k) => <text key={k} x={tx(k)} y={ty(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{tLabel(k)}</text>)}
          {(["A", "B", "C"] as const).map((k) => <path key={k} d={line(k)} fill="none" stroke={colors[k]} strokeWidth={2.5} strokeDasharray={k === "A" ? "4 3" : undefined} />)}
          <line x1={tx(logt)} x2={tx(logt)} y1={ty(0)} y2={ty(1)} stroke="var(--ink)" strokeWidth={1.5} />
          <text x={W - 14} y={ty(1) - 4} textAnchor="end" fontSize="11" fill="var(--muted)">fraction against time (log scale)</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Temperature" value={T} min={200} max={500} step={5} unit="K" onChange={setT} />
            <Slider label="Time" value={logt} min={-4} max={10} step={0.05} format={tLabel} onChange={setLogt} />
            <Slider label="Eₐ to B" value={EaB} min={30} max={150} step={5} unit="kJ/mol" onChange={setEaB} />
            <Slider label="Eₐ to C" value={EaC} min={30} max={150} step={5} unit="kJ/mol" onChange={setEaC} />
            <Slider label="G of B" value={GB} min={-60} max={20} step={1} unit="kJ/mol" onChange={setGB} />
            <Slider label="G of C" value={GC} min={-60} max={20} step={1} unit="kJ/mol" onChange={setGC} />
          </div>
        </>
      }
      readouts={[
        { label: "Main product now", value: now.A > Math.max(now.B, now.C) ? "mostly unreacted A" : kineticWins ? "B (formed faster)" : "C (more stable)", emphasis: true },
        { label: "A / B / C now", value: `${fmt(now.A * 100, 0)} / ${fmt(now.B * 100, 0)} / ${fmt(now.C * 100, 0)} %` },
        { label: "k(A→B) / k(A→C)", value: `${sci(run.kAB, 2)} / ${sci(run.kAC, 2)} s⁻¹` },
        { label: "C : B at equilibrium", value: sci(run.eqCB, 2) },
      ]}
      assumptions={[
        "A ⇌ B and A ⇌ C, each first order both ways; k = 10¹³ s⁻¹ × e^(−Eₐ/RT), reverse barrier = Eₐ − ΔG.",
        "Free energies G are relative to A; at equilibrium [C]/[B] = e^(−(G_C − G_B)/RT).",
        "Curves come from implicit-Euler integration over log-spaced times. The kinetic product forms first; given enough time (or a higher temperature) the mixture drifts to the thermodynamic product.",
      ]}
    />
  );
}
