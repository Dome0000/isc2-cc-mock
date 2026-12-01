#!/usr/bin/env python3
"""sync_content.py - Extract and normalize ISC2 CC study and exam content into web/src/generated/.

Uses Python stdlib only. Safe to re-run at any time.
"""

from __future__ import annotations

import glob
import html
import json
import os
import re
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus

ROOT = Path(__file__).resolve().parent.parent
STUDY_DIR = ROOT / "isc2-cc-study"
BANK_DIR = ROOT / "question_bank"
OUT_DIR = ROOT / "web" / "src" / "generated"

DOMAIN_NAMES: dict[int, str] = {
    1: "Security Principles",
    2: "Security Governance",
    3: "Identity and Access Management (IAM) Concepts",
    4: "Networking and Cloud Security Concepts",
    5: "Security Operations and Incident Response",
}

TAG_RE = re.compile(r"<[^>]+>")
SCRIPT_STYLE_RE = re.compile(r"<(script|style)[^>]*>.*?</\1>", re.S | re.I)
SECTION_RE = re.compile(
    r'<section\b([^>]*)>(.*?)</section>',
    re.S | re.I,
)
DONE_ROW_RE = re.compile(
    r'<div\s+class="done-row"[^>]*>.*?</div>\s*',
    re.S | re.I,
)
H1_RE = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S | re.I)
H2_RE = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
LEAD_RE = re.compile(r'<p\s+class="lead"[^>]*>(.*?)</p>', re.S | re.I)
MAIN_RE = re.compile(r"<main\b[^>]*>(.*?)</main>", re.S | re.I)


