#!/usr/bin/env python3
"""merge_new_questions.py — append qa/new_questions.json into data/questions.js."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QJS = os.path.join(ROOT, "data", "questions.js")
NEW = os.path.join(ROOT, "qa", "new_questions.json")

with open(QJS, encoding="utf-8") as f:
    src = f.read()
questions = json.loads(src[src.index("["):src.rindex("]") + 1])
with open(NEW, encoding="utf-8") as f:
    new_qs = json.load(f)
existing_ids = {q["id"] for q in questions}
for q in new_qs:
    if q["id"] in existing_ids:
        print("ERROR: duplicate id", q["id"])
        sys.exit(1)
questions.extend(new_qs)
questions.sort(key=lambda q: q["id"])
with open(QJS, "w", encoding="utf-8") as f:
    f.write("/* CC_QUESTIONS — set-001 converted items (ids CC-S001-*) + original new items (ids CC-NEW-*).\n")
    f.write("   Do not hand-edit generated entries; edit sources and re-run qa/convert_set001.py / merge_new_questions.py. */\n")
    f.write("const CC_QUESTIONS = ")
    json.dump(questions, f, ensure_ascii=False, indent=1)
    f.write(";\n")
print(f"merged: total questions = {len(questions)}")
