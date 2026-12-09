// Group m1, expressions: order of operations as an expression tree, algebra
// tiles, properties of real numbers, exponent rules, radicals and factoring.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Choice, EqBox, gcd, Note, polyLatex, str } from "./m1-common";

// ---------------------------------------------------------------------------
// Expression parser and step-by-step evaluator
// ---------------------------------------------------------------------------

export type Node =
  | { id: number; t: "num"; v: number; sub?: boolean }
  | { id: number; t: "var"; name: string }
  | { id: number; t: "bin"; op: "+" | "-" | "*" | "/" | "÷" | "^"; l: Node; r: Node; implicit?: boolean }
  | { id: number; t: "neg"; e: Node }
  | { id: number; t: "abs"; e: Node }
  | { id: number; t: "paren"; e: Node };

type Tok = { k: "num"; v: number } | { k: "var"; name: string } | { k: "op"; op: string; implicit?: boolean };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const prevValue = () => {
    const p = out[out.length - 1];
    return p && (p.k === "num" || p.k === "var" || (p.k === "op" && p.op === ")"));
  };
  while (i < src.length) {
    const ch = src[i];
    if (ch === " ") { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      if (prevValue()) out.push({ k: "op", op: "*", implicit: true });
      out.push({ k: "num", v: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      if (prevValue()) out.push({ k: "op", op: "*", implicit: true });
      out.push({ k: "var", name: ch });
      i++;
      continue;
    }
    if (ch === "(" && prevValue()) out.push({ k: "op", op: "*", implicit: true });
    out.push({ k: "op", op: ch });
    i++;
  }
  return out;
}

/** Parse with the usual precedence, or with `flat` every binary operator is equal and left-to-right. */
export function parseExpr(src: string, flat = false): Node {
  const toks = tokenize(src);
  let pos = 0;
  let id = 0;
  const prec = (op: string) => (flat ? 1 : op === "+" || op === "-" ? 1 : op === "^" ? 4 : 2);
  const primary = (): Node => {
    const t = toks[pos++];
    if (!t) throw new Error("Unexpected end");
    if (t.k === "num") return { id: id++, t: "num", v: t.v };
    if (t.k === "var") return { id: id++, t: "var", name: t.name };
    if (t.op === "-") return { id: id++, t: "neg", e: expr(flat ? 2 : 3) };
    if (t.op === "(") { const e = expr(0); pos++; return { id: id++, t: "paren", e }; }
    if (t.op === "|") { const e = expr(0); pos++; return { id: id++, t: "abs", e }; }
    throw new Error(`Unexpected ${t.op}`);
  };
  const expr = (minPrec: number): Node => {
    let left = primary();
    for (;;) {
      const t = toks[pos];
      if (!t || t.k !== "op" || !"+-*/÷^".includes(t.op)) break;
      const p = prec(t.op);
      if (p < minPrec) break;
      pos++;
      const right = expr(t.op === "^" && !flat ? p : p + 1);
      left = { id: id++, t: "bin", op: t.op as "+", l: left, r: right, implicit: t.implicit };
    }
    return left;
  };
  return expr(0);
}

const isVal = (n: Node): boolean => n.t === "num" || (n.t === "paren" && isVal(n.e));
const valOf = (n: Node): number => (n.t === "num" ? n.v : n.t === "paren" ? valOf(n.e) : NaN);

export function substitute(n: Node, vars: Record<string, number>): Node {
  switch (n.t) {
    case "var": return { id: n.id, t: "num", v: vars[n.name] ?? 0, sub: true };
    case "num": return n;
    case "bin": return { ...n, l: substitute(n.l, vars), r: substitute(n.r, vars) };
    default: return { ...n, e: substitute(n.e, vars) };
  }
}

function apply(op: string, a: number, b: number) {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": case "÷": return b === 0 ? NaN : a / b;
    default: return a ** b;
  }
}

/** The next reducible node in evaluation order (leftmost innermost), or null. */
export function nextStep(n: Node): Node | null {
  if (n.t === "num" || n.t === "var") return null;
  if (n.t === "bin") return nextStep(n.l) ?? nextStep(n.r) ?? (isVal(n.l) && isVal(n.r) ? n : null);
  const inner = nextStep(n.e);
  if (inner) return inner;
  return n.t !== "paren" && isVal(n.e) ? n : null;
}

function reduce(n: Node, target: number): Node {
  if (n.id === target) {
    const v = n.t === "bin" ? apply(n.op, valOf(n.l), valOf(n.r)) : n.t === "neg" ? -valOf(n.e) : n.t === "abs" ? Math.abs(valOf(n.e)) : NaN;
    return { id: n.id, t: "num", v };
  }
  if (n.t === "bin") return { ...n, l: reduce(n.l, target), r: reduce(n.r, target) };
  if (n.t === "neg" || n.t === "abs" || n.t === "paren") return { ...n, e: reduce(n.e, target) };
  return n;
}

/** All evaluation states from the substituted expression to a single number. */
export function evalSteps(root: Node) {
  const states: { tree: Node; next: number | null }[] = [];
  let cur = root;
  for (let i = 0; i < 40; i++) {
    const nx = nextStep(cur);
    states.push({ tree: cur, next: nx ? nx.id : null });
    if (!nx) break;
    cur = reduce(cur, nx.id);
  }
  return states;
}
export const evaluate = (src: string, vars: Record<string, number> = {}, flat = false) => {
  const st = evalSteps(substitute(parseExpr(src, flat), vars));
  return valOf(st[st.length - 1].tree);
};

const numTex = (v: number) => (Number.isFinite(v) ? fmt(v, 4) : "\\text{undefined}");
export function toTex(n: Node, hl: number | null = null): string {
  const wrap = (s: string) => (n.id === hl ? `\\boxed{${s}}` : s);
  switch (n.t) {
    case "num": return wrap(numTex(n.v));
    case "var": return wrap(n.name);
    case "paren": return isVal(n.e) && n.e.t === "num" ? (valOf(n.e) < 0 ? `(${toTex(n.e, hl)})` : toTex(n.e, hl)) : wrap(`\\left(${toTex(n.e, hl)}\\right)`);
    case "abs": return wrap(`\\left|${toTex(n.e, hl)}\\right|`);
    case "neg": {
      const c = toTex(n.e, hl);
      const needs = n.e.t === "bin" && (n.e.op === "+" || n.e.op === "-") || (n.e.t === "num" && n.e.v < 0);
      return wrap(`-${needs ? `(${c})` : c}`);
    }
    case "bin": {
      const L = toTex(n.l, hl);
      const negR = (n.r.t === "num" && n.r.v < 0) || n.r.t === "neg";
      const R = negR && n.op !== "/" && n.op !== "^" ? `(${toTex(n.r, hl)})` : toTex(n.r, hl);
      if (n.op === "/") return wrap(`\\frac{${L}}{${toTex(n.r, hl)}}`);
      if (n.op === "^") {
        const base = n.l.t === "bin" || n.l.t === "neg" || (n.l.t === "num" && n.l.v < 0) ? `\\left(${L}\\right)` : L;
        return wrap(`{${base}}^{${toTex(n.r, hl)}}`);
      }
      if (n.op === "*") {
        if (n.implicit && n.r.t === "var") return wrap(`${L}${R}`);
        if (n.implicit && n.r.t === "paren") return wrap(`${L}${R}`);
        if (n.implicit && n.r.t === "num" && n.r.sub) return wrap(`${L}(${toTex(n.r, hl)})`);
        if (n.implicit && n.r.t === "bin" && n.r.op === "^") return wrap(`${L}${n.r.l.t === "num" ? "\\cdot " : ""}${R}`);
        return wrap(`${L} \\times ${R}`);
      }
      return wrap(`${L} ${n.op === "÷" ? "\\div" : n.op} ${R}`);
    }
  }
}

type Laid = { id: number; x: number; y: number; label: string; kids: number[]; leaf: boolean };
function layoutTree(root: Node) {
  const out: Laid[] = [];
  let leaf = 0;
  const walk = (n: Node, depth: number): number => {
    if (n.t === "paren") return walk(n.e, depth);
    if (n.t === "num" || n.t === "var") {
      out.push({ id: n.id, x: leaf++, y: depth, label: n.t === "num" ? (Number.isFinite(n.v) ? fmt(n.v, 3) : "undef") : n.name, kids: [], leaf: true });
      return out.length - 1;
    }
    const kids = n.t === "bin" ? [walk(n.l, depth + 1), walk(n.r, depth + 1)] : [walk(n.e, depth + 1)];
    const x = kids.reduce((s, k) => s + out[k].x, 0) / kids.length;
    const label = n.t === "bin" ? (n.op === "*" ? "×" : n.op === "/" || n.op === "÷" ? "÷" : n.op === "-" ? "−" : n.op) : n.t === "neg" ? "−( )" : "| |";
    out.push({ id: n.id, x, y: depth, label, kids, leaf: false });
    return out.length - 1;
  };
  walk(root, 0);
  return { nodes: out, leaves: Math.max(1, leaf) };
}

