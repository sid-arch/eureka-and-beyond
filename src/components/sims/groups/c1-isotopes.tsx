// Isotopes (group c1): weighted-average atomic mass as the balance point of a
// mass spectrum, diatomic spectra, and a magnetic-sector mass spectrometer.

import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { sup } from "./c1-chemdata";

const W = 480;

export interface Isotope { A: number; mass: number; pct: number }
export interface IsoElement { el: string; name: string; table: number; iso: Isotope[]; diatomic?: boolean }

/** Isotope masses (u) and natural abundances (%), NIST; chlorine uses the values from the lesson. */
export const ISO_DATA: IsoElement[] = [
  { el: "H", name: "Hydrogen", table: 1.008, diatomic: true, iso: [{ A: 1, mass: 1.00783, pct: 99.9885 }, { A: 2, mass: 2.0141, pct: 0.0115 }] },
  { el: "Li", name: "Lithium", table: 6.94, iso: [{ A: 6, mass: 6.01512, pct: 7.59 }, { A: 7, mass: 7.016, pct: 92.41 }] },
  { el: "B", name: "Boron", table: 10.81, iso: [{ A: 10, mass: 10.0129, pct: 19.9 }, { A: 11, mass: 11.0093, pct: 80.1 }] },
  { el: "C", name: "Carbon", table: 12.011, iso: [{ A: 12, mass: 12.0, pct: 98.93 }, { A: 13, mass: 13.00335, pct: 1.07 }] },
  { el: "Ne", name: "Neon", table: 20.18, iso: [{ A: 20, mass: 19.99244, pct: 90.48 }, { A: 21, mass: 20.99385, pct: 0.27 }, { A: 22, mass: 21.99139, pct: 9.25 }] },
  { el: "Mg", name: "Magnesium", table: 24.305, iso: [{ A: 24, mass: 23.985, pct: 78.99 }, { A: 25, mass: 24.986, pct: 10.0 }, { A: 26, mass: 25.983, pct: 11.01 }] },
  { el: "Si", name: "Silicon", table: 28.085, iso: [{ A: 28, mass: 27.97693, pct: 92.223 }, { A: 29, mass: 28.97649, pct: 4.685 }, { A: 30, mass: 29.97377, pct: 3.092 }] },
  { el: "Cl", name: "Chlorine", table: 35.45, diatomic: true, iso: [{ A: 35, mass: 34.969, pct: 75.78 }, { A: 37, mass: 36.966, pct: 24.22 }] },
  { el: "Cu", name: "Copper", table: 63.546, iso: [{ A: 63, mass: 62.9296, pct: 69.15 }, { A: 65, mass: 64.9278, pct: 30.85 }] },
  { el: "Br", name: "Bromine", table: 79.904, diatomic: true, iso: [{ A: 79, mass: 78.9183, pct: 50.69 }, { A: 81, mass: 80.9163, pct: 49.31 }] },
];
export const findEl = (el: string) => ISO_DATA.find((x) => x.el === el) ?? ISO_DATA[7];

/** Weighted average: sum(fraction × mass), normalizing the abundances. */
export function averageMass(iso: { mass: number; pct: number }[]) {
  const total = iso.reduce((s, i) => s + i.pct, 0);
  return total > 0 ? iso.reduce((s, i) => s + i.mass * i.pct, 0) / total : NaN;
}

/** Set one isotope's abundance; the others share the remainder in their current proportions. */
export function setAbundance(pcts: number[], i: number, v: number) {
  const val = Math.min(100, Math.max(0, v));
  const rest = pcts.reduce((s, p, k) => (k === i ? s : s + p), 0);
  return pcts.map((p, k) => (k === i ? val : rest > 0 ? (p * (100 - val)) / rest : (100 - val) / (pcts.length - 1)));
}

/** Two-isotope back-solve: fraction of the lighter isotope that gives the average. */
export const lighterFraction = (avg: number, m1: number, m2: number) => (m2 - avg) / (m2 - m1);

