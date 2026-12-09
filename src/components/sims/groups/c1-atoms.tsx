// Atoms (group c1): build an atom or ion from protons, neutrons and electrons,
// and Rutherford's gold-foil experiment comparing the plum-pudding and nuclear models.

import { Pause, Play, Zap } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { chargeSup } from "./c1-chemdata";

const W = 480;

// ---------------------------------------------------------------------------
// Atom builder
// ---------------------------------------------------------------------------

export const ELEMENTS_20 = [
  ["H", "Hydrogen"], ["He", "Helium"], ["Li", "Lithium"], ["Be", "Beryllium"], ["B", "Boron"], ["C", "Carbon"], ["N", "Nitrogen"], ["O", "Oxygen"], ["F", "Fluorine"], ["Ne", "Neon"],
  ["Na", "Sodium"], ["Mg", "Magnesium"], ["Al", "Aluminum"], ["Si", "Silicon"], ["P", "Phosphorus"], ["S", "Sulfur"], ["Cl", "Chlorine"], ["Ar", "Argon"], ["K", "Potassium"], ["Ca", "Calcium"],
] as const;

/** Stable (non-radioactive) isotopes, by atomic number: mass numbers. */
export const STABLE: Record<number, number[]> = {
  1: [1, 2], 2: [3, 4], 3: [6, 7], 4: [9], 5: [10, 11], 6: [12, 13], 7: [14, 15], 8: [16, 17, 18], 9: [19], 10: [20, 21, 22],
  11: [23], 12: [24, 25, 26], 13: [27], 14: [28, 29, 30], 15: [31], 16: [32, 33, 34, 36], 17: [35, 37], 18: [36, 38, 40], 19: [39, 41], 20: [40, 42, 43, 44, 46],
};
/** Mass number of the most abundant natural isotope. */
export const mostCommonA = (z: number) => ({ 3: 7, 5: 11, 18: 40 } as Record<number, number>)[z] ?? STABLE[z][0];

/** A few well-known radioactive isotopes worth naming. */
const RADIOACTIVE: Record<string, string> = { "1,3": "tritium (radioactive, half-life 12.3 years)", "6,14": "carbon-14 (radioactive, half-life 5730 years; used for dating)", "19,40": "potassium-40 (radioactive, found in bananas and your body)", "20,48": "calcium-48 (radioactive, but with a half-life far longer than the age of the universe)", "4,10": "beryllium-10 (radioactive)" };

/** Bohr-model shell filling used in introductory courses: 2, 8, 8, then the fourth shell. */
export function shells(electrons: number) {
  const cap = [2, 8, 8, 18];
  const out: number[] = [];
  let e = Math.max(0, Math.floor(electrons));
  for (const c of cap) { if (e <= 0) break; out.push(Math.min(c, e)); e -= Math.min(c, e); }
  return out;
}

export function describeAtom(p: number, n: number, e: number) {
  const [sym, name] = ELEMENTS_20[p - 1];
  const A = p + n, charge = p - e;
  const stable = STABLE[p]?.includes(A) ?? false;
  const note = RADIOACTIVE[`${p},${A}`];
  const kind = charge === 0 ? "Neutral atom" : charge > 0 ? `Cation (lost ${charge} e⁻)` : `Anion (gained ${-charge} e⁻)`;
  const mass = p * 1.00728 + n * 1.00866 + e * 0.000549; // u, before nuclear binding energy
  return { sym, name, A, charge, stable, note, kind, mass, label: `${name}-${A}`, ion: `${sym}${chargeSup(charge)}` };
}

