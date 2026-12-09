// Measurement and significant figures (group c1): read a ruler or a graduated
// cylinder to the right precision, and count/round significant figures in calculations.

import { Shuffle } from "lucide-react";
import { useId, useState } from "react";
import { Button, cx } from "../../ui";
import { num, Segmented, SimShell, Slider, type SimProps } from "../shell";

const W = 480;

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

export interface DigitInfo { ch: string; sig: boolean | null; why: string }

/** Normalize a typed number: trims, accepts "e", "x10^" and "×10^" exponents. Returns null if not a number. */
export function parseMeasured(raw: string): { mantissa: string; exp: number; neg: boolean } | null {
  const s = raw.trim().replace(/\s+/g, "").replace(/[x×]10\^?/i, "e").replace(/,/g, "");
  const m = /^([+-]?)(\d*\.?\d*)(?:e([+-]?\d+))?$/i.exec(s);
  if (!m || !/\d/.test(m[2])) return null;
  return { neg: m[1] === "-", mantissa: m[2], exp: m[3] ? Number(m[3]) : 0 };
}

/** Classify each character of the mantissa as significant or not, with the rule that applies. */
export function sigDigits(raw: string): DigitInfo[] | null {
  const p = parseMeasured(raw);
  if (!p) return null;
  const s = p.mantissa;
  const hasPoint = s.includes(".");
  const digits = [...s];
  const firstNZ = digits.findIndex((c) => /[1-9]/.test(c));
  let lastNZ = -1;
  digits.forEach((c, i) => { if (/[1-9]/.test(c)) lastNZ = i; });
  return digits.map((ch, i) => {
    if (ch === ".") return { ch, sig: null, why: "decimal point" };
    if (firstNZ === -1) return hasPoint ? { ch, sig: true, why: "zero measured to this place" } : { ch, sig: i === digits.length - 1, why: "the number zero" };
    if (/[1-9]/.test(ch)) return { ch, sig: true, why: "nonzero digit" };
    if (i < firstNZ) return { ch, sig: false, why: "leading zero: only places the decimal point" };
    if (i < lastNZ) return { ch, sig: true, why: "zero between nonzero digits" };
    return hasPoint ? { ch, sig: true, why: "trailing zero after a decimal point" } : { ch, sig: false, why: "trailing zero with no decimal point" };
  });
}

export function countSigFigs(raw: string): number {
  const d = sigDigits(raw);
  return d ? d.filter((x) => x.sig).length : NaN;
}

/** Number of decimal places, counting a power-of-ten exponent (so 1.2e3 has −2). */
export function decimalPlaces(raw: string): number {
  const p = parseMeasured(raw);
  if (!p) return NaN;
  const i = p.mantissa.indexOf(".");
  const dp = i < 0 ? 0 : p.mantissa.length - i - 1;
  return dp - p.exp;
}

export const valueOf = (raw: string) => { const p = parseMeasured(raw); return p ? (p.neg ? -1 : 1) * Number(p.mantissa) * 10 ** p.exp : NaN; };

/** Format x with exactly n significant figures, switching to scientific notation if trailing zeros would be ambiguous. */
export function toSigFigs(x: number, n: number): string {
  if (!Number.isFinite(x) || n < 1) return "—";
  if (x === 0) return n === 1 ? "0" : `0.${"0".repeat(n - 1)}`;
  const e = Math.floor(Math.log10(Math.abs(Number(x.toPrecision(n)))));
  if (e >= n || e < -4) {
    const m = (x / 10 ** e).toFixed(n - 1);
    return `${m} × 10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}`;
  }
  return x.toFixed(Math.max(0, n - 1 - e));
}

/** Round to d decimal places (d may be negative: round to tens, hundreds…). */
export function toDecimals(x: number, d: number): string {
  if (!Number.isFinite(x)) return "—";
  if (d >= 0) return x.toFixed(d);
  const f = 10 ** -d;
  return String(Math.round(x / f) * f);
}

