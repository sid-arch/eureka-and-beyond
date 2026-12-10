// Shared helpers for group m1 simulations (algebra readiness through Algebra 2).

import { useId, type PointerEvent, type ReactNode, type Ref } from "react";
import { Select } from "../../ui";
import { fmt, scale, type Params } from "../shell";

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

/** Coordinate frame with independent "nice" ticks on each axis. Children get the scales via render prop. */
export function GraphFrame({ xMin, xMax, yMin, yMax, W = 480, H = 360, label, children, svgRef, onPointerMove, onPointerUp, xLabel, yLabel, pad = 0, xTicks }: {
  xMin: number; xMax: number; yMin: number; yMax: number; W?: number; H?: number; label: string; pad?: number;
  children: (sx: (v: number) => number, sy: (v: number) => number) => ReactNode;
  svgRef?: Ref<SVGSVGElement>; onPointerMove?: (e: PointerEvent<SVGSVGElement>) => void; onPointerUp?: () => void; xLabel?: string; yLabel?: string; xTicks?: { v: number; label: string }[];
}) {
  const sx = scale(xMin, xMax, pad, W - pad);
  const sy = scale(yMin, yMax, H - pad, pad);
  const xt = xTicks ? xTicks.map((t) => t.v) : niceTicks(xMin, xMax, 8).ticks;
  const yt = niceTicks(yMin, yMax, 7).ticks;
  const ax = yMin <= 0 && yMax >= 0 ? sy(0) : H - pad;
  const ay = xMin <= 0 && xMax >= 0 ? sx(0) : pad;
  const clip = useId().replace(/:/g, "");
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full touch-none select-none" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <defs><clipPath id={`c${clip}`}><rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} /></clipPath></defs>
      {xt.map((x) => <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={pad} y2={H - pad} stroke="var(--line)" />)}
      {yt.map((y) => <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={pad} x2={W - pad} stroke="var(--line)" />)}
      <line x1={pad} x2={W - pad} y1={ax} y2={ax} stroke="var(--muted)" strokeWidth={1.5} />
      <line y1={pad} y2={H - pad} x1={ay} x2={ay} stroke="var(--muted)" strokeWidth={1.5} />
      {xt.filter((x) => x !== 0).map((x, i) => <text key={`lx${x}`} x={sx(x)} y={Math.min(H - 4, ax + 15)} textAnchor="middle" fontSize="12" fill="var(--muted)">{xTicks ? xTicks.filter((t) => t.v !== 0)[i]?.label : fmt(x, 2)}</text>)}
      {yt.filter((y) => y !== 0).map((y) => <text key={`ly${y}`} x={Math.max(ay - 5, 30)} y={sy(y) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{fmt(y, 2)}</text>)}
      {xLabel && <text x={W - pad - 4} y={ax - 6} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--muted)">{xLabel}</text>}
      {yLabel && <text x={ay + 6} y={pad + 14} fontSize="12" fontWeight="700" fill="var(--muted)">{yLabel}</text>}
      <g clipPath={`url(#c${clip})`}>{children(sx, sy)}</g>
    </svg>
  );
}

/** SVG path for y = f(x), broken at gaps, discontinuities and far-off values. */
export function fnPath(f: (x: number) => number, x0: number, x1: number, sx: (v: number) => number, sy: (v: number) => number, yMin: number, yMax: number, n = 400) {
  let d = "";
  let pen = false;
  let prev = NaN;
  const span = yMax - yMin;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = f(x);
    if (!Number.isFinite(y) || y < yMin - span * 3 || y > yMax + span * 3 || (pen && Math.abs(y - prev) > span * 2)) { pen = false; prev = y; continue; }
    d += `${pen ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
    pen = true;
    prev = y;
  }
  return d;
}

/** Endpoints of the line ax + by = c inside a window, or null. */
export function lineSegment(a: number, b: number, c: number, xMin: number, xMax: number) {
  if (Math.abs(b) > 1e-12) return [[xMin, (c - a * xMin) / b], [xMax, (c - a * xMax) / b]] as const;
  if (Math.abs(a) > 1e-12) return [[c / a, -1e4], [c / a, 1e4]] as const;
  return null;
}
