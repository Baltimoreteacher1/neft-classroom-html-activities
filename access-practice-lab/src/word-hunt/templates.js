// Home Word Hunt · markup builders (pure strings via html``). view.js binds the language, the vocabulary index and
// the hunt mode into V before it renders or repaints a region.
import { cameraBlocker, canReloadForCamera } from "./camera.js";
import { missionProgress } from "./model.js";
import { objectIcon } from "./objects.js";
import { hotspot, SCENES, sceneSVG } from "./scenes.js";
import { BASE, html, raw } from "../util.js";
import { makeI18n } from "../i18n.js";
import { readState as readDictionary } from "../vocab-ecosystem/store.js";

/** Bound by view.js: { I, index, mode }. */
export const V = { I: makeI18n("en"), index: null, mode: "picture" };
export const missionOf = (id) => V.index.missions.find((m) => m.id === id) || V.index.missions[0];
const inReview = (wordId) => readDictionary().entries.some((entry) => entry.id === `ld-wordhunt-${wordId}`);

function ringSVG(done, total) {
  const rr = 20;
  const len = 2 * Math.PI * rr;
  const pct = total ? done / total : 0;
  return raw(
    `<svg class="wh-ring" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="${rr}" class="wh-ring-bg"/><circle cx="24" cy="24" r="${rr}" class="wh-ring-fg" stroke-dasharray="${len.toFixed(2)}" stroke-dashoffset="${(len * (1 - pct)).toFixed(2)}" transform="rotate(-90 24 24)"/></svg>`,
  );
}

export function missionsHTML(state) {
  return V.index.missions.map((m) => {
    const p = missionProgress(m, state.found);
    return html`<li>
      <button
        type="button"
        class="wh-mission${p.complete ? " is-complete" : ""}"
        data-wh-mission="${m.id}"
        aria-pressed="${m.id === state.mission}"
      >
        <span class="wh-mission-icon" aria-hidden="true">${m.icon}</span>
        <span class="wh-mission-name">${V.I.T(m.en, m.es)}</span>
        <span class="wh-mission-count"
          >${ringSVG(p.done, p.total)}<span
            >${V.I.T(`${p.done} of ${p.total} found`, `${p.done} de ${p.total} encontradas`)}</span
          ></span
        >
      </button>
    </li>`;
  });
}

export function spotsHTML(mission, state) {
  const scene = SCENES[mission.id];
  return scene.items.map((item) => {
    const word = V.index.byId.get(item.id);
    const found = Boolean(state.found[item.id]);
    const box = hotspot(item);
    const name = found
      ? V.I.S(
          `${word.en}, found. In Spanish: ${word.es}`,
          `${word.en}, encontrada. En español: ${word.es}`,
        )
      : V.I.S(`Something ${item.whereEn}`, `Algo ${item.whereEs}`);
    return html`<button
      type="button"
      class="wh-spot${found ? " is-found" : ""}"
      data-wh-spot="${item.id}"
      data-box="${[box.left, box.top, box.width, box.height].map((n) => n.toFixed(2)).join(",")}"
      aria-label="${name}"
    >
      ${found ? html`<span class="wh-spot-tag" aria-hidden="true">${word.en}</span>` : ""}
    </button>`;
  });
}

