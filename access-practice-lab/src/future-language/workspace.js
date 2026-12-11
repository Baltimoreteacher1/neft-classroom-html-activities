// Future Language Lab — Shared Embedded Language Construction Workspace
// Embedded directly inside every mission:
//   - Contextual vocabulary bank (definition, cognate, example, Read Aloud, one-tap Insert)
//   - Progressively fading sentence frames (Tier 1 Full -> Tier 2 Partial Cues -> Tier 3 Independent)
//   - Optional home-language brainstorm scratchpad (local only, never uploaded)
//   - Voice-to-Meaning recording bar (explicit user-initiated start, never auto-records, playback & transcript edit)

import { html, icon } from "../util.js";
import { bindEvidenceCheck, evidenceCheckHTML } from "./evidence-check.js";

export function workspaceHTML(mission, { I, supportTier = 2, activeVocab = "", brainstorm = "", canRecord = false, isRecording = false, takes = [], modality = "written", usedVocab = [] }) {
  const tierKey = supportTier === 1 ? "tier1" : supportTier === 3 ? "tier3" : "tier2";
  const frame = mission.scaffolds[tierKey];
  const selectedWord = mission.vocabulary.find((v) => v.word === activeVocab) || mission.vocabulary[0];
  const used = new Set(usedVocab.map((w) => String(w).toLowerCase()));

  return html`<aside class="fl-workspace" id="flWorkspace" tabindex="-1" aria-label="${I.S("Language Construction Workspace", "Espacio de construcción del lenguaje")}">
    <div class="fl-ws-head">
      <h3>${icon("language")} ${I.T("Language Workspace", "Espacio de Lenguaje")}</h3>
      <div class="fl-tier-switch" role="group" aria-label="${I.S("Support level", "Nivel de apoyo")}">
        ${[
          [1, I.S("Full frame", "Marco completo")],
          [2, I.S("Cues", "Pistas")],
          [3, I.S("Independent", "Independiente")],
        ].map(
          ([n, lbl]) =>
            html`<button type="button" class="fl-tier-btn${supportTier === n ? " is-active" : ""}" data-fl-tier="${n}" aria-pressed="${supportTier === n ? "true" : "false"}">${lbl}</button>`,
        )}
      </div>
    </div>

    ${evidenceCheckHTML(mission, I)}
    <div class="fl-frame-box">
      <div class="fl-frame-top">
        <span class="fl-frame-tag">${I.T(supportTier === 1 ? "Sentence Frame (Tier 1)" : supportTier === 2 ? "Language Cues (Tier 2)" : "Independent Organizer (Tier 3)", supportTier === 1 ? "Marco de oración (Nivel 1)" : supportTier === 2 ? "Pistas de lenguaje (Nivel 2)" : "Organizador independiente (Nivel 3)")}</span>
        <button type="button" class="fl-mini-btn" data-fl-speak="${frame.en}">${icon("volume")} ${I.T("Listen", "Escuchar")}</button>
        ${supportTier === 1 ? html`<button type="button" class="fl-mini-btn" data-fl-insert-frame="${frame.en}">${I.T("Use starter", "Usar inicio")}</button>` : ""}
      </div>
      <p class="fl-frame-text">${I.T(frame.en, frame.es)}</p>
    </div>

    <div class="fl-vocab-strip">
      <p class="fl-ws-label">${I.T("Tap a word to hear it, see a bridge, or add it:", "Toca una palabra para escucharla o agregarla:")}</p>
      <div class="fl-vocab-pills">
        ${mission.vocabulary.map(
          (v) =>
            html`<button type="button" class="fl-vocab-pill${selectedWord?.word === v.word ? " is-active" : ""}${used.has(v.word.toLowerCase()) ? " is-used" : ""}" data-fl-vocab="${v.word}" aria-pressed="${selectedWord?.word === v.word ? "true" : "false"}">${v.word}</button>`,
        )}
      </div>
      ${
        selectedWord
          ? html`<div class="fl-vocab-card" aria-live="polite">
              <div class="fl-vocab-card-head">
                <strong>${selectedWord.word}</strong>
                ${selectedWord.cognate ? html`<span class="fl-cognate">${I.T("Spanish bridge:", "Puente en español:")} <em>${selectedWord.cognate}</em></span>` : ""}
                <div class="fl-vocab-actions">
                  <button type="button" class="fl-mini-btn" data-fl-speak="${selectedWord.word}. ${selectedWord.example.en}">${icon("volume")} ${I.T("Hear", "Oír")}</button>
                  <button type="button" class="fl-mini-btn" data-fl-insert-word="${selectedWord.word}">+ ${I.T("Insert", "Insertar")}</button>
                </div>
              </div>
              <p class="fl-vocab-def">${I.T(selectedWord.def.en, selectedWord.def.es)}</p>
              <p class="fl-vocab-ex"><span>${I.T("Example:", "Ejemplo:")}</span> “${I.T(selectedWord.example.en, selectedWord.example.es)}”</p>
            </div>`
          : ""
      }
    </div>

    <details class="fl-home-lang">
      <summary>${I.T("Plan in your home language first (optional, private)", "Planea primero en tu idioma del hogar (opcional, privado)")}</summary>
      <label class="fl-ws-label" for="flBrainstorm">${I.T("Jot ideas in any language—then express them in English below:", "Anota ideas en cualquier idioma y luego exprésalas en inglés abajo:")}</label>
      <textarea id="flBrainstorm" class="fl-brainstorm" rows="2" data-fl-brainstorm placeholder="${I.S("Brainstorm in Spanish, Arabic, French, or any language...", "Escribe tus ideas en cualquier idioma...")}">${brainstorm}</textarea>
    </details>

    <details class="fl-modality-bar"${isRecording || takes.length ? " open" : ""}>
      <summary>${icon("speaking")} ${I.T("Record my voice (optional)", "Grabar mi voz (opcional)")}</summary>
      <span class="fl-modality-badge">${I.T(`Evidence modality: ${modality === "spoken" ? "Spoken (recorded)" : "Written"}`, `Modalidad: ${modality === "spoken" ? "Oral (grabado)" : "Escrito"}`)}</span>
      ${
        canRecord
          ? html`<div class="fl-rec-controls">
              <button type="button" class="fl-rec-btn${isRecording ? " is-live" : ""}" data-fl-record>
                ${icon("speaking")} ${isRecording ? I.T("Stop recording", "Detener grabación") : I.T("Record voice (local only)", "Grabar voz (solo local)")}
              </button>
              ${takes.length ? html`<button type="button" class="fl-mini-btn" data-fl-play-take="${takes.length - 1}">${icon("volume")} ${I.T(`Play Take ${takes.length} (${takes[takes.length - 1].seconds}s)`, `Oír toma ${takes.length} (${takes[takes.length - 1].seconds}s)`)}</button>` : ""}
              ${takes.length >= 2 ? html`<button type="button" class="fl-mini-btn" data-fl-play-take="0">${icon("volume")} ${I.T("Compare Take 1", "Comparar Toma 1")}</button>` : ""}
            </div>`
          : html`<span class="fl-rec-note">${I.T("Microphone unavailable on this browser — type or dictate below. Recordings stay on your device.", "Micrófono no disponible aquí; escribe abajo.")}</span>`
      }
    </details>
  </aside>`;
}

/**
 * Word-to-World hint: hovering or focusing a vocabulary pill lights the part of the stage that word would power
 * (elements carrying data-fl-zone="<conceptId>"), using the same matcher the engine scores with. Purely visual:
 * the pill's own text and the goal list already say what the word does. Binds once at document level.
 * `zoneIdsFor(word)` returns the concept ids a word triggers for the open mission.
 */
export function bindVocabZoneHover(zoneIdsFor) {
  if (typeof document === "undefined" || bindVocabZoneHover.bound) return;
  bindVocabZoneHover.bound = true;
  bindEvidenceCheck();
  const light = (ids) => {
    for (const z of document.querySelectorAll(".fl-mission-main [data-fl-zone]")) z.classList.toggle("is-blueprint", ids.includes(z.dataset.flZone));
  };
  const on = (e) => {
    const pill = e.target.closest?.("[data-fl-vocab]");
    if (pill) light(zoneIdsFor(pill.dataset.flVocab) || []);
  };
  const off = (e) => {
    if (e.target.closest?.("[data-fl-vocab]")) light([]);
  };
  document.addEventListener("pointerover", on);
  document.addEventListener("focusin", on);
  document.addEventListener("pointerout", off);
  document.addEventListener("focusout", off);
}
