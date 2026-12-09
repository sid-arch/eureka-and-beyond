// Group p2 gravitation simulations: an orbit launcher (circular, elliptical and escape paths with
// energy bars and Kepler's laws) and the gravitational field inside and outside a uniform planet.
// The model math is in exported pure functions (tested in tests/sims-p2.test.ts).

import { useState } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type Params, type SimProps } from "../shell";
import { Arrow, EnergyBars, RunControls, TAU, W } from "./p2-common";

export const G_UNIV = 6.674e-11;
export const EARTH = { M: 5.972e24, R: 6.371e6 };
export const GM_EARTH = G_UNIV * EARTH.M;

const flag = (p: Params | undefined, key: string, fallback: boolean) => (typeof p?.[key] === "boolean" ? (p[key] as boolean) : fallback);

// ---------------------------------------------------------------------------
// Orbits
// ---------------------------------------------------------------------------

export type OrbitType = "circular" | "elliptical" | "escape" | "crash";

/** Orbit of a satellite launched perpendicular to the radius at r0 (m) with speed v0 (m/s). */
export function orbitFromLaunch(r0: number, v0: number, GM = GM_EARTH, Rplanet = EARTH.R) {
  const E = 0.5 * v0 * v0 - GM / r0; // per kg
  const h = r0 * v0;
  const p = (h * h) / GM;
  const e = Math.abs(p / r0 - 1);
  const vCirc = Math.sqrt(GM / r0), vEsc = Math.sqrt((2 * GM) / r0);
  const atPeri = v0 >= vCirc;
  if (E >= 0) return { E, h, p, e, vCirc, vEsc, atPeri: true, a: Infinity, rp: r0, ra: Infinity, T: Infinity, type: "escape" as OrbitType };
  const a = -GM / (2 * E);
  const rp = a * (1 - e), ra = a * (1 + e);
  const T = TAU * Math.sqrt((a * a * a) / GM);
  const type: OrbitType = rp < Rplanet ? "crash" : e < 0.005 ? "circular" : "elliptical";
  return { E, h, p, e, vCirc, vEsc, atPeri, a, rp, ra, T, type };
}

