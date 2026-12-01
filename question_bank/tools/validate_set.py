#!/usr/bin/env python3
"""
validate_set.py - Quality and Schema Validator for ISC2 CC Mock Exam sets.
Uses Python stdlib only.
"""

import argparse
import difflib
import json
import os
import re
import sys

ALLOWED_META_KEYS = {
    "schema_version",
    "exam",
    "outline_version",
    "set_id",
    "title",
    "created_at",
    "question_count",
    "domain_distribution",
    "focus_domains",
    "disclaimer",
}

ALLOWED_QUESTION_KEYS = {
    "id",
    "domain_id",
    "domain_name",
    "subtopic",
    "concept_key",
    "difficulty",
    "question_type",
    "is_scenario",
    "question",
    "options",
    "correct_answers",
    "lock_option_order",
    "explanation_th",
    "tags",
}

ALLOWED_EXPLANATION_KEYS = {
    "correct_reason",
    "option_explanations",
    "key_takeaway",
    "exam_tip",
}

DOMAIN_NAMES = {
    1: "Security Principles",
    2: "Security Governance",
    3: "Identity and Access Management (IAM) Concepts",
    4: "Networking and Cloud Security Concepts",
    5: "Security Operations and Incident Response",
}

THAI_CHAR_REGEX = re.compile(r"[\u0E00-\u0E7F]")

FORBIDDEN_PHRASES = [
    re.compile(r"\ball\s+of\s+the\s+above\b", re.IGNORECASE),
    re.compile(r"\bnone\s+of\s+the\s+above\b", re.IGNORECASE),
    re.compile(r"\bboth\s+[a-e]\s+and\s+[a-e]\b", re.IGNORECASE),
    re.compile(r"\b(option|choice|ตัวเลือก|ข้อ)\s+[a-eA-E]\b"),
    re.compile(r"\b[A-E]\s+(is\s+correct|is\s+incorrect|is\s+the\s+best|ถูก|ผิด)\b", re.IGNORECASE),
]

def normalize_text(text: str) -> str:
    cleaned = re.sub(r"[^\w\s]", " ", text.lower())
    return " ".join(cleaned.split())

