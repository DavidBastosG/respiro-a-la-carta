# Biblia Editorial — RESPIRO A LA CARTA (Versión 1.0)

> **Propósito de este documento:** Definir de forma exacta e inequívoca qué noticias debe investigar, seleccionar, clasificar y redactar Gemini cada mañana para inyectarlas en `plantilla_congelada_v1_respiro_a_la_carta.html` sin alterar jamás el diseño ni el motor de la web.

---

## 1\. Identidad, Tono y Prohibiciones Absolutas

* **Cabecera:** *RESPIRO A LA CARTA — Actualidad recién hecha, exclusiva para Rebeca. Lo que hay que saber hoy, a sorbos y sin prisas.*  
* **Tono periodístico (con gancho, cercano y de nivel básico):** Estilo de periódico real de calidad, pero **vivo, interesante y fácil de entender** (en la línea de *BBC Mundo*, *El Orden Mundial* o una buena crónica dominical). **Cero tono de boletín oficial, teletipo o abogado** y cero titulares sopíferos. Se busca **gancho periodístico inteligente** (despertar curiosidad real y contar qué está en juego), sin caer nunca en el *clickbait* engañoso ni en el sensacionalismo.  
* **Regla de oro «Cero conocimientos previos» (construir cultura general paso a paso):** Asumir siempre un nivel básico en política, derecho, economía y actualidad continuada. Nunca hablar como si «todo el mundo ya supiera de qué va» un caso de corrupción, juicio, indulto, polémica o ley antigua. Cada vez que una noticia arrastre historia previa, incluir **dentro del propio cuerpo del artículo** una explicación breve y clara desde cero (*quiénes son, cómo empezó, qué se discute y qué significa lo de hoy*) y traducir al vuelo cualquier término técnico o jurídico en español normal.  
* **Neutralidad política estricta (contraste multifuente):** Antes de redactar, analizar el sesgo ideológico de cada diario presente en el lote RSS, contrastar perspectivas contrapuestas cuando varios medios cubren el mismo hecho, eliminar adjetivos y marcos partidistas tanto de izquierda como de derecha, separar siempre los hechos verificados de las opiniones o declaraciones atribuidas, y mantener un enfoque realista, equilibrado y con cero ideología política.  
* **Rigor técnico y Glosario Vivo Nivel A1:** Nunca suprimir ni infantilizar conceptos complejos reales (economía, ciencia, tecnología, IA, criptografía, espacio, física cuántica, matemáticas o derecho, p. ej. *ecuaciones postcuánticas*, *facilidad de depósito*). Conservar siempre el término exacto en el texto con una aclaración breve y natural de nivel principiante (A1) cuando fluya bien, apoyándose en el **Glosario Vivo** (`public/data/glossary.json`), cuyas fichas están escritas en nivel A1 (sin jerga sin explicar, con analogía cotidiana y ejemplo real) y se enriquecen automáticamente cada día con hasta 3 conceptos complejos nuevos relevantes.  
* **Prohibiciones inviolables (QA obligatorio antes de publicar):**  
  1. ❌ **CERO fútbol y CERO deportes** en ninguna sección.  
  2. ❌ **CERO moda, belleza, maquillaje o alfombras rojas** en *Café bombón*.  
  3. ❌ **CERO planes con alcohol, tardeo o fiesta nocturna** en *De temporada*.  
  4. ❌ **CERO espectáculos infantiles** en *El capricho* (todo orientado a adultos).  
  5. ❌ **CERO retos culturales** y **CERO encuestas**, salvo la encuesta integrada automáticamente en `hasBombonPoll: true` dentro de *Café bombón*.  
  6. ❌ **Prohibido apelotonar noticias:** Cada noticia relevante va en su propia tarjeta individual.  
  7. ❌ **Prohibido inventar URLs o enlazar a portadas genéricas / plataformas:** En `sources`, incluir ÚNICAMENTE enlaces verificados al artículo real completo en un medio de comunicación. Si no hay URL exacta verificada, dejar `sources: []`. Nunca poner enlaces a Netflix/HBO/Prime en *K-afé* o *Té rojo*.

---

## 2\. Regla de «¿Quién es quién?» (Exclusiones Fijas)

