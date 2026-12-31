"""radolint against hadolint: real Dockerfiles, then altered copies of them."""

import subprocess, json, collections, concurrent.futures as cf, random, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
WORK = ROOT / "work"
H = str(WORK / "bin/hadolint")
R = str(WORK / "bin/radolint")
D = []
for l in open(ROOT / "manifests/radolint.txt"):
    repo, path = l.rstrip("\n").split("\t")
    D.append((f"{repo}/{path}", (WORK / "corpus" / repo.replace("/", "__") / path).read_bytes(), "real"))
rnd = random.Random(4)
# mutated real files: drop, swap or duplicate lines, change quotes / continuation
lines = [l for _, b, _ in D for l in b.split(b"\n") if l.strip()]
for i in range(1500):
    f, b, _ = rnd.choice(D)
    L = b.split(b"\n")[:60]
    for _ in range(rnd.randint(1, 4)):
        p = rnd.randrange(len(L))
        k = rnd.randrange(7)
        if k == 0:
            L.pop(p) if len(L) > 1 else 0
        elif k == 1:
            L.insert(p, rnd.choice(lines))
        elif k == 2:
            L[p] = L[p].replace(b'"', b"'")
        elif k == 3:
            L[p] = L[p].rstrip(b"\\")
        elif k == 4:
            L[p] = L[p] + b" \\"
        elif k == 5:
            L[p] = L[p].replace(b" ", b"\t", 1)
        else:
            L[p] = L[p].replace(b"&&", rnd.choice([b"||", b";", b"|", b"&"]), 1)
    D.append((f"mut{i}", b"\n".join(L), "mutated"))


def r(x, b):
    try:
        p = subprocess.run([x, "--no-color", "-f", "json", "-"], input=b, capture_output=True, timeout=20)
        return p.returncode, p.stdout.decode(errors="replace"), p.stderr.decode(errors="replace")[:200]
    except subprocess.TimeoutExpired:
        return "timeout", "", ""


def one(d):
    return d, r(H, d[1]), r(R, d[1])


# Columns are left out here: the two programs may point at a different character.
def items(o):
    try:
        return {(x["line"], x["code"], x["message"]) for x in json.loads(o)}
    except ValueError:
        return {("raw", o[:200])}


def reason(a, b):
    x, y = items(a[1]), items(b[1])
    old, new = x - y, y - x
    if any(i[1] == "DL1000" for i in old if len(i) > 2):
        return "hadolint cannot read the file, radolint can"
    if old and not new and all(i[1] == "DL3003" for i in old):
        return "cd in a subshell is allowed (documented)"
    if not old and new and all(i[1].startswith("SC") for i in new):
        return "newer ShellCheck rule (documented)"
    return "other"


C = collections.Counter()
why = collections.defaultdict(list)
with cf.ThreadPoolExecutor(4) as e:
    for d, a, b in e.map(one, D):
        same = a[0] == b[0] and items(a[1]) == items(b[1])
        C[(d[2], "same" if same else "different")] += 1
        if not same and d[2] == "real":
            why[reason(a, b)].append(d[0])
for k, v in sorted(C.items()):
    print(*k, v)
print("\nWhy the real files differ")
for k, v in why.items():
    print(f"\n{len(v)}: {k}")
    for f in v:
        print("  ", f)
