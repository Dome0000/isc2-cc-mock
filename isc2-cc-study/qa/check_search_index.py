#!/usr/bin/env python3
"""check_search_index.py — verify assets/js/search-index.js is fresh (hash matches
current html) and loads as JS-parsable JSON."""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "js", "search-index.js")
HASHFILE = os.path.join(ROOT, "assets", "js", ".search-index.sha")

SECTION_RE = re.compile(r'<section[^>]*class="content-block"', re.I)

def fingerprint():
    import glob
    srcs = []
    for path in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
        rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
        if rel.startswith(".git"):
            continue
        with open(path, encoding="utf-8") as f:
            srcs.append((rel, f.read()))
    fp = hashlib.sha256()
    for rel, raw in sorted(srcs, key=lambda x: x[0]):
        fp.update(rel.encode())
        fp.update(raw.encode())
    return fp.hexdigest()

# Note: build_search_index uses only domains/tools/root html files; replicate loosely
def fingerprint_build():
    srcs = []
    for sub in ("domains", "tools"):
        d = os.path.join(ROOT, sub)
        if os.path.isdir(d):
            for fn in sorted(os.listdir(d)):
                if fn.endswith(".html"):
                    rel = f"{sub}/{fn}"
                    with open(os.path.join(d, fn), encoding="utf-8") as f:
                        srcs.append((rel, f.read()))
    if os.path.exists(os.path.join(ROOT, "index.html")):
        with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
            srcs.append(("index.html", f.read()))
    fp = hashlib.sha256()
    for rel, raw in sorted(srcs, key=lambda x: x[0]):
        fp.update(rel.encode())
        fp.update(raw.encode())
    return fp.hexdigest()

if not os.path.exists(OUT):
    print("ERROR: search-index.js missing — run qa/build_search_index.py")
    sys.exit(1)
if not os.path.exists(HASHFILE):
    print("ERROR: .search-index.sha missing — run qa/build_search_index.py")
    sys.exit(1)

with open(HASHFILE, encoding="utf-8") as f:
    expected = f.read().strip()
actual = fingerprint_build()
if actual != expected:
    print("ERROR: search-index.js is stale — re-run qa/build_search_index.py")
    sys.exit(1)

with open(OUT, encoding="utf-8") as f:
    src = f.read()
try:
    idx = json.loads(src[src.index("["):src.rindex("]") + 1])
except ValueError as e:
    print(f"ERROR: search-index.js is not valid JSON payload: {e}")
    sys.exit(1)
sections = sum(len(p.get("sections", [])) for p in idx)
print(f"check_search_index: PASS ({len(idx)} pages, {sections} sections)")
