// WIDA Practice Tests hub (/wida-tests?cluster=): pick a grade cluster, then take each domain in the ACCESS
// order (Listening, Reading, Speaking, Writing) or the Kindergarten one-to-one practice. Teacher settings for
// tier and the two accommodations the practice honors live here. Contract: WIDA-PRACTICE.md.
import { BASE, ensureStylesheet, html, icon, raw } from "../util.js";
import { i18nFor } from "../i18n.js";
import { loadWidaDomain, loadWidaForm } from "../content.js";
import { DOMAINS } from "../wida/engine.js";
import { archiveAttempt, clearHistory, loadHistory } from "../wida/history.js";
import { MODE_INFO, MODES, loadMode, saveMode } from "../wida/modes.js";
import { mountSandbox, sandboxDialogHTML } from "../wida/sandbox.js";
import { ALL_CLUSTERS, clearDomain, clearRecord, clusterForBand, loadRecord, loadSettings, saveRecord, saveSettings } from "../wida/store.js";

let unmountSb = null;

const LABEL = { K: ["Kindergarten", "Kínder"], 1: ["Grade 1", "1.º grado"], "2-3": ["Grades 2–3", "Grados 2–3"], "4-5": ["Grades 4–5", "Grados 4–5"], "6-8": ["Grades 6–8", "Grados 6–8"] };
const D = {
  listening: { icon: "listening", name: ["Listening", "Comprensión auditiva"], line: ["About 24 questions · about 40 minutes", "Unas 24 preguntas · unos 40 minutos"] },
  reading: { icon: "reading", name: ["Reading", "Lectura"], line: ["About 30 questions · about 45 minutes", "Unas 30 preguntas · unos 45 minutos"] },
  speaking: { icon: "speaking", name: ["Speaking", "Expresión oral"], line: ["6 tasks with a microphone · about 35 minutes", "6 tareas con micrófono · unos 35 minutos"] },
  writing: { icon: "writing", name: ["Writing", "Escritura"], line: ["2 tasks · about 60 minutes", "2 tareas · unos 60 minutos"] },
};

/** Writing task count for a cluster (Grades 6–8 write three, the lower clusters write two). */
async function writingTaskCount(cluster) {
  try {
    const writing = await loadWidaDomain(cluster, "writing");
    return Math.max((writing.tierA || []).length, (writing.tierBC || []).length) || null;
  } catch {
    return null;
  }
}

function status(I, d) {
  if (d?.done) return [`is-done`, I.T("Done", "Terminado"), "check"];
  if (d?.startedAt) return [`is-progress`, I.T("In progress", "En curso"), "bookmark"];
  return [`is-new`, I.T("Not started", "Sin empezar"), null];
}

