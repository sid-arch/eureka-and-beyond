// Group p4 electrostatics simulations: charging an electroscope, charge sharing between
// connected spheres, the potential energy of point charges, and energy conservation for
// charges accelerated by plates or fired at a fixed charge.

import { useRef, useState, type PointerEvent } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { Button } from "../../ui";
import { Arrow, ArrowDefs, E_CHARGE, K_E, PlayButton, W, arrowKeys, pickBool, pickOpt, sci } from "./p4-common";

// ===========================================================================
// 1. Charging by friction, conduction and induction (electroscope)
// ===========================================================================

export type RodKind = "rubber" | "glass";
export type RodPos = "far" | "near" | "touch";
export interface ChargeLedger { rod: number; cloth: number; scope: number; ground: number }

/** One rub moves 2 units of charge: rubber takes electrons from fur (rod −), glass gives them to silk (rod +). Rod is capped at ±8. */
export function rub(s: ChargeLedger, kind: RodKind): ChargeLedger {
  const dq = kind === "rubber" ? -2 : 2;
  if (Math.abs(s.rod + dq) > 8) return s;
  return { ...s, rod: s.rod + dq, cloth: s.cloth - dq };
}
/** Charge pushed toward the knob (positive = knob gains) by a rod's presence: polarization. */
export const inducedShift = (rod: number, pos: RodPos) => (pos === "far" ? 0 : -Math.trunc(rod / 2));
/** Split of the electroscope's net charge between knob and leaves. */
export function scopeSplit(scope: number, shift: number) {
  const half = scope >= 0 ? Math.round(scope / 2) : -Math.round(-scope / 2);
  const leaves = half - shift;
  return { knob: scope - leaves, leaves };
}
/** Touching: half of the rod's excess (rounded toward zero) moves onto the electroscope. */
export function touch(s: ChargeLedger): ChargeLedger {
  const t = Math.trunc(s.rod / 2);
  return { ...s, rod: s.rod - t, scope: s.scope + t };
}
/** Grounded: Earth supplies or absorbs charge until the leaves (the far side) are neutral. */
export function settleGround(s: ChargeLedger, pos: RodPos, grounded: boolean): ChargeLedger {
  if (!grounded) return s;
  const target = 2 * inducedShift(s.rod, pos);
  const d = target - s.scope;
  return { ...s, scope: s.scope + d, ground: s.ground - d };
}

const chargeLabel = (q: number) => (q === 0 ? "0 (neutral)" : `${q > 0 ? "+" : "−"}${Math.abs(q)}`);

function Charges({ n, x, y, dx = 0, dy = 0, r = 6 }: { n: number; x: number; y: number; dx?: number; dy?: number; r?: number }) {
  const pos = n > 0;
  return (
    <g>
      {Array.from({ length: Math.abs(n) }, (_, i) => {
        const cx = x + dx * i, cy = y + dy * i;
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill={pos ? "var(--danger)" : "var(--primary)"} opacity={0.9} />
            <path d={pos ? `M${cx - 3.5},${cy} L${cx + 3.5},${cy} M${cx},${cy - 3.5} L${cx},${cy + 3.5}` : `M${cx - 3.5},${cy} L${cx + 3.5},${cy}`} stroke="#fff" strokeWidth={1.6} />
          </g>
        );
      })}
    </g>
  );
}

