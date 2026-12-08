"""Daily hybrid generator for RESPIRO A LA CARTA (100% free tier compatible)."""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from prompts import (
    build_especialidad_prompt,
    build_keys_and_charts_prompt,
    build_origin_prompt,
    format_spanish_date,
    get_season_info,
)
from qa_validator import sanitize_and_validate
from sources import fetch_kinepolis_movies, fetch_madrid_weather, fetch_rss_for_origin

MADRID_TZ = ZoneInfo("Europe/Madrid")
DEFAULT_MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite"]


def _extract_json(text: str) -> dict[str, Any]:
    raw = text.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    return json.loads(raw)


def call_gemini_json(client: Any, prompt: str, models: list[str], label: str) -> dict[str, Any]:
    """Call Gemini API expecting strict JSON, with model fallback and polite retry."""
    from google.genai import types

    last_err: Exception | None = None
    for model_name in models:
        for attempt in range(1, 4):
            try:
                print(f"  [Gemini] {label} -> {model_name} (intento {attempt})")
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.4,
                    ),
                )
                return _extract_json(resp.text)
            except Exception as exc:
                last_err = exc
                err_str = str(exc)
                print(f"  [Gemini warn] {label} ({model_name}): {err_str[:180]}")
                # Rate limit or transient error: wait and retry
                if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "503" in err_str:
                    time.sleep(15 * attempt)
                elif "404" in err_str or "NOT_FOUND" in err_str:
                    break  # Try next model
                else:
                    time.sleep(5 * attempt)
    raise RuntimeError(f"Failed Gemini call for '{label}': {last_err}")


def load_previous_especialidad(out_dir: Path) -> list[dict[str, Any]] | None:
    latest_path = out_dir / "latest.json"
    if not latest_path.exists():
        return None
    try:
        prev = json.loads(latest_path.read_text(encoding="utf-8"))
        esp = prev.get("especialidad")
        if isinstance(esp, list) and len(esp) >= 12:
            return esp
    except Exception:
        return None
    return None