/** Peaks of a diatomic molecule X₂: each pair of isotopes, with probability p_i·p_j. Percent of molecules. */
export function diatomicPeaks(iso: { A: number; mass: number; pct: number }[]) {
  const total = iso.reduce((s, i) => s + i.pct, 0);
  const peaks = new Map<number, { A: number; mass: number; pct: number; combo: string }>();
  iso.forEach((a, i) => iso.forEach((b, j) => {
    if (j < i) return;
    const p = ((a.pct / total) * (b.pct / total) * (i === j ? 1 : 2)) * 100;
    const A = a.A + b.A;
    const prev = peaks.get(A);
    peaks.set(A, { A, mass: a.mass + b.mass, pct: (prev?.pct ?? 0) + p, combo: `${prev ? prev.combo + ", " : ""}${a.A}+${b.A}` });
  }));
  return [...peaks.values()].sort((x, y) => x.A - y.A);
}

const Select = ({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) => (
  <label className="block text-sm font-semibold">
    {label}
    <select className="mt-1 block w-full rounded-md border border-line bg-surface p-2 font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

// ---------------------------------------------------------------------------
// Average atomic mass and the mass spectrum
// ---------------------------------------------------------------------------

export function IsotopeAverage({ params }: SimProps) {
  const el0 = findEl(String(params?.element ?? "Cl")).el;
  const mol0 = params?.view === "molecule";
  const [el, setEl] = useState(el0);
  const data = findEl(el);
  const [pcts, setPcts] = useState(() => {
    const p = data.iso.map((i) => i.pct);
    return typeof params?.lighter === "number" ? setAbundance(p, 0, num(params, "lighter", p[0], 0, 100)) : p;
  });
  const [mol, setMol] = useState(mol0 && !!data.diatomic);
  const iso = data.iso.map((x, i) => ({ ...x, pct: pcts[i] ?? 0 }));
  const avg = averageMass(iso);
  const peaks = mol ? diatomicPeaks(iso) : iso;
  const H = 280;
  const lo = Math.floor(peaks[0].A) - 1, hi = Math.ceil(peaks[peaks.length - 1].A) + 1;
  const sx = scale(lo, hi, 50, W - 20), sy = scale(0, 100, 210, 20);
  const avgShown = mol ? 2 * avg : avg;
  const natural = data.iso.every((x, i) => Math.abs(x.pct - pcts[i]) < 0.005);
  const choose = (v: string) => { const d = findEl(v); setEl(v); setPcts(d.iso.map((i) => i.pct)); if (!d.diatomic) setMol(false); };
  const barW = Math.min(26, (sx(lo + 1) - sx(lo)) * 0.5);
  return (
    <SimShell
      subject="chemistry"
      title="Isotopes, mass spectrum and average atomic mass"
      onReset={() => { setEl(el0); setPcts(findEl(el0).iso.map((i) => i.pct)); setMol(mol0 && !!findEl(el0).diatomic); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mass spectrum of ${mol ? `${data.el}₂ molecules` : data.name}: ${peaks.map((p) => `peak at ${p.A} with ${fmt(p.pct, 2)}%`).join("; ")}. Weighted average ${fmt(avgShown, 3)} u.`} className="block h-auto w-full select-none">
          <line x1={sx(lo)} y1={sy(0)} x2={sx(hi)} y2={sy(0)} stroke="var(--ink)" strokeWidth={3} />
          <line x1={sx(lo)} y1={sy(0)} x2={sx(lo)} y2={sy(100)} stroke="var(--muted)" />
          {[0, 25, 50, 75, 100].map((v) => <g key={v}><line x1={sx(lo)} y1={sy(v)} x2={sx(hi)} y2={sy(v)} stroke="var(--line)" strokeDasharray={v ? "2 4" : undefined} /><text x={sx(lo) - 6} y={sy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}%</text></g>)}
          {Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).filter((m) => hi - lo <= 12 || m % 2 === 0).map((m) => <text key={m} x={sx(m)} y={sy(0) + 16} textAnchor="middle" fontSize="10" fill="var(--muted)">{m}</text>)}
          {peaks.map((p) => (
            <g key={p.A}>
              <rect x={sx(p.mass) - barW / 2} y={sy(Math.max(p.pct, 0))} width={barW} height={Math.max(0, sy(0) - sy(p.pct))} rx={3} fill="var(--chem)" />
              <text x={sx(p.mass)} y={sy(p.pct) - 6} textAnchor="middle" fontSize="11" fontWeight={600} fill="var(--ink)">{fmt(p.pct, p.pct < 1 ? 3 : 1)}%</text>
              <text x={sx(p.mass)} y={sy(0) + 30} textAnchor="middle" fontSize="11" fill="var(--chem)">{mol ? `${data.el}₂-${p.A}` : `${sup(p.A)}${data.el}`}</text>
            </g>
          ))}
          <polygon points={`${sx(avgShown)},${sy(0) + 3} ${sx(avgShown) - 11},${sy(0) + 22} ${sx(avgShown) + 11},${sy(0) + 22}`} fill="var(--primary)" />
          <line x1={sx(avgShown)} y1={sy(0)} x2={sx(avgShown)} y2={sy(100)} stroke="var(--primary)" strokeDasharray="5 4" strokeWidth={1.5} />
          <text x={Math.min(W - 70, Math.max(sx(lo) + 60, sx(avgShown)))} y={sy(100) - 4} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--primary)">average {fmt(avgShown, 3)} u</text>
          <text x={W - 20} y={H - 6} textAnchor="end" fontSize="11" fill="var(--muted)">mass-to-charge ratio (m/z) · the triangle is the balance point</text>
        </svg>
      }
      controls={
        <>
          <Select label="Element" value={el} options={ISO_DATA.map((d) => ({ value: d.el, label: `${d.name} (${d.el})` }))} onChange={choose} />
          {data.diatomic && <Segmented label="Particles in the spectrometer" value={mol ? "molecule" : "atom"} options={[{ value: "atom", label: `${data.el} atoms` }, { value: "molecule", label: `${data.el}₂ molecules` }]} onChange={(v) => setMol(v === "molecule")} />}
          {data.iso.map((x, i) => (
            <Slider key={`${el}${x.A}`} label={`${data.name}-${x.A} (${fmt(x.mass, 3)} u)`} value={pcts[i]} min={0} max={100} step={0.01} unit="%" format={(v) => fmt(v, 2)} onChange={(v) => setPcts((p) => setAbundance(p, i, v))} />
          ))}
          <Button variant="secondary" size="sm" disabled={natural} onClick={() => setPcts(data.iso.map((i) => i.pct))}>Natural abundances</Button>
        </>
      }
      readouts={[
        { label: "Weighted average", value: `${fmt(avg, 3)} u`, emphasis: true },
        { label: "Periodic table", value: `${data.table} u` },
        { label: "Calculation", value: <span className="text-sm">{iso.map((x) => `${fmt(x.pct / 100, 4)}(${fmt(x.mass, 3)})`).join(" + ")}</span> },
        mol ? { label: `${data.el}₂ peak ratio`, value: peaks.map((p) => fmt(p.pct / Math.min(...peaks.map((q) => q.pct || Infinity)), 2)).join(" : ") } : { label: "Most abundant", value: `${data.name}-${iso.reduce((a, b) => (b.pct > a.pct ? b : a)).A}` },
      ]}
      assumptions={[
        "Average atomic mass = Σ (fractional abundance × isotope mass). It is the balance point of the spectrum: tall peaks pull it toward their mass.",
        "Changing one abundance shares the remainder among the other isotopes in their current proportions, so the total stays 100%.",
        "All ions are taken as 1+, so m/z equals the mass in u. For X₂ molecules each pair of isotopes forms with probability p₁·p₂ (twice for mixed pairs), giving 1 : 2 : 1 peaks when two isotopes are equally common.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Magnetic-sector mass spectrometer
// ---------------------------------------------------------------------------

const U = 1.66054e-27, QE = 1.602177e-19;
/** Radius (m) of a 1+ ion of mass m (u) accelerated through V volts in field B (tesla): r = √(2mV/q) / B. */
export const ionRadius = (massU: number, V: number, B: number) => Math.sqrt((2 * massU * U * V) / QE) / B;
export const ionSpeed = (massU: number, V: number) => Math.sqrt((2 * QE * V) / (massU * U));

export function MassSpectrometer({ params }: SimProps) {
  const el0 = findEl(String(params?.element ?? "Mg")).el;
  const V0 = num(params, "voltage", 2000, 500, 5000);
  const B0 = num(params, "field", 0.3, 0.1, 1);
  const reduce = usePrefersReducedMotion();
  const [el, setEl] = useState(el0);
  const [V, setV] = useState(V0);
  const [B, setB] = useState(B0);
  const [running, setRunning] = useState(false);
  const [counts, setCounts] = useState<number[]>([]);
  const ions = useRef<{ k: number; s: number }[]>([]);
  const acc = useRef(0);
  const seed = useRef(7);
  const data = findEl(el);
  const H = 300, yB = 225, xE = 62, plateCm = 40, pxCm = (W - 24 - xE) / plateCm;
  const radii = data.iso.map((x) => ionRadius(x.mass, V, B) * 100); // cm
  const total = data.iso.reduce((s, x) => s + x.pct, 0);
  const pick = () => {
    seed.current = (seed.current * 48271) % 2147483647;
    let r = (seed.current / 2147483647) * total;
    for (let k = 0; k < data.iso.length; k++) { r -= data.iso[k].pct; if (r <= 0) return k; }
    return data.iso.length - 1;
  };
  const shown = counts.length === data.iso.length ? counts : data.iso.map(() => 0);
  useAnimation(running, (dt) => {
    acc.current += dt * 14;
    while (acc.current >= 1) { acc.current -= 1; ions.current.push({ k: pick(), s: 0 }); }
    const landed: number[] = [];
    ions.current = ions.current.filter((p) => { p.s += dt / 1.4; if (p.s >= 1) { landed.push(p.k); return false; } return true; });
    if (landed.length) setCounts((c) => { const n = c.length === data.iso.length ? [...c] : data.iso.map(() => 0); for (const k of landed) n[k]++; return n; });
    else setCounts((c) => [...c]);
  });
  const clear = () => { ions.current = []; setCounts([]); };
  const pos = (k: number, s: number) => {
    const r = radii[k] * pxCm;
    // first 20% of the trip: straight up from the source to the field; then the semicircle
    if (s < 0.2) return { x: xE, y: 290 - ((290 - yB) * s) / 0.2 };
    const phi = Math.PI * (1 - (s - 0.2) / 0.8);
    return { x: xE + r + r * Math.cos(phi), y: yB - r * Math.sin(phi) };
  };
  const maxC = Math.max(1, ...shown);
  const expected = data.iso.map((x) => x.pct / Math.max(...data.iso.map((y) => y.pct)));
  const bars = reduce || shown.every((c) => c === 0) ? expected.map((e) => (reduce ? e : 0)) : shown.map((c) => c / maxC);
  const onPlate = radii.map((r) => 2 * r <= plateCm);
  const sep = radii.length > 1 ? 2 * (radii[radii.length - 1] - radii[0]) * 10 : 0; // mm
  return (
    <SimShell
      subject="chemistry"
      title="Inside a mass spectrometer"
      onReset={() => { setEl(el0); setV(V0); setB(B0); setRunning(false); clear(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${data.name} ions accelerated through ${fmt(V, 0)} V bend in a ${fmt(B, 2)} T field: ${data.iso.map((x, k) => `${data.el}-${x.A} radius ${fmt(radii[k], 2)} cm${onPlate[k] ? "" : " (misses the detector)"}`).join("; ")}. Lighter ions bend more.`} className="block h-auto w-full select-none">
          <defs><clipPath id="c1-ms"><rect x={0} y={0} width={W} height={H} /></clipPath></defs>
          <rect x={xE - 10} y={12} width={W - 24 - xE + 20} height={yB - 12} rx={8} fill="var(--physics-soft)" />
          {Array.from({ length: 6 }, (_, i) => Array.from({ length: 4 }, (_, j) => <circle key={`${i}${j}`} cx={xE + 25 + i * 66} cy={40 + j * 52} r={2.5} fill="var(--physics)" opacity={0.5} />))}
          <text x={W - 30} y={30} textAnchor="end" fontSize="11" fill="var(--physics)">magnetic field B out of the page</text>
          <g clipPath="url(#c1-ms)">
            {data.iso.map((x, k) => { const r = radii[k] * pxCm; return <path key={x.A} d={`M${xE},290 L${xE},${yB} A${r},${r} 0 0 1 ${xE + 2 * r},${yB}`} fill="none" stroke="var(--chem)" strokeOpacity={0.25 + 0.6 * expected[k]} strokeWidth={1 + 2 * expected[k]} />; })}
            {ions.current.map((p, i) => { const q = pos(p.k, p.s); return <circle key={i} cx={q.x} cy={q.y} r={3} fill="var(--chem)" />; })}
          </g>
          <line x1={xE + 8} y1={yB} x2={W - 24} y2={yB} stroke="var(--ink)" strokeWidth={4} />
          {Array.from({ length: plateCm / 5 + 1 }, (_, i) => <g key={i}><line x1={xE + i * 5 * pxCm} y1={yB + 2} x2={xE + i * 5 * pxCm} y2={yB + 7} stroke="var(--muted)" /><text x={xE + i * 5 * pxCm} y={yB + 17} textAnchor="middle" fontSize="9" fill="var(--muted)">{i * 5}</text></g>)}
          <text x={W - 24} y={yB + 30} textAnchor="end" fontSize="10" fill="var(--muted)">detector position (cm)</text>
          {data.iso.map((x, k) => onPlate[k] && (
            <g key={x.A}>
              <rect x={xE + 2 * radii[k] * pxCm - 4} y={yB - 2 - 50 * bars[k]} width={8} height={50 * bars[k]} fill="var(--chem)" />
              <text x={xE + 2 * radii[k] * pxCm} y={yB - 8 - 50 * bars[k] - (k % 2) * 12} textAnchor="middle" fontSize="10" fontWeight={600} fill="var(--ink)">{x.A}</text>
            </g>
          ))}
          <rect x={xE - 18} y={262} width={36} height={30} rx={4} fill="var(--sunken)" stroke="var(--muted)" />
          <text x={xE + 24} y={276} fontSize="10" fill="var(--muted)">ion source</text>
          <text x={xE + 24} y={288} fontSize="10" fill="var(--muted)">+ {fmt(V, 0)} V accelerator</text>
          <line x1={xE - 14} y1={250} x2={xE - 3} y2={250} stroke="var(--ink)" strokeWidth={2} /><line x1={xE + 3} y1={250} x2={xE + 14} y2={250} stroke="var(--ink)" strokeWidth={2} />
        </svg>
      }
      controls={
        <>
          <Select label="Element" value={el} options={ISO_DATA.map((d) => ({ value: d.el, label: `${d.name} (${d.el})` }))} onChange={(v) => { setEl(v); clear(); }} />
          <Slider label="Accelerating voltage" value={V} min={500} max={5000} step={100} unit="V" onChange={(v) => { setV(v); clear(); }} />
          <Slider label="Magnetic field" value={B} min={0.1} max={1} step={0.01} unit="T" onChange={(v) => { setB(v); clear(); }} />
          {!reduce && <Button onClick={() => setRunning((r) => !r)}>{running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> Fire ions</>}</Button>}
        </>
      }
      readouts={[
        ...data.iso.map((x, k) => ({ label: `${sup(x.A)}${data.el}⁺ radius`, value: onPlate[k] ? `${fmt(radii[k], 2)} cm` : `${fmt(radii[k], 1)} cm (misses)`, emphasis: k === 0 })),
        { label: "Ions counted", value: shown.reduce((a, b) => a + b, 0) ? shown.join(" : ") : reduce ? "expected heights shown" : "press Fire ions" },
        ...(radii.length > 1 ? [{ label: "Spread of the spots", value: `${fmt(sep, 1)} mm` }] : []),
      ]}
      assumptions={[
        "Each atom is ionized to a 1+ ion, accelerated through V (so ½mv² = qV), then bent by the magnetic field into a semicircle of radius r = mv/(qB) = √(2mV/q)/B.",
        "Heavier ions have more momentum and bend less, so each isotope lands at its own spot; the number of ions at each spot gives its abundance.",
        "Real instruments usually scan B or V to sweep each mass onto one fixed detector; this sketch uses a long detector plate instead. Ions travel in a vacuum.",
      ]}
    />
  );
}
