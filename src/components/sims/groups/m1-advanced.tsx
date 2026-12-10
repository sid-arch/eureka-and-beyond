// Group m1, Algebra 2: complex plane, matrices, synthetic division, Pascal's
// triangle, sequences and series, sigma notation, induction, logarithms.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { Choice, EqBox, fnPath, GraphFrame, horner, Note, polyLatex, str } from "./m1-common";

const cTex = (re: number, im: number) => {
  const r = fmt(re, 3), i = fmt(Math.abs(im), 3);
  if (Math.abs(im) < 1e-12) return r;
  const it = i === "1" ? "i" : `${i}i`;
  if (Math.abs(re) < 1e-12) return `${im < 0 ? "-" : ""}${it}`;
  return `${r} ${im < 0 ? "-" : "+"} ${it}`;
};

// ---------------------------------------------------------------------------
// Complex numbers on the plane
// ---------------------------------------------------------------------------

type COp = "add" | "sub" | "mul" | "div" | "conj" | "ipow";
export function complexOp(op: COp, a: number, b: number, c: number, d: number, n = 1): [number, number] {
  switch (op) {
    case "add": return [a + c, b + d];
    case "sub": return [a - c, b - d];
    case "mul": return [a * c - b * d, a * d + b * c];
    case "div": { const m = c * c + d * d; return m === 0 ? [NaN, NaN] : [(a * c + b * d) / m, (b * c - a * d) / m]; }
    case "conj": return [a, -b];
    default: { let re = a, im = b; for (let k = 0; k < ((n % 4) + 4) % 4; k++) [re, im] = [-im, re]; return [re, im]; }
  }
}

