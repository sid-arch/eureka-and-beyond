// Group m4 calculus simulations: continuity, the IVT, the Squeeze Theorem,
// limits at infinity and L'Hospital's Rule.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Check, fnPath, makeScales, Note, Panel, roots, str, W } from "./m4-common";

// ---------------------------------------------------------------------------
// Continuity (and differentiability) of piecewise functions
// ---------------------------------------------------------------------------

export type ContCase = "piecewise" | "differentiable" | "removable" | "sinc" | "jump" | "infinite";
export interface ContParams { k: number; a: number; b: number; defined: boolean }
interface ContDef {
  label: string; c: number; xr: [number, number]; yr: [number, number];
  left: (x: number, p: ContParams) => number; right: (x: number, p: ContParams) => number;
  value: (p: ContParams) => number | null; leftLim: (p: ContParams) => number; rightLim: (p: ContParams) => number;
  slopeL?: (p: ContParams) => number; slopeR?: (p: ContParams) => number;
  tex: (p: ContParams) => string; kRange?: [number, number, number]; canUndefine?: boolean; note: string;
}

export const CONT_CASES: Record<ContCase, ContDef> = {
  piecewise: {
    label: "Find k", c: 2, xr: [-1, 4], yr: [-4, 12],
    left: (x, p) => p.k * x + 1, right: (x) => x * x, value: () => 4, leftLim: (p) => 2 * p.k + 1, rightLim: () => 4,
    tex: (p) => `f(x) = \\begin{cases} ${fmt(p.k, 2)}x + 1 & x < 2 \\\\ x^2 & x \\ge 2 \\end{cases}`, kRange: [-2, 4, 0.1],
    note: "The pieces must meet at x = 2: 2k + 1 = 4 gives k = 1.5.",
  },
  differentiable: {
    label: "Smooth join", c: 1, xr: [-1, 3], yr: [-2, 8],
    left: (x) => x * x, right: (x, p) => p.a * x + p.b, value: () => 1, leftLim: () => 1, rightLim: (p) => p.a + p.b,
    slopeL: () => 2, slopeR: (p) => p.a,
    tex: (p) => `f(x) = \\begin{cases} x^2 & x \\le 1 \\\\ ${fmt(p.a, 2)}x ${p.b < 0 ? "-" : "+"} ${fmt(Math.abs(p.b), 2)} & x > 1 \\end{cases}`,
    note: "Continuity needs a + b = 1; differentiability also needs the slopes to match, a = 2, so b = −1.",
  },
  removable: {
    label: "Hole", c: 3, xr: [0, 6], yr: [-1, 10],
    left: (x) => x + 3, right: (x) => x + 3, value: (p) => (p.defined ? p.k : null), leftLim: () => 6, rightLim: () => 6,
    tex: (p) => `g(x) = \\dfrac{x^2 - 9}{x - 3},\\quad g(3) = ${p.defined ? fmt(p.k, 2) : "\\text{undefined}"}`, kRange: [0, 10, 0.5], canUndefine: true,
    note: "The limit at 3 is 6, so defining g(3) = 6 removes the discontinuity.",
  },
  sinc: {
    label: "sin x / x", c: 0, xr: [-8, 8], yr: [-0.5, 1.6],
    left: (x) => Math.sin(x) / x, right: (x) => Math.sin(x) / x, value: (p) => (p.defined ? p.k : null), leftLim: () => 1, rightLim: () => 1,
    tex: (p) => `f(x) = \\dfrac{\\sin x}{x},\\quad f(0) = ${p.defined ? fmt(p.k, 2) : "\\text{undefined}"}`, kRange: [0, 1.5, 0.1], canUndefine: true,
    note: "The limit at 0 is 1, so defining f(0) = 1 makes the function continuous everywhere.",
  },
  jump: {
    label: "Jump", c: 1, xr: [-1, 3], yr: [-2, 4],
    left: (x) => x + 1, right: (x) => x - 1, value: (p) => p.k, leftLim: () => 2, rightLim: () => 0,
    tex: (p) => `f(x) = \\begin{cases} x + 1 & x < 1 \\\\ ${fmt(p.k, 2)} & x = 1 \\\\ x - 1 & x > 1 \\end{cases}`, kRange: [-1, 3, 0.5],
    note: "The one-sided limits are 2 and 0. No single value of f(1) can match both: the discontinuity is not removable.",
  },
  infinite: {
    label: "Asymptote", c: 2, xr: [0, 4], yr: [-1, 12],
    left: (x) => 1 / ((x - 2) ** 2), right: (x) => 1 / ((x - 2) ** 2), value: (p) => p.k, leftLim: () => Infinity, rightLim: () => Infinity,
    tex: (p) => `f(x) = \\dfrac{1}{(x - 2)^2},\\quad f(2) = ${fmt(p.k, 2)}`, kRange: [0, 10, 0.5],
    note: "f grows without bound near 2. No value of f(2) can fix an infinite discontinuity.",
  },
};