export function huntHTML(state) {
  const mission = missionOf(state.mission);
  const blocker = cameraBlocker();
  const p = missionProgress(mission, state.found);
  return html`<div class="wh-hunt-head">
      <h2 id="wh-hunt-title">
        ${mission.free ? V.I.T("Free hunt", "Búsqueda libre") : V.I.T(`${mission.en} mission`, `Misión: ${mission.es}`)}
      </h2>
      <p class="wh-hunt-count">
        ${V.I.T(`${p.done} of ${p.total} words found`, `${p.done} de ${p.total} palabras encontradas`)}
      </p>
    </div>
    <div
      class="wh-modes"
      role="group"
      aria-label="${V.I.S("How do you want to hunt?", "¿Cómo quieres buscar?")}"
    >
      <button
        type="button"
        class="btn${V.mode === "picture" ? " btn-primary" : ""}"
        data-wh-mode="picture"
        aria-pressed="${V.mode === "picture"}"
      >
        🖼️ ${V.I.T("Picture hunt", "Búsqueda con dibujos")}
      </button>
      <button
        type="button"
        class="btn${V.mode === "camera" ? " btn-primary" : ""}"
        data-wh-mode="camera"
        aria-pressed="${V.mode === "camera"}"
      >
        📷 ${V.I.T("Camera hunt", "Búsqueda con cámara")}
      </button>
    </div>
    <div class="wh-panel" ${V.mode === "picture" ? "" : "hidden"} data-wh-panel="picture">
      <p class="wh-how">
        ${V.I.T(`Tap a thing in the ${mission.free ? "living room" : "picture"}. Juno will tell you its name.`, `Toca una cosa en ${mission.free ? "la sala" : "el dibujo"}. Juno te dirá su nombre.`)}
      </p>
      <div
        class="wh-scene"
        role="group"
        aria-label="${V.I.S(`Picture: ${mission.free ? mission.sceneEn : mission.en}`, `Dibujo: ${mission.free ? mission.sceneEs : mission.es}`)}"
      >
        ${raw(sceneSVG(mission.id))}${spotsHTML(mission, state)}
      </div>
      ${mission.free ? html`<p class="fine">${V.I.T(`Room: ${mission.sceneEn}`, `Cuarto: ${mission.sceneEs}`)}</p>` : ""}
    </div>
    <div class="wh-panel" ${V.mode === "camera" ? "" : "hidden"} data-wh-panel="camera">
      <div class="wh-privacy" role="note">
        <p>
          <strong
            >${V.I.T("The camera stays on your device. Nothing is saved or sent.", "La cámara se queda en tu dispositivo. No se guarda ni se envía nada.")}</strong
          >
        </p>
        <p>
          ${V.I.T("Point the camera at one thing, like a cup or a book. Juno guesses what it is. You say if the guess is right.", "Apunta la cámara a una cosa, como una taza o un libro. Juno adivina qué es. Tú dices si acertó.")}
        </p>
      </div>
      ${
        blocker === "policy" && canReloadForCamera()
          ? html`<div class="wh-cam-actions">
              <button type="button" class="btn btn-primary" data-wh-cam-reload>
                ${V.I.T("Start camera", "Encender la cámara")}
              </button>
            </div>`
          : blocker
          ? html`<p class="wh-status is-warn">
              ${blocker === "policy" ? V.I.T("The camera is turned off for this website. Use the picture hunt: it has the same words.", "La cámara está apagada para este sitio web. Usa la búsqueda con dibujos: tiene las mismas palabras.") : V.I.T("This browser cannot use a camera here. Use the picture hunt: it has the same words.", "Este navegador no puede usar una cámara aquí. Usa la búsqueda con dibujos: tiene las mismas palabras.")}
            </p>`
          : html`<div class="wh-cam-actions">
                <button type="button" class="btn btn-primary" data-wh-cam-start>
                  ${V.I.T("Start camera", "Encender la cámara")}
                </button>
                <button type="button" class="btn" data-wh-cam-stop hidden>
                  ${V.I.T("Stop camera", "Apagar la cámara")}
                </button>
              </div>
              <p class="wh-status" data-wh-status role="status"></p>
              <div class="wh-cam-stage">
                <div class="wh-cam-frame" hidden>
                  <video
                    class="wh-video"
                    playsinline
                    muted
                    aria-label="${V.I.S("Camera view", "Vista de la cámara")}"
                  ></video>
                </div>
                <div class="wh-confirm" data-wh-confirm hidden></div>
              </div>`
      }
    </div>`;
}

