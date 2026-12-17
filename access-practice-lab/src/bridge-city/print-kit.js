// /path/<band>/print-kit: the classroom in real life (flag memorable_printables). A city map poster, a bridge poster with the
// four stages to colour in, cut-out character cards and a Family Night kit (agenda, projector script, handouts in English and
// Spanish). Everything is drawn on this device from the same art kit the students see. A4 and Letter both work: the sheets are
// sized in the page, not in a paper size. Copy: content/city/kit.json. Print rules: bridge-city-kit.css.
import { html, icon, raw, toHtml } from "../util.js";
import { figure } from "./art-cast.js";
import { NO, at, circle, frame, line, oval, path, rect } from "./art-core.js";
import { bridgeArt } from "./art-places.js";
import { cityMap } from "./city-art.js";
import { pathHref } from "./load.js";
import { BAND_MAP, DISTRICTS, epId } from "./model.js";
import { CAST } from "./names.js";
import { NAMES } from "./player.js";
import { backHTML } from "./screens.js";

const SHEETS = ["map", "bridge", "cards", "night"];
/** English with the Spanish beneath it, as the printed comic does. */
const duo = (p) => html`<p lang="en">${p[0]}</p><p lang="es" class="bc-es">${p[1]}</p>`;

const mapSheet = (I, { band, kit }) => {
  const m = kit.map;
  return html`<article
    class="bc-sheet bc-sheet-map"
    data-sheet-kind="colour"
    aria-labelledby="bcSheetMap"
  >
    <header>
      
      <h2 id="bcSheetMap" lang="en">${m.title[0]} · <span lang="es">${m.title[1]}</span></h2>
      <p lang="en">${m.sub[0]}</p>
      <p lang="es" class="bc-es">${m.sub[1]}</p>
    </header>
    <div
      class="bc-poster-art"
      role="img"
      aria-label="${I.S("A map of Bridge City: the river, a bridge in the middle, and four districts, one in each corner.", "Un mapa de Ciudad Puente: el río, un puente en el centro y cuatro distritos, uno en cada esquina.")}"
    >
      ${raw(cityMap(band, { time: "day", stage: 0 }))}
    </div>
    <ul class="bc-legend" role="list">
      ${Object.entries(DISTRICTS).map(
        ([domain, d]) =>
          html`<li class="${d.cls}">
            <span class="bc-legend-icon">${icon(d.icon)}</span
            ><span
              ><strong lang="en">${d.name[0]}</strong> <span lang="en">${m.what[domain][0]}</span
              ><br /><strong lang="es" class="bc-es">${d.name[1]}</strong>
              <span lang="es" class="bc-es">${m.what[domain][1]}</span></span
            >
          </li>`,
      )}
    </ul>
    <section class="bc-write">
      ${duo(m.do)}
      <p lang="en" class="bc-frame">${m.frame[0]}</p>
      <p lang="es" class="bc-es bc-frame">${m.frame[1]}</p>
    </section>
  </article>`;
};
/** One stage of the bridge as clean shapes to colour: river, banks, sun and clouds, and the bridge of that stage. Filled white by the stylesheet. */
const colourBridge = (stage) =>
  frame(600, 300, [circle(500, 46, 26, "#fff"), path("M60 70q16-24 40-16 16-16 40 0 20-4 26 16z", "#fff"), path("M330 44q14-20 36-12 14-14 34 0 16-2 22 14z", "#fff"), rect(0, 190, 600, 110, "#fff", 0, NO), path("M0 230q150-18 300 0t300 0", "none"), rect(0, 150, 600, 40, "#fff", 0, NO), line("M0 150H600"), oval(300, 262, 220, 14, "#fff"), line("M60 262q20-8 40 0t40 0M420 262q20-8 40 0t40 0"), bridgeArt(stage, { x: 40, y: 200, w: 520 })].join(""), "bc-art bc-colour-art");
const bridgeSheet = (I, { kit }) => {
  const b = kit.bridge;
  return html`<article
    class="bc-sheet bc-sheet-bridge"
    data-sheet-kind="colour"
    aria-labelledby="bcSheetBridge"
  >
    <header>
      <h2 id="bcSheetBridge" lang="en">${b.title[0]} · <span lang="es">${b.title[1]}</span></h2>
      ${duo(b.do)}
    </header>
    <ol class="bc-stages" role="list">
      ${b.stage.map(
        (s, i) =>
          html`<li>
            <div class="bc-poster-art" role="img" aria-label="${I.S(s[0], s[1])}">
              ${raw(colourBridge(i))}
            </div>
            <p lang="en"><strong>${i + 1}.</strong> ${s[0]}</p>
            <p lang="es" class="bc-es">${s[1]}</p>
            <p class="bc-box-line">
              <span class="bc-tick" aria-hidden="true"></span>
              <span lang="en">Our class is here</span> /
              <span lang="es" class="bc-es">Nuestra clase está aquí</span>
            </p>
          </li>`,
      )}
    </ol>
    <section class="bc-write">
      <p lang="en">${b.stone[0]}</p>
      <p lang="es" class="bc-es">${b.stone[1]}</p>
      <p class="bc-rule" aria-hidden="true"></p>
      <p class="bc-rule" aria-hidden="true"></p>
    </section>
  </article>`;
};
const portrait = (who, band) =>
  frame(240, 300, at(120, 282, figure(who, "stand", { age: band }), 1.3), "bc-art bc-card-art");
