// Group m4 calculus simulations: families of solutions of separable
// differential equations (general vs particular, verification, domain) and
// differential-equation models (growth, cooling, logistic, draining).

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Check, clamp, fnPath, makeScales, Note, Panel, PlayPause, str } from "./m4-common";

// ---------------------------------------------------------------------------
// Solution families
// ---------------------------------------------------------------------------

export interface FamDef {
  label: string; tex: string; f: (x: number, y: number) => number;
  general: string; xr: [number, number]; yr: [number, number]; x0: number; y0: number;
  /** Constant(s) for the solution through (x0, y0). */
  solve: (x0: number, y0: number) => number;
  y: (x: number, C: number, s: number) => number;
  /** Interval containing x0 on which the particular solution exists. */
  domain: (C: number, x0: number) => [number, number];
  formula: (C: number, s: number) => string;
  familyC: number[];
  wrong: { tex: string; y: (x: number, C: number) => number; solve: (x0: number, y0: number) => number };
}

const sgnOf = (v: number) => (v < 0 ? -1 : 1);
const sqrtDomain = (a: number, K: number, x0: number): [number, number] => {
  if (K > 0) return [-Infinity, Infinity];
  const r = Math.sqrt(-K / a);
  return x0 > 0 ? [r, Infinity] : [-Infinity, -r];
};

export const FAMILIES: Record<string, FamDef> = {
  ky: {
    label: "y′ = 3y", tex: "\\frac{dy}{dx} = 3y", f: (_x, y) => 3 * y, general: "y = Ce^{3x}", xr: [-1.6, 1], yr: [-6, 6], x0: 0, y0: 2,
    solve: (x0, y0) => y0 * Math.exp(-3 * x0), y: (x, C) => C * Math.exp(3 * x), domain: () => [-Infinity, Infinity],
    formula: (C) => `y = ${fmt(C, 3)}e^{3x}`, familyC: [-2, -1, -0.5, -0.2, 0.2, 0.5, 1, 2],
    wrong: { tex: "y = e^{3x} + C", y: (x, C) => Math.exp(3 * x) + C, solve: (x0, y0) => y0 - Math.exp(3 * x0) },
  },
  xy: {
    label: "y′ = xy", tex: "\\frac{dy}{dx} = xy", f: (x, y) => x * y, general: "y = Ce^{x^2/2}", xr: [-2.4, 2.4], yr: [-25, 25], x0: 0, y0: 3,
    solve: (x0, y0) => y0 * Math.exp(-(x0 * x0) / 2), y: (x, C) => C * Math.exp((x * x) / 2), domain: () => [-Infinity, Infinity],
    formula: (C) => `y = ${fmt(C, 3)}e^{x^2/2}`, familyC: [-6, -3, -1, 1, 3, 6],
    wrong: { tex: "y = Ce^{x^2}", y: (x, C) => C * Math.exp(x * x), solve: (x0, y0) => y0 * Math.exp(-x0 * x0) },
  },
  xovery: {
    label: "y′ = x/y", tex: "\\frac{dy}{dx} = \\frac{x}{y}", f: (x, y) => x / y, general: "y^2 = x^2 + K", xr: [-4, 4], yr: [-4, 4], x0: 0, y0: 1,
    solve: (x0, y0) => y0 * y0 - x0 * x0, y: (x, K, s) => s * Math.sqrt(x * x + K), domain: (K, x0) => sqrtDomain(1, K, x0),
    formula: (K, s) => `y = ${s < 0 ? "-" : ""}\\sqrt{x^2 ${K < 0 ? "-" : "+"} ${fmt(Math.abs(K), 3)}}`, familyC: [-4, -1, 1, 4],
    wrong: { tex: "y = x + C", y: (x, C) => x + C, solve: (x0, y0) => y0 - x0 },
  },
  twoxovery: {
    label: "y′ = 2x/y", tex: "\\frac{dy}{dx} = \\frac{2x}{y}", f: (x, y) => (2 * x) / y, general: "y^2 = 2x^2 + K", xr: [-4, 4], yr: [-5, 5], x0: 0, y0: -2,
    solve: (x0, y0) => y0 * y0 - 2 * x0 * x0, y: (x, K, s) => s * Math.sqrt(2 * x * x + K), domain: (K, x0) => sqrtDomain(2, K, x0),
    formula: (K, s) => `y = ${s < 0 ? "-" : ""}\\sqrt{2x^2 ${K < 0 ? "-" : "+"} ${fmt(Math.abs(K), 3)}}`, familyC: [-4, -1, 1, 4],
    wrong: { tex: "y = x^2 + C", y: (x, C) => x * x + C, solve: (x0, y0) => y0 - x0 * x0 },
  },
  ysq: {
    label: "y′ = y²", tex: "\\frac{dy}{dx} = y^2", f: (_x, y) => y * y, general: "y = -\\frac{1}{x + C}", xr: [-3, 3], yr: [-5, 5], x0: 0, y0: 1,
    solve: (x0, y0) => -1 / y0 - x0, y: (x, C) => -1 / (x + C), domain: (C, x0) => (x0 > -C ? [-C, Infinity] : [-Infinity, -C]),
    formula: (C) => `y = -\\dfrac{1}{x ${C < 0 ? "-" : "+"} ${fmt(Math.abs(C), 3)}}`, familyC: [-2, -1, 0, 1, 2],
    wrong: { tex: "y = \\frac{1}{x + C}", y: (x, C) => 1 / (x + C), solve: (x0, y0) => 1 / y0 - x0 },
  },
};

