// Group m4 calculus simulation: convergence tests for infinite series (nth
// term, comparison, ratio, absolute vs conditional, and the integral test).

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { makeScales, Note, Panel, str, W } from "./m4-common";

export type TestKind = "nth" | "compare" | "ratio" | "absolute" | "integral";
export interface SeriesDef {
  label: string; tex: string; a: (n: number) => number; n0: number; verdict: string;
  limit?: number | null; // nth term: lim aₙ (null: does not exist)
  bench?: { tex: string; b: (n: number) => number; L: number; how: string }; // comparison
  L?: number; // ratio-test limit
  sum?: number; // known sum, when there is a simple one
  integral?: (lo: number, hi: number) => number; tail?: (N: number) => number; fTex?: string; // integral test
}

const fact = (n: number) => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; };

export const SERIES_TESTS: Record<TestKind, { label: string; series: Record<string, SeriesDef> }> = {
  nth: {
    label: "nth term", series: {
      ratio23: { label: "2n/(3n + 1)", tex: "\\sum \\frac{2n}{3n + 1}", a: (n) => (2 * n) / (3 * n + 1), n0: 1, limit: 2 / 3, verdict: "lim aₙ = 2/3 ≠ 0: diverges by the nth term test." },
      alt1: { label: "(−1)ⁿ", tex: "\\sum (-1)^n", a: (n) => (n % 2 ? -1 : 1), n0: 1, limit: null, verdict: "lim aₙ does not exist: diverges by the nth term test." },
      harmonic: { label: "1/n", tex: "\\sum \\frac{1}{n}", a: (n) => 1 / n, n0: 1, limit: 0, verdict: "lim aₙ = 0: the test says nothing. (This series diverges anyway.)" },
      p2: { label: "1/n²", tex: "\\sum \\frac{1}{n^2}", a: (n) => 1 / (n * n), n0: 1, limit: 0, sum: (Math.PI * Math.PI) / 6, verdict: "lim aₙ = 0: the test says nothing. (This series converges.)" },
    },
  },
  compare: {
    label: "Comparison", series: {
      plus5: { label: "1/(n² + 5)", tex: "\\sum \\frac{1}{n^2 + 5}", a: (n) => 1 / (n * n + 5), n0: 1, bench: { tex: "\\frac{1}{n^2}", b: (n) => 1 / (n * n), L: 1, how: "Direct: 1/(n² + 5) < 1/n², and Σ1/n² converges" }, verdict: "Smaller than a convergent series: converges." },
      rational: { label: "(3n + 1)/(n³ − 2)", tex: "\\sum_{n=2}^{\\infty} \\frac{3n + 1}{n^3 - 2}", a: (n) => (3 * n + 1) / (n ** 3 - 2), n0: 2, bench: { tex: "\\frac{1}{n^2}", b: (n) => 1 / (n * n), L: 3, how: "Limit: aₙ/bₙ → 3, finite and positive" }, verdict: "Behaves like Σ1/n²: converges." },
      odd: { label: "1/(2n + 1)", tex: "\\sum \\frac{1}{2n + 1}", a: (n) => 1 / (2 * n + 1), n0: 1, bench: { tex: "\\frac{1}{n}", b: (n) => 1 / n, L: 0.5, how: "Limit: aₙ/bₙ → 1/2, finite and positive" }, verdict: "Behaves like Σ1/n: diverges." },
      minus5: { label: "1/(n² − 5)", tex: "\\sum_{n=3}^{\\infty} \\frac{1}{n^2 - 5}", a: (n) => 1 / (n * n - 5), n0: 3, bench: { tex: "\\frac{1}{n^2}", b: (n) => 1 / (n * n), L: 1, how: "Direct fails (aₙ > bₙ). Limit: aₙ/bₙ → 1" }, verdict: "Limit comparison with Σ1/n²: converges." },
    },
  },
  ratio: {
    label: "Ratio", series: {
      twoFact: { label: "2ⁿ/n!", tex: "\\sum \\frac{2^n}{n!}", a: (n) => 2 ** n / fact(n), n0: 1, L: 0, sum: Math.exp(2) - 1, verdict: "L = 0 < 1: converges absolutely (to e² − 1)." },
      nThree: { label: "n/3ⁿ", tex: "\\sum \\frac{n}{3^n}", a: (n) => n / 3 ** n, n0: 1, L: 1 / 3, sum: 0.75, verdict: "L = 1/3 < 1: converges absolutely (to 3/4)." },
      p2: { label: "1/n²", tex: "\\sum \\frac{1}{n^2}", a: (n) => 1 / (n * n), n0: 1, L: 1, sum: (Math.PI * Math.PI) / 6, verdict: "L = 1: inconclusive. (It converges, by the p-series test.)" },
      harmonic: { label: "1/n", tex: "\\sum \\frac{1}{n}", a: (n) => 1 / n, n0: 1, L: 1, verdict: "L = 1: inconclusive. (It diverges.)" },
      twoN2: { label: "2ⁿ/n²", tex: "\\sum \\frac{2^n}{n^2}", a: (n) => 2 ** n / (n * n), n0: 1, L: 2, verdict: "L = 2 > 1: diverges." },
    },
  },
  absolute: {
    label: "Absolute?", series: {
      altP2: { label: "(−1)ⁿ/n²", tex: "\\sum \\frac{(-1)^n}{n^2}", a: (n) => (n % 2 ? -1 : 1) / (n * n), n0: 1, sum: -(Math.PI * Math.PI) / 12, verdict: "Σ|aₙ| = Σ1/n² converges: absolutely convergent." },
      altHarm: { label: "(−1)ⁿ⁺¹/n", tex: "\\sum \\frac{(-1)^{n+1}}{n}", a: (n) => (n % 2 ? 1 : -1) / n, n0: 1, sum: Math.LN2, verdict: "Σ|aₙ| = Σ1/n diverges, but the alternating series converges (to ln 2): conditionally convergent." },
      altRoot: { label: "(−1)ⁿ⁺¹/√n", tex: "\\sum \\frac{(-1)^{n+1}}{\\sqrt{n}}", a: (n) => (n % 2 ? 1 : -1) / Math.sqrt(n), n0: 1, verdict: "Σ1/√n diverges (p = ½), but the alternating series converges: conditionally convergent." },
      alt1: { label: "(−1)ⁿ", tex: "\\sum (-1)^n", a: (n) => (n % 2 ? -1 : 1), n0: 1, verdict: "Terms don't go to 0: divergent." },
    },
  },
  integral: {
    label: "Integral", series: {
      p2: { label: "1/n²", tex: "\\sum \\frac{1}{n^2}", fTex: "\\int_1^\\infty \\frac{dx}{x^2} = 1", a: (n) => 1 / (n * n), n0: 1, sum: (Math.PI * Math.PI) / 6, integral: (lo, hi) => 1 / lo - 1 / hi, tail: (N) => 1 / N, verdict: "The integral converges, so the series converges." },
      p15: { label: "1/n^1.5", tex: "\\sum \\frac{1}{n^{3/2}}", fTex: "\\int_1^\\infty x^{-3/2}\\,dx = 2", a: (n) => n ** -1.5, n0: 1, sum: 2.6123753486854883, integral: (lo, hi) => 2 / Math.sqrt(lo) - 2 / Math.sqrt(hi), tail: (N) => 2 / Math.sqrt(N), verdict: "The integral converges, so the series converges." },
      harmonic: { label: "1/n", tex: "\\sum \\frac{1}{n}", fTex: "\\int_1^\\infty \\frac{dx}{x} = \\infty", a: (n) => 1 / n, n0: 1, integral: (lo, hi) => Math.log(hi / lo), verdict: "The integral diverges (like ln b), so the series diverges." },
      nlogn: { label: "1/(n ln n)", tex: "\\sum_{n=2}^{\\infty} \\frac{1}{n\\ln n}", fTex: "\\int_2^\\infty \\frac{dx}{x\\ln x} = \\infty", a: (n) => 1 / (n * Math.log(n)), n0: 2, integral: (lo, hi) => Math.log(Math.log(hi)) - Math.log(Math.log(lo)), verdict: "The integral diverges (like ln ln b), so the series diverges, extremely slowly." },
    },
  },
};

