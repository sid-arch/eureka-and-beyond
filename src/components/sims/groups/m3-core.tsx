// Group m3 (statistics): shared probability functions, random generators and
// small SVG helpers used by every m3 simulation. Everything here is pure and
// tested in tests/sims-m3.test.ts.

import type { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Random numbers
// ---------------------------------------------------------------------------

export type Rng = () => number;

/** Small, fast seeded generator (mulberry32). Returns numbers in [0, 1). */
export function makeRng(seed = Math.floor(Math.random() * 2 ** 31)): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal draw (Box–Muller). */
export function randNormal(rng: Rng) {
  let u = 0;
  while (u <= 1e-12) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

export const randBinom = (rng: Rng, n: number, p: number) => {
  let k = 0;
  for (let i = 0; i < n; i++) if (rng() < p) k++;
  return k;
};

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------------------
// Population shapes (standardized: mean 0, SD 1)
// ---------------------------------------------------------------------------

export type Shape = "normal" | "skewed" | "uniform" | "bimodal";
export const SHAPES: Shape[] = ["normal", "skewed", "uniform", "bimodal"];
const BI_SD = Math.sqrt(0.19);

/** One standardized draw from a population shape (exact mean 0, SD 1). */
export function drawShape(shape: Shape, rng: Rng) {
  switch (shape) {
    case "uniform":
      return (rng() - 0.5) * Math.sqrt(12);
    case "skewed": {
      let u = 0;
      while (u <= 1e-12) u = rng();
      return -Math.log(u) - 1; // exponential(1) shifted to mean 0
    }
    case "bimodal":
      return (rng() < 0.5 ? -0.9 : 0.9) + BI_SD * randNormal(rng);
    default:
      return randNormal(rng);
  }
}

/** Density of the standardized shape at z. */
export function shapeDensity(shape: Shape, z: number) {
  switch (shape) {
    case "uniform":
      return Math.abs(z) <= Math.sqrt(3) ? 1 / (2 * Math.sqrt(3)) : 0;
    case "skewed":
      return z >= -1 ? Math.exp(-(z + 1)) : 0;
    case "bimodal":
      return 0.5 * normalPdf(z, -0.9, BI_SD) + 0.5 * normalPdf(z, 0.9, BI_SD);
    default:
      return normalPdf(z);
  }
}

// ---------------------------------------------------------------------------
// Descriptive statistics
// ---------------------------------------------------------------------------

export const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : NaN);

/** Sample standard deviation (divide by n − 1). */
export function sampleSd(xs: readonly number[]) {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1));
}

/** Quartiles by the median-of-halves method used in US textbooks. */
export function fiveNumber(xs: readonly number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const med = (a: number[]) => (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2);
  const n = s.length;
  const lower = s.slice(0, Math.floor(n / 2));
  const upper = s.slice(Math.ceil(n / 2));
  const q1 = lower.length ? med(lower) : s[0];
  const q3 = upper.length ? med(upper) : s[n - 1];
  const iqr = q3 - q1;
  const fence = [q1 - 1.5 * iqr, q3 + 1.5 * iqr];
  const inl = s.filter((v) => v >= fence[0] && v <= fence[1]);
  return { min: s[0], q1, median: med(s), q3, max: s[n - 1], iqr, lowWhisker: inl[0], highWhisker: inl[inl.length - 1], outliers: s.filter((v) => v < fence[0] || v > fence[1]) };
}

/** Least-squares line and the usual regression summaries. */
export function linReg(xs: readonly number[], ys: readonly number[]) {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  const b = sxx > 0 ? sxy / sxx : 0;
  const a = my - b * mx;
  const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  const resid = xs.map((x, i) => ys[i] - (a + b * x));
  const sse = resid.reduce((s, e) => s + e * e, 0);
  const s = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN;
  const seb = n > 2 && sxx > 0 ? s / Math.sqrt(sxx) : NaN;
  return { a, b, r, r2: r * r, resid, sse, s, seb, mx, my, sx: n > 1 ? Math.sqrt(sxx / (n - 1)) : NaN, sy: n > 1 ? Math.sqrt(syy / (n - 1)) : NaN };
}

// ---------------------------------------------------------------------------
// Distributions
// ---------------------------------------------------------------------------

export const normalPdf = (x: number, mu = 0, sigma = 1) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));

/** Normal CDF via erfc with a high-accuracy rational approximation (W. J. Cody style via erf series/CF). */
export function normalCdf(x: number, mu = 0, sigma = 1) {
  const z = (x - mu) / sigma;
  // Use the regularized gamma function: Φ(z) = ½(1 + sign(z)·P(½, z²/2)).
  if (!Number.isFinite(z)) return z > 0 ? 1 : 0;
  const p = gammaP(0.5, (z * z) / 2);
  return z >= 0 ? 0.5 + 0.5 * p : 0.5 - 0.5 * p;
}

