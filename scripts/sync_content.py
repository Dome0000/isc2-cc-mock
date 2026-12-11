#!/usr/bin/env python3
"""sync_content.py - Extract and normalize ISC2 CC study and exam content into web/src/generated/.

Upgraded Phase 1-3 pipeline:
- Uses Python stdlib html.parser (no fragile regex for nested <section>/<div>).
- Inlines standalone theme-aware SVGs for <figure data-diagram="<slug>">.
- Copies assets/images/* -> web/public/images/ and rewrites relative image srcs to ./images/*.
- Splits sections into structured `blocks` (html + interactive widget slots with print fallback).
- Emits lightweight domainsMeta.json + per-domain domains/domain-{1..5}.json for >85% bundle savings.
- Writes .sync-manifest.json fingerprint for QA freshness verification.

Uses Python stdlib only. Safe to re-run at any time.
"""

from __future__ import annotations

import glob
import hashlib
import html
import json
import os
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus

ROOT = Path(__file__).resolve().parent.parent
STUDY_DIR = ROOT / "isc2-cc-study"
DIAGRAMS_DIR = STUDY_DIR / "assets" / "diagrams"
IMAGES_SRC_DIR = STUDY_DIR / "assets" / "images"
IMAGES_OUT_DIR = ROOT / "web" / "public" / "images"
BANK_DIR = ROOT / "question_bank"
OUT_DIR = ROOT / "web" / "src" / "generated"
DOMAINS_OUT_DIR = OUT_DIR / "domains"
MANIFEST_PATH = OUT_DIR / ".sync-manifest.json"

DOMAIN_NAMES: dict[int, str] = {
    1: "Security Principles",
    2: "Security Governance",
    3: "Identity and Access Management (IAM) Concepts",
    4: "Networking and Cloud Security Concepts",
    5: "Security Operations and Incident Response",
}

VOID_ELEMENTS = frozenset(
    {
        "area",
        "base",
        "br",
        "col",
        "embed",
        "hr",
        "img",
        "input",
        "link",
        "meta",
        "param",
        "source",
        "track",
        "wbr",
    }
)

IMAGE_EXTS = frozenset({".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg"})

TAG_RE = re.compile(r"<[^>]+>")
SCRIPT_STYLE_RE = re.compile(r"<(script|style)[^>]*>.*?</\1>", re.S | re.I)
SECTION_RE = re.compile(r"<section\b([^>]*)>(.*?)</section>", re.S | re.I)
H1_RE = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S | re.I)
H2_RE = re.compile(r"<h2[^>]*>(.*?)</h2>", re.S | re.I)
LEAD_RE = re.compile(r'<p\s+class="lead"[^>]*>(.*?)</p>', re.S | re.I)
MAIN_RE = re.compile(r"<main\b[^>]*>(.*?)</main>", re.S | re.I)
XML_PROLOG_RE = re.compile(r"^\s*<\?xml[^>]*\?>\s*", re.S | re.I)
IMG_SRC_RE = re.compile(r'src=(["\'])(?:\.\./)?assets/images/([^"\']+)\1', re.I)


