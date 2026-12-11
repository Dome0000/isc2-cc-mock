#!/usr/bin/env python3
"""qa_content.py - Comprehensive content, media, accessibility & freshness QA gate.

Validates:
1. Zero hardcoded hex colors (#RGB/#RRGGBB) in any <svg> (inline or assets/diagrams/*.svg)
   and in any inline style="..." inside domain*.html.
2. Every <table> inside section.content-block is wrapped in .table-wrap and is not an SVG layout table.
3. Every button.term[data-term] exact-matches an entry in isc2-cc-study/data/glossary.js,
   printing per-domain coverage.
4. Zero nested <section> inside section.content-block.
5. Every data-diagram="<slug>" points to an existing valid-XML SVG with viewBox (<= 50 KB),
   and every data-widget="<id>" is in the 7-key widget manifest.
6. Every image asset in isc2-cc-study/assets/images/ is <= 150 KB.
7. web/src/generated/ freshness check against .sync-manifest.json (unless --skip-freshness is passed).
"""

from __future__ import annotations

import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STUDY_DIR = ROOT / "isc2-cc-study"
DOMAINS_DIR = STUDY_DIR / "domains"
DIAGRAMS_DIR = STUDY_DIR / "assets" / "diagrams"
IMAGES_DIR = STUDY_DIR / "assets" / "images"
GLOSSARY_PATH = STUDY_DIR / "data" / "glossary.js"

WIDGET_MANIFEST = frozenset(
    {
        "risk-matrix-sim",
        "bcp-drp-timeline",
        "iam-model-matcher",
        "osi-explorer",
        "cloud-shared-resp",
        "crypto-key-flow",
        "inline-check",
    }
)

SVG_MAX_BYTES = 50 * 1024
IMAGE_MAX_BYTES = 150 * 1024
SVG_COLOR_ATTRS = frozenset(
    {"fill", "stroke", "stop-color", "flood-color", "lighting-color", "color", "style"}
)
HEX_COLOR_RE = re.compile(r"(?<!&)#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b")


def load_glossary_terms() -> set[str]:
    raw = GLOSSARY_PATH.read_text(encoding="utf-8")
    start = raw.index("[")
    end = raw.rindex("]") + 1
    entries = json.loads(raw[start:end])
    return {str(e.get("term", "")).strip().lower() for e in entries if e.get("term")}


