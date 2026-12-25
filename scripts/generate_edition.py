"""Daily hybrid generator for RESPIRO A LA CARTA (100% free tier compatible)."""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import time
import unicodedata
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import requests

from prompts import (
    build_especialidad_prompt,
    build_glossary_terms_prompt,
    build_keys_and_charts_prompt,
    build_origin_prompt,
    build_proofread_prompt,
    format_spanish_date,
    get_season_details,
)
from qa_validator import (
    CONCRETE_ESPECIALIDAD_SUBCATS,
    is_generic_especialidad_card,
    sanitize_and_validate,
)
from sources import (
    fetch_bombon_feedback,
    fetch_kinepolis_movies,
    fetch_madrid_weather,
    fetch_og_image,
    fetch_rss_for_origin,
    fetch_wikipedia_thumbnail,
    fetch_youtea_videos,
)

MADRID_TZ = ZoneInfo("Europe/Madrid")
DEFAULT_MODELS = ["gemini-helium", "gemini-3.8-flash", "gemini-3.5-flash-lite"]
DEFAULT_OPENROUTER_FREE_MODELS = [
    "z-ai/glm-5.3:free",
    "google/gemma-4-31b-it:free",
    "prime-intellect/intellect-4:free",
    "openrouter/free",
]


def _extract_json(text: str) -> dict[str, Any]:
    raw = text.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    # Fallback: extract first {...} object if model added prose around JSON
    if not raw.startswith("{"):
        start = raw.find("{")
        end = raw.rfind("}")
        if start != -1 and end != -1 and end > start:
            raw = raw[start : end + 1]
    return json.loads(raw)


def call_openrouter_json(
    api_key: str,
    prompt: str,
    models: list[str],
    label: str,
) -> dict[str, Any]:
    """Fallback to OpenRouter 100% free models (:free) expecting JSON."""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://respiro-a-la-carta.vercel.app/",
        "X-Title": "RESPIRO A LA CARTA",
    }
    last_err: Exception | None = None
    for model_name in models:
        for attempt in range(1, 3):
            try:
                print(f"  [OpenRouter] {label} -> {model_name} (intento {attempt})")
                payload: dict[str, Any] = {
                    "model": model_name,
                    "messages": [
                        {
                            "role": "system",
                            "content": "Responde SIEMPRE únicamente con un objeto JSON válido, sin texto adicional ni bloques markdown.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.4,
                }
                if attempt == 1:
                    payload["response_format"] = {"type": "json_object"}
                resp = requests.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=120,
                )
                if resp.status_code == 400 and "response_format" in payload:
                    payload.pop("response_format", None)
                    resp = requests.post(
                        "https://openrouter.ai/api/v1/chat/completions",
                        headers=headers,
                        json=payload,
                        timeout=120,
                    )
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"]
                return _extract_json(content)
            except Exception as exc:
                last_err = exc
                err_str = str(exc)
                print(f"  [OpenRouter warn] {label} ({model_name}): {err_str[:180]}")
                if "429" in err_str or "503" in err_str:
                    time.sleep(10 * attempt)
                elif "404" in err_str or "402" in err_str:
                    break
                else:
                    time.sleep(4 * attempt)
    raise RuntimeError(f"Failed OpenRouter fallback for '{label}': {last_err}")


def call_llm_json_with_provider(
    gemini_client: Any,
    gemini_models: list[str],
    openrouter_key: str,
    openrouter_models: list[str],
    prompt: str,
    label: str,
) -> tuple[dict[str, Any], str]:
    """Call Gemini models first, falling back to OpenRouter :free only if all Gemini models fail.

    Returns (parsed_json, provider_name) where provider_name is 'gemini:<model>' or 'openrouter'.
    """
    last_err: Exception | None = None
    if gemini_client is not None:
        from google.genai import types

        for model_name in gemini_models:
            for attempt in range(1, 3):
                try:
                    print(f"  [Gemini] {label} -> {model_name} (intento {attempt})")
                    resp = gemini_client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            temperature=0.4,
                        ),
                    )
                    return _extract_json(resp.text), f"gemini:{model_name}"
                except Exception as exc:
                    last_err = exc
                    err_str = str(exc)
                    print(f"  [Gemini warn] {label} ({model_name}): {err_str[:180]}")
                    if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "503" in err_str:
                        time.sleep(10 * attempt)
                    elif "404" in err_str or "NOT_FOUND" in err_str:
                        break
                    else:
                        time.sleep(4 * attempt)

    if openrouter_key:
        print(f"  [Fallback] Activando OpenRouter (:free) para '{label}'...")
        return call_openrouter_json(openrouter_key, prompt, openrouter_models, label), "openrouter"

    raise RuntimeError(f"Failed Gemini call for '{label}': {last_err}")


