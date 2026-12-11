// RESPIRO A LA CARTA — Cargador automático (pegar 1 sola vez en Scriptable)
const URL_WIDGET = "https://davidbastosg.github.io/respiro-a-la-carta/widget/respiro-widget.js";
const fm = FileManager.local();
const cache = fm.joinPath(fm.documentsDirectory(), "respiro-widget-cache.js");
let code = null;
try {
  const req = new Request(URL_WIDGET + "?t=" + Math.floor(Date.now() / 60000));
  req.timeoutInterval = 10;
  const fresh = await req.loadString();
  if (fresh && fresh.includes("RESPIRO A LA CARTA")) {
    code = fresh;
    fm.writeString(cache, code);
  }
} catch (e) {}
if (!code && fm.fileExists(cache)) code = fm.readString(cache);
if (code) {
  const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
  await new AsyncFn(code)();
} else {
  const w = new ListWidget();
  w.addText("Conéctate a internet la 1ª vez para cargar Respiro a la Carta.");
  Script.setWidget(w);
  Script.complete();
}
