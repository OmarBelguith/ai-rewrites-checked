// Compares the two results after removing layout differences.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const rq = createRequire(import.meta.url);
const babel = rq("@babel/core");
const gen = rq("@babel/generator").default ?? rq("@babel/generator");
const part = +process.argv[2];
const r = JSON.parse(readFileSync(`compiled-${part}.json`));
const norm = (c) => {
  const ast = babel.parseSync(c, {
    configFile: false,
    babelrc: false,
    filename: "x.jsx",
    parserOpts: { plugins: ["jsx"] },
  });
  const t = babel.types;
  babel.traverse(ast, {
    enter(p) {
      const n = p.node;
      delete n.extra;
      n.leadingComments = n.trailingComments = n.innerComments = null;
      if (p.isImportDeclaration() || p.isEmptyStatement()) return p.remove();
      if (p.isTemplateLiteral() && !n.expressions.length && !p.parentPath.isTaggedTemplateExpression())
        p.replaceWith(t.stringLiteral(n.quasis[0].value.cooked));
      if (p.isJSXExpressionContainer() && t.isStringLiteral(n.expression) && p.parentPath.isJSXAttribute())
        p.replaceWith(n.expression);
      if (
        p.isObjectProperty() &&
        !n.computed &&
        t.isStringLiteral(n.key) &&
        /^[A-Za-z_$][\w$]*$/.test(n.key.value)
      )
        n.key = t.identifier(n.key.value);
      if (p.isVariableDeclaration()) n.kind = n.kind === "const" ? "let" : n.kind;
    },
  });
  ast.program.directives = [];
  return gen(ast, { comments: false, jsescOption: { minimal: true } }).code.replace(/\b_c\d+\(/g, "_c(");
};
const out = [];
let same = 0,
  err = 0;
for (const x of r) {
  let a, b;
  try {
    a = norm(x.na);
    b = norm(x.nb);
  } catch (e) {
    err++;
    continue;
  }
  if (a === b) same++;
  else out.push({ f: x.f, sa: x.sa, sb: x.sb, ev: [...new Set(x.ev)], a, b });
}
writeFileSync(`different-${part}.json`, JSON.stringify(out));
console.log(part, "same", same, "diff", out.length, "err", err);
