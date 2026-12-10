// Group m4 calculus simulations: parametric curves and vector-valued motion
// (slopes, concavity, velocity and acceleration) and integrating velocity.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, useAnimation, type SimProps } from "../shell";
import { Arrow, clamp, makeScales, Note, Panel, PlayPause, pointsPath, roots, simpson, str } from "./m4-common";

// ---------------------------------------------------------------------------
// Parametric curves: dy/dx, d²y/dx², velocity and acceleration
// ---------------------------------------------------------------------------

export type ParCase = "cubic" | "vector" | "ellipse";
export interface ParDef { label: string; tex: string; x: (t: number) => number; y: (t: number) => number; dx: (t: number) => number; dy: (t: number) => number; ddx: (t: number) => number; ddy: (t: number) => number; tr: [number, number]; t0: number; xr: [number, number]; yr: [number, number]; vScale: number }
export const PAR_CASES: Record<ParCase, ParDef> = {
  cubic: { label: "x = t², y = t³ − 3t", tex: "x = t^2,\\ y = t^3 - 3t", x: (t) => t * t, y: (t) => t ** 3 - 3 * t, dx: (t) => 2 * t, dy: (t) => 3 * t * t - 3, ddx: () => 2, ddy: (t) => 6 * t, tr: [-2, 2], t0: 1.5, xr: [-1.4, 6.4], yr: [-2.6, 2.6], vScale: 0.3 },
  vector: { label: "⟨t², sin t⟩", tex: "\\mathbf{r}(t) = \\langle t^2, \\sin t\\rangle", x: (t) => t * t, y: Math.sin, dx: (t) => 2 * t, dy: Math.cos, ddx: () => 2, ddy: (t) => -Math.sin(t), tr: [-2, 2], t0: 0, xr: [-0.6, 4.6], yr: [-1.7, 1.7], vScale: 0.35 },
  ellipse: { label: "⟨3 cos t, 2 sin t⟩", tex: "\\mathbf{r}(t) = \\langle 3\\cos t, 2\\sin t\\rangle", x: (t) => 3 * Math.cos(t), y: (t) => 2 * Math.sin(t), dx: (t) => -3 * Math.sin(t), dy: (t) => 2 * Math.cos(t), ddx: (t) => -3 * Math.cos(t), ddy: (t) => -2 * Math.sin(t), tr: [0, 2 * Math.PI], t0: 0.8, xr: [-4.3, 4.3], yr: [-2.85, 2.85], vScale: 0.4 },
};

/** dy/dx, d²y/dx², speed and the common wrong "second derivative" y″/x″. */
export function paramDerivs(P: ParDef, t: number) {
  const xp = P.dx(t), yp = P.dy(t), xpp = P.ddx(t), ypp = P.ddy(t);
  return { xp, yp, xpp, ypp, dydx: yp / xp, d2: (ypp * xp - yp * xpp) / xp ** 3, speed: Math.hypot(xp, yp), wrong: ypp / xpp };
}

type Focus = "slope" | "concavity" | "vectors";

