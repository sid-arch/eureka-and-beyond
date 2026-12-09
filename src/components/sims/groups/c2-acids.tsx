// Group c2 chemistry simulations: acids and bases. The pH scale with [H₃O⁺], [OH⁻], pOH and
// indicator colours (including strong acids and bases and water at other temperatures), and
// Brønsted–Lowry proton transfer with conjugate pairs and strong versus weak ionization.

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fmt, num, scale, Segmented, SimShell, Slider, useAnimation, usePrefersReducedMotion, type SimProps } from "../shell";
import { choice, mix, PlayButton, rng, sci } from "./c2-common";

const W = 480;

// ---------------------------------------------------------------------------
// pH scale, strong acids and bases, indicators
// ---------------------------------------------------------------------------

export const KW: Record<string, number> = { "0": 1.14e-15, "25": 1.0e-14, "50": 5.5e-14 };

export const STRONG: Record<string, { name: string; base: boolean; per: number }> = {
  HCl: { name: "HCl", base: false, per: 1 },
  HNO3: { name: "HNO₃", base: false, per: 1 },
  NaOH: { name: "NaOH", base: true, per: 1 },
  KOH: { name: "KOH", base: true, per: 1 },
  BaOH2: { name: "Ba(OH)₂", base: true, per: 2 },
};
const STRONG_KEYS = Object.keys(STRONG);

/**
 * Exact [H₃O⁺] for a strong acid or base at formula concentration C, including water's own
 * ionization: for an acid, h(h − nC) = Kw, so h = (nC + √(n²C² + 4Kw))/2.
 */
export function strongPH(C: number, perFormula: number, base: boolean, Kw = 1e-14) {
  const a = C * perFormula;
  const major = (a + Math.sqrt(a * a + 4 * Kw)) / 2;
  const h = base ? Kw / major : major;
  const oh = Kw / h;
  return { h, oh, pH: -Math.log10(h), pOH: -Math.log10(oh), pKw: -Math.log10(Kw) };
}

const UNIVERSAL: [number, string][] = [[0, "#c8102e"], [2, "#e8452c"], [4, "#f39a2b"], [5.5, "#f2d031"], [7, "#3fae49"], [8.5, "#1f8f8a"], [10, "#2b5fd6"], [12, "#4b2fb0"], [14, "#6a1f8f"]];
export function universalColor(pH: number) {
  const p = Math.min(14, Math.max(0, pH));
  for (let i = 0; i < UNIVERSAL.length - 1; i++) {
    const [a, ca] = UNIVERSAL[i], [b, cb] = UNIVERSAL[i + 1];
    if (p <= b) return mix(ca, cb, (p - a) / (b - a));
  }
  return UNIVERSAL[UNIVERSAL.length - 1][1];
}

/** Indicators: colour below the range, above it, and the pH range of the change. */
export const INDICATORS = [
  { name: "Methyl orange", lo: 3.1, hi: 4.4, acid: "#d6372e", base: "#f2c200" },
  { name: "Litmus", lo: 4.5, hi: 8.3, acid: "#d1435b", base: "#3866d6" },
  { name: "Bromothymol blue", lo: 6.0, hi: 7.6, acid: "#e6c619", base: "#2f5fd0", mid: "#3fa34d" },
  { name: "Phenol- phthalein", lo: 8.2, hi: 10.0, acid: "#f4f6fa", base: "#e0408a" },
];
export function indicatorColor(ind: { lo: number; hi: number; acid: string; base: string; mid?: string }, pH: number) {
  const t = (pH - ind.lo) / (ind.hi - ind.lo);
  if (!ind.mid) return mix(ind.acid, ind.base, t);
  return t < 0.5 ? mix(ind.acid, ind.mid, t * 2) : mix(ind.mid, ind.base, (t - 0.5) * 2);
}

