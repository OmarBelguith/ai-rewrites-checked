"""Compares page counts and text of the two sets of PDFs. Needs poppler-utils."""

import json, pathlib, subprocess, collections, re

B = pathlib.Path(__file__).resolve().parents[2] / "work/bloodpdf"
r = json.load(open(B / "result.json"))
C = collections.Counter()
out = []


def t(p):
    return subprocess.run(["pdftotext", "-layout", p, "-"], capture_output=True).stdout.decode(
        errors="replace"
    )


def pages(p):
    m = re.search(rb"Pages:\s+(\d+)", subprocess.run(["pdfinfo", p], capture_output=True).stdout)
    return int(m[1]) if m else None


for f, v in r.items():
    k = f[:2]
    if isinstance(v["bp"], str):
        C[(k, "error")] += 1
        print(f, v)
        continue
    cp = pages(str(B / "chrome" / f"{f}.pdf"))
    a, b = (collections.Counter(re.sub(r"\s", "", t(str(B / d / f"{f}.pdf")))) for d in ("chrome", "blood"))
    miss = a - b
    extra = b - a
    n = sum(a.values())
    C[(k, "pages same" if cp == v["bp"] else "pages DIFF")] += 1
    C[(k, "text same" if not miss and not extra else "text DIFF")] += 1
    out.append(
        (sum(miss.values()), f, cp, v["bp"], n, dict(miss.most_common(6)), dict(extra.most_common(4)), v["w"])
    )
print(dict(C))
[print(ascii(o)[:330]) for o in sorted(out, key=lambda o: -o[0])[:14]]
print("page diffs", [(o[1], o[2], o[3]) for o in out if o[2] != o[3]][:30])
