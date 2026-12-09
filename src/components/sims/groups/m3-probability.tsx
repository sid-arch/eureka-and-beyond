// Group m3: probability. Addition and multiplication rules (Venn diagram and
// tree diagram with simulated trials), discrete random variables (expected
// value as a balance point, running averages), combining random variables
// (variances add) and binomial / geometric distributions.

import { useMemo, useState } from "react";
import { Button, cx } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { areaPath, binCounts, binomCdf, binomPmf, boolParam, Check, geomCdf, geomPmf, linePath, makeRng, mean, normalCdf, normalPdf, randNormal, sampleSd, strParam, XAxis, type Rng } from "./m3-core";

// ---------------------------------------------------------------------------
// Addition and multiplication rules
// ---------------------------------------------------------------------------

/** All the probabilities that follow from P(A), P(B) and P(A and B). */
export function probRules(pa: number, pb: number, pab: number) {
  const or = pa + pb - pab;
  return {
    or,
    aOnly: pa - pab,
    bOnly: pb - pab,
    neither: 1 - or,
    bGivenA: pa > 0 ? pab / pa : NaN,
    bGivenNotA: pa < 1 ? (pb - pab) / (1 - pa) : NaN,
    aGivenB: pb > 0 ? pab / pb : NaN,
    independent: Math.abs(pab - pa * pb) < 0.0005,
    exclusive: pab < 0.0005,
  };
}
/** Valid range for P(A and B) given P(A) and P(B). */
export const pabRange = (pa: number, pb: number) => [Math.max(0, pa + pb - 1), Math.min(pa, pb)] as const;

const r3 = (v: number) => Math.round(v * 1000) / 1000;

