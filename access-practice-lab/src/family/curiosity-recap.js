// Curiosity Practice Loop — deterministic, on-device Family Recap.
// Reads ONLY authored topic titles and allowed completion metadata (missionId, revised flag, supported flag).
// Explicitly excludes free text, transcripts, recordings, student names/initials, staff details, roster IDs, and proficiency labels.
import { curiosityMissionById } from "../curiosity/missions.js";
import { loadCuriosityState } from "../curiosity/store.js";
import { BASE, announce, copyText, html, icon } from "../util.js";

/**
 * Build a deterministic, privacy-safe recap object from local completion metadata.
 * Pure function: safe to test in Node without a browser.
 */
export function buildFamilyRecap(curiosityState = null) {
  const completed = Array.isArray(curiosityState?.completed) ? curiosityState.completed : [];
  const latest = completed.at(-1) || null;
  const mission = latest ? curiosityMissionById(latest.missionId) : null;

  if (!latest || !mission) {
    return {
      hasEvidence: false,
      missionId: null,
      topicTitle: ["Curiosity Practice Loop", "Práctica por curiosidad"],
      practiced: [
        "No completed curiosity mission is saved on this device yet. When your learner finishes a mission, a short plain-language recap will appear here.",
        "Todavía no hay una misión de curiosidad completada en este dispositivo. Cuando tu estudiante termine una misión, aparecerá aquí un resumen breve en lenguaje claro.",
      ],
      revised: null,
      languageMove: [
        "Using source evidence to explain an idea or support a claim in English.",
        "Usar evidencia de una fuente para explicar una idea o apoyar una afirmación en inglés.",
      ],
      question: [
        "Which topic sounds most interesting to explore together: River Garden, Neighborhood Plan, or Headline Check?",
        "¿Qué tema te parece más interesante para explorar juntos: Jardín del río, Plan vecinal o Verificación de titulares?",
      ],
      offScreen: [
        "Pick one real-world question at home and take turns naming one observation and one reason.",
        "Elijan una pregunta cotidiana en casa y túrnense para nombrar una observación y una razón.",
      ],
      completedCount: 0,
    };
  }

  return {
    hasEvidence: true,
    missionId: mission.id,
    topicTitle: mission.topicTitle,
    practiced: mission.familyCopy.practiced,
    revised: latest.revised ? mission.familyCopy.revised : null,
    languageMove: mission.familyCopy.languageMove,
    question: mission.familyCopy.question,
    offScreen: mission.familyCopy.offScreen,
    completedCount: completed.length,
    supported: Boolean(latest.supported),
  };
}

/**
 * Format the plain-text summary for Copy / Print in English ("en") or Spanish ("es").
 * Strictly excludes free text, transcripts, recordings, names/initials, staff details, roster IDs, and proficiency labels.
 */
export function formatFamilyRecapText(recap, lang = "en") {
  const idx = lang === "es" ? 1 : 0;
  const lines = [];
  if (idx === 0) {
    lines.push("The Language Page — Family Practice Recap");
    lines.push(`Topic: ${recap.topicTitle[0]}`);
    lines.push(`What was practiced: ${recap.practiced[0]}`);
    if (recap.revised) lines.push(`What was revised: ${recap.revised[0]}`);
    lines.push(`Language move: ${recap.languageMove[0]}`);
    lines.push(`Question to ask at home: ${recap.question[0]}`);
    lines.push(`Off-screen activity: ${recap.offScreen[0]}`);
    lines.push("Note: Practice summary on this device only. Not an official WIDA or ACCESS score.");
  } else {
    lines.push("The Language Page — Resumen de práctica en familia");
    lines.push(`Tema: ${recap.topicTitle[1]}`);
    lines.push(`Lo que practicó: ${recap.practiced[1]}`);
    if (recap.revised) lines.push(`Lo que revisó: ${recap.revised[1]}`);
    lines.push(`Movimiento de lenguaje: ${recap.languageMove[1]}`);
    lines.push(`Pregunta para conversar en casa: ${recap.question[1]}`);
    lines.push(`Actividad fuera de pantalla: ${recap.offScreen[1]}`);
    lines.push("Nota: Resumen de práctica guardado solo en este dispositivo. No es un puntaje oficial de WIDA ni ACCESS.");
  }
  return lines.join("\n");
}

