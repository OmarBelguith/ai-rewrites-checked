import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createEngine } from "bloodpdf";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
// Run from work/bloodpdf. Needs the Liberation fonts.
mkdirSync("blood", { recursive: true });
mkdirSync("chrome", { recursive: true });

const L = "/usr/share/fonts/truetype/liberation/Liberation";
const fs = readdirSync("pages").sort();
const res = {};
const e = await createEngine();
for (const [fam, fn] of [
  ["Liberation Sans", "Sans"],
  ["Liberation Mono", "Mono"],
  ["Liberation Serif", "Serif"],
])
  for (const [w, st, sf] of [
    [400, "normal", "Regular"],
    [700, "normal", "Bold"],
    [400, "italic", "Italic"],
    [700, "italic", "BoldItalic"],
  ])
    e.registerFont({ family: fam, weight: w, style: st, data: readFileSync(`${L}${fn}-${sf}.ttf`) });
for (const f of fs) {
  try {
    const r = e.renderDetailed(readFileSync("pages/" + f, "utf8"), { pageSize: "A4", margin: "15mm" });
    writeFileSync("blood/" + f + ".pdf", r.pdf);
    res[f] = { bp: r.pageCount, ms: Math.round(r.renderMs), w: (r.warnings || []).slice(0, 2) };
  } catch (x) {
    res[f] = { bp: "ERR " + x.message.slice(0, 120) };
  }
}
const b = await chromium.launch();
await Promise.all(
  [0, 1, 2, 3].map(async (k) => {
    const p = await b.newPage({ javaScriptEnabled: false });
    for (const f of fs.filter((_, i) => i % 4 == k)) {
      await p.setContent(readFileSync("pages/" + f, "utf8"), { waitUntil: "domcontentloaded" });
      writeFileSync(
        "chrome/" + f + ".pdf",
        await p.pdf({
          format: "A4",
          margin: { top: "15mm", bottom: "15mm", left: "15mm", right: "15mm" },
          printBackground: true,
        }),
      );
    }
  }),
);
await b.close();
writeFileSync("result.json", JSON.stringify(res));
