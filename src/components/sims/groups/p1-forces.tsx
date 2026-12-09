// p1 mechanics, part 1: forces and Newton's laws. A pushed crate with friction,
// a push-off between two skaters (third law), pulleys (table and Atwood machine)
// and tension along a rope that has mass. All results come from the exported models.

import { useState } from "react";
import { Button } from "../../ui";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, G, PlayControls, Plot, W, niceDomain, pickParam } from "./p1-common";

// ---------------------------------------------------------------------------
// Push a crate: applied force, friction, first and second laws
// ---------------------------------------------------------------------------

export type FrictionKind = "none" | "static" | "kinetic";

/** Forces on a crate on level ground pushed horizontally with F (N, + is right) while moving at v (m/s). */
export function crateForces(F: number, m: number, v: number, mus: number, muk: number, g = G) {
  const N = m * g;
  let f: number;
  let kind: FrictionKind;
  if (Math.abs(v) < 1e-9) {
    if (Math.abs(F) <= mus * N + 1e-9) { f = F === 0 ? 0 : -F; kind = F === 0 ? "none" : "static"; }
    else { f = -Math.sign(F) * muk * N; kind = muk > 0 ? "kinetic" : "none"; }
  } else {
    f = -Math.sign(v) * muk * N;
    kind = muk > 0 ? "kinetic" : "none";
  }
  const net = F + f;
  return { N, weight: N, f, net, a: net / m, kind };
}

/** One integration step; kinetic friction can stop the crate but never reverse it. */
export function crateStep(s: { x: number; v: number }, F: number, m: number, mus: number, muk: number, dt: number) {
  const { a } = crateForces(F, m, s.v, mus, muk);
  let v = s.v + a * dt;
  if (s.v !== 0 && Math.sign(v) !== Math.sign(s.v)) v = 0;
  if (Math.abs(v) < 1e-9) v = 0;
  return { x: s.x + ((s.v + v) / 2) * dt, v };
}

interface CrateState { x: number; v: number; t: number; hist: [number, number][] }