def update_archive_and_index(
    out_dir: Path,
    date_iso: str,
    edition: dict[str, Any],
    retention_days: int = 90,
) -> None:
    archive_dir = out_dir / "archive"
    archive_dir.mkdir(parents=True, exist_ok=True)

    edition_text = json.dumps(edition, ensure_ascii=False, indent=2)
    (archive_dir / f"{date_iso}.json").write_text(edition_text, encoding="utf-8")
    (out_dir / "latest.json").write_text(edition_text, encoding="utf-8")

    # Prune old archive files beyond retention_days
    cutoff = dt.date.fromisoformat(date_iso) - dt.timedelta(days=retention_days)
    editions_list: list[dict[str, str]] = []
    for fpath in sorted(archive_dir.glob("*.json"), reverse=True):
        stem = fpath.stem
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", stem):
            continue
        fdate = dt.date.fromisoformat(stem)
        if fdate < cutoff:
            fpath.unlink(missing_ok=True)
            continue
        try:
            meta = json.loads(fpath.read_text(encoding="utf-8")).get("meta", {})
            date_full = meta.get("dateFull", stem)
        except Exception:
            date_full = stem
        editions_list.append({
            "date": stem,
            "dateFull": date_full,
            "file": f"data/archive/{stem}.json",
        })

    index_obj = {
        "updatedAt": dt.datetime.now(MADRID_TZ).isoformat(timespec="seconds"),
        "editions": editions_list,
    }
    (out_dir / "index.json").write_text(
        json.dumps(index_obj, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate daily RESPIRO A LA CARTA JSON edition.")
    parser.add_argument("--out-dir", type=Path, default=Path("public/data"))
    parser.add_argument("--date", type=str, default=None, help="Override date YYYY-MM-DD")
    parser.add_argument("--force-especialidad", action="store_true", help="Force refreshing Kinépolis/ocio")
    parser.add_argument("--retention-days", type=int, default=90)
    parser.add_argument("--dry-run-sources", action="store_true", help="Test RSS + weather + Kinépolis without calling Gemini")
    args = parser.parse_args()

    today = dt.date.fromisoformat(args.date) if args.date else dt.datetime.now(MADRID_TZ).date()
    date_iso = today.isoformat()
    date_full = format_spanish_date(today)
    season_icon, season_label = get_season_info(today)
    is_thursday = today.weekday() == 3

    print(f"=== RESPIRO A LA CARTA · Generador diario ({date_full}) ===")

    # 1. Gather free sources (Open-Meteo + RSS + Kinépolis)
    print("[1/4] Recopilando el tiempo de Madrid (Open-Meteo) y feeds RSS...")
    madrid_weather = fetch_madrid_weather()
    rss_by_origin = {
        origin: fetch_rss_for_origin(origin)
        for origin in ("km0", "origen", "nacional", "importacion")
    }
    for origin, items in rss_by_origin.items():
        print(f"  - {origin}: {len(items)} artículos RSS válidos")

    prev_esp = load_previous_especialidad(args.out_dir)
    need_especialidad = args.force_especialidad or is_thursday or prev_esp is None
    kinepolis_movies: list[dict[str, str]] = []
    leisure_items: list[dict[str, str]] = []
    if need_especialidad:
        kinepolis_movies = fetch_kinepolis_movies()
        leisure_items = fetch_rss_for_origin("especialidad", max_per_feed=10, max_total=30)
        print(f"  - especialidad: {len(kinepolis_movies)} pelis Kinépolis, {len(leisure_items)} planes RSS")
    else:
        print(f"  - especialidad: reutilizando cartelera vigente ({len(prev_esp or [])} tarjetas; refresco completo los jueves)")

    if args.dry_run_sources:
        print("[DRY RUN] Fuentes recopiladas correctamente. Tiempo Madrid:", madrid_weather["nowTemp"], madrid_weather["nowCondition"])
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("ERROR: Falta la variable de entorno GEMINI_API_KEY.", file=sys.stderr)
        return 1

    from google import genai

    client = genai.Client(api_key=api_key)
    env_model = os.environ.get("GEMINI_MODEL", "").strip()
    models = [env_model] + [m for m in DEFAULT_MODELS if m != env_model] if env_model else DEFAULT_MODELS

    # 2. Generate each origin in a focused, small Gemini call (avoids truncation & respects free tier)
    print("[2/4] Redactando bloques editoriales por origen...")
    all_news: list[dict[str, Any]] = []
    for origin in ("km0", "origen", "nacional", "importacion"):
        prompt = build_origin_prompt(
            origin=origin,
            date_full=date_full,
            weekday=today.weekday(),
            rss_items=rss_by_origin[origin],
            madrid_weather=madrid_weather if origin == "km0" else None,
        )
        res = call_gemini_json(client, prompt, models, label=f"origin:{origin}")
        block_news = res.get("news", [])
        if origin == "km0":
            # Inject exact Open-Meteo madridWeather object into cafe-tiempo card
            weather_attached = False
            for item in block_news:
                if item.get("tag") == "cafe-tiempo":
                    item["madridWeather"] = madrid_weather
                    item["sources"] = [{"name": "eltiempo.es — Madrid por horas", "url": madrid_weather["dayUrl"]}]
                    weather_attached = True
                    break
            if not weather_attached:
                block_news.append({
                    "id": "km0-tiempo",
                    "origin": "km0",
                    "tag": "cafe-tiempo",
                    "madridWeather": madrid_weather,
                    "shortTitle": f"El tiempo en Madrid hoy: {madrid_weather['nowCondition']} ({madrid_weather['minTemp']} / {madrid_weather['maxTemp']})",
                    "shortSummary": f"Temperatura actual de {madrid_weather['nowTemp']}, viento de {madrid_weather['wind']} y {madrid_weather['alertStatus'].lower()}.",
                    "longTitle": f"Previsión del tiempo en Madrid hoy ({date_full})",
                    "longLead": f"Jornada con {madrid_weather['nowCondition'].lower()} y temperaturas entre {madrid_weather['minTemp']} y {madrid_weather['maxTemp']}.",
                    "longParagraphs": [
                        f"Madrid amanece con {madrid_weather['nowTemp']} (sensación térmica de {madrid_weather['feelsLike']}) y viento de {madrid_weather['wind']}. {madrid_weather['alertStatus']}."
                    ],
                    "moreContext": None,
                    "sources": [{"name": "eltiempo.es — Madrid por horas", "url": madrid_weather["dayUrl"]}],
                })
        all_news.extend(block_news)
        time.sleep(5)  # Polite spacing for Gemini Free Tier RPM

    # 3. Especialidad de la casa
    if need_especialidad:
        esp_prompt = build_especialidad_prompt(
            date_full=date_full,
            season_icon=season_icon,
            season_label=season_label,
            kinepolis_movies=kinepolis_movies,
            leisure_items=leisure_items,
        )
        esp_res = call_gemini_json(client, esp_prompt, models, label="especialidad")
        especialidad = esp_res.get("especialidad", [])
        time.sleep(5)
    else:
        especialidad = prev_esp or []

    # 4. Three keys + real charts
    print("[3/4] Generando Las 3 claves del día y gráficos...")
    kc_prompt = build_keys_and_charts_prompt(date_full, all_news)
    kc_res = call_gemini_json(client, kc_prompt, models, label="keys_and_charts")
    three_keys = kc_res.get("threeKeys", [])
    raw_charts = kc_res.get("charts", {})

    charts: dict[str, Any] = {}
    news_by_id = {n.get("id"): n for n in all_news if isinstance(n, dict) and n.get("id")}
    for chart_id, cfg in (raw_charts.items() if isinstance(raw_charts, dict) else []):
        if not isinstance(cfg, dict):
            continue
        target_news_id = cfg.pop("newsId", None)
        if target_news_id and target_news_id in news_by_id:
            news_by_id[target_news_id]["chartId"] = chart_id
            charts[chart_id] = cfg

    edition: dict[str, Any] = {
        "meta": {
            "dateFull": date_full,
            "publishTime": "8:00 AM",
            "seasonIcon": season_icon,
            "seasonLabel": season_label,
        },
        "threeKeys": three_keys,
        "charts": charts,
        "news": all_news,
        "especialidad": especialidad,
    }

    # 5. Automatic QA gate & save
    print("[4/4] Ejecutando validador QA y guardando edición...")
    edition, warnings = sanitize_and_validate(edition)
    for w in warnings:
        print(f"  [QA] {w}")

    update_archive_and_index(args.out_dir, date_iso, edition, retention_days=args.retention_days)
    print(f"¡Listo! {len(edition['news'])} noticias, {len(edition['especialidad'])} planes, {len(edition['charts'])} gráficos guardados en {args.out_dir}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
