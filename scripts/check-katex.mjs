import katex from "katex";
import { readdirSync } from "node:fs";
// Usage: node scripts/check-katex.mjs [lesson-slug ...]  (no args: every lesson)
const dir = new URL("../content/lessons", import.meta.url).pathname;
const only = process.argv.slice(2).map((s) => s.replace(/\.ts$/, "").replace(/.*\//, ""));
let bad = 0, n = 0;
const check = (where, s, wholeMath = false) => {
  if (typeof s !== "string") return;
  const segs = wholeMath ? [s] : [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
  if (!wholeMath && (s.split("$").length - 1) % 2) { console.log("ODD $:", where, s.slice(0, 80)); bad++; }
  for (const m of segs) { n++; try { katex.renderToString(m, { throwOnError: true, strict: "ignore" }); } catch (e) { bad++; console.log("ERR", where, "|", m.slice(0, 90), "|", e.message.slice(0, 90)); } }
};
for (const f of readdirSync(dir).filter((f) => f.endsWith(".ts") && (!only.length || only.includes(f.slice(0, -3))))) {
  const l = (await import(`${dir}/${f}`)).default;
  l.blocks.forEach((b, i) => {
    const d = b.data, w = `${f}#b${i}`;
    if (b.kind === "formula") check(w, d.latex, true);
    if (b.kind === "worked_example") { check(w, d.title); check(w, d.check); d.steps.forEach((s) => { check(w, s.latex, true); check(w, s.explanation); }); }
    for (const k of ["body", "term", "title", "note"]) if (b.kind !== "worked_example") check(w, d[k]);
    (d.steps ?? []).forEach?.((s) => b.kind === "activity" && check(w, s.body));
  });
  l.questions.forEach((q, i) => {
    const w = `${f}#q${i}`;
    check(w, q.prompt); check(w, q.solution); q.hints.forEach((h) => check(w, h));
    (q.data.choices ?? []).forEach((c) => check(w, c));
  });
}
console.log("checked", n, "math segments;", bad, "problems");
