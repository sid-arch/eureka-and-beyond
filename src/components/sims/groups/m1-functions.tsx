// Group m1, functions: vertical line test, function notation and composition,
// operations on functions, piecewise and step functions, parent-function
// transformations, tangent and reciprocal trig graphs, rational functions.

import { useRef, useState, type PointerEvent } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Choice, EqBox, fnPath, GraphFrame, Note, polyLatex, str, svgPoint } from "./m1-common";

// ---------------------------------------------------------------------------
// Relations and the vertical line test
// ---------------------------------------------------------------------------

type Rel = { label: string; ys: (x: number) => number[] | "all"; pts?: [number, number][]; param?: (t: number) => [number, number]; tRange?: [number, number]; f?: (x: number) => number };
const RELS: Record<string, Rel> = {
  parabola: { label: "y = x²/2 − 2", ys: (x) => [x * x / 2 - 2], f: (x) => x * x / 2 - 2 },
  cubic: { label: "y = x³/8 − x", ys: (x) => [x ** 3 / 8 - x], f: (x) => x ** 3 / 8 - x },
  abs: { label: "y = |x| − 1", ys: (x) => [Math.abs(x) - 1], f: (x) => Math.abs(x) - 1 },
  sideways: { label: "x = y²/2 − 2", ys: (x) => (x < -2 ? [] : x === -2 ? [0] : [Math.sqrt(2 * (x + 2)), -Math.sqrt(2 * (x + 2))]), param: (t) => [t * t / 2 - 2, t], tRange: [-6, 6] },
  circle: { label: "x² + y² = 16", ys: (x) => (Math.abs(x) > 4 ? [] : Math.abs(x) === 4 ? [0] : [Math.sqrt(16 - x * x), -Math.sqrt(16 - x * x)]), param: (t) => [4 * Math.cos(t), 4 * Math.sin(t)], tRange: [0, 2 * Math.PI] },
  vline: { label: "x = 2", ys: (x) => (Math.abs(x - 2) < 1e-9 ? "all" : []), param: (t) => [2, t], tRange: [-7, 7] },
  ptsfn: { label: "Points: {(−3,2), (−1,4), (0,4), (2,−1), (4,2)}", ys: () => [], pts: [[-3, 2], [-1, 4], [0, 4], [2, -1], [4, 2]] },
  ptsnot: { label: "Points: {(−3,1), (−1,3), (−1,−2), (2,0), (4,3)}", ys: () => [], pts: [[-3, 1], [-1, 3], [-1, -2], [2, 0], [4, 3]] },
};
export function relationHits(r: Rel, x: number): number[] | "all" {
  if (r.pts) return r.pts.filter((p) => Math.abs(p[0] - x) < 1e-9).map((p) => p[1]);
  return r.ys(x);
}
export function isFunction(r: Rel) {
  if (r.pts) return new Set(r.pts.map((p) => p[0])).size === r.pts.length;
  for (let x = -7; x <= 7; x += 0.05) { const h = r.ys(Number(x.toFixed(4))); if (h === "all" || h.length > 1) return false; }
  return r.ys(2) !== "all";
}

