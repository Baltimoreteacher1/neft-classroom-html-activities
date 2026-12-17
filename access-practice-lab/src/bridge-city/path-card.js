// The one place other pages meet Bridge City: the "Today's episode" card on the home pages and the episode list on /road.
// Loaded after the page is on screen. While a band is switched off nothing is added and nothing changes.
import { ensureStylesheet, html, raw, todayISO, toHtml } from "../util.js";
import { loadCalendar, loadPathIndex, openBands, pathHref } from "./load.js";
import { EPISODES, epId, pathBandOf, standing } from "./model.js";
import { loadCity } from "./state.js";

const ready = async (content) => {
  const band = pathBandOf(content);
  if (!(await openBands(location.search)).includes(band)) return null;
  const [index, calendar] = await Promise.all([loadPathIndex(), loadCalendar(), ensureStylesheet("bridge-city.css")]);
  const own = loadCity().bands[band];
  return { band, index: index[band], own, st: standing(own, todayISO(), calendar.off), seasons: calendar.seasons };
};
const node = (body) => {
  const t = document.createElement("template");
  t.innerHTML = toHtml(body);
  return t.content.firstElementChild;
};

/** `after` is the element the card follows. `content` is the band of the page, or "" on the grade chooser (no card there). */
export async function mountPathCard(root, I, content, after) {
  if (!content || !after) return;
  const p = await ready(content).catch(() => null);
  if (!p || !after.isConnected || root.querySelector("[data-bc-card]")) return;
  const [{ panelArt }, { loadEpisode }] = await Promise.all([import("./art-places.js"), import("./load.js")]);
  const id = epId(Math.min(p.st.next, EPISODES));
  const ep = await loadEpisode(p.band, id);
  if (!ep || !after.isConnected) return;
  const wait = p.st.state !== "ready";
  after.after(
    node(html`<aside class="bc-home-card" data-bc-card aria-labelledby="bcCard"><div class="bc-pic" aria-hidden="true">${raw(panelArt(ep.open[0], p.band))}</div>
      <div><p class="bc-small">${I.T("Bridge City", "Ciudad Puente")} · ${wait ? I.T("Done for today", "Listo por hoy") : I.T("Today’s episode", "El episodio de hoy")}</p>
        <h2 id="bcCard">${wait ? I.T("Visit your city", "Visita tu ciudad") : I.T(ep.title[0], ep.title[1])}</h2>
        <p><a class="btn btn-primary" href="${pathHref(p.band, wait ? "" : id, content)}">${wait ? I.T("Open the city", "Abrir la ciudad") : I.T("Open the episode", "Abrir el episodio")}</a> ${wait ? "" : html`<a class="btn" href="${pathHref(p.band, "", content)}">${I.T("See the city", "Ver la ciudad")}</a>`}</p></div></aside>`),
  );
}

/** The same twelve weeks as a list: five episodes under each Road week. */
export async function mountRoadEpisodes(root, I, content) {
  const p = await ready(content).catch(() => null);
  if (!p || !root.isConnected || root.querySelector("[data-bc-road]")) return;
  const weeks = Array.from({ length: 12 }, (_, w) => Array.from({ length: 5 }, (_, i) => epId(w * 5 + i + 1)).filter((id) => p.index[id]));
  root.append(
    node(html`<section class="panel bc-road" data-bc-road aria-labelledby="bcRoad"><h2 id="bcRoad">${I.T("The same weeks in Bridge City", "Las mismas semanas en Ciudad Puente")}</h2>
      <ol>${weeks.map((ids, w) => html`<li><strong>${I.T(`Week ${w + 1}`, `Semana ${w + 1}`)}</strong> <span class="bc-small">${I.T(...p.seasons[Math.floor(w / 4)].name)}</span><ul>${ids.map((id) => html`<li><a href="${pathHref(p.band, id, content)}">${I.T(p.index[id][0], p.index[id][1])}</a>${p.own?.done?.[id] ? html` · ${I.T("done", "hecho")}` : ""}</li>`)}</ul></li>`)}</ol></section>`),
  );
}
