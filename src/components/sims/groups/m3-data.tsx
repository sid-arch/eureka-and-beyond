// Group m3: describing data. Variable types, categorical displays (and how
// they mislead), and comparing two quantitative distributions.

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button, cx } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { binCounts, boolParam, fiveNumber, mean, sampleSd, strParam, XAxis } from "./m3-core";

// ---------------------------------------------------------------------------
// Variable types: pick a column, classify it, see the display that fits
// ---------------------------------------------------------------------------

export type VarKind = "categorical" | "discrete" | "continuous";
interface Column { key: string; label: string; kind: VarKind; why: string; values: (string | number)[] }

const NAMES = ["Ava", "Ben", "Cruz", "Dee", "Eli", "Fay", "Gus", "Hana", "Ivan", "Jo", "Kai", "Lena", "Mo", "Nia", "Omar", "Pia"];
export const COLUMNS: Column[] = [
  { key: "grade", label: "Grade level", kind: "categorical", why: "Grade levels name groups (9th, 10th, …). Here we use them as categories; they could be treated as quantitative if you asked, say, for the average grade level.", values: [9, 10, 9, 11, 12, 10, 9, 11, 10, 12, 11, 9, 10, 10, 12, 11] },
  { key: "gpa", label: "GPA", kind: "continuous", why: "GPA can take any value in an interval, like 3.47, and averages make sense: quantitative and continuous.", values: [3.4, 2.9, 3.8, 3.1, 2.5, 3.6, 3.9, 3.2, 2.7, 3.5, 3.0, 3.7, 2.2, 3.3, 3.9, 2.8] },
  { key: "bus", label: "Bus route", kind: "categorical", why: "Route numbers are labels. The average route number means nothing, so the variable is categorical even though it is written with digits.", values: [12, 7, 12, 3, 22, 7, 12, 3, 22, 7, 12, 15, 3, 7, 22, 12] },
  { key: "absences", label: "Absences", kind: "discrete", why: "Absences are counted (0, 1, 2, …) and averages make sense: quantitative and discrete.", values: [0, 2, 1, 0, 5, 1, 0, 3, 2, 0, 1, 4, 7, 1, 0, 2] },
  { key: "eyes", label: "Eye color", kind: "categorical", why: "Eye color places each student in a group: categorical.", values: ["brown", "blue", "brown", "green", "brown", "hazel", "blue", "brown", "brown", "green", "blue", "brown", "hazel", "brown", "blue", "brown"] },
  { key: "commute", label: "Commute (min)", kind: "continuous", why: "Time is measured and can take any value in an interval, like 13.5 minutes: quantitative and continuous.", values: [12.5, 25.0, 8.2, 31.4, 18.0, 15.6, 9.9, 22.3, 40.1, 14.2, 19.5, 6.8, 27.7, 11.0, 16.4, 21.3] },
];
const KIND_LABEL: Record<VarKind, string> = { categorical: "Categorical", discrete: "Quantitative, discrete", continuous: "Quantitative, continuous" };

