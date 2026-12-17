// "Run live" on a skill room, a playlist and a shared set. main.js loads this file on teacher devices only, and it
// draws nothing unless the live_class flag is on (src/engage/flags.js).
import { engageFlags } from "../engage/flags.js";
import { BASE, ensureStylesheet, html, icon, toHtml } from "../util.js";

/** Where the button leads from this page, or "" when the page has nothing a room can ask. */
export function liveHrefFor(route, band, search = "") {
  const q = new URLSearchParams({ grades: band });
  if (route.view === "room" && route.domain && route.domain !== "Model-Test") {
    q.set("domain", route.domain);
    if (route.level) q.set("level", route.level);
  } else if (route.view === "play" && route.ids?.length > 1) q.set("ids", route.ids.join(","));
  else if (route.view === "set" && !route.id) {
    const ids = new URLSearchParams(search).get("ids");
    if (!ids) return "";
    q.set("ids", ids);
  } else return "";
  return `${BASE}/live-class?${q}`;
}

export async function mountRunLive(root, route, I, band, alive) {
  const href = liveHrefFor(route, band, location.search);
  if (!href || !(await engageFlags()).live_class || !alive() || root.querySelector("[data-run-live]")) return;
  void ensureStylesheet("live-class.css");
  const line = document.createElement("p");
  line.className = "lv-run no-print";
  line.innerHTML = toHtml(html`<a class="btn btn-primary" data-run-live href="${href}">${icon("wave")} ${I.T("Run live", "Hacer en vivo")}</a><span>${I.T("Students answer on their own devices. You show the class result.", "Cada estudiante responde en su dispositivo. Usted muestra el resultado de la clase.")}</span>`);
  root.querySelector("h1")?.after(line);
}