def strip_tags(fragment: str) -> str:
    """Return plain normalized text from an HTML fragment."""
    cleaned = SCRIPT_STYLE_RE.sub(" ", fragment)
    cleaned = TAG_RE.sub(" ", cleaned)
    cleaned = html.unescape(cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def load_js_array(path: Path, var_name: str) -> list[dict[str, Any]]:
    """Parse a top-level JS array assignment (`var/const/let NAME = [...]`)."""
    raw = path.read_text(encoding="utf-8")
    match = re.search(rf"(?:var|const|let)\s+{re.escape(var_name)}\s*=\s*", raw)
    if not match:
        raise ValueError(f"Could not find JS variable {var_name} in {path}")
    payload = raw[match.end() :].strip()
    if payload.endswith(";"):
        payload = payload[:-1].strip()
    data = json.loads(payload)
    if not isinstance(data, list):
        raise ValueError(f"Expected JSON array in {path}")
    return data


def write_json(filename: str, data: Any) -> Path:
    """Write deterministic formatted UTF-8 JSON into web/src/generated/."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUT_DIR / filename
    target.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return target


def extract_domains() -> list[dict[str, Any]]:
    """Extract all 5 domains and their sections from isc2-cc-study/domains/domain1..5.html."""
    domains: list[dict[str, Any]] = []
    for domain_id in range(1, 6):
        html_path = STUDY_DIR / "domains" / f"domain{domain_id}.html"
        raw = html_path.read_text(encoding="utf-8")

        h1_match = H1_RE.search(raw)
        if not h1_match:
            raise ValueError(f"Missing <h1> in {html_path}")
        h1_inner = h1_match.group(1)

        weight_match = re.search(r"(\d+(?:\.\d+)?)\s*%", h1_inner)
        weight = float(weight_match.group(1)) if weight_match else 0.0
        if weight.is_integer():
            weight = int(weight)

        title_raw = re.sub(r"<span\b[^>]*>.*?</span>", "", h1_inner, flags=re.S | re.I)
        title_clean = strip_tags(title_raw)
        title_clean = re.sub(r"^Domain\s+\d+\s*:\s*", "", title_clean, flags=re.I).strip()

        sections: list[dict[str, str]] = []
        for attrs, body in SECTION_RE.findall(raw):
            if "content-block" not in attrs:
                continue
            id_match = re.search(r'id="([^"]+)"', attrs)
            if not id_match:
                continue
            sec_id = id_match.group(1).strip()

            h2_match = H2_RE.search(body)
            sec_title = strip_tags(h2_match.group(1)) if h2_match else sec_id

            cleaned_html = DONE_ROW_RE.sub("", body).strip()
            sections.append(
                {
                    "id": sec_id,
                    "title": sec_title,
                    "html": cleaned_html,
                }
            )

        domains.append(
            {
                "id": domain_id,
                "title": title_clean or DOMAIN_NAMES[domain_id],
                "weight": weight,
                "sections": sections,
            }
        )
    return domains


def extract_flashcards() -> list[dict[str, Any]]:
    """Extract all flashcards from isc2-cc-study/data/flashcards.js."""
    return load_js_array(STUDY_DIR / "data" / "flashcards.js", "CC_FLASHCARDS")


def extract_glossary() -> list[dict[str, Any]]:
    """Extract all glossary terms from isc2-cc-study/data/glossary.js."""
    return load_js_array(STUDY_DIR / "data" / "glossary.js", "CC_GLOSSARY")


def normalize_question_from_bank(q: dict[str, Any]) -> dict[str, Any]:
    """Normalize a question entry from question_bank/sets/set-*.json."""
    domain_id = int(q["domain_id"])
    return {
        "id": q["id"],
        "domain_id": domain_id,
        "domain_name": q.get("domain_name") or DOMAIN_NAMES[domain_id],
        "subtopic": q.get("subtopic", ""),
        "concept_key": q.get("concept_key", ""),
        "difficulty": q.get("difficulty", "medium"),
        "question_type": q.get("question_type", "multiple" if len(q.get("correct_answers", [])) > 1 else "single"),
        "is_scenario": bool(q.get("is_scenario", False)),
        "question": q["question"],
        "options": q["options"],
        "correct_answers": q["correct_answers"],
        "lock_option_order": bool(q.get("lock_option_order", False)),
        "explanation_th": q.get("explanation_th", {}),
        "tags": q.get("tags", []),
    }


def normalize_bonus_question(q: dict[str, Any]) -> dict[str, Any]:
    """Normalize a CC-NEW-* question from isc2-cc-study/data/questions.js."""
    domain_id = int(q["domain"])
    answers = q.get("answer", [])
    return {
        "id": q["id"],
        "domain_id": domain_id,
        "domain_name": DOMAIN_NAMES[domain_id],
        "subtopic": q.get("subtopic", ""),
        "concept_key": f"bonus-{q['id'].lower()}",
        "difficulty": q.get("difficulty", "medium"),
        "question_type": "multiple" if len(answers) > 1 else "single",
        "is_scenario": bool(q.get("scenario", False)),
        "question": q["stem"],
        "options": q["options"],
        "correct_answers": answers,
        "lock_option_order": False,
        "explanation_th": q.get("explain_th", {}),
        "tags": q.get("tags", []),
    }


def extract_question_sets() -> list[dict[str, Any]]:
    """Combine all question_bank/sets/set-*.json (sorted by set_id) plus bonus-new."""
    bank_sets: list[dict[str, Any]] = []
    set_paths = sorted(glob.glob(str(BANK_DIR / "sets" / "set-*.json")))
    for path_str in set_paths:
        raw = json.loads(Path(path_str).read_text(encoding="utf-8"))
        meta = raw["meta"]
        set_id = meta["set_id"]
        questions = [normalize_question_from_bank(q) for q in raw["questions"]]
        dist = meta.get("domain_distribution", {})
        dist_str = ", ".join(f"D{k}: {dist[k]}" for k in sorted(dist.keys()))
        description = (
            f"{meta['question_count']} questions · Outline {meta['outline_version']}"
            + (f" ({dist_str})" if dist_str else "")
        )
        bank_sets.append(
            {
                "id": set_id,
                "title": meta["title"],
                "description": description,
                "meta": meta,
                "questions": questions,
            }
        )

    bank_sets.sort(key=lambda s: s["id"])

    # Bonus-new from CC-NEW-* in isc2-cc-study/data/questions.js
    js_questions = load_js_array(STUDY_DIR / "data" / "questions.js", "CC_QUESTIONS")
    bonus_raw = [q for q in js_questions if str(q.get("id", "")).startswith("CC-NEW-")]
    bonus_raw.sort(key=lambda q: q["id"])
    bonus_questions = [normalize_bonus_question(q) for q in bonus_raw]

    bonus_dist: dict[str, int] = {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
    for q in bonus_questions:
        key = str(q["domain_id"])
        bonus_dist[key] = bonus_dist.get(key, 0) + 1

    bonus_meta = {
        "schema_version": "1.0",
        "exam": "ISC2 Certified in Cybersecurity (CC)",
        "outline_version": "2026-09-01",
        "set_id": "bonus-new",
        "title": "ISC2 CC Bonus Practice — New Questions (100 Qs)",
        "created_at": "2026-11-20",
        "question_count": len(bonus_questions),
        "domain_distribution": bonus_dist,
        "focus_domains": [],
        "disclaimer": "Unofficial practice questions. Not affiliated with or endorsed by ISC2.",
    }
    bonus_set = {
        "id": "bonus-new",
        "title": bonus_meta["title"],
        "description": f"{len(bonus_questions)} bonus practice questions (CC-NEW) · Outline 2026-09-01",
        "meta": bonus_meta,
        "questions": bonus_questions,
    }

    return [*bank_sets, bonus_set]


def extract_cheatsheet() -> dict[str, Any]:
    """Extract clean main HTML content and sections from tools/cheatsheet.html."""
    raw = (STUDY_DIR / "tools" / "cheatsheet.html").read_text(encoding="utf-8")
    main_match = MAIN_RE.search(raw)
    if not main_match:
        raise ValueError("Missing <main> in cheatsheet.html")
    main_html = main_match.group(1)

    h1_match = H1_RE.search(main_html)
    title = strip_tags(re.sub(r"<span\b[^>]*>.*?</span>", "", h1_match.group(1), flags=re.S | re.I)) if h1_match else "CC Cheat Sheet"
    lead_match = LEAD_RE.search(main_html)
    lead = strip_tags(lead_match.group(1)) if lead_match else ""

    cols_match = re.search(r'<div\s+class="cheatsheet-cols"[^>]*>(.*)</div>\s*$', main_html, re.S | re.I)
    cols_html = cols_match.group(0).strip() if cols_match else main_html.strip()

    sections: list[dict[str, str]] = []
    for attrs, body in SECTION_RE.findall(cols_html):
        id_match = re.search(r'id="([^"]+)"', attrs)
        sec_id = id_match.group(1).strip() if id_match else f"cheatsheet-{len(sections) + 1}"
        h2_match = H2_RE.search(body)
        sec_title = strip_tags(h2_match.group(1)) if h2_match else sec_id
        sections.append({"id": sec_id, "title": sec_title, "html": body.strip()})

    return {
        "title": title,
        "lead": lead,
        "html": cols_html,
        "sections": sections,
    }


def extract_references() -> dict[str, Any]:
    """Extract clean main HTML content from reference/references.html."""
    raw = (STUDY_DIR / "reference" / "references.html").read_text(encoding="utf-8")
    main_match = MAIN_RE.search(raw)
    if not main_match:
        raise ValueError("Missing <main> in references.html")
    main_html = main_match.group(1)

    h1_match = H1_RE.search(main_html)
    title = strip_tags(h1_match.group(1)) if h1_match else "References"
    lead_match = LEAD_RE.search(main_html)
    lead = strip_tags(lead_match.group(1)) if lead_match else ""

    sec_match = SECTION_RE.search(main_html)
    body_html = sec_match.group(2).strip() if sec_match else main_html.strip()

    # Replace relative PDF link with the official ISC2 outline page to avoid broken SPA asset links
    body_html = body_html.replace(
        'href="CC_Exam_Outline_2026-09-01.pdf"',
        'href="https://www.isc2.org/certifications/cc/cc-certification-exam-outline" rel="noopener noreferrer" target="_blank"',
    )
    # Ensure external links open safely in a new tab
    body_html = re.sub(
        r'<a\s+href="(https://[^"]+)"(?:\s+rel="noopener")?>',
        r'<a href="\1" target="_blank" rel="noopener noreferrer">',
        body_html,
    )

    return {
        "title": title,
        "lead": lead,
        "html": body_html,
    }


def build_search_index(
    domains: list[dict[str, Any]],
    glossary: list[dict[str, Any]],
    flashcards: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Build unified search index covering domain sections, glossary terms, and flashcards."""
    items: list[dict[str, Any]] = []

    for dom in domains:
        dom_id = dom["id"]
        dom_title = dom["title"]
        for sec in dom["sections"]:
            items.append(
                {
                    "id": f"domain-{dom_id}-{sec['id']}",
                    "kind": "domain",
                    "domain_id": dom_id,
                    "title": sec["title"],
                    "subtitle": f"Domain {dom_id}: {dom_title}",
                    "text": strip_tags(sec["html"]),
                    "route": f"/domain/{dom_id}#{sec['id']}",
                }
            )

    for idx, entry in enumerate(glossary, start=1):
        items.append(
            {
                "id": f"glossary-{idx:03d}",
                "kind": "glossary",
                "domain_id": int(entry["domain"]),
                "title": entry["term"],
                "subtitle": entry["th"],
                "text": f"{entry['term']} {entry['th']} {entry['def']}",
                "route": f"/glossary?q={quote_plus(entry['term'])}",
            }
        )

    for card in flashcards:
        items.append(
            {
                "id": card["id"],
                "kind": "flashcard",
                "domain_id": int(card["domain"]),
                "title": card["front"],
                "subtitle": f"Domain {card['domain']} · {card['subtopic']}",
                "text": f"{card['subtopic']} {card['front']} {card['back']}",
                "route": f"/flashcards?domain={card['domain']}&id={card['id']}",
            }
        )

    return items


def main() -> None:
    domains = extract_domains()
    flashcards = extract_flashcards()
    glossary = extract_glossary()
    question_sets = extract_question_sets()
    cheatsheet = extract_cheatsheet()
    references = extract_references()
    search_index = build_search_index(domains, glossary, flashcards)

    write_json("domains.json", domains)
    write_json("flashcards.json", flashcards)
    write_json("glossary.json", glossary)
    write_json("questionSets.json", question_sets)
    write_json("cheatsheet.json", cheatsheet)
    write_json("references.json", references)
    write_json("searchIndex.json", search_index)

    total_sections = sum(len(d["sections"]) for d in domains)
    total_questions = sum(len(s["questions"]) for s in question_sets)
    print(f"Synced content to {os.path.relpath(OUT_DIR, ROOT)}:")
    print(f"  domains.json      : {len(domains)} domains, {total_sections} sections")
    print(f"  flashcards.json   : {len(flashcards)} flashcards")
    print(f"  glossary.json     : {len(glossary)} terms")
    print(
        f"  questionSets.json : {len(question_sets)} sets ({total_questions} questions: "
        + ", ".join(f"{s['id']}={len(s['questions'])}" for s in question_sets)
        + ")"
    )
    print(f"  cheatsheet.json   : {len(cheatsheet['sections'])} sections")
    print(f"  references.json   : ok")
    print(f"  searchIndex.json  : {len(search_index)} entries")


if __name__ == "__main__":
    main()
