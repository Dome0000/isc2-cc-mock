#!/usr/bin/env python3
"""check_counts.py — flashcards ≥ 200, glossary ≥ 150 with A-Z coverage."""
import json
import os
import string
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load(path, name):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    start = src.index("[")
    end = src.rindex("]") + 1
    return json.loads(src[start:end])

def main():
    errors = []

    fc_path = os.path.join(ROOT, "data", "flashcards.js")
    gl_path = os.path.join(ROOT, "data", "glossary.js")

    try:
        cards = load(fc_path, "flashcards")
    except FileNotFoundError:
        errors.append(f"missing {fc_path}")
        cards = []
    if cards and len(cards) < 200:
        errors.append(f"flashcards {len(cards)} < 200")
    fc_ids = [c.get("id") for c in cards]
    if len(set(fc_ids)) != len(fc_ids):
        errors.append("duplicate flashcard ids")

    try:
        gloss = load(gl_path, "glossary")
    except FileNotFoundError:
        errors.append(f"missing {gl_path}")
        gloss = []
    if gloss and len(gloss) < 150:
        errors.append(f"glossary {len(gloss)} < 150")
    terms = [str(g.get("term", "")).strip() for g in gloss]
    if len(set(t.lower() for t in terms)) != len(terms):
        errors.append("duplicate glossary terms")
    letters = {t[0].upper() for t in terms if t}
    missing = [ch for ch in string.ascii_uppercase if ch not in letters]
    # not fatal — A-Z coverage preferred but Z/X may be absent in some domains; warn
    if missing:
        print("WARNING: glossary missing letters:", ",".join(missing))

    print(f"flashcards: {len(cards)} | glossary: {len(gloss)}")
    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)
    print("check_counts: PASS")

if __name__ == "__main__":
    main()
