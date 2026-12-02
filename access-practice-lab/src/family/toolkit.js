// Bilingual Family Co-Learning Toolkit (English & Spanish only).
// Seamlessly embedded into the Family Hub (/access-practice-lab/family):
//  1) WIDA 2020 Key Language Uses for Families (plain-language EN/ES guide)
//  2) Interactive Kitchen-Table Talk Cards ("Talk in Spanish first -> Bridge to English")
//  3) Printable Bilingual Reading & School-Advocacy Tip Sheets
import { BASE, ensureStylesheet, html, icon } from "../util.js";

let DATA = null;
let selectedBand = "all";
let selectedKlu = "all";

async function loadToolkit() {
  if (!DATA) {
    const res = await fetch(`${BASE}/content/family-toolkit.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`family-toolkit.json: HTTP ${res.status}`);
    DATA = await res.json();
  }
  return DATA;
}

const BAND_PILLS = [
  { id: "all", en: "All Ages", es: "Todas las edades" },
  { id: "K-2", en: "Grades K–2", es: "Grados K–2" },
  { id: "3-5", en: "Grades 3–5", es: "Grados 3–5" },
  { id: "6-8", en: "Grades 6–8", es: "Grados 6–8" },
];

const KLU_PILLS = [
  { id: "all", en: "All Uses", es: "Todos los usos" },
  { id: "Narrate", en: "Narrate", es: "Narrar" },
  { id: "Inform", en: "Inform", es: "Informar" },
  { id: "Explain", en: "Explain", es: "Explicar" },
  { id: "Argue", en: "Argue", es: "Argumentar" },
];

export async function familyToolkitHTML(I, ctxBand = "") {
  try {
    await ensureStylesheet("family-toolkit.css");
    const data = await loadToolkit();
    const activeBand =
      selectedBand !== "all"
        ? selectedBand
        : ctxBand === "K" || ctxBand === "1" || ctxBand === "2-3"
          ? "K-2"
          : ctxBand === "6-8"
            ? "6-8"
            : ctxBand === "3-5"
              ? "3-5"
              : "all";

    const cards = (data.talkCards || []).filter(
      (c) => (activeBand === "all" || c.band === activeBand) && (selectedKlu === "all" || c.klu === selectedKlu),
    );

    return html`<section class="ftk-wrap panel" aria-labelledby="ftkTitle">
      <div class="ftk-head">
        <p class="eyebrow">${I.T("Home-Language Superpower · English & Español", "El poder del idioma en casa · Inglés y Español")}</p>
        <h2 id="ftkTitle">${I.T("Kitchen-Table Talk Cards & Family Toolkit", "Tarjetas de conversación y guía para familias")}</h2>
        <p class="fine">
          ${I.T(
            "Research shows that talking and thinking in Spanish at home makes school English stronger. Start in the language your family loves best, then try one English bridge sentence together.",
            "Las investigaciones demuestran que conversar y pensar en español en casa fortalece el inglés escolar. Empiecen en el idioma que su familia prefiera y luego prueben juntos una oración puente en inglés.",
          )}
        </p>
      </div>

      <div class="ftk-block" aria-labelledby="ftkKluHeading">
        <h3 id="ftkKluHeading">${I.T("The 4 Ways Students Use Language at School (WIDA)", "Las 4 formas de usar el lenguaje en la escuela (WIDA)")}</h3>
        <div class="ftk-klu-grid">
          ${(data.kluGuides || []).map(
            (g) => html`<article class="ftk-klu-card">
              <h4>${I.TO(g.title)}</h4>
              <p>${I.TO(g.plain)}</p>
              <p class="ftk-home-idea"><strong>${I.T("At home:", "En casa:")}</strong> ${I.TO(g.atHome)}</p>
              <p class="ftk-bridge-words"><span>${I.TO(g.bridgeWords)}</span></p>
            </article>`,
          )}
        </div>
      </div>

      <div class="ftk-block" aria-labelledby="ftkTalkHeading">
        <div class="ftk-row-head">
          <h3 id="ftkTalkHeading">${I.T("5-Minute Kitchen-Table Talk Cards", "Tarjetas de conversación de 5 minutos")}</h3>
          <div class="ftk-filters" role="group" aria-label="${I.S("Filter talk cards by grade", "Filtrar tarjetas por grado")}">
            ${BAND_PILLS.map(
              (b) => html`<button
                type="button"
                class="ftk-pill ${(selectedBand === "all" ? activeBand : selectedBand) === b.id ? "is-active" : ""}"
                data-ftk-band="${b.id}"
                aria-pressed="${(selectedBand === "all" ? activeBand : selectedBand) === b.id ? "true" : "false"}"
              >
                ${I.T(b.en, b.es)}
              </button>`,
            )}
          </div>
          <div class="ftk-filters" role="group" aria-label="${I.S("Filter talk cards by language use", "Filtrar tarjetas por uso del lenguaje")}">
            ${KLU_PILLS.map(
              (k) => html`<button
                type="button"
                class="ftk-pill ${selectedKlu === k.id ? "is-active" : ""}"
                data-ftk-klu="${k.id}"
                aria-pressed="${selectedKlu === k.id ? "true" : "false"}"
              >
                ${I.T(k.en, k.es)}
              </button>`,
            )}
          </div>
        </div>

        <div class="ftk-card-grid">
          ${cards.map(
            (c) => html`<article class="ftk-talk-card">
              <div class="ftk-meta">
                <span class="ftk-badge ftk-badge--band">${c.band}</span>
                <span class="ftk-badge ftk-badge--klu">${c.klu}</span>
              </div>
              <h4>${I.TO(c.title)}</h4>
              <p class="ftk-prompt">${I.TO(c.homeFirst)}</p>
              <p class="ftk-bridge-frame">
                <strong>${I.T("English bridge:", "Puente al inglés:")}</strong>
                <span lang="en">“${c.englishBridge}”</span>
              </p>
              <p class="fine">${I.TO(c.bridgeTip)}</p>
              <div class="ftk-audio-row">
                <button type="button" class="ghost small" data-say="${c.homeFirst.en} ${c.englishBridge}">
                  ${icon("listening")} ${I.T("Listen in English", "Escuchar en inglés")}
                </button>
                <button type="button" class="ghost small" data-say-es="${c.homeFirst.es}">
                  ${I.T("Listen in Spanish", "Escuchar en español")}
                </button>
              </div>
            </article>`,
          )}
        </div>
      </div>

      <div class="ftk-block" aria-labelledby="ftkTipsHeading">
        <div class="ftk-row-head">
          <h3 id="ftkTipsHeading">${I.T("Bilingual Reading & School-Partnership Tip Sheets", "Guías bilingües de lectura y colaboración escolar")}</h3>
          <button type="button" class="btn small" data-print>
            ${I.T("Print Tip Sheets", "Imprimir guías")}
          </button>
        </div>
        <div class="ftk-tips-list">
          ${(data.tipSheets || []).map(
            (t) => html`<details class="ftk-tip-sheet">
              <summary>${I.TO(t.title)}</summary>
              <p class="ftk-tip-summary">${I.TO(t.summary)}</p>
              <ul>
                ${(t.bullets || []).map((b) => html`<li>${I.TO(b)}</li>`)}
              </ul>
            </details>`,
          )}
        </div>
      </div>
    </section>`;
  } catch {
    return "";
  }
}

export function onFamilyToolkitClick(e, ctx) {
  const bandBtn = e.target.closest("[data-ftk-band]");
  if (bandBtn) {
    selectedBand = bandBtn.dataset.ftkBand;
    ctx.rerender();
    return true;
  }
  const kluBtn = e.target.closest("[data-ftk-klu]");
  if (kluBtn) {
    selectedKlu = kluBtn.dataset.ftkKlu;
    ctx.rerender();
    return true;
  }
  return false;
}