export function VariableTypes({ params }: SimProps) {
  const initVar = strParam(params, "variable", "bus", COLUMNS.map((c) => c.key));
  const initQuiz = boolParam(params, "quiz", true);
  const [colKey, setColKey] = useState(initVar);
  const [guess, setGuess] = useState<Record<string, VarKind>>({});
  const col = COLUMNS.find((c) => c.key === colKey) ?? COLUMNS[0];
  const g = guess[col.key];
  const revealed = !initQuiz || g !== undefined;
  const correctCount = COLUMNS.filter((c) => guess[c.key] === c.kind).length;
  const numeric = col.values.every((v) => typeof v === "number");
  const avg = numeric ? mean(col.values as number[]) : NaN;

  const W = 480;
  const H = 210;
  let chart: ReactNode = null;
  let chartLabel = "";
  if (!revealed) {
    chart = <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="14" fill="var(--muted)">Classify the variable to see the display that fits it.</text>;
    chartLabel = "Display hidden until you classify the variable";
  } else if (col.kind === "categorical") {
    const cats = [...new Set(col.values.map(String))].sort((a, b) => (Number(a) - Number(b)) || a.localeCompare(b));
    const counts = cats.map((c) => col.values.filter((v) => String(v) === c).length);
    const top = Math.max(...counts);
    const bw = Math.min(80, (W - 60) / cats.length);
    const sy = scale(0, top, H - 40, 24);
    chartLabel = `Bar chart: ${cats.map((c, i) => `${c} ${counts[i]}`).join(", ")}`;
    chart = (
      <g>
        {cats.map((c, i) => {
          const x = 40 + i * ((W - 60) / cats.length) + ((W - 60) / cats.length - bw) / 2 + 6;
          return (
            <g key={c}>
              <rect x={x} y={sy(counts[i])} width={bw - 12} height={sy(0) - sy(counts[i])} rx={3} fill="var(--math)" fillOpacity={0.75} />
              <text x={x + (bw - 12) / 2} y={sy(counts[i]) - 5} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{counts[i]}</text>
              <text x={x + (bw - 12) / 2} y={H - 22} textAnchor="middle" fontSize="12" fill="var(--muted)">{c}</text>
            </g>
          );
        })}
        <line x1={30} x2={W - 10} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
        <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">Bar chart (bars separated: categories have no order on a number line)</text>
      </g>
    );
  } else {
    const xs = col.values as number[];
    const lo = col.kind === "discrete" ? -0.5 : Math.floor(Math.min(...xs) / 5) * 5;
    const hi = col.kind === "discrete" ? Math.max(...xs) + 0.5 : Math.ceil(Math.max(...xs) / 5) * 5 + (col.key === "gpa" ? 0 : 5);
    const sx = scale(lo, hi, 30, W - 20);
    if (col.kind === "discrete") {
      const seen = new Map<number, number>();
      chartLabel = `Dot plot of ${col.label}`;
      chart = (
        <g>
          {xs.map((v, i) => {
            const s = seen.get(v) ?? 0;
            seen.set(v, s + 1);
            return <circle key={i} cx={sx(v)} cy={H - 52 - s * 16} r={7} fill="var(--physics)" fillOpacity={0.8} />;
          })}
          <XAxis lo={0} hi={Math.max(...xs)} y={H - 40} sx={sx} count={Math.max(...xs)} />
          <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">Dot plot: one dot per student at each whole-number count</text>
        </g>
      );
    } else {
      const bins = col.key === "gpa" ? 8 : 7;
      const blo = col.key === "gpa" ? 2 : 5;
      const bhi = col.key === "gpa" ? 4 : 40 + 5;
      const sx2 = scale(blo, bhi, 30, W - 20);
      const c = binCounts(xs, blo, bhi, bins);
      const sy = scale(0, Math.max(...c), H - 44, 24);
      const w = (bhi - blo) / bins;
      chartLabel = `Histogram of ${col.label}`;
      chart = (
        <g>
          {c.map((k, i) => (
            <rect key={i} x={sx2(blo + i * w)} y={sy(k)} width={sx2(blo + w) - sx2(blo)} height={sy(0) - sy(k)} fill="var(--chem)" fillOpacity={0.6} stroke="var(--surface)" strokeWidth={2} />
          ))}
          <XAxis lo={blo} hi={bhi} y={H - 44} sx={sx2} count={bins} />
          <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">Histogram: touching bars because the number line is continuous</text>
        </g>
      );
    }
  }

  return (
    <SimShell
      subject="mathematics"
      title="Types of variables"
      onReset={() => { setColKey(initVar); setGuess({}); }}
      visual={
        <div className="p-3">
          <div className="max-h-56 overflow-auto rounded-lg border border-line bg-surface">
            <table className="w-full border-collapse text-xs tabular-nums sm:text-sm">
              <caption className="sr-only">Data on 16 students. Each row is an individual; each column is a variable.</caption>
              <thead className="sticky top-0 bg-sunken">
                <tr>
                  <th scope="col" className="px-2 py-1 text-left">Student</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} scope="col" className={cx("px-2 py-1 text-left", c.key === col.key && "bg-[var(--math-soft)] text-ink")}>{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {NAMES.map((n, i) => (
                  <tr key={n} className="border-t border-line">
                    <th scope="row" className="px-2 py-0.5 text-left font-semibold">{n}</th>
                    {COLUMNS.map((c) => (
                      <td key={c.key} className={cx("px-2 py-0.5", c.key === col.key && "bg-[var(--math-soft)]")}>{c.values[i]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={chartLabel} className="mt-2 block h-auto w-full">{chart}</svg>
        </div>
      }
      controls={
        <>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Variable (column)</legend>
            <div className="grid grid-cols-2 gap-1">
              {COLUMNS.map((c) => (
                <Button key={c.key} size="sm" variant={c.key === col.key ? "primary" : "secondary"} aria-pressed={c.key === col.key} onClick={() => setColKey(c.key)}>
                  {c.label}{guess[c.key] && (guess[c.key] === c.kind ? " ✓" : " ✗")}
                </Button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">What type is “{col.label}”?</legend>
            <div className="flex flex-col gap-1">
              {(["categorical", "discrete", "continuous"] as VarKind[]).map((k) => (
                <Button key={k} size="sm" variant={g === k ? (k === col.kind ? "success" : "danger") : "secondary"} aria-pressed={g === k} onClick={() => setGuess((m) => ({ ...m, [col.key]: k }))}>
                  {KIND_LABEL[k]}
                </Button>
              ))}
            </div>
          </fieldset>
          {revealed && (
            <p className="text-sm" aria-live="polite">
              <strong>{g === undefined ? "" : g === col.kind ? "Correct. " : "Not quite. "}{KIND_LABEL[col.kind]}.</strong> {col.why}
            </p>
          )}
        </>
      }
      readouts={[
        { label: "Individuals", value: "16 students" },
        { label: "Classified correctly", value: `${correctCount} of ${COLUMNS.length}`, emphasis: true },
        { label: "Arithmetic test: mean", value: numeric ? fmt(avg, 2) : "can't average" },
        { label: "Does the mean make sense?", value: !numeric ? "No (not numbers)" : col.kind === "categorical" ? "No (labels)" : "Yes" },
      ]}
      assumptions={[
        "Each row is one individual (a student); each column is a variable recorded for every individual.",
        "The arithmetic test: if an average of the values makes sense, the variable is quantitative.",
        "Discrete variables take countable values (whole-number counts); continuous variables can take any value in an interval, limited only by measurement precision.",
        "Some variables, like grade level, can be treated either way depending on the question.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Categorical displays: bar chart, pie chart, and how displays mislead
// ---------------------------------------------------------------------------

const CAT_COLORS = ["var(--math)", "var(--chem)", "var(--physics)", "var(--warning)"];
const CAT_NAMES = ["Bus", "Car", "Walk", "Bike"];
type CatView = "bar" | "pie" | "picto";

/** How many times larger category a looks than category b in a display. */
export function apparentRatio(a: number, b: number, view: CatView, baseline: number) {
  if (b <= 0) return Infinity;
  if (view === "bar") return b - baseline > 0 ? (a - baseline) / (b - baseline) : Infinity;
  if (view === "picto") return (a / b) ** 2; // width and height both scaled → area grows with the square
  return a / b;
}

export function CategoricalDisplays({ params }: SimProps) {
  const init = [num(params, "bus", 60, 0, 100), num(params, "car", 45, 0, 100), num(params, "walk", 30, 0, 100), num(params, "bike", 15, 0, 100)];
  const initView = strParam<CatView>(params, "view", "bar", ["bar", "pie", "picto"]);
  const initPct = boolParam(params, "percent", false);
  const [counts, setCounts] = useState(init);
  const [view, setView] = useState<CatView>(initView);
  const [pct, setPct] = useState(initPct);
  const [baseline, setBaseline] = useState(num(params, "baseline", 0, 0, 100));
  const total = counts.reduce((s, v) => s + v, 0);
  const rel = counts.map((c) => (total ? c / total : 0));
  const values = pct ? rel.map((r) => r * 100) : counts;
  const order = counts.map((_, i) => i).sort((a, b) => counts[b] - counts[a]);
  const big = order[0];
  const small = [...order].reverse().find((i) => counts[i] > 0) ?? order[order.length - 1];
  const minVal = Math.min(...counts);
  const maxBase = Math.max(0, minVal - 1);
  const base = view === "bar" ? Math.min(baseline, maxBase) : 0;
  const baseShown = pct && total ? (base / total) * 100 : base;
  const looks = apparentRatio(counts[big], counts[small], view, base);
  const actual = counts[small] > 0 ? counts[big] / counts[small] : Infinity;

  const W = 480;
  const H = 300;
  const top = Math.max(1, ...values);
  const sy = scale(baseShown, top * 1.1, H - 46, 20);
  let body: ReactNode;
  if (view === "pie") {
    let a0 = -Math.PI / 2;
    const cx0 = W / 2;
    const cy0 = 140;
    const R = 110;
    body = (
      <g>
        {total === 0 && <circle cx={cx0} cy={cy0} r={R} fill="none" stroke="var(--line)" strokeWidth={2} />}
        {rel.map((r, i) => {
          if (r <= 0) return null;
          const a1 = a0 + r * 2 * Math.PI;
          const large = r > 0.5 ? 1 : 0;
          const mid = (a0 + a1) / 2;
          const d = r >= 0.9999
            ? `M${cx0 - R},${cy0}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0`
            : `M${cx0},${cy0}L${cx0 + R * Math.cos(a0)},${cy0 + R * Math.sin(a0)}A${R},${R} 0 ${large} 1 ${cx0 + R * Math.cos(a1)},${cy0 + R * Math.sin(a1)}Z`;
          a0 = a1;
          return (
            <g key={i}>
              <path d={d} fill={CAT_COLORS[i]} fillOpacity={0.8} stroke="var(--surface)" strokeWidth={2} />
              {r > 0.04 && <text x={cx0 + R * 0.62 * Math.cos(mid)} y={cy0 + R * 0.62 * Math.sin(mid) + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{CAT_NAMES[i]} {fmt(r * 100, 0)}%</text>}
            </g>
          );
        })}
        <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">Pie chart: each slice's angle is its share of the whole</text>
      </g>
    );
  } else {
    const slot = (W - 70) / 4;
    body = (
      <g>
        {values.map((v, i) => {
          const x = 54 + i * slot;
          if (view === "picto") {
            // Scale both width and height by the value: the area grows with the square.
            const s = top > 0 ? v / top : 0;
            const side = Math.max(2, s * Math.min(slot - 8, 200));
            return (
              <g key={i}>
                <rect x={x + (slot - side) / 2} y={H - 46 - side} width={side} height={side} rx={side * 0.18} fill={CAT_COLORS[i]} fillOpacity={0.8} />
                <text x={x + slot / 2} y={H - 46 - side - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{fmt(v, pct ? 1 : 0)}{pct ? "%" : ""}</text>
                <text x={x + slot / 2} y={H - 28} textAnchor="middle" fontSize="12" fill="var(--muted)">{CAT_NAMES[i]}</text>
              </g>
            );
          }
          const y = sy(Math.max(v, baseShown));
          return (
            <g key={i}>
              <rect x={x + 8} y={y} width={slot - 16} height={Math.max(0, sy(baseShown) - y)} rx={3} fill={CAT_COLORS[i]} fillOpacity={0.8} />
              <text x={x + slot / 2} y={y - 5} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{fmt(v, pct ? 1 : 0)}{pct ? "%" : ""}</text>
              <text x={x + slot / 2} y={H - 28} textAnchor="middle" fontSize="12" fill="var(--muted)">{CAT_NAMES[i]}</text>
            </g>
          );
        })}
        {view === "bar" && (
          <g>
            <line x1={50} x2={50} y1={sy(baseShown)} y2={20} stroke="var(--muted)" />
            <line x1={50} x2={W - 10} y1={sy(baseShown)} y2={sy(baseShown)} stroke="var(--muted)" />
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const v = baseShown + f * (top * 1.1 - baseShown);
              return <text key={f} x={45} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(v, 0)}</text>;
            })}
            {base > 0 && <text x={56} y={sy(baseShown) - 6} fontSize="11" fontWeight="700" fill="var(--danger)">Axis starts at {fmt(baseShown, pct ? 1 : 0)}{pct ? "%" : ""}, not 0</text>}
          </g>
        )}
        <text x={W / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{view === "picto" ? "Pictograph: each square's width AND height are scaled by the value" : `Bar chart of ${pct ? "relative frequencies (%)" : "counts"}`}</text>
      </g>
    );
  }

  const setCount = (i: number) => (v: number) => setCounts((c) => c.map((x, j) => (j === i ? v : x)));
  return (
    <SimShell
      subject="mathematics"
      title="Bar charts, pie charts and misleading displays"
      onReset={() => { setCounts(init); setView(initView); setPct(initPct); setBaseline(num(params, "baseline", 0, 0, 100)); }}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${view === "pie" ? "Pie chart" : view === "picto" ? "Pictograph" : "Bar chart"} of preferred transport: ${CAT_NAMES.map((n, i) => `${n} ${counts[i]}`).join(", ")}`} className="block h-auto w-full">{body}</svg>
          <div className="overflow-x-auto px-3 pb-3">
            <table className="mx-auto text-sm tabular-nums">
              <caption className="pb-1 text-xs font-semibold text-muted">Frequency table (n = {total})</caption>
              <thead><tr><th scope="col" className="px-2 text-left">Transport</th>{CAT_NAMES.map((n) => <th key={n} scope="col" className="px-2">{n}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row" className="px-2 text-left font-normal text-muted">Count</th>{counts.map((c, i) => <td key={i} className="px-2 text-center">{c}</td>)}</tr>
                <tr><th scope="row" className="px-2 text-left font-normal text-muted">Relative freq.</th>{rel.map((r, i) => <td key={i} className="px-2 text-center">{total ? `${fmt(r * 100, 1)}%` : "—"}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </div>
      }
      controls={
        <>
          <Segmented label="Display" value={view} onChange={setView} options={[{ value: "bar", label: "Bar" }, { value: "pie", label: "Pie" }, { value: "picto", label: "Pictograph" }]} />
          {view !== "pie" && <Segmented label="Scale" value={pct ? "pct" : "count"} onChange={(v) => setPct(v === "pct")} options={[{ value: "count", label: "Counts" }, { value: "pct", label: "Percents" }]} />}
          {view === "bar" && <Slider label="Vertical axis starts at (count)" value={base} min={0} max={Math.max(1, maxBase)} step={1} onChange={setBaseline} disabled={maxBase < 1} />}
          {CAT_NAMES.map((n, i) => <Slider key={n} label={`${n} count`} value={counts[i]} min={0} max={100} step={1} onChange={setCount(i)} />)}
        </>
      }
      readouts={[
        { label: "Total", value: total },
        { label: `${CAT_NAMES[big]} share`, value: total ? `${fmt(rel[big] * 100, 1)}%` : "—" },
        { label: `${CAT_NAMES[big]} ÷ ${CAT_NAMES[small]}: actual`, value: Number.isFinite(actual) ? `${fmt(actual, 2)}×` : "—", emphasis: true },
        { label: "…as the display makes it look", value: Number.isFinite(looks) ? `${fmt(looks, 2)}×` : "—", emphasis: true },
      ]}
      assumptions={[
        "Relative frequency = count ÷ total; the relative frequencies always add to 100%.",
        "A bar chart is honest when bar heights are proportional to the values, which needs the axis to start at 0. With the axis starting at b, the bars compare (a − b) to (c − b) instead of a to c.",
        "If a pictograph scales an image's width and height by the value, its area grows with the square of the value, so a 2× value looks 4× as large.",
        "A pie chart only makes sense when the categories cover every individual exactly once.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Comparing two distributions: stacked dot plots and parallel box plots
// ---------------------------------------------------------------------------

const GROUP_DATA: Record<string, [number[], number[]]> = {
  classes: [
    [64, 68, 70, 72, 74, 76, 77, 78, 78, 80, 82, 84, 85, 88, 92],
    [31, 52, 58, 62, 66, 68, 70, 72, 74, 75, 77, 78, 80, 82, 84],
  ],
  machines: [
    [46, 48, 49, 49, 50, 50, 50, 51, 51, 52, 52, 53, 54],
    [38, 41, 44, 46, 48, 50, 50, 51, 53, 55, 57, 60, 63],
  ],
};
const X0 = 20;
const X1 = 100;

export function describeComparison(a: number[], b: number[], names: [string, string]) {
  const fa = fiveNumber(a);
  const fb = fiveNumber(b);
  const d = fb.median - fa.median;
  const center = Math.abs(d) < 0.5 ? `The medians are about the same (${fmt(fa.median, 1)} and ${fmt(fb.median, 1)}).` : `${d > 0 ? names[1] : names[0]}'s median is ${fmt(Math.abs(d), 1)} points higher than ${d > 0 ? names[0] : names[1]}'s.`;
  const ratio = fa.iqr > 0 ? fb.iqr / fa.iqr : Infinity;
  const spread = ratio > 1.2 ? `${names[1]} is more variable (IQR ${fmt(fb.iqr, 1)} vs ${fmt(fa.iqr, 1)}).` : ratio < 1 / 1.2 ? `${names[0]} is more variable (IQR ${fmt(fa.iqr, 1)} vs ${fmt(fb.iqr, 1)}).` : `The spreads are similar (IQR ${fmt(fa.iqr, 1)} and ${fmt(fb.iqr, 1)}).`;
  const out = [fa, fb].map((f, i) => (f.outliers.length ? `${names[i]} has ${f.outliers.length} outlier${f.outliers.length > 1 ? "s" : ""} (${f.outliers.join(", ")})` : "")).filter(Boolean);
  return { center, spread, outliers: out.length ? `${out.join("; ")}.` : "Neither group has outliers by the 1.5 × IQR rule." };
}

export function ParallelDistributions({ params }: SimProps) {
  const set = strParam(params, "dataset", "classes", ["classes", "machines"]);
  const names: [string, string] = set === "machines" ? ["Machine A", "Machine B"] : ["Class A", "Class B"];
  const [data, setData] = useState<[number[], number[]]>(() => [[...GROUP_DATA[set][0]], [...GROUP_DATA[set][1]]]);
  const [showMeans, setShowMeans] = useState(boolParam(params, "means", false));
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 480;
  const H = 340;
  const sx = scale(X0, X1, 24, W - 16);
  const groupTop = [10, 170];
  const clamp = (v: number) => Math.max(X0, Math.min(X1, Math.round(v)));
  const setVal = (g: number, i: number, v: number) => setData((d) => d.map((xs, k) => (k === g ? xs.map((x, j) => (j === i ? clamp(v) : x)) : xs)) as [number[], number[]]);
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    setVal(drag[0], drag[1], sx.invert(((e.clientX - r.left) / r.width) * W));
  };
  const onKey = (g: number, i: number) => (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setVal(g, i, data[g][i] + step);
  };
  const shiftB = (k: number) => setData((d) => [d[0], d[1].map((v) => clamp(v + k))]);
  const spreadB = (f: number) => setData((d) => { const m = fiveNumber(d[1]).median; return [d[0], d[1].map((v) => clamp(m + (v - m) * f))]; });
  const stats = data.map((xs) => ({ f: fiveNumber(xs), m: mean(xs), s: sampleSd(xs) }));
  const cmp = describeComparison(data[0], data[1], names);
  const colors = ["var(--math)", "var(--chem)"];

  return (
    <SimShell
      subject="mathematics"
      title="Comparing two distributions"
      onReset={() => { setData([[...GROUP_DATA[set][0]], [...GROUP_DATA[set][1]]]); setShowMeans(boolParam(params, "means", false)); }}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Stacked dot plots and parallel box plots. ${cmp.center} ${cmp.spread}`} className="block h-auto w-full touch-none select-none" onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
          {data.map((xs, g) => {
            const { f, m } = stats[g];
            const seen = new Map<number, number>();
            const base = groupTop[g] + 96;
            const by = groupTop[g] + 126;
            return (
              <g key={g}>
                <text x={24} y={groupTop[g] + 12} fontSize="12" fontWeight="700" fill={colors[g]}>{names[g]}</text>
                <line x1={sx(X0)} x2={sx(X1)} y1={base + 8} y2={base + 8} stroke="var(--line)" />
                {xs.map((v, i) => {
                  const s = seen.get(v) ?? 0;
                  seen.set(v, s + 1);
                  return (
                    <circle key={i} cx={sx(v)} cy={base - s * 12} r={5.5} tabIndex={0} role="slider" aria-label={`${names[g]} value ${i + 1}`} aria-valuenow={v} aria-valuemin={X0} aria-valuemax={X1}
                      fill={f.outliers.includes(v) ? "var(--danger)" : colors[g]} fillOpacity={0.85} stroke={drag && drag[0] === g && drag[1] === i ? "var(--ink)" : "none"} strokeWidth={2}
                      className="cursor-grab outline-none focus-visible:stroke-[var(--ink)] focus-visible:[stroke-width:3px]"
                      onPointerDown={(e) => { setDrag([g, i]); svgRef.current?.setPointerCapture(e.pointerId); }} onKeyDown={onKey(g, i)} />
                  );
                })}
                <line x1={sx(f.lowWhisker)} x2={sx(f.q1)} y1={by} y2={by} stroke="var(--ink)" strokeWidth={2} />
                <line x1={sx(f.q3)} x2={sx(f.highWhisker)} y1={by} y2={by} stroke="var(--ink)" strokeWidth={2} />
                <rect x={sx(f.q1)} y={by - 13} width={Math.max(1, sx(f.q3) - sx(f.q1))} height={26} fill={colors[g]} fillOpacity={0.18} stroke="var(--ink)" strokeWidth={2} />
                <line x1={sx(f.median)} x2={sx(f.median)} y1={by - 13} y2={by + 13} stroke="var(--ink)" strokeWidth={3} />
                {[f.lowWhisker, f.highWhisker].map((v, k) => <line key={k} x1={sx(v)} x2={sx(v)} y1={by - 8} y2={by + 8} stroke="var(--ink)" strokeWidth={2} />)}
                {f.outliers.map((v, k) => <circle key={k} cx={sx(v)} cy={by} r={4} fill="none" stroke="var(--danger)" strokeWidth={2} />)}
                {showMeans && <polygon points={`${sx(m)},${by + 16} ${sx(m) - 6},${by + 26} ${sx(m) + 6},${by + 26}`} fill="var(--warning)" />}
              </g>
            );
          })}
          <XAxis lo={X0} hi={X1} y={H - 28} sx={sx} count={8} label={set === "machines" ? "Fill weight (g)" : "Quiz score"} />
        </svg>
      }
      controls={
        <>
          <p className="text-sm text-muted">Drag a dot, or focus it and use the arrow keys (Page Up/Down for 5). Red dots are outliers.</p>
          <div>
            <p className="mb-1 text-sm font-semibold">Change {names[1]}</p>
            <div className="grid grid-cols-2 gap-1">
              <Button size="sm" variant="secondary" onClick={() => shiftB(-5)}>Shift left 5</Button>
              <Button size="sm" variant="secondary" onClick={() => shiftB(5)}>Shift right 5</Button>
              <Button size="sm" variant="secondary" onClick={() => spreadB(0.8)}>Less spread</Button>
              <Button size="sm" variant="secondary" onClick={() => spreadB(1.25)}>More spread</Button>
            </div>
          </div>
          <label className="flex min-h-6 items-center gap-2 text-sm"><input type="checkbox" className="size-4" checked={showMeans} onChange={(e) => setShowMeans(e.target.checked)} /> Mark the means (triangles)</label>
          <div className="rounded-lg bg-sunken p-3 text-sm" aria-live="polite">
            <p className="mb-1 font-semibold">Comparison</p>
            <p>Center: {cmp.center}</p>
            <p>Spread: {cmp.spread}</p>
            <p>Outliers: {cmp.outliers}</p>
          </div>
        </>
      }
      readouts={[
        { label: `${names[0]} median / IQR`, value: `${fmt(stats[0].f.median, 1)} / ${fmt(stats[0].f.iqr, 1)}`, emphasis: true },
        { label: `${names[1]} median / IQR`, value: `${fmt(stats[1].f.median, 1)} / ${fmt(stats[1].f.iqr, 1)}`, emphasis: true },
        { label: `${names[0]} mean / SD`, value: `${fmt(stats[0].m, 1)} / ${fmt(stats[0].s, 1)}` },
        { label: `${names[1]} mean / SD`, value: `${fmt(stats[1].m, 1)} / ${fmt(stats[1].s, 1)}` },
      ]}
      assumptions={[
        "Box plots use the median-of-halves quartiles; whiskers reach the most extreme values that are not outliers.",
        "Outliers are values more than 1.5 × IQR beyond the quartiles.",
        "SD is the sample standard deviation (divide by n − 1). The median and IQR resist outliers; the mean and SD do not.",
        "These are existing groups, not randomly assigned ones: a difference describes the groups but does not explain its cause.",
      ]}
    />
  );
}
