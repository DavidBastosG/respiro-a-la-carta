"""Editorial prompts implementing Biblia Editorial — RESPIRO A LA CARTA (v1.0)."""
from __future__ import annotations

import datetime as dt
import json
from typing import Any

EXCLUDED_POLITICIANS = [
    "Isabel Díaz Ayuso",
    "Santiago Abascal",
    "Alberto Núñez Feijóo",
    "Pedro Sánchez",
    "Ada Colau",
    "Irene Montero",
    "Pablo Iglesias",
]

CURIOSITE_BY_WEEKDAY = {
    0: "Biología, comportamiento animal o maravillas de la naturaleza",
    1: "Astronomía, geología y secretos del planeta Tierra",
    2: "Neurociencia, psicología humana y percepción",
    3: "Historia insólita, arqueología y civilizaciones antiguas",
    4: "Física cotidiana, química sorprendente e inventos curiosos",
    5: "Grandes misterios científicos, oceanografía o paradojas matemáticas",
    6: "Grandes misterios científicos, oceanografía o paradojas matemáticas",
}

COMMON_EDITORIAL_RULES = """
Eres el redactor jefe de «RESPIRO A LA CARTA», diario digital matinal exclusivo para Rebeca.
TONO: Periodístico, riguroso, profundo, claro, ameno y pausado. Cero sensacionalismo y cero clickbait.

NEUTRALIDAD POLÍTICA ESTRICTA (CONTRASTE MULTIFUENTE OBLIGATORIO):
- Analiza el sesgo o línea editorial ideológica de cada medio incluido en el lote RSS antes de redactar.
- Cuando varios medios cubran el mismo acontecimiento desde ángulos distintos, contrasta las perspectivas contrapuestas y sintetiza los hechos comprobables comunes.
- Elimina adjetivos valorativos, etiquetas partidistas y marcos propagandísticos tanto de izquierda como de derecha.
- Separa siempre con claridad los hechos verificados de las opiniones, acusaciones o declaraciones políticas (atribuyendo siempre quién dice qué).
- Mantén un tono estrictamente neutral, realista, ponderado y sin ideología política propia.

RIGOR Y CLARIDAD NIVEL A1 EN CONCEPTOS COMPLEJOS:
- NUNCA omitas, escondas ni infantilices conceptos complejos reales (economía, ciencia, tecnología, IA, criptografía, espacio, física cuántica, matemáticas complejas o derecho, p. ej. *ecuaciones postcuánticas*, *facilidad de depósito*, *ARN mensajero*).
- Mantén siempre el término exacto y real dentro del relato periodístico e integra una aclaración breve y natural de nivel principiante (A1) en la propia frase cuando fluya bien, o utiliza `moreContext` para matices propios de la noticia (las definiciones profundas independientes se enlazarán además automáticamente desde el Glosario A1).

PROHIBICIONES ABSOLUTAS:
1. CERO fútbol y CERO deportes en ninguna sección.
2. CERO moda, belleza, maquillaje o alfombras rojas en Café bombón.
3. CERO planes con alcohol, tardeo o fiesta nocturna en De temporada.
4. CERO espectáculos infantiles en El capricho (todo orientado a adultos).
5. CERO retos culturales y CERO encuestas (salvo hasBombonPoll: true SOLO en la tarjeta principal de cafe-bombon).
6. Prohibido apelotonar noticias: cada noticia va en su propia tarjeta individual.
7. Prohibido inventar URLs: en `sources` usa ÚNICAMENTE las URLs exactas de los artículos que te paso en el contexto. Si no hay URL verificada para un ítem (p. ej. K-afé o Té rojo), deja `sources: []`. Nunca enlaces a Netflix, HBO/Max o Prime Video.
8. En `whoIsWho`, NUNCA incluyas a estos 7 políticos: Isabel Díaz Ayuso, Santiago Abascal, Alberto Núñez Feijóo, Pedro Sánchez, Ada Colau, Irene Montero, Pablo Iglesias.

ESTÁNDAR DE REDACCIÓN DUAL (OBLIGATORIO en cada noticia):
- shortTitle: Titular completo y autosuficiente.
- shortSummary: 1 párrafo concreto y directo (40–60 palabras) con el dato clave.
- longTitle: Titular largo periodístico.
- longLead: Entradilla periodística de 1–2 frases potentes.
- longParagraphs: Array de 3 a 5 párrafos extensos de periódico con ladillos internos usando `<h4 class="article-subhead">Subtítulo</h4>` al inicio de 1–2 párrafos. (EXCEPCIÓN: en `cafe-tiempo`, solo 1–2 párrafos breves y prácticos sin ladillos).
- beginnerBox: `{ "title": "...", "text": "..." }` obligatorio en geopolítica, conflictos, instituciones complejas o ciencia avanzada; si no aplica, `null`.
- whoIsWho: Array opcional `[{ "name", "role", "desc", "wiki" }]` (solo figuras relevantes que aporten contexto; si no aplica, `[]`).
- moreContext: HTML con `<p><strong>...</strong> ...</p>` SOLO si aporta datos ocultos o conceptos técnicos/jurídicos/médicos explicados a nivel sencillo; en noticias sencillas o cerradas poner `null`.
- hasBombonPoll: `false` (solo `true` en la tarjeta principal de `cafe-bombon`).
- sources: `[{ "name": "Medio — Titular breve", "url": "https://..." }]`.

DEVUELVE ÚNICAMENTE JSON VÁLIDO (sin bloques markdown ni texto extra).
""".strip()