class DomainQualityParser(HTMLParser):
    def __init__(self, filename: str) -> None:
        super().__init__(convert_charrefs=True)
        self.filename = filename
        self.errors: list[str] = []
        self.terms: list[tuple[int, str]] = []
        self.diagrams: list[tuple[int, str]] = []
        self.widgets: list[tuple[int, str]] = []

        self._in_section = False
        self._section_depth = 0
        self._stack: list[tuple[str, list[str]]] = []
        self._in_svg = 0
        self._table_stack: list[dict[str, object]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag_low = tag.lower()
        line = self.getpos()[0]
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        classes = attr_map.get("class", "").split()

        if not self._in_section:
            if tag_low == "section" and "content-block" in classes:
                self._in_section = True
                self._section_depth = 1
                self._stack.append((tag_low, classes))
            return

        # Nested <section> check
        if tag_low == "section":
            self._section_depth += 1
            self.errors.append(f"{self.filename}:{line}: nested <section> inside section.content-block")

        # Hardcoded hex in inline style
        style_val = attr_map.get("style", "")
        if style_val and HEX_COLOR_RE.search(style_val):
            self.errors.append(
                f"{self.filename}:{line}: hardcoded hex color in inline style ({style_val[:60]})"
            )

        # Inline <svg> hex checks
        if tag_low == "svg":
            self._in_svg += 1
        if self._in_svg > 0:
            for k, v in attr_map.items():
                if k in SVG_COLOR_ATTRS and v and HEX_COLOR_RE.search(v):
                    self.errors.append(
                        f"{self.filename}:{line}: hardcoded hex color in inline <svg> attr {k}={v!r}"
                    )

        # Table checks
        if tag_low == "table":
            wrapped = any(t == "div" and "table-wrap" in c for t, c in self._stack)
            if not wrapped:
                self.errors.append(f"{self.filename}:{line}: <table> not wrapped in .table-wrap")
            self._table_stack.append({"line": line, "has_thead": False, "has_svg": False})
        elif tag_low == "thead" and self._table_stack:
            self._table_stack[-1]["has_thead"] = True
        elif tag_low == "svg" and self._table_stack:
            self._table_stack[-1]["has_svg"] = True

        # Terms, diagrams, widgets
        if tag_low == "button" and "term" in classes:
            self.terms.append((line, attr_map.get("data-term", "").strip()))
        if "data-diagram" in attr_map and attr_map["data-diagram"].strip():
            self.diagrams.append((line, attr_map["data-diagram"].strip()))
        if "data-widget" in attr_map and attr_map["data-widget"].strip():
            self.widgets.append((line, attr_map["data-widget"].strip()))

        self._stack.append((tag_low, classes))

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        tag_low = tag.lower()
        if not self._in_section:
            return

        if tag_low == "svg" and self._in_svg > 0:
            self._in_svg -= 1
        if tag_low == "table" and self._table_stack:
            tbl = self._table_stack.pop()
            if tbl["has_svg"] and not tbl["has_thead"]:
                self.errors.append(
                    f"{self.filename}:{tbl['line']}: SVG layout <table> without <thead> (use <figure> or CSS grid instead)"
                )

        if self._stack and self._stack[-1][0] == tag_low:
            self._stack.pop()

        if tag_low == "section":
            self._section_depth -= 1
            if self._section_depth == 0:
                self._in_section = False


def validate_svg_file(svg_path: Path, errors: list[str]) -> None:
    size = svg_path.stat().st_size
    rel = svg_path.relative_to(ROOT).as_posix()
    if size > SVG_MAX_BYTES:
        errors.append(f"{rel}: SVG exceeds {SVG_MAX_BYTES // 1024} KB budget ({size} bytes)")
    raw = svg_path.read_text(encoding="utf-8")
    try:
        root = ET.fromstring(raw)
    except ET.ParseError as exc:
        errors.append(f"{rel}: invalid XML ({exc})")
        return
    if "viewBox" not in root.attrib:
        errors.append(f"{rel}: missing viewBox attribute on <svg>")
    for elem in root.iter():
        tag_local = elem.tag.rsplit("}", 1)[-1].lower()
        for k, v in elem.attrib.items():
            attr_local = k.rsplit("}", 1)[-1].lower()
            if attr_local in SVG_COLOR_ATTRS and v:
                cleaned = re.sub(r"url\(#[^)]+\)", "", v)
                m = HEX_COLOR_RE.search(cleaned)
                if m:
                    errors.append(
                        f"{rel}: hardcoded hex color in <{tag_local} {attr_local}={v!r}> ({m.group(0)})"
                    )
                    return
        if tag_local == "style" and elem.text:
            cleaned = re.sub(r"url\(#[^)]+\)", "", elem.text)
            m = HEX_COLOR_RE.search(cleaned)
            if m:
                errors.append(f"{rel}: hardcoded hex color in <style> ({m.group(0)})")
                return


def main() -> None:
    skip_freshness = "--skip-freshness" in sys.argv[1:]
    errors: list[str] = []
    glossary_terms = load_glossary_terms()

    referenced_diagrams: set[str] = set()
    total_terms = 0
    total_widgets = 0
    per_domain_terms: list[str] = []

    for dom_id in range(1, 6):
        html_path = DOMAINS_DIR / f"domain{dom_id}.html"
        raw = html_path.read_text(encoding="utf-8")
        parser = DomainQualityParser(html_path.relative_to(ROOT).as_posix())
        parser.feed(raw)
        parser.close()
        errors.extend(parser.errors)

        total_terms += len(parser.terms)
        per_domain_terms.append(f"D{dom_id}={len(parser.terms)}")
        for line, term in parser.terms:
            if term.lower() not in glossary_terms:
                errors.append(
                    f"{parser.filename}:{line}: button.term data-term={term!r} not found in glossary.js"
                )

        for line, slug in parser.diagrams:
            referenced_diagrams.add(slug)
            svg_path = DIAGRAMS_DIR / f"{slug}.svg"
            if not svg_path.is_file():
                errors.append(
                    f"{parser.filename}:{line}: missing diagram SVG {svg_path.relative_to(ROOT).as_posix()}"
                )

        for line, wid in parser.widgets:
            total_widgets += 1
            if wid not in WIDGET_MANIFEST:
                errors.append(
                    f"{parser.filename}:{line}: unknown data-widget={wid!r} (allowed: {sorted(WIDGET_MANIFEST)})"
                )

    # Validate all SVG files in assets/diagrams/
    svg_count = 0
    if DIAGRAMS_DIR.is_dir():
        for svg_path in sorted(DIAGRAMS_DIR.glob("*.svg")):
            svg_count += 1
            validate_svg_file(svg_path, errors)

    # Validate all image files in assets/images/
    img_count = 0
    if IMAGES_DIR.is_dir():
        for img_path in sorted(IMAGES_DIR.iterdir()):
            if not img_path.is_file():
                continue
            img_count += 1
            size = img_path.stat().st_size
            if size > IMAGE_MAX_BYTES:
                errors.append(
                    f"{img_path.relative_to(ROOT).as_posix()}: image exceeds {IMAGE_MAX_BYTES // 1024} KB budget ({size} bytes)"
                )

    # Check generated freshness unless skipped
    if not skip_freshness:
        sys.path.insert(0, str(ROOT / "scripts"))
        import sync_content  # type: ignore

        manifest_path = sync_content.MANIFEST_PATH
        if not manifest_path.is_file():
            errors.append("web/src/generated/.sync-manifest.json missing — run python scripts/sync_content.py")
        else:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            if manifest.get("source_sha256") != sync_content.compute_source_fingerprint():
                errors.append("web/src/generated/ is stale — re-run python scripts/sync_content.py")

    print(
        f"qa_content summary: terms={total_terms} ({', '.join(per_domain_terms)}) | "
        f"diagrams={svg_count} (referenced={len(referenced_diagrams)}) | "
        f"images={img_count} | widgets={total_widgets}"
    )

    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)

    print("qa_content: PASS")


if __name__ == "__main__":
    main()
