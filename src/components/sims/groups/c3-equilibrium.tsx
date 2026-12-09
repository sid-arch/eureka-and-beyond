// Group c3: forward and reverse rates, ICE tables with Kc and Kp, and manipulating K.
import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { flag, opt, PlayPause, sci, seeded, Select, sup, Toggle, W } from "./c3-common";

// ---------------------------------------------------------------------------
// Reversible reaction: forward and reverse rates
// ---------------------------------------------------------------------------

type Rxn = "AB" | "N2O4";
type Start = "reactants" | "products" | "mix";

/** Equilibrium amounts: A ⇌ B with total 1 M; N₂O₄ ⇌ 2NO₂ with c0 M of N₂O₄ equivalents. */
export function eqState(rxn: Rxn, K: number, c0 = 0.1) {
  if (rxn === "AB") return { r: 1 / (1 + K), p: K / (1 + K) };
  // 4x²/(c0 − x) = K, x = N₂O₄ dissociated
  const x = (-K + Math.sqrt(K * K + 16 * K * c0)) / 8;
  return { r: c0 - x, p: 2 * x };
}

/** Trajectory of [reactant], [product] and the two rates over 0–tEnd seconds (adaptive explicit steps). */
export function reversibleRun(rxn: Rxn, K: number, s: number, start: Start, tEnd = 10, samples = 200, c0 = 0.1) {
  const total = rxn === "AB" ? 1 : c0;
  let r = start === "reactants" ? total : start === "products" ? 0 : total / 2;
  let p = rxn === "AB" ? total - r : 2 * (total - r);
  const kf = rxn === "AB" ? (s * K) / (1 + K) : s;
  const kr = rxn === "AB" ? s / (1 + K) : s / K;
  const rates = (rr: number, pp: number) => (rxn === "AB" ? [kf * rr, kr * pp] : [kf * rr, kr * pp * pp]);
  const out: { t: number; r: number; p: number; fwd: number; rev: number }[] = [];
  let t = 0;
  for (let i = 0; i <= samples; i++) {
    const target = (tEnd * i) / samples;
    while (t < target - 1e-12) {
      const stiff = rxn === "AB" ? kf + kr : kf + 4 * kr * Math.max(p, 1e-6);
      const dt = Math.min(target - t, 0.2 / Math.max(stiff, 1e-9));
      if (rxn === "AB") {
        // exact relaxation over dt
        const req = total / (1 + K);
        r = req + (r - req) * Math.exp(-(kf + kr) * dt);
        p = total - r;
      } else {
        const [f, b] = rates(r, p);
        const d = (f - b) * dt;
        r = Math.min(total, Math.max(0, r - d));
        p = 2 * (total - r);
      }
      t += dt;
    }
    const [f, b] = rates(r, p);
    out.push({ t: target, r, p, fwd: f, rev: b });
  }
  return out;
}