export function ForceCart({ params }: SimProps) {
  const init = {
    F: num(params, "force", 60, -200, 200), m: num(params, "mass", 10, 1, 50),
    mus: num(params, "mus", 0.4, 0, 1), muk: num(params, "muk", 0.3, 0, 1), v0: num(params, "v0", 0, -5, 5),
  };
  init.muk = Math.min(init.muk, init.mus);
  const [F, setF] = useState(init.F);
  const [m, setM] = useState(init.m);
  const [mus, setMus] = useState(init.mus);
  const [muk, setMuk] = useState(init.muk);
  const fresh = (): CrateState => ({ x: 0, v: init.v0, t: 0, hist: [[0, init.v0]] });
  const [s, setS] = useState<CrateState>(fresh);
  const [running, setRunning] = useState(false);
  useAnimation(running, (dt) => setS((p) => {
    const n = crateStep(p, F, m, mus, muk, dt);
    const t = p.t + dt;
    const last = p.hist[p.hist.length - 1];
    const hist = t - last[0] >= 0.05 ? [...p.hist.filter(([ht]) => ht >= t - 10), [t, n.v] as [number, number]] : p.hist;
    if (t > 600) setRunning(false);
    return { x: n.x, v: n.v, t, hist };
  }));
  const r = crateForces(F, m, s.v, mus, muk);
  const H = 330;
  const ground = 160, cx = W / 2;
  const side = 40 + Math.sqrt(m) * 5.5;
  const cy = ground - side / 2;
  const k = 58 / Math.max(r.weight, Math.abs(F), 1);
  const ppm = 40; // pixels per meter on the ground
  const ticks: number[] = [];
  for (let i = Math.floor(s.x - 7); i <= Math.ceil(s.x + 7); i++) ticks.push(i);
  const tWin: [number, number] = [Math.max(0, s.t - 10), Math.max(10, s.t)];
  const vDom = niceDomain(s.hist.map(([, v]) => v).concat([s.v]), 2);
  const state = s.v === 0 ? (r.a === 0 ? "at rest" : "starting to move") : r.a === 0 ? "constant velocity" : (Math.sign(r.a) === Math.sign(s.v) ? "speeding up" : "slowing down");
  const resetMotion = () => { setRunning(false); setS(fresh()); };
  return (
    <SimShell
      subject="physics"
      title="Push a crate"
      onReset={() => { setF(init.F); setM(init.m); setMus(init.mus); setMuk(init.muk); resetMotion(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(m)} kg crate pushed with ${fmt(F)} N. Friction ${fmt(r.f, 1)} N, net force ${fmt(r.net, 1)} N, acceleration ${fmt(r.a, 2)} m/s², velocity ${fmt(s.v, 2)} m/s: ${state}.`} className="block h-auto w-full select-none">
          <rect x={0} y={ground} width={W} height={18} fill="var(--sunken)" />
          <line x1={0} y1={ground} x2={W} y2={ground} stroke="var(--muted)" strokeWidth={2} />
          {ticks.map((i) => {
            const px = cx + (i - s.x) * ppm;
            return px < -10 || px > W + 10 ? null : (
              <g key={i}>
                <line x1={px} y1={ground} x2={px} y2={ground + (i % 5 === 0 ? 12 : 6)} stroke="var(--muted)" />
                {i % 5 === 0 && <text x={px} y={ground + 26} textAnchor="middle" fontSize="10" fill="var(--muted)">{i} m</text>}
              </g>
            );
          })}
          <rect x={cx - side / 2} y={ground - side} width={side} height={side} rx={4} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={2} />
          <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{fmt(m)} kg</text>
          <Arrow x1={cx} y1={cy} x2={cx} y2={cy - r.N * k} color="var(--success)" label="N" labelDx={12} labelDy={8} />
          <Arrow x1={cx} y1={cy} x2={cx} y2={cy + r.weight * k} color="var(--ink)" label="mg" labelDx={16} labelDy={-8} />
          <Arrow x1={F >= 0 ? cx - side / 2 - F * k : cx + side / 2 - F * k} y1={cy + 6} x2={F >= 0 ? cx - side / 2 : cx + side / 2} y2={cy + 6} color="var(--primary)" label="F" labelPos="mid" />
          <Arrow x1={cx} y1={ground - 4} x2={cx + r.f * k} y2={ground - 4} color="var(--chem)" label="f" labelPos="mid" labelDy={-26} />
          <Arrow x1={cx} y1={ground - side - 22} x2={cx + r.net * k} y2={ground - side - 22} color="var(--danger)" label="net" labelPos="mid" dashed />
          {r.net === 0 && <text x={cx} y={ground - side - 18} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--danger)">net force = 0</text>}
          <text x={10} y={20} fontSize="12" fill="var(--muted)">t = {fmt(s.t, 1)} s · v = {fmt(s.v, 2)} m/s · {state}</text>
          <Plot x={46} y={212} w={W - 60} h={84} xDom={tWin} yDom={vDom} xLabel="time (s)" yLabel="velocity (m/s)" yTicks={[Number(vDom[0].toFixed(1)), Number(vDom[1].toFixed(1))]} xTicks={[Math.round(tWin[0]), Math.round(tWin[1])]}
            series={[{ pts: s.hist, color: "var(--physics)", width: 2.5 }]} />
        </svg>
      }
      controls={
        <>
          <Slider label="Applied force F" value={F} min={-200} max={200} step={5} unit="N" onChange={setF} format={(v) => `${fmt(v)}${v > 0 ? " (right)" : v < 0 ? " (left)" : ""}`} />
          <Slider label="Mass" value={m} min={1} max={50} step={1} unit="kg" onChange={setM} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Static μs" value={mus} min={0} max={1} step={0.05} onChange={(v) => { setMus(v); setMuk((q) => Math.min(q, v)); }} />
            <Slider label="Kinetic μk" value={muk} min={0} max={1} step={0.05} onChange={(v) => setMuk(Math.min(v, mus))} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setF(0)} disabled={F === 0}>Remove the push</Button>
            <Button variant="secondary" size="sm" onClick={() => { setMus(0); setMuk(0); }} disabled={mus === 0 && muk === 0}>Make it ice (no friction)</Button>
          </div>
          <PlayControls running={running} onToggle={() => setRunning((q) => !q)} onRestart={resetMotion} />
        </>
      }
      readouts={[
        { label: "Net force", value: `${fmt(r.net, 1)} N`, emphasis: true },
        { label: "Acceleration a = F_net/m", value: `${fmt(r.a, 2)} m/s²`, emphasis: true },
        { label: "Velocity", value: `${fmt(s.v, 2)} m/s` },
        { label: `Friction (${r.kind})`, value: `${fmt(r.f, 1)} N` },
        { label: "Max static friction μs·N", value: `${fmt(mus * r.N, 1)} N` },
        { label: "Normal force", value: `${fmt(r.N, 1)} N` },
      ]}
      assumptions={[
        "Level ground, g = 9.8 m/s², horizontal push, so N = mg. Positive values point right.",
        "At rest, static friction cancels the push up to μs·N; beyond that the crate slips and kinetic friction μk·N opposes the motion.",
        "Kinetic friction can stop the crate but never push it backward. Air resistance is ignored.",
        "Arrows are drawn to one scale, set by the largest force. The camera follows the crate; the ground marks show distance.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Push-off: two skaters on frictionless ice (third law, momentum, center of mass)
// ---------------------------------------------------------------------------

/** Two objects push apart with force F for time tau. Object 1 goes left (−), object 2 right (+). */
export function pushOff(m1: number, m2: number, F: number, tau: number) {
  const a1 = -F / m1, a2 = F / m2;
  const v1 = a1 * tau, v2 = a2 * tau;
  return { a1, a2, v1, v2, p1: m1 * v1, p2: m2 * v2, ptot: m1 * v1 + m2 * v2, impulse: F * tau };
}

/** Displacement of each object from its start after time t. */
export function pushOffDisp(m1: number, m2: number, F: number, tau: number, t: number) {
  const r = pushOff(m1, m2, F, tau);
  const d = (a: number, v: number) => (t <= tau ? 0.5 * a * t * t : 0.5 * a * tau * tau + v * (t - tau));
  return { d1: d(r.a1, r.v1), d2: d(r.a2, r.v2), pushing: t < tau };
}

export function PushOff({ params }: SimProps) {
  const init = { m1: num(params, "m1", 50, 10, 100), m2: num(params, "m2", 75, 10, 100), F: num(params, "force", 200, 50, 500), tau: num(params, "time", 0.5, 0.1, 1) };
  const [m1, setM1] = useState(init.m1);
  const [m2, setM2] = useState(init.m2);
  const [F, setF] = useState(init.F);
  const [tau, setTau] = useState(init.tau);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const r = pushOff(m1, m2, F, tau);
  const w1 = 0.45 + m1 / 200, w2 = 0.45 + m2 / 200; // drawn widths in m
  const tEnd = (() => {
    // stop when the faster skater nears the edge of the 12 m wide view
    const room = 5.4;
    const T1 = tau + Math.max(0, room - w1 - 0.5 * Math.abs(r.a1) * tau * tau) / Math.max(Math.abs(r.v1), 1e-6);
    const T2 = tau + Math.max(0, room - w2 - 0.5 * Math.abs(r.a2) * tau * tau) / Math.max(Math.abs(r.v2), 1e-6);
    return Math.min(T1, T2, 12);
  })();
  useAnimation(running, (dt) => setT((x) => { const n = x + dt * 0.6; if (n >= tEnd) { setRunning(false); return tEnd; } return n; }));
  const restart = () => { setT(0); setRunning(false); };
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); restart(); };
  const { d1, d2, pushing } = pushOffDisp(m1, m2, F, tau, t);
  const c1 = d1 - w1 / 2, c2 = d2 + w2 / 2; // centers (m)
  const xcm = (m1 * c1 + m2 * c2) / (m1 + m2);
  const ppm = 38, ox = W / 2, floor = 150;
  const px = (x: number) => ox + x * ppm;
  const vNow1 = t <= tau ? r.a1 * t : r.v1, vNow2 = t <= tau ? r.a2 * t : r.v2;
  const fk = 60 / 500;
  const vk = 22;
  const skater = (c: number, w: number, m: number, color: string, name: string) => {
    const h = 34 + m * 0.5;
    return (
      <g>
        <rect x={px(c) - (w * ppm) / 2} y={floor - h} width={w * ppm} height={h} rx={6} fill={color} opacity={0.85} />
        <text x={px(c)} y={floor - h / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{name}</text>
        <text x={px(c)} y={floor - h - 6} textAnchor="middle" fontSize="11" fill="var(--ink)">{fmt(m)} kg</text>
      </g>
    );
  };
  const H = 250;
  return (
    <SimShell
      subject="physics"
      title="Push-off on ice"
      onReset={() => { setM1(init.m1); setM2(init.m2); setF(init.F); setTau(init.tau); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Skater A (${fmt(m1)} kg) and skater B (${fmt(m2)} kg) push on each other with ${fmt(F)} N for ${fmt(tau, 2)} s. Each feels the same force in opposite directions; A leaves at ${fmt(Math.abs(r.v1), 2)} m/s left and B at ${fmt(r.v2, 2)} m/s right. Total momentum stays zero and the center of mass does not move.`} className="block h-auto w-full select-none">
          <rect x={0} y={floor} width={W} height={20} fill="var(--physics-soft)" opacity={0.6} />
          <line x1={0} y1={floor} x2={W} y2={floor} stroke="var(--muted)" strokeWidth={2} />
          {skater(c1, w1, m1, "var(--physics)", "A")}
          {skater(c2, w2, m2, "var(--math)", "B")}
          {pushing && t > 0 && (
            <>
              <Arrow x1={px(d1) - 2} y1={floor - 18} x2={px(d1) - 2 - F * fk} y2={floor - 18} color="var(--danger)" label="B on A" labelPos="mid" labelDy={-22} />
              <Arrow x1={px(d2) + 2} y1={floor - 18} x2={px(d2) + 2 + F * fk} y2={floor - 18} color="var(--danger)" label="A on B" labelPos="mid" labelDy={-22} />
            </>
          )}
          {t === 0 && <text x={ox} y={40} textAnchor="middle" fontSize="12" fill="var(--muted)">Press Push: each skater pushes on the other for {fmt(tau, 2)} s</text>}
          <Arrow x1={px(c1)} y1={floor + 34} x2={px(c1) + vNow1 * vk} y2={floor + 34} color="var(--physics)" label={`${fmt(vNow1, 2)} m/s`} labelPos="mid" labelDy={28} />
          <Arrow x1={px(c2)} y1={floor + 34} x2={px(c2) + vNow2 * vk} y2={floor + 34} color="var(--math)" label={`${fmt(vNow2, 2)} m/s`} labelPos="mid" labelDy={28} />
          <path d={`M${px(xcm)},${floor + 2} l-7,12 h14 Z`} fill="var(--ink)" />
          <text x={px(xcm)} y={floor + 72} textAnchor="middle" fontSize="11" fill="var(--ink)">center of mass</text>
          <line x1={px(xcm)} y1={floor + 16} x2={px(xcm)} y2={floor + 60} stroke="var(--ink)" strokeDasharray="3 3" />
          <text x={10} y={20} fontSize="12" fill="var(--muted)">t = {fmt(t, 2)} s {pushing && t > 0 ? "· pushing" : t > 0 ? "· gliding" : ""}</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Mass of A" value={m1} min={10} max={100} step={5} unit="kg" onChange={change(setM1)} />
            <Slider label="Mass of B" value={m2} min={10} max={100} step={5} unit="kg" onChange={change(setM2)} />
          </div>
          <Slider label="Push force" value={F} min={50} max={500} step={10} unit="N" onChange={change(setF)} />
          <Slider label="Push time" value={tau} min={0.1} max={1} step={0.05} unit="s" onChange={change(setTau)} />
          <PlayControls running={running} playLabel="Push" done={t >= tEnd} onToggle={() => setRunning((q) => !q)} onRestart={() => { setT(0); setRunning(true); }} />
        </>
      }
      readouts={[
        { label: "Force on A (from B)", value: `${fmt(-F)} N`, emphasis: true },
        { label: "Force on B (from A)", value: `+${fmt(F)} N`, emphasis: true },
        { label: "Accelerations A, B", value: `${fmt(r.a1, 2)}, ${fmt(r.a2, 2)} m/s²` },
        { label: "Final velocities A, B", value: `${fmt(r.v1, 2)}, ${fmt(r.v2, 2)} m/s` },
        { label: "Momenta A, B", value: `${fmt(r.p1, 1)}, ${fmt(r.p2, 1)} kg·m/s` },
        { label: "Total momentum", value: `${fmt(r.ptot, 1)} kg·m/s` },
      ]}
      assumptions={[
        "Frictionless ice: the only horizontal forces are the two pushes, a third-law pair. Positive is to the right.",
        "The push has constant size F for the push time; each skater accelerates at a = F/m, so the lighter one speeds up more.",
        "Both forces act for the same time, so the impulses are equal and opposite: total momentum stays zero and the center of mass stays put.",
        "Animation runs at 0.6× real time. Force arrows are drawn to scale (500 N = 60 px); velocity arrows 22 px per m/s.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Connected objects: block on a table with a hanging mass, and the Atwood machine
// ---------------------------------------------------------------------------

export type PulleyMode = "table" | "atwood";

/**
 * Table: m1 on the table (friction μ), m2 hanging; a > 0 means m2 descends.
 * Atwood: m1 on the left, m2 on the right; a > 0 means m2 descends.
 */
export function pulley(mode: PulleyMode, m1: number, m2: number, mu: number, g = G) {
  if (mode === "atwood") {
    const a = ((m2 - m1) * g) / (m1 + m2);
    return { a, T: (2 * m1 * m2 * g) / (m1 + m2), friction: 0, moves: Math.abs(a) > 1e-12 };
  }
  const drive = m2 * g, fmax = mu * m1 * g;
  if (drive <= fmax + 1e-12) return { a: 0, T: drive, friction: drive, moves: false };
  const a = (drive - fmax) / (m1 + m2);
  return { a, T: m2 * (g - a), friction: fmax, moves: true };
}

export function PulleySystem({ params }: SimProps) {
  const init = {
    mode: pickParam(params, "mode", ["table", "atwood"] as const, "table"),
    m1: num(params, "m1", 2, 0.5, 10), m2: num(params, "m2", 3, 0.5, 10), mu: num(params, "mu", 0, 0, 1),
  };
  const [mode, setMode] = useState<PulleyMode>(init.mode);
  const [m1, setM1] = useState(init.m1);
  const [m2, setM2] = useState(init.m2);
  const [mu, setMu] = useState(init.mu);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const r = pulley(mode, m1, m2, mu);
  const travel = mode === "table" ? 1.5 : 0.8;
  const tEnd = r.moves ? Math.sqrt((2 * travel) / Math.abs(r.a)) : 0;
  useAnimation(running, (dt) => setT((x) => { const n = x + dt; if (n >= tEnd) { setRunning(false); return tEnd; } return n; }));
  const restart = () => { setT(0); setRunning(false); };
  const change = <V,>(fn: (v: V) => void) => (v: V) => { fn(v); restart(); };
  const s = 0.5 * r.a * t * t; // m, along the string
  const v = r.a * t;
  const ppm = 100;
  const k = 55 / Math.max(m1 * G, m2 * G);
  const H = 300;
  const box = (x: number, y: number, m: number, color: string, label: string) => {
    const sz = 26 + m * 3;
    return { sz, el: (
      <g>
        <rect x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} rx={4} fill={color} opacity={0.9} />
        <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{label}</text>
      </g>
    ) };
  };
  let scene;
  if (mode === "table") {
    const top = 120, edge = 340, pr = 16, pcx = edge + pr, pcy = top - pr;
    const b1 = box(70 + s * ppm + 20, 0, m1, "var(--physics)", `${fmt(m1, 1)} kg`);
    const x1 = 70 + s * ppm + b1.sz / 2, y1 = top - b1.sz / 2;
    const b2 = box(pcx + pr, 0, m2, "var(--math)", `${fmt(m2, 1)} kg`);
    const y2 = 175 + s * ppm;
    scene = (
      <>
        <rect x={20} y={top} width={edge - 20} height={10} fill="var(--muted)" />
        <rect x={40} y={top + 10} width={8} height={H - top - 30} fill="var(--line)" />
        <rect x={edge - 28} y={top + 10} width={8} height={H - top - 30} fill="var(--line)" />
        <line x1={x1 + b1.sz / 2} y1={pcy - pr + 0} x2={pcx} y2={pcy - pr} stroke="var(--ink)" strokeWidth={1.5} />
        <line x1={pcx + pr} y1={pcy} x2={pcx + pr} y2={y2 - b2.sz / 2} stroke="var(--ink)" strokeWidth={1.5} />
        <circle cx={pcx} cy={pcy} r={pr} fill="var(--surface)" stroke="var(--muted)" strokeWidth={3} />
        <g transform={`translate(${x1 - (70 + s * ppm + 20)}, ${y1})`}>{b1.el}</g>
        <g transform={`translate(0, ${y2})`}>{b2.el}</g>
        <Arrow x1={x1 + b1.sz / 2} y1={y1 + 4} x2={x1 + b1.sz / 2 + r.T * k} y2={y1 + 4} color="var(--primary)" label="T" labelPos="mid" labelDy={-26} />
        {r.friction > 0 && <Arrow x1={x1 - b1.sz / 2} y1={top - 3} x2={x1 - b1.sz / 2 - r.friction * k} y2={top - 3} color="var(--chem)" label="f" labelPos="mid" labelDy={-22} />}
        <Arrow x1={pcx + pr - 14} y1={y2} x2={pcx + pr - 14} y2={y2 - r.T * k} color="var(--primary)" label="T" labelDx={-12} />
        <Arrow x1={pcx + pr + 14} y1={y2} x2={pcx + pr + 14} y2={y2 + m2 * G * k} color="var(--ink)" label="m₂g" labelDx={14} labelDy={-10} />
      </>
    );
  } else {
    const pcx = W / 2, pcy = 50, pr = 32;
    const y1 = 175 - s * ppm, y2 = 175 + s * ppm;
    const b1 = box(pcx - pr, y1, m1, "var(--physics)", `${fmt(m1, 1)} kg`);
    const b2 = box(pcx + pr, y2, m2, "var(--math)", `${fmt(m2, 1)} kg`);
    scene = (
      <>
        <line x1={pcx} y1={8} x2={pcx} y2={pcy} stroke="var(--muted)" strokeWidth={3} />
        <line x1={pcx - 40} y1={8} x2={pcx + 40} y2={8} stroke="var(--muted)" strokeWidth={4} />
        <line x1={pcx - pr} y1={pcy} x2={pcx - pr} y2={y1 - b1.sz / 2} stroke="var(--ink)" strokeWidth={1.5} />
        <line x1={pcx + pr} y1={pcy} x2={pcx + pr} y2={y2 - b2.sz / 2} stroke="var(--ink)" strokeWidth={1.5} />
        <circle cx={pcx} cy={pcy} r={pr} fill="var(--surface)" stroke="var(--muted)" strokeWidth={3} />
        <circle cx={pcx} cy={pcy} r={4} fill="var(--muted)" />
        {b1.el}{b2.el}
        <Arrow x1={pcx - pr - b1.sz / 2 - 12} y1={y1} x2={pcx - pr - b1.sz / 2 - 12} y2={y1 - r.T * k} color="var(--primary)" label="T" labelDx={-10} />
        <Arrow x1={pcx - pr - b1.sz / 2 - 12} y1={y1} x2={pcx - pr - b1.sz / 2 - 12} y2={y1 + m1 * G * k} color="var(--ink)" label="m₁g" labelDx={-16} labelDy={-6} />
        <Arrow x1={pcx + pr + b2.sz / 2 + 12} y1={y2} x2={pcx + pr + b2.sz / 2 + 12} y2={y2 - r.T * k} color="var(--primary)" label="T" labelDx={10} />
        <Arrow x1={pcx + pr + b2.sz / 2 + 12} y1={y2} x2={pcx + pr + b2.sz / 2 + 12} y2={y2 + m2 * G * k} color="var(--ink)" label="m₂g" labelDx={16} labelDy={-6} />
      </>
    );
  }
  const dir = !r.moves ? "stays at rest" : mode === "table" ? "the hanging mass falls" : r.a > 0 ? "the right mass falls" : "the left mass falls";
  return (
    <SimShell
      subject="physics"
      title={mode === "table" ? "Cart on a table and a hanging mass" : "Atwood machine"}
      onReset={() => { setMode(init.mode); setM1(init.m1); setM2(init.m2); setMu(init.mu); restart(); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mode === "table" ? "Table and pulley" : "Atwood machine"} with ${fmt(m1, 1)} kg and ${fmt(m2, 1)} kg: acceleration ${fmt(Math.abs(r.a), 2)} m/s², tension ${fmt(r.T, 2)} N; ${dir}.`} className="block h-auto w-full select-none">
          {scene}
          <text x={10} y={H - 8} fontSize="12" fill="var(--muted)">t = {fmt(t, 2)} s · speed {fmt(Math.abs(v), 2)} m/s</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Setup" value={mode} options={[{ value: "table", label: "Table + pulley" }, { value: "atwood", label: "Atwood machine" }]} onChange={change(setMode)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label={mode === "table" ? "Cart m₁" : "Left m₁"} value={m1} min={0.5} max={10} step={0.5} unit="kg" onChange={change(setM1)} />
            <Slider label={mode === "table" ? "Hanging m₂" : "Right m₂"} value={m2} min={0.5} max={10} step={0.5} unit="kg" onChange={change(setM2)} />
          </div>
          {mode === "table" && <Slider label="Table friction μ" value={mu} min={0} max={1} step={0.05} onChange={change(setMu)} />}
          <PlayControls running={running} playLabel="Release" done={r.moves && t >= tEnd} onToggle={() => setRunning((q) => !q && r.moves)} onRestart={() => { setT(0); setRunning(r.moves); }} />
        </>
      }
      readouts={[
        { label: "Acceleration", value: `${fmt(Math.abs(r.a), 2)} m/s²`, emphasis: true },
        { label: "Tension", value: `${fmt(r.T, 2)} N`, emphasis: true },
        { label: "Weight of m₂", value: `${fmt(m2 * G, 2)} N` },
        { label: mode === "table" ? "Friction on cart" : "Weight of m₁", value: `${fmt(mode === "table" ? r.friction : m1 * G, 2)} N` },
        { label: "Motion", value: dir },
      ]}
      assumptions={[
        "Ideal string (massless, does not stretch) over a massless, frictionless pulley: both objects share one acceleration and the tension is the same everywhere.",
        "Whole system: a = (driving weight − resisting force)/(m₁ + m₂). Table: a = (m₂g − μm₁g)/(m₁ + m₂). Atwood: a = (m₂ − m₁)g/(m₁ + m₂).",
        "Friction uses one coefficient μ for starting and sliding. g = 9.8 m/s². Force arrows share one scale.",
        "Release starts from rest; the motion stops before anything reaches the pulley.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// A rope with mass pulls a block: tension varies along the rope
// ---------------------------------------------------------------------------

/** Tension at distance x (m) from the block along a rope of mass mr and length L pulled by F. */
export function ropeTension(F: number, mb: number, mr: number, L: number, x: number) {
  const a = F / (mb + mr);
  const xx = Math.min(L, Math.max(0, x));
  return { a, T: (mb + (mr * xx) / L) * a };
}

export function MassiveRope({ params }: SimProps) {
  const init = { F: num(params, "force", 20, 5, 50), mb: num(params, "block", 3, 0.5, 10), mr: num(params, "rope", 1, 0, 5), x: num(params, "x", 1, 0, 2) };
  const [F, setF] = useState(init.F);
  const [mb, setMb] = useState(init.mb);
  const [mr, setMr] = useState(init.mr);
  const [x, setX] = useState(init.x);
  const L = 2;
  const { a, T } = ropeTension(F, mb, mr, L, x);
  const T0 = ropeTension(F, mb, mr, L, 0).T;
  const H = 300;
  const rx0 = 120, rx1 = 400, ry = 100;
  const sx = (xx: number) => rx0 + (xx / L) * (rx1 - rx0);
  const k = 2.4; // px per N
  const segs = 24;
  const cut = sx(x);
  return (
    <SimShell
      subject="physics"
      title="Tension along a rope with mass"
      onReset={() => { setF(init.F); setMb(init.mb); setMr(init.mr); setX(init.x); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${fmt(F)} N pull drags a ${fmt(mr, 1)} kg rope and a ${fmt(mb, 1)} kg block at ${fmt(a, 2)} m/s². Tension is ${fmt(T0, 2)} N at the block, ${fmt(T, 2)} N at ${fmt(x, 2)} m along the rope, and ${fmt(F, 2)} N at the hand.`} className="block h-auto w-full select-none">
          <line x1={0} y1={ry + 30} x2={W} y2={ry + 30} stroke="var(--muted)" strokeWidth={2} />
          <rect x={rx0 - 80} y={ry - 30} width={80} height={60} rx={5} fill="var(--physics)" opacity={0.85} />
          <text x={rx0 - 40} y={ry + 5} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{fmt(mb, 1)} kg</text>
          {Array.from({ length: segs }, (_, i) => {
            const xa = (i / segs) * L, xb = ((i + 1) / segs) * L;
            const tm = ropeTension(F, mb, mr, L, (xa + xb) / 2).T;
            const gap = Math.abs(xa - x) < 1e-9 || Math.abs(xb - x) < 1e-9 ? 0 : 0;
            return <line key={i} x1={sx(xa) + gap} y1={ry} x2={sx(xb)} y2={ry} stroke="var(--chem)" strokeWidth={2 + (6 * tm) / 50} strokeOpacity={0.35 + (0.65 * tm) / Math.max(F, 1)} />;
          })}
          <circle cx={rx1 + 6} cy={ry} r={9} fill="var(--ink)" />
          <Arrow x1={rx1 + 16} y1={ry} x2={rx1 + 16 + F * k * 0.6} y2={ry} color="var(--primary)" label={`F = ${fmt(F)} N`} labelPos="mid" labelDy={-26} />
          <line x1={cut} y1={ry - 26} x2={cut} y2={ry + 26} stroke="var(--ink)" strokeDasharray="3 3" />
          <Arrow x1={cut - 3} y1={ry - 16} x2={cut - 3 - T * k * 0.6} y2={ry - 16} color="var(--danger)" />
          <Arrow x1={cut + 3} y1={ry - 16} x2={cut + 3 + T * k * 0.6} y2={ry - 16} color="var(--danger)" />
          <text x={cut} y={ry - 32} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--danger)">pair: {fmt(T, 1)} N each way</text>
          <Arrow x1={rx0 - 40} y1={ry - 46} x2={rx0 - 40 + a * 8} y2={ry - 46} color="var(--success)" label={`a = ${fmt(a, 2)} m/s²`} labelPos="mid" labelDy={-20} />
          <Plot x={60} y={170} w={W - 80} h={90} xDom={[0, L]} yDom={[0, Math.max(F, 1) * 1.1]} xLabel="distance from block (m)" yLabel="tension (N)" xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[0, Number(F.toFixed(1))]}
            series={[{ pts: [[0, T0], [L, F]], color: "var(--chem)", width: 2.5 }]}>
            {(px, py) => <circle cx={px(x)} cy={py(T)} r={5} fill="var(--danger)" />}
          </Plot>
        </svg>
      }
      controls={
        <>
          <Slider label="Pull F" value={F} min={5} max={50} step={1} unit="N" onChange={setF} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Block mass" value={mb} min={0.5} max={10} step={0.5} unit="kg" onChange={setMb} />
            <Slider label="Rope mass" value={mr} min={0} max={5} step={0.25} unit="kg" onChange={setMr} />
          </div>
          <Slider label="Look at the rope at" value={x} min={0} max={L} step={0.05} unit="m from block" onChange={setX} />
        </>
      }
      readouts={[
        { label: "Acceleration F/(m_block + m_rope)", value: `${fmt(a, 2)} m/s²`, emphasis: true },
        { label: `Tension at ${fmt(x, 2)} m`, value: `${fmt(T, 2)} N`, emphasis: true },
        { label: "Tension at the block", value: `${fmt(T0, 2)} N` },
        { label: "Tension at the hand", value: `${fmt(F, 2)} N` },
      ]}
      assumptions={[
        "Frictionless floor; the rope is uniform (λ = m_rope / 2 m) and stays straight and horizontal.",
        "Everything shares a = F/(m_block + m_rope). The rope at distance x must accelerate the block plus the rope behind it, so T(x) = (m_block + λx)a.",
        "At the dashed cut, the two pieces pull on each other with equal and opposite forces (a third-law pair). With a massless rope the tension is the same everywhere.",
      ]}
    />
  );
}
