// Group p4 magnetism simulations: the field of a straight wire and magnetic forces, current
// loops and bar magnets as dipoles, solenoids with magnetic cores, the Biot–Savart law and
// Ampère's law.

import { useMemo, useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { Arrow, ArrowDefs, MU0, PerpSymbol, PlayButton, W, pickBool, pickOpt, sci } from "./p4-common";

const EARTH_B = 5e-5; // T

// ===========================================================================
// 1. Field of a long straight wire, and the force on a moving charge or a wire
// ===========================================================================

/** B (tesla) at r metres from a long straight wire carrying I amps. */
export const wireField = (I: number, r: number) => (MU0 * Math.abs(I)) / (2 * Math.PI * r);
/**
 * Force on charge q (C) moving at v (m/s) at angle θ (degrees, in the page) to a field B pointing
 * right in the page. Returns the out-of-page component (positive = out of the page).
 */
export function chargeForce(q: number, v: number, B: number, thetaDeg: number) {
  const th = (thetaDeg * Math.PI) / 180;
  // v = v(cos θ, sin θ, 0), B = (B, 0, 0): v × B = (0, 0, −vB sin θ)
  return -q * v * B * Math.sin(th);
}

export function WireFieldForce({ params }: SimProps) {
  const p0 = {
    mode: pickOpt<"field" | "force">(params, "mode", "field", ["field", "force"]),
    I: num(params, "current", 10, -20, 20), r: num(params, "distance", 2, 1, 10), phi: num(params, "around", 0, 0, 355),
    obj: pickOpt<"charge" | "wire">(params, "object", "charge", ["charge", "wire"]),
    q: num(params, "charge", 2, -5, 5), v: num(params, "speed", 500, 0, 1000), th: num(params, "angle", 90, 0, 180),
    B: num(params, "field", 0.4, 0, 2), Iw: num(params, "wireCurrent", 3, 0, 10), L: num(params, "length", 0.2, 0.05, 1),
  };
  const [mode, setMode] = useState(p0.mode);
  const [I, setI] = useState(p0.I);
  const [r, setR] = useState(p0.r); // cm
  const [phi, setPhi] = useState(p0.phi);
  const [obj, setObj] = useState(p0.obj);
  const [q, setQ] = useState(p0.q); // μC
  const [v, setV] = useState(p0.v);
  const [th, setTh] = useState(p0.th);
  const [B, setB] = useState(p0.B);
  const [Iw, setIw] = useState(p0.Iw);
  const [L, setL] = useState(p0.L);
  const reset = () => { setMode(p0.mode); setI(p0.I); setR(p0.r); setPhi(p0.phi); setObj(p0.obj); setQ(p0.q); setV(p0.v); setTh(p0.th); setB(p0.B); setIw(p0.Iw); setL(p0.L); };
  const H = 270;
  const field = mode === "field";
  // field mode
  const Bw = wireField(I, r / 100);
  const out = I >= 0;
  const cx = 150, cy = 135, pxcm = 11;
  const ph = (phi * Math.PI) / 180;
  const prx = cx + r * pxcm * Math.cos(ph), pry = cy - r * pxcm * Math.sin(ph);
  const dirSign = out ? 1 : -1; // counterclockwise for current out of the page
  const tx = -Math.sin(ph) * dirSign, ty = -Math.cos(ph) * dirSign; // screen tangent
  const blen = I === 0 ? 0 : 14 + 46 * (1 / r);
  const gxw = scale(0, 10, 330, 468), gyw = scale(0, wireField(20, 0.01), 240, 40);
  let curve = "";
  for (let i = 0; i <= 60; i++) { const rr = 1 + (9 * i) / 60; curve += `${i ? "L" : "M"}${gxw(rr).toFixed(1)},${gyw(wireField(I, rr / 100)).toFixed(1)}`; }
  // force mode
  const thr = (th * Math.PI) / 180;
  const Fz = obj === "charge" ? chargeForce(q * 1e-6, v, B, th) : -Iw * L * B * Math.sin(thr);
  const Fmag = Math.abs(Fz);
  const Fmax = obj === "charge" ? 5e-6 * 1000 * 2 : 10 * 1 * 2;
  const fr = Fmag > 1e-15 ? 8 + 22 * Math.sqrt(Fmag / Fmax) : 0;
  const ox = 200, oy = 140, vl = obj === "charge" ? 30 + 70 * (v / 1000) : 100;
  const vx = Math.cos(thr), vy = -Math.sin(thr);
  const dirWord = Fmag < 1e-15 ? "zero" : Fz > 0 ? "out of the page" : "into the page";
  return (
    <SimShell
      subject="physics"
      title={field ? "Magnetic field of a straight wire" : "Magnetic force: the right-hand rule"}
      onReset={reset}
      visual={field ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Wire carrying ${fmt(Math.abs(I), 1)} A ${out ? "out of" : "into"} the page. Field lines are circles, ${out ? "counterclockwise" : "clockwise"}. At ${fmt(r, 1)} cm, B = ${fmt(Bw * 1e6, 1)} μT.`} className="block h-auto w-full select-none">
          <ArrowDefs id="wf" />
          {[2, 4, 6, 8, 10].map((rr) => (
            <g key={rr}>
              <circle cx={cx} cy={cy} r={rr * pxcm} fill="none" stroke="var(--physics)" strokeWidth={Math.max(0.8, 3 / rr * 1.5)} opacity={I === 0 ? 0.15 : 0.55} />
              {I !== 0 && [45, 225].map((a) => {
                const ar = (a * Math.PI) / 180, x = cx + rr * pxcm * Math.cos(ar), y = cy - rr * pxcm * Math.sin(ar);
                const ux = -Math.sin(ar) * dirSign, uy = -Math.cos(ar) * dirSign;
                return <Arrow key={a} id="wf" x1={x - ux * 4} y1={y - uy * 4} x2={x + ux * 5} y2={y + uy * 5} color="phys" width={1.5} />;
              })}
            </g>
          ))}
          <PerpSymbol x={cx} y={cy} r={11} out={out} color="var(--chem)" strokeWidth={2.2} />
          <line x1={cx} y1={cy} x2={prx} y2={pry} stroke="var(--muted)" strokeDasharray="3 3" />
          <circle cx={prx} cy={pry} r={5} fill="var(--ink)" />
          <Arrow id="wf" x1={prx} y1={pry} x2={prx + tx * blen} y2={pry + ty * blen} color="math" width={3.5} />
          <text x={prx + tx * blen + 6} y={pry + ty * blen} fontSize="12" fill="var(--math)">B</text>
          <text x={cx} y={H - 6} fontSize="11" textAnchor="middle" fill="var(--muted)">I {out ? "out of" : "into"} the page · circles every 2 cm</text>
          <text x={330} y={28} fontSize="11" fill="var(--muted)">B (μT) vs r (cm)</text>
          <line x1={330} x2={468} y1={240} y2={240} stroke="var(--muted)" />
          <line x1={330} x2={330} y1={36} y2={240} stroke="var(--muted)" />
          <path d={curve} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          <circle cx={gxw(r)} cy={gyw(Bw)} r={5} fill="var(--math)" />
          {[0, 5, 10].map((t) => <text key={t} x={gxw(t)} y={254} fontSize="10" textAnchor="middle" fill="var(--muted)">{t}</text>)}
          <text x={334} y={gyw(wireField(20, 0.01)) + 10} fontSize="10" fill="var(--muted)">{fmt(wireField(20, 0.01) * 1e6, 0)}</text>
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Field ${fmt(B, 2)} T to the right. ${obj === "charge" ? `Charge ${fmt(q, 1)} μC moving at ${fmt(v, 0)} m/s` : `Wire of ${fmt(L, 2)} m carrying ${fmt(Iw, 1)} A`} at ${fmt(th, 0)} degrees to B. Force ${sci(Fmag)} N ${dirWord}.`} className="block h-auto w-full select-none">
          <ArrowDefs id="ff" />
          {[50, 95, 185, 230].map((y) => <Arrow key={y} id="ff" x1={20} x2={460} y1={y} y2={y} color="phys" width={B > 0 ? 1.2 + B : 0.6} />)}
          <text x={460} y={42} fontSize="12" textAnchor="end" fill="var(--physics)">B = {fmt(B, 2)} T</text>
          {obj === "wire" ? (
            <g>
              <line x1={ox - vx * 90} y1={oy - vy * 90} x2={ox + vx * 90} y2={oy + vy * 90} stroke="var(--warning)" strokeWidth={6} strokeLinecap="round" />
              <Arrow id="ff" x1={ox - vx * 20} y1={oy - vy * 20} x2={ox + vx * 60} y2={oy + vy * 60} color="chem" width={3} />
              <text x={ox + vx * 64 + 6} y={oy + vy * 64} fontSize="12" fill="var(--chem)">I</text>
            </g>
          ) : (
            <g>
              <circle cx={ox} cy={oy} r={11} fill={q >= 0 ? "var(--danger)" : "var(--primary)"} />
              <text x={ox} y={oy + 4} fontSize="12" fontWeight="700" textAnchor="middle" fill="#fff">{q >= 0 ? "+" : "−"}</text>
              {v > 0 && <Arrow id="ff" x1={ox + vx * 12} y1={oy + vy * 12} x2={ox + vx * (12 + vl)} y2={oy + vy * (12 + vl)} color="chem" width={3} />}
              {v > 0 && <text x={ox + vx * (18 + vl)} y={oy + vy * (18 + vl)} fontSize="12" fill="var(--chem)">v</text>}
            </g>
          )}
          {/* perpendicular component */}
          {Math.sin(thr) > 0.02 && (
            <g>
              <line x1={ox} y1={oy} x2={ox} y2={oy + vy * (obj === "charge" ? 12 + vl : 60)} stroke="var(--muted)" strokeDasharray="4 3" strokeWidth={1.5} />
              <text x={ox - 6} y={oy + vy * (obj === "charge" ? 12 + vl : 60) / 2} fontSize="11" textAnchor="end" fill="var(--muted)">{obj === "charge" ? "v sin θ" : "⊥ part"}</text>
            </g>
          )}
          <path d={`M${ox + 34},${oy} A34,34 0 0,0 ${ox + 34 * Math.cos(thr)},${oy - 34 * Math.sin(thr)}`} fill="none" stroke="var(--ink)" strokeWidth={1.2} />
          <text x={ox + 40} y={oy - 8} fontSize="11" fill="var(--ink)">θ</text>
          {fr > 0 && <PerpSymbol x={380} y={140} r={fr} out={Fz > 0} color="var(--danger)" strokeWidth={2.5} />}
          <text x={380} y={140 + Math.max(fr, 10) + 18} fontSize="12" textAnchor="middle" fill="var(--danger)">F {dirWord}</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Show" value={mode} options={[{ value: "field", label: "Field of a wire" }, { value: "force", label: "Force in a field" }]} onChange={setMode} />
          {field ? (
            <div className="grid grid-cols-2 gap-3">
              <Slider label="Current (+ out of page)" value={I} min={-20} max={20} step={1} unit="A" onChange={setI} />
              <Slider label="Distance r" value={r} min={1} max={10} step={0.5} unit="cm" onChange={setR} />
              <Slider label="Probe position" value={phi} min={0} max={355} step={5} unit="°" onChange={setPhi} />
            </div>
          ) : (
            <>
              <Segmented label="Object" value={obj} options={[{ value: "charge", label: "Moving charge" }, { value: "wire", label: "Current-carrying wire" }]} onChange={setObj} />
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Field B" value={B} min={0} max={2} step={0.05} unit="T" onChange={setB} />
                <Slider label="Angle θ to B" value={th} min={0} max={180} step={5} unit="°" onChange={setTh} />
                {obj === "charge" ? <>
                  <Slider label="Charge q" value={q} min={-5} max={5} step={0.5} unit="μC" onChange={setQ} />
                  <Slider label="Speed v" value={v} min={0} max={1000} step={10} unit="m/s" onChange={setV} />
                </> : <>
                  <Slider label="Current I" value={Iw} min={0} max={10} step={0.5} unit="A" onChange={setIw} />
                  <Slider label="Length L" value={L} min={0.05} max={1} step={0.05} unit="m" onChange={setL} />
                </>}
              </div>
            </>
          )}
        </>
      }
      readouts={field ? [
        { label: "B = μ₀I/(2πr)", value: `${fmt(Bw * 1e6, 1)} μT`, emphasis: true },
        { label: "B in tesla", value: `${sci(Bw)} T` },
        { label: "Compared with Earth's field", value: `${fmt(Bw / EARTH_B, 2)} ×` },
        { label: "Circles run (seen from the front)", value: I === 0 ? "none" : out ? "CCW ↺" : "CW ↻" },
      ] : [
        { label: obj === "charge" ? "F = |q|vB sin θ" : "F = ILB sin θ", value: `${sci(Fmag)} N`, emphasis: true },
        { label: "Direction", value: dirWord },
        { label: "sin θ", value: fmt(Math.sin(thr), 3) },
        { label: "Maximum (θ = 90°)", value: `${sci(obj === "charge" ? Math.abs(q * 1e-6) * v * B : Iw * L * B)} N` },
      ]}
      assumptions={field ? [
        "A long straight wire: the field lines are circles centred on the wire and B falls off as 1/r. Right-hand rule: thumb along the current, fingers curl the way B circles.",
        "Earth's field (about 50 μT) is ignored in the picture. ⊙ means out of the page, ⊗ into the page.",
      ] : [
        "Uniform field to the right. The velocity (or current) lies in the page at angle θ to B, so F = qv × B points straight out of or into the page.",
        "Right-hand rule: fingers along v, curl toward B, thumb gives the force on a positive charge; for a negative charge the force reverses. Only the part of v perpendicular to B matters, so θ = 0 or 180° gives no force.",
      ]}
    />
  );
}

