// Group m4 calculus simulations: areas between curves, volumes about other
// axes, arc length (graphs and parametric curves) and polar areas.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { clamp, makeScales, Note, Panel, pointsPath, simpson, str, W } from "./m4-common";

const sample = (n: number, a: number, b: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// ---------------------------------------------------------------------------
// Area between curves (vertical or horizontal strips)
// ---------------------------------------------------------------------------

type Orient = "vertical" | "horizontal";
interface StripSetup { lo: number; hi: number; hiFn: (t: number) => number; loFn: (t: number) => number; splits: number[]; setup: string; hiName: (t: number) => string }
export type AreaCase = "linequad" | "parabolaline" | "ystrips" | "cubic" | "sincos";
export const AREA_CASES: Record<AreaCase, { label: string; title: string; curves: { kind: "x" | "y"; f: (t: number) => number; r: [number, number]; color: string }[]; xr: [number, number]; yr: [number, number]; exact: number; exactTex: string; vertical?: StripSetup; horizontal?: StripSetup; signed?: { value: number; tex: string } }> = {
  linequad: {
    label: "y = x, y = x²", title: "y = x \\text{ and } y = x^2", xr: [-0.5, 1.6], yr: [-0.3, 1.3], exact: 1 / 6, exactTex: "\\tfrac{1}{6}",
    curves: [{ kind: "x", f: (x) => x, r: [-0.5, 1.6], color: "var(--math)" }, { kind: "x", f: (x) => x * x, r: [-0.5, 1.6], color: "var(--physics)" }],
    vertical: { lo: 0, hi: 1, hiFn: (x) => x, loFn: (x) => x * x, splits: [], setup: "\\int_0^1 (x - x^2)\\,dx", hiName: () => "y = x" },
    horizontal: { lo: 0, hi: 1, hiFn: (y) => Math.sqrt(y), loFn: (y) => y, splits: [], setup: "\\int_0^1 (\\sqrt{y} - y)\\,dy", hiName: () => "x = √y" },
  },
  parabolaline: {
    label: "4 − x², x + 2", title: "y = 4 - x^2 \\text{ and } y = x + 2", xr: [-3, 2.5], yr: [-1.5, 5], exact: 4.5, exactTex: "4.5",
    curves: [{ kind: "x", f: (x) => 4 - x * x, r: [-3, 2.5], color: "var(--math)" }, { kind: "x", f: (x) => x + 2, r: [-3, 2.5], color: "var(--physics)" }],
    vertical: { lo: -2, hi: 1, hiFn: (x) => 4 - x * x, loFn: (x) => x + 2, splits: [], setup: "\\int_{-2}^{1} (2 - x - x^2)\\,dx", hiName: () => "y = 4 − x²" },
  },
  ystrips: {
    label: "x = y², x = y + 2", title: "x = y^2 \\text{ and } x = y + 2", xr: [-1, 5], yr: [-2, 3], exact: 4.5, exactTex: "4.5",
    curves: [{ kind: "y", f: (y) => y * y, r: [-1.8, 2.2], color: "var(--math)" }, { kind: "y", f: (y) => y + 2, r: [-2, 3], color: "var(--physics)" }],
    horizontal: { lo: -1, hi: 2, hiFn: (y) => y + 2, loFn: (y) => y * y, splits: [], setup: "\\int_{-1}^{2} (y + 2 - y^2)\\,dy", hiName: () => "x = y + 2 (right)" },
    vertical: { lo: 0, hi: 4, hiFn: (x) => Math.sqrt(x), loFn: (x) => (x < 1 ? -Math.sqrt(x) : x - 2), splits: [1], setup: "\\int_0^1 2\\sqrt{x}\\,dx + \\int_1^4 (\\sqrt{x} - x + 2)\\,dx", hiName: () => "y = √x" },
  },
  cubic: {
    label: "x³ and x", title: "y = x^3 \\text{ and } y = x", xr: [-1.6, 1.6], yr: [-1.3, 1.3], exact: 0.5, exactTex: "\\tfrac{1}{2}",
    curves: [{ kind: "x", f: (x) => x ** 3, r: [-1.6, 1.6], color: "var(--math)" }, { kind: "x", f: (x) => x, r: [-1.6, 1.6], color: "var(--physics)" }],
    vertical: { lo: -1, hi: 1, hiFn: (x) => Math.max(x, x ** 3), loFn: (x) => Math.min(x, x ** 3), splits: [0], setup: "\\int_{-1}^{0} (x^3 - x)\\,dx + \\int_0^1 (x - x^3)\\,dx", hiName: (x) => (x < 0 ? "y = x³" : "y = x") },
    signed: { value: 0, tex: "\\int_{-1}^{1} (x - x^3)\\,dx" },
  },
  sincos: {
    label: "sin x and cos x", title: "y = \\sin x \\text{ and } y = \\cos x", xr: [-0.3, 3.5], yr: [-1.3, 1.3], exact: 2 * Math.SQRT2, exactTex: "2\\sqrt{2}",
    curves: [{ kind: "x", f: Math.sin, r: [-0.3, 3.5], color: "var(--math)" }, { kind: "x", f: Math.cos, r: [-0.3, 3.5], color: "var(--physics)" }],
    vertical: { lo: 0, hi: Math.PI, hiFn: (x) => Math.max(Math.sin(x), Math.cos(x)), loFn: (x) => Math.min(Math.sin(x), Math.cos(x)), splits: [Math.PI / 4], setup: "\\int_0^{\\pi/4} (\\cos x - \\sin x)\\,dx + \\int_{\\pi/4}^{\\pi} (\\sin x - \\cos x)\\,dx", hiName: (x) => (x < Math.PI / 4 ? "y = cos x" : "y = sin x") },
    signed: { value: 2, tex: "\\int_0^{\\pi} (\\sin x - \\cos x)\\,dx" },
  },
};

/** Area from a strip setup, integrating (high − low) piece by piece. */
export function stripArea(S: StripSetup) {
  const pts = [S.lo, ...S.splits, S.hi];
  let a = 0;
  for (let i = 1; i < pts.length; i++) a += simpson((t) => S.hiFn(t) - S.loFn(t), pts[i - 1], pts[i], 4000);
  return a;
}
export const stripSum = (S: StripSetup, n: number) => { const d = (S.hi - S.lo) / n; let s = 0; for (let i = 0; i < n; i++) { const t = S.lo + (i + 0.5) * d; s += (S.hiFn(t) - S.loFn(t)) * d; } return s; };

export function AreaBetween({ params }: SimProps) {
  const init = str(params, "case", "linequad", Object.keys(AREA_CASES) as AreaCase[]);
  const [id, setId] = useState<AreaCase>(init);
  const C = AREA_CASES[id];
  const orients = (["vertical", "horizontal"] as Orient[]).filter((o) => C[o]);
  const initO = str(params, "strips", orients[0], orients);
  const [o0, setO] = useState<Orient>(initO);
  const orient: Orient = C[o0] ? o0 : orients[0];
  const S = C[orient]!;
  const [n, setN] = useState(num(params, "n", 8, 1, 40));
  const [pos, setPos] = useState(num(params, "pos", 0.4, 0, 1));
  const H = 340;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const P = (u: number, v: number) => (orient === "vertical" ? [sx(u), sy(v)] : [sx(v), sy(u)]); // u along the axis of integration
  const d = (S.hi - S.lo) / n;
  const strips: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = S.lo + i * d, tm = t0 + d / 2;
    const [x1, y1] = P(t0, S.hiFn(tm)), [x2, y2] = P(t0 + d, S.loFn(tm));
    strips.push(<rect key={i} x={Math.min(x1, x2)} y={Math.min(y1, y2)} width={Math.abs(x2 - x1)} height={Math.abs(y2 - y1)} fill="var(--math)" opacity={0.16} stroke="var(--math)" strokeWidth={0.8} />);
  }
  const region: string[] = [];
  sample(200, S.lo, S.hi).forEach((t) => region.push(P(t, S.hiFn(t)).map((v) => v.toFixed(1)).join(",")));
  sample(200, S.lo, S.hi).reverse().forEach((t) => region.push(P(t, S.loFn(t)).map((v) => v.toFixed(1)).join(",")));
  const tp = S.lo + pos * (S.hi - S.lo);
  const [hx, hy] = P(tp, S.hiFn(tp)), [lx, ly] = P(tp, S.loFn(tp));
  const exact = stripArea(S);
  const curvePts = (c: (typeof C.curves)[number]) => sample(300, c.r[0], c.r[1]).map((t) => (c.kind === "x" ? [t, c.f(t)] : [c.f(t), t]) as [number, number]);
  const v = orient === "vertical" ? "x" : "y";
  return (
    <SimShell
      subject="mathematics"
      title="Area between curves"
      onReset={() => { setId(init); setO(initO); setN(num(params, "n", 8, 1, 40)); setPos(num(params, "pos", 0.4, 0, 1)); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={C.title} />}
          label={`The region between ${C.label}, sliced into ${n} ${orient} strips. Area ${fmt(exact, 4)}; the strips add to ${fmt(stripSum(S, n), 4)}.`}>
          <polygon points={region.join(" ")} fill="var(--success)" opacity={0.15} />
          {strips}
          {S.splits.map((t) => (orient === "vertical" ? <line key={t} x1={sx(t)} x2={sx(t)} y1={0} y2={H} stroke="var(--chem)" strokeDasharray="5 4" /> : <line key={t} x1={0} x2={W} y1={sy(t)} y2={sy(t)} stroke="var(--chem)" strokeDasharray="5 4" />))}
          {C.curves.map((c, i) => <path key={i} d={pointsPath(curvePts(c), sx, sy)} stroke={c.color} strokeWidth={3} fill="none" />)}
          <line x1={hx} y1={hy} x2={lx} y2={ly} stroke="var(--chem)" strokeWidth={5} strokeLinecap="round" />
          <circle cx={hx} cy={hy} r={4.5} fill="var(--ink)" /><circle cx={lx} cy={ly} r={4.5} fill="var(--ink)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Region" value={id} options={(Object.keys(AREA_CASES) as AreaCase[]).map((k) => ({ value: k, label: AREA_CASES[k].label }))} onChange={(k) => { setId(k); setO(AREA_CASES[k].vertical ? "vertical" : "horizontal"); }} />
          {orients.length > 1 && <Segmented<Orient> label="Strips" value={orient} options={orients.map((k) => ({ value: k, label: k === "vertical" ? "Vertical (dx)" : "Horizontal (dy)" }))} onChange={setO} />}
          <Slider label="Number of strips" value={n} min={1} max={40} step={1} onChange={setN} />
          <Slider label={<>Sample strip at <Tex latex={v} /></>} value={pos} min={0} max={1} step={0.005} format={() => fmt(tp, 3)} onChange={setPos} />
          <Note><Tex fit latex={`A = ${S.setup} = ${C.exactTex}`} /></Note>
          {S.splits.length > 0 && <Note tone="muted">The dashed line marks where the {orient === "vertical" ? "top or bottom" : "right or left"} boundary changes, so the integral splits there.</Note>}
        </>
      }
      readouts={[
        { label: orient === "vertical" ? "Strip height top − bottom" : "Strip length right − left", value: fmt(S.hiFn(tp) - S.loFn(tp), 4) },
        { label: orient === "vertical" ? "Top curve here" : "Right curve here", value: S.hiName(tp) },
        { label: `Sum of ${n} strips`, value: fmt(stripSum(S, n), 4) },
        { label: "Exact area", value: fmt(exact, 4), emphasis: true },
        ...(C.signed ? [{ label: "Signed integral (no split)", value: fmt(C.signed.value, 4) }] : []),
      ]}
      assumptions={[
        "Each strip uses the boundary heights at its midpoint; as the number of strips grows, the sum approaches the integral.",
        "The exact area integrates (top − bottom) or (right − left) on each piece, split wherever the boundary curves change role.",
        "Without splitting, positive and negative pieces cancel: for x³ and x the signed integral over [−1, 1] is 0 even though the area is 1/2.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Volumes of revolution about a horizontal line y = k
// ---------------------------------------------------------------------------

export type RevCase = "disc" | "washer" | "under";
export const REV_CASES: Record<RevCase, { label: string; title: string; top: (x: number) => number; bottom: (x: number) => number; a: number; b: number; k0: number; kRange: [number, number]; xr: [number, number] }> = {
  disc: { label: "√x up to y = 2", title: "y = \\sqrt{x},\\ y = 2,\\ 0 \\le x \\le 4", top: () => 2, bottom: Math.sqrt, a: 0, b: 4, k0: 2, kRange: [-2, 4], xr: [-0.4, 4.6] },
  washer: { label: "y = x and y = x²", title: "y = x \\text{ and } y = x^2", top: (x) => x, bottom: (x) => x * x, a: 0, b: 1, k0: -1, kRange: [-2, 3], xr: [-0.15, 1.15] },
  under: { label: "Under √x", title: "y = \\sqrt{x},\\ y = 0,\\ 0 \\le x \\le 4", top: Math.sqrt, bottom: () => 0, a: 0, b: 4, k0: 0, kRange: [-2, 4], xr: [-0.4, 4.6] },
};

/** Outer and inner radius at x for revolution about y = k, or null if the axis cuts through the region there. */
export function washerRadii(id: RevCase, k: number, x: number) {
  const C = REV_CASES[id];
  const dt = C.top(x) - k, db = C.bottom(x) - k;
  if (dt > 1e-12 && db < -1e-12) return null;
  return { R: Math.max(Math.abs(dt), Math.abs(db)), r: Math.min(Math.abs(dt), Math.abs(db)) };
}
export function revolveVolume(id: RevCase, k: number) {
  const C = REV_CASES[id];
  for (const x of sample(200, C.a, C.b)) if (washerRadii(id, k, x) === null) return null;
  return Math.PI * simpson((x) => { const w = washerRadii(id, k, x)!; return w.R * w.R - w.r * w.r; }, C.a, C.b, 2000);
}

export function RevolveAxis({ params }: SimProps) {
  const init = str(params, "case", "washer", Object.keys(REV_CASES) as RevCase[]);
  const [id, setId] = useState<RevCase>(init);
  const C = REV_CASES[id];
  const [k0, setK] = useState(num(params, "k", C.k0, -2, 4));
  const [xs0, setXs] = useState(num(params, "x", (C.a + C.b) / 2, 0, 4));
  const k = clamp(k0, C.kRange[0], C.kRange[1]);
  const xs = clamp(xs0, C.a, C.b);
  const V = revolveVolume(id, k);
  const w = washerRadii(id, k, xs);
  const xsS = sample(160, C.a, C.b);
  const tops = xsS.map(C.top), bots = xsS.map(C.bottom);
  const yMax = Math.max(...tops, 2 * k - Math.min(...bots), k), yMin = Math.min(...bots, 2 * k - Math.max(...tops), k);
  const pad = (yMax - yMin) * 0.08 + 0.1;
  const yr: [number, number] = [yMin - pad, yMax + pad];
  const H = 300;
  const s = makeScales(C.xr, yr, H);
  const regionPts = (f: (y: number) => number) => [...xsS.map((x) => [x, f(C.top(x))] as [number, number]), ...xsS.slice().reverse().map((x) => [x, f(C.bottom(x))] as [number, number])];
  const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${s.sx(x).toFixed(1)},${s.sy(y).toFixed(1)}`).join(" ");
  const isDisc = w !== null && w.r < 1e-9;
  const HF = 150, cx = W / 2, cy = HF / 2;
  const u = w ? 60 / Math.max(0.2, ...xsS.map((x) => washerRadii(id, k, x)?.R ?? 0)) : 1;
  return (
    <SimShell
      subject="mathematics"
      title="Discs and washers about other axes"
      onReset={() => { setId(init); setK(num(params, "k", REV_CASES[init].k0, -2, 4)); setXs(num(params, "x", (REV_CASES[init].a + REV_CASES[init].b) / 2, 0, 4)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={C.xr} yr={yr} h={H} title={<Tex latex={C.title} />}
            label={`The region (purple) and its mirror image across the axis y = ${fmt(k)} outline the solid. ${w ? `At x = ${fmt(xs)}, the outer radius is ${fmt(w.R, 3)} and the inner radius ${fmt(w.r, 3)}.` : "The axis passes through the region here."} ${V !== null ? `Volume ${fmt(V, 4)}.` : ""}`}>
            <polygon points={poly(regionPts((y) => 2 * k - y))} fill="var(--math)" opacity={0.1} stroke="var(--math)" strokeDasharray="5 4" />
            <polygon points={poly(regionPts((y) => y))} fill="var(--math)" opacity={0.3} stroke="var(--math)" strokeWidth={2} />
            <line x1={0} x2={W} y1={s.sy(k)} y2={s.sy(k)} stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="9 5" />
            <text x={W - 6} y={s.sy(k) - 6} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--chem)">axis y = {fmt(k, 2)}</text>
            {w && (
              <>
                <ellipse cx={s.sx(xs)} cy={s.sy(k)} rx={7} ry={Math.abs(s.sy(k + w.R) - s.sy(k))} fill="none" stroke="var(--success)" strokeWidth={1.5} />
                {w.r > 1e-9 && <ellipse cx={s.sx(xs)} cy={s.sy(k)} rx={4} ry={Math.abs(s.sy(k + w.r) - s.sy(k))} fill="none" stroke="var(--physics)" strokeWidth={1.5} />}
                <line x1={s.sx(xs) + 3} x2={s.sx(xs) + 3} y1={s.sy(k)} y2={s.sy(Math.abs(C.top(xs) - k) >= Math.abs(C.bottom(xs) - k) ? C.top(xs) : C.bottom(xs))} stroke="var(--success)" strokeWidth={4} />
                {w.r > 1e-9 && <line x1={s.sx(xs) - 3} x2={s.sx(xs) - 3} y1={s.sy(k)} y2={s.sy(Math.abs(C.top(xs) - k) < Math.abs(C.bottom(xs) - k) ? C.top(xs) : C.bottom(xs))} stroke="var(--physics)" strokeWidth={4} />}
              </>
            )}
          </Panel>
          <svg viewBox={`0 0 ${W} ${HF}`} role="img" aria-label={w ? `Face-on slice at x = ${fmt(xs)}: ${isDisc ? "a disc" : "a washer"} with outer radius ${fmt(w.R, 3)}${isDisc ? "" : ` and inner radius ${fmt(w.r, 3)}`}, area ${fmt(Math.PI * (w.R ** 2 - w.r ** 2), 3)}.` : "No slice: the axis passes through the region."} className="block h-auto w-full">
            {w ? (
              <>
                <circle cx={cx} cy={cy} r={w.R * u} fill="var(--math)" opacity={0.3} stroke="var(--success)" strokeWidth={2.5} />
                {w.r > 1e-9 && <circle cx={cx} cy={cy} r={w.r * u} fill="var(--surface)" stroke="var(--physics)" strokeWidth={2.5} />}
                <line x1={cx} y1={cy} x2={cx + w.R * u} y2={cy} stroke="var(--success)" strokeWidth={2} />
                <text x={cx + w.R * u + 6} y={cy + 4} fontSize="13" fill="var(--success)" fontWeight="700">R</text>
                {w.r > 1e-9 && <><line x1={cx} y1={cy} x2={cx} y2={cy - w.r * u} stroke="var(--physics)" strokeWidth={2} /><text x={cx + 5} y={cy - w.r * u / 2} fontSize="13" fill="var(--physics)" fontWeight="700">r</text></>}
                <text x={12} y={22} fontSize="12" fontWeight="700" fill="var(--muted)">Slice at x = {fmt(xs, 2)}: {isDisc ? "disc" : "washer"}</text>
              </>
            ) : <text x={cx} y={cy} textAnchor="middle" fontSize="13" fill="var(--chem)">The axis cuts through the region here: move it outside.</text>}
          </svg>
        </div>
      }
      controls={
        <>
          <Segmented label="Region" value={id} options={(Object.keys(REV_CASES) as RevCase[]).map((v) => ({ value: v, label: REV_CASES[v].label }))} onChange={(v) => { setId(v); setK(REV_CASES[v].k0); setXs((REV_CASES[v].a + REV_CASES[v].b) / 2); }} />
          <Slider label={<>Axis of rotation <Tex latex="y = k" /></>} value={k} min={C.kRange[0]} max={C.kRange[1]} step={0.25} onChange={setK} />
          <Slider label={<>Slice at <Tex latex="x" /></>} value={xs} min={C.a} max={C.b} step={(C.b - C.a) / 100} onChange={setXs} />
          <Note><Tex fit latex={`V = \\pi\\int_{${C.a}}^{${C.b}} \\left(R(x)^2 - r(x)^2\\right)dx`} /></Note>
          <Note tone="muted">Radii are distances to the axis: <span className="font-semibold text-success">R</span> to the farther boundary, <span className="font-semibold text-physics">r</span> to the nearer one. When the region touches the axis all the way along, r = 0 and the washer is a disc.</Note>
        </>
      }
      readouts={[
        { label: "R(x)", value: w ? fmt(w.R, 4) : "—" },
        { label: "r(x)", value: w ? fmt(w.r, 4) : "—" },
        { label: "Slice area π(R² − r²)", value: w ? fmt(Math.PI * (w.R ** 2 - w.r ** 2), 4) : "—" },
        { label: "Volume", value: V === null ? "axis crosses region" : `${fmt(V, 4)} = ${fmt(V / Math.PI, 4)}π`, emphasis: true },
      ]}
      assumptions={[
        "Revolving about y = k: each boundary's radius is its vertical distance |y − k| to the axis.",
        "The volume is computed numerically (Simpson's rule) from π(R² − r²); for example, y = x and y = x² about y = −1 gives 7π/15.",
        "If the axis passes through the region, the disc/washer formula does not apply as set up here, so no volume is shown.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Arc length: polygons approaching the integral
// ---------------------------------------------------------------------------

export type ArcCase = "x32" | "x2" | "param" | "circle";
export const ARC_CASES: Record<ArcCase, { label: string; tex: string; x: (t: number) => number; y: (t: number) => number; speed: (t: number) => number; L: (T: number) => number; Trange: [number, number]; T0: number; tVar: string; xr: [number, number]; yr: [number, number]; integral: string }> = {
  x32: { label: "y = ⅔x^(3/2)", tex: "y = \\tfrac{2}{3}x^{3/2}", x: (t) => t, y: (t) => (2 / 3) * t ** 1.5, speed: (t) => Math.sqrt(1 + t), L: (b) => (2 / 3) * ((1 + b) ** 1.5 - 1), Trange: [0.2, 3], T0: 3, tVar: "b", xr: [-0.5, 5.5], yr: [-0.3, 3.7], integral: "\\int_0^{b} \\sqrt{1 + x}\\,dx" },
  x2: { label: "y = x²", tex: "y = x^2", x: (t) => t, y: (t) => t * t, speed: (t) => Math.sqrt(1 + 4 * t * t), L: (b) => (b * Math.sqrt(1 + 4 * b * b)) / 2 + Math.asinh(2 * b) / 4, Trange: [0.2, 2], T0: 1, tVar: "b", xr: [-2.5, 4.4], yr: [-0.3, 4.3], integral: "\\int_0^{b} \\sqrt{1 + 4x^2}\\,dx" },
  param: { label: "x = t², y = ⅔t³", tex: "x = t^2,\\ y = \\tfrac{2}{3}t^3", x: (t) => t * t, y: (t) => (2 / 3) * t ** 3, speed: (t) => 2 * t * Math.sqrt(1 + t * t), L: (T) => (2 / 3) * ((1 + T * T) ** 1.5 - 1), Trange: [0.2, 1.5], T0: 1, tVar: "T", xr: [-0.6, 3.6], yr: [-0.3, 2.5], integral: "\\int_0^{T} \\sqrt{(2t)^2 + (2t^2)^2}\\,dt" },
  circle: { label: "x = cos t, y = sin t", tex: "x = \\cos t,\\ y = \\sin t", x: Math.cos, y: Math.sin, speed: () => 1, L: (T) => T, Trange: [0.5, 4 * Math.PI], T0: 2 * Math.PI, tVar: "T", xr: [-1.95, 1.95], yr: [-1.3, 1.3], integral: "\\int_0^{T} \\sqrt{\\sin^2 t + \\cos^2 t}\\,dt" },
};

export function polygonLength(x: (t: number) => number, y: (t: number) => number, a: number, b: number, n: number) {
  let s = 0;
  for (let i = 1; i <= n; i++) { const t0 = a + ((b - a) * (i - 1)) / n, t1 = a + ((b - a) * i) / n; s += Math.hypot(x(t1) - x(t0), y(t1) - y(t0)); }
  return s;
}

export function ArcLength({ params }: SimProps) {
  const init = str(params, "case", "x32", Object.keys(ARC_CASES) as ArcCase[]);
  const [id, setId] = useState<ArcCase>(init);
  const C = ARC_CASES[id];
  const [T0, setT] = useState(num(params, "end", C.T0, 0, 13));
  const [n, setN] = useState(num(params, "n", 4, 1, 64));
  const T = clamp(T0, C.Trange[0], C.Trange[1]);
  const poly = polygonLength(C.x, C.y, 0, T, n);
  const L = C.L(T);
  const numeric = simpson(C.speed, 0, T, 800);
  const disp = Math.hypot(C.x(T) - C.x(0), C.y(T) - C.y(0));
  const H = 320;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const curve = sample(400, 0, T).map((t) => [C.x(t), C.y(t)] as [number, number]);
  const ghost = sample(400, 0, C.Trange[1]).map((t) => [C.x(t), C.y(t)] as [number, number]);
  const verts = sample(n, 0, T).map((t) => [C.x(t), C.y(t)] as [number, number]);
  return (
    <SimShell
      subject="mathematics"
      title="Arc length"
      onReset={() => { setId(init); setT(num(params, "end", ARC_CASES[init].T0, 0, 13)); setN(num(params, "n", 4, 1, 64)); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={C.tex} />}
          label={`The curve from ${C.tVar === "b" ? "x" : "t"} = 0 to ${fmt(T, 3)} with an inscribed polygon of ${n} segments, total length ${fmt(poly, 4)}. Exact length ${fmt(L, 4)}.`}>
          <path d={pointsPath(ghost, sx, sy)} stroke="var(--muted)" strokeWidth={1.2} strokeDasharray="4 5" fill="none" />
          <path d={pointsPath(curve, sx, sy)} stroke="var(--math)" strokeWidth={4} fill="none" opacity={0.6} />
          <path d={pointsPath(verts, sx, sy)} stroke="var(--chem)" strokeWidth={2} fill="none" />
          {n <= 32 && verts.map(([x, y], i) => <circle key={i} cx={sx(x)} cy={sy(y)} r={3.5} fill="var(--chem)" />)}
          <line x1={sx(C.x(0))} y1={sy(C.y(0))} x2={sx(C.x(T))} y2={sy(C.y(T))} stroke="var(--physics)" strokeWidth={1.5} strokeDasharray="2 4" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Curve" value={id} options={(Object.keys(ARC_CASES) as ArcCase[]).map((v) => ({ value: v, label: ARC_CASES[v].label }))} onChange={(v) => { setId(v); setT(ARC_CASES[v].T0); }} />
          <Slider label={C.tVar === "b" ? <>Right end <Tex latex="b" /></> : <>End time <Tex latex="T" /></>} value={T} min={C.Trange[0]} max={C.Trange[1]} step={0.01} onChange={setT} />
          <Slider label="Polygon segments" value={n} min={1} max={64} step={1} onChange={setN} />
          <Note><Tex fit latex={`L = ${C.integral}`} /></Note>
          {id === "circle" && T > 2 * Math.PI + 1e-6 && <p className="text-sm font-semibold text-chem">Past t = 2π the circle is traced a second time: the integral now counts distance traveled, more than the circle's length 2π.</p>}
        </>
      }
      readouts={[
        { label: `Polygon (${n} segments)`, value: fmt(poly, 5) },
        { label: "Exact length", value: fmt(L, 5), emphasis: true },
        { label: "Numerical integral", value: fmt(numeric, 5) },
        { label: "Straight-line displacement", value: fmt(disp, 4) },
      ]}
      assumptions={[
        "Each polygon segment has length √(Δx² + Δy²); as the segments shrink, the total approaches L = ∫ √(x′(t)² + y′(t)²) dt (for a graph, x = t).",
        "The exact length uses an antiderivative where one exists (for y = x² it involves sinh⁻¹); the numerical integral is Simpson's rule as a check.",
        "The blue dotted segment joins the start and end points: displacement, which is never more than the distance traveled.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Area between two polar curves
// ---------------------------------------------------------------------------

export type PolarCase = "example" | "cardioid" | "pole";
export const POLAR_CASES: Record<PolarCase, { label: string; title: string; curves: { f: (t: number) => number; r: [number, number]; color: string }[]; outer: (t: number) => number; inner: (t: number) => number; alpha: number; beta: number; exact: number; exactTex: string; setup: string; xr: [number, number]; yr: [number, number]; note: string }> = {
  example: {
    label: "Inside 3 sin θ, outside 1 + sin θ", title: "r = 3\\sin\\theta,\\ r = 1 + \\sin\\theta",
    curves: [{ f: (t) => 3 * Math.sin(t), r: [0, Math.PI], color: "var(--math)" }, { f: (t) => 1 + Math.sin(t), r: [0, 2 * Math.PI], color: "var(--physics)" }],
    outer: (t) => 3 * Math.sin(t), inner: (t) => 1 + Math.sin(t), alpha: Math.PI / 6, beta: (5 * Math.PI) / 6, exact: Math.PI, exactTex: "\\pi",
    setup: "\\tfrac{1}{2}\\int_{\\pi/6}^{5\\pi/6} \\left[9\\sin^2\\theta - (1 + \\sin\\theta)^2\\right]d\\theta", xr: [-2.78, 2.78], yr: [-0.5, 3.2],
    note: "The curves meet where 3 sin θ = 1 + sin θ, so sin θ = 1/2: θ = π/6 and 5π/6.",
  },
  cardioid: {
    label: "Inside 1 + cos θ, outside r = 1", title: "r = 1 + \\cos\\theta,\\ r = 1",
    curves: [{ f: (t) => 1 + Math.cos(t), r: [0, 2 * Math.PI], color: "var(--math)" }, { f: () => 1, r: [0, 2 * Math.PI], color: "var(--physics)" }],
    outer: (t) => 1 + Math.cos(t), inner: () => 1, alpha: -Math.PI / 2, beta: Math.PI / 2, exact: 2 + Math.PI / 4, exactTex: "2 + \\tfrac{\\pi}{4}",
    setup: "\\tfrac{1}{2}\\int_{-\\pi/2}^{\\pi/2} \\left[(1 + \\cos\\theta)^2 - 1\\right]d\\theta", xr: [-1.75, 2.75], yr: [-1.5, 1.5],
    note: "1 + cos θ = 1 when cos θ = 0: θ = ±π/2.",
  },
  pole: {
    label: "Inside both sin θ and cos θ", title: "r = \\sin\\theta,\\ r = \\cos\\theta",
    curves: [{ f: Math.sin, r: [0, Math.PI], color: "var(--math)" }, { f: Math.cos, r: [-Math.PI / 2, Math.PI / 2], color: "var(--physics)" }],
    outer: (t) => Math.min(Math.sin(t), Math.cos(t)), inner: () => 0, alpha: 0, beta: Math.PI / 2, exact: Math.PI / 8 - 0.25, exactTex: "\\tfrac{\\pi}{8} - \\tfrac{1}{4}",
    setup: "\\tfrac{1}{2}\\int_0^{\\pi/4} \\sin^2\\theta\\,d\\theta + \\tfrac{1}{2}\\int_{\\pi/4}^{\\pi/2} \\cos^2\\theta\\,d\\theta", xr: [-0.4, 1.7], yr: [-0.2, 1.2],
    note: "Setting sin θ = cos θ finds only θ = π/4. The circles also meet at the pole (r = 0), reached at θ = 0 by one and θ = π/2 by the other.",
  },
};

export const polarArea = (id: PolarCase, upTo: number) => { const C = POLAR_CASES[id]; return 0.5 * simpson((t) => C.outer(t) ** 2 - C.inner(t) ** 2, C.alpha, upTo, 800); };

export function PolarArea({ params }: SimProps) {
  const init = str(params, "case", "example", Object.keys(POLAR_CASES) as PolarCase[]);
  const [id, setId] = useState<PolarCase>(init);
  const C = POLAR_CASES[id];
  const [f0, setF] = useState(num(params, "sweep", 1, 0, 1));
  const th = C.alpha + f0 * (C.beta - C.alpha);
  const swept = polarArea(id, th);
  const H = 320;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const xy = (r: number, t: number) => [r * Math.cos(t), r * Math.sin(t)] as [number, number];
  const region = [...sample(150, C.alpha, th).map((t) => xy(C.outer(t), t)), ...sample(150, C.alpha, th).reverse().map((t) => xy(C.inner(t), t))];
  const [ox, oy] = xy(C.outer(th), th), [ix, iy] = xy(C.inner(th), th);
  const deg = (t: number) => `${fmt((t * 180) / Math.PI, 1)}°`;
  return (
    <SimShell
      subject="mathematics"
      title="Area between polar curves"
      onReset={() => { setId(init); setF(num(params, "sweep", 1, 0, 1)); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={C.title} />}
          label={`${C.label}. The region is swept from θ = ${deg(C.alpha)} to ${deg(th)}; area so far ${fmt(swept, 4)} out of ${fmt(C.exact, 4)}.`}>
          <path d={pointsPath(region, sx, sy) + "Z"} fill="var(--success)" opacity={0.3} />
          {C.curves.map((c, i) => <path key={i} d={pointsPath(sample(360, c.r[0], c.r[1]).map((t) => xy(c.f(t), t)), sx, sy)} stroke={c.color} strokeWidth={3} fill="none" />)}
          <line x1={sx(0)} y1={sy(0)} x2={sx(ox * 1.15 + 0.001)} y2={sy(oy * 1.15)} stroke="var(--muted)" strokeDasharray="4 4" />
          <line x1={sx(ix)} y1={sy(iy)} x2={sx(ox)} y2={sy(oy)} stroke="var(--chem)" strokeWidth={4} strokeLinecap="round" />
          {[C.alpha, C.beta].map((t) => { const p = xy(C.outer(t), t); return <circle key={t} cx={sx(p[0])} cy={sy(p[1])} r={5} fill="var(--ink)" />; })}
          <circle cx={sx(0)} cy={sy(0)} r={3.5} fill="var(--ink)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Region" value={id} options={(Object.keys(POLAR_CASES) as PolarCase[]).map((v) => ({ value: v, label: POLAR_CASES[v].label }))} onChange={(v) => { setId(v); setF(1); }} />
          <Slider label={<>Sweep <Tex latex="\theta" /></>} value={f0} min={0} max={1} step={0.005} format={() => deg(th)} onChange={setF} />
          <Note><Tex fit latex={`A = ${C.setup} = ${C.exactTex}`} /></Note>
          <Note tone="muted">{C.note} The orange segment runs from the inner curve to the outer one along the ray at angle θ.</Note>
        </>
      }
      readouts={[
        { label: "Limits of θ", value: `${deg(C.alpha)} to ${deg(C.beta)}` },
        { label: "r outer, r inner", value: `${fmt(C.outer(th), 3)}, ${fmt(C.inner(th), 3)}` },
        { label: "Area swept so far", value: fmt(swept, 4) },
        { label: "Total area", value: fmt(C.exact, 4), emphasis: true },
      ]}
      assumptions={[
        "A thin wedge of angle dθ between radii r and R has area ½(R² − r²) dθ; the area adds these wedges.",
        "The swept area is computed with Simpson's rule; the total matches the exact value shown.",
        "Always sketch: intersections at the pole don't appear when you set the two r-formulas equal.",
      ]}
    />
  );
}
