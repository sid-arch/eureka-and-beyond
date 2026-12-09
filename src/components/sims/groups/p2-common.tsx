// Shared drawing helpers for group p2's rotation and gravitation simulations.

import { Pause, Play, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../ui";

export const W = 480;
export const G = 9.8;
export const TAU = 2 * Math.PI;

/** Straight arrow from (x1,y1) to (x2,y2) with a filled head; draws nothing when it is too short to see. */
export function Arrow({ x1, y1, x2, y2, color, width = 3, head = 9, dashed }: { x1: number; y1: number; x2: number; y2: number; color: string; width?: number; head?: number; dashed?: boolean }) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 2) return null;
  const ux = dx / len, uy = dy / len;
  const h = Math.min(head, len * 0.6);
  const bx = x2 - ux * h, by = y2 - uy * h;
  const px = -uy * h * 0.5, py = ux * h * 0.5;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? "5 4" : undefined} />
      <path d={`M${x2},${y2} L${bx + px},${by + py} L${bx - px},${by - py} Z`} fill={color} />
    </g>
  );
}

/** Curved arrow around (cx,cy) showing a sense of rotation: +1 counterclockwise on screen, −1 clockwise. */
export function SpinArrow({ cx, cy, r, sense, color }: { cx: number; cy: number; r: number; sense: number; color: string }) {
  if (!sense) return null;
  const a0 = -0.35 * Math.PI, a1 = -0.95 * Math.PI; // upper arc, drawn on screen (y down)
  const [s, e] = sense > 0 ? [a0, a1] : [a1, a0];
  const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  const [sx, sy] = p(s), [ex, ey] = p(e);
  const sweep = sense > 0 ? 0 : 1;
  // Tangent direction at the end, pointing along the motion.
  const dir = sense > 0 ? [Math.sin(e), -Math.cos(e)] : [-Math.sin(e), Math.cos(e)];
  const h = 8;
  const bx = ex - dir[0] * h, by = ey - dir[1] * h;
  return (
    <g>
      <path d={`M${sx},${sy} A${r},${r} 0 0 ${sweep} ${bx},${by}`} fill="none" stroke={color} strokeWidth={2.5} />
      <path d={`M${ex},${ey} L${bx - dir[1] * 4.5},${by + dir[0] * 4.5} L${bx + dir[1] * 4.5},${by - dir[0] * 4.5} Z`} fill={color} />
    </g>
  );
}

/** Play/Pause plus a restart button. */
export function RunControls({ running, onToggle, onRestart, playLabel = "Play", restartLabel = "Restart", disabled }: { running: boolean; onToggle: () => void; onRestart: () => void; playLabel?: string; restartLabel?: string; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={onToggle} disabled={disabled}>
        {running ? <><Pause aria-hidden className="size-4" /> Pause</> : <><Play aria-hidden className="size-4" /> {playLabel}</>}
      </Button>
      <Button variant="secondary" onClick={onRestart}><RotateCcw aria-hidden className="size-4" /> {restartLabel}</Button>
    </div>
  );
}

/** Vertical energy bars with a dashed total line. Values may be negative (drawn below the zero line). */
export function EnergyBars({ x, y0, height, bars, max, min = 0, total }: { x: number; y0: number; height: number; bars: { label: string; value: number; color: string }[]; max: number; min?: number; total?: number }): ReactNode {
  const span = Math.max(1e-9, max - min);
  const yOf = (v: number) => y0 + height - ((v - min) / span) * height;
  const zero = yOf(0);
  const bw = 34, gap = 10;
  return (
    <g>
      <line x1={x - 4} y1={zero} x2={x + bars.length * (bw + gap)} y2={zero} stroke="var(--muted)" />
      {bars.map((b, i) => {
        const y = yOf(Math.max(min, Math.min(max, b.value)));
        return (
          <g key={b.label}>
            <rect x={x + i * (bw + gap)} y={Math.min(y, zero)} width={bw} height={Math.max(0, Math.abs(zero - y))} rx={3} fill={b.color} />
            <text x={x + i * (bw + gap) + bw / 2} y={y0 + height + 16} textAnchor="middle" fontSize="12" fill="var(--muted)">{b.label}</text>
          </g>
        );
      })}
      {total !== undefined && Number.isFinite(total) && (
        <>
          <line x1={x - 4} y1={yOf(total)} x2={x + bars.length * (bw + gap) - gap} y2={yOf(total)} stroke="var(--ink)" strokeDasharray="4 3" />
          <text x={x - 4} y={yOf(total) - 5} fontSize="11" fill="var(--muted)">total</text>
        </>
      )}
    </g>
  );
}

/** "Nice" upper bound for an axis. */
export function niceMax(v: number) {
  if (!Number.isFinite(v) || v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (v <= m * p + 1e-12) return m * p;
  return 10 * p;
}

/** Spokes and a reference mark for a wheel rotated by angle (radians, counterclockwise positive in physics; drawn on screen with y down). */
export function Wheel({ cx, cy, r, angle, fill = "var(--physics-soft)", stroke = "var(--physics)", spokes = 4, hoop }: { cx: number; cy: number; r: number; angle: number; fill?: string; stroke?: string; spokes?: number; hoop?: boolean }) {
  const lines = [];
  for (let k = 0; k < spokes; k++) {
    const a = -angle + (k * Math.PI) / spokes; // screen angle (y down): physics CCW = negative screen angle
    lines.push(<line key={k} x1={cx - r * Math.cos(a)} y1={cy - r * Math.sin(a)} x2={cx + r * Math.cos(a)} y2={cy + r * Math.sin(a)} stroke={stroke} strokeWidth={1.5} opacity={0.55} />);
  }
  const mx = cx + r * Math.cos(-angle), my = cy + r * Math.sin(-angle);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={hoop ? "none" : fill} stroke={stroke} strokeWidth={hoop ? 7 : 2.5} />
      {lines}
      <line x1={cx} y1={cy} x2={mx} y2={my} stroke="var(--ink)" strokeWidth={2.5} />
      <circle cx={cx} cy={cy} r={3.5} fill="var(--ink)" />
    </g>
  );
}