// ===========================================================================
// 2. Magnetic dipoles: torque on a current loop, and cutting a bar magnet
// ===========================================================================

/** Magnetic moment μ = NIA (A·m²), torque τ = μB sin θ and energy U = −μB cos θ. */
export function loopTorque(N: number, I: number, A: number, B: number, thetaDeg: number) {
  const mu = N * I * A;
  const th = (thetaDeg * Math.PI) / 180;
  return { mu, tau: mu * B * Math.sin(th), tauMax: mu * B, U: -mu * B * Math.cos(th) };
}

type Pole = { x: number; y: number; s: number };
/** Field lines of bar-magnet pieces, modelled as clusters of north (+) and south (−) magnetic charges. */
function magnetLines(pieces: { x0: number; x1: number }[], cy: number, hh: number) {
  const poles: Pole[] = [];
  for (const p of pieces) for (const dy of [-hh * 0.6, 0, hh * 0.6]) { poles.push({ x: p.x1 - 3, y: cy + dy, s: 1 }); poles.push({ x: p.x0 + 3, y: cy + dy, s: -1 }); }
  const Bat = (x: number, y: number) => {
    let bx = 0, by = 0;
    for (const p of poles) { const dx = x - p.x, dy = y - p.y; const r2 = dx * dx + dy * dy + 4; const r3 = r2 * Math.sqrt(r2); bx += (p.s * dx) / r3; by += (p.s * dy) / r3; }
    return [bx, by];
  };
  const inside = (x: number, y: number) => pieces.some((p) => x > p.x0 && x < p.x1 && Math.abs(y - cy) < hh);
  const lines: string[] = [];
  for (const p of pieces) {
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + (Math.PI * (k + 0.5)) / 9;
      let x = p.x1 + 3 * Math.cos(a) + 1, y = cy + (hh + 1) * Math.sin(a);
      let d = `M${x.toFixed(1)},${y.toFixed(1)}`;
      for (let i = 0; i < 260; i++) {
        const [bx, by] = Bat(x, y);
        const m = Math.hypot(bx, by) || 1;
        x += (3 * bx) / m; y += (3 * by) / m;
        if (x < -20 || x > W + 20 || y < -20 || y > 300) break;
        d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
        if (inside(x, y)) break;
      }
      lines.push(d);
    }
  }
  return lines;
}

