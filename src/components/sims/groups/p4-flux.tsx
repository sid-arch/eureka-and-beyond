// Group p4 flux and induction simulations: flux through a tilted surface (electric or
// magnetic), counting field lines through a closed surface (Gauss's law), flux of a long
// wire's field through a rectangle, and a rod sliding on rails (motional emf and braking).

import { useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { Arrow, ArrowDefs, EPS0, MU0, PlayButton, W, pickOpt, sci } from "./p4-common";

// ===========================================================================
// 1. Flux through a flat surface at an angle: Φ = FA cos θ
// ===========================================================================

/** Flux of a uniform field F through area A whose normal makes θ degrees with the field. */
export const tiltFlux = (F: number, A: number, thetaDeg: number) => F * A * Math.cos((thetaDeg * Math.PI) / 180);

export function FluxTilt({ params }: SimProps) {
  const kind = pickOpt<"electric" | "magnetic">(params, "kind", "magnetic", ["electric", "magnetic"]);
  const mag = kind === "magnetic";
  const p0 = { F: num(params, "field", mag ? 0.4 : 500, mag ? 0.05 : 50, mag ? 2 : 1000), A: num(params, "area", mag ? 0.05 : 0.02, 0.01, 0.1), th: num(params, "angle", mag ? 60 : 30, 0, 360) };
  const [F, setF] = useState(p0.F);
  const [A, setA] = useState(p0.A);
  const [th, setTh] = useState(p0.th);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  useAnimation(running, (dt) => setTh((t) => (t + dt * 45) % 360));
  const phi = tiltFlux(F, A, th);
  const H = 270;
  const cx = 150, cy = 135;
  const hl = 300 * Math.sqrt(A);
  const r = (th * Math.PI) / 180;
  const nx = Math.cos(r), ny = -Math.sin(r);
  const sx = -ny, sy = nx; // along the surface
  const ext = Math.abs(hl * Math.cos(r));
  const ys: number[] = [];
  for (let y = 22; y <= 248; y += 13) ys.push(y);
  const gx = scale(0, 360, 300, 468), gy = scale(-1, 1, 230, 60);
  let curve = "";
  for (let a = 0; a <= 360; a += 6) curve += `${a ? "L" : "M"}${gx(a).toFixed(1)},${gy(Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
  const sym = mag ? "B" : "E";
  const unitF = mag ? "T" : "N/C";
  const unitPhi = mag ? "Wb" : "N·m²/C";
  const crossing = ys.filter((y) => Math.abs(y - cy) <= ext);
  return (
    <SimShell
      subject="physics"
      title={mag ? "Magnetic flux through a tilted loop" : "Electric flux through a tilted surface"}
      onReset={() => { setF(p0.F); setA(p0.A); setTh(p0.th); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Uniform ${sym} = ${fmt(F, 2)} ${unitF} to the right through a ${fmt(A, 3)} m² ${mag ? "loop" : "surface"} seen edge-on, normal at ${fmt(th, 0)} degrees to the field. ${crossing.length} drawn lines cross it. Flux ${fmt(phi, 4)} ${unitPhi}.`} className="block h-auto w-full select-none">
          <ArrowDefs id="ft" />
          {ys.map((y) => <Arrow key={y} id="ft" x1={14} x2={286} y1={y} y2={y} color={Math.abs(y - cy) <= ext ? "phys" : "muted"} width={Math.abs(y - cy) <= ext ? 2 : 1} />)}
          <rect x={cx - 2} y={cy - ext} width={4} height={2 * ext} fill="var(--chem)" opacity={0.25} />
          <line x1={cx - sx * hl} y1={cy - sy * hl} x2={cx + sx * hl} y2={cy + sy * hl} stroke="var(--warning)" strokeWidth={7} strokeLinecap="round" />
          <Arrow id="ft" x1={cx} y1={cy} x2={cx + nx * 60} y2={cy + ny * 60} color="math" width={3.5} />
          <text x={cx + nx * 70} y={cy + ny * 70 + 4} fontSize="13" fontWeight="700" textAnchor="middle" fill="var(--math)">n̂</text>
          <path d={`M${cx + 26},${cy} A26,26 0 ${th % 360 > 180 ? 1 : 0},0 ${cx + 26 * nx},${cy + 26 * ny}`} fill="none" stroke="var(--ink)" strokeWidth={1.2} />
          <text x={cx + 30} y={cy + 16} fontSize="11" fill="var(--ink)">θ</text>
          <text x={14} y={H - 6} fontSize="11" fill="var(--muted)">Edge-on view · {crossing.length} lines cross</text>
          <text x={300} y={34} fontSize="11" fill="var(--muted)">Φ/({sym}A) = cos θ</text>
          <line x1={300} x2={468} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={300} x2={300} y1={50} y2={240} stroke="var(--muted)" />
          <path d={curve} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          <circle cx={gx(th)} cy={gy(Math.cos(r))} r={5} fill="var(--chem)" />
          {[0, 90, 180, 270, 360].map((a) => <text key={a} x={gx(a)} y={250} fontSize="10" textAnchor="middle" fill="var(--muted)">{a}°</text>)}
          <text x={296} y={gy(1) + 4} fontSize="10" textAnchor="end" fill="var(--muted)">1</text>
          <text x={296} y={gy(-1) + 4} fontSize="10" textAnchor="end" fill="var(--muted)">−1</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label={`Field ${sym}`} value={F} min={mag ? 0.05 : 50} max={mag ? 2 : 1000} step={mag ? 0.05 : 10} unit={unitF} onChange={setF} />
            <Slider label="Area A" value={A} min={0.01} max={0.1} step={0.005} unit="m²" onChange={setA} />
          </div>
          <Slider label="Angle θ between normal and field" value={Math.round(th)} min={0} max={360} step={5} unit="°" onChange={(v) => { setTh(v); setRunning(false); }} />
          {!reduce && <PlayButton running={running} done={false} label={mag ? "Spin the loop" : "Spin the surface"} onToggle={() => setRunning((x) => !x)} onRestart={() => undefined} />}
        </>
      }
      readouts={[
        { label: `Flux Φ = ${sym}A cos θ`, value: `${fmt(phi, 4)} ${unitPhi}`, emphasis: true },
        { label: "Effective area A cos θ", value: `${fmt(A * Math.cos(r), 4)} m²` },
        { label: "cos θ", value: fmt(Math.cos(r), 3) },
        { label: "Maximum (θ = 0)", value: `${fmt(F * A, 4)} ${unitPhi}` },
      ]}
      assumptions={[
        `Uniform ${mag ? "magnetic" : "electric"} field and a flat ${mag ? "loop" : "surface"} seen edge-on. θ is measured from the surface's normal (n̂), not from its plane.`,
        "Flux counts field lines through the surface: only the area facing the field, A cos θ, matters. Past 90° the field goes through the back face, so the flux is negative.",
        ...(mag ? ["A spinning loop has changing flux, which is how generators make an emf (ε = −dΦ/dt)."] : []),
      ]}
    />
  );
}