/** Inverse standard normal CDF (Acklam's algorithm, refined with one Newton step). */
export function invNorm(p: number) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  let x: number;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pl) {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const e = normalCdf(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

/** ln Γ(x) for x > 0 (Lanczos, g = 7). */
export function lnGamma(x: number): number {
  const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lnGamma(1 - x);
  x -= 1;
  let s = g[0];
  for (let i = 1; i < 9; i++) s += g[i] / (x + i);
  const t = x + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s);
}

/** Regularized lower incomplete gamma P(a, x). */
export function gammaP(a: number, x: number) {
  if (x <= 0) return 0;
  if (!Number.isFinite(x)) return 1;
  const lnPre = -x + a * Math.log(x) - lnGamma(a);
  if (x < a + 1) {
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n < 500; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return Math.min(1, sum * Math.exp(lnPre));
  }
  // Continued fraction for Q(a, x) (modified Lentz).
  let b = x + 1 - a;
  let c = 1e300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.max(0, 1 - Math.exp(lnPre) * h);
}

function betacf(a: number, b: number, x: number) {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < 1e-300) d = 1e-300;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return h;
}

/** Regularized incomplete beta I_x(a, b). */
export function betaI(x: number, a: number, b: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function tPdf(t: number, df: number) {
  return Math.exp(lnGamma((df + 1) / 2) - lnGamma(df / 2) - 0.5 * Math.log(df * Math.PI) - ((df + 1) / 2) * Math.log(1 + (t * t) / df));
}

export function tCdf(t: number, df: number) {
  if (!Number.isFinite(t)) return t > 0 ? 1 : 0;
  const tail = 0.5 * betaI(df / (df + t * t), df / 2, 0.5);
  return t > 0 ? 1 - tail : tail;
}

/** Inverse t CDF by bisection (accurate to ~1e-10). */
export function tInv(p: number, df: number) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  let lo = -1;
  let hi = 1;
  while (tCdf(lo, df) > p) lo *= 2;
  while (tCdf(hi, df) < p) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-10; i++) {
    const m = (lo + hi) / 2;
    if (tCdf(m, df) < p) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

export function chiSqPdf(x: number, df: number) {
  if (x < 0) return 0;
  if (x === 0) return df === 2 ? 0.5 : df < 2 ? Infinity : 0;
  return Math.exp((df / 2 - 1) * Math.log(x) - x / 2 - (df / 2) * Math.log(2) - lnGamma(df / 2));
}
export const chiSqCdf = (x: number, df: number) => gammaP(df / 2, x / 2);

export function lnChoose(n: number, k: number) {
  return lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
}
export function binomPmf(k: number, n: number, p: number) {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}
export function binomCdf(k: number, n: number, p: number) {
  let s = 0;
  for (let i = 0; i <= Math.min(n, Math.floor(k)); i++) s += binomPmf(i, n, p);
  return Math.min(1, s);
}
/** Geometric: P(X = k) for the trial number k = 1, 2, … of the first success. */
export const geomPmf = (k: number, p: number) => (k >= 1 && Number.isInteger(k) ? (1 - p) ** (k - 1) * p : 0);
export const geomCdf = (k: number, p: number) => (k < 1 ? 0 : 1 - (1 - p) ** Math.floor(k));

// ---------------------------------------------------------------------------
// Inference
// ---------------------------------------------------------------------------

export type Tail = "less" | "greater" | "two";

/** P-value for a standardized statistic from a symmetric (z or t) reference distribution. */
export function pValue(stat: number, tail: Tail, cdf: (x: number) => number) {
  if (!Number.isFinite(stat)) return stat > 0 ? (tail === "less" ? 1 : 0) : tail === "greater" ? 1 : 0;
  if (tail === "less") return cdf(stat);
  if (tail === "greater") return 1 - cdf(stat);
  return Math.min(1, 2 * Math.min(cdf(stat), 1 - cdf(stat)));
}

/** Critical value z* for a confidence level C (0 < C < 1). */
export const zStar = (C: number) => invNorm(1 - (1 - C) / 2);
export const tStar = (C: number, df: number) => tInv(1 - (1 - C) / 2, df);

/** Welch–Satterthwaite degrees of freedom. */
export function welchDf(s1: number, n1: number, s2: number, n2: number) {
  const v1 = (s1 * s1) / n1;
  const v2 = (s2 * s2) / n2;
  return (v1 + v2) ** 2 / ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
}

/** Expected counts, chi-square statistic, contributions and df for an r × c table. */
export function chiSquareTable(obs: number[][]) {
  const rows = obs.map((r) => r.reduce((s, v) => s + v, 0));
  const cols = obs[0].map((_, j) => obs.reduce((s, r) => s + r[j], 0));
  const total = rows.reduce((s, v) => s + v, 0);
  const expected = obs.map((r, i) => r.map((_, j) => (total ? (rows[i] * cols[j]) / total : 0)));
  const contrib = obs.map((r, i) => r.map((o, j) => (expected[i][j] > 0 ? (o - expected[i][j]) ** 2 / expected[i][j] : 0)));
  const stat = contrib.flat().reduce((s, v) => s + v, 0);
  const df = (obs.length - 1) * (obs[0].length - 1);
  return { rows, cols, total, expected, contrib, stat, df, p: 1 - chiSqCdf(stat, df) };
}

/** Goodness of fit: observed counts vs hypothesized proportions. */
export function chiSquareGof(obs: number[], props: number[]) {
  const n = obs.reduce((s, v) => s + v, 0);
  const ps = props.reduce((s, v) => s + v, 0);
  const expected = props.map((p) => (n * p) / ps);
  const contrib = obs.map((o, i) => (expected[i] > 0 ? (o - expected[i]) ** 2 / expected[i] : 0));
  const stat = contrib.reduce((s, v) => s + v, 0);
  const df = obs.length - 1;
  return { n, expected, contrib, stat, df, p: 1 - chiSqCdf(stat, df) };
}

// ---------------------------------------------------------------------------
// Formatting and SVG helpers
// ---------------------------------------------------------------------------

/** Formats a probability for readouts: small values in scientific-ish form. */
export function fmtP(p: number) {
  if (!Number.isFinite(p)) return "—";
  if (p < 0.0001) return "< 0.0001";
  return p.toFixed(4);
}

/** "Nice" tick values covering [lo, hi] with about `count` ticks. */
export function niceTicks(lo: number, hi: number, count = 6) {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

export function XAxis({ lo, hi, y, sx, count = 6, label, format = (v: number) => String(v) }: { lo: number; hi: number; y: number; sx: (v: number) => number; count?: number; label?: string; format?: (v: number) => string }) {
  const ticks = niceTicks(lo, hi, count);
  return (
    <g>
      <line x1={sx(lo)} x2={sx(hi)} y1={y} y2={y} stroke="var(--muted)" strokeWidth={1.5} />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={sx(v)} x2={sx(v)} y1={y} y2={y + 5} stroke="var(--muted)" />
          <text x={sx(v)} y={y + 17} textAnchor="middle" fontSize="11" fill="var(--muted)">{format(v)}</text>
        </g>
      ))}
      {label && <text x={(sx(lo) + sx(hi)) / 2} y={y + 33} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted)">{label}</text>}
    </g>
  );
}