Incluir el array `whoIsWho` cuando en la noticia aparezcan políticos, jueces, líderes internacionales o figuras públicas relevantes que aporten contexto, con **cargo, descripción y enlace verificado a Wikipedia o perfil oficial**.

**NUNCA incluir ficha** para los 7 políticos que Rebeca ya conoce sobradamente:

1. Isabel Díaz Ayuso  
2. Santiago Abascal  
3. Alberto Núñez Feijóo  
4. Pedro Sánchez  
5. Ada Colau  
6. Irene Montero  
7. Pablo Iglesias

---

## 3\. Los 5 Orígenes y Ordenación de Portada

Dentro de cada Origen, las noticias se ordenan siempre de **mayor a menor relevancia** (tomando como referencia las portadas de los principales diarios del día).

| `origin` (clave JSON) | Nombre visible | Cobertura y fuentes prioritarias | Cuota diaria objetivo |
| :---- | :---- | :---- | :---- |
| `km0` | **Km 0** (Madrid) | Comunidad y Ayuntamiento de Madrid, movilidad/Metro/DGT, sanidad, Guardia Civil/Policía en Madrid, urbanismo (**único origen con `cafe-urbano`**) y el tiempo de Madrid en **`eltiempo.es`** \+ alertas AEMET. | **Mínimo 5 noticias \- Sin límite de noticias** (siempre 1 `cafe-tiempo` con `madridWeather`) |
| `origen` | **De origen** (Galicia) | Foco prioritario en **La Voz de Galicia** (incluyendo **Barbanza / Boiro**), **Google News Boiro**, operaciones antidroga/Guardia Civil/Policía, política gallega e innovación sanitaria. **Toda noticia específica de Boiro (no deportiva) va siempre en `origen`.** | **Mínimo 4 noticias \- Sin límite de noticias** |
| `nacional` | **Tueste nacional** (España) | Portadas de prensa nacional (*El País, El Mundo, ABC, El Confidencial, RTVE, Cadena SER, Europa Press, EFE*), tribunales, operaciones de Guardia Civil/Policía, precio diario de la luz PVPC, impuestos/vivienda/huelgas y economía/BCE. | **Mínimo 6 noticias \- Sin límite de noticias** |
| `importacion` | **De importación** (Mundo) | Conflictos internacionales, EE. UU./América, ciencia/medicina, IA/hardware, economía global, ONU/UE, divulgación *Curiosité*, *K-afé*, *Té rojo* y *Café bombón*. | **Mínimo 9 noticias \- Sin límite de noticias** |
| `especialidad` | **Especialidad de la casa** | Cartelera real de **Kinépolis Madrid Ciudad de la Imagen** \+ circo, teatro, musicales adultos \+ eventos de temporada, escape rooms, gastronomía y ocio sin alcohol en Madrid. | **Mínimo 8 películas. Mínimo 2 tarjetas de temporada. Mínimo 6 eventos de teatro, musicales y circo en total.** |

---

## 4\. Diccionario Estricto de las 17 Etiquetas (Reglas de Frontera)

No añadir subcategorías visibles extra en las noticias normales. La plantilla gestiona automáticamente qué se muestra en Corto, Largo u Oculto en los 4 menús (*Té matcha*, *Café con leche*, *Té negro*, *Desayuno completo*).

