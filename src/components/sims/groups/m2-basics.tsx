// Group m2: geometry foundations. Segment and angle measurement, angle pairs,
// parallel lines cut by a transversal, points/lines/planes on a box, and
// polygon angle sums.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { AngleArc, arrowKeys, clamp, DEG, Handle, round, str, Svg, useSvgDrag, type Pt } from "./m2-common";

// ---------------------------------------------------------------------------
// Pure models
// ---------------------------------------------------------------------------

/** Segment addition on a number line: lengths and whether B lies between A and C. */
export function segmentParts(a: number, b: number, c: number) {
  const AB = Math.abs(b - a), BC = Math.abs(c - b), AC = Math.abs(c - a);
  const between = (b - a) * (c - b) >= 0;
  return { AB, BC, AC, between, sumMatches: Math.abs(AB + BC - AC) < 1e-9, midpoint: (a + c) / 2 };
}

/** The eight angles (degrees) formed when a transversal at angle t crosses line 1 (horizontal) and line 2 (tilted by `tilt`). */
export function transversalAngles(t: number, tilt: number) {
  const top = [180 - t, t, t, 180 - t];
  const u = t - tilt;
  const bottom = [180 - u, u, u, 180 - u];
  return [...top, ...bottom]; // angles 1..8: upper-left, upper-right, lower-left, lower-right at each crossing
}

export const PAIRS = {
  corresponding: [[1, 5], [2, 6], [3, 7], [4, 8]],
  "alt-interior": [[3, 6], [4, 5]],
  "alt-exterior": [[1, 8], [2, 7]],
  "same-side": [[3, 5], [4, 6]],
} as const;
export type PairKind = keyof typeof PAIRS;

export const interiorSum = (n: number) => (n - 2) * 180;
export const regularInterior = (n: number) => ((n - 2) * 180) / n;
export const sidesFromExterior = (ext: number) => 360 / ext;

// ---------------------------------------------------------------------------
// Measuring segments and angles, and angle pairs
// ---------------------------------------------------------------------------

type MeasureMode = "segment" | "angle" | "pairs";
type PairView = "vertical" | "linear" | "complementary";

