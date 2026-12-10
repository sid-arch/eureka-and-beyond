// Group m4 calculus simulations: derivative rules checked on graphs, the
// product rule as area, the chain rule as linked stretches, inverse slopes,
// implicit curves and rates of change in context.

import { useState } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Check, clamp, fnPath, makeScales, Note, Panel, pointsPath, str, W } from "./m4-common";

// ---------------------------------------------------------------------------
// Derivative rules on a graph
// ---------------------------------------------------------------------------

export type RuleFamily = "power" | "product" | "quotient" | "trig" | "invtrig" | "mixed";
export interface RuleCase {
  label: string; tex: string; dtex: string; f: (x: number) => number; d: (x: number) => number;
  x: [number, number]; y: [number, number]; dy: [number, number]; a0: number;
  pieces: (a: number) => { label: string; value: number }[];
  mistake?: { label: string; d: (x: number) => number };
}

const sq = (v: number) => v * v;
const sec = (x: number) => 1 / Math.cos(x), csc = (x: number) => 1 / Math.sin(x), cot = (x: number) => Math.cos(x) / Math.sin(x);

export const RULES: Record<RuleFamily, { label: string; cases: Record<string, RuleCase> }> = {
  power: {
    label: "Power", cases: {
      cube: { label: "x³", tex: "x^3", dtex: "3x^2", f: (x) => x ** 3, d: (x) => 3 * x * x, x: [-2, 2], y: [-8, 8], dy: [-2, 12], a0: 1,
        pieces: (a) => [{ label: "n", value: 3 }, { label: "x^(n−1) = a²", value: a * a }, { label: "n·x^(n−1)", value: 3 * a * a }] },
      recip: { label: "1/x²", tex: "x^{-2}", dtex: "-2x^{-3}", f: (x) => x ** -2, d: (x) => -2 * x ** -3, x: [0.5, 3], y: [-0.5, 4.2], dy: [-16, 2], a0: 1,
        pieces: (a) => [{ label: "n", value: -2 }, { label: "x^(n−1) = a⁻³", value: a ** -3 }, { label: "n·x^(n−1)", value: -2 * a ** -3 }],
        mistake: { label: "1/(2x) (differentiating the bottom)", d: (x) => 1 / (2 * x) } },
      sqrt: { label: "√x", tex: "x^{1/2}", dtex: "\\tfrac{1}{2}x^{-1/2}", f: Math.sqrt, d: (x) => 0.5 / Math.sqrt(x), x: [0.1, 6], y: [-0.5, 3], dy: [-0.3, 1.8], a0: 4,
        pieces: (a) => [{ label: "n", value: 0.5 }, { label: "x^(n−1) = a^(−1/2)", value: 1 / Math.sqrt(a) }, { label: "n·x^(n−1)", value: 0.5 / Math.sqrt(a) }] },
      twothirds: { label: "x^(2/3)", tex: "x^{2/3}", dtex: "\\tfrac{2}{3}x^{-1/3}", f: (x) => Math.cbrt(x) ** 2, d: (x) => (2 / 3) / Math.cbrt(x), x: [-3, 3], y: [-0.5, 2.5], dy: [-3, 3], a0: 1,
        pieces: (a) => [{ label: "n", value: 2 / 3 }, { label: "x^(n−1) = a^(−1/3)", value: 1 / Math.cbrt(a) }, { label: "n·x^(n−1)", value: (2 / 3) / Math.cbrt(a) }] },
    },
  },
  product: {
    label: "Product", cases: {
      x2sin: { label: "x² sin x", tex: "x^2 \\sin x", dtex: "2x\\sin x + x^2\\cos x", f: (x) => x * x * Math.sin(x), d: (x) => 2 * x * Math.sin(x) + x * x * Math.cos(x), x: [-3, 3], y: [-5, 5], dy: [-10, 5], a0: 1,
        pieces: (a) => [{ label: "f′g = 2a·sin a", value: 2 * a * Math.sin(a) }, { label: "fg′ = a²·cos a", value: a * a * Math.cos(a) }, { label: "f′g + fg′", value: 2 * a * Math.sin(a) + a * a * Math.cos(a) }],
        mistake: { label: "f′g′ = 2x cos x", d: (x) => 2 * x * Math.cos(x) } },
      xex: { label: "x eˣ", tex: "x e^x", dtex: "e^x + xe^x", f: (x) => x * Math.exp(x), d: (x) => (1 + x) * Math.exp(x), x: [-4, 1.5], y: [-1, 7], dy: [-1, 12], a0: -1,
        pieces: (a) => [{ label: "f′g = 1·eᵃ", value: Math.exp(a) }, { label: "fg′ = a·eᵃ", value: a * Math.exp(a) }, { label: "f′g + fg′", value: (1 + a) * Math.exp(a) }],
        mistake: { label: "f′g′ = eˣ", d: Math.exp } },
    },
  },
  quotient: {
    label: "Quotient", cases: {
      rational: { label: "(x² + 1)/(x − 1)", tex: "\\dfrac{x^2 + 1}{x - 1}", dtex: "\\dfrac{2x(x - 1) - (x^2 + 1)}{(x - 1)^2}", f: (x) => (x * x + 1) / (x - 1), d: (x) => (x * x - 2 * x - 1) / sq(x - 1), x: [1.4, 5], y: [0, 8], dy: [-12, 2], a0: 2,
        pieces: (a) => [{ label: "f′g = 2a(a − 1)", value: 2 * a * (a - 1) }, { label: "fg′ = (a² + 1)·1", value: a * a + 1 }, { label: "g² = (a − 1)²", value: sq(a - 1) }, { label: "(f′g − fg′)/g²", value: (a * a - 2 * a - 1) / sq(a - 1) }],
        mistake: { label: "(fg′ − f′g)/g², the order swapped", d: (x) => -(x * x - 2 * x - 1) / sq(x - 1) } },
      split: { label: "(x³ + 4)/x", tex: "\\dfrac{x^3 + 4}{x} = x^2 + 4x^{-1}", dtex: "2x - 4x^{-2}", f: (x) => (x ** 3 + 4) / x, d: (x) => 2 * x - 4 / (x * x), x: [0.5, 3], y: [0, 11], dy: [-16, 7], a0: 2,
        pieces: (a) => [{ label: "f′g = 3a²·a", value: 3 * a ** 3 }, { label: "fg′ = (a³ + 4)·1", value: a ** 3 + 4 }, { label: "g² = a²", value: a * a }, { label: "(f′g − fg′)/g²", value: (2 * a ** 3 - 4) / (a * a) }, { label: "split: 2a − 4/a²", value: 2 * a - 4 / (a * a) }] },
    },
  },
  trig: {
    label: "tan, sec…", cases: {
      tan: { label: "tan x", tex: "\\tan x = \\dfrac{\\sin x}{\\cos x}", dtex: "\\sec^2 x", f: Math.tan, d: (x) => sq(sec(x)), x: [-1.4, 1.4], y: [-6, 6], dy: [-1, 12], a0: 0.8,
        pieces: (a) => [{ label: "cos a · cos a", value: sq(Math.cos(a)) }, { label: "− sin a · (−sin a)", value: sq(Math.sin(a)) }, { label: "÷ cos² a", value: sq(Math.cos(a)) }, { label: "= sec² a", value: sq(sec(a)) }] },
      sec: { label: "sec x", tex: "\\sec x = \\dfrac{1}{\\cos x}", dtex: "\\sec x\\tan x", f: sec, d: (x) => sec(x) * Math.tan(x), x: [-1.4, 1.4], y: [-1, 7], dy: [-12, 12], a0: 0.8,
        pieces: (a) => [{ label: "sec a", value: sec(a) }, { label: "tan a", value: Math.tan(a) }, { label: "sec a · tan a", value: sec(a) * Math.tan(a) }] },
      cot: { label: "cot x", tex: "\\cot x = \\dfrac{\\cos x}{\\sin x}", dtex: "-\\csc^2 x", f: cot, d: (x) => -sq(csc(x)), x: [0.15, 3], y: [-7, 7], dy: [-12, 1], a0: 1,
        pieces: (a) => [{ label: "csc a", value: csc(a) }, { label: "−csc² a", value: -sq(csc(a)) }] },
      csc: { label: "csc x", tex: "\\csc x = \\dfrac{1}{\\sin x}", dtex: "-\\csc x\\cot x", f: csc, d: (x) => -csc(x) * cot(x), x: [0.2, 2.9], y: [-1, 6], dy: [-12, 12], a0: 1,
        pieces: (a) => [{ label: "csc a", value: csc(a) }, { label: "cot a", value: cot(a) }, { label: "−csc a · cot a", value: -csc(a) * cot(a) }] },
    },
  },
  invtrig: {
    label: "Inverse trig", cases: {
      arcsin: { label: "arcsin x", tex: "\\arcsin x", dtex: "\\dfrac{1}{\\sqrt{1 - x^2}}", f: Math.asin, d: (x) => 1 / Math.sqrt(1 - x * x), x: [-0.98, 0.98], y: [-2, 2], dy: [-0.5, 5.5], a0: 0.5,
        pieces: (a) => [{ label: "1 − a²", value: 1 - a * a }, { label: "√(1 − a²)", value: Math.sqrt(1 - a * a) }, { label: "1/√(1 − a²)", value: 1 / Math.sqrt(1 - a * a) }] },
      arccos: { label: "arccos x", tex: "\\arccos x", dtex: "-\\dfrac{1}{\\sqrt{1 - x^2}}", f: Math.acos, d: (x) => -1 / Math.sqrt(1 - x * x), x: [-0.98, 0.98], y: [-0.5, 3.5], dy: [-5.5, 0.5], a0: 0.5,
        pieces: (a) => [{ label: "1 − a²", value: 1 - a * a }, { label: "√(1 − a²)", value: Math.sqrt(1 - a * a) }, { label: "−1/√(1 − a²)", value: -1 / Math.sqrt(1 - a * a) }] },
      arctan: { label: "arctan x", tex: "\\arctan x", dtex: "\\dfrac{1}{1 + x^2}", f: Math.atan, d: (x) => 1 / (1 + x * x), x: [-5, 5], y: [-2, 2], dy: [-0.3, 1.3], a0: 1,
        pieces: (a) => [{ label: "1 + a²", value: 1 + a * a }, { label: "1/(1 + a²)", value: 1 / (1 + a * a) }] },
      arcsin2x: { label: "arcsin 2x", tex: "\\arcsin(2x)", dtex: "\\dfrac{2}{\\sqrt{1 - 4x^2}}", f: (x) => Math.asin(2 * x), d: (x) => 2 / Math.sqrt(1 - 4 * x * x), x: [-0.48, 0.48], y: [-2, 2], dy: [-1, 8], a0: 0.25,
        pieces: (a) => [{ label: "outer: 1/√(1 − (2a)²)", value: 1 / Math.sqrt(1 - 4 * a * a) }, { label: "inner: (2x)′ = 2", value: 2 }, { label: "product", value: 2 / Math.sqrt(1 - 4 * a * a) }] },
    },
  },
  mixed: {
    label: "Mixed", cases: {
      x2e3x: { label: "x² e^(3x)", tex: "x^2 e^{3x}", dtex: "2xe^{3x} + 3x^2e^{3x}", f: (x) => x * x * Math.exp(3 * x), d: (x) => x * Math.exp(3 * x) * (2 + 3 * x), x: [-3, 0.5], y: [-0.3, 1.3], dy: [-1, 8], a0: -0.5,
        pieces: (a) => [{ label: "outermost: product", value: NaN }, { label: "2a·e^(3a)", value: 2 * a * Math.exp(3 * a) }, { label: "a²·3e^(3a) (chain)", value: 3 * a * a * Math.exp(3 * a) }, { label: "sum", value: a * Math.exp(3 * a) * (2 + 3 * a) }] },
      logq: { label: "ln(x²/√(x + 1))", tex: "\\ln\\dfrac{x^2}{\\sqrt{x + 1}} = 2\\ln x - \\tfrac{1}{2}\\ln(x + 1)", dtex: "\\dfrac{2}{x} - \\dfrac{1}{2(x + 1)}", f: (x) => 2 * Math.log(x) - 0.5 * Math.log(x + 1), d: (x) => 2 / x - 1 / (2 * (x + 1)), x: [0.2, 5], y: [-3.5, 3], dy: [-1, 10], a0: 1,
        pieces: (a) => [{ label: "rewrite with log rules first", value: NaN }, { label: "2/a", value: 2 / a }, { label: "−1/(2(a + 1))", value: -1 / (2 * (a + 1)) }, { label: "sum", value: 2 / a - 1 / (2 * (a + 1)) }] },
      sin2: { label: "sin² x", tex: "\\sin^2 x = (\\sin x)^2", dtex: "2\\sin x\\cos x", f: (x) => sq(Math.sin(x)), d: (x) => 2 * Math.sin(x) * Math.cos(x), x: [-3.2, 3.2], y: [-0.4, 1.4], dy: [-1.4, 1.4], a0: 0.6,
        pieces: (a) => [{ label: "outer (power): 2 sin a", value: 2 * Math.sin(a) }, { label: "inner: cos a", value: Math.cos(a) }, { label: "product", value: 2 * Math.sin(a) * Math.cos(a) }] },
      sinx2: { label: "sin(x²)", tex: "\\sin(x^2)", dtex: "2x\\cos(x^2)", f: (x) => Math.sin(x * x), d: (x) => 2 * x * Math.cos(x * x), x: [-3, 3], y: [-1.4, 1.4], dy: [-6.5, 6.5], a0: 0.6,
        pieces: (a) => [{ label: "outer (sine): cos(a²)", value: Math.cos(a * a) }, { label: "inner: 2a", value: 2 * a }, { label: "product", value: 2 * a * Math.cos(a * a) }] },
    },
  },
};