type VarDef = { name: string; min: number; max: number; step: number; def: number };
const EXPRS: Record<string, { label: string; src: string; vars?: VarDef[]; unit?: string; note?: string }> = {
  basic: { label: "2 + 3 × 4 − 5", src: "2 + 3*4 - 5" },
  grouped: { label: "(2 + 3) × 4 − 5", src: "(2 + 3)*4 - 5" },
  divmul: { label: "24 ÷ 4 × 2", src: "24 ÷ 4*2", note: "Multiplication and division share a level: work left to right." },
  power: { label: "3 + 2 × 4²", src: "3 + 2*4^2" },
  nested: { label: "18 − 2 × (7 − 4)²", src: "18 - 2*(7 - 4)^2" },
  fraction: { label: "(12 + 6)/(5 − 2) + 1", src: "(12 + 6)/(5 - 2) + 1", note: "A fraction bar groups its whole top and its whole bottom." },
  abs: { label: "|3 − 10| + 2 × 3", src: "|3 - 10| + 2*3", note: "Absolute-value bars group like parentheses." },
  linear: { label: "4n + 3", src: "4n + 3", vars: [{ name: "n", min: -10, max: 10, step: 1, def: 5 }] },
  negsq: { label: "−x²", src: "-x^2", vars: [{ name: "x", min: -6, max: 6, step: 1, def: -3 }], note: "The exponent applies to x only, then take the opposite." },
  negsq2: { label: "(−x)²", src: "(-x)^2", vars: [{ name: "x", min: -6, max: 6, step: 1, def: -3 }] },
  quad: { label: "x² − 3x + 2", src: "x^2 - 3x + 2", vars: [{ name: "x", min: -6, max: 6, step: 1, def: -2 }] },
  twovar: { label: "3x − 2y", src: "3x - 2y", vars: [{ name: "x", min: -8, max: 8, step: 1, def: 4 }, { name: "y", min: -8, max: 8, step: 1, def: -5 }] },
  celsius: { label: "C = 5(F − 32)/9", src: "5(F - 32)/9", vars: [{ name: "F", min: -40, max: 212, step: 1, def: 68 }], unit: "°C" },
  height: { label: "h = −16t² + 48t + 5", src: "-16t^2 + 48t + 5", vars: [{ name: "t", min: 0, max: 3.25, step: 0.25, def: 1 }], unit: "ft" },
};