// ===========================================================================
// 2. Field lines through a closed surface (Gauss's law)
// ===========================================================================

const LINES_PER_UC = 8;
/** Count field-line crossings of a circle (centre c, radius R) for a point charge at p: out minus in. */
export function lineCrossings(px: number, py: number, q: number, cx: number, cy: number, R: number) {
  const n = Math.round(Math.abs(q) * LINES_PER_UC);
  const sgn = Math.sign(q);
  const pts: { x: number; y: number; out: boolean }[] = [];
  let net = 0;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI + 0.13;
    const ux = Math.cos(a), uy = Math.sin(a);
    const fx = px - cx, fy = py - cy;
    const bq = fx * ux + fy * uy, cq = fx * fx + fy * fy - R * R;
    const disc = bq * bq - cq;
    if (disc < 0) continue;
    for (const t of [-bq - Math.sqrt(disc), -bq + Math.sqrt(disc)]) {
      if (t <= 1e-9) continue;
      const x = px + t * ux, y = py + t * uy;
      const outward = (x - cx) * ux + (y - cy) * uy > 0;
      const out = sgn > 0 ? outward : !outward; // field points toward a negative charge
      net += out ? 1 : -1;
      pts.push({ x, y, out });
    }
  }
  return { n, net, pts };
}

export function GaussCount({ params }: SimProps) {
  const p0 = { q1: num(params, "q1", 2, -3, 3), x1: num(params, "x1", 150, 30, 290), y1: num(params, "y1", 135, 30, 240), q2: num(params, "q2", 0, -3, 3), x2: num(params, "x2", 260, 30, 290), y2: num(params, "y2", 70, 30, 240), R: num(params, "radius", 70, 30, 110) };
  const [q1, setQ1] = useState(p0.q1);
  const [x1, setX1] = useState(p0.x1);
  const [y1, setY1] = useState(p0.y1);
  const [q2, setQ2] = useState(p0.q2);
  const [x2, setX2] = useState(p0.x2);
  const [y2, setY2] = useState(p0.y2);
  const [R, setR] = useState(p0.R);
  const cx = 150, cy = 135;
  const H = 270;
  const charges = [{ q: q1, x: x1, y: y1 }, { q: q2, x: x2, y: y2 }].filter((c) => c.q !== 0);
  const res = charges.map((c) => ({ ...c, ...lineCrossings(c.x, c.y, c.q, cx, cy, R), inside: Math.hypot(c.x - cx, c.y - cy) < R }));
  const qenc = res.filter((c) => c.inside).reduce((a, c) => a + c.q, 0);
  const net = res.reduce((a, c) => a + c.net, 0);
  const outs = res.reduce((a, c) => a + c.pts.filter((p) => p.out).length, 0);
  const ins = res.reduce((a, c) => a + c.pts.filter((p) => !p.out).length, 0);
  const flux = (qenc * 1e-6) / EPS0;
  const ray = (c: { x: number; y: number }, a: number) => {
    const ux = Math.cos(a), uy = Math.sin(a);
    const ts = [ux > 0 ? (300 - c.x) / ux : ux < 0 ? (0 - c.x) / ux : Infinity, uy > 0 ? (H - c.y) / uy : uy < 0 ? (0 - c.y) / uy : Infinity];
    const t = Math.min(...ts);
    return [c.x + ux * t, c.y + uy * t];
  };
  return (
    <SimShell
      subject="physics"
      title="Flux through a closed surface"
      onReset={() => { setQ1(p0.q1); setX1(p0.x1); setY1(p0.y1); setQ2(p0.q2); setX2(p0.x2); setY2(p0.y2); setR(p0.R); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Closed surface of radius ${R} px. Enclosed charge ${fmt(qenc, 1)} μC. Lines out ${outs}, in ${ins}, net ${net}. Flux ${sci(flux)} N·m²/C.`} className="block h-auto w-full select-none">
          <ArrowDefs id="gc" />
          <rect x={0} y={0} width={300} height={H} fill="none" stroke="var(--line)" />
          {res.map((c, i) => Array.from({ length: c.n }, (_, k) => {
            const a = (k / c.n) * 2 * Math.PI + 0.13;
            const [ex, ey] = ray(c, a);
            const mx = c.x + (ex - c.x) * 0.82, my = c.y + (ey - c.y) * 0.82;
            const dir = c.q > 0 ? 1 : -1;
            return (
              <g key={`${i}-${k}`}>
                <line x1={c.x} y1={c.y} x2={ex} y2={ey} stroke="var(--physics)" strokeWidth={1.1} opacity={0.55} />
                <Arrow id="gc" x1={mx - dir * Math.cos(a) * 5} y1={my - dir * Math.sin(a) * 5} x2={mx + dir * Math.cos(a) * 5} y2={my + dir * Math.sin(a) * 5} color="phys" width={1.2} />
              </g>
            );
          }))}
          <circle cx={cx} cy={cy} r={R} fill="var(--math)" fillOpacity={0.06} stroke="var(--math)" strokeWidth={2.5} strokeDasharray="7 4" />
          {res.map((c, i) => c.pts.map((p, k) => <circle key={`p${i}-${k}`} cx={p.x} cy={p.y} r={3.6} fill={p.out ? "var(--success)" : "var(--chem)"} />))}
          {res.map((c, i) => (
            <g key={`c${i}`}>
              <circle cx={c.x} cy={c.y} r={11} fill={c.q > 0 ? "var(--danger)" : "var(--primary)"} />
              <text x={c.x} y={c.y + 4} fontSize="11" fontWeight="700" textAnchor="middle" fill="#fff">{c.q > 0 ? "+" : "−"}</text>
            </g>
          ))}
          <circle cx={316} cy={40} r={5} fill="var(--success)" /><text x={326} y={44} fontSize="12" fill="var(--ink)">line leaves: {outs}</text>
          <circle cx={316} cy={64} r={5} fill="var(--chem)" /><text x={326} y={68} fontSize="12" fill="var(--ink)">line enters: {ins}</text>
          <text x={310} y={96} fontSize="12" fontWeight="700" fill="var(--ink)">net out: {net}</text>
          <text x={310} y={120} fontSize="11" fill="var(--muted)">{LINES_PER_UC} lines per μC</text>
          <text x={310} y={144} fontSize="11" fill="var(--muted)">enclosed: {fmt(qenc, 1)} μC</text>
          <text x={310} y={160} fontSize="11" fill="var(--muted)">→ {fmt(qenc * LINES_PER_UC, 0)} net lines</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-3 gap-3">
            <Slider label="q₁" value={q1} min={-3} max={3} step={0.5} unit="μC" onChange={setQ1} />
            <Slider label="q₁ x" value={x1} min={30} max={290} step={5} onChange={setX1} />
            <Slider label="q₁ y" value={y1} min={30} max={240} step={5} onChange={setY1} />
            <Slider label="q₂" value={q2} min={-3} max={3} step={0.5} unit="μC" onChange={setQ2} />
            <Slider label="q₂ x" value={x2} min={30} max={290} step={5} onChange={setX2} />
            <Slider label="q₂ y" value={y2} min={30} max={240} step={5} onChange={setY2} />
          </div>
          <Slider label="Surface radius" value={R} min={30} max={110} step={5} unit="px" onChange={setR} />
        </>
      }
      readouts={[
        { label: "Enclosed charge", value: `${fmt(qenc, 1)} μC` },
        { label: "Lines out − lines in", value: String(net) },
        { label: "Net flux Φ = q_enc/ε₀", value: `${sci(flux)} N·m²/C`, emphasis: true },
        { label: "Charge outside contributes", value: "0" },
      ]}
      assumptions={[
        "A 2-D slice of a closed spherical surface. Each charge's field lines are drawn as if it were alone (fields add, so fluxes add). Positions are in screen units.",
        "A line from a charge inside crosses the surface once; a line from a charge outside either misses or goes in and comes back out, so it adds nothing to the net flux.",
        "Gauss's law: Φ = ∮E·dA = q_enc/ε₀, whatever the surface's size or shape.",
      ]}
    />
  );
}

// ===========================================================================
// 3. Flux of a long wire's field through a rectangular loop
// ===========================================================================

/** Exact flux (Wb) through a loop of height h beside a long wire, from x = d to d + w (metres). */
export const wireLoopFlux = (I: number, h: number, d: number, w: number) => ((MU0 * I * h) / (2 * Math.PI)) * Math.log((d + w) / d);
/** Strip sum with N strips (midpoint), Σ B(x) h dx. */
export function wireLoopFluxSum(I: number, h: number, d: number, w: number, N: number) {
  const dx = w / N;
  let s = 0;
  for (let i = 0; i < N; i++) { const x = d + (i + 0.5) * dx; s += ((MU0 * I) / (2 * Math.PI * x)) * h * dx; }
  return s;
}

export function WireLoopFlux({ params }: SimProps) {
  const p0 = { I: num(params, "current", 10, 1, 50), d: num(params, "near", 0.05, 0.01, 0.2), w: num(params, "width", 0.1, 0.02, 0.2), h: num(params, "height", 0.2, 0.05, 0.3), N: Math.round(num(params, "strips", 5, 1, 40)) };
  const [I, setI] = useState(p0.I);
  const [d, setD] = useState(p0.d);
  const [w, setW] = useState(p0.w);
  const [h, setH] = useState(p0.h);
  const [N, setN] = useState(p0.N);
  const exact = wireLoopFlux(I, h, d, w);
  const sum = wireLoopFluxSum(I, h, d, w, N);
  const uniformGuess = ((MU0 * I) / (2 * Math.PI * (d + w / 2))) * h * w;
  const H = 260;
  const px = scale(0, 0.42, 30, 300);
  const ppm = px(1) - px(0);
  const top = 20, hp = h * ppm;
  const Bat = (x: number) => (MU0 * I) / (2 * Math.PI * x);
  const Bref = Bat(0.01);
  const gx = scale(0, 0.42, 320, 470), gy = scale(0, Bat(0.01), 230, 40);
  let curve = "";
  for (let i = 0; i <= 80; i++) { const x = 0.01 + (0.41 * i) / 80; curve += `${i ? "L" : "M"}${gx(x).toFixed(1)},${gy(Bat(x)).toFixed(1)}`; }
  const dx = w / N;
  return (
    <SimShell
      subject="physics"
      title="Flux of a non-uniform field"
      onReset={() => { setI(p0.I); setD(p0.d); setW(p0.w); setH(p0.h); setN(p0.N); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Long wire with ${fmt(I, 0)} A; rectangle ${fmt(h, 2)} m tall from ${fmt(d, 2)} to ${fmt(d + w, 2)} m. Exact flux ${sci(exact)} Wb; ${N}-strip sum ${sci(sum)} Wb.`} className="block h-auto w-full select-none">
          <ArrowDefs id="wl" />
          <line x1={px(0)} x2={px(0)} y1={8} y2={H - 8} stroke="var(--warning)" strokeWidth={5} />
          <Arrow id="wl" x1={px(0) - 12} x2={px(0) - 12} y1={130} y2={90} color="chem" width={2.5} />
          <text x={px(0) - 16} y={86} fontSize="12" textAnchor="end" fill="var(--chem)">I</text>
          {Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => {
            const x = 0.03 + i * 0.055, y = 26 + j * 34;
            const s = 3 + 7 * Math.sqrt(Bat(x) / Bref);
            return <path key={`${i}${j}`} d={`M${px(x) - s / 2},${y - s / 2} l${s},${s} M${px(x) - s / 2},${y + s / 2} l${s},${-s}`} stroke="var(--physics)" strokeWidth={1.3} opacity={0.6} />;
          }))}
          {Array.from({ length: N }, (_, i) => {
            const xm = d + (i + 0.5) * dx;
            return <rect key={i} x={px(d + i * dx)} y={top} width={Math.max(0.5, dx * ppm - 0.8)} height={hp} fill="var(--math)" opacity={0.08 + 0.5 * (Bat(xm) / Bat(d))} />;
          })}
          <rect x={px(d)} y={top} width={w * ppm} height={hp} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
          <text x={px(d)} y={top + hp + 14} fontSize="10" textAnchor="middle" fill="var(--muted)">{fmt(d, 2)}</text>
          <text x={px(d + w)} y={top + hp + 14} fontSize="10" textAnchor="middle" fill="var(--muted)">{fmt(d + w, 2)} m</text>
          <text x={320} y={26} fontSize="11" fill="var(--muted)">B(x) = μ₀I/(2πx), into page</text>
          <line x1={320} x2={470} y1={230} y2={230} stroke="var(--muted)" />
          <line x1={320} x2={320} y1={36} y2={230} stroke="var(--muted)" />
          {Array.from({ length: N }, (_, i) => { const xm = d + (i + 0.5) * dx; return <rect key={i} x={gx(d + i * dx)} y={gy(Bat(xm))} width={Math.max(0.5, gx(d + (i + 1) * dx) - gx(d + i * dx) - 0.5)} height={230 - gy(Bat(xm))} fill="var(--math)" opacity={0.4} />; })}
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <text x={470} y={244} fontSize="10" textAnchor="end" fill="var(--muted)">x (m)</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Current I" value={I} min={1} max={50} step={1} unit="A" onChange={setI} />
            <Slider label="Strips" value={N} min={1} max={40} step={1} onChange={setN} />
            <Slider label="Near edge d" value={d} min={0.01} max={0.2} step={0.01} unit="m" onChange={setD} />
            <Slider label="Width w" value={w} min={0.02} max={0.2} step={0.01} unit="m" onChange={setW} />
            <Slider label="Height h" value={h} min={0.05} max={0.3} step={0.01} unit="m" onChange={setH} />
          </div>
        </>
      }
      readouts={[
        { label: "Exact Φ = (μ₀Ih/2π) ln((d+w)/d)", value: `${sci(exact)} Wb`, emphasis: true },
        { label: `Sum of ${N} strips Σ B h dx`, value: `${sci(sum)} Wb` },
        { label: "Error of the strip sum", value: `${fmt((Math.abs(sum - exact) / exact) * 100, 2)}%` },
        { label: "B at the centre × area", value: `${sci(uniformGuess)} Wb` },
      ]}
      assumptions={[
        "Long straight wire in the plane of the loop; B points into the page on this side and falls as 1/x, so it is constant only along thin strips parallel to the wire.",
        "Each strip has flux B(x)·h·dx; the integral gives the logarithm. With more strips the sum approaches the exact value.",
        "Gauss's law for magnetism: field lines have no ends, so the net flux through any closed surface is zero; the flux here is through an open surface (the loop).",
      ]}
    />
  );
}

