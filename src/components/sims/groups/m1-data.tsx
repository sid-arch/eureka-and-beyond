// Group m1, data: scatter plots and lines of fit, sampling methods, two-way tables.

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { arrowDelta, Choice, EqBox, GraphFrame, Note, rng, str, svgPoint } from "./m1-common";

// ---------------------------------------------------------------------------
// Scatter plot and line of fit
// ---------------------------------------------------------------------------

export function linreg(pts: [number, number][]) {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  const m = sxx ? sxy / sxx : 0;
  return { m, b: my - m * mx, r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0 };
}
export const sse = (pts: [number, number][], m: number, b: number) => pts.reduce((s, [x, y]) => s + (y - (m * x + b)) ** 2, 0);

const DATA: Record<string, { label: string; xl: string; yl: string; pts: [number, number][] }> = {
  study: { label: "Study hours vs test score", xl: "hours", yl: "score", pts: [[1, 58], [2, 62], [2.5, 70], [3, 66], [4, 75], [4.5, 72], [5, 81], [6, 84], [6.5, 80], [7, 90], [8, 92]] },
  cocoa: { label: "Temperature vs cocoa sold", xl: "°C", yl: "cups", pts: [[0, 88], [2, 80], [5, 76], [7, 66], [10, 60], [12, 58], [15, 45], [18, 40], [20, 36], [24, 25]] },
  none: { label: "Shoe size vs quiz score", xl: "size", yl: "score", pts: [[6, 70], [7, 85], [7.5, 62], [8, 90], [8.5, 74], [9, 66], [9.5, 88], [10, 71], [11, 80], [12, 68]] },
  outlier: { label: "Study hours with an outlier", xl: "hours", yl: "score", pts: [[1, 58], [2, 62], [3, 66], [4, 75], [5, 81], [6, 84], [7, 90], [8, 92], [7.5, 40]] },
};

