"""Automatic QA sanitizer and validator enforcing Biblia Editorial — RESPIRO A LA CARTA."""
from __future__ import annotations

import re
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

CONCRETE_ESPECIALIDAD_SUBCATS = {"teatro", "circo", "escape", "gastro"}

EXCLUDED_KAFE_RE = re.compile(
    r"\b("
    r"el\s+juego\s+del\s+calamar|squid\s+game|"
    r"el\s+plan\s+del\s+diablo|the\s+devil'?s\s+plan|devils\s+plan|"
    r"the\s+8\s+show|el\s+8\s+show|"
    r"as[ií]\s+aprender[aá]s|"
    r"tribunal\s+de\s+menores|juvenile\s+justice"
    r")\b",
    re.IGNORECASE,
)

FORBIDDEN_ESCAPE_HORROR_RE = re.compile(
    r"(?<!sin\s)(?<!no\s)\b("
    r"pasaje\s+del\s+terror|"
    r"terror\s+extremo|"
    r"miedo\s+extremo|"
    r"sustos\s+garantizados|"
    r"con\s+actores|"
    r"actor\s+en\s+vivo|"
    r"actores\s+en\s+vivo"
    r")\b",
    re.IGNORECASE,
)

SEASON_META_BY_KEY: dict[str, dict[str, str]] = {
    "invierno": {"icon": "❄️", "special": "❄️ Especial Invierno", "ocio": "❄️ Novedades de invierno"},
    "primavera": {"icon": "🌸", "special": "🌸 Especial Primavera", "ocio": "🌸 Novedades de primavera"},
    "verano": {"icon": "☀️", "special": "☀️ Especial Verano", "ocio": "☀️ Novedades de verano"},
    "otono": {"icon": "🍂", "special": "🍂 Especial Otoño", "ocio": "🍂 Novedades de otoño"},
}


def _detect_explicit_season(text: str) -> str | None:
    if not text:
        return None
    low = text.lower()
    if "🍂" in text or "otoñ" in low or "otono" in low:
        return "otono"
    if "🌸" in text or "primavera" in low:
        return "primavera"
    if "☀️" in text or "verano" in low:
        return "verano"
    if "❄️" in text or "invierno" in low:
        return "invierno"
    return None


def _edition_season_key(edition: dict[str, Any]) -> str | None:
    meta = edition.get("meta") if isinstance(edition.get("meta"), dict) else {}
    key = str(meta.get("seasonKey", "")).strip().lower()
    if key in SEASON_META_BY_KEY:
        return key
    for field in (meta.get("seasonIcon", ""), meta.get("seasonLabel", "")):
        detected = _detect_explicit_season(str(field))
        if detected:
            return detected
    return None

GENERIC_ESPECIALIDAD_RE = re.compile(
    r"\b("
    r"hay\s+teatros?|"
    r"teatros?\s+(en|de)\s+(la\s+)?gran\s+v[ií]a|"
    r"teatros?\s+en\s+madrid|"
    r"cartelera\s+de\s+teatro|"
    r"musicales?\s+en\s+(la\s+)?gran\s+v[ií]a|"
    r"salas?\s+de\s+(tensi[oó]n|escape|ingenio|misterio)|"
    r"escape\s+rooms?\s+(en|de)\s+madrid|"
    r"escapismo\s+en\s+madrid|"
    r"juegos?\s+de\s+escape\s+(en|de)\s+madrid|"
    r"planes?\s+de\s+escape|"
    r"tarde\s+de\s+escape|"
    r"mejores\s+(escape|teatros?|musicales?|restaurantes?)|"
    r"ruta\s+de\s+(cafeter[ií]as|tapas|bares|obradores|restaurantes)|"
    r"eventos?\s+gastron[oó]micos?\s+en\s+madrid|"
    r"planes?\s+gastron[oó]micos?\s+en\s+madrid|"
    r"propuestas?\s+gastron[oó]micas?\s+en\s+madrid"
    r")\b",
    re.IGNORECASE,
)


def is_generic_especialidad_card(item: dict[str, Any]) -> bool:
    """Return True if a teatro/circo/escape/gastro card is generic or missing concrete details."""
    subcat = str(item.get("subcat", "")).strip().lower()
    if subcat not in CONCRETE_ESPECIALIDAD_SUBCATS:
        return False

    title = str(item.get("title", "")).strip()
    synopsis = str(item.get("synopsis", "")).strip()
    why = str(item.get("why", "")).strip()
    place = str(item.get("place", "")).strip()
    price = str(item.get("price", "")).strip()

    if not title or not synopsis or not why or not place or not price:
        return True
    if GENERIC_ESPECIALIDAD_RE.search(title):
        return True
    if subcat == "escape" and FORBIDDEN_ESCAPE_HORROR_RE.search(f"{title} {synopsis} {why}"):
        return True
    return False