export function PhScale({ params }: SimProps) {
  const init = {
    mode: choice(params?.mode, ["ph", "strong"] as const, "ph"),
    pH: num(params, "pH", 7, 0, 14),
    solute: choice(params?.solute, STRONG_KEYS, "HCl"),
    logC: num(params, "logC", -2, -9, 0),
    temp: choice(String(params?.temperature ?? "25"), ["0", "25", "50"], "25"),
  };
  const [mode, setMode] = useState<"ph" | "strong">(init.mode);
  const [pHset, setPHset] = useState(init.pH);
  const [solute, setSolute] = useState(init.solute);
  const [logC, setLogC] = useState(init.logC);
  const [temp, setTemp] = useState(init.temp);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const Kw = KW[temp];
  const pKw = -Math.log10(Kw);
  const S = STRONG[solute];
  const C = 10 ** logC;
  const st = mode === "strong" ? strongPH(C, S.per, S.base, Kw) : (() => { const h = 10 ** -pHset; const oh = Kw / h; return { h, oh, pH: pHset, pOH: pKw - pHset, pKw }; })();
  const simple = mode === "strong" ? (S.base ? pKw + Math.log10(C * S.per) : -Math.log10(C * S.per)) : NaN;
  const neutral = pKw / 2;
  const nature = Math.abs(st.pH - neutral) < 0.005 ? "Neutral" : st.pH < neutral ? "Acidic" : "Basic";
  const H = 300;
  const sx = scale(0, 14, 30, 450);
  const lx = scale(-15, 0, 110, 450); // log10 concentration axis
  const setFromX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * W;
    setPHset(Math.round(Math.min(14, Math.max(0, sx.invert(x))) * 10) / 10);
  };
  const onDown = (e: PointerEvent<SVGGElement>) => { if (mode !== "ph") return; dragging.current = true; svgRef.current?.setPointerCapture(e.pointerId); setFromX(e.clientX); };
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 0.1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -0.1 : e.key === "PageUp" ? 1 : e.key === "PageDown" ? -1 : 0;
    if (d && mode === "ph") { e.preventDefault(); setPHset((v) => Math.round(Math.min(14, Math.max(0, v + d)) * 10) / 10); }
  };
  const reset = () => { setMode(init.mode); setPHset(init.pH); setSolute(init.solute); setLogC(init.logC); setTemp(init.temp); };
  const tubes = [{ name: "Universal", color: universalColor(st.pH) }, ...INDICATORS.map((i) => ({ name: i.name, color: indicatorColor(i, st.pH) }))];
  const bar = (y: number, label: string, v: number, color: string) => (
    <g>
      <text x={104} y={y + 13} textAnchor="end" fontSize="12.5" fontWeight="600" fill="var(--ink)">{label}</text>
      <rect x={110} y={y} width={340} height={18} rx={4} fill="var(--sunken)" />
      <rect x={110} y={y} width={Math.max(2, lx(Math.max(-15, Math.log10(v))) - 110)} height={18} rx={4} fill={color} opacity={0.85} />
      <text x={Math.min(444, lx(Math.max(-15, Math.log10(v))) + 6)} y={y + 13} textAnchor={lx(Math.log10(v)) > 360 ? "end" : "start"} fontSize="12" fontWeight="600" fill={lx(Math.log10(v)) > 360 ? "#fff" : "var(--ink)"}>{sci(v)} M</text>
    </g>
  );
  return (
    <SimShell
      subject="chemistry"
      title="The pH scale"
      onReset={reset}
      visual={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`pH ${fmt(st.pH, 2)}, pOH ${fmt(st.pOH, 2)} at ${temp} °C: [H₃O⁺] = ${sci(st.h)} M, [OH⁻] = ${sci(st.oh)} M. ${nature}.`} className="block h-auto w-full touch-none select-none"
          onPointerMove={(e) => { if (dragging.current) setFromX(e.clientX); }} onPointerUp={() => (dragging.current = false)} onPointerCancel={() => (dragging.current = false)}>
          <defs>
            <linearGradient id="c2-ph-grad" x1="0" x2="1" y1="0" y2="0">
              {Array.from({ length: 15 }, (_, i) => <stop key={i} offset={i / 14} stopColor={universalColor(i)} />)}
            </linearGradient>
          </defs>
          <rect x={30} y={30} width={420} height={24} rx={6} fill="url(#c2-ph-grad)" />
          {Array.from({ length: 15 }, (_, i) => <text key={i} x={sx(i)} y={70} textAnchor="middle" fontSize="11" fill="var(--muted)">{i}</text>)}
          <text x={30} y={20} fontSize="11.5" fill="var(--muted)">more acidic</text>
          <text x={450} y={20} textAnchor="end" fontSize="11.5" fill="var(--muted)">more basic</text>
          <line x1={sx(neutral)} x2={sx(neutral)} y1={26} y2={58} stroke="var(--ink)" strokeDasharray="2 2" />
          <text x={sx(neutral)} y={20} textAnchor="middle" fontSize="11" fill="var(--ink)">neutral {fmt(neutral, 2)}</text>
          <g tabIndex={mode === "ph" ? 0 : -1} role="slider" aria-label="pH marker" aria-valuemin={0} aria-valuemax={14} aria-valuenow={Number(st.pH.toFixed(2))} aria-valuetext={`pH ${fmt(st.pH, 2)}`} aria-disabled={mode !== "ph"}
            onPointerDown={onDown} onKeyDown={onKey} className={`${mode === "ph" ? "cursor-grab" : ""} outline-none [&:focus-visible>path]:stroke-[var(--primary)] [&:focus-visible>path]:stroke-[3]`}>
            <rect x={sx(Math.min(14, Math.max(0, st.pH))) - 16} y={22} width={32} height={60} fill="transparent" />
            <path d={`M${sx(Math.min(14, Math.max(0, st.pH)))},58 l-9,16 h18 z`} fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.5} />
            <rect x={sx(Math.min(14, Math.max(0, st.pH))) - 3} y={26} width={6} height={32} rx={2} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} />
          </g>
          {/* indicator tubes */}
          {tubes.map((t, i) => {
            const x = 40 + i * 84;
            return (
              <g key={t.name}>
                <path d={`M${x},96 L${x},146 a14,14 0 0 0 28,0 L${x + 28},96`} fill={t.color} stroke="var(--muted)" strokeWidth={1.5} opacity={0.95} />
                <text x={x + 14} y={174} textAnchor="middle" fontSize="11" fill="var(--muted)">{t.name.split(" ").map((w, k) => <tspan key={k} x={x + 14} dy={k ? 12 : 0}>{w}</tspan>)}</text>
              </g>
            );
          })}
          {/* concentration bars on a log scale */}
          {[-14, -10, -7, -4, 0].map((e) => <text key={e} x={lx(e)} y={286} textAnchor="middle" fontSize="11" fill="var(--muted)">10{e === 0 ? "⁰" : sci(10 ** e).split("10")[1]}</text>)}
          {bar(200, "[H₃O⁺]", st.h, "var(--danger)")}
          {bar(234, "[OH⁻]", st.oh, "var(--primary)")}
          <text x={280} y={270} textAnchor="middle" fontSize="11" fill="var(--muted)">log scale: each step right is 10× more</text>
        </svg>
      }
      controls={
        <>
          <Segmented label="Control" value={mode} options={[{ value: "ph", label: "Set the pH" }, { value: "strong", label: "Strong acid or base" }]} onChange={setMode} />
          {mode === "ph" ? (
            <Slider label="pH (or drag the marker)" value={pHset} min={0} max={14} step={0.1} onChange={setPHset} />
          ) : (
            <>
              <Segmented label="Dissolved in water" value={solute} options={STRONG_KEYS.map((k) => ({ value: k, label: STRONG[k].name }))} onChange={setSolute} />
              <Slider label="Concentration" value={logC} min={-9} max={0} step={0.05} format={(v) => `${sci(10 ** v)} M`} onChange={setLogC} />
            </>
          )}
          <Segmented label="Water temperature" value={temp} options={[{ value: "0", label: "0 °C" }, { value: "25", label: "25 °C" }, { value: "50", label: "50 °C" }]} onChange={setTemp} />
        </>
      }
      readouts={[
        { label: "pH", value: fmt(st.pH, 2), emphasis: true },
        { label: "pOH", value: fmt(st.pOH, 2) },
        { label: "pH + pOH = pKw", value: fmt(st.pKw, 2) },
        { label: "Solution is", value: nature },
        ...(mode === "strong" ? [
          { label: S.base ? "[OH⁻] from the base" : "[H₃O⁺] from the acid", value: `${sci(C * S.per)} M` },
          { label: "Shortcut pH (ignoring water)", value: fmt(simple, 2) },
        ] : []),
      ]}
      assumptions={[
        "pH = −log[H₃O⁺], pOH = −log[OH⁻] and [H₃O⁺][OH⁻] = Kw, so pH + pOH = pKw (14.00 at 25 °C). Neutral means [H₃O⁺] = [OH⁻], pH = pKw/2.",
        "Kw = 1.14 × 10⁻¹⁵ at 0 °C, 1.0 × 10⁻¹⁴ at 25 °C and 5.5 × 10⁻¹⁴ at 50 °C: water ionizes more when warm.",
        "Strong acids and bases ionize completely (Ba(OH)₂ gives 2 OH⁻). The exact pH includes water's own ions, which matter below about 10⁻⁶ M; the shortcut −log C ignores them.",
        "Indicator colours change over approximate ranges: methyl orange 3.1–4.4, litmus 4.5–8.3, bromothymol blue 6.0–7.6, phenolphthalein 8.2–10. Activities are taken equal to concentrations.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Brønsted–Lowry proton transfer and strong vs weak
// ---------------------------------------------------------------------------

export const PROTON_RXNS: Record<string, { name: string; acid: string; base: string; cAcid: string; cBase: string; K: number | null; water: "acid" | "base" | "none"; arrow: string; note: string }> = {
  hcl: { name: "HCl in water", acid: "HCl", base: "H₂O", cAcid: "H₃O⁺", cBase: "Cl⁻", K: null, water: "base", arrow: "→", note: "Strong acid: essentially every HCl gives its proton to water." },
  acetic: { name: "Acetic acid in water", acid: "CH₃COOH", base: "H₂O", cAcid: "H₃O⁺", cBase: "CH₃COO⁻", K: 1.8e-5, water: "base", arrow: "⇌", note: "Weak acid: only a small fraction ionizes; the reverse reaction is fast." },
  hf: { name: "HF in water", acid: "HF", base: "H₂O", cAcid: "H₃O⁺", cBase: "F⁻", K: 6.8e-4, water: "base", arrow: "⇌", note: "Weak acid, though stronger than acetic acid (larger Ka)." },
  nh3: { name: "Ammonia in water", acid: "H₂O", base: "NH₃", cAcid: "NH₄⁺", cBase: "OH⁻", K: 1.8e-5, water: "acid", arrow: "⇌", note: "Weak base: water is the acid here, so water can act as either." },
  hclnh3: { name: "HCl + NH₃ (gas)", acid: "HCl", base: "NH₃", cAcid: "NH₄⁺", cBase: "Cl⁻", K: null, water: "none", arrow: "→", note: "No water at all: Brønsted–Lowry calls this acid–base, Arrhenius cannot." },
};
const PROTON_KEYS = Object.keys(PROTON_RXNS);

/** Fraction ionized for a weak acid or base: x²/(C − x) = K. */
export function fractionIonized(C: number, K: number | null) {
  if (K === null) return 1;
  const x = (-K + Math.sqrt(K * K + 4 * K * C)) / 2;
  return x / C;
}

export function ProtonTransfer({ params }: SimProps) {
  const init = { rxn: choice(params?.reaction, PROTON_KEYS, "hcl"), logC: num(params, "logC", -1, -3, 0), progress: num(params, "progress", 0, 0, 1) };
  const [key, setKey] = useState(init.rxn);
  const [logC, setLogC] = useState(init.logC);
  const [p, setP] = useState(init.progress);
  const [running, setRunning] = useState(false);
  const reduce = usePrefersReducedMotion();
  useAnimation(running, (dt) => setP((v) => { const nv = Math.min(1, v + dt / 2.5); if (nv >= 1) setRunning(false); return nv; }));
  const R = PROTON_RXNS[key];
  const C = 10 ** logC;
  const alpha = fractionIonized(C, R.K);
  const x = alpha * C;
  const isBase = R.water === "acid";
  const pH = R.water === "none" ? NaN : isBase ? 14 + Math.log10(x) : -Math.log10(x);
  const N = 40;
  const nIon = R.water === "none" ? 0 : Math.round(N * alpha);
  const pos = useMemo(() => { const r = rng(5); return Array.from({ length: N }, (_, i) => ({ x: 40 + (i % 10) * 44 + r() * 8, y: 198 + Math.floor(i / 10) * 19 + r() * 4 })); }, []);
  const H = 290;
  const e = p * p * (3 - 2 * p);
  // proton path: from the acid (left, x 120) to the base (right, x 360) along an arc
  const ax = 120, bx = 360, cy = 92;
  const hx = ax + 62 + (bx - ax - 124) * e, hy = cy - 60 * Math.sin(Math.PI * e);
  const after = p >= 0.5;
  const pairA = "var(--chem)", pairB = "var(--math)";
  const label = (cx: number, top: string, role: string, color: string) => (
    <g>
      <rect x={cx - 62} y={cy - 22} width={124} height={44} rx={10} fill="var(--surface)" stroke={color} strokeWidth={2.5} />
      <text x={cx} y={cy + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)">{top}</text>
      <text x={cx} y={cy + 42} textAnchor="middle" fontSize="12" fontWeight="600" fill={color}>{role}</text>
    </g>
  );
  const reset = () => { setKey(init.rxn); setLogC(init.logC); setP(init.progress); setRunning(false); };
  return (
    <SimShell
      subject="chemistry"
      title="Proton transfer: Brønsted–Lowry acids and bases"
      onReset={reset}
      visual={
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${R.acid} + ${R.base} ${R.arrow} ${R.cAcid} + ${R.cBase}. ${R.acid} donates a proton (acid) and becomes its conjugate base ${R.cBase}; ${R.base} accepts it (base) and becomes its conjugate acid ${R.cAcid}. ${R.water !== "none" ? `${fmt(alpha * 100, alpha < 0.1 ? 2 : 1)}% ionized at ${sci(C)} M.` : ""}`} className="block h-auto w-full select-none">
            <text x={W / 2} y={22} textAnchor="middle" fontSize="12" fill="var(--muted)">{after ? "after the transfer" : "before the transfer"}: drag the slider or press Transfer</text>
            {label(ax, after ? R.cBase : R.acid, after ? "conjugate base" : "acid: H⁺ donor", pairA)}
            {label(bx, after ? R.cAcid : R.base, after ? "conjugate acid" : "base: H⁺ acceptor", pairB)}
            <path d={`M${ax + 62},${cy} Q${(ax + bx) / 2},${cy - 120} ${bx - 62},${cy}`} fill="none" stroke="var(--line)" strokeDasharray="4 4" />
            <circle cx={hx} cy={hy} r={11} fill="var(--danger)" />
            <text x={hx} y={hy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">H⁺</text>
            <text x={W / 2} y={cy + 6} textAnchor="middle" fontSize="20" fill="var(--muted)">{R.arrow === "→" ? "→" : "⇌"}</text>
            <line x1={0} x2={W} y1={164} y2={164} stroke="var(--line)" />
            {R.water === "none" ? (
              <text x={W / 2} y={226} textAnchor="middle" fontSize="13" fill="var(--muted)">Gas-phase reaction: NH₄Cl forms as a white solid smoke</text>
            ) : (
              <>
                <text x={14} y={180} fontSize="11.5" fill="var(--muted)">{N} {isBase ? "NH₃" : R.acid} particles in water: {nIon} ionized</text>
                {pos.map((q, i) => (i < nIon ? (
                  <g key={i}><circle cx={q.x - 6} cy={q.y} r={6} fill={pairA} /><circle cx={q.x + 7} cy={q.y + 2} r={5} fill={pairB} /></g>
                ) : (
                  <circle key={i} cx={q.x} cy={q.y} r={6} fill="var(--muted)" opacity={0.6} />
                )))}
                <g fontSize="11" fill="var(--muted)">
                  <circle cx={20} cy={280} r={5} fill="var(--muted)" opacity={0.6} /><text x={30} y={284}>un-ionized {isBase ? "NH₃" : R.acid}</text>
                  <circle cx={170} cy={280} r={5} fill={pairA} /><text x={180} y={284}>{isBase ? "OH⁻" : R.cBase}</text>
                  <circle cx={260} cy={280} r={5} fill={pairB} /><text x={270} y={284}>{isBase ? "NH₄⁺" : "H₃O⁺"}</text>
                </g>
              </>
            )}
          </svg>
          <div className="space-y-1 border-t border-line px-3 py-2 text-[13px] leading-snug sm:px-4">
            <p className="font-semibold">
              <span style={{ color: pairA }}>{R.acid}</span> + <span style={{ color: pairB }}>{R.base}</span> {R.arrow} <span style={{ color: pairB }}>{R.cAcid}</span> + <span style={{ color: pairA }}>{R.cBase}</span>
            </p>
            <p><span style={{ color: pairA }} className="font-semibold">Pair 1:</span> {R.acid} / {R.cBase} · <span style={{ color: pairB }} className="font-semibold">Pair 2:</span> {R.cAcid} / {R.base} <span className="text-muted">(each pair differs by one H⁺)</span></p>
            <p className="text-muted">{R.note}</p>
          </div>
        </div>
      }
      controls={
        <>
          <label className="block text-sm font-semibold" htmlFor="c2-pt-rxn">Reaction</label>
          <select id="c2-pt-rxn" className="-mt-3 h-10 w-full rounded-md border border-line bg-surface px-2 text-sm" value={key} onChange={(ev) => { setKey(ev.target.value); setP(0); setRunning(false); }}>
            {PROTON_KEYS.map((k) => <option key={k} value={k}>{PROTON_RXNS[k].name}</option>)}
          </select>
          <Slider label="Proton transfer" value={Math.round(p * 100)} min={0} max={100} step={1} unit="%" onChange={(v) => { setRunning(false); setP(v / 100); }} />
          <PlayButton running={running} done={p >= 1} labels={["Transfer H⁺", "Pause", "Again"]} onToggle={() => { if (reduce) { setP(1); return; } setRunning((r) => !r); }} onRestart={() => { setP(0); setRunning(!reduce); }} />
          {R.water !== "none" && <Slider label="Concentration" value={logC} min={-3} max={0} step={0.05} format={(v) => `${fmt(10 ** v, 3)} M`} onChange={setLogC} />}
        </>
      }
      readouts={R.water === "none" ? [
        { label: "Acid (H⁺ donor)", value: R.acid, emphasis: true },
        { label: "Base (H⁺ acceptor)", value: R.base, emphasis: true },
        { label: "Arrhenius acid–base?", value: "No (no water)" },
        { label: "Brønsted–Lowry?", value: "Yes" },
      ] : [
        { label: "Ionized", value: `${fmt(alpha * 100, alpha < 0.1 ? 2 : 1)}%`, emphasis: true },
        { label: isBase ? "[OH⁻]" : "[H₃O⁺]", value: `${sci(x)} M` },
        { label: "pH", value: fmt(pH, 2) },
        { label: "Strength", value: R.K === null ? "Strong (complete)" : `Weak (${isBase ? "Kb" : "Ka"} = ${sci(R.K)})` },
      ]}
      assumptions={[
        "Brønsted–Lowry: an acid donates H⁺ and a base accepts it. Removing H⁺ from an acid gives its conjugate base; adding H⁺ to a base gives its conjugate acid.",
        "Arrhenius: acids produce H⁺ (H₃O⁺) and bases produce OH⁻ in water, so reactions without water fall outside that definition.",
        "Strong acids ionize completely. For weak ones the fraction ionized solves x²/(C − x) = Ka (or Kb), with Ka(acetic) = 1.8 × 10⁻⁵, Ka(HF) = 6.8 × 10⁻⁴, Kb(NH₃) = 1.8 × 10⁻⁵ at 25 °C; water's own ions are ignored.",
        "The particle box rounds to whole particles out of 40, so a weak acid at high concentration may show none or one ionized; the readout gives the exact percentage.",
      ]}
    />
  );
}