export function ChargingElectroscope({ params }: SimProps) {
  const initKind = pickOpt<RodKind>(params, "rod", "rubber", ["rubber", "glass"]);
  const initRubs = Math.round(num(params, "rubs", 0, 0, 4));
  const initPos = pickOpt<RodPos>(params, "position", "far", ["far", "near", "touch"]);
  const initGround = pickBool(params, "grounded", false);
  const initScope = Math.round(num(params, "scope", 0, -8, 8));
  const init = (): ChargeLedger => {
    let s: ChargeLedger = { rod: 0, cloth: 0, scope: initScope, ground: -initScope };
    for (let i = 0; i < initRubs; i++) s = rub(s, initKind);
    return settleGround(s, initPos, initGround);
  };
  const [kind, setKind] = useState<RodKind>(initKind);
  const [s, setS] = useState<ChargeLedger>(init);
  const [pos, setPos] = useState<RodPos>(initPos);
  const [grounded, setGrounded] = useState(initGround);
  const [note, setNote] = useState("Rub the rod with the cloth to charge it by friction.");

  const update = (next: ChargeLedger, p: RodPos, g: boolean, msg: string) => {
    setS(settleGround(next, p, g));
    setNote(msg);
  };
  const onRub = () => {
    const n = rub(s, kind);
    if (n === s) { setNote("The rod is as charged as it gets in this model."); return; }
    update(n, pos, grounded, kind === "rubber" ? "Rubbing moved electrons from the fur to the rubber rod: rod −, fur +, total unchanged." : "Rubbing moved electrons from the glass rod to the silk: rod +, silk −, total unchanged.");
  };
  const onPos = (p: RodPos) => {
    let n = s;
    let msg = "";
    if (p === "touch" && pos !== "touch") {
      n = touch(s);
      msg = s.rod === 0 ? "A neutral rod has nothing to share." : "Contact: some of the rod's excess charge spreads onto the electroscope, which now has the same sign as the rod.";
    } else if (p === "near") {
      msg = s.rod === 0 ? "The rod is neutral, so nothing is induced." : `Polarization: the ${s.rod < 0 ? "negative" : "positive"} rod ${s.rod < 0 ? "pushes electrons down into the leaves" : "pulls electrons up to the knob"}, so the leaves spread although the net charge is unchanged.`;
    } else if (p === "far") {
      msg = "The rod is far away; only the electroscope's own net charge spreads the leaves.";
    }
    setPos(p);
    update(n, p, grounded, msg);
  };
  const onGround = () => {
    const g = !grounded;
    setGrounded(g);
    update(s, pos, g, g ? "Grounded: Earth supplies or absorbs electrons until the far side (the leaves) is neutral." : "Ground removed: the electroscope keeps whatever net charge it has now.");
  };
  const reset = () => { setKind(initKind); setS(init()); setPos(initPos); setGrounded(initGround); setNote("Rub the rod with the cloth to charge it by friction."); };

  const shift = inducedShift(s.rod, pos);
  const { knob, leaves } = scopeSplit(s.scope, shift);
  const ang = (Math.min(55, 7 * Math.abs(leaves)) * Math.PI) / 180;
  const H = 280;
  const kx = 320, ky = 78; // knob centre
  const tipX = pos === "far" ? 120 : pos === "near" ? 268 : 300;
  const hingeY = 176, leafL = 64;
  const leafL1 = [kx - 3 - leafL * Math.sin(ang), hingeY + leafL * Math.cos(ang)];
  const leafR1 = [kx + 3 + leafL * Math.sin(ang), hingeY + leafL * Math.cos(ang)];
  const cloth = kind === "rubber" ? "fur" : "silk";
  const leavesL = Math.ceil(Math.abs(leaves) / 2) * Math.sign(leaves);
  const leavesR = leaves - leavesL;
  const total = s.rod + s.cloth + s.scope + s.ground;
  return (
    <SimShell
      subject="physics"
      title="Charging an electroscope"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Rod charge ${chargeLabel(s.rod)}, ${cloth} ${chargeLabel(s.cloth)}, electroscope net ${chargeLabel(s.scope)} with knob ${chargeLabel(knob)} and leaves ${chargeLabel(leaves)}. Rod is ${pos === "touch" ? "touching the knob" : pos}. ${grounded ? "Electroscope is grounded." : ""} Leaves spread ${fmt((ang * 180) / Math.PI * 2, 0)} degrees apart.`} className="block h-auto w-full select-none">
          {/* jar */}
          <rect x={kx - 70} y={128} width={140} height={136} rx={16} fill="var(--physics)" opacity={0.06} stroke="var(--line)" strokeWidth={2} />
          <rect x={kx - 26} y={118} width={52} height={14} rx={3} fill="var(--sunken)" stroke="var(--line)" />
          {/* stem and knob */}
          <line x1={kx} y1={ky + 18} x2={kx} y2={hingeY} stroke="var(--muted)" strokeWidth={5} />
          <circle cx={kx} cy={ky} r={20} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={2.5} />
          {/* leaves */}
          <line x1={kx - 3} y1={hingeY} x2={leafL1[0]} y2={leafL1[1]} stroke="var(--warning)" strokeWidth={5} strokeLinecap="round" />
          <line x1={kx + 3} y1={hingeY} x2={leafR1[0]} y2={leafR1[1]} stroke="var(--warning)" strokeWidth={5} strokeLinecap="round" />
          <Charges n={knob} x={kx - Math.min(4, Math.abs(knob) - 1) * 6} y={ky} dx={12} r={5.5} />
          {Math.abs(knob) > 5 && <Charges n={Math.sign(knob) * (Math.abs(knob) - 5)} x={kx - 9} y={ky + 13} dx={12} r={5} />}
          {[leavesL, leavesR].map((n, side) => {
            const sg = side === 0 ? -1 : 1;
            return Array.from({ length: Math.abs(n) }, (_, i) => {
              const f = (i + 1.3) / 5.5;
              const x = kx + sg * (3 + leafL * f * Math.sin(ang)) + sg * 9 * Math.cos(ang);
              const y = hingeY + leafL * f * Math.cos(ang) - 9 * Math.sin(ang) * 0;
              return <Charges key={`${side}-${i}`} n={Math.sign(n)} x={x} y={y} r={5} />;
            });
          })}
          {/* ground */}
          {grounded && (
            <g>
              <path d={`M${kx + 20},${ky} L${kx + 120},${ky} L${kx + 120},${H - 30}`} fill="none" stroke="var(--success)" strokeWidth={2.5} />
              <path d={`M${kx + 104},${H - 30} h32 M${kx + 110},${H - 24} h20 M${kx + 116},${H - 18} h8`} stroke="var(--success)" strokeWidth={2.5} />
              <text x={kx + 126} y={ky - 8} fontSize="12" textAnchor="end" fill="var(--success)">to ground</text>
            </g>
          )}
          {/* rod */}
          <rect x={tipX - 170} y={ky - 9} width={170} height={18} rx={9} fill={kind === "rubber" ? "var(--ink)" : "var(--physics)"} opacity={kind === "rubber" ? 0.75 : 0.35} />
          <Charges n={s.rod} x={tipX - 12} y={ky} dx={-17} r={6} />
          <text x={tipX - 85} y={ky - 16} fontSize="12" textAnchor="middle" fill="var(--muted)">{kind} rod</text>
          {/* cloth */}
          <rect x={22} y={196} width={150} height={50} rx={12} fill={kind === "rubber" ? "var(--chem)" : "var(--math)"} opacity={0.22} />
          <text x={97} y={262} fontSize="12" textAnchor="middle" fill="var(--muted)">{cloth}</text>
          <Charges n={s.cloth} x={42} y={221} dx={17} r={6} />
          {pos === "near" && s.rod !== 0 && <text x={tipX + 6} y={ky + 30} fontSize="11" fill="var(--muted)">no contact</text>}
        </svg>
      }
      controls={
        <>
          <Segmented label="Rod and cloth" value={kind} options={[{ value: "rubber", label: "Rubber + fur" }, { value: "glass", label: "Glass + silk" }]} onChange={(k) => { if (k !== kind) { setKind(k); setS({ rod: 0, cloth: 0, scope: s.scope, ground: s.ground }); setNote(`New ${k} rod: neutral until rubbed.`); } }} />
          <Button variant="secondary" onClick={onRub}>Rub the rod with the {cloth}</Button>
          <Segmented label="Rod position" value={pos} options={[{ value: "far", label: "Far" }, { value: "near", label: "Near knob" }, { value: "touch", label: "Touching" }]} onChange={onPos} />
          <Button variant={grounded ? "primary" : "secondary"} aria-pressed={grounded} onClick={onGround}>{grounded ? "Remove ground" : "Ground the electroscope"}</Button>
        </>
      }
      readouts={[
        { label: "Rod", value: chargeLabel(s.rod) },
        { label: `${cloth[0].toUpperCase()}${cloth.slice(1)}`, value: chargeLabel(s.cloth) },
        { label: "Electroscope (net)", value: chargeLabel(s.scope), emphasis: true },
        { label: "Knob / leaves", value: `${chargeLabel(knob)} / ${chargeLabel(leaves)}` },
        { label: "Charge given to Earth", value: chargeLabel(s.ground) },
        { label: "Total of everything", value: chargeLabel(total) },
      ]}
      footer={<p className="rounded-lg bg-sunken px-3 py-2 text-sm" aria-live="polite">{note}</p>}
      assumptions={[
        "Each symbol is one unit of excess charge (in reality billions of electrons). Only electrons move; red + marks show where electrons are missing.",
        "Each rub transfers 2 units. On contact, half of the rod's excess moves to the electroscope; rods are insulators, so they keep the rest.",
        "The leaves' spread grows with the charge on the leaves. Grounding lets Earth supply or absorb electrons until the far side (the leaves) is neutral.",
      ]}
    />
  );
}

// ===========================================================================
// 2. Charge redistribution between connected conducting spheres
// ===========================================================================

/** Connected spheres reach one potential: q₁/r₁ = q₂/r₂ with q₁ + q₂ conserved. Charges in nC, radii in cm. */
export function shareCharge(q1: number, q2: number, r1: number, r2: number) {
  const Q = q1 + q2;
  const f1 = Q * (r1 / (r1 + r2));
  return { q1: f1, q2: Q - f1 };
}
/** Potential (V), surface charge density (nC/m²) and surface field (V/m) of a sphere with q nC and radius r cm. */
export function sphereStats(q: number, r: number) {
  const qC = q * 1e-9, rm = r / 100;
  return { V: (K_E * qC) / rm, sigma: q / (4 * Math.PI * rm * rm), E: (K_E * qC) / (rm * rm) };
}

export function ChargeSharing({ params }: SimProps) {
  const p0 = { r1: num(params, "r1", 10, 2, 30), r2: num(params, "r2", 30, 2, 30), q1: num(params, "q1", 10, -10, 10), q2: num(params, "q2", 0, -10, 10) };
  const [r1, setR1] = useState(p0.r1);
  const [r2, setR2] = useState(p0.r2);
  const [q1i, setQ1] = useState(p0.q1);
  const [q2i, setQ2] = useState(p0.q2);
  const [f, setF] = useState(pickBool(params, "connected", false) ? 1 : 0);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const fin = shareCharge(q1i, q2i, r1, r2);
  useAnimation(running, (dt) => setF((x) => { const n = Math.min(1, x + dt * 0.6); if (n >= 1) setRunning(false); return n; }));
  const ease = 1 - (1 - f) ** 3;
  const q1 = q1i + (fin.q1 - q1i) * ease, q2 = q2i + (fin.q2 - q2i) * ease;
  const s1 = sphereStats(q1, r1), s2 = sphereStats(q2, r2);
  const connected = f > 0;
  const edit = (set: (v: number) => void) => (v: number) => { set(v); setF(0); setRunning(false); };
  const onConnect = () => {
    if (!connected) { if (reduce) setF(1); else { setF(0.001); setRunning(true); } }
    else { setQ1(Math.round(q1 * 100) / 100); setQ2(Math.round(q2 * 100) / 100); setF(0); setRunning(false); }
  };
  const H = 280;
  const c1 = { x: 125, y: 118 }, c2 = { x: 355, y: 118 };
  const R1 = Math.max(7, r1 * 3.5), R2 = Math.max(7, r2 * 3.5);
  const Emax = Math.max(Math.abs(s1.E), Math.abs(s2.E), 1);
  const Vmax = Math.max(Math.abs(s1.V), Math.abs(s2.V), Math.abs(sphereStats(q1i, r1).V), Math.abs(sphereStats(q2i, r2).V), 1);
  const sphere = (c: { x: number; y: number }, R: number, q: number, E: number, key: string) => {
    const n = Math.round(Math.abs(q) * 2);
    const arrows = 8;
    const len = (Math.abs(E) / Emax) * 34;
    return (
      <g key={key}>
        <circle cx={c.x} cy={c.y} r={R} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={2} />
        {len > 1 && Array.from({ length: arrows }, (_, i) => {
          const a = (i / arrows) * 2 * Math.PI + Math.PI / 8;
          const out = E > 0;
          const x0 = c.x + Math.cos(a) * (R + (out ? 4 : 4 + len)), y0 = c.y + Math.sin(a) * (R + (out ? 4 : 4 + len));
          const x1 = c.x + Math.cos(a) * (R + (out ? 4 + len : 4)), y1 = c.y + Math.sin(a) * (R + (out ? 4 + len : 4));
          return <Arrow key={i} id="cs" x1={x0} y1={y0} x2={x1} y2={y1} color="phys" width={2} />;
        })}
        {Array.from({ length: n }, (_, i) => {
          const a = (i / Math.max(n, 1)) * 2 * Math.PI;
          const x = c.x + Math.cos(a) * (R - 6), y = c.y + Math.sin(a) * (R - 6);
          return <text key={i} x={x} y={y + 4} fontSize="12" fontWeight="700" textAnchor="middle" fill={q > 0 ? "var(--danger)" : "var(--primary)"}>{q > 0 ? "+" : "−"}</text>;
        })}
        <text x={c.x} y={c.y + 4} fontSize="12" textAnchor="middle" fill="var(--ink)">{fmt(q, 1)} nC</text>
      </g>
    );
  };
  const vy = scale(-Vmax, Vmax, 268, 214);
  return (
    <SimShell
      subject="physics"
      title="Charge sharing between conductors"
      onReset={() => { setR1(p0.r1); setR2(p0.r2); setQ1(p0.q1); setQ2(p0.q2); setF(0); setRunning(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sphere 1, radius ${fmt(r1, 1)} cm, has ${fmt(q1, 2)} nC at ${fmt(s1.V, 0)} V. Sphere 2, radius ${fmt(r2, 1)} cm, has ${fmt(q2, 2)} nC at ${fmt(s2.V, 0)} V. ${connected ? "They are joined by a wire." : "They are not connected."}`} className="block h-auto w-full select-none">
          <ArrowDefs id="cs" />
          <path d={`M${c1.x + R1},${c1.y} L${connected ? c2.x - R2 : (c1.x + R1 + c2.x - R2) / 2 - 8},${c1.y}`} stroke="var(--warning)" strokeWidth={3} />
          <path d={`M${connected ? c1.x + R1 : (c1.x + R1 + c2.x - R2) / 2 + 8},${c2.y} L${c2.x - R2},${c2.y}`} stroke="var(--warning)" strokeWidth={3} />
          {!connected && <text x={(c1.x + R1 + c2.x - R2) / 2} y={c1.y - 10} fontSize="11" textAnchor="middle" fill="var(--muted)">open</text>}
          {sphere(c1, R1, q1, s1.E, "a")}
          {sphere(c2, R2, q2, s2.E, "b")}
          {/* potential bars */}
          <line x1={40} x2={440} y1={vy(0)} y2={vy(0)} stroke="var(--line)" />
          <text x={36} y={vy(0) + 4} fontSize="11" textAnchor="end" fill="var(--muted)">V</text>
          <rect x={c1.x - 30} width={60} y={Math.min(vy(0), vy(s1.V))} height={Math.abs(vy(s1.V) - vy(0))} fill="var(--math)" opacity={0.7} />
          <rect x={c2.x - 30} width={60} y={Math.min(vy(0), vy(s2.V))} height={Math.abs(vy(s2.V) - vy(0))} fill="var(--math)" opacity={0.7} />
          <text x={c1.x + 36} y={vy(0) - 4} fontSize="11" fill="var(--ink)">{fmt(s1.V / 1000, 2)} kV</text>
          <text x={c2.x + 36} y={vy(0) - 4} fontSize="11" fill="var(--ink)">{fmt(s2.V / 1000, 2)} kV</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Radius 1" value={r1} min={2} max={30} step={1} unit="cm" onChange={edit(setR1)} />
            <Slider label="Radius 2" value={r2} min={2} max={30} step={1} unit="cm" onChange={edit(setR2)} />
            <Slider label="Charge 1" value={q1i} min={-10} max={10} step={0.5} unit="nC" onChange={edit(setQ1)} />
            <Slider label="Charge 2" value={q2i} min={-10} max={10} step={0.5} unit="nC" onChange={edit(setQ2)} />
          </div>
          <Button onClick={onConnect}>{connected ? "Disconnect (keep these charges)" : "Connect with a wire"}</Button>
        </>
      }
      readouts={[
        { label: "Charges q₁, q₂", value: `${fmt(q1, 2)}, ${fmt(q2, 2)} nC`, emphasis: true },
        { label: "Total charge", value: `${fmt(q1 + q2, 2)} nC` },
        { label: "Potentials V = kq/r", value: `${fmt(s1.V / 1000, 2)}, ${fmt(s2.V / 1000, 2)} kV` },
        { label: "Surface density σ₁, σ₂", value: `${fmt(s1.sigma, 0)}, ${fmt(s2.sigma, 0)} nC/m²` },
        { label: "Surface field E = kq/r²", value: `${sci(s1.E)}, ${sci(s2.E)} V/m` },
        { label: "σ₁/σ₂ (when connected = r₂/r₁)", value: s2.sigma !== 0 ? fmt(s1.sigma / s2.sigma, 2) : "—" },
      ]}
      assumptions={[
        "Two isolated conducting spheres far apart compared with their radii, so each one's potential is kq/r from its own charge alone.",
        "The thin wire carries charge until the potentials are equal, then current stops. Total charge is conserved.",
        "Symbol count is proportional to charge and spread around the circumference, so a crowded small sphere means a high surface density σ = q/(4πr²).",
      ]}
    />
  );
}

