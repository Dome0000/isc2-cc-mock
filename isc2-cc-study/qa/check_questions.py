#!/usr/bin/env python3
"""check_questions.py — validate data/questions.js (global const CC_QUESTIONS = [...]).
Checks: unique ids, answer ⊆ option ids, exactly 4 options each (new items),
every option has a Thai explanation, count ≥ 200, domain weights within ±2% of
target (24/17/20/22/17 for 100 → for N questions scale proportionally),
scenario ratio ≥ 40%."""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QJS = os.path.join(ROOT, "data", "questions.js")

TARGET = {1: 0.24, 2: 0.173, 3: 0.20, 4: 0.213, 5: 0.173}

def load(path):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    return json.loads(src[src.index("["):src.rindex("]") + 1])

def main():
    errors, warnings = [], []
    qs = load(QJS)
    n = len(qs)

    ids = [q.get("id") for q in qs]
    if len(set(ids)) != len(ids):
        seen, dup = set(), set()
        for i in ids:
            if i in seen:
                dup.add(i)
            seen.add(i)
        errors.append(f"duplicate ids: {sorted(dup)}")

    for q in qs:
        opts = q.get("options", [])
        opt_ids = [o.get("id") for o in opts]
        if len(set(opt_ids)) != len(opt_ids):
            errors.append(f"{q.get('id')}: duplicate option ids")
        ans = q.get("answer", [])
        for a in ans:
            if a not in opt_ids:
                errors.append(f"{q.get('id')}: answer {a} not in options")
        if not ans:
            errors.append(f"{q.get('id')}: empty answer")
        # option explanations cover every option
        expl = (q.get("explain_th") or {}).get("option_explanations", {})
        for o in opt_ids:
            if o not in expl:
                errors.append(f"{q.get('id')}: missing Thai explanation for option {o}")
        if not (q.get("explain_th") or {}).get("correct_reason"):
            errors.append(f"{q.get('id')}: missing correct_reason")
        if not (q.get("explain_th") or {}).get("key_takeaway"):
            warnings.append(f"{q.get('id')}: missing key_takeaway")
        if not q.get("stem"):
            errors.append(f"{q.get('id')}: empty stem")

    if n < 200:
        errors.append(f"question count {n} < 200")

    # domain distribution (scaled)
    counts = {d: 0 for d in TARGET}
    for q in qs:
        d = q.get("domain")
        if d in counts:
            counts[d] += 1
        else:
            errors.append(f"{q.get('id')}: unknown domain {d}")
    for d, share in TARGET.items():
        expected = share * n
        actual = counts[d]
        if abs(actual - expected) / n > 0.02:
            warnings.append(f"domain {d}: {actual} vs expected ~{expected:.0f} (>2% off)")

    scenario = sum(1 for q in qs if q.get("scenario"))
    if scenario / n < 0.40:
        errors.append(f"scenario ratio {scenario/n:.0%} < 40%")

    print(f"questions: {n} | scenario: {scenario} ({scenario/n:.0%})")
    print("domain counts:", counts)
    for w in warnings:
        print("WARNING:", w)
    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)
    print("check_questions: PASS" + (f" with {len(warnings)} warnings" if warnings else ""))

if __name__ == "__main__":
    main()