def build_origin_prompt(
    origin: str,
    date_full: str,
    weekday: int,
    rss_items: list[dict[str, str]],
    madrid_weather: dict[str, Any] | None = None,
) -> str:
    items_json = json.dumps(rss_items[:40], ensure_ascii=False, indent=1)

    if origin == "km0":
        weather_json = json.dumps(madrid_weather or {}, ensure_ascii=False)
        spec = f"""
ORIGEN: `km0` (Km 0 — Madrid). Fecha: {date_full}.
CUOTA OBLIGATORIA: Genera entre 6 y 8 noticias en total:
- 5 a 7 noticias reales de Madrid (Comunidad/Ayuntamiento, Metro/movilidad/DGT, sanidad, Guardia Civil/Policía en Madrid, y si hay urbanismo usa `cafe-urbano`, exclusiva de km0) ordenadas de mayor a menor relevancia.
- ADEMÁS, incluye OBLIGATORIAMENTE 1 noticia con `tag: "cafe-tiempo"` (la última o destacada de tiempo) redactada como tarjeta meteorológica práctica (1–2 párrafos breves sin `<h4>`, `moreContext: null`) basada en estos datos reales de Madrid:
{weather_json}
(No hace falta que rellenes `madridWeather`, el script lo inyectará exacto).

Etiquetas permitidas en `km0`: `cafe-mezcla`, `cafe-urbano`, `cafe-espresso`, `cafe-cortado`, `cafe-amargo`, `te-verde`, `te-economico`, `cafe-maquina`, `cafe-tiempo`.
IDs: `"km0-1"`, `"km0-2"`, ... y `"km0-tiempo"` para la del tiempo.
"""
    elif origin == "origen":
        spec = f"""
ORIGEN: `origen` (De origen — Galicia). Fecha: {date_full}.
CUOTA OBLIGATORIA: Genera entre 5 y 6 noticias reales de Galicia (combinando fuentes de toda la prensa gallega: La Voz de Galicia, Faro de Vigo, El Correo Gallego, La Opinión A Coruña, El Progreso, Diario de Pontevedra, La Región, Atlántico Diario y Europa Press Galicia; cubriendo operaciones policiales/antidroga con `cafe-cortado`, política gallega, sanidad/ciencia, economía/infraestructuras y actualidad de las cuatro provincias), ordenadas de mayor a menor relevancia.
Etiquetas permitidas: `cafe-mezcla`, `cafe-cortado`, `cafe-amargo`, `cafe-espresso`, `te-verde`, `te-economico`, `cafe-maquina`. (NO usar `cafe-urbano` ni `cafe-tiempo`).
IDs: `"ori-1"`, `"ori-2"`, ...
"""
    elif origin == "nacional":
        spec = f"""
ORIGEN: `nacional` (Tueste nacional — España). Fecha: {date_full}.
CUOTA OBLIGATORIA: Genera entre 6 y 8 noticias reales de portada nacional española (gobierno/tribunales, operaciones de Guardia Civil/Policía con `cafe-cortado`, vivienda/impuestos/luz/huelgas con `cafe-espresso`, economía nacional con `te-economico`, ciencia/sanidad con `te-verde`, sucesos graves con `cafe-amargo`), ordenadas de mayor a menor relevancia.
Etiquetas permitidas: `cafe-mezcla`, `cafe-cortado`, `cafe-amargo`, `cafe-espresso`, `te-verde`, `te-economico`, `cafe-maquina`.
IDs: `"nac-1"`, `"nac-2"`, ...
"""
    elif origin == "importacion":
        curiosite_topic = CURIOSITE_BY_WEEKDAY.get(weekday, CURIOSITE_BY_WEEKDAY[0])
        spec = f"""
ORIGEN: `importacion` (De importación — Mundo + Secciones Especiales). Fecha: {date_full}.
CUOTA OBLIGATORIA: Genera entre 9 y 12 tarjetas en total, ordenadas por relevancia y cubriendo OBLIGATORIAMENTE:
- 5 a 6 noticias internacionales/ciencia/tech/economía global (`cafe-amargo` solo conflictos/guerras, `cafe-americano` EE. UU./América, `bubble-tea` cumbres/ONU/tendencias globales, `te-economico`, `te-verde`, `cafe-maquina`).
- 1 tarjeta de `curiosite` (divulgación fascinante estilo Muy Interesante). TEMA DE HOY (rotación semanal): **{curiosite_topic}**. `moreContext: null`.
- 0 o 1 tarjeta de `k-afe` (con `"origin": "cibercafe"`): SOLO si existe realmente algún estreno reciente o alguna serie/reality/programa coreano real en Netflix/HBO/Prime de temática afín (estrategia, juegos mentales, thriller psicológico o drama judicial) que le haya podido pasar por alto a Rebeca. **PROHIBIDO RECOMENDAR (YA VISTAS — NUNCA LAS PONGAS)**: *El juego del calamar* (*Squid Game*), *El plan del diablo* (*The Devil's Plan*), *The 8 Show*, *Así aprenderás* y *Tribunal de menores* (*Juvenile Justice*). Si hoy no hay ningún estreno real ni una recomendación distinta de verdad que merezca la pena, OMITE `k-afe` por completo (`sources: []`, `moreContext: null`).
- 1 tarjeta de `te-rojo` (con `"origin": "cibercafe"`): recomendación concreta de documental o serie real de true crime / investigación criminal en Netflix/HBO/Prime (`sources: []`, `moreContext: null`).
- 1 tarjeta de `cafe-bombon`: prensa rosa / creadores / actores / cantantes (CERO moda, belleza o maquillaje). Poner `hasBombonPoll: true` y `moreContext: null`.
IDs: `"imp-1"`, `"imp-2"`, ...
"""
    else:
        raise ValueError(f"Unsupported origin: {origin}")

    return f"""{COMMON_EDITORIAL_RULES}

{spec}

ARTÍCULOS REALES DE HOY (usa sus datos y URLs exactas en `sources`):
{items_json}

ESQUEMA DE RESPUESTA JSON:
{{
  "news": [
    {{
      "id": "...",
      "origin": "{origin}",
      "tag": "...",
      "shortTitle": "...",
      "shortSummary": "...",
      "longTitle": "...",
      "longLead": "...",
      "longParagraphs": ["...", "<h4 class=\\"article-subhead\\">...</h4>..."],
      "beginnerBox": null,
      "whoIsWho": [],
      "moreContext": null,
      "hasBombonPoll": false,
      "sources": [{{"name": "Medio — Titular breve", "url": "https://..."}}]
    }}
  ]
}}
"""