function domainCards(I, cluster, rec, writingCount = null) {
  const line = (dom) =>
    dom === "writing" && writingCount
      ? I.T(`${writingCount} tasks · about 60 minutes`, `${writingCount} tareas · unos 60 minutos`)
      : I.T(...D[dom].line);
  return html`<ol class="wh-domains" role="list">
    ${DOMAINS.map((dom, i) => {
      const d = rec.domains?.[dom];
      const [tone, text, ico] = status(I, d);
      return html`<li class="wh-domain is-${dom}">
        <span class="wh-step" aria-hidden="true">${i + 1}</span>
        <span class="wh-ico" aria-hidden="true">${icon(D[dom].icon)}</span>
        <div class="wh-domain-body">
          <h3>${I.T(...D[dom].name)}</h3>
          <p>${line(dom)}</p>
          <span class="status ${tone}">${ico ? icon(ico) : ""}${text}</span>
        </div>
        <div class="wh-domain-go">
          <a class="btn ${d?.done ? "" : "btn-primary"}" href="${BASE}/wida-test/${cluster}/${dom}" data-wida-start="${dom}">${d?.done ? I.T("Review", "Revisar") : d?.startedAt ? I.T("Resume", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}</a>
          ${d?.startedAt ? html`<button type="button" class="btn btn-small btn-ghost" data-wida-reset="${dom}">${I.T("Start over", "Empezar de nuevo")}</button>` : ""}
        </div>
      </li>`;
    })}
  </ol>`;
}

function kinderCard(I) {
  const rec = loadRecord("K");
  return html`<section class="wh-kinder">
    <div>
      <h2>${I.T("Kindergarten practice, with a grown-up", "Práctica de kínder, con un adulto")}</h2>
      <p>${I.T("Kindergarten ACCESS is given one-on-one. A grown-up reads a story, then the child points, talks, writes and reads. This practice works the same way: the grown-up reads the screen and taps what the child does.", "ACCESS de kínder se da uno a uno. Un adulto lee un cuento y luego el niño señala, habla, escribe y lee. Esta práctica funciona igual: el adulto lee la pantalla y toca lo que hace el niño.")}</p>
      <a class="btn btn-primary" href="${BASE}/wida-test/K/kinder">${rec.domains?.kinder?.startedAt ? I.T("Resume", "Continuar") : I.T("Start", "Empezar")} ${icon("arrow-right")}</a>
    </div>
    <img src="${BASE}/pictures/wida/model-amara.svg" alt="" width="120" height="120" />
  </section>`;
}

function teacherPanel(I, cluster, rec, s) {
  const opt = (v, en, es) => html`<option value="${v}" ${raw(rec.tierOverride === v ? "selected" : "")}>${I.S(en, es)}</option>`;
  return html`<details class="wh-teacher">
    <summary>${icon("teacher")} ${I.T("For teachers: tier and accommodations", "Para docentes: nivel y adaptaciones")}</summary>
    <label>${I.T("Speaking and Writing tier", "Nivel de Expresión oral y Escritura")}
      <select data-wida-tier>${opt("", "Automatic (from Listening and Reading)", "Automático (según Comprensión auditiva y Lectura)")}${opt("preA", "Pre-A (Speaking only)", "Pre-A (solo Expresión oral)")}${opt("A", "Tier A", "Nivel A")}${opt("BC", "Tier B/C", "Nivel B/C")}</select></label>
    <label class="wh-check"><input type="checkbox" data-wida-setting="repeatAudio" ${raw(s.repeatAudio ? "checked" : "")} /> ${I.T("RA · Repeat Item Audio (each audio may play one more time)", "RA · Repetir el audio (cada audio puede sonar una vez más)")}</label>
    <label class="wh-check"><input type="checkbox" data-wida-setting="extendedSpeaking" ${raw(s.extendedSpeaking ? "checked" : "")} /> ${I.T("ES · Extended Speaking Test Response Time (50% more time)", "ES · Tiempo extendido para responder en Expresión oral (50 % más)")}</label>
    <p class="wh-note">${I.T("Answers are saved only on this device. Recordings are never sent. A recording stays on this device only if you tap Keep on the report.", "Las respuestas se guardan solo en este dispositivo. Las grabaciones nunca se envían. Una grabación se queda en este dispositivo solo si tocas Guardar en el informe.")}</p>
    <button type="button" class="btn btn-small" data-wida-reset-all>${I.T(`Clear all ${LABEL[cluster][0]} answers on this device`, `Borrar todas las respuestas de ${LABEL[cluster][1]} en este dispositivo`)}</button>
  </details>`;
}

const toolsList = (I) => html`<ul class="wh-tools">
  <li><strong>${I.T("Next arrow", "Flecha Siguiente")}</strong> ${I.T("at the top left. It turns on after the audio or after you answer. No going back, except in Writing.", "arriba a la izquierda. Se activa después del audio o cuando respondes. No se puede regresar, excepto en Escritura.")}</li>
  <li><strong>${I.T("Play", "Reproducir")}</strong> ${I.T("starts each audio. It plays one time.", "empieza cada audio. Suena una vez.")}</li>
  <li><strong>${I.T("Highlighter, Magnifier, Line Guide", "Resaltador, Lupa, Guía de línea")}</strong> ${I.T("and Options (Color Preferences) are on the toolbar, with Help.", "y Opciones (preferencias de color) están en la barra, con Ayuda.")}</li>
  <li><strong>${I.T("Notepad", "Bloc de notas")}</strong> ${I.T("in Writing, for planning. It is not scored.", "en Escritura, para planear. No se califica.")}</li>
  <li><strong>${I.T("Microphone check", "Prueba de micrófono")}</strong> ${I.T("before Speaking: count out loud until the stars fill, then listen to yourself.", "antes de Expresión oral: cuenta en voz alta hasta llenar las estrellas y luego escúchate.")}</li>
</ul>`;

function modePickerHTML(I, mode) {
  const info = MODE_INFO[mode] || MODE_INFO.test;
  return html`<div class="wh-mode-wrap">
    <div class="wh-modes" role="group" aria-label="${I.S("Practice mode", "Modo de práctica")}">
      ${MODES.map(
        (m) =>
          html`<button
            type="button"
            class="wh-mode-btn"
            data-wida-mode="${m}"
            aria-pressed="${m === mode ? "true" : "false"}"
          >
            ${I.T(...MODE_INFO[m].label)}
          </button>`,
      )}
    </div>
    <p class="wh-mode-desc">${I.T(...info.desc)}</p>
  </div>`;
}

function historyHTML(I, cluster) {
  const list = loadHistory(cluster);
  if (!list.length) return "";
  return html`<details class="wh-history">
    <summary>
      ${icon("level")}
      ${I.T(
        `Past practice attempts (${list.length})`,
        `Intentos anteriores de práctica (${list.length})`,
      )}
    </summary>
    <ul class="wh-history-list">
      ${list.map((snap, idx) => {
        const dt = snap.savedAt ? new Date(snap.savedAt).toLocaleDateString() : "";
        const ov = snap.composites?.overall;
        const parts = DOMAINS.filter((d) => snap.levels?.[d] != null).map(
          (d) => `${d[0].toUpperCase()} ${snap.levels[d].toFixed(1)}`,
        );
        return html`<li>
          <strong>${I.T(`Attempt ${list.length - idx}`, `Intento ${list.length - idx}`)}</strong>
          ${dt ? html`<span class="wh-history-date">${dt}</span>` : ""}
          <span class="wh-history-scores"
            >${ov != null ? html`<b>${I.T(`Overall ${ov.toFixed(1)}`, `General ${ov.toFixed(1)}`)}</b> · ` : ""}${parts.join(" · ") || I.T("In progress", "En curso")}</span
          >
        </li>`;
      })}
    </ul>
  </details>`;
}

export async function render(ctx) {
  await ensureStylesheet("wida.css");
  const I = i18nFor(ctx);
  const q = new URLSearchParams(location.search);
  const asked = q.get("cluster") || "";
  const cluster = ALL_CLUSTERS.includes(asked) ? asked : clusterForBand(ctx.band) || "4-5";
  const rec = loadRecord(cluster);
  const s = loadSettings();
  const mode = loadMode();
  const writingCount = cluster === "K" ? null : await writingTaskCount(cluster);
  return {
    title: I.S("WIDA Practice Tests", "Pruebas de práctica WIDA"),
    html: html`<article class="wh-page" data-wida-cluster="${cluster}">
      <header class="wh-hero">
        <p class="eyebrow">${I.T("Practice for ACCESS for ELLs", "Práctica para ACCESS for ELLs")}</p>
        <h1 tabindex="-1">${I.T("WIDA Practice Tests", "Pruebas de práctica WIDA")}</h1>
        <p class="lead">${I.T("Full practice tests built like ACCESS: the same grade clusters, test screens and tools, Listening and Reading that adapt after every set of questions, and Speaking and Writing tiers chosen from your results. Every question is written for The Language Page.", "Pruebas de práctica completas hechas como ACCESS: los mismos grupos de grados, pantallas y herramientas, Comprensión auditiva y Lectura que se adaptan después de cada grupo de preguntas, y niveles de Expresión oral y Escritura elegidos según tus resultados. Cada pregunta fue escrita para The Language Page.")}</p>
        <nav class="wh-clusters" aria-label="${I.S("Grade", "Grado")}">
          ${ALL_CLUSTERS.map((c) => html`<a href="${BASE}/wida-tests?cluster=${c}" aria-current="${c === cluster ? "page" : "false"}">${I.T(...LABEL[c])}</a>`)}
        </nav>
      </header>
      ${cluster === "K" ? kinderCard(I) : html`<section class="wh-main" aria-labelledby="whOrder">
            <div class="wh-main-head">
              <h2 id="whOrder">${I.T(`${LABEL[cluster][0]}: take the four tests in order`, `${LABEL[cluster][1]}: haz las cuatro pruebas en orden`)}</h2>
              <a class="btn" href="${BASE}/wida-test/${cluster}/report">${icon("level")} ${I.T("My practice report", "Mi informe de práctica")}</a>
            </div>
            ${modePickerHTML(I, mode)}
            <p class="wh-note">${I.T("Like ACCESS, do Listening and Reading first: your results choose your Speaking and Writing tier. You can take one test at a time, on different days.", "Como en ACCESS, haz primero Comprensión auditiva y Lectura: tus resultados eligen tu nivel de Expresión oral y Escritura. Puedes hacer una prueba a la vez, en días diferentes.")}</p>
            ${domainCards(I, cluster, rec, writingCount)}
            ${historyHTML(I, cluster)}
          </section>`}
      <section class="wh-prep" aria-labelledby="whPrep">
        <div class="wh-prep-head">
          <h2 id="whPrep">${I.T("Test screens and tools", "Pantallas y herramientas de la prueba")}</h2>
          <button type="button" class="btn btn-small" data-wida-sandbox>
            ${icon("settings")} ${I.T("Try the test tools (2 min)", "Probar las herramientas (2 min)")}
          </button>
        </div>
        ${toolsList(I)}
      </section>
      ${cluster === "K" ? "" : teacherPanel(I, cluster, rec, s)}
      ${sandboxDialogHTML(I)}
    </article>`,
  };
}

export function mount(root, ctx) {
  unmount();
  unmountSb = mountSandbox(root, i18nFor(ctx));
}

export function unmount() {
  unmountSb?.();
  unmountSb = null;
}

export async function onClick(e, ctx) {
  const page = document.querySelector("[data-wida-cluster]");
  if (!page) return false;
  const cluster = page.dataset.widaCluster;
  const modeBtn = e.target.closest("[data-wida-mode]");
  if (modeBtn) {
    saveMode(modeBtn.dataset.widaMode);
    ctx.rerender?.();
    return true;
  }
  const reset = e.target.closest("[data-wida-reset]");
  if (reset) {
    try {
      const form = await loadWidaForm(cluster);
      archiveAttempt(cluster, loadRecord(cluster), form);
    } catch {}
    clearDomain(cluster, reset.dataset.widaReset);
    ctx.rerender?.();
    return true;
  }
  if (e.target.closest("[data-wida-reset-all]")) {
    try {
      const form = await loadWidaForm(cluster);
      archiveAttempt(cluster, loadRecord(cluster), form);
    } catch {}
    clearRecord(cluster);
    clearHistory(cluster);
    ctx.rerender?.();
    return true;
  }
  return false;
}

export function onChange(e) {
  const page = document.querySelector("[data-wida-cluster]");
  if (!page) return;
  const cluster = page.dataset.widaCluster;
  if (e.target.matches("[data-wida-tier]")) {
    const rec = loadRecord(cluster);
    rec.tierOverride = e.target.value;
    for (const d of ["speaking", "writing"]) if (rec.domains[d] && !rec.domains[d].startedAt) delete rec.domains[d].tier;
    saveRecord(rec);
  }
  const s = e.target.closest("[data-wida-setting]");
  if (s) saveSettings({ [s.dataset.widaSetting]: s.checked });
}
