// Curiosity Practice Loop — Teacher Discovery, Preview, Assignment Link & Printable Companion Panel.
// Uses existing validated missions and URL assignment contracts (?assigned=1&support=...).
// No separate teacher account, roster system, or incompatible generator.
import { experienceModeFor } from "./schema.js";
import { BASE, announce, copyText, html, icon, raw } from "../util.js";

const GRADES = ["all", "K", "1", "2", "3", "4", "5", "6-8"];
const DOMAINS = ["all", "Listening", "Reading", "Speaking", "Writing"];
const KLUS = ["all", "Narrate", "Inform", "Explain", "Argue"];

const MODE_LABELS = {
  "picture-discovery": ["Kindergarten · Picture Discovery", "Kínder · Descubrimiento con imágenes"],
  "discovery-adventure": ["Grades 1–2 · Discovery Adventures", "Grados 1–2 · Aventuras de descubrimiento"],
  "investigation-studio": ["Grades 3–5 · Investigation Studio", "Grados 3–5 · Estudio de investigación"],
  "curiosity-loop": ["Grades 6–8 · Curiosity Loop", "Grados 6–8 · Práctica por curiosidad"],
};

export function filterTeacherMissions(missions, { grade = "all", domain = "all", keyUse = "all", q = "" } = {}) {
  const query = String(q || "").trim().toLowerCase();
  return missions.filter((m) => {
    if (grade !== "all") {
      if (grade === "6-8") {
        if (m.band !== "6-8") return false;
      } else if (!m.grades.includes(grade)) {
        return false;
      }
    }
    if (domain !== "all" && !m.domains.includes(domain)) return false;
    if (keyUse !== "all" && m.keyUse !== keyUse) return false;
    if (query) {
      const hay = `${m.title[0]} ${m.topicTitle[0]} ${m.tagline[0]} ${(m.topicTags || []).join(" ")}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function buildAssignmentUrl(mission, { support = "supported", origin = "" } = {}) {
  const band = mission.band === "6-8" ? "6-8" : mission.band === "3-5" ? "3-5" : mission.band;
  const path = `${BASE}/curiosity/${mission.id}?grades=${encodeURIComponent(band)}&assigned=1&support=${encodeURIComponent(support)}`;
  return origin ? `${origin}${path}` : path;
}

export function teacherCatalogHTML(I, missions, filters = {}) {
  const grade = filters.grade || "all";
  const domain = filters.domain || "all";
  const keyUse = filters.keyUse || "all";
  const q = filters.q || "";
  const support = filters.support || "supported";
  const shown = filterTeacherMissions(missions, { grade, domain, keyUse, q });

  return html`<section class="cur-page" aria-labelledby="curTeachH">
    <header class="cur-hero">
      <p class="eyebrow">${icon("teacher")} ${I.T("Teacher Mission Finder & Assigner", "Buscador y asignador docente")}</p>
      <h1 id="curTeachH" tabindex="-1">${I.T("Curiosity Missions Library (K–8)", "Biblioteca de misiones por curiosidad (K–8)")}</h1>
      <p class="lead">
        ${I.T(
          "Filter by grade, language domain, Key Language Use, or topic. Preview any mission as a student, inspect WIDA alignment and scaffolds, copy a direct assignment link, or print an offline discussion companion.",
          "Filtra por grado, dominio del lenguaje, uso clave o tema. Previsualiza cualquier misión, revisa los apoyos, copia un enlace directo de tarea o imprime una guía de conversación sin conexión.",
        )}
      </p>
      <div class="cur-support-bar">
        <label>
          <span>${I.T("Grade:", "Grado:")}</span>
          <select data-cur-t-filter="grade">
            ${GRADES.map((g) => html`<option value="${g}" ${grade === g ? raw("selected") : ""}>${g === "all" ? I.S("All grades (K–8)", "Todos (K–8)") : g === "K" ? "Kindergarten" : `Grade ${g}`}</option>`)}
          </select>
        </label>
        <label>
          <span>${I.T("Domain:", "Dominio:")}</span>
          <select data-cur-t-filter="domain">
            ${DOMAINS.map((d) => html`<option value="${d}" ${domain === d ? raw("selected") : ""}>${d === "all" ? I.S("All domains", "Todos") : d}</option>`)}
          </select>
        </label>
        <label>
          <span>${I.T("Key Use:", "Uso clave:")}</span>
          <select data-cur-t-filter="keyUse">
            ${KLUS.map((k) => html`<option value="${k}" ${keyUse === k ? raw("selected") : ""}>${k === "all" ? I.S("All uses", "Todos") : k}</option>`)}
          </select>
        </label>
        <label>
          <span>${I.T("Default support:", "Apoyo inicial:")}</span>
          <select data-cur-t-filter="support">
            <option value="supported" ${support === "supported" ? raw("selected") : ""}>${I.S("With frames & word bank", "Con marcos y banco")}</option>
            <option value="own" ${support === "own" ? raw("selected") : ""}>${I.S("On my own", "Por su cuenta")}</option>
          </select>
        </label>
        <label>
          <span>${I.T("Search:", "Buscar:")}</span>
          <input type="search" data-cur-t-search value="${q}" placeholder="${I.S("Topic or skill...", "Tema o destreza...")}" />
        </label>
      </div>
      <p class="fine" role="status" data-cur-t-count>
        ${I.T(`Showing ${shown.length} of ${missions.length} validated missions.`, `Mostrando ${shown.length} de ${missions.length} misiones validadas.`)}
      </p>
      <div class="cur-actions">
        <button type="button" class="btn" data-cur-t-print>${icon("print")} ${I.T("Print teacher companion", "Imprimir guía docente")}</button>
        <a class="btn" href="${BASE}/curiosity">${I.T("Back to Student View", "Volver a vista estudiantil")}</a>
      </div>
    </header>

    <ul class="cur-topic-grid" data-cur-t-list>
      ${shown.map((m) => {
        const mode = experienceModeFor(m);
        const assignPath = buildAssignmentUrl(m, { support });
        return html`<li class="cur-topic-card">
          <div>
            <div class="cur-meta-row">
              <span class="cur-tag">${m.grades.join(", ")}</span>
              <span class="cur-tag">${m.keyUse}</span>
              ${m.domains.map((d) => html`<span class="cur-tag">${d}</span>`)}
            </div>
            <h3>${I.T(...m.topicTitle)}</h3>
            <p class="fine">${I.T(...(MODE_LABELS[mode] || MODE_LABELS["curiosity-loop"]))}</p>
            <p>${I.T(...m.languageMove)}</p>
            <p class="fine" lang="en"><strong>WIDA:</strong> ${m.wida.interpretiveId} · ${m.wida.expressiveId}</p>
            <p class="fine"><strong>${I.T("Offline prompt:", "Pregunta sin conexión:")}</strong> ${I.T(...m.familyCopy.question)}</p>
          </div>
          <div class="cur-actions">
            <a class="btn btn-primary" href="${BASE}/curiosity/preview?fixture=${m.id}&grades=${encodeURIComponent(m.band)}">${I.T("Preview", "Vista previa")}</a>
            <button type="button" class="btn" data-cur-t-copy-assign="${assignPath}">${icon("copy")} ${I.T("Copy assign link", "Copiar enlace")}</button>
          </div>
        </li>`;
      })}
    </ul>
  </section>`;
}

export async function onTeacherPanelClick(e, I) {
  const copyBtn = e.target.closest?.("[data-cur-t-copy-assign]");
  if (copyBtn) {
    const path = copyBtn.dataset.curTCopyAssign;
    const full = `${location.origin}${path}`;
    await copyText(full);
    announce(I.S("Assignment link copied.", "Enlace de tarea copiado."));
    copyBtn.textContent = I.S("Copied!", "¡Copiado!");
    return true;
  }
  if (e.target.closest?.("[data-cur-t-print]")) {
    window.print?.();
    return true;
  }
  return false;
}