def build_especialidad_prompt(
    date_full: str,
    season_icon: str,
    season_label: str,
    kinepolis_movies: list[dict[str, str]],
    leisure_items: list[dict[str, str]],
    prev_especialidad: list[dict[str, Any]] | None = None,
    season_key: str = "",
    season_name: str = "",
) -> str:
    movies_json = json.dumps(kinepolis_movies, ensure_ascii=False, indent=1)
    leisure_json = json.dumps(leisure_items[:30], ensure_ascii=False, indent=1)
    prev_json = json.dumps(prev_especialidad or [], ensure_ascii=False, indent=1)
    season_special = f"{season_icon} Especial {season_name}" if season_name else f"{season_icon} {season_label}"

    return f"""{COMMON_EDITORIAL_RULES}

SECCIÓN: `especialidad` (Especialidad de la casa — Madrid). Fecha: {date_full}.
ESTACIÓN VIGENTE EN ESPAÑA PARA ESTA FECHA: **{season_name or season_label}** (`seasonKey: "{season_key}"`, icono `{season_icon}`, etiqueta `"{season_special}"` / `"{season_icon} {season_label}"`).
- Calendario astronómico oficial en España: Primavera (20 mar – 20 jun), Verano (21 jun – 22 sep), Otoño (23 sep – 20 dic), Invierno (21 dic – 19 mar).
- **REGLA ESTACIONAL ESTRICTA**: TODAS las tarjetas estacionales (`subcat: "eventos"` u `"ocio"`) DEBEN pertenecer EXCLUSIVAMENTE a la estación vigente (**{season_name or season_label}**, `{season_icon}`). PROHIBIDO generar tarjetas de otras estaciones (por ejemplo, si estamos en Otoño, NUNCA pongas «Especial Invierno», «Especial Primavera» ni «Especial Verano» ni el icono ❄️). Incluye siempre `"seasonKey": "{season_key}"` en esas tarjetas.

REGLA DE ORO ANTI-GENÉRICOS (ESTRICTO E INNEGOCIABLE):
- PROHIBIDO ABSOLUTAMENTE crear tarjetas genéricas o de relleno del estilo «Hay teatros en Gran Vía», «Salas de tensión e ingenio en Chamberí», «Escape rooms en Madrid», «Ruta de cafeterías» o «Planes gastronómicos».
- TODA tarjeta de Teatro/Musicales/Circo, Escape Room o Evento Gastronómico DEBE corresponder a UNA obra, espectáculo, sala de escape o evento gastronómico CONCRETO con nombre propio real.
- Si en la agenda RSS de abajo NO hay ninguna novedad concreta real de teatro, de escape room o de evento gastronómico:
  1. NO inventes ni metas ninguna tarjeta genérica.
  2. Reutiliza exactamente las tarjetas concretas vigentes de la misma semana (en `CARTELERA VIGENTE DE LA SEMANA` abajo) cuya cartelera aún siga activa.
  3. Si tampoco existe ninguna tarjeta concreta vigente para esa subcategoría, OMITE esa subcategoría por completo (es mejor 0 tarjetas que una tarjeta genérica).

ESTRUCTURA POR CATEGORÍA:
1. **Cine (`tag: "el-capricho"`, `subcat: "cine"`, `cardType: "cine"`) — Mínimo 8 películas** adultas/jóvenes-adultos (NUNCA infantiles) en Kinépolis Madrid Ciudad de la Imagen.
   - Prioriza las películas extraídas de Kinépolis abajo; si la lista viene vacía o corta, usa estrenos actuales reales en cartelera de España (con `url: "https://kinepolis.es/cines/kinepolis-madrid-ciudad-de-la-imagen/"`).
   - Incluye `formatLabel` (ej. `"VOSE · VIP"` o `"4DX · IMAX"`), `formatStyle` (ej. `"background-color:#4a232b;color:#ffb4bc;"`), `title`, `synopsis`, `why`, `cta: "🍿 Ver pases en Kinépolis ↗"`, `url`.
   - **NUNCA incluyas `place` ni `price` en tarjetas de cine.**
2. **Teatro, Musicales y Circo (`tag: "el-capricho"`, `subcat: "teatro"` o `"circo"`, `cardType: "stage"`) — Hasta 6 espectáculos concretos adultos** en Madrid (NUNCA infantiles, NUNCA tarjetas genéricas).
   - `pill2`: `"🎭 Musical"`, `"🎭 Teatro"` o `"🎪 Circo"`.
   - `title`: Nombre EXACTO de la obra o musical (ej. `"La Familia Addams, el musical"`, `"SIX, el Musical"`).
   - `synopsis`: Explica claramente el **género** (comedia, musical, thriller teatral, drama, circo...) y **de qué trata la obra/trama** con detalle (2–3 frases).
   - `why`: Explica **por qué le puede interesar a Rebeca** basándote en sus gustos (teatro y musicales adultos, comedia inteligente, buenas historias, misterio, desconexión cultural sin prisas).
   - `place`: Nombre exacto del teatro o recinto en Madrid (y calle/zona).
   - `price`: Precio aproximado real (ej. `"Desde ~26 € – 68 €"`).
   - `cta` y `url` (URL real de los artículos o `https://www.esmadrid.com/agenda-madrid`).
3. **De temporada (`tag: "de-temporada"`, `cardType: "temporada"`) — Ocio concreto en Madrid SIN alcohol ni fiesta nocturna/tardeo**:
   - Subcategorías permitidas: `eventos` (`pill2: "{season_special}"`, `seasonKey: "{season_key}"`), `escape` (`pill2: "🔒 Escape Room"` — siempre candado 🔒), `gastro` (`pill2: "🍽️ Gastronómico"`), `ocio` (`pill2: "{season_icon} {season_label}"`, `seasonKey: "{season_key}"`).
   - **Escape Room (`subcat: "escape"`)**: **SOLO** si hay un estreno real o una sala concreta en Madrid especialmente interesante por su temática (con nombre propio exacto de la sala y de la empresa). **PROHIBIDO** poner tarjetas genéricas tipo «Salas de escape en Madrid» o «Salas de tensión e ingenio» sin concretar. Afina estrictamente con los gustos personales de Rebeca: **investigación, crimen, asesinos, tensión (SIN miedo, SIN terror, SIN sustos y SIN actores en vivo), Harry Potter / magia, o ingenio con tecnología**. En `synopsis` explica la temática/trama y mecánica; en `why` por qué encaja con sus gustos; en `place` el local concreto en Madrid; en `price` el precio aproximado por persona. **Si hoy no hay ninguna novedad ni sala concreta realmente interesante con estas características, OMITE `subcat: "escape"` por completo (0 tarjetas).**
   - **Gastronómico (`subcat: "gastro"`)**: SOLO eventos, mercados, pop-ups o propuestas gastronómicas concretas con nombre propio real (NUNCA rutas genéricas). Explica qué es (`synopsis`), por qué le puede gustar a Rebeca (`why`), dónde es exactamente (`place`) y precio aproximado (`price`). Si no hay novedad concreta ni vigente, NO pongas tarjeta de `gastro`.

PELÍCULAS DETECTADAS EN KINÉPOLIS CIUDAD DE LA IMAGEN:
{movies_json}

AGENDA Y OCIO DE MADRID (RSS):
{leisure_json}

CARTELERA VIGENTE DE LA SEMANA (reutilizable si no hay novedades concretas en esa subcategoría; descarta cualquier tarjeta genérica):
{prev_json}

ESQUEMA DE RESPUESTA JSON:
{{
  "especialidad": [
    {{
      "id": "esp-k1",
      "tag": "el-capricho",
      "subcat": "cine",
      "cardType": "cine",
      "formatLabel": "VOSE · Laser Ultra",
      "formatStyle": "background-color:#4a232b;color:#ffb4bc;",
      "title": "...",
      "synopsis": "...",
      "why": "...",
      "cta": "🍿 Ver pases en Kinépolis ↗",
      "url": "https://kinepolis.es/..."
    }}
  ]
}}
"""


