// Group m2: trigonometry and complex numbers. The six trig functions on the
// unit circle and as graphs, sum/difference/double-angle formulas, inverse
// trig functions, and complex numbers in polar form (products, powers, roots).

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { curvePath, Plane } from "../math-graphs";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { AngleArc, arrowKeys, clamp, DEG, Handle, str, Svg, useSvgDrag, type Pt } from "./m2-common";

const W = 480, H = 400;

// ---------------------------------------------------------------------------
// Pure models
// ---------------------------------------------------------------------------

export function sixTrig(deg: number) {
  const t = deg * DEG, s = Math.sin(t), c = Math.cos(t);
  const z = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);
  const S = z(s), C = z(c);
  return { sin: S, cos: C, tan: C === 0 ? NaN : S / C, sec: C === 0 ? NaN : 1 / C, csc: S === 0 ? NaN : 1 / S, cot: S === 0 ? NaN : C / S };
}
const SIN_TABLE: Record<number, string> = { 0: "0", 15: "\\tfrac{\\sqrt{6}-\\sqrt{2}}{4}", 30: "\\tfrac{1}{2}", 45: "\\tfrac{\\sqrt{2}}{2}", 60: "\\tfrac{\\sqrt{3}}{2}", 75: "\\tfrac{\\sqrt{6}+\\sqrt{2}}{4}", 90: "1" };
/** Exact LaTeX value of sin(d°) for multiples of 15°, otherwise null. */
export function sinExact(d: number): string | null {
  if (!Number.isInteger(d) || d % 15 !== 0) return null;
  const m = ((d % 360) + 360) % 360;
  const neg = (v: string) => (v === "0" ? "0" : `-${v}`);
  if (m <= 90) return SIN_TABLE[m];
  if (m <= 180) return SIN_TABLE[180 - m];
  if (m <= 270) return neg(SIN_TABLE[m - 180]);
  return neg(SIN_TABLE[360 - m]);
}
export const cosExact = (d: number) => sinExact(90 - d);

export type CNum = { r: number; t: number }; // modulus, argument in degrees
export const toRect = (z: CNum) => ({ x: z.r * Math.cos(z.t * DEG), y: z.r * Math.sin(z.t * DEG) });
export const normDeg = (d: number) => ((d % 360) + 360) % 360;
export const mulPolar = (z: CNum, w: CNum): CNum => ({ r: z.r * w.r, t: normDeg(z.t + w.t) });
export const powPolar = (z: CNum, n: number): CNum => ({ r: z.r ** n, t: normDeg(z.t * n) });
export const rootsPolar = (z: CNum, n: number): CNum[] => Array.from({ length: n }, (_, k) => ({ r: z.r ** (1 / n), t: normDeg((z.t + 360 * k) / n) }));

// ---------------------------------------------------------------------------
// Six trig functions
// ---------------------------------------------------------------------------

