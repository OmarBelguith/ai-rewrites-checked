"""samx against samtools: generated genome files, then damaged copies of them.

Each command runs with both programs on the same files. A result counts as the
same when the exit code and the output match, ignoring the @PG line in which a
program signs its own name.
"""

import pathlib, random, subprocess, os, hashlib, concurrent.futures as cf, collections

ROOT = pathlib.Path(__file__).resolve().parents[2] / "work"
S = str(ROOT / "bin/samtools")
X = str(ROOT / "venv/bin/samx")
W = str(ROOT / "samx")
os.makedirs(W, exist_ok=True)
R = random.Random(31)


def sam(n, path):
    refs = [("chr1", 20000), ("chr2", 9000), ("M", 1500)]
    seq = {r: "".join(R.choice("ACGT") for _ in range(l)) for r, l in refs}
    open(path + ".fa", "w").write(
        "".join(
            f">{r}\n" + "\n".join(s[i : i + 60] for i in range(0, len(s), 60)) + "\n" for r, s in seq.items()
        )
    )
    L = (
        ["@HD\tVN:1.6\tSO:unsorted"]
        + [f"@SQ\tSN:{r}\tLN:{l}" for r, l in refs]
        + ["@RG\tID:g1\tSM:s1\tLB:l1", "@RG\tID:g2\tSM:s2", "@CO\tx"]
    )
    for i in range(n):
        r, l = R.choice(refs)
        k = R.randint(20, 120)
        p = R.randint(1, l - k - 40)
        kind = R.random()
        ops = []
        q = ""
        rp = p - 1
        if kind < 0.15:
            c = R.randint(1, 6)
            ops.append(f"{c}S")
            q += "".join(R.choice("ACGTN") for _ in range(c))
        a = R.randint(8, k)
        ops.append(f"{a}M")
        q += seq[r][rp : rp + a]
        rp += a
        if kind > 0.5:
            o = R.choice("IDN")
            c = R.randint(1, 9)
            ops.append(f"{c}{o}")
            if o == "I":
                q += "".join(R.choice("ACGT") for _ in range(c))
            else:
                rp += c
            b = R.randint(5, 20)
            ops.append(f"{b}M")
            q += seq[r][rp : rp + b]
        q = "".join(R.choice("ACGT") if R.random() < 0.02 else c for c in q)
        ql = "".join(chr(33 + R.choice([2, 12, 25, 37, 40, 60, 93])) for _ in q) if R.random() > 0.05 else "*"
        fl = R.choice([0, 16, 0x63, 0x93, 0x53, 0xA3, 4, 256, 1024, 2048, 0x401 | 2, 77, 141, 512, 0x900])
        un = fl & 4
        mr = R.choice(["=", "*", "chr2"])
        mp = R.randint(1, 1400) if mr != "*" else 0
        tags = [
            t
            for t in (
                "NM:i:%d" % R.randint(0, 300),
                "RG:Z:" + R.choice(["g1", "g2", "nope"]),
                "XF:f:%s" % R.choice(["1.5", "0.1", "1e-10", "3.4e+38"]),
                "XB:B:s,%d,-3" % R.randint(-9, 9),
                "XA:A:q",
                "XH:H:1AFF",
                "XZ:Z:a b",
                "MD:Z:%d" % len(q),
                "BC:Z:ACGT-T",
                "XI:i:-2147483648",
            )
            if R.random() < 0.3
        ]
        L.append(
            "\t".join(
                [
                    f"r{R.randint(1,n//2)}",
                    str(fl),
                    "*" if un else r,
                    "0" if un else str(p),
                    str(R.choice([0, 3, 20, 60, 255])),
                    "*" if un else "".join(ops),
                    mr if not (un and mr == "=") else "*",
                    str(mp if not (un and mr == "=") else 0),
                    str(R.randint(-500, 500)),
                    q,
                    ql,
                ]
                + tags
            )
        )
    open(path, "w").write("\n".join(L) + "\n")


