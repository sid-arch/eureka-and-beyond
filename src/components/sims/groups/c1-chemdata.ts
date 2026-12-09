// Shared data and pure helpers for the c1 introductory-chemistry simulations:
// atomic masses, formula parsing, molar mass, subscripts and number formatting.

/** Conventional atomic masses (g/mol), IUPAC values rounded as on a school periodic table. */
export const ATOMIC_MASS: Record<string, number> = {
  H: 1.008, He: 4.003, Li: 6.94, Be: 9.012, B: 10.81, C: 12.01, N: 14.01, O: 16.0, F: 19.0, Ne: 20.18,
  Na: 22.99, Mg: 24.31, Al: 26.98, Si: 28.09, P: 30.97, S: 32.06, Cl: 35.45, Ar: 39.95, K: 39.1, Ca: 40.08,
  Fe: 55.85, Cu: 63.55, Zn: 65.38, Br: 79.9, Ag: 107.87, I: 126.9, Ba: 137.33, Pb: 207.2, Ga: 69.72,
  Mn: 54.94, Cr: 52.0, Sn: 118.71, Xe: 131.29, Se: 78.97, Au: 196.97,
};

export const ELEMENT_NAMES: Record<string, string> = {
  H: "hydrogen", He: "helium", Li: "lithium", Be: "beryllium", B: "boron", C: "carbon", N: "nitrogen", O: "oxygen", F: "fluorine", Ne: "neon",
  Na: "sodium", Mg: "magnesium", Al: "aluminum", Si: "silicon", P: "phosphorus", S: "sulfur", Cl: "chlorine", Ar: "argon", K: "potassium", Ca: "calcium",
  Fe: "iron", Cu: "copper", Zn: "zinc", Br: "bromine", Ag: "silver", I: "iodine", Ba: "barium", Pb: "lead", Ga: "gallium", Xe: "xenon", Se: "selenium",
};

/** Parse a formula such as "Ca3(PO4)2" or "C6H12O6" (unicode subscripts allowed) into element counts. */
export function parseFormula(formula: string): Record<string, number> {
  const s = formula.replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080));
  let i = 0;
  const readNum = () => {
    let n = "";
    while (i < s.length && /[0-9]/.test(s[i])) n += s[i++];
    return n ? Number(n) : 1;
  };
  const group = (): Record<string, number> => {
    const out: Record<string, number> = {};
    const add = (k: string, v: number) => { out[k] = (out[k] ?? 0) + v; };
    while (i < s.length && s[i] !== ")") {
      if (s[i] === "(") {
        i++;
        const inner = group();
        i++; // ")"
        const m = readNum();
        for (const [k, v] of Object.entries(inner)) add(k, v * m);
      } else if (/[A-Z]/.test(s[i])) {
        let el = s[i++];
        while (i < s.length && /[a-z]/.test(s[i])) el += s[i++];
        add(el, readNum());
      } else {
        i++; // skip anything else (charges, dots, spaces)
      }
    }
    return out;
  };
  return group();
}

export function molarMass(formula: string): number {
  return Object.entries(parseFormula(formula)).reduce((m, [el, n]) => m + (ATOMIC_MASS[el] ?? NaN) * n, 0);
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sub = (n: number) => (n === 1 ? "" : String(n).split("").map((d) => SUB[Number(d)]).join(""));
export const sup = (n: number) => String(n).split("").map((d) => SUP[Number(d)]).join("");
/** Turn plain digits in a formula into subscripts: "C6H12O6" → "C₆H₁₂O₆". */
export const subs = (f: string) => f.replace(/[0-9]/g, (d) => SUB[Number(d)]);
/** Charge as a superscript: 2 → "²⁺", -1 → "⁻". */
export const chargeSup = (q: number) => (q === 0 ? "" : `${Math.abs(q) === 1 ? "" : sup(Math.abs(q))}${q > 0 ? "⁺" : "⁻"}`);

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);

/** Format with a fixed number of significant figures, using scientific notation for very large/small values. */
export function sci(x: number, sig = 4): string {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -3 && e < sig) return x.toPrecision(sig);
  const m = x / 10 ** e;
  let ms = m.toPrecision(sig);
  let ee = e;
  if (Math.abs(Number(ms)) >= 10) { ms = (m / 10).toPrecision(sig); ee += 1; }
  return `${ms} × 10${ee < 0 ? "⁻" : ""}${sup(Math.abs(ee))}`;
}

