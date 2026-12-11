// Curiosity Practice Loop — reusable, accessible interactive UI components for K–8 experiences.
// Covers:
//   * visualDiscoverySceneHTML: illustrated scene + interactive hotspot/clue buttons + visual picture-card reveal (K–2)
//   * investigationVisualHTML: illustrated diagram + accessible data table + side-by-side source comparisons (3–8)
//   * tapSentenceChoicesHTML: zero-typing, zero-drag, zero-mic tap-to-choose sentence buttons with audio read-aloud (K)
//   * curiosityCategoryChipsHTML: age-appropriate curiosity controls for K, 1–2, 3–5, and 6–8
import { html, icon, raw } from "../util.js";
import { sceneIllustrationSVG } from "./illustrations.js";

function biText(I, val) {
  if (Array.isArray(val) && val.length >= 2) return I.T(val[0], val[1]);
  if (val && typeof val === "object" && "en" in val) return I.T(val.en, val.es);
  return val ?? "";
}

function biStr(I, val) {
  if (Array.isArray(val) && val.length >= 2) return I.S(val[0], val[1]);
  if (val && typeof val === "object" && "en" in val) return I.S(val.en, val.es);
  return String(val ?? "");
}

function resolveSceneArt(mission) {
  return mission?.sceneArt || mission?.source?.sceneArt || mission?.id || "classroom";
}

function resolveMode(mission) {
  if (mission?.experienceMode) return mission.experienceMode;
  const g = String(mission?.grades?.[0] || "6");
  if (g === "K") return "picture-discovery";
  if (g === "1" || g === "2") return "discovery-adventure";
  if (g === "3" || g === "4" || g === "5") return "investigation-studio";
  return "curiosity-loop";
}

/**
 * Kindergarten Picture Discovery & Grades 1–2 Discovery Adventures:
 * Renders the illustrated scene paired with accessible interactive hotspot/clue buttons
 * and a live-updating visual picture-card reveal area.
 */
export function visualDiscoverySceneHTML(I, mission, session) {
  const source = mission?.source || {};
  const clues = Array.isArray(source.clues) ? source.clues : [];
  const inspected = Array.isArray(session?.inspectedClues) ? session.inspectedClues : [];
  const sceneArt = resolveSceneArt(mission);
  const mode = resolveMode(mission);
  const titleText = biStr(I, mission?.title || source.heading);
  const readAloudText = source.audioScript || (Array.isArray(source.intro) ? source.intro[0] : source.intro) || "";
  const revealedClues = clues.filter((c) => inspected.includes(c.id));

  return html`<div class="cur-visual-discovery" data-cur-visual-discovery data-mode="${mode}">
    <figure class="cur-scene-figure">
      ${sceneIllustrationSVG(sceneArt, { title: titleText, mode, inspectedIds: inspected })}
      <figcaption class="cur-scene-caption">
        <span>${biText(I, source.heading || mission?.title)}</span>
        ${
          readAloudText
            ? html`<button
                type="button"
                class="btn cur-speak-mini"
                data-cur-speak-text="${readAloudText}"
                aria-label="${I.S("Listen to the scene description", "Escuchar la descripción de la escena")}"
              >
                ${icon("volume")} ${I.T("Listen", "Escuchar")}
              </button>`
            : ""
        }
      </figcaption>
    </figure>

    <div class="cur-hotspot-section">
      <p class="cur-hotspot-prompt">
        <strong>${I.T("Tap a spot to look closer:", "Toca un lugar para mirar de cerca:")}</strong>
        <span class="fine">${I.T(`${inspected.length} of ${clues.length} found`, `${inspected.length} de ${clues.length} encontradas`)}</span>
      </p>
      <div
        class="cur-clue-list cur-hotspot-grid"
        role="group"
        aria-label="${I.S("Picture clues to explore", "Pistas de la imagen para explorar")}"
      >
        ${clues.map((c, idx) => {
          const opened = inspected.includes(c.id);
          const speakLine = `${c.label}. ${c.detail}`;
          return html`<div class="cur-hotspot-item ${opened ? "is-found" : ""}">
            <button
              type="button"
              class="cur-clue-btn cur-hotspot-btn"
              data-cur-clue="${c.id}"
              aria-pressed="${opened ? "true" : "false"}"
            >
              <span class="cur-hotspot-badge" aria-hidden="true">${opened ? "✓" : idx + 1}</span>
              <span class="cur-hotspot-copy">
                <strong lang="en">${c.label}</strong>
                <span class="fine">
                  ${opened ? I.T("Found — picture card open below", "Encontrada — tarjeta abierta abajo") : I.T("Tap to explore", "Toca para explorar")}
                </span>
              </span>
            </button>
            <button
              type="button"
              class="btn cur-speak-mini"
              data-cur-speak-text="${speakLine}"
              aria-label="${I.S(`Hear clue: ${c.label}`, `Escuchar pista: ${c.label}`)}"
            >
              ${icon("volume")}
            </button>
          </div>`;
        })}
      </div>
    </div>

    <div class="cur-picture-cards" aria-live="polite" data-cur-picture-cards>
      ${
        revealedClues.length
          ? html`<h3>${I.T("Picture Cards Found", "Tarjetas de imagen encontradas")}</h3>
              <ul class="cur-picture-card-grid">
                ${revealedClues.map((c) => {
                  const idx = clues.findIndex((item) => item.id === c.id) + 1;
                  const speakLine = `${c.label}. ${c.detail}`;
                  return html`<li class="cur-picture-card" data-cur-revealed-clue="${c.id}">
                    <div class="cur-picture-card-head">
                      <span class="cur-tag">${I.T(`Clue ${idx}`, `Pista ${idx}`)}</span>
                      ${c.kind ? html`<span class="cur-tag" lang="en">${c.kind}</span>` : ""}
                      <button
                        type="button"
                        class="btn cur-speak-mini"
                        data-cur-speak-text="${speakLine}"
                        aria-label="${I.S(`Listen to ${c.label}`, `Escuchar ${c.label}`)}"
                      >
                        ${icon("volume")} ${I.T("Hear it", "Escuchar")}
                      </button>
                    </div>
                    <h4 lang="en">${c.label}</h4>
                    <p lang="en">${c.detail}</p>
                  </li>`;
                })}
              </ul>`
          : html`<p class="fine cur-picture-cards-empty">
              ${I.T("Tap any clue button above to open its picture card.", "Toca cualquier botón de pista arriba para abrir su tarjeta.")}
            </p>`
      }
    </div>
  </div>`;
}