export function ReversibleRates({ params }: SimProps) {
  const reduce = usePrefersReducedMotion();
  const rxn0 = opt<Rxn>(params, "reaction", ["AB", "N2O4"], "N2O4");
  const init = { rxn: rxn0, logK: num(params, "logK", rxn0 === "AB" ? 0 : Math.log10(4.6e-3), -10, 10), speed: num(params, "speed", 1, 0.1, 5), start: opt<Start>(params, "start", ["reactants", "products", "mix"], "reactants") };
  const [rxn, setRxn] = useState<Rxn>(init.rxn);
  const [logK0, setLogK] = useState(init.logK);
  const [speed, setSpeed] = useState(init.speed);
  const [start, setStart] = useState<Start>(init.start);
  const [time, setTime] = useState(reduce ? 10 : 0);
  const [running, setRunning] = useState(!reduce);
  const kMin = rxn === "AB" ? -10 : -4, kMax = rxn === "AB" ? 10 : 1;
  const logK = Math.min(kMax, Math.max(kMin, logK0));
  const K = 10 ** logK;
  const run = useMemo(() => reversibleRun(rxn, K, speed, start), [rxn, K, speed, start]);
  useAnimation(running && time < 10, (dt) => setTime((t) => Math.min(10, t + dt * 1.5)));
  const now = run[Math.min(run.length - 1, Math.round((time / 10) * (run.length - 1)))];
  const eq = eqState(rxn, K);
  const Q = rxn === "AB" ? (now.r > 0 ? now.p / now.r : Infinity) : now.r > 0 ? (now.p * now.p) / now.r : Infinity;
  const diff = now.fwd - now.rev;
  const tol = 0.02 * Math.max(now.fwd, now.rev, 1e-12);
  const dir = Math.abs(diff) <= tol ? "equilibrium: rates equal" : diff > 0 ? "net forward" : "net reverse";
  const names = rxn === "AB" ? { r: "A", p: "B", eqn: "A ⇌ B" } : { r: "N₂O₄", p: "NO₂", eqn: "N₂O₄ ⇌ 2NO₂" };
  const total = rxn === "AB" ? 1 : 0.1;
  const H = 280;
  // particles
  const order = useMemo(() => { const g = seeded(99); return Array.from({ length: 40 }, (_, i) => [i, g()] as const).sort((a, b) => a[1] - b[1]).map(([i]) => i); }, []);
  const units = 40;
  const nP = Math.round(units * (rxn === "AB" ? now.p / total : now.p / (2 * total)));
  const fx = 20, fy = 40, fw = 150, fh = 170;
  const slot = (i: number) => ({ x: fx + 16 + (i % 6) * 24, y: fy + 18 + Math.floor(i / 6) * 22 });
  const isP = new Set(order.slice(0, nP));
  const brown = rxn === "N2O4" ? Math.min(0.6, (now.p / 0.2) * 0.9) : 0;
  const tx = scale(0, 10, 220, W - 12);
  const cy = scale(0, rxn === "AB" ? 1 : 0.2, 120, 30);
  const rMax = Math.max(1e-12, ...run.map((p) => Math.max(p.fwd, p.rev)));
  const ry = scale(0, rMax * 1.1, 250, 150);
  const pathOf = (f: (p: (typeof run)[number]) => number, sy: (v: number) => number) => run.filter((p) => p.t <= time + 1e-9).map((p, i) => `${i ? "L" : "M"}${tx(p.t).toFixed(1)},${sy(f(p)).toFixed(1)}`).join("");
  const pct = (eq.p / (rxn === "AB" ? 1 : 0.2)) * 100;
  return (
    <SimShell
      subject="chemistry"
      title="Forward and reverse rates"
      onReset={() => { setRxn(init.rxn); setLogK(init.logK); setSpeed(init.speed); setStart(init.start); setTime(reduce ? 10 : 0); setRunning(!reduce); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${names.eqn}, K = ${sci(K, 2)}. At ${fmt(time, 1)} s: [${names.r}] = ${sci(now.r, 3)} M, [${names.p}] = ${sci(now.p, 3)} M; forward rate ${sci(now.fwd, 2)}, reverse rate ${sci(now.rev, 2)} M/s: ${dir}.`} className="block h-auto w-full select-none">
          <rect x={fx} y={fy} width={fw} height={fh} rx={10} fill={rxn === "N2O4" ? `rgba(150,75,20,${brown})` : "var(--surface)"} stroke="var(--muted)" strokeWidth={2} />
          {Array.from({ length: units }, (_, i) => {
            const { x, y } = slot(i);
            if (rxn === "AB") return <circle key={i} cx={x} cy={y} r={8} fill={isP.has(i) ? "var(--chem)" : "var(--physics)"} />;
            return isP.has(i) ? <circle key={i} cx={x} cy={y} r={6} fill="#8a4a1c" stroke="#fff" /> : <circle key={i} cx={x} cy={y} r={6} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.5} />;
          })}
          <text x={fx + fw / 2} y={fy - 12} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--ink)">{names.eqn}</text>
          <text x={fx} y={fy + fh + 18} fontSize="11" fill="var(--muted)">{rxn === "AB" ? "teal: A · orange: B" : "brown: NO₂ units · white: in N₂O₄"}</text>
          <text x={fx} y={fy + fh + 34} fontSize="11" fill="var(--muted)">t = {fmt(time, 1)} s</text>
          {/* concentrations */}
          <line x1={tx(0)} x2={tx(10)} y1={cy(0)} y2={cy(0)} stroke="var(--muted)" />
          <text x={tx(0)} y={22} fontSize="11" fill="var(--muted)">concentration (M)</text>
          <line x1={tx(0)} x2={tx(10)} y1={cy(rxn === "AB" ? eq.p : eq.p)} y2={cy(eq.p)} stroke="var(--chem)" strokeDasharray="2 4" opacity={0.6} />
          <path d={pathOf((p) => p.r, cy)} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <path d={pathOf((p) => p.p, cy)} fill="none" stroke="var(--chem)" strokeWidth={2.5} />
          <text x={W - 12} y={cy(0) + 14} textAnchor="end" fontSize="10" fill="var(--muted)">teal [{names.r}] · orange [{names.p}]</text>
          {/* rates */}
          <line x1={tx(0)} x2={tx(10)} y1={ry(0)} y2={ry(0)} stroke="var(--muted)" />
          <text x={tx(0)} y={146} fontSize="11" fill="var(--muted)">rates (M/s)</text>
          <path d={pathOf((p) => p.fwd, ry)} fill="none" stroke="var(--success)" strokeWidth={2.5} />
          <path d={pathOf((p) => p.rev, ry)} fill="none" stroke="var(--danger)" strokeWidth={2.5} strokeDasharray="6 3" />
          {[0, 5, 10].map((v) => <text key={v} x={tx(v)} y={ry(0) + 14} textAnchor="middle" fontSize="10" fill="var(--muted)">{v} s</text>)}
          <text x={W - 12} y={H - 4} textAnchor="end" fontSize="10" fill="var(--muted)">green: forward · red dashed: reverse</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Reaction" value={rxn} options={[{ value: "N2O4", label: "N₂O₄ ⇌ 2NO₂" }, { value: "AB", label: "A ⇌ B" }]} onChange={(v) => { setRxn(v); setLogK(v === "AB" ? 0 : Math.log10(4.6e-3)); setTime(reduce ? 10 : 0); }} />
          <Segmented label="Start with" value={start} options={[{ value: "reactants", label: "Reactant only" }, { value: "products", label: "Product only" }, { value: "mix", label: "A mix" }]} onChange={(v) => { setStart(v); setTime(reduce ? 10 : 0); }} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Equilibrium constant K" value={logK} min={kMin} max={kMax} step={0.05} format={(v) => sci(10 ** v, 2)} onChange={setLogK} />
            <Slider label="Speed (catalyst)" value={speed} min={0.1} max={5} step={0.1} unit="s⁻¹" onChange={setSpeed} />
          </div>
          <Slider label="Time" value={time} min={0} max={10} step={0.1} unit="s" onChange={(v) => { setTime(v); setRunning(false); }} />
          <PlayPause running={running} onToggle={() => { if (time >= 10) setTime(0); setRunning((r) => !r); }} />
        </>
      }
      readouts={[
        { label: "Net direction now", value: dir, emphasis: true },
        { label: "Q now vs K", value: `${Q === Infinity ? "∞" : sci(Q, 2)} ${Math.abs(diff) <= tol ? "≈" : Q < K ? "<" : ">"} ${sci(K, 2)}` },
        { label: "Forward / reverse rate", value: `${sci(now.fwd, 2)} / ${sci(now.rev, 2)} M/s` },
        { label: rxn === "AB" ? "B at equilibrium" : "NO₂ share at equilibrium", value: `${pct < 0.01 || pct > 99.99 ? sci(pct, 2) : fmt(pct, 2)}%` },
      ]}
      assumptions={[
        rxn === "AB" ? "A ⇌ B: rate forward = k_f[A], reverse = k_r[B], K = k_f/k_r, total 1 M." : "N₂O₄ ⇌ 2NO₂: forward = k_f[N₂O₄], reverse = k_r[NO₂]², Kc = k_f/k_r (4.6 × 10⁻³ at 25 °C), total 0.10 M of N₂O₄ units.",
        "The speed slider multiplies both rate constants by the same factor, like a catalyst: equilibrium is reached faster but K (and the final mixture) doesn't change.",
        "Whichever rate is larger sets the net direction; when Q < K the forward rate is larger, when Q > K the reverse rate is. The brown tint is proportional to [NO₂].",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// ICE table: K from one equilibrium measurement, and Kp from Kc
// ---------------------------------------------------------------------------

interface IceRxn { name: string; react: [string, number][]; prod: [string, number][]; init: number[]; measured: number }
export const ICE_RXNS: Record<string, IceRxn> = {
  HI: { name: "H₂ + I₂ ⇌ 2HI", react: [["H₂", 1], ["I₂", 1]], prod: [["HI", 2]], init: [1, 1], measured: 1.56 },
  SO3: { name: "2SO₂ + O₂ ⇌ 2SO₃", react: [["SO₂", 2], ["O₂", 1]], prod: [["SO₃", 2]], init: [1, 0.6], measured: 0.8 },
  NH3: { name: "N₂ + 3H₂ ⇌ 2NH₃", react: [["N₂", 1], ["H₂", 3]], prod: [["NH₃", 2]], init: [1, 3], measured: 0.4 },
  PCl5: { name: "PCl₅ ⇌ PCl₃ + Cl₂", react: [["PCl₅", 1]], prod: [["PCl₃", 1], ["Cl₂", 1]], init: [1], measured: 0.3 },
};

/** ICE table from initial reactant concentrations and the measured equilibrium concentration of the first product. */
export function iceTable(rx: IceRxn, init: number[], measured: number, T: number) {
  const x = measured / rx.prod[0][1];
  const rows = [
    ...rx.react.map(([s, c], i) => ({ s, I: init[i], C: -c * x, E: init[i] - c * x })),
    ...rx.prod.map(([s, c]) => ({ s, I: 0, C: c * x, E: c * x })),
  ];
  const num = rx.prod.reduce((a, [, c], i) => a * rows[rx.react.length + i].E ** c, 1);
  const den = rx.react.reduce((a, [, c], i) => a * rows[i].E ** c, 1);
  const Kc = num / den;
  const dn = rx.prod.reduce((a, [, c]) => a + c, 0) - rx.react.reduce((a, [, c]) => a + c, 0);
  return { x, rows, Kc, dn, Kp: Kc * (0.08206 * T) ** dn };
}
export const iceMax = (rx: IceRxn, init: number[]) => Math.min(...rx.react.map(([, c], i) => init[i] / c)) * rx.prod[0][1];

export function IceTable({ params }: SimProps) {
  const r0 = opt(params, "reaction", Object.keys(ICE_RXNS), "HI");
  const [key, setKey] = useState(r0);
  const rx = ICE_RXNS[key];
  const [init, setInit] = useState<number[]>(() => rx.init.map((v, i) => num(params, `c${i + 1}`, v, 0.1, 4)));
  const [meas, setMeas] = useState(num(params, "measured", rx.measured, 0, 10));
  const [T, setT] = useState(num(params, "T", 500, 200, 1500));
  const mMax = iceMax(rx, init) * 0.98;
  const m = Math.min(Math.max(meas, 0.01), mMax);
  const t = iceTable(rx, init, m, T);
  const H = 250;
  const cols = t.rows.length;
  const colW = Math.min(100, (W - 90) / cols);
  const yMax = Math.max(...t.rows.map((r) => Math.max(r.I, r.E)), 0.1);
  const by = scale(0, yMax, 236, 150);
  const choose = (k: string) => { setKey(k); setInit(ICE_RXNS[k].init); setMeas(ICE_RXNS[k].measured); };
  const cell = (v: number, sign = false) => `${sign && v > 0 ? "+" : ""}${fmt(v, 3)}`;
  return (
    <SimShell
      subject="chemistry"
      title="ICE table: finding K"
      onReset={() => choose(r0)}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${rx.name}: x = ${fmt(t.x, 3)} M. Equilibrium: ${t.rows.map((r) => `${r.s} ${fmt(r.E, 3)} M`).join(", ")}. Kc = ${sci(t.Kc, 3)}, Kp = ${sci(t.Kp, 3)} at ${T} K.`} className="block h-auto w-full select-none">
          <text x={W / 2} y={20} textAnchor="middle" fontSize="15" fontWeight={700} fill="var(--ink)">{rx.name}</text>
          {["I", "C", "E"].map((lab, ri) => <text key={lab} x={30} y={68 + ri * 26} textAnchor="middle" fontSize="14" fontWeight={700} fill="var(--muted)">{lab}</text>)}
          {t.rows.map((r, i) => {
            const x = 70 + i * colW + colW / 2;
            const coef = i < rx.react.length ? rx.react[i][1] : rx.prod[i - rx.react.length][1];
            return (
              <g key={r.s}>
                <text x={x} y={42} textAnchor="middle" fontSize="14" fontWeight={700} fill={i < rx.react.length ? "var(--physics)" : "var(--chem)"}>{r.s}</text>
                <text x={x} y={68} textAnchor="middle" fontSize="13" fill="var(--ink)">{cell(r.I)}</text>
                <text x={x} y={94} textAnchor="middle" fontSize="13" fill="var(--ink)">{`${i < rx.react.length ? "−" : "+"}${coef === 1 ? "" : coef}x`}</text>
                <text x={x} y={120} textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--ink)">{cell(r.E)}</text>
                <rect x={x - 22} y={by(r.I)} width={18} height={by(0) - by(r.I)} fill="var(--muted)" opacity={0.35} />
                <rect x={x + 2} y={by(r.E)} width={18} height={by(0) - by(r.E)} fill={i < rx.react.length ? "var(--physics)" : "var(--chem)"} />
              </g>
            );
          })}
          <line x1={50} x2={W - 10} y1={by(0)} y2={by(0)} stroke="var(--muted)" />
          <line x1={50} x2={W - 10} y1={52} y2={52} stroke="var(--line)" />
          <text x={W - 10} y={H - 2} textAnchor="end" fontSize="10" fill="var(--muted)">grey: initial · colour: equilibrium</text>
        </svg>
      }
      controls={
        <>
          <Select label="Reaction" value={key} options={Object.entries(ICE_RXNS).map(([k, v]) => ({ value: k, label: v.name }))} onChange={choose} />
          <div className="grid grid-cols-2 gap-3">
            {rx.react.map(([s], i) => <Slider key={s} label={`Initial [${s}]`} value={init[i]} min={0.1} max={4} step={0.05} unit="M" onChange={(v) => setInit((a) => a.map((y, j) => (j === i ? v : y)))} />)}
          </div>
          <Slider label={`Measured equilibrium [${rx.prod[0][0]}]`} value={m} min={0.01} max={Math.max(0.02, mMax)} step={0.01} unit="M" onChange={setMeas} />
          <Slider label="Temperature (for Kp)" value={T} min={200} max={1500} step={10} unit="K" onChange={setT} />
        </>
      }
      readouts={[
        { label: "x (from the measurement)", value: `${fmt(t.x, 3)} M` },
        { label: "Kc", value: sci(t.Kc, 3), emphasis: true },
        { label: "Δn (gas)", value: String(t.dn) },
        { label: `Kp = Kc(RT)${sup(t.dn)}`, value: sci(t.Kp, 3) },
      ]}
      assumptions={[
        "No products at the start. The change row uses the coefficients: each species changes by its coefficient × x.",
        "Kc uses equilibrium molarities raised to their coefficients; pure solids and liquids would be left out (all species here are gases).",
        "Kp = Kc(RT)^Δn with R = 0.08206 L·atm/(mol·K) and Δn = moles of gaseous products − gaseous reactants. The measured value is capped just below the amount that would use up a reactant.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Manipulating K
// ---------------------------------------------------------------------------

type Mult = "0.5" | "1" | "2" | "3";
export function transformK(K: number, reverse: boolean, n: number) { return (reverse ? 1 / K : K) ** n; }

function combine(eqs: { r: Record<string, number>; p: Record<string, number> }[]) {
  const net: Record<string, number> = {};
  const order: string[] = [];
  for (const e of eqs) {
    for (const [k, v] of Object.entries(e.r)) { if (!(k in net)) order.push(k); net[k] = (net[k] ?? 0) - v; }
    for (const [k, v] of Object.entries(e.p)) { if (!(k in net)) order.push(k); net[k] = (net[k] ?? 0) + v; }
  }
  const coef = (v: number) => (Math.abs(v) === 1 ? "" : Math.abs(v) === 0.5 ? "½" : Math.abs(v) === 1.5 ? "3/2" : fmt(Math.abs(v), 2));
  const side = (f: (v: number) => boolean) => order.filter((k) => Math.abs(net[k]) > 1e-9 && f(net[k])).map((k) => `${coef(net[k])}${k}`).join(" + ") || "—";
  return `${side((v) => v < 0)} ⇌ ${side((v) => v > 0)}`;
}

export function KAlgebra({ params }: SimProps) {
  const init = { K1: num(params, "logK1", Math.log10(4), -6, 6), K2: num(params, "logK2", Math.log10(0.5), -6, 6), rev1: flag(params, "reverse1", false), n1: opt<Mult>(params, "n1", ["0.5", "1", "2", "3"], "1"), add: flag(params, "add", true), rev2: flag(params, "reverse2", false), n2: opt<Mult>(params, "n2", ["0.5", "1", "2", "3"], "1") };
  const [l1, setL1] = useState(init.K1);
  const [l2, setL2] = useState(init.K2);
  const [rev1, setRev1] = useState(init.rev1);
  const [n1, setN1] = useState<Mult>(init.n1);
  const [add, setAdd] = useState(init.add);
  const [rev2, setRev2] = useState(init.rev2);
  const [n2, setN2] = useState<Mult>(init.n2);
  const K1 = 10 ** l1, K2 = 10 ** l2;
  const m1 = Number(n1), m2 = Number(n2);
  const K1p = transformK(K1, rev1, m1), K2p = transformK(K2, rev2, m2);
  const Kt = add ? K1p * K2p : K1p;
  const eq = (r: string, p: string, rev: boolean, n: number) => (rev ? { r: { [p]: n }, p: { [r]: n } } : { r: { [r]: n }, p: { [p]: n } });
  const e1 = eq("A", "B", rev1, m1), e2 = eq("B", "C", rev2, m2);
  const s1 = combine([e1]), s2 = combine([e2]), st = combine(add ? [e1, e2] : [e1]);
  const term = (name: string, rev: boolean, n: number) => { const base = rev ? `(1/${name})` : name; return n === 1 ? base : n === 0.5 ? `√${rev ? `(1/${name})` : name}` : `${base}${sup(n)}`; };
  const formula = add ? `${term("K₁", rev1, m1)} × ${term("K₂", rev2, m2)}` : term("K₁", rev1, m1);
  const H = 250;
  const lx = scale(-12, 12, 30, W - 20);
  const clampL = (v: number) => Math.max(-12, Math.min(12, Math.log10(v)));
  const marks = [
    { v: K1p, label: "K₁′", color: "var(--physics)", y: 196 },
    ...(add ? [{ v: K2p, label: "K₂′", color: "var(--math)", y: 196 }] : []),
    { v: Kt, label: "K overall", color: "var(--chem)", y: 172 },
  ];
  return (
    <SimShell
      subject="chemistry"
      title="Manipulating equilibrium constants"
      onReset={() => { setL1(init.K1); setL2(init.K2); setRev1(init.rev1); setN1(init.n1); setAdd(init.add); setRev2(init.rev2); setN2(init.n2); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Reaction 1: ${s1}, K = ${sci(K1p, 3)}. ${add ? `Reaction 2: ${s2}, K = ${sci(K2p, 3)}. ` : ""}Overall: ${st}, K = ${formula} = ${sci(Kt, 3)}.`} className="block h-auto w-full select-none">
          <text x={20} y={34} fontSize="13" fill="var(--muted)">1</text>
          <text x={40} y={34} fontSize="16" fill="var(--ink)">{s1}</text>
          <text x={W - 20} y={34} textAnchor="end" fontSize="14" fill="var(--physics)">K₁′ = {sci(K1p, 3)}</text>
          {add && <>
            <text x={20} y={66} fontSize="13" fill="var(--muted)">2</text>
            <text x={40} y={66} fontSize="16" fill="var(--ink)">{s2}</text>
            <text x={W - 20} y={66} textAnchor="end" fontSize="14" fill="var(--math)">K₂′ = {sci(K2p, 3)}</text>
            <line x1={20} x2={W - 20} y1={80} y2={80} stroke="var(--ink)" />
          </>}
          <text x={40} y={add ? 104 : 72} fontSize="16" fontWeight={700} fill="var(--ink)">{st}</text>
          <text x={40} y={add ? 132 : 100} fontSize="14" fill="var(--chem)">K = {formula} = {sci(Kt, 3)}</text>
          <line x1={lx(-12)} x2={lx(12)} y1={214} y2={214} stroke="var(--muted)" />
          {[-12, -6, 0, 6, 12].map((k) => <g key={k}><line x1={lx(k)} x2={lx(k)} y1={210} y2={218} stroke="var(--muted)" /><text x={lx(k)} y={232} textAnchor="middle" fontSize="10" fill="var(--muted)">10{sup(k)}</text></g>)}
          <text x={lx(-12)} y={246} fontSize="10" fill="var(--muted)">reactants favored</text>
          <text x={lx(12)} y={246} textAnchor="end" fontSize="10" fill="var(--muted)">products favored</text>
          {marks.map((m) => <g key={m.label}><circle cx={lx(clampL(m.v))} cy={214} r={6} fill={m.color} /><text x={lx(clampL(m.v))} y={m.y} textAnchor="middle" fontSize="11" fill={m.color}>{m.label}</text></g>)}
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="K₁ (A ⇌ B)" value={l1} min={-6} max={6} step={0.05} format={(v) => sci(10 ** v, 2)} onChange={setL1} />
            <Slider label="K₂ (B ⇌ C)" value={l2} min={-6} max={6} step={0.05} format={(v) => sci(10 ** v, 2)} onChange={setL2} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Toggle label="Reverse reaction 1" checked={rev1} onChange={setRev1} />
            <Toggle label="Add reaction 2" checked={add} onChange={setAdd} />
            {add && <Toggle label="Reverse reaction 2" checked={rev2} onChange={setRev2} />}
          </div>
          <Segmented label="Multiply reaction 1 by" value={n1} options={[{ value: "0.5", label: "½" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }]} onChange={setN1} />
          {add && <Segmented label="Multiply reaction 2 by" value={n2} options={[{ value: "0.5", label: "½" }, { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }]} onChange={setN2} />}
        </>
      }
      readouts={[
        { label: "Overall K", value: sci(Kt, 3), emphasis: true },
        { label: "Rule used", value: formula },
        { label: "K₁′", value: sci(K1p, 3) },
        { label: "K₂′", value: add ? sci(K2p, 3) : "—" },
      ]}
      assumptions={[
        "Reversing a reaction gives 1/K; multiplying every coefficient by n gives Kⁿ (n = ½ gives √K); adding reactions multiplies their K values.",
        "Species on both sides of the summed equation cancel, as in Hess's law, where ΔH values add instead of multiply.",
        "All K values are at the same temperature.",
      ]}
    />
  );
}

