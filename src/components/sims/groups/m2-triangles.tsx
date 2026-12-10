// Group m2: triangles. Congruence criteria (and why SSA fails), isosceles and
// equilateral triangles, similarity, and proportional segments in triangles.

import { useState, type ReactNode } from "react";
import { Math as Tex } from "../../ui/Math";
import { fmt, num, Segmented, SimShell, Slider, type SimProps } from "../shell";
import { AngleArc, arrowKeys, clamp, DEG, dist, Handle, Select, str, Svg, Ticks, useSvgDrag, type Pt } from "./m2-common";

// ---------------------------------------------------------------------------
// Pure model: solving a triangle from given parts
// ---------------------------------------------------------------------------

export type Tri = { A: number; B: number; C: number; a: number; b: number; c: number };
export type Crit = "SSS" | "SAS" | "ASA" | "AAS" | "SSA" | "HL";

const fromSides = (a: number, b: number, c: number): Tri | null => {
  if (a <= 0 || b <= 0 || c <= 0 || a + b <= c + 1e-9 || a + c <= b + 1e-9 || b + c <= a + 1e-9) return null;
  const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1)) / DEG;
  const B = Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1)) / DEG;
  return { A, B, C: 180 - A - B, a, b, c };
};

/**
 * All triangles with the given parts (angles in degrees). Parts by criterion:
 * SSS {a,b,c}; SAS {b,c,A}; ASA {A,c,B}; AAS {A,B,a}; SSA {b,a,A}; HL {c (hypotenuse), a (leg)} with C = 90°.
 */
export function solveTriangle(crit: Crit, p: { a?: number; b?: number; c?: number; A?: number; B?: number }): Tri[] {
  const { a = 0, b = 0, c = 0, A = 0, B = 0 } = p;
  switch (crit) {
    case "SSS": { const t = fromSides(a, b, c); return t ? [t] : []; }
    case "SAS": { const aa = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A * DEG)); const t = fromSides(aa, b, c); return t ? [t] : []; }
    case "ASA": case "AAS": {
      if (A <= 0 || B <= 0 || A + B >= 180) return [];
      const C = 180 - A - B;
      const k = crit === "ASA" ? c / Math.sin(C * DEG) : a / Math.sin(A * DEG);
      return [{ A, B, C, a: k * Math.sin(A * DEG), b: k * Math.sin(B * DEG), c: k * Math.sin(C * DEG) }];
    }
    case "SSA": {
      if (A <= 0 || A >= 180) return [];
      const s = (b * Math.sin(A * DEG)) / a;
      if (s > 1 + 1e-12) return [];
      const B1 = Math.asin(Math.min(1, s)) / DEG;
      const out: Tri[] = [];
      for (const Bx of [B1, 180 - B1]) {
        const C = 180 - A - Bx;
        if (C <= 1e-9) continue;
        if (out.some((t) => Math.abs(t.B - Bx) < 1e-6)) continue;
        out.push({ A, B: Bx, C, a, b, c: (a * Math.sin(C * DEG)) / Math.sin(A * DEG) });
      }
      return out;
    }
    case "HL": { if (a >= c) return []; const t = fromSides(a, Math.sqrt(c * c - a * a), c); return t ? [t] : []; }
  }
}

/** Screen coordinates for triangle t with A at the left of base AB, fitted into a box. */
export function triExtent(t: Tri) {
  const Cx = t.b * Math.cos(t.A * DEG), Cy = t.b * Math.sin(t.A * DEG);
  return { w: Math.max(0, t.c, Cx) - Math.min(0, Cx), h: Cy };
}
function layout(t: Tri, box: { x: number; y: number; w: number; h: number }, mirror = false, fixed?: number) {
  const Cx = t.b * Math.cos(t.A * DEG), Cy = t.b * Math.sin(t.A * DEG);
  const xs = [0, t.c, Cx], ys = [0, 0, Cy];
  const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys);
  const s = fixed ?? Math.min(box.w / (maxX - minX || 1), box.h / (maxY || 1));
  const X = (x: number) => (mirror ? box.x + box.w - (x - minX) * s : box.x + (x - minX) * s);
  const Y = (y: number) => box.y + box.h - y * s;
  return { A: { x: X(0), y: Y(0) }, B: { x: X(t.c), y: Y(0) }, C: { x: X(Cx), y: Y(Cy) }, s };
}

const dirOf = (p: Pt, q: Pt) => Math.atan2(-(q.y - p.y), q.x - p.x);