// ===========================================================================
// 4. Rod on rails: motional emf, induced current and magnetic braking
// ===========================================================================

export type RailMode = "steady" | "coast" | "pull";
/** Velocity and position of the rod at time t. τ = mR/(B²L²); terminal velocity FR/(B²L²). */
export function railMotion(mode: RailMode, B: number, L: number, R: number, m: number, v0: number, F: number, t: number) {
  const k = (B * B * L * L) / R;
  const tau = m / k;
  const vT = F / k;
  if (mode === "steady") return { v: v0, x: v0 * t, tau, vT: v0 };
  const e = Math.exp(-t / tau);
  if (mode === "coast") return { v: v0 * e, x: v0 * tau * (1 - e), tau, vT: 0 };
  return { v: vT + (v0 - vT) * e, x: vT * t + (v0 - vT) * tau * (1 - e), tau, vT };
}

export function RailRod({ params }: SimProps) {
  const p0 = {
    mode: pickOpt<RailMode>(params, "mode", "coast", ["steady", "coast", "pull"]),
    B: num(params, "field", 0.8, 0.1, 1.5), L: num(params, "length", 0.5, 0.1, 1), R: num(params, "resistance", 2, 0.5, 10),
    m: num(params, "mass", 0.1, 0.05, 1), v0: num(params, "v0", 4, 0, 6), F: num(params, "force", 0.2, 0, 1),
  };
  const [mode, setMode] = useState(p0.mode);
  const [B, setB] = useState(p0.B);
  const [L, setL] = useState(p0.L);
  const [R, setR] = useState(p0.R);
  const [m, setM] = useState(p0.m);
  const [v0, setV0] = useState(p0.v0);
  const [F, setF] = useState(p0.F);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const s = railMotion(mode, B, L, R, m, v0, F, t);
  const tEnd = mode === "steady" ? 6 : Math.min(30, 5 * s.tau);
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= tEnd) { setRunning(false); return tEnd; } return n; }));
  const emf = B * L * s.v, I = emf / R, Fm = B * I * L;
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setT(0); setRunning(false); };
  const H = 300;
  const ppm = 100;
  const cam = Math.max(0, s.x * ppm - 280);
  const xr = 100 + s.x * ppm - cam;
  const Lp = 40 + L * 100;
  const yT = 30, yB = yT + Lp;
  const resX = 40 - cam;
  // v(t) graph
  const vmax = Math.max(v0, s.vT, 0.5) * 1.1;
  const gx = scale(0, tEnd, 60, 460), gy = scale(0, vmax, 288, 196);
  let curve = "";
  for (let i = 0; i <= 80; i++) { const tt = (tEnd * i) / 80; curve += `${i ? "L" : "M"}${gx(tt).toFixed(1)},${gy(railMotion(mode, B, L, R, m, v0, F, tt).v).toFixed(1)}`; }
  const ticks: number[] = [];
  for (let k = Math.floor(cam / 50); k * 50 - cam < W; k++) ticks.push(k);
  const reset = () => { setMode(p0.mode); setB(p0.B); setL(p0.L); setR(p0.R); setM(p0.m); setV0(p0.v0); setF(p0.F); setT(0); setRunning(false); };
  return (
    <SimShell
      subject="physics"
      title="Sliding rod: motional emf and magnetic braking"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Rod ${fmt(L, 2)} m long on rails in ${fmt(B, 2)} T into the page, moving at ${fmt(s.v, 2)} m/s at t = ${fmt(t, 2)} s. emf ${fmt(emf, 3)} V, current ${fmt(I, 3)} A counterclockwise, magnetic force ${fmt(Fm, 3)} N opposing the motion.`} className="block h-auto w-full touch-none select-none">
          <ArrowDefs id="rr" />
          <rect x={Math.max(0, resX + 10)} y={yT} width={Math.max(0, xr - Math.max(0, resX + 10))} height={Lp} fill="var(--physics)" opacity={0.1} />
          {Array.from({ length: 9 }, (_, i) => Array.from({ length: Math.max(2, Math.round(Lp / 30)) }, (_, j) => (
            <text key={`${i}-${j}`} x={30 + i * 52} y={yT + 18 + j * 28} fontSize="12" textAnchor="middle" fill="var(--physics)" opacity={0.6}>×</text>
          )))}
          <line x1={0} x2={W} y1={yT} y2={yT} stroke="var(--muted)" strokeWidth={4} />
          <line x1={0} x2={W} y1={yB} y2={yB} stroke="var(--muted)" strokeWidth={4} />
          {ticks.map((k) => <text key={k} x={100 + k * 50 - cam} y={yB + 16} fontSize="10" textAnchor="middle" fill="var(--muted)">{fmt(k * 0.5, 1)}</text>)}
          {resX > -30 && (
            <g>
              <rect x={resX - 6} y={yT} width={12} height={Lp} fill="var(--canvas)" />
              <polyline points={Array.from({ length: 9 }, (_, i) => `${resX + (i === 0 || i === 8 ? 0 : i % 2 ? 6 : -6)},${yT + (i * Lp) / 8}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2.2} />
              <text x={resX + 12} y={yT + Lp / 2 + 4} fontSize="11" fill="var(--ink)">R</text>
            </g>
          )}
          {resX <= -30 && <text x={6} y={yT + Lp / 2 + 4} fontSize="11" fill="var(--muted)">← R</text>}
          <rect x={xr - 5} y={yT - 8} width={10} height={Lp + 16} rx={3} fill="var(--warning)" />
          {Math.abs(I) > 1e-6 && <Arrow id="rr" x1={xr + 14} x2={xr + 14} y1={yB - 10} y2={yT + 10} color="chem" width={2.5} />}
          {Math.abs(I) > 1e-6 && <text x={xr + 20} y={yT + Lp / 2} fontSize="11" fill="var(--chem)">I</text>}
          {Fm > 1e-6 && <Arrow id="rr" x1={xr - 8} x2={xr - 8 - Math.min(90, 10 + Fm * 120)} y1={yT + Lp / 2 - 10} y2={yT + Lp / 2 - 10} color="danger" width={3} />}
          {mode === "pull" && F > 0 && <Arrow id="rr" x1={xr + 8} x2={xr + 8 + Math.min(90, 10 + F * 120)} y1={yT + Lp / 2 + 12} y2={yT + Lp / 2 + 12} color="success" width={3} />}
          <text x={W - 6} y={yT - 12} fontSize="11" textAnchor="end" fill="var(--muted)">B into page · red: magnetic drag{mode === "pull" ? " · green: applied force" : ""}</text>
          {/* v(t) graph */}
          <line x1={60} x2={460} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={60} x2={60} y1={190} y2={gy(0)} stroke="var(--muted)" />
          <path d={curve} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          {mode === "pull" && <line x1={60} x2={460} y1={gy(s.vT)} y2={gy(s.vT)} stroke="var(--success)" strokeDasharray="5 4" />}
          <circle cx={gx(t)} cy={gy(s.v)} r={5} fill="var(--chem)" />
          <text x={54} y={gy(vmax / 1.1) + 4} fontSize="10" textAnchor="end" fill="var(--muted)">{fmt(vmax / 1.1, 1)}</text>
          <text x={54} y={gy(0) + 4} fontSize="10" textAnchor="end" fill="var(--muted)">0</text>
          <text x={64} y={200} fontSize="10" fill="var(--muted)">v (m/s)</text>
          <text x={460} y={gy(0) - 4} fontSize="10" textAnchor="end" fill="var(--muted)">t: 0–{fmt(tEnd, 1)} s</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Motion" value={mode} options={[{ value: "steady", label: "Constant speed" }, { value: "coast", label: "Coast" }, { value: "pull", label: "Constant pull" }]} onChange={change(setMode)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Field B" value={B} min={0.1} max={1.5} step={0.05} unit="T" onChange={change(setB)} />
            <Slider label="Rod length L" value={L} min={0.1} max={1} step={0.05} unit="m" onChange={change(setL)} />
            <Slider label="Resistance R" value={R} min={0.5} max={10} step={0.5} unit="Ω" onChange={change(setR)} />
            <Slider label={mode === "steady" ? "Speed v" : "Starting speed v₀"} value={v0} min={0} max={6} step={0.5} unit="m/s" onChange={change(setV0)} />
            {mode !== "steady" && <Slider label="Mass m" value={m} min={0.05} max={1} step={0.05} unit="kg" onChange={change(setM)} />}
            {mode === "pull" && <Slider label="Applied force F" value={F} min={0} max={1} step={0.05} unit="N" onChange={change(setF)} />}
          </div>
          <Slider label="Time" value={t} min={0} max={Math.round(tEnd * 100) / 100} step={0.01} unit="s" onChange={(v) => { setT(v); setRunning(false); }} />
          <PlayButton running={running} done={t >= tEnd} onToggle={() => { if (reduce) { setT(tEnd); return; } setRunning((x) => !x); }} onRestart={() => { setT(0); if (reduce) setT(tEnd); else setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Speed v", value: `${fmt(s.v, 3)} m/s`, emphasis: true },
        { label: "emf ε = BLv", value: `${fmt(emf, 3)} V` },
        { label: "Current I = ε/R", value: `${fmt(I, 3)} A` },
        { label: "Drag F = B²L²v/R", value: `${fmt(Fm, 4)} N` },
        { label: "Power I²R", value: `${fmt(I * I * R, 4)} W` },
        mode === "pull" ? { label: "Terminal v = FR/(B²L²)", value: `${fmt(s.vT, 3)} m/s` } : mode === "coast" ? { label: "Time constant τ = mR/(B²L²)", value: `${fmt(s.tau, 3)} s` } : { label: "Force needed to keep v", value: `${fmt(Fm, 4)} N` },
      ]}
      assumptions={[
        "Frictionless rails of negligible resistance joined by a resistor R; uniform B into the page. The circuit's area grows as the rod moves right, so the flux grows and ε = BLv.",
        "Lenz's law: the induced current runs counterclockwise (up through the rod), and the force ILB on it points left, opposing the motion. The kinetic energy lost becomes heat in R.",
        "Coasting: m dv/dt = −B²L²v/R, so v = v₀e^(−t/τ). With a constant pull F the rod approaches the terminal speed where F equals the drag.",
      ]}
    />
  );
}
