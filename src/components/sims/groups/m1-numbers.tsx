// Group m1, number sense: real-number sets, fraction-to-decimal long division,
// decimal operations, integer multiplication, percents and scale drawings.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Choice, clampN, EqBox, gcd, Note, str } from "./m1-common";

// ---------------------------------------------------------------------------
// Real number sets
// ---------------------------------------------------------------------------

type SetKey = "N" | "W" | "Z" | "Q" | "I";
export const REALS: { id: string; txt: string; tex: string; v: number; sets: string[]; why: string }[] = [
  { id: "7", txt: "7", tex: "7", v: 7, sets: ["N", "W", "Z", "Q"], why: "A counting number; it can be written 7/1." },
  { id: "0", txt: "0", tex: "0", v: 0, sets: ["W", "Z", "Q"], why: "Whole but not natural: the natural numbers start at 1." },
  { id: "-4", txt: "−4", tex: "-4", v: -4, sets: ["Z", "Q"], why: "A negative integer; it equals −4/1." },
  { id: "-9/3", txt: "−9/3", tex: "-\\tfrac{9}{3}", v: -3, sets: ["Z", "Q"], why: "Simplify first: −9/3 = −3, an integer." },
  { id: "sqrt16", txt: "√16", tex: "\\sqrt{16}", v: 4, sets: ["N", "W", "Z", "Q"], why: "√16 = 4 because 4² = 16: a perfect square." },
  { id: "2/3", txt: "2/3", tex: "\\tfrac{2}{3}", v: 2 / 3, sets: ["Q"], why: "A ratio of integers; its decimal 0.666… repeats." },
  { id: "-1.25", txt: "−1.25", tex: "-1.25", v: -1.25, sets: ["Q"], why: "A terminating decimal: −1.25 = −5/4." },
  { id: "0.36rep", txt: "0.3636…", tex: "0.\\overline{36}", v: 4 / 11, sets: ["Q"], why: "A repeating decimal: 0.3636… = 36/99 = 4/11." },
  { id: "sqrt2", txt: "√2", tex: "\\sqrt{2}", v: Math.SQRT2, sets: ["I"], why: "2 is not a perfect square, so √2 ≈ 1.414 never ends or repeats." },
  { id: "-sqrt5", txt: "−√5", tex: "-\\sqrt{5}", v: -Math.sqrt(5), sets: ["I"], why: "√5 is between 2 and 3 (4 < 5 < 9) and is irrational." },
  { id: "pi", txt: "π", tex: "\\pi", v: Math.PI, sets: ["I"], why: "π ≈ 3.14159… never ends or repeats; 22/7 is only an approximation." },
  { id: "0.1010010001", txt: "0.10100…", tex: "0.1010010001\\ldots", v: 0.1010010001, sets: ["I"], why: "The pattern grows (one more 0 each time), so no block repeats." },
];
const SET_NAMES: Record<SetKey, string> = { N: "Natural", W: "Whole", Z: "Integer", Q: "Rational", I: "Irrational" };

/** The innermost set a number belongs to. */
export function smallestSet(sets: readonly string[]): SetKey {
  for (const k of ["N", "W", "Z", "Q", "I"] as SetKey[]) if (sets.includes(k)) return k;
  return "I";
}

