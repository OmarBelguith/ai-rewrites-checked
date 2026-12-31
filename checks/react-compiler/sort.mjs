// Sorts the remaining differences into kinds.
import { readFileSync } from "node:fs";
const r = [0, 1, 2, 3].flatMap((p) => JSON.parse(readFileSync(`different-${p}.json`)));
// does the port move closures out to top-level factory functions? count helper functions
const h = (c) => (c.match(/^(async )?function _\w+\(/gm) || []).length;
const deps = (c) =>
  [...c.matchAll(/\$\[\d+\] !== ([^|&)]+)/g)]
    .map((m) => m[1].trim())
    .sort()
    .join("|");
let out = 0,
  dep = 0,
  only = 0,
  short = 0,
  rest = [];
for (const x of r) {
  const a = h(x.a),
    b = h(x.b);
  if (x.sa !== x.sb) {
    only++;
    continue;
  }
  if (b > a && deps(x.a) === deps(x.b)) {
    out++;
    continue;
  }
  if (deps(x.a) !== deps(x.b)) {
    dep++;
    continue;
  }
  rest.push(x);
}
console.log({
  total: r.length,
  "different cache sizes": only,
  "same watched values, functions moved out": out,
  "different watched values": dep,
  rest: rest.length,
});
for (const x of r.filter((x) => x.sa === x.sb && deps(x.a) !== deps(x.b)).slice(0, 14)) {
  const A = deps(x.a).split("|"),
    B = deps(x.b).split("|");
  console.log(
    x.f.slice(-60),
    "babel-only",
    A.filter((v) => !B.includes(v)).slice(0, 3),
    "rust-only",
    B.filter((v) => !A.includes(v)).slice(0, 3),
  );
}