/** Render the on-device Family Recap panel for /family (English, Spanish, or bilingual). */
export function curiosityRecapHTML(I, { band = "6-8", state = null } = {}) {
  const recap = buildFamilyRecap(state || loadCuriosityState());
  const copyLang = I.spanish ? "es" : "en";
  const textEn = formatFamilyRecapText(recap, "en");
  const textEs = formatFamilyRecapText(recap, "es");
  return html`<section class="panel cur-family-recap" id="curFamilyRecap" aria-labelledby="curFamilyRecapH">
    <p class="eyebrow">${icon("families")} ${I.T("Family Conversation Recap (K–8)", "Resumen para conversar en familia (K–8)")}</p>
    <h2 id="curFamilyRecapH">${I.T(...recap.topicTitle)}</h2>
    <dl class="cur-recap-list">
      <div>
        <dt>${I.T("What was practiced", "Lo que se practicó")}</dt>
        <dd>${I.T(...recap.practiced)}</dd>
      </div>
      ${
        recap.revised
          ? html`<div>
              <dt>${I.T("What was revised", "Lo que se revisó")}</dt>
              <dd>${I.T(...recap.revised)}</dd>
            </div>`
          : ""
      }
      <div>
        <dt>${I.T("Language move", "Movimiento de lenguaje")}</dt>
        <dd>${I.T(...recap.languageMove)}</dd>
      </div>
      <div>
        <dt>${I.T("Ask at home", "Pregunta para casa")}</dt>
        <dd>${I.T(...recap.question)}</dd>
      </div>
      <div>
        <dt>${I.T("Try off-screen", "Inténtenlo fuera de pantalla")}</dt>
        <dd>${I.T(...recap.offScreen)}</dd>
      </div>
    </dl>
    <p class="fine">
      ${I.T(
        "On this device only. This summary never includes written drafts, transcripts, recordings, names, or proficiency labels.",
        "Solo en este dispositivo. Este resumen nunca incluye borradores escritos, transcripciones, grabaciones, nombres ni niveles de competencia.",
      )}
    </p>
    <div class="row-actions">
      <button type="button" class="btn btn-primary" data-cur-recap-copy="${copyLang}">
        ${icon("copy")} ${I.T("Copy family summary", "Copiar resumen familiar")}
      </button>
      <button type="button" class="btn" data-cur-recap-print>
        ${icon("print")} ${I.T("Print summary", "Imprimir resumen")}
      </button>
      <a class="btn" href="${BASE}/curiosity?grades=${encodeURIComponent(band)}">${I.T("Open Curiosity Practice", "Abrir práctica por curiosidad")} ${icon("arrow-right")}</a>
    </div>
    <pre class="cur-recap-preview" hidden data-cur-recap-en>${textEn}</pre>
    <pre class="cur-recap-preview" hidden data-cur-recap-es>${textEs}</pre>
    <p class="fine" role="status" data-cur-recap-status></p>
  </section>`;
}

/** Handle Copy and Print clicks for the Family Recap panel. Returns true if handled. */
export async function onCuriosityRecapClick(e, I) {
  const copyBtn = e.target.closest?.("[data-cur-recap-copy]");
  if (copyBtn) {
    const lang = copyBtn.dataset.curRecapCopy === "es" ? "es" : "en";
    const recap = buildFamilyRecap(loadCuriosityState());
    const text = formatFamilyRecapText(recap, lang);
    await copyText(text);
    const status = copyBtn.closest("#curFamilyRecap")?.querySelector("[data-cur-recap-status]");
    const msg = I.S("Summary copied (English/Spanish reviewed text only).", "Resumen copiado (solo texto revisado).");
    if (status) status.textContent = msg;
    announce(msg);
    return true;
  }
  const printBtn = e.target.closest?.("[data-cur-recap-print]");
  if (printBtn) {
    window.print?.();
    return true;
  }
  return false;
}
