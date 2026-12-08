"""Automatic QA sanitizer and validator enforcing Biblia Editorial — RESPIRO A LA CARTA."""
from __future__ import annotations

from typing import Any

EXCLUDED_WHO_IS_WHO = {
    "isabel díaz ayuso",
    "isabel diaz ayuso",
    "ayuso",
    "santiago abascal",
    "abascal",
    "alberto núñez feijóo",
    "alberto nunez feijoo",
    "feijóo",
    "feijoo",
    "pedro sánchez",
    "pedro sanchez",
    "ada colau",
    "irene montero",
    "pablo iglesias",
}

BLOCKED_STREAMING_DOMAINS = (
    "netflix.com",
    "hbomax.com",
    "max.com",
    "primevideo.com",
    "disneyplus.com",
)

VALID_NEWS_TAGS = {
    "cafe-amargo", "cafe-cortado", "bubble-tea", "cafe-americano",
    "cafe-espresso", "k-afe", "te-verde", "curiosite", "cafe-tiempo",
    "cafe-bombon", "te-rojo", "te-economico", "cafe-maquina",
    "cafe-mezcla", "cafe-urbano",
}


def sanitize_and_validate(edition: dict[str, Any]) -> tuple[dict[str, Any], list[str]]:
    """Clean minor policy slips deterministically and return (edition, warnings)."""
    warnings: list[str] = []

    charts = edition.get("charts")
    if not isinstance(charts, dict):
        charts = {}
        edition["charts"] = charts

    news = edition.get("news")
    if not isinstance(news, list):
        news = []
        edition["news"] = news

    bombon_poll_assigned = False
    cleaned_news: list[dict[str, Any]] = []

    for idx, item in enumerate(news):
        if not isinstance(item, dict):
            continue

        origin = item.get("origin", "nacional")
        tag = item.get("tag", "cafe-espresso")
        if tag not in VALID_NEWS_TAGS:
            warnings.append(f"Invalid tag '{tag}' on {item.get('id', idx)} -> replaced with cafe-espresso")
            tag = "cafe-espresso"
            item["tag"] = tag

        # Enforce km0-only tags
        if tag in ("cafe-urbano", "cafe-tiempo") and origin != "km0":
            warnings.append(f"Tag '{tag}' only allowed in km0 (found in {origin}) -> cafe-espresso")
            item["tag"] = "cafe-espresso"

        # Enforce whoIsWho exclusion list
        if isinstance(item.get("whoIsWho"), list):
            filtered_who = []
            for person in item["whoIsWho"]:
                if not isinstance(person, dict):
                    continue
                name_low = str(person.get("name", "")).strip().lower()
                if any(ex in name_low for ex in EXCLUDED_WHO_IS_WHO):
                    warnings.append(f"Removed excluded politician '{person.get('name')}' from whoIsWho")
                    continue
                filtered_who.append(person)
            item["whoIsWho"] = filtered_who

        # Enforce sources rules (no streaming links on k-afe / te-rojo; valid https URLs only)
        if tag in ("k-afe", "te-rojo"):
            item["sources"] = []
        elif isinstance(item.get("sources"), list):
            valid_sources = []
            for src in item["sources"]:
                if not isinstance(src, dict):
                    continue
                url = str(src.get("url", "")).strip()
                if not url.startswith("https://") and not url.startswith("http://"):
                    continue
                if any(dom in url.lower() for dom in BLOCKED_STREAMING_DOMAINS):
                    continue
                valid_sources.append({"name": str(src.get("name") or "Fuente"), "url": url})
            item["sources"] = valid_sources
        else:
            item["sources"] = []

        # Enforce bombon poll rule
        if tag == "cafe-bombon" and not bombon_poll_assigned:
            item["hasBombonPoll"] = True
            bombon_poll_assigned = True
        else:
            item["hasBombonPoll"] = False

        # Validate chartId reference
        cid = item.get("chartId")
        if cid and cid not in charts:
            warnings.append(f"Removed dangling chartId '{cid}' on {item.get('id', idx)}")
            item.pop("chartId", None)

        # Ensure required text fields exist
        item.setdefault("shortTitle", item.get("longTitle", "Sin titular"))
        item.setdefault("shortSummary", "")
        item.setdefault("longTitle", item["shortTitle"])
        item.setdefault("longLead", item["shortSummary"])
        if not isinstance(item.get("longParagraphs"), list) or not item["longParagraphs"]:
            item["longParagraphs"] = [item["shortSummary"]]

        cleaned_news.append(item)

    edition["news"] = cleaned_news

    # Sanitize especialidad
    esp = edition.get("especialidad")
    if not isinstance(esp, list):
        esp = []
        edition["especialidad"] = esp

    cleaned_esp: list[dict[str, Any]] = []
    for item in esp:
        if not isinstance(item, dict):
            continue
        if item.get("subcat") == "cine" or item.get("cardType") == "cine":
            item["tag"] = "el-capricho"
            item["subcat"] = "cine"
            item["cardType"] = "cine"
            # Rule: NEVER place or price on cine cards
            item.pop("place", None)
            item.pop("price", None)
            item.setdefault("formatLabel", "VOSE · VIP")
            item.setdefault("formatStyle", "background-color:#4a232b;color:#ffb4bc;")
            item.setdefault("cta", "🍿 Ver pases en Kinépolis ↗")
            item.setdefault("url", "https://kinepolis.es/cines/kinepolis-madrid-ciudad-de-la-imagen/")
        elif item.get("subcat") == "escape":
            item["tag"] = "de-temporada"
            item["cardType"] = "temporada"
            item["pill2"] = "🔒 Escape Room"
        cleaned_esp.append(item)

    edition["especialidad"] = cleaned_esp

    # Quota diagnostics
    by_origin: dict[str, int] = {}
    for n in cleaned_news:
        by_origin[n.get("origin", "?")] = by_origin.get(n.get("origin", "?"), 0) + 1
    for origin, minimum in [("km0", 5), ("origen", 4), ("nacional", 6), ("importacion", 9)]:
        if by_origin.get(origin, 0) < minimum:
            warnings.append(f"Origin '{origin}' below quota: {by_origin.get(origin, 0)} < {minimum}")

    cine_count = sum(1 for e in cleaned_esp if e.get("subcat") == "cine")
    stage_count = sum(1 for e in cleaned_esp if e.get("subcat") in ("teatro", "circo"))
    temp_count = sum(1 for e in cleaned_esp if e.get("tag") == "de-temporada")
    if cine_count < 8:
        warnings.append(f"Especialidad cine below quota: {cine_count} < 8")
    if stage_count < 6:
        warnings.append(f"Especialidad teatro/circo below quota: {stage_count} < 6")
    if temp_count < 2:
        warnings.append(f"Especialidad temporada below quota: {temp_count} < 2")

    return edition, warnings