/**
 * Grades 3–5 Investigation Studio & Grades 6–8:
 * Renders the illustrated diagram/scene visual, accessible data table (if `mission.source.dataTable` exists),
 * and side-by-side source comparisons (from `mission.source.comparisons` or multiple `mission.source.passages`).
 */
export function investigationVisualHTML(I, mission, session) {
  const source = mission?.source || {};
  const inspected = Array.isArray(session?.inspectedClues) ? session.inspectedClues : [];
  const sceneArt = resolveSceneArt(mission);
  const mode = resolveMode(mission);
  const titleText = biStr(I, mission?.title || source.heading);

  const table = source.dataTable && typeof source.dataTable === "object" ? source.dataTable : null;
  const headers = Array.isArray(table?.headers)
    ? table.headers
    : Array.isArray(table?.columns)
      ? table.columns
      : [];
  const rows = Array.isArray(table?.rows) ? table.rows : [];

  const comparisons = Array.isArray(source.comparisons) && source.comparisons.length
    ? source.comparisons
    : Array.isArray(source.passages) && source.passages.length >= 2
      ? source.passages
      : [];

  return html`<div class="cur-investigation-visual" data-cur-investigation-visual>
    <figure class="cur-diagram-figure">
      ${sceneIllustrationSVG(sceneArt, { title: titleText, mode, inspectedIds: inspected })}
      <figcaption class="cur-scene-caption">
        <span>${biText(I, source.diagramCaption || source.heading || mission?.title)}</span>
      </figcaption>
    </figure>

    ${
      table && headers.length && rows.length
        ? html`<div
            class="cur-table-wrap"
            role="region"
            tabindex="0"
            aria-label="${biStr(I, table.caption || ["Investigation data table", "Tabla de datos de investigación"])}"
            data-cur-data-table
          >
            <table class="cur-data-table">
              ${table.caption ? html`<caption>${biText(I, table.caption)}</caption>` : ""}
              <thead>
                <tr>
                  ${headers.map((h) => html`<th scope="col" lang="en">${biText(I, h)}</th>`)}
                </tr>
              </thead>
              <tbody>
                ${rows.map(
                  (row) => html`<tr>
                    ${(Array.isArray(row) ? row : []).map((cell, cellIdx) =>
                      cellIdx === 0
                        ? html`<th scope="row" lang="en">${biText(I, cell)}</th>`
                        : html`<td lang="en">${biText(I, cell)}</td>`,
                    )}
                  </tr>`,
                )}
              </tbody>
            </table>
            ${table.note ? html`<p class="fine cur-table-note">${biText(I, table.note)}</p>` : ""}
          </div>`
        : ""
    }

    ${
      comparisons.length
        ? html`<section class="cur-compare-section" aria-label="${I.S("Side-by-side source comparison", "Comparación de fuentes lado a lado")}" data-cur-source-compare>
            <h3 class="cur-compare-heading">${icon("evidence")} ${I.T("Compare Sources Side by Side", "Compara las fuentes lado a lado")}</h3>
            <div class="cur-passage-grid">
              ${comparisons.map((item, idx) => {
                const heading = item.title || item.label || `Source ${String.fromCharCode(65 + idx)}`;
                const bodyText = item.text || item.claim || "";
                const speakLine = `${typeof heading === "string" ? heading : heading[0] || ""}. ${typeof bodyText === "string" ? bodyText : bodyText[0] || ""}`;
                return html`<article class="cur-passage cur-compare-card" lang="en">
                  <div class="cur-compare-card-head">
                    <h4>${biText(I, heading)}</h4>
                    ${item.source ? html`<span class="cur-tag">${biText(I, item.source)}</span>` : ""}
                  </div>
                  ${bodyText ? html`<p>${biText(I, bodyText)}</p>` : ""}
                  ${item.evidence ? html`<p class="fine"><strong>${I.T("Key detail:", "Detalle clave:")}</strong> ${biText(I, item.evidence)}</p>` : ""}
                  ${
                    speakLine.trim()
                      ? html`<button
                          type="button"
                          class="btn cur-speak-mini"
                          data-cur-speak-text="${speakLine}"
                          aria-label="${I.S(`Listen to ${biStr(I, heading)}`, `Escuchar ${biStr(I, heading)}`)}"
                        >
                          ${icon("volume")} ${I.T("Listen", "Escuchar")}
                        </button>`
                      : ""
                  }
                </article>`;
              })}
            </div>
          </section>`
        : ""
    }
  </div>`;
}

