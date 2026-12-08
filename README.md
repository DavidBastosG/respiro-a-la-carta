# ☕ RESPIRO A LA CARTA — PWA + Generador Diario Automático

Diario digital matinal exclusivo para **Rebeca**, 100 % gratuito y desatendido en la nube:
- **Frontend PWA** (`public/`): Plantilla congelada v1 con carga dinámica de `data/latest.json`, hemeroteca navegable (`data/archive/YYYY-MM-DD.json`) e instalable en móvil y tablet.
- **Motor híbrido Python** (`scripts/`): Recopila fuentes gratuitas (RSS oficiales de prensa en Madrid, Galicia, España y Mundo + tiempo real de Madrid vía Open-Meteo + cartelera de Kinépolis Ciudad de la Imagen) y redacta los bloques editoriales en 5–6 llamadas enfocadas con Gemini API (capa gratuita) + validador QA automático según `docs/BIBLIA_EDITORIAL.md`.
- **Automatización** (`.github/workflows/`):
  - `daily-edition.yml`: Corre cada madrugada a las **05:45 UTC** (06:45 invierno / 07:45 verano) y publica la edición en la rama `gh-pages` sin ensuciar `main`.
  - `deploy-site.yml`: Publica cambios de diseño/PWA conservando la hemeroteca intacta.

## Puesta en marcha (1 solo paso pendiente)

1. Crea una clave gratuita en [Google AI Studio](https://aistudio.google.com/apikey).
2. Añádela en este repositorio en **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `GEMINI_API_KEY`
   - Value: tu clave de AI Studio.
3. (Opcional) Lanza la primera edición real desde **Actions → Daily Edition Generator → Run workflow**.

## Instalación en móvil y tablet (Rebeca)

1. Abre la URL de GitHub Pages en **Safari** (iPhone/iPad) o **Chrome** (Android).
2. Pulsa **Compartir → Añadir a pantalla de inicio** (iOS) o **Menú → Instalar aplicación** (Android).
3. Cada mañana a las 08:00 tendrá la edición nueva lista al instante, además de un selector de fecha en la esquina superior derecha para consultar días anteriores.