/** Largest |y′ − f(x, y)| along a candidate curve (numerical derivative). */
export function residual(F: FamDef, yfn: (x: number) => number, lo: number, hi: number) {
  let m = 0;
  for (let i = 1; i < 60; i++) {
    const x = lo + ((hi - lo) * i) / 60, y = yfn(x);
    if (!Number.isFinite(y) || Math.abs(y) > 1e3) continue;
    const h = 1e-5 * Math.max(1, Math.abs(x));
    const d = (yfn(x + h) - yfn(x - h)) / (2 * h);
    if (Number.isFinite(d)) m = Math.max(m, Math.abs(d - F.f(x, y)) / Math.max(1, Math.abs(d)));
  }
  return m;
}

export function SolutionFamily({ params }: SimProps) {
  const init = typeof params?.case === "string" && FAMILIES[params.case] ? params.case : "xy";
  const [id, setId] = useState(init);
  const F = FAMILIES[id];
  const [x00, setX0] = useState(num(params, "x0", F.x0, -4, 4));
  const [y00, setY0] = useState(num(params, "y0", F.y0, -25, 25));
  const [wrongOn, setWrong] = useState(params?.wrong === true);
  const x0 = clamp(x00, F.xr[0] * 0.9, F.xr[1] * 0.9);
  let y0 = clamp(y00, F.yr[0] * 0.9, F.yr[1] * 0.9);
  if (Math.abs(y0) < 0.05 && id !== "ky" && id !== "xy") y0 = 0.25; // the slope is undefined (or the formula degenerate) on y = 0
  const C = F.solve(x0, y0), s = sgnOf(y0);
  const dom = F.domain(C, x0);
  const lo = Math.max(F.xr[0], dom[0] + 1e-3), hi = Math.min(F.xr[1], dom[1] - 1e-3);
  const H = 360;
  const sc = makeScales(F.xr, F.yr, H);
  const segs: ReactNode[] = [];
  for (let i = 0; i < 17; i++) for (let j = 0; j < 13; j++) {
    const gx = F.xr[0] + ((i + 0.5) * (F.xr[1] - F.xr[0])) / 17, gy = F.yr[0] + ((j + 0.5) * (F.yr[1] - F.yr[0])) / 13;
    const m = F.f(gx, gy);
    if (!Number.isFinite(m)) continue;
    const dys = (m * (sc.sx(1) - sc.sx(0))) / (sc.sy(0) - sc.sy(1));
    const len = Math.hypot(1, dys), ux = 8 / len, uy = (8 * dys) / len;
    segs.push(<line key={`${i},${j}`} x1={sc.sx(gx) - ux} y1={sc.sy(gy) + uy} x2={sc.sx(gx) + ux} y2={sc.sy(gy) - uy} stroke="var(--muted)" strokeWidth={1.3} strokeLinecap="round" />);
  }
  const famPath = (c: number, sg: number) => {
    // draw each branch (both signs for square-root families) on its own domain pieces
    const d = F.domain(c, 1), d2 = F.domain(c, -1);
    const pieces: [number, number][] = d[0] === -Infinity && d[1] === Infinity ? [[F.xr[0], F.xr[1]]] : [[Math.max(F.xr[0], d[0] + 1e-3), Math.min(F.xr[1], d[1] - 1e-3)], [Math.max(F.xr[0], d2[0] + 1e-3), Math.min(F.xr[1], d2[1] - 1e-3)]];
    return pieces.filter(([a, b]) => b > a).map(([a, b]) => fnPath((x) => F.y(x, c, sg), a, b, sc.sx, sc.sy, F.yr, 200)).join("");
  };
  const signs = id === "xovery" || id === "twoxovery" ? [1, -1] : [1];
  const wC = F.wrong.solve(x0, y0);
  const resid = residual(F, (x) => F.y(x, C, s), lo, hi);
  const wResid = residual(F, (x) => F.wrong.y(x, wC), F.xr[0], F.xr[1]);
  const domText = dom[0] === -Infinity && dom[1] === Infinity ? "all real x" : dom[0] === -Infinity ? `x < ${fmt(dom[1], 3)}` : `x > ${fmt(dom[0], 3)}`;
  return (
    <SimShell
      subject="mathematics"
      title="General and particular solutions"
      onReset={() => { setId(init); setX0(num(params, "x0", FAMILIES[init].x0, -4, 4)); setY0(num(params, "y0", FAMILIES[init].y0, -25, 25)); setWrong(params?.wrong === true); }}
      visual={
        <Panel xr={F.xr} yr={F.yr} h={H} title={<Tex latex={`${F.tex},\\quad ${F.general}`} />}
          label={`Slope field of ${F.label} with several general solutions (faint) and the particular solution through (${fmt(x0, 2)}, ${fmt(y0, 2)}), valid for ${domText}.${wrongOn ? " A wrong candidate is shown dashed in red; it does not follow the slope segments." : ""}`}>
          {segs}
          {F.familyC.flatMap((c) => signs.map((sg) => <path key={`${c},${sg}`} d={famPath(c, sg)} stroke="var(--physics)" strokeWidth={1.2} opacity={0.45} fill="none" />))}
          <path d={fnPath((x) => F.y(x, C, s), lo, hi, sc.sx, sc.sy, F.yr, 400)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          {Number.isFinite(dom[0]) && dom[0] > F.xr[0] && <line x1={sc.sx(dom[0])} x2={sc.sx(dom[0])} y1={0} y2={H} stroke="var(--chem)" strokeDasharray="5 4" />}
          {Number.isFinite(dom[1]) && dom[1] < F.xr[1] && <line x1={sc.sx(dom[1])} x2={sc.sx(dom[1])} y1={0} y2={H} stroke="var(--chem)" strokeDasharray="5 4" />}
          {wrongOn && <path d={fnPath((x) => F.wrong.y(x, wC), F.xr[0], F.xr[1], sc.sx, sc.sy, F.yr, 300)} stroke="var(--danger)" strokeWidth={2.5} strokeDasharray="8 5" fill="none" />}
          <circle cx={sc.sx(x0)} cy={sc.sy(y0)} r={7} fill="var(--chem)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Equation" value={id} options={Object.keys(FAMILIES).map((k) => ({ value: k, label: FAMILIES[k].label }))} onChange={(k) => { setId(k); setX0(FAMILIES[k].x0); setY0(FAMILIES[k].y0); }} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={<>Initial <Tex latex="x_0" /></>} value={x0} min={F.xr[0] * 0.9} max={F.xr[1] * 0.9} step={0.05} onChange={setX0} />
            <Slider label={<>Initial <Tex latex="y_0" /></>} value={y0} min={F.yr[0] * 0.9} max={F.yr[1] * 0.9} step={(F.yr[1] - F.yr[0]) / 200} onChange={setY0} />
          </div>
          <Check checked={wrongOn} onChange={setWrong}>Test a wrong candidate: <Tex latex={F.wrong.tex} /></Check>
          <Note><Tex fit latex={`\\text{Particular solution: } ${F.formula(C, s)}`} /></Note>
          <Note tone="muted">The faint curves are other members of the general solution; the initial condition (orange dot) picks one. Orange dashed lines mark where the particular solution stops existing.</Note>
        </>
      }
      readouts={[
        { label: id === "xovery" || id === "twoxovery" ? "Constant K" : "Constant C", value: fmt(C, 4), emphasis: true },
        { label: "Valid for", value: domText },
        { label: "Slope at (x₀, y₀)", value: fmt(F.f(x0, y0), 4) },
        { label: "Check: max |y′ − f(x, y)|", value: resid < 1e-6 ? "0 (it solves the equation)" : resid.toExponential(1) },
        ...(wrongOn ? [{ label: "Wrong candidate mismatch", value: fmt(wResid, 3) }] : []),
      ]}
      assumptions={[
        "Each family comes from separating variables and integrating; the constant is found from the initial condition.",
        "Verification substitutes the curve into the equation: the check measures y′ − f(x, y) at 60 points (relative size), using a numerical derivative.",
        "For square-root families the sign of y₀ picks the branch, and the solution lives only on the interval containing x₀ where it is defined.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Differential-equation models
// ---------------------------------------------------------------------------

export type ModelCase = "growth" | "cooling" | "logistic" | "torricelli";
export interface ModelP { k: number; y0: number; extra: number }
export const MODELS: Record<ModelCase, { label: string; tex: (p: ModelP) => string; rate: (y: number, p: ModelP) => number; sol: (t: number, p: ModelP) => number; T: number; kRange: [number, number, number]; k0: number; y0Range: [number, number]; y00: number; extraRange?: [number, number]; extra0?: number; extraLabel?: string; yLabel: string; unit: string; tUnit: string; key: (p: ModelP) => { label: string; value: string } }> = {
  growth: {
    label: "Growth / decay", tex: (p) => `\\frac{dP}{dt} = ${fmt(p.k, 2)}P`, rate: (y, p) => p.k * y, sol: (t, p) => p.y0 * Math.exp(p.k * t), T: 20,
    kRange: [-0.4, 0.4, 0.01], k0: 0.1, y0Range: [10, 200], y00: 50, yLabel: "P", unit: "", tUnit: "yr",
    key: (p) => ({ label: p.k >= 0 ? "Doubling time ln 2 / k" : "Half-life ln 2 / |k|", value: Math.abs(p.k) < 1e-9 ? "—" : `${fmt(Math.LN2 / Math.abs(p.k), 2)} yr` }),
  },
  cooling: {
    label: "Newton's cooling", tex: (p) => `\\frac{dT}{dt} = -${fmt(p.k, 2)}(T - ${fmt(p.extra, 0)})`, rate: (y, p) => -p.k * (y - p.extra), sol: (t, p) => p.extra + (p.y0 - p.extra) * Math.exp(-p.k * t), T: 30,
    kRange: [0.02, 0.5, 0.01], k0: 0.1, y0Range: [0, 100], y00: 90, extraRange: [-10, 40], extra0: 20, extraLabel: "Room temperature", yLabel: "T", unit: " °C", tUnit: "min",
    key: (p) => ({ label: "Halfway to room temp.", value: `${fmt(Math.LN2 / p.k, 2)} min` }),
  },
  logistic: {
    label: "Logistic", tex: (p) => `\\frac{dP}{dt} = ${fmt(p.k, 2)}P\\left(1 - \\frac{P}{${fmt(p.extra, 0)}}\\right)`, rate: (y, p) => p.k * y * (1 - y / p.extra),
    sol: (t, p) => p.extra / (1 + ((p.extra - p.y0) / p.y0) * Math.exp(-p.k * t)), T: 20,
    kRange: [0.1, 1.5, 0.05], k0: 0.6, y0Range: [1, 250], y00: 10, extraRange: [50, 200], extra0: 150, extraLabel: "Carrying capacity M", yLabel: "P", unit: "", tUnit: "yr",
    key: (p) => (p.y0 < p.extra / 2 ? { label: "Fastest growth (P = M/2) at", value: `t = ${fmt(Math.log((p.extra - p.y0) / p.y0) / p.k, 2)} yr` } : { label: "Fastest growth", value: "already past P = M/2" }),
  },
  torricelli: {
    label: "Draining tank", tex: (p) => `\\frac{dh}{dt} = -${fmt(p.k, 2)}\\sqrt{h}`, rate: (y, p) => -p.k * Math.sqrt(Math.max(0, y)),
    sol: (t, p) => { const r = Math.sqrt(p.y0) - (p.k * t) / 2; return r > 0 ? r * r : 0; }, T: 20,
    kRange: [0.1, 1, 0.05], k0: 0.3, y0Range: [1, 9], y00: 9, yLabel: "h", unit: " m", tUnit: "min",
    key: (p) => ({ label: "Empty at", value: `t = ${fmt((2 * Math.sqrt(p.y0)) / p.k, 2)} min` }),
  },
};

export function DeModels({ params }: SimProps) {
  const init = str(params, "model", "logistic", Object.keys(MODELS) as ModelCase[]);
  const [id, setId] = useState<ModelCase>(init);
  const M = MODELS[id];
  const [k, setK] = useState(num(params, "k", M.k0, M.kRange[0], M.kRange[1]));
  const [y0, setY0] = useState(num(params, "y0", M.y00, M.y0Range[0], M.y0Range[1]));
  const [extra, setExtra] = useState(num(params, "extra", M.extra0 ?? 0, -10, 200));
  const [t0, setT] = useState(num(params, "t", 0, 0, 30));
  const [running, setRunning] = useState(false);
  const t = clamp(t0, 0, M.T);
  useAnimation(running, (dt) => setT((x) => { const n = Math.min(M.T, x + (dt * M.T) / 10); if (n >= M.T) setRunning(false); return n; }));
  const p: ModelP = { k: clamp(k, M.kRange[0], M.kRange[1]), y0: clamp(y0, M.y0Range[0], M.y0Range[1]), extra: M.extraRange ? clamp(extra, M.extraRange[0], M.extraRange[1]) : 0 };
  const y = M.sol(t, p), r = M.rate(y, p);
  const ys = Array.from({ length: 121 }, (_, i) => M.sol((M.T * i) / 120, p));
  const yMax = Math.max(...ys, p.y0, id === "logistic" ? p.extra : 0, id === "cooling" ? p.extra : 0) * 1.12 + 1;
  const yMin = Math.min(0, ...ys, id === "cooling" ? p.extra : 0) - 1;
  const yr: [number, number] = [yMin, yMax];
  const H1 = 220, H2 = 180;
  const s1 = makeScales([0, M.T], yr, H1);
  const rates = Array.from({ length: 121 }, (_, i) => M.rate(yr[0] + ((yr[1] - yr[0]) * i) / 120, p));
  const rr: [number, number] = [Math.min(0, ...rates) * 1.15 - 0.1, Math.max(0, ...rates) * 1.15 + 0.1];
  const s2 = makeScales(yr, rr, H2);
  const pick = (v: ModelCase) => { setId(v); setK(MODELS[v].k0); setY0(MODELS[v].y00); setExtra(MODELS[v].extra0 ?? 0); setT(0); setRunning(false); };
  const key = M.key(p);
  return (
    <SimShell
      subject="mathematics"
      title="Modeling with differential equations"
      onReset={() => { pick(init); setK(num(params, "k", MODELS[init].k0, MODELS[init].kRange[0], MODELS[init].kRange[1])); setY0(num(params, "y0", MODELS[init].y00, MODELS[init].y0Range[0], MODELS[init].y0Range[1])); setExtra(num(params, "extra", MODELS[init].extra0 ?? 0, -10, 200)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={[0, M.T]} yr={yr} h={H1} title={<Tex latex={M.tex(p)} />} label={`Solution ${M.yLabel}(t) of the ${M.label} model; at t = ${fmt(t, 2)} ${M.tUnit}, ${M.yLabel} = ${fmt(y, 2)} and changes at ${fmt(r, 3)} per ${M.tUnit}.`}>
            {id === "logistic" && <line x1={0} x2={s1.sx(M.T)} y1={s1.sy(p.extra)} y2={s1.sy(p.extra)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />}
            {id === "cooling" && <line x1={0} x2={s1.sx(M.T)} y1={s1.sy(p.extra)} y2={s1.sy(p.extra)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />}
            <path d={fnPath((s) => M.sol(s, p), 0, M.T, s1.sx, s1.sy, yr)} stroke="var(--math)" strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6} fill="none" />
            <path d={fnPath((s) => M.sol(s, p), 0, t, s1.sx, s1.sy, yr)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            <path d={fnPath((s) => y + r * (s - t), Math.max(0, t - M.T * 0.12), Math.min(M.T, t + M.T * 0.12), s1.sx, s1.sy, yr, 2)} stroke="var(--chem)" strokeWidth={2.5} fill="none" />
            <circle cx={s1.sx(t)} cy={s1.sy(y)} r={6} fill="var(--chem)" />
          </Panel>
          <Panel xr={yr} yr={rr} h={H2} title={<span className="text-xs">The equation itself: rate {`d${M.yLabel}/dt`} against {M.yLabel}</span>} label={`Graph of the rate as a function of ${M.yLabel}; the current state is at ${M.yLabel} = ${fmt(y, 2)}, rate ${fmt(r, 3)}.`}>
            <path d={fnPath((v) => M.rate(v, p), yr[0], yr[1], s2.sx, s2.sy, rr, 240)} stroke="var(--physics)" strokeWidth={3} fill="none" />
            <circle cx={s2.sx(y)} cy={s2.sy(r)} r={6} fill="var(--chem)" />
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Model" value={id} options={(Object.keys(MODELS) as ModelCase[]).map((v) => ({ value: v, label: MODELS[v].label }))} onChange={pick} />
          <Slider label={<>Rate constant <Tex latex="k" /></>} value={p.k} min={M.kRange[0]} max={M.kRange[1]} step={M.kRange[2]} unit={`per ${M.tUnit}`} onChange={setK} />
          <Slider label={`Starting ${M.yLabel}`} value={p.y0} min={M.y0Range[0]} max={M.y0Range[1]} step={(M.y0Range[1] - M.y0Range[0]) / 100} onChange={setY0} />
          {M.extraRange && <Slider label={M.extraLabel!} value={p.extra} min={M.extraRange[0]} max={M.extraRange[1]} step={1} onChange={setExtra} />}
          <Slider label={<>Time <Tex latex="t" /></>} value={t} min={0} max={M.T} step={M.T / 400} unit={M.tUnit} onChange={(v) => { setT(v); setRunning(false); }} />
          <PlayPause running={running} onToggle={() => { if (!running && t >= M.T) setT(0); setRunning((x) => !x); }} />
          <Note tone="muted">The orange segment on the top graph has the slope the equation gives at the current value. The lower graph is the equation's right-hand side: where it is positive the quantity grows, where it is 0 the quantity stays put.</Note>
        </>
      }
      readouts={[
        { label: `${M.yLabel}(t)`, value: `${fmt(y, 3)}${M.unit}`, emphasis: true },
        { label: `d${M.yLabel}/dt`, value: `${fmt(r, 3)} per ${M.tUnit}` },
        { label: key.label, value: key.value },
      ]}
      assumptions={[
        "Each curve is the exact solution: P₀e^(kt); T_room + (T₀ − T_room)e^(−kt); M/(1 + ((M − P₀)/P₀)e^(−kt)); h = (√h₀ − kt/2)² until the tank is empty.",
        "In each model the rate depends on the current amount; k carries units of 1/time (for the draining tank, m^(1/2) per minute).",
        "Logistic growth is fastest at P = M/2, where the rate kP(1 − P/M) peaks at kM/4.",
      ]}
    />
  );
}