function normalizeTapChoices(mission) {
  const ex = mission?.explain || {};
  if (Array.isArray(ex.tapChoices) && ex.tapChoices.length) {
    return ex.tapChoices
      .map((item, idx) => {
        if (typeof item === "string") return { id: `tap-${idx + 1}`, text: item, es: "" };
        const text = String(item?.text || item?.sentence || "").trim();
        return text ? { id: item.id || `tap-${idx + 1}`, text, es: item.es || "" } : null;
      })
      .filter(Boolean);
  }
  const frames = Array.isArray(ex.scaffolds?.frames) ? ex.scaffolds.frames : [];
  const framesEs = Array.isArray(ex.scaffolds?.framesEs) ? ex.scaffolds.framesEs : [];
  if (frames.length) {
    return frames.map((f, idx) => ({
      id: `frame-${idx + 1}`,
      text: String(f).replace(/_{2,}/g, "this").trim(),
      es: framesEs[idx] || "",
    }));
  }
  const clues = Array.isArray(mission?.source?.clues) ? mission.source.clues : [];
  return clues.slice(0, 3).map((c, idx) => ({
    id: `clue-say-${idx + 1}`,
    text: `I see ${String(c.label || "").toLowerCase()}. ${c.detail || ""}`.trim(),
    es: "",
  }));
}

/**
 * Kindergarten (emergent literacy / non-readers):
 * Renders large, accessible tap-to-choose sentence buttons with sibling audio read-aloud buttons
 * so a Kindergartner can complete the expressive step with zero typing, dragging, or microphone.
 */
