// Shared pieces for group p4's electricity and magnetism simulations.

import { Pause, Play, RotateCcw } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { Button } from "../../ui";
import type { Params } from "../shell";

export const W = 480;

/** Physical constants (SI). */
export const K_E = 8.99e9; // N·m²/C²
export const EPS0 = 8.85e-12; // F/m
export const MU0 = 4 * Math.PI * 1e-7; // T·m/A
export const E_CHARGE = 1.602e-19; // C

/** Read a string option from params, falling back when missing or not allowed. */
export const pickOpt = <T extends string>(p: Params | undefined, key: string, fallback: T, allowed: readonly T[]): T => {
  const v = p?.[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
};
export const pickBool = (p: Params | undefined, key: string, fallback: boolean) => {
  const v = p?.[key];
  return typeof v === "boolean" ? v : fallback;
};

/** Format a number in scientific notation with a Unicode exponent, e.g. 6.2 × 10⁵. */
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export function sci(n: number, digits = 2) {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(n)));
  if (e >= -2 && e <= 3) return Number(n.toPrecision(digits + 1)).toLocaleString(undefined, { maximumFractionDigits: 6 });
  const m = n / 10 ** e;
  const ms = Number(m.toFixed(digits));
  if (Math.abs(ms) >= 10) return sci(Math.sign(n) * 10 ** (e + 1), digits);
  return `${ms} × 10${String(e).split("").map((c) => SUP[c]).join("")}`;
}

export function PlayButton({ running, done, onToggle, onRestart, label = "Play" }: { running: boolean; done: boolean; onToggle: () => void; onRestart: () => void; label?: string }) {
  return done ? (
    <Button variant="secondary" onClick={onRestart}><RotateCcw aria-hidden className="size-4" /> Replay</Button>
  ) : (
    <Button onClick={onToggle}>{running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> {label}</>}</Button>
  );
}

/** Arrowhead markers coloured by the line that uses them (context-stroke), plus fixed-colour fallbacks. */
export function ArrowDefs({ id }: { id: string }) {
  const colors: [string, string][] = [["ink", "var(--ink)"], ["phys", "var(--physics)"], ["math", "var(--math)"], ["chem", "var(--chem)"], ["muted", "var(--muted)"], ["danger", "var(--danger)"], ["primary", "var(--primary)"], ["success", "var(--success)"]];
  return (
    <defs>
      {colors.map(([k, c]) => (
        <marker key={k} id={`${id}-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={c} />
        </marker>
      ))}
    </defs>
  );
}

/** An arrow from (x1,y1) to (x2,y2); hidden when shorter than 1 px. */
export function Arrow({ x1, y1, x2, y2, color = "ink", id, width = 2.5, dash }: { x1: number; y1: number; x2: number; y2: number; color?: string; id: string; width?: number; dash?: string }) {
  if (Math.hypot(x2 - x1, y2 - y1) < 1) return null;
  const css = color === "phys" ? "var(--physics)" : `var(--${color})`;
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={css} strokeWidth={width} strokeDasharray={dash} markerEnd={`url(#${id}-${color})`} />;
}

/** Symbol for a vector perpendicular to the page: dot (out) or cross (in). */
export function PerpSymbol({ x, y, r = 9, out, color = "var(--ink)", strokeWidth = 1.8 }: { x: number; y: number; r?: number; out: boolean; color?: string; strokeWidth?: number }) {
  const d = r * 0.6;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--surface)" stroke={color} strokeWidth={strokeWidth} />
      {out ? <circle cx={x} cy={y} r={Math.max(1.5, r * 0.25)} fill={color} /> : <path d={`M${x - d},${y - d} L${x + d},${y + d} M${x - d},${y + d} L${x + d},${y - d}`} stroke={color} strokeWidth={strokeWidth} />}
    </g>
  );
}

/** Keyboard handler for a draggable 2-D point: arrow keys nudge by `step`. */
export function arrowKeys(step: number, move: (dx: number, dy: number) => void) {
  return (e: KeyboardEvent) => {
    const k = e.key;
    const dx = k === "ArrowRight" ? step : k === "ArrowLeft" ? -step : 0;
    const dy = k === "ArrowUp" ? step : k === "ArrowDown" ? -step : 0;
    if (dx || dy) {
      e.preventDefault();
      move(dx, dy);
    }
  };
}

/** Small caption row used under some visuals. */
export function Legend({ items }: { items: { color: string; label: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 pb-2 text-xs text-muted">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: it.color }} />{it.label}</span>
      ))}
    </div>
  );
}

/** Toggle button styled like the Segmented control's options. */
export function Toggle({ label, pressed, onChange }: { label: string; pressed: boolean; onChange: (v: boolean) => void }) {
  return (
    <Button variant={pressed ? "primary" : "secondary"} size="sm" aria-pressed={pressed} onClick={() => onChange(!pressed)}>{label}</Button>
  );
}

/** Point at distance d along a polyline. */
export function pointAlong(pts: [number, number][], d: number): [number, number] {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (total === 0) return pts[0];
  let s = ((d % total) + total) % total;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s <= seg) {
      const f = seg === 0 ? 0 : s / seg;
      return [pts[i - 1][0] + f * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + f * (pts[i][1] - pts[i - 1][1])];
    }
    s -= seg;
  }
  return pts[pts.length - 1];
}
export function polyLength(pts: [number, number][]) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return total;
}