export function AtomBuilder({ params }: SimProps) {
  const p0 = num(params, "protons", 6, 1, 20);
  const n0 = num(params, "neutrons", 6, 0, 30);
  const e0 = num(params, "electrons", p0, 0, p0 + 3);
  const [p, setP] = useState(p0);
  const [n, setN] = useState(n0);
  const [e, setE] = useState(e0);
  const [linked, setLinked] = useState(params?.linked !== false && e0 === p0);
  const d = describeAtom(p, n, e);
  const sh = shells(e);
  const H = 300, cx = W / 2, cy = H / 2;
  // nucleus: sunflower packing of p + n particles, protons and neutrons interleaved
  const total = p + n;
  const nuc = useMemo(() => {
    const list: ("p" | "n")[] = [];
    let ip = 0, iN = 0;
    for (let i = 0; i < total; i++) {
      if ((ip / Math.max(1, p) <= iN / Math.max(1, n) && ip < p) || iN >= n) { list.push("p"); ip++; } else { list.push("n"); iN++; }
    }
    return list.map((t, i) => { const r = 6.2 * Math.sqrt(i + 0.5), a = i * 2.39996; return { t, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }; }).reverse();
  }, [p, n, total, cx, cy]);
  const nucR = 6.2 * Math.sqrt(total + 0.5) + 8;
  const radii = [0, 1, 2, 3].map((i) => nucR + 16 + i * 26);
  const setProtons = (v: number) => { setP(v); if (linked) setE(v); else setE((x) => Math.min(x, v + 3)); };
  const reset = () => { setP(p0); setN(n0); setE(e0); setLinked(params?.linked !== false && e0 === p0); };
  const stability = d.note ?? (d.stable ? "Stable isotope" : "Unstable (radioactive), or too unbalanced to exist");
  return (
    <SimShell
      subject="chemistry"
      title="Build an atom"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${d.label}${d.charge ? ` ion, charge ${d.charge > 0 ? "+" : ""}${d.charge}` : ""}: ${p} protons and ${n} neutrons in the nucleus, ${e} electrons in shells ${sh.join(", ") || "none"}.`} className="block h-auto w-full select-none">
          {sh.map((_, i) => <circle key={i} cx={cx} cy={cy} r={radii[i]} fill="none" stroke="var(--line)" strokeWidth={1.5} />)}
          <circle cx={cx} cy={cy} r={nucR - 2} fill="var(--chem-soft)" />
          {nuc.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={6.5} fill={q.t === "p" ? "var(--danger)" : "#8e9bb3"} stroke="var(--surface)" strokeWidth={1} />)}
          {sh.map((count, i) => Array.from({ length: count }, (_, k) => {
            const a = -Math.PI / 2 + (k * 2 * Math.PI) / count + i * 0.3;
            return <circle key={`${i}-${k}`} cx={cx + radii[i] * Math.cos(a)} cy={cy + radii[i] * Math.sin(a)} r={5} fill="var(--primary)" />;
          }))}
          <g fontSize="12" fill="var(--muted)">
            <circle cx={20} cy={H - 52} r={6} fill="var(--danger)" /><text x={32} y={H - 48}>proton (+1)</text>
            <circle cx={20} cy={H - 32} r={6} fill="#8e9bb3" /><text x={32} y={H - 28}>neutron (0)</text>
            <circle cx={20} cy={H - 12} r={5} fill="var(--primary)" /><text x={32} y={H - 8}>electron (−1)</text>
          </g>
          <g transform={`translate(${W - 128}, 58)`}>
            <text x={30} y={-34} fontSize="13" fill="var(--muted)">{d.name}</text>
            <text x={26} y={-14} fontSize="15" textAnchor="end" fill="var(--ink)">{d.A}</text>
            <text x={26} y={14} fontSize="15" textAnchor="end" fill="var(--ink)">{p}</text>
            <text x={30} y={12} fontSize="40" fontWeight={700} fill="var(--ink)" fontFamily="var(--font-display)">{d.sym}<tspan fontSize="20" dy={-18}>{chargeSup(d.charge)}</tspan></text>
          </g>
          <text x={W - 20} y={H - 10} textAnchor="end" fontSize="11" fill="var(--muted)">not to scale: the nucleus is ~100 000× smaller</text>
        </svg>
      }
      controls={
        <>
          <Slider label="Protons (sets the element)" value={p} min={1} max={20} step={1} onChange={setProtons} />
          <Slider label="Neutrons" value={n} min={0} max={30} step={1} onChange={setN} />
          <Slider label="Electrons" value={e} min={0} max={p + 3} step={1} onChange={(v) => { setE(v); setLinked(v === p); }} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => { setE(p); setLinked(true); }}>Make neutral</Button>
            <Button variant="secondary" size="sm" onClick={() => { setN(mostCommonA(p) - p); }}>Most common neutrons</Button>
          </div>
        </>
      }
      readouts={[
        { label: "Element (from protons)", value: `${d.name} (Z = ${p})`, emphasis: true },
        { label: "Mass number A = p + n", value: d.A },
        { label: "Charge = p − e", value: d.charge === 0 ? "0" : `${d.charge > 0 ? "+" : "−"}${Math.abs(d.charge)}` },
        { label: "Atom or ion", value: d.kind },
        { label: "Isotope", value: d.label },
        { label: "Nucleus", value: <span className="text-sm">{stability}</span> },
      ]}
      assumptions={[
        "Protons (+1, about 1 u) and neutrons (0, about 1 u) make up the nucleus; electrons (−1, about 1/1836 u) surround it.",
        "The number of protons alone decides the element. Changing neutrons makes a different isotope; changing electrons makes an ion.",
        "Electrons are drawn in Bohr shells filled 2, 8, 8, then the fourth shell, the simple pattern used for the first 20 elements.",
        "'Stable' lists the isotopes that do not decay; other combinations are radioactive or do not hold together at all.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Rutherford gold foil
// ---------------------------------------------------------------------------

export type AtomModel = "nuclear" | "plum";
export const ATOM_R = 26;
const FH = 280;
export const FOIL: { x: number; y: number }[] = (() => {
  const out: { x: number; y: number }[] = [];
  for (let c = 0; c < 3; c++) for (let r = -1; r < 7; r++) out.push({ x: 215 + c * 45, y: 22 + r * 2 * ATOM_R + (c % 2 ? ATOM_R : 0) });
  return out;
})();

/** Radial (repulsive) acceleration on an alpha at distance r from an atom's center, k = d0/2 for unit speed. */
export function alphaForce(r: number, model: AtomModel, k: number, R = ATOM_R) {
  if (r >= R) return 0; // the atom's electrons screen its positive charge outside the atom
  if (model === "plum") return (k * r) / R ** 3; // positive charge spread through the whole atom
  const rr = Math.max(r, 0.2);
  return k * (1 / (rr * rr) - rr / R ** 3); // point nucleus screened by a uniform electron cloud
}

/** Integrate one alpha particle across the foil; returns the path and the final deflection angle in degrees. */
export function alphaPath(y0: number, model: AtomModel, d0: number, atoms = FOIL, x0 = 0, xMax = W) {
  const k = d0 / 2; // with unit speed, ½v² = k/d0 at the head-on turning point
  let x = x0, y = y0, vx = 1, vy = 0;
  const pts: [number, number][] = [[x, y]];
  let last = 0;
  for (let i = 0; i < 40000; i++) {
    let ax = 0, ay = 0, rmin = Infinity;
    for (const a of atoms) {
      const dx = x - a.x, dy = y - a.y;
      if (Math.abs(dx) >= ATOM_R || Math.abs(dy) >= ATOM_R) continue;
      const r = Math.hypot(dx, dy);
      if (r >= ATOM_R) continue;
      rmin = Math.min(rmin, r);
      const f = alphaForce(r, model, k);
      ax += (f * dx) / Math.max(r, 1e-6); ay += (f * dy) / Math.max(r, 1e-6);
    }
    const ds = rmin === Infinity ? 2 : Math.min(1, Math.max(0.01, rmin * 0.03));
    const v = Math.hypot(vx, vy), dt = ds / v;
    vx += ax * dt; vy += ay * dt; // semi-implicit Euler
    x += vx * dt; y += vy * dt;
    last += ds;
    if (last >= 3) { pts.push([x, y]); last = 0; }
    if (x < x0 - 1 || x > xMax || y < -40 || y > FH + 40) break;
  }
  pts.push([x, y]);
  const angle = (Math.abs(Math.atan2(vy, vx)) * 180) / Math.PI;
  return { pts, angle };
}

/** d0 in pixels from alpha energy (MeV). The real closest head-on approach to gold is 227.5/E fm. */
export const d0px = (E: number) => 1.5 * (5 / E);
export const closestFm = (E: number) => (2 * 79 * 1.44) / E;

type Tally = { straight: number; small: number; back: number };
const bin = (a: number): keyof Tally => (a < 5 ? "straight" : a < 90 ? "small" : "back");

export function GoldFoil({ params }: SimProps) {
  const model0: AtomModel = params?.model === "plum" ? "plum" : "nuclear";
  const E0 = num(params, "energy", 5, 2, 10);
  const reduce = usePrefersReducedMotion();
  const [model, setModel] = useState<AtomModel>(model0);
  const [E, setE] = useState(E0);
  const [running, setRunning] = useState(false);
  const [tally, setTally] = useState<Tally>({ straight: 0, small: 0, back: 0 });
  const [trails, setTrails] = useState<{ pts: [number, number][]; angle: number }[]>([]);
  const live = useRef<{ pts: [number, number][]; angle: number; i: number }[]>([]);
  const seed = useRef(1);
  const spawnAcc = useRef(0);
  const [, force] = useState(0);
  const rand = () => { seed.current = (seed.current * 48271) % 2147483647; return seed.current / 2147483647; };
  const newPath = () => alphaPath(10 + rand() * (FH - 20), model, d0px(E));
  const record = (paths: { pts: [number, number][]; angle: number }[]) => {
    setTally((t) => { const n = { ...t }; for (const p of paths) n[bin(p.angle)]++; return n; });
    setTrails((tr) => [...tr, ...paths].slice(-40));
  };
  useAnimation(running, (dt) => {
    spawnAcc.current += dt * 6;
    while (spawnAcc.current >= 1) { spawnAcc.current -= 1; live.current.push({ ...newPath(), i: 0 }); }
    const done: { pts: [number, number][]; angle: number }[] = [];
    live.current = live.current.filter((a) => { a.i += dt * 110; if (a.i >= a.pts.length - 1) { done.push(a); return false; } return true; });
    if (done.length) record(done);
    force((f) => f + 1);
  });
  const clear = () => { live.current = []; setTrails([]); setTally({ straight: 0, small: 0, back: 0 }); };
  const total = tally.straight + tally.small + tally.back;
  const pct = (x: number) => (total ? `${x} (${fmt((100 * x) / total, 1)}%)` : "0");
  const path = (pts: [number, number][], upto = pts.length) => pts.slice(0, Math.max(1, Math.floor(upto))).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  return (
    <SimShell
      subject="chemistry"
      title="Rutherford's gold-foil experiment"
      onReset={() => { setModel(model0); setE(E0); setRunning(false); clear(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${FH}`} role="img" aria-label={`Alpha particles fired at gold atoms in the ${model === "nuclear" ? "nuclear" : "plum-pudding"} model. So far ${total} fired: ${tally.straight} nearly straight, ${tally.small} deflected, ${tally.back} bounced back.`} className="block h-auto w-full select-none">
          <defs><clipPath id="c1-foil"><rect x={0} y={0} width={W} height={FH} /></clipPath></defs>
          <g clipPath="url(#c1-foil)">
            {FOIL.map((a, i) => (
              <g key={i}>
                <circle cx={a.x} cy={a.y} r={ATOM_R} fill={model === "plum" ? "var(--danger)" : "var(--primary)"} fillOpacity={model === "plum" ? 0.16 : 0.07} stroke="var(--line)" />
                {model === "nuclear" ? <circle cx={a.x} cy={a.y} r={2.5} fill="var(--danger)" /> : [0, 1, 2, 3].map((k) => <circle key={k} cx={a.x + 12 * Math.cos(k * 1.7 + i)} cy={a.y + 12 * Math.sin(k * 1.7 + i)} r={2} fill="var(--primary)" />)}
              </g>
            ))}
            {trails.map((t, i) => <path key={i} d={path(t.pts)} fill="none" stroke={t.angle >= 90 ? "var(--danger)" : t.angle >= 5 ? "var(--chem)" : "var(--physics)"} strokeOpacity={0.25 + (0.5 * i) / Math.max(1, trails.length)} strokeWidth={1.3} />)}
            {live.current.map((a, i) => { const [x, y] = a.pts[Math.floor(a.i)]; return <g key={i}><path d={path(a.pts, a.i + 1)} fill="none" stroke="var(--physics)" strokeOpacity={0.5} strokeWidth={1.3} /><circle cx={x} cy={y} r={3.5} fill="var(--physics)" /></g>; })}
          </g>
          <rect x={4} y={FH / 2 - 16} width={10} height={32} rx={2} fill="var(--muted)" />
          <text x={8} y={14} fontSize="11" fill="var(--muted)">α source →</text>
          <text x={W - 8} y={FH - 8} textAnchor="end" fontSize="11" fill="var(--muted)">gold atoms (nucleus enlarged ~1000×)</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Model of the atom" value={model} options={[{ value: "plum", label: "Plum pudding (Thomson)" }, { value: "nuclear", label: "Nuclear (Rutherford)" }]} onChange={(v) => { setModel(v); clear(); }} />
          <Slider label="Alpha energy" value={E} min={2} max={10} step={0.5} unit="MeV" onChange={(v) => { setE(v); clear(); }} />
          <div className="flex flex-wrap gap-2">
            {!reduce && <Button onClick={() => setRunning((r) => !r)}>{running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> Fire beam</>}</Button>}
            <Button variant="secondary" onClick={() => record(Array.from({ length: 100 }, newPath))}><Zap aria-hidden className="size-4" /> Fire 100 at once</Button>
          </div>
        </>
      }
      readouts={[
        { label: "Alphas fired", value: total },
        { label: "Nearly straight (< 5°)", value: pct(tally.straight) },
        { label: "Deflected (5°–90°)", value: pct(tally.small) },
        { label: "Bounced back (> 90°)", value: pct(tally.back), emphasis: true },
        { label: "Closest head-on approach", value: model === "nuclear" ? `${fmt(closestFm(E), 0)} fm` : "never close: charge spread out" },
        { label: "Gold atom radius", value: "≈ 144 000 fm" },
      ]}
      assumptions={[
        "Each alpha particle (charge +2) is pushed by the positive charge of the gold atoms; the light electrons barely affect it, and outside an atom its electrons cancel the positive charge.",
        "Plum pudding: positive charge spread through the whole atom, so the push is always weak and deflections stay small. Nuclear: all the positive charge in a tiny nucleus, so a rare close pass is pushed hard enough to bounce back.",
        "Head-on closest approach for gold (Z = 79) is 2·79·(1.44 MeV·fm)/E. The nucleus is drawn about 1000× too large relative to the atom so that you can see hits; with the real size, only about 1 in 8000 alphas bounced back in Geiger and Marsden's experiment.",
      ]}
    />
  );
}