const close = (u: number, v: number) => Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) < 1e-9;

/** The three-part continuity check (and the slope check for the smooth-join case). */
export function continuityReport(id: ContCase, p: ContParams) {
  const C = CONT_CASES[id];
  const value = C.value(p), left = C.leftLim(p), right = C.rightLim(p);
  const limitExists = close(left, right);
  const limit = limitExists ? left : null;
  const continuous = value !== null && limit !== null && close(value, limit);
  const failing = value === null ? 1 : !limitExists ? 2 : !continuous ? 3 : 0;
  const slopeL = C.slopeL?.(p), slopeR = C.slopeR?.(p);
  const differentiable = continuous && slopeL !== undefined && slopeR !== undefined && close(slopeL, slopeR);
  return { value, left, right, limit, continuous, failing, slopeL, slopeR, differentiable };
}

const limStr = (v: number) => (v === Infinity ? "+∞" : v === -Infinity ? "−∞" : fmt(v, 3));

export function ContinuityLab({ params }: SimProps) {
  const init = str(params, "case", "piecewise", Object.keys(CONT_CASES) as ContCase[]);
  const [id, setId] = useState<ContCase>(init);
  const C = CONT_CASES[id];
  const initK = num(params, "k", id === "piecewise" ? 0.5 : id === "removable" ? 4 : id === "sinc" ? 0.5 : id === "jump" ? 1 : 3, -10, 10);
  const [k, setK] = useState(initK);
  const [a, setA] = useState(num(params, "a", 1, -2, 5));
  const [b, setB] = useState(num(params, "b", 0, -4, 3));
  const [defined, setDefined] = useState(params?.defined !== false);
  const P: ContParams = { k, a, b, defined };
  const R = continuityReport(id, P);
  const H = 300;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const clampY = (y: number) => Math.max(C.yr[0] - 0.5, Math.min(C.yr[1] + 0.5, y));
  const eps = (C.xr[1] - C.xr[0]) * 1e-3;
  const conds = [
    { ok: R.value !== null, text: R.value !== null ? `f(${C.c}) is defined: f(${C.c}) = ${fmt(R.value, 3)}` : `f(${C.c}) is not defined` },
    { ok: R.limit !== null, text: R.limit !== null ? `the limit exists: ${limStr(R.limit)}` : `the limit does not exist (left ${limStr(R.left)}, right ${limStr(R.right)})` },
    { ok: R.continuous, text: R.continuous ? "the limit equals the value" : "the limit and the value are not equal" },
  ];
  const leftEnd = clampY(R.left), rightEnd = clampY(R.right);
  const tangentLen = (C.xr[1] - C.xr[0]) * 0.18;
  const pick = (v: ContCase) => {
    setId(v); setDefined(true);
    setK(v === "piecewise" ? 0.5 : v === "removable" ? 4 : v === "sinc" ? 0.5 : v === "jump" ? 1 : 3);
    setA(1); setB(0);
  };
  return (
    <SimShell
      subject="mathematics"
      title="Continuity at a point"
      onReset={() => { setId(init); setK(initK); setA(num(params, "a", 1, -2, 5)); setB(num(params, "b", 0, -4, 3)); setDefined(params?.defined !== false); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={C.tex(P)} />}
          label={`Graph of a function near x = ${C.c}. Left-hand limit ${limStr(R.left)}, right-hand limit ${limStr(R.right)}, value ${R.value === null ? "undefined" : fmt(R.value, 3)}. ${R.continuous ? "Continuous" : "Not continuous"} at x = ${C.c}.`}>
          <line x1={sx(C.c)} x2={sx(C.c)} y1={0} y2={H} stroke="var(--muted)" strokeDasharray="4 4" />
          <path d={fnPath((x) => C.left(x, P), C.xr[0], C.c - eps, sx, sy, C.yr)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <path d={fnPath((x) => C.right(x, P), C.c + eps, C.xr[1], sx, sy, C.yr)} stroke="var(--physics)" strokeWidth={3.5} fill="none" />
          {C.slopeL && (
            <>
              <line x1={sx(C.c - tangentLen)} y1={sy(R.left - R.slopeL! * tangentLen)} x2={sx(C.c)} y2={sy(R.left)} stroke="var(--math)" strokeWidth={2} strokeDasharray="6 4" />
              <line x1={sx(C.c)} y1={sy(R.right)} x2={sx(C.c + tangentLen)} y2={sy(R.right + R.slopeR! * tangentLen)} stroke="var(--physics)" strokeWidth={2} strokeDasharray="6 4" />
            </>
          )}
          {Number.isFinite(R.left) && !(R.value !== null && close(R.value, R.left)) && <circle cx={sx(C.c)} cy={sy(leftEnd)} r={6} fill="var(--surface)" stroke="var(--math)" strokeWidth={2.5} />}
          {Number.isFinite(R.right) && !close(R.right, R.left) && !(R.value !== null && close(R.value, R.right)) && <circle cx={sx(C.c)} cy={sy(rightEnd)} r={6} fill="var(--surface)" stroke="var(--physics)" strokeWidth={2.5} />}
          {R.value !== null && <circle cx={sx(C.c)} cy={sy(clampY(R.value))} r={6.5} fill={R.continuous ? "var(--success)" : "var(--chem)"} />}
          <text x={sx(C.c) + 6} y={H - 6} fontSize="12" fill="var(--muted)">x = {C.c}</text>
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(CONT_CASES) as ContCase[]).map((v) => ({ value: v, label: CONT_CASES[v].label }))} onChange={pick} />
          {id === "differentiable" ? (
            <>
              <Slider label={<>Slope <Tex latex="a" /> of the right piece</>} value={a} min={-2} max={5} step={0.5} onChange={setA} />
              <Slider label={<>Intercept <Tex latex="b" /></>} value={b} min={-4} max={3} step={0.5} onChange={setB} />
            </>
          ) : (
            <>
              {C.canUndefine && <Check checked={defined} onChange={setDefined}>Define a value at x = {C.c}</Check>}
              <Slider label={id === "piecewise" ? <>Constant <Tex latex="k" /></> : <>Value at <Tex latex={`x = ${C.c}`} /></>} value={k} min={C.kRange![0]} max={C.kRange![1]} step={C.kRange![2]} onChange={setK} disabled={C.canUndefine && !defined} />
            </>
          )}
          <ol className="space-y-1 text-sm">
            {conds.map((c, i) => (
              <li key={i} className="flex gap-2"><span className={c.ok ? "font-bold text-success" : "font-bold text-chem"}>{c.ok ? "Yes" : "No"}</span><span>{i + 1}. {c.text}</span></li>
            ))}
          </ol>
          <Note tone="muted">{C.note}</Note>
        </>
      }
      readouts={[
        { label: "Left limit", value: limStr(R.left) },
        { label: "Right limit", value: limStr(R.right) },
        { label: `f(${C.c})`, value: R.value === null ? "undefined" : fmt(R.value, 3) },
        { label: "Continuous?", value: R.continuous ? "yes" : "no", emphasis: true },
        ...(R.slopeL !== undefined ? [
          { label: "Slope from the left", value: fmt(R.slopeL, 3) },
          { label: "Slope from the right", value: fmt(R.slopeR!, 3) },
          { label: "Differentiable?", value: R.differentiable ? "yes" : "no", emphasis: true },
        ] : []),
      ]}
      assumptions={[
        "f is continuous at c when f(c) is defined, the two-sided limit exists, and the two are equal.",
        "An open circle is a point the graph approaches but does not include; the filled dot is the actual value f(c).",
        "For the smooth join, the dashed lines show the slope approaching x = 1 from each side: differentiable means the pieces meet and the slopes match.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Intermediate Value Theorem
// ---------------------------------------------------------------------------

export type IvtCase = "cubic" | "table" | "wavy" | "reciprocal";
export const IVT_CASES: Record<IvtCase, { label: string; tex: string; f: (x: number) => number; dom: [number, number]; yr: [number, number]; a: number; b: number; k: number; breakAt?: number }> = {
  cubic: { label: "x³ + x − 1", tex: "f(x) = x^3 + x - 1", f: (x) => x ** 3 + x - 1, dom: [-1, 2], yr: [-3.5, 4], a: 0, b: 1, k: 0 },
  table: { label: "Through 3, −1, 5", tex: "f(1) = 3,\\ f(2) = -1,\\ f(4) = 5", f: (x) => (7 * x * x - 33 * x + 35) / 3, dom: [0.5, 4.5], yr: [-2.5, 7], a: 1, b: 4, k: 0 },
  wavy: { label: "sin 2x + x/2", tex: "f(x) = \\sin 2x + \\tfrac{x}{2}", f: (x) => Math.sin(2 * x) + x / 2, dom: [0, 6], yr: [-1, 4.5], a: 0.5, b: 5, k: 1.5 },
  reciprocal: { label: "1/x", tex: "f(x) = \\tfrac{1}{x}", f: (x) => 1 / x, dom: [-2, 2], yr: [-4, 4], a: -1, b: 1, k: 0, breakAt: 0 },
};

/** Solutions of f(x) = k in [a, b] and whether the IVT guarantees one. */
export function ivtReport(id: IvtCase, a: number, b: number, k: number) {
  const C = IVT_CASES[id];
  const fa = C.f(a), fb = C.f(b);
  const continuous = C.breakAt === undefined || C.breakAt < a || C.breakAt > b;
  const between = k >= Math.min(fa, fb) - 1e-12 && k <= Math.max(fa, fb) + 1e-12;
  const sols = roots((x) => C.f(x) - k, a, b, 1200);
  return { fa, fb, continuous, between, guaranteed: continuous && between, sols };
}

export function IvtExplorer({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(IVT_CASES) as IvtCase[]);
  const [id, setId] = useState<IvtCase>(init);
  const C = IVT_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a, -5, 5));
  const [b0, setB] = useState(num(params, "b", C.b, -5, 5));
  const [k0, setK] = useState(num(params, "k", C.k, -5, 7));
  const a = Math.max(C.dom[0], Math.min(C.dom[1] - 0.1, a0));
  const b = Math.max(a + 0.1, Math.min(C.dom[1], b0));
  const k = Math.max(C.yr[0], Math.min(C.yr[1], k0));
  const R = ivtReport(id, a, b, k);
  const H = 300;
  const { sx, sy } = makeScales(C.dom, C.yr, H);
  const lo = Math.max(C.yr[0], Math.min(R.fa, R.fb)), hi = Math.min(C.yr[1], Math.max(R.fa, R.fb));
  const pick = (v: IvtCase) => { setId(v); setA(IVT_CASES[v].a); setB(IVT_CASES[v].b); setK(IVT_CASES[v].k); };
  const verdict = R.guaranteed ? "Guaranteed: f(c) = k for some c in (a, b)." : !R.continuous ? "Not guaranteed: f is not continuous on [a, b]." : "Not guaranteed: k is not between f(a) and f(b).";
  return (
    <SimShell
      subject="mathematics"
      title="The Intermediate Value Theorem"
      onReset={() => pick(init)}
      visual={
        <Panel xr={C.dom} yr={C.yr} h={H} title={<Tex latex={C.tex} />}
          label={`Graph of f on [${fmt(a)}, ${fmt(b)}] with the line y = ${fmt(k)}. f(a) = ${fmt(R.fa)}, f(b) = ${fmt(R.fb)}. ${R.sols.length} solution${R.sols.length === 1 ? "" : "s"} of f(x) = k in the interval. ${verdict}`}>
          {Number.isFinite(lo) && Number.isFinite(hi) && <rect x={sx(a)} width={sx(b) - sx(a)} y={sy(hi)} height={Math.max(0, sy(lo) - sy(hi))} fill={R.continuous ? "var(--success)" : "var(--chem)"} opacity={0.12} />}
          <path d={fnPath(C.f, C.dom[0], C.dom[1], sx, sy, C.yr, 400)} stroke="var(--math)" strokeWidth={1.5} opacity={0.4} fill="none" />
          <path d={fnPath(C.f, a, b, sx, sy, C.yr, 400)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <line x1={0} x2={W} y1={sy(k)} y2={sy(k)} stroke="var(--chem)" strokeWidth={2} strokeDasharray="7 5" />
          <text x={W - 6} y={sy(k) - 6} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--chem)">y = k</text>
          {[a, b].map((x, i) => <line key={i} x1={sx(x)} x2={sx(x)} y1={0} y2={H} stroke="var(--muted)" strokeDasharray="3 4" />)}
          {[[a, R.fa], [b, R.fb]].map(([x, y], i) => Number.isFinite(y) && y > C.yr[0] && y < C.yr[1] && <circle key={i} cx={sx(x)} cy={sy(y)} r={5.5} fill="var(--math)" />)}
          {R.sols.map((c) => <circle key={c} cx={sx(c)} cy={sy(k)} r={6.5} fill="var(--surface)" stroke="var(--success)" strokeWidth={3} />)}
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(IVT_CASES) as IvtCase[]).map((v) => ({ value: v, label: IVT_CASES[v].label }))} onChange={pick} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={<>Left end <Tex latex="a" /></>} value={a} min={C.dom[0]} max={C.dom[1] - 0.1} step={0.05} onChange={setA} />
            <Slider label={<>Right end <Tex latex="b" /></>} value={b} min={C.dom[0] + 0.1} max={C.dom[1]} step={0.05} onChange={setB} />
          </div>
          <Slider label={<>Target value <Tex latex="k" /></>} value={k} min={C.yr[0]} max={C.yr[1]} step={0.05} onChange={setK} />
          <p className={R.guaranteed ? "text-sm font-semibold text-success" : "text-sm font-semibold text-chem"}>{verdict}</p>
          <Note tone="muted">The shaded band spans the heights from f(a) to f(b). Green rings mark every c in [a, b] where f(c) = k.</Note>
        </>
      }
      readouts={[
        { label: "f(a)", value: fmt(R.fa, 3) },
        { label: "f(b)", value: fmt(R.fb, 3) },
        { label: "k between them?", value: R.between ? "yes" : "no" },
        { label: "Continuous on [a, b]?", value: R.continuous ? "yes" : "no" },
        { label: "Solutions c", value: R.sols.length ? R.sols.map((c) => fmt(c, 3)).join(", ") : "none", emphasis: true },
      ]}
      assumptions={[
        "IVT: if f is continuous on [a, b] and k is between f(a) and f(b), then f(c) = k for at least one c in (a, b).",
        "The theorem promises at least one solution; there may be more, and it does not say where.",
        "Solutions are found numerically by looking for sign changes of f(x) − k and bisecting (accurate to about 10⁻⁹).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Squeeze Theorem
// ---------------------------------------------------------------------------

export type SqCase = "x2sin" | "sinc" | "infinity";
export const SQ_CASES: Record<SqCase, { label: string; tex: string; f: (x: number) => number; g: (x: number) => number; h: (x: number) => number; L: number; at: string; window: (z: number) => { xr: [number, number]; yr: [number, number]; probe: number } }> = {
  x2sin: {
    label: "x² sin(1/x)", tex: "-x^2 \\le x^2\\sin\\tfrac{1}{x} \\le x^2", f: (x) => x * x * Math.sin(1 / x), g: (x) => -x * x, h: (x) => x * x, L: 0, at: "x → 0",
    window: (z) => { const w = 10 ** -z; return { xr: [-w, w], yr: [-1.25 * w * w, 1.25 * w * w], probe: 0.37 * w }; },
  },
  sinc: {
    label: "sin x / x", tex: "\\cos x \\le \\dfrac{\\sin x}{x} \\le 1", f: (x) => Math.sin(x) / x, g: Math.cos, h: () => 1, L: 1, at: "x → 0",
    window: (z) => { const w = Math.min(1.5, 1.5 * 10 ** -z); const d = 1 - Math.cos(w); return { xr: [-w, w], yr: [1 - 1.2 * d, 1 + 0.25 * d], probe: 0.37 * w }; },
  },
  infinity: {
    label: "sin x / x, x → ∞", tex: "-\\tfrac{1}{x} \\le \\dfrac{\\sin x}{x} \\le \\tfrac{1}{x}", f: (x) => Math.sin(x) / x, g: (x) => -1 / x, h: (x) => 1 / x, L: 0, at: "x → ∞",
    window: (z) => { const X = 10 * 10 ** z; return { xr: [X / 4, X], yr: [-4.6 / X, 4.6 / X], probe: 0.6 * X }; },
  },
};

export function SqueezeTheorem({ params }: SimProps) {
  const init = str(params, "case", "x2sin", Object.keys(SQ_CASES) as SqCase[]);
  const [id, setId] = useState<SqCase>(init);
  const [z, setZ] = useState(num(params, "zoom", 0, 0, 2.5));
  const C = SQ_CASES[id];
  const { xr, yr, probe } = C.window(z);
  const H = 300;
  const { sx, sy } = makeScales(xr, yr, H);
  const n = 1400;
  const band: string[] = [];
  for (let i = 0; i <= 120; i++) { const x = xr[0] + ((xr[1] - xr[0]) * i) / 120; band.push(`${sx(x).toFixed(1)},${sy(C.h(x)).toFixed(1)}`); }
  for (let i = 120; i >= 0; i--) { const x = xr[0] + ((xr[1] - xr[0]) * i) / 120; band.push(`${sx(x).toFixed(1)},${sy(C.g(x)).toFixed(1)}`); }
  const gp = C.g(probe), fp = C.f(probe), hp = C.h(probe);
  const winText = id === "infinity" ? `${fmt(xr[0], 0)} ≤ x ≤ ${fmt(xr[1], 0)}` : `|x| ≤ ${xr[1] < 0.01 ? xr[1].toExponential(1) : fmt(xr[1], 3)}`;
  const sci = (v: number) => (Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(2) : fmt(v, 5));
  return (
    <SimShell
      subject="mathematics"
      title="The Squeeze Theorem"
      onReset={() => { setId(init); setZ(num(params, "zoom", 0, 0, 2.5)); }}
      visual={
        <Panel xr={xr} yr={yr} h={H} xTicks={id === "infinity"} yTicks={false} title={<Tex latex={C.tex} />}
          label={`A function trapped between two bounding functions on the window ${winText}. At x = ${sci(probe)}: lower ${sci(gp)}, function ${sci(fp)}, upper ${sci(hp)}. Both bounds approach ${C.L} as ${C.at}.`}>
          <polygon points={band.join(" ")} fill="var(--success)" opacity={0.12} />
          <path d={fnPath(C.g, xr[0], xr[1], sx, sy, yr)} stroke="var(--physics)" strokeWidth={2.5} strokeDasharray="7 5" fill="none" />
          <path d={fnPath(C.h, xr[0], xr[1], sx, sy, yr)} stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="7 5" fill="none" />
          <path d={fnPath(C.f, xr[0], xr[1], sx, sy, yr, n)} stroke="var(--math)" strokeWidth={2} fill="none" />
          {id !== "infinity" && <circle cx={sx(0)} cy={sy(C.L)} r={5} fill="var(--surface)" stroke="var(--math)" strokeWidth={2} />}
          <line x1={sx(probe)} x2={sx(probe)} y1={sy(gp)} y2={sy(hp)} stroke="var(--ink)" strokeWidth={1.5} />
          <circle cx={sx(probe)} cy={sy(fp)} r={4.5} fill="var(--math)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Squeeze" value={id} options={(Object.keys(SQ_CASES) as SqCase[]).map((v) => ({ value: v, label: SQ_CASES[v].label }))} onChange={(v) => { setId(v); setZ(0); }} />
          <Slider label={id === "infinity" ? "Look farther out" : "Zoom in"} value={z} min={0} max={2.5} step={0.05} format={() => winText} onChange={setZ} />
          <Note tone="muted"><span className="font-semibold text-physics">Lower</span> and <span className="font-semibold text-chem">upper</span> bounds (dashed) meet at the limit, so the purple function caught between them has nowhere else to go. {id === "x2sin" && "The vertical scale shrinks with x², so the bounds keep the same shape while the wiggles speed up."}</Note>
        </>
      }
      readouts={[
        { label: "Lower bound", value: sci(gp) },
        { label: "f at the probe", value: sci(fp) },
        { label: "Upper bound", value: sci(hp) },
        { label: `Limit as ${C.at}`, value: fmt(C.L), emphasis: true },
      ]}
      assumptions={[
        "Squeeze Theorem: if g(x) ≤ f(x) ≤ h(x) near c and g and h have the same limit L, then f has limit L too.",
        "The thin black segment is the gap between the bounds at one probe point inside the window; it shrinks to 0.",
        "For sin x / x near 0 the bound cos x ≤ sin x / x ≤ 1 holds for 0 < |x| < π/2 (x in radians).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Limits at infinity and horizontal asymptotes
// ---------------------------------------------------------------------------

export type EndCase = "equal" | "lower" | "higher" | "sqrt" | "growth" | "log";
export const END_CASES: Record<EndCase, { label: string; tex: string; f: (x: number) => number; right: number; left: number | null; yr: [number, number]; positiveOnly?: boolean; why: string }> = {
  equal: { label: "Same degree", tex: "\\dfrac{3x^2 - x}{5x^2 + 2}", f: (x) => (3 * x * x - x) / (5 * x * x + 2), right: 0.6, left: 0.6, yr: [-0.5, 1.5], why: "Divide by x²: (3 − 1/x)/(5 + 2/x²) → 3/5." },
  lower: { label: "Top degree lower", tex: "\\dfrac{2x + 3}{x^2 + 1}", f: (x) => (2 * x + 3) / (x * x + 1), right: 0, left: 0, yr: [-1.5, 4], why: "Divide by x²: (2/x + 3/x²)/(1 + 1/x²) → 0/1 = 0." },
  higher: { label: "Top degree higher", tex: "\\dfrac{x^2 + 1}{x + 1}", f: (x) => (x * x + 1) / (x + 1), right: Infinity, left: -Infinity, yr: [-12, 12], why: "The numerator wins: no horizontal asymptote (the graph follows the slant line y = x − 1)." },
  sqrt: { label: "With a root", tex: "\\dfrac{2x + 1}{\\sqrt{x^2 + 3}}", f: (x) => (2 * x + 1) / Math.sqrt(x * x + 3), right: 2, left: -2, yr: [-3, 3], why: "√(x²) = |x|, which is −x for x < 0: the limits are +2 and −2, two asymptotes." },
  growth: { label: "x³ / eˣ", tex: "\\dfrac{x^3}{e^x}", f: (x) => x ** 3 / Math.exp(x), right: 0, left: null, yr: [-1, 2], positiveOnly: true, why: "Exponentials outgrow every power of x, so the ratio → 0." },
  log: { label: "ln x / √x", tex: "\\dfrac{\\ln x}{\\sqrt{x}}", f: (x) => Math.log(x) / Math.sqrt(x), right: 0, left: null, yr: [-1, 1.2], positiveOnly: true, why: "Powers of x outgrow ln x, so the ratio → 0, slowly." },
};

export function EndBehavior({ params }: SimProps) {
  const init = str(params, "case", "equal", Object.keys(END_CASES) as EndCase[]);
  const [id, setId] = useState<EndCase>(init);
  const [z, setZ] = useState(num(params, "zoom", 1, 0.5, 4));
  const C = END_CASES[id];
  const X = 10 ** z;
  const xr: [number, number] = C.positiveOnly ? [0, X] : [-X, X];
  const H = 280;
  const { sx, sy } = makeScales(xr, C.yr, H);
  const lims = [C.right, ...(C.left !== null && C.left !== C.right ? [C.left] : [])].filter(Number.isFinite);
  const limTxt = (v: number | null) => (v === null ? "—" : v === Infinity ? "+∞" : v === -Infinity ? "−∞" : fmt(v, 3));
  const big = (v: number) => (Math.abs(v) >= 1e4 ? v.toExponential(2) : fmt(v, 4));
  return (
    <SimShell
      subject="mathematics"
      title="Limits at infinity"
      onReset={() => { setId(init); setZ(num(params, "zoom", 1, 0.5, 4)); }}
      visual={
        <Panel xr={xr} yr={C.yr} h={H} title={<Tex latex={`f(x) = ${C.tex}`} />}
          label={`Graph of f on ${C.positiveOnly ? "0" : `−${big(X)}`} ≤ x ≤ ${big(X)}. f(${big(X)}) = ${big(C.f(X))}. Limit as x → ∞: ${limTxt(C.right)}${C.left !== null ? `; as x → −∞: ${limTxt(C.left)}` : ""}.`}>
          {lims.map((L) => <line key={L} x1={0} x2={W} y1={sy(L)} y2={sy(L)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />)}
          {lims.map((L) => <text key={`t${L}`} x={W - 6} y={sy(L) - 6} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--success)">y = {fmt(L, 2)}</text>)}
          <path d={fnPath(C.f, C.positiveOnly ? X / 2000 : xr[0], xr[1], sx, sy, C.yr, 1000)} stroke="var(--math)" strokeWidth={3} fill="none" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(END_CASES) as EndCase[]).map((v) => ({ value: v, label: END_CASES[v].label }))} onChange={setId} />
          <Slider label="Zoom out: window half-width" value={z} min={0.5} max={4} step={0.05} format={() => big(X)} onChange={setZ} />
          <Note tone="muted">{C.why}</Note>
        </>
      }
      readouts={[
        { label: `f(${big(X)})`, value: big(C.f(X)) },
        ...(C.positiveOnly ? [] : [{ label: `f(−${big(X)})`, value: big(C.f(-X)) }]),
        { label: "Limit as x → ∞", value: limTxt(C.right), emphasis: true },
        ...(C.left !== null ? [{ label: "Limit as x → −∞", value: limTxt(C.left), emphasis: true }] : []),
      ]}
      assumptions={[
        "Zooming out shows the end behavior: the graph settles onto a horizontal asymptote y = L when the limit is a finite number L.",
        "Green dashed lines are the exact limits, found by dividing by the highest power of x or by comparing growth rates.",
        "A graph may cross its horizontal asymptote; the asymptote only describes what happens far out.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// L'Hospital's Rule: zoom in on f and g at a 0/0 point
// ---------------------------------------------------------------------------

export type LhCase = "exp" | "sin3x" | "log" | "cos";
export const LH_CASES: Record<LhCase, { label: string; tex: string; a: number; f: (x: number) => number; g: (x: number) => number; df: (x: number) => number; dg: (x: number) => number; L: number; ratioR: [number, number]; note: string }> = {
  exp: { label: "(eˣ − 1)/x", tex: "\\lim_{x \\to 0}\\dfrac{e^x - 1}{x}", a: 0, f: (x) => Math.exp(x) - 1, g: (x) => x, df: Math.exp, dg: () => 1, L: 1, ratioR: [0, 2.5], note: "Near 0 both look like straight lines; their slopes are f′(0) = 1 and g′(0) = 1, so the ratio → 1/1." },
  sin3x: { label: "sin 3x / x", tex: "\\lim_{x \\to 0}\\dfrac{\\sin 3x}{x}", a: 0, f: (x) => Math.sin(3 * x), g: (x) => x, df: (x) => 3 * Math.cos(3 * x), dg: () => 1, L: 3, ratioR: [-1, 4.5], note: "Zoomed in, f is a line of slope 3 and g a line of slope 1: the ratio of heights → 3." },
  log: { label: "ln x / (x − 1)", tex: "\\lim_{x \\to 1}\\dfrac{\\ln x}{x - 1}", a: 1, f: Math.log, g: (x) => x - 1, df: (x) => 1 / x, dg: () => 1, L: 1, ratioR: [0, 3], note: "Both are 0 at x = 1 with slopes 1 and 1, so the limit is 1." },
  cos: { label: "(1 − cos x)/x²", tex: "\\lim_{x \\to 0}\\dfrac{1 - \\cos x}{x^2}", a: 0, f: (x) => 1 - Math.cos(x), g: (x) => x * x, df: Math.sin, dg: (x) => 2 * x, L: 0.5, ratioR: [-0.25, 1.25], note: "Both tangents are flat (f′(0) = g′(0) = 0): still 0/0, so apply the rule again: cos x / 2 → 1/2." },
};

export function LhopitalZoom({ params }: SimProps) {
  const init = str(params, "case", "exp", Object.keys(LH_CASES) as LhCase[]);
  const [id, setId] = useState<LhCase>(init);
  const [z, setZ] = useState(num(params, "zoom", 0, 0, 3));
  const C = LH_CASES[id];
  const w = 10 ** -z * (id === "log" ? 0.9 : 1.5);
  const xr: [number, number] = [C.a - w, C.a + w];
  let m = 1e-12;
  for (let i = 0; i <= 60; i++) { const x = xr[0] + ((xr[1] - xr[0]) * i) / 60; m = Math.max(m, Math.abs(C.f(x)), Math.abs(C.g(x))); }
  const yr: [number, number] = [-1.15 * m, 1.15 * m];
  const H1 = 220, H2 = 190;
  const s1 = makeScales(xr, yr, H1), s2 = makeScales(xr, C.ratioR, H2);
  const xp = C.a + w / 2;
  const fp = C.f(xp), gp = C.g(xp);
  const sci = (v: number) => (Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(2) : fmt(v, 5));
  const tan = (d: number) => (x: number) => d * (x - C.a);
  const lines: ReactNode = (
    <>
      <path d={fnPath(tan(C.df(C.a)), xr[0], xr[1], s1.sx, s1.sy, yr, 2)} stroke="var(--math)" strokeWidth={1.5} strokeDasharray="6 5" fill="none" />
      <path d={fnPath(tan(C.dg(C.a)), xr[0], xr[1], s1.sx, s1.sy, yr, 2)} stroke="var(--physics)" strokeWidth={1.5} strokeDasharray="6 5" fill="none" />
    </>
  );
  return (
    <SimShell
      subject="mathematics"
      title="L'Hospital's Rule"
      onReset={() => { setId(init); setZ(num(params, "zoom", 0, 0, 3)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={xr} yr={yr} h={H1} xTicks={false} yTicks={false} title={<Tex latex={C.tex} />}
            label={`The numerator f (purple) and denominator g (blue) near x = ${C.a}, both equal to 0 there. At x = ${sci(xp)}: f = ${sci(fp)}, g = ${sci(gp)}.`}>
            {lines}
            <path d={fnPath(C.f, xr[0], xr[1], s1.sx, s1.sy, yr)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            <path d={fnPath(C.g, xr[0], xr[1], s1.sx, s1.sy, yr)} stroke="var(--physics)" strokeWidth={3.5} fill="none" />
            <line x1={s1.sx(xp)} x2={s1.sx(xp)} y1={s1.sy(0)} y2={s1.sy(fp)} stroke="var(--math)" strokeWidth={5} opacity={0.5} />
            <line x1={s1.sx(xp) + 7} x2={s1.sx(xp) + 7} y1={s1.sy(0)} y2={s1.sy(gp)} stroke="var(--physics)" strokeWidth={5} opacity={0.5} />
            <circle cx={s1.sx(C.a)} cy={s1.sy(0)} r={5} fill="var(--ink)" />
          </Panel>
          <Panel xr={xr} yr={C.ratioR} h={H2} xTicks={false} title={<span className="text-xs">Ratios f/g (purple) and f′/g′ (orange)</span>}
            label={`Graphs of f/g and f′/g′ near x = ${C.a}; both approach ${C.L}.`}>
            <line x1={0} x2={W} y1={s2.sy(C.L)} y2={s2.sy(C.L)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />
            <path d={fnPath((x) => C.f(x) / C.g(x), xr[0], xr[1], s2.sx, s2.sy, C.ratioR, 301)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            <path d={fnPath((x) => C.df(x) / C.dg(x), xr[0], xr[1], s2.sx, s2.sy, C.ratioR, 301)} stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="8 5" fill="none" />
            <circle cx={s2.sx(C.a)} cy={s2.sy(C.L)} r={5} fill="var(--surface)" stroke="var(--success)" strokeWidth={2.5} />
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Limit" value={id} options={(Object.keys(LH_CASES) as LhCase[]).map((v) => ({ value: v, label: LH_CASES[v].label }))} onChange={(v) => { setId(v); setZ(0); }} />
          <Slider label={<>Zoom in around <Tex latex={`x = ${C.a}`} /></>} value={z} min={0} max={3} step={0.05} format={() => `±${sci(w)}`} onChange={setZ} />
          <Note tone="muted">{C.note} The bars show f and g at the probe point; their ratio is f/g.</Note>
        </>
      }
      readouts={[
        { label: "f at probe", value: sci(fp) },
        { label: "g at probe", value: sci(gp) },
        { label: "f/g", value: fmt(fp / gp, 5) },
        { label: "f′/g′", value: fmt(C.df(xp) / C.dg(xp), 5) },
        { label: "Limit", value: fmt(C.L, 4), emphasis: true },
      ]}
      assumptions={[
        "Both f and g are 0 at the point, the 0/0 form the rule needs. Dashed lines are their tangent lines there.",
        "Zoomed in far enough, differentiable functions look like their tangent lines, so f/g ≈ f′(a)/g′(a) when g′(a) ≠ 0.",
        "The probe point sits halfway between the center and the edge of the window, so it moves toward the center as you zoom.",
      ]}
    />
  );
}
