// Group p3 light and quantum simulations: the electromagnetic spectrum, blackbody radiation,
// the photoelectric effect, Compton scattering and matter waves through a double slit.

import { useMemo, useRef, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { ArrowDef, C_LIGHT, EV, evStr, freqStr, H_PLANCK, HC_EV_NM, K_B, lengthStr, PlayButton, rng, sci, spectrumColor, W, wavelengthColor } from "./p3-common";

// ---------------------------------------------------------------------------
// Electromagnetic spectrum explorer
// ---------------------------------------------------------------------------

export const EM_REGIONS = [
  { name: "Gamma rays", short: "gamma", from: -Infinity, to: 1e-11, color: "var(--math)", example: "radioactive nuclei, cancer therapy" },
  { name: "X-rays", short: "X-ray", from: 1e-11, to: 1e-8, color: "var(--primary)", example: "medical and dental imaging" },
  { name: "Ultraviolet", short: "UV", from: 1e-8, to: 4e-7, color: "var(--physics)", example: "sunburn, black lights, sterilizing" },
  { name: "Visible light", short: "visible", from: 4e-7, to: 7e-7, color: "var(--success)", example: "what your eyes detect" },
  { name: "Infrared", short: "IR", from: 7e-7, to: 1e-3, color: "var(--danger)", example: "heat lamps, TV remotes, thermal cameras" },
  { name: "Microwaves", short: "microwave", from: 1e-3, to: 1, color: "var(--chem)", example: "Wi-Fi, phones, microwave ovens, radar" },
  { name: "Radio waves", short: "radio", from: 1, to: Infinity, color: "var(--warning)", example: "AM/FM radio, TV broadcasts" },
];

/** Region, frequency and photon energy for a wavelength in metres. */
export function emPhoton(lambda: number) {
  const f = C_LIGHT / lambda;
  const J = H_PLANCK * f;
  const region = EM_REGIONS.find((r) => lambda >= r.from && lambda < r.to) ?? EM_REGIONS[0];
  return { f, J, eV: J / EV, region };
}

const EM_PRESETS: { label: string; lambda: number }[] = [
  { label: "FM radio (100 MHz)", lambda: C_LIGHT / 1e8 },
  { label: "Wi-Fi (2.4 GHz)", lambda: C_LIGHT / 2.4e9 },
  { label: "TV remote (940 nm)", lambda: 940e-9 },
  { label: "Red (650 nm)", lambda: 650e-9 },
  { label: "Green (550 nm)", lambda: 550e-9 },
  { label: "UV-B (300 nm)", lambda: 300e-9 },
  { label: "X-ray (0.1 nm)", lambda: 1e-10 },
  { label: "Gamma (1 pm)", lambda: 1e-12 },
];

type EmMode = "wavelength" | "frequency" | "energy";
const LOG_HC_EVM = Math.log10(HC_EV_NM * 1e-9);
const LOG_C = Math.log10(C_LIGHT);

export function EMSpectrum({ params }: SimProps) {
  const [logL, setLogL] = useState(num(params, "logLambda", Math.log10(550e-9), -12.5, 3.5));
  const [mode, setMode] = useState<EmMode>("wavelength");
  const lambda = Math.pow(10, logL);
  const p = emPhoton(lambda);
  const H = 290;
  const bx = scale(-12.5, 3.5, 16, W - 16);
  const bandY = 126, bandH = 30;
  const visColor = wavelengthColor(lambda * 1e9);
  // Drawn wave: wavelength on screen grows with the log of the real wavelength (not to scale).
  const pxL = 10 + ((logL + 12.5) / 16) * 150;
  const wave = Array.from({ length: 241 }, (_, i) => { const x = 16 + (i * (W - 32)) / 240; return `${i ? "L" : "M"}${x.toFixed(1)},${(54 + 26 * Math.sin((2 * Math.PI * (x - 16)) / pxL)).toFixed(1)}`; }).join("");
  const slider = mode === "wavelength"
    ? { label: "Wavelength", value: logL, min: -12.5, max: 3.5, set: setLogL, show: lengthStr(lambda) }
    : mode === "frequency"
      ? { label: "Frequency", value: LOG_C - logL, min: LOG_C - 3.5, max: LOG_C + 12.5, set: (v: number) => setLogL(LOG_C - v), show: freqStr(p.f) }
      : { label: "Photon energy", value: LOG_HC_EVM - logL, min: LOG_HC_EVM - 3.5, max: LOG_HC_EVM + 12.5, set: (v: number) => setLogL(LOG_HC_EVM - v), show: evStr(p.eV) };
  const vx = scale(380, 750, 60, W - 60);
  return (
    <SimShell
      subject="physics"
      title="The electromagnetic spectrum"
      onReset={() => { setLogL(Math.log10(550e-9)); setMode("wavelength"); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${p.region.name}: wavelength ${lengthStr(lambda)}, frequency ${freqStr(p.f)}, photon energy ${evStr(p.eV)}.`} className="block h-auto w-full select-none">
          <defs>
            <linearGradient id="em-rainbow" x1="0" x2="1">
              {Array.from({ length: 16 }, (_, i) => { const l = 380 + (i * 370) / 15; return <stop key={i} offset={i / 15} stopColor={wavelengthColor(l) ?? "#000"} />; })}
            </linearGradient>
          </defs>
          <path d={wave} fill="none" stroke={visColor ?? "var(--physics)"} strokeWidth={2.5} />
          <text x={W - 16} y={16} textAnchor="end" fontSize="11" fill="var(--muted)">wave drawing not to scale</text>
          {EM_REGIONS.map((r) => {
            const x0 = bx(Math.max(-12.5, Math.log10(r.from))), x1 = bx(Math.min(3.5, Math.log10(r.to)));
            return (
              <g key={r.name}>
                {r.short === "visible" ? <rect x={x0} y={bandY} width={x1 - x0} height={bandH} fill="url(#em-rainbow)" /> : <rect x={x0} y={bandY} width={x1 - x0} height={bandH} fill={r.color} opacity={r === p.region ? 0.55 : 0.22} />}
                <text x={(x0 + x1) / 2} y={bandY - 6} textAnchor="middle" fontSize="10" fontWeight={r === p.region ? 700 : 400} fill={r === p.region ? "var(--ink)" : "var(--muted)"}>{r.short === "visible" ? "" : r.short}</text>
              </g>
            );
          })}
          <text x={bx(Math.log10(5.5e-7))} y={bandY + bandH + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">visible</text>
          {[-12, -9, -6, -3, 0, 3].map((e) => (
            <g key={e}>
              <line x1={bx(e)} y1={bandY + bandH} x2={bx(e)} y2={bandY + bandH + 4} stroke="var(--muted)" />
              <text x={bx(e)} y={bandY + bandH + 28} textAnchor="middle" fontSize="10" fill="var(--muted)">{["1 pm", "1 nm", "1 μm", "1 mm", "1 m", "1 km"][(e + 12) / 3]}</text>
            </g>
          ))}
          <text x={16} y={bandY + bandH + 44} fontSize="10" fill="var(--muted)">← shorter wavelength, higher frequency, more energy per photon</text>
          <path d={`M${bx(logL)},${bandY - 2} l-7,-12 h14 z`} fill="var(--ink)" />
          <line x1={bx(logL)} y1={bandY} x2={bx(logL)} y2={bandY + bandH} stroke="var(--ink)" strokeWidth={2} />
          <text x={W / 2} y={232} textAnchor="middle" fontSize="11" fill="var(--muted)">visible light, zoomed in</text>
          <rect x={vx(380)} y={240} width={vx(750) - vx(380)} height={18} fill="url(#em-rainbow)" />
          {[400, 500, 600, 700].map((v) => <text key={v} x={vx(v)} y={274} textAnchor="middle" fontSize="10" fill="var(--muted)">{v} nm</text>)}
          {lambda * 1e9 >= 380 && lambda * 1e9 <= 750 && <path d={`M${vx(lambda * 1e9)},238 l-6,-9 h12 z`} fill="var(--ink)" />}
        </svg>
      }
      controls={
        <>
          <Segmented label="Set the" value={mode} options={[{ value: "wavelength", label: "Wavelength" }, { value: "frequency", label: "Frequency" }, { value: "energy", label: "Energy" }]} onChange={setMode} />
          <Slider label={slider.label} value={slider.value} min={slider.min} max={slider.max} step={0.01} onChange={slider.set} format={() => slider.show} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Examples">
            {EM_PRESETS.map((e) => (
              <button key={e.label} type="button" onClick={() => setLogL(Math.log10(e.lambda))} className="min-h-7 rounded-md bg-sunken px-2 py-1 text-xs font-semibold text-muted hover:text-ink">{e.label}</button>
            ))}
          </div>
        </>
      }
      readouts={[
        { label: "Region", value: p.region.name, emphasis: true },
        { label: "Wavelength λ", value: lengthStr(lambda) },
        { label: "Frequency f = c/λ", value: freqStr(p.f) },
        { label: "Photon energy E = hf", value: `${evStr(p.eV)} (${sci(p.J, 3)} J)` },
      ]}
      footer={<p className="text-sm text-muted">Used for: {p.region.example}.</p>}
      assumptions={[
        "All electromagnetic waves travel at c = 3.00 × 10⁸ m/s in vacuum, so f = c/λ; each photon carries E = hf = hc/λ.",
        "Region boundaries are conventions, not sharp physical edges; neighbouring bands overlap (for example, X-rays and gamma rays are named by their source).",
        "The spectrum bar uses a logarithmic scale: each tick is a factor of 1000 in wavelength. The visible band is tiny on it, so it is also shown zoomed in.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Blackbody radiation
// ---------------------------------------------------------------------------

export const WIEN_B = 2.897771955e-3;
const SIGMA = 5.670374419e-8;

/** Planck spectral radiance B_λ(λ, T) in W·sr⁻¹·m⁻³ (λ in metres). */
export function planck(lambda: number, T: number) {
  const x = (H_PLANCK * C_LIGHT) / (lambda * K_B * T);
  if (x > 700) return 0;
  return (2 * H_PLANCK * C_LIGHT * C_LIGHT) / Math.pow(lambda, 5) / Math.expm1(x);
}

export function Blackbody({ params }: SimProps) {
  const [T, setT] = useState(num(params, "temperature", 5800, 300, 10000));
  const [classical, setClassical] = useState(params?.classical === true);
  const peak = WIEN_B / T; // m
  const peakNm = peak * 1e9;
  const xMaxNm = Math.max(2000, Math.ceil((peakNm * 4.5) / 1000) * 1000);
  const H = 290;
  const gx = scale(0, xMaxNm, 46, W - 14), gy = scale(0, 1, 236, 34);
  const Bpeak = planck(peak, T);
  const curveOf = (fn: (l: number) => number) => Array.from({ length: 201 }, (_, i) => { const l = (xMaxNm * (i + 0.5)) / 200; const v = Math.min(1.5, fn(l * 1e-9) / Bpeak); return `${i ? "L" : "M"}${gx(l).toFixed(1)},${gy(v).toFixed(1)}`; }).join("");
  const curve = curveOf((l) => planck(l, T));
  const sun = curveOf((l) => planck(l, 5800));
  const rj = curveOf((l) => (2 * C_LIGHT * K_B * T) / Math.pow(l, 4));
  const fill = `${curve} L${gx(xMaxNm)},${gy(0)} L${gx(0)},${gy(0)} Z`;
  const glow = spectrumColor((l) => planck(l * 1e-9, T) / Math.max(1e-300, planck(560e-9, T)));
  const visibleShare = useMemo(() => {
    let vis = 0;
    for (let l = 380; l <= 750; l += 2) vis += planck(l * 1e-9, T) * 2e-9;
    return (vis * Math.PI) / (SIGMA * T ** 4);
  }, [T]);
  const region = emPhoton(peak).region.name;
  return (
    <SimShell
      subject="physics"
      title="Blackbody radiation and Wien's law"
      onReset={() => { setT(5800); setClassical(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A blackbody at ${fmt(T, 0)} K peaks at ${lengthStr(peak)} (${region}) and radiates ${sci(SIGMA * T ** 4, 3)} W/m².`} className="block h-auto w-full select-none">
          <defs>
            <clipPath id="bb-clip"><rect x={46} y={20} width={W - 60} height={216} /></clipPath>
            <linearGradient id="bb-rainbow" x1="0" x2="1">
              {Array.from({ length: 12 }, (_, i) => { const l = 380 + (i * 370) / 11; return <stop key={i} offset={i / 11} stopColor={wavelengthColor(l) ?? "#000"} />; })}
            </linearGradient>
          </defs>
          <rect x={gx(380)} y={gy(0)} width={Math.max(2, gx(750) - gx(380))} height={8} fill="url(#bb-rainbow)" />
          <rect x={gx(380)} y={gy(1.05)} width={Math.max(2, gx(750) - gx(380))} height={gy(0) - gy(1.05)} fill="var(--success)" opacity={0.07} />
          <g clipPath="url(#bb-clip)">
            <path d={fill} fill="var(--chem)" opacity={0.18} />
            {T !== 5800 && <path d={sun} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="5 4" />}
            {classical && <path d={rj} fill="none" stroke="var(--danger)" strokeWidth={2} strokeDasharray="2 3" />}
            <path d={curve} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          </g>
          <line x1={gx(peakNm)} y1={gy(0)} x2={gx(peakNm)} y2={gy(1)} stroke="var(--ink)" strokeDasharray="3 3" />
          <text x={Math.min(W - 60, gx(peakNm) + 4)} y={gy(1) - 4} fontSize="11" fill="var(--ink)">λ_max = {lengthStr(peak)}</text>
          <line x1={gx(0)} y1={gy(0)} x2={gx(xMaxNm)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(1.05)} stroke="var(--muted)" />
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <text key={f} x={gx(xMaxNm * f)} y={gy(0) + 22} textAnchor="middle" fontSize="10" fill="var(--muted)">{fmt((xMaxNm * f) / (xMaxNm >= 10000 ? 1000 : 1), 0)}</text>)}
          <text x={gx(xMaxNm / 2)} y={gy(0) + 38} textAnchor="middle" fontSize="11" fill="var(--muted)">wavelength ({xMaxNm >= 10000 ? "μm" : "nm"})</text>
          <text x={14} y={gy(0.5)} fontSize="11" fill="var(--muted)" transform={`rotate(-90 14 ${gy(0.5)})`} textAnchor="middle">brightness (peak = 1)</text>
          <circle cx={W - 34} cy={42} r={16} fill={glow} stroke="var(--line)" />
          <text x={W - 56} y={46} textAnchor="end" fontSize="11" fill="var(--muted)">visible glow</text>
          {T !== 5800 && <text x={W - 56} y={64} textAnchor="end" fontSize="10" fill="var(--muted)">dashed: the Sun (5800 K), same scale</text>}
        </svg>
      }
      controls={
        <>
          <Slider label="Temperature" value={T} min={300} max={10000} step={10} unit="K" onChange={setT} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Examples">
            {[["Person", 310], ["Stove element", 1000], ["Light bulb", 2800], ["Sun", 5800], ["Blue star", 10000]].map(([n, v]) => (
              <button key={n} type="button" onClick={() => setT(v as number)} className="min-h-7 rounded-md bg-sunken px-2 py-1 text-xs font-semibold text-muted hover:text-ink">{n} ({v} K)</button>
            ))}
          </div>
          <label className="flex min-h-6 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="size-4" checked={classical} onChange={(e) => setClassical(e.target.checked)} />
            Show the classical prediction
          </label>
        </>
      }
      readouts={[
        { label: "Peak wavelength (Wien)", value: lengthStr(peak), emphasis: true },
        { label: "Peak is in the", value: region },
        { label: "Power radiated σT⁴", value: `${sci(SIGMA * T ** 4, 3)} W/m²` },
        { label: "Share that is visible", value: `${fmt(visibleShare * 100, visibleShare < 0.01 ? 3 : 1)}%` },
      ]}
      assumptions={[
        "An ideal blackbody, described by Planck's law B(λ, T) = (2hc²/λ⁵)/(e^(hc/λkT) − 1).",
        "Wien's law λ_max T = 2.898 × 10⁻³ m·K gives the peak; the Stefan–Boltzmann law gives total power per area σT⁴ (σ = 5.67 × 10⁻⁸ W/(m²·K⁴)).",
        "Each curve is scaled so its own peak is 1; the dashed Sun curve uses the same scale, so a hotter body's Sun curve looks small.",
        "The classical (Rayleigh–Jeans) prediction 2ckT/λ⁴ grows without limit at short wavelengths: the 'ultraviolet catastrophe' that Planck's quanta fixed.",
        "The glow colour shows the hue only; very cool objects actually glow far too faintly to see.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Photoelectric effect
// ---------------------------------------------------------------------------

export const METALS = { sodium: { name: "Sodium", phi: 2.28 }, potassium: { name: "Potassium", phi: 2.3 }, zinc: { name: "Zinc", phi: 4.3 }, copper: { name: "Copper", phi: 4.7 } } as const;
type Metal = keyof typeof METALS;

/** Photon energy, maximum kinetic energy, stopping voltage and threshold for light of wavelength λ (nm) on a metal with work function φ (eV). */
export function photoelectric(lambdaNm: number, phi: number) {
  const E = HC_EV_NM / lambdaNm;
  const K = E - phi;
  return { E, f: C_LIGHT / (lambdaNm * 1e-9), Kmax: Math.max(0, K), ejects: K > 0, stopping: Math.max(0, K), thresholdNm: HC_EV_NM / phi, thresholdHz: (phi * EV) / H_PLANCK };
}

type Photon = { x: number; y: number; vx: number; vy: number };
type Electron = { x: number; v: number; y: number };

export function Photoelectric({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const initMetal = (typeof params?.metal === "string" && params.metal in METALS ? params.metal : "sodium") as Metal;
  const [metal, setMetal] = useState<Metal>(initMetal);
  const [lnm, setL] = useState(num(params, "wavelength", 400, 100, 800));
  const [inten, setInten] = useState(num(params, "intensity", 50, 0, 100));
  const [V, setV] = useState(num(params, "voltage", 0, 0, 6));
  const [running, setRunning] = useState(!reduce);
  const [, setFrame] = useState(0);
  const sim = useRef({ photons: [] as Photon[], electrons: [] as Electron[], acc: 0, hits: [] as number[], t: 0, rand: rng(11) });
  const phi = METALS[metal].phi;
  const pe = photoelectric(lnm, phi);
  const fraction = pe.ejects ? Math.max(0, 1 - V / pe.Kmax) : 0;
  const current = (inten / 100) * fraction;
  const H = 360;
  const lamp = { x: 40, y: 30 }, cathX = 150, anodeX = 360, tubeY0 = 56, tubeY1 = 146;
  const S = 115, D = anodeX - cathX;
  useAnimation(running, (dt) => {
    const s = sim.current;
    s.t += dt;
    s.acc += dt * inten * 0.16;
    while (s.acc >= 1) {
      s.acc -= 1;
      const ty = tubeY0 + 12 + s.rand() * (tubeY1 - tubeY0 - 24);
      const tx = cathX - 2, T0 = 0.55;
      s.photons.push({ x: lamp.x, y: lamp.y, vx: (tx - lamp.x) / T0, vy: (ty - lamp.y) / T0 });
    }
    const keep: Photon[] = [];
    for (const p of s.photons) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x >= cathX - 4) {
        if (pe.ejects) { const K0 = s.rand() * pe.Kmax; s.electrons.push({ x: cathX + 4, y: p.y, v: Math.max(25, S * Math.sqrt(K0)) }); }
      } else keep.push(p);
    }
    s.photons = keep;
    const a = (S * S * V) / (2 * D);
    s.electrons = s.electrons.filter((e) => {
      e.v -= a * dt; e.x += e.v * dt;
      if (e.x >= anodeX - 4) { s.hits.push(s.t); return false; }
      return e.x > cathX + 2;
    });
    s.hits = s.hits.filter((h) => s.t - h < 2);
    setFrame((f) => (f + 1) % 1000000);
  });
  const s = sim.current;
  const color = wavelengthColor(lnm);
  const beam = color ?? (lnm < 380 ? "var(--math)" : "var(--danger)");
  // Kmax vs frequency graph, frequency in 10¹⁴ Hz
  const gx = scale(0, 32, 46, W - 14), gy = scale(-5, 10, 344, 226);
  const fLine = (phiV: number) => { const f0 = (phiV * EV) / H_PLANCK / 1e14; const k = (f: number) => (H_PLANCK * f * 1e14) / EV - phiV; return `M${gx(0)},${gy(k(0))} L${gx(32)},${gy(k(32))}` + ` M${gx(f0)},${gy(0)}`; };
  const fNow = pe.f / 1e14;
  const reset = () => { setMetal("sodium"); setL(400); setInten(50); setV(0); sim.current = { photons: [], electrons: [], acc: 0, hits: [], t: 0, rand: rng(11) }; setRunning(!reduce); };
  return (
    <SimShell
      subject="physics"
      title="The photoelectric effect"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(lnm, 0)} nm light (${fmt(pe.E, 2)} eV photons) at ${fmt(inten, 0)}% intensity on ${METALS[metal].name} (work function ${fmt(phi, 2)} eV). ${pe.ejects ? `Electrons leave with up to ${fmt(pe.Kmax, 2)} eV; stopping voltage ${fmt(pe.stopping, 2)} V; with ${fmt(V, 1)} V applied the current is ${fmt(current * 100, 0)}% of full.` : "No electrons are ejected: the photons have less energy than the work function."}`} className="block h-auto w-full select-none">
          <defs><ArrowDef id="pe-arrow" color="var(--muted)" /></defs>
          <rect x={cathX - 30} y={tubeY0 - 18} width={anodeX - cathX + 60} height={tubeY1 - tubeY0 + 36} rx={40} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.5} />
          <rect x={cathX - 8} y={tubeY0} width={8} height={tubeY1 - tubeY0} fill="var(--muted)" />
          <rect x={anodeX} y={tubeY0} width={8} height={tubeY1 - tubeY0} fill="var(--muted)" />
          <text x={cathX - 4} y={tubeY1 + 32} textAnchor="middle" fontSize="11" fill="var(--muted)">{METALS[metal].name}</text>
          <text x={anodeX + 4} y={tubeY1 + 32} textAnchor="middle" fontSize="11" fill="var(--muted)">collector</text>
          <circle cx={lamp.x} cy={lamp.y} r={14} fill={beam} opacity={0.25 + 0.75 * (inten / 100)} stroke="var(--muted)" />
          {inten > 0 && <polygon points={`${lamp.x},${lamp.y - 6} ${lamp.x},${lamp.y + 6} ${cathX - 8},${tubeY1 - 6} ${cathX - 8},${tubeY0 + 6}`} fill={beam} opacity={0.06 + 0.12 * (inten / 100)} />}
          {s.photons.map((p, i) => <circle key={`p${i}`} cx={p.x} cy={p.y} r={3} fill={beam} />)}
          {s.electrons.map((e, i) => <circle key={`e${i}`} cx={e.x} cy={e.y} r={3.5} fill="var(--physics)" stroke="var(--surface)" strokeWidth={0.8} />)}
          {!running && pe.ejects && inten > 0 && <line x1={cathX + 8} y1={(tubeY0 + tubeY1) / 2} x2={cathX + 8 + Math.max(10, (anodeX - cathX - 20) * Math.min(1, pe.Kmax > 0 ? Math.min(1, (pe.Kmax / Math.max(V, 1e-9)) * 0.5) : 0))} y2={(tubeY0 + tubeY1) / 2} stroke="var(--physics)" strokeWidth={3} markerEnd="url(#pe-arrow)" />}
          <path d={`M${cathX - 4},${tubeY1 + 38} V${tubeY1 + 54} H${anodeX + 4} V${tubeY1 + 38}`} fill="none" stroke="var(--muted)" strokeWidth={1.5} />
          <rect x={(cathX + anodeX) / 2 - 56} y={tubeY1 + 44} width={112} height={20} rx={4} fill="var(--surface)" stroke="var(--muted)" />
          <text x={(cathX + anodeX) / 2} y={tubeY1 + 58} textAnchor="middle" fontSize="11" fill="var(--ink)">{fmt(V, 1)} V opposing · I {fmt(current * 100, 0)}%</text>
          {/* Kmax vs f */}
          <line x1={gx(0)} y1={gy(0)} x2={gx(32)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(-5)} x2={gx(0)} y2={gy(10)} stroke="var(--muted)" />
          {[0, 10, 20, 30].map((v) => <text key={v} x={gx(v)} y={gy(0) + 13} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}</text>)}
          {[-5, 0, 5, 10].map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}</text>)}
          <text x={gx(31)} y={gy(0) - 5} textAnchor="end" fontSize="10" fill="var(--muted)">f (10¹⁴ Hz)</text>
          <text x={gx(0) + 6} y={gy(10) + 4} fontSize="10" fill="var(--muted)">K_max (eV)</text>
          {(Object.keys(METALS) as Metal[]).filter((m) => m !== metal).map((m) => <path key={m} d={fLine(METALS[m].phi)} stroke="var(--line)" strokeWidth={1.5} fill="none" />)}
          <path d={fLine(phi)} stroke="var(--physics)" strokeWidth={2} fill="none" strokeDasharray="0" />
          <circle cx={gx(pe.thresholdHz / 1e14)} cy={gy(0)} r={4} fill="var(--surface)" stroke="var(--physics)" strokeWidth={2} />
          <circle cx={gx(fNow)} cy={gy(pe.E - phi)} r={5} fill={pe.ejects ? "var(--chem)" : "var(--muted)"} />
        </svg>
      }
      controls={
        <>
          <Segmented label="Metal" value={metal} options={(Object.keys(METALS) as Metal[]).map((m) => ({ value: m, label: `${METALS[m].name} ${METALS[m].phi}` }))} onChange={setMetal} />
          <Slider label="Wavelength" value={lnm} min={100} max={800} step={5} unit="nm" onChange={setL} />
          <Slider label="Brightness (intensity)" value={inten} min={0} max={100} step={5} unit="%" onChange={setInten} />
          <Slider label="Opposing voltage" value={V} min={0} max={6} step={0.05} unit="V" onChange={setV} />
          <PlayButton running={running} onToggle={() => setRunning((r) => !r)} />
        </>
      }
      readouts={[
        { label: "Photon energy hf", value: `${fmt(pe.E, 2)} eV` },
        { label: "Max kinetic energy", value: pe.ejects ? `${fmt(pe.Kmax, 2)} eV` : "no electrons", emphasis: true },
        { label: "Stopping voltage", value: pe.ejects ? `${fmt(pe.stopping, 2)} V` : "—" },
        { label: "Threshold", value: `${fmt(pe.thresholdNm, 0)} nm (${fmt(pe.thresholdHz / 1e14, 2)} × 10¹⁴ Hz)` },
      ]}
      assumptions={[
        "One photon (E = hf = hc/λ, hc ≈ 1240 eV·nm) gives all its energy to one electron; K_max = hf − φ. Below the threshold no electrons leave, however bright the light.",
        "Brightness sets how many photons arrive per second, so it changes the number of electrons (the current), not their maximum energy.",
        "Ejected electrons are given kinetic energies spread evenly from 0 to K_max, so the current falls linearly to zero at the stopping voltage V₀ = K_max/e. Real curves are smoother.",
        "Graph: K_max against frequency for each metal. Every line has slope h; it crosses zero at the metal's threshold frequency. Work functions are typical textbook values.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Compton scattering
// ---------------------------------------------------------------------------

export const COMPTON_PM = 2.42631;

/** Compton shift for an incoming wavelength (pm) scattered through θ degrees: Δλ, λ′, photon energies (keV), electron kinetic energy (keV) and recoil angle (degrees below the axis). */
export function compton(lambdaPm: number, thetaDeg: number) {
  const th = (thetaDeg * Math.PI) / 180;
  const shift = COMPTON_PM * (1 - Math.cos(th));
  const out = lambdaPm + shift;
  const Ein = HC_EV_NM / lambdaPm; // eV·nm / pm = keV
  const Eout = HC_EV_NM / out;
  const px = 1 / lambdaPm - Math.cos(th) / out, py = Math.sin(th) / out;
  const phi = shift < 1e-9 ? null : (Math.atan2(py, px) * 180) / Math.PI;
  return { shift, out, Ein, Eout, Ke: Ein - Eout, phi };
}

export function ComptonScattering({ params }: SimProps) {
  const [lam, setLam] = useState(num(params, "wavelength", 71, 2, 100));
  const [theta, setTheta] = useState(num(params, "angle", 90, 0, 180));
  const c = compton(lam, theta);
  const H = 320, ex = 230, ey = 110;
  const k = 22 / lam; // px per pm, so the incoming wave is drawn 22 px long per cycle
  const waveAlong = (x0: number, y0: number, ang: number, len: number, lpx: number) => {
    const pts = Array.from({ length: 121 }, (_, i) => { const s = (i * len) / 120; const w = 8 * Math.sin((2 * Math.PI * s) / lpx); return [s, w]; });
    const ca = Math.cos(ang), sa = Math.sin(ang);
    return pts.map(([s, w], i) => `${i ? "L" : "M"}${(x0 + s * ca - w * sa).toFixed(1)},${(y0 + s * sa + w * ca).toFixed(1)}`).join("");
  };
  const th = (theta * Math.PI) / 180;
  const phiR = c.phi === null ? 0 : (c.phi * Math.PI) / 180;
  const gx = scale(0, 180, 46, W - 14), gy = scale(0, 5, 300, 214);
  const curve = Array.from({ length: 91 }, (_, i) => `${i ? "L" : "M"}${gx(i * 2).toFixed(1)},${gy(COMPTON_PM * (1 - Math.cos((i * 2 * Math.PI) / 180))).toFixed(1)}`).join("");
  const eLen = c.phi === null ? 0 : 30 + 60 * Math.min(1, c.Ke / Math.max(c.Ein, 1e-9) / 0.1);
  return (
    <SimShell
      subject="physics"
      title="Compton scattering"
      onReset={() => { setLam(71); setTheta(90); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(lam, 1)} pm X-ray photon scatters off an electron through ${fmt(theta, 0)}°. Its wavelength grows by ${fmt(c.shift, 3)} pm to ${fmt(c.out, 2)} pm; the electron recoils with ${fmt(c.Ke, 3)} keV${c.phi === null ? "" : ` at ${fmt(c.phi, 1)}° below the original direction`}.`} className="block h-auto w-full select-none">
          <defs><ArrowDef id="cs-e" color="var(--physics)" /><ArrowDef id="cs-p" color="var(--chem)" /></defs>
          <line x1={10} y1={ey} x2={W - 10} y2={ey} stroke="var(--line)" strokeDasharray="4 4" />
          <path d={waveAlong(16, ey, 0, ex - 30, k * lam)} fill="none" stroke="var(--chem)" strokeWidth={2.2} />
          <path d={waveAlong(ex + 12 * Math.cos(th), ey - 12 * Math.sin(th), -th, 170, k * c.out)} fill="none" stroke="var(--danger)" strokeWidth={2.2} />
          {theta > 3 && theta < 177 && <path d={`M${ex + 40},${ey} A40,40 0 0 0 ${ex + 40 * Math.cos(th)},${ey - 40 * Math.sin(th)}`} fill="none" stroke="var(--ink)" strokeWidth={1.2} />}
          <text x={ex + 46 * Math.cos(th / 2) + 4} y={ey - 46 * Math.sin(th / 2)} fontSize="12" fill="var(--ink)">θ</text>
          {c.phi !== null && <line x1={ex} y1={ey} x2={ex + eLen * Math.cos(phiR)} y2={ey + eLen * Math.sin(phiR)} stroke="var(--physics)" strokeWidth={3} markerEnd="url(#cs-e)" />}
          <circle cx={ex} cy={ey} r={7} fill="var(--physics)" />
          <text x={16} y={ey - 16} fontSize="11" fill="var(--chem)">incoming λ = {fmt(lam, 1)} pm</text>
          <text x={W - 12} y={20} textAnchor="end" fontSize="11" fill="var(--danger)">scattered λ′ = {fmt(c.out, 2)} pm</text>
          {c.phi !== null && <text x={ex + eLen * Math.cos(phiR) + 6} y={Math.min(196, ey + eLen * Math.sin(phiR) + 14)} fontSize="11" fill="var(--physics)">electron, φ = {fmt(c.phi, 1)}°</text>}
          <line x1={gx(0)} y1={gy(0)} x2={gx(180)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(5)} stroke="var(--muted)" />
          {[0, 45, 90, 135, 180].map((v) => <text key={v} x={gx(v)} y={gy(0) + 13} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}°</text>)}
          {[0, 2.43, 4.85].map((v) => <text key={v} x={gx(0) - 4} y={gy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{v}</text>)}
          <text x={gx(90)} y={gy(5) - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">shift Δλ (pm) vs scattering angle</text>
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2} />
          <circle cx={gx(theta)} cy={gy(c.shift)} r={5} fill="var(--danger)" />
        </svg>
      }
      controls={
        <>
          <Slider label="Incoming wavelength" value={lam} min={2} max={100} step={0.5} unit="pm" onChange={setLam} />
          <Slider label="Scattering angle θ" value={theta} min={0} max={180} step={1} unit="°" onChange={setTheta} />
        </>
      }
      readouts={[
        { label: "Shift Δλ", value: `${fmt(c.shift, 3)} pm`, emphasis: true },
        { label: "Shift as % of λ", value: `${fmt((c.shift / lam) * 100, 2)}%` },
        { label: "Photon energy in → out", value: `${fmt(c.Ein, 2)} → ${fmt(c.Eout, 2)} keV` },
        { label: "Electron kinetic energy", value: `${fmt(c.Ke, 3)} keV` },
      ]}
      assumptions={[
        "The photon collides elastically with a free electron at rest; energy and momentum (p = h/λ) are both conserved.",
        "Δλ = (h/mₑc)(1 − cos θ) with h/mₑc = 2.43 pm, the same for every incoming wavelength. The electron's recoil direction comes from momentum conservation.",
        "The waves are drawn with the same pixels per picometre, so the scattered wave looks longer by exactly the ratio λ′/λ.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Matter waves: particles through a double slit, one at a time
// ---------------------------------------------------------------------------

export const PARTICLES = {
  electron: { name: "Electron", mass: 9.1093837e-31, vmin: 1e5, vmax: 1e7, v0: 1e6 },
  neutron: { name: "Neutron", mass: 1.67492750e-27, vmin: 100, vmax: 1e4, v0: 2200 },
  baseball: { name: "Baseball", mass: 0.145, vmin: 1, vmax: 50, v0: 40 },
} as const;
type Particle = keyof typeof PARTICLES;

/** de Broglie wavelength λ = h/(mv) in metres. */
export function deBroglie(mass: number, v: number) {
  return H_PLANCK / (mass * v);
}

const SCREEN_L = 1; // m from slits to screen
const SCREEN_HALF = 3e-3; // m

/** Relative probability of landing at y (m) for wavelength λ and slit separation d (slit width d/4). */
export function twoSlitIntensity(y: number, lambda: number, d: number) {
  const a = d / 4;
  const s = y / Math.sqrt(y * y + SCREEN_L * SCREEN_L);
  const beta = (Math.PI * a * s) / lambda;
  const env = beta === 0 ? 1 : (Math.sin(beta) / beta) ** 2;
  return Math.cos((Math.PI * d * s) / lambda) ** 2 * env;
}

export function MatterWaves({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const initP = (typeof params?.particle === "string" && params.particle in PARTICLES ? params.particle : "electron") as Particle;
  const [particle, setParticle] = useState<Particle>(initP);
  const P = PARTICLES[particle];
  const [logv, setLogv] = useState(Math.log10(num(params, "speed", P.v0, P.vmin, P.vmax)));
  const [dnm, setD] = useState(num(params, "separation", 500, 100, 2000));
  const [hits, setHits] = useState<number[]>([]);
  const [running, setRunning] = useState(!reduce);
  const [showWave, setShowWave] = useState(true);
  const rand = useRef(rng(5));
  const v = Math.pow(10, logv);
  const lambda = deBroglie(P.mass, v);
  const d = dnm * 1e-9;
  const spacing = (lambda * SCREEN_L) / d;
  const resolvable = spacing > 2e-5;
  const sample = () => {
    const r = rand.current;
    if (!resolvable) return (r() < 0.5 ? -1 : 1) * d / 2 + (r() - 0.5) * (d / 4);
    for (let k = 0; k < 400; k++) {
      const y = (2 * r() - 1) * SCREEN_HALF;
      if (r() <= twoSlitIntensity(y, lambda, d)) return y;
    }
    return 0;
  };
  const MAX = 3000;
  const acc = useRef(0);
  useAnimation(running, (dt) => {
    acc.current += dt * 80;
    const n = Math.floor(acc.current);
    if (n <= 0) return;
    acc.current -= n;
    setHits((h) => { if (h.length >= MAX) { setRunning(false); return h; } return h.concat(Array.from({ length: n }, sample)); });
  });
  const clear = () => { setHits([]); acc.current = 0; };
  const H = 280, y0 = 20, y1 = 260;
  const sy = scale(-SCREEN_HALF, SCREEN_HALF, y1, y0);
  const scrX0 = 300, scrX1 = 372, hx0 = 380, hx1 = W - 8;
  const BINS = 80;
  const bins = useMemo(() => {
    const b = new Array(BINS).fill(0);
    for (const y of hits) { const i = Math.floor(((y + SCREEN_HALF) / (2 * SCREEN_HALF)) * BINS); if (i >= 0 && i < BINS) b[i]++; }
    return b;
  }, [hits]);
  const bmax = Math.max(1, ...bins);
  const dots = useMemo(() => {
    const r = rng(99);
    return hits.map((y) => `M${(scrX0 + 3 + r() * (scrX1 - scrX0 - 6)).toFixed(1)},${sy(y).toFixed(1)}h1.6`).join("");
  }, [hits, sy]);
  const pred = useMemo(() => {
    if (!resolvable) return "";
    let total = 0;
    const vals = Array.from({ length: 241 }, (_, i) => { const y = -SCREEN_HALF + (i * 2 * SCREEN_HALF) / 240; const v2 = twoSlitIntensity(y, lambda, d); total += v2; return v2; });
    const expectedPerBin = (vals.map((x) => x / total));
    const scaleMax = Math.max(...expectedPerBin) || 1;
    return vals.map((x, i) => `${i ? "L" : "M"}${(hx0 + ((x / total) / scaleMax) * (hx1 - hx0)).toFixed(1)},${sy(-SCREEN_HALF + (i * 2 * SCREEN_HALF) / 240).toFixed(1)}`).join("");
  }, [lambda, d, resolvable, sy]);
  const slitGap = Math.min(70, 14 + dnm / 30);
  return (
    <SimShell
      subject="physics"
      title="Matter waves: one particle at a time"
      onReset={() => { setParticle("electron"); setLogv(6); setD(500); clear(); setRunning(!reduce); setShowWave(true); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${P.name}s at ${sci(v, 3)} m/s have de Broglie wavelength ${lengthStr(lambda)}. Through slits ${fmt(dnm, 0)} nm apart, fringes on a screen 1 m away are ${lengthStr(spacing)} apart. ${hits.length} ${P.name.toLowerCase()}s have landed.`} className="block h-auto w-full select-none">
          <rect x={10} y={(y0 + y1) / 2 - 12} width={40} height={24} rx={4} fill="var(--muted)" />
          <text x={30} y={(y0 + y1) / 2 + 34} textAnchor="middle" fontSize="10" fill="var(--muted)">source</text>
          <line x1={50} y1={(y0 + y1) / 2} x2={150} y2={(y0 + y1) / 2} stroke="var(--physics)" strokeWidth={1.5} strokeDasharray="3 4" />
          <rect x={150} y={y0} width={8} height={(y0 + y1) / 2 - slitGap / 2 - 5 - y0} fill="var(--ink)" />
          <rect x={150} y={(y0 + y1) / 2 - slitGap / 2 + 5} width={8} height={slitGap - 10} fill="var(--ink)" />
          <rect x={150} y={(y0 + y1) / 2 + slitGap / 2 + 5} width={8} height={y1 - ((y0 + y1) / 2 + slitGap / 2 + 5)} fill="var(--ink)" />
          <text x={154} y={y1 + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">two slits</text>
          <text x={228} y={(y0 + y1) / 2 + 4} textAnchor="middle" fontSize="10" fill="var(--muted)">1 m</text>
          <rect x={scrX0} y={y0} width={scrX1 - scrX0} height={y1 - y0} fill="var(--sunken)" stroke="var(--muted)" />
          <path d={dots} stroke="var(--physics)" strokeWidth={1.6} strokeLinecap="round" />
          <text x={(scrX0 + scrX1) / 2} y={y1 + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">screen (±3 mm)</text>
          {bins.map((b, i) => b > 0 && <rect key={i} x={hx0} y={sy(-SCREEN_HALF + ((i + 1) * 2 * SCREEN_HALF) / BINS)} width={(b / bmax) * (hx1 - hx0)} height={Math.max(0.5, (y1 - y0) / BINS - 0.4)} fill="var(--physics)" opacity={0.55} />)}
          {showWave && pred && <path d={pred} fill="none" stroke="var(--chem)" strokeWidth={1.6} />}
          <text x={(hx0 + hx1) / 2} y={y1 + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">hits per band</text>
          {!resolvable && <text x={(hx0 + hx1) / 2} y={y0 + 14} textAnchor="middle" fontSize="10" fill="var(--danger)">fringes too fine to see</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Particle" value={particle} options={(Object.keys(PARTICLES) as Particle[]).map((k) => ({ value: k, label: PARTICLES[k].name }))} onChange={(k) => { setParticle(k); setLogv(Math.log10(PARTICLES[k].v0)); clear(); }} />
          <Slider label="Speed" value={logv} min={Math.log10(P.vmin)} max={Math.log10(P.vmax)} step={0.01} onChange={(x) => { setLogv(x); clear(); }} format={(x) => `${sci(Math.pow(10, x), 3)} m/s`} />
          <Slider label="Slit separation d" value={dnm} min={100} max={2000} step={10} unit="nm" onChange={(x) => { setD(x); clear(); }} />
          <div className="flex flex-wrap gap-2">
            <PlayButton running={running} onToggle={() => setRunning((r) => !r)} playLabel="Fire" />
            <Button variant="secondary" onClick={() => setHits((h) => h.concat(Array.from({ length: Math.min(1000, MAX - h.length) }, sample)))} disabled={hits.length >= MAX}>+1000</Button>
            <Button variant="secondary" onClick={clear}>Clear</Button>
          </div>
          <label className="flex min-h-6 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="size-4" checked={showWave} onChange={(e) => setShowWave(e.target.checked)} />
            Show the wave prediction
          </label>
        </>
      }
      readouts={[
        { label: "de Broglie wavelength λ = h/mv", value: lengthStr(lambda), emphasis: true },
        { label: "Momentum p = mv", value: `${sci(P.mass * v, 3)} kg·m/s` },
        { label: "Fringe spacing λL/d", value: lengthStr(spacing) },
        { label: "Particles detected", value: `${hits.length}` },
      ]}
      assumptions={[
        "Each particle lands at one random point; the chance of landing at each point follows the two-slit wave pattern for λ = h/mv (slit width d/4, screen L = 1 m away).",
        "Speeds are far below light speed, so p = mv. The slits for a baseball would have to be impossibly small, and its fringe spacing is around 10⁻²⁸ m, far smaller than an atom: it simply goes straight through one slit.",
        "The screen and histogram have finite resolution (75 μm bands); fringes much closer than that blur together, as they would on a real detector.",
      ]}
    />
  );
}
