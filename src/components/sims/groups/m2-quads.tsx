// Group m2: quadrilaterals, composite areas, cross sections and solids of
// revolution.

import { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { DEG, Select, str, Svg, Ticks, type Pt } from "./m2-common";

const poly = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

// ---------------------------------------------------------------------------
// Quadrilaterals
// ---------------------------------------------------------------------------

export type QuadKind = "parallelogram" | "rectangle" | "rhombus" | "square" | "trapezoid" | "isosceles" | "kite";

/** Vertices A, B, C, D (counterclockwise from bottom-left) for each kind from its parameters. */
export function quadVertices(kind: QuadKind, p: number[]): Pt[] {
  const [p1, p2, p3, p4] = p;
  switch (kind) {
    case "parallelogram": { const dx = p2 * Math.cos(p3 * DEG), dy = p2 * Math.sin(p3 * DEG); return [{ x: 0, y: 0 }, { x: p1, y: 0 }, { x: p1 + dx, y: dy }, { x: dx, y: dy }]; }
    case "rectangle": return [{ x: 0, y: 0 }, { x: p1, y: 0 }, { x: p1, y: p2 }, { x: 0, y: p2 }];
    case "rhombus": { const dx = p1 * Math.cos(p3 * DEG), dy = p1 * Math.sin(p3 * DEG); return [{ x: 0, y: 0 }, { x: p1, y: 0 }, { x: p1 + dx, y: dy }, { x: dx, y: dy }]; }
    case "square": return [{ x: 0, y: 0 }, { x: p1, y: 0 }, { x: p1, y: p1 }, { x: 0, y: p1 }];
    case "trapezoid": return [{ x: 0, y: 0 }, { x: p1, y: 0 }, { x: p4 + p2, y: p3 }, { x: p4, y: p3 }];
    case "isosceles": { const o = (p1 - p2) / 2; return [{ x: 0, y: 0 }, { x: p1, y: 0 }, { x: o + p2, y: p3 }, { x: o, y: p3 }]; }
    case "kite": return [{ x: 0, y: -p3 }, { x: p1, y: 0 }, { x: 0, y: p2 }, { x: -p1, y: 0 }];
  }
}

const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) < tol;
/** Measured properties of quadrilateral ABCD. */
export function quadProps(V: Pt[]) {
  const side = (i: number) => Math.hypot(V[(i + 1) % 4].x - V[i].x, V[(i + 1) % 4].y - V[i].y);
  const s = [0, 1, 2, 3].map(side);
  const vec = (i: number) => ({ x: V[(i + 1) % 4].x - V[i].x, y: V[(i + 1) % 4].y - V[i].y });
  const par = (i: number, j: number) => { const u = vec(i), w = vec(j); return near(u.x * w.y - u.y * w.x, 0, 1e-6 * (s[i] * s[j] + 1)); };
  const ang = [0, 1, 2, 3].map((i) => { const u = vec((i + 3) % 4), w = vec(i); const c = (-u.x * w.x - u.y * w.y) / (s[(i + 3) % 4] * s[i]); return Math.acos(Math.max(-1, Math.min(1, c))) / DEG; });
  const d1 = Math.hypot(V[2].x - V[0].x, V[2].y - V[0].y), d2 = Math.hypot(V[3].x - V[1].x, V[3].y - V[1].y);
  const m1 = { x: (V[0].x + V[2].x) / 2, y: (V[0].y + V[2].y) / 2 }, m2 = { x: (V[1].x + V[3].x) / 2, y: (V[1].y + V[3].y) / 2 };
  const perp = near((V[2].x - V[0].x) * (V[3].x - V[1].x) + (V[2].y - V[0].y) * (V[3].y - V[1].y), 0, 1e-6);
  const pairs = (par(0, 2) ? 1 : 0) + (par(1, 3) ? 1 : 0);
  const allEq = near(s[0], s[1]) && near(s[1], s[2]) && near(s[2], s[3]);
  const right = ang.every((a) => near(a, 90, 1e-4));
  const legsEq = par(0, 2) && !par(1, 3) ? near(s[1], s[3]) : par(1, 3) && !par(0, 2) ? near(s[0], s[2]) : false;
  const kite = !allEq && ((near(s[0], s[1]) && near(s[2], s[3])) || (near(s[1], s[2]) && near(s[3], s[0])));
  const name = pairs === 2 ? (allEq && right ? "square" : right ? "rectangle" : allEq ? "rhombus" : "parallelogram") : pairs === 1 ? (legsEq ? "isosceles trapezoid" : "trapezoid") : kite ? "kite" : "quadrilateral";
  return { s, ang, d1, d2, bisect: near(m1.x, m2.x) && near(m1.y, m2.y), congruentDiagonals: near(d1, d2), perp, pairs, name, m1 };
}

