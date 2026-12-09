// p1 mechanics, part 2: circular motion. A ball whirled on a string (with an optional
// tangential acceleration and a string you can cut) and a car on a banked curve.

import { Scissors } from "lucide-react";
import { useState } from "react";
import { Button } from "../../ui";
import { fmt, num, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, G, PlayControls, W } from "./p1-common";

// ---------------------------------------------------------------------------
// Ball on a string
// ---------------------------------------------------------------------------

/** Accelerations and string tension for circular motion at speed v on radius r with tangential acceleration at. */
export function circular(m: number, r: number, v: number, at = 0) {
  const ac = (v * v) / r;
  return { ac, at, a: Math.hypot(ac, at), F: m * ac, period: v > 0 ? (2 * Math.PI * r) / v : Infinity, omega: v / r };
}

interface CircState { th: number; v: number; cut: null | { x: number; y: number; vx: number; vy: number; t: number } }

const SLOW = 0.25; // animation runs at a quarter of real time

export function CircularMotion({ params }: SimProps) {
  const init = { r: num(params, "radius", 1.2, 0.5, 3), v: num(params, "speed", 4, 0.5, 10), m: num(params, "mass", 0.5, 0.1, 2), at: num(params, "at", 0, -2, 2) };
  const [r, setR] = useState(init.r);
  const [v0, setV0] = useState(init.v);
  const [m, setM] = useState(init.m);
  const [at, setAt] = useState(init.at);
  const fresh = (v = v0): CircState => ({ th: 0, v, cut: null });
  const [s, setS] = useState<CircState>(() => fresh(init.v));
  const [running, setRunning] = useState(false);
  const ppm = 46;
  const cx = 200, cy = 160;
  useAnimation(running, (dtReal) => setS((p) => {
    const dt = dtReal * SLOW;
    if (p.cut) {
      const c = { ...p.cut, x: p.cut.x + p.cut.vx * dt, y: p.cut.y + p.cut.vy * dt, t: p.cut.t + dt };
      if (Math.hypot(c.x, c.y) > 7 || c.t > 4) setRunning(false);
      return { ...p, cut: c };
    }
    let v = p.v + at * dt;
    if (v <= 0) { v = 0; setRunning(false); }
    v = Math.min(v, 15);
    return { th: (p.th + ((p.v + v) / 2 / r) * dt) % (2 * Math.PI), v, cut: null };
  }));
  const c = circular(m, r, s.v, at);
  // ball position (world, y up); counterclockwise motion
  const bx = s.cut ? s.cut.x : r * Math.cos(s.th), by = s.cut ? s.cut.y : r * Math.sin(s.th);
  const P = (x: number, y: number) => [cx + x * ppm, cy - y * ppm] as const;
  const [px, py] = P(bx, by);
  const ux = -Math.sin(s.th), uy = Math.cos(s.th); // tangent (direction of motion)
  const vk = 8, ak = 3, cap = 120;
  const capLen = (L: number) => Math.min(L, cap);
  const vLen = capLen(s.v * vk);
  const acLen = capLen(c.ac * ak), atLen = capLen(Math.abs(at) * ak);
  const ax = -Math.cos(s.th) * c.ac + ux * at, ay = -Math.sin(s.th) * c.ac + uy * at;
  const aMag = Math.hypot(ax, ay);
  const aLen = capLen(aMag * ak);
  const cutNow = () => setS((p) => p.cut ? p : { ...p, cut: { x: r * Math.cos(p.th), y: r * Math.sin(p.th), vx: -Math.sin(p.th) * p.v, vy: Math.cos(p.th) * p.v, t: 0 } });
  const restart = () => { setRunning(false); setS(fresh()); };
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); setRunning(false); setS(fresh(fn === setV0 ? v : v0)); };
  const H = 320;
  const cutStart = s.cut ? P(s.cut.x - s.cut.vx * s.cut.t, s.cut.y - s.cut.vy * s.cut.t) : null;
  return (
    <SimShell
      subject="physics"
      title="Ball on a string"
      onReset={() => { setR(init.r); setV0(init.v); setM(init.m); setAt(init.at); setRunning(false); setS(fresh(init.v)); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={s.cut ? `The string is cut: the ball flies off in a straight line along the tangent at ${fmt(s.v, 2)} m/s.` : `Top view: a ${fmt(m, 1)} kg ball moves on a ${fmt(r, 1)} m circle at ${fmt(s.v, 2)} m/s. Velocity is tangent to the circle; centripetal acceleration ${fmt(c.ac, 2)} m/s² points to the center; string tension ${fmt(c.F, 2)} N.`} className="block h-auto w-full select-none">
          <circle cx={cx} cy={cy} r={r * ppm} fill="none" stroke="var(--line)" strokeWidth={2} strokeDasharray="5 5" />
          <circle cx={cx} cy={cy} r={5} fill="var(--ink)" />
          {!s.cut && <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--muted)" strokeWidth={2} />}
          {cutStart && <line x1={cutStart[0]} y1={cutStart[1]} x2={px} y2={py} stroke="var(--physics)" strokeWidth={1.5} strokeDasharray="3 4" />}
          <circle cx={px} cy={py} r={10} fill="var(--physics)" />
          {s.cut ? (
            <Arrow x1={px} y1={py} x2={px + (s.cut.vx / Math.max(s.v, 1e-9)) * vLen} y2={py - (s.cut.vy / Math.max(s.v, 1e-9)) * vLen} color="var(--success)" label="v" />
          ) : (
            <>
              <Arrow x1={px} y1={py} x2={px + ux * vLen} y2={py - uy * vLen} color="var(--success)" label="v" />
              <Arrow x1={px} y1={py} x2={px - Math.cos(s.th) * acLen} y2={py + Math.sin(s.th) * acLen} color="var(--chem)" label="a꜀" dashed={c.ac * ak > cap} />
              {at !== 0 && <Arrow x1={px} y1={py} x2={px + Math.sign(at) * ux * atLen} y2={py - Math.sign(at) * uy * atLen} color="var(--warning)" label="aₜ" />}
              {at !== 0 && aMag > 0 && <Arrow x1={px} y1={py} x2={px + (ax / aMag) * aLen} y2={py - (ay / aMag) * aLen} color="var(--danger)" label="a" dashed={aMag * ak > cap} />}
            </>
          )}
          <g fontSize="11" fill="var(--muted)">
            <text x={W - 10} y={22} textAnchor="end">top view, ¼ speed</text>
            <text x={W - 10} y={40} textAnchor="end" fill="var(--success)">v: 8 px per m/s</text>
            <text x={W - 10} y={56} textAnchor="end" fill="var(--chem)">a: 3 px per m/s²</text>
            <text x={W - 10} y={72} textAnchor="end">dashed = longer than drawn</text>
          </g>
          {s.cut && <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--ink)">No string, no inward force: the ball moves in a straight line along the tangent.</text>}
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Radius" value={r} min={0.5} max={3} step={0.1} unit="m" onChange={change(setR)} />
            <Slider label="Start speed" value={v0} min={0.5} max={10} step={0.5} unit="m/s" onChange={change(setV0)} />
            <Slider label="Mass" value={m} min={0.1} max={2} step={0.1} unit="kg" onChange={setM} />
            <Slider label="Tangential accel." value={at} min={-2} max={2} step={0.25} unit="m/s²" onChange={change(setAt)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <PlayControls running={running} onToggle={() => setRunning((q) => !q)} onRestart={restart} />
            <Button variant="danger" onClick={() => { cutNow(); setRunning(true); }} disabled={!!s.cut}><Scissors aria-hidden className="size-4" /> Cut the string</Button>
          </div>
        </>
      }
      readouts={[
        { label: "Speed", value: `${fmt(s.v, 2)} m/s` },
        { label: "Period 2πr/v", value: s.cut ? "—" : Number.isFinite(c.period) ? `${fmt(c.period, 2)} s` : "—" },
        { label: "Centripetal a꜀ = v²/r", value: s.cut ? "0 m/s²" : `${fmt(c.ac, 2)} m/s²`, emphasis: true },
        { label: "Tension mv²/r", value: s.cut ? "0 N" : `${fmt(c.F, 2)} N`, emphasis: true },
        { label: "Tangential aₜ", value: s.cut ? "0 m/s²" : `${fmt(at, 2)} m/s²` },
        { label: "Total |a|", value: s.cut ? "0 m/s²" : `${fmt(c.a, 2)} m/s²` },
      ]}
      assumptions={[
        "Seen from above on a frictionless table, so gravity plays no part; the string's tension is the only horizontal force.",
        "Centripetal acceleration v²/r points to the center; tangential acceleration dv/dt changes the speed. Total a = √(a꜀² + aₜ²).",
        "When the string is cut the net force is zero, so the ball keeps its velocity: it leaves along the tangent, not outward.",
        "The animation runs at ¼ of real time. Arrows are to scale up to 120 px; dashed arrows are longer than drawn.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Banked curve
// ---------------------------------------------------------------------------

/**
 * Car on a curve banked at deg. Returns the normal force and the friction needed (f > 0 points
 * down the slope, toward the center; f < 0 points up the slope).
 */
export function banked(m: number, deg: number, r: number, v: number, mus: number, g = G) {
  const th = (deg * Math.PI) / 180;
  const ac = (v * v) / r;
  const N = m * (g * Math.cos(th) + ac * Math.sin(th));
  const f = m * (ac * Math.cos(th) - g * Math.sin(th));
  const needMu = N > 0 ? Math.abs(f) / N : Infinity;
  return { ac, N, f, needMu, holds: needMu <= mus + 1e-9, design: Math.sqrt(r * g * Math.tan(th)), Fc: m * ac };
}

export function BankedCurve({ params }: SimProps) {
  const init = { deg: num(params, "angle", 15, 0, 45), r: num(params, "radius", 100, 20, 200), v: num(params, "speed", 20, 0, 40), mus: num(params, "mus", 0.5, 0, 1), m: num(params, "mass", 1000, 500, 2000) };
  const [deg, setDeg] = useState(init.deg);
  const [r, setR] = useState(init.r);
  const [v, setV] = useState(init.v);
  const [mus, setMus] = useState(init.mus);
  const [m, setM] = useState(init.m);
  const b = banked(m, deg, r, v, mus);
  const th = (deg * Math.PI) / 180;
  const H = 300;
  const ox = 250, oy = 190; // car contact point
  const L = 220;
  const ex = Math.cos(th), ey = -Math.sin(th); // up-slope direction (svg), toward the outside (right)
  const nx = -Math.sin(th), ny = -Math.cos(th); // surface normal (svg)
  const carH = 34, carW = 70;
  const ccx = ox + nx * (carH / 2), ccy = oy + ny * (carH / 2);
  const k = 70 / (m * G);
  const fx = -ex * b.f, fy = -ey * b.f; // f > 0 points down the slope
  const verdict = b.holds ? (Math.abs(b.f) < 1e-6 * m ? "holds with no friction" : "holds the curve") : b.f > 0 ? "skids outward (up the bank)" : "slides inward (down the bank)";
  return (
    <SimShell
      subject="physics"
      title="Car on a banked curve"
      onReset={() => { setDeg(init.deg); setR(init.r); setV(init.v); setMus(init.mus); setM(init.m); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Cross-section of a curve banked at ${fmt(deg)}°, radius ${fmt(r)} m, speed ${fmt(v)} m/s. Normal force ${fmt(b.N, 0)} N; friction needed ${fmt(Math.abs(b.f), 0)} N ${b.f >= 0 ? "down" : "up"} the slope; design speed ${fmt(b.design, 1)} m/s. The car ${verdict}.`} className="block h-auto w-full select-none">
          <path d={`M${ox - ex * L * 0.55},${oy - ey * L * 0.55} L${ox + ex * L * 0.6},${oy + ey * L * 0.6} L${ox + ex * L * 0.6},${H - 20} L${ox - ex * L * 0.55},${H - 20} Z`} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.5} />
          <text x={ox - ex * L * 0.55 + 30} y={oy - ey * L * 0.55 - 8} fontSize="11" fill="var(--muted)">{fmt(deg)}°</text>
          <g transform={`rotate(${-deg} ${ccx} ${ccy})`}>
            <rect x={ccx - carW / 2} y={ccy - carH / 2} width={carW} height={carH} rx={8} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={2} />
          </g>
          <Arrow x1={ccx} y1={ccy} x2={ccx} y2={ccy + m * G * k} color="var(--ink)" label="mg" labelDx={18} labelDy={-6} />
          <Arrow x1={ccx} y1={ccy} x2={ccx + nx * b.N * k} y2={ccy + ny * b.N * k} color="var(--success)" label="N" />
          <Arrow x1={ox} y1={oy} x2={ox + fx * k} y2={oy + fy * k} color="var(--chem)" label="f" />
          <Arrow x1={ccx - 30} y1={ccy - 105} x2={ccx - 30 - b.Fc * k} y2={ccy - 105} color="var(--danger)" dashed label="net = mv²/r" labelPos="mid" labelDy={-24} />
          <text x={12} y={24} fontSize="12" fill="var(--ink)">← center of the curve</text>
          <text x={W - 12} y={24} textAnchor="end" fontSize="12" fontWeight="700" fill={b.holds ? "var(--success)" : "var(--danger)"}>{verdict}</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Bank angle" value={deg} min={0} max={45} step={1} unit="°" onChange={setDeg} />
            <Slider label="Radius" value={r} min={20} max={200} step={5} unit="m" onChange={setR} />
            <Slider label="Speed" value={v} min={0} max={40} step={1} unit="m/s" onChange={setV} />
            <Slider label="Tire grip μs" value={mus} min={0} max={1} step={0.05} onChange={setMus} />
          </div>
          <Slider label="Car mass" value={m} min={500} max={2000} step={100} unit="kg" onChange={setM} />
          <Button variant="secondary" size="sm" onClick={() => setV(Math.round(b.design))}>Drive at the design speed</Button>
        </>
      }
      readouts={[
        { label: "Design speed √(rg tan θ)", value: `${fmt(b.design, 1)} m/s`, emphasis: true },
        { label: "Needed inward force mv²/r", value: `${fmt(b.Fc, 0)} N` },
        { label: "Normal force", value: `${fmt(b.N, 0)} N` },
        { label: "Friction needed", value: Math.abs(b.f) < 0.5 ? "0 N" : `${fmt(Math.abs(b.f), 0)} N ${b.f > 0 ? "down slope" : "up slope"}` },
        { label: "μ needed vs available", value: `${fmt(b.needMu, 2)} vs ${fmt(mus, 2)}`, emphasis: true },
      ]}
      assumptions={[
        "Cross-section of a flat, circular curve; the center is to the left. g = 9.8 m/s².",
        "Vertical: N cos θ − f sin θ = mg. Toward the center: N sin θ + f cos θ = mv²/r (f measured down the slope).",
        "At the design speed v = √(rg tan θ) no friction is needed; faster needs friction down the slope, slower needs it up the slope.",
        "The car holds if the friction needed is at most μs·N. Arrows share one scale (mg = 70 px).",
      ]}
    />
  );
}
