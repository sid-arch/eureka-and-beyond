// Group m3: two quantitative variables. A regression lab (scatterplot with
// draggable points, correlation, least-squares line, residuals, squared
// errors, residual plot, influential points and log transformations) and
// inference for the slope (sampling many regression lines, t intervals and
// the t test for β).

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { areaPath, boolParam, Check, fmtP, linePath, linReg, makeRng, pValue, randNormal, strParam, tCdf, tPdf, tStar, XAxis, YAxis } from "./m3-core";

type Pt = [number, number];
interface RegSet { label: string; xLabel: string; yLabel: string; pts: Pt[]; x: [number, number]; y: [number, number]; positive?: boolean }

const REG_SETS: Record<string, RegSet> = {
  example: { label: "Lesson example", xLabel: "x", yLabel: "y", pts: [[1, 2], [2, 4], [3, 5], [4, 4], [5, 5]], x: [0, 6], y: [0, 7], positive: true },
  study: { label: "Study time and score", xLabel: "Hours studied", yLabel: "Test score", pts: [[1, 58], [2, 62], [2.5, 70], [3, 66], [4, 74], [4.5, 71], [5, 80], [6, 79], [7, 88], [8, 86]], x: [0, 10], y: [40, 100], positive: true },
  curved: { label: "Curved pattern", xLabel: "Speed (km/h)", yLabel: "Stopping distance (m)", pts: [[20, 6], [30, 11], [40, 18], [50, 26], [60, 36], [70, 47], [80, 60], [90, 74], [100, 90], [110, 108]], x: [0, 120], y: [0, 120], positive: true },
  parabola: { label: "y = x² (r = 0)", xLabel: "x", yLabel: "y", pts: [[-3, 9], [-2, 4], [-1, 1], [0, 0], [1, 1], [2, 4], [3, 9]], x: [-4, 4], y: [-2, 11] },
  influential: { label: "Weak data + one far point", xLabel: "x", yLabel: "y", pts: [[1, 4], [1.5, 6.5], [2, 3.5], [2.5, 5.5], [3, 4.5], [3.5, 6], [4, 3.8], [4.5, 5.2], [5, 4.4], [5.5, 6.2], [14, 14]], x: [0, 16], y: [0, 16], positive: true },
  exponential: { label: "Exponential growth", xLabel: "Hour", yLabel: "Bacteria (thousands)", pts: [[0, 1.1], [1, 1.9], [2, 3.2], [3, 6.1], [4, 10.5], [5, 21], [6, 38], [7, 70], [8, 135]], x: [-0.5, 9], y: [0.5, 160], positive: true },
  power: { label: "Power model", xLabel: "Body mass (kg)", yLabel: "Metabolic rate (W)", pts: [[0.02, 0.2], [0.3, 1.6], [2, 6.8], [5, 13], [20, 37], [60, 85], [100, 125], [300, 280], [600, 470]], x: [0, 650], y: [0, 520], positive: true },
};
type Transform = "none" | "logy" | "loglog";

/** Apply a log transformation to points (natural logs). */
export function transformPts(pts: Pt[], t: Transform): Pt[] {
  if (t === "none") return pts;
  return pts.map(([x, y]) => [t === "loglog" ? Math.log(x) : x, Math.log(y)]);
}