export function MeasureLab({ params }: SimProps) {
  const init = {
    mode: str(params, "mode", "segment", ["segment", "angle", "pairs"] as const) as MeasureMode,
    pair: str(params, "pair", "vertical", ["vertical", "linear", "complementary"] as const) as PairView,
    a: num(params, "a", -6, -10, 10), b: num(params, "b", 1, -10, 10), c: num(params, "c", 7, -10, 10),
    r1: num(params, "r1", 20, 0, 180), r2: num(params, "r2", 75, 0, 180), r3: num(params, "r3", 140, 0, 180),
    t: num(params, "t", 55, 5, 175),
  };
  const [mode, setMode] = useState(init.mode);
  const [pair, setPair] = useState(init.pair);
  const [pts, setPts] = useState([init.a, init.b, init.c]);
  const [rays, setRays] = useState([init.r1, init.r2, init.r3]);
  const [t, setT] = useState(init.t);
  const W = 480, H = 360;
  const nx = (v: number) => 30 + ((v + 10) / 20) * 420;
  const O = { x: 240, y: mode === "angle" ? 300 : 190 };
  const tt = pair === "complementary" && mode === "pairs" ? clamp(t, 5, 85) : t;
  const drag = useSvgDrag<number>(W, H, (id, x, y) => {
    if (mode === "segment") setPts((p) => p.map((v, i) => (i === id ? clamp(round(((x - 30) / 420) * 20 - 10, 0.5), -10, 10) : v)));
    else {
      let ang = Math.atan2(O.y - y, x - O.x) / DEG;
      if (mode === "angle") { if (ang < -90) ang = 180; ang = clamp(Math.round(ang), 0, 180); setRays((r) => r.map((v, i) => (i === id ? ang : v))); }
      else { if (ang < 0) ang += 180; setT(clamp(Math.round(ang), 5, 175)); }
    }
  });
  const names = ["A", "B", "C"];
  const colors = ["var(--math)", "var(--physics)", "var(--chem)"];
  let visual: ReactNode, controls: ReactNode, readouts: { label: string; value: ReactNode; emphasis?: boolean }[], label: string;

  if (mode === "segment") {
    const [a, b, c] = pts;
    const s = segmentParts(a, b, c);
    label = `Number line with A at ${a}, B at ${b}, C at ${c}. AB = ${s.AB}, BC = ${s.BC}, AC = ${s.AC}.`;
    const y = 200;
    visual = (
      <Svg W={W} H={H} label={label} svgRef={drag.ref} svgProps={drag.svgProps}>
        <line x1={20} x2={460} y1={y} y2={y} stroke="var(--muted)" strokeWidth={2} />
        {Array.from({ length: 21 }, (_, i) => i - 10).map((v) => (
          <g key={v}><line x1={nx(v)} x2={nx(v)} y1={y - 6} y2={y + 6} stroke="var(--muted)" />{v % 2 === 0 && <text x={nx(v)} y={y + 24} textAnchor="middle" fontSize="12" fill="var(--muted)">{v}</text>}</g>
        ))}
        <line x1={nx(a)} x2={nx(b)} y1={y - 40} y2={y - 40} stroke="var(--math)" strokeWidth={5} strokeLinecap="round" />
        <text x={(nx(a) + nx(b)) / 2} y={y - 50} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--math)">AB = {fmt(s.AB, 1)}</text>
        <line x1={nx(b)} x2={nx(c)} y1={y - 80} y2={y - 80} stroke="var(--physics)" strokeWidth={5} strokeLinecap="round" />
        <text x={(nx(b) + nx(c)) / 2} y={y - 90} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--physics)">BC = {fmt(s.BC, 1)}</text>
        <line x1={nx(a)} x2={nx(c)} y1={y + 60} y2={y + 60} stroke="var(--chem)" strokeWidth={5} strokeLinecap="round" />
        <text x={(nx(a) + nx(c)) / 2} y={y + 84} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--chem)">AC = {fmt(s.AC, 1)}</text>
        <g><line x1={nx(s.midpoint)} x2={nx(s.midpoint)} y1={y + 44} y2={y + 76} stroke="var(--ink)" strokeWidth={2} /><text x={nx(s.midpoint)} y={y + 106} textAnchor="middle" fontSize="12" fill="var(--ink)">midpoint {fmt(s.midpoint, 2)}</text></g>
        {pts.map((v, i) => (
          <Handle key={i} x={nx(v)} y={y} name={names[i]} color={colors[i]} label={`Point ${names[i]} at ${v}. Arrow keys move it.`}
            onPointerDown={drag.start(i)} onKeyDown={arrowKeys((dx) => setPts((p) => p.map((q, j) => (j === i ? clamp(q + dx * 0.5, -10, 10) : q))))} />
        ))}
      </Svg>
    );
    controls = (
      <>
        {pts.map((v, i) => <Slider key={i} label={`Point ${names[i]}`} value={v} min={-10} max={10} step={0.5} onChange={(n) => setPts((p) => p.map((q, j) => (j === i ? n : q)))} />)}
        <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={s.between ? `AB + BC = ${fmt(s.AB, 1)} + ${fmt(s.BC, 1)} = ${fmt(s.AC, 1)} = AC` : `AB + BC = ${fmt(s.AB + s.BC, 1)} \\ne AC = ${fmt(s.AC, 1)}`} /></div>
      </>
    );
    readouts = [
      { label: "AB + BC", value: fmt(s.AB + s.BC, 1), emphasis: true },
      { label: "AC", value: fmt(s.AC, 1), emphasis: true },
      { label: "Is B between A and C?", value: s.between ? "Yes" : "No" },
      { label: "Is B the midpoint of AC?", value: Math.abs(b - s.midpoint) < 1e-9 ? "Yes: AB = BC" : "No" },
    ];
  } else if (mode === "angle") {
    const [r1, r2, r3] = rays;
    const AOB = Math.abs(r2 - r1), BOC = Math.abs(r3 - r2), AOC = Math.abs(r3 - r1);
    const inside = (r2 - r1) * (r3 - r2) >= 0;
    const cls = AOC === 0 ? "zero" : AOC < 90 ? "acute" : AOC === 90 ? "right" : AOC < 180 ? "obtuse" : "straight";
    label = `Rays OA at ${r1}°, OB at ${r2}°, OC at ${r3}°. Angle AOB ${AOB}°, BOC ${BOC}°, AOC ${AOC}°.`;
    const R = 170;
    const tip = (d: number, rr = R) => ({ x: O.x + rr * Math.cos(d * DEG), y: O.y - rr * Math.sin(d * DEG) });
    visual = (
      <Svg W={W} H={H} label={label} svgRef={drag.ref} svgProps={drag.svgProps}>
        <AngleArc cx={O.x} cy={O.y} r={120} from={Math.min(r1, r3) * DEG} to={Math.max(r1, r3) * DEG} color="var(--chem)" fill={false} label={`${AOC}°`} labelR={138} />
        <AngleArc cx={O.x} cy={O.y} r={60} from={Math.min(r1, r2) * DEG} to={Math.max(r1, r2) * DEG} color="var(--math)" label={`${AOB}°`} labelR={80} />
        <AngleArc cx={O.x} cy={O.y} r={44} from={Math.min(r2, r3) * DEG} to={Math.max(r2, r3) * DEG} color="var(--physics)" label={`${BOC}°`} labelR={30} />
        {rays.map((d, i) => { const p = tip(d); return <line key={i} x1={O.x} y1={O.y} x2={p.x} y2={p.y} stroke={colors[i]} strokeWidth={3} />; })}
        <circle cx={O.x} cy={O.y} r={5} fill="var(--ink)" />
        <text x={O.x + 8} y={O.y + 20} fontSize="13" fontWeight="700" fill="var(--ink)">O</text>
        {rays.map((d, i) => { const p = tip(d); return <Handle key={i} x={p.x} y={p.y} name={names[i]} color={colors[i]} label={`Ray O${names[i]} at ${d} degrees. Left and right arrows rotate it.`} onPointerDown={drag.start(i)} onKeyDown={arrowKeys((dx, dy) => setRays((r) => r.map((v, j) => (j === i ? clamp(v - dx + dy, 0, 180) : v))))} />; })}
      </Svg>
    );
    controls = (
      <>
        {rays.map((v, i) => <Slider key={i} label={`Ray O${names[i]} direction`} value={v} min={0} max={180} step={1} unit="°" onChange={(n) => setRays((r) => r.map((q, j) => (j === i ? n : q)))} />)}
        <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={inside ? `m\\angle AOB + m\\angle BOC = ${AOB}^\\circ + ${BOC}^\\circ = ${AOC}^\\circ = m\\angle AOC` : `B \\text{ is not inside } \\angle AOC`} /></div>
      </>
    );
    readouts = [
      { label: "m∠AOB + m∠BOC", value: `${AOB + BOC}°`, emphasis: true },
      { label: "m∠AOC", value: `${AOC}° (${cls})`, emphasis: true },
      { label: "Is B in the interior?", value: inside ? "Yes" : "No" },
      { label: "Does OB bisect ∠AOC?", value: inside && AOB === BOC && AOC > 0 ? "Yes" : "No" },
    ];
  } else {
    const L = 190;
    const dir = (d: number, rr = L) => ({ x: O.x + rr * Math.cos(d * DEG), y: O.y - rr * Math.sin(d * DEG) });
    const p = dir(tt), q = dir(tt + 180), h = dir(tt, 150);
    const hi = (k: number) => (pair === "vertical" ? k === 1 || k === 3 : pair === "linear" ? k === 1 || k === 2 : k === 1 || k === 2);
    let arcs: ReactNode;
    if (pair === "complementary") {
      arcs = (
        <>
          <line x1={O.x} y1={O.y} x2={O.x + L} y2={O.y} stroke="var(--ink)" strokeWidth={3} />
          <line x1={O.x} y1={O.y} x2={O.x} y2={O.y - 170} stroke="var(--ink)" strokeWidth={3} />
          <line x1={O.x} y1={O.y} x2={h.x} y2={h.y} stroke="var(--math)" strokeWidth={3} />
          <AngleArc cx={O.x} cy={O.y} r={60} from={0} to={tt * DEG} color="var(--math)" label={`${tt}°`} labelR={80} />
          <AngleArc cx={O.x} cy={O.y} r={44} from={tt * DEG} to={90 * DEG} color="var(--physics)" label={`${90 - tt}°`} labelR={64} />
          <path d={`M${O.x + 14},${O.y} L${O.x + 14},${O.y - 14} L${O.x},${O.y - 14}`} fill="none" stroke="var(--ink)" />
        </>
      );
    } else {
      const angs = [[0, tt], [tt, 180], [180, tt + 180], [tt + 180, 360]];
      arcs = (
        <>
          <line x1={O.x - L} y1={O.y} x2={O.x + L} y2={O.y} stroke="var(--ink)" strokeWidth={3} />
          <line x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke="var(--ink)" strokeWidth={3} />
          {angs.map(([f, to], i) => (
            <AngleArc key={i} cx={O.x} cy={O.y} r={hi(i + 1) ? 54 : 34} from={f * DEG} to={to * DEG} color={hi(i + 1) ? (i === 0 ? "var(--math)" : "var(--physics)") : "var(--muted)"} fill={hi(i + 1)}
              label={`∠${i + 1} = ${i % 2 === 0 ? tt : 180 - tt}°`} labelR={hi(i + 1) ? 92 : 72} />
          ))}
        </>
      );
    }
    const handleAt = pair === "complementary" ? h : p;
    label = pair === "complementary" ? `A right angle split into ${tt}° and ${90 - tt}°.` : `Two lines crossing at ${tt}° and ${180 - tt}°.`;
    visual = (
      <Svg W={W} H={H} label={label} svgRef={drag.ref} svgProps={drag.svgProps}>
        {arcs}
        <circle cx={O.x} cy={O.y} r={4} fill="var(--ink)" />
        <Handle x={handleAt.x} y={handleAt.y} label={`Rotating line at ${tt} degrees. Arrow keys rotate it.`} onPointerDown={drag.start(0)} onKeyDown={arrowKeys((dx, dy) => setT((v) => clamp(v - dx + dy, 5, 175)))} />
      </Svg>
    );
    const rel = pair === "vertical" ? `\\angle 1 \\cong \\angle 3:\\ ${tt}^\\circ = ${tt}^\\circ` : pair === "linear" ? `m\\angle 1 + m\\angle 2 = ${tt}^\\circ + ${180 - tt}^\\circ = 180^\\circ` : `${tt}^\\circ + ${90 - tt}^\\circ = 90^\\circ`;
    controls = (
      <>
        <Segmented label="Angle pair" value={pair} onChange={setPair} options={[{ value: "vertical", label: "Vertical" }, { value: "linear", label: "Linear pair" }, { value: "complementary", label: "Complementary" }]} />
        <Slider label="Angle ∠1" value={tt} min={pair === "complementary" ? 5 : 5} max={pair === "complementary" ? 85 : 175} step={1} unit="°" onChange={setT} />
        <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={rel} /></div>
      </>
    );
    readouts = pair === "complementary"
      ? [{ label: "Angle", value: `${tt}°`, emphasis: true }, { label: "Its complement", value: `${90 - tt}°`, emphasis: true }, { label: "Sum", value: "90°" }, { label: "Its supplement", value: `${180 - tt}°` }]
      : [{ label: "∠1 and ∠3 (vertical)", value: `${tt}°, ${tt}°`, emphasis: pair === "vertical" }, { label: "∠2 and ∠4 (vertical)", value: `${180 - tt}°, ${180 - tt}°` }, { label: "∠1 + ∠2 (linear pair)", value: "180°", emphasis: pair === "linear" }, { label: "Lines perpendicular?", value: tt === 90 ? "Yes, all four are 90°" : "No" }];
  }

  return (
    <SimShell
      subject="mathematics"
      title="Measuring segments and angles"
      onReset={() => { setMode(init.mode); setPair(init.pair); setPts([init.a, init.b, init.c]); setRays([init.r1, init.r2, init.r3]); setT(init.t); }}
      visual={visual}
      controls={<><Segmented label="Explore" value={mode} onChange={setMode} options={[{ value: "segment", label: "Segments" }, { value: "angle", label: "Angle addition" }, { value: "pairs", label: "Angle pairs" }]} />{controls}<p className="text-sm text-muted">Drag the colored points, or focus one and use the arrow keys.</p></>}
      readouts={readouts}
      assumptions={[
        "Segment Addition Postulate: if B is between A and C, then AB + BC = AC. Lengths on a number line are absolute values of differences.",
        "Angle Addition Postulate: if B is in the interior of ∠AOC, then m∠AOB + m∠BOC = m∠AOC. Rays are measured with a protractor from 0° to 180°.",
        "A linear pair adds to 180°. Vertical angles are congruent because each is supplementary to the same angle.",
        "Points snap to 0.5 units and rays to whole degrees.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Parallel lines and a transversal
// ---------------------------------------------------------------------------

export function TransversalAngles({ params }: SimProps) {
  const init = {
    t: num(params, "t", 60, 30, 150), tilt: num(params, "tilt", 0, -15, 15),
    kind: str(params, "pair", "corresponding", ["corresponding", "alt-interior", "alt-exterior", "same-side"] as const) as PairKind,
    which: num(params, "which", 0, 0, 3),
  };
  const [t, setT] = useState(init.t);
  const [tilt, setTilt] = useState(init.tilt);
  const [kind, setKind] = useState<PairKind>(init.kind);
  const [which, setWhich] = useState(init.which);
  const W = 480, H = 380;
  const C = { x: 240, y: 190 }, d = 85;
  const u = { x: Math.cos(t * DEG), y: -Math.sin(t * DEG) };
  // transversal intersection points with line 1 (upper) and line 2 (lower), placed along the transversal
  const I1 = { x: C.x + (d / Math.sin(t * DEG)) * u.x, y: C.y - d };
  const I2 = { x: C.x - (d / Math.sin(t * DEG)) * u.x, y: C.y + d };
  const angs = transversalAngles(t, tilt);
  const pairs = PAIRS[kind];
  const w = Math.min(which, pairs.length - 1);
  const [p1, p2] = pairs[w];
  const parallel = Math.abs(tilt) < 1e-9;
  const holds = kind === "same-side" ? Math.abs(angs[p1 - 1] + angs[p2 - 1] - 180) < 1e-9 : Math.abs(angs[p1 - 1] - angs[p2 - 1]) < 1e-9;
  const drag = useSvgDrag<"t" | "tilt">(W, H, (id, x, y) => {
    if (id === "t") { let a = Math.atan2(C.y - y, x - C.x) / DEG; if (a < 0) a += 180; setT(clamp(Math.round(a), 30, 150)); }
    else { const a = Math.atan2(I2.y - y, x - I2.x) / DEG; setTilt(clamp(Math.round(a > 90 ? a - 180 : a < -90 ? a + 180 : a), -15, 15)); }
  });
  const lineThrough = (P: Pt, ang: number, L = 400) => ({ x1: P.x - L * Math.cos(ang * DEG), y1: P.y + L * Math.sin(ang * DEG), x2: P.x + L * Math.cos(ang * DEG), y2: P.y - L * Math.sin(ang * DEG) });
  const sectors = (psi: number) => [[t, psi + 180], [psi, t], [psi + 180, t + 180], [t + 180, psi + 360]];
  const drawAngles = (I: Pt, psi: number, base: number) => sectors(psi).map(([f, to], i) => {
    const k = base + i + 1;
    const on = k === p1 || k === p2;
    return <AngleArc key={k} cx={I.x} cy={I.y} r={on ? 34 : 22} from={f * DEG} to={to * DEG} color={on ? (k === p1 ? "var(--math)" : "var(--physics)") : "var(--muted)"} fill={on} label={on ? `${fmt(angs[k - 1], 0)}°` : String(k)} labelR={on ? 50 : 34} />;
  });
  const names: Record<PairKind, string> = { corresponding: "Corresponding", "alt-interior": "Alternate interior", "alt-exterior": "Alternate exterior", "same-side": "Same-side interior" };
  const h2 = { x: I2.x + 150 * Math.cos(tilt * DEG), y: I2.y - 150 * Math.sin(tilt * DEG) };
  const ht = { x: I1.x + 70 * u.x, y: I1.y + 70 * u.y };
  return (
    <SimShell
      subject="mathematics"
      title="Parallel lines and a transversal"
      onReset={() => { setT(init.t); setTilt(init.tilt); setKind(init.kind); setWhich(init.which); }}
      visual={
        <Svg W={W} H={H} label={`Transversal at ${t} degrees crossing two lines ${parallel ? "that are parallel" : `that differ in direction by ${tilt} degrees`}. Angle ${p1} is ${fmt(angs[p1 - 1], 0)} degrees and angle ${p2} is ${fmt(angs[p2 - 1], 0)} degrees.`} svgRef={drag.ref} svgProps={drag.svgProps}>
          <line {...lineThrough(I1, 0)} stroke="var(--ink)" strokeWidth={3} />
          <line {...lineThrough(I2, tilt)} stroke="var(--ink)" strokeWidth={3} />
          <line {...lineThrough(C, t, 300)} stroke="var(--chem)" strokeWidth={3} />
          <text x={12} y={I1.y - 8} fontSize="13" fontWeight="700" fill="var(--ink)">ℓ</text>
          <text x={12} y={I2.y - 8 + Math.tan(tilt * DEG) * (I2.x - 12)} fontSize="13" fontWeight="700" fill="var(--ink)">m</text>
          {drawAngles(I1, 0, 0)}
          {drawAngles(I2, tilt, 4)}
          <Handle x={ht.x} y={ht.y} color="var(--chem)" label={`Transversal angle ${t} degrees. Arrow keys rotate.`} onPointerDown={drag.start("t")} onKeyDown={arrowKeys((dx, dy) => setT((v) => clamp(v - dx + dy, 30, 150)))} />
          <Handle x={h2.x} y={h2.y} color="var(--ink)" label={`Tilt of line m: ${tilt} degrees. Arrow keys tilt it.`} onPointerDown={drag.start("tilt")} onKeyDown={arrowKeys((dx, dy) => setTilt((v) => clamp(v + dx + dy, -15, 15)))} />
        </Svg>
      }
      controls={
        <>
          <Segmented label="Angle pair" value={kind} onChange={(k) => { setKind(k); setWhich(0); }} options={[{ value: "corresponding", label: "Corresp." }, { value: "alt-interior", label: "Alt. int." }, { value: "alt-exterior", label: "Alt. ext." }, { value: "same-side", label: "Same-side" }]} />
          <Segmented label="Which pair" value={String(w)} onChange={(v) => setWhich(Number(v))} options={pairs.map(([a, b], i) => ({ value: String(i), label: `∠${a} & ∠${b}` }))} />
          <Slider label="Transversal angle" value={t} min={30} max={150} step={1} unit="°" onChange={setT} />
          <Slider label="Tilt of line m" value={tilt} min={-15} max={15} step={1} unit="°" onChange={setTilt} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={kind === "same-side" ? `m\\angle ${p1} + m\\angle ${p2} = ${fmt(angs[p1 - 1] + angs[p2 - 1], 0)}^\\circ` : `m\\angle ${p1} = ${fmt(angs[p1 - 1], 0)}^\\circ,\\ m\\angle ${p2} = ${fmt(angs[p2 - 1], 0)}^\\circ`} /></div>
        </>
      }
      readouts={[
        { label: `${names[kind]} pair`, value: kind === "same-side" ? (holds ? "Supplementary" : "Not supplementary") : holds ? "Congruent" : "Not congruent", emphasis: true },
        { label: "Lines ℓ and m", value: parallel ? "Parallel" : "Not parallel", emphasis: true },
        { label: "Angles 1–4", value: angs.slice(0, 4).map((a) => `${fmt(a, 0)}°`).join(", ") },
        { label: "Angles 5–8", value: angs.slice(4).map((a) => `${fmt(a, 0)}°`).join(", ") },
      ]}
      assumptions={[
        "Angles are numbered 1–4 at the top crossing and 5–8 at the bottom: upper-left, upper-right, lower-left, lower-right.",
        "When ℓ ∥ m, corresponding, alternate interior and alternate exterior angles are congruent and same-side interior angles are supplementary.",
        "The converses are also true: if any one of these relationships holds, the lines are parallel. Tilt line m to 0° to make it hold.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Points, lines and planes on a box
// ---------------------------------------------------------------------------

type P3 = [number, number, number];
const BOX: Record<string, P3> = {
  A: [0, 0, 0], B: [4, 0, 0], C: [4, 3, 0], D: [0, 3, 0],
  E: [0, 0, 2.5], F: [4, 0, 2.5], G: [4, 3, 2.5], H: [0, 3, 2.5],
  M: [2, 0, 0], N: [2, 3, 2.5],
};
const EDGES = ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE", "AE", "BF", "CG", "DH"];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function collinear3(p: P3, q: P3, r: P3) {
  const c = cross(sub(q, p), sub(r, p));
  return Math.hypot(...c) < 1e-9;
}
export function coplanar(points: P3[]) {
  if (points.length <= 3) return true;
  const [p, ...rest] = points;
  let n: P3 | null = null;
  for (let i = 0; i < rest.length && !n; i++) for (let j = i + 1; j < rest.length && !n; j++) { const c = cross(sub(rest[i], p), sub(rest[j], p)); if (Math.hypot(...c) > 1e-9) n = c; }
  if (!n) return true; // all collinear
  return rest.every((q) => Math.abs(dot3(n!, sub(q, p))) < 1e-9);
}
/** Polygon where the plane through p, q, r cuts the box (vertices in order). */
export function planeSection(p: P3, q: P3, r: P3): P3[] {
  const n = cross(sub(q, p), sub(r, p));
  const out: P3[] = [];
  for (const e of EDGES) {
    const a = BOX[e[0]], b = BOX[e[1]];
    const da = dot3(n, sub(a, p)), db = dot3(n, sub(b, p));
    if (Math.abs(da) < 1e-9) out.push(a);
    if (Math.abs(db) < 1e-9) out.push(b);
    if (da * db < -1e-12) { const s = da / (da - db); out.push([a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])]); }
  }
  const uniq = out.filter((v, i) => out.findIndex((w) => Math.hypot(...sub(v, w)) < 1e-6) === i);
  const c: P3 = [0, 1, 2].map((k) => uniq.reduce((s, v) => s + v[k], 0) / (uniq.length || 1)) as P3;
  const e1 = sub(q, p);
  const e2 = cross(n, e1);
  return uniq.sort((v, w) => Math.atan2(dot3(sub(v, c), e2), dot3(sub(v, c), e1)) - Math.atan2(dot3(sub(w, c), e2), dot3(sub(w, c), e1)));
}
const FACES: Record<string, string> = { ABCD: "ABCD", EFGH: "EFGH", ABFE: "ABFE", DCGH: "DCGH", ADHE: "ADHE", BCGF: "BCGF" };

export function CubePoints({ params }: SimProps) {
  const initSel = String(params?.points ?? "A,B,G").split(",").filter((k) => k in BOX).slice(0, 4);
  const [sel, setSel] = useState<string[]>(initSel);
  const W = 480, H = 360;
  const proj = ([x, y, z]: P3) => ({ x: 90 + x * 62 + y * 42, y: 300 - z * 62 - y * 26 });
  const toggle = (k: string) => setSel((s) => (s.includes(k) ? s.filter((v) => v !== k) : s.length >= 4 ? [...s.slice(1), k] : [...s, k]));
  const P = sel.map((k) => BOX[k]);
  let lineEl: ReactNode = null, planeEl: ReactNode = null, status = "Pick two to four points.", planeName = "—";
  const isCol = P.length >= 3 && P.slice(2).every((r) => collinear3(P[0], P[1], r));
  if (P.length === 2 || (P.length >= 3 && isCol)) {
    const a = proj(P[0]), b = proj(P[1]);
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    lineEl = <line x1={a.x - (dx / L) * 600} y1={a.y - (dy / L) * 600} x2={a.x + (dx / L) * 600} y2={a.y + (dy / L) * 600} stroke="var(--chem)" strokeWidth={3} />;
    status = P.length === 2 ? "Two points determine exactly one line." : "Collinear: all on one line, so they don't fix a single plane.";
  } else if (P.length >= 3) {
    const tri = [P[0], P[1], P.find((r, i) => i >= 2 && !collinear3(P[0], P[1], r))!];
    const poly = planeSection(tri[0], tri[1], tri[2]);
    const cop = coplanar(P);
    planeEl = <polygon points={poly.map((v) => { const s = proj(v); return `${s.x},${s.y}`; }).join(" ")} fill="var(--physics)" fillOpacity={0.25} stroke="var(--physics)" strokeWidth={2} />;
    const faceKey = Object.keys(FACES).find((f) => f.split("").every((ch) => coplanar([...tri, BOX[ch]])));
    planeName = faceKey ? `plane ${faceKey}` : `plane ${sel.slice(0, 3).join("")}`;
    status = P.length === 3 ? "Three noncollinear points determine exactly one plane." : cop ? "Coplanar: all four lie in one plane." : `Not coplanar: ${sel[3]} is off the plane through ${sel.slice(0, 3).join(", ")}.`;
  }
  const hidden = (e: string) => e.includes("D");
  return (
    <SimShell
      subject="mathematics"
      title="Points, lines and planes"
      onReset={() => setSel(initSel)}
      visual={
        <Svg W={W} H={H} label={`Box ABCDEFGH with selected points ${sel.join(", ") || "none"}. ${status}`}>
          {planeEl}
          {EDGES.map((e) => { const a = proj(BOX[e[0]]), b = proj(BOX[e[1]]); return <line key={e} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--ink)" strokeWidth={2} strokeDasharray={hidden(e) ? "5 5" : undefined} strokeOpacity={hidden(e) ? 0.5 : 1} />; })}
          {lineEl}
          {Object.entries(BOX).map(([k, v]) => {
            const s = proj(v), on = sel.includes(k);
            return (
              <g key={k} onClick={() => toggle(k)} className="cursor-pointer">
                <circle cx={s.x} cy={s.y} r={14} fill="transparent" />
                <circle cx={s.x} cy={s.y} r={on ? 7 : 4.5} fill={on ? "var(--math)" : "var(--ink)"} />
                <text x={s.x + (v[0] > 2 ? 10 : -20)} y={s.y + (v[2] > 1 ? -8 : 18)} fontSize="13" fontWeight="700" fill={on ? "var(--math)" : "var(--ink)"}>{k}</text>
              </g>
            );
          })}
        </Svg>
      }
      controls={
        <>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Select points (up to 4)</legend>
            <div className="grid grid-cols-5 gap-1">
              {Object.keys(BOX).map((k) => (
                <button key={k} type="button" aria-pressed={sel.includes(k)} onClick={() => toggle(k)} className={`h-9 rounded-md border text-sm font-bold ${sel.includes(k) ? "border-math bg-math-soft text-math" : "border-line bg-surface"}`}>{k}</button>
              ))}
            </div>
          </fieldset>
          <p className="text-sm text-muted">M is the midpoint of AB; N is the midpoint of HG. Click points in the picture or use the buttons.</p>
          <p className="rounded-lg bg-math-soft px-3 py-2 text-sm font-semibold">{status}</p>
        </>
      }
      readouts={[
        { label: "Selected", value: sel.join(", ") || "none", emphasis: true },
        { label: "Collinear?", value: P.length < 3 ? "—" : isCol ? "Yes" : "No" },
        { label: "Coplanar?", value: P.length < 3 ? "—" : coplanar(P) ? "Yes" : "No" },
        { label: "Plane", value: P.length >= 3 && !isCol ? planeName : "—" },
      ]}
      assumptions={[
        "The box is drawn in an oblique view; dashed edges are hidden behind the front faces.",
        "Through any two points there is exactly one line. Through any three noncollinear points there is exactly one plane.",
        "The shaded polygon is where the plane through the first three noncollinear selected points slices the box.",
        "Any three points are coplanar; four points may or may not be.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Polygon angle sums
// ---------------------------------------------------------------------------

export function PolygonAngles({ params }: SimProps) {
  const init = { n: num(params, "n", 6, 3, 12), view: str(params, "view", "interior", ["interior", "exterior"] as const), regular: params?.regular !== false };
  const [n, setN] = useState(init.n);
  const [view, setView] = useState<"interior" | "exterior">(init.view);
  const [regular, setRegular] = useState(init.regular);
  const W = 480, H = 380, cx = 240, cy = 196, R = 140;
  const verts: Pt[] = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 - Math.PI / n + (2 * Math.PI * i) / n + (regular ? 0 : 0.22 * Math.sin(i * 2.3));
    const rr = regular ? R : R * (0.82 + 0.18 * Math.cos(i * 1.7));
    return { x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) };
  });
  const angAt = (i: number) => {
    const p = verts[(i - 1 + n) % n], v = verts[i], q = verts[(i + 1) % n];
    const a1 = Math.atan2(p.y - v.y, p.x - v.x), a2 = Math.atan2(q.y - v.y, q.x - v.x);
    let d = (a1 - a2) / DEG; while (d < 0) d += 360; while (d >= 360) d -= 360;
    return d; // convex polygon traversed clockwise on screen: interior < 180
  };
  const interior = verts.map((_, i) => angAt(i));
  const sumInt = interior.reduce((s, a) => s + a, 0);
  const fills = ["var(--math)", "var(--physics)", "var(--chem)"];
  return (
    <SimShell
      subject="mathematics"
      title="Polygon angle sums"
      onReset={() => { setN(init.n); setView(init.view); setRegular(init.regular); }}
      visual={
        <Svg W={W} H={H} label={`${regular ? "Regular" : "Irregular"} polygon with ${n} sides divided into ${n - 2} triangles from one vertex. Interior angles sum to ${interiorSum(n)} degrees.`}>
          {view === "interior" && verts.slice(1, -1).map((v, i) => <polygon key={i} points={`${verts[0].x},${verts[0].y} ${v.x},${v.y} ${verts[i + 2].x},${verts[i + 2].y}`} fill={fills[i % 3]} fillOpacity={0.18} stroke={fills[i % 3]} strokeWidth={1.5} />)}
          <polygon points={verts.map((v) => `${v.x},${v.y}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          {view === "exterior" && verts.map((v, i) => {
            const p = verts[(i - 1 + n) % n];
            const dx = v.x - p.x, dy = v.y - p.y, L = Math.hypot(dx, dy);
            const q = verts[(i + 1) % n];
            const from = Math.atan2(-(dy), dx), to = Math.atan2(-(q.y - v.y), q.x - v.x);
            return (
              <g key={i}>
                <line x1={v.x} y1={v.y} x2={v.x + (dx / L) * 40} y2={v.y + (dy / L) * 40} stroke="var(--chem)" strokeWidth={2} strokeDasharray="4 3" />
                <AngleArc cx={v.x} cy={v.y} r={20} from={to} to={from} color="var(--chem)" />
              </g>
            );
          })}
          {view === "interior" && verts.map((v, i) => {
            const dx = cx - v.x, dy = cy - v.y, L = Math.hypot(dx, dy);
            return n <= 10 ? <text key={i} x={v.x + (dx / L) * 26} y={v.y + (dy / L) * 26 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{fmt(interior[i], 0)}°</text> : null;
          })}
          {verts.map((v, i) => <circle key={i} cx={v.x} cy={v.y} r={4} fill="var(--ink)" />)}
        </Svg>
      }
      controls={
        <>
          <Slider label="Number of sides n" value={n} min={3} max={12} step={1} onChange={setN} />
          <Segmented label="Show" value={view} onChange={setView} options={[{ value: "interior", label: "Interior (triangles)" }, { value: "exterior", label: "Exterior angles" }]} />
          <Segmented label="Polygon" value={regular ? "regular" : "irregular"} onChange={(v) => setRegular(v === "regular")} options={[{ value: "regular", label: "Regular" }, { value: "irregular", label: "Irregular" }]} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={view === "interior" ? `(n-2)\\cdot 180^\\circ = (${n}-2)\\cdot 180^\\circ = ${interiorSum(n)}^\\circ` : `\\text{exterior sum} = 360^\\circ${regular ? `,\\ \\text{each} = \\tfrac{360^\\circ}{${n}} = ${fmt(360 / n, 2)}^\\circ` : ""}`} /></div>
        </>
      }
      readouts={[
        { label: "Triangles from one vertex", value: n - 2, emphasis: view === "interior" },
        { label: "Interior angle sum", value: `${fmt(sumInt, 0)}°`, emphasis: true },
        { label: regular ? "Each interior angle" : "Interior angles", value: regular ? `${fmt(regularInterior(n), 2)}°` : "vary" },
        { label: "Exterior angle sum", value: `${fmt(n * 180 - sumInt, 0)}°`, emphasis: view === "exterior" },
        { label: regular ? "Each exterior angle" : "Exterior angles", value: regular ? `${fmt(360 / n, 2)}°` : "vary" },
      ]}
      assumptions={[
        "Polygons are convex. Diagonals from one vertex split an n-gon into n − 2 triangles, each with 180°.",
        "At each vertex the interior and exterior angles form a linear pair, so the exterior sum is 180n − (n − 2)180 = 360° for every convex polygon.",
        "Angles shown on the figure are measured from the drawing and rounded to whole degrees.",
      ]}
    />
  );
}
