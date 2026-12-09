// Shared drawing helpers for the p1 mechanics simulations (forces, energy, momentum).

import { Pause, Play, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../ui";
import { fmt, scale } from "../shell";

export const W = 480;
export const G = 9.8;

/** An arrow from (x1, y1) to (x2, y2) with a filled head; nothing is drawn for near-zero length. */
export function Arrow({ x1, y1, x2, y2, color, label, width = 3, dashed, labelPos = "end", labelDx = 0, labelDy = 0 }: {
  x1: number; y1: number; x2: number; y2: number; color: string; label?: ReactNode; width?: number; dashed?: boolean;
  labelPos?: "end" | "mid"; labelDx?: number; labelDy?: number;
}) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (!(len > 1.5)) return null;
  const ux = dx / len, uy = dy / len;
  const head = Math.min(10, len * 0.6);
  const bx = x2 - ux * head, by = y2 - uy * head;
  const hw = head * 0.55;
  const lx = labelPos === "end" ? x2 + ux * 12 : (x1 + x2) / 2 - uy * 12;
  const ly = labelPos === "end" ? y2 + uy * 12 + 4 : (y1 + y2) / 2 + ux * 12 + 4;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dashed ? "5 4" : undefined} strokeLinecap="round" />
      <path d={`M${x2},${y2} L${bx - uy * hw},${by + ux * hw} L${bx + uy * hw},${by - ux * hw} Z`} fill={color} />
      {label != null && (
        <text x={lx + labelDx} y={ly + labelDy} textAnchor="middle" fontSize="12" fontWeight="700" fill={color}>{label}</text>
      )}
    </g>
  );
}

/** Play/Pause plus restart for animated sims. */
export function PlayControls({ running, onToggle, onRestart, playLabel = "Play", done }: {
  running: boolean; onToggle: () => void; onRestart: () => void; playLabel?: string; done?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {done ? (
        <Button onClick={onRestart}><RotateCcw aria-hidden className="size-4" /> Replay</Button>
      ) : (
        <Button onClick={onToggle}>{running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> {playLabel}</>}</Button>
      )}
      {!done && (
        <Button variant="secondary" onClick={onRestart}><RotateCcw aria-hidden className="size-4" /> Restart</Button>
      )}
    </div>
  );
}

export interface Series { pts: [number, number][]; color: string; width?: number; dashed?: boolean }

/** A small x–y plot with axes, tick labels and any number of line series. */
export function Plot({ x, y, w, h, xDom, yDom, series, xLabel, yLabel, children, xTicks, yTicks, fill }: {
  x: number; y: number; w: number; h: number; xDom: [number, number]; yDom: [number, number]; series: Series[];
  xLabel: string; yLabel: string; children?: (sx: (v: number) => number, sy: (v: number) => number) => ReactNode;
  xTicks?: number[]; yTicks?: number[]; fill?: { pts: [number, number][]; color: string; opacity?: number }[];
}) {
  const sx = scale(xDom[0], xDom[1], x, x + w), sy = scale(yDom[0], yDom[1], y + h, y);
  const zeroY = yDom[0] < 0 && yDom[1] > 0 ? sy(0) : y + h;
  const path = (pts: [number, number][]) => pts.map(([a, b], i) => `${i ? "L" : "M"}${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join("");
  const yt = yTicks ?? [yDom[0], yDom[1]];
  const xt = xTicks ?? [xDom[0], xDom[1]];
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="var(--surface)" opacity={0.6} />
      {fill?.map((f, i) => f.pts.length > 1 && (
        <path key={i} d={`M${sx(f.pts[0][0])},${zeroY} ${f.pts.map(([a, b]) => `L${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join(" ")} L${sx(f.pts[f.pts.length - 1][0])},${zeroY} Z`} fill={f.color} opacity={f.opacity ?? 0.25} />
      ))}
      <line x1={x} y1={zeroY} x2={x + w} y2={zeroY} stroke="var(--muted)" />
      <line x1={x} y1={y} x2={x} y2={y + h} stroke="var(--muted)" />
      {yt.map((v) => <text key={`y${v}`} x={x - 4} y={sy(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{fmt(v, 2)}</text>)}
      {xt.map((v) => <text key={`x${v}`} x={sx(v)} y={y + h + 12} textAnchor="middle" fontSize="10" fill="var(--muted)">{fmt(v, 3)}</text>)}
      <text x={x + w} y={y + h + 24} textAnchor="end" fontSize="11" fill="var(--muted)">{xLabel}</text>
      <text x={x + 4} y={y - 5} fontSize="11" fill="var(--muted)">{yLabel}</text>
      {series.map((s, i) => s.pts.length > 1 && <path key={i} d={path(s.pts)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dashed ? "5 4" : undefined} />)}
      {children?.(sx, sy)}
    </g>
  );
}

/** Domain that always has nonzero width and includes zero. */
export function niceDomain(values: number[], minSpan = 1, includeZero = true): [number, number] {
  const finite = values.filter(Number.isFinite);
  let lo = finite.length ? Math.min(...finite) : 0, hi = finite.length ? Math.max(...finite) : minSpan;
  if (includeZero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = includeZero && lo >= 0 ? 0 : mid - minSpan / 2; hi = lo + minSpan; if (includeZero && hi < 0) hi = 0; }
  const pad = (hi - lo) * 0.08;
  return [lo < 0 ? lo - pad : lo, hi + pad];
}

/** Read a "select"-type param, falling back when it isn't one of the options. */
export function pickParam<T extends string>(params: Record<string, unknown> | undefined, key: string, options: readonly T[], fallback: T): T {
  const v = params?.[key];
  return typeof v === "string" && (options as readonly string[]).includes(v) ? (v as T) : fallback;
}
