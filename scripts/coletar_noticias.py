#!/usr/bin/env python3
"""Coleta candidatos de páginas institucionais para revisão humana.

Não publica conteúdo diretamente no site. A saída é data/revisao.json,
que deve ser revisada antes de qualquer item ser incluído em noticias.json.
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urljoin, urlparse, urldefrag

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SOURCES_FILE = ROOT / "data" / "fontes.json"
OUTPUT_FILE = ROOT / "data" / "revisao.json"
HEADERS = {"User-Agent": "PortalHalleyBot/1.0 (+https://portalhalley.org; coleta de páginas públicas)"}
TIMEOUT = 25
MAX_ITEMS_PER_SOURCE = 15
SKIP_WORDS = ("contato", "sobre", "login", "acessibilidade", "privacidade", "facebook", "instagram", "youtube", "twitter", "linkedin")


def clean_text(value: str) -> str:
    return re.sub(r"\\s+", " ", value or "").strip()


def parse_date(value: str | None) -> str | None:
    if not value:
        return None
    value = value.strip()
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        try:
            dt = parsedate_to_datetime(value)
        except (TypeError, ValueError):
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.date().isoformat()


def get_html(url: str) -> tuple[str, BeautifulSoup]:
    response = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    response.encoding = response.apparent_encoding or response.encoding
    return response.text, BeautifulSoup(response.text, "html.parser")


def discover_feed(page_url: str, soup: BeautifulSoup) -> str | None:
    for link in soup.find_all("link", href=True):
        kind = (link.get("type") or "").lower()
        if "rss" in kind or "atom" in kind:
            return urljoin(page_url, link["href"])
    return None


def parse_feed(feed_url: str, source: dict) -> list[dict]:
    response = requests.get(feed_url, headers=HEADERS, timeout=TIMEOUT)
    response.raise_for_status()
    root = ET.fromstring(response.content)
    items = []
    for node in root.findall(".//item") + root.findall(".//{http://www.w3.org/2005/Atom}entry"):
        def child_text(names):
            for name in names:
                found = node.find(name)
                if found is not None and (found.text or "").strip():
                    return found.text.strip()
            return None

        title = clean_text(child_text(["title", "{http://www.w3.org/2005/Atom}title"]) or "")
        link = child_text(["link", "{http://www.w3.org/2005/Atom}link"])
        if not link:
            atom_link = node.find("{http://www.w3.org/2005/Atom}link")
            link = atom_link.attrib.get("href") if atom_link is not None else None
        summary = clean_text(child_text(["description", "summary", "{http://www.w3.org/2005/Atom}summary"]) or "")
        date = parse_date(child_text(["pubDate", "published", "updated", "{http://www.w3.org/2005/Atom}published", "{http://www.w3.org/2005/Atom}updated"]))
        if title and link:
            items.append(make_item(source, title, link, summary, date, "RSS/Atom"))
    return items


def make_item(source: dict, title: str, url: str, summary: str, date: str | None, method: str) -> dict:
    url = urldefrag(url)[0]
    digest = hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]
    return {
        "id": digest,
        "section": source.get("section", "noticias"),
        "category": source.get("category", "Notícia"),
        "source": source["name"],
        "title": clean_text(title),
        "summary": clean_text(BeautifulSoup(summary, "html.parser").get_text(" ")),
        "date": date,
        "url": url,
        "collection_method": method,
        "review_status": "pending"
    }


def scrape_page(page_url: str, soup: BeautifulSoup, source: dict) -> list[dict]:
    found = []
    base_host = urlparse(page_url).netloc
    seen = set()
    for anchor in soup.find_all("a", href=True):
        title = clean_text(anchor.get_text(" ", strip=True))
        href = urljoin(page_url, anchor["href"])
        parsed = urlparse(href)
        path = parsed.path.strip("/")
        if not title or len(title) < 24 or len(title) > 220:
            continue
        if parsed.scheme not in ("http", "https") or parsed.netloc != base_host or not path:
            continue
        if href in seen or any(word in (title + " " + path).lower() for word in SKIP_WORDS):
            continue
        if href.rstrip("/") == page_url.rstrip("/"):
            continue
        # Descarta links genéricos de navegação; prioriza URLs com caminho de conteúdo.
        if len(path.split("/")) < 2 and not re.search(r"noticia|news|evento|publica|artigo", path, re.I):
            continue
        seen.add(href)
        summary = ""
        parent = anchor.parent
        if parent:
            summary = clean_text(parent.get_text(" ", strip=True))
            if summary == title and parent.parent:
                summary = clean_text(parent.parent.get_text(" ", strip=True))
        summary = summary[:500] if summary and summary != title else ""
        found.append(make_item(source, title, href, summary, None, "Página institucional"))
        if len(found) >= MAX_ITEMS_PER_SOURCE:
            break
    return found


def main() -> int:
    config = json.loads(SOURCES_FILE.read_text(encoding="utf-8"))
    candidates, errors = [], []
    for source in config["sources"]:
        if not source.get("enabled", True):
            continue
        try:
            _, soup = get_html(source["url"])
            feed_url = discover_feed(source["url"], soup)
            if feed_url:
                items = parse_feed(feed_url, source)
                if not items:
                    items = scrape_page(source["url"], soup, source)
            else:
                items = scrape_page(source["url"], soup, source)
            candidates.extend(items[:MAX_ITEMS_PER_SOURCE])
            print(f"[OK] {source['name']}: {len(items)} candidato(s)")
        except Exception as exc:
            errors.append({"source": source["name"], "url": source["url"], "error": str(exc)})
            print(f"[ERRO] {source['name']}: {exc}", file=sys.stderr)

    existing = {}
    if OUTPUT_FILE.exists():
        try:
            old = json.loads(OUTPUT_FILE.read_text(encoding="utf-8"))
            existing = {item["url"]: item for item in old.get("items", []) if item.get("url")}
        except (json.JSONDecodeError, OSError):
            pass

    for item in candidates:
        existing.setdefault(item["url"], item)

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "notice": "Fila automática de candidatos. Revise título, resumo, data e link antes de publicar.",
        "items": sorted(existing.values(), key=lambda item: item.get("date") or "", reverse=True),
        "errors": errors
    }
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"Gravados {len(payload['items'])} candidato(s) em {OUTPUT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
