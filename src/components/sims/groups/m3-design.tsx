// Group m3: collecting data. Experimental designs (self-selection vs random
// assignment, blocking, matched pairs) and a randomization test for the
// result of an experiment, with the scope of inference.

import { useMemo, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { makeRng, mean, randNormal, sampleSd, shuffle, strParam, XAxis, type Rng } from "./m3-core";

// ---------------------------------------------------------------------------
// Assigning treatments
// ---------------------------------------------------------------------------

export type Design = "self" | "random" | "block" | "pairs";
export const SUBJECTS = 24;
/** Fitness of each subject, from 0 (least fit) to 1 (most fit), evenly spread. */
export const FITNESS = Array.from({ length: SUBJECTS }, (_, i) => i / (SUBJECTS - 1));

/** Returns a boolean per subject: true = gets the treatment. */
export function assign(design: Design, rng: Rng): boolean[] {
  const t = new Array<boolean>(SUBJECTS).fill(false);
  const ids = Array.from({ length: SUBJECTS }, (_, i) => i);
  switch (design) {
    case "self": // fitter people are more likely to sign up for the exercise program
      ids.forEach((i) => (t[i] = rng() < 0.1 + 0.8 * FITNESS[i]));
      break;
    case "block": // blocks: less fit half and more fit half; randomize within each
      [ids.slice(0, SUBJECTS / 2), ids.slice(SUBJECTS / 2)].forEach((b) => shuffle(b, rng).slice(0, b.length / 2).forEach((i) => (t[i] = true)));
      break;
    case "pairs": // pair neighbors in fitness; a coin flip decides who gets the treatment
      for (let i = 0; i < SUBJECTS; i += 2) t[rng() < 0.5 ? i : i + 1] = true;
      break;
    default:
      shuffle(ids, rng).slice(0, SUBJECTS / 2).forEach((i) => (t[i] = true));
  }
  return t;
}

/** Simulated responses: baseline + effect of fitness + treatment effect + noise. */
export function responses(treat: boolean[], effect: number, lurk: number, rng: Rng, noise = 3) {
  return treat.map((tr, i) => 50 + lurk * FITNESS[i] + (tr ? effect : 0) + noise * randNormal(rng));
}

/** Estimated treatment effect (difference in group means; NaN if a group is empty). */
export function estimateEffect(treat: boolean[], y: number[]) {
  const a = y.filter((_, i) => treat[i]);
  const b = y.filter((_, i) => !treat[i]);
  return a.length && b.length ? mean(a) - mean(b) : NaN;
}

const DESIGN_TEXT: Record<Design, string> = {
  self: "Volunteers choose: an observational study. Fitter people tend to choose the program, so fitness is confounded with the treatment.",
  random: "Completely randomized: chance alone splits the 24 subjects 12 and 12, so fitness balances out on average.",
  block: "Randomized block: split into a less-fit block and a more-fit block, then randomly assign 6 and 6 within each block.",
  pairs: "Matched pairs: pair the two most similar subjects; a coin flip decides which member of each pair gets the treatment.",
};

export function RandomAssignment({ params }: SimProps) {
  const init = {
    design: strParam<Design>(params, "design", "random", ["self", "random", "block", "pairs"]),
    effect: num(params, "effect", 5, 0, 15),
    lurk: num(params, "lurking", 20, 0, 40),
  };
  const [design, setDesign] = useState(init.design);
  const [effect, setEffect] = useState(init.effect);
  const [lurk, setLurk] = useState(init.lurk);
  const rng = useMemo(() => makeRng(), []);
  const [treat, setTreat] = useState<boolean[]>(() => assign(init.design, makeRng(7)));
  const [y, setY] = useState<number[]>(() => responses(treat, init.effect, init.lurk, makeRng(8)));
  const [ests, setEsts] = useState<number[]>([]);
  const runOnce = (d = design, e = effect, l = lurk) => {
    const t = assign(d, rng);
    const r = responses(t, e, l, rng);
    setTreat(t);
    setY(r);
    return estimateEffect(t, r);
  };
  const repeat = (k: number) => {
    const out: number[] = [];
    for (let i = 0; i < k; i++) out.push(runOnce());
    setEsts((s) => [...s, ...out].slice(-1000));
  };
  const change = <T,>(fn: (v: T) => void, key: "d" | "e" | "l") => (v: T) => {
    fn(v);
    setEsts([]);
    runOnce(key === "d" ? (v as Design) : design, key === "e" ? (v as number) : effect, key === "l" ? (v as number) : lurk);
  };
  const est = estimateEffect(treat, y);
  const fitT = mean(FITNESS.filter((_, i) => treat[i]));
  const fitC = mean(FITNESS.filter((_, i) => !treat[i]));
  const valid = ests.filter(Number.isFinite);
  const W = 480;
  const H = 360;
  const cell = 34;
  const gx = (W - 12 * cell) / 2;
  const sx = scale(-10, 25, 30, W - 14);
  const stacks = new Map<number, number>();
  return (
    <SimShell
      subject="mathematics"
      title="Assigning treatments"
      onReset={() => { setDesign(init.design); setEffect(init.effect); setLurk(init.lurk); setEsts([]); const t = assign(init.design, rng); setTreat(t); setY(responses(t, init.effect, init.lurk, rng)); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`${SUBJECTS} subjects. ${treat.filter(Boolean).length} got the treatment. Mean fitness: treatment ${fmt(fitT, 2)}, control ${fmt(fitC, 2)}. Estimated effect ${fmt(est, 2)}; true effect ${effect}.`}>
          <text x={gx} y={14} fontSize="11" fill="var(--muted)">Subjects in order of fitness (darker = fitter){design === "block" ? " · two blocks" : design === "pairs" ? " · matched pairs" : ""}</text>
          {FITNESS.map((f, i) => {
            const row = Math.floor(i / 12);
            const col = i % 12;
            const x = gx + col * cell + cell / 2;
            const yy = 40 + row * 46;
            return (
              <g key={i}>
                <circle cx={x} cy={yy} r={13} fill="var(--math)" fillOpacity={0.12 + 0.75 * f} stroke={treat[i] ? "var(--chem)" : "var(--muted)"} strokeWidth={treat[i] ? 3.5 : 1.5} strokeDasharray={treat[i] ? undefined : "3 2"} />
                <text x={x} y={yy + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={f > 0.55 ? "var(--surface)" : "var(--ink)"}>{treat[i] ? "T" : "C"}</text>
              </g>
            );
          })}
          {design === "pairs" && Array.from({ length: SUBJECTS / 2 }, (_, k) => {
            const i = 2 * k;
            const row = Math.floor(i / 12);
            const col = i % 12;
            return <rect key={k} x={gx + col * cell + 2} y={40 + row * 46 - 17} width={cell * 2 - 4} height={34} rx={17} fill="none" stroke="var(--ink)" strokeOpacity={0.4} />;
          })}
          {design === "block" && <line x1={gx - 6} x2={gx + 12 * cell + 6} y1={63} y2={63} stroke="var(--ink)" strokeWidth={2} strokeDasharray="6 3" />}
          {/* Mean fitness bars */}
          <text x={gx} y={124} fontSize="11" fill="var(--muted)">Mean fitness</text>
          {[["Treatment", fitT, "var(--chem)"], ["Control", fitC, "var(--muted)"]].map(([label, v, c], k) => (
            <g key={k}>
              <text x={gx} y={142 + k * 18} fontSize="11" fill="var(--ink)">{label as string}</text>
              <rect x={gx + 70} y={132 + k * 18} width={Math.max(0, (Number(v) || 0) * 300)} height={12} rx={3} fill={c as string} fillOpacity={0.7} />
              <text x={gx + 76 + (Number(v) || 0) * 300} y={142 + k * 18} fontSize="11" fill="var(--ink)">{fmt(Number(v), 2)}</text>
            </g>
          ))}
          <text x={30} y={196} fontSize="11" fontWeight="600" fill="var(--muted)">Estimated effect (treatment mean − control mean) from repeated experiments</text>
          <line x1={sx(effect)} x2={sx(effect)} y1={204} y2={H - 34} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 3" />
          <text x={sx(effect) + 4} y={214} fontSize="10" fill="var(--ink)">true effect {effect}</text>
          {valid.map((v, i) => {
            const b = Math.round(Math.max(-10, Math.min(25, v)) * 2);
            const s = stacks.get(b) ?? 0;
            stacks.set(b, s + 1);
            const cy = H - 39 - s * 4.2;
            return cy > 206 ? <circle key={i} cx={sx(b / 2)} cy={cy} r={2.1} fill="var(--chem)" fillOpacity={0.8} /> : null;
          })}
          {Number.isFinite(est) && <polygon points={`${sx(Math.max(-10, Math.min(25, est)))},${H - 34} ${sx(Math.max(-10, Math.min(25, est))) - 6},${H - 24} ${sx(Math.max(-10, Math.min(25, est))) + 6},${H - 24}`} fill="var(--danger)" />}
          <XAxis lo={-10} hi={25} y={H - 34} sx={sx} count={7} />
        </svg>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="m3-design">How are treatments assigned?</label>
          <select id="m3-design" value={design} onChange={(e) => change(setDesign, "d")(e.target.value as Design)} className="h-9 w-full rounded-md border border-line bg-surface px-2 text-sm">
            <option value="self">Subjects choose (observational)</option>
            <option value="random">Completely randomized</option>
            <option value="block">Randomized block (by fitness)</option>
            <option value="pairs">Matched pairs</option>
          </select>
          <p className="text-sm text-muted">{DESIGN_TEXT[design]}</p>
          <Slider label="True effect of the program" value={effect} min={0} max={15} step={0.5} unit="points" onChange={change(setEffect, "e")} />
          <Slider label="Effect of fitness (lurking)" value={lurk} min={0} max={40} step={1} unit="points" onChange={change(setLurk, "l")} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => repeat(1)}>Run once</Button>
            <Button size="sm" variant="secondary" onClick={() => repeat(20)}>20</Button>
            <Button size="sm" onClick={() => repeat(300)}>300</Button>
          </div>
        </>
      }
      readouts={[
        { label: "This experiment's estimate", value: fmt(est, 2), emphasis: true },
        { label: "Group sizes (T / C)", value: `${treat.filter(Boolean).length} / ${treat.filter((t) => !t).length}` },
        { label: "Average estimate", value: valid.length ? fmt(mean(valid), 2) : "—", emphasis: true },
        { label: "Bias (average − true)", value: valid.length ? fmt(mean(valid) - effect, 2) : "—" },
        { label: "SD of estimates", value: valid.length > 1 ? fmt(sampleSd(valid), 2) : "—" },
        { label: "Experiments run", value: valid.length },
      ]}
      assumptions={[
        "Response = 50 + (fitness effect) × fitness + (program effect if treated) + random noise with SD 3 points. Fitness is the lurking variable.",
        "Self-selection: a subject's chance of choosing the program rises from 10% (least fit) to 90% (most fit), so fitness and treatment are confounded and the estimate is biased.",
        "Random assignment balances fitness on average, so the estimate is unbiased. Blocking and matched pairs force the balance in every experiment, which also reduces the variability of the estimate.",
        "Placebos and blinding (not modeled here) control for expectations; replication (more subjects) reduces chance variation.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Randomization test for an experiment
// ---------------------------------------------------------------------------

/** Re-randomize: shuffle the pooled outcomes into groups of n1 and n2; return p̂1 − p̂2. */
export function rerandomize(n1: number, n2: number, successes: number, rng: Rng) {
  const pool = Array.from({ length: n1 + n2 }, (_, i) => i < successes);
  const s = shuffle(pool, rng);
  const a = s.slice(0, n1).filter(Boolean).length;
  return a / n1 - (successes - a) / n2;
}

export function RandomizationTest({ params }: SimProps) {
  const init = {
    n1: Math.round(num(params, "n1", 30, 5, 60)), x1: Math.round(num(params, "x1", 18, 0, 60)),
    n2: Math.round(num(params, "n2", 30, 5, 60)), x2: Math.round(num(params, "x2", 9, 0, 60)),
  };
  const [n1, setN1] = useState(init.n1);
  const [x1, setX1] = useState(Math.min(init.x1, init.n1));
  const [n2, setN2] = useState(init.n2);
  const [x2, setX2] = useState(Math.min(init.x2, init.n2));
  const [sims, setSims] = useState<number[]>([]);
  const [shuffled, setShuffled] = useState<boolean[] | null>(null);
  const [sampling, setSampling] = useState<"yes" | "no">("no");
  const [assignment, setAssignment] = useState<"yes" | "no">("yes");
  const rng = useMemo(() => makeRng(), []);
  const obs = x1 / n1 - x2 / n2;
  const total = x1 + x2;
  const run = (k: number) => {
    const out: number[] = [];
    let last: boolean[] = [];
    for (let i = 0; i < k; i++) {
      last = shuffle(Array.from({ length: n1 + n2 }, (_, j) => j < total), rng);
      const a = last.slice(0, n1).filter(Boolean).length;
      out.push(a / n1 - (total - a) / n2);
    }
    setShuffled(last);
    setSims((s) => [...s, ...out].slice(-3000));
  };
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); setSims([]); setShuffled(null); };
  const pval = sims.length ? sims.filter((d) => d >= obs - 1e-9).length / sims.length : NaN;
  // Tiles: original grouping (improvers first in each group) or the last reshuffle.
  const tiles = shuffled ?? [...Array.from({ length: n1 }, (_, i) => i < x1), ...Array.from({ length: n2 }, (_, i) => i < x2)];
  const W = 480;
  const H = 330;
  const perRow = 15;
  const cell = 13;
  const groupW = perRow * cell;
  const gxs = [24, W - 24 - groupW];
  const sx = scale(-0.6, 0.6, 24, W - 14);
  const stacks = new Map<number, number>();
  const shuffledA = shuffled ? shuffled.slice(0, n1).filter(Boolean).length : x1;
  const scope = sampling === "yes" && assignment === "yes" ? "Cause and effect, for the whole population sampled." : assignment === "yes" ? "Cause and effect, but only for subjects like these (no random sample)." : sampling === "yes" ? "Association only, but it generalizes to the population sampled." : "Association only, and only for these individuals.";
  return (
    <SimShell
      subject="mathematics"
      title="Is the difference statistically significant?"
      onReset={() => { setN1(init.n1); setX1(Math.min(init.x1, init.n1)); setN2(init.n2); setX2(Math.min(init.x2, init.n2)); setSims([]); setShuffled(null); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" className="block h-auto w-full"
          aria-label={`Observed: ${x1} of ${n1} improved with treatment, ${x2} of ${n2} with placebo; difference ${fmt(obs, 3)}. ${sims.length} reshuffles; ${sims.length ? `${fmt(pval * 100, 1)}% gave a difference at least as large` : ""}.`}>
          {[0, 1].map((g) => {
            const n = g ? n2 : n1;
            const start = g ? n1 : 0;
            const imp = tiles.slice(start, start + n).filter(Boolean).length;
            return (
              <g key={g}>
                <text x={gxs[g]} y={14} fontSize="12" fontWeight="700" fill={g ? "var(--muted)" : "var(--chem)"}>{g ? "Placebo" : "Treatment"}{shuffled ? " (reshuffled)" : ""}: {imp}/{n} = {fmt(imp / n, 2)}</text>
                {Array.from({ length: n }, (_, i) => (
                  <rect key={i} x={gxs[g] + (i % perRow) * cell} y={22 + Math.floor(i / perRow) * cell} width={cell - 2} height={cell - 2} rx={2}
                    fill={tiles[start + i] ? "var(--success)" : "var(--surface)"} stroke="var(--line)" />
                ))}
              </g>
            );
          })}
          <text x={24} y={88} fontSize="10" fill="var(--muted)">Green: improved. Reshuffling assumes each subject would have had the same outcome in either group.</text>
          <text x={24} y={112} fontSize="11" fontWeight="600" fill="var(--muted)">Differences p̂(treatment) − p̂(placebo) from reshuffles</text>
          {sims.map((d, i) => {
            const b = Math.round(d * 60);
            const s = stacks.get(b) ?? 0;
            stacks.set(b, s + 1);
            const cy = H - 40 - s * 3.6;
            return cy > 120 && Math.abs(d) <= 0.6 ? <circle key={i} cx={sx(b / 60)} cy={cy} r={1.8} fill={d >= obs - 1e-9 ? "var(--danger)" : "var(--math)"} fillOpacity={0.8} /> : null;
          })}
          <line x1={sx(Math.min(0.6, obs))} x2={sx(Math.min(0.6, obs))} y1={118} y2={H - 35} stroke="var(--danger)" strokeWidth={2.5} />
          <text x={Math.min(W - 70, sx(Math.min(0.6, obs)) + 4)} y={130} fontSize="11" fontWeight="700" fill="var(--danger)">observed {fmt(obs, 3)}</text>
          <XAxis lo={-0.6} hi={0.6} y={H - 35} sx={sx} count={6} format={(v) => fmt(v, 1)} />
        </svg>
      }
      controls={
        <>
          <Slider label="Treatment group size" value={n1} min={5} max={60} step={1} onChange={change((v) => { setN1(v); setX1((x) => Math.min(x, v)); })} />
          <Slider label="Improved with treatment" value={x1} min={0} max={n1} step={1} onChange={change(setX1)} />
          <Slider label="Placebo group size" value={n2} min={5} max={60} step={1} onChange={change((v) => { setN2(v); setX2((x) => Math.min(x, v)); })} />
          <Slider label="Improved with placebo" value={x2} min={0} max={n2} step={1} onChange={change(setX2)} />
          <div className="grid grid-cols-3 gap-1">
            <Button size="sm" variant="secondary" onClick={() => run(1)}>Reshuffle</Button>
            <Button size="sm" variant="secondary" onClick={() => run(100)}>100</Button>
            <Button size="sm" onClick={() => run(1000)}>1000</Button>
          </div>
          <Segmented label="Were subjects a random sample?" value={sampling} onChange={setSampling} options={[{ value: "no", label: "No (volunteers)" }, { value: "yes", label: "Yes" }]} />
          <Segmented label="Were treatments randomly assigned?" value={assignment} onChange={setAssignment} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
          <p className="rounded-lg bg-sunken p-3 text-sm" aria-live="polite"><strong>Scope of inference:</strong> {scope}</p>
        </>
      }
      readouts={[
        { label: "Observed difference", value: fmt(obs, 3), emphasis: true },
        { label: "Reshuffles", value: sims.length.toLocaleString() },
        { label: "P(difference ≥ observed)", value: sims.length ? fmt(pval, 4) : "—", emphasis: true },
        { label: "Verdict", value: !sims.length ? "Run reshuffles" : pval < 0.05 ? "Significant (rare by chance)" : "Not significant" },
        { label: "Last reshuffle: treatment improvers", value: shuffled ? `${shuffledA} of ${n1}` : "—" },
        { label: "Total improvers (fixed)", value: total },
      ]}
      assumptions={[
        "The simulation assumes the treatment has no effect: each subject's outcome is fixed, and only the random assignment to groups changes.",
        "Each reshuffle randomly splits all subjects into groups of the original sizes and records p̂(treatment) − p̂(placebo).",
        "The P-value is the fraction of reshuffles with a difference at least as large as the observed one (one-sided, Hₐ: treatment helps). Below about 5% is usually called statistically significant.",
        "Random assignment supports cause-and-effect conclusions; random sampling lets you generalize to the population sampled.",
      ]}
    />
  );
}