def build_keys_and_charts_prompt(date_full: str, all_news: list[dict[str, Any]]) -> str:
    compact = [
        {
            "id": n.get("id"),
            "origin": n.get("origin"),
            "tag": n.get("tag"),
            "shortTitle": n.get("shortTitle"),
            "shortSummary": n.get("shortSummary"),
        }
        for n in all_news
    ]
    compact_json = json.dumps(compact, ensure_ascii=False, indent=1)

    return f"""Eres el editor de portada de «RESPIRO A LA CARTA» ({date_full}).
A partir de las noticias ya redactadas hoy, genera:
1. `threeKeys`: Exactamente 3 claves ejecutivas de 1 frase (lectura en 30 segundos):
   - `"1. Madrid (Km 0)"`
   - `"2. España (Tueste nacional)"`
   - `"3. Mundo (De importación)"`
2. `charts`: Entre 2 y 3 gráficos reales basados ÚNICAMENTE en cifras mencionadas en las noticias de hoy (no inventes estadísticas; si una noticia tiene cifras comparables, úsalas). Cada gráfico debe indicar el `newsId` de la noticia a la que se asocia.

NOTICIAS DE HOY:
{compact_json}

DEVUELVE ÚNICAMENTE JSON VÁLIDO:
{{
  "threeKeys": [
    {{"originLabel": "1. Madrid (Km 0)", "text": "..."}},
    {{"originLabel": "2. España (Tueste nacional)", "text": "..."}},
    {{"originLabel": "3. Mundo (De importación)", "text": "..."}}
  ],
  "charts": {{
    "chartEjemplo1": {{
      "newsId": "km0-1",
      "title": "📊 Título descriptivo",
      "type": "bar",
      "horizontal": true,
      "unit": " %",
      "labels": ["A", "B"],
      "values": [40, 20],
      "colors": ["#664891", "#8f5c38"]
    }}
  }}
}}
"""


