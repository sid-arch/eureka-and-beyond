// Shared helpers for group m1 simulations (algebra readiness through Algebra 2).

import { useId, type ReactNode } from "react";
import { Select } from "../../ui";
import { fmt, type Params } from "../shell";

export const str = <T extends string>(p: Params | undefined, key: string, fallback: T, allowed: readonly T[]): T => {
  const v = p?.[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
};
export const bool = (p: Params | undefined, key: string, fallback: boolean) => (typeof p?.[key] === "boolean" ? (p[key] as boolean) : fallback);

export const gcd = (a: number, b: number): number => {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) [a, b] = [b, a % b];
  return a;
};
export const lcm = (a: number, b: number) => (a && b ? Math.abs(a * b) / gcd(a, b) : 0);

/** Signed term for "… + 3" / "… − 3" in LaTeX. */
export const plus = (v: number, digits = 2) => (v < 0 ? ` - ${fmt(-v, digits)}` : ` + ${fmt(v, digits)}`);
/** "(-3)" for negatives, "3" otherwise. */
export const paren = (v: number, digits = 2) => (v < 0 ? `(${fmt(v, digits)})` : fmt(v, digits));

/** LaTeX for a polynomial from coefficients, highest power first. */
export function polyLatex(coeffs: number[], v = "x", digits = 3) {
  const n = coeffs.length - 1;
  let out = "";
  coeffs.forEach((c, i) => {
    const p = n - i;
    if (Math.abs(c) < 1e-12) return;
    const mag = Math.abs(c);
    const coef = mag === 1 && p > 0 ? "" : fmt(mag, digits);
    const vp = p === 0 ? "" : p === 1 ? v : `${v}^{${p}}`;
    out += out ? (c < 0 ? " - " : " + ") : c < 0 ? "-" : "";
    out += coef + vp;
  });
  return out || "0";
}

/** Evaluate a polynomial (highest power first) by Horner's rule. */
export const horner = (coeffs: number[], x: number) => coeffs.reduce((acc, c) => acc * x + c, 0);

/** "Nice" ticks: 1, 2 or 5 times a power of ten. */
export function niceTicks(lo: number, hi: number, count = 5) {
  const span = hi - lo || 1;
  const raw = span / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((t) => t >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return { ticks: out, step };
}

/** Labeled dropdown for choosing among many presets. */
export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <Select id={id} className="w-full" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    </div>
  );
}

/** Small inline note under the controls. */
export const Note = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;

/** Box for a formula or equation in the controls column. */
export const EqBox = ({ children, tone = "math" }: { children: ReactNode; tone?: "math" | "chem" | "physics" }) => (
  <div className={tone === "math" ? "rounded-lg bg-math-soft px-3 py-2" : tone === "chem" ? "rounded-lg bg-chem-soft px-3 py-2" : "rounded-lg bg-physics-soft px-3 py-2"}>{children}</div>
);

/** Deterministic pseudo-random generator (mulberry32). */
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

/** Pointer position in SVG viewBox units. */
export function svgPoint(svg: SVGSVGElement | null, clientX: number, clientY: number, W: number, H: number) {
  if (!svg) return { x: 0, y: 0 };
  const r = svg.getBoundingClientRect();
  return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
}

/** Arrow-key handler returning [dx, dy] steps (Shift = bigger). */
export function arrowDelta(e: { key: string; shiftKey: boolean }, small: number, big: number): [number, number] | null {
  const s = e.shiftKey ? big : small;
  const d = ({ ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] } as Record<string, [number, number]>)[e.key];
  return d ?? null;
}

export const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
