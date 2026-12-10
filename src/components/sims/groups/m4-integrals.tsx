// Group m4 calculus simulations: antiderivatives, properties of definite
// integrals, average value, in-minus-out accumulation, rational integrands,
// integration by parts and improper integrals.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { clamp, fnPath, makeScales, Note, Panel, PlayPause, pointsPath, roots, simpson, str, W } from "./m4-common";

type Sc = { sx: (x: number) => number; sy: (y: number) => number };

/** Filled region between y = top(x) and y = bottom(x) on [a, b]. */
function between(top: (x: number) => number, bottom: (x: number) => number, a: number, b: number, s: Sc, n = 120) {
  if (b < a) [a, b] = [b, a];
  const up: string[] = [], down: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    up.push(`${s.sx(x).toFixed(1)},${s.sy(top(x)).toFixed(1)}`);
    down.unshift(`${s.sx(x).toFixed(1)},${s.sy(bottom(x)).toFixed(1)}`);
  }
  return [...up, ...down].join(" ");
}

// ---------------------------------------------------------------------------
// Antiderivatives: the family F(x) + C
// ---------------------------------------------------------------------------

export type AntiCase = "poly" | "cos" | "recip" | "exp" | "sec2";
export const ANTI_CASES: Record<AntiCase, { label: string; ftex: string; Ftex: string; f: (x: number) => number; F: (x: number) => number; xr: [number, number]; yr: [number, number]; x0: number; y0: number }> = {
  poly: { label: "6x²", ftex: "6x^2", Ftex: "2x^3", f: (x) => 6 * x * x, F: (x) => 2 * x ** 3, xr: [-2, 2], yr: [-10, 14], x0: 1, y0: 5 },
  cos: { label: "cos x", ftex: "\\cos x", Ftex: "\\sin x", f: Math.cos, F: Math.sin, xr: [-6.3, 6.3], yr: [-4, 4], x0: 0, y0: 1 },
  recip: { label: "1/x", ftex: "\\tfrac{1}{x}", Ftex: "\\ln|x|", f: (x) => 1 / x, F: (x) => Math.log(Math.abs(x)), xr: [-5, 5], yr: [-4, 4], x0: 1, y0: 0 },
  exp: { label: "eˣ", ftex: "e^x", Ftex: "e^x", f: Math.exp, F: Math.exp, xr: [-3, 2], yr: [-4, 9], x0: 0, y0: 2 },
  sec2: { label: "sec² x", ftex: "\\sec^2 x", Ftex: "\\tan x", f: (x) => 1 / Math.cos(x) ** 2, F: Math.tan, xr: [-1.5, 1.5], yr: [-6, 6], x0: 0, y0: 0 },
};

/** The constant C for which F(x) + C passes through (x0, y0). */
export const antiC = (id: AntiCase, x0: number, y0: number) => y0 - ANTI_CASES[id].F(x0);