export function RealNumberSets({ params }: SimProps) {
  const ids = REALS.map((r) => r.id);
  const init = str(params, "value", "sqrt2", ids);
  const [id, setId] = useState<string>(init);
  const cur = REALS.find((r) => r.id === id) ?? REALS[0];
  const inner = smallestSet(cur.sets);
  const W = 480, H = 330;
  const boxes: Record<SetKey, { x: number; y: number; w: number; h: number; dot: [number, number]; color: string }> = {
    Q: { x: 18, y: 36, w: 304, h: 186, dot: [282, 110], color: "var(--math)" },
    Z: { x: 28, y: 62, w: 216, h: 152, dot: [212, 130], color: "var(--physics)" },
    W: { x: 38, y: 88, w: 140, h: 118, dot: [152, 150], color: "var(--chem)" },
    N: { x: 48, y: 114, w: 76, h: 84, dot: [86, 166], color: "var(--success)" },
    I: { x: 332, y: 36, w: 132, h: 186, dot: [398, 130], color: "var(--warning)" },
  };
  const sx = scale(-5, 5, 30, W - 30);
  const ly = 280;
  const sorted = [...REALS].sort((a, b) => a.v - b.v);
  const lo = Math.floor(cur.v), hi = Math.ceil(cur.v);
  return (
    <SimShell
      subject="mathematics"
      title="Sorting real numbers"
      onReset={() => setId(init)}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${cur.txt} is ${cur.sets.map((s) => SET_NAMES[s as SetKey]).join(", ")}; it is about ${fmt(cur.v, 3)} on the number line.`} className="block h-auto w-full">
          <rect x={8} y={8} width={W - 16} height={224} rx={12} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
          <text x={18} y={26} fontSize="14" fontWeight="700" fill="var(--ink)">ℝ Real numbers</text>
          {(["Q", "Z", "W", "N", "I"] as SetKey[]).map((k) => {
            const b = boxes[k];
            const on = cur.sets.includes(k);
            return (
              <g key={k}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill={b.color} fillOpacity={on ? 0.2 : 0.04} stroke={b.color} strokeWidth={on ? 3 : 1.5} />
                <text x={b.x + 8} y={b.y + 18} fontSize="13" fontWeight="700" fill="var(--ink)">{k === "Q" ? "ℚ Rational" : k === "Z" ? "ℤ Integers" : k === "W" ? "Whole" : k === "N" ? "Natural" : "Irrational"}</text>
              </g>
            );
          })}
          <circle cx={boxes[inner].dot[0]} cy={boxes[inner].dot[1]} r={9} fill="var(--ink)" />
          <text x={boxes[inner].dot[0]} y={boxes[inner].dot[1] + 28} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ink)">{cur.txt}</text>
          {/* number line */}
          <line x1={sx(-5) - 6} x2={sx(5) + 6} y1={ly} y2={ly} stroke="var(--muted)" strokeWidth={2} />
          {Array.from({ length: 11 }, (_, i) => i - 5).map((v) => (
            <g key={v}>
              <line x1={sx(v)} x2={sx(v)} y1={ly - 6} y2={ly + 6} stroke="var(--muted)" />
              <text x={sx(v)} y={ly + 22} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}</text>
            </g>
          ))}
          {REALS.map((r) => <circle key={r.id} cx={sx(r.v)} cy={ly} r={3.5} fill="var(--muted)" />)}
          {cur.sets.includes("I") && <rect x={sx(lo)} y={ly - 5} width={sx(hi) - sx(lo)} height={10} fill="var(--warning)" fillOpacity={0.3} />}
          <circle cx={sx(cur.v)} cy={ly} r={7} fill="var(--math)" stroke="var(--surface)" strokeWidth={2} />
          <text x={sx(cur.v)} y={ly - 14} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--math)">{cur.txt}</text>
        </svg>
      }
      controls={
        <>
          <Choice label="Number" value={id} onChange={setId} options={REALS.map((r) => ({ value: r.id, label: r.txt }))} />
          <EqBox><Tex latex={`${cur.tex} \\approx ${fmt(cur.v, 4)}`} /></EqBox>
          <Note>{cur.why}</Note>
          <Note>Least to greatest: {sorted.map((r) => r.txt).join(" < ")}</Note>
        </>
      }
      readouts={[
        { label: "Smallest set", value: SET_NAMES[inner], emphasis: true },
        { label: "Belongs to", value: cur.sets.includes("I") ? "Irrational, Real" : [...cur.sets.map((s) => SET_NAMES[s as SetKey]), "Real"].join(", ") },
        { label: "Decimal", value: cur.sets.includes("I") ? "Never ends or repeats" : Number.isInteger(cur.v) ? "Whole number" : cur.id === "2/3" || cur.id === "0.36rep" ? "Repeats" : "Terminates" },
        { label: "Between", value: Number.isInteger(cur.v) ? `It is ${cur.v}` : `${lo} and ${hi}` },
      ]}
      assumptions={[
        "Natural ⊂ Whole ⊂ Integers ⊂ Rational ⊂ Real. Each inner set sits inside every set around it.",
        "Rational and irrational numbers do not overlap; together they make up all the real numbers.",
        "Simplify before classifying: √16 = 4 and −9/3 = −3 are integers.",
        "Decimal values of irrational numbers are rounded approximations.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Fraction to decimal by long division
// ---------------------------------------------------------------------------

export function decimalExpansion(n: number, d: number, maxDigits = 60) {
  const intPart = Math.floor(n / d);
  let r = n % d;
  const digits: number[] = [];
  const rems: number[] = [];
  const seen = new Map<number, number>();
  while (r !== 0 && !seen.has(r) && digits.length < maxDigits) {
    seen.set(r, digits.length);
    rems.push(r);
    r *= 10;
    digits.push(Math.floor(r / d));
    r %= d;
  }
  const cycleStart = r === 0 ? -1 : seen.get(r) ?? -1;
  return { intPart, digits, rems, cycleStart, cycleLen: cycleStart >= 0 ? digits.length - cycleStart : 0, terminates: r === 0 };
}

/** True when n/d terminates: the reduced denominator has no prime factors but 2 and 5. */
export function terminates(n: number, d: number) {
  let q = d / gcd(n, d);
  while (q % 2 === 0) q /= 2;
  while (q % 5 === 0) q /= 5;
  return q === 1;
}

export function factorize(n: number) {
  const out: number[] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) while (m % p === 0) { out.push(p); m /= p; }
  if (m > 1) out.push(m);
  return out;
}

export function DecimalExpansion({ params }: SimProps) {
  const init = { n: num(params, "n", 1, 1, 60), d: num(params, "d", 7, 2, 40) };
  const [n, setN] = useState(init.n);
  const [d, setD] = useState(init.d);
  const e = decimalExpansion(n, d);
  const [shown, setShown] = useState(60);
  const k = Math.min(shown, e.digits.length);
  const g = gcd(n, d);
  const W = 480;
  const per = 16, bw = 27;
  const rows = Math.max(1, Math.ceil(e.digits.length / per));
  const top = 18;
  const cy = top + rows * 62 + 120, R = 92;
  const H = cy + R + 26;
  const pt = (r: number) => [W / 2 + R * Math.sin((2 * Math.PI * r) / d), cy - R * Math.cos((2 * Math.PI * r) / d)];
  const nonrep = e.cycleStart >= 0 ? e.digits.slice(0, e.cycleStart).join("") : e.digits.join("");
  const rep = e.cycleStart >= 0 ? e.digits.slice(e.cycleStart).join("") : "";
  const decTex = `${e.intPart}${e.digits.length ? "." : ""}${nonrep}${rep ? `\\overline{${rep}}` : ""}`;
  const shownRems = e.rems.slice(0, k);
  return (
    <SimShell
      subject="mathematics"
      title="Fraction to decimal"
      onReset={() => { setN(init.n); setD(init.d); setShown(60); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${n}/${d} = ${e.intPart}.${e.digits.join("")}${rep ? ` with ${rep} repeating` : ""}. Remainders: ${e.rems.join(", ")}.`} className="block h-auto w-full">
          <text x={8} y={12} fontSize="12" fill="var(--muted)">Each step: remainder × 10, divide by {d}. Digit on top, new remainder below.</text>
          {e.digits.slice(0, k).map((dg, i) => {
            const x = 16 + (i % per) * bw, y = top + 8 + Math.floor(i / per) * 62;
            const inCycle = e.cycleStart >= 0 && i >= e.cycleStart;
            const nextRem = i + 1 < e.rems.length ? e.rems[i + 1] : e.terminates ? 0 : e.rems[e.cycleStart];
            return (
              <g key={i}>
                <rect x={x} y={y} width={bw - 3} height={28} rx={4} fill={inCycle ? "var(--math)" : "var(--sunken)"} fillOpacity={inCycle ? 0.25 : 1} stroke={inCycle ? "var(--math)" : "var(--line)"} />
                <text x={x + (bw - 3) / 2} y={y + 20} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ink)">{dg}</text>
                <text x={x + (bw - 3) / 2} y={y + 46} textAnchor="middle" fontSize="12" fill={nextRem === 0 ? "var(--success)" : "var(--muted)"}>r{nextRem}</text>
              </g>
            );
          })}
          <text x={W / 2} y={cy - R - 22} textAnchor="middle" fontSize="12" fill="var(--muted)">Possible remainders 0 to {d - 1}: once one repeats, the digits repeat</text>
          <circle cx={W / 2} cy={cy} r={R} fill="none" stroke="var(--line)" />
          {shownRems.length > 1 && <path d={shownRems.map((r, i) => `${i ? "L" : "M"}${pt(r)[0].toFixed(1)},${pt(r)[1].toFixed(1)}`).join("") + (k === e.digits.length && e.cycleStart >= 0 ? `L${pt(e.rems[e.cycleStart])[0].toFixed(1)},${pt(e.rems[e.cycleStart])[1].toFixed(1)}` : "")} fill="none" stroke="var(--math)" strokeWidth={2} />}
          {Array.from({ length: d }, (_, r) => {
            const [x, y] = pt(r);
            const hit = shownRems.includes(r);
            return (
              <g key={r}>
                <circle cx={x} cy={y} r={hit ? 6 : 3.5} fill={r === 0 ? "var(--success)" : hit ? "var(--math)" : "var(--muted)"} />
                {d <= 20 && <text x={W / 2 + (R + 16) * Math.sin((2 * Math.PI * r) / d)} y={cy - (R + 16) * Math.cos((2 * Math.PI * r) / d) + 4} textAnchor="middle" fontSize="11" fill="var(--muted)">{r}</text>}
              </g>
            );
          })}
        </svg>
      }
      controls={
        <>
          <EqBox><Tex latex={`\\frac{${n}}{${d}} = ${decTex}${e.digits.length >= 60 && e.cycleStart < 0 ? "\\ldots" : ""}`} /></EqBox>
          <Slider label="Numerator" value={n} min={1} max={60} step={1} onChange={setN} />
          <Slider label="Denominator" value={d} min={2} max={40} step={1} onChange={setD} />
          <Slider label="Division steps shown" value={Math.min(shown, Math.max(1, e.digits.length))} min={1} max={Math.max(1, e.digits.length)} step={1} onChange={setShown} disabled={e.digits.length <= 1} />
          <Note>Reduced denominator {d / g} = {factorize(d / g).join(" × ") || "1"}. {terminates(n, d) ? "Only 2s and 5s, so the decimal terminates." : "It has a prime factor other than 2 and 5, so the decimal repeats."}</Note>
        </>
      }
      readouts={[
        { label: "Decimal", value: <Tex latex={decTex} />, emphasis: true },
        { label: "Type", value: e.terminates ? `Terminates (${e.digits.length} digits)` : "Repeats" },
        { label: "Repeating block", value: e.cycleLen ? `${e.cycleLen} digit${e.cycleLen > 1 ? "s" : ""}` : "None" },
        { label: "Simplest form", value: <Tex latex={g === 1 ? `\\tfrac{${n}}{${d}}` : `\\tfrac{${n / g}}{${d / g}}`} /> },
      ]}
      assumptions={[
        "Long division: multiply the remainder by 10, divide by the denominator, write the digit, keep the new remainder.",
        "A remainder of 0 ends the decimal. Otherwise only d − 1 nonzero remainders exist, so one must repeat within d − 1 steps, and from then on the digits repeat.",
        "In lowest terms, the decimal terminates exactly when the denominator's only prime factors are 2 and 5.",
        "At most 60 digits are computed; every fraction here repeats or ends well before that.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Decimal operations: place value, area model, division by scaling
// ---------------------------------------------------------------------------

type DOp = "add" | "subtract" | "multiply" | "divide";
const DRANGE: Record<DOp, [number, number, number, number, number]> = {
  add: [0, 20, 0, 20, 0.01], subtract: [0, 20, 0, 20, 0.01], multiply: [0.1, 2, 0.1, 2, 0.1], divide: [0.1, 6, 0.1, 2, 0.1],
};
/** Exact decimal arithmetic on hundredths (add, subtract) or tenths (multiply, divide). */
export function decimalOp(op: DOp, a: number, b: number) {
  if (op === "add") return (Math.round(a * 100) + Math.round(b * 100)) / 100;
  if (op === "subtract") return (Math.round(a * 100) - Math.round(b * 100)) / 100;
  if (op === "multiply") return (Math.round(a * 10) * Math.round(b * 10)) / 100;
  return Math.round(b * 10) === 0 ? NaN : Math.round(a * 10) / Math.round(b * 10);
}
const placeDigits = (v: number) => {
  const c = Math.round(Math.abs(v) * 100);
  return [Math.floor(c / 1000) % 10, Math.floor(c / 100) % 10, Math.floor(c / 10) % 10, c % 10];
};

export function DecimalOps({ params }: SimProps) {
  const initOp = str<DOp>(params, "op", "multiply", ["add", "subtract", "multiply", "divide"]);
  const r0 = DRANGE[initOp];
  const init = { a: num(params, "a", initOp === "multiply" ? 1.3 : initOp === "divide" ? 4.5 : 12.5, r0[0], r0[1]), b: num(params, "b", initOp === "multiply" ? 0.6 : initOp === "divide" ? 1.5 : 3.75, r0[2], r0[3]) };
  const [op, setOpRaw] = useState<DOp>(initOp);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const rg = DRANGE[op];
  const setOp = (o: DOp) => {
    const r = DRANGE[o];
    setOpRaw(o);
    setA((v) => Number(clampN(Math.round(v / r[4]) * r[4], r[0], r[1]).toFixed(2)));
    setB((v) => Number(clampN(Math.round(v / r[4]) * r[4], r[2], r[3]).toFixed(2)));
  };
  const res = decimalOp(op, a, b);
  const W = 480;
  let H = 300;
  let fig: ReactNode;
  if (op === "add" || op === "subtract") {
    H = 250;
    const cols = ["Tens", "Ones", "Tenths", "Hundredths"];
    const cx = (i: number) => 120 + i * 80 + (i >= 2 ? 20 : 0);
    const row = (v: number, y: number, color: string, sign?: string) => (
      <g>
        {sign && <text x={60} y={y} fontSize="26" fontWeight="700" fill="var(--ink)">{sign}</text>}
        {placeDigits(v).map((dg, i) => <text key={i} x={cx(i)} y={y} textAnchor="middle" fontSize="28" fontWeight="700" fill={color}>{dg}</text>)}
        <text x={(cx(1) + cx(2)) / 2} y={y} textAnchor="middle" fontSize="28" fontWeight="700" fill="var(--ink)">.</text>
      </g>
    );
    fig = (
      <>
        {cols.map((c, i) => (
          <g key={c}>
            <rect x={cx(i) - 36} y={20} width={72} height={200} rx={8} fill={i >= 2 ? "var(--math)" : "var(--physics)"} fillOpacity={0.08} />
            <text x={cx(i)} y={38} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--muted)">{c}</text>
          </g>
        ))}
        <line x1={(cx(1) + cx(2)) / 2} x2={(cx(1) + cx(2)) / 2} y1={20} y2={220} stroke="var(--ink)" strokeDasharray="4 4" />
        {row(a, 90, "var(--math)")}
        {row(b, 140, "var(--chem)", op === "add" ? "+" : "−")}
        <line x1={70} x2={420} y1={156} y2={156} stroke="var(--ink)" strokeWidth={2} />
        {row(res, 200, "var(--ink)", res < 0 ? "−" : undefined)}
      </>
    );
  } else if (op === "multiply") {
    H = 360;
    const u = 160, x0 = 60, y0 = 20;
    const A = Math.round(a * 10), B = Math.round(b * 10);
    fig = (
      <>
        {Array.from({ length: 21 }, (_, i) => (
          <g key={i}>
            <line x1={x0 + (i * u) / 10} x2={x0 + (i * u) / 10} y1={y0} y2={y0 + 2 * u} stroke="var(--line)" strokeWidth={i % 10 === 0 ? 2 : 0.75} />
            <line y1={y0 + (i * u) / 10} y2={y0 + (i * u) / 10} x1={x0} x2={x0 + 2 * u} stroke="var(--line)" strokeWidth={i % 10 === 0 ? 2 : 0.75} />
          </g>
        ))}
        <rect x={x0} y={y0} width={(A * u) / 10} height={(B * u) / 10} fill="var(--math)" fillOpacity={0.35} stroke="var(--math)" strokeWidth={2.5} />
        <text x={x0 + (A * u) / 20} y={y0 + (B * u) / 10 + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">{fmt(a, 1)}</text>
        <text x={x0 - 8} y={y0 + (B * u) / 20 + 4} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--math)">{fmt(b, 1)}</text>
        <text x={x0 + 2 * u + 10} y={y0 + u / 2} fontSize="12" fill="var(--muted)">1 whole</text>
        <text x={x0 + 2 * u + 10} y={y0 + u / 2 + 16} fontSize="12" fill="var(--muted)">= 100 small</text>
        <text x={x0 + 2 * u + 10} y={y0 + u / 2 + 32} fontSize="12" fill="var(--muted)">squares</text>
        <text x={x0} y={y0 + 2 * u + 18} fontSize="13" fill="var(--ink)">{A} × {B} = {A * B} hundredths = {fmt(res, 2)}</text>
      </>
    );
  } else {
    H = 210;
    const max = 6, sx = scale(0, max, 30, W - 20);
    const q = res;
    const whole = Math.floor(q + 1e-9);
    fig = (
      <>
        <rect x={sx(0)} y={40} width={sx(a) - sx(0)} height={34} rx={4} fill="var(--math)" fillOpacity={0.25} stroke="var(--math)" strokeWidth={2} />
        <text x={sx(0)} y={32} fontSize="13" fontWeight="700" fill="var(--math)">dividend {fmt(a, 1)}</text>
        {Array.from({ length: Math.ceil(q - 1e-9) }, (_, i) => {
          const w = Math.min(b, a - i * b);
          return <rect key={i} x={sx(i * b)} y={96} width={Math.max(0, sx(w) - sx(0)) - 2} height={34} rx={4} fill={i < whole ? "var(--chem)" : "var(--warning)"} fillOpacity={0.35} stroke={i < whole ? "var(--chem)" : "var(--warning)"} />;
        })}
        <text x={sx(0)} y={150} fontSize="13" fontWeight="700" fill="var(--chem)">groups of {fmt(b, 1)}: {fmt(q, 3)} of them fit</text>
        {Array.from({ length: max + 1 }, (_, i) => (
          <g key={i}><line x1={sx(i)} x2={sx(i)} y1={176} y2={184} stroke="var(--muted)" /><text x={sx(i)} y={200} textAnchor="middle" fontSize="12" fill="var(--muted)">{i}</text></g>
        ))}
        <line x1={sx(0)} x2={sx(max)} y1={180} y2={180} stroke="var(--muted)" />
      </>
    );
  }
  const dp = (v: number) => (String(v).split(".")[1] ?? "").length;
  return (
    <SimShell
      subject="mathematics"
      title="Decimal operations"
      onReset={() => { setOpRaw(initOp); setA(init.a); setB(init.b); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmt(a)} ${op === "add" ? "plus" : op === "subtract" ? "minus" : op === "multiply" ? "times" : "divided by"} ${fmt(b)} equals ${fmt(res, 4)}`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Operation" value={op} onChange={setOp} options={[{ value: "add", label: "+" }, { value: "subtract", label: "−" }, { value: "multiply", label: "×" }, { value: "divide", label: "÷" }]} />
          <Slider label="First number" value={a} min={rg[0]} max={rg[1]} step={rg[4]} onChange={setA} />
          <Slider label="Second number" value={b} min={rg[2]} max={rg[3]} step={rg[4]} onChange={setB} />
          <EqBox><Tex latex={`${fmt(a)} ${op === "add" ? "+" : op === "subtract" ? "-" : op === "multiply" ? "\\times" : "\\div"} ${fmt(b)} = ${fmt(res, 4)}`} /></EqBox>
          {op === "multiply" && <Note>{fmt(a, 1)} has {dp(a)} decimal place{dp(a) === 1 ? "" : "s"} and {fmt(b, 1)} has {dp(b)}, so the product has {dp(a) + dp(b)} (before dropping end zeros): each tenth × tenth is a hundredth.</Note>}
          {op === "divide" && <Note>Multiply both by 10 so the divisor is whole: <Tex latex={`${fmt(a, 1)} \\div ${fmt(b, 1)} = ${fmt(a * 10, 0)} \\div ${fmt(b * 10, 0)}`} />. The quotient does not change.</Note>}
          {(op === "add" || op === "subtract") && <Note>Line up the decimal points so tenths add to tenths and hundredths to hundredths.</Note>}
        </>
      }
      readouts={[
        { label: "Result", value: fmt(res, 4), emphasis: true },
        { label: "Estimate", value: op === "add" ? fmt(Math.round(a) + Math.round(b), 0) : op === "subtract" ? fmt(Math.round(a) - Math.round(b), 0) : op === "multiply" ? `≈ ${fmt(Math.round(a * 2) / 2 * (Math.round(b * 2) / 2), 2)}` : `≈ ${fmt(Math.round(a) / Math.max(0.5, Math.round(b * 2) / 2), 1)}` },
        { label: "First number", value: fmt(a) },
        { label: "Second number", value: fmt(b) },
      ]}
      assumptions={[
        "Values are exact decimals: sums use hundredths, and products and quotients use tenths.",
        "Area model: a 1 × 1 square split into 100 small squares, each 0.1 × 0.1 = 0.01.",
        "Division: the bar shows how many groups of the divisor fit in the dividend; an orange piece is a partial group.",
        "Estimates round each number first, to check that the answer is reasonable.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Integer multiplication and division on a number line
// ---------------------------------------------------------------------------

export function IntegerMultiply({ params }: SimProps) {
  const initOp = str<"multiply" | "divide">(params, "op", "multiply", ["multiply", "divide"]);
  const init = { a: num(params, "a", -3, -6, 6), b: num(params, "b", 4, -6, 6), p: num(params, "p", -12, -36, 36) };
  const [op, setOp] = useState(initOp);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [p, setP] = useState(init.p);
  const W = 480, H = 300;
  const sx = scale(-36, 36, 20, W - 20);
  const ly = 150;
  const jumps: { from: number; to: number; ghost: boolean }[] = [];
  let result: number;
  if (op === "multiply") {
    result = a * b;
    for (let i = 0; i < Math.abs(a); i++) jumps.push({ from: i * b, to: (i + 1) * b, ghost: a < 0 });
    if (a < 0) for (let i = 0; i < Math.abs(a); i++) jumps.push({ from: -i * b, to: -(i + 1) * b, ghost: false });
  } else {
    result = b === 0 ? NaN : p / b;
    if (b !== 0) {
      const step = result >= 0 ? b : -b;
      const n = Math.abs(result);
      for (let i = 0; i < Math.ceil(n - 1e-9); i++) jumps.push({ from: i * step, to: Math.min(i + 1, n) * step, ghost: false });
    }
  }
  const arc = (f: number, t: number, lift: number) => `M${sx(f)},${ly - 4} Q${(sx(f) + sx(t)) / 2},${ly - lift} ${sx(t)},${ly - 4}`;
  const pattern = [3, 2, 1, 0, -1, -2, -3];
  return (
    <SimShell
      subject="mathematics"
      title="Multiplying and dividing integers"
      onReset={() => { setOp(initOp); setA(init.a); setB(init.b); setP(init.p); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={op === "multiply" ? `${a} times ${b} equals ${result}: ${Math.abs(a)} jumps of ${b}${a < 0 ? ", then take the opposite" : ""}.` : b === 0 ? `${p} divided by 0 is undefined.` : `${p} divided by ${b} equals ${fmt(result)}.`} className="block h-auto w-full">
          <line x1={sx(-36) - 6} x2={sx(36) + 6} y1={ly} y2={ly} stroke="var(--muted)" strokeWidth={2} />
          {Array.from({ length: 73 }, (_, i) => i - 36).map((v) => (
            <g key={v}>
              <line x1={sx(v)} x2={sx(v)} y1={ly - (v % 6 === 0 ? 7 : 3)} y2={ly + (v % 6 === 0 ? 7 : 3)} stroke="var(--muted)" strokeWidth={v === 0 ? 2.5 : 1} />
              {v % 6 === 0 && <text x={sx(v)} y={ly + 22} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}</text>}
            </g>
          ))}
          {jumps.map((j, i) => <path key={i} d={arc(j.from, j.to, j.ghost ? 40 : 70)} fill="none" stroke={j.ghost ? "var(--muted)" : "var(--math)"} strokeWidth={j.ghost ? 1.5 : 2.5} strokeDasharray={j.ghost ? "4 4" : undefined} />)}
          <circle cx={sx(0)} cy={ly} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
          {Number.isFinite(result) && <circle cx={sx(op === "multiply" ? result : p)} cy={ly} r={7} fill="var(--math)" />}
          {op === "multiply" && a < 0 && b !== 0 && <text x={sx((Math.abs(a) * b) / 2)} y={ly + 42} textAnchor="middle" fontSize="12" fill="var(--muted)">dashed: {Math.abs(a)} × {b} = {Math.abs(a) * b}; the opposite is {result}</text>}
          {op === "divide" && b === 0 && <text x={W / 2} y={60} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--danger)">Jumps of 0 never reach {p}: undefined</text>}
          {op === "multiply" ? (
            <g>
              <text x={W / 2} y={208} textAnchor="middle" fontSize="12" fill="var(--muted)">Pattern: lower the first factor by 1, the product changes by {b >= 0 ? "−" : "+"}{Math.abs(b)}</text>
              {pattern.map((m, i) => (
                <g key={m}>
                  <rect x={22 + i * 64} y={218} width={58} height={56} rx={6} fill={m === a ? "var(--math)" : "var(--sunken)"} fillOpacity={m === a ? 0.25 : 1} />
                  <text x={51 + i * 64} y={240} textAnchor="middle" fontSize="13" fill="var(--ink)">{m}×{b < 0 ? `(${b})` : b}</text>
                  <text x={51 + i * 64} y={262} textAnchor="middle" fontSize="16" fontWeight="700" fill={m * b < 0 ? "var(--danger)" : "var(--ink)"}>{m * b}</text>
                </g>
              ))}
            </g>
          ) : (
            <text x={W / 2} y={230} textAnchor="middle" fontSize="13" fill="var(--muted)">{b === 0 ? "No number times 0 gives a nonzero result." : `Check: ${fmt(result)} × ${b < 0 ? `(${b})` : b} = ${p}`}</text>
          )}
        </svg>
      }
      controls={
        <>
          <Segmented label="Operation" value={op} onChange={setOp} options={[{ value: "multiply", label: "Multiply" }, { value: "divide", label: "Divide" }]} />
          {op === "multiply" ? (
            <>
              <Slider label="First factor (number of jumps)" value={a} min={-6} max={6} step={1} onChange={setA} />
              <Slider label="Second factor (jump size)" value={b} min={-6} max={6} step={1} onChange={setB} />
              <EqBox><Tex latex={`(${a}) \\times (${b}) = ${result}`} /></EqBox>
              <Note>A negative first factor means "the opposite of" that many jumps, so the arrows flip across 0.</Note>
            </>
          ) : (
            <>
              <Slider label="Dividend" value={p} min={-36} max={36} step={1} onChange={setP} />
              <Slider label="Divisor (jump size)" value={b} min={-6} max={6} step={1} onChange={setB} />
              <EqBox><Tex latex={b === 0 ? `${p} \\div 0 \\text{ is undefined}` : `(${p}) \\div (${b}) = ${fmt(result, 3)}`} /></EqBox>
            </>
          )}
        </>
      }
      readouts={[
        { label: "Result", value: Number.isFinite(result) ? fmt(result, 3) : "Undefined", emphasis: true },
        { label: "Sign rule", value: op === "multiply" ? (a === 0 || b === 0 ? "Zero" : (a < 0) === (b < 0) ? "Same signs → +" : "Different signs → −") : b === 0 ? "Divide by 0" : p === 0 ? "Zero" : (p < 0) === (b < 0) ? "Same signs → +" : "Different signs → −" },
        { label: "Size", value: op === "multiply" ? `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(a * b)}` : b === 0 ? "—" : fmt(Math.abs(result), 3) },
        { label: "Jumps drawn", value: jumps.filter((j) => !j.ghost).length },
      ]}
      assumptions={[
        "a × b is drawn as |a| jumps of size b from 0. A negative a takes the opposite, reflecting the jumps across 0.",
        "The pattern row shows why (−) × (−) = (+): each time the first factor drops by 1, the product changes by the same amount, so the pattern continues past 0.",
        "Division asks how many jumps of the divisor reach the dividend. Since a ÷ b = q means q × b = a, the sign rules match multiplication.",
        "Division by 0 is undefined: no number times 0 gives a nonzero number.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Percent bar
// ---------------------------------------------------------------------------

type PUnknown = "part" | "whole" | "percent" | "change";
export function successive(original: number, p1: number, p2: number) {
  const m1 = 1 + p1 / 100, m2 = 1 + p2 / 100;
  const after1 = original * m1, after2 = after1 * m2;
  return { m1, m2, after1, after2, net: (m1 * m2 - 1) * 100 };
}

export function PercentBar({ params }: SimProps) {
  const initU = str<PUnknown>(params, "find", "part", ["part", "whole", "percent", "change"]);
  const init = { whole: num(params, "whole", 80, 1, 500), pct: num(params, "pct", 25, 0, 200), part: num(params, "part", 30, 0, 500), p1: num(params, "p1", 20, -90, 100), p2: num(params, "p2", -20, -90, 100) };
  const [u, setU] = useState(initU);
  const [whole, setWhole] = useState(init.whole);
  const [pct, setPct] = useState(init.pct);
  const [part, setPart] = useState(init.part);
  const [p1, setP1] = useState(init.p1);
  const [p2, setP2] = useState(init.p2);
  const W = 480;
  const wv = u === "whole" ? (pct > 0 ? part / (pct / 100) : NaN) : whole;
  const pv = u === "percent" ? (whole > 0 ? (part / whole) * 100 : NaN) : pct;
  const partv = u === "part" ? (whole * pct) / 100 : part;
  const s = successive(whole, p1, p2);
  let fig: ReactNode;
  let H = 220;
  if (u !== "change") {
    const maxP = Math.max(100, Number.isFinite(pv) ? pv : 0) * 1.05;
    const sx = scale(0, maxP, 20, W - 20);
    const ok = Number.isFinite(wv) && Number.isFinite(pv);
    fig = (
      <>
        <text x={20} y={28} fontSize="13" fontWeight="700" fill="var(--ink)">Amount</text>
        <rect x={sx(0)} y={40} width={sx(100) - sx(0)} height={44} rx={6} fill="var(--sunken)" stroke="var(--ink)" strokeWidth={1.5} />
        {ok && <rect x={sx(0)} y={40} width={sx(pv) - sx(0)} height={44} rx={6} fill="var(--math)" fillOpacity={0.4} stroke="var(--math)" strokeWidth={2} />}
        <text x={sx(100)} y={102} textAnchor="end" fontSize="13" fill="var(--ink)">whole = {fmt(wv)}</text>
        {ok && <text x={sx(pv / 2)} y={68} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">part = {fmt(partv)}</text>}
        <text x={20} y={140} fontSize="13" fontWeight="700" fill="var(--ink)">Percent</text>
        <line x1={sx(0)} x2={sx(maxP)} y1={170} y2={170} stroke="var(--muted)" strokeWidth={2} />
        {Array.from({ length: Math.floor(maxP / 10) + 1 }, (_, i) => i * 10).map((v) => (
          <g key={v}>
            <line x1={sx(v)} x2={sx(v)} y1={164} y2={176} stroke="var(--muted)" strokeWidth={v % 50 === 0 ? 2 : 1} />
            {v % (maxP > 150 ? 50 : 20) === 0 && <text x={sx(v)} y={194} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}%</text>}
            {ok && v % (maxP > 150 ? 50 : 20) === 0 && <text x={sx(v)} y={124} textAnchor="middle" fontSize="11" fill="var(--muted)">{fmt((wv * v) / 100, 1)}</text>}
          </g>
        ))}
        {ok && <circle cx={sx(pv)} cy={170} r={7} fill="var(--math)" />}
        {ok && <line x1={sx(pv)} x2={sx(pv)} y1={84} y2={164} stroke="var(--math)" strokeDasharray="4 4" />}
      </>
    );
  } else {
    H = 250;
    const vals = [whole, s.after1, s.after2];
    const sx = scale(0, Math.max(...vals) * 1.1, 110, W - 20);
    fig = (
      <>
        {vals.map((v, i) => (
          <g key={i}>
            <text x={10} y={48 + i * 70} fontSize="13" fontWeight="700" fill="var(--ink)">{["Original", "After 1st", "After 2nd"][i]}</text>
            <rect x={sx(0)} y={28 + i * 70} width={Math.max(0, sx(v) - sx(0))} height={34} rx={5} fill={i === 0 ? "var(--muted)" : i === 1 ? "var(--math)" : "var(--chem)"} fillOpacity={0.35} stroke={i === 0 ? "var(--muted)" : i === 1 ? "var(--math)" : "var(--chem)"} strokeWidth={2} />
            <text x={sx(v) + 6 > W - 70 ? sx(v) - 6 : sx(v) + 6} y={50 + i * 70} textAnchor={sx(v) + 6 > W - 70 ? "end" : "start"} fontSize="14" fontWeight="700" fill="var(--ink)">{fmt(v)}</text>
            {i > 0 && <text x={sx(0)} y={22 + i * 70} fontSize="12" fill="var(--muted)">× {fmt(i === 1 ? s.m1 : s.m2, 3)}</text>}
          </g>
        ))}
        <line x1={sx(whole)} x2={sx(whole)} y1={20} y2={232} stroke="var(--ink)" strokeDasharray="4 4" />
      </>
    );
  }
  return (
    <SimShell
      subject="mathematics"
      title="Percent bar"
      onReset={() => { setU(initU); setWhole(init.whole); setPct(init.pct); setPart(init.part); setP1(init.p1); setP2(init.p2); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={u === "change" ? `${fmt(whole)} changed by ${p1}% then ${p2}% gives ${fmt(s.after2)}, a net change of ${fmt(s.net)}%.` : `${fmt(partv)} is ${fmt(pv)}% of ${fmt(wv)}.`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Find" value={u} onChange={setU} options={[{ value: "part", label: "Part" }, { value: "whole", label: "Whole" }, { value: "percent", label: "Percent" }, { value: "change", label: "Change" }]} />
          {u === "change" ? (
            <>
              <Slider label="Original amount" value={whole} min={1} max={500} step={1} onChange={setWhole} />
              <Slider label="First change" value={p1} min={-90} max={100} step={1} unit="%" onChange={setP1} />
              <Slider label="Second change" value={p2} min={-90} max={100} step={1} unit="%" onChange={setP2} />
              <EqBox><Tex latex={`${fmt(whole)} \\times ${fmt(s.m1, 3)} \\times ${fmt(s.m2, 3)} = ${fmt(s.after2)}`} /></EqBox>
            </>
          ) : (
            <>
              {u !== "whole" && <Slider label="Whole" value={whole} min={1} max={500} step={1} onChange={setWhole} />}
              {u !== "part" && <Slider label="Part" value={part} min={0} max={500} step={1} onChange={setPart} />}
              {u !== "percent" && <Slider label="Percent" value={pct} min={u === "whole" ? 1 : 0} max={200} step={1} unit="%" onChange={setPct} />}
              <EqBox><Tex latex={u === "part" ? `\\text{part} = ${fmt(pct / 100, 2)} \\times ${fmt(whole)} = ${fmt(partv)}` : u === "whole" ? `${fmt(part)} = ${fmt(pct / 100, 2)} \\times w \\Rightarrow w = ${fmt(wv)}` : `${fmt(part)} = p \\times ${fmt(whole)} \\Rightarrow p = ${fmt(pv)}\\%`} /></EqBox>
            </>
          )}
        </>
      }
      readouts={u === "change" ? [
        { label: "Final amount", value: fmt(s.after2), emphasis: true },
        { label: "Net change", value: `${s.net >= 0 ? "+" : ""}${fmt(s.net)}%` },
        { label: "Sum of the percents", value: `${p1 + p2 >= 0 ? "+" : ""}${p1 + p2}%` },
        { label: "Combined multiplier", value: fmt(s.m1 * s.m2, 4) },
      ] : [
        { label: u === "part" ? "Part" : u === "whole" ? "Whole" : "Percent", value: u === "part" ? fmt(partv) : u === "whole" ? fmt(wv) : `${fmt(pv)}%`, emphasis: true },
        { label: "Equation", value: "part = percent × whole" },
        { label: "As a decimal", value: fmt(pv / 100, 4) },
        { label: "Multiplier for +%", value: fmt(1 + pv / 100, 4) },
      ]}
      assumptions={[
        "part = percent × whole, with the percent written as a decimal (25% = 0.25).",
        "A p% increase multiplies by (1 + p/100); a p% decrease multiplies by (1 − p/100). Tax of 8% is × 1.08; 25% off is × 0.75.",
        "Successive changes multiply, so +20% then −20% gives × 1.2 × 0.8 = × 0.96, a 4% loss, not 0%.",
        "The second change acts on the new amount, not the original.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Scale drawing
// ---------------------------------------------------------------------------

export function ScaleDrawing({ params }: SimProps) {
  const init = { s: num(params, "s", 2, 0.5, 10), L: num(params, "length", 12, 1, 60), Wd: num(params, "width", 8, 1, 40) };
  const [s, setS] = useState(init.s);
  const [L, setL] = useState(init.L);
  const [Wd, setWd] = useState(init.Wd);
  const W = 480, H = 330, px = 22, x0 = 10, y0 = 34, pw = 20, ph = 12;
  const dl = L / s, dw = Wd / s;
  const fits = dl <= pw && dw <= ph;
  return (
    <SimShell
      subject="mathematics"
      title="Scale drawing"
      onReset={() => { setS(init.s); setL(init.L); setWd(init.Wd); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scale 1 cm to ${fmt(s)} m. A ${fmt(L)} m by ${fmt(Wd)} m room is drawn ${fmt(dl)} cm by ${fmt(dw)} cm.`} className="block h-auto w-full">
          <text x={x0} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">Paper: 20 cm × 12 cm, 1 square = 1 cm</text>
          <defs><clipPath id="m1-paper"><rect x={x0} y={y0} width={pw * px} height={ph * px} /></clipPath></defs>
          <rect x={x0} y={y0} width={pw * px} height={ph * px} fill="var(--surface)" stroke="var(--ink)" />
          {Array.from({ length: pw + 1 }, (_, i) => <line key={`v${i}`} x1={x0 + i * px} x2={x0 + i * px} y1={y0} y2={y0 + ph * px} stroke="var(--line)" />)}
          {Array.from({ length: ph + 1 }, (_, i) => <line key={`h${i}`} y1={y0 + i * px} y2={y0 + i * px} x1={x0} x2={x0 + pw * px} stroke="var(--line)" />)}
          <g clipPath="url(#m1-paper)">
            <rect x={x0 + px} y={y0 + px} width={dl * px} height={dw * px} fill="var(--math)" fillOpacity={0.25} stroke="var(--math)" strokeWidth={3} />
            <rect x={x0 + px} y={y0 + px} width={px} height={px} fill="var(--chem)" fillOpacity={0.45} />
          </g>
          {fits && <text x={x0 + px + (dl * px) / 2} y={y0 + px + dw * px + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">{fmt(dl)} cm ↔ {fmt(L)} m</text>}
          {fits && <text x={x0 + px + dl * px + 6} y={y0 + px + (dw * px) / 2} fontSize="13" fontWeight="700" fill="var(--math)">{fmt(dw)} cm</text>}
          {!fits && <text x={W / 2} y={y0 + (ph * px) / 2} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--danger)">Too big for the paper: use a smaller scale</text>}
          <text x={x0} y={y0 + ph * px + 22} fontSize="13" fill="var(--chem)">Shaded square: 1 cm² on paper = {fmt(s)} m × {fmt(s)} m = {fmt(s * s)} m² in real life</text>
        </svg>
      }
      controls={
        <>
          <EqBox><Tex latex={`1\\text{ cm} : ${fmt(s)}\\text{ m} \\;=\\; 1 : ${fmt(s * 100, 0)}`} /></EqBox>
          <Slider label="Scale: metres per cm" value={s} min={0.5} max={10} step={0.5} unit="m" onChange={setS} />
          <Slider label="Actual length" value={L} min={1} max={60} step={1} unit="m" onChange={setL} />
          <Slider label="Actual width" value={Wd} min={1} max={40} step={1} unit="m" onChange={setWd} />
          <Note>Lengths shrink by the scale factor; areas shrink by its square.</Note>
        </>
      }
      readouts={[
        { label: "Drawing size", value: `${fmt(dl)} × ${fmt(dw)} cm`, emphasis: true },
        { label: "Actual area", value: `${fmt(L * Wd)} m²` },
        { label: "Drawing area", value: `${fmt(dl * dw)} cm²` },
        { label: "Area per cm²", value: `${fmt(s * s)} m²` },
      ]}
      assumptions={[
        "Drawing length = actual length ÷ (metres per cm). Actual length = drawing length × (metres per cm).",
        "1 cm : s m is the scale factor 1 : 100s, because 1 m = 100 cm.",
        "Each 1 cm square stands for an s m by s m square, so areas scale by s², not s.",
        "The paper is 20 cm by 12 cm and the drawing starts 1 cm in from the corner.",
      ]}
    />
  );
}
