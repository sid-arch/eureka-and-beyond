// Group m2: coordinate geometry and circles. Partitioning a segment,
// coordinate proofs, equations of circles, tangent/chord/secant relationships,
// and compositions of transformations.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { Plane } from "../math-graphs";
import { fmt, num, scale, SimShell, Slider, type SimProps } from "../shell";
import { arrowKeys, clamp, DEG, Handle, RightMark, Select, str, Ticks, useSvgDrag, type Pt } from "./m2-common";

const W = 480, H = 400;
const poly = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

// ---------------------------------------------------------------------------
// Partitioning a segment
// ---------------------------------------------------------------------------

/** Point P that divides directed segment AB in the ratio m : n. */
export function partition(A: Pt, B: Pt, m: number, n: number) {
  const k = m / (m + n);
  return { k, P: { x: A.x + k * (B.x - A.x), y: A.y + k * (B.y - A.y) } };
}
/** Endpoint B given A, the partition point P and the ratio m : n. */
export function endpointFrom(A: Pt, P: Pt, m: number, n: number) {
  const k = m / (m + n);
  return { x: A.x + (P.x - A.x) / k, y: A.y + (P.y - A.y) / k };
}

export function PartitionSegment({ params }: SimProps) {
  const init = { ax: num(params, "ax", -6, -8, 8), ay: num(params, "ay", -4, -7, 7), bx: num(params, "bx", 6, -8, 8), by: num(params, "by", 5, -7, 7), m: num(params, "m", 1, 1, 8), n: num(params, "n", 2, 1, 8) };
  const [A, setA] = useState<Pt>({ x: init.ax, y: init.ay });
  const [B, setB] = useState<Pt>({ x: init.bx, y: init.by });
  const [m, setM] = useState(init.m);
  const [n, setN] = useState(init.n);
  const sx = scale(-8, 8, 0, W), sy = scale(-7, 7, H, 0);
  const { k, P } = partition(A, B, m, n);
  const setPt = (id: "A" | "B", x: number, y: number) => (id === "A" ? setA : setB)({ x: clamp(Math.round(x), -8, 8), y: clamp(Math.round(y), -7, 7) });
  const drag = useSvgDrag<"A" | "B">(W, H, (id, x, y) => setPt(id, sx.invert(x), sy.invert(y)));
  const parts = m + n;
  return (
    <SimShell
      subject="mathematics"
      title="Partitioning a segment"
      onReset={() => { setA({ x: init.ax, y: init.ay }); setB({ x: init.bx, y: init.by }); setM(init.m); setN(init.n); }}
      visual={
        <Plane xMin={-8} xMax={8} yMin={-7} yMax={7} label={`Segment from A(${A.x}, ${A.y}) to B(${B.x}, ${B.y}) split ${m} to ${n} at P(${fmt(P.x)}, ${fmt(P.y)}).`} svgRef={drag.ref} onPointerMove={drag.svgProps.onPointerMove} onPointerUp={() => drag.svgProps.onPointerUp()}>
          <line x1={sx(A.x)} y1={sy(A.y)} x2={sx(P.x)} y2={sy(P.y)} stroke="var(--math)" strokeWidth={5} />
          <line x1={sx(P.x)} y1={sy(P.y)} x2={sx(B.x)} y2={sy(B.y)} stroke="var(--physics)" strokeWidth={5} />
          {Array.from({ length: parts - 1 }, (_, i) => { const q = partition(A, B, i + 1, parts - i - 1).P; return <circle key={i} cx={sx(q.x)} cy={sy(q.y)} r={3.5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} />; })}
          <line x1={sx(A.x)} y1={sy(A.y)} x2={sx(P.x)} y2={sy(A.y)} stroke="var(--math)" strokeDasharray="4 4" />
          <line x1={sx(P.x)} y1={sy(A.y)} x2={sx(P.x)} y2={sy(P.y)} stroke="var(--math)" strokeDasharray="4 4" />
          <circle cx={sx(P.x)} cy={sy(P.y)} r={7} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />
          <text x={sx(P.x) + 10} y={sy(P.y) + 18} fontSize="14" fontWeight="700" fill="var(--chem)">P</text>
          <Handle x={sx(A.x)} y={sy(A.y)} name="A" color="var(--math)" label={`Point A at ${A.x}, ${A.y}. Arrow keys move it.`} onPointerDown={drag.start("A")} onKeyDown={arrowKeys((dx, dy) => setPt("A", A.x + dx, A.y + dy))} />
          <Handle x={sx(B.x)} y={sy(B.y)} name="B" color="var(--physics)" label={`Point B at ${B.x}, ${B.y}. Arrow keys move it.`} onPointerDown={drag.start("B")} onKeyDown={arrowKeys((dx, dy) => setPt("B", B.x + dx, B.y + dy))} />
        </Plane>
      }
      controls={
        <>
          <Slider label="Ratio part m (A to P)" value={m} min={1} max={8} step={1} onChange={setM} />
          <Slider label="Ratio part n (P to B)" value={n} min={1} max={8} step={1} onChange={setN} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`P = A + \\tfrac{${m}}{${parts}}(B - A) = (${A.x} + \\tfrac{${m}}{${parts}}\\cdot ${B.x - A.x},\\ ${A.y} + \\tfrac{${m}}{${parts}}\\cdot ${B.y - A.y})`} /></div>
          <p className="text-sm text-muted">Drag A and B (or focus them and use arrow keys). The hollow dots split AB into {parts} equal steps.</p>
        </>
      }
      readouts={[
        { label: "P", value: `(${fmt(P.x)}, ${fmt(P.y)})`, emphasis: true },
        { label: "Fraction of the way, k", value: `${m}/${parts} ≈ ${fmt(k, 3)}`, emphasis: true },
        { label: "AP ÷ PB", value: `${fmt(Math.hypot(P.x - A.x, P.y - A.y) / Math.hypot(B.x - P.x, B.y - P.y), 3)} = ${m}/${n}` },
        { label: "Run, rise of AB", value: `${B.x - A.x}, ${B.y - A.y}` },
      ]}
      assumptions={[
        "A ratio m : n from A to B means P is m/(m + n) of the way along the directed segment, not m/n.",
        "The dashed legs show that P moves the same fraction k of the run and of the rise.",
        "Direction matters: the ratio 1 : 2 from A to B gives a different point than 1 : 2 from B to A.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Coordinate proofs
// ---------------------------------------------------------------------------

type ProofKind = "midsegment" | "rectangle" | "parallelogram" | "hypotenuse";
export function CoordinateProof({ params }: SimProps) {
  const init = { kind: str(params, "kind", "midsegment", ["midsegment", "rectangle", "parallelogram", "hypotenuse"] as const) as ProofKind, a: num(params, "a", 4, 1, 6), b: num(params, "b", 2, 0, 5), c: num(params, "c", 3, 1, 5) };
  const [kind, setKind] = useState<ProofKind>(init.kind);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [c, setC] = useState(init.c);
  const sx = scale(-2, 14, 0, W), sy = scale(-2, 12, H, 0);
  const S = (p: Pt) => ({ x: sx(p.x), y: sy(p.y) });
  let verts: Pt[] = [], names: string[] = [], symbolic: string[] = [], extra: ReactNode = null, readouts: { label: string; value: ReactNode; emphasis?: boolean }[] = [], claim = "";
  const lab = (p: Pt, s: string) => `${s}(${fmt(p.x)}, ${fmt(p.y)})`;
  if (kind === "midsegment") {
    verts = [{ x: 0, y: 0 }, { x: 2 * a, y: 0 }, { x: 2 * b, y: 2 * c }]; names = ["O(0, 0)", "B(2a, 0)", "C(2b, 2c)"];
    const M = { x: b, y: c }, N = { x: a + b, y: c };
    claim = "The midsegment MN is parallel to OB and half as long.";
    symbolic = ["M = \\left(\\tfrac{0 + 2b}{2}, \\tfrac{0 + 2c}{2}\\right) = (b, c)", "N = \\left(\\tfrac{2a + 2b}{2}, \\tfrac{0 + 2c}{2}\\right) = (a + b, c)", "\\text{slope } MN = \\tfrac{c - c}{(a+b) - b} = 0 = \\text{slope } OB", "MN = (a + b) - b = a = \\tfrac{1}{2}(2a) = \\tfrac{1}{2}OB"];
    extra = <><line x1={S(M).x} y1={S(M).y} x2={S(N).x} y2={S(N).y} stroke="var(--chem)" strokeWidth={4} />{[[M, "M"], [N, "N"]].map(([p, s]) => <g key={s as string}><circle cx={S(p as Pt).x} cy={S(p as Pt).y} r={5} fill="var(--chem)" /><text x={S(p as Pt).x + 8} y={S(p as Pt).y - 8} fontSize="12" fontWeight="700" fill="var(--chem)">{lab(p as Pt, s as string)}</text></g>)}</>;
    readouts = [{ label: "MN", value: fmt(a), emphasis: true }, { label: "OB", value: fmt(2 * a) }, { label: "Slopes MN, OB", value: "0, 0", emphasis: true }];
  } else if (kind === "rectangle") {
    verts = [{ x: 0, y: 0 }, { x: a * 2, y: 0 }, { x: a * 2, y: c * 2 }, { x: 0, y: c * 2 }]; names = ["O(0, 0)", "A(a, 0)", "B(a, b)", "C(0, b)"];
    claim = "The diagonals of a rectangle are congruent.";
    symbolic = ["OB = \\sqrt{(a - 0)^2 + (b - 0)^2} = \\sqrt{a^2 + b^2}", "AC = \\sqrt{(0 - a)^2 + (b - 0)^2} = \\sqrt{a^2 + b^2}", "\\therefore OB = AC"];
    extra = <><line x1={S(verts[0]).x} y1={S(verts[0]).y} x2={S(verts[2]).x} y2={S(verts[2]).y} stroke="var(--chem)" strokeWidth={3} /><line x1={S(verts[1]).x} y1={S(verts[1]).y} x2={S(verts[3]).x} y2={S(verts[3]).y} stroke="var(--physics)" strokeWidth={3} /></>;
    readouts = [{ label: "Here a, b", value: `${2 * a}, ${2 * c}` }, { label: "OB", value: fmt(Math.hypot(2 * a, 2 * c), 3), emphasis: true }, { label: "AC", value: fmt(Math.hypot(2 * a, 2 * c), 3), emphasis: true }];
  } else if (kind === "parallelogram") {
    verts = [{ x: 0, y: 0 }, { x: 2 * a, y: 0 }, { x: 2 * a + b, y: 2 * c }, { x: b, y: 2 * c }]; names = ["O(0, 0)", "A(a, 0)", "B(a + b, c)", "C(b, c)"];
    const mid = { x: a + b / 2, y: c };
    claim = "The diagonals of a parallelogram bisect each other.";
    symbolic = ["\\text{mid } OB = \\left(\\tfrac{a + b}{2}, \\tfrac{c}{2}\\right)", "\\text{mid } AC = \\left(\\tfrac{a + b}{2}, \\tfrac{0 + c}{2}\\right)", "\\text{Same point, so each diagonal cuts the other in half.}"];
    extra = <><line x1={S(verts[0]).x} y1={S(verts[0]).y} x2={S(verts[2]).x} y2={S(verts[2]).y} stroke="var(--chem)" strokeWidth={3} /><line x1={S(verts[1]).x} y1={S(verts[1]).y} x2={S(verts[3]).x} y2={S(verts[3]).y} stroke="var(--physics)" strokeWidth={3} /><circle cx={S(mid).x} cy={S(mid).y} r={6} fill="var(--ink)" /><Ticks p={S(verts[0])} q={S(mid)} n={1} /><Ticks p={S(mid)} q={S(verts[2])} n={1} /><Ticks p={S(verts[1])} q={S(mid)} n={2} /><Ticks p={S(mid)} q={S(verts[3])} n={2} /></>;
    readouts = [{ label: "Here a, b, c", value: `${2 * a}, ${b}, ${2 * c}` }, { label: "Midpoint of OB", value: `(${fmt(mid.x)}, ${fmt(mid.y)})`, emphasis: true }, { label: "Midpoint of AC", value: `(${fmt(mid.x)}, ${fmt(mid.y)})`, emphasis: true }];
  } else {
    verts = [{ x: 0, y: 0 }, { x: 2 * a, y: 0 }, { x: 0, y: 2 * c }]; names = ["O(0, 0)", "A(2a, 0)", "B(0, 2b)"];
    const M = { x: a, y: c };
    claim = "The midpoint of the hypotenuse is the same distance from all three vertices.";
    symbolic = ["M = (a, b)", "MO = \\sqrt{a^2 + b^2}", "MA = \\sqrt{(2a - a)^2 + (0 - b)^2} = \\sqrt{a^2 + b^2}", "MB = \\sqrt{(0 - a)^2 + (2b - b)^2} = \\sqrt{a^2 + b^2}"];
    const r = Math.hypot(a, c);
    extra = <><circle cx={S(M).x} cy={S(M).y} r={sx(r) - sx(0)} fill="none" stroke="var(--physics)" strokeDasharray="5 4" />{verts.map((v, i) => <line key={i} x1={S(M).x} y1={S(M).y} x2={S(v).x} y2={S(v).y} stroke="var(--chem)" strokeWidth={2.5} />)}<circle cx={S(M).x} cy={S(M).y} r={5} fill="var(--chem)" /><text x={S(M).x + 8} y={S(M).y - 8} fontSize="12" fontWeight="700" fill="var(--chem)">{lab(M, "M")}</text><RightMark v={S(verts[0])} u={{ x: 1, y: 0 }} w={{ x: 0, y: -1 }} /></>;
    readouts = [{ label: "MO = MA = MB", value: fmt(r, 3), emphasis: true }, { label: "Here a, b", value: `${a}, ${c}` }];
  }
  const sv = verts.map(S);
  return (
    <SimShell
      subject="mathematics"
      title="Coordinate proofs"
      onReset={() => { setKind(init.kind); setA(init.a); setB(init.b); setC(init.c); }}
      visual={
        <Plane xMin={-2} xMax={14} yMin={-2} yMax={12} label={`${claim} Vertices ${verts.map((v) => `(${fmt(v.x)}, ${fmt(v.y)})`).join(", ")}.`}>
          <polygon points={poly(sv)} fill="var(--math)" fillOpacity={0.15} stroke="var(--math)" strokeWidth={3} strokeLinejoin="round" />
          {extra}
          {sv.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r={5} fill="var(--math)" /><text x={p.x + (i === 0 ? -6 : 8)} y={p.y + (verts[i].y === 0 ? 18 : -8)} textAnchor={i === 0 ? "end" : "start"} fontSize="12" fontWeight="700" fill="var(--math)">{names[i]}</text></g>)}
        </Plane>
      }
      controls={
        <>
          <Select label="Theorem" value={kind} onChange={setKind} options={[{ value: "midsegment", label: "Triangle midsegment" }, { value: "rectangle", label: "Rectangle diagonals congruent" }, { value: "parallelogram", label: "Parallelogram diagonals bisect" }, { value: "hypotenuse", label: "Midpoint of the hypotenuse" }]} />
          <Slider label="a" value={a} min={1} max={6} step={1} onChange={setA} />
          {(kind === "midsegment" || kind === "parallelogram") && <Slider label="b" value={b} min={0} max={5} step={1} onChange={setB} />}
          <Slider label={kind === "midsegment" || kind === "parallelogram" ? "c" : "b"} value={c} min={1} max={5} step={1} onChange={setC} />
          <div className="space-y-1 rounded-lg bg-math-soft px-3 py-2 text-sm">{symbolic.map((l) => <div key={l}><Tex fit latex={l} /></div>)}</div>
        </>
      }
      readouts={[{ label: "Claim", value: claim }, ...readouts]}
      assumptions={[
        "Place the figure to make the algebra easy: a vertex at the origin and a side on the x-axis. Using 2a, 2b, 2c avoids fractions in midpoints.",
        "The symbolic work uses letters, so it covers every figure of that type at once. The sliders only show particular cases; no single case is a proof.",
        "Tools: slope (parallel and perpendicular), distance formula (congruent segments) and midpoint formula (bisection).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Equations of circles
// ---------------------------------------------------------------------------

/** General form x² + y² + Dx + Ey + F = 0 of (x − h)² + (y − k)² = r². */
export const generalForm = (h: number, k: number, r: number) => ({ D: -2 * h, E: -2 * k, F: h * h + k * k - r * r });
/** Center and radius from general form (null if no real circle). */
export function fromGeneral(D: number, E: number, F: number) {
  const h = -D / 2, k = -E / 2, r2 = h * h + k * k - F;
  return r2 > 0 ? { h, k, r: Math.sqrt(r2) } : null;
}
export function pointStatus(h: number, k: number, r: number, x: number, y: number) {
  const d2 = (x - h) ** 2 + (y - k) ** 2;
  return Math.abs(d2 - r * r) < 1e-9 ? "on" : d2 < r * r ? "inside" : "outside";
}

export function CircleEquation({ params }: SimProps) {
  const init = { h: num(params, "h", 2, -6, 6), k: num(params, "k", -1, -5, 5), r: num(params, "r", 5, 1, 7), qx: num(params, "qx", 5, -8, 8), qy: num(params, "qy", 3, -7, 7) };
  const [C, setC] = useState<Pt>({ x: init.h, y: init.k });
  const [r, setR] = useState(init.r);
  const [Q, setQ] = useState<Pt>({ x: init.qx, y: init.qy });
  const sx = scale(-8, 8, 0, W), sy = scale(-7, 7, H, 0);
  const set = (id: "C" | "Q", x: number, y: number) => (id === "C" ? setC({ x: clamp(Math.round(x), -6, 6), y: clamp(Math.round(y), -5, 5) }) : setQ({ x: clamp(Math.round(x), -8, 8), y: clamp(Math.round(y), -7, 7) }));
  const drag = useSvgDrag<"C" | "Q">(W, H, (id, x, y) => set(id, sx.invert(x), sy.invert(y)));
  const g = generalForm(C.x, C.y, r);
  const d = Math.hypot(Q.x - C.x, Q.y - C.y);
  const st = pointStatus(C.x, C.y, r, Q.x, Q.y);
  const sgn = (v: number, letter: string) => (v === 0 ? "" : `${v < 0 ? "-" : "+"} ${Math.abs(v) === 1 && letter ? "" : Math.abs(v)}${letter}`);
  const std = `(x ${C.x < 0 ? "+" : "-"} ${Math.abs(C.x)})^2 + (y ${C.y < 0 ? "+" : "-"} ${Math.abs(C.y)})^2 = ${r * r}`;
  const gen = `x^2 + y^2 ${sgn(g.D, "x")} ${sgn(g.E, "y")} ${sgn(g.F, "")} = 0`;
  return (
    <SimShell
      subject="mathematics"
      title="Equations of circles"
      onReset={() => { setC({ x: init.h, y: init.k }); setR(init.r); setQ({ x: init.qx, y: init.qy }); }}
      visual={
        <Plane xMin={-8} xMax={8} yMin={-7} yMax={7} label={`Circle centered at (${C.x}, ${C.y}) with radius ${r}. Point Q(${Q.x}, ${Q.y}) is ${st} the circle, distance ${fmt(d, 2)} from the center.`} svgRef={drag.ref} onPointerMove={drag.svgProps.onPointerMove} onPointerUp={() => drag.svgProps.onPointerUp()}>
          <circle cx={sx(C.x)} cy={sy(C.y)} r={sx(r) - sx(0)} fill="var(--math)" fillOpacity={0.08} stroke="var(--math)" strokeWidth={3} />
          <line x1={sx(C.x)} y1={sy(C.y)} x2={sx(Q.x)} y2={sy(C.y)} stroke="var(--physics)" strokeWidth={2} strokeDasharray="5 4" />
          <line x1={sx(Q.x)} y1={sy(C.y)} x2={sx(Q.x)} y2={sy(Q.y)} stroke="var(--physics)" strokeWidth={2} strokeDasharray="5 4" />
          <line x1={sx(C.x)} y1={sy(C.y)} x2={sx(Q.x)} y2={sy(Q.y)} stroke="var(--chem)" strokeWidth={2.5} />
          <text x={(sx(C.x) + sx(Q.x)) / 2} y={sy(C.y) + (Q.y >= C.y ? 16 : -6)} textAnchor="middle" fontSize="12" fill="var(--physics)">{Math.abs(Q.x - C.x)}</text>
          <text x={sx(Q.x) + 6} y={(sy(C.y) + sy(Q.y)) / 2} fontSize="12" fill="var(--physics)">{Math.abs(Q.y - C.y)}</text>
          <Handle x={sx(C.x)} y={sy(C.y)} name="center" color="var(--math)" label={`Center at ${C.x}, ${C.y}. Arrow keys move it.`} onPointerDown={drag.start("C")} onKeyDown={arrowKeys((dx, dy) => set("C", C.x + dx, C.y + dy))} />
          <Handle x={sx(Q.x)} y={sy(Q.y)} name="Q" color={st === "on" ? "var(--success)" : "var(--chem)"} label={`Test point Q at ${Q.x}, ${Q.y}. Arrow keys move it.`} onPointerDown={drag.start("Q")} onKeyDown={arrowKeys((dx, dy) => set("Q", Q.x + dx, Q.y + dy))} />
        </Plane>
      }
      controls={
        <>
          <Slider label="Radius r" value={r} min={1} max={7} step={1} onChange={setR} />
          <div className="space-y-1 rounded-lg bg-math-soft px-3 py-2 text-sm"><div><Tex fit latex={std} /></div><div><Tex fit latex={gen} /></div></div>
          <div className="rounded-lg bg-sunken px-3 py-2 text-sm"><Tex fit latex={`(${Q.x} - ${C.x})^2 + (${Q.y} - ${C.y})^2 = ${(Q.x - C.x) ** 2 + (Q.y - C.y) ** 2} ${st === "on" ? "=" : st === "inside" ? "<" : ">"} ${r * r}`} /></div>
          <p className="text-sm text-muted">Drag the center and Q, or focus them and use the arrow keys.</p>
        </>
      }
      readouts={[
        { label: "Center, radius", value: `(${C.x}, ${C.y}), ${r}`, emphasis: true },
        { label: "Distance from center to Q", value: fmt(d, 3) },
        { label: "Q is", value: `${st} the circle`, emphasis: true },
        { label: "D, E, F", value: `${g.D}, ${g.E}, ${g.F}` },
      ]}
      assumptions={[
        "A point (x, y) is on the circle exactly when its distance from (h, k) is r. Squaring the distance formula gives (x − h)² + (y − k)² = r².",
        "Expanding gives general form x² + y² + Dx + Ey + F = 0 with D = −2h, E = −2k, F = h² + k² − r². Completing the square reverses this.",
        "The dashed legs are the horizontal and vertical distances used in the distance formula.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Tangents, chords and secants
// ---------------------------------------------------------------------------

/** Where the line E + t·(cos a, sin a) meets the circle x² + y² = R² (sorted t values). */
export function lineCircle(E: Pt, a: number, R: number): number[] {
  const dx = Math.cos(a), dy = Math.sin(a);
  const b = E.x * dx + E.y * dy, c = E.x * E.x + E.y * E.y - R * R;
  const disc = b * b - c;
  if (disc < 0) return [];
  return [-b - Math.sqrt(disc), -b + Math.sqrt(disc)];
}
/** Power of a point: |P|² − R² (negative inside the circle). */
export const powerOfPoint = (P: Pt, R: number) => P.x * P.x + P.y * P.y - R * R;

type CS = "tangent" | "chords" | "secants" | "secant-tangent";
export function ChordSecant({ params }: SimProps) {
  const init = { mode: str(params, "mode", "chords", ["tangent", "chords", "secants", "secant-tangent"] as const) as CS };
  const R = 4;
  const [mode, setMode] = useState<CS>(init.mode);
  const [Ein, setEin] = useState<Pt>({ x: 1, y: 0.5 });
  const [Pout, setPout] = useState<Pt>({ x: -7, y: 1 });
  const [a1, setA1] = useState(30);
  const [a2, setA2] = useState(110);
  const [d1, setD1] = useState(8);
  const [d2, setD2] = useState(-20);
  const sx = scale(-8, 8, 0, W), sy = scale(-7, 7, H, 0);
  const S = (p: Pt) => ({ x: sx(p.x), y: sy(p.y) });
  const inside = mode === "chords";
  const P = inside ? Ein : Pout;
  const setP = (x: number, y: number) => {
    const p = { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 }, L = Math.hypot(p.x, p.y);
    if (inside) { if (L < R - 0.6) setEin(p); }
    else if (L > R + 0.9 && Math.abs(p.x) <= 7.5 && Math.abs(p.y) <= 6.5) setPout(p);
  };
  const drag = useSvgDrag<"P">(W, H, (_, x, y) => setP(sx.invert(x), sy.invert(y)));
  const toC = Math.atan2(-P.y, -P.x); // direction from P toward the center
  const dist0 = Math.hypot(P.x, P.y);
  const maxOff = inside ? 90 : (Math.asin(Math.min(1, R / dist0)) / DEG) - 1;
  const lines: { a: number; col: string; names: [string, string] }[] = [];
  if (mode === "chords") { lines.push({ a: a1 * DEG, col: "var(--math)", names: ["A", "B"] }, { a: a2 * DEG, col: "var(--physics)", names: ["C", "D"] }); }
  if (mode === "secants" || mode === "secant-tangent") lines.push({ a: toC + clamp(d1, -maxOff, maxOff) * DEG, col: "var(--math)", names: ["A", "B"] });
  if (mode === "secants") lines.push({ a: toC + clamp(d2, -maxOff, maxOff) * DEG, col: "var(--physics)", names: ["C", "D"] });
  const pw = powerOfPoint(P, R);
  const tanLen = Math.sqrt(Math.max(0, pw));
  const tangentPts = !inside ? [1, -1].map((sg) => { const base = Math.atan2(P.y, P.x), off = Math.acos(R / dist0); return { x: R * Math.cos(base + sg * off), y: R * Math.sin(base + sg * off) }; }) : [];
  const segs = lines.map((l) => {
    const ts = lineCircle(P, l.a, R);
    const pts = ts.map((t) => ({ x: P.x + t * Math.cos(l.a), y: P.y + t * Math.sin(l.a) }));
    return { ...l, ts, pts, near: Math.abs(ts[0]), far: Math.abs(ts[1]) };
  });
  const prods = segs.map((s) => (inside ? Math.abs(s.ts[0]) * Math.abs(s.ts[1]) : s.near * s.far));
  let eq = "";
  if (mode === "chords") eq = `AE \\cdot EB = ${fmt(Math.abs(segs[0].ts[0]), 2)} \\cdot ${fmt(Math.abs(segs[0].ts[1]), 2)} = ${fmt(prods[0], 2)},\\quad CE \\cdot ED = ${fmt(prods[1], 2)}`;
  if (mode === "secants") eq = `PA \\cdot PB = ${fmt(segs[0].near, 2)} \\cdot ${fmt(segs[0].far, 2)} = ${fmt(prods[0], 2)},\\quad PC \\cdot PD = ${fmt(prods[1], 2)}`;
  if (mode === "secant-tangent") eq = `PT^2 = ${fmt(tanLen, 2)}^2 = ${fmt(pw, 2)},\\quad PA \\cdot PB = ${fmt(segs[0].near, 2)} \\cdot ${fmt(segs[0].far, 2)} = ${fmt(prods[0], 2)}`;
  if (mode === "tangent") eq = `PT_1 = PT_2 = \\sqrt{OP^2 - r^2} = \\sqrt{${fmt(dist0 ** 2, 2)} - ${R * R}} = ${fmt(tanLen, 3)}`;
  return (
    <SimShell
      subject="mathematics"
      title="Tangents, chords and secants"
      onReset={() => { setMode(init.mode); setEin({ x: 1, y: 0.5 }); setPout({ x: -7, y: 1 }); setA1(30); setA2(110); setD1(8); setD2(-20); }}
      visual={
        <Plane xMin={-8} xMax={8} yMin={-7} yMax={7} label={`Circle of radius ${R}. ${mode} view with point ${inside ? "E" : "P"} at (${P.x}, ${P.y}). ${inside ? "Products of chord segments" : "Power of the point"}: ${fmt(Math.abs(pw), 2)}.`} svgRef={drag.ref} onPointerMove={drag.svgProps.onPointerMove} onPointerUp={() => drag.svgProps.onPointerUp()}>
          <circle cx={sx(0)} cy={sy(0)} r={sx(R) - sx(0)} fill="var(--math)" fillOpacity={0.06} stroke="var(--ink)" strokeWidth={2.5} />
          <circle cx={sx(0)} cy={sy(0)} r={4} fill="var(--ink)" />
          <text x={sx(0) + 6} y={sy(0) + 16} fontSize="12" fill="var(--ink)">O</text>
          {segs.map((s, i) => (
            <g key={i}>
              <line x1={S(inside ? s.pts[0] : P).x} y1={S(inside ? s.pts[0] : P).y} x2={S(s.pts[1]).x} y2={S(s.pts[1]).y} stroke={s.col} strokeWidth={3} />
              {s.pts.map((q, j) => <g key={j}><circle cx={S(q).x} cy={S(q).y} r={5} fill={s.col} /><text x={S(q).x + 8} y={S(q).y - 8} fontSize="13" fontWeight="700" fill={s.col}>{s.names[inside ? j : j]}</text></g>)}
            </g>
          ))}
          {(mode === "tangent" || mode === "secant-tangent") && tangentPts.slice(0, mode === "tangent" ? 2 : 1).map((T, i) => {
            const st = S(T), so = S({ x: 0, y: 0 }), sp = S(P);
            const u = { x: (so.x - st.x) / Math.hypot(so.x - st.x, so.y - st.y), y: (so.y - st.y) / Math.hypot(so.x - st.x, so.y - st.y) };
            const w = { x: (sp.x - st.x) / Math.hypot(sp.x - st.x, sp.y - st.y), y: (sp.y - st.y) / Math.hypot(sp.x - st.x, sp.y - st.y) };
            return (
              <g key={i}>
                <line x1={sp.x} y1={sp.y} x2={st.x} y2={st.y} stroke="var(--chem)" strokeWidth={3} />
                <line x1={so.x} y1={so.y} x2={st.x} y2={st.y} stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" />
                <RightMark v={st} u={u} w={w} />
                <circle cx={st.x} cy={st.y} r={5} fill="var(--chem)" />
                <text x={st.x + 8} y={st.y - 8} fontSize="13" fontWeight="700" fill="var(--chem)">{mode === "tangent" ? `T${i ? "₂" : "₁"}` : "T"}</text>
                {mode === "tangent" && <Ticks p={sp} q={st} n={1} />}
              </g>
            );
          })}
          <Handle x={S(P).x} y={S(P).y} name={inside ? "E" : "P"} color="var(--ink)" label={`Point ${inside ? "E" : "P"} at ${P.x}, ${P.y}. Arrow keys move it.`} onPointerDown={drag.start("P")} onKeyDown={arrowKeys((dx, dy) => setP(P.x + dx * 0.5, P.y + dy * 0.5))} />
        </Plane>
      }
      controls={
        <>
          <Select label="Relationship" value={mode} onChange={setMode} options={[{ value: "tangent", label: "Tangents from an external point" }, { value: "chords", label: "Two chords crossing inside" }, { value: "secants", label: "Two secants from outside" }, { value: "secant-tangent", label: "A secant and a tangent" }]} />
          {mode === "chords" && <><Slider label="Direction of chord AB" value={a1} min={0} max={179} step={1} unit="°" onChange={setA1} /><Slider label="Direction of chord CD" value={a2} min={0} max={179} step={1} unit="°" onChange={setA2} /></>}
          {(mode === "secants" || mode === "secant-tangent") && <Slider label="Secant PAB: turn from the center line" value={clamp(d1, -Math.floor(maxOff), Math.floor(maxOff))} min={-Math.floor(maxOff)} max={Math.floor(maxOff)} step={1} unit="°" onChange={setD1} />}
          {mode === "secants" && <Slider label="Secant PCD: turn from the center line" value={clamp(d2, -Math.floor(maxOff), Math.floor(maxOff))} min={-Math.floor(maxOff)} max={Math.floor(maxOff)} step={1} unit="°" onChange={setD2} />}
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={eq} /></div>
          <p className="text-sm text-muted">Drag {inside ? "E" : "P"} (or focus it and use the arrow keys). The products stay equal as everything moves.</p>
        </>
      }
      readouts={mode === "tangent" ? [
        { label: "PT₁ = PT₂", value: fmt(tanLen, 3), emphasis: true },
        { label: "OP", value: fmt(dist0, 3) },
        { label: "Angle between radius and tangent", value: "90°", emphasis: true },
      ] : [
        ...segs.map((_, i) => ({ label: mode === "chords" ? (i ? "CE · ED" : "AE · EB") : i ? "PC · PD" : "PA · PB", value: fmt(prods[i], 3), emphasis: true })),
        ...(mode === "secant-tangent" ? [{ label: "PT²", value: fmt(pw, 3), emphasis: true }] : []),
        { label: "r² − OE² or OP² − r²", value: fmt(Math.abs(pw), 3) },
      ]}
      assumptions={[
        "A tangent is perpendicular to the radius at the point of tangency, and the two tangent segments from an external point are congruent.",
        "Intersecting chords: AE · EB = CE · ED. Two secants: PA · PB = PC · PD (outside part times whole secant). Secant and tangent: PT² = PA · PB.",
        "Every one of these products equals the power of the point, |OP² − r²|, which is why they don't depend on the direction of the lines.",
        "The circle has radius 4 centered at the origin; points snap to half units.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Compositions of transformations
// ---------------------------------------------------------------------------

/** Affine map (x, y) → (a x + b y + e, c x + d y + f). */
export type Aff = { a: number; b: number; c: number; d: number; e: number; f: number };
export const apply = (T: Aff, p: Pt): Pt => ({ x: T.a * p.x + T.b * p.y + T.e, y: T.c * p.x + T.d * p.y + T.f });
/** first then second. */
export const compose = (first: Aff, second: Aff): Aff => ({
  a: second.a * first.a + second.b * first.c, b: second.a * first.b + second.b * first.d,
  c: second.c * first.a + second.d * first.c, d: second.c * first.b + second.d * first.d,
  e: second.a * first.e + second.b * first.f + second.e, f: second.c * first.e + second.d * first.f + second.f,
});
export type TKind = "translate" | "rx" | "ry" | "rxc" | "ryx" | "rot90" | "rot180";
export function makeT(kind: TKind, p: { a: number; b: number; c: number }): Aff {
  switch (kind) {
    case "translate": return { a: 1, b: 0, c: 0, d: 1, e: p.a, f: p.b };
    case "rx": return { a: 1, b: 0, c: 0, d: -1, e: 0, f: 0 };
    case "ry": return { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    case "rxc": return { a: -1, b: 0, c: 0, d: 1, e: 2 * p.c, f: 0 };
    case "ryx": return { a: 0, b: 1, c: 1, d: 0, e: 0, f: 0 };
    case "rot90": return { a: 0, b: -1, c: 1, d: 0, e: 0, f: 0 };
    case "rot180": return { a: -1, b: 0, c: 0, d: -1, e: 0, f: 0 };
  }
}
/** Name the single rigid motion equal to T. */
export function describe(T: Aff): string {
  const r = (v: number) => fmt(v, 2);
  const det = T.a * T.d - T.b * T.c;
  if (det > 0) {
    const ang = ((Math.atan2(T.c, T.a) / DEG) + 360) % 360;
    if (Math.abs(ang) < 1e-6 || Math.abs(ang - 360) < 1e-6) return Math.abs(T.e) < 1e-9 && Math.abs(T.f) < 1e-9 ? "identity (no change)" : `translation by ⟨${r(T.e)}, ${r(T.f)}⟩`;
    // fixed point: (I − M) p = t
    const m11 = 1 - T.a, m12 = -T.b, m21 = -T.c, m22 = 1 - T.d, D = m11 * m22 - m12 * m21;
    const cx = (T.e * m22 - m12 * T.f) / D, cy = (m11 * T.f - m21 * T.e) / D;
    return `rotation ${r(ang)}° about (${r(cx)}, ${r(cy)})`;
  }
  return "a reflection (or glide reflection)";
}
const TNAMES: Record<TKind, string> = { translate: "Translate ⟨a, b⟩", rx: "Reflect in x-axis", ry: "Reflect in y-axis", rxc: "Reflect in x = c", ryx: "Reflect in y = x", rot90: "Rotate 90° about O", rot180: "Rotate 180° about O" };

export function ComposeTransform({ params }: SimProps) {
  const kinds = Object.keys(TNAMES) as TKind[];
  const init = { t1: str(params, "first", "ry", kinds), t2: str(params, "second", "rxc", kinds), a: num(params, "a", 3, -5, 5), b: num(params, "b", -2, -5, 5), c: num(params, "c", 3, -4, 4) };
  const [t1, setT1] = useState<TKind>(init.t1);
  const [t2, setT2] = useState<TKind>(init.t2);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [c, setC] = useState(init.c);
  const pr = { a, b, c };
  const F = makeT(t1, pr), G = makeT(t2, pr);
  const both = compose(F, G), swapped = compose(G, F);
  const pre: Pt[] = [{ x: 1, y: 1 }, { x: 4, y: 1 }, { x: 1, y: 3 }];
  const mid = pre.map((p) => apply(F, p)), img = pre.map((p) => apply(both, p)), alt = pre.map((p) => apply(swapped, p));
  const same = img.every((p, i) => Math.abs(p.x - alt[i].x) < 1e-9 && Math.abs(p.y - alt[i].y) < 1e-9);
  const sx = scale(-10, 10, 0, W), sy = scale(-8.75, 8.75, H, 0);
  const pts = (ps: Pt[]) => ps.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ");
  const guide = (k: TKind) => k === "rxc" ? <line key={`g${k}`} x1={sx(c)} x2={sx(c)} y1={0} y2={H} stroke="var(--chem)" strokeWidth={2} strokeDasharray="6 5" /> : k === "ryx" ? <line key={`g${k}`} x1={sx(-9)} y1={sy(-9)} x2={sx(9)} y2={sy(9)} stroke="var(--chem)" strokeWidth={2} strokeDasharray="6 5" /> : null;
  const usesAB = t1 === "translate" || t2 === "translate", usesC = t1 === "rxc" || t2 === "rxc";
  return (
    <SimShell
      subject="mathematics"
      title="Compositions of transformations"
      onReset={() => { setT1(init.t1); setT2(init.t2); setA(init.a); setB(init.b); setC(init.c); }}
      visual={
        <Plane xMin={-10} xMax={10} yMin={-8.75} yMax={8.75} step={1} label={`Triangle ABC: ${TNAMES[t1]} then ${TNAMES[t2]}. The result equals a ${describe(both)}. ${same ? "Order does not matter here." : "Reversing the order gives a different image."}`}>
          {guide(t1)}{t2 !== t1 && guide(t2)}
          <polygon points={pts(alt)} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="3 4" />
          <polygon points={pts(pre)} fill="var(--math)" fillOpacity={0.2} stroke="var(--math)" strokeWidth={2.5} />
          <polygon points={pts(mid)} fill="var(--chem)" fillOpacity={0.1} stroke="var(--chem)" strokeWidth={2} strokeDasharray="6 4" />
          <polygon points={pts(img)} fill="var(--physics)" fillOpacity={0.25} stroke="var(--physics)" strokeWidth={2.5} />
          {["A", "B", "C"].map((n, i) => <g key={n}><text x={sx(pre[i].x) + 5} y={sy(pre[i].y) - 5} fontSize="12" fontWeight="700" fill="var(--math)">{n}</text><text x={sx(mid[i].x) + 5} y={sy(mid[i].y) - 5} fontSize="12" fontWeight="700" fill="var(--chem)">{n}′</text><text x={sx(img[i].x) + 5} y={sy(img[i].y) - 5} fontSize="12" fontWeight="700" fill="var(--physics)">{n}″</text></g>)}
        </Plane>
      }
      controls={
        <>
          <Select label="First transformation" value={t1} onChange={setT1} options={kinds.map((k) => ({ value: k, label: TNAMES[k] }))} />
          <Select label="Then second" value={t2} onChange={setT2} options={kinds.map((k) => ({ value: k, label: TNAMES[k] }))} />
          {usesAB && <div className="grid grid-cols-2 gap-3"><Slider label="a" value={a} min={-5} max={5} step={1} onChange={setA} /><Slider label="b" value={b} min={-5} max={5} step={1} onChange={setB} /></div>}
          {usesC && <Slider label="Line x = c" value={c} min={-4} max={4} step={1} onChange={setC} />}
          <p className="text-sm text-muted">Purple: ABC. Orange dashed: after the first step (A′B′C′). Teal: final image A″B″C″. Gray dotted: the image if you swap the order.</p>
        </>
      }
      readouts={[
        { label: "Single equivalent motion", value: describe(both), emphasis: true },
        { label: "Does order matter?", value: same ? "No: same image" : "Yes: different image", emphasis: true },
        { label: "A″", value: `(${fmt(img[0].x)}, ${fmt(img[0].y)})` },
        { label: "Swapped order gives A″ at", value: `(${fmt(alt[0].x)}, ${fmt(alt[0].y)})` },
      ]}
      assumptions={[
        "A composition applies the first transformation and then the second to the result. Each step is a rigid motion, so the final image is congruent to ABC.",
        "Reflecting in two parallel lines is a translation by twice the distance between them; reflecting in two intersecting lines is a rotation by twice the angle between them.",
        "Two figures are congruent exactly when some sequence of rigid motions maps one onto the other.",
      ]}
    />
  );
}