export function VerticalLineTest({ params }: SimProps) {
  const initR = str(params, "relation", "circle", Object.keys(RELS));
  const [rk, setRk] = useState(initR);
  const [lx, setLx] = useState(num(params, "x", 1, -6, 6));
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const R = RELS[rk];
  const hits = relationHits(R, lx);
  const fn = isFunction(R);
  const bad: [number, number][] = [];
  if (!R.pts) { let start: number | null = null; for (let x = -7; x <= 7.001; x += 0.05) { const h = R.ys(Number(x.toFixed(4))); const b = h === "all" || h.length > 1; if (b && start === null) start = x; if (!b && start !== null) { bad.push([start, x]); start = null; } } if (start !== null) bad.push([start, 7]); }
  const W = 480, H = 400;
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const p = svgPoint(svgRef.current, e.clientX, e.clientY, W, H);
    const v = -7 + (p.x / W) * 14;
    setLx(Math.max(-6, Math.min(6, Math.round(v * 4) / 4)));
  };
  const outs = R.pts ? [...new Set(R.pts.map((p) => p[1]))].sort((a, b) => a - b) : [];
  const ins = R.pts ? [...new Set(R.pts.map((p) => p[0]))].sort((a, b) => a - b) : [];
  return (
    <SimShell
      subject="mathematics"
      title="Vertical line test"
      onReset={() => { setRk(initR); setLx(num(params, "x", 1, -6, 6)); }}
      visual={
        <div>
          <GraphFrame xMin={-7} xMax={7} yMin={-7} yMax={7} W={W} H={H} svgRef={svgRef} onPointerMove={onMove} onPointerUp={() => (drag.current = false)} label={`${R.label}. The vertical line x = ${lx} meets it ${hits === "all" ? "at infinitely many points" : `${hits.length} time(s)`}. ${fn ? "It is a function." : "It is not a function."}`}>
            {(sx, sy) => (
              <>
                {bad.map(([a, b], i) => <rect key={i} x={sx(a)} y={sy(0) - 5} width={sx(b) - sx(a)} height={10} fill="var(--danger)" fillOpacity={0.35} />)}
                {R.f && <path d={fnPath(R.f, -7, 7, sx, sy, -7, 7)} fill="none" stroke="var(--math)" strokeWidth={3.5} />}
                {R.param && <path d={Array.from({ length: 201 }, (_, i) => { const t = R.tRange![0] + ((R.tRange![1] - R.tRange![0]) * i) / 200; const [x, y] = R.param!(t); return `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`; }).join("")} fill="none" stroke="var(--math)" strokeWidth={3.5} />}
                {R.pts?.map(([x, y], i) => <circle key={i} cx={sx(x)} cy={sy(y)} r={7} fill="var(--math)" />)}
                <g className="cursor-ew-resize" onPointerDown={(e) => { drag.current = true; svgRef.current?.setPointerCapture(e.pointerId); }}>
                  <line x1={sx(lx)} x2={sx(lx)} y1={0} y2={H} stroke="transparent" strokeWidth={24} />
                  <line x1={sx(lx)} x2={sx(lx)} y1={0} y2={H} stroke={hits === "all" || hits.length > 1 ? "var(--danger)" : "var(--chem)"} strokeWidth={3} />
                </g>
                {hits !== "all" && hits.map((y, i) => <circle key={i} cx={sx(lx)} cy={sy(y)} r={8} fill="none" stroke="var(--ink)" strokeWidth={3} />)}
              </>
            )}
          </GraphFrame>
          {R.pts && (
            <svg viewBox="0 0 480 170" role="img" aria-label={`Mapping diagram: ${R.pts.map(([x, y]) => `${x} to ${y}`).join(", ")}`} className="block h-auto w-full border-t border-line">
              <ellipse cx={120} cy={85} rx={60} ry={78} fill="var(--math)" fillOpacity={0.08} stroke="var(--math)" />
              <ellipse cx={360} cy={85} rx={60} ry={78} fill="var(--chem)" fillOpacity={0.08} stroke="var(--chem)" />
              <text x={120} y={16} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--math)">inputs x</text>
              <text x={360} y={16} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--chem)">outputs y</text>
              {R.pts.map(([x, y], i) => { const iy = 30 + ins.indexOf(x) * (120 / Math.max(1, ins.length - 1)); const oy = 30 + outs.indexOf(y) * (120 / Math.max(1, outs.length - 1)); const multi = R.pts!.filter((p) => p[0] === x).length > 1; return <line key={i} x1={140} y1={iy} x2={340} y2={oy} stroke={multi ? "var(--danger)" : "var(--muted)"} strokeWidth={2} />; })}
              {ins.map((x, i) => <text key={x} x={120} y={35 + i * (120 / Math.max(1, ins.length - 1))} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{x}</text>)}
              {outs.map((y, i) => <text key={y} x={360} y={35 + i * (120 / Math.max(1, outs.length - 1))} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{y}</text>)}
            </svg>
          )}
        </div>
      }
      controls={
        <>
          <Choice label="Relation" value={rk} onChange={(k) => { setRk(k); if (RELS[k].pts) setLx(Math.round(lx)); }} options={Object.entries(RELS).map(([k, r]) => ({ value: k, label: r.label }))} />
          <Slider label="Vertical line x =" value={lx} min={-6} max={6} step={R.pts ? 1 : 0.25} onChange={setLx} />
          <Note>Drag the line across the graph or use the slider. Red stretches on the x-axis are inputs with more than one output.</Note>
        </>
      }
      readouts={[
        { label: "Function?", value: fn ? "Yes" : "No", emphasis: true },
        { label: "Crossings at this x", value: hits === "all" ? "Infinitely many" : hits.length },
        { label: "Outputs here", value: hits === "all" ? "every y" : hits.length ? hits.map((y) => fmt(y, 2)).join(", ") : "none" },
        { label: "Why", value: fn ? "Each input has one output" : "Some input has two or more outputs" },
      ]}
      assumptions={[
        "A relation is a function when every input x has exactly one output y.",
        "A vertical line is a single x-value, so if it meets the graph more than once, that input has several outputs.",
        "Two inputs sharing an output (many-to-one) is fine; one input with two outputs (one-to-many) is not.",
        "Crossing counts are exact for these relations; the red stretches are found by sampling x every 0.05.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Function notation and composition
// ---------------------------------------------------------------------------

type Fn = { tex: string; f: (x: number) => number };
const SINGLE: Record<string, Fn & { label: string }> = {
  linear: { label: "f(x) = 2x + 3", tex: "2x + 3", f: (x) => 2 * x + 3 },
  quad: { label: "f(x) = x² − 1", tex: "x^2 - 1", f: (x) => x * x - 1 },
  sqrt: { label: "f(x) = √(x + 4)", tex: "\\sqrt{x + 4}", f: (x) => (x >= -4 ? Math.sqrt(x + 4) : NaN) },
  exp: { label: "f(x) = 2ˣ", tex: "2^x", f: (x) => 2 ** x },
};
const PAIRS: Record<string, { label: string; f: Fn; g: Fn; fg: string; gf: string; dfg: string; dgf: string }> = {
  A: { label: "f = x², g = x + 2", f: { tex: "x^2", f: (x) => x * x }, g: { tex: "x + 2", f: (x) => x + 2 }, fg: "(x + 2)^2", gf: "x^2 + 2", dfg: "all reals", dgf: "all reals" },
  B: { label: "f = √x, g = x − 3", f: { tex: "\\sqrt{x}", f: (x) => (x >= 0 ? Math.sqrt(x) : NaN) }, g: { tex: "x - 3", f: (x) => x - 3 }, fg: "\\sqrt{x - 3}", gf: "\\sqrt{x} - 3", dfg: "x ≥ 3", dgf: "x ≥ 0" },
  C: { label: "f = 2x + 1, g = (x − 1)/2", f: { tex: "2x + 1", f: (x) => 2 * x + 1 }, g: { tex: "\\tfrac{x - 1}{2}", f: (x) => (x - 1) / 2 }, fg: "x", gf: "x", dfg: "all reals", dgf: "all reals" },
  D: { label: "f = 1/x, g = x − 1", f: { tex: "\\tfrac{1}{x}", f: (x) => (x === 0 ? NaN : 1 / x) }, g: { tex: "x - 1", f: (x) => x - 1 }, fg: "\\tfrac{1}{x - 1}", gf: "\\tfrac{1}{x} - 1", dfg: "x ≠ 1", dgf: "x ≠ 0" },
};
/** Real solutions of f(x) = k on [lo, hi] by sign changes and bisection. */
export function solveNumeric(f: (x: number) => number, k: number, lo = -6, hi = 6, n = 1200) {
  const out: number[] = [];
  let px = lo, pv = f(lo) - k;
  for (let i = 1; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n, v = f(x) - k;
    if (Number.isFinite(pv) && Number.isFinite(v)) {
      if (pv === 0) out.push(px);
      else if (pv * v < 0) { let a = px, b = x; for (let j = 0; j < 50; j++) { const m = (a + b) / 2; const fm = f(m) - k; if ((f(a) - k) * fm <= 0) b = m; else a = m; } out.push((a + b) / 2); }
    }
    px = x; pv = v;
  }
  return out.filter((x, i) => i === 0 || Math.abs(x - out[i - 1]) > 1e-6);
}

export function FunctionMachine({ params }: SimProps) {
  const initMode = str<"notation" | "compose">(params, "mode", "notation", ["notation", "compose"]);
  const initF = str(params, "f", "quad", Object.keys(SINGLE));
  const initP = str(params, "pair", "A", Object.keys(PAIRS));
  const [mode, setMode] = useState(initMode);
  const [fk, setFk] = useState(initF);
  const [pk, setPk] = useState(initP);
  const [x, setX] = useState(num(params, "x", 1, -5, 5));
  const [kv, setKv] = useState(num(params, "k", 3, -5, 8));
  const [order, setOrder] = useState<"fg" | "gf">("fg");
  const S = SINGLE[fk];
  const Pp = PAIRS[pk];
  const inner = order === "fg" ? Pp.g : Pp.f, outer = order === "fg" ? Pp.f : Pp.g;
  const u = inner.f(x), out = outer.f(u);
  const sols = solveNumeric(S.f, kv, -6, 6);
  const fx = S.f(x);
  return (
    <SimShell
      subject="mathematics"
      title={mode === "notation" ? "Function notation" : "Composition of functions"}
      onReset={() => { setMode(initMode); setFk(initF); setPk(initP); setX(num(params, "x", 1, -5, 5)); setKv(num(params, "k", 3, -5, 8)); setOrder("fg"); }}
      visual={
        <GraphFrame xMin={-6} xMax={6} yMin={-5} yMax={9} H={400} label={mode === "notation" ? `Graph of ${S.label}. f(${x}) = ${fmt(fx)}. f(x) = ${kv} at x = ${sols.map((s) => fmt(s)).join(", ") || "no x"}.` : `Composition: x = ${x}, inner value ${fmt(u)}, outer value ${fmt(out)}.`}>
          {(sx, sy) => mode === "notation" ? (
            <>
              <path d={fnPath(S.f, -6, 6, sx, sy, -5, 9)} fill="none" stroke="var(--math)" strokeWidth={3.5} />
              <line x1={0} x2={480} y1={sy(kv)} y2={sy(kv)} stroke="var(--chem)" strokeWidth={2} strokeDasharray="7 5" />
              {sols.map((s) => <g key={s}><circle cx={sx(s)} cy={sy(kv)} r={6} fill="var(--chem)" /><line x1={sx(s)} x2={sx(s)} y1={sy(kv)} y2={sy(0)} stroke="var(--chem)" strokeDasharray="3 3" /></g>)}
              {Number.isFinite(fx) && <>
                <line x1={sx(x)} x2={sx(x)} y1={sy(0)} y2={sy(fx)} stroke="var(--physics)" strokeWidth={2.5} />
                <line x1={sx(x)} x2={sx(0)} y1={sy(fx)} y2={sy(fx)} stroke="var(--physics)" strokeWidth={2.5} />
                <circle cx={sx(x)} cy={sy(fx)} r={7} fill="var(--physics)" />
                <text x={sx(x) + 10} y={sy(fx) - 10} fontSize="14" fontWeight="700" fill="var(--physics)">f({fmt(x)}) = {fmt(fx)}</text>
              </>}
            </>
          ) : (
            <>
              <line x1={sx(-6)} y1={sy(-6)} x2={sx(9)} y2={sy(9)} stroke="var(--muted)" strokeDasharray="4 4" />
              <path d={fnPath(Pp.g.f, -6, 6, sx, sy, -5, 9)} fill="none" stroke="var(--chem)" strokeWidth={3} />
              <path d={fnPath(Pp.f.f, -6, 6, sx, sy, -5, 9)} fill="none" stroke="var(--math)" strokeWidth={3} />
              {Number.isFinite(u) && <>
                <path d={`M${sx(x)},${sy(0)} V${sy(u)} H${sx(u)}`} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
                <circle cx={sx(x)} cy={sy(u)} r={6} fill={order === "fg" ? "var(--chem)" : "var(--math)"} />
                {Number.isFinite(out) && <><path d={`M${sx(u)},${sy(u)} V${sy(out)}`} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeDasharray="6 4" /><circle cx={sx(u)} cy={sy(out)} r={7} fill={order === "fg" ? "var(--math)" : "var(--chem)"} /></>}
              </>}
              <circle cx={sx(x)} cy={sy(0)} r={5} fill="var(--ink)" />
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "notation", label: "f(x)" }, { value: "compose", label: "f(g(x))" }]} />
          {mode === "notation" ? (
            <>
              <Choice label="Function" value={fk} onChange={setFk} options={Object.entries(SINGLE).map(([k, v]) => ({ value: k, label: v.label }))} />
              <Slider label="Input x" value={x} min={-5} max={5} step={0.5} onChange={setX} />
              <Slider label="Solve f(x) = k, with k =" value={kv} min={-5} max={8} step={0.5} onChange={setKv} />
              <EqBox><Tex latex={`f(${fmt(x)}) = ${S.tex.replace(/x/g, `(${fmt(x)})`)} = ${Number.isFinite(fx) ? fmt(fx) : "\\text{undefined}"}`} /></EqBox>
              <Note>f(3) is the output when the input is 3, not f times 3. Solving f(x) = k asks for inputs, read where the dashed line meets the graph.</Note>
            </>
          ) : (
            <>
              <Choice label="Functions" value={pk} onChange={setPk} options={Object.entries(PAIRS).map(([k, v]) => ({ value: k, label: v.label }))} />
              <Segmented label="Order" value={order} onChange={setOrder} options={[{ value: "fg", label: "f(g(x))" }, { value: "gf", label: "g(f(x))" }]} />
              <Slider label="Input x" value={x} min={-5} max={5} step={0.5} onChange={setX} />
              <EqBox><Tex latex={`f(x) = ${Pp.f.tex},\\; g(x) = ${Pp.g.tex}`} /></EqBox>
              <EqBox tone="chem"><Tex latex={order === "fg" ? `(f \\circ g)(x) = ${Pp.fg}` : `(g \\circ f)(x) = ${Pp.gf}`} /></EqBox>
              <Note>Up from x to the inner graph, across to the line y = x (output becomes input), then up or down to the outer graph.</Note>
            </>
          )}
        </>
      }
      readouts={mode === "notation" ? [
        { label: `f(${fmt(x)})`, value: Number.isFinite(fx) ? fmt(fx, 3) : "undefined", emphasis: true },
        { label: `f(x) = ${fmt(kv)} when x =`, value: sols.length ? sols.map((s) => fmt(s, 3)).join(", ") : "none in view" },
        { label: "Point", value: Number.isFinite(fx) ? `(${fmt(x)}, ${fmt(fx)})` : "—" },
        { label: "Input / output", value: "x in, f(x) out" },
      ] : [
        { label: order === "fg" ? `f(g(${fmt(x)}))` : `g(f(${fmt(x)}))`, value: Number.isFinite(out) ? fmt(out, 3) : "undefined", emphasis: true },
        { label: order === "fg" ? `g(${fmt(x)})` : `f(${fmt(x)})`, value: Number.isFinite(u) ? fmt(u, 3) : "undefined" },
        { label: "Other order", value: Number.isFinite((order === "fg" ? Pp.g : Pp.f).f((order === "fg" ? Pp.f : Pp.g).f(x))) ? fmt((order === "fg" ? Pp.g : Pp.f).f((order === "fg" ? Pp.f : Pp.g).f(x)), 3) : "undefined" },
        { label: "Domain", value: order === "fg" ? Pp.dfg : Pp.dgf },
      ]}
      assumptions={[
        "In f(g(x)), g acts first and its output becomes f's input. Usually f(g(x)) ≠ g(f(x)).",
        "The domain of f ∘ g contains the x that g accepts and whose outputs g(x) f accepts.",
        "Reflecting across y = x turns an output on the y-axis into an input on the x-axis.",
        "Solutions of f(x) = k are found numerically from the graph window −6 ≤ x ≤ 6.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Operations on functions
// ---------------------------------------------------------------------------

type FOp = "add" | "sub" | "mul" | "div";
const OPS_PRESETS: Record<string, { label: string; f: Fn; g: Fn; res: Record<FOp, string>; dom: Record<FOp, string>; bad: Record<FOp, number[]> }> = {
  linlin: { label: "f = 2x − 1, g = x + 3", f: { tex: "2x - 1", f: (x) => 2 * x - 1 }, g: { tex: "x + 3", f: (x) => x + 3 }, res: { add: "3x + 2", sub: "x - 4", mul: "2x^2 + 5x - 3", div: "\\frac{2x - 1}{x + 3}" }, dom: { add: "all reals", sub: "all reals", mul: "all reals", div: "x ≠ −3" }, bad: { add: [], sub: [], mul: [], div: [-3] } },
  linquad: { label: "f = x + 1, g = x² − 4", f: { tex: "x + 1", f: (x) => x + 1 }, g: { tex: "x^2 - 4", f: (x) => x * x - 4 }, res: { add: "x^2 + x - 3", sub: "-x^2 + x + 5", mul: "x^3 + x^2 - 4x - 4", div: "\\frac{x + 1}{x^2 - 4}" }, dom: { add: "all reals", sub: "all reals", mul: "all reals", div: "x ≠ ±2" }, bad: { add: [], sub: [], mul: [], div: [-2, 2] } },
  sqrtlin: { label: "f = √x, g = x − 2", f: { tex: "\\sqrt{x}", f: (x) => (x >= 0 ? Math.sqrt(x) : NaN) }, g: { tex: "x - 2", f: (x) => x - 2 }, res: { add: "\\sqrt{x} + x - 2", sub: "\\sqrt{x} - x + 2", mul: "(x - 2)\\sqrt{x}", div: "\\frac{\\sqrt{x}}{x - 2}" }, dom: { add: "x ≥ 0", sub: "x ≥ 0", mul: "x ≥ 0", div: "x ≥ 0, x ≠ 2" }, bad: { add: [], sub: [], mul: [], div: [2] } },
  rational: { label: "f = 1/(x − 1), g = 2/(x + 1)", f: { tex: "\\frac{1}{x - 1}", f: (x) => 1 / (x - 1) }, g: { tex: "\\frac{2}{x + 1}", f: (x) => 2 / (x + 1) }, res: { add: "\\frac{3x - 1}{(x - 1)(x + 1)}", sub: "\\frac{3 - x}{(x - 1)(x + 1)}", mul: "\\frac{2}{(x - 1)(x + 1)}", div: "\\frac{x + 1}{2(x - 1)}" }, dom: { add: "x ≠ ±1", sub: "x ≠ ±1", mul: "x ≠ ±1", div: "x ≠ ±1" }, bad: { add: [-1, 1], sub: [-1, 1], mul: [-1, 1], div: [-1, 1] } },
};
export const combineFns = (op: FOp, a: number, b: number) => (op === "add" ? a + b : op === "sub" ? a - b : op === "mul" ? a * b : b === 0 ? NaN : a / b);

export function FunctionOps({ params }: SimProps) {
  const initP = str(params, "pair", "linlin", Object.keys(OPS_PRESETS));
  const initOp = str<FOp>(params, "op", "add", ["add", "sub", "mul", "div"]);
  const [pk, setPk] = useState(initP);
  const [op, setOp] = useState(initOp);
  const [x, setX] = useState(num(params, "x", 2, -5, 5));
  const P = OPS_PRESETS[pk];
  const h = (t: number) => (P.bad[op].some((b) => Math.abs(t - b) < 1e-9) ? NaN : combineFns(op, P.f.f(t), P.g.f(t)));
  const fx = P.f.f(x), gx = P.g.f(x), hx = h(x);
  const sym = { add: "+", sub: "-", mul: "\\cdot", div: "/" }[op];
  return (
    <SimShell
      subject="mathematics"
      title="Operations on functions"
      onReset={() => { setPk(initP); setOp(initOp); setX(num(params, "x", 2, -5, 5)); }}
      visual={
        <GraphFrame xMin={-6} xMax={6} yMin={-8} yMax={8} H={400} label={`f (blue), g (orange) and the combined function (green). At x = ${x}: f = ${fmt(fx)}, g = ${fmt(gx)}, result ${Number.isFinite(hx) ? fmt(hx) : "undefined"}.`}>
          {(sx, sy) => (
            <>
              {P.bad[op].map((b) => <line key={b} x1={sx(b)} x2={sx(b)} y1={0} y2={400} stroke="var(--danger)" strokeDasharray="6 5" />)}
              <path d={fnPath(P.f.f, -6, 6, sx, sy, -8, 8, 600)} fill="none" stroke="var(--math)" strokeWidth={2} opacity={0.7} />
              <path d={fnPath(P.g.f, -6, 6, sx, sy, -8, 8, 600)} fill="none" stroke="var(--chem)" strokeWidth={2} opacity={0.7} />
              <path d={fnPath(h, -6, 6, sx, sy, -8, 8, 800)} fill="none" stroke="var(--success)" strokeWidth={4} />
              {Number.isFinite(fx) && <rect x={sx(x) - 9} y={Math.min(sy(0), sy(fx))} width={7} height={Math.abs(sy(fx) - sy(0))} fill="var(--math)" opacity={0.75} />}
              {Number.isFinite(gx) && (op === "add" && Number.isFinite(fx)
                ? <rect x={sx(x) - 9} y={Math.min(sy(fx), sy(fx + gx))} width={7} height={Math.abs(sy(fx + gx) - sy(fx))} fill="var(--chem)" opacity={0.75} />
                : <rect x={sx(x) + 2} y={Math.min(sy(0), sy(gx))} width={7} height={Math.abs(sy(gx) - sy(0))} fill="var(--chem)" opacity={0.75} />)}
              {Number.isFinite(hx) && <circle cx={sx(x)} cy={sy(hx)} r={7} fill="var(--success)" stroke="var(--surface)" strokeWidth={2} />}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Choice label="Functions" value={pk} onChange={setPk} options={Object.entries(OPS_PRESETS).map(([k, v]) => ({ value: k, label: v.label }))} />
          <Segmented label="Operation" value={op} onChange={setOp} options={[{ value: "add", label: "f + g" }, { value: "sub", label: "f − g" }, { value: "mul", label: "f · g" }, { value: "div", label: "f / g" }]} />
          <Slider label="x" value={x} min={-5} max={5} step={0.25} onChange={setX} />
          <EqBox><Tex fit latex={`(f ${sym === "/" ? "/" : sym} g)(x) = ${P.res[op]}`} /></EqBox>
          <Note>Bars show f(x) and g(x) at the chosen x{op === "add" ? "; for a sum the orange bar stacks on the blue one" : ""}. Red dashed lines are excluded inputs.</Note>
        </>
      }
      readouts={[
        { label: "Result at x", value: Number.isFinite(hx) ? fmt(hx, 3) : "undefined", emphasis: true },
        { label: "f(x)", value: Number.isFinite(fx) ? fmt(fx, 3) : "undefined" },
        { label: "g(x)", value: Number.isFinite(gx) ? fmt(gx, 3) : "undefined" },
        { label: "Domain", value: P.dom[op] },
      ]}
      assumptions={[
        "(f + g)(x) = f(x) + g(x), and likewise for −, × and ÷: combine the outputs at the same input.",
        "The domain of a combination is where both f and g are defined; for f/g also remove every x with g(x) = 0.",
        "For rational functions, combining over a common denominator gives the same graph, with the same excluded values.",
        "Simplified forms are shown; excluded values from the original functions still apply.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Piecewise and step functions
// ---------------------------------------------------------------------------

type Piece = { x0: number; x1: number; f: (x: number) => number; c0: boolean; c1: boolean; tex: string; cond: string };
export function evalPiecewise(pieces: Piece[], x: number) {
  for (const p of pieces) {
    const inLeft = p.c0 ? x >= p.x0 : x > p.x0;
    const inRight = p.c1 ? x <= p.x1 : x < p.x1;
    if (inLeft && inRight) return { y: p.f(x), piece: p };
  }
  return null;
}

export function PiecewiseGraph({ params }: SimProps) {
  const initMode = str<"custom" | "abs" | "parking" | "floor">(params, "mode", "custom", ["custom", "abs", "parking", "floor"]);
  const init = { c: num(params, "c", 1, -4, 4), m1: num(params, "m1", -1, -3, 3), b1: num(params, "b1", 2, -5, 5), m2: num(params, "m2", 1, -3, 3), b2: num(params, "b2", -2, -5, 5) };
  const [mode, setMode] = useState(initMode);
  const [c, setC] = useState(init.c);
  const [m1, setM1] = useState(init.m1);
  const [b1, setB1] = useState(init.b1);
  const [m2, setM2] = useState(init.m2);
  const [b2, setB2] = useState(init.b2);
  const [leftClosed, setLeftClosed] = useState(false);
  const [x, setX] = useState(num(params, "x", 0, -6, 8));
  let pieces: Piece[];
  let win = [-6, 6, -6, 6];
  const L = (m: number, b: number) => `${m === 0 ? "" : m === 1 ? "x" : m === -1 ? "-x" : `${m}x`}${b === 0 ? (m === 0 ? "0" : "") : `${m === 0 ? "" : b > 0 ? " + " : " - "}${m === 0 ? b : Math.abs(b)}`}`;
  if (mode === "custom") {
    pieces = [
      { x0: -99, x1: c, f: (t) => m1 * t + b1, c0: true, c1: leftClosed, tex: L(m1, b1), cond: `x ${leftClosed ? "\\le" : "<"} ${c}` },
      { x0: c, x1: 99, f: (t) => m2 * t + b2, c0: !leftClosed, c1: true, tex: L(m2, b2), cond: `x ${leftClosed ? ">" : "\\ge"} ${c}` },
    ];
  } else if (mode === "abs") {
    pieces = [{ x0: -99, x1: 0, f: (t) => -t, c0: true, c1: false, tex: "-x", cond: "x < 0" }, { x0: 0, x1: 99, f: (t) => t, c0: true, c1: true, tex: "x", cond: "x \\ge 0" }];
  } else if (mode === "parking") {
    win = [0, 8.5, 0, 20];
    pieces = Array.from({ length: 8 }, (_, i) => ({ x0: i, x1: i + 1, f: () => 3 + 2 * i, c0: false, c1: true, tex: `${3 + 2 * i}`, cond: `${i} < t \\le ${i + 1}` }));
  } else {
    pieces = Array.from({ length: 12 }, (_, i) => ({ x0: i - 6, x1: i - 5, f: () => i - 6, c0: true, c1: false, tex: `${i - 6}`, cond: `${i - 6} \\le x < ${i - 5}` }));
  }
  const [x0, x1, y0, y1] = win;
  const xv = Math.max(x0, Math.min(x1, x));
  const ev = evalPiecewise(pieces, xv);
  const jump = mode === "custom" ? m2 * c + b2 - (m1 * c + b1) : null;
  const shown = mode === "custom" || mode === "abs" ? pieces : pieces.slice(0, 4);
  return (
    <SimShell
      subject="mathematics"
      title="Piecewise and step functions"
      onReset={() => { setMode(initMode); setC(init.c); setM1(init.m1); setB1(init.b1); setM2(init.m2); setB2(init.b2); setLeftClosed(false); setX(num(params, "x", 0, -6, 8)); }}
      visual={
        <GraphFrame xMin={x0} xMax={x1} yMin={y0} yMax={y1} H={380} xLabel={mode === "parking" ? "hours" : undefined} yLabel={mode === "parking" ? "cost ($)" : undefined} label={`Piecewise graph. At x = ${fmt(xv)} the value is ${ev ? fmt(ev.y) : "undefined"}. Filled dots are included endpoints; hollow dots are excluded.`}>
          {(sx, sy) => (
            <>
              {pieces.map((p, i) => {
                const a = Math.max(p.x0, x0 - 1), b = Math.min(p.x1, x1 + 1);
                const active = ev?.piece === p;
                return (
                  <g key={i}>
                    <line x1={sx(a)} y1={sy(p.f(a))} x2={sx(b)} y2={sy(p.f(b))} stroke={active ? "var(--math)" : "var(--physics)"} strokeWidth={active ? 4.5 : 3} />
                    {p.x0 > x0 - 1 && p.x0 >= x0 && <circle cx={sx(p.x0)} cy={sy(p.f(p.x0))} r={6} fill={p.c0 ? (active ? "var(--math)" : "var(--physics)") : "var(--surface)"} stroke={active ? "var(--math)" : "var(--physics)"} strokeWidth={2.5} />}
                    {p.x1 < x1 + 1 && p.x1 <= x1 && <circle cx={sx(p.x1)} cy={sy(p.f(p.x1))} r={6} fill={p.c1 ? (active ? "var(--math)" : "var(--physics)") : "var(--surface)"} stroke={active ? "var(--math)" : "var(--physics)"} strokeWidth={2.5} />}
                  </g>
                );
              })}
              <line x1={sx(xv)} x2={sx(xv)} y1={0} y2={380} stroke="var(--chem)" strokeDasharray="5 4" />
              {ev && <circle cx={sx(xv)} cy={sy(ev.y)} r={8} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Choice label="Function" value={mode} onChange={(m) => { setMode(m); setX(m === "parking" ? 2.5 : 0); }} options={[{ value: "custom", label: "Two linear pieces" }, { value: "abs", label: "Absolute value |x|" }, { value: "parking", label: "Parking: $3 + $2 per extra hour" }, { value: "floor", label: "Floor (greatest integer)" }]} />
          <EqBox><Tex fit latex={`${mode === "parking" ? "C(t)" : "f(x)"} = \\begin{cases} ${shown.map((p) => `${p.tex}, & ${p.cond}`).join(" \\\\ ")}${shown.length < pieces.length ? " \\\\ \\;\\vdots" : ""} \\end{cases}`} /></EqBox>
          <Slider label={mode === "parking" ? "Hours parked t" : "Input x"} value={xv} min={mode === "parking" ? 0.25 : x0} max={x1 - (mode === "parking" ? 0.5 : 0)} step={0.25} onChange={setX} />
          {mode === "custom" && (
            <>
              <Slider label="Break point c" value={c} min={-4} max={4} step={1} onChange={setC} />
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Left slope" value={m1} min={-3} max={3} step={0.5} onChange={setM1} />
                <Slider label="Left intercept" value={b1} min={-5} max={5} step={1} onChange={setB1} />
                <Slider label="Right slope" value={m2} min={-3} max={3} step={0.5} onChange={setM2} />
                <Slider label="Right intercept" value={b2} min={-5} max={5} step={1} onChange={setB2} />
              </div>
              <Segmented label="Break point belongs to" value={leftClosed ? "left" : "right"} onChange={(v) => setLeftClosed(v === "left")} options={[{ value: "left", label: "Left piece" }, { value: "right", label: "Right piece" }]} />
            </>
          )}
        </>
      }
      readouts={[
        { label: "Output", value: ev ? fmt(ev.y, 3) : "undefined", emphasis: true },
        { label: "Rule used", value: ev ? <Tex latex={ev.piece.cond} /> : "—" },
        { label: mode === "custom" ? "Jump at c" : "Pieces", value: mode === "custom" ? (jump === 0 ? "None: continuous" : fmt(jump!, 2)) : pieces.length },
        { label: "Endpoints", value: "filled = included" },
      ]}
      assumptions={[
        "To evaluate, find the condition the input satisfies, then use only that piece's rule.",
        "A filled dot means the endpoint belongs to that piece (≤ or ≥); a hollow dot means it does not (< or >). Each input must belong to exactly one piece.",
        "Step functions are constant on each interval: parking charges every started hour, so 2.25 h costs the same as 3 h.",
        "Floor ⌊x⌋ is the greatest integer ≤ x, so ⌊−1.5⌋ = −2.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Parent function transformations (square root, cube root, abs, square)
// ---------------------------------------------------------------------------

const PARENTS = {
  sqrt: { label: "√x", f: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN), pts: [0, 1, 4, 9], tex: "\\sqrt{x - h}" },
  cbrt: { label: "∛x", f: (x: number) => Math.cbrt(x), pts: [-8, -1, 0, 1, 8], tex: "\\sqrt[3]{x - h}" },
  abs: { label: "|x|", f: (x: number) => Math.abs(x), pts: [-2, -1, 0, 1, 2], tex: "|x - h|" },
  square: { label: "x²", f: (x: number) => x * x, pts: [-2, -1, 0, 1, 2], tex: "(x - h)^2" },
} as const;
type PK = keyof typeof PARENTS;
export function transformPoint(px: number, py: number, a: number, h: number, k: number) {
  return [px + h, a * py + k] as const;
}

export function ParentTransform({ params }: SimProps) {
  const initP = str<PK>(params, "parent", "sqrt", ["sqrt", "cbrt", "abs", "square"]);
  const init = { a: num(params, "a", 1, -3, 3) || 1, h: num(params, "h", 2, -6, 6), k: num(params, "k", -1, -6, 6) };
  const [pk, setPk] = useState<PK>(initP);
  const [a, setA] = useState(init.a);
  const [h, setH] = useState(init.h);
  const [k, setK] = useState(init.k);
  const P = PARENTS[pk];
  const g = (x: number) => a * P.f(x - h) + k;
  const tex = `y = ${a === 1 ? "" : a === -1 ? "-" : fmt(a)}${P.tex.replace("x - h", h === 0 ? "x" : h > 0 ? `x - ${fmt(h)}` : `x + ${fmt(-h)}`)}${k === 0 ? "" : k > 0 ? ` + ${fmt(k)}` : ` - ${fmt(-k)}`}`;
  const dom = pk === "sqrt" ? `x ≥ ${fmt(h)}` : "all reals";
  const rng = pk === "cbrt" ? "all reals" : a > 0 ? `y ≥ ${fmt(k)}` : `y ≤ ${fmt(k)}`;
  return (
    <SimShell
      subject="mathematics"
      title="Transforming parent functions"
      onReset={() => { setPk(initP); setA(init.a); setH(init.h); setK(init.k); }}
      visual={
        <GraphFrame xMin={-10} xMax={10} yMin={-8} yMax={8} H={384} label={`Parent ${P.label} (faint) and ${tex}. Domain ${dom}, range ${rng}.`}>
          {(sx, sy) => (
            <>
              <path d={fnPath(P.f, -10, 10, sx, sy, -8, 8, 600)} fill="none" stroke="var(--muted)" strokeWidth={2} strokeDasharray="6 5" />
              <path d={fnPath(g, -10, 10, sx, sy, -8, 8, 800)} fill="none" stroke="var(--math)" strokeWidth={3.5} />
              {P.pts.map((px) => {
                const [tx, ty] = transformPoint(px, P.f(px), a, h, k);
                return <g key={px}><circle cx={sx(px)} cy={sy(P.f(px))} r={4} fill="var(--muted)" /><line x1={sx(px)} y1={sy(P.f(px))} x2={sx(tx)} y2={sy(ty)} stroke="var(--chem)" strokeOpacity={0.5} /><circle cx={sx(tx)} cy={sy(ty)} r={6} fill="var(--chem)" /></g>;
              })}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Segmented label="Parent" value={pk} onChange={setPk} options={(Object.keys(PARENTS) as PK[]).map((k2) => ({ value: k2, label: PARENTS[k2].label }))} />
          <EqBox><Tex latex={tex} /></EqBox>
          <Slider label="a (stretch, flip)" value={a} min={-3} max={3} step={0.5} onChange={(v) => setA(v === 0 ? (a > 0 ? -0.5 : 0.5) : v)} />
          <Slider label="h (shift right)" value={h} min={-6} max={6} step={1} onChange={setH} />
          <Slider label="k (shift up)" value={k} min={-6} max={6} step={1} onChange={setK} />
          <Note>Each key point (x, y) of the parent moves to (x + h, a·y + k).</Note>
        </>
      }
      readouts={[
        { label: "Starting point", value: `(${fmt(h)}, ${fmt(k)})`, emphasis: true },
        { label: "Domain", value: dom },
        { label: "Range", value: rng },
        { label: "Key points", value: P.pts.slice(0, 4).map((px) => { const [tx, ty] = transformPoint(px, P.f(px), a, h, k); return `(${fmt(tx)}, ${fmt(ty)})`; }).join(" ") },
      ]}
      assumptions={[
        "y = a·f(x − h) + k: h shifts right, k shifts up, |a| stretches vertically and a < 0 reflects across the x-axis.",
        "√x needs x − h ≥ 0, so its domain starts at x = h. ∛x accepts every real number, including negatives.",
        "a cannot be 0 (the graph would flatten to y = k).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Tangent and reciprocal trig graphs
// ---------------------------------------------------------------------------

type TF = "tan" | "cot" | "sec" | "csc";
export function trigInfo(fn: TF, B: number, C: number, lo: number, hi: number) {
  const period = fn === "tan" || fn === "cot" ? Math.PI / B : (2 * Math.PI) / B;
  const offset = fn === "tan" || fn === "sec" ? Math.PI / 2 : 0;
  const asym: number[] = [];
  const stepA = Math.PI / B;
  for (let n = -40; n <= 40; n++) { const x = C + (offset + n * Math.PI) / B; if (x >= lo - 1e-9 && x <= hi + 1e-9) asym.push(x); }
  return { period, asym, stepA };
}
const piLabel = (v: number) => {
  const q = Math.round((v / Math.PI) * 2);
  if (q === 0) return "0";
  const s = q < 0 ? "−" : "";
  const n = Math.abs(q);
  return n % 2 === 0 ? `${s}${n / 2 === 1 ? "" : n / 2}π` : `${s}${n === 1 ? "" : n}π/2`;
};

export function TrigReciprocal({ params }: SimProps) {
  const initF = str<TF>(params, "fn", "tan", ["tan", "cot", "sec", "csc"]);
  const init = { A: num(params, "A", 1, -3, 3) || 1, B: num(params, "B", 1, 0.5, 3), C: num(params, "C", 0, -12, 12) };
  const [fn, setFn] = useState<TF>(initF);
  const [A, setA] = useState(init.A);
  const [B, setB] = useState(init.B);
  const [Ck, setCk] = useState(init.C);
  const [x, setX] = useState(num(params, "x", 3, -24, 24));
  const C = (Ck * Math.PI) / 12;
  const base = (t: number) => (fn === "tan" ? Math.tan(t) : fn === "cot" ? 1 / Math.tan(t) : fn === "sec" ? 1 / Math.cos(t) : 1 / Math.sin(t));
  const partner = fn === "sec" ? (t: number) => A * Math.cos(B * (t - C)) : fn === "csc" ? (t: number) => A * Math.sin(B * (t - C)) : null;
  const lo = -2 * Math.PI, hi = 2 * Math.PI;
  const info = trigInfo(fn, B, C, lo, hi);
  const y = (t: number) => {
    const u = B * (t - C);
    if (info.asym.some((a) => Math.abs(t - a) < 1e-6)) return NaN;
    return A * base(u);
  };
  const xv = (x * Math.PI) / 12;
  const yv = y(xv);
  const ticks = Array.from({ length: 9 }, (_, i) => ({ v: (i - 4) * (Math.PI / 2), label: piLabel((i - 4) * (Math.PI / 2)) }));
  return (
    <SimShell
      subject="mathematics"
      title="Tangent and reciprocal trig graphs"
      onReset={() => { setFn(initF); setA(init.A); setB(init.B); setCk(init.C); setX(num(params, "x", 3, -24, 24)); }}
      visual={
        <GraphFrame xMin={lo} xMax={hi} yMin={-6} yMax={6} H={360} xTicks={ticks} label={`y = ${A} ${fn}(${B}(x − ${fmt(C, 2)})). Period ${fmt(info.period, 3)}. ${info.asym.length} vertical asymptotes in view.`}>
          {(sx, sy) => (
            <>
              {info.asym.map((a) => <line key={a} x1={sx(a)} x2={sx(a)} y1={0} y2={360} stroke="var(--danger)" strokeDasharray="6 5" />)}
              {partner && <path d={fnPath(partner, lo, hi, sx, sy, -6, 6)} fill="none" stroke="var(--chem)" strokeWidth={2} opacity={0.7} />}
              <path d={fnPath(y, lo, hi, sx, sy, -6, 6, 1600)} fill="none" stroke="var(--math)" strokeWidth={3.5} />
              <line x1={sx(xv)} x2={sx(xv)} y1={0} y2={360} stroke="var(--physics)" strokeOpacity={0.5} />
              {Number.isFinite(yv) && Math.abs(yv) < 6 && <circle cx={sx(xv)} cy={sy(yv)} r={7} fill="var(--physics)" />}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Segmented label="Function" value={fn} onChange={setFn} options={[{ value: "tan", label: "tan" }, { value: "cot", label: "cot" }, { value: "sec", label: "sec" }, { value: "csc", label: "csc" }]} />
          <EqBox><Tex latex={`y = ${A === 1 ? "" : A === -1 ? "-" : fmt(A)}\\${fn}\\left(${B === 1 ? "" : fmt(B)}\\left(x ${Ck === 0 ? "" : Ck > 0 ? `- ${piLabel(C).replace("π", "\\pi")}` : `+ ${piLabel(-C).replace("π", "\\pi")}`}\\right)\\right)`.replace("\\left(x \\right)", "x")} /></EqBox>
          <Slider label="A (vertical stretch)" value={A} min={-3} max={3} step={0.5} onChange={(v) => setA(v === 0 ? (A > 0 ? -0.5 : 0.5) : v)} />
          <Slider label="B (period factor)" value={B} min={0.5} max={3} step={0.25} onChange={setB} />
          <Slider label="Shift C" value={Ck} min={-12} max={12} step={1} format={(v) => piLabel((v * Math.PI) / 12).replace(/^0$/, "0") + (Math.abs(v) % 6 ? ` (${fmt(v / 12, 3)}π)` : "")} onChange={setCk} />
          <Slider label="Point x" value={x} min={-24} max={24} step={1} format={(v) => `${fmt(v / 12, 3)}π`} onChange={setX} />
          {partner && <Note>Orange: the {fn === "sec" ? "cosine" : "sine"} curve it is the reciprocal of. Asymptotes sit where it is 0; turning points sit where it is ±A.</Note>}
        </>
      }
      readouts={[
        { label: "Period", value: `${fmt(info.period / Math.PI, 3)}π ≈ ${fmt(info.period, 3)}`, emphasis: true },
        { label: "Value at point", value: Number.isFinite(yv) ? fmt(yv, 3) : "undefined (asymptote)" },
        { label: "Asymptote spacing", value: `${fmt(1 / B, 3)}π` },
        { label: "Range", value: fn === "tan" || fn === "cot" ? "all reals" : `y ≤ −${fmt(Math.abs(A))} or y ≥ ${fmt(Math.abs(A))}` },
      ]}
      assumptions={[
        "tan x = sin x / cos x and cot x = cos x / sin x; sec x = 1/cos x and csc x = 1/sin x.",
        "Each is undefined where its denominator is 0, giving vertical asymptotes: tan and sec at π/2 + nπ, cot and csc at nπ (before transforming).",
        "Period: π/B for tan and cot, 2π/B for sec and csc. C shifts the graph right; A stretches it and A < 0 reflects it.",
        "The window is −2π ≤ x ≤ 2π and −6 ≤ y ≤ 6; branches leave the window near asymptotes.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Rational functions: holes, vertical asymptotes, horizontal/slant asymptotes
// ---------------------------------------------------------------------------

export function fromRoots(roots: number[], k = 1) {
  let c = [k];
  for (const r of roots) c = [...c, 0].map((v, i) => v - (i > 0 ? r * c[i - 1] : 0));
  return c;
}
export function polyDivide(n: number[], d: number[]) {
  const out = [...n];
  const q: number[] = [];
  for (let i = 0; i <= n.length - d.length; i++) {
    const f = out[i] / d[0];
    q.push(f);
    for (let j = 0; j < d.length; j++) out[i + j] -= f * d[j];
  }
  return { q, r: out.slice(Math.max(0, n.length - d.length + 1)) };
}
export function analyzeRational(k: number, nz: number[], dz: number[]) {
  const rn = [...nz], rd = [...dz];
  const canceled: number[] = [];
  for (let i = rd.length - 1; i >= 0; i--) { const j = rn.indexOf(rd[i]); if (j >= 0) { canceled.push(rd[i]); rn.splice(j, 1); rd.splice(i, 1); } }
  const simp = (x: number) => k * rn.reduce((p, r) => p * (x - r), 1) / rd.reduce((p, r) => p * (x - r), 1);
  const holes = [...new Set(canceled)].filter((h) => !rd.includes(h)).map((h) => ({ x: h, y: simp(h) }));
  const vas = [...new Set(rd)].sort((a, b) => a - b);
  let asym: { kind: "horizontal" | "slant" | "none"; m: number; b: number } = { kind: "none", m: 0, b: 0 };
  if (rd.length === 0) asym = { kind: "none", m: 0, b: 0 };
  else if (rn.length < rd.length) asym = { kind: "horizontal", m: 0, b: 0 };
  else if (rn.length === rd.length) asym = { kind: "horizontal", m: 0, b: k };
  else if (rn.length === rd.length + 1) { const { q } = polyDivide(fromRoots(rn, k), fromRoots(rd)); asym = { kind: "slant", m: q[0], b: q[1] }; }
  return { rn, rd, simp, holes, vas, asym, excluded: [...new Set(dz)].sort((a, b) => a - b) };
}

export function RationalFunction({ params }: SimProps) {
  const init = { degN: num(params, "degN", 2, 1, 3), degD: num(params, "degD", 2, 1, 2), n1: num(params, "n1", 1, -4, 4), n2: num(params, "n2", -2, -4, 4), n3: num(params, "n3", 3, -4, 4), d1: num(params, "d1", 1, -4, 4), d2: num(params, "d2", 3, -4, 4), k: num(params, "k", 1, -3, 3) || 1 };
  const [degN, setDegN] = useState(init.degN);
  const [degD, setDegD] = useState(init.degD);
  const [nz, setNz] = useState([init.n1, init.n2, init.n3]);
  const [dz, setDz] = useState([init.d1, init.d2]);
  const [k, setK] = useState(init.k);
  const N = nz.slice(0, degN), D = dz.slice(0, degD);
  const R = analyzeRational(k, N, D);
  const fac = (rs: number[]) => rs.map((r) => `(x ${r < 0 ? "+" : "-"} ${Math.abs(r)})`).join("") || "1";
  const orig = `\\frac{${k === 1 ? "" : k === -1 ? "-" : fmt(k)}${fac(N)}}{${fac(D)}}`;
  const simpTex = R.rd.length ? `\\frac{${k === 1 ? "" : k === -1 ? "-" : fmt(k)}${fac(R.rn)}}{${fac(R.rd)}}` : `${k === 1 && R.rn.length ? "" : k === -1 && R.rn.length ? "-" : fmt(k)}${R.rn.length ? fac(R.rn) : ""}`;
  return (
    <SimShell
      subject="mathematics"
      title="Rational functions: holes and asymptotes"
      onReset={() => { setDegN(init.degN); setDegD(init.degD); setNz([init.n1, init.n2, init.n3]); setDz([init.d1, init.d2]); setK(init.k); }}
      visual={
        <GraphFrame xMin={-8} xMax={8} yMin={-8} yMax={8} H={384} label={`Graph of the rational function. Holes at ${R.holes.map((h) => `(${fmt(h.x)}, ${fmt(h.y)})`).join(", ") || "none"}; vertical asymptotes x = ${R.vas.join(", ") || "none"}; ${R.asym.kind} asymptote.`}>
          {(sx, sy) => (
            <>
              {R.vas.map((v) => <line key={v} x1={sx(v)} x2={sx(v)} y1={0} y2={384} stroke="var(--danger)" strokeDasharray="6 5" strokeWidth={2} />)}
              {R.asym.kind !== "none" && <line x1={sx(-8)} y1={sy(R.asym.m * -8 + R.asym.b)} x2={sx(8)} y2={sy(R.asym.m * 8 + R.asym.b)} stroke="var(--physics)" strokeDasharray="8 5" strokeWidth={2} />}
              <path d={fnPath((x) => (R.excluded.some((e) => Math.abs(x - e) < 1e-9) ? NaN : R.simp(x)), -8, 8, sx, sy, -8, 8, 1600)} fill="none" stroke="var(--math)" strokeWidth={3.5} />
              {R.holes.map((h) => <circle key={h.x} cx={sx(h.x)} cy={sy(h.y)} r={6} fill="var(--surface)" stroke="var(--math)" strokeWidth={3} />)}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <EqBox><Tex fit latex={`f(x) = ${orig}${R.holes.length ? ` = ${simpTex},\\; x \\ne ${R.holes.map((h) => h.x).join(", ")}` : ""}`} /></EqBox>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Numerator degree" value={degN} min={1} max={3} step={1} onChange={setDegN} />
            <Slider label="Denominator degree" value={degD} min={1} max={2} step={1} onChange={setDegD} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {nz.slice(0, degN).map((v, i) => <Slider key={`n${i}`} label={`zero ${i + 1}`} value={v} min={-4} max={4} step={1} onChange={(x) => setNz((o) => o.map((q, j) => (j === i ? x : q)))} />)}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {dz.slice(0, degD).map((v, i) => <Slider key={`d${i}`} label={`bottom zero ${i + 1}`} value={v} min={-4} max={4} step={1} onChange={(x) => setDz((o) => o.map((q, j) => (j === i ? x : q)))} />)}
          </div>
          <Slider label="Leading factor k" value={k} min={-3} max={3} step={0.5} onChange={(v) => setK(v === 0 ? (k > 0 ? -0.5 : 0.5) : v)} />
          <Note>Make a top zero equal a bottom zero to cancel a factor and see a hole. Numerator degree one more than the denominator gives a slant asymptote.</Note>
        </>
      }
      readouts={[
        { label: "Excluded values", value: R.excluded.length ? `x ≠ ${R.excluded.join(", ")}` : "none", emphasis: true },
        { label: "Holes", value: R.holes.length ? R.holes.map((h) => `(${fmt(h.x)}, ${fmt(h.y, 3)})`).join(" ") : "none" },
        { label: "Vertical asymptotes", value: R.vas.length ? R.vas.map((v) => `x = ${v}`).join(", ") : "none" },
        { label: R.asym.kind === "slant" ? "Slant asymptote" : "End behavior", value: R.asym.kind === "slant" ? <Tex latex={`y = ${polyLatex([R.asym.m, R.asym.b])}`} /> : R.asym.kind === "horizontal" ? `y = ${fmt(R.asym.b)}` : R.rd.length === 0 ? "polynomial (no asymptote)" : "grows like a polynomial" },
      ]}
      assumptions={[
        "Excluded values make the original denominator 0. Factors that cancel leave a hole; factors left in the denominator give vertical asymptotes.",
        "A hole's y-value comes from the simplified expression.",
        "deg N < deg D: y = 0. Equal degrees: y = ratio of leading coefficients. deg N = deg D + 1: slant asymptote, the quotient from polynomial division.",
        "Zeros are whole numbers from −4 to 4 so that factors are easy to compare.",
      ]}
    />
  );
}
