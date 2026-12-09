// Group c3: electromagnetic spectrum regions, the molecular transitions they cause, and photon energies.
import { useRef, useState } from "react";
import { fmt, num, scale, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { opt, PlayPause, sci, Select, W } from "./c3-common";

export const H_PLANCK = 6.626e-34, C_LIGHT = 2.998e8, N_A = 6.022e23;

/** Photon energy for a wavelength in metres: joules per photon, kJ per mole, frequency in Hz. */
export function photon(lambda: number) {
  const J = (H_PLANCK * C_LIGHT) / lambda;
  return { J, kJmol: (J * N_A) / 1000, nu: C_LIGHT / lambda };
}

export type Region = "X-ray" | "ultraviolet" | "visible" | "infrared" | "microwave";
export function region(lambda: number): Region {
  if (lambda < 10e-9) return "X-ray";
  if (lambda < 400e-9) return "ultraviolet";
  if (lambda <= 700e-9) return "visible";
  if (lambda < 1e-3) return "infrared";
  return "microwave";
}
const EFFECT: Record<Region, string> = {
  "X-ray": "ionizes atoms (removes inner electrons)",
  ultraviolet: "electronic transitions; can break bonds",
  visible: "electronic transitions (valence electrons)",
  infrared: "molecular vibrations (bond stretching and bending)",
  microwave: "molecular rotations",
};

export const BOND_E: Record<string, { name: string; D: number }> = {
  ClCl: { name: "Cl–Cl", D: 242 },
  CC: { name: "C–C", D: 347 },
  CH: { name: "C–H", D: 413 },
  OH: { name: "O–H", D: 463 },
  OO: { name: "O=O", D: 498 },
  NN: { name: "N≡N", D: 945 },
};

/** Approximate visible colour for a wavelength in nm. */
function visColor(nm: number) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
}

const lamText = (l: number) => l >= 1e-3 ? `${fmt(l * 1000, l >= 0.01 ? 0 : 1)} mm` : l >= 1e-6 ? `${fmt(l * 1e6, l >= 1e-5 ? 0 : 1)} µm` : `${fmt(l * 1e9, l >= 1e-8 ? 0 : 2)} nm`;