export function AntiderivativeFamily({ params }: SimProps) {
  const init = str(params, "case", "poly", Object.keys(ANTI_CASES) as AntiCase[]);
  const [id, setId] = useState<AntiCase>(init);
  const A = ANTI_CASES[id];
  const [x00, setX0] = useState(num(params, "x0", A.x0, -6, 6));
  const [y00, setY0] = useState(num(params, "y0", A.y0, -10, 14));
  let x0 = clamp(x00, A.xr[0] * 0.95, A.xr[1] * 0.95);
  if (id === "recip" && Math.abs(x0) < 0.2) x0 = 0.2;
  const y0 = clamp(y00, A.yr[0], A.yr[1]);
  const C = antiC(id, x0, y0);
  const H = 380;
  const { sx, sy } = makeScales(A.xr, A.yr, H);
  const span = A.yr[1] - A.yr[0];
  const stepC = Number((span / 8).toPrecision(1));
  const family: number[] = [];
  for (let c = -Math.ceil(span / stepC) * stepC; c <= span; c += stepC) family.push(c);
  const segs: ReactNode[] = [];
  const nx = 16, ny = 12;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const gx = A.xr[0] + ((i + 0.5) * (A.xr[1] - A.xr[0])) / nx, gy = A.yr[0] + ((j + 0.5) * span) / ny;
    const m = A.f(gx);
    if (!Number.isFinite(m)) continue;
    const dys = m * (sx(1) - sx(0)) / (sy(0) - sy(1));
    const len = Math.hypot(1, dys), ux = 8 / len, uy = (8 * dys) / len;
    segs.push(<line key={`${i},${j}`} x1={sx(gx) - ux} y1={sy(gy) + uy} x2={sx(gx) + ux} y2={sy(gy) - uy} stroke="var(--muted)" strokeWidth={1.3} strokeLinecap="round" />);
  }
  const branch = (g: (x: number) => number) => id === "recip"
    ? fnPath(g, A.xr[0], -0.02, sx, sy, A.yr, 200) + fnPath(g, 0.02, A.xr[1], sx, sy, A.yr, 200)
    : fnPath(g, A.xr[0], A.xr[1], sx, sy, A.yr, 300);
  const pick = (v: AntiCase) => { setId(v); setX0(ANTI_CASES[v].x0); setY0(ANTI_CASES[v].y0); };
  return (
    <SimShell
      subject="mathematics"
      title="Antiderivatives: the whole family"
      onReset={() => { pick(init); setX0(num(params, "x0", ANTI_CASES[init].x0, -6, 6)); setY0(num(params, "y0", ANTI_CASES[init].y0, -10, 14)); }}
      visual={
        <Panel xr={A.xr} yr={A.yr} h={H} title={<Tex latex={`\\int ${A.ftex}\\,dx = ${A.Ftex} + C`} />}
          label={`Slope segments with slope ${A.label} and the family of antiderivatives, all vertical shifts of each other. The highlighted one passes through (${fmt(x0, 2)}, ${fmt(y0, 2)}) with C = ${fmt(C, 3)}.`}>
          {segs}
          {family.map((c) => <path key={c} d={branch((x) => A.F(x) + c)} stroke="var(--physics)" strokeWidth={1.2} opacity={0.45} fill="none" />)}
          <path d={branch((x) => A.F(x) + C)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <circle cx={sx(x0)} cy={sy(y0)} r={7} fill="var(--chem)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Integrand f(x)" value={id} options={(Object.keys(ANTI_CASES) as AntiCase[]).map((v) => ({ value: v, label: ANTI_CASES[v].label }))} onChange={pick} />
          <Slider label={<>Initial condition: <Tex latex="x_0" /></>} value={x0} min={A.xr[0] * 0.95} max={A.xr[1] * 0.95} step={0.05} onChange={setX0} />
          <Slider label={<>Initial condition: <Tex latex="y_0" /></>} value={y0} min={A.yr[0]} max={A.yr[1]} step={0.1} onChange={setY0} />
          <Note><Tex fit latex={`${fmt(y0, 2)} = ${A.Ftex.replace(/x/g, `(${fmt(x0, 2)})`)} + C \\Rightarrow C = ${fmt(C, 3)}`} /></Note>
          <Note tone="muted">Every short segment in a column has the same slope f(x), so shifting a curve up or down keeps it fitting the segments. The initial condition picks one curve.</Note>
        </>
      }
      readouts={[
        { label: "C", value: fmt(C, 4), emphasis: true },
        { label: "Slope f(x₀)", value: fmt(A.f(x0), 4) },
        { label: "F(x₀) + C", value: fmt(A.F(x0) + C, 4) },
      ]}
      assumptions={[
        "The faint curves are F(x) + C for evenly spaced C; all have derivative f(x).",
        "For 1/x the curves are drawn on both sides of 0 with the same C; strictly, each side could have its own constant.",
        "Check an antiderivative by differentiating it: you should get the integrand back.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Properties of definite integrals
// ---------------------------------------------------------------------------

export type PropCase = "abs" | "line" | "sin";
export const PROP_CASES: Record<PropCase, { label: string; tex: string; f: (x: number) => number; F: (x: number) => number; xr: [number, number]; yr: [number, number]; a: number; b: number; c: number }> = {
  abs: { label: "|x|", tex: "|x|", f: Math.abs, F: (x) => (x * Math.abs(x)) / 2, xr: [-3, 4], yr: [-4, 8], a: -2, b: 0, c: 3 },
  line: { label: "2 − x", tex: "(2 - x)", f: (x) => 2 - x, F: (x) => 2 * x - (x * x) / 2, xr: [-1, 5], yr: [-6, 6], a: 0, b: 2, c: 5 },
  sin: { label: "sin x", tex: "\\sin x", f: Math.sin, F: (x) => -Math.cos(x), xr: [0, 7], yr: [-3, 3], a: 0, b: 3.14, c: 6.28 },
};

export const defInt = (id: PropCase, a: number, b: number, k = 1) => k * (PROP_CASES[id].F(b) - PROP_CASES[id].F(a));

export function IntegralProperties({ params }: SimProps) {
  const init = str(params, "case", "abs", Object.keys(PROP_CASES) as PropCase[]);
  const [id, setId] = useState<PropCase>(init);
  const P = PROP_CASES[id];
  const [a0, setA] = useState(num(params, "a", P.a, -5, 8));
  const [b0, setB] = useState(num(params, "b", P.b, -5, 8));
  const [c0, setC] = useState(num(params, "c", P.c, -5, 8));
  const [k, setK] = useState(num(params, "k", 1, -2, 3));
  const a = clamp(a0, P.xr[0], P.xr[1]), b = clamp(b0, P.xr[0], P.xr[1]), c = clamp(c0, P.xr[0], P.xr[1]);
  const g = (x: number) => k * P.f(x);
  const H = 320;
  const s = makeScales(P.xr, P.yr, H);
  const Iab = defInt(id, a, b, k), Ibc = defInt(id, b, c, k), Iac = defInt(id, a, c, k);
  const kt = k === 1 ? "" : `${fmt(k, 2)}\\,`;
  const pick = (v: PropCase) => { setId(v); setA(PROP_CASES[v].a); setB(PROP_CASES[v].b); setC(PROP_CASES[v].c); setK(1); };
  const tag = (x: number, label: string, color: string) => (
    <g>
      <line x1={s.sx(x)} x2={s.sx(x)} y1={0} y2={H} stroke={color} strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={s.sx(x)} y={H - 6} textAnchor="middle" fontSize="13" fontWeight="700" fill={color}>{label}</text>
    </g>
  );
  return (
    <SimShell
      subject="mathematics"
      title="Properties of definite integrals"
      onReset={() => pick(init)}
      visual={
        <Panel xr={P.xr} yr={P.yr} h={H} title={<Tex latex={`y = ${kt}${P.tex}`} />}
          label={`Graph of ${k === 1 ? "" : `${fmt(k, 2)} times `}${P.label}. Integral from a = ${fmt(a)} to b = ${fmt(b)} is ${fmt(Iab, 3)}; from b to c = ${fmt(c)} is ${fmt(Ibc, 3)}; their sum equals the integral from a to c, ${fmt(Iac, 3)}.`}>
          <polygon points={between(g, () => 0, a, b, s)} fill="var(--math)" opacity={0.3} />
          <polygon points={between(g, () => 0, b, c, s)} fill="var(--physics)" opacity={0.3} />
          <path d={fnPath(g, P.xr[0], P.xr[1], s.sx, s.sy, P.yr)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          {tag(a, "a", "var(--math)")}{tag(b, "b", "var(--ink)")}{tag(c, "c", "var(--physics)")}
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(PROP_CASES) as PropCase[]).map((v) => ({ value: v, label: PROP_CASES[v].label }))} onChange={pick} />
          <div className="grid grid-cols-3 gap-2">
            <Slider label="a" value={a} min={P.xr[0]} max={P.xr[1]} step={0.05} onChange={setA} />
            <Slider label="b" value={b} min={P.xr[0]} max={P.xr[1]} step={0.05} onChange={setB} />
            <Slider label="c" value={c} min={P.xr[0]} max={P.xr[1]} step={0.05} onChange={setC} />
          </div>
          <Slider label={<>Constant multiple <Tex latex="k" /></>} value={k} min={-2} max={3} step={0.5} onChange={setK} />
          <Note><Tex fit latex={`\\int_a^b + \\int_b^c = ${fmt(Iab, 3)} + (${fmt(Ibc, 3)}) = ${fmt(Iab + Ibc, 3)} = \\int_a^c`} /></Note>
          <Note tone="muted">Put b outside [a, c] or put the limits in reverse order: the rule still holds, because an integral with reversed limits is the negative, ∫ from b to a = −∫ from a to b. Area below the axis counts as negative.</Note>
        </>
      }
      readouts={[
        { label: "∫ₐᵇ", value: fmt(Iab, 4) },
        { label: "∫ᵦᶜ", value: fmt(Ibc, 4) },
        { label: "∫ₐᶜ", value: fmt(Iac, 4), emphasis: true },
        { label: "∫ᵦᵃ = −∫ₐᵇ", value: fmt(-Iab, 4) },
        { label: "∫ₐᵃ", value: "0" },
        { label: `k·∫ₐᶜ ${P.label}`, value: `${fmt(k, 2)} × ${fmt(defInt(id, a, c), 3)}` },
      ]}
      assumptions={[
        "Integrals are computed exactly from an antiderivative: |x| has antiderivative x|x|/2.",
        "Additivity: ∫ₐᶜ f = ∫ₐᵇ f + ∫ᵦᶜ f for any a, b, c where f is integrable, in any order.",
        "Linearity: ∫ k·f = k·∫ f. There is no similar rule for products of two functions.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Average value of a function
// ---------------------------------------------------------------------------

export type AvgCase = "x2" | "temp" | "sqrt" | "sin";
export const AVG_CASES: Record<AvgCase, { label: string; tex: string; f: (x: number) => number; xr: [number, number]; yr: [number, number]; a: number; b: number; unit: string }> = {
  x2: { label: "x²", tex: "f(x) = x^2", f: (x) => x * x, xr: [0, 4], yr: [-1, 16], a: 0, b: 3, unit: "" },
  temp: { label: "Daily temperature", tex: "T(t) = 60 + 10\\sin\\tfrac{\\pi t}{12}", f: (t) => 60 + 10 * Math.sin((Math.PI * t) / 12), xr: [0, 24], yr: [0, 80], a: 0, b: 24, unit: " °F" },
  sqrt: { label: "√x", tex: "f(x) = \\sqrt{x}", f: Math.sqrt, xr: [0, 9], yr: [-0.3, 3.3], a: 0, b: 4, unit: "" },
  sin: { label: "sin x", tex: "f(x) = \\sin x", f: Math.sin, xr: [0, 6.3], yr: [-1.2, 1.3], a: 0, b: Math.PI, unit: "" },
};

export function averageValue(f: (x: number) => number, a: number, b: number) {
  const avg = simpson(f, a, b, 800) / (b - a);
  const cs = roots((x) => f(x) - avg, a, b, 1200);
  return { avg, cs };
}

export function AverageValue({ params }: SimProps) {
  const init = str(params, "case", "x2", Object.keys(AVG_CASES) as AvgCase[]);
  const [id, setId] = useState<AvgCase>(init);
  const C = AVG_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a, 0, 24));
  const [b0, setB] = useState(num(params, "b", C.b, 0, 24));
  const span = C.xr[1] - C.xr[0];
  const a = clamp(a0, C.xr[0], C.xr[1] - span * 0.05);
  const b = clamp(b0, a + span * 0.05, C.xr[1]);
  const { avg, cs } = averageValue(C.f, a, b);
  const integral = avg * (b - a);
  const H = 320;
  const s = makeScales(C.xr, C.yr, H);
  const above = (x: number) => Math.max(C.f(x), avg), below = (x: number) => Math.min(C.f(x), avg);
  const excess = simpson((x) => Math.max(0, C.f(x) - avg), a, b, 800);
  const pick = (v: AvgCase) => { setId(v); setA(AVG_CASES[v].a); setB(AVG_CASES[v].b); };
  return (
    <SimShell
      subject="mathematics"
      title="Average value of a function"
      onReset={() => pick(init)}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={C.tex} />}
          label={`Graph of f on [${fmt(a)}, ${fmt(b)}] with its average value ${fmt(avg, 3)} drawn as a horizontal line. The rectangle of that height has the same area as the region under f. f equals its average at x = ${cs.map((c) => fmt(c, 3)).join(", ")}.`}>
          <polygon points={between(C.f, () => Math.max(0, C.yr[0]), a, b, s)} fill="var(--math)" opacity={0.12} />
          <polygon points={between(above, () => avg, a, b, s, 200)} fill="var(--success)" opacity={0.35} />
          <polygon points={between(() => avg, below, a, b, s, 200)} fill="var(--chem)" opacity={0.35} />
          <rect x={s.sx(a)} y={s.sy(avg)} width={s.sx(b) - s.sx(a)} height={Math.max(0, s.sy(Math.max(0, C.yr[0])) - s.sy(avg))} fill="none" stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="7 5" />
          <path d={fnPath(C.f, C.xr[0], C.xr[1], s.sx, s.sy, C.yr)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          {cs.map((c) => <circle key={c} cx={s.sx(c)} cy={s.sy(avg)} r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />)}
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(AVG_CASES) as AvgCase[]).map((v) => ({ value: v, label: AVG_CASES[v].label }))} onChange={pick} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={<>Start <Tex latex="a" /></>} value={a} min={C.xr[0]} max={C.xr[1] - span * 0.05} step={span / 200} onChange={setA} />
            <Slider label={<>End <Tex latex="b" /></>} value={b} min={C.xr[0] + span * 0.05} max={C.xr[1]} step={span / 200} onChange={setB} />
          </div>
          <Note><Tex fit latex={`f_{\\text{avg}} = \\frac{1}{${fmt(b - a, 2)}}\\int_{${fmt(a, 2)}}^{${fmt(b, 2)}} f(x)\\,dx = \\frac{${fmt(integral, 3)}}{${fmt(b - a, 2)}} = ${fmt(avg, 3)}`} /></Note>
          <Note tone="muted">The <span className="font-semibold text-success">green</span> part of the graph above the line exactly fills the <span className="font-semibold text-chem">orange</span> gap below it: level the region off and you get the dashed rectangle. Rings mark where f(c) equals the average.</Note>
        </>
      }
      readouts={[
        { label: "∫ f dx", value: fmt(integral, 4) },
        { label: "Average value", value: `${fmt(avg, 4)}${C.unit}`, emphasis: true },
        { label: "Area above = area below", value: `${fmt(excess, 3)} = ${fmt(excess, 3)}` },
        { label: "c with f(c) = average", value: cs.length ? cs.map((c) => fmt(c, 3)).join(", ") : "—" },
      ]}
      assumptions={[
        "f_avg = (1/(b − a))∫ₐᵇ f(x) dx, computed with Simpson's rule (accurate to many decimal places here).",
        "Mean Value Theorem for integrals: a continuous f equals its average value at least once on [a, b].",
        "The average value of f is different from the average rate of change of f, (f(b) − f(a))/(b − a).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Accumulation in context: rate in minus rate out
// ---------------------------------------------------------------------------

export type TankCase = "drain" | "fill" | "wave";
export const TANK_CASES: Record<TankCase, { label: string; R: (t: number) => number; D: (t: number) => number; A: (t: number) => number; T: number; rr: [number, number]; ar: [number, number]; Rtex: string; Dtex: string; A0: number }> = {
  drain: { label: "20 in, 2t out", R: () => 20, D: (t) => 2 * t, A: (t) => 100 + 20 * t - t * t, T: 15, rr: [0, 32], ar: [0, 230], Rtex: "R(t) = 20", Dtex: "D(t) = 2t", A0: 100 },
  fill: { label: "6t in", R: (t) => 6 * t, D: () => 0, A: (t) => 50 + 3 * t * t, T: 4, rr: [-1, 26], ar: [0, 105], Rtex: "R(t) = 6t", Dtex: "D(t) = 0", A0: 50 },
  wave: { label: "Varying inflow", R: (t) => 12 + 6 * Math.sin((Math.PI * t) / 6), D: () => 10, A: (t) => 50 + 2 * t + (36 / Math.PI) * (1 - Math.cos((Math.PI * t) / 6)), T: 24, rr: [0, 20], ar: [0, 125], Rtex: "R(t) = 12 + 6\\sin\\tfrac{\\pi t}{6}", Dtex: "D(t) = 10", A0: 50 },
};

/** A(t) by integrating R − D numerically from the starting amount (checks the closed form). */
export const tankAmount = (id: TankCase, t: number) => TANK_CASES[id].A0 + simpson((s) => TANK_CASES[id].R(s) - TANK_CASES[id].D(s), 0, t, 600);

export function tankExtremes(id: TankCase) {
  const C = TANK_CASES[id];
  const cand = [0, ...roots((t) => C.R(t) - C.D(t), 1e-6, C.T - 1e-6, 1200), C.T].map((t) => ({ t, A: C.A(t) }));
  return { max: cand.reduce((m, c) => (c.A > m.A ? c : m)), min: cand.reduce((m, c) => (c.A < m.A ? c : m)), cand };
}

export function TankFlow({ params }: SimProps) {
  const init = str(params, "case", "drain", Object.keys(TANK_CASES) as TankCase[]);
  const [id, setId] = useState<TankCase>(init);
  const C = TANK_CASES[id];
  const [t0, setT] = useState(num(params, "t", 0, 0, 24));
  const [running, setRunning] = useState(false);
  const t = clamp(t0, 0, C.T);
  useAnimation(running, (dt) => setT((x) => { const n = Math.min(C.T, x + (dt * C.T) / 10); if (n >= C.T) setRunning(false); return n; }));
  const R = C.R(t), D = C.D(t), A = C.A(t);
  const ext = tankExtremes(id);
  const xr: [number, number] = [0, C.T];
  const H1 = 170, H2 = 160, HT = 90;
  const s1 = makeScales(xr, C.rr, H1), s2 = makeScales(xr, C.ar, H2);
  const fillUp = (x: number) => Math.max(C.R(x), C.D(x)), fillDown = (x: number) => Math.min(C.R(x), C.D(x));
  // Colour the gap between the rates: green while more comes in than goes out.
  const pieces: ReactNode[] = [];
  const n = 60;
  for (let i = 0; i < n; i++) {
    const x0 = (t * i) / n, x1 = (t * (i + 1)) / n;
    if (x1 <= x0) continue;
    const net = C.R((x0 + x1) / 2) - C.D((x0 + x1) / 2);
    pieces.push(<polygon key={i} points={between(fillUp, fillDown, x0, x1, s1, 3)} fill={net >= 0 ? "var(--success)" : "var(--chem)"} opacity={0.35} />);
  }
  const level = A / C.ar[1];
  return (
    <SimShell
      subject="mathematics"
      title="Rate in, rate out"
      onReset={() => { setId(init); setT(num(params, "t", 0, 0, 24)); setRunning(false); }}
      visual={
        <div className="divide-y divide-line">
          <svg viewBox={`0 0 ${W} ${HT}`} role="img" aria-label={`Tank holding ${fmt(A, 1)} liters at t = ${fmt(t, 2)} minutes.`} className="block h-auto w-full">
            <rect x={20} y={10} width={W - 40} height={HT - 20} rx={8} fill="none" stroke="var(--muted)" strokeWidth={2.5} />
            <rect x={22} y={10 + (HT - 20) * (1 - level)} width={W - 44} height={(HT - 20) * level - 2} rx={6} fill="var(--physics)" opacity={0.35} />
            <text x={W / 2} y={HT / 2 + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">A({fmt(t, 1)}) = {fmt(A, 1)} L</text>
          </svg>
          <Panel xr={xr} yr={C.rr} h={H1} title={<span className="text-xs"><span className="font-semibold text-success">In</span> <Tex latex={C.Rtex} />, <span className="font-semibold text-chem">out</span> <Tex latex={C.Dtex} /> (L/min)</span>}
            label={`Rates in and out against time. At t = ${fmt(t, 2)}: in ${fmt(R, 2)}, out ${fmt(D, 2)} liters per minute.`}>
            {pieces}
            <path d={fnPath(C.R, 0, C.T, s1.sx, s1.sy, C.rr)} stroke="var(--success)" strokeWidth={3} fill="none" />
            <path d={fnPath(C.D, 0, C.T, s1.sx, s1.sy, C.rr)} stroke="var(--chem)" strokeWidth={3} fill="none" />
            <line x1={s1.sx(t)} x2={s1.sx(t)} y1={0} y2={H1} stroke="var(--ink)" strokeDasharray="4 4" />
          </Panel>
          <Panel xr={xr} yr={C.ar} h={H2} title={<Tex latex={`A(t) = ${C.A0} + \\int_0^t [R(s) - D(s)]\\,ds`} />} label={`Amount against time; A(${fmt(t, 2)}) = ${fmt(A, 2)} L. Maximum ${fmt(ext.max.A, 2)} L at t = ${fmt(ext.max.t, 2)}.`}>
            <path d={fnPath(C.A, 0, C.T, s2.sx, s2.sy, C.ar)} stroke="var(--math)" strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6} fill="none" />
            <path d={fnPath(C.A, 0, t, s2.sx, s2.sy, C.ar)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            <circle cx={s2.sx(ext.max.t)} cy={s2.sy(ext.max.A)} r={5} fill="var(--surface)" stroke="var(--success)" strokeWidth={2.5} />
            <circle cx={s2.sx(t)} cy={s2.sy(A)} r={6} fill="var(--math)" />
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Scenario" value={id} options={(Object.keys(TANK_CASES) as TankCase[]).map((v) => ({ value: v, label: TANK_CASES[v].label }))} onChange={(v) => { setId(v); setT(0); setRunning(false); }} />
          <Slider label={<>Time <Tex latex="t" /></>} value={t} min={0} max={C.T} step={C.T / 300} unit="min" onChange={(v) => { setT(v); setRunning(false); }} />
          <PlayPause running={running} onToggle={() => { if (!running && t >= C.T) setT(0); setRunning((r) => !r); }} />
          <Note tone="muted">The shaded gap between the rate curves is the net change so far: green adds water, orange removes it. The amount peaks where rate in = rate out and the gap changes colour.</Note>
        </>
      }
      readouts={[
        { label: "Rate in R(t)", value: `${fmt(R, 2)} L/min` },
        { label: "Rate out D(t)", value: `${fmt(D, 2)} L/min` },
        { label: "A′(t) = R − D", value: `${fmt(R - D, 2)} L/min` },
        { label: "Amount A(t)", value: `${fmt(A, 2)} L`, emphasis: true },
        { label: "Maximum amount", value: `${fmt(ext.max.A, 2)} L at t = ${fmt(ext.max.t, 2)}` },
        { label: "Minimum amount", value: `${fmt(ext.min.A, 2)} L at t = ${fmt(ext.min.t, 2)}` },
      ]}
      assumptions={[
        "A(t) = A(0) + ∫₀ᵗ [R(s) − D(s)] ds, computed exactly from antiderivatives.",
        "The extremes come from the Candidates Test: the endpoints and the times where R = D.",
        "The tank is drawn with its height proportional to the amount; its capacity is not a constraint in the model.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Rational integrands: divide, complete the square, or split into partial fractions
// ---------------------------------------------------------------------------

export type RatCase = "division" | "square" | "partial" | "partial2" | "split" | "arctan";
interface RatPiece { tex: string; f: (x: number) => number; F: (x: number) => number }
export const RAT_CASES: Record<RatCase, { label: string; tex: string; f: (x: number) => number; pieces: RatPiece[]; decomp: string; anti: string; method: string; xr: [number, number]; yr: [number, number]; lo: number; hi: number; a: number; b: number }> = {
  division: { label: "Divide", tex: "\\dfrac{x^2 + 1}{x + 1}", f: (x) => (x * x + 1) / (x + 1), method: "Long division (top degree ≥ bottom degree)",
    pieces: [{ tex: "x - 1", f: (x) => x - 1, F: (x) => (x * x) / 2 - x }, { tex: "\\tfrac{2}{x + 1}", f: (x) => 2 / (x + 1), F: (x) => 2 * Math.log(Math.abs(x + 1)) }],
    decomp: "x - 1 + \\dfrac{2}{x + 1}", anti: "\\tfrac{x^2}{2} - x + 2\\ln|x + 1| + C", xr: [-0.9, 4], yr: [-2, 5], lo: -0.95, hi: 4, a: 0, b: 2 },
  square: { label: "Complete the square", tex: "\\dfrac{1}{x^2 + 4x + 5}", f: (x) => 1 / (x * x + 4 * x + 5), method: "Complete the square, then use arctan",
    pieces: [{ tex: "\\tfrac{1}{(x + 2)^2 + 1}", f: (x) => 1 / ((x + 2) ** 2 + 1), F: (x) => Math.atan(x + 2) }],
    decomp: "\\dfrac{1}{(x + 2)^2 + 1}", anti: "\\arctan(x + 2) + C", xr: [-6, 2], yr: [-0.15, 1.2], lo: -6, hi: 2, a: -3, b: 0 },
  partial: { label: "1/((x − 1)(x + 2))", tex: "\\dfrac{1}{(x - 1)(x + 2)}", f: (x) => 1 / ((x - 1) * (x + 2)), method: "Partial fractions with linear factors",
    pieces: [{ tex: "\\tfrac{1/3}{x - 1}", f: (x) => 1 / (3 * (x - 1)), F: (x) => Math.log(Math.abs(x - 1)) / 3 }, { tex: "-\\tfrac{1/3}{x + 2}", f: (x) => -1 / (3 * (x + 2)), F: (x) => -Math.log(Math.abs(x + 2)) / 3 }],
    decomp: "\\dfrac{1/3}{x - 1} - \\dfrac{1/3}{x + 2}", anti: "\\tfrac{1}{3}\\ln|x - 1| - \\tfrac{1}{3}\\ln|x + 2| + C", xr: [1.1, 6], yr: [-0.3, 1.5], lo: 1.15, hi: 6, a: 2, b: 4 },
  partial2: { label: "1/((x + 1)(x + 2))", tex: "\\dfrac{1}{(x + 1)(x + 2)}", f: (x) => 1 / ((x + 1) * (x + 2)), method: "Partial fractions with linear factors",
    pieces: [{ tex: "\\tfrac{1}{x + 1}", f: (x) => 1 / (x + 1), F: (x) => Math.log(Math.abs(x + 1)) }, { tex: "-\\tfrac{1}{x + 2}", f: (x) => -1 / (x + 2), F: (x) => -Math.log(Math.abs(x + 2)) }],
    decomp: "\\dfrac{1}{x + 1} - \\dfrac{1}{x + 2}", anti: "\\ln\\left|\\dfrac{x + 1}{x + 2}\\right| + C", xr: [-0.6, 3], yr: [-1.3, 2.2], lo: -0.55, hi: 3, a: 0, b: 1 },
  split: { label: "Split the fraction", tex: "\\dfrac{x^2 + 1}{x}", f: (x) => (x * x + 1) / x, method: "Split into simpler terms (one-term denominator)",
    pieces: [{ tex: "x", f: (x) => x, F: (x) => (x * x) / 2 }, { tex: "\\tfrac{1}{x}", f: (x) => 1 / x, F: (x) => Math.log(Math.abs(x)) }],
    decomp: "x + \\dfrac{1}{x}", anti: "\\tfrac{x^2}{2} + \\ln|x| + C", xr: [0.2, 4], yr: [0, 6], lo: 0.25, hi: 4, a: 1, b: 3 },
  arctan: { label: "1/(9 + x²)", tex: "\\dfrac{1}{9 + x^2}", f: (x) => 1 / (9 + x * x), method: "Arctangent form, a = 3",
    pieces: [{ tex: "\\tfrac{1}{x^2 + 3^2}", f: (x) => 1 / (9 + x * x), F: (x) => Math.atan(x / 3) / 3 }],
    decomp: "\\dfrac{1}{x^2 + 3^2}", anti: "\\tfrac{1}{3}\\arctan\\tfrac{x}{3} + C", xr: [-6, 6], yr: [-0.02, 0.14], lo: -6, hi: 6, a: 0, b: 3 },
};

/** Exact integral from the pieces' antiderivatives. */
export const ratIntegral = (id: RatCase, a: number, b: number) => RAT_CASES[id].pieces.reduce((s, p) => s + p.F(b) - p.F(a), 0);

const PIECE_COLORS = ["var(--physics)", "var(--chem)"];

export function RationalSplit({ params }: SimProps) {
  const init = str(params, "case", "division", Object.keys(RAT_CASES) as RatCase[]);
  const [id, setId] = useState<RatCase>(init);
  const C = RAT_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a, -6, 6));
  const [b0, setB] = useState(num(params, "b", C.b, -6, 6));
  const a = clamp(a0, C.lo, C.hi - 0.1), b = clamp(b0, a + 0.1, C.hi);
  const exact = ratIntegral(id, a, b);
  const numeric = simpson(C.f, a, b, 800);
  const H = 320;
  const s = makeScales(C.xr, C.yr, H);
  const pick = (v: RatCase) => { setId(v); setA(RAT_CASES[v].a); setB(RAT_CASES[v].b); };
  return (
    <SimShell
      subject="mathematics"
      title="Rewrite a rational integrand"
      onReset={() => pick(init)}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={`${C.tex} = ${C.decomp}`} />}
          label={`The integrand (purple) and its simpler pieces (dashed), which add up to it. The integral from ${fmt(a)} to ${fmt(b)} is ${fmt(exact, 4)}.`}>
          <polygon points={between(C.f, () => 0, a, b, s)} fill="var(--math)" opacity={0.2} />
          {C.pieces.length > 1 && C.pieces.map((p, i) => <path key={i} d={fnPath(p.f, C.xr[0], C.xr[1], s.sx, s.sy, C.yr, 300)} stroke={PIECE_COLORS[i]} strokeWidth={2.5} strokeDasharray="8 5" fill="none" />)}
          <path d={fnPath(C.f, C.xr[0], C.xr[1], s.sx, s.sy, C.yr, 300)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Integrand" value={id} options={(Object.keys(RAT_CASES) as RatCase[]).map((v) => ({ value: v, label: RAT_CASES[v].label }))} onChange={pick} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={<>Lower limit <Tex latex="a" /></>} value={a} min={C.lo} max={C.hi - 0.1} step={0.05} onChange={setA} />
            <Slider label={<>Upper limit <Tex latex="b" /></>} value={b} min={C.lo + 0.1} max={C.hi} step={0.05} onChange={setB} />
          </div>
          <p className="text-sm font-semibold">{C.method}</p>
          <Note><Tex fit latex={`\\int ${C.tex}\\,dx = ${C.anti}`} /></Note>
          {C.pieces.length > 1 && <Note tone="muted">Dashed curves are the pieces ({C.pieces.map((_p, i) => <span key={i} className="font-semibold" style={{ color: PIECE_COLORS[i] }}>{i ? " and " : ""}piece {i + 1}</span>)}). At every x their heights add up to the purple curve, so their integrals add up too.</Note>}
        </>
      }
      readouts={[
        ...C.pieces.map((p, i) => ({ label: `Piece ${i + 1} integral`, value: fmt(p.F(b) - p.F(a), 4) })),
        { label: "Exact integral", value: fmt(exact, 5), emphasis: true },
        { label: "Numerical check", value: fmt(numeric, 5) },
      ]}
      assumptions={[
        "Exact values use the antiderivative of each piece; the numerical check uses Simpson's rule on the original integrand.",
        "The limits are kept away from vertical asymptotes, where the integral would be improper.",
        "∫ du/(u² + a²) = (1/a) arctan(u/a) + C, because the derivative of arctan x is 1/(1 + x²).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Integration by parts: ∫u dv + ∫v du = uv
// ---------------------------------------------------------------------------

export type PartsCase = "xex" | "lnx" | "xcos";
export const PARTS_CASES: Record<PartsCase, { label: string; integrand: string; uTex: string; vTex: string; u: (x: number) => number; v: (x: number) => number; du: (x: number) => number; dv: (x: number) => number; a: number; bRange: [number, number]; b0: number; vr: [number, number]; ur: [number, number]; I1: (b: number) => number; I2: (b: number) => number; ans: string }> = {
  xex: { label: "∫ x eˣ dx", integrand: "x e^x", uTex: "u = x", vTex: "v = e^x", u: (x) => x, v: Math.exp, du: () => 1, dv: Math.exp, a: 0, bRange: [0.1, 1.6], b0: 1.2, vr: [-0.4, 5.4], ur: [-0.25, 1.9], I1: (b) => Math.exp(b) * (b - 1) + 1, I2: (b) => Math.exp(b) - 1, ans: "xe^x - e^x + C" },
  lnx: { label: "∫ ln x dx", integrand: "\\ln x", uTex: "u = \\ln x", vTex: "v = x", u: Math.log, v: (x) => x, du: (x) => 1 / x, dv: () => 1, a: 1, bRange: [1.1, 5], b0: 4, vr: [-0.4, 5.4], ur: [-0.25, 1.9], I1: (b) => b * Math.log(b) - b + 1, I2: (b) => b - 1, ans: "x\\ln x - x + C" },
  xcos: { label: "∫ x cos x dx", integrand: "x\\cos x", uTex: "u = x", vTex: "v = \\sin x", u: (x) => x, v: Math.sin, du: () => 1, dv: Math.cos, a: 0, bRange: [0.1, 1.55], b0: 1.2, vr: [-0.08, 1.12], ur: [-0.1, 1.75], I1: (b) => b * Math.sin(b) + Math.cos(b) - 1, I2: (b) => 1 - Math.cos(b), ans: "x\\sin x + \\cos x + C" },
};

export function partsAreas(id: PartsCase, b: number) {
  const C = PARTS_CASES[id];
  const I1 = C.I1(b), I2 = C.I2(b);
  const uv = C.u(b) * C.v(b) - C.u(C.a) * C.v(C.a);
  return { I1, I2, uv };
}

export function PartsArea({ params }: SimProps) {
  const init = str(params, "case", "xex", Object.keys(PARTS_CASES) as PartsCase[]);
  const [id, setId] = useState<PartsCase>(init);
  const C = PARTS_CASES[id];
  const [b0, setB] = useState(num(params, "b", C.b0, 0, 5));
  const b = clamp(b0, C.bRange[0], C.bRange[1]);
  const R = partsAreas(id, b);
  const H = 360;
  const { sx, sy } = makeScales(C.vr, C.ur, H);
  const pts: [number, number][] = Array.from({ length: 121 }, (_, i) => { const x = C.a + ((b - C.a) * i) / 120; return [C.v(x), C.u(x)]; });
  const va = C.v(C.a), ua = C.u(C.a), vb = C.v(b), ub = C.u(b);
  const under = `${pointsPath(pts, sx, sy)} L${sx(vb)},${sy(0)} L${sx(va)},${sy(0)} Z`;
  const left = `${pointsPath(pts, sx, sy)} L${sx(0)},${sy(ub)} L${sx(0)},${sy(ua)} Z`;
  const full: [number, number][] = Array.from({ length: 121 }, (_, i) => { const x = C.a + ((C.bRange[1] - C.a) * i) / 120; return [C.v(x), C.u(x)]; });
  const mid = C.a + 0.75 * (b - C.a);
  return (
    <SimShell
      subject="mathematics"
      title="Integration by parts as area"
      onReset={() => { setId(init); setB(num(params, "b", PARTS_CASES[init].b0, 0, 5)); }}
      visual={
        <Panel xr={C.vr} yr={C.ur} h={H} title={<Tex latex={`${C.uTex},\\ ${C.vTex}`} />}
          label={`The curve traced by (v, u) as x runs from ${C.a} to ${fmt(b, 2)}. The region below it has area ∫u dv = ${fmt(R.I1, 4)}; the region to its left has area ∫v du = ${fmt(R.I2, 4)}. Together they fill a ${fmt(vb, 3)} by ${fmt(ub, 3)} rectangle of area uv = ${fmt(R.uv, 4)}.`}>
          <path d={under} fill="var(--math)" opacity={0.3} />
          <path d={left} fill="var(--chem)" opacity={0.3} />
          <rect x={sx(0)} y={sy(ub)} width={sx(vb) - sx(0)} height={sy(0) - sy(ub)} fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="6 4" />
          <path d={pointsPath(full, sx, sy)} stroke="var(--muted)" strokeWidth={1.5} fill="none" opacity={0.6} />
          <path d={pointsPath(pts, sx, sy)} stroke="var(--ink)" strokeWidth={3} fill="none" />
          <text x={sx((C.v(mid) + vb) / 2)} y={sy(C.u(mid) / 2)} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--math)">∫ u dv</text>
          <text x={sx(C.v(mid) / 2)} y={sy((C.u(mid) + ub) / 2) + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--chem)">∫ v du</text>
          <text x={sx(vb) + 4} y={sy(0) - 6} fontSize="12" fill="var(--muted)">v</text>
          <text x={sx(0) + 6} y={sy(ub) - 6} fontSize="12" fill="var(--muted)">u</text>
        </Panel>
      }
      controls={
        <>
          <Segmented label="Integral" value={id} options={(Object.keys(PARTS_CASES) as PartsCase[]).map((v) => ({ value: v, label: PARTS_CASES[v].label }))} onChange={(v) => { setId(v); setB(PARTS_CASES[v].b0); }} />
          <Slider label={<>Upper limit <Tex latex="b" /></>} value={b} min={C.bRange[0]} max={C.bRange[1]} step={0.01} onChange={setB} />
          <Note><Tex fit latex={`\\int_{${C.a}}^{${fmt(b, 2)}} ${C.integrand}\\,dx = \\Big[uv\\Big] - \\int v\\,du = ${fmt(R.uv, 3)} - ${fmt(R.I2, 3)} = ${fmt(R.I1, 3)}`} /></Note>
          <Note tone="muted">Plot the point (v, u) as x runs from {C.a} to b. The <span className="font-semibold text-math">purple</span> region under the curve is ∫u dv, the integral you want. The <span className="font-semibold text-chem">orange</span> region beside it is ∫v du, usually easier. Together they make the dashed rectangle, uv. Antiderivative: <Tex latex={C.ans} />.</Note>
        </>
      }
      readouts={[
        { label: "∫ u dv (purple)", value: fmt(R.I1, 4), emphasis: true },
        { label: "∫ v du (orange)", value: fmt(R.I2, 4) },
        { label: "Sum", value: fmt(R.I1 + R.I2, 4) },
        { label: "uv (rectangle)", value: fmt(R.uv, 4), emphasis: true },
      ]}
      assumptions={[
        "Integration by parts, ∫u dv = uv − ∫v du, comes from the Product Rule (uv)′ = u′v + uv′.",
        "In each example u and v both start at a value where uv = 0, so the two regions tile the whole rectangle with corners (0, 0) and (v(b), u(b)).",
        "Areas use the exact antiderivatives; the curve is drawn from 120 sample points.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Improper integrals: ∫ 1/xᵖ out to infinity or down to 0
// ---------------------------------------------------------------------------

/** ∫₁ᵇ x^(−p) dx. */
export const pIntegral = (p: number, b: number) => (Math.abs(p - 1) < 1e-12 ? Math.log(b) : (b ** (1 - p) - 1) / (1 - p));
/** ∫ₜ¹ x^(−p) dx. */
export const pIntegralNear0 = (p: number, t: number) => (Math.abs(p - 1) < 1e-12 ? -Math.log(t) : (1 - t ** (1 - p)) / (1 - p));
export const pLimit = (p: number, mode: "infinity" | "zero") => (mode === "infinity" ? (p > 1 ? 1 / (p - 1) : Infinity) : p < 1 ? 1 / (1 - p) : Infinity);

export function ImproperIntegral({ params }: SimProps) {
  const initMode = str(params, "mode", "infinity", ["infinity", "zero"] as const);
  const [mode, setMode] = useState<"infinity" | "zero">(initMode);
  const [p, setP] = useState(num(params, "p", 2, 0.2, 3));
  const [e, setE] = useState(num(params, "e", 1, 0, 4));
  const inf = mode === "infinity";
  const lim = inf ? 10 ** e : 10 ** -e;
  const I = inf ? pIntegral(p, lim) : pIntegralNear0(p, lim);
  const L = pLimit(p, mode);
  const f = (x: number) => x ** -p;
  const H1 = 230, H2 = 170;
  const xr: [number, number] = inf ? [0, 12] : [0, 1.2];
  const yr: [number, number] = inf ? [-0.15, 1.6] : [-1, 12];
  const s1 = makeScales(xr, yr, H1);
  const shadeEnd = inf ? Math.min(lim, 12) : 1, shadeStart = inf ? 1 : Math.max(lim, 0.002);
  const curveStart = inf ? 0.4 : 0.002;
  const iTop = Number.isFinite(L) ? Math.max(L * 1.25, 1) : Math.max(I * 1.2, 2);
  const s2 = makeScales([0, 4], [0, iTop], H2);
  const Ie = (k: number) => (inf ? pIntegral(p, 10 ** k) : pIntegralNear0(p, 10 ** -k));
  const big = (v: number) => (v >= 1e4 ? v.toExponential(2) : v < 1e-3 ? v.toExponential(1) : fmt(v, 4));
  return (
    <SimShell
      subject="mathematics"
      title="Improper integrals"
      onReset={() => { setMode(initMode); setP(num(params, "p", 2, 0.2, 3)); setE(num(params, "e", 1, 0, 4)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={xr} yr={yr} h={H1} title={<Tex latex={inf ? `\\int_1^{${big(lim)}} \\frac{dx}{x^{${fmt(p, 2)}}}` : `\\int_{${big(lim)}}^{1} \\frac{dx}{x^{${fmt(p, 2)}}}`} />}
            label={`Graph of 1/x^${fmt(p, 2)} with the area from ${inf ? `1 to ${big(lim)}` : `${big(lim)} to 1`} shaded: ${big(I)}.`}>
            <polygon points={between(f, () => 0, shadeStart, shadeEnd, s1, 200)} fill="var(--math)" opacity={0.28} />
            <path d={fnPath(f, curveStart, xr[1], s1.sx, s1.sy, yr, 400)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            {inf && lim > 12 && <text x={W - 8} y={s1.sy(0) - 10} textAnchor="end" fontSize="12" fill="var(--muted)">shading continues to x = {big(lim)} →</text>}
          </Panel>
          <Panel xr={[0, 4]} yr={[0, iTop]} h={H2} xStep={1} title={<span className="text-xs">Area so far against {inf ? "log₁₀ b" : "−log₁₀ t"}</span>}
            label={`Area as the ${inf ? "upper limit grows" : "lower limit shrinks toward 0"}; ${Number.isFinite(L) ? `it levels off at ${fmt(L, 4)}` : "it grows without bound"}.`}>
            {Number.isFinite(L) && <line x1={0} x2={W} y1={s2.sy(L)} y2={s2.sy(L)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />}
            <path d={fnPath(Ie, 0, 4, s2.sx, s2.sy, [0, iTop])} stroke="var(--physics)" strokeWidth={3} fill="none" />
            <circle cx={s2.sx(e)} cy={s2.sy(Math.min(I, iTop * 1.05))} r={6} fill="var(--chem)" />
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Improper because" value={mode} options={[{ value: "infinity", label: "Upper limit → ∞" }, { value: "zero", label: "Asymptote at 0" }]} onChange={setMode} />
          <Slider label={<>Power <Tex latex="p" /></>} value={p} min={0.2} max={3} step={0.05} onChange={setP} />
          <Slider label={inf ? "Upper limit b" : "Lower limit t"} value={e} min={0} max={4} step={0.05} format={() => big(lim)} onChange={setE} />
          <p className={Number.isFinite(L) ? "text-sm font-semibold text-success" : "text-sm font-semibold text-chem"}>{Number.isFinite(L) ? `Converges to ${fmt(L, 4)}` : "Diverges"} ({inf ? "converges exactly when p > 1" : "converges exactly when p < 1"}).</p>
        </>
      }
      readouts={[
        { label: inf ? "b" : "t", value: big(lim) },
        { label: "Area so far", value: big(I), emphasis: true },
        { label: "Limit", value: Number.isFinite(L) ? fmt(L, 4) : "∞ (diverges)", emphasis: true },
      ]}
      assumptions={[
        "An improper integral is the limit of ordinary integrals: ∫₁^∞ = lim(b→∞) ∫₁ᵇ and ∫₀¹ = lim(t→0⁺) ∫ₜ¹.",
        "Areas are exact: ∫ x^(−p) dx = x^(1−p)/(1 − p) for p ≠ 1, and ln x for p = 1.",
        "p = 1 is the boundary case: 1/x diverges both ways, though very slowly (like ln b).",
      ]}
    />
  );
}
