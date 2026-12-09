// Shared helpers for group c2 chemistry simulations (solutions, thermochemistry,
// acids and bases, redox): number formatting, a play/pause control and a seeded RNG.

import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "../../ui";

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export const sup = (n: number | string) => String(n).split("").map((c) => SUP[c] ?? c).join("");

/** Scientific notation with Unicode superscripts, e.g. sci(3.2e-5) → "3.2 × 10⁻⁵". */
export function sci(x: number, sig = 2): string {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const sign = x < 0 ? "−" : "";
  const a = Math.abs(x);
  let e = Math.floor(Math.log10(a));
  let m = Number((a / 10 ** e).toFixed(sig - 1));
  if (m >= 10) { m /= 10; e += 1; }
  return `${sign}${m.toFixed(sig - 1)} × 10${sup(e)}`;
}

/** Signed number with a real minus sign and an explicit plus, e.g. "+6", "−2". */
export function signed(x: number, digits = 1): string {
  const r = Number(x.toFixed(digits));
  if (r === 0) return "0";
  return `${r > 0 ? "+" : "−"}${Math.abs(r).toLocaleString(undefined, { maximumFractionDigits: digits })}`;
}

/** Coefficient as written in equations: 1 → "", 0.5 → "½", 1.5 → "3/2", 2 → "2". */
export function coef(c: number): string {
  const a = Math.abs(c);
  if (Math.abs(a - 1) < 1e-9) return "";
  if (Math.abs(a - 0.5) < 1e-9) return "½";
  for (const d of [2, 3, 4]) {
    const n = a * d;
    if (Math.abs(n - Math.round(n)) < 1e-9 && Math.abs(a - Math.round(a)) > 1e-9) return `${Math.round(n)}/${d}`;
  }
  return String(Number(a.toFixed(3)));
}

/** Deterministic pseudo-random numbers in [0, 1) so particle layouts don't jump between renders. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function PlayButton({ running, done, onToggle, onRestart, labels = ["Play", "Pause", "Replay"] }: {
  running: boolean; done: boolean; onToggle: () => void; onRestart: () => void; labels?: [string, string, string];
}) {
  return done ? (
    <Button variant="secondary" onClick={onRestart}><RotateCcw aria-hidden className="size-4" /> {labels[2]}</Button>
  ) : (
    <Button onClick={onToggle}>{running ? <><Pause aria-hidden className="size-4" /> {labels[1]}</> : <><Play aria-hidden className="size-4" /> {labels[0]}</>}</Button>
  );
}

/** Pick a string param from an allowed list, falling back to the first entry. */
export function choice<T extends string>(v: unknown, allowed: readonly T[], fallback: T = allowed[0]): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/** Linear interpolation between two hex colours (#rrggbb), t in [0, 1]. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  const k = Math.min(1, Math.max(0, t));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}
