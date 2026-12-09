// Group m3: categorical data in tables. Two-way tables (conditional
// distributions, expected counts, chi-square tests of independence and
// homogeneity) and the chi-square goodness-of-fit test.

import { useMemo, useState } from "react";
import { Button, cx } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { areaPath, chiSqCdf, chiSqPdf, chiSquareGof, chiSquareTable, fmtP, linePath, makeRng, strParam, XAxis, type Rng } from "./m3-core";

const SEG_COLORS = ["var(--math)", "var(--chem)", "var(--physics)"];

/** Chi-square density with the right tail beyond `stat` shaded, plus optional simulated statistics. */
function ChiCurve({ df, stat, alpha, sims, y0, height, W }: { df: number; stat: number; alpha: number; sims: number[]; y0: number; height: number; W: number }) {
  const xMax = Math.min(80, Math.max(df + 4.5 * Math.sqrt(2 * df), Number.isFinite(stat) ? stat * 1.12 : 0, 8));
  const sx = scale(0, xMax, 30, W - 14);
  const f = (x: number) => chiSqPdf(x, df);
  const peak = df <= 2 ? f(Math.min(0.35, xMax / 20)) : f(df - 2);
  const yTop = peak * 1.15;
  const sy = scale(0, yTop, y0 + height, y0 + 14);
  const crit = useMemo(() => {
    let lo = 0;
    let hi = 200;
    for (let i = 0; i < 80; i++) {
      const m = (lo + hi) / 2;
      if (1 - chiSqCdf(m, df) > alpha) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }, [df, alpha]);
  const shown = Math.min(stat, xMax);
  // Dot plot of simulated statistics (stacked in bins) on the same axis.
  const binW = xMax / 40;
  const stacks = new Map<number, number>();
  return (
    <g>
      <path d={areaPath(f, Math.max(0.0001, shown), xMax, sx, (v) => sy(Math.min(v, yTop)))} fill="var(--danger)" fillOpacity={0.3} />
      <path d={linePath(f, 0.0001, xMax, sx, sy, yTop, 200)} fill="none" stroke="var(--math)" strokeWidth={2.5} />
      {sims.map((v, i) => {
        const b = Math.min(39, Math.floor(v / binW));
        const s = stacks.get(b) ?? 0;
        stacks.set(b, s + 1);
        const cy = y0 + height - 4 - s * 5;
        if (cy < y0 + 14) return null;
        return <circle key={i} cx={sx((b + 0.5) * binW)} cy={cy} r={2.3} fill={v >= stat ? "var(--danger)" : "var(--muted)"} fillOpacity={0.75} />;
      })}
      {crit < xMax && <line x1={sx(crit)} x2={sx(crit)} y1={y0 + 14} y2={y0 + height} stroke="var(--ink)" strokeDasharray="4 4" />}
      {crit < xMax && <text x={sx(crit) + 4} y={y0 + 24} fontSize="10" fill="var(--ink)">critical value {fmt(crit, 2)} (α = {alpha})</text>}
      {Number.isFinite(stat) && <line x1={sx(shown)} x2={sx(shown)} y1={y0 + 6} y2={y0 + height} stroke="var(--danger)" strokeWidth={2.5} />}
      {Number.isFinite(stat) && <text x={Math.min(sx(shown) + 4, W - 90)} y={y0 + 10} fontSize="11" fontWeight="700" fill="var(--danger)">χ² = {fmt(stat, 2)}{stat > xMax ? " (off scale)" : ""}</text>}
      <XAxis lo={0} hi={xMax} y={y0 + height} sx={sx} count={8} label={`Chi-square distribution, df = ${df}`} />
    </g>
  );
}

/** Random table under H0: keep each row total, use the overall column proportions. */
export function simulateTableUnderH0(obs: number[][], rng: Rng) {
  const t = chiSquareTable(obs);
  const p = t.cols.map((c) => c / t.total);
  return obs.map((_, i) => {
    const row = new Array(p.length).fill(0);
    for (let k = 0; k < t.rows[i]; k++) {
      let u = rng();
      let j = 0;
      while (j < p.length - 1 && u >= p[j]) { u -= p[j]; j++; }
      row[j]++;
    }
    return row;
  });
}

interface TablePreset { rows: string[]; cols: string[]; counts: number[][]; rowVar: string; colVar: string }
const TABLES: Record<string, TablePreset> = {
  homework: { rowVar: "Grade", colVar: "Prefers", rows: ["Juniors", "Seniors"], cols: ["Online", "Paper"], counts: [[72, 48], [32, 48]] },
  sports: { rowVar: "Plays a sport", colVar: "Grade", rows: ["Sport", "No sport"], cols: ["B or above", "Below B"], counts: [[50, 30], [50, 70]] },
  treatment: { rowVar: "Group", colVar: "Outcome", rows: ["Treatment", "Placebo"], cols: ["Improved", "Did not"], counts: [[60, 40], [40, 60]] },
  survey: { rowVar: "Age group", colVar: "Favorite news source", rows: ["18–29", "30–49", "50+"], cols: ["Social media", "TV", "Print/web"], counts: [[40, 15, 25], [30, 30, 40], [10, 45, 25]] },
  gender: { rowVar: "Group", colVar: "Answer", rows: ["Men", "Women"], cols: ["Yes", "No"], counts: [[55, 45], [65, 35]] },
};
type TableMode = "association" | "expected" | "test";

export function TwoWayTable({ params }: SimProps) {
  const presetKey = strParam(params, "dataset", "homework", Object.keys(TABLES));
  const initMode = strParam<TableMode>(params, "mode", "association", ["association", "expected", "test"]);
  const preset = TABLES[presetKey];
  const [obs, setObs] = useState<number[][]>(() => preset.counts.map((r) => [...r]));
  const [mode, setMode] = useState<TableMode>(initMode);
  const [cell, setCell] = useState<[number, number]>([0, 0]);
  const [sims, setSims] = useState<number[]>([]);
  const [alpha, setAlpha] = useState(num(params, "alpha", 0.05, 0.01, 0.1));
  const rng = useMemo(() => makeRng(), []);
  const t = chiSquareTable(obs);
  const minExp = Math.min(...t.expected.flat());
  const setCount = (i: number, j: number, v: number) => { setObs((o) => o.map((r, a) => r.map((x, b) => (a === i && b === j ? Math.max(0, Math.min(500, Math.round(v) || 0)) : x)))); setSims([]); };
  const simulate = (k: number) => setSims((s) => [...s, ...Array.from({ length: k }, () => chiSquareTable(simulateTableUnderH0(obs, rng)).stat)].slice(-1000));
  const simFrac = sims.length ? sims.filter((v) => v >= t.stat).length / sims.length : NaN;
  const maxContrib = Math.max(...t.contrib.flat());

  const W = 480;
  const barsH = mode === "test" ? 150 : 210;
  const H = mode === "test" ? 330 : barsH + 20;
  const sx = scale(0, 1, 92, W - 14);
  const groups = [...preset.rows.map((name, i) => ({ name, counts: obs[i], total: t.rows[i] })), { name: "All", counts: t.cols, total: t.total }];
  const rowH = Math.min(36, (barsH - 30) / groups.length);
  const [ci, cj] = cell;

  return (
    <SimShell
      subject="mathematics"
      title="Two-way tables"
      onReset={() => { setObs(preset.counts.map((r) => [...r])); setMode(initMode); setSims([]); setCell([0, 0]); setAlpha(num(params, "alpha", 0.05, 0.01, 0.1)); }}
      visual={
        <div className="p-3">
          <div className="overflow-x-auto">
            <table className="mx-auto text-sm tabular-nums">
              <caption className="pb-1 text-xs font-semibold text-muted">{preset.rowVar} by {preset.colVar}: observed counts{mode !== "association" ? " (expected below each)" : ""}</caption>
              <thead>
                <tr>
                  <th scope="col" className="px-1 text-left text-xs text-muted">{preset.rowVar}</th>
                  {preset.cols.map((c, j) => <th key={c} scope="col" className="px-1 text-xs" style={{ color: SEG_COLORS[j] }}>{c}</th>)}
                  <th scope="col" className="px-1 text-xs text-muted">Total</th>
                </tr>
              </thead>
              <tbody>
                {preset.rows.map((r, i) => (
                  <tr key={r}>
                    <th scope="row" className="px-1 text-left text-xs">{r}</th>
                    {preset.cols.map((c, j) => {
                      const heat = mode === "test" && maxContrib > 0 ? t.contrib[i][j] / maxContrib : 0;
                      return (
                        <td key={c} className="px-1 py-0.5 text-center">
                          <div className={cx("rounded-md p-1", ci === i && cj === j && mode === "expected" && "ring-2 ring-[var(--primary)]")} style={heat ? { background: `color-mix(in srgb, var(--danger) ${Math.round(heat * 35)}%, transparent)` } : undefined}>
                            <input type="number" min={0} max={500} value={obs[i][j]} aria-label={`Observed count, ${r}, ${c}`} onFocus={() => setCell([i, j])}
                              onChange={(e) => setCount(i, j, Number(e.target.value))} className="w-16 rounded border border-line bg-surface px-1 py-0.5 text-center" />
                            {mode !== "association" && <div className="text-xs text-muted">E = {fmt(t.expected[i][j], 2)}</div>}
                            {mode === "test" && <div className="text-xs text-muted">{fmt(t.contrib[i][j], 2)}</div>}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-1 text-center font-semibold">{t.rows[i]}</td>
                  </tr>
                ))}
                <tr className="border-t border-line">
                  <th scope="row" className="px-1 text-left text-xs text-muted">Total</th>
                  {t.cols.map((c, j) => <td key={j} className="px-1 text-center font-semibold">{c}</td>)}
                  <td className="px-1 text-center font-bold">{t.total}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" className="mt-2 block h-auto w-full"
            aria-label={`Segmented bar chart of ${preset.colVar} for each ${preset.rowVar}. ${groups.map((g) => `${g.name}: ${g.counts.map((c, j) => `${fmt(g.total ? (c / g.total) * 100 : 0, 0)}% ${preset.cols[j]}`).join(", ")}`).join(". ")}.${mode === "test" ? ` Chi-square ${fmt(t.stat, 2)}, df ${t.df}, P-value ${fmtP(t.p)}.` : ""}`}>
            <text x={92} y={12} fontSize="11" fill="var(--muted)">Each bar is 100% of its row: conditional distribution of {preset.colVar.toLowerCase()}</text>
            {groups.map((g, gi) => {
              let acc = 0;
              const y = 22 + gi * rowH;
              return (
                <g key={g.name}>
                  <text x={86} y={y + rowH / 2 + 4} textAnchor="end" fontSize="12" fontWeight={g.name === "All" ? 400 : 700} fill={g.name === "All" ? "var(--muted)" : "var(--ink)"}>{g.name}</text>
                  {g.counts.map((c, j) => {
                    const f = g.total ? c / g.total : 0;
                    const x = sx(acc);
                    acc += f;
                    const w = sx(acc) - x;
                    return (
                      <g key={j}>
                        <rect x={x} y={y} width={Math.max(0, w)} height={rowH - 8} fill={SEG_COLORS[j]} fillOpacity={g.name === "All" ? 0.4 : 0.78} stroke="var(--surface)" />
                        {w > 34 && <text x={x + w / 2} y={y + (rowH - 8) / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{fmt(f * 100, 0)}%</text>}
                      </g>
                    );
                  })}
                  {mode === "expected" && gi < preset.rows.length && (() => {
                    // Under no association every row matches the "All" bar: show those boundaries.
                    let a = 0;
                    return t.cols.slice(0, -1).map((c, j) => { a += c / t.total; return <line key={j} x1={sx(a)} x2={sx(a)} y1={y - 3} y2={y + rowH - 5} stroke="var(--ink)" strokeWidth={2} strokeDasharray="3 2" />; });
                  })()}
                </g>
              );
            })}
            {mode === "expected" && <text x={92} y={22 + groups.length * rowH + 8} fontSize="11" fill="var(--muted)">Dashed lines: where the segments would sit with no association (expected counts)</text>}
            {mode === "test" && <ChiCurve df={t.df} stat={t.stat} alpha={alpha} sims={sims} y0={barsH + 10} height={130} W={W} />}
          </svg>
        </div>
      }
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "association", label: "Association" }, { value: "expected", label: "Expected" }, { value: "test", label: "χ² test" }]} />
          <p className="text-sm text-muted">Type new counts into the table (use the arrow keys in a cell to step by 1).</p>
          {mode === "expected" && (
            <div className="rounded-lg bg-sunken p-3 text-sm" aria-live="polite">
              <p className="font-semibold">{preset.rows[ci]}, {preset.cols[cj]}</p>
              <p className="tabular-nums">E = (row total × column total) ÷ table total = ({t.rows[ci]} × {t.cols[cj]}) ÷ {t.total} = {fmt(t.expected[ci][cj], 2)}</p>
              <p className="mt-1 text-muted">Degrees of freedom: (r − 1)(c − 1) = ({preset.rows.length} − 1)({preset.cols.length} − 1) = {t.df}</p>
            </div>
          )}
          {mode === "test" && (
            <>
              <Slider label="Significance level α" value={alpha} min={0.01} max={0.1} step={0.01} onChange={setAlpha} />
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="secondary" onClick={() => simulate(10)}>Simulate 10 tables</Button>
                <Button size="sm" onClick={() => simulate(200)}>Simulate 200</Button>
              </div>
              <p className="text-xs text-muted">Each simulated table keeps the row totals but has no association (H₀ true). Red dots: χ² at least as large as yours.</p>
            </>
          )}
          <Button size="sm" variant="secondary" onClick={() => { setObs(t.expected.map((r) => r.map((e) => Math.round(e)))); setSims([]); }}>Make the rows match (no association)</Button>
        </>
      }
      readouts={mode === "association"
        ? [
            ...preset.rows.slice(0, 3).map((r, i) => ({ label: `${preset.cols[0]} among ${r}`, value: t.rows[i] ? `${fmt((obs[i][0] / t.rows[i]) * 100, 1)}%` : "—", emphasis: i < 2 })),
            { label: `${preset.cols[0]} overall`, value: t.total ? `${fmt((t.cols[0] / t.total) * 100, 1)}%` : "—" },
          ]
        : [
            { label: "χ² statistic", value: fmt(t.stat, 3), emphasis: true },
            { label: "Degrees of freedom", value: t.df },
            { label: "P-value", value: fmtP(t.p), emphasis: mode === "test" },
            { label: "Smallest expected count", value: `${fmt(minExp, 1)}${minExp < 5 ? " (< 5!)" : ""}` },
            ...(mode === "test" ? [{ label: "Decision at α", value: t.p < alpha ? "Reject H₀" : "Fail to reject H₀" }, { label: "Simulated P(χ² ≥ yours)", value: sims.length ? `${fmt(simFrac, 3)} (${sims.length})` : "—" }] : []),
          ]}
      assumptions={[
        "Conditional distribution: the counts in one row divided by that row's total. No association means every row has the same conditional distribution.",
        "Expected count = (row total × column total) ÷ table total: the count each cell would have if every row matched the overall distribution.",
        "χ² = Σ (O − E)² ÷ E with df = (r − 1)(c − 1); the P-value is the area to the right of χ² under the chi-square density.",
        "The chi-square approximation needs random samples or random assignment, independent observations and all expected counts at least 5.",
        "Independence (one sample, two variables) and homogeneity (several samples or treatments, one variable) use the same arithmetic; only the design and the wording of the hypotheses differ.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Chi-square goodness of fit
// ---------------------------------------------------------------------------

interface GofPreset { title: string; cats: string[]; props: number[]; obs: number[]; claim: string }
const GOF: Record<string, GofPreset> = {
  die: { title: "Is the die fair?", cats: ["1", "2", "3", "4", "5", "6"], props: [1, 1, 1, 1, 1, 1].map((v) => v / 6), obs: [8, 9, 12, 11, 6, 14], claim: "each face has probability 1/6" },
  candy: { title: "Do candy colors match the company's claim?", cats: ["Blue", "Orange", "Green", "Yellow", "Red", "Brown"], props: [0.24, 0.2, 0.16, 0.14, 0.13, 0.13], obs: [48, 41, 30, 33, 21, 27], claim: "24%, 20%, 16%, 14%, 13%, 13%" },
  mendel: { title: "Do the peas fit Mendel's 9 : 3 : 3 : 1 ratio?", cats: ["Round yellow", "Round green", "Wrinkled yellow", "Wrinkled green"], props: [9, 3, 3, 1].map((v) => v / 16), obs: [315, 108, 101, 32], claim: "9/16, 3/16, 3/16, 1/16" },
};

export function ChiSquareGof({ params }: SimProps) {
  const key = strParam(params, "dataset", "die", Object.keys(GOF));
  const p = GOF[key];
  const [obs, setObs] = useState<number[]>([...p.obs]);
  const [alpha, setAlpha] = useState(num(params, "alpha", 0.05, 0.01, 0.1));
  const [sims, setSims] = useState<number[]>([]);
  const rng = useMemo(() => makeRng(), []);
  const g = chiSquareGof(obs, p.props);
  const maxCount = Math.max(...p.obs) * 2;
  const minExp = Math.min(...g.expected);
  const simulateOne = () => {
    const counts = new Array(p.cats.length).fill(0);
    for (let k = 0; k < g.n; k++) {
      let u = rng();
      let j = 0;
      while (j < p.props.length - 1 && u >= p.props[j]) { u -= p.props[j]; j++; }
      counts[j]++;
    }
    return counts;
  };
  const simulate = (k: number) => setSims((s) => [...s, ...Array.from({ length: k }, () => chiSquareGof(simulateOne(), p.props).stat)].slice(-1000));
  const simFrac = sims.length ? sims.filter((v) => v >= g.stat).length / sims.length : NaN;

  const W = 480;
  const H = 360;
  const top = Math.max(1, ...obs, ...g.expected) * 1.12;
  const sy = scale(0, top, 160, 16);
  const slot = (W - 40) / p.cats.length;
  const maxC = Math.max(...g.contrib);
  return (
    <SimShell
      subject="mathematics"
      title="Chi-square goodness of fit"
      onReset={() => { setObs([...p.obs]); setSims([]); setAlpha(num(params, "alpha", 0.05, 0.01, 0.1)); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`${p.title} Observed versus expected counts: ${p.cats.map((c, i) => `${c} ${obs[i]} observed, ${fmt(g.expected[i], 1)} expected`).join("; ")}. Chi-square ${fmt(g.stat, 2)} with ${g.df} degrees of freedom, P-value ${fmtP(g.p)}.`}>
          {p.cats.map((c, i) => {
            const x = 30 + i * slot;
            const bw = Math.min(46, slot - 10);
            const cx0 = x + slot / 2;
            return (
              <g key={c}>
                <rect x={cx0 - bw / 2} y={sy(obs[i])} width={bw} height={sy(0) - sy(obs[i])} rx={3} fill="var(--math)" fillOpacity={0.7} />
                <line x1={cx0 - bw / 2 - 4} x2={cx0 + bw / 2 + 4} y1={sy(g.expected[i])} y2={sy(g.expected[i])} stroke="var(--ink)" strokeWidth={2.5} strokeDasharray="5 3" />
                <text x={cx0} y={sy(obs[i]) - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{obs[i]}</text>
                <text x={cx0} y={176} textAnchor="middle" fontSize={slot < 70 ? 10 : 11} fill="var(--muted)">{c.length > 9 && slot < 110 ? c.split(" ").map((w) => w[0].toUpperCase()).join("") : c}</text>
                <rect x={cx0 - bw / 2} y={184} width={bw} height={16} rx={3} fill="var(--danger)" fillOpacity={maxC > 0 ? 0.08 + 0.5 * (g.contrib[i] / maxC) : 0.08} />
                <text x={cx0} y={196} textAnchor="middle" fontSize="10" fill="var(--ink)">{fmt(g.contrib[i], 2)}</text>
              </g>
            );
          })}
          <line x1={24} x2={W - 10} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
          <text x={W - 10} y={12} textAnchor="end" fontSize="10" fill="var(--muted)">bars: observed · dashed: expected · red row: (O − E)²/E</text>
          <ChiCurve df={g.df} stat={g.stat} alpha={alpha} sims={sims} y0={210} height={110} W={W} />
        </svg>
      }
      controls={
        <>
          <p className="text-sm"><strong>{p.title}</strong> H₀: {p.claim}.</p>
          {p.cats.map((c, i) => (
            <Slider key={c} label={`Observed: ${c}`} value={obs[i]} min={0} max={maxCount} step={1} onChange={(v) => { setObs((o) => o.map((x, j) => (j === i ? v : x))); setSims([]); }} />
          ))}
          <Slider label="Significance level α" value={alpha} min={0.01} max={0.1} step={0.01} onChange={setAlpha} />
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" onClick={() => { setObs(simulateOne()); setSims([]); }}>Sample with H₀ true</Button>
            <Button size="sm" onClick={() => simulate(200)}>Simulate 200 χ²</Button>
          </div>
        </>
      }
      readouts={[
        { label: "χ² statistic", value: fmt(g.stat, 3), emphasis: true },
        { label: "df = k − 1", value: g.df },
        { label: "P-value", value: fmtP(g.p), emphasis: true },
        { label: "Decision at α", value: g.p < alpha ? "Reject H₀" : "Fail to reject H₀" },
        { label: "Sample size n", value: g.n },
        { label: "Smallest expected", value: `${fmt(minExp, 1)}${minExp < 5 ? " (< 5!)" : ""}` },
        { label: "Simulated P(χ² ≥ yours)", value: sims.length ? `${fmt(simFrac, 3)} (${sims.length})` : "—" },
      ]}
      assumptions={[
        "Expected count for each category = n × (hypothesized proportion).",
        "χ² = Σ (O − E)² ÷ E; df = number of categories − 1; P-value = area to the right of χ².",
        "Conditions: a random sample, independent observations (10% condition) and all expected counts at least 5.",
        "The simulation draws new samples of the same size from the hypothesized distribution; its tail fraction should approach the chi-square P-value.",
      ]}
    />
  );
}
