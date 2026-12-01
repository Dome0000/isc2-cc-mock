#!/usr/bin/env python3
"""apply_fix_patch.py — apply qa/fix_multi_patch.json over data/questions.js in place.
Patch entries replace matching ids entirely."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QJS = os.path.join(ROOT, "data", "questions.js")
PATCH = os.path.join(ROOT, "qa", "fix_multi_patch.json")

with open(QJS, encoding="utf-8") as f:
    src = f.read()
start = src.index("[")
end = src.rindex("]") + 1
questions = json.loads(src[start:end])
with open(PATCH, encoding="utf-8") as f:
    patch = {p["id"]: p for p in json.load(f)}

replaced = 0
for i, q in enumerate(questions):
    p = patch.get(q["id"])
    if p:
        merged = dict(q)
        for k in ("stem", "options", "answer", "difficulty", "explain_th"):
            if k in p:
                merged[k] = p[k]
        questions[i] = merged
        replaced += 1

with open(QJS, "w", encoding="utf-8") as f:
    f.write("/* CC_QUESTIONS — DO NOT hand-edit the generated 100 set-001 entries; edit source + re-run converter.\n")
    f.write("   New items added manually may use ids CC-NEW-D<x>-<nnn>. */\n")
    f.write("const CC_QUESTIONS = ")
    json.dump(questions, f, ensure_ascii=False, indent=1)
    f.write(";\n")
print(f"replaced {replaced} questions")
left = [q["id"] for q in questions if len(q["answer"]) > 1]
print("remaining multi-answer:", left)