export function tapSentenceChoicesHTML(I, mission, session) {
  const choices = normalizeTapChoices(mission);
  const selected = String(session?.explain?.text || "").trim();

  return html`<div class="cur-tap-sentences" data-cur-tap-choices>
    <p class="cur-tap-intro">
      <strong>${I.T("Tap a sentence to share your idea.", "Toca una oración para compartir tu idea.")}</strong>
      ${I.T("Press Listen first to hear each sentence aloud.", "Presiona Escuchar primero para oír cada oración en voz alta.")}
    </p>
    <div class="cur-tap-list" role="group" aria-label="${I.S("Tap-to-choose sentence options", "Opciones de oración para tocar y elegir")}">
      ${choices.map((ch) => {
        const isSelected = selected === ch.text;
        return html`<div class="cur-tap-row ${isSelected ? "is-selected" : ""}">
          <button
            type="button"
            class="btn cur-tap-speak-btn"
            data-cur-speak-text="${ch.text}"
            aria-label="${I.S(`Listen: ${ch.text}`, `Escuchar: ${ch.text}`)}"
          >
            ${icon("volume")}
            <span>${I.T("Listen", "Escuchar")}</span>
          </button>
          <button
            type="button"
            class="cur-option-btn cur-tap-sentence-btn"
            data-cur-tap-sentence="${ch.text}"
            aria-pressed="${isSelected ? "true" : "false"}"
          >
            <span lang="en">${isSelected ? "✓ " : ""}${ch.text}</span>
            ${ch.es ? html`<span class="fine cur-tap-es" lang="es">${ch.es}</span>` : ""}
          </button>
        </div>`;
      })}
    </div>
    <p class="fine cur-tap-status" role="status">
      ${
        selected
          ? html`<strong>${I.T("Your chosen sentence:", "Tu oración elegida:")}</strong> <span lang="en">${selected}</span>`
          : I.T("No typing or microphone needed — tap any sentence above.", "No necesitas escribir ni usar micrófono: toca cualquier oración arriba.")
      }
    </p>
  </div>`;
}

// Crisp inline mini-SVG icons for Kindergarten topic pills (strict Language Page palette, zero purple).
function kTopicMiniIcon(kind) {
  const icons = {
    animals: `<circle cx="12" cy="14" r="6" fill="#F2C15B" stroke="#17324D" stroke-width="1.6"/><circle cx="8" cy="8" r="2.5" fill="#F2C15B" stroke="#17324D" stroke-width="1.4"/><circle cx="16" cy="8" r="2.5" fill="#F2C15B" stroke="#17324D" stroke-width="1.4"/><circle cx="10" cy="13" r="1" fill="#17324D"/><circle cx="14" cy="13" r="1" fill="#17324D"/>`,
    plants: `<line x1="12" y1="20" x2="12" y2="9" stroke="#1E5940" stroke-width="2" stroke-linecap="round"/><ellipse cx="8.5" cy="12" rx="3.5" ry="2.2" transform="rotate(-25 8.5 12)" fill="#2E7D5B"/><ellipse cx="15.5" cy="11" rx="3.5" ry="2.2" transform="rotate(25 15.5 11)" fill="#2E7D5B"/>`,
    weather: `<circle cx="10" cy="10" r="4" fill="#F2C15B" stroke="#B87E14" stroke-width="1.3"/><path d="M9 18 H18 A3.2 3.2 0 0 0 17.5 11.8 A4.2 4.2 0 0 0 9.5 12.2 A3 3 0 0 0 9 18 Z" fill="#FFFFFF" stroke="#17324D" stroke-width="1.4"/>`,
    building: `<rect x="4" y="13" width="16" height="7" rx="1.5" fill="#F2765A" stroke="#17324D" stroke-width="1.5"/><rect x="7" y="6" width="10" height="7" rx="1.5" fill="#1FA6A2" stroke="#17324D" stroke-width="1.5"/>`,
    stories: `<path d="M4 6 H11 Q12 6 12 8 V19 Q11 18 4 18 Z M20 6 H13 Q12 6 12 8 V19 Q13 18 20 18 Z" fill="#FDF2D6" stroke="#17324D" stroke-width="1.5" stroke-linejoin="round"/>`,
    places: `<polygon points="12,4 20,11 4,11" fill="#1FA6A2" stroke="#17324D" stroke-width="1.5" stroke-linejoin="round"/><rect x="6" y="11" width="12" height="9" fill="#f3f7fb" stroke="#17324D" stroke-width="1.5"/><rect x="10.5" y="14.5" width="3" height="5.5" fill="#8C6239"/>`,
  };
  return raw(
    `<svg class="cur-k-pill-ico" viewBox="0 0 24 24" width="22" height="22" style="background:transparent" aria-hidden="true" focusable="false">${icons[kind] || icons.stories}</svg>`,
  );
}

