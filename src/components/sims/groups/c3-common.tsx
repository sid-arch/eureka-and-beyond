// Shared helpers for group c3 chemistry simulations.
import { Pause, Play } from "lucide-react";
import { Button } from "../../ui";
import type { Params } from "../shell";

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export const sup = (s: string | number) => String(s).split("").map((c) => SUP[c] ?? c).join("");

/** Scientific notation with Unicode superscripts: 1.8 × 10⁻¹⁰. Plain decimals for moderate sizes. */
export function sci(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const a = Math.abs(n);
  if (a >= 0.01 && a < 1e4) {
    const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3;
    return Number(n.toFixed(Math.max(d, digits - 1))).toLocaleString(undefined, { maximumFractionDigits: Math.max(d, digits - 1) });
  }
  let e = Math.floor(Math.log10(a));
  let m = n / 10 ** e;
  if (Math.abs(Number(m.toFixed(digits - 1))) >= 10) { e += 1; m = n / 10 ** e; }
  return `${m.toFixed(digits - 1)} × 10${sup(e)}`;
}

/** Read a string option from params, falling back when it is missing or not allowed. */
export function opt<T extends string>(p: Params | undefined, key: string, allowed: readonly T[], fallback: T): T {
  const v = p?.[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

export function flag(p: Params | undefined, key: string, fallback: boolean) {
  const v = p?.[key];
  return typeof v === "boolean" ? v : fallback;
}

/** Deterministic pseudo-random numbers in [0, 1) so layouts are stable. */
export function seeded(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function PlayPause({ running, onToggle }: { running: boolean; onToggle: () => void }) {
  return (
    <Button variant="secondary" size="sm" onClick={onToggle} aria-pressed={running}>
      {running ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
      {running ? "Pause" : "Play"}
    </Button>
  );
}

/** Small pill toggle used for on/off options. */
export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm font-semibold">
      <input type="checkbox" className="size-4 accent-[var(--chem)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/** Select menu that matches the sim controls. */
export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="h-9 w-full rounded-md border border-line bg-surface px-2 text-sm">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export const W = 480;
