// Group m2: reasoning and proof. Conditional statements on Euler diagrams,
// testing conjectures against counterexamples, and proofs in two-column,
// flow and paragraph formats tied to a live figure.

import { useId, useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { AngleArc, DEG, Select, str, Svg } from "./m2-common";

// ---------------------------------------------------------------------------
// Conditional statements
// ---------------------------------------------------------------------------

type Ex = { name: string; p: boolean; q: boolean; r?: boolean };
type Stmt = { P: string; Q: string; R?: string; layout: "subset" | "equal" | "superset" | "chain"; examples: Ex[] };
export const STATEMENTS: Record<string, Stmt> = {
  square: { P: "a figure is a square", Q: "it is a rectangle", layout: "subset", examples: [{ name: "3×3 square", p: true, q: true }, { name: "2×5 rectangle", p: false, q: true }, { name: "rhombus", p: false, q: false }, { name: "kite", p: false, q: false }] },
  acute: { P: "an angle measures 30°", Q: "it is acute", layout: "subset", examples: [{ name: "30°", p: true, q: true }, { name: "45°", p: false, q: true }, { name: "90°", p: false, q: false }, { name: "120°", p: false, q: false }] },
  square25: { P: "x² = 25", Q: "x = 5", layout: "superset", examples: [{ name: "x = 5", p: true, q: true }, { name: "x = −5", p: true, q: false }, { name: "x = 3", p: false, q: false }, { name: "x = 0", p: false, q: false }] },
  vertical: { P: "two angles are vertical", Q: "they are congruent", layout: "subset", examples: [{ name: "vertical 40°, 40°", p: true, q: true }, { name: "60° in two triangles", p: false, q: true }, { name: "linear pair 70°, 110°", p: false, q: false }] },
  equilateral: { P: "a triangle has three congruent sides", Q: "it has three congruent angles", layout: "equal", examples: [{ name: "equilateral", p: true, q: true }, { name: "50-50-80 isosceles", p: false, q: false }, { name: "scalene", p: false, q: false }] },
  rain: { P: "it rains", Q: "the game is canceled", R: "we go to the movies", layout: "chain", examples: [{ name: "rainy Saturday", p: true, q: true, r: true }, { name: "field repairs", p: false, q: true, r: true }, { name: "sunny game day", p: false, q: false, r: false }] },
};
export type Form = "conditional" | "converse" | "inverse" | "contrapositive";

/** Hypothesis and conclusion tests for each form of "if P then Q". */
export function formParts(form: Form) {
  const H: Record<Form, (e: Ex) => boolean> = { conditional: (e) => e.p, converse: (e) => e.q, inverse: (e) => !e.p, contrapositive: (e) => !e.q };
  const C: Record<Form, (e: Ex) => boolean> = { conditional: (e) => e.q, converse: (e) => e.p, inverse: (e) => !e.q, contrapositive: (e) => !e.p };
  return { hyp: H[form], concl: C[form] };
}
/** True when no example satisfies the hypothesis but not the conclusion. */
export function formTrue(examples: Ex[], form: Form) {
  const { hyp, concl } = formParts(form);
  return !examples.some((e) => hyp(e) && !concl(e));
}

export function ConditionalVenn({ params }: SimProps) {
  const init = { s: str(params, "statement", "square", Object.keys(STATEMENTS) as string[]), form: str(params, "form", "conditional", ["conditional", "converse", "inverse", "contrapositive"] as const) as Form };
  const [s, setS] = useState(init.s);
  const [form, setForm] = useState<Form>(init.form);
  const maskId = `m2-not-${useId().replace(/:/g, "")}`;
  const st = STATEMENTS[s];
  const chain = st.layout === "chain";
  const { hyp, concl } = formParts(form);
  const counter = chain ? undefined : st.examples.find((e) => hyp(e) && !concl(e));
  const truth = chain ? true : !counter;
  const W = 480, H = 360;
  // circle geometry: big circle and small circle (or one circle when equal)
  const big = { cx: 240, cy: 190, r: 150 }, small = { cx: 240, cy: 215, r: 72 }, mid = { cx: 240, cy: 205, r: 110 }, tiny = { cx: 240, cy: 225, r: 50 };
  const Pc = st.layout === "superset" ? big : st.layout === "equal" ? mid : chain ? tiny : small;
  const Qc = st.layout === "superset" ? small : st.layout === "equal" ? mid : chain ? mid : big;
  const Rc = big;
  const slots: Record<string, [number, number][]> = {
    inner: [[240, 215], [205, 245], [275, 245]],
    ring: [[160, 120], [320, 120], [240, 80]],
    out: [[70, 50], [410, 50], [70, 330], [410, 330]],
  };
  const used: Record<string, number> = { inner: 0, ring: 0, out: 0, ring2: 0 };
  const place = (e: Ex): [number, number] => {
    let region = "out";
    if (st.layout === "equal") region = e.p ? "inner" : "out";
    else if (chain) region = e.p ? "inner" : e.q ? "ring" : e.r ? "ring2" : "out";
    else if (e.p && e.q) region = "inner";
    else if (e.p || e.q) region = "ring";
    if (region === "ring2") return [[110, 200], [370, 200]][used.ring2++ % 2] as [number, number];
    if (chain && region === "ring") return [[240, 140], [180, 160]][used.ring++ % 2] as [number, number];
    return slots[region][used[region]++ % slots[region].length];
  };
  const placed = st.examples.map((e) => ({ e, at: place(e) }));
  const formText: Record<Form, string> = {
    conditional: `If ${st.P}, then ${st.Q}.`,
    converse: `If ${st.Q}, then ${st.P}.`,
    inverse: `If not (${st.P}), then not (${st.Q}).`,
    contrapositive: `If not (${st.Q}), then not (${st.P}).`,
  };
  const hypSet = form === "conditional" || form === "inverse" ? Pc : Qc;
  const negated = form === "inverse" || form === "contrapositive";
  const sentence = chain ? `If ${st.P}, then ${st.Q}. If ${st.Q}, then ${st.R}. So: if ${st.P}, then ${st.R}.` : formText[form];
  return (
    <SimShell
      subject="mathematics"
      title="Conditional statements"
      onReset={() => { setS(init.s); setForm(init.form); }}
      visual={
        <Svg W={W} H={H} label={`Euler diagram. ${sentence} ${chain ? "Valid by the Law of Syllogism." : truth ? "True." : `False; counterexample: ${counter?.name}.`}`}>
          <defs>
            <mask id={maskId}>
              <rect x={0} y={0} width={W} height={H} fill="white" />
              <circle cx={hypSet.cx} cy={hypSet.cy} r={hypSet.r} fill="black" />
            </mask>
          </defs>
          <rect x={8} y={8} width={W - 16} height={H - 16} rx={12} fill="none" stroke="var(--muted)" strokeWidth={1.5} />
          {!chain && (negated
            ? <rect x={8} y={8} width={W - 16} height={H - 16} rx={12} fill="var(--chem)" fillOpacity={0.14} mask={`url(#${maskId})`} />
            : <circle cx={hypSet.cx} cy={hypSet.cy} r={hypSet.r} fill="var(--chem)" fillOpacity={0.16} />)}
          {chain && <circle cx={Rc.cx} cy={Rc.cy} r={Rc.r} fill="var(--physics)" fillOpacity={0.1} stroke="var(--physics)" strokeWidth={2.5} />}
          <circle cx={Qc.cx} cy={Qc.cy} r={Qc.r} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          {st.layout !== "equal" && <circle cx={Pc.cx} cy={Pc.cy} r={Pc.r} fill="none" stroke="var(--math)" strokeWidth={2.5} />}
          <text x={Pc.cx} y={Pc.cy - Pc.r + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">{st.layout === "equal" ? "P and Q" : "P"}</text>
          {st.layout !== "equal" && <text x={Qc.cx} y={Qc.cy - Qc.r + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--physics)">Q</text>}
          {chain && <text x={Rc.cx} y={Rc.cy - Rc.r + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--physics)">R</text>}
          {placed.map(({ e, at }) => {
            const bad = counter === e;
            return (
              <g key={e.name}>
                <circle cx={at[0]} cy={at[1]} r={bad ? 8 : 6} fill={bad ? "var(--danger)" : "var(--ink)"} />
                <text x={at[0]} y={at[1] + 20} textAnchor="middle" fontSize="12" fontWeight={bad ? 700 : 500} fill={bad ? "var(--danger)" : "var(--ink)"}>{e.name}</text>
              </g>
            );
          })}
        </Svg>
      }
      controls={
        <>
          <Select label="Statement" value={s} onChange={(v) => { setS(v); if (v === "rain") setForm("conditional"); }} options={[
            { value: "square", label: "Squares and rectangles" }, { value: "acute", label: "A 30° angle" }, { value: "square25", label: "x² = 25" },
            { value: "vertical", label: "Vertical angles" }, { value: "equilateral", label: "Equilateral (biconditional)" }, { value: "rain", label: "Chain: Law of Syllogism" },
          ]} />
          {!chain && <Segmented label="Form" value={form} onChange={setForm} options={[{ value: "conditional", label: "If p, q" }, { value: "converse", label: "Converse" }, { value: "inverse", label: "Inverse" }, { value: "contrapositive", label: "Contrapos." }]} />}
          <p className="rounded-lg bg-math-soft px-3 py-2 text-sm font-semibold">{sentence}</p>
          <p className="text-sm text-muted">{chain ? "P sits inside Q, which sits inside R. Anything in P must be in R." : "The shaded region is the hypothesis. A red dot is in the hypothesis but not the conclusion: a counterexample."}</p>
        </>
      }
      readouts={chain ? [
        { label: "Law of Detachment", value: "It rains ⇒ game canceled", emphasis: true },
        { label: "Law of Syllogism", value: "P ⇒ Q, Q ⇒ R gives P ⇒ R", emphasis: true },
      ] : [
        { label: "Truth value", value: truth ? "True" : "False", emphasis: true },
        { label: "Counterexample", value: counter?.name ?? "none", emphasis: !truth },
        { label: "Conditional ≡ contrapositive", value: formTrue(st.examples, "conditional") ? "both true" : "both false" },
        { label: "Converse ≡ inverse", value: formTrue(st.examples, "converse") ? "both true" : "both false" },
        { label: "Biconditional?", value: formTrue(st.examples, "conditional") && formTrue(st.examples, "converse") ? "Yes: P if and only if Q" : "No" },
      ]}
      assumptions={[
        "A conditional is false only when the hypothesis is true and the conclusion is false; one counterexample is enough.",
        "The examples shown are a small sample chosen to include a counterexample whenever one exists.",
        "A statement and its contrapositive always share a truth value, and so do the converse and the inverse.",
        "Law of Detachment: if p → q is true and p is true, then q is true. Law of Syllogism: if p → q and q → r, then p → r.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Testing conjectures
// ---------------------------------------------------------------------------

export const choose = (n: number, k: number) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
/** Regions inside a circle cut by all chords between n points in general position. */
export const circleRegions = (n: number) => choose(n, 4) + choose(n, 2) + 1;
export const isPrime = (n: number) => { if (n < 2) return false; for (let f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
export const eulerPoly = (n: number) => n * n + n + 41;
export const smallestFactor = (n: number) => { for (let f = 2; f * f <= n; f++) if (n % f === 0) return f; return n; };

type Conj = "circle" | "euler" | "odds";
export function ConjectureTester({ params }: SimProps) {
  const init = { mode: str(params, "mode", "circle", ["circle", "euler", "odds"] as const) as Conj, n: num(params, "n", 4, 0, 45) };
  const [mode, setMode] = useState<Conj>(init.mode);
  const [nRaw, setN] = useState(init.n);
  const W = 480, H = 380;
  const range = mode === "circle" ? [1, 8] : mode === "euler" ? [0, 45] : [1, 10];
  const n = Math.min(range[1], Math.max(range[0], nRaw));
  let visual: ReactNode, readouts: { label: string; value: ReactNode; emphasis?: boolean }[], conj: string, label: string;
  if (mode === "circle") {
    const offs = [0, 0.9, 1.7, 2.9, 3.6, 4.4, 5.3, 5.9];
    const pts = offs.slice(0, n).map((a) => ({ x: 170 + 140 * Math.cos(a - 1.3), y: 190 + 140 * Math.sin(a - 1.3) }));
    const reg = circleRegions(n), guess = 2 ** (n - 1);
    conj = "Conjecture: n points give 2ⁿ⁻¹ regions.";
    label = `${n} points on a circle joined by every chord make ${reg} regions; the doubling pattern predicts ${guess}.`;
    visual = (
      <Svg W={W} H={H} label={label}>
        <circle cx={170} cy={190} r={140} fill="var(--math)" fillOpacity={0.06} stroke="var(--ink)" strokeWidth={2} />
        {pts.flatMap((p, i) => pts.slice(i + 1).map((q, j) => <line key={`${i}-${j}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--math)" strokeWidth={1.8} />))}
        {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={5} fill="var(--ink)" />)}
        <g fontSize="12" fill="var(--ink)">
          <text x={335} y={40} fontWeight="700">n</text><text x={370} y={40} fontWeight="700">regions</text><text x={430} y={40} fontWeight="700">2ⁿ⁻¹</text>
          {Array.from({ length: 8 }, (_, i) => i + 1).map((k) => (
            <g key={k} opacity={k <= n ? 1 : 0.35}>
              <text x={335} y={40 + k * 30}>{k}</text>
              <text x={380} y={40 + k * 30} fontWeight={k === n ? 700 : 400}>{circleRegions(k)}</text>
              <text x={435} y={40 + k * 30} fill={circleRegions(k) !== 2 ** (k - 1) ? "var(--danger)" : "var(--ink)"} fontWeight={circleRegions(k) !== 2 ** (k - 1) ? 700 : 400}>{2 ** (k - 1)}</text>
            </g>
          ))}
        </g>
      </Svg>
    );
    readouts = [
      { label: "Regions counted", value: reg, emphasis: true },
      { label: "Pattern predicts 2ⁿ⁻¹", value: guess, emphasis: true },
      { label: "Conjecture at this n", value: reg === guess ? "Holds" : "Fails: counterexample" },
      { label: "Exact count", value: `C(n,4) + C(n,2) + 1` },
    ];
  } else if (mode === "euler") {
    const v = eulerPoly(n), pr = isPrime(v);
    conj = "Conjecture: n² + n + 41 is prime for every whole number n.";
    label = `For n = ${n}, n squared plus n plus 41 is ${v}, which is ${pr ? "prime" : `composite (divisible by ${smallestFactor(v)})`}.`;
    visual = (
      <Svg W={W} H={H} label={label}>
        {Array.from({ length: 46 }, (_, k) => {
          const col = k % 8, row = Math.floor(k / 8);
          const p = isPrime(eulerPoly(k));
          return (
            <g key={k} opacity={k <= n ? 1 : 0.3}>
              <rect x={14 + col * 57} y={14 + row * 60} width={52} height={54} rx={8} fill={p ? "var(--success)" : "var(--danger)"} fillOpacity={k === n ? 0.45 : 0.18} stroke={k === n ? "var(--ink)" : "transparent"} strokeWidth={2} />
              <text x={40 + col * 57} y={36 + row * 60} textAnchor="middle" fontSize="11" fill="var(--muted)">n={k}</text>
              <text x={40 + col * 57} y={56 + row * 60} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{eulerPoly(k)}</text>
            </g>
          );
        })}
      </Svg>
    );
    readouts = [
      { label: "n² + n + 41", value: v, emphasis: true },
      { label: "Prime?", value: pr ? "Yes" : `No: ${smallestFactor(v)} × ${v / smallestFactor(v)}`, emphasis: true },
      { label: "Primes so far", value: `${Array.from({ length: n + 1 }, (_, k) => isPrime(eulerPoly(k))).filter(Boolean).length} of ${n + 1}` },
      { label: "First counterexample", value: "n = 40 (1681 = 41²)" },
    ];
  } else {
    const sum = n * n;
    conj = "Conjecture: 1 + 3 + 5 + … + (2n − 1) = n².";
    label = `The first ${n} odd numbers add to ${sum}, an ${n} by ${n} square of dots built from L-shaped layers.`;
    const cell = Math.min(32, 300 / n);
    const cols = ["var(--math)", "var(--physics)", "var(--chem)"];
    visual = (
      <Svg W={W} H={H} label={label}>
        {Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
          const layer = Math.max(i, j);
          return <circle key={`${i}-${j}`} cx={90 + (j + 0.5) * cell} cy={40 + (i + 0.5) * cell} r={cell * 0.36} fill={cols[layer % 3]} />;
        }))}
        {Array.from({ length: n }, (_, k) => <text key={k} x={90 + n * cell + 12} y={40 + (k + 0.5) * cell + 4} fontSize="12" fill={cols[k % 3]} fontWeight="700">+{2 * k + 1}</text>)}
      </Svg>
    );
    readouts = [
      { label: "Sum of first n odds", value: Array.from({ length: n }, (_, k) => 2 * k + 1).reduce((a, b) => a + b, 0), emphasis: true },
      { label: "n²", value: sum, emphasis: true },
      { label: "Conjecture", value: "Holds for every n tried" },
      { label: "Why (deductive)", value: "Each L adds 2k + 1 = (k + 1)² − k²" },
    ];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Testing conjectures"
      onReset={() => { setMode(init.mode); setN(init.n); }}
      visual={visual}
      controls={
        <>
          <Segmented label="Pattern" value={mode} onChange={(m) => { setMode(m); setN(m === "euler" ? 0 : m === "circle" ? 1 : 1); }} options={[{ value: "circle", label: "Circle regions" }, { value: "euler", label: "n² + n + 41" }, { value: "odds", label: "Odd sums" }]} />
          <Slider label="n" value={n} min={range[0]} max={range[1]} step={1} onChange={setN} />
          <p className="rounded-lg bg-math-soft px-3 py-2 text-sm font-semibold">{conj}</p>
          <p className="text-sm text-muted">Inductive reasoning finds a pattern from cases; one counterexample disproves it, and only a deductive argument proves it for every n.</p>
        </>
      }
      readouts={readouts}
      assumptions={[
        "Circle points are placed so that no three chords meet at one interior point; then the region count is C(n, 4) + C(n, 2) + 1.",
        "The doubling pattern holds for n = 1 to 5 and first fails at n = 6 (31 regions, not 32).",
        "n² + n + 41 gives primes for n = 0 to 39; n = 40 gives 41², and n = 41 gives 41 · 43.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Proofs tied to a live figure
// ---------------------------------------------------------------------------

type Step = { s: string; r: string; from: number[] };
type Theorem = "vertical" | "supplements" | "segments";

/** Statements (LaTeX, with the current numbers) and reasons for each proof. */
export function proofSteps(thm: Theorem, a: number, b: number): Step[] {
  if (thm === "vertical") return [
    { s: `\\angle 1, \\angle 2 \\text{ and } \\angle 2, \\angle 3 \\text{ are linear pairs}`, r: "Given (lines intersect)", from: [] },
    { s: `m\\angle 1 + m\\angle 2 = 180^\\circ\\ (${a} + ${180 - a})`, r: "Linear Pair Postulate", from: [0] },
    { s: `m\\angle 2 + m\\angle 3 = 180^\\circ\\ (${180 - a} + ${a})`, r: "Linear Pair Postulate", from: [0] },
    { s: `m\\angle 1 + m\\angle 2 = m\\angle 2 + m\\angle 3`, r: "Substitution (or Transitive) Property", from: [1, 2] },
    { s: `m\\angle 1 = m\\angle 3\\ (${a}^\\circ = ${a}^\\circ)`, r: "Subtraction Property of Equality", from: [3] },
  ];
  if (thm === "supplements") return [
    { s: `\\angle 1, \\angle 2 \\text{ supplementary};\\ \\angle 3, \\angle 4 \\text{ supplementary};\\ \\angle 2 \\cong \\angle 4`, r: "Given", from: [] },
    { s: `m\\angle 1 + m\\angle 2 = 180^\\circ,\\ m\\angle 3 + m\\angle 4 = 180^\\circ`, r: "Definition of supplementary angles", from: [0] },
    { s: `m\\angle 2 = m\\angle 4 = ${a}^\\circ`, r: "Definition of congruent angles", from: [0] },
    { s: `m\\angle 1 + m\\angle 2 = m\\angle 3 + m\\angle 2`, r: "Substitution Property", from: [1, 2] },
    { s: `m\\angle 1 = m\\angle 3 = ${180 - a}^\\circ`, r: "Subtraction Property of Equality", from: [3] },
  ];
  return [
    { s: `AB = CD = ${a}`, r: "Given", from: [] },
    { s: `AB + BC = BC + CD\\ (${a} + ${b} = ${b} + ${a})`, r: "Addition Property of Equality", from: [0] },
    { s: `AB + BC = AC,\\ BC + CD = BD`, r: "Segment Addition Postulate", from: [] },
    { s: `AC = BD = ${a + b}`, r: "Substitution Property", from: [1, 2] },
  ];
}

export function ProofFigure({ params }: SimProps) {
  const init = {
    thm: str(params, "theorem", "vertical", ["vertical", "supplements", "segments"] as const) as Theorem,
    format: str(params, "format", "two-column", ["two-column", "flow", "paragraph"] as const),
    a: num(params, "a", 60, 1, 179), b: num(params, "b", 3, 1, 6),
  };
  const [thm, setThm] = useState<Theorem>(init.thm);
  const [format, setFormat] = useState(init.format);
  const [aRaw, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const steps0 = proofSteps(thm, 1, 1).length;
  const [shown, setShown] = useState(params?.complete === true ? 99 : 1);
  const a = thm === "segments" ? Math.max(1, Math.min(6, Math.round(aRaw > 6 ? 3 : aRaw))) : Math.max(10, Math.min(170, aRaw));
  const steps = proofSteps(thm, a, b);
  const k = Math.min(shown, steps.length);
  const W = 480, H = 230;
  let fig: ReactNode, goal: string;
  if (thm === "vertical") {
    goal = "Prove: ∠1 ≅ ∠3 (vertical angles are congruent)";
    const O = { x: 240, y: 115 }, L = 170;
    const p = { x: O.x + L * Math.cos(a * DEG), y: O.y - L * Math.sin(a * DEG) };
    fig = (
      <>
        <line x1={O.x - L} y1={O.y} x2={O.x + L} y2={O.y} stroke="var(--ink)" strokeWidth={3} />
        <line x1={2 * O.x - p.x} y1={2 * O.y - p.y} x2={p.x} y2={p.y} stroke="var(--ink)" strokeWidth={3} />
        <AngleArc cx={O.x} cy={O.y} r={40} from={0} to={a * DEG} color="var(--math)" label={`∠1 ${a}°`} labelR={68} />
        <AngleArc cx={O.x} cy={O.y} r={30} from={a * DEG} to={Math.PI} color="var(--muted)" label={`∠2 ${180 - a}°`} labelR={56} />
        <AngleArc cx={O.x} cy={O.y} r={40} from={Math.PI} to={Math.PI + a * DEG} color="var(--physics)" label={`∠3 ${a}°`} labelR={68} />
      </>
    );
  } else if (thm === "supplements") {
    goal = "Prove: ∠1 ≅ ∠3 (supplements of congruent angles are congruent)";
    const pair = (cx: number, n1: string, n2: string, c: string) => {
      const L = 100, p = { x: cx + L * Math.cos((180 - a) * DEG), y: 170 - L * Math.sin((180 - a) * DEG) };
      return (
        <g>
          <line x1={cx - L} y1={170} x2={cx + L} y2={170} stroke="var(--ink)" strokeWidth={3} />
          <line x1={cx} y1={170} x2={p.x} y2={p.y} stroke="var(--ink)" strokeWidth={3} />
          <AngleArc cx={cx} cy={170} r={34} from={0} to={(180 - a) * DEG} color={c} label={`${n1} ${180 - a}°`} labelR={60} />
          <AngleArc cx={cx} cy={170} r={24} from={(180 - a) * DEG} to={Math.PI} color="var(--muted)" label={`${n2} ${a}°`} labelR={50} />
        </g>
      );
    };
    fig = <>{pair(125, "∠1", "∠2", "var(--math)")}{pair(355, "∠3", "∠4", "var(--physics)")}</>;
  } else {
    goal = "Given AB = CD. Prove: AC = BD";
    const u = 34, x0 = 240 - ((2 * a + b) * u) / 2;
    const xs = [x0, x0 + a * u, x0 + (a + b) * u, x0 + (2 * a + b) * u];
    fig = (
      <>
        <line x1={20} x2={460} y1={110} y2={110} stroke="var(--ink)" strokeWidth={2} />
        <line x1={xs[0]} x2={xs[2]} y1={70} y2={70} stroke="var(--math)" strokeWidth={5} />
        <text x={(xs[0] + xs[2]) / 2} y={60} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">AC = {a + b}</text>
        <line x1={xs[1]} x2={xs[3]} y1={150} y2={150} stroke="var(--physics)" strokeWidth={5} />
        <text x={(xs[1] + xs[3]) / 2} y={172} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--physics)">BD = {a + b}</text>
        {xs.map((x, i) => <g key={i}><circle cx={x} cy={110} r={5} fill="var(--ink)" /><text x={x} y={98} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{"ABCD"[i]}</text></g>)}
        <text x={(xs[0] + xs[1]) / 2} y={128} textAnchor="middle" fontSize="12" fill="var(--ink)">{a}</text>
        <text x={(xs[1] + xs[2]) / 2} y={128} textAnchor="middle" fontSize="12" fill="var(--ink)">{b}</text>
        <text x={(xs[2] + xs[3]) / 2} y={128} textAnchor="middle" fontSize="12" fill="var(--ink)">{a}</text>
      </>
    );
  }
  const vis = steps.slice(0, k);
  const proof =
    format === "two-column" ? (
      <table className="w-full table-fixed border-collapse text-sm">
        <thead><tr className="text-left text-xs text-muted"><th className="w-8 p-1">#</th><th className="p-1">Statement</th><th className="p-1">Reason</th></tr></thead>
        <tbody>{vis.map((st, i) => <tr key={i} className="border-t border-line align-top"><td className="p-1 font-semibold">{i + 1}</td><td className="min-w-0 p-1"><Tex fit latex={st.s} /></td><td className="p-1">{st.r}</td></tr>)}</tbody>
      </table>
    ) : format === "flow" ? (
      <ol className="space-y-2">
        {vis.map((st, i) => (
          <li key={i} className="rounded-lg border-2 border-math/40 bg-surface p-2 text-sm">
            <div className="min-w-0"><Tex fit latex={st.s} /></div>
            <div className="mt-1 text-xs text-muted">{st.r}{st.from.length > 0 && ` ← from box ${st.from.map((f) => f + 1).join(" and ")}`}</div>
          </li>
        ))}
      </ol>
    ) : (
      <p className="text-sm leading-relaxed">
        {vis.map((st, i) => <span key={i}>{i === 0 ? "We are given that " : i === vis.length - 1 && k === steps.length ? "Therefore " : "Then "}<Tex fit latex={st.s} /> by the {st.r.charAt(0).toLowerCase() + st.r.slice(1)}. </span>)}
      </p>
    );
  return (
    <SimShell
      subject="mathematics"
      title="Building a proof"
      onReset={() => { setThm(init.thm); setFormat(init.format); setA(init.a); setB(init.b); setShown(1); }}
      visual={
        <div className="p-3">
          <p className="mb-1 text-sm font-semibold">{goal}</p>
          <Svg W={W} H={H} label={`Figure for the proof. ${goal}.`}>{fig}</Svg>
          <div className="mt-2 rounded-lg bg-surface/80 p-2" aria-live="polite">{proof}</div>
        </div>
      }
      controls={
        <>
          <Select label="Theorem" value={thm} onChange={(t) => { setThm(t); setShown(1); if (t === "segments") setA(3); else setA(60); }} options={[{ value: "vertical", label: "Vertical Angles Theorem" }, { value: "supplements", label: "Congruent Supplements Theorem" }, { value: "segments", label: "Segments: AB = CD ⇒ AC = BD" }]} />
          <Segmented label="Format" value={format} onChange={setFormat} options={[{ value: "two-column", label: "Two-column" }, { value: "flow", label: "Flow" }, { value: "paragraph", label: "Paragraph" }]} />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setShown(Math.min(steps0, k + 1))} disabled={k >= steps.length}>Next step</Button>
            <Button size="sm" variant="secondary" onClick={() => setShown(steps.length)} disabled={k >= steps.length}>Show all</Button>
          </div>
          {thm === "segments"
            ? <><Slider label="AB = CD" value={a} min={1} max={6} step={1} onChange={setA} /><Slider label="BC" value={b} min={1} max={6} step={1} onChange={setB} /></>
            : <Slider label={thm === "vertical" ? "m∠1" : "m∠2 = m∠4"} value={a} min={10} max={170} step={1} unit="°" onChange={setA} />}
          <p className="text-sm text-muted">Change the figure: the numbers change but every step and reason stays valid. That is what makes it a proof.</p>
        </>
      }
      readouts={[
        { label: "Steps shown", value: `${k} of ${steps.length}`, emphasis: true },
        { label: "Proved?", value: k === steps.length ? "Yes" : "Not yet" },
        ...(thm === "segments" ? [{ label: "AC, BD", value: `${a + b}, ${a + b}` }] : [{ label: "∠1, ∠3", value: thm === "vertical" ? `${a}°, ${a}°` : `${fmt(180 - a, 0)}°, ${fmt(180 - a, 0)}°` }]),
      ]}
      assumptions={[
        "Every statement needs a reason: a given, a definition, a postulate, a property of equality, or a theorem already proved.",
        "Two-column, flow and paragraph proofs contain the same logic; only the layout differs. Flow boxes list the earlier boxes they depend on.",
        "Numbers in brackets show the current figure; the proof itself never depends on them.",
      ]}
    />
  );
}