export function partialSums(a: (n: number) => number, n0: number, count: number) {
  const out: number[] = [];
  let s = 0;
  for (let k = 0; k < count; k++) { s += a(n0 + k); out.push(s); }
  return out;
}
export const ratioAt = (a: (n: number) => number, n: number) => Math.abs(a(n + 1) / a(n));

export function SeriesTests({ params }: SimProps) {
  const initT = str(params, "test", "nth", Object.keys(SERIES_TESTS) as TestKind[]);
  const firstOf = (t: TestKind) => Object.keys(SERIES_TESTS[t].series)[0];
  const initS = typeof params?.series === "string" && SERIES_TESTS[initT].series[params.series] ? params.series : firstOf(initT);
  const [test, setTest] = useState<TestKind>(initT);
  const [sid, setSid] = useState(initS);
  const [N, setN] = useState(num(params, "n", 20, 2, 80));
  const S = SERIES_TESTS[test].series[sid] ?? SERIES_TESTS[test].series[firstOf(test)];
  const ns = Array.from({ length: N }, (_, k) => S.n0 + k);
  const terms = ns.map(S.a);
  const sums = partialSums(S.a, S.n0, N);
  const absSums = partialSums((n) => Math.abs(S.a(n)), S.n0, N);
  const benchSums = S.bench ? partialSums(S.bench.b, S.n0, N) : [];
  const nLast = ns[N - 1];
  const H1 = 170, H2 = 190;
  const xr: [number, number] = [S.n0 - 1, nLast + 1.5];
  // Panel 1 content.
  let p1: ReactNode, p1Title: ReactNode, p1Range: [number, number], p1Label: string;
  const bw = Math.max(1.5, Math.min(16, (W / (N + 2)) * 0.6));
  if (test === "ratio") {
    const rs = ns.map((n) => ratioAt(S.a, n));
    const hi = Math.max(1.3, S.L! * 1.3, ...rs.slice(Math.min(3, N - 1)));
    p1Range = [0, Math.min(hi, Math.max(1.3, S.L! + 1))];
    const s1 = makeScales(xr, p1Range, H1);
    p1 = (
      <>
        <line x1={0} x2={W} y1={s1.sy(1)} y2={s1.sy(1)} stroke="var(--chem)" strokeWidth={2} strokeDasharray="7 5" />
        <line x1={0} x2={W} y1={s1.sy(S.L!)} y2={s1.sy(S.L!)} stroke="var(--success)" strokeWidth={2} strokeDasharray="3 4" />
        {rs.map((r, i) => <circle key={i} cx={s1.sx(ns[i])} cy={s1.sy(Math.min(r, p1Range[1]))} r={N > 40 ? 2.5 : 4} fill="var(--physics)" />)}
      </>
    );
    p1Title = <span className="text-xs">Ratios |aₙ₊₁/aₙ| (dots), L (green), 1 (orange)</span>;
    p1Label = `Ratios of consecutive terms approach L = ${fmt(S.L!, 3)}.`;
  } else {
    const all = [...terms, ...(S.bench ? ns.map(S.bench.b) : [])];
    const tMax = Math.max(...all, 0.05), tMin = Math.min(...all, 0);
    p1Range = [tMin * 1.15 - tMax * 0.05, tMax * 1.15];
    const s1 = makeScales(xr, p1Range, H1);
    const fCurve = test === "integral" ? Array.from({ length: 200 }, (_, i) => { const x = S.n0 + (i / 199) * (nLast + 1 - S.n0); return `${i ? "L" : "M"}${s1.sx(x).toFixed(1)},${s1.sy(S.a(x)).toFixed(1)}`; }).join("") : "";
    p1 = (
      <>
        {test === "nth" && S.limit != null && <line x1={0} x2={W} y1={s1.sy(S.limit)} y2={s1.sy(S.limit)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />}
        {test === "integral"
          ? terms.map((t, i) => <rect key={i} x={s1.sx(ns[i])} width={s1.sx(1) - s1.sx(0)} y={s1.sy(t)} height={s1.sy(0) - s1.sy(t)} fill="var(--math)" opacity={0.25} stroke="var(--math)" strokeWidth={0.8} />)
          : terms.map((t, i) => <rect key={i} x={s1.sx(ns[i]) - (S.bench ? bw : bw / 2)} width={bw} y={Math.min(s1.sy(t), s1.sy(0))} height={Math.abs(s1.sy(t) - s1.sy(0))} fill={t >= 0 ? "var(--math)" : "var(--chem)"} opacity={0.8} />)}
        {S.bench && ns.map((n, i) => <rect key={`b${i}`} x={s1.sx(n)} width={bw} y={s1.sy(S.bench!.b(n))} height={s1.sy(0) - s1.sy(S.bench!.b(n))} fill="var(--physics)" opacity={0.6} />)}
        {fCurve && <path d={fCurve} stroke="var(--chem)" strokeWidth={2.5} fill="none" />}
      </>
    );
    p1Title = <span className="text-xs">{test === "integral" ? <>Terms as unit-width boxes; curve <Tex latex="y = f(x)" /></> : S.bench ? <>Terms <Tex latex="a_n" /> (purple) and <Tex latex={`b_n = ${S.bench.tex}`} /> (blue)</> : <>Terms <Tex latex="a_n" /></>}</span>;
    p1Label = `Bar chart of the first ${N} terms.`;
  }
  const lines: { data: number[]; color: string; dash?: string }[] = [{ data: sums, color: "var(--math)" }];
  if (test === "absolute") lines.push({ data: absSums, color: "var(--chem)", dash: "6 4" });
  if (S.bench) lines.push({ data: benchSums, color: "var(--physics)", dash: "6 4" });
  const allSums = lines.flatMap((l) => l.data).concat(S.sum ?? sums[0]);
  const capped = allSums.map((v) => Math.min(v, 1e6));
  const yr2: [number, number] = [Math.min(0, ...capped) * 1.1, Math.max(...capped, 0.1) * 1.12];
  const s2 = makeScales(xr, yr2, H2);
  const integralTo = S.integral ? S.integral(S.n0, nLast + 1) : NaN;
  const tailLo = S.tail ? S.tail(nLast + 1) : NaN, tailHi = S.tail ? S.tail(nLast) : NaN;
  const readouts: { label: string; value: string; emphasis?: boolean }[] = [{ label: `Partial sum S (${N} terms)`, value: Math.abs(sums[N - 1]) >= 1e5 ? sums[N - 1].toExponential(3) : fmt(sums[N - 1], 5), emphasis: true }];
  if (test === "nth") readouts.push({ label: "Last term aₙ", value: fmt(terms[N - 1], 5) }, { label: "lim aₙ", value: S.limit === null ? "does not exist" : fmt(S.limit!, 4) });
  if (test === "compare" && S.bench) readouts.push({ label: "aₙ / bₙ (last)", value: fmt(terms[N - 1] / S.bench.b(nLast), 4) }, { label: "Limit of aₙ/bₙ", value: fmt(S.bench.L, 4) }, { label: "Benchmark sum", value: fmt(benchSums[N - 1], 5) });
  if (test === "ratio") readouts.push({ label: "|aₙ₊₁/aₙ| (last)", value: fmt(ratioAt(S.a, nLast), 4) }, { label: "L", value: fmt(S.L!, 4) });
  if (test === "absolute") readouts.push({ label: "Σ|aₙ| so far", value: fmt(absSums[N - 1], 5) });
  if (test === "integral") {
    readouts.push({ label: `∫ from ${S.n0} to ${nLast + 1}`, value: fmt(integralTo, 5) });
    if (S.tail) readouts.push({ label: "Remainder bounds", value: `${fmt(tailLo, 4)} to ${fmt(tailHi, 4)}` });
  }
  if (S.sum !== undefined) readouts.push({ label: "Sum of the series", value: fmt(S.sum, 5) });
  return (
    <SimShell
      subject="mathematics"
      title="Convergence tests for series"
      onReset={() => { setTest(initT); setSid(initS); setN(num(params, "n", 20, 2, 80)); }}
      visual={
        <div className="divide-y divide-line">
          <Panel xr={xr} yr={p1Range} h={H1} yTicks={false} title={p1Title} label={p1Label}>{p1}</Panel>
          <Panel xr={xr} yr={yr2} h={H2} title={<span className="text-xs">Partial sums: <span className="font-semibold text-math">Σaₙ</span>{test === "absolute" && <>, <span className="font-semibold text-chem">Σ|aₙ|</span></>}{S.bench && <>, <span className="font-semibold text-physics">Σbₙ</span></>}</span>}
            label={`Partial sums after ${N} terms: ${fmt(sums[N - 1], 4)}. ${S.verdict}`}>
            {S.sum !== undefined && <line x1={0} x2={W} y1={s2.sy(S.sum)} y2={s2.sy(S.sum)} stroke="var(--success)" strokeWidth={2} strokeDasharray="7 5" />}
            {lines.map((l, j) => (
              <g key={j}>
                <path d={l.data.map((v, i) => `${i ? "L" : "M"}${s2.sx(ns[i]).toFixed(1)},${s2.sy(Math.min(v, yr2[1] * 2)).toFixed(1)}`).join("")} stroke={l.color} strokeWidth={2} strokeDasharray={l.dash} fill="none" />
                {N <= 40 && l.data.map((v, i) => <circle key={i} cx={s2.sx(ns[i])} cy={s2.sy(Math.min(v, yr2[1] * 2))} r={3} fill={l.color} />)}
              </g>
            ))}
          </Panel>
        </div>
      }
      controls={
        <>
          <Segmented label="Test" value={test} options={(Object.keys(SERIES_TESTS) as TestKind[]).map((v) => ({ value: v, label: SERIES_TESTS[v].label }))} onChange={(v) => { setTest(v); setSid(firstOf(v)); }} />
          <Segmented label="Series" value={sid} options={Object.keys(SERIES_TESTS[test].series).map((k) => ({ value: k, label: SERIES_TESTS[test].series[k].label }))} onChange={setSid} />
          <Slider label="Number of terms" value={N} min={2} max={80} step={1} onChange={setN} />
          <Note><Tex fit latex={S.fTex ? `${S.tex},\\quad ${S.fTex}` : S.tex} /></Note>
          {S.bench && <p className="text-sm">{S.bench.how}.</p>}
          <p className="text-sm font-semibold">{S.verdict}</p>
        </>
      }
      readouts={readouts}
      assumptions={[
        "Partial sums are computed by adding the terms exactly; the green dashed line is the known sum where there is a simple one.",
        "A finite number of terms can suggest but never prove convergence: the tests are what decide.",
        test === "integral" ? "Each box has width 1 and height aₙ = f(n). For a positive decreasing f, ∫ from N+1 to ∞ ≤ remainder ≤ ∫ from N to ∞." : "nth term: lim aₙ ≠ 0 means divergence. Ratio: L < 1 converges absolutely, L > 1 diverges, L = 1 decides nothing.",
      ]}
    />
  );
}