export function EmSpectroscopy({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const init = { logL: num(params, "logLambda", Math.log10(254e-9), -10, 0), bond: opt(params, "bond", Object.keys(BOND_E), "CC") };
  const [logL, setLogL] = useState(init.logL);
  const [bond, setBond] = useState(init.bond);
  const [running, setRunning] = useState(!reduce);
  const t = useRef(0);
  const [, tick] = useState(0);
  useAnimation(running, (dt) => { t.current += dt; tick((k) => k + 1); });
  const lambda = 10 ** logL;
  const ph = photon(lambda);
  const reg = region(lambda);
  const D = BOND_E[bond].D;
  const breaks = ph.kJmol >= D;
  const H = 290;
  const sx = scale(-10, 0, 20, W - 20);
  const bands: { from: number; to: number; name: string; color: string }[] = [
    { from: -10, to: -8, name: "X-ray", color: "var(--math)" },
    { from: -8, to: Math.log10(400e-9), name: "UV", color: "var(--math)" },
    { from: Math.log10(400e-9), to: Math.log10(700e-9), name: "vis", color: "url(#c3vis)" },
    { from: Math.log10(700e-9), to: -3, name: "infrared", color: "var(--danger)" },
    { from: -3, to: 0, name: "microwave", color: "var(--physics)" },
  ];
  // wave: wavelength on screen grows with log λ so students see the trend
  const waveLen = 10 + ((logL + 10) / 10) * 110;
  const wavePath = Array.from({ length: 121 }, (_, i) => { const x = 20 + i * 2.2; return `${i ? "L" : "M"}${x.toFixed(1)},${(130 + 18 * Math.sin((2 * Math.PI * (x - 20)) / waveLen - t.current * 6)).toFixed(1)}`; }).join("");
  const waveColor = reg === "visible" ? visColor(lambda * 1e9) : "var(--muted)";
  // molecule
  const mx = 380, my = 130, time = t.current;
  let angle = 0, stretch = 0, glow = 0, apart = 0;
  if (reg === "microwave") angle = (time * 90) % 360;
  if (reg === "infrared") stretch = 8 * Math.sin(time * 14);
  if (reg === "visible" || reg === "ultraviolet") glow = 0.5 + 0.5 * Math.sin(time * 5);
  if (breaks) apart = Math.min(40, ((time * 30) % 60));
  const half = 26 + stretch / 2 + apart;
  // energy comparison bar (log scale kJ/mol)
  const ex = scale(-4, 6, 40, W - 20);
  const eLog = Math.log10(ph.kJmol);
  return (
    <SimShell
      subject="chemistry"
      title="Spectroscopy and photon energy"
      onReset={() => { setLogL(init.logL); setBond(init.bond); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${lamText(lambda)} ${reg} light: ${sci(ph.J, 3)} J per photon, ${sci(ph.kJmol, 3)} kJ/mol. It causes ${EFFECT[reg]}. ${breaks ? "Enough" : "Not enough"} energy to break a ${BOND_E[bond].name} bond (${D} kJ/mol).`} className="block h-auto w-full select-none">
          <defs>
            <linearGradient id="c3vis" x1="0" x2="1">{[400, 450, 500, 550, 600, 650, 700].map((n, i) => <stop key={n} offset={i / 6} stopColor={visColor(n)} />)}</linearGradient>
          </defs>
          {bands.map((b) => (
            <g key={b.name}>
              <rect x={sx(b.from)} y={30} width={sx(b.to) - sx(b.from)} height={18} fill={b.color} opacity={b.name === "vis" ? 1 : 0.3} />
              <text x={(sx(b.from) + sx(b.to)) / 2} y={22} textAnchor="middle" fontSize="12" fill="var(--muted)">{b.name}</text>
            </g>
          ))}
          {[-10, -8, -6, -4, -2, 0].map((k) => <text key={k} x={sx(k)} y={64} textAnchor="middle" fontSize="10" fill="var(--muted)">{lamText(10 ** k)}</text>)}
          <line x1={sx(logL)} x2={sx(logL)} y1={26} y2={52} stroke="var(--ink)" strokeWidth={3} />
          <text x={W - 20} y={88} textAnchor="end" fontSize="11" fill="var(--muted)">← higher energy · longer wavelength →</text>
          <path d={wavePath} fill="none" stroke={waveColor} strokeWidth={2.5} />
          <text x={20} y={170} fontSize="11" fill="var(--muted)">wave drawn with a log-scaled wavelength</text>
          {/* molecule */}
          <g transform={`rotate(${angle} ${mx} ${my})`}>
            {!breaks && <line x1={mx - half} y1={my} x2={mx + half} y2={my} stroke="var(--ink)" strokeOpacity={0.6} strokeWidth={5} />}
            <circle cx={mx - half} cy={my} r={17} fill="var(--physics)" />
            <circle cx={mx + half} cy={my} r={17} fill="var(--chem)" />
            {glow > 0 && !breaks && <ellipse cx={mx} cy={my} rx={half + 26} ry={28} fill="none" stroke="var(--warning)" strokeWidth={2} opacity={glow} />}
          </g>
          <text x={mx} y={my + 50} textAnchor="middle" fontSize="12" fontWeight={700} fill="var(--ink)">{breaks ? (reg === "X-ray" ? "ionized; bond breaks" : "bond breaks") : reg === "microwave" ? "rotates" : reg === "infrared" ? "vibrates" : reg === "X-ray" ? "ionized" : "electron excited"}</text>
          {/* energy comparison */}
          <line x1={ex(-4)} x2={ex(6)} y1={232} y2={232} stroke="var(--line)" strokeWidth={8} strokeLinecap="round" />
          <line x1={ex(-4)} x2={ex(Math.max(-4, Math.min(6, eLog)))} y1={232} y2={232} stroke={breaks ? "var(--danger)" : "var(--chem)"} strokeWidth={8} strokeLinecap="round" />
          <line x1={ex(Math.log10(D))} x2={ex(Math.log10(D))} y1={220} y2={246} stroke="var(--ink)" strokeWidth={2} />
          <text x={ex(Math.log10(D))} y={214} textAnchor="middle" fontSize="11" fill="var(--ink)">{BOND_E[bond].name} {D}</text>
          {[-4, -2, 0, 2, 4, 6].map((k) => <text key={k} x={ex(k)} y={262} textAnchor="middle" fontSize="10" fill="var(--muted)">10{k === 0 ? "⁰" : k > 0 ? ["", "¹", "²", "³", "⁴", "⁵", "⁶"][k] : ["", "⁻¹", "⁻²", "⁻³", "⁻⁴"][-k]}</text>)}
          <text x={(ex(-4) + ex(6)) / 2} y={280} textAnchor="middle" fontSize="11" fill="var(--muted)">photon energy, kJ per mole of photons (log scale)</text>
        </svg>
      }
      controls={
        <>
          <Slider label="Wavelength" value={logL} min={-10} max={0} step={0.01} format={(v) => lamText(10 ** v)} onChange={setLogL} />
          <Select label="Compare with bond" value={bond} options={Object.entries(BOND_E).map(([k, v]) => ({ value: k, label: `${v.name} (${v.D} kJ/mol)` }))} onChange={setBond} />
          <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
        </>
      }
      readouts={[
        { label: "Region", value: reg, emphasis: true },
        { label: "What it does", value: EFFECT[reg] },
        { label: "E per photon = hc/λ", value: `${sci(ph.J, 3)} J` },
        { label: "E per mole of photons", value: `${sci(ph.kJmol, 3)} kJ/mol` },
        { label: "Frequency ν = c/λ", value: `${sci(ph.nu, 3)} Hz` },
        { label: `Breaks ${BOND_E[bond].name}?`, value: breaks ? "yes: photon energy ≥ bond energy" : "no" },
      ]}
      assumptions={[
        "E = hc/λ with h = 6.626 × 10⁻³⁴ J·s and c = 2.998 × 10⁸ m/s; per mole, multiply by 6.022 × 10²³.",
        "Region boundaries are approximate: X-ray below 10 nm, UV 10–400 nm, visible 400–700 nm, infrared 700 nm–1 mm, microwave 1 mm–1 m.",
        "Bond breaking is judged by comparing one photon's energy with the average bond energy per molecule; real photodissociation also needs the molecule to absorb at that wavelength.",
        "Animations are qualitative: rotation, vibration, electron excitation and bond breaking are not to scale.",
      ]}
    />
  );
}
