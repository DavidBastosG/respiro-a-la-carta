// RESPIRO A LA CARTA — Widget 2x2 para iPhone / iPad (Scriptable)
// Lee automáticamente cada día: https://davidbastosg.github.io/respiro-a-la-carta/data/latest.json

const SITE_URL = "https://davidbastosg.github.io/respiro-a-la-carta/";
const DATA_URL = SITE_URL + "data/latest.json";

async function loadEdition() {
  try {
    const req = new Request(DATA_URL);
    req.timeoutInterval = 12;
    return await req.loadJSON();
  } catch (e) {
    return null;
  }
}

function shortDateFromMeta(dateFull) {
  if (!dateFull) return "HOY";
  // "Martes, 8 de diciembre de 2026" -> "8 DIC"
  const m = String(dateFull).match(/(\d{1,2})\s+de\s+([a-záéíóú]+)/i);
  if (m) {
    return `${m[1]} ${m[2].slice(0, 3).toUpperCase()}`;
  }
  return "HOY";
}

function pickHeadline(edition) {
  const news = Array.isArray(edition?.news) ? edition.news : [];
  // Prioriza la primera noticia de Tueste nacional (España)
  const mainNac = news.find((n) => n.origin === "nacional" && n.shortTitle);
  if (mainNac) return mainNac.shortTitle;
  const firstAny = news.find((n) => n.tag !== "cafe-tiempo" && n.shortTitle);
  if (firstAny) return firstAny.shortTitle;
  const key0 = edition?.threeKeys?.[0]?.text;
  return key0 || "Tu edición diaria ya está lista.";
}

function pickWeather(edition) {
  const news = Array.isArray(edition?.news) ? edition.news : [];
  const wCard = news.find((n) => n.madridWeather);
  const w = wCard?.madridWeather;
  if (!w) return "☕ Edición lista";
  const minT = String(w.minTemp || "").replace("°C", "°");
  const maxT = String(w.maxTemp || "").replace("°C", "°");
  return `${w.nowIcon || "☀️"} ${w.nowTemp || ""} · ${minT}/${maxT}`;
}

async function createWidget() {
  const edition = await loadEdition();
  const w = new ListWidget();
  w.url = SITE_URL;
  w.setPadding(13, 14, 12, 14);

  // Fondo degradado violeta editorial (a juego con el icono de la app)
  const grad = new LinearGradient();
  grad.colors = [new Color("#664891"), new Color("#3E2A5C")];
  grad.locations = [0, 1];
  grad.startPoint = new Point(0, 0);
  grad.endPoint = new Point(1, 1);
  w.backgroundGradient = grad;

  // 1. Cabecera: RESPIRO + Fecha corta
  const topRow = w.addStack();
  topRow.layoutHorizontally();
  topRow.centerAlignContent();

  const brand = topRow.addText("RESPIRO");
  brand.font = Font.boldSystemFont(11);
  brand.textColor = new Color("#F4EBD9");
  brand.textOpacity = 0.95;

  topRow.addSpacer();

  const dateBadge = topRow.addText(shortDateFromMeta(edition?.meta?.dateFull));
  dateBadge.font = Font.semiboldSystemFont(10);
  dateBadge.textColor = new Color("#E6D7F7");
  dateBadge.textOpacity = 0.9;

  w.addSpacer(6);

  // Línea sutil divisoria
  const rule = w.addStack();
  rule.size = new Size(0, 1);
  rule.backgroundColor = new Color("#FAF6F0", 0.22);

  w.addSpacer(7);

  // 2. Titular principal de portada (máx 4 líneas legibles en 2x2)
  const headlineText = edition ? pickHeadline(edition) : "Abre para cargar la edición de hoy";
  const headline = w.addText(headlineText);
  headline.font = Font.semiboldSystemFont(12.5);
  headline.textColor = new Color("#FAF6F0");
  headline.lineLimit = 4;
  headline.minimumScaleFactor = 0.85;

  w.addSpacer();

  // 3. Pie compacto: Tiempo de Madrid + total de noticias
  const bottomRow = w.addStack();
  bottomRow.layoutHorizontally();
  bottomRow.centerAlignContent();

  const weatherTxt = bottomRow.addText(pickWeather(edition));
  weatherTxt.font = Font.mediumSystemFont(10);
  weatherTxt.textColor = new Color("#F4EBD9");
  weatherTxt.textOpacity = 0.9;
  weatherTxt.lineLimit = 1;
  weatherTxt.minimumScaleFactor = 0.8;

  bottomRow.addSpacer();

  const count = Array.isArray(edition?.news) ? edition.news.length : 0;
  if (count > 0) {
    const countTxt = bottomRow.addText(`${count} art.`);
    countTxt.font = Font.semiboldSystemFont(9.5);
    countTxt.textColor = new Color("#E6D7F7");
    countTxt.textOpacity = 0.85;
  }

  // Refresco automático cada ~2 horas
  const nextRefresh = new Date();
  nextRefresh.setHours(nextRefresh.getHours() + 2);
  w.refreshAfterDate = nextRefresh;

  return w;
}

const widget = await createWidget();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentSmall();
}
Script.complete();
