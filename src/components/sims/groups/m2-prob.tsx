// Group m2: probability. Geometric probability with random darts, tree
// diagrams and area models for conditional probability and independence,
// and permutations versus combinations.

import { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { str, Svg } from "./m2-common";

// ---------------------------------------------------------------------------
// Geometric probability
// ---------------------------------------------------------------------------

type GMode = "segment" | "area" | "wait";
export function geoProbability(mode: GMode, p: { a: number; b: number; r: number; T: number; w: number }) {
  if (mode === "segment") return Math.max(0, p.b - p.a) / 10;
  if (mode === "area") return (Math.PI * p.r * p.r) / 100;
  return Math.min(p.w, p.T) / p.T;
}

export function GeometricProbability({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const init = { mode: str(params, "mode", "area", ["segment", "area", "wait"] as const) as GMode, a: num(params, "a", 3, 0, 10), b: num(params, "b", 7, 0, 10), r: num(params, "r", 3, 0.5, 5), T: num(params, "T", 15, 5, 60), w: num(params, "w", 5, 0, 60) };
  const [mode, setMode] = useState<GMode>(init.mode);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [r, setR] = useState(init.r);
  const [T, setT] = useState(init.T);
  const [w, setW] = useState(init.w);
  const [darts, setDarts] = useState<[number, number][]>([]);
  const [playing, setPlaying] = useState(false);
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const P = geoProbability(mode, { a: lo, b: hi, r, T, w });
  const hit = ([x, y]: [number, number]) => mode === "segment" ? x * 10 >= lo && x * 10 <= hi : mode === "area" ? (x * 10 - 5) ** 2 + (y * 10 - 5) ** 2 <= r * r : x * T <= w;
  const drop = (n: number) => setDarts((d) => [...d, ...Array.from({ length: n }, () => [Math.random(), Math.random()] as [number, number])].slice(-3000));
  useAnimation(playing, () => drop(4));
  const hits = darts.filter(hit).length;
  const clear = () => { setDarts([]); setPlaying(false); };
  const W = 480, H = 360;
  let visual: ReactNode;
  if (mode === "area") {
    const s = 30, ox = 90, oy = 30;
    visual = (
      <Svg W={W} H={H} label={`A 10 by 10 square with a circular target of radius ${r}. Theoretical probability ${fmt(P, 3)}. ${darts.length} darts, ${hits} hits.`}>
        <rect x={ox} y={oy} width={10 * s} height={10 * s} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
        <circle cx={ox + 5 * s} cy={oy + 5 * s} r={r * s} fill="var(--math)" fillOpacity={0.2} stroke="var(--math)" strokeWidth={2} />
        {darts.slice(-1500).map(([x, y], i) => <circle key={i} cx={ox + x * 10 * s} cy={oy + y * 10 * s} r={2.2} fill={hit([x, y]) ? "var(--chem)" : "var(--muted)"} />)}
      </Svg>
    );
  } else {
    const x0 = 40, L = 400, y = 170;
    const tx = (v: number) => x0 + (v / (mode === "segment" ? 10 : T)) * L;
    const t1 = mode === "segment" ? lo : 0, t2 = mode === "segment" ? hi : Math.min(w, T);
    visual = (
      <Svg W={W} H={H} label={mode === "segment" ? `Segment from 0 to 10 with target from ${lo} to ${hi}.` : `Bus every ${T} minutes; waiting ${w} minutes or less has probability ${fmt(P, 3)}.`}>
        <line x1={x0} x2={x0 + L} y1={y} y2={y} stroke="var(--ink)" strokeWidth={3} />
        <line x1={tx(t1)} x2={tx(t2)} y1={y} y2={y} stroke="var(--math)" strokeWidth={10} strokeLinecap="round" />
        {[0, mode === "segment" ? 10 : T].map((v) => <text key={v} x={tx(v)} y={y + 26} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}{mode === "wait" ? " min" : ""}</text>)}
        <text x={(tx(t1) + tx(t2)) / 2} y={y - 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">{mode === "segment" ? `${fmt(t1, 1)} to ${fmt(t2, 1)}` : `wait ≤ ${fmt(Math.min(w, T), 1)} min`}</text>
        {mode === "wait" && <text x={240} y={40} textAnchor="middle" fontSize="13" fill="var(--ink)">You arrive at a random time; the bus comes every {T} minutes.</text>}
        {darts.slice(-600).map(([x, yy], i) => <circle key={i} cx={x0 + x * L} cy={y + 40 + yy * 120} r={2.2} fill={hit([x, yy]) ? "var(--chem)" : "var(--muted)"} />)}
      </Svg>
    );
  }
  return (
    <SimShell
      subject="mathematics"
      title="Geometric probability"
      onReset={() => { setMode(init.mode); setA(init.a); setB(init.b); setR(init.r); setT(init.T); setW(init.w); clear(); }}
      visual={visual}
      controls={
        <>
          <Segmented label="Model" value={mode} onChange={(m) => { setMode(m); clear(); }} options={[{ value: "segment", label: "Length" }, { value: "area", label: "Area" }, { value: "wait", label: "Waiting time" }]} />
          {mode === "segment" && <><Slider label="Target starts at" value={a} min={0} max={10} step={0.5} onChange={(v) => { setA(v); clear(); }} /><Slider label="Target ends at" value={b} min={0} max={10} step={0.5} onChange={(v) => { setB(v); clear(); }} /></>}
          {mode === "area" && <Slider label="Target radius" value={r} min={0.5} max={5} step={0.5} onChange={(v) => { setR(v); clear(); }} />}
          {mode === "wait" && <><Slider label="Time between buses" value={T} min={5} max={60} step={1} unit="min" onChange={(v) => { setT(v); clear(); }} /><Slider label="Longest acceptable wait" value={w} min={0} max={60} step={1} unit="min" onChange={(v) => { setW(v); clear(); }} /></>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => drop(1)}>Drop 1</Button>
            <Button size="sm" variant="secondary" onClick={() => drop(100)}>Drop 100</Button>
            {!reduce && <Button size="sm" onClick={() => setPlaying((p) => !p)}>{playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}{playing ? "Pause" : "Rain darts"}</Button>}
          </div>
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={mode === "segment" ? `P = \\frac{\\text{target length}}{\\text{total length}} = \\frac{${fmt(hi - lo, 1)}}{10} = ${fmt(P, 3)}` : mode === "area" ? `P = \\frac{\\pi r^2}{10^2} = \\frac{${fmt(Math.PI * r * r, 2)}}{100} = ${fmt(P, 3)}` : `P = \\frac{${fmt(Math.min(w, T), 1)}}{${T}} = ${fmt(P, 3)}`} /></div>
        </>
      }
      readouts={[
        { label: "Theoretical P", value: fmt(P, 3), emphasis: true },
        { label: "Experimental", value: darts.length ? `${hits}/${darts.length} = ${fmt(hits / darts.length, 3)}` : "—", emphasis: true },
        { label: "Darts thrown", value: darts.length },
      ]}
      assumptions={[
        "Every point is equally likely, so probability is the favorable length (or area) divided by the total length (or area).",
        "Darts land uniformly at random; with more darts the experimental fraction tends to settle near the theoretical value.",
        "Waiting time: arriving at a random moment in a cycle of T minutes, the wait is uniformly spread from 0 to T.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Tree diagrams, conditional probability and independence
// ---------------------------------------------------------------------------

/** Joint and conditional probabilities from P(A), P(B | A) and P(B | not A). */
export function treeProbs(pA: number, pBgA: number, pBgNA: number) {
  const AB = pA * pBgA, ANB = pA * (1 - pBgA), NAB = (1 - pA) * pBgNA, NANB = (1 - pA) * (1 - pBgNA);
  const pB = AB + NAB;
  return { AB, ANB, NAB, NANB, pB, pAgB: pB > 0 ? AB / pB : NaN, independent: Math.abs(pBgA - pBgNA) < 1e-9 };
}
/** Two draws from r red and b blue balls. */
export function twoDraws(r: number, b: number, replace: boolean) {
  const n = r + b;
  const pR1 = r / n;
  const pR2gR = replace ? r / n : (r - 1) / (n - 1), pR2gB = replace ? r / n : r / (n - 1);
  const t = treeProbs(pR1, pR2gR, pR2gB);
  return { ...t, bothRed: t.AB, noRed: t.NANB, atLeastOne: 1 - t.NANB, pR2gR, pR2gB, pR1 };
}

export function ProbabilityTree({ params }: SimProps) {
  const init = { mode: str(params, "mode", "general", ["general", "draws"] as const), pA: num(params, "pA", 0.3, 0, 1), pBgA: num(params, "pBgA", 0.8, 0, 1), pBgNA: num(params, "pBgNA", 0.2, 0, 1), red: num(params, "red", 3, 1, 8), blue: num(params, "blue", 2, 1, 8), replace: params?.replace === true };
  const [mode, setMode] = useState(init.mode);
  const [pA, setPA] = useState(init.pA);
  const [pBgA, setPBgA] = useState(init.pBgA);
  const [pBgNA, setPBgNA] = useState(init.pBgNA);
  const [red, setRed] = useState(init.red);
  const [blue, setBlue] = useState(init.blue);
  const [replace, setReplace] = useState(init.replace);
  const dr = twoDraws(red, blue, replace);
  const g = mode === "general" ? { pA, pBgA, pBgNA, ...treeProbs(pA, pBgA, pBgNA) } : { pA: dr.pR1, pBgA: dr.pR2gR, pBgNA: dr.pR2gB, ...dr };
  const [nA, nNA, nB, nNB] = mode === "general" ? ["A", "not A", "B", "not B"] : ["R₁", "B₁", "R₂", "B₂"];
  const W = 480, H = 380;
  const f3 = (v: number) => fmt(v, 3);
  const leaf = (y: number, label: string, p: number, col: string) => <g><text x={300} y={y + 4} fontSize="13" fontWeight="700" fill={col}>{label}</text><text x={300} y={y + 20} fontSize="12" fill="var(--ink)">= {f3(p)}</text></g>;
  // area model (bottom): unit square split by A then by B within each column
  const ax = 40, ay = 215, aw = 400, ah = 150;
  return (
    <SimShell
      subject="mathematics"
      title="Tree diagrams and conditional probability"
      onReset={() => { setMode(init.mode); setPA(init.pA); setPBgA(init.pBgA); setPBgNA(init.pBgNA); setRed(init.red); setBlue(init.blue); setReplace(init.replace); }}
      visual={
        <Svg W={W} H={H} label={`Tree diagram. P(${nA}) = ${f3(g.pA)}, P(${nB} given ${nA}) = ${f3(g.pBgA)}, P(${nB} given ${nNA}) = ${f3(g.pBgNA)}. P(${nA} and ${nB}) = ${f3(g.AB)}, P(${nB}) = ${f3(g.pB)}.`}>
          <g stroke="var(--ink)" strokeWidth={2}>
            <line x1={30} y1={95} x2={140} y2={45} /><line x1={30} y1={95} x2={140} y2={145} />
            <line x1={170} y1={45} x2={280} y2={20} /><line x1={170} y1={45} x2={280} y2={70} />
            <line x1={170} y1={145} x2={280} y2={120} /><line x1={170} y1={145} x2={280} y2={170} />
          </g>
          <g fontSize="12" fill="var(--muted)">
            <text x={60} y={60}>{f3(g.pA)}</text><text x={60} y={140}>{f3(1 - g.pA)}</text>
            <text x={205} y={25}>{f3(g.pBgA)}</text><text x={205} y={72}>{f3(1 - g.pBgA)}</text>
            <text x={205} y={125}>{f3(g.pBgNA)}</text><text x={205} y={172}>{f3(1 - g.pBgNA)}</text>
          </g>
          <text x={145} y={49} fontSize="13" fontWeight="700" fill="var(--math)">{nA}</text>
          <text x={145} y={149} fontSize="13" fontWeight="700" fill="var(--muted)">{nNA}</text>
          {leaf(18, `${nA} and ${nB}`, g.AB, "var(--chem)")}
          {leaf(68, `${nA} and ${nNB}`, g.ANB, "var(--ink)")}
          {leaf(118, `${nNA} and ${nB}`, g.NAB, "var(--chem)")}
          {leaf(168, `${nNA} and ${nNB}`, g.NANB, "var(--ink)")}
          <rect x={ax} y={ay} width={aw * g.pA} height={ah * g.pBgA} fill="var(--chem)" fillOpacity={0.55} />
          <rect x={ax} y={ay + ah * g.pBgA} width={aw * g.pA} height={ah * (1 - g.pBgA)} fill="var(--math)" fillOpacity={0.2} />
          <rect x={ax + aw * g.pA} y={ay} width={aw * (1 - g.pA)} height={ah * g.pBgNA} fill="var(--chem)" fillOpacity={0.3} />
          <rect x={ax + aw * g.pA} y={ay + ah * g.pBgNA} width={aw * (1 - g.pA)} height={ah * (1 - g.pBgNA)} fill="var(--muted)" fillOpacity={0.12} />
          <rect x={ax} y={ay} width={aw} height={ah} fill="none" stroke="var(--ink)" strokeWidth={2} />
          <line x1={ax + aw * g.pA} x2={ax + aw * g.pA} y1={ay} y2={ay + ah} stroke="var(--ink)" strokeWidth={2} />
          <text x={ax} y={ay - 6} fontSize="12" fill="var(--muted)">Area model: shaded orange = {nB}; darker = {nA} and {nB}</text>
        </Svg>
      }
      controls={
        <>
          <Segmented label="Situation" value={mode} onChange={setMode} options={[{ value: "general", label: "Events A and B" }, { value: "draws", label: "Draw two balls" }]} />
          {mode === "general" ? (
            <>
              <Slider label="P(A)" value={pA} min={0} max={1} step={0.05} onChange={setPA} />
              <Slider label="P(B | A)" value={pBgA} min={0} max={1} step={0.05} onChange={setPBgA} />
              <Slider label="P(B | not A)" value={pBgNA} min={0} max={1} step={0.05} onChange={setPBgNA} />
            </>
          ) : (
            <>
              <Slider label="Red balls" value={red} min={1} max={8} step={1} onChange={setRed} />
              <Slider label="Blue balls" value={blue} min={1} max={8} step={1} onChange={setBlue} />
              <Segmented label="Second draw" value={replace ? "with" : "without"} onChange={(v) => setReplace(v === "with")} options={[{ value: "without", label: "Without replacement" }, { value: "with", label: "With replacement" }]} />
              <div className="flex flex-wrap gap-1" aria-label={`${red} red and ${blue} blue balls`} role="img">{Array.from({ length: red + blue }, (_, i) => <span key={i} className="size-5 rounded-full" style={{ background: i < red ? "var(--danger)" : "var(--primary)" }} />)}</div>
            </>
          )}
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`P(${mode === "general" ? "A" : "R_1"} \\mid ${mode === "general" ? "B" : "R_2"}) = \\frac{P(\\text{both})}{P(${mode === "general" ? "B" : "R_2"})} = \\frac{${f3(g.AB)}}{${f3(g.pB)}} = ${f3(g.pAgB)}`} /></div>
        </>
      }
      readouts={[
        { label: `P(${nA} and ${nB})`, value: f3(g.AB), emphasis: true },
        { label: `P(${nB})`, value: f3(g.pB) },
        { label: `P(${nA} | ${nB})`, value: f3(g.pAgB), emphasis: true },
        { label: "Independent?", value: g.independent ? `Yes: P(${nB} | ${nA}) = P(${nB})` : "No: the first outcome changes the second" },
        ...(mode === "draws" ? [{ label: "P(at least one red)", value: `1 − ${f3(dr.noRed)} = ${f3(dr.atLeastOne)}`, emphasis: true }] : [{ label: `P(${nB} | ${nA}) vs P(${nA} | ${nB})`, value: `${f3(g.pBgA)} vs ${f3(g.pAgB)}` }]),
      ]}
      assumptions={[
        "Multiply along branches: P(A and B) = P(A) · P(B | A). Add the leaves that make up an event: P(B) = P(A and B) + P(not A and B).",
        "Conditional probability: P(A | B) = P(A and B) / P(B). In general P(A | B) ≠ P(B | A).",
        "A and B are independent when P(B | A) = P(B | not A) = P(B); then P(A and B) = P(A) · P(B). Drawing with replacement is independent; without replacement is not.",
        "In the area model each column's width is the first probability and each piece's height is the conditional probability, so areas are joint probabilities.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Permutations and combinations
// ---------------------------------------------------------------------------

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
export const nPr = (n: number, r: number) => factorial(n) / factorial(n - r);
export const nCr = (n: number, r: number) => nPr(n, r) / factorial(r);
function perms(items: string[], r: number): string[][] {
  if (r === 0) return [[]];
  return items.flatMap((x, i) => perms([...items.slice(0, i), ...items.slice(i + 1)], r - 1).map((p) => [x, ...p]));
}
function combos(items: string[], r: number): string[][] {
  if (r === 0) return [[]];
  return items.flatMap((x, i) => combos(items.slice(i + 1), r - 1).map((c) => [x, ...c]));
}

const COLORS = ["var(--math)", "var(--physics)", "var(--chem)", "var(--danger)", "var(--success)", "var(--warning)"];
export function Arrangements({ params }: SimProps) {
  const init = { n: num(params, "n", 4, 2, 6), r: num(params, "r", 2, 1, 6), order: params?.order !== false };
  const [n, setN] = useState(init.n);
  const [rRaw, setR] = useState(init.r);
  const [order, setOrder] = useState(init.order);
  const r = Math.min(rRaw, n);
  const items = "ABCDEF".slice(0, n).split("");
  const P = nPr(n, r), C = nCr(n, r);
  const chip = (s: string, k: string) => <span key={k} className="inline-flex size-6 items-center justify-center rounded text-xs font-bold text-white" style={{ background: COLORS["ABCDEF".indexOf(s)] }}>{s}</span>;
  const LIMIT = 60;
  const groups = combos(items, r).slice(0, order ? LIMIT : 120);
  return (
    <SimShell
      subject="mathematics"
      title="Permutations and combinations"
      onReset={() => { setN(init.n); setR(init.r); setOrder(init.order); }}
      visual={
        <div className="max-h-[26rem] overflow-y-auto p-3" role="img" aria-label={`Choosing ${r} of ${n} letters: ${P} ordered arrangements, ${C} unordered groups.`}>
          <p className="mb-2 text-sm font-semibold">{order ? `Each row is one group; its ${factorial(r)} orderings are different permutations.` : `Each chip set is one combination; order is ignored.`}</p>
          <div className={order ? "space-y-1.5" : "flex flex-wrap gap-2"}>
            {groups.map((g, gi) => order ? (
              <div key={gi} className="flex flex-wrap items-center gap-2 rounded-lg bg-surface/80 p-1.5">
                {perms(g, r).slice(0, 24).map((p, pi) => <span key={pi} className="inline-flex gap-0.5 rounded border border-line p-0.5">{p.map((s, si) => chip(s, `${si}`))}</span>)}
                {factorial(r) > 24 && <span className="text-xs text-muted">+{factorial(r) - 24} more</span>}
              </div>
            ) : (
              <span key={gi} className="inline-flex gap-0.5 rounded border border-line bg-surface/80 p-0.5">{g.map((s, si) => chip(s, `${si}`))}</span>
            ))}
          </div>
          {order && C > LIMIT && <p className="mt-2 text-xs text-muted">Showing {LIMIT} of {C} groups.</p>}
        </div>
      }
      controls={
        <>
          <Slider label="Items to choose from, n" value={n} min={2} max={6} step={1} onChange={setN} />
          <Slider label="Items chosen, r" value={r} min={1} max={n} step={1} onChange={setR} />
          <Segmented label="Does order matter?" value={order ? "yes" : "no"} onChange={(v) => setOrder(v === "yes")} options={[{ value: "yes", label: "Yes: permutations" }, { value: "no", label: "No: combinations" }]} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={order ? `{}_{${n}}P_{${r}} = \\frac{${n}!}{(${n}-${r})!} = ${P}` : `{}_{${n}}C_{${r}} = \\frac{${n}!}{${r}!\\,(${n}-${r})!} = ${C}`} /></div>
        </>
      }
      readouts={[
        { label: "Permutations nPr", value: P, emphasis: order },
        { label: "Combinations nCr", value: C, emphasis: !order },
        { label: "Orderings of each group, r!", value: factorial(r) },
        { label: "nPr = nCr × r!", value: `${P} = ${C} × ${factorial(r)}` },
        { label: order ? "P(one particular arrangement)" : "P(one particular group)", value: `1/${order ? P : C} ≈ ${fmt(1 / (order ? P : C), 4)}` },
      ]}
      assumptions={[
        "Counting principle: n choices for the first spot, n − 1 for the second, and so on, gives nPr = n!/(n − r)!.",
        "Each unordered group of r items can be arranged in r! ways, so nCr = nPr / r!.",
        "Items are distinct and nothing is repeated. Probabilities assume every arrangement (or group) is equally likely.",
      ]}
    />
  );
}