VALID_NEWS_TAGS = {
    "cafe-amargo", "cafe-cortado", "bubble-tea", "cafe-americano",
    "cafe-espresso", "k-afe", "te-verde", "curiosite", "cafe-tiempo",
    "cafe-bombon", "te-rojo", "te-economico", "cafe-maquina",
    "cafe-mezcla", "cafe-urbano", "youtea",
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

        # Always route K-afé, Té rojo, and YouTea into Cibercafé
        if tag in ("k-afe", "te-rojo", "youtea"):
            item["origin"] = "cibercafe"
            origin = "cibercafe"

        # Drop YouTube Shorts from YouTea
        if tag == "youtea":
            yt = item.get("youtubeVideo") if isinstance(item.get("youtubeVideo"), dict) else {}
            yt_urls = [str(yt.get("url") or "")] + [
                str(src.get("url") or "")
                for src in (item.get("sources") if isinstance(item.get("sources"), list) else [])
                if isinstance(src, dict)
            ]
            yt_text = f"{yt.get('title', '')} {item.get('shortTitle', '')}"
            if any("/shorts/" in u.lower() for u in yt_urls) or re.search(r"(?:^|\s)#shorts?\b", yt_text, re.IGNORECASE):
                warnings.append(f"Dropped YouTube Short from YouTea: {item.get('shortTitle', '?')}")
                continue

        # Drop K-afé recommendations for example series Rebeca has already seen
        if tag == "k-afe":
            kafe_titles = f"{item.get('shortTitle', '')} {item.get('longTitle', '')}"
            if EXCLUDED_KAFE_RE.search(kafe_titles):
                warnings.append(f"Dropped already-seen K-afé example series: {item.get('shortTitle', '?')}")
                continue

        # Validate optional article image
        if "image" in item:
            img_val = item.get("image")
            if not isinstance(img_val, str) or not img_val.strip().startswith("https://"):
                item.pop("image", None)
                item.pop("imageCaption", None)
            else:
                item["image"] = img_val.strip()

        # Enforce whoIsWho exclusion list and validate optional portrait image
        if isinstance(item.get("whoIsWho"), list):
            filtered_who = []
            for person in item["whoIsWho"]:
                if not isinstance(person, dict):
                    continue
                name_low = str(person.get("name", "")).strip().lower()
                if any(ex in name_low for ex in EXCLUDED_WHO_IS_WHO):
                    warnings.append(f"Removed excluded politician '{person.get('name')}' from whoIsWho")
                    continue
                if "image" in person:
                    p_img = person.get("image")
                    if not isinstance(p_img, str) or not p_img.strip().startswith("https://"):
                        person.pop("image", None)
                    else:
                        person["image"] = p_img.strip()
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

    active_season = _edition_season_key(edition)
    cleaned_esp: list[dict[str, Any]] = []
    for item in esp:
        if not isinstance(item, dict):
            continue
        subcat = str(item.get("subcat", "")).strip().lower()
        if subcat == "cine" or item.get("cardType") == "cine":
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
        elif subcat == "escape":
            item["tag"] = "de-temporada"
            item["cardType"] = "temporada"
            item["pill2"] = "🔒 Escape Room"
        elif item.get("cardType") == "temporada" and subcat not in ("escape", "gastro") and active_season:
            # Drop cards explicitly tagged for a different season
            card_season = (
                _detect_explicit_season(str(item.get("seasonKey", "")))
                or _detect_explicit_season(str(item.get("pill2", "")))
                or _detect_explicit_season(str(item.get("id", "")))
            )
            if card_season and card_season != active_season:
                warnings.append(
                    f"Dropped off-season temporada card ({card_season} != {active_season}): {item.get('title', '?')}"
                )
                continue
            item["seasonKey"] = active_season
            smeta = SEASON_META_BY_KEY[active_season]
            item["pill2"] = smeta["ocio"] if subcat == "ocio" else smeta["special"]

        if is_generic_especialidad_card(item):
            warnings.append(
                f"Dropped generic/incomplete especialidad card ({item.get('subcat')}): {item.get('title', '?')}"
            )
            continue

        cleaned_esp.append(item)

    edition["especialidad"] = cleaned_esp

    # Quota diagnostics
    by_origin: dict[str, int] = {}
    for n in cleaned_news:
        by_origin[n.get("origin", "?")] = by_origin.get(n.get("origin", "?"), 0) + 1
    for origin, minimum in [("km0", 5), ("origen", 4), ("nacional", 6), ("importacion", 7)]:
        if by_origin.get(origin, 0) < minimum:
            warnings.append(f"Origin '{origin}' below quota: {by_origin.get(origin, 0)} < {minimum}")

    cine_count = sum(1 for e in cleaned_esp if e.get("subcat") == "cine")
    if cine_count < 8:
        warnings.append(f"Especialidad cine below quota: {cine_count} < 8")

    return edition, warnings