export function DipoleTorque({ params }: SimProps) {
  const p0 = {
    mode: pickOpt<"loop" | "magnet">(params, "mode", "loop", ["loop", "magnet"]),
    N: num(params, "turns", 50, 1, 100), I: num(params, "current", 2, 0, 5), side: num(params, "side", 10, 2, 20),
    B: num(params, "field", 0.2, 0, 1), th: num(params, "angle", 90, 0, 180), pieces: Math.round(num(params, "pieces", 1, 1, 4)),
  };
  const [mode, setMode] = useState(p0.mode);
  const [N, setN] = useState(p0.N);
  const [I, setI] = useState(p0.I);
  const [side, setSide] = useState(p0.side); // cm
  const [B, setB] = useState(p0.B);
  const [st, setSt] = useState({ th: p0.th, w: 0 });
  const [running, setRunning] = useState(false);
  const [pieces, setPieces] = useState(p0.pieces);
  const reduce = usePrefersReducedMotion();
  const A = (side / 100) ** 2;
  const lt = loopTorque(N, I, A, B, st.th);
  const IMOM = 0.02 + 0.0004 * N; // kg·m², model coil
  useAnimation(running && mode === "loop", (dt) => setSt((s) => {
    let th = (s.th * Math.PI) / 180, w = s.w;
    const h = dt / 10;
    for (let i = 0; i < 10; i++) { const a = (-lt.mu * B * Math.sin(th)) / IMOM - 1.2 * w; w += a * h; th += w * h; }
    return { th: (th * 180) / Math.PI, w };
  }));
  const H = 280;
  const reset = () => { setMode(p0.mode); setN(p0.N); setI(p0.I); setSide(p0.side); setB(p0.B); setSt({ th: p0.th, w: 0 }); setRunning(false); setPieces(p0.pieces); };
  // loop geometry (side view along the rotation axis)
  const cx = 200, cy = 140, half = 40 + side * 3.5;
  const th = (st.th * Math.PI) / 180;
  const ux = -Math.sin(th), uy = -Math.cos(th); // coil direction on screen
  const P1 = [cx + half * ux, cy + half * uy], P2 = [cx - half * ux, cy - half * uy];
  const muL = 30 + 60 * Math.min(1, lt.mu / 5);
  const F = N * I * B * (side / 100);
  const fl = Math.min(70, 10 + F * 60);
  // magnet geometry
  const gap = 26;
  const total = 300;
  const plen = (total - (pieces - 1) * gap) / pieces;
  const pcs = Array.from({ length: pieces }, (_, i) => ({ x0: 90 + i * (plen + gap), x1: 90 + i * (plen + gap) + plen }));
  const lines = useMemo(() => (mode === "magnet" ? magnetLines(pcs, 140, 18) : []), [mode, pieces]); // eslint-disable-line react-hooks/exhaustive-deps
  const thShown = ((st.th % 360) + 360) % 360;
  return (
    <SimShell
      subject="physics"
      title={mode === "loop" ? "Torque on a current loop" : "Cutting a bar magnet"}
      onReset={reset}
      visual={mode === "loop" ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Coil of ${fmt(N, 0)} turns, ${fmt(side, 0)} cm square, carrying ${fmt(I, 1)} A in a ${fmt(B, 2)} T field. Magnetic moment ${fmt(lt.mu, 3)} A·m² at ${fmt(thShown, 0)} degrees to B; torque ${fmt(lt.tau, 3)} N·m.`} className="block h-auto w-full select-none">
          <ArrowDefs id="dt" />
          {[40, 90, 190, 240].map((y) => <Arrow key={y} id="dt" x1={20} x2={460} y1={y} y2={y} color="phys" width={B > 0 ? 1 + B * 1.5 : 0.5} />)}
          <text x={460} y={32} fontSize="12" textAnchor="end" fill="var(--physics)">B = {fmt(B, 2)} T</text>
          <line x1={P1[0]} y1={P1[1]} x2={P2[0]} y2={P2[1]} stroke="var(--warning)" strokeWidth={7} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={3} fill="var(--ink)" />
          <PerpSymbol x={P1[0]} y={P1[1]} r={10} out color="var(--chem)" strokeWidth={2} />
          <PerpSymbol x={P2[0]} y={P2[1]} r={10} out={false} color="var(--chem)" strokeWidth={2} />
          {F > 0 && <Arrow id="dt" x1={P1[0]} y1={P1[1] - 12} x2={P1[0]} y2={P1[1] - 12 - fl} color="danger" width={3} />}
          {F > 0 && <Arrow id="dt" x1={P2[0]} y1={P2[1] + 12} x2={P2[0]} y2={P2[1] + 12 + fl} color="danger" width={3} />}
          {lt.mu > 0 && <Arrow id="dt" x1={cx} y1={cy} x2={cx + muL * Math.cos(th)} y2={cy - muL * Math.sin(th)} color="math" width={4} />}
          {lt.mu > 0 && <text x={cx + (muL + 10) * Math.cos(th)} y={cy - (muL + 10) * Math.sin(th) + 4} fontSize="13" fontWeight="700" fill="var(--math)">μ</text>}
          <path d={`M${cx + 24},${cy} A24,24 0 ${thShown > 180 ? 1 : 0},${0} ${cx + 24 * Math.cos(th)},${cy - 24 * Math.sin(th)}`} fill="none" stroke="var(--ink)" strokeWidth={1.2} />
          <text x={cx + 28} y={cy + 16} fontSize="11" fill="var(--ink)">θ</text>
          <text x={12} y={H - 10} fontSize="11" fill="var(--muted)">Side view: the coil turns about the axis through the black dot. Red: forces ILB on the two sides.</text>
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bar magnet cut into ${pieces} piece${pieces > 1 ? "s" : ""}. Every piece has its own north and south pole; field lines leave north poles and return to south poles.`} className="block h-auto w-full select-none">
          {lines.map((d, i) => <path key={i} d={d} fill="none" stroke="var(--physics)" strokeWidth={1.3} opacity={0.65} />)}
          {pcs.map((p, i) => (
            <g key={i}>
              <rect x={p.x0} y={122} width={(p.x1 - p.x0) / 2} height={36} fill="var(--primary)" />
              <rect x={(p.x0 + p.x1) / 2} y={122} width={(p.x1 - p.x0) / 2} height={36} fill="var(--danger)" />
              <text x={p.x0 + (p.x1 - p.x0) / 4} y={145} fontSize="13" fontWeight="700" textAnchor="middle" fill="#fff">S</text>
              <text x={p.x0 + (3 * (p.x1 - p.x0)) / 4} y={145} fontSize="13" fontWeight="700" textAnchor="middle" fill="#fff">N</text>
            </g>
          ))}
          <text x={12} y={H - 10} fontSize="11" fill="var(--muted)">Field lines leave N and return to S; inside a magnet they run S → N, so every line is a closed loop.</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Dipole" value={mode} options={[{ value: "loop", label: "Current loop" }, { value: "magnet", label: "Bar magnet" }]} onChange={(m) => { setMode(m); setRunning(false); }} />
          {mode === "loop" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Slider label="Turns N" value={N} min={1} max={100} step={1} onChange={setN} />
                <Slider label="Current I" value={I} min={0} max={5} step={0.1} unit="A" onChange={setI} />
                <Slider label="Side (square)" value={side} min={2} max={20} step={1} unit="cm" onChange={setSide} />
                <Slider label="Field B" value={B} min={0} max={1} step={0.05} unit="T" onChange={setB} />
              </div>
              <Slider label="Angle θ between μ and B" value={Math.round(thShown)} min={0} max={359} step={1} unit="°" onChange={(v) => { setSt({ th: v, w: 0 }); setRunning(false); }} />
              {!reduce && <PlayButton running={running} done={false} label="Release the coil" onToggle={() => setRunning((x) => !x)} onRestart={() => undefined} />}
            </>
          ) : (
            <Segmented label="Cut into pieces" value={String(pieces)} options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} onChange={(v) => setPieces(Number(v))} />
          )}
        </>
      }
      readouts={mode === "loop" ? [
        { label: "Moment μ = NIA", value: `${fmt(lt.mu, 3)} A·m²` },
        { label: "Torque τ = μB sin θ", value: `${fmt(Math.abs(lt.tau), 3)} N·m`, emphasis: true },
        { label: "Maximum torque μB", value: `${fmt(lt.tauMax, 3)} N·m` },
        { label: "Energy U = −μB cos θ", value: `${fmt(lt.U, 3)} J` },
        { label: "Angle θ", value: `${fmt(thShown, 0)}°` },
      ] : [
        { label: "Pieces", value: String(pieces) },
        { label: "North poles", value: String(pieces), emphasis: true },
        { label: "South poles", value: String(pieces), emphasis: true },
        { label: "Net flux out of any piece", value: "0" },
      ]}
      assumptions={mode === "loop" ? [
        "Square coil in a uniform field, seen edge-on. Current comes out of the page on one side (⊙) and goes in on the other (⊗); the forces ILB on those sides form a couple.",
        "μ points perpendicular to the coil by the right-hand rule. The torque turns μ toward B (θ = 0, lowest energy). Released, the coil swings and settles there; the swing includes some friction.",
      ] : [
        "Each piece is modelled with north and south 'pole' sources at its ends, which reproduces the field outside a magnet. Real magnetism comes from electron spins and orbits, tiny current loops, so no isolated pole exists.",
        "Cutting never isolates a pole: each new face becomes a new pole pair.",
      ]}
    />
  );
}

