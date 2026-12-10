// Shared pieces for the group m4 calculus simulations: a stacked graph panel,
// parameter parsing, numerical helpers and small SVG primitives.

import { Pause, Play } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../ui";
import type { Params } from "../shell";
import { scale } from "../shell";

export const W = 480;

/** Reads a string parameter, accepting only the allowed values. */
export const str = <T extends string>(p: Params | undefined, key: string, fallback: T, allowed: readonly T[]): T => {
  const v = p?.[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
};

export const bool = (p: Params | undefined, key: string, fallback: boolean) => {
  const v = p?.[key];
  return typeof v === "boolean" ? v : fallback;
};

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Composite Simpson's rule with n (even) subintervals. */
export function simpson(f: (x: number) => number, a: number, b: number, n = 400) {
  if (a === b) return 0;
  const m = n % 2 ? n + 1 : n;
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

/** Central difference estimate of f′(x). */
export const numDeriv = (f: (x: number) => number, x: number, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

/** All roots of g on [a, b] found by scanning for sign changes and bisecting. */
export function roots(g: (x: number) => number, a: number, b: number, n = 600): number[] {
  const out: number[] = [];
  let x0 = a, y0 = g(a);
  if (Math.abs(y0) < 1e-12) out.push(a);
  for (let i = 1; i <= n; i++) {
    const x1 = a + ((b - a) * i) / n;
    const y1 = g(x1);
    if (Math.abs(y1) < 1e-12) out.push(x1);
    else if (Number.isFinite(y0) && Number.isFinite(y1) && Math.abs(y0) >= 1e-12 && y0 * y1 < 0) {
      let lo = x0, hi = x1, flo = y0;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2, fm = g(mid);
        if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
      }
      const r = (lo + hi) / 2;
      // Reject sign changes caused by a pole rather than a zero.
      if (Math.abs(g(r)) < 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1))) out.push(r);
    }
    x0 = x1; y0 = y1;
  }
  return out.filter((r, i) => i === 0 || Math.abs(r - out[i - 1]) > 1e-7);
}

export function niceStep(range: number) {
  const raw = range / 6;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Path for y = f(x), broken where f is undefined or far outside the window. */
export function fnPath(f: (x: number) => number, x0: number, x1: number, sx: (x: number) => number, sy: (y: number) => number, yr: [number, number], n = 240) {
  let d = "", pen = false, prev = NaN;
  const span = yr[1] - yr[0];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = f(x);
    if (!Number.isFinite(y) || y < yr[0] - span || y > yr[1] + span || (pen && Math.abs(y - prev) > span * 1.5)) { pen = false; prev = y; continue; }
    d += `${pen ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
    pen = true; prev = y;
  }
  return d;
}

/** Path through a list of points in data coordinates. */
export const pointsPath = (pts: [number, number][], sx: (x: number) => number, sy: (y: number) => number) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join("");

/** A labelled coordinate panel; children receive nothing but can use the same scales via makeScales. */
export function Panel({ xr, yr, h, label, title, children, w = W, xTicks = true, yTicks = true, xStep, yStep }: {
  xr: [number, number]; yr: [number, number]; h: number; label: string; title?: ReactNode; children: ReactNode; w?: number; xTicks?: boolean; yTicks?: boolean; xStep?: number; yStep?: number;
}) {
  const sx = scale(xr[0], xr[1], 0, w);
  const sy = scale(yr[0], yr[1], h, 0);
  const xs = grid(xr, xStep ?? niceStep(xr[1] - xr[0]));
  const ys = grid(yr, yStep ?? niceStep(yr[1] - yr[0]));
  const y0 = yr[0] <= 0 && yr[1] >= 0 ? sy(0) : h;
  const x0 = xr[0] <= 0 && xr[1] >= 0 ? sx(0) : 0;
  return (
    <div className="relative">
      {title && <div className="mb-1 px-1 text-sm sm:pointer-events-none sm:absolute sm:left-2 sm:top-1.5 sm:mb-0 sm:max-w-[90%] sm:rounded sm:bg-surface/85 sm:px-1.5 sm:py-0.5">{title}</div>}
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block h-auto w-full select-none">
        {xs.map((x) => <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={h} stroke="var(--line)" />)}
        {ys.map((y) => <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={0} x2={w} stroke="var(--line)" />)}
        {yr[0] <= 0 && yr[1] >= 0 && <line x1={0} x2={w} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" strokeWidth={1.5} />}
        {xr[0] <= 0 && xr[1] >= 0 && <line y1={0} y2={h} x1={sx(0)} x2={sx(0)} stroke="var(--muted)" strokeWidth={1.5} />}
        {xTicks && xs.filter((x) => Math.abs(x) > 1e-9 && sx(x) > 12 && sx(x) < w - 12).map((x) => (
          <text key={`lx${x}`} x={sx(x)} y={Math.min(h - 4, Math.max(12, y0 + 15))} textAnchor="middle" fontSize="12" fill="var(--muted)">{tick(x)}</text>
        ))}
        {yTicks && ys.filter((y) => Math.abs(y) > 1e-9 && sy(y) > 26 && sy(y) < h - 8).map((y) => (
          <text key={`ly${y}`} x={x0 < 34 ? x0 + 5 : Math.min(w - 4, x0 - 5)} y={sy(y) + 4} textAnchor={x0 < 34 ? "start" : "end"} fontSize="12" fill="var(--muted)">{tick(y)}</text>
        ))}
        {children}
      </svg>
    </div>
  );
}

const tick = (v: number) => (Math.abs(v) >= 1000 ? `${Number((v / 1000).toFixed(1))}k` : `${Number(v.toFixed(4))}`);

function grid(r: [number, number], step: number) {
  const out: number[] = [];
  for (let v = Math.ceil(r[0] / step) * step; v <= r[1] + 1e-9; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

/** Scales matching a Panel with the same ranges and size. */
export const makeScales = (xr: [number, number], yr: [number, number], h: number, w = W) => ({ sx: scale(xr[0], xr[1], 0, w), sy: scale(yr[0], yr[1], h, 0) });

/** An arrow between two screen points. */
export function Arrow({ x1, y1, x2, y2, color, width = 3, head = 9 }: { x1: number; y1: number; x2: number; y2: number; color: string; width?: number; head?: number }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return null;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const hl = Math.min(head, len * 0.6);
  const bx = x2 - ux * hl, by = y2 - uy * hl;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${bx - uy * hl * 0.55},${by + ux * hl * 0.55} ${bx + uy * hl * 0.55},${by - ux * hl * 0.55}`} fill={color} />
    </g>
  );
}

/** Play/pause button used by the animated simulations (they all start paused). */
export function PlayPause({ running, onToggle, label = "Play" }: { running: boolean; onToggle: () => void; label?: string }) {
  return (
    <Button variant="secondary" size="sm" onClick={onToggle}>
      {running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> {label}</>}
    </Button>
  );
}

/** A small checkbox with a label, at least 24 px tall. */
export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-6 items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4" /> {children}
    </label>
  );
}

/** A tinted box for a formula or a sentence. */
export const Note = ({ children, tone = "math" }: { children: ReactNode; tone?: "math" | "muted" }) => (
  <div className={tone === "math" ? "overflow-x-auto rounded-lg bg-math-soft px-3 py-2 text-sm" : "text-xs text-muted"}>{children}</div>
);
