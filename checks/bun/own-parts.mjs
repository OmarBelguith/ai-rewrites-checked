// Usage: ONLY=yaml bun own-parts.mjs OUTPUT
// Bun's own (ported) parts: generated programs
let s = 4242;
const R = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  I = (n) => Math.floor(R() * n),
  P = (a) => a[I(a.length)];
import { $ } from "bun";
const id = () => P(["a", "b", "c", "foo", "$x"]),
  lit = () =>
    P([
      "1",
      "0",
      "-0",
      "0x10",
      "1e21",
      ".5",
      "1_000n",
      '"s"',
      "'q\\n'",
      "`t${a}u`",
      "null",
      "undefined",
      "true",
      "/a[/]b/gi",
      '"\\u2028"',
      '"</script>"',
    ]);
const E = (d = 0) =>
  d > 3
    ? P([id, lit])()
    : P([
        id,
        lit,
        () =>
          `(${E(d + 1)} ${P(["+", "-", "*", "**", "??", "&&", "||", "===", "==", "<", ">>>", "in", "instanceof", ","])} ${E(d + 1)})`,
        () => `(${P(["!", "-", "+", "~", "typeof ", "void "])}${E(d + 1)})`,
        () => `(${E(d + 1)} ? ${E(d + 1)} : ${E(d + 1)})`,
        () => `[${E(d + 1)}, ...[${E(d + 1)}]]`,
        () => `({${id()}: ${E(d + 1)}, [${E(d + 1)}]: 1, get g(){return ${E(d + 1)}}})`,
        () => `(${E(d + 1)})?.${id()}`,
        () => `((${id()}, {${id()}2 = ${E(d + 1)}} = {}, ...r) => ${E(d + 1)})`,
        () => `(function(){ ${S(d + 1)} })()`,
        () => `(class { static #p = ${E(d + 1)}; static m(){ return this.#p } }).m()`,
        () => `(${E(d + 1)} as any)`,
        () => `(${E(d + 1)}!)`,
        () => `(${E(d + 1)} satisfies unknown)`,
      ])();
const S = (d = 0) =>
  P(
    [
      () => `var ${id()} = ${E(d + 1)};`,
      () => `if (${E(d + 1)}) { ${S(d + 1)} } else ${S(d + 1)}`,
      () => `for (let i = 0; i < 2; i++) { ${S(d + 1)} }`,
      () => `try { ${S(d + 1)} } catch { ${S(d + 1)} } finally {}`,
      () => `return ${E(d + 1)};`,
      () => `switch (${E(d + 1)}) { case ${E(d + 1)}: ${S(d + 1)} default: ${S(d + 1)} }`,
      () => `lbl: { ${S(d + 1)} break lbl; }`,
      () => `enum E${I(9)} { A = 1, B = A << 2, C = "x" }`,
      () => `{ let a = ${E(d + 1)}; ${S(d + 1)} }`,
    ].slice(0, d > 3 ? 1 : 9),
  )();
