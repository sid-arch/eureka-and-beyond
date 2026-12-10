import katex from "katex";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";

const MIN_SCALE = 0.5;
const STACK_BELOW = 0.75;

/**
 * Splits LaTeX into separate formulas at top-level separators: \quad, \qquad, or a comma
 * followed by a spacing command (", \;", ", \ ", ", \,"). Never splits inside braces or
 * inside \begin...\end environments (those already lay out their own lines).
 */
export function splitAtQuads(latex: string): string[] {
  if (latex.includes("\\begin")) return [latex];
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < latex.length; i++) {
    const c = latex[i];
    if (c === "{") depth++;
    else if (c === "}") depth--;
    if (depth !== 0) continue;
    const quad = /^\\q?quad(?![a-zA-Z])/.exec(latex.slice(i));
    const comma = c === "," ? /^,\s*\\[;, ](?![a-zA-Z])/.exec(latex.slice(i)) : null;
    const sep = quad ?? comma;
    if (sep) { parts.push(latex.slice(start, i)); start = i + sep[0].length; i = start - 1; }
  }
  parts.push(latex.slice(start));
  return parts.map((p) => p.trim().replace(/^,\s*/, "").replace(/,\s*$/, "").replace(/\\[,;:! ]\s*$/, "").trim()).filter(Boolean);
}

export function Math({ latex, display = false, fit = display, className }: { latex: string; display?: boolean; fit?: boolean; className?: string }) {
  const parts = useMemo(() => (display && fit ? splitAtQuads(latex) : [latex]), [latex, display, fit]);
  const [stacked, setStacked] = useState(false);
  // Last resort for one long formula: let KaTeX break the line at relations and operators.
  const [wrapped, setWrapped] = useState(false);
  const wrappedHtml = useMemo(
    () => (wrapped ? katex.renderToString(`\\displaystyle ${latex}`, { displayMode: false, throwOnError: false, output: "htmlAndMathml", strict: "ignore", trust: false }) : ""),
    [wrapped, latex],
  );
  const html = useMemo(
    () => katex.renderToString(latex, { displayMode: display, throwOnError: false, output: "htmlAndMathml", strict: "ignore", trust: false }),
    [latex, display],
  );
  const outer = useRef<HTMLElement>(null);
  const inner = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!fit) return;
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const apply = () => {
      i.style.fontSize = "";
      // Inline math sizes to its own content, so compare against the space its line has.
      const par = o.parentElement;
      const pad = par ? parseFloat(getComputedStyle(par).paddingLeft) + parseFloat(getComputedStyle(par).paddingRight) : 0;
      const avail = display ? o.clientWidth : par ? par.clientWidth - pad : o.clientWidth;
      const natural = i.scrollWidth;
      if (avail > 0 && natural > avail + 2) {
        // Several formulas on one line: stack them instead of shrinking a lot.
        if (parts.length > 1 && avail / natural < STACK_BELOW) { setStacked(true); return; }
        if (display && parts.length === 1 && (avail / natural) * 0.98 < MIN_SCALE && !latex.includes("\\begin")) { setWrapped(true); return; }
        const k = Math_.max(MIN_SCALE, (avail / natural) * 0.98);
        i.style.fontSize = `${k}em`;
        o.style.overflowX = natural * k > avail + 2 ? "auto" : "hidden";
      } else {
        o.style.overflowX = "hidden";
      }
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(o);
    void document.fonts?.ready.then(apply);
    return () => ro.disconnect();
  }, [fit, html, parts.length]);
  if (wrapped) {
    return <div className={cx("math-wrap text-center", className)} dangerouslySetInnerHTML={{ __html: wrappedHtml }} />;
  }
  if (stacked) {
    return <div className={cx("space-y-1", className)}>{parts.map((p, i) => <Math key={i} display fit latex={p} />)}</div>;
  }
  if (!fit) {
    const Tag = display ? "div" : "span";
    return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  // The outer box takes the available width; the inner box keeps the equation's natural width so it can be measured.
  return display ? (
    <div ref={outer as React.RefObject<HTMLDivElement>} className={cx("math-fit max-w-full", className)}>
      <div ref={inner as React.RefObject<HTMLDivElement>} className="math-fit-inner" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  ) : (
    <span ref={outer as React.RefObject<HTMLSpanElement>} className={cx("math-fit inline-block max-w-full align-middle", className)}>
      <span ref={inner as React.RefObject<HTMLSpanElement>} className="math-fit-inner inline-block whitespace-nowrap" dangerouslySetInnerHTML={{ __html: html }} />
    </span>
  );
}

const Math_ = globalThis.Math;
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export function splitMath(text: string): { math: boolean; value: string }[] {
  const out: { math: boolean; value: string }[] = [];
  const re = /\$([^$]+)\$/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ math: false, value: text.slice(last, m.index) });
    out.push({ math: true, value: m[1] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ math: false, value: text.slice(last) });
  return out;
}

/** Plain text with inline math between single dollar signs. Text is rendered as text, never HTML. */
export function RichText({ text }: { text: string }) {
  const parts = useMemo(() => splitMath(text), [text]);
  return <>{parts.map((p, i) => (p.math ? <Math key={i} fit latex={p.value} /> : <Fragment key={i}>{p.value}</Fragment>))}</>;
}