// ===========================================================================
// 3. Solenoid with a magnetic core (permeability)
// ===========================================================================

export const CORES = {
  air: { label: "Air", mur: 1, kind: "vacuum (reference)" },
  aluminum: { label: "Aluminum", mur: 1.000022, kind: "paramagnetic" },
  copper: { label: "Copper", mur: 0.999994, kind: "diamagnetic" },
  water: { label: "Water", mur: 0.999991, kind: "diamagnetic" },
  bismuth: { label: "Bismuth", mur: 0.999834, kind: "diamagnetic" },
  iron: { label: "Iron", mur: 200, kind: "ferromagnetic" },
} as const;
export type Core = keyof typeof CORES;
/** Field inside a long solenoid: B = μᵣμ₀nI. */
export const solenoidField = (n: number, I: number, mur = 1) => mur * MU0 * n * I;

export function SolenoidCore({ params }: SimProps) {
  const p0 = { core: pickOpt<Core>(params, "core", "air", Object.keys(CORES) as Core[]), n: num(params, "turns", 1000, 100, 5000), I: num(params, "current", 2, 0, 5), mur: num(params, "ironMur", 200, 50, 5000) };
  const [core, setCore] = useState<Core>(p0.core);
  const [n, setN] = useState(p0.n);
  const [I, setI] = useState(p0.I);
  const [ironMur, setIronMur] = useState(p0.mur);
  const mur = core === "iron" ? ironMur : CORES[core].mur;
  const B0 = solenoidField(n, I);
  const B = solenoidField(n, I, mur);
  const H = 280;
  const x0 = 60, x1 = 340, yT = 80, yB = 180;
  const turnsDrawn = Math.round(6 + (n / 5000) * 24);
  // log scale of B for line density: 1 line at 10 μT up to 13 lines at 10 T
  const nLines = B > 0 ? Math.max(1, Math.min(13, Math.round(2 * Math.log10(B / 1e-5)))) : 0;
  const rand = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const align = 1 - Math.exp(-B0 / 1e-3);
  const dipoles = Array.from({ length: 24 }, (_, i) => {
    const gx = x0 + 22 + (i % 8) * 34, gy = yT + 22 + Math.floor(i / 8) * 28;
    const r0 = (rand(i) * 2 - 1) * Math.PI;
    let ang = r0, len = 9;
    if (core === "iron") ang = r0 * (1 - align);
    else if (core === "aluminum") ang = r0 * (1 - 0.15 * Math.min(1, B0 / 5e-3));
    else if (core !== "air") { ang = Math.PI; len = 3 + 4 * Math.min(1, B0 / 5e-3); }
    return { gx, gy, ang, len };
  });
  const logx = scale(-5, 1, 70, 450);
  const lx = (b: number) => logx(Math.log10(Math.max(1e-5, Math.min(10, b))));
  const sat = core === "iron" && B > 2;
  return (
    <SimShell
      subject="physics"
      title="Solenoids and permeability"
      onReset={() => { setCore(p0.core); setN(p0.n); setI(p0.I); setIronMur(p0.mur); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Solenoid with ${fmt(n, 0)} turns per metre carrying ${fmt(I, 1)} A, ${CORES[core].label.toLowerCase()} core (μr = ${mur}). Field without core ${sci(B0)} T, with core ${sci(B)} T.`} className="block h-auto w-full select-none">
          <ArrowDefs id="sc" />
          <rect x={x0} y={yT} width={x1 - x0} height={yB - yT} fill={core === "air" ? "var(--surface)" : core === "iron" ? "var(--muted)" : "var(--warning)"} opacity={core === "air" ? 0.4 : 0.22} />
          {Array.from({ length: nLines }, (_, i) => {
            const y = yT + ((i + 1) * (yB - yT)) / (nLines + 1);
            return <Arrow key={i} id="sc" x1={x0 - 30} x2={x1 + 40} y1={y} y2={y} color="phys" width={1.6} />;
          })}
          {core !== "air" && dipoles.map((d, i) => (
            <Arrow key={i} id="sc" x1={d.gx - (Math.cos(d.ang) * d.len) / 2} y1={d.gy + (Math.sin(d.ang) * d.len) / 2} x2={d.gx + (Math.cos(d.ang) * d.len) / 2} y2={d.gy - (Math.sin(d.ang) * d.len) / 2} color={core === "iron" ? "danger" : "ink"} width={1.8} />
          ))}
          {Array.from({ length: turnsDrawn }, (_, i) => {
            const x = x0 + 6 + (i * (x1 - x0 - 12)) / Math.max(1, turnsDrawn - 1);
            return (
              <g key={i}>
                <PerpSymbol x={x} y={yT - 8} r={5} out color="var(--chem)" strokeWidth={1.4} />
                <PerpSymbol x={x} y={yB + 8} r={5} out={false} color="var(--chem)" strokeWidth={1.4} />
              </g>
            );
          })}
          <text x={x1 + 12} y={yT - 4} fontSize="11" fill="var(--muted)">I = {fmt(I, 1)} A</text>
          <text x={x0} y={yT - 22} fontSize="11" fill="var(--muted)">{CORES[core].label} core · {CORES[core].kind}</text>
          {/* log meter */}
          <text x={10} y={226} fontSize="11" fill="var(--muted)">B (log)</text>
          <line x1={70} x2={450} y1={230} y2={230} stroke="var(--line)" strokeWidth={6} strokeLinecap="round" />
          {[-5, -4, -3, -2, -1, 0, 1].map((e) => <text key={e} x={logx(e)} y={262} fontSize="10" textAnchor="middle" fill="var(--muted)">{e === 0 ? "1 T" : e === 1 ? "10 T" : `10${e === -5 ? "⁻⁵" : e === -4 ? "⁻⁴" : e === -3 ? "⁻³" : e === -2 ? "⁻²" : "⁻¹"}`}</text>)}
          <line x1={lx(EARTH_B)} x2={lx(EARTH_B)} y1={220} y2={240} stroke="var(--success)" strokeWidth={2} />
          <text x={lx(EARTH_B)} y={214} fontSize="10" textAnchor="middle" fill="var(--success)">Earth</text>
          {B0 > 0 && <circle cx={lx(B0)} cy={230} r={6} fill="var(--surface)" stroke="var(--physics)" strokeWidth={2.5} />}
          {B > 0 && <circle cx={lx(B)} cy={230} r={5} fill="var(--physics)" />}
          {B > 0 && <text x={lx(B)} y={250} fontSize="10" textAnchor="middle" fill="var(--physics)">{core === "air" ? "B" : "B (core)"}</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Core" value={core} options={(Object.keys(CORES) as Core[]).map((k) => ({ value: k, label: CORES[k].label }))} onChange={setCore} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Turns per metre n" value={n} min={100} max={5000} step={100} onChange={setN} />
            <Slider label="Current I" value={I} min={0} max={5} step={0.1} unit="A" onChange={setI} />
          </div>
          {core === "iron" && <Slider label="Iron's μᵣ" value={ironMur} min={50} max={5000} step={50} onChange={setIronMur} />}
        </>
      }
      readouts={[
        { label: "Without core B₀ = μ₀nI", value: `${sci(B0)} T` },
        { label: "With core B = μᵣμ₀nI", value: `${sci(B, 4)} T`, emphasis: true },
        { label: "Relative permeability μᵣ", value: core === "iron" ? fmt(mur, 0) : String(mur) },
        { label: "Susceptibility χ = μᵣ − 1", value: core === "iron" ? fmt(mur - 1, 0) : sci(mur - 1) },
        { label: "Change from the core", value: B0 > 0 ? (core === "iron" ? `× ${fmt(mur, 0)}` : `${(B - B0) >= 0 ? "+" : "−"}${sci(Math.abs(B - B0))} T`) : "—" },
        { label: "Note", value: sat ? "iron saturates near 2 T" : CORES[core].kind },
      ]}
      assumptions={[
        "Long solenoid with the core filling it: B = μᵣμ₀nI inside and nearly zero outside. Line density is drawn on a log scale so that air and iron both fit.",
        "Small arrows in the core sketch atomic dipoles: iron's domains line up with the field; paramagnetic dipoles tilt slightly toward it; diamagnetic materials get weak induced dipoles that oppose it.",
        "Linear model. Real iron's μᵣ ranges from hundreds to thousands and falls as it saturates near 2 T; para- and diamagnetic effects are a few parts per million.",
      ]}
    />
  );
}

// ===========================================================================
// 4. Biot–Savart law: arcs and finite straight segments
// ===========================================================================

/** B at the centre of an arc of radius R (m) subtending φ radians: μ₀Iφ/(4πR). */
export const arcField = (I: number, R: number, phi: number) => (MU0 * I * phi) / (4 * Math.PI * R);
/** B at perpendicular distance d from a straight segment from x1 to x2 (measured along the wire from the foot of the perpendicular). */
export const segmentField = (I: number, d: number, x1: number, x2: number) => ((MU0 * I) / (4 * Math.PI * d)) * (x2 / Math.hypot(x2, d) - x1 / Math.hypot(x1, d));
/** Sum of Biot–Savart contributions from N equal elements (midpoints) of the segment. */
export function segmentFieldSum(I: number, d: number, x1: number, x2: number, N: number) {
  const dx = (x2 - x1) / N;
  let s = 0;
  for (let i = 0; i < N; i++) { const x = x1 + (i + 0.5) * dx; s += (MU0 * I * dx * d) / (4 * Math.PI * Math.pow(x * x + d * d, 1.5)); }
  return s;
}

export function BiotSavart({ params }: SimProps) {
  const p0 = {
    mode: pickOpt<"arc" | "segment">(params, "mode", "arc", ["arc", "segment"]),
    I: num(params, "current", 5, 0.5, 20), R: num(params, "radius", 5, 1, 20), ang: num(params, "angle", 360, 10, 360),
    L: num(params, "length", 20, 2, 100), d: num(params, "distance", 5, 1, 20), off: num(params, "offset", 0, -50, 50), N: Math.round(num(params, "elements", 8, 2, 60)),
    leads: pickBool(params, "leads", true),
  };
  const [mode, setMode] = useState(p0.mode);
  const [I, setI] = useState(p0.I);
  const [R, setR] = useState(p0.R); // cm
  const [ang, setAng] = useState(p0.ang); // deg
  const [L, setL] = useState(p0.L); // cm
  const [d, setD] = useState(p0.d); // cm
  const [off, setOff] = useState(p0.off);
  const [N, setN] = useState(p0.N);
  const reset = () => { setMode(p0.mode); setI(p0.I); setR(p0.R); setAng(p0.ang); setL(p0.L); setD(p0.d); setOff(p0.off); setN(p0.N); };
  const H = 300;
  const arc = mode === "arc";
  const phi = (ang * Math.PI) / 180;
  const Barc = arcField(I, R / 100, phi);
  const x1 = (-L / 2 - off) / 100, x2 = (L / 2 - off) / 100;
  const Bseg = segmentField(I, d / 100, x1, x2);
  const Bsum = segmentFieldSum(I, d / 100, x1, x2, N);
  const Binf = wireField(I, d / 100);
  // arc drawing
  const acx = 150, acy = 150, aR = 95;
  const a0 = Math.PI / 2 - phi / 2; // arc symmetric about the top
  const arcPt = (t: number) => [acx + aR * Math.cos(a0 + t * phi), acy - aR * Math.sin(a0 + t * phi)];
  let arcD = "";
  for (let i = 0; i <= 80; i++) { const [x, y] = arcPt(i / 80); arcD += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }
  // segment drawing: wire along y = 210, P above
  const sx = scale(-60, 60, 30, 450);
  const wy = 200;
  const py = wy - Math.min(150, d * 7);
  const gy0 = 290;
  const dens = (x: number) => (d / 100) / Math.pow(x * x + (d / 100) ** 2, 1.5);
  const densMax = dens(0);
  const gyy = (v: number) => gy0 - (v / densMax) * 60;
  return (
    <SimShell
      subject="physics"
      title={arc ? "Biot–Savart: field at the centre of an arc" : "Biot–Savart: a straight segment"}
      onReset={reset}
      visual={arc ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Arc of radius ${fmt(R, 1)} cm spanning ${fmt(ang, 0)} degrees with ${fmt(I, 1)} A. Each element adds the same field at the centre, out of the page. Total ${fmt(Barc * 1e6, 2)} μT.`} className="block h-auto w-full select-none">
          <ArrowDefs id="bs" />
          <path d={arcD} fill="none" stroke="var(--warning)" strokeWidth={5} />
          {ang < 360 && p0.leads && [0, 1].map((e) => {
            const [x, y] = arcPt(e);
            const ux = (x - acx) / aR, uy = (y - acy) / aR;
            return <line key={e} x1={x} y1={y} x2={x + ux * 45} y2={y + uy * 45} stroke="var(--warning)" strokeWidth={5} opacity={0.6} />;
          })}
          {Array.from({ length: N }, (_, i) => {
            const t = (i + 0.5) / N;
            const [x, y] = arcPt(t);
            const a = a0 + t * phi;
            const tx = -Math.sin(a), ty = -Math.cos(a);
            return (
              <g key={i}>
                <line x1={x} y1={y} x2={acx} y2={acy} stroke="var(--line)" strokeWidth={1} />
                <Arrow id="bs" x1={x - tx * 6} y1={y - ty * 6} x2={x + tx * 8} y2={y + ty * 8} color="chem" width={2.5} />
              </g>
            );
          })}
          <PerpSymbol x={acx} y={acy} r={6 + 10 * (ang / 360)} out color="var(--math)" strokeWidth={2.2} />
          <text x={acx} y={acy + 34} fontSize="11" textAnchor="middle" fill="var(--math)">B at centre (out of page)</text>
          {/* stacked contributions */}
          <text x={300} y={26} fontSize="11" fill="var(--muted)">Each element adds an equal dB</text>
          {Array.from({ length: N }, (_, i) => {
            const hgt = 220 * (ang / 360) / N;
            return <rect key={i} x={350} width={50} y={260 - (i + 1) * hgt} height={Math.max(0.5, hgt - 0.6)} fill={i % 2 ? "var(--math)" : "var(--primary)"} opacity={0.7} />;
          })}
          <line x1={340} x2={410} y1={40} y2={40} stroke="var(--muted)" strokeDasharray="4 3" />
          <text x={414} y={44} fontSize="10" fill="var(--muted)">full loop</text>
          <line x1={340} x2={410} y1={260} y2={260} stroke="var(--muted)" />
          <text x={375} y={276} fontSize="11" textAnchor="middle" fill="var(--ink)">{fmt(Barc * 1e6, 1)} μT</text>
          {ang < 360 && <text x={12} y={H - 8} fontSize="11" fill="var(--muted)">Straight leads point at the centre: dℓ ∥ r̂, so dℓ × r̂ = 0 and they add nothing.</text>}
        </svg>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Straight wire from ${fmt(x1 * 100, 1)} to ${fmt(x2 * 100, 1)} cm, point P ${fmt(d, 1)} cm away. Sum of ${N} elements gives ${fmt(Bsum * 1e6, 2)} μT; exact ${fmt(Bseg * 1e6, 2)} μT; infinite wire ${fmt(Binf * 1e6, 2)} μT.`} className="block h-auto w-full select-none">
          <ArrowDefs id="bs" />
          <line x1={sx(-60)} x2={sx(60)} y1={wy} y2={wy} stroke="var(--line)" strokeDasharray="4 4" />
          <line x1={sx(Math.max(-60, x1 * 100))} x2={sx(Math.min(60, x2 * 100))} y1={wy} y2={wy} stroke="var(--warning)" strokeWidth={6} strokeLinecap="round" />
          {Array.from({ length: N }, (_, i) => {
            const x = x1 * 100 + ((i + 0.5) * (L)) / N;
            if (x < -60 || x > 60) return null;
            return (
              <g key={i}>
                <line x1={sx(x)} y1={wy} x2={sx(0)} y2={py} stroke="var(--physics)" strokeWidth={1} opacity={0.4} />
                <circle cx={sx(x)} cy={wy} r={2.6} fill="var(--chem)" />
              </g>
            );
          })}
          <Arrow id="bs" x1={sx(-55)} x2={sx(-40)} y1={wy + 14} y2={wy + 14} color="chem" width={2.5} />
          <text x={sx(-38)} y={wy + 18} fontSize="11" fill="var(--chem)">I</text>
          <line x1={sx(0)} x2={sx(0)} y1={py} y2={wy} stroke="var(--muted)" strokeDasharray="3 3" />
          <text x={sx(0) + 6} y={(py + wy) / 2} fontSize="11" fill="var(--muted)">d</text>
          <PerpSymbol x={sx(0)} y={py} r={9} out color="var(--math)" strokeWidth={2} />
          <text x={sx(0) + 14} y={py - 8} fontSize="12" fill="var(--math)">P</text>
          {/* dB/dx graph */}
          <line x1={sx(-60)} x2={sx(60)} y1={gy0} y2={gy0} stroke="var(--muted)" />
          {Array.from({ length: N }, (_, i) => {
            const xa = x1 * 100 + (i * L) / N, xb = xa + L / N, xm = (xa + xb) / 2;
            const l = Math.max(-60, xa), rr = Math.min(60, xb);
            if (rr <= l) return null;
            return <rect key={i} x={sx(l)} width={Math.max(0.5, sx(rr) - sx(l) - 0.5)} y={gyy(dens(xm / 100))} height={gy0 - gyy(dens(xm / 100))} fill="var(--math)" opacity={0.35} />;
          })}
          <path d={Array.from({ length: 121 }, (_, i) => { const x = -60 + i; return `${i ? "L" : "M"}${sx(x).toFixed(1)},${gyy(dens(x / 100)).toFixed(1)}`; }).join("")} fill="none" stroke="var(--math)" strokeWidth={1.5} />
          <text x={sx(60)} y={gy0 - 50} fontSize="10" textAnchor="end" fill="var(--muted)">dB per length: area = B</text>
          <text x={sx(-60)} y={16} fontSize="10" fill="var(--muted)">view: ±60 cm</text>
        </svg>
      )}
      controls={
        <>
          <Segmented label="Shape" value={mode} options={[{ value: "arc", label: "Arc / loop" }, { value: "segment", label: "Straight segment" }]} onChange={setMode} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Current I" value={I} min={0.5} max={20} step={0.5} unit="A" onChange={setI} />
            <Slider label="Elements shown" value={N} min={2} max={60} step={1} onChange={setN} />
            {arc ? <>
              <Slider label="Radius R" value={R} min={1} max={20} step={0.5} unit="cm" onChange={setR} />
              <Slider label="Arc angle" value={ang} min={10} max={360} step={5} unit="°" onChange={setAng} />
            </> : <>
              <Slider label="Length L" value={L} min={2} max={100} step={1} unit="cm" onChange={setL} />
              <Slider label="Distance d" value={d} min={1} max={20} step={0.5} unit="cm" onChange={setD} />
              <Slider label="P's offset along wire" value={off} min={-50} max={50} step={1} unit="cm" onChange={setOff} />
            </>}
          </div>
        </>
      }
      readouts={arc ? [
        { label: "B = μ₀Iθ/(4πR)", value: `${fmt(Barc * 1e6, 2)} μT`, emphasis: true },
        { label: "Full loop μ₀I/(2R)", value: `${fmt(arcField(I, R / 100, 2 * Math.PI) * 1e6, 2)} μT` },
        { label: "Each element adds", value: `${fmt((Barc / N) * 1e6, 3)} μT` },
        { label: "Fraction of a loop", value: fmt(ang / 360, 3) },
      ] : [
        { label: `Sum of ${N} elements`, value: `${fmt(Bsum * 1e6, 3)} μT` },
        { label: "Exact integral", value: `${fmt(Bseg * 1e6, 3)} μT`, emphasis: true },
        { label: "Infinite wire μ₀I/(2πd)", value: `${fmt(Binf * 1e6, 3)} μT` },
        { label: "Segment / infinite", value: fmt(Bseg / Binf, 3) },
      ]}
      assumptions={arc ? [
        "dB = (μ₀/4π) I dℓ × r̂ / r². At the centre every element is a distance R away and perpendicular to r̂, so each adds μ₀I dℓ/(4πR²) out of the page (current counterclockwise).",
        "Adding them gives μ₀I(Rθ)/(4πR²) = μ₀Iθ/(4πR); θ = 2π gives μ₀I/(2R).",
      ] : [
        "Each element contributes dB = μ₀I d sin-type factor: μ₀I d dx / (4π(x² + d²)^{3/2}), all out of the page at P (current to the right, P above).",
        "Exact result: B = μ₀I/(4πd)(sin θ₂ − sin θ₁). For a very long wire with P near the middle, it approaches μ₀I/(2πd).",
      ]}
    />
  );
}

// ===========================================================================
// 5. Ampère's law: thick wire, solenoid and toroid
// ===========================================================================

/** Thick wire of radius R carrying I uniformly: enclosed current and B at r (metres). */
export function thickWire(I: number, R: number, r: number) {
  const Ienc = r >= R ? I : (I * r * r) / (R * R);
  return { Ienc, B: r > 0 ? (MU0 * Ienc) / (2 * Math.PI * r) : 0 };
}
/** Toroid with N turns between radii a and b: B = μ₀NI/(2πr) inside the core, 0 elsewhere. */
export function toroid(N: number, I: number, a: number, b: number, r: number) {
  const inside = r > a && r < b;
  const Ienc = inside ? N * I : 0;
  return { Ienc, B: inside ? (MU0 * N * I) / (2 * Math.PI * r) : 0 };
}

export function AmpereLoop({ params }: SimProps) {
  const p0 = {
    mode: pickOpt<"wire" | "solenoid" | "toroid">(params, "mode", "wire", ["wire", "solenoid", "toroid"]),
    I: num(params, "current", 10, 0, 20), R: num(params, "radius", 4, 1, 10), r: num(params, "loop", 2, 0, 12),
    n: num(params, "turnsPerMetre", 1000, 100, 5000), N: num(params, "turns", 500, 10, 2000), h: num(params, "height", 1.5, 0, 3),
    a: num(params, "inner", 10, 5, 15), b: num(params, "outer", 15, 8, 25), rt: num(params, "toroidLoop", 12, 0, 30),
  };
  const [mode, setMode] = useState(p0.mode);
  const [I, setI] = useState(p0.I);
  const [R, setR] = useState(p0.R); // mm
  const [r, setr] = useState(p0.r); // mm
  const [n, setn] = useState(p0.n);
  const [N, setNN] = useState(p0.N);
  const [h, setH] = useState(p0.h); // loop top height in units of the solenoid radius
  const [a, setA] = useState(p0.a); // cm
  const [bRaw, setB] = useState(p0.b);
  const [rt, setRt] = useState(p0.rt);
  const b = Math.max(bRaw, a + 2);
  const reset = () => { setMode(p0.mode); setI(p0.I); setR(p0.R); setr(p0.r); setn(p0.n); setNN(p0.N); setH(p0.h); setA(p0.a); setB(p0.b); setRt(p0.rt); };
  const H = 280;
  const cx = 130, cy = 140;
  // graph
  const gx0 = 270, gx1 = 468, gyTop = 40, gyBot = 240;
  let res: { Ienc: number; B: number };
  let curve = "", marker: [number, number] = [0, 0], xmax = 1, Bmax = 1, xUnit = "";
  let picture: React.ReactNode;
  let loopLen = 0; // ∮B·dℓ
  if (mode === "wire") {
    const rmax = 3 * R;
    xmax = rmax; xUnit = "mm";
    res = thickWire(I, R / 1000, r / 1000);
    Bmax = Math.max(thickWire(I, R / 1000, R / 1000).B * 1.15, 1e-9);
    const gx = scale(0, xmax, gx0, gx1), gy = scale(0, Bmax, gyBot, gyTop);
    for (let i = 0; i <= 90; i++) { const rr = (xmax * i) / 90; curve += `${i ? "L" : "M"}${gx(rr).toFixed(1)},${gy(thickWire(I, R / 1000, rr / 1000).B).toFixed(1)}`; }
    marker = [gx(r), gy(res.B)];
    loopLen = res.B * 2 * Math.PI * (r / 1000);
    const pxmm = 105 / rmax;
    const Rp = R * pxmm, rp = r * pxmm;
    const dots: React.ReactNode[] = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const x = (i / 6) * Rp * 0.92, y = (j / 6) * Rp * 0.92;
      if (Math.hypot(x, y) > Rp - 3) continue;
      const inLoop = Math.hypot(x, y) <= rp;
      dots.push(<circle key={`${i}${j}`} cx={cx + x} cy={cy + y} r={1.8} fill={inLoop ? "var(--chem)" : "var(--muted)"} />);
    }
    const bl = Bmax > 0 ? 8 + 30 * (res.B / Bmax) : 0;
    picture = (
      <g>
        <circle cx={cx} cy={cy} r={Rp} fill="var(--warning)" opacity={0.15} stroke="var(--warning)" strokeWidth={2} />
        {rp > 0 && <circle cx={cx} cy={cy} r={Math.min(rp, Rp)} fill="var(--chem)" opacity={0.12} />}
        {dots}
        {rp > 0 && <circle cx={cx} cy={cy} r={rp} fill="none" stroke="var(--math)" strokeWidth={2.2} strokeDasharray="6 4" />}
        {rp > 2 && res.B > 0 && Array.from({ length: 8 }, (_, k) => {
          const t = (k / 8) * 2 * Math.PI, x = cx + rp * Math.cos(t), y = cy - rp * Math.sin(t);
          const ux = -Math.sin(t), uy = -Math.cos(t);
          return <Arrow key={k} id="am" x1={x} y1={y} x2={x + ux * bl} y2={y + uy * bl} color="math" width={2.2} />;
        })}
        <text x={cx} y={H - 8} fontSize="11" textAnchor="middle" fill="var(--muted)">Current out of the page, spread evenly</text>
      </g>
    );
  } else if (mode === "toroid") {
    xmax = 30; xUnit = "cm";
    res = toroid(N, I, a / 100, b / 100, rt / 100);
    Bmax = Math.max(toroid(N, I, a / 100, b / 100, (a + 0.001) / 100).B * 1.15, 1e-9);
    const gx = scale(0, xmax, gx0, gx1), gy = scale(0, Bmax, gyBot, gyTop);
    for (let i = 0; i <= 150; i++) { const rr = (xmax * i) / 150; curve += `${i ? "L" : "M"}${gx(rr).toFixed(1)},${gy(toroid(N, I, a / 100, b / 100, rr / 100).B).toFixed(1)}`; }
    marker = [gx(rt), gy(res.B)];
    loopLen = res.B * 2 * Math.PI * (rt / 100);
    const pxcm = 118 / xmax * 1;
    const ap = a * pxcm, bp = b * pxcm, rp = rt * pxcm;
    const wraps = 24;
    picture = (
      <g>
        <circle cx={cx} cy={cy} r={(ap + bp) / 2} fill="none" stroke="var(--warning)" strokeWidth={bp - ap} opacity={0.2} />
        {Array.from({ length: wraps }, (_, k) => {
          const t = (k / wraps) * 2 * Math.PI;
          return (
            <g key={k}>
              <PerpSymbol x={cx + ap * Math.cos(t)} y={cy - ap * Math.sin(t)} r={3.5} out color="var(--chem)" strokeWidth={1.2} />
              <PerpSymbol x={cx + bp * Math.cos(t)} y={cy - bp * Math.sin(t)} r={3.5} out={false} color="var(--chem)" strokeWidth={1.2} />
            </g>
          );
        })}
        {rp > 0 && <circle cx={cx} cy={cy} r={rp} fill="none" stroke="var(--math)" strokeWidth={2.2} strokeDasharray="6 4" />}
        {rp > 2 && res.B > 0 && Array.from({ length: 8 }, (_, k) => {
          const t = (k / 8) * 2 * Math.PI + 0.2, x = cx + rp * Math.cos(t), y = cy - rp * Math.sin(t);
          return <Arrow key={k} id="am" x1={x} y1={y} x2={x - Math.sin(t) * 18} y2={y - Math.cos(t) * 18} color="math" width={2.2} />;
        })}
        <text x={cx} y={H - 8} fontSize="11" textAnchor="middle" fill="var(--muted)">Top view: windings ⊙ inside, ⊗ outside</text>
      </g>
    );
  } else {
    xmax = 3; xUnit = "× radius";
    const inside = h < 1;
    const ell = 0.1; // m
    const turnsEnclosed = inside ? 0 : n * ell;
    res = { Ienc: turnsEnclosed * I, B: solenoidField(n, I) };
    Bmax = solenoidField(n, I) * 1.2 || 1e-9;
    const gx = scale(0, xmax, gx0, gx1), gy = scale(0, Bmax, gyBot, gyTop);
    curve = `M${gx(0)},${gy(res.B)} L${gx(1)},${gy(res.B)} L${gx(1)},${gy(0)} L${gx(3)},${gy(0)}`;
    marker = [gx(h), gy(h < 1 ? res.B : 0)];
    loopLen = res.B * ell - (inside ? res.B * ell : 0);
    const yAxis = cy + 40, rad = 55;
    const top = yAxis - rad, bot = yAxis + rad;
    const yLoopTop = yAxis - h * rad;
    picture = (
      <g>
        <rect x={20} y={top} width={220} height={bot - top} fill="var(--physics)" opacity={0.06} />
        {Array.from({ length: 14 }, (_, k) => (
          <g key={k}>
            <PerpSymbol x={26 + k * 16} y={top} r={5} out color="var(--chem)" strokeWidth={1.3} />
            <PerpSymbol x={26 + k * 16} y={bot} r={5} out={false} color="var(--chem)" strokeWidth={1.3} />
          </g>
        ))}
        {[yAxis - 25, yAxis + 25].map((y) => <Arrow key={y} id="am" x1={24} x2={236} y1={y} y2={y} color="phys" width={1.4} />)}
        <rect x={90} y={Math.min(yLoopTop, yAxis)} width={80} height={Math.abs(yAxis - yLoopTop)} fill="none" stroke="var(--math)" strokeWidth={2.4} strokeDasharray="6 4" />
        <text x={130} y={Math.min(yLoopTop, yAxis) - 6} fontSize="11" textAnchor="middle" fill="var(--math)">loop, ℓ = 10 cm</text>
        <text x={130} y={H - 6} fontSize="11" textAnchor="middle" fill="var(--muted)">Side cut: ⊙ on top, ⊗ below; B inside points right</text>
      </g>
    );
  }
  return (
    <SimShell
      subject="physics"
      title="Ampère's law"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mode}: Amperian loop encloses ${fmt(res.Ienc, 2)} A. B on the loop ${sci(res.B)} T.`} className="block h-auto w-full select-none">
          <ArrowDefs id="am" />
          {picture}
          <text x={gx0} y={26} fontSize="11" fill="var(--muted)">{mode === "solenoid" ? "B vs distance from axis" : "B vs r"}</text>
          <line x1={gx0} x2={gx1} y1={gyBot} y2={gyBot} stroke="var(--muted)" />
          <line x1={gx0} x2={gx0} y1={gyTop - 4} y2={gyBot} stroke="var(--muted)" />
          <path d={curve} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          <circle cx={marker[0]} cy={marker[1]} r={5} fill="var(--chem)" />
          <text x={gx0} y={gyBot + 14} fontSize="10" fill="var(--muted)">0</text>
          <text x={gx1} y={gyBot + 14} fontSize="10" textAnchor="end" fill="var(--muted)">{fmt(xmax, 0)} {xUnit}</text>
          {mode === "wire" && <text x={scale(0, xmax, gx0, gx1)(R)} y={gyBot + 14} fontSize="10" textAnchor="middle" fill="var(--warning)">R</text>}
          {mode === "toroid" && <>
            <text x={scale(0, xmax, gx0, gx1)(a)} y={gyBot + 14} fontSize="10" textAnchor="middle" fill="var(--warning)">a</text>
            <text x={scale(0, xmax, gx0, gx1)(b)} y={gyBot + 14} fontSize="10" textAnchor="middle" fill="var(--warning)">b</text>
          </>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Current distribution" value={mode} options={[{ value: "wire", label: "Thick wire" }, { value: "solenoid", label: "Solenoid" }, { value: "toroid", label: "Toroid" }]} onChange={setMode} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Current I" value={I} min={0} max={20} step={0.5} unit="A" onChange={setI} />
            {mode === "wire" && <>
              <Slider label="Wire radius R" value={R} min={1} max={10} step={0.5} unit="mm" onChange={(v) => { setR(v); setr(Math.min(r, 3 * v)); }} />
              <Slider label="Loop radius r" value={Math.min(r, 3 * R)} min={0} max={3 * R} step={0.1} unit="mm" onChange={setr} />
            </>}
            {mode === "solenoid" && <>
              <Slider label="Turns per metre n" value={n} min={100} max={5000} step={100} onChange={setn} />
              <Slider label="Loop's top edge" value={h} min={0} max={3} step={0.05} format={(v) => `${fmt(v, 2)} × radius`} onChange={setH} />
            </>}
            {mode === "toroid" && <>
              <Slider label="Turns N" value={N} min={10} max={2000} step={10} onChange={setNN} />
              <Slider label="Inner radius a" value={a} min={5} max={15} step={0.5} unit="cm" onChange={setA} />
              <Slider label="Outer radius b" value={b} min={8} max={25} step={0.5} unit="cm" onChange={(v) => setB(Math.max(v, a + 2))} />
              <Slider label="Loop radius r" value={rt} min={0} max={30} step={0.5} unit="cm" onChange={setRt} />
            </>}
          </div>
        </>
      }
      readouts={[
        { label: "Enclosed current I_enc", value: `${fmt(res.Ienc, 3)} A` },
        { label: "μ₀ I_enc", value: `${sci(MU0 * res.Ienc)} T·m` },
        { label: "∮B·dℓ around the loop", value: `${sci(loopLen)} T·m` },
        { label: mode === "solenoid" ? "B inside = μ₀nI" : "B on the loop", value: mode === "wire" && r === 0 ? "0 T (at the centre)" : `${sci(res.B)} T`, emphasis: true },
        ...(mode === "wire" ? [{ label: r < R ? "Inside: B = μ₀Ir/(2πR²)" : "Outside: B = μ₀I/(2πr)", value: `${fmt(res.B * 1e3, 3)} mT` }] : []),
      ]}
      assumptions={mode === "wire" ? [
        "Long straight wire with current spread uniformly over its cross-section. By symmetry B is tangent to circles and constant on each, so ∮B·dℓ = B·2πr = μ₀I_enc.",
        "Inside, I_enc = I r²/R², so B grows linearly; outside, all of I is enclosed and B falls as 1/r.",
      ] : mode === "solenoid" ? [
        "Ideal long solenoid: B is uniform inside, zero outside, and parallel to the axis. The rectangular loop's bottom edge runs along the axis.",
        "If the top edge is outside, the loop encloses nℓ turns: Bℓ = μ₀nℓI gives B = μ₀nI. If both edges are inside, nothing is enclosed and the two edges' contributions cancel. The sides contribute nothing (B ⊥ dℓ or B = 0).",
      ] : [
        "Ideal toroid with N closely spaced turns. Inside the core the loop encloses NI (the inner wires); inside the hole or outside the toroid the enclosed current is 0 (outside, NI up and NI down cancel).",
        "So B = μ₀NI/(2πr) only within the windings, and it is not uniform: stronger near the inner edge.",
      ]}
    />
  );
}
