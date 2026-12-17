// Bridge City hidden words (flag memorable_hidden_words). A picture hunt that sits BESIDE a Free Explore activity, in its own
// layer: it never reads, edits or grades the activity, and the activity's questions and answers are not touched. A week's words
// are authored in content/city/hidden-words.json; finding them all opens that week's side story (deterministic, no chance).
// Everything stays on this device (moments.js keeps the found words).
import { announce, BASE, ensureStylesheet, html, icon, raw, toHtml, todayISO } from "../util.js";
import { loadIndex } from "../content.js";
import { i18nFor } from "../i18n.js";
import { propPicture } from "./art-props.js";
import { loadCalendar, loadHidden, momentFlags, pathHref } from "./load.js";
import { PROPS } from "./names.js";
import {
  choicesFor,
  foundIn,
  huntOf,
  huntsFor,
  loadMoments,
  markFound,
  saveMoments,
  weekData,
} from "./moments.js";
import { seasonOf, standing, weekOf } from "./model.js";
import { panelHTML } from "./player.js";
import { loadCity } from "./state.js";
import { pick } from "./task-ui.js";

const wordOf = (word) => ({ en: word.w[0], es: word.w[1] });
const node = (body) => {
  const t = document.createElement("template");
  t.innerHTML = toHtml(body);
  return t.content.firstElementChild;
};

// ── beside an activity ───────────────────────────────────────────────────────
/** Called by main.js after an activity page is on screen. Adds nothing unless the flag is on and a word is hidden here. */
export async function mountHidden(root, ctx) {
  const id = ctx.route?.id;
  if (!id || root.querySelector("[data-bc-hidden]")) return;
  if (!(await momentFlags(location.search)).memorable_hidden_words) return;
  const [data, calendar] = await Promise.all([loadHidden(), loadCalendar()]);
  const m = loadMoments();
  const hunts = huntsFor(data, id, loadCity(), m, todayISO(), calendar.off);
  if (!hunts.length || !root.isConnected || root.querySelector("[data-bc-hidden]")) return;
  const I = i18nFor(ctx);
  await ensureStylesheet("bridge-city.css");
  const rows = hunts.flatMap((h) => h.words.map((word) => ({ ...h, word })));
  const box = node(
    html`<aside class="bc-hidden" data-bc-hidden aria-labelledby="bcHid">
      <h2 id="bcHid">${icon("search")} ${I.T("Word hunt", "Cacería de palabras")}</h2>
      <p class="bc-small">
        ${I.T("A small game next to this activity. It does not change your answers.", "Un juego pequeño junto a esta actividad. No cambia tus respuestas.")}
      </p>
      ${rows.map(({ band, week, word }) => huntHTML(I, data, week, word, band))}
    </aside>`,
  );
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-bc-pick]");
    if (!b) return;
    const set = b.closest("[data-bc-hunt]");
    const { band, week, prop } = set.dataset;
    const note = set.querySelector("[data-bc-hunt-note]");
    if (b.dataset.bcPick !== prop) {
      b.classList.add("is-tried");
      note.textContent = I.S(
        "Not that one. Read the clue again and look once more.",
        "Esa no. Lee la pista otra vez y mira de nuevo.",
      );
      return;
    }
    const now = loadMoments();
    saveMoments(markFound(now, band, Number(week), prop));
    const word = weekData(data, Number(week)).words.find((x) => x.prop === prop);
    const hunt = huntOf(data, band, Number(week), now);
    b.classList.add("is-found");
    set.querySelectorAll("[data-bc-pick]").forEach((x) => x.setAttribute("aria-disabled", "true"));
    note.textContent = I.S(
      `Found: ${wordOf(word).en}, ${wordOf(word).es}. ${hunt.done ? "That was the last word of the week. A side story is open in your city." : `${hunt.left} left this week.`}`,
      `Encontraste: ${wordOf(word).en}, ${wordOf(word).es}. ${hunt.done ? "Era la última palabra de la semana. Hay una historia nueva abierta en tu ciudad." : `Faltan ${hunt.left} esta semana.`}`,
    );
    announce(note.textContent, { toast: false });
    if (hunt.done)
      note.insertAdjacentHTML(
        "afterend",
        toHtml(
          html`<p>
            <a class="btn btn-primary" href="${pathHref(band, `side/${week}`)}"
              >${I.T("Read the side story", "Leer la historia nueva")}</a
            >
          </p>`,
        ),
      );
  });
  root.append(box);
}

function huntHTML(I, data, week, word, band) {
  const w = weekData(data, week);
  return html`<fieldset
    class="bc-hunt"
    data-bc-hunt
    data-band="${band}"
    data-week="${week}"
    data-prop="${word.prop}"
  >
    <legend>${I.T("Clue:", "Pista:")} ${pick(I, word.clue)}</legend>
    <div class="bc-hunt-row">
      ${choicesFor(word, w, PROPS).map((p) => html`<button type="button" class="bc-hunt-pick" data-bc-pick="${p}" aria-label="${p}" lang="en">${raw(propPicture(p))}</button>`)}
    </div>
    <p role="status" class="bc-small" data-bc-hunt-note></p>
  </fieldset>`;
}