def call_llm_json(
    gemini_client: Any,
    gemini_models: list[str],
    openrouter_key: str,
    openrouter_models: list[str],
    prompt: str,
    label: str,
) -> dict[str, Any]:
    """Call Gemini first, falling back automatically to OpenRouter :free models."""
    res, _ = call_llm_json_with_provider(
        gemini_client, gemini_models, openrouter_key, openrouter_models, prompt, label
    )
    return res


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


def _normalize_plain(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", " ", norm).strip()


def load_seen_escape_rooms(out_dir: Path) -> tuple[list[str], set[str], list[set[str]]]:
    """Collect titles of all escape rooms already recommended in past editions."""
    titles: list[str] = []
    seen_norms: set[str] = set()
    seen_token_sets: list[set[str]] = []
    paths: list[Path] = []
    archive_dir = out_dir / "archive"
    if archive_dir.exists():
        paths.extend(sorted(archive_dir.glob("*.json")))
    latest_path = out_dir / "latest.json"
    if latest_path.exists():
        paths.append(latest_path)

    for p in paths:
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            continue
        esp = data.get("especialidad")
        if not isinstance(esp, list):
            continue
        for item in esp:
            if not isinstance(item, dict):
                continue
            if str(item.get("subcat", "")).strip().lower() != "escape":
                continue
            title = str(item.get("title", "")).strip()
            if not title:
                continue
            norm = _normalize_plain(title)
            if not norm or norm in seen_norms:
                continue
            seen_norms.add(norm)
            titles.append(title)
            tokens = _title_tokens(title)
            if tokens:
                seen_token_sets.append(tokens)
    return titles, seen_norms, seen_token_sets


def _is_repeated_escape(title: str, seen_norms: set[str], seen_token_sets: list[set[str]]) -> bool:
    norm = _normalize_plain(title)
    if not norm:
        return True
    if norm in seen_norms:
        return True
    tokens = _title_tokens(title)
    if len(tokens) >= 2:
        for prev_tokens in seen_token_sets:
            overlap = tokens & prev_tokens
            if len(overlap) >= 2 and (len(overlap) / max(1, min(len(tokens), len(prev_tokens)))) >= 0.5:
                return True
    return False


def _rss_mentions_escape(leisure_items: list[dict[str, str]]) -> bool:
    pat = re.compile(r"\b(escape\s*rooms?|sala\s+de\s+escape|escapismo)\b", re.IGNORECASE)
    for it in leisure_items or []:
        blob = f"{it.get('title', '')} {it.get('summary', '')}"
        if pat.search(blob):
            return True
    return False


_STOPWORDS_ES = {
    "para", "como", "sobre", "tras", "esta", "este", "estos", "estas", "pero", "solo",
    "entre", "hacia", "desde", "hasta", "todo", "toda", "todos", "todas", "contra",
    "puede", "tiene", "hace", "lunes", "martes", "miercoles", "jueves", "viernes",
    "sabado", "domingo", "madrid", "espana", "galicia", "nueva", "nuevo", "nuevos",
    "nuevas", "anos", "meses", "dias", "mas", "menos", "sobre", "bajo", "tras", "ante",
    "segun", "donde", "cuando", "quien", "cual", "esto", "esos", "esas", "algo", "nada",
    "muy", "sido", "esta", "sera", "sido", "pide", "dice", "anuncia", "avisa",
}


def _normalize_url_key(url: str) -> str:
    raw = (url or "").strip().lower()
    raw = re.sub(r"^https?://(?:www\.)?", "", raw)
    return raw.split("#")[0].split("?")[0].rstrip("/")


def _extract_youtube_id_from_url(url: str) -> str:
    raw = (url or "").strip()
    m = re.search(r"(?:[?&]v=|/shorts/|youtu\.be/)([a-zA-Z0-9_-]{11})", raw)
    return m.group(1) if m else ""


def _title_tokens(text: str) -> set[str]:
    norm = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode("ascii").lower()
    words = re.findall(r"[a-z0-9]+", norm)
    return {w for w in words if len(w) >= 4 and w not in _STOPWORDS_ES}


def _is_similar_headline(title: str, seen_token_sets: list[set[str]]) -> bool:
    tokens = _title_tokens(title)
    if len(tokens) < 3:
        return False
    for prev_tokens in seen_token_sets:
        if len(prev_tokens) < 3:
            continue
        inter = len(tokens & prev_tokens)
        if inter < 3:
            continue
        union = len(tokens | prev_tokens)
        jaccard = inter / union if union else 0.0
        containment = inter / min(len(tokens), len(prev_tokens))
        if jaccard >= 0.62 or (min(len(tokens), len(prev_tokens)) >= 4 and containment >= 0.80):
            return True
    return False


def load_recent_history(
    out_dir: Path,
    date_iso: str,
    news_days: int = 3,
    youtea_days: int = 7,
) -> dict[str, Any]:
    """Load URLs, headlines, and YouTea video IDs already published in previous editions."""
    archive_dir = out_dir / "archive"
    target_date = dt.date.fromisoformat(date_iso)
    news_cutoff = target_date - dt.timedelta(days=news_days)
    youtea_cutoff = target_date - dt.timedelta(days=youtea_days)

    seen_urls: set[str] = set()
    seen_titles: list[str] = []
    seen_token_sets: list[set[str]] = []
    seen_youtea_ids: set[str] = set()

    candidate_files: list[tuple[dt.date, Path]] = []
    if archive_dir.exists():
        for fpath in archive_dir.glob("*.json"):
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", fpath.stem):
                continue
            fdate = dt.date.fromisoformat(fpath.stem)
            if fdate < target_date and fdate >= min(news_cutoff, youtea_cutoff):
                candidate_files.append((fdate, fpath))

    candidate_files.sort(key=lambda pair: pair[0], reverse=True)
    for fdate, fpath in candidate_files:
        try:
            edition = json.loads(fpath.read_text(encoding="utf-8"))
        except Exception:
            continue
        for item in edition.get("news") or []:
            if not isinstance(item, dict):
                continue
            tag = str(item.get("tag") or "")
            if tag == "cafe-tiempo":
                continue
            if tag == "youtea":
                if fdate >= youtea_cutoff:
                    yt = item.get("youtubeVideo") if isinstance(item.get("youtubeVideo"), dict) else {}
                    vid = str(yt.get("videoId") or "").strip()
                    if vid:
                        seen_youtea_ids.add(vid)
                    for src in item.get("sources") or []:
                        if isinstance(src, dict):
                            u_vid = _extract_youtube_id_from_url(str(src.get("url") or ""))
                            if u_vid:
                                seen_youtea_ids.add(u_vid)
                continue
            if fdate >= news_cutoff:
                for src in item.get("sources") or []:
                    if isinstance(src, dict):
                        key = _normalize_url_key(str(src.get("url") or ""))
                        if key:
                            seen_urls.add(key)
                for field in ("shortTitle", "longTitle"):
                    t_val = str(item.get(field) or "").strip()
                    if t_val:
                        seen_titles.append(t_val)
                        t_set = _title_tokens(t_val)
                        if len(t_set) >= 3:
                            seen_token_sets.append(t_set)

    # Deduplicate display list preserving recency
    unique_titles: list[str] = []
    seen_low: set[str] = set()
    for t in seen_titles:
        low = t.lower()
        if low not in seen_low:
            seen_low.add(low)
            unique_titles.append(t)

    return {
        "seen_article_urls": seen_urls,
        "seen_news_titles": unique_titles,
        "seen_token_sets": seen_token_sets,
        "seen_youtea_ids": seen_youtea_ids,
    }


def _slugify_ascii(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", norm.lower()).strip("-")
    return slug


def load_glossary(out_dir: Path) -> dict[str, Any]:
    glossary_path = out_dir / "glossary.json"
    if glossary_path.exists():
        try:
            data = json.loads(glossary_path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("terms"), list):
                return data
        except Exception as exc:
            print(f"  [Glosario warn] No se pudo leer {glossary_path}: {exc}")
    return {"version": 1, "updatedAt": "", "terms": []}


def save_glossary(out_dir: Path, glossary: dict[str, Any]) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    glossary_path = out_dir / "glossary.json"
    glossary_path.write_text(
        json.dumps(glossary, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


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
    parser.add_argument("--enrich-glossary", action="store_true", help="Call LLM API to append up to 3 new glossary terms (off by default to save API quota)")
    args = parser.parse_args()

    today = dt.date.fromisoformat(args.date) if args.date else dt.datetime.now(MADRID_TZ).date()
    date_iso = today.isoformat()
    date_full = format_spanish_date(today)
    season = get_season_details(today)
    season_key = season["key"]
    season_name = season["name"]
    season_icon = season["icon"]
    season_label = season["label"]
    is_thursday = today.weekday() == 3

    print(f"=== RESPIRO A LA CARTA · Generador diario ({date_full}) ===")

    # 1. Gather free sources (Open-Meteo + RSS + Cartelera + anti-repetition history)
    history = load_recent_history(args.out_dir, date_iso, news_days=3, youtea_days=7)
    print(
        f"[0/4] Historial previo cargado: {len(history['seen_article_urls'])} URLs, "
        f"{len(history['seen_news_titles'])} titulares (últimos 3 días) y "
        f"{len(history['seen_youtea_ids'])} vídeos YouTea (últimos 7 días) bloqueados contra repetición."
    )

    print("[1/4] Recopilando el tiempo de Madrid (Open-Meteo) y feeds RSS...")
    madrid_weather = fetch_madrid_weather()
    rss_by_origin: dict[str, list[dict[str, str]]] = {}
    for origin in ("km0", "origen", "nacional", "importacion"):
        raw_items = fetch_rss_for_origin(origin)
        fresh_items: list[dict[str, str]] = []
        skipped = 0
        for r_item in raw_items:
            r_url_key = _normalize_url_key(str(r_item.get("url") or ""))
            r_title = str(r_item.get("title") or "")
            if r_url_key in history["seen_article_urls"] or _is_similar_headline(r_title, history["seen_token_sets"]):
                skipped += 1
                continue
            fresh_items.append(r_item)
        rss_by_origin[origin] = fresh_items
        print(f"  - {origin}: {len(fresh_items)} artículos RSS nuevos ({skipped} repetidos omitidos)")

    youtea_videos = fetch_youtea_videos(
        hours_window=36,
        exclude_video_ids=history["seen_youtea_ids"],
    )
    print(f"  - youtea (Cibercafé): {len(youtea_videos)} vídeos completos NUEVOS (sin repetir ediciones previas)")

    prev_esp = load_previous_especialidad(args.out_dir)
    # Búsqueda diaria constante de cartelera y espectáculos nuevos;
    # solo se reutiliza lo anterior cuando no haya novedades en esa subcategoría.
    need_especialidad = True
    kinepolis_movies = fetch_kinepolis_movies()
    leisure_items = fetch_rss_for_origin("especialidad", max_per_feed=10, max_total=35)
    print(f"  - especialidad (chequeo diario): {len(kinepolis_movies)} pelis en cartelera, {len(leisure_items)} planes/estrenos RSS")

    if args.dry_run_sources:
        print("[DRY RUN] Fuentes recopiladas correctamente. Tiempo Madrid:", madrid_weather["nowTemp"], madrid_weather["nowCondition"])
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    openrouter_key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not api_key and not openrouter_key:
        print("ERROR: Falta GEMINI_API_KEY u OPENROUTER_API_KEY.", file=sys.stderr)
        return 1

    client = None
    if api_key:
        from google import genai
        client = genai.Client(api_key=api_key)

    env_model = os.environ.get("GEMINI_MODEL", "").strip()
    models = [env_model] + [m for m in DEFAULT_MODELS if m != env_model] if env_model else DEFAULT_MODELS

    env_or_model = os.environ.get("OPENROUTER_MODEL", "").strip()
    openrouter_models = (
        [env_or_model] + [m for m in DEFAULT_OPENROUTER_FREE_MODELS if m != env_or_model]
        if env_or_model
        else DEFAULT_OPENROUTER_FREE_MODELS
    )

    bombon_csv_url = os.environ.get("BOMBON_SHEET_CSV_URL", "").strip()
    bombon_feedback = fetch_bombon_feedback(bombon_csv_url) if bombon_csv_url else {"liked": [], "disliked": []}
    if bombon_csv_url:
        print(f"  - café bombón feedback: {len(bombon_feedback['liked'])} 👍 / {len(bombon_feedback['disliked'])} 👎 votos cargados")

    # 2. Generate each origin in a focused, small call (avoids truncation & respects free tier)
    # Order: km0 -> nacional -> origen -> importacion so national reforms aren't duplicated in Galicia
    # and Madrid/national stories aren't duplicated in Mundo. Each call sees what earlier tabs chose.
    print("[2/4] Redactando bloques editoriales por origen...")
    news_by_origin: dict[str, list[dict[str, Any]]] = {}
    seen_today_urls: set[str] = set()
    selected_today_summary: list[dict[str, str]] = []
    seen_today_token_sets: list[set[str]] = []
    for origin in ("km0", "nacional", "origen", "importacion"):
        prompt = build_origin_prompt(
            origin=origin,
            date_full=date_full,
            weekday=today.weekday(),
            rss_items=rss_by_origin[origin],
            madrid_weather=madrid_weather if origin == "km0" else None,
            recent_headlines=history["seen_news_titles"],
            bombon_feedback=bombon_feedback if origin == "importacion" else None,
            already_selected_today=selected_today_summary if selected_today_summary else None,
        )
        res, provider = call_llm_json_with_provider(
            client, models, openrouter_key, openrouter_models, prompt, label=f"origin:{origin}"
        )
        raw_block_news = res.get("news", [])
        if provider == "openrouter" and client is not None and isinstance(raw_block_news, list) and raw_block_news:
            print(f"  [Corrector] Pasando corrector de estilo Gemini al bloque '{origin}' (generado por fallback)...")
            try:
                pr_prompt = build_proofread_prompt(origin, date_full, raw_block_news)
                pr_res, pr_prov = call_llm_json_with_provider(
                    client, models, "", [], pr_prompt, label=f"proofread:{origin}"
                )
                if pr_prov.startswith("gemini:") and isinstance(pr_res.get("news"), list) and pr_res["news"]:
                    raw_block_news = pr_res["news"]
                    print(f"  [Corrector] Bloque '{origin}' corregido con {pr_prov}.")
            except Exception as exc:
                print(f"  [Corrector warn] No se pudo pasar corrector a '{origin}': {str(exc)[:140]}")
        block_news: list[dict[str, Any]] = []
        for candidate in raw_block_news:
            if not isinstance(candidate, dict):
                continue
            c_tag = str(candidate.get("tag") or "")
            c_title = str(candidate.get("shortTitle") or "")
            if c_tag not in ("cafe-tiempo", "k-afe", "te-rojo", "cafe-bombon", "curiosite"):
                src_urls = [
                    _normalize_url_key(str(s.get("url") or ""))
                    for s in (candidate.get("sources") or [])
                    if isinstance(s, dict)
                ]
                dup_url = any(u and (u in history["seen_article_urls"] or u in seen_today_urls) for u in src_urls)
                dup_prev_title = _is_similar_headline(c_title, history["seen_token_sets"])
                dup_today_title = _is_similar_headline(c_title, seen_today_token_sets)
                if dup_url or dup_prev_title or dup_today_title:
                    print(f"  [Dedupe] Omitida noticia repetida ({origin}): {c_title[:80]}")
                    continue
                for u in src_urls:
                    if u:
                        seen_today_urls.add(u)
                t_set = _title_tokens(c_title)
                if len(t_set) >= 3:
                    seen_today_token_sets.append(t_set)
                selected_today_summary.append({"origin": origin, "title": c_title})
            block_news.append(candidate)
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
        news_by_origin[origin] = block_news
        time.sleep(5)  # Polite spacing for Free Tier RPM

    # Preserve standard display ordering of tabs: km0 -> origen -> nacional -> importacion
    all_news: list[dict[str, Any]] = []
    for origin in ("km0", "origen", "nacional", "importacion"):
        all_news.extend(news_by_origin.get(origin, []))

    # 2b. Tarjetas deterministas de YouTea (Cibercafé) para vídeos completos nuevos de los canales de Rebeca
    for v in youtea_videos:
        desc_text = v.get("description") or ""
        summary = f"Nuevo vídeo subido el {v['publishedMadrid']} por {v['channelName']} ({v['handle']})."
        if desc_text:
            summary = f"{summary} {desc_text}"
        all_news.append({
            "id": f"cib-yt-{v['videoId']}",
            "origin": "cibercafe",
            "tag": "youtea",
            "youtubeVideo": {
                "videoId": v["videoId"],
                "title": v["title"],
                "channelName": v["channelName"],
                "handle": v["handle"],
                "url": v["url"],
                "publishedMadrid": v["publishedMadrid"],
            },
            "shortTitle": f"{v['channelName']} ({v['handle']}): «{v['title']}»",
            "shortSummary": summary,
            "longTitle": f"Nuevo vídeo en YouTube de {v['channelName']} ({v['handle']}): «{v['title']}»",
            "longLead": f"{v['channelName']} ({v['handle']}) ha publicado nuevo vídeo el {v['publishedMadrid']}.",
            "longParagraphs": [
                desc_text if desc_text else f"Ya tienes disponible en YouTube el nuevo vídeo de {v['channelName']} ({v['handle']}): «{v['title']}».",
            ],
            "beginnerBox": None,
            "whoIsWho": [],
            "moreContext": None,
            "hasBombonPoll": False,
            "sources": [{"name": f"YouTube — {v['channelName']} ({v['handle']})", "url": v["url"]}],
        })

    # 2c. Enriquecimiento determinista de imágenes reales (RSS -> og:image) y retratos whoIsWho (Wikipedia)
    rss_image_by_url: dict[str, str] = {}
    for origin_items in rss_by_origin.values():
        for r_item in origin_items:
            r_url = str(r_item.get("url") or "").split("?")[0].rstrip("/")
            r_img = str(r_item.get("image") or "").strip()
            if r_url and r_img.startswith("https://"):
                rss_image_by_url[r_url] = r_img

    for item in all_news:
        if not isinstance(item, dict):
            continue
        if item.get("tag") not in ("cafe-tiempo", "youtea") and not item.get("image"):
            sources_list = item.get("sources") if isinstance(item.get("sources"), list) else []
            for s_idx, src in enumerate(sources_list):
                if not isinstance(src, dict):
                    continue
                s_url = str(src.get("url") or "").strip()
                norm_s_url = s_url.split("?")[0].rstrip("/")
                img_url = rss_image_by_url.get(norm_s_url, "")
                if not img_url and s_idx == 0 and s_url.startswith("http"):
                    img_url = fetch_og_image(s_url)
                if img_url and img_url.startswith("https://"):
                    item["image"] = img_url
                    src_label = str(src.get("name") or "").split("—")[0].strip()
                    if src_label:
                        item["imageCaption"] = f"Imagen vía {src_label}"
                    break

        who_list = item.get("whoIsWho")
        if isinstance(who_list, list):
            for person in who_list:
                if isinstance(person, dict) and person.get("wiki") and not person.get("image"):
                    thumb = fetch_wikipedia_thumbnail(str(person["wiki"]))
                    if thumb and thumb.startswith("https://"):
                        person["image"] = thumb

    # 3. Especialidad de la casa (cine diario real + teatro/circo/talleres + escape rooms semanales)
    seen_escape_titles, seen_escape_norms, seen_escape_tokens = load_seen_escape_rooms(args.out_dir)
    rss_has_escape = _rss_mentions_escape(leisure_items)
    prev_escape_clean = [
        item for item in (prev_esp or [])
        if isinstance(item, dict)
        and not is_generic_especialidad_card(item)
        and str(item.get("subcat", "")).strip().lower() == "escape"
    ]
    refresh_escape_weekly = is_thursday or args.force_especialidad or not prev_escape_clean
    prev_esp_clean = [
        item for item in (prev_esp or [])
        if isinstance(item, dict)
        and not is_generic_especialidad_card(item)
        and str(item.get("subcat", "")).strip().lower() != "escape"
    ]
    if need_especialidad:
        esp_prompt = build_especialidad_prompt(
            date_full=date_full,
            season_icon=season_icon,
            season_label=season_label,
            kinepolis_movies=kinepolis_movies,
            leisure_items=leisure_items,
            prev_especialidad=prev_esp_clean,
            season_key=season_key,
            season_name=season_name,
            seen_escape_titles=seen_escape_titles,
        )
        esp_res = call_llm_json(client, models, openrouter_key, openrouter_models, esp_prompt, label="especialidad")
        raw_esp = esp_res.get("especialidad", [])
        especialidad = []
        for item in (raw_esp if isinstance(raw_esp, list) else []):
            if not isinstance(item, dict) or is_generic_especialidad_card(item):
                continue
            if str(item.get("subcat", "")).strip().lower() == "escape":
                esc_title = str(item.get("title", "")).strip()
                if not refresh_escape_weekly and not rss_has_escape:
                    # En días normales (viernes–miércoles) sin estreno nuevo en RSS, mantenemos la selección semanal vigente
                    continue
                if _is_repeated_escape(esc_title, seen_escape_norms, seen_escape_tokens):
                    print(f"  [Especialidad] Escape room ya recomendado en semanas previas omitido: '{esc_title}'.")
                    continue
            especialidad.append(item)
        # Blindaje determinista de cine: SOLO películas reales de Kinépolis Ciudad de la Imagen
        # (descarta cualquiera inventada o de otro cine y añade automáticamente cualquiera que el LLM haya omitido)
        if kinepolis_movies:
            def _norm_movie(t: str) -> str:
                return _normalize_plain(re.sub(r"\([^)]*\)", "", t or ""))

            allowed_by_norm: dict[str, dict[str, Any]] = {}
            for km in kinepolis_movies:
                if isinstance(km, dict) and km.get("title"):
                    allowed_by_norm[_norm_movie(str(km["title"]))] = km

            verified_cine: list[dict[str, Any]] = []
            included_norms: set[str] = set()
            non_cine: list[dict[str, Any]] = []
            for item in especialidad:
                if str(item.get("subcat", "")).strip().lower() != "cine":
                    non_cine.append(item)
                    continue
                n_title = _norm_movie(str(item.get("title", "")))
                matched_key = n_title if n_title in allowed_by_norm else next(
                    (k for k in allowed_by_norm if k and (k in n_title or n_title in k) and min(len(k), len(n_title)) >= 4),
                    None,
                )
                if not matched_key:
                    print(f"  [Cine guard] Descartada película NO presente en Kinépolis Ciudad de la Imagen: {item.get('title', '?')}")
                    continue
                if matched_key in included_norms:
                    continue
                km_real = allowed_by_norm[matched_key]
                item["title"] = km_real["title"]
                if km_real.get("formats"):
                    item["formatLabel"] = str(km_real["formats"])
                item["url"] = "https://kinepolis.es/cines/kinepolis-madrid-ciudad-de-la-imagen/"
                included_norms.add(matched_key)
                verified_cine.append(item)

            missing_idx = 1
            for k_norm, km_real in allowed_by_norm.items():
                if k_norm in included_norms:
                    continue
                syn = str(km_real.get("synopsis") or "").strip() or f"Proyección hoy en Kinépolis Madrid Ciudad de la Imagen ({km_real.get('duration') or 'consultar duración'})."
                times_txt = f" Pases hoy: {km_real['todayTimes']}." if km_real.get("todayTimes") else ""
                dir_txt = f" Dirigida por {km_real['director']}." if km_real.get("director") else ""
                verified_cine.append({
                    "id": f"esp-k-auto-{missing_idx}",
                    "tag": "el-capricho",
                    "subcat": "cine",
                    "cardType": "cine",
                    "formatLabel": str(km_real.get("formats") or "Digital"),
                    "formatStyle": "background-color:#2b3a4a;color:#bae6fd;",
                    "title": str(km_real["title"]),
                    "synopsis": f"{syn}{dir_txt}{times_txt}",
                    "why": "En cartelera hoy en Kinépolis Madrid Ciudad de la Imagen.",
                    "cta": "🍿 Ver pases en Kinépolis ↗",
                    "url": "https://kinepolis.es/cines/kinepolis-madrid-ciudad-de-la-imagen/",
                })
                print(f"  [Cine guard] Añadida película omitida por el LLM (real hoy en Kinépolis): {km_real['title']}")
                missing_idx += 1

            especialidad = verified_cine + non_cine
        else:
            prev_cine = [e for e in prev_esp_clean if str(e.get("subcat", "")).lower() == "cine"]
            non_cine = [e for e in especialidad if str(e.get("subcat", "")).lower() != "cine"]
            print(f"  [Cine guard] Sin listado real de Kinépolis hoy: reutilizando {len(prev_cine)} tarjeta(s) previa(s) verificada(s).")
            especialidad = prev_cine + non_cine

        # Mantener vigentes las tarjetas concretas de teatro/circo/gastro/escape de la misma semana
        # si hoy no hay renovación semanal o novedad nueva (así nunca se queda vacía la sección de escape rooms).
        for subcat in ("teatro", "circo", "gastro"):
            has_new = any(str(e.get("subcat", "")).lower() == subcat for e in especialidad)
            if not has_new:
                carried = [e for e in prev_esp_clean if str(e.get("subcat", "")).lower() == subcat]
                if carried:
                    print(f"  [Especialidad] Sin novedades concretas en '{subcat}': reutilizando {len(carried)} tarjeta(s) vigente(s).")
                    especialidad.extend(carried)
        if not any(str(e.get("subcat", "")).lower() == "escape" for e in especialidad) and prev_escape_clean:
            print(f"  [Especialidad] Manteniendo {len(prev_escape_clean)} escape room(s) de la selección semanal vigente.")
            especialidad.extend(prev_escape_clean)
        time.sleep(5)
    else:
        especialidad = prev_esp_clean

    # Load ALL previously published funFact headlines across the full archive (never repeat!)
    seen_fun_fact_headlines: list[str] = []
    seen_fun_fact_tokens: list[set[str]] = []
    archive_dir = args.out_dir / "archive"
    if archive_dir.exists():
        for fpath in sorted(archive_dir.glob("*.json")):
            if fpath.stem == date_iso:
                continue
            try:
                old_ed = json.loads(fpath.read_text(encoding="utf-8"))
            except Exception:
                continue
            old_ff = old_ed.get("funFact")
            if isinstance(old_ff, dict) and old_ff.get("headline"):
                hl = str(old_ff["headline"]).strip()
                if hl and hl not in seen_fun_fact_headlines:
                    seen_fun_fact_headlines.append(hl)
                    t_set = _title_tokens(hl)
                    if len(t_set) >= 3:
                        seen_fun_fact_tokens.append(t_set)

    # 4. Three keys + real charts + strictly unique daily funFact
    print(f"[3/4] Generando Las 3 claves del día, gráficos y dato curioso único ({len(seen_fun_fact_headlines)} previos bloqueados)...")
    kc_prompt = build_keys_and_charts_prompt(date_full, all_news, forbidden_fun_facts=seen_fun_fact_headlines)
    kc_res = call_llm_json(client, models, openrouter_key, openrouter_models, kc_prompt, label="keys_and_charts")
    three_keys = kc_res.get("threeKeys", [])
    raw_fun_fact = kc_res.get("funFact")
    fun_fact = raw_fun_fact if isinstance(raw_fun_fact, dict) and raw_fun_fact.get("headline") and raw_fun_fact.get("text") else None
    if fun_fact and _is_similar_headline(str(fun_fact.get("headline") or ""), seen_fun_fact_tokens):
        print(f"  [FunFact] Dato repetido detectado ('{fun_fact.get('headline', '')[:60]}'), solicitando uno completamente nuevo...")
        extra_forbidden = seen_fun_fact_headlines + [str(fun_fact.get("headline") or "")]
        retry_prompt = build_keys_and_charts_prompt(date_full, all_news, forbidden_fun_facts=extra_forbidden)
        retry_res = call_llm_json(client, models, openrouter_key, openrouter_models, retry_prompt, label="keys_and_charts_funfact_retry")
        retry_ff = retry_res.get("funFact")
        if isinstance(retry_ff, dict) and retry_ff.get("headline") and retry_ff.get("text"):
            fun_fact = retry_ff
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

    # 4b. Optional fault-tolerant daily enrichment of Nivel A1 Glosario Vivo (opt-in to avoid extra API quota)
    if args.enrich_glossary:
        try:
            glossary = load_glossary(args.out_dir)
            glossary_terms = glossary.setdefault("terms", [])
            existing_terms: list[str] = []
            existing_norm: set[str] = set()
            existing_ids: set[str] = set()
            for entry in glossary_terms:
                if not isinstance(entry, dict):
                    continue
                eid = str(entry.get("id") or "").strip().lower()
                if eid:
                    existing_ids.add(eid)
                t_name = str(entry.get("term") or "").strip()
                if t_name:
                    existing_terms.append(t_name)
                    existing_norm.add(t_name.lower())
                for alias in entry.get("aliases") or []:
                    a_str = str(alias).strip()
                    if a_str:
                        existing_terms.append(a_str)
                        existing_norm.add(a_str.lower())

            time.sleep(5)
            gl_prompt = build_glossary_terms_prompt(date_full, all_news, existing_terms)
            gl_res = call_llm_json(client, models, openrouter_key, openrouter_models, gl_prompt, label="glossary_new_terms")
            raw_new_terms = gl_res.get("terms", [])
            added_count = 0
            if isinstance(raw_new_terms, list):
                for candidate in raw_new_terms:
                    if added_count >= 3:
                        break
                    if not isinstance(candidate, dict):
                        continue
                    term_str = str(candidate.get("term") or "").strip()
                    short_def = str(candidate.get("shortDef") or "").strip()
                    explanation = str(candidate.get("explanation") or "").strip()
                    analogy = str(candidate.get("analogy") or "").strip()
                    example = str(candidate.get("example") or "").strip()
                    if not (term_str and short_def and explanation and analogy and example):
                        continue
                    if term_str.lower() in existing_norm:
                        continue
                    slug_id = _slugify_ascii(str(candidate.get("id") or term_str))
                    if not slug_id or slug_id in existing_ids:
                        continue
                    category = str(candidate.get("category") or "Ciencia y Medicina").strip()
                    clean_aliases: list[str] = []
                    for alias in candidate.get("aliases") or []:
                        a_str = str(alias).strip()
                        if len(a_str) >= 3 and a_str.lower() != term_str.lower() and a_str.lower() not in existing_norm:
                            if a_str.lower() not in {x.lower() for x in clean_aliases}:
                                clean_aliases.append(a_str)
                    glossary_terms.append({
                        "id": slug_id,
                        "term": term_str,
                        "aliases": clean_aliases,
                        "category": category,
                        "shortDef": short_def,
                        "explanation": explanation,
                        "analogy": analogy,
                        "example": example,
                    })
                    existing_ids.add(slug_id)
                    existing_norm.add(term_str.lower())
                    for a_str in clean_aliases:
                        existing_norm.add(a_str.lower())
                    added_count += 1

            if added_count >= 1:
                glossary["updatedAt"] = date_iso
                save_glossary(args.out_dir, glossary)
                print(f"  [Glosario] +{added_count} término(s) nuevo(s) Nivel A1 añadidos (total: {len(glossary_terms)}).")
            else:
                print(f"  [Glosario] Sin términos nuevos hoy (total: {len(glossary_terms)}).")
        except Exception as exc:
            print(f"  [Glosario warn] No se pudo actualizar el glosario hoy (no bloquea la edición): {exc}")
    else:
        glossary = load_glossary(args.out_dir)
        print(f"  [Glosario] Modo local sin gasto de API: {len(glossary.get('terms', []))} términos listos para enlazado automático en la web.")

    edition: dict[str, Any] = {
        "meta": {
            "dateFull": date_full,
            "publishTime": "8:00 AM",
            "seasonKey": season_key,
            "seasonIcon": season_icon,
            "seasonLabel": season_label,
        },
        "threeKeys": three_keys,
        "funFact": fun_fact,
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