def validate_json_structure(data, filepath):
    errors = []
    warnings = []

    if not isinstance(data, dict):
        return ["Root must be a JSON object"], []

    if "meta" not in data or "questions" not in data:
        return ["Missing 'meta' or 'questions' at root"], []

    meta = data["meta"]
    questions = data["questions"]

    # Check meta keys
    extra_meta = set(meta.keys()) - ALLOWED_META_KEYS
    if extra_meta:
        errors.append(f"Meta contains unexpected keys: {extra_meta}")

    required_meta = ["schema_version", "exam", "outline_version", "set_id", "title",
                     "created_at", "question_count", "domain_distribution", "focus_domains", "disclaimer"]
    for k in required_meta:
        if k not in meta:
            errors.append(f"Meta missing required key: {k}")

    if not re.match(r"^set-\d{3}$", meta.get("set_id", "")):
        errors.append(f"meta.set_id '{meta.get('set_id')}' must match pattern 'set-001'")

    if not re.match(r"^\d{4}-\d{2}-\d{2}$", meta.get("created_at", "")):
        errors.append(f"meta.created_at '{meta.get('created_at')}' must be YYYY-MM-DD")

    total_q = meta.get("question_count", 0)
    if not isinstance(questions, list):
        errors.append("'questions' must be an array")
        return errors, warnings

    if len(questions) != total_q:
        errors.append(f"Question count mismatch: meta says {total_q}, array has {len(questions)}")

    domain_dist = meta.get("domain_distribution", {})
    expected_dist_sum = sum(domain_dist.values()) if isinstance(domain_dist, dict) else 0
    if expected_dist_sum != total_q:
        errors.append(f"Domain distribution sum ({expected_dist_sum}) != question_count ({total_q})")

    # Tracking metrics
    domain_counts = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    difficulty_counts = {"easy": 0, "medium": 0, "hard": 0}
    scenario_count = 0
    multiple_count = 0
    single_choice_positions = {"o1": 0, "o2": 0, "o3": 0, "o4": 0}
    seen_ids = set()
    seen_concept_keys = set()
    normalized_stems = []

    set_num = meta.get("set_id", "set-001").replace("set-", "S")

    for idx, q in enumerate(questions):
        q_label = q.get("id", f"Index {idx}")

        # Check keys
        extra_q = set(q.keys()) - ALLOWED_QUESTION_KEYS
        if extra_q:
            errors.append(f"[{q_label}] Contains unexpected keys: {extra_q}")

        missing_q = (ALLOWED_QUESTION_KEYS - {"lock_option_order"}) - set(q.keys())
        if missing_q:
            errors.append(f"[{q_label}] Missing required keys: {missing_q}")

        qid = q.get("id", "")
        expected_id_pattern = rf"^CC-{set_num}-D[1-5]-\d{{3}}$"
        if not re.match(expected_id_pattern, qid):
            errors.append(f"[{q_label}] ID '{qid}' does not match pattern 'CC-{set_num}-D<1-5>-<001>'")

        if qid in seen_ids:
            errors.append(f"[{q_label}] Duplicate ID '{qid}'")
        seen_ids.add(qid)

        d_id = q.get("domain_id")
        if d_id not in DOMAIN_NAMES:
            errors.append(f"[{q_label}] Invalid domain_id {d_id}")
        else:
            domain_counts[d_id] += 1
            if q.get("domain_name") != DOMAIN_NAMES[d_id]:
                errors.append(f"[{q_label}] domain_name '{q.get('domain_name')}' does not match domain_id {d_id}")

        ckey = q.get("concept_key", "")
        if not re.match(r"^[a-z0-9]+(-[a-z0-9]+)+$", ckey):
            errors.append(f"[{q_label}] Invalid concept_key format '{ckey}', expected kebab-case")
        if ckey in seen_concept_keys:
            errors.append(f"[{q_label}] Duplicate concept_key '{ckey}' within set")
        seen_concept_keys.add(ckey)

        diff = q.get("difficulty")
        if diff in difficulty_counts:
            difficulty_counts[diff] += 1
        else:
            errors.append(f"[{q_label}] Invalid difficulty '{diff}'")

        if q.get("is_scenario") is True:
            scenario_count += 1

        qtype = q.get("question_type")
        options = q.get("options", [])
        correct = q.get("correct_answers", [])

        if not isinstance(options, list):
            errors.append(f"[{q_label}] 'options' must be a list")
            options = []

        if not isinstance(correct, list):
            errors.append(f"[{q_label}] 'correct_answers' must be a list")
            correct = []

        q_stem = q.get("question", "")
        if not q_stem:
            errors.append(f"[{q_label}] Empty question text")

        if qtype == "single":
            if len(options) != 4:
                errors.append(f"[{q_label}] Single choice question must have exactly 4 options, found {len(options)}")
            opt_ids = [opt.get("id") for opt in options if isinstance(opt, dict)]
            if opt_ids != ["o1", "o2", "o3", "o4"]:
                errors.append(f"[{q_label}] Single choice options ids must be ['o1', 'o2', 'o3', 'o4'], found {opt_ids}")
            if len(correct) != 1:
                errors.append(f"[{q_label}] Single choice must have exactly 1 correct answer, found {len(correct)}")
            elif correct[0] in single_choice_positions:
                single_choice_positions[correct[0]] += 1
            else:
                errors.append(f"[{q_label}] Correct answer '{correct[0]}' not in option ids")
        elif qtype == "multiple":
            multiple_count += 1
            if len(options) != 5:
                errors.append(f"[{q_label}] Multiple choice question must have exactly 5 options, found {len(options)}")
            opt_ids = [opt.get("id") for opt in options if isinstance(opt, dict)]
            if opt_ids != ["o1", "o2", "o3", "o4", "o5"]:
                errors.append(f"[{q_label}] Multiple choice option ids must be ['o1', 'o2', 'o3', 'o4', 'o5'], found {opt_ids}")
            if len(correct) != 2:
                errors.append(f"[{q_label}] Multiple choice must have exactly 2 correct answers, found {len(correct)}")
            for c in correct:
                if c not in opt_ids:
                    errors.append(f"[{q_label}] Correct answer '{c}' not in option ids")
            if not q_stem.strip().endswith("(Select TWO.)"):
                errors.append(f"[{q_label}] Multiple choice stem must end with '(Select TWO.)'")
        else:
            errors.append(f"[{q_label}] Invalid question_type '{qtype}'")

        # Check options structure
        for opt in options:
            if not isinstance(opt, dict):
                errors.append(f"[{q_label}] Option must be an object")
                continue
            if set(opt.keys()) != {"id", "text"}:
                errors.append(f"[{q_label}] Option keys must be exactly {{'id', 'text'}}, found {opt.keys()}")
            if not opt.get("text", "").strip():
                errors.append(f"[{q_label}] Empty text for option {opt.get('id')}")

        # Check explanation_th
        exp = q.get("explanation_th")
        if not isinstance(exp, dict):
            errors.append(f"[{q_label}] 'explanation_th' must be an object")
        else:
            extra_exp = set(exp.keys()) - ALLOWED_EXPLANATION_KEYS
            if extra_exp:
                errors.append(f"[{q_label}] explanation_th has unexpected keys: {extra_exp}")
            for req_e in ["correct_reason", "option_explanations", "key_takeaway"]:
                if req_e not in exp:
                    errors.append(f"[{q_label}] explanation_th missing '{req_e}'")
            
            # Thai character check
            c_reason = exp.get("correct_reason", "")
            if not THAI_CHAR_REGEX.search(c_reason):
                errors.append(f"[{q_label}] correct_reason must contain Thai text")
            k_takeaway = exp.get("key_takeaway", "")
            if not THAI_CHAR_REGEX.search(k_takeaway):
                errors.append(f"[{q_label}] key_takeaway must contain Thai text")
            if "exam_tip" in exp and exp["exam_tip"]:
                if not THAI_CHAR_REGEX.search(exp["exam_tip"]):
                    errors.append(f"[{q_label}] exam_tip must contain Thai text")

            opt_exp = exp.get("option_explanations", {})
            if not isinstance(opt_exp, dict):
                errors.append(f"[{q_label}] option_explanations must be a dict")
            else:
                expected_opt_ids = [opt.get("id") for opt in options if isinstance(opt, dict)]
                if set(opt_exp.keys()) != set(expected_opt_ids):
                    errors.append(f"[{q_label}] option_explanations keys {set(opt_exp.keys())} do not match options {set(expected_opt_ids)}")
                for o_id, o_text in opt_exp.items():
                    if not THAI_CHAR_REGEX.search(str(o_text)):
                        errors.append(f"[{q_label}] option_explanations for '{o_id}' must contain Thai text")

        # Check forbidden phrases
        all_texts_to_check = [q_stem]
        for opt in options:
            if isinstance(opt, dict):
                all_texts_to_check.append(opt.get("text", ""))
        if isinstance(exp, dict):
            all_texts_to_check.append(exp.get("correct_reason", ""))
            all_texts_to_check.append(exp.get("key_takeaway", ""))
            if exp.get("exam_tip"):
                all_texts_to_check.append(exp.get("exam_tip", ""))
            if isinstance(exp.get("option_explanations"), dict):
                all_texts_to_check.extend(exp["option_explanations"].values())

        for text in all_texts_to_check:
            for pattern in FORBIDDEN_PHRASES:
                match = pattern.search(text)
                if match:
                    errors.append(f"[{q_label}] Forbidden phrase or letter reference detected: '{match.group(0)}' in text snippet '{text[:60]}...'")

        # Stem normalization for duplication check
        normalized_stems.append((qid, normalize_text(q_stem)))

    # Cross-question similarity check within set
    for i in range(len(normalized_stems)):
        id_i, stem_i = normalized_stems[i]
        for j in range(i + 1, len(normalized_stems)):
            id_j, stem_j = normalized_stems[j]
            ratio = difflib.SequenceMatcher(None, stem_i, stem_j).ratio()
            if ratio >= 0.70:
                errors.append(f"Stem similarity between [{id_i}] and [{id_j}] is {ratio:.2f} (>= 0.70 threshold)")

    # Distribution checks
    for d_id, expected_cnt in domain_dist.items():
        actual_cnt = domain_counts.get(int(d_id), 0)
        if actual_cnt != expected_cnt:
            errors.append(f"Domain {d_id} expected {expected_cnt} questions, got {actual_cnt}")

    if total_q > 0:
        # Difficulty check: easy 20-30%, medium 45-55%, hard 20-30%
        easy_pct = (difficulty_counts["easy"] / total_q) * 100
        med_pct = (difficulty_counts["medium"] / total_q) * 100
        hard_pct = (difficulty_counts["hard"] / total_q) * 100
        if not (20 <= easy_pct <= 30):
            errors.append(f"Difficulty 'easy' ratio {easy_pct:.1f}% out of target range [20%, 30%]")
        if not (45 <= med_pct <= 55):
            errors.append(f"Difficulty 'medium' ratio {med_pct:.1f}% out of target range [45%, 55%]")
        if not (20 <= hard_pct <= 30):
            errors.append(f"Difficulty 'hard' ratio {hard_pct:.1f}% out of target range [20%, 30%]")

        # Scenario check: >= 40%
        scenario_pct = (scenario_count / total_q) * 100
        if scenario_pct < 40.0:
            errors.append(f"Scenario ratio {scenario_pct:.1f}% below minimum 40.0%")

        # Multiple select check: <= 8%
        multi_pct = (multiple_count / total_q) * 100
        if multi_pct > 8.0:
            errors.append(f"Multiple select ratio {multi_pct:.1f}% exceeds maximum 8.0%")

        # Answer position distribution for single-choice questions: 20-30%
        single_total = total_q - multiple_count
        if single_total > 0:
            for opt_id, cnt in single_choice_positions.items():
                opt_pct = (cnt / single_total) * 100
                if not (20.0 <= opt_pct <= 30.0):
                    errors.append(f"Single-choice answer position '{opt_id}' ratio {opt_pct:.1f}% ({cnt}/{single_total}) out of range [20%, 30%]")

    return errors, warnings

