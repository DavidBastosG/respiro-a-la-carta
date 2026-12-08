// RESPIRO A LA CARTA — Widget 2x2 para iPhone / iPad (Scriptable)
// Lee automáticamente cada día: https://davidbastosg.github.io/respiro-a-la-carta/data/latest.json
// Rota automáticamente cada ~30 min entre las noticias más destacadas del día.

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
  const m = String(dateFull).match(/(\d{1,2})\s+de\s+([a-záéíóú]+)/i);
  if (m) return `${m[1]} ${m[2].slice(0, 3).toUpperCase()}`;
  return "HOY";
}

function getFeaturedArticles(edition) {
  const news = Array.isArray(edition?.news) ? edition.news : [];
  const origins = [
    { id: "nacional", label: "🇪🇸 Nacional" },
    { id: "importacion", label: "🌍 Mundo" },
    { id: "km0", label: "📍 Madrid" },
    { id: "origen", label: "🌊 Galicia" },
  ];
  const featured = [];
  for (const orig of origins) {
    const first = news.find(
      (n) => n.origin === orig.id && n.tag !== "cafe-tiempo" && n.shortTitle
    );
    if (first) {
      featured.push({
        originLabel: orig.label,
        title: first.shortTitle,
        summary: first.shortSummary || "",
      });
    }
  }
  if (!featured.length) {
    featured.push({
      originLabel: "☕ Hoy",
      title: "Tu edición diaria ya está lista",
      summary: "Pulsa para leer las noticias de hoy sin prisas.",
    });
  }
  return featured;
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
  w.setPadding(12, 13, 11, 13);

  // Degradado violeta luminoso (inspirado en el tema de la app, menos oscuro)
  const grad = new LinearGradient();
  grad.colors = [
    new Color("#8662B8"),
    new Color("#684896"),
    new Color("#51367A"),
  ];
  grad.locations = [0, 0.55, 1];
  grad.startPoint = new Point(0, 0);
  grad.endPoint = new Point(1, 1);
  w.backgroundGradient = grad;

  // 1. Cabecera editorial completa: RESPIRO A LA CARTA + Fecha
  const topRow = w.addStack();
  topRow.layoutHorizontally();
  topRow.centerAlignContent();

  const brand = topRow.addText("RESPIRO A LA CARTA");
  brand.font = new Font("Georgia-Bold", 9.5);
  brand.textColor = new Color("#FAF6F0");
  brand.lineLimit = 1;
  brand.minimumScaleFactor = 0.72;

  topRow.addSpacer(4);

  const dateBadge = topRow.addText(shortDateFromMeta(edition?.meta?.dateFull));
  dateBadge.font = Font.semiboldSystemFont(8.5);
  dateBadge.textColor = new Color("#EFE4FC");
  dateBadge.lineLimit = 1;

  w.addSpacer(5);

  const rule = w.addStack();
  rule.size = new Size(0, 1);
  rule.backgroundColor = new Color("#FAF6F0", 0.28);

  w.addSpacer(5);

  // 2. Rotación automática cada 30 minutos entre las noticias más destacadas
  const featured = getFeaturedArticles(edition);
  const slot = Math.floor(Date.now() / (30 * 60 * 1000)) % featured.length;
  const item = featured[slot];

  const kickerRow = w.addStack();
  kickerRow.layoutHorizontally();
  kickerRow.centerAlignContent();

  const kicker = kickerRow.addText(item.originLabel.toUpperCase());
  kicker.font = Font.boldSystemFont(8);
  kicker.textColor = new Color("#F5E6C8");
  kicker.lineLimit = 1;

  kickerRow.addSpacer();

  if (featured.length > 1) {
    const pager = kickerRow.addText(`${slot + 1}/${featured.length}`);
    pager.font = Font.mediumSystemFont(8);
    pager.textColor = new Color("#E9DDFB");
    pager.textOpacity = 0.85;
  }

  w.addSpacer(3);

  // Titular con tipografía serif de artículo (Georgia-Bold)
  const titleTxt = w.addText(item.title);
  titleTxt.font = new Font("Georgia-Bold", 11.5);
  titleTxt.textColor = new Color("#FFFFFF");
  titleTxt.lineLimit = 3;
  titleTxt.minimumScaleFactor = 0.85;

  if (item.summary) {
    w.addSpacer(3);
    const sumTxt = w.addText(item.summary);
    sumTxt.font = Font.regularSystemFont(9.5);
    sumTxt.textColor = new Color("#F3ECF9");
    sumTxt.textOpacity = 0.92;
    sumTxt.lineLimit = 2;
    sumTxt.minimumScaleFactor = 0.85;
  }

  w.addSpacer();

  // 3. Pie compacto: Tiempo de Madrid + total de noticias
  const bottomRow = w.addStack();
  bottomRow.layoutHorizontally();
  bottomRow.centerAlignContent();

  const weatherTxt = bottomRow.addText(pickWeather(edition));
  weatherTxt.font = Font.mediumSystemFont(9.5);
  weatherTxt.textColor = new Color("#FAF6F0");
  weatherTxt.textOpacity = 0.92;
  weatherTxt.lineLimit = 1;
  weatherTxt.minimumScaleFactor = 0.8;

  bottomRow.addSpacer();

  const count = Array.isArray(edition?.news) ? edition.news.length : 0;
  if (count > 0) {
    const countTxt = bottomRow.addText(`${count} art.`);
    countTxt.font = Font.semiboldSystemFont(9);
    countTxt.textColor = new Color("#EFE4FC");
    countTxt.textOpacity = 0.9;
  }

  // Pedir a iOS refresco cada ~25 min para rotar a la siguiente destacada
  w.refreshAfterDate = new Date(Date.now() + 25 * 60 * 1000);

  return w;
}

const widget = await createWidget();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentSmall();
}
Script.complete();