export function ComplexPlane({ params }: SimProps) {
  const initOp = str<COp>(params, "op", "mul", ["add", "sub", "mul", "div", "conj", "ipow"]);
  const init = { a: num(params, "a", 3, -5, 5), b: num(params, "b", 1, -5, 5), c: num(params, "c", 1, -5, 5), d: num(params, "d", 2, -5, 5), n: num(params, "n", 1, 0, 8) };
  const [op, setOp] = useState(initOp);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const [c, setC] = useState(init.c);
  const [d, setD] = useState(init.d);
  const [n, setN] = useState(init.n);
  const [re, im] = complexOp(op, a, b, c, d, n);
  const usesW = op === "add" || op === "sub" || op === "mul" || op === "div";
  const mags = [Math.hypot(a, b), usesW ? Math.hypot(c, d) : 0, Number.isFinite(re) ? Math.hypot(re, im) : 0];
  const R = Math.max(6, Math.ceil(Math.max(...mags) * 1.15));
  const arrow = (x: number, y: number, col: string, sx: (v: number) => number, sy: (v: number) => number, label: string, w = 3) => (
    <g>
      <line x1={sx(0)} y1={sy(0)} x2={sx(x)} y2={sy(y)} stroke={col} strokeWidth={w} />
      <circle cx={sx(x)} cy={sy(y)} r={6} fill={col} />
      <text x={sx(x) + 8} y={sy(y) - 8} fontSize="13" fontWeight="700" fill={col}>{label}</text>
    </g>
  );
  const argDeg = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI;
  const opTex = { add: "z + w", sub: "z - w", mul: "zw", div: "\\frac{z}{w}", conj: "\\bar z", ipow: `i^{${n}} z` }[op];
  return (
    <SimShell
      subject="mathematics"
      title="Complex numbers on the plane"
      onReset={() => { setOp(initOp); setA(init.a); setB(init.b); setC(init.c); setD(init.d); setN(init.n); }}
      visual={
        <GraphFrame xMin={-R} xMax={R} yMin={-R * 0.8} yMax={R * 0.8} H={384} xLabel="real" yLabel="imaginary" label={`z = ${cTex(a, b)}${usesW ? `, w = ${cTex(c, d)}` : ""}; result ${Number.isFinite(re) ? cTex(re, im) : "undefined"}.`}>
          {(sx, sy) => (
            <>
              {op === "add" && <path d={`M${sx(a)},${sy(b)} L${sx(a + c)},${sy(b + d)} L${sx(c)},${sy(d)}`} fill="none" stroke="var(--muted)" strokeDasharray="5 4" />}
              {op === "ipow" && [0, 1, 2, 3].map((k) => { const [x, y] = complexOp("ipow", a, b, 0, 0, k); return <circle key={k} cx={sx(x)} cy={sy(y)} r={4} fill="none" stroke="var(--muted)" strokeWidth={2} />; })}
              {op === "conj" && <line x1={sx(a)} x2={sx(a)} y1={sy(b)} y2={sy(-b)} stroke="var(--muted)" strokeDasharray="4 4" />}
              {arrow(a, b, "var(--math)", sx, sy, "z")}
              {usesW && arrow(c, d, "var(--chem)", sx, sy, "w")}
              {Number.isFinite(re) && arrow(re, im, "var(--success)", sx, sy, "result", 4)}
            </>
          )}
        </GraphFrame>
      }
      controls={
        <>
          <Choice label="Operation" value={op} onChange={setOp} options={[{ value: "add", label: "Add z + w" }, { value: "sub", label: "Subtract z − w" }, { value: "mul", label: "Multiply zw" }, { value: "div", label: "Divide z / w" }, { value: "conj", label: "Conjugate of z" }, { value: "ipow", label: "Multiply z by powers of i" }]} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="z real part" value={a} min={-5} max={5} step={0.5} onChange={setA} />
            <Slider label="z imaginary part" value={b} min={-5} max={5} step={0.5} onChange={setB} />
            {usesW && <Slider label="w real part" value={c} min={-5} max={5} step={0.5} onChange={setC} />}
            {usesW && <Slider label="w imaginary part" value={d} min={-5} max={5} step={0.5} onChange={setD} />}
          </div>
          {op === "ipow" && <Slider label="Power of i" value={n} min={0} max={8} step={1} onChange={setN} />}
          <EqBox><Tex fit latex={`${opTex} = ${Number.isFinite(re) ? cTex(re, im) : "\\text{undefined}"}`} /></EqBox>
          {op === "div" && <Note>Multiply top and bottom by the conjugate of w: <Tex latex={`\\frac{(${cTex(a, b)})(${cTex(c, -d)})}{${fmt(c * c + d * d)}}`} />. The bottom becomes c² + d², a real number.</Note>}
          {op === "mul" && <Note>Use i² = −1: (a + bi)(c + di) = (ac − bd) + (ad + bc)i. Lengths multiply and angles add.</Note>}
          {op === "ipow" && <Note>Each factor of i turns z a quarter turn counterclockwise: i, −1, −i, 1 repeats every 4.</Note>}
        </>
      }
      readouts={[
        { label: "Result", value: Number.isFinite(re) ? <Tex latex={cTex(re, im)} /> : "undefined (w = 0)", emphasis: true },
        { label: "|z|", value: fmt(Math.hypot(a, b), 3) },
        { label: "|result|", value: Number.isFinite(re) ? fmt(Math.hypot(re, im), 3) : "—" },
        { label: op === "ipow" ? `i^${n}` : "Angle of result", value: op === "ipow" ? ["1", "i", "−1", "−i"][n % 4] : Number.isFinite(re) ? `${fmt(argDeg(re, im), 1)}°` : "—" },
      ]}
      assumptions={[
        "i is defined by i² = −1, so √−k = i√k for k > 0. a + bi is drawn as the point (a, b).",
        "Adding complex numbers adds their arrows tip to tail (a parallelogram).",
        "Multiplying multiplies lengths and adds angles; multiplying by i rotates 90°.",
        "Dividing by w = 0 is undefined. The window grows to fit the largest arrow.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Matrices: arithmetic, transformations, determinant, inverse, solving AX = B
// ---------------------------------------------------------------------------

type M2 = [number, number, number, number];
type MMode = "arith" | "transform" | "inverse" | "solve";
type MOp = "add" | "sub" | "scale" | "AB" | "BA";
export const mmul = (A: M2, B: M2): M2 => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]];
export const det2 = (A: M2) => A[0] * A[3] - A[1] * A[2];
export const inv2 = (A: M2): M2 | null => { const D = det2(A); return D === 0 ? null : [A[3] / D, -A[1] / D, -A[2] / D, A[0] / D]; };
export const det3 = (m: number[]) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
const matTex = (M: number[], d = 3) => `\\begin{bmatrix} ${fmt(M[0], d)} & ${fmt(M[1], d)} \\\\ ${fmt(M[2], d)} & ${fmt(M[3], d)} \\end{bmatrix}`;

function MatGrid({ x, y, M, label, col, hl }: { x: number; y: number; M: number[]; label: string; col: string; hl?: { row?: number; col?: number; cell?: number } }) {
  const cw = 46, ch = 34;
  return (
    <g>
      <text x={x + cw} y={y - 8} textAnchor="middle" fontSize="14" fontWeight="700" fill={col}>{label}</text>
      <path d={`M${x + 6},${y} h-6 v${2 * ch} h6 M${x + 2 * cw - 6},${y} h6 v${2 * ch} h-6`} fill="none" stroke="var(--ink)" strokeWidth={2} />
      {M.map((v, i) => {
        const r = Math.floor(i / 2), c = i % 2;
        const on = hl && (hl.row === r || hl.col === c || hl.cell === i);
        return (
          <g key={i}>
            {on && <rect x={x + c * cw + 4} y={y + r * ch + 3} width={cw - 8} height={ch - 6} rx={5} fill={col} fillOpacity={0.25} />}
            <text x={x + c * cw + cw / 2} y={y + r * ch + 22} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{fmt(v, 2)}</text>
          </g>
        );
      })}
    </g>
  );
}

export function MatrixLab({ params }: SimProps) {
  const initMode = str<MMode>(params, "mode", "transform", ["arith", "transform", "inverse", "solve"]);
  const A0: M2 = [num(params, "a", 2, -3, 3), num(params, "b", 1, -3, 3), num(params, "c", 0, -3, 3), num(params, "d", 1, -3, 3)];
  const B0: M2 = [num(params, "e", 1, -3, 3), num(params, "f", -1, -3, 3), num(params, "g", 2, -3, 3), num(params, "h", 0, -3, 3)];
  const initOp = str<MOp>(params, "op", "AB", ["add", "sub", "scale", "AB", "BA"]);
  const [mode, setMode] = useState(initMode);
  const [A, setA] = useState<M2>(A0);
  const [B, setB] = useState<M2>(B0);
  const [op, setOp] = useState(initOp);
  const [k, setK] = useState(num(params, "k", 2, -3, 3));
  const [cell, setCell] = useState(0);
  const [tgt, setTgt] = useState([num(params, "p", 4, -6, 6), num(params, "q", 1, -6, 6)]);
  const D = det2(A), Ai = inv2(A);
  const res: M2 = op === "add" ? A.map((v, i) => v + B[i]) as M2 : op === "sub" ? A.map((v, i) => v - B[i]) as M2 : op === "scale" ? A.map((v) => k * v) as M2 : op === "AB" ? mmul(A, B) : mmul(B, A);
  const ap = (M: number[], x: number, y: number) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
  const X = Ai ? ap(Ai, tgt[0], tgt[1]) : null;
  const setIn = (which: "A" | "B", i: number, v: number) => (which === "A" ? setA : setB)((o) => o.map((q, j) => (j === i ? v : q)) as M2);
  const F = [[0, 0], [0, 1], [0.6, 1], [0, 1], [0, 0.55], [0.45, 0.55]];
  let visual: ReactNode;
  if (mode === "arith") {
    const r = Math.floor(cell / 2), c = cell % 2;
    const [L, Rm] = op === "BA" ? [B, A] : [A, B];
    const prod = op === "AB" || op === "BA";
    visual = (
      <svg viewBox="0 0 480 220" role="img" aria-label={`${op} result ${res.map((v) => fmt(v)).join(", ")}`} className="block h-auto w-full">
        <MatGrid x={20} y={40} M={op === "BA" ? B : A} label={op === "BA" ? "B" : op === "scale" ? `${k} ×  A` : "A"} col="var(--math)" hl={prod ? { row: r } : { cell }} />
        {op !== "scale" && <MatGrid x={175} y={40} M={op === "BA" ? A : B} label={op === "BA" ? "A" : "B"} col="var(--chem)" hl={prod ? { col: c } : { cell }} />}
        <text x={op === "scale" ? 140 : 135} y={84} fontSize="22" fontWeight="700" fill="var(--ink)">{op === "add" ? "+" : op === "sub" ? "−" : op === "scale" ? "" : "×"}</text>
        <text x={290} y={84} fontSize="22" fontWeight="700" fill="var(--ink)">=</text>
        <MatGrid x={325} y={40} M={res} label="result" col="var(--success)" hl={{ cell }} />
        <text x={20} y={150} fontSize="13" fill="var(--ink)">
          {prod ? `Row ${r + 1} · column ${c + 1}: ${fmt(L[2 * r])}×${fmt(Rm[c])} + ${fmt(L[2 * r + 1])}×${fmt(Rm[2 + c])} = ${fmt(res[cell])}` : op === "scale" ? `${k} × ${fmt(A[cell])} = ${fmt(res[cell])}` : `${fmt(A[cell])} ${op === "add" ? "+" : "−"} ${fmt(B[cell])} = ${fmt(res[cell])}: matching positions`}
        </text>
        {prod && <text x={20} y={178} fontSize="13" fill="var(--muted)">AB = {mmul(A, B).map((v) => fmt(v)).join(", ")} but BA = {mmul(B, A).map((v) => fmt(v)).join(", ")}</text>}
        <text x={20} y={204} fontSize="12" fill="var(--muted)">Products need (columns of the left) = (rows of the right): 2×2 times 2×2 gives 2×2.</text>
      </svg>
    );
  } else {
    const showInv = mode === "inverse" && Ai;
    visual = (
      <GraphFrame xMin={-6} xMax={6} yMin={-5} yMax={5} H={384} label={mode === "solve" ? `A maps X to B. B = (${tgt.join(", ")}). ${X ? `X = (${fmt(X[0])}, ${fmt(X[1])})` : "A has no inverse."}` : `Unit square mapped by A to a parallelogram of signed area ${fmt(D)}.`}>
        {(sx, sy) => {
          const poly = (M: number[] | null, pts: number[][]) => pts.map(([x, y]) => (M ? ap(M, x, y) : [x, y])).map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");
          const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
          return (
            <>
              <polygon points={poly(null, sq)} fill="var(--muted)" fillOpacity={0.15} stroke="var(--muted)" strokeDasharray="4 4" />
              <polygon points={poly(A, sq)} fill={D < 0 ? "var(--danger)" : "var(--math)"} fillOpacity={0.25} stroke={D < 0 ? "var(--danger)" : "var(--math)"} strokeWidth={2.5} />
              <polyline points={poly(A, F)} fill="none" stroke="var(--ink)" strokeWidth={3} />
              <line x1={sx(0)} y1={sy(0)} x2={sx(A[0])} y2={sy(A[2])} stroke="var(--math)" strokeWidth={3.5} />
              <line x1={sx(0)} y1={sy(0)} x2={sx(A[1])} y2={sy(A[3])} stroke="var(--chem)" strokeWidth={3.5} />
              {showInv && <polygon points={poly(Ai, sq)} fill="var(--success)" fillOpacity={0.2} stroke="var(--success)" strokeWidth={2} strokeDasharray="6 4" />}
              {mode === "solve" && <>
                <circle cx={sx(tgt[0])} cy={sy(tgt[1])} r={7} fill="var(--chem)" />
                <text x={sx(tgt[0]) + 9} y={sy(tgt[1]) - 9} fontSize="13" fontWeight="700" fill="var(--chem)">B</text>
                {X && <><circle cx={sx(X[0])} cy={sy(X[1])} r={7} fill="var(--success)" /><text x={sx(X[0]) + 9} y={sy(X[1]) - 9} fontSize="13" fontWeight="700" fill="var(--success)">X</text><line x1={sx(X[0])} y1={sy(X[1])} x2={sx(tgt[0])} y2={sy(tgt[1])} stroke="var(--ink)" strokeDasharray="5 4" /></>}
              </>}
            </>
          );
        }}
      </GraphFrame>
    );
  }
  return (
    <SimShell
      subject="mathematics"
      title="Matrices"
      onReset={() => { setMode(initMode); setA(A0); setB(B0); setOp(initOp); setK(num(params, "k", 2, -3, 3)); setCell(0); setTgt([num(params, "p", 4, -6, 6), num(params, "q", 1, -6, 6)]); }}
      visual={visual}
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "arith", label: "Arithmetic" }, { value: "transform", label: "Transform" }, { value: "inverse", label: "Inverse" }, { value: "solve", label: "AX = B" }]} />
          <EqBox><Tex latex={`A = ${matTex(A)}`} /></EqBox>
          <div className="grid grid-cols-2 gap-3">
            {["a", "b", "c", "d"].map((l, i) => <Slider key={l} label={`A: ${l}`} value={A[i]} min={-3} max={3} step={0.5} onChange={(v) => setIn("A", i, v)} />)}
          </div>
          {mode === "arith" && (
            <>
              <Choice label="Operation" value={op} onChange={setOp} options={[{ value: "add", label: "A + B" }, { value: "sub", label: "A − B" }, { value: "scale", label: "kA" }, { value: "AB", label: "AB" }, { value: "BA", label: "BA" }]} />
              {op === "scale" ? <Slider label="Scalar k" value={k} min={-3} max={3} step={0.5} onChange={setK} /> : (
                <div className="grid grid-cols-2 gap-3">{["e", "f", "g", "h"].map((l, i) => <Slider key={l} label={`B: ${l}`} value={B[i]} min={-3} max={3} step={0.5} onChange={(v) => setIn("B", i, v)} />)}</div>
              )}
              <Segmented label="Result entry" value={String(cell)} onChange={(v) => setCell(Number(v))} options={[{ value: "0", label: "1,1" }, { value: "1", label: "1,2" }, { value: "2", label: "2,1" }, { value: "3", label: "2,2" }]} />
            </>
          )}
          {mode === "solve" && <div className="grid grid-cols-2 gap-3"><Slider label="B: first" value={tgt[0]} min={-6} max={6} step={1} onChange={(v) => setTgt([v, tgt[1]])} /><Slider label="B: second" value={tgt[1]} min={-6} max={6} step={1} onChange={(v) => setTgt([tgt[0], v])} /></div>}
          {mode !== "arith" && <Note>Blue and orange arrows are A's columns: where (1, 0) and (0, 1) land. The F shows orientation; red fill means it was flipped (det &lt; 0).</Note>}
        </>
      }
      readouts={mode === "arith" ? [
        { label: "Result", value: <Tex latex={matTex(res, 2)} />, emphasis: true },
        { label: "AB = BA?", value: mmul(A, B).every((v, i) => Math.abs(v - mmul(B, A)[i]) < 1e-9) ? "Yes, here" : "No" },
        { label: "Dimensions", value: "2×2" },
        { label: "Entry shown", value: fmt(res[cell], 3) },
      ] : [
        { label: "det A = ad − bc", value: fmt(D, 3), emphasis: true },
        { label: "Area scale", value: `× ${fmt(Math.abs(D), 3)}${D < 0 ? " (flipped)" : ""}` },
        { label: "A⁻¹", value: Ai ? <Tex latex={matTex(Ai, 3)} /> : "none (det = 0)" },
        { label: mode === "solve" ? "X = A⁻¹B" : "3×3 example det", value: mode === "solve" ? (X ? `(${fmt(X[0], 3)}, ${fmt(X[1], 3)})` : "no unique X") : fmt(det3([A[0], A[1], 0, A[2], A[3], 0, 0, 0, 1]), 3) },
      ]}
      assumptions={[
        "Add and subtract matrices entry by entry (same dimensions). kA multiplies every entry.",
        "Entry (i, j) of AB is row i of A dotted with column j of B. In general AB ≠ BA.",
        "det A = ad − bc is the factor by which A scales areas; negative means orientation flips. If det A = 0, the square collapses to a line and A has no inverse.",
        "A⁻¹ = (1/det A)[d −b; −c a]. Solving AX = B means finding the point X that A sends to B: X = A⁻¹B.",
        "The 3×3 readout embeds A in a 3×3 block matrix with a 1 in the corner, so its determinant equals det A (cofactor expansion).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Synthetic division, Remainder and Factor Theorems, rational zeros
// ---------------------------------------------------------------------------

const POLYS: Record<string, { label: string; c: number[] }> = {
  p123: { label: "x³ − 6x² + 11x − 6", c: [1, -6, 11, -6] },
  p2: { label: "2x³ + 3x² − 8x + 3", c: [2, 3, -8, 3] },
  p3: { label: "x³ + x² − 4x − 4", c: [1, 1, -4, -4] },
  p4: { label: "x³ − 2x² + x − 2", c: [1, -2, 1, -2] },
  p5: { label: "x⁴ − 5x² + 4", c: [1, 0, -5, 0, 4] },
  p6: { label: "2x³ − 5x² + x + 2", c: [2, -5, 1, 2] },
};
export function syntheticDivide(coeffs: number[], c: number) {
  const row2: number[] = [0];
  const out: number[] = [coeffs[0]];
  for (let i = 1; i < coeffs.length; i++) { row2.push(out[i - 1] * c); out.push(coeffs[i] + row2[i]); }
  return { row2, out, q: out.slice(0, -1), r: out[out.length - 1] };
}
export function rationalCandidates(coeffs: number[]) {
  const divs = (n: number) => { const a = Math.abs(n); const o: number[] = []; for (let i = 1; i <= a; i++) if (a % i === 0) o.push(i); return o; };
  const ps = divs(coeffs[coeffs.length - 1]), qs = divs(coeffs[0]);
  const set = new Set<number>();
  for (const p of ps) for (const q of qs) { set.add(p / q); set.add(-p / q); }
  return [...set].sort((a, b) => a - b);
}

export function SyntheticDivision({ params }: SimProps) {
  const initP = str(params, "poly", "p123", Object.keys(POLYS));
  const [pk, setPk] = useState(initP);
  const [c, setC] = useState(num(params, "c", 2, -4, 4));
  const [shown, setShown] = useState(99);
  const P = POLYS[pk].c;
  const s = syntheticDivide(P, c);
  const k = Math.min(shown, P.length);
  const cands = rationalCandidates(P);
  const zeros = cands.filter((x) => Math.abs(horner(P, x)) < 1e-9);
  const W = 480, cw = 70, x0 = 80;
  return (
    <SimShell
      subject="mathematics"
      title="Synthetic division"
      onReset={() => { setPk(initP); setC(num(params, "c", 2, -4, 4)); setShown(99); }}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} 150`} role="img" aria-label={`Synthetic division of ${POLYS[pk].label} by x − ${c}: bottom row ${s.out.map((v) => fmt(v)).join(", ")}, remainder ${fmt(s.r)}.`} className="block h-auto w-full">
            <text x={30} y={40} textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--chem)">{fmt(c)}</text>
            <path d={`M55,14 V112 M55,112 H${x0 + P.length * cw}`} stroke="var(--ink)" strokeWidth={2} fill="none" />
            {P.map((v, i) => <text key={`t${i}`} x={x0 + i * cw + cw / 2} y={40} textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)">{v}</text>)}
            {s.row2.map((v, i) => i > 0 && i < k && <text key={`m${i}`} x={x0 + i * cw + cw / 2} y={88} textAnchor="middle" fontSize="15" fill="var(--chem)">{fmt(v, 3)}</text>)}
            {s.out.map((v, i) => i < k && <text key={`b${i}`} x={x0 + i * cw + cw / 2} y={136} textAnchor="middle" fontSize="17" fontWeight="700" fill={i === P.length - 1 ? (Math.abs(v) < 1e-9 ? "var(--success)" : "var(--danger)") : "var(--math)"}>{fmt(v, 3)}</text>)}
            {k > 1 && k <= P.length && <path d={`M${x0 + (k - 2) * cw + cw / 2 + 10},${130} L${x0 + (k - 1) * cw + cw / 2 - 12},${94}`} stroke="var(--chem)" strokeWidth={1.5} markerEnd="url(#m1-sd)" />}
            <defs><marker id="m1-sd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--chem)" /></marker></defs>
            {k >= P.length && <rect x={x0 + (P.length - 1) * cw + 8} y={116} width={cw - 16} height={28} rx={6} fill="none" stroke={Math.abs(s.r) < 1e-9 ? "var(--success)" : "var(--danger)"} strokeWidth={2} />}
          </svg>
          <GraphFrame xMin={-4.5} xMax={4.5} yMin={-12} yMax={12} H={240} label={`Graph of P(x); the point (${c}, ${fmt(horner(P, c))}) has height equal to the remainder.`}>
            {(sx, sy) => (
              <>
                <path d={fnPath((x) => horner(P, x), -4.5, 4.5, sx, sy, -12, 12)} fill="none" stroke="var(--math)" strokeWidth={3} />
                {cands.filter((x) => Math.abs(x) <= 4.5).map((x) => <circle key={x} cx={sx(x)} cy={sy(0)} r={4} fill={zeros.includes(x) ? "var(--success)" : "var(--muted)"} />)}
                <line x1={sx(c)} x2={sx(c)} y1={sy(0)} y2={sy(horner(P, c))} stroke="var(--chem)" strokeWidth={2.5} />
                <circle cx={sx(c)} cy={sy(horner(P, c))} r={7} fill="var(--chem)" />
              </>
            )}
          </GraphFrame>
        </div>
      }
      controls={
        <>
          <Choice label="Polynomial P(x)" value={pk} onChange={setPk} options={Object.entries(POLYS).map(([key, v]) => ({ value: key, label: v.label }))} />
          <Slider label="Divide by x − c, with c =" value={c} min={-4} max={4} step={0.5} onChange={setC} />
          <Slider label="Steps shown" value={Math.min(k, P.length)} min={1} max={P.length} step={1} onChange={setShown} />
          <EqBox><Tex fit latex={`P(x) = (x ${c < 0 ? "+" : "-"} ${fmt(Math.abs(c))})(${polyLatex(s.q)}) ${s.r < 0 ? "-" : "+"} ${fmt(Math.abs(s.r), 3)}`} /></EqBox>
          <Note>Bring down the first coefficient, multiply by c, add to the next column; repeat. Possible rational zeros ±p/q: {cands.map((x) => fmt(x, 2)).join(", ")}. Green dots are actual zeros.</Note>
        </>
      }
      readouts={[
        { label: "Remainder", value: fmt(s.r, 3), emphasis: true },
        { label: `P(${fmt(c)})`, value: fmt(horner(P, c), 3) },
        { label: `Is x − ${fmt(c)} a factor?`, value: Math.abs(s.r) < 1e-9 ? "Yes" : "No" },
        { label: "Rational zeros", value: zeros.length ? zeros.map((z) => fmt(z, 2)).join(", ") : "none" },
      ]}
      assumptions={[
        "Synthetic division divides by x − c using only coefficients; every power must have a coefficient (0 for missing terms).",
        "Remainder Theorem: the remainder equals P(c), the height of the graph at x = c.",
        "Factor Theorem: x − c is a factor exactly when P(c) = 0. The quotient then holds the remaining zeros (solve it as a quadratic, possibly with complex zeros).",
        "Rational Root Theorem: any rational zero is ±(factor of the constant)/(factor of the leading coefficient).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Pascal's triangle and the Binomial Theorem
// ---------------------------------------------------------------------------

export function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

export function PascalTriangle({ params }: SimProps) {
  const init = { n: num(params, "n", 4, 0, 10), k: num(params, "k", 1, 0, 10), a: num(params, "a", 1, -3, 3), b: num(params, "b", 1, -3, 3) };
  const [n, setN] = useState(init.n);
  const [k0, setK] = useState(init.k);
  const [a, setA] = useState(init.a);
  const [b, setB] = useState(init.b);
  const k = Math.min(k0, n);
  const W = 480, rowH = 32, sp = 42;
  const coef = choose(n, k) * a ** (n - k) * b ** k;
  const terms = Array.from({ length: n + 1 }, (_, j) => ({ j, c: choose(n, j) * a ** (n - j) * b ** j, p: n - j }));
  const expTex = terms.filter((t) => t.c !== 0).map((t, i) => `${t.c < 0 ? "-" : i ? "+" : ""}${Math.abs(t.c) === 1 && t.p > 0 ? "" : Math.abs(t.c)}${t.p === 0 ? "" : t.p === 1 ? "x" : `x^{${t.p}}`}`).join(" ") || "0";
  const bin = `(${a === 1 ? "" : a === -1 ? "-" : a}x ${b < 0 ? "-" : "+"} ${Math.abs(b)})^{${n}}`;
  return (
    <SimShell
      subject="mathematics"
      title="Pascal's triangle and the Binomial Theorem"
      onReset={() => { setN(init.n); setK(init.k); setA(init.a); setB(init.b); }}
      visual={
        <svg viewBox={`0 0 ${W} ${11 * rowH + 20}`} role="img" aria-label={`Pascal's triangle, rows 0 to 10. Row ${n}: ${Array.from({ length: n + 1 }, (_, j) => choose(n, j)).join(", ")}. Entry ${k} is ${choose(n, k)}.`} className="block h-auto w-full">
          {Array.from({ length: 11 }, (_, r) => Array.from({ length: r + 1 }, (_, j) => {
            const x = W / 2 + (j - r / 2) * sp, y = 22 + r * rowH;
            const isSel = r === n && j === k, parent = n > 0 && r === n - 1 && (j === k || j === k - 1), inRow = r === n;
            return (
              <g key={`${r}-${j}`}>
                {(isSel || parent || inRow) && <rect x={x - 19} y={y - 15} width={38} height={24} rx={7} fill={isSel ? "var(--math)" : parent ? "var(--chem)" : "var(--math)"} fillOpacity={isSel ? 0.55 : parent ? 0.35 : 0.12} />}
                <text x={x} y={y + 3} textAnchor="middle" fontSize={choose(r, j) > 99 ? 12 : 14} fontWeight={inRow ? 700 : 400} fill={r > n ? "var(--muted)" : "var(--ink)"}>{choose(r, j)}</text>
              </g>
            );
          }))}
        </svg>
      }
      controls={
        <>
          <Slider label="Power n (row)" value={n} min={0} max={10} step={1} onChange={setN} />
          <Slider label="Term k (position in row)" value={k} min={0} max={n} step={1} onChange={setK} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="x coefficient" value={a} min={-3} max={3} step={1} onChange={setA} />
            <Slider label="Constant" value={b} min={-3} max={3} step={1} onChange={setB} />
          </div>
          <EqBox><Tex fit latex={`${bin} = ${expTex}`} /></EqBox>
          <Note>Each entry is the sum of the two above it (orange). Term k is C(n, k)(ax)^(n−k) b^k.</Note>
        </>
      }
      readouts={[
        { label: `C(${n}, ${k})`, value: choose(n, k), emphasis: true },
        { label: `Coefficient of x^${n - k}`, value: coef },
        { label: "Row sum", value: `2^${n} = ${2 ** n}` },
        { label: "Number of terms", value: n + 1 },
      ]}
      assumptions={[
        "Row n of Pascal's triangle lists C(n, 0), …, C(n, n): the number of ways to choose k of n factors to contribute b.",
        "Binomial Theorem: (a + b)ⁿ = Σ C(n, k) aⁿ⁻ᵏ bᵏ, so (ax + b)ⁿ has the coefficient C(n, k)·aⁿ⁻ᵏ·bᵏ on xⁿ⁻ᵏ.",
        "C(n, k) = C(n − 1, k − 1) + C(n − 1, k), which is why each entry is the sum of the two above it.",
        "Rows go up to n = 10 so every number fits.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Arithmetic and geometric sequences and series
// ---------------------------------------------------------------------------

export const arithSum = (a1: number, d: number, n: number) => (n * (2 * a1 + (n - 1) * d)) / 2;
export const geoSum = (a1: number, r: number, n: number) => (r === 1 ? a1 * n : (a1 * (1 - r ** n)) / (1 - r));

export function SequenceSum({ params }: SimProps) {
  const initMode = str<"arith" | "geo">(params, "mode", "arith", ["arith", "geo"]);
  const init = { a1: num(params, "a1", 2, -5, 10), d: num(params, "d", 3, -3, 5), r: num(params, "r", 0.5, -1.5, 2), n: num(params, "n", 6, 1, 20), pair: typeof params?.pair === "boolean" ? (params.pair as boolean) : false };
  const [mode, setMode] = useState(initMode);
  const [a1, setA1] = useState(init.a1);
  const [d, setD] = useState(init.d);
  const [r, setR] = useState(init.r);
  const [n0, setN] = useState(init.n);
  const [pair, setPair] = useState(init.pair);
  const n = mode === "arith" ? Math.min(n0, 15) : n0;
  const terms = Array.from({ length: n }, (_, i) => (mode === "arith" ? a1 + i * d : a1 * r ** i));
  const S = mode === "arith" ? arithSum(a1, d, n) : geoSum(a1, r, n);
  const W = 480;
  const conv = mode === "geo" && Math.abs(r) < 1;
  const limit = conv ? a1 / (1 - r) : NaN;
  let fig: ReactNode;
  let H = 300;
  if (mode === "arith") {
    const allPos = terms.every((t) => t >= 0);
    const top = Math.max(1, ...terms.map(Math.abs), pair && allPos ? terms[0] + terms[n - 1] : 0);
    const lo = Math.min(0, ...terms);
    const bw = Math.min(40, 440 / n);
    const sy = (v: number) => 270 - ((v - lo) / (top - lo)) * 240;
    fig = (
      <>
        <line x1={20} x2={460} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
        {terms.map((t, i) => (
          <g key={i}>
            <rect x={20 + i * bw + 1} y={Math.min(sy(t), sy(0))} width={bw - 2} height={Math.abs(sy(t) - sy(0))} fill={t < 0 ? "var(--danger)" : "var(--math)"} fillOpacity={0.55} />
            {pair && allPos && <rect x={20 + i * bw + 1} y={sy(t + terms[n - 1 - i])} width={bw - 2} height={sy(t) - sy(t + terms[n - 1 - i])} fill="var(--chem)" fillOpacity={0.4} />}
            {bw > 24 && <text x={20 + i * bw + bw / 2} y={Math.min(sy(t), sy(0)) - 4} textAnchor="middle" fontSize="11" fill="var(--ink)">{fmt(t, 1)}</text>}
          </g>
        ))}
        {pair && allPos && <text x={20} y={20} fontSize="13" fontWeight="700" fill="var(--ink)">Every column is a₁ + aₙ = {fmt(terms[0] + terms[n - 1])}: {n} columns hold 2Sₙ</text>}
        {pair && !allPos && <text x={20} y={20} fontSize="12" fill="var(--muted)">Pairing picture needs nonnegative terms; the formula still works.</text>}
      </>
    );
  } else {
    const shownT = terms.map((t) => Math.max(-50, Math.min(50, t)));
    const tmax = Math.max(1e-9, ...shownT.map(Math.abs));
    const bw = Math.min(32, 440 / n);
    const sums: number[] = [];
    terms.reduce((acc, t) => { sums.push(acc + t); return acc + t; }, 0);
    const lo = Math.min(0, ...sums, conv ? limit : 0), hi = Math.max(1, ...sums, conv ? limit : 0);
    const clampV = (v: number) => Math.max(lo, Math.min(hi, v));
    const sx = (v: number) => 30 + ((clampV(v) - lo) / (hi - lo || 1)) * 420;
    H = 320;
    fig = (
      <>
        <text x={20} y={16} fontSize="12" fontWeight="700" fill="var(--muted)">Terms</text>
        <line x1={20} x2={460} y1={100} y2={100} stroke="var(--muted)" />
        {shownT.map((t, i) => <rect key={i} x={20 + i * bw + 1} y={Math.min(100, 100 - (t / tmax) * 76)} width={bw - 2} height={Math.abs((t / tmax) * 76)} fill={t < 0 ? "var(--danger)" : "var(--math)"} fillOpacity={0.6} />)}
        <text x={20} y={150} fontSize="12" fontWeight="700" fill="var(--muted)">Partial sums: each arrow adds the next term</text>
        <line x1={30} x2={450} y1={260} y2={260} stroke="var(--muted)" strokeWidth={2} />
        {sums.map((s, i) => { const from = i ? sums[i - 1] : 0; const y = 250 - (i % 8) * 11; return <path key={i} d={`M${sx(from)},${y} H${sx(s)}`} stroke={terms[i] < 0 ? "var(--danger)" : "var(--physics)"} strokeWidth={3} />; })}
        <circle cx={sx(S)} cy={260} r={7} fill="var(--physics)" />
        <text x={sx(S)} y={284} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--physics)">S{n} = {fmt(S, 3)}</text>
        {conv && <><line x1={sx(limit)} x2={sx(limit)} y1={160} y2={270} stroke="var(--success)" strokeWidth={2} strokeDasharray="6 4" /><text x={sx(limit)} y={306} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--success)">limit {fmt(limit, 3)}</text></>}
        <text x={30} y={278} fontSize="11" fill="var(--muted)">{fmt(lo, 1)}</text>
        <text x={450} y={278} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(hi, 1)}</text>
      </>
    );
  }
  const an = terms[n - 1];
  return (
    <SimShell
      subject="mathematics"
      title={mode === "arith" ? "Arithmetic sequences and series" : "Geometric sequences and series"}
      onReset={() => { setMode(initMode); setA1(init.a1); setD(init.d); setR(init.r); setN(init.n); setPair(init.pair); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mode === "arith" ? "Arithmetic" : "Geometric"} sequence, first ${n} terms: ${terms.map((t) => fmt(t, 2)).join(", ")}. Sum ${fmt(S, 3)}.${conv ? ` Infinite sum ${fmt(limit, 3)}.` : ""}`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Type" value={mode} onChange={setMode} options={[{ value: "arith", label: "Arithmetic (+d)" }, { value: "geo", label: "Geometric (×r)" }]} />
          <Slider label="First term a₁" value={a1} min={-5} max={10} step={0.1} onChange={setA1} />
          {mode === "arith" ? <Slider label="Common difference d" value={d} min={-3} max={5} step={0.5} onChange={setD} /> : <Slider label="Common ratio r" value={r} min={-1.5} max={2} step={0.05} onChange={setR} />}
          <Slider label="Number of terms n" value={n} min={1} max={mode === "arith" ? 15 : 20} step={1} onChange={setN} />
          {mode === "arith" && <Segmented label="Pair first and last" value={pair ? "on" : "off"} onChange={(v) => setPair(v === "on")} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />}
          <EqBox><Tex fit latex={mode === "arith" ? `a_n = ${fmt(a1)} + (n - 1)(${fmt(d)}),\\; S_{${n}} = \\tfrac{${n}(${fmt(a1)} + ${fmt(an)})}{2} = ${fmt(S, 3)}` : `a_n = ${fmt(a1)}(${fmt(r)})^{n-1},\\; S_{${n}} = \\tfrac{${fmt(a1)}(1 - ${fmt(r)}^{${n}})}{1 - ${fmt(r)}} = ${fmt(S, 4)}`} /></EqBox>
        </>
      }
      readouts={[
        { label: `S${n}`, value: fmt(S, 4), emphasis: true },
        { label: `a${n}`, value: fmt(an, 4) },
        { label: "Recursive rule", value: mode === "arith" ? `aₙ = aₙ₋₁ + ${fmt(d)}` : `aₙ = ${fmt(r)}·aₙ₋₁` },
        { label: "Infinite sum", value: mode === "arith" ? (a1 === 0 && d === 0 ? "0" : "diverges") : conv ? fmt(limit, 4) : "diverges (|r| ≥ 1)" },
      ]}
      assumptions={[
        "Arithmetic: add d each time, aₙ = a₁ + (n − 1)d. Writing the sum forwards and backwards gives n equal columns of a₁ + aₙ, so Sₙ = n(a₁ + aₙ)/2.",
        "Geometric: multiply by r, aₙ = a₁rⁿ⁻¹. Sₙ − rSₙ = a₁ − a₁rⁿ, so Sₙ = a₁(1 − rⁿ)/(1 − r) for r ≠ 1.",
        "When |r| < 1, rⁿ → 0 and the partial sums approach a₁/(1 − r). Otherwise the infinite series diverges (unless a₁ = 0).",
        "Very large terms are clipped in the picture; numbers are exact.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Sigma notation
// ---------------------------------------------------------------------------

const SIG: Record<string, { tex: string; f: (k: number) => number; closed?: (L: number, U: number) => number }> = {
  k: { tex: "k", f: (k) => k, closed: (L, U) => (U * (U + 1)) / 2 - ((L - 1) * L) / 2 },
  odd: { tex: "(2k - 1)", f: (k) => 2 * k - 1, closed: (L, U) => U * U - (L - 1) * (L - 1) },
  sq: { tex: "k^2", f: (k) => k * k, closed: (L, U) => { const s = (m: number) => (m * (m + 1) * (2 * m + 1)) / 6; return s(U) - s(L - 1); } },
  const: { tex: "3", f: () => 3, closed: (L, U) => 3 * (U - L + 1) },
  lin: { tex: "(4k + 1)", f: (k) => 4 * k + 1 },
  pow2: { tex: "2^k", f: (k) => 2 ** k, closed: (L, U) => 2 ** (U + 1) - 2 ** L },
  alt: { tex: "(-1)^k k", f: (k) => (k % 2 ? -k : k) },
};
export const sigma = (f: (k: number) => number, L: number, U: number) => { let s = 0; for (let k = L; k <= U; k++) s += f(k); return s; };

export function SigmaSum({ params }: SimProps) {
  const initF = str(params, "f", "k", Object.keys(SIG));
  const [fk, setFk] = useState(initF);
  const [L, setL] = useState(num(params, "L", 1, 0, 5));
  const [U0, setU] = useState(num(params, "U", 6, 0, 12));
  const U = Math.max(L, U0);
  const F = SIG[fk];
  const ks = Array.from({ length: U - L + 1 }, (_, i) => L + i);
  const vals = ks.map(F.f);
  const run: number[] = [];
  vals.reduce((a, v) => { run.push(a + v); return a + v; }, 0);
  const S = sigma(F.f, L, U);
  const W = 480, H = 300;
  const hi = Math.max(1, ...run, ...vals), lo = Math.min(0, ...run, ...vals);
  const sy = (v: number) => 260 - ((v - lo) / (hi - lo)) * 230;
  const bw = 440 / ks.length;
  const listed = ks.length <= 7 ? ks.map((k) => (F.f(k) < 0 ? `(${F.f(k)})` : String(F.f(k)))).join(" + ") : `${ks.slice(0, 3).map((k) => F.f(k)).join(" + ")} + \\cdots + ${F.f(U)}`;
  return (
    <SimShell
      subject="mathematics"
      title="Sigma notation"
      onReset={() => { setFk(initF); setL(num(params, "L", 1, 0, 5)); setU(num(params, "U", 6, 0, 12)); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Terms for k = ${L} to ${U}: ${vals.join(", ")}. Sum ${S}.`} className="block h-auto w-full">
          <line x1={20} x2={460} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
          {ks.map((k, i) => (
            <g key={k}>
              <rect x={20 + i * bw + 3} y={Math.min(sy(vals[i]), sy(0))} width={bw - 6} height={Math.abs(sy(vals[i]) - sy(0))} fill={vals[i] < 0 ? "var(--danger)" : "var(--math)"} fillOpacity={0.55} />
              <text x={20 + i * bw + bw / 2} y={288} textAnchor="middle" fontSize="12" fill="var(--muted)">k={k}</text>
              <text x={20 + i * bw + bw / 2} y={Math.min(sy(vals[i]), sy(0)) - 4} textAnchor="middle" fontSize="11" fill="var(--ink)">{vals[i]}</text>
            </g>
          ))}
          <path d={run.map((v, i) => `${i ? "L" : "M"}${20 + i * bw + bw / 2},${sy(v)}`).join("")} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          {run.map((v, i) => <circle key={i} cx={20 + i * bw + bw / 2} cy={sy(v)} r={4} fill="var(--physics)" />)}
          <text x={20} y={18} fontSize="12" fill="var(--physics)">running total</text>
        </svg>
      }
      controls={
        <>
          <Choice label="Expression" value={fk} onChange={setFk} options={Object.entries(SIG).map(([k, v]) => ({ value: k, label: v.tex.replace(/\\cdot|[{}]/g, "") }))} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Lower limit" value={L} min={0} max={5} step={1} onChange={setL} />
            <Slider label="Upper limit" value={U} min={L} max={12} step={1} onChange={setU} />
          </div>
          <EqBox><Tex fit latex={`\\sum_{k=${L}}^{${U}} ${F.tex} = ${listed} = ${S}`} /></EqBox>
        </>
      }
      readouts={[
        { label: "Sum", value: S, emphasis: true },
        { label: "Number of terms", value: `${U} − ${L} + 1 = ${U - L + 1}` },
        { label: "First, last term", value: `${F.f(L)}, ${F.f(U)}` },
        { label: "Formula check", value: F.closed ? String(F.closed(L, U)) : "add the terms" },
      ]}
      assumptions={[
        "Σ from k = L to U of f(k) means: substitute each integer k from L to U into f and add the results.",
        "There are U − L + 1 terms. The index letter does not matter.",
        "Formula checks: Σk = n(n + 1)/2, Σ(2k − 1) = n², Σk² = n(n + 1)(2n + 1)/6, Σ2ᵏ (k = 0..n) = 2ⁿ⁺¹ − 1, adjusted for the lower limit.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Mathematical induction
// ---------------------------------------------------------------------------

export function Induction({ params }: SimProps) {
  const initMode = str<"dominoes" | "sum" | "odd">(params, "mode", "dominoes", ["dominoes", "sum", "odd"]);
  const reduce = usePrefersReducedMotion();
  const [mode, setMode] = useState(initMode);
  const [base, setBase] = useState(true);
  const [gap, setGap] = useState(num(params, "gap", 0, 0, 11));
  const [t, setT] = useState(0);
  const [run, setRun] = useState(false);
  const [n, setN] = useState(num(params, "n", 4, 1, 12));
  const N = 12;
  const reach = base ? (gap ? gap : N) : 0;
  useAnimation(run && mode === "dominoes", (dt) => setT((v) => { const nv = v + dt * 5; if (nv >= reach + 1) { setRun(false); return reach + 1; } return nv; }));
  const push = () => { if (reduce) { setT(reach + 1); return; } setT(0); setRun(true); };
  const W = 480;
  let fig: ReactNode;
  let H = 220;
  if (mode === "dominoes") {
    fig = (
      <>
        <line x1={10} x2={470} y1={170} y2={170} stroke="var(--ink)" strokeWidth={2} />
        {Array.from({ length: N }, (_, i) => {
          const fallen = i < reach ? Math.max(0, Math.min(1, t - i)) : 0;
          const x = 30 + i * 36;
          return (
            <g key={i}>
              <rect x={x} y={110} width={12} height={60} rx={2} fill={fallen > 0 ? "var(--math)" : "var(--muted)"} fillOpacity={0.75} transform={`rotate(${fallen * 62} ${x + 12} 170)`} />
              <text x={x + 6} y={192} textAnchor="middle" fontSize="12" fill="var(--muted)">{i + 1}</text>
              {gap === i + 1 && <text x={x + 24} y={100} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--danger)">gap</text>}
            </g>
          );
        })}
        <text x={10} y={30} fontSize="13" fontWeight="700" fill="var(--ink)">{!base ? "No first push: nothing falls, even if every step works." : gap ? `Step fails after ${gap}: only dominoes 1 to ${gap} fall.` : "First domino falls and each knocks the next: all fall."}</text>
      </>
    );
  } else if (mode === "sum") {
    const u = Math.min(18, 300 / (n + 1));
    H = (n + 1) * u + 70;
    fig = (
      <>
        {Array.from({ length: n }, (_, c) => Array.from({ length: c + 1 }, (_, r) => <rect key={`a${c}-${r}`} x={20 + c * u} y={20 + (n - 1 - r) * u + u} width={u - 1} height={u - 1} fill={c === n - 1 ? "var(--chem)" : "var(--math)"} fillOpacity={0.6} />))}
        {Array.from({ length: n }, (_, c) => Array.from({ length: n - c }, (_, r) => <rect key={`b${c}-${r}`} x={20 + c * u} y={20 + r * u} width={u - 1} height={u - 1} fill="var(--muted)" fillOpacity={0.2} stroke="var(--muted)" strokeOpacity={0.4} />))}
        <text x={20} y={H - 22} fontSize="13" fill="var(--ink)">Two staircases make an {n} × {n + 1} rectangle, so 1 + … + {n} = {n}·{n + 1}/2 = {(n * (n + 1)) / 2}.</text>
        <text x={20} y={H - 4} fontSize="12" fill="var(--chem)">Orange: the column of {n} added in the step from n = {n - 1} to n = {n}.</text>
      </>
    );
  } else {
    const u = Math.min(24, 260 / n);
    H = n * u + 60;
    fig = (
      <>
        {Array.from({ length: n * n }, (_, i) => { const r = Math.floor(i / n), c = i % n; const g = Math.max(r, c); return <rect key={i} x={20 + c * u} y={20 + (n - 1 - r) * u} width={u - 1} height={u - 1} fill={g === n - 1 ? "var(--chem)" : g % 2 ? "var(--physics)" : "var(--math)"} fillOpacity={0.55} />; })}
        <text x={20} y={H - 14} fontSize="13" fill="var(--ink)">1 + 3 + … + {2 * n - 1} = {n}². The orange L adds 2·{n} − 1 = {2 * n - 1}, turning {n - 1}² into {n}².</text>
      </>
    );
  }
  return (
    <SimShell
      subject="mathematics"
      title="Proof by induction"
      onReset={() => { setMode(initMode); setBase(true); setGap(num(params, "gap", 0, 0, 11)); setT(0); setRun(false); setN(num(params, "n", 4, 1, 12)); }}
      visual={<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mode === "dominoes" ? `Twelve dominoes. Base case ${base ? "holds" : "fails"}; inductive step ${gap ? `fails after ${gap}` : "holds"}.` : mode === "sum" ? `Staircase for 1 to ${n}, sum ${(n * (n + 1)) / 2}.` : `Square of side ${n} built from odd L shapes.`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "dominoes", label: "Dominoes" }, { value: "sum", label: "1 + … + n" }, { value: "odd", label: "Odd numbers" }]} />
          {mode === "dominoes" ? (
            <>
              <Segmented label="Base case: P(1) true" value={base ? "yes" : "no"} onChange={(v) => { setBase(v === "yes"); setT(0); setRun(false); }} options={[{ value: "yes", label: "Holds" }, { value: "no", label: "Fails" }]} />
              <Slider label="Inductive step fails after k (0 = never)" value={gap} min={0} max={11} step={1} onChange={(v) => { setGap(v); setT(0); setRun(false); }} />
              <Button size="sm" onClick={push}>Push the first domino</Button>
            </>
          ) : (
            <Slider label="n" value={n} min={1} max={12} step={1} onChange={setN} />
          )}
          <EqBox><Tex fit latex={mode === "sum" ? `\\tfrac{k(k+1)}{2} + (k + 1) = \\tfrac{(k+1)(k+2)}{2}` : mode === "odd" ? `k^2 + (2(k+1) - 1) = (k+1)^2` : `P(1) \\;\\wedge\\; [P(k) \\Rightarrow P(k+1)] \\;\\Longrightarrow\\; P(n) \\text{ for all } n \\ge 1`} /></EqBox>
        </>
      }
      readouts={mode === "dominoes" ? [
        { label: "Dominoes that fall", value: Math.min(N, Math.floor(Math.min(t, reach))), emphasis: true },
        { label: "Base case", value: base ? "holds" : "fails" },
        { label: "Inductive step", value: gap ? `fails at k = ${gap}` : "holds for all k" },
        { label: "Proof valid?", value: base && !gap ? "Yes" : "No" },
      ] : [
        { label: mode === "sum" ? "1 + 2 + … + n" : "1 + 3 + … + (2n − 1)", value: mode === "sum" ? (n * (n + 1)) / 2 : n * n, emphasis: true },
        { label: "Formula", value: mode === "sum" ? `${n}(${n + 1})/2 = ${(n * (n + 1)) / 2}` : `${n}² = ${n * n}` },
        { label: "Step adds", value: mode === "sum" ? n : 2 * n - 1 },
        { label: "Next value", value: mode === "sum" ? ((n + 1) * (n + 2)) / 2 : (n + 1) ** 2 },
      ]}
      assumptions={[
        "An induction proof needs two parts: a base case P(1), and the inductive step 'if P(k) is true then P(k + 1) is true' for every k ≥ 1.",
        "Either part alone proves nothing: a gap anywhere or no first push leaves dominoes standing.",
        "In the inductive step, assume P(k) and use it to show P(k + 1); the pictures show what the step adds.",
        "Checking many cases is evidence, not a proof.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Log ruler: properties of logarithms as lengths
// ---------------------------------------------------------------------------

type LMode = "product" | "quotient" | "power" | "base";
export function LogRuler({ params }: SimProps) {
  const initMode = str<LMode>(params, "mode", "product", ["product", "quotient", "power", "base"]);
  const init = { M: num(params, "M", 3, 1, 10), N: num(params, "N", 4, 1, 10), p: num(params, "p", 3, 1, 4), b: num(params, "b", 2, 2, 10), x: num(params, "x", 32, 1, 100) };
  const [mode, setMode] = useState(initMode);
  const [M, setM] = useState(init.M);
  const [Nn, setNn] = useState(init.N);
  const [p, setP] = useState(init.p);
  const [b, setB] = useState(init.b);
  const [x, setX] = useState(init.x);
  const dec = mode === "power" ? 4 : 2;
  const W = 480, x0 = 20, L = 440;
  const pos = (v: number) => x0 + (Math.log10(v) / dec) * L;
  const scaleTicks = (y: number, shift = 0, col = "var(--muted)", key = "s") => {
    const out: ReactNode[] = [];
    for (let e = 0; e < dec; e++) for (let m = 1; m <= 9; m++) {
      const v = m * 10 ** e;
      const px = pos(v) + shift;
      if (px > W) continue;
      out.push(<g key={`${key}${v}`}><line x1={px} x2={px} y1={y} y2={y + (m === 1 ? 14 : 8)} stroke={col} />{(m === 1 || (dec === 2 && (m === 2 || m === 5))) && <text x={px} y={y + 26} textAnchor="middle" fontSize="11" fill={col}>{v}</text>}</g>);
    }
    const end = 10 ** dec;
    out.push(<g key={`${key}end`}><line x1={pos(end) + shift} x2={pos(end) + shift} y1={y} y2={y + 14} stroke={col} /><text x={pos(end) + shift} y={y + 26} textAnchor="middle" fontSize="11" fill={col}>{end}</text></g>);
    return out;
  };
  const seg = (a: number, bb: number, y: number, col: string, label: string) => <g><line x1={a} x2={bb} y1={y} y2={y} stroke={col} strokeWidth={6} strokeLinecap="round" /><text x={(a + bb) / 2} y={y - 8} textAnchor="middle" fontSize="12" fontWeight="700" fill={col}>{label}</text></g>;
  let fig: ReactNode, tex = "", rd: { label: string; value: ReactNode; emphasis?: boolean }[] = [];
  if (mode === "product") {
    const shift = pos(M) - pos(1);
    fig = (<>
      <text x={x0} y={18} fontSize="12" fontWeight="700" fill="var(--ink)">Fixed scale (positions are log₁₀ of the number)</text>
      {scaleTicks(40)}
      <rect x={x0 + shift - 4} y={88} width={L} height={46} fill="var(--chem)" fillOpacity={0.08} rx={4} />
      {scaleTicks(92, shift, "var(--chem)", "m")}
      {seg(pos(1), pos(M), 160, "var(--math)", `log ${fmt(M)}`)}
      {seg(pos(M), pos(M * Nn), 160, "var(--chem)", `log ${fmt(Nn)}`)}
      <line x1={pos(M * Nn)} x2={pos(M * Nn)} y1={30} y2={170} stroke="var(--success)" strokeWidth={2} strokeDasharray="5 4" />
      <text x={pos(M * Nn)} y={190} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--success)">{fmt(M * Nn, 2)}</text>
    </>);
    tex = `\\log(${fmt(M)} \\cdot ${fmt(Nn)}) = \\log ${fmt(M)} + \\log ${fmt(Nn)}`;
    rd = [{ label: "M × N", value: fmt(M * Nn, 3), emphasis: true }, { label: "log M", value: fmt(Math.log10(M), 4) }, { label: "log N", value: fmt(Math.log10(Nn), 4) }, { label: "log M + log N", value: fmt(Math.log10(M) + Math.log10(Nn), 4) }];
  } else if (mode === "quotient") {
    const big = M * Nn;
    fig = (<>
      <text x={x0} y={18} fontSize="12" fontWeight="700" fill="var(--ink)">log of a quotient: subtract lengths</text>
      {scaleTicks(40)}
      {seg(pos(1), pos(big), 110, "var(--math)", `log ${fmt(big, 2)}`)}
      {seg(pos(M), pos(big), 150, "var(--danger)", `− log ${fmt(Nn)}`)}
      {seg(pos(1), pos(M), 150, "var(--success)", `log ${fmt(M)}`)}
    </>);
    tex = `\\log\\frac{${fmt(big, 2)}}{${fmt(Nn)}} = \\log ${fmt(big, 2)} - \\log ${fmt(Nn)} = \\log ${fmt(M)}`;
    rd = [{ label: "Quotient", value: fmt(M, 3), emphasis: true }, { label: "log top", value: fmt(Math.log10(big), 4) }, { label: "log bottom", value: fmt(Math.log10(Nn), 4) }, { label: "Difference", value: fmt(Math.log10(big) - Math.log10(Nn), 4) }];
  } else if (mode === "power") {
    fig = (<>
      <text x={x0} y={18} fontSize="12" fontWeight="700" fill="var(--ink)">{p} copies of log {fmt(M)} end to end</text>
      {scaleTicks(40)}
      {Array.from({ length: p }, (_, i) => <g key={i}>{seg(pos(M ** i), pos(M ** (i + 1)), 110 + (i % 2) * 24, i % 2 ? "var(--chem)" : "var(--math)", i === 0 ? `log ${fmt(M)}` : "")}</g>)}
      <line x1={pos(M ** p)} x2={pos(M ** p)} y1={30} y2={150} stroke="var(--success)" strokeWidth={2} strokeDasharray="5 4" />
      <text x={pos(M ** p)} y={170} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--success)">{fmt(M ** p, 1)}</text>
    </>);
    tex = `\\log(${fmt(M)}^{${p}}) = ${p}\\log ${fmt(M)}`;
    rd = [{ label: `M^${p}`, value: fmt(M ** p, 2), emphasis: true }, { label: "log M", value: fmt(Math.log10(M), 4) }, { label: `${p} log M`, value: fmt(p * Math.log10(M), 4) }, { label: "log(M^p)", value: fmt(Math.log10(M ** p), 4) }];
  } else {
    const ratio = Math.log10(x) / Math.log10(b);
    fig = (<>
      <text x={x0} y={18} fontSize="12" fontWeight="700" fill="var(--ink)">How many lengths of log {b} fit in log {fmt(x)}?</text>
      {scaleTicks(40)}
      {seg(pos(1), pos(x), 110, "var(--math)", `log ${fmt(x)}`)}
      {Array.from({ length: Math.ceil(ratio) }, (_, i) => <line key={i} x1={pos(b ** i)} x2={Math.min(pos(b ** (i + 1)), pos(x))} y1={150} y2={150} stroke={i % 2 ? "var(--chem)" : "var(--physics)"} strokeWidth={6} />)}
      <text x={x0} y={180} fontSize="13" fill="var(--ink)">log_{b} {fmt(x)} = log {fmt(x)} ÷ log {b} ≈ {fmt(ratio, 3)} lengths</text>
    </>);
    tex = `\\log_{${b}} ${fmt(x)} = \\frac{\\log ${fmt(x)}}{\\log ${b}} = \\frac{\\ln ${fmt(x)}}{\\ln ${b}} \\approx ${fmt(ratio, 4)}`;
    rd = [{ label: `log base ${b}`, value: fmt(ratio, 4), emphasis: true }, { label: "log₁₀ x", value: fmt(Math.log10(x), 4) }, { label: `log₁₀ ${b}`, value: fmt(Math.log10(b), 4) }, { label: "Check", value: `${b}^${fmt(ratio, 3)} ≈ ${fmt(b ** ratio, 2)}` }];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Logarithm rules on a slide rule"
      onReset={() => { setMode(initMode); setM(init.M); setNn(init.N); setP(init.p); setB(init.b); setX(init.x); }}
      visual={<svg viewBox={`0 0 ${W} 200`} role="img" aria-label={`Log scale picture: ${tex.replace(/\\[a-z]+|[{}]/g, " ")}`} className="block h-auto w-full">{fig}</svg>}
      controls={
        <>
          <Segmented label="Rule" value={mode} onChange={setMode} options={[{ value: "product", label: "Product" }, { value: "quotient", label: "Quotient" }, { value: "power", label: "Power" }, { value: "base", label: "Change base" }]} />
          {mode !== "base" && <Slider label="M" value={M} min={1} max={10} step={0.1} onChange={setM} />}
          {(mode === "product" || mode === "quotient") && <Slider label="N" value={Nn} min={1} max={10} step={0.1} onChange={setNn} />}
          {mode === "power" && <Slider label="Power p" value={p} min={1} max={4} step={1} onChange={setP} />}
          {mode === "base" && <><Slider label="Base b" value={b} min={2} max={10} step={1} onChange={setB} /><Slider label="x" value={x} min={1} max={100} step={1} onChange={setX} /></>}
          <EqBox><Tex fit latex={tex} /></EqBox>
        </>
      }
      readouts={rd}
      assumptions={[
        "On a log scale, the distance from 1 to v is log v. Multiplying numbers adds distances: log(MN) = log M + log N, because b^m · b^n = b^(m+n).",
        "Dividing subtracts distances (log(M/N) = log M − log N), and a power repeats a distance (log Mᵖ = p log M).",
        "Change of base: log_b x = log x / log b counts how many log-b lengths fit in log x. Any base works for the ratio.",
        "Logs are base 10 here; these rules hold for every base b > 0, b ≠ 1.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Log scales and linearizing exponential data
// ---------------------------------------------------------------------------

const LDATA: Record<string, { label: string; xl: string; yl: string; pts: [number, number][] }> = {
  bacteria: { label: "Bacteria count by hour", xl: "hour", yl: "count", pts: [[0, 50], [1, 92], [2, 160], [3, 290], [4, 530], [5, 940], [6, 1700], [7, 3100], [8, 5500]] },
  caffeine: { label: "Caffeine in the body (mg) by hour", xl: "hour", yl: "mg", pts: [[0, 200], [1, 171], [2, 144], [3, 124], [4, 104], [5, 89], [6, 76], [7, 64], [8, 55], [9, 46], [10, 39]] },
  linear: { label: "Savings with a fixed deposit (not exponential)", xl: "month", yl: "$", pts: [[0, 100], [1, 150], [2, 200], [3, 250], [4, 300], [5, 350], [6, 400], [7, 450], [8, 500]] },
};
export function expFit(pts: [number, number][]) {
  const n = pts.length;
  const X = pts.map((p) => p[0]), Y = pts.map((p) => Math.log10(p[1]));
  const mx = X.reduce((s, v) => s + v, 0) / n, my = Y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  X.forEach((x, i) => { sxy += (x - mx) * (Y[i] - my); sxx += (x - mx) ** 2; syy += (Y[i] - my) ** 2; });
  const m = sxy / sxx, c = my - m * mx;
  return { a: 10 ** c, b: 10 ** m, r: sxy / Math.sqrt(sxx * syy) };
}
const SOUNDS: [number, string][] = [[0, "threshold"], [30, "whisper"], [60, "conversation"], [85, "heavy traffic"], [110, "rock concert"], [130, "jet engine (pain)"]];

export function LogScaleData({ params }: SimProps) {
  const initMode = str<"fit" | "decibel">(params, "mode", "fit", ["fit", "decibel"]);
  const initD = str(params, "dataset", "bacteria", Object.keys(LDATA));
  const [mode, setMode] = useState(initMode);
  const [dk, setDk] = useState(initD);
  const [logY, setLogY] = useState(false);
  const [db1, setDb1] = useState(num(params, "db1", 60, 0, 140));
  const [db2, setDb2] = useState(num(params, "db2", 90, 0, 140));
  const D = LDATA[dk];
  const fit = expFit(D.pts);
  const ys = D.pts.map((p) => p[1]);
  const xMax = Math.max(...D.pts.map((p) => p[0])) + 0.5;
  const yTop = logY ? Math.ceil(Math.log10(Math.max(...ys)) + 0.2) : Math.max(...ys) * 1.15;
  const yBot = logY ? Math.floor(Math.log10(Math.min(...ys)) - 0.2) : 0;
  const T = (v: number) => (logY ? Math.log10(v) : v);
  const model = (x: number) => fit.a * fit.b ** x;
  const W = 480;
  return (
    <SimShell
      subject="mathematics"
      title={mode === "fit" ? "Linearizing exponential data" : "Decibels: a logarithmic scale"}
      onReset={() => { setMode(initMode); setDk(initD); setLogY(false); setDb1(num(params, "db1", 60, 0, 140)); setDb2(num(params, "db2", 90, 0, 140)); }}
      visual={mode === "fit" ? (
        <GraphFrame xMin={-0.5} xMax={xMax} yMin={yBot} yMax={yTop} H={360} xLabel={D.xl} yLabel={logY ? `log₁₀ ${D.yl}` : D.yl} label={`${D.label} on a ${logY ? "logarithmic" : "linear"} vertical axis, with the exponential model y = ${fmt(fit.a, 2)}·${fmt(fit.b, 3)}^x.`}>
          {(sx, sy) => (
            <>
              <path d={fnPath((x) => T(model(x)), -0.5, xMax, sx, sy, yBot, yTop)} fill="none" stroke="var(--chem)" strokeWidth={2.5} strokeDasharray="7 5" />
              {D.pts.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(T(y))} r={6} fill="var(--math)" />)}
            </>
          )}
        </GraphFrame>
      ) : (
        <svg viewBox={`0 0 ${W} 300`} role="img" aria-label={`Sound A ${db1} dB and sound B ${db2} dB; B is ${fmt(10 ** ((db2 - db1) / 10), 3)} times as intense.`} className="block h-auto w-full">
          <text x={20} y={22} fontSize="12" fontWeight="700" fill="var(--ink)">Decibel (log) scale: equal steps = multiply intensity by 10 every 10 dB</text>
          <line x1={20} x2={460} y1={70} y2={70} stroke="var(--muted)" strokeWidth={2} />
          {SOUNDS.map(([v, l], i) => <g key={v}><line x1={20 + v * (440 / 140)} x2={20 + v * (440 / 140)} y1={62} y2={78} stroke="var(--muted)" /><text x={20 + v * (440 / 140)} y={i % 2 ? 108 : 94} textAnchor="middle" fontSize="11" fill="var(--muted)">{v} {l}</text></g>)}
          <circle cx={20 + db1 * (440 / 140)} cy={70} r={8} fill="var(--math)" /><text x={20 + db1 * (440 / 140)} y={52} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--math)">A</text>
          <circle cx={20 + db2 * (440 / 140)} cy={70} r={8} fill="var(--chem)" /><text x={20 + db2 * (440 / 140)} y={52} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--chem)">B</text>
          <text x={20} y={150} fontSize="12" fontWeight="700" fill="var(--ink)">Same sounds on a linear intensity scale (0 to the louder one)</text>
          <line x1={20} x2={460} y1={200} y2={200} stroke="var(--muted)" strokeWidth={2} />
          {(() => { const iMax = 10 ** (Math.max(db1, db2) / 10); const px = (d: number) => 20 + (10 ** (d / 10) / iMax) * 440; return <><circle cx={px(db1)} cy={200} r={8} fill="var(--math)" /><circle cx={px(db2)} cy={200} r={8} fill="var(--chem)" /><text x={20} y={230} fontSize="12" fill="var(--muted)">The quieter sound is squeezed near 0: that's why huge ranges use log scales.</text></>; })()}
          <text x={20} y={270} fontSize="13" fill="var(--ink)">B − A = {db2 - db1} dB → intensity ratio 10^({db2 - db1}/10) = {fmt(10 ** ((db2 - db1) / 10), 3)}</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Show" value={mode} onChange={setMode} options={[{ value: "fit", label: "Fit data" }, { value: "decibel", label: "Decibels" }]} />
          {mode === "fit" ? (
            <>
              <Choice label="Data" value={dk} onChange={setDk} options={Object.entries(LDATA).map(([k, v]) => ({ value: k, label: v.label }))} />
              <Segmented label="Vertical axis" value={logY ? "log" : "linear"} onChange={(v) => setLogY(v === "log")} options={[{ value: "linear", label: "Linear" }, { value: "log", label: "Log₁₀" }]} />
              <EqBox><Tex latex={`\\log y = ${fmt(Math.log10(fit.a), 3)} + ${fmt(Math.log10(fit.b), 4)}x \\;\\Rightarrow\\; y = ${fmt(fit.a, 2)}\\cdot ${fmt(fit.b, 3)}^x`} /></EqBox>
              <Note>Exponential data become a straight line when you take the log of y. The slope of that line is log b.</Note>
            </>
          ) : (
            <>
              <Slider label="Sound A" value={db1} min={0} max={140} step={5} unit="dB" onChange={setDb1} />
              <Slider label="Sound B" value={db2} min={0} max={140} step={5} unit="dB" onChange={setDb2} />
              <EqBox><Tex latex={`L = 10\\log_{10}\\frac{I}{I_0}`} /></EqBox>
            </>
          )}
        </>
      }
      readouts={mode === "fit" ? [
        { label: "Growth factor b", value: fmt(fit.b, 4), emphasis: true },
        { label: "Start value a", value: fmt(fit.a, 2) },
        { label: "r for (x, log y)", value: fmt(fit.r, 4) },
        { label: fit.b > 1 ? "Doubling time" : "Half-life", value: `${fmt(Math.abs(Math.log(2) / Math.log(fit.b)), 2)} ${D.xl}s` },
      ] : [
        { label: "Intensity ratio B/A", value: fmt(10 ** ((db2 - db1) / 10), 4), emphasis: true },
        { label: "A as I/I₀", value: `10^${fmt(db1 / 10, 1)}` },
        { label: "B as I/I₀", value: `10^${fmt(db2 / 10, 1)}` },
        { label: "Every +10 dB", value: "× 10 intensity" },
      ]}
      assumptions={[
        "If y = a·bˣ then log y = log a + x·log b, a straight line in x. The model is the least-squares line through (x, log₁₀ y), converted back.",
        "For data that are not exponential (like steady deposits), the log plot curves and the model fits poorly.",
        "Decibels: L = 10 log₁₀(I/I₀), so +10 dB is 10 times the intensity and +3 dB about double. pH and earthquake magnitude work the same way with different constants.",
        "Data are made up but realistic.",
      ]}
    />
  );
}