const cardSheets = (I, { band, kit }) => {
  const c = kit.cards;
  const per = 6;
  const pages = Array.from({ length: Math.ceil(CAST.length / per) }, (_, i) =>
    CAST.slice(i * per, (i + 1) * per),
  );
  return pages.map(
    (who, p) =>
      html`<article
        class="bc-sheet bc-sheet-cards"
        data-sheet-kind="colour"
        aria-label="${I.S(`Character cards, page ${p + 1}`, `Tarjetas de personajes, página ${p + 1}`)}"
      >
        <header>
          <h2 lang="en">${c.title[0]} · <span lang="es">${c.title[1]}</span></h2>
          ${duo(c.do)}
        </header>
        <ul class="bc-cardgrid" role="list">
          ${who.map(
            (id) =>
              html`<li class="bc-pcard">
                <div class="bc-pic" role="img" aria-label="${NAMES[id]}">
                  ${raw(portrait(id, band))}
                </div>
                <div>
                  <h3>${NAMES[id]}</h3>
                  <p lang="en">${c.people[id].who[0]}</p>
                  <p lang="es" class="bc-es">${c.people[id].who[1]}</p>
                  <p lang="en" class="bc-says">
                    <strong>${c.says[0]}</strong> “${c.people[id].says[0]}”
                  </p>
                  <p lang="es" class="bc-es bc-says">
                    <strong>${c.says[1]}</strong> «${c.people[id].says[1]}»
                  </p>
                </div>
              </li>`,
          )}
        </ul>
      </article>`,
  );
};
const week1 = (band) => pathHref(band, "week/1");
const nightSheets = (I, { band, kit }) => {
  const n = kit.night;
  const letter = (lang) => {
    const i = lang === "en" ? 0 : 1;
    return html`<article
      class="bc-sheet bc-sheet-letter"
      data-lang-sheet="${lang}"
      lang="${lang}"
      aria-labelledby="bcLetter${lang}"
    >
      <h2 id="bcLetter${lang}">${n.letter.title[i]}</h2>
      ${n.letter.body.map((p) => html`<p>${p[i]}</p>`)}
      <p class="bc-signoff">${n.letter.sign[i]}</p>
    </article>`;
  };
  const home = (lang) => {
    const i = lang === "en" ? 0 : 1;
    return html`<article
      class="bc-sheet bc-sheet-home"
      data-lang-sheet="${lang}"
      lang="${lang}"
      aria-labelledby="bcHome${lang}"
    >
      <h2 id="bcHome${lang}">${n.home.title[i]}</h2>
      <p>${n.home.intro[i]}</p>
      <ol class="bc-asks">
        ${n.home.asks.map((a) => html`<li>${a[i]}</li>`)}
      </ol>
      <p class="bc-frame">${n.home.frame[i]}</p>
    </article>`;
  };
  return html`<article class="bc-sheet bc-sheet-agenda" aria-labelledby="bcAgenda">
      <h2 id="bcAgenda" lang="en">${n.title[0]} · <span lang="es">${n.title[1]}</span></h2>
      ${duo(n.intro)}
      <h3 lang="en">${n.agenda.title[0]} · <span lang="es">${n.agenda.title[1]}</span></h3>
      <ol class="bc-agenda">
        ${n.agenda.items.map(
          (a) =>
            html`<li>
              <span class="bc-min"><strong>${a.min}</strong> min</span
              ><span
                ><strong lang="en">${a.t[0]}</strong>
                <strong lang="es" class="bc-es">/ ${a.t[1]}</strong><br /><span lang="en"
                  >${a.d[0]}</span
                ><br /><span lang="es" class="bc-es">${a.d[1]}</span></span
              >
            </li>`,
        )}
      </ol>
    </article>
    <article class="bc-sheet bc-sheet-script" aria-labelledby="bcScript">
      <h2 id="bcScript" lang="en">
        ${n.script.title[0]} · <span lang="es">${n.script.title[1]}</span>
      </h2>
      <ol class="bc-script">
        ${n.script.steps.map(
          (s) =>
            html`<li>
              <p>
                <strong lang="en">${n.script.show[0]}</strong> <span lang="en">${s.show[0]}</span
                ><br /><strong lang="es" class="bc-es">${n.script.show[1]}</strong>
                <span lang="es" class="bc-es">${s.show[1]}</span>
              </p>
              <p class="bc-say">
                <strong lang="en">${n.script.say[0]}</strong> <span lang="en">“${s.say[0]}”</span
                ><br /><strong lang="es" class="bc-es">${n.script.say[1]}</strong>
                <span lang="es" class="bc-es">«${s.say[1]}»</span>
              </p>
            </li>`,
        )}
      </ol>
      <p class="no-print bc-links">
        <a class="btn small" href="${pathHref(band)}">${I.T("City map", "Mapa de la ciudad")}</a>
        <a class="btn small" href="${pathHref(band, "film")}"
          >${I.T("Class film", "Película de la clase")}</a
        >
        <a class="btn small" href="${pathHref(band, `projector/${epId(1)}`)}"
          >${I.T("Projector session", "Sesión con proyector")}</a
        >
        <a class="btn small" href="${week1(band)}">${I.T("Week page", "Página de la semana")}</a>
      </p>
    </article>
    ${letter("en")}${letter("es")}${home("en")}${home("es")}`;
};