/** Draw a triangle with chosen sides/angles highlighted. */
function TriDraw({ t, box, mirror, names, given, color, fixed }: { t: Tri; box: { x: number; y: number; w: number; h: number }; mirror?: boolean; names: string[]; given: string[]; color: string; fixed?: number }) {
  const L = layout(t, box, mirror, fixed);
  const V = [L.A, L.B, L.C];
  const vals = { A: t.A, B: t.B, C: t.C };
  const sides: [string, Pt, Pt, number][] = [["c", L.A, L.B, 1], ["a", L.B, L.C, 2], ["b", L.C, L.A, 3]];
  const centroid = { x: (L.A.x + L.B.x + L.C.x) / 3, y: (L.A.y + L.B.y + L.C.y) / 3 };
  return (
    <g>
      <polygon points={V.map((v) => `${v.x},${v.y}`).join(" ")} fill={color} fillOpacity={0.12} stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" />
      {sides.map(([k, p, q, n]) => given.includes(k) && <g key={k}><line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={color} strokeWidth={5} /><Ticks p={p} q={q} n={n} /></g>)}
      {(["A", "B", "C"] as const).map((k, i) => {
        const v = V[i], p = V[(i + 1) % 3], q = V[(i + 2) % 3];
        let f = dirOf(v, p), to = dirOf(v, q);
        let sw = to - f; while (sw < 0) sw += 2 * Math.PI;
        if (sw > Math.PI) [f, to] = [to, f];
        const on = given.includes(k);
        return <AngleArc key={k} cx={v.x} cy={v.y} r={on ? 22 : 14} from={f} to={to} color={on ? color : "var(--muted)"} fill={on} label={on ? `${fmt(vals[k], 0)}°` : undefined} labelR={36} />;
      })}
      {V.map((v, i) => {
        const dx = v.x - centroid.x, dy = v.y - centroid.y, d = Math.hypot(dx, dy) || 1;
        return <text key={i} x={v.x + (dx / d) * 16} y={v.y + (dy / d) * 16 + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">{names[i]}</text>;
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Congruence builder
// ---------------------------------------------------------------------------

const GIVEN: Record<Crit, string[]> = { SSS: ["a", "b", "c"], SAS: ["b", "c", "A"], ASA: ["A", "c", "B"], AAS: ["A", "B", "a"], SSA: ["b", "a", "A"], HL: ["c", "a", "C"] };

export function CongruenceBuilder({ params }: SimProps) {
  const init = {
    crit: str(params, "crit", "SAS", ["SSS", "SAS", "ASA", "AAS", "SSA", "HL"] as const) as Crit,
    a: num(params, "a", 5, 1, 10), b: num(params, "b", 6, 1, 10), c: num(params, "c", 7, 1, 10),
    A: num(params, "A", 50, 5, 175), B: num(params, "B", 60, 5, 175),
  };
  const [crit, setCrit] = useState<Crit>(init.crit);
  const [v, setV] = useState({ a: init.a, b: init.b, c: init.c, A: init.A, B: init.B });
  const set = (k: keyof typeof v) => (x: number) => setV((o) => ({ ...o, [k]: x }));
  const sols = solveTriangle(crit, v);
  const g = GIVEN[crit];
  const W = 480, H = 300;
  const boxL = { x: 30, y: 40, w: 180, h: 200 }, boxR = { x: 270, y: 40, w: 180, h: 200 };
  const t1 = sols[0], t2 = sols[1] ?? sols[0];
  const ambiguous = sols.length === 2;
  const status = sols.length === 0 ? "No triangle has these parts." : ambiguous ? "Two different triangles fit: SSA does not prove congruence." : `Every triangle with these parts is congruent: ${crit} works.`;
  let none: ReactNode = null;
  if (sols.length === 0) {
    const A0 = { x: 60, y: 240 }, cl = crit === "ASA" ? v.c : 6;
    const B0 = { x: 60 + Math.min(300, cl * 40), y: 240 };
    const ray = (P: Pt, ang: number) => ({ x: P.x + 260 * Math.cos(ang * DEG), y: P.y - 260 * Math.sin(ang * DEG) });
    none = (crit === "ASA" || crit === "AAS") ? (
      <g>
        <line x1={A0.x} y1={A0.y} x2={B0.x} y2={B0.y} stroke="var(--ink)" strokeWidth={3} />
        <line x1={A0.x} y1={A0.y} {...(() => { const r = ray(A0, v.A); return { x2: r.x, y2: r.y }; })()} stroke="var(--math)" strokeWidth={2.5} />
        <line x1={B0.x} y1={B0.y} {...(() => { const r = ray(B0, 180 - v.B); return { x2: r.x, y2: r.y }; })()} stroke="var(--physics)" strokeWidth={2.5} />
        <text x={A0.x - 4} y={A0.y + 20} fontSize="14" fontWeight="700" fill="var(--ink)">A</text>
        <text x={B0.x - 4} y={B0.y + 20} fontSize="14" fontWeight="700" fill="var(--ink)">B</text>
        <text x={240} y={286} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--danger)">∠A + ∠B = {v.A + v.B}° ≥ 180°: the rays never meet</text>
      </g>
    ) : <text x={240} y={150} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--danger)">{crit === "SSS" ? "Fails the triangle inequality" : crit === "HL" ? "A leg must be shorter than the hypotenuse" : "Side a is too short to reach the other ray"}</text>;
  }
  const sliders: Record<string, ReactNode> = {
    a: <Slider key="a" label={crit === "HL" ? "Leg a = BC" : "Side a = BC"} value={v.a} min={1} max={10} step={0.5} onChange={set("a")} />,
    b: <Slider key="b" label="Side b = CA" value={v.b} min={1} max={10} step={0.5} onChange={set("b")} />,
    c: <Slider key="c" label={crit === "HL" ? "Hypotenuse c = AB" : "Side c = AB"} value={v.c} min={1} max={10} step={0.5} onChange={set("c")} />,
    A: <Slider key="A" label="Angle A" value={v.A} min={5} max={175} step={1} unit="°" onChange={set("A")} />,
    B: <Slider key="B" label="Angle B" value={v.B} min={5} max={175} step={1} unit="°" onChange={set("B")} />,
  };
  const part = (t: Tri | undefined, k: keyof Tri) => (t ? (k.length === 1 && k === k.toUpperCase() ? `${fmt(t[k], 1)}°` : fmt(t[k], 2)) : "—");
  return (
    <SimShell
      subject="mathematics"
      title="Triangle congruence builder"
      onReset={() => { setCrit(init.crit); setV({ a: init.a, b: init.b, c: init.c, A: init.A, B: init.B }); }}
      visual={
        <Svg W={W} H={H} label={`${crit}: ${status}${t1 ? ` Triangle ABC has angles ${fmt(t1.A, 0)}, ${fmt(t1.B, 0)}, ${fmt(t1.C, 0)} degrees.` : ""}`}>
          {t1 ? (
            <>
              <TriDraw t={t1} box={boxL} names={["A", "B", "C"]} given={g} color="var(--math)" />
              <TriDraw t={t2} box={boxR} mirror={!ambiguous} names={["D", "E", "F"]} given={g} color={ambiguous ? "var(--chem)" : "var(--physics)"} />
              <text x={240} y={20} textAnchor="middle" fontSize="13" fontWeight="700" fill={ambiguous ? "var(--danger)" : "var(--success)"}>{ambiguous ? "△ABC ≇ △DEF" : "△ABC ≅ △DEF"}</text>
            </>
          ) : none}
        </Svg>
      }
      controls={
        <>
          <Segmented label="Criterion" value={crit} onChange={setCrit} options={(["SSS", "SAS", "ASA", "AAS", "SSA", "HL"] as const).map((k) => ({ value: k, label: k }))} />
          {g.filter((k) => k !== "C").map((k) => sliders[k])}
          {crit === "HL" && <p className="text-sm text-muted">∠C is fixed at 90°.</p>}
          <p className="rounded-lg bg-math-soft px-3 py-2 text-sm font-semibold">{status}</p>
        </>
      }
      readouts={[
        { label: "Triangles that fit", value: sols.length, emphasis: true },
        { label: "∠A, ∠B, ∠C", value: t1 ? `${part(t1, "A")}, ${part(t1, "B")}, ${part(t1, "C")}` : "—" },
        { label: "a, b, c", value: t1 ? `${part(t1, "a")}, ${part(t1, "b")}, ${part(t1, "c")}` : "—" },
        { label: "∠D, ∠E, ∠F", value: t2 ? `${part(t2, "A")}, ${part(t2, "B")}, ${part(t2, "C")}` : "—" },
        { label: "EF, FD, DE", value: t2 ? `${part(t2, "a")}, ${part(t2, "b")}, ${part(t2, "c")}` : "—" },
        { label: "CPCTC", value: t1 && !ambiguous ? "All six pairs match" : ambiguous ? "Parts differ" : "—", emphasis: !!t1 },
      ]}
      assumptions={[
        "Highlighted sides (with tick marks) and filled angle marks are the given parts; the sim builds every triangle that has them.",
        "SSS, SAS, ASA, AAS and HL always give exactly one triangle up to position, so they prove congruence. △DEF is drawn reflected to show that orientation doesn't matter.",
        "SSA can give zero, one or two triangles (the ambiguous case), so it is not a congruence criterion. HL is the special right-triangle case where SSA works.",
        "Once triangles are congruent, corresponding parts are congruent (CPCTC).",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Isosceles and equilateral triangles
// ---------------------------------------------------------------------------

export function IsoscelesTriangle({ params }: SimProps) {
  const init = { ab: num(params, "ab", 6, 2, 10), ac: num(params, "ac", 6, 2, 10), A: num(params, "A", 40, 10, 170) };
  const [ab, setAB] = useState(init.ab);
  const [ac, setAC] = useState(init.ac);
  const [A, setA] = useState(init.A);
  const t = solveTriangle("SAS", { b: ac, c: ab, A })[0];
  // place A at top, bisector of angle A vertical
  const W = 480, H = 340;
  const s = 270 / Math.max(ab, ac, t.a * 0.9);
  const Ap = { x: 240, y: 40 };
  const Bp = { x: Ap.x - ab * s * Math.sin((A / 2) * DEG), y: Ap.y + ab * s * Math.cos((A / 2) * DEG) };
  const Cp = { x: Ap.x + ac * s * Math.sin((A / 2) * DEG), y: Ap.y + ac * s * Math.cos((A / 2) * DEG) };
  const iso = Math.abs(ab - ac) < 1e-9;
  const equi = iso && Math.abs(A - 60) < 1e-9;
  const scaleFit = Math.min(1, 280 / Math.max(Bp.y, Cp.y));
  const f = (p: Pt) => ({ x: 240 + (p.x - 240) * scaleFit, y: 20 + (p.y - 20) * scaleFit });
  const [a2, b2, c2] = [f(Ap), f(Bp), f(Cp)];
  const M = { x: (b2.x + c2.x) / 2, y: (b2.y + c2.y) / 2 };
  const arc = (v: Pt, p: Pt, q: Pt, val: number, col: string) => {
    let fr = dirOf(v, p), to = dirOf(v, q); let sw = to - fr; while (sw < 0) sw += 2 * Math.PI; if (sw > Math.PI) [fr, to] = [to, fr];
    return <AngleArc cx={v.x} cy={v.y} r={26} from={fr} to={to} color={col} label={`${fmt(val, 1)}°`} labelR={44} />;
  };
  return (
    <SimShell
      subject="mathematics"
      title="Isosceles and equilateral triangles"
      onReset={() => { setAB(init.ab); setAC(init.ac); setA(init.A); }}
      visual={
        <Svg W={W} H={H} label={`Triangle with AB ${ab}, AC ${ac}, angle A ${A} degrees. Base angles ${fmt(t.B, 1)} and ${fmt(t.C, 1)} degrees.`}>
          <polygon points={`${a2.x},${a2.y} ${b2.x},${b2.y} ${c2.x},${c2.y}`} fill="var(--math)" fillOpacity={0.12} stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          {iso && <line x1={a2.x} y1={a2.y} x2={M.x} y2={M.y} stroke="var(--chem)" strokeWidth={2} strokeDasharray="6 5" />}
          {iso && <><Ticks p={a2} q={b2} n={1} /><Ticks p={a2} q={c2} n={1} /></>}
          {equi && <Ticks p={b2} q={c2} n={1} />}
          {arc(a2, b2, c2, A, "var(--chem)")}
          {arc(b2, a2, c2, t.B, "var(--math)")}
          {arc(c2, a2, b2, t.C, iso ? "var(--math)" : "var(--physics)")}
          <text x={a2.x} y={a2.y - 6} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">A</text>
          <text x={b2.x - 14} y={b2.y + 6} fontSize="14" fontWeight="700" fill="var(--ink)">B</text>
          <text x={c2.x + 6} y={c2.y + 6} fontSize="14" fontWeight="700" fill="var(--ink)">C</text>
          <text x={(a2.x + b2.x) / 2 - 12} y={(a2.y + b2.y) / 2} textAnchor="end" fontSize="13" fill="var(--ink)">{fmt(ab, 1)}</text>
          <text x={(a2.x + c2.x) / 2 + 12} y={(a2.y + c2.y) / 2} fontSize="13" fill="var(--ink)">{fmt(ac, 1)}</text>
          <text x={M.x} y={M.y + 22} textAnchor="middle" fontSize="13" fill="var(--ink)">{fmt(t.a, 2)}</text>
        </Svg>
      }
      controls={
        <>
          <Slider label="Leg AB" value={ab} min={2} max={10} step={0.5} onChange={setAB} />
          <Slider label="Leg AC" value={ac} min={2} max={10} step={0.5} onChange={setAC} />
          <Slider label="Vertex angle A" value={A} min={10} max={170} step={1} unit="°" onChange={setA} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={iso ? `m\\angle B = m\\angle C = \\tfrac{180^\\circ - ${A}^\\circ}{2} = ${fmt(t.B, 1)}^\\circ` : `AB \\ne AC \\Rightarrow m\\angle B \\ne m\\angle C`} /></div>
          <p className="text-sm text-muted">Make AB = AC: the base angles match. Then set A = 60°: all three sides and angles match.</p>
        </>
      }
      readouts={[
        { label: "∠B, ∠C (base angles)", value: `${fmt(t.B, 1)}°, ${fmt(t.C, 1)}°`, emphasis: true },
        { label: "Base BC", value: fmt(t.a, 2) },
        { label: "Type", value: equi ? "Equilateral (equiangular)" : iso ? "Isosceles" : "Scalene or not isosceles at A" , emphasis: true },
        { label: "Larger side faces", value: iso ? "—" : ab > ac ? "AB faces the larger angle C" : "AC faces the larger angle B" },
      ]}
      assumptions={[
        "Isosceles Triangle Theorem: if two sides are congruent, the angles opposite them are congruent. Its converse is also true.",
        "In an isosceles triangle the bisector of the vertex angle (dashed) is also the perpendicular bisector of the base: folding along it matches the two halves.",
        "A triangle is equilateral if and only if it is equiangular, with each angle 60°.",
        "The triangle is built from AB, AC and the included angle A (SAS); the base and base angles are computed with the Law of Cosines.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Similar triangles and indirect measurement
// ---------------------------------------------------------------------------

export const shadowHeight = (personH: number, personShadow: number, objShadow: number) => (personH * objShadow) / personShadow;

export function SimilarityBuilder({ params }: SimProps) {
  const init = {
    mode: str(params, "mode", "criteria", ["criteria", "shadow"] as const),
    D: num(params, "D", 50, 10, 120), E: num(params, "E", 70, 10, 120), k: num(params, "k", 1.5, 0.5, 2.5),
    person: num(params, "person", 1.6, 1, 2.2), pShadow: num(params, "pShadow", 2, 0.5, 5), tShadow: num(params, "tShadow", 15, 2, 25),
  };
  const [mode, setMode] = useState(init.mode);
  const [D, setD] = useState(init.D);
  const [E, setE] = useState(init.E);
  const [k, setK] = useState(init.k);
  const [ph, setPh] = useState(init.person);
  const [ps, setPs] = useState(init.pShadow);
  const [ts, setTs] = useState(init.tShadow);
  const W = 480, H = 320;
  const abc = solveTriangle("ASA", { A: 50, B: 70, c: 4 })[0];
  const def = solveTriangle("ASA", { A: D, B: E, c: 4 * k })[0];
  if (mode === "shadow") {
    const th = shadowHeight(ph, ps, ts);
    const sun = Math.atan(ph / ps);
    const sc = Math.min(380 / (ts + 2), 230 / th);
    const gx = 40, gy = 290;
    const treeX = gx + ts * sc, personX = gx + ps * sc;
    return (
      <SimShell subject="mathematics" title="Similar triangles: measuring with shadows" onReset={() => { setMode(init.mode); setPh(init.person); setPs(init.pShadow); setTs(init.tShadow); }}
        visual={
          <Svg W={W} H={H} label={`Person ${ph} meters tall casts a ${ps} meter shadow; a tree casting ${ts} meters is ${fmt(th, 2)} meters tall.`}>
            <line x1={10} x2={470} y1={gy} y2={gy} stroke="var(--muted)" strokeWidth={2} />
            <polygon points={`${gx},${gy} ${treeX},${gy} ${treeX},${gy - th * sc}`} fill="var(--physics)" fillOpacity={0.12} stroke="var(--physics)" strokeWidth={1.5} strokeDasharray="5 4" />
            <polygon points={`${gx},${gy} ${personX},${gy} ${personX},${gy - ph * sc}`} fill="var(--math)" fillOpacity={0.25} stroke="var(--math)" strokeWidth={2} />
            <line x1={treeX} x2={treeX} y1={gy} y2={gy - th * sc} stroke="var(--success)" strokeWidth={8} strokeLinecap="round" />
            <circle cx={treeX} cy={gy - th * sc} r={Math.max(10, th * sc * 0.12)} fill="var(--success)" fillOpacity={0.5} />
            <line x1={personX} x2={personX} y1={gy} y2={gy - ph * sc} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
            <AngleArc cx={gx} cy={gy} r={36} from={0} to={sun} color="var(--chem)" label={`${fmt(sun / DEG, 1)}°`} labelR={54} />
            <text x={(gx + personX) / 2} y={gy + 18} textAnchor="middle" fontSize="12" fill="var(--math)">{ps} m</text>
            <text x={(personX + treeX) / 2} y={gy + 18} textAnchor="middle" fontSize="12" fill="var(--physics)">tree shadow {ts} m</text>
            <text x={treeX - 8} y={gy - th * sc / 2} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--success)">{fmt(th, 2)} m</text>
          </Svg>
        }
        controls={<>
          <Segmented label="View" value={mode} onChange={setMode} options={[{ value: "criteria", label: "Similarity tests" }, { value: "shadow", label: "Shadow problem" }]} />
          <Slider label="Person's height" value={ph} min={1} max={2.2} step={0.05} unit="m" onChange={setPh} />
          <Slider label="Person's shadow" value={ps} min={0.5} max={5} step={0.1} unit="m" onChange={setPs} />
          <Slider label="Tree's shadow" value={ts} min={2} max={25} step={0.5} unit="m" onChange={setTs} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`\\frac{h}{${ts}} = \\frac{${ph}}{${ps}} \\Rightarrow h = ${fmt(th, 2)}\\text{ m}`} /></div>
        </>}
        readouts={[{ label: "Tree height", value: `${fmt(th, 2)} m`, emphasis: true }, { label: "Sun's elevation", value: `${fmt(sun / DEG, 1)}°` }, { label: "Scale factor", value: fmt(ts / ps, 2) }]}
        assumptions={["The sun's rays are parallel, so both triangles share the sun's angle; both have a right angle, so they are similar by AA.", "The ground is level and both objects stand vertically.", "Corresponding sides of similar triangles are proportional: height ÷ shadow is the same for both."]}
      />
    );
  }
  const similar = !!def && Math.abs(D - 50) < 1e-9 && Math.abs(E - 70) < 1e-9;
  const ea = triExtent(abc), ed = def ? triExtent(def) : ea;
  const sc = Math.min(190 / ea.w, 210 / ea.h, 230 / ed.w, 210 / ed.h);
  const r = def ? [def.c / abc.c, def.a / abc.a, def.b / abc.b] : [NaN, NaN, NaN];
  return (
    <SimShell
      subject="mathematics"
      title="Proving triangles similar"
      onReset={() => { setMode(init.mode); setD(init.D); setE(init.E); setK(init.k); }}
      visual={
        <Svg W={W} H={H} label={`Triangle ABC with angles 50, 70, 60 degrees and triangle DEF with angles ${D}, ${E}, ${180 - D - E} degrees. ${similar ? "Similar." : "Not similar."}`}>
          <TriDraw t={abc} box={{ x: 20, y: 260 - triExtent(abc).h * sc, w: 180, h: triExtent(abc).h * sc }} fixed={sc} names={["A", "B", "C"]} given={similar ? ["A", "B"] : []} color="var(--math)" />
          {def ? <TriDraw t={def} box={{ x: 470 - triExtent(def).w * sc, y: 260 - triExtent(def).h * sc, w: triExtent(def).w * sc, h: triExtent(def).h * sc }} fixed={sc} names={["D", "E", "F"]} given={similar ? ["A", "B"] : []} color="var(--physics)" />
            : <text x={350} y={160} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--danger)">∠D + ∠E ≥ 180°: no triangle</text>}
          <text x={240} y={22} textAnchor="middle" fontSize="13" fontWeight="700" fill={similar ? "var(--success)" : "var(--danger)"}>{similar ? `△ABC ~ △DEF, scale factor ${fmt(k, 2)}` : "Not similar"}</text>
        </Svg>
      }
      controls={
        <>
          <Segmented label="View" value={mode} onChange={setMode} options={[{ value: "criteria", label: "Similarity tests" }, { value: "shadow", label: "Shadow problem" }]} />
          <p className="text-sm text-muted">△ABC has ∠A = 50°, ∠B = 70°, AB = 4. Build △DEF.</p>
          <Slider label="Angle D" value={D} min={10} max={120} step={1} unit="°" onChange={setD} />
          <Slider label="Angle E" value={E} min={10} max={120} step={1} unit="°" onChange={setE} />
          <Slider label="DE ÷ AB" value={k} min={0.5} max={2.5} step={0.1} onChange={setK} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={`\\tfrac{DE}{AB} = ${fmt(r[0], 3)},\\ \\tfrac{EF}{BC} = ${fmt(r[1], 3)},\\ \\tfrac{FD}{CA} = ${fmt(r[2], 3)}`} /></div>
        </>
      }
      readouts={[
        { label: "AA: ∠D = ∠A and ∠E = ∠B?", value: similar ? "Yes" : "No", emphasis: true },
        { label: "SSS: three ratios equal?", value: def && Math.max(...r) - Math.min(...r) < 1e-6 ? "Yes" : "No", emphasis: true },
        { label: "∠F", value: def ? `${fmt(def.C, 0)}° (∠C = 60°)` : "—" },
        { label: "Area ratio", value: similar ? `${fmt(k * k, 2)} = k²` : "—" },
      ]}
      assumptions={[
        "AA: two pairs of congruent angles make triangles similar (the third pair then matches automatically).",
        "SSS similarity: all three side ratios equal. SAS similarity: two side ratios equal and the included angles congruent.",
        "When the triangles are similar every ratio equals the scale factor k, and areas scale by k².",
        "The triangles are drawn at sizes proportional to their side lengths.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Proportions in triangles
// ---------------------------------------------------------------------------

type PropMode = "parallel" | "midsegment" | "converse" | "bisector";

/** Side-splitter: D at fraction t of AB, E at fraction u of AC (from A). */
export function sideSplit(t: number, u: number) {
  return { ADoverDB: t / (1 - t), AEoverEC: u / (1 - u), parallel: Math.abs(t - u) < 1e-9, DEoverBC: t };
}
/** Angle bisector from A meets BC at D with BD/DC = AB/AC. Returns BD for side BC = a. */
export const bisectorSplit = (AB: number, AC: number, a: number) => (a * AB) / (AB + AC);

export function TriangleProportionality({ params }: SimProps) {
  const init = { mode: str(params, "mode", "parallel", ["parallel", "midsegment", "converse", "bisector"] as const) as PropMode, t: num(params, "t", 0.4, 0.1, 0.9), u: num(params, "u", 0.6, 0.1, 0.9), ax: num(params, "ax", 180, 90, 390) };
  const [mode, setMode] = useState<PropMode>(init.mode);
  const [t, setT] = useState(init.t);
  const [u, setU] = useState(init.u);
  const [ax, setAx] = useState(init.ax);
  const W = 480, H = 360;
  const A = { x: ax, y: 50 }, B = { x: 50, y: 320 }, C = { x: 430, y: 320 };
  const U = 40; // px per unit for lengths
  const tt = mode === "midsegment" ? 0.5 : t;
  const uu = mode === "converse" ? u : tt;
  const lerp = (p: Pt, q: Pt, s: number) => ({ x: p.x + (q.x - p.x) * s, y: p.y + (q.y - p.y) * s });
  const D = lerp(A, B, tt), E = lerp(A, C, uu);
  const drag = useSvgDrag<"D" | "E">(W, H, (id, x, y) => {
    const s = clamp((y - A.y) / (B.y - A.y), 0.1, 0.9);
    const r = Math.round(s * 20) / 20;
    if (mode === "midsegment" || mode === "bisector") return;
    if (id === "D") setT(r); else setU(r); void x;
  });
  const AB = dist(A, B) / U, AC = dist(A, C) / U, BC = dist(B, C) / U;
  const split = sideSplit(tt, uu);
  let extra: ReactNode = null, readouts: { label: string; value: ReactNode; emphasis?: boolean }[], eq: string;
  if (mode === "bisector") {
    const bd = bisectorSplit(AB, AC, BC);
    const Dp = lerp(B, C, bd / BC);
    const half = (angleOf(A, B, C) / 2);
    extra = (
      <>
        <line x1={A.x} y1={A.y} x2={Dp.x} y2={Dp.y} stroke="var(--chem)" strokeWidth={3} />
        <AngleArc cx={A.x} cy={A.y} r={34} from={dirOf(A, B)} to={dirOf(A, Dp)} color="var(--chem)" />
        <AngleArc cx={A.x} cy={A.y} r={28} from={dirOf(A, Dp)} to={dirOf(A, C)} color="var(--chem)" />
        <circle cx={Dp.x} cy={Dp.y} r={5} fill="var(--chem)" />
        <text x={Dp.x} y={Dp.y + 22} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--chem)">D</text>
        <text x={(B.x + Dp.x) / 2} y={B.y - 8} textAnchor="middle" fontSize="12" fill="var(--math)">BD = {fmt(bd, 2)}</text>
        <text x={(C.x + Dp.x) / 2} y={B.y - 8} textAnchor="middle" fontSize="12" fill="var(--physics)">DC = {fmt(BC - bd, 2)}</text>
      </>
    );
    eq = `\\frac{BD}{DC} = \\frac{${fmt(bd, 2)}}{${fmt(BC - bd, 2)}} = ${fmt(bd / (BC - bd), 3)} = \\frac{AB}{AC} = \\frac{${fmt(AB, 2)}}{${fmt(AC, 2)}}`;
    readouts = [
      { label: "BD ÷ DC", value: fmt(bd / (BC - bd), 3), emphasis: true },
      { label: "AB ÷ AC", value: fmt(AB / AC, 3), emphasis: true },
      { label: "Each half of ∠A", value: `${fmt(half, 1)}°` },
      { label: "AB, AC, BC", value: `${fmt(AB, 2)}, ${fmt(AC, 2)}, ${fmt(BC, 2)}` },
    ];
  } else {
    extra = (
      <>
        <line x1={D.x} y1={D.y} x2={E.x} y2={E.y} stroke={split.parallel ? "var(--chem)" : "var(--danger)"} strokeWidth={3.5} />
        <Handle x={D.x} y={D.y} name="D" color="var(--math)" label={`Point D, ${fmt(tt * 100, 0)} percent of the way from A to B`} onPointerDown={drag.start("D")} onKeyDown={arrowKeys((dx, dy) => mode !== "midsegment" && setT((v) => clamp(Math.round((v + (dx - dy) * 0.05) * 20) / 20, 0.1, 0.9)))} />
        <Handle x={E.x} y={E.y} name="E" color="var(--physics)" label={`Point E, ${fmt(uu * 100, 0)} percent of the way from A to C`} onPointerDown={drag.start("E")} onKeyDown={arrowKeys((dx, dy) => mode === "converse" && setU((v) => clamp(Math.round((v + (dx - dy) * 0.05) * 20) / 20, 0.1, 0.9)))} />
        {mode === "midsegment" && <><Ticks p={A} q={D} n={1} /><Ticks p={D} q={B} n={1} /><Ticks p={A} q={E} n={2} /><Ticks p={E} q={C} n={2} /></>}
      </>
    );
    eq = `\\frac{AD}{DB} = ${fmt(split.ADoverDB, 3)},\\quad \\frac{AE}{EC} = ${fmt(split.AEoverEC, 3)}`;
    readouts = [
      { label: "AD ÷ DB", value: fmt(split.ADoverDB, 3), emphasis: true },
      { label: "AE ÷ EC", value: fmt(split.AEoverEC, 3), emphasis: true },
      { label: "DE ∥ BC?", value: split.parallel ? "Yes" : "No" },
      { label: "DE ÷ BC", value: split.parallel ? fmt(dist(D, E) / dist(B, C), 3) : "—" },
      { label: "AD, DB", value: `${fmt(tt * AB, 2)}, ${fmt((1 - tt) * AB, 2)}` },
      { label: "AE, EC", value: `${fmt(uu * AC, 2)}, ${fmt((1 - uu) * AC, 2)}` },
    ];
  }
  return (
    <SimShell
      subject="mathematics"
      title="Proportions in triangles"
      onReset={() => { setMode(init.mode); setT(init.t); setU(init.u); setAx(init.ax); }}
      visual={
        <Svg W={W} H={H} label={`Triangle ABC. ${mode === "bisector" ? "Angle bisector from A splits BC in the ratio AB to AC." : `Segment DE with AD over DB ${fmt(split.ADoverDB, 2)} and AE over EC ${fmt(split.AEoverEC, 2)}.`}`} svgRef={drag.ref} svgProps={drag.svgProps}>
          <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`} fill="var(--math)" fillOpacity={0.08} stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          {extra}
          <text x={A.x} y={A.y - 10} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">A</text>
          <text x={B.x - 16} y={B.y + 6} fontSize="14" fontWeight="700" fill="var(--ink)">B</text>
          <text x={C.x + 6} y={C.y + 6} fontSize="14" fontWeight="700" fill="var(--ink)">C</text>
        </Svg>
      }
      controls={
        <>
          <Select label="Theorem" value={mode} onChange={setMode} options={[{ value: "parallel", label: "Triangle Proportionality (DE ∥ BC)" }, { value: "midsegment", label: "Midsegment Theorem" }, { value: "converse", label: "Converse: move D and E separately" }, { value: "bisector", label: "Triangle Angle Bisector Theorem" }]} />
          {(mode === "parallel" || mode === "converse") && <Slider label="D: fraction of the way from A to B" value={t} min={0.1} max={0.9} step={0.05} onChange={setT} />}
          {mode === "converse" && <Slider label="E: fraction of the way from A to C" value={u} min={0.1} max={0.9} step={0.05} onChange={setU} />}
          <Slider label="Apex A position" value={ax} min={90} max={390} step={5} onChange={setAx} format={(v) => fmt((v - 50) / U, 1)} />
          <div className="rounded-lg bg-math-soft px-3 py-2"><Tex fit latex={eq} /></div>
        </>
      }
      readouts={readouts}
      assumptions={[
        "Triangle Proportionality: a line parallel to one side divides the other two sides proportionally. Its converse also holds.",
        "Midsegment Theorem: the segment joining the midpoints of two sides is parallel to the third side and half as long.",
        "Triangle Angle Bisector Theorem: the bisector of an angle divides the opposite side in the ratio of the adjacent sides.",
        "Lengths are in grid units (40 px each) and rounded.",
      ]}
    />
  );
}

function angleOf(v: Pt, p: Pt, q: Pt) {
  const a1 = Math.atan2(p.y - v.y, p.x - v.x), a2 = Math.atan2(q.y - v.y, q.x - v.x);
  let d = Math.abs(a1 - a2) / DEG; if (d > 180) d = 360 - d; return d;
}
