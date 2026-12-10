"""Tiny SVG figure kit for lesson diagrams. Output goes to public/figures/<name>.svg.

Two coordinate systems on one canvas:
- data coordinates via Fig(..., xr=(xmin, xmax), yr=(ymin, ymax)) for graphs;
- pixel coordinates (methods with a `px_` prefix, or raw=True) for free diagrams.

Example:
    from figlib import Fig
    f = Fig("projectile-path", "A parabola-shaped path of a ball ...", w=620, h=380, xr=(0, 40), yr=(0, 12))
    f.grid(5, 2); f.axes("x (m)", "y (m)")
    f.curve(lambda x: x - x * x / 40, 0, 40, color="blue")
    f.point(20, 10, "peak (20, 10)")
    f.save()

Palette (works on the white card in light and dark mode): blue, red, green, orange, purple, gray, ink.
Keep text >= 13px, label things directly instead of legends where possible, and always
pass alt text that describes what the picture shows (it becomes aria-label and is checked).
"""
import html, math, os

C = dict(blue="#2563eb", red="#dc2626", green="#16a34a", orange="#ea580c", purple="#7c3aed",
         gray="#64748b", ink="#1e293b", light="#e2e8f0", fillblue="#dbeafe", fillred="#fee2e2",
         fillgreen="#dcfce7", fillorange="#ffedd5", fillpurple="#ede9fe", fillgray="#f1f5f9")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "figures")
FONT = "font-family='Inter, system-ui, sans-serif' stroke='#fff' stroke-width='4' paint-order='stroke' stroke-linejoin='round'"


def col(c):
    return C.get(c, c)


def esc(s):
    return html.escape(str(s), quote=True)