export function DerivativeRules({ params }: SimProps) {
  const fam0 = str(params, "rule", "power", Object.keys(RULES) as RuleFamily[]);
  const firstCase = (f: RuleFamily) => Object.keys(RULES[f].cases)[0];
  const case0 = typeof params?.case === "string" && RULES[fam0].cases[params.case] ? params.case : firstCase(fam0);
  const [fam, setFam] = useState<RuleFamily>(fam0);
  const [cid, setCid] = useState(case0);
  const C = RULES[fam].cases[cid] ?? RULES[fam].cases[firstCase(fam)];
  const [a0, setA] = useState(num(params, "a", C.a0, -10, 10));
  const [showMistake, setShowMistake] = useState(false);
  const a = clamp(a0, C.x[0], C.x[1]);
  const isCusp = cid === "twothirds" && Math.abs(a) < 1e-9;
  const fa = C.f(a), da = isCusp ? NaN : C.d(a);
  const hh = 1e-4;
  const numeric = isCusp ? NaN : (C.f(a + hh) - C.f(a - hh)) / (2 * hh);
  const H1 = 240, H2 = 200;
  const s1 = makeScales(C.x, C.y, H1), s2 = makeScales(C.x, C.dy, H2);
  const choose = (f: RuleFamily, c: string) => { setFam(f); setCid(c); setA(RULES[f].cases[c].a0); setShowMistake(false); };
  return (
    <SimShell
      subject="mathematics"
      title="Derivative rules, checked on the graph"
      onReset={() => { choose(fam0, case0); setA(num(params, "a", RULES[fam0].cases[case0].a0, -10, 10)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={C.x} yr={C.y} h={H1} title={<Tex latex={`f(x) = ${C.tex}`} />} label={`Graph of f(x) = ${C.label} with its tangent line at x = ${fmt(a)}, slope ${fmt(da, 3)}.`}>
            {!isCusp && <path d={fnPath((x) => fa + da * (x - a), C.x[0], C.x[1], s1.sx, s1.sy, C.y, 2)} stroke="var(--chem)" strokeWidth={2.5} fill="none" />}
            <path d={fnPath(C.f, C.x[0], C.x[1], s1.sx, s1.sy, C.y, 400)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
            <circle cx={s1.sx(a)} cy={s1.sy(fa)} r={6} fill="var(--math)" />
          </Panel>
          <Panel xr={C.x} yr={C.dy} h={H2} title={<Tex latex={`f'(x) = ${C.dtex}`} />} label={`Graph of the derivative from the rule; at x = ${fmt(a)} it equals ${fmt(da, 3)}, matching the tangent slope ${fmt(numeric, 3)}.`}>
            {showMistake && C.mistake && <path d={fnPath(C.mistake.d, C.x[0], C.x[1], s2.sx, s2.sy, C.dy, 400)} stroke="var(--danger)" strokeWidth={2.5} strokeDasharray="7 5" fill="none" />}
            <path d={fnPath(C.d, C.x[0], C.x[1], s2.sx, s2.sy, C.dy, 400)} stroke="var(--physics)" strokeWidth={3} fill="none" />
            {Number.isFinite(da) && da > C.dy[0] && da < C.dy[1] && <circle cx={s2.sx(a)} cy={s2.sy(da)} r={6} fill="var(--chem)" />}
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Rule" value={fam} options={(Object.keys(RULES) as RuleFamily[]).map((v) => ({ value: v, label: RULES[v].label }))} onChange={(v) => choose(v, firstCase(v))} />
          <Segmented label="Function" value={cid} options={Object.keys(RULES[fam].cases).map((k) => ({ value: k, label: RULES[fam].cases[k].label }))} onChange={(v) => choose(fam, v)} />
          <Slider label={<>Point <Tex latex="x = a" /></>} value={a} min={C.x[0]} max={C.x[1]} step={0.05} onChange={setA} />
          {C.mistake && <Check checked={showMistake} onChange={setShowMistake}>Show a common mistake: {C.mistake.label}</Check>}
          <div className="rounded-lg bg-sunken px-3 py-2 text-sm">
            <p className="mb-1 text-xs font-semibold text-muted">The rule, piece by piece at a = {fmt(a, 2)}</p>
            <ul className="space-y-0.5 tabular-nums">
              {C.pieces(a).map((p) => <li key={p.label} className="flex justify-between gap-3"><span>{p.label}</span>{Number.isFinite(p.value) && <span className="font-semibold">{fmt(p.value, 4)}</span>}</li>)}
            </ul>
          </div>
        </>
      }
      readouts={[
        { label: "f(a)", value: fmt(fa, 4) },
        { label: "f′(a) from the rule", value: isCusp ? "undefined (cusp)" : fmt(da, 4), emphasis: true },
        { label: "Tangent slope, measured", value: isCusp ? "undefined" : fmt(numeric, 4) },
        ...(showMistake && C.mistake ? [{ label: "Mistake gives", value: fmt(C.mistake.d(a), 4) }] : []),
      ]}
      assumptions={[
        "The lower graph is the derivative formula given by the rule; the orange dot should sit at the height equal to the orange tangent line's slope.",
        "The measured slope is a symmetric difference quotient (f(a + h) − f(a − h))/(2h) with h = 0.0001, computed independently of the rule.",
        "x^(2/3) has a cusp at 0: its derivative is undefined there, and the derivative graph shoots off to ±∞.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Product rule as the area of a growing rectangle
// ---------------------------------------------------------------------------

export type ProdCase = "xx" | "x2sin" | "xex";
export const PROD_CASES: Record<ProdCase, { label: string; ftex: string; gtex: string; f: (x: number) => number; g: (x: number) => number; df: (x: number) => number; dg: (x: number) => number; xr: [number, number]; x0: number }> = {
  xx: { label: "x · x", ftex: "x", gtex: "x", f: (x) => x, g: (x) => x, df: () => 1, dg: () => 1, xr: [0.5, 2.5], x0: 1.5 },
  x2sin: { label: "x² · sin x", ftex: "x^2", gtex: "\\sin x", f: (x) => x * x, g: Math.sin, df: (x) => 2 * x, dg: Math.cos, xr: [0.5, 1.4], x0: 1 },
  xex: { label: "x · eˣ", ftex: "x", gtex: "e^x", f: (x) => x, g: Math.exp, df: () => 1, dg: Math.exp, xr: [0.2, 1.3], x0: 0.8 },
};

/** Pieces of ΔA = Δ(fg) when x grows by dx. */
export function productPieces(f: (x: number) => number, g: (x: number) => number, x: number, dx: number) {
  const F = f(x), G = g(x), dF = f(x + dx) - F, dG = g(x + dx) - G;
  return { F, G, dF, dG, dA: (F + dF) * (G + dG) - F * G, gdf: G * dF, fdg: F * dG, corner: dF * dG };
}

export function ProductRuleArea({ params }: SimProps) {
  const init = str(params, "case", "xx", Object.keys(PROD_CASES) as ProdCase[]);
  const [id, setId] = useState<ProdCase>(init);
  const C = PROD_CASES[id];
  const [x0, setX] = useState(num(params, "x", C.x0, 0, 3));
  const [dx, setDx] = useState(num(params, "dx", 0.3, 0.01, 0.5));
  const x = clamp(x0, C.xr[0], C.xr[1]);
  const P = productPieces(C.f, C.g, x, dx);
  const exact = C.df(x) * C.g(x) + C.f(x) * C.dg(x);
  const H = 300, ox = 50, oy = H - 34;
  const fMax = C.f(C.xr[1] + 0.5), gMax = C.g(C.xr[1] + 0.5);
  const k = Math.min((W - ox - 30) / fMax, (oy - 20) / gMax);
  const R = (x1: number, y1: number, w: number, h: number, fill: string, key: string, op = 0.35) => (
    <rect key={key} x={ox + x1 * k} y={oy - (y1 + h) * k} width={Math.max(0, w * k)} height={Math.max(0, h * k)} fill={fill} opacity={op} stroke={fill} strokeWidth={1.5} />
  );
  return (
    <SimShell
      subject="mathematics"
      title="The Product Rule as area"
      onReset={() => { setId(init); setX(num(params, "x", PROD_CASES[init].x0, 0, 3)); setDx(num(params, "dx", 0.3, 0.01, 0.5)); }}
      visual={
        <div className="relative">
          <div className="pointer-events-none absolute left-2 top-1.5 rounded bg-surface/85 px-1.5 py-0.5 text-sm"><Tex latex={`A = f\\,g = (${C.ftex})(${C.gtex})`} /></div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A rectangle ${fmt(P.F, 3)} wide and ${fmt(P.G, 3)} tall. When x grows by ${fmt(dx, 2)}, the width grows by ${fmt(P.dF, 3)} and the height by ${fmt(P.dG, 3)}. New area: g times delta f = ${fmt(P.gdf, 3)}, f times delta g = ${fmt(P.fdg, 3)}, corner ${fmt(P.corner, 4)}.`} className="block h-auto w-full select-none">
            {R(0, 0, P.F, P.G, "var(--math)", "A", 0.28)}
            {R(P.F, 0, P.dF, P.G, "var(--physics)", "r")}
            {R(0, P.G, P.F, P.dG, "var(--chem)", "t")}
            {R(P.F, P.G, P.dF, P.dG, "var(--muted)", "c", 0.5)}
            <text x={ox + (P.F * k) / 2} y={oy + 18} textAnchor="middle" fontSize="13" fill="var(--math)" fontWeight="700">f = {fmt(P.F, 2)}</text>
            <text x={ox - 8} y={oy - (P.G * k) / 2} textAnchor="end" fontSize="13" fill="var(--math)" fontWeight="700">g = {fmt(P.G, 2)}</text>
            <text x={ox + (P.F * k) / 2} y={oy - (P.G * k) / 2 + 5} textAnchor="middle" fontSize="14" fill="var(--ink)">f · g</text>
            {P.dG * k > 16 && <text x={ox + (P.F * k) / 2} y={oy - (P.G + P.dG / 2) * k + 5} textAnchor="middle" fontSize="13" fill="var(--ink)">f · Δg</text>}
            {P.dF * k > 34 && <text x={ox + (P.F + P.dF / 2) * k} y={oy - (P.G * k) / 2 + 5} textAnchor="middle" fontSize="13" fill="var(--ink)">g · Δf</text>}
            <text x={ox + (P.F + P.dF / 2) * k} y={oy + 18} textAnchor="middle" fontSize="12" fill="var(--physics)">Δf</text>
          </svg>
        </div>
      }
      controls={
        <>
          <Segmented label="Product" value={id} options={(Object.keys(PROD_CASES) as ProdCase[]).map((v) => ({ value: v, label: PROD_CASES[v].label }))} onChange={(v) => { setId(v); setX(PROD_CASES[v].x0); }} />
          <Slider label={<><Tex latex="x" /></>} value={x} min={C.xr[0]} max={C.xr[1]} step={0.05} onChange={setX} />
          <Slider label={<>Step <Tex latex="\Delta x" /></>} value={dx} min={0.01} max={0.5} step={0.01} onChange={setDx} />
          <Note tone="muted">The new area is a <span className="font-semibold text-physics">blue strip g·Δf</span>, an <span className="font-semibold text-chem">orange strip f·Δg</span> and a tiny gray corner Δf·Δg. Shrink Δx: the corner vanishes faster than the strips, leaving f′g + fg′.</Note>
        </>
      }
      readouts={[
        { label: "ΔA", value: fmt(P.dA, 4) },
        { label: "g·Δf + f·Δg", value: fmt(P.gdf + P.fdg, 4) },
        { label: "Corner Δf·Δg", value: fmt(P.corner, 5) },
        { label: "ΔA / Δx", value: fmt(P.dA / dx, 4) },
        { label: "f′g + fg′ (exact)", value: fmt(exact, 4), emphasis: true },
        { label: "f′g′ (wrong)", value: fmt(C.df(x) * C.dg(x), 4) },
      ]}
      assumptions={[
        "Width f(x) and height g(x) are drawn to the same scale, so the colored areas are the true products.",
        "ΔA = gΔf + fΔg + ΔfΔg exactly. Dividing by Δx and letting Δx → 0 gives (fg)′ = f′g + fg′, because ΔfΔg/Δx → 0.",
        "These ranges keep f and g positive and increasing so the rectangle grows up and to the right.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Chain rule: a small step in x is stretched twice
// ---------------------------------------------------------------------------

export type ChainCase = "sinx2" | "exp" | "log" | "cube";
export const CHAIN_CASES: Record<ChainCase, { label: string; tex: string; g: (x: number) => number; dg: (x: number) => number; f: (u: number) => number; df: (u: number) => number; gtex: string; ftex: string; xr: [number, number]; ur: [number, number]; yr: [number, number]; x0: number }> = {
  sinx2: { label: "sin(x²)", tex: "\\sin(x^2)", g: (x) => x * x, dg: (x) => 2 * x, f: Math.sin, df: Math.cos, gtex: "u = x^2", ftex: "y = \\sin u", xr: [0, 2], ur: [0, 4], yr: [-1, 1], x0: 0.8 },
  exp: { label: "e^(−2x)", tex: "e^{-2x}", g: (x) => -2 * x, dg: () => -2, f: Math.exp, df: Math.exp, gtex: "u = -2x", ftex: "y = e^u", xr: [-1, 1], ur: [-2, 2], yr: [0, 7.5], x0: 0 },
  log: { label: "ln(x² + 1)", tex: "\\ln(x^2 + 1)", g: (x) => x * x + 1, dg: (x) => 2 * x, f: Math.log, df: (u) => 1 / u, gtex: "u = x^2 + 1", ftex: "y = \\ln u", xr: [-2, 2], ur: [1, 5], yr: [0, 1.7], x0: 1 },
  cube: { label: "(x² + 1)³", tex: "(x^2 + 1)^3", g: (x) => x * x + 1, dg: (x) => 2 * x, f: (u) => u ** 3, df: (u) => 3 * u * u, gtex: "u = x^2 + 1", ftex: "y = u^3", xr: [-1, 1], ur: [1, 2], yr: [1, 8], x0: 0.5 },
};

export function chainStep(id: ChainCase, x: number, dx: number) {
  const C = CHAIN_CASES[id];
  const u = C.g(x), y = C.f(u);
  const du = C.g(x + dx) - u, dy = C.f(u + du) - y;
  return { u, y, du, dy, gp: C.dg(x), fp: C.df(u), rate: C.df(u) * C.dg(x) };
}

export function ChainRuleLinks({ params }: SimProps) {
  const init = str(params, "case", "sinx2", Object.keys(CHAIN_CASES) as ChainCase[]);
  const [id, setId] = useState<ChainCase>(init);
  const C = CHAIN_CASES[id];
  const [x0, setX] = useState(num(params, "x", C.x0, -3, 3));
  const [dx, setDx] = useState(num(params, "dx", 0.1, 0.01, 0.3));
  const x = clamp(x0, C.xr[0], C.xr[1] - dx);
  const S = chainStep(id, x, dx);
  const H = 330, L = 30, Rr = W - 30;
  const rows = [
    { name: "x", tex: "x", r: C.xr, v0: x, v1: x + dx, color: "var(--math)", y: 40, d: dx },
    { name: "u", tex: C.gtex, r: C.ur, v0: S.u, v1: S.u + S.du, color: "var(--physics)", y: 150, d: S.du },
    { name: "y", tex: C.ftex, r: C.yr, v0: S.y, v1: S.y + S.dy, color: "var(--chem)", y: 260, d: S.dy },
  ];
  const maxD = Math.max(Math.abs(dx), Math.abs(S.du), Math.abs(S.dy), 1e-9);
  const K = Math.min(1200, 260 / maxD); // pixels per unit for the magnified bars (same for all three)
  return (
    <SimShell
      subject="mathematics"
      title="The Chain Rule: stretch, then stretch again"
      onReset={() => { setId(init); setX(num(params, "x", CHAIN_CASES[init].x0, -3, 3)); setDx(num(params, "dx", 0.1, 0.01, 0.3)); }}
      visual={
        <div className="relative">
          <div className="pointer-events-none absolute right-2 top-1.5 rounded bg-surface/85 px-1.5 py-0.5 text-sm"><Tex latex={`y = ${C.tex}`} /></div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A step of ${fmt(dx, 2)} in x becomes a step of ${fmt(S.du, 4)} in u (about g′(x) = ${fmt(S.gp, 3)} times as long), which becomes a step of ${fmt(S.dy, 4)} in y (about f′(u) = ${fmt(S.fp, 3)} times the u-step).`} className="block h-auto w-full select-none">
            {rows.map((row, i) => {
              const s = scale(row.r[0], row.r[1], L, Rr);
              const a = s(Math.min(row.v0, row.v1)), b = s(Math.max(row.v0, row.v1));
              const next = rows[i + 1];
              const sn = next ? scale(next.r[0], next.r[1], L, Rr) : null;
              const barW = Math.abs(row.d) * K;
              return (
                <g key={row.name}>
                  {next && sn && <polygon points={`${s(row.v0)},${row.y} ${s(row.v1)},${row.y} ${sn(next.v1)},${next.y} ${sn(next.v0)},${next.y}`} fill={row.color} opacity={0.12} />}
                  <line x1={L} x2={Rr} y1={row.y} y2={row.y} stroke="var(--muted)" strokeWidth={1.5} />
                  {[row.r[0], (row.r[0] + row.r[1]) / 2, row.r[1]].map((t) => <text key={t} x={s(t)} y={row.y - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{fmt(t, 2)}</text>)}
                  <rect x={a} y={row.y - 5} width={Math.max(2, b - a)} height={10} fill={row.color} />
                  <text x={6} y={row.y + 4} fontSize="14" fontWeight="700" fill={row.color}>{row.name}</text>
                  <rect x={W / 2 - barW / 2} y={row.y + 22} width={Math.max(1.5, barW)} height={12} rx={2} fill={row.color} opacity={0.75} />
                  <text x={W / 2} y={row.y + 52} textAnchor="middle" fontSize="12" fill="var(--ink)">Δ{row.name} = {fmt(row.d, 4)} (magnified)</text>
                </g>
              );
            })}
          </svg>
        </div>
      }
      controls={
        <>
          <Segmented label="Composition" value={id} options={(Object.keys(CHAIN_CASES) as ChainCase[]).map((v) => ({ value: v, label: CHAIN_CASES[v].label }))} onChange={(v) => { setId(v); setX(CHAIN_CASES[v].x0); }} />
          <Slider label={<>Input <Tex latex="x" /></>} value={x} min={C.xr[0]} max={C.xr[1] - dx} step={0.05} onChange={setX} />
          <Slider label={<>Step <Tex latex="\Delta x" /></>} value={dx} min={0.01} max={0.3} step={0.01} onChange={setDx} />
          <Note><Tex fit latex={`\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx} = ${fmt(S.fp, 3)} \\times ${fmt(S.gp, 3)} = ${fmt(S.rate, 3)}`} /></Note>
          <Note tone="muted">The bars under each line use one common magnification, so their lengths compare directly. A negative step means the interval is flipped.</Note>
        </>
      }
      readouts={[
        { label: "du/dx = g′(x)", value: fmt(S.gp, 4) },
        { label: "dy/du = f′(g(x))", value: fmt(S.fp, 4) },
        { label: "Δy/Δx (measured)", value: fmt(S.dy / dx, 4) },
        { label: "dy/dx (Chain Rule)", value: fmt(S.rate, 4), emphasis: true },
      ]}
      assumptions={[
        "Each number line has its own scale; the shaded bands show where the x-step lands on the u-line and then the y-line.",
        "For a small step, Δu ≈ g′(x)Δx and Δy ≈ f′(u)Δu, so Δy/Δx ≈ f′(g(x))·g′(x); the match improves as Δx shrinks.",
        "f′ is evaluated at u = g(x), the inside value, not at x.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Inverse functions: reflected graphs, reciprocal slopes
// ---------------------------------------------------------------------------

/** Solves f(x) = y on [lo, hi] for an increasing f, by bisection. */
export function invert(f: (x: number) => number, y: number, lo: number, hi: number) {
  let a = lo, b = hi;
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) < y) a = m; else b = m; }
  return (a + b) / 2;
}

export type InvCase = "cubic" | "exp" | "sin" | "tan";
export const INV_CASES: Record<InvCase, { label: string; tex: string; itex: string; f: (x: number) => number; d: (x: number) => number; dom: [number, number]; xr: [number, number]; yr: [number, number]; a0: number; note: string }> = {
  cubic: { label: "x³ + x", tex: "f(x) = x^3 + x", itex: "f^{-1}", f: (x) => x ** 3 + x, d: (x) => 3 * x * x + 1, dom: [-1.5, 1.5], xr: [-6, 6], yr: [-5, 5], a0: 1, note: "f(1) = 2, f′(1) = 4, so (f⁻¹)′(2) = 1/4. No formula for f⁻¹ is needed." },
  exp: { label: "eˣ and ln x", tex: "f(x) = e^x", itex: "\\ln x", f: Math.exp, d: Math.exp, dom: [-3, 1.6], xr: [-3.6, 6], yr: [-3, 5], a0: 1, note: "At (a, eᵃ) the slope is eᵃ; at the mirror point (eᵃ, a) on ln x it is 1/eᵃ = 1/x." },
  sin: { label: "sin x and arcsin x", tex: "f(x) = \\sin x", itex: "\\arcsin x", f: Math.sin, d: Math.cos, dom: [-Math.PI / 2, Math.PI / 2], xr: [-2.4, 2.4], yr: [-2, 2], a0: 0.5, note: "The slope of arcsin at b = sin a is 1/cos a = 1/√(1 − b²)." },
  tan: { label: "tan x and arctan x", tex: "f(x) = \\tan x", itex: "\\arctan x", f: Math.tan, d: (x) => 1 / Math.cos(x) ** 2, dom: [-1.35, 1.35], xr: [-5.4, 5.4], yr: [-4.5, 4.5], a0: 0.8, note: "The slope of arctan at b = tan a is cos² a = 1/(1 + b²)." },
};

export function InverseSlopes({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(INV_CASES) as InvCase[]);
  const [id, setId] = useState<InvCase>(init);
  const C = INV_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a0, -3, 3));
  const a = clamp(a0, C.dom[0] + 0.05, C.dom[1] - 0.05);
  const b = C.f(a), m = C.d(a);
  const H = 400;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const pts: [number, number][] = [];
  for (let i = 0; i <= 300; i++) { const x = C.dom[0] + ((C.dom[1] - C.dom[0]) * i) / 300; pts.push([x, C.f(x)]); }
  const inside = (p: [number, number]) => p[0] > C.xr[0] - 2 && p[0] < C.xr[1] + 2 && p[1] > C.yr[0] - 2 && p[1] < C.yr[1] + 2;
  const fPts = pts.filter(inside), iPts = pts.map(([x, y]) => [y, x] as [number, number]).filter(inside);
  const run = 0.8;
  const line = (px: number, py: number, slope: number) => fnPath((x) => py + slope * (x - px), C.xr[0], C.xr[1], sx, sy, C.yr, 2);
  const wrong = id === "cubic" ? C.d(b) : NaN;
  return (
    <SimShell
      subject="mathematics"
      title="Derivatives of inverse functions"
      onReset={() => { setId(init); setA(num(params, "a", INV_CASES[init].a0, -3, 3)); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={`${C.tex}\\ \\text{and}\\ ${C.itex}`} />}
          label={`f (purple) and its inverse (blue), mirror images across y = x. At (${fmt(a, 2)}, ${fmt(b, 2)}) f has slope ${fmt(m, 3)}; at the mirror point (${fmt(b, 2)}, ${fmt(a, 2)}) the inverse has slope ${fmt(1 / m, 3)}.`}>
          <line x1={sx(Math.max(C.xr[0], C.yr[0]))} y1={sy(Math.max(C.xr[0], C.yr[0]))} x2={sx(Math.min(C.xr[1], C.yr[1]))} y2={sy(Math.min(C.xr[1], C.yr[1]))} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 5" />
          <path d={line(a, b, m)} stroke="var(--math)" strokeWidth={1.5} opacity={0.6} fill="none" />
          <path d={line(b, a, 1 / m)} stroke="var(--physics)" strokeWidth={1.5} opacity={0.6} fill="none" />
          <path d={pointsPath(fPts, sx, sy)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <path d={pointsPath(iPts, sx, sy)} stroke="var(--physics)" strokeWidth={3.5} fill="none" />
          {/* slope triangles: run then rise for f, and the swapped triangle for f⁻¹ */}
          <path d={`M${sx(a)},${sy(b)} L${sx(a + run)},${sy(b)} L${sx(a + run)},${sy(b + m * run)}`} stroke="var(--chem)" strokeWidth={2.5} fill="none" />
          <path d={`M${sx(b)},${sy(a)} L${sx(b)},${sy(a + run)} L${sx(b + m * run)},${sy(a + run)}`} stroke="var(--chem)" strokeWidth={2.5} fill="none" />
          <line x1={sx(a)} y1={sy(b)} x2={sx(b)} y2={sy(a)} stroke="var(--muted)" strokeDasharray="2 4" />
          <circle cx={sx(a)} cy={sy(b)} r={6} fill="var(--math)" />
          <circle cx={sx(b)} cy={sy(a)} r={6} fill="var(--physics)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Function" value={id} options={(Object.keys(INV_CASES) as InvCase[]).map((v) => ({ value: v, label: INV_CASES[v].label }))} onChange={(v) => { setId(v); setA(INV_CASES[v].a0); }} />
          <Slider label={<>Point on f: <Tex latex="x = a" /></>} value={a} min={C.dom[0] + 0.05} max={C.dom[1] - 0.05} step={0.05} onChange={setA} />
          <Note tone="muted">The orange slope triangles are mirror images: f's run becomes f⁻¹'s rise, so the slopes are reciprocals. {C.note}</Note>
        </>
      }
      readouts={[
        { label: "a", value: fmt(a, 3) },
        { label: "b = f(a)", value: fmt(b, 4) },
        { label: "f′(a)", value: fmt(m, 4) },
        { label: "(f⁻¹)′(b) = 1/f′(a)", value: fmt(1 / m, 4), emphasis: true },
        ...(Number.isFinite(wrong) ? [{ label: "f′(b), wrong point", value: fmt(wrong, 4) }] : []),
      ]}
      assumptions={[
        "The inverse is drawn by swapping the coordinates of every point of f, which reflects the graph across y = x.",
        "(f⁻¹)′(b) = 1/f′(f⁻¹(b)) = 1/f′(a): the derivative of f is evaluated at a, the input of f, not at b.",
        "sin and tan are restricted to intervals where they are one-to-one, so arcsin and arctan exist.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Implicit curves x² + bxy + cy² = d: horizontal and vertical tangents
// ---------------------------------------------------------------------------

export type ImpCase = "example" | "circle" | "ellipse" | "tilted";
export const IMP_CASES: Record<ImpCase, { label: string; tex: string; b: number; c: number; d: number; L: number }> = {
  example: { label: "x² + xy + y² = 3", tex: "x^2 + xy + y^2 = 3", b: 1, c: 1, d: 3, L: 3 },
  circle: { label: "x² + y² = 25", tex: "x^2 + y^2 = 25", b: 0, c: 1, d: 25, L: 6.5 },
  ellipse: { label: "x² + 4y² = 16", tex: "x^2 + 4y^2 = 16", b: 0, c: 4, d: 16, L: 5 },
  tilted: { label: "x² − xy + y² = 3", tex: "x^2 - xy + y^2 = 3", b: -1, c: 1, d: 3, L: 3 },
};

/** Point of x² + bxy + cy² = d in direction θ (the curve is a closed loop around the origin). */
export function quadPoint(b: number, c: number, d: number, th: number): [number, number] {
  const co = Math.cos(th), si = Math.sin(th);
  const r = Math.sqrt(d / (co * co + b * co * si + c * si * si));
  return [r * co, r * si];
}
/** Points with horizontal tangents (2x + by = 0) and vertical tangents (bx + 2cy = 0). */
export function quadTangents(b: number, c: number, d: number) {
  const along = (vx: number, vy: number) => { const t = Math.atan2(vy, vx); return [quadPoint(b, c, d, t), quadPoint(b, c, d, t + Math.PI)]; };
  return { horizontal: along(b, -2), vertical: along(2 * c, -b) };
}

export function ImplicitTangents({ params }: SimProps) {
  const init = str(params, "case", "example", Object.keys(IMP_CASES) as ImpCase[]);
  const [id, setId] = useState<ImpCase>(init);
  const [deg, setDeg] = useState(num(params, "angle", 30, 0, 360));
  const C = IMP_CASES[id];
  const [x, y] = quadPoint(C.b, C.c, C.d, (deg * Math.PI) / 180);
  const N = 2 * x + C.b * y, D = C.b * x + 2 * C.c * y;
  const slope = -N / D;
  const vert = Math.abs(D) < 1e-6, horiz = Math.abs(N) < 1e-6;
  const H = 400;
  const xr: [number, number] = [-1.2 * C.L, 1.2 * C.L], yr: [number, number] = [-C.L, C.L];
  const { sx, sy } = makeScales(xr, yr, H);
  const curve: [number, number][] = Array.from({ length: 361 }, (_, i) => quadPoint(C.b, C.c, C.d, (i * Math.PI) / 180));
  const T = quadTangents(C.b, C.c, C.d);
  const lineThrough = (vx: number, vy: number) => { const s = 3 * C.L / Math.hypot(vx, vy); return { x1: sx(-vx * s), y1: sy(-vy * s), x2: sx(vx * s), y2: sy(vy * s) }; };
  const tangent = vert ? { x1: sx(x), y1: 0, x2: sx(x), y2: H } : { x1: sx(xr[0]), y1: sy(y + slope * (xr[0] - x)), x2: sx(xr[1]), y2: sy(y + slope * (xr[1] - x)) };
  const behave = horiz ? "horizontal tangent" : vert ? "vertical tangent" : slope > 0 ? "rising (dy/dx > 0)" : "falling (dy/dx < 0)";
  return (
    <SimShell
      subject="mathematics"
      title="Tangents to an implicit curve"
      onReset={() => { setId(init); setDeg(num(params, "angle", 30, 0, 360)); }}
      visual={
        <Panel xr={xr} yr={yr} h={H} title={<Tex latex={C.tex} />}
          label={`The curve ${C.label} with a point at (${fmt(x, 2)}, ${fmt(y, 2)}), where dy/dx is ${vert ? "undefined (vertical tangent)" : fmt(slope, 3)}. Horizontal tangents at ${T.horizontal.map((p) => `(${fmt(p[0], 2)}, ${fmt(p[1], 2)})`).join(" and ")}; vertical tangents at ${T.vertical.map((p) => `(${fmt(p[0], 2)}, ${fmt(p[1], 2)})`).join(" and ")}.`}>
          <line {...lineThrough(C.b, -2)} stroke="var(--success)" strokeWidth={1.5} strokeDasharray="6 5" />
          <line {...lineThrough(2 * C.c, -C.b)} stroke="var(--chem)" strokeWidth={1.5} strokeDasharray="6 5" />
          <path d={pointsPath(curve, sx, sy)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          <line {...tangent} stroke="var(--ink)" strokeWidth={2} />
          {T.horizontal.map((p, i) => <g key={`h${i}`}><line x1={sx(p[0]) - 16} x2={sx(p[0]) + 16} y1={sy(p[1])} y2={sy(p[1])} stroke="var(--success)" strokeWidth={3} /><circle cx={sx(p[0])} cy={sy(p[1])} r={5} fill="var(--success)" /></g>)}
          {T.vertical.map((p, i) => <g key={`v${i}`}><line x1={sx(p[0])} x2={sx(p[0])} y1={sy(p[1]) - 16} y2={sy(p[1]) + 16} stroke="var(--chem)" strokeWidth={3} /><circle cx={sx(p[0])} cy={sy(p[1])} r={5} fill="var(--chem)" /></g>)}
          <circle cx={sx(x)} cy={sy(y)} r={7} fill="var(--ink)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Curve" value={id} options={(Object.keys(IMP_CASES) as ImpCase[]).map((v) => ({ value: v, label: IMP_CASES[v].label }))} onChange={setId} />
          <Slider label="Move the point around the curve" value={deg} min={0} max={360} step={1} unit="°" onChange={setDeg} />
          <Note><Tex fit latex={`\\frac{dy}{dx} = -\\frac{2x ${C.b === 0 ? "" : C.b > 0 ? "+ y" : "- y"}}{${C.b === 0 ? "" : C.b > 0 ? "x +" : "-x +"} ${2 * C.c}y}`} /></Note>
          <Note tone="muted"><span className="font-semibold text-success">Green dashed line</span>: numerator = 0. It meets the curve at the horizontal tangents. <span className="font-semibold text-chem">Orange dashed line</span>: denominator = 0, which meets it at the vertical tangents.</Note>
        </>
      }
      readouts={[
        { label: "Point (x, y)", value: `(${fmt(x, 3)}, ${fmt(y, 3)})` },
        { label: "Numerator 2x + by", value: fmt(N, 3) },
        { label: "Denominator bx + 2cy", value: fmt(D, 3) },
        { label: "dy/dx", value: vert ? "undefined" : fmt(slope, 3), emphasis: true },
        { label: "Here the curve is", value: behave },
      ]}
      assumptions={[
        "Differentiating x² + bxy + cy² = d implicitly gives dy/dx = −(2x + by)/(bx + 2cy).",
        "Each point is found exactly from the equation, by going out from the origin in the chosen direction until the equation holds.",
        "A point only counts as a tangent point if it is on the curve: the dashed lines are where the numerator or denominator is 0, and only their crossings with the curve matter.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Rates of change in context, estimated from a table and exact
// ---------------------------------------------------------------------------

export type CtxCase = "coffee" | "tank" | "cost" | "bacteria" | "circle";
export const CTX_CASES: Record<CtxCase, { label: string; tex: string; f: (x: number) => number; d: (x: number) => number; xr: [number, number]; yr: [number, number]; a0: number; step0: number; xVar: string; xUnit: string; xUnitOne: string; yUnit: string; quantity: string; up: string; down: string; xAt: (x: number) => string }> = {
  coffee: { label: "Coffee", tex: "T(t) = 20 + 70e^{-0.08t}", f: (t) => 20 + 70 * Math.exp(-0.08 * t), d: (t) => -5.6 * Math.exp(-0.08 * t), xr: [0, 30], yr: [0, 100], a0: 7, step0: 5, xVar: "t", xUnit: "min", xUnitOne: "minute", yUnit: "°C", quantity: "the coffee's temperature", up: "rising", down: "falling", xAt: (x) => `t = ${fmt(x, 2)} min` },
  tank: { label: "Water tank", tex: "V(t) = 60 + 4t - t^2", f: (t) => 60 + 4 * t - t * t, d: (t) => 4 - 2 * t, xr: [0, 10], yr: [0, 70], a0: 3, step0: 1, xVar: "t", xUnit: "min", xUnitOne: "minute", yUnit: "L", quantity: "the water in the tank", up: "increasing", down: "decreasing", xAt: (x) => `${fmt(x, 2)} minutes after noon` },
  cost: { label: "Cost", tex: "C(q) = 2000 + 15q - 0.01q^2", f: (q) => 2000 + 15 * q - 0.01 * q * q, d: (q) => 15 - 0.02 * q, xr: [0, 600], yr: [0, 8000], a0: 200, step0: 50, xVar: "q", xUnit: "items", xUnitOne: "item", yUnit: "$", quantity: "the total cost", up: "increasing", down: "decreasing", xAt: (x) => `q = ${fmt(x, 0)} items` },
  bacteria: { label: "Bacteria", tex: "N(t) = 500e^{0.2t}", f: (t) => 500 * Math.exp(0.2 * t), d: (t) => 100 * Math.exp(0.2 * t), xr: [0, 10], yr: [0, 4000], a0: 5, step0: 1, xVar: "t", xUnit: "h", xUnitOne: "hour", yUnit: "bacteria", quantity: "the population", up: "growing", down: "shrinking", xAt: (x) => `t = ${fmt(x, 2)} h` },
  circle: { label: "Circle area", tex: "A(r) = \\pi r^2", f: (r) => Math.PI * r * r, d: (r) => 2 * Math.PI * r, xr: [0, 8], yr: [0, 210], a0: 5, step0: 1, xVar: "r", xUnit: "cm", xUnitOne: "cm of radius", yUnit: "cm²", quantity: "the area", up: "increasing", down: "decreasing", xAt: (x) => `r = ${fmt(x, 2)} cm` },
};

/** Difference quotient from the nearest table values around a (symmetric when a is a table entry). */
export function bracketEstimate(f: (x: number) => number, a: number, step: number, lo: number, hi: number) {
  const k = (a - lo) / step;
  const onGrid = Math.abs(k - Math.round(k)) < 1e-9;
  let x1 = onGrid ? a - step : lo + Math.floor(k) * step;
  let x2 = onGrid ? a + step : lo + Math.ceil(k) * step;
  if (x1 < lo - 1e-9) { x1 = a; x2 = a + step; }
  if (x2 > hi + 1e-9) { x2 = a; x1 = a - step; }
  return { x1, x2, est: (f(x2) - f(x1)) / (x2 - x1) };
}

const unitFmt = (v: number, u: string) => (u === "$" ? `$${fmt(v, 2)}` : `${fmt(v, 2)} ${u}`);

export function RateInContext({ params }: SimProps) {
  const init = str(params, "case", "coffee", Object.keys(CTX_CASES) as CtxCase[]);
  const [id, setId] = useState<CtxCase>(init);
  const C = CTX_CASES[id];
  const [a0, setA] = useState(num(params, "a", C.a0, 0, 600));
  const [stepMul, setStepMul] = useState(num(params, "spacing", 1, 0.2, 2));
  const a = clamp(a0, C.xr[0], C.xr[1]);
  const step = C.step0 * stepMul;
  const fa = C.f(a), da = C.d(a);
  const E = bracketEstimate(C.f, a, step, C.xr[0], C.xr[1]);
  const H = 320;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const table: number[] = [];
  for (let x = C.xr[0]; x <= C.xr[1] + 1e-9; x += step) table.push(Number(x.toFixed(6)));
  const nearest = table.reduce((best, x, i) => (Math.abs(x - a) < Math.abs(table[best] - a) ? i : best), 0);
  const shown = table.slice(Math.max(0, Math.min(nearest - 2, table.length - 5)), Math.max(0, Math.min(nearest - 2, table.length - 5)) + 5);
  const rateWord = Math.abs(da) < 1e-9 ? "not changing" : da > 0 ? C.up : C.down;
  const perUnit = C.yUnit === "$" ? "dollars" : C.yUnit;
  const sentence = Math.abs(da) < 1e-9 ? `At ${C.xAt(a)}, ${C.quantity} is momentarily not changing.` : `At ${C.xAt(a)}, ${C.quantity} is ${rateWord} at about ${fmt(Math.abs(da), 2)} ${perUnit} per ${C.xUnitOne}.`;
  return (
    <SimShell
      subject="mathematics"
      title="The derivative in context"
      onReset={() => { setId(init); setA(num(params, "a", CTX_CASES[init].a0, 0, 600)); setStepMul(num(params, "spacing", 1, 0.2, 2)); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={C.tex} />} label={`Graph of ${C.quantity} against ${C.xVar}. ${sentence} The table estimate from ${C.xVar} = ${fmt(E.x1, 2)} and ${fmt(E.x2, 2)} is ${fmt(E.est, 3)}.`}>
          <path d={fnPath((x) => fa + da * (x - a), C.xr[0], C.xr[1], sx, sy, C.yr, 2)} stroke="var(--chem)" strokeWidth={2.5} fill="none" />
          <path d={fnPath((x) => C.f(E.x1) + E.est * (x - E.x1), C.xr[0], C.xr[1], sx, sy, C.yr, 2)} stroke="var(--physics)" strokeWidth={2} strokeDasharray="7 5" fill="none" />
          <path d={fnPath(C.f, C.xr[0], C.xr[1], sx, sy, C.yr)} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          {table.map((x) => <circle key={x} cx={sx(x)} cy={sy(C.f(x))} r={x === E.x1 || x === E.x2 ? 5.5 : 3.5} fill={x === E.x1 || x === E.x2 ? "var(--physics)" : "var(--surface)"} stroke="var(--physics)" strokeWidth={1.5} />)}
          <circle cx={sx(a)} cy={sy(fa)} r={6.5} fill="var(--chem)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Situation" value={id} options={(Object.keys(CTX_CASES) as CtxCase[]).map((v) => ({ value: v, label: CTX_CASES[v].label }))} onChange={(v) => { setId(v); setA(CTX_CASES[v].a0); }} />
          <Slider label={<>Input <Tex latex={C.xVar} /></>} value={a} min={C.xr[0]} max={C.xr[1]} step={(C.xr[1] - C.xr[0]) / 300} unit={C.xUnit} onChange={setA} format={(v) => fmt(v, C.xr[1] > 100 ? 0 : 2)} />
          <Slider label="Table spacing" value={stepMul} min={0.2} max={2} step={0.2} format={() => `${fmt(step, 2)} ${C.xUnit}`} onChange={setStepMul} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="text-left text-muted"><th className="py-1 font-semibold">{C.xVar} ({C.xUnit})</th>{shown.map((x) => <td key={x} className={x === E.x1 || x === E.x2 ? "font-bold text-physics" : ""}>{fmt(x, 2)}</td>)}</tr></thead>
              <tbody><tr className="border-t border-line"><th className="py-1 text-left font-semibold text-muted">value ({C.yUnit})</th>{shown.map((x) => <td key={x} className={x === E.x1 || x === E.x2 ? "font-bold text-physics" : ""}>{fmt(C.f(x), C.yr[1] > 1000 ? 0 : 1)}</td>)}</tr></tbody>
            </table>
          </div>
          <p className="rounded-lg bg-math-soft px-3 py-2 text-sm">{sentence}</p>
        </>
      }
      readouts={[
        { label: "Amount", value: unitFmt(fa, C.yUnit) },
        { label: `Rate (${perUnit} per ${C.xUnitOne})`, value: fmt(da, 3), emphasis: true },
        { label: "Table estimate", value: fmt(E.est, 3) },
        { label: "Estimate error", value: fmt(E.est - da, 3) },
      ]}
      assumptions={[
        "The orange line is the exact tangent; the blue dashed line is the secant through the two closest table values on either side of the input.",
        "The derivative's units are output units per input unit. The amount and the rate are different things: one is a value, the other how fast it changes.",
        "These are simple models chosen to match the lesson's examples, not measured data.",
      ]}
    />
  );
}