export type Op = "multiply" | "divide" | "add" | "subtract";
export function combine(a: string, b: string, op: Op) {
  const x = valueOf(a), y = valueOf(b);
  const raw = op === "multiply" ? x * y : op === "divide" ? x / y : op === "add" ? x + y : x - y;
  if (op === "multiply" || op === "divide") {
    const n = Math.min(countSigFigs(a), countSigFigs(b));
    return { raw, rounded: toSigFigs(raw, n), rule: `× and ÷: keep the fewest significant figures (${n})`, limit: n };
  }
  const d = Math.min(decimalPlaces(a), decimalPlaces(b));
  return { raw, rounded: toDecimals(raw, d), rule: d >= 0 ? `+ and −: keep the fewest decimal places (${d})` : `+ and −: round to the least precise place (the ${10 ** -d}s)`, limit: d };
}

/** Correct reading of a scale with smallest division `div`: estimate one digit past the marks (to a tenth of a division). */
export function scaleReading(value: number, div: number) {
  const est = div / 10;
  const decimals = Math.max(0, Math.round(-Math.log10(est)));
  const v = Math.round(value / est) * est;
  const text = v.toFixed(decimals);
  return { text, value: Number(text), decimals, sig: countSigFigs(text), uncertainty: est };
}

/** Judge a student's reading: right number of decimal places and within ±2 in the estimated digit. */
export function judgeReading(input: string, truth: number, div: number) {
  const r = scaleReading(truth, div);
  const v = valueOf(input);
  if (!Number.isFinite(v)) return { ok: false, msg: "Type a number such as 4.37." };
  const dp = decimalPlaces(input);
  if (dp < r.decimals) return { ok: false, msg: `Too few digits: estimate one more place, to ${r.decimals} decimal place${r.decimals === 1 ? "" : "s"}.` };
  if (dp > r.decimals) return { ok: false, msg: `Too many digits: these marks only support ${r.decimals} decimal place${r.decimals === 1 ? "" : "s"}.` };
  if (Math.abs(v - truth) > 2.01 * r.uncertainty) return { ok: false, msg: "Right precision, but look again at where the edge falls between the marks." };
  return { ok: true, msg: `Good reading. The last digit is estimated, so ${input.trim()} has ${countSigFigs(input)} significant figures.` };
}

// ---------------------------------------------------------------------------
// Scale reading sim
// ---------------------------------------------------------------------------

type Tool = "ruler" | "cylinder";

