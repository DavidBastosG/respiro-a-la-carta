"""Free data ingestion: Open-Meteo Madrid weather + curated RSS feeds + Madrid leisure."""
from __future__ import annotations

import datetime as dt
import html
import re
from typing import Any
from urllib.parse import urlparse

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
        ("20minutos Gente", "https://www.20minutos.es/rss/gente/"),
    ],
    "especialidad": [
        ("Madrid Secreto", "https://madridsecreto.co/feed/"),
        ("Espinof Cine", "https://www.espinof.com/categoria/estrenos/rss2.xml"),
        ("Teatro Madrid", "https://teatromadrid.com/feed/"),
    ],
}

# Sports keywords to pre-filter out before sending to Gemini
SPORTS_BLOCKLIST = (
    "fútbol", "futbol", "real madrid", "barcelona fc", "fc barcelona", "atlético de madrid",
    "atletico de madrid", "champions league", "laliga", "la liga", "liga ea sports",
    "copa del rey", "baloncesto", "nba", "euroliga", "tenis", "roland garros", "wimbledon",
    "alcaraz", "nadal", "fórmula 1", "formula 1", "motogp", "ciclismo", "vuelta a españa",
    "tour de francia", "celta de vigo", "deportivo de la coruña", "goleada", "fichaje",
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


def fetch_kinepolis_movies(max_movies: int = 16) -> list[dict[str, str]]:
    """Best-effort scrape of current movies at Kinépolis Madrid Ciudad de la Imagen."""
    url = "https://kinepolis.es/cines/kinepolis-madrid-ciudad-de-la-imagen/"
    movies: list[dict[str, str]] = []
    seen: set[str] = set()
    try:
        resp = requests.get(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                "Accept-Language": "es-ES,es;q=0.9",
            },
            timeout=HTTP_TIMEOUT,
        )
        if resp.status_code == 200:
            soup = BeautifulSoup(resp.text, "html.parser")
            for a in soup.select('a[href*="/peliculas/"]'):
                href = (a.get("href") or "").strip()
                title = _clean_text(a.get_text(" ", strip=True), max_len=120)
                if not title or len(title) < 2:
                    continue
                if href.startswith("/"):
                    href = "https://kinepolis.es" + href
                parsed = urlparse(href)
                if not parsed.path.startswith("/peliculas/") or parsed.path.rstrip("/") == "/peliculas":
                    continue
                key = href.split("?")[0].rstrip("/")
                if key in seen:
                    continue
                seen.add(key)
                movies.append({"title": title, "url": key})
                if len(movies) >= max_movies:
                    break
    except Exception as exc:
        print(f"  [Kinépolis warn] {exc}")
    return movies