export function kitHTML(I, { band, kit }) {
  const ctx = { band, kit };
  const groups = {
    map: mapSheet(I, ctx),
    bridge: bridgeSheet(I, ctx),
    cards: cardSheets(I, ctx),
    night: nightSheets(I, ctx),
  };
  const label = {
    map: I.T("City map poster", "Cartel del mapa de la ciudad"),
    bridge: I.T("Bridge poster", "Cartel del puente"),
    cards: I.T("Character cards", "Tarjetas de personajes"),
    night: I.T("Family Night kit", "Kit de Noche de Familias"),
  };
  return html`<div class="bc bc-kit" data-band="${band}" data-lang-print="both">
    ${backHTML(I, band)}
    <div class="no-print bc-kit-bar">
      <h1 tabindex="-1" data-bc-focus>${I.T("Print kit", "Kit para imprimir")}</h1>
      <p>
        ${I.T(`For ${BAND_MAP[band].label[0]}. Each sheet fits one page, on A4 or Letter. Choose what to print, then use your browser’s print window.`, `Para ${BAND_MAP[band].label[1]}. Cada hoja cabe en una página, en A4 o Carta. Elige qué imprimir y luego usa la ventana de impresión del navegador.`)}
      </p>
      <div class="bc-kit-opts">
        <label class="bc-check"
          ><input type="checkbox" data-bc-ink />
          ${I.T("Save ink: outlines only", "Ahorrar tinta: solo contornos")}</label
        >
        <fieldset class="bc-lang-set">
          <legend>${I.T("Handouts to print", "Hojas para imprimir")}</legend>
          ${[
            ["both", I.T("English and Spanish", "Inglés y español")],
            ["en", I.T("English only", "Solo inglés")],
            ["es", I.T("Spanish only", "Solo español")],
          ].map(
            ([v, t]) =>
              html`<label class="bc-check"
                ><input
                  type="radio"
                  name="bcLang"
                  value="${v}"
                  data-bc-lang
                  ${raw(v === "both" ? "checked" : "")}
                />
                ${t}</label
              >`,
          )}
        </fieldset>
      </div>
      <ul class="bc-kit-print" role="list">
        ${SHEETS.map((s) => html`<li><button type="button" class="btn btn-big" data-bc="kit-print" data-v="${s}" data-fk="print-${s}">${icon("print")} ${I.T("Print: ", "Imprimir: ")}${label[s]}</button></li>`)}
        <li>
          <button
            type="button"
            class="btn btn-primary btn-big"
            data-bc="kit-print"
            data-v=""
            data-fk="print-all"
          >
            ${icon("print")} ${I.T("Print everything", "Imprimir todo")}
          </button>
        </li>
      </ul>
    </div>
    ${SHEETS.map((s) => html`<section class="bc-sheet-group" data-sheet="${s}" aria-label="${label[s]}">${groups[s]}</section>`)}
  </div>`;
}
/** Wiring the page controls. Nothing is stored. */
export function kitClick(b, root) {
  if (b.dataset.bc !== "kit-print") return false;
  const box = root.querySelector(".bc-kit");
  const only = b.dataset.v;
  if (only) box.dataset.print = only;
  else delete box.dataset.print;
  const clear = () => delete box.dataset.print;
  addEventListener("afterprint", clear, { once: true });
  window.print();
  return true;
}
export function kitChange(e, root) {
  const box = root.querySelector(".bc-kit");
  if (!box) return false;
  if (e.target.matches("[data-bc-ink]"))
    return (box.classList.toggle("is-ink-light", e.target.checked), true);
  if (e.target.matches("[data-bc-lang]")) return ((box.dataset.langPrint = e.target.value), true);
  return false;
}
/** On the Week Drop: two links for the teacher, added after the page is drawn so the page itself stays as it was. */
export function mountKitLinks(root, I, band, flags) {
  const host = root.querySelector(".bc-drop-main");
  if (!host || host.querySelector("[data-bc-kit-links]")) return;
  const links = [
    flags.memorable_class_film ? html`<a class="btn" href="${pathHref(band, "film")}">${icon("play")} ${I.T("Class film", "Película de la clase")}</a>` : "",
    flags.memorable_printables ? html`<a class="btn" href="${pathHref(band, "print-kit")}">${icon("print")} ${I.T("Print kit and Family Night", "Kit para imprimir y Noche de Familias")}</a>` : "",
  ];
  const p = document.createElement("p");
  p.dataset.bcKitLinks = "";
  p.className = "bc-go";
  p.innerHTML = toHtml(html`${links[0]} ${links[1]}`);
  host.append(p);
}
