// Group m2: precalculus functions. Change in tandem (increasing, concavity),
// rates of change and difference tables, even/odd symmetry, exponential
// rewriting, sign charts for polynomial and rational inequalities, and
// fitting function models to data.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { curvePath, Plane } from "../math-graphs";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Select, str } from "./m2-common";

const W = 480, H = 400;

// ---------------------------------------------------------------------------
// Change in tandem
// ---------------------------------------------------------------------------

type TFn = "cubic" | "sine" | "logistic" | "quadratic";
export const TANDEM: Record<TFn, { f: (x: number) => number; tex: string }> = {
  cubic: { f: (x) => x ** 3 / 3 - x, tex: "f(x) = \\tfrac{1}{3}x^3 - x" },
  sine: { f: (x) => 2 * Math.sin(x), tex: "f(x) = 2\\sin x" },
  logistic: { f: (x) => 4 / (1 + Math.exp(-2 * x)) - 2, tex: "f(x) = \\frac{4}{1 + e^{-2x}} - 2" },
  quadratic: { f: (x) => 3 - 0.5 * x * x, tex: "f(x) = 3 - \\tfrac{1}{2}x^2" },
};
const d1 = (f: (x: number) => number, x: number, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);
const d2 = (f: (x: number) => number, x: number, h = 1e-3) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
/** Average rates of change of f over consecutive intervals of width h starting at x0. */
export const avgRates = (f: (x: number) => number, x0: number, h: number, n: number) => Array.from({ length: n }, (_, i) => (f(x0 + (i + 1) * h) - f(x0 + i * h)) / h);

