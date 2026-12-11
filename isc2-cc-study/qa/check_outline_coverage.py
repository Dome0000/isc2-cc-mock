#!/usr/bin/env python3
"""check_outline_coverage.py — every sub-objective section id from OUTLINE.md
must have a <section ... data-section-id="ID"> in domains/*.html."""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

EXPECTED = [
    "1.1a", "1.1b", "1.2", "1.3", "1.4", "1.5",
    "2.1", "2.2bc", "2.2dr", "2.3", "2.4",
    "3.1", "3.2a", "3.2b",
    "4.1a", "4.1b", "4.1c", "4.2", "4.3", "4.1d",
    "5.1a", "5.1b", "5.2a", "5.2b", "5.3", "5.4", "5.5",
]

found = {}
domains_dir = os.path.join(ROOT, "domains")
for fn in sorted(os.listdir(domains_dir)):
    if not fn.endswith(".html"):
        continue
    with open(os.path.join(domains_dir, fn), encoding="utf-8") as f:
        html = f.read()
    for m in re.finditer(r'data-section-id="([^"]+)"', html):
        found.setdefault(m.group(1), []).append(fn)

missing = [e for e in EXPECTED if e not in found]
print(f"sections found: {sorted(found)}")
if missing:
    print("MISSING:", missing)
    sys.exit(1)
print(f"check_outline_coverage: PASS ({len(EXPECTED)} sections)")
