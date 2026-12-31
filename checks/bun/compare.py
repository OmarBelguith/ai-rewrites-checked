"""Counts where two result files differ, per area, and shows the shortest examples."""

import collections, json, pathlib

W = pathlib.Path(__file__).resolve().parents[2] / "work/bun"


def rows(path):
    return [json.loads(x) for x in path.read_text().split("\n") if x]


total = 0
old_files = sorted((W / "1.3.14").glob("*.txt"))
for old_file in old_files:
    old, new = rows(old_file), rows(W / "1.4.0" / old_file.name)
    count, different, shown = collections.Counter(), collections.Counter(), collections.defaultdict(list)
    # 1.3.14 crashes part way through "semver", so its file is shorter there.
    for a, b in zip(old, new):
        assert a[:2] == b[:2], "the two runs got different inputs"
        count[a[0]] += 1
        if a[2] != b[2]:
            different[a[0]] += 1
            shown[a[0]].append((a[1], a[2], b[2]))
    total += sum(count.values())
    for area in count:
        print(f"{area}: {different[area]} of {count[area]} different")
        for given, was, now in sorted(shown[area], key=lambda t: len(str(t)))[:2]:
            print("    input ", ascii(given)[:110])
            print("    1.3.14", ascii(was)[:110])
            print("    1.4.0 ", ascii(now)[:110])
print("calls compared:", total)
