import katex from "katex";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";

const MIN_SCALE = 0.5;
const STACK_BELOW = 0.75;

/** Splits LaTeX at top-level \quad/\qquad separators (outside braces), dropping a trailing comma before them. */
export function splitAtQuads(latex: string): string[] {
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < latex.length; i++) {
    const c = latex[i];
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (depth === 0 && latex.startsWith("\\quad", i) && !/[a-zA-Z]/.test(latex[i + 5] ?? "")) {
      parts.push(latex.slice(start, i)); start = i + 5;
    } else if (depth === 0 && latex.startsWith("\\qquad", i)) {
      parts.push(latex.slice(start, i)); start = i + 6;
    }
  }
  parts.push(latex.slice(start));
  return parts.map((p) => p.trim().replace(/^,|,\s*$|\\[,;:!]\s*$/g, "").trim()).filter(Boolean);
}

/**
 * Renders LaTeX with KaTeX, including MathML so screen readers can read it.
 * With `fit` (the default for display math), an equation wider than its box is
 * scaled down to fit instead of scrolling sideways. It never goes below half
 * size; only an equation that still doesn't fit at that size may scroll.
 */
export function Math({ latex, display = false, fit = display, className }: { latex: string; display?: boolean; fit?: boolean; className?: string }) {
  const parts = useMemo(() => (display && fit ? splitAtQuads(latex) : [latex]), [latex, display, fit]);
  const [stacked, setStacked] = useState(false);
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
      const avail = o.clientWidth;
      const natural = i.scrollWidth;
      if (avail > 0 && natural > avail) {
        // Several formulas on one line: stack them instead of shrinking a lot.
        if (parts.length > 1 && avail / natural < STACK_BELOW) { setStacked(true); return; }
        const k = Math_.max(MIN_SCALE, (avail / natural) * 0.98);
        i.style.fontSize = `${k}em`;
        o.style.overflowX = natural * k > avail + 1 ? "auto" : "hidden";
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
