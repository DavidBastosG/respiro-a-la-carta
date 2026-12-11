// RESPIRO A LA CARTA — Widget Periódico "Desayuno completo" para iPhone / iPad (Scriptable)
// Compatible automáticamente con tamaño 2×2 (Pequeño) y 4×2 (Mediano).
// Lee automáticamente cada día: https://davidbastosg.github.io/respiro-a-la-carta/data/latest.json
// Rota automáticamente cada ~30 min entre las noticias más relevantes del día.

const SITE_URL = "https://davidbastosg.github.io/respiro-a-la-carta/";
const DATA_URL = SITE_URL + "data/latest.json";

// Paleta exacta del menú "Desayuno completo"
const PALETTE = {
  bgOuterTop: "#EFE7FA",
  bgOuterBottom: "#E4D5F5",
  backPageBg: "#E6D9F5",
  backPageBorder: "#D2BDEC",
  sheetBg: "#FDFBFE",
  sheetBorder: "#D9C7F0",
  dogEarLight: "#E7DBF6",
  dogEarCrease: "#CBB4E8",
  mastheadRule: "#CCB6E8",
  mastheadRuleSoft: "#DFCFF4",
  mastheadTitle: "#553482",
  overline: "#7B6A94",
  cardBg: "#FFFFFF",
  cardBorder: "#E5DAF4",
  accent: "#664891",
  badgeBg: "#EEE4FB",
  badgeText: "#553482",
  inkMain: "#231A30",
  inkLead: "#5E4F75",
  weatherBg: "#F5EFFC",
  weatherBorder: "#DAC9F0",
  weatherText: "#3A2757",
  weatherMuted: "#65587A",
};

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

function longDateFromMeta(dateFull) {
  if (!dateFull) return "EDICIÓN DE HOY";
  return String(dateFull)
    .replace(/\s+de\s+\d{4}$/i, "")
    .toUpperCase();
}

// Selecciona las noticias más relevantes del día (portada de cada bloque principal),
// evitando el parte meteorológico (ya va en la barra inferior) y priorizando noticias no amargas.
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
    const candidates = news.filter(
      (n) => n && n.origin === orig.id && n.tag !== "cafe-tiempo" && n.shortTitle
    );
    if (!candidates.length) continue;

    // Prioridad: 1) Portada principal no amarga (o con gráfico editorial), 2) primera disponible
    const nonAmargo = candidates.filter((n) => n.tag !== "cafe-amargo");
    const pool = nonAmargo.length ? nonAmargo : candidates;
    const best = pool[0];

    featured.push({
      id: best.id || "",
      origin: orig.id,
      originLabel: orig.label,
      title: best.shortTitle,
      summary: best.shortSummary || best.longLead || "",
    });
  }

  if (!featured.length) {
    featured.push({
      id: "",
      origin: "",
      originLabel: "☕ Hoy",
      title: "Tu edición diaria ya está lista",
      summary: "Pulsa para leer las noticias más relevantes de hoy sin prisas.",
    });
  }
  return featured;
}

function pickWeather(edition, isMedium) {
  const news = Array.isArray(edition?.news) ? edition.news : [];
  const wCard = news.find((n) => n && n.madridWeather);
  const w = wCard?.madridWeather;
  if (!w) return "☕ Edición lista";

  const minT = String(w.minTemp || "").replace("°C", "°");
  const maxT = String(w.maxTemp || "").replace("°C", "°");
  const base = `${w.nowIcon || "☀️"} ${w.nowTemp || ""} · ${minT}/${maxT}`;
  if (!isMedium) return base;

  const cond = String(w.nowCondition || "")
    .replace(/\s*\([^)]*\)\s*/g, "")
    .trim();
  const shortCond = cond ? cond.split(",")[0].slice(0, 22) : "";
  return shortCond ? `${base} · Madrid (${shortCond.toLowerCase()})` : `${base} · Madrid`;
}

// Dibuja la hoja de papel con la esquina superior derecha doblada (efecto periódico)
function drawNewspaperSheetBg(isMedium) {
  const width = isMedium ? 680 : 380;
  const height = isMedium ? 280 : 310;
  const fold = isMedium ? 32 : 28;

  const ctx = new DrawContext();
  ctx.size = new Size(width, height);
  ctx.opaque = false;
  ctx.respectScreenScale = false;

  // Fondo papel claro de periódico
  ctx.setFillColor(new Color(PALETTE.sheetBg));
  ctx.fillRect(new Rect(0, 0, width, height));

  // Esquina superior derecha doblada (dog-ear)
  const backTri = new Path();
  backTri.move(new Point(width - fold, 0));
  backTri.addLine(new Point(width, 0));
  backTri.addLine(new Point(width, fold));
  backTri.closeSubpath();
  ctx.addPath(backTri);
  ctx.setFillColor(new Color(PALETTE.dogEarLight));
  ctx.fillPath();

  // Solapa interior doblada
  const flapTri = new Path();
  flapTri.move(new Point(width - fold, 0));
  flapTri.addLine(new Point(width - fold, fold));
  flapTri.addLine(new Point(width, fold));
  flapTri.closeSubpath();
  ctx.addPath(flapTri);
  ctx.setFillColor(new Color("#F4ECFC"));
  ctx.fillPath();

  // Pliegue sutil morado
  const crease = new Path();
  crease.move(new Point(width - fold, 0));
  crease.addLine(new Point(width - fold, fold));
  crease.addLine(new Point(width, fold));
  ctx.addPath(crease);
  ctx.setStrokeColor(new Color(PALETTE.dogEarCrease));
  ctx.setLineWidth(2);
  ctx.strokePath();

  return ctx.getImage();
}

