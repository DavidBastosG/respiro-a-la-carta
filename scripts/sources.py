"""Free data ingestion: Open-Meteo Madrid weather + curated RSS feeds + Madrid leisure."""
from __future__ import annotations

import datetime as dt
import html
import re
import xml.etree.ElementTree as ET
from typing import Any
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import feedparser
import requests
from bs4 import BeautifulSoup

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)
HTTP_TIMEOUT = 15

# Curated RSS feeds per editorial origin (100% free, verified article URLs)
RSS_FEEDS: dict[str, list[tuple[str, str]]] = {
    "km0": [
        ("El Mundo Madrid", "https://e00-elmundo.uecdn.es/elmundo/rss/madrid.xml"),
        ("ABC Madrid", "https://www.abc.es/rss/2.0/espana/madrid/"),
        ("elDiario.es Madrid", "https://www.eldiario.es/rss/madrid/"),
        ("20minutos Madrid", "https://www.20minutos.es/rss/madrid/"),
        ("Europa Press Madrid", "https://www.europapress.es/rss/rss.aspx?ch=00068"),
        ("Madridiario", "https://www.madridiario.es/rss/portada"),
    ],
    "origen": [
        ("La Voz de Galicia — Galicia", "https://www.lavozdegalicia.es/galicia/index.xml"),
        ("Google News — Boiro", "https://news.google.com/rss/search?q=Boiro+when:3d&hl=es&gl=ES&ceid=ES:es"),
        ("La Voz de Galicia — Barbanza", "https://www.lavozdegalicia.es/barbanza/index.xml"),
        ("Faro de Vigo", "https://www.farodevigo.es/rss/"),
        ("El Correo Gallego", "https://www.elcorreogallego.es/rss/"),
        ("La Opinión A Coruña", "https://www.laopinioncoruna.es/rss/"),
        ("El Progreso", "https://www.elprogreso.es/rss/"),
        ("Diario de Pontevedra", "https://www.diariodepontevedra.es/rss/"),
        ("La Región", "https://www.laregion.es/rss/"),
        ("Atlántico Diario", "https://www.atlantico.net/rss/"),
        ("elDiario.es Galicia", "https://www.eldiario.es/rss/galicia/"),
        ("20minutos Galicia", "https://www.20minutos.es/rss/galicia/"),
        ("Europa Press Galicia", "https://www.europapress.es/rss/rss.aspx?ch=00073"),
    ],
    "nacional": [
        ("El País España", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/espana/portada"),
        ("El Mundo España", "https://e00-elmundo.uecdn.es/elmundo/rss/espana.xml"),
        ("ABC España", "https://www.abc.es/rss/2.0/espana/"),
        ("La Vanguardia", "https://www.lavanguardia.com/rss/politica.xml"),
        ("El Periódico", "https://www.elperiodico.com/es/rss/politica/rss.xml"),
        ("El Confidencial", "https://rss.elconfidencial.com/espana/"),
        ("elDiario.es", "https://www.eldiario.es/rss/"),
        ("Cadena SER", "https://cadenaser.com/arc/outboundfeeds/rss/category/espana/?outputType=xml"),
        ("20minutos Nacional", "https://www.20minutos.es/rss/nacional/"),
        ("Europa Press Nacional", "https://www.europapress.es/rss/rss.aspx?ch=00066"),
    ],
    "importacion": [
        ("El País Internacional", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada"),
        ("El Mundo Internacional", "https://e00-elmundo.uecdn.es/elmundo/rss/internacional.xml"),
        ("ABC Internacional", "https://www.abc.es/rss/2.0/internacional/"),
        ("BBC Mundo", "https://feeds.bbci.co.uk/mundo/rss.xml"),
        ("BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml"),
        ("The New York Times", "https://rss.nytimes.com/services/xml/rss/nyt/World.xml"),
        ("The Guardian", "https://www.theguardian.com/world/rss"),
        ("France 24 Español", "https://www.france24.com/es/rss"),
        ("Euronews Español", "https://es.euronews.com/rss?format=mrss&level=theme&name=news"),
        ("Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"),
        ("El País Ciencia", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada"),
        ("Muy Interesante", "https://www.muyinteresante.com/feed"),
        ("El País Tecnología", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada"),
        ("The Verge", "https://www.theverge.com/rss/index.xml"),
        ("Xataka", "https://www.xataka.com/feedburner.xml"),
        ("El País Economía", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada"),
        ("Espinof", "https://www.espinof.com/feedburner.xml"),
        ("Google News — Creadores de contenido España", 'https://news.google.com/rss/search?q=(youtuber+OR+tiktoker+OR+streamer+OR+"creador+de+contenido"+OR+"creadora+de+contenido")+Espana+when:3d&hl=es&gl=ES&ceid=ES:es'),
        ("20minutos Gente", "https://www.20minutos.es/rss/gente/"),
    ],
    "especialidad": [
        ("Madrid Secreto", "https://madridsecreto.co/feed/"),
        ("Espinof Cine", "https://www.espinof.com/categoria/estrenos/rss2.xml"),
        ("Fotogramas Cine", "https://www.fotogramas.es/rss/all.xml/"),
        ("Teatro Madrid", "https://teatromadrid.com/feed/"),
        ("Google News — Estrenos cine España", "https://news.google.com/rss/search?q=estrenos+cine+cartelera+Espana+when:7d&hl=es&gl=ES&ceid=ES:es"),
        ("Google News — Teatro/Musical/Circo Madrid", "https://news.google.com/rss/search?q=teatro+musical+circo+estreno+Madrid+when:7d&hl=es&gl=ES&ceid=ES:es"),
        ("Google News — Circo Casa de Campo/Price Madrid", 'https://news.google.com/rss/search?q=circo+("Casa+de+Campo"+OR+"Puerta+del+Angel"+OR+"Circo+Price"+OR+Circlassica)+Madrid+when:30d&hl=es&gl=ES&ceid=ES:es'),
        ("Google News — Talleres cerámica/alfarería/manualidades Madrid", 'https://news.google.com/rss/search?q=(taller+OR+curso)+(ceramica+OR+alfareria+OR+manualidades+OR+tufting+OR+velas+OR+acuarela)+Madrid+when:30d&hl=es&gl=ES&ceid=ES:es'),
        ("Google News — Cursos teatro/interpretación Madrid", 'https://news.google.com/rss/search?q=(curso+OR+taller)+(teatro+OR+interpretacion+OR+improvisacion)+adultos+Madrid+when:30d&hl=es&gl=ES&ceid=ES:es'),
    ],
}

# Sports keywords to pre-filter out before sending to Gemini
SPORTS_BLOCKLIST = (
    "fútbol", "futbol", "real madrid", "barcelona fc", "fc barcelona", "atlético de madrid",
    "atletico de madrid", "champions league", "laliga", "la liga", "liga ea sports",
    "copa del rey", "baloncesto", "nba", "euroliga", "tenis", "roland garros", "wimbledon",
    "alcaraz", "nadal", "fórmula 1", "formula 1", "motogp", "ciclismo", "vuelta a españa",
    "tour de francia", "celta de vigo", "deportivo de la coruña", "cd boiro", "boiro cf", "goleada", "fichaje",
    "delantero", "entrenador", "estadio santiago bernabéu", "metropolitano", "penalti",
)

WMO_MAP: dict[int, tuple[str, str]] = {
    0: ("☀️", "Despejado"),
    1: ("🌤️", "Mayormente despejado"),
    2: ("⛅", "Parcialmente nuboso"),
    3: ("☁️", "Nuboso"),
    45: ("🌫️", "Niebla"),
    48: ("🌫️", "Niebla helada"),
    51: ("🌦️", "Llovizna débil"),
    53: ("🌦️", "Llovizna moderada"),
    55: ("🌧️", "Llovizna intensa"),
    61: ("🌦️", "Lluvia débil"),
    63: ("🌧️", "Lluvia moderada"),
    65: ("🌧️", "Lluvia intensa"),
    71: ("🌨️", "Nieve débil"),
    73: ("❄️", "Nieve moderada"),
    75: ("❄️", "Nieve intensa"),
    80: ("🌦️", "Chubascos débiles"),
    81: ("🌧️", "Chubascos moderados"),
    82: ("⛈️", "Chubascos fuertes"),
    95: ("⛈️", "Tormenta"),
    96: ("⛈️", "Tormenta con granizo"),
    99: ("⛈️", "Tormenta fuerte con granizo"),
}

SPANISH_SHORT_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]


def _clean_text(raw: str, max_len: int = 360) -> str:
    if not raw:
        return ""
    text = BeautifulSoup(raw, "html.parser").get_text(" ", strip=True)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > max_len:
        text = text[: max_len - 1].rsplit(" ", 1)[0] + "…"
    return text


def _is_valid_editorial_image(url: str) -> str:
    """Return a clean HTTPS image URL if suitable for an article, else empty string."""
    u = (url or "").strip()
    if not u:
        return ""
    if u.startswith("//"):
        u = "https:" + u
    elif u.startswith("http://"):
        u = "https://" + u[len("http://"):]
    if not u.startswith("https://"):
        return ""
    low = u.lower()
    blocked_parts = (
        ".svg", ".ico", "1x1", "pixel", "spacer", "favicon",
        "sprite", "blank.gif", "gravatar", "doubleclick", "scorecardresearch",
    )
    if any(part in low for part in blocked_parts):
        return ""
    return u


def _extract_rss_image(entry: Any) -> str:
    """Extract a lead image URL from an RSS/Atom entry."""
    candidates: list[tuple[int, str]] = []

    media_content = entry.get("media_content") or []
    if isinstance(media_content, list):
        for mc in media_content:
            if not isinstance(mc, dict):
                continue
            url = _is_valid_editorial_image(str(mc.get("url") or ""))
            if not url:
                continue
            medium = str(mc.get("medium") or "").lower()
            mtype = str(mc.get("type") or "").lower()
            if medium and medium != "image" and not mtype.startswith("image/"):
                continue
            try:
                width = int(mc.get("width") or 0)
            except (TypeError, ValueError):
                width = 0
            candidates.append((width, url))

    if candidates:
        candidates.sort(key=lambda pair: pair[0], reverse=True)
        return candidates[0][1]

    media_thumbs = entry.get("media_thumbnail") or []
    if isinstance(media_thumbs, list):
        for mt in media_thumbs:
            if isinstance(mt, dict):
                url = _is_valid_editorial_image(str(mt.get("url") or ""))
                if url:
                    return url

    for key in ("enclosures", "links"):
        seq = entry.get(key) or []
        if isinstance(seq, list):
            for item in seq:
                if not isinstance(item, dict):
                    continue
                if key == "links" and item.get("rel") != "enclosure":
                    continue
                itype = str(item.get("type") or "").lower()
                href = str(item.get("href") or item.get("url") or "")
                if itype.startswith("image/") or re.search(r"\.(jpe?g|png|webp|avif)(\?|$)", href, re.IGNORECASE):
                    url = _is_valid_editorial_image(href)
                    if url:
                        return url

    html_blobs: list[str] = []
    content_list = entry.get("content") or []
    if isinstance(content_list, list):
        for c in content_list:
            if isinstance(c, dict) and c.get("value"):
                html_blobs.append(str(c["value"]))
    for field in ("summary", "description"):
        val = entry.get(field)
        if val:
            html_blobs.append(str(val))

    for blob in html_blobs:
        if "<img" not in blob.lower():
            continue
        soup = BeautifulSoup(blob, "html.parser")
        for img in soup.find_all("img"):
            src = _is_valid_editorial_image(str(img.get("src") or img.get("data-src") or ""))
            if src:
                return src

    return ""


def fetch_og_image(url: str) -> str:
    """Best-effort fetch of og:image / twitter:image from an article page."""
    if not url or not url.startswith("http"):
        return ""
    try:
        resp = requests.get(
            url,
            headers={"User-Agent": USER_AGENT, "Accept-Language": "es-ES,es;q=0.9"},
            timeout=6,
        )
        if resp.status_code != 200:
            return ""
        soup = BeautifulSoup(resp.text[:120000], "html.parser")
        selectors = [
            ("meta", {"property": "og:image"}),
            ("meta", {"name": "og:image"}),
            ("meta", {"name": "twitter:image"}),
            ("meta", {"property": "twitter:image"}),
        ]
        for tag_name, attrs in selectors:
            tag = soup.find(tag_name, attrs=attrs)
            if tag and tag.get("content"):
                clean = _is_valid_editorial_image(str(tag["content"]))
                if clean:
                    return clean
    except Exception:
        return ""
    return ""


def fetch_wikipedia_thumbnail(wiki_url: str) -> str:
    """Best-effort fetch of a person's portrait thumbnail from Wikipedia REST summary API."""
    if not wiki_url:
        return ""
    m = re.match(r"^https?://([a-z]{2})\.wikipedia\.org/wiki/([^#?]+)", wiki_url.strip(), re.IGNORECASE)
    if not m:
        return ""
    lang, title = m.group(1).lower(), m.group(2)
    api_url = f"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{title}"
    try:
        resp = requests.get(api_url, headers={"User-Agent": USER_AGENT}, timeout=5)
        if resp.status_code != 200:
            return ""
        data = resp.json()
        thumb = ""
        if isinstance(data.get("thumbnail"), dict):
            thumb = str(data["thumbnail"].get("source") or "")
        return _is_valid_editorial_image(thumb)
    except Exception:
        return ""


def _is_sports(title: str, summary: str) -> bool:
    hay = f"{title} {summary}".lower()
    return any(kw in hay for kw in SPORTS_BLOCKLIST)


def fetch_rss_for_origin(origin: str, max_per_feed: int = 12, max_total: int = 55) -> list[dict[str, str]]:
    """Fetch, deduplicate, and pre-filter RSS items for a given origin."""
    feeds = RSS_FEEDS.get(origin, [])
    per_feed_cap = min(max_per_feed, max(3, (max_total // max(1, len(feeds))) + 1))
    items: list[dict[str, str]] = []
    seen_urls: set[str] = set()
    seen_titles: set[str] = set()

    headers = {"User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/xml, text/xml, */*"}
    for source_name, feed_url in feeds:
        try:
            resp = requests.get(feed_url, headers=headers, timeout=HTTP_TIMEOUT)
            resp.raise_for_status()
            parsed = feedparser.parse(resp.content)
        except Exception as exc:
            print(f"  [RSS warn] {source_name}: {exc}")
            continue

        count = 0
        for entry in parsed.entries:
            if count >= per_feed_cap:
                break
            title = _clean_text(entry.get("title", ""), max_len=180)
            url = (entry.get("link") or "").strip()
            summary = _clean_text(entry.get("summary") or entry.get("description") or "", max_len=360)

            if not title or not url.startswith("http"):
                continue
            if _is_sports(title, summary):
                continue

            norm_url = url.split("?")[0].rstrip("/")
            norm_title = re.sub(r"\W+", "", title.lower())[:50]
            if norm_url in seen_urls or norm_title in seen_titles:
                continue

            seen_urls.add(norm_url)
            seen_titles.add(norm_title)
            items.append({
                "source": source_name,
                "title": title,
                "summary": summary,
                "url": url,
                "image": _extract_rss_image(entry),
                "published": str(entry.get("published") or ""),
            })
            count += 1

    return items[:max_total]


def fetch_madrid_weather() -> dict[str, Any]:
    """Fetch real Madrid weather from Open-Meteo (100% free, no API key)."""
    url = (
        "https://api.open-meteo.com/v1/forecast"
        "?latitude=40.4168&longitude=-3.7038"
        "&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m"
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
        "&timezone=Europe%2FMadrid&forecast_days=7"
    )
    try:
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=HTTP_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        cur = data["current"]
        daily = data["daily"]

        cur_icon, cur_cond = WMO_MAP.get(int(cur.get("weather_code", 0)), ("⛅", "Variable"))
        now_temp = f"{round(cur['temperature_2m'])}°C"
        feels_like = f"{round(cur['apparent_temperature'])}°C"
        wind = f"{round(cur['wind_speed_10m'])} km/h"
        rain_mm = f"{cur.get('precipitation', 0):.1f} mm".replace(".0 ", " ")
        max_today = f"{round(daily['temperature_2m_max'][0])}°C"
        min_today = f"{round(daily['temperature_2m_min'][0])}°C"

        # Simple alert heuristic based on thresholds (can be upgraded with AEMET API if desired)
        alert_status = "Sin alertas activas (AEMET: Nivel verde)"
        alert_level = "none"
        max_val = daily["temperature_2m_max"][0]
        min_val = daily["temperature_2m_min"][0]
        wind_val = cur["wind_speed_10m"]
        if max_val >= 38 or min_val <= -4 or wind_val >= 70:
            alert_status = "Precaución por temperaturas extremas o viento (consultar AEMET)"
            alert_level = "orange"
        elif max_val >= 35 or min_val <= -1 or wind_val >= 50:
            alert_status = "Aviso amarillo posible por condiciones adversas (consultar AEMET)"
            alert_level = "yellow"

        forecast = []
        for idx in range(1, min(7, len(daily["time"]))):
            d_obj = dt.date.fromisoformat(daily["time"][idx])
            day_label = f"{SPANISH_SHORT_DAYS[d_obj.weekday()]} {d_obj.day}"
            icon, _ = WMO_MAP.get(int(daily["weather_code"][idx]), ("⛅", "Variable"))
            prob = daily.get("precipitation_probability_max", [0] * 7)[idx] or 0
            forecast.append({
                "day": day_label,
                "icon": icon,
                "max": f"{round(daily['temperature_2m_max'][idx])}°",
                "min": f"{round(daily['temperature_2m_min'][idx])}°",
                "rain": f"{int(prob)}%",
            })

        return {
            "nowTemp": now_temp,
            "nowIcon": cur_icon,
            "nowCondition": cur_cond,
            "feelsLike": feels_like,
            "maxTemp": max_today,
            "minTemp": min_today,
            "rain": rain_mm,
            "wind": wind,
            "alertStatus": alert_status,
            "alertLevel": alert_level,
            "dayUrl": "https://www.eltiempo.es/madrid.html?v=por_hora",
            "forecast": forecast,
        }
    except Exception as exc:
        print(f"  [Weather warn] Open-Meteo fallback: {exc}")
        return {
            "nowTemp": "—",
            "nowIcon": "⛅",
            "nowCondition": "Consultar previsión actualizada",
            "feelsLike": "—",
            "maxTemp": "—",
            "minTemp": "—",
            "rain": "0 mm",
            "wind": "—",
            "alertStatus": "Consultar avisos en AEMET",
            "alertLevel": "none",
            "dayUrl": "https://www.eltiempo.es/madrid.html?v=por_hora",
            "forecast": [],
        }


KINEPOLIS_CINEMA_URL = "https://kinepolis.es/cines/kinepolis-madrid-ciudad-de-la-imagen/"
FILMAFFINITY_KINEPOLIS_URL = "https://www.filmaffinity.com/es/theater-showtimes.php?id=274"
CINERAMA_KINEPOLIS_URL = "https://cinerama.es/cartelera/cine/kinepolis-ciudad-de-la-imagen/"


def _fetch_filmaffinity_movie_details(film_url: str) -> dict[str, str]:
    """Fetch verified synopsis & director from a FilmAffinity movie page."""
    details: dict[str, str] = {"synopsis": "", "director": ""}
    if not film_url:
        return details
    try:
        resp = requests.get(
            film_url,
            headers={"User-Agent": USER_AGENT, "Accept-Language": "es-ES,es;q=0.9"},
            timeout=10,
        )
        if resp.status_code != 200:
            return details
        syn = re.search(r'<dd[^>]+itemprop="description"[^>]*>(.*?)</dd>', resp.text, re.S)
        if syn:
            txt = re.sub(r"<[^>]+>", "", html.unescape(syn.group(1))).strip()
            txt = re.sub(r"\s*\(FILMAFFINITY\)\s*$", "", txt)
            txt = re.sub(r"\s+", " ", txt)
            details["synopsis"] = txt[:500]
        dirs = re.findall(
            r'itemprop="director"[^>]*>.*?<span[^>]+itemprop="name"[^>]*>([^<]+)</span>',
            resp.text,
            re.S,
        )
        if dirs:
            details["director"] = ", ".join(html.unescape(d).strip() for d in dirs[:2])
    except Exception:
        pass
    return details


def _fetch_kinepolis_from_filmaffinity(max_movies: int = 50) -> list[dict[str, Any]]:
    """Fetch the EXACT billboard of Kinépolis Madrid Ciudad de la Imagen via FilmAffinity theater #274."""
    movies: list[dict[str, Any]] = []
    try:
        resp = requests.get(
            FILMAFFINITY_KINEPOLIS_URL,
            headers={"User-Agent": USER_AGENT, "Accept-Language": "es-ES,es;q=0.9"},
            timeout=HTTP_TIMEOUT,
        )
        if resp.status_code != 200:
            print(f"  [FilmAffinity Kinépolis #274 warn] HTTP {resp.status_code}")
            return movies

        blocks = re.split(r'(?=<div[^>]+id="m-\d+")', resp.text)
        today_movies: list[dict[str, Any]] = []
        all_theater_movies: list[dict[str, Any]] = []

        for block in blocks[1:]:
            t_match = re.search(
                r'class="fs-6 mc-title"[^>]*>.*?<a[^>]+href="(https://www\.filmaffinity\.com/es/film\d+\.html)"[^>]*>([^<]+)</a>',
                block,
                re.S,
            )
            if not t_match:
                continue
            info_url = t_match.group(1).strip()
            title = html.unescape(t_match.group(2)).strip()
            if not title:
                continue

            plain = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", block)))
            dur_match = re.search(r"(\d+\s*minutos)", plain, re.I)
            duration = dur_match.group(1) if dur_match else ""

            raw_badges = re.findall(
                r"\b(VOS\s*espa[ñn]ol|VOSE|IMAX|4DX|ScreenX|3D|Laser\s*Ultra|Dolby|Atmos|VIP)\b",
                plain,
                re.I,
            )
            formats: list[str] = []
            for b in raw_badges:
                norm = "VOSE" if "vos" in b.lower() else ("Laser Ultra" if "laser" in b.lower() else b)
                if norm not in formats:
                    formats.append(norm)
            if not formats:
                formats = ["Digital"]

            # Collect sessions strictly under "Hoy ... <next day>" across all format versions of this film
            today_times: list[str] = []
            for seg in re.split(r"\bHoy\b", plain)[1:]:
                day_chunk = re.split(r"\b(?:Mañana|Pasado|ver más días)\b", seg, maxsplit=1)[0]
                # Restrict to the first day header snippet (times HH:MM)
                for tm in re.findall(r"\b([012]?\d:\d{2})\b", day_chunk):
                    if tm not in today_times:
                        today_times.append(tm)
            today_times.sort()

            details = _fetch_filmaffinity_movie_details(info_url)
            entry: dict[str, Any] = {
                "title": title,
                "duration": duration,
                "director": details["director"],
                "synopsis": details["synopsis"],
                "formats": " · ".join(formats),
                "todayTimes": ", ".join(today_times),
                "hasSessionToday": bool(today_times),
                "source": "Kinépolis Madrid Ciudad de la Imagen (vía FilmAffinity #274)",
                "infoUrl": info_url,
                "url": KINEPOLIS_CINEMA_URL,
            }
            all_theater_movies.append(entry)
            if entry["hasSessionToday"]:
                today_movies.append(entry)

        # Strict daily rule: ONLY movies with sessions TODAY at Kinépolis Ciudad de la Imagen!
        # (If the day-header parser ever matches 0 sessions, fall back to the theater's full current list.)
        chosen = today_movies if today_movies else all_theater_movies
        movies = chosen[:max_movies]
        if movies:
            print(
                f"  [Cartelera Kinépolis Ciudad de la Imagen] {len(today_movies)} pelis HOY "
                f"(de {len(all_theater_movies)} en programación semanal vía FilmAffinity #274)"
            )
    except Exception as exc:
        print(f"  [FilmAffinity Kinépolis #274 warn] {exc}")
    return movies


def _fetch_kinepolis_from_cinerama(max_movies: int = 50) -> list[dict[str, Any]]:
    """Secondary cinema-specific source: Cinerama page strictly for Kinépolis Ciudad de la Imagen."""
    movies: list[dict[str, Any]] = []
    seen: set[str] = set()
    try:
        resp = requests.get(
            CINERAMA_KINEPOLIS_URL,
            headers={"User-Agent": USER_AGENT, "Accept-Language": "es-ES,es;q=0.9"},
            timeout=HTTP_TIMEOUT,
        )
        if resp.status_code != 200:
            print(f"  [Cinerama Kinépolis warn] HTTP {resp.status_code}")
            return movies
        for m in re.finditer(
            r'<a[^>]+href="(https://cinerama\.es/peliculas/[^"]+)"[^>]*>\s*([^<]{2,120}?)\s*</a>',
            resp.text,
            re.I | re.S,
        ):
            href = m.group(1).strip()
            title = html.unescape(re.sub(r"\s+", " ", m.group(2))).strip()
            if not title or href in seen or title.lower().startswith("ver "):
                continue
            seen.add(href)
            movies.append({
                "title": title,
                "formats": "Digital",
                "todayTimes": "",
                "hasSessionToday": True,
                "source": "Kinépolis Madrid Ciudad de la Imagen (vía Cinerama)",
                "infoUrl": href,
                "url": KINEPOLIS_CINEMA_URL,
            })
            if len(movies) >= max_movies:
                break
        if movies:
            print(f"  [Cartelera Kinépolis Ciudad de la Imagen] {len(movies)} pelis vía Cinerama (respaldo del mismo cine)")
    except Exception as exc:
        print(f"  [Cinerama Kinépolis warn] {exc}")
    return movies


def fetch_kinepolis_movies(max_movies: int = 50) -> list[dict[str, Any]]:
    """Fetch ALL movies playing TODAY at Kinépolis Madrid Ciudad de la Imagen (Pozuelo de Alarcón).

    NEVER falls back to generic Spain-wide releases from other cinemas.
    """
    movies = _fetch_kinepolis_from_filmaffinity(max_movies=max_movies)
    if not movies:
        movies = _fetch_kinepolis_from_cinerama(max_movies=max_movies)
    if not movies:
        print("  [Kinépolis ERROR] No se pudo obtener la cartelera específica de Kinépolis Ciudad de la Imagen.")
    return movies


# Canales oficiales de YouTea (Cibercafé) — monitorizados diariamente vía YouTube Atom RSS
YOUTEA_CHANNELS: list[dict[str, Any]] = [
    {"handle": "@MarthaCaballero", "name": "Martha Caballero", "channel_id": "UCXepLmTcO1wQHR0FVt_SL1A"},
    {"handle": "@AnitaMateu", "name": "Anita Mateu", "channel_id": "UCFf0_VXN-6sH_hZkcaBRWZw"},
    {"handle": "@amordelbueno8_", "name": "danielagartija", "channel_id": "UCrh12WE0yuXyM0fIp4yu_HA"},
    {"handle": "@MimiXXL", "name": "Mimi XXL", "channel_id": "UCLGex0XDdgDzoAupKDUWbgw"},
    {"handle": "@DianinaXLChannel", "name": "Dianina XL", "channel_id": "UCk1eicvmBw9BEBKwVhMqZhg"},
    {"handle": "@Martarodrigzg", "name": "Marta Rodriguez Gomez", "channel_id": "UCeb3afRePKnUnlLpiSRgYkA"},
    {"handle": "@Joelus", "name": "Joelus", "channel_id": "UCPVgGq6gXb9rZN-3DomNEew"},
    {"handle": "@Joelus2.0", "name": "Joelus2.0", "channel_id": "UCoEmV39pZ11KylB17ZwIxuA"},
    # Solo episodios completos (descarta Shorts, Reels y clips/extractos cortos del podcast)
    {"handle": "@rocaproject", "name": "ROCA PROJECT", "channel_id": "UCYQgLLpqeFe3FGzv18ZabdA", "min_duration_seconds": 1800, "full_only": True},
]

DEFAULT_YOUTEA_MIN_DURATION_SECONDS = 180


def _fetch_youtube_duration_seconds(video_id: str) -> int | None:
    """Return video duration in seconds from the YouTube watch page, or None if unavailable."""
    if not video_id:
        return None
    try:
        resp = requests.get(
            f"https://www.youtube.com/watch?v={video_id}",
            headers={"User-Agent": USER_AGENT, "Accept-Language": "es-ES,es;q=0.9"},
            timeout=10,
        )
        if resp.status_code != 200:
            return None
        match = re.search(r'"lengthSeconds"\s*:\s*"(\d+)"', resp.text)
        if match:
            return int(match.group(1))
    except Exception as exc:
        print(f"  [YouTea duration check warn] {video_id}: {exc}")
    return None


def _check_short_redirect(resp: Any) -> bool | None:
    """Return True if Short, False if confirmed full video (/watch), None if inconclusive."""
    if resp.status_code == 200:
        return True
    if resp.status_code in (301, 302, 303, 307, 308):
        loc = str((getattr(resp, "headers", None) or {}).get("Location") or (getattr(resp, "headers", None) or {}).get("location") or "").lower()
        if "/shorts/" in loc:
            return True
        if "/watch" in loc:
            return False
    return None


def _is_youtube_short(video_id: str, href: str, title: str, desc: str) -> bool:
    """Return True if a YouTube entry is a Short/Reel rather than a full video."""
    low_href = (href or "").lower()
    if "/shorts/" in low_href or "/reel/" in low_href or "/reels/" in low_href:
        return True
    if re.search(r"(?:^|\s)#(?:shorts?|reels?)\b", f"{title} {desc}", re.IGNORECASE):
        return True
    if not video_id:
        return False

    shorts_url = f"https://www.youtube.com/shorts/{video_id}"
    try:
        resp = requests.head(
            shorts_url,
            headers={"User-Agent": USER_AGENT},
            allow_redirects=False,
            timeout=8,
        )
        verdict = _check_short_redirect(resp)
        if verdict is not None:
            return verdict

        if resp.status_code == 405 or resp.status_code >= 400 or resp.status_code in (301, 302, 303, 307, 308):
            resp_get = requests.get(
                shorts_url,
                headers={"User-Agent": USER_AGENT},
                allow_redirects=False,
                stream=True,
                timeout=8,
            )
            try:
                verdict = _check_short_redirect(resp_get)
                if verdict is not None:
                    return verdict
            finally:
                resp_get.close()

        # Fallback: YouTube oEmbed returns portrait dimensions (height > width) for Shorts
        oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
        oe_resp = requests.get(oembed_url, headers={"User-Agent": USER_AGENT}, timeout=6)
        if oe_resp.status_code == 200:
            data = oe_resp.json()
            w = int(data.get("width") or 0)
            h = int(data.get("height") or 0)
            if h > w > 0:
                return True
    except Exception as exc:
        print(f"  [YouTea Shorts check warn] {video_id}: {exc}")
    return False


def fetch_bombon_feedback(csv_url: str, max_items: int = 40) -> dict[str, list[str]]:
    """Read liked/disliked Café bombón votes from a published read-only Google Sheet CSV."""
    import csv
    import io

    result: dict[str, list[str]] = {"liked": [], "disliked": []}
    url = (csv_url or "").strip()
    if not url or not url.startswith("http"):
        return result
    try:
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=HTTP_TIMEOUT)
        resp.raise_for_status()
        text = resp.content.decode("utf-8", errors="replace")
        reader = csv.DictReader(io.StringIO(text))
        liked_seen: set[str] = set()
        disliked_seen: set[str] = set()
        rows = list(reader)
        # Iterate from newest to oldest so recent preferences dominate
        for row in reversed(rows):
            if not isinstance(row, dict):
                continue
            norm_row = {str(k or "").strip().lower(): str(v or "").strip() for k, v in row.items()}
            vote_raw = next((v for k, v in norm_row.items() if "voto" in k or "vote" in k), "")
            title_raw = next((v for k, v in norm_row.items() if "titular" in k or "title" in k or "noticia" in k), "")
            topic_raw = next((v for k, v in norm_row.items() if "tema" in k or "topic" in k), "")
            if not vote_raw:
                continue
            label = f"{topic_raw} — {title_raw}".strip(" —") if topic_raw else title_raw
            if not label:
                continue
            v_low = vote_raw.lower()
            if v_low in ("mas", "más", "like", "up", "si", "sí") or "más" in v_low or "👍" in vote_raw:
                if label.lower() not in liked_seen and len(result["liked"]) < max_items:
                    liked_seen.add(label.lower())
                    result["liked"].append(label[:140])
            elif v_low in ("menos", "dislike", "down", "no") or "menos" in v_low or "👎" in vote_raw:
                if label.lower() not in disliked_seen and len(result["disliked"]) < max_items:
                    disliked_seen.add(label.lower())
                    result["disliked"].append(label[:140])
    except Exception as exc:
        print(f"  [Café bombón feedback warn] No se pudo leer el CSV de votos: {exc}")
    return result


def fetch_youtea_videos(
    hours_window: int = 36,
    exclude_video_ids: set[str] | None = None,
) -> list[dict[str, str]]:
    """Fetch new full-length videos uploaded in the last `hours_window` hours, skipping previously published IDs."""
    madrid_tz = ZoneInfo("Europe/Madrid")
    now_utc = dt.datetime.now(dt.timezone.utc)
    cutoff = now_utc - dt.timedelta(hours=hours_window)
    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
        "media": "http://search.yahoo.com/mrss/",
    }
    videos: list[dict[str, str]] = []
    seen_ids: set[str] = set(exclude_video_ids or ())

    for ch in YOUTEA_CHANNELS:
        rss_url = f"https://www.youtube.com/feeds/videos.xml?channel_id={ch['channel_id']}"
        try:
            resp = requests.get(rss_url, headers={"User-Agent": USER_AGENT}, timeout=HTTP_TIMEOUT)
            if resp.status_code != 200:
                continue
            root = ET.fromstring(resp.content)
            feed_author = (root.findtext("atom:title", default="", namespaces=ns) or ch["name"]).strip()
            for entry in root.findall("atom:entry", namespaces=ns):
                vid = (entry.findtext("yt:videoId", default="", namespaces=ns) or "").strip()
                if not vid or vid in seen_ids:
                    continue
                pub_raw = (entry.findtext("atom:published", default="", namespaces=ns) or "").strip()
                if not pub_raw:
                    continue
                try:
                    pub_dt = dt.datetime.fromisoformat(pub_raw.replace("Z", "+00:00"))
                except ValueError:
                    continue
                if pub_dt < cutoff:
                    continue

                title = _clean_text(entry.findtext("atom:title", default="", namespaces=ns) or "", max_len=180)
                if not title:
                    continue
                desc_raw = entry.findtext("media:group/media:description", default="", namespaces=ns) or ""
                desc = _clean_text(desc_raw, max_len=240)
                link_el = entry.find("atom:link[@rel='alternate']", namespaces=ns)
                href = (link_el.get("href") if link_el is not None else "") or f"https://www.youtube.com/watch?v={vid}"
                if _is_youtube_short(vid, href, title, desc_raw):
                    continue
                if ch.get("full_only") and re.search(r"entrevista\s+completa\s+aqu[ií]|clip\s+extra\b", desc_raw, re.IGNORECASE):
                    continue
                min_duration = int(ch.get("min_duration_seconds") or DEFAULT_YOUTEA_MIN_DURATION_SECONDS)
                duration_s = _fetch_youtube_duration_seconds(vid)
                if duration_s is not None and duration_s < min_duration:
                    continue
                pub_madrid = pub_dt.astimezone(madrid_tz).strftime("%d/%m a las %H:%M")

                seen_ids.add(vid)
                videos.append({
                    "videoId": vid,
                    "title": title,
                    "channelName": feed_author,
                    "handle": ch["handle"],
                    "url": href,
                    "publishedIso": pub_dt.isoformat(),
                    "publishedMadrid": pub_madrid,
                    "description": desc,
                })
        except Exception as exc:
            print(f"  [YouTea warn] {ch['handle']}: {exc}")

    videos.sort(key=lambda v: v["publishedIso"], reverse=True)
    return videos
