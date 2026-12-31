# AI rewrites, checked

Well-known programs are being replaced by versions written largely by coding agents. This repository runs six of them next to the program they replace, on inputs their authors did not pick, and counts where the results differ.

| Rewrite | Replaces | What was compared | Same |
| --- | --- | --- | --- |
| [samx](https://github.com/ravishar313/samx) 0.3.3 | samtools 1.25 | 67 commands on 30 generated genome files | 2,010 of 2,010 |
| [Weavon](https://github.com/weavon/weavon) 0.3.3 | Pandoc 3.15 | 499 Markdown files, parsed in two styles | 969 of 998 |
| [bloodpdf](https://github.com/ilyasakin/bloodpdf) 1.7.0 | Chrome's PDF export | Page counts of 83 documents | 79 of 83 |
| [radolint](https://github.com/DevanshChoubey/radolint) 0.3.0 | hadolint 2.15.1 | 1,006 real Dockerfiles | 957 of 1,006 |
| [React Compiler in Rust](https://github.com/react/compiler) (oxc-transform-react 0.164.0) | Babel plugin, May 2026 build | Code generated for 2,400 components | 1,997 of 2,400 |
| [Bun](https://github.com/oven-sh/bun) 1.4.0 (Rust) | Bun 1.3.14 (Zig) | About 115,000 generated calls | see below |

The rows measure different things, so don't rank them against each other. A difference is not always a fault: many are fixes. For example, radolint reads 22 Dockerfiles that hadolint cannot read at all.

## Bun: an empty command counts as a success

```js
import { $ } from "bun";
const tool = "";
await $`${tool} test && echo DEPLOY`;
```

Bun 1.3.14 and bash stop with "command not found". Bun 1.4.0 and 1.5.0 print `DEPLOY`. The Zig code told an empty name apart from no name at all, and the Rust code does not.

Bun's own bot found this in June 2026 and wrote a fix, [oven-sh/bun#32280](https://github.com/oven-sh/bun/pull/32280). It was closed as stale in November without being merged.

## Run it

You need Linux on x86-64, about 5 GB of disk, git, curl, Python 3, Node 22 or newer, a C compiler and the libraries samtools builds with. The PDF check also needs the Liberation fonts, `poppler-utils` and Chromium (`npx playwright install chromium`).

```sh
./setup.sh                # downloads the programs and test files at fixed versions
./run.sh samx             # or: weavon, bloodpdf, radolint, react-compiler, bun
```

Each check takes about a minute or less on four cores. The output of the runs behind the table is in [`results`](results). The exact test files are listed in [`manifests`](manifests), with the commit each one comes from.

## Limits

- Everything ran on 31 December 2026 on one Linux machine. Speed was not measured.
- Matching on these inputs does not prove that two programs are equal.
- Not every difference was judged. That applies most to Bun and the React Compiler.
- The React Compiler port is newer than the Babel build it was compared with, so some differences are probably deliberate.
- samx was also run on damaged files. It usually refuses more of them than samtools does. In one case it printed a warning, reported zero reads and exited with success, where samtools refused to open the file.

The checks were written and run with Claude. Several of the projects tested credit Claude in their commits too.

If a result is wrong or a difference is intended, please open an issue.