export const CURIOSITY_CATEGORY_CHIPS = Object.freeze({
  "picture-discovery": Object.freeze([
    { id: "animals", icon: "animals", label: ["Animals", "Animales"], tags: "animals,animal-homes,habitat" },
    { id: "plants", icon: "plants", label: ["Plants", "Plantas"], tags: "plants,garden,food" },
    { id: "weather", icon: "weather", label: ["Weather", "Clima"], tags: "weather,rainy-day,clothes" },
    { id: "building", icon: "building", label: ["Things we build", "Cosas que construimos"], tags: "building,bridge,spatial,playground" },
    { id: "stories", icon: "stories", label: ["Stories", "Cuentos"], tags: "stories,story,colors,senses" },
    { id: "places", icon: "places", label: ["Places around us", "Lugares cercanos"], tags: "places,classroom,neighborhood,map,market" },
  ]),
  "discovery-adventure": Object.freeze([
    { id: "how-works", label: ["How does it work?", "¿Cómo funciona?"], tags: "how,bridge,water,weather,recycling" },
    { id: "what-next", label: ["What happens next?", "¿Qué pasa después?"], tags: "sequence,story,garden,picnic" },
    { id: "why-happen", label: ["Why did that happen?", "¿Por qué pasó eso?"], tags: "cause,rainy-day,weather,habitat" },
    { id: "can-help", label: ["Can I help?", "¿Puedo ayudar?"], tags: "help,recycling,neighborhood,market,lunchbox" },
    { id: "where-belong", label: ["Where does it belong?", "¿Dónde pertenece?"], tags: "sort,habitat,map,spatial,animal-homes" },
  ]),
  "investigation-studio": Object.freeze([
    { id: "evidence", label: ["What is the evidence?", "¿Cuál es la evidencia?"], tags: "evidence,artifact,weather-data,newsroom" },
    { id: "compare", label: ["Why are these different?", "¿Por qué son diferentes?"], tags: "compare,pollinator,energy,headline" },
    { id: "alternative", label: ["Could there be another explanation?", "¿Podría haber otra explicación?"], tags: "explain,ecosystem,space,forces" },
    { id: "solve", label: ["How can we solve this problem?", "¿Cómo podemos resolver este problema?"], tags: "solve,council,energy,pollinator" },
    { id: "change", label: ["What would happen if we changed something?", "¿Qué pasaría si cambiáramos algo?"], tags: "model,forces,math-model,ecosystem" },
  ]),
});

/**
 * Age-appropriate curiosity category / question chips:
 *   * Kindergarten (`picture-discovery`): illustrated topic pills
 *   * Grades 1–2 (`discovery-adventure`): simple curiosity questions
 *   * Grades 3–5 (`investigation-studio`): investigation questions
 *   * Grades 6–8 (`curiosity-loop`): mission-specific curiosity chips
 */
export function curiosityCategoryChipsHTML(I, mode, activeChip = "", missions = []) {
  const normalizedMode =
    mode === "K"
      ? "picture-discovery"
      : mode === "1-2"
        ? "discovery-adventure"
        : mode === "3-5"
          ? "investigation-studio"
          : mode || "curiosity-loop";

  const preset = CURIOSITY_CATEGORY_CHIPS[normalizedMode];
  if (preset) {
    const isK = normalizedMode === "picture-discovery";
    const groupLabel = isK
      ? I.S("Picture topics to explore", "Temas con imágenes para explorar")
      : normalizedMode === "discovery-adventure"
        ? I.S("Curiosity questions", "Preguntas de curiosidad")
        : I.S("Investigation questions", "Preguntas de investigación");

    return html`<div class="cur-chips ${isK ? "cur-chips-k" : ""}" role="group" aria-label="${groupLabel}" data-cur-chip-mode="${normalizedMode}">
      ${preset.map(
        (chip) => html`<button
          type="button"
          class="cur-chip-btn ${isK ? "cur-chip-pill-k" : ""}"
          data-cur-chip="${chip.id}"
          data-cur-chip-tags="${chip.tags}"
          aria-pressed="${activeChip === chip.id ? "true" : "false"}"
        >
          ${isK && chip.icon ? kTopicMiniIcon(chip.icon) : ""}
          <span>${I.T(...chip.label)}</span>
        </button>`,
      )}
    </div>`;
  }

  const list = Array.isArray(missions) ? missions : [];
  return html`<div class="cur-chips" role="group" aria-label="${I.S("Curiosity questions", "Preguntas de curiosidad")}" data-cur-chip-mode="curiosity-loop">
    ${list.map(
      (m) => html`<button
        type="button"
        class="cur-chip-btn"
        data-cur-chip="${m.id}"
        aria-pressed="${activeChip === m.id ? "true" : "false"}"
      >
        ${biText(I, m.curiosityChip || m.title)}
      </button>`,
    )}
  </div>`;
}