def build_glossary_terms_prompt(
    date_full: str,
    all_news: list[dict[str, Any]],
    existing_terms: list[str],
) -> str:
    compact_news: list[dict[str, str]] = []
    for n in all_news:
        if not isinstance(n, dict):
            continue
        if n.get("tag") in ("cafe-tiempo", "youtea"):
            continue
        paragraphs = n.get("longParagraphs") or []
        excerpt = " ".join(str(p) for p in paragraphs[:3])[:650]
        compact_news.append({
            "id": str(n.get("id") or ""),
            "title": str(n.get("longTitle") or n.get("shortTitle") or ""),
            "lead": str(n.get("longLead") or n.get("shortSummary") or ""),
            "excerpt": excerpt,
        })
    news_json = json.dumps(compact_news, ensure_ascii=False, indent=1)
    existing_json = json.dumps(existing_terms, ensure_ascii=False)

    return f"""Eres el editor didáctico del «Glosario Vivo Nivel A1» de «RESPIRO A LA CARTA» ({date_full}).

OBJETIVO:
Revisa las noticias redactadas hoy e identifica como MÁXIMO 3 conceptos complejos GENUINAMENTE NUEVOS (de economía, ciencia y medicina, tecnología e IA, criptografía y ciberseguridad, espacio y física cuántica, matemáticas y datos, o geopolítica y derecho) que aparezcan mencionados hoy y NO estén ya cubiertos en la lista de términos existentes.
- Si todos los conceptos relevantes de hoy ya existen o no hay ninguno verdaderamente complejo y nuevo, devuelve exactamente `{{"terms": []}}`.
- Nunca dupliques conceptos ya existentes (ni con otro nombre o plural).

REGLA DE TONO OBLIGATORIA — NIVEL A1 (PRINCIPIANTE ABSOLUTO):
- Redacta para alguien que empieza completamente desde cero en esa materia.
- CERO jerga técnica sin explicar dentro de la propia definición.
- Español claro, cercano, cotidiano y preciso.
- Incluye siempre una analogía cotidiana vívida (`analogy`) y un ejemplo concreto de la vida real (`example`).
- En `aliases` incluye solo formas naturales específicas (>= 3 caracteres) que aparezcan en prensa española (nunca palabras genéricas como "ley", "plan" o "datos").

CATEGORÍAS PERMITIDAS (usa exactamente una de estas):
- "Economía"
- "Ciencia y Medicina"
- "Tecnología e IA"
- "Criptografía y Ciberseguridad"
- "Espacio y Física Cuántica"
- "Matemáticas y Datos"
- "Geopolítica y Derecho"

TÉRMINOS Y ALIAS YA EXISTENTES EN EL GLOSARIO (NO REPETIR):
{existing_json}

NOTICIAS DE HOY (EXTRACTO):
{news_json}

DEVUELVE ÚNICAMENTE JSON VÁLIDO (sin markdown ni texto extra):
{{
  "terms": [
    {{
      "id": "slug-ascii-en-minusculas",
      "term": "Nombre claro del concepto",
      "aliases": ["variante natural 1", "variante natural 2"],
      "category": "Categoría permitida",
      "shortDef": "Definición ultraclara de 1 frase en nivel A1.",
      "explanation": "Explicación de 2 a 4 frases cortas en español cotidiano sin jerga sin explicar.",
      "analogy": "Es como...",
      "example": "Ejemplo concreto de cómo se nota o aplica en la vida diaria."
    }}
  ]
}}
"""


