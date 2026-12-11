#!/usr/bin/env python3
"""check_links.py — verify internal hrefs/srcs exist and #anchors resolve.
No external http(s) resource is allowed except on reference/references.html."""
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

HTML_FILES = []
for dirpath, _, files in os.walk(ROOT):
    if ".git" in dirpath:
        continue
    for fn in files:
        if fn.endswith(".html"):
            HTML_FILES.append(os.path.join(dirpath, fn))

class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs = []   # (attr, value, lineno)
        self.imgs = []   # (src, alt, lineno)
        self.ids = set()
        self.id_list = []
        self.lineno = 1
    def handle_starttag(self, tag, attrs):
        self.lineno = self.getpos()[0]
        attr_map = dict(attrs)
        if tag.lower() == "img":
            self.imgs.append((attr_map.get("src") or "", attr_map.get("alt"), self.lineno))
        for name, value in attrs:
            if name in ("href", "src", "action") and value:
                self.refs.append((name, value, self.lineno))
            if name == "id" and value:
                self.ids.add(value)
                self.id_list.append(value)
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

errors = []
parsed = {}
for f in HTML_FILES:
    p = LinkParser()
    with open(f, encoding="utf-8") as fh:
        p.feed(fh.read())
    parsed[f] = p

def resolve(base_file, ref):
    if ref.startswith(("http://", "https://", "mailto:", "tel:", "javascript:", "data:")):
        return None
    path_part, _, frag = ref.partition("#")
    if not path_part:
        return (base_file, frag)
    target = os.path.normpath(os.path.join(os.path.dirname(base_file), path_part))
    return (target, frag)

for f, p in parsed.items():
    is_references = os.path.normpath(f).endswith(os.path.join("reference", "references.html"))
    for attr, value, lineno in p.refs:
        low = value.lower()
        if low.startswith(("http://", "https://")):
            if not is_references:
                errors.append(f"{os.path.relpath(f, ROOT)}:{lineno}: external link not allowed here: {value}")
            continue
        r = resolve(f, value)
        if r is None:
            continue
        target, frag = r
        if not os.path.exists(target):
            errors.append(f"{os.path.relpath(f, ROOT)}:{lineno}: broken {attr} -> {value}")
        elif frag and target.endswith(".html"):
            tp = parsed.get(target)
            if tp is None:
                tp = LinkParser()
                with open(target, encoding="utf-8") as fh:
                    tp.feed(fh.read())
                parsed[target] = tp
            if frag not in tp.ids:
                errors.append(f"{os.path.relpath(f, ROOT)}:{lineno}: anchor #{frag} not found in {os.path.relpath(target, ROOT)}")
    # verify every <img> has non-empty alt text
    for src, alt, lineno in p.imgs:
        if alt is None or not alt.strip():
            errors.append(f"{os.path.relpath(f, ROOT)}:{lineno}: <img> missing non-empty alt attribute (src={src})")
    # duplicate ids within page
    from collections import Counter
    dup = [i for i, c in Counter(p.id_list).items() if c > 1]
    for d in dup:
        errors.append(f"{os.path.relpath(f, ROOT)}: duplicate id \"{d}\"")

if errors:
    for e in errors:
        print("ERROR:", e)
    sys.exit(1)
print(f"check_links: PASS ({len(HTML_FILES)} html files)")