export function ParametricMotion({ params }: SimProps) {
  const init = str(params, "case", "cubic", Object.keys(PAR_CASES) as ParCase[]);
  const initF = str(params, "focus", "slope", ["slope", "concavity", "vectors"] as Focus[]);
  const [id, setId] = useState<ParCase>(init);
  const [focus, setFocus] = useState<Focus>(initF);
  const P = PAR_CASES[id];
  const [t0, setT] = useState(num(params, "t", P.t0, -7, 7));
  const [running, setRunning] = useState(false);
  const t = clamp(t0, P.tr[0], P.tr[1]);
  useAnimation(running, (dt) => setT((x) => { const span = P.tr[1] - P.tr[0]; let n = clamp(x, P.tr[0], P.tr[1]) + (dt * span) / 8; if (n > P.tr[1]) n = P.tr[0]; return n; }));
  const D = paramDerivs(P, t);
  const H = 320;
  const { sx, sy } = makeScales(P.xr, P.yr, H);
  const ts = Array.from({ length: 301 }, (_, i) => P.tr[0] + ((P.tr[1] - P.tr[0]) * i) / 300);
  const path = pointsPath(ts.map((s) => [P.x(s), P.y(s)]), sx, sy);
  const hT = roots(P.dy, P.tr[0], P.tr[1], 600), vT = roots(P.dx, P.tr[0], P.tr[1], 600);
  const px = P.x(t), py = P.y(t);
  const vertical = Math.abs(D.xp) < 1e-9;
  const L = (P.xr[1] - P.xr[0]) * 0.35;
  const tangent = vertical
    ? { x1: sx(px), y1: sy(py + L), x2: sx(px), y2: sy(py - L) }
    : (() => { const u = L / Math.hypot(1, D.dydx); return { x1: sx(px - u), y1: sy(py - D.dydx * u), x2: sx(px + u), y2: sy(py + D.dydx * u) }; })();
  const marks: ReactNode[] = [];
  // Direction arrows along the curve.
  for (let i = 1; i < 6; i++) {
    const s = P.tr[0] + ((P.tr[1] - P.tr[0]) * i) / 6, s2 = s + (P.tr[1] - P.tr[0]) * 0.01;
    marks.push(<Arrow key={`d${i}`} x1={sx(P.x(s))} y1={sy(P.y(s))} x2={sx(P.x(s2))} y2={sy(P.y(s2))} color="var(--math)" width={0} head={11} />);
  }
  const conc = !Number.isFinite(D.d2) ? "undefined" : Math.abs(D.d2) < 1e-9 ? "neither" : D.d2 > 0 ? "concave up" : "concave down";
  const readouts = focus === "slope"
    ? [
      { label: "Point (x, y)", value: `(${fmt(px, 3)}, ${fmt(py, 3)})` },
      { label: "dx/dt", value: fmt(D.xp, 3) },
      { label: "dy/dt", value: fmt(D.yp, 3) },
      { label: "dy/dx", value: vertical ? "undefined (vertical)" : fmt(D.dydx, 4), emphasis: true },
    ]
    : focus === "concavity"
      ? [
        { label: "dy/dx", value: vertical ? "undefined" : fmt(D.dydx, 4) },
        { label: "d²y/dx²", value: vertical ? "undefined" : fmt(D.d2, 4), emphasis: true },
        { label: "The curve is", value: conc },
        { label: "y″(t)/x″(t) (wrong)", value: Number.isFinite(D.wrong) ? fmt(D.wrong, 4) : "undefined" },
      ]
      : [
        { label: "Velocity v(t)", value: `⟨${fmt(D.xp, 3)}, ${fmt(D.yp, 3)}⟩` },
        { label: "Acceleration a(t)", value: `⟨${fmt(D.xpp, 3)}, ${fmt(D.ypp, 3)}⟩` },
        { label: "Speed |v(t)|", value: fmt(D.speed, 4), emphasis: true },
        { label: "Position r(t)", value: `⟨${fmt(px, 3)}, ${fmt(py, 3)}⟩` },
      ];
  return (
    <SimShell
      subject="mathematics"
      title={focus === "vectors" ? "Velocity and acceleration vectors" : "Parametric curves"}
      onReset={() => { setId(init); setFocus(initF); setT(num(params, "t", PAR_CASES[init].t0, -7, 7)); setRunning(false); }}
      visual={
        <Panel xr={P.xr} yr={P.yr} h={H} title={<Tex latex={P.tex} />}
          label={`Parametric curve ${P.label}. At t = ${fmt(t, 2)} the point is (${fmt(px, 2)}, ${fmt(py, 2)}), dy/dx = ${vertical ? "undefined" : fmt(D.dydx, 3)}, speed ${fmt(D.speed, 3)}. Horizontal tangents at t = ${hT.map((s) => fmt(s, 2)).join(", ") || "none"}; vertical tangents at t = ${vT.map((s) => fmt(s, 2)).join(", ") || "none"}.`}>
          <path d={path} stroke="var(--math)" strokeWidth={3.5} fill="none" />
          {marks}
          {focus !== "vectors" && hT.map((s) => <g key={`h${s}`}><line x1={sx(P.x(s)) - 15} x2={sx(P.x(s)) + 15} y1={sy(P.y(s))} y2={sy(P.y(s))} stroke="var(--success)" strokeWidth={3} /><circle cx={sx(P.x(s))} cy={sy(P.y(s))} r={4.5} fill="var(--success)" /></g>)}
          {focus !== "vectors" && vT.map((s) => <g key={`v${s}`}><line x1={sx(P.x(s))} x2={sx(P.x(s))} y1={sy(P.y(s)) - 15} y2={sy(P.y(s)) + 15} stroke="var(--chem)" strokeWidth={3} /><circle cx={sx(P.x(s))} cy={sy(P.y(s))} r={4.5} fill="var(--chem)" /></g>)}
          {focus !== "vectors" && <line {...tangent} stroke="var(--ink)" strokeWidth={2} />}
          {focus === "vectors" && <Arrow x1={sx(px)} y1={sy(py)} x2={sx(px + D.xp * P.vScale)} y2={sy(py + D.yp * P.vScale)} color="var(--physics)" />}
          {focus === "vectors" && <Arrow x1={sx(px)} y1={sy(py)} x2={sx(px + D.xpp * P.vScale)} y2={sy(py + D.ypp * P.vScale)} color="var(--chem)" width={2.5} />}
          <circle cx={sx(px)} cy={sy(py)} r={6.5} fill="var(--ink)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Curve" value={id} options={(Object.keys(PAR_CASES) as ParCase[]).map((v) => ({ value: v, label: PAR_CASES[v].label }))} onChange={(v) => { setId(v); setT(PAR_CASES[v].t0); }} />
          <Segmented<Focus> label="Show" value={focus} options={[{ value: "slope", label: "Slope" }, { value: "concavity", label: "Concavity" }, { value: "vectors", label: "Vectors" }]} onChange={setFocus} />
          <Slider label={<>Parameter <Tex latex="t" /></>} value={t} min={P.tr[0]} max={P.tr[1]} step={0.01} onChange={(v) => { setT(v); setRunning(false); }} />
          <PlayPause running={running} onToggle={() => setRunning((r) => !r)} />
          {focus === "slope" && <Note><Tex fit latex={`\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt} = \\frac{${fmt(D.yp, 3)}}{${fmt(D.xp, 3)}}`} /></Note>}
          {focus === "concavity" && <Note><Tex fit latex={`\\frac{d^2y}{dx^2} = \\frac{\\frac{d}{dt}\\left(\\frac{dy}{dx}\\right)}{dx/dt}`} /></Note>}
          <Note tone="muted">
            {focus === "vectors"
              ? <><span className="font-semibold text-physics">Blue arrow</span>: velocity, tangent to the path, its length is the speed. <span className="font-semibold text-chem">Orange arrow</span>: acceleration. Both are drawn at {P.vScale}× scale.</>
              : <>Small arrowheads show the direction of travel as t increases. <span className="font-semibold text-success">Green</span>: horizontal tangents (dy/dt = 0). <span className="font-semibold text-chem">Orange</span>: vertical tangents (dx/dt = 0).</>}
          </Note>
        </>
      }
      readouts={readouts}
      assumptions={[
        "All derivatives come from the exact formulas for x(t) and y(t).",
        "d²y/dx² = (y″x′ − y′x″)/(x′)³, which is the derivative of dy/dx with respect to t divided by dx/dt. It is not y″(t)/x″(t).",
        "Where dx/dt = 0 (and dy/dt ≠ 0) the tangent is vertical and dy/dx is undefined.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Integrating a velocity vector: displacement as a chain of small steps
// ---------------------------------------------------------------------------

export type VecCase = "example" | "circle" | "spiral";
export const VEC_CASES: Record<VecCase, { label: string; vtex: string; rtex: string; vx: (t: number) => number; vy: (t: number) => number; rx: (t: number) => number; ry: (t: number) => number; bRange: [number, number]; b0: number; xr: [number, number]; yr: [number, number] }> = {
  example: { label: "⟨1, 2t⟩ from ⟨2, 1⟩", vtex: "\\mathbf{v}(t) = \\langle 1, 2t\\rangle", rtex: "\\mathbf{r}(0) = \\langle 2, 1\\rangle", vx: () => 1, vy: (t) => 2 * t, rx: (t) => 2 + t, ry: (t) => 1 + t * t, bRange: [0.2, 3], b0: 3, xr: [0, 6], yr: [0, 10.8] },
  circle: { label: "⟨−sin t, cos t⟩", vtex: "\\mathbf{v}(t) = \\langle -\\sin t, \\cos t\\rangle", rtex: "\\mathbf{r}(0) = \\langle 1, 0\\rangle", vx: (t) => -Math.sin(t), vy: Math.cos, rx: Math.cos, ry: Math.sin, bRange: [0.2, 2 * Math.PI], b0: Math.PI, xr: [-1.95, 1.95], yr: [-1.3, 1.3] },
  spiral: { label: "Spiral", vtex: "\\mathbf{v}(t) = \\langle \\cos t - t\\sin t, \\sin t + t\\cos t\\rangle", rtex: "\\mathbf{r}(0) = \\langle 0, 0\\rangle", vx: (t) => Math.cos(t) - t * Math.sin(t), vy: (t) => Math.sin(t) + t * Math.cos(t), rx: (t) => t * Math.cos(t), ry: (t) => t * Math.sin(t), bRange: [0.2, 3 * Math.PI], b0: 2 * Math.PI, xr: [-12, 12], yr: [-8.5, 8.5] },
};

/** Position after n left-endpoint steps r ← r + v(tᵢ)Δt, with all the intermediate points. */
export function velocityChain(id: VecCase, b: number, n: number) {
  const C = VEC_CASES[id];
  const pts: [number, number][] = [[C.rx(0), C.ry(0)]];
  const dt = b / n;
  for (let i = 0; i < n; i++) { const [x, y] = pts[i]; pts.push([x + C.vx(i * dt) * dt, y + C.vy(i * dt) * dt]); }
  return pts;
}

export function VectorIntegral({ params }: SimProps) {
  const init = str(params, "case", "example", Object.keys(VEC_CASES) as VecCase[]);
  const [id, setId] = useState<VecCase>(init);
  const C = VEC_CASES[id];
  const [b0, setB] = useState(num(params, "b", C.b0, 0, 10));
  const [n, setN] = useState(num(params, "n", 6, 1, 60));
  const b = clamp(b0, C.bRange[0], C.bRange[1]);
  const chain = velocityChain(id, b, n);
  const end = chain[n];
  const ex = C.rx(b), ey = C.ry(b);
  const dX = ex - C.rx(0), dY = ey - C.ry(0);
  const dist = simpson((t) => Math.hypot(C.vx(t), C.vy(t)), 0, b, 600);
  const H = 340;
  const { sx, sy } = makeScales(C.xr, C.yr, H);
  const exact = Array.from({ length: 241 }, (_, i) => { const t = (b * i) / 240; return [C.rx(t), C.ry(t)] as [number, number]; });
  return (
    <SimShell
      subject="mathematics"
      title="From velocity to position"
      onReset={() => { setId(init); setB(num(params, "b", VEC_CASES[init].b0, 0, 10)); setN(num(params, "n", 6, 1, 60)); }}
      visual={
        <Panel xr={C.xr} yr={C.yr} h={H} title={<Tex latex={`${C.vtex},\\ ${C.rtex}`} />}
          label={`The exact path from t = 0 to ${fmt(b, 2)} ends at (${fmt(ex, 3)}, ${fmt(ey, 3)}). ${n} velocity steps placed head to tail end at (${fmt(end[0], 3)}, ${fmt(end[1], 3)}).`}>
          <path d={pointsPath(exact, sx, sy)} stroke="var(--math)" strokeWidth={3.5} fill="none" opacity={0.55} />
          <Arrow x1={sx(C.rx(0))} y1={sy(C.ry(0))} x2={sx(ex)} y2={sy(ey)} color="var(--success)" width={2} />
          {chain.slice(1).map((p, i) => <Arrow key={i} x1={sx(chain[i][0])} y1={sy(chain[i][1])} x2={sx(p[0])} y2={sy(p[1])} color="var(--chem)" width={2.2} head={n > 30 ? 5 : 8} />)}
          <circle cx={sx(C.rx(0))} cy={sy(C.ry(0))} r={5.5} fill="var(--ink)" />
          <circle cx={sx(ex)} cy={sy(ey)} r={6} fill="var(--math)" />
        </Panel>
      }
      controls={
        <>
          <Segmented label="Velocity" value={id} options={(Object.keys(VEC_CASES) as VecCase[]).map((v) => ({ value: v, label: VEC_CASES[v].label }))} onChange={(v) => { setId(v); setB(VEC_CASES[v].b0); }} />
          <Slider label={<>End time <Tex latex="b" /></>} value={b} min={C.bRange[0]} max={C.bRange[1]} step={0.01} onChange={setB} />
          <Slider label="Number of steps" value={n} min={1} max={60} step={1} onChange={setN} />
          <Note><Tex fit latex={`\\mathbf{r}(b) = \\mathbf{r}(0) + \\int_0^{b} \\mathbf{v}(t)\\,dt = \\langle ${fmt(C.rx(0), 2)}, ${fmt(C.ry(0), 2)}\\rangle + \\langle ${fmt(dX, 3)}, ${fmt(dY, 3)}\\rangle`} /></Note>
          <Note tone="muted"><span className="font-semibold text-chem">Orange arrows</span>: each is v(tᵢ)Δt, a small displacement. Placed head to tail they approximate the <span className="font-semibold text-math">purple path</span>; the <span className="font-semibold text-success">green arrow</span> is the exact displacement ∫v dt.</Note>
        </>
      }
      readouts={[
        { label: "Exact r(b)", value: `⟨${fmt(ex, 3)}, ${fmt(ey, 3)}⟩`, emphasis: true },
        { label: `After ${n} steps`, value: `⟨${fmt(end[0], 3)}, ${fmt(end[1], 3)}⟩` },
        { label: "Displacement ∫v dt", value: `⟨${fmt(dX, 3)}, ${fmt(dY, 3)}⟩` },
        { label: "Distance ∫|v| dt", value: fmt(dist, 4) },
      ]}
      assumptions={[
        "Vector integrals work component by component: ∫⟨f, g⟩ dt = ⟨∫f dt, ∫g dt⟩, plus a constant vector fixed by r(0).",
        "Each step uses the velocity at the start of its time interval (a left Riemann sum in each component); more steps means a better match.",
        "Distance traveled integrates the speed |v| (Simpson's rule); it is at least the length of the displacement.",
      ]}
    />
  );
}