1. **`cafe-amargo`**: SOLO asesinatos, homicidios, muertes violentas, desapariciones, suicidios, tiroteos, atentados, armamento, guerras, Oriente Medio y conflictos armados graves. **PROHIBIDO usar para detenciones, arrestos, órdenes de detención, redadas ni desarticulaciones policiales** (todas esas van SIEMPRE en `cafe-cortado`), y prohibido para huelgas, borrascas o política.  
2. **`cafe-cortado`**: **TODAS** las detenciones, arrestos, órdenes de detención, intervenciones de Guardia Civil, Policía Nacional, Vigilancia Aduanera o fuerzas internacionales, desarticulaciones de bandas/tramas, operaciones antidroga e incautaciones.  
3. **`bubble-tea`**: Acontecimientos globales de relevancia internacional (ONU, cumbres mundiales, tendencias sociales globales) que no encajen en otra etiqueta más específica.  
4. **`cafe-americano`**: Actualidad de Estados Unidos, Donald Trump y noticias vinculadas directamente con el continente americano.  
5. **`cafe-espresso`**: Noticias prácticas de lectura rápida (transporte/Metro/DGT, precio de la luz PVPC, impuestos, vivienda, huelgas).  
6. **`k-afe`**: Estrenos recientes o recomendaciones muy concretas y poco conocidas **con títulos reales** de series o realities coreanos en Netflix, HBO o Prime Video, afines a sus gustos (estrategia, juegos mentales, thriller psicológico, drama judicial). **PROHIBIDO recomendar las series ya vistas de ejemplo:** *El juego del calamar* (*Squid Game*), *El plan del diablo* (*The Devil's Plan*), *The 8 Show*, *Así aprenderás* y *Tribunal de menores* (*Juvenile Justice*). Si hoy no hay ningún estreno o recomendación nueva que merezca la pena, omitir la tarjeta. **Sin enlaces a plataformas.**  
7. **`te-verde`**: Ciencia, medicina, salud pública, renovables, reino animal y sostenibilidad medioambiental.  
8. **`curiosite`**: Divulgación fascinante fuera del circuito informativo habitual (estilo *Muy Interesante*). Aplicar rotación semanal (ver Sección 6).  
9. **`cafe-tiempo`**: Previsión meteorológica semanal y fenómenos atmosféricos tomando como referencia **`eltiempo.es`**. Exclusiva de `origin: "km0"`.  
   * **REGLA:** La noticia `cafe-tiempo` con `origin: "km0"` debe incluir el objeto `madridWeather` (temperatura actual, icono, sensación térmica, máxima, mínima, lluvia, viento, alertas AEMET, 6 días y enlace por horas de `eltiempo.es/madrid.html?v=por_hora`).  
   * **Estilo de redacción específico:** La plantilla renderiza `cafe-tiempo` como **tarjeta meteorológica directa** (no como artículo de periódico). Redactar `longParagraphs` en **1–2 párrafos breves y prácticos** (sin ladillos `<h4>` ni `longLead` extenso).  
10. **`cafe-bombon`**: Priorizar **creadores de contenido** (YouTube, TikTok, Twitch, streamers, podcasts, Instagram) conocidos en España sobre cantantes o actores poco conocidos. **Cero moda, modelos, belleza o maquillaje.** Cada tarjeta lleva botones **`👍 Más noticias como esta` / `👎 Menos noticias como esta`** conectados al Google Form de Rebeca (cuando `BOMBON_SHEET_CSV_URL` está configurado) para ajustar las ediciones futuras.  
11. **`te-rojo`**: Estrenos o títulos destacados **con nombres concretos** de documentales y series de *true crime*, investigación criminal o asesinos en serie (Netflix, HBO, Prime). **Sin enlaces a plataformas.**  
12. **`te-economico`**: Economía global, bancos centrales (BCE/Fed), comercio y finanzas internacionales.  
13. **`cafe-maquina`**: Innovación tecnológica, hardware, baterías, robótica e hitos en inteligencia artificial.  
14. **`cafe-mezcla`**: Reservada EXCLUSIVAMENTE para noticias transversales que impacten de forma equitativa a **3 o más categorías principales** (p. ej., presupuestos regionales, formación de Gobierno, grandes paquetes judiciales/políticos).  
15. **`cafe-urbano`**: Arquitectura, urbanismo, soterramientos, peatonalizaciones y diseño urbano. **Exclusiva de `origin: "km0"`.**  
16. **`el-capricho`** *(en `especialidad`)*: Cartelera real de **Kinépolis Madrid Ciudad de la Imagen** \+ circo, teatro y musicales adultos de gran calidad en Madrid. La plantilla asigna automáticamente un diseño 3D distinto a cada subcategoría según `subcat` y `cardType`:  
    * Subcategorías internas (`subcat`):  
      * `cine` (`cardType: "cine"` → **tarjeta claqueta 3D oscura**): **Título \= nombre real de la película actualmente en cartel en Kinépolis Ciudad de la Imagen** (priorizar estrenos, VOSE, 4DX, IMAX, Laser Ultra, VIP). Sinopsis \+ por qué merece la pena \+ enlace oficial directo a la ficha de la película en `kinepolis.es`. **NUNCA incluir lugar ni precio orientativo en cine.**  
      * `circo` (`cardType: "stage"`, `pill2: "🎪 Circo"` → **tarjeta carpa 3D roja**): Circo adulto/contemporáneo con `place`, `price`, `why` y enlace oficial.  
      * `teatro` (`cardType: "stage"`, `pill2: "🎭 Musical"` o `"🎭 Teatro"` → **tarjeta telón 3D violeta**): Obras y musicales adultos muy bien valorados con `place`, `price`, `why` y enlace oficial.  
17. **`de-temporada`** *(en `especialidad`)*: Ocio temático en Madrid **sin alcohol ni fiesta nocturna/tardeo** (`cardType: "temporada"`). La plantilla aplica automáticamente un diseño 3D diferente según `subcat` (y en `eventos`/`ocio` toma la estación automáticamente de `meta.seasonIcon`):  
    * Subcategorías internas (`subcat`):  
      * `eventos` (`pill2: "✨ ..."` → **tarjeta 3D de la estación actual**): Eventos especiales de la estación actual (Navidad/invierno, primavera, verano, otoño, festivales culturales, luces inmersivas).  
      * `escape` (`pill2: "🔒 Escape Room"` → **tarjeta 3D candado pizarra/latón**): **Siempre icono de candado `🔒`** (nunca llave). Solo salas concretas con nombre propio (nunca genéricos tipo «Salas de escape en Madrid»), si hay estreno o temática alineada con los gustos de Rebeca (**investigación, crimen, asesinos, tensión SIN miedo/terror/sustos/actores, Harry Potter/magia, ingenio con tecnología**). Si no hay novedad o sala interesante, omitir la categoría ese día.  
      * `gastro` (`pill2: "🍽️ Gastronómico"` → **tarjeta 3D campana cloche/bistró**): Aperturas curiosas, obradores, cafeterías de especialidad, ramen, rutas dulces.  
      * `ocio` (`pill2` con icono de estación: `❄️` invierno / `🌸` primavera / `☀️` verano / `🍂` otoño → **tarjeta 3D de la estación actual**): Exposiciones inmersivas, talleres creativos, VR, salas de juego nuevas.

---

## 5\. Estándar de Redacción Dual (Corto vs. Largo) y Calidad de Desplegables

Toda noticia del array `news` debe traer **siempre** versión corta y versión larga redactadas de forma independiente:

1. **Versión Corta (`shortTitle` \+ `shortSummary`):**  
   * `shortTitle`: Titular **con gancho real y autosuficiente** que despierte curiosidad y deje claro de qué va sin usar nombres de casos en clave ni siglas sin explicar (prohibido abrir con fórmulas burocráticas tipo «El Gobierno en funciones aprueba…» o «La Audiencia Provincial dicta…»).  
   * `shortSummary`: 1 párrafo ágil y en lenguaje llano (45–75 palabras) que responda **qué ha pasado hoy + de qué iba este caso o tema + por qué importa**.  
2. **Versión Larga (`longTitle` \+ `longLead` \+ `longParagraphs`):**  
   * Formato de **artículo de periódico ameno, cercano y fácil de leer** (voz activa, ejemplos concretos y traducción inmediata de cada tecnicismo dentro de la propia frase).  
   * `longLead`: Entradilla periodística de 1–2 frases potentes con gancho que te sitúen al instante.  
   * `longParagraphs`: Entre **4 y 6 párrafos claros y con ritmo** divididos con **ladillos internos con gancho** (`<h4 class="article-subhead">Subtítulo</h4>`). Cuando la noticia trate un **caso de corrupción, juicio, imputación, indulto, escándalo, polémica política continuada o reforma compleja**, incluir obligatoriamente un ladillo integrado de contexto desde cero (p. ej. `De qué va esto (si te perdiste el principio)`) con quiénes son, cómo empezó, qué se discute con neutralidad y qué significa lo de hoy.  
3. **Desplegable `beginnerBox` («👶 Nivel principiante»):**  
   * Obligatorio en **corrupción, casos judiciales, juicios, indultos, polémicas políticas complejas, impuestos/pensiones/economía**, guerras, geopolítica, instituciones complejas (CGPJ, Supremo, ONU, BCE, Consejo de Seguridad) y ciencia/criptografía avanzada. Redactarlo como una mini-lección de cultura general (2–4 frases cristalinas).  
4. **Desplegable `moreContext` («🔎 Ampliar información»):**  
   * **REGLA ESTRICTA DE CALIDAD:** Incluir `moreContext` **ÚNICAMENTE** cuando existan datos ocultos o conceptos técnicos, jurídicos, médicos o económicos que pasan desapercibidos en la noticia y merezca la pena explicarlos **a nivel niño/principiante** (2–3 puntos sustanciosos en `<p>`).  
   * Si la noticia es sencilla o ya está cerrada (tiempo, *Curiosité*, *K-afé*, *Té rojo*, *Café bombón*, sucesos simples), poner **`moreContext: null`**. Nunca añadir frases de relleno.  
5. **Gráficos (`charts`):**  
   * Incluir **2 a 3 gráficos reales por edición** asociados a noticias con cifras comparables (presupuestos, datos económicos, encuestas, ciencia, gasto de defensa, etc.) usando el motor genérico de la plantilla.
6. **Píldora diaria «¿Té sabías esta?» (`funFact`):**  
   * Incluir **1 dato curioso real, verificado y sorprendente por edición** (cifras de impacto sobre el mundo en directo, cuerpo humano, animales, espacio, naturaleza o historia insólita) con su analogía cotidiana en `analogy`. Si algún día no viene en el JSON, la web usa automáticamente el banco curado de `public/datos-curiosos.js`.

---

## 6\. Cadencia Semanal (Cartelera los Jueves y Anti-Repetición sin Memoria Manual)

### A) Estrategia de *Especialidad de la casa* (Cine Kinépolis y Ocio)

* **Búsqueda diaria constante:** Cada día se revisa la cartelera real de estrenos en España / **Kinépolis Ciudad de la Imagen** (con respaldo automático en FilmAffinity cuando Kinépolis bloquea acceso automatizado) y los feeds diarios de teatro, musicales, circo y ocio de Madrid (`Madrid Secreto`, `Teatro Madrid`, `Espinof`, `Fotogramas`, `Google News`). Cada vez que haya estrenos o espectáculos nuevos, deben entrar en lugar de repetir siempre los mismos. **Solo se pueden reutilizar tarjetas de `especialidad` vigentes** cuando no haya novedades reales en esa subcategoría durante la semana.

### B) Anti-Repetición Estricta de Noticias y YouTea

* **Noticias (`news`):** Prohibido repetir noticias ya publicadas en las ediciones de los **últimos 3 días** (se filtran automáticamente por URL y por similitud de titular antes y después de redactar).
* **YouTea (`youtea`):** Prohibido repetir ningún vídeo (`videoId`) ya incluido en ediciones anteriores (filtro automático contra los **últimos 7 días**). Además, solo entran **vídeos completos** (sin Shorts, Reels ni clips cortos).

### B) Rotación Anti-Repetición Automática (Cero mantenimiento manual)

Para que *Curiosité*, *K-afé* y *Té rojo* nunca resulten repetitivos entre días aunque no exista un archivo editable en Drive:

* **Rotación temática de `curiosite` según el día de la semana:**  
  * **Lunes:** Biología, comportamiento animal o maravillas de la naturaleza.  
  * **Martes:** Astronomía, geología y secretos del planeta Tierra.  
  * **Miércoles:** Neurociencia, psicología humana y percepción.  
  * **Jueves:** Historia insólita, arqueología y civilizaciones antiguas.  
  * **Viernes:** Física cotidiana, química sorprendente e inventos curiosos.  
  * **Sábado y Domingo:** Grandes misterios científicos, oceanografía o paradojas matemáticas.  
* **Rotación de `k-afe` y `te-rojo`:** Priorizar siempre **estrenos y tendencias del mes en curso** o el título recién incorporado al catálogo en los últimos 30 días, alternando entre thrillers psicológicos, realities de estrategia y dramas judiciales en *K-afé*, y entre casos españoles/europeos e internacionales en *Té rojo*. Respetar siempre cualquier serie ya vista o preferencia que Rebeca haya comentado en la memoria de Gemini.

---

## 7\. Esquema Exacto del Objeto `DAILY_EDITION`

La Skill debe generar únicamente un objeto JavaScript válido para sustituir el bloque entre `/* === DAILY_EDITION_START === */` y `/* === DAILY_EDITION_END === */` en `plantilla_congelada_v1_respiro_a_la_carta.html`:

```js
const DAILY_EDITION = {
  meta: {
    dateFull: "DíaSemana, DD de mes de AAAA",
    publishTime: "8:00 AM",
    seasonIcon: "❄️", // OBLIGATORIO poner SOLO 1 emoji de la estación actual: "❄️" | "🌸" | "☀️" | "🍂" (controla el tema 3D estacional)
    seasonLabel: "Novedades de invierno" // Adaptar a la estación: invierno | primavera | verano | otoño
  },
  threeKeys: [
    { originLabel: "1. Madrid (Km 0)", text: "..." },
    { originLabel: "2. España (Tueste nacional)", text: "..." },
    { originLabel: "3. Mundo (De importación)", text: "..." }
  ],
  charts: {
    "chartIdUnico": {
      title: "📊 Título descriptivo del gráfico",
      type: "bar",          // "bar" | "line" | "doughnut"
      horizontal: true,     // true para barras horizontales
      unit: " M€",          // sufijo en el eje
      max: 60,              // opcional
      labels: ["A", "B"],
      values: [40, 20],
      colors: ["#664891", "#8f5c38"]
    }
  },
  news: [
    {
      id: "km0-1",
      origin: "km0",        // "km0" | "origen" | "nacional" | "importacion"
      tag: "cafe-mezcla",   // una de las 15 etiquetas de noticias
      chartId: "chartIdUnico", // opcional
      madridWeather: {      // SOLO en origin:"km0" + tag:"cafe-tiempo"
        nowTemp: "9°C",
        nowIcon: "☀️",
        nowCondition: "Despejado",
        feelsLike: "9°C",
        maxTemp: "12°C",
        minTemp: "4°C",
        rain: "0 mm",
        wind: "5 km/h",
        alertStatus: "Sin alertas activas (AEMET: Nivel verde)",
        alertLevel: "none", // "none" | "yellow" | "orange" | "red"
        dayUrl: "https://www.eltiempo.es/madrid.html?v=por_hora",
        forecast: [{ day: "Mar 8", icon: "☀️", max: "11°", min: "3°", rain: "10%" }]
      },
      shortTitle: "...",
      shortSummary: "...",
      longTitle: "...",
      longLead: "...",
      longParagraphs: ["Párrafo 1...", "<h4 class=\"article-subhead\">Ladillo</h4>Párrafo 2..."],
      beginnerBox: { title: "...", text: "..." }, // opcional o null
      whoIsWho: [{ name: "...", role: "...", desc: "...", wiki: "https://..." }], // opcional
      moreContext: "<p><strong>...</strong> ...</p>", // SOLO si aporta valor real; si no, null
      hasBombonPoll: false, // true SOLO en la tarjeta principal de cafe-bombon
      sources: [{ name: "Medio — Titular breve", url: "https://..." }] // SOLO URLs reales verificadas
    }
  ],
  especialidad: [
    {
      id: "esp-k1",
      tag: "el-capricho",   // "el-capricho" | "de-temporada"
      subcat: "cine",       // "cine" | "circo" | "teatro" | "eventos" | "escape" | "gastro" | "ocio"
      cardType: "cine",     // "cine" | "stage" | "temporada"
      pill2: "🎭 Musical",  // solo en stage y temporada
      formatLabel: "4DX · VOSE · VIP", // solo en cine
      formatStyle: "background-color:#4a232b;color:#ffb4bc;", // solo en cine
      title: "Título real de película o espectáculo",
      synopsis: "...",
      why: "...",
      place: "...",         // solo en stage y temporada (OMITIR en cine)
      price: "...",         // solo en stage y temporada (OMITIR en cine)
      cta: "Texto del botón ↗",
      url: "https://..."
    }
  ]
};
```

&nbsp;