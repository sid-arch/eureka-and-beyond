// Group m2: right and oblique triangles. Pythagorean theorem and its converse,
// special right triangles, the altitude to the hypotenuse, angles of elevation
// and depression, and the Laws of Sines and Cosines.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { AngleArc, DEG, RightMark, rootLatex, str, Svg, Ticks, type Pt } from "./m2-common";
import { solveTriangle, type Crit, type Tri } from "./m2-triangles";

/** Fit a set of unit-coordinate points (y up) into the viewBox; returns a mapper. */
function fitter(points: Pt[], W: number, H: number, pad = 30) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((W - 2 * pad) / (x1 - x0 || 1), (H - 2 * pad) / (y1 - y0 || 1));
  const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
  return { s, P: (p: Pt) => ({ x: ox + (p.x - x0) * s, y: H - oy - (p.y - y0) * s }) };
}
const poly = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

// ---------------------------------------------------------------------------
// Pure models
// ---------------------------------------------------------------------------

/** Compare c² with a² + b² (c the longest side). */
export function classifyBySides(a: number, b: number, c: number) {
  const [x, y, z] = [a, b, c].sort((m, n) => m - n);
  if (x + y <= z) return "not a triangle";
  const d = x * x + y * y - z * z;
  return Math.abs(d) < 1e-9 ? "right" : d > 0 ? "acute" : "obtuse";
}
/** Altitude to the hypotenuse: hypotenuse split into p and q. */
export function altitudeParts(p: number, q: number) {
  const c = p + q;
  return { h: Math.sqrt(p * q), legP: Math.sqrt(p * c), legQ: Math.sqrt(q * c), c };
}
export const depressionAngle = (h: number, d: number) => Math.atan2(h, d) / DEG;
export const groundDistance = (h: number, angleDeg: number) => h / Math.tan(angleDeg * DEG);
export const heron = (a: number, b: number, c: number) => { const s = (a + b + c) / 2; return Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c))); };

// ---------------------------------------------------------------------------
// Pythagorean theorem and its converse
// ---------------------------------------------------------------------------