def run(c, cwd):
    try:
        p = subprocess.run(c, shell=True, cwd=cwd, capture_output=True, timeout=30)
        return p.returncode, p.stdout
    except subprocess.TimeoutExpired:
        return "timeout", b""


regs = ["chr1:100-900", "chr1:5,000", "chr2", "M:1400-1500", "'*'", "chr1:19990-30000", "chrX"]
CM = (
    [
        "view -h {b}",
        "view -c {b}",
        "view -c -F 0x904 -q 20 {b}",
        "view -f 2 -G 1024 {b}",
        "view -r g1 {b}",
        "view -d BC:ACGT-T {b}",
        "view -e 'mapq>=20 && [NM]<100' {b}",
        "view -e 'length(seq)>50 && cigar=~\"D\"' {b}",
        "view -m 40 {b}",
        "view -s 7.35 {b}",
        "view -c -L r.bed {b}",
        "view -M -L r.bed {b}",
        "flagstat {b}",
        "flagstat -O json {b}",
        "idxstats {b}",
        "stats {b}",
        "coverage {b}",
        "coverage -m {b}",
        "depth -a {b}",
        "depth -J -q 20 -Q 10 {b}",
        "depth -s {b}",
        "mpileup -f f.fa {b}",
        "mpileup -A -Q 0 -B -f f.fa {b}",
        "mpileup -s -O -r chr1:1-3000 {b}",
        "bedcov r.bed {b}",
        "consensus {b}",
        "consensus -m simple -f fastq {b}",
        "fasta {b}",
        "fastq -N {b}",
        "fastq -T RG,BC -F 0 {b}",
        "quickcheck -v {b}",
        "calmd {b} f.fa",
        "collate -O {b} tmp{t}",
        "sort -n -O sam {b}",
        "sort -t NM -O sam {b}",
        "sort -N -O sam {b}",
        "fixmate -O sam n.bam -",
        "markdup -s -O sam {b} -",
        "addreplacerg -r ID:zz -O sam {b}",
        "reheader -c cat {b}",
        "split -u u{t}.sam -f '%!_{t}.sam' --output-fmt sam {b}",
        "ampliconclip -b r.bed -O sam {b}",
        "samples {b}",
        "reference -r chr1 c.cram",
        "head -n 5 {b}",
        "merge -O sam - {b} n.bam",
        "phase {b}",
        "targetcut {b}",
        "dict f.fa",
        "faidx f.fa chr1:10-90 M",
        "faidx -i f.fa chr2:5-70",
        "checksum {b}",
        "ampliconstats r.bed {b}",
        "view -h c.cram",
        "view c.cram chr1:100-900",
        "view -h --input-fmt-option decode_md=1 c.cram",
    ]
    + [f"view {{b}} {g}" for g in regs]
    + [f"depth -r {g} {{b}}" for g in regs[:4]]
)


def norm(b):
    return b"\n".join(
        l
        for l in b.split(b"\n")
        if not l.startswith(b"@PG")
        and not l.startswith(b"# The command line")
        and b"This file was produced by" not in l
    )


def one(a):
    i, cm = a
    d = f"{W}/{i}"
    r = []
    for t, x in (("A", S), ("B", X)):
        r.append(run(f"{x} " + cm.replace("{b}", "s.bam").replace("{t}", t), d))
    s = r[0][0] == r[1][0] and norm(r[0][1]) == norm(r[1][1])
    return i, cm, s, [(z[0], hashlib.md5(z[1]).hexdigest()[:6], len(z[1])) for z in r]


