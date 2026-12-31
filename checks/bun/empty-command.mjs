// A program name that is an empty string must fail. Bun 1.4.0 and 1.5.0 let it succeed.
import { $ } from "bun";
import { writeFileSync, existsSync, rmSync } from "node:fs";
const e = "";
const t = async (n, f) => {
  let r;
  try {
    const o = await f().quiet();
    r = "resolved, exit " + o.exitCode + " " + JSON.stringify(o.stdout.toString());
  } catch (x) {
    r = "threw: exit " + x.exitCode + " " + JSON.stringify(x.stderr?.toString());
  }
  console.log("  " + n.padEnd(38), r);
};
await t("${empty}", () => $`${e}`);
await t("${empty} --version", () => $`${e} --version`);
await t("${empty} test && echo DEPLOY", () => $`${e} test && echo DEPLOY`);
await t("${empty} test || echo FALLBACK", () => $`${e} test || echo FALLBACK`);
await t("if ${empty} check; then echo YES; fi", () => $`if ${e} check; then echo YES; else echo NO; fi`);
await t('"$UNSET" test && echo DEPLOY', () => $`"$NOT_SET_Q" test && echo DEPLOY`);
await t("nosuchtool test && echo DEPLOY", () => $`nosuchtool_q test && echo DEPLOY`);
await t("${undefined} test && echo DEPLOY", () => $`${undefined} test && echo DEPLOY`);
