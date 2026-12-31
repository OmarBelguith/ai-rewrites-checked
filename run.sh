#!/usr/bin/env bash
# Runs one check, for example: ./run.sh samx. Run ./setup.sh first.
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
name=${1:?"usage: ./run.sh samx|radolint|weavon|bloodpdf|react-compiler|bun"}
checks=$root/checks/$name
case $name in
  samx | radolint) python3 "$checks/check.py" ;;
  weavon) work/venv/bin/python "$checks/check.py" ;;
  bloodpdf)
    python3 "$checks/make_pages.py"
    cp "$checks/render.mjs" work/bloodpdf/
    (cd work/bloodpdf && node render.mjs)
    python3 "$checks/compare.py"
    ;;
  react-compiler)
    cp "$checks"/*.mjs work/react-compiler/
    cd work/react-compiler
    for part in 0 1 2 3; do node compile.mjs $part 4 & done; wait
    for part in 0 1 2 3; do node normalize.mjs $part & done; wait
    node sort.mjs
    ;;
  bun)
    for version in 1.3.14 1.4.0; do
      out=work/bun/$version; mkdir -p "$out"
      "work/bin/bun-$version" "$checks/node-api.mjs" > "$out/node-api.txt" &
      # 1.3.14 crashes on one semver range, so each area gets its own process.
      for area in transpile minify semver semverOrder glob toml yaml markdown stripANSI escapeHTML inspect shell; do
        scratch=$(mktemp -d)
        (cd "$scratch" && ONLY=$area "$root/work/bin/bun-$version" "$checks/own-parts.mjs" "$root/$out/$area.txt" > /dev/null 2>&1 || echo "bun $version stopped early in $area")
      done
      wait
    done
    python3 "$checks/compare.py"
    for version in 1.3.14 1.4.0 1.5.0; do
      echo "Empty command name, bun $version"
      "work/bin/bun-$version" "$checks/empty-command.mjs"
    done
    ;;
  *) echo "unknown check: $name" >&2; exit 2 ;;
esac