function addDoubleRule(parent, topThick = true) {
  const r1 = parent.addStack();
  r1.size = new Size(0, topThick ? 1.2 : 0.7);
  r1.backgroundColor = new Color(topThick ? PALETTE.mastheadRule : PALETTE.mastheadRuleSoft);

  parent.addSpacer(1.2);

  const r2 = parent.addStack();
  r2.size = new Size(0, topThick ? 0.7 : 1.2);
  r2.backgroundColor = new Color(topThick ? PALETTE.mastheadRuleSoft : PALETTE.mastheadRule);
}

async function createWidget() {
  const edition = await loadEdition();
  const family = config.widgetFamily || "small";
  const isMedium = family === "medium" || family === "large";

  const w = new ListWidget();
  w.setPadding(isMedium ? 8 : 7, isMedium ? 9 : 7, isMedium ? 7 : 7, isMedium ? 9 : 7);

  // Marco exterior lavanda suave (Desayuno completo)
  const outerGrad = new LinearGradient();
  outerGrad.colors = [new Color(PALETTE.bgOuterTop), new Color(PALETTE.bgOuterBottom)];
  outerGrad.locations = [0, 1];
  outerGrad.startPoint = new Point(0, 0);
  outerGrad.endPoint = new Point(1, 1);
  w.backgroundGradient = outerGrad;

  // 1. Contenedor de hoja trasera (efecto periódico de varias páginas)
  const backSheet = w.addStack();
  backSheet.layoutVertically();
  backSheet.backgroundColor = new Color(PALETTE.backPageBg);
  backSheet.cornerRadius = 12;
  backSheet.borderColor = new Color(PALETTE.backPageBorder);
  backSheet.borderWidth = 0.75;
  backSheet.setPadding(0, 0, 2.5, 2.5);

  // Hoja principal de periódico
  const sheet = backSheet.addStack();
  sheet.layoutVertically();
  sheet.backgroundImage = drawNewspaperSheetBg(isMedium);
  sheet.cornerRadius = 11;
  sheet.borderColor = new Color(PALETTE.sheetBorder);
  sheet.borderWidth = 1;
  sheet.setPadding(isMedium ? 6 : 5, isMedium ? 9 : 7, isMedium ? 6 : 5, isMedium ? 9 : 7);

  // --- Cabecera exacta de la página (doble línea + subtítulo + RESPIRO A LA CARTA) ---
  addDoubleRule(sheet, true);
  sheet.addSpacer(2);

  const overRow = sheet.addStack();
  overRow.layoutHorizontally();
  overRow.addSpacer();
  const overTxt = overRow.addText(
    isMedium
      ? `DIARIO DIGITAL MATINAL · ${longDateFromMeta(edition?.meta?.dateFull)}`
      : `DIARIO MATINAL · ${shortDateFromMeta(edition?.meta?.dateFull)}`
  );
  overTxt.font = Font.boldSystemFont(isMedium ? 7 : 6.2);
  overTxt.textColor = new Color(PALETTE.overline);
  overTxt.lineLimit = 1;
  overTxt.minimumScaleFactor = 0.75;
  overRow.addSpacer();

  const titleRow = sheet.addStack();
  titleRow.layoutHorizontally();
  titleRow.addSpacer();
  const brandTxt = titleRow.addText("RESPIRO A LA CARTA");
  brandTxt.font = new Font("Georgia-Bold", isMedium ? 13.5 : 11);
  brandTxt.textColor = new Color(PALETTE.mastheadTitle);
  brandTxt.lineLimit = 1;
  brandTxt.minimumScaleFactor = 0.72;
  titleRow.addSpacer();

  sheet.addSpacer(2);
  addDoubleRule(sheet, false);

  sheet.addSpacer(isMedium ? 5 : 4);

  // --- Bloque de noticia estilo "Desayuno completo" (.newspaper-article) ---
  const featured = getFeaturedArticles(edition);
  const slot = Math.floor(Date.now() / (30 * 60 * 1000)) % featured.length;
  const item = featured[slot];
  const titleHint = item && item.title ? `&t=${encodeURIComponent(String(item.title).slice(0, 48))}` : "";
  const deepUrl = item && item.id
    ? `${SITE_URL}?menu=desayuno&article=${encodeURIComponent(item.id)}${item.origin ? `&origin=${encodeURIComponent(item.origin)}` : ""}${titleHint}`
    : SITE_URL;
  w.url = deepUrl;

  const articleCard = sheet.addStack();
  articleCard.url = deepUrl;
  articleCard.layoutVertically();
  articleCard.backgroundColor = new Color(PALETTE.cardBg);
  articleCard.cornerRadius = 6;
  articleCard.borderColor = new Color(PALETTE.cardBorder);
  articleCard.borderWidth = 0.8;
  articleCard.setPadding(0, 0, isMedium ? 5 : 4, 0);

  // Filete superior morado (como border-top: 3px solid var(--accent))
  const accentTop = articleCard.addStack();
  accentTop.size = new Size(0, 2.5);
  accentTop.backgroundColor = new Color(PALETTE.accent);

  const articleInner = articleCard.addStack();
  articleInner.layoutVertically();
  articleInner.setPadding(isMedium ? 4 : 3.5, isMedium ? 7 : 5.5, 0, isMedium ? 7 : 5.5);

  // Etiqueta de sección + paginador
  const kickerRow = articleInner.addStack();
  kickerRow.layoutHorizontally();
  kickerRow.centerAlignContent();

  const badge = kickerRow.addStack();
  badge.backgroundColor = new Color(PALETTE.badgeBg);
  badge.cornerRadius = 3;
  badge.setPadding(1.5, 4, 1.5, 4);

  const kickerTxt = badge.addText(item.originLabel.toUpperCase());
  kickerTxt.font = Font.boldSystemFont(isMedium ? 7.5 : 6.8);
  kickerTxt.textColor = new Color(PALETTE.badgeText);
  kickerTxt.lineLimit = 1;

  kickerRow.addSpacer();

  if (featured.length > 1) {
    const pagerTxt = kickerRow.addText(`${slot + 1}/${featured.length}`);
    pagerTxt.font = Font.semiboldSystemFont(isMedium ? 7.5 : 6.8);
    pagerTxt.textColor = new Color(PALETTE.overline);
  }

  articleInner.addSpacer(isMedium ? 3 : 2.5);

  // Titular editorial serif
  const headlineTxt = articleInner.addText(item.title);
  headlineTxt.font = new Font("Georgia-Bold", isMedium ? 11.2 : 9.8);
  headlineTxt.textColor = new Color(PALETTE.inkMain);
  headlineTxt.lineLimit = isMedium ? 2 : 3;
  headlineTxt.minimumScaleFactor = 0.82;

  // Entradilla con barra vertical morada a la izquierda (.article-lead)
  if (item.summary) {
    articleInner.addSpacer(isMedium ? 3 : 2.5);

    const leadRow = articleInner.addStack();
    leadRow.layoutHorizontally();
    leadRow.topAlignContent();

    const leadBar = leadRow.addStack();
    leadBar.size = new Size(2.2, isMedium ? 22 : 18);
    leadBar.backgroundColor = new Color(PALETTE.accent);
    leadBar.cornerRadius = 1;

    leadRow.addSpacer(5);

    const sumTxt = leadRow.addText(item.summary);
    sumTxt.font = new Font("Georgia-Italic", isMedium ? 9.2 : 8.2);
    sumTxt.textColor = new Color(PALETTE.inkLead);
    sumTxt.lineLimit = 2;
    sumTxt.minimumScaleFactor = 0.84;
  }

  w.addSpacer(4);
  w.addSpacer();

  // 2. Barra inferior del tiempo separada
  const weatherBar = w.addStack();
  weatherBar.layoutHorizontally();
  weatherBar.centerAlignContent();
  weatherBar.backgroundColor = new Color(PALETTE.weatherBg);
  weatherBar.cornerRadius = 9;
  weatherBar.borderColor = new Color(PALETTE.weatherBorder);
  weatherBar.borderWidth = 0.9;
  weatherBar.setPadding(isMedium ? 4 : 3.5, isMedium ? 9 : 7, isMedium ? 4 : 3.5, isMedium ? 9 : 7);

  const weatherTxt = weatherBar.addText(pickWeather(edition, isMedium));
  weatherTxt.font = Font.boldSystemFont(isMedium ? 9.5 : 8.5);
  weatherTxt.textColor = new Color(PALETTE.weatherText);
  weatherTxt.lineLimit = 1;
  weatherTxt.minimumScaleFactor = 0.78;

  weatherBar.addSpacer();

  const count = Array.isArray(edition?.news) ? edition.news.length : 0;
  if (count > 0) {
    const countTxt = weatherBar.addText(`${count} art.`);
    countTxt.font = Font.boldSystemFont(isMedium ? 9 : 8.2);
    countTxt.textColor = new Color(PALETTE.accent);
    countTxt.lineLimit = 1;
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
