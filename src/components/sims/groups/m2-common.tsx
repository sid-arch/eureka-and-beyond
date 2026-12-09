// Shared helpers for group m2's geometry and precalculus simulations.

import { useRef, type KeyboardEvent, type Ref, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import type { Params } from "../shell";

export type Pt = { x: number; y: number };
export const DEG = Math.PI / 180;
export const dist = (p: Pt, q: Pt) => Math.hypot(q.x - p.x, q.y - p.y);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const round = (v: number, step: number) => Math.round(v / step) * step;

/** Read a string parameter that must be one of the allowed values. */
export function str<T extends string>(p: Params | undefined, key: string, fallback: T, allowed: readonly T[]): T {
  const v = p?.[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

/** Angle (degrees, 0–180) at vertex v between rays v→p and v→q. */
export function angleAt(v: Pt, p: Pt, q: Pt) {
  const a1 = Math.atan2(p.y - v.y, p.x - v.x), a2 = Math.atan2(q.y - v.y, q.x - v.x);
  let d = Math.abs(a1 - a2) / DEG;
  if (d > 180) d = 360 - d;
  return d;
}

/**
 * Pointer dragging on an SVG drawn with a fixed viewBox. `onDrag` receives the
 * id of the handle being dragged and the pointer position in viewBox units.
 */
export function useSvgDrag<I>(W: number, H: number, onDrag: (id: I, x: number, y: number) => void) {
  const ref = useRef<SVGSVGElement>(null);
  const active = useRef<I | null>(null);
  const cb = useRef(onDrag);
  cb.current = onDrag;
  const pos = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  return {
    ref,
    start: (id: I) => (e: RPointerEvent) => {
      active.current = id;
      ref.current?.setPointerCapture(e.pointerId);
      const p = pos(e);
      cb.current(id, p.x, p.y);
    },
    svgProps: {
      onPointerMove: (e: RPointerEvent<SVGSVGElement>) => {
        if (active.current === null || !ref.current) return;
        const p = pos(e);
        cb.current(active.current, p.x, p.y);
      },
      onPointerUp: () => (active.current = null),
      onPointerCancel: () => (active.current = null),
    },
  };
}

/** Arrow-key handler: calls `move(dx, dy)` with ±1 steps (Shift = ×5). y is up. */
export const arrowKeys = (move: (dx: number, dy: number) => void) => (e: KeyboardEvent) => {
  const s = e.shiftKey ? 5 : 1;
  const d = ({ ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] } as Record<string, number[]>)[e.key];
  if (!d) return;
  e.preventDefault();
  move(d[0], d[1]);
};

/** A focusable, draggable point with a visible focus ring. */
export function Handle({ x, y, label, name, color = "var(--math)", onPointerDown, onKeyDown, r = 7 }: {
  x: number; y: number; label: string; name?: string; color?: string; r?: number;
  onPointerDown: (e: RPointerEvent) => void; onKeyDown: (e: KeyboardEvent) => void;
}) {
  return (
    <g tabIndex={0} role="button" aria-label={label} className="cursor-grab outline-none [&:focus-visible>.ring]:stroke-primary" onPointerDown={onPointerDown} onKeyDown={onKeyDown}>
      <circle className="ring" cx={x} cy={y} r={r + 9} fill={color} fillOpacity={0.14} stroke="transparent" strokeWidth={3} />
      <circle cx={x} cy={y} r={r} fill={color} stroke="var(--surface)" strokeWidth={2} />
      {name && <text x={x + 11} y={y - 11} fontSize="14" fontWeight="700" fill={color}>{name}</text>}
    </g>
  );
}

/** SVG frame used by the m2 sims (role="img" with a description). */
export function Svg({ W = 480, H = 400, label, children, svgRef, svgProps }: {
  W?: number; H?: number; label: string; children: ReactNode; svgRef?: Ref<SVGSVGElement>;
  svgProps?: Record<string, unknown>;
}) {
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full touch-none select-none" {...svgProps}>
      {children}
    </svg>
  );
}

/** Arc marking the angle at vertex (screen coords) from direction a1 to a2 (radians, screen y-down, counterclockwise as seen). */
export function AngleArc({ cx, cy, r, from, to, color, label, fill = true, labelR }: {
  cx: number; cy: number; r: number; from: number; to: number; color: string; label?: string; fill?: boolean; labelR?: number;
}) {
  // angles measured counterclockwise in math convention; screen y is flipped
  let sweep = to - from;
  while (sweep < 0) sweep += 2 * Math.PI;
  while (sweep >= 2 * Math.PI) sweep -= 2 * Math.PI;
  const p = (a: number, rr = r) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
  const [x1, y1] = p(from), [x2, y2] = p(from + sweep);
  const large = sweep > Math.PI ? 1 : 0;
  const mid = from + sweep / 2;
  const [lx, ly] = p(mid, labelR ?? r + 16);
  if (sweep < 1e-6) return null;
  return (
    <g>
      {fill && <path d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 0 ${x2},${y2} Z`} fill={color} fillOpacity={0.18} />}
      <path d={`M${x1},${y1} A${r},${r} 0 ${large} 0 ${x2},${y2}`} fill="none" stroke={color} strokeWidth={2} />
      {label && <text x={lx} y={ly + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={color}>{label}</text>}
    </g>
  );
}

/** Small right-angle box at vertex v (screen coords) along unit directions u and w. */
export function RightMark({ v, u, w, s = 12, color = "var(--ink)" }: { v: Pt; u: Pt; w: Pt; s?: number; color?: string }) {
  const a = { x: v.x + u.x * s, y: v.y + u.y * s }, b = { x: v.x + (u.x + w.x) * s, y: v.y + (u.y + w.y) * s }, c = { x: v.x + w.x * s, y: v.y + w.y * s };
  return <path d={`M${a.x},${a.y} L${b.x},${b.y} L${c.x},${c.y}`} fill="none" stroke={color} strokeWidth={1.5} />;
}

export function Arrow({ x1, y1, x2, y2, color, label, width = 3 }: { x1: number; y1: number; x2: number; y2: number; color: string; label?: string; width?: number }) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return null;
  const hl = Math.min(12, len * 0.5);
  const hx = x2 - hl * Math.cos(ang), hy = y2 - hl * Math.sin(ang);
  return (
    <g>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} />
      <polygon points={`${x2},${y2} ${hx + 6 * Math.sin(ang)},${hy - 6 * Math.cos(ang)} ${hx - 6 * Math.sin(ang)},${hy + 6 * Math.cos(ang)}`} fill={color} />
      {label && <text x={(x1 + x2) / 2 + 8} y={(y1 + y2) / 2 - 8} fontSize="14" fontWeight="700" fill={color}>{label}</text>}
    </g>
  );
}

/** Tick marks across segment pq (screen coords) to show congruence. */
export function Ticks({ p, q, n, color = "var(--ink)" }: { p: Pt; q: Pt; n: number; color?: string }) {
  const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  const L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const u = { x: (q.x - p.x) / L, y: (q.y - p.y) / L }, nn = { x: -u.y, y: u.x };
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const o = (i - (n - 1) / 2) * 5;
        const c = { x: m.x + u.x * o, y: m.y + u.y * o };
        return <line key={i} x1={c.x - nn.x * 6} y1={c.y - nn.y * 6} x2={c.x + nn.x * 6} y2={c.y + nn.y * 6} stroke={color} strokeWidth={2} />;
      })}
    </g>
  );
}

/** Choice list as a native select (keyboard friendly, compact on phones). */
export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <select className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 font-normal" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Simplest radical form of √n for a non-negative integer n: returns [k, m] with √n = k√m. */
export function simplifyRoot(n: number): [number, number] {
  let k = 1, m = Math.round(n);
  for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; k *= f; }
  return [k, m];
}
export function rootLatex(n: number) {
  const [k, m] = simplifyRoot(n);
  if (m === 1) return `${k}`;
  return `${k === 1 ? "" : k}\\sqrt{${m}}`;
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