const W = (l, n) => Array.from({ length: I(n) + 1 }, () => P(l)).join("");
const T = {
  transpile: () => {
    const c = `function f(a,b,c,foo){ ${S()} ${S()} }`;
    return [c, () => new Bun.Transpiler({ loader: "ts", target: "bun" }).transformSync(c)];
  },
  minify: () => {
    const c = `export function f(a,b,c,foo){ ${S()} ${S()} }`;
    return [
      c,
      () =>
        new Bun.Transpiler({
          loader: "ts",
          minifyWhitespace: true,
          inline: true,
          deadCodeElimination: true,
        }).transformSync(c),
    ];
  },
  semver: () => {
    const v = () => W(["1", "2", "0", ".", ".", "-", "a", "+", "x", "*", "10"], 7),
      r =
        P(["^", "~", ">=", "<", "", "=", ">"]) +
        v() +
        P(["", " || " + v(), " " + P(["<", ">"]) + v(), " - " + v()]),
      w = P(["1.2.3", "0.0.1", "1.0.0-a.1", "2.0.0", "10.1.0", v()]);
    return [[w, r], () => [Bun.semver.satisfies(w, r)]];
  },
  semverOrder: () => {
    const v = () => W(["1", "2", ".", ".", "-", "a", "+", "0", "10"], 8),
      a = v(),
      b = v();
    return [[a, b], () => Bun.semver.order(a, b)];
  },
  glob: () => {
    const g = W(
        ["*", "**", "/", "a", "b", ".", "?", "[ab]", "[!a]", "{a,b}", "{a,}", "\\", "!", "ß", "c"],
        6,
      ),
      p = W(["a", "b", "/", ".", "c", "ß", "ab"], 5);
    return [[g, p], () => new Bun.Glob(g).match(p)];
  },
  toml: () => {
    const t = Array.from({ length: I(4) + 1 }, () =>
      P([
        () => `[${W(["a", "b", ".", '"x"'], 3)}]`,
        () =>
          `${W(["a", "b", ".", '"q r"'], 2)} = ${P(["1", "0x1F", "1_000", "1e3", "-0.0", "inf", "nan", '"a\\u00e9"', "'raw\\n'", "[1, 2,]", "{a = 1, b.c = 2}", "true", "1979-05-27T07:32:00Z", '"""\nml\\\n  x"""', "07:32:00", "'''a'''", "+5", "9223372036854775807"])}`,
        () => "# c",
        () => `[[${W(["a", "b"], 1)}]]`,
      ])(),
    ).join("\n");
    return [t, () => Bun.TOML.parse(t)];
  },
  yaml: () => {
    const v = () =>
      P([
        "1",
        "0x1f",
        "0o17",
        "~",
        "yes",
        "true",
        '"a\\tb"',
        "'it''s'",
        "[1, {a: b}]",
        "{a: 1, b: [c]}",
        "|\n    x\n     y\n",
        ">-\n    x\n    y\n",
        "1e3",
        ".inf",
        "2020-01-01",
        "&n v",
        "a: b",
        "- x",
        "-",
        "1:30",
        "!!str 5",
        "# c",
        "a #b",
        "a#b",
      ]);
    const t = Array.from({ length: I(4) + 1 }, () =>
      P([
        () => `${W(["a", "b", "k"], 2)}: ${v()}`,
        () => `${P(["a", "b"])}:\n  - ${v()}\n  - ${v()}`,
        () => `${P(["a", "b"])}:\n  c: ${v()}`,
        () => "---",
      ])(),
    ).join("\n");
    return [t, () => Bun.YAML.parse(t)];
  },
  markdown: () => {
    const t = W(
      [
        "*",
        "**",
        "_",
        "`",
        "a",
        "b ",
        "\n",
        "\n\n",
        "- ",
        "1. ",
        "> ",
        "# ",
        "[x](y)",
        "![i](j)",
        "<b>",
        "&amp;",
        "\\",
        "| a | b |\n|---|---|\n| 1 | 2 |\n",
        "```\n",
        "    ",
        "~~",
        "https://a.b/c_d",
        "<!-- c -->",
        "\t",
      ],
      14,
    );
    return [t, () => Bun.markdown.html(t)];
  },
  stripANSI: () => {
    const t = W(
      [
        "\x1b[31m",
        "\x1b[0m",
        "a",
        "漢",
        "\x1b]8;;u\x07",
        "\x1b",
        "[",
        "\x9b1m",
        "é",
        "\u200d",
        "👨",
        "🏽",
        "\n",
      ],
      9,
    );
    return [t, () => [Bun.stripANSI(t), Bun.stringWidth(t)]];
  },
  escapeHTML: () => {
    const t = W(["<", ">", "&", '"', "'", "a", "é", "漢", "\ud800"], 20);
    return [t, () => Bun.escapeHTML(t)];
  },
  inspect: () => {
    const o = eval(
      "(" +
        P([
          "{a:1,b:{c:[1,2,{d:new Map([[1,2]])}]}}",
          "[,,1]",
          'new Error("x").message',
          '{["a b"]:1n,f(){}}',
          'new Set([[1],"x"])',
          '{a:"' + W(["a", "\\n", '\\"', "'", "é"], 9) + '"}',
          "[1.5,-0,NaN,1e21]",
          "Object.create(null)",
          "new Uint8Array(4)",
          "{get a(){return 1}}",
          'Symbol("x")',
          "[undefined,null]",
        ]) +
        ")",
    );
    return [I(1e9), () => Bun.inspect(o, { depth: I(4) })];
  },
};
import { appendFileSync as ap, writeFileSync as wf } from "node:fs";
wf(process.argv[2], "");
const out = {
  push(x) {
    ap(process.argv[2], x + "\n");
  },
};
for (const k in T)
  if (k === process.env.ONLY)
    for (let i = 0; i < 3000; i++) {
      const [a, f] = T[k]();
      let r;
      try {
        r =
          JSON.stringify(f(), (k, v) =>
            typeof v === "bigint"
              ? v + "n"
              : Object.is(v, -0)
                ? "-0"
                : typeof v === "number" && !isFinite(v)
                  ? String(v)
                  : v,
          ) ?? "undefined";
      } catch (e) {
        r = "ERR " + e?.name;
      }
      out.push(JSON.stringify([k, a, r]));
    }
const words = [
  "a",
  '"b c"',
  "'d'",
  "$HOME_X",
  "$(echo hi)",
  "\\ ",
  "*nomatch",
  "{x,y}",
  "&&",
  "||",
  ";",
  "|",
  "2>&1",
  "echo",
  "echo",
  "echo",
  "true",
  "false",
  "A=1",
  "$A",
  '""',
  "~x",
  "!",
  "#",
  ">/dev/null",
];
if (process.env.ONLY === "shell")
  for (let i = 0; i < 800; i++) {
    const c = "echo " + Array.from({ length: I(6) + 1 }, () => P(words)).join(" ");
    let r;
    try {
      const o = await $`${{ raw: c }}`.quiet().nothrow();
      r = JSON.stringify([o.exitCode, o.stdout.toString(), o.stderr.toString()]);
    } catch (e) {
      r = "ERR " + e?.name;
    }
    out.push(JSON.stringify(["shell", c, r]));
  }