N = 30
for i in range(N):
    d = f"{W}/{i}"
    os.makedirs(d, exist_ok=True)
    sam([40, 300, 1500][i % 3], d + "/x.sam")
    os.replace(d + "/x.sam.fa", d + "/f.fa")
    open(d + "/r.bed", "w").write(
        "".join(
            f"chr1\t{s}\t{s+R.randint(1,300)}\tp{j}\t60\t{'+-'[j%2]}\n"
            for j, s in enumerate(sorted(R.sample(range(19000), 12)))
        )
    )
    run(
        f"{S} sort -o s.bam x.sam && {S} index s.bam && {S} sort -n -o n.bam x.sam && {S} view -C -T f.fa -o c.cram s.bam && {S} index c.cram && {S} faidx f.fa",
        d,
    )
print("setup ok", sum(os.path.exists(f"{W}/{i}/c.cram.crai") for i in range(N)))
C = collections.defaultdict(lambda: [0, 0, None])
with cf.ThreadPoolExecutor(4) as e:
    for i, cm, s, r in e.map(one, [(i, c) for i in range(N) for c in CM]):
        C[cm][0] += 1
        if not s:
            C[cm][1] += 1
            C[cm][2] = C[cm][2] or (i, r)
print("comparisons", sum(v[0] for v in C.values()), "different", sum(v[1] for v in C.values()))
for k, v in C.items():
    if v[1]:
        print(v[1], "/", v[0], k, v[2])

# collate and reheader write compressed files, so compare them after decoding.
bad = 0
for i in range(N):
    for cm in ("collate -O s.bam tq", "reheader -c cat s.bam"):
        o = [norm(run(f"{t} {cm} | {S} view -h --no-PG -", f"{W}/{i}")[1]) for t in (S, X)]
        bad += o[0] != o[1]
print("collate/reheader different after decoding:", bad, "of", 2 * N)
fails = [cm for cm in CM if run(f"{S} " + cm.replace("{b}", "s.bam").replace("{t}", "z"), W + "/0")[0] != 0]
print("commands that fail in samtools itself:", len(fails), fails)

print("\nDamaged files (kind, samtools, samx, output): count")
jobs = []
R = random.Random(8)
for i in range(6):
    d = f"{W}/{i}"
    for f in ("s.bam", "c.cram", "x.sam", "s.bam.bai"):
        b = open(f"{d}/{f}", "rb").read()
        for k in range(25):
            c = bytearray(b)
            m = R.choice(["cut", "flip", "zero", "dup"])
            p = R.randrange(len(c))
            if m == "cut":
                c = c[:p]
            elif m == "flip":
                c[p] ^= 1 << R.randrange(8)
            elif m == "zero":
                c[p : p + 16] = bytes(len(c[p : p + 16]))
            else:
                c[p:p] = c[p : p + 20]
            n = f"bad{k}_{f}"
            if f == "s.bam.bai":
                n = f"bad{k}.bam"
                open(f"{d}/{n}", "wb").write(open(d + "/s.bam", "rb").read())
                open(f"{d}/{n}.bai", "wb").write(c)
            else:
                open(f"{d}/{n}", "wb").write(c)
            for cm in (
                (["view -h", "flagstat", "view -c", "quickcheck", "stats", "depth"])
                if f != "s.bam.bai"
                else ["idxstats", "view"]
            ):
                jobs.append((d, f, m, k, f"{cm} {n}" + (" chr1:100-9000" if cm == "view" else "")))


def two(j):
    d, f, m, k, c = j
    a = run(f"{S} {c}", d)
    b = run(f"{X} {c}", d)
    return j, a, b


C = collections.Counter()
ex = {}


def st(r):
    return "ok" if r[0] == 0 else "error"


with cf.ThreadPoolExecutor(4) as e:
    for j, a, b in e.map(two, jobs):
        A, B = st(a), st(b)
        same = norm(a[1]) == norm(b[1])
        k = (j[1], A, B, "same output" if same else "different output")
        C[k] += 1
        ex.setdefault(k, []).append((j[0][-1:], j[2], j[4], len(a[1]), len(b[1])))
for k, v in sorted(C.items(), key=str):
    print(v, k, ex[k][:3] if (k[1] != k[2] or (k[1] == "ok" and k[3] != "same output")) else "")