class Fig:
    def __init__(self, name, alt, w=620, h=380, xr=(0, 10), yr=(0, 10), pad=(56, 24, 24, 46)):
        """pad = (left, top, right, bottom) around the plot area, in pixels."""
        assert len(alt) >= 20, "alt text must describe the picture"
        self.name, self.alt, self.w, self.h = name, alt, w, h
        self.xr, self.yr = xr, yr
        self.L, self.T, self.R, self.B = pad
        self.els = []
        self.n = 0

    # ---- coordinates -------------------------------------------------
    def X(self, x):
        return self.L + (x - self.xr[0]) / (self.xr[1] - self.xr[0]) * (self.w - self.L - self.R)

    def Y(self, y):
        return self.h - self.B - (y - self.yr[0]) / (self.yr[1] - self.yr[0]) * (self.h - self.T - self.B)

    def P(self, x, y, raw=False):
        return (x, y) if raw else (self.X(x), self.Y(y))

    def add(self, s):
        self.els.append(s)

    # ---- graph furniture --------------------------------------------
    def grid(self, dx=1, dy=1):
        x = math.ceil(self.xr[0] / dx) * dx
        while x <= self.xr[1] + 1e-9:
            self.add(f"<line x1='{self.X(x):.1f}' x2='{self.X(x):.1f}' y1='{self.T}' y2='{self.h - self.B}' stroke='{C['light']}'/>")
            x += dx
        y = math.ceil(self.yr[0] / dy) * dy
        while y <= self.yr[1] + 1e-9:
            self.add(f"<line y1='{self.Y(y):.1f}' y2='{self.Y(y):.1f}' x1='{self.L}' x2='{self.w - self.R}' stroke='{C['light']}'/>")
            y += dy

    def axes(self, xlabel="x", ylabel="y", ticks=None, xticks=None, yticks=None, fmt=None):
        """Axes through 0 if 0 is in range, else along the plot edge. ticks=(dx, dy) adds numbers."""
        ax = self.Y(0) if self.yr[0] <= 0 <= self.yr[1] else self.h - self.B
        ay = self.X(0) if self.xr[0] <= 0 <= self.xr[1] else self.L
        self.add(f"<line x1='{self.L}' x2='{self.w - self.R}' y1='{ax:.1f}' y2='{ax:.1f}' stroke='{C['gray']}' stroke-width='1.4'/>")
        self.add(f"<line y1='{self.T}' y2='{self.h - self.B}' x1='{ay:.1f}' x2='{ay:.1f}' stroke='{C['gray']}' stroke-width='1.4'/>")
        if xlabel:
            self.add(f"<text x='{self.w - self.R}' y='{ax - 8:.1f}' text-anchor='end' font-size='14' fill='{C['ink']}' {FONT}>{esc(xlabel)}</text>")
        if ylabel:
            self.add(f"<text x='{ay + 8:.1f}' y='{self.T + 14}' font-size='14' fill='{C['ink']}' {FONT}>{esc(ylabel)}</text>")
        f = fmt or (lambda v: f"{v:g}")
        if ticks:
            xticks = xticks or [i * ticks[0] for i in range(math.ceil(self.xr[0] / ticks[0]), math.floor(self.xr[1] / ticks[0]) + 1)]
            yticks = yticks or [i * ticks[1] for i in range(math.ceil(self.yr[0] / ticks[1]), math.floor(self.yr[1] / ticks[1]) + 1)]
        for v in xticks or []:
            if abs(v) < 1e-12 and self.xr[0] < 0: continue
            self.add(f"<line x1='{self.X(v):.1f}' x2='{self.X(v):.1f}' y1='{ax - 4:.1f}' y2='{ax + 4:.1f}' stroke='{C['gray']}'/>")
            self.add(f"<text x='{self.X(v):.1f}' y='{ax + 19:.1f}' text-anchor='middle' font-size='13' fill='{C['gray']}' {FONT}>{esc(f(v))}</text>")
        for v in yticks or []:
            if abs(v) < 1e-12 and self.yr[0] < 0: continue
            self.add(f"<line y1='{self.Y(v):.1f}' y2='{self.Y(v):.1f}' x1='{ay - 4:.1f}' x2='{ay + 4:.1f}' stroke='{C['gray']}'/>")
            self.add(f"<text x='{ay - 8:.1f}' y='{self.Y(v) + 4:.1f}' text-anchor='end' font-size='13' fill='{C['gray']}' {FONT}>{esc(f(v))}</text>")

    # ---- data marks ----------------------------------------------------
    def _clip(self):
        self.n += 1
        cid = f"c{self.name}{self.n}"
        self.add(f"<clipPath id='{cid}'><rect x='{self.L}' y='{self.T}' width='{self.w - self.L - self.R}' height='{self.h - self.T - self.B}'/></clipPath>")
        return cid

    def curve(self, fn, a=None, b=None, color="blue", width=2.5, dash=None, n=400, label=None, label_at=None):
        """Plot y = fn(x). Breaks the path at undefined points and jumps (asymptotes)."""
        a = self.xr[0] if a is None else a
        b = self.xr[1] if b is None else b
        cid, d, pen, prev = self._clip(), [], False, None
        span = self.yr[1] - self.yr[0]
        for i in range(n + 1):
            x = a + (b - a) * i / n
            try:
                y = fn(x)
                ok = y is not None and math.isfinite(y)
            except (ValueError, ZeroDivisionError, OverflowError):
                ok = False
            if ok and prev is not None and abs(y - prev) > 3 * span: pen = False
            if not ok:
                pen, prev = False, None; continue
            yy = max(min(y, self.yr[1] + span), self.yr[0] - span)
            d.append(f"{'L' if pen else 'M'}{self.X(x):.1f},{self.Y(yy):.1f}")
            pen, prev = True, y
        da = f" stroke-dasharray='{dash}'" if dash else ""
        self.add(f"<path clip-path='url(#{cid})' d='{''.join(d)}' fill='none' stroke='{col(color)}' stroke-width='{width}'{da}/>")
        if label:
            lx = label_at if label_at is not None else a + 0.8 * (b - a)
            self.text(lx, fn(lx), label, color=color, dx=6, dy=-8)

    def param(self, fx, fy, t0, t1, color="blue", width=2.5, n=400, dash=None):
        pts = [(self.X(fx(t0 + (t1 - t0) * i / n)), self.Y(fy(t0 + (t1 - t0) * i / n))) for i in range(n + 1)]
        da = f" stroke-dasharray='{dash}'" if dash else ""
        self.add(f"<path d='M{' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)}' fill='none' stroke='{col(color)}' stroke-width='{width}'{da}/>")

    def shade(self, top, bottom, a, b, color="fillblue", n=200, opacity=0.9):
        """Fill between y = top(x) and y = bottom(x) for a <= x <= b (bottom may be a number)."""
        bot = bottom if callable(bottom) else (lambda x: bottom)
        xs = [a + (b - a) * i / n for i in range(n + 1)]
        pts = [(self.X(x), self.Y(top(x))) for x in xs] + [(self.X(x), self.Y(bot(x))) for x in reversed(xs)]
        self.add(f"<polygon points='{' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)}' fill='{col(color)}' opacity='{opacity}'/>")

    def bars(self, xs, hs, width, color="fillblue", stroke="blue"):
        for x, hgt in zip(xs, hs):
            x0, x1 = self.X(x - width / 2), self.X(x + width / 2)
            y0, y1 = self.Y(max(hgt, 0)), self.Y(min(hgt, 0))
            self.add(f"<rect x='{x0:.1f}' y='{y0:.1f}' width='{x1 - x0:.1f}' height='{y1 - y0:.1f}' fill='{col(color)}' stroke='{col(stroke)}'/>")

    # ---- shapes (data coords, or pixels with raw=True) -------------------
    def line(self, x1, y1, x2, y2, color="ink", width=2, dash=None, raw=False):
        (a, b), (c, d) = self.P(x1, y1, raw), self.P(x2, y2, raw)
        da = f" stroke-dasharray='{dash}'" if dash else ""
        self.add(f"<line x1='{a:.1f}' y1='{b:.1f}' x2='{c:.1f}' y2='{d:.1f}' stroke='{col(color)}' stroke-width='{width}'{da} stroke-linecap='round'/>")

    def arrow(self, x1, y1, x2, y2, color="red", width=2.5, label=None, raw=False, head=11, label_side=1):
        (a, b), (c, d) = self.P(x1, y1, raw), self.P(x2, y2, raw)
        ang, L = math.atan2(d - b, c - a), math.hypot(c - a, d - b)
        if L < 1e-6: return
        ce, de = c - head * 0.8 * math.cos(ang), d - head * 0.8 * math.sin(ang)
        self.add(f"<line x1='{a:.1f}' y1='{b:.1f}' x2='{ce:.1f}' y2='{de:.1f}' stroke='{col(color)}' stroke-width='{width}' stroke-linecap='round'/>")
        p1 = (c - head * math.cos(ang - 0.4), d - head * math.sin(ang - 0.4))
        p2 = (c - head * math.cos(ang + 0.4), d - head * math.sin(ang + 0.4))
        self.add(f"<polygon points='{c:.1f},{d:.1f} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}' fill='{col(color)}'/>")
        if label:
            nx, ny = -math.sin(ang) * label_side, math.cos(ang) * label_side
            self.add(f"<text x='{(a + c) / 2 + nx * 16:.1f}' y='{(b + d) / 2 + ny * 16 + 5:.1f}' text-anchor='middle' font-size='15' font-weight='600' fill='{col(color)}' {FONT}>{esc(label)}</text>")

    def point(self, x, y, label=None, color="ink", r=4.5, open=False, dx=8, dy=-8, raw=False, anchor="start"):
        a, b = self.P(x, y, raw)
        fill = "#fff" if open else col(color)
        self.add(f"<circle cx='{a:.1f}' cy='{b:.1f}' r='{r}' fill='{fill}' stroke='{col(color)}' stroke-width='2'/>")
        if label:
            self.add(f"<text x='{a + dx:.1f}' y='{b + dy:.1f}' text-anchor='{anchor}' font-size='14' fill='{col(color)}' {FONT}>{esc(label)}</text>")

    def text(self, x, y, s, color="ink", size=14, anchor="start", dx=0, dy=0, raw=False, bold=False, italic=False):
        a, b = self.P(x, y, raw)
        w = " font-weight='600'" if bold else ""
        it = " font-style='italic'" if italic else ""
        self.add(f"<text x='{a + dx:.1f}' y='{b + dy:.1f}' text-anchor='{anchor}' font-size='{size}' fill='{col(color)}'{w}{it} {FONT}>{esc(s)}</text>")

    def poly(self, pts, color="ink", fill="none", width=2, raw=False, close=True, dash=None):
        P = [self.P(x, y, raw) for x, y in pts]
        tag = "polygon" if close else "polyline"
        da = f" stroke-dasharray='{dash}'" if dash else ""
        self.add(f"<{tag} points='{' '.join(f'{a:.1f},{b:.1f}' for a, b in P)}' fill='{col(fill)}' stroke='{col(color)}' stroke-width='{width}' stroke-linejoin='round'{da}/>")

    def rect(self, x, y, w, h, color="ink", fill="none", width=2, raw=True, rx=0):
        """Pixel rectangle by default (top-left x, y)."""
        if not raw:
            x0, y0 = self.X(x), self.Y(y + h); w, h = self.X(x + w) - x0, self.Y(y) - y0; x, y = x0, y0
        self.add(f"<rect x='{x:.1f}' y='{y:.1f}' width='{w:.1f}' height='{h:.1f}' rx='{rx}' fill='{col(fill)}' stroke='{col(color)}' stroke-width='{width}'/>")

    def circle(self, x, y, r, color="ink", fill="none", width=2, raw=True, dash=None):
        a, b = self.P(x, y, raw)
        rr = r if raw else abs(self.X(x + r) - self.X(x))
        da = f" stroke-dasharray='{dash}'" if dash else ""
        self.add(f"<circle cx='{a:.1f}' cy='{b:.1f}' r='{rr:.1f}' fill='{col(fill)}' stroke='{col(color)}' stroke-width='{width}'{da}/>")

    def arc(self, cx, cy, r, deg0, deg1, color="ink", width=2, label=None, raw=True):
        """Angle-mark arc in pixel space; degrees measured counterclockwise from +x."""
        a, b = self.P(cx, cy, raw)
        p = lambda d: (a + r * math.cos(math.radians(d)), b - r * math.sin(math.radians(d)))
        (x0, y0), (x1, y1) = p(deg0), p(deg1)
        large = 1 if abs(deg1 - deg0) > 180 else 0
        sweep = 0 if deg1 > deg0 else 1
        self.add(f"<path d='M{x0:.1f},{y0:.1f} A{r},{r} 0 {large} {sweep} {x1:.1f},{y1:.1f}' fill='none' stroke='{col(color)}' stroke-width='{width}'/>")
        if label:
            lx, ly = p((deg0 + deg1) / 2)
            lx, ly = a + (lx - a) * 1.6, b + (ly - b) * 1.6
            self.add(f"<text x='{lx:.1f}' y='{ly + 5:.1f}' text-anchor='middle' font-size='14' fill='{col(color)}' {FONT}>{esc(label)}</text>")

    def raw(self, s):
        """Escape hatch: append raw SVG markup (pixel coordinates)."""
        self.add(s)

    # ---- output --------------------------------------------------------
    def svg(self):
        head = (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {self.w} {self.h}' width='{self.w}' height='{self.h}' "
                f"role='img' aria-label='{esc(self.alt)}'>\n<rect width='{self.w}' height='{self.h}' fill='#fff'/>")
        return head + "\n" + "\n".join(self.els) + "\n</svg>\n"

    def save(self):
        os.makedirs(OUT, exist_ok=True)
        path = os.path.join(OUT, f"{self.name}.svg")
        open(path, "w").write(self.svg())
        return path