export function ScaleReading({ params }: SimProps) {
  const tool0: Tool = params?.tool === "cylinder" ? "cylinder" : "ruler";
  const fine0 = params?.marks === "fine";
  const v0 = num(params, "value", tool0 === "ruler" ? 4.37 : 6.42, 0.3, 9.7);
  const [tool, setTool] = useState<Tool>(tool0);
  const [fine, setFine] = useState(fine0);
  const [value, setValue] = useState(v0);
  const [reveal, setReveal] = useState(false);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<ReturnType<typeof judgeReading> | null>(null);
  const inputId = useId();
  const div = fine ? 0.1 : 1;
  const unit = tool === "ruler" ? "cm" : "mL";
  const r = scaleReading(value, div);
  const certain = r.decimals === 0 ? "" : r.text.slice(0, -1);
  const last = r.text.slice(-1);
  const change = (fn: () => void) => { fn(); setChecked(null); };

  // magnified window: two divisions around the reading
  const lo = Math.floor(value / div) * div - div / 2, hi = lo + 2 * div;
  const ticks: number[] = [];
  const step = div / (fine ? 1 : 1);
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) ticks.push(Number(t.toFixed(4)));

  const H = 300;
  let visual;
  if (tool === "ruler") {
    const x0 = 30, x1 = W - 30, px = (x1 - x0) / 10, X = (v: number) => x0 + v * px;
    const mx0 = 40, mx1 = W - 40, MX = (v: number) => mx0 + ((v - lo) / (hi - lo)) * (mx1 - mx0);
    visual = (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ruler marked every ${fine ? "0.1" : "1"} cm. An object's edge lies between marks; the magnified view shows it between ${ticks[0] ?? ""} and ${ticks[ticks.length - 1] ?? ""} cm.${reveal ? ` True length ${value.toFixed(3)} cm.` : ""}`} className="block h-auto w-full select-none">
        <rect x={x0} y={36} width={X(value) - x0} height={22} rx={5} fill="var(--chem)" opacity={0.85} />
        <rect x={x0 - 10} y={62} width={x1 - x0 + 20} height={44} rx={4} fill="var(--surface)" stroke="var(--line)" strokeWidth={2} />
        {Array.from({ length: fine ? 101 : 11 }, (_, i) => { const v = fine ? i / 10 : i; const major = Math.abs(v - Math.round(v)) < 1e-9; return <line key={i} x1={X(v)} y1={62} x2={X(v)} y2={62 + (major ? 16 : Math.abs(v * 2 - Math.round(v * 2)) < 1e-9 ? 11 : 7)} stroke="var(--ink)" strokeWidth={major ? 1.5 : 1} />; })}
        {Array.from({ length: 11 }, (_, i) => <text key={i} x={X(i)} y={96} textAnchor="middle" fontSize="11" fill="var(--ink)">{i}</text>)}
        <text x={x1} y={30} textAnchor="end" fontSize="11" fill="var(--muted)">cm</text>
        <rect x={X(lo)} y={60} width={X(hi) - X(lo)} height={48} fill="none" stroke="var(--primary)" strokeDasharray="4 3" strokeWidth={1.5} />
        <line x1={X(lo)} y1={108} x2={mx0} y2={150} stroke="var(--primary)" strokeOpacity={0.4} />
        <line x1={X(hi)} y1={108} x2={mx1} y2={150} stroke="var(--primary)" strokeOpacity={0.4} />
        <rect x={mx0} y={150} width={mx1 - mx0} height={120} rx={8} fill="var(--surface)" stroke="var(--primary)" strokeWidth={1.5} />
        <clipPath id="c1-mag"><rect x={mx0} y={150} width={mx1 - mx0} height={120} rx={8} /></clipPath>
        <g clipPath="url(#c1-mag)">
          <rect x={mx0} y={166} width={Math.max(0, MX(value) - mx0)} height={36} fill="var(--chem)" opacity={0.85} />
          <line x1={MX(value)} y1={160} x2={MX(value)} y2={262} stroke="var(--chem)" strokeWidth={1} strokeDasharray="2 3" />
          {ticks.map((t) => <g key={t}><line x1={MX(t)} y1={208} x2={MX(t)} y2={238} stroke="var(--ink)" strokeWidth={2} /><text x={MX(t)} y={256} textAnchor="middle" fontSize="13" fontWeight={600} fill="var(--ink)">{t.toFixed(fine ? 1 : 0)}</text></g>)}
        </g>
        <text x={mx1 - 8} y={166} textAnchor="end" fontSize="11" fill="var(--muted)">magnified</text>
        <text x={W / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">Estimate how far the edge sits between the two nearest marks</text>
      </svg>
    );
  } else {
    const y0 = 270, y1 = 40, py = (y0 - y1) / 10, Y = (v: number) => y0 - v * py;
    const cx0 = 60, cw = 56;
    const my0 = 270, my1 = 40, MY = (v: number) => my0 - ((v - lo) / (hi - lo)) * (my0 - my1);
    const mx0 = 230, mw = 150;
    const men = 6; // meniscus depth in the magnified view, px
    visual = (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A 10 mL graduated cylinder marked every ${fine ? "0.1" : "1"} mL; read the bottom of the curved meniscus. The magnified view shows it between ${ticks[0] ?? ""} and ${ticks[ticks.length - 1] ?? ""} mL.${reveal ? ` True volume ${value.toFixed(3)} mL.` : ""}`} className="block h-auto w-full select-none">
        <rect x={cx0} y={Y(value)} width={cw} height={y0 - Y(value)} fill="var(--primary)" opacity={0.22} />
        <path d={`M${cx0},${Y(value) - 3} Q${cx0 + cw / 2},${Y(value) + 3} ${cx0 + cw},${Y(value) - 3}`} fill="none" stroke="var(--primary)" strokeWidth={1.5} />
        <path d={`M${cx0},${y1 - 14} V${y0} H${cx0 + cw} V${y1 - 14}`} fill="none" stroke="var(--ink)" strokeWidth={2} />
        {Array.from({ length: fine ? 101 : 11 }, (_, i) => { const v = fine ? i / 10 : i; const major = Math.abs(v - Math.round(v)) < 1e-9; return <line key={i} x1={cx0} y1={Y(v)} x2={cx0 + (major ? 18 : Math.abs(v * 2 - Math.round(v * 2)) < 1e-9 ? 12 : 7)} y2={Y(v)} stroke="var(--ink)" strokeWidth={major ? 1.5 : 1} />; })}
        {Array.from({ length: 11 }, (_, i) => <text key={i} x={cx0 - 6} y={Y(i) + 4} textAnchor="end" fontSize="11" fill="var(--ink)">{i}</text>)}
        <text x={cx0 + cw / 2} y={y0 + 18} textAnchor="middle" fontSize="11" fill="var(--muted)">mL</text>
        <rect x={cx0 - 2} y={Y(hi)} width={cw + 4} height={Y(lo) - Y(hi)} fill="none" stroke="var(--math)" strokeDasharray="4 3" strokeWidth={1.5} />
        <line x1={cx0 + cw + 2} y1={Y(hi)} x2={mx0} y2={my1} stroke="var(--math)" strokeOpacity={0.4} />
        <line x1={cx0 + cw + 2} y1={Y(lo)} x2={mx0} y2={my0} stroke="var(--math)" strokeOpacity={0.4} />
        <rect x={mx0} y={my1} width={mw} height={my0 - my1} rx={8} fill="var(--surface)" stroke="var(--math)" strokeWidth={1.5} />
        <clipPath id="c1-magc"><rect x={mx0} y={my1} width={mw} height={my0 - my1} rx={8} /></clipPath>
        <g clipPath="url(#c1-magc)">
          <path d={`M${mx0},${MY(value) - men * 2} Q${mx0 + mw / 2},${MY(value) + men * 2} ${mx0 + mw},${MY(value) - men * 2} V${my0} H${mx0} Z`} fill="var(--primary)" opacity={0.22} />
          <path d={`M${mx0},${MY(value) - men * 2} Q${mx0 + mw / 2},${MY(value) + men * 2} ${mx0 + mw},${MY(value) - men * 2}`} fill="none" stroke="var(--primary)" strokeWidth={2} />
          <line x1={mx0} y1={MY(value)} x2={mx0 + mw} y2={MY(value)} stroke="var(--primary)" strokeDasharray="2 3" />
          {ticks.map((t) => <g key={t}><line x1={mx0} y1={MY(t)} x2={mx0 + 46} y2={MY(t)} stroke="var(--ink)" strokeWidth={2} /><text x={mx0 + 52} y={MY(t) + 5} fontSize="13" fontWeight={600} fill="var(--ink)">{t.toFixed(fine ? 1 : 0)}</text></g>)}
        </g>
        <text x={mx0 + mw + 8} y={MY(value) + 4} fontSize="11" fill="var(--muted)">bottom of</text>
        <text x={mx0 + mw + 8} y={MY(value) + 17} fontSize="11" fill="var(--muted)">meniscus</text>
      </svg>
    );
  }

  return (
    <SimShell
      subject="chemistry"
      title="Read a scale to the right precision"
      onReset={() => change(() => { setTool(tool0); setFine(fine0); setValue(v0); setReveal(false); setInput(""); })}
      visual={visual}
      controls={
        <>
          <Segmented label="Instrument" value={tool} options={[{ value: "ruler", label: "Ruler" }, { value: "cylinder", label: "10 mL cylinder" }]} onChange={(v) => change(() => setTool(v))} />
          <Segmented label="Smallest marks" value={fine ? "fine" : "coarse"} options={[{ value: "coarse", label: `Every 1 ${unit}` }, { value: "fine", label: `Every 0.1 ${unit}` }]} onChange={(v) => change(() => setFine(v === "fine"))} />
          <Slider label={tool === "ruler" ? "Move the object's edge" : "Pour liquid"} value={value} min={0.3} max={9.7} step={0.001} onChange={(v) => change(() => setValue(v))} format={(v) => (reveal ? `${v.toFixed(3)} ${unit} (true)` : "hidden")} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => change(() => setValue(Math.round((0.5 + Math.random() * 9) * 1000) / 1000))}><Shuffle aria-hidden className="size-4" /> New object</Button>
            <Button variant="secondary" size="sm" aria-pressed={reveal} onClick={() => setReveal((x) => !x)}>{reveal ? "Hide answer" : "Show answer"}</Button>
          </div>
          <form className="space-y-1" onSubmit={(e) => { e.preventDefault(); setChecked(judgeReading(input, value, div)); }}>
            <label htmlFor={inputId} className="text-sm font-semibold">Your reading ({unit})</label>
            <div className="flex gap-2">
              <input id={inputId} inputMode="decimal" autoComplete="off" value={input} onChange={(e) => { setInput(e.target.value); setChecked(null); }} className="h-10 min-w-0 flex-1 rounded-md border border-line bg-surface px-3" placeholder={fine ? "e.g. 4.37" : "e.g. 4.4"} />
              <Button type="submit">Check</Button>
            </div>
            {checked && <p aria-live="polite" className={cx("text-sm font-semibold", checked.ok ? "text-success" : "text-danger")}>{checked.msg}</p>}
          </form>
        </>
      }
      readouts={[
        { label: "Correct reading", value: reveal ? `${r.text} ${unit}` : "hidden", emphasis: true },
        { label: "Significant figures", value: reveal ? r.sig : "?" },
        { label: "Certain digits + estimate", value: reveal ? <span>{certain}<span className="text-chem underline">{last}</span></span> : `${r.decimals} decimal place${r.decimals === 1 ? "" : "s"}` },
        { label: "Uncertainty", value: `± ${r.uncertainty.toFixed(r.decimals)} ${unit}` },
      ]}
      assumptions={[
        "Rule: record every digit you are sure of plus one estimated digit, a tenth of the smallest division. Marks every 1 cm → read to 0.1 cm; marks every 0.1 cm → read to 0.01 cm.",
        "For liquids, read the bottom of the meniscus at eye level.",
        "Your reading is accepted if it has the right number of decimal places and is within two units of the estimated digit, since estimates differ slightly between people.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Significant figures calculator
// ---------------------------------------------------------------------------

function Digits({ value, label }: { value: string; label: string }) {
  const d = sigDigits(value);
  if (!d) return <p className="text-sm text-danger">"{value}" is not a number.</p>;
  const p = parseMeasured(value)!;
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-muted">{label}: {countSigFigs(value)} significant figure{countSigFigs(value) === 1 ? "" : "s"}, {decimalPlaces(value) >= 0 ? `${decimalPlaces(value)} decimal place${decimalPlaces(value) === 1 ? "" : "s"}` : `precise to the ${10 ** -decimalPlaces(value)}s`}</p>
      <div className="flex flex-wrap items-end gap-1">
        {p.neg && <span className="font-display text-2xl">−</span>}
        {d.map((x, i) => (
          <span key={i} title={x.why} className={cx("grid min-w-7 place-items-center rounded-md border-2 px-1 font-display text-xl font-bold tabular-nums sm:min-w-8 sm:py-1 sm:text-2xl", x.sig === null ? "border-transparent" : x.sig ? "border-chem bg-chem-soft text-ink" : "border-dashed border-line text-muted")}>
            {x.ch}
          </span>
        ))}
        {p.exp !== 0 && <span className="font-display text-xl"> × 10<sup>{p.exp}</sup></span>}
      </div>
      <ul className="mt-1 hidden space-y-0.5 text-xs text-muted sm:block">
        {[...new Set(d.filter((x) => x.sig !== null && x.ch === "0").map((x) => `${x.sig ? "Counts" : "Doesn't count"}: ${x.why}`))].map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}

export function SigFigCalculator({ params }: SimProps) {
  const a0 = typeof params?.a === "string" ? params.a : "50.0";
  const b0 = typeof params?.b === "string" ? params.b : "13.6";
  const op0 = (["multiply", "divide", "add", "subtract"].includes(String(params?.op)) ? params?.op : "divide") as Op;
  const [a, setA] = useState(a0);
  const [b, setB] = useState(b0);
  const [op, setOp] = useState<Op>(op0);
  const ida = useId(), idb = useId();
  const valid = sigDigits(a) && sigDigits(b);
  const res = valid ? combine(a, b, op) : null;
  const sym = { multiply: "×", divide: "÷", add: "+", subtract: "−" }[op];
  const bad = res && !Number.isFinite(res.raw);
  return (
    <SimShell
      subject="chemistry"
      title="Significant figures in calculations"
      onReset={() => { setA(a0); setB(b0); setOp(op0); }}
      visual={
        <div className="space-y-2 p-3 sm:space-y-4 sm:p-6" aria-live="polite">
          <Digits value={a} label="First" />
          <p className="font-display text-xl font-bold leading-none" aria-label={op}>{sym}</p>
          <Digits value={b} label="Second" />
          <div className="flex flex-wrap items-end gap-x-6 gap-y-1 border-t border-line pt-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Calculator shows</p>
              <p className="break-all font-display text-lg tabular-nums text-muted line-through decoration-1">{res && !bad ? String(Number(res.raw.toPrecision(12))) : "—"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted">Report</p>
              <p className="font-display text-2xl font-bold tabular-nums sm:text-3xl">{res && !bad ? res.rounded : "—"}</p>
            </div>
          </div>
          {res && !bad && <p className="text-sm">{res.rule}</p>}
          {bad && <p className="text-sm text-danger">Can't divide by zero.</p>}
          <p className="flex flex-wrap gap-3 text-xs text-muted"><span><span className="mr-1 inline-block size-3 rounded-sm border-2 border-chem bg-chem-soft align-middle" />significant</span><span><span className="mr-1 inline-block size-3 rounded-sm border-2 border-dashed border-line align-middle" />not significant</span></p>
        </div>
      }
      controls={
        <>
          <div>
            <label htmlFor={ida} className="text-sm font-semibold">First measurement</label>
            <input id={ida} inputMode="decimal" autoComplete="off" value={a} onChange={(e) => setA(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3" />
          </div>
          <Segmented label="Operation" value={op} options={[{ value: "multiply", label: "×" }, { value: "divide", label: "÷" }, { value: "add", label: "+" }, { value: "subtract", label: "−" }]} onChange={setOp} />
          <div>
            <label htmlFor={idb} className="text-sm font-semibold">Second measurement</label>
            <input id={idb} inputMode="decimal" autoComplete="off" value={b} onChange={(e) => setB(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3" />
          </div>
          <p className="text-xs text-muted">Type numbers like 0.00450, 1200, 1.20e3 or 2.50 x 10^4.</p>
        </>
      }
      readouts={[
        { label: "Sig figs (1st, 2nd)", value: valid ? `${countSigFigs(a)}, ${countSigFigs(b)}` : "—" },
        { label: "Decimal places (1st, 2nd)", value: valid ? `${decimalPlaces(a)}, ${decimalPlaces(b)}` : "—" },
        { label: "Reported answer", value: res && !bad ? res.rounded : "—", emphasis: true },
        { label: "Answer's sig figs", value: res && !bad ? (op === "multiply" || op === "divide" ? res.limit : countSigFigs(res.rounded)) : "—" },
      ]}
      assumptions={[
        "Nonzero digits and zeros between them always count; leading zeros never count; trailing zeros count only when there is a decimal point (so 1200 has 2, 1200. or 1.200 × 10³ has 4).",
        "Multiplying or dividing: the answer keeps as many significant figures as the measurement with the fewest. Adding or subtracting: it keeps the fewest decimal places.",
        "Exact numbers (counted objects, defined conversions such as 1000 mL = 1 L) have unlimited significant figures and never limit an answer; round only at the end of a calculation.",
      ]}
    />
  );
}