export function RegressionLab({ params }: SimProps) {
  const setKey = strParam(params, "dataset", "example", Object.keys(REG_SETS));
  const set = REG_SETS[setKey];
  const init = {
    line: boolParam(params, "line", true),
    residuals: boolParam(params, "residuals", false),
    squares: boolParam(params, "squares", false),
    residPlot: boolParam(params, "residPlot", false),
    quadrants: boolParam(params, "quadrants", false),
    guess: boolParam(params, "guess", false),
    transform: strParam<Transform>(params, "transform", "none", ["none", "logy", "loglog"]),
  };
  const [pts, setPts] = useState<Pt[]>(() => set.pts.map((p) => [...p] as Pt));
  const [line, setLine] = useState(init.line);
  const [showRes, setShowRes] = useState(init.residuals);
  const [squares, setSquares] = useState(init.squares);
  const [residPlot, setResidPlot] = useState(init.residPlot);
  const [quadrants, setQuadrants] = useState(init.quadrants);
  const [guess, setGuess] = useState(init.guess);
  const [transform, setTransform] = useState<Transform>(init.transform);
  const [sel, setSel] = useState(0);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const canLog = set.positive && pts.every(([x, y]) => y > 0 && (transform !== "loglog" || x > 0));
  const tf: Transform = canLog ? transform : "none";
  const shown = transformPts(pts, tf);
  // Fixed axis ranges per data set and transformation (so dragging does not rescale).
  const range = useMemo(() => {
    if (tf === "none") return { x: set.x, y: set.y };
    const tp = transformPts(set.pts, tf);
    const xs = tp.map((p) => p[0]);
    const ys = tp.map((p) => p[1]);
    const pad = (lo: number, hi: number): [number, number] => [lo - (hi - lo) * 0.12, hi + (hi - lo) * 0.12];
    return { x: tf === "loglog" ? pad(Math.min(...xs), Math.max(...xs)) : set.x, y: pad(Math.min(...ys), Math.max(...ys)) };
  }, [tf, set]);
  const xs = shown.map((p) => p[0]);
  const ys = shown.map((p) => p[1]);
  const fit = linReg(xs, ys);
  const [ga, setGa] = useState(() => Number((fit.a + (range.y[1] - range.y[0]) * 0.1).toFixed(2)));
  const [gb, setGb] = useState(() => Number((fit.b * 0.6).toFixed(2)));
  const gResid = shown.map(([x, y]) => y - (ga + gb * x));
  const gSse = gResid.reduce((s, e) => s + e * e, 0);
  const lever = shown.map(([x]) => Math.abs(x - fit.mx) / (fit.sx || 1));
  const n = pts.length;

  const W = 480;
  const mainH = 270;
  const resH = residPlot ? 120 : 0;
  const H = mainH + resH + (residPlot ? 14 : 0);
  const sx = scale(range.x[0], range.x[1], 48, W - 12);
  const sy = scale(range.y[0], range.y[1], mainH - 40, 12);
  const maxRes = Math.max(1e-9, ...fit.resid.map(Math.abs)) * 1.25;
  const ry = scale(-maxRes, maxRes, mainH + 14 + resH - 30, mainH + 22);
  const clampX = (v: number) => Math.max(range.x[0], Math.min(range.x[1], v));
  const clampY = (v: number) => Math.max(range.y[0], Math.min(range.y[1], v));
  const fromShown = (x: number, y: number): Pt => (tf === "none" ? [x, y] : [tf === "loglog" ? Math.exp(x) : x, Math.exp(y)]);
  const moveTo = (i: number, x: number, y: number) => setPts((ps) => ps.map((p, j) => (j === i ? fromShown(clampX(x), clampY(y)).map((v) => Number(v.toFixed(4))) as Pt : p)));
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    moveTo(sel, sx.invert(((e.clientX - r.left) / r.width) * W), sy.invert(((e.clientY - r.top) / r.height) * H));
  };
  const stepX = (range.x[1] - range.x[0]) / 60;
  const stepY = (range.y[1] - range.y[0]) / 60;
  const onKey = (i: number) => (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d) return;
    e.preventDefault();
    setSel(i);
    moveTo(i, shown[i][0] + d[0] * stepX, shown[i][1] + d[1] * stepY);
  };
  const reset = () => {
    setPts(set.pts.map((p) => [...p] as Pt));
    setLine(init.line); setShowRes(init.residuals); setSquares(init.squares); setResidPlot(init.residPlot); setQuadrants(init.quadrants); setGuess(init.guess); setTransform(init.transform); setSel(0);
  };
  const lineY = (x: number) => fit.a + fit.b * x;
  const yName = tf === "none" ? "ŷ" : "ln ŷ";
  const xName = tf === "loglog" ? "ln x" : "x";
  const eq = `${yName} = ${fmt(fit.a, 3)} ${fit.b < 0 ? "−" : "+"} ${fmt(Math.abs(fit.b), 3)}${tf === "loglog" ? " ln x" : "x"}`;
  const sp = shown[Math.min(sel, n - 1)];
  const selRes = fit.resid[Math.min(sel, n - 1)];
  const seg = (a: number, b: number) => `M${sx(range.x[0])},${sy(a + b * range.x[0])}L${sx(range.x[1])},${sy(a + b * range.x[1])}`;

  return (
    <SimShell
      subject="mathematics"
      title="Scatterplot and least-squares regression"
      onReset={reset}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="group" className="block h-auto w-full touch-none select-none"
          aria-label={`Scatterplot of ${n} points. ${eq}, r = ${fmt(fit.r, 3)}, r squared ${fmt(fit.r2, 3)}.`}
          onPointerMove={onMove} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}>
          <defs>
            <clipPath id="m3-reg-clip"><rect x={48} y={12} width={W - 60} height={mainH - 52} /></clipPath>
          </defs>
          {quadrants && (
            <g>
              <rect x={sx(fit.mx)} y={12} width={Math.max(0, W - 12 - sx(fit.mx))} height={Math.max(0, sy(fit.my) - 12)} fill="var(--success)" fillOpacity={0.07} />
              <rect x={48} y={sy(fit.my)} width={Math.max(0, sx(fit.mx) - 48)} height={Math.max(0, mainH - 40 - sy(fit.my))} fill="var(--success)" fillOpacity={0.07} />
              <rect x={48} y={12} width={Math.max(0, sx(fit.mx) - 48)} height={Math.max(0, sy(fit.my) - 12)} fill="var(--danger)" fillOpacity={0.06} />
              <rect x={sx(fit.mx)} y={sy(fit.my)} width={Math.max(0, W - 12 - sx(fit.mx))} height={Math.max(0, mainH - 40 - sy(fit.my))} fill="var(--danger)" fillOpacity={0.06} />
              <line x1={sx(fit.mx)} x2={sx(fit.mx)} y1={12} y2={mainH - 40} stroke="var(--muted)" strokeDasharray="4 4" />
              <line x1={48} x2={W - 12} y1={sy(fit.my)} y2={sy(fit.my)} stroke="var(--muted)" strokeDasharray="4 4" />
              <text x={sx(fit.mx) + 4} y={24} fontSize="10" fill="var(--muted)">x̄</text>
              <text x={W - 16} y={sy(fit.my) - 4} textAnchor="end" fontSize="10" fill="var(--muted)">ȳ</text>
            </g>
          )}
          <XAxis lo={range.x[0]} hi={range.x[1]} y={mainH - 40} sx={sx} label={tf === "loglog" ? `ln(${set.xLabel})` : set.xLabel} format={(v) => fmt(v, 2)} />
          <YAxis lo={range.y[0]} hi={range.y[1]} x={48} sy={sy} format={(v) => fmt(v, 2)} />
          <text x={52} y={22} fontSize="11" fontWeight="600" fill="var(--muted)">{tf === "none" ? set.yLabel : `ln(${set.yLabel})`}</text>
          <g clipPath="url(#m3-reg-clip)">
            {squares && line && shown.map(([x, y], i) => {
              const e = fit.resid[i];
              const side = Math.abs(sy(y) - sy(y - e));
              return <rect key={i} x={sx(x)} y={Math.min(sy(y), sy(y - e))} width={side} height={side} fill="var(--warning)" fillOpacity={0.18} stroke="var(--warning)" />;
            })}
            {showRes && line && shown.map(([x, y], i) => <line key={i} x1={sx(x)} x2={sx(x)} y1={sy(y)} y2={sy(lineY(x))} stroke={fit.resid[i] >= 0 ? "var(--success)" : "var(--danger)"} strokeWidth={2} />)}
            {guess && <path d={seg(ga, gb)} stroke="var(--physics)" strokeWidth={2.5} strokeDasharray="7 5" fill="none" />}
            {line && <path d={seg(fit.a, fit.b)} stroke="var(--math)" strokeWidth={3} fill="none" />}
            {line && <circle cx={sx(fit.mx)} cy={sy(fit.my)} r={4} fill="none" stroke="var(--math)" strokeWidth={2} />}
          </g>
          {shown.map(([x, y], i) => (
            <circle key={i} cx={sx(x)} cy={sy(y)} r={7} tabIndex={0} role="slider" aria-label={`Point ${i + 1}: (${fmt(pts[i][0], 2)}, ${fmt(pts[i][1], 2)}). Arrow keys move it.`} aria-valuenow={y} aria-valuetext={`x ${fmt(pts[i][0], 2)}, y ${fmt(pts[i][1], 2)}`}
              fill={lever[i] > 2 ? "var(--danger)" : "var(--physics)"} fillOpacity={0.9} stroke={i === sel ? "var(--ink)" : "var(--surface)"} strokeWidth={i === sel ? 2.5 : 1.5}
              className="cursor-grab outline-none focus-visible:[stroke-width:4px]"
              onPointerDown={(e) => { setSel(i); setDragging(true); svgRef.current?.setPointerCapture(e.pointerId); }} onFocus={() => setSel(i)} onKeyDown={onKey(i)} />
          ))}
          {residPlot && (
            <g>
              <text x={52} y={mainH + 18} fontSize="11" fontWeight="600" fill="var(--muted)">Residual plot (residual = y − ŷ against {xName})</text>
              <line x1={48} x2={W - 12} y1={ry(0)} y2={ry(0)} stroke="var(--muted)" strokeDasharray="4 4" />
              <YAxis lo={-maxRes} hi={maxRes} x={48} sy={ry} count={4} format={(v) => fmt(v, 2)} />
              {shown.map(([x], i) => <circle key={i} cx={sx(x)} cy={ry(fit.resid[i])} r={4.5} fill={i === sel ? "var(--ink)" : "var(--physics)"} />)}
            </g>
          )}
        </svg>
      }
      controls={
        <>
          <p className="text-sm text-muted">Drag a point, or focus it (Tab) and use the arrow keys. Red points have high leverage (x far from x̄).</p>
          <div className="grid grid-cols-1 gap-1">
            <Check label="Least-squares line" checked={line} onChange={setLine} />
            <Check label="Residuals (vertical errors)" checked={showRes} onChange={setShowRes} />
            <Check label="Squared residuals" checked={squares} onChange={setSquares} />
            <Check label="Residual plot" checked={residPlot} onChange={setResidPlot} />
            <Check label="Quadrants at (x̄, ȳ)" checked={quadrants} onChange={setQuadrants} />
            <Check label="My own line" checked={guess} onChange={setGuess} />
          </div>
          {guess && (
            <>
              <Slider label="My intercept" value={ga} min={Number((range.y[0] - (range.y[1] - range.y[0])).toFixed(2))} max={Number((range.y[1] + (range.y[1] - range.y[0])).toFixed(2))} step={Number(((range.y[1] - range.y[0]) / 200).toPrecision(2))} onChange={setGa} />
              <Slider label="My slope" value={gb} min={Number((-3 * Math.abs(fit.b) - (range.y[1] - range.y[0]) / (range.x[1] - range.x[0])).toFixed(3))} max={Number((3 * Math.abs(fit.b) + (range.y[1] - range.y[0]) / (range.x[1] - range.x[0])).toFixed(3))} step={Number(((range.y[1] - range.y[0]) / (range.x[1] - range.x[0]) / 100).toPrecision(2))} onChange={setGb} />
            </>
          )}
          {set.positive && (
            <Segmented label="Transform" value={tf} onChange={setTransform} options={[{ value: "none", label: "None" }, { value: "logy", label: "ln y" }, { value: "loglog", label: "ln x, ln y" }]} />
          )}
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" variant="secondary" disabled={n >= 25} onClick={() => { setPts((ps) => [...ps, fromShown((range.x[0] + range.x[1]) / 2, (range.y[0] + range.y[1]) / 2)]); setSel(n); }}>Add a point</Button>
            <Button size="sm" variant="secondary" disabled={n <= 3} onClick={() => { setPts((ps) => ps.filter((_, j) => j !== sel)); setSel(0); }}>Remove selected</Button>
          </div>
          <div className="rounded-lg bg-sunken p-3 text-sm tabular-nums" aria-live="polite">
            <p className="font-semibold">Selected point {sel + 1}</p>
            <p>({fmt(sp?.[0] ?? NaN, 2)}, {fmt(sp?.[1] ?? NaN, 2)}): predicted {fmt(lineY(sp?.[0] ?? NaN), 2)}, residual {fmt(selRes, 2)} {selRes > 0 ? "(above the line)" : selRes < 0 ? "(below the line)" : ""}</p>
          </div>
        </>
      }
      readouts={[
        { label: "Least-squares line", value: <span className="text-sm">{eq}</span>, emphasis: true },
        { label: "Correlation r", value: fmt(fit.r, 3), emphasis: true },
        { label: "r²", value: `${fmt(fit.r2 * 100, 1)}%` },
        { label: "s (typical residual)", value: fmt(fit.s, 3) },
        { label: "Sum of squared residuals", value: fmt(fit.sse, 3) },
        guess ? { label: "My line's sum of squares", value: fmt(gSse, 3), emphasis: true } : { label: "Sum of residuals", value: fmt(fit.resid.reduce((s, e) => s + e, 0), 6) },
      ]}
      assumptions={[
        "r = Σ(x − x̄)(y − ȳ) / √(Σ(x − x̄)² Σ(y − ȳ)²); in the quadrant view, points in the green quadrants push r up and points in the red quadrants push it down.",
        "The least-squares line ŷ = a + bx has b = r·s_y/s_x and a = ȳ − b·x̄, so it passes through (x̄, ȳ). No other line has a smaller sum of squared residuals.",
        "Residual = y − ŷ; least-squares residuals always add to 0. s = √(Σ residual² / (n − 2)); r² is the fraction of the variation in y explained by the line.",
        "Points with x far from x̄ (here more than 2 standard deviations) have high leverage; a point is influential if removing it changes the line a lot.",
        "Log transformations use natural logs. Fit the line to the transformed data, then back-transform (ŷ = e^(ln ŷ)) to predict.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Inference for the slope
// ---------------------------------------------------------------------------

/** One sample from μy = α + βx with normal errors of SD σ at n evenly spaced x-values. */
export function sampleRegression(alpha: number, beta: number, sigma: number, n: number, xMin: number, xMax: number, rng: () => number) {
  const xs = Array.from({ length: n }, (_, i) => xMin + ((xMax - xMin) * i) / Math.max(1, n - 1));
  const ys = xs.map((x) => alpha + beta * x + sigma * randNormal(rng));
  return { xs, ys };
}

export function slopeInterval(b: number, seb: number, n: number, C: number) {
  const t = tStar(C, n - 2);
  return { lo: b - t * seb, hi: b + t * seb, tStar: t, me: t * seb };
}

interface SlopeSample { xs: number[]; ys: number[]; b: number; a: number; seb: number; lo: number; hi: number; t: number; p: number }

export function SlopeInference({ params }: SimProps) {
  const init = {
    beta: num(params, "beta", 2.4, -5, 5),
    sigma: num(params, "sigma", 9.6, 0.5, 20),
    n: Math.round(num(params, "n", 12, 4, 60)),
    conf: num(params, "conf", 0.95, 0.8, 0.99),
    mode: strParam<"interval" | "test">(params, "mode", "interval", ["interval", "test"]),
  };
  const ALPHA0 = 5;
  const [beta, setBeta] = useState(init.beta);
  const [sigma, setSigma] = useState(init.sigma);
  const [n, setN] = useState(init.n);
  const [conf, setConf] = useState(init.conf);
  const [mode, setMode] = useState(init.mode);
  const [sigLevel, setSigLevel] = useState(0.05);
  const rng = useMemo(() => makeRng(), []);
  const draw = (b = beta, s = sigma, k = n, C = conf): SlopeSample => {
    const { xs, ys } = sampleRegression(ALPHA0, b, s, k, 1, 12, rng);
    const f = linReg(xs, ys);
    const ci = slopeInterval(f.b, f.seb, k, C);
    const t = f.b / f.seb;
    return { xs, ys, b: f.b, a: f.a, seb: f.seb, lo: ci.lo, hi: ci.hi, t, p: pValue(t, "two", (x) => tCdf(x, k - 2)) };
  };
  const [samples, setSamples] = useState<SlopeSample[]>(() => [draw()]);
  const take = (k: number) => setSamples((s) => [...s, ...Array.from({ length: k }, () => draw())].slice(-300));
  const change = (fn: () => void) => { fn(); setSamples([]); };
  const cur = samples[samples.length - 1];
  const captured = samples.filter((s) => s.lo <= beta && beta <= s.hi).length;
  const rejected = samples.filter((s) => s.p < sigLevel).length;

  const W = 480;
  const H = 400;
  const sx = scale(0, 13, 44, W - 12);
  const yMin = Math.min(-10, ALPHA0 + Math.min(0, beta * 12) - 2.5 * sigma);
  const yMax = Math.max(20, ALPHA0 + Math.max(0, beta * 12) + 2.5 * sigma);
  const sy = scale(yMin, yMax, 170, 12);
  // SD of b for this design: σ / √Sxx with the fixed, evenly spaced x-values.
  const xsDesign = Array.from({ length: n }, (_, i) => 1 + (11 * i) / Math.max(1, n - 1));
  const xBar = xsDesign.reduce((s, v) => s + v, 0) / n;
  const sdB = sigma / Math.sqrt(xsDesign.reduce((s, v) => s + (v - xBar) ** 2, 0));
  const bRange = Math.max(4 * sdB, 0.5);
  const bx = scale(beta - bRange * 1.4, beta + bRange * 1.4, 44, W - 12);
  const shownCI = samples.slice(-22);
  const df = n - 2;
  const tMax = Math.max(4.5, cur ? Math.min(12, Math.abs(cur.t) * 1.1) : 0);
  const tx = scale(-tMax, tMax, 44, W - 12);
  const ty = scale(0, tPdf(0, df) * 1.15, H - 30, 220);

  return (
    <SimShell
      subject="mathematics"
      title="Inference for the slope of a regression line"
      onReset={() => { setBeta(init.beta); setSigma(init.sigma); setN(init.n); setConf(init.conf); setMode(init.mode); setSamples([draw(init.beta, init.sigma, init.n, init.conf)]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={cur ? `Sample of ${n} points with fitted slope b = ${fmt(cur.b, 2)} and standard error ${fmt(cur.seb, 2)}. True slope β = ${beta}. ${mode === "interval" ? `${Math.round(conf * 100)}% interval from ${fmt(cur.lo, 2)} to ${fmt(cur.hi, 2)}.` : `t = ${fmt(cur.t, 2)}, P-value ${fmtP(cur.p)}.`}` : "No samples yet"}>
          <XAxis lo={0} hi={13} y={170} sx={sx} count={6} label="Age of car (years)" />
          <YAxis lo={yMin} hi={yMax} x={44} sy={sy} count={4} format={(v) => fmt(v, 0)} />
          <text x={48} y={20} fontSize="11" fontWeight="600" fill="var(--muted)">Price drop ($1000s)</text>
          {samples.slice(-25, -1).map((s, i) => <line key={i} x1={sx(0)} x2={sx(13)} y1={sy(s.a)} y2={sy(s.a + s.b * 13)} stroke="var(--math)" strokeOpacity={0.12} strokeWidth={1.5} />)}
          <line x1={sx(0)} x2={sx(13)} y1={sy(ALPHA0)} y2={sy(ALPHA0 + beta * 13)} stroke="var(--ink)" strokeWidth={2} strokeDasharray="6 4" />
          {cur && <line x1={sx(0)} x2={sx(13)} y1={sy(cur.a)} y2={sy(cur.a + cur.b * 13)} stroke="var(--math)" strokeWidth={3} />}
          {cur && cur.xs.map((x, i) => <circle key={i} cx={sx(x)} cy={sy(Math.max(yMin, Math.min(yMax, cur.ys[i])))} r={4} fill="var(--chem)" />)}
          <text x={W - 14} y={20} textAnchor="end" fontSize="10" fill="var(--muted)">dashed: population line μy = α + βx · solid: this sample</text>
          {mode === "interval" ? (
            <g>
              <XAxis lo={beta - bRange * 1.4} hi={beta + bRange * 1.4} y={H - 22} sx={bx} count={6} label="Slope (each bar is one sample's interval)" format={(v) => fmt(v, 1)} />
              <line x1={bx(beta)} x2={bx(beta)} y1={206} y2={H - 22} stroke="var(--ink)" strokeWidth={2} strokeDasharray="4 3" />
              <text x={bx(beta) + 4} y={214} fontSize="10" fill="var(--ink)">β = {fmt(beta, 2)}</text>
              {shownCI.map((s, i) => {
                const y = H - 30 - (shownCI.length - 1 - i) * 7.5;
                const hit = s.lo <= beta && beta <= s.hi;
                return (
                  <g key={i}>
                    <line x1={bx(Math.max(beta - bRange * 1.4, s.lo))} x2={bx(Math.min(beta + bRange * 1.4, s.hi))} y1={y} y2={y} stroke={hit ? "var(--success)" : "var(--danger)"} strokeWidth={i === shownCI.length - 1 ? 4 : 2.5} />
                    <circle cx={bx(s.b)} cy={y} r={2.4} fill="var(--ink)" />
                  </g>
                );
              })}
            </g>
          ) : (
            <g>
              {cur && <path d={areaPath((t) => tPdf(t, df), Math.abs(cur.t), tMax, tx, ty)} fill="var(--danger)" fillOpacity={0.3} />}
              {cur && <path d={areaPath((t) => tPdf(t, df), -tMax, -Math.abs(cur.t), tx, ty)} fill="var(--danger)" fillOpacity={0.3} />}
              <path d={linePath((t) => tPdf(t, df), -tMax, tMax, tx, ty)} fill="none" stroke="var(--math)" strokeWidth={2.5} />
              {cur && Math.abs(cur.t) <= tMax && <line x1={tx(cur.t)} x2={tx(cur.t)} y1={214} y2={H - 30} stroke="var(--danger)" strokeWidth={2.5} />}
              {cur && <text x={Math.max(50, Math.min(W - 80, tx(Math.max(-tMax, Math.min(tMax, cur.t)))))} y={212} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--danger)">t = {fmt(cur.t, 2)}</text>}
              <XAxis lo={-tMax} hi={tMax} y={H - 30} sx={tx} count={8} label={`t distribution with df = n − 2 = ${df} (if H₀: β = 0 is true)`} format={(v) => fmt(v, 0)} />
            </g>
          )}
        </svg>
      }
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "interval", label: "Confidence interval" }, { value: "test", label: "t test for β = 0" }]} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => take(1)}>1 sample</Button>
            <Button size="sm" variant="secondary" onClick={() => take(10)}>10</Button>
            <Button size="sm" onClick={() => take(100)}>100</Button>
          </div>
          <Slider label="True slope β" value={beta} min={-5} max={5} step={0.1} onChange={(v) => change(() => setBeta(v))} />
          <Slider label="Scatter about the line σ" value={sigma} min={0.5} max={20} step={0.1} onChange={(v) => change(() => setSigma(v))} />
          <Slider label="Sample size n" value={n} min={4} max={60} step={1} onChange={(v) => change(() => setN(v))} />
          {mode === "interval"
            ? <Slider label="Confidence level" value={conf} min={0.8} max={0.99} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => change(() => setConf(v))} />
            : <Slider label="Significance level α" value={sigLevel} min={0.01} max={0.1} step={0.01} onChange={setSigLevel} />}
        </>
      }
      readouts={cur ? [
        { label: "Sample slope b", value: fmt(cur.b, 3), emphasis: true },
        { label: "SE of slope", value: fmt(cur.seb, 3) },
        ...(mode === "interval"
          ? [
              { label: `${Math.round(conf * 100)}% interval`, value: `(${fmt(cur.lo, 2)}, ${fmt(cur.hi, 2)})`, emphasis: true },
              { label: `t* (df = ${df})`, value: fmt(tStar(conf, df), 3) },
              { label: "Intervals capturing β", value: `${captured} of ${samples.length} (${fmt((captured / samples.length) * 100, 1)}%)` },
            ]
          : [
              { label: "t = b ÷ SE", value: fmt(cur.t, 3), emphasis: true },
              { label: "Two-sided P-value", value: fmtP(cur.p) },
              { label: `Samples rejecting β = 0 at α = ${sigLevel}`, value: `${rejected} of ${samples.length} (${fmt((rejected / samples.length) * 100, 1)}%)` },
            ]),
      ] : [{ label: "Samples", value: "Take a sample" }]}
      assumptions={[
        "Population model: μy = α + βx (α = 5 here) with responses normally distributed about the line with the same SD σ at every x (the LINER conditions hold by construction).",
        "Each sample uses n equally spaced ages from 1 to 12 years and new random errors.",
        "SE of b = s / √Σ(x − x̄)², where s is the residual standard deviation; the interval is b ± t*·SE with df = n − 2.",
        "The test of H₀: β = 0 uses t = b ÷ SE with df = n − 2 and a two-sided alternative. When β = 0 the rejection rate should be about α; otherwise it estimates the power.",
        "Changing a setting clears the samples so the running percentages always describe one population.",
      ]}
    />
  );
}