def get_season_details(today: dt.date) -> dict[str, str]:
    """Return exact astronomical season details for Spain (Northern Hemisphere)."""
    m, d = today.month, today.day
    if (m == 12 and d >= 21) or m in (1, 2) or (m == 3 and d < 20):
        return {
            "key": "invierno",
            "name": "Invierno",
            "icon": "❄️",
            "label": "Novedades de invierno",
            "special": "❄️ Especial Invierno",
        }
    if (m == 3 and d >= 20) or m in (4, 5) or (m == 6 and d < 21):
        return {
            "key": "primavera",
            "name": "Primavera",
            "icon": "🌸",
            "label": "Novedades de primavera",
            "special": "🌸 Especial Primavera",
        }
    if (m == 6 and d >= 21) or m in (7, 8) or (m == 9 and d < 23):
        return {
            "key": "verano",
            "name": "Verano",
            "icon": "☀️",
            "label": "Novedades de verano",
            "special": "☀️ Especial Verano",
        }
    return {
        "key": "otono",
        "name": "Otoño",
        "icon": "🍂",
        "label": "Novedades de otoño",
        "special": "🍂 Especial Otoño",
    }


def get_season_info(today: dt.date) -> tuple[str, str]:
    info = get_season_details(today)
    return info["icon"], info["label"]


SPANISH_DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
SPANISH_MONTHS = [
    "", "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]


def format_spanish_date(today: dt.date) -> str:
    return f"{SPANISH_DAYS[today.weekday()]}, {today.day} de {SPANISH_MONTHS[today.month]} de {today.year}"
