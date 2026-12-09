// Group p4 capacitor simulations: a parallel-plate capacitor with a dielectric slab and a
// battery that can be disconnected, and capacitance derived by integrating E for parallel-plate,
// spherical and cylindrical geometries.

import { useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { Button } from "../../ui";
import { Arrow, ArrowDefs, EPS0, K_E, W, pickBool, pickOpt, sci } from "./p4-common";

// ===========================================================================
// 1. Parallel-plate capacitor lab
// ===========================================================================

/**
 * Parallel plates of area A (cm²) and gap d (mm), with a dielectric slab (constant κ) filling the
 * fraction `fill` of the gap, parallel to the plates. Returns C in farads.
 */
export function plateCapacitance(A: number, d: number, kappa: number, fill = 1) {
  const Am = A * 1e-4, dm = d * 1e-3;
  return (EPS0 * Am) / (dm * (1 - fill) + (dm * fill) / kappa);
}
/** Full state for a given capacitance and either a fixed voltage (battery) or a fixed charge (isolated). */
export function plateState(A: number, d: number, kappa: number, fill: number, fixed: { V: number } | { Q: number }) {
  const C = plateCapacitance(A, d, kappa, fill);
  const Q = "V" in fixed ? C * fixed.V : fixed.Q;
  const V = Q / C;
  const sigma = Q / (A * 1e-4);
  const Eair = sigma / EPS0;
  const Ediel = Eair / kappa;
  const U = 0.5 * Q * V;
  return { C, Q, V, sigma, Eair, Ediel, U, sigmaBound: sigma * (1 - 1 / kappa) };
}

export function CapacitorLab({ params }: SimProps) {
  const p0 = {
    A: num(params, "area", 100, 25, 400),
    d: num(params, "gap", 2, 0.5, 8),
    k: num(params, "kappa", 1, 1, 10),
    fill: num(params, "fill", 1, 0, 1),
    V: num(params, "voltage", 6, 0, 12),
    battery: pickBool(params, "battery", true),
  };
  const [A, setA] = useState(p0.A);
  const [d, setD] = useState(p0.d);
  const [k, setK] = useState(p0.k);
  const [fill, setFill] = useState(p0.fill);
  const [Vb, setVb] = useState(p0.V);
  const [battery, setBattery] = useState(p0.battery);
  // Starting isolated means: charged at the battery voltage with no dielectric, then disconnected.
  const [Qiso, setQiso] = useState(() => plateCapacitance(p0.A, p0.d, 1, p0.fill) * p0.V);
  const s = plateState(A, d, k, fill, battery ? { V: Vb } : { Q: Qiso });
  const toggleBattery = () => {
    if (battery) setQiso(s.Q);
    setBattery(!battery);
  };
  const H = 280;
  const cx = 200;
  const wPx = 14 * Math.sqrt(A);
  const gPx = d * 22;
  const yTop = 140 - gPx / 2, yBot = 140 + gPx / 2;
  const x0 = cx - wPx / 2, x1 = cx + wPx / 2;
  const slabTop = yBot - gPx * fill;
  const airBot = k > 1 && fill > 0 ? slabTop : yBot;
  const KSP = 42000; // px·V/m: spacing of symbols and lines is KSP / (field-equivalent)
  const spacing = (E: number) => (E > 1e-9 ? Math.max(5, KSP / E) : Infinity);
  const row = (sp: number) => {
    if (!Number.isFinite(sp) || sp > wPx) return [] as number[];
    const n = Math.floor(wPx / sp);
    const start = cx - ((n - 1) * sp) / 2;
    return Array.from({ length: n }, (_, i) => start + i * sp);
  };
  const freeXs = row(spacing(Math.abs(s.Eair)));
  const airXs = row(spacing(Math.abs(s.Eair)));
  const dielXs = row(spacing(Math.abs(s.Ediel)));
  const boundXs = k > 1 && fill > 0 ? row(spacing(Math.abs(s.Eair - s.Ediel))) : [];
  const pos = s.Q >= 0;
  const sign = (p: boolean) => (p ? "+" : "−");
  const symCol = (p: boolean) => (p ? "var(--danger)" : "var(--primary)");
  const reset = () => { setA(p0.A); setD(p0.d); setK(p0.k); setFill(p0.fill); setVb(p0.V); setBattery(p0.battery); setQiso(plateCapacitance(p0.A, p0.d, 1, p0.fill) * p0.V); };
  const pF = s.C * 1e12;
  return (
    <SimShell
      subject="physics"
      title="Parallel-plate capacitor"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Plates of ${fmt(A, 0)} cm² separated by ${fmt(d, 1)} mm, dielectric κ = ${fmt(k, 1)} filling ${fmt(fill * 100, 0)}% of the gap, ${battery ? `connected to a ${fmt(Vb, 1)} V battery` : "isolated"}. C = ${fmt(pF, 1)} pF, Q = ${fmt(s.Q * 1e12, 0)} pC, V = ${fmt(s.V, 2)} V, energy ${sci(s.U * 1e12)} pJ.`} className="block h-auto w-full select-none">
          <ArrowDefs id="cl" />
          {/* dielectric slab */}
          {fill > 0 && k > 1 && <rect x={x0} y={slabTop} width={wPx} height={yBot - slabTop} fill="var(--chem)" opacity={0.08 + 0.03 * k} />}
          {fill > 0 && k > 1 && <text x={x0 + 4} y={yBot - 6} fontSize="11" fill="var(--chem)">κ = {fmt(k, 1)}</text>}
          {/* field lines */}
          {airXs.map((x, i) => (s.Eair !== 0 && airBot - yTop > 8) && (
            <Arrow key={`a${i}`} id="cl" x1={x} x2={x} y1={pos ? yTop + 4 : airBot - 4} y2={pos ? airBot - 4 : yTop + 4} color="phys" width={1.6} />
          ))}
          {k > 1 && fill > 0 && dielXs.map((x, i) => yBot - slabTop > 8 && (
            <Arrow key={`d${i}`} id="cl" x1={x + 3} x2={x + 3} y1={pos ? slabTop + 3 : yBot - 3} y2={pos ? yBot - 3 : slabTop + 3} color="phys" width={1.6} />
          ))}
          {/* bound charges */}
          {boundXs.map((x, i) => (
            <g key={`b${i}`}>
              <text x={x} y={slabTop + 10} fontSize="10" fontWeight="700" textAnchor="middle" fill={symCol(!pos)} opacity={0.8}>{sign(!pos)}</text>
              <text x={x} y={yBot - 3} fontSize="10" fontWeight="700" textAnchor="middle" fill={symCol(pos)} opacity={0.8}>{sign(pos)}</text>
            </g>
          ))}
          {/* plates */}
          <rect x={x0} y={yTop - 8} width={wPx} height={8} fill="var(--muted)" />
          <rect x={x0} y={yBot} width={wPx} height={8} fill="var(--muted)" />
          {s.Q !== 0 && freeXs.map((x, i) => (
            <g key={`f${i}`}>
              <text x={x} y={yTop - 12} fontSize="12" fontWeight="700" textAnchor="middle" fill={symCol(pos)}>{sign(pos)}</text>
              <text x={x} y={yBot + 21} fontSize="12" fontWeight="700" textAnchor="middle" fill={symCol(!pos)}>{sign(!pos)}</text>
            </g>
          ))}
          {/* battery and wires */}
          <path d={`M${x1},${yTop - 4} L420,${yTop - 4} L420,118`} fill="none" stroke={battery ? "var(--ink)" : "var(--line)"} strokeWidth={2} />
          <path d={`M${x1},${yBot + 4} L420,${yBot + 4} L420,${battery ? 162 : 150}`} fill="none" stroke={battery ? "var(--ink)" : "var(--line)"} strokeWidth={2} />
          {battery ? (
            <g>
              <line x1={404} x2={436} y1={128} y2={128} stroke="var(--ink)" strokeWidth={3} />
              <line x1={412} x2={428} y1={138} y2={138} stroke="var(--ink)" strokeWidth={5} />
              <line x1={404} x2={436} y1={148} y2={148} stroke="var(--ink)" strokeWidth={3} />
              <line x1={412} x2={428} y1={158} y2={158} stroke="var(--ink)" strokeWidth={5} />
              <line x1={420} x2={420} y1={118} y2={128} stroke="var(--ink)" strokeWidth={2} />
              <text x={442} y={132} fontSize="11" fill="var(--ink)">+</text>
              <text x={442} y={146} fontSize="11" fill="var(--ink)">{fmt(Vb, 1)} V</text>
            </g>
          ) : (
            <g>
              <line x1={420} x2={440} y1={150} y2={132} stroke="var(--muted)" strokeWidth={2} />
              <text x={446} y={146} fontSize="11" fill="var(--muted)">open</text>
            </g>
          )}
          <text x={8} y={18} fontSize="11" fill="var(--muted)">E lines: closer = stronger field</text>
          <text x={8} y={272} fontSize="11" fill="var(--muted)">{battery ? "Battery holds V fixed" : "Isolated: Q is fixed"}</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Plate area A" value={A} min={25} max={400} step={5} unit="cm²" onChange={setA} />
            <Slider label="Gap d" value={d} min={0.5} max={8} step={0.1} unit="mm" onChange={setD} />
            <Slider label="Dielectric κ" value={k} min={1} max={10} step={0.1} onChange={setK} />
            <Slider label="Slab fills" value={fill} min={0} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={setFill} />
          </div>
          <Slider label="Battery voltage" value={Vb} min={0} max={12} step={0.5} unit="V" onChange={setVb} disabled={!battery} />
          <Button variant={battery ? "secondary" : "primary"} onClick={toggleBattery} aria-pressed={!battery}>{battery ? "Disconnect the battery" : "Reconnect the battery"}</Button>
          <p className="text-xs text-muted">κ: air 1.0 · paper 3.7 · glass ≈ 5 · mica ≈ 6</p>
        </>
      }
      readouts={[
        { label: "Capacitance C", value: `${fmt(pF, 2)} pF`, emphasis: true },
        { label: "Charge Q = CV", value: `${fmt(s.Q * 1e12, 1)} pC` },
        { label: "Voltage V", value: `${fmt(s.V, 2)} V` },
        { label: k > 1 && fill > 0 ? "E in air / in slab" : "Field E = V/d", value: k > 1 && fill > 0 ? `${fmt(s.Eair / 1000, 2)} / ${fmt(s.Ediel / 1000, 2)} kV/m` : `${fmt(s.Eair / 1000, 2)} kV/m` },
        { label: "Energy U = ½QV", value: `${fmt(s.U * 1e12, 1)} pJ` },
        { label: "Energy density in air ½ε₀E²", value: `${sci(0.5 * EPS0 * s.Eair * s.Eair)} J/m³` },
      ]}
      assumptions={[
        "Ideal parallel plates: the gap is small compared with the plates, so the field between them is uniform and fringing is ignored.",
        "The slab lies flat against the lower plate, so air and dielectric act as two capacitors in series: C = ε₀A / (d_air + d_slab/κ).",
        "Symbol spacing and field-line spacing are drawn to the same scale: crowded plate charges mean large σ; fewer lines in the slab mean E = E₀/κ there, because bound surface charge cancels part of the field.",
        "Disconnecting the battery freezes Q; reconnecting it restores the battery's voltage.",
      ]}
    />
  );
}

// ===========================================================================
// 2. Capacitance from Gauss's law and ΔV = −∫E·dr
// ===========================================================================

export type Geometry = "parallel" | "spherical" | "cylindrical";
const PLATE_AREA = 0.01; // m², for the parallel-plate case
const CYL_LENGTH = 1; // m, for the cylindrical case

/** Field magnitude (V/m) at r metres between conductors carrying ±Q coulombs. */
export function fieldBetween(g: Geometry, Q: number, r: number) {
  if (g === "parallel") return Q / (EPS0 * PLATE_AREA);
  if (g === "spherical") return (K_E * Q) / (r * r);
  return Q / (2 * Math.PI * EPS0 * CYL_LENGTH * r);
}
/** Closed-form potential difference from a to r (metres). */
export function deltaV(g: Geometry, Q: number, a: number, r: number) {
  if (g === "parallel") return (Q / (EPS0 * PLATE_AREA)) * (r - a);
  if (g === "spherical") return K_E * Q * (1 / a - 1 / r);
  return (Q / (2 * Math.PI * EPS0 * CYL_LENGTH)) * Math.log(r / a);
}
/** Midpoint-rule integral of E from a to b, the way the derivation sums E dr. */
export function integrateE(g: Geometry, Q: number, a: number, b: number, n = 200) {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += fieldBetween(g, Q, a + (i + 0.5) * h) * h;
  return s;
}
/** Closed-form capacitance (F) for each geometry with conductor positions a < b (metres). */
export function capacitanceOf(g: Geometry, a: number, b: number) {
  if (g === "parallel") return (EPS0 * PLATE_AREA) / (b - a);
  if (g === "spherical") return (4 * Math.PI * EPS0 * a * b) / (b - a);
  return (2 * Math.PI * EPS0 * CYL_LENGTH) / Math.log(b / a);
}

export function CapacitorGeometry({ params }: SimProps) {
  const p0 = {
    g: pickOpt<Geometry>(params, "geometry", "spherical", ["parallel", "spherical", "cylindrical"]),
    a: num(params, "a", 4, 1, 10),
    b: num(params, "b", 12, 2, 20),
    Q: num(params, "charge", 5, 1, 20),
    r: num(params, "probe", 8, 1, 20),
  };
  const [g, setG] = useState<Geometry>(p0.g);
  const [a, setA] = useState(p0.a);
  const [bRaw, setB] = useState(p0.b);
  const [Q, setQ] = useState(p0.Q); // nC
  const [rRaw, setR] = useState(p0.r);
  const b = Math.max(bRaw, a + 0.5);
  const r = Math.min(b, Math.max(a, rRaw));
  const am = a / 100, bm = b / 100, rm = r / 100, Qc = Q * 1e-9;
  const E = fieldBetween(g, Qc, rm);
  const Vpart = deltaV(g, Qc, am, rm);
  const Vfull = deltaV(g, Qc, am, bm);
  const Vnum = integrateE(g, Qc, am, bm);
  const C = capacitanceOf(g, am, bm);
  const U = (Qc * Qc) / (2 * C);
  const H = 270;
  // cross-section
  const ccx = 120, ccy = 135, Rmax = 105;
  const pr = (x: number) => (x / b) * Rmax;
  const nArrows = 12;
  const Ea = fieldBetween(g, Qc, am);
  // graph
  const gx = scale(0, b * 1.08, 262, 468);
  const Emax = Math.max(fieldBetween(g, Qc, am), 1e-9) * 1.1;
  const gy = scale(0, Emax, 230, 40);
  let curve = "";
  for (let i = 0; i <= 80; i++) { const x = a + ((b - a) * i) / 80; curve += `${i ? "L" : "M"}${gx(x).toFixed(1)},${gy(fieldBetween(g, Qc, x / 100)).toFixed(1)}`; }
  let area = `M${gx(a)},${gy(0)}`;
  for (let i = 0; i <= 50; i++) { const x = a + ((r - a) * i) / 50; area += ` L${gx(x).toFixed(1)},${gy(fieldBetween(g, Qc, x / 100)).toFixed(1)}`; }
  area += ` L${gx(r)},${gy(0)} Z`;
  const kV = (v: number) => `${fmt(v / 1000, 2)} kV`;
  const formula = g === "parallel" ? "C = ε₀A/d" : g === "spherical" ? "C = 4πε₀ab/(b − a)" : "C = 2πε₀L/ln(b/a)";
  return (
    <SimShell
      subject="physics"
      title="Capacitance from the field"
      onReset={() => { setG(p0.g); setA(p0.a); setB(p0.b); setQ(p0.Q); setR(p0.r); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${g} capacitor, inner ${fmt(a, 1)} cm, outer ${fmt(b, 1)} cm, charge ${fmt(Q, 1)} nC. Field at r = ${fmt(r, 1)} cm is ${sci(E)} V/m. Integral of E from a to r is ${kV(Vpart)}; full ΔV ${kV(Vfull)}; C = ${fmt(C * 1e12, 2)} pF.`} className="block h-auto w-full select-none">
          <ArrowDefs id="cg" />
          {g === "parallel" ? (
            <g>
              <rect x={ccx - Rmax + pr(a) - 6} y={40} width={6} height={190} fill="var(--danger)" opacity={0.8} />
              <rect x={ccx - Rmax + pr(b)} y={40} width={6} height={190} fill="var(--primary)" opacity={0.8} />
              {[60, 95, 135, 175, 210].map((y) => <Arrow key={y} id="cg" x1={ccx - Rmax + pr(a) + 3} x2={ccx - Rmax + pr(b) - 3} y1={y} y2={y} color="phys" width={1.8} />)}
              <line x1={ccx - Rmax + pr(r)} x2={ccx - Rmax + pr(r)} y1={36} y2={234} stroke="var(--chem)" strokeWidth={2} strokeDasharray="5 4" />
              <text x={ccx - Rmax + pr(a) - 8} y={32} fontSize="11" textAnchor="middle" fill="var(--danger)">+Q</text>
              <text x={ccx - Rmax + pr(b) + 4} y={32} fontSize="11" textAnchor="middle" fill="var(--primary)">−Q</text>
              <text x={ccx} y={256} fontSize="11" textAnchor="middle" fill="var(--muted)">plates, area 100 cm²</text>
            </g>
          ) : (
            <g>
              <circle cx={ccx} cy={ccy} r={pr(b)} fill="none" stroke="var(--primary)" strokeWidth={5} opacity={0.8} />
              <circle cx={ccx} cy={ccy} r={pr(a)} fill="var(--danger)" opacity={0.25} stroke="var(--danger)" strokeWidth={3} />
              {Array.from({ length: nArrows }, (_, i) => {
                const th = (i / nArrows) * 2 * Math.PI;
                const r0 = pr(a) + 3, r1 = pr(b) - 4;
                return <Arrow key={i} id="cg" x1={ccx + r0 * Math.cos(th)} y1={ccy + r0 * Math.sin(th)} x2={ccx + r1 * Math.cos(th)} y2={ccy + r1 * Math.sin(th)} color="phys" width={1.5} />;
              })}
              <circle cx={ccx} cy={ccy} r={pr(r)} fill="none" stroke="var(--chem)" strokeWidth={2} strokeDasharray="5 4" />
              <text x={ccx} y={ccy + 4} fontSize="11" textAnchor="middle" fill="var(--danger)">+Q</text>
              <text x={ccx} y={ccy - pr(b) - 8} fontSize="11" textAnchor="middle" fill="var(--primary)">−Q</text>
              <text x={ccx} y={260} fontSize="11" textAnchor="middle" fill="var(--muted)">{g === "spherical" ? "concentric spheres (slice)" : "coaxial cylinders, end view, L = 1 m"}</text>
            </g>
          )}
          {/* E(r) graph */}
          <text x={262} y={26} fontSize="11" fill="var(--muted)">E(r); shaded area = ∫E dr = ΔV so far</text>
          <line x1={262} x2={468} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={262} x2={262} y1={36} y2={gy(0)} stroke="var(--muted)" />
          <path d={area} fill="var(--chem)" opacity={0.25} />
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <line x1={gx(a)} x2={gx(a)} y1={gy(0)} y2={gy(Ea)} stroke="var(--danger)" strokeDasharray="3 3" />
          <line x1={gx(b)} x2={gx(b)} y1={gy(0)} y2={gy(fieldBetween(g, Qc, bm))} stroke="var(--primary)" strokeDasharray="3 3" />
          <circle cx={gx(r)} cy={gy(E)} r={5} fill="var(--chem)" />
          <text x={gx(a)} y={gy(0) + 14} fontSize="10" textAnchor="middle" fill="var(--danger)">a</text>
          <text x={gx(b)} y={gy(0) + 14} fontSize="10" textAnchor="middle" fill="var(--primary)">b</text>
          <text x={gx(r)} y={gy(0) + 26} fontSize="10" textAnchor="middle" fill="var(--chem)">r</text>
          <text x={468} y={gy(0) + 26} fontSize="10" textAnchor="end" fill="var(--muted)">r (cm)</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Geometry" value={g} options={[{ value: "parallel", label: "Parallel plates" }, { value: "spherical", label: "Spherical" }, { value: "cylindrical", label: "Cylindrical" }]} onChange={setG} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={g === "parallel" ? "Plate 1 at a" : "Inner radius a"} value={a} min={1} max={10} step={0.5} unit="cm" onChange={setA} />
            <Slider label={g === "parallel" ? "Plate 2 at b" : "Outer radius b"} value={b} min={2} max={20} step={0.5} unit="cm" onChange={(v) => setB(Math.max(v, a + 0.5))} />
            <Slider label="Charge Q" value={Q} min={1} max={20} step={0.5} unit="nC" onChange={setQ} />
            <Slider label="Integrate out to r" value={r} min={a} max={b} step={0.1} unit="cm" onChange={setR} />
          </div>
        </>
      }
      readouts={[
        { label: "E at r (Gauss's law)", value: `${sci(E)} V/m` },
        { label: "∫ from a to r of E dr", value: kV(Vpart) },
        { label: "ΔV (a to b), exact / summed", value: `${kV(Vfull)} / ${kV(Vnum)}` },
        { label: `C = Q/ΔV, ${formula}`, value: `${fmt(C * 1e12, 2)} pF`, emphasis: true },
        { label: "Stored energy Q²/(2C)", value: `${sci(U * 1e6)} μJ` },
        { label: "Energy density ½ε₀E² at r", value: `${sci(0.5 * EPS0 * E * E)} J/m³` },
      ]}
      assumptions={[
        "Recipe: put +Q on the inner conductor and −Q on the outer, find E between them with Gauss's law, integrate E dr from a to b for ΔV, then C = Q/ΔV. C depends only on the geometry, not on Q.",
        "Parallel plates have area 100 cm² and gap b − a; the cylinders are 1 m long. Edge effects are ignored. 'Summed' adds E·dr over 200 thin slices (midpoint rule).",
      ]}
    />
  );
}
