"""Weavon against Pandoc: real Markdown, HTML and RST files, four output formats."""

import subprocess, json, collections, concurrent.futures as cf, pathlib, weavon

ROOT = pathlib.Path(__file__).resolve().parents[2]
P = str(ROOT / "work/bin/pandoc")
S = []
for l in open(ROOT / "manifests/weavon.txt"):
    repo, path = l.rstrip("\n").split("\t")
    S.append(str(ROOT / "work/corpus" / repo.replace("/", "__") / path))


def widths_out(x):
    """The same document with the relative widths of table columns removed."""
    if isinstance(x, list):
        return [widths_out(y) for y in x]
    if isinstance(x, dict):
        if x.get("t") == "ColWidth":
            return {"t": "ColWidthDefault"}
        return {k: widths_out(v) for k, v in x.items()}
    return x


def one(a):
    f, rd = a
    t = open(f, encoding="utf8", newline="").read()
    r = []
    for to in ("json", "html", "latex", "rst"):
        p = subprocess.run([P, "-f", rd, "-t", to], input=t.encode(), capture_output=True, timeout=40)
        try:
            w = weavon.convert(t, to, rd)
        except Exception as e:
            w = "EXC " + type(e).__name__ + str(e)[:150]
        if p.returncode:
            g = "EXC"
        else:
            g = p.stdout.decode()
        if to == "json" and g[:1] == "{" and w[:1] == "{":
            same = json.loads(g)["blocks"] == json.loads(w)["blocks"]
        else:
            same = g.rstrip() == w.rstrip() or (g == "EXC" and w[:3] == "EXC")
        r.append((to, same, g, w))
    return f, rd, r


jobs = [
    (f, rd)
    for f in S
    for rd in (("markdown", "gfm") if f.endswith(".md") else (("html",) if f.endswith(".html") else ("rst",)))
]
C = collections.Counter()
only_widths = 0
with cf.ThreadPoolExecutor(4) as e:
    for f, rd, r in e.map(one, jobs):
        for to, s, g, w in r:
            C[(rd, to, "same" if s else "different")] += 1
            if (
                to == "json"
                and not s
                and widths_out(json.loads(g)["blocks"]) == widths_out(json.loads(w)["blocks"])
            ):
                only_widths += 1
print("read as, written as, result: count (json is the parsed document)")
for k in sorted(C):
    print(*k, C[k])
print("parsed documents that differ only in table column widths:", only_widths)
