// Group m1, equations: two-sided balance, rearranging formulas, standard form,
// elimination, solving by graphing (with extraneous roots), completing the
// square and quadratic models.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { Choice, EqBox, fnPath, gcd, GraphFrame, lineSegment, Note, plus, str } from "./m1-common";

const lin = (a: number, b: number, v = "x") => {
  const at = a === 0 ? "" : a === 1 ? v : a === -1 ? `-${v}` : `${fmt(a)}${v}`;
  if (!at) return fmt(b);
  return b === 0 ? at : `${at}${plus(b)}`;
};

// ---------------------------------------------------------------------------
// Equations with variables on both sides
// ---------------------------------------------------------------------------

export function solveLinear(a: number, b: number, c: number, d: number): { kind: "one"; x: number } | { kind: "all" } | { kind: "none" } {
  if (a === c) return b === d ? { kind: "all" } : { kind: "none" };
  return { kind: "one", x: (d - b) / (a - c) };
}

export function TwoSidedBalance({ params }: SimProps) {
  const init = { a: num(params, "a", 5, -6, 6), b: num(params, "b", -3, -12, 12), c: num(params, "c", 2, -6, 6), d: num(params, "d", 9, -12, 12) };
  const [eq, setEq] = useState(init);
  const [hist, setHist] = useState<string[]>([]);
  const [tx, setTx] = useState(0);
  const { a, b, c, d } = eq;
  const sol = solveLinear(init.a, init.b, init.c, init.d);
  const L = a * tx + b, R = c * tx + d;
  const ang = Math.max(-14, Math.min(14, (L - R) * 1.2));
  const th = (ang * Math.PI) / 180;
  const W = 480, H = 280, cx = 240, cy = 90, arm = 160;
  const lx = cx - arm * Math.cos(th), ly = cy + arm * Math.sin(th);
  const rx = cx + arm * Math.cos(th), ry = cy - arm * Math.sin(th);
  const pan = (x: number, y: number, xs: number, ones: number, key: string) => {
    const items: ReactNode[] = [];
    const base = y + 70;
    let i = 0;
    for (let k = 0; k < Math.abs(xs); k++, i++) items.push(<g key={`${key}x${k}`}><rect x={x - 80 + (i % 6) * 27} y={base - 34 - Math.floor(i / 6) * 34} width={24} height={30} rx={5} fill={xs < 0 ? "var(--danger)" : "var(--math)"} fillOpacity={0.5} stroke={xs < 0 ? "var(--danger)" : "var(--math)"} /><text x={x - 68 + (i % 6) * 27} y={base - 14 - Math.floor(i / 6) * 34} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">x</text></g>);
    const rowsX = Math.ceil(Math.abs(xs) / 6);
    for (let k = 0; k < Math.abs(ones); k++) items.push(<rect key={`${key}o${k}`} x={x - 80 + (k % 10) * 16} y={base - 34 * rowsX - 16 - Math.floor(k / 10) * 16} width={13} height={13} rx={2} fill={ones < 0 ? "var(--danger)" : "var(--chem)"} fillOpacity={0.6} stroke={ones < 0 ? "var(--danger)" : "var(--chem)"} />);
    return (
      <g>
        <line x1={x} y1={y} x2={x - 85} y2={base} stroke="var(--muted)" />
        <line x1={x} y1={y} x2={x + 85} y2={base} stroke="var(--muted)" />
        <path d={`M${x - 90},${base} h180 l-12,10 h-156 z`} fill="var(--sunken)" stroke="var(--ink)" strokeWidth={1.5} />
        {items}
      </g>
    );
  };
  const act = (label: string, next: typeof eq) => { setHist((h) => [...h, label]); setEq(next); };
  const buttons: { label: string; run: () => void }[] = [];
  if (c !== 0) buttons.push({ label: `${c > 0 ? "Subtract" : "Add"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}x on both sides`, run: () => act(`${c > 0 ? "−" : "+"}${Math.abs(c)}x`, { a: a - c, b, c: 0, d }) });
  if (b !== 0 && c === 0) buttons.push({ label: `${b > 0 ? "Subtract" : "Add"} ${Math.abs(b)} on both sides`, run: () => act(`${b > 0 ? "−" : "+"}${Math.abs(b)}`, { a, b: 0, c, d: d - b }) });
  if (b === 0 && c === 0 && a !== 0 && a !== 1) buttons.push({ label: `Divide both sides by ${a}`, run: () => act(`÷${a}`, { a: 1, b: 0, c: 0, d: d / a }) });
  const status = a === 0 && c === 0 ? (b === d ? "Always true: every x works" : "Never true: no solution") : a === 1 && b === 0 && c === 0 ? `Solved: x = ${fmt(d, 3)}` : "Keep going";
  return (
    <SimShell
      subject="mathematics"
      title="Balance with x on both sides"
      onReset={() => { setEq(init); setHist([]); setTx(0); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Balance for ${lin(a, b)} = ${lin(c, d)}. At x = ${tx} the left side is ${fmt(L)} and the right side is ${fmt(R)}; ${Math.abs(L - R) < 1e-9 ? "balanced" : L > R ? "left side lower" : "right side lower"}.`} className="block h-auto w-full">
          <polygon points={`${cx},${cy} ${cx - 22},${H - 16} ${cx + 22},${H - 16}`} fill="var(--sunken)" stroke="var(--ink)" strokeWidth={1.5} />
          <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={6} fill="var(--ink)" />
          {pan(lx, ly, a, b, "L")}
          {pan(rx, ry, c, d, "R")}
          <text x={lx} y={22} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{fmt(L)}</text>
          <text x={rx} y={22} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{fmt(R)}</text>
          <text x={cx} y={22} textAnchor="middle" fontSize="12" fill={Math.abs(L - R) < 1e-9 ? "var(--success)" : "var(--muted)"}>{Math.abs(L - R) < 1e-9 ? "balanced" : `x = ${tx}`}</text>
        </svg>
      }
      controls={
        <>
          <EqBox><Tex latex={`${lin(a, b)} = ${lin(c, d)}`} /></EqBox>
          <div className="flex flex-col gap-2">
            {buttons.map((bt) => <Button key={bt.label} variant="secondary" size="sm" onClick={bt.run}>{bt.label}</Button>)}
          </div>
          <Note>{status}{hist.length ? `. Steps: ${hist.join(", ")}` : ""}</Note>
          <Slider label="Test a value of x" value={tx} min={-10} max={10} step={0.5} onChange={setTx} />
          <Note>The scale tips toward the heavier side. It balances only at a solution. Red tiles are negative.</Note>
        </>
      }
      readouts={[
        { label: "Solution", value: sol.kind === "one" ? `x = ${fmt(sol.x, 3)}` : sol.kind === "all" ? "All real numbers" : "No solution", emphasis: true },
        { label: "Left at test x", value: fmt(L) },
        { label: "Right at test x", value: fmt(R) },
        { label: "Status", value: status },
      ]}
      assumptions={[
        "Doing the same thing to both sides keeps a true equation true, so the solution never changes.",
        "Collect x-terms on one side first, then constants on the other, then divide by the coefficient.",
        "If the x-terms cancel, a true statement (like 4 = 4) means every x works; a false one (like 4 = 7) means none does.",
        "Tile pictures are capped by the slider ranges; the tilt is exaggerated for small differences and capped at 14°.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Literal equations: operation chain forward and undone in reverse
// ---------------------------------------------------------------------------

type Op = { op: "×" | "÷" | "+" | "−"; label: string; val: (v: Record<string, number>) => number };
type Formula = { label: string; tex: string; solved: string; target: string; out: string; vars: { name: string; min: number; max: number; step: number; def: number }[]; chain: Op[]; note?: string };
const FORMULAS: Record<string, Formula> = {
  drt: { label: "d = rt, solve for t", tex: "d = rt", solved: "t = \\frac{d}{r}", target: "t", out: "d", vars: [{ name: "t", min: 0, max: 10, step: 0.5, def: 3 }, { name: "r", min: 0, max: 80, step: 5, def: 60 }], chain: [{ op: "×", label: "r", val: (v) => v.r }] },
  perimeter: { label: "P = 2l + 2w, solve for w", tex: "P = 2l + 2w", solved: "w = \\frac{P - 2l}{2}", target: "w", out: "P", vars: [{ name: "w", min: 0, max: 20, step: 1, def: 4 }, { name: "l", min: 0, max: 20, step: 1, def: 7 }], chain: [{ op: "×", label: "2", val: () => 2 }, { op: "+", label: "2l", val: (v) => 2 * v.l }] },
  celsius: { label: "C = 5/9(F − 32), solve for F", tex: "C = \\tfrac{5}{9}(F - 32)", solved: "F = \\tfrac{9}{5}C + 32", target: "F", out: "C", vars: [{ name: "F", min: -40, max: 212, step: 1, def: 77 }], chain: [{ op: "−", label: "32", val: () => 32 }, { op: "×", label: "5/9", val: () => 5 / 9 }] },
  slope: { label: "y = mx + b, solve for x", tex: "y = mx + b", solved: "x = \\frac{y - b}{m}", target: "x", out: "y", vars: [{ name: "x", min: -10, max: 10, step: 1, def: 3 }, { name: "m", min: -5, max: 5, step: 0.5, def: 2 }, { name: "b", min: -10, max: 10, step: 1, def: 1 }], chain: [{ op: "×", label: "m", val: (v) => v.m }, { op: "+", label: "b", val: (v) => v.b }] },
  triangle: { label: "A = ½bh, solve for h", tex: "A = \\tfrac{1}{2}bh", solved: "h = \\frac{2A}{b}", target: "h", out: "A", vars: [{ name: "h", min: 0, max: 20, step: 1, def: 6 }, { name: "b", min: 0, max: 20, step: 1, def: 10 }], chain: [{ op: "×", label: "b", val: (v) => v.b }, { op: "÷", label: "2", val: () => 2 }] },
  standard: { label: "ax + by = c, solve for y", tex: "ax + by = c", solved: "y = \\frac{c - ax}{b}", target: "y", out: "c", vars: [{ name: "y", min: -10, max: 10, step: 1, def: 2 }, { name: "a", min: -6, max: 6, step: 1, def: 3 }, { name: "x", min: -10, max: 10, step: 1, def: 4 }, { name: "b", min: -6, max: 6, step: 1, def: 2 }], chain: [{ op: "×", label: "b", val: (v) => v.b }, { op: "+", label: "ax", val: (v) => v.a * v.x }] },
  interest: { label: "A = P + Prt, solve for P", tex: "A = P + Prt = P(1 + rt)", solved: "P = \\frac{A}{1 + rt}", target: "P", out: "A", vars: [{ name: "P", min: 0, max: 5000, step: 100, def: 1000 }, { name: "r", min: 0, max: 0.2, step: 0.01, def: 0.05 }, { name: "t", min: 0, max: 30, step: 1, def: 4 }], chain: [{ op: "×", label: "(1 + rt)", val: (v) => 1 + v.r * v.t }], note: "P appears twice, so factor it out first: P + Prt = P(1 + rt). Then one division undoes it." },
};
const inv = { "×": "÷", "÷": "×", "+": "−", "−": "+" } as const;
export function runChain(start: number, ops: { op: Op["op"]; v: number }[]) {
  const vals = [start];
  for (const o of ops) {
    const p = vals[vals.length - 1];
    vals.push(o.op === "×" ? p * o.v : o.op === "÷" ? p / o.v : o.op === "+" ? p + o.v : p - o.v);
  }
  return vals;
}

export function FormulaRearranger({ params }: SimProps) {
  const initK = str(params, "formula", "perimeter", Object.keys(FORMULAS));
  const [k, setKRaw] = useState(initK);
  const F = FORMULAS[k];
  const defs = (key: string) => Object.fromEntries(FORMULAS[key].vars.map((v) => [v.name, num(params, v.name, v.def, v.min, v.max)]));
  const [vals, setVals] = useState<Record<string, number>>(() => defs(initK));
  const setK = (key: string) => { setKRaw(key); setVals(defs(key)); };
  const ops = F.chain.map((o) => ({ op: o.op, v: o.val(vals), label: o.label }));
  const fwd = runChain(vals[F.target], ops);
  const out = fwd[fwd.length - 1];
  const back = runChain(out, [...ops].reverse().map((o) => ({ op: inv[o.op], v: o.v })));
  const bad = ops.some((o) => (o.op === "×" || o.op === "÷") && o.v === 0);
  const W = 480, H = 230;
  const n = fwd.length;
  const bw = 66, ow = 56;
  const step = (W - 20) / (2 * n - 1);
  const box = (x: number, y: number, top: string, val: number, col: string, key: string) => (
    <g key={key}>
      <rect x={x - bw / 2} y={y} width={bw} height={46} rx={8} fill={col} fillOpacity={0.18} stroke={col} strokeWidth={2} />
      <text x={x} y={y + 18} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--muted)">{top}</text>
      <text x={x} y={y + 37} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{Number.isFinite(val) ? fmt(val, 2) : "undef."}</text>
    </g>
  );
  const opBox = (x: number, y: number, t: string, key: string) => (
    <g key={key}>
      <line x1={x - step + bw / 2} x2={x + step - bw / 2} y1={y + 23} y2={y + 23} stroke="var(--muted)" strokeWidth={2} markerEnd="url(#m1-arr)" />
      <rect x={x - ow / 2} y={y + 8} width={ow} height={30} rx={15} fill="var(--surface)" stroke="var(--ink)" />
      <text x={x} y={y + 28} textAnchor="middle" fontSize={t.length > 6 ? 10 : 13} fontWeight="700" fill="var(--ink)">{t}</text>
    </g>
  );
  const xs = (i: number) => 10 + step / 2 + i * step;
  return (
    <SimShell
      subject="mathematics"
      title="Solving a formula for a variable"
      onReset={() => { setKRaw(initK); setVals(defs(initK)); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Forward: start with ${F.target} = ${fmt(vals[F.target])}, apply ${ops.map((o) => `${o.op} ${o.label}`).join(", then ")} to get ${F.out} = ${fmt(out)}. Backward: undo in reverse order to get ${F.target} back: ${fmt(back[back.length - 1])}.`} className="block h-auto w-full">
          <defs><marker id="m1-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" /></marker></defs>
          <text x={10} y={20} fontSize="13" fontWeight="700" fill="var(--math)">Build {F.out} from {F.target}</text>
          {fwd.map((v, i) => box(xs(2 * i), 30, i === 0 ? F.target : i === n - 1 ? F.out : "", v, i === 0 ? "var(--math)" : i === n - 1 ? "var(--chem)" : "var(--muted)", `f${i}`))}
          {ops.map((o, i) => opBox(xs(2 * i + 1), 30, `${o.op} ${o.label}`, `fo${i}`))}
          <text x={10} y={130} fontSize="13" fontWeight="700" fill="var(--chem)">Undo in reverse order to get {F.target}</text>
          {back.map((v, i) => box(xs(2 * i), 140, i === 0 ? F.out : i === n - 1 ? F.target : "", v, i === 0 ? "var(--chem)" : i === n - 1 ? "var(--math)" : "var(--muted)", `b${i}`))}
          {[...ops].reverse().map((o, i) => opBox(xs(2 * i + 1), 140, `${inv[o.op]} ${o.label}`, `bo${i}`))}
        </svg>
      }
      controls={
        <>
          <Choice label="Formula" value={k} onChange={setK} options={Object.entries(FORMULAS).map(([key, f]) => ({ value: key, label: f.label }))} />
          <EqBox><Tex latex={`${F.tex} \\;\\Longrightarrow\\; ${F.solved}`} /></EqBox>
          {F.vars.map((v) => <Slider key={v.name} label={v.name} value={vals[v.name]} min={v.min} max={v.max} step={v.step} onChange={(x) => setVals((o) => ({ ...o, [v.name]: x }))} />)}
          {F.note && <Note>{F.note}</Note>}
          {bad && <Note>A factor is 0 here, so the division that undoes it is impossible: the solved formula is only valid when that factor is not 0.</Note>}
        </>
      }
      readouts={[
        { label: `${F.out} (forward)`, value: fmt(out, 3), emphasis: true },
        { label: `${F.target} recovered`, value: bad ? "undefined" : fmt(back[back.length - 1], 3) },
        { label: `${F.target} chosen`, value: fmt(vals[F.target], 3) },
        { label: "Valid?", value: bad ? "No: divide by 0" : "Yes" },
      ]}
      assumptions={[
        "To isolate a variable, list what happens to it (in order of operations), then undo those steps in reverse order with inverse operations.",
        "× and ÷ undo each other; + and − undo each other. The same step is applied to both sides each time.",
        "If the variable appears in more than one term, factor it out first.",
        "Dividing by an expression is only allowed where it is not 0, so a rearranged formula can have restrictions the original did not.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Standard form of a line
// ---------------------------------------------------------------------------

export function standardInfo(A: number, B: number, C: number) {
  return {
    xInt: A !== 0 ? C / A : null,
    yInt: B !== 0 ? C / B : null,
    slope: B !== 0 ? -A / B : null,
    kind: A === 0 && B === 0 ? (C === 0 ? "every point" : "no points") : B === 0 ? "vertical" : A === 0 ? "horizontal" : "slanted",
  };
}

export function StandardFormLine({ params }: SimProps) {
  const init = { A: num(params, "A", 2, -6, 6), B: num(params, "B", 3, -6, 6), C: num(params, "C", 12, -12, 12) };
  const [A, setA] = useState(init.A);
  const [B, setB] = useState(init.B);
  const [C, setC] = useState(init.C);
  const s = standardInfo(A, B, C);
  const seg = lineSegment(A, B, C, -10, 10);
  const g = gcd(gcd(A, B), C) || 1;
  const sgn = A < 0 || (A === 0 && B < 0) ? -1 : 1;
  const std = (a: number, b: number, c: number) => `${a === 0 ? "" : a === 1 ? "x" : a === -1 ? "-x" : `${a}x`}${b === 0 ? "" : `${a === 0 ? (b < 0 ? "-" : "") : b < 0 ? " - " : " + "}${Math.abs(b) === 1 ? "" : Math.abs(b)}y`}${a === 0 && b === 0 ? "0" : ""} = ${c}`;
  const si = s.slope !== null ? `y = ${lin(Number(s.slope.toFixed(4)), Number((C / B).toFixed(4)))}` : s.xInt !== null ? `x = ${fmt(s.xInt)}` : "";
  return (
    <SimShell
      subject="mathematics"
      title="Standard form Ax + By = C"
      onReset={() => { setA(init.A); setB(init.B); setC(init.C); }}
      visual={
        <GraphFrame xMin={-10} xMax={10} yMin={-8} yMax={8} H={384} label={`Graph of ${std(A, B, C)}: ${s.kind} line. x-intercept ${s.xInt === null ? "none" : fmt(s.xInt)}, y-intercept ${s.yInt === null ? "none" : fmt(s.yInt)}.`}>
          {(sx, sy) => (
            <>
              {seg && <line x1={sx(seg[0][0])} y1={sy(seg[0][1])} x2={sx(seg[1][0])} y2={sy(seg[1][1])} stroke="var(--math)" strokeWidth={3.5} />}
              {s.xInt !== null && <><circle cx={sx(s.xInt)} cy={sy(0)} r={7} fill="var(--chem)" /><text x={sx(s.xInt) + 8} y={sy(0) - 10} fontSize="13" fontWeight="700" fill="var(--chem)">({fmt(s.xInt)}, 0)</text></>}
              {s.yInt !== null && <><circle cx={sx(0)} cy={sy(s.yInt)} r={7} fill="var(--physics)" /><text x={sx(0) + 10} y={sy(s.yInt) + 18} fontSize="13" fontWeight="700" fill="var(--physics)">(0, {fmt(s.yInt)})</text></>}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <EqBox><Tex latex={std(A, B, C)} /></EqBox>
          <Slider label="A (x coefficient)" value={A} min={-6} max={6} step={1} onChange={setA} />
          <Slider label="B (y coefficient)" value={B} min={-6} max={6} step={1} onChange={setB} />
          <Slider label="C (constant)" value={C} min={-12} max={12} step={1} onChange={setC} />
          <Note>Cover-up: set y = 0 to get the x-intercept C/A; set x = 0 to get the y-intercept C/B.</Note>
          {(g > 1 || sgn < 0) && !(A === 0 && B === 0) && <Note>Simplest standard form: <Tex latex={std((sgn * A) / g, (sgn * B) / g, (sgn * C) / g)} /></Note>}
        </>
      }
      readouts={[
        { label: "Slope", value: s.slope === null ? (s.kind === "vertical" ? "undefined" : "—") : fmt(s.slope, 3), emphasis: true },
        { label: "Slope-intercept", value: si ? <Tex latex={si} /> : "—" },
        { label: "x-intercept", value: s.xInt === null ? "none" : fmt(s.xInt, 3) },
        { label: "y-intercept", value: s.yInt === null ? "none" : fmt(s.yInt, 3) },
      ]}
      assumptions={[
        "Standard form Ax + By = C uses integers, usually with A ≥ 0 and no common factor.",
        "Solving for y gives y = −(A/B)x + C/B, so the slope is −A/B when B ≠ 0.",
        "B = 0 gives a vertical line x = C/A (undefined slope); A = 0 gives a horizontal line y = C/B.",
        "With A = B = 0 there is no line: 0 = C is true everywhere or nowhere.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Elimination: combining equations draws a new line through the same point
// ---------------------------------------------------------------------------

export function combineEq(e1: number[], e2: number[], k1: number, k2: number) {
  return e1.map((v, i) => k1 * v + k2 * e2[i]);
}
export function solve2(e1: number[], e2: number[]) {
  const det = e1[0] * e2[1] - e1[1] * e2[0];
  if (det === 0) return null;
  return { x: (e1[2] * e2[1] - e1[1] * e2[2]) / det, y: (e1[0] * e2[2] - e1[2] * e2[0]) / det };
}

export function EliminationLines({ params }: SimProps) {
  const E1 = [num(params, "a1", 2, -6, 6), num(params, "b1", 3, -6, 6), num(params, "c1", 12, -20, 20)];
  const E2 = [num(params, "a2", 4, -6, 6), num(params, "b2", -1, -6, 6), num(params, "c2", 10, -20, 20)];
  const [e1, setE1] = useState(E1);
  const [e2, setE2] = useState(E2);
  const [k1, setK1] = useState(num(params, "k1", 1, -6, 6));
  const [k2, setK2] = useState(num(params, "k2", 3, -6, 6));
  const cmb = combineEq(e1, e2, k1, k2);
  const sol = solve2(e1, e2);
  const eqTex = (e: number[]) => {
    const [a, b, c] = e;
    if (a === 0 && b === 0) return `0 = ${fmt(c)}`;
    const xa = a === 0 ? "" : a === 1 ? "x" : a === -1 ? "-x" : `${fmt(a)}x`;
    const yb = b === 0 ? "" : `${xa ? (b < 0 ? " - " : " + ") : b < 0 ? "-" : ""}${Math.abs(b) === 1 ? "" : fmt(Math.abs(b))}y`;
    return `${xa}${yb} = ${fmt(c)}`;
  };
  const auto = (v: "x" | "y") => {
    const i = v === "x" ? 0 : 1;
    const g = gcd(e1[i], e2[i]) || 1;
    if (e1[i] === 0 && e2[i] === 0) return;
    setK1(e2[i] / g);
    setK2(-e1[i] / g);
  };
  const setI = (which: 1 | 2, i: number, v: number) => (which === 1 ? setE1 : setE2)((o) => o.map((x, j) => (j === i ? v : x)));
  const elim = cmb[0] === 0 && cmb[1] !== 0 ? "x" : cmb[1] === 0 && cmb[0] !== 0 ? "y" : null;
  const lines = [{ e: e1, col: "var(--math)", w: 3 }, { e: e2, col: "var(--chem)", w: 3 }, { e: cmb, col: "var(--physics)", w: 4 }];
  return (
    <SimShell
      subject="mathematics"
      title="Elimination: add the equations"
      onReset={() => { setE1(E1); setE2(E2); setK1(num(params, "k1", 1, -6, 6)); setK2(num(params, "k2", 3, -6, 6)); }}
      visual={
        <GraphFrame xMin={-10} xMax={10} yMin={-8} yMax={8} H={384} label={`Lines ${eqTex(e1)} and ${eqTex(e2)}; combined line ${eqTex(cmb)}${sol ? ` passes through their intersection (${fmt(sol.x)}, ${fmt(sol.y)})` : ""}.`}>
          {(sx, sy) => (
            <>
              {lines.map((l, i) => {
                const s = lineSegment(l.e[0], l.e[1], l.e[2], -10, 10);
                return s && <line key={i} x1={sx(s[0][0])} y1={sy(s[0][1])} x2={sx(s[1][0])} y2={sy(s[1][1])} stroke={l.col} strokeWidth={l.w} strokeDasharray={i === 2 ? "9 6" : undefined} />;
              })}
              {sol && <><circle cx={sx(sol.x)} cy={sy(sol.y)} r={7} fill="var(--ink)" /><text x={sx(sol.x) + 10} y={sy(sol.y) - 10} fontSize="13" fontWeight="700" fill="var(--ink)">({fmt(sol.x)}, {fmt(sol.y)})</text></>}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <EqBox><Tex latex={eqTex(e1)} /></EqBox>
          <div className="grid grid-cols-3 gap-2">
            {["a", "b", "c"].map((l, i) => <Slider key={l} label={l} value={e1[i]} min={i === 2 ? -20 : -6} max={i === 2 ? 20 : 6} step={1} onChange={(v) => setI(1, i, v)} />)}
          </div>
          <EqBox tone="chem"><Tex latex={eqTex(e2)} /></EqBox>
          <div className="grid grid-cols-3 gap-2">
            {["a", "b", "c"].map((l, i) => <Slider key={l} label={l} value={e2[i]} min={i === 2 ? -20 : -6} max={i === 2 ? 20 : 6} step={1} onChange={(v) => setI(2, i, v)} />)}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="× first" value={k1} min={-6} max={6} step={1} onChange={setK1} />
            <Slider label="× second" value={k2} min={-6} max={6} step={1} onChange={setK2} />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => auto("x")}>Eliminate x</Button>
            <Button variant="secondary" size="sm" onClick={() => auto("y")}>Eliminate y</Button>
          </div>
          <EqBox tone="physics"><Tex fit latex={`${k1}(\\text{eq 1}) + ${k2 < 0 ? `(${k2})` : k2}(\\text{eq 2}):\\; ${eqTex(cmb)}`} /></EqBox>
          <Note>Augmented matrix: [{e1.join("  ")}] and [{e2.join("  ")}] → new row [{cmb.map((v) => fmt(v)).join("  ")}]</Note>
        </>
      }
      readouts={[
        { label: "Solution", value: sol ? `(${fmt(sol.x, 3)}, ${fmt(sol.y, 3)})` : cmb[0] === 0 && cmb[1] === 0 && cmb[2] !== 0 ? "No solution" : "Parallel or same line", emphasis: true },
        { label: "Combined", value: <Tex latex={eqTex(cmb)} /> },
        { label: "Eliminated", value: elim ? `${elim}, so the new line is ${elim === "y" ? "vertical" : "horizontal"}` : "neither yet" },
        { label: "Solves to", value: elim === "y" ? `x = ${fmt(cmb[2] / cmb[0], 3)}` : elim === "x" ? `y = ${fmt(cmb[2] / cmb[1], 3)}` : "—" },
      ]}
      assumptions={[
        "Any point that satisfies both equations also satisfies k₁(eq 1) + k₂(eq 2), so the dashed combined line always passes through the intersection.",
        "Choose the multipliers to make one variable's coefficients opposites; then that variable cancels and the combined line is vertical or horizontal.",
        "If both variables cancel, 0 = 0 means the lines are the same (infinitely many solutions) and 0 = nonzero means they are parallel (none).",
        "Each equation is a row of an augmented matrix; adding multiples of rows is the row operation used in matrix methods.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Solve by graphing both sides; extraneous candidates are flagged
// ---------------------------------------------------------------------------

type GMode = "radical" | "lcd" | "hole" | "exp" | "log";
export function radicalCandidates(a: number, b: number) {
  const disc = 1 - 4 * b + 4 * a;
  if (disc < 0) return [];
  const r = Math.sqrt(disc);
  const xs = disc === 0 ? [(1 - 2 * b) / 2] : [(1 - 2 * b - r) / 2, (1 - 2 * b + r) / 2];
  return xs.map((x) => ({ x, valid: x + b >= -1e-9 && x + a >= -1e-9 }));
}
export function lcdCandidates(k: number) {
  const disc = 1 + 4 * k;
  if (disc < 0) return [];
  const r = Math.sqrt(disc);
  const xs = disc === 0 ? [0.5] : [(1 - r) / 2, (1 + r) / 2];
  return xs.map((x) => ({ x, valid: Math.abs(x) > 1e-9 }));
}
export function logCandidates(a: number, c: number) {
  const r = Math.sqrt(a * a + 4 * c);
  return [(a - r) / 2, (a + r) / 2].map((x) => ({ x, valid: x > 0 && x - a > 0 }));
}

export function GraphSolve({ params }: SimProps) {
  const initMode = str<GMode>(params, "mode", "radical", ["radical", "lcd", "hole", "exp", "log"]);
  const init = { a: num(params, "a", 4, 0, 10), b: num(params, "b", -2, -6, 4), k: num(params, "k", 6, -2, 12), p: num(params, "p", 2, 1, 4), base: num(params, "base", 2, 0.5, 5), c: num(params, "c", 10, 0.5, 40), la: num(params, "la", 3, 1, 6), lc: num(params, "lc", 10, 2, 40) };
  const [mode, setMode] = useState(initMode);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [k, setK] = useState(init.k);
  const [p, setP] = useState(init.p);
  const [base, setBase] = useState(init.base);
  const [c, setC] = useState(init.c);
  const [la, setLa] = useState(init.la);
  const [lc, setLc] = useState(init.lc);
  let f: (x: number) => number, g: (x: number) => number, ghost: ((x: number) => number) | null = null;
  let win = [-6, 10, -4, 8];
  let cands: { x: number; valid: boolean }[] = [];
  let tex = "", work = "", ghostLabel = "";
  const bb = Math.abs(base - 1) < 1e-9 ? 1.05 : base;
  if (mode === "radical") {
    f = (x) => Math.sqrt(x + a); g = (x) => x + b; ghost = (x) => -Math.sqrt(x + a);
    cands = radicalCandidates(a, b);
    tex = `\\sqrt{x + ${a}} = ${lin(1, b)}`;
    work = `x + ${a} = (${lin(1, b)})^2 \\Rightarrow x^2 ${plus(2 * b - 1).replace(" ", "")}x ${plus(b * b - a).replace(" ", "")} = 0`;
    ghostLabel = "dashed: −√(x + a). Squaring can't tell √ from −√, so its crossings sneak in.";
  } else if (mode === "lcd") {
    win = [-6, 8, -6, 8];
    f = (x) => k / x; g = (x) => x - 1;
    cands = lcdCandidates(k);
    tex = `\\frac{${k}}{x} = x - 1`;
    work = `\\times x:\\; ${k} = x^2 - x \\Rightarrow x^2 - x ${plus(-k).replace(" ", "")} = 0,\\; x \\ne 0`;
  } else if (mode === "hole") {
    win = [-8, 8, -16, 16];
    f = (x) => (Math.abs(x - p) < 1e-9 ? NaN : (x * x) / (x - p)); g = (x) => (Math.abs(x - p) < 1e-9 ? NaN : (p * p) / (x - p));
    cands = [{ x: -p, valid: true }, { x: p, valid: false }];
    tex = `\\frac{x^2}{x - ${p}} = \\frac{${p * p}}{x - ${p}}`;
    work = `\\times (x - ${p}):\\; x^2 = ${p * p} \\Rightarrow x = \\pm ${p},\\; x \\ne ${p}`;
  } else if (mode === "exp") {
    const sol = Math.log(c) / Math.log(bb);
    win = [-4, 8, -4, Math.max(10, c * 1.3)];
    f = (x) => bb ** x; g = () => c;
    cands = [{ x: sol, valid: true }];
    tex = `${fmt(bb)}^x = ${fmt(c)}`;
    work = `x = \\log_{${fmt(bb)}} ${fmt(c)} = \\frac{\\ln ${fmt(c)}}{\\ln ${fmt(bb)}} \\approx ${fmt(sol, 4)}`;
  } else {
    win = [-6, 14, -2, 3];
    f = (x) => (x > 0 && x > la ? Math.log10(x) + Math.log10(x - la) : NaN); g = () => Math.log10(lc); ghost = (x) => (x * (x - la) > 0 ? Math.log10(x * (x - la)) : NaN);
    cands = logCandidates(la, lc);
    tex = `\\log x + \\log(x - ${la}) = \\log ${lc}`;
    work = `\\log[x(x - ${la})] = \\log ${lc} \\Rightarrow x^2 - ${la}x - ${lc} = 0`;
    ghostLabel = "dashed: log[x(x − a)], defined for x < 0 too. The condensed form has a bigger domain.";
  }
  const [x0, x1, y0, y1] = win;
  const valid = cands.filter((q) => q.valid), bad = cands.filter((q) => !q.valid);
  return (
    <SimShell
      subject="mathematics"
      title="Solve by graphing both sides"
      onReset={() => { setMode(initMode); setA(init.a); setB(init.b); setK(init.k); setP(init.p); setBase(init.base); setC(init.c); setLa(init.la); setLc(init.lc); }}
      visual={
        <GraphFrame xMin={x0} xMax={x1} yMin={y0} yMax={y1} H={380} label={`Left side (blue) and right side (orange) of the equation. Solutions: ${valid.map((q) => fmt(q.x, 3)).join(", ") || "none"}. Extraneous: ${bad.map((q) => fmt(q.x, 3)).join(", ") || "none"}.`}>
          {(sx, sy) => (
            <>
              {mode === "hole" && <line x1={sx(p)} x2={sx(p)} y1={0} y2={380} stroke="var(--muted)" strokeDasharray="6 5" />}
              {ghost && <path d={fnPath(ghost, x0, x1, sx, sy, y0, y1)} fill="none" stroke="var(--math)" strokeWidth={2} strokeDasharray="6 5" opacity={0.6} />}
              <path d={fnPath(f, x0, x1, sx, sy, y0, y1, 600)} fill="none" stroke="var(--math)" strokeWidth={3.5} />
              <path d={fnPath(g, x0, x1, sx, sy, y0, y1, 600)} fill="none" stroke="var(--chem)" strokeWidth={3} />
              {valid.map((q) => <circle key={`v${q.x}`} cx={sx(q.x)} cy={sy(g(q.x))} r={7} fill="var(--success)" stroke="var(--surface)" strokeWidth={2} />)}
              {bad.map((q) => {
                const yy = mode === "radical" ? q.x + b : mode === "log" ? Math.log10(lc) : 0;
                return (
                  <g key={`b${q.x}`}>
                    <line x1={sx(q.x) - 7} x2={sx(q.x) + 7} y1={sy(yy) - 7} y2={sy(yy) + 7} stroke="var(--danger)" strokeWidth={3} />
                    <line x1={sx(q.x) - 7} x2={sx(q.x) + 7} y1={sy(yy) + 7} y2={sy(yy) - 7} stroke="var(--danger)" strokeWidth={3} />
                  </g>
                );
              })}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Choice label="Equation" value={mode} onChange={setMode} options={[
            { value: "radical", label: "Radical: √(x + a) = x + b" }, { value: "lcd", label: "Rational: k/x = x − 1" }, { value: "hole", label: "Rational: x²/(x − p) = p²/(x − p)" },
            { value: "exp", label: "Exponential: bˣ = c" }, { value: "log", label: "Log: log x + log(x − a) = log c" },
          ]} />
          <EqBox><Tex latex={tex} /></EqBox>
          {mode === "radical" && <><Slider label="a" value={a} min={0} max={10} step={1} onChange={setA} /><Slider label="b" value={b} min={-6} max={4} step={1} onChange={setB} /></>}
          {mode === "lcd" && <Slider label="k" value={k} min={-2} max={12} step={1} onChange={setK} />}
          {mode === "hole" && <Slider label="p" value={p} min={1} max={4} step={1} onChange={setP} />}
          {mode === "exp" && <><Slider label="Base b" value={base} min={0.5} max={5} step={0.05} onChange={setBase} /><Slider label="c" value={c} min={0.5} max={40} step={0.5} onChange={setC} /></>}
          {mode === "log" && <><Slider label="a" value={la} min={1} max={6} step={1} onChange={setLa} /><Slider label="c" value={lc} min={2} max={40} step={1} onChange={setLc} /></>}
          <div className="rounded-lg bg-sunken px-3 py-2 text-sm"><Tex fit latex={work} /></div>
          {ghostLabel && <Note>{ghostLabel}</Note>}
          {mode === "exp" && Math.abs(base - 1) < 1e-9 && <Note>Base 1 is not allowed (1ˣ is always 1); 1.05 is used instead.</Note>}
        </>
      }
      readouts={[
        { label: "Solutions", value: valid.length ? valid.map((q) => fmt(q.x, 3)).join(", ") : "None", emphasis: true },
        { label: "Algebra candidates", value: cands.length ? cands.map((q) => fmt(q.x, 3)).join(", ") : "None (real)" },
        { label: "Extraneous", value: bad.length ? bad.map((q) => fmt(q.x, 3)).join(", ") : "None" },
        { label: "Why rejected", value: bad.length ? (mode === "radical" ? "makes x + b < 0" : mode === "log" ? "log of a negative" : "denominator 0") : "—" },
      ]}
      assumptions={[
        "Solutions are the x-values where the two graphs meet (green). The algebra gives candidates; each must be checked in the original equation.",
        "Squaring both sides, multiplying by an expression that can be 0, or condensing logs can create extraneous candidates (red ×) that are not real solutions.",
        "A √ is never negative, a denominator can't be 0, and a log needs a positive argument.",
        "Logs here are base 10; any base gives the same solutions.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Completing the square and the quadratic formula
// ---------------------------------------------------------------------------

export function quadRoots(a: number, b: number, c: number) {
  const D = b * b - 4 * a * c;
  const axis = -b / (2 * a);
  if (D < 0) return { D, axis, roots: [] as number[] };
  const r = Math.sqrt(D) / (2 * Math.abs(a));
  return { D, axis, roots: D === 0 ? [axis] : [axis - r, axis + r] };
}

export function CompleteSquare({ params }: SimProps) {
  const init = { a: num(params, "a", 1, 1, 4), b: num(params, "b", 6, -10, 10), c: num(params, "c", 5, -12, 12), step: num(params, "step", 1, 1, 5) };
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [c, setC] = useState(init.c);
  const [st, setSt] = useState(init.step);
  const q = quadRoots(a, b, c);
  const h = b / (2 * a);
  const steps = [
    `${a === 1 ? "" : a}x^2 ${plus(b).trim()}x ${plus(c).trim()} = 0 \\quad ax^2 + bx + c = 0`,
    `x^2 + ${fmt(b / a, 3)}x = ${fmt(-c / a, 3)} \\quad x^2 + \\tfrac{b}{a}x = -\\tfrac{c}{a}`,
    `x^2 + ${fmt(b / a, 3)}x + ${fmt(h * h, 3)} = ${fmt(h * h - c / a, 3)} \\quad \\text{add } \\left(\\tfrac{b}{2a}\\right)^2`,
    `\\left(x ${plus(h, 3).trim()}\\right)^2 = ${fmt(q.D / (4 * a * a), 4)} \\quad \\left(x + \\tfrac{b}{2a}\\right)^2 = \\tfrac{b^2 - 4ac}{4a^2}`,
    `x = ${fmt(-h, 3)} \\pm \\sqrt{${fmt(q.D / (4 * a * a), 4)}} \\quad x = \\tfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}`,
  ];
  const W = 480, H = 300, u = 14, X = 20, Y = 40, xs = 120;
  const hp = Math.abs(h) * u;
  const neg = h < 0;
  const gx0 = 260, gw = 210;
  const xr = Math.max(4, Math.abs(q.axis) + 4);
  const f = (x: number) => a * x * x + b * x + c;
  const yv = f(q.axis);
  const ymin = Math.min(-2, yv - 1), ymax = Math.max(f(q.axis - xr), 6);
  const gsx = (x: number) => gx0 + ((x - (q.axis - xr)) / (2 * xr)) * gw;
  const gsy = (y: number) => 280 - ((y - ymin) / (ymax - ymin)) * 240;
  let path = "";
  for (let i = 0; i <= 120; i++) { const x = q.axis - xr + (2 * xr * i) / 120; path += `${i ? "L" : "M"}${gsx(x).toFixed(1)},${gsy(f(x)).toFixed(1)}`; }
  return (
    <SimShell
      subject="mathematics"
      title="Completing the square"
      onReset={() => { setA(init.a); setB(init.b); setC(init.c); setSt(init.step); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Area model: x² plus two strips of ${fmt(Math.abs(h), 3)} by x, completed by a corner square of area ${fmt(h * h, 3)}. Graph of y = ${a}x² + ${b}x + ${c} with axis x = ${fmt(q.axis, 3)} and ${q.roots.length} real root(s).`} className="block h-auto w-full">
          <text x={X} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">x² + {fmt(b / a, 2)}x as area</text>
          <rect x={X} y={Y} width={xs} height={xs} fill="var(--math)" fillOpacity={0.25} stroke="var(--math)" strokeWidth={2} />
          <text x={X + xs / 2} y={Y + xs / 2 + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">x²</text>
          {st >= 2 && hp > 0 && (
            <>
              <rect x={X + xs} y={Y} width={hp} height={xs} fill={neg ? "var(--danger)" : "var(--physics)"} fillOpacity={0.3} stroke={neg ? "var(--danger)" : "var(--physics)"} strokeWidth={2} />
              <rect x={X} y={Y + xs} width={xs} height={hp} fill={neg ? "var(--danger)" : "var(--physics)"} fillOpacity={0.3} stroke={neg ? "var(--danger)" : "var(--physics)"} strokeWidth={2} />
              <text x={X + xs + hp / 2} y={Y - 6} textAnchor="middle" fontSize="12" fill="var(--ink)">{fmt(Math.abs(h), 2)}</text>
            </>
          )}
          {st >= 3 && hp > 0 && <rect x={X + xs} y={Y + xs} width={hp} height={hp} fill="var(--chem)" fillOpacity={0.55} stroke="var(--chem)" strokeWidth={2} strokeDasharray={st === 3 ? "5 3" : undefined} />}
          {st >= 3 && <text x={X} y={Y + xs + hp + 22} fontSize="12" fill="var(--chem)">corner: ({fmt(Math.abs(h), 2)})² = {fmt(h * h, 3)}</text>}
          {st >= 2 && neg && <text x={X} y={Y + xs + hp + 40} fontSize="12" fill="var(--danger)">red strips are subtracted (b/a &lt; 0)</text>}
          <line x1={gx0} x2={gx0 + gw} y1={gsy(0)} y2={gsy(0)} stroke="var(--muted)" />
          <path d={path} fill="none" stroke="var(--math)" strokeWidth={3} />
          <line x1={gsx(q.axis)} x2={gsx(q.axis)} y1={30} y2={285} stroke="var(--physics)" strokeDasharray="5 4" />
          <text x={gsx(q.axis)} y={24} textAnchor="middle" fontSize="12" fill="var(--physics)">x = {fmt(q.axis, 2)}</text>
          {q.roots.map((r) => <circle key={r} cx={gsx(r)} cy={gsy(0)} r={6} fill="var(--chem)" />)}
        </svg>
      }
      controls={
        <>
          <Slider label="a" value={a} min={1} max={4} step={1} onChange={setA} />
          <Slider label="b" value={b} min={-10} max={10} step={1} onChange={setB} />
          <Slider label="c" value={c} min={-12} max={12} step={1} onChange={setC} />
          <Slider label="Derivation step" value={st} min={1} max={5} step={1} onChange={setSt} />
          <EqBox><Tex fit latex={steps[st - 1]} /></EqBox>
        </>
      }
      readouts={[
        { label: "Discriminant b² − 4ac", value: q.D, emphasis: true },
        { label: "Roots", value: q.roots.length ? q.roots.map((r) => fmt(r, 3)).join(", ") : "None (real)" },
        { label: "Axis −b/(2a)", value: fmt(q.axis, 3) },
        { label: "Distance to each root", value: q.D >= 0 ? `√D/(2a) = ${fmt(Math.sqrt(q.D) / (2 * a), 3)}` : "—" },
      ]}
      assumptions={[
        "Dividing by a makes the x² coefficient 1. Half of b/a is added to two sides of the x² square; the missing corner (b/2a)² completes it.",
        "Adding the corner to both sides keeps the equation balanced, and the left side becomes a perfect square (x + b/2a)².",
        "Taking square roots gives x = −b/2a ± √(b² − 4ac)/(2a): the roots sit symmetrically about the axis x = −b/2a.",
        "D > 0: two real roots; D = 0: one; D < 0: none, because a square cannot be negative.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Quadratic models
// ---------------------------------------------------------------------------

type QMode = "projectile" | "fence" | "revenue" | "fit";
export function fitQuadratic(pts: [number, number][]) {
  const det3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const M = pts.map(([x]) => [x * x, x, 1]);
  const D = det3(M);
  if (Math.abs(D) < 1e-12) return null;
  const col = (j: number) => det3(M.map((row, i) => row.map((v, k) => (k === j ? pts[i][1] : v))));
  return { a: col(0) / D, b: col(1) / D, c: col(2) / D };
}

export function QuadraticModels({ params }: SimProps) {
  const initMode = str<QMode>(params, "mode", "projectile", ["projectile", "fence", "revenue", "fit"]);
  const reduce = usePrefersReducedMotion();
  const init = { v0: num(params, "v0", 64, 0, 96), h0: num(params, "h0", 6, 0, 100), P: num(params, "P", 80, 20, 200), q0: num(params, "q0", 400, 100, 800), k: num(params, "k", 20, 5, 50), y1: num(params, "y1", 2, -8, 8), y2: num(params, "y2", 6, -8, 8), y3: num(params, "y3", 4, -8, 8) };
  const [mode, setMode] = useState(initMode);
  const [v0, setV0] = useState(init.v0);
  const [h0, setH0] = useState(init.h0);
  const [P, setPP] = useState(init.P);
  const [q0, setQ0] = useState(init.q0);
  const [k, setK] = useState(init.k);
  const [ys, setYs] = useState([init.y1, init.y2, init.y3]);
  const [x, setX] = useState(1);
  const [play, setPlay] = useState(false);
  let f: (t: number) => number, xMax: number, vx: number, xl: string, yl: string, unit = "";
  let fitInfo: ReturnType<typeof fitQuadratic> = null;
  if (mode === "projectile") {
    f = (t) => -16 * t * t + v0 * t + h0;
    xMax = (v0 + Math.sqrt(v0 * v0 + 64 * h0)) / 32 || 1;
    vx = v0 / 32; xl = "t (s)"; yl = "h (ft)"; unit = "ft";
  } else if (mode === "fence") {
    f = (w) => w * (P / 2 - w); xMax = P / 2; vx = P / 4; xl = "width (ft)"; yl = "area (ft²)"; unit = "ft²";
  } else if (mode === "revenue") {
    f = (p) => p * (q0 - k * p); xMax = q0 / k; vx = q0 / (2 * k); xl = "price ($)"; yl = "revenue ($)"; unit = "$";
  } else {
    fitInfo = fitQuadratic([[1, ys[0]], [3, ys[1]], [5, ys[2]]]);
    const F = fitInfo ?? { a: 0, b: 0, c: 0 };
    f = (t) => F.a * t * t + F.b * t + F.c; xMax = 6; vx = F.a !== 0 ? -F.b / (2 * F.a) : NaN; xl = "x"; yl = "y";
  }
  const xc = Math.min(x, xMax);
  useAnimation(play && mode === "projectile", (dt) => setX((t) => { const n = t + dt; if (n >= xMax) { setPlay(false); return xMax; } return n; }));
  const yMaxV = mode === "fit" ? 10 : Math.max(f(vx), 1) * 1.15;
  const yMinV = mode === "fit" ? -10 : 0;
  const xMin = mode === "fit" ? -1 : 0;
  const xTop = mode === "fit" ? 7 : xMax * 1.05;
  const W = 480, H = 340;
  const side = mode === "projectile" || mode === "fence";
  return (
    <SimShell
      subject="mathematics"
      title="Modeling with quadratics"
      onReset={() => { setMode(initMode); setV0(init.v0); setH0(init.h0); setPP(init.P); setQ0(init.q0); setK(init.k); setYs([init.y1, init.y2, init.y3]); setX(1); setPlay(false); }}
      visual={
        <div className={side ? "grid grid-cols-[minmax(0,1fr)_5.5rem]" : ""}>
          <GraphFrame xMin={xMin} xMax={xTop} yMin={yMinV} yMax={yMaxV} W={W} H={H} pad={0} xLabel={xl} yLabel={yl} label={`Graph of the model; vertex at ${fmt(vx, 2)} with value ${fmt(f(vx), 2)}.`}>
            {(sx, sy) => (
              <>
                <path d={fnPath(f, xMin, xTop, sx, sy, yMinV, yMaxV)} fill="none" stroke="var(--math)" strokeWidth={3.5} />
                {Number.isFinite(vx) && <><line x1={sx(vx)} x2={sx(vx)} y1={0} y2={H} stroke="var(--physics)" strokeDasharray="5 4" /><circle cx={sx(vx)} cy={sy(f(vx))} r={6} fill="var(--physics)" /></>}
                {mode === "fit" ? [1, 3, 5].map((px, i) => <circle key={px} cx={sx(px)} cy={sy(ys[i])} r={7} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />) : <circle cx={sx(xc)} cy={sy(f(xc))} r={7} fill="var(--chem)" />}
              </>
            )}
          </GraphFrame>
          {mode === "projectile" && (
            <svg viewBox="0 0 80 340" role="img" aria-label={`Ball at height ${fmt(f(xc))} feet`} className="block h-full w-full border-l border-line">
              <line x1={10} x2={70} y1={330} y2={330} stroke="var(--ink)" strokeWidth={2} />
              <circle cx={40} cy={330 - (f(xc) / yMaxV) * 330} r={8} fill="var(--chem)" />
              <line x1={40} x2={40} y1={330} y2={330 - (f(vx) / yMaxV) * 330} stroke="var(--physics)" strokeDasharray="3 4" />
            </svg>
          )}
          {mode === "fence" && (
            <svg viewBox="0 0 80 340" role="img" aria-label={`Rectangle ${fmt(xc)} by ${fmt(P / 2 - xc)} feet`} className="block h-full w-full border-l border-line">
              <rect x={40 - (xc / (P / 2)) * 35} y={170 - ((P / 2 - xc) / (P / 2)) * 150} width={(xc / (P / 2)) * 70} height={((P / 2 - xc) / (P / 2)) * 300} fill="var(--math)" fillOpacity={0.25} stroke="var(--math)" strokeWidth={2} />
            </svg>
          )}
        </div>
      }
      controls={
        <>
          <Choice label="Model" value={mode} onChange={(m) => { setMode(m); setX(m === "projectile" ? 0 : m === "fence" ? 10 : m === "revenue" ? 5 : 1); setPlay(false); }} options={[
            { value: "projectile", label: "Projectile height" }, { value: "fence", label: "Fence: maximize area" }, { value: "revenue", label: "Ticket price: maximize revenue" }, { value: "fit", label: "Quadratic through 3 points" },
          ]} />
          {mode === "projectile" && (
            <>
              <EqBox><Tex latex={`h(t) = -16t^2 + ${v0}t + ${h0}`} /></EqBox>
              <Slider label="Launch speed v₀" value={v0} min={0} max={96} step={4} unit="ft/s" onChange={setV0} />
              <Slider label="Launch height h₀" value={h0} min={0} max={100} step={2} unit="ft" onChange={setH0} />
              <Slider label="Time t" value={xc} min={0} max={Number(xMax.toFixed(2))} step={0.05} unit="s" onChange={(v) => { setX(v); setPlay(false); }} />
              <Button size="sm" variant="secondary" onClick={() => { if (reduce) { setX(xMax); return; } if (xc >= xMax - 1e-6) setX(0); setPlay((p) => !p); }}>{play ? "Pause" : "Launch"}</Button>
            </>
          )}
          {mode === "fence" && (
            <>
              <EqBox><Tex latex={`A(w) = w\\left(\\tfrac{${P}}{2} - w\\right)`} /></EqBox>
              <Slider label="Fence length (perimeter)" value={P} min={20} max={200} step={4} unit="ft" onChange={setPP} />
              <Slider label="Width w" value={xc} min={0} max={P / 2} step={1} unit="ft" onChange={setX} />
            </>
          )}
          {mode === "revenue" && (
            <>
              <EqBox><Tex latex={`R(p) = p(${q0} - ${k}p)`} /></EqBox>
              <Slider label="Tickets sold at $0" value={q0} min={100} max={800} step={20} onChange={setQ0} />
              <Slider label="Tickets lost per $1" value={k} min={5} max={50} step={1} onChange={setK} />
              <Slider label="Price p" value={xc} min={0} max={Number(xMax.toFixed(2))} step={0.5} unit="$" onChange={setX} />
            </>
          )}
          {mode === "fit" && (
            <>
              <EqBox><Tex fit latex={fitInfo ? `y = ${fmt(fitInfo.a, 3)}x^2 ${plus(fitInfo.b, 3).trim()}x ${plus(fitInfo.c, 3).trim()}` : "\\text{no quadratic}"} /></EqBox>
              {[1, 3, 5].map((px, i) => <Slider key={px} label={`y at x = ${px}`} value={ys[i]} min={-8} max={8} step={1} onChange={(v) => setYs((o) => o.map((q, j) => (j === i ? v : q)))} />)}
              <Note>Each point gives one equation a·x² + b·x + c = y; three points give a system of three equations.</Note>
            </>
          )}
        </>
      }
      readouts={mode === "fit" ? [
        { label: "a", value: fitInfo ? fmt(fitInfo.a, 4) : "—", emphasis: true },
        { label: "b", value: fitInfo ? fmt(fitInfo.b, 4) : "—" },
        { label: "c", value: fitInfo ? fmt(fitInfo.c, 4) : "—" },
        { label: "Shape", value: !fitInfo ? "—" : fitInfo.a === 0 ? "Points are collinear: a line" : fitInfo.a > 0 ? "Opens up" : "Opens down" },
      ] : [
        { label: mode === "projectile" ? "Max height" : mode === "fence" ? "Max area" : "Max revenue", value: `${fmt(f(vx), 2)} ${unit}`, emphasis: true },
        { label: mode === "projectile" ? "at time" : mode === "fence" ? "at width" : "at price", value: `${fmt(vx, 2)}${mode === "projectile" ? " s" : mode === "fence" ? " ft" : " $"}` },
        { label: "Current value", value: `${fmt(f(xc), 2)} ${unit}` },
        { label: mode === "projectile" ? "Lands at" : "Sensible domain", value: mode === "projectile" ? `${fmt(xMax, 2)} s` : `0 to ${fmt(xMax, 2)}` },
      ]}
      assumptions={[
        "Projectile: h(t) = −16t² + v₀t + h₀ in feet (g ≈ 32 ft/s²), ignoring air resistance; in metres use −4.9t².",
        "The vertex x = −b/(2a) gives the maximum when a < 0: peak time v₀/32, square pen w = P/4, best price q₀/(2k).",
        "Only part of each parabola makes sense: time from launch to landing, widths from 0 to P/2, prices that sell at least 0 tickets.",
        "Three points with different x-values determine exactly one quadratic (or a line if they are collinear).",
      ]}
    />
  );
}