export function TandemChange({ params }: SimProps) {
  const init = { fn: str(params, "fn", "cubic", ["cubic", "sine", "logistic", "quadratic"] as const) as TFn, x: num(params, "x", -2, -3.5, 3.5) };
  const [fn, setFn] = useState<TFn>(init.fn);
  const [x, setX] = useState(init.x);
  const { f, tex } = TANDEM[fn];
  const X0 = -3.5, X1 = 3.5, Y0 = -4, Y1 = 4;
  const sx = scale(X0, X1, 0, W), sy = scale(Y0, Y1, H, 0);
  // colored pieces by increasing/decreasing
  const pieces: { a: number; b: number; inc: boolean; up: boolean }[] = [];
  const N = 140;
  for (let i = 0; i < N; i++) {
    const a = X0 + ((X1 - X0) * i) / N, b = X0 + ((X1 - X0) * (i + 1)) / N, m = (a + b) / 2;
    const inc = d1(f, m) >= 0, up = d2(f, m) >= 0;
    const last = pieces[pieces.length - 1];
    if (last && last.inc === inc && last.up === up) last.b = b; else pieces.push({ a, b, inc, up });
  }
  const crit: { x: number; kind: string }[] = [];
  for (let i = 0; i < 700; i++) {
    const a = X0 + (i * (X1 - X0)) / 700, b = a + (X1 - X0) / 700;
    if (d1(f, a) * d1(f, b) < 0) crit.push({ x: (a + b) / 2, kind: d1(f, a) > 0 ? "relative max" : "relative min" });
    if (d2(f, a) * d2(f, b) < 0) crit.push({ x: (a + b) / 2, kind: "inflection point" });
  }
  const s1 = d1(f, x), s2 = d2(f, x);
  const rates = avgRates(f, Math.floor(x), 0.5, 4);
  return (
    <SimShell
      subject="mathematics"
      title="Change in tandem"
      onReset={() => { setFn(init.fn); setX(init.x); }}
      visual={
        <Plane xMin={X0} xMax={X1} yMin={Y0} yMax={Y1} label={`${tex.replace(/\\/g, "")}. At x = ${fmt(x)}, f is ${s1 >= 0 ? "increasing" : "decreasing"} and concave ${s2 >= 0 ? "up" : "down"}.`}>
          {pieces.map((p, i) => <rect key={`r${i}`} x={sx(p.a)} y={0} width={sx(p.b) - sx(p.a)} height={H} fill={p.up ? "var(--physics)" : "var(--chem)"} fillOpacity={0.06} />)}
          {pieces.map((p, i) => <path key={i} d={curvePath(f, p.a, p.b, sx, sy, [Y0, Y1], 40)} fill="none" stroke={p.inc ? "var(--math)" : "var(--danger)"} strokeWidth={3.5} />)}
          {crit.map((c, i) => <g key={i}><circle cx={sx(c.x)} cy={sy(f(c.x))} r={6} fill={c.kind === "inflection point" ? "var(--surface)" : "var(--ink)"} stroke="var(--ink)" strokeWidth={2} /><text x={sx(c.x)} y={sy(f(c.x)) + (c.kind === "relative max" ? -12 : 22)} textAnchor="middle" fontSize="11" fill="var(--ink)">{c.kind}</text></g>)}
          {rates.map((r, i) => { const a = Math.floor(x) + i * 0.5, b = a + 0.5; return <line key={`s${i}`} x1={sx(a)} y1={sy(f(a))} x2={sx(b)} y2={sy(f(b))} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="3 3" opacity={Number.isFinite(r) ? 1 : 0} />; })}
          <line x1={sx(x - 0.8)} y1={sy(f(x) - 0.8 * s1)} x2={sx(x + 0.8)} y2={sy(f(x) + 0.8 * s1)} stroke="var(--ink)" strokeWidth={2} />
          <circle cx={sx(x)} cy={sy(f(x))} r={7} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />
        </Plane>
      }
      controls={
        <>
          <Select label="Function" value={fn} onChange={setFn} options={[{ value: "cubic", label: "Cubic" }, { value: "sine", label: "Sine" }, { value: "logistic", label: "Logistic (S-curve)" }, { value: "quadratic", label: "Quadratic" }]} />
          <Slider label="Input x" value={x} min={-3.5} max={3.5} step={0.05} onChange={setX} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={tex} /></div>
          <p className="text-sm text-muted">Purple: increasing. Red: decreasing. Teal background: concave up. Orange background: concave down. Dashed segments: average rates over steps of 0.5 starting at {Math.floor(x)}.</p>
        </>
      }
      readouts={[
        { label: "f(x)", value: fmt(f(x), 3) },
        { label: "As x increases, f is", value: s1 >= 0 ? "increasing" : "decreasing", emphasis: true },
        { label: "Rate of change is", value: s2 >= 0 ? "increasing (concave up)" : "decreasing (concave down)", emphasis: true },
        { label: "Rates on 4 steps of 0.5", value: rates.map((r) => fmt(r, 2)).join(", ") },
      ]}
      assumptions={[
        "f is increasing on an interval when larger inputs give larger outputs. Relative extrema occur where it switches between increasing and decreasing.",
        "Concave up means the rate of change is increasing (consecutive average rates grow); concave down means it is decreasing. Inflection points are where concavity switches.",
        "Behavior is found numerically from the formula; the short solid line through the point has the instantaneous rate as its slope.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Difference tables: rates of change, and choosing a model from data
// ---------------------------------------------------------------------------

export function differences(ys: number[]) {
  const first = ys.slice(1).map((y, i) => y - ys[i]);
  const second = first.slice(1).map((y, i) => y - first[i]);
  const ratios = ys.slice(1).map((y, i) => (ys[i] === 0 ? NaN : y / ys[i]));
  const constant = (a: number[]) => a.length > 0 && a.every((v) => Math.abs(v - a[0]) < 1e-6 * Math.max(1, Math.abs(a[0])));
  const kind = constant(first) ? "linear" : constant(second) ? "quadratic" : constant(ratios) ? "exponential" : "none of these";
  return { first, second, ratios, kind };
}
type RSrc = "linear" | "quadratic" | "exponential" | "dataA" | "dataB" | "dataC" | "dataD";
const DATA: Record<string, { name: string; ys: number[] }> = {
  dataA: { name: "Taxi fare ($) vs miles", ys: [3, 5.5, 8, 10.5, 13, 15.5] },
  dataB: { name: "Stopping distance (ft) vs speed step", ys: [2, 5, 10, 17, 26, 37] },
  dataC: { name: "Followers vs month", ys: [40, 60, 90, 135, 202.5, 303.75] },
  dataD: { name: "Tide height (m) vs 3-hour step", ys: [3, 5, 3, 1, 3, 5] },
};
export function RateTable({ params }: SimProps) {
  const init = { src: str(params, "source", "quadratic", ["linear", "quadratic", "exponential", "dataA", "dataB", "dataC", "dataD"] as const) as RSrc, p: num(params, "p", 1, -3, 3), q: num(params, "q", -2, -5, 5), c: num(params, "c", 1, -5, 5) };
  const [src, setSrc] = useState<RSrc>(init.src);
  const [p, setP] = useState(init.p);
  const [q, setQ] = useState(init.q);
  const [c, setC] = useState(init.c);
  const fns: Record<string, (x: number) => number> = { linear: (x) => p * x + c, quadratic: (x) => p * x * x + q * x + c, exponential: (x) => Math.abs(c || 1) * (Math.abs(p) + 0.5) ** x };
  const xs = [0, 1, 2, 3, 4, 5];
  const isData = src.startsWith("data");
  const ys = isData ? DATA[src].ys : xs.map(fns[src]);
  const D = differences(ys);
  const yMin = Math.min(0, ...ys), yMax = Math.max(1, ...ys);
  const pad = (yMax - yMin) * 0.1 || 1;
  const sx = scale(-0.5, 5.5, 50, W - 15), sy = scale(yMin - pad, yMax + pad, H - 30, 15);
  const tex = src === "linear" ? `f(x) = ${fmt(p)}x ${c < 0 ? "-" : "+"} ${fmt(Math.abs(c))}` : src === "quadratic" ? `f(x) = ${fmt(p)}x^2 ${q < 0 ? "-" : "+"} ${fmt(Math.abs(q))}x ${c < 0 ? "-" : "+"} ${fmt(Math.abs(c))}` : src === "exponential" ? `f(x) = ${fmt(Math.abs(c || 1))}\\cdot ${fmt(Math.abs(p) + 0.5)}^x` : "";
  const cell = "px-1.5 py-0.5 text-right tabular-nums";
  return (
    <SimShell
      subject="mathematics"
      title="Rates of change and difference tables"
      onReset={() => { setSrc(init.src); setP(init.p); setQ(init.q); setC(init.c); }}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Points ${ys.map((y) => fmt(y)).join(", ")} at x = 0 to 5. Pattern: ${D.kind}.`} className="block h-auto w-full">
            <line x1={50} x2={W - 15} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
            <line x1={50} x2={50} y1={15} y2={H - 30} stroke="var(--muted)" />
            {[yMin, (yMin + yMax) / 2, yMax].map((v) => <text key={v} x={44} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(v, 1)}</text>)}
            {xs.map((x) => <text key={x} x={sx(x)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">{x}</text>)}
            {!isData && <path d={curvePath(fns[src], -0.5, 5.5, sx, sy, [yMin - pad, yMax + pad])} fill="none" stroke="var(--math)" strokeOpacity={0.4} strokeWidth={2} />}
            {ys.slice(1).map((y, i) => (
              <g key={i}>
                <line x1={sx(i)} y1={sy(ys[i])} x2={sx(i + 1)} y2={sy(ys[i])} stroke="var(--physics)" strokeWidth={1.5} strokeDasharray="3 3" />
                <line x1={sx(i + 1)} y1={sy(ys[i])} x2={sx(i + 1)} y2={sy(y)} stroke="var(--chem)" strokeWidth={3} />
                <text x={sx(i + 1) + 4} y={(sy(ys[i]) + sy(y)) / 2 + 4} fontSize="11" fontWeight="700" fill="var(--chem)">{D.first[i] >= 0 ? "+" : ""}{fmt(D.first[i], 2)}</text>
              </g>
            ))}
            {ys.map((y, i) => <circle key={i} cx={sx(i)} cy={sy(y)} r={5} fill="var(--math)" />)}
          </svg>
          <div className="overflow-x-auto px-2 pb-2">
            <table className="w-full text-xs">
              <tbody>
                <tr><th className="pr-2 text-left">x</th>{xs.map((x) => <td key={x} className={cell}>{x}</td>)}</tr>
                <tr><th className="pr-2 text-left">y</th>{ys.map((y, i) => <td key={i} className={cell}>{fmt(y, 2)}</td>)}</tr>
                <tr className="text-chem"><th className="pr-2 text-left">Δy</th><td />{D.first.map((v, i) => <td key={i} className={cell}>{fmt(v, 2)}</td>)}</tr>
                <tr className="text-physics"><th className="pr-2 text-left">Δ²y</th><td /><td />{D.second.map((v, i) => <td key={i} className={cell}>{fmt(v, 2)}</td>)}</tr>
                <tr className="text-math"><th className="pr-2 text-left">ratio</th><td />{D.ratios.map((v, i) => <td key={i} className={cell}>{fmt(v, 3)}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </div>
      }
      controls={
        <>
          <Select label="Source" value={src} onChange={setSrc} options={[{ value: "linear", label: "Linear function" }, { value: "quadratic", label: "Quadratic function" }, { value: "exponential", label: "Exponential function" }, ...Object.entries(DATA).map(([k, v]) => ({ value: k as RSrc, label: `Data: ${v.name}` }))]} />
          {!isData && <>
            <Slider label={src === "exponential" ? "Growth factor control" : src === "linear" ? "Slope m" : "a"} value={p} min={-3} max={3} step={0.5} onChange={setP} format={src === "exponential" ? (v) => fmt(Math.abs(v) + 0.5, 2) : undefined} />
            {src === "quadratic" && <Slider label="b" value={q} min={-5} max={5} step={0.5} onChange={setQ} />}
            <Slider label={src === "exponential" ? "Initial value" : "c (y-intercept)"} value={c} min={-5} max={5} step={0.5} onChange={setC} format={src === "exponential" ? (v) => fmt(Math.abs(v || 1), 2) : undefined} />
            <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={tex} /></div>
          </>}
        </>
      }
      readouts={[
        { label: "Pattern found", value: D.kind === "none of these" && src === "dataD" ? "repeats: periodic" : D.kind, emphasis: true },
        { label: "First differences", value: D.first.every((v) => Math.abs(v - D.first[0]) < 1e-6) ? "constant" : "change" },
        { label: "Second differences", value: D.second.every((v) => Math.abs(v - D.second[0]) < 1e-6) ? `constant (${fmt(D.second[0], 2)})` : "change" },
        { label: "Ratios", value: D.ratios.every((v) => Math.abs(v - D.ratios[0]) < 1e-6) ? `constant (${fmt(D.ratios[0], 3)})` : "change" },
      ]}
      assumptions={[
        "Inputs are equally spaced (Δx = 1), so each first difference is an average rate of change over one step.",
        "Linear: constant first differences. Quadratic: constant second differences, equal to 2a. Exponential: constant ratios (equal-interval multiplication).",
        "Real data is rarely exact; a pattern that is close to constant can still justify a model if the context agrees. Periodic data repeats instead.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Even and odd functions
// ---------------------------------------------------------------------------

const SYM: Record<string, { f: (x: number) => number; tex: string }> = {
  x2: { f: (x) => x * x / 2, tex: "\\tfrac{1}{2}x^2" },
  x3: { f: (x) => x ** 3 / 8, tex: "\\tfrac{1}{8}x^3" },
  x3mx: { f: (x) => (x ** 3 - 4 * x) / 4, tex: "\\tfrac{1}{4}(x^3 - 4x)" },
  x4: { f: (x) => (x ** 4 - 6 * x * x) / 6, tex: "\\tfrac{1}{6}(x^4 - 6x^2)" },
  x2px: { f: (x) => (x * x + 2 * x) / 3, tex: "\\tfrac{1}{3}(x^2 + 2x)" },
  abs: { f: (x) => Math.abs(x) - 2, tex: "|x| - 2" },
  sin: { f: (x) => 2 * Math.sin(x), tex: "2\\sin x" },
  cos: { f: (x) => 2 * Math.cos(x), tex: "2\\cos x" },
  inv: { f: (x) => (x === 0 ? NaN : 2 / x), tex: "\\tfrac{2}{x}" },
  lin: { f: (x) => x / 2 + 1, tex: "\\tfrac{1}{2}x + 1" },
};
/** Classify f as even, odd, both or neither by testing f(−x) at sample points. */
export function parity(f: (x: number) => number) {
  const xs = [0.3, 0.7, 1.1, 1.9, 2.6, 3.4];
  const ok = (g: (x: number) => boolean) => xs.every(g);
  const even = ok((x) => Math.abs(f(-x) - f(x)) < 1e-9), odd = ok((x) => Math.abs(f(-x) + f(x)) < 1e-9);
  return even && odd ? "both" : even ? "even" : odd ? "odd" : "neither";
}
export function SymmetryTest({ params }: SimProps) {
  const keys = Object.keys(SYM);
  const init = { fn: str(params, "fn", "x3mx", keys), a: num(params, "a", 1.5, 0, 4) };
  const [fn, setFn] = useState(init.fn);
  const [a, setA] = useState(init.a);
  const [show, setShow] = useState<"even" | "odd">("even");
  const { f, tex } = SYM[fn];
  const sx = scale(-5, 5, 0, W), sy = scale(-4.17, 4.17, H, 0);
  const g = show === "even" ? (x: number) => f(-x) : (x: number) => -f(-x);
  const kind = parity(f);
  const pa = f(a), pna = f(-a);
  const vis = (y: number) => Number.isFinite(y) && Math.abs(y) < 4.1;
  return (
    <SimShell
      subject="mathematics"
      title="Even and odd functions"
      onReset={() => { setFn(init.fn); setA(init.a); setShow("even"); }}
      visual={
        <Plane xMin={-5} xMax={5} yMin={-4.17} yMax={4.17} label={`f(x) = ${tex.replace(/\\[a-z]+/g, "")} is ${kind}. f(${fmt(a)}) = ${fmt(pa)} and f(${fmt(-a)}) = ${fmt(pna)}.`}>
          <path d={curvePath(g, -5, 5, sx, sy, [-4.17, 4.17], 400)} fill="none" stroke={show === "even" ? "var(--physics)" : "var(--chem)"} strokeWidth={5} strokeOpacity={0.45} strokeDasharray="10 6" />
          <path d={curvePath(f, -5, 5, sx, sy, [-4.17, 4.17], 400)} fill="none" stroke="var(--math)" strokeWidth={3} />
          {vis(pa) && vis(pna) && <line x1={sx(a)} y1={sy(pa)} x2={sx(-a)} y2={sy(pna)} stroke="var(--muted)" strokeDasharray="3 3" />}
          {vis(pa) && <circle cx={sx(a)} cy={sy(pa)} r={6} fill="var(--math)" />}
          {vis(pna) && <circle cx={sx(-a)} cy={sy(pna)} r={6} fill="var(--surface)" stroke="var(--math)" strokeWidth={2.5} />}
        </Plane>
      }
      controls={
        <>
          <Select label="Function f(x)" value={fn} onChange={setFn} options={keys.map((k) => ({ value: k, label: SYM[k].tex.replace(/\\tfrac\{1\}\{(\d)\}/g, "(1/$1)").replace(/\\tfrac\{2\}\{x\}/, "2/x").replace(/\\sin/, "sin").replace(/\\cos/, "cos").replace(/\\tfrac\{1\}\{2\}/, "(1/2)") }))} />
          <Segmented label="Overlay (dashed)" value={show} onChange={setShow} options={[{ value: "even", label: "f(−x): y-axis mirror" }, { value: "odd", label: "−f(−x): origin turn" }]} />
          <Slider label="Test input a" value={a} min={0} max={4} step={0.1} onChange={setA} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`f(x) = ${tex},\\quad f(${fmt(a)}) = ${fmt(pa, 3)},\\ f(-${fmt(a)}) = ${fmt(pna, 3)}`} /></div>
        </>
      }
      readouts={[
        { label: "Classification", value: kind, emphasis: true },
        { label: "f(−a) = f(a)?", value: Number.isFinite(pa) && Math.abs(pa - pna) < 1e-9 ? "Yes" : "No" },
        { label: "f(−a) = −f(a)?", value: Number.isFinite(pa) && Math.abs(pa + pna) < 1e-9 ? "Yes" : "No" },
        { label: "Symmetry", value: kind === "even" ? "about the y-axis" : kind === "odd" ? "about the origin" : kind === "both" ? "both" : "neither" },
      ]}
      assumptions={[
        "Even: f(−x) = f(x) for every x in the domain, so the graph is unchanged by reflecting in the y-axis.",
        "Odd: f(−x) = −f(x), so the graph is unchanged by a 180° rotation about the origin. When the dashed overlay sits exactly on the curve, the symmetry holds.",
        "One matching value of a isn't a proof; the classification here checks several inputs, and an algebraic test checks all of them.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Exponential manipulation
// ---------------------------------------------------------------------------

/** Equivalent growth factor for a sub-period: b^(1/n). */
export const periodFactor = (b: number, n: number) => b ** (1 / n);
export function ExponentShift({ params }: SimProps) {
  const init = { mode: str(params, "mode", "shift", ["shift", "rates"] as const), b: num(params, "b", 2, 0.25, 4), k: num(params, "k", 1, -3, 3), annual: num(params, "annual", 1.08, 0.5, 2), n: num(params, "n", 12, 1, 365) };
  const [mode, setMode] = useState(init.mode);
  const [b, setB] = useState(init.b);
  const [k, setK] = useState(init.k);
  const [A, setA] = useState(init.annual);
  const [n, setN] = useState(init.n);
  let visual: ReactNode, controls: ReactNode, readouts: { label: string; value: ReactNode; emphasis?: boolean }[];
  if (mode === "shift") {
    const sx = scale(-5, 5, 0, W), sy = scale(-1, 7.33, H, 0);
    const bk = b ** k;
    visual = (
      <Plane xMin={-5} xMax={5} yMin={-1} yMax={7.33} label={`y = ${b} to the x plus ${k} matches y = ${fmt(bk, 3)} times ${b} to the x.`}>
        <path d={curvePath((x) => b ** x, -5, 5, sx, sy, [-1, 7.33])} fill="none" stroke="var(--muted)" strokeWidth={2} />
        <path d={curvePath((x) => b ** (x + k), -5, 5, sx, sy, [-1, 7.33])} fill="none" stroke="var(--math)" strokeWidth={6} strokeOpacity={0.5} />
        <path d={curvePath((x) => bk * b ** x, -5, 5, sx, sy, [-1, 7.33])} fill="none" stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="7 5" />
        <circle cx={sx(0)} cy={sy(1)} r={5} fill="var(--muted)" />
        {bk < 7.3 && <circle cx={sx(0)} cy={sy(bk)} r={6} fill="var(--chem)" />}
        <text x={10} y={20} fontSize="12" fontWeight="700" fill="var(--muted)">gray: y = {b}^x</text>
        <text x={10} y={38} fontSize="12" fontWeight="700" fill="var(--math)">wide purple: shifted left {k} (right if negative)</text>
        <text x={10} y={56} fontSize="12" fontWeight="700" fill="var(--chem)">dashed: stretched by {fmt(bk, 3)}</text>
      </Plane>
    );
    controls = <>
      <Slider label="Base b" value={b} min={0.25} max={4} step={0.25} onChange={setB} />
      <Slider label="Shift k" value={k} min={-3} max={3} step={0.5} onChange={setK} />
      <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`${b}^{x ${k < 0 ? "-" : "+"} ${Math.abs(k)}} = ${b}^{${k}}\\cdot ${b}^x = ${fmt(bk, 4)}\\cdot ${b}^x`} /></div>
    </>;
    readouts = [{ label: "bᵏ (vertical factor)", value: fmt(bk, 4), emphasis: true }, { label: "y-intercept of shifted graph", value: fmt(bk, 4) }, { label: `${b}^(−1)`, value: fmt(1 / b, 4) }, { label: `${b}^(1/2)`, value: fmt(Math.sqrt(b), 4) }];
  } else {
    const per = periodFactor(A, n);
    const sx = scale(0, 3, 50, W - 15), yMax = Math.max(A ** 3, 1) * 1.1, yMin = Math.min(A ** 3, 1) * 0.9;
    const sy = scale(yMin, yMax, H - 30, 20);
    const steps = Math.min(n * 3, 120);
    visual = (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Annual factor ${A} equals a factor of ${fmt(per, 5)} per period with ${n} periods a year.`} className="block h-auto w-full">
        <line x1={50} x2={W - 15} y1={H - 30} y2={H - 30} stroke="var(--muted)" />
        <line x1={50} x2={50} y1={20} y2={H - 30} stroke="var(--muted)" />
        {[0, 1, 2, 3].map((t) => <text key={t} x={sx(t)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">year {t}</text>)}
        <path d={curvePath((t) => A ** t, 0, 3, sx, sy, [yMin, yMax])} fill="none" stroke="var(--math)" strokeWidth={2} strokeOpacity={0.5} />
        {Array.from({ length: steps + 1 }, (_, i) => { const t = (i * 3) / steps; return <circle key={i} cx={sx(t)} cy={sy(per ** (t * n))} r={2.2} fill="var(--physics)" />; })}
        {[0, 1, 2, 3].map((t) => <circle key={`y${t}`} cx={sx(t)} cy={sy(A ** t)} r={7} fill="none" stroke="var(--chem)" strokeWidth={2.5} />)}
        <text x={60} y={36} fontSize="12" fontWeight="700" fill="var(--chem)">circles: yearly values {A}^t</text>
        <text x={60} y={54} fontSize="12" fontWeight="700" fill="var(--physics)">dots: per-period factor {fmt(per, 5)}</text>
      </svg>
    );
    controls = <>
      <Slider label="Yearly growth factor" value={A} min={0.5} max={2} step={0.01} onChange={setA} />
      <Slider label="Periods per year" value={n} min={1} max={52} step={1} onChange={setN} />
      <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`${A}^{t} = \\left(${A}^{1/${n}}\\right)^{${n}t} = ${fmt(per, 5)}^{${n}t}`} /></div>
    </>;
    readouts = [{ label: "Factor per period", value: fmt(per, 5), emphasis: true }, { label: "Rate per period", value: `${fmt((per - 1) * 100, 3)}%`, emphasis: true }, { label: "Yearly rate", value: `${fmt((A - 1) * 100, 2)}%` }, { label: `Naive rate ÷ ${n}`, value: `${fmt(((A - 1) * 100) / n, 3)}% (not equivalent)` }];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Rewriting exponential functions"
      onReset={() => { setMode(init.mode); setB(init.b); setK(init.k); setA(init.annual); setN(init.n); }}
      visual={visual}
      controls={<><Segmented label="Idea" value={mode} onChange={setMode} options={[{ value: "shift", label: "Shift = stretch" }, { value: "rates", label: "Change time units" }]} />{controls}</>}
      readouts={readouts}
      assumptions={[
        "Product rule for exponents: b^(x + k) = b^k · b^x, so a horizontal shift of an exponential graph is the same as a vertical stretch by b^k.",
        "A yearly factor A is equivalent to a factor A^(1/n) applied n times a year; dividing the percent rate by n is not equivalent.",
        "Negative and rational exponents: b^(−1) = 1/b and b^(1/2) = √b.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Sign charts for polynomial and rational inequalities
// ---------------------------------------------------------------------------

export type Factor = { c: number; e: number }; // (x − c)^e; e < 0 in the denominator
export function signAnalysis(a: number, num_: Factor[], den: Factor[]) {
  const net = new Map<number, number>();
  for (const f of num_) if (f.e > 0) net.set(f.c, (net.get(f.c) ?? 0) + f.e);
  for (const f of den) if (f.e > 0) net.set(f.c, (net.get(f.c) ?? 0) - f.e);
  const excluded = new Set(den.filter((f) => f.e > 0).map((f) => f.c));
  const value = (x: number) => (excluded.has(x) ? NaN : [...net].reduce((p, [c, e]) => p * (x - c) ** e, a));
  const crit = [...net.keys(), ...excluded].filter((v, i, arr) => arr.indexOf(v) === i).sort((m, n) => m - n);
  const bounds = [-Infinity, ...crit, Infinity];
  const intervals = bounds.slice(1).map((hi, i) => {
    const lo = bounds[i];
    const t = !Number.isFinite(lo) ? hi - 1 : !Number.isFinite(hi) ? lo + 1 : (lo + hi) / 2;
    return { lo, hi, test: t, sign: Math.sign(value(t)) };
  });
  const points = crit.map((c) => {
    const e = net.get(c) ?? 0;
    return { c, excluded: excluded.has(c), kind: excluded.has(c) ? (e >= 0 ? "hole" : "vertical asymptote") : "zero" };
  });
  const degN = num_.reduce((s, f) => s + Math.max(0, f.e), 0), degD = den.reduce((s, f) => s + Math.max(0, f.e), 0);
  const endBehavior = degN < degD ? "y → 0" : degN === degD ? `y → ${a}` : `|y| → ∞`;
  return { value, intervals, points, endBehavior, degN, degD };
}
type Rel = ">" | "≥" | "<" | "≤";
export function solveSet(an: ReturnType<typeof signAnalysis>, rel: Rel) {
  const want = rel === ">" || rel === "≥" ? 1 : -1;
  const incl = rel === "≥" || rel === "≤";
  const ivs = an.intervals.filter((iv) => iv.sign === want);
  const zerosIn = an.points.filter((p) => p.kind === "zero" && incl).map((p) => p.c);
  return { ivs, zerosIn };
}
const fmtInt = (lo: number, hi: number, incLo: boolean, incHi: boolean) => `${incLo ? "[" : "("}${Number.isFinite(lo) ? fmt(lo) : "−∞"}, ${Number.isFinite(hi) ? fmt(hi) : "∞"}${incHi ? "]" : ")"}`;

export function SignChart({ params }: SimProps) {
  const init = { a: num(params, "a", 1, -2, 2), r1: num(params, "r1", -2, -4, 4), m1: num(params, "m1", 1, 1, 3), r2: num(params, "r2", 3, -4, 4), m2: num(params, "m2", 1, 0, 3), p: num(params, "p", 1, -4, 4), n: num(params, "n", 1, 0, 2), rel: str(params, "rel", ">", [">", "≥", "<", "≤"] as const) as Rel };
  const [a, setA] = useState(init.a || 1);
  const [r1, setR1] = useState(init.r1);
  const [m1, setM1] = useState(init.m1);
  const [r2, setR2] = useState(init.r2);
  const [m2, setM2] = useState(init.m2);
  const [p, setP] = useState(init.p);
  const [n, setN] = useState(init.n);
  const [rel, setRel] = useState<Rel>(init.rel);
  const an = signAnalysis(a, [{ c: r1, e: m1 }, { c: r2, e: m2 }], [{ c: p, e: n }]);
  const sol = solveSet(an, rel);
  const sx = scale(-6, 6, 0, W), sy = scale(-6, 6, 300, 0);
  const yC = 345;
  const tex = (() => {
    const fac = (c: number, e: number) => (e === 0 ? "" : `(x ${c < 0 ? "+" : "-"} ${Math.abs(c)})${e > 1 ? `^${e}` : ""}`);
    const top = `${a === 1 ? "" : a === -1 ? "-" : fmt(a)}${fac(r1, m1)}${fac(r2, m2)}`;
    return n > 0 ? `r(x) = \\frac{${top || "1"}}{${fac(p, n)}}` : `p(x) = ${top}`;
  })();
  const pieces: [number, number][] = [];
  const asy = an.points.filter((q) => q.kind === "vertical asymptote").map((q) => q.c);
  const cuts = [-6, ...asy, 6];
  for (let i = 0; i < cuts.length - 1; i++) pieces.push([cuts[i] + 0.01, cuts[i + 1] - 0.01]);
  const setText = [...sol.ivs.map((iv) => fmtInt(iv.lo, iv.hi, sol.zerosIn.includes(iv.lo), sol.zerosIn.includes(iv.hi))), ...sol.zerosIn.filter((z) => !sol.ivs.some((iv) => iv.lo === z || iv.hi === z)).map((z) => `{${fmt(z)}}`)].join(" ∪ ") || "no solution";
  return (
    <SimShell
      subject="mathematics"
      title="Sign charts and inequalities"
      onReset={() => { setA(init.a || 1); setR1(init.r1); setM1(init.m1); setR2(init.r2); setM2(init.m2); setP(init.p); setN(init.n); setRel(init.rel); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Graph and sign chart of ${tex.replace(/\\frac|[{}\\]/g, " ")}. Solution of ${rel} 0: ${setText}.`} className="block h-auto w-full">
          {Array.from({ length: 13 }, (_, i) => i - 6).map((v) => <line key={v} x1={sx(v)} x2={sx(v)} y1={0} y2={300} stroke="var(--line)" />)}
          <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" strokeWidth={1.5} />
          <line x1={sx(0)} x2={sx(0)} y1={0} y2={300} stroke="var(--muted)" strokeWidth={1.5} />
          {an.intervals.map((iv, i) => {
            const ok = sol.ivs.includes(iv);
            const lo = Math.max(-6, iv.lo), hi = Math.min(6, iv.hi);
            return <rect key={i} x={sx(lo)} y={0} width={sx(hi) - sx(lo)} height={300} fill={ok ? "var(--success)" : "transparent"} fillOpacity={0.1} />;
          })}
          {asy.map((c) => <line key={c} x1={sx(c)} x2={sx(c)} y1={0} y2={300} stroke="var(--danger)" strokeWidth={1.5} strokeDasharray="6 5" />)}
          {pieces.map(([lo, hi], i) => <path key={i} d={curvePath(an.value, lo, hi, sx, sy, [-6, 6], 300)} fill="none" stroke="var(--math)" strokeWidth={3} />)}
          {an.points.map((q, i) => q.kind === "zero" ? <circle key={i} cx={sx(q.c)} cy={sy(0)} r={5} fill="var(--math)" /> : q.kind === "hole" ? <circle key={i} cx={sx(q.c)} cy={sy(Math.max(-6, Math.min(6, (an.value(q.c - 1e-6) + an.value(q.c + 1e-6)) / 2)))} r={5} fill="var(--surface)" stroke="var(--math)" strokeWidth={2} /> : null)}
          <line x1={10} x2={W - 10} y1={yC} y2={yC} stroke="var(--ink)" strokeWidth={2} />
          {an.intervals.map((iv, i) => {
            const lo = Math.max(-6, iv.lo), hi = Math.min(6, iv.hi);
            const ok = sol.ivs.includes(iv);
            return <g key={i}>{ok && <line x1={sx(lo)} x2={sx(hi)} y1={yC} y2={yC} stroke="var(--success)" strokeWidth={6} />}<text x={(sx(lo) + sx(hi)) / 2} y={yC - 10} textAnchor="middle" fontSize="16" fontWeight="700" fill={iv.sign > 0 ? "var(--physics)" : "var(--danger)"}>{iv.sign > 0 ? "+" : "−"}</text></g>;
          })}
          {an.points.map((q, i) => (
            <g key={i}>
              <circle cx={sx(q.c)} cy={yC} r={6} fill={q.kind === "zero" && sol.zerosIn.includes(q.c) ? "var(--ink)" : "var(--surface)"} stroke="var(--ink)" strokeWidth={2} />
              <text x={sx(q.c)} y={yC + 22} textAnchor="middle" fontSize="11" fill="var(--ink)">{fmt(q.c)}</text>
              <text x={sx(q.c)} y={yC + 36} textAnchor="middle" fontSize="10" fill="var(--muted)">{q.kind === "zero" ? "zero" : q.kind === "hole" ? "hole" : "V.A."}</text>
            </g>
          ))}
        </svg>
      }
      controls={
        <>
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`${tex} ${rel === "≥" ? "\\ge" : rel === "≤" ? "\\le" : rel} 0`} /></div>
          <Segmented label="Inequality" value={rel} onChange={setRel} options={[{ value: ">", label: "> 0" }, { value: "≥", label: "≥ 0" }, { value: "<", label: "< 0" }, { value: "≤", label: "≤ 0" }]} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Zero r₁" value={r1} min={-4} max={4} step={0.5} onChange={setR1} />
            <Slider label="Power of r₁" value={m1} min={1} max={3} step={1} onChange={setM1} />
            <Slider label="Zero r₂" value={r2} min={-4} max={4} step={0.5} onChange={setR2} />
            <Slider label="Power of r₂ (0 = off)" value={m2} min={0} max={3} step={1} onChange={setM2} />
            <Slider label="Denominator zero" value={p} min={-4} max={4} step={0.5} onChange={setP} />
            <Slider label="Its power (0 = none)" value={n} min={0} max={2} step={1} onChange={setN} />
          </div>
          <Slider label="Leading factor" value={a} min={-2} max={2} step={0.5} onChange={(v) => setA(v === 0 ? (a > 0 ? -0.5 : 0.5) : v)} />
        </>
      }
      readouts={[
        { label: "Solution set", value: setText, emphasis: true },
        { label: "Critical values", value: an.points.map((q) => fmt(q.c)).join(", ") || "none" },
        { label: "Excluded (denominator = 0)", value: an.points.filter((q) => q.excluded).map((q) => `${fmt(q.c)} (${q.kind})`).join(", ") || "none" },
        { label: "As x → ±∞", value: `${an.endBehavior} (degrees ${an.degN} over ${an.degD})` },
      ]}
      assumptions={[
        "With 0 on one side, the sign can only change at zeros of the numerator or denominator. Test one value in each interval.",
        "Odd powers change sign at their zero; even powers touch without changing sign.",
        "Zeros of the denominator are never in the solution set, even with ≥ or ≤. If a factor cancels, the graph has a hole there instead of an asymptote.",
        "Limits at infinity compare degrees: smaller on top → 0; equal → ratio of leading coefficients; larger on top → no horizontal asymptote.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Fitting models to data
// ---------------------------------------------------------------------------

type ModelKind = "linear" | "quadratic" | "exponential";
const SETS: Record<string, { name: string; x: string; y: string; xs: number[]; ys: number[] }> = {
  phone: { name: "Phone battery", x: "hours", y: "% charge", xs: [0, 1, 2, 3, 4, 5], ys: [100, 88, 77, 64, 53, 40] },
  ball: { name: "Thrown ball", x: "seconds", y: "height (m)", xs: [0, 0.5, 1, 1.5, 2, 2.5], ys: [2.1, 8.7, 13.2, 15.0, 14.3, 11.4] },
  bacteria: { name: "Bacteria", x: "hours", y: "count", xs: [0, 1, 2, 3, 4, 5], ys: [50, 74, 112, 165, 250, 372] },
  coffee: { name: "Cooling coffee", x: "minutes", y: "°C above room", xs: [0, 2, 4, 6, 8, 10], ys: [70, 54, 42, 33, 26, 20] },
};
function solve3(M: number[][], v: number[]) {
  const A = M.map((r, i) => [...r, v[i]]);
  for (let i = 0; i < 3; i++) {
    let piv = i; for (let k = i + 1; k < 3; k++) if (Math.abs(A[k][i]) > Math.abs(A[piv][i])) piv = k;
    [A[i], A[piv]] = [A[piv], A[i]];
    for (let k = i + 1; k < 3; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < 4; j++) A[k][j] -= f * A[i][j]; }
  }
  const x = [0, 0, 0];
  for (let i = 2; i >= 0; i--) { let t = A[i][3]; for (let j = i + 1; j < 3; j++) t -= A[i][j] * x[j]; x[i] = t / A[i][i]; }
  return x;
}
/** Least-squares fit. Returns the model function, LaTeX and parameters. */
export function fitModel(kind: ModelKind, xs: number[], ys: number[]) {
  const n = xs.length, mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  if (kind === "quadratic") {
    const S = (p: number) => xs.reduce((s, x) => s + x ** p, 0), T = (p: number) => xs.reduce((s, x, i) => s + x ** p * ys[i], 0);
    const [c, b, a] = solve3([[n, S(1), S(2)], [S(1), S(2), S(3)], [S(2), S(3), S(4)]], [T(0), T(1), T(2)]);
    return { f: (x: number) => a * x * x + b * x + c, params: [a, b, c], tex: `y = ${fmt(a, 3)}x^2 ${b < 0 ? "-" : "+"} ${fmt(Math.abs(b), 3)}x ${c < 0 ? "-" : "+"} ${fmt(Math.abs(c), 3)}` };
  }
  const Y = kind === "exponential" ? ys.map(Math.log) : ys;
  const mx = mean(xs), my = mean(Y);
  const m = xs.reduce((s, x, i) => s + (x - mx) * (Y[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const b0 = my - m * mx;
  if (kind === "linear") return { f: (x: number) => m * x + b0, params: [m, b0], tex: `y = ${fmt(m, 3)}x ${b0 < 0 ? "-" : "+"} ${fmt(Math.abs(b0), 3)}` };
  const A = Math.exp(b0), B = Math.exp(m);
  return { f: (x: number) => A * B ** x, params: [A, B], tex: `y = ${fmt(A, 3)}\\cdot ${fmt(B, 4)}^x` };
}
export function ModelFit({ params }: SimProps) {
  const init = { set: str(params, "data", "bacteria", Object.keys(SETS)), model: str(params, "model", "linear", ["linear", "quadratic", "exponential"] as const) as ModelKind, x: num(params, "predict", 7, 0, 15) };
  const [set, setSet] = useState(init.set);
  const [model, setModel] = useState<ModelKind>(init.model);
  const [xp, setXp] = useState(init.x);
  const D = SETS[set];
  const fit = fitModel(model, D.xs, D.ys);
  const res = D.ys.map((y, i) => y - fit.f(D.xs[i]));
  const sse = res.reduce((s, r) => s + r * r, 0);
  const xMax = D.xs[D.xs.length - 1] * 1.6;
  const yMax = Math.max(...D.ys) * 1.35;
  const sx = scale(0, xMax, 50, W - 15), sy = scale(Math.min(0, ...D.ys), yMax, 250, 15);
  const rMax = Math.max(...res.map(Math.abs), 1e-9) * 1.3;
  const ry = scale(-rMax, rMax, 380, 290);
  const pred = fit.f(xp);
  const extrap = xp > D.xs[D.xs.length - 1] || xp < D.xs[0];
  return (
    <SimShell
      subject="mathematics"
      title="Building and choosing function models"
      onReset={() => { setSet(init.set); setModel(init.model); setXp(init.x); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${D.name} data with a ${model} model ${fit.tex.replace(/\\cdot/g, "times")}. Sum of squared residuals ${fmt(sse, 2)}.`} className="block h-auto w-full">
          <line x1={50} x2={W - 15} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
          <line x1={50} x2={50} y1={15} y2={250} stroke="var(--muted)" />
          <text x={W - 15} y={sy(0) + 14} textAnchor="end" fontSize="11" fill="var(--muted)">{D.x}</text>
          <text x={54} y={24} fontSize="11" fill="var(--muted)">{D.y}</text>
          <rect x={sx(D.xs[D.xs.length - 1])} y={15} width={W - 15 - sx(D.xs[D.xs.length - 1])} height={235} fill="var(--warning)" fillOpacity={0.07} />
          <path d={curvePath(fit.f, 0, xMax, sx, sy, [Math.min(0, ...D.ys), yMax])} fill="none" stroke="var(--math)" strokeWidth={3} />
          {D.xs.map((x, i) => <circle key={i} cx={sx(x)} cy={sy(D.ys[i])} r={5} fill="var(--chem)" />)}
          {Number.isFinite(pred) && pred <= yMax && <><line x1={sx(xp)} x2={sx(xp)} y1={sy(0)} y2={sy(pred)} stroke="var(--physics)" strokeDasharray="4 3" /><circle cx={sx(xp)} cy={sy(pred)} r={6} fill="var(--physics)" /></>}
          <line x1={50} x2={W - 15} y1={ry(0)} y2={ry(0)} stroke="var(--muted)" />
          <text x={54} y={290} fontSize="11" fill="var(--muted)">residuals (actual − predicted)</text>
          {D.xs.map((x, i) => <g key={i}><line x1={sx(x)} x2={sx(x)} y1={ry(0)} y2={ry(res[i])} stroke="var(--chem)" strokeWidth={2} /><circle cx={sx(x)} cy={ry(res[i])} r={4} fill="var(--chem)" /></g>)}
        </svg>
      }
      controls={
        <>
          <Select label="Data" value={set} onChange={setSet} options={Object.entries(SETS).map(([k, v]) => ({ value: k, label: `${v.name} (${v.y} vs ${v.x})` }))} />
          <Segmented label="Model" value={model} onChange={setModel} options={[{ value: "linear", label: "Linear" }, { value: "quadratic", label: "Quadratic" }, { value: "exponential", label: "Exponential" }]} />
          <Slider label={`Predict at ${D.x}`} value={xp} min={0} max={Math.round(xMax)} step={0.5} onChange={setXp} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={fit.tex} /></div>
        </>
      }
      readouts={[
        { label: "Sum of squared residuals", value: fmt(sse, 2), emphasis: true },
        { label: "Residual pattern", value: res.slice(1).filter((r, i) => Math.sign(r) !== Math.sign(res[i])).length >= 3 ? "scattered: good sign" : "curved or one-sided: try another model" },
        { label: `Prediction at ${fmt(xp)}`, value: `${fmt(pred, 2)} ${D.y}`, emphasis: true },
        { label: "Reasonable?", value: extrap ? "Extrapolation: check the context" : "Within the data range" },
      ]}
      assumptions={[
        "Each model is the least-squares fit: the parameters that make the sum of squared residuals smallest. The exponential model is fit to ln y.",
        "Residuals that scatter randomly around 0 suggest a good model; a curved residual pattern means the model misses the shape of the data.",
        "Predictions outside the data (shaded area) assume the pattern continues, which the context may not support: a battery can't go below 0%.",
      ]}
    />
  );
}
