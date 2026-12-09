// Group p3 wave simulations: the Doppler effect and sonic booms, pulses at boundaries,
// polarizers and Malus's law, and thin-film interference colours.

import { useMemo, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { ArrowDef, PlayButton, spectrumColor, W, wavelengthColor } from "./p3-common";

// ---------------------------------------------------------------------------
// Doppler effect: wavefronts from a moving source
// ---------------------------------------------------------------------------

export const SOUND_SPEED = 343;

/** Frequencies heard by listeners at rest directly ahead of and behind a source moving at Mach M. */
export function doppler(f: number, mach: number) {
  const ahead = mach < 1 ? f / (1 - mach) : Infinity;
  const behind = f / (1 + mach);
  const lambda = SOUND_SPEED / f;
  return {
    ahead,
    behind,
    lambdaAhead: mach < 1 ? lambda * (1 - mach) : 0,
    lambdaBehind: lambda * (1 + mach),
    coneHalfAngle: mach > 1 ? (Math.asin(1 / mach) * 180) / Math.PI : null,
  };
}

const C_DISP = 45; // px per second for the drawn sound speed
const PERIOD_DISP = 0.45; // s between drawn wavefronts
const LAP = 5.2; // s for the source to cross the picture

export function DopplerWavefronts({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const [mach, setMach] = useState(num(params, "mach", 0.5, 0, 2));
  const [f, setF] = useState(num(params, "frequency", 500, 100, 1000));
  const [tau, setTau] = useState(LAP * 0.75);
  const [running, setRunning] = useState(!reduce);
  useAnimation(running, (dt) => setTau((t) => (t + dt) % LAP));
  const d = doppler(f, mach);
  const H = 270, cy = 125;
  const u = mach * C_DISP;
  const xs = (t: number) => W / 2 + u * (t - LAP / 2);
  const fronts: { x: number; r: number }[] = [];
  // Emission times run back before this pass, so the pattern is already established when the source wraps.
  for (let te = Math.floor(tau / PERIOD_DISP) * PERIOD_DISP; C_DISP * (tau - te) < 280; te -= PERIOD_DISP) {
    fronts.push({ x: xs(te), r: C_DISP * (tau - te) });
  }
  const sx = xs(tau);
  const coneLen = 600;
  const alpha = d.coneHalfAngle !== null ? (d.coneHalfAngle * Math.PI) / 180 : 0;
  const vs = mach * SOUND_SPEED;
  const label = mach === 0 ? "The source is at rest: wavefronts are evenly spaced circles." : mach < 1 ? `Wavefronts bunch up ahead of the source (${fmt(d.ahead, 0)} Hz) and spread out behind (${fmt(d.behind, 0)} Hz).` : mach === 1 ? "The source keeps pace with its own sound: the wavefronts pile up into a shock front." : `The source outruns its sound: the wavefronts form a Mach cone of half-angle ${fmt(d.coneHalfAngle ?? 0, 1)}°.`;
  return (
    <SimShell
      subject="physics"
      title="Doppler effect and sonic booms"
      onReset={() => { setMach(0.5); setF(500); setTau(LAP * 0.75); setRunning(!reduce); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Source moving right at Mach ${fmt(mach, 2)} (${fmt(vs, 0)} m/s). ${label}`} className="block h-auto w-full select-none">
          <defs>
            <clipPath id="dop-clip"><rect x={0} y={0} width={W} height={H - 40} /></clipPath>
            <ArrowDef id="dop-arrow" color="var(--physics)" />
          </defs>
          <g clipPath="url(#dop-clip)">
            {fronts.map((c, i) => <circle key={i} cx={c.x} cy={cy} r={c.r} fill="none" stroke="var(--physics)" strokeWidth={1.6} opacity={Math.max(0.15, 1 - c.r / 300)} />)}
            {mach > 1 && (
              <path d={`M${sx},${cy} L${sx - coneLen * Math.cos(alpha)},${cy - coneLen * Math.sin(alpha)} M${sx},${cy} L${sx - coneLen * Math.cos(alpha)},${cy + coneLen * Math.sin(alpha)}`} stroke="var(--danger)" strokeWidth={2.5} strokeDasharray="6 4" fill="none" />
            )}
            <circle cx={sx} cy={cy} r={7} fill="var(--chem)" />
            {mach > 0 && <line x1={sx + 10} y1={cy} x2={sx + 10 + Math.min(60, 14 + u * 0.5)} y2={cy} stroke="var(--chem)" strokeWidth={3} markerEnd="url(#dop-arrow)" />}
          </g>
          <line x1={0} y1={H - 40} x2={W} y2={H - 40} stroke="var(--line)" />
          <text x={12} y={H - 20} fontSize="12" fill="var(--muted)">behind: {fmt(d.behind, 0)} Hz</text>
          <text x={W - 12} y={H - 20} textAnchor="end" fontSize="12" fill={mach >= 1 ? "var(--danger)" : "var(--muted)"}>ahead: {mach < 1 ? `${fmt(d.ahead, 0)} Hz` : "silent until the cone passes"}</text>
          <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">source emits {fmt(f, 0)} Hz</text>
        </svg>
      }
      controls={
        <>
          <Slider label="Source speed (Mach number)" value={mach} min={0} max={2} step={0.05} onChange={setMach} format={(v) => `${fmt(v, 2)} (${fmt(v * SOUND_SPEED, 0)} m/s)`} />
          <Slider label="Source frequency" value={f} min={100} max={1000} step={10} unit="Hz" onChange={setF} />
          <div className="flex flex-wrap gap-2">
            <PlayButton running={running} onToggle={() => setRunning((r) => !r)} />
            {!running && <Button variant="secondary" onClick={() => setTau((t) => (t + 0.2) % LAP)}>Step</Button>}
          </div>
          <p className="text-sm text-muted">{label}</p>
        </>
      }
      readouts={[
        { label: "Heard ahead (approaching)", value: mach < 1 ? `${fmt(d.ahead, 0)} Hz` : mach === 1 ? "shock front" : "boom as the cone passes", emphasis: true },
        { label: "Heard behind (receding)", value: `${fmt(d.behind, 0)} Hz` },
        { label: "Wavelength ahead / behind", value: mach < 1 ? `${fmt(d.lambdaAhead, 3)} / ${fmt(d.lambdaBehind, 3)} m` : `— / ${fmt(d.lambdaBehind, 3)} m` },
        { label: mach > 1 ? "Mach cone half-angle" : "Source speed", value: mach > 1 ? `${fmt(d.coneHalfAngle ?? 0, 1)}°` : `${fmt(vs, 0)} m/s` },
      ]}
      assumptions={[
        "Sound travels at v = 343 m/s (air at 20 °C); the listeners and the air are at rest.",
        "Moving source: f′ = f·v/(v − v_s) directly ahead and f′ = f·v/(v + v_s) directly behind.",
        "At v_s ≥ v the source catches its own wavefronts; they overlap on a cone with sin θ = v/v_s, heard as a sonic boom when the cone sweeps past.",
        "The drawing slows everything down and spaces the wavefronts far apart so you can see them; the readouts use the real speeds and frequency.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Pulse on a string meeting a boundary
// ---------------------------------------------------------------------------

/** Amplitude reflection and transmission coefficients for a pulse going from speed v1 into speed v2 (same tension). */
export function boundaryCoefficients(v1: number, v2: number) {
  if (v2 === 0) return { r: -1, t: 0 };
  if (!Number.isFinite(v2)) return { r: 1, t: 0 };
  return { r: (v2 - v1) / (v2 + v1), t: (2 * v2) / (v1 + v2) };
}

type BoundaryKind = "fixed" | "free" | "junction";

export function PulseBoundary({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const initKind = (["fixed", "free", "junction"].includes(String(params?.boundary)) ? params?.boundary : "fixed") as BoundaryKind;
  const [kind, setKind] = useState<BoundaryKind>(initKind);
  const [ratio, setRatio] = useState(num(params, "speedRatio", 0.5, 0.25, 4));
  const [t, setT] = useState(reduce ? 1.2 : 0);
  const [running, setRunning] = useState(false);
  const T_END = 5.4, V1 = 80, D0 = 180, SIG = 16, AMP = 42;
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= T_END) { setRunning(false); return T_END; } return n; }));
  const v2 = kind === "fixed" ? 0 : kind === "free" ? Infinity : ratio * V1;
  const { r, t: tr } = boundaryCoefficients(V1, v2);
  const H = 220, cy = 110, xj = 290, x0 = 20, xEnd = W - 10;
  const gp = (s: number) => Math.exp(-(s * s) / (2 * SIG * SIG));
  const pts: string[] = [];
  for (let x = x0; x <= xj; x += 2) {
    const s = x - xj;
    const y = AMP * gp(s + D0 - V1 * t) + r * AMP * gp(-s + D0 - V1 * t);
    pts.push(`${pts.length ? "L" : "M"}${x},${(cy - y).toFixed(1)}`);
  }
  const right: string[] = [];
  if (kind === "junction") {
    for (let x = xj; x <= xEnd; x += 2) {
      const s = x - xj;
      const y = tr * AMP * gp((V1 / v2) * s + D0 - V1 * t);
      right.push(`${right.length ? "L" : "M"}${x},${(cy - y).toFixed(1)}`);
    }
  }
  const heavy = kind === "junction" ? Math.min(9, Math.max(1.2, 2.5 / (ratio * ratio))) : 0;
  const reflectedWord = r < 0 ? "inverted" : r > 0 ? "upright" : "none";
  const send = () => { setT(0); setRunning(!reduce); if (reduce) setT(3); };
  return (
    <SimShell
      subject="physics"
      title="Pulses at a boundary"
      onReset={() => { setKind("fixed"); setRatio(0.5); setT(reduce ? 1.2 : 0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A pulse on a string meets a ${kind === "junction" ? `second string where waves travel ${fmt(ratio, 2)} times as fast` : `${kind} end`}. The reflected pulse is ${reflectedWord} with ${fmt(Math.abs(r) * 100, 0)}% of the amplitude${kind === "junction" ? `; the transmitted pulse is upright with ${fmt(tr * 100, 0)}%` : ""}.`} className="block h-auto w-full select-none">
          <line x1={x0} y1={cy} x2={xj} y2={cy} stroke="var(--line)" strokeDasharray="3 4" />
          <path d={pts.join("")} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          {kind === "junction" && <path d={right.join("")} fill="none" stroke="var(--math)" strokeWidth={heavy} strokeLinecap="round" />}
          {kind === "fixed" && <g><rect x={xj} y={cy - 70} width={14} height={140} fill="var(--muted)" /><circle cx={xj} cy={cy} r={4} fill="var(--ink)" /></g>}
          {kind === "free" && (
            <g>
              <line x1={xj + 6} y1={cy - 80} x2={xj + 6} y2={cy + 80} stroke="var(--muted)" strokeWidth={4} />
              <rect x={xj} y={cy - (r * AMP * gp(D0 - V1 * t) * 2) - 6} width={12} height={12} rx={3} fill="none" stroke="var(--ink)" strokeWidth={2} />
            </g>
          )}
          {kind === "junction" && <circle cx={xj} cy={cy - (tr * AMP * gp(D0 - V1 * t))} r={4} fill="var(--ink)" />}
          <text x={x0} y={24} fontSize="12" fill="var(--muted)">string 1 (wave speed v₁)</text>
          {kind === "junction" && <text x={xEnd} y={24} textAnchor="end" fontSize="12" fill="var(--muted)">string 2: v₂ = {fmt(ratio, 2)} v₁ ({ratio < 1 ? "heavier, slower" : ratio > 1 ? "lighter, faster" : "same"})</text>}
          {kind === "fixed" && <text x={xj + 20} y={cy + 4} fontSize="12" fill="var(--muted)">fixed end</text>}
          {kind === "free" && <text x={xj + 20} y={cy + 4} fontSize="12" fill="var(--muted)">free end (ring slides on a pole)</text>}
          <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--muted)">t = {fmt(t, 2)} s</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Boundary" value={kind} options={[{ value: "fixed", label: "Fixed end" }, { value: "free", label: "Free end" }, { value: "junction", label: "Another string" }]} onChange={(v) => { setKind(v); setT(0); setRunning(false); }} />
          {kind === "junction" && <Slider label="Speed in string 2 ÷ speed in string 1" value={ratio} min={0.25} max={4} step={0.05} onChange={(v) => { setRatio(v); }} format={(v) => fmt(v, 2)} />}
          <Slider label="Time" value={t} min={0} max={T_END} step={0.05} unit="s" onChange={(v) => { setT(v); setRunning(false); }} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={send}>Send a pulse</Button>
            {t > 0 && t < T_END && <PlayButton running={running} onToggle={() => setRunning((x) => !x)} playLabel="Resume" />}
          </div>
        </>
      }
      readouts={[
        { label: "Reflected pulse", value: r === 0 ? "none" : `${reflectedWord}, ${fmt(Math.abs(r) * 100, 0)}% height`, emphasis: true },
        { label: "Transmitted pulse", value: kind === "junction" ? `upright, ${fmt(tr * 100, 0)}% height` : "none" },
        { label: "Energy reflected", value: `${fmt(r * r * 100, 0)}%` },
        { label: "Energy transmitted", value: `${fmt((1 - r * r) * 100, 0)}%` },
      ]}
      assumptions={[
        "Both strings have the same tension, so the slower string is the heavier one (v = √(T/μ)).",
        "Amplitude reflection r = (v₂ − v₁)/(v₂ + v₁) and transmission τ = 2v₂/(v₁ + v₂): negative r means an inverted reflection.",
        "A fixed end is the limit v₂ → 0 (r = −1); a free end is the limit v₂ → ∞ (r = +1).",
        "The transmitted pulse keeps the same frequency, so in a slower string it is narrower (shorter wavelength). No energy is lost to friction.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Polarizers and Malus's law
// ---------------------------------------------------------------------------

/** Intensity after an ideal polarizer chain starting with unpolarized light I0; angles in degrees from the first axis. */
export function polarizerChain(I0: number, angles: number[]) {
  if (!angles.length) return [I0];
  const out = [I0 / 2];
  for (let i = 1; i < angles.length; i++) {
    const d = ((angles[i] - angles[i - 1]) * Math.PI) / 180;
    out.push(out[i - 1] * Math.cos(d) ** 2);
  }
  return out.map((v) => (Math.abs(v) < 1e-12 ? 0 : v));
}

export function Polarizers({ params }: SimProps) {
  const [I0, setI0] = useState(num(params, "intensity", 100, 10, 200));
  const [theta, setTheta] = useState(num(params, "angle", 60, 0, 180));
  const [middle, setMiddle] = useState(params?.middle === true);
  const [phi, setPhi] = useState(num(params, "middleAngle", 45, 0, 180));
  const angles = middle ? [0, phi, theta] : [0, theta];
  const I = polarizerChain(I0, angles);
  const out = I[I.length - 1];
  const H = 320, cy = 78, R = 34;
  const xs = middle ? [48, 150, 270, 390] : [48, 180, 340];
  const detX = W - 30;
  const disc = (x: number, a: number, key: string, label: string) => (
    <g key={key}>
      <clipPath id={`pol-${key}`}><circle cx={x} cy={cy} r={R} /></clipPath>
      <circle cx={x} cy={cy} r={R} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={2} />
      <g clipPath={`url(#pol-${key})`} transform={`rotate(${a} ${x} ${cy})`}>
        {[-24, -16, -8, 0, 8, 16, 24].map((o) => <line key={o} x1={x + o} y1={cy - R} x2={x + o} y2={cy + R} stroke="var(--muted)" strokeWidth={1} opacity={0.6} />)}
        <line x1={x} y1={cy - R} x2={x} y2={cy + R} stroke="var(--ink)" strokeWidth={2.5} />
      </g>
      <text x={x} y={cy + R + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">{label}</text>
    </g>
  );
  const efield = (x: number, a: number, inten: number, key: string) => {
    const L = 26 * Math.sqrt(inten / Math.max(I0 / 2, 1e-9)) * Math.SQRT1_2 * 1.4;
    if (L < 0.6) return <text key={key} x={x} y={cy + 4} textAnchor="middle" fontSize="11" fill="var(--muted)">dark</text>;
    return (
      <g key={key} transform={`rotate(${a} ${x} ${cy})`}>
        <line x1={x} y1={cy - L} x2={x} y2={cy + L} stroke="var(--chem)" strokeWidth={3} markerEnd="url(#pol-arrow)" markerStart="url(#pol-arrow)" />
      </g>
    );
  };
  const midX = (i: number) => (xs[i] + (i + 1 < xs.length ? xs[i + 1] : detX)) / 2;
  const gx = scale(0, 180, 46, W - 16), gy = scale(0, I0 / 2, 296, 176);
  const curve = Array.from({ length: 181 }, (_, k) => {
    const v = polarizerChain(I0, middle ? [0, phi, k] : [0, k]).at(-1) ?? 0;
    return `${k ? "L" : "M"}${gx(k).toFixed(1)},${gy(v).toFixed(1)}`;
  }).join("");
  return (
    <SimShell
      subject="physics"
      title="Polarizers and Malus's law"
      onReset={() => { setI0(100); setTheta(60); setMiddle(false); setPhi(45); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Unpolarized light of ${fmt(I0)} W/m² passes polarizer 1 (${fmt(I[0], 1)} W/m²)${middle ? `, a middle polarizer at ${fmt(phi)}° (${fmt(I[1], 1)} W/m²)` : ""} and a last polarizer at ${fmt(theta)}°. ${fmt(out, 2)} W/m² gets through.`} className="block h-auto w-full select-none">
          <defs><ArrowDef id="pol-arrow" color="var(--chem)" /></defs>
          <line x1={xs[0]} y1={cy} x2={detX} y2={cy} stroke="var(--chem)" strokeWidth={1} opacity={0.35} />
          {[0, 30, 60, 90, 120, 150].map((a) => (
            <line key={a} x1={xs[0]} y1={cy - 22} x2={xs[0]} y2={cy + 22} stroke="var(--chem)" strokeWidth={2} transform={`rotate(${a} ${xs[0]} ${cy})`} />
          ))}
          <text x={xs[0]} y={cy + R + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">unpolarized</text>
          {disc(xs[1], 0, "p1", "polarizer 1 (0°)")}
          {middle && disc(xs[2], phi, "pm", `middle (${fmt(phi)}°)`)}
          {disc(xs[xs.length - 1], theta, "p2", `last (${fmt(theta)}°)`)}
          {I.map((inten, i) => efield(midX(i + 1), angles[i], inten, `e${i}`))}
          <rect x={detX - 8} y={cy - 30} width={16} height={60} rx={3} fill="var(--chem)" opacity={0.15 + 0.85 * Math.min(1, out / (I0 / 2))} stroke="var(--muted)" />
          <text x={detX} y={cy + R + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">{fmt(out, 1)}</text>
          <line x1={gx(0)} y1={gy(0)} x2={gx(180)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(0)} y1={gy(0)} x2={gx(0)} y2={gy(I0 / 2)} stroke="var(--muted)" />
          {[0, 45, 90, 135, 180].map((v) => <text key={v} x={gx(v)} y={gy(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}°</text>)}
          <text x={gx(0) - 4} y={gy(I0 / 2) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{fmt(I0 / 2, 0)}</text>
          <text x={gx(0) - 4} y={gy(0) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">0</text>
          <text x={gx(90)} y={gy(I0 / 2) - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">light out (W/m²) vs angle of the last polarizer</text>
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2} />
          <circle cx={gx(theta)} cy={gy(out)} r={5} fill="var(--chem)" />
        </svg>
      }
      controls={
        <>
          <Slider label="Light in (unpolarized)" value={I0} min={10} max={200} step={5} unit="W/m²" onChange={setI0} />
          <Slider label="Last polarizer angle" value={theta} min={0} max={180} step={1} unit="°" onChange={setTheta} />
          <label className="flex min-h-6 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="size-4 accent-[var(--physics)]" checked={middle} onChange={(e) => setMiddle(e.target.checked)} />
            Insert a middle polarizer
          </label>
          {middle && <Slider label="Middle polarizer angle" value={phi} min={0} max={180} step={1} unit="°" onChange={setPhi} />}
        </>
      }
      readouts={[
        { label: "After polarizer 1", value: `${fmt(I[0], 1)} W/m²` },
        ...(middle ? [{ label: "After the middle one", value: `${fmt(I[1], 2)} W/m²` }] : []),
        { label: "Light out", value: `${fmt(out, 2)} W/m²`, emphasis: true },
        { label: "Fraction of the input", value: `${fmt((out / I0) * 100, 1)}%` },
      ]}
      assumptions={[
        "Ideal polarizers: each passes only the electric-field component along its axis (dark line) and absorbs the rest.",
        "Unpolarized light loses half its intensity in the first polarizer; each later one follows Malus's law, I = I₀cos²θ, with θ the angle between successive axes.",
        "Orange arrows show the direction of the electric field after each polarizer; their length is proportional to the field amplitude (√I).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Thin-film interference
// ---------------------------------------------------------------------------

/** Reflectance of a thin film (index n1, thickness t nm) between n0 and n2 at wavelength λ nm, normal incidence (Airy formula). */
export function thinFilmR(lambda: number, t: number, n0: number, n1: number, n2: number) {
  const r1 = (n0 - n1) / (n0 + n1), r2 = (n1 - n2) / (n1 + n2);
  const d = (4 * Math.PI * n1 * t) / lambda;
  const num2 = r1 * r1 + r2 * r2 + 2 * r1 * r2 * Math.cos(d);
  const den2 = 1 + r1 * r1 * r2 * r2 + 2 * r1 * r2 * Math.cos(d);
  return num2 / den2;
}

/** Visible wavelengths (nm) for constructive and destructive reflection using the half-wave-shift rules. */
export function thinFilmOrders(t: number, n1: number, oneShift: boolean, lo = 380, hi = 750) {
  const cons: number[] = [], dest: number[] = [];
  if (t <= 0) return { cons, dest };
  const path = 2 * n1 * t;
  for (let m = 0; m < 50; m++) {
    const half = path / (m + 0.5), whole = m > 0 ? path / m : Infinity;
    const [c, dd] = oneShift ? [half, whole] : [whole, half];
    if (c >= lo && c <= hi) cons.push(c);
    if (dd >= lo && dd <= hi) dest.push(dd);
  }
  return { cons, dest };
}

const SETUPS = {
  soap: { label: "Soap film in air", n0: 1, n1: 1.33, n2: 1, top: "air", bottom: "air" },
  oil: { label: "Oil on water", n0: 1, n1: 1.45, n2: 1.33, top: "air", bottom: "water (n = 1.33)" },
  coating: { label: "Coating on glass", n0: 1, n1: 1.38, n2: 1.5, top: "air", bottom: "glass (n = 1.50)" },
} as const;
type Setup = keyof typeof SETUPS;

export function ThinFilm({ params }: SimProps) {
  const initSetup = (typeof params?.setup === "string" && params.setup in SETUPS ? params.setup : "soap") as Setup;
  const [setup, setSetup] = useState<Setup>(initSetup);
  const [t, setT] = useState(num(params, "thickness", 100, 0, 1000));
  const [n1, setN1] = useState(num(params, "index", SETUPS[initSetup].n1, 1.1, 2));
  const S = SETUPS[setup];
  const { n0, n2 } = S;
  const r1 = Math.abs((n0 - n1) / (n0 + n1)), r2 = Math.abs((n1 - n2) / (n1 + n2));
  const Rmax = ((r1 + r2) / (1 + r1 * r2)) ** 2 || 1;
  const topShift = n1 > n0, bottomShift = n2 > n1;
  const oneShift = topShift !== bottomShift;
  const R = (l: number) => thinFilmR(l, t, n0, n1, n2);
  const color = spectrumColor((l) => R(l) / Rmax);
  const orders = thinFilmOrders(t, n1, oneShift);
  const strip = useMemo(() => Array.from({ length: 101 }, (_, i) => spectrumColor((l) => thinFilmR(l, i * 10, n0, n1, n2) / Rmax)), [n0, n1, n2, Rmax]);
  const H = 340;
  const gx = scale(380, 750, 40, W - 14), gy = scale(0, Rmax, 262, 168);
  const curve = Array.from({ length: 75 }, (_, i) => { const l = 380 + i * 5; return `${i ? "L" : "M"}${gx(l).toFixed(1)},${gy(R(l)).toFixed(1)}`; }).join("");
  const sx = scale(0, 1000, 40, W - 14);
  const fy0 = 64, fy1 = 104;
  return (
    <SimShell
      subject="physics"
      title="Thin-film interference"
      onReset={() => { setSetup("soap"); setT(100); setN1(1.33); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${S.label}: film index ${fmt(n1, 2)}, ${fmt(t, 0)} nm thick. ${oneShift ? "One" : topShift ? "Both" : "Neither"} reflection is phase-shifted. Strongest reflected visible wavelengths: ${orders.cons.map((c) => `${fmt(c, 0)} nm`).join(", ") || "none"}; cancelled: ${orders.dest.map((c) => `${fmt(c, 0)} nm`).join(", ") || "none"}.`} className="block h-auto w-full select-none">
          <defs>
            <ArrowDef id="tf-arrow" color="var(--chem)" />
            <linearGradient id="tf-rainbow" x1="0" x2="1">
              {Array.from({ length: 12 }, (_, i) => { const l = 380 + (i * 370) / 11; return <stop key={i} offset={i / 11} stopColor={wavelengthColor(l) ?? "#000"} />; })}
            </linearGradient>
          </defs>
          <text x={14} y={fy0 - 30} fontSize="11" fill="var(--muted)">{S.top} (n = {fmt(n0, 2)})</text>
          <rect x={10} y={fy0} width={250} height={fy1 - fy0} fill="var(--physics)" opacity={0.18} />
          <line x1={10} y1={fy0} x2={260} y2={fy0} stroke="var(--physics)" strokeWidth={1.5} />
          <line x1={10} y1={fy1} x2={260} y2={fy1} stroke="var(--physics)" strokeWidth={1.5} />
          <rect x={10} y={fy1} width={250} height={36} fill={setup === "soap" ? "none" : "var(--muted)"} opacity={0.12} />
          <text x={14} y={fy0 + 24} fontSize="11" fill="var(--ink)">film n = {fmt(n1, 2)}, t = {fmt(t, 0)} nm</text>
          <text x={14} y={fy1 + 22} fontSize="11" fill="var(--muted)">{S.bottom}</text>
          <line x1={80} y1={8} x2={120} y2={fy0} stroke="var(--chem)" strokeWidth={2.5} markerEnd="url(#tf-arrow)" />
          <line x1={120} y1={fy0} x2={160} y2={8} stroke="var(--chem)" strokeWidth={2} markerEnd="url(#tf-arrow)" />
          <line x1={120} y1={fy0} x2={140} y2={fy1} stroke="var(--chem)" strokeWidth={2} strokeDasharray="4 3" />
          <line x1={140} y1={fy1} x2={160} y2={fy0} stroke="var(--chem)" strokeWidth={2} strokeDasharray="4 3" />
          <line x1={160} y1={fy0} x2={200} y2={8} stroke="var(--chem)" strokeWidth={2} markerEnd="url(#tf-arrow)" />
          <text x={124} y={fy0 - 4} fontSize="10" fontWeight="700" fill={topShift ? "var(--danger)" : "var(--muted)"}>{topShift ? "½λ shift" : "no shift"}</text>
          <text x={146} y={fy1 - 4} fontSize="10" fontWeight="700" fill={bottomShift ? "var(--danger)" : "var(--muted)"}>{bottomShift ? "½λ shift" : "no shift"}</text>
          <rect x={290} y={14} width={176} height={96} rx={8} fill={color} stroke="var(--line)" />
          <text x={378} y={128} textAnchor="middle" fontSize="11" fill="var(--muted)">reflected colour</text>
          <rect x={gx(380)} y={gy(0) + 2} width={gx(750) - gx(380)} height={8} fill="url(#tf-rainbow)" />
          <line x1={gx(380)} y1={gy(0)} x2={gx(750)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={gx(380)} y1={gy(0)} x2={gx(380)} y2={gy(Rmax)} stroke="var(--muted)" />
          {[400, 500, 600, 700].map((v) => <text key={v} x={gx(v)} y={gy(0) + 22} textAnchor="middle" fontSize="10" fill="var(--muted)">{v}</text>)}
          <text x={gx(380) - 4} y={gy(Rmax) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{fmt(Rmax * 100, 1)}%</text>
          <text x={gx(380) - 4} y={gy(0) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">0</text>
          <text x={gx(565)} y={gy(Rmax) - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">reflectance vs wavelength (nm)</text>
          {orders.cons.map((c) => <line key={`c${c}`} x1={gx(c)} y1={gy(0)} x2={gx(c)} y2={gy(Rmax)} stroke="var(--success)" strokeDasharray="3 3" />)}
          {orders.dest.map((c) => <line key={`d${c}`} x1={gx(c)} y1={gy(0)} x2={gx(c)} y2={gy(Rmax)} stroke="var(--danger)" strokeDasharray="1 3" />)}
          <path d={curve} fill="none" stroke="var(--ink)" strokeWidth={2} />
          {strip.map((c, i) => <rect key={i} x={sx(i * 10) - 0.1} y={300} width={sx(10) - sx(0) + 0.4} height={18} fill={c} />)}
          <path d={`M${sx(t)},298 l-6,-8 h12 z`} fill="var(--ink)" />
          <text x={sx(0)} y={334} fontSize="10" fill="var(--muted)">0</text>
          <text x={sx(1000)} y={334} textAnchor="end" fontSize="10" fill="var(--muted)">1000 nm</text>
          <text x={sx(500)} y={334} textAnchor="middle" fontSize="10" fill="var(--muted)">colour vs film thickness</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Film" value={setup} options={(Object.keys(SETUPS) as Setup[]).map((k) => ({ value: k, label: SETUPS[k].label }))} onChange={(v) => { setSetup(v); setN1(SETUPS[v].n1); }} />
          <Slider label="Thickness t" value={t} min={0} max={1000} step={5} unit="nm" onChange={setT} />
          <Slider label="Film index n" value={n1} min={1.1} max={2} step={0.01} onChange={setN1} />
        </>
      }
      readouts={[
        { label: "Phase shifts", value: oneShift ? "one (top or bottom)" : topShift ? "both" : "neither" },
        { label: "Path difference 2nt", value: `${fmt(2 * n1 * t, 0)} nm` },
        { label: "Brightest (green lines)", value: orders.cons.length ? orders.cons.map((c) => `${fmt(c, 0)}`).join(", ") + " nm" : "none visible", emphasis: true },
        { label: "Cancelled (red lines)", value: orders.dest.length ? orders.dest.map((c) => `${fmt(c, 0)}`).join(", ") + " nm" : "none visible" },
      ]}
      assumptions={[
        "Light arrives straight on (near-normal incidence); rays are drawn at an angle only so you can see them.",
        "A reflection off a higher-index medium adds a half-wavelength shift. One shift: bright when 2nt = (m + ½)λ, dark when 2nt = mλ. Both or neither: the conditions swap.",
        "The curve uses the full thin-film (Airy) reflectance, including multiple reflections. Absorption and the slight change of n with wavelength are ignored.",
        "The colour swatch mixes all visible wavelengths, weighted by the curve and the eye's response, under white light; its brightness is boosted so faint reflections are visible.",
      ]}
    />
  );
}