type Six = "sec" | "csc" | "cot";
export function SixTrig({ params }: SimProps) {
  const init = { mode: str(params, "mode", "circle", ["circle", "graph"] as const), deg: num(params, "deg", 40, 0, 360), fn: str(params, "fn", "sec", ["sec", "csc", "cot"] as const) as Six, tri: str(params, "identity", "sincos", ["sincos", "tansec", "cotcsc"] as const) };
  const [mode, setMode] = useState(init.mode);
  const [deg, setDeg] = useState(init.deg);
  const [fn, setFn] = useState<Six>(init.fn);
  const [tri, setTri] = useState(init.tri);
  const v = sixTrig(deg);
  const R = 120, O = { x: 200, y: 200 };
  const drag = useSvgDrag<"P">(W, H, (_, x, y) => setDeg(Math.round(normDeg(Math.atan2(O.y - y, x - O.x) / DEG))));
  const f = (n: number) => (Number.isFinite(n) ? fmt(n, 4) : "undefined");
  let visual: ReactNode;
  if (mode === "circle") {
    const P = { x: O.x + R * v.cos, y: O.y - R * v.sin };
    const cap = (n: number) => clamp(n, -3.2, 3.2);
    const T = Number.isFinite(v.tan) ? { x: O.x + R, y: O.y - R * cap(v.tan) } : null; // tangent line x = 1
    const K = Number.isFinite(v.cot) ? { x: O.x + R * cap(v.cot), y: O.y - R } : null; // line y = 1
    const lineTo = (p: Pt, col: string, w = 3, dash?: string) => <line x1={O.x} y1={O.y} x2={p.x} y2={p.y} stroke={col} strokeWidth={w} strokeDasharray={dash} />;
    visual = (
      <Svg W={W} H={H} label={`Unit circle at ${deg} degrees. sin ${f(v.sin)}, cos ${f(v.cos)}, tan ${f(v.tan)}, sec ${f(v.sec)}, csc ${f(v.csc)}, cot ${f(v.cot)}.`} svgRef={drag.ref} svgProps={drag.svgProps}>
        <line x1={20} x2={460} y1={O.y} y2={O.y} stroke="var(--muted)" />
        <line x1={O.x} x2={O.x} y1={10} y2={390} stroke="var(--muted)" />
        <line x1={O.x + R} x2={O.x + R} y1={10} y2={390} stroke="var(--line)" strokeWidth={2} />
        <line x1={20} x2={460} y1={O.y - R} y2={O.y - R} stroke="var(--line)" strokeWidth={2} />
        <circle cx={O.x} cy={O.y} r={R} fill="none" stroke="var(--ink)" strokeWidth={2} />
        <AngleArc cx={O.x} cy={O.y} r={26} from={0} to={deg * DEG} color="var(--muted)" label={`${deg}°`} labelR={42} />
        {tri === "sincos" && <polygon points={`${O.x},${O.y} ${P.x},${O.y} ${P.x},${P.y}`} fill="var(--math)" fillOpacity={0.15} />}
        {tri === "tansec" && T && <polygon points={`${O.x},${O.y} ${T.x},${O.y} ${T.x},${T.y}`} fill="var(--physics)" fillOpacity={0.15} />}
        {tri === "cotcsc" && K && <polygon points={`${O.x},${O.y} ${O.x},${K.y} ${K.x},${K.y}`} fill="var(--chem)" fillOpacity={0.15} />}
        {T && lineTo(T, "var(--physics)", 2, "6 4")}
        {K && lineTo(K, "var(--chem)", 2, "2 4")}
        <line x1={P.x} x2={P.x} y1={O.y} y2={P.y} stroke="var(--math)" strokeWidth={4} />
        <line x1={O.x} x2={P.x} y1={O.y} y2={O.y} stroke="var(--success)" strokeWidth={4} />
        {T && <line x1={O.x + R} x2={O.x + R} y1={O.y} y2={T.y} stroke="var(--physics)" strokeWidth={4} />}
        {K && <line x1={O.x} x2={K.x} y1={O.y - R} y2={O.y - R} stroke="var(--chem)" strokeWidth={4} />}
        {lineTo(P, "var(--ink)", 2)}
        <g fontSize="12" fontWeight="700">
          <text x={P.x + 6} y={(O.y + P.y) / 2} fill="var(--math)">sin</text>
          <text x={(O.x + P.x) / 2} y={O.y + 16} textAnchor="middle" fill="var(--success)">cos</text>
          {T && <text x={O.x + R + 6} y={(O.y + T.y) / 2} fill="var(--physics)">tan</text>}
          {K && <text x={(O.x + K.x) / 2} y={O.y - R - 6} textAnchor="middle" fill="var(--chem)">cot</text>}
          {T && <text x={(O.x + T.x) / 2 + 6} y={(O.y + T.y) / 2 + 16} fill="var(--physics)">sec</text>}
          {K && <text x={(O.x + K.x) / 2 - 22} y={(O.y + K.y) / 2} fill="var(--chem)">csc</text>}
        </g>
        <Handle x={P.x} y={P.y} label={`Point at ${deg} degrees. Arrow keys rotate.`} onPointerDown={drag.start("P")} onKeyDown={arrowKeys((dx, dy) => setDeg((d) => normDeg(d + dy - dx)))} />
      </Svg>
    );
  } else {
    const base = { sec: Math.cos, csc: Math.sin, cot: Math.tan }[fn];
    const g = (x: number) => { const b = base(x); return fn === "cot" ? (Math.abs(Math.sin(x)) < 1e-9 ? NaN : Math.cos(x) / Math.sin(x)) : Math.abs(b) < 1e-9 ? NaN : 1 / b; };
    const sx = scale(-0.3, 2 * Math.PI + 0.3, 0, W), sy = scale(-4.2, 4.2, H, 0);
    const asym = Array.from({ length: 5 }, (_, k) => (k * Math.PI) / 2).filter((x) => (fn === "sec" ? Math.abs(Math.cos(x)) < 1e-9 : Math.abs(Math.sin(x)) < 1e-9));
    const segs: [number, number][] = [];
    const cuts = [-0.3, ...asym, 2 * Math.PI + 0.3];
    for (let i = 0; i < cuts.length - 1; i++) segs.push([cuts[i] + 0.002, cuts[i + 1] - 0.002]);
    const x0 = deg * DEG, y0 = g(x0);
    visual = (
      <Plane xMin={-0.3} xMax={2 * Math.PI + 0.3} yMin={-4.2} yMax={4.2} label={`Graph of ${fn} x with its reciprocal shown dashed. At ${deg} degrees, ${fn} = ${f(y0)}.`}>
        {asym.map((x) => <line key={x} x1={sx(x)} x2={sx(x)} y1={0} y2={H} stroke="var(--danger)" strokeWidth={1.5} strokeDasharray="6 5" />)}
        <path d={curvePath(base, -0.3, 2 * Math.PI + 0.3, sx, sy, [-4.2, 4.2])} fill="none" stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" />
        {segs.map(([a, b], i) => <path key={i} d={curvePath(g, a, b, sx, sy, [-4.2, 4.2], 200)} fill="none" stroke="var(--math)" strokeWidth={3} />)}
        {[Math.PI / 2, Math.PI, 1.5 * Math.PI, 2 * Math.PI].map((x, i) => <text key={x} x={sx(x)} y={sy(0) + 16} textAnchor="middle" fontSize="11" fill="var(--muted)">{["π/2", "π", "3π/2", "2π"][i]}</text>)}
        {Number.isFinite(y0) && Math.abs(y0) < 4.2 && <circle cx={sx(x0)} cy={sy(y0)} r={6} fill="var(--chem)" />}
      </Plane>
    );
  }
  return (
    <SimShell
      subject="mathematics"
      title="The six trigonometric functions"
      onReset={() => { setMode(init.mode); setDeg(init.deg); setFn(init.fn); setTri(init.tri); }}
      visual={visual}
      controls={
        <>
          <Segmented label="View" value={mode} onChange={setMode} options={[{ value: "circle", label: "Unit circle" }, { value: "graph", label: "Graphs" }]} />
          <Slider label="Angle θ" value={deg} min={0} max={360} step={1} unit="°" onChange={setDeg} />
          {mode === "circle" ? (
            <Segmented label="Highlight the right triangle for" value={tri} onChange={setTri} options={[{ value: "sincos", label: "sin²+cos²=1" }, { value: "tansec", label: "1+tan²=sec²" }, { value: "cotcsc", label: "1+cot²=csc²" }]} />
          ) : (
            <Segmented label="Function" value={fn} onChange={setFn} options={[{ value: "sec", label: "sec = 1/cos" }, { value: "csc", label: "csc = 1/sin" }, { value: "cot", label: "cot = cos/sin" }]} />
          )}
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={tri === "sincos" || mode === "graph" ? `\\sin^2\\theta + \\cos^2\\theta = ${fmt(v.sin ** 2, 4)} + ${fmt(v.cos ** 2, 4)} = 1` : tri === "tansec" ? (Number.isFinite(v.tan) ? `1 + \\tan^2\\theta = ${fmt(1 + v.tan ** 2, 4)} = \\sec^2\\theta` : `\\tan\\theta,\\ \\sec\\theta \\text{ undefined}`) : Number.isFinite(v.cot) ? `1 + \\cot^2\\theta = ${fmt(1 + v.cot ** 2, 4)} = \\csc^2\\theta` : `\\cot\\theta,\\ \\csc\\theta \\text{ undefined}`} /></div>
        </>
      }
      readouts={[
        { label: "sin θ, cos θ", value: `${f(v.sin)}, ${f(v.cos)}`, emphasis: true },
        { label: "tan θ = sin/cos", value: f(v.tan) },
        { label: "sec θ = 1/cos", value: f(v.sec), emphasis: mode === "graph" && fn === "sec" },
        { label: "csc θ = 1/sin", value: f(v.csc), emphasis: mode === "graph" && fn === "csc" },
        { label: "cot θ = cos/sin", value: f(v.cot), emphasis: mode === "graph" && fn === "cot" },
        { label: "sin(−θ), cos(−θ)", value: `${f(-v.sin)}, ${f(v.cos)}` },
      ]}
      assumptions={[
        "On the unit circle cos θ and sin θ are the coordinates of the point. tan θ and sec θ are lengths cut off on the tangent line x = 1; cot θ and csc θ on the line y = 1.",
        "Each colored right triangle is similar to the first one, which is where the three Pythagorean identities come from.",
        "sec θ and tan θ are undefined where cos θ = 0 (90°, 270°); csc θ and cot θ where sin θ = 0 (0°, 180°, 360°). Those are vertical asymptotes on the graphs.",
        "|sec θ| ≥ 1 and |csc θ| ≥ 1 always, since |cos θ| ≤ 1 and |sin θ| ≤ 1. Very long segments are cut off at the edge of the picture.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Sum, difference and double-angle formulas
// ---------------------------------------------------------------------------

type AMode = "sum" | "difference" | "double";
export function angleFormulas(a: number, b: number) {
  const A = a * DEG, B = b * DEG;
  return {
    sinSum: Math.sin(A) * Math.cos(B) + Math.cos(A) * Math.sin(B),
    cosSum: Math.cos(A) * Math.cos(B) - Math.sin(A) * Math.sin(B),
    sinDiff: Math.sin(A) * Math.cos(B) - Math.cos(A) * Math.sin(B),
    cosDiff: Math.cos(A) * Math.cos(B) + Math.sin(A) * Math.sin(B),
    tanSum: (Math.tan(A) + Math.tan(B)) / (1 - Math.tan(A) * Math.tan(B)),
    sin2: 2 * Math.sin(A) * Math.cos(A),
    cos2: [Math.cos(A) ** 2 - Math.sin(A) ** 2, 2 * Math.cos(A) ** 2 - 1, 1 - 2 * Math.sin(A) ** 2],
  };
}

export function AngleAddition({ params }: SimProps) {
  const init = { mode: str(params, "mode", "sum", ["sum", "difference", "double"] as const) as AMode, a: num(params, "a", 45, 0, 360), b: num(params, "b", 30, 0, 180) };
  const [mode, setMode] = useState<AMode>(init.mode);
  const [a, setA] = useState(init.a);
  const [bRaw, setB] = useState(init.b);
  const b = mode === "double" ? a : bRaw;
  const beta = mode === "difference" ? -b : b; // signed rotation
  const total = a + beta;
  const F = angleFormulas(a, b);
  const R = 140, O = { x: 230, y: 210 };
  const P = (deg: number, r = R) => ({ x: O.x + r * Math.cos(deg * DEG), y: O.y - r * Math.sin(deg * DEG) });
  // rotated frame: u along α, v perpendicular; point = cos β u + sin β v
  const u = { x: Math.cos(a * DEG), y: Math.sin(a * DEG) };
  const cb = Math.cos(beta * DEG);
  const mid = { x: O.x + R * cb * u.x, y: O.y - R * cb * u.y };
  const end = P(total);
  const sinT = Math.sin(total * DEG), cosT = Math.cos(total * DEG);
  const op = mode === "difference" ? "-" : "+";
  const ex = (d: number, f: (x: number) => string | null) => f(d);
  const exactS = ex(total, sinExact), exactC = ex(total, cosExact);
  const lhsS = mode === "double" ? `\\sin 2\\theta` : `\\sin(\\alpha ${op} \\beta)`;
  const lhsC = mode === "double" ? `\\cos 2\\theta` : `\\cos(\\alpha ${op} \\beta)`;
  const rhsS = mode === "double" ? `2\\sin\\theta\\cos\\theta` : `\\sin\\alpha\\cos\\beta ${op} \\cos\\alpha\\sin\\beta`;
  const rhsC = mode === "double" ? `\\cos^2\\theta - \\sin^2\\theta` : `\\cos\\alpha\\cos\\beta ${mode === "difference" ? "+" : "-"} \\sin\\alpha\\sin\\beta`;
  const sVal = mode === "sum" ? F.sinSum : mode === "difference" ? F.sinDiff : F.sin2;
  const cVal = mode === "sum" ? F.cosSum : mode === "difference" ? F.cosDiff : F.cos2[0];
  return (
    <SimShell
      subject="mathematics"
      title="Sum, difference and double-angle formulas"
      onReset={() => { setMode(init.mode); setA(init.a); setB(init.b); }}
      visual={
        <Svg W={W} H={H} label={`Unit circle. Angle ${a} degrees ${mode === "difference" ? "minus" : "plus"} ${b} degrees gives ${total} degrees, at (${fmt(cosT, 3)}, ${fmt(sinT, 3)}).`}>
          <line x1={40} x2={420} y1={O.y} y2={O.y} stroke="var(--muted)" />
          <line x1={O.x} x2={O.x} y1={30} y2={390} stroke="var(--muted)" />
          <circle cx={O.x} cy={O.y} r={R} fill="none" stroke="var(--ink)" strokeWidth={2} />
          <AngleArc cx={O.x} cy={O.y} r={34} from={0} to={a * DEG} color="var(--math)" label={mode === "double" ? "θ" : "α"} labelR={48} />
          {beta >= 0
            ? <AngleArc cx={O.x} cy={O.y} r={58} from={a * DEG} to={total * DEG} color="var(--physics)" label={mode === "double" ? "θ" : "β"} labelR={72} />
            : <AngleArc cx={O.x} cy={O.y} r={58} from={total * DEG} to={a * DEG} color="var(--physics)" label="−β" labelR={72} />}
          <line x1={O.x} y1={O.y} x2={P(a).x} y2={P(a).y} stroke="var(--math)" strokeWidth={2.5} />
          <line x1={O.x} y1={O.y} x2={P(a + 90, R * 0.6).x} y2={P(a + 90, R * 0.6).y} stroke="var(--math)" strokeWidth={1.5} strokeDasharray="4 4" />
          <line x1={O.x} y1={O.y} x2={mid.x} y2={mid.y} stroke="var(--physics)" strokeWidth={4} />
          <line x1={mid.x} y1={mid.y} x2={end.x} y2={end.y} stroke="var(--physics)" strokeWidth={4} strokeDasharray="7 4" />
          <line x1={O.x} y1={O.y} x2={end.x} y2={end.y} stroke="var(--chem)" strokeWidth={3} />
          <line x1={end.x} y1={end.y} x2={end.x} y2={O.y} stroke="var(--chem)" strokeWidth={1.5} strokeDasharray="3 3" />
          <circle cx={end.x} cy={end.y} r={6} fill="var(--chem)" />
          <text x={end.x + (cosT >= 0 ? 8 : -8)} y={end.y - 10} textAnchor={cosT >= 0 ? "start" : "end"} fontSize="12" fontWeight="700" fill="var(--chem)">({fmt(cosT, 3)}, {fmt(sinT, 3)})</text>
          <text x={12} y={22} fontSize="12" fill="var(--muted)">teal path: cos β along α's direction, then sin β at right angles</text>
        </Svg>
      }
      controls={
        <>
          <Segmented label="Formula" value={mode} onChange={setMode} options={[{ value: "sum", label: "α + β" }, { value: "difference", label: "α − β" }, { value: "double", label: "2θ" }]} />
          <Slider label={mode === "double" ? "θ" : "α"} value={a} min={0} max={360} step={5} unit="°" onChange={setA} />
          {mode !== "double" && <Slider label="β" value={bRaw} min={0} max={180} step={5} unit="°" onChange={setB} />}
          <div className="space-y-1 rounded-lg bg-math-soft px-3 py-2 text-sm">
            <div><Tex fit latex={`${lhsS} = ${rhsS} = ${fmt(sVal, 4)}`} /></div>
            <div><Tex fit latex={`${lhsC} = ${rhsC} = ${fmt(cVal, 4)}`} /></div>
            {mode === "double" && <div><Tex fit latex={`= 2\\cos^2\\theta - 1 = ${fmt(F.cos2[1], 4)} = 1 - 2\\sin^2\\theta = ${fmt(F.cos2[2], 4)}`} /></div>}
          </div>
        </>
      }
      readouts={[
        { label: mode === "double" ? "2θ" : `α ${mode === "difference" ? "−" : "+"} β`, value: `${total}°`, emphasis: true },
        { label: "sin directly", value: fmt(sinT, 4) },
        { label: "sin by formula", value: fmt(sVal, 4), emphasis: true },
        { label: "cos by formula", value: fmt(cVal, 4), emphasis: true },
        { label: "Exact sin", value: exactS ? <Tex fit latex={exactS} /> : "—" },
        { label: "Exact cos", value: exactC ? <Tex fit latex={exactC} /> : "—" },
      ]}
      assumptions={[
        "Rotating the point (cos β, sin β) by α lands on (cos(α + β), sin(α + β)). In the rotated frame that point is cos β along α's direction plus sin β perpendicular to it; taking x- and y-coordinates gives the cosine and sine sum formulas.",
        "The difference formulas are the sum formulas with β replaced by −β (cos is even, sin is odd). The double-angle formulas are the sum formulas with β = α.",
        "Exact values appear for multiples of 15°, built from the 30°, 45° and 60° values.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Inverse trig functions
// ---------------------------------------------------------------------------

type IF = "sin" | "cos" | "tan";
export const inverse = (fn: IF, x: number) => (fn === "sin" ? Math.asin(x) : fn === "cos" ? Math.acos(x) : Math.atan(x));
export function InverseTrig({ params }: SimProps) {
  const init = { fn: str(params, "fn", "sin", ["sin", "cos", "tan"] as const) as IF, x: num(params, "x", 0.5, -3, 3) };
  const [fn, setFn] = useState<IF>(init.fn);
  const [xRaw, setX] = useState(init.x);
  const lim = fn === "tan" ? 3 : 1;
  const x = clamp(xRaw, -lim, lim);
  const y = inverse(fn, x);
  const f = { sin: Math.sin, cos: Math.cos, tan: Math.tan }[fn];
  const dom = fn === "cos" ? [0, Math.PI] : fn === "sin" ? [-Math.PI / 2, Math.PI / 2] : [-Math.PI / 2 + 0.01, Math.PI / 2 - 0.01];
  const sx = scale(-4, 4, 0, W), sy = scale(-3.33, 3.33, H, 0);
  const fNaN = (t: number) => (fn === "tan" && Math.abs(Math.cos(t)) < 0.02 ? NaN : f(t));
  const inv = (t: number) => (Math.abs(t) > lim ? NaN : inverse(fn, t));
  const comp = fn === "sin" ? { l: `\\cos(\\arcsin x) = \\sqrt{1 - x^2}`, v: Math.sqrt(1 - x * x) } : fn === "cos" ? { l: `\\sin(\\arccos x) = \\sqrt{1 - x^2}`, v: Math.sqrt(1 - x * x) } : { l: `\\cos(\\arctan x) = \\tfrac{1}{\\sqrt{1 + x^2}}`, v: 1 / Math.sqrt(1 + x * x) };
  const rangeTxt = fn === "cos" ? "[0, π]" : fn === "sin" ? "[−π/2, π/2]" : "(−π/2, π/2)";
  return (
    <SimShell
      subject="mathematics"
      title="Inverse trigonometric functions"
      onReset={() => { setFn(init.fn); setX(init.x); }}
      visual={
        <Plane xMin={-4} xMax={4} yMin={-3.33} yMax={3.33} label={`y = ${fn} x (restricted to ${rangeTxt}) and its inverse, reflected over y = x. arc${fn}(${fmt(x, 2)}) = ${fmt(y, 4)} radians.`}>
          <line x1={sx(-3.33)} y1={sy(-3.33)} x2={sx(3.33)} y2={sy(3.33)} stroke="var(--muted)" strokeDasharray="6 5" />
          <path d={curvePath(fNaN, -4, 4, sx, sy, [-3.33, 3.33], 400)} fill="none" stroke="var(--math)" strokeOpacity={0.25} strokeWidth={2} />
          <path d={curvePath(f, dom[0], dom[1], sx, sy, [-3.33, 3.33])} fill="none" stroke="var(--math)" strokeWidth={4} />
          <path d={curvePath(inv, -4, 4, sx, sy, [-3.33, 3.33], 400)} fill="none" stroke="var(--physics)" strokeWidth={4} />
          <line x1={sx(x)} y1={sy(0)} x2={sx(x)} y2={sy(y)} stroke="var(--chem)" strokeDasharray="4 3" />
          <line x1={sx(0)} y1={sy(y)} x2={sx(x)} y2={sy(y)} stroke="var(--chem)" strokeDasharray="4 3" />
          <line x1={sx(x)} y1={sy(y)} x2={sx(y)} y2={sy(x)} stroke="var(--muted)" strokeDasharray="2 3" />
          <circle cx={sx(x)} cy={sy(y)} r={6} fill="var(--physics)" />
          <circle cx={sx(y)} cy={sy(x)} r={6} fill="var(--math)" />
          <text x={10} y={20} fontSize="12" fontWeight="700" fill="var(--math)">y = {fn} x (bold: restricted)</text>
          <text x={10} y={38} fontSize="12" fontWeight="700" fill="var(--physics)">y = arc{fn} x</text>
        </Plane>
      }
      controls={
        <>
          <Segmented label="Function" value={fn} onChange={(v) => { setFn(v); setX(0.5); }} options={[{ value: "sin", label: "arcsin" }, { value: "cos", label: "arccos" }, { value: "tan", label: "arctan" }]} />
          <Slider label="Input x" value={x} min={-lim} max={lim} step={0.05} onChange={setX} />
          <div className="space-y-1 rounded-lg bg-math-soft px-3 py-2 text-sm">
            <div><Tex fit latex={`\\${fn === "sin" ? "arcsin" : fn === "cos" ? "arccos" : "arctan"}(${fmt(x, 2)}) = ${fmt(y, 4)} \\text{ rad} = ${fmt(y / DEG, 2)}^\\circ`} /></div>
            <div><Tex fit latex={`${comp.l} = ${fmt(comp.v, 4)}`} /></div>
          </div>
        </>
      }
      readouts={[
        { label: `arc${fn} x (radians)`, value: fmt(y, 4), emphasis: true },
        { label: "In degrees", value: `${fmt(y / DEG, 2)}°`, emphasis: true },
        { label: "Check: " + fn + "(output)", value: fmt(f(y), 4) },
        { label: "Output range", value: rangeTxt },
        { label: "Domain of the inverse", value: fn === "tan" ? "all real x" : "[−1, 1]" },
      ]}
      assumptions={[
        `${fn} is not one-to-one, so it has no inverse on its whole domain. Restricting it to ${rangeTxt} keeps one copy of every output; that piece (bold) is reflected over y = x to give arc${fn}.`,
        "The faint curve is the rest of the original function, which the inverse ignores; that's why arcsin(sin x) isn't always x.",
        "Compositions such as cos(arcsin x) come from a right triangle with hypotenuse 1 and opposite side x; the sign follows from the output range.",
        fn === "tan" ? "arctan accepts every real x; the slider shows −3 to 3." : "Inputs outside [−1, 1] have no inverse value because sine and cosine never leave that interval.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Complex numbers in polar form
// ---------------------------------------------------------------------------

type CMode = "polar" | "multiply" | "powers" | "roots";
export function ComplexPlane({ params }: SimProps) {
  const init = { mode: str(params, "mode", "polar", ["polar", "multiply", "powers", "roots"] as const) as CMode, r: num(params, "r", 2, 0.25, 4), t: num(params, "t", 30, 0, 359), wr: num(params, "wr", 1.5, 0.25, 3), wt: num(params, "wt", 60, 0, 359), n: num(params, "n", 3, 1, 8) };
  const [mode, setMode] = useState<CMode>(init.mode);
  const [z, setZ] = useState<CNum>({ r: init.r, t: init.t });
  const [w, setW] = useState<CNum>({ r: init.wr, t: init.wt });
  const [n, setN] = useState(init.n);
  const lim = 5;
  const sx = scale(-lim, lim, 0, W), sy = scale(-lim * (H / W), lim * (H / W), H, 0);
  const S = (c: CNum) => { const p = toRect(c); return { x: sx(p.x), y: sy(p.y) }; };
  const setFrom = (id: "z" | "w", x: number, y: number) => {
    const re = sx.invert(x), im = sy.invert(y);
    const c = { r: clamp(Math.round(Math.hypot(re, im) * 4) / 4, 0.25, 4), t: Math.round(normDeg(Math.atan2(im, re) / DEG)) };
    (id === "z" ? setZ : setW)(c);
  };
  const drag = useSvgDrag<"z" | "w">(W, H, setFrom);
  const zp = toRect(z);
  const prod = mulPolar(z, w);
  const pw = Array.from({ length: n }, (_, k) => powPolar(z, k + 1));
  const rts = rootsPolar(z, Math.max(2, n));
  const arcR = 36;
  const cpx = (c: CNum) => { const p = toRect(c); return `${fmt(p.x, 3)} ${p.y < 0 ? "−" : "+"} ${fmt(Math.abs(p.y), 3)}i`; };
  let extra: ReactNode = null, readouts: { label: string; value: ReactNode; emphasis?: boolean }[] = [], eq = "";
  if (mode === "polar") {
    extra = <><line x1={sx(0)} y1={sy(0)} x2={sx(zp.x)} y2={sy(0)} stroke="var(--physics)" strokeDasharray="5 4" strokeWidth={2} /><line x1={sx(zp.x)} y1={sy(0)} x2={sx(zp.x)} y2={sy(zp.y)} stroke="var(--physics)" strokeDasharray="5 4" strokeWidth={2} /></>;
    eq = `z = ${fmt(zp.x, 3)} ${zp.y < 0 ? "-" : "+"} ${fmt(Math.abs(zp.y), 3)}i = ${fmt(z.r, 2)}(\\cos ${z.t}^\\circ + i\\sin ${z.t}^\\circ)`;
    readouts = [{ label: "a + bi", value: cpx(z), emphasis: true }, { label: "Modulus r = √(a² + b²)", value: fmt(z.r, 3), emphasis: true }, { label: "Argument θ", value: `${z.t}° = ${fmt(z.t * DEG, 4)} rad` }, { label: "tan θ = b/a", value: Math.abs(zp.x) < 1e-9 ? "undefined" : fmt(zp.y / zp.x, 4) }];
  } else if (mode === "multiply") {
    extra = <><line x1={sx(0)} y1={sy(0)} x2={S(w).x} y2={S(w).y} stroke="var(--physics)" strokeWidth={3} /><line x1={sx(0)} y1={sy(0)} x2={S(prod).x} y2={S(prod).y} stroke="var(--chem)" strokeWidth={3} /><circle cx={S(prod).x} cy={S(prod).y} r={7} fill="var(--chem)" /><text x={S(prod).x + 8} y={S(prod).y - 8} fontSize="13" fontWeight="700" fill="var(--chem)">zw</text><AngleArc cx={sx(0)} cy={sy(0)} r={arcR + 18} from={z.t * DEG} to={(z.t + w.t) * DEG} color="var(--physics)" fill={false} /></>;
    eq = `zw = ${fmt(z.r, 2)}\\cdot${fmt(w.r, 2)}\\,(\\cos(${z.t}^\\circ + ${w.t}^\\circ) + i\\sin(${z.t}^\\circ + ${w.t}^\\circ))`;
    readouts = [{ label: "|zw| = |z|·|w|", value: fmt(prod.r, 3), emphasis: true }, { label: "arg(zw) = arg z + arg w", value: `${fmt(prod.t, 0)}°`, emphasis: true }, { label: "zw", value: cpx(prod) }, { label: "z ÷ w", value: `${fmt(z.r / w.r, 3)} at ${fmt(normDeg(z.t - w.t), 0)}°` }];
  } else if (mode === "powers") {
    extra = <>{pw.map((c, k) => { const p = S(c), q = k ? S(pw[k - 1]) : null; return <g key={k}>{q && <line x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke="var(--chem)" strokeWidth={1.5} strokeDasharray="4 3" />}<line x1={sx(0)} y1={sy(0)} x2={p.x} y2={p.y} stroke="var(--chem)" strokeOpacity={0.35} /><circle cx={p.x} cy={p.y} r={5} fill="var(--chem)" /><text x={p.x + 7} y={p.y - 7} fontSize="12" fontWeight="700" fill="var(--chem)">z{k ? ["", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸"][k] : ""}</text></g>; })}</>;
    const zn = pw[n - 1];
    eq = `z^{${n}} = ${fmt(z.r, 2)}^{${n}}(\\cos(${n}\\cdot${z.t}^\\circ) + i\\sin(${n}\\cdot${z.t}^\\circ)) = ${fmt(zn.r, 3)}(\\cos ${fmt(zn.t, 0)}^\\circ + i \\sin ${fmt(zn.t, 0)}^\\circ)`;
    readouts = [{ label: `|z^${n}| = r^${n}`, value: fmt(zn.r, 3), emphasis: true }, { label: `arg = ${n}θ`, value: `${fmt(z.t * n, 0)}° ≡ ${fmt(zn.t, 0)}°`, emphasis: true }, { label: `z^${n}`, value: cpx(zn) }, { label: "Off screen?", value: zn.r > 4.1 ? "Yes: |z^n| > 4" : "No" }];
  } else {
    const m = Math.max(2, n), rr = rts[0].r;
    extra = <><circle cx={sx(0)} cy={sy(0)} r={sx(rr) - sx(0)} fill="none" stroke="var(--chem)" strokeDasharray="4 4" /><polygon points={rts.map((c) => `${S(c).x},${S(c).y}`).join(" ")} fill="var(--chem)" fillOpacity={0.15} stroke="var(--chem)" strokeWidth={2} />{rts.map((c, k) => <g key={k}><circle cx={S(c).x} cy={S(c).y} r={6} fill="var(--chem)" /><text x={S(c).x + 8} y={S(c).y + 14} fontSize="12" fontWeight="700" fill="var(--chem)">w{["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇"][k]}</text></g>)}</>;
    eq = `w_k = \\sqrt[${m}]{${fmt(z.r, 2)}}\\left(\\cos\\tfrac{${z.t}^\\circ + 360^\\circ k}{${m}} + i\\sin\\tfrac{${z.t}^\\circ + 360^\\circ k}{${m}}\\right)`;
    readouts = [{ label: `Number of ${m}th roots`, value: m, emphasis: true }, { label: "Modulus of each root", value: fmt(rr, 4), emphasis: true }, { label: "Spacing", value: `${fmt(360 / m, 2)}°` }, { label: "w₀", value: cpx(rts[0]) }];
  }
  const showW = mode === "multiply";
  return (
    <SimShell
      subject="mathematics"
      title="Complex numbers in polar form"
      onReset={() => { setMode(init.mode); setZ({ r: init.r, t: init.t }); setW({ r: init.wr, t: init.wt }); setN(init.n); }}
      visual={
        <Plane xMin={-lim} xMax={lim} yMin={-lim * (H / W)} yMax={lim * (H / W)} label={`Complex plane with z = ${cpx(z)}, modulus ${fmt(z.r, 2)}, argument ${z.t} degrees. ${mode} view.`} svgRef={drag.ref} onPointerMove={drag.svgProps.onPointerMove} onPointerUp={() => drag.svgProps.onPointerUp()}>
          <text x={W - 8} y={sy(0) - 6} textAnchor="end" fontSize="11" fill="var(--muted)">Re</text>
          <text x={sx(0) + 6} y={12} fontSize="11" fill="var(--muted)">Im</text>
          {extra}
          <line x1={sx(0)} y1={sy(0)} x2={S(z).x} y2={S(z).y} stroke="var(--math)" strokeWidth={3} />
          <AngleArc cx={sx(0)} cy={sy(0)} r={arcR} from={0} to={z.t * DEG} color="var(--math)" label="θ" labelR={arcR + 12} />
          <Handle x={S(z).x} y={S(z).y} name="z" color="var(--math)" label={`z with modulus ${z.r} and argument ${z.t} degrees. Arrow keys: left and right turn, up and down change size.`} onPointerDown={drag.start("z")} onKeyDown={arrowKeys((dx, dy) => setZ((c) => ({ r: clamp(c.r + dy * 0.25, 0.25, 4), t: normDeg(c.t - dx * 5) })))} />
          {showW && <Handle x={S(w).x} y={S(w).y} name="w" color="var(--physics)" label={`w with modulus ${w.r} and argument ${w.t} degrees.`} onPointerDown={drag.start("w")} onKeyDown={arrowKeys((dx, dy) => setW((c) => ({ r: clamp(c.r + dy * 0.25, 0.25, 4), t: normDeg(c.t - dx * 5) })))} />}
        </Plane>
      }
      controls={
        <>
          <Segmented label="Explore" value={mode} onChange={setMode} options={[{ value: "polar", label: "Polar form" }, { value: "multiply", label: "Multiply" }, { value: "powers", label: "Powers" }, { value: "roots", label: "Roots" }]} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="|z|" value={z.r} min={0.25} max={4} step={0.25} onChange={(r) => setZ((c) => ({ ...c, r }))} />
            <Slider label="arg z" value={z.t} min={0} max={359} step={1} unit="°" onChange={(t) => setZ((c) => ({ ...c, t }))} />
            {showW && <><Slider label="|w|" value={w.r} min={0.25} max={3} step={0.25} onChange={(r) => setW((c) => ({ ...c, r }))} /><Slider label="arg w" value={w.t} min={0} max={359} step={1} unit="°" onChange={(t) => setW((c) => ({ ...c, t }))} /></>}
          </div>
          {(mode === "powers" || mode === "roots") && <Slider label={mode === "powers" ? "Power n" : "Root n"} value={mode === "roots" ? Math.max(2, n) : n} min={mode === "roots" ? 2 : 1} max={8} step={1} onChange={setN} />}
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={eq} /></div>
        </>
      }
      readouts={readouts}
      assumptions={[
        "a + bi is plotted at (a, b). Its modulus r is the distance from 0 and its argument θ the angle from the positive real axis, so a = r cos θ and b = r sin θ.",
        "Multiplying multiplies moduli and adds arguments; dividing divides moduli and subtracts arguments.",
        "De Moivre: zⁿ = rⁿ(cos nθ + i sin nθ). The n nth roots share modulus r^(1/n) and are spaced 360°/n apart: the vertices of a regular n-gon.",
        "Angles are shown in degrees and reduced to 0°–360°; z snaps to quarter-unit moduli and whole degrees when dragged.",
      ]}
    />
  );
}