def check_registry_duplicates(data, registry_path):
    if not os.path.exists(registry_path):
        return []

    try:
        with open(registry_path, "r", encoding="utf-8") as f:
            registry = json.load(f)
    except Exception as e:
        return [f"Failed to read registry: {e}"]

    if not isinstance(registry, list):
        return ["Registry is not a list"]

    errors = []
    current_set_id = data.get("meta", {}).get("set_id")

    # Filter out entries from the same set_id to avoid self-collision when re-validating a committed set
    reg_concept_keys = {
        item.get("concept_key"): item.get("id")
        for item in registry
        if "concept_key" in item and item.get("set_id") != current_set_id
    }
    reg_stems = [
        (item.get("id"), item.get("normalized_stem", ""))
        for item in registry
        if "normalized_stem" in item and item.get("set_id") != current_set_id
    ]

    for q in data.get("questions", []):
        qid = q.get("id")
        ckey = q.get("concept_key")
        if ckey in reg_concept_keys:
            errors.append(f"[{qid}] Concept key '{ckey}' already exists in registry (from question {reg_concept_keys[ckey]})")

        norm_stem = normalize_text(q.get("question", ""))
        for reg_id, reg_stem in reg_stems:
            if not reg_stem:
                continue
            ratio = difflib.SequenceMatcher(None, norm_stem, reg_stem).ratio()
            if ratio >= 0.70:
                errors.append(f"[{qid}] Question stem too similar to registry question [{reg_id}] (similarity: {ratio:.2f})")

    return errors

