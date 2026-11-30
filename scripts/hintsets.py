"""Review and replace whole hint lists on practice questions.

Unlike hints.py (which only fills empty lists), this parses every mc/num/short
call, including ones spread over several lines.

usage: hintsets.py stats                        -> questions by number of hints, per course
       hintsets.py dump <course> <max-hints> [limit]
              -> JSON lines: {"id", "kind", "question", "hints", "solution"}
                 for questions in <course> with 1..max-hints hints
       hintsets.py apply <json>                 -> {id: {"old": [...], "new": [...]}}
              replaces a hint list only if it still equals "old".

An id is <lesson-slug>#<offset of the hint list's "[">. Applying changes the
offsets of later questions in that file, so dump again before the next batch.
"""
import collections, glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HINT_ARG = {"mc": 4, "num": 4, "short": 3}


def course_of_lessons():
    cur, first = None, {}
    for f in sorted(glob.glob(f"{ROOT}/content/outlines/*.txt")):
        for line in open(f):
            if line.startswith("@course"):
                cur = line.split()[1]
            m = re.search(r"=> ([a-z0-9-]+)\s*$", line)
            if m:
                first.setdefault(m.group(1), cur)
    return first


def skip_string(s, i):
    """i at an opening quote/backtick; return index just past the closing one."""
    q = s[i]
    j = i + 1
    while True:
        c = s[j]
        if c == "\\" and q != "`":
            j += 2
            continue
        if c == "\\" and q == "`":  # String.raw: backslash is literal, but \` would escape
            j += 2 if s[j + 1] == "`" else 1
            continue
        if c == q:
            return j + 1
        j += 1


def args_of_call(s, open_paren):
    """Return [(start, end)] spans of the top-level arguments of the call."""
    spans, depth, i, start = [], 0, open_paren + 1, open_paren + 1
    while True:
        c = s[i]
        if c in "\"'`":
            i = skip_string(s, i)
            continue
        if c in "([{":
            depth += 1
        elif c in ")]}":
            if depth == 0:
                spans.append((start, i))
                return spans, i
            depth -= 1
        elif c == "," and depth == 0:
            spans.append((start, i))
            start = i + 1
        i += 1


def js_strings(arr):
    """Parse an array literal of "..." / r`...` / `...` strings into Python strings."""
    out, i = [], 0
    while i < len(arr):
        c = arr[i]
        if c == '"':
            j = skip_string(arr, i)
            out.append(json.loads(arr[i:j]))
            i = j
        elif c == "r" and arr[i + 1 : i + 2] == "`":
            j = skip_string(arr, i + 1)
            out.append(arr[i + 2 : j - 1])
            i = j
        elif c == "`":
            j = skip_string(arr, i)
            out.append(arr[i + 1 : j - 1])
            i = j
        else:
            i += 1
    return out


def questions(slug):
    s = open(f"{ROOT}/content/lessons/{slug}.ts").read()
    for m in re.finditer(r"(?<![A-Za-z_.])(mc|num|short)\(", s):
        kind = m.group(1)
        spans, close = args_of_call(s, m.end() - 1)
        k = HINT_ARG[kind]
        if len(spans) <= k + 1:
            continue
        a, b = spans[k]
        while s[a] in " \n\t":
            a += 1
        if s[a] != "[":
            continue
        hints = js_strings(s[a:b])
        sa, sb = spans[k + 1]
        yield {
            "id": f"{slug}#{a}",
            "kind": kind,
            "question": re.sub(r"\s+", " ", s[m.start() : spans[k][0]]).strip()[:1200],
            "hints": hints,
            "solution": js_strings(s[sa:sb])[0][:800] if js_strings(s[sa:sb]) else "",
            "_end": b,
        }


def lessons_for(course):
    first = course_of_lessons()
    return [sl for sl, c in first.items() if c == course and os.path.exists(f"{ROOT}/content/lessons/{sl}.ts")]


cmd = sys.argv[1] if len(sys.argv) > 1 else ""
if cmd == "stats":
    by = collections.defaultdict(collections.Counter)
    for sl, c in course_of_lessons().items():
        if os.path.exists(f"{ROOT}/content/lessons/{sl}.ts"):
            for q in questions(sl):
                by[c][len(q["hints"])] += 1
    tot = collections.Counter()
    for c, cnt in by.items():
        tot.update(cnt)
        print(f"{c:42s}", dict(sorted(cnt.items())))
    print(f"{'total':42s}", dict(sorted(tot.items())), "questions:", sum(tot.values()))
elif cmd == "dump":
    course, mx = sys.argv[2], int(sys.argv[3])
    lim = int(sys.argv[4]) if len(sys.argv) > 4 else 10**9
    n = 0
    for sl in lessons_for(course):
        for q in questions(sl):
            if 1 <= len(q["hints"]) <= mx and n < lim:
                q.pop("_end")
                print(json.dumps(q, ensure_ascii=False))
                n += 1
elif cmd == "apply":
    H = json.load(open(sys.argv[2]))
    by = collections.defaultdict(dict)
    for k, v in H.items():
        slug, off = k.split("#")
        by[slug][int(off)] = v
    done = 0
    for slug, offs in by.items():
        p = f"{ROOT}/content/lessons/{slug}.ts"
        s = open(p).read()
        found = {int(q["id"].split("#")[1]): q for q in questions(slug)}
        for off in sorted(offs, reverse=True):
            q = found.get(off)
            assert q, f"{slug}#{off}: no hint list at this offset (dump again)"
            assert q["hints"] == offs[off]["old"], f"{slug}#{off}: hints changed since dump"
            new = offs[off]["new"]
            assert new and all(isinstance(h, str) and h.strip() for h in new), f"{slug}#{off}: empty hint"
            arr = "[" + ", ".join(json.dumps(h, ensure_ascii=False) for h in new) + "]"
            s = s[:off] + arr + s[q["_end"]:]
            done += 1
        open(p, "w").write(s)
    print("applied", done)
else:
    print(__doc__)