export function cardHTML(word) {
  if (!word)
    return html`<p class="wh-card-empty">
      ${V.I.T("Your word card shows up here when you find something.", "Tu tarjeta de palabra aparece aquí cuando encuentres algo.")}
    </p>`;
  const added = inReview(word.id);
  return html`<article
      class="wh-word-card"
      data-wh-card="${word.id}"
      aria-labelledby="wh-card-word"
    >
      <div class="wh-word-art">
        ${raw(objectIcon(word.id) || '<span class="wh-icon wh-icon-glyph" aria-hidden="true">🔎</span>')}
      </div>
      <div class="wh-word-text">
        <p class="wh-word-en" id="wh-card-word" lang="en">${word.en}</p>
        <p class="wh-word-es" lang="es">${word.es}</p>
        <div class="wh-say">
          <button type="button" class="btn small" data-wh-say-en="${word.id}" aria-label="${V.I.S("Listen in English", "Escuchar en inglés")}">
            🔊 <span lang="en">English</span>
          </button>
          <button type="button" class="btn small" data-wh-say-es="${word.id}" aria-label="${V.I.S("Listen in Spanish", "Escuchar en español")}">
            🔊 <span lang="es">Español</span>
          </button>
        </div>
        <p class="wh-frame" lang="en">${word.frameEn}</p>
        <p class="wh-frame wh-frame-es" lang="es">${word.frameEs}</p>
        ${
          added
            ? html`<p class="wh-added">
                ✓ ${V.I.T("In your word review.", "En tu repaso de palabras.")}
                <a href="${BASE}/wordbook">${V.I.T("Open word review", "Abrir el repaso")}</a>
              </p>`
            : html`<button type="button" class="btn btn-secondary" data-wh-review="${word.id}">
                ➕ ${V.I.T("Add to my word review", "Agregar a mi repaso de palabras")}
              </button>`
        }
      </div>
    </article>
    <section class="wh-family" aria-labelledby="wh-family-title">
      <h3 id="wh-family-title">👪 ${V.I.T("Teach your family", "Enseña a tu familia")}</h3>
      <ol>
        <li>
          ${V.I.T(`Point to the ${word.en}. Say the English word: “${word.en}.”`, `Señala la cosa. Di la palabra en inglés: “${word.en}”.`)}
        </li>
        <li>
          ${V.I.T("Your family says the word in your home language.", "Tu familia dice la palabra en el idioma de tu casa.")}
        </li>
        <li>
          ${V.I.T("Say both words together. Now you both know two words!", "Digan las dos palabras juntos. ¡Ahora los dos saben dos palabras!")}
        </li>
      </ol>
    </section>`;
}

export function collectionHTML(state) {
  const found = Object.entries(state.found)
    .filter(([id]) => V.index.byId.has(id))
    .sort((a, b) => b[1].at - a[1].at);
  if (!found.length)
    return html`<p class="wh-card-empty">
      ${V.I.T("Nothing yet. Every word you find lands here.", "Todavía nada. Cada palabra que encuentres llega aquí.")}
    </p>`;
  return html`<ul class="wh-collection-list">
    ${found.map(([id]) => {
      const word = V.index.byId.get(id);
      return html`<li class="wh-chip" data-wh-chip="${id}">
        ${raw(objectIcon(id, "wh-chip-icon") || '<span class="wh-chip-icon wh-icon-glyph" aria-hidden="true">🔎</span>')}<span
          class="wh-chip-words"
          ><span lang="en">${word.en}</span
          ><span class="wh-chip-es" lang="es">${word.es}</span></span
        ><button
          type="button"
          class="wh-chip-say"
          data-wh-say-en="${id}"
          aria-label="${V.I.S(`Listen: ${word.en}`, `Escuchar: ${word.en}`)}"
        >
          🔊
        </button>
      </li>`;
    })}
  </ul>`;
}