def commit_to_registry_and_catalog(data, registry_path, catalog_path):
    # Read registry
    if os.path.exists(registry_path):
        with open(registry_path, "r", encoding="utf-8") as f:
            registry = json.load(f)
    else:
        registry = []

    set_id = data["meta"]["set_id"]
    existing_set_ids = {item.get("set_id") for item in registry}
    if set_id in existing_set_ids:
        print(f"Notice: Set '{set_id}' is already committed in registry. Skipping duplicate commit.")
        return
    new_entries = []
    subtopic_counts = {}

    for q in data["questions"]:
        entry = {
            "id": q["id"],
            "set_id": set_id,
            "domain_id": q["domain_id"],
            "subtopic": q["subtopic"],
            "concept_key": q["concept_key"],
            "normalized_stem": normalize_text(q["question"]),
        }
        new_entries.append(entry)
        subtopic_counts[q["subtopic"]] = subtopic_counts.get(q["subtopic"], 0) + 1

    registry.extend(new_entries)
    with open(registry_path, "w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)
    print(f"Committed {len(new_entries)} questions to registry: {registry_path}")

    # Update topic_catalog
    if os.path.exists(catalog_path):
        with open(catalog_path, "r", encoding="utf-8") as f:
            catalog = json.load(f)

        for domain in catalog.get("domains", []):
            for sub in domain.get("subtopics", []):
                s_name = sub.get("name")
                if s_name in subtopic_counts:
                    sub["used_count"] = sub.get("used_count", 0) + subtopic_counts[s_name]

        with open(catalog_path, "w", encoding="utf-8") as f:
            json.dump(catalog, f, ensure_ascii=False, indent=2)
        print(f"Updated used_count in topic catalog: {catalog_path}")

def main():
    parser = argparse.ArgumentParser(description="Validate ISC2 CC Mock Exam set")
    parser.add_argument("file", help="Path to set JSON file")
    parser.add_argument("--registry", default="question_bank/registry.json", help="Path to registry.json")
    parser.add_argument("--catalog", default="question_bank/topic_catalog.json", help="Path to topic_catalog.json")
    parser.add_argument("--commit", action="store_true", help="Commit valid set to registry and topic catalog")
    args = parser.parse_args()

    if not os.path.exists(args.file):
        print(f"Error: File '{args.file}' not found", file=sys.stderr)
        sys.exit(1)

    try:
        with open(args.file, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"Error: Invalid JSON in '{args.file}': {e}", file=sys.stderr)
        sys.exit(1)

    errors, warnings = validate_json_structure(data, args.file)

    reg_errors = check_registry_duplicates(data, args.registry)
    errors.extend(reg_errors)

    if errors:
        print(f"VALIDATION FAILED with {len(errors)} error(s):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    print("VALIDATION PASSED!")
    meta = data.get("meta", {})
    qs = data.get("questions", [])
    print(f"Set ID: {meta.get('set_id')} ({len(qs)} questions)")
    
    # Subtopic coverage report
    subtopics_in_set = set(q.get("subtopic") for q in qs)
    if os.path.exists(args.catalog):
        with open(args.catalog, "r", encoding="utf-8") as f:
            catalog = json.load(f)
        print("\nDomain Subtopic Coverage:")
        for dom in catalog.get("domains", []):
            d_id = dom.get("domain_id")
            total_subs = dom.get("subtopics", [])
            covered_subs = [s["name"] for s in total_subs if s["name"] in subtopics_in_set]
            pct = (len(covered_subs) / len(total_subs)) * 100 if total_subs else 0
            print(f"  Domain {d_id} ({dom.get('domain_name')}): {len(covered_subs)}/{len(total_subs)} ({pct:.1f}%)")

    if args.commit:
        commit_to_registry_and_catalog(data, args.registry, args.catalog)

    sys.exit(0)

if __name__ == "__main__":
    main()