// ===========================================================================
// 3. Electric potential energy of a system of point charges
// ===========================================================================

/** Pair energy in joules for charges in μC separated by r metres. */
export const pairEnergy = (q1: number, q2: number, r: number) => (K_E * q1 * q2 * 1e-12) / r;
export function systemEnergy(charges: { q: number; x: number; y: number }[]) {
  const pairs: { i: number; j: number; r: number; U: number }[] = [];
  for (let i = 0; i < charges.length; i++)
    for (let j = i + 1; j < charges.length; j++) {
      const r = Math.hypot(charges[i].x - charges[j].x, charges[i].y - charges[j].y);
      pairs.push({ i, j, r, U: pairEnergy(charges[i].q, charges[j].q, r) });
    }
  return { pairs, total: pairs.reduce((a, p) => a + p.U, 0) };
}

const PLANE = { x0: -0.3, x1: 0.3, y0: -0.25, y1: 0.25 };
const snap = (v: number) => Math.round(v * 40) / 40;

export function ChargeAssembly({ params }: SimProps) {
  const init = () => [
    { q: num(params, "q1", 2, -5, 5), x: num(params, "x1", -0.15, -0.3, 0.3), y: num(params, "y1", -0.1, -0.25, 0.25) },
    { q: num(params, "q2", 3, -5, 5), x: num(params, "x2", 0.15, -0.3, 0.3), y: num(params, "y2", -0.1, -0.25, 0.25) },
    { q: num(params, "q3", -2, -5, 5), x: num(params, "x3", 0, -0.3, 0.3), y: num(params, "y3", 0.15, -0.25, 0.25) },
  ];
  const [cs, setCs] = useState(init);
  const [count, setCount] = useState<"2" | "3">(pickOpt(params, "count", "3", ["2", "3"] as const));
  const [graph, setGraph] = useState<"U" | "F">(pickOpt(params, "graph", "U", ["U", "F"] as const));
  const [sel, setSel] = useState(0);
  const drag = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const n = count === "3" ? 3 : 2;
  const active = cs.slice(0, n);
  const sys = systemEnergy(active);
  const H = 260;
  const sx = scale(PLANE.x0, PLANE.x1, 14, 274), sy = scale(PLANE.y0, PLANE.y1, 245, 28.3);
  const move = (i: number, x: number, y: number) => {
    const nx = Math.min(PLANE.x1, Math.max(PLANE.x0, snap(x))), ny = Math.min(PLANE.y1, Math.max(PLANE.y0, snap(y)));
    setCs((prev) => {
      const ok = prev.slice(0, n).every((c, j) => j === i || Math.hypot(c.x - nx, c.y - ny) >= 0.05 - 1e-9);
      if (!ok) return prev;
      return prev.map((c, j) => (j === i ? { ...c, x: nx, y: ny } : c));
    });
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H;
    move(drag.current, sx.invert(px), sy.invert(py));
  };
  const setQ = (i: number, q: number) => setCs((prev) => prev.map((c, j) => (j === i ? { ...c, q } : c)));
  // graph of the 1–2 pair
  const r12 = sys.pairs[0].r;
  const q1q2 = active[0].q * active[1].q;
  const gx = scale(0, 0.6, 312, 470), gTop = 40, gBot = 230;
  const Ufun = (r: number) => pairEnergy(active[0].q, active[1].q, r); // J
  const Ffun = (r: number) => (K_E * q1q2 * 1e-12) / (r * r); // N
  const f = graph === "U" ? Ufun : Ffun;
  const lim = graph === "U" ? Math.max(Math.abs(Ufun(0.05)), 1e-9) : Math.max(Math.abs(Ffun(0.05)), 1e-9);
  const gy = scale(-lim, lim, gBot, gTop);
  const clampY = (v: number) => Math.min(gBot, Math.max(gTop, gy(v)));
  let curve = "";
  for (let k = 0; k <= 80; k++) { const r = 0.035 + (0.565 * k) / 80; curve += `${k ? "L" : "M"}${gx(r).toFixed(1)},${clampY(f(r)).toFixed(1)}`; }
  let area = "";
  if (graph === "F") {
    area = `M${gx(r12)},${gy(0)}`;
    for (let k = 0; k <= 40; k++) { const r = r12 + ((0.6 - r12) * k) / 40; area += ` L${gx(r).toFixed(1)},${clampY(f(r)).toFixed(1)}`; }
    area += ` L${gx(0.6)},${gy(0)} Z`;
  }
  const mJ = (U: number) => `${fmt(U, 3)} J`;
  const selC = cs[Math.min(sel, n - 1)];
  const si = Math.min(sel, n - 1);
  return (
    <SimShell
      subject="physics"
      title="Potential energy of point charges"
      onReset={() => { setCs(init()); setSel(0); }}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${n} charges. ${sys.pairs.map((p) => `Pair ${p.i + 1}–${p.j + 1}: ${fmt(p.r, 3)} m apart, U = ${mJ(p.U)}`).join("; ")}. Total ${mJ(sys.total)}.`} className="block h-auto w-full touch-none select-none" onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
          <rect x={14} y={28} width={260} height={217} fill="var(--surface)" opacity={0.5} stroke="var(--line)" />
          {[-0.2, -0.1, 0, 0.1, 0.2].map((v) => <line key={`gx${v}`} x1={sx(v)} x2={sx(v)} y1={28} y2={245} stroke="var(--line)" />)}
          {[-0.2, -0.1, 0, 0.1, 0.2].map((v) => <line key={`gy${v}`} y1={sy(v)} y2={sy(v)} x1={14} x2={274} stroke="var(--line)" />)}
          <text x={18} y={22} fontSize="11" fill="var(--muted)">grid: 10 cm</text>
          {sys.pairs.map((p) => {
            const a = active[p.i], b = active[p.j];
            const mx = (sx(a.x) + sx(b.x)) / 2, my = (sy(a.y) + sy(b.y)) / 2;
            const col = p.U > 0 ? "var(--danger)" : p.U < 0 ? "var(--primary)" : "var(--muted)";
            return (
              <g key={`${p.i}${p.j}`}>
                <line x1={sx(a.x)} y1={sy(a.y)} x2={sx(b.x)} y2={sy(b.y)} stroke={col} strokeWidth={2} strokeDasharray="5 4" />
                <rect x={mx - 32} y={my - 10} width={64} height={18} rx={4} fill="var(--surface)" stroke={col} />
                <text x={mx} y={my + 3} fontSize="11" textAnchor="middle" fill={col}>{fmt(p.U, 3)} J</text>
              </g>
            );
          })}
          {active.map((c, i) => (
            <g key={i} tabIndex={0} role="button" aria-label={`Charge ${i + 1}, ${fmt(c.q, 1)} microcoulombs at (${fmt(c.x, 3)}, ${fmt(c.y, 3)}) m. Arrow keys move it.`}
              className="cursor-grab outline-none [&:focus-visible>circle:first-child]:stroke-[var(--ink)]"
              onKeyDown={arrowKeys(0.025, (dx, dy) => { setSel(i); move(i, c.x + dx, c.y + dy); })}
              onFocus={() => setSel(i)}
              onPointerDown={(e) => { drag.current = i; setSel(i); svgRef.current?.setPointerCapture(e.pointerId); }}>
              <circle cx={sx(c.x)} cy={sy(c.y)} r={19} fill="transparent" stroke="transparent" strokeWidth={3} />
              <circle cx={sx(c.x)} cy={sy(c.y)} r={14} fill={c.q > 0 ? "var(--danger)" : c.q < 0 ? "var(--primary)" : "var(--muted)"} />
              <text x={sx(c.x)} y={sy(c.y) + 4} fontSize="11" fontWeight="700" textAnchor="middle" fill="#fff">{i + 1}</text>
              <text x={sx(c.x)} y={sy(c.y) - 19} fontSize="11" textAnchor="middle" fill="var(--ink)">{c.q > 0 ? "+" : ""}{fmt(c.q, 1)} μC</text>
            </g>
          ))}
          {/* graph */}
          <text x={312} y={22} fontSize="11" fill="var(--muted)">{graph === "U" ? "U₁₂(r) in J" : "F₁₂(r) in N; area = work"}</text>
          <line x1={312} x2={470} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={312} x2={312} y1={gTop} y2={gBot} stroke="var(--muted)" />
          {area && <path d={area} fill="var(--physics)" opacity={0.2} />}
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <line x1={gx(r12)} x2={gx(r12)} y1={gTop} y2={gBot} stroke="var(--ink)" strokeDasharray="3 3" />
          <circle cx={gx(r12)} cy={clampY(f(r12))} r={5} fill="var(--chem)" />
          {[0, 0.2, 0.4, 0.6].map((v) => <text key={v} x={gx(v)} y={gBot + 14} fontSize="10" textAnchor="middle" fill="var(--muted)">{v}</text>)}
          <text x={gx(3)} y={gBot + 27} fontSize="11" textAnchor="middle" fill="var(--muted)">r₁₂ (m) →∞</text>
        </svg>
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Segmented label="Charges" value={count} options={[{ value: "2", label: "Two" }, { value: "3", label: "Three" }]} onChange={setCount} />
            <Segmented label="Graph" value={graph} options={[{ value: "U", label: "U(r)" }, { value: "F", label: "F(r)" }]} onChange={setGraph} />
          </div>
          <div className={`grid gap-3 ${n === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {active.map((c, i) => <Slider key={i} label={`q${"₁₂₃"[i]}`} value={c.q} min={-5} max={5} step={0.5} unit="μC" onChange={(v) => setQ(i, v)} />)}
          </div>
          <Segmented label="Move charge (or drag it)" value={String(si)} options={active.map((_, i) => ({ value: String(i), label: `Charge ${i + 1}` }))} onChange={(v) => setSel(Number(v))} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="x" value={selC.x} min={PLANE.x0} max={PLANE.x1} step={0.025} unit="m" onChange={(v) => move(si, v, selC.y)} />
            <Slider label="y" value={selC.y} min={PLANE.y0} max={PLANE.y1} step={0.025} unit="m" onChange={(v) => move(si, selC.x, v)} />
          </div>
        </>
      }
      readouts={[
        ...sys.pairs.map((p) => ({ label: `U${"₁₂₃"[p.i]}${"₁₂₃"[p.j]} = kq${"₁₂₃"[p.i]}q${"₁₂₃"[p.j]}/r (r = ${fmt(p.r, 3)} m)`, value: mJ(p.U) })),
        { label: "Total U = work to assemble", value: mJ(sys.total), emphasis: true },
        { label: "Work by the field to assemble", value: mJ(-sys.total) },
      ]}
      assumptions={[
        "U = 0 when every charge is infinitely far from the others. The total is the sum over each pair once: U = Σ kqᵢqⱼ/rᵢⱼ.",
        "Positive U (red) means like charges: you must do positive work to push them together. Negative U (blue): the field does the work and you must pull them apart.",
        "The graph shows the pair 1–2. On F(r), the shaded area from r out to infinity equals the work kq₁q₂/r (shown only to 0.6 m). Charges snap to 2.5 cm and stay at least 5 cm apart.",
      ]}
    />
  );
}

