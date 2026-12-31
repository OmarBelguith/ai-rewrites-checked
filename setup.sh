#!/usr/bin/env bash
# Downloads every program and every test file into ./work, at fixed versions.
# Linux x86-64. Needs curl, git, python3, node 22+, a C compiler and the
# development headers samtools asks for (zlib, bz2, lzma, curl, ncurses).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p work/bin work/corpus
cd work

echo "== test files"
fetch() {
  dir="corpus/${1/\//__}"
  [ -d "$dir/.git" ] && return
  git init -q "$dir"
  git -C "$dir" remote add origin "https://github.com/$1.git"
  git -C "$dir" fetch -q --depth 1 origin "$2"
  git -C "$dir" -c advice.detachedHead=false checkout -q FETCH_HEAD
}
export -f fetch
xargs -P 6 -n 2 bash -c 'fetch "$0" "$1"' < ../manifests/repositories.txt

echo "== samtools 1.25 and samx 0.3.3"
if [ ! -x bin/samtools ]; then
  curl -fsSL https://github.com/samtools/samtools/releases/download/1.25/samtools-1.25.tar.bz2 | tar xj
  (cd samtools-1.25 && ./configure -q && make -s -j4)
  cp samtools-1.25/samtools bin/
fi

echo "== Python packages (samx, weavon)"
[ -d venv ] || python3 -m venv venv
venv/bin/pip install -q samx==0.3.3 weavon==0.3.3

echo "== Pandoc 3.15"
if [ ! -x bin/pandoc ]; then
  curl -fsSL https://github.com/jgm/pandoc/releases/download/3.15/pandoc-3.15-linux-amd64.tar.gz | tar xz
  cp pandoc-3.15/bin/pandoc bin/
fi

echo "== hadolint 2.15.1 and radolint 0.3.0"
if [ ! -x bin/radolint ]; then
  curl -fsSL -o bin/hadolint https://github.com/hadolint/hadolint/releases/download/v2.15.1/hadolint-linux-x86_64
  chmod +x bin/hadolint
  curl -fsSL https://github.com/DevanshChoubey/radolint/releases/download/v0.3.0/radolint-v0.3.0-x86_64-unknown-linux-musl.tar.gz | tar xz
  cp radolint-v0.3.0-x86_64-unknown-linux-musl/radolint bin/
fi

echo "== Node packages"
for name in react-compiler bloodpdf; do
  mkdir -p "$name"
  cp "../checks/$name/package.json" "$name/"
  (cd "$name" && npm install --silent --ignore-scripts)
done

echo "== Bun 1.3.14, 1.4.0 and 1.5.0"
for version in 1.3.14 1.4.0 1.5.0; do
  [ -x "bin/bun-$version" ] && continue
  mkdir -p "bun-$version"
  curl -fsSL "https://registry.npmjs.org/@oven/bun-linux-x64/-/bun-linux-x64-$version.tgz" | tar xz -C "bun-$version"
  cp "bun-$version/package/bin/bun" "bin/bun-$version"
done
echo "Ready."