/** Element colors for particle drawings (fill, label color). CSS variables keep them readable in both themes. */
export const EL_STYLE: Record<string, { fill: string; text: string; r: number }> = {
  H: { fill: "var(--surface)", text: "var(--ink)", r: 7 },
  He: { fill: "#c8a2e8", text: "#17233b", r: 8 },
  C: { fill: "#3a4255", text: "#fff", r: 10 },
  N: { fill: "var(--primary)", text: "#fff", r: 10 },
  O: { fill: "var(--danger)", text: "#fff", r: 10 },
  Na: { fill: "var(--math)", text: "#fff", r: 11 },
  Cl: { fill: "var(--success)", text: "#fff", r: 12 },
  S: { fill: "#d9b310", text: "#17233b", r: 11 },
  Fe: { fill: "#9a5b3c", text: "#fff", r: 11 },
  Cu: { fill: "var(--chem)", text: "#17233b", r: 11 },
  Zn: { fill: "#8e9bb3", text: "#17233b", r: 11 },
  Ag: { fill: "#c3cad6", text: "#17233b", r: 11 },
  Mg: { fill: "#7fb8d8", text: "#17233b", r: 11 },
  Si: { fill: "#b58b5a", text: "#fff", r: 11 },
  Ar: { fill: "#e3a0c0", text: "#17233b", r: 9 },
};
export const elStyle = (el: string) => EL_STYLE[el] ?? { fill: "var(--muted)", text: "#fff", r: 11 };

// ---------------------------------------------------------------------------
// Ions for formula building, naming and reactions
// ---------------------------------------------------------------------------

export interface Ion {
  id: string;
  /** Symbol without charge, with unicode subscripts, e.g. "NO₃". */
  sym: string;
  charge: number;
  name: string;
  poly?: boolean;
  /** Element that sets the charge (for main-group cations: its group). */
  group?: number;
  /** True for metals that can form more than one charge, so the name needs a Roman numeral. */
  roman?: boolean;
}

export const CATIONS: Ion[] = [
  { id: "Li", sym: "Li", charge: 1, name: "lithium", group: 1 },
  { id: "Na", sym: "Na", charge: 1, name: "sodium", group: 1 },
  { id: "K", sym: "K", charge: 1, name: "potassium", group: 1 },
  { id: "Mg", sym: "Mg", charge: 2, name: "magnesium", group: 2 },
  { id: "Ca", sym: "Ca", charge: 2, name: "calcium", group: 2 },
  { id: "Ba", sym: "Ba", charge: 2, name: "barium", group: 2 },
  { id: "Al", sym: "Al", charge: 3, name: "aluminum", group: 13 },
  { id: "Zn", sym: "Zn", charge: 2, name: "zinc" },
  { id: "Ag", sym: "Ag", charge: 1, name: "silver" },
  { id: "Fe2", sym: "Fe", charge: 2, name: "iron(II)", roman: true },
  { id: "Fe3", sym: "Fe", charge: 3, name: "iron(III)", roman: true },
  { id: "Cu1", sym: "Cu", charge: 1, name: "copper(I)", roman: true },
  { id: "Cu2", sym: "Cu", charge: 2, name: "copper(II)", roman: true },
  { id: "Pb2", sym: "Pb", charge: 2, name: "lead(II)", roman: true },
  { id: "NH4", sym: "NH₄", charge: 1, name: "ammonium", poly: true },
];

export const ANIONS: Ion[] = [
  { id: "F", sym: "F", charge: -1, name: "fluoride", group: 17 },
  { id: "Cl", sym: "Cl", charge: -1, name: "chloride", group: 17 },
  { id: "Br", sym: "Br", charge: -1, name: "bromide", group: 17 },
  { id: "I", sym: "I", charge: -1, name: "iodide", group: 17 },
  { id: "O", sym: "O", charge: -2, name: "oxide", group: 16 },
  { id: "S", sym: "S", charge: -2, name: "sulfide", group: 16 },
  { id: "N", sym: "N", charge: -3, name: "nitride", group: 15 },
  { id: "OH", sym: "OH", charge: -1, name: "hydroxide", poly: true },
  { id: "NO3", sym: "NO₃", charge: -1, name: "nitrate", poly: true },
  { id: "NO2", sym: "NO₂", charge: -1, name: "nitrite", poly: true },
  { id: "C2H3O2", sym: "C₂H₃O₂", charge: -1, name: "acetate", poly: true },
  { id: "SO4", sym: "SO₄", charge: -2, name: "sulfate", poly: true },
  { id: "SO3", sym: "SO₃", charge: -2, name: "sulfite", poly: true },
  { id: "CO3", sym: "CO₃", charge: -2, name: "carbonate", poly: true },
  { id: "PO4", sym: "PO₄", charge: -3, name: "phosphate", poly: true },
];

export const findIon = (list: Ion[], id: string) => list.find((i) => i.id === id) ?? list[0];

/** Lowest whole-number ratio of cation to anion that makes the total charge zero. */
export function ionRatio(cat: Ion, an: Ion) {
  const L = lcm(cat.charge, Math.abs(an.charge));
  return { nCat: L / cat.charge, nAn: L / Math.abs(an.charge) };
}

/** Write one ion n times inside a formula, adding parentheses for more than one polyatomic ion. */
export const ionPart = (ion: Ion, n: number) => (n === 1 ? ion.sym : ion.poly ? `(${ion.sym})${sub(n)}` : `${ion.sym}${sub(n)}`);

export function ionicFormula(cat: Ion, an: Ion) {
  const { nCat, nAn } = ionRatio(cat, an);
  return ionPart(cat, nCat) + ionPart(an, nAn);
}

export const ionicName = (cat: Ion, an: Ion) => `${cat.name} ${an.name}`;
/** Formula with ASCII digits for molar-mass parsing. */
export const plain = (f: string) => f.replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080));
