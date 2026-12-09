// Shared helpers for group p3 simulations: play controls, arrowheads and colour of light.

import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "../../ui";

export const W = 480;
export const G = 9.8;
/** Planck's constant times c, in eV·nm. */
export const HC_EV_NM = 1239.84;
export const H_PLANCK = 6.62607015e-34;
export const C_LIGHT = 2.99792458e8;
export const EV = 1.602176634e-19;
export const K_B = 1.380649e-23;

export function PlayButton({ running, done, onToggle, onRestart, playLabel = "Play" }: { running: boolean; done?: boolean; onToggle: () => void; onRestart?: () => void; playLabel?: string }) {
  if (done && onRestart) return <Button variant="secondary" onClick={onRestart}><RotateCcw aria-hidden className="size-4" /> Replay</Button>;
  return <Button onClick={onToggle}>{running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> {playLabel}</>}</Button>;
}

/** An SVG arrowhead marker; reference it with markerEnd={`url(#${id})`}. */
export function ArrowDef({ id, color = "var(--muted)" }: { id: string; color?: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill={color} />
    </marker>
  );
}

/** Natural log of the binomial coefficient C(n, k), stable for large n. */
export function lnChoose(n: number, k: number) {
  if (k < 0 || k > n) return -Infinity;
  let s = 0;
  const m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) s += Math.log(n - m + i) - Math.log(i);
  return s;
}

/** Deterministic pseudo-random generator (xorshift) returning values in (0, 1). */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 0.5) / 4294967296; };
}

// ---------------------------------------------------------------------------
// Colour of light: CIE 1931 colour-matching functions (Wyman, Sloan & Shirley
// 2013 multi-lobe Gaussian fit) converted to sRGB.
// ---------------------------------------------------------------------------

const g = (x: number, mu: number, s1: number, s2: number) => { const t = (x - mu) / (x < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
export function cie(l: number) {
  return {
    x: 1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2),
    y: 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1),
    z: 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8),
  };
}
const toLinearRGB = (X: number, Y: number, Z: number) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
const gamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const hex = (rgb: number[]) => `rgb(${rgb.map((c) => Math.round(255 * Math.min(1, Math.max(0, gamma(c))))).join(",")})`;

let WHITE: number[] | null = null;
function whiteRGB() {
  if (WHITE) return WHITE;
  let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 780; l += 5) { const c = cie(l); X += c.x; Y += c.y; Z += c.z; }
  WHITE = toLinearRGB(X / Y, 1, Z / Y);
  return WHITE;
}

/** Perceived colour (CSS rgb) of a spectrum: f(λ in nm) gives relative power, white-balanced so f ≡ 1 is white. */
export function spectrumColor(f: (l: number) => number, gain = 1) {
  let X = 0, Y = 0, Z = 0, Yw = 0;
  for (let l = 380; l <= 780; l += 5) { const c = cie(l), p = f(l); X += c.x * p; Y += c.y * p; Z += c.z * p; Yw += c.y; }
  const w = whiteRGB();
  const rgb = toLinearRGB(X / Yw, Y / Yw, Z / Yw).map((c, i) => (gain * c) / w[i]);
  const lo = Math.min(...rgb);
  const adj = lo < 0 ? rgb.map((c) => c - lo) : rgb; // desaturate out-of-gamut colours
  const hi = Math.max(...adj);
  return hex(hi > 1 ? adj.map((c) => c / hi) : adj);
}

/** Display colour (CSS rgb) of a single wavelength in nm; null outside the visible range. */
export function wavelengthColor(l: number): string | null {
  if (!(l >= 380 && l <= 750)) return null;
  const c = cie(l);
  const rgb = toLinearRGB(c.x, c.y, c.z);
  const lo = Math.min(...rgb);
  const adj = rgb.map((v) => v - Math.min(0, lo));
  const hi = Math.max(...adj) || 1;
  const fade = l < 420 ? 0.3 + (0.7 * (l - 380)) / 40 : l > 700 ? 0.3 + (0.7 * (750 - l)) / 50 : 1;
  return hex(adj.map((v) => (v / hi) * fade));
}

/** Format a number in scientific notation with a Unicode superscript exponent, e.g. 3.00 × 10⁸. */
export function sci(n: number, digits = 3) {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(n)));
  if (e >= -2 && e <= 3) return Number(n.toPrecision(digits)).toLocaleString();
  const m = n / Math.pow(10, e);
  const sup = String(e).replace(/-/g, "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
  return `${Number(m.toPrecision(digits))} × 10${sup}`;
}

/** Format a length in metres with a sensible SI prefix. */
export function lengthStr(m: number, digits = 3) {
  const a = Math.abs(m);
  const units: [number, string][] = [[1e3, "km"], [1, "m"], [1e-2, "cm"], [1e-3, "mm"], [1e-6, "μm"], [1e-9, "nm"], [1e-12, "pm"], [1e-15, "fm"]];
  for (const [f, u] of units) if (a >= f * 0.9999) return `${Number((m / f).toPrecision(digits)).toLocaleString()} ${u}`;
  return `${sci(m, digits)} m`;
}

/** Format a frequency in Hz with an SI prefix. */
export function freqStr(f: number, digits = 3) {
  const units: [number, string][] = [[1e18, "EHz"], [1e15, "PHz"], [1e12, "THz"], [1e9, "GHz"], [1e6, "MHz"], [1e3, "kHz"], [1, "Hz"]];
  for (const [k, u] of units) if (f >= k * 0.9999) return f / k >= 1000 ? `${sci(f, digits)} Hz` : `${Number((f / k).toPrecision(digits))} ${u}`;
  return `${sci(f, digits)} Hz`;
}

/** Format an energy in eV with a prefix. */
export function evStr(e: number, digits = 3) {
  const units: [number, string][] = [[1e6, "MeV"], [1e3, "keV"], [1, "eV"], [1e-3, "meV"], [1e-6, "μeV"]];
  for (const [k, u] of units) if (Math.abs(e) >= k * 0.9999) return `${Number((e / k).toPrecision(digits))} ${u}`;
  return `${sci(e, digits)} eV`;
}