export function ExpressionTree({ params }: SimProps) {
  const initKey = str(params, "expr", "basic", Object.keys(EXPRS));
  const [key, setKeyRaw] = useState(initKey);
  const E = EXPRS[key];
  const defaults = (k: string) => Object.fromEntries((EXPRS[k].vars ?? []).map((v) => [v.name, num(params, v.name, v.def, v.min, v.max)]));
  const [vars, setVars] = useState<Record<string, number>>(() => defaults(initKey));
  const [step, setStep] = useState(0);
  const setKey = (k: string) => { setKeyRaw(k); setVars(defaults(k)); setStep(0); };
  const states = evalSteps(substitute(parseExpr(E.src), vars));
  const last = states.length - 1;
  const s = Math.min(step, last);
  const cur = states[s];
  const result = valOf(states[last].tree);
  const flat = evaluate(E.src, vars, true);
  const { nodes, leaves } = layoutTree(cur.tree);
  const W = 480, depth = Math.max(...nodes.map((n) => n.y)) + 1;
  const H = Math.max(160, depth * 62 + 30);
  const sx = (x: number) => ((x + 1) * W) / (leaves + 1);
  const sy = (y: number) => 34 + y * 62;
  const byIdx = nodes;
  return (
    <SimShell
      subject="mathematics"
      title="Order of operations, step by step"
      onReset={() => { setKeyRaw(initKey); setVars(defaults(initKey)); setStep(0); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Expression tree for ${E.label}, step ${s} of ${last}. ${cur.next === null ? `Final value ${numTex(result)}.` : "The highlighted operation is done next."}`} className="block h-auto w-full">
          {byIdx.map((n) => n.kids.map((k) => <line key={`${n.id}-${k}`} x1={sx(n.x)} y1={sy(n.y)} x2={sx(byIdx[k].x)} y2={sy(byIdx[k].y)} stroke="var(--line)" strokeWidth={2.5} />))}
          {byIdx.map((n) => {
            const next = n.id === cur.next;
            return (
              <g key={n.id}>
                {n.leaf ? (
                  <rect x={sx(n.x) - 24} y={sy(n.y) - 15} width={48} height={30} rx={8} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.5} />
                ) : (
                  <circle cx={sx(n.x)} cy={sy(n.y)} r={19} fill={next ? "var(--math)" : "var(--sunken)"} fillOpacity={next ? 0.9 : 1} stroke={next ? "var(--math)" : "var(--line)"} strokeWidth={next ? 3 : 1.5} />
                )}
                <text x={sx(n.x)} y={sy(n.y) + 5} textAnchor="middle" fontSize={n.label.length > 4 ? 12 : 15} fontWeight="700" fill={next ? "var(--surface)" : "var(--ink)"}>{n.label}</text>
              </g>
            );
          })}
        </svg>
      }
      controls={
        <>
          <Choice label="Expression" value={key} onChange={setKey} options={Object.entries(EXPRS).map(([k, v]) => ({ value: k, label: v.label }))} />
          {(E.vars ?? []).map((v) => (
            <Slider key={v.name} label={`${v.name} =`} value={vars[v.name]} min={v.min} max={v.max} step={v.step} onChange={(x) => { setVars((o) => ({ ...o, [v.name]: x })); setStep(0); }} />
          ))}
          <EqBox><Tex fit latex={toTex(cur.tree, cur.next)} /></EqBox>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setStep(Math.max(0, s - 1))} disabled={s === 0}>Back</Button>
            <Button size="sm" onClick={() => setStep(Math.min(last, s + 1))} disabled={s === last}>Next step</Button>
            <span className="text-sm text-muted tabular-nums">Step {s} of {last}</span>
          </div>
          {E.note && <Note>{E.note}</Note>}
          {E.vars && <Note>Substituted values go in parentheses so their signs stay attached.</Note>}
        </>
      }
      readouts={[
        { label: "Value", value: `${numTex(result).replace("\\text{undefined}", "undefined")}${E.unit ? ` ${E.unit}` : ""}`, emphasis: true },
        { label: "Operations", value: last },
        { label: "Strictly left to right", value: Number.isFinite(flat) ? fmt(flat, 4) : "undefined" },
        { label: "Same answer?", value: Math.abs(flat - result) < 1e-9 ? "Yes, this time" : "No: order matters" },
      ]}
      assumptions={[
        "Order: grouping (parentheses, fraction bars, absolute value) first, then exponents, then multiplication and division left to right, then addition and subtraction left to right.",
        "The tree is built from that order: an operation can only be done once both of its branches are single numbers, so lower branches go first.",
        "A leading minus, as in −x², is the opposite of x², so the exponent goes first. (−x)² squares the negative number.",
        "'Strictly left to right' ignores the order of operations to show why a shared convention is needed.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Algebra tiles: combining like terms, adding and subtracting polynomials
// ---------------------------------------------------------------------------

type Kind = 2 | 1 | 0;
const TILE: Record<Kind, [number, number]> = { 2: [34, 34], 1: [34, 11], 0: [11, 11] };
const tileFill = (pos: boolean, kind: Kind) => (pos ? (kind === 2 ? "var(--math)" : kind === 1 ? "var(--physics)" : "var(--chem)") : "var(--danger)");

function TileRow({ x, y, kind, count, maxW, crossed = 0 }: { x: number; y: number; kind: Kind; count: number; maxW: number; crossed?: number }) {
  const [w, h] = TILE[kind];
  const gap = 4;
  const per = Math.max(1, Math.floor(maxW / (w + gap)));
  return (
    <g>
      {Array.from({ length: Math.abs(count) }, (_, i) => {
        const tx = x + (i % per) * (w + gap), ty = y + Math.floor(i / per) * (h + gap);
        return (
          <g key={i} opacity={i < crossed ? 0.35 : 1}>
            <rect x={tx} y={ty} width={w} height={h} rx={2} fill={tileFill(count > 0, kind)} fillOpacity={0.55} stroke={tileFill(count > 0, kind)} strokeWidth={1.5} />
            {i < crossed && <line x1={tx} y1={ty} x2={tx + w} y2={ty + h} stroke="var(--ink)" strokeWidth={1.5} />}
          </g>
        );
      })}
    </g>
  );
}
const rowsH = (kind: Kind, count: number, maxW: number) => {
  const [w, h] = TILE[kind];
  const per = Math.max(1, Math.floor(maxW / (w + 4)));
  return count === 0 ? 0 : Math.ceil(Math.abs(count) / per) * (h + 4);
};

/** Combine P and Q (or P − Q) coefficient-wise: [x², x, 1]. */
export const combinePoly = (p: number[], q: number[], op: "add" | "subtract") => p.map((c, i) => c + (op === "add" ? q[i] : -q[i]));
export function classifyPoly(c: number[]) {
  const terms = c.filter((v) => v !== 0).length;
  const deg = c[0] !== 0 ? 2 : c[1] !== 0 ? 1 : 0;
  const name = terms === 0 ? "zero polynomial" : terms === 1 ? "monomial" : terms === 2 ? "binomial" : "trinomial";
  return { terms, deg, name };
}

export function AlgebraTiles({ params }: SimProps) {
  const initOp = str<"add" | "subtract">(params, "op", "add", ["add", "subtract"]);
  const initStage = str<"written" | "grouped" | "simplified">(params, "stage", "written", ["written", "grouped", "simplified"]);
  const P0 = [num(params, "p2", 0, -5, 5), num(params, "p1", 7, -5, 7), num(params, "p0", 4, -9, 9)];
  const Q0 = [num(params, "q2", 0, -5, 5), num(params, "q1", -2, -5, 7), num(params, "q0", 9, -9, 9)];
  const [op, setOp] = useState(initOp);
  const [stage, setStage] = useState(initStage);
  const [P, setP] = useState(P0);
  const [Q, setQ] = useState(Q0);
  const R = combinePoly(P, Q, op);
  const Qs = op === "add" ? Q : Q.map((c) => -c);
  const W = 480;
  const kinds: Kind[] = [2, 1, 0];
  let H = 300;
  let fig: ReactNode;
  if (stage === "written") {
    const half = 226;
    let y1 = 40, y2 = 40;
    const left = kinds.map((k, i) => { const y = y1; y1 += rowsH(k, P[i], half - 16) + 8; return <TileRow key={k} x={14} y={y} kind={k} count={P[i]} maxW={half - 16} />; });
    const right = kinds.map((k, i) => { const y = y2; y2 += rowsH(k, Q[i], half - 16) + 8; return <TileRow key={k} x={W - half + 6} y={y} kind={k} count={Q[i]} maxW={half - 16} />; });
    H = Math.max(y1, y2, 120) + 16;
    fig = (
      <>
        <rect x={6} y={8} width={half} height={H - 14} rx={10} fill="none" stroke="var(--line)" />
        <rect x={W - half - 6} y={8} width={half} height={H - 14} rx={10} fill="none" stroke="var(--line)" />
        <text x={14} y={28} fontSize="13" fontWeight="700" fill="var(--ink)">First: {polyLatex(P).replace(/\^\{2\}/g, "²")}</text>
        <text x={W - half + 2} y={28} fontSize="13" fontWeight="700" fill="var(--ink)">Second: {polyLatex(Q).replace(/\^\{2\}/g, "²")}</text>
        <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--ink)">{op === "add" ? "+" : "−"}</text>
        {left}{right}
      </>
    );
  } else {
    const blocks: ReactNode[] = [];
    let y = 16;
    kinds.forEach((k, i) => {
      const a = P[i], b = Qs[i];
      const pos = Math.max(0, a) + Math.max(0, b), neg = Math.min(0, a) + Math.min(0, b);
      const pairs = Math.min(pos, -neg);
      const label = k === 2 ? "x² tiles" : k === 1 ? "x tiles" : "1 tiles";
      if (stage === "grouped") {
        if (pos === 0 && neg === 0) return;
        const hb = Math.max(rowsH(k, pos, 360), 0);
        blocks.push(<text key={`t${k}`} x={8} y={y + 12} fontSize="12" fontWeight="700" fill="var(--muted)">{label}</text>);
        blocks.push(<TileRow key={`p${k}`} x={100} y={y} kind={k} count={pos} maxW={360} crossed={pairs} />);
        const y2 = y + hb + 4;
        blocks.push(<TileRow key={`n${k}`} x={100} y={y2} kind={k} count={neg} maxW={360} crossed={pairs} />);
        if (pairs > 0) blocks.push(<text key={`z${k}`} x={8} y={y2 + 14} fontSize="11" fill="var(--danger)">{pairs} zero pair{pairs > 1 ? "s" : ""}</text>);
        y = y2 + Math.max(rowsH(k, neg, 360), 14) + 12;
      } else {
        if (R[i] === 0) return;
        blocks.push(<text key={`t${k}`} x={8} y={y + 12} fontSize="12" fontWeight="700" fill="var(--muted)">{label}</text>);
        blocks.push(<TileRow key={`r${k}`} x={100} y={y} kind={k} count={R[i]} maxW={360} />);
        y += Math.max(rowsH(k, R[i], 360), 16) + 14;
      }
    });
    if (!blocks.length) blocks.push(<text key="none" x={W / 2} y={60} textAnchor="middle" fontSize="15" fill="var(--muted)">Everything cancels: the result is 0</text>);
    H = Math.max(y, 110) + 8;
    fig = <>{blocks}</>;
  }
  const setPi = (i: number, v: number) => setP((a) => a.map((c, j) => (j === i ? v : c)));
  const setQi = (i: number, v: number) => setQ((a) => a.map((c, j) => (j === i ? v : c)));
  const cls = classifyPoly(R);
  const resTex = polyLatex(R);
  return (
    <SimShell
      subject="mathematics"
      title="Algebra tiles"
      onReset={() => { setOp(initOp); setStage(initStage); setP(P0); setQ(Q0); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`(${polyLatex(P)}) ${op === "add" ? "plus" : "minus"} (${polyLatex(Q)}) = ${resTex}. Showing the ${stage} stage.`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Operation" value={op} onChange={setOp} options={[{ value: "add", label: "Add" }, { value: "subtract", label: "Subtract" }]} />
          <Segmented label="Show" value={stage} onChange={setStage} options={[{ value: "written", label: "As written" }, { value: "grouped", label: "Grouped" }, { value: "simplified", label: "Simplified" }]} />
          <EqBox><Tex fit latex={`(${polyLatex(P)}) ${op === "add" ? "+" : "-"} (${polyLatex(Q)}) = ${resTex}`} /></EqBox>
          <p className="text-xs font-semibold text-muted">First polynomial</p>
          <div className="grid grid-cols-3 gap-2">
            <Slider label="x²" value={P[0]} min={-5} max={5} step={1} onChange={(v) => setPi(0, v)} />
            <Slider label="x" value={P[1]} min={-5} max={7} step={1} onChange={(v) => setPi(1, v)} />
            <Slider label="1" value={P[2]} min={-9} max={9} step={1} onChange={(v) => setPi(2, v)} />
          </div>
          <p className="text-xs font-semibold text-muted">Second polynomial</p>
          <div className="grid grid-cols-3 gap-2">
            <Slider label="x²" value={Q[0]} min={-5} max={5} step={1} onChange={(v) => setQi(0, v)} />
            <Slider label="x" value={Q[1]} min={-5} max={7} step={1} onChange={(v) => setQi(1, v)} />
            <Slider label="1" value={Q[2]} min={-9} max={9} step={1} onChange={(v) => setQi(2, v)} />
          </div>
          {op === "subtract" && <Note>Subtracting flips every tile of the second polynomial (adds its opposite) before grouping.</Note>}
        </>
      }
      readouts={[
        { label: "Result", value: <Tex latex={resTex} />, emphasis: true },
        { label: "Type", value: cls.name },
        { label: "Degree", value: cls.terms ? cls.deg : "—" },
        { label: "Zero pairs removed", value: kinds.reduce<number>((s, _, i) => { const a = P[i], b = Qs[i]; return s + Math.min(Math.max(0, a) + Math.max(0, b), -(Math.min(0, a) + Math.min(0, b))); }, 0) },
      ]}
      assumptions={[
        "Big squares are x², long bars are x, small squares are 1. Red tiles are negative.",
        "Only tiles of the same shape (like terms) combine; a positive and a negative tile of the same shape make a zero pair.",
        "Exponents never change when combining: 3 x² tiles and 2 x² tiles are 5 x² tiles.",
        "The degree is the highest power with a nonzero coefficient.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Properties of real numbers
// ---------------------------------------------------------------------------

type PMode = "commutative" | "associative" | "distributive" | "identity" | "counter" | "parity";
export function PropertyArrays({ params }: SimProps) {
  const initMode = str<PMode>(params, "mode", "distributive", ["commutative", "associative", "distributive", "identity", "counter", "parity"]);
  const init = { a: num(params, "a", 3, 1, 19), b: num(params, "b", 4, 1, 19), c: num(params, "c", 5, 1, 9) };
  const [mode, setMode] = useState(initMode);
  const [a0, setA] = useState(init.a);
  const [b0, setB] = useState(init.b);
  const [c, setC] = useState(init.c);
  const lim = mode === "parity" ? 19 : 9;
  const a = Math.min(a0, lim), b = Math.min(b0, lim);
  const W = 480;
  let H = 300;
  let fig: ReactNode;
  let rd: { label: string; value: ReactNode; emphasis?: boolean }[] = [];
  let tex = "";
  const dots = (x: number, y: number, rows: number, cols: number, color: string, sp = 17) =>
    Array.from({ length: rows * cols }, (_, i) => <circle key={`${x}-${i}`} cx={x + (i % cols) * sp} cy={y + Math.floor(i / cols) * sp} r={6} fill={color} />);
  if (mode === "commutative") {
    H = 270;
    fig = (
      <>
        <text x={20} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">{a} rows of {b}</text>
        {dots(28, 44, a, b, "var(--math)")}
        <text x={260} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">{b} rows of {a}</text>
        {dots(268, 44, b, a, "var(--chem)")}
        <text x={W / 2} y={H - 12} textAnchor="middle" fontSize="14" fill="var(--ink)">Same dots, turned a quarter turn: {a} × {b} = {b} × {a} = {a * b}</text>
      </>
    );
    tex = `${a} \\times ${b} = ${b} \\times ${a}, \\quad ${a} + ${b} = ${b} + ${a}`;
    rd = [{ label: "a × b", value: a * b, emphasis: true }, { label: "b × a", value: a * b }, { label: "a + b", value: a + b }, { label: "b + a", value: a + b }];
  } else if (mode === "associative") {
    H = 220;
    const sx = scale(0, 27, 20, W - 20);
    const seg = (x0: number, len: number, y: number, col: string, t: string) => (
      <g><rect x={sx(x0)} y={y} width={sx(len) - sx(0) - 2} height={28} rx={4} fill={col} fillOpacity={0.35} stroke={col} /><text x={sx(x0 + len / 2)} y={y + 19} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{t}</text></g>
    );
    const brace = (x0: number, len: number, y: number) => <path d={`M${sx(x0)},${y} v-8 H${sx(x0 + len) - 2} v8`} fill="none" stroke="var(--ink)" strokeWidth={2} />;
    fig = (
      <>
        <text x={20} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">({a} + {b}) + {c}</text>
        {brace(0, a + b, 44)}
        {seg(0, a, 50, "var(--math)", String(a))}{seg(a, b, 50, "var(--physics)", String(b))}{seg(a + b, c, 50, "var(--chem)", String(c))}
        <text x={20} y={118} fontSize="13" fontWeight="700" fill="var(--ink)">{a} + ({b} + {c})</text>
        {brace(a, b + c, 140)}
        {seg(0, a, 146, "var(--math)", String(a))}{seg(a, b, 146, "var(--physics)", String(b))}{seg(a + b, c, 146, "var(--chem)", String(c))}
        <text x={W / 2} y={206} textAnchor="middle" fontSize="14" fill="var(--ink)">Regrouping does not change the total length: {a + b + c}</text>
      </>
    );
    tex = `(${a} \\cdot ${b}) \\cdot ${c} = ${a} \\cdot (${b} \\cdot ${c}) = ${a * b * c}`;
    rd = [{ label: "(a + b) + c", value: a + b + c, emphasis: true }, { label: "a + (b + c)", value: a + b + c }, { label: "(a − b) − c", value: a - b - c }, { label: "a − (b − c)", value: a - (b - c) }];
  } else if (mode === "distributive") {
    const u = 20, x0 = 40, y0 = 40;
    H = y0 + a * u + 60;
    const grid = (x: number, w: number, col: string) => (
      <g>
        <rect x={x} y={y0} width={w * u} height={a * u} fill={col} fillOpacity={0.25} stroke={col} strokeWidth={2.5} />
        {Array.from({ length: w - 1 }, (_, i) => <line key={`v${i}`} x1={x + (i + 1) * u} x2={x + (i + 1) * u} y1={y0} y2={y0 + a * u} stroke={col} strokeOpacity={0.4} />)}
        {Array.from({ length: a - 1 }, (_, i) => <line key={`h${i}`} x1={x} x2={x + w * u} y1={y0 + (i + 1) * u} y2={y0 + (i + 1) * u} stroke={col} strokeOpacity={0.4} />)}
      </g>
    );
    fig = (
      <>
        {grid(x0, b, "var(--math)")}
        {grid(x0 + b * u, c, "var(--chem)")}
        <text x={x0 + (b * u) / 2} y={y0 - 10} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--math)">{b}</text>
        <text x={x0 + b * u + (c * u) / 2} y={y0 - 10} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--chem)">{c}</text>
        <text x={x0 - 10} y={y0 + (a * u) / 2 + 5} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--ink)">{a}</text>
        <text x={x0} y={y0 + a * u + 30} fontSize="14" fill="var(--ink)">{a} × ({b} + {c}) = {a} × {b} + {a} × {c} = {a * b} + {a * c} = {a * (b + c)}</text>
      </>
    );
    tex = `${a}(${b} + ${c}) = ${a}\\cdot${b} + ${a}\\cdot${c}`;
    rd = [{ label: "a(b + c)", value: a * (b + c), emphasis: true }, { label: "ab + ac", value: a * b + a * c }, { label: "Blue area", value: a * b }, { label: "Orange area", value: a * c }];
  } else if (mode === "identity") {
    H = 250;
    const sx = scale(-10, 10, 20, W - 20);
    const arrow = (f: number, t: number, y: number, col: string) => <path d={`M${sx(f)},${y} Q${(sx(f) + sx(t)) / 2},${y - 40} ${sx(t)},${y}`} fill="none" stroke={col} strokeWidth={2.5} />;
    fig = (
      <>
        <line x1={sx(-10)} x2={sx(10)} y1={90} y2={90} stroke="var(--muted)" strokeWidth={2} />
        {Array.from({ length: 21 }, (_, i) => i - 10).map((v) => <g key={v}><line x1={sx(v)} x2={sx(v)} y1={85} y2={95} stroke="var(--muted)" />{v % 2 === 0 && <text x={sx(v)} y={112} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}</text>}</g>)}
        {arrow(a, 0, 86, "var(--chem)")}
        <circle cx={sx(a)} cy={90} r={7} fill="var(--math)" />
        <circle cx={sx(0)} cy={90} r={6} fill="var(--chem)" />
        <text x={sx(a / 2)} y={40} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--chem)">{a} + (−{a}) = 0</text>
        <text x={20} y={150} fontSize="13" fontWeight="700" fill="var(--ink)">{a} × (1/{a}): one of {a} equal parts of {a}</text>
        {Array.from({ length: a }, (_, i) => <rect key={i} x={20 + (i * 440) / 10} y={162} width={440 / 10 - 2} height={28} fill={i === 0 ? "var(--math)" : "var(--sunken)"} fillOpacity={i === 0 ? 0.5 : 1} stroke="var(--line)" />)}
        <text x={20} y={214} fontSize="13" fill="var(--ink)">The shaded part has length 1. Also {a} + 0 = {a} and {a} × 1 = {a}: identities change nothing.</text>
      </>
    );
    tex = `${a} + 0 = ${a},\\; ${a}\\cdot 1 = ${a},\\; ${a} + (-${a}) = 0,\\; ${a}\\cdot\\tfrac{1}{${a}} = 1`;
    rd = [{ label: "Additive identity", value: "0", emphasis: true }, { label: "Multiplicative identity", value: "1" }, { label: "Opposite of a", value: -a }, { label: "Reciprocal of a", value: `1/${a}` }];
  } else if (mode === "counter") {
    H = 220;
    const sx = scale(-10, 10, 20, W - 20);
    fig = (
      <>
        <line x1={sx(-10)} x2={sx(10)} y1={110} y2={110} stroke="var(--muted)" strokeWidth={2} />
        {Array.from({ length: 21 }, (_, i) => i - 10).map((v) => <g key={v}><line x1={sx(v)} x2={sx(v)} y1={105} y2={115} stroke="var(--muted)" />{v % 2 === 0 && <text x={sx(v)} y={132} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}</text>}</g>)}
        <circle cx={sx(a - b)} cy={110} r={8} fill="var(--math)" />
        <text x={sx(a - b)} y={90} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">{a} − {b} = {a - b}</text>
        <circle cx={sx(b - a)} cy={110} r={8} fill="var(--chem)" />
        <text x={sx(b - a)} y={160} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--chem)">{b} − {a} = {b - a}</text>
        <text x={W / 2} y={200} textAnchor="middle" fontSize="14" fill="var(--ink)">{a === b ? "Equal here, but one example proves nothing. Try other values." : "One counterexample is enough: subtraction is not commutative."}</text>
      </>
    );
    tex = `${a} - ${b} ${a === b ? "=" : "\\ne"} ${b} - ${a}, \\quad ${a} \\div ${b} ${a === b ? "=" : "\\ne"} ${b} \\div ${a}`;
    rd = [{ label: "a − b", value: a - b, emphasis: true }, { label: "b − a", value: b - a }, { label: "a ÷ b", value: fmt(a / b, 3) }, { label: "b ÷ a", value: fmt(b / a, 3) }];
  } else {
    H = 260;
    const pairs = (n: number, x: number, y: number, col: string, extraCol: string) => {
      const cols = Math.ceil(n / 2);
      return Array.from({ length: n }, (_, i) => {
        const single = n % 2 === 1 && i === n - 1;
        return <circle key={i} cx={x + Math.floor(i / 2) * 20} cy={y + (i % 2) * 20} r={7} fill={single ? extraCol : col} stroke={single ? "var(--ink)" : "none"} strokeWidth={2} data-c={cols} />;
      });
    };
    const s = a + b;
    fig = (
      <>
        <text x={10} y={30} fontSize="13" fontWeight="700" fill="var(--ink)">{a}</text>
        {pairs(a, 60, 18, "var(--math)", "var(--warning)")}
        <text x={10} y={100} fontSize="13" fontWeight="700" fill="var(--ink)">{b}</text>
        {pairs(b, 60, 88, "var(--chem)", "var(--warning)")}
        <text x={10} y={170} fontSize="13" fontWeight="700" fill="var(--ink)">{s}</text>
        {pairs(s, 60, 158, "var(--physics)", "var(--warning)")}
        <text x={10} y={240} fontSize="13" fill="var(--ink)">{a % 2 && b % 2 ? "Each odd number has one leftover dot; the two leftovers pair up, so the sum is even." : s % 2 ? "Exactly one leftover dot remains, so the sum is odd." : "No leftovers anywhere: even + even is even."}</text>
      </>
    );
    tex = a % 2 && b % 2 ? `(2m + 1) + (2n + 1) = 2(m + n + 1)` : `${a} + ${b} = ${s}`;
    rd = [{ label: "Sum", value: s, emphasis: true }, { label: "First", value: a % 2 ? "Odd" : "Even" }, { label: "Second", value: b % 2 ? "Odd" : "Even" }, { label: "Sum is", value: s % 2 ? "Odd" : "Even" }];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Properties of real numbers"
      onReset={() => { setMode(initMode); setA(init.a); setB(init.b); setC(init.c); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mode} property with a = ${a}, b = ${b}${mode === "associative" || mode === "distributive" ? `, c = ${c}` : ""}.`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Choice label="Property" value={mode} onChange={setMode} options={[
            { value: "commutative", label: "Commutative (order)" }, { value: "associative", label: "Associative (grouping)" }, { value: "distributive", label: "Distributive" },
            { value: "identity", label: "Identity and inverse" }, { value: "counter", label: "Counterexample: subtraction" }, { value: "parity", label: "Proof: odd + odd" },
          ]} />
          <Slider label="a" value={a} min={1} max={lim} step={1} onChange={setA} />
          {mode !== "identity" && <Slider label="b" value={b} min={1} max={lim} step={1} onChange={setB} />}
          {(mode === "associative" || mode === "distributive") && <Slider label="c" value={c} min={1} max={9} step={1} onChange={setC} />}
          <EqBox><Tex fit latex={tex} /></EqBox>
        </>
      }
      readouts={rd}
      assumptions={[
        "Commutative: order doesn't matter for + and ×. Associative: grouping doesn't matter for + and ×.",
        "Distributive: a(b + c) = ab + ac, the area of one rectangle split into two.",
        "Identities: a + 0 = a, a · 1 = a. Inverses: a + (−a) = 0 and a · (1/a) = 1 for a ≠ 0.",
        "Subtraction and division are neither commutative nor associative; one counterexample proves a general claim false, but examples alone never prove it true.",
        "Proof: any odd number is 2m + 1 for some integer m, so the sum of two odd numbers is 2(m + n + 1), which is even.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Exponent tiles
// ---------------------------------------------------------------------------

type EMode = "power" | "product" | "quotient" | "powerpower" | "pattern" | "rational";
export function quotientExp(m: number, n: number) {
  return { cancel: Math.min(m, n), result: m - n };
}
/** Exact value of b^(p/q) via its real q-th root (odd roots of negatives allowed). */
export function rationalPower(b: number, p: number, q: number) {
  const root = b < 0 && q % 2 === 1 ? -Math.pow(-b, 1 / q) : Math.pow(b, 1 / q);
  return { root, value: root ** p };
}
const supTxt = (n: number) => String(n).replace(/-/g, "⁻").replace(/[0-9]/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);

export function ExponentTiles({ params }: SimProps) {
  const initMode = str<EMode>(params, "mode", "product", ["power", "product", "quotient", "powerpower", "pattern", "rational"]);
  const init = { b: num(params, "base", 2, -5, 100), m: num(params, "m", 3, 0, 8), n: num(params, "n", 2, 0, 8) };
  const [mode, setMode] = useState(initMode);
  const [b0, setB] = useState(init.b);
  const [m0, setM] = useState(init.m);
  const [n0, setN] = useState(init.n);
  const W = 480;
  const bMin = mode === "power" ? -5 : mode === "rational" ? 1 : 2, bMax = mode === "rational" ? 100 : 10;
  const b = Math.min(bMax, Math.max(bMin, b0));
  const mMax = mode === "powerpower" ? 4 : mode === "rational" ? 4 : 6, nMax = mode === "powerpower" ? 4 : mode === "rational" ? 4 : 6;
  const nMin = mode === "rational" ? 2 : mode === "power" ? 0 : 0;
  const m = Math.min(mMax, Math.max(mode === "rational" ? 1 : 0, m0)), n = Math.min(nMax, Math.max(nMin, n0));
  const bt = b < 0 ? `(${b})` : String(b);
  const tw = 34, th = 30, gap = 5;
  const tile = (x: number, y: number, label: string, col: string, key: string | number, faded = false) => (
    <g key={key} opacity={faded ? 0.3 : 1}>
      <rect x={x} y={y} width={tw + (label.length > 3 ? 14 : 0)} height={th} rx={6} fill={col} fillOpacity={0.3} stroke={col} strokeWidth={2} />
      <text x={x + (tw + (label.length > 3 ? 14 : 0)) / 2} y={y + 20} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">{label}</text>
      {faded && <line x1={x} y1={y + th} x2={x + tw} y2={y} stroke="var(--danger)" strokeWidth={2.5} />}
    </g>
  );
  const row = (count: number, x: number, y: number, label: string, col: string, keyp: string, fadeFirst = 0) => Array.from({ length: count }, (_, i) => tile(x + i * (tw + gap), y, label, col, `${keyp}${i}`, i < fadeFirst));
  let H = 220;
  let fig: ReactNode;
  let tex = "";
  let rd: { label: string; value: ReactNode; emphasis?: boolean }[] = [];
  if (mode === "power") {
    const v = b ** n;
    const nb = -(Math.abs(b) ** n);
    fig = (
      <>
        <text x={10} y={26} fontSize="13" fontWeight="700" fill="var(--ink)">{bt}{supTxt(n)}: {n} factor{n === 1 ? "" : "s"} of {bt}</text>
        {n === 0 ? <text x={10} y={64} fontSize="14" fill="var(--muted)">No factors at all: the empty product is 1</text> : row(n, 10, 40, bt, "var(--math)", "p")}
        <text x={10} y={110} fontSize="15" fontWeight="700" fill="var(--ink)">= {fmt(v, 2)}</text>
        {b < 0 && (
          <>
            <text x={10} y={150} fontSize="13" fontWeight="700" fill="var(--ink)">−{Math.abs(b)}{supTxt(n)} means −({Math.abs(b)}{supTxt(n)}): the exponent sees only {Math.abs(b)}</text>
            {row(n, 10, 162, String(Math.abs(b)), "var(--chem)", "q")}
            <text x={10} y={214} fontSize="15" fontWeight="700" fill="var(--ink)">= {fmt(nb, 2)}</text>
          </>
        )}
      </>
    );
    H = b < 0 ? 230 : 130;
    tex = b < 0 ? `(${b})^{${n}} = ${fmt(v, 2)},\\quad -${Math.abs(b)}^{${n}} = ${fmt(nb, 2)}` : `${b}^{${n}} = ${fmt(v, 2)}`;
    rd = [{ label: "Value", value: fmt(v, 2), emphasis: true }, { label: "Factors", value: n }, { label: "Sign", value: v < 0 ? "Negative (odd count of negatives)" : "Positive" }, { label: b < 0 ? `−${Math.abs(b)}^${n}` : "Next power", value: b < 0 ? fmt(nb, 2) : fmt(b ** (n + 1), 2) }];
  } else if (mode === "product") {
    fig = (
      <>
        <text x={10} y={26} fontSize="13" fontWeight="700" fill="var(--math)">{b}{supTxt(m)}</text>
        {row(m, 10, 36, String(b), "var(--math)", "a")}
        <text x={10} y={96} fontSize="13" fontWeight="700" fill="var(--chem)">{b}{supTxt(n)}</text>
        {row(n, 10, 106, String(b), "var(--chem)", "b")}
        <text x={10} y={166} fontSize="13" fontWeight="700" fill="var(--ink)">{b}{supTxt(m)} · {b}{supTxt(n)} = {b}{supTxt(m + n)}: just count the factors</text>
        {row(m, 10, 176, String(b), "var(--math)", "c")}
        {row(n, 10 + m * (tw + gap), 176, String(b), "var(--chem)", "d")}
      </>
    );
    tex = `${b}^{${m}} \\cdot ${b}^{${n}} = ${b}^{${m} + ${n}} = ${b}^{${m + n}}`;
    rd = [{ label: "Exponent", value: m + n, emphasis: true }, { label: "Value", value: fmt(b ** (m + n), 0) }, { label: "Not", value: `${b}^${m * n} (that's power of a power)` }, { label: "Factors", value: `${m} + ${n}` }];
  } else if (mode === "quotient") {
    const q = quotientExp(m, n);
    const len = Math.max(m, n, 1) * (tw + gap);
    fig = (
      <>
        {row(m, 20, 30, String(b), "var(--math)", "n", q.cancel)}
        <line x1={14} x2={26 + len} y1={74} y2={74} stroke="var(--ink)" strokeWidth={2.5} />
        {row(n, 20, 84, String(b), "var(--chem)", "d", q.cancel)}
        <text x={20} y={150} fontSize="14" fontWeight="700" fill="var(--ink)">
          {q.cancel > 0 ? `${q.cancel} pair${q.cancel > 1 ? "s" : ""} cancel (each ${b}/${b} = 1). ` : ""}
          {q.result > 0 ? `${q.result} left on top: ${b}${supTxt(q.result)}` : q.result < 0 ? `${-q.result} left on the bottom: 1/${b}${supTxt(-q.result)} = ${b}${supTxt(q.result)}` : `Nothing left: ${b}⁰ = 1`}
        </text>
        {m === 0 && <text x={20} y={56} fontSize="13" fill="var(--muted)">(top is 1)</text>}
        {n === 0 && <text x={20} y={110} fontSize="13" fill="var(--muted)">(bottom is 1)</text>}
      </>
    );
    H = 170;
    tex = `\\frac{${b}^{${m}}}{${b}^{${n}}} = ${b}^{${m} - ${n}} = ${b}^{${q.result}} = ${q.result < 0 ? `\\frac{1}{${b}^{${-q.result}}}` : fmt(b ** q.result, 0)}`;
    rd = [{ label: "Exponent", value: q.result, emphasis: true }, { label: "Value", value: q.result < 0 ? `1/${b ** -q.result}` : fmt(b ** q.result, 0) }, { label: "Cancelled pairs", value: q.cancel }, { label: "Rule", value: "subtract exponents" }];
  } else if (mode === "powerpower") {
    H = 60 + n * 46;
    fig = (
      <>
        {Array.from({ length: n }, (_, g) => (
          <g key={g}>
            <rect x={6} y={18 + g * 46} width={m * (tw + gap) + 8} height={th + 10} rx={8} fill="none" stroke="var(--physics)" strokeWidth={2} strokeDasharray="5 4" />
            {row(m, 10, 23 + g * 46, String(b), "var(--math)", `g${g}-`)}
            <text x={m * (tw + gap) + 24} y={43 + g * 46} fontSize="13" fill="var(--muted)">copy {g + 1} of {b}{supTxt(m)}</text>
          </g>
        ))}
        {n === 0 && <text x={10} y={44} fontSize="14" fill="var(--muted)">Zero copies: (anything)⁰ = 1</text>}
        <text x={10} y={H - 10} fontSize="14" fontWeight="700" fill="var(--ink)">{n} groups × {m} factors = {m * n} factors of {b}</text>
      </>
    );
    tex = `\\left(${b}^{${m}}\\right)^{${n}} = ${b}^{${m} \\cdot ${n}} = ${b}^{${m * n}}`;
    rd = [{ label: "Exponent", value: m * n, emphasis: true }, { label: "Value", value: fmt(b ** (m * n), 0) }, { label: "Groups", value: n }, { label: "Factors per group", value: m }];
  } else if (mode === "pattern") {
    const ks = [4, 3, 2, 1, 0, -1, -2, -3];
    H = 180;
    fig = (
      <>
        {ks.map((k, i) => {
          const x = 8 + i * 58;
          const vt = k >= 0 ? fmt(b ** k, 0) : `1/${b ** -k}`;
          return (
            <g key={k}>
              <rect x={x} y={30} width={52} height={66} rx={8} fill={k < 0 ? "var(--chem)" : k === 0 ? "var(--warning)" : "var(--math)"} fillOpacity={0.2} stroke={k < 0 ? "var(--chem)" : k === 0 ? "var(--warning)" : "var(--math)"} />
              <text x={x + 26} y={56} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ink)">{b}{supTxt(k)}</text>
              <text x={x + 26} y={84} textAnchor="middle" fontSize={vt.length > 5 ? 11 : 13} fill="var(--ink)">{vt}</text>
              {i < ks.length - 1 && <text x={x + 55} y={118} textAnchor="middle" fontSize="11" fill="var(--muted)">÷{b}</text>}
            </g>
          );
        })}
        <text x={10} y={150} fontSize="13" fill="var(--ink)">Each step left to right divides by {b} and lowers the exponent by 1.</text>
        <text x={10} y={170} fontSize="13" fill="var(--ink)">So {b}⁰ = {b}¹ ÷ {b} = 1, and {b}⁻ⁿ = 1/{b}ⁿ.{b === 10 ? " 10⁻³ = 0.001." : ""}</text>
      </>
    );
    tex = `${b}^{0} = 1, \\quad ${b}^{-${Math.max(1, n)}} = \\frac{1}{${b}^{${Math.max(1, n)}}} = \\frac{1}{${b ** Math.max(1, n)}}`;
    rd = [{ label: `${b}^0`, value: 1, emphasis: true }, { label: `${b}^−1`, value: `1/${b} = ${fmt(1 / b, 4)}` }, { label: `${b}^−2`, value: `1/${b * b}` }, { label: "Pattern", value: `÷${b} each step` }];
  } else {
    const { root, value } = rationalPower(b, m, n);
    const rl = Number.isInteger(Math.round(root * 1e9) / 1e9) ? fmt(root, 0) : fmt(root, 2);
    H = 200;
    fig = (
      <>
        <text x={10} y={24} fontSize="13" fontWeight="700" fill="var(--ink)">{b} as {n} equal factors: each is {b}^(1/{n}) = ⁿ√{b} ≈ {rl}</text>
        {row(n, 10, 34, rl, "var(--math)", "r")}
        <text x={10 + n * (tw + 14 + gap) + 4} y={54} fontSize="14" fill="var(--ink)">= {b}</text>
        <text x={10} y={104} fontSize="13" fontWeight="700" fill="var(--ink)">{b}^({m}/{n}) takes {m} of those factors</text>
        {row(m, 10, 114, rl, "var(--chem)", "s")}
        <text x={10 + m * (tw + 14 + gap) + 4} y={134} fontSize="14" fill="var(--ink)">= {fmt(value, 3)}</text>
        <text x={10} y={184} fontSize="13" fill="var(--muted)">Why: ({b}^(1/{n}))^{n} = {b}^({n}/{n}) = {b}¹, by the power-of-a-power rule.</text>
      </>
    );
    tex = `${b}^{${m}/${n}} = \\left(\\sqrt[${n}]{${b}}\\right)^{${m}} = \\sqrt[${n}]{${b}^{${m}}} \\approx ${fmt(value, 3)}`;
    rd = [{ label: `${b}^(${m}/${n})`, value: fmt(value, 4), emphasis: true }, { label: `${n === 2 ? "Square" : n === 3 ? "Cube" : `${n}th`} root`, value: fmt(root, 4) }, { label: `${b}^(−${m}/${n})`, value: fmt(1 / value, 4) }, { label: "Exact?", value: Math.abs(root - Math.round(root)) < 1e-9 ? "Yes, perfect power" : "Irrational" }];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Exponent rules with factor tiles"
      onReset={() => { setMode(initMode); setB(init.b); setM(init.m); setN(init.n); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Factor tiles: ${tex.replace(/\\[a-z]+|[{}]/g, " ")}`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Choice label="Rule" value={mode} onChange={setMode} options={[
            { value: "power", label: "Powers and signs" }, { value: "product", label: "Product rule" }, { value: "quotient", label: "Quotient rule (zero, negative)" },
            { value: "powerpower", label: "Power of a power" }, { value: "pattern", label: "Pattern: zero and negative" }, { value: "rational", label: "Rational exponents" },
          ]} />
          <Slider label="Base" value={b} min={bMin} max={bMax} step={1} onChange={setB} />
          {mode !== "power" && mode !== "pattern" && <Slider label={mode === "rational" ? "Power m (numerator)" : mode === "powerpower" ? "Inner exponent m" : "First exponent m"} value={m} min={mode === "rational" ? 1 : 0} max={mMax} step={1} onChange={setM} />}
          {mode !== "pattern" && <Slider label={mode === "rational" ? "Root n (denominator)" : mode === "power" ? "Exponent n" : mode === "powerpower" ? "Outer exponent n" : "Second exponent n"} value={n} min={nMin} max={nMax} step={1} onChange={setN} />}
          <EqBox><Tex fit latex={tex} /></EqBox>
        </>
      }
      readouts={rd}
      assumptions={[
        "bⁿ means n factors of b. Every rule here comes from counting factors.",
        "Product: add exponents. Quotient: subtract (matching factors cancel to 1). Power of a power: multiply.",
        "Zero and negative exponents keep the pattern going: b⁰ = 1 and b⁻ⁿ = 1/bⁿ, for b ≠ 0.",
        "b^(1/n) is the number whose nth power is b, so b^(m/n) = (ⁿ√b)^m. Bases are positive in rational mode.",
        "Tiles show rounded values when a root is irrational.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Square roots: estimate, simplify, combine and multiply by conjugates
// ---------------------------------------------------------------------------

/** Largest k with k^index dividing n: n = k^index · m. */
export function simplifyRoot(n: number, index = 2) {
  let k = 1;
  for (let j = 2; j ** index <= n; j++) if (n % j ** index === 0) k = j;
  return { k, m: n / k ** index };
}
const rootTex = (k: number, m: number, idx = 2) => (m === 1 ? String(k) : `${k === 1 ? "" : k}\\sqrt${idx === 3 ? "[3]" : ""}{${m}}`);

type RMode = "estimate" | "simplify" | "combine" | "conjugate";
export function RootSquares({ params }: SimProps) {
  const initMode = str<RMode>(params, "mode", "simplify", ["estimate", "simplify", "combine", "conjugate"]);
  const init = { n: num(params, "n", 72, 1, 200), a: num(params, "a", 3, -6, 6), b: num(params, "b", 2, -6, 6), m1: num(params, "m1", 8, 2, 50), m2: num(params, "m2", 2, 2, 50), p: num(params, "p", 3, 1, 6), q: num(params, "q", 2, 2, 20) };
  const [mode, setMode] = useState(initMode);
  const [n, setN] = useState(init.n);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [m1, setM1] = useState(init.m1);
  const [m2, setM2] = useState(init.m2);
  const [p, setP] = useState(init.p);
  const [q, setQ] = useState(init.q);
  const W = 480;
  let H = 320;
  let fig: ReactNode;
  let tex = "";
  let rd: { label: string; value: ReactNode; emphasis?: boolean }[] = [];
  if (mode === "estimate") {
    const r = Math.sqrt(n), lo = Math.floor(r), hi = Math.ceil(r);
    const u = 240 / 15;
    const base = 260;
    const sq = (side: number, col: string, dash?: string) => <rect x={30} y={base - side * u} width={side * u} height={side * u} fill={col} fillOpacity={dash ? 0 : 0.25} stroke={col} strokeWidth={2} strokeDasharray={dash} />;
    const sx = scale(0, 15, 300, W - 14);
    fig = (
      <>
        {sq(hi, "var(--muted)", "5 4")}
        {sq(r, "var(--math)")}
        {sq(lo, "var(--chem)", "3 3")}
        <text x={30} y={base + 20} fontSize="13" fill="var(--ink)">area {n}, side √{n} ≈ {fmt(r, 3)}</text>
        <text x={300} y={40} fontSize="13" fontWeight="700" fill="var(--ink)">{lo}² = {lo * lo} ≤ {n} ≤ {hi}² = {hi * hi}</text>
        <line x1={sx(0)} x2={sx(15)} y1={140} y2={140} stroke="var(--muted)" strokeWidth={2} />
        {Array.from({ length: 16 }, (_, i) => <g key={i}><line x1={sx(i)} x2={sx(i)} y1={135} y2={145} stroke="var(--muted)" />{i % 3 === 0 && <text x={sx(i)} y={162} textAnchor="middle" fontSize="11" fill="var(--muted)">{i}</text>}</g>)}
        <rect x={sx(lo)} y={134} width={Math.max(2, sx(hi) - sx(lo))} height={12} fill="var(--chem)" fillOpacity={0.3} />
        <circle cx={sx(r)} cy={140} r={6} fill="var(--math)" />
        <text x={sx(r)} y={124} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--math)">√{n}</text>
      </>
    );
    H = 290;
    const lin = lo === hi ? lo : lo + (n - lo * lo) / (hi * hi - lo * lo);
    tex = lo === hi ? `\\sqrt{${n}} = ${lo}` : `${lo} < \\sqrt{${n}} < ${hi}`;
    rd = [{ label: `√${n}`, value: fmt(r, 4), emphasis: true }, { label: "Between", value: lo === hi ? `exactly ${lo}` : `${lo} and ${hi}` }, { label: "Closer to", value: n - lo * lo <= hi * hi - n ? lo : hi }, { label: "Linear estimate", value: fmt(lin, 2) }];
  } else if (mode === "simplify") {
    const { k, m } = simplifyRoot(n);
    const c3 = simplifyRoot(n, 3);
    const side = 260, cell = side / k;
    H = side + 50;
    fig = (
      <>
        {Array.from({ length: k * k }, (_, i) => (
          <g key={i}>
            <rect x={30 + (i % k) * cell} y={20 + Math.floor(i / k) * cell} width={cell} height={cell} fill="var(--math)" fillOpacity={0.12 + 0.12 * ((i + Math.floor(i / k)) % 2)} stroke="var(--math)" strokeWidth={1.5} />
            {cell > 22 && <text x={30 + (i % k) * cell + cell / 2} y={20 + Math.floor(i / k) * cell + cell / 2 + 5} textAnchor="middle" fontSize={cell > 50 ? 14 : 10} fill="var(--ink)">{m}</text>}
          </g>
        ))}
        <text x={30 + side / 2} y={side + 42} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">side = {k} × √{m}</text>
        <text x={310} y={60} fontSize="13" fill="var(--ink)">Area {n} = {k * k} squares</text>
        <text x={310} y={80} fontSize="13" fill="var(--ink)">of area {m} each.</text>
        <text x={310} y={110} fontSize="13" fill="var(--ink)">Each small side: √{m}</text>
        <text x={310} y={130} fontSize="13" fill="var(--ink)">{k} of them across:</text>
        <text x={310} y={156} fontSize="16" fontWeight="700" fill="var(--math)">√{n} = {k === 1 ? "" : k}{m === 1 ? "" : `√${m}`}</text>
        {k === 1 && <text x={310} y={186} fontSize="12" fill="var(--muted)">No square factor: already simplest</text>}
      </>
    );
    tex = `\\sqrt{${n}} = \\sqrt{${k * k}\\cdot${m}} = ${rootTex(k, m)}`;
    rd = [{ label: "Simplified", value: <Tex latex={rootTex(k, m)} />, emphasis: true }, { label: "Largest square factor", value: k * k }, { label: "Decimal check", value: fmt(Math.sqrt(n), 4) }, { label: "Cube root", value: <Tex latex={`\\sqrt[3]{${n}} = ${rootTex(c3.k, c3.m, 3)}`} /> }];
  } else if (mode === "combine") {
    const s1 = simplifyRoot(m1), s2 = simplifyRoot(m2);
    const c1 = a * s1.k, c2 = b * s2.k;
    const like = s1.m === s2.m;
    const u = 22;
    const segs = (count: number, len: number, y: number, col: string, key: string) => {
      const out: ReactNode[] = [];
      for (let i = 0; i < Math.abs(count) && i < 30; i++) out.push(<rect key={`${key}${i}`} x={14 + i * len * u} y={y} width={len * u - 2} height={22} rx={3} fill={count < 0 ? "var(--danger)" : col} fillOpacity={0.35} stroke={count < 0 ? "var(--danger)" : col} />);
      return out;
    };
    const L1 = Math.sqrt(s1.m), L2 = Math.sqrt(s2.m);
    H = 230;
    fig = (
      <>
        <text x={14} y={22} fontSize="13" fontWeight="700" fill="var(--ink)">{a}√{m1} = {c1}√{s1.m}: {Math.abs(c1)} piece{Math.abs(c1) === 1 ? "" : "s"} of length √{s1.m}</text>
        {segs(c1, L1, 32, "var(--math)", "a")}
        <text x={14} y={84} fontSize="13" fontWeight="700" fill="var(--ink)">{b}√{m2} = {c2}√{s2.m}: {Math.abs(c2)} piece{Math.abs(c2) === 1 ? "" : "s"} of length √{s2.m}</text>
        {segs(c2, L2, 94, "var(--chem)", "b")}
        <text x={14} y={150} fontSize="14" fontWeight="700" fill={like ? "var(--success)" : "var(--danger)"}>{like ? `Same piece length: ${c1} + ${c2} = ${c1 + c2} pieces of √${s1.m}` : "Different piece lengths: they can't be counted together"}</text>
        {like && segs(c1 + c2, L1, 162, "var(--physics)", "c")}
      </>
    );
    tex = like ? `${a}\\sqrt{${m1}} + ${b}\\sqrt{${m2}} = ${c1}\\sqrt{${s1.m}} + ${c2}\\sqrt{${s2.m}} = ${rootTex(c1 + c2, s1.m)}` : `${a}\\sqrt{${m1}} + ${b}\\sqrt{${m2}} = ${c1}\\sqrt{${s1.m}} + ${c2}\\sqrt{${s2.m}}`;
    rd = [{ label: "Like radicals?", value: like ? "Yes" : "No", emphasis: true }, { label: "Sum", value: like ? <Tex latex={rootTex(c1 + c2, s1.m).replace(/^-?1\\/, (s) => s.replace("1", ""))} /> : "stays two terms" }, { label: "Decimal", value: fmt(a * Math.sqrt(m1) + b * Math.sqrt(m2), 4) }, { label: "Not equal to", value: `√${m1 + m2} ≈ ${fmt(Math.sqrt(m1 + m2), 3)}` }];
  } else {
    const cells = [
      { t: `${p * p}`, v: p * p, r: 0, c: 0 }, { t: `−${p}√${q}`, v: -1, r: 0, c: 1 },
      { t: `+${p}√${q}`, v: 1, r: 1, c: 0 }, { t: `−${q}`, v: -q, r: 1, c: 1 },
    ];
    const X = 120, Y = 60, cw = 150, ch = 70;
    H = 260;
    fig = (
      <>
        <text x={X + cw / 2} y={Y - 12} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--math)">{p}</text>
        <text x={X + cw * 1.5} y={Y - 12} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--math)">−√{q}</text>
        <text x={X - 12} y={Y + ch / 2 + 5} textAnchor="end" fontSize="15" fontWeight="700" fill="var(--chem)">{p}</text>
        <text x={X - 12} y={Y + ch * 1.5 + 5} textAnchor="end" fontSize="15" fontWeight="700" fill="var(--chem)">+√{q}</text>
        {cells.map((c) => (
          <g key={`${c.r}${c.c}`}>
            <rect x={X + c.c * cw} y={Y + c.r * ch} width={cw} height={ch} fill={c.r !== c.c ? "var(--warning)" : c.v < 0 ? "var(--danger)" : "var(--math)"} fillOpacity={0.18} stroke="var(--ink)" strokeWidth={1.5} />
            <text x={X + c.c * cw + cw / 2} y={Y + c.r * ch + ch / 2 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)" textDecoration={c.r !== c.c ? "line-through" : undefined}>{c.t}</text>
          </g>
        ))}
        <text x={W / 2} y={Y + 2 * ch + 34} textAnchor="middle" fontSize="14" fill="var(--ink)">The middle terms cancel: ({p} + √{q})({p} − √{q}) = {p * p} − {q} = {p * p - q}</text>
      </>
    );
    tex = `\\frac{1}{${p} + \\sqrt{${q}}} \\cdot \\frac{${p} - \\sqrt{${q}}}{${p} - \\sqrt{${q}}} = \\frac{${p} - \\sqrt{${q}}}{${p * p - q}}`;
    rd = [{ label: "Product", value: p * p - q, emphasis: true }, { label: "Rationalized", value: <Tex latex={p * p - q === 0 ? "\\text{undefined}" : `\\frac{${p} - \\sqrt{${q}}}{${p * p - q}}`} /> }, { label: "1/(p + √q)", value: fmt(1 / (p + Math.sqrt(q)), 5) }, { label: "Check", value: p * p - q === 0 ? "—" : fmt((p - Math.sqrt(q)) / (p * p - q), 5) }];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Square roots and radicals"
      onReset={() => { setMode(initMode); setN(init.n); setA(init.a); setB(init.b); setM1(init.m1); setM2(init.m2); setP(init.p); setQ(init.q); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mode}: ${tex.replace(/\\[a-z]+|[{}]/g, " ")}`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "estimate", label: "Estimate" }, { value: "simplify", label: "Simplify" }, { value: "combine", label: "Add" }, { value: "conjugate", label: "Conjugates" }]} />
          {(mode === "estimate" || mode === "simplify") && <Slider label="Number under the root" value={n} min={mode === "estimate" ? 1 : 2} max={mode === "estimate" ? 150 : 200} step={1} onChange={setN} />}
          {mode === "combine" && (
            <div className="grid grid-cols-2 gap-3">
              <Slider label="Coefficient 1" value={a} min={-6} max={6} step={1} onChange={setA} />
              <Slider label="Radicand 1" value={m1} min={2} max={50} step={1} onChange={setM1} />
              <Slider label="Coefficient 2" value={b} min={-6} max={6} step={1} onChange={setB} />
              <Slider label="Radicand 2" value={m2} min={2} max={50} step={1} onChange={setM2} />
            </div>
          )}
          {mode === "conjugate" && (
            <>
              <Slider label="p (whole part)" value={p} min={1} max={6} step={1} onChange={setP} />
              <Slider label="q (under the root)" value={q} min={2} max={20} step={1} onChange={setQ} />
            </>
          )}
          <EqBox><Tex fit latex={tex} /></EqBox>
        </>
      }
      readouts={rd}
      assumptions={[
        "√n is the side of a square with area n, so it lies between the square roots of the perfect squares around n.",
        "√(ab) = √a · √b for a, b ≥ 0. Pull out the largest perfect-square factor to simplify.",
        "Only like radicals (same simplified radicand) combine, just like like terms: √a + √b ≠ √(a + b).",
        "(p + √q)(p − √q) = p² − q has no radical, which is why conjugates rationalize denominators.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Greatest common factor and factoring by grouping
// ---------------------------------------------------------------------------

export function monomialGcf(terms: { c: number; e: number }[]) {
  const nz = terms.filter((t) => t.c !== 0);
  if (!nz.length) return { g: 0, e: 0 };
  const g = nz.reduce((s, t) => gcd(s, t.c), 0);
  const e = Math.min(...nz.map((t) => t.e));
  return { g: nz[0].c < 0 ? -g : g, e };
}
const mono = (c: number, e: number, lead = false) => {
  const mag = Math.abs(c);
  const coef = mag === 1 && e > 0 ? "" : String(mag);
  const v = e === 0 ? "" : e === 1 ? "x" : `x^{${e}}`;
  return `${c < 0 ? (lead ? "-" : " - ") : lead ? "" : " + "}${coef}${v}`;
};

export function GcfFactor({ params }: SimProps) {
  const initMode = str<"gcf" | "grouping">(params, "mode", "gcf", ["gcf", "grouping"]);
  const init = {
    c1: num(params, "c1", 12, -36, 36), e1: num(params, "e1", 3, 0, 4), c2: num(params, "c2", 18, -36, 36), e2: num(params, "e2", 2, 0, 4), c3: num(params, "c3", -6, -36, 36), e3: num(params, "e3", 1, 0, 4),
    p: num(params, "p", 2, 1, 5), q: num(params, "q", 3, -5, 5), r: num(params, "r", 1, 1, 5), s: num(params, "s", -4, -6, 6),
  };
  const [mode, setMode] = useState(initMode);
  const [t, setT] = useState([[init.c1, init.e1], [init.c2, init.e2], [init.c3, init.e3]]);
  const [g4, setG4] = useState([init.p, init.q, init.r, init.s]);
  const W = 480;
  let H = 300;
  let fig: ReactNode;
  let tex = "";
  let rd: { label: string; value: ReactNode; emphasis?: boolean }[] = [];
  if (mode === "gcf") {
    const terms = t.map(([c, e]) => ({ c, e })).filter((x) => x.c !== 0);
    const G = monomialGcf(terms);
    const quot = terms.map((x) => ({ c: G.g ? x.c / G.g : 0, e: x.e - G.e }));
    const poly = terms.map((x, i) => mono(x.c, x.e, i === 0)).join("") || "0";
    const inside = quot.map((x, i) => mono(x.c, x.e, i === 0)).join("");
    const gt = mono(G.g, G.e, true);
    const total = quot.reduce((s, x) => s + Math.max(1, Math.abs(x.c)), 0) || 1;
    const X = 90, Wd = 370, Hh = 90, Y = 50;
    let cx = X;
    const cols = ["var(--math)", "var(--chem)", "var(--physics)"];
    const primes = (n: number) => { const o: number[] = []; let m = Math.abs(n); for (let p = 2; p <= m; p++) while (m % p === 0) { o.push(p); m /= p; } return o; };
    const gPrimes = primes(G.g);
    fig = (
      <>
        <text x={X - 10} y={Y + Hh / 2 + 5} textAnchor="end" fontSize="15" fontWeight="700" fill="var(--ink)">{gt.replace(/\^\{(\d)\}/g, (_, d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}</text>
        {quot.map((x, i) => {
          const w = (Math.max(1, Math.abs(x.c)) / total) * Wd;
          const el = (
            <g key={i}>
              <rect x={cx} y={Y} width={w - 2} height={Hh} fill={cols[i]} fillOpacity={0.22} stroke={cols[i]} strokeWidth={2} />
              <text x={cx + w / 2} y={Y - 10} textAnchor="middle" fontSize="13" fontWeight="700" fill={cols[i]}>{mono(x.c, x.e, true).replace(/\^\{(\d)\}/g, (_, d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}</text>
              <text x={cx + w / 2} y={Y + Hh / 2 + 5} textAnchor="middle" fontSize="13" fill="var(--ink)">{mono(terms[i].c, terms[i].e, true).replace(/\^\{(\d)\}/g, (_, d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}</text>
            </g>
          );
          cx += w;
          return el;
        })}
        <text x={10} y={Y + Hh + 36} fontSize="13" fontWeight="700" fill="var(--ink)">Prime factors (shared ones are the GCF):</text>
        {terms.map((x, i) => {
          const pf = primes(x.c);
          const used = [...gPrimes];
          return (
            <text key={i} x={10} y={Y + Hh + 60 + i * 22} fontSize="13" fill="var(--ink)">
              <tspan fill={cols[i]} fontWeight="700">{Math.abs(x.c)}: </tspan>
              {pf.map((p, j) => { const k = used.indexOf(p); const shared = k >= 0; if (shared) used.splice(k, 1); return <tspan key={j} fontWeight={shared ? 700 : 400} fill={shared ? "var(--success)" : "var(--muted)"}>{j ? " · " : ""}{p}</tspan>; })}
              {pf.length === 0 && <tspan fill="var(--muted)">1</tspan>}
              <tspan fill="var(--muted)">{`   x-power ${x.e}`}</tspan>
            </text>
          );
        })}
      </>
    );
    H = Y + Hh + 70 + terms.length * 22;
    tex = `${poly} = ${gt}\\left(${inside}\\right)`;
    rd = [{ label: "GCF", value: <Tex latex={gt} />, emphasis: true }, { label: "Number part", value: Math.abs(G.g) }, { label: "Variable part", value: <Tex latex={G.e ? (G.e === 1 ? "x" : `x^{${G.e}}`) : "1"} /> }, { label: "Check at x = 2", value: `${fmt(terms.reduce((s, x) => s + x.c * 2 ** x.e, 0))} = ${fmt(G.g * 2 ** G.e * quot.reduce((s, x) => s + x.c * 2 ** x.e, 0))}` }];
  } else {
    const [p, q, r, s] = g4;
    const cells = [[p * r, 3], [q * r, 2], [p * s, 1], [q * s, 0]];
    const X = 130, Y = 60, cw = 150, ch = 70;
    H = 280;
    const label = (c: number, e: number) => mono(c, e, true).replace(/\^\{(\d)\}/g, (_, d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
    fig = (
      <>
        <text x={X + cw / 2} y={Y - 12} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--math)">{label(p, 1)}</text>
        <text x={X + cw * 1.5} y={Y - 12} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--math)">{label(q, 0)}</text>
        <text x={X - 12} y={Y + ch / 2 + 5} textAnchor="end" fontSize="15" fontWeight="700" fill="var(--chem)">{label(r, 2)}</text>
        <text x={X - 12} y={Y + ch * 1.5 + 5} textAnchor="end" fontSize="15" fontWeight="700" fill="var(--chem)">{label(s, 0)}</text>
        {cells.map(([c, e], i) => (
          <g key={i}>
            <rect x={X + (i % 2) * cw} y={Y + Math.floor(i / 2) * ch} width={cw} height={ch} fill={i < 2 ? "var(--math)" : "var(--chem)"} fillOpacity={0.15} stroke="var(--ink)" strokeWidth={1.5} />
            <text x={X + (i % 2) * cw + cw / 2} y={Y + Math.floor(i / 2) * ch + ch / 2 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)">{label(c, e)}</text>
          </g>
        ))}
        <text x={10} y={Y + 2 * ch + 34} fontSize="13" fill="var(--ink)">Top row: GCF {label(r, 2)} leaves ({label(p, 1)} {q < 0 ? "−" : "+"} {Math.abs(q)}).</text>
        <text x={10} y={Y + 2 * ch + 56} fontSize="13" fill="var(--ink)">Bottom row: GCF {label(s, 0)} leaves the same binomial, so it factors out.</text>
      </>
    );
    const exp = polyLatex([p * r, q * r, p * s, q * s]);
    tex = `${exp} = ${mono(r, 2, true)}(${mono(p, 1, true)}${mono(q, 0)})${mono(s, 0)}(${mono(p, 1, true)}${mono(q, 0)}) = (${mono(r, 2, true)}${mono(s, 0)})(${mono(p, 1, true)}${mono(q, 0)})`;
    rd = [{ label: "Common binomial", value: <Tex latex={`${mono(p, 1, true)}${mono(q, 0)}`} />, emphasis: true }, { label: "Other factor", value: <Tex latex={`${mono(r, 2, true)}${mono(s, 0)}`} /> }, { label: "Expanded", value: <Tex latex={exp} /> }, { label: "Terms", value: 4 }];
  }
  const setTi = (i: number, j: number, v: number) => setT((o) => o.map((row, k) => (k === i ? row.map((x, l) => (l === j ? v : x)) : row)));
  return (
    <SimShell
      subject="mathematics"
      title="Factoring out the GCF"
      onReset={() => { setMode(initMode); setT([[init.c1, init.e1], [init.c2, init.e2], [init.c3, init.e3]]); setG4([init.p, init.q, init.r, init.s]); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Area model: ${tex.replace(/\\[a-z]+|[{}]/g, " ")}`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Method" value={mode} onChange={setMode} options={[{ value: "gcf", label: "GCF" }, { value: "grouping", label: "Grouping" }]} />
          <EqBox><Tex fit latex={tex} /></EqBox>
          {mode === "gcf" ? [0, 1, 2].map((i) => (
            <div key={i} className="grid grid-cols-2 gap-3">
              <Slider label={`Term ${i + 1} coefficient`} value={t[i][0]} min={-36} max={36} step={1} onChange={(v) => setTi(i, 0, v)} />
              <Slider label="power of x" value={t[i][1]} min={0} max={4} step={1} onChange={(v) => setTi(i, 1, v)} />
            </div>
          )) : (
            <div className="grid grid-cols-2 gap-3">
              {(["p (x coefficient)", "q (constant)", "r (x² coefficient)", "s (constant)"] as const).map((lab, i) => (
                <Slider key={lab} label={lab} value={g4[i]} min={i === 0 || i === 2 ? 1 : -6} max={i === 0 || i === 2 ? 5 : 6} step={1} onChange={(v) => setG4((o) => o.map((x, k) => (k === i ? v : x)))} />
              ))}
            </div>
          )}
          {mode === "gcf" && <Note>Set a coefficient to 0 to drop that term. A negative leading term pulls out a negative GCF.</Note>}
        </>
      }
      readouts={rd}
      assumptions={[
        "The GCF of monomials is the GCF of the coefficients times the lowest power of each shared variable.",
        "Factoring is the distributive property backwards: the GCF is the shared height of the rectangle and each width is a term ÷ GCF.",
        "Grouping: split four terms into two pairs, factor each pair's GCF, then factor out the common binomial.",
        "Rectangle widths are drawn by coefficient size only, not to scale for x.",
      ]}
    />
  );
}