export function PythagorasSquares({ params }: SimProps) {
  const init = { mode: str(params, "mode", "theorem", ["theorem", "converse"] as const), a: num(params, "a", 3, 1, 10), b: num(params, "b", 4, 1, 10), c: num(params, "c", 5, 1, 15) };
  const [mode, setMode] = useState(init.mode);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [c3, setC3] = useState(init.c);
  const W = 480, H = 400;
  const c = mode === "theorem" ? Math.hypot(a, b) : c3;
  const t = solveTriangle("SSS", { a, b, c })[0];
  let content: ReactNode = <text x={240} y={200} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--danger)">These lengths can't form a triangle (a + b ≤ c).</text>;
  if (t) {
    // C at origin, B on +x axis (side a = CB), A at angle C (side b = CA)
    const C = { x: 0, y: 0 }, B = { x: a, y: 0 }, A = { x: b * Math.cos(t.C * DEG), y: b * Math.sin(t.C * DEG) };
    const cen = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
    const sq = (p: Pt, q: Pt) => {
      const dx = q.x - p.x, dy = q.y - p.y;
      let n = { x: -dy, y: dx };
      const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      if ((m.x + n.x * 0.1 - cen.x) ** 2 + (m.y + n.y * 0.1 - cen.y) ** 2 < (m.x - cen.x) ** 2 + (m.y - cen.y) ** 2) n = { x: dy, y: -dx };
      return [p, q, { x: q.x + n.x, y: q.y + n.y }, { x: p.x + n.x, y: p.y + n.y }];
    };
    const sa = sq(C, B), sb = sq(A, C), sc = sq(B, A);
    const F = fitter([...sa, ...sb, ...sc], W, H, 16);
    const centre = (ps: Pt[]) => F.P({ x: ps.reduce((s, p) => s + p.x, 0) / 4, y: ps.reduce((s, p) => s + p.y, 0) / 4 });
    const kind = classifyBySides(a, b, c);
    const sumCol = kind === "right" ? "var(--success)" : "var(--danger)";
    content = (
      <>
        <polygon points={poly(sa.map(F.P))} fill="var(--math)" fillOpacity={0.2} stroke="var(--math)" strokeWidth={2} />
        <polygon points={poly(sb.map(F.P))} fill="var(--physics)" fillOpacity={0.2} stroke="var(--physics)" strokeWidth={2} />
        <polygon points={poly(sc.map(F.P))} fill="var(--chem)" fillOpacity={0.2} stroke="var(--chem)" strokeWidth={2} />
        <polygon points={poly([A, B, C].map(F.P))} fill="var(--surface)" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
        {kind === "right" && (() => { const v = F.P(C); return <RightMark v={v} u={{ x: 1, y: 0 }} w={{ x: 0, y: -1 }} />; })()}
        {[[sa, `a² = ${fmt(a * a, 2)}`, "var(--math)"], [sb, `b² = ${fmt(b * b, 2)}`, "var(--physics)"], [sc, `c² = ${fmt(c * c, 2)}`, "var(--chem)"]].map(([ps, l, col]) => {
          const m = centre(ps as Pt[]);
          return <text key={l as string} x={m.x} y={m.y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={col as string}>{l as string}</text>;
        })}
        <text x={20} y={26} fontSize="13" fontWeight="700" fill={sumCol}>a² + b² = {fmt(a * a + b * b, 2)} {kind === "right" ? "=" : kind === "acute" ? ">" : "<"} c² = {fmt(c * c, 2)}</text>
      </>
    );
  }
  const kind = classifyBySides(a, b, c);
  return (
    <SimShell
      subject="mathematics"
      title="The Pythagorean theorem"
      onReset={() => { setMode(init.mode); setA(init.a); setB(init.b); setC3(init.c); }}
      visual={<Svg W={W} H={H} label={`Triangle with sides ${fmt(a, 2)}, ${fmt(b, 2)}, ${fmt(c, 2)} and a square on each side. It is ${kind}.`}>{content}</Svg>}
      controls={
        <>
          <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: "theorem", label: "Right triangle: find c" }, { value: "converse", label: "Converse: test 3 sides" }]} />
          <Slider label="Leg a" value={a} min={1} max={10} step={0.5} onChange={setA} />
          <Slider label="Leg b" value={b} min={1} max={10} step={0.5} onChange={setB} />
          {mode === "converse" && <Slider label="Longest side c" value={c3} min={1} max={15} step={0.5} onChange={setC3} />}
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={mode === "theorem" ? `c = \\sqrt{a^2 + b^2} = \\sqrt{${fmt(a * a, 2)} + ${fmt(b * b, 2)}} = ${fmt(c, 3)}` : `${fmt(a * a, 2)} + ${fmt(b * b, 2)} ${kind === "right" ? "=" : kind === "acute" ? ">" : "<"} ${fmt(c * c, 2)}`} /></div>
        </>
      }
      readouts={[
        { label: "c", value: fmt(c, 3), emphasis: true },
        { label: "Triangle is", value: kind, emphasis: true },
        { label: "∠C (opposite c)", value: t ? `${fmt(t.C, 1)}°` : "—" },
        { label: "Distance (0, 0) to (a, b)", value: fmt(Math.hypot(a, b), 3) },
      ]}
      assumptions={[
        "In a right triangle the square on the hypotenuse has the same area as the other two squares together: a² + b² = c².",
        "Converse: if a² + b² = c² the triangle is right; if a² + b² > c² it is acute; if a² + b² < c² it is obtuse (c is the longest side).",
        "The distance formula is the theorem applied to a horizontal leg Δx and a vertical leg Δy.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Special right triangles
// ---------------------------------------------------------------------------

export function SpecialRight({ params }: SimProps) {
  const init = { kind: str(params, "kind", "45", ["45", "30"] as const), s: num(params, "s", 4, 1, 10), origin: params?.origin === true };
  const [kind, setKind] = useState(init.kind);
  const [s, setS] = useState(init.s);
  const [origin, setOrigin] = useState(init.origin);
  const W = 480, H = 360;
  const is45 = kind === "45";
  // unit coordinates: right angle at origin
  const A = { x: 0, y: 0 }, B = { x: is45 ? s : s * Math.sqrt(3), y: 0 }, C = { x: 0, y: s };
  const ghost = origin ? (is45 ? [{ x: 0, y: 0 }, B, { x: s, y: s }, C] : [C, B, { x: 0, y: -s }]) : [];
  const F = fitter([A, B, C, ...ghost], W, H, 40);
  const [a, b, c] = [A, B, C].map(F.P);
  const hyp = is45 ? `${s}√2` : `${2 * s}`;
  const longLeg = is45 ? `${s}` : `${s}√3`;
  return (
    <SimShell
      subject="mathematics"
      title="Special right triangles"
      onReset={() => { setKind(init.kind); setS(init.s); setOrigin(init.origin); }}
      visual={
        <Svg W={W} H={H} label={`${is45 ? "45-45-90" : "30-60-90"} triangle with short leg ${s}, other leg ${longLeg}, hypotenuse ${hyp}.`}>
          {origin && <polygon points={poly(ghost.map(F.P))} fill="var(--physics)" fillOpacity={0.1} stroke="var(--physics)" strokeWidth={2} strokeDasharray="6 5" />}
          <polygon points={poly([a, b, c])} fill="var(--math)" fillOpacity={0.18} stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          <RightMark v={a} u={{ x: 1, y: 0 }} w={{ x: 0, y: -1 }} s={14} />
          <AngleArc cx={b.x} cy={b.y} r={34} from={Math.PI - (is45 ? 45 : 30) * DEG} to={Math.PI} color="var(--chem)" label={is45 ? "45°" : "30°"} labelR={54} />
          <AngleArc cx={c.x} cy={c.y} r={30} from={-Math.PI / 2} to={-Math.PI / 2 + (is45 ? 45 : 60) * DEG} color="var(--physics)" label={is45 ? "45°" : "60°"} labelR={50} />
          <text x={(a.x + b.x) / 2} y={a.y + 24} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">{longLeg}</text>
          <text x={a.x - 10} y={(a.y + c.y) / 2} textAnchor="end" fontSize="15" fontWeight="700" fill="var(--ink)">{s}</text>
          <text x={(b.x + c.x) / 2 + 10} y={(b.y + c.y) / 2 - 10} fontSize="15" fontWeight="700" fill="var(--math)">{hyp}</text>
          {is45 && <><Ticks p={a} q={b} n={1} /><Ticks p={a} q={c} n={1} /></>}
          {origin && !is45 && <text x={a.x - 10} y={(a.y + F.P({ x: 0, y: -s }).y) / 2} textAnchor="end" fontSize="13" fill="var(--physics)">{s}</text>}
        </Svg>
      }
      controls={
        <>
          <Segmented label="Triangle" value={kind} onChange={setKind} options={[{ value: "45", label: "45°-45°-90°" }, { value: "30", label: "30°-60°-90°" }]} />
          <Slider label="Short leg" value={s} min={1} max={10} step={1} onChange={setS} />
          <Segmented label="Show where it comes from" value={origin ? "yes" : "no"} onChange={(v) => setOrigin(v === "yes")} options={[{ value: "no", label: "Triangle only" }, { value: "yes", label: is45 ? "Half a square" : "Half an equilateral △" }]} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={is45 ? `x : x : x\\sqrt{2} = ${s} : ${s} : ${s}\\sqrt{2}` : `x : x\\sqrt{3} : 2x = ${s} : ${s}\\sqrt{3} : ${2 * s}`} /></div>
        </>
      }
      readouts={[
        { label: "Hypotenuse (exact)", value: <Tex fit latex={is45 ? `${rootLatex(2 * s * s)}` : `${2 * s}`} />, emphasis: true },
        { label: "Hypotenuse (decimal)", value: fmt(is45 ? s * Math.SQRT2 : 2 * s, 3) },
        { label: "Other leg (exact)", value: <Tex fit latex={is45 ? `${s}` : rootLatex(3 * s * s)} />, emphasis: true },
        { label: "Other leg (decimal)", value: fmt(is45 ? s : s * Math.sqrt(3), 3) },
      ]}
      assumptions={[
        "45-45-90: the diagonal of a square with side x is x√2 (Pythagorean theorem: x² + x² = 2x²).",
        "30-60-90: half of an equilateral triangle with side 2x has short leg x, hypotenuse 2x and long leg √(4x² − x²) = x√3.",
        "Exact answers are in simplest radical form; decimals are rounded.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Altitude to the hypotenuse (geometric mean)
// ---------------------------------------------------------------------------

export function AltitudeHypotenuse({ params }: SimProps) {
  const init = { p: num(params, "p", 4, 0.5, 15), q: num(params, "q", 9, 0.5, 15) };
  const [p, setP] = useState(init.p);
  const [q, setQ] = useState(init.q);
  const m = altitudeParts(p, q);
  const W = 480, H = 380;
  // main figure (top): A(0,0), B(c,0), D(p,0), C(p,h)
  const sTop = Math.min(420 / m.c, 170 / m.h);
  const ox = (W - m.c * sTop) / 2, oy = 200;
  const T = (x: number, y: number) => ({ x: ox + x * sTop, y: oy - y * sTop });
  const A = T(0, 0), B = T(m.c, 0), D = T(p, 0), C = T(p, m.h);
  // three similar right triangles (bottom): horizontal leg / vertical leg
  const tris: [number, number, string, string][] = [[p, m.h, "△ACD", "var(--math)"], [m.h, q, "△CBD", "var(--physics)"], [m.legP, m.legQ, "△ABC", "var(--chem)"]];
  const total = tris.reduce((s, t) => s + t[0], 0);
  const sB = Math.min(400 / total, 130 / Math.max(...tris.map((t) => t[1])));
  let x = 20;
  return (
    <SimShell
      subject="mathematics"
      title="The altitude to the hypotenuse"
      onReset={() => { setP(init.p); setQ(init.q); }}
      visual={
        <Svg W={W} H={H} label={`Right triangle ABC with altitude CD. AD = ${p}, DB = ${q}, CD = ${fmt(m.h, 2)}, the geometric mean of ${p} and ${q}.`}>
          <polygon points={poly([A, D, C])} fill="var(--math)" fillOpacity={0.2} />
          <polygon points={poly([D, B, C])} fill="var(--physics)" fillOpacity={0.2} />
          <polygon points={poly([A, B, C])} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          <line x1={C.x} y1={C.y} x2={D.x} y2={D.y} stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="6 4" />
          <RightMark v={D} u={{ x: 1, y: 0 }} w={{ x: 0, y: -1 }} />
          {(() => { const ua = { x: (A.x - C.x), y: A.y - C.y }, ub = { x: B.x - C.x, y: B.y - C.y }; const la = Math.hypot(ua.x, ua.y), lb = Math.hypot(ub.x, ub.y); return <RightMark v={C} u={{ x: ua.x / la, y: ua.y / la }} w={{ x: ub.x / lb, y: ub.y / lb }} />; })()}
          {[[A, "A", -16, 18], [B, "B", 6, 18], [C, "C", -4, -10], [D, "D", -4, 20]].map(([P, n, dx, dy]) => <text key={n as string} x={(P as Pt).x + (dx as number)} y={(P as Pt).y + (dy as number)} fontSize="14" fontWeight="700" fill="var(--ink)">{n as string}</text>)}
          <text x={(A.x + D.x) / 2} y={A.y + 18} textAnchor="middle" fontSize="12" fill="var(--math)">{fmt(p, 1)}</text>
          <text x={(D.x + B.x) / 2} y={A.y + 18} textAnchor="middle" fontSize="12" fill="var(--physics)">{fmt(q, 1)}</text>
          <text x={C.x + 6} y={(C.y + D.y) / 2} fontSize="12" fontWeight="700" fill="var(--chem)">h = {fmt(m.h, 2)}</text>
          <line x1={10} x2={470} y1={236} y2={236} stroke="var(--line)" />
          {tris.map(([hl, vl, name, col]) => {
            const x0 = x; x += hl * sB + 20;
            const by = 360;
            return (
              <g key={name}>
                <polygon points={poly([{ x: x0, y: by }, { x: x0 + hl * sB, y: by }, { x: x0, y: by - vl * sB }])} fill={col} fillOpacity={0.25} stroke={col} strokeWidth={2} />
                <RightMark v={{ x: x0, y: by }} u={{ x: 1, y: 0 }} w={{ x: 0, y: -1 }} s={9} />
                <text x={x0 + 4} y={by - vl * sB - 6} fontSize="12" fontWeight="700" fill={col}>{name}</text>
              </g>
            );
          })}
        </Svg>
      }
      controls={
        <>
          <Slider label="AD (segment p)" value={p} min={0.5} max={15} step={0.5} onChange={setP} />
          <Slider label="DB (segment q)" value={q} min={0.5} max={15} step={0.5} onChange={setQ} />
          <div className="space-y-1 rounded-lg bg-math-soft px-3 py-2">
            <Tex fit latex={`\\frac{AD}{CD} = \\frac{CD}{DB} \\Rightarrow CD = \\sqrt{${fmt(p, 1)} \\cdot ${fmt(q, 1)}} = ${fmt(m.h, 3)}`} />
            <div><Tex fit latex={`AC = \\sqrt{AD \\cdot AB} = \\sqrt{${fmt(p, 1)} \\cdot ${fmt(m.c, 1)}} = ${fmt(m.legP, 3)}`} /></div>
            <div><Tex fit latex={`BC = \\sqrt{DB \\cdot AB} = \\sqrt{${fmt(q, 1)} \\cdot ${fmt(m.c, 1)}} = ${fmt(m.legQ, 3)}`} /></div>
          </div>
        </>
      }
      readouts={[
        { label: "Altitude CD", value: fmt(m.h, 3), emphasis: true },
        { label: "Hypotenuse AB", value: fmt(m.c, 2) },
        { label: "Legs AC, BC", value: `${fmt(m.legP, 3)}, ${fmt(m.legQ, 3)}`, emphasis: true },
        { label: "AC² + BC²", value: `${fmt(m.legP ** 2 + m.legQ ** 2, 2)} = AB²` },
      ]}
      assumptions={[
        "The altitude to the hypotenuse makes two triangles similar to the original and to each other (AA: each shares an acute angle and has a right angle). The bottom row draws all three with matching orientation.",
        "Altitude rule: the altitude is the geometric mean of the two hypotenuse segments. Leg rule: each leg is the geometric mean of the hypotenuse and the adjacent segment.",
        "Adding the leg rules gives AC² + BC² = p·c + q·c = c², a proof of the Pythagorean theorem.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Angles of elevation and depression
// ---------------------------------------------------------------------------

export function ElevationDepression({ params }: SimProps) {
  const init = { mode: str(params, "mode", "one", ["one", "two"] as const), h: num(params, "h", 40, 5, 100), a1: num(params, "a1", 30, 5, 80), a2: num(params, "a2", 50, 5, 85) };
  const [mode, setMode] = useState(init.mode);
  const [h, setH] = useState(init.h);
  const [a1, setA1] = useState(init.a1);
  const [a2, setA2] = useState(init.a2);
  const W = 480, H = 340;
  const d1 = groundDistance(h, a1), d2 = groundDistance(h, a2);
  const far = Math.max(d1, mode === "two" ? d2 : 0);
  const s = Math.min(380 / far, 230 / h);
  const baseX = 60, gy = 300;
  const top = { x: baseX, y: gy - h * s };
  const boat = (d: number) => ({ x: baseX + d * s, y: gy });
  const b1 = boat(d1), b2 = boat(d2);
  const ang = (deg: number) => deg * DEG;
  return (
    <SimShell
      subject="mathematics"
      title="Angles of elevation and depression"
      onReset={() => { setMode(init.mode); setH(init.h); setA1(init.a1); setA2(init.a2); }}
      visual={
        <Svg W={W} H={H} label={`Lighthouse ${h} meters tall. Boat 1 at angle of depression ${a1} degrees is ${fmt(d1, 1)} meters away.${mode === "two" ? ` Boat 2 at ${a2} degrees is ${fmt(d2, 1)} meters away.` : ""}`}>
          <rect x={0} y={gy} width={W} height={H - gy} fill="var(--physics)" fillOpacity={0.15} />
          <rect x={baseX - 14} y={top.y} width={14} height={h * s} fill="var(--ink)" fillOpacity={0.75} />
          <line x1={top.x} y1={top.y} x2={W - 10} y2={top.y} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 5" />
          <text x={W - 12} y={top.y - 6} textAnchor="end" fontSize="11" fill="var(--muted)">horizontal</text>
          {[[b1, a1, "var(--math)", "1"], ...(mode === "two" ? [[b2, a2, "var(--chem)", "2"]] : [])].map(([b, a, col, n]) => {
            const bp = b as Pt, aa = a as number;
            return (
              <g key={n as string}>
                <line x1={top.x} y1={top.y} x2={bp.x} y2={bp.y} stroke={col as string} strokeWidth={2.5} />
                <AngleArc cx={top.x} cy={top.y} r={n === "1" ? 60 : 44} from={-ang(aa)} to={0} color={col as string} label={`${aa}°`} labelR={n === "1" ? 76 : 30} />
                <AngleArc cx={bp.x} cy={bp.y} r={n === "1" ? 40 : 28} from={Math.PI - ang(aa)} to={Math.PI} color={col as string} label={`${aa}°`} labelR={n === "1" ? 56 : 42} fill={false} />
                <path d={`M${bp.x - 14},${bp.y - 2} L${bp.x + 14},${bp.y - 2} L${bp.x + 9},${bp.y + 6} L${bp.x - 9},${bp.y + 6} Z`} fill={col as string} />
                <text x={bp.x} y={bp.y + 24} textAnchor="middle" fontSize="12" fontWeight="700" fill={col as string}>boat {n as string}</text>
              </g>
            );
          })}
          <text x={baseX - 20} y={(top.y + gy) / 2} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--ink)">{h} m</text>
          <text x={(baseX + b1.x) / 2} y={gy - 8} textAnchor="middle" fontSize="12" fill="var(--math)">{fmt(d1, 1)} m</text>
        </Svg>
      }
      controls={
        <>
          <Segmented label="Problem" value={mode} onChange={setMode} options={[{ value: "one", label: "One boat" }, { value: "two", label: "Two boats" }]} />
          <Slider label="Lighthouse height" value={h} min={5} max={100} step={1} unit="m" onChange={setH} />
          <Slider label="Angle of depression to boat 1" value={a1} min={5} max={80} step={1} unit="°" onChange={setA1} />
          {mode === "two" && <Slider label="Angle of depression to boat 2" value={a2} min={5} max={85} step={1} unit="°" onChange={setA2} />}
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`\\tan ${a1}^\\circ = \\frac{${h}}{d_1} \\Rightarrow d_1 = \\frac{${h}}{\\tan ${a1}^\\circ} = ${fmt(d1, 2)}\\text{ m}`} /></div>
        </>
      }
      readouts={[
        { label: "Distance to boat 1", value: `${fmt(d1, 2)} m`, emphasis: true },
        { label: "Angle of elevation from boat 1", value: `${a1}°` },
        ...(mode === "two" ? [{ label: "Distance to boat 2", value: `${fmt(d2, 2)} m` }, { label: "Distance between boats", value: `${fmt(Math.abs(d1 - d2), 2)} m`, emphasis: true }] : [{ label: "Line of sight", value: `${fmt(Math.hypot(h, d1), 2)} m` }]),
      ]}
      assumptions={[
        "The angle of depression is measured down from the horizontal at the observer; the angle of elevation is measured up from the horizontal at the boat.",
        "The horizontal line through the observer is parallel to the sea, so the two angles are alternate interior angles and are congruent.",
        "The observer's eye is at the top of the lighthouse and the sea is flat. Distances are horizontal, not along the line of sight.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Laws of Sines and Cosines
// ---------------------------------------------------------------------------

type OCase = "SAS" | "SSS" | "ASA" | "AAS" | "SSA";
export function ObliqueTriangle({ params }: SimProps) {
  const init = {
    crit: str(params, "case", "SAS", ["SAS", "SSS", "ASA", "AAS", "SSA"] as const) as OCase,
    a: num(params, "a", 6, 1, 12), b: num(params, "b", 8, 1, 12), c: num(params, "c", 7, 1, 12), A: num(params, "A", 40, 5, 170), B: num(params, "B", 60, 5, 170),
  };
  const [crit, setCrit] = useState<OCase>(init.crit);
  const [v, setV] = useState({ a: init.a, b: init.b, c: init.c, A: init.A, B: init.B });
  const set = (k: keyof typeof v) => (x: number) => setV((o) => ({ ...o, [k]: x }));
  const sols: Tri[] = solveTriangle(crit as Crit, v);
  const t = sols[0];
  const W = 480, H = 340;
  const law = crit === "SAS" || crit === "SSS" ? "Law of Cosines" : "Law of Sines";
  let pic: ReactNode;
  if (crit === "SSA") {
    // A at origin, AB along +x, C fixed by A and b; circle of radius a around C
    const Cc = { x: v.b * Math.cos(v.A * DEG), y: v.b * Math.sin(v.A * DEG) };
    const Bs = sols.map((s) => ({ x: s.c, y: 0 }));
    const reach = Math.max(v.b * 1.4, Cc.x + v.a, ...Bs.map((b) => b.x)) + 0.5;
    const F = fitter([{ x: Math.min(0, Cc.x - v.a), y: 0 }, { x: reach, y: 0 }, { x: Cc.x, y: Cc.y + v.a * 0.2 }, { x: Cc.x, y: Math.max(0, Cc.y - v.a) }], W, H, 36);
    const A0 = F.P({ x: 0, y: 0 }), C0 = F.P(Cc);
    pic = (
      <>
        <line x1={A0.x} y1={A0.y} x2={F.P({ x: reach, y: 0 }).x} y2={A0.y} stroke="var(--muted)" strokeWidth={2} />
        <circle cx={C0.x} cy={C0.y} r={v.a * F.s} fill="none" stroke="var(--chem)" strokeWidth={1.5} strokeDasharray="5 4" />
        {Bs.map((b, i) => { const B0 = F.P(b); return <g key={i}><polygon points={poly([A0, B0, C0])} fill={i ? "var(--chem)" : "var(--math)"} fillOpacity={0.15} stroke={i ? "var(--chem)" : "var(--math)"} strokeWidth={2.5} strokeDasharray={i ? "6 4" : undefined} /><circle cx={B0.x} cy={B0.y} r={5} fill="var(--ink)" /><text x={B0.x} y={B0.y + 20} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">B{sols.length > 1 ? (i ? "₂" : "₁") : ""}</text></g>; })}
        <line x1={A0.x} y1={A0.y} x2={C0.x} y2={C0.y} stroke="var(--ink)" strokeWidth={3} />
        <AngleArc cx={A0.x} cy={A0.y} r={30} from={0} to={v.A * DEG} color="var(--math)" label={`${v.A}°`} labelR={46} />
        <text x={A0.x - 16} y={A0.y + 18} fontSize="14" fontWeight="700" fill="var(--ink)">A</text>
        <text x={C0.x} y={C0.y - 10} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">C</text>
        {sols.length === 0 && <text x={240} y={30} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--danger)">a is shorter than the height b·sin A = {fmt(v.b * Math.sin(v.A * DEG), 2)}: no triangle</text>}
      </>
    );
  } else if (t) {
    const A = { x: 0, y: 0 }, B = { x: t.c, y: 0 }, C = { x: t.b * Math.cos(t.A * DEG), y: t.b * Math.sin(t.A * DEG) };
    const F = fitter([A, B, C], W, H, 44);
    const [a0, b0, c0] = [A, B, C].map(F.P);
    const lbl = (p: Pt, q: Pt, s: string) => <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2} dy={-6} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--physics)">{s}</text>;
    const dirOf = (p: Pt, q: Pt) => Math.atan2(-(q.y - p.y), q.x - p.x);
    pic = (
      <>
        <polygon points={poly([a0, b0, c0])} fill="var(--math)" fillOpacity={0.15} stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
        <AngleArc cx={a0.x} cy={a0.y} r={26} from={0} to={t.A * DEG} color="var(--math)" label={`${fmt(t.A, 1)}°`} labelR={44} />
        <AngleArc cx={b0.x} cy={b0.y} r={26} from={dirOf(b0, c0)} to={Math.PI} color="var(--math)" label={`${fmt(t.B, 1)}°`} labelR={44} />
        <AngleArc cx={c0.x} cy={c0.y} r={22} from={dirOf(c0, a0)} to={dirOf(c0, b0) + (dirOf(c0, b0) < dirOf(c0, a0) ? 2 * Math.PI : 0)} color="var(--chem)" label={`${fmt(t.C, 1)}°`} labelR={40} />
        {lbl(a0, b0, `c = ${fmt(t.c, 2)}`)}{lbl(b0, c0, `a = ${fmt(t.a, 2)}`)}{lbl(c0, a0, `b = ${fmt(t.b, 2)}`)}
        <text x={a0.x - 16} y={a0.y + 18} fontSize="14" fontWeight="700" fill="var(--ink)">A</text>
        <text x={b0.x + 4} y={b0.y + 18} fontSize="14" fontWeight="700" fill="var(--ink)">B</text>
        <text x={c0.x} y={c0.y - 12} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">C</text>
      </>
    );
  } else {
    pic = <text x={240} y={170} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--danger)">{crit === "SSS" ? "No triangle: fails the triangle inequality" : "No triangle: the two angles add to 180° or more"}</text>;
  }
  const given: Record<OCase, (keyof typeof v)[]> = { SAS: ["b", "c", "A"], SSS: ["a", "b", "c"], ASA: ["A", "c", "B"], AAS: ["A", "B", "a"], SSA: ["A", "b", "a"] };
  const label: Record<keyof typeof v, string> = { a: "Side a (opposite A)", b: "Side b (opposite B)", c: "Side c (opposite C)", A: "Angle A", B: "Angle B" };
  let eq = "";
  if (t) {
    if (crit === "SAS") eq = `a^2 = ${fmt(v.b, 2)}^2 + ${fmt(v.c, 2)}^2 - 2(${fmt(v.b, 2)})(${fmt(v.c, 2)})\\cos ${v.A}^\\circ \\Rightarrow a = ${fmt(t.a, 3)}`;
    else if (crit === "SSS") eq = `\\cos A = \\frac{b^2 + c^2 - a^2}{2bc} = ${fmt(Math.cos(t.A * DEG), 4)} \\Rightarrow A = ${fmt(t.A, 2)}^\\circ`;
    else if (crit === "SSA") eq = `\\sin B = \\frac{b \\sin A}{a} = \\frac{${fmt(v.b, 2)}\\sin ${v.A}^\\circ}{${fmt(v.a, 2)}} = ${fmt((v.b * Math.sin(v.A * DEG)) / v.a, 4)}`;
    else eq = `\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = ${fmt(t.a / Math.sin(t.A * DEG), 3)}`;
  }
  return (
    <SimShell
      subject="mathematics"
      title="Solving oblique triangles"
      onReset={() => { setCrit(init.crit); setV({ a: init.a, b: init.b, c: init.c, A: init.A, B: init.B }); }}
      visual={<Svg W={W} H={H} label={`${crit} case, ${sols.length} triangle${sols.length === 1 ? "" : "s"}.${t ? ` A ${fmt(t.A, 1)}, B ${fmt(t.B, 1)}, C ${fmt(t.C, 1)} degrees; a ${fmt(t.a, 2)}, b ${fmt(t.b, 2)}, c ${fmt(t.c, 2)}.` : ""}`}>{pic}</Svg>}
      controls={
        <>
          <Segmented label="Given" value={crit} onChange={setCrit} options={(["SAS", "SSS", "ASA", "AAS", "SSA"] as const).map((k) => ({ value: k, label: k }))} />
          {given[crit].map((k) => k === "A" || k === "B"
            ? <Slider key={k} label={label[k]} value={v[k]} min={5} max={170} step={1} unit="°" onChange={set(k)} />
            : <Slider key={k} label={label[k]} value={v[k]} min={1} max={12} step={0.5} onChange={set(k)} />)}
          {t && <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={eq} /></div>}
        </>
      }
      readouts={[
        { label: "Use", value: law, emphasis: true },
        { label: "Triangles", value: crit === "SSA" ? `${sols.length}${sols.length === 2 ? " (ambiguous case)" : ""}` : sols.length },
        { label: "A, B, C", value: t ? sols.map((s) => `${fmt(s.A, 1)}°, ${fmt(s.B, 1)}°, ${fmt(s.C, 1)}°`).join(" or ") : "—" },
        { label: "a, b, c", value: t ? sols.map((s) => `${fmt(s.a, 2)}, ${fmt(s.b, 2)}, ${fmt(s.c, 2)}`).join(" or ") : "—" },
        { label: "Area ½ab sin C", value: t ? sols.map((s) => fmt(0.5 * s.a * s.b * Math.sin(s.C * DEG), 2)).join(" or ") : "—", emphasis: true },
        { label: "Heron's formula", value: t ? sols.map((s) => fmt(heron(s.a, s.b, s.c), 2)).join(" or ") : "—" },
      ]}
      assumptions={[
        "Law of Sines: a/sin A = b/sin B = c/sin C. Use it when you know an angle and its opposite side (AAS, ASA, SSA).",
        "Law of Cosines: c² = a² + b² − 2ab cos C. Use it for SAS and SSS; with C = 90° it becomes the Pythagorean theorem.",
        "In the SSA case the dashed circle shows every place side a can reach from C: it can miss the base, touch it, or cross it twice (two triangles).",
        "Area = ½ab sin C, and Heron's formula √(s(s − a)(s − b)(s − c)) with s = (a + b + c)/2 give the same value.",
      ]}
    />
  );
}
