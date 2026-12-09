// Group m3: sampling. Survey sampling methods and the problems that bias
// them, the bias and variability of estimators, and sampling distributions of
// means, proportions and their differences built by simulation.

import { useMemo, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { binCounts, boolParam, Check, drawShape, linePath, makeRng, mean, normalCdf, normalPdf, randBinom, sampleSd, shapeDensity, SHAPES, shuffle, strParam, XAxis, type Rng, type Shape } from "./m3-core";

// ---------------------------------------------------------------------------
// Survey sampling: methods and sources of bias
// ---------------------------------------------------------------------------

export const COLS = 20;
export const ROWS = 12;
export const POP = COLS * ROWS;
const STRATA_SUPPORT = [0.8, 0.6, 0.4, 0.2];
const STRATUM_NAMES = ["Hillside", "Midtown", "Riverside", "Southfield"];
export const stratumOf = (i: number) => Math.floor(Math.floor(i / COLS) / 3);

/** Fixed town: 60 households per neighborhood; support falls from 80% to 20% down the map (overall 50%). */
export function makeTown() {
  const rng = makeRng(20261202);
  const support: boolean[] = new Array(POP).fill(false);
  for (let s = 0; s < 4; s++) {
    const idx = Array.from({ length: 60 }, (_, k) => s * 60 + k);
    shuffle(idx, rng).slice(0, Math.round(60 * STRATA_SUPPORT[s])).forEach((i) => (support[i] = true));
  }
  return support;
}

export type Method = "srs" | "stratified" | "cluster" | "systematic" | "convenience";
export type Problem = "none" | "undercoverage" | "nonresponse" | "response";

/** Indices chosen by a sampling method from the sampling frame (sorted list of reachable households). */
export function selectSample(method: Method, n: number, frame: number[], rng: Rng): number[] {
  const N = frame.length;
  n = Math.max(1, Math.min(n, N));
  switch (method) {
    case "stratified": {
      const strata = [0, 1, 2, 3].map((s) => frame.filter((i) => stratumOf(i) === s)).filter((g) => g.length);
      // Proportional allocation; distribute rounding leftovers to the first strata.
      const alloc = strata.map((g) => Math.floor((n * g.length) / N));
      let left = n - alloc.reduce((s, v) => s + v, 0);
      for (let k = 0; left > 0; k = (k + 1) % strata.length, left--) alloc[k]++;
      return strata.flatMap((g, k) => shuffle(g, rng).slice(0, alloc[k]));
    }
    case "cluster": {
      // Clusters are the 20 streets running down the map (columns): each crosses every neighborhood.
      const m = Math.max(1, Math.round(n / ROWS));
      const cols = shuffle(Array.from({ length: COLS }, (_, c) => c), rng).slice(0, m);
      return frame.filter((i) => cols.includes(i % COLS));
    }
    case "systematic": {
      const k = Math.max(1, Math.floor(N / n));
      const start = Math.floor(rng() * k);
      return Array.from({ length: n }, (_, j) => frame[start + j * k]).filter((v) => v !== undefined);
    }
    case "convenience":
      return frame.slice(0, n); // the households nearest the surveyor's corner (top of the map)
    default:
      return shuffle(frame, rng).slice(0, n);
  }
}

/** Survey outcome: who responds and what they say. */
export function runSurvey(method: Method, problem: Problem, n: number, support: boolean[], rng: Rng) {
  const all = Array.from({ length: POP }, (_, i) => i);
  const frame = problem === "undercoverage" ? all.filter((i) => stratumOf(i) !== 3) : all; // Southfield has no listed phones
  const chosen = selectSample(method, n, frame, rng);
  const responded = chosen.filter((i) => problem !== "nonresponse" || rng() < (support[i] ? 0.8 : 0.3)); // opponents tend to hang up
  const said = responded.map((i) => support[i] || (problem === "response" && rng() < 0.35)); // leading question pushes some to "yes"
  const phat = said.length ? said.filter(Boolean).length / said.length : NaN;
  return { chosen, responded, phat };
}

export function SurveySampling({ params }: SimProps) {
  const support = useMemo(makeTown, []);
  const p = support.filter(Boolean).length / POP;
  const init = {
    method: strParam<Method>(params, "method", "srs", ["srs", "stratified", "cluster", "systematic", "convenience"]),
    problem: strParam<Problem>(params, "problem", "none", ["none", "undercoverage", "nonresponse", "response"]),
    n: Math.round(num(params, "n", 24, 4, 120)),
    showProblems: boolParam(params, "problems", false),
  };
  const [method, setMethod] = useState(init.method);
  const [problem, setProblem] = useState(init.problem);
  const [n, setN] = useState(init.n);
  const [showStrata, setShowStrata] = useState(true);
  const rng = useMemo(() => makeRng(), []);
  const [last, setLast] = useState<ReturnType<typeof runSurvey> | null>(null);
  const [estimates, setEstimates] = useState<number[]>([]);
  const take = (k: number) => {
    let r = last;
    const out: number[] = [];
    for (let i = 0; i < k; i++) { r = runSurvey(method, problem, n, support, rng); out.push(r.phat); }
    setLast(r);
    setEstimates((e) => [...e, ...out].slice(-2000));
  };
  const change = (fn: () => void) => { fn(); setEstimates([]); setLast(null); };
  const chosen = new Set(last?.chosen ?? []);
  const responded = new Set(last?.responded ?? []);
  const valid = estimates.filter(Number.isFinite);
  const avg = mean(valid);
  const sd = sampleSd(valid);

  const W = 480;
  const cell = 21;
  const gx = (W - COLS * cell) / 2;
  const gy = 18;
  const H = gy + ROWS * cell + 130;
  const ex = scale(0, 1, 30, W - 14);
  const dotY = H - 40;
  const stacks = new Map<number, number>();
  return (
    <SimShell
      subject="mathematics"
      title="Sampling a town"
      onReset={() => { setMethod(init.method); setProblem(init.problem); setN(init.n); setEstimates([]); setLast(null); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Map of ${POP} households in 4 neighborhoods; ${Math.round(p * 100)}% support the plan. ${last ? `Last sample: ${last.chosen.length} chosen, ${last.responded.length} responded, sample proportion ${fmt(last.phat, 3)}.` : "No sample yet."} ${valid.length ? `${valid.length} samples so far, average estimate ${fmt(avg, 3)}.` : ""}`}>
          <text x={gx} y={12} fontSize="10" fill="var(--muted)">Filled: supports the plan · Ringed: selected · Ink dot: responded</text>
          {Array.from({ length: POP }, (_, i) => {
            const r = Math.floor(i / COLS);
            const c = i % COLS;
            const s = stratumOf(i);
            const unreachable = problem === "undercoverage" && s === 3;
            return (
              <g key={i}>
                <rect x={gx + c * cell + 2} y={gy + r * cell + 2} width={cell - 4} height={cell - 4} rx={3}
                  fill={support[i] ? "var(--math)" : "var(--surface)"} fillOpacity={unreachable ? 0.25 : support[i] ? 0.55 : 1}
                  stroke={chosen.has(i) ? "var(--chem)" : "var(--line)"} strokeWidth={chosen.has(i) ? 3 : 1} strokeDasharray={unreachable ? "2 2" : undefined} />
                {responded.has(i) && <circle cx={gx + c * cell + cell / 2} cy={gy + r * cell + cell / 2} r={2.6} fill="var(--ink)" />}
              </g>
            );
          })}
          {showStrata && [1, 2, 3].map((s) => <line key={s} x1={gx - 4} x2={gx + COLS * cell + 4} y1={gy + s * 3 * cell} y2={gy + s * 3 * cell} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="6 3" />)}
          {showStrata && STRATUM_NAMES.map((nm, s) => <text key={nm} x={gx + COLS * cell + 2} y={gy + s * 3 * cell + 1.5 * cell + 4} fontSize="9" fill="var(--muted)" transform={`rotate(90 ${gx + COLS * cell + 2} ${gy + s * 3 * cell + 1.5 * cell + 4})`} textAnchor="middle">{nm}</text>)}
          {problem === "undercoverage" && <text x={W / 2} y={gy + 10.5 * cell + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--danger)">Southfield: not in the sampling frame</text>}
          <text x={30} y={gy + ROWS * cell + 22} fontSize="11" fontWeight="600" fill="var(--muted)">Sample proportions p̂ from repeated samples (line: true p = {fmt(p, 2)})</text>
          {valid.slice(-300).map((v, i) => {
            const b = Math.round(v * 50);
            const s = stacks.get(b) ?? 0;
            stacks.set(b, s + 1);
            const cy = dotY - 5 - s * 4.2;
            return cy > gy + ROWS * cell + 28 ? <circle key={i} cx={ex(b / 50)} cy={cy} r={2.2} fill="var(--chem)" fillOpacity={0.8} /> : null;
          })}
          <line x1={ex(p)} x2={ex(p)} y1={gy + ROWS * cell + 28} y2={dotY} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 3" />
          {valid.length > 1 && <polygon points={`${ex(avg)},${dotY + 1} ${ex(avg) - 6},${dotY + 11} ${ex(avg) + 6},${dotY + 11}`} fill="var(--danger)" />}
          <XAxis lo={0} hi={1} y={dotY} sx={ex} count={10} format={(v) => fmt(v, 1)} />
        </svg>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="m3-method">Sampling method</label>
          <select id="m3-method" value={method} onChange={(e) => change(() => setMethod(e.target.value as Method))} className="h-9 w-full rounded-md border border-line bg-surface px-2 text-sm">
            <option value="srs">Simple random sample</option>
            <option value="stratified">Stratified (by neighborhood)</option>
            <option value="cluster">Cluster (whole streets)</option>
            <option value="systematic">Systematic (every kth house)</option>
            <option value="convenience">Convenience (nearest houses)</option>
          </select>
          {init.showProblems && (
            <>
              <label className="block text-sm font-semibold" htmlFor="m3-problem">Problem</label>
              <select id="m3-problem" value={problem} onChange={(e) => change(() => setProblem(e.target.value as Problem))} className="h-9 w-full rounded-md border border-line bg-surface px-2 text-sm">
                <option value="none">None</option>
                <option value="undercoverage">Undercoverage (Southfield unlisted)</option>
                <option value="nonresponse">Nonresponse (opponents hang up)</option>
                <option value="response">Response / wording bias (leading question)</option>
              </select>
            </>
          )}
          <Slider label="Sample size n" value={n} min={4} max={120} step={1} onChange={(v) => change(() => setN(v))} />
          <Check label="Show neighborhoods (strata)" checked={showStrata} onChange={setShowStrata} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => take(1)}>1 sample</Button>
            <Button size="sm" variant="secondary" onClick={() => take(10)}>10</Button>
            <Button size="sm" onClick={() => take(200)}>200</Button>
          </div>
        </>
      }
      readouts={[
        { label: "True proportion p", value: fmt(p, 3) },
        { label: "This sample's p̂", value: last ? `${fmt(last.phat, 3)} (${last.responded.length} answers)` : "—", emphasis: true },
        { label: "Average of all p̂", value: valid.length ? fmt(avg, 3) : "—", emphasis: true },
        { label: "Bias (average − p)", value: valid.length ? fmt(avg - p, 3) : "—" },
        { label: "SD of p̂ (variability)", value: valid.length > 1 ? fmt(sd, 3) : "—" },
        { label: "Samples", value: valid.length },
      ]}
      assumptions={[
        "The town has 240 households in 4 neighborhoods of 60; support is 80%, 60%, 40% and 20% from top to bottom, 50% overall.",
        "Stratified samples take an SRS from each neighborhood in proportion to its size. Clusters are whole streets (columns), each of which crosses all four neighborhoods. Systematic samples take every kth house from a random start. The convenience sample takes the houses nearest the top-left corner.",
        "Undercoverage: Southfield is missing from the list being sampled. Nonresponse: supporters answer 80% of the time but opponents only 30%. Response bias: a leading question makes 35% of opponents say they support the plan.",
        "Bias is a systematic shift in the center of the p̂ values; it does not shrink as n grows. Variability (the SD of p̂) does shrink with larger n.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Biased and unbiased estimators
// ---------------------------------------------------------------------------

type Target = "max" | "variance";
interface Estimator { name: string; color: string; f: (xs: number[]) => number }
const POP_MAX = 100;
const POP_VAR = (POP_MAX * POP_MAX - 1) / 12;
export const ESTIMATORS: Record<Target, Estimator[]> = {
  max: [
    { name: "Sample maximum", color: "var(--danger)", f: (xs) => Math.max(...xs) },
    { name: "max + max/n − 1", color: "var(--math)", f: (xs) => { const m = Math.max(...xs); return m + m / xs.length - 1; } },
    { name: "2x̄ − 1", color: "var(--physics)", f: (xs) => 2 * mean(xs) - 1 },
  ],
  variance: [
    { name: "Σ(x − x̄)² ÷ n", color: "var(--danger)", f: (xs) => { const m = mean(xs); return xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length; } },
    { name: "s² = Σ(x − x̄)² ÷ (n − 1)", color: "var(--math)", f: (xs) => sampleSd(xs) ** 2 },
  ],
};
/** Draw n values from 1..100: without replacement (serial numbers) or with replacement. */
export function drawSerials(n: number, replace: boolean, rng: Rng) {
  if (replace) return Array.from({ length: n }, () => 1 + Math.floor(rng() * POP_MAX));
  return shuffle(Array.from({ length: POP_MAX }, (_, i) => i + 1), rng).slice(0, n);
}

export function EstimatorBias({ params }: SimProps) {
  const initTarget = strParam<Target>(params, "target", "max", ["max", "variance"]);
  const initN = Math.round(num(params, "n", 10, 2, 50));
  const [target, setTarget] = useState(initTarget);
  const [n, setN] = useState(initN);
  const [res, setRes] = useState<number[][]>([]);
  const rng = useMemo(() => makeRng(), []);
  const ests = ESTIMATORS[target];
  const truth = target === "max" ? POP_MAX : POP_VAR;
  const take = (k: number) => setRes((r) => [...r, ...Array.from({ length: k }, () => { const xs = drawSerials(n, target === "variance", rng); return ests.map((e) => e.f(xs)); })].slice(-3000));
  const change = (fn: () => void) => { fn(); setRes([]); };
  const lo = target === "max" ? 0 : 0;
  const hi = target === "max" ? 200 : POP_VAR * 2.6;
  const W = 480;
  const rowH = 92;
  const H = 20 + ests.length * rowH + 34;
  const sx = scale(lo, hi, 20, W - 14);
  const bins = 50;
  const summaries = ests.map((_, j) => { const v = res.map((r) => r[j]); return { m: mean(v), sd: sampleSd(v), v }; });
  return (
    <SimShell
      subject="mathematics"
      title="Biased and unbiased estimators"
      onReset={() => { setTarget(initTarget); setN(initN); setRes([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Sampling distributions of ${ests.length} estimators of the population ${target === "max" ? "maximum, 100" : `variance, ${fmt(POP_VAR, 1)}`}, from ${res.length} samples of size ${n}. ${ests.map((e, j) => `${e.name}: mean ${fmt(summaries[j].m, 1)}, SD ${fmt(summaries[j].sd, 1)}`).join("; ")}.`}>
          <line x1={sx(truth)} x2={sx(truth)} y1={10} y2={H - 30} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 3" />
          <text x={sx(truth) + 4} y={14} fontSize="11" fontWeight="700" fill="var(--ink)">parameter = {fmt(truth, 2)}</text>
          {ests.map((e, j) => {
            const y0 = 20 + (j + 1) * rowH;
            const c = binCounts(summaries[j].v, lo, hi, bins);
            const top = Math.max(1, ...c);
            const bw = (hi - lo) / bins;
            return (
              <g key={e.name}>
                <text x={20} y={y0 - rowH + 22} fontSize="12" fontWeight="700" fill={e.color}>{e.name}</text>
                {c.map((k, i) => k > 0 && <rect key={i} x={sx(lo + i * bw)} y={y0 - 6 - (k / top) * (rowH - 36)} width={sx(lo + bw) - sx(lo) - 0.5} height={(k / top) * (rowH - 36)} fill={e.color} fillOpacity={0.5} />)}
                <line x1={20} x2={W - 14} y1={y0 - 6} y2={y0 - 6} stroke="var(--line)" />
                {res.length > 1 && <polygon points={`${sx(summaries[j].m)},${y0 - 6} ${sx(summaries[j].m) - 6},${y0 + 4} ${sx(summaries[j].m) + 6},${y0 + 4}`} fill={e.color} />}
              </g>
            );
          })}
          <XAxis lo={lo} hi={hi} y={H - 30} sx={sx} count={8} format={(v) => fmt(v, 0)} />
        </svg>
      }
      controls={
        <>
          <Segmented label="Parameter to estimate" value={target} onChange={(v) => change(() => setTarget(v))} options={[{ value: "max", label: "Population max" }, { value: "variance", label: "Population variance" }]} />
          <p className="text-sm text-muted">{target === "max" ? "A population of serial numbers 1 to 100. Each sample draws n different numbers." : "A population of whole numbers 1 to 100, equally likely; draws are independent (with replacement)."}</p>
          <Slider label="Sample size n" value={n} min={2} max={50} step={1} onChange={(v) => change(() => setN(v))} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => take(1)}>1 sample</Button>
            <Button size="sm" variant="secondary" onClick={() => take(100)}>100</Button>
            <Button size="sm" onClick={() => take(1000)}>1000</Button>
          </div>
          <p className="text-xs text-muted">Triangles mark the mean of each estimator's values. Unbiased: the triangle sits on the dashed line.</p>
        </>
      }
      readouts={[
        { label: "Samples", value: res.length.toLocaleString() },
        { label: "Parameter", value: fmt(truth, 2) },
        ...ests.flatMap((e, j) => [
          { label: `${e.name}: mean (bias)`, value: res.length ? `${fmt(summaries[j].m, 2)} (${summaries[j].m - truth >= 0 ? "+" : ""}${fmt(summaries[j].m - truth, 2)})` : "—", emphasis: j === 0 },
          { label: `${e.name}: SD`, value: res.length > 1 ? fmt(summaries[j].sd, 2) : "—" },
        ]),
      ]}
      assumptions={[
        "An estimator is unbiased if the mean of its sampling distribution equals the parameter; variability is the spread (SD) of that distribution.",
        "Population maximum: the sample maximum can never exceed 100, so it is biased low. max + max/n − 1 (for draws without replacement) and 2x̄ − 1 are both unbiased, but they differ in variability.",
        "Population variance of the whole numbers 1 to 100: σ² = (100² − 1)/12 = 833.25. Dividing by n underestimates σ² on average by the factor (n − 1)/n; dividing by n − 1 removes the bias.",
        "Larger samples reduce the variability of every estimator, and shrink the bias of the biased ones.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Sampling distribution lab
// ---------------------------------------------------------------------------

type Stat = "mean" | "prop" | "diffMeans" | "diffProps";
export function samplingTheory(stat: Stat, a: { mu1: number; s1: number; n1: number; mu2: number; s2: number; n2: number; p1: number; p2: number }) {
  switch (stat) {
    case "mean": return { center: a.mu1, sd: a.s1 / Math.sqrt(a.n1) };
    case "prop": return { center: a.p1, sd: Math.sqrt((a.p1 * (1 - a.p1)) / a.n1) };
    case "diffMeans": return { center: a.mu1 - a.mu2, sd: Math.sqrt((a.s1 * a.s1) / a.n1 + (a.s2 * a.s2) / a.n2) };
    default: return { center: a.p1 - a.p2, sd: Math.sqrt((a.p1 * (1 - a.p1)) / a.n1 + (a.p2 * (1 - a.p2)) / a.n2) };
  }
}

const STAT_SYMBOL: Record<Stat, string> = { mean: "x̄", prop: "p̂", diffMeans: "x̄₁ − x̄₂", diffProps: "p̂₁ − p̂₂" };

export function SamplingDistributionLab({ params }: SimProps) {
  const init = {
    stat: strParam<Stat>(params, "stat", "mean", ["mean", "prop", "diffMeans", "diffProps"]),
    shape: strParam<Shape>(params, "shape", "normal", SHAPES),
    mu1: num(params, "mu1", 170, -500, 1000), s1: num(params, "sigma1", 10, 0.1, 500), n1: Math.round(num(params, "n1", 25, 1, 200)),
    mu2: num(params, "mu2", 38, -500, 1000), s2: num(params, "sigma2", 8, 0.1, 500), n2: Math.round(num(params, "n2", 64, 1, 200)),
    p1: num(params, "p1", 0.6, 0.01, 0.99), p2: num(params, "p2", 0.5, 0.01, 0.99),
    cut: num(params, "cutoff", 173, -1000, 1000),
    dir: strParam<"greater" | "less">(params, "direction", "greater", ["greater", "less"]),
  };
  const [stat, setStat] = useState(init.stat);
  const [shape, setShape] = useState(init.shape);
  const [mu1, setMu1] = useState(init.mu1);
  const [s1, setS1] = useState(init.s1);
  const [n1, setN1] = useState(init.n1);
  const [mu2, setMu2] = useState(init.mu2);
  const [s2, setS2] = useState(init.s2);
  const [n2, setN2] = useState(init.n2);
  const [p1, setP1] = useState(init.p1);
  const [p2, setP2] = useState(init.p2);
  const [cut, setCut] = useState(init.cut);
  const [dir, setDir] = useState(init.dir);
  const [showPop, setShowPop] = useState(boolParam(params, "population", true));
  const [vals, setVals] = useState<number[]>([]);
  const [lastSample, setLastSample] = useState<number[]>([]);
  const rng = useMemo(() => makeRng(), []);
  const args = { mu1, s1, n1, mu2, s2, n2, p1, p2 };
  const th = samplingTheory(stat, args);
  const isProp = stat === "prop" || stat === "diffProps";
  const two = stat === "diffMeans" || stat === "diffProps";
  const drawOne = () => {
    if (stat === "mean" || stat === "diffMeans") {
      const a = Array.from({ length: n1 }, () => mu1 + s1 * drawShape(shape, rng));
      const m = mean(a);
      setLastSample(a);
      if (stat === "mean") return m;
      return m - mean(Array.from({ length: n2 }, () => mu2 + s2 * drawShape(shape, rng)));
    }
    const x1 = randBinom(rng, n1, p1) / n1;
    return stat === "prop" ? x1 : x1 - randBinom(rng, n2, p2) / n2;
  };
  const take = (k: number) => setVals((v) => [...v, ...Array.from({ length: k }, drawOne)].slice(-10000));
  const change = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setVals([]); setLastSample([]); };
  const simMean = mean(vals);
  const simSd = sampleSd(vals);
  const theoryP = th.sd > 0 ? (dir === "greater" ? 1 - normalCdf(cut, th.center, th.sd) : normalCdf(cut, th.center, th.sd)) : NaN;
  const simP = vals.length ? vals.filter((v) => (dir === "greater" ? v > cut : v < cut)).length / vals.length : NaN;
  const popSd = stat === "mean" ? s1 : th.sd;
  const span = Math.max(th.sd * 4.5, stat === "mean" && showPop ? s1 * 3.6 : 0, 1e-6);
  const lo = th.center - span;
  const hi = th.center + span;
  const W = 480;
  const H = 320;
  const sx = scale(lo, hi, 20, W - 14);
  const bins = 40;
  const bwid = (hi - lo) / bins;
  const counts = binCounts(vals, lo, hi, bins);
  const dens = counts.map((c) => (vals.length ? c / (vals.length * bwid) : 0));
  const peak = Math.max(normalPdf(0, 0, th.sd), ...dens) * 1.12;
  const sy = scale(0, peak, 250, 40);
  const popY = scale(0, (shape === "skewed" ? 1 : 0.5) / (popSd || 1), 250, 40);
  const cutX = sx(Math.max(lo, Math.min(hi, cut)));
  const conds = isProp
    ? [n1 * p1, n1 * (1 - p1), ...(two ? [n2 * p2, n2 * (1 - p2)] : [])].every((v) => v >= 10)
    : shape === "normal" || (n1 >= 30 && (!two || n2 >= 30));
  const cutStep = isProp ? 0.005 : Math.max(0.01, Number((th.sd / 20).toPrecision(1)));

  return (
    <SimShell
      subject="mathematics"
      title={`Sampling distribution of ${STAT_SYMBOL[stat]}`}
      onReset={() => { setStat(init.stat); setShape(init.shape); setMu1(init.mu1); setS1(init.s1); setN1(init.n1); setMu2(init.mu2); setS2(init.s2); setN2(init.n2); setP1(init.p1); setP2(init.p2); setCut(init.cut); setDir(init.dir); setVals([]); setLastSample([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Histogram of ${vals.length} simulated values of ${STAT_SYMBOL[stat]}. Theory: mean ${fmt(th.center, 3)}, standard deviation ${fmt(th.sd, 4)}. P(${STAT_SYMBOL[stat]} ${dir === "greater" ? ">" : "<"} ${fmt(cut, 3)}) ≈ ${fmt(theoryP, 4)}.`}>
          {stat === "mean" && showPop && (
            <g>
              <path d={linePath((x) => shapeDensity(shape, (x - mu1) / s1) / s1, lo, hi, sx, popY, Infinity, 240)} fill="var(--physics)" fillOpacity={0.12} stroke="var(--physics)" strokeWidth={2} strokeDasharray="5 3" />
              <text x={W - 14} y={28} textAnchor="end" fontSize="10" fill="var(--physics)">dashed: population of individuals (scaled to fit)</text>
            </g>
          )}
          {counts.map((c, i) => c > 0 && <rect key={i} x={sx(lo + i * bwid)} y={sy(dens[i])} width={sx(lo + bwid) - sx(lo) - 0.5} height={sy(0) - sy(dens[i])} fill={(dir === "greater" ? lo + (i + 0.5) * bwid > cut : lo + (i + 0.5) * bwid < cut) ? "var(--chem)" : "var(--math)"} fillOpacity={0.55} />)}
          <path d={linePath((x) => normalPdf(x, th.center, th.sd), lo, hi, sx, sy)} fill="none" stroke="var(--ink)" strokeWidth={2.2} />
          <line x1={cutX} x2={cutX} y1={36} y2={250} stroke="var(--chem)" strokeWidth={2.5} />
          <text x={Math.min(W - 70, Math.max(70, cutX))} y={34} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--chem)">cutoff {fmt(cut, 3)}</text>
          {stat === "mean" && lastSample.slice(0, 200).map((v, i) => v >= lo && v <= hi && <circle key={i} cx={sx(v)} cy={262 + (i % 3) * 4} r={1.8} fill="var(--physics)" fillOpacity={0.7} />)}
          <XAxis lo={lo} hi={hi} y={250} sx={sx} count={8} format={(v) => fmt(v, isProp ? 2 : 1)} label={STAT_SYMBOL[stat]} />
          <text x={20} y={14} fontSize="11" fill="var(--muted)">Bars: simulated {STAT_SYMBOL[stat]} values · black curve: normal model N({fmt(th.center, 3)}, {fmt(th.sd, 4)})</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Statistic" value={stat} onChange={change(setStat)} options={[{ value: "mean", label: "x̄" }, { value: "prop", label: "p̂" }, { value: "diffMeans", label: "x̄₁ − x̄₂" }, { value: "diffProps", label: "p̂₁ − p̂₂" }]} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => take(1)}>1 sample</Button>
            <Button size="sm" variant="secondary" onClick={() => take(100)}>100</Button>
            <Button size="sm" onClick={() => take(2000)}>2000</Button>
          </div>
          {!isProp && (
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">Population shape</span>
              <select value={shape} onChange={(e) => change(setShape)(e.target.value as Shape)} className="h-9 w-full rounded-md border border-line bg-surface px-2 text-sm">
                <option value="normal">Normal</option>
                <option value="skewed">Strongly skewed right</option>
                <option value="uniform">Uniform</option>
                <option value="bimodal">Bimodal</option>
              </select>
            </label>
          )}
          {isProp ? (
            <>
              <Slider label={two ? "p₁" : "Population proportion p"} value={p1} min={0.01} max={0.99} step={0.01} onChange={change(setP1)} />
              <Slider label={two ? "n₁" : "Sample size n"} value={n1} min={1} max={200} step={1} onChange={change(setN1)} />
              {two && <Slider label="p₂" value={p2} min={0.01} max={0.99} step={0.01} onChange={change(setP2)} />}
              {two && <Slider label="n₂" value={n2} min={1} max={200} step={1} onChange={change(setN2)} />}
            </>
          ) : (
            <>
              <Slider label={two ? "μ₁" : "Population mean μ"} value={mu1} min={Math.min(0, init.mu1 - 100)} max={init.mu1 + 100} step={1} onChange={change(setMu1)} />
              <Slider label={two ? "σ₁" : "Population SD σ"} value={s1} min={Math.max(0.5, init.s1 / 5)} max={init.s1 * 4} step={0.5} onChange={change(setS1)} />
              <Slider label={two ? "n₁" : "Sample size n"} value={n1} min={1} max={200} step={1} onChange={change(setN1)} />
              {two && <Slider label="μ₂" value={mu2} min={Math.min(0, init.mu2 - 100)} max={init.mu2 + 100} step={1} onChange={change(setMu2)} />}
              {two && <Slider label="σ₂" value={s2} min={Math.max(0.5, init.s2 / 5)} max={init.s2 * 4} step={0.5} onChange={change(setS2)} />}
              {two && <Slider label="n₂" value={n2} min={1} max={200} step={1} onChange={change(setN2)} />}
              {stat === "mean" && <Check label="Show the population of individuals" checked={showPop} onChange={setShowPop} />}
            </>
          )}
          <Segmented label="Probability" value={dir} onChange={setDir} options={[{ value: "greater", label: `P(${STAT_SYMBOL[stat]} > c)` }, { value: "less", label: `P(${STAT_SYMBOL[stat]} < c)` }]} />
          <Slider label="Cutoff c" value={cut} min={Number((th.center - 4 * th.sd).toFixed(4))} max={Number((th.center + 4 * th.sd).toFixed(4))} step={cutStep} onChange={setCut} format={(v) => fmt(v, isProp ? 3 : 2)} />
        </>
      }
      readouts={[
        { label: `Theory: mean of ${STAT_SYMBOL[stat]}`, value: fmt(th.center, 4), emphasis: true },
        { label: `Theory: SD of ${STAT_SYMBOL[stat]}`, value: fmt(th.sd, 4), emphasis: true },
        { label: "Simulated mean", value: vals.length ? fmt(simMean, 4) : "—" },
        { label: "Simulated SD", value: vals.length > 1 ? fmt(simSd, 4) : "—" },
        { label: `Normal model P (z = ${fmt((cut - th.center) / th.sd, 2)})`, value: fmt(theoryP, 4) },
        { label: "Simulated proportion", value: vals.length ? `${fmt(simP, 4)} of ${vals.length}` : "—" },
        { label: "Normal shape OK?", value: conds ? "Yes" : isProp ? "No: a count is below 10" : "Not yet: n < 30, non-normal population" },
      ]}
      assumptions={[
        "Samples are random and independent, and each is at most 10% of its population, so the SD formulas apply.",
        "x̄: mean μ, SD σ/√n. p̂: mean p, SD √(p(1 − p)/n). Differences of independent statistics: the means subtract and the variances ADD.",
        "Shape: x̄ is exactly normal when the population is normal and approximately normal for n ≥ 30 otherwise (central limit theorem). p̂ is approximately normal when np and n(1 − p) are at least 10 (for differences, all four counts).",
        "The normal-model probability uses z = (c − mean)/SD; compare it with the simulated proportion.",
        "Populations are normal, strongly right-skewed (exponential), uniform or bimodal, each rescaled to exactly the μ and σ you choose.",
      ]}
    />
  );
}