export function ScatterFit({ params }: SimProps) {
  const initD = str(params, "dataset", "study", Object.keys(DATA));
  const [dk, setDk] = useState(initD);
  const [pts, setPts] = useState<[number, number][]>(DATA[initD].pts);
  const D = DATA[dk];
  const xs = D.pts.map((p) => p[0]), ys = D.pts.map((p) => p[1]);
  const [x0, x1] = [Math.floor(Math.min(...xs)) - 1, Math.ceil(Math.max(...xs)) + 1];
  const [y0, y1] = [Math.floor((Math.min(...ys) - 10) / 10) * 10, Math.ceil((Math.max(...ys) + 10) / 10) * 10];
  const L = linreg(pts);
  const start = (k: string) => { const l = linreg(DATA[k].pts); return { m: Math.round(l.m), b: Math.round(l.b + 5) }; };
  const [m, setM] = useState(start(initD).m);
  const [b, setB] = useState(start(initD).b);
  const [showLs, setShowLs] = useState(false);
  const [px, setPx] = useState(Math.round((x0 + x1) / 2));
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const W = 480, H = 360;
  const sxI = (p: number) => x0 + (p / W) * (x1 - x0), syI = (p: number) => y1 - (p / H) * (y1 - y0);
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const p = svgPoint(svgRef.current, e.clientX, e.clientY, W, H);
    const i = drag.current;
    setPts((o) => o.map((q, j) => (j === i ? [Math.round(Math.max(x0, Math.min(x1, sxI(p.x))) * 2) / 2, Math.round(Math.max(y0, Math.min(y1, syI(p.y))))] : q)));
  };
  const key = (i: number) => (e: KeyboardEvent) => { const d = arrowDelta(e, 1, 5); if (!d) return; e.preventDefault(); setPts((o) => o.map((q, j) => (j === i ? [Math.max(x0, Math.min(x1, q[0] + d[0] / 2)), Math.max(y0, Math.min(y1, q[1] + d[1]))] : q))); };
  const setData = (k: string) => { setDk(k); setPts(DATA[k].pts); const s = start(k); setM(s.m); setB(s.b); setPx(Math.round((Math.min(...DATA[k].pts.map((p) => p[0])) + Math.max(...DATA[k].pts.map((p) => p[0]))) / 2)); };
  const strength = Math.abs(L.r) > 0.8 ? "strong" : Math.abs(L.r) > 0.5 ? "moderate" : Math.abs(L.r) > 0.3 ? "weak" : "little or no";
  return (
    <SimShell
      subject="mathematics"
      title="Scatter plot and line of fit"
      onReset={() => setData(initD)}
      visual={
        <GraphFrame xMin={x0} xMax={x1} yMin={y0} yMax={y1} W={W} H={H} svgRef={svgRef} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} xLabel={D.xl} yLabel={D.yl} label={`${D.label}: ${pts.length} points, correlation r = ${fmt(L.r, 2)}. Your line y = ${m}x + ${b}.`}>
          {(sx, sy) => (
            <>
              {pts.map(([x, y], i) => <line key={`r${i}`} x1={sx(x)} x2={sx(x)} y1={sy(y)} y2={sy(m * x + b)} stroke="var(--chem)" strokeOpacity={0.6} strokeDasharray="3 3" />)}
              {showLs && <line x1={sx(x0)} y1={sy(L.m * x0 + L.b)} x2={sx(x1)} y2={sy(L.m * x1 + L.b)} stroke="var(--success)" strokeWidth={2.5} strokeDasharray="8 5" />}
              <line x1={sx(x0)} y1={sy(m * x0 + b)} x2={sx(x1)} y2={sy(m * x1 + b)} stroke="var(--chem)" strokeWidth={3} />
              <line x1={sx(px)} x2={sx(px)} y1={sy(m * px + b)} y2={H} stroke="var(--physics)" strokeDasharray="4 4" />
              <circle cx={sx(px)} cy={sy(m * px + b)} r={6} fill="var(--physics)" />
              {pts.map(([x, y], i) => (
                <g key={i} tabIndex={0} role="button" aria-label={`Point ${i + 1} at ${x}, ${y}. Arrow keys move it.`} className="cursor-grab outline-none [&:focus-visible>circle]:stroke-primary" onPointerDown={(e) => { drag.current = i; svgRef.current?.setPointerCapture(e.pointerId); }} onKeyDown={key(i)}>
                  <circle cx={sx(x)} cy={sy(y)} r={14} fill="transparent" stroke="transparent" strokeWidth={3} />
                  <circle cx={sx(x)} cy={sy(y)} r={6.5} fill="var(--math)" stroke="var(--surface)" strokeWidth={1.5} />
                </g>
              ))}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Choice label="Data" value={dk} onChange={setData} options={Object.entries(DATA).map(([k, v]) => ({ value: k, label: v.label }))} />
          <EqBox tone="chem"><Tex latex={`\\hat y = ${fmt(m)}x ${b < 0 ? "-" : "+"} ${fmt(Math.abs(b))}`} /></EqBox>
          <Slider label="Your slope" value={m} min={-6} max={6} step={0.25} onChange={setM} />
          <Slider label="Your intercept" value={b} min={y0 - 20} max={y1 + 20} step={1} onChange={setB} />
          <Slider label={`Predict at ${D.xl}`} value={px} min={x0} max={x1} step={0.5} onChange={setPx} />
          <Segmented label="Least-squares line" value={showLs ? "on" : "off"} onChange={(v) => setShowLs(v === "on")} options={[{ value: "off", label: "Hide" }, { value: "on", label: "Show" }]} />
          <Note>Drag points (or focus one and use the arrow keys). Dashed segments are residuals: actual minus predicted.</Note>
        </>
      }
      readouts={[
        { label: "Correlation r", value: fmt(L.r, 3), emphasis: true },
        { label: "Describe", value: `${strength}, ${L.r > 0 ? "positive" : L.r < 0 ? "negative" : "none"}` },
        { label: "Your squared error", value: fmt(sse(pts, m, b), 0) },
        { label: showLs ? `Best: y = ${fmt(L.m, 2)}x + ${fmt(L.b, 1)}` : "Best squared error", value: fmt(sse(pts, L.m, L.b), 0) },
        { label: "Your prediction", value: fmt(m * px + b, 1) },
      ]}
      assumptions={[
        "r measures the strength and direction of a linear pattern, from −1 to 1. It is unchanged by units and says nothing about cause.",
        "A good line of fit has points scattered evenly above and below it; the least-squares line makes the sum of squared residuals as small as possible.",
        "One outlier can pull r and the line a lot. Predictions far outside the data's x-range (extrapolation) are unreliable.",
        "Data sets are made up for practice.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Sampling methods on a population grid
// ---------------------------------------------------------------------------

type SMethod = "random" | "stratified" | "cluster" | "systematic" | "convenience";
/** 100 students: grade by quadrant, homeroom = one row of 5 within a quadrant. yes[i] = supports a later start. */
export function population(seed = 7) {
  const r = rng(seed);
  const rate = [0.3, 0.45, 0.6, 0.8];
  return Array.from({ length: 100 }, (_, i) => {
    const row = Math.floor(i / 10), col = i % 10;
    const grade = (row < 5 ? 0 : 2) + (col < 5 ? 0 : 1);
    return { i, row, col, grade, room: grade * 5 + (row % 5), yes: r() < rate[grade] };
  });
}
export function drawSample(method: SMethod, n: number, rand: () => number) {
  const ids = Array.from({ length: 100 }, (_, i) => i);
  const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pop = population();
  if (method === "random") return shuffle(ids).slice(0, n);
  if (method === "stratified") { const per = Math.round(n / 4); return [0, 1, 2, 3].flatMap((g) => shuffle(pop.filter((p) => p.grade === g).map((p) => p.i)).slice(0, per)); }
  if (method === "cluster") { const rooms = shuffle(Array.from({ length: 20 }, (_, i) => i)).slice(0, Math.max(1, Math.round(n / 5))); return pop.filter((p) => rooms.includes(p.room)).map((p) => p.i); }
  if (method === "systematic") { const k = Math.max(1, Math.floor(100 / n)); const s = Math.floor(rand() * k); return ids.filter((i) => i >= s && (i - s) % k === 0).slice(0, n); }
  return [...ids].sort((a, b) => (Math.floor(a / 10) + (a % 10)) - (Math.floor(b / 10) + (b % 10)) || a - b).slice(0, n);
}

export function SamplingGrid({ params }: SimProps) {
  const initM = str<SMethod>(params, "method", "random", ["random", "stratified", "cluster", "systematic", "convenience"]);
  const [method, setMethod] = useState(initM);
  const [n, setN] = useState(num(params, "n", 20, 4, 40));
  const [seed, setSeed] = useState(1);
  const [hist, setHist] = useState<number[]>([]);
  const pop = population();
  const sample = drawSample(method, n, rng(seed * 101 + method.length));
  const pHat = sample.filter((i) => pop[i].yes).length / Math.max(1, sample.length);
  const param = pop.filter((p) => p.yes).length / 100;
  const run = (times: number) => {
    const out: number[] = [];
    let s = seed;
    for (let t = 0; t < times; t++) { s += 1; const smp = drawSample(method, n, rng(s * 101 + method.length)); out.push(smp.filter((i) => pop[i].yes).length / Math.max(1, smp.length)); }
    setSeed(s);
    setHist((h) => [...h, ...out].slice(-200));
  };
  const W = 480, cell = 30, gx = 15, gy = 22;
  const bins = Array.from({ length: 21 }, (_, i) => hist.filter((v) => Math.round(v * 20) === i).length);
  const mean = hist.length ? hist.reduce((s, v) => s + v, 0) / hist.length : NaN;
  const grades = ["9th", "10th", "11th", "12th"];
  return (
    <SimShell
      subject="mathematics"
      title="Sampling a school"
      onReset={() => { setMethod(initM); setN(num(params, "n", 20, 4, 40)); setSeed(1); setHist([]); }}
      visual={
        <svg viewBox={`0 0 ${W} 470`} role="img" aria-label={`Population of 100 students; ${fmt(param * 100, 0)}% support a later start. ${method} sample of ${sample.length}: ${fmt(pHat * 100, 0)}% support.${hist.length ? ` ${hist.length} samples drawn, mean ${fmt(mean * 100, 1)}%.` : ""}`} className="block h-auto w-full">
          {[0, 1, 2, 3].map((g) => <g key={g}><rect x={gx + (g % 2) * 5 * cell - 2} y={gy + Math.floor(g / 2) * 5 * cell - 2} width={5 * cell} height={5 * cell} fill={["var(--math)", "var(--physics)", "var(--chem)", "var(--warning)"][g]} fillOpacity={0.08} stroke="var(--line)" /><text x={gx + (g % 2) * 5 * cell + 3} y={gy + Math.floor(g / 2) * 5 * cell + 140} fontSize="11" fill="var(--muted)">{grades[g]}</text></g>)}
          <text x={gx} y={14} fontSize="12" fill="var(--muted)">Each row of 5 in a block is a homeroom. Cafeteria at the top-left corner.</text>
          {pop.map((p) => {
            const inS = sample.includes(p.i);
            return <circle key={p.i} cx={gx + p.col * cell + cell / 2 - 2} cy={gy + p.row * cell + cell / 2 - 2} r={inS ? 10 : 7} fill={p.yes ? "var(--success)" : "var(--muted)"} fillOpacity={inS ? 1 : 0.35} stroke={inS ? "var(--ink)" : "none"} strokeWidth={2.5} />;
          })}
          <text x={330} y={50} fontSize="13" fontWeight="700" fill="var(--ink)">Green = yes</text>
          <text x={330} y={70} fontSize="13" fill="var(--ink)">Ringed = sampled</text>
          <text x={330} y={110} fontSize="13" fill="var(--ink)">Parameter p = {fmt(param, 2)}</text>
          <text x={330} y={130} fontSize="13" fill="var(--ink)">Statistic p̂ = {fmt(pHat, 2)}</text>
          <text x={gx} y={348} fontSize="12" fontWeight="700" fill="var(--ink)">Sample proportions from repeated samples ({hist.length})</text>
          <line x1={gx} x2={W - gx} y1={440} y2={440} stroke="var(--muted)" />
          {bins.map((c, i) => Array.from({ length: Math.min(c, 12) }, (_, j) => <circle key={`${i}-${j}`} cx={gx + 10 + i * 21.5} cy={434 - j * 7} r={3.2} fill="var(--math)" />))}
          {[0, 0.25, 0.5, 0.75, 1].map((v) => <text key={v} x={gx + 10 + v * 20 * 21.5} y={458} textAnchor="middle" fontSize="11" fill="var(--muted)">{v}</text>)}
          <line x1={gx + 10 + param * 20 * 21.5} x2={gx + 10 + param * 20 * 21.5} y1={352} y2={442} stroke="var(--danger)" strokeWidth={2} />
        </svg>
      }
      controls={
        <>
          <Choice label="Method" value={method} onChange={(v) => { setMethod(v); setHist([]); }} options={[{ value: "random", label: "Simple random" }, { value: "stratified", label: "Stratified by grade" }, { value: "cluster", label: "Cluster (whole homerooms)" }, { value: "systematic", label: "Systematic (every kth)" }, { value: "convenience", label: "Convenience (nearest the cafeteria)" }]} />
          <Slider label="Sample size" value={n} min={4} max={40} step={4} onChange={(v) => { setN(v); setHist([]); }} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => run(1)}>New sample</Button>
            <Button size="sm" variant="secondary" onClick={() => run(50)}>Draw 50 samples</Button>
          </div>
          <Note>The red line is the true population proportion. A biased method centers its dot plot away from it.</Note>
        </>
      }
      readouts={[
        { label: "Sample p̂", value: fmt(pHat, 2), emphasis: true },
        { label: "Population p", value: fmt(param, 2) },
        { label: "Mean of p̂ values", value: hist.length ? fmt(mean, 3) : "—" },
        { label: "Spread (SD)", value: hist.length > 1 ? fmt(Math.sqrt(hist.reduce((s, v) => s + (v - mean) ** 2, 0) / (hist.length - 1)), 3) : "—" },
      ]}
      assumptions={[
        "The population is 100 made-up students; older grades are more likely to say yes, so grade matters.",
        "Random, stratified and systematic samples here are unbiased: their p̂ values center on p. Stratifying by grade also reduces spread.",
        "Whole homerooms are all one grade, so cluster samples vary a lot. Convenience samples near the cafeteria over-represent 9th graders and are biased low.",
        "A parameter describes the population; a statistic describes a sample and changes from sample to sample.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Two-way frequency table
// ---------------------------------------------------------------------------

type TView = "counts" | "joint" | "row" | "col";
export function twoWay(a: number, b: number, c: number, d: number) {
  const r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d, T = r1 + r2;
  return { r1, r2, c1, c2, T, rowCond: [r1 ? a / r1 : 0, r2 ? c / r2 : 0], colCond: [c1 ? a / c1 : 0, c2 ? b / c2 : 0] };
}

export function TwoWayTable({ params }: SimProps) {
  const init = [num(params, "a", 42, 0, 80), num(params, "b", 18, 0, 80), num(params, "c", 25, 0, 80), num(params, "d", 35, 0, 80)];
  const [v, setV] = useState(init);
  const [view, setView] = useState<TView>(str<TView>(params, "view", "row", ["counts", "joint", "row", "col"]));
  const [a, b, c, d] = v;
  const t = twoWay(a, b, c, d);
  const cellVal = (x: number, row: number, col: number) => view === "counts" ? String(x) : view === "joint" ? fmt(t.T ? x / t.T : 0, 2) : view === "row" ? fmt((row ? t.r2 : t.r1) ? x / (row ? t.r2 : t.r1) : 0, 2) : fmt((col ? t.c2 : t.c1) ? x / (col ? t.c2 : t.c1) : 0, 2);
  const diff = Math.abs(t.rowCond[0] - t.rowCond[1]);
  const W = 480, H = 230, mx = 70, mw = 380;
  const w1 = t.T ? (t.r1 / t.T) * mw : mw / 2;
  return (
    <SimShell
      subject="mathematics"
      title="Two-way frequency table"
      onReset={() => { setV(init); setView(str<TView>(params, "view", "row", ["counts", "joint", "row", "col"])); }}
      visual={
        <div>
          <div className="overflow-x-auto p-3">
            <table className="w-full text-center text-sm tabular-nums">
              <caption className="pb-2 text-left text-xs text-muted">Rows: plays a sport. Columns: gets 8+ hours of sleep. Showing {view === "counts" ? "counts" : view === "joint" ? "joint relative frequencies (÷ grand total)" : view === "row" ? "row conditional frequencies (÷ row total)" : "column conditional frequencies (÷ column total)"}.</caption>
              <thead><tr><th></th><th className="px-2 py-1">8+ h sleep</th><th className="px-2 py-1">Less sleep</th><th className="px-2 py-1">Total</th></tr></thead>
              <tbody>
                <tr><th className="px-2 py-1 text-left">Sport</th><td className="bg-math-soft px-2 py-1 font-semibold">{cellVal(a, 0, 0)}</td><td className="bg-math-soft px-2 py-1 font-semibold">{cellVal(b, 0, 1)}</td><td className="px-2 py-1">{view === "counts" ? t.r1 : view === "joint" ? fmt(t.T ? t.r1 / t.T : 0, 2) : view === "row" ? "1" : "—"}</td></tr>
                <tr><th className="px-2 py-1 text-left">No sport</th><td className="bg-chem-soft px-2 py-1 font-semibold">{cellVal(c, 1, 0)}</td><td className="bg-chem-soft px-2 py-1 font-semibold">{cellVal(d, 1, 1)}</td><td className="px-2 py-1">{view === "counts" ? t.r2 : view === "joint" ? fmt(t.T ? t.r2 / t.T : 0, 2) : view === "row" ? "1" : "—"}</td></tr>
                <tr><th className="px-2 py-1 text-left">Total</th><td className="px-2 py-1">{view === "counts" ? t.c1 : view === "joint" ? fmt(t.T ? t.c1 / t.T : 0, 2) : view === "col" ? "1" : "—"}</td><td className="px-2 py-1">{view === "counts" ? t.c2 : view === "joint" ? fmt(t.T ? t.c2 / t.T : 0, 2) : view === "col" ? "1" : "—"}</td><td className="px-2 py-1">{view === "counts" ? t.T : view === "joint" ? "1" : "—"}</td></tr>
              </tbody>
            </table>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Mosaic plot. ${fmt(t.rowCond[0] * 100, 0)}% of athletes and ${fmt(t.rowCond[1] * 100, 0)}% of non-athletes get 8+ hours of sleep.`} className="block h-auto w-full border-t border-line">
            <text x={10} y={20} fontSize="12" fontWeight="700" fill="var(--ink)">Mosaic: bar width = row size, split = share with 8+ h sleep</text>
            {[0, 1].map((r) => {
              const x = mx + (r ? w1 : 0), w = r ? mw - w1 : w1, p = t.rowCond[r];
              return (
                <g key={r}>
                  <rect x={x + 1} y={30} width={Math.max(0, w - 2)} height={160 * p} fill="var(--success)" fillOpacity={0.45} stroke="var(--success)" />
                  <rect x={x + 1} y={30 + 160 * p} width={Math.max(0, w - 2)} height={160 * (1 - p)} fill="var(--muted)" fillOpacity={0.25} stroke="var(--muted)" />
                  <text x={x + w / 2} y={30 + 160 * p - 6 > 40 ? 30 + 160 * p - 6 : 46} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{fmt(p * 100, 0)}%</text>
                  <text x={x + w / 2} y={212} textAnchor="middle" fontSize="12" fill="var(--ink)">{r ? "No sport" : "Sport"}</text>
                </g>
              );
            })}
          </svg>
        </div>
      }
      controls={
        <>
          <Segmented label="Show" value={view} onChange={setView} options={[{ value: "counts", label: "Counts" }, { value: "joint", label: "Joint" }, { value: "row", label: "Row %" }, { value: "col", label: "Col %" }]} />
          <div className="grid grid-cols-2 gap-3">
            {["Sport, 8+ h", "Sport, less", "No sport, 8+ h", "No sport, less"].map((l, i) => <Slider key={l} label={l} value={v[i]} min={0} max={80} step={1} onChange={(x) => setV((o) => o.map((q, j) => (j === i ? x : q)))} />)}
          </div>
          <EqBox><Tex latex={`P(\\text{8+ h} \\mid \\text{sport}) = \\tfrac{${a}}{${t.r1}} \\approx ${fmt(t.rowCond[0], 3)}`} /></EqBox>
        </>
      }
      readouts={[
        { label: "Association?", value: diff > 0.1 ? "Yes, likely" : "Little or none", emphasis: true },
        { label: "8+ h | sport", value: `${fmt(t.rowCond[0] * 100, 1)}%` },
        { label: "8+ h | no sport", value: `${fmt(t.rowCond[1] * 100, 1)}%` },
        { label: "Grand total", value: t.T },
      ]}
      assumptions={[
        "Marginal totals are row and column sums. Joint relative frequency = cell ÷ grand total.",
        "Conditional relative frequency = cell ÷ its row (or column) total: the share within one group.",
        "If the conditional percentages differ noticeably between groups the variables are associated; here a 10-point gap is used as a rough guide, not a formal test.",
        "Association is not causation; counts are made up for practice.",
      ]}
    />
  );
}