const QSPEC: Record<QuadKind, { label: string; sliders: { label: string; min: number; max: number; step: number; def: number; unit?: string }[] }> = {
  parallelogram: { label: "Parallelogram", sliders: [{ label: "Base AB", min: 2, max: 8, step: 0.5, def: 6 }, { label: "Side AD", min: 2, max: 6, step: 0.5, def: 4 }, { label: "Angle A", min: 30, max: 150, step: 1, def: 60, unit: "°" }] },
  rectangle: { label: "Rectangle", sliders: [{ label: "Length AB", min: 2, max: 8, step: 0.5, def: 6 }, { label: "Width AD", min: 1, max: 6, step: 0.5, def: 3.5 }] },
  rhombus: { label: "Rhombus", sliders: [{ label: "Side", min: 2, max: 6, step: 0.5, def: 4.5 }, { label: "(unused)", min: 0, max: 1, step: 1, def: 0 }, { label: "Angle A", min: 30, max: 150, step: 1, def: 60, unit: "°" }] },
  square: { label: "Square", sliders: [{ label: "Side", min: 2, max: 6, step: 0.5, def: 4.5 }] },
  trapezoid: { label: "Trapezoid", sliders: [{ label: "Base AB", min: 3, max: 9, step: 0.5, def: 8 }, { label: "Base DC", min: 1, max: 8, step: 0.5, def: 4 }, { label: "Height", min: 1, max: 5, step: 0.5, def: 3.5 }, { label: "Shift of top base", min: -2, max: 4, step: 0.5, def: 1 }] },
  isosceles: { label: "Isosceles trapezoid", sliders: [{ label: "Base AB", min: 3, max: 9, step: 0.5, def: 8 }, { label: "Base DC", min: 1, max: 8, step: 0.5, def: 4 }, { label: "Height", min: 1, max: 5, step: 0.5, def: 3.5 }] },
  kite: { label: "Kite", sliders: [{ label: "Half-width", min: 1, max: 4, step: 0.5, def: 2.5 }, { label: "Top length", min: 0.5, max: 4, step: 0.5, def: 1.5 }, { label: "Bottom length", min: 0.5, max: 5, step: 0.5, def: 4 }] },
};