/** Solve Kepler's equation M = E − e sin E for the eccentric anomaly (elliptical orbits). */
export function keplerE(M: number, e: number) {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 50; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

/** Position (m) on an ellipse at mean anomaly M, with periapsis along angle w. */
export function ellipsePosition(a: number, e: number, M: number, w: number) {
  const E = keplerE(M, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  return { x: r * Math.cos(nu + w), y: r * Math.sin(nu + w), r };
}

type Sat = { x: number; y: number; vx: number; vy: number; t: number };

/** Velocity-Verlet integration with steps that shrink close to the planet. */
export function orbitStep(s: Sat, simDt: number, GM = GM_EARTH, maxSteps = 4000) {
  let { x, y, vx, vy, t } = s;
  let left = simDt;
  let steps = 0;
  while (left > 0 && steps < maxSteps) {
    const r = Math.hypot(x, y);
    const h = Math.min(left, 0.002 * Math.sqrt((r * r * r) / GM));
    const ax = (-GM * x) / (r * r * r), ay = (-GM * y) / (r * r * r);
    vx += 0.5 * h * ax; vy += 0.5 * h * ay;
    x += h * vx; y += h * vy;
    const r2 = Math.hypot(x, y);
    vx += (0.5 * h * -GM * x) / (r2 * r2 * r2); vy += (0.5 * h * -GM * y) / (r2 * r2 * r2);
    left -= h; t += h; steps++;
  }
  return { x, y, vx, vy, t };
}

const fmtTime = (s: number) => (!Number.isFinite(s) ? "none (doesn't return)" : s < 7200 ? `${fmt(s / 60, 1)} min` : `${fmt(s / 3600, 2)} h`);

export function OrbitSimulator({ params }: SimProps) {
  const init = { r0: num(params, "r0", 7, 6.5, 45), v: num(params, "v", 7.5, 2, 14), areas: flag(params, "areas", false) };
  const reduce = usePrefersReducedMotion();
  const [r0m, setR0] = useState(init.r0); // ×10⁶ m
  const [vk, setV] = useState(init.v); // km/s
  const [areas, setAreas] = useState(init.areas);
  const r0 = r0m * 1e6, v0 = vk * 1000;
  const o = orbitFromLaunch(r0, v0);
  const start = (): Sat => ({ x: r0, y: 0, vx: 0, vy: v0, t: 0 });
  const [sat, setSat] = useState<Sat>(start);
  const [running, setRunning] = useState(!reduce);
  const [done, setDone] = useState(false);
  const bound = o.type !== "escape";
  const viewR = Math.max(bound ? o.ra * 1.12 : r0 * 4, r0 * 1.3, EARTH.R * 1.6);
  const warp = (TAU * Math.sqrt((r0 * r0 * r0) / GM_EARTH)) / 6; // a circular orbit at r0 takes ~6 s
  useAnimation(running, (dt) => setSat((s) => {
    const n = orbitStep(s, dt * warp);
    const r = Math.hypot(n.x, n.y);
    if (r < EARTH.R || r > viewR * 1.4) { setRunning(false); setDone(true); return n; }
    return n;
  }));
  const restart = () => { setSat(start()); setDone(false); setRunning(!reduce); };
  const change = (fn: (v: number) => void) => (v: number) => { fn(v); setSat({ x: fn === setR0 ? v * 1e6 : r0, y: 0, vx: 0, vy: fn === setV ? v * 1000 : v0, t: 0 }); setDone(false); };
  const H = 300, cx = 150, cy = 150, RAD = 135;
  const k = RAD / viewR;
  const X = (x: number) => cx + x * k, Y = (y: number) => cy - y * k;
  const w = o.atPeri ? 0 : Math.PI; // periapsis direction
  const path = (() => {
    const pts: string[] = [];
    if (bound) {
      for (let i = 0; i <= 240; i++) { const nu = (i / 240) * TAU; const r = o.p / (1 + o.e * Math.cos(nu)); pts.push(`${i ? "L" : "M"}${X(r * Math.cos(nu + w)).toFixed(1)},${Y(r * Math.sin(nu + w)).toFixed(1)}`); }
    } else {
      const lim = o.e > 1 ? Math.acos(-1 / o.e) - 1e-3 : Math.PI - 1e-3;
      let first = true;
      for (let i = 0; i <= 300; i++) {
        const nu = -lim + (2 * lim * i) / 300; const r = o.p / (1 + o.e * Math.cos(nu));
        if (r > viewR * 1.6) { first = true; continue; }
        pts.push(`${first ? "M" : "L"}${X(r * Math.cos(nu)).toFixed(1)},${Y(r * Math.sin(nu)).toFixed(1)}`); first = false;
      }
    }
    return pts.join("");
  })();
  const wedges = (() => {
    if (!bound || !areas || o.type === "crash") return [];
    return [0, 0.25, 0.5, 0.75].map((f) => {
      const pts = [`M${cx},${cy}`];
      for (let i = 0; i <= 20; i++) { const M = TAU * (f + (i / 20) / 12); const q = ellipsePosition(o.a, o.e, M, w); pts.push(`L${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`); }
      return pts.join("") + "Z";
    });
  })();
  const r = Math.hypot(sat.x, sat.y), v = Math.hypot(sat.vx, sat.vy);
  const K = (0.5 * v * v) / 1e6, U = -GM_EARTH / r / 1e6, Etot = o.E / 1e6;
  const Kmax = (0.5 * (o.h / o.rp) ** 2) / 1e6, Umin = -GM_EARTH / o.rp / 1e6;
  const vScale = 6; // px per km/s
  const sx = X(sat.x), sy = Y(sat.y);
  const gLen = Math.min(50, 14 + 9 * (GM_EARTH / (r * r)));
  const typeText = { circular: "circular orbit", elliptical: "elliptical orbit", escape: "escapes (E ≥ 0)", crash: "hits Earth" }[o.type];
  return (
    <SimShell
      subject="physics"
      title="Orbit launcher"
      onReset={() => { setR0(7); setV(7.5); setAreas(false); setSat({ x: 7e6, y: 0, vx: 0, vy: 7500, t: 0 }); setDone(false); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Satellite launched sideways ${fmt((r0 - EARTH.R) / 1000, 0)} km above Earth at ${fmt(vk, 2)} km/s. Circular speed there is ${fmt(o.vCirc / 1000, 2)} km/s and escape speed ${fmt(o.vEsc / 1000, 2)} km/s, so it ${typeText}${bound && o.type !== "crash" ? ` with period ${fmtTime(o.T)}` : ""}. Total energy ${fmt(Etot, 2)} MJ per kg.`} className="block h-auto w-full select-none">
          {wedges.map((d, i) => <path key={i} d={d} fill="var(--math)" opacity={0.28} />)}
          <path d={path} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="5 4" />
          <circle cx={cx} cy={cy} r={EARTH.R * k} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={2} />
          <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fill="var(--physics)">Earth</text>
          {o.type !== "crash" && bound && o.e > 0.005 && <circle cx={X(o.rp * Math.cos(w))} cy={Y(o.rp * Math.sin(w))} r={3} fill="var(--ink)" />}
          {o.type !== "crash" && bound && o.e > 0.005 && <circle cx={X(o.ra * Math.cos(w + Math.PI))} cy={Y(o.ra * Math.sin(w + Math.PI))} r={3} fill="var(--ink)" />}
          <Arrow x1={sx} y1={sy} x2={sx + (sat.vx / 1000) * vScale} y2={sy - (sat.vy / 1000) * vScale} color="var(--physics)" />
          <Arrow x1={sx} y1={sy} x2={sx - (sat.x / r) * gLen} y2={sy + (sat.y / r) * gLen} color="var(--danger)" width={2.5} />
          <circle cx={sx} cy={sy} r={6} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />
          <g fontSize="12" fontWeight="600"><text x={8} y={18} fill="var(--physics)">v</text><text x={22} y={18} fill="var(--danger)">gravity</text></g>
          {done && <text x={cx} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--danger)">{o.type === "crash" ? "hit the surface" : "left the view"}</text>}
          <text x={312} y={20} fontSize="11" fill="var(--muted)">energy per kg (MJ/kg)</text>
          <EnergyBars x={322} y0={36} height={220} min={Math.min(Umin, -1) * 1.05} max={Math.max(Kmax, 1) * 1.05} total={Etot} bars={[{ label: "K", value: K, color: "var(--physics)" }, { label: "U", value: U, color: "var(--math)" }, { label: "E", value: K + U, color: "var(--chem)" }]} />
        </svg>
      }
      controls={
        <>
          <Slider label="Launch distance from Earth's center r₀" value={r0m} min={6.5} max={45} step={0.01} unit="× 10⁶ m" onChange={change(setR0)} format={(x) => fmt(x, 2)} />
          <Slider label="Launch speed (sideways)" value={vk} min={2} max={14} step={0.05} unit="km/s" onChange={change(setV)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-md border border-line px-2.5 py-1 text-sm font-semibold hover:bg-sunken" onClick={() => change(setV)(Math.round((o.vCirc / 1000) * 100) / 100)}>Set to circular speed</button>
            <button type="button" className="rounded-md border border-line px-2.5 py-1 text-sm font-semibold hover:bg-sunken" onClick={() => change(setV)(Math.min(14, Math.ceil((o.vEsc / 1000) * 100) / 100))}>Set to escape speed</button>
          </div>
          <Segmented label="Kepler's second law" value={areas ? "on" : "off"} options={[{ value: "off", label: "Hide areas" }, { value: "on", label: "Equal-time areas" }]} onChange={(x) => setAreas(x === "on")} />
          <RunControls running={running} onToggle={() => (done ? restart() : setRunning((x) => !x))} onRestart={restart} restartLabel="Relaunch" />
        </>
      }
      readouts={[
        { label: "Result", value: typeText, emphasis: true },
        { label: "Circular / escape speed at r₀", value: `${fmt(o.vCirc / 1000, 2)} / ${fmt(o.vEsc / 1000, 2)} km/s` },
        { label: "Period T", value: o.type === "crash" ? "—" : fmtTime(o.T) },
        { label: "Eccentricity", value: fmt(o.e, 3) },
        { label: "Closest / farthest altitude", value: o.type === "escape" ? `${fmt((o.rp - EARTH.R) / 1000, 0)} km / ∞` : `${fmt((o.rp - EARTH.R) / 1000, 0)} / ${fmt((o.ra - EARTH.R) / 1000, 0)} km` },
        { label: "T² / a³", value: bound && o.type !== "crash" ? `${(o.T ** 2 / o.a ** 3).toExponential(3)} s²/m³` : "—" },
        { label: "Now: r, speed", value: `${fmt(r / 1e6, 2)} × 10⁶ m, ${fmt(v / 1000, 2)} km/s` },
        { label: "Now: K + U per kg", value: `${fmt(K, 2)} + (${fmt(U, 2)}) = ${fmt(K + U, 2)} MJ/kg` },
      ]}
      assumptions={[
        "Earth is a uniform sphere (GM = 3.986 × 10¹⁴ m³/s², R = 6371 km) with no atmosphere and no rotation; the satellite's mass doesn't matter.",
        "Launch is perpendicular to the radius, so the launch point is the closest point (if v > √(GM/r₀)) or the farthest point (if slower).",
        "Per kilogram, K = ½v², U = −GM/r and E = K + U; E < 0 is a closed ellipse with a = −GM/(2E) and T² = 4π²a³/GM. E ≥ 0 escapes: v ≥ √(2GM/r₀).",
        "Angular momentum rv is conserved, so the satellite is fastest at closest approach. Each shaded wedge is swept in the same time, T/12, and has the same area (Kepler's second law).",
        "The dashed path is the exact conic; the moving satellite is integrated numerically, sped up so a circular orbit at r₀ takes about 6 seconds. Arrows show direction; their lengths are not to scale with each other.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Gravitational field inside and outside a uniform planet
// ---------------------------------------------------------------------------

export const PLANETS = {
  earth: { name: "Earth", M: 5.972e24, R: 6.371e6 },
  moon: { name: "Moon", M: 7.342e22, R: 1.737e6 },
  mars: { name: "Mars", M: 6.417e23, R: 3.39e6 },
} as const;
export type PlanetKey = keyof typeof PLANETS;

/** Field (N/kg) of a uniform sphere: GMr/R³ inside, GM/r² outside. */
export function fieldAt(M: number, R: number, r: number, Gc = G_UNIV) {
  if (r <= R) return (Gc * M * r) / (R * R * R);
  return (Gc * M) / (r * r);
}

export function GravityField({ params }: SimProps) {
  const init = {
    planet: (typeof params?.planet === "string" && params.planet in PLANETS ? params.planet : "earth") as PlanetKey,
    r: num(params, "r", 1, 0, 4),
    m: num(params, "m", 70, 1, 1000),
  };
  const [planet, setPlanet] = useState<PlanetKey>(init.planet);
  const [x, setX] = useState(init.r); // r / R
  const [m, setM] = useState(init.m);
  const P = PLANETS[planet];
  const r = x * P.R;
  const g = fieldAt(P.M, P.R, r);
  const gs = fieldAt(P.M, P.R, P.R);
  const inside = x < 1;
  const H = 330, cxp = 30, cyp = 105, RP = 90;
  const px = (u: number) => cxp + u * RP; // u in units of R
  const gy = scale(0, gs * 1.08, 316, 220);
  let curve = "";
  for (let i = 0; i <= 160; i++) { const u = (i / 160) * 4; curve += `${i ? "L" : "M"}${px(u).toFixed(1)},${gy(fieldAt(P.M, P.R, u * P.R)).toFixed(1)}`; }
  const arrow = 12 + 60 * (g / gs);
  return (
    <SimShell
      subject="physics"
      title="Gravitational field of a planet"
      onReset={() => { setPlanet(init.planet); setX(init.r); setM(init.m); }}
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${P.name}: a ${fmt(m)} kg test mass ${fmt(x, 2)} planet radii from the center (${inside ? "inside" : "outside"}). Field ${fmt(g, 3)} N/kg, force ${fmt(m * g, 1)} N, ${fmt((100 * g) / gs, 0)}% of the surface value.`} className="block h-auto w-full select-none">
          <defs><clipPath id="p2-gf-clip"><rect x={0} y={0} width={W} height={210} /></clipPath></defs>
          <g clipPath="url(#p2-gf-clip)">
            <circle cx={cxp} cy={cyp} r={RP} fill="var(--physics-soft)" stroke="var(--physics)" strokeWidth={2} />
            {inside && x > 0 && <circle cx={cxp} cy={cyp} r={x * RP} fill="var(--physics)" opacity={0.45} />}
          </g>
          <line x1={cxp} y1={cyp} x2={px(4)} y2={cyp} stroke="var(--line)" strokeDasharray="3 4" />
          {[1, 2, 3, 4].map((u) => <text key={u} x={px(u) + (u === 1 ? 4 : 0)} y={cyp + 30} textAnchor={u === 1 ? "start" : "middle"} fontSize="12" fill="var(--muted)">{u}R</text>)}
          <text x={px(4)} y={cyp + 48} textAnchor="end" fontSize="11" fill="var(--muted)">distance from the center</text>
          {x > 0 && <Arrow x1={px(x)} y1={cyp - 16} x2={px(x) - arrow} y2={cyp - 16} color="var(--danger)" />}
          <circle cx={px(x)} cy={cyp} r={7} fill="var(--chem)" stroke="var(--surface)" strokeWidth={2} />
          {inside && <text x={cxp + 6} y={24} fontSize="11" fill="var(--physics)">dark: mass inside r pulls; outer shell: net pull zero</text>}
          {!inside && <text x={cxp + 6} y={24} fontSize="11" fill="var(--physics)">outside: acts as if all mass were at the center</text>}
          <line x1={px(x)} y1={cyp + 8} x2={px(x)} y2={gy(0)} stroke="var(--ink)" strokeDasharray="3 3" opacity={0.5} />
          <line x1={px(0)} y1={gy(0)} x2={px(4)} y2={gy(0)} stroke="var(--muted)" />
          <line x1={px(0)} y1={gy(0)} x2={px(0)} y2={gy(gs * 1.08)} stroke="var(--muted)" />
          <line x1={px(1)} y1={gy(0)} x2={px(1)} y2={gy(gs * 1.08)} stroke="var(--line)" strokeDasharray="3 3" />
          <path d={curve} fill="none" stroke="var(--physics)" strokeWidth={2.5} />
          <circle cx={px(x)} cy={gy(g)} r={5} fill="var(--chem)" />
          <text x={px(0) + 4} y={gy(gs * 1.08) + 2} fontSize="11" fill="var(--muted)">g (N/kg); surface {fmt(gs, 2)}</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Planet" value={planet} options={[{ value: "earth", label: "Earth" }, { value: "moon", label: "Moon" }, { value: "mars", label: "Mars" }]} onChange={setPlanet} />
          <Slider label="Distance from center r" value={x} min={0} max={4} step={0.05} unit="R" onChange={setX} format={(v) => fmt(v, 2)} />
          <Slider label="Test mass m" value={m} min={1} max={1000} step={1} unit="kg" onChange={setM} />
        </>
      }
      readouts={[
        { label: "Field g", value: `${fmt(g, 3)} N/kg`, emphasis: true },
        { label: "Force F = mg", value: `${fmt(m * g, 1)} N` },
        { label: "Compared with the surface", value: `${fmt((100 * g) / gs, 1)}%` },
        { label: inside ? "Mass inside r" : "Distance from center", value: inside ? `${fmt(100 * x ** 3, 1)}% of M` : `${fmt(r / 1000, 0)} km` },
      ]}
      assumptions={[
        "Uniform-density sphere; G = 6.674 × 10⁻¹¹ N·m²/kg². Masses and radii: Earth 5.972 × 10²⁴ kg, 6371 km; Moon 7.342 × 10²² kg, 1737 km; Mars 6.417 × 10²³ kg, 3390 km.",
        "Outside, the shell theorem makes the planet act like a point mass: g = GM/r², an inverse square (twice as far, a quarter of the pull).",
        "Inside, the shell outside r pulls with zero net force; only M(r/R)³ pulls, so g = GMr/R³ rises linearly from zero at the center.",
        "Real planets are denser toward the center, so their g inside differs from this model.",
      ]}
    />
  );
}