// ===========================================================================
// 4. Charged particle accelerated between plates
// ===========================================================================

export const PARTICLES = {
  electron: { label: "Electron", m: 9.109e-31, q: -E_CHARGE, n: -1 },
  proton: { label: "Proton", m: 1.673e-27, q: E_CHARGE, n: 1 },
  alpha: { label: "Alpha", m: 6.645e-27, q: 2 * E_CHARGE, n: 2 },
} as const;
export type ParticleKind = keyof typeof PARTICLES;

/** Speed after acceleration from v0 through a potential difference of magnitude dV (volts). */
export function accelerate(kind: ParticleKind, dV: number, v0 = 0) {
  const p = PARTICLES[kind];
  const K0 = 0.5 * p.m * v0 * v0;
  const dK = Math.abs(p.q) * dV;
  const v = Math.sqrt((2 * (K0 + dK)) / p.m);
  return { dK, dKeV: Math.abs(p.n) * dV, K: K0 + dK, v };
}

export function ChargeAccelerator({ params }: SimProps) {
  const p0 = { kind: pickOpt<ParticleKind>(params, "particle", "proton", ["electron", "proton", "alpha"]), V: num(params, "voltage", 2000, 0, 5000), gap: num(params, "gap", 2, 0.5, 5) };
  const [kind, setKind] = useState<ParticleKind>(p0.kind);
  const [V, setV] = useState(p0.V);
  const [gap, setGap] = useState(p0.gap); // cm
  const [s, setS] = useState(0); // fraction of the way across in time, 0..1
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  const p = PARTICLES[kind];
  const res = accelerate(kind, V);
  const d = gap / 100;
  const tFlight = V > 0 ? (2 * d) / res.v : Infinity; // uniform acceleration from rest
  useAnimation(running, (dt) => setS((x) => { const n = Math.min(1, x + dt / 2.5); if (n >= 1) setRunning(false); return n; }));
  const frac = s * s; // x/d for uniform acceleration from rest
  const H = 270;
  const L = 70, R = 410;
  const xPx = L + 14 + frac * (R - L - 28);
  const startV = p.q > 0 ? V : 0, endV = p.q > 0 ? 0 : V;
  const Vhere = startV + (endV - startV) * frac;
  const UeV = p.n * Vhere; // potential energy qV in eV
  const KeV = Math.abs(p.n) * V * frac;
  const totaleV = UeV + KeV;
  const maxE = Math.max(Math.abs(p.n) * V, 1);
  const bx = scale(-maxE, maxE, 110, 410);
  const reset = () => { setKind(p0.kind); setV(p0.V); setGap(p0.gap); setS(0); setRunning(false); };
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setS(0); setRunning(false); };
  const vNow = res.v * s;
  const bars: [string, number, string][] = [["Kinetic K", KeV, "var(--chem)"], ["Potential qV", UeV, "var(--math)"], ["Total K + qV", totaleV, "var(--ink)"]];
  return (
    <SimShell
      subject="physics"
      title="Accelerating charges through a voltage"
      onReset={reset}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${p.label} accelerated from rest through ${fmt(V, 0)} V across a ${fmt(gap, 1)} cm gap. Final speed ${sci(res.v)} m/s; kinetic energy gained ${fmt(res.dKeV, 0)} eV.`} className="block h-auto w-full select-none">
          <ArrowDefs id="ca" />
          <rect x={L - 10} y={20} width={10} height={140} fill="var(--danger)" opacity={startV > endV ? 0.85 : 0.35} />
          <rect x={R} y={20} width={10} height={140} fill="var(--danger)" opacity={endV > startV ? 0.85 : 0.35} />
          <text x={L - 5} y={176} fontSize="12" textAnchor="middle" fill="var(--ink)">{fmt(startV, 0)} V</text>
          <text x={R + 5} y={176} fontSize="12" textAnchor="middle" fill="var(--ink)">{fmt(endV, 0)} V</text>
          {V > 0 && [45, 90, 135].map((y) => <Arrow key={y} id="ca" x1={startV > endV ? L + 20 : R - 20} x2={startV > endV ? R - 20 : L + 20} y1={y} y2={y} color="muted" width={1.2} />)}
          {V > 0 && <text x={(L + R) / 2} y={36} fontSize="11" textAnchor="middle" fill="var(--muted)">E = V/d = {sci(V / d)} V/m</text>}
          <circle cx={xPx} cy={90} r={kind === "alpha" ? 11 : kind === "proton" ? 8 : 5} fill={p.q > 0 ? "var(--danger)" : "var(--primary)"} />
          {s > 0 && <Arrow id="ca" x1={xPx} y1={90} x2={xPx + 40 * s} y2={90} color="chem" width={3} />}
          <text x={(L + R) / 2} y={176} fontSize="11" textAnchor="middle" fill="var(--muted)">gap {fmt(gap, 1)} cm</text>
          {/* energy bars */}
          <line x1={bx(0)} x2={bx(0)} y1={192} y2={262} stroke="var(--muted)" />
          {bars.map(([lab, val, col], i) => (
            <g key={lab}>
              <text x={104} y={206 + i * 24} fontSize="11" textAnchor="end" fill="var(--ink)">{lab}</text>
              <rect x={Math.min(bx(0), bx(val))} y={196 + i * 24} width={Math.abs(bx(val) - bx(0))} height={14} fill={col} opacity={0.75} />
              <text x={val >= 0 ? Math.max(bx(val), bx(0)) + 4 : Math.min(bx(val), bx(0)) - 4} y={207 + i * 24} fontSize="11" textAnchor={val >= 0 ? "start" : "end"} fill="var(--muted)">{fmt(val, 0)} eV</text>
            </g>
          ))}
        </svg>
      }
      controls={
        <>
          <Segmented label="Particle" value={kind} options={(Object.keys(PARTICLES) as ParticleKind[]).map((k) => ({ value: k, label: PARTICLES[k].label }))} onChange={change(setKind)} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Voltage ΔV" value={V} min={0} max={5000} step={100} unit="V" onChange={change(setV)} />
            <Slider label="Plate gap" value={gap} min={0.5} max={5} step={0.5} unit="cm" onChange={change(setGap)} />
          </div>
          <PlayButton running={running} done={s >= 1} label="Release" onToggle={() => { if (reduce || V === 0) { setS(V === 0 ? 0 : 1); return; } setRunning((r) => !r); }} onRestart={() => { setS(0); if (!reduce) setRunning(true); else setS(1); }} />
        </>
      }
      readouts={[
        { label: "Final speed v = √(2|q|ΔV/m)", value: `${sci(res.v)} m/s`, emphasis: true },
        { label: "Energy gained |q|ΔV", value: `${fmt(res.dKeV, 0)} eV = ${sci(res.dK)} J` },
        { label: "Speed now", value: `${sci(vNow)} m/s` },
        { label: "Time to cross", value: Number.isFinite(tFlight) ? `${sci(tFlight * 1e9)} ns` : "never (no field)" },
        { label: "Fraction of light speed", value: `${fmt((res.v / 2.998e8) * 100, 2)}%` },
      ]}
      assumptions={[
        "Starts from rest at one plate; only the uniform electric field between the plates does work, so K + qV stays constant.",
        "Positive particles start at the high-potential plate, electrons at the low one: each moves the way its force points. The final speed does not depend on the gap, only on ΔV; the gap changes the field and the time.",
        "Non-relativistic formulas. At 5 kV an electron reaches about 14% of light speed, where the error is about 1%. The motion is shown slowed down by a factor of millions.",
      ]}
    />
  );
}

// ===========================================================================
// 5. Closest approach and escape: radial motion near a fixed charge
// ===========================================================================

type System = "nucleus" | "beads";
/** Closest approach for a head-on repulsive encounter: rmin = C/(E) where E = K∞ (energy at infinity) and C = kqQ. */
export const closestApproach = (C: number, Einf: number) => (Einf > 0 ? C / Einf : Infinity);
/** Turning radius for total energy E = K + C/r in a 1/r potential (C = kqQ). Returns Infinity if it never turns (escapes). */
export function turningRadius(C: number, E: number) {
  if (C > 0) return E > 0 ? C / E : Infinity; // repulsive: inner turning point
  return E < 0 ? C / E : Infinity; // attractive: outer turning point (C<0,E<0 → positive)
}
/** Escape speed from distance r of an attracting charge: ½mv² = k|qQ|/r. */
export const escapeSpeed = (C: number, m: number, r: number) => Math.sqrt((2 * Math.abs(C)) / (m * r));

const KE_MEV_FM = 1.44; // e²/(4πε₀) in MeV·fm

export function ClosestApproach({ params }: SimProps) {
  const p0 = {
    sys: pickOpt<System>(params, "system", "nucleus", ["nucleus", "beads"]),
    K: num(params, "energy", 5, 1, 10),
    Z: num(params, "Z", 79, 1, 92),
    Q: num(params, "Q", 2, -5, 5),
    q: num(params, "q", 1, -5, 5),
    v0: num(params, "v0", 6, 0, 20),
  };
  const [sys, setSys] = useState<System>(p0.sys);
  const [K, setK] = useState(p0.K);
  const [Z, setZ] = useState(p0.Z);
  const [Q, setQ] = useState(p0.Q);
  const [q, setq] = useState(p0.q);
  const [v0, setV0] = useState(p0.v0);
  const reduce = usePrefersReducedMotion();
  const nuc = sys === "nucleus";
  const rMax = nuc ? 300 : 3; // fm or m
  const rStart = nuc ? 300 : 0.5;
  const rCore = nuc ? 8 : 0.05;
  const m = nuc ? 2 * 5 / 3600 : 1e-3; // display mass for the nucleus case (MeV·s²/fm²), 1 g for beads
  const C = nuc ? 2 * Z * KE_MEV_FM : K_E * Q * q * 1e-12; // MeV·fm or J·m
  // beads: launch direction follows the force: toward a repelling charge, away from an attracting one
  const toward = nuc || C > 0;
  const E = nuc ? K : 0.5 * m * v0 * v0 + C / rStart;
  const K0 = nuc ? Math.max(0, E - C / rStart) : 0.5 * m * v0 * v0;
  const vStart = Math.sqrt((2 * K0) / m) * (toward ? -1 : 1);
  const turn = turningRadius(C, E);
  const [st, setSt] = useState({ r: rStart, v: vStart, done: false });
  const [running, setRunning] = useState(false);
  const restart = () => { setSt({ r: rStart, v: vStart, done: false }); setRunning(false); };
  const keyRef = `${sys}|${K}|${Z}|${Q}|${q}|${v0}`;
  const [lastKey, setLastKey] = useState(keyRef);
  if (lastKey !== keyRef) { setLastKey(keyRef); setSt({ r: rStart, v: vStart, done: false }); setRunning(false); }
  useAnimation(running, (dt) => setSt((s0) => {
    let { r, v } = s0;
    const steps = 40, h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = C / (m * r * r);
      v += a * h;
      r += v * h;
      if (r <= rCore) { setRunning(false); return { r: rCore, v: 0, done: true }; }
      if (r >= rMax) { setRunning(false); return { r: rMax, v, done: true }; }
      if (r > rStart && v > 0 && toward) { setRunning(false); return { r: rStart, v, done: true }; }
    }
    return { r, v, done: false };
  }));
  const H = 280;
  const tx = scale(0, rMax, 40, 460);
  const U = (r: number) => C / r;
  const Ulim = Math.max(Math.abs(E) * 2, Math.abs(U(rStart)) * 1.5, 1e-12);
  const gy = scale(-Ulim, Ulim, 262, 120);
  const cy = (v: number) => Math.min(262, Math.max(120, gy(v)));
  let curve = "";
  for (let k = 0; k <= 120; k++) { const r = rCore + ((rMax - rCore) * k) / 120; curve += `${k ? "L" : "M"}${tx(r).toFixed(1)},${cy(U(r)).toFixed(1)}`; }
  const Kn = Math.max(0, E - U(st.r));
  const eUnit = nuc ? "MeV" : "mJ";
  const eS = (x: number) => (nuc ? fmt(x, 2) : fmt(x * 1000, 2));
  const rUnit = nuc ? "fm" : "m";
  const turnText = Number.isFinite(turn) ? `${fmt(turn, nuc ? 1 : 3)} ${rUnit}${turn > rMax ? " (beyond view)" : ""}` : C > 0 ? "none (moves away)" : "none: it escapes";
  const hits = !nuc && C < 0 && toward;
  const vesc = !nuc && C < 0 ? escapeSpeed(C, m, rStart) : NaN;
  const sp = Math.abs(st.v);
  return (
    <SimShell
      subject="physics"
      title="Closest approach and escape"
      onReset={() => { setSys(p0.sys); setK(p0.K); setZ(p0.Z); setQ(p0.Q); setq(p0.q); setV0(p0.v0); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nuc ? `Alpha particle with ${fmt(K, 1)} MeV aimed at a nucleus with Z = ${fmt(Z, 0)}` : `Bead with ${fmt(q, 1)} μC launched at ${fmt(v0, 1)} m/s ${toward ? "toward" : "away from"} a fixed ${fmt(Q, 1)} μC charge`}. Turning point: ${turnText}. Now at ${fmt(st.r, nuc ? 0 : 2)} ${rUnit}.`} className="block h-auto w-full select-none">
          <ArrowDefs id="cap" />
          <line x1={tx(0)} x2={tx(rMax)} y1={70} y2={70} stroke="var(--line)" strokeWidth={2} />
          <circle cx={tx(0)} cy={70} r={14} fill={(nuc || Q > 0) ? "var(--danger)" : Q < 0 ? "var(--primary)" : "var(--muted)"} />
          <text x={tx(0)} y={74} fontSize="10" textAnchor="middle" fill="#fff" fontWeight="700">{nuc ? `${fmt(Z, 0)}+` : "Q"}</text>
          {Number.isFinite(turn) && turn <= rMax && <line x1={tx(turn)} x2={tx(turn)} y1={52} y2={262} stroke="var(--chem)" strokeDasharray="4 4" />}
          {Number.isFinite(turn) && turn <= rMax && <text x={tx(turn) + 4} y={50} fontSize="11" fill="var(--chem)">turning point</text>}
          <circle cx={tx(st.r)} cy={70} r={nuc ? 6 : 8} fill={(nuc || q > 0) ? "var(--danger)" : q < 0 ? "var(--primary)" : "var(--muted)"} />
          {sp > 0 && <Arrow id="cap" x1={tx(st.r)} y1={70} x2={tx(st.r) + Math.sign(st.v) * Math.min(60, 8 + 50 * Math.sqrt(Kn / Math.max(Math.abs(E), Math.abs(U(rStart)), 1e-12)))} y2={70} color="chem" width={3} />}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <text key={f} x={tx(f * rMax)} y={96} fontSize="10" textAnchor="middle" fill="var(--muted)">{fmt(f * rMax, nuc ? 0 : 2)}</text>)}
          <text x={tx(rMax)} y={110} fontSize="10" textAnchor="end" fill="var(--muted)">r ({rUnit})</text>
          {/* energy diagram */}
          <line x1={tx(0)} x2={tx(rMax)} y1={gy(0)} y2={gy(0)} stroke="var(--muted)" />
          <path d={curve} fill="none" stroke="var(--math)" strokeWidth={2.5} />
          <line x1={tx(0)} x2={tx(rMax)} y1={cy(E)} y2={cy(E)} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="6 4" />
          <line x1={tx(st.r)} x2={tx(st.r)} y1={cy(U(st.r))} y2={cy(E)} stroke="var(--chem)" strokeWidth={4} opacity={0.8} />
          <circle cx={tx(st.r)} cy={cy(U(st.r))} r={4} fill="var(--math)" />
          <text x={tx(rMax) - 2} y={cy(E) - 5} fontSize="11" textAnchor="end" fill="var(--ink)">total energy</text>
          <text x={tx(rMax) - 2} y={cy(U(rMax)) + (C > 0 ? -6 : 14)} fontSize="11" textAnchor="end" fill="var(--math)">U = kqQ/r</text>
          <text x={tx(rMax)} y={276} fontSize="11" textAnchor="end" fill="var(--chem)">orange bar = kinetic energy</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="System" value={sys} options={[{ value: "nucleus", label: "Alpha → nucleus" }, { value: "beads", label: "Charged beads" }]} onChange={setSys} />
          {nuc ? (
            <div className="grid grid-cols-2 gap-3">
              <Slider label="Alpha energy (far away)" value={K} min={1} max={10} step={0.5} unit="MeV" onChange={setK} />
              <Slider label="Nucleus Z" value={Z} min={1} max={92} step={1} onChange={setZ} />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <Slider label="Fixed Q" value={Q} min={-5} max={5} step={0.5} unit="μC" onChange={setQ} />
              <Slider label="Bead q" value={q} min={-5} max={5} step={0.5} unit="μC" onChange={setq} />
              <Slider label="Launch v₀" value={v0} min={0} max={20} step={0.5} unit="m/s" onChange={setV0} />
            </div>
          )}
          <PlayButton running={running} done={st.done} label="Launch" onToggle={() => {
            if (reduce) { setSt({ r: Number.isFinite(turn) && turn <= rMax ? turn : hits ? rCore : rMax, v: 0, done: true }); return; }
            setRunning((x) => !x);
          }} onRestart={restart} />
        </>
      }
      readouts={[
        { label: C > 0 ? "Closest approach r = kqQ/E" : "Farthest distance", value: turnText, emphasis: true },
        { label: "Total energy K + U", value: `${eS(E)} ${eUnit}` },
        { label: "Now: K, U", value: `${eS(Kn)}, ${eS(U(st.r))} ${eUnit}` },
        { label: "Distance now", value: `${fmt(st.r, nuc ? 1 : 3)} ${rUnit}` },
        ...(nuc ? [{ label: "kqQ", value: `${fmt(C, 1)} MeV·fm` }] : [{ label: "Escape speed √(2k|qQ|/(mr₀))", value: Number.isFinite(vesc) ? `${fmt(vesc, 2)} m/s` : "— (not attracted)" }]),
      ]}
      assumptions={nuc ? [
        "Head-on: the alpha (charge 2e) moves straight at a nucleus of charge Ze held fixed. 'Energy far away' is its kinetic energy at infinity, so K∞ = kqQ/r_min.",
        "kqQ = 2Z × 1.44 MeV·fm (1 fm = 10⁻¹⁵ m). For Z = 79 and 5 MeV, r_min ≈ 45 fm = 4.5 × 10⁻¹⁴ m. The nuclear force and recoil of the nucleus are ignored; motion is shown hugely slowed down.",
      ] : [
        "A 1 g bead starts 0.5 m from a fixed charged sphere (radius 5 cm). It is launched toward a charge that repels it, or away from one that attracts it.",
        "Only the electric force acts (no gravity or friction). The dashed line is the total energy K + U: the bead can only be where U is below that line, and it turns around where they cross.",
      ]}
    />
  );
}