export function QuadrilateralLab({ params }: SimProps) {
  const initKind = str(params, "kind", "parallelogram", Object.keys(QSPEC) as QuadKind[]);
  const defs = (k: QuadKind) => QSPEC[k].sliders.map((s) => s.def);
  const [kind, setKind] = useState<QuadKind>(initKind);
  const [p, setP] = useState(defs(initKind));
  const W = 480, H = 360;
  const V = quadVertices(kind, p);
  const pr = quadProps(V);
  const xs = V.map((v) => v.x), ys = V.map((v) => v.y);
  const s = Math.min(400 / (Math.max(...xs) - Math.min(...xs)), 280 / (Math.max(...ys) - Math.min(...ys)));
  const ox = (W - (Math.max(...xs) - Math.min(...xs)) * s) / 2 - Math.min(...xs) * s;
  const oy = (H + (Math.max(...ys) - Math.min(...ys)) * s) / 2 + Math.min(...ys) * s;
  const P = (q: Pt) => ({ x: ox + q.x * s, y: oy - q.y * s });
  const S = V.map(P);
  const names = ["A", "B", "C", "D"];
  const cen = P({ x: xs.reduce((a, b) => a + b) / 4, y: ys.reduce((a, b) => a + b) / 4 });
  const trap = pr.pairs === 1;
  const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const tickGroups: number[] = [];
  pr.s.forEach((len, i) => { const j = pr.s.findIndex((l) => near(l, len)); tickGroups[i] = [...new Set(pr.s.map((l) => pr.s.findIndex((m) => near(m, l))))].indexOf(j) + 1; });
  const groupCount = new Set(tickGroups).size;
  return (
    <SimShell
      subject="mathematics"
      title="Quadrilateral properties"
      onReset={() => { setKind(initKind); setP(defs(initKind)); }}
      visual={
        <Svg W={W} H={H} label={`${pr.name} ABCD with sides ${pr.s.map((x) => fmt(x, 2)).join(", ")} and angles ${pr.ang.map((a) => fmt(a, 0)).join(", ")} degrees.`}>
          <polygon points={poly(S)} fill="var(--math)" fillOpacity={0.12} stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          <line x1={S[0].x} y1={S[0].y} x2={S[2].x} y2={S[2].y} stroke="var(--physics)" strokeWidth={2} strokeDasharray="6 4" />
          <line x1={S[1].x} y1={S[1].y} x2={S[3].x} y2={S[3].y} stroke="var(--chem)" strokeWidth={2} strokeDasharray="6 4" />
          {trap && (() => { const legs = pr.s.length && quadPropsLegs(V); const a = P(mid(V[legs[0]], V[(legs[0] + 1) % 4])), b = P(mid(V[legs[1]], V[(legs[1] + 1) % 4])); return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--success)" strokeWidth={3} />; })()}
          {groupCount < 4 && S.map((q, i) => <Ticks key={i} p={q} q={S[(i + 1) % 4]} n={tickGroups[i]} />)}
          {pr.bisect && <circle cx={P(pr.m1).x} cy={P(pr.m1).y} r={5} fill="var(--ink)" />}
          {S.map((q, i) => {
            const dx = q.x - cen.x, dy = q.y - cen.y, L = Math.hypot(dx, dy) || 1;
            return (
              <g key={i}>
                <text x={q.x + (dx / L) * 18} y={q.y + (dy / L) * 18 + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{names[i]}</text>
                <text x={q.x - (dx / L) * 30} y={q.y - (dy / L) * 30 + 4} textAnchor="middle" fontSize="11" fill="var(--math)">{fmt(pr.ang[i], 0)}°</text>
              </g>
            );
          })}
        </Svg>
      }
      controls={
        <>
          <Select label="Shape" value={kind} onChange={(k) => { setKind(k); setP(defs(k)); }} options={(Object.keys(QSPEC) as QuadKind[]).map((k) => ({ value: k, label: QSPEC[k].label }))} />
          {QSPEC[kind].sliders.map((sl, i) => sl.label === "(unused)" ? null : (
            <Slider key={`${kind}${i}`} label={sl.label} value={p[i]} min={sl.min} max={sl.max} step={sl.step} unit={sl.unit} onChange={(v) => setP((o) => o.map((x, j) => (j === i ? v : x)))} />
          ))}
          <p className="text-sm text-muted">Dashed lines are the diagonals AC and BD.{trap ? " The green segment is the midsegment." : ""} Tick marks show congruent sides.</p>
        </>
      }
      readouts={[
        { label: "Most specific name", value: pr.name, emphasis: true },
        { label: "Pairs of parallel sides", value: pr.pairs },
        { label: "AB, BC, CD, DA", value: pr.s.map((x) => fmt(x, 2)).join(", ") },
        { label: "Diagonals AC, BD", value: `${fmt(pr.d1, 2)}, ${fmt(pr.d2, 2)}${pr.congruentDiagonals ? " (congruent)" : ""}` },
        { label: "Diagonals bisect each other?", value: pr.bisect ? "Yes" : "No" },
        { label: "Diagonals perpendicular?", value: pr.perp ? "Yes" : "No" },
        ...(trap ? [{ label: "Midsegment = average of bases", value: fmt(trapMid(V), 2), emphasis: true }] : [{ label: "∠A + ∠B", value: `${fmt(pr.ang[0] + pr.ang[1], 0)}°` }]),
      ]}
      assumptions={[
        "Parallelogram: both pairs of opposite sides parallel and congruent, opposite angles congruent, consecutive angles supplementary, diagonals bisect each other.",
        "Rectangle: a parallelogram with congruent diagonals. Rhombus: a parallelogram with perpendicular diagonals that bisect its angles. Square: both.",
        "Trapezoid: exactly one pair of parallel sides; the midsegment is parallel to the bases and equals half their sum. Isosceles trapezoids have congruent legs, base angles and diagonals.",
        "Kite: two pairs of consecutive congruent sides; its diagonals are perpendicular and one pair of opposite angles is congruent.",
      ]}
    />
  );
}
/** Indices i of the two legs (sides i → i+1) of a trapezoid. */
function quadPropsLegs(V: Pt[]) {
  const cr = (i: number, j: number) => { const u = { x: V[(i + 1) % 4].x - V[i].x, y: V[(i + 1) % 4].y - V[i].y }, w = { x: V[(j + 1) % 4].x - V[j].x, y: V[(j + 1) % 4].y - V[j].y }; return Math.abs(u.x * w.y - u.y * w.x); };
  return cr(0, 2) < cr(1, 3) ? [1, 3] : [0, 2];
}
/** Midsegment length of a trapezoid (average of the two parallel sides). */
export function trapMid(V: Pt[]) {
  const legs = quadPropsLegs(V);
  const bases = [0, 1, 2, 3].filter((i) => !legs.includes(i));
  const len = (i: number) => Math.hypot(V[(i + 1) % 4].x - V[i].x, V[(i + 1) % 4].y - V[i].y);
  return (len(bases[0]) + len(bases[1])) / 2;
}

// ---------------------------------------------------------------------------
// Composite figures
// ---------------------------------------------------------------------------

export type Composite = "house" | "track" | "frame" | "ell";
/** Pieces of a composite figure: [name, area, sign] (sign −1 for holes). */
export function compositePieces(kind: Composite, a: number, b: number, c: number): [string, number, 1 | -1][] {
  switch (kind) {
    case "house": return [["rectangle", a * b, 1], ["triangle", 0.5 * a * c, 1]];
    case "track": return [["rectangle", a * b, 1], ["two semicircles", Math.PI * (b / 2) ** 2, 1]];
    case "frame": return [["rectangle", a * b, 1], ["circular hole", Math.PI * c * c, -1]];
    case "ell": return [["full rectangle", a * b, 1], ["corner cut out", c * c, -1]];
  }
}
export const compositeArea = (kind: Composite, a: number, b: number, c: number) => compositePieces(kind, a, b, c).reduce((s, [, A, sg]) => s + sg * A, 0);

const CSPEC: Record<Composite, { label: string; names: [string, string, string]; def: [number, number, number] }> = {
  house: { label: "Rectangle + triangle", names: ["Width", "Wall height", "Roof height"], def: [8, 5, 3] },
  track: { label: "Rectangle + semicircles", names: ["Straight length", "Width (diameter)", "(none)"], def: [8, 4, 0] },
  frame: { label: "Rectangle − circle", names: ["Width", "Height", "Hole radius"], def: [8, 6, 2] },
  ell: { label: "L-shape (rectangle − square)", names: ["Width", "Height", "Cut-out side"], def: [8, 6, 3] },
};

export function CompositeArea({ params }: SimProps) {
  const initKind = str(params, "kind", "house", ["house", "track", "frame", "ell"] as const) as Composite;
  const initK = num(params, "k", 1, 0.5, 3);
  const [kind, setKind] = useState<Composite>(initKind);
  const [d, setD] = useState<[number, number, number]>(CSPEC[initKind].def);
  const [k, setK] = useState(initK);
  const [a, b, cRaw] = d;
  const c = kind === "frame" ? Math.min(cRaw, Math.min(a, b) / 2 - 0.25) : kind === "ell" ? Math.min(cRaw, Math.min(a, b) - 0.5) : cRaw;
  const pieces = compositePieces(kind, a, b, c);
  const area = compositeArea(kind, a, b, c);
  const W = 480, H = 340;
  const totalW = (kind === "track" ? a + b : a) * k, totalH = (kind === "house" ? b + c : b) * k;
  const s = Math.min(430 / Math.max(totalW, (kind === "track" ? a + b : a)), 290 / Math.max(totalH, kind === "house" ? b + c : b));
  const draw = (kk: number, ghost: boolean) => {
    const u = s * kk;
    const w = (kind === "track" ? a + b : a) * u, h = (kind === "house" ? b + c : b) * u;
    const x0 = (W - w) / 2, y0 = H - 25 - h + (ghost ? 0 : 0);
    const st = ghost ? { fill: "none", stroke: "var(--muted)", strokeDasharray: "6 5", strokeWidth: 1.5 } : {};
    const fillA = ghost ? {} : { fill: "var(--math)", fillOpacity: 0.22, stroke: "var(--math)", strokeWidth: 2 };
    const fillB = ghost ? {} : { fill: "var(--physics)", fillOpacity: 0.22, stroke: "var(--physics)", strokeWidth: 2 };
    const hole = ghost ? {} : { fill: "var(--canvas)", stroke: "var(--chem)", strokeWidth: 2, strokeDasharray: "5 4" };
    let el: ReactNode;
    if (kind === "house") el = <><rect x={x0} y={y0 + c * u} width={a * u} height={b * u} {...fillA} {...st} /><polygon points={`${x0},${y0 + c * u} ${x0 + a * u},${y0 + c * u} ${x0 + (a * u) / 2},${y0}`} {...fillB} {...st} /></>;
    else if (kind === "track") { const r = (b * u) / 2; el = <><rect x={x0 + r} y={y0} width={a * u} height={b * u} {...fillA} {...st} /><path d={`M${x0 + r},${y0} A${r},${r} 0 0 0 ${x0 + r},${y0 + 2 * r} Z M${x0 + r + a * u},${y0} A${r},${r} 0 0 1 ${x0 + r + a * u},${y0 + 2 * r} Z`} {...fillB} {...st} /></>; }
    else if (kind === "frame") el = <><rect x={x0} y={y0} width={a * u} height={b * u} {...fillA} {...st} /><circle cx={x0 + (a * u) / 2} cy={y0 + (b * u) / 2} r={c * u} {...hole} {...st} /></>;
    else el = <><rect x={x0} y={y0} width={a * u} height={b * u} {...fillA} {...st} /><rect x={x0 + (a - c) * u} y={y0} width={c * u} height={c * u} {...hole} {...st} /></>;
    return <g key={ghost ? "g" : "f"}>{el}</g>;
  };
  return (
    <SimShell
      subject="mathematics"
      title="Areas of composite figures"
      onReset={() => { setKind(initKind); setD(CSPEC[initKind].def); setK(initK); }}
      visual={
        <Svg W={W} H={H} label={`${CSPEC[kind].label} with area ${fmt(area, 2)} square units${k !== 1 ? `, scaled by ${k} to area ${fmt(area * k * k, 2)}` : ""}.`}>
          {draw(k, false)}
          {k !== 1 && draw(1, true)}
          <text x={12} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">Area = {fmt(area * k * k, 2)} {k !== 1 ? `(original ${fmt(area, 2)}, dashed)` : ""}</text>
        </Svg>
      }
      controls={
        <>
          <Select label="Figure" value={kind} onChange={(v) => { setKind(v); setD(CSPEC[v].def); }} options={(Object.keys(CSPEC) as Composite[]).map((v) => ({ value: v, label: CSPEC[v].label }))} />
          {CSPEC[kind].names.map((n, i) => n === "(none)" ? null : <Slider key={`${kind}${i}`} label={n} value={d[i]} min={i === 2 ? 1 : 2} max={i === 2 ? 5 : 10} step={0.5} onChange={(v) => setD((o) => o.map((x, j) => (j === i ? v : x)) as [number, number, number])} />)}
          <Slider label="Scale factor k" value={k} min={0.5} max={3} step={0.25} onChange={setK} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex latex={`${pieces.map(([, A, sg], i) => `${i ? (sg > 0 ? "+" : "-") : ""} ${fmt(A, 2)}`).join(" ")} = ${fmt(area, 2)}`} /></div>
        </>
      }
      readouts={[
        ...pieces.map(([n, A, sg]) => ({ label: sg > 0 ? `Add: ${n}` : `Subtract: ${n}`, value: fmt(A, 2) })),
        { label: "Total area", value: `${fmt(area, 2)} units²`, emphasis: true },
        { label: `Scaled by k = ${fmt(k, 2)}`, value: `${fmt(area * k * k, 2)} = k² × ${fmt(area, 2)}`, emphasis: true },
      ]}
      assumptions={[
        "Split the figure into familiar shapes, add the pieces, and subtract any holes or cut-outs.",
        "Rectangle: lw. Triangle: ½bh. Circle: πr². Two semicircles of diameter d make one circle of radius d/2.",
        "Scaling every length by k multiplies the area by k². The dashed outline is the original size.",
        "The hole and cut-out are limited so they stay inside the rectangle.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Cross sections and solids of revolution
// ---------------------------------------------------------------------------

export type Solid = "prism" | "cylinder" | "cone" | "sphere" | "pyramid";
/** Cross section of a unit solid (base in z = 0, height 2, half-width 1) by z = t (horizontal) or x = t (vertical). Returns points in plane coordinates (u, v). */
export function sectionShape(solid: Solid, dir: "horizontal" | "vertical", t: number): { pts: [number, number][]; name: string } {
  const circle = (cu: number, cv: number, r: number): [number, number][] => Array.from({ length: 72 }, (_, i) => [cu + r * Math.cos((i / 72) * 2 * Math.PI), cv + r * Math.sin((i / 72) * 2 * Math.PI)]);
  const rect = (u0: number, u1: number, v0: number, v1: number): [number, number][] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  if (dir === "horizontal") {
    const z = t;
    if (solid === "prism") return { pts: rect(-1, 1, -1, 1), name: "square" };
    if (solid === "cylinder") return { pts: circle(0, 0, 1), name: "circle" };
    if (solid === "cone") return { pts: circle(0, 0, 1 - z / 2), name: "circle" };
    if (solid === "sphere") return { pts: circle(0, 0, Math.sqrt(Math.max(0, 1 - (z - 1) ** 2))), name: "circle" };
    const w = 1 - z / 2; return { pts: rect(-w, w, -w, w), name: "square" };
  }
  const x = t, ax = Math.abs(x);
  if (solid === "prism") return { pts: rect(-1, 1, 0, 2), name: "square" };
  if (solid === "cylinder") { const w = Math.sqrt(Math.max(0, 1 - x * x)); return { pts: rect(-w, w, 0, 2), name: "rectangle" }; }
  if (solid === "sphere") return { pts: circle(0, 1, Math.sqrt(Math.max(0, 1 - x * x))), name: "circle" };
  if (solid === "pyramid") return ax < 1e-9 ? { pts: [[-1, 0], [1, 0], [0, 2]], name: "triangle" } : { pts: [[-1, 0], [1, 0], [ax, 2 * (1 - ax)], [-ax, 2 * (1 - ax)]], name: "trapezoid" };
  const w0 = Math.sqrt(Math.max(0, 1 - x * x));
  const top: [number, number][] = Array.from({ length: 41 }, (_, i) => { const y = w0 - (2 * w0 * i) / 40; return [y, 2 * (1 - Math.sqrt(x * x + y * y))]; });
  return { pts: [[-w0, 0], [w0, 0], ...top], name: ax < 1e-9 ? "triangle" : "region bounded by a hyperbola" };
}
export const shoelace = (pts: [number, number][]) => Math.abs(pts.reduce((s, [u, v], i) => { const [u2, v2] = pts[(i + 1) % pts.length]; return s + u * v2 - u2 * v; }, 0)) / 2;

export type Profile = "rectangle" | "triangle" | "semicircle";
export function revolveVolume(p: Profile, r: number, h: number) {
  return p === "rectangle" ? Math.PI * r * r * h : p === "triangle" ? (Math.PI * r * r * h) / 3 : (4 / 3) * Math.PI * r ** 3;
}

export function CrossSection({ params }: SimProps) {
  const init = {
    mode: str(params, "mode", "slice", ["slice", "revolve"] as const),
    solid: str(params, "solid", "cone", ["prism", "cylinder", "cone", "sphere", "pyramid"] as const) as Solid,
    dir: str(params, "dir", "horizontal", ["horizontal", "vertical"] as const),
    t: num(params, "t", 0.6, -0.95, 1.95),
    profile: str(params, "profile", "rectangle", ["rectangle", "triangle", "semicircle"] as const) as Profile,
    r: num(params, "r", 3, 1, 5), h: num(params, "h", 6, 1, 10),
  };
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState(init.mode);
  const [solid, setSolid] = useState<Solid>(init.solid);
  const [dir, setDir] = useState(init.dir);
  const [tRaw, setT] = useState(init.t);
  const [profile, setProfile] = useState<Profile>(init.profile);
  const [r, setR] = useState(init.r);
  const [h, setH] = useState(init.h);
  const [phi, setPhi] = useState(reduce ? 360 : 0);
  const [playing, setPlaying] = useState(!reduce && init.mode === "revolve");
  useAnimation(playing && mode === "revolve", (dt) => setPhi((p) => { const n = p + dt * 90; if (n >= 360) { setPlaying(false); return 360; } return n; }));
  const W = 480, H = 330;
  const t = dir === "horizontal" ? Math.min(1.95, Math.max(0.05, tRaw)) : Math.min(0.95, Math.max(-0.95, tRaw));
  // oblique projection of unit-solid coordinates
  const S = 72, O = { x: 140, y: 250 };
  const pj = (x: number, y: number, z: number) => ({ x: O.x + S * x + 0.45 * S * y, y: O.y - S * z - 0.3 * S * y });
  const ring = (z: number, rr: number, n = 60, a0 = 0, a1 = 2 * Math.PI) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return pj(rr * Math.cos(a), rr * Math.sin(a), z); });
  const path = (ps: Pt[], close = false) => ps.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("") + (close ? "Z" : "");
  if (mode === "slice") {
    const sec = sectionShape(solid, dir, t);
    const area = shoelace(sec.pts);
    const to3 = ([u, v]: [number, number]) => (dir === "horizontal" ? pj(u, v, t) : pj(t, u, v));
    const solidEl: ReactNode = (() => {
      const st = { fill: "none", stroke: "var(--ink)", strokeWidth: 2 } as const;
      if (solid === "prism" || solid === "pyramid") {
        const b = [pj(-1, -1, 0), pj(1, -1, 0), pj(1, 1, 0), pj(-1, 1, 0)];
        if (solid === "prism") { const tp = [pj(-1, -1, 2), pj(1, -1, 2), pj(1, 1, 2), pj(-1, 1, 2)]; return <g {...st}><path d={path(b, true)} /><path d={path(tp, true)} />{b.map((p, i) => <line key={i} x1={p.x} y1={p.y} x2={tp[i].x} y2={tp[i].y} />)}</g>; }
        const apex = pj(0, 0, 2); return <g {...st}><path d={path(b, true)} />{b.map((p, i) => <line key={i} x1={p.x} y1={p.y} x2={apex.x} y2={apex.y} />)}</g>;
      }
      if (solid === "sphere") { const c = pj(0, 0, 1); return <g {...st}><circle cx={c.x} cy={c.y} r={S} /><path d={path(ring(1, 1))} strokeDasharray="4 4" /></g>; }
      const lo = ring(0, 1), side = [pj(-1, 0, 0), pj(1, 0, 0)];
      if (solid === "cylinder") return <g {...st}><path d={path(lo)} /><path d={path(ring(2, 1))} /><line x1={side[0].x} y1={side[0].y} x2={side[0].x} y2={side[0].y - 2 * S} /><line x1={side[1].x} y1={side[1].y} x2={side[1].x} y2={side[1].y - 2 * S} /></g>;
      const apex = pj(0, 0, 2); return <g {...st}><path d={path(lo)} /><line x1={side[0].x} y1={side[0].y} x2={apex.x} y2={apex.y} /><line x1={side[1].x} y1={side[1].y} x2={apex.x} y2={apex.y} /></g>;
    })();
    const plane = dir === "horizontal" ? [pj(-1.5, -1.5, t), pj(1.5, -1.5, t), pj(1.5, 1.5, t), pj(-1.5, 1.5, t)] : [pj(t, -1.5, -0.2), pj(t, 1.5, -0.2), pj(t, 1.5, 2.2), pj(t, -1.5, 2.2)];
    // true-shape view on the right
    const us = sec.pts.map((p) => p[0]), vs = sec.pts.map((p) => p[1]);
    const s2 = 62, cx2 = 395, cy2 = dir === "horizontal" ? 165 : 230;
    const flat = sec.pts.map(([u, v]) => ({ x: cx2 + u * s2, y: cy2 - v * s2 }));
    void us; void vs;
    return (
      <SimShell
        subject="mathematics"
        title="Cross sections and solids of revolution"
        onReset={() => { setMode(init.mode); setSolid(init.solid); setDir(init.dir); setT(init.t); }}
        visual={
          <Svg W={W} H={H} label={`${dir} slice of a ${solid} at ${fmt(t, 2)}. The cross section is a ${sec.name} with area ${fmt(area, 3)}.`}>
            {solidEl}
            <polygon points={poly(plane)} fill="var(--physics)" fillOpacity={0.12} stroke="var(--physics)" strokeWidth={1} />
            {area > 1e-6 && <path d={path(sec.pts.map(to3), true)} fill="var(--chem)" fillOpacity={0.55} stroke="var(--chem)" strokeWidth={2} />}
            <line x1={300} x2={300} y1={20} y2={310} stroke="var(--line)" />
            <text x={395} y={30} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--muted)">true shape</text>
            {area > 1e-6 && <path d={path(flat, true)} fill="var(--chem)" fillOpacity={0.35} stroke="var(--chem)" strokeWidth={2.5} />}
            <text x={395} y={318} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--chem)">{area > 1e-6 ? sec.name : "a point or nothing"}</text>
          </Svg>
        }
        controls={
          <>
            <Segmented label="Explore" value={mode} onChange={setMode} options={[{ value: "slice", label: "Slice a solid" }, { value: "revolve", label: "Revolve a shape" }]} />
            <Select label="Solid" value={solid} onChange={setSolid} options={[{ value: "prism", label: "Cube (square prism)" }, { value: "cylinder", label: "Cylinder" }, { value: "cone", label: "Cone" }, { value: "sphere", label: "Sphere" }, { value: "pyramid", label: "Square pyramid" }]} />
            <Segmented label="Cutting plane" value={dir} onChange={(d) => { setDir(d); setT(d === "horizontal" ? 0.6 : 0); }} options={[{ value: "horizontal", label: "Parallel to base" }, { value: "vertical", label: "Perpendicular to base" }]} />
            <Slider label={dir === "horizontal" ? "Height of the plane" : "Distance from the center"} value={t} min={dir === "horizontal" ? 0.05 : -0.95} max={dir === "horizontal" ? 1.95 : 0.95} step={0.05} onChange={setT} />
          </>
        }
        readouts={[
          { label: "Cross section", value: area > 1e-6 ? sec.name : "—", emphasis: true },
          { label: "Area", value: fmt(area, 3), emphasis: true },
          { label: "Solid size", value: "width 2, height 2" },
        ]}
        assumptions={[
          "Every solid has height 2 and a base 2 units across, so cross sections can be compared directly.",
          "A plane parallel to the base of a prism or cylinder gives a copy of the base; for a cone or pyramid the copy shrinks linearly toward the apex.",
          "Every plane section of a sphere is a circle. A vertical plane through a cone's axis gives a triangle; off the axis it gives a region bounded by a hyperbola.",
          "The left view is an oblique drawing; the right view shows the section's true shape and size.",
        ]}
      />
    );
  }
  // ---- revolve ----
  const vol = revolveVolume(profile, r, h);
  const sR = Math.min(120 / (r * 1.45), 220 / (profile === "semicircle" ? 2 * r : h));
  const P3 = (x: number, y: number, z: number) => ({ x: 160 + sR * x + 0.45 * sR * y * 0.6, y: 285 - sR * z - 0.3 * sR * y });
  const zBase = profile === "semicircle" ? r : 0;
  const prof: [number, number][] = profile === "rectangle" ? [[0, 0], [r, 0], [r, h], [0, h]] : profile === "triangle" ? [[0, 0], [r, 0], [0, h]] : Array.from({ length: 31 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / 30; return [r * Math.cos(a), zBase + r * Math.sin(a)] as [number, number]; }).concat([[0, zBase + r], [0, zBase - r]]);
  const ph = phi * DEG;
  const at = (rho: number, z: number, a: number) => P3(rho * Math.cos(a), rho * Math.sin(a), z);
  const arc = (rho: number, z: number) => Array.from({ length: 49 }, (_, i) => at(rho, z, (ph * i) / 48));
  const rings = profile === "semicircle" ? [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((f) => [r * Math.sqrt(1 - f * f), zBase + f * r]) : profile === "triangle" ? [[r, 0], [r * 0.66, h / 3], [r * 0.33, (2 * h) / 3]] : [[r, 0], [r, h / 2], [r, h]];
  const axisTop = P3(0, 0, (profile === "semicircle" ? 2 * r : h) + 0.6), axisBot = P3(0, 0, -0.4);
  const solidName = { rectangle: "cylinder", triangle: "cone", semicircle: "sphere" }[profile];
  return (
    <SimShell
      subject="mathematics"
      title="Cross sections and solids of revolution"
      onReset={() => { setMode(init.mode); setProfile(init.profile); setR(init.r); setH(init.h); setPhi(reduce ? 360 : 0); setPlaying(false); }}
      visual={
        <Svg W={W} H={H} label={`A ${profile} with radius ${r}${profile === "semicircle" ? "" : ` and height ${h}`} rotated ${fmt(phi, 0)} degrees about the vertical axis, sweeping out a ${solidName} of volume ${fmt(vol, 2)}.`}>
          <line x1={axisBot.x} y1={axisBot.y} x2={axisTop.x} y2={axisTop.y} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 4" />
          {rings.map(([rho, z], i) => <path key={i} d={path(arc(rho, z))} fill="none" stroke="var(--physics)" strokeWidth={1.8} />)}
          <path d={path(prof.map(([u, z]) => P3(u, 0, z)), true)} fill="var(--math)" fillOpacity={0.12} stroke="var(--math)" strokeWidth={1.5} strokeDasharray="4 3" />
          <path d={path(prof.map(([u, z]) => at(u, z, ph)), true)} fill="var(--math)" fillOpacity={0.35} stroke="var(--math)" strokeWidth={2.5} />
          <text x={axisTop.x + 6} y={axisTop.y + 4} fontSize="12" fill="var(--muted)">axis</text>
          <text x={470} y={30} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--ink)">swept {fmt(phi, 0)}° of 360°</text>
          <text x={470} y={52} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--physics)">{phi >= 359.9 ? `a ${solidName}` : ""}</text>
        </Svg>
      }
      controls={
        <>
          <Segmented label="Explore" value={mode} onChange={setMode} options={[{ value: "slice", label: "Slice a solid" }, { value: "revolve", label: "Revolve a shape" }]} />
          <Segmented label="Shape" value={profile} onChange={setProfile} options={[{ value: "rectangle", label: "Rectangle" }, { value: "triangle", label: "Right triangle" }, { value: "semicircle", label: "Semicircle" }]} />
          <Slider label="Radius (distance from axis)" value={r} min={1} max={5} step={0.5} onChange={setR} />
          {profile !== "semicircle" && <Slider label="Height (along the axis)" value={h} min={1} max={10} step={0.5} onChange={setH} />}
          <Slider label="Rotation" value={phi} min={0} max={360} step={5} unit="°" onChange={(v) => { setPlaying(false); setPhi(v); }} />
          <Button size="sm" variant="secondary" onClick={() => { if (phi >= 360) setPhi(0); setPlaying((p) => !p); }}>{playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}{playing ? "Pause" : "Spin"}</Button>
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex latex={profile === "rectangle" ? `V = \\pi r^2 h = \\pi (${r})^2(${h}) = ${fmt(vol, 2)}` : profile === "triangle" ? `V = \\tfrac{1}{3}\\pi r^2 h = \\tfrac{1}{3}\\pi (${r})^2(${h}) = ${fmt(vol, 2)}` : `V = \\tfrac{4}{3}\\pi r^3 = \\tfrac{4}{3}\\pi (${r})^3 = ${fmt(vol, 2)}`} /></div>
        </>
      }
      readouts={[
        { label: "Solid formed", value: solidName, emphasis: true },
        { label: "Volume", value: fmt(vol, 2), emphasis: true },
        { label: "Radius, height", value: profile === "semicircle" ? `${r}, ${2 * r} (diameter)` : `${r}, ${h}` },
      ]}
      assumptions={[
        "The shape is rotated a full turn about the dashed vertical axis, which runs along one of its sides (or its diameter).",
        "A rectangle about a side gives a cylinder, a right triangle about a leg gives a cone, and a semicircle about its diameter gives a sphere.",
        "Blue rings trace the paths of points on the shape; each point moves on a circle centered on the axis.",
      ]}
    />
  );
}
