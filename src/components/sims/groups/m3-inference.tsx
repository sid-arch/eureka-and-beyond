// Group m3: inference. Confidence intervals that capture or miss, the t
// distributions, significance tests for one and two proportions or means
// (P-value as an area), and Type I / Type II errors and power.

import { useMemo, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import {
  areaPath, binCounts, boolParam, Check, fmtP, invNorm, linePath, makeRng, mean, normalCdf, normalPdf, pValue, randBinom, randNormal, sampleSd,
  strParam, tCdf, tPdf, tStar, welchDf, XAxis, zStar, type Tail,
} from "./m3-core";

// ---------------------------------------------------------------------------
// Confidence intervals: capture or miss
// ---------------------------------------------------------------------------

export function propInterval(phat: number, n: number, C: number) {
  const se = Math.sqrt((phat * (1 - phat)) / n);
  const me = zStar(C) * se;
  return { lo: phat - me, hi: phat + me, se, me };
}
export function meanInterval(xbar: number, s: number, n: number, C: number, useZ = false) {
  const se = s / Math.sqrt(n);
  const crit = useZ ? zStar(C) : tStar(C, n - 1);
  return { lo: xbar - crit * se, hi: xbar + crit * se, se, me: crit * se, crit };
}
/** Smallest n with margin of error at most `me` for a proportion (p* = guess). */
export const sampleSizeForMe = (me: number, C: number, pStar = 0.5) => Math.ceil((zStar(C) / me) ** 2 * pStar * (1 - pStar) - 1e-9);

interface Ci { est: number; lo: number; hi: number }

export function CiCapture({ params }: SimProps) {
  const init = {
    kind: strParam<"prop" | "mean">(params, "kind", "prop", ["prop", "mean"]),
    p: num(params, "p", 0.54, 0.02, 0.98),
    mu: num(params, "mu", 52, -1000, 1000),
    sigma: num(params, "sigma", 8, 0.1, 500),
    n: Math.round(num(params, "n", 500, 2, 2000)),
    conf: num(params, "conf", 0.95, 0.5, 0.995),
    claim: params?.claim === undefined ? NaN : num(params, "claim", 0.5, -1000, 1000),
    useZ: boolParam(params, "useZ", false),
    plan: boolParam(params, "plan", false),
  };
  const [kind, setKind] = useState(init.kind);
  const [p, setP] = useState(init.p);
  const [mu] = useState(init.mu);
  const [sigma, setSigma] = useState(init.sigma);
  const [n, setN] = useState(init.n);
  const [conf, setConf] = useState(init.conf);
  const [useZ, setUseZ] = useState(init.useZ);
  const [showClaim, setShowClaim] = useState(Number.isFinite(init.claim));
  const [claim, setClaim] = useState(Number.isFinite(init.claim) ? init.claim : init.kind === "prop" ? 0.5 : init.mu);
  const [me, setMe] = useState(0.03);
  const rng = useMemo(() => makeRng(), []);
  const param = kind === "prop" ? p : mu;
  const nMax = kind === "prop" ? 2000 : 200;
  const nn = Math.min(n, nMax);
  const makeOne = (): Ci => {
    if (kind === "prop") {
      const ph = randBinom(rng, nn, p) / nn;
      const ci = propInterval(ph, nn, conf);
      return { est: ph, lo: ci.lo, hi: ci.hi };
    }
    const xs = Array.from({ length: nn }, () => mu + sigma * randNormal(rng));
    const ci = meanInterval(mean(xs), sampleSd(xs), nn, conf, useZ);
    return { est: mean(xs), lo: ci.lo, hi: ci.hi };
  };
  const [cis, setCis] = useState<Ci[]>([]);
  const take = (k: number) => setCis((c) => [...c, ...Array.from({ length: k }, makeOne)].slice(-2000));
  const change = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setCis([]); };
  const hits = cis.filter((c) => c.lo <= param && param <= c.hi).length;
  const cur = cis[cis.length - 1];
  const sdStat = kind === "prop" ? Math.sqrt((p * (1 - p)) / nn) : sigma / Math.sqrt(nn);
  const span = Math.max(sdStat * 4.6, kind === "prop" ? 0.02 : 0);
  const lo = param - span;
  const hi = param + span;
  const W = 480;
  const H = 360;
  const sx = scale(lo, hi, 16, W - 16);
  const shown = cis.slice(-40);
  const rowH = 7.2;
  const cx = (v: number) => sx(Math.max(lo, Math.min(hi, v)));
  const claimIn = cur ? cur.lo <= claim && claim <= cur.hi : false;
  return (
    <SimShell
      subject="mathematics"
      title="Confidence intervals: capture or miss"
      onReset={() => { setKind(init.kind); setP(init.p); setSigma(init.sigma); setN(init.n); setConf(init.conf); setUseZ(init.useZ); setCis([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`${cis.length} intervals at ${fmt(conf * 100, 1)}% confidence; ${hits} capture the true ${kind === "prop" ? "proportion" : "mean"} ${fmt(param, 3)}.${cur ? ` Latest interval: ${fmt(cur.lo, 3)} to ${fmt(cur.hi, 3)}.` : ""}`}>
          <line x1={sx(param)} x2={sx(param)} y1={14} y2={H - 30} stroke="var(--ink)" strokeWidth={2} />
          <text x={sx(param) + 4} y={12} fontSize="11" fontWeight="700" fill="var(--ink)">true {kind === "prop" ? "p" : "μ"} = {fmt(param, 3)}</text>
          {showClaim && claim >= lo && claim <= hi && (
            <g>
              <line x1={sx(claim)} x2={sx(claim)} y1={24} y2={H - 30} stroke="var(--warning)" strokeWidth={2.5} strokeDasharray="6 4" />
              <text x={sx(claim) + (claim < param ? -4 : 4)} y={34} textAnchor={claim < param ? "end" : "start"} fontSize="11" fontWeight="700" fill="var(--warning)">claim {fmt(claim, 3)}</text>
            </g>
          )}
          {shown.map((c, i) => {
            const y = H - 40 - (shown.length - 1 - i) * rowH;
            const hit = c.lo <= param && param <= c.hi;
            return (
              <g key={i}>
                <line x1={cx(c.lo)} x2={cx(c.hi)} y1={y} y2={y} stroke={hit ? "var(--success)" : "var(--danger)"} strokeWidth={i === shown.length - 1 ? 4 : 2.5} strokeLinecap="round" />
                <circle cx={cx(c.est)} cy={y} r={2.3} fill="var(--ink)" />
              </g>
            );
          })}
          {!cis.length && <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="13" fill="var(--muted)">Take samples to build intervals.</text>}
          <XAxis lo={lo} hi={hi} y={H - 30} sx={sx} count={7} format={(v) => fmt(v, kind === "prop" ? 3 : 1)} label={kind === "prop" ? "proportion" : "mean"} />
        </svg>
      }
      controls={
        <>
          <Segmented label="Parameter" value={kind} onChange={change(setKind)} options={[{ value: "prop", label: "Proportion p" }, { value: "mean", label: "Mean μ" }]} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => take(1)}>1 sample</Button>
            <Button size="sm" variant="secondary" onClick={() => take(20)}>20</Button>
            <Button size="sm" onClick={() => take(200)}>200</Button>
          </div>
          {kind === "prop"
            ? <Slider label="True proportion p" value={p} min={0.02} max={0.98} step={0.01} onChange={change(setP)} />
            : <Slider label="Population SD σ" value={sigma} min={Math.max(0.1, init.sigma / 5)} max={init.sigma * 3} step={0.1} onChange={change(setSigma)} />}
          <Slider label="Sample size n" value={nn} min={kind === "prop" ? 10 : 2} max={nMax} step={1} onChange={change(setN)} />
          <Slider label="Confidence level" value={conf} min={0.5} max={0.995} step={0.005} onChange={change(setConf)} format={(v) => `${fmt(v * 100, 1)}%`} />
          {kind === "mean" && <Check label="Use z* with s (wrong for small n)" checked={useZ} onChange={change(setUseZ)} />}
          <Check label="Show a claimed value" checked={showClaim} onChange={setShowClaim} />
          {showClaim && <Slider label="Claimed value" value={claim} min={Number(lo.toFixed(3))} max={Number(hi.toFixed(3))} step={kind === "prop" ? 0.005 : 0.1} onChange={setClaim} format={(v) => fmt(v, 3)} />}
          {init.plan && kind === "prop" && <Slider label="Planning: desired margin of error" value={me} min={0.01} max={0.1} step={0.005} onChange={setMe} format={(v) => `±${fmt(v * 100, 1)} pts`} />}
        </>
      }
      readouts={[
        { label: "Latest interval", value: cur ? `(${fmt(cur.lo, kind === "prop" ? 3 : 2)}, ${fmt(cur.hi, kind === "prop" ? 3 : 2)})` : "—", emphasis: true },
        { label: "Margin of error", value: cur ? fmt((cur.hi - cur.lo) / 2, kind === "prop" ? 4 : 3) : "—" },
        { label: "Captured the truth", value: cis.length ? `${hits} of ${cis.length} (${fmt((hits / cis.length) * 100, 1)}%)` : "—", emphasis: true },
        { label: "Critical value", value: kind === "prop" || useZ ? `z* = ${fmt(zStar(conf), 3)}` : `t* = ${fmt(tStar(conf, nn - 1), 3)} (df ${nn - 1})` },
        ...(showClaim ? [{ label: "Claim in latest interval?", value: cur ? (claimIn ? "Yes: plausible" : "No: not plausible") : "—" }] : []),
        ...(init.plan && kind === "prop" ? [{ label: `n for ±${fmt(me * 100, 1)} pts (p* = 0.5)`, value: sampleSizeForMe(me, conf).toLocaleString() }] : []),
      ]}
      assumptions={[
        kind === "prop" ? "Proportion: p̂ ± z*·√(p̂(1 − p̂)/n), from random samples of n from a large population." : "Mean: x̄ ± t*·s/√n with df = n − 1, from random samples of a normal population with the σ you choose.",
        "A C% confidence level means that in the long run about C% of intervals made this way capture the parameter. Any single interval either does or doesn't.",
        "Using z* with s for a mean ignores the extra variability of s, so small-sample intervals are too narrow and capture less often than claimed.",
        "Values inside an interval are plausible for the parameter; values outside are not. Planning: n ≥ (z*/ME)² · p*(1 − p*), rounded up.",
        "For proportions the large-counts condition (np̂ and n(1 − p̂) at least 10) matters: with small counts capture rates fall below the stated level.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// t distributions
// ---------------------------------------------------------------------------

export function TDistribution({ params }: SimProps) {
  const init = { df: Math.round(num(params, "df", 5, 1, 100)), conf: num(params, "conf", 0.95, 0.8, 0.995) };
  const [df, setDf] = useState(init.df);
  const [conf, setConf] = useState(init.conf);
  const [sims, setSims] = useState<number[]>([]);
  const rng = useMemo(() => makeRng(), []);
  const ts = tStar(conf, df);
  const zs = zStar(conf);
  const simulate = (k: number) => setSims((s) => [...s, ...Array.from({ length: k }, () => {
    const xs = Array.from({ length: df + 1 }, () => randNormal(rng));
    return mean(xs) / (sampleSd(xs) / Math.sqrt(df + 1));
  })].slice(-5000));
  const outside = sims.length ? sims.filter((t) => Math.abs(t) > zs).length / sims.length : NaN;
  const W = 480;
  const H = 300;
  const X = 5;
  const sx = scale(-X, X, 20, W - 14);
  const sy = scale(0, 0.45, 250, 20);
  const bins = 50;
  const c = binCounts(sims.filter((t) => Math.abs(t) <= X), -X, X, bins);
  const bw = (2 * X) / bins;
  const dens = c.map((k) => (sims.length ? k / (sims.length * bw) : 0));
  return (
    <SimShell
      subject="mathematics"
      title="t distributions"
      onReset={() => { setDf(init.df); setConf(init.conf); setSims([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`t distribution with ${df} degrees of freedom compared with the standard normal. t* = ${fmt(ts, 3)}, z* = ${fmt(zs, 3)} for ${fmt(conf * 100, 1)}% confidence.`}>
          {dens.map((d, i) => d > 0 && <rect key={i} x={sx(-X + i * bw)} y={sy(Math.min(0.45, d))} width={sx(-X + bw) - sx(-X) - 0.5} height={sy(0) - sy(Math.min(0.45, d))} fill="var(--chem)" fillOpacity={0.3} />)}
          <path d={areaPath((t) => tPdf(t, df), ts, X, sx, sy)} fill="var(--math)" fillOpacity={0.3} />
          <path d={areaPath((t) => tPdf(t, df), -X, -ts, sx, sy)} fill="var(--math)" fillOpacity={0.3} />
          <path d={linePath((t) => normalPdf(t), -X, X, sx, sy)} fill="none" stroke="var(--muted)" strokeWidth={2} strokeDasharray="6 4" />
          <path d={linePath((t) => tPdf(t, df), -X, X, sx, sy)} fill="none" stroke="var(--math)" strokeWidth={3} />
          {[-1, 1].map((s) => (
            <g key={s}>
              {ts <= X && <line x1={sx(s * ts)} x2={sx(s * ts)} y1={sy(0)} y2={70} stroke="var(--math)" strokeWidth={2} />}
              <line x1={sx(s * zs)} x2={sx(s * zs)} y1={sy(0)} y2={100} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="3 3" />
            </g>
          ))}
          {ts <= X && <text x={sx(ts) + 4} y={72} fontSize="11" fontWeight="700" fill="var(--math)">t* = {fmt(ts, 3)}</text>}
          {ts > X && <text x={W - 16} y={72} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--math)">t* = {fmt(ts, 2)} (off scale) →</text>}
          <text x={sx(-zs) - 4} y={98} textAnchor="end" fontSize="11" fill="var(--muted)">z* = ±{fmt(zs, 3)}</text>
          <XAxis lo={-X} hi={X} y={250} sx={sx} count={10} label="standardized value" />
          <text x={20} y={14} fontSize="11" fill="var(--muted)">solid: t with df = {df} · dashed: standard normal{sims.length ? " · bars: simulated t-statistics" : ""}</text>
        </svg>
      }
      controls={
        <>
          <Slider label="Degrees of freedom (n − 1)" value={df} min={1} max={100} step={1} onChange={(v) => { setDf(v); setSims([]); }} />
          <Slider label="Confidence level" value={conf} min={0.8} max={0.995} step={0.005} onChange={setConf} format={(v) => `${fmt(v * 100, 1)}%`} />
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" variant="secondary" onClick={() => simulate(100)}>Simulate 100 samples</Button>
            <Button size="sm" onClick={() => simulate(2000)}>2000</Button>
          </div>
          <p className="text-xs text-muted">Each simulated sample has n = {df + 1} values from a normal population; we compute t = (x̄ − μ)/(s/√n). Because s varies, t is more spread out than z.</p>
        </>
      }
      readouts={[
        { label: `t* (df = ${df})`, value: fmt(ts, 3), emphasis: true },
        { label: "z*", value: fmt(zs, 3) },
        { label: "t* ÷ z* (extra width)", value: `${fmt(ts / zs, 3)}×` },
        { label: "P(|t| > z*)", value: fmt(2 * (1 - tCdf(zs, df)), 4), emphasis: true },
        { label: "Simulated: beyond ±z*", value: sims.length ? `${fmt(outside, 4)} of ${sims.length}` : "—" },
        { label: "95% t*: df 5 / 10 / 30", value: `${fmt(tStar(0.95, 5), 3)} / ${fmt(tStar(0.95, 10), 3)} / ${fmt(tStar(0.95, 30), 3)}` },
      ]}
      assumptions={[
        "t = (x̄ − μ)/(s/√n) follows a t distribution with n − 1 degrees of freedom when the population is normal.",
        "s/√n is the standard error of x̄: an estimate of its standard deviation σ/√n made from the data.",
        "t distributions are symmetric about 0 with heavier tails than the normal, so t* > z*; as df grows, t approaches z.",
        "The tail area P(|t| > z*) shows how often a z-based method would wrongly call a result extreme.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Significance tests
// ---------------------------------------------------------------------------

export type TestKind = "one-prop" | "one-mean" | "two-prop" | "two-mean";
export interface TestInput { p0: number; x1: number; n1: number; x2: number; n2: number; mu0: number; m1: number; s1: number; m2: number; s2: number; tail: Tail; conservative?: boolean; alpha: number }

/** Test statistic, reference distribution, P-value and matching confidence interval. */
export function runTest(kind: TestKind, a: TestInput) {
  const C = a.tail === "two" ? 1 - a.alpha : 1 - 2 * a.alpha;
  switch (kind) {
    case "one-prop": {
      const ph = a.x1 / a.n1;
      const se0 = Math.sqrt((a.p0 * (1 - a.p0)) / a.n1);
      const z = (ph - a.p0) / se0;
      const seCi = Math.sqrt((ph * (1 - ph)) / a.n1);
      const me = zStar(C) * seCi;
      return { est: ph, null: a.p0, se: se0, stat: z, df: Infinity, p: pValue(z, a.tail, normalCdf), ci: [ph - me, ph + me], C, counts: [a.n1 * a.p0, a.n1 * (1 - a.p0)] };
    }
    case "one-mean": {
      const se = a.s1 / Math.sqrt(a.n1);
      const t = (a.m1 - a.mu0) / se;
      const df = a.n1 - 1;
      const me = tStar(C, df) * se;
      return { est: a.m1, null: a.mu0, se, stat: t, df, p: pValue(t, a.tail, (x) => tCdf(x, df)), ci: [a.m1 - me, a.m1 + me], C, counts: [] as number[] };
    }
    case "two-prop": {
      const p1 = a.x1 / a.n1;
      const p2 = a.x2 / a.n2;
      const pc = (a.x1 + a.x2) / (a.n1 + a.n2);
      const se = Math.sqrt(pc * (1 - pc) * (1 / a.n1 + 1 / a.n2));
      const z = (p1 - p2) / se;
      const seCi = Math.sqrt((p1 * (1 - p1)) / a.n1 + (p2 * (1 - p2)) / a.n2);
      const me = zStar(C) * seCi;
      return { est: p1 - p2, null: 0, se, stat: z, df: Infinity, p: pValue(z, a.tail, normalCdf), ci: [p1 - p2 - me, p1 - p2 + me], C, counts: [a.n1 * pc, a.n1 * (1 - pc), a.n2 * pc, a.n2 * (1 - pc)], pc };
    }
    default: {
      const se = Math.sqrt((a.s1 * a.s1) / a.n1 + (a.s2 * a.s2) / a.n2);
      const t = (a.m1 - a.m2) / se;
      const df = a.conservative ? Math.min(a.n1, a.n2) - 1 : welchDf(a.s1, a.n1, a.s2, a.n2);
      const me = tStar(C, df) * se;
      return { est: a.m1 - a.m2, null: 0, se, stat: t, df, p: pValue(t, a.tail, (x) => tCdf(x, df)), ci: [a.m1 - a.m2 - me, a.m1 - a.m2 + me], C, counts: [] as number[] };
    }
  }
}

const TEST_LABEL: Record<TestKind, { est: string; param: string; h0: string }> = {
  "one-prop": { est: "p̂", param: "p", h0: "p = p₀" },
  "one-mean": { est: "x̄", param: "μ", h0: "μ = μ₀" },
  "two-prop": { est: "p̂₁ − p̂₂", param: "p₁ − p₂", h0: "p₁ = p₂" },
  "two-mean": { est: "x̄₁ − x̄₂", param: "μ₁ − μ₂", h0: "μ₁ = μ₂" },
};

export function SignificanceTest({ params }: SimProps) {
  const kind = strParam<TestKind>(params, "test", "one-prop", ["one-prop", "one-mean", "two-prop", "two-mean"]);
  const init: TestInput = {
    p0: num(params, "p0", 0.5, 0.01, 0.99),
    n1: Math.round(num(params, "n1", 100, 2, 2000)),
    x1: Math.round(num(params, "x1", 61, 0, 2000)),
    n2: Math.round(num(params, "n2", 100, 2, 2000)),
    x2: Math.round(num(params, "x2", 50, 0, 2000)),
    mu0: num(params, "mu0", 500, -10000, 10000),
    m1: num(params, "mean1", 497.8, -10000, 10000),
    s1: num(params, "sd1", 5, 0.01, 5000),
    m2: num(params, "mean2", 13, -10000, 10000),
    s2: num(params, "sd2", 4, 0.01, 5000),
    tail: strParam<Tail>(params, "tail", "greater", ["less", "greater", "two"]),
    conservative: boolParam(params, "conservative", false),
    alpha: num(params, "alpha", 0.05, 0.01, 0.1),
  };
  const [v, setV] = useState<TestInput>(init);
  const [sims, setSims] = useState<number[]>([]);
  const rng = useMemo(() => makeRng(), []);
  const set = <K extends keyof TestInput>(k: K) => (x: TestInput[K]) => { setV((o) => ({ ...o, [k]: x, ...(k === "n1" ? { x1: Math.min(o.x1, x as number) } : k === "n2" ? { x2: Math.min(o.x2, x as number) } : {}) })); setSims([]); };
  const r = runTest(kind, v);
  const L = TEST_LABEL[kind];
  const isT = kind === "one-mean" || kind === "two-mean";
  const dens = (x: number) => (isT ? tPdf(x, r.df) : normalPdf(x));
  const X = Math.max(4, Math.min(12, Math.abs(r.stat) + 0.8));
  const W = 480;
  const H = 300;
  const sx = scale(-X, X, 20, W - 14);
  const sy = scale(0, 0.45, 220, 34);
  const stat = Math.max(-X, Math.min(X, r.stat));
  const crit = isT ? tStar(v.tail === "two" ? 1 - v.alpha : 1 - 2 * v.alpha, r.df) : invNorm(v.tail === "two" ? 1 - v.alpha / 2 : 1 - v.alpha);
  const tailPaths = v.tail === "greater" ? [[stat, X]] : v.tail === "less" ? [[-X, stat]] : [[Math.abs(stat), X], [-X, -Math.abs(stat)]];
  const critLines = v.tail === "greater" ? [crit] : v.tail === "less" ? [-crit] : [-crit, crit];
  const toStat = (z: number) => r.null + z * r.se;
  const fmtE = (x: number) => fmt(x, kind === "one-prop" || kind === "two-prop" ? 3 : 2);
  // Simulation (one-proportion only): p̂ values from samples with H0 true, converted to z.
  const simulate = (k: number) => setSims((s) => [...s, ...Array.from({ length: k }, () => (randBinom(rng, v.n1, v.p0) / v.n1 - v.p0) / r.se)].slice(-2000));
  const extreme = (z: number) => (v.tail === "greater" ? z >= r.stat - 1e-12 : v.tail === "less" ? z <= r.stat + 1e-12 : Math.abs(z) >= Math.abs(r.stat) - 1e-12);
  const simP = sims.length ? sims.filter(extreme).length / sims.length : NaN;
  const stacks = new Map<number, number>();
  const sign = v.tail === "greater" ? ">" : v.tail === "less" ? "<" : "≠";
  const reject = r.p < v.alpha;
  const smallCount = r.counts.length > 0 && r.counts.some((c) => c < 10);

  const meanRange = (m: number, s: number) => [Number((m - 6 * s).toFixed(2)), Number((m + 6 * s).toFixed(2))] as const;
  const [m1Lo, m1Hi] = meanRange(init.m1, init.s1);
  const [m2Lo, m2Hi] = meanRange(init.m2, init.s2);
  const mStep = Math.max(0.01, Number((init.s1 / 50).toPrecision(1)));
  return (
    <SimShell
      subject="mathematics"
      title={`Significance test: ${kind === "one-prop" ? "one proportion" : kind === "two-prop" ? "two proportions" : kind === "one-mean" ? "one mean" : "two means"}`}
      onReset={() => { setV(init); setSims([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Null distribution of the ${isT ? "t" : "z"} statistic${isT ? ` with ${fmt(r.df, 1)} degrees of freedom` : ""}. Observed ${isT ? "t" : "z"} = ${fmt(r.stat, 2)}; shaded P-value ${fmtP(r.p)}. ${reject ? "Reject" : "Fail to reject"} H0 at alpha ${v.alpha}.`}>
          <text x={20} y={14} fontSize="11" fill="var(--muted)">If H₀: {L.h0} is true, the {isT ? "t" : "z"} statistic follows this curve. Shaded: P-value.</text>
          {tailPaths.map(([a, b], i) => <path key={i} d={areaPath(dens, a, b, sx, sy)} fill="var(--danger)" fillOpacity={0.35} />)}
          {sims.map((z, i) => {
            if (Math.abs(z) > X) return null;
            const b = Math.round(z * 6);
            const s = stacks.get(b) ?? 0;
            stacks.set(b, s + 1);
            const cy = 216 - s * 4.2;
            return cy > 40 ? <circle key={i} cx={sx(b / 6)} cy={cy} r={2} fill={extreme(z) ? "var(--danger)" : "var(--muted)"} fillOpacity={0.8} /> : null;
          })}
          <path d={linePath(dens, -X, X, sx, sy)} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          {critLines.map((c, i) => Math.abs(c) <= X && <line key={i} x1={sx(c)} x2={sx(c)} y1={60} y2={220} stroke="var(--ink)" strokeDasharray="4 4" />)}
          {Math.abs(crit) <= X && <text x={sx(critLines[critLines.length - 1]) + 4} y={64} fontSize="10" fill="var(--ink)">critical {fmt(critLines[critLines.length - 1], 2)}</text>}
          <line x1={sx(stat)} x2={sx(stat)} y1={30} y2={220} stroke="var(--danger)" strokeWidth={2.5} />
          <text x={Math.max(60, Math.min(W - 60, sx(stat)))} y={30} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--danger)">{isT ? "t" : "z"} = {fmt(r.stat, 2)}</text>
          <XAxis lo={-X} hi={X} y={220} sx={sx} count={8} format={(x) => fmt(x, 0)} />
          <text x={14} y={237} fontSize="10" fill="var(--muted)">{isT ? "t" : "z"}</text>
          {[-3, -2, -1, 0, 1, 2, 3].map((z) => <text key={z} x={sx(z)} y={262} textAnchor="middle" fontSize="10" fill="var(--chem)">{fmtE(toStat(z))}</text>)}
          <text x={14} y={262} fontSize="10" fill="var(--chem)">{L.est}</text>
          <text x={W / 2} y={286} textAnchor="middle" fontSize="11" fill="var(--muted)">SE{kind === "one-prop" ? " (from p₀)" : kind === "two-prop" ? " (pooled)" : ""} = {fmt(r.se, 4)}; each SE from the null value is one unit of {isT ? "t" : "z"}</text>
        </svg>
      }
      controls={
        <>
          <Segmented label={`Alternative Hₐ: ${L.param} ${sign} ${kind === "one-prop" ? fmt(v.p0, 2) : kind === "one-mean" ? fmt(v.mu0, 2) : "0"}`} value={v.tail} onChange={set("tail")} options={[{ value: "less", label: "<" }, { value: "two", label: "≠" }, { value: "greater", label: ">" }]} />
          {kind === "one-prop" && (
            <>
              <Slider label="Null value p₀" value={v.p0} min={0.01} max={0.99} step={0.01} onChange={set("p0")} />
              <Slider label="Sample size n" value={v.n1} min={10} max={2000} step={1} onChange={set("n1")} />
              <Slider label="Successes x" value={v.x1} min={0} max={v.n1} step={1} onChange={set("x1")} />
            </>
          )}
          {kind === "one-mean" && (
            <>
              <Slider label="Null value μ₀" value={v.mu0} min={m1Lo} max={m1Hi} step={mStep} onChange={set("mu0")} />
              <Slider label="Sample mean x̄" value={v.m1} min={m1Lo} max={m1Hi} step={mStep} onChange={set("m1")} />
              <Slider label="Sample SD s" value={v.s1} min={Number((init.s1 / 5).toPrecision(2))} max={init.s1 * 3} step={Number((init.s1 / 50).toPrecision(1))} onChange={set("s1")} />
              <Slider label="Sample size n" value={v.n1} min={2} max={200} step={1} onChange={set("n1")} />
            </>
          )}
          {kind === "two-prop" && (
            <>
              <Slider label="Group 1 size n₁" value={v.n1} min={10} max={1000} step={1} onChange={set("n1")} />
              <Slider label="Group 1 successes x₁" value={v.x1} min={0} max={v.n1} step={1} onChange={set("x1")} />
              <Slider label="Group 2 size n₂" value={v.n2} min={10} max={1000} step={1} onChange={set("n2")} />
              <Slider label="Group 2 successes x₂" value={v.x2} min={0} max={v.n2} step={1} onChange={set("x2")} />
            </>
          )}
          {kind === "two-mean" && (
            <>
              <Slider label="x̄₁" value={v.m1} min={Math.min(m1Lo, m2Lo)} max={Math.max(m1Hi, m2Hi)} step={mStep} onChange={set("m1")} />
              <Slider label="s₁" value={v.s1} min={Number((init.s1 / 5).toPrecision(2))} max={init.s1 * 3} step={Number((init.s1 / 50).toPrecision(1))} onChange={set("s1")} />
              <Slider label="n₁" value={v.n1} min={2} max={200} step={1} onChange={set("n1")} />
              <Slider label="x̄₂" value={v.m2} min={Math.min(m1Lo, m2Lo)} max={Math.max(m1Hi, m2Hi)} step={mStep} onChange={set("m2")} />
              <Slider label="s₂" value={v.s2} min={Number((init.s2 / 5).toPrecision(2))} max={init.s2 * 3} step={Number((init.s2 / 50).toPrecision(1))} onChange={set("s2")} />
              <Slider label="n₂" value={v.n2} min={2} max={200} step={1} onChange={set("n2")} />
              <Check label="Conservative df: smaller n − 1" checked={!!v.conservative} onChange={set("conservative")} />
            </>
          )}
          <Slider label="Significance level α" value={v.alpha} min={0.01} max={0.1} step={0.01} onChange={set("alpha")} />
          {kind === "one-prop" && (
            <div className="grid grid-cols-2 gap-1">
              <Button size="sm" variant="secondary" onClick={() => simulate(20)}>Simulate 20 (H₀ true)</Button>
              <Button size="sm" onClick={() => simulate(500)}>Simulate 500</Button>
            </div>
          )}
          <p className="rounded-lg bg-sunken p-3 text-sm" aria-live="polite">
            <strong>{reject ? "Reject H₀." : "Fail to reject H₀."}</strong> P-value {fmtP(r.p)} {reject ? "<" : "≥"} α = {v.alpha}: {reject ? `convincing evidence that ${L.param} ${sign} ${fmt(r.null, 3)}.` : `not convincing evidence that ${L.param} ${sign} ${fmt(r.null, 3)} (this does not prove H₀).`}
          </p>
        </>
      }
      readouts={[
        { label: `Estimate ${L.est}`, value: fmtE(r.est) },
        { label: isT ? `t (df ${Number.isInteger(r.df) ? r.df : fmt(r.df, 1)})` : "z", value: fmt(r.stat, 3), emphasis: true },
        { label: "P-value", value: fmtP(r.p), emphasis: true },
        { label: `${fmt(r.C * 100, 0)}% interval for ${L.param}`, value: `(${fmtE(r.ci[0])}, ${fmtE(r.ci[1])})` },
        ...(r.counts.length ? [{ label: "Large counts (≥ 10)?", value: smallCount ? "No: a count is below 10" : "Yes" }] : []),
        ...(kind === "one-prop" ? [{ label: "Simulated P-value", value: sims.length ? `${fmt(simP, 3)} (${sims.length})` : "—" }] : []),
      ]}
      assumptions={[
        "The P-value is the probability, computed assuming H₀ is true, of a statistic at least as extreme as the one observed, in the direction of Hₐ.",
        kind === "one-prop" ? "z = (p̂ − p₀)/√(p₀(1 − p₀)/n): the standard deviation uses p₀ because the test assumes H₀." : kind === "two-prop" ? "z = (p̂₁ − p̂₂)/√(p̂c(1 − p̂c)(1/n₁ + 1/n₂)) with the pooled proportion p̂c = (x₁ + x₂)/(n₁ + n₂)." : kind === "one-mean" ? "t = (x̄ − μ₀)/(s/√n) with df = n − 1; paired data use the same test on the differences." : "t = (x̄₁ − x̄₂)/√(s₁²/n₁ + s₂²/n₂); df from technology (Welch–Satterthwaite) or the conservative smaller n − 1.",
        "The confidence interval shown matches the test: level 1 − α for a two-sided test, 1 − 2α for a one-sided test. Intervals for proportions use the unpooled standard error.",
        "Conditions (random samples or random assignment, independence, large counts or near-normal data) are assumed; the large-counts check is shown for proportions.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Errors and power
// ---------------------------------------------------------------------------

/** Power of a one-sample z test for a mean (σ known). */
export function zTestPower(mu0: number, muA: number, sigma: number, n: number, alpha: number, tail: "greater" | "two") {
  const se = sigma / Math.sqrt(n);
  if (tail === "greater") {
    const c = mu0 + invNorm(1 - alpha) * se;
    return { power: 1 - normalCdf(c, muA, se), crit: [c], se };
  }
  const z = invNorm(1 - alpha / 2);
  const cL = mu0 - z * se;
  const cU = mu0 + z * se;
  return { power: 1 - normalCdf(cU, muA, se) + normalCdf(cL, muA, se), crit: [cL, cU], se };
}

export function PowerExplorer({ params }: SimProps) {
  const init = {
    mu0: num(params, "mu0", 500, -1000, 1000),
    muA: num(params, "muA", 503, -1000, 1000),
    sigma: num(params, "sigma", 10, 0.1, 500),
    n: Math.round(num(params, "n", 25, 2, 500)),
    alpha: num(params, "alpha", 0.05, 0.005, 0.2),
    tail: strParam<"greater" | "two">(params, "tail", "greater", ["greater", "two"]),
  };
  const [muA, setMuA] = useState(init.muA);
  const [sigma, setSigma] = useState(init.sigma);
  const [n, setN] = useState(init.n);
  const [alpha, setAlpha] = useState(init.alpha);
  const [tail, setTail] = useState(init.tail);
  const [truth, setTruth] = useState<"h0" | "ha">("ha");
  const [runs, setRuns] = useState({ n: 0, rej: 0 });
  const rng = useMemo(() => makeRng(), []);
  const mu0 = init.mu0;
  const { power, crit, se } = zTestPower(mu0, muA, sigma, n, alpha, tail);
  const beta = 1 - power;
  const simulate = (k: number) => {
    const m = truth === "h0" ? mu0 : muA;
    let rej = 0;
    for (let i = 0; i < k; i++) {
      const xbar = m + se * randNormal(rng);
      const z = (xbar - mu0) / se;
      if (tail === "greater" ? z > invNorm(1 - alpha) : Math.abs(z) > invNorm(1 - alpha / 2)) rej++;
    }
    setRuns((r) => ({ n: r.n + k, rej: r.rej + rej }));
  };
  const change = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setRuns({ n: 0, rej: 0 }); };
  const W = 480;
  const H = 300;
  const lo = Math.min(mu0, muA) - 4 * se;
  const hi = Math.max(mu0, muA) + 4 * se;
  const sx = scale(lo, hi, 20, W - 14);
  const peak = normalPdf(0, 0, se);
  const sy0 = scale(0, peak * 1.12, 130, 30);
  const sy1 = scale(0, peak * 1.12, 250, 150);
  const f0 = (x: number) => normalPdf(x, mu0, se);
  const f1 = (x: number) => normalPdf(x, muA, se);
  const rejectRegions: [number, number][] = tail === "greater" ? [[crit[0], hi]] : [[lo, crit[0]], [crit[1], hi]];
  const keepRegion: [number, number] = tail === "greater" ? [lo, crit[0]] : [crit[0], crit[1]];
  const clampR = ([a, b]: [number, number]): [number, number] => [Math.max(lo, a), Math.min(hi, b)];
  return (
    <SimShell
      subject="mathematics"
      title="Type I and Type II errors, and power"
      onReset={() => { setMuA(init.muA); setSigma(init.sigma); setN(init.n); setAlpha(init.alpha); setTail(init.tail); setRuns({ n: 0, rej: 0 }); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Sampling distribution of x̄ if H0 is true (mean ${mu0}) and if the alternative is true (mean ${fmt(muA, 2)}). Alpha ${alpha}, Type II error probability ${fmt(beta, 3)}, power ${fmt(power, 3)}.`}>
          <text x={20} y={20} fontSize="12" fontWeight="700" fill="var(--math)">If H₀ is true (μ = {fmt(mu0, 2)})</text>
          {rejectRegions.map((r, i) => <path key={i} d={areaPath(f0, ...clampR(r), sx, sy0)} fill="var(--danger)" fillOpacity={0.45} />)}
          <path d={linePath(f0, lo, hi, sx, sy0)} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          <line x1={20} x2={W - 14} y1={130} y2={130} stroke="var(--muted)" />
          <text x={W - 14} y={46} textAnchor="end" fontSize="11" fill="var(--danger)">red: Type I error, area α = {fmt(alpha, 3)}</text>
          <text x={20} y={142 + 0} fontSize="12" fontWeight="700" fill="var(--chem)" dy={8}>If this alternative is true (μ = {fmt(muA, 2)})</text>
          <path d={areaPath(f1, ...clampR(keepRegion), sx, sy1)} fill="var(--warning)" fillOpacity={0.45} />
          {rejectRegions.map((r, i) => <path key={i} d={areaPath(f1, ...clampR(r), sx, sy1)} fill="var(--success)" fillOpacity={0.4} />)}
          <path d={linePath(f1, lo, hi, sx, sy1)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <text x={W - 14} y={168} textAnchor="end" fontSize="11" fill="var(--ink)">amber: Type II error β = {fmt(beta, 3)} · green: power = {fmt(power, 3)}</text>
          {crit.map((c, i) => c >= lo && c <= hi && <line key={i} x1={sx(c)} x2={sx(c)} y1={26} y2={250} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />)}
          {crit[crit.length - 1] <= hi && <text x={sx(crit[crit.length - 1]) + 4} y={140} fontSize="10" fill="var(--ink)">reject H₀ beyond {fmt(crit[crit.length - 1], 2)}</text>}
          <XAxis lo={lo} hi={hi} y={250} sx={sx} count={8} format={(v) => fmt(v, 1)} label="sample mean x̄" />
        </svg>
      }
      controls={
        <>
          <Segmented label="Alternative" value={tail} onChange={change(setTail)} options={[{ value: "greater", label: `μ > ${fmt(mu0, 1)}` }, { value: "two", label: `μ ≠ ${fmt(mu0, 1)}` }]} />
          <Slider label="True mean (alternative)" value={muA} min={mu0 - 3 * init.sigma} max={mu0 + 3 * init.sigma} step={init.sigma / 50} onChange={change(setMuA)} />
          <Slider label="Significance level α" value={alpha} min={0.005} max={0.2} step={0.005} onChange={change(setAlpha)} />
          <Slider label="Sample size n" value={n} min={2} max={500} step={1} onChange={change(setN)} />
          <Slider label="Population SD σ" value={sigma} min={init.sigma / 5} max={init.sigma * 3} step={init.sigma / 50} onChange={change(setSigma)} />
          <Segmented label="Simulate studies where…" value={truth} onChange={change(setTruth)} options={[{ value: "h0", label: "H₀ is true" }, { value: "ha", label: "Alternative is true" }]} />
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" variant="secondary" onClick={() => simulate(10)}>Run 10 studies</Button>
            <Button size="sm" onClick={() => simulate(500)}>Run 500</Button>
          </div>
        </>
      }
      readouts={[
        { label: "P(Type I error) = α", value: fmt(alpha, 3) },
        { label: "P(Type II error) = β", value: fmt(beta, 4) },
        { label: "Power = 1 − β", value: fmt(power, 4), emphasis: true },
        { label: "SD of x̄ = σ/√n", value: fmt(se, 3) },
        { label: "Studies run", value: runs.n },
        { label: truth === "h0" ? "Rejected (Type I errors)" : "Rejected (correct: power)", value: runs.n ? `${runs.rej} (${fmt((runs.rej / runs.n) * 100, 1)}%)` : "—", emphasis: true },
      ]}
      assumptions={[
        `One-sample z test of H₀: μ = ${fmt(mu0, 2)} with σ known; x̄ is normal with SD σ/√n.`,
        "Type I error: rejecting a true H₀; its probability is α. Type II error: failing to reject H₀ when this alternative is true; power = 1 − β is the chance of correctly rejecting.",
        "Power rises with a larger n, a larger α, a true mean farther from μ₀ and a smaller σ. Raising α trades more Type I errors for fewer Type II errors.",
        "If the true mean is on the opposite side of μ₀ from a one-sided alternative, power is below α.",
      ]}
    />
  );
}
