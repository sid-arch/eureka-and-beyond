// p1 mechanics, part 5: describing motion and measuring. Displacement versus distance
// on a line (signed areas under v–t), and measuring with rulers of different precision
// to see where significant figures come from.

import { useMemo, useState } from "react";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, PlayControls, Plot, W, niceDomain, pickParam } from "./p1-common";

// ---------------------------------------------------------------------------
// Displacement and distance in one dimension
// ---------------------------------------------------------------------------

/** Constant-acceleration motion on a line: position, velocity, displacement and distance after time t. */
export function motion1d(v0: number, a: number, x0: number, t: number) {
  const disp = (s: number) => v0 * s + 0.5 * a * s * s;
  const d = disp(t);
  let dist = Math.abs(d);
  if (a !== 0) {
    const tr = -v0 / a;
    if (tr > 0 && tr < t) dist = Math.abs(disp(tr)) + Math.abs(d - disp(tr));
  }
  return { x: x0 + d, v: v0 + a * t, disp: d, dist, avgVel: t > 0 ? d / t : NaN, avgSpeed: t > 0 ? dist / t : NaN };
}

export function DisplacementDistance({ params }: SimProps) {
  const init = { v0: num(params, "v0", 3, -5, 5), a: num(params, "a", -1, -3, 3), x0: num(params, "x0", 0, -10, 10), T: num(params, "duration", 6, 1, 10) };
  const [v0, setV0] = useState(init.v0);
  const [a, setA] = useState(init.a);
  const [x0, setX0] = useState(init.x0);
  const [T, setTT] = useState(init.T);
  const [t, setT] = useState(num(params, "t", init.T, 0, init.T));
  const [running, setRunning] = useState(false);
  useAnimation(running, (dt) => setT((x) => { const n = x + dt * Math.max(1, T / 6); if (n >= T) { setRunning(false); return T; } return n; }));
  const m = motion1d(v0, a, x0, t);
  const grid = Array.from({ length: 121 }, (_, i) => (T * i) / 120);
  const xs = grid.map((s) => motion1d(v0, a, x0, s).x).concat([x0]);
  const xDom = niceDomain(xs, 4, false);
  const vPts: [number, number][] = grid.map((s) => [s, v0 + a * s]);
  const upto = grid.filter((s) => s <= t).concat([t]);
  const pos: [number, number][] = upto.map((s) => [s, Math.max(0, v0 + a * s)]);
  const neg: [number, number][] = upto.map((s) => [s, Math.min(0, v0 + a * s)]);
  const vDom = niceDomain(vPts.map(([, v]) => v), 2);
  const H = 320, lx0 = 30, lx1 = W - 30, ly = 70;
  const sx = (x: number) => lx0 + ((x - xDom[0]) / (xDom[1] - xDom[0])) * (lx1 - lx0);
  const tickStep = xDom[1] - xDom[0] > 40 ? 10 : xDom[1] - xDom[0] > 16 ? 5 : xDom[1] - xDom[0] > 6 ? 2 : 1;
  const ticks: number[] = [];
  for (let v = Math.ceil(xDom[0] / tickStep) * tickStep; v <= xDom[1]; v += tickStep) ticks.push(v);
  const trail = upto.map((s, i) => `${i ? "L" : "M"}${sx(motion1d(v0, a, x0, s).x).toFixed(1)},${(ly - 34 + (s / T) * 26).toFixed(1)}`).join("");
  const vec = (v: number) => `${v < 0 ? "−" : ""}${fmt(Math.abs(v), 2)} î`;
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); setRunning(false); };
  return (
    <SimShell
      subject="physics"
      title="Displacement versus distance"
      onReset={() => { setV0(init.v0); setA(init.a); setX0(init.x0); setTT(init.T); setT(init.T); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`v(t) = ${fmt(v0, 1)} + ${fmt(a, 2)}t m/s, starting at x = ${fmt(x0, 1)} m. After ${fmt(t, 2)} s: position ${fmt(m.x, 2)} m, displacement ${fmt(m.disp, 2)} m, distance traveled ${fmt(m.dist, 2)} m.`} className="block h-auto w-full select-none">
          <path d={trail} fill="none" stroke="var(--physics)" strokeOpacity={0.45} strokeWidth={1.5} />
          <line x1={lx0} y1={ly} x2={lx1} y2={ly} stroke="var(--muted)" strokeWidth={2} />
          {ticks.map((v) => <g key={v}><line x1={sx(v)} y1={ly - 4} x2={sx(v)} y2={ly + 4} stroke="var(--muted)" /><text x={sx(v)} y={ly + 16} textAnchor="middle" fontSize="10" fill="var(--muted)">{fmt(v)}</text></g>)}
          <text x={lx1} y={ly + 30} textAnchor="end" fontSize="11" fill="var(--muted)">x (m)</text>
          <line x1={sx(x0)} y1={ly - 10} x2={sx(x0)} y2={ly + 10} stroke="var(--ink)" strokeWidth={2} />
          <text x={sx(x0)} y={ly - 40} textAnchor="middle" fontSize="10" fill="var(--muted)">start</text>
          <circle cx={sx(m.x)} cy={ly} r={8} fill="var(--physics)" />
          <Arrow x1={sx(x0)} y1={ly + 38} x2={sx(m.x)} y2={ly + 38} color="var(--danger)" label={`Δx = ${fmt(m.disp, 2)} m`} labelPos="mid" labelDy={6} />
          {Math.abs(m.disp) < 0.05 && <text x={sx(x0)} y={ly + 42} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--danger)">Δx = 0</text>}
          <Plot x={60} y={150} w={W - 80} h={120} xDom={[0, T]} yDom={vDom} xLabel="time (s)" yLabel="velocity (m/s)" xTicks={[0, T]} yTicks={[Number(vDom[0].toFixed(1)), Number(vDom[1].toFixed(1))]}
            series={[{ pts: vPts, color: "var(--physics)", width: 2.5 }]} fill={[{ pts: pos, color: "var(--success)", opacity: 0.35 }, { pts: neg, color: "var(--danger)", opacity: 0.35 }]}>
            {(px, py) => <circle cx={px(t)} cy={py(m.v)} r={5} fill="var(--ink)" />}
          </Plot>
          <text x={W - 20} y={312} textAnchor="end" fontSize="11" fill="var(--muted)">green area counts +, red area counts −: Δx = ∫v dt, distance = ∫|v| dt</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Start velocity v₀" value={v0} min={-5} max={5} step={0.5} unit="m/s" onChange={change(setV0)} />
            <Slider label="Acceleration a" value={a} min={-3} max={3} step={0.25} unit="m/s²" onChange={change(setA)} />
            <Slider label="Start position" value={x0} min={-10} max={10} step={1} unit="m" onChange={change(setX0)} />
            <Slider label="Duration" value={T} min={1} max={10} step={0.5} unit="s" onChange={(v) => { setTT(v); setT((x) => Math.min(x, v)); setRunning(false); }} />
          </div>
          <Slider label="Time t" value={t} min={0} max={T} step={0.05} unit="s" onChange={change(setT)} />
          <PlayControls running={running} done={t >= T} onToggle={() => setRunning((q) => !q)} onRestart={() => { setT(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Velocity (vector)", value: `${vec(m.v)} m/s` },
        { label: "Speed (scalar)", value: `${fmt(Math.abs(m.v), 2)} m/s` },
        { label: "Displacement ∫v dt", value: `${fmt(m.disp, 2)} m`, emphasis: true },
        { label: "Distance ∫|v| dt", value: `${fmt(m.dist, 2)} m`, emphasis: true },
        { label: "Average velocity Δx/Δt", value: t > 0 ? `${fmt(m.avgVel, 2)} m/s` : "—" },
        { label: "Average speed", value: t > 0 ? `${fmt(m.avgSpeed, 2)} m/s` : "—" },
      ]}
      assumptions={[
        "Motion along a line with constant acceleration: v(t) = v₀ + at, so x(t) = x₀ + v₀t + ½at². The unit vector î points toward +x.",
        "Displacement depends only on the start and end points; distance adds up every meter, so it splits the motion where the velocity changes sign.",
        "The faint line above the axis traces the path over time (drifting down as time passes) so you can see turnarounds.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Measuring with a ruler: precision and significant figures
// ---------------------------------------------------------------------------

/** Count significant figures in a decimal string ("0.00450" → 3, "1200" → 2, "1200." → 4). */
export function sigFigs(s: string) {
  let t = s.trim().replace(/^[-+]/, "");
  const ePos = t.search(/e/i);
  if (ePos >= 0) t = t.slice(0, ePos);
  const hasPoint = t.includes(".");
  let digits = t.replace(".", "").replace(/^0+/, "");
  if (!hasPoint) digits = digits.replace(/0+$/, "");
  return digits.length;
}

/** Round x to n significant figures and write it with exactly those figures where possible. */
export function roundSig(x: number, n: number) {
  if (x === 0) return n > 1 ? (0).toFixed(n - 1) : "0";
  const clean = Number(x.toPrecision(12));
  let e = Math.floor(Math.log10(Math.abs(clean)));
  let dec = n - 1 - e;
  let r = Math.round(clean * 10 ** dec) / 10 ** dec;
  if (Math.abs(r) >= 10 ** (e + 1)) { e += 1; dec = n - 1 - e; r = Math.round(clean * 10 ** dec) / 10 ** dec; }
  return dec > 0 ? r.toFixed(dec) : String(Math.round(r));
}

export type Ruler = "cm" | "mm";
/** A reading to one estimated digit past the smallest marking. */
export function readRuler(trueCm: number, ruler: Ruler) {
  const dec = ruler === "cm" ? 1 : 2;
  return (Math.round(trueCm * 10 ** dec) / 10 ** dec).toFixed(dec);
}

const AREA_UNITS = { "cm²": 1, "mm²": 100, "m²": 1e-4 } as const;
type AreaUnit = keyof typeof AREA_UNITS;

function objectSize(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return { L: 6 + rnd() * 6, Wd: 2.5 + rnd() * 2.5 };
}

export function MeasurementPrecision({ params }: SimProps) {
  const init = { ruler: pickParam(params, "ruler", ["cm", "mm"] as const, "mm"), unit: pickParam(params, "unit", ["cm²", "mm²", "m²"] as const, "cm²"), seed: Math.round(num(params, "seed", 3, 1, 999)) };
  const [ruler, setRuler] = useState<Ruler>(init.ruler);
  const [unit, setUnit] = useState<AreaUnit>(init.unit);
  const [seed, setSeed] = useState(init.seed);
  const { L, Wd } = useMemo(() => objectSize(seed), [seed]);
  const lr = readRuler(L, ruler), wr = readRuler(Wd, ruler);
  const nL = sigFigs(lr), nW = sigFigs(wr), n = Math.min(nL, nW);
  const rawArea = Number(lr) * Number(wr);
  const area = roundSig(rawArea, n);
  const dec = ruler === "cm" ? 1 : 2;
  const perim = (2 * (Number(lr) + Number(wr))).toFixed(dec);
  const conv = roundSig(rawArea * AREA_UNITS[unit], n);
  const H = 330, ppc = 30, ox = 60, oy = 18; // px per cm
  const rTop = oy + Wd * ppc + 6;
  const scene = (zoom: boolean) => (
    <g>
      <rect x={ox} y={oy} width={L * ppc} height={Wd * ppc} rx={2} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={zoom ? 0.4 : 1.5} />
      <rect x={ox - 6} y={rTop} width={13 * ppc + 12} height={30} fill="var(--warning-soft)" stroke="var(--muted)" strokeWidth={zoom ? 0.3 : 1} />
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i}>
          <line x1={ox + i * ppc} y1={rTop} x2={ox + i * ppc} y2={rTop + 14} stroke="var(--ink)" strokeWidth={zoom ? 0.3 : 1.2} />
          {!zoom && <text x={ox + i * ppc} y={rTop + 25} textAnchor="middle" fontSize="9" fill="var(--ink)">{i}</text>}
          {zoom && i < 14 && <text x={ox + i * ppc + 0.8} y={rTop + 11.5} fontSize="3" fill="var(--ink)">{i}</text>}
        </g>
      ))}
      {ruler === "mm" && Array.from({ length: 130 }, (_, i) => (i % 10 === 0 ? null : (
        <line key={`m${i}`} x1={ox + (i * ppc) / 10} y1={rTop} x2={ox + (i * ppc) / 10} y2={rTop + (i % 5 === 0 ? 10 : 6)} stroke="var(--ink)" strokeWidth={zoom ? 0.15 : 0.6} />
      )))}
      <line x1={ox + L * ppc} y1={oy} x2={ox + L * ppc} y2={rTop + 16} stroke="var(--danger)" strokeWidth={zoom ? 0.3 : 1} strokeDasharray={zoom ? "1 1" : "3 3"} />
    </g>
  );
  const zx = ox + L * ppc - 24, zy = rTop - 4, zw = 48, zh = 16;
  return (
    <SimShell
      subject="physics"
      title="Measure it: precision and significant figures"
      onReset={() => { setRuler(init.ruler); setUnit(init.unit); setSeed(init.seed); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A card measured with a ruler marked in ${ruler === "cm" ? "centimeters" : "millimeters"}: length ${lr} cm (${nL} significant figures), width ${wr} cm (${nW}). Area ${area} cm² to ${n} significant figures; the calculator shows ${rawArea}.`} className="block h-auto w-full select-none">
          {scene(false)}
          <text x={ox + (L * ppc) / 2} y={oy + (Wd * ppc) / 2 + 4} textAnchor="middle" fontSize="12" fill="var(--ink)">card</text>
          <rect x={zx} y={zy} width={zw} height={zh} fill="none" stroke="var(--danger)" strokeWidth={1} />
          <line x1={zx + zw / 2} y1={zy + zh} x2={W / 2} y2={rTop + 50} stroke="var(--danger)" strokeOpacity={0.4} />
          <svg x={90} y={rTop + 50} width={300} height={100} viewBox={`${zx} ${zy} ${zw} ${zh}`} preserveAspectRatio="xMidYMid meet">
            <rect x={zx} y={zy} width={zw} height={zh} fill="var(--surface)" />
            {scene(true)}
          </svg>
          <rect x={90} y={rTop + 50} width={300} height={100} fill="none" stroke="var(--danger)" />
          <text x={395} y={rTop + 62} fontSize="10" fill="var(--muted)">magnified</text>
          <text x={395} y={rTop + 76} fontSize="10" fill="var(--muted)">right end</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Ruler markings" value={ruler} options={[{ value: "cm", label: "Every centimeter" }, { value: "mm", label: "Every millimeter" }]} onChange={setRuler} />
          <Segmented label="Report area in" value={unit} options={[{ value: "cm²", label: "cm²" }, { value: "mm²", label: "mm²" }, { value: "m²", label: "m²" }]} onChange={setUnit} />
          <Button variant="secondary" size="sm" onClick={() => setSeed((s) => (s % 997) + 1)}>Measure a new card</Button>
          <p className="text-sm text-muted">Read one estimated digit past the smallest marking: to 0.1 cm with a centimeter ruler, to 0.01 cm with a millimeter ruler.</p>
        </>
      }
      readouts={[
        { label: "Length reading", value: `${lr} cm (${nL} s.f.)` },
        { label: "Width reading", value: `${wr} cm (${nW} s.f.)` },
        { label: "Calculator: L × W", value: `${Number(rawArea.toPrecision(12))} cm²` },
        { label: `Area to ${n} s.f.`, value: `${area} cm²`, emphasis: true },
        { label: `Area in ${unit}`, value: `${conv} ${unit}`, emphasis: true },
        { label: "Perimeter 2(L + W)", value: `${perim} cm` },
      ]}
      footer={<p className="text-xs text-muted">1 cm = 10 mm = 0.01 m, so 1 cm² = 100 mm² = 0.0001 m². Converting units never changes the number of significant figures.</p>}
      assumptions={[
        "The card's true size is fixed; a reading keeps every certain digit plus one estimated digit, so a finer ruler gives more significant figures.",
        "Multiplying: the answer keeps the fewest significant figures of the inputs. Adding: it keeps the fewest decimal places (the 2 in 2(L + W) is exact).",
        "Leading zeros never count; trailing zeros after a decimal point do. The width is read with the same kind of ruler.",
      ]}
    />
  );
}