// ── on the city screen ───────────────────────────────────────────────────────
const titleOf = (rows, id) => rows.find((r) => r[0] === id)?.[1] || id;
async function hosts(data, band, week) {
  const index = await loadIndex().catch(() => null);
  const rows = Object.values(index?.bands || {}).flatMap((b) =>
    Object.entries(b.domains || {}).flatMap(([domain, d]) =>
      Object.entries(d.levels || {}).flatMap(([level, L]) =>
        L.activities.map((r) => [r[0], r[1], domain, level]),
      ),
    ),
  );
  const ids = [...new Set(Object.values(data.hosts[band][week]))];
  return ids.map((id) => ({ id, title: titleOf(rows, id), row: rows.find((r) => r[0] === id) }));
}

/** The "Hidden words this week" card on the city screen: what is found, where the rest hide, and the side story. */
export async function mountCityHunt(root, ctx) {
  const { band } = ctx.route;
  if (!(await momentFlags(location.search)).memorable_hidden_words) return;
  const [data, calendar] = await Promise.all([loadHidden(), loadCalendar()]);
  const b = loadCity().bands[band];
  const host = root.querySelector(".bc-today");
  if (!b?.start || !host || root.querySelector("[data-bc-city-hunt]")) return;
  const week = weekOf(Math.min(standing(b, todayISO(), calendar.off).next, 60));
  const m = loadMoments();
  const hunt = huntOf(data, band, week, m);
  const places = await hosts(data, band, week);
  if (!host.isConnected || root.querySelector("[data-bc-city-hunt]")) return;
  const I = i18nFor(ctx);
  host.after(
    node(
      html`<section class="bc-hunt-city" data-bc-city-hunt aria-labelledby="bcHunt">
        <h2 id="bcHunt">${I.T("Hidden words this week", "Palabras escondidas esta semana")}</h2>
        <p>
          ${I.T(`${hunt.found.length} of ${hunt.words.length} found. Each one hides next to a Free Explore activity. Read the clue and pick the picture.`, `${hunt.found.length} de ${hunt.words.length} encontradas. Cada una se esconde junto a una actividad de Exploración libre. Lee la pista y elige la imagen.`)}
        </p>
        <ul class="bc-hunt-words" role="list">
          ${hunt.words.map((x) => html`<li class="${hunt.found.includes(x.prop) ? "is-found" : ""}">${hunt.found.includes(x.prop) ? html`${raw(propPicture(x.prop))}<span><strong lang="en">${x.w[0]}</strong> <span lang="es">${x.w[1]}</span></span>` : html`<span class="bc-hunt-blank" aria-hidden="true">?</span><span>${pick(I, x.clue)}</span>`}</li>`)}
        </ul>
        ${
          hunt.done
            ? html`<p>
                <a class="btn btn-primary" href="${pathHref(band, `side/${week}`)}"
                  >${I.T("Read the side story", "Leer la historia nueva")}</a
                >
              </p>`
            : html`<p class="bc-small">
                  ${I.T("Look under these activities:", "Busca debajo de estas actividades:")}
                </p>
                <ul>
                  ${places.map((p) => html`<li>${p.row ? html`<a href="${BASE}/${p.row[2]}/${p.row[3]}/${p.id}">${p.title}</a>` : p.title}</li>`)}
                </ul>`
        }
      </section>`,
    ),
  );
}

// ── the side story ───────────────────────────────────────────────────────────
/** /path/<band>/side/<week>: opens only when every word of that week is found on this device. */
export function sideHTML(I, data, band, week, step, m = loadMoments()) {
  const w = weekData(data, week);
  const back = html`<p class="bc-back">
    <a class="btn small" href="${pathHref(band)}"
      >${icon("arrow-left")} ${I.T("Back to the city", "Volver a la ciudad")}</a
    >
  </p>`;
  if (!w || !huntOf(data, band, week, m).done)
    return html`<div class="bc bc-side">
      ${back}
      <h1 tabindex="-1" data-bc-focus>
        ${I.T("This story is still closed", "Esta historia sigue cerrada")}
      </h1>
      <p>
        ${I.T("Find all the hidden words of the week to open it.", "Encuentra todas las palabras escondidas de la semana para abrirla.")}
      </p>
    </div>`;
  const panels = w.side.panels;
  const i = Math.max(0, Math.min(panels.length - 1, step));
  const art = { stage: seasonOf(week * 5) - 1 };
  return html`<div class="bc bc-side" data-bc-side="${week}">
    ${back}
    <h1 tabindex="-1">${pick(I, w.side.title)}</h1><p class="bc-small">${I.T(`Part ${i + 1} of ${panels.length}`, `Parte ${i + 1} de ${panels.length}`)}</p>
    ${panelHTML(I, panels[i], band, art)}
    <div class="bc-nav">
      <button
        type="button"
        class="btn btn-big"
        data-bc="side"
        data-v="-1"
        data-fk="side-back"
        ${i ? "" : raw('aria-disabled="true"')}
      >
        ${I.T("Back", "Atrás")}
      </button>
      ${i < panels.length - 1 ? html`<button type="button" class="btn btn-primary btn-big" data-bc="side" data-v="1" data-fk="side-next">${I.T("Next", "Siguiente")}</button>` : html`<a class="btn btn-primary btn-big" href="${pathHref(band)}">${I.T("Back to the city", "Volver a la ciudad")}</a>`}
    </div>
  </div>`;
}