export function YAxis({ lo, hi, x, sy, count = 5, label, format = (v: number) => String(v) }: { lo: number; hi: number; x: number; sy: (v: number) => number; count?: number; label?: string; format?: (v: number) => string }) {
  const ticks = niceTicks(lo, hi, count);
  return (
    <g>
      <line x1={x} x2={x} y1={sy(lo)} y2={sy(hi)} stroke="var(--muted)" strokeWidth={1.5} />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x - 4} x2={x} y1={sy(v)} y2={sy(v)} stroke="var(--muted)" />
          <text x={x - 6} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{format(v)}</text>
        </g>
      ))}
      {label && <text transform={`translate(${x - 34} ${(sy(lo) + sy(hi)) / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted)">{label}</text>}
    </g>
  );
}

/** Area under a curve between a and b, as an SVG path. */
export function areaPath(f: (x: number) => number, a: number, b: number, sx: (v: number) => number, sy: (v: number) => number, n = 80) {
  if (!(b > a)) return "";
  let d = `M${sx(a).toFixed(1)},${sy(0).toFixed(1)}`;
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    d += `L${sx(x).toFixed(1)},${sy(Number.isFinite(y) ? y : 0).toFixed(1)}`;
  }
  return `${d}L${sx(b).toFixed(1)},${sy(0).toFixed(1)}Z`;
}

/** Polyline of a function over [a, b], clipped to a maximum value. */
export function linePath(f: (x: number) => number, a: number, b: number, sx: (v: number) => number, sy: (v: number) => number, yMax = Infinity, n = 160) {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = Math.min(yMax, f(x));
    if (!Number.isFinite(y)) continue;
    d += `${d ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
  }
  return d;
}

/** Bin values into equal-width bins on [lo, hi]; values outside are clamped into the end bins. */
export function binCounts(xs: readonly number[], lo: number, hi: number, bins: number) {
  const c = new Array<number>(bins).fill(0);
  const w = (hi - lo) / bins;
  for (const x of xs) {
    if (!Number.isFinite(x)) continue;
    c[Math.min(bins - 1, Math.max(0, Math.floor((x - lo) / w)))]++;
  }
  return c;
}

/** Labeled checkbox matching the sim controls. */
export function Check({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--primary)]" />
      {label}
    </label>
  );
}

/** Read a string param restricted to allowed values. */
export function strParam<T extends string>(p: Record<string, unknown> | undefined, key: string, fallback: T, allowed: readonly T[]): T {
  const v = p?.[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}
export function boolParam(p: Record<string, unknown> | undefined, key: string, fallback: boolean) {
  const v = p?.[key];
  return typeof v === "boolean" ? v : fallback;
}
