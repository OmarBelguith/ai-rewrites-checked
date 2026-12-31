"""Turns the sampled Markdown files into plain HTML pages and copies the web pages."""

import concurrent.futures as cf, pathlib, re, subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "work/bloodpdf/pages"
OUT.mkdir(parents=True, exist_ok=True)
CSS = "body{font-family:'Liberation Sans';font-size:12px;line-height:1.5;margin:0}code,pre{font-family:'Liberation Mono';font-size:11px}pre{white-space:pre-wrap;background:#f4f4f4;padding:8px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:4px}"

files = []
for line in open(ROOT / "manifests/bloodpdf.txt"):
    repo, path = line.rstrip("\n").split("\t")
    files.append(ROOT / "work/corpus" / repo.replace("/", "__") / path)
markdown = [f for f in files if f.suffix == ".md"]
web = [f for f in files if f.suffix == ".html"]


def page(item):
    i, f = item
    cmd = [ROOT / "work/bin/pandoc", "-f", "gfm", "-t", "html", "--syntax-highlighting=none", f]
    body = subprocess.run(cmd, capture_output=True, check=True).stdout.decode()
    body = re.sub(r"<img[^>]*>", "", body)
    (OUT / f"md{i:03d}.html").write_text(
        f"<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS}</style></head><body>{body}</body></html>"
    )


list(cf.ThreadPoolExecutor(4).map(page, enumerate(markdown)))
for i, f in enumerate(web):
    (OUT / f"web{i:03d}.html").write_text(f.read_text(errors="replace"))
print(len(markdown), "pages from Markdown,", len(web), "web pages")
