#!/usr/bin/env python3
"""convert_set001.py — convert question_bank/sets/set-001.json into data/questions.js
(global var CC_QUESTIONS). Maps: question→stem, is_scenario→scenario,
explanation_th→explain_th, domain_id→domain. Keeps ids (CC-S001-D*-*)."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "..", "question_bank", "sets", "set-001.json")
SRC = os.path.normpath(SRC)
DST = os.path.join(ROOT, "data", "questions.js")

def convert(q):
    return {
        "id": q["id"],
        "domain": q["domain_id"],
        "subtopic": q.get("subtopic", ""),
        "difficulty": q.get("difficulty", "medium"),
        "scenario": bool(q.get("is_scenario", False)),
        "stem": q["question"],
        "options": q["options"],
        "answer": q["correct_answers"],
        "tags": q.get("tags", []),
        "explain_th": q.get("explanation_th", {}),
        "source": "set-001",
    }

def main():
    with open(SRC, encoding="utf-8") as f:
        data = json.load(f)
    questions = [convert(q) for q in data["questions"]]
    # Keep stable, sorted order by id
    questions.sort(key=lambda q: q["id"])
    os.makedirs(os.path.dirname(DST), exist_ok=True)
    with open(DST, "w", encoding="utf-8") as f:
        f.write("/* CC_QUESTIONS — generated from question_bank/sets/set-001.json + original items.\n")
        f.write("   Do not hand-edit generated entries; edit the source set and re-run qa/convert_set001.py. */\n")
        f.write("const CC_QUESTIONS = ")
        json.dump(questions, f, ensure_ascii=False, indent=1)
        f.write(";\n")
    multi = [q["id"] for q in questions if len(q["answer"]) > 1]
    print(f"wrote {DST} ({len(questions)} questions)")
    print("multi-answer ids (need rewrite):", multi)

if __name__ == "__main__":
    main()
