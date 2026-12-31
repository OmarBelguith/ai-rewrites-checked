import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const rq = createRequire(import.meta.url);
const babel = rq("@babel/core");
const rcp = rq("babel-plugin-react-compiler");
const { transformSync } = rq("oxc-transform-react");
// Run from work/react-compiler as: node compile.mjs PART PARTS
const [, , part, parts] = process.argv;
const F = readFileSync("../../manifests/react-compiler.txt", "utf8")
  .trim()
  .split("\n")
  .map((l) => {
    const [r, p] = l.split("\t");
    return r.replace("/", "__") + "/" + p;
  })
  .filter((_, i) => i % +parts === +part);
const strip = (c) =>
  babel.transformSync(c, {
    configFile: false,
    babelrc: false,
    filename: "x.jsx",
    parserOpts: { plugins: ["jsx"] },
    comments: false,
    compact: false,
    retainLines: false,
    generatorOpts: { jsescOption: { minimal: true } },
  }).code;
const slots = (c) =>
  [...c.matchAll(/\b_c\d*\((\d+)\)/g)]
    .map((m) => +m[1])
    .sort((a, b) => a - b)
    .join(",");
const out = [];
for (const f of F) {
  const src = readFileSync("../corpus/" + f, "utf8");
  let a,
    b,
    ev = [],
    eb = "";
  try {
    a = babel.transformSync(src, {
      configFile: false,
      babelrc: false,
      filename: "/x/" + f,
      plugins: [
        [
          rcp.default ?? rcp,
          {
            panicThreshold: "none",
            target: "19",
            logger: {
              logEvent: (_, e) =>
                ev.push(
                  e.kind +
                    (e.kind == "CompileError"
                      ? ":" + (e.detail?.options?.category ?? e.detail?.category ?? e.detail?.reason ?? "")
                      : ""),
                ),
            },
          },
        ],
      ],
      presets: [[rq("@babel/preset-typescript"), { onlyRemoveTypeImports: true }]],
      parserOpts: { plugins: ["jsx", "typescript"] },
    }).code;
  } catch (e) {
    a = null;
    ev = ["THROW " + e.message.slice(0, 150)];
  }
  try {
    const r = transformSync("/x/" + f, src, {
      jsx: "preserve",
      typescript: { onlyRemoveTypeImports: true },
      reactCompiler: {
        panicThreshold: "none",
        target: "19",
        reportDiagnostics: true,
        reportCompilationOutcomes: true,
      },
    });
    b = r.fatal ? null : r.code;
    eb = (r.errors || []).map((e) => e.message.slice(0, 140)).join(" | ");
  } catch (e) {
    b = null;
    eb = "THROW " + e.message.slice(0, 200);
  }
  let na = null,
    nb = null;
  try {
    na = a && strip(a);
  } catch (e) {}
  try {
    nb = b && strip(b);
  } catch (e) {
    nb = null;
    eb += " UNPARSEABLE " + e.message.slice(0, 150);
  }
  out.push({
    f,
    sa: a === null ? "fail" : slots(a),
    sb: b === null ? "fail" : slots(b),
    same: na !== null && na === nb,
    ev,
    eb,
    na,
    nb,
  });
}
writeFileSync(`compiled-${part}.json`, JSON.stringify(out));