export function ProbabilityRules({ params }: SimProps) {
  const init = {
    pa: num(params, "pa", 0.25, 0, 1),
    pb: num(params, "pb", 12 / 52, 0, 1),
    pab: num(params, "pab", 3 / 52, 0, 1),
    view: strParam<"venn" | "tree">(params, "view", "venn", ["venn", "tree"]),
    labelA: typeof params?.labelA === "string" ? params.labelA : "A",
    labelB: typeof params?.labelB === "string" ? params.labelB : "B",
  };
  const [pa, setPa] = useState(init.pa);
  const [pb, setPb] = useState(init.pb);
  const [pabRaw, setPab] = useState(init.pab);
  const [view, setView] = useState(init.view);
  const [trials, setTrials] = useState<{ a: boolean; b: boolean; u: number; v: number }[]>([]);
  const rng = useMemo(() => makeRng(), []);
  const [lo, hi] = pabRange(pa, pb);
  const pab = Math.min(hi, Math.max(lo, pabRaw));
  const p = probRules(pa, pb, pab);
  const A = init.labelA;
  const B = init.labelB;

  const run = (k: number) => setTrials((t) => [...t, ...Array.from({ length: k }, () => {
    const u = rng();
    const a = u < pa;
    const b = a ? rng() < p.bGivenA : rng() < (Number.isFinite(p.bGivenNotA) ? p.bGivenNotA : 0);
    return { a, b, u: rng(), v: rng() };
  })].slice(-2000));
  const nT = trials.length;
  const fOr = nT ? trials.filter((t) => t.a || t.b).length / nT : NaN;
  const fAnd = nT ? trials.filter((t) => t.a && t.b).length / nT : NaN;
  const changeAnd = (fn: () => void) => { fn(); setTrials([]); };

  const W = 480;
  const H = 300;
  // Venn geometry: circle areas proportional to probabilities; overlap grows with P(A and B).
  const S = 230;
  // Circle area = probability × sample-space area (capped so both circles always fit).
  const kR = Math.sqrt(((W - 60) * S) / Math.PI);
  const rA = Math.min(105, kR * Math.sqrt(pa));
  const rB = Math.min(105, kR * Math.sqrt(pb));
  const frac = Math.min(pa, pb) > 0 ? pab / Math.min(pa, pb) : 0;
  const d = (rA + rB) * (1 - frac) + Math.abs(rA - rB) * frac;
  const cxA = W / 2 + (rA - d - rB) / 2;
  const cxB = cxA + d;
  const cy = 135;
  const inA = (x: number, y: number) => (x - cxA) ** 2 + (y - cy) ** 2 < rA * rA;
  const inB = (x: number, y: number) => (x - cxB) ** 2 + (y - cy) ** 2 < rB * rB;
  const box = { x: 30, y: 20, w: W - 60, h: S };
  const placeDot = (t: { a: boolean; b: boolean; u: number; v: number }, i: number) => {
    const local = makeRng(Math.floor(t.u * 1e9) ^ i);
    for (let k = 0; k < 300; k++) {
      const x = box.x + 4 + local() * (box.w - 8);
      const y = box.y + 4 + local() * (box.h - 8);
      if (inA(x, y) === t.a && inB(x, y) === t.b) return [x, y];
    }
    return null;
  };
  const dots = trials.slice(-400).map(placeDot);

  const venn = (
    <g>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={8} fill="var(--surface)" stroke="var(--line)" strokeWidth={2} />
      <text x={box.x + 8} y={box.y + 16} fontSize="11" fill="var(--muted)">Sample space (area 1)</text>
      {pa > 0 && <circle cx={cxA} cy={cy} r={rA} fill="var(--math)" fillOpacity={0.22} stroke="var(--math)" strokeWidth={2.5} />}
      {pb > 0 && <circle cx={cxB} cy={cy} r={rB} fill="var(--chem)" fillOpacity={0.22} stroke="var(--chem)" strokeWidth={2.5} />}
      {dots.map((xy, i) => xy && <circle key={i} cx={xy[0]} cy={xy[1]} r={2.2} fill="var(--ink)" fillOpacity={0.55} />)}
      {pa > 0 && <text x={cxA - rA * 0.5} y={cy - rA - 6 < 30 ? cy + 4 : cy - rA - 6} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">{A}</text>}
      {pb > 0 && <text x={cxB + rB * 0.5} y={cy - rB - 6 < 30 ? cy + 4 : cy - rB - 6} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--chem)">{B}</text>}
      {p.aOnly > 0.0005 && <text x={Math.min(cxA, cxB - rB - 4) - rA * 0.35} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{fmt(p.aOnly, 3)}</text>}
      {p.bOnly > 0.0005 && <text x={Math.max(cxB, cxA + rA + 4) + rB * 0.35} y={cy + 22} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{fmt(p.bOnly, 3)}</text>}
      {pab > 0.0005 && <text x={(Math.max(cxA - rA, cxB - rB) + Math.min(cxA + rA, cxB + rB)) / 2} y={cy - 10} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{fmt(pab, 3)}</text>}
      <text x={box.x + box.w - 8} y={box.y + box.h - 8} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--ink)">neither {fmt(p.neither, 3)}</text>
      <text x={W / 2} y={H - 22} textAnchor="middle" fontSize="12" fill="var(--ink)">P({A} or {B}) = {fmt(pa, 3)} + {fmt(pb, 3)} − {fmt(pab, 3)} = {fmt(p.or, 3)}</text>
      <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--muted)">Circle areas show P({A}) and P({B}) (approximately); the numbers are exact region probabilities.</text>
    </g>
  );
  const node = (x: number, y: number, label: string) => <text x={x} y={y + 4} fontSize="13" fontWeight="700" fill="var(--ink)">{label}</text>;
  const branch = (x1: number, y1: number, x2: number, y2: number, pr: number, label: string) => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink)" strokeWidth={1 + 5 * (Number.isFinite(pr) ? pr : 0)} strokeOpacity={0.55} />
      <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" fontSize="11" fill="var(--math)" fontWeight="700">{label} {Number.isFinite(pr) ? fmt(pr, 3) : "—"}</text>
    </g>
  );
  const ya = [70, 210];
  const yb = [35, 105, 175, 245];
  const leaves = [pab, p.aOnly, p.bOnly, p.neither];
  const leafLabel = [`${A} and ${B}`, `${A} and not ${B}`, `not ${A} and ${B}`, `neither`];
  const tree = (
    <g>
      {branch(20, 140, 120, ya[0], pa, `P(${A})`)}
      {branch(20, 140, 120, ya[1], 1 - pa, `P(not ${A})`)}
      {node(124, ya[0], A)}
      {node(124, ya[1], `not ${A}`)}
      {branch(170, ya[0], 270, yb[0], p.bGivenA, `P(${B}|${A})`)}
      {branch(170, ya[0], 270, yb[1], 1 - p.bGivenA, "")}
      {branch(170, ya[1], 270, yb[2], p.bGivenNotA, `P(${B}|not ${A})`)}
      {branch(170, ya[1], 270, yb[3], 1 - p.bGivenNotA, "")}
      {yb.map((y, i) => (
        <g key={i}>
          <text x={276} y={y - 2} fontSize="11" fill="var(--muted)">{leafLabel[i]}</text>
          <text x={276} y={y + 13} fontSize="13" fontWeight="700" fill={i === 0 ? "var(--chem)" : "var(--ink)"}>{fmt(leaves[i], 4)}</text>
        </g>
      ))}
      <text x={W / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--ink)">P({A} and {B}) = P({A}) · P({B}|{A}) = {fmt(pa, 3)} × {Number.isFinite(p.bGivenA) ? fmt(p.bGivenA, 3) : "—"} = {fmt(pab, 4)}</text>
    </g>
  );

  return (
    <SimShell
      subject="mathematics"
      title="Addition and multiplication rules"
      onReset={() => { setPa(init.pa); setPb(init.pb); setPab(init.pab); setView(init.view); setTrials([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`${view === "venn" ? "Venn diagram" : "Tree diagram"}. P(${A}) ${fmt(pa, 3)}, P(${B}) ${fmt(pb, 3)}, P(${A} and ${B}) ${fmt(pab, 3)}, P(${A} or ${B}) ${fmt(p.or, 3)}.`}>
          {view === "venn" ? venn : tree}
        </svg>
      }
      controls={
        <>
          <Segmented label="Diagram" value={view} onChange={setView} options={[{ value: "venn", label: "Venn diagram" }, { value: "tree", label: "Tree diagram" }]} />
          <Slider label={`P(${A})`} value={pa} min={0} max={1} step={0.005} onChange={(v) => changeAnd(() => setPa(r3(v)))} format={(v) => fmt(v, 3)} />
          <Slider label={`P(${B})`} value={pb} min={0} max={1} step={0.005} onChange={(v) => changeAnd(() => setPb(r3(v)))} format={(v) => fmt(v, 3)} />
          <Slider label={`P(${A} and ${B})`} value={pab} min={r3(lo)} max={r3(hi)} step={0.001} onChange={(v) => changeAnd(() => setPab(v))} format={(v) => fmt(v, 3)} disabled={hi - lo < 0.001} />
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" variant="secondary" onClick={() => changeAnd(() => setPab(r3(pa * pb)))}>Make independent</Button>
            <Button size="sm" variant="secondary" disabled={lo > 0} onClick={() => changeAnd(() => setPab(0))}>Mutually exclusive</Button>
          </div>
          {view === "venn" && (
            <div className="grid grid-cols-2 gap-1">
              <Button size="sm" variant="secondary" onClick={() => run(10)}>Run 10 trials</Button>
              <Button size="sm" onClick={() => run(200)}>Run 200</Button>
            </div>
          )}
          <p className="text-sm" aria-live="polite">
            {p.exclusive ? `${A} and ${B} are mutually exclusive${pa > 0 && pb > 0 ? ", so they are NOT independent: knowing " + A + " happened rules out " + B : ""}.` : p.independent ? `Independent: P(${B}|${A}) = P(${B}), so knowing ${A} happened doesn't change the chance of ${B}.` : `Dependent: P(${B}|${A}) = ${fmt(p.bGivenA, 3)} differs from P(${B}) = ${fmt(pb, 3)}.`}
          </p>
        </>
      }
      readouts={[
        { label: `P(${A} or ${B})`, value: fmt(p.or, 4), emphasis: true },
        { label: `P(${A} and ${B})`, value: fmt(pab, 4), emphasis: true },
        { label: `P(${B} | ${A})`, value: Number.isFinite(p.bGivenA) ? fmt(p.bGivenA, 4) : "—" },
        { label: `P(${A}) · P(${B})`, value: fmt(pa * pb, 4) },
        { label: "Trials run", value: nT },
        { label: `Observed: ${A} or ${B} / ${A} and ${B}`, value: nT ? `${fmt(fOr, 3)} / ${fmt(fAnd, 3)}` : "—" },
      ]}
      assumptions={[
        "General addition rule: P(A or B) = P(A) + P(B) − P(A and B); the overlap would otherwise be counted twice.",
        "General multiplication rule: P(A and B) = P(A) · P(B | A). A and B are independent exactly when P(B | A) = P(B), that is, when P(A and B) = P(A) · P(B).",
        "Mutually exclusive events (P(A and B) = 0) with positive probabilities are always dependent.",
        "Each circle's area is drawn as its probability times the area of the sample space (up to P ≈ 0.36, after which the circle is capped to fit); the overlap is only approximately to scale, so read the printed region probabilities.",
        "Simulated trials pick A with probability P(A), then B with the conditional probability from the tree.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Discrete random variables: distribution, expected value, SD, simulation
// ---------------------------------------------------------------------------

interface RvPreset { label: string; values: number[]; probs: number[]; unit: string }
const RV: Record<string, RvPreset> = {
  cars: { label: "Cars per household", values: [0, 1, 2, 3], probs: [0.1, 0.35, 0.4, 0.15], unit: "cars" },
  heads: { label: "Heads in 2 flips", values: [0, 1, 2], probs: [0.25, 0.5, 0.25], unit: "heads" },
  raffle: { label: "Raffle net gain ($)", values: [-5, 15, 95], probs: [0.93, 0.05, 0.02], unit: "dollars" },
  die: { label: "Roll of a die", values: [1, 2, 3, 4, 5, 6], probs: [1, 1, 1, 1, 1, 1].map((v) => v / 6), unit: "" },
};

export function rvSummary(values: number[], probs: number[]) {
  const mu = values.reduce((s, v, i) => s + v * probs[i], 0);
  const v2 = values.reduce((s, v, i) => s + (v - mu) ** 2 * probs[i], 0);
  return { mu, sd: Math.sqrt(v2), variance: v2 };
}

/** Draw a value from a discrete distribution. */
export function drawDiscrete(values: number[], probs: number[], rng: Rng) {
  let u = rng();
  for (let i = 0; i < values.length - 1; i++) {
    if (u < probs[i]) return values[i];
    u -= probs[i];
  }
  return values[values.length - 1];
}

type EventKind = "le" | "eq" | "ge";

export function DiscreteRandomVariable({ params }: SimProps) {
  const initMode = strParam<"discrete" | "uniform">(params, "mode", "discrete", ["discrete", "uniform"]);
  const key = strParam(params, "dataset", "cars", Object.keys(RV));
  const preset = RV[key];
  const [mode, setMode] = useState(initMode);
  const [probs, setProbs] = useState<number[]>([...preset.probs]);
  const [event, setEvent] = useState<EventKind>(strParam<EventKind>(params, "event", "ge", ["le", "eq", "ge"]));
  const [kIdx, setKIdx] = useState(Math.round(num(params, "k", 2, 0, preset.values.length - 1)));
  const [showSd, setShowSd] = useState(boolParam(params, "sd", true));
  const [draws, setDraws] = useState<{ n: number; sum: number; path: number[] }>({ n: 0, sum: 0, path: [] });
  // Uniform density mode.
  const [ua, setUa] = useState(num(params, "a", 0, -20, 20));
  const [ub, setUb] = useState(num(params, "b", 10, -19, 40));
  const [lo, setLo] = useState(num(params, "lo", 2, -20, 40));
  const [hi, setHi] = useState(num(params, "hi", 5, -20, 40));
  const rng = useMemo(() => makeRng(), []);
  const values = preset.values;
  const { mu, sd } = rvSummary(values, probs);
  const kVal = values[kIdx];
  const inEvent = (v: number) => (event === "le" ? v <= kVal : event === "ge" ? v >= kVal : v === kVal);
  const pEvent = values.reduce((s, v, i) => s + (inEvent(v) ? probs[i] : 0), 0);
  const last = values.length - 1;

  // Editing one probability takes the difference from the last value's probability.
  const setProb = (i: number, v: number) => setProbs((ps) => {
    const others = ps.reduce((s, x, j) => (j === i || j === last ? s : s + x), 0);
    const nv = Math.max(0, Math.min(1 - others, v));
    const next = ps.map((x, j) => (j === i ? nv : x));
    next[last] = Math.max(0, 1 - next.slice(0, last).reduce((s, x) => s + x, 0));
    return next.map((x) => Math.round(x * 1000) / 1000);
  });
  const simulate = (k: number) => {
    setDraws((d) => {
      let { n, sum } = d;
      const path = [...d.path];
      for (let i = 0; i < k; i++) {
        sum += drawDiscrete(values, probs, rng);
        n++;
        if (n <= 50 || n % Math.ceil(n / 200) === 0) path.push(sum / n);
      }
      return { n, sum, path: path.slice(-400) };
    });
  };
  const reset = () => { setProbs([...preset.probs]); setDraws({ n: 0, sum: 0, path: [] }); setMode(initMode); setKIdx(Math.round(num(params, "k", 2, 0, preset.values.length - 1))); };

  const W = 480;
  const H = 320;
  const vMin = Math.min(...values);
  const vMax = Math.max(...values);
  const gap = values.length > 1 ? Math.min(...values.slice(1).map((v, i) => v - values[i])) : 1;
  const sx = scale(vMin - gap * 0.7, vMax + gap * 0.7, 40, W - 14);
  const topP = Math.max(0.05, ...probs) * 1.18;
  const sy = scale(0, topP, 190, 16);
  const bw = Math.max(8, Math.min(60, (sx(vMin + gap) - sx(vMin)) * 0.7));
  const runY = scale(Math.min(vMin, mu - 1), Math.max(vMax, mu + 1), H - 18, 232);
  const runX = scale(0, Math.max(1, draws.path.length - 1), 40, W - 14);

  if (mode === "uniform") {
    const a = Math.min(ua, ub - 1);
    const b = Math.max(ub, a + 1);
    const l = Math.max(a, Math.min(lo, hi));
    const h = Math.min(b, Math.max(lo, hi));
    const height = 1 / (b - a);
    const ux = scale(a - (b - a) * 0.15, b + (b - a) * 0.15, 40, W - 14);
    const uy = scale(0, height * 1.5, 240, 30);
    const prob = Math.max(0, h - l) * height;
    return (
      <SimShell
        subject="mathematics"
        title="Continuous random variable: area is probability"
        onReset={() => { setUa(num(params, "a", 0, -20, 20)); setUb(num(params, "b", 10, -19, 40)); setLo(num(params, "lo", 2, -20, 40)); setHi(num(params, "hi", 5, -20, 40)); setMode(initMode); }}
        visual={
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Uniform density on ${a} to ${b} with height ${fmt(height, 4)}. Shaded area from ${fmt(l, 2)} to ${fmt(h, 2)} is ${fmt(prob, 4)}.`} className="block h-auto w-full">
            <rect x={ux(a)} y={uy(height)} width={ux(b) - ux(a)} height={uy(0) - uy(height)} fill="var(--math)" fillOpacity={0.12} stroke="var(--math)" strokeWidth={2.5} />
            {h > l && <rect x={ux(l)} y={uy(height)} width={ux(h) - ux(l)} height={uy(0) - uy(height)} fill="var(--chem)" fillOpacity={0.45} />}
            <text x={(ux(l) + ux(h)) / 2} y={uy(height / 2)} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">{fmt(prob, 3)}</text>
            <text x={ux(a) + 4} y={uy(height) - 6} fontSize="12" fill="var(--math)" fontWeight="700">height 1/(b − a) = {fmt(height, 4)}</text>
            <XAxis lo={a - (b - a) * 0.15} hi={b + (b - a) * 0.15} y={240} sx={ux} count={8} label="x" format={(v) => fmt(v, 1)} />
            <text x={W / 2} y={H - 18} textAnchor="middle" fontSize="12" fill="var(--ink)">P({fmt(l, 2)} &lt; X &lt; {fmt(h, 2)}) = width × height = {fmt(h - l, 2)} × {fmt(height, 4)} = {fmt(prob, 4)}</text>
          </svg>
        }
        controls={
          <>
            <Segmented label="Random variable" value={mode} onChange={setMode} options={[{ value: "discrete", label: "Discrete" }, { value: "uniform", label: "Continuous (uniform)" }]} />
            <Slider label="Left end a" value={ua} min={-20} max={20} step={1} onChange={setUa} />
            <Slider label="Right end b" value={ub} min={-19} max={40} step={1} onChange={setUb} />
            <Slider label="Interval from" value={lo} min={-20} max={40} step={0.5} onChange={setLo} />
            <Slider label="Interval to" value={hi} min={-20} max={40} step={0.5} onChange={setHi} />
          </>
        }
        readouts={[
          { label: "Shaded probability", value: fmt(prob, 4), emphasis: true },
          { label: "Total area", value: "1" },
          { label: `P(X = ${fmt(l, 1)})`, value: "0" },
          { label: "Mean (a + b)/2", value: fmt((a + b) / 2, 2) },
        ]}
        assumptions={["A continuous random variable's probabilities are areas under its density curve; the total area is 1.", "For a uniform density on [a, b] the height is 1/(b − a), so an interval's probability is its width divided by (b − a).", "Any single value has probability 0, so P(X < c) = P(X ≤ c)."]}
      />
    );
  }

  return (
    <SimShell
      subject="mathematics"
      title="Discrete random variable"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Probability histogram of ${preset.label}: ${values.map((v, i) => `${v}: ${fmt(probs[i], 3)}`).join(", ")}. Mean ${fmt(mu, 3)}, standard deviation ${fmt(sd, 3)}.`}>
          {values.map((v, i) => (
            <g key={v}>
              <rect x={sx(v) - bw / 2} y={sy(probs[i])} width={bw} height={sy(0) - sy(probs[i])} rx={2} fill={inEvent(v) ? "var(--chem)" : "var(--math)"} fillOpacity={inEvent(v) ? 0.75 : 0.35} />
              <text x={sx(v)} y={sy(probs[i]) - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{fmt(probs[i], 3)}</text>
            </g>
          ))}
          <XAxis lo={vMin - gap * 0.7} hi={vMax + gap * 0.7} y={190} sx={sx} count={Math.min(10, values.length + 2)} label={preset.label} format={(v) => fmt(v, 1)} />
          <polygon points={`${sx(mu)},${190} ${sx(mu) - 9},${206} ${sx(mu) + 9},${206}`} fill="var(--ink)" />
          <text x={sx(mu)} y={218} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">μ = {fmt(mu, 3)} (balance point)</text>
          {showSd && (
            <g>
              <line x1={sx(mu - sd)} x2={sx(mu + sd)} y1={22} y2={22} stroke="var(--physics)" strokeWidth={2.5} />
              <line x1={sx(mu - sd)} x2={sx(mu - sd)} y1={16} y2={28} stroke="var(--physics)" strokeWidth={2.5} />
              <line x1={sx(mu + sd)} x2={sx(mu + sd)} y1={16} y2={28} stroke="var(--physics)" strokeWidth={2.5} />
              <text x={sx(mu + sd) + 4} y={26} fontSize="10" fill="var(--physics)" fontWeight="700">μ ± σ</text>
            </g>
          )}
          <line x1={40} x2={W - 14} y1={runY(mu)} y2={runY(mu)} stroke="var(--ink)" strokeDasharray="5 4" />
          {draws.path.length > 1 && <path d={draws.path.map((v, i) => `${i ? "L" : "M"}${runX(i).toFixed(1)},${runY(v).toFixed(1)}`).join("")} fill="none" stroke="var(--chem)" strokeWidth={2} />}
          <text x={40} y={240} fontSize="10" fill="var(--muted)">Running average of simulated values (dashed: μ)</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Random variable" value={mode} onChange={setMode} options={[{ value: "discrete", label: "Discrete" }, { value: "uniform", label: "Continuous (uniform)" }]} />
          {values.slice(0, last).map((v, i) => (
            <Slider key={v} label={`P(X = ${v})`} value={probs[i]} min={0} max={1} step={0.01} onChange={(x) => { setProb(i, x); setDraws({ n: 0, sum: 0, path: [] }); }} />
          ))}
          <p className="text-xs text-muted">P(X = {values[last]}) = {fmt(probs[last], 3)} is set automatically so the probabilities add to 1.</p>
          <Segmented label="Event" value={event} onChange={setEvent} options={[{ value: "le", label: "X ≤ k" }, { value: "eq", label: "X = k" }, { value: "ge", label: "X ≥ k" }]} />
          <Slider label="k" value={kIdx} min={0} max={last} step={1} format={(i) => String(values[i])} onChange={setKIdx} />
          <Check label="Show μ ± σ" checked={showSd} onChange={setShowSd} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => simulate(1)}>1 trial</Button>
            <Button size="sm" variant="secondary" onClick={() => simulate(100)}>100</Button>
            <Button size="sm" onClick={() => simulate(1000)}>1000</Button>
          </div>
        </>
      }
      readouts={[
        { label: `P(X ${event === "le" ? "≤" : event === "ge" ? "≥" : "="} ${kVal})`, value: fmt(pEvent, 4), emphasis: true },
        { label: "Expected value μ", value: fmt(mu, 4), emphasis: true },
        { label: "Standard deviation σ", value: fmt(sd, 4) },
        { label: "Sum of probabilities", value: fmt(probs.reduce((s, x) => s + x, 0), 3) },
        { label: "Trials", value: draws.n.toLocaleString() },
        { label: "Running average", value: draws.n ? fmt(draws.sum / draws.n, 4) : "—" },
      ]}
      assumptions={[
        "A discrete probability distribution lists every value with a probability between 0 and 1; the probabilities add to 1.",
        "μ = Σ x·P(x) is the balance point of the probability histogram and the long-run average of many trials.",
        "σ² = Σ (x − μ)²·P(x); σ is the typical distance of X from μ.",
        "Simulated trials draw values independently with the probabilities shown; the running average settles toward μ (law of large numbers).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Combining random variables
// ---------------------------------------------------------------------------

type Combo = "linear" | "sum" | "diff";
export function combineMoments(op: Combo, mx: number, sxd: number, my: number, syd: number, a: number, b: number) {
  if (op === "linear") return { mu: a + b * mx, sd: Math.abs(b) * sxd };
  return { mu: op === "sum" ? mx + my : mx - my, sd: Math.sqrt(sxd * sxd + syd * syd) };
}

export function CombineRandomVariables({ params }: SimProps) {
  const init = {
    op: strParam<Combo>(params, "op", "sum", ["linear", "sum", "diff"]),
    mx: num(params, "muX", 8, 0, 100), sx: num(params, "sdX", 2, 0.5, 20),
    my: num(params, "muY", 5, 0, 100), sy: num(params, "sdY", 1.5, 0.5, 20),
    a: num(params, "a", 32, -50, 50), b: num(params, "b", 1.8, -3, 3),
  };
  const [op, setOp] = useState(init.op);
  const [mx, setMx] = useState(init.mx);
  const [sX, setSX] = useState(init.sx);
  const [my, setMy] = useState(init.my);
  const [sY, setSY] = useState(init.sy);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [sims, setSims] = useState<number[]>([]);
  const [wrong, setWrong] = useState(boolParam(params, "wrong", true));
  const rng = useMemo(() => makeRng(), []);
  const th = combineMoments(op, mx, sX, my, sY, a, b);
  const naive = op === "linear" ? th.sd : sX + sY;
  const simulate = (k: number) => setSims((s) => [...s, ...Array.from({ length: k }, () => {
    const x = mx + sX * randNormal(rng);
    if (op === "linear") return a + b * x;
    const y = my + sY * randNormal(rng);
    return op === "sum" ? x + y : x - y;
  })].slice(-5000));
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); setSims([]); };
  const sMean = mean(sims);
  const sSd = sampleSd(sims);

  const W = 480;
  const H = 330;
  const spanSd = Math.max(th.sd, naive);
  const lo = th.mu - 4 * spanSd;
  const hi = th.mu + 4 * spanSd;
  const sx = scale(lo, hi, 20, W - 14);
  const bins = 36;
  const counts = binCounts(sims, lo, hi, bins);
  const bwid = (hi - lo) / bins;
  const dens = counts.map((c) => (sims.length ? c / (sims.length * bwid) : 0));
  const peak = Math.max(normalPdf(0, 0, th.sd || 1) / 1, ...dens) * 1.12;
  const sy = scale(0, peak, 300, 130);
  // Small input panels.
  const panel = (m: number, s: number, x0: number, w: number, label: string, color: string) => {
    const px = scale(m - 4 * s, m + 4 * s, x0, x0 + w);
    const py = scale(0, normalPdf(0, 0, s) * 1.1, 100, 30);
    return (
      <g>
        <path d={areaPath((x) => normalPdf(x, m, s), m - 4 * s, m + 4 * s, px, py, 60)} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={2} />
        <line x1={x0} x2={x0 + w} y1={100} y2={100} stroke="var(--muted)" />
        <text x={x0} y={20} fontSize="12" fontWeight="700" fill={color}>{label}</text>
        <text x={x0 + w} y={20} textAnchor="end" fontSize="11" fill="var(--muted)">μ {fmt(m, 2)}, σ {fmt(s, 2)}</text>
        <text x={px(m)} y={114} textAnchor="middle" fontSize="10" fill="var(--muted)">{fmt(m, 1)}</text>
      </g>
    );
  };
  const resultLabel = op === "linear" ? `${fmt(a, 2)} + ${fmt(b, 2)}X` : op === "sum" ? "X + Y" : "X − Y";
  return (
    <SimShell
      subject="mathematics"
      title="Combining random variables"
      onReset={() => { setOp(init.op); setMx(init.mx); setSX(init.sx); setMy(init.my); setSY(init.sy); setA(init.a); setB(init.b); setSims([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Distribution of ${resultLabel}: mean ${fmt(th.mu, 2)}, standard deviation ${fmt(th.sd, 3)}. ${sims.length} simulated values with mean ${fmt(sMean, 2)} and SD ${fmt(sSd, 3)}.`}>
          {op === "linear" ? panel(mx, sX, 20, W - 34, "X", "var(--math)") : (
            <>
              {panel(mx, sX, 20, W / 2 - 34, "X", "var(--math)")}
              {panel(my, sY, W / 2 + 6, W / 2 - 20, "Y", "var(--physics)")}
            </>
          )}
          {counts.map((c, i) => c > 0 && <rect key={i} x={sx(lo + i * bwid)} y={sy(dens[i])} width={sx(lo + bwid) - sx(lo)} height={sy(0) - sy(dens[i])} fill="var(--chem)" fillOpacity={0.45} stroke="var(--surface)" />)}
          <path d={linePath((x) => normalPdf(x, th.mu, th.sd), lo, hi, sx, sy)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          {wrong && op !== "linear" && <path d={linePath((x) => normalPdf(x, th.mu, naive), lo, hi, sx, sy)} fill="none" stroke="var(--danger)" strokeWidth={2} strokeDasharray="6 4" />}
          <XAxis lo={lo} hi={hi} y={300} sx={sx} count={8} format={(v) => fmt(v, 1)} />
          <text x={20} y={140} fontSize="12" fontWeight="700" fill="var(--chem)">{resultLabel}: μ = {fmt(th.mu, 2)}, σ = {fmt(th.sd, 3)}</text>
          {wrong && op !== "linear" && <text x={20} y={156} fontSize="11" fill="var(--danger)">dashed: what you'd get by adding SDs (σ = {fmt(naive, 2)}), which is wrong</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Combination" value={op} onChange={(v) => { setOp(v); setSims([]); }} options={[{ value: "linear", label: "a + bX" }, { value: "sum", label: "X + Y" }, { value: "diff", label: "X − Y" }]} />
          <Slider label="Mean of X" value={mx} min={0} max={100} step={0.5} onChange={change(setMx)} />
          <Slider label="SD of X" value={sX} min={0.5} max={20} step={0.5} onChange={change(setSX)} />
          {op === "linear" ? (
            <>
              <Slider label="a (add)" value={a} min={-50} max={50} step={1} onChange={change(setA)} />
              <Slider label="b (multiply)" value={b} min={-3} max={3} step={0.1} onChange={change(setB)} />
            </>
          ) : (
            <>
              <Slider label="Mean of Y" value={my} min={0} max={100} step={0.5} onChange={change(setMy)} />
              <Slider label="SD of Y" value={sY} min={0.5} max={20} step={0.5} onChange={change(setSY)} />
              <Check label="Compare with adding SDs" checked={wrong} onChange={setWrong} />
            </>
          )}
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" variant="secondary" onClick={() => simulate(100)}>Simulate 100</Button>
            <Button size="sm" onClick={() => simulate(2000)}>Simulate 2000</Button>
          </div>
        </>
      }
      readouts={[
        { label: "Theory: mean", value: fmt(th.mu, 3), emphasis: true },
        { label: "Theory: SD", value: fmt(th.sd, 3), emphasis: true },
        { label: "Simulated mean", value: sims.length ? fmt(sMean, 3) : "—" },
        { label: "Simulated SD", value: sims.length > 1 ? fmt(sSd, 3) : "—" },
        { label: "Variance", value: op === "linear" ? `b²σ² = ${fmt(th.sd ** 2, 3)}` : `${fmt(sX * sX, 2)} + ${fmt(sY * sY, 2)} = ${fmt(th.sd ** 2, 3)}` },
        { label: "Simulated values", value: sims.length.toLocaleString() },
      ]}
      assumptions={[
        "For Y = a + bX: μ_Y = a + bμ_X and σ_Y = |b|σ_X; adding a constant shifts the distribution without changing its spread.",
        "μ_(X ± Y) = μ_X ± μ_Y always. When X and Y are independent, σ²_(X ± Y) = σ²_X + σ²_Y: variances add for sums AND differences.",
        "The simulation draws X and Y independently from normal distributions so the result is also normal; the mean and SD rules hold for any shape.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Binomial and geometric distributions
// ---------------------------------------------------------------------------

type Dist = "binomial" | "geometric";
export function distMoments(dist: Dist, n: number, p: number) {
  return dist === "binomial" ? { mu: n * p, sd: Math.sqrt(n * p * (1 - p)) } : { mu: 1 / p, sd: Math.sqrt(1 - p) / p };
}
export function eventProb(dist: Dist, ev: EventKind, k: number, n: number, p: number) {
  const pmf = dist === "binomial" ? binomPmf(k, n, p) : geomPmf(k, p);
  const cdf = (j: number) => (dist === "binomial" ? binomCdf(j, n, p) : geomCdf(j, p));
  if (ev === "eq") return pmf;
  if (ev === "le") return cdf(k);
  return 1 - cdf(k - 1);
}

export function BinomialGeometric({ params }: SimProps) {
  const init = {
    dist: strParam<Dist>(params, "dist", "binomial", ["binomial", "geometric"]),
    n: Math.round(num(params, "n", 5, 1, 100)),
    p: num(params, "p", 0.3, 0.01, 0.99),
    k: Math.round(num(params, "k", 2, 0, 100)),
    event: strParam<EventKind>(params, "event", "eq", ["le", "eq", "ge"]),
    normal: boolParam(params, "normal", false),
  };
  const [dist, setDist] = useState(init.dist);
  const [n, setN] = useState(init.n);
  const [p, setP] = useState(init.p);
  const [k, setK] = useState(init.k);
  const [ev, setEv] = useState(init.event);
  const [normal, setNormal] = useState(init.normal);
  const [runs, setRuns] = useState<number[]>([]);
  const [lastRun, setLastRun] = useState<boolean[]>([]);
  const rng = useMemo(() => makeRng(), []);
  const { mu, sd } = distMoments(dist, n, p);
  const kMin = dist === "binomial" ? 0 : 1;
  const kMax = dist === "binomial" ? n : Math.max(6, Math.min(60, Math.ceil(Math.log(0.002) / Math.log(1 - p))));
  const kk = Math.max(kMin, Math.min(kMax, k));
  const prob = eventProb(dist, ev, kk, n, p);
  const ks = Array.from({ length: kMax - kMin + 1 }, (_, i) => kMin + i);
  const pmf = (j: number) => (dist === "binomial" ? binomPmf(j, n, p) : geomPmf(j, p));
  const inEv = (j: number) => (ev === "eq" ? j === kk : ev === "le" ? j <= kk : j >= kk);
  const oneRun = () => {
    const seq: boolean[] = [];
    if (dist === "binomial") for (let i = 0; i < n; i++) seq.push(rng() < p);
    else { do seq.push(rng() < p); while (!seq[seq.length - 1] && seq.length < 500); }
    return seq;
  };
  const simulate = (m: number) => {
    let last: boolean[] = [];
    const out: number[] = [];
    for (let i = 0; i < m; i++) {
      last = oneRun();
      out.push(dist === "binomial" ? last.filter(Boolean).length : last.length);
    }
    setLastRun(last);
    setRuns((r) => [...r, ...out].slice(-5000));
  };
  const change = (fn: () => void) => { fn(); setRuns([]); setLastRun([]); };
  const obsFreq = (j: number) => (runs.length ? runs.filter((r) => r === j).length / runs.length : 0);
  const obsEvent = runs.length ? runs.filter(inEv).length / runs.length : NaN;
  const npOk = n * p >= 10 && n * (1 - p) >= 10;

  const W = 480;
  const H = 320;
  const sx = scale(kMin - 0.7, kMax + 0.7, 36, W - 12);
  const peak = Math.max(...ks.map(pmf), ...ks.map(obsFreq)) * 1.15;
  const sy = scale(0, peak || 1, 232, 16);
  const bw = Math.max(1.5, (sx(1) - sx(0)) * 0.78);
  const labelEvery = Math.ceil(ks.length / 12);
  return (
    <SimShell
      subject="mathematics"
      title={dist === "binomial" ? "Binomial distribution" : "Geometric distribution"}
      onReset={() => { setDist(init.dist); setN(init.n); setP(init.p); setK(init.k); setEv(init.event); setNormal(init.normal); setRuns([]); setLastRun([]); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`${dist === "binomial" ? `Binomial n = ${n}, p = ${p}` : `Geometric p = ${p}`}. Mean ${fmt(mu, 3)}, SD ${fmt(sd, 3)}. P(X ${ev === "eq" ? "=" : ev === "le" ? "≤" : "≥"} ${kk}) = ${fmt(prob, 4)}.`}>
          {ks.map((j) => (
            <rect key={j} x={sx(j) - bw / 2} y={sy(pmf(j))} width={bw} height={sy(0) - sy(pmf(j))} fill={inEv(j) ? "var(--chem)" : "var(--math)"} fillOpacity={inEv(j) ? 0.75 : 0.35} />
          ))}
          {runs.length > 0 && ks.map((j) => <line key={j} x1={sx(j) - bw / 2} x2={sx(j) + bw / 2} y1={sy(obsFreq(j))} y2={sy(obsFreq(j))} stroke="var(--ink)" strokeWidth={2.5} />)}
          {normal && dist === "binomial" && sd > 0 && <path d={linePath((x) => normalPdf(x, mu, sd), kMin - 0.7, kMax + 0.7, sx, sy, peak)} fill="none" stroke="var(--physics)" strokeWidth={2.5} />}
          <line x1={36} x2={W - 12} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
          {ks.filter((j) => (j - kMin) % labelEvery === 0).map((j) => <text key={j} x={sx(j)} y={248} textAnchor="middle" fontSize="11" fill="var(--muted)">{j}</text>)}
          <polygon points={`${sx(mu)},${sy(0) + 1} ${sx(mu) - 7},${sy(0) + 12} ${sx(mu) + 7},${sy(0) + 12}`} fill="var(--ink)" transform="translate(0 20)" />
          <text x={Math.min(W - 60, Math.max(60, sx(mu)))} y={sy(0) + 46} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">μ = {fmt(mu, 2)}</text>
          <text x={W - 12} y={14} textAnchor="end" fontSize="10" fill="var(--muted)">bars: P(X = k){runs.length ? " · black ticks: simulated relative frequency" : ""}{normal && dist === "binomial" ? " · curve: normal approx." : ""}</text>
          {lastRun.length > 0 && (
            <g>
              <text x={36} y={H - 22} fontSize="10" fill="var(--muted)">Last run ({dist === "binomial" ? `${lastRun.filter(Boolean).length} successes in ${lastRun.length} trials` : `first success on trial ${lastRun.length}`}):</text>
              {lastRun.slice(0, 60).map((s, i) => <rect key={i} x={36 + i * 7.2} y={H - 14} width={6} height={10} rx={1.5} fill={s ? "var(--success)" : "var(--line)"} />)}
            </g>
          )}
        </svg>
      }
      controls={
        <>
          <Segmented label="Distribution" value={dist} onChange={(v) => change(() => setDist(v))} options={[{ value: "binomial", label: "Binomial" }, { value: "geometric", label: "Geometric" }]} />
          {dist === "binomial" && <Slider label="Number of trials n" value={n} min={1} max={100} step={1} onChange={(v) => change(() => setN(v))} />}
          <Slider label="Success probability p" value={p} min={0.01} max={0.99} step={0.01} onChange={(v) => change(() => setP(v))} />
          <Segmented label="Event" value={ev} onChange={setEv} options={[{ value: "le", label: "X ≤ k" }, { value: "eq", label: "X = k" }, { value: "ge", label: "X ≥ k" }]} />
          <Slider label="k" value={kk} min={kMin} max={kMax} step={1} onChange={setK} />
          {dist === "binomial" && <Check label="Normal approximation curve" checked={normal} onChange={setNormal} />}
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => simulate(1)}>1 run</Button>
            <Button size="sm" variant="secondary" onClick={() => simulate(100)}>100</Button>
            <Button size="sm" onClick={() => simulate(1000)}>1000</Button>
          </div>
        </>
      }
      readouts={[
        { label: `P(X ${ev === "eq" ? "=" : ev === "le" ? "≤" : "≥"} ${kk})`, value: fmt(prob, 4), emphasis: true },
        { label: "Mean μ", value: `${fmt(mu, 3)}${dist === "binomial" ? " = np" : " = 1/p"}`, emphasis: true },
        { label: "SD σ", value: fmt(sd, 3) },
        dist === "binomial"
          ? { label: "np, n(1 − p)", value: <span className={cx(!npOk && "text-muted")}>{fmt(n * p, 1)}, {fmt(n * (1 - p), 1)} {npOk ? "(≥ 10: normal OK)" : "(normal approx. poor)"}</span> }
          : { label: `P(X > ${kk})`, value: fmt((1 - p) ** kk, 4) },
        { label: "Runs simulated", value: runs.length.toLocaleString() },
        { label: "Simulated event freq.", value: runs.length ? fmt(obsEvent, 4) : "—" },
        ...(normal && dist === "binomial" ? [{ label: "Normal approx. (no continuity corr.)", value: fmt(ev === "le" ? normalCdf(kk, mu, sd) : ev === "ge" ? 1 - normalCdf(kk, mu, sd) : NaN, 4) }] : []),
      ]}
      assumptions={[
        "Both models need independent trials, each a success or failure, with the same success probability p.",
        "Binomial: X = number of successes in a fixed n trials; P(X = k) = C(n, k)pᵏ(1 − p)ⁿ⁻ᵏ, μ = np, σ = √(np(1 − p)).",
        "Geometric: X = trial number of the first success (1, 2, 3, …); P(X = k) = (1 − p)ᵏ⁻¹p, μ = 1/p, σ = √(1 − p)/p. The bars are cut off once the remaining probability is below 0.2%.",
        "The normal approximation N(np, √(np(1 − p))) is reasonable when np ≥ 10 and n(1 − p) ≥ 10. For P(X = k) a single point has no area, so no value is shown.",
      ]}
    />
  );
}