def strip_tags(fragment: str) -> str:
    """Return plain normalized text from an HTML fragment."""
    cleaned = SCRIPT_STYLE_RE.sub(" ", fragment)
    cleaned = TAG_RE.sub(" ", cleaned)
    cleaned = html.unescape(cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def estimate_reading_minutes(html_fragment: str) -> int:
    """Estimate Thai/English study reading minutes (~800 non-space chars/min)."""
    plain = strip_tags(html_fragment)
    non_space_chars = len(re.sub(r"\s+", "", plain))
    return max(1, round(non_space_chars / 800))


def load_svg_diagram(slug: str) -> str | None:
    """Load standalone theme-aware SVG from isc2-cc-study/assets/diagrams/<slug>.svg."""
    svg_path = DIAGRAMS_DIR / f"{slug}.svg"
    if not svg_path.is_file():
        return None
    raw = svg_path.read_text(encoding="utf-8")
    return XML_PROLOG_RE.sub("", raw).strip()


def rewrite_image_srcs(tag_text: str) -> str:
    """Rewrite relative ../assets/images/X -> ./images/X for Vite base './' + HashRouter."""
    return IMG_SRC_RE.sub(r'src="./images/\2"', tag_text)


def inject_attr(start_tag_text: str, attr_name: str, attr_val: str) -> str:
    """Add an HTML attribute to a start tag if not already present."""
    if re.search(rf"\b{re.escape(attr_name)}\s*=", start_tag_text, re.I):
        return start_tag_text
    if start_tag_text.endswith("/>"):
        return f'{start_tag_text[:-2].rstrip()} {attr_name}="{attr_val}" />'
    if start_tag_text.endswith(">"):
        return f'{start_tag_text[:-1]} {attr_name}="{attr_val}">'
    return start_tag_text


class DomainSectionParser(HTMLParser):
    """Lossless HTMLParser extracting content-block sections, inlined SVGs, and widget blocks."""

    def __init__(self, source_name: str) -> None:
        super().__init__(convert_charrefs=False)
        self.source_name = source_name
        self.sections: list[dict[str, Any]] = []
        self.warnings: list[str] = []

        # Section state
        self._in_section = False
        self._section_depth = 0
        self._sec_id = ""
        self._sec_data_id = ""
        self._sec_title: str | None = None
        self._in_first_h2 = False
        self._h2_buf: list[str] = []

        # Block & HTML buffers
        self._blocks: list[dict[str, Any]] = []
        self._html_buf: list[str] = []
        self._all_html_buf: list[str] = []

        # Special nested states
        self._skip_done_div_depth = 0
        self._widget_div_depth = 0
        self._widget_id = ""
        self._widget_config: dict[str, Any] = {}
        self._widget_fallback_buf: list[str] = []

        # Diagram figure state
        self._figure_depth = 0
        self._active_diagram_slug: str | None = None
        self._diagram_inlined = False

    def _emit(self, chunk: str, *, include_in_search_html: bool = True) -> None:
        if self._widget_div_depth > 0:
            self._widget_fallback_buf.append(chunk)
        else:
            self._html_buf.append(chunk)
            if include_in_search_html:
                self._all_html_buf.append(chunk)

    def _flush_html_block(self) -> None:
        raw = "".join(self._html_buf).strip()
        self._html_buf = []
        if raw:
            self._blocks.append({"type": "html", "html": raw})

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_low = tag.lower()
        attr_map = {
            k.lower(): html.unescape(v) if v is not None else ""
            for k, v in attrs
        }
        classes = attr_map.get("class", "").split()

        if not self._in_section:
            if tag_low == "section" and "content-block" in classes and attr_map.get("id"):
                self._in_section = True
                self._section_depth = 1
                self._sec_id = attr_map["id"].strip()
                self._sec_data_id = attr_map.get("data-section-id", "").strip() or self._sec_id
                self._sec_title = None
                self._in_first_h2 = False
                self._h2_buf = []
                self._blocks = []
                self._html_buf = []
                self._all_html_buf = []
                self._skip_done_div_depth = 0
                self._widget_div_depth = 0
                self._figure_depth = 0
                self._active_diagram_slug = None
                self._diagram_inlined = False
            return

        # Currently inside a content-block section
        if self._skip_done_div_depth > 0:
            if tag_low == "div":
                self._skip_done_div_depth += 1
            return

        if tag_low == "section":
            self._section_depth += 1

        # Skip legacy static done-row inside React HTML
        if self._widget_div_depth == 0 and tag_low == "div" and "done-row" in classes:
            self._skip_done_div_depth = 1
            return

        # Enter widget-slot
        if self._widget_div_depth == 0 and tag_low == "div" and (
            "widget-slot" in classes or "data-widget" in attr_map
        ):
            self._flush_html_block()
            self._widget_div_depth = 1
            self._widget_id = attr_map.get("data-widget", "").strip()
            raw_cfg = attr_map.get("data-config", "").strip()
            if raw_cfg:
                try:
                    parsed = json.loads(raw_cfg)
                    self._widget_config = parsed if isinstance(parsed, dict) else {}
                except json.JSONDecodeError as exc:
                    self.warnings.append(
                        f"{self.source_name} #{self._sec_id}: invalid data-config JSON for widget '{self._widget_id}': {exc}"
                    )
                    self._widget_config = {}
            else:
                self._widget_config = {}
            self._widget_fallback_buf = []
            return

        if self._widget_div_depth > 0 and tag_low == "div":
            self._widget_div_depth += 1

        # Track first h2 text for section title
        if tag_low == "h2" and self._sec_title is None and self._widget_div_depth == 0:
            self._in_first_h2 = True
            self._h2_buf = []

        start_text = self.get_starttag_text() or f"<{tag}>"

        # Handle <figure> for diagrams and illustrations
        if tag_low == "figure":
            if self._figure_depth == 0:
                diag_slug = attr_map.get("data-diagram", "").strip()
                if diag_slug:
                    self._active_diagram_slug = diag_slug
                    self._diagram_inlined = False
                    start_text = inject_attr(start_text, "data-zoomable", "true")
                    start_text = inject_attr(start_text, "tabindex", "0")
                elif "diagram-figure" in classes or "illustration-figure" in classes:
                    start_text = inject_attr(start_text, "data-zoomable", "true")
                    start_text = inject_attr(start_text, "tabindex", "0")
            self._figure_depth += 1
            self._emit(start_text)
            return

        # Handle <img> (inline SVG if inside data-diagram figure, else rewrite relative image src)
        if tag_low == "img":
            if self._active_diagram_slug and not self._diagram_inlined:
                svg_markup = load_svg_diagram(self._active_diagram_slug)
                if svg_markup:
                    self._diagram_inlined = True
                    self._emit(svg_markup)
                    return
                self.warnings.append(
                    f"{self.source_name} #{self._sec_id}: diagram SVG not found for data-diagram='{self._active_diagram_slug}'"
                )
            start_text = rewrite_image_srcs(start_text)
            self._emit(start_text)
            return

        self._emit(start_text)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_low = tag.lower()
        if not self._in_section or self._skip_done_div_depth > 0:
            return

        start_text = self.get_starttag_text() or f"<{tag} />"
        if tag_low == "img":
            if self._active_diagram_slug and not self._diagram_inlined:
                svg_markup = load_svg_diagram(self._active_diagram_slug)
                if svg_markup:
                    self._diagram_inlined = True
                    self._emit(svg_markup)
                    return
                self.warnings.append(
                    f"{self.source_name} #{self._sec_id}: diagram SVG not found for data-diagram='{self._active_diagram_slug}'"
                )
            start_text = rewrite_image_srcs(start_text)
        self._emit(start_text)

    def handle_endtag(self, tag: str) -> None:
        tag_low = tag.lower()
        if not self._in_section:
            return

        if self._skip_done_div_depth > 0:
            if tag_low == "div":
                self._skip_done_div_depth -= 1
            return

        if self._widget_div_depth > 0:
            if tag_low == "div":
                self._widget_div_depth -= 1
                if self._widget_div_depth == 0:
                    fallback_html = "".join(self._widget_fallback_buf).strip()
                    self._blocks.append(
                        {
                            "type": "widget",
                            "widgetId": self._widget_id,
                            "config": self._widget_config,
                            "fallbackHtml": fallback_html,
                        }
                    )
                    self._widget_id = ""
                    self._widget_config = {}
                    self._widget_fallback_buf = []
                    return
            if tag_low not in VOID_ELEMENTS:
                self._emit(f"</{tag}>")
            return

        if tag_low == "section":
            self._section_depth -= 1
            if self._section_depth == 0:
                self._flush_html_block()
                combined_html = "".join(self._all_html_buf).strip()
                sec_title = self._sec_title if self._sec_title else self._sec_id
                self.sections.append(
                    {
                        "id": self._sec_id,
                        "sectionId": self._sec_data_id,
                        "title": sec_title,
                        "estimatedMinutes": estimate_reading_minutes(combined_html),
                        "html": combined_html,
                        "blocks": self._blocks,
                    }
                )
                self._in_section = False
                return

        if tag_low == "h2" and self._in_first_h2:
            self._in_first_h2 = False
            self._sec_title = strip_tags("".join(self._h2_buf)) or self._sec_id

        if tag_low == "figure" and self._figure_depth > 0:
            self._figure_depth -= 1
            if self._figure_depth == 0:
                self._active_diagram_slug = None
                self._diagram_inlined = False

        if tag_low not in VOID_ELEMENTS:
            self._emit(f"</{tag}>")

    def handle_data(self, data: str) -> None:
        if not self._in_section or self._skip_done_div_depth > 0:
            return
        if self._in_first_h2:
            self._h2_buf.append(data)
        self._emit(data)

    def handle_entityref(self, name: str) -> None:
        if not self._in_section or self._skip_done_div_depth > 0:
            return
        ent = f"&{name};"
        if self._in_first_h2:
            self._h2_buf.append(ent)
        self._emit(ent)

    def handle_charref(self, name: str) -> None:
        if not self._in_section or self._skip_done_div_depth > 0:
            return
        ent = f"&#{name};"
        if self._in_first_h2:
            self._h2_buf.append(ent)
        self._emit(ent)

    def handle_comment(self, data: str) -> None:
        # Strip HTML comments from generated payloads to keep JSON clean
        return


def load_js_array(path: Path, var_name: str, aliases: tuple[str, ...] = ()) -> list[dict[str, Any]]:
    """Parse a top-level JS array assignment (`var/const/let/window.NAME = [...]`)."""
    raw = path.read_text(encoding="utf-8")
    names = "|".join(re.escape(n) for n in (var_name, *aliases))
    match = re.search(rf"(?:(?:var|const|let)\s+|window\.)(?:{names})\s*=\s*", raw)
    if not match:
        raise ValueError(f"Could not find JS variable {var_name} in {path}")
    payload = raw[match.end() :].strip()
    if payload.endswith(";"):
        payload = payload[:-1].strip()
    data = json.loads(payload)
    if not isinstance(data, list):
        raise ValueError(f"Expected JSON array in {path}")
    return data


def write_json(path: Path, data: Any) -> Path:
    """Write deterministic formatted UTF-8 JSON to path."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return path


def sync_images() -> list[str]:
    """Copy raster/vector image assets from isc2-cc-study/assets/images/ -> web/public/images/."""
    copied: list[str] = []
    if not IMAGES_SRC_DIR.is_dir():
        return copied

    IMAGES_OUT_DIR.mkdir(parents=True, exist_ok=True)
    expected_names: set[str] = set()
    for src in sorted(IMAGES_SRC_DIR.iterdir()):
        if src.is_file() and src.suffix.lower() in IMAGE_EXTS:
            expected_names.add(src.name)
            shutil.copy2(src, IMAGES_OUT_DIR / src.name)
            copied.append(src.name)

    # Remove stale image files no longer present in source
    for existing in list(IMAGES_OUT_DIR.iterdir()):
        if existing.is_file() and existing.name not in expected_names:
            existing.unlink()

    return copied


def extract_domains() -> tuple[list[dict[str, Any]], list[str]]:
    """Extract all 5 domains and their sections from isc2-cc-study/domains/domain1..5.html."""
    domains: list[dict[str, Any]] = []
    warnings: list[str] = []

    for domain_id in range(1, 6):
        html_path = STUDY_DIR / "domains" / f"domain{domain_id}.html"
        raw = html_path.read_text(encoding="utf-8")

        h1_match = H1_RE.search(raw)
        if not h1_match:
            raise ValueError(f"Missing <h1> in {html_path}")
        h1_inner = h1_match.group(1)

        weight_match = re.search(r"(\d+(?:\.\d+)?)\s*%", h1_inner)
        weight: int | float = float(weight_match.group(1)) if weight_match else 0.0
        if isinstance(weight, float) and weight.is_integer():
            weight = int(weight)

        title_raw = re.sub(r"<span\b[^>]*>.*?</span>", "", h1_inner, flags=re.S | re.I)
        title_clean = strip_tags(title_raw)
        title_clean = re.sub(r"^Domain\s+\d+\s*:\s*", "", title_clean, flags=re.I).strip()

        parser = DomainSectionParser(html_path.name)
        parser.feed(raw)
        parser.close()
        warnings.extend(parser.warnings)

        total_minutes = sum(int(s["estimatedMinutes"]) for s in parser.sections)
        domains.append(
            {
                "id": domain_id,
                "title": title_clean or DOMAIN_NAMES[domain_id],
                "weight": weight,
                "estimatedMinutes": total_minutes,
                "sections": parser.sections,
            }
        )
    return domains, warnings


def build_domains_meta(domains: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Create lightweight domain metadata (no section HTML) for initial app shell."""
    meta: list[dict[str, Any]] = []
    for dom in domains:
        meta.append(
            {
                "id": dom["id"],
                "title": dom["title"],
                "weight": dom["weight"],
                "estimatedMinutes": dom["estimatedMinutes"],
                "sections": [
                    {
                        "id": sec["id"],
                        "sectionId": sec["sectionId"],
                        "title": sec["title"],
                        "estimatedMinutes": sec["estimatedMinutes"],
                    }
                    for sec in dom["sections"]
                ],
            }
        )
    return meta


def extract_flashcards() -> list[dict[str, Any]]:
    """Extract all flashcards from isc2-cc-study/data/flashcards.js."""
    return load_js_array(STUDY_DIR / "data" / "flashcards.js", "CC_FLASHCARDS")


def extract_glossary() -> list[dict[str, Any]]:
    """Extract all glossary terms from isc2-cc-study/data/glossary.js."""
    return load_js_array(STUDY_DIR / "data" / "glossary.js", "CC_GLOSSARY", aliases=("GLOSSARY",))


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
        "question_type": q.get(
            "question_type",
            "multiple" if len(q.get("correct_answers", [])) > 1 else "single",
        ),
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
    title = (
        strip_tags(re.sub(r"<span\b[^>]*>.*?</span>", "", h1_match.group(1), flags=re.S | re.I))
        if h1_match
        else "CC Cheat Sheet"
    )
    lead_match = LEAD_RE.search(main_html)
    lead = strip_tags(lead_match.group(1)) if lead_match else ""

    cols_match = re.search(
        r'<div\s+class="cheatsheet-cols"[^>]*>(.*)</div>\s*$', main_html, re.S | re.I
    )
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

    body_html = body_html.replace(
        'href="CC_Exam_Outline_2026-09-01.pdf"',
        'href="https://www.isc2.org/certifications/cc/cc-certification-exam-outline" rel="noopener noreferrer" target="_blank"',
    )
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


def compute_source_fingerprint() -> str:
    """Compute deterministic SHA-256 fingerprint of all content inputs."""
    paths: list[Path] = []
    for i in range(1, 6):
        paths.append(STUDY_DIR / "domains" / f"domain{i}.html")
    paths.extend(
        [
            STUDY_DIR / "data" / "flashcards.js",
            STUDY_DIR / "data" / "glossary.js",
            STUDY_DIR / "data" / "questions.js",
            STUDY_DIR / "tools" / "cheatsheet.html",
            STUDY_DIR / "reference" / "references.html",
        ]
    )
    if DIAGRAMS_DIR.is_dir():
        paths.extend(sorted(p for p in DIAGRAMS_DIR.glob("*.svg") if p.is_file()))
    if IMAGES_SRC_DIR.is_dir():
        paths.extend(
            sorted(
                p
                for p in IMAGES_SRC_DIR.iterdir()
                if p.is_file() and p.suffix.lower() in IMAGE_EXTS
            )
        )
    paths.extend(sorted(Path(p) for p in glob.glob(str(BANK_DIR / "sets" / "set-*.json"))))

    hasher = hashlib.sha256()
    for p in sorted(paths, key=lambda item: item.relative_to(ROOT).as_posix()):
        if not p.is_file():
            continue
        rel = p.relative_to(ROOT).as_posix()
        hasher.update(rel.encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(p.read_bytes())
        hasher.update(b"\0")
    return hasher.hexdigest()


def check_freshness() -> int:
    """Return 0 if web/src/generated/ matches current source inputs, else 1."""
    if not MANIFEST_PATH.is_file():
        print("ERROR: web/src/generated/.sync-manifest.json missing — run python scripts/sync_content.py")
        return 1
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    expected = manifest.get("source_sha256", "")
    actual = compute_source_fingerprint()
    if actual != expected:
        print("ERROR: web/src/generated/ is stale — re-run python scripts/sync_content.py")
        return 1
    print("sync_content --check: FRESH")
    return 0


def main() -> None:
    if "--check" in sys.argv[1:]:
        sys.exit(check_freshness())

    copied_images = sync_images()
    domains, warnings = extract_domains()
    domains_meta = build_domains_meta(domains)
    flashcards = extract_flashcards()
    glossary = extract_glossary()
    question_sets = extract_question_sets()
    cheatsheet = extract_cheatsheet()
    references = extract_references()
    search_index = build_search_index(domains, glossary, flashcards)

    write_json(OUT_DIR / "domainsMeta.json", domains_meta)
    for dom in domains:
        write_json(DOMAINS_OUT_DIR / f"domain-{dom['id']}.json", dom)
    # Keep combined domains.json for backward compatibility & QA inspection (not imported by app bundle)
    write_json(OUT_DIR / "domains.json", domains)
    write_json(OUT_DIR / "flashcards.json", flashcards)
    write_json(OUT_DIR / "glossary.json", glossary)
    write_json(OUT_DIR / "questionSets.json", question_sets)
    write_json(OUT_DIR / "cheatsheet.json", cheatsheet)
    write_json(OUT_DIR / "references.json", references)
    write_json(OUT_DIR / "searchIndex.json", search_index)

    manifest = {
        "source_sha256": compute_source_fingerprint(),
        "domains": len(domains),
        "sections": sum(len(d["sections"]) for d in domains),
        "images": copied_images,
        "glossary_count": len(glossary),
        "flashcard_count": len(flashcards),
        "question_count": sum(len(s["questions"]) for s in question_sets),
    }
    write_json(MANIFEST_PATH, manifest)

    total_sections = sum(len(d["sections"]) for d in domains)
    total_widgets = sum(
        sum(1 for b in s["blocks"] if b["type"] == "widget")
        for d in domains
        for s in d["sections"]
    )
    total_questions = sum(len(s["questions"]) for s in question_sets)
    print(f"Synced content to {os.path.relpath(OUT_DIR, ROOT)}:")
    print(f"  domainsMeta.json  : {len(domains_meta)} domains, {total_sections} sections")
    print(f"  domains/domain-*.json : 5 split files ({total_widgets} widget slots)")
    print(f"  web/public/images : {len(copied_images)} image asset(s)")
    print(f"  flashcards.json   : {len(flashcards)} flashcards")
    print(f"  glossary.json     : {len(glossary)} terms")
    print(
        f"  questionSets.json : {len(question_sets)} sets ({total_questions} questions: "
        + ", ".join(f"{s['id']}={len(s['questions'])}" for s in question_sets)
        + ")"
    )
    print(f"  cheatsheet.json   : {len(cheatsheet['sections'])} sections")
    print("  references.json   : ok")
    print(f"  searchIndex.json  : {len(search_index)} entries")
    for w in warnings:
        print(f"  WARNING: {w}")


if __name__ == "__main__":
    main()
